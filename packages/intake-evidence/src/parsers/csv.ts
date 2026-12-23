import type { SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { decodeUtf8, normalizeText, type DocumentParser } from './types.js';

export const csvParser: DocumentParser = {
  id: 'csv', version: '1.0', mediaTypes: ['text/csv' satisfies SourceContentType],
  parse(bytes) {
    try {
      const text = normalizeText(decodeUtf8(bytes));
      if (!text) throw new Error('empty');
      validateCsv(text);
      return { text };
    } catch {
      throw new ParserError('MALFORMED_DOCUMENT', 'CSV document is malformed');
    }
  },
};

function validateCsv(text: string): void {
  let quoted = false;
  let afterQuote = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]!;
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') i += 1;
        else { quoted = false; afterQuote = true; }
      }
      continue;
    }
    if (afterQuote) {
      if (char === ',' || char === '\n') afterQuote = false;
      else throw new Error('invalid character after quote');
      continue;
    }
    if (char === '"') {
      if (i === 0 || text[i - 1] === ',' || text[i - 1] === '\n') quoted = true;
      else throw new Error('quote inside unquoted field');
    }
  }
  if (quoted) throw new Error('unterminated quote');
}
