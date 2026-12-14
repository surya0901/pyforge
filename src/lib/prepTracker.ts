/**
 * Prep progress, shared by the base and every company page: problems logged, quizzes taken,
 * mocks run, the day's ticks and each company's extras. One record, so a problem solved once
 * counts everywhere and hours count once. Kept in localStorage, and on the claude.ai copy also
 * in the account database so it follows you across devices.
 */
import type { PrepPack, PrepProblem, PrepTopic, QuizQ, RoadWeek, Phase, Block } from '../data/prep/types';
import { PACKS } from '../data/prep';
import { getDB } from './cloud';

export type Result = 'solo' | 'hint' | 'miss';
export interface Attempt { at: number; day: string; n?: number; title: string; topic: PrepTopic; diff: 'E' | 'M' | 'H'; minutes: number; result: Result; kind: 'practice' | 'oa' | 'final' }
/** pack is the page a quiz was taken on: 'core' for the base, or a company id. */
export interface QuizRun { at: number; day: string; kind: 'daily' | 'weekly'; total: number; correct: number; byTopic: Partial<Record<PrepTopic, [number, number]>>; wrong: string[]; pack?: string }
export interface MockRun { at: number; day: string; kind: 'oa' | 'final'; problems: number[]; solved: number; minutes: number; company?: string }
export interface ExtraTime { at: number; day: string; minutes: number; note: string }
/** done: ids of company extras ticked by hand. active: they called you, so their extras join your goal. */
export interface CompanyProgress { done: string[]; active?: boolean }
export interface PrepState { attempts: Attempt[]; quizzes: QuizRun[]; mocks: MockRun[]; ticks: Record<string, string[]>; extra: ExtraTime[]; company: Record<string, CompanyProgress>; migrated: string[]; savedAt: number }

export const emptyState = (): PrepState => ({ attempts: [], quizzes: [], mocks: [], ticks: {}, extra: [], company: {}, migrated: [], savedAt: 0 });
const SHARED = 'shared';
const key = (id: string) => `pyforge.prep.${id}`;
const docPath = (id: string) => `pyforge/prep/${id}`;
const parse = (raw: string): PrepState => ({ ...emptyState(), ...JSON.parse(raw) });

/** Citadel already called, so it starts switched on. */
export const isActive = (s: PrepState, id: string) => s.company[id]?.active ?? id === 'citadel';

/**
 * Before the shared base, each company page kept its own record. Fold one in once: logs move
 * over as they are, and blocks ticked on that page become study time so no hours are lost.
 */
function foldIn(s: PrepState, id: string, old: PrepState): PrepState {
  if (s.migrated.includes(id)) return s;
  const pack = PACKS.find((p) => p.id === id);
  const uniq = <T extends { at: number }>(a: T[], b: T[]) => { const seen = new Set(a.map((x) => x.at)); return [...a, ...b.filter((x) => !seen.has(x.at))]; };
  const tickTime: ExtraTime[] = [];
  if (pack) Object.keys(old.ticks).forEach((day) => {
    const m = doneMinutesOn(pack, { ...old, extra: [] }, day);
    if (m > 0) tickTime.push({ at: new Date(`${day}T12:00`).getTime() + PACKS.indexOf(pack), day, minutes: m, note: `Ticked on the ${pack.name} page` });
  });
  return {
    ...s,
    attempts: uniq(s.attempts, old.attempts),
    quizzes: uniq(s.quizzes, old.quizzes.map((q) => ({ ...q, pack: q.pack ?? id }))),
    mocks: uniq(s.mocks, old.mocks.map((m) => ({ ...m, company: m.company ?? id }))),
    extra: uniq(s.extra, [...(old.extra ?? []), ...tickTime]),
    migrated: [...s.migrated, id],
  };
}

export function loadState(): PrepState {
  let s = emptyState();
  try { const raw = localStorage.getItem(key(SHARED)); if (raw) s = parse(raw); } catch { /* fall through */ }
  let changed = false;
  for (const p of PACKS) {
    if (s.migrated.includes(p.id)) continue;
    try {
      const raw = localStorage.getItem(key(p.id));
      if (raw) { s = foldIn(s, p.id, parse(raw)); changed = true; }
    } catch { /* skip a broken record */ }
  }
  if (changed) { s = { ...s, savedAt: Date.now() }; saveState(s); }
  return s;
}

export function saveState(s: PrepState) {
  try { localStorage.setItem(key(SHARED), JSON.stringify(s)); } catch { /* storage full or blocked */ }
  pushCloud(SHARED, s);
}

/** The account copy if it is newer, with any old per company records from other devices folded in. */
export async function pullCloud(local: PrepState): Promise<PrepState | null> {
  const db = await getDB();
  if (!db) return null;
  try {
    let s = local, changed = false;
    const snap = await db.doc(docPath(SHARED)).get();
    if (snap.exists) {
      const d = snap.data() as { json?: string; savedAt?: number } | undefined;
      if (d?.json && (d.savedAt ?? 0) > local.savedAt) { s = { ...parse(d.json), savedAt: d.savedAt ?? 0 }; changed = true; }
    }
    for (const p of PACKS) {
      if (s.migrated.includes(p.id)) continue;
      const o = await db.doc(docPath(p.id)).get();
      const d = o.exists ? (o.data() as { json?: string } | undefined) : undefined;
      if (d?.json) { s = foldIn(s, p.id, parse(d.json)); changed = true; }
    }
    if (!changed) return null;
    if (s !== local) { s = { ...s, savedAt: Math.max(Date.now(), s.savedAt) }; saveState(s); }
    return s;
  } catch { return null; }
}

const timers: Record<string, ReturnType<typeof setTimeout>> = {};
function pushCloud(id: string, s: PrepState) {
  clearTimeout(timers[id]);
  timers[id] = setTimeout(async () => {
    const db = await getDB();
    if (!db) return;
    try { await db.doc(docPath(id)).set({ json: JSON.stringify(s), savedAt: s.savedAt }); } catch { /* offline: local copy holds it */ }
  }, 2000);
}

/** Local calendar day, YYYY-MM-DD. */
export const dayKey = (d = new Date()) => d.toLocaleDateString('en-CA');
const addDays = (day: string, n: number) => { const d = new Date(`${day}T12:00`); d.setDate(d.getDate() + n); return dayKey(d); };

export function phaseFor(pack: PrepPack, day = dayKey()): Phase {
  return pack.phases.find((p) => day >= p.from && day <= p.to) ?? (day < pack.phases[0].from ? pack.phases[0] : pack.phases[pack.phases.length - 1]);
}
export function weekFor(pack: PrepPack, day = dayKey()): RoadWeek {
  return pack.roadmap.find((w) => day >= w.from && day <= w.to) ?? (day < pack.roadmap[0].from ? pack.roadmap[0] : pack.roadmap[pack.roadmap.length - 1]);
}
export function blocksFor(phase: Phase, day = dayKey()): Block[] {
  const wd = new Date(`${day}T12:00`).getDay();
  return wd === 6 ? phase.saturday : wd === 0 ? phase.sunday : phase.weekday;
}
export const studyMinutes = (bs: Block[]) => bs.filter((b) => !b.rest).reduce((a, b) => a + b.minutes, 0);
export const fmtHours = (m: number) => { const h = Math.floor(m / 60), r = m % 60; return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`; };

/** Seeded shuffle so a day's quiz stays the same when you come back to it. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1_000_000) / 1_000_000; };
}
function shuffle<T>(xs: T[], r: () => number) { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Daily quiz: this week's topics, then your weakest topics and the questions you missed, then a mix. */
export function dailyQuiz(pack: PrepPack, s: PrepState, day = dayKey(), size = 10): QuizQ[] {
  const r = rng(`${pack.id}-${day}`);
  const week = weekFor(pack, day);
  const missed = new Set(s.quizzes.slice(-10).flatMap((q) => q.wrong));
  const weak = weakTopics(pack, s).slice(0, 3).map((w) => w.topic);
  const picked: QuizQ[] = [];
  const take = (pool: QuizQ[], n: number) => { for (const q of shuffle(pool, r)) { if (n <= 0) break; if (!picked.includes(q)) { picked.push(q); n--; } } };
  take(pack.quiz.filter((q) => missed.has(q.id)), 2);
  take(pack.quiz.filter((q) => week.topics.includes(q.topic)), 3);
  take(pack.quiz.filter((q) => weak.includes(q.topic)), 2);
  take(pack.quiz, size - picked.length);
  return shuffle(picked, r);
}
export function weeklyQuiz(pack: PrepPack, day = dayKey()): QuizQ[] {
  const d = new Date(`${day}T12:00`);
  const monday = addDays(day, -((d.getDay() + 6) % 7));
  return shuffle(pack.quiz, rng(`${pack.id}-week-${monday}`)).slice(0, 20);
}

export interface TopicStat { topic: PrepTopic; quiz: [number, number]; probs: [number, number]; score: number | null }
/** Per topic: quiz accuracy and solo solve rate, blended. Lowest first among topics with data. */
export function topicStats(pack: PrepPack, s: PrepState): TopicStat[] {
  const topics = new Set<PrepTopic>([...pack.quiz.map((q) => q.topic), ...pack.problems.map((p) => p.topic)]);
  return [...topics].map((topic) => {
    const quiz: [number, number] = [0, 0];
    for (const run of s.quizzes) { const t = run.byTopic[topic]; if (t) { quiz[0] += t[0]; quiz[1] += t[1]; } }
    const probs: [number, number] = [0, 0];
    for (const a of s.attempts) if (a.topic === topic) { probs[1]++; if (a.result === 'solo') probs[0]++; }
    const parts: number[] = [];
    if (quiz[1] >= 2) parts.push(quiz[0] / quiz[1]);
    if (probs[1] >= 1) parts.push(probs[0] / probs[1]);
    return { topic, quiz, probs, score: parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null };
  });
}
export function weakTopics(pack: PrepPack, s: PrepState) {
  return topicStats(pack, s).filter((t) => t.score !== null && t.score < 0.75).sort((a, b) => (a.score! - b.score!));
}

export interface WindowStats { attempts: number; solo: number; soloRate: number | null; medMin: number | null; hardMin: number | null; quizPct: number | null; studyDays: number }
export function windowStats(s: PrepState, fromDay: string, toDay: string): WindowStats {
  const as = s.attempts.filter((a) => a.day >= fromDay && a.day <= toDay);
  const qs = s.quizzes.filter((q) => q.day >= fromDay && q.day <= toDay);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const solo = as.filter((a) => a.result === 'solo').length;
  const qT = qs.reduce((a, q) => a + q.total, 0), qC = qs.reduce((a, q) => a + q.correct, 0);
  const days = new Set([...as.map((a) => a.day), ...qs.map((q) => q.day), ...Object.entries(s.ticks).filter(([d, t]) => d >= fromDay && d <= toDay && t.length).map(([d]) => d)]);
  return {
    attempts: as.length, solo, soloRate: as.length ? Math.round((solo / as.length) * 100) : null,
    medMin: avg(as.filter((a) => a.diff === 'M' && a.result !== 'miss').map((a) => a.minutes)),
    hardMin: avg(as.filter((a) => a.diff === 'H' && a.result !== 'miss').map((a) => a.minutes)),
    quizPct: qT ? Math.round((qC / qT) * 100) : null, studyDays: days.size,
  };
}
export const lastWeek = (s: PrepState, day = dayKey()) => windowStats(s, addDays(day, -6), day);
export const weekBefore = (s: PrepState, day = dayKey()) => windowStats(s, addDays(day, -13), addDays(day, -7));

/** Consecutive days with any practice, ending today or yesterday. */
export function streakDays(s: PrepState, day = dayKey()) {
  const active = new Set([...s.attempts.map((a) => a.day), ...s.quizzes.map((q) => q.day), ...Object.entries(s.ticks).filter(([, t]) => t.length).map(([d]) => d)]);
  let d = active.has(day) ? day : addDays(day, -1), n = 0;
  while (active.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

/** Best result so far per LeetCode number. */
export function bestByProblem(s: PrepState) {
  const rank: Record<Result, number> = { solo: 3, hint: 2, miss: 1 };
  const out = new Map<number, Attempt>();
  for (const a of s.attempts) if (a.n) { const b = out.get(a.n); if (!b || rank[a.result] > rank[b.result] || (a.result === b.result && a.minutes < b.minutes)) out.set(a.n, a); }
  return out;
}

/** Problems for a timed mock: unsolved ones first, from the evidence you trust most. */
export function pickMock(pack: PrepPack, s: PrepState, kind: 'oa' | 'final'): PrepProblem[] {
  const best = bestByProblem(s);
  const r = rng(`${pack.id}-${kind}-${Date.now()}`);
  const fresh = (p: PrepProblem) => best.get(p.n)?.result !== 'solo';
  const reported = pack.problems.filter((p) => p.evidence !== 'practice');
  // Prefer problems from real reports, but fall back to the whole list so every mock gets its full set.
  const from = (f: (p: PrepProblem) => boolean) => {
    const a = reported.filter(f);
    return a.length ? a : pack.problems.filter(f);
  };
  const oaTopics: PrepTopic[] = ['hashing', 'window', 'binary-search', 'intervals', 'dp', 'graphs', 'heaps'];
  const pick = (xs: PrepProblem[], n: number, taken: PrepProblem[]) => {
    const ordered = [...shuffle(xs.filter(fresh), r), ...shuffle(xs.filter((p) => !fresh(p)), r)];
    return ordered.filter((p) => !taken.includes(p)).slice(0, n);
  };
  if (kind === 'oa') {
    const m = pick(from((p) => p.diff === 'M' && oaTopics.includes(p.topic)), 1, []);
    const h = pick(from((p) => p.diff === 'H' && oaTopics.includes(p.topic)), 1, m);
    return [...m, ...h];
  }
  const d = pick(from((p) => p.topic === 'design'), 1, []);
  const g = pick(from((p) => p.topic === 'graphs' || p.topic === 'heaps'), 1, d);
  const x = pick(from((p) => p.topic !== 'design'), 1, [...d, ...g]);
  return [...d, ...g, ...x];
}

/** One short, honest line about how the last week went. */
export function encouragement(now: WindowStats, before: WindowStats, targets: PrepPack['targets']) {
  if (!now.attempts && now.quizPct === null) return 'Fresh start. Take today\'s quiz and log your first problem, and this page starts tracking you.';
  const wins: string[] = [];
  if (now.soloRate !== null && before.soloRate !== null && now.soloRate > before.soloRate) wins.push(`your solo solve rate went from ${before.soloRate}% to ${now.soloRate}%`);
  if (now.medMin !== null && before.medMin !== null && now.medMin < before.medMin) wins.push(`mediums got ${before.medMin - now.medMin} minutes faster`);
  if (now.quizPct !== null && before.quizPct !== null && now.quizPct > before.quizPct) wins.push(`quiz scores rose to ${now.quizPct}%`);
  if (wins.length) return `This week ${wins.join(', ')}. That is real progress. Keep the same rhythm.`;
  if (now.medMin !== null && now.medMin <= targets.medium) return `Mediums are at ${now.medMin} minutes, inside the ${targets.medium} minute target. Push on hards next.`;
  return `You put in ${now.studyDays} study ${now.studyDays === 1 ? 'day' : 'days'} this week. Progress shows up after a couple of weeks of steady reps, so keep logging honestly.`;
}

/** Minutes of study blocks ticked on one day, plus any extra time logged that day. */
export function doneMinutesOn(pack: PrepPack, s: PrepState, day: string) {
  const bs = blocksFor(phaseFor(pack, day), day);
  const ticked = (s.ticks[day] ?? []).reduce((a, k) => { const b = bs[Number(k)]; return b && !b.rest ? a + b.minutes : a; }, 0);
  return ticked + (s.extra ?? []).filter((e) => e.day === day).reduce((a, e) => a + e.minutes, 0);
}

/** Planned study minutes from day a to day b, both included. */
export function plannedMinutes(pack: PrepPack, from: string, to: string) {
  let m = 0;
  for (let d = from; d <= to; d = addDays(d, 1)) m += studyMinutes(blocksFor(phaseFor(pack, d), d));
  return m;
}

/** Levels as a share of the whole plan, so they fit every company's plan size. */
export const MILESTONES = [
  { share: 0.03, name: 'Warmed up' },
  { share: 0.1, name: 'Grinder' },
  { share: 0.25, name: 'Sharp' },
  { share: 0.45, name: 'Pro' },
  { share: 0.7, name: 'Interview ready' },
  { share: 1, name: 'Champion' },
];

export interface Level { hours: number; name: string }
/** Where done minutes sit against a goal, as named levels. */
export function levelFor(doneMin: number, goalMin: number): { level: Level | null; next: Level | null } {
  const steps = MILESTONES.map((m) => ({ name: m.name, hours: Math.max(1, Math.round((goalMin / 60) * m.share)) }));
  const h = doneMin / 60;
  return { level: [...steps].reverse().find((m) => h >= m.hours) ?? null, next: steps.find((m) => h < m.hours) ?? null };
}

export interface BaseHours { doneBeforeToday: number; done: number; today: number; plannedSoFar: number; goal: number; goalDay: string; start: string }

/** Base time so far against the whole base plan: ticked base blocks plus study time you added. */
export function baseHours(core: PrepPack, s: PrepState, day = dayKey()): BaseHours {
  const start = core.phases[0].from, goalDay = core.phases[core.phases.length - 1].to;
  const days = new Set([...Object.keys(s.ticks), ...(s.extra ?? []).map((e) => e.day)]);
  let done = 0;
  for (const d of days) done += doneMinutesOn(core, s, d);
  const goal = plannedMinutes(core, start, goalDay);
  // Through yesterday, so today never counts against you before it is over.
  const y = addDays(day, -1);
  const plannedSoFar = y < start ? 0 : plannedMinutes(core, start, y < goalDay ? y : goalDay);
  const today = doneMinutesOn(core, s, day);
  return { doneBeforeToday: done - today, done, today, plannedSoFar, goal, goalDay, start };
}
