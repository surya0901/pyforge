import type { Mode, PatternId } from '../types';

/**
 * The 10 week Python roadmap from the video, mapped to what to practice here.
 * The daily checklist stays the same every week. Each two week block adds one focus on top of it,
 * so over 10 weeks you touch every part of the roadmap while still grinding interviews daily.
 * public/routine.json carries the same weeks for the 6 AM email.
 */
export interface WeekBlock {
  weeks: [number, number];
  name: string;
  video: string;
  focus: string;
  /** Things to do this block, each opening a page here. */
  steps: { label: string; mode: Mode; focus?: string; deck?: string; pattern?: PatternId; optional?: boolean }[];
  /** Interview reason this matters. */
  why: string;
}

/** Monday Dec 7, 2026 is the start of week 3 (he is in weeks 2 to 4 of the video). */
export const WEEK_ANCHOR = { date: '2026-12-07', week: 3 };

export function currentWeek(now = new Date()) {
  const [y, m, d] = WEEK_ANCHOR.date.split('-').map(Number);
  const anchor = new Date(y, m - 1, d).getTime();
  const days = Math.floor((now.getTime() - anchor) / 86_400_000);
  const w = WEEK_ANCHOR.week - 1 + Math.floor(days / 7);
  return ((w % 10) + 10) % 10 + 1; // 1..10, then starts over
}

export const TEN_WEEKS: WeekBlock[] = [
  {
    weeks: [1, 2], name: 'Python fluency', video: 'Variables, if statements, loops, functions',
    focus: 'Type Python without looking anything up: loops, slicing, comprehensions, f-strings.',
    steps: [
      { label: 'Syntax recall drills', mode: 'syntax', pattern: 'arrays' },
      { label: 'Python flashcard deck', mode: 'cards', deck: 'python' },
      { label: 'Python reference', mode: 'reference' },
      { label: 'Follow-ups: your project past the tech stack', mode: 'followups', focus: 'fu-project', optional: true },
    ],
    why: 'In a 45 minute round, every second spent remembering syntax is a second not spent on the problem.',
  },
  {
    weeks: [3, 4], name: 'Lists, dicts and sets', video: 'Lists, dictionaries, sets, tuples',
    focus: 'Hash maps, two pointers and sliding window until they feel automatic.',
    steps: [
      { label: 'Lesson: hash maps and counting', mode: 'learn', focus: 'hashing' },
      { label: 'Lesson: sliding window', mode: 'learn', focus: 'sliding-window' },
      { label: 'NeetCode Arrays and Hashing', mode: 'path' },
      { label: 'Pattern finder', mode: 'pattern' },
      { label: 'Follow-ups: top K, heaps and memory', mode: 'followups', focus: 'fu-dsa', optional: true },
      { label: 'Follow-ups: HashMap past O(1)', mode: 'followups', focus: 'fu-hashmap', optional: true },
    ],
    why: 'Arrays and hashing is the most asked topic at Meta, Amazon and Google new grad loops.',
  },
  {
    weeks: [5, 6], name: 'Object oriented design', video: 'Classes, objects, attributes, methods, 3 OOP mini projects',
    focus: 'Design classes out loud, then build them: parking lot, library, file system, LRU cache.',
    steps: [
      { label: 'Lesson: classes and object oriented design', mode: 'learn', focus: 'oop' },
      { label: 'Practical round: parking lot', mode: 'practical', focus: 'parking-lot' },
      { label: 'Practical round: library system', mode: 'practical', focus: 'library' },
      { label: 'Practical round: file system', mode: 'practical', focus: 'file-system' },
      { label: 'Follow-ups: atomic calls and compareAndSet', mode: 'followups', focus: 'fu-concurrency', optional: true },
    ],
    why: 'Amazon and Microsoft ask object oriented design rounds by name, and every practical round is a class that grows.',
  },
  {
    weeks: [7, 8], name: 'Libraries, APIs and errors', video: 'Libraries, APIs with requests, try/except, a portfolio app',
    focus: 'Call real APIs safely, handle errors, and ship a small backend with tests.',
    steps: [
      { label: 'Drills: classes, try/except, requests', mode: 'syntax', pattern: 'ds-scratch' },
      { label: 'Build lab: tests', mode: 'lab', focus: 'lab-tests' },
      { label: 'Build lab: a REST API', mode: 'lab', focus: 'lab-api' },
      { label: 'Build lab: a database', mode: 'lab', focus: 'lab-db' },
      { label: 'Follow-ups: EXPLAIN and what an index costs', mode: 'followups', focus: 'fu-db', optional: true },
      { label: 'Follow-ups: what breaks first at 10x', mode: 'followups', focus: 'fu-design', optional: true },
    ],
    why: 'Practical and AI enabled rounds now hand you a codebase that talks to an API. Error handling is graded.',
  },
  {
    weeks: [9, 10], name: 'AI applications', video: 'LLM API study assistant, Hugging Face model, RAG',
    focus: 'Build with LLMs the way OpenAI, Nvidia and Meta teams do: calls, RAG, evals, agents.',
    steps: [
      { label: 'Build lab: call an LLM', mode: 'lab', focus: 'lab-llm' },
      { label: 'Build lab: RAG', mode: 'lab', focus: 'lab-rag' },
      { label: 'Build lab: evals', mode: 'lab', focus: 'lab-evals' },
      { label: 'Build lab: an agent', mode: 'lab', focus: 'lab-agent' },
      { label: 'Follow-ups: your project past the tech stack', mode: 'followups', focus: 'fu-project', optional: true },
    ],
    why: 'This is where your GeoZane RAG work becomes a story you can go deep on, and what AI teams screen for.',
  },
];

export const blockForWeek = (w: number) => TEN_WEEKS.find((b) => w >= b.weeks[0] && w <= b.weeks[1])!;
