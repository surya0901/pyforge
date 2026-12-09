import { useEffect, useRef, useState } from 'react';
import { FOLLOW_UPS } from '../data/followups';
import { getLocal, setLocal } from '../lib/storage';
import type { CompanyId, Mode, PatternId } from '../types';
import { Card, PageTitle } from './ui';

interface Props {
  open: (m: Mode, opts?: { deck?: string; company?: CompanyId | 'all'; focus?: string; pattern?: PatternId | 'all' }) => void;
  onLearn: (lessonId?: string) => void;
  initial?: string;
}

const KEY = 'pyforge.followups';
type Said = Record<string, boolean>; // `${topic}:${rung}` -> said it out loud without peeking

/** Six follow-up ladders: from the first answer to the one that gets the offer. */
export default function FollowUps({ open, onLearn, initial }: Props) {
  const [said, setSaid] = useState<Said>(() => getLocal<Said>(KEY, {}));
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  useEffect(() => { if (initial) refs.current[initial]?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [initial]);
  const toggleSaid = (k: string) => setSaid((s) => { const n = { ...s, [k]: !s[k] }; setLocal(KEY, n); return n; });
  const total = FOLLOW_UPS.reduce((a, t) => a + t.ladder.length, 0);
  const done = Object.values(said).filter(Boolean).length;

  return (
    <>
      <PageTitle sub="A good interviewer keeps asking after your first answer, and each follow-up goes one level deeper. That is where a memorized answer runs out. For each topic, answer every rung out loud before you reveal it, then tick it once you can say it without peeking.">Follow-ups</PageTitle>
      <p className="-mt-3 mb-5 text-sm text-zinc-500"><span className="tnum">{done}/{total}</span> rungs said out loud. Optional: the 10 week plan on the Today page suggests one or two topics per block, and a good time is right after a mock interview.</p>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        {FOLLOW_UPS.map((t) => (
          <button key={t.id} onClick={() => refs.current[t.id]?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="rounded-md border border-zinc-800 px-2.5 py-1 text-zinc-300 hover:border-zinc-600">{t.n}. {t.title.split(':')[0]}</button>
        ))}
      </div>
      <div className="space-y-6">
        {FOLLOW_UPS.map((t) => {
          const n = t.ladder.filter((_, i) => said[`${t.id}:${i}`]).length;
          return (
            <div key={t.id} ref={(el) => { refs.current[t.id] = el; }} className="scroll-mt-20">
              <Card className={`p-5 ${initial === t.id ? 'border-violet-500/60' : ''}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-zinc-100">Upgrade {t.n}. {t.title}</h3>
                  <span className="tnum text-sm text-zinc-400">{n}/{t.ladder.length} said</span>
                </div>
                <div className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                  <p><span className="font-medium text-zinc-500">First answer: </span><span className="text-zinc-400">{t.from}</span></p>
                  <p><span className="font-medium text-violet-300">The answer that gets the offer: </span><span className="text-zinc-200">{t.to}</span></p>
                </div>
                <ol className="mt-4 space-y-2">
                  {t.ladder.map((r, i) => {
                    const k = `${t.id}:${i}`;
                    return (
                      <li key={k} className="rounded-lg border border-zinc-800 px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-zinc-100"><span className="mr-1.5 text-zinc-500">Follow-up {i + 1}.</span>{r.q}</p>
                          <label className="flex shrink-0 items-center gap-1.5 text-xs text-zinc-400">
                            <input type="checkbox" checked={!!said[k]} onChange={() => toggleSaid(k)} /> Said it
                          </label>
                        </div>
                        {shown[k]
                          ? <p className="mt-2 text-sm leading-relaxed text-zinc-300">{r.a}</p>
                          : <button onClick={() => setShown((s) => ({ ...s, [k]: true }))} className="link mt-1.5 text-sm">Answer out loud first, then show</button>}
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-3 text-sm text-zinc-400"><span className="font-medium text-zinc-300">{t.noteLabel ?? 'In Python'}: </span>{t.python}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span className="text-zinc-500">Practice here:</span>
                  {t.practice.map((p) => (
                    <button key={p.label} className="link" onClick={() => (p.mode === 'learn' ? onLearn(p.focus) : open(p.mode, { focus: p.focus, deck: p.deck }))}>{p.label}</button>
                  ))}
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span className="text-zinc-500">Free resource:</span>
                  {t.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="link">{l.label}</a>)}
                </div>
              </Card>
            </div>
          );
        })}
      </div>
      <p className="mt-6 text-sm text-zinc-500">The first answer gets you the follow-up. The second answer gets you the offer. Topics and PDFs come from a LinkedIn post you saved; the answers here are written for Pyforge.</p>
    </>
  );
}
