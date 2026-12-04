/**
 * One-page resume and cover letter PDFs with real, selectable text (jsPDF, Helvetica).
 * Layout follows Surya's rules: one font family, body 10 to 10.5pt, bold section
 * headings, contact on one line with full links, only skill keywords in bold.
 * If the content does not fit, it tightens spacing first and then drops the lowest
 * priority lines, and reports exactly what it dropped. Nothing is ever clipped.
 */
import { jsPDF } from 'jspdf';
import type { Profile } from './profile';
import type { ResumeDoc } from './rubric';

const W = 612, H = 792, M = 36;
const FONT = 'times';
type Run = { t: string; b: boolean };

function boldRuns(text: string, terms: string[]): Run[] {
  if (!terms.length) return [{ t: text, b: false }];
  const esc = terms.filter((x) => x.length > 1).sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(^|[^A-Za-z0-9+#])(${esc.join('|')})(?=$|[^A-Za-z0-9+#])`, 'g');
  const out: Run[] = []; let last = 0; let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const s = m.index + m[1].length;
    if (s > last) out.push({ t: text.slice(last, s), b: false });
    out.push({ t: m[2], b: true }); last = s + m[2].length;
  }
  if (last < text.length) out.push({ t: text.slice(last), b: false });
  return out;
}

class Writer {
  y = M;
  constructor(public pdf: jsPDF | null, public body: number, public head: number, public lh: number) {}
  measure(t: string, bold: boolean, size = this.body) {
    const p = this.pdf ?? scratch;
    p.setFont(FONT, bold ? 'bold' : 'normal'); p.setFontSize(size);
    return p.getTextWidth(t);
  }
  text(t: string, x: number, bold = false, size = this.body, align: 'left' | 'right' | 'center' = 'left') {
    if (!this.pdf) return;
    this.pdf.setFont(FONT, bold ? 'bold' : 'normal'); this.pdf.setFontSize(size);
    this.pdf.text(t, x, this.y, { align, baseline: 'top' });
  }
  /** Wrapped paragraph with bold runs; returns lines used. */
  para(runs: Run[], x: number, width: number, indent = 0) {
    const words: { t: string; b: boolean }[] = [];
    for (const r of runs) for (const part of r.t.split(/(\s+)/)) if (part) words.push({ t: part, b: r.b });
    let line: typeof words = []; let lw = 0; const lines: (typeof words)[] = [];
    for (const w of words) {
      const ww = this.measure(w.t, w.b);
      if (/^\s+$/.test(w.t) && !line.length) continue;
      if (lw + ww > width - indent && line.length && !/^\s+$/.test(w.t)) { lines.push(line); line = []; lw = 0; }
      if (/^\s+$/.test(w.t) && !line.length) continue;
      line.push(w); lw += ww;
    }
    if (line.length) lines.push(line);
    for (const l of lines) {
      let cx = x + indent;
      for (const w of l) { if (this.pdf) this.text(w.t, cx, w.b); cx += this.measure(w.t, w.b); }
      this.y += this.body * this.lh;
    }
    return lines.length;
  }
  heading(t: string) {
    this.y += 4;
    if (this.pdf) { this.pdf.setLineWidth(0.9); this.pdf.line(M, this.y, W - M, this.y); this.pdf.setLineWidth(0.4); this.pdf.line(M, this.y + 2, W - M, this.y + 2); }
    this.y += 4;
    this.text(t.toUpperCase(), W / 2, true, this.head, 'center');
    this.y += this.head * 1.15;
    if (this.pdf) { this.pdf.setLineWidth(0.4); this.pdf.line(M, this.y, W - M, this.y); }
    this.y += 3;
  }
}
const scratch = new jsPDF({ unit: 'pt', format: 'letter' });

function render(doc: ResumeDoc, p: Profile, w: Writer) {
  const width = W - 2 * M;
  const ind = 14;
  const terms = doc.skills.flatMap((g) => g.items.map((s) => s.replace(/\s*\(.*\)$/, '')));
  const bullet = (t: string) => { w.text('•', M + 4); w.para(boldRuns(t, terms), M, width, ind); };
  // Header: name, then one contact line with clickable links.
  w.text(p.name.toUpperCase(), W / 2, true, 17, 'center'); w.y += 20;
  const c = p.contact;
  const parts = [c.location, c.phone, c.email, c.linkedin, c.github, c.website];
  const sep = '  |  ';
  const line = parts.join(sep);
  const size = 9;
  w.text(line, W / 2, false, size, 'center');
  if (w.pdf) {
    let cx = W / 2 - w.measure(line, false, size) / 2;
    for (const [i, part] of parts.entries()) {
      const pw = w.measure(part, false, size);
      const url = i === 2 ? `mailto:${part}` : i >= 3 ? `https://${part}` : '';
      if (url) { w.pdf.link(cx, w.y, pw, size + 2, { url }); if (i >= 3) { w.pdf.setLineWidth(0.3); w.pdf.line(cx, w.y + size + 0.5, cx + pw, w.y + size + 0.5); } }
      cx += pw + w.measure(sep, false, size);
    }
  }
  w.y += size + 4;
  if (doc.summary.length) { w.heading('Summary of Qualifications'); for (const s of doc.summary) bullet(s); }

  w.heading('Education');
  for (const e of p.education) w.para([{ t: e.degree, b: true }, { t: `  |  ${e.school}  |  ${e.dates}${e.detail ? `  |  ${e.detail}` : ''}`, b: false }], M, width, ind);
  if (p.coursework) w.para([{ t: 'Relevant Coursework: ', b: true }, ...boldRuns(p.coursework, [])], M, width, ind);
  if (p.awards) w.para([{ t: 'Certifications & Awards: ', b: true }, { t: p.awards, b: false }], M, width, ind);

  const projects = doc.projects.map((r) => ({ r, x: p.projects.find((y) => y.id === r.id) })).filter((z) => z.x);
  if (projects.length) {
    w.heading(doc.projectHeading || 'Selected Projects');
    for (const { r, x } of projects) {
      const head: Run[] = [{ t: x!.name, b: true }, { t: `  |  ${x!.subtitle ?? x!.tech}${x!.link ? ` - ${x!.link}` : ''}`, b: false }];
      const y0 = w.y; w.para(head, M, width, ind);
      if (w.pdf && x!.link) { const lx = M + ind + w.measure(x!.name, true) + w.measure(`  |  ${x!.subtitle ?? x!.tech} - `, false); w.pdf.link(lx, y0, w.measure(x!.link, false), w.body + 2, { url: `https://${x!.link}` }); }
      for (const b of r.bullets) bullet(b.text);
    }
  }
  const roleHead = (title: string, org: string, loc: string, dates: string) => w.para([{ t: title, b: true }, { t: '  |  ', b: false }, { t: org, b: true }, { t: ` - ${loc}  |  ${dates}`, b: false }], M, width, ind);
  if (doc.roles.length) {
    w.heading('Experience');
    for (const r of doc.roles) { const x = p.roles.find((y) => y.id === r.id); if (!x) continue; roleHead(x.title, x.org, x.location, x.dates); for (const b of r.bullets) bullet(b.text); }
  }
  if (doc.leadership && p.leadership.some((l) => l.enabled)) {
    w.heading('Leadership');
    for (const l of p.leadership.filter((x) => x.enabled)) { roleHead(l.title, l.org, l.location, l.dates); for (const b of l.facts) bullet(b.text); }
  }
  w.heading('Technical Skills');
  for (const g of doc.skills.filter((g) => g.items.length)) { w.text('•', M + 4); w.para([{ t: `${g.label}: `, b: true }, { t: g.items.join(', '), b: false }], M, width, ind); }
  return w.y;
}

const SIZES: [number, number, number][] = [[10.5, 11.5, 1.2], [10, 11, 1.18], [9.75, 11, 1.15], [9.5, 10.5, 1.13]];

/** Fit to one page: tighten, then drop the lowest priority lines one at a time. */
export function fitResume(doc0: ResumeDoc, p: Profile): { doc: ResumeDoc; size: [number, number, number] } {
  let doc: ResumeDoc = JSON.parse(JSON.stringify(doc0));
  const dropped: string[] = [];
  const fits = (d: ResumeDoc) => SIZES.find(([b, h, l]) => render(d, p, new Writer(null, b, h, l)) <= H - M);
  for (let guard = 0; guard < 40; guard++) {
    const s = fits(doc);
    if (s) return { doc: { ...doc, dropped, fitsOnePage: true }, size: s };
    // Drop order: leadership, extra project bullets, last project, 4th+ role bullets, 3rd role bullets on the oldest role.
    const lastProj = doc.projects[doc.projects.length - 1];
    const longRole = [...doc.roles].reverse().find((r) => r.bullets.length > 3);
    if (doc.leadership) { doc.leadership = false; dropped.push('Leadership section'); continue; }
    if (lastProj && lastProj.bullets.length > 1) { dropped.push(`${lastProj.id}: "${lastProj.bullets.pop()!.text.slice(0, 60)}…"`); continue; }
    if (doc.projects.length > 1) { dropped.push(`Project ${doc.projects.pop()!.id}`); continue; }
    if (longRole) { dropped.push(`${longRole.id}: "${longRole.bullets.pop()!.text.slice(0, 60)}…"`); continue; }
    const r2 = [...doc.roles].reverse().find((r) => r.bullets.length > 2);
    if (r2) { dropped.push(`${r2.id}: "${r2.bullets.pop()!.text.slice(0, 60)}…"`); continue; }
    if (doc.summary.length > 1) { dropped.push('A summary line'); doc.summary.pop(); continue; }
    break;
  }
  return { doc: { ...doc, dropped, fitsOnePage: false }, size: SIZES[SIZES.length - 1] };
}

export function resumePdf(doc: ResumeDoc, p: Profile, size: [number, number, number]) {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  pdf.setProperties({ title: `${p.name} Resume`, author: p.name });
  render(doc, p, new Writer(pdf, ...size));
  return pdf.output('blob');
}

export function coverPdf(letter: string, p: Profile, company: string) {
  const pdf = new jsPDF({ unit: 'pt', format: 'letter' });
  pdf.setProperties({ title: `${p.name} Cover Letter`, author: p.name });
  const w = new Writer(pdf, 11, 14, 1.35);
  w.y = 56;
  w.text(p.name, M + 14, true, 16); w.y += 22;
  const c = p.contact;
  w.text([c.location, c.phone, c.email, c.linkedin].join('  |  '), M + 14, false, 9.5); w.y += 28;
  w.text(new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }), M + 14); w.y += 24;
  w.text(`Dear ${company} Hiring Team,`, M + 14); w.y += 22;
  for (const para of letter.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)) { w.para([{ t: para, b: false }], M + 14, W - 2 * M - 28); w.y += 9; }
  w.y += 6; w.text('Sincerely,', M + 14); w.y += 18; w.text(p.name, M + 14);
  return pdf.output('blob');
}
