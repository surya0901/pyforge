/**
 * Reads your Gmail (through your claude.ai Gmail connector, on the claude.ai copy
 * of pyforge) for application emails and updates the job portal: confirmations
 * become "Applied", HackerRank/CodeSignal invites "OA", scheduling emails
 * "Interview", and "unfortunately..." emails "Rejected". Claude reads each
 * email's sender, subject and snippet and decides; a keyword fallback is used
 * when AI is not available.
 */
import { flush, markProcessed, portal, upsert, type AppStatus } from './applications';
import { getSample } from './cloud';

type Mcp = { callTool(server: string, tool: string, input?: unknown): Promise<{ payload?: unknown }> };
interface Msg { id: string; subject?: string; snippet?: string; sender?: string; date?: string; threadId?: string }
interface Thread { id: string; messages?: Msg[] }

export const GMAIL = 'Gmail';

export async function getMcp(): Promise<Mcp | null> {
  try {
    const w = window as unknown as { claude?: { use(n: string): Promise<unknown> } };
    if (!w.claude?.use) return null;
    return ((await w.claude.use('mcp')) as Mcp) ?? null;
  } catch {
    return null;
  }
}

const QUERIES = [
  // confirmations
  'subject:(application OR applying OR applied OR "your interest") -in:sent -category:promotions',
  // assessments
  '(hackerrank OR codesignal OR codility OR hirevue OR "online assessment" OR "coding assessment" OR "technical assessment" OR "assessment invitation") -in:sent',
  // interviews
  'subject:(interview OR "next steps" OR "phone screen" OR "superday" OR "schedule" OR "availability") -in:sent -category:promotions',
  // outcomes
  '("unfortunately" OR "not moving forward" OR "other candidates" OR "not selected" OR "pleased to offer" OR "offer letter" OR "extend an offer") -in:sent -category:promotions',
];

const ymd = (d: Date) => `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;

export interface SyncResult { scanned: number; updated: number; created: number; changes: string[]; error?: string; usedAI: boolean }

/** Map Gmail errors from the connector to something actionable. */
export function explainError(e: unknown): string {
  const code = (e as { code?: string })?.code;
  switch (code) {
    case 'server_not_connected': return 'Gmail is not connected. Add the Gmail connector in claude.ai Settings, Connectors, then sync again.';
    case 'needs_reauth': return 'Your Gmail connection expired. Reconnect Gmail in claude.ai Settings, Connectors.';
    case 'not_in_manifest':
    case 'approval_required':
    case 'consent_required': return 'pyforge needs your OK to read Gmail. Press Sync email and choose Allow when claude.ai asks.';
    case 'selection_required': return 'You have more than one Gmail connected. Pick one in the prompt claude.ai shows, then sync again.';
    case 'server_unavailable': return 'Gmail did not answer just now. Try again in a minute.';
    default: return (e as Error)?.message ?? 'Email sync failed.';
  }
}

async function searchAll(mcp: Mcp, query: string, maxPages: number): Promise<Thread[]> {
  const out: Thread[] = [];
  let pageToken: string | undefined;
  for (let p = 0; p < maxPages; p++) {
    const res = await mcp.callTool(GMAIL, 'search_threads', { query, pageSize: 50, view: 'THREAD_VIEW_MINIMAL', ...(pageToken ? { pageToken } : {}) });
    const payload = (res?.payload ?? {}) as { threads?: Thread[]; nextPageToken?: string };
    out.push(...(payload.threads ?? []));
    pageToken = payload.nextPageToken;
    if (!pageToken) break;
  }
  return out;
}

interface Item { i: number; threadId: string; lastId: string; from: string; subject: string; snippet: string; date: string }
interface Verdict { i: number; relevant: boolean; company?: string; role?: string; status?: AppStatus; jobType?: 'internship' | 'full_time' | 'unknown' }

const NOT_EMPLOYER = /linkedin\.com|indeed\.com|glassdoor|ziprecruiter|handshake|simplify\.jobs|jobright|wellfound|dice\.com|newsletter|digest|substack/i;

/** Keyword fallback when no AI is available. */
function guess(it: Item): Verdict {
  const text = `${it.subject} ${it.snippet}`.toLowerCase();
  if (NOT_EMPLOYER.test(it.from)) return { i: it.i, relevant: false };
  let status: AppStatus | null = null;
  if (/unfortunately|not moving forward|other candidates|not selected|decided not to|no longer under consideration/.test(text)) status = 'rejected';
  else if (/pleased to offer|offer letter|extend (you )?an offer/.test(text)) status = 'offer';
  else if (/interview|phone screen|superday|schedule a (call|time)/.test(text)) status = 'interview';
  else if (/hackerrank|codesignal|codility|hirevue|assessment/.test(text)) status = 'oa';
  else if (/thank you for (applying|your application)|received your application|application (received|submitted)|we've received/.test(text)) status = 'applied';
  if (!status) return { i: it.i, relevant: false };
  const PLATFORM = /hackerrank|codesignal|codility|hirevue|myworkday|workday|greenhouse|lever\.co|ashbyhq|icims|smartrecruiters|paradox|successfactors|taleo|oraclecloud|eightfold|avature|jobvite|noreply|no-reply/i
  const fromSubject =
    it.subject.match(/(?:applying to|application to|application with|interest in|position at|role at|\bat) ([A-Z][\w&.' -]{1,40}?)(?:[!.,:|]| -|$)/)?.[1] ??
    it.subject.match(/your ([A-Z][\w&.' -]{1,40}?) application/)?.[1] ??
    it.subject.match(/^([A-Z][\w&.' ]{1,40}?)\s*[|:-]\s/)?.[1] ??
    it.subject.match(/(?:with|from) ([A-Z][\w&.' -]{1,40}?)(?:[!.,:|]|$)/)?.[1]
  const display = it.from.match(/^"?([^"<@]+?)"?\s*</)?.[1]
  const domain = it.from.split('@')[1]?.split('.').slice(-2, -1)[0]
  const company = (fromSubject ?? (display && !PLATFORM.test(display) ? display : undefined) ?? (domain && !PLATFORM.test(it.from) ? domain : '') ?? '').trim()
  const role = (it.subject.match(/application (?:for|to) (?:the )?(.+?) (?:position|role|job|at)\b/i)?.[1] ?? it.subject.match(/for (?:the )?(.+?) (?:position|role)\b/i)?.[1])?.replace(/^the /i, '')
  return { i: it.i, relevant: Boolean(company), company, role, status, jobType: /intern|co-?op/.test(text) ? 'internship' : 'unknown' };
}

async function classify(items: Item[], sample: Awaited<ReturnType<typeof getSample>>): Promise<{ verdicts: Verdict[]; usedAI: boolean }> {
  if (!sample) return { verdicts: items.map(guess), usedAI: false };
  const out: Verdict[] = [];
  for (let k = 0; k < items.length; k += 20) {
    const batch = items.slice(k, k + 20);
    const prompt = `You sort a job seeker's emails. For each email decide if it is from an employer (or its hiring platform such as Workday, Greenhouse, Lever, Ashby, iCIMS, HackerRank, CodeSignal, HireVue, Paradox) about an application THIS person made. Job alerts, recommendations, newsletters, LinkedIn/Indeed/Handshake digests, recruiter spam about roles they never applied to, and school career-center mail are NOT relevant.
For relevant emails give: company (the employer's real name, e.g. "Bank of America" not "ghr"), role (job title if stated, else ""), status: "applied" (confirmation), "oa" (online assessment or coding test invite), "interview" (interview invite, scheduling, or confirmation), "rejected", or "offer", and jobType: "internship" (intern, co-op, summer) or "full_time" or "unknown".
Reply with only a JSON array like [{"i":0,"relevant":true,"company":"Affirm","role":"Software Engineer I, Backend","status":"applied","jobType":"full_time"},{"i":1,"relevant":false}].

Emails:
${batch.map((b) => JSON.stringify({ i: b.i, from: b.from, subject: b.subject, snippet: b.snippet.slice(0, 300) })).join('\n')}`;
    try {
      const res = await sample(prompt, { cache: false });
      const json = res.text.slice(res.text.indexOf('['), res.text.lastIndexOf(']') + 1);
      const arr = JSON.parse(json) as Verdict[];
      const valid = new Set<AppStatus>(['applied', 'oa', 'interview', 'rejected', 'offer']);
      for (const v of arr) if (typeof v.i === 'number') out.push({ ...v, relevant: Boolean(v.relevant && v.company && v.status && valid.has(v.status)) });
    } catch {
      out.push(...batch.map(guess));
    }
  }
  return { verdicts: out, usedAI: true };
}

/**
 * Scan Gmail since the last sync (first time: last 180 days) and update the portal.
 * onProgress reports what it is doing for the UI.
 */
export async function syncEmail(onProgress: (s: string) => void = () => {}): Promise<SyncResult> {
  const mcp = await getMcp();
  if (!mcp) return { scanned: 0, updated: 0, created: 0, changes: [], usedAI: false, error: 'Email sync runs in the claude.ai copy of pyforge, where it can use your Gmail connector.' };
  const data = portal();
  const since = data.lastEmailSync ? new Date(Date.parse(data.lastEmailSync) - 2 * 86400000) : new Date(Date.now() - 180 * 86400000);
  const started = new Date().toISOString();
  const threads = new Map<string, Thread>();
  try {
    for (const [n, q] of QUERIES.entries()) {
      onProgress(`Searching Gmail (${n + 1} of ${QUERIES.length})…`);
      for (const t of await searchAll(mcp, `${q} after:${ymd(since)}`, data.lastEmailSync ? 2 : 6)) threads.set(t.id, t);
    }
  } catch (e) {
    return { scanned: 0, updated: 0, created: 0, changes: [], usedAI: false, error: explainError(e) };
  }

  // One item per new message: a thread whose newest message we already read is skipped.
  const items: Item[] = [];
  for (const t of threads.values()) {
    const msgs = (t.messages ?? []).slice().sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')));
    const last = msgs[msgs.length - 1];
    if (!last || data.processed[t.id] === last.id) continue;
    items.push({ i: items.length, threadId: t.id, lastId: last.id, from: last.sender ?? '', subject: last.subject ?? msgs[0]?.subject ?? '', snippet: last.snippet ?? '', date: last.date ?? '' });
  }
  if (!items.length) {
    markProcessed({}, started);
    return { scanned: 0, updated: 0, created: 0, changes: [], usedAI: false };
  }

  onProgress(`Reading ${items.length} emails…`);
  const sample = await getSample();
  const { verdicts, usedAI } = await classify(items, sample);
  const before = new Set(Object.keys(portal().apps));
  const changes: string[] = [];
  let updated = 0;
  // Oldest first, so an "applied" lands before the rejection that follows it.
  const ordered = verdicts.filter((v) => v.relevant).sort((a, b) => String(items[a.i]?.date).localeCompare(String(items[b.i]?.date)));
  for (const v of ordered) {
    const it = items[v.i];
    if (!it) continue;
    const at = it.date && !Number.isNaN(Date.parse(it.date)) ? new Date(it.date).toISOString() : new Date().toISOString();
    const prev = JSON.stringify(Object.values(portal().apps).map((a) => [a.id, a.status]));
    const app = upsert({
      company: v.company!, title: v.role ?? '', status: v.status!, at, source: 'email', threadId: it.threadId,
      jobType: v.jobType === 'internship' || v.jobType === 'full_time' ? v.jobType : undefined, note: it.subject,
    }, { save: false });
    if (JSON.stringify(Object.values(portal().apps).map((a) => [a.id, a.status])) !== prev) {
      updated++;
      if (v.status !== 'applied') changes.push(`${app.company}: ${v.status === 'oa' ? 'online assessment' : v.status}`);
    }
  }
  flush();
  markProcessed(Object.fromEntries(items.map((it) => [it.threadId, it.lastId])), started);
  const created = Object.keys(portal().apps).filter((id) => !before.has(id)).length;
  return { scanned: items.length, updated, created, changes, usedAI };
}
