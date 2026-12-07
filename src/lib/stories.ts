import { STORY_THEMES, type StoryTheme } from '../data/stories';
import { getLocal, setLocal, today } from './storage';
import { loadProfileLocal } from './tailor/profile';

export interface Story { source?: string; s?: string; t?: string; a?: string; r?: string; learned?: string; updated?: number }
export interface Rep { at: number; theme: string; score: number; words: number; secs?: number }

const BANK = 'pyforge.stories.v1';
const LOG = 'pyforge.stories.log';
const INTRO = 'pyforge.stories.intro';

export const loadStories = () => getLocal<Record<string, Story>>(BANK, {});
export const saveStories = (s: Record<string, Story>) => setLocal(BANK, s);
export const loadIntro = () => getLocal<Record<string, string>>(INTRO, {});
export const saveIntro = (s: Record<string, string>) => setLocal(INTRO, s);
export const repLog = () => getLocal<Rep[]>(LOG, []);

export function logRep(r: Rep) {
  setLocal(LOG, [...repLog(), r].slice(-500));
  window.dispatchEvent(new Event('pyforge-stories'));
}

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const storiesPracticedToday = () => repLog().filter((r) => r.at >= startOfToday()).length;

export function storyWritten(s?: Story) {
  return !!s && [s.s, s.t, s.a, s.r].every((x) => (x ?? '').trim().length >= 15);
}

/**
 * Today's story: the one you have practiced least recently, so every story comes back
 * every week or so (spaced retrieval). Written stories come before blank ones, and the
 * pick is locked for the day so it doesn't shift while you work.
 */
export function storyOfTheDay(): { theme: StoryTheme; question: string } {
  const day = today();
  const lockKey = `pyforge.stories.pick.${day}`;
  let id = getLocal<string | null>(lockKey, null);
  if (!id || !STORY_THEMES.some((t) => t.id === id)) {
    const bank = loadStories();
    const last: Record<string, number> = {};
    for (const r of repLog()) last[r.theme] = Math.max(last[r.theme] ?? 0, r.at);
    const ranked = [...STORY_THEMES].sort((a, b) => {
      const wa = storyWritten(bank[a.id]) ? 0 : 1, wb = storyWritten(bank[b.id]) ? 0 : 1;
      const anyWritten = STORY_THEMES.some((t) => storyWritten(bank[t.id]));
      if (anyWritten && wa !== wb) return wa - wb;
      return (last[a.id] ?? 0) - (last[b.id] ?? 0);
    });
    id = ranked[0].id;
    setLocal(lockKey, id);
  }
  const theme = STORY_THEMES.find((t) => t.id === id)!;
  const n = Math.floor(Date.now() / 86_400_000);
  return { theme, question: theme.questions[n % theme.questions.length] };
}

/** Your real facts from the resume profile, as bullet lines, for Claude to check answers against. */
export function profileFactLines(limitIds?: string[]) {
  const p = loadProfileLocal();
  const items = [...p.roles, ...p.leadership].map((r) => ({ id: r.id, head: `${r.title}, ${r.org} (${r.dates})`, facts: r.facts }))
    .concat(p.projects.map((x) => ({ id: x.id, head: `${x.name}${x.subtitle ? `, ${x.subtitle}` : ''} (${x.tech})`, facts: x.facts })));
  return items.filter((i) => !limitIds || limitIds.includes(i.id))
    .map((i) => `${i.head}\n${i.facts.map((f) => `- ${f.text}`).join('\n')}`).join('\n\n');
}

export function profileSources() {
  const p = loadProfileLocal();
  return [...p.roles, ...p.leadership].map((r) => ({ id: r.id, label: `${r.org}: ${r.title}`, facts: r.facts.map((f) => f.text) }))
    .concat(p.projects.map((x) => ({ id: x.id, label: x.name, facts: x.facts.map((f) => f.text) })));
}
