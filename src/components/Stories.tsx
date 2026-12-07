import { Check, Mic, MicOff, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COMPANY_NAME } from '../data/meta';
import { INTRO_BEATS, STORY_COMPANIES, STORY_THEMES, type StoryTheme } from '../data/stories';
import { useSpeech } from '../lib/speech';
import {
  loadIntro, loadStories, logRep, profileFactLines, profileSources, repLog, saveIntro, saveStories,
  storiesPracticedToday, storyOfTheDay, storyWritten, type Story,
} from '../lib/stories';
import { loadProfileLocal } from '../lib/tailor/profile';
import type { CompanyId } from '../types';
import { Prose, starCheck, useSample, useStream } from './AI';
import { Button, Card, PageTitle, SectionTitle } from './ui';

/** Say an answer out loud with a timer, then get it graded against your real facts. Every graded rep is logged. */
export function SpokenRep({ question, theme, company, target = 120, story }: { question: string; theme: string; company?: CompanyId; target?: number; story?: Story }) {
  const sample = useSample();
  const { text, busy, err, run } = useStream();
  const [answer, setAnswer] = useState('');
  const [secs, setSecs] = useState(0);
  const [ticking, setTicking] = useState(false);
  const [local, setLocal] = useState<ReturnType<typeof starCheck> | null>(null);
  const timer = useRef<number | null>(null);
  const speech = useSpeech((t) => setAnswer((a) => (a ? `${a} ${t}` : t)));
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  useEffect(() => { setAnswer(''); setSecs(0); setLocal(null); }, [question]);

  const go = () => {
    setSecs(0); setTicking(true);
    if (timer.current) clearInterval(timer.current);
    timer.current = window.setInterval(() => setSecs((s) => s + 1), 1000);
    if (speech.supported) speech.start();
  };
  const halt = () => { setTicking(false); if (timer.current) clearInterval(timer.current); speech.stop(); };

  const grade = () => {
    halt();
    const words = answer.trim().split(/\s+/).filter(Boolean).length;
    const sc = starCheck(answer);
    logRep({ at: Date.now(), theme, score: sc.score, words, secs: secs || undefined });
    if (!sample) { setLocal(sc); return; }
    const who = company ? COMPANY_NAME[company] : 'a top tech company (Meta, Apple, Amazon, Netflix, Google, Microsoft, Nvidia or OpenAI)';
    const written = story && storyWritten(story) ? `\nThe story the candidate wrote down earlier (their own words):\nSituation: ${story.s}\nTask: ${story.t}\nAction: ${story.a}\nResult: ${story.r}${story.learned ? `\nLearned: ${story.learned}` : ''}\n` : '';
    run(sample, `You are a strict but kind behavioral interviewer at ${who} hiring a new grad software engineer.
Question: "${question}"
They spoke for ${secs ? `${secs} seconds` : 'an unknown time'} (aim: ${target - 30} to ${target} seconds).

The candidate's real resume facts. These are true. Anything else they say may also be true, but you must not add facts:
${profileFactLines()}
${written}
What they said out loud (speech to text, may be rough):
"""${answer.slice(0, 4000)}"""

Grade it. Plain text, short headings, "- " bullets, no markdown symbols, no dashes:
Score: X/10, one sentence why.
STAR check: which of Situation, Task, Action, Result are clear or missing.
Delivery: length against the target, filler, "we" versus "I", and whether the first sentence hooks.
Fix these: 3 specific bullets, most important first.
Stronger version: rewrite it in about ${Math.round(target * 1.2)} words, spoken style, using ONLY facts from their answer or the resume facts above. Where a detail is missing write [add: what to add] instead of inventing it.`);
  };

  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {!ticking
          ? <Button onClick={go}><Mic size={15} className="mr-1 inline" />{speech.supported ? 'Start talking' : 'Start timer'}</Button>
          : <Button variant="subtle" onClick={halt}><MicOff size={15} className="mr-1 inline" />Stop</Button>}
        <span className={`tnum flex items-center gap-1 text-sm ${secs > target ? 'text-rose-300' : secs >= target - 30 ? 'text-emerald-300' : 'text-zinc-400'}`}>
          <Timer size={14} />{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} <span className="text-zinc-500">/ aim {Math.floor((target - 30) / 60)}:{String((target - 30) % 60).padStart(2, '0')} to {Math.floor(target / 60)}:{String(target % 60).padStart(2, '0')}</span>
        </span>
        {speech.on && <span className="text-sm text-emerald-300">listening…</span>}
      </div>
      {speech.err && <p className="text-sm text-rose-300">{speech.err}</p>}
      <textarea value={answer + (speech.interim ? ` ${speech.interim}` : '')} onChange={(e) => setAnswer(e.target.value)} rows={5} aria-label={question}
        placeholder={speech.supported ? 'Press Start talking and answer out loud. Your words appear here.' : 'Say it out loud with the timer, then type what you said.'}
        className="w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500" />
      <div className="flex items-center gap-3">
        <Button onClick={grade} disabled={busy || words < 25}>{busy ? 'Grading…' : sample ? 'Grade it' : 'Check it'}</Button>
        {words < 25 && <span className="text-sm text-zinc-500">Say at least a few sentences first.</span>}
      </div>
      {err && <p className="text-sm text-rose-300">{err}</p>}
      {text && <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4"><Prose text={text} /></div>}
      {local && (
        <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4 text-[15px] leading-relaxed">
          <p className="font-semibold text-zinc-100">Score {local.score}/10 <span className="font-normal text-zinc-500">· {local.words} words{secs ? ` · ${secs}s` : ''}</span></p>
          <div className="mt-2 flex flex-wrap gap-2">
            {local.parts.map((x) => <span key={x.name} className={`rounded px-2 py-0.5 text-sm ${x.ok ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}`}>{x.ok ? '✓' : '✗'} {x.name}</span>)}
          </div>
          {local.fixes.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-zinc-300 marker:text-zinc-600">{local.fixes.map((f) => <li key={f}>{f}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

export default function Stories() {
  const [bank, setBank] = useState<Record<string, Story>>(() => loadStories());
  const [intro, setIntro] = useState<Record<string, string>>(() => loadIntro());
  const [openId, setOpenId] = useState<string | null>(null);
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((x) => x + 1); window.addEventListener('pyforge-stories', f); return () => window.removeEventListener('pyforge-stories', f); }, []);
  const pick = useMemo(() => storyOfTheDay(), []);
  const sources = useMemo(() => profileSources(), []);
  const log = repLog();
  const reps = (id: string) => log.filter((r) => r.theme === id).length;
  const best = (id: string) => Math.max(0, ...log.filter((r) => r.theme === id).map((r) => r.score));
  const written = STORY_THEMES.filter((t) => storyWritten(bank[t.id])).length;
  const doneToday = storiesPracticedToday();
  const profile = loadProfileLocal();

  const edit = (id: string, patch: Partial<Story>) => {
    const next = { ...bank, [id]: { ...bank[id], ...patch, updated: Date.now() } };
    setBank(next); saveStories(next);
  };
  const editIntro = (k: string, v: string) => { const n = { ...intro, [k]: v }; setIntro(n); saveIntro(n); };
  const introText = INTRO_BEATS.map((b) => intro[b.id]?.trim()).filter(Boolean).join(' ');

  return (
    <div>
      <PageTitle sub="About 10 true stories, told well, answer almost every behavioral question at Meta, Apple, Amazon, Netflix, Google, Microsoft, Nvidia and OpenAI. Write each one once in your own words, then say one out loud every day. Saying it, not reading it, is what makes it smooth in the room.">Story bank</PageTitle>

      <Card className="p-5">
        <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{doneToday ? <span className="text-emerald-300"><Check size={14} className="inline" /> {doneToday} rep{doneToday > 1 ? 's' : ''} today</span> : 'not done yet today'}</span>}>Today's rep: {pick.theme.title}</SectionTitle>
        <p className="text-zinc-200">"{pick.question}"</p>
        <p className="mt-1 text-sm text-zinc-500">{pick.theme.tests} Picked because it's the story you've practiced least recently.</p>
        {storyWritten(bank[pick.theme.id])
          ? <p className="mt-2 text-sm text-zinc-400">Glance at your notes below once, then close them and say it from memory.</p>
          : <p className="mt-2 text-sm text-amber-200">You haven't written this story yet. Answer out loud anyway, then save the good parts into the story below.</p>}
        <div className="mt-4"><SpokenRep question={pick.question} theme={pick.theme.id} story={bank[pick.theme.id]} /></div>
      </Card>

      <Card className="mt-6 p-5">
        <SectionTitle aside={<span className="text-sm text-zinc-500">{introText.split(/\s+/).filter(Boolean).length} words · aim 120 to 180</span>}>Tell me about yourself</SectionTitle>
        <p className="text-sm text-zinc-400">Every mock interview here opens with this, and so do most real ones. Four beats, 60 to 90 seconds. Write it in your words, change only "Why here" per company.</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {INTRO_BEATS.map((b) => (
            <label key={b.id} className="block text-sm">
              <span className="font-medium text-zinc-200">{b.label}</span> <span className="text-zinc-500">{b.hint}</span>
              <textarea value={intro[b.id] ?? ''} onChange={(e) => editIntro(b.id, e.target.value)} rows={2}
                className="mt-1 w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-violet-500" />
            </label>
          ))}
        </div>
        <details className="mt-3 text-sm text-zinc-400">
          <summary className="cursor-pointer text-zinc-300">Your facts to pull from</summary>
          <p className="mt-2">{profile.education[0]?.degree}, {profile.education[0]?.school} ({profile.education[0]?.dates}). {profile.awards}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">{sources.slice(0, 4).map((s) => <li key={s.id}>{s.label}: {s.facts[0]}</li>)}</ul>
        </details>
        <div className="mt-4"><SpokenRep question="Tell me about yourself." theme="intro" target={90} /></div>
      </Card>

      <Card className="mt-6 p-5">
        <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{written}/{STORY_THEMES.length} written</span>}>Coverage by company</SectionTitle>
        <p className="text-sm text-zinc-400">Each row is one story. A dot means that story proves a value the company screens for. Green rows are written. Aim to have every column covered by at least two written stories.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-zinc-500"><th className="py-1 pr-3 font-normal">Story</th>{STORY_COMPANIES.map((c) => <th key={c} className="px-1 py-1 text-center font-normal">{COMPANY_NAME[c]}</th>)}<th className="px-2 py-1 text-right font-normal">Reps</th></tr></thead>
            <tbody>
              {STORY_THEMES.map((t) => (
                <tr key={t.id} className="border-t border-zinc-800">
                  <td className={`py-1.5 pr-3 ${storyWritten(bank[t.id]) ? 'text-emerald-300' : 'text-zinc-300'}`}>{t.title}</td>
                  {STORY_COMPANIES.map((c) => <td key={c} className="px-1 text-center" title={t.values[c]}>{t.values[c] ? <span className={storyWritten(bank[t.id]) ? 'text-emerald-400' : 'text-zinc-500'}>●</span> : ''}</td>)}
                  <td className="tnum px-2 text-right text-zinc-400">{reps(t.id)}{reps(t.id) ? ` · best ${best(t.id)}` : ''}</td>
                </tr>
              ))}
              <tr className="border-t border-zinc-800 text-zinc-500">
                <td className="py-1.5 pr-3">Written stories per company</td>
                {STORY_COMPANIES.map((c) => { const n = STORY_THEMES.filter((t) => t.values[c] && storyWritten(bank[t.id])).length; return <td key={c} className={`tnum px-1 text-center ${n >= 2 ? 'text-emerald-300' : ''}`}>{n}</td>; })}
                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 space-y-3">
        <SectionTitle>Your stories</SectionTitle>
        {STORY_THEMES.map((t) => (
          <StoryEditor key={t.id} theme={t} story={bank[t.id] ?? {}} open={openId === t.id} toggle={() => setOpenId(openId === t.id ? null : t.id)}
            sources={sources} onChange={(p) => edit(t.id, p)} reps={reps(t.id)} />
        ))}
      </div>
    </div>
  );
}

function StoryEditor({ theme, story, open, toggle, sources, onChange, reps }: {
  theme: StoryTheme; story: Story; open: boolean; toggle: () => void; reps: number;
  sources: { id: string; label: string; facts: string[] }[]; onChange: (p: Partial<Story>) => void;
}) {
  const src = sources.find((s) => s.id === story.source);
  const suggested = theme.suggest.map((id) => sources.find((s) => s.id === id)?.label).filter(Boolean);
  const fields: [keyof Story, string, string][] = [
    ['s', 'Situation', 'Where and when, in one or two sentences.'],
    ['t', 'Task', 'What you had to get done, and what was at stake.'],
    ['a', 'Action', 'What YOU did, step by step, with "I". This is most of the story.'],
    ['r', 'Result', 'What changed, with a number if you have one.'],
    ['learned', 'Learned', 'What you do differently now. One sentence.'],
  ];
  return (
    <Card className="p-4">
      <button onClick={toggle} className="flex w-full items-baseline justify-between gap-3 text-left">
        <span className={`font-medium ${storyWritten(story) ? 'text-emerald-300' : 'text-zinc-100'}`}>{storyWritten(story) ? '✓ ' : ''}{theme.title}</span>
        <span className="text-sm text-zinc-500">{src ? src.label : 'no source picked'} · {reps} reps</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm">
          <p className="text-zinc-400">Answers: {theme.questions.map((q) => `"${q}"`).join(' ')}</p>
          <p className="text-zinc-500">Proves: {Object.entries(theme.values).map(([c, v]) => `${COMPANY_NAME[c as CompanyId]} (${v})`).join(', ')}</p>
          <label className="block">
            <span className="text-zinc-300">Which experience?</span> <span className="text-zinc-500">Good fits: {suggested.join(', ')}</span>
            <select value={story.source ?? ''} onChange={(e) => onChange({ source: e.target.value || undefined })}
              className="mt-1 block w-full rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1.5 text-zinc-100">
              <option value="">Pick one of your roles or projects</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          {src && <ul className="list-disc space-y-0.5 pl-5 text-zinc-400 marker:text-zinc-600">{src.facts.map((f) => <li key={f}>{f}</li>)}</ul>}
          {src && <p className="text-zinc-500">Those are resume bullets. A story needs what the bullets leave out: the moment it got hard, the choice you made, who you talked to.</p>}
          {fields.map(([k, label, hint]) => (
            <label key={k} className="block">
              <span className="text-zinc-300">{label}</span> <span className="text-zinc-500">{hint}</span>
              <textarea value={(story[k] as string) ?? ''} onChange={(e) => onChange({ [k]: e.target.value })} rows={k === 'a' ? 4 : 2}
                className="mt-1 w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-zinc-100 outline-none focus:border-violet-500" />
            </label>
          ))}
          <div className="border-t border-zinc-800 pt-3">
            <p className="mb-2 text-zinc-300">Say it now</p>
            <SpokenRep question={theme.questions[0]} theme={theme.id} story={story} />
          </div>
        </div>
      )}
    </Card>
  );
}
