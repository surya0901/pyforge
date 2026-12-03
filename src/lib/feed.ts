/**
 * The open-roles feed, from wherever this copy can reach it:
 *  1. surya0901.github.io (the GitHub Pages copy, and any normal browser)
 *  2. the artifact database, refreshed hourly by the job alert agent (claude.ai copy,
 *     whose pages cannot fetch other sites)
 *  3. a snapshot bundled with the claude.ai copy when it was published
 * The newest one wins.
 */
import { getDB } from './cloud';

export interface FeedPayload { generatedAt: string; jobs: any[] } // eslint-disable-line @typescript-eslint/no-explicit-any
export const FEED_URL = /github\.io$/.test(location.hostname)
  ? `${location.origin}/swe-job-tracker/data/apply-feed.json`
  : 'https://surya0901.github.io/swe-job-tracker/data/apply-feed.json';

const fromUrl = (url: string) =>
  fetch(url, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d) => (d?.jobs ? (d as FeedPayload) : null)).catch(() => null);

async function fromDb(): Promise<FeedPayload | null> {
  const db = await getDB();
  if (!db) return null;
  try {
    const meta = await db.doc('pyforge/feed').get();
    const m = meta.exists ? meta.data() : undefined;
    if (!m?.parts || !m.generatedAt) return null;
    const parts = await Promise.all(Array.from({ length: Number(m.parts) }, (_, i) => db.doc(`pyforge/feed${i}`).get()));
    const jobs = parts.flatMap((p) => (p.exists ? JSON.parse(String(p.data()?.jobs ?? '[]')) : []));
    return jobs.length ? { generatedAt: String(m.generatedAt), jobs } : null;
  } catch {
    return null;
  }
}

/** Fresh finds from the scout agents (web, LinkedIn, Handshake), written to 'pyforge/scout'. */
async function scoutFinds(): Promise<any[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const db = await getDB();
  if (!db) return [];
  try {
    const s = await db.doc('pyforge/scout').get();
    const list = s.exists ? JSON.parse(String(s.data()?.json ?? '[]')) : [];
    const now = Date.now();
    return (Array.isArray(list) ? list : [])
      .filter((f) => f?.company && f?.title && /^https?:/.test(f?.url ?? '') && (!f.found || now - Date.parse(f.found) < 45 * 86400000))
      .map((f) => {
        const posted = f.posted && !Number.isNaN(Date.parse(f.posted)) ? new Date(f.posted).toISOString() : undefined;
        return {
          id: `scout:${f.url}`, company: f.company, title: f.title, location: f.location ?? '', url: f.url, posted,
          ageDays: posted ? Math.floor((now - Date.parse(posted)) / 86400000) : undefined,
          tier: f.tier ?? 'other', jobType: f.jobType === 'internship' ? 'internship' : 'full_time', isNJ: Boolean(f.isNJ ?? /\bNJ\b|New Jersey/i.test(f.location ?? '')),
          programType: f.programType, family: f.family ?? 'swe', found: f.found ?? null, postedKnown: Boolean(posted),
          onLists: f.onLists ?? false, direct: true, agent: true, via: f.via, note: f.note,
        };
      });
  } catch {
    return [];
  }
}

const key = (j: { url?: string; company?: string; title?: string }) => [String(j.url ?? '').split('?')[0].replace(/\/$/, '').toLowerCase(), `${j.company}|${j.title}`.toLowerCase().replace(/[^a-z0-9|]/g, '')];

let cache: Promise<FeedPayload | null> | null = null;
export function loadFeed(): Promise<FeedPayload | null> {
  cache ??= Promise.all([fromUrl(FEED_URL), fromDb(), fromUrl('./apply-feed.json'), scoutFinds()]).then(([a, b, c, scout]) => {
    const best = [a, b, c].filter((x): x is FeedPayload => Boolean(x)).sort((x, y) => y.generatedAt.localeCompare(x.generatedAt))[0] ?? null;
    if (!scout.length) return best;
    const seen = new Set((best?.jobs ?? []).flatMap(key));
    const extra = scout.filter((j) => !key(j).some((k) => seen.has(k)));
    return { generatedAt: best?.generatedAt ?? new Date().toISOString(), jobs: [...extra, ...(best?.jobs ?? [])] };
  });
  return cache;
}
