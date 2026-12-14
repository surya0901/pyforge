import { Timer, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLocal, setLocal } from '../lib/storage';
import { Button, Card, PageTitle, SectionTitle } from './ui';

/**
 * Timed number sense. Quant firm OAs (Citadel, HRT, Jane Street, Optiver style), bank tests
 * (Goldman) and plenty of online assessments reward being quick and right on percents,
 * ratios, rates, counting and probability. Questions are generated fresh every round.
 */
type Topic = 'arith' | 'percent' | 'rates' | 'counting' | 'prob';
const TOPICS: { id: Topic; name: string }[] = [
  { id: 'arith', name: 'Mental math' },
  { id: 'percent', name: 'Percents and ratios' },
  { id: 'rates', name: 'Speed, time and work' },
  { id: 'counting', name: 'Counting' },
  { id: 'prob', name: 'Probability and expected value' },
];
const TOPIC_NAME = Object.fromEntries(TOPICS.map((t) => [t.id, t.name])) as Record<Topic, string>;

interface Q { topic: Topic; text: string; answer: number; how: string; unit?: string }
interface Round { at: number; mins: number; topic: Topic | 'all'; asked: number; right: number; byTopic: Partial<Record<Topic, [number, number]>> }
const LOG = 'pyforge.speed.v1';

const ri = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
const nCr = (n: number, r: number) => Math.round(fact(n) / (fact(r) * fact(n - r)));
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const frac = (a: number, b: number) => { const g = gcd(a, b); return `${a / g}/${b / g}`; };

const GEN: Record<Topic, (() => Q)[]> = {
  arith: [
    () => { const a = ri(12, 99), b = ri(11, 99); return { topic: 'arith', text: `${a} × ${b}`, answer: a * b, how: `Split one side: ${a} × ${b - (b % 10)} + ${a} × ${b % 10} = ${a * (b - (b % 10))} + ${a * (b % 10)}.` }; },
    () => { const a = ri(15, 35); return { topic: 'arith', text: `${a}²`, answer: a * a, how: `(${a - (a % 10)} + ${a % 10})² = ${(a - (a % 10)) ** 2} + 2 × ${a - (a % 10)} × ${a % 10} + ${(a % 10) ** 2}.` }; },
    () => { const b = ri(6, 19), q = ri(12, 60); return { topic: 'arith', text: `${b * q} ÷ ${b}`, answer: q, how: `${b} × ${q} = ${b * q}.` }; },
    () => { const a = ri(120, 980), b = ri(110, 890); return { topic: 'arith', text: `${a} + ${b} − ${Math.floor(b / 2)}`, answer: a + b - Math.floor(b / 2), how: 'Add first, then subtract, rounding to friendly numbers as you go.' }; },
    () => { const a = pick([0.25, 0.5, 0.75, 1.5, 2.5]), b = ri(4, 40) * 4; return { topic: 'arith', text: `${a} × ${b}`, answer: a * b, how: `${a} is ${a === 0.25 ? 'a quarter' : a === 0.5 ? 'a half' : a === 0.75 ? 'three quarters' : a === 1.5 ? 'one and a half' : 'two and a half'}, so scale ${b}.` }; },
  ],
  percent: [
    () => { const p = pick([5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 60, 75]), n = ri(2, 40) * 20; return { topic: 'percent', text: `What is ${p}% of ${n}?`, answer: (p * n) / 100, how: `10% of ${n} is ${n / 10}. Scale to ${p}%.` }; },
    () => { const a = ri(4, 20) * 10, p = pick([10, 20, 25, 40, 50, 60, 75]); const b = a * (1 + p / 100); return { topic: 'percent', text: `A price goes from ${a} to ${b}. What is the percent increase?`, answer: p, unit: '%', how: `Change ${b - a} divided by the start ${a}.` }; },
    () => { const c = ri(4, 20) * 10, p = pick([10, 20, 25, 30, 50]); const s = c * (1 + p / 100); return { topic: 'percent', text: `Bought for ${c}, sold for ${s}. Profit as a percent of cost?`, answer: p, unit: '%', how: `Profit ${s - c} over cost ${c}.` }; },
    () => { const a = ri(1, 4), b = ri(2, 5), k = ri(3, 12) * 10; const tot = (a + b) * k; return { topic: 'percent', text: `Split ${tot} in the ratio ${a}:${b}. How big is the larger share?`, answer: Math.max(a, b) * k, how: `${a + b} parts, each part is ${k}.` }; },
    () => { const p = pick([10, 20, 25, 50]), d = pick([10, 20, 25, 50]), n = 200; const v = n * (1 + p / 100) * (1 - d / 100); return { topic: 'percent', text: `${n} goes up ${p}%, then down ${d}%. What is it now?`, answer: Math.round(v * 100) / 100, how: `${n} × ${1 + p / 100} × ${1 - d / 100}. Up then down by percents does not cancel.` }; },
    () => { const part = ri(2, 9) * 3, whole = part * pick([2, 4, 5, 8, 10]); return { topic: 'percent', text: `${part} is what percent of ${whole}?`, answer: (part / whole) * 100, unit: '%', how: `${part} ÷ ${whole} = ${part / whole}.` }; },
  ],
  rates: [
    () => { const [a, b] = pick([[2, 3], [3, 6], [4, 12], [6, 12], [10, 15], [12, 24], [6, 3], [5, 20]]); return { topic: 'rates', text: `A finishes a job in ${a} hours, B in ${b} hours. Together, how many hours?`, answer: Math.round(((a * b) / (a + b)) * 100) / 100, how: `Add rates: 1/${a} + 1/${b} = ${frac(a + b, a * b)} job per hour, so ${a * b}/${a + b} hours.` }; },
    () => { const v = pick([40, 48, 60, 72, 80, 90]), m = pick([15, 20, 30, 45]); return { topic: 'rates', text: `You cover ${(v * m) / 60} km in ${m} minutes. Speed in km per hour?`, answer: v, how: `${m} minutes is ${m / 60} of an hour.` }; },
    () => { const v1 = pick([30, 40, 60]), v2 = v1 * 2; return { topic: 'rates', text: `Drive out at ${v1} km/h and back the same distance at ${v2} km/h. Average speed for the round trip?`, answer: (2 * v1 * v2) / (v1 + v2), how: `Not the plain average. Use total distance over total time: 2 × ${v1} × ${v2} / (${v1} + ${v2}).` }; },
    () => { const w = ri(3, 8), d = ri(4, 12), w2 = pick([2, 3, 4, 6].filter((x) => (w * d) % x === 0)) || 1; return { topic: 'rates', text: `${w} people build a wall in ${d} days. How many days for ${w2}?`, answer: Math.round(((w * d) / w2) * 100) / 100, how: `Total work is ${w * d} person days. Divide by ${w2}.` }; },
    () => { const a = pick([50, 60, 70]), b = pick([40, 50, 80]), gap = (a + b) * pick([1, 2, 3]); return { topic: 'rates', text: `Two trains ${gap} km apart head toward each other at ${a} and ${b} km/h. Hours until they meet?`, answer: gap / (a + b), how: `Closing speed is ${a + b} km/h.` }; },
  ],
  counting: [
    () => { const n = ri(5, 10), r = ri(2, Math.min(4, n - 1)); return { topic: 'counting', text: `How many ways to choose ${r} people from ${n}?`, answer: nCr(n, r), how: `${n} choose ${r} = ${n}! / (${r}! × ${n - r}!).` }; },
    () => { const n = ri(4, 7); return { topic: 'counting', text: `How many ways to line up ${n} different books?`, answer: fact(n), how: `${n}! because the first spot has ${n} options, then ${n - 1}, and so on.` }; },
    () => { const n = ri(5, 9), r = ri(2, 3); return { topic: 'counting', text: `A club of ${n} picks a president, then a VP${r === 3 ? ', then a treasurer' : ''}. How many ways?`, answer: fact(n) / fact(n - r), how: `Order matters: ${Array.from({ length: r }, (_, i) => n - i).join(' × ')}.` }; },
    () => { const w = pick(['LEVEL', 'BANANA', 'APPLE', 'COOKIE', 'BOOK']); const counts = [...w].reduce<Record<string, number>>((m, ch) => ({ ...m, [ch]: (m[ch] ?? 0) + 1 }), {}); const ans = fact(w.length) / Object.values(counts).reduce((p, c) => p * fact(c), 1); return { topic: 'counting', text: `How many distinct arrangements of the letters in ${w}?`, answer: ans, how: `${w.length}! divided by the factorial of each repeated letter's count.` }; },
    () => { const n = ri(3, 8); return { topic: 'counting', text: `How many subsets does a set of ${n} items have?`, answer: 2 ** n, how: `Each item is in or out: 2^${n}.` }; },
    () => { const n = ri(5, 12); return { topic: 'counting', text: `${n} people each shake hands with everyone else once. How many handshakes?`, answer: (n * (n - 1)) / 2, how: `${n} choose 2.` }; },
  ],
  prob: [
    () => { const s = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); const ways = 6 - Math.abs(7 - s); return { topic: 'prob', text: `Roll two fair dice. Probability the sum is ${s}? A fraction like 1/6 is fine.`, answer: ways / 36, how: `${ways} of the 36 outcomes give ${s}, so ${frac(ways, 36)}.` }; },
    () => { const n = ri(2, 5); return { topic: 'prob', text: `Flip ${n} fair coins. Probability of at least one head?`, answer: 1 - 1 / 2 ** n, how: `1 minus the chance of all tails: 1 − 1/${2 ** n}.` }; },
    () => { const r = ri(2, 6), b = ri(2, 6); return { topic: 'prob', text: `A bag has ${r} red and ${b} blue balls. Draw 2 without replacement. Probability both are red?`, answer: (r * (r - 1)) / ((r + b) * (r + b - 1)), how: `${r}/${r + b} × ${r - 1}/${r + b - 1} = ${frac(r * (r - 1), (r + b) * (r + b - 1))}.` }; },
    () => ({ topic: 'prob', text: 'Expected value of one roll of a fair six sided die?', answer: 3.5, how: '(1 + 2 + 3 + 4 + 5 + 6) / 6.' }),
    () => { const win = pick([10, 20, 30, 60]), p = pick([1, 2, 3]), cost = pick([2, 4, 5]); return { topic: 'prob', text: `A game costs ${cost} to play. You win ${win} with probability ${p}/6 and nothing otherwise. Expected profit per game?`, answer: Math.round(((win * p) / 6 - cost) * 100) / 100, how: `${win} × ${p}/6 − ${cost}.` }; },
    () => { const n = pick([2, 3, 4, 6]); return { topic: 'prob', text: `Expected number of rolls of a fair die until you first see a number from a fixed set of ${n} faces?`, answer: 6 / n, how: `Each roll hits with p = ${n}/6. Geometric: expected tries is 1/p.` }; },
    () => { const k = ri(1, 3); return { topic: 'prob', text: `Flip a fair coin 4 times. Probability of exactly ${k} heads?`, answer: nCr(4, k) / 16, how: `4 choose ${k} = ${nCr(4, k)} outcomes out of 16.` }; },
  ],
};

function make(topic: Topic | 'all'): Q {
  const t = topic === 'all' ? pick(TOPICS).id : topic;
  return pick(GEN[t])();
}

/** Accepts 12, 12.5, 12%, 3/8, 0.375, and answers within 1 percent (or 0.01) of the exact value. */
function parse(s: string): number | null {
  const t = s.trim().replace(/[%,\s]/g, '').replace(/^\$/, '');
  if (!t) return null;
  const m = t.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
const close = (got: number, want: number) => Math.abs(got - want) <= Math.max(0.01, Math.abs(want) * 0.01);

const fmt = (x: number) => (Number.isInteger(x) ? String(x) : String(Math.round(x * 10000) / 10000));

export default function SpeedRound() {
  const [topic, setTopic] = useState<Topic | 'all'>('all');
  const [mins, setMins] = useState(3);
  const [log, setLogState] = useState<Round[]>(() => getLocal(LOG, []));
  const [left, setLeft] = useState(0);
  const [q, setQ] = useState<Q | null>(null);
  const [input, setInput] = useState('');
  const [done, setDone] = useState<{ q: Q; given: string; ok: boolean }[]>([]);
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null);
  const timer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const running = left > 0;

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  useEffect(() => {
    if (left !== 0 || !q) return;
    // Time is up: save the round.
    const byTopic: Round['byTopic'] = {};
    for (const d of done) { const v = byTopic[d.q.topic] ?? [0, 0]; byTopic[d.q.topic] = [v[0] + (d.ok ? 1 : 0), v[1] + 1]; }
    const r: Round = { at: Date.now(), mins, topic, asked: done.length, right: done.filter((d) => d.ok).length, byTopic };
    const next = [...log, r].slice(-300);
    setLogState(next); setLocal(LOG, next); setQ(null);
  }, [left]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    setDone([]); setInput(''); setQ(make(topic)); setLeft(mins * 60);
    if (timer.current) clearInterval(timer.current);
    timer.current = window.setInterval(() => setLeft((s) => { if (s <= 1) { clearInterval(timer.current!); return 0; } return s - 1; }), 1000);
    setTimeout(() => inputRef.current?.focus(), 30);
  };
  const submit = (skip = false) => {
    if (!q || !running) return;
    const got = parse(input);
    const ok = !skip && got !== null && close(got, q.answer);
    setDone((d) => [...d, { q, given: skip ? 'skipped' : input, ok }]);
    setFlash(ok ? 'ok' : 'no'); setTimeout(() => setFlash(null), 350);
    setInput(''); setQ(make(topic));
  };

  const same = log.filter((r) => r.topic === topic && r.mins === mins);
  const best = same.length ? Math.max(...same.map((r) => r.right)) : 0;
  const weak = useMemo(() => {
    const agg: Partial<Record<Topic, [number, number]>> = {};
    for (const r of log.slice(-30)) for (const [t, v] of Object.entries(r.byTopic) as [Topic, [number, number]][]) { const a = agg[t] ?? [0, 0]; agg[t] = [a[0] + v[0], a[1] + v[1]]; }
    return TOPICS.map((t) => ({ ...t, right: agg[t.id]?.[0] ?? 0, asked: agg[t.id]?.[1] ?? 0 })).filter((t) => t.asked >= 3).sort((a, b) => a.right / a.asked - b.right / b.asked);
  }, [log]);
  const lastRound = !running && done.length > 0 ? done : null;
  const cls = 'rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[15px] text-zinc-200 outline-none focus:border-violet-500';

  return (
    <div>
      <PageTitle sub="Online assessments are timed, so speed with accuracy wins. Quant firms and banks test this directly with mental math, percents, rates, counting and probability. A few short rounds a week keep it sharp. Fractions like 3/8, decimals and percents are all accepted, within 1 percent.">Speed round</PageTitle>

      {!running && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center gap-3">
            <select value={topic} onChange={(e) => setTopic(e.target.value as Topic | 'all')} className={cls} aria-label="Topic">
              <option value="all">All topics mixed</option>
              {TOPICS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select value={mins} onChange={(e) => setMins(Number(e.target.value))} className={cls} aria-label="Minutes">
              {[1, 3, 5, 8].map((m) => <option key={m} value={m}>{m} minute{m > 1 ? 's' : ''}</option>)}
            </select>
            <Button onClick={start}><Zap size={15} />Start round</Button>
            <span className="tnum text-sm text-zinc-500">{best ? `Your best here: ${best} right` : 'No rounds at this setting yet'}</span>
          </div>
        </Card>
      )}

      {running && q && (
        <Card className={`p-6 transition-colors ${flash === 'ok' ? 'border-emerald-500/60' : flash === 'no' ? 'border-rose-500/60' : ''}`}>
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="text-violet-300">{TOPIC_NAME[q.topic]}</span>
            <span className={`tnum flex items-center gap-1 ${left <= 15 ? 'text-rose-300' : 'text-zinc-300'}`}><Timer size={14} />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
          </div>
          <p className="text-[26px] font-semibold leading-snug text-zinc-100">{q.text}</p>
          <div className="mt-5 flex items-center gap-2">
            <input ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} inputMode="decimal" aria-label="Your answer"
              onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
              className="tnum w-48 rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-lg text-zinc-100 outline-none focus:border-violet-500" placeholder={q.unit === '%' ? 'percent' : 'answer'} />
            <Button onClick={() => submit()}>Enter</Button>
            <Button variant="ghost" onClick={() => submit(true)}>Skip</Button>
            <span className="tnum ml-auto text-sm text-zinc-400">{done.filter((d) => d.ok).length} right of {done.length}</span>
          </div>
        </Card>
      )}

      {lastRound && (
        <Card className="mt-6 p-5">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{lastRound.filter((d) => d.ok).length} right of {lastRound.length}</span>}>Round review</SectionTitle>
          {lastRound.some((d) => !d.ok) ? (
            <ul className="space-y-3">
              {lastRound.filter((d) => !d.ok).map((d, i) => (
                <li key={i} className="text-[15px]">
                  <p className="text-zinc-200">{d.q.text}</p>
                  <p className="text-sm text-zinc-400">You said <span className="text-rose-300">{d.given || 'nothing'}</span>, answer <span className="text-emerald-300">{fmt(d.q.answer)}{d.q.unit ?? ''}</span>. {d.q.how}</p>
                </li>
              ))}
            </ul>
          ) : <p className="text-emerald-300">Every answer right. Try a longer round or a harder topic.</p>}
        </Card>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <SectionTitle>Recent rounds</SectionTitle>
          {log.length ? (
            <ul className="space-y-1 text-sm">
              {log.slice(-8).reverse().map((r) => (
                <li key={r.at} className="tnum flex justify-between text-zinc-300">
                  <span>{new Date(r.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · {r.topic === 'all' ? 'Mixed' : TOPIC_NAME[r.topic]} · {r.mins} min</span>
                  <span>{r.right} of {r.asked}{r.asked ? ` · ${Math.round((r.right / r.asked) * 100)}%` : ''}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-zinc-500">Your rounds show up here.</p>}
        </Card>
        <Card className="p-5">
          <SectionTitle>Weakest topics</SectionTitle>
          {weak.length ? (
            <ul className="space-y-1 text-sm">
              {weak.map((t) => <li key={t.id} className="tnum flex justify-between text-zinc-300"><button className="hover:underline" onClick={() => setTopic(t.id)}>{t.name}</button><span>{Math.round((t.right / t.asked) * 100)}% of {t.asked}</span></li>)}
            </ul>
          ) : <p className="text-sm text-zinc-500">After a few rounds, the topics you miss most show here. Tap one to practice it alone.</p>}
        </Card>
      </div>
    </div>
  );
}

