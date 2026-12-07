import type { CompanyId } from '../types';

/**
 * The story bank. About 10 real stories, told well, answer almost every behavioral
 * question at Meta, Apple, Amazon, Netflix, Google, Microsoft, Nvidia and OpenAI.
 * Each theme names which company values it proves, so one story covers several loops.
 * The app never writes a story for you: you pick the real experience and write it in
 * your own words. Claude only grades and tightens what you said.
 */
export interface StoryTheme {
  id: string;
  title: string;
  /** Questions that this one story answers. Practice rotates through them. */
  questions: string[];
  /** What the interviewer is really checking. */
  tests: string;
  /** Company values this story proves, by company. */
  values: Partial<Record<CompanyId, string>>;
  /** Which of your roles or projects is the natural first pick (ids from your profile). */
  suggest: string[];
}

export const STORY_THEMES: StoryTheme[] = [
  {
    id: 'proud', title: 'The project you are proudest of',
    questions: ['Tell me about a project you are proud of.', 'Walk me through the most technically challenging thing you have built.', 'Pick one project on your resume and go deep on it.'],
    tests: 'Depth. Can you explain the design, the tradeoffs and the numbers without notes, and say what you personally built?',
    values: { amazon: 'Dive Deep, Deliver Results', google: 'Technical depth', meta: 'Focus on long term impact', nvidia: 'Intellectual honesty', openai: 'Builds real things', apple: 'Craft and detail', microsoft: 'Impact', netflix: 'High performance' },
    suggest: ['geozane', 'distbench', 'signalrank'],
  },
  {
    id: 'conflict', title: 'A disagreement with a teammate',
    questions: ['Tell me about a time you disagreed with a teammate.', 'Tell me about a conflict on a team and how you handled it.', 'Tell me about a time you pushed back on a decision.'],
    tests: 'You disagree with data and respect, listen first, and commit once a call is made.',
    values: { amazon: 'Have Backbone, Disagree and Commit', meta: 'Be direct and respect your colleagues', netflix: 'Candor', google: 'Collaboration', microsoft: 'Respect, growth mindset', apple: 'Collaboration across teams' },
    suggest: ['h4i', 'geozane', 'soars'],
  },
  {
    id: 'failure', title: 'A mistake or failure',
    questions: ['Tell me about a time you failed.', 'Tell me about a mistake you made and what you did next.', 'Tell me about a bug you shipped.'],
    tests: 'Ownership without excuses, a real fix, and a change in how you work now.',
    values: { amazon: 'Ownership, Earn Trust', microsoft: 'Growth mindset', netflix: 'Candor, learning from mistakes', nvidia: 'Intellectual honesty', google: 'Humility', meta: 'Move fast (and recover fast)' },
    suggest: ['usc', 'geozane', 'nanogpt'],
  },
  {
    id: 'ambiguity', title: 'An unclear problem with little direction',
    questions: ['Tell me about a time you worked on something with unclear requirements.', 'Tell me about a time you had to make a decision without all the information.', 'How did you start a project where nobody told you what done looked like?'],
    tests: 'You turn fog into a plan: ask the right people, make a small first version, and adjust.',
    values: { google: 'Comfort with ambiguity (Googleyness)', amazon: 'Bias for Action', meta: 'Move fast', openai: 'Scrappy, figures it out', netflix: 'Freedom and responsibility', nvidia: 'Speed and agility' },
    suggest: ['h4i', 'geozane', 'blueprint'],
  },
  {
    id: 'deadline', title: 'A tight deadline or too much at once',
    questions: ['Tell me about a time you had a tight deadline.', 'How do you prioritize when everything is urgent?', 'Tell me about a time you had to cut scope to ship.'],
    tests: 'Clear priorities, honest tradeoffs, and still delivering.',
    values: { amazon: 'Deliver Results, Bias for Action', meta: 'Move fast', nvidia: 'Speed and agility', apple: 'Focus', microsoft: 'Deliver results' },
    suggest: ['usc', 'geozane', 'photobooth'],
  },
  {
    id: 'learn', title: 'Learning something new fast',
    questions: ['Tell me about a time you had to learn a new technology quickly.', 'What is something you taught yourself recently?', 'Tell me about a time you were out of your depth.'],
    tests: 'Curiosity and a method: how you learn, not just that you learned.',
    values: { amazon: 'Learn and Be Curious', microsoft: 'Growth mindset', google: 'Intellectual curiosity', nvidia: 'Learning machine', openai: 'Curious about AI', apple: 'Curiosity' },
    suggest: ['distbench', 'nanogpt', 'usc'],
  },
  {
    id: 'ownership', title: 'Going beyond your job',
    questions: ['Tell me about a time you took on something outside your role.', 'Tell me about a time you saw a problem nobody owned and fixed it.', 'Tell me about something you improved without being asked.'],
    tests: 'Initiative. You act like an owner, not a ticket taker.',
    values: { amazon: 'Ownership', meta: 'Build awesome things', netflix: 'Freedom and responsibility', nvidia: 'One team', openai: 'Ownership', google: 'Bias to action' },
    suggest: ['geozane', 'h4i', 'etl'],
  },
  {
    id: 'customer', title: 'Building for the user',
    questions: ['Tell me about a time you used user feedback to change what you built.', 'Tell me about a time you put the customer first.', 'How did you decide what your users actually needed?'],
    tests: 'You start from the user, measure what matters to them, and change course when they show you to.',
    values: { amazon: 'Customer Obsession', apple: 'Focus on the user experience', google: 'Focus on the user', microsoft: 'Customer obsessed', meta: 'Impact on people', netflix: 'Delighting members' },
    suggest: ['geozane', 'h4i', 'usc'],
  },
  {
    id: 'lead', title: 'Leading or influencing people',
    questions: ['Tell me about a time you led a team.', 'Tell me about a time you convinced people without having authority.', 'Tell me about a time you mentored someone.'],
    tests: 'You move people with clarity and trust, and you lift others.',
    values: { amazon: 'Hire and Develop the Best, Earn Trust', google: 'Emergent leadership', microsoft: 'Empower others', meta: 'Be direct', netflix: 'Context, not control', openai: 'Team player' },
    suggest: ['soars', 'h4i', 'blueprint'],
  },
  {
    id: 'feedback', title: 'Hard feedback you took',
    questions: ['Tell me about a time you got critical feedback.', 'Tell me about a time a code review changed your mind.', 'What is a weakness you have worked on?'],
    tests: 'Self awareness. You hear criticism, act on it, and can show the change.',
    values: { microsoft: 'Growth mindset', netflix: 'Candor, seeking feedback', amazon: 'Earn Trust', google: 'Humility', nvidia: 'Intellectual honesty', apple: 'High standards' },
    suggest: ['usc', 'geozane', 'h4i'],
  },
];

export const STORY_COMPANIES: CompanyId[] = ['meta', 'apple', 'amazon', 'netflix', 'google', 'microsoft', 'nvidia', 'openai'];

/** The "Tell me about yourself" opener: four short beats, about 60 to 90 seconds out loud. */
export const INTRO_BEATS = [
  { id: 'now', label: 'Now', hint: 'Who you are today in one sentence: degree, school, what you build.' },
  { id: 'proof', label: 'Proof', hint: 'Your strongest result with a number. One sentence.' },
  { id: 'more', label: 'One more', hint: 'A second, different strength (a project, leadership, an award). One sentence.' },
  { id: 'why', label: 'Why here', hint: 'Why this role and team. Change this line for every company.' },
];
