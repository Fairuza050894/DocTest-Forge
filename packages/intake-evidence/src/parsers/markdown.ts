import type { SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { decodeUtf8, normalizeText, type DocumentParser } from './types.js';

export const markdownParser: DocumentParser = {
  id: 'markdown', version: '1.0', mediaTypes: ['text/markdown' satisfies SourceContentType],
  parse(bytes) {
    try {
      const text = normalizeText(decodeUtf8(bytes));
      if (!text) throw new Error('empty');
      return { text };
    } catch {
      throw new ParserError('MALFORMED_DOCUMENT', 'Markdown document is empty or invalid UTF-8');
    }
  },
};
