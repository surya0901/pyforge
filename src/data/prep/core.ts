/**
 * The shared base: everything two or more companies on the list ask for, done once.
 * Built from the company packs, so it stays in step when a pack changes.
 * Company pages then show only what is left for that company on top of this.
 */
import { PACKS } from './index';
import type { Block, Evidence, Phase, PrepPack, PrepProblem, PrepTopic, QuizQ, RoadWeek } from './types';
import { TOPIC_NAME } from './types';

/** Topics that every company tests. Systems depth, probability, behavioral and process are company extras. */
export const CORE_TOPICS: PrepTopic[] = ['hashing', 'window', 'binary-search', 'stack', 'intervals', 'trees', 'heaps', 'graphs', 'backtracking', 'tries', 'dp', 'design', 'complexity', 'python'];
const CORE_TOPIC_SET = new Set(CORE_TOPICS);
export const isCoreTopic = (t: PrepTopic) => CORE_TOPIC_SET.has(t);

/** Which companies list each LeetCode problem. */
export const ASKED_BY = new Map<number, string[]>();
for (const p of PACKS) for (const q of p.problems) { const a = ASKED_BY.get(q.n) ?? []; if (!a.includes(p.id)) a.push(p.id); ASKED_BY.set(q.n, a); }
export const PACK_NAME: Record<string, string> = Object.fromEntries(PACKS.map((p) => [p.id, p.name]));

const EV_RANK: Record<Evidence, number> = { report: 3, recent: 2, tag: 1, practice: 0 };
const DIFF_RANK = { E: 0, M: 1, H: 2 } as const;

function buildProblems(): PrepProblem[] {
  const seen = new Map<number, PrepProblem>();
  for (const pack of PACKS) for (const q of pack.problems) {
    if ((ASKED_BY.get(q.n)?.length ?? 0) < 2 || !isCoreTopic(q.topic)) continue;
    const had = seen.get(q.n);
    if (!had) seen.set(q.n, { ...q });
    else if (EV_RANK[q.evidence] > EV_RANK[had.evidence]) seen.set(q.n, { ...q, note: q.note ?? had.note });
  }
  return [...seen.values()].sort((a, b) => (ASKED_BY.get(b.n)!.length - ASKED_BY.get(a.n)!.length) || a.n - b.n);
}
export const CORE_PROBLEMS = buildProblems();
export const CORE_SET = new Set(CORE_PROBLEMS.map((p) => p.n));
/** Problems on a company's list that the base does not cover. */
export const extraProblems = (pack: PrepPack) => pack.problems.filter((p) => !CORE_SET.has(p.n));

function buildQuiz(): QuizQ[] {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const seen = new Set<string>();
  const out: QuizQ[] = [];
  for (const pack of PACKS) for (const q of pack.quiz) {
    if (!isCoreTopic(q.topic)) continue;
    const k = norm(q.q);
    if (seen.has(k)) continue;
    seen.add(k); out.push(q);
  }
  return out;
}
export const CORE_QUIZ = buildQuiz();
/** A company's own quiz: its process, values and systems questions. */
export const extraQuiz = (pack: PrepPack) => pack.quiz.filter((q) => !isCoreTopic(q.topic));

const b = (name: string, minutes: number, what: string, rest = false): Block => ({ name, minutes, what, ...(rest ? { rest } : {}) });

const PHASES: Phase[] = [
  {
    id: 'sprint', name: 'Home sprint', from: '2026-12-14', to: '2026-12-30',
    note: 'About 5 focused hours on weekdays and less on weekends. This push builds the base for every company at once.',
    weekday: [
      b('Warm up quiz', 20, "Today's 10 question base quiz. It leans on your weak topics and the ones you missed."),
      b('Pattern lesson', 45, "This week's pattern. Read how it works, then solve the first problem on the list slowly and say each step out loud."),
      b('Timed set one', 90, "Two problems from this week's list, 35 minutes each, no hints for the first 20. Log every attempt, misses too."),
      b('Break', 20, 'Away from the screen.', true),
      b('Lunch', 45, 'Real food, no phone.', true),
      b('Timed set two', 75, 'Two more from the list. Write your own tests before you run the code.'),
      b('Walk', 20, 'Outside if you can.', true),
      b('Review', 30, 'Redo one miss from this week without looking. Write one line on what tripped you up.'),
      b('Design or fundamentals', 40, 'One Core CS lesson and its interview questions out loud (OOP first), or one design a data structure problem. These come up at almost every company on your list.'),
      b('Story out loud', 20, 'One behavioral story out loud, about 2 minutes. The same story bank works for every company.'),
    ],
    saturday: [
      b('Mock OA', 75, 'Start the base mock OA on this page. Two problems in 75 minutes.'),
      b('Break', 15, 'Stand up and stretch.', true),
      b('Mock review', 45, 'Go through both mock problems and redo the one you missed.'),
      b('Lunch', 45, 'Real food, no phone.', true),
      b('Problem set', 150, 'Four problems from the week list, timed.'),
      b('Walk', 20, 'Outside if you can.', true),
      b('Design', 45, 'One design problem from the list. Explain it out loud as if to an interviewer.'),
      b('Stories', 30, 'Two stories out loud.'),
    ],
    sunday: [
      b('Weekly check', 30, 'The 20 question weekly check. Compare it with last week.'),
      b('Redo misses', 60, 'Redo every miss from this week.'),
      b('Plan the week', 15, "Look at next week's list and pick the first problem."),
      b('Light practice', 45, 'One easy or medium you have not seen, just for fun.'),
    ],
  },
  {
    id: 'india', name: 'India trip', from: '2026-12-31', to: '2027-02-05',
    note: 'Travel weeks with family. A little every day keeps the base warm. Never miss two days in a row.',
    weekday: [
      b('Quiz', 15, "Today's base quiz. Works on a phone."),
      b('One problem', 40, 'One problem from the week list, timed.'),
      b('Review', 20, 'Read the editorial and write the pattern in one line.'),
    ],
    saturday: [
      b('Mock OA', 75, 'Base mock OA, two problems in 75 minutes.'),
      b('Mock review', 45, 'Redo the one you missed.'),
    ],
    sunday: [
      b('Weekly check', 30, 'The 20 question weekly check.'),
      b('Plan the week', 15, "Pick next week's first problem."),
    ],
  },
  {
    id: 'final', name: 'Steady build', from: '2027-02-06', to: '2027-04-30',
    note: 'Sustainable pace. Two hours on weekdays and a mock every Saturday. When a company calls, add its extras on top.',
    weekday: [
      b('Quiz', 15, "Today's base quiz."),
      b('Timed problems', 70, 'Two problems from the week list.'),
      b('Review', 20, 'Redo or read the editorial for anything you missed.'),
      b('Design or story', 15, 'Alternate days: one design problem, or one behavioral story out loud.'),
    ],
    saturday: [
      b('Mock', 75, 'Mock OA most weeks. Once a month, the 3 round final instead.'),
      b('Break', 15, 'Away from the screen.', true),
      b('Mock review', 45, 'Redo what you missed.'),
      b('Problems', 60, 'Two problems, one of them hard.'),
    ],
    sunday: [
      b('Weekly check', 30, 'The 20 question weekly check.'),
      b('Redo misses', 30, "Redo this week's misses."),
    ],
  },
];

const dk = (d: Date) => d.toLocaleDateString('en-CA');
const plus = (day: string, n: number) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return dk(d); };
const phaseOn = (day: string) => PHASES.find((p) => day >= p.from && day <= p.to) ?? PHASES[PHASES.length - 1];
const studyOn = (day: string) => {
  const p = phaseOn(day), wd = new Date(`${day}T12:00`).getDay();
  const bs = wd === 6 ? p.saturday : wd === 0 ? p.sunday : p.weekday;
  return bs.filter((x) => !x.rest).reduce((a, x) => a + x.minutes, 0);
};

/** Spread the base problems over the weeks by how much study time each week has, easiest patterns first. */
function buildRoadmap(): RoadWeek[] {
  const start = PHASES[0].from, end = PHASES[PHASES.length - 1].to;
  const byTopic = (t: PrepTopic) => CORE_PROBLEMS.filter((p) => p.topic === t).sort((a, c) => (DIFF_RANK[a.diff] - DIFF_RANK[c.diff]) || (ASKED_BY.get(c.n)!.length - ASKED_BY.get(a.n)!.length));
  // Two passes so the sprint covers every pattern before any interview: first what four or more companies ask, then the rest.
  const wide = (p: PrepProblem) => ASKED_BY.get(p.n)!.length >= 4;
  const order = (keep: (p: PrepProblem) => boolean, ts: PrepTopic[]) => ts.flatMap((t) => byTopic(t).filter(keep));
  const rest = CORE_TOPICS.filter((t) => t !== 'design');
  const main = [...order(wide, rest), ...order((p) => !wide(p), rest)];
  const design = [...byTopic('design').filter(wide), ...byTopic('design').filter((p) => !wide(p))];
  const weeks: RoadWeek[] = [];
  const done: number[][] = [];
  let i = 0;
  for (let from = start; from <= end; from = plus(from, 7)) {
    const to = plus(from, 6) < end ? plus(from, 6) : end;
    let mins = 0;
    for (let d = from; d <= to; d = plus(d, 1)) mins += studyOn(d);
    const quota = Math.max(4, Math.round((mins / 60) * 0.6));
    const nd = Math.min(design.length, Math.max(1, Math.round(quota * 0.15)));
    const fresh = design.splice(0, nd);
    fresh.push(...main.splice(0, quota - fresh.length));
    fresh.push(...design.splice(0, quota - fresh.length));
    const phase = phaseOn(from);
    let probs = fresh.map((p) => p.n);
    let review = false;
    if (probs.length < quota) {
      // Base finished: bring back mediums and hards from about a month ago so they stay fresh.
      review = true;
      const back = done.slice(Math.max(0, done.length - 5), Math.max(1, done.length - 3)).flat()
        .filter((n) => CORE_PROBLEMS.find((p) => p.n === n)!.diff !== 'E');
      for (const n of back) if (probs.length < quota && !probs.includes(n)) probs.push(n);
    }
    done.push(fresh.map((p) => p.n));
    const counts = new Map<PrepTopic, number>();
    for (const p of fresh) counts.set(p.topic, (counts.get(p.topic) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, c) => c[1] - a[1]).map(([t]) => t);
    const name = review ? `Week ${++i}: review and mocks` : `Week ${++i}: ${top.slice(0, 2).map((t) => TOPIC_NAME[t]).join(', ')}`;
    const topics = review ? [...new Set(probs.map((n) => CORE_PROBLEMS.find((p) => p.n === n)!.topic))] : top;
    weeks.push({
      name, from, to, topics,
      theme: review
        ? 'The base list is done. This week brings back mediums and hards from about a month ago, plus a mock every Saturday.'
        : phase.id === 'india'
          ? `A lighter week on the road. ${probs.length} problems, one a day, so the patterns stay warm.`
          : `New patterns this week: ${top.slice(0, 3).map((t) => TOPIC_NAME[t].toLowerCase()).join(', ')}. Every problem here is asked by two or more of your companies.`,
      problems: probs,
      extra: review
        ? ['Run the 3 round mock final once this week', 'Do the extras for any company that has called you']
        : phase.id === 'sprint'
          ? ['One design problem each weekday', 'Two behavioral stories out loud on Saturday', 'Mock OA on Saturday']
          : phase.id === 'india'
            ? ['The quiz every day, even on travel days', 'Mock OA on Saturday if you have two quiet hours']
            : ['Mock every Saturday', 'Design problem or story on alternate weekdays'],
      goal: `Solve ${Math.ceil(probs.length * 0.7)} of these ${probs.length} on your own. Mediums in 25 minutes or less. Quiz at 80% or more.`,
    });
  }
  return weeks;
}

export const CORE: PrepPack = {
  id: 'core',
  name: 'Shared base',
  role: `One base for all ${PACKS.length} companies on your list`,
  updated: '2026-12-14',
  intro: `Everything two or more of your companies ask, done once. A problem you solve here counts on every company page that lists it, and the hours count once. When a company calls you, open its page and do its extras on top.`,
  stages: [], timeline: '', topics: [], values: [], questionsToAsk: [],
  behavioral: [
    { q: 'Tell me about yourself.', hint: 'Ninety seconds: where you study, the one project you are proudest of, what you want to build next.' },
    { q: 'Walk me through your most technical project.', hint: 'GeoZane or Heimdall. Your role, the hardest decision, the alternatives you rejected, the result in a number.' },
    { q: 'Tell me about a time you disagreed with a teammate.', hint: 'What each side wanted, how you settled it with data, what you would do the same next time.' },
    { q: 'Tell me about a time you failed or missed a deadline.', hint: 'Own it in one sentence, then what you changed after.' },
    { q: 'Tell me about a time you learned something fast.', hint: 'A new stack or domain, how you got up to speed, what you shipped with it.' },
    { q: 'Why this company?', hint: 'One thing they build, one thing you built that connects to it. Each company page has the specifics.' },
  ],
  problems: CORE_PROBLEMS,
  phases: PHASES,
  roadmap: buildRoadmap(),
  targets: { medium: 25, hard: 40, quiz: 80, soloRate: 70 },
  quiz: CORE_QUIZ,
  extraPractice: [
    { title: 'Write tests first', what: 'Before you run any solution, write two edge case tests by hand. Every company on your list grades this.' },
    { title: 'Talk while you code', what: 'Say the plan before you type, and narrate tradeoffs. Record yourself once a week and listen back.' },
  ],
  videos: [], sources: [], caveats: [],
};
