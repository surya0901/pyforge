import { CheckCircle2, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { loadFile, type ReadyResume } from '../lib/resumes';
import { saveFile } from '../lib/tailor/support';
import { Card } from './ui';

export default function ResumesReady({ ready, applied, onApplied, focus }: { ready: Record<string, ReadyResume>; applied: (r: ReadyResume) => boolean; onApplied: (r: ReadyResume) => void; focus?: string | null }) {
  const rows = Object.values(ready).filter((r) => r.decision === 'Apply').sort((a, b) => (b.score - a.score) || b.at.localeCompare(a.at));
  const skipped = Object.values(ready).filter((r) => r.decision !== 'Apply');
  if (!rows.length) return <Card className="p-5 text-sm text-zinc-400">No resumes yet. New roles that score 85 or more get a resume and cover letter here automatically.</Card>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-400">Each role here scored 85 or more against your resume, so a tailored resume and cover letter were made in your usual format. Open the posting, download both, submit, then tap Applied.</p>
      {rows.map((r) => <ResumeCard key={r.jobId} r={r} done={applied(r)} onApplied={() => onApplied(r)} open={focus === r.jobId} />)}
      {skipped.length > 0 && <p className="text-xs text-zinc-500">Skipped under 85: {skipped.map((s) => `${s.company} (${s.baseScore})`).join(', ')}</p>}
    </div>
  );
}

function ResumeCard({ r, done, onApplied, open: open0 }: { r: ReadyResume; done: boolean; onApplied: () => void; open?: boolean }) {
  const [open, setOpen] = useState(Boolean(open0));
  const [msg, setMsg] = useState('');
  const get = async (which: 'resume' | 'cover') => {
    const f = await loadFile(r.jobId, which, which === 'resume' ? r.resumeName : r.coverName);
    if (!f) { setMsg('File not found. Open this in the claude.ai copy of pyforge.'); return; }
    const res = await saveFile(f.name, f.blob);
    setMsg(res === 'saved' ? `${which === 'resume' ? 'Resume' : 'Cover letter'} saved to your Downloads.` : `Not saved (${res}).`);
  };
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-zinc-100">{r.company} <span className="font-normal text-zinc-400">· {r.title}</span></p>
          <p className="text-sm text-zinc-500">{r.location}{r.pay ? ` · ${r.pay}` : ''}{r.posted ? ` · posted ${new Date(r.posted.length === 10 ? r.posted + 'T12:00' : r.posted).toLocaleDateString([], { month: 'short', day: 'numeric' })}` : ''}</p>
        </div>
        <div className="text-right">
          <p className="tnum text-2xl font-bold text-emerald-300">{r.score}<span className="text-sm font-normal text-zinc-500">/100</span></p>
          <p className="text-xs text-zinc-500">Estimated ATS match, was {r.baseScore} before tailoring</p>
        </div>
      </div>
      <p className="mt-2 text-sm text-zinc-300">{r.why}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200 hover:border-zinc-500">Open posting<ExternalLink size={13} /></a>
        <button onClick={() => get('resume')} className="inline-flex items-center gap-1.5 rounded-md bg-violet-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-violet-700"><Download size={14} />Resume PDF</button>
        {r.coverName && <button onClick={() => get('cover')} className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/60 px-3 py-1.5 text-sm text-violet-200 hover:bg-violet-500/10"><Download size={14} />Cover letter PDF</button>}
        {done ? <span className="inline-flex items-center gap-1 text-sm text-emerald-300"><CheckCircle2 size={14} />Applied</span>
          : <button onClick={onApplied} className="rounded-md border border-zinc-700 px-3 py-1.5 text-sm text-zinc-200 hover:border-zinc-500">Mark applied</button>}
        <button onClick={() => setOpen(!open)} className="text-sm text-zinc-400 hover:text-zinc-200">{open ? 'Hide details' : 'What was changed'}</button>
      </div>
      {msg && <p className="mt-2 text-sm text-zinc-300">{msg}</p>}
      {open && (
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-semibold text-zinc-400">Points used to push it toward 95+</p>
            <ul className="list-disc space-y-0.5 pl-5 text-zinc-300">{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
            {r.eligibility.length > 0 && <>
              <p className="mb-1 mt-3 text-xs font-semibold text-zinc-400">Check before you submit</p>
              <ul className="list-disc space-y-0.5 pl-5 text-zinc-300">{r.eligibility.map((p) => <li key={p}>{p}</li>)}</ul>
            </>}
          </div>
          {r.verify.length > 0 && (
            <div>
              <p className="mb-1 text-xs font-semibold text-amber-300">Verify before submitting: these would take it to 95+ if true</p>
              {r.verify.map((v) => (
                <div key={v.text} className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-2">
                  <p className="text-zinc-200">{v.text}</p>
                  <p className="text-xs text-zinc-500">Covers {v.requirement} · goes under {v.where}</p>
                </div>
              ))}
              <p className="text-xs text-zinc-500">Tell Claude which are true and it rebuilds the resume with them.</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
