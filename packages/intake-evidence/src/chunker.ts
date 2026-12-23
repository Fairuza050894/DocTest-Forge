import { createHash } from 'node:crypto';

export interface ChunkOptions {
  targetChars: number;
  overlapChars: number;
}

export interface ChunkDraft {
  ordinal: number;
  text: string;
  charStart: number;
  charEnd: number;
  byteStart: number;
  byteEnd: number;
  sha256: string;
}

export function chunkOptions(overrides: Partial<ChunkOptions> = {}): ChunkOptions {
  const options = { targetChars: 1000, overlapChars: 100, ...overrides };
  if (!Number.isInteger(options.targetChars) || options.targetChars < 1) throw new RangeError('targetChars must be a positive integer');
  if (!Number.isInteger(options.overlapChars) || options.overlapChars < 0 || options.overlapChars >= options.targetChars) {
    throw new RangeError('overlapChars must be between zero and targetChars');
  }
  return options;
}

export function chunkDocument(document: string, options: ChunkOptions = chunkOptions()): ChunkDraft[] {
  if (!document) return [];
  if (!Number.isInteger(options.targetChars) || options.targetChars < 1) throw new RangeError('targetChars must be a positive integer');
  if (!Number.isInteger(options.overlapChars) || options.overlapChars < 0 || options.overlapChars >= options.targetChars) {
    throw new RangeError('overlapChars must be between zero and targetChars');
  }
  const encoder = new TextEncoder();
  const boundaries = new Map<number, number>([[0, 0]]);
  let byteOffset = 0;
  for (let charOffset = 0; charOffset < document.length;) {
    const point = document.codePointAt(charOffset)!;
    const width = point > 0xffff ? 2 : 1;
    byteOffset += encoder.encode(String.fromCodePoint(point)).length;
    charOffset += width;
    boundaries.set(charOffset, byteOffset);
  }

  const chunks: ChunkDraft[] = [];
  let start = 0;
  while (start < document.length) {
    let end = Math.min(start + options.targetChars, document.length);
    if (!boundaries.has(end)) end -= 1;
    if (end < document.length) {
      const whitespace = document.lastIndexOf(' ', end - 1);
      if (whitespace > start && whitespace >= start + Math.floor(options.targetChars * 0.6)) end = whitespace + 1;
    }
    if (end <= start) end = [...document.slice(start)][0]!.length + start;
    const text = document.slice(start, end);
    const digest = createHash('sha256').update(text, 'utf8').digest('hex');
    chunks.push({ ordinal: chunks.length, text, charStart: start, charEnd: end, byteStart: boundaries.get(start)!, byteEnd: boundaries.get(end)!, sha256: digest });
    if (end === document.length) break;
    let next = Math.max(start + 1, end - options.overlapChars);
    while (!boundaries.has(next)) next += 1;
    start = next;
  }
  return chunks;
}
