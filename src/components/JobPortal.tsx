import { CheckCircle2, ExternalLink, Mail, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LIMITS, PERSONAL, TRACKS } from '../data/strategy';
import {
  funnel, importFromTracker, perCompany, portal, removeApp, setStatus, subscribe, syncFromCloud, upsert, weekly,
  STATUS_LABEL, STATUSES, type Application, type AppStatus, type FeedLite,
} from '../lib/applications';
import { getMcp, syncEmail, type SyncResult } from '../lib/emailSync';
import { trackerMarkApplied } from '../lib/trackerSync';
import { Button, Card, PageTitle } from './ui';

export const FEED_URL = /github\.io$/.test(location.hostname)
  ? `${location.origin}/swe-job-tracker/data/apply-feed.json`
  : 'https://surya0901.github.io/swe-job-tracker/data/apply-feed.json';
const TRACKER = 'https://surya0901.github.io/swe-job-tracker/';
const CLAUDE_COPY = 'https://claude.ai/artifact/DnJiMi5L8HtmkeLgZbsJ8o';
const AUTO_SYNC_MS = 2 * 3600000;

interface FeedJob extends FeedLite { posted?: string; ageDays?: number; tier: 'target' | 'big' | 'other'; programType?: string; family?: string }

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
  const [tab, setTab] = useState<'apps' | 'openings' | 'strategy'>('apps');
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
    fetch(FEED_URL, { cache: 'no-store' }).then((r) => r.json()).then((d) => { setFeed(d.jobs); importFromTracker(d.jobs); }).catch(() => setFeed([]));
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
        {([['apps', `My applications (${Object.keys(data.apps).length})`], ['openings', 'Openings'], ['strategy', 'Strategy']] as const).map(([k, label]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? 'border-violet-500 text-zinc-100' : 'border-transparent text-zinc-400 hover:text-zinc-200'}`}>{label}</button>
        ))}
      </div>
      {tab === 'apps' && <Applications apps={Object.values(data.apps)} />}
      {tab === 'openings' && <Openings feed={feed} apps={Object.values(data.apps)} />}
      {tab === 'strategy' && <Strategy apps={Object.values(data.apps)} />}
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

function Openings({ feed, apps }: { feed: FeedJob[] | null; apps: Application[] }) {
  const [kind, setKind] = useState<'full_time' | 'internship'>('full_time');
  const [scope, setScope] = useState<'all' | 'nj' | 'big'>('all');
  const [family, setFamily] = useState('all');
  const [q, setQ] = useState('');
  const applied = useMemo(() => new Set(apps.map((a) => a.jobId).filter(Boolean)), [apps]);
  const counts = useMemo(() => new Map(perCompany(apps).map((c) => [c.company.toLowerCase(), c])), [apps]);
  if (!feed) return <p className="text-sm text-zinc-500">Loading openings…</p>;
  const list = feed
    .filter((j) => (j.jobType ?? 'full_time') === kind)
    .filter((j) => scope === 'all' || (scope === 'nj' ? j.isNJ : j.tier !== 'other'))
    .filter((j) => family === 'all' || (j.family ?? 'swe') === family)
    .filter((j) => !q || `${j.company} ${j.title}`.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 150);
  const mark = (j: FeedJob) => {
    upsert({ company: j.company, title: j.title, status: 'applied', source: 'pyforge', jobId: j.id, url: j.url, location: j.location, jobType: j.jobType ?? 'full_time', isNJ: j.isNJ });
    trackerMarkApplied(j.id);
  };
  const sel = 'rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-200';
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {([['full_time', 'Full-time & rotational'], ['internship', 'Internships']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1 text-sm ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300'}`}>{l} <span className="tnum opacity-70">{feed.filter((j) => (j.jobType ?? 'full_time') === k).length}</span></button>
        ))}
        <select className={sel} value={scope} onChange={(e) => setScope(e.target.value as typeof scope)} aria-label="Companies"><option value="all">All companies (NJ and big first)</option><option value="nj">New Jersey only</option><option value="big">Big companies only</option></select>
        <select className={sel} value={family} onChange={(e) => setFamily(e.target.value)} aria-label="Role type"><option value="all">All technical roles</option><option value="swe">Software and app dev</option><option value="ai_data">AI, ML and data</option><option value="security">Security</option><option value="tech_ops">IT and tech ops</option></select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or role" className={`${sel} min-w-[12rem] flex-1`} />
      </div>
      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {list.map((j) => {
          const c = counts.get(j.company.toLowerCase());
          const done = applied.has(j.id);
          return (
            <li key={j.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <span className="font-medium text-zinc-100">{j.company}</span>
                {j.isNJ && <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-px text-[11px] font-semibold text-emerald-300">NJ</span>}
                {j.tier !== 'other' && <span className="ml-2 rounded bg-violet-500/15 px-1.5 py-px text-[11px] text-violet-300">{j.tier === 'target' ? 'your list' : 'big company'}</span>}
                {j.programType === 'Rotational' && <span className="ml-2 rounded bg-sky-500/15 px-1.5 py-px text-[11px] text-sky-300">rotational</span>}
                {c && c.last30 >= 2 && <span className="ml-2 text-[11px] text-amber-300">{c.last30} applied here this month</span>}
                <span className="block truncate text-sm text-zinc-400">{j.title} · {j.location}</span>
              </div>
              <a href={j.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-sm text-zinc-200 hover:border-zinc-500">Open<ExternalLink size={12} /></a>
              {done ? <span className="inline-flex items-center gap-1 text-sm text-emerald-300"><CheckCircle2 size={14} />Applied</span> : <button onClick={() => mark(j)} className="rounded-md bg-violet-600 px-2.5 py-1 text-sm font-medium text-white hover:bg-violet-700">Applied</button>}
            </li>
          );
        })}
        {!list.length && <li className="px-4 py-3 text-sm text-zinc-400">Nothing matches these filters.</li>}
      </ul>
      <p className="mt-2 text-xs text-zinc-500">Showing up to 150, New Jersey and big companies first, then newest. The full list with every filter is in the <a className="link" href={TRACKER} target="_blank" rel="noreferrer">job tracker</a>.</p>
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
