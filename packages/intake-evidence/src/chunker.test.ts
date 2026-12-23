import { describe, expect, it } from 'vitest';
import { chunkDocument } from './chunker.js';
import { chunkOptions } from './chunker.js';

const encoder = new TextEncoder();

const assertOffsets = (text: string, chunks: ReturnType<typeof chunkDocument>) => {
  for (const chunk of chunks) {
    expect(text.slice(chunk.charStart, chunk.charEnd)).toBe(chunk.text);
    expect(encoder.encode(text.slice(0, chunk.charStart)).byteLength).toBe(chunk.byteStart);
    expect(encoder.encode(text.slice(0, chunk.charEnd)).byteLength).toBe(chunk.byteEnd);
  }
};

describe('deterministic chunking', () => {
  const paragraph = 'The quick brown fox jumps over the lazy dog. '.repeat(30);

  it('is deterministic for identical input', () => {
    const first = chunkDocument(paragraph, chunkOptions());
    const second = chunkDocument(paragraph, chunkOptions());
    expect(first).toEqual(second);
  });

  it('never exceeds the target size and keeps ordinals sequential', () => {
    const chunks = chunkDocument(paragraph, chunkOptions({ targetChars: 200, overlapChars: 0 }));
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((chunk, index) => {
      expect(chunk.ordinal).toBe(index);
      expect(chunk.text.length).toBeLessThanOrEqual(200);
    });
  });

  it('overlaps consecutive windows', () => {
    const chunks = chunkDocument(paragraph, chunkOptions({ targetChars: 200, overlapChars: 50 }));
    for (let i = 1; i < chunks.length; i += 1) {
      const previousTail = chunks[i - 1]!.text.slice(-50);
      expect(chunks[i]!.text.startsWith(previousTail)).toBe(true);
    }
  });

  it('covers the input without gaps', () => {
    const chunks = chunkDocument(paragraph, chunkOptions({ targetChars: 200, overlapChars: 20 }));
    expect(chunks[0]!.charStart).toBe(0);
    expect(chunks.at(-1)!.charEnd).toBe(paragraph.length);
    for (let i = 1; i < chunks.length; i += 1) {
      expect(chunks[i]!.charStart).toBeLessThanOrEqual(chunks[i - 1]!.charEnd);
    }
  });

  it('never splits a surrogate pair and reports exact offsets', () => {
    const text = '😀 hello '.repeat(80);
    const chunks = chunkDocument(text, chunkOptions({ targetChars: 25, overlapChars: 0 }));
    for (const chunk of chunks) {
      expect(chunk.text).not.toMatch(/^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/);
      expect([...chunk.text].length).toBeGreaterThan(0);
    }
    assertOffsets(text, chunks);
  });

  it('hashes each chunk over its utf-8 text', async () => {
    const chunks = chunkDocument('hello world', chunkOptions());
    expect(chunks).toHaveLength(1);
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode('hello world'));
    expect(chunks[0]!.sha256).toBe(
      [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join(''),
    );
  });

  it('makes forward progress when overlap lands inside a surrogate pair', () => {
    const chunks = chunkDocument('😀😀', chunkOptions({ targetChars: 2, overlapChars: 1 }));
    expect(chunks.map((chunk) => [chunk.charStart, chunk.charEnd])).toEqual([[0, 2], [2, 4]]);
  });
});
