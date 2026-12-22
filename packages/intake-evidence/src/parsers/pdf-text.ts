import type { SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { decodeUtf8, normalizeText, type DocumentParser } from './types.js';

export const pdfTextParser: DocumentParser = {
  id: 'pdf-text', version: '1.0', mediaTypes: ['application/pdf' satisfies SourceContentType],
  parse(bytes) {
    try {
      const pdf = decodeUtf8(bytes);
      if (!pdf.startsWith('%PDF-')) throw new Error('not a PDF');
      const text: string[] = [];
      for (const block of pdf.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)) {
        const content = block[1]!;
        for (const match of content.matchAll(/\(((?:\\.|[^\\)])*)\)\s*Tj/g)) text.push(decodePdfString(match[1]!));
        for (const match of content.matchAll(/\[((?:\\.|[^\]])*)\]\s*TJ/g)) {
          for (const part of match[1]!.matchAll(/\(((?:\\.|[^\\)])*)\)/g)) text.push(decodePdfString(part[1]!));
        }
      }
      const result = normalizeText(text.join(''));
      if (!result) throw new ParserError('UNSUPPORTED_CONTENT', 'PDF has no extractable text layer');
      return { text: result };
    } catch (error) {
      if (error instanceof ParserError) throw error;
      throw new ParserError('MALFORMED_DOCUMENT', 'PDF document is malformed or unsupported');
    }
  },
};

function decodePdfString(value: string): string {
  return value.replace(/\\([nrtbf()\\])/g, (_match, escaped: string) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[escaped] ?? escaped)
    .replace(/\\([0-7]{1,3})/g, (_match, octal: string) => String.fromCharCode(Number.parseInt(octal, 8)))
    .replace(/\\\r?\n/g, '');
}
