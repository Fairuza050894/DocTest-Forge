import type { SourceContentType } from '@doctest-forge/contracts';

export interface ParsedDocument {
  text: string;
}

export interface DocumentParser {
  readonly id: string;
  readonly version: string;
  readonly mediaTypes: readonly SourceContentType[];
  parse(bytes: Uint8Array): ParsedDocument;
}

export interface ParserRegistry {
  resolve(contentType: string): DocumentParser;
}

export function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('Document is not valid UTF-8');
  }
}

export function normalizeText(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim();
}

export function requireText(text: string): ParsedDocument {
  const normalized = normalizeText(text);
  if (!normalized) throw new Error('Document contains no readable text');
  return { text: normalized };
}
