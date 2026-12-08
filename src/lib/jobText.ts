/**
 * Full job descriptions (for the Copy JD button) and whether each role is also posted on LinkedIn.
 *
 *  - Descriptions live in ./jd/0.json .. ./jd/15.json (job id to text), split by a hash of the id so
 *    no single file is huge. Both copies ship them; the GitHub copy can also read the tracker's full
 *    postings file, and the claude.ai copy has the hourly new roles' text from the database.
 *  - LinkedIn status lives in ./jd/meta.json (role key to 1 or 0) and, in the claude.ai copy, the
 *    'pyforge/linkedin' database doc, which the background check keeps adding to.
 */
import { getDB } from './cloud';
import { deltaPostings, roleKey } from './feed';
import { loadPostings } from './tailor/support';

export const SHARDS = 16;
/** FNV-1a over UTF-16 code units; scripts/jd-shard.py uses the same hash. */
export function shardOf(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % SHARDS;
}

const shards = new Map<number, Promise<Record<string, string>>>();
const loaded: Record<string, string> = {};
function shard(n: number): Promise<Record<string, string>> {
  let p = shards.get(n);
  if (!p) {
    p = fetch(`./jd/${n}.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((d: Record<string, string>) => { Object.assign(loaded, d); return d; });
    shards.set(n, p);
  }
  return p;
}
/** Fetch every description file in the background, one at a time, so Copy works at once later. */
let warming = false;
export function warmDescriptions() {
  if (warming) return;
  warming = true;
  (async () => { for (let n = 0; n < SHARDS; n++) await shard(n); })();
}

interface JobRef { id: string; alsoIds?: string[] }
const ids = (j: JobRef) => [j.id, ...(j.alsoIds ?? [])];
/** The description if it's already in memory (no waiting), else null. */
export function descriptionNow(j: JobRef): string | null {
  for (const id of ids(j)) { const t = loaded[id] ?? deltaPostings[id]; if (t) return t; }
  return null;
}
export async function description(j: JobRef): Promise<string | null> {
  const now = descriptionNow(j);
  if (now) return now;
  for (const id of ids(j)) { const t = (await shard(shardOf(id)))[id]; if (t) return t; }
  const all = await loadPostings();
  for (const id of ids(j)) if (all[id]) return all[id];
  return null;
}

function execCopy(text: string): boolean {
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}
/**
 * Copies the role's description. Returns 'copied', 'missing' (no text for this role yet) or the text
 * itself when the browser blocked the clipboard, so the page can show it for a manual copy.
 */
export async function copyDescription(j: JobRef): Promise<'copied' | 'missing' | { text: string }> {
  const now = descriptionNow(j);
  if (now) {
    // Still inside the click, so both ways of writing to the clipboard are allowed.
    try { await navigator.clipboard.writeText(now); return 'copied'; } catch { /* blocked in this frame */ }
    return execCopy(now) ? 'copied' : { text: now };
  }
  const textP = description(j);
  // A pending clipboard item keeps the click's permission while the file loads.
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': textP.then((t) => { if (!t) throw new Error('missing'); return new Blob([t], { type: 'text/plain' }); }) })]);
      return 'copied';
    } catch { /* fall through */ }
  }
  const t = await textP;
  if (!t) return 'missing';
  try { await navigator.clipboard.writeText(t); return 'copied'; } catch { /* blocked */ }
  return execCopy(t) ? 'copied' : { text: t };
}

// ---------- LinkedIn ----------
export type OnLinkedIn = boolean | null; // null: not checked yet
let liP: Promise<Map<string, boolean>> | null = null;
export function loadLinkedIn(): Promise<Map<string, boolean>> {
  liP ??= (async () => {
    const map = new Map<string, boolean>();
    const add = (o: unknown) => { if (o && typeof o === 'object') for (const [k, v] of Object.entries(o as Record<string, unknown>)) if (v === 0 || v === 1) map.set(k, v === 1); };
    const bundled = await fetch('./jd/meta.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
    add(bundled?.li);
    try {
      const db = await getDB();
      if (db) {
        const s = await db.doc('pyforge/linkedin').get();
        const d = s.exists ? s.data() : undefined;
        if (d?.json) add(JSON.parse(String(d.json))); // the background check writes here between republishes
      }
    } catch { /* bundled copy only */ }
    return map;
  })();
  return liP;
}
/** A scout find that links to LinkedIn is on LinkedIn; otherwise whatever the check found. */
export function linkedInOf(j: { company: string; title: string; url?: string; via?: string }, map: Map<string, boolean> | null): OnLinkedIn {
  if (/linkedin\.com\/jobs/i.test(j.url ?? '') || /linkedin/i.test(j.via ?? '')) return true;
  const v = map?.get(roleKey(j.company, j.title));
  return v ?? null;
}
