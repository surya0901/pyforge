import { useEffect, useMemo, useState } from 'react';
import { PageTitle } from './ui';

type Point = { h: string; p: string };
type Source = [claim: string, source: string, date: string, url: string];
type Row = { company: string; role: string; score: number | null; kind: string; outcome: string; cat: string };
type Band = { band: string; applied: number; interview: number; assessment: number; rejected: number; waiting: number };
type Data = {
  updated: string; title: string; sub: string; notice: Point[]; changes: Point[];
  evidence: { group: string; items: Source[] }[]; opinion: Source[]; opinion_note: string; method: string;
  bands: Band[]; rows: Row[];
};

const CATS: { id: string; label: string }[] = [
  { id: 'applied', label: 'All applied' },
  { id: 'interview', label: 'Interview or offer' },
  { id: 'assessment', label: 'Assessment' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'waiting', label: 'No reply yet' },
  { id: 'none', label: 'Not applied' },
  { id: 'all', label: 'Everything' },
];
const TONE: Record<string, string> = {
  offer: 'text-emerald-300', interview: 'text-emerald-300', assessment: 'text-amber-300',
  rejected: 'text-rose-300', waiting: 'text-zinc-400', other: 'text-zinc-400', none: 'text-zinc-500',
};

function SourceLine({ s }: { s: Source }) {
  return (
    <li className="text-sm text-zinc-300">
      {s[0]} <a href={s[3]} target="_blank" rel="noreferrer" className="text-violet-300 hover:underline">{s[1]}</a>
      <span className="text-zinc-500">, {s[2]}</span>
    </li>
  );
}

export default function ResumeOutcomes() {
  const [d, setD] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [cat, setCat] = useState('applied');
  const [q, setQ] = useState('');
  useEffect(() => {
    fetch('./resume-outcomes.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j ? setD(j as Data) : setFailed(true)))
      .catch(() => setFailed(true));
  }, []);
  const rows = useMemo(() => {
    if (!d) return [];
    const s = q.trim().toLowerCase();
    return d.rows.filter((r) => {
      const inCat = cat === 'all' ? true : cat === 'applied' ? r.cat !== 'none' : cat === 'interview' ? r.cat === 'interview' || r.cat === 'offer' : cat === 'waiting' ? r.cat === 'waiting' || r.cat === 'other' : r.cat === cat;
      return inCat && (!s || `${r.company} ${r.role}`.toLowerCase().includes(s));
    });
  }, [d, cat, q]);
  if (failed) return <p className="text-zinc-400">The results file could not be loaded.</p>;
  if (!d) return <p className="text-zinc-500">Loading…</p>;
  return (
    <>
      <PageTitle sub={`${d.sub} Updated ${d.updated}.`}>{d.title}</PageTitle>
      <div className="mb-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-md border border-violet-500/40 bg-violet-500/5 p-5">
          <h2 className="mb-3 text-lg font-semibold text-zinc-100">What to change, most important first</h2>
          <ol className="space-y-3">
            {d.changes.map((c, i) => (
              <li key={c.h} className="flex gap-3">
                <span className="mt-0.5 w-5 shrink-0 text-right font-mono text-sm text-violet-300">{i + 1}</span>
                <div><p className="font-medium text-zinc-100">{c.h}</p><p className="text-sm text-zinc-400">{c.p}</p></div>
              </li>
            ))}
          </ol>
        </section>
        <section className="rounded-md border border-zinc-800 bg-zinc-900 p-5">
          <h2 className="mb-3 text-lg font-semibold text-zinc-100">What I notice</h2>
          <ul className="space-y-3">
            {d.notice.map((c) => (
              <li key={c.h}><p className="font-medium text-zinc-100">{c.h}</p><p className="text-sm text-zinc-400">{c.p}</p></li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold text-zinc-100">Score against result</h2>
        <div className="overflow-x-auto rounded-md border border-zinc-800">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900 text-left text-zinc-400">
              <tr><th className="px-3 py-2">Resume score</th><th className="px-3 py-2 text-right">Applied</th><th className="px-3 py-2 text-right">Interview</th><th className="px-3 py-2 text-right">Assessment</th><th className="px-3 py-2 text-right">Rejected</th><th className="px-3 py-2 text-right">No reply yet</th></tr>
            </thead>
            <tbody>
              {d.bands.map((b) => (
                <tr key={b.band} className="border-t border-zinc-800 text-zinc-300">
                  <td className="px-3 py-2">{b.band}</td><td className="px-3 py-2 text-right">{b.applied}</td>
                  <td className="px-3 py-2 text-right text-emerald-300">{b.interview}</td><td className="px-3 py-2 text-right text-amber-300">{b.assessment}</td>
                  <td className="px-3 py-2 text-right text-rose-300">{b.rejected}</td><td className="px-3 py-2 text-right">{b.waiting}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mb-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 text-lg font-semibold text-zinc-100">What the evidence says</h2>
          <p className="mb-3 text-sm text-zinc-500">Data and vendor documentation, with source and date.</p>
          {d.evidence.map((g) => (
            <div key={g.group} className="mb-4">
              <h3 className="mb-1 text-sm font-semibold text-zinc-200">{g.group}</h3>
              <ul className="list-disc space-y-1 pl-5">{g.items.map((s) => <SourceLine key={s[3]} s={s} />)}</ul>
            </div>
          ))}
        </div>
        <div>
          <h2 className="mb-1 text-lg font-semibold text-zinc-100">What recruiters say on Instagram</h2>
          <p className="mb-3 text-sm text-zinc-500">Opinion, not data. {d.opinion_note}</p>
          <ul className="list-disc space-y-1 pl-5">{d.opinion.map((s) => <SourceLine key={s[3]} s={s} />)}</ul>
          <p className="mt-6 text-sm text-zinc-500">{d.method}</p>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-100">Every resume and what happened</h2>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {CATS.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-md border px-2 py-1 text-xs ${cat === c.id ? 'border-violet-500/60 bg-violet-500/15 text-violet-200' : 'border-zinc-800 text-zinc-300 hover:border-zinc-600'}`}>{c.label}</button>
          ))}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search company or role" className="ml-auto w-56 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-sm text-zinc-200 placeholder:text-zinc-600" />
        </div>
        <p className="mb-2 text-xs text-zinc-500">{rows.length} rows</p>
        <div className="overflow-x-auto rounded-md border border-zinc-800">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900 text-left text-zinc-400">
              <tr><th className="px-3 py-2">Company</th><th className="px-3 py-2">Role</th><th className="px-3 py-2 text-right">Score</th><th className="px-3 py-2">Score kind</th><th className="px-3 py-2">Outcome</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.company}-${r.role}-${i}`} className="border-t border-zinc-800 text-zinc-300">
                  <td className="px-3 py-1.5">{r.company}</td><td className="px-3 py-1.5 text-zinc-400">{r.role}</td>
                  <td className="px-3 py-1.5 text-right font-mono">{r.score ?? 'none'}</td><td className="px-3 py-1.5 text-zinc-500">{r.kind}</td>
                  <td className={`px-3 py-1.5 ${TONE[r.cat] ?? ''}`}>{r.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
