import { CheckCircle2, ExternalLink, Mail, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIMITS, PERSONAL, TRACKS } from '../data/strategy';
import {
  funnel, importFromTracker, normCompany, perCompany, portal, removeApp, setStatus, subscribe, syncFromCloud, upsert, weekly,
  STATUS_LABEL, STATUSES, type Application, type AppStatus, type FeedLite,
} from '../lib/applications';
import { getMcp, syncEmail, type SyncResult } from '../lib/emailSync';
import { trackerMarkApplied } from '../lib/trackerSync';
import { loadFeed } from '../lib/feed';
import { mismatch, tooSenior, pauseCompany, pausedCompanies, skipJob, skipPile, unskip, SKIP_LABEL, type SkipReason } from '../lib/skips';
import { Button, Card, PageTitle } from './ui';
import Review from './Review';
import ResumesReady from './ResumesReady';
import { loadReady, readyFor, type ReadyResume } from '../lib/resumes';
import ProfileEditor from './ProfileEditor';
import { loadIndex, tailor, type IndexEntry } from '../lib/tailor/engine';
import { loadProfile } from '../lib/tailor/profile';
import { FULL_POSTING, loadPostings } from '../lib/tailor/support';
import { getSample } from '../lib/cloud';
import { getLocal, setLocal } from '../lib/storage';

const TRACKER = 'https://surya0901.github.io/swe-job-tracker/';
const CLAUDE_COPY = 'https://claude.ai/artifact/DnJiMi5L8HtmkeLgZbsJ8o';
const AUTO_SYNC_MS = 2 * 3600000;

interface FeedJob extends FeedLite { posted?: string; ageDays?: number; tier: 'target' | 'big' | 'other'; programType?: string; family?: string; found?: string | null; postedKnown?: boolean; onLists?: boolean | null; agent?: boolean; via?: string; note?: string }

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
  const w = weekly(8, Object.values(data.apps));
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
      <div className="mt-4 flex h-16 items-end gap-1.5" aria-label="Applications per week">
        {w.map((x) => (
          <div key={x.label} className="flex flex-1 flex-col items-center gap-1">
            <div className="w-full rounded-sm bg-violet-500/70" style={{ height: `${Math.max(2, (x.count / max) * 48)}px` }} title={`${x.count} applications`} />
            <span className="text-[10px] text-zinc-500">{x.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function JobPortal() {
  const data = usePortal();
  const [tab, setTab] = useState<'apps' | 'openings' | 'resumes' | 'ready' | 'skips' | 'strategy' | 'profile'>('apps');
  const [resumes, setResumes] = useState<Record<string, ReadyResume>>({});
  const [focusResume, setFocusResume] = useState<string | null>(null);
  useEffect(() => { loadReady().then(setResumes); }, []);
  const [feed, setFeed] = useState<FeedJob[] | null>(null);
  const [reviewing, setReviewing] = useState<FeedJob | null>(null);
  const [index, setIndex] = useState<Record<string, IndexEntry>>({});
  const [auto, setAuto] = useState('');
  const refreshIndex = () => loadIndex().then(setIndex);
  useEffect(() => { void refreshIndex(); }, []);
  // Auto drafts: new roles that clear your fit threshold and have a full posting get a
  // resume and cover letter waiting in Ready to Review (claude.ai copy, a few per day).
  useEffect(() => {
    if (!feed?.length) return;
    let stop = false;
    (async () => {
      const set = draftSettings();
      if (!set.auto || !(await getSample())) return;
      const dayKey = `pyforge.autoDraft.${new Date().toLocaleDateString('en-CA')}`;
      let used = getLocal<number>(dayKey, 0);
      if (used >= set.perDay) return;
      const [idx, posts, profile] = await Promise.all([loadIndex(), loadPostings(), loadProfile()]);
      const counts = new Map(perCompany(Object.values(portal().apps)).map((c) => [normCompany(c.company), c]));
      const applied = new Set(Object.values(portal().apps).map((a) => a.jobId).filter(Boolean));
      const skips = skipPile();
      const cands = feed
        .filter((j) => !idx[j.id] && !applied.has(j.id) && !skips[j.id] && !mismatch(j.title) && !tooSenior(j.title) && (posts[j.id]?.length ?? 0) >= FULL_POSTING && (!j.postedKnown || (Date.now() - Date.parse(j.posted ?? '')) < 10 * 86400000))
        .sort((a, b) => rank(b, counts).score - rank(a, counts).score)
        .slice(0, set.perDay * 3);
      for (const j of cands) {
        if (stop || used >= set.perDay) break;
        setAuto(`Drafting ${j.company}: ${j.title}`);
        const d = await tailor({ id: j.id, company: j.company, title: j.title, location: j.location ?? '', url: j.url ?? '', posted: j.posted, jobType: j.jobType }, posts[j.id], profile, undefined, { auto: true, threshold: set.threshold });
        if (d.status === 'ready') { used++; setLocal(dayKey, used); }
        await refreshIndex();
      }
      setAuto('');
    })();
    return () => { stop = true; };
  }, [feed]); // eslint-disable-line react-hooks/exhaustive-deps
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
        {([['apps', `My applications (${Object.keys(data.apps).length})`], ['openings', 'Openings'], ['resumes', `Resumes ready (${Object.values(resumes).filter((r) => r.decision === 'Apply').length})`], ['ready', `Ready to review (${Object.values(index).filter((e) => e.status === 'ready').length})`], ['skips', 'Skip pile'], ['strategy', 'Strategy'], ['profile', 'Profile']] as const).map(([k, label]) => (
          <button key={k} onClick={() => { setTab(k); setReviewing(null); }} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? 'border-violet-500 text-zinc-100' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}>{label}</button>
        ))}
      </div>
      {auto && <p className="mb-3 text-sm text-zinc-400">{auto}…</p>}
      {reviewing ? (
        <Review job={{ id: reviewing.id, company: reviewing.company, title: reviewing.title, location: reviewing.location ?? '', url: reviewing.url ?? '', posted: reviewing.posted, jobType: reviewing.jobType }}
          done={Object.values(data.apps).some((a) => a.jobId === reviewing.id)}
          onClose={() => { setReviewing(null); void refreshIndex(); }}
          onApplied={() => { markJobApplied(reviewing); }}
          onSkip={() => { skipJob(reviewing.id, { reason: 'not_interested', company: reviewing.company, title: reviewing.title, url: reviewing.url }); setReviewing(null); }} />
      ) : <>
      {tab === 'apps' && <Applications apps={Object.values(data.apps)} />}
      {tab === 'openings' && <Openings feed={feed} apps={Object.values(data.apps)} index={index} onTailor={setReviewing} resumes={resumes} onResume={(id) => { setFocusResume(id); setTab('resumes'); }} />}
      {tab === 'resumes' && <ResumesReady ready={resumes} focus={focusResume} applied={(r) => Object.values(data.apps).some((a) => a.jobId === r.jobId || (normCompany(a.company) === normCompany(r.company) && a.title === r.title))} onApplied={(r) => upsert({ company: r.company, title: r.title, status: 'applied', source: 'pyforge', jobId: r.jobId, url: r.url, location: r.location, jobType: 'full_time' })} />}
      {tab === 'ready' && <ReadyQueue feed={feed} index={index} onOpen={setReviewing} />}
      {tab === 'profile' && <ProfileEditor />}
      {tab === 'skips' && <SkipPile feed={feed} />}
      {tab === 'strategy' && <Strategy apps={Object.values(data.apps)} />}
      </>}
    </div>
  );
}

function markJobApplied(j: FeedJob) {
  upsert({ company: j.company, title: j.title, status: 'applied', source: 'pyforge', jobId: j.id, url: j.url, location: j.location, jobType: j.jobType ?? 'full_time', isNJ: j.isNJ });
  trackerMarkApplied(j.id);
}
export interface DraftSettings { auto: boolean; threshold: number; perDay: number }
export const draftSettings = () => getLocal<DraftSettings>('pyforge.draftSettings.v2', { auto: false, threshold: 60, perDay: 3 });

function ReadyQueue({ feed, index, onOpen }: { feed: FeedJob[] | null; index: Record<string, IndexEntry>; onOpen: (j: FeedJob) => void }) {
  const [set, setSet] = useState(draftSettings());
  const save = (s: DraftSettings) => { setSet(s); setLocal('pyforge.draftSettings.v2', s); };
  const byId = new Map((feed ?? []).map((j) => [j.id, j]));
  const rows = Object.entries(index).sort((a, b) => b[1].at.localeCompare(a[1].at));
  const open = (id: string, e: IndexEntry) => onOpen(byId.get(id) ?? ({ id, company: e.company, title: e.title, location: '', url: '', tier: 'other' } as FeedJob));
  const sel = 'rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-sm text-zinc-200';
  return (
    <div className="space-y-4">
      <Card className="p-4 text-sm text-zinc-300">
        <p>New roles that clear your fit threshold and have a full posting get a tailored resume and cover letter drafted automatically when you open this page in the claude.ai copy. Review them here, then Apply with Claude.</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2"><input type="checkbox" checked={set.auto} onChange={(e) => save({ ...set, auto: e.target.checked })} />Draft automatically</label>
          <label className="flex items-center gap-2">Base match at least <input type="number" min={0} max={100} value={set.threshold} onChange={(e) => save({ ...set, threshold: Number(e.target.value) || 0 })} className={`${sel} w-16`} /></label>
          <label className="flex items-center gap-2">Up to <input type="number" min={0} max={15} value={set.perDay} onChange={(e) => save({ ...set, perDay: Number(e.target.value) || 0 })} className={`${sel} w-14`} /> drafts a day</label>
        </div>
      </Card>
      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {rows.map(([id, e]) => (
          <li key={id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <span className="font-medium text-zinc-100">{e.company}</span>
              {e.auto && <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-px text-[11px] text-violet-300">auto</span>}
              <span className="block truncate text-sm text-zinc-400">{e.title}</span>
              <span className="block text-xs text-zinc-500">{e.status === 'ready' ? 'Ready to review' : e.status === 'reviewed' ? 'Reviewed, handed to Claude' : e.status === 'working' ? 'Drafting' : 'Needs you'} · Estimated Resume Match {e.base ?? '?'} → {e.tailored ?? '?'}</span>
            </div>
            <Button variant={e.status === 'ready' ? 'primary' : 'subtle'} onClick={() => open(id, e)}>{e.status === 'ready' ? 'Review' : 'Open'}</Button>
          </li>
        ))}
        {!rows.length && <li className="px-4 py-3 text-sm text-zinc-400">Nothing drafted yet. Tap Tailor for 95+ on any opening, or leave automatic drafting on.</li>}
      </ul>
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

const daysSince = (iso?: string | null) => (iso ? Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86400000)) : null);
const postedLabel = (j: FeedJob) => {
  const d = j.postedKnown ? daysSince(j.posted) : null;
  if (d == null) return 'Posted date not listed by the employer';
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
  if (j.onLists === false) score += 10;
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

function JobRow({ j, done, onApplied, onSkip, note, anchor, num, why, onTailor, draft, ready, onResume }: { j: FeedJob; done: boolean; onApplied: () => void; onSkip: (r: SkipReason) => void; note?: string; anchor?: string; num?: number; why?: string; onTailor?: () => void; draft?: IndexEntry; ready?: ReadyResume; onResume?: (id: string) => void }) {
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
          {j.onLists === false && <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-px text-[11px] text-amber-300" title="Found on the employer's own job board, not on the GitHub new grad lists most students use">not on the big lists</span>}
          {note && <span className="ml-2 text-[11px] text-amber-300">{note}</span>}
          <span className="block truncate text-sm text-zinc-400">{j.title} · {j.location}</span>
          <span className="block text-xs text-zinc-500">{why ?? postedLabel(j)}</span>
        </div>
        {ready && ready.decision === 'Apply' ? <button onClick={() => onResume?.(ready.jobId)} className="rounded-md bg-emerald-600 px-2.5 py-1 text-sm font-medium text-white hover:bg-emerald-700">Resume ready · {ready.score}</button> : ready ? <span className="text-xs text-zinc-500">scored {ready.baseScore}, skipped</span> :
        onTailor && <button onClick={onTailor} className={`rounded-md px-2.5 py-1 text-sm font-medium ${draft?.status === 'ready' ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'border border-violet-500/60 text-violet-200 hover:bg-violet-500/10'}`}>{draft?.status === 'ready' || draft?.status === 'reviewed' ? `Review ${draft.tailored ?? ''}` : 'Tailor for 95+'}</button>}
        <a href={j.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-sm text-zinc-200 hover:border-zinc-500">Open<ExternalLink size={12} /></a>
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

const dateOf = (j: FeedJob) => (j.postedKnown ? Date.parse(j.posted ?? '') || 0 : 0);

function Openings({ feed, apps, index, onTailor, resumes, onResume }: { feed: FeedJob[] | null; apps: Application[]; index: Record<string, IndexEntry>; onTailor: (j: FeedJob) => void; resumes: Record<string, ReadyResume>; onResume: (jobId: string) => void }) {
  const [kind, setKind] = useState<'full_time' | 'internship'>('full_time');
  const [scope, setScope] = useState<'all' | 'nj' | 'big' | 'unseen' | 'agent' | 'mine'>('all');
  const [sort, setSort] = useState<'best' | 'new' | 'priority'>('best');
  // Company order is kept fixed while you work through the list, so skipping or applying to one
  // role doesn't send that company's other roles somewhere else in the list.
  const frozen = useRef<{ sig: string; order: Map<string, number> } | null>(null);
  const [family, setFamily] = useState('all');
  const [q, setQ] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [, bump] = useState(0);
  const skips = skipPile();
  const paused = pausedCompanies();
  const applied = useMemo(() => new Set(apps.map((a) => a.jobId).filter(Boolean)), [apps]);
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
  const usable = feed.filter((j) => !skips[j.id] && !applied.has(j.id) && !paused[j.company.toLowerCase()] && !mismatch(j.title) && !tooSenior(j.title));
  const appliedCos = new Set(apps.map((a) => normCompany(a.company)));
  const filtered = usable
    .filter((j) => (j.jobType ?? 'full_time') === kind)
    .filter((j) => scope === 'all' || (scope === 'nj' ? j.isNJ : scope === 'big' ? j.tier !== 'other' : scope === 'agent' ? j.agent : scope === 'mine' ? appliedCos.has(normCompany(j.company)) : j.onLists === false))
    .filter((j) => family === 'all' || (j.family ?? 'swe') === family)
    .filter((j) => !q || `${j.company} ${j.title}`.toLowerCase().includes(q.toLowerCase()));
  // Newest first by posting date (or the date we first saw it); the feed is already in NJ and big company order.
  const scored = new Map(filtered.map((j) => [j.id, rank(j, counts)]));
  if (sort === 'best') filtered.sort((a, b) => scored.get(b.id)!.score - scored.get(a.id)!.score);
  if (sort === 'new') filtered.sort((a, b) => dateOf(b) - dateOf(a));
  // At most 2 per company in the list; the rest fold under "+N more".
  const byCo = new Map<string, FeedJob[]>();
  for (const j of filtered) { const k = normCompany(j.company); byCo.set(k, [...(byCo.get(k) ?? []), j]); }
  const rows: (FeedJob | { more: string; company: string; n: number })[] = [];
  const toggle = (k: string) => {
    const open = !expanded[k];
    setExpanded({ ...expanded, [k]: open });
    // Closing a long list jumps back to that company instead of leaving you far down the page.
    if (!open) requestAnimationFrame(() => document.getElementById(`co-${k}`)?.scrollIntoView({ block: 'nearest' }));
  };
  const natural: string[] = [];
  for (const j of filtered) { const k = normCompany(j.company); if (!natural.includes(k)) natural.push(k); }
  const sig = [kind, scope, sort, family, q].join('|');
  if (frozen.current?.sig !== sig) frozen.current = { sig, order: new Map(natural.map((k, i) => [k, i])) };
  const order = frozen.current.order;
  natural.forEach((k, i) => { if (!order.has(k)) order.set(k, natural.length + i); });
  const groups = [...natural].sort((a, b) => order.get(a)! - order.get(b)!);
  for (const k of groups) {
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
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {([['full_time', 'Full-time & rotational'], ['internship', 'Internships']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1 text-sm ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300'}`}>{l} <span className="tnum opacity-70">{usable.filter((j) => (j.jobType ?? 'full_time') === k).length}</span></button>
        ))}
        <select className={sel} value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} aria-label="Companies"><option value="all">All companies</option><option value="mine">Companies I applied to</option><option value="unseen">Not on the big lists (less competition)</option><option value="agent">Found by the scout agents</option><option value="nj">New Jersey only</option><option value="big">Big companies only</option></select>
        <select className={sel} value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} aria-label="Sort"><option value="best">Recommended order</option><option value="new">Newest posted first</option><option value="priority">NJ and big companies first</option></select>
        <select className={sel} value={family} onChange={(e) => setFamily(e.target.value)} aria-label="Role type"><option value="all">All technical roles</option><option value="swe">Software and app dev</option><option value="ai_data">AI, ML and data</option><option value="security">Security</option><option value="tech_ops">IT and tech ops</option></select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or role" className={`${sel} min-w-[12rem] flex-1`} />
      </div>
      {sort === 'best' && <p className="mb-2 text-sm text-zinc-400">Apply from the top down. Fresh roles at big and NJ companies come first, a fresh role at a smaller company beats an old one at a famous company, and companies you already applied to this month move down so you spread out.</p>}
      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {rows.map((r) => 'more' in r ? (
          <li key={`more-${r.more}`} className={`px-4 py-1.5 ${expanded[r.more] ? 'sticky bottom-0 bg-zinc-950/95' : ''}`}><button className="text-xs text-violet-300 hover:underline" onClick={() => toggle(r.more)}>{expanded[r.more] ? `Show fewer at ${r.company}` : `+${r.n} more at ${r.company}`}</button></li>
        ) : <JobRow key={r.id} j={r} onTailor={() => onTailor(r)} draft={index[r.id]} ready={readyFor(resumes, r)} onResume={onResume} anchor={`co-${normCompany(r.company)}`} num={sort === 'best' ? ++n : undefined} why={sort === 'best' ? scored.get(r.id)!.why : undefined} done={applied.has(r.id)} onApplied={() => mark(r)} onSkip={(x) => skip(r, x)} note={sort === 'best' ? undefined : coNote(r)} />)}
        {!rows.length && <li className="px-4 py-3 text-sm text-zinc-400">Nothing matches these filters.</li>}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">"Not on the big lists" means the role came straight from the employer's own job board and is not on the GitHub new grad lists most students use. Scout agents also search employer career pages, news, LinkedIn and Handshake for roles the lists miss, marked "agent find" or "via LinkedIn". Roles outside your stack (C++, C#, embedded, clearance...) start in the Skip pile.</p>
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
