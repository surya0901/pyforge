/**
 * The open-roles feed, from wherever this copy can reach it:
 *  1. surya0901.github.io (the GitHub Pages copy, and any normal browser)
 *  2. the artifact database, refreshed hourly by the job alert agent (claude.ai copy,
 *     whose pages cannot fetch other sites)
 *  3. a snapshot bundled with the claude.ai copy when it was published
 * The newest one wins.
 */
import { getDB } from './cloud';

export interface FeedPayload { generatedAt: string; jobs: any[] } // eslint-disable-line @typescript-eslint/no-explicit-any
export const FEED_URL = /github\.io$/.test(location.hostname)
  ? `${location.origin}/swe-job-tracker/data/apply-feed.json`
  : 'https://surya0901.github.io/swe-job-tracker/data/apply-feed.json';

const fromUrl = (url: string) =>
  fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => (d?.jobs ? (d as FeedPayload) : null)).catch(() => null);

async function fromDb(): Promise<FeedPayload | null> {
  const db = await getDB();
  if (!db) return null;
  try {
    const meta = await db.doc('pyforge/feed').get();
    const m = meta.exists ? meta.data() : undefined;
    if (!m?.parts || !m.generatedAt) return null;
    const parts = await Promise.all(Array.from({ length: Number(m.parts) }, (_, i) => db.doc(`pyforge/feed${i}`).get()));
    const jobs = parts.flatMap((p) => (p.exists ? JSON.parse(String(p.data()?.jobs ?? '[]')) : []));
    return jobs.length ? { generatedAt: String(m.generatedAt), jobs } : null;
  } catch {
    return null;
  }
}

/**
 * New roles from the last 3 days, written hourly by the job alert agent into 72 rotating
 * hour slots ('pyforge/new-h0'..'pyforge/new-h71'), so this copy stays current between
 * republishes of the bundled snapshot.
 */
export const SLOTS = 72;
/** Full posting text that came with the hourly new roles (for tailoring in the claude.ai copy). */
export const deltaPostings: Record<string, string> = {};
async function recentDeltas(): Promise<any[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const db = await getDB();
  if (!db) return [];
  const cutoff = Date.now() - SLOTS * 3600000;
  const snaps = await Promise.all(Array.from({ length: SLOTS }, (_, i) => db.doc(`pyforge/new-h${i}`).get().catch(() => null)));
  const out: any[] = []; // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const s of snaps) {
    const d = s?.exists ? s.data() : undefined;
    if (!d?.at || Date.parse(String(d.at)) < cutoff) continue;
    try {
      for (const j of JSON.parse(String(d.json ?? '[]'))) {
        if (!j?.url || !j?.company) continue;
        if (typeof j.posting === 'string' && j.posting.length > 200) deltaPostings[j.id] = j.posting;
        delete j.posting;
        const posted = j.posted || undefined;
        out.push({ ...j, tier: j.tier ?? 'other', jobType: j.jobType === 'internship' ? 'internship' : 'full_time', posted, ageDays: posted ? Math.floor((Date.now() - Date.parse(posted)) / 86400000) : undefined, postedKnown: Boolean(posted), direct: true });
      }
    } catch { /* a bad slot is skipped */ }
  }
  return out;
}

/** Fresh finds from the scout agents (web, LinkedIn, Handshake), written to 'pyforge/scout'. */
async function scoutFinds(): Promise<any[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const db = await getDB();
  if (!db) return [];
  try {
    const s = await db.doc('pyforge/scout').get();
    const list = s.exists ? JSON.parse(String(s.data()?.json ?? '[]')) : [];
    const now = Date.now();
    return (Array.isArray(list) ? list : [])
      .filter((f) => f?.company && f?.title && /^https?:/.test(f?.url ?? '') && (!f.found || now - Date.parse(f.found) < 45 * 86400000))
      .map((f) => {
        const raw = typeof f.posted === 'string' && /^\d{4}-\d\d-\d\d$/.test(f.posted) ? `${f.posted}T12:00` : f.posted; // date only: noon local, so it isn't shown as the day before
        const posted = raw && !Number.isNaN(Date.parse(raw)) ? new Date(raw).toISOString() : undefined;
        return {
          id: `scout:${f.url}`, company: f.company, title: f.title, location: f.location ?? '', url: f.url, posted,
          ageDays: posted ? Math.floor((now - Date.parse(posted)) / 86400000) : undefined,
          tier: f.tier ?? 'other', jobType: f.jobType === 'internship' ? 'internship' : 'full_time', isNJ: Boolean(f.isNJ ?? /\bNJ\b|New Jersey/i.test(f.location ?? '')),
          programType: f.programType, family: f.family ?? 'swe', found: f.found ?? null, postedKnown: Boolean(posted),
          onLists: f.onLists ?? false, direct: true, agent: true, via: f.via, note: f.note,
          fit: typeof f.fit === 'number' ? { score: f.fit, missing: Array.isArray(f.missing) ? f.missing : [] } : null,
        };
      });
  } catch {
    return [];
  }
}

/** Ids to drop from older bundled copies: roles that closed or turned out to need 2+ years. Written to 'pyforge/hide'. */
async function hidden(): Promise<Set<string>> {
  const db = await getDB();
  if (!db) return new Set();
  try {
    const s = await db.doc('pyforge/hide').get();
    const list = s.exists ? JSON.parse(String(s.data()?.json ?? '[]')) : [];
    return new Set(Array.isArray(list) ? list.map(String) : []);
  } catch {
    return new Set();
  }
}

/** Match scores (id to score, 80 or more) for every scored role, written hourly to 'pyforge/fit'. */
async function fitScores(): Promise<Record<string, number>> {
  const read = async (get: () => Promise<{ at?: string; json?: string } | null>) => {
    try { const d = await get(); return d?.json ? { at: String(d.at ?? ''), map: JSON.parse(String(d.json)) as Record<string, number> } : null; } catch { return null; }
  };
  const db = await getDB();
  const [live, bundled] = await Promise.all([
    read(async () => (db ? ((await db.doc('pyforge/fit').get()).data() ?? null) : null) as never),
    read(async () => { const r = await fetch('./fit.json', { cache: 'no-store' }); return r.ok ? r.json() : null; }),
  ]);
  const pick = [live, bundled].filter((x): x is { at: string; map: Record<string, number> } => !!x && Object.keys(x.map).length > 0).sort((a, b) => b.at.localeCompare(a.at))[0];
  return pick?.map ?? {};
}

const key = (j: { url?: string; company?: string; title?: string }) => [String(j.url ?? '').split('?')[0].replace(/\/$/, '').toLowerCase(), `${j.company}|${j.title}`.toLowerCase().replace(/[^a-z0-9|]/g, '')];

/** Same company and same title, ignoring punctuation and years: one opening even when several lists, the
 *  employer's own board and separate requisitions per city all carry it. */
export const roleKey = (company: string, title: string) =>
  `${String(company).toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '')}|${String(title).toLowerCase().replace(/\b(19|20)\d\d\b/g, '').replace(/[^a-z0-9]/g, '')}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function collapse(jobs: any[]): any[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const byKey = new Map<string, any>();
  for (const j of jobs) {
    const k = roleKey(j.company, j.title);
    const have = byKey.get(k);
    if (!have) { byKey.set(k, { ...j, alsoIds: [] }); continue; }
    // Keep the copy with a match score, then the employer's own posting.
    const better = (j.fit?.score ?? 0) > (have.fit?.score ?? 0) || (!!j.direct && !have.direct && (j.fit?.score ?? 0) >= (have.fit?.score ?? 0));
    const ids = [...have.alsoIds, have.id];
    const locs = new Set([...(have.locations ?? [have.location]), j.location].filter(Boolean));
    byKey.set(k, { ...(better ? j : have), alsoIds: better ? ids : [...have.alsoIds, j.id], locations: [...locs] });
  }
  return [...byKey.values()].map((j) => (j.locations?.length > 1 ? { ...j, location: `${j.locations[0]} +${j.locations.length - 1} more` } : j));
}

/** Surya's rubric results (rubric.json): every role scored with his rubric. Roles at 85 or more show, and new grad
 *  tech roles (show: true) show at 80 or more, or with no score when the posting couldn't be read. Roles needing years
 *  of experience or failing a hard requirement are left out. With no rubric.json, nothing is filtered here. */
export interface RubricRole { fit: number | null; score?: number; drop?: string; missing?: string[]; elig?: string; show?: boolean }
export const RUBRIC_MIN = 85;
export let rubricProgress: { checked: number; total: number; kept: number; shown?: number } | null = null;
async function rubric(): Promise<Record<string, RubricRole> | null> {
  try {
    const r = await fetch('./rubric.json', { cache: 'no-store' });
    if (!r.ok) return null;
    const d = await r.json();
    rubricProgress = d?.progress ?? null;
    return d?.roles ?? null;
  } catch {
    return null;
  }
}
/** A full-time early career tech role the rescore hasn't reached yet: shown as not scored yet instead of hidden. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function newGradTech(j: any): boolean {
  const t: string = j.title ?? '';
  if ((j.jobType ?? 'full_time') !== 'full_time' || !/^(explicit_new_grad|entry_level|rotational_tdp)$/.test(j.eligibility ?? '')) return false;
  const rot = j.programType === 'Rotational' || j.eligibility === 'rotational_tdp' || /rotation|development program|leadership program|graduate program|associate program|analyst program|early talent/i.test(t);
  if (/senior|\bsr\b|staff|\blead\b|principal|manager|director|\b(ii|iii|iv|2|3)\b|architect|head of|postdoc|phd|research scientist|scientist - |faculty|professor/i.test(t) && !rot) return false;
  return rot || (/software|\bswe\b|\bsde\b|developer|full[ -]?stack|back[ -]?end|front[ -]?end|engineer|forward[ -]deployed|\bfde\b|application|technology|technical|\bIT\b|data|machine learning|\bml\b|\bai\b|cloud|devops|\bsre\b|security|cyber|platform|systems|solutions|infrastructure|network|analyst/i.test(t) && !/vocational|nurse|teacher|sales|marketing|recruit|account executive|gtm/i.test(t));
}
/** A tech internship the rescore hasn't reached yet: shown as not scored yet too, so new internships appear every day. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function techIntern(j: any): boolean {
  const t: string = j.title ?? '';
  if (j.jobType !== 'internship' || /senior|staff|principal|manager|director|phd|postdoc|mba\b/i.test(t)) return false;
  return /software|\bswe\b|\bsde\b|developer|full[ -]?stack|back[ -]?end|front[ -]?end|engineer|forward[ -]deployed|application|technology|technical|\bIT\b|data|machine learning|\bml\b|\bai\b|cloud|devops|\bsre\b|security|cyber|platform|systems|infrastructure|network|quant/i.test(t)
    && !/nurse|teacher|sales|marketing|recruit|account executive|gtm|mechanical|civil|chemical/i.test(t);
}
/** Date-only postings come as midnight UTC, which is the evening before in New York; pin them to noon local on that date
 *  so a role posted Dec 13 sits under Dec 13, not Dec 12. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function fixDateOnly(j: any): any {
  const m = typeof j.posted === 'string' && j.posted.match(/^(\d{4}-\d\d-\d\d)T00:00(:00)?(\.0+)?Z$/);
  if (!m) return j;
  const posted = new Date(`${m[1]}T12:00`).toISOString();
  return { ...j, posted, dateOnly: true, ageDays: Math.max(0, Math.floor((Date.now() - Date.parse(posted)) / 86400000)) };
}
function applyRubric(p: FeedPayload | null, m: Record<string, RubricRole> | null): FeedPayload | null {
  if (!p || !m) return p;
  return {
    ...p,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    jobs: p.jobs.flatMap((j: any) => {
      const r = [j.id, ...(j.alsoIds ?? [])].map((k: string) => m[k]).filter(Boolean).sort((x, y) => (y.fit ?? -1) - (x.fit ?? -1))[0];
      if (r && ((r.fit ?? 0) >= RUBRIC_MIN || r.show)) return [{ ...j, fit: r.fit == null ? null : { score: r.fit, missing: r.missing ?? [] }, rubric: r }];
      return !r && (newGradTech(j) || techIntern(j)) ? [{ ...j, fit: null, rubric: { fit: null, missing: [], elig: 'not scored yet', show: true } }] : [];
    }),
  };
}

let cache: Promise<FeedPayload | null> | null = null;
export function loadFeed(): Promise<FeedPayload | null> {
  cache ??= Promise.all([loadFeedRaw(), rubric()]).then(([p, m]) => applyRubric(p ? { ...p, jobs: p.jobs.map(fixDateOnly) } : p, m));
  return cache;
}

let rawCache: Promise<FeedPayload | null> | null = null;
function loadFeedRaw(): Promise<FeedPayload | null> {
  // matched.json: every open role that scores 80%+ against his resume, republished into this artifact every few hours.
  rawCache ??= Promise.all([fromUrl(FEED_URL), fromDb(), fromUrl('./apply-feed.json'), scoutFinds(), recentDeltas(), hidden(), fitScores(), fromUrl('./matched.json')]).then(([a, b, cOld, scout, deltas, hide, fits, matched]) => {
    const c = [cOld, matched].filter((x): x is FeedPayload => Boolean(x)).sort((x, y) => y.generatedAt.localeCompare(x.generatedAt))[0] ?? null;
    // Older copies have no scores: fill them in from the hourly score list.
    for (const p of [a, b, c, { jobs: deltas } as FeedPayload]) for (const j of p?.jobs ?? []) if (!j.fit && fits[j.id] != null) j.fit = { score: fits[j.id] };
    const pick = [a, b, c].filter((x): x is FeedPayload => Boolean(x)).sort((x, y) => y.generatedAt.localeCompare(x.generatedAt))[0] ?? null;
    const best = pick && hide.size ? { ...pick, jobs: pick.jobs.filter((j) => !hide.has(j.id)) } : pick;
    // Live GitHub copy already has everything the hourly deltas carry.
    const add = pick === a ? scout : [...deltas, ...scout];
    if (!add.length) return best ? { ...best, jobs: collapse(best.jobs) } : best;
    const seen = new Set((best?.jobs ?? []).flatMap(key));
    const extra = add.filter((j) => {
      const ks = key(j);
      if (ks.some((k) => seen.has(k))) return false;
      ks.forEach((k) => seen.add(k));
      return true;
    });
    return { generatedAt: best?.generatedAt ?? new Date().toISOString(), jobs: collapse([...extra, ...(best?.jobs ?? [])]) };
  });
  return rawCache;
}
