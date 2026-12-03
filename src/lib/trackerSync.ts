/**
 * Shared application status with the SWE job tracker. Both apps live on
 * surya0901.github.io, so they share the browser's localStorage. The tracker
 * keeps statuses under this key; pyforge reads and writes the same entries,
 * so "Applied" here shows up in the tracker's Applied column and the reverse.
 * (The claude.ai copy of pyforge runs on another origin and cannot see it.)
 */
export const TRACKER_KEY = 'swe-tracker:userdata:v2';

interface Override { status: string; notes?: string; appliedAt?: string; updatedAt?: string; source?: string; [k: string]: unknown }
interface TrackerData { overrides: Record<string, Override>; customJobs: unknown[]; lastVisitAt?: string | null }

function read(): TrackerData {
  try {
    const raw = localStorage.getItem(TRACKER_KEY);
    const d = raw ? JSON.parse(raw) : {};
    return { overrides: d.overrides ?? {}, customJobs: Array.isArray(d.customJobs) ? d.customJobs : [], lastVisitAt: d.lastVisitAt ?? null };
  } catch {
    return { overrides: {}, customJobs: [] };
  }
}
function write(d: TrackerData) {
  try { localStorage.setItem(TRACKER_KEY, JSON.stringify(d)); } catch { /* storage full or blocked */ }
}
const localDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA');

/** Mark a job applied in the tracker (keeps any notes or later status already there). */
export function trackerMarkApplied(id: string) {
  const d = read();
  const prev = d.overrides[id];
  const now = new Date().toISOString();
  if (prev && prev.status !== 'To Apply') return; // already further along (OA, Interview...)
  d.overrides[id] = { notes: '', ...prev, status: 'Applied', appliedAt: prev?.appliedAt ?? now, updatedAt: now, source: prev?.source ?? 'pyforge' };
  write(d);
}

/** Undo: put it back to "To Apply", or remove it if pyforge was the one that added it. */
export function trackerUndoApplied(id: string) {
  const d = read();
  const prev = d.overrides[id];
  if (!prev || prev.status !== 'Applied') return;
  if (prev.source === 'pyforge' && !prev.notes) delete d.overrides[id];
  else d.overrides[id] = { ...prev, status: 'To Apply', appliedAt: undefined, updatedAt: new Date().toISOString() };
  write(d);
}

/** Every job the tracker shows past "To Apply", with the day it was applied. */
export function trackerApplied(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, o] of Object.entries(read().overrides)) {
    if (!o || o.status === 'To Apply') continue;
    out[id] = o.appliedAt ? localDay(o.appliedAt) : o.updatedAt ? localDay(o.updatedAt) : 'earlier';
  }
  return out;
}
