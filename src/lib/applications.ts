/**
 * Every job application in one place: ones you mark in pyforge, ones you move in
 * the SWE job tracker, and ones Claude finds in your Gmail (confirmations, OAs,
 * interviews, rejections, offers).
 *
 * Storage: localStorage always. On the claude.ai copy it is also mirrored to the
 * artifact's private database (doc "pyforge/portal"), so it follows you across
 * devices. On surya0901.github.io it is two-way linked to the job tracker, which
 * shares this browser storage.
 */
import { getDB } from './cloud';
import { TRACKER_KEY } from './trackerSync';

export type AppStatus = 'applied' | 'oa' | 'interview' | 'offer' | 'rejected';
export type AppSource = 'pyforge' | 'tracker' | 'email' | 'manual';
export const STATUS_LABEL: Record<AppStatus, string> = { applied: 'Applied', oa: 'OA', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' };
export const STATUSES: AppStatus[] = ['applied', 'oa', 'interview', 'offer', 'rejected'];
const RANK: Record<AppStatus, number> = { applied: 0, oa: 1, interview: 2, offer: 3, rejected: 3 };

export interface AppEvent { at: string; status: AppStatus; note?: string; source: AppSource; threadId?: string }
export interface Application {
  id: string;
  company: string;
  title: string;
  status: AppStatus;
  jobType: 'internship' | 'full_time' | 'unknown';
  appliedAt: string;
  updatedAt: string;
  source: AppSource;
  url?: string;
  jobId?: string; // tracker / feed job id
  jobIds?: string[]; // other postings of the same role marked applied (another list or source)
  location?: string;
  isNJ?: boolean;
  events: AppEvent[];
}
export interface PortalData { apps: Record<string, Application>; processed: Record<string, string>; lastEmailSync?: string }

const KEY = 'pyforge.portal.v1';
const DB_DOC = 'pyforge/portal';

export const normCompany = (s: string) =>
  String(s ?? '').toLowerCase().replace(/&/g, 'and').replace(/\b(inc|llc|corp|corporation|co|company|group|holdings|the|plc|ltd|na|n\.a\.)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
export const coreTitle = (t: string) =>
  String(t ?? '').toLowerCase().replace(/^new grad( 20\d\d)?:\s*/, '').replace(/\b(19|20)\d\d\b/g, '').split(/\s[-–|]\s|[([]/)[0].replace(/[^a-z0-9]/g, '');

function load(): PortalData {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { apps: d.apps ?? {}, processed: d.processed ?? {}, lastEmailSync: d.lastEmailSync };
  } catch {
    return { apps: {}, processed: {} };
  }
}

let data: PortalData = load();
const listeners = new Set<() => void>();
let dbTimer: ReturnType<typeof setTimeout> | undefined;

export const portal = () => data;
export function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function commit(next: PortalData, { mirror = true } = {}) {
  data = next;
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage full */ }
  listeners.forEach((f) => f());
  if (mirror) {
    clearTimeout(dbTimer);
    dbTimer = setTimeout(async () => {
      const db = await getDB();
      try { await db?.doc(DB_DOC).set({ json: JSON.stringify(data), at: new Date().toISOString() }); } catch { /* offline: next change retries */ }
    }, 1500);
  }
}

function mergeData(a: PortalData, b: PortalData): PortalData {
  const apps = { ...a.apps };
  for (const [id, x] of Object.entries(b.apps)) if (!apps[id] || apps[id].updatedAt < x.updatedAt) apps[id] = x;
  const last = [a.lastEmailSync, b.lastEmailSync].filter(Boolean).sort().pop();
  return { apps, processed: { ...a.processed, ...b.processed }, lastEmailSync: last };
}

/** Pull the cross-device copy (claude.ai only) and merge it in. */
export async function syncFromCloud() {
  const db = await getDB();
  if (!db) return false;
  try {
    const snap = await db.doc(DB_DOC).get();
    const raw = snap.exists ? (snap.data()?.json as string | undefined) : undefined;
    if (raw) commit(mergeData(data, JSON.parse(raw)));
    return true;
  } catch {
    return false;
  }
}

/** True when this application covers the posting, by its main id or another posting's id. */
export function hasJobId(a: Application, jobId: string): boolean {
  return a.jobId === jobId || (a.jobIds ?? []).includes(jobId);
}

function findMatch(company: string, title: string, jobId?: string): Application | undefined {
  const apps = Object.values(data.apps);
  if (jobId) { const m = apps.find((a) => hasJobId(a, jobId)); if (m) return m; }
  const c = normCompany(company);
  const t = coreTitle(title);
  const same = apps.filter((a) => normCompany(a.company) === c);
  if (!same.length) return undefined;
  if (t) {
    const exact = same.find((a) => coreTitle(a.title) === t);
    if (exact) return exact;
    const loose = same.find((a) => coreTitle(a.title) && (coreTitle(a.title).includes(t) || t.includes(coreTitle(a.title))));
    if (loose) return loose;
  }
  // No usable title (e.g. "Your application to Deloitte"): if exactly one open application
  // exists at that company, it's that one. Otherwise we can't tell, so caller creates a new one.
  const open = same.filter((a) => a.status !== 'rejected' && a.status !== 'offer');
  if (!t && open.length === 1) return open[0];
  if (!t && same.length === 1) return same[0];
  return undefined;
}

export interface Upsert {
  company: string; title?: string; status: AppStatus; at?: string; source: AppSource;
  jobType?: Application['jobType']; url?: string; jobId?: string; location?: string; isNJ?: boolean; note?: string; threadId?: string;
}

/** Add an application or move an existing one forward. Never moves backwards (except to rejected). */
export function upsert(u: Upsert, { save = true } = {}): Application {
  const at = u.at ?? new Date().toISOString();
  let existing = findMatch(u.company, u.title ?? '', u.jobId);
  // A new posting never folds into a closed application (rejected or offer) for a different posting.
  if (existing && u.jobId && existing.jobId && !hasJobId(existing, u.jobId) && (existing.status === 'rejected' || existing.status === 'offer')) existing = undefined;
  const ev: AppEvent = { at, status: u.status, note: u.note, source: u.source, threadId: u.threadId };
  let app: Application;
  if (!existing) {
    const id = `${normCompany(u.company)}-${coreTitle(u.title ?? '') || 'role'}-${Date.parse(at) || Date.now()}`;
    app = {
      id, company: u.company.trim(), title: (u.title ?? '').trim() || 'Role not named in email', status: u.status,
      jobType: u.jobType ?? 'unknown', appliedAt: at, updatedAt: at, source: u.source, url: u.url, jobId: u.jobId,
      location: u.location, isNJ: u.isNJ, events: [ev],
    };
  } else {
    app = { ...existing, events: [...existing.events] };
    if (u.threadId && app.events.some((e) => e.threadId === u.threadId && e.status === u.status)) return existing;
    const forward = RANK[u.status] > RANK[app.status] || (u.status === 'rejected' && app.status !== 'offer') || (u.status === 'offer');
    if (forward) { app.status = u.status; app.updatedAt = at > app.updatedAt ? at : new Date().toISOString(); }
    if (u.status === 'applied' && at < app.appliedAt) app.appliedAt = at;
    if (!app.title || app.title === 'Role not named in email') app.title = u.title?.trim() || app.title;
    app.jobId ??= u.jobId; app.url ??= u.url; app.location ??= u.location;
    // Same role from another list with its own id: remember that id too so the opening leaves the list.
    if (u.jobId && !hasJobId(app, u.jobId)) { app.jobIds = [...(app.jobIds ?? []), u.jobId]; app.updatedAt = new Date().toISOString(); }
    if (app.jobType === 'unknown' && u.jobType) app.jobType = u.jobType;
    app.isNJ ||= u.isNJ;
    app.events.push(ev);
    app.events.sort((a, b) => a.at.localeCompare(b.at));
  }
  if (save) {
    commit({ ...data, apps: { ...data.apps, [app.id]: app } });
    writeTrackerStatus(app);
  } else data = { ...data, apps: { ...data.apps, [app.id]: app } };
  return app;
}

export function setStatus(id: string, status: AppStatus) {
  const a = data.apps[id];
  if (!a) return;
  const now = new Date().toISOString();
  const app = { ...a, status, updatedAt: now, events: [...a.events, { at: now, status, source: 'manual' as const }] };
  commit({ ...data, apps: { ...data.apps, [id]: app } });
  writeTrackerStatus(app);
}
export function removeApp(id: string) {
  const apps = { ...data.apps };
  delete apps[id];
  commit({ ...data, apps });
}
export function markProcessed(entries: Record<string, string>, lastEmailSync?: string) {
  commit({ ...data, processed: { ...data.processed, ...entries }, lastEmailSync: lastEmailSync ?? data.lastEmailSync });
}
/** Save after a batch of upsert(..., {save:false}). */
export function flush() { commit({ ...data }); for (const a of Object.values(data.apps)) writeTrackerStatus(a); }

// ---- link with the SWE job tracker (same browser storage on surya0901.github.io) ----

const TRACKER_STATUS: Record<AppStatus, string> = { applied: 'Applied', oa: 'OA', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' };
const FROM_TRACKER: Record<string, AppStatus> = { Applied: 'applied', OA: 'oa', Interview: 'interview', Offer: 'offer', Rejected: 'rejected' };

function writeTrackerStatus(app: Application) {
  if (!app.jobId) return;
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    const d = raw ? JSON.parse(raw) : { overrides: {}, customJobs: [] };
    d.overrides ??= {};
    const prev = d.overrides[app.jobId];
    if (prev?.status === TRACKER_STATUS[app.status]) return;
    d.overrides[app.jobId] = { notes: '', ...prev, status: TRACKER_STATUS[app.status], appliedAt: prev?.appliedAt ?? app.appliedAt, updatedAt: new Date().toISOString(), source: prev?.source ?? 'pyforge' };
    localStorage.setItem(TRACKER_KEY, JSON.stringify(d));
  } catch { /* tracker storage unavailable */ }
}

export interface FeedLite { id: string; company: string; title: string; url: string; location?: string; jobType?: 'internship' | 'full_time'; isNJ?: boolean }

/** Bring in what was moved in the tracker (needs the feed to name the job). */
export function importFromTracker(feed: FeedLite[]) {
  let raw: { overrides?: Record<string, { status: string; appliedAt?: string; updatedAt?: string }> } = {};
  try { raw = JSON.parse(localStorage.getItem(TRACKER_KEY) ?? '{}'); } catch { return; }
  const byId = new Map(feed.map((j) => [j.id, j]));
  let changed = false;
  for (const [jobId, o] of Object.entries(raw.overrides ?? {})) {
    const status = FROM_TRACKER[o?.status];
    if (!status) continue;
    const existing = Object.values(data.apps).find((a) => hasJobId(a, jobId));
    if (existing && (existing.status === status || RANK[existing.status] > RANK[status])) continue;
    const job = byId.get(jobId);
    if (!existing && !job) continue;
    upsert({ company: job?.company ?? existing!.company, title: job?.title ?? existing!.title, status, at: o.updatedAt ?? o.appliedAt, source: 'tracker', jobId, url: job?.url, location: job?.location, jobType: job?.jobType, isNJ: job?.isNJ }, { save: false });
    changed = true;
  }
  if (changed) commit({ ...data });
}

// ---- numbers for Stats ----

export function funnel(apps = Object.values(data.apps)) {
  const reached = (s: AppStatus) => apps.filter((a) => a.events.some((e) => e.status === s) || a.status === s).length;
  const total = apps.length;
  const oa = reached('oa');
  const interview = reached('interview');
  const offer = reached('offer');
  const rejected = apps.filter((a) => a.status === 'rejected').length;
  const responded = apps.filter((a) => a.status !== 'applied').length;
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
  const thisWeek = apps.filter((a) => a.appliedAt >= weekAgo).length;
  return { total, oa, interview, offer, rejected, responded, thisWeek, waiting: total - responded, internships: apps.filter((a) => a.jobType === 'internship').length };
}

/** Applications per week for the last n weeks, oldest first. */
export function weekly(n = 8, apps = Object.values(data.apps)) {
  const out: { label: string; count: number }[] = [];
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - start.getDay());
  for (let i = n - 1; i >= 0; i--) {
    const from = new Date(start); from.setDate(from.getDate() - 7 * i);
    const to = new Date(from); to.setDate(to.getDate() + 7);
    out.push({ label: from.toLocaleDateString([], { month: 'short', day: 'numeric' }), count: apps.filter((a) => { const t = new Date(a.appliedAt); return t >= from && t < to; }).length });
  }
  return out;
}

/** Applications per day for the last n days (local time), oldest first. */
export function daily(n = 14, apps = Object.values(data.apps)) {
  const out: { label: string; count: number; today: boolean }[] = [];
  const start = new Date(); start.setHours(0, 0, 0, 0);
  for (let i = n - 1; i >= 0; i--) {
    const from = new Date(start); from.setDate(from.getDate() - i);
    const to = new Date(from); to.setDate(to.getDate() + 1);
    out.push({ label: i === 0 ? 'Today' : from.toLocaleDateString([], { weekday: 'short', day: 'numeric' }), today: i === 0, count: apps.filter((a) => { const t = new Date(a.appliedAt); return t >= from && t < to; }).length });
  }
  return out;
}

/** Applications per company, for the "don't over-apply" check. */
export function perCompany(apps = Object.values(data.apps)) {
  const m = new Map<string, { company: string; total: number; last30: number; open: number }>();
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString();
  for (const a of apps) {
    const k = normCompany(a.company);
    const e = m.get(k) ?? { company: a.company, total: 0, last30: 0, open: 0 };
    e.total++; if (a.appliedAt >= monthAgo) e.last30++; if (a.status !== 'rejected') e.open++;
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.total - a.total);
}
