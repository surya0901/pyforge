/**
 * One review screen per job: the posting, the Estimated Resume Match, the tailored resume
 * (editable, with Verify before submitting suggestions), the cover letter, and Apply with
 * Claude. Open, Applied and Skip stay where they always are.
 */
import { ArrowLeft, Check, Copy, Download, ExternalLink, Loader2, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { loadDraft, rescore, saveDraft, tailor, type Draft, type JobRef } from '../lib/tailor/engine';
import { loadProfile, saveProfile, type Profile } from '../lib/tailor/profile';
import { coverPdf, resumePdf } from '../lib/tailor/pdf';
import { chatPrompt, copyText, fileBase, FULL_POSTING, handoff, loadPostings, saveFile } from '../lib/tailor/support';
import type { ResumeDoc } from '../lib/tailor/rubric';
import { Button, Card } from './ui';

export default function Review({ job, done, onClose, onApplied, onSkip }: { job: JobRef; done: boolean; onClose: () => void; onApplied: () => void; onSkip: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [posting, setPosting] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [apply, setApply] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [p, d, all] = await Promise.all([loadProfile(), loadDraft(job.id), loadPostings()]);
      setProfile(p); setDraft(d);
      setPosting(d?.posting || all[job.id] || '');
    })();
  }, [job.id]);

  const full = posting.trim().length >= FULL_POSTING;
  const run = async () => {
    if (!profile || !full) return;
    setBusy(true); setMsg('');
    const d = await tailor(job, posting.trim(), profile, setDraft);
    setDraft(d); setBusy(false);
  };
  const update = (doc: ResumeDoc) => { if (!draft || !profile) return; const next = rescore(draft, doc, profile); setDraft(next); void saveDraft(next); };
  const setCover = (cover: string) => { if (!draft) return; const next = { ...draft, cover }; setDraft(next); void saveDraft(next); };

  const downloadResume = async () => {
    if (!draft?.doc || !profile) return;
    const r = await saveFile(`${fileBase(draft, profile)}_Resume.pdf`, resumePdf(draft.doc, profile, draft.size ?? [10, 11, 1.18]));
    setMsg(r === 'saved' ? 'Resume saved.' : `Resume not saved (${r}).`);
  };
  const downloadCover = async () => {
    if (!draft?.cover || !profile) return;
    const r = await saveFile(`${fileBase(draft, profile)}_Cover_Letter.pdf`, coverPdf(draft.cover, profile, job.company));
    setMsg(r === 'saved' ? 'Cover letter saved.' : `Cover letter not saved (${r}).`);
  };
  const applyWithClaude = async () => {
    if (!draft || !profile) return;
    const text = handoff(draft, profile);
    setApply(text);
    const ok = await copyText(text);
    setMsg(ok ? 'Handoff copied. Paste it into Claude in Chrome in the application tab.' : 'Copy the handoff below, then paste it into Claude in Chrome.');
    void saveDraft({ ...draft, status: 'reviewed' });
  };
  const confirmVerify = async (id: string, keep: boolean) => {
    if (!draft?.doc || !profile) return;
    const v = draft.doc.verify.find((x) => x.id === id); if (!v) return;
    update({ ...draft.doc, verify: draft.doc.verify.map((x) => (x.id === id ? { ...x, status: keep ? 'confirmed' : 'dismissed' } : x)) });
    if (keep) {
      // A confirmed suggestion becomes an approved fact for future drafts too.
      const add = (arr: Profile['roles'] | Profile['projects']) => arr.map((r) => (r.id === v.attachTo ? { ...r, facts: [...r.facts, { id: `confirmed-${Date.now()}`, text: v.text }] } : r));
      const next = await saveProfile({ ...profile, roles: add(profile.roles) as Profile['roles'], projects: add(profile.projects) as Profile['projects'] });
      setProfile(next);
    }
  };

  const ready = draft?.status === 'ready' || draft?.status === 'reviewed';
  const doc = draft?.doc;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" onClick={onClose}><ArrowLeft size={16} />Back to openings</Button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold text-zinc-100">{job.title}</h2>
          <p className="text-sm text-zinc-400">{job.company} · {job.location}</p>
        </div>
        <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-sm text-zinc-200 hover:border-zinc-500">Open<ExternalLink size={12} /></a>
        {done ? <span className="text-sm text-emerald-300">Applied</span> : <>
          <button onClick={onApplied} className="rounded-md bg-violet-600 px-2.5 py-1 text-sm font-medium text-white hover:bg-violet-700">Applied</button>
          <button onClick={onSkip} className="text-sm text-zinc-500 hover:text-zinc-300">Skip</button>
        </>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* Posting */}
        <Card className="p-4">
          <h3 className="mb-2 text-sm font-semibold text-zinc-100">Job posting</h3>
          {full && draft?.posting ? null : !full && <p className="mb-2 text-sm text-amber-300">{posting ? 'Only part of the posting was collected.' : 'The full posting was not collected for this role.'} Open it, copy the whole description, and paste it here.</p>}
          <textarea value={posting} onChange={(e) => setPosting(e.target.value)} placeholder="Paste the full job posting" className="h-[60vh] w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm leading-relaxed text-zinc-300" />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={run} disabled={busy || !full || !profile}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{draft?.doc ? 'Tailor again for 95+' : 'Tailor for 95+'}</Button>
            <Button variant="subtle" onClick={() => copyText(chatPrompt({ job }, posting)).then((ok) => setMsg(ok ? 'Copied. Paste it into your resume chat.' : 'Could not copy here.'))} disabled={!posting}><Copy size={14} />Copy for my resume chat</Button>
          </div>
          {busy && draft?.step && <p className="mt-2 text-sm text-zinc-400">{draft.step}…</p>}
          {draft?.status === 'error' && <p className="mt-2 text-sm text-rose-300">{draft.error}</p>}
        </Card>

        {/* Score, resume, letter */}
        <div className="space-y-4">
          {draft?.base && (
            <Card className="p-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="text-sm font-semibold text-zinc-100">Estimated Resume Match</h3>
                <span className="tnum text-2xl font-semibold text-zinc-400">{draft.base.total}</span>
                <span className="text-zinc-500">→</span>
                <span className={`tnum text-3xl font-bold ${(draft.tailored?.total ?? 0) >= 95 ? 'text-emerald-300' : 'text-violet-300'}`}>{draft.tailored?.total ?? '…'}</span>
                <span className="text-xs text-zinc-500">base → tailored, same rubric{draft.revised ? ', after one focused revision' : ''}</span>
              </div>
              {draft.tailored && <>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-zinc-300">{draft.tailored.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                {draft.tailored.total < 95 && draft.tailored.missing.length > 0 && <>
                  <p className="mt-2 text-xs font-semibold text-zinc-400">What holds it below 95</p>
                  <ul className="list-disc space-y-0.5 pl-5 text-sm text-amber-300/90">{draft.tailored.missing.slice(0, 8).map((m) => <li key={m}>{m}</li>)}</ul>
                </>}
                {doc?.dropped?.length ? <p className="mt-2 text-xs text-zinc-500">Cut to fit one page: {doc.dropped.join('; ')}</p> : null}
              </>}
            </Card>
          )}

          {doc && profile && (
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2">
                <h3 className="flex-1 text-sm font-semibold text-zinc-100">Resume</h3>
                <Button variant="subtle" onClick={downloadResume}><Download size={14} />Resume PDF</Button>
              </div>
              <Section title="Summary of Qualifications">
                {doc.summary.map((s, i) => <Line key={i} text={s} onChange={(t) => update({ ...doc, summary: doc.summary.map((x, j) => (j === i ? t : x)).filter(Boolean) })} />)}
              </Section>
              <Section title={doc.projectHeading ?? 'Selected Projects'}>
                {doc.projects.map((r) => { const x = profile.projects.find((y) => y.id === r.id); return (
                  <div key={r.id} className="mb-2">
                    <p className="text-sm font-medium text-zinc-200">{x?.name} <span className="font-normal text-zinc-500">| {x?.tech}</span></p>
                    {r.bullets.map((b, i) => <Line key={i} text={b.text} onChange={(t) => update({ ...doc, projects: doc.projects.map((y) => (y.id === r.id ? { ...y, bullets: y.bullets.map((z, k) => (k === i ? { ...z, text: t } : z)).filter((z) => z.text) } : y)) })} />)}
                    <VerifyList doc={doc} id={r.id} onDecide={confirmVerify} />
                  </div>); })}
              </Section>
              <Section title="Experience">
                {doc.roles.map((r) => { const x = profile.roles.find((y) => y.id === r.id); return (
                  <div key={r.id} className="mb-2">
                    <p className="text-sm font-medium text-zinc-200">{x?.title} | {x?.org} <span className="font-normal text-zinc-500">{x?.dates}</span></p>
                    {r.bullets.map((b, i) => <Line key={i} text={b.text} onChange={(t) => update({ ...doc, roles: doc.roles.map((y) => (y.id === r.id ? { ...y, bullets: y.bullets.map((z, k) => (k === i ? { ...z, text: t } : z)).filter((z) => z.text) } : y)) })} />)}
                    <VerifyList doc={doc} id={r.id} onDecide={confirmVerify} />
                  </div>); })}
              </Section>
              <Section title="Technical Skills">
                {doc.skills.map((g, i) => <Line key={g.label} label={g.label} text={g.items.join(', ')} onChange={(t) => update({ ...doc, skills: doc.skills.map((x, j) => (j === i ? { ...x, items: t.split(',').map((s) => s.trim()).filter(Boolean) } : x)) })} />)}
              </Section>
              <label className="mt-1 flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={doc.leadership} onChange={(e) => update({ ...doc, leadership: e.target.checked })} />Include Leadership (SOARS)</label>
              <p className="mt-2 text-xs text-zinc-500">Edits rescore with the same rubric. Clear a line to remove it. Verify suggestions stay out of the PDF, the score and the handoff until you confirm them.</p>
            </Card>
          )}

          {draft?.cover !== undefined && profile && (
            <Card className="p-4">
              <div className="mb-2 flex items-center gap-2">
                <h3 className="flex-1 text-sm font-semibold text-zinc-100">Cover letter</h3>
                <Button variant="subtle" onClick={downloadCover}><Download size={14} />Cover letter PDF</Button>
              </div>
              <textarea value={draft.cover} onChange={(e) => setCover(e.target.value)} className="h-64 w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm leading-relaxed text-zinc-200" />
            </Card>
          )}

          <Card className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <a href={ready ? job.url : undefined} target="_blank" rel="noreferrer" onClick={(e) => { if (!ready) { e.preventDefault(); return; } void applyWithClaude(); }}
                className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-[15px] font-medium ${ready ? 'bg-violet-600 text-white hover:bg-violet-700' : 'cursor-not-allowed bg-zinc-800 text-zinc-500'}`}>
                <Sparkles size={16} />Apply with Claude
              </a>
              {ready && <>
                <Button variant="subtle" onClick={() => { void downloadResume(); setTimeout(() => void downloadCover(), 1500); }}><Download size={14} />Download Resume and Cover Letter</Button>
                <Button variant="subtle" onClick={() => draft && profile && copyText(handoff(draft, profile)).then((ok) => setMsg(ok ? 'Handoff copied.' : 'Select the text below and copy it.'))}><Copy size={14} />Copy Claude Handoff</Button>
              </>}
            </div>
            {!ready && <p className="mt-2 text-sm text-zinc-500">Apply with Claude turns on once the resume and cover letter are ready.</p>}
            {msg && <p className="mt-2 text-sm text-zinc-300">{msg}</p>}
            {apply && (
              <div className="mt-3 space-y-2 text-sm text-zinc-300">
                <ol className="list-decimal space-y-1 pl-5">
                  <li>The application opened in a new tab. If it didn't, <a className="text-violet-300 underline" href={job.url} target="_blank" rel="noreferrer">open it here</a>.</li>
                  <li>Download the resume and cover letter above so Claude can attach them.</li>
                  <li>In the application tab, open Claude in Chrome and paste. It fills the form from your approved answers and stops at the review page.</li>
                  <li>Check every answer, then submit yourself. Mark it Applied here once you see the confirmation.</li>
                </ol>
                <textarea readOnly value={apply} onFocus={(e) => e.currentTarget.select()} className="h-40 w-full rounded-md border border-zinc-800 bg-zinc-950 p-2 font-mono text-xs text-zinc-400" />
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="mb-3"><p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">{title}</p>{children}</div>;
}
function Line({ text, label, onChange }: { text: string; label?: string; onChange: (t: string) => void }) {
  const [v, setV] = useState(text);
  useEffect(() => setV(text), [text]);
  return (
    <div className="flex gap-2 py-0.5">
      {label ? <span className="w-28 shrink-0 pt-1 text-xs font-semibold text-zinc-400">{label}</span> : <span className="pt-1 text-zinc-500">•</span>}
      <textarea value={v} rows={Math.max(1, Math.ceil(v.length / 68))} onChange={(e) => setV(e.target.value)} onBlur={() => v !== text && onChange(v.trim())}
        className="w-full resize-none rounded border border-transparent bg-transparent px-1 py-0.5 text-sm leading-snug text-zinc-200 hover:border-zinc-800 focus:border-zinc-700 focus:bg-zinc-950" />
    </div>
  );
}
function VerifyList({ doc, id, onDecide }: { doc: ResumeDoc; id: string; onDecide: (id: string, keep: boolean) => void }) {
  const items = doc.verify.filter((v) => v.attachTo === id && v.status === 'pending');
  if (!items.length) return null;
  return <>{items.map((v) => (
    <div key={v.id} className="my-1 rounded-md border border-amber-500/40 bg-amber-500/5 p-2">
      <p className="text-xs font-semibold text-amber-300">Verify before submitting · covers {v.requirement}</p>
      <p className="mt-0.5 text-sm text-zinc-200">{v.text}</p>
      <p className="mt-0.5 text-xs text-zinc-500">{v.why}</p>
      <div className="mt-1 flex gap-2">
        <button onClick={() => onDecide(v.id, true)} className="inline-flex items-center gap-1 rounded border border-emerald-500/50 px-2 py-0.5 text-xs text-emerald-300"><Check size={12} />This is true, add it</button>
        <button onClick={() => onDecide(v.id, false)} className="inline-flex items-center gap-1 rounded border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400"><X size={12} />Dismiss</button>
      </div>
    </div>
  ))}</>;
}
