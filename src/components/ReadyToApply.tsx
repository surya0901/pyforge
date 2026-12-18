import { CheckCircle2, ExternalLink, FileText } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { upsert, type Application } from '../lib/applications';
import { roleKey } from '../lib/feed';
import { Card } from './ui';

/** One tailored resume, published with the app under ./resumes/ (index.json lists them). */
export interface Ready {
  n?: number; id?: string; company: string; title: string; url: string; file: string;
  ats: number; fit?: number; gaps?: string[]; location?: string; at?: string;
}

export async function loadReady(): Promise<Ready[]> {
  try {
    const r = await fetch(`./resumes/index.json?t=${Date.now()}`, { cache: 'no-store' });
    return r.ok ? ((await r.json()) as Ready[]) : [];
  } catch { return []; }
}

export const resumeHref = (r: Ready) => `./resumes/${encodeURIComponent(r.file)}`;

export default function ReadyToApply({ apps }: { apps: Application[] }) {
  const [list, setList] = useState<Ready[] | null>(null);
  const [showDone, setShowDone] = useState(false);
  useEffect(() => { loadReady().then(setList); }, []);
  const appliedKeys = useMemo(() => new Set(apps.map((a) => roleKey(a.company, a.title))), [apps]);
  if (!list) return <p className="text-sm text-zinc-500">Loading resumes…</p>;
  const isDone = (r: Ready) => appliedKeys.has(roleKey(r.company, r.title));
  const todo = list.filter((r) => !isDone(r)).sort((a, b) => b.ats - a.ats || (b.at ?? '').localeCompare(a.at ?? ''));
  const done = list.filter(isDone);
  const mark = (r: Ready) => upsert({ company: r.company, title: r.title, status: 'applied', source: 'pyforge', jobId: r.id, url: r.url, location: r.location, jobType: 'full_time', isNJ: /\bNJ\b|New Jersey/.test(r.location ?? '') });
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-400">
        Each role here scored 85 or more on your rubric, so a resume tailored to it was made in your Citadel format. Open the posting, attach the resume, submit, then tap Applied. New ones are added in the background.
      </p>
      {!todo.length && <Card className="p-5 text-sm text-zinc-400">You have applied to every ready role. New resumes show up here as good matches come in.</Card>}
      <ul className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
        {todo.map((r) => (
          <li key={r.file} className="px-4 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="min-w-0 flex-1">
                <span className="font-medium text-zinc-100">{r.company}</span>
                <span className="ml-2 rounded bg-emerald-500/15 px-1.5 py-px text-[11px] font-semibold text-emerald-300" title={r.gaps?.length ? `Still missing: ${r.gaps.join('; ')}` : 'Covers the posting'}>ATS {r.ats}</span>
                <span className="block text-sm text-zinc-400">{r.title}{r.location ? ` · ${r.location}` : ''}</span>
                {r.gaps?.length ? <span className="block text-xs text-zinc-500">Gaps: {r.gaps.slice(0, 2).join('; ')}</span> : null}
              </div>
              <div className="flex items-center gap-2">
                <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1.5 text-sm text-zinc-200 hover:border-zinc-500">Posting<ExternalLink size={12} /></a>
                <a href={resumeHref(r)} target="_blank" rel="noreferrer" download={r.file} className="inline-flex items-center gap-1 rounded-md border border-emerald-600/60 px-2.5 py-1.5 text-sm text-emerald-200 hover:border-emerald-400">Resume<FileText size={12} /></a>
                <button onClick={() => mark(r)} className="rounded-md bg-violet-600 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-violet-700">Applied</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {done.length > 0 && (
        <div>
          <button onClick={() => setShowDone(!showDone)} className="text-sm text-violet-300 hover:underline">{showDone ? 'Hide' : 'Show'} {done.length} you already applied to</button>
          {showDone && <ul className="mt-2 space-y-1 text-sm text-zinc-400">{done.map((r) => (
            <li key={r.file} className="flex items-center gap-2"><CheckCircle2 size={14} className="text-emerald-300" />{r.company} · {r.title} <a className="link text-xs" href={resumeHref(r)} target="_blank" rel="noreferrer">resume</a></li>
          ))}</ul>}
        </div>
      )}
    </div>
  );
}
