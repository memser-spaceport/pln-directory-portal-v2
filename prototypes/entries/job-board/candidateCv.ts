import type { PoolCandidate } from './candidatePool';

/**
 * A one-page CV PDF per pool candidate, so the Quick CV viewer opens a real
 * document pdf.js can render. Same hand-written PDF 1.4 shape as
 * `profile-shared/StoredCv/mockCv.ts` (`buildSamplePdf`), with the lines taken
 * from the candidate's record instead of a fixed sample. Client-only: the blob
 * URL needs a `window`.
 */

type Line = { text: string; font: 'bold' | 'regular'; size: number; gapBefore?: number };

/* Helvetica with no declared encoding renders WinAnsi, and only ASCII is safe
   here: drop accents (María → Maria) and anything else outside it. */
const ascii = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[–—]/g, '-')
    .replace(/[^\x20-\x7e]/g, '');

const escapePdfText = (text: string) => text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

/** Greedy wrap at a character budget (~95 characters of 10pt Helvetica across A4). */
function wrap(text: string, max = 95): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > max) {
      out.push(line);
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) out.push(line);
  return out;
}

const monthYear = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

function linesFor(c: PoolCandidate): Line[] {
  const lines: Line[] = [
    { text: c.name, font: 'bold', size: 22 },
    { text: `${c.title} - ${c.location}`, font: 'regular', size: 11, gapBefore: 6 },
    { text: c.email, font: 'regular', size: 10, gapBefore: 4 },
  ];
  const summary = [c.cvText, c.profile.bio?.replace(/<[^>]+>/g, '')].filter(Boolean)[0];
  if (summary) {
    lines.push({ text: 'Summary', font: 'bold', size: 13, gapBefore: 24 });
    wrap(summary).forEach((t, i) => lines.push({ text: t, font: 'regular', size: 10, gapBefore: i ? 3 : 10 }));
  }
  if (c.experience.length) {
    lines.push({ text: 'Experience', font: 'bold', size: 13, gapBefore: 24 });
    c.experience.forEach((e, i) => {
      lines.push({ text: `${e.title}, ${e.company}`, font: 'bold', size: 11, gapBefore: i ? 12 : 10 });
      lines.push({
        text: `${monthYear(e.startDate)} - ${e.isCurrent ? 'Present' : monthYear(e.endDate)}`,
        font: 'regular',
        size: 10,
        gapBefore: 4,
      });
    });
  }
  if (c.skills.length) {
    lines.push({ text: 'Skills', font: 'bold', size: 13, gapBefore: 24 });
    lines.push({ text: c.skills.join(' - '), font: 'regular', size: 10, gapBefore: 10 });
  }
  return lines;
}

function buildPdf(lines: Line[]): Uint8Array {
  const margin = 56;
  let y = 842 - 72;
  const ops: string[] = [];
  for (const line of lines) {
    y -= (line.gapBefore ?? 0) + line.size;
    const font = line.font === 'bold' ? '/F1' : '/F2';
    ops.push(`BT ${font} ${line.size} Tf ${margin} ${y} Td (${escapePdfText(ascii(line.text))}) Tj ET`);
  }
  const content = ops.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefAt = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i += 1) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

const cache = new Map<string, string>();

/** The candidate's CV as a blob URL, built once per page. Undefined on the server. */
export function candidateCvUrl(c: PoolCandidate): string | undefined {
  if (typeof window === 'undefined') return undefined;
  let url = cache.get(c.id);
  if (!url) {
    url = URL.createObjectURL(new Blob([buildPdf(linesFor(c))], { type: 'application/pdf' }));
    cache.set(c.id, url);
  }
  return url;
}
