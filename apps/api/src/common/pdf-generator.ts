/**
 * Self-contained pure-TypeScript PDF 1.4 generator (zero external dependencies).
 * Produces crisp, boardroom-ready A4 documents with Type-1 Helvetica / Courier
 * fonts, Admiralty Navy header banner, styled tables, markdown parsing,
 * multi-page pagination, SHA-256 footer, and exact byte-offset xref tables.
 */

export interface PdfTableBlock {
  headers: string[];
  rows: string[][];
}

export interface PdfSection {
  heading: string;
  body?: string[];
  bullets?: string[];
  codeBlock?: string;
  table?: PdfTableBlock;
}

export interface EnterprisePdfInput {
  title: string;
  subtitle: string;
  classification?: string;
  metadata: Array<[string, string]>;
  digestSha256: string;
  sections: PdfSection[];
  disclaimer?: string;
}

const PAGE_W = 595.28; // A4 pt
const PAGE_H = 841.89;
const MARGIN_X = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const TOP_START_Y = 768;
const BOTTOM_Y = 54;

/** Maps common Unicode characters to WinAnsi-safe ASCII equivalents so PDF strings never corrupt. */
export function sanitizePdfText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2194/g, '<->')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00B7/g, '.')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2713|\u2714/g, '[OK]')
    .replace(/\u2717|\u2718/g, '[X]')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function escapePdfLiteral(text: string): string {
  return sanitizePdfText(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return [''];
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
      }
      continue;
    }
    if (current.length + 1 + word.length <= maxChars) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      if (word.length <= maxChars) {
        current = word;
      } else {
        for (let i = 0; i < word.length; i += maxChars) {
          lines.push(word.slice(i, i + maxChars));
        }
        current = '';
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

/** Parses Markdown text into structured sections suitable for `generateEnterprisePdf`. */
export function markdownToPdfSections(markdown: string): PdfSection[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const sections: PdfSection[] = [];
  let current: PdfSection = { heading: 'Overview', body: [], bullets: [] };
  let inCode = false;
  let codeLines: string[] = [];
  let tableLines: string[] = [];

  const flushTable = () => {
    if (tableLines.length >= 2) {
      const parseRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim().replace(/\*\*/g, '').replace(/`/g, ''));
      const headers = parseRow(tableLines[0]!);
      const dataRows = tableLines
        .slice(1)
        .filter((r) => !/^[\s|:-]+$/.test(r))
        .map(parseRow);
      if (headers.length > 0 && dataRows.length > 0) {
        sections.push(current);
        current = { heading: `${current.heading} (Table)`, table: { headers, rows: dataRows } };
      }
    }
    tableLines = [];
  };

  for (const rawLine of lines) {
    if (rawLine.trim().startsWith('```')) {
      flushTable();
      if (inCode) {
        current.codeBlock = codeLines.join('\n').slice(0, 6000);
        codeLines = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      tableLines.push(trimmed);
      continue;
    }
    flushTable();
    if (!trimmed) continue;
    const headingMatch = trimmed.match(/^#{1,3}\s+(.*)$/);
    if (headingMatch) {
      if (
        (current.body && current.body.length > 0) ||
        (current.bullets && current.bullets.length > 0) ||
        current.codeBlock ||
        current.table
      ) {
        sections.push(current);
      }
      current = { heading: headingMatch[1]!.replace(/\*\*/g, ''), body: [], bullets: [] };
      continue;
    }
    const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/) ?? trimmed.match(/^\d+\.\s+(.*)$/);
    if (bulletMatch) {
      current.bullets = current.bullets ?? [];
      current.bullets.push(bulletMatch[1]!.replace(/\*\*/g, '').replace(/`/g, ''));
      continue;
    }
    current.body = current.body ?? [];
    current.body.push(trimmed.replace(/\*\*/g, '').replace(/`/g, ''));
  }
  flushTable();
  if (
    (current.body && current.body.length > 0) ||
    (current.bullets && current.bullets.length > 0) ||
    current.codeBlock ||
    current.table
  ) {
    sections.push(current);
  }
  return sections;
}

class PdfCanvas {
  private pages: string[][] = [];
  private current: string[] = [];
  private y = TOP_START_Y;

  constructor(
    private readonly headerTitle: string,
    private readonly classification: string,
  ) {
    this.startPage(false);
  }

  startPage(withRunningHeader: boolean): void {
    this.current = [];
    this.pages.push(this.current);
    if (withRunningHeader) {
      // Subtle top rule with brand mark + doc title
      this.current.push('0.059 0.141 0.259 rg');
      this.current.push(`0 ${PAGE_H - 28} ${PAGE_W} 28 re f`);
      this.current.push('0.706 0.569 0.220 rg');
      this.current.push(`0 ${PAGE_H - 30} ${PAGE_W} 2 re f`);
      this.drawText(MARGIN_X, PAGE_H - 18, 'F2', 8.5, 'DOCTEST FORGE  |  ENTERPRISE GOVERNANCE BRIEF', [1, 1, 1]);
      this.drawText(MARGIN_X + 270, PAGE_H - 18, 'F1', 8, this.headerTitle.slice(0, 52), [0.82, 0.87, 0.93]);
      this.y = PAGE_H - 54;
    } else {
      this.y = TOP_START_Y;
    }
  }

  ensureSpace(neededPt: number): void {
    if (this.y - neededPt < BOTTOM_Y) {
      this.startPage(true);
    }
  }

  rect(x: number, y: number, w: number, h: number, rgb: [number, number, number]): void {
    this.current.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    this.current.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  strokeLine(x1: number, y1: number, x2: number, y2: number, width: number, rgb: [number, number, number]): void {
    this.current.push(`${width.toFixed(2)} w`);
    this.current.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} RG`);
    this.current.push(`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }

  drawText(
    x: number,
    y: number,
    font: 'F1' | 'F2' | 'F3',
    size: number,
    text: string,
    rgb: [number, number, number],
  ): void {
    this.current.push('BT');
    this.current.push(`${rgb[0].toFixed(3)} ${rgb[1].toFixed(3)} ${rgb[2].toFixed(3)} rg`);
    this.current.push(`/${font} ${size.toFixed(1)} Tf`);
    this.current.push(`1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm`);
    this.current.push(`(${escapePdfLiteral(text)}) Tj`);
    this.current.push('ET');
  }

  drawCoverHeader(title: string, subtitle: string, metadata: Array<[string, string]>): void {
    // Admiralty Navy Hero Banner
    const bannerH = 128;
    const bannerTop = PAGE_H;
    this.rect(0, bannerTop - bannerH, PAGE_W, bannerH, [0.059, 0.141, 0.259]);
    // Sovereign Gold hairline rule
    this.rect(0, bannerTop - bannerH - 3, PAGE_W, 3, [0.706, 0.569, 0.220]);

    this.drawText(MARGIN_X, bannerTop - 30, 'F2', 8.5, `DOCTEST FORGE  |  ${this.classification}`, [0.85, 0.74, 0.44]);
    const titleLines = wrapText(title, 48).slice(0, 2);
    let ty = bannerTop - 58;
    for (const line of titleLines) {
      this.drawText(MARGIN_X, ty, 'F2', 19, line, [1, 1, 1]);
      ty -= 24;
    }
    const subLines = wrapText(subtitle, 82).slice(0, 2);
    for (const line of subLines) {
      this.drawText(MARGIN_X, ty, 'F1', 10, line, [0.80, 0.86, 0.94]);
      ty -= 14;
    }

    this.y = bannerTop - bannerH - 22;

    // 2-column Metadata Card
    const rows = Math.ceil(metadata.length / 2);
    const cardH = Math.max(36, rows * 18 + 16);
    this.rect(MARGIN_X, this.y - cardH, CONTENT_W, cardH, [0.957, 0.969, 0.984]);
    this.strokeLine(MARGIN_X, this.y, MARGIN_X + CONTENT_W, this.y, 0.6, [0.82, 0.86, 0.91]);
    this.strokeLine(MARGIN_X, this.y - cardH, MARGIN_X + CONTENT_W, this.y - cardH, 0.6, [0.82, 0.86, 0.91]);

    const colW = CONTENT_W / 2;
    for (let i = 0; i < metadata.length; i++) {
      const [k, v] = metadata[i]!;
      const col = i % 2;
      const row = Math.floor(i / 2);
      const mx = MARGIN_X + 12 + col * colW;
      const my = this.y - 16 - row * 18;
      this.drawText(mx, my, 'F2', 7.5, `${k.toUpperCase()}:`, [0.35, 0.41, 0.49]);
      this.drawText(mx + 82, my, 'F1', 8.5, v.slice(0, 34), [0.09, 0.14, 0.21]);
    }
    this.y -= cardH + 22;
  }

  drawSection(section: PdfSection): void {
    this.ensureSpace(44);
    this.drawText(MARGIN_X, this.y, 'F2', 12, section.heading.slice(0, 76), [0.059, 0.141, 0.259]);
    this.y -= 5;
    this.strokeLine(MARGIN_X, this.y, MARGIN_X + CONTENT_W, this.y, 1.0, [0.706, 0.569, 0.220]);
    this.y -= 14;

    if (section.body) {
      for (const paragraph of section.body) {
        for (const line of wrapText(paragraph, 95)) {
          this.ensureSpace(14);
          this.drawText(MARGIN_X, this.y, 'F1', 9.2, line, [0.16, 0.20, 0.27]);
          this.y -= 13;
        }
        this.y -= 4;
      }
    }

    if (section.bullets) {
      for (const bullet of section.bullets) {
        const lines = wrapText(bullet, 90);
        for (let i = 0; i < lines.length; i++) {
          this.ensureSpace(14);
          if (i === 0) {
            this.drawText(MARGIN_X + 4, this.y, 'F2', 9, '-', [0.059, 0.141, 0.259]);
          }
          this.drawText(MARGIN_X + 14, this.y, 'F1', 9, lines[i]!, [0.16, 0.20, 0.27]);
          this.y -= 12.5;
        }
      }
      this.y -= 6;
    }

    if (section.codeBlock) {
      const lines = sanitizePdfText(section.codeBlock).split('\n').slice(0, 60);
      for (const raw of lines) {
        const chunked = raw.length > 92 ? [raw.slice(0, 92), raw.slice(92, 184)] : [raw];
        for (const line of chunked) {
          this.ensureSpace(13);
          this.rect(MARGIN_X, this.y - 3, CONTENT_W, 11.5, [0.949, 0.961, 0.976]);
          this.drawText(MARGIN_X + 6, this.y, 'F3', 7.3, line, [0.10, 0.16, 0.26]);
          this.y -= 11;
        }
      }
      this.y -= 8;
    }

    if (section.table && section.table.headers.length > 0) {
      const cols = section.table.headers.length;
      const colW = CONTENT_W / cols;
      const maxChars = Math.max(8, Math.floor((colW - 8) / 4.2));
      this.ensureSpace(26);
      // Header row
      this.rect(MARGIN_X, this.y - 4, CONTENT_W, 16, [0.059, 0.141, 0.259]);
      section.table.headers.forEach((h, idx) => {
        this.drawText(MARGIN_X + idx * colW + 4, this.y + 1, 'F2', 7.6, h.slice(0, maxChars), [1, 1, 1]);
      });
      this.y -= 16;

      section.table.rows.forEach((row, rIdx) => {
        this.ensureSpace(15);
        if (rIdx % 2 === 1) {
          this.rect(MARGIN_X, this.y - 3, CONTENT_W, 14, [0.957, 0.969, 0.984]);
        }
        row.slice(0, cols).forEach((cell, cIdx) => {
          this.drawText(MARGIN_X + cIdx * colW + 4, this.y + 1, 'F1', 7.4, cell.slice(0, maxChars), [0.16, 0.20, 0.27]);
        });
        this.strokeLine(MARGIN_X, this.y - 3, MARGIN_X + CONTENT_W, this.y - 3, 0.35, [0.85, 0.88, 0.92]);
        this.y -= 14;
      });
      this.y -= 10;
    }

    this.y -= 8;
  }

  drawDisclaimer(text: string): void {
    this.ensureSpace(36);
    const lines = wrapText(text, 94);
    const boxH = lines.length * 11 + 14;
    this.rect(MARGIN_X, this.y - boxH, CONTENT_W, boxH, [0.98, 0.96, 0.91]);
    this.rect(MARGIN_X, this.y - boxH, 3, boxH, [0.706, 0.569, 0.220]);
    let ty = this.y - 12;
    for (const line of lines) {
      this.drawText(MARGIN_X + 10, ty, 'F1', 7.8, line, [0.38, 0.30, 0.12]);
      ty -= 11;
    }
    this.y -= boxH + 10;
  }

  finalize(digestSha256: string): Buffer {
    const total = this.pages.length;
    const footerLine = `Evidence SHA-256: ${digestSha256.slice(0, 32)}...  |  Generated by DocTest Forge`;
    this.pages.forEach((commands, idx) => {
      commands.push('0.40 w 0.820 0.855 0.902 RG');
      commands.push(`${MARGIN_X} 38 m ${PAGE_W - MARGIN_X} 38 l S`);
      commands.push('BT 0.38 0.44 0.52 rg /F1 7.2 Tf');
      commands.push(`1 0 0 1 ${MARGIN_X} 26 Tm (${escapePdfLiteral(footerLine)}) Tj ET`);
      commands.push('BT 0.20 0.25 0.34 rg /F2 7.5 Tf');
      commands.push(`1 0 0 1 ${PAGE_W - MARGIN_X - 60} 26 Tm (Page ${idx + 1} of ${total}) Tj ET`);
    });

    // Assemble PDF objects with exact byte offsets
    const objects: string[] = [];
    const addObj = (body: string): number => {
      objects.push(body);
      return objects.length;
    };

    const catalogId = addObj(''); // 1
    const pagesId = addObj(''); // 2
    const f1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); // 3
    const f2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'); // 4
    const f3Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'); // 5

    const pageIds: number[] = [];
    for (const cmds of this.pages) {
      const stream = cmds.join('\n');
      const contentId = addObj(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W.toFixed(2)} ${PAGE_H.toFixed(2)}] ` +
          `/Resources << /Font << /F1 ${f1Id} 0 R /F2 ${f2Id} 0 R /F3 ${f3Id} 0 R >> >> /Contents ${contentId} 0 R >>`,
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    let output = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
    const offsets: number[] = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(Buffer.byteLength(output, 'latin1'));
      output += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefOffset = Buffer.byteLength(output, 'latin1');
    output += `xref\n0 ${objects.length + 1}\n`;
    output += '0000000000 65535 f \n';
    for (let i = 1; i < offsets.length; i++) {
      output += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    output += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return Buffer.from(output, 'latin1');
  }
}

export function generateEnterprisePdf(input: EnterprisePdfInput): Buffer {
  const classification = input.classification ?? 'CONFIDENTIAL - BOARD & GOVERNANCE PACK';
  const canvas = new PdfCanvas(input.title, classification);
  canvas.drawCoverHeader(input.title, input.subtitle, input.metadata);
  for (const section of input.sections) {
    canvas.drawSection(section);
  }
  if (input.disclaimer) {
    canvas.drawDisclaimer(input.disclaimer);
  }
  return canvas.finalize(input.digestSha256);
}
