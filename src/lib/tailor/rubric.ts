/**
 * Estimated Resume Match: one fixed rubric, applied the same way to the base resume and to
 * every tailored draft, so the before and after numbers are comparable.
 *
 *   Required qualifications shown in experience or project bullets   55
 *   Preferred qualifications                                         20
 *   Responsibilities the bullets speak to                            10
 *   Job title words in the summary                                    5
 *   Writing quality (results or scope, length, one page)             10
 *
 * A term shown only in Skills earns 60% of its weight: recruiters and ATS rankers both
 * look for it inside real experience.
 */
import type { Profile } from './profile';

export interface Term { term: string; aliases?: string[] }
export interface Requirements {
  title: string;
  team?: string;
  required: Term[];
  preferred: Term[];
  responsibilities: { text: string; keywords: string[] }[];
}
export interface Bullet { text: string; facts?: string[] }
export interface Verify { id: string; attachTo: string; text: string; requirement: string; why: string; status: 'pending' | 'confirmed' | 'dismissed' }
export interface ResumeDoc {
  summary: string[];
  roles: { id: string; bullets: Bullet[] }[];
  projects: { id: string; bullets: Bullet[] }[];
  leadership: boolean;
  projectHeading?: string;
  skills: { label: string; items: string[] }[];
  verify: Verify[];
  dropped?: string[];
  fitsOnePage?: boolean;
}
export interface Score { total: number; parts: Record<string, number>; reasons: string[]; missing: string[]; strong: string[] }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function has(text: string, t: Term) {
  return [t.term, ...(t.aliases ?? [])].some((w) => {
    const a = w.trim().toLowerCase();
    if (!a) return false;
    const re = new RegExp(`(^|[^a-z0-9+#])${esc(a)}($|[^a-z0-9+#])`, 'i');
    return re.test(text);
  });
}

export function bulletText(doc: ResumeDoc) {
  return [...doc.summary, ...doc.roles.flatMap((r) => r.bullets.map((b) => b.text)), ...doc.projects.flatMap((p) => p.bullets.map((b) => b.text))].join('\n').toLowerCase();
}
function skillText(doc: ResumeDoc, p: Profile) {
  return [...doc.skills.flatMap((g) => g.items), ...p.education.map((e) => `${e.degree} ${e.detail ?? ''}`), p.coursework].join(' \n').toLowerCase();
}

export function scoreDoc(doc: ResumeDoc, req: Requirements, p: Profile): Score {
  const bt = bulletText(doc);
  const st = skillText(doc, p);
  const where = (t: Term) => (has(bt, t) ? 1 : has(st, t) ? 0.6 : 0);
  const cover = (ts: Term[]) => (ts.length ? ts.reduce((s, t) => s + where(t), 0) / ts.length : 1);
  const reqC = cover(req.required);
  const prefC = cover(req.preferred);
  const respHit = req.responsibilities.filter((r) => {
    const kw = r.keywords.filter(Boolean);
    return kw.length && kw.filter((k) => bt.includes(k.toLowerCase())).length >= Math.ceil(kw.length / 2);
  }).length;
  const respC = req.responsibilities.length ? respHit / req.responsibilities.length : 1;
  const titleWords = req.title.toLowerCase().replace(/\b(senior|junior|associate|new grad(uate)?|entry level|i{1,3}|20\d\d|program|analyst program|early career|intern(ship)?)\b/g, ' ').split(/[^a-z/]+/).filter((w) => w.length > 2);
  const sum = doc.summary.join(' ').toLowerCase();
  const titleC = titleWords.length ? titleWords.filter((w) => sum.includes(w)).length / titleWords.length : 1;
  const bullets = [...doc.roles.flatMap((r) => r.bullets), ...doc.projects.flatMap((x) => x.bullets)];
  const resultful = bullets.filter((b) => /\d|end-to-end|full-stack|production|across|team|users|reliab|cost|latency|accuracy/i.test(b.text)).length / Math.max(1, bullets.length);
  const lengthOk = bullets.every((b) => b.text.length <= 210);
  const quality = (resultful >= 0.7 ? 4 : resultful >= 0.5 ? 2.5 : 1) + (lengthOk ? 3 : 1.5) + (doc.fitsOnePage === false ? 0 : 3);
  const parts = { required: 55 * reqC, preferred: 20 * prefC, responsibilities: 10 * respC, title: 5 * titleC, quality };
  const total = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));

  const inBullets = [...req.required, ...req.preferred].filter((t) => has(bt, t));
  const missing: string[] = [];
  for (const t of [...req.required.map((x) => ({ ...x, kind: 'required' })), ...req.preferred.map((x) => ({ ...x, kind: 'preferred' }))]) {
    if (has(bt, t)) continue;
    if (p.neverClaim.some((n) => [t.term, ...(t.aliases ?? [])].some((a) => a.toLowerCase() === n.toLowerCase()))) { missing.push(`${t.term} (${t.kind}) is not something you claim, so it stays off`); continue; }
    missing.push(has(st, t) ? `${t.term} (${t.kind}) appears only in Skills, no bullet shows it` : `${t.term} (${t.kind}) has no evidence in the draft`);
  }
  for (const r of req.responsibilities) if (!r.keywords.length || r.keywords.filter((k) => bt.includes(k.toLowerCase())).length < Math.ceil(r.keywords.length / 2)) missing.push(`Responsibility not reflected: ${r.text}`);
  if (titleC < 1) missing.push(`Summary does not name the role (${req.title})`);
  if (doc.fitsOnePage === false) missing.push('Does not fit on one page');

  const reqIn = req.required.filter((t) => has(bt, t)).length;
  const reasons = [
    `${reqIn} of ${req.required.length} required qualifications shown in experience or project bullets${req.required.length - reqIn ? `, ${req.required.filter((t) => !has(bt, t) && has(st, t)).length} more only in Skills` : ''}`,
    `${req.preferred.filter((t) => has(bt, t)).length} of ${req.preferred.length} preferred qualifications and ${respHit} of ${req.responsibilities.length} responsibilities covered`,
    inBullets.length ? `Strongest matches: ${inBullets.slice(0, 5).map((t) => t.term).join(', ')}` : 'No requirement terms appear in bullets yet',
  ];
  return { total, parts, reasons, missing, strong: inBullets.map((t) => t.term) };
}

/** The base resume: your profile as is, before any tailoring. */
export function baseDoc(p: Profile): ResumeDoc {
  return {
    summary: [
      `Computer Engineering M.S. candidate (4.00 GPA, graduating December 2026) who builds backend, cloud and AI systems in Python, Go and TypeScript.`,
      `Shipped an LLM reporting pipeline with RAG across 2,500+ documents and cut land-feasibility analysis from 6 weeks to about 60 seconds.`,
    ],
    roles: p.roles.filter((r) => r.enabled).map((r) => ({ id: r.id, bullets: r.facts.slice(0, 4).map((x) => ({ text: x.text, facts: [x.id] })) })),
    projects: p.projects.filter((x) => x.enabled).slice(0, 2).map((x) => ({ id: x.id, bullets: x.facts.slice(0, 2).map((y) => ({ text: y.text, facts: [y.id] })) })),
    leadership: true,
    projectHeading: 'Selected Projects',
    skills: p.skills.map((g) => ({ ...g, items: [...g.items] })),
    verify: [],
  };
}
