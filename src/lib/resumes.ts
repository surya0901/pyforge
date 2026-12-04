/**
 * Finished resumes made for you in the background: each job that cleared the score cutoff
 * gets a resume and cover letter in your Resume edit v2 format, stored in your Claude
 * account ('pyforge/resumes' index, files in 'pyforge/rfile-<key>').
 */
import { getDB } from './cloud';

export interface ReadyResume {
  jobId: string; company: string; title: string; location: string; url: string; posted?: string; pay?: string;
  baseScore: number; score: number; decision: 'Apply' | 'Skip'; why: string;
  points: string[]; verify: { text: string; requirement: string; where: string }[]; eligibility: string[];
  resumeName: string; coverName?: string; at: string; source?: string;
}

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

export async function loadReady(): Promise<Record<string, ReadyResume>> {
  const db = await getDB();
  if (!db) return {};
  try {
    const s = await db.doc('pyforge/resumes').get();
    return s.exists ? JSON.parse(String(s.data()?.json ?? '{}')) : {};
  } catch { return {}; }
}

export async function loadFile(jobId: string, which: 'resume' | 'cover', name?: string): Promise<{ name: string; blob: Blob } | null> {
  // Files published with the app under ./resumes/ come first; the database copy is the fallback.
  if (name) {
    try {
      const r = await fetch(`./resumes/${encodeURIComponent(name)}`);
      if (r.ok) return { name, blob: new Blob([await r.arrayBuffer()], { type: 'application/pdf' }) };
    } catch { /* fall through */ }
  }
  const db = await getDB();
  if (!db) return null;
  const s = await db.doc(`pyforge/rfile-${hash(jobId)}`).get();
  const d = s.exists ? s.data() : undefined;
  const b64 = d?.[which] as string | undefined;
  if (!b64) return null;
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return { name: String(d?.[which === 'resume' ? 'resumeName' : 'coverName'] ?? `${which}.pdf`), blob: new Blob([bytes], { type: 'application/pdf' }) };
}

/** Match a feed job to a finished resume by id, or by company and title. */
export function readyFor(all: Record<string, ReadyResume>, j: { id: string; company: string; title: string }) {
  if (all[j.id]) return all[j.id];
  const k = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return Object.values(all).find((r) => k(r.company) === k(j.company) && k(r.title) === k(j.title));
}
