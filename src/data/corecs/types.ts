/**
 * Core CS subjects: the tracks a new grad interview asks beyond DSA. OOP, DBMS, OS,
 * networking and aptitude. Each track has short lessons, interview questions with model
 * answers, a multiple choice quiz, and for OOP code drills and low level design problems.
 */
export type TrackId = 'oop' | 'dbms' | 'os' | 'cn' | 'apt';

/** A short lesson. body is plain text: blank lines split paragraphs, lines starting "- " are bullets, lines starting "```" open and close a code block. */
export interface Lesson { id: string; title: string; minutes: number; body: string }

/** An interview question with the answer you should be able to say out loud. */
export interface QA {
  id: string;
  /** Lesson id this question belongs to, for grouping. */
  lesson: string;
  q: string;
  /** Model answer, two to six sentences, said the way you would say it to an interviewer. */
  a: string;
  /** The follow up an interviewer often asks next, with a one or two sentence answer. */
  follow?: { q: string; a: string };
  level: 1 | 2 | 3;
}

/** Multiple choice. correct is the index into options. why explains the right answer and the trap. */
export interface MCQ { id: string; lesson: string; q: string; options: string[]; correct: number; why: string; code?: string }

/** A Python coding drill checked by asserts. Each check runs on its own against what your code defines. */
export interface Drill {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  /** What it teaches, e.g. "encapsulation", "strategy pattern". */
  concept: string;
  prompt: string;
  starter: string;
  checks: { label: string; code: string }[];
  solution: string;
  /** Why the solution is built this way, two to four sentences. */
  why: string;
}

/** A low level design (machine coding) problem. */
export interface Design {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  /** Companies or rounds where it shows up, plain words. */
  seen: string;
  requirements: string[];
  /** Questions to ask the interviewer before designing. */
  clarify: string[];
  /** Main classes with their one line responsibility. */
  classes: { name: string; role: string }[];
  /** Patterns used and where. */
  patterns: string[];
  /** Points an interviewer checks for. Used as your self review checklist. */
  checklist: string[];
  /** A compact Python sketch of the core classes. */
  sketch: string;
  /** Follow up changes an interviewer asks for, and how the design absorbs each. */
  extensions: { q: string; a: string }[];
}

export interface Track {
  id: TrackId;
  name: string;
  short: string;
  blurb: string;
  lessons: Lesson[];
  qa: QA[];
  quiz: MCQ[];
  drills?: Drill[];
  designs?: Design[];
}
