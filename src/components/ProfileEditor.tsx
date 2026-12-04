/**
 * Your approved facts. Tailoring, cover letters and the application handoff use only what
 * is here. Turn roles and projects on or off, edit or add facts, and approve the answers
 * Claude may type into application forms.
 */
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_PROFILE, loadProfile, saveProfile, type Profile, type Role } from '../lib/tailor/profile';
import { Button, Card } from './ui';

export default function ProfileEditor() {
  const [p, setP] = useState<Profile | null>(null);
  const [saved, setSaved] = useState('');
  useEffect(() => { loadProfile().then(setP); }, []);
  if (!p) return <p className="text-sm text-zinc-500">Loading your profile…</p>;
  const commit = async (next: Profile) => { setP(next); const s = await saveProfile(next); setP(s); setSaved('Saved'); setTimeout(() => setSaved(''), 1500); };
  const input = 'w-full rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-sm text-zinc-200';

  const itemEditor = <T extends Role | Profile['projects'][number]>(list: T[], key: 'roles' | 'projects' | 'leadership', label: (x: T) => string) => (
    <div className="space-y-3">
      {list.map((x, i) => (
        <div key={x.id} className="rounded-md border border-zinc-800 p-3">
          <label className="flex items-center gap-2 text-sm font-medium text-zinc-100">
            <input type="checkbox" checked={x.enabled} onChange={(e) => commit({ ...p, [key]: list.map((y, j) => (j === i ? { ...y, enabled: e.target.checked } : y)) } as Profile)} />
            {label(x)}{!x.enabled && <span className="text-xs font-normal text-zinc-500">off, never used</span>}
          </label>
          <div className="mt-2 space-y-1">
            {x.facts.map((f, k) => (
              <div key={f.id} className="flex gap-2">
                <textarea defaultValue={f.text} rows={2} onBlur={(e) => e.target.value.trim() !== f.text && commit({ ...p, [key]: list.map((y, j) => (j === i ? { ...y, facts: y.facts.map((z, m) => (m === k ? { ...z, text: e.target.value.trim() } : z)) } : y)) } as Profile)} className={input} />
                <button aria-label="Remove fact" onClick={() => commit({ ...p, [key]: list.map((y, j) => (j === i ? { ...y, facts: y.facts.filter((_, m) => m !== k) } : y)) } as Profile)} className="text-zinc-500 hover:text-rose-300"><Trash2 size={14} /></button>
              </div>
            ))}
            <button onClick={() => commit({ ...p, [key]: list.map((y, j) => (j === i ? { ...y, facts: [...y.facts, { id: `${y.id}-${Date.now()}`, text: '' }] } : y)) } as Profile)} className="inline-flex items-center gap-1 text-xs text-violet-300"><Plus size={12} />Add a fact</button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <Card className="p-4 text-sm text-zinc-300">
        <div className="flex items-center gap-2">
          <p className="flex-1">Tailored resumes, cover letters and the Apply with Claude handoff use only these approved facts. Numbers in a draft must come from a fact here, and anything else is put back to your original wording. {saved && <span className="text-emerald-300">{saved}</span>}</p>
          <Button variant="ghost" onClick={() => confirm('Reset your profile to the built-in version?') && commit({ ...DEFAULT_PROFILE })}><RotateCcw size={14} />Reset</Button>
        </div>
      </Card>
      <Card className="p-4"><h3 className="mb-2 font-semibold text-zinc-100">Experience</h3>{itemEditor(p.roles, 'roles', (x) => `${x.title} | ${x.org} · ${x.dates}`)}</Card>
      <Card className="p-4"><h3 className="mb-2 font-semibold text-zinc-100">Projects</h3>{itemEditor(p.projects, 'projects', (x) => `${x.name} · ${x.tech}`)}</Card>
      <Card className="p-4"><h3 className="mb-2 font-semibold text-zinc-100">Leadership</h3>{itemEditor(p.leadership, 'leadership', (x) => `${x.title} | ${x.org}`)}</Card>
      <Card className="p-4">
        <h3 className="mb-1 font-semibold text-zinc-100">Application answers</h3>
        <p className="mb-2 text-sm text-zinc-400">Only approved answers go into the handoff. For anything unapproved or blank, Claude stops and asks you in the application tab.</p>
        <div className="space-y-1">
          {p.answers.map((a, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.2fr_auto_auto] items-center gap-2">
              <input defaultValue={a.q} onBlur={(e) => commit({ ...p, answers: p.answers.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)) })} className={input} />
              <input defaultValue={a.a} placeholder="Your answer" onBlur={(e) => commit({ ...p, answers: p.answers.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)) })} className={input} />
              <label className="flex items-center gap-1 text-xs text-zinc-400"><input type="checkbox" checked={a.approved} onChange={(e) => commit({ ...p, answers: p.answers.map((x, j) => (j === i ? { ...x, approved: e.target.checked } : x)) })} />approved</label>
              <button aria-label="Remove answer" onClick={() => commit({ ...p, answers: p.answers.filter((_, j) => j !== i) })} className="text-zinc-500 hover:text-rose-300"><Trash2 size={14} /></button>
            </div>
          ))}
          <button onClick={() => commit({ ...p, answers: [...p.answers, { q: '', a: '', approved: false }] })} className="inline-flex items-center gap-1 text-xs text-violet-300"><Plus size={12} />Add an answer</button>
        </div>
      </Card>
      <Card className="p-4 text-sm text-zinc-400">
        <p><span className="font-medium text-zinc-200">Never claimed:</span> {p.neverClaim.join(', ')}</p>
      </Card>
    </div>
  );
}
