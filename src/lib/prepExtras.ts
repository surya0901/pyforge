/**
 * What a company needs on top of the shared base. Each item has a time cost, so a company's
 * extras add a small, honest number of hours to the base instead of a whole second plan.
 */
import { TOPIC_NAME, type PrepPack, type PrepProblem, type PrepTopic } from '../data/prep/types';
import { CORE, extraProblems, extraQuiz } from '../data/prep/core';
import { PACKS } from '../data/prep';
import { baseHours, bestByProblem, isActive, type PrepState } from './prepTracker';
import { csMinutes } from './corecs';

export interface ExtraItem {
  id: string;
  title: string;
  what: string;
  minutes: number;
  /** Ticks itself from your logs. Otherwise you tick it by hand. */
  auto: boolean;
  /** Share done, 0 to 1. Problem items count partly as you solve them. */
  share: number;
  problems?: PrepProblem[];
}

const PROBLEM_MIN = { E: 20, M: 35, H: 50 } as const;

export function extrasFor(pack: PrepPack, s: PrepState): ExtraItem[] {
  const ticked = new Set(s.company[pack.id]?.done ?? []);
  const hand = (id: string, title: string, what: string, minutes: number): ExtraItem => ({ id, title, what, minutes, auto: false, share: ticked.has(id) ? 1 : 0 });
  const items: ExtraItem[] = [];

  items.push(hand('process', `Learn how the ${pack.name} process runs`, `${pack.stages.length} stages on The process tab. Note the format and length of each round, then check the open questions with your recruiter.`, 30));
  if (pack.videos.length) items.push(hand('videos', `Watch the ${pack.videos.length} ${pack.name} videos`, 'Skim the notes first, then watch the parts about the rounds you have next.', Math.min(180, pack.videos.length * 20)));
  if (pack.values.length) items.push(hand('values', `Map a story to each ${pack.name} value`, `${pack.values.join(', ')}. Reuse your base stories and change the angle.`, Math.min(240, Math.max(60, pack.values.length * 20))));
  if (pack.behavioral.length) items.push(hand('behavioral', `Say the ${pack.behavioral.length} ${pack.name} behavioral answers out loud`, 'About 2 minutes each. The hints are on The process tab.', pack.behavioral.length * 10));

  // Problems only this company lists, grouped by pattern. They count partly as you solve them.
  const best = bestByProblem(s);
  const groups = new Map<PrepTopic, PrepProblem[]>();
  for (const p of extraProblems(pack)) groups.set(p.topic, [...(groups.get(p.topic) ?? []), p]);
  for (const [topic, ps] of groups) {
    const got = ps.filter((p) => { const r = best.get(p.n)?.result; return r === 'solo' || r === 'hint'; }).length;
    items.push({
      id: `p-${topic}`, title: `${TOPIC_NAME[topic]}: ${ps.length} ${ps.length === 1 ? 'problem' : 'problems'} only ${pack.name} lists`,
      what: `${got} of ${ps.length} done. Log them like any other problem.`, minutes: ps.reduce((a, p) => a + PROBLEM_MIN[p.diff], 0),
      auto: true, share: ps.length ? got / ps.length : 1, problems: ps,
    });
  }

  const nq = extraQuiz(pack).length;
  if (nq) {
    const best = s.quizzes.filter((q) => q.pack === pack.id).reduce((a, q) => Math.max(a, q.correct / q.total), 0);
    items.push({ id: 'quiz', title: `Score ${pack.targets.quiz}% on the ${pack.name} quiz`, what: `${nq} questions on the process, values and anything ${pack.name} tests beyond the base.`, minutes: 60, auto: true, share: Math.min(1, best / (pack.targets.quiz / 100)) });
  }
  const mocked = (k: 'oa' | 'final') => s.mocks.some((m) => m.company === pack.id && m.kind === k);
  items.push({ id: 'mock-oa', title: `Run a ${pack.name} mock OA`, what: 'From this page, so it picks problems from their list. 75 minutes plus a review.', minutes: 105, auto: true, share: mocked('oa') ? 1 : 0 });
  items.push({ id: 'mock-final', title: `Run a ${pack.name} mock final round`, what: 'Three rounds of 45 minutes, each opening with one of their behavioral questions.', minutes: 165, auto: true, share: mocked('final') ? 1 : 0 });
  if (pack.questionsToAsk.length) items.push(hand('ask', 'Pick three questions to ask them', 'From the list on The process tab, in your own words.', 15));
  return items;
}

export function extrasMinutes(pack: PrepPack, s: PrepState) {
  const items = extrasFor(pack, s);
  return { goal: items.reduce((a, x) => a + x.minutes, 0), done: Math.round(items.reduce((a, x) => a + x.minutes * x.share, 0)) };
}

/** Hours for a page. The base counts once. A company page adds that company's extras. The base page adds every company that called you. */
export function pageHours(pack: PrepPack, s: PrepState) {
  const base = baseHours(CORE, s);
  // Core CS is part of the base: it counts once, on every page.
  const cs = csMinutes();
  if (pack.id !== 'core') {
    const ex = extrasMinutes(pack, s);
    return { base, cs, extras: [{ pack, ...ex }], goal: base.goal + cs.goal + ex.goal, done: base.done + cs.done + ex.done };
  }
  const extras = PACKS.map((p) => ({ pack: p, ...extrasMinutes(p, s) }));
  const active = extras.filter((e) => isActive(s, e.pack.id));
  return { base, cs, extras: active, goal: base.goal + cs.goal + active.reduce((a, e) => a + e.goal, 0), done: base.done + cs.done + extras.reduce((a, e) => a + e.done, 0) };
}
