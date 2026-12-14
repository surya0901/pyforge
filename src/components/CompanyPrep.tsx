import CoreCS from './CoreCS';
import { CheckCircle2, Circle, ExternalLink, Pause, Play, PlayCircle, Timer, Youtube } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { EVIDENCE_LABEL, TOPIC_NAME, type PrepPack, type PrepProblem, type PrepTopic, type QuizQ } from '../data/prep/types';
import {
  bestByProblem, blocksFor, dailyQuiz, dayKey, encouragement, fmtHours, isActive, lastWeek, levelFor, loadState, phaseFor, pickMock,
  pullCloud, saveState, streakDays, studyMinutes, topicStats, weakTopics, weekBefore, weekFor, weeklyQuiz,
  type Attempt, type PrepState, type Result,
} from '../lib/prepTracker';
import { extrasFor, extrasMinutes, pageHours } from '../lib/prepExtras';
import { ASKED_BY, CORE, CORE_SET, PACK_NAME, extraProblems, extraQuiz } from '../data/prep/core';
import { Bar, Button, Card, SectionTitle } from './ui';
import { PACKS } from '../data/prep';

type Update = (f: (x: PrepState) => PrepState) => void;
type Go = (id: string) => void;

/** Two columns that each scroll on their own on wide screens, so the plan stays put while you scroll the list. Stacked on phones. */
const SPLIT = 'grid gap-8 lg:h-[calc(100vh-1.5rem)] lg:grid-rows-[minmax(0,1fr)]';
const COL = 'space-y-6 lg:min-h-0 lg:overflow-y-auto lg:pr-2 lg:pb-6 [scrollbar-gutter:stable]';

const lc = (slug: string) => `https://leetcode.com/problems/${slug}/`;
const DIFF: Record<PrepProblem['diff'], string> = { E: 'Easy', M: 'Medium', H: 'Hard' };
const DIFF_DOT: Record<PrepProblem['diff'], string> = { E: 'bg-emerald-500', M: 'bg-amber-600', H: 'bg-rose-500' };
const RESULT: Record<Result, string> = { solo: 'Solved on my own', hint: 'Needed a hint', miss: 'Did not get it' };

export default function CompanyPrep({ pack, go, navTo }: { pack: PrepPack; go?: Go; navTo?: (mode: string) => void }) {
  const [s, setS] = useState<PrepState>(() => loadState());
  useEffect(() => { pullCloud(s).then((n) => n && setS(n)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const update: Update = (f) => setS((x) => { const n = { ...f(x), savedAt: Date.now() }; saveState(n); return n; });
  const open = go ?? (() => {});
  return pack.id === 'core' ? <BasePage s={s} update={update} go={open} navTo={navTo} /> : <CompanyPage pack={pack} s={s} update={update} go={open} />;
}

/** Logging a problem and running a timed mock work the same on every page. */
function usePractice(pack: PrepPack, s: PrepState, update: Update, after: () => void) {
  const [logFor, setLogFor] = useState<PrepProblem | null>(null);
  const [mock, setMock] = useState<{ kind: 'oa' | 'final'; problems: PrepProblem[]; started: number } | null>(null);
  const today = dayKey();
  const startMock = (k: 'oa' | 'final') => setMock({ kind: k, problems: pickMock(pack, s, k), started: Date.now() });
  const overlays = (
    <>
      {mock && <MockRunner pack={pack} mock={mock} onClose={() => setMock(null)} onLog={(as) => { update((x) => ({ ...x, attempts: [...x.attempts, ...as], mocks: [...x.mocks, { at: Date.now(), day: today, kind: mock.kind, problems: mock.problems.map((p) => p.n), solved: as.filter((a) => a.result !== 'miss').length, minutes: Math.round((Date.now() - mock.started) / 60000), company: pack.id }] })); setMock(null); after(); }} />}
      {logFor && <LogForm problem={logFor} onCancel={() => setLogFor(null)} onSave={(a) => { update((x) => ({ ...x, attempts: [...x.attempts, a] })); setLogFor(null); }} />}
    </>
  );
  return { setLogFor, startMock, overlays };
}

function Tabs<T extends string>({ tabs, tab, setTab }: { tabs: [T, string][]; tab: T; setTab: (t: T) => void }) {
  return (
    <div className="mb-6 flex flex-wrap gap-x-1 gap-y-2 border-b border-zinc-800 pb-px">
      {tabs.map(([k, l]) => (
        <button key={k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-[15px] transition-colors ${tab === k ? 'border-violet-500 font-semibold text-zinc-100' : 'border-transparent text-zinc-500 hover:text-zinc-200'}`}>{l}</button>
      ))}
    </div>
  );
}

const setActive = (update: Update, id: string, active: boolean) => update((x) => ({ ...x, company: { ...x.company, [id]: { done: x.company[id]?.done ?? [], active } } }));
const toH = (m: number) => Math.round(m / 6) / 10;

function BasePage({ s, update, go, navTo }: { s: PrepState; update: Update; go: Go; navTo?: (mode: string) => void }) {
  const pack = CORE;
  type T = 'today' | 'quiz' | 'tracker' | 'problems' | 'corecs' | 'companies';
  const [tab, setTab] = useState<T>('today');
  const pr = usePractice(pack, s, update, () => setTab('tracker'));
  const today = dayKey();
  const phase = phaseFor(pack, today), week = weekFor(pack, today), blocks = blocksFor(phase, today);
  const streak = streakDays(s, today);
  const doneQuizToday = s.quizzes.some((q) => q.day === today && q.kind === 'daily' && (q.pack ?? 'core') === 'core');
  const calls = PACKS.filter((p) => isActive(s, p.id)).length;
  const tabs: [T, string][] = [['today', 'Today'], ['quiz', doneQuizToday ? 'Quiz ✓' : 'Daily quiz'], ['tracker', 'Am I improving?'], ['problems', `Problems (${pack.problems.length})`], ['corecs', 'Core CS'], ['companies', `Your companies (${calls} called)`]];
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-zinc-500">Company prep</p>
        <h1 className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-zinc-100"><span className="hl">{pack.name}</span></h1>
        <p className="mt-1 text-sm text-zinc-500">{pack.role}</p>
        <p className="mt-3 max-w-[68ch] text-lg leading-relaxed text-zinc-300">{pack.intro}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-zinc-400">
          <span><span className="font-semibold text-zinc-100">{phase.name}</span> · {fmtHours(studyMinutes(blocks))} of study today</span>
          <span>{week.name}</span>
          {streak > 0 && <span className="hl font-semibold text-zinc-100">{streak} day streak</span>}
        </div>
        <HoursCard pack={pack} s={s} update={update} />
      </div>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} />
      {pr.overlays}
      {tab === 'today' && <TodayTab pack={pack} s={s} update={update} onLog={pr.setLogFor} onMock={pr.startMock} goQuiz={() => setTab('quiz')} aside={<CallsCard s={s} go={go} />} />}
      {tab === 'quiz' && <QuizTab pack={pack} s={s} update={update} />}
      {tab === 'tracker' && <TrackerTab pack={pack} s={s} now={lastWeek(s, today)} before={weekBefore(s, today)} onLog={pr.setLogFor} onMock={pr.startMock} update={update} />}
      {tab === 'problems' && <ProblemsTab pack={pack} s={s} onLog={pr.setLogFor} />}
      {tab === 'corecs' && <CoreCS embedded nav={navTo} />}
      {tab === 'companies' && <CompaniesTab s={s} update={update} go={go} />}
    </div>
  );
}

function CompanyPage({ pack, s, update, go }: { pack: PrepPack; s: PrepState; update: Update; go: Go }) {
  type T = 'extras' | 'quiz' | 'tracker' | 'problems' | 'process' | 'videos';
  const [tab, setTab] = useState<T>('extras');
  const pr = usePractice(pack, s, update, () => setTab('tracker'));
  const today = dayKey();
  const active = isActive(s, pack.id);
  // The company quiz holds only what the base quiz does not: process, values and systems.
  const quizPack = useMemo(() => ({ ...pack, quiz: extraQuiz(pack), roadmap: CORE.roadmap, phases: CORE.phases }), [pack]);
  const doneQuizToday = s.quizzes.some((q) => q.day === today && q.pack === pack.id);
  const tabs: [T, string][] = [['extras', `${pack.name} extras`], ['quiz', doneQuizToday ? 'Quiz ✓' : `${pack.name} quiz`], ['tracker', 'Am I improving?'], ['problems', `Problems (${pack.problems.length})`], ['process', 'The process'], ['videos', `Videos (${pack.videos.length})`]];
  return (
    <div>
      <div className="mb-6">
        <p className="text-sm text-zinc-500">Company prep</p>
        <h1 className="text-[34px] font-bold leading-[1.1] tracking-[-0.02em] text-zinc-100"><span className="hl">{pack.name}</span></h1>
        <p className="mt-1 text-sm text-zinc-500">{pack.role}</p>
        <p className="mt-3 max-w-[68ch] text-lg leading-relaxed text-zinc-300">{pack.intro}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          {active
            ? <><span className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">Interview in motion</span><span className="text-zinc-400">Their extras are part of your goal now.</span><button onClick={() => setActive(update, pack.id, false)} className="text-zinc-500 hover:text-zinc-200 hover:underline">Not active anymore</button></>
            : <><span className="text-zinc-400">They have not called yet, so focus on the <button onClick={() => go('core')} className="text-violet-300 hover:underline">shared base</button>.</span><Button variant="subtle" onClick={() => setActive(update, pack.id, true)}>They called me</Button></>}
        </div>
        <HoursCard pack={pack} s={s} update={update} />
      </div>
      <Tabs tabs={tabs} tab={tab} setTab={setTab} />
      {pr.overlays}
      {tab === 'extras' && <ExtrasTab pack={pack} s={s} update={update} onLog={pr.setLogFor} onMock={pr.startMock} go={go} goQuiz={() => setTab('quiz')} />}
      {tab === 'quiz' && <QuizTab pack={quizPack} s={s} update={update} />}
      {tab === 'tracker' && <TrackerTab pack={pack} s={s} now={lastWeek(s, today)} before={weekBefore(s, today)} onLog={pr.setLogFor} onMock={pr.startMock} update={update} />}
      {tab === 'problems' && <ProblemsTab pack={pack} s={s} onLog={pr.setLogFor} />}
      {tab === 'process' && <ProcessTab pack={pack} />}
      {tab === 'videos' && <VideosTab pack={pack} />}
    </div>
  );
}

/** Who else lists a base problem, or whether a company problem is already in your base. */
function tagFor(pack: PrepPack, n: number) {
  if (pack.id !== 'core') return CORE_SET.has(n) ? 'in your shared base' : `only ${pack.name} lists this`;
  const names = (ASKED_BY.get(n) ?? []).map((id) => PACK_NAME[id]);
  return `asked at ${names.length <= 3 ? names.join(', ') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`}`;
}

function CallsCard({ s, go }: { s: PrepState; go: Go }) {
  const called = PACKS.filter((p) => isActive(s, p.id));
  return (
    <Card className="p-5">
      <SectionTitle>Companies that called you</SectionTitle>
      {called.length ? (
        <ul className="space-y-3">
          {called.map((p) => {
            const ex = extrasMinutes(p, s);
            const next = extrasFor(p, s).find((x) => x.share < 1);
            return (
              <li key={p.id}>
                <div className="flex items-baseline justify-between"><button onClick={() => go(p.id)} className="font-medium text-violet-300 hover:underline">{p.name}</button><span className="tnum text-sm text-zinc-500">{toH(ex.done)} of {toH(ex.goal)} h of extras</span></div>
                <Bar value={ex.goal ? ex.done / ex.goal : 0} color="bg-emerald-500" />
                {next && <p className="mt-1 text-sm text-zinc-400">Next: {next.title}</p>}
              </li>
            );
          })}
        </ul>
      ) : <p className="text-sm text-zinc-400">No interviews in motion.</p>}
      <p className="mt-3 text-sm text-zinc-500">When another company calls, open its page and press They called me. Its extras join your goal then, not before.</p>
    </Card>
  );
}

function CompaniesTab({ s, update, go }: { s: PrepState; update: Update; go: Go }) {
  const best = bestByProblem(s);
  return (
    <div className="max-w-4xl">
      <p className="mb-5 text-zinc-400">Each company's list, and how much of it your base already covers. Base problems you solve count for every company here.</p>
      <ul className="divide-y divide-zinc-800">
        {PACKS.map((p) => {
          const inBase = p.problems.filter((q) => CORE_SET.has(q.n));
          const solved = inBase.filter((q) => best.get(q.n)?.result === 'solo').length;
          const ex = extrasMinutes(p, s);
          const on = isActive(s, p.id);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <button onClick={() => go(p.id)} className="min-w-[150px] text-left font-semibold text-zinc-100 hover:underline">{p.name}</button>
              <span className="text-sm text-zinc-400">Base covers {inBase.length} of their {p.problems.length} problems, you solved {solved}</span>
              <span className="tnum text-sm text-zinc-500">Extras {toH(ex.done)} of {toH(ex.goal)} h</span>
              <span className="ml-auto">{on
                ? <button onClick={() => setActive(update, p.id, false)} className="rounded bg-emerald-500/15 px-2 py-0.5 text-sm font-semibold text-emerald-300">Called</button>
                : <button onClick={() => setActive(update, p.id, true)} className="rounded-md border border-zinc-800 px-2 py-0.5 text-sm text-zinc-400 hover:border-zinc-600">They called me</button>}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ExtrasTab({ pack, s, update, onLog, onMock, go, goQuiz }: { pack: PrepPack; s: PrepState; update: Update; onLog: (p: PrepProblem) => void; onMock: (k: 'oa' | 'final') => void; go: Go; goQuiz: () => void }) {
  const best = bestByProblem(s);
  const items = extrasFor(pack, s);
  const ex = extrasMinutes(pack, s);
  const inBase = pack.problems.filter((p) => CORE_SET.has(p.n));
  const solvedBase = inBase.filter((p) => best.get(p.n)?.result === 'solo').length;
  const only = extraProblems(pack);
  const tick = (id: string) => update((x) => { const c = x.company[pack.id] ?? { done: [] }; const done = c.done.includes(id) ? c.done.filter((k) => k !== id) : [...c.done, id]; return { ...x, company: { ...x.company, [pack.id]: { ...c, done } } }; });
  return (
    <div className={SPLIT + ' lg:grid-cols-[1.15fr_1fr]'}>
      <div className={COL}>
        <Card className="p-5">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{solvedBase} of {inBase.length} solved</span>}>Your shared base covers most of this</SectionTitle>
          <p className="mb-3 text-zinc-300">{inBase.length} of the {pack.problems.length} problems {pack.name} lists are in your shared base. Each one you solve there counts here already, so you never do it twice.</p>
          <Bar value={inBase.length ? solvedBase / inBase.length : 0} color="bg-emerald-500" />
          <div className="mt-4"><Button variant="subtle" onClick={() => go('core')}>Open today's base plan</Button></div>
        </Card>
        <Card className="p-5">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{toH(ex.done)} of {toH(ex.goal)} h</span>}>Only for {pack.name}</SectionTitle>
          <p className="mb-3 text-sm text-zinc-500">About {Math.round(ex.goal / 60)} hours in all. Best done in the two weeks before your {pack.name} interview, on top of the base.</p>
          <Bar value={ex.goal ? ex.done / ex.goal : 0} />
          <ol className="mt-4 space-y-1">
            {items.map((it) => {
              const on = it.share >= 1;
              const body = (
                <>
                  {on ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> : <Circle size={18} className="mt-0.5 shrink-0 text-zinc-600" />}
                  <span className="min-w-0 flex-1">
                    <span className={`font-medium ${on ? 'text-zinc-500 line-through' : 'text-zinc-100'}`}>{it.title}</span>
                    <span className="tnum ml-2 text-sm text-zinc-500">{fmtHours(it.minutes)}</span>
                    <span className="block text-sm text-zinc-400">{it.what}{it.auto && !on && ' This ticks itself when you are done.'}</span>
                    {it.auto && it.share > 0 && it.share < 1 && <span className="mt-1 block max-w-[240px]"><Bar value={it.share} color="bg-emerald-500" /></span>}
                  </span>
                </>
              );
              return (
                <li key={it.id}>
                  {it.auto
                    ? <div className="flex w-full items-start gap-3 rounded-md px-2 py-2">{body}</div>
                    : <button onClick={() => tick(it.id)} className="flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors hover:bg-zinc-800/40">{body}</button>}
                </li>
              );
            })}
          </ol>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={goQuiz}>Take the {pack.name} quiz</Button>
            <Button variant="subtle" onClick={() => onMock('oa')}><Timer size={15} />Mock OA</Button>
            <Button variant="subtle" onClick={() => onMock('final')}><PlayCircle size={15} />Mock final round</Button>
          </div>
        </Card>
      </div>
      <div className={COL}>
        <Card className="p-5">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{only.filter((p) => best.get(p.n)?.result === 'solo').length} of {only.length} solved</span>}>Problems only {pack.name} lists</SectionTitle>
          {only.length ? <ul className="divide-y divide-zinc-800">{only.map((p) => <ProblemRow key={p.n} p={p} best={best.get(p.n)} onLog={onLog} />)}</ul>
            : <p className="text-sm text-zinc-400">Every problem on their list is in your base already.</p>}
        </Card>
      </div>
    </div>
  );
}

function ProblemRow({ p, best, onLog, tag }: { p: PrepProblem; best?: Attempt; onLog: (p: PrepProblem) => void; tag?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      {best?.result === 'solo' ? <CheckCircle2 size={16} className="text-emerald-500" /> : best ? <Circle size={16} className="text-amber-500" /> : <Circle size={16} className="text-zinc-600" />}
      <a href={lc(p.slug)} target="_blank" rel="noreferrer" className="font-medium text-zinc-100 hover:underline">{p.n}. {p.title}</a>
      <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400"><span className={`h-2 w-2 rounded-full ${DIFF_DOT[p.diff]}`} />{DIFF[p.diff]}</span>
      <span className="text-xs text-zinc-500">{TOPIC_NAME[p.topic]} · {EVIDENCE_LABEL[p.evidence]}{tag && ` · ${tag}`}</span>
      {best && <span className="tnum text-xs text-zinc-500">best: {best.result === 'solo' ? `solo in ${best.minutes} min` : RESULT[best.result].toLowerCase()}</span>}
      <button onClick={() => onLog(p)} className="ml-auto rounded-md border border-zinc-800 px-2 py-0.5 text-xs text-zinc-300 hover:border-zinc-600">Log attempt</button>
      {p.note && <p className="basis-full pl-7 text-sm text-zinc-500">{p.note}</p>}
    </li>
  );
}

function TodayTab({ pack, s, update, onLog, onMock, goQuiz, aside }: { pack: PrepPack; s: PrepState; update: Update; onLog: (p: PrepProblem) => void; onMock: (k: 'oa' | 'final') => void; goQuiz: () => void; aside?: ReactNode }) {
  const today = dayKey();
  const phase = phaseFor(pack, today);
  const week = weekFor(pack, today);
  const blocks = blocksFor(phase, today);
  const ticks = s.ticks[today] ?? [];
  const best = bestByProblem(s);
  const byN = new Map(pack.problems.map((p) => [p.n, p]));
  const weekProbs = week.problems.map((n) => byN.get(n)).filter(Boolean) as PrepProblem[];
  const next = weekProbs.find((p) => best.get(p.n)?.result !== 'solo');
  const study = studyMinutes(blocks), done = blocks.filter((b, i) => !b.rest && ticks.includes(`${i}`)).reduce((a, b) => a + b.minutes, 0);
  const toggle = (i: number) => update((x) => { const t = x.ticks[today] ?? []; return { ...x, ticks: { ...x.ticks, [today]: t.includes(`${i}`) ? t.filter((k) => k !== `${i}`) : [...t, `${i}`] } }; });
  const solvedWeek = weekProbs.filter((p) => best.get(p.n)?.result === 'solo').length;

  return (
    <div className={SPLIT + ' lg:grid-cols-[1.25fr_1fr]'}>
      <div className={COL}>
        <Card className="p-5">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{fmtHours(done)} of {fmtHours(study)}</span>}>Today, in order</SectionTitle>
          <p className="mb-3 text-sm text-zinc-500">{phase.note}</p>
          <Bar value={study ? done / study : 0} />
          <ol className="mt-4 space-y-1">
            {blocks.map((b, i) => {
              const on = ticks.includes(`${i}`);
              const isNext = !b.rest && !on && blocks.slice(0, i).every((x, j) => x.rest || ticks.includes(`${j}`));
              return (
                <li key={i}>
                  <button onClick={() => toggle(i)} className={`flex w-full items-start gap-3 rounded-md px-2 py-2 text-left transition-colors ${isNext ? 'bg-violet-500/10' : 'hover:bg-zinc-800/40'}`}>
                    {b.rest ? <span className="mt-0.5 h-[18px] w-[18px] shrink-0 text-center text-xs text-zinc-600">·</span> : on ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> : <Circle size={18} className="mt-0.5 shrink-0 text-zinc-600" />}
                    <span className="min-w-0 flex-1">
                      <span className={`font-medium ${b.rest ? 'text-zinc-500' : on ? 'text-zinc-500 line-through' : 'text-zinc-100'}`}>{b.name}</span>
                      <span className="tnum ml-2 text-sm text-zinc-500">{fmtHours(b.minutes)}</span>
                      {isNext && <span className="ml-2 rounded bg-violet-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">Next</span>}
                      <span className="block text-sm text-zinc-400">{b.what}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-sm text-zinc-500">Rough day? The minimum day is the quiz, one problem and one story out loud. Never miss twice in a row.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={goQuiz}>Take today's quiz</Button>
            <Button variant="subtle" onClick={() => onMock('oa')}><Timer size={15} />Start mock OA</Button>
            <Button variant="subtle" onClick={() => onMock('final')}><PlayCircle size={15} />Start mock final round</Button>
          </div>
        </Card>
      </div>

      <div className={COL}>
        {aside}
        <Card className="p-5">
          <p className="text-sm text-zinc-500">{week.from} to {week.to}</p>
          <h3 className="text-xl font-semibold text-zinc-100">{week.name}</h3>
          <p className="mt-1 text-zinc-300">{week.theme}</p>
          <p className="mt-3 text-sm text-zinc-400"><span className="font-medium text-zinc-200">On track looks like:</span> {week.goal}</p>
          <div className="mt-4 flex items-baseline justify-between"><span className="text-sm font-medium text-zinc-200">This week's problems</span><span className="tnum text-sm text-zinc-500">{solvedWeek} of {weekProbs.length} solved on your own</span></div>
          <Bar value={weekProbs.length ? solvedWeek / weekProbs.length : 0} color="bg-emerald-500" />
          {next && <p className="mt-3 text-sm text-zinc-300">Start with <a className="font-medium text-violet-300 hover:underline" href={lc(next.slug)} target="_blank" rel="noreferrer">{next.n}. {next.title}</a></p>}
          <ul className="mt-2 divide-y divide-zinc-800">{weekProbs.map((p) => <ProblemRow key={p.n} p={p} best={best.get(p.n)} onLog={onLog} tag={tagFor(pack, p.n)} />)}</ul>
          <p className="mt-4 text-sm font-medium text-zinc-200">Also this week</p>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-zinc-400">{week.extra.map((x) => <li key={x}>{x}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <SectionTitle>The whole road</SectionTitle>
          <ol className="space-y-2">
            {pack.roadmap.map((w) => (
              <li key={w.name} className={`rounded-md px-2 py-1.5 ${w === week ? 'bg-violet-500/10' : ''}`}>
                <span className={`font-medium ${w === week ? 'text-zinc-100' : 'text-zinc-300'}`}>{w.name}</span>
                <span className="ml-2 text-xs text-zinc-500">{w.from} to {w.to}</span>
                <span className="block text-sm text-zinc-500">{w.topics.map((t) => TOPIC_NAME[t]).join(', ')}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

function QuizTab({ pack, s, update }: { pack: PrepPack; s: PrepState; update: Update }) {
  const today = dayKey();
  const [kind, setKind] = useState<'daily' | 'weekly'>('daily');
  const qs = useMemo(() => (kind === 'daily' ? dailyQuiz(pack, s, today) : weeklyQuiz(pack, today)), [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const [picks, setPicks] = useState<Record<string, number>>({});
  const [done, setDone] = useState(false);
  useEffect(() => { setPicks({}); setDone(false); }, [kind]);
  const answered = Object.keys(picks).length;
  const correct = qs.filter((q) => picks[q.id] === q.answer).length;
  const finish = () => {
    const byTopic: Partial<Record<PrepTopic, [number, number]>> = {};
    for (const q of qs) { const t = byTopic[q.topic] ?? [0, 0]; t[1]++; if (picks[q.id] === q.answer) t[0]++; byTopic[q.topic] = t; }
    update((x) => ({ ...x, quizzes: [...x.quizzes, { at: Date.now(), day: today, kind, total: qs.length, correct, byTopic, wrong: qs.filter((q) => picks[q.id] !== q.answer).map((q) => q.id), pack: pack.id }] }));
    setDone(true);
  };
  const past = s.quizzes.filter((q) => q.kind === kind && (q.pack ?? 'core') === pack.id).slice(-8);
  const pct = Math.round((correct / qs.length) * 100);

  return (
    <div className="max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(['daily', 'weekly'] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-3 py-1.5 text-sm ${kind === k ? 'bg-violet-600 text-white' : 'border border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{k === 'daily' ? 'Daily quiz, 10 questions' : 'Weekly check, 20 questions'}</button>
        ))}
        {past.length > 0 && <span className="ml-auto text-sm text-zinc-500">Recent: {past.map((q) => `${Math.round((q.correct / q.total) * 100)}%`).join(' · ')}</span>}
      </div>
      <p className="mb-5 text-sm text-zinc-500">{kind === 'daily' ? 'Built from this week\'s topics, your weakest topics and the questions you missed recently. Same set all day.' : 'A fixed set for the whole week. Take it on Sunday and compare with last week.'}</p>
      <ol className="space-y-5">
        {qs.map((q, i) => <QuizItem key={q.id} q={q} i={i} pick={picks[q.id]} reveal={done} onPick={(c) => !done && setPicks((p) => ({ ...p, [q.id]: c }))} />)}
      </ol>
      {!done ? (
        <div className="mt-6 flex items-center gap-3"><Button onClick={finish} disabled={answered < qs.length}>Check my answers</Button><span className="text-sm text-zinc-500">{answered} of {qs.length} answered</span></div>
      ) : (
        <Card className="mt-6 p-5">
          <p className="text-2xl font-bold text-zinc-100">{correct} of {qs.length} ({pct}%)</p>
          <p className="mt-1 text-zinc-300">{pct >= pack.targets.quiz ? 'That is at the interview ready mark. Lock it in by redoing the ones you missed tomorrow.' : pct >= 60 ? 'Solid base. The ones you missed come back in tomorrow\'s quiz until they stick.' : 'Good that you found these now and not in the interview. Read each explanation once more, and they come back tomorrow.'}</p>
        </Card>
      )}
    </div>
  );
}

function QuizItem({ q, i, pick, reveal, onPick }: { q: QuizQ; i: number; pick?: number; reveal: boolean; onPick: (c: number) => void }) {
  return (
    <li>
      <p className="text-xs text-zinc-500">{i + 1} · {TOPIC_NAME[q.topic]}</p>
      <p className="mt-0.5 font-medium text-zinc-100">{q.q}</p>
      <div className="mt-2 grid gap-1.5">
        {q.choices.map((c, k) => {
          const chosen = pick === k, right = k === q.answer;
          const cls = !reveal ? (chosen ? 'border-violet-500 bg-violet-500/10 text-zinc-100' : 'border-zinc-800 text-zinc-300 hover:border-zinc-600')
            : right ? 'border-emerald-600 bg-emerald-500/10 text-zinc-100' : chosen ? 'border-rose-600 bg-rose-500/10 text-zinc-200' : 'border-zinc-800 text-zinc-500';
          return <button key={k} onClick={() => onPick(k)} className={`rounded-md border px-3 py-2 text-left text-sm ${cls}`}>{c}</button>;
        })}
      </div>
      {reveal && <p className={`mt-2 text-sm ${pick === q.answer ? 'text-zinc-400' : 'text-zinc-300'}`}>{pick === q.answer ? 'Right. ' : 'Not quite. '}{q.why}</p>}
    </li>
  );
}

function Stat({ label, now, before, unit = '', target, lowerIsBetter }: { label: string; now: number | null; before: number | null; unit?: string; target?: number; lowerIsBetter?: boolean }) {
  const better = now !== null && before !== null && (lowerIsBetter ? now < before : now > before);
  const worse = now !== null && before !== null && (lowerIsBetter ? now > before : now < before);
  const hit = now !== null && target !== undefined && (lowerIsBetter ? now <= target : now >= target);
  return (
    <div>
      <p className="text-sm text-zinc-500">{label}</p>
      <p className="tnum text-[28px] font-bold leading-tight text-zinc-100">{now === null ? 'none yet' : `${now}${unit}`}</p>
      <p className="tnum text-xs text-zinc-500">
        {before !== null ? <>last week {before}{unit} {better && <span className="text-emerald-400">better</span>}{worse && <span className="text-amber-400">dipped</span>}</> : 'no data last week'}
        {target !== undefined && <> · target {lowerIsBetter ? '≤' : '≥'} {target}{unit} {hit && <span className="text-emerald-400">✓</span>}</>}
      </p>
    </div>
  );
}

function TrackerTab({ pack, s, now, before, onLog, onMock, update }: { pack: PrepPack; s: PrepState; now: ReturnType<typeof lastWeek>; before: ReturnType<typeof lastWeek>; onLog: (p: PrepProblem) => void; onMock: (k: 'oa' | 'final') => void; update: Update }) {
  const stats = topicStats(pack, s).sort((a, b) => (a.score ?? 2) - (b.score ?? 2));
  const weak = weakTopics(pack, s).slice(0, 3);
  const t = pack.targets;
  const checks = [
    { label: `Mediums in ${t.medium} minutes`, ok: now.medMin !== null && now.medMin <= t.medium },
    { label: `Hards in ${t.hard} minutes`, ok: now.hardMin !== null && now.hardMin <= t.hard },
    { label: `Quiz at ${t.quiz}%`, ok: now.quizPct !== null && now.quizPct >= t.quiz },
    { label: `Solve ${t.soloRate}% on your own`, ok: now.soloRate !== null && now.soloRate >= t.soloRate },
  ];
  const ready = checks.filter((c) => c.ok).length;
  const recent = [...s.attempts].reverse().slice(0, 12);
  const byN = new Map(pack.problems.map((p) => [p.n, p]));
  const [free, setFree] = useState('');

  return (
    <div className="space-y-8">
      <Card className="p-5">
        <SectionTitle aside={<span className="text-sm text-zinc-400">{ready} of 4 interview ready checks met</span>}>Last 7 days</SectionTitle>
        <p className="mb-4 text-zinc-300">{encouragement(now, before, t)}</p>
        <div className="grid gap-6 sm:grid-cols-4">
          <Stat label="Solved on your own" now={now.soloRate} before={before.soloRate} unit="%" target={t.soloRate} />
          <Stat label="Minutes per medium" now={now.medMin} before={before.medMin} target={t.medium} lowerIsBetter />
          <Stat label="Minutes per hard" now={now.hardMin} before={before.hardMin} target={t.hard} lowerIsBetter />
          <Stat label="Quiz score" now={now.quizPct} before={before.quizPct} unit="%" target={t.quiz} />
        </div>
        <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {checks.map((c) => <span key={c.label} className={c.ok ? 'text-emerald-400' : 'text-zinc-500'}>{c.ok ? '✓' : '○'} {c.label}</span>)}
        </div>
        <p className="mt-3 text-sm text-zinc-500">{now.attempts} problems logged and {now.studyDays} study days this week. {s.mocks.length} mocks done in total.</p>
      </Card>

      <div className="grid gap-8 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle>Weak spots</SectionTitle>
          {weak.length ? (
            <p className="mb-3 text-zinc-300">Focus next on {weak.map((w) => TOPIC_NAME[w.topic]).join(', ')}. Tomorrow's quiz leans on these automatically.</p>
          ) : <p className="mb-3 text-zinc-400">Nothing under 75% yet. Take a few quizzes and log problems and this fills in.</p>}
          <ul className="space-y-2.5">
            {stats.map((x) => (
              <li key={x.topic}>
                <div className="flex justify-between text-sm"><span className="text-zinc-300">{TOPIC_NAME[x.topic]}</span><span className="tnum text-zinc-500">{x.score === null ? 'no data' : `${Math.round(x.score * 100)}%`}{x.quiz[1] ? ` · quiz ${x.quiz[0]}/${x.quiz[1]}` : ''}{x.probs[1] ? ` · solo ${x.probs[0]}/${x.probs[1]}` : ''}</span></div>
                <Bar value={x.score ?? 0} color={x.score === null ? 'bg-zinc-700' : x.score < 0.6 ? 'bg-rose-500' : x.score < 0.75 ? 'bg-amber-500' : 'bg-emerald-500'} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <SectionTitle>Log practice</SectionTitle>
          <p className="mb-3 text-sm text-zinc-500">Log every timed problem, honestly. The numbers above only mean something if the misses go in too.</p>
          <div className="flex gap-2">
            <select value={free} onChange={(e) => setFree(e.target.value)} className="min-w-0 flex-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-200">
              <option value="">Pick a problem</option>
              {pack.problems.map((p) => <option key={p.n} value={p.n}>{p.n}. {p.title}</option>)}
            </select>
            <Button disabled={!free} onClick={() => { const p = byN.get(Number(free)); if (p) onLog(p); }}>Log</Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="subtle" onClick={() => onMock('oa')}><Timer size={15} />Mock OA, 75 min</Button>
            <Button variant="subtle" onClick={() => onMock('final')}><PlayCircle size={15} />Mock final round, 3 × 45 min</Button>
          </div>
          <SectionTitle><span className="mt-6 block">Recent</span></SectionTitle>
          {recent.length ? (
            <ul className="divide-y divide-zinc-800 text-sm">
              {recent.map((a) => (
                <li key={a.at} className="flex items-center gap-2 py-1.5">
                  <span className="tnum w-20 shrink-0 text-zinc-500">{a.day.slice(5)}</span>
                  <span className="min-w-0 flex-1 truncate text-zinc-200">{a.n ? `${a.n}. ` : ''}{a.title}</span>
                  <span className={`shrink-0 ${a.result === 'solo' ? 'text-emerald-400' : a.result === 'hint' ? 'text-amber-400' : 'text-rose-400'}`}>{a.result === 'solo' ? 'solo' : a.result}</span>
                  <span className="tnum w-14 shrink-0 text-right text-zinc-500">{a.minutes} min</span>
                  <button onClick={() => update((x) => ({ ...x, attempts: x.attempts.filter((y) => y.at !== a.at) }))} className="shrink-0 text-xs text-zinc-600 hover:text-zinc-300" title="Remove this entry">×</button>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-zinc-500">Nothing logged yet.</p>}
          {s.mocks.length > 0 && (
            <>
              <p className="mt-5 text-sm font-medium text-zinc-200">Mocks</p>
              <ul className="mt-1 text-sm text-zinc-400">{[...s.mocks].reverse().slice(0, 6).map((m) => <li key={m.at} className="tnum">{m.day.slice(5)} · {m.kind === 'oa' ? 'OA' : 'Final round'} · {m.solved} of {m.problems.length} solved in {m.minutes} min</li>)}</ul>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function LogForm({ problem, onSave, onCancel, kind = 'practice', start }: { problem: PrepProblem; onSave: (a: Attempt) => void; onCancel: () => void; kind?: Attempt['kind']; start?: number }) {
  const [minutes, setMinutes] = useState(start ? Math.max(1, Math.round((Date.now() - start) / 60000)) : problem.diff === 'H' ? 45 : 25);
  const [result, setResult] = useState<Result>('solo');
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onCancel}>
      <Card className="w-full max-w-md p-5" >
        <div onClick={(e) => e.stopPropagation()}>
          <p className="text-sm text-zinc-500">Log an attempt</p>
          <h3 className="text-lg font-semibold text-zinc-100">{problem.n}. {problem.title}</h3>
          <div className="mt-4 grid gap-1.5">
            {(Object.keys(RESULT) as Result[]).map((r) => (
              <button key={r} onClick={() => setResult(r)} className={`rounded-md border px-3 py-2 text-left text-sm ${result === r ? 'border-violet-500 bg-violet-500/10 text-zinc-100' : 'border-zinc-800 text-zinc-300'}`}>{RESULT[r]}</button>
            ))}
          </div>
          <label className="mt-4 block text-sm text-zinc-400">Minutes
            <input type="number" min={1} max={300} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 1)} className="tnum ml-3 w-24 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-zinc-100" />
          </label>
          <div className="mt-5 flex gap-2">
            <Button onClick={() => onSave({ at: Date.now(), day: dayKey(), n: problem.n, title: problem.title, topic: problem.topic, diff: problem.diff, minutes, result, kind })}>Save</Button>
            <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function MockRunner({ pack, mock, onClose, onLog }: { pack: PrepPack; mock: { kind: 'oa' | 'final'; problems: PrepProblem[]; started: number }; onClose: () => void; onLog: (as: Attempt[]) => void }) {
  const total = mock.kind === 'oa' ? 75 * 60 : 3 * 45 * 60;
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [results, setResults] = useState<Record<number, Result>>({});
  const last = useRef(Date.now());
  useEffect(() => {
    const t = setInterval(() => { const n = Date.now(); if (!paused) setElapsed((e) => e + (n - last.current) / 1000); last.current = n; }, 500);
    return () => clearInterval(t);
  }, [paused]);
  const left = Math.max(0, total - elapsed);
  const mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  const round = mock.kind === 'final' ? Math.min(2, Math.floor(elapsed / (45 * 60))) : -1;
  const behavioral = pack.behavioral;
  const each = Math.round(elapsed / 60 / Math.max(1, mock.problems.length));

  return (
    <Card className="mb-8 border-violet-500/50 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-semibold text-zinc-100">{mock.kind === 'oa' ? 'Mock OA: 2 problems, 75 minutes' : 'Mock final round: 3 interviews, 45 minutes each'}</h3>
        <span className={`tnum ml-auto text-2xl font-bold ${left < 300 ? 'text-rose-400' : 'text-zinc-100'}`}>{mm}:{String(ss).padStart(2, '0')}</span>
        <button onClick={() => setPaused((p) => !p)} className="rounded-md border border-zinc-800 p-1.5 text-zinc-300 hover:border-zinc-600" aria-label={paused ? 'Resume' : 'Pause'}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
      </div>
      <p className="mt-1 text-sm text-zinc-500">{mock.kind === 'oa' ? 'Like HackerRank: read both first, start with the one you can finish, write your own edge case tests, submit early and then improve.' : 'Each round: 10 minutes on the behavioral prompt out loud, then about 30 minutes coding, then 5 minutes of tests and follow ups.'}</p>
      <ol className="mt-4 space-y-3">
        {mock.problems.map((p, i) => (
          <li key={p.n} className={`rounded-md border p-3 ${round === i ? 'border-violet-500/60 bg-violet-500/5' : 'border-zinc-800'}`}>
            {mock.kind === 'final' && <p className="mb-1 text-sm text-zinc-400">Round {i + 1}. Open with: <span className="text-zinc-200">{behavioral[i % behavioral.length].q}</span></p>}
            <a href={lc(p.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-zinc-100 hover:underline">{p.n}. {p.title} <ExternalLink size={13} /></a>
            <span className="ml-2 text-xs text-zinc-500">{DIFF[p.diff]} · {TOPIC_NAME[p.topic]}</span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(Object.keys(RESULT) as Result[]).map((r) => (
                <button key={r} onClick={() => setResults((x) => ({ ...x, [p.n]: r }))} className={`rounded-md border px-2 py-1 text-xs ${results[p.n] === r ? 'border-violet-500 bg-violet-500/10 text-zinc-100' : 'border-zinc-800 text-zinc-400'}`}>{RESULT[r]}</button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex gap-2">
        <Button disabled={mock.problems.some((p) => !results[p.n])} onClick={() => onLog(mock.problems.map((p) => ({ at: Date.now() + p.n, day: dayKey(), n: p.n, title: p.title, topic: p.topic, diff: p.diff, minutes: each, result: results[p.n], kind: mock.kind })))}>Finish and log</Button>
        <Button variant="ghost" onClick={onClose}>Cancel mock</Button>
      </div>
    </Card>
  );
}

function ProblemsTab({ pack, s, onLog }: { pack: PrepPack; s: PrepState; onLog: (p: PrepProblem) => void }) {
  const [topic, setTopic] = useState<PrepTopic | 'all'>('all');
  const [ev, setEv] = useState<'all' | 'company' | 'practice'>('all');
  const best = bestByProblem(s);
  const topics = [...new Set(pack.problems.map((p) => p.topic))];
  const list = pack.problems.filter((p) => (topic === 'all' || p.topic === topic) && (ev === 'all' || (ev === 'practice' ? p.evidence === 'practice' : p.evidence !== 'practice')));
  const solo = pack.problems.filter((p) => best.get(p.n)?.result === 'solo').length;
  const sel = 'rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-200';
  return (
    <div className="max-w-4xl">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className={sel} value={topic} onChange={(e) => setTopic(e.target.value as PrepTopic | 'all')}><option value="all">Every topic</option>{topics.map((t) => <option key={t} value={t}>{TOPIC_NAME[t]}</option>)}</select>
        <select className={sel} value={ev} onChange={(e) => setEv(e.target.value as typeof ev)}><option value="all">All problems</option><option value="company">{pack.id === 'core' ? 'Reported or tagged somewhere' : `${pack.name} reported or tagged`}</option><option value="practice">Pattern builders</option></select>
        <span className="tnum ml-auto text-sm text-zinc-500">{solo} of {pack.problems.length} solved on your own</span>
      </div>
      <p className="mb-2 text-sm text-zinc-500">{pack.id === 'core' ? 'Every problem here is on the list of two or more of your companies, so one solve counts for all of them.' : 'Problems marked in your shared base count from your base work. Seen in candidate reports is the strongest signal, then tagged recently, then the tag list.'}</p>
      <ul className="divide-y divide-zinc-800">{list.map((p) => <ProblemRow key={p.n} p={p} best={best.get(p.n)} onLog={onLog} tag={tagFor(pack, p.n)} />)}</ul>
      <SectionTitle><span className="mt-8 block">Beyond LeetCode</span></SectionTitle>
      <ul className="space-y-2">{pack.extraPractice.map((x) => <li key={x.title}><span className="font-medium text-zinc-100">{x.title}.</span> <span className="text-zinc-400">{x.what}</span></li>)}</ul>
    </div>
  );
}

function ProcessTab({ pack }: { pack: PrepPack }) {
  return (
    <div className={SPLIT + ' lg:grid-cols-[1.3fr_1fr]'}>
      <div className={COL + ' lg:space-y-8'}>
        <div>
          <SectionTitle>How the process runs</SectionTitle>
          <p className="mb-4 text-zinc-400">{pack.timeline}</p>
          <ol className="space-y-4">
            {pack.stages.map((st, i) => (
              <li key={st.name} className="border-l-2 border-zinc-800 pl-4">
                <p className="font-semibold text-zinc-100">{i + 1}. {st.name}</p>
                <p className="text-sm text-zinc-500">{st.length} · {st.format}</p>
                <ul className="mt-1 list-disc pl-5 text-sm text-zinc-300">{st.what.map((x) => <li key={x}>{x}</li>)}</ul>
                <ul className="mt-1 pl-1 text-sm text-zinc-400">{st.tips.map((x) => <li key={x}>→ {x}</li>)}</ul>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <SectionTitle>What they test</SectionTitle>
          <div className="space-y-4">{pack.topics.map((t) => <div key={t.title}><p className="font-medium text-zinc-200">{t.title}</p><ul className="mt-1 list-disc pl-5 text-sm text-zinc-400">{t.items.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div>
        </div>
      </div>
      <div className={COL + ' lg:space-y-8'}>
        <div>
          <SectionTitle>Behavioral, woven into every round</SectionTitle>
          {pack.values.length > 0 && <p className="mb-3 text-sm text-zinc-400">Core values: <span className="text-zinc-200">{pack.values.join(', ')}</span>. Have one story for each.</p>}
          <ul className="space-y-3">{pack.behavioral.map((b) => <li key={b.q}><p className="font-medium text-zinc-100">{b.q}</p><p className="text-sm text-zinc-400">{b.hint}</p></li>)}</ul>
          <p className="mt-3 text-sm text-zinc-500">Practice these out loud in the Story bank.</p>
        </div>
        <div>
          <SectionTitle>Questions to ask them</SectionTitle>
          <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">{pack.questionsToAsk.map((q) => <li key={q}>{q}</li>)}</ul>
        </div>
        <div>
          <SectionTitle>Where this comes from</SectionTitle>
          <ul className="space-y-1.5 text-sm">
            {pack.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer" className="text-violet-300 hover:underline">{x.label}</a> <span className="text-zinc-500">· {x.date} · {x.trust === 'official' ? 'official' : x.trust === 'candidate' ? 'candidate reports' : 'prep site summary'}</span></li>)}
          </ul>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-500">{pack.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="mt-2 text-xs text-zinc-600">Researched {pack.updated}. Loops change by team, so confirm the format with your recruiter.</p>
        </div>
      </div>
    </div>
  );
}

function VideosTab({ pack }: { pack: PrepPack }) {
  if (!pack.videos.length) return <p className="text-zinc-400">Videos for {pack.name} are coming.</p>;
  return (
    <div className="max-w-3xl">
      <p className="mb-5 text-zinc-400">The most useful videos, with what each one teaches so you can skip straight to what you need.</p>
      <ul className="space-y-6">
        {pack.videos.map((v) => (
          <li key={v.url}>
            <a href={v.url} target="_blank" rel="noreferrer" className="inline-flex items-start gap-2 font-semibold text-zinc-100 hover:underline"><Youtube size={18} className="mt-0.5 shrink-0 text-rose-500" />{v.title}</a>
            <p className="text-sm text-zinc-500">{v.channel} · {v.date} · {v.firstHand ? 'first hand experience' : 'mock or walkthrough'}</p>
            <p className="mt-1 text-zinc-300">{v.why}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-zinc-400">{v.points.map((x) => <li key={x}>{x.replace(/^(First hand|Second hand|General advice): /, '')}</li>)}</ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { TodayTab, QuizTab, TrackerTab, ProblemsTab, ProcessTab, VideosTab, ExtrasTab, CompaniesTab, CallsCard, HoursCard };

function HoursCard({ pack, s, update }: { pack: PrepPack; s: PrepState; update: Update }) {
  const h = pageHours(pack, s);
  const { level, next } = levelFor(h.done, h.goal);
  const [adding, setAdding] = useState(false);
  const [mins, setMins] = useState(60);
  const [note, setNote] = useState('');
  const b = h.base;
  const gap = b.doneBeforeToday - b.plannedSoFar;
  const core = pack.id === 'core';
  return (
    <Card className="mt-5 p-5">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <div>
          <p className="text-sm text-zinc-500">Total prep so far</p>
          <p className="tnum text-[34px] font-bold leading-none text-zinc-100">{toH(h.done)} h</p>
        </div>
        <div>
          <p className="text-sm text-zinc-500">{core ? 'Goal for a strong base' : `Goal to be ready for ${pack.name}`}</p>
          <p className="tnum text-[34px] font-bold leading-none text-zinc-400">{Math.round(h.goal / 60)} h</p>
        </div>
        <div>
          <p className="text-sm text-zinc-500">Level</p>
          <p className="text-xl font-semibold text-zinc-100">{level ? <span className="hl">{level.name}</span> : 'Just starting'}</p>
        </div>
        <div className="min-w-[200px] flex-1">
          <div className="mb-1 flex justify-between text-sm"><span className="text-zinc-400">{Math.min(100, Math.round((h.done / Math.max(1, h.goal)) * 100))}% of the goal</span><span className="tnum text-zinc-500">base plan runs to {b.goalDay}</span></div>
          <Bar value={h.done / Math.max(1, h.goal)} color="bg-emerald-500" />
        </div>
      </div>
      <p className="mt-3 text-sm text-zinc-300">
        Shared base {toH(b.done)} of {Math.round(b.goal / 60)} h. Core CS {toH(h.cs.done)} of {Math.round(h.cs.goal / 60)} h.
        {h.extras.map((e) => <span key={e.pack.id}> {e.pack.name} extras {toH(e.done)} of {toH(e.goal)} h.</span>)}
        {core && ' Other companies add their extras only when they call you.'}
      </p>
      <p className="mt-1 text-sm text-zinc-400">
        {next ? <>{toH(next.hours * 60 - h.done)} h more to reach <span className="font-medium text-zinc-200">{next.name}</span>. </> : 'You finished the whole goal. Champion. '}
        {b.plannedSoFar > 0 && (gap >= 0 ? <>The base plan is on pace{gap > 0 ? <>, {toH(gap)} h ahead</> : ''}.</> : <>The base plan had {toH(b.plannedSoFar)} h before today, so {toH(-gap)} h to catch up.</>)}
        {' '}Today: {fmtHours(b.today + h.cs.today)}.
      </p>
      <p className="mt-1 text-xs text-zinc-500">Counts the base blocks you tick, Core CS work, the company extras you finish and any time you add here. Each hour counts once, whichever page you are on.{' '}
        {!adding && <button onClick={() => setAdding(true)} className="text-violet-300 hover:underline">Add study time</button>}
      </p>
      {adding && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <input type="number" min={5} max={720} step={5} value={mins} onChange={(e) => setMins(Number(e.target.value) || 0)} className="tnum w-20 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-zinc-100" />
          <span className="text-zinc-400">minutes on</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="what you studied" className="min-w-0 flex-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-zinc-100" />
          <Button disabled={mins <= 0} onClick={() => { update((x) => ({ ...x, extra: [...(x.extra ?? []), { at: Date.now(), day: dayKey(), minutes: mins, note: note.trim() }] })); setAdding(false); setNote(''); }}>Add</Button>
          <Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
        </div>
      )}
    </Card>
  );
}
