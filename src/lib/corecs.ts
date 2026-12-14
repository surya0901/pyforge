/**
 * Progress on the Core CS tracks: lessons read, interview questions rated, quiz runs, drills
 * passed and designs reviewed. Kept in localStorage, and on the claude.ai copy also in the account
 * database so it follows you across devices. Counts once toward the shared base hours.
 */
import { TRACKS, type Track, type TrackId } from '../data/corecs';
import { getDB } from './cloud';

export type Rating = 'got' | 'shaky' | 'miss';
export interface QARate { r: Rating; at: number; n: number }
export interface QuizRun { track: TrackId; at: number; total: number; correct: number; wrong: string[] }
export interface DrillState { passed?: boolean; at?: number; code?: string; tries?: number; peeked?: boolean }
export interface DesignState { reviewed?: boolean; at?: number; notes?: string; checked?: number[] }
export interface CsState {
  lessons: Record<string, number>;
  qa: Record<string, QARate>;
  /** Quiz question ids answered right at least once, with when. */
  right: Record<string, number>;
  /** Last answer on each quiz question, so the weak ones come back. */
  last: Record<string, boolean>;
  runs: QuizRun[];
  drills: Record<string, DrillState>;
  designs: Record<string, DesignState>;
  savedAt: number;
}

export const emptyCs = (): CsState => ({ lessons: {}, qa: {}, right: {}, last: {}, runs: [], drills: {}, designs: {}, savedAt: 0 });
const KEY = 'pyforge.corecs.v1';
const PATH = 'pyforge/corecs';

export function loadCs(): CsState {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...emptyCs(), ...JSON.parse(raw) }; } catch { /* fall through */ }
  return emptyCs();
}

let timer: ReturnType<typeof setTimeout> | undefined;
export function saveCs(s: CsState) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const db = await getDB();
    if (!db) return;
    try { await db.doc(PATH).set({ json: JSON.stringify(s), savedAt: s.savedAt }); } catch { /* offline: local copy holds it */ }
  }, 1500);
}

export async function pullCs(local: CsState): Promise<CsState | null> {
  const db = await getDB();
  if (!db) return null;
  try {
    const snap = await db.doc(PATH).get();
    if (!snap.exists) return null;
    const d = snap.data() as { json?: string; savedAt?: number } | undefined;
    if (!d?.json || (d.savedAt ?? 0) <= local.savedAt) return null;
    const s = { ...emptyCs(), ...JSON.parse(d.json), savedAt: d.savedAt ?? 0 } as CsState;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
    return s;
  } catch { return null; }
}

const dayOf = (at: number) => new Date(at).toLocaleDateString('en-CA');
const today = () => new Date().toLocaleDateString('en-CA');

/** Minutes each kind of item is worth. A rough, honest estimate of focused time. */
export const MIN = { qa: 3, mcq: 1.5, drill: 25, design: 45 } as const;

/** SQL practice and the speed round feed the DBMS and aptitude tracks. */
function sqlShare(): number {
  try { const s = JSON.parse(localStorage.getItem('pyforge.sql.v1') ?? '{}') as Record<string, { solved?: boolean }>; return Math.min(1, Object.values(s).filter((x) => x?.solved).length / 16); } catch { return 0; }
}
function speedAccuracy(): number {
  try {
    const log = JSON.parse(localStorage.getItem('pyforge.speed.v1') ?? '[]') as { asked: number; right: number }[];
    const recent = Array.isArray(log) ? log.slice(-5) : [];
    const asked = recent.reduce((a, r) => a + r.asked, 0);
    return asked ? recent.reduce((a, r) => a + r.right, 0) / asked : 0;
  } catch { return 0; }
}

export interface Mastery {
  score: number;
  learned: number;
  qaGot: number;
  qaRated: number;
  quizBest: number;
  practice: number | null;
  practiceLabel: string;
  ready: boolean;
}

/** One number per track: lessons 20%, interview questions 35%, quiz 30% (your last three runs and how much of the bank you have right), practice 15%. */
export function masteryOf(t: Track, s: CsState): Mastery {
  const learned = t.lessons.filter((l) => s.lessons[l.id]).length / Math.max(1, t.lessons.length);
  const rates = t.qa.map((q) => s.qa[q.id]?.r);
  const qaGot = rates.reduce((a, r) => a + (r === 'got' ? 1 : r === 'shaky' ? 0.5 : 0), 0) / Math.max(1, t.qa.length);
  const qaRated = rates.filter(Boolean).length;
  const runs = s.runs.filter((r) => r.track === t.id && r.total >= 10).slice(-3);
  const runAvg = runs.length ? runs.reduce((a, r) => a + r.correct / r.total, 0) / runs.length : 0;
  const coverage = t.quiz.filter((q) => s.right[q.id] && s.last[q.id] !== false).length / Math.max(1, t.quiz.length);
  // Half how you score on recent quizzes, half how much of the whole bank you have answered right.
  const quizBest = runAvg * 0.5 + coverage * 0.5;
  let practice: number | null = null, practiceLabel = '';
  if (t.drills?.length || t.designs?.length) {
    const d = (t.drills ?? []).filter((x) => s.drills[x.id]?.passed).length, g = (t.designs ?? []).filter((x) => s.designs[x.id]?.reviewed).length;
    practice = (d + g) / Math.max(1, (t.drills?.length ?? 0) + (t.designs?.length ?? 0));
    practiceLabel = `${d} of ${t.drills?.length ?? 0} drills, ${g} of ${t.designs?.length ?? 0} designs`;
  } else if (t.id === 'dbms') { practice = sqlShare(); practiceLabel = `${Math.round(practice * 16)} of 16 SQL practice problems`; }
  else if (t.id === 'apt') { practice = speedAccuracy(); practiceLabel = `${Math.round(practice * 100)}% on your last speed rounds`; }
  const score = practice === null
    ? learned * 0.2 + qaGot * 0.42 + quizBest * 0.38
    : learned * 0.2 + qaGot * 0.35 + quizBest * 0.3 + practice * 0.15;
  const pct = Math.round(score * 100);
  return { score: pct, learned, qaGot, qaRated, quizBest, practice, practiceLabel, ready: pct >= 80 && quizBest >= 0.8 && qaGot >= 0.75 };
}

/** Time for every track, so the shared base goal and its done hours include it once. */
export function csMinutes(s: CsState = loadCs()) {
  let goal = 0, done = 0, todayMin = 0;
  const t0 = today();
  const add = (m: number, at?: number) => { done += m; if (at && dayOf(at) === t0) todayMin += m; };
  for (const t of TRACKS) {
    for (const l of t.lessons) { goal += l.minutes; if (s.lessons[l.id]) add(l.minutes, s.lessons[l.id]); }
    for (const q of t.qa) { goal += MIN.qa; if (s.qa[q.id]) add(MIN.qa, s.qa[q.id].at); }
    for (const q of t.quiz) { goal += MIN.mcq; if (s.right[q.id]) add(MIN.mcq, s.right[q.id]); }
    for (const d of t.drills ?? []) { goal += MIN.drill; if (s.drills[d.id]?.passed) add(MIN.drill, s.drills[d.id].at); }
    for (const d of t.designs ?? []) { goal += MIN.design; if (s.designs[d.id]?.reviewed) add(MIN.design, s.designs[d.id].at); }
  }
  return { goal: Math.round(goal), done: Math.round(done), today: Math.round(todayMin) };
}
