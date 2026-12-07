import { Check, Mic, MicOff, Play, Send, Square, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DESIGN_PROBLEMS, type DesignProblem } from '../data/design';
import { COMPANY_NAME } from '../data/meta';
import { PRACTICAL, type PracticalProblem } from '../data/practical';
import { getLocal, setLocal } from '../lib/storage';
import { runTests, warmUp, type RunResult } from '../lib/pyrunner';
import { useSpeech } from '../lib/speech';
import type { CompanyId } from '../types';
import { useSample } from './AI';
import CodeEditor from './CodeEditor';
import { Button, Card, PageTitle } from './ui';

/**
 * Live mock interview. One round covers what quant and big tech interviews check:
 * concepts over memorizing, problems that grow, thinking out loud, designing real systems,
 * and experience that fits the team. Claude plays the interviewer and grades at the end.
 */

type Who = 'interviewer' | 'you' | 'note' | 'tests';
interface Ev { t: number; who: Who; text: string }
type Skill = 'concepts' | 'growth' | 'talking' | 'design' | 'fit';
interface Score { score: number | null; evidence: string; fix: string }
interface Card5 { scores: Record<Skill, Score>; verdict: string; summary: string; practice: string[] }
interface Past { id: string; at: number; kind: 'coding' | 'design'; probId?: string; title: string; company: string; minutes: number; card: Card5 }

/** The rounds worth doing, in order: coding (including an object oriented design round) and system design. */
export const MOCK_PLAN: { kind: 'coding' | 'design'; id: string; company: CompanyId; why: string }[] = [
  { kind: 'coding', id: 'order-book', company: 'citadel', why: 'The classic Citadel, HRT and Jane Street round' },
  { kind: 'coding', id: 'rate-limiter', company: 'google', why: 'Shows up at big tech and banks alike' },
  { kind: 'design', id: 'sd-matching', company: 'citadel', why: 'Design a trading system' },
  { kind: 'coding', id: 'lru-lfu', company: 'amazon', why: 'The most common problem that grows' },
  { kind: 'coding', id: 'kv-transactions', company: 'meta', why: 'Clean design when requirements change' },
  { kind: 'design', id: 'sd-rate', company: 'google', why: 'Distributed rate limiter' },
  { kind: 'coding', id: 'trade-book', company: 'hrt', why: 'Quant style data handling' },
  { kind: 'coding', id: 'file-system', company: 'microsoft', why: 'Build a class step by step' },
  { kind: 'coding', id: 'parking-lot', company: 'amazon', why: 'The classic object oriented design round at Amazon and Microsoft' },
  { kind: 'design', id: 'sd-url', company: 'amazon', why: 'The standard design warm up' },
];
export const mockHistory = (): Past[] => getLocal(HISTORY, []);
const titleOf = (k: 'coding' | 'design', id: string) => (k === 'coding' ? PRACTICAL.find((p) => p.id === id)?.title : DESIGN_PROBLEMS.find((p) => p.id === id)?.title) ?? id;
const runsOf = (k: 'coding' | 'design', id: string, h = mockHistory()) => h.filter((x) => x.kind === k && (x.probId === id || (!x.probId && x.title === titleOf(k, id))));
/** Passed once every skill the round could show scored 3 or more. */
const isPass = (p: Past) => Object.values(p.card.scores).every((s) => s.score == null || s.score >= 3);
export const mockPassed = (k: 'coding' | 'design', id: string, h = mockHistory()) => runsOf(k, id, h).some(isPass);
export function mockNext(h = mockHistory()) {
  const i = MOCK_PLAN.findIndex((x) => !mockPassed(x.kind, x.id, h));
  return i === -1 ? null : { ...MOCK_PLAN[i], n: i + 1, total: MOCK_PLAN.length, title: titleOf(MOCK_PLAN[i].kind, MOCK_PLAN[i].id), tries: runsOf(MOCK_PLAN[i].kind, MOCK_PLAN[i].id, h).length };
}
export function mockDoneToday(h = mockHistory()) { const d = new Date(); d.setHours(0, 0, 0, 0); return h.filter((x) => x.at >= d.getTime()).length; }
export const mockPassedCount = (h = mockHistory()) => MOCK_PLAN.filter((x) => mockPassed(x.kind, x.id, h)).length;

const SKILLS: [Skill, string, string][] = [
  ['concepts', 'Concepts, not memorizing', 'Explains why the solution works and what it costs'],
  ['growth', 'Problems that grow', 'Adapts cleanly when new requirements arrive'],
  ['talking', 'Thinking out loud', 'Narrates while coding, no long silent stretches'],
  ['design', 'Designing real systems', 'Clear requirements, components and trade-offs'],
  ['fit', 'Experience that fits the team', 'Connects past work to this team\'s domain'],
];
const HISTORY = 'pyforge.mock.v1';
const PROFILE = 'Surya is a Rutgers Computer Engineering M.S. student (graduating Dec 2026). Experience: Software Engineer (AI/ML) at GeoZane (Go and Python services, RAG pipeline with pgvector, CI tests), Backend Developer at Hack4Impact (Node, Express, PostgreSQL), Software Engineer Intern at Universal Selfcare (React, TypeScript, Go), Technical Operations intern at Vanguard (ServiceNow). Distributed training benchmarks on A100 GPUs.';
const SILENCE_MS = 60000;
const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function say(text: string, on: boolean) {
  if (!on || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 1.05; speechSynthesis.speak(u); } catch { /* no voice */ }
}

function parseCard(text: string): Card5 | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    const scores = {} as Record<Skill, Score>;
    for (const [k] of SKILLS) {
      const s = j.scores?.[k] ?? {};
      scores[k] = { score: typeof s.score === 'number' ? Math.max(1, Math.min(4, Math.round(s.score))) : null, evidence: String(s.evidence ?? ''), fix: String(s.fix ?? '') };
    }
    return { scores, verdict: String(j.verdict ?? ''), summary: String(j.summary ?? ''), practice: Array.isArray(j.practice) ? j.practice.map(String).slice(0, 4) : [] };
  } catch { return null; }
}

export default function MockInterview({ initial }: { initial?: string }) {
  const sample = useSample();
  const [setup, setSetup] = useState<{ kind: 'coding' | 'design'; id: string; company: CompanyId; lang?: 'py' | 'cpp' } | null>(null);
  const [pre, setPre] = useState<{ kind: 'coding' | 'design'; id: string } | undefined>(() => { const [k, id] = (initial ?? '').split(':'); return (k === 'coding' || k === 'design') && id ? { kind: k, id } : undefined; });
  const [history, setHistory] = useState<Past[]>(() => getLocal(HISTORY, []));
  const [open, setOpen] = useState<Past | null>(null);
  const save = (p: Past) => { const h = [p, ...history].slice(0, 40); setHistory(h); setLocal(HISTORY, h); setOpen(p); setSetup(null); };

  if (setup) {
    const prob = setup.kind === 'coding' ? PRACTICAL.find((p) => p.id === setup.id)! : DESIGN_PROBLEMS.find((p) => p.id === setup.id)!;
    return <Round kind={setup.kind} lang={setup.lang ?? 'py'} prob={prob} company={setup.company} sample={sample} onExit={() => setSetup(null)} onDone={save} />;
  }
  return (
    <div>
      <PageTitle sub="Claude plays the interviewer. Keep your mic on and think out loud while you code. Each part adds new requirements, it asks why your answer works, and you get scored on the five things big company interviews check.">Mock interview</PageTitle>
      {sample === null && <Card className="mb-5 p-4 text-sm text-amber-300">The interviewer needs Claude. Open this page on claude.ai and allow Claude access, or add a key under Stats.</Card>}
      {open && <Scorecard p={open} onClose={() => setOpen(null)} />}
      <Plan history={history} onPick={(k, id) => setPre({ kind: k, id })} pre={pre} />
      <Setup key={pre ? `${pre.kind}:${pre.id}` : 'none'} pre={pre} onStart={setSetup} />
      <Trend history={history} onOpen={setOpen} />
    </div>
  );
}

function Plan({ history, onPick, pre }: { history: Past[]; onPick: (k: 'coding' | 'design', id: string) => void; pre?: { kind: string; id: string } }) {
  const next = mockNext(history);
  return (
    <Card className="mb-6 p-5">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-zinc-100">Start here: {MOCK_PLAN.length} rounds</h3>
        <span className="tnum text-sm text-zinc-500">{mockPassedCount(history)} of {MOCK_PLAN.length} passed, one round a day</span>
      </div>
      <p className="mb-3 text-sm text-zinc-500">A round counts as passed when every skill scores 3 or more. Scored a 2 somewhere? Redo it a few days later and work on what the scorecard said. The other problems below are optional.</p>
      <ol className="grid gap-2 sm:grid-cols-3">
        {MOCK_PLAN.map((x, i) => {
          const runs = runsOf(x.kind, x.id, history);
          const ok = runs.some(isPass);
          const isNext = next?.id === x.id && next.kind === x.kind;
          const sel = pre?.id === x.id && pre?.kind === x.kind;
          return (
            <li key={x.kind + x.id}>
              <button onClick={() => onPick(x.kind, x.id)} className={`flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left ${sel ? 'border-violet-500 bg-violet-500/10' : isNext ? 'border-violet-500/50' : 'border-zinc-800 hover:border-zinc-600'}`}>
                <span className={`tnum mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${ok ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-300'}`}>{ok ? <Check size={12} strokeWidth={3} /> : i + 1}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-zinc-100">{titleOf(x.kind, x.id)} <span className="font-normal text-zinc-500">{x.kind === 'design' ? 'design' : 'coding'}</span></span>
                  <span className="block text-xs text-zinc-500">{ok ? 'Passed' : runs.length ? `Tried ${runs.length}x, redo it` : isNext ? `Next up. ${x.why}` : x.why}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function Setup({ onStart, pre }: { onStart: (s: { kind: 'coding' | 'design'; id: string; company: CompanyId; lang?: 'py' | 'cpp' }) => void; pre?: { kind: 'coding' | 'design'; id: string } }) {
  const planned = MOCK_PLAN.find((x) => x.kind === pre?.kind && x.id === pre?.id) ?? mockNext() ?? MOCK_PLAN[0];
  const [kind, setKind] = useState<'coding' | 'design'>(pre?.kind ?? planned.kind);
  const coding = PRACTICAL.filter((p) => p.parts.length >= 2);
  const list = kind === 'coding' ? coding.map((p) => ({ id: p.id, title: p.title, sub: `${p.parts.length} parts, ${p.minutes} min`, companies: p.companies })) : DESIGN_PROBLEMS.map((p) => ({ id: p.id, title: p.title, sub: p.summary, companies: p.companies as string[] }));
  const [id, setId] = useState(pre?.id ?? planned.id);
  const pick = list.find((x) => x.id === id) ?? list[0];
  const [company, setCompany] = useState<string>(MOCK_PLAN.find((x) => x.id === pick.id)?.company ?? pick.companies[0] ?? 'citadel');
  const first = useRef(true);
  useEffect(() => { if (first.current) { first.current = false; return; } setId(list[0].id); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const pc = MOCK_PLAN.find((x) => x.id === pick.id)?.company; if (pc) setCompany(pc); else if (!pick.companies.includes(company)) setCompany(pick.companies[0] ?? 'citadel'); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [lang, setLang] = useState<'py' | 'cpp'>('py');
  const cos = Array.from(new Set([...pick.companies, 'citadel', 'hrt', 'janestreet', 'google', 'meta', 'amazon', 'goldman', 'jpmorgan'])).filter((c) => c in COMPANY_NAME);
  return (
    <Card className="mb-6 p-5">
      <div className="mb-4 flex gap-2">
        {([['coding', 'Coding round (problems that grow)'], ['design', 'System design round']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1.5 text-sm font-medium ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{l}</button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((x) => (
          <button key={x.id} onClick={() => setId(x.id)} className={`rounded-md border px-3 py-2 text-left ${id === x.id ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-800 hover:border-zinc-600'}`}>
            <div className="text-sm font-medium text-zinc-100">{x.title}</div>
            <div className="text-xs text-zinc-500">{x.sub}</div>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="text-zinc-500">Interviewing for</span>
        <select value={company} onChange={(e) => setCompany(e.target.value)} className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-zinc-200" aria-label="Company">
          {cos.map((c) => <option key={c} value={c}>{COMPANY_NAME[c as CompanyId]}</option>)}
        </select>
        {kind === 'coding' && (
          <>
            <span className="text-zinc-500">in</span>
            {([['py', 'Python'], ['cpp', 'C++']] as const).map(([k, l]) => (
              <button key={k} onClick={() => setLang(k)} className={`rounded-md px-2.5 py-1 ${lang === k ? 'bg-zinc-100 text-zinc-900' : 'border border-zinc-800 text-zinc-300'}`}>{l}</button>
            ))}
          </>
        )}
        <Button className="ml-auto" onClick={() => onStart({ kind, id: pick.id, company: company as CompanyId, lang: kind === 'coding' ? lang : 'py' })}><Play size={14} />Start interview</Button>
      </div>
      {kind === 'coding' && lang === 'cpp' && <p className="mt-3 text-xs text-zinc-400">C++ code can't run in the browser, so there are no tests. The interviewer reads your code instead and checks correctness, complexity and C++ habits like ownership, references and container choice.</p>}
      <p className="mt-3 text-xs text-zinc-500">Takes 30 to 45 minutes. Use Chrome, Edge or Safari for the mic. Nothing you say leaves this page except what goes to Claude for the interviewer's replies.</p>
    </Card>
  );
}

function Round({ kind, lang, prob, company, sample, onExit, onDone }: { kind: 'coding' | 'design'; lang: 'py' | 'cpp'; prob: PracticalProblem | DesignProblem; company: CompanyId; sample: ReturnType<typeof useSample>; onExit: () => void; onDone: (p: Past) => void }) {
  const coding = kind === 'coding' ? (prob as PracticalProblem) : null;
  const design = kind === 'design' ? (prob as DesignProblem) : null;
  const stages = coding ? coding.parts.map((p) => p.title) : design!.steps.map((s) => s.title);
  const co = COMPANY_NAME[company] ?? company;
  const [stage, setStage] = useState(0);
  const [phase, setPhase] = useState<'intro' | 'work' | 'concept' | 'fit' | 'grading'>('intro');
  const [events, setEvents] = useState<Ev[]>([]);
  const cpp = lang === 'cpp';
  const [code, setCode] = useState(coding ? (cpp ? `// ${coding.title} in C++. Part 1: ${coding.parts[0].title}\n// Use the same function and method names as the prompt.\n#include <bits/stdc++.h>\n\n` : coding.starter + '\n') : '');
  const [notes, setNotes] = useState('');
  const [typed, setTyped] = useState('');
  const [res, setRes] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(true);
  const [start] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  const lastSpoke = useRef(Date.now());
  const lastNudge = useRef(0);
  const codeAt = useRef(0);
  const nudges = useRef(0);
  const longest = useRef(0);
  const feed = useRef<HTMLDivElement>(null);
  const add = (who: Who, text: string) => setEvents((e) => [...e, { t: Date.now(), who, text }]);
  const interviewer = (text: string) => { add('interviewer', text); say(text, voice); };
  const mic = useSpeech((t) => { if (!t) return; const gap = Date.now() - lastSpoke.current; if (codeAt.current > lastSpoke.current) longest.current = Math.max(longest.current, gap); lastSpoke.current = Date.now(); add('you', t); });

  useEffect(() => { if (coding && !cpp) warmUp().catch(() => {}); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // Real loops open with a minute of "tell me about yourself" before the problem, so every round does too.
    interviewer(`Hi Surya, thanks for joining. I'm on the team at ${co}. Before we get into the ${kind === 'coding' ? 'coding problem' : 'design question'}, tell me a bit about yourself.`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { feed.current?.scrollTo({ top: feed.current.scrollHeight }); }, [events, mic.interim]);
  // Silence nudge: coding or writing notes with the mic on but saying nothing for a minute.
  useEffect(() => {
    const i = setInterval(() => {
      const t = Date.now(); setNow(t);
      if (mic.on && phase === 'work' && t - codeAt.current < 15000 && t - lastSpoke.current > SILENCE_MS && t - lastNudge.current > SILENCE_MS) {
        lastNudge.current = t; nudges.current++;
        interviewer(['Talk me through what you are doing right now.', 'What are you thinking here?', 'Walk me through this part as you write it.'][nudges.current % 3]);
      }
    }, 2000);
    return () => clearInterval(i);
  }, [mic.on, phase, voice]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { try { speechSynthesis.cancel(); } catch { /* none */ } }, []);
  const onCode = (v: string) => { setCode(v); codeAt.current = Date.now(); };
  const onNotes = (v: string) => { setNotes(v); codeAt.current = Date.now(); };

  const log = (evs: Ev[]) => evs.slice(-40).map((e) => `[${fmt(e.t - start)}] ${e.who === 'you' ? 'Surya' : e.who === 'interviewer' ? 'Interviewer' : e.who === 'tests' ? 'Test run' : 'Note'}: ${e.text}`).join('\n');
  const context = () => coding
    ? `Problem: ${coding.title}. Current part ${stage + 1} of ${coding.parts.length}: ${coding.parts[stage].prompt}\nParts so far: ${coding.parts.slice(0, stage + 1).map((p, i) => `${i + 1}. ${p.title}`).join(' | ')}\nHis code now${cpp ? ' (C++, which cannot be run here, so you are the compiler and the tests: check correctness, edge cases, complexity, and C++ habits such as ownership, const references, container choice and undefined behavior)' : ''}:\n${code.slice(0, 5000)}`
    : `Problem: ${design!.title} (${design!.summary}). Current step ${stage + 1} of ${design!.steps.length}: ${design!.steps[stage].title}: ${design!.steps[stage].prompt}\nWhat a strong answer covers at this step (for you only, never read it out): ${design!.steps[stage].reference.join(' ')}\nHis whiteboard notes:\n${notes.slice(0, 5000)}`;

  const ask = async (instruction: string, evs = events) => {
    if (!sample) { add('note', 'The interviewer needs Claude access to reply.'); return; }
    setBusy(true);
    try {
      const prompt = `You are a ${co} interviewer running a live ${kind === 'coding' ? (cpp ? 'C++ coding' : 'coding') : 'system design'} interview with a new grad candidate named Surya. Behave like a real, fair interviewer:\n- Reply in 1 to 3 short spoken sentences, plain text, no lists, no code blocks.\n- Never give away the solution or write code for him. If his reasoning has a flaw, ask a question that exposes it.\n- If he is vague or silent, ask him to explain his thinking. If he is right, push one level deeper on a concept, an edge case, complexity or a trade-off.\n- Speech comes from a microphone transcript, so ignore small transcription errors.\n\n${context()}\n\nConversation so far:\n${log(evs)}\n\nYour task now: ${instruction}`;
      const r = await sample(prompt, { cache: false });
      interviewer(r.text.trim().replace(/^Interviewer:\s*/i, ''));
    } catch (e) {
      const c = (e as { code?: string }).code;
      add('note', c === 'rate_limited' ? 'Claude is busy. Try again in a minute.' : 'Could not reach Claude. Try again.');
    } finally { setBusy(false); }
  };

  const send = () => {
    const t = typed.trim();
    const evs = t ? [...events, { t: Date.now(), who: 'you' as Who, text: t }] : events;
    if (t) { setEvents(evs); setTyped(''); lastSpoke.current = Date.now(); }
    if (phase === 'intro') return; // the interviewer just listens; press Start the problem when you're done
    if (phase === 'fit') { finish(evs); return; }
    ask(phase === 'concept' ? 'He just answered your concept question. Give one or two sentences of honest feedback on that answer (say what was missing if anything). Do not ask a new question.' : 'Respond to what he just said or did.', evs);
  };

  const runVisible = async () => {
    if (!coding) return;
    setBusy(true);
    const part = coding.parts[stage];
    const scope = coding.parts.slice(0, stage + 1).flatMap((pp) => pp.tests.filter((t) => !t.hidden || pp !== part).map((t) => ({ t, pp })));
    const groups = new Map<string, typeof scope>();
    for (const s of scope) { const k = `${s.pp.func}|${s.pp.kind}`; groups.set(k, [...(groups.get(k) ?? []), s]); }
    const merged: RunResult = { results: [] };
    let bad: RunResult | null = null;
    for (const [k, items] of groups) {
      const [func, kd] = k.split('|');
      const r = await runTests(code, func, kd === 'build' ? 'build' : 'call', items.map((x) => x.t.args), items.map((x) => x.t.expected), 'exact');
      if (r.compileError || r.timeout || r.loadError) { bad = r; break; }
      merged.results.push(...r.results);
    }
    const out = bad ?? merged;
    setRes(out);
    const passed = out.results.filter((x) => x.ok).length;
    add('tests', bad ? (bad.compileError ? `error: ${bad.compileError.slice(0, 160)}` : bad.timeout ? 'timed out' : 'could not run') : `${passed} of ${out.results.length} tests pass`);
    setBusy(false);
  };
  const allPass = cpp || !!res && !res.compileError && !res.timeout && !res.loadError && res.results.length > 0 && res.results.every((x) => x.ok);

  const problemText = () => coding
    ? `This is a ${co} coding round and it grows as we go. Part one: ${coding.parts[0].prompt} Talk me through how you'd approach it before you start typing.`
    : `This is a ${co} system design round. Design ${design!.title.toLowerCase()}: ${design!.summary} Start with requirements. What would you ask me first?`;
  const startProblem = async () => {
    if (events.some((e) => e.who === 'you')) await ask('He just told you about himself. React like a real interviewer in one short sentence that mentions something specific he said, then say you will move to the problem. Do not ask a question and do not describe the problem.');
    setPhase('work');
    interviewer(problemText());
  };

  const doneStage = () => {
    if (phase === 'intro') { startProblem(); return; }
    if (phase === 'work') {
      setPhase('concept');
      ask(coding
        ? `He says this part is done.${cpp ? ' First, in one sentence, say whether his C++ for this part looks correct or name the most important bug.' : ''} Then ask exactly one concept question about his current solution: why it is correct, its time and space complexity, or what input would break it${cpp ? ', or a C++ specific question such as ownership, iterator invalidation or why he chose that container' : ''}. One sentence.`
        : 'He is moving past this step. Ask exactly one probing question about a weak or missing point in what he said or wrote for this step. One sentence.');
      return;
    }
    // concept answered: grow the problem
    if (stage + 1 < stages.length) {
      const n = stage + 1;
      setStage(n); setPhase('work'); setRes(null);
      if (coding) interviewer(`Nice. Now the requirements change. Part ${n + 1}: ${coding.parts[n].prompt} Keep everything from before working.`);
      else {
        const twist = design!.followUps[(n - 1) % design!.followUps.length];
        interviewer(`Let's move to ${design!.steps[n].title.toLowerCase()}. ${design!.steps[n].prompt}${n === Math.floor(stages.length / 2) && twist ? ` Also keep this in mind: ${twist}` : ''}`);
      }
    } else {
      setPhase('fit');
      interviewer(`Last question before we wrap up. This team at ${co} works on ${kind === 'design' ? 'systems like the one we just designed' : 'problems like this one'}. Tell me about something you built that is closest to this kind of work, and what you would bring to the team.`);
    }
  };

  const finish = async (evs = events) => {
    setPhase('grading'); mic.stop();
    if (!sample) { onExit(); return; }
    setBusy(true);
    const spoken = evs.filter((e) => e.who === 'you');
    const words = spoken.reduce((n, e) => n + e.text.split(/\s+/).length, 0);
    const mins = Math.max(1, Math.round((Date.now() - start) / 60000));
    const prompt = `You are a ${co} interviewer writing your scorecard for a ${kind} interview with Surya, a new grad candidate. Be honest and specific, like a real debrief. ${PROFILE}\n\n${context()}\n\nRound facts: ${mins} minutes, reached ${kind === 'coding' ? 'part' : 'step'} ${stage + 1} of ${stages.length}, spoke ${words} words, longest silence while working ${Math.round(longest.current / 1000)} seconds, interviewer had to prompt him to talk ${nudges.current} times.\n\nFull transcript:\n${log(evs)}\n\nScore each skill from 1 to 4 (1 clear no hire, 2 lean no, 3 hire, 4 strong hire). Use null only when the round gave no chance to show it (for example design in a short coding round). For each give evidence (a short quote or moment from the transcript) and fix (one concrete thing to practice). Skills: concepts (understands why, not memorized), growth (handled new requirements cleanly), talking (thought out loud while working), design (clear components and trade-offs), fit (connected his real experience to this team, including how clear and specific his opening "tell me about yourself" was).\nReply with only this JSON: {"scores":{"concepts":{"score":3,"evidence":"","fix":""},"growth":{...},"talking":{...},"design":{...},"fit":{...}},"verdict":"strong hire|hire|lean no hire|no hire","summary":"two sentences","practice":["up to 4 short next steps"]}`;
    try {
      const r = await sample(prompt, { cache: false });
      const card = parseCard(r.text);
      if (!card) { add('note', 'The scorecard came back unreadable. Press End again to retry.'); setPhase('fit'); return; }
      onDone({ id: `${Date.now()}`, at: Date.now(), kind, probId: prob.id, title: cpp ? `${prob.title} (C++)` : prob.title, company: co, minutes: mins, card });
    } catch { add('note', 'Could not reach Claude for the scorecard. Press End again to retry.'); setPhase('fit'); }
    finally { setBusy(false); }
  };

  const elapsed = now - start;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold text-zinc-100">{prob.title} <span className="text-sm font-normal text-zinc-500">{co} {kind === 'coding' ? 'coding' : 'system design'}</span></h2>
        <span className="tnum text-sm text-zinc-400">{fmt(elapsed)}</span>
        <div className="flex gap-1">{stages.map((s, i) => <span key={s + i} title={s} className={`h-1.5 w-6 rounded-full ${i < stage ? 'bg-emerald-500' : i === stage ? 'bg-violet-500' : 'bg-zinc-800'}`} />)}</div>
        <button onClick={() => { setVoice(!voice); if (voice) speechSynthesis?.cancel(); }} className="ml-auto inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-200">{voice ? <Volume2 size={14} /> : <VolumeX size={14} />}{voice ? 'Interviewer voice on' : 'Voice off'}</button>
        <button onClick={onExit} className="text-xs text-zinc-500 hover:text-zinc-300">Leave without scoring</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card className="flex h-[70vh] flex-col">
          <div ref={feed} className="flex-1 space-y-3 overflow-y-auto p-4">
            {events.map((e, i) => (
              <div key={i} className={e.who === 'you' ? 'pl-8 text-right' : ''}>
                <div className={`inline-block max-w-full rounded-lg px-3 py-2 text-sm ${e.who === 'interviewer' ? 'bg-zinc-800 text-zinc-100' : e.who === 'you' ? 'bg-violet-600/20 text-zinc-100' : 'text-xs text-zinc-500'}`}>
                  {e.who === 'tests' ? `Tests: ${e.text}` : e.text}
                </div>
              </div>
            ))}
            {mic.interim && <div className="pl-8 text-right text-sm italic text-zinc-500">{mic.interim}</div>}
            {busy && <div className="text-xs text-zinc-500">Interviewer is thinking…</div>}
          </div>
          <div className="border-t border-zinc-800 p-3">
            <div className="flex items-center gap-2">
              <button onClick={() => (mic.on ? mic.stop() : mic.start())} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${mic.on ? 'bg-rose-600 text-white' : 'bg-zinc-800 text-zinc-300'}`} title={mic.on ? 'Mute' : 'Turn mic on'} aria-label={mic.on ? 'Mute microphone' : 'Turn microphone on'}>{mic.on ? <Mic size={16} /> : <MicOff size={16} />}</button>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !busy) send(); }} placeholder={mic.on ? 'Talking is on. Type here too if you like' : 'Turn the mic on and talk, or type'} className="min-w-0 flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200" />
              <Button onClick={send} disabled={busy || phase === 'grading'} title="Send what you said to the interviewer"><Send size={14} />{phase === 'fit' ? 'Answer and finish' : 'Ask interviewer'}</Button>
            </div>
            {mic.err && <p className="mt-1 text-xs text-amber-300">{mic.err}</p>}
            {!mic.on && !mic.err && <p className="mt-1 text-xs text-zinc-500">Real interviews score how you think out loud. Turn the mic on and narrate as you work.</p>}
          </div>
        </Card>
        <div className="space-y-3">
          {coding ? (
            <>
              <Card className="p-3 text-sm text-zinc-300"><span className="font-medium text-zinc-100">Part {stage + 1}: {coding.parts[stage].title}. </span>{coding.parts[stage].prompt}</Card>
              <CodeEditor value={code} onChange={onCode} onRun={cpp ? undefined : runVisible} errorLine={res?.line} minRows={18} />
              {res && <div className={`text-sm ${allPass ? 'text-emerald-300' : 'text-amber-300'}`}>{res.compileError ? `Error: ${res.compileError}` : res.timeout ? 'Timed out' : res.loadError ?? `${res.results.filter((x) => x.ok).length} of ${res.results.length} tests pass${allPass ? '' : `. First failure: ${(() => { const f = res.results.find((x) => !x.ok); return f ? f.error ?? `got ${f.got}, expected ${f.expected}` : ''; })()}`}`}</div>}
            </>
          ) : (
            <>
              <Card className="p-3 text-sm text-zinc-300"><span className="font-medium text-zinc-100">{design!.steps[stage].title}. </span>{design!.steps[stage].prompt}</Card>
              <textarea value={notes} onChange={(e) => onNotes(e.target.value)} rows={18} placeholder={'Your whiteboard. Jot requirements, numbers, APIs, components and trade-offs as you talk.\n\nClient -> API gateway -> ...'} className="w-full rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] text-zinc-200" />
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {coding && !cpp && <Button variant="ghost" onClick={runVisible} disabled={busy}><Play size={14} />Run tests</Button>}
            {phase !== 'fit' && phase !== 'grading' && (
              <Button onClick={doneStage} disabled={busy || (phase === 'work' && !!coding && !allPass)} title={coding && !allPass && phase === 'work' ? 'Pass the tests first' : undefined}>
                {phase === 'intro' ? 'Start the problem' : phase === 'work' ? (coding ? 'This part is done' : 'Done with this step') : stage + 1 < stages.length ? (coding ? 'Next part' : 'Next step') : 'Final question'}
              </Button>
            )}
            <Button variant="subtle" onClick={() => finish()} disabled={busy || phase === 'grading'}><Square size={14} />End and score me</Button>
          </div>
          {phase === 'intro' && <p className="text-xs text-zinc-500">Answer out loud in 60 to 90 seconds: who you are now, your best result with a number, one more strength, why this team. Then press Start the problem. Build your version on the Story bank page.</p>}
          {phase === 'concept' && <p className="text-xs text-zinc-500">Answer the interviewer's question out loud (or type it), press Ask interviewer for feedback, then move on.</p>}
          {phase === 'grading' && <p className="text-sm text-zinc-400">Writing your scorecard…</p>}
        </div>
      </div>
    </div>
  );
}

const dot = (s: number | null) => (s == null ? 'bg-zinc-800 text-zinc-500' : s >= 4 ? 'bg-emerald-500/20 text-emerald-300' : s === 3 ? 'bg-sky-500/20 text-sky-300' : s === 2 ? 'bg-amber-500/20 text-amber-300' : 'bg-rose-500/20 text-rose-300');

function Scorecard({ p, onClose }: { p: Past; onClose: () => void }) {
  return (
    <Card className="mb-6 p-5">
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <h3 className="font-semibold text-zinc-100">Scorecard: {p.title}</h3>
        <span className="text-sm text-zinc-500">{p.company}, {p.minutes} min, {new Date(p.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
        <span className="rounded bg-zinc-800 px-2 py-0.5 text-sm capitalize text-zinc-100">{p.card.verdict}</span>
        <button onClick={onClose} className="ml-auto text-xs text-zinc-500 hover:text-zinc-300">Close</button>
      </div>
      <p className="mb-4 text-sm text-zinc-300">{p.card.summary}</p>
      <div className="space-y-3">
        {SKILLS.map(([k, label, what]) => {
          const s = p.card.scores[k];
          return (
            <div key={k} className="flex gap-3">
              <span className={`tnum flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-semibold ${dot(s.score)}`}>{s.score ?? '–'}</span>
              <div className="min-w-0 text-sm">
                <div className="font-medium text-zinc-100">{label} <span className="font-normal text-zinc-500">{what}</span></div>
                {s.evidence && <div className="text-zinc-400">"{s.evidence}"</div>}
                {s.fix && <div className="text-violet-300">Practice: {s.fix}</div>}
              </div>
            </div>
          );
        })}
      </div>
      {p.card.practice.length > 0 && <div className="mt-4 text-sm text-zinc-300"><span className="font-medium text-zinc-100">Before the next round: </span>{p.card.practice.join('. ')}</div>}
    </Card>
  );
}

function Trend({ history, onOpen }: { history: Past[]; onOpen: (p: Past) => void }) {
  const avg = useMemo(() => SKILLS.map(([k, label]) => {
    const xs = history.slice(0, 5).map((h) => h.card.scores[k]?.score).filter((x): x is number => typeof x === 'number');
    return { k, label, v: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null };
  }), [history]);
  if (!history.length) return null;
  const weakest = avg.filter((a) => a.v != null).sort((a, b) => a.v! - b.v!)[0];
  return (
    <Card className="p-5">
      <h3 className="mb-3 font-semibold text-zinc-100">Your last {Math.min(5, history.length)} rounds</h3>
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {avg.map((a) => (
          <div key={a.k}>
            <div className={`tnum text-2xl font-semibold ${a.v == null ? 'text-zinc-600' : a.v >= 3 ? 'text-emerald-300' : a.v >= 2.5 ? 'text-sky-300' : 'text-amber-300'}`}>{a.v == null ? '–' : a.v.toFixed(1)}</div>
            <div className="text-xs text-zinc-400">{a.label}</div>
          </div>
        ))}
      </div>
      {weakest && <p className="mb-3 text-sm text-zinc-400">Weakest right now: <span className="text-zinc-100">{weakest.label.toLowerCase()}</span>. Pick a round that leans on it next.</p>}
      <ul className="divide-y divide-zinc-800 text-sm">
        {history.slice(0, 10).map((h) => (
          <li key={h.id}><button onClick={() => onOpen(h)} className="flex w-full items-center gap-3 py-2 text-left hover:text-zinc-100">
            <span className="text-zinc-500">{new Date(h.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
            <span className="flex-1 text-zinc-300">{h.title} <span className="text-zinc-500">{h.company}</span></span>
            <span className="capitalize text-zinc-400">{h.card.verdict}</span>
          </button></li>
        ))}
      </ul>
    </Card>
  );
}
