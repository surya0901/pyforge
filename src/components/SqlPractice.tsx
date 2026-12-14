import { Check, Database, Play, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SQL_DATA, SQL_PROBLEMS, SQL_SCHEMA, SQL_TABLES, type SqlProblem } from '../data/sql';
import { getLocal, setLocal } from '../lib/storage';
import { runSql, warmUp, type SqlResult } from '../lib/pyrunner';
import { Button, Card, PageTitle, SectionTitle } from './ui';

interface SqlState { solved?: boolean; solo?: boolean; tries: number; helped?: boolean; query?: string; at?: number }
const KEY = 'pyforge.sql.v1';
const LEVEL: Record<SqlProblem['level'], string> = { easy: 'text-emerald-300', medium: 'text-amber-300', hard: 'text-rose-300' };

function Rows({ cols, rows, max = 15 }: { cols?: string[]; rows?: unknown[][]; max?: number }) {
  if (!cols?.length) return <p className="text-sm text-zinc-500">No columns came back.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="text-sm">
        <thead><tr>{cols.map((c, i) => <th key={i} className="border-b border-zinc-800 px-3 py-1 text-left font-medium text-zinc-400">{c}</th>)}</tr></thead>
        <tbody>
          {(rows ?? []).slice(0, max).map((r, i) => (
            <tr key={i}>{r.map((v, k) => <td key={k} className="tnum border-b border-zinc-900 px-3 py-1 font-mono text-zinc-200">{v === null ? <span className="text-zinc-600">NULL</span> : String(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {(rows?.length ?? 0) > max && <p className="mt-1 text-xs text-zinc-500">{rows!.length - max} more rows not shown.</p>}
    </div>
  );
}

export default function SqlPractice() {
  const [state, setState] = useState<Record<string, SqlState>>(() => getLocal(KEY, {}));
  const [sel, setSel] = useState<string>(() => SQL_PROBLEMS.find((p) => !getLocal<Record<string, SqlState>>(KEY, {})[p.id]?.solved)?.id ?? SQL_PROBLEMS[0].id);
  const p = SQL_PROBLEMS.find((x) => x.id === sel)!;
  const [query, setQuery] = useState('');
  const [res, setRes] = useState<SqlResult | null>(null);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState<'none' | 'hint' | 'solution'>('none');

  useEffect(() => { warmUp().catch(() => {}); }, []);
  useEffect(() => { setQuery(state[sel]?.query ?? ''); setRes(null); setChecked(false); setShow('none'); }, [sel]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = (id: string, patch: Partial<SqlState>) => setState((s) => {
    const next = { ...s, [id]: { ...s[id], ...patch, tries: patch.tries ?? s[id]?.tries ?? 0 } };
    setLocal(KEY, next);
    return next;
  });

  const exec = async (check: boolean) => {
    if (!query.trim()) return;
    setBusy(true);
    const r = await runSql({ schema: SQL_SCHEMA, data: SQL_DATA, query, ref: check ? p.solution : undefined, ordered: p.ordered });
    setBusy(false); setRes(r); setChecked(check);
    const prev = state[p.id];
    if (check) {
      const solved = !!r.ok;
      save(p.id, { tries: (prev?.tries ?? 0) + 1, query, at: Date.now(), solved: prev?.solved || solved, solo: prev?.solo || (solved && !prev?.helped) });
    } else save(p.id, { query });
  };
  const reveal = (what: 'hint' | 'solution') => { setShow(what); save(p.id, { helped: true }); };

  const solvedN = SQL_PROBLEMS.filter((x) => state[x.id]?.solved).length;
  const soloN = SQL_PROBLEMS.filter((x) => state[x.id]?.solo).length;
  const why = useMemo(() => {
    if (!res || !checked || res.ok || res.error) return null;
    const mine = res.rows?.length ?? 0, want = res.refRows?.length ?? 0;
    if ((res.cols?.length ?? 0) !== (res.refCols?.length ?? 0)) return `You returned ${res.cols?.length ?? 0} column${res.cols?.length === 1 ? '' : 's'}, the answer has ${res.refCols?.length ?? 0}: ${p.columns.join(', ')}.`;
    if (p.ordered && res.sameSet) return 'Right rows, wrong order. Check your ORDER BY, including the tie breaker.';
    if (mine !== want) return `You returned ${mine} row${mine === 1 ? '' : 's'}, the answer has ${want}. Check your filters and joins.`;
    return 'Same number of rows, but some values differ. Compare your rows with the question again, column by column.';
  }, [res, checked, p]);

  return (
    <div>
      <PageTitle sub="SQL comes up in new grad screens more than people expect: joins, GROUP BY, HAVING and window functions. Write real queries on a small company database. They run in your browser and get checked against the right rows. Try each one on your own first. Using the hint or the answer still counts as solved, just not solved on your own.">SQL practice</PageTitle>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card className="h-fit p-4">
          <SectionTitle aside={<span className="tnum text-sm text-zinc-400">{solvedN}/{SQL_PROBLEMS.length}</span>}>Problems</SectionTitle>
          <p className="-mt-1 mb-3 text-sm text-zinc-500">{soloN} solved on your own</p>
          <ul className="space-y-0.5">
            {SQL_PROBLEMS.map((x, i) => (
              <li key={x.id}>
                <button onClick={() => setSel(x.id)} className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[15px] ${sel === x.id ? 'bg-zinc-950 font-semibold text-zinc-100' : 'text-zinc-300 hover:text-zinc-100'}`}>
                  <span className="tnum w-5 text-sm text-zinc-500">{i + 1}</span>
                  <span className="flex-1">{x.title}</span>
                  {state[x.id]?.solved ? <Check size={15} className={state[x.id]?.solo ? 'text-emerald-400' : 'text-amber-300'} /> : <span className={`text-xs ${LEVEL[x.level]}`}>{x.level}</span>}
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-zinc-500">Green check: solved on your own. Amber: solved after a hint or the answer.</p>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <div className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="font-medium text-violet-300">{p.topic}</span>
              <span className={LEVEL[p.level]}>{p.level[0].toUpperCase() + p.level.slice(1)}</span>
              {p.leetcode && <a className="text-zinc-400 hover:text-zinc-100 hover:underline" href={`https://leetcode.com/problems/${p.leetcode.slug}/`} target="_blank" rel="noreferrer">Like LeetCode {p.leetcode.n}</a>}
            </div>
            <h2 className="text-[26px] font-semibold leading-tight text-zinc-100">{p.title}</h2>
            <p className="mt-2 text-zinc-200">{p.prompt}</p>
            <p className="mt-2 text-sm text-zinc-500">Columns to return: <span className="font-mono text-zinc-300">{p.columns.join(', ')}</span>{p.ordered ? ' · order matters' : ' · any order'}</p>
            <details className="mt-3 text-sm">
              <summary className="flex cursor-pointer items-center gap-1.5 text-zinc-300"><Database size={14} />Tables</summary>
              <ul className="mt-2 space-y-1 font-mono text-zinc-400">{SQL_TABLES.map((t) => <li key={t.name}><span className="text-zinc-200">{t.name}</span>({t.cols})</li>)}</ul>
              <p className="mt-2 text-zinc-500">Peek at the data any time with a query like SELECT * FROM employees and Run.</p>
            </details>
          </Card>

          <Card className="p-5">
            <textarea value={query} onChange={(e) => setQuery(e.target.value)} rows={7} spellCheck={false} aria-label="Your SQL query"
              onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); exec(true); } }}
              placeholder="SELECT ..."
              className="w-full resize-y rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-[14px] text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-violet-500" />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button onClick={() => exec(true)} disabled={busy || !query.trim()}><Check size={15} />{busy ? 'Running…' : 'Check'}</Button>
              <Button variant="subtle" onClick={() => exec(false)} disabled={busy || !query.trim()}><Play size={15} />Run</Button>
              <Button variant="ghost" onClick={() => reveal('hint')}>Hint</Button>
              <Button variant="ghost" onClick={() => reveal('solution')}>Show answer</Button>
              {query && <Button variant="ghost" onClick={() => { setQuery(''); setRes(null); }}><RotateCcw size={14} />Clear</Button>}
              <span className="ml-auto text-xs text-zinc-500">Ctrl or Cmd Enter checks</span>
            </div>
            {show !== 'none' && (
              <div className="mt-3 rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm">
                <p className="text-zinc-300">{p.hint}</p>
                {show === 'solution' && <pre className="mt-2 whitespace-pre-wrap font-mono text-[13px] text-violet-200">{p.solution}</pre>}
              </div>
            )}
          </Card>

          {res && (
            <Card className="p-5">
              {res.loadError || res.timeout ? <p className="text-rose-300">{res.loadError ?? 'That query took too long. Look for a join without an ON condition.'}</p>
                : res.error ? <><p className="font-medium text-rose-300">The query did not run</p><p className="mt-1 font-mono text-sm text-zinc-300">{res.error}</p></>
                : (
                  <>
                    {checked && (res.ok
                      ? <p className="mb-3 font-semibold text-emerald-300">Correct. {state[p.id]?.solo ? 'Solved on your own.' : 'Next time, try it without the hint.'}</p>
                      : <p className="mb-3 font-semibold text-amber-200">Not yet. {why}</p>)}
                    <p className="mb-1 text-sm text-zinc-500">Your rows ({res.rows?.length ?? 0})</p>
                    <Rows cols={res.cols} rows={res.rows} />
                    {checked && !res.ok && show === 'solution' && <><p className="mb-1 mt-4 text-sm text-zinc-500">Expected rows ({res.refRows?.length ?? 0})</p><Rows cols={res.refCols} rows={res.refRows} /></>}
                  </>
                )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
