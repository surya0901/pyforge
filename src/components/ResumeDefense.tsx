import { Check, HelpCircle, Scissors, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getDB } from '../lib/cloud';
import { getLocal, setLocal } from '../lib/storage';
import { loadProfile, loadProfileLocal, type Profile } from '../lib/tailor/profile';
import { useSpeech } from '../lib/speech';
import { Prose, useSample, useStream } from './AI';
import { Button, Card, PageTitle, SectionTitle } from './ui';

/**
 * Every line on the resume is a question the interviewer can ask. Go line by line, answer the
 * questions out loud, and mark each line: you can defend it, it's shaky, or it should come off.
 * Plus a readiness check for each project: live, on GitHub, linked, and explainable.
 */
type Verdict = 'defend' | 'shaky' | 'cut';
interface LineState { verdict?: Verdict; notes?: string; at?: number }
interface DefenseState { lines: Record<string, LineState>; projects: Record<string, Record<string, boolean>>; updatedAt?: string }

const KEY = 'pyforge.defense.v1';
const PATH = 'pyforge/defense';
const empty = (): DefenseState => ({ lines: {}, projects: {} });

async function pull(): Promise<DefenseState> {
  const local = getLocal<DefenseState>(KEY, empty());
  const db = await getDB();
  if (!db) return local;
  try {
    const s = await db.doc(PATH).get();
    const cloud = s.exists ? (JSON.parse(String(s.data()?.json ?? 'null')) as DefenseState | null) : null;
    const best = cloud && (cloud.updatedAt ?? '') > (local.updatedAt ?? '') ? cloud : local;
    setLocal(KEY, best);
    return best;
  } catch { return local; }
}
let pushTimer: number | undefined;
function push(st: DefenseState) {
  setLocal(KEY, st);
  // Typing saves on every key, so the account copy waits for a short pause.
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(async () => {
    const db = await getDB();
    await db?.doc(PATH).set({ json: JSON.stringify(st), at: st.updatedAt ?? '' }).catch(() => undefined);
  }, 800);
}

const TECH = ['Python', 'Go', 'TypeScript', 'JavaScript', 'React', 'Next.js', 'Node', 'FastAPI', 'Flask', 'Django', 'PostgreSQL', 'MySQL', 'SQL', 'MongoDB', 'Redis', 'Supabase', 'pgvector', 'Gemini', 'OpenAI', 'Claude', 'LLM', 'RAG', 'embeddings', 'PyTorch', 'TensorFlow', 'scikit-learn', 'pandas', 'Docker', 'Kubernetes', 'AWS', 'Lambda', 'S3', 'GCP', 'Azure', 'GitHub Actions', 'CI/CD', 'Kafka', 'Spark', 'Recharts', 'Java', 'C++', 'CUDA', 'Terraform', 'GraphQL', 'REST'];

/** Questions an interviewer is likely to ask about one resume line. Built from what the line claims. */
function questionsFor(text: string): string[] {
  const qs = ['Walk me through this in about a minute. What was the problem, what did you build, and what was your part?'];
  const nums = text.match(/\d[\d,.]*\+?\s*(%|percent|x|ms|seconds|minutes|hours|days|weeks|months|users|GB|MB|documents|suites|stakeholders)?/gi)?.filter((n) => /\d/.test(n)) ?? [];
  if (nums.length) qs.push(`You wrote ${nums.slice(0, 2).map((n) => `"${n.trim()}"`).join(' and ')}. How did you measure that, and what was the starting point?`);
  const tech = TECH.filter((t) => new RegExp(`(^|[^A-Za-z])${t.replace(/[.+/]/g, (c) => `\\${c}`)}([^A-Za-z]|$)`, 'i').test(text));
  if (tech.length) qs.push(`Why ${tech.slice(0, 2).join(' and ')}? What else did you consider, and what would make you switch?`);
  if (/pipeline|service|system|architecture|integrat|api|endpoint|database|model/i.test(text)) qs.push('Draw the design for me. Where does the data come from, where does it go, and what breaks first if traffic grows 10 times?');
  if (/team|stakeholder|agile|coordinat|led|mentor|sprint|partner/i.test(text)) qs.push('What exactly did you do yourself, as opposed to the team? Tell me about one disagreement and how it ended.');
  if (/test|ci|coverage|pass rate|reliab/i.test(text)) qs.push('What kinds of failures do those tests catch, and tell me about one bug they found.');
  qs.push('What went wrong or surprised you along the way, and what would you do differently now?');
  return qs;
}

const CHECKS: { id: string; label: string; why: string }[] = [
  { id: 'live', label: 'It runs somewhere I can open right now', why: 'A deployed link beats a description. Open it before every interview.' },
  { id: 'repo', label: 'The GitHub repo is public and tidy', why: 'Clear folders, no secrets, no leftover junk files.' },
  { id: 'readme', label: 'The README says what it is, shows a screenshot and how to run it', why: 'Interviewers skim the README for 30 seconds. Make those count.' },
  { id: 'tests', label: 'It has tests or CI that pass', why: 'Shows you build like an engineer, not just a demo.' },
  { id: 'linked', label: 'The link is on my resume', why: 'Make it easy to click from the resume.' },
  { id: 'walk', label: 'I can draw the architecture in 2 minutes out loud', why: 'The most common project question. Practice it with no notes.' },
  { id: 'tradeoff', label: 'I can name one tradeoff I made and why', why: 'Shows judgment, not just output.' },
  { id: 'bug', label: 'I have one hard bug story from it', why: 'Doubles as a behavioral story.' },
];

const VERDICT: Record<Verdict, { label: string; cls: string; icon: typeof Check }> = {
  defend: { label: 'I can defend it', cls: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200', icon: ShieldCheck },
  shaky: { label: 'Shaky', cls: 'border-amber-500/50 bg-amber-500/10 text-amber-200', icon: HelpCircle },
  cut: { label: 'Take it off', cls: 'border-rose-500/50 bg-rose-500/10 text-rose-200', icon: Scissors },
};

interface Line { id: string; text: string; where: string }
function linesOf(p: Profile): Line[] {
  const out: Line[] = [];
  for (const r of p.roles.filter((x) => x.enabled)) for (const f of r.facts) out.push({ id: f.id, text: f.text, where: `${r.title}, ${r.org}` });
  for (const r of p.projects.filter((x) => x.enabled)) for (const f of r.facts) out.push({ id: f.id, text: f.text, where: r.name });
  for (const r of p.leadership.filter((x) => x.enabled)) for (const f of r.facts) out.push({ id: f.id, text: f.text, where: `${r.title}, ${r.org}` });
  return out;
}

function LineCard({ line, st, onChange }: { line: Line; st: LineState; onChange: (p: Partial<LineState>) => void }) {
  const [open, setOpen] = useState(false);
  const qs = useMemo(() => questionsFor(line.text), [line.text]);
  const sample = useSample();
  const { text, busy, err, run } = useStream();
  const speech = useSpeech((t) => onChange({ notes: st.notes ? `${st.notes} ${t}` : t }));
  const grill = () => {
    if (!sample) return;
    run(sample, `You are a sharp but fair interviewer for a new grad software engineer role. The candidate has this line on their resume:
"${line.text}" (from: ${line.where})

${st.notes?.trim() ? `This is how they explain it, in their own words (may be speech to text):\n"""${st.notes.slice(0, 3000)}"""\n` : 'They have not written an explanation yet.'}
Do three things, in plain text with short headings and "- " bullets, no markdown symbols, no dashes:
Follow ups: the 4 hardest follow up questions you would actually ask about this line, the ones that expose whether they really did it.
Gaps: based on their explanation, what they could not yet defend, or "none yet" if they gave no explanation.
Verdict: one sentence, keep the line as is, reword it (give the reworded line, using only facts they gave), or take it off.`);
  };
  const v = st.verdict ? VERDICT[st.verdict] : null;
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-zinc-500">{line.where}</p>
          <p className="mt-0.5 text-[15px] text-zinc-100">{line.text}</p>
        </div>
        {v ? <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm ${v.cls}`}><v.icon size={13} />{v.label}</span> : <span className="text-sm text-zinc-500">not checked</span>}
        <Button variant="subtle" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Defend it'}</Button>
      </div>
      {open && (
        <div className="mt-4 space-y-3 border-t border-zinc-800 pt-4">
          <p className="text-sm font-medium text-zinc-300">Answer these out loud, as if the interviewer just pointed at this line</p>
          <ol className="list-decimal space-y-1 pl-5 text-[15px] text-zinc-200 marker:text-zinc-500">{qs.map((q) => <li key={q}>{q}</li>)}</ol>
          <div className="flex flex-wrap items-center gap-2">
            {speech.supported && (!speech.on
              ? <Button variant="subtle" onClick={() => speech.start()}>Start talking</Button>
              : <Button variant="subtle" onClick={() => speech.stop()}>Stop</Button>)}
            {speech.on && <span className="text-sm text-emerald-300">listening…</span>}
          </div>
          <textarea value={(st.notes ?? '') + (speech.interim ? ` ${speech.interim}` : '')} onChange={(e) => onChange({ notes: e.target.value })} rows={4}
            placeholder="Your answer in a few lines: the problem, what you did, how you measured it, what you would change. This is your cheat sheet before an interview."
            className="w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-[15px] text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500" />
          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(VERDICT) as Verdict[]).map((k) => { const x = VERDICT[k]; return (
              <button key={k} onClick={() => onChange({ verdict: k, at: Date.now() })}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm ${st.verdict === k ? x.cls : 'border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}><x.icon size={14} />{x.label}</button>
            ); })}
            {sample && <Button variant="ghost" onClick={grill} disabled={busy}>{busy ? 'Thinking…' : 'Grill me on this line'}</Button>}
          </div>
          {err && <p className="text-sm text-rose-300">{err}</p>}
          {text && <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4"><Prose text={text} /></div>}
        </div>
      )}
    </Card>
  );
}

export default function ResumeDefense() {
  const [profile, setProfile] = useState<Profile>(loadProfileLocal);
  const [st, setSt] = useState<DefenseState>(() => getLocal(KEY, empty()));
  const [filter, setFilter] = useState<'all' | 'todo' | Verdict>('all');
  useEffect(() => { loadProfile().then(setProfile); pull().then(setSt); }, []);

  const save = (next: DefenseState) => { const n = { ...next, updatedAt: new Date().toISOString() }; setSt(n); push(n); };
  const setLine = (id: string, patch: Partial<LineState>) => save({ ...st, lines: { ...st.lines, [id]: { ...st.lines[id], ...patch } } });
  const toggle = (pid: string, cid: string) => save({ ...st, projects: { ...st.projects, [pid]: { ...st.projects[pid], [cid]: !st.projects[pid]?.[cid] } } });

  const lines = useMemo(() => linesOf(profile), [profile]);
  const count = (v: Verdict) => lines.filter((l) => st.lines[l.id]?.verdict === v).length;
  const todo = lines.filter((l) => !st.lines[l.id]?.verdict).length;
  const shown = lines.filter((l) => filter === 'all' || (filter === 'todo' ? !st.lines[l.id]?.verdict : st.lines[l.id]?.verdict === filter));
  const projects = profile.projects.filter((p) => p.enabled);
  const cut = lines.filter((l) => st.lines[l.id]?.verdict === 'cut');

  return (
    <div>
      <PageTitle sub="Your resume is the first thing an interviewer reads, and every line on it is a question they can ask. Go line by line. If you can't answer the follow ups on a line, fix it or take it off, because a line you can't defend hurts more than a missing one. The lines come from your resume profile, so they match what you send out.">Resume defense</PageTitle>

      <Card className="p-5">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[['Can defend', count('defend'), 'text-emerald-300'], ['Shaky', count('shaky'), 'text-amber-300'], ['Take off', count('cut'), 'text-rose-300'], ['Not checked', todo, 'text-zinc-300']].map(([l, n, c]) => (
            <div key={l as string}><div className={`tnum text-[28px] font-semibold ${c}`}>{n as number}</div><div className="text-sm text-zinc-500">{l as string}</div></div>
          ))}
        </div>
        <p className="mt-3 text-sm text-zinc-400">{todo ? `${todo} of ${lines.length} lines still to check. Do a few a day, out loud.` : count('shaky') ? 'Every line checked. Go back over the shaky ones until you can say them without notes.' : 'Every line checked and defended. Reread your notes the night before each interview.'}</p>
        {cut.length > 0 && <p className="mt-2 text-sm text-rose-200">To take off or reword in your resume profile: {cut.map((l) => `"${l.text.slice(0, 60)}${l.text.length > 60 ? '…' : ''}"`).join(', ')}</p>}
      </Card>

      <div className="mt-6 mb-3 flex flex-wrap items-center gap-2 text-sm">
        {([['all', `All ${lines.length}`], ['todo', `Not checked ${todo}`], ['shaky', `Shaky ${count('shaky')}`], ['defend', `Defended ${count('defend')}`], ['cut', `Take off ${count('cut')}`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-md px-3 py-1.5 ${filter === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{l}</button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.map((l) => <LineCard key={l.id} line={l} st={st.lines[l.id] ?? {}} onChange={(p) => setLine(l.id, p)} />)}
        {!shown.length && <p className="text-sm text-zinc-500">Nothing here with this filter.</p>}
      </div>

      <div className="mt-8">
        <SectionTitle>Project readiness</SectionTitle>
        <p className="-mt-2 mb-4 max-w-[65ch] text-sm text-zinc-400">One or two solid projects you can deploy, show and explain beat five small clones. Check each project against what interviewers actually look at.</p>
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const done = CHECKS.filter((c) => st.projects[p.id]?.[c.id]).length;
            return (
              <Card key={p.id} className="p-4">
                <div className="mb-2 flex items-baseline justify-between gap-2">
                  <h4 className="font-semibold text-zinc-100">{p.name}</h4>
                  <span className={`tnum text-sm ${done === CHECKS.length ? 'text-emerald-300' : 'text-zinc-400'}`}>{done}/{CHECKS.length}</span>
                </div>
                <p className="mb-2 text-xs text-zinc-500">{p.tech}{p.link ? ` · ${p.link}` : ' · no link in your profile yet'}</p>
                <ul className="space-y-1.5">
                  {CHECKS.map((c) => (
                    <li key={c.id}>
                      <label className="flex cursor-pointer items-start gap-2 text-[15px]" title={c.why}>
                        <input type="checkbox" checked={!!st.projects[p.id]?.[c.id]} onChange={() => toggle(p.id, c.id)} className="mt-1 accent-violet-500" />
                        <span className={st.projects[p.id]?.[c.id] ? 'text-zinc-400 line-through decoration-zinc-600' : 'text-zinc-200'}>{c.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })}
          {!projects.length && <p className="text-sm text-zinc-500">Add projects to your resume profile and they show up here.</p>}
        </div>
      </div>
    </div>
  );
}
