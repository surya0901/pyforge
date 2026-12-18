import { Check, CheckCircle2, Copy, ExternalLink, Mail, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIMITS, PERSONAL, TRACKS } from '../data/strategy';
import {
  funnel, importFromTracker, normCompany, perCompany, portal, removeApp, setStatus, subscribe, syncFromCloud, upsert, weekly, daily,
  STATUS_LABEL, STATUSES, type Application, type AppStatus, type FeedLite,
} from '../lib/applications';
import { getMcp, syncEmail, type SyncResult } from '../lib/emailSync';
import { trackerMarkApplied } from '../lib/trackerSync';
import { loadFeed, roleKey, RUBRIC_MIN, type RubricRole } from '../lib/feed';
import { copyDescription, linkedInOf, loadLinkedIn, warmDescriptions, type OnLinkedIn } from '../lib/jobText';
import { mismatch, tooSenior, pauseCompany, pausedCompanies, skipJob, skipPile, unskip, SKIP_LABEL, type SkipReason } from '../lib/skips';
import { Button, Card, PageTitle } from './ui';
import ReadyToApply from './ReadyToApply';

const TRACKER = 'https://surya0901.github.io/swe-job-tracker/';
const CLAUDE_COPY = 'https://claude.ai/artifact/DnJiMi5L8HtmkeLgZbsJ8o';
const AUTO_SYNC_MS = 2 * 3600000;

const MIN_FIT = RUBRIC_MIN;
interface FeedJob extends FeedLite { alsoIds?: string[]; posted?: string; ageDays?: number; tier: 'target' | 'big' | 'other'; programType?: string; family?: string; found?: string | null; postedKnown?: boolean; onLists?: boolean | null; agent?: boolean; via?: string; note?: string; levelUnclear?: boolean; fit?: { score: number; missing?: string[]; blockers?: string[] } | null; rubric?: RubricRole }

/** Re-render when the application store changes. */
export function usePortal() {
  const [, bump] = useState(0);
  useEffect(() => subscribe(() => bump((x) => x + 1)), []);
  return portal();
}

const STATUS_STYLE: Record<AppStatus, string> = {
  applied: 'border-zinc-700 text-zinc-300',
  oa: 'border-sky-500/50 text-sky-300',
  interview: 'border-violet-500/60 text-violet-300',
  offer: 'border-emerald-500/60 text-emerald-300',
  rejected: 'border-zinc-800 text-zinc-500',
};
const SOURCE_LABEL = { pyforge: 'pyforge', tracker: 'tracker', email: 'from email', manual: 'added by you' } as const;
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
const ago = (iso?: string) => {
  if (!iso) return 'never';
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
};

/** Funnel numbers, shared with Stats. */
export function ApplicationFunnel({ compact = false }: { compact?: boolean }) {
  const data = usePortal();
  const f = funnel(Object.values(data.apps));
  const [view, setView] = useState<'day' | 'week'>('day');
  const w: { label: string; count: number; today?: boolean }[] = view === 'day' ? daily(14, Object.values(data.apps)) : weekly(8, Object.values(data.apps));
  const max = Math.max(1, ...w.map((x) => x.count));
  const pct = (n: number) => (f.total ? `${Math.round((n / f.total) * 100)}%` : '–');
  const cells: [string, number | string, string][] = [
    ['Applied', f.total, `${f.thisWeek} this week`],
    ['Online assessments', f.oa, `${pct(f.oa)} of applications`],
    ['Interviews', f.interview, `${pct(f.interview)} of applications`],
    ['Offers', f.offer, f.offer ? 'congrats' : 'keep going'],
    ['Rejected', f.rejected, `${f.waiting} still waiting`],
  ];
  return (
    <Card className="p-5">
      <div className="flex items-baseline justify-between"><h3 className="font-semibold text-zinc-100">Applications</h3>{data.lastEmailSync && <span className="text-xs text-zinc-500">email checked {ago(data.lastEmailSync)}</span>}</div>
      <div className={`mt-3 grid gap-3 ${compact ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2 md:grid-cols-5'}`}>
        {cells.map(([label, n, sub]) => (
          <div key={label}><div className="tnum text-2xl font-semibold text-zinc-100">{n}</div><div className="text-sm text-zinc-300">{label}</div><div className="text-xs text-zinc-500">{sub}</div></div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs">
        <span className="text-zinc-500">Applied per</span>
        {(['day', 'week'] as const).map((k) => (
          <button key={k} onClick={() => setView(k)} className={`rounded-full px-2.5 py-0.5 ${view === k ? 'bg-zinc-100 text-zinc-900' : 'border border-zinc-800 text-zinc-400 hover:border-zinc-600'}`}>{k === 'day' ? 'Day' : 'Week'}</button>
        ))}
        <span className="ml-auto text-zinc-500">{view === 'day' ? 'last 14 days' : 'last 8 weeks'}</span>
      </div>
      <div className="mt-2 flex h-24 items-end gap-1.5" aria-label={view === 'day' ? 'Applications per day' : 'Applications per week'}>
        {w.map((x) => (
          <div key={x.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="tnum text-[10px] text-zinc-400">{x.count || ''}</span>
            <div className={`w-full rounded-sm ${x.today ? 'bg-violet-400' : 'bg-violet-500/70'}`} style={{ height: `${Math.max(2, (x.count / max) * 56)}px` }} title={`${x.count} applications`} />
            <span className={`whitespace-nowrap text-[10px] ${x.today ? 'font-semibold text-zinc-300' : 'text-zinc-500'}`}>{x.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function JobPortal() {
  const data = usePortal();
  const [tab, setTab] = useState<'apps' | 'ready' | 'openings' | 'skips' | 'strategy'>('apps');
  const [feed, setFeed] = useState<FeedJob[] | null>(null);
  const [hasMail, setHasMail] = useState<boolean | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState<SyncResult | null>(null);
  const syncingRef = useRef(false);

  const runSync = async () => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    setResult(null);
    const r = await syncEmail(setProgress);
    setResult(r);
    setProgress('');
    setSyncing(false);
    syncingRef.current = false;
  };

  useEffect(() => {
    loadFeed().then((d) => { setFeed(d?.jobs ?? []); if (d) importFromTracker(d.jobs); });
    (async () => {
      await syncFromCloud();
      const mcp = await getMcp();
      setHasMail(Boolean(mcp));
      // Check email on open (and every 2 hours while open) so new replies land without a click.
      if (mcp && (!portal().lastEmailSync || Date.now() - Date.parse(portal().lastEmailSync!) > AUTO_SYNC_MS)) runSync();
    })();
    const t = setInterval(() => { if (hasMailRef.current) runSync(); }, AUTO_SYNC_MS);
    return () => clearInterval(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const hasMailRef = useRef(false);
  useEffect(() => { hasMailRef.current = Boolean(hasMail); }, [hasMail]);

  return (
    <div className="max-w-6xl">
      <PageTitle sub="Every application in one place: what you mark here, what you move in the job tracker, and what Claude finds in your Gmail. Replies update the status on their own.">Job portal</PageTitle>
      <div className="mb-5 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <ApplicationFunnel />
        <Card className="p-5">
          <h3 className="flex items-center gap-2 font-semibold text-zinc-100"><Mail size={16} />Email sync</h3>
          {hasMail === null ? <p className="mt-2 text-sm text-zinc-500">Checking for Gmail…</p> : hasMail ? (
            <>
              <p className="mt-1 text-sm text-zinc-400">Claude reads application emails (confirmations, assessments, interviews, rejections, offers) and updates your board. Last checked {ago(data.lastEmailSync)}. It checks again whenever you open this page, at most every 2 hours.</p>
              <Button className="mt-3" onClick={runSync} disabled={syncing}><RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />{syncing ? progress || 'Syncing…' : 'Sync email now'}</Button>
            </>
          ) : (
            <p className="mt-1 text-sm text-zinc-400">Email sync uses your Gmail connector, which only the claude.ai copy of pyforge can reach. <a className="link" href={CLAUDE_COPY} target="_blank" rel="noreferrer">Open pyforge in Claude</a> to sync. Everything you mark on this copy stays linked with the <a className="link" href={TRACKER} target="_blank" rel="noreferrer">job tracker</a>.</p>
          )}
          {result && (
            <div className="mt-3 text-sm">
              {result.error ? <p className="text-amber-300">{result.error}</p> : (
                <>
                  <p className="text-zinc-300">{result.scanned ? `Read ${result.scanned} new emails${result.usedAI ? ' with Claude' : ''}: ${result.created} new applications, ${result.updated} updates.` : 'No new application emails since the last check.'}</p>
                  {result.changes.length > 0 && <ul className="mt-1 list-disc pl-5 text-zinc-400">{result.changes.slice(0, 8).map((c) => <li key={c}>{c}</li>)}</ul>}
                </>
              )}
            </div>
          )}
        </Card>
      </div>

      <div className="mb-4 flex gap-1 border-b border-zinc-800">
        {([['apps', `My applications (${Object.keys(data.apps).length})`], ['ready', 'Ready to apply'], ['openings', 'Openings'], ['skips', 'Skip pile'], ['strategy', 'Strategy']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? 'border-violet-500 text-zinc-100' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}>{label}</button>
        ))}
      </div>
      <>
      {tab === 'apps' && <Applications apps={Object.values(data.apps)} />}
      {tab === 'ready' && <ReadyToApply apps={Object.values(data.apps)} />}
      {tab === 'openings' && <Openings feed={feed} apps={Object.values(data.apps)} />}

      {tab === 'skips' && <SkipPile feed={feed} />}
      {tab === 'strategy' && <Strategy apps={Object.values(data.apps)} />}
      </>
    </div>
  );
}

function Applications({ apps }: { apps: Application[] }) {
  const [kind, setKind] = useState<'all' | 'full_time' | 'internship'>('all');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ company: '', title: '', jobType: 'full_time' as 'full_time' | 'internship', url: '' });
  const [open, setOpen] = useState<string | null>(null);
  const shown = apps.filter((a) => kind === 'all' || a.jobType === kind || (kind === 'full_time' && a.jobType === 'unknown'));
  const add = () => {
    if (!form.company.trim()) return;
    upsert({ company: form.company, title: form.title, status: 'applied', source: 'manual', jobType: form.jobType, url: form.url.startsWith('https://') ? form.url : undefined });
    setForm({ company: '', title: '', jobType: form.jobType, url: '' });
    setAdding(false);
  };
  if (!apps.length) return (
    <Card className="p-6 text-sm text-zinc-400">No applications yet. Mark roles as applied from Openings or Today, sync your email from the claude.ai copy, or <button className="link" onClick={() => setAdding(true)}>add one by hand</button>.
      {adding && <AddForm form={form} setForm={setForm} add={add} />}
    </Card>
  );
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {([['all', 'All'], ['full_time', 'Full-time & rotational'], ['internship', 'Internships']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1 text-sm ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300'}`}>{l}</button>
        ))}
        <button onClick={() => setAdding(!adding)} className="ml-auto flex items-center gap-1 text-sm text-violet-300 hover:underline"><Plus size={14} />Add an application</button>
      </div>
      {adding && <AddForm form={form} setForm={setForm} add={add} />}
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
        {STATUSES.map((s) => {
          const col = shown.filter((a) => a.status === s).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          return (
            <div key={s} className="min-w-0">
              <div className="mb-2 flex items-baseline justify-between"><h4 className="text-sm font-semibold text-zinc-200">{STATUS_LABEL[s]}</h4><span className="tnum text-xs text-zinc-500">{col.length}</span></div>
              <ul className="space-y-2">
                {col.map((a) => (
                  <li key={a.id} className={`rounded-md border bg-zinc-900 p-2.5 ${STATUS_STYLE[a.status]}`}>
                    <button onClick={() => setOpen(open === a.id ? null : a.id)} className="block w-full text-left">
                      <div className="flex items-center gap-1.5"><span className="truncate font-medium text-zinc-100">{a.company}</span>{a.isNJ && <span className="rounded bg-emerald-500/15 px-1 text-[10px] font-semibold text-emerald-300">NJ</span>}{a.jobType === 'internship' && <span className="rounded bg-sky-500/15 px-1 text-[10px] text-sky-300">intern</span>}</div>
                      <div className="line-clamp-2 text-xs text-zinc-400">{a.title}</div>
                      <div className="mt-1 text-[11px] text-zinc-500">Applied {fmtDay(a.appliedAt)} · {SOURCE_LABEL[a.source]}</div>
                    </button>
                    {open === a.id && (
                      <div className="mt-2 border-t border-zinc-800 pt-2 text-xs">
                        <label className="flex items-center gap-2 text-zinc-400">Status
                          <select value={a.status} onChange={(e) => setStatus(a.id, e.target.value as AppStatus)} className="rounded border border-zinc-700 bg-zinc-950 px-1 py-0.5 text-zinc-200">
                            {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
                          </select>
                        </label>
                        <ol className="mt-2 space-y-1 text-zinc-400">{a.events.map((e, i) => <li key={i}>{fmtDay(e.at)}: {STATUS_LABEL[e.status]}{e.note ? ` (${e.note.slice(0, 70)})` : ''}</li>)}</ol>
                        <div className="mt-2 flex gap-3">
                          {a.url?.startsWith('https://') && <a className="link inline-flex items-center gap-1" href={a.url} target="_blank" rel="noreferrer">Posting<ExternalLink size={11} /></a>}
                          <button onClick={() => removeApp(a.id)} className="inline-flex items-center gap-1 text-zinc-500 hover:text-rose-300"><Trash2 size={11} />Remove</button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AddForm({ form, setForm, add }: { form: { company: string; title: string; jobType: 'full_time' | 'internship'; url: string }; setForm: (f: typeof form) => void; add: () => void }) {
  const input = 'rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-100 outline-none focus:border-violet-500';
  return (
    <div className="my-3 flex flex-wrap gap-2 rounded-md border border-zinc-800 bg-zinc-900 p-3">
      <input className={input} placeholder="Company" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
      <input className={`${input} min-w-[14rem] flex-1`} placeholder="Role" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <input className={`${input} min-w-[12rem]`} placeholder="Link (optional)" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
      <select className={input} value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value as 'full_time' | 'internship' })}><option value="full_time">Full-time</option><option value="internship">Internship</option></select>
      <Button onClick={add}>Add as applied</Button>
    </div>
  );
}

// Hours since posting, only when the employer gave an exact time (date-only postings have no real time).
const hoursAgo = (j: FeedJob) => {
  const p = j.posted ?? '';
  if (!j.postedKnown || (j as { dateOnly?: boolean }).dateOnly || !/T\d\d:\d\d/.test(p) || /T(00|12):00(:00)?(\.0+)?Z?$/.test(p)) return null;
  const h = (Date.now() - Date.parse(p)) / 3600000;
  return Number.isFinite(h) && h >= 0 ? h : null;
};
/** The day a role belongs under: its posted date, or the date it was first found when the employer lists none. */
const effDate = (j: FeedJob) => (j.postedKnown && Date.parse(j.posted ?? '')) || Date.parse(j.found ?? '') || 0;
const dayKey = (j: FeedJob) => {
  const t = effDate(j);
  if (!t) return 'none';
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const dayLabel = (k: string) => {
  if (k === 'none') return 'Date not known';
  const d = new Date(`${k}T12:00`), today = new Date();
  today.setHours(12, 0, 0, 0);
  const n = Math.round((today.getTime() - d.getTime()) / 86400000);
  return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
};
/** Rubric score for ranking; roles with no score go after scored ones. */
const scoreOf = (j: FeedJob) => (typeof j.fit?.score === 'number' ? j.fit.score : -1);
const daysSince = (iso?: string | null) => (iso ? Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000)) : null);
const postedLabel = (j: FeedJob) => {
  const d = j.postedKnown ? daysSince(j.posted) : null;
  if (d == null) return 'Posted date not listed by the employer';
  const ago = hoursAgo(j);
  if (ago != null && ago < 24) return `Posted ${ago < 1 ? `${Math.max(1, Math.round(ago * 60))} min ago` : `${Math.floor(ago)}h ago`}`;
  return `Posted ${d === 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : new Date(j.posted!).toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
};

type Counts = Map<string, { last30: number }>;
/**
 * Recommended order: fresh postings at big or NJ companies first, but a great fresh role
 * at a smaller company beats an old one at a famous company. Companies you have already
 * applied to this month sink, so your applications spread out.
 */
function rank(j: FeedJob, counts: Counts): { score: number; why: string } {
  const d = j.postedKnown ? daysSince(j.posted) : null;
  const age = d ?? 12; // no posted date: treat as about two weeks old
  const big = j.tier !== 'other';
  const prog = /rotation|program|development|analyst program|leadership/i.test(`${j.programType ?? ''} ${j.title}`);
  const used = counts.get(normCompany(j.company))?.last30 ?? 0;
  let score = Math.max(0, 21 - age) * 3; // up to 63 for today
  if (big) score += 30;
  if (j.isNJ) score += 25;
  if (prog) score += 12;
  if (j.onLists === false) score += 20; // on the employer's own board only: far fewer applicants
  if (j.fit) score += Math.max(0, j.fit.score - 80); // stronger matches climb
  if (j.agent && /applicant/i.test(j.note ?? '')) score += 8;
  if ((j.family ?? 'swe') === 'swe' || j.family === 'ai_data') score += 5;
  if (age > 30) score -= 25;
  score -= used >= 3 ? 45 : used * 12;
  const bits: string[] = [];
  bits.push(j.isNJ ? (big ? 'Big NJ employer' : 'NJ employer') : big ? 'Big company' : 'Smaller company');
  if (prog) bits.push('program track');
  bits.push(d == null ? 'posted date not listed' : d === 0 ? 'posted today' : d === 1 ? 'posted yesterday' : d < 7 ? `posted ${d} days ago` : `posted ${new Date(j.posted!).toLocaleDateString([], { month: 'short', day: 'numeric' })}`);
  if (j.onLists === false) bits.push('few students have seen it');
  if (used) bits.push(`you already applied here ${used}x this month`);
  return { score, why: bits.join(', ') };
}

/** Copies the role's full description; if the browser blocks the clipboard, shows it to copy by hand. */
function CopyJd({ j }: { j: FeedJob }) {
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'missing'>('idle');
  const [manual, setManual] = useState<string | null>(null);
  const go = async () => {
    setState('copying');
    const r = await copyDescription(j);
    if (typeof r === 'string') { setState(r); setTimeout(() => setState('idle'), 2000); } else { setManual(r.text); setState('idle'); }
  };
  return (
    <>
      <button onClick={go} title="Copy the full job description" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-sm text-zinc-200 hover:border-zinc-500">
        {state === 'copied' ? <><Check size={12} className="text-emerald-300" />Copied</> : state === 'missing' ? 'No JD yet' : state === 'copying' ? 'Copying…' : <><Copy size={12} />Copy JD</>}
      </button>
      {manual && (
        <div className="basis-full">
          <p className="mb-1 text-xs text-zinc-500">Copying is blocked in this window. Click the box, select all and copy. <button onClick={() => setManual(null)} className="text-violet-300 hover:underline">Close</button></p>
          <textarea readOnly value={manual} onFocus={(e) => e.currentTarget.select()} className="h-40 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 text-xs text-zinc-300" />
        </div>
      )}
    </>
  );
}

function JobRow({ j, done, onApplied, onSkip, note, anchor, num, why, li }: { j: FeedJob; done: boolean; onApplied: () => void; onSkip: (r: SkipReason) => void; note?: string; anchor?: string; num?: number; why?: string; li?: OnLinkedIn }) {
  return (
    <li id={anchor} className="scroll-mt-4 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {num != null && <span className="tnum w-7 shrink-0 text-right text-sm font-semibold text-zinc-500">{num}</span>}
        <div className="min-w-0 flex-1">
          <span className="font-medium text-zinc-100">{j.company}</span>
          {j.isNJ && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-px text-[11px] font-semibold text-emerald-300">NJ</span>}
          {j.tier !== 'other' && <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-px text-[11px] text-violet-300">{j.tier === 'target' ? 'your list' : 'big company'}</span>}
          {j.programType === 'Rotational' && <span className="ml-2 rounded bg-sky-500/15 px-1.5 py-px text-[11px] text-sky-300">rotational</span>}
          {j.agent && <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-px text-[11px] text-violet-300" title={j.note || 'Found by the Claude scout agent on the open web'}>{j.via ? `via ${j.via}` : 'agent find'}</span>}
          {li === true && <span className="ml-2 rounded bg-sky-500/15 px-1.5 py-px text-[11px] text-sky-300" title="This role is also posted on LinkedIn">on LinkedIn</span>}
          {li === false && <span className="ml-2 rounded bg-zinc-700/40 px-1.5 py-px text-[11px] text-zinc-300" title="Not found on LinkedIn when checked, so fewer people are likely to see it">not on LinkedIn</span>}
          {j.onLists === false && <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-px text-[11px] text-amber-300" title="Found on the employer's own job board, not on the GitHub new grad lists most students use">not on GitHub lists</span>}
          {j.levelUnclear && <span className="ml-2 rounded bg-zinc-700/40 px-1.5 py-px text-[11px] text-zinc-300" title="The posting doesn't name a level or ask for 2+ years, so it's likely open to new grads. Skim the qualifications before applying.">level not listed</span>}
          {j.fit ? <span className={`ml-2 rounded px-1.5 py-px text-[11px] font-semibold ${j.fit.score >= MIN_FIT ? 'bg-emerald-500/15 text-emerald-300' : 'bg-zinc-700/40 text-zinc-400'}`} title={j.fit.missing?.length ? `Missing from your resume: ${j.fit.missing.join(', ')}` : 'Covers the skills the posting asks for'}>{j.fit.score}% match</span> : (j.rubric?.drop === 'unreadable' ? <span className="ml-2 text-[11px] text-zinc-500" title="Claude read this posting but its requirements were not shown, so it could not be scored. Skim the posting yourself.">requirements not readable</span> : <span className="ml-2 text-[11px] text-zinc-500" title="Claude scores new roles twice a day once their posting text is saved">not scored yet</span>)}
          {note && <span className="ml-2 text-[11px] text-amber-300">{note}</span>}
          <span className="block truncate text-sm text-zinc-400">{j.title} · {j.location}</span>
          <span className="block text-xs text-zinc-500">{why ?? postedLabel(j)}</span>
        </div>
        <a href={j.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-sm text-zinc-200 hover:border-zinc-500">Open<ExternalLink size={12} /></a>
        <CopyJd j={j} />
        {done ? <span className="inline-flex items-center gap-1 text-sm text-emerald-300"><CheckCircle2 size={14} />Applied</span> : (
          <>
            <button onClick={onApplied} className="rounded-md bg-violet-600 px-2.5 py-1 text-sm font-medium text-white hover:bg-violet-700">Applied</button>
            <button onClick={() => onSkip('not_interested')} className="text-sm text-zinc-500 hover:text-zinc-300">Skip</button>
          </>
        )}
      </div>
    </li>
  );
}


function Openings({ feed, apps }: { feed: FeedJob[] | null; apps: Application[] }) {
  const [kind, setKind] = useState<'full_time' | 'internship' | 'programs'>('full_time');
  const [where, setWhere] = useState<'any' | 'nj'>('any');
  const [company, setCompany] = useState<'any' | 'big' | 'mine' | 'new'>('any');
  const [source, setSource] = useState<'any' | 'hidden' | 'scout'>('any');
  const [sort, setSort] = useState<'best' | 'new' | 'priority' | 'score'>('new');
  // Newest posted: each day can be ranked by score on its own, or every day at once.
  const [dayRank, setDayRank] = useState<Record<string, boolean>>({});
  const [rankAll, setRankAll] = useState(true);
  const [within, setWithin] = useState<'any' | '1' | '3' | '7'>('any');
  // Company order is kept fixed while you work through the list, so skipping or applying to one
  // role doesn't send that company's other roles somewhere else in the list.
  const frozen = useRef<{ sig: string; order: Map<string, number> } | null>(null);
  const [family, setFamily] = useState('all');
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [linkedin, setLinkedin] = useState<'any' | 'yes' | 'no'>('any');
  const [liMap, setLiMap] = useState<Map<string, boolean> | null>(null);
  useEffect(() => { loadLinkedIn().then(setLiMap); const t = setTimeout(warmDescriptions, 1500); return () => clearTimeout(t); }, []);
  // Scout finds since the last time you opened Openings (the ones the scout emails you about).
  const [lastVisit] = useState(() => {
    let prev = '';
    try { prev = localStorage.getItem('pyforge.openings.lastVisit') ?? ''; localStorage.setItem('pyforge.openings.lastVisit', new Date().toISOString()); } catch { /* storage off */ }
    return prev || new Date(Date.now() - 86400000).toISOString();
  });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [, bump] = useState(0);
  const skips = skipPile();
  const paused = pausedCompanies();
  const applied = useMemo(() => new Set(apps.flatMap((a) => [a.jobId, ...(a.jobIds ?? [])]).filter(Boolean)), [apps]);
  // Applying to one copy of a role covers its duplicates (other lists, other cities).
  const appliedKeys = useMemo(() => new Set(apps.map((a) => roleKey(a.company, a.title))), [apps]);
  const counts = useMemo(() => new Map(perCompany(apps).map((c) => [normCompany(c.company), c])), [apps]);
  if (!feed) return <p className="text-sm text-zinc-500">Loading openings…</p>;
  const mark = (j: FeedJob) => {
    upsert({ company: j.company, title: j.title, status: 'applied', source: 'pyforge', jobId: j.id, url: j.url, location: j.location, jobType: j.jobType ?? 'full_time', isNJ: j.isNJ });
    trackerMarkApplied(j.id);
  };
  const skip = (j: FeedJob, r: SkipReason) => {
    skipJob(j.id, { reason: r, company: j.company, title: j.title, url: j.url });
    if (r === 'company_limit') pauseCompany(j.company, true);
    bump((x) => x + 1);
  };
  const open = feed.filter((j) => !skips[j.id] && !applied.has(j.id) && !appliedKeys.has(roleKey(j.company, j.title)) && !(j.alsoIds ?? []).some((x) => applied.has(x)) && !paused[j.company.toLowerCase()] && !mismatch(j.title) && !tooSenior(j.title));
  // Roles at 85 or more by his rubric, plus every new grad software and rotational role, unless he asks to see the rest.
  const usable = showAll ? open : open.filter((j) => (j.fit?.score ?? 0) >= MIN_FIT || !!j.rubric?.show);
  const lowFit = open.filter((j) => j.fit && j.fit.score < MIN_FIT && !j.rubric?.show).length;
  const unscored = open.filter((j) => !j.fit && !j.rubric?.show).length;
  const scoutNew = usable.filter((j) => j.agent && (j.found ?? '') > lastVisit);
  const showScout = () => { setSource('scout'); setSort('new'); setWithin('any'); setWhere('any'); setCompany('any'); setFamily('all'); setQ(''); setKind(scoutNew.some((j) => (j.jobType ?? 'full_time') === 'full_time') ? 'full_time' : 'internship'); };
  const appliedCos = new Set(apps.map((a) => normCompany(a.company)));
  const liOf = (j: FeedJob) => linkedInOf(j, liMap);
  const filtered = usable
    .filter((j) => (j.jobType ?? 'full_time') === kind)
    .filter((j) => where === 'any' || j.isNJ)
    .filter((j) => company === 'any' || (company === 'big' ? j.tier !== 'other' : company === 'mine' ? appliedCos.has(normCompany(j.company)) : !appliedCos.has(normCompany(j.company))))
    .filter((j) => source === 'any' || (source === 'scout' ? j.agent : j.onLists === false))
    .filter((j) => linkedin === 'any' || liOf(j) === (linkedin === 'yes'))
    .filter((j) => family === 'all' || (j.family ?? 'swe') === family)
    .filter((j) => { if (within === 'any') return true; const d = j.postedKnown ? daysSince(j.posted) : null; return d != null && d < Number(within); })
    .filter((j) => !q || `${j.company} ${j.title}`.toLowerCase().includes(q.toLowerCase()));
  const kindRoles = usable.filter((j) => (j.jobType ?? 'full_time') === kind);
  // Newest first by posting date (or the date we first saw it); the feed is already in NJ and big company order.
  const scored = new Map(filtered.map((j) => [j.id, rank(j, counts)]));
  if (sort === 'best') filtered.sort((a, b) => scored.get(b.id)!.score - scored.get(a.id)!.score);
  if (sort === 'new') filtered.sort((a, b) => effDate(b) - effDate(a));
  if (sort === 'score') filtered.sort((a, b) => scoreOf(b) - scoreOf(a) || effDate(b) - effDate(a));
  // At most 2 per company in the list; the rest fold under "+N more".
  const byCo = new Map<string, FeedJob[]>();
  for (const j of filtered) { const k = normCompany(j.company); byCo.set(k, [...(byCo.get(k) ?? []), j]); }
  const rows: (FeedJob | { more: string; company: string; n: number } | { day: string; dk: string; n: number; rk: boolean; top: number; un: number })[] = [];
  const toggle = (k: string) => {
    const open = !expanded[k];
    setExpanded({ ...expanded, [k]: open });
    // Closing a long list jumps back to that company instead of leaving you far down the page.
    if (!open) requestAnimationFrame(() => document.getElementById(`co-${k}`)?.scrollIntoView({ block: 'nearest' }));
  };
  const natural: string[] = [];
  for (const j of filtered) { const k = normCompany(j.company); if (!natural.includes(k)) natural.push(k); }
  const sig = [kind, where, company, source, sort, family, q, within, linkedin].join('|');
  if (frozen.current?.sig !== sig) frozen.current = { sig, order: new Map(natural.map((k, i) => [k, i])) };
  const order = frozen.current.order;
  natural.forEach((k, i) => { if (!order.has(k)) order.set(k, natural.length + i); });
  const groups = [...natural].sort((a, b) => order.get(a)! - order.get(b)!);
  // Newest posted is every role in time order (no grouping by company), under a heading for each day.
  // A day can be ranked by score instead; roles with no score go last.
  if (sort === 'new') {
    const days = new Map<string, FeedJob[]>();
    for (const j of filtered) { const k = dayKey(j); days.set(k, [...(days.get(k) ?? []), j]); }
    for (const [k, list] of days) {
      const rk = dayRank[k] ?? rankAll;
      // Scored roles first (newest first, or best score first when ranked), then not scored yet with big companies first.
      const has = (j: FeedJob) => (scoreOf(j) >= 0 ? 1 : 0), big = (j: FeedJob) => (j.tier !== 'other' ? 1 : 0);
      list.sort((a, b) => has(b) - has(a) || (!has(a) && !has(b) ? big(b) - big(a) : 0) || (rk ? scoreOf(b) - scoreOf(a) : 0) || effDate(b) - effDate(a));
      rows.push({ day: dayLabel(k), dk: k, n: list.length, rk, top: Math.max(-1, ...list.map(scoreOf)), un: list.filter((j) => scoreOf(j) < 0).length }, ...list);
    }
  } else for (const k of groups) {
    const all = byCo.get(k)!;
    const j = all[0];
    const show = expanded[k] ? all : all.slice(0, 2);
    rows.push(...show);
    if (all.length > 2) rows.push({ more: k, company: j.company, n: all.length - 2 });
    if (rows.length > 160) break;
  }
  let n = 0;
  const sel = 'rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-200';
  const coNote = (j: FeedJob) => { const c = counts.get(normCompany(j.company)); return c && c.last30 >= 1 ? `you applied here ${c.last30}x this month` : undefined; };
  const kindTabs = (<>
    {([['full_time', 'Full-time & rotational'], ['internship', 'Internships']] as const).map(([k, l]) => (
      <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{l} <span className="tnum opacity-70">{usable.filter((j) => (j.jobType ?? 'full_time') === k).length}</span></button>
    ))}
    <button onClick={() => setKind('programs')} className={`rounded-md px-3 py-1.5 text-sm font-medium ${kind === 'programs' ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>Programs</button>
  </>);
  if (kind === 'programs') return (<div><div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-800 p-3">{kindTabs}</div><Programs /></div>);
  return (
    <div>
      <div className="mb-3 space-y-2 rounded-lg border border-zinc-800 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {kindTabs}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or role" className={`${sel} min-w-[12rem] flex-1`} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Chips label="Location" value={where} set={setWhere} options={[['any', 'Anywhere'], ['nj', 'New Jersey']]} />
          <Chips label="Company" value={company} set={setCompany} options={[['any', 'Any'], ['big', 'Big companies'], ['new', 'New to me'], ['mine', 'Applied before']]} />
          <Chips label="Posted" value={within} set={setWithin} options={[['any', 'Any time'], ['1', 'Today'], ['3', 'Last 3 days'], ['7', 'This week']]} />
          <Chips label="LinkedIn" value={linkedin} set={setLinkedin} options={[['any', 'All'], ['yes', `On LinkedIn ${kindRoles.filter((j) => liOf(j) === true).length}`], ['no', `Not on LinkedIn ${kindRoles.filter((j) => liOf(j) === false).length}`]]} />
          <Chips label="Competition" value={source} set={setSource} options={[['any', 'All'], ['hidden', 'Hidden gems'], ['scout', `Scout finds ${usable.filter((j) => j.agent).length}`]]} />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs text-zinc-500">Role</span>
          <select className={sel} value={family} onChange={(e) => setFamily(e.target.value)} aria-label="Role type"><option value="all">All technical</option><option value="swe">Software and app dev</option><option value="ai_data">AI, ML and data</option><option value="security">Security</option><option value="tech_ops">IT and tech ops</option></select>
          <span className="ml-2 text-xs text-zinc-500">Sort</span>
          <select className={sel} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort"><option value="score">Highest score</option><option value="best">Best to apply first</option><option value="new">Newest posted</option><option value="priority">NJ and big companies first</option></select>
          {sort === 'new' && <button onClick={() => { setRankAll(!rankAll); setDayRank({}); }} className={`rounded-md border px-2 py-1.5 text-xs ${rankAll ? 'border-violet-500/60 bg-violet-500/15 text-violet-200' : 'border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{rankAll ? 'Every day ranked by score' : 'Rank every day by score'}</button>}
          <span className="ml-auto text-xs text-zinc-500">{filtered.length} roles</span>
          {linkedin !== 'any' && <span className="text-xs text-zinc-500">{kindRoles.filter((j) => liOf(j) === null).length} not checked yet</span>}
          {(where !== 'any' || within !== 'any' || company !== 'any' || source !== 'any' || family !== 'all' || linkedin !== 'any' || q) && <button onClick={() => { setWhere('any'); setWithin('any'); setCompany('any'); setSource('any'); setFamily('all'); setLinkedin('any'); setQ(''); }} className="text-xs text-violet-300 hover:underline">Clear filters</button>}
        </div>
      </div>
      <p className="mb-3 text-xs text-zinc-500">
        {showAll ? 'Showing every role, including weak matches and ones not scored yet.' : `Roles that score ${MIN_FIT} or more by your rubric, plus new grad and early career tech roles (software, forward deployed, app dev, data and AI, security, tech ops and rotational programs) that score 80 or more. New grad tech roles and tech internships that haven't been scored yet also show, marked not scored yet, after the scored roles in each day with big companies first. Hiding ${lowFit + unscored} other roles. Roles needing years of experience or failing a hard requirement stay hidden.`}{' '}
        <button onClick={() => setShowAll(!showAll)} className="text-violet-300 hover:underline">{showAll ? `Back to ${MIN_FIT}%+ only` : 'Show all'}</button>
      </p>
      {scoutNew.length > 0 && source !== 'scout' && (
        <button onClick={showScout} className="mb-3 w-full rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2.5 text-left text-sm text-violet-200 hover:bg-violet-500/20">
          {scoutNew.length} new scout finds since you last looked ({scoutNew.filter((j) => j.isNJ).length} in NJ). These are the roles from your scout emails. Show them
        </button>
      )}
      {sort === 'new' && <p className="mb-2 text-xs text-zinc-500">Grouped by the day each role was posted, newest day first. Each day is ranked by score, highest first. Press the button on a day to see it in posted order instead. Roles with no posted date sit under the day they were found.</p>}
      {sort === 'score' && <p className="mb-2 text-xs text-zinc-500">Every role ranked by its rubric score, highest first. Roles not scored yet sit at the end.</p>}
      {sort === 'best' && <p className="mb-2 text-xs text-zinc-500">Apply from the top down. Fresh roles at big and NJ companies come first, and companies you applied to this month move down.</p>}
      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {rows.map((r) => 'day' in r ? (
          <li key={`day-${r.dk}`} className="sticky top-0 z-10 flex flex-wrap items-center gap-x-3 gap-y-1 bg-zinc-900 px-4 py-1.5 text-xs text-zinc-300">
            <span className="font-semibold text-zinc-200">{r.day}</span>
            <span className="text-zinc-500">{r.n} {r.n === 1 ? 'role' : 'roles'}{r.top >= 0 ? ` · top score ${r.top}` : ''}{r.un ? ` · ${r.un} not scored yet` : ''}</span>
            <button onClick={() => setDayRank({ ...dayRank, [r.dk]: !r.rk })} title={r.rk ? 'Back to newest posted first for this day' : "Put this day's highest rated roles on top"} className={`ml-auto rounded-md border px-2 py-0.5 text-[11px] ${r.rk ? 'border-violet-500/60 bg-violet-500/15 text-violet-200' : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'}`}>{r.rk ? 'Ranked by score' : 'Rank by score'}</button>
          </li>
        ) : 'more' in r ? (
          <li key={`more-${r.more}`} className={`px-4 py-1.5 ${expanded[r.more] ? 'sticky bottom-0 bg-zinc-950/95' : ''}`}><button className="text-xs text-violet-300 hover:underline" onClick={() => toggle(r.more)}>{expanded[r.more] ? `Show fewer at ${r.company}` : `+${r.n} more at ${r.company}`}</button></li>
        ) : <JobRow key={r.id} j={r} anchor={`co-${normCompany(r.company)}`} num={sort === 'best' ? ++n : undefined} why={sort === 'best' ? scored.get(r.id)!.why : undefined} done={applied.has(r.id)} onApplied={() => mark(r)} onSkip={(x) => skip(r, x)} note={sort === 'best' ? undefined : coNote(r)} li={liOf(r)} />)}
        {!rows.length && <li className="px-4 py-3 text-sm text-zinc-400">Nothing matches these filters.</li>}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">Hidden gems came straight from employer job boards and are not on the GitHub new grad lists most students use. Scout finds come from LinkedIn, Handshake and career pages. Roles outside your stack start in the Skip pile.</p>
      <p className="hidden">"Not on the big lists" means the role came straight from the employer's own job board and is not on the GitHub new grad lists most students use. Scout agents also search employer career pages, news, LinkedIn and Handshake for roles the lists miss, marked "agent find" or "via LinkedIn". Roles outside your stack (C++, C#, embedded, clearance...) start in the Skip pile.</p>
    </div>
  );
}

function SkipPile({ feed }: { feed: FeedJob[] | null }) {
  const [, bump] = useState(0);
  const pile = skipPile();
  const paused = pausedCompanies();
  const suggested = (feed ?? []).filter((j) => !pile[j.id] && mismatch(j.title));
  const restore = (id: string) => { unskip(id); bump((x) => x + 1); };
  const [showSuggested, setShowSuggested] = useState(false);
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="font-semibold text-zinc-100">Skipped by you <span className="tnum text-sm font-normal text-zinc-500">{Object.keys(pile).length}</span></h3>
        {!Object.keys(pile).length ? <p className="mt-1 text-sm text-zinc-500">Nothing yet. Use Skip on a role and pick a reason.</p> : (
          <ul className="mt-2 divide-y divide-zinc-800">
            {Object.entries(pile).sort((a, b) => b[1].at.localeCompare(a[1].at)).map(([id, s]) => (
              <li key={id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="font-medium text-zinc-200">{s.company}</span><span className="min-w-0 flex-1 truncate text-zinc-400">{s.title}</span>
                <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400">{SKIP_LABEL[s.reason]}</span>
                <button onClick={() => restore(id)} className="text-xs text-violet-300 hover:underline">Restore</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {Object.keys(paused).length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold text-zinc-100">Paused companies</h3>
          <p className="text-sm text-zinc-500">Their roles are hidden from Openings and Today, for companies that limit how often you can apply.</p>
          <ul className="mt-2 flex flex-wrap gap-2">{Object.keys(paused).map((c) => <li key={c}><button onClick={() => { pauseCompany(c, false); bump((x) => x + 1); }} className="rounded-full border border-zinc-700 px-2.5 py-1 text-sm capitalize text-zinc-300 hover:border-zinc-500">{c} · resume</button></li>)}</ul>
        </Card>
      )}
      <Card className="p-5">
        <div className="flex items-baseline justify-between"><h3 className="font-semibold text-zinc-100">Suggested skips <span className="tnum text-sm font-normal text-zinc-500">{suggested.length}</span></h3><button onClick={() => setShowSuggested(!showSuggested)} className="text-sm text-violet-300 hover:underline">{showSuggested ? 'Hide' : 'Show'}</button></div>
        <p className="text-sm text-zinc-500">The title asks for something outside your stack, so these are kept out of Openings. If one fits anyway, open it from here.</p>
        {showSuggested && <ul className="mt-2 divide-y divide-zinc-800">{suggested.slice(0, 200).map((j) => (
          <li key={j.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
            <span className="font-medium text-zinc-200">{j.company}</span><span className="min-w-0 flex-1 truncate text-zinc-400">{j.title}</span>
            <span className="text-xs text-amber-300">{mismatch(j.title)}</span>
            <a className="link text-xs" href={j.url} target="_blank" rel="noreferrer">Open</a>
          </li>
        ))}</ul>}
      </Card>
    </div>
  );
}

interface Program { name: string; org?: string | null; category: 'startup' | 'hackathon' | 'company' | 'fellowship'; what?: string; who?: string; how?: string; deadline?: string | null; deadline_note?: string | null; event_date?: string | null; status?: string; url?: string; confirmed?: boolean; fits_2029?: boolean | null }
const PROGRAM_CATS = [['all', 'All'], ['startup', 'Startups and YC'], ['hackathon', 'Hackathons'], ['company', 'Company programs'], ['fellowship', 'Fellowships']] as const;

function Programs() {
  const [list, setList] = useState<Program[] | null>(null);
  const [at, setAt] = useState<string | null>(null);
  const [cat, setCat] = useState<string>('all');
  const [all, setAll] = useState(false);
  useEffect(() => {
    fetch('./programs.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      const p = Array.isArray(d) ? d : d?.programs;
      setList(Array.isArray(p) ? p : []);
      if (d && !Array.isArray(d) && d.updated) setAt(String(d.updated));
    }).catch(() => setList([]));
  }, []);
  if (!list) return <p className="text-sm text-zinc-500">Loading programs</p>;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const dl = (p: Program) => (p.deadline ? new Date(`${p.deadline}T12:00`) : null);
  const group = (p: Program) => { const d = dl(p); return d ? (d >= today ? 0 : 2) : 1; };
  const rows = list
    .filter((p) => (cat === 'all' || p.category === cat) && (all || p.fits_2029 !== false))
    .sort((a, b) => group(a) - group(b) || (group(a) === 0 ? +dl(a)! - +dl(b)! : group(a) === 2 ? +dl(b)! - +dl(a)! : Number(b.status === 'open') - Number(a.status === 'open')));
  const hidden = list.filter((p) => p.fits_2029 === false).length;
  const days = (p: Program) => { const d = dl(p); return d ? Math.round((+d - +today) / 86400000) : null; };
  const fmt = (s: string) => new Date(`${s}T12:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  const tone = (s?: string) => (s === 'open' ? 'text-emerald-300' : s === 'opening soon' ? 'text-sky-300' : s === 'closed' ? 'text-zinc-500' : 'text-amber-300');
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <Chips label="Type" value={cat} set={setCat} options={PROGRAM_CATS.map(([k, l]) => [k, `${l} ${list.filter((p) => (k === 'all' || p.category === k) && (all || p.fits_2029 !== false)).length}`] as [string, string])} />
        <button onClick={() => setAll(!all)} className="text-xs text-violet-300 hover:underline">{all ? 'Hide ones not open to you' : `Show ${hidden} not open to you`}</button>
        <span className="ml-auto text-xs text-zinc-500">{rows.length} programs</span>
      </div>
      <p className="mb-3 text-xs text-zinc-500">Nearest deadline first, then programs with no date posted yet, then ones whose deadline has passed. A date marked unconfirmed came from a page other than the program's own or an older cycle, so check the source before you plan around it.{at ? ` Updated ${new Date(at).toLocaleDateString()}.` : ''}</p>
      <ul className="space-y-2">
        {rows.map((p) => { const d = days(p); return (
          <li key={p.name} className={`rounded-lg border border-zinc-800 p-3 ${group(p) === 2 ? 'opacity-70' : ''}`}>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium text-zinc-100">{p.name}</span>
              {p.org && <span className="text-xs text-zinc-500">{p.org}</span>}
              <span className={`text-xs ${tone(p.status)}`}>{p.status ?? 'unknown'}</span>
              {p.fits_2029 === false && <span className="text-xs text-rose-300">not open to you</span>}
              <span className="ml-auto text-sm">
                {p.deadline ? <><span className="text-zinc-200">Due {fmt(p.deadline)}</span>{d !== null && d >= 0 && <span className={`ml-1 tnum text-xs ${d <= 14 ? 'text-amber-300' : 'text-zinc-500'}`}>{d === 0 ? 'today' : `in ${d} days`}</span>}{!p.confirmed && <span className="ml-1 text-xs text-amber-300">unconfirmed</span>}</> : <span className="text-xs text-zinc-500">No date posted yet</span>}
              </span>
            </div>
            {p.what && <p className="mt-1 text-sm text-zinc-300">{p.what}</p>}
            {p.who && <p className="mt-1 text-sm text-zinc-400"><span className="text-zinc-500">Who: </span>{p.who}</p>}
            {p.how && <p className="mt-1 text-sm text-zinc-400"><span className="text-zinc-500">How to apply: </span>{p.how}</p>}
            <p className="mt-1 text-xs text-zinc-500">{p.deadline_note}{p.event_date ? ` Event ${fmt(p.event_date)}.` : ''} {p.url && <a className="link" href={p.url} target="_blank" rel="noreferrer">Source <ExternalLink className="inline h-3 w-3" /></a>}</p>
          </li>
        ); })}
      </ul>
    </div>
  );
}

function Strategy({ apps }: { apps: Application[] }) {
  const heavy = perCompany(apps).filter((c) => c.last30 >= 3);
  const google = perCompany(apps).find((c) => c.company.toLowerCase().includes('google'));
  const tracks = [...TRACKS].sort((a, b) => Number(Boolean(b.nj)) - Number(Boolean(a.nj)));
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <h3 className="font-semibold text-zinc-100">What works for you</h3>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] text-zinc-300">{PERSONAL.map((p) => <li key={p}>{p}</li>)}</ul>
      </Card>
      <Card className="p-5">
        <h3 className="font-semibold text-zinc-100">How many roles per company</h3>
        <ul className="mt-2 space-y-2 text-sm">
          {LIMITS.map((l) => (
            <li key={l.company}><span className="font-medium text-zinc-100">{l.company}</span> <span className="text-xs text-zinc-500">({l.kind === 'official' ? 'official rule' : l.kind === 'reported' ? 'reported by candidates' : 'common advice'})</span><br /><span className="text-zinc-300">{l.rule}</span> <a className="link text-xs" href={l.url} target="_blank" rel="noreferrer">source</a></li>
          ))}
        </ul>
        {(heavy.length > 0 || google) && (
          <div className="mt-3 rounded-md border border-amber-500/40 px-3 py-2 text-sm text-amber-200">
            {google && <p>Google: {google.last30} of your 3 allowed applications used in the last 30 days.</p>}
            {heavy.map((c) => <p key={c.company}>{c.company}: {c.last30} applications in 30 days. Hold off unless a role is a much closer match.</p>)}
          </div>
        )}
      </Card>
      <Card className="p-5">
        <h3 className="font-semibold text-zinc-100">Less crowded tracks worth applying to</h3>
        <p className="mt-1 text-sm text-zinc-400">This is the pattern your brother used at Vanguard: same company and program, but the track without "Software Engineer" in the title gets fewer applicants and often a lighter technical screen. You still keep the brand, the pay band, and a path into engineering later. New Jersey programs first.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-zinc-500"><tr><th className="py-1.5 pr-3">Company</th><th className="pr-3">Everyone applies to</th><th className="pr-3">Consider instead</th><th>Why</th></tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {tracks.map((t) => (
                <tr key={t.company + t.program} className="align-top">
                  <td className="py-2 pr-3"><a className="link" href={t.url} target="_blank" rel="noreferrer">{t.company}</a>{t.nj && <div className="text-[11px] text-emerald-300">{t.nj}</div>}<div className="text-[11px] text-zinc-500">{t.program}</div></td>
                  <td className="py-2 pr-3 text-zinc-400">{t.crowded}</td>
                  <td className="py-2 pr-3 font-medium text-zinc-100">{t.underrated}</td>
                  <td className="py-2 text-zinc-300">{t.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Chips<T extends string>({ label, value, set, options }: { label: string; value: T; set: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-zinc-500">{label}</span>
      {options.map(([k, l]) => (
        <button key={k} onClick={() => set(k)} className={`rounded-full px-2.5 py-0.5 text-xs ${value === k ? 'bg-zinc-100 text-zinc-900' : 'border border-zinc-800 text-zinc-400 hover:border-zinc-600'}`}>{l}</button>
      ))}
    </div>
  );
}
