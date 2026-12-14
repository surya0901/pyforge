import type { CompanyId } from '../../types';

/** Topics the quiz and the problem tracker share, so weak spots line up across both. */
export type PrepTopic =
  | 'hashing' | 'window' | 'binary-search' | 'intervals' | 'heaps' | 'stack' | 'graphs' | 'dp'
  | 'trees' | 'tries' | 'backtracking' | 'design' | 'complexity' | 'cpp' | 'python' | 'concurrency'
  | 'os-net' | 'probability' | 'behavioral' | 'process';

export const TOPIC_NAME: Record<PrepTopic, string> = {
  hashing: 'Prefix sums and hashing',
  window: 'Sliding window and two pointers',
  'binary-search': 'Binary search on the answer',
  intervals: 'Intervals and sweep line',
  heaps: 'Heaps and streaming',
  stack: 'Stacks and monotonic stacks',
  graphs: 'Graphs',
  dp: 'Dynamic programming',
  trees: 'Trees',
  tries: 'Tries',
  backtracking: 'Backtracking',
  design: 'Design a data structure',
  complexity: 'Complexity and limits',
  cpp: 'C++ depth',
  python: 'Python depth',
  concurrency: 'Concurrency',
  'os-net': 'OS and networking',
  probability: 'Probability warm ups',
  behavioral: 'Behavioral',
  process: 'The interview process',
};

/** How sure we are that a problem belongs to this company's loop. */
export type Evidence = 'report' | 'recent' | 'tag' | 'practice';
export const EVIDENCE_LABEL: Record<Evidence, string> = {
  report: 'seen in candidate reports',
  recent: 'tagged in the last 6 months',
  tag: 'on the company tag list',
  practice: 'pattern builder',
};

export interface PrepProblem {
  n: number; // LeetCode number
  title: string;
  slug: string; // leetcode.com/problems/<slug>/
  diff: 'E' | 'M' | 'H';
  topic: PrepTopic;
  evidence: Evidence;
  note?: string;
}

export interface QuizQ {
  id: string;
  topic: PrepTopic;
  q: string;
  choices: string[];
  answer: number; // index into choices
  why: string;
}

export interface Block {
  name: string;
  minutes: number;
  what: string;
  rest?: boolean; // breaks, meals, exercise: not counted as study time
}

export interface Phase {
  id: string;
  name: string;
  from: string; // YYYY-MM-DD, inclusive
  to: string; // YYYY-MM-DD, inclusive
  note: string;
  weekday: Block[];
  saturday: Block[];
  sunday: Block[];
}

export interface RoadWeek {
  name: string;
  from: string;
  to: string;
  theme: string;
  topics: PrepTopic[];
  problems: number[]; // LeetCode numbers from the pack's problem list
  extra: string[]; // non LeetCode work for the week
  goal: string; // what "on track" looks like at the end of the week
}

export interface Stage {
  name: string;
  length: string;
  format: string;
  what: string[];
  tips: string[];
}

export interface PrepPack {
  id: CompanyId | 'core';
  name: string;
  role: string;
  updated: string;
  intro: string;
  stages: Stage[];
  timeline: string;
  topics: { title: string; items: string[] }[];
  values: string[];
  behavioral: { q: string; hint: string }[];
  questionsToAsk: string[];
  problems: PrepProblem[];
  phases: Phase[];
  roadmap: RoadWeek[];
  targets: { medium: number; hard: number; quiz: number; soloRate: number }; // minutes, minutes, quiz %, solo solve %
  quiz: QuizQ[];
  extraPractice: { title: string; what: string }[];
  videos: { title: string; channel: string; date: string; url: string; why: string; firstHand: boolean; points: string[] }[];
  sources: { label: string; url: string; date: string; trust: 'official' | 'candidate' | 'aggregator' }[];
  caveats: string[];
}
