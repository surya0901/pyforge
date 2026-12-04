import type { Profile } from './profile';
import type { Draft } from './engine';

/** Plain text of the approved, exported resume (no Verify suggestions unless confirmed). */
export function bulletLines(d: Draft, p: Profile): string {
  const doc = d.doc;
  if (!doc) return '';
  const out: string[] = [];
  for (const r of doc.roles) {
    const x = p.roles.find((y) => y.id === r.id); if (!x) continue;
    out.push(`${x.title}, ${x.org}, ${x.location} (${x.dates})`);
    for (const b of r.bullets) out.push(`  - ${b.text}`);
  }
  for (const r of doc.projects) {
    const x = p.projects.find((y) => y.id === r.id); if (!x) continue;
    out.push(`${x.name} (${x.tech})${x.link ? ` ${x.link}` : ''}`);
    for (const b of r.bullets) out.push(`  - ${b.text}`);
  }
  for (const e of p.education) out.push(`${e.degree}, ${e.school}, ${e.dates}${e.detail ? `, ${e.detail}` : ''}`);
  out.push(`Skills: ${doc.skills.flatMap((g) => g.items).join(', ')}`);
  return out.join('\n');
}
