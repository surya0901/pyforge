import { BookOpen, Check, CheckCircle2, ChevronLeft, Circle, Code2, Eye, ListChecks, MessageSquare, Play, Shapes, Sparkles } from 'lucide-react';
import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { TRACKS, TRACK_BY_ID, type Design, type Drill, type Lesson, type MCQ, type QA, type Track, type TrackId } from '../data/corecs';
import { csMinutes, emptyCs, loadCs, masteryOf, pullCs, saveCs, type CsState, type Rating } from '../lib/corecs';
import { runChecks, warmUp, type ChecksResult } from '../lib/pyrunner';
import CodeEditor from './CodeEditor';
import { Bar, Button, Card, PageTitle, SectionTitle } from './ui';

/**
 * Core CS: the subjects interviews ask beyond DSA. OOP, databases, operating systems, networks
 * and aptitude. Learn each lesson, say the interview answers out loud and rate yourself, take
 * quizzes until the weak spots are gone, and for OOP build the patterns and the classic designs.
 */
type Nav = (mode: string) => void;
type Upd = (f: (s: CsState) => CsState) => void;
type Tab = 'learn' | 'qa' | 'quiz' | 'drills' | 'designs';

const h1 = (m: number) => Math.round(m / 6) / 10;
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function useCs(): [CsState, Upd] {
  const [s, setS] = useState<CsState>(() => (typeof localStorage === 'undefined' ? emptyCs() : loadCs()));
  useEffect(() => { let live = true; pullCs(s).then((c) => { if (live && c) setS(c); }); return () => { live = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const update: Upd = (f) => setS((prev) => { const next = { ...f(prev), savedAt: Date.now() }; saveCs(next); return next; });
  return [s, update];
}

/** Lesson text: blank lines split paragraphs, "- " lines are bullets, ``` fences are code. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i} className="rounded bg-zinc-800/80 px-1 py-px font-mono text-[0.88em] text-violet-200">{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i} className="font-semibold text-zinc-100">{part.slice(2, -2)}</strong>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
export function Body({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const lines = text.replace(/\r/g, '').split('\n');
  let para: string[] = [], bullets: string[] = [], k = 0;
  const flush = () => {
    if (para.length) { out.push(<p key={k++} className="leading-relaxed text-zinc-300">{inline(para.join(' '))}</p>); para = []; }
    if (bullets.length) { out.push(<ul key={k++} className="list-disc space-y-1 pl-5 text-zinc-300 marker:text-zinc-600">{bullets.map((b, i) => <li key={i} className="leading-relaxed">{inline(b)}</li>)}</ul>); bullets = []; }
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      flush();
      const lang = line.trim().slice(3).trim();
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i].trim().startsWith('```'); i++) code.push(lines[i]);
      out.push(
        <div key={k++} className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
          {lang && <div className="border-b border-zinc-800 px-3 py-1 text-xs uppercase tracking-wide text-zinc-500">{lang}</div>}
          <pre className="overflow-x-auto p-3 font-mono text-[13px] leading-relaxed text-zinc-200">{code.join('\n')}</pre>
        </div>,
      );
    } else if (/^\s*- /.test(line)) { if (para.length) { const p = para; para = []; out.push(<p key={k++} className="leading-relaxed text-zinc-300">{inline(p.join(' '))}</p>); } bullets.push(line.replace(/^\s*- /, '')); }
    else if (!line.trim()) flush();
    else { if (bullets.length) flush(); para.push(line.trim()); }
  }
  flush();
  return <div className="space-y-3">{out}</div>;
}

function Ring({ value, size = 44 }: { value: number; size?: number }) {
  const r = size / 2 - 4, c = 2 * Math.PI * r;
  const color = value >= 80 ? 'stroke-emerald-500' : value >= 50 ? 'stroke-amber-400' : 'stroke-violet-500';
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={4} className="fill-none stroke-zinc-800" />
      <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={4} strokeLinecap="round" className={`fill-none ${color} transition-all`} strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="rotate-90 fill-zinc-200 text-[11px] font-semibold" style={{ transformOrigin: 'center' }}>{value}</text>
    </svg>
  );
}

/** What the video covers, and where each part lives in Pyforge. */
const VIDEO_MAP: { what: string; where: string; mode?: string; track?: TrackId }[] = [
  { what: 'OOP: pillars, SOLID, patterns, low level design', where: 'OOP track here', track: 'oop' },
  { what: 'DBMS: SQL, joins, normalization, ACID, indexes', where: 'Databases track here, plus SQL practice', track: 'dbms' },
  { what: 'OS: processes, scheduling, deadlocks, memory', where: 'Operating systems track here', track: 'os' },
  { what: 'Networks: OSI, TCP, DNS, HTTP', where: 'Networks track here', track: 'cn' },
  { what: 'Aptitude: percent, ratio, P and C, probability', where: 'Aptitude track here, plus Speed round', track: 'apt' },
  { what: 'Defend every resume line, cut what you cannot', where: 'Resume defense', mode: 'defense' },
  { what: '1 or 2 deployed projects, GitHub ready, links on resume', where: 'Project checklist in Resume defense', mode: 'defense' },
  { what: 'DSA easy to hard, solve on your own, patterns', where: 'Shared base problems and Patterns', mode: 'learn' },
  { what: 'Timed rounds and company past questions', where: 'Mock OA and the company pages', mode: 'oa' },
  { what: 'Clear spoken English in interviews', where: 'Story bank and Mock interview', mode: 'stories' },
];

export default function CoreCS({ nav, embedded }: { nav?: Nav; embedded?: boolean }) {
  const [s, update] = useCs();
  const [track, setTrack] = useState<TrackId | null>(null);
  const [tab, setTab] = useState<Tab>('learn');
  const open = (id: TrackId, t: Tab = 'learn') => { setTrack(id); setTab(t); };
  if (track) return <TrackPage t={TRACK_BY_ID[track]} s={s} update={update} tab={tab} setTab={setTab} back={() => setTrack(null)} nav={nav} />;
  const mins = csMinutes(s);
  return (
    <div>
      {!embedded && <PageTitle sub="The subjects new grad interviews ask beyond DSA. Learn, say the answers out loud, quiz until the weak spots are gone. It all counts once toward your shared base.">Core CS</PageTitle>}
      <div className="mb-4 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm text-zinc-400">
        <span><span className="tnum font-semibold text-zinc-100">{h1(mins.done)} h</span> of {Math.round(mins.goal / 60)} h done</span>
        <span>{TRACKS.filter((t) => masteryOf(t, s).ready).length} of {TRACKS.length} tracks interview ready</span>
        <span className="text-zinc-500">Ready means a score of 80 or more, with your quizzes and interview answers both strong.</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {TRACKS.map((t) => <TrackCard key={t.id} t={t} s={s} open={open} />)}
      </div>
      <Card className="mt-6 p-5">
        <SectionTitle>Everything from the placement video</SectionTitle>
        <p className="mb-3 text-sm text-zinc-400">Every topic she covers, and where you practice it.</p>
        <div className="divide-y divide-zinc-800/70">
          {VIDEO_MAP.map((v) => {
            const m = v.track ? masteryOf(TRACK_BY_ID[v.track], s) : null;
            return (
              <div key={v.what} className="flex flex-wrap items-center gap-3 py-2 text-[15px]">
                {m ? (m.ready ? <CheckCircle2 size={16} className="text-emerald-400" /> : <Circle size={16} className="text-zinc-600" />) : <ChevronLeft size={16} className="rotate-180 text-zinc-600" />}
                <span className="min-w-[16rem] flex-1 text-zinc-200">{v.what}</span>
                {v.track ? <button onClick={() => open(v.track!)} className="text-sm text-violet-300 hover:underline">{v.where}{m ? ` (${m.score})` : ''}</button>
                  : nav ? <button onClick={() => nav(v.mode!)} className="text-sm text-violet-300 hover:underline">{v.where}</button>
                    : <span className="text-sm text-zinc-500">{v.where}</span>}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function TrackCard({ t, s, open }: { t: Track; s: CsState; open: (id: TrackId, tab?: Tab) => void }) {
  const m = masteryOf(t, s);
  const nextLesson = t.lessons.find((l) => !s.lessons[l.id]);
  const weak = t.qa.filter((q) => s.qa[q.id] && s.qa[q.id].r !== 'got').length;
  const next: [string, Tab] = nextLesson ? [`Next lesson: ${nextLesson.title}`, 'learn'] : weak ? [`${weak} interview answers to firm up`, 'qa'] : m.qaRated < t.qa.length ? [`${t.qa.length - m.qaRated} interview questions left`, 'qa'] : ['Take a quiz to stay sharp', 'quiz'];
  return (
    <Card className="flex flex-col p-4">
      <div className="mb-2 flex items-center gap-3">
        <Ring value={m.score} />
        <div className="min-w-0">
          <button onClick={() => open(t.id)} className="text-left text-lg font-semibold text-zinc-100 hover:text-violet-200">{t.name}</button>
          <p className="text-sm text-zinc-500">{m.ready ? <span className="text-emerald-400">Interview ready</span> : `${t.lessons.length} lessons, ${t.qa.length} questions, ${t.quiz.length} quiz`}{t.drills ? `, ${t.drills.length} drills, ${t.designs?.length ?? 0} designs` : ''}</p>
        </div>
      </div>
      <div className="mb-3 grid grid-cols-3 gap-2 text-xs text-zinc-500">
        <div><div className="mb-1">Lessons</div><Bar value={m.learned} /></div>
        <div><div className="mb-1">Answers</div><Bar value={m.qaGot} color="bg-sky-500" /></div>
        <div><div className="mb-1">Quiz</div><Bar value={m.quizBest} color="bg-amber-400" /></div>
      </div>
      {m.practice !== null && <p className="mb-2 text-xs text-zinc-500">Practice: {m.practiceLabel}</p>}
      <button onClick={() => open(t.id, next[1])} className="mt-auto text-left text-sm text-violet-300 hover:underline">{next[0]}</button>
    </Card>
  );
}

export function TrackPage({ t, s, update, tab, setTab, back, nav }: { t: Track; s: CsState; update: Upd; tab: Tab; setTab: (t: Tab) => void; back: () => void; nav?: Nav }) {
  const m = masteryOf(t, s);
  const [lesson, setLesson] = useState<string | null>(null);
  const tabs: [Tab, string, typeof BookOpen][] = [['learn', 'Learn', BookOpen], ['qa', 'Interview questions', MessageSquare], ['quiz', 'Quiz', ListChecks]];
  if (t.drills?.length) tabs.push(['drills', `Code drills (${t.drills.length})`, Code2]);
  if (t.designs?.length) tabs.push(['designs', `Design problems (${t.designs.length})`, Shapes]);
  return (
    <div>
      <button onClick={back} className="mb-3 inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"><ChevronLeft size={15} /> All Core CS tracks</button>
      <div className="mb-4 flex flex-wrap items-center gap-4">
        <Ring value={m.score} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em] text-zinc-100">{t.name}</h1>
          <p className="max-w-[70ch] text-zinc-400">{t.blurb}</p>
        </div>
      </div>
      <p className="mb-4 text-sm text-zinc-400">
        {Math.round(m.learned * 100)}% of lessons read. {m.qaRated} of {t.qa.length} interview answers rated, {Math.round(m.qaGot * 100)}% solid. Quiz strength {Math.round(m.quizBest * 100)}%.
        {m.practice !== null && ` Practice: ${m.practiceLabel}.`}
        {t.id === 'dbms' && nav && <> <button onClick={() => nav('sql')} className="text-violet-300 hover:underline">Open SQL practice</button></>}
        {t.id === 'apt' && nav && <> <button onClick={() => nav('speed')} className="text-violet-300 hover:underline">Open Speed round</button></>}
      </p>
      <div className="mb-5 flex flex-wrap gap-1 border-b border-zinc-800">
        {tabs.map(([k, l, Icon]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-[15px] transition-colors ${tab === k ? 'border-violet-500 font-semibold text-zinc-100' : 'border-transparent text-zinc-500 hover:text-zinc-200'}`}><Icon size={15} />{l}</button>
        ))}
      </div>
      {tab === 'learn' && <LearnTab t={t} s={s} update={update} sel={lesson} setSel={setLesson} toQa={(id) => { setLesson(id); setTab('qa'); }} />}
      {tab === 'qa' && <QaTab t={t} s={s} update={update} lesson={lesson} setLesson={setLesson} />}
      {tab === 'quiz' && <QuizTab t={t} s={s} update={update} />}
      {tab === 'drills' && t.drills && <DrillsTab drills={t.drills} s={s} update={update} />}
      {tab === 'designs' && t.designs && <DesignsTab designs={t.designs} s={s} update={update} />}
    </div>
  );
}

function LearnTab({ t, s, update, sel, setSel, toQa }: { t: Track; s: CsState; update: Upd; sel: string | null; setSel: (id: string) => void; toQa: (id: string) => void }) {
  const cur: Lesson = t.lessons.find((l) => l.id === sel) ?? t.lessons.find((l) => !s.lessons[l.id]) ?? t.lessons[0];
  const i = t.lessons.indexOf(cur);
  const nq = t.qa.filter((q) => q.lesson === cur.id).length, nm = t.quiz.filter((q) => q.lesson === cur.id).length;
  const read = !!s.lessons[cur.id];
  const go = (l: Lesson) => { setSel(l.id); if (typeof window !== 'undefined') window.scrollTo?.({ top: 0 }); };
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div className="space-y-0.5 lg:sticky lg:top-4 lg:self-start">
        {t.lessons.map((l, j) => (
          <button key={l.id} onClick={() => go(l)} className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm ${l.id === cur.id ? 'bg-zinc-800/80 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'}`}>
            {s.lessons[l.id] ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" /> : <span className="tnum mt-px w-[15px] shrink-0 text-center text-xs text-zinc-600">{j + 1}</span>}
            <span>{l.title}</span>
          </button>
        ))}
      </div>
      <Card className="min-w-0 p-6">
        <p className="mb-1 text-sm text-zinc-500">Lesson {i + 1} of {t.lessons.length}, about {cur.minutes} min</p>
        <h2 className="mb-4 text-[24px] font-semibold leading-tight text-zinc-100">{cur.title}</h2>
        <Body text={cur.body} />
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-4">
          <Button variant={read ? 'subtle' : 'primary'} onClick={() => update((x) => { const lessons = { ...x.lessons }; if (read) delete lessons[cur.id]; else lessons[cur.id] = Date.now(); return { ...x, lessons }; })}>
            <Check size={15} />{read ? 'Learned' : 'Mark as learned'}
          </Button>
          {nq > 0 && <Button variant="subtle" onClick={() => toQa(cur.id)}><MessageSquare size={15} />Answer its {nq} interview questions</Button>}
          {nm > 0 && <span className="text-sm text-zinc-500">{nm} quiz questions on this lesson</span>}
          <span className="flex-1" />
          {i > 0 && <Button variant="ghost" onClick={() => go(t.lessons[i - 1])}>Previous</Button>}
          {i < t.lessons.length - 1 && <Button variant="ghost" onClick={() => { if (!read) update((x) => ({ ...x, lessons: { ...x.lessons, [cur.id]: Date.now() } })); go(t.lessons[i + 1]); }}>{read ? 'Next' : 'Learned, next'}</Button>}
        </div>
      </Card>
    </div>
  );
}

const RATE: [Rating, string, string][] = [['got', 'Got it', 'border-emerald-700 text-emerald-300 hover:bg-emerald-950/40'], ['shaky', 'Shaky', 'border-amber-700 text-amber-300 hover:bg-amber-950/40'], ['miss', 'Missed it', 'border-rose-800 text-rose-300 hover:bg-rose-950/40']];

function QaTab({ t, s, update, lesson, setLesson }: { t: Track; s: CsState; update: Upd; lesson: string | null; setLesson: (id: string | null) => void }) {
  type F = 'next' | 'weak' | 'all';
  const [filter, setFilter] = useState<F>('next');
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const order = (q: QA) => { const r = s.qa[q.id]?.r; return r === 'miss' ? 0 : r === 'shaky' ? 1 : !r ? 2 : 3; };
  const list = useMemo(() => {
    let qs = t.qa.filter((q) => !lesson || q.lesson === lesson);
    if (filter === 'weak') qs = qs.filter((q) => s.qa[q.id] && s.qa[q.id].r !== 'got');
    if (filter === 'next') qs = [...qs].sort((a, b) => order(a) - order(b) || a.level - b.level);
    return qs;
  }, [t, lesson, filter, s.qa]); // eslint-disable-line react-hooks/exhaustive-deps
  const rate = (q: QA, r: Rating) => update((x) => ({ ...x, qa: { ...x.qa, [q.id]: { r, at: Date.now(), n: (x.qa[q.id]?.n ?? 0) + 1 } } }));
  const lessonName = (id: string) => t.lessons.find((l) => l.id === id)?.title ?? '';
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        <select value={lesson ?? ''} onChange={(e) => setLesson(e.target.value || null)} className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-zinc-200">
          <option value="">All lessons</option>
          {t.lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
        </select>
        {([['next', 'Weakest first'], ['weak', 'Only shaky and missed'], ['all', 'In order']] as [F, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full border px-3 py-1 ${filter === k ? 'border-violet-500 text-zinc-100' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{l}</button>
        ))}
        <span className="ml-auto text-zinc-500">Say your answer out loud first, then open the model answer and rate yourself honestly.</span>
      </div>
      {!list.length && <Card className="p-8 text-center text-zinc-400">{filter === 'weak' ? 'Nothing shaky or missed here. Nice.' : 'No questions here.'}</Card>}
      <div className="space-y-3">
        {list.map((q) => {
          const r = s.qa[q.id];
          const open = shown[q.id];
          return (
            <Card key={q.id} className="p-4">
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span>{lessonName(q.lesson)}</span>
                <span>{q.level === 1 ? 'Basic' : q.level === 2 ? 'Common' : 'Tricky'}</span>
                {r && <span className={r.r === 'got' ? 'text-emerald-400' : r.r === 'shaky' ? 'text-amber-300' : 'text-rose-300'}>{r.r === 'got' ? 'Got it' : r.r === 'shaky' ? 'Shaky' : 'Missed'}{r.n > 1 ? `, rated ${r.n} times` : ''}</span>}
              </div>
              <p className="text-[17px] font-medium leading-snug text-zinc-100">{q.q}</p>
              {!open ? (
                <Button variant="subtle" className="mt-3" onClick={() => setShown((x) => ({ ...x, [q.id]: true }))}><Eye size={15} />Show the model answer</Button>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3"><Body text={q.a} /></div>
                  {q.follow && (
                    <div className="rounded-lg border border-zinc-800/70 p-3 text-[15px]">
                      <p className="mb-1 text-sm font-medium text-sky-300">They often follow up: {q.follow.q}</p>
                      <Body text={q.follow.a} />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-zinc-500">How did your answer compare?</span>
                    {RATE.map(([k, l, cls]) => (
                      <button key={k} onClick={() => { rate(q, k); setShown((x) => ({ ...x, [q.id]: false })); }} className={`rounded-md border px-3 py-1 text-sm ${cls} ${r?.r === k ? 'bg-zinc-800/60' : ''}`}>{l}</button>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function QuizTab({ t, s, update }: { t: Track; s: CsState; update: Upd }) {
  type Mode = 'weak' | 'mixed' | 'lesson';
  const [mode, setMode] = useState<Mode>('mixed');
  const [len, setLen] = useState(10);
  const [lesson, setLesson] = useState(t.lessons[0]?.id ?? '');
  const [qs, setQs] = useState<MCQ[] | null>(null);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState<{ correct: number; wrong: string[] }>({ correct: 0, wrong: [] });
  const runs = s.runs.filter((r) => r.track === t.id).slice(-6).reverse();
  const weakPool = t.quiz.filter((q) => s.last[q.id] === false || !s.right[q.id]);

  const start = () => {
    let pool = t.quiz;
    if (mode === 'lesson') pool = t.quiz.filter((q) => q.lesson === lesson);
    if (mode === 'weak') {
      const wrong = shuffle(t.quiz.filter((q) => s.last[q.id] === false));
      const unseen = shuffle(t.quiz.filter((q) => s.last[q.id] === undefined));
      pool = [...wrong, ...unseen];
      setQs(pool.slice(0, len)); setI(0); setPicked(null); setScore({ correct: 0, wrong: [] }); return;
    }
    setQs(shuffle(pool).slice(0, len)); setI(0); setPicked(null); setScore({ correct: 0, wrong: [] });
  };
  const pick = (q: MCQ, k: number) => {
    if (picked !== null) return;
    setPicked(k);
    const ok = k === q.correct;
    setScore((x) => ({ correct: x.correct + (ok ? 1 : 0), wrong: ok ? x.wrong : [...x.wrong, q.id] }));
    update((x) => ({ ...x, last: { ...x.last, [q.id]: ok }, right: ok && !x.right[q.id] ? { ...x.right, [q.id]: Date.now() } : x.right }));
  };
  const finish = () => {
    if (qs) update((x) => ({ ...x, runs: [...x.runs, { track: t.id, at: Date.now(), total: qs.length, correct: score.correct, wrong: score.wrong }].slice(-200) }));
    setQs(null);
  };

  if (qs && i < qs.length) {
    const q = qs[i];
    return (
      <div className="max-w-3xl">
        <div className="mb-2 flex items-center justify-between text-sm text-zinc-500"><span>Question {i + 1} of {qs.length}</span><span className="tnum">{score.correct} right so far</span></div>
        <Bar value={i / qs.length} />
        <Card className="mt-3 p-5">
          <p className="mb-3 text-[17px] font-medium leading-snug text-zinc-100">{inline(q.q)}</p>
          {q.code && <pre className="mb-3 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] leading-relaxed text-zinc-200">{q.code}</pre>}
          <div className="space-y-2">
            {q.options.map((o, k) => {
              const state = picked === null ? '' : k === q.correct ? 'border-emerald-600 bg-emerald-950/30 text-emerald-100' : k === picked ? 'border-rose-700 bg-rose-950/30 text-rose-100' : 'opacity-60';
              return <button key={k} onClick={() => pick(q, k)} disabled={picked !== null} className={`flex w-full items-start gap-3 rounded-lg border border-zinc-800 px-3 py-2 text-left text-[15px] text-zinc-200 transition-colors ${picked === null ? 'hover:border-zinc-600' : ''} ${state}`}><span className="tnum text-zinc-500">{'ABCD'[k]}</span><span>{inline(o)}</span></button>;
            })}
          </div>
          {picked !== null && (
            <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-[15px]">
              <p className={`mb-1 font-medium ${picked === q.correct ? 'text-emerald-300' : 'text-rose-300'}`}>{picked === q.correct ? 'Right.' : `Not quite. The answer is ${'ABCD'[q.correct]}.`}</p>
              <Body text={q.why} />
            </div>
          )}
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setQs(null)}>Stop</Button>
            {picked !== null && (i + 1 < qs.length ? <Button onClick={() => { setI(i + 1); setPicked(null); }}>Next</Button> : <Button onClick={() => setI(i + 1)}>See results</Button>)}
          </div>
        </Card>
      </div>
    );
  }
  if (qs) {
    const pct = Math.round((score.correct / qs.length) * 100);
    const missedLessons = [...new Set(score.wrong.map((id) => t.quiz.find((q) => q.id === id)!.lesson))].map((id) => t.lessons.find((l) => l.id === id)?.title).filter(Boolean);
    return (
      <Card className="max-w-3xl p-6">
        <p className="text-sm text-zinc-500">Quiz done</p>
        <p className="tnum mb-2 text-[34px] font-bold text-zinc-100">{score.correct} of {qs.length} <span className="text-xl text-zinc-400">({pct}%)</span></p>
        <p className="mb-4 text-zinc-300">{pct >= 90 ? 'Excellent. You know this cold.' : pct >= 75 ? 'Solid. Reread the lessons behind the misses and you are there.' : 'Worth another pass on the lessons below, then a weak spots quiz.'}</p>
        {missedLessons.length > 0 && <p className="mb-4 text-sm text-zinc-400">Misses came from: {missedLessons.join(', ')}.</p>}
        <div className="flex gap-2"><Button onClick={finish}>Save and close</Button></div>
      </Card>
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card className="p-5">
        <SectionTitle>Start a quiz</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          {([['mixed', 'Mixed'], ['weak', `Weak spots (${weakPool.length})`], ['lesson', 'One lesson']] as [Mode, string][]).map(([k, l]) => (
            <button key={k} onClick={() => setMode(k)} className={`rounded-full border px-3 py-1 ${mode === k ? 'border-violet-500 text-zinc-100' : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'}`}>{l}</button>
          ))}
        </div>
        {mode === 'lesson' && (
          <select value={lesson} onChange={(e) => setLesson(e.target.value)} className="mb-3 w-full rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-sm text-zinc-200">
            {t.lessons.map((l) => <option key={l.id} value={l.id}>{l.title} ({t.quiz.filter((q) => q.lesson === l.id).length})</option>)}
          </select>
        )}
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-400">
          Questions:
          {[10, 20, 30].map((n) => <button key={n} onClick={() => setLen(n)} className={`tnum rounded-md border px-2.5 py-0.5 ${len === n ? 'border-violet-500 text-zinc-100' : 'border-zinc-800 hover:text-zinc-200'}`}>{n}</button>)}
          <button onClick={() => setLen(t.quiz.length)} className={`rounded-md border px-2.5 py-0.5 ${len === t.quiz.length ? 'border-violet-500 text-zinc-100' : 'border-zinc-800 hover:text-zinc-200'}`}>All {t.quiz.length}</button>
        </div>
        <Button onClick={start} disabled={mode === 'weak' && !weakPool.length}><Play size={15} />Start</Button>
        <p className="mt-3 text-sm text-zinc-500">{Object.keys(s.right).filter((id) => t.quiz.some((q) => q.id === id) && s.last[id] !== false).length} of {t.quiz.length} questions in this bank are right on your latest try. Weak spots brings back what you missed, then what you have not seen.</p>
      </Card>
      <Card className="p-5">
        <SectionTitle>Recent runs</SectionTitle>
        {!runs.length ? <p className="text-sm text-zinc-500">No runs yet.</p> : (
          <div className="space-y-1.5 text-sm">
            {runs.map((r) => <div key={r.at} className="flex justify-between"><span className="text-zinc-400">{new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><span className="tnum text-zinc-200">{r.correct} of {r.total}</span></div>)}
          </div>
        )}
      </Card>
    </div>
  );
}

function DrillsTab({ drills, s, update }: { drills: Drill[]; s: CsState; update: Upd }) {
  const [sel, setSel] = useState(() => (drills.find((d) => !s.drills[d.id]?.passed) ?? drills[0]).id);
  const d = drills.find((x) => x.id === sel)!;
  const st = s.drills[d.id] ?? {};
  const [code, setCode] = useState(st.code ?? d.starter);
  const [res, setRes] = useState<ChecksResult | null>(null);
  const [running, setRunning] = useState(false);
  const [showSol, setShowSol] = useState(false);
  useEffect(() => { warmUp().catch(() => {}); }, []);
  useEffect(() => { setCode(s.drills[d.id]?.code ?? d.starter); setRes(null); setShowSol(false); }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async () => {
    setRunning(true);
    const r = await runChecks(code, d.checks);
    setRes(r); setRunning(false);
    const passed = !r.error && !r.timeout && !r.loadError && r.results.length === d.checks.length && r.results.every((x) => x.ok);
    update((x) => { const prev = x.drills[d.id] ?? {}; return { ...x, drills: { ...x.drills, [d.id]: { ...prev, code, tries: (prev.tries ?? 0) + 1, passed: prev.passed || passed, at: passed && !prev.passed ? Date.now() : prev.at } } }; });
  };
  const nPassed = drills.filter((x) => s.drills[x.id]?.passed).length;
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div className="space-y-0.5 lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 px-2 text-sm text-zinc-500">{nPassed} of {drills.length} passed</p>
        {drills.map((x) => (
          <button key={x.id} onClick={() => setSel(x.id)} className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm ${x.id === sel ? 'bg-zinc-800/80 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'}`}>
            {s.drills[x.id]?.passed ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" /> : <Circle size={15} className="mt-0.5 shrink-0 text-zinc-600" />}
            <span>{x.title}</span>
          </button>
        ))}
      </div>
      <div className="min-w-0 space-y-4">
        <Card className="p-5">
          <p className="mb-1 text-sm text-zinc-500">{d.concept}, {d.level === 1 ? 'easy' : d.level === 2 ? 'medium' : 'hard'}{st.passed ? ', passed' : ''}</p>
          <h2 className="mb-3 text-[22px] font-semibold text-zinc-100">{d.title}</h2>
          <Body text={d.prompt} />
        </Card>
        <CodeEditor value={code} onChange={setCode} onRun={run} errorLine={res?.line} minRows={16} />
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={run} disabled={running}><Play size={15} />{running ? 'Running' : 'Run the checks'}</Button>
          <Button variant="ghost" onClick={() => setCode(d.starter)}>Reset</Button>
          <span className="flex-1" />
          <Button variant="subtle" onClick={() => { setShowSol(!showSol); if (!showSol) update((x) => ({ ...x, drills: { ...x.drills, [d.id]: { ...(x.drills[d.id] ?? {}), peeked: true } } })); }}>{showSol ? 'Hide the solution' : 'Show the solution'}</Button>
        </div>
        {res && (
          <Card className="p-4">
            {res.loadError && <p className="text-sm text-amber-300">{res.loadError}</p>}
            {res.timeout && <p className="text-sm text-amber-300">It ran too long. Look for an endless loop.</p>}
            {res.error && <p className="font-mono text-sm text-rose-300">{res.error}{res.line ? ` (line ${res.line})` : ''}</p>}
            {!!res.results.length && (
              <div className="space-y-1.5">
                {d.checks.map((c, k) => {
                  const r = res.results[k];
                  return (
                    <div key={k} className="flex items-start gap-2 text-[15px]">
                      {r?.ok ? <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" /> : <Circle size={16} className="mt-0.5 shrink-0 text-rose-400" />}
                      <div><span className="text-zinc-200">{c.label}</span>{r && !r.ok && r.error && <div className="font-mono text-xs text-rose-300">{r.error}</div>}</div>
                    </div>
                  );
                })}
                {res.results.every((r) => r.ok) && <p className="pt-2 text-emerald-300">Every check passes. {st.peeked ? '' : 'On your own, too.'}</p>}
              </div>
            )}
            {res.stdout && <pre className="mt-3 max-h-40 overflow-auto rounded bg-zinc-950 p-2 font-mono text-xs text-zinc-400">{res.stdout}</pre>}
          </Card>
        )}
        {showSol && (
          <Card className="p-4">
            <pre className="mb-3 overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] leading-relaxed text-zinc-200">{d.solution}</pre>
            <Body text={d.why} />
          </Card>
        )}
      </div>
    </div>
  );
}

function DesignsTab({ designs, s, update }: { designs: Design[]; s: CsState; update: Upd }) {
  const [sel, setSel] = useState(() => (designs.find((d) => !s.designs[d.id]?.reviewed) ?? designs[0]).id);
  const d = designs.find((x) => x.id === sel)!;
  const st = s.designs[d.id] ?? {};
  const [reveal, setReveal] = useState(false);
  const [notes, setNotes] = useState(st.notes ?? '');
  useEffect(() => { setReveal(false); setNotes(s.designs[d.id]?.notes ?? ''); }, [d.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (patch: Partial<typeof st>) => update((x) => ({ ...x, designs: { ...x.designs, [d.id]: { ...(x.designs[d.id] ?? {}), ...patch } } }));
  const checked = new Set(st.checked ?? []);
  const toggle = (k: number) => { const c = new Set(checked); if (c.has(k)) c.delete(k); else c.add(k); set({ checked: [...c].sort((a, b) => a - b) }); };
  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div className="space-y-0.5 lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 px-2 text-sm text-zinc-500">{designs.filter((x) => s.designs[x.id]?.reviewed).length} of {designs.length} reviewed</p>
        {designs.map((x) => (
          <button key={x.id} onClick={() => setSel(x.id)} className={`flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm ${x.id === sel ? 'bg-zinc-800/80 text-zinc-100' : 'text-zinc-400 hover:bg-zinc-800/40 hover:text-zinc-200'}`}>
            {s.designs[x.id]?.reviewed ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" /> : <Circle size={15} className="mt-0.5 shrink-0 text-zinc-600" />}
            <span>{x.title}</span>
          </button>
        ))}
      </div>
      <div className="min-w-0 space-y-4">
        <Card className="p-5">
          <p className="mb-1 text-sm text-zinc-500">{d.level === 1 ? 'Warm up' : d.level === 2 ? 'Common' : 'Hard'}. {d.seen}</p>
          <h2 className="mb-3 text-[22px] font-semibold text-zinc-100">{d.title}</h2>
          <p className="mb-1 text-sm font-medium text-zinc-300">Requirements</p>
          <ul className="mb-4 list-disc space-y-1 pl-5 text-[15px] text-zinc-300 marker:text-zinc-600">{d.requirements.map((r, k) => <li key={k}>{inline(r)}</li>)}</ul>
          <p className="mb-1 text-sm font-medium text-zinc-300">Ask before you design</p>
          <ul className="list-disc space-y-1 pl-5 text-[15px] text-zinc-400 marker:text-zinc-600">{d.clarify.map((r, k) => <li key={k}>{inline(r)}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <p className="mb-2 text-sm text-zinc-400">Sketch your classes, their methods and how they talk, in about 30 minutes, as you would on a whiteboard. Then open the reference and grade yourself.</p>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => set({ notes })} rows={10} placeholder="ParkingLot has floors. Floor has spots..." className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] text-zinc-200 focus:border-zinc-600 focus:outline-none" />
          <div className="mt-2 flex gap-2">
            <Button variant={reveal ? 'subtle' : 'primary'} onClick={() => { setReveal(!reveal); set({ notes }); }}><Sparkles size={15} />{reveal ? 'Hide the reference' : 'Show the reference design'}</Button>
          </div>
        </Card>
        {reveal && (
          <>
            <Card className="p-5">
              <SectionTitle>Classes</SectionTitle>
              <div className="mb-4 space-y-1.5">{d.classes.map((c) => <div key={c.name} className="text-[15px]"><code className="font-mono text-violet-200">{c.name}</code> <span className="text-zinc-400">{c.role}</span></div>)}</div>
              <SectionTitle>Patterns</SectionTitle>
              <ul className="mb-4 list-disc space-y-1 pl-5 text-[15px] text-zinc-300 marker:text-zinc-600">{d.patterns.map((p, k) => <li key={k}>{inline(p)}</li>)}</ul>
              <SectionTitle>Code sketch</SectionTitle>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] leading-relaxed text-zinc-200">{d.sketch}</pre>
            </Card>
            <Card className="p-5">
              <SectionTitle aside={<span className="tnum text-sm text-zinc-500">{checked.size} of {d.checklist.length}</span>}>What the interviewer checks</SectionTitle>
              <div className="space-y-1.5">
                {d.checklist.map((c, k) => (
                  <label key={k} className="flex cursor-pointer items-start gap-2 text-[15px] text-zinc-300">
                    <input type="checkbox" checked={checked.has(k)} onChange={() => toggle(k)} className="mt-1 accent-violet-500" />
                    <span>{inline(c)}</span>
                  </label>
                ))}
              </div>
              <div className="mt-5"><SectionTitle>Follow ups they ask</SectionTitle></div>
              <div className="space-y-3">{d.extensions.map((e, k) => <div key={k}><p className="text-[15px] font-medium text-sky-300">{inline(e.q)}</p><Body text={e.a} /></div>)}</div>
              <div className="mt-4 border-t border-zinc-800 pt-4">
                <Button variant={st.reviewed ? 'subtle' : 'primary'} onClick={() => set({ reviewed: !st.reviewed, at: st.reviewed ? st.at : Date.now() })}><Check size={15} />{st.reviewed ? 'Reviewed' : 'Mark as reviewed'}</Button>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
