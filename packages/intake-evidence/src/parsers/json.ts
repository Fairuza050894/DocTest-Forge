import type { SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { decodeUtf8, type DocumentParser } from './types.js';

export const jsonParser: DocumentParser = {
  id: 'json', version: '1.0', mediaTypes: ['application/json' satisfies SourceContentType],
  parse(bytes) {
    try {
      const parsed: unknown = JSON.parse(decodeUtf8(bytes));
      const text = JSON.stringify(parsed, null, 2);
      if (!text) throw new Error('empty');
      return { text };
    } catch {
      throw new ParserError('MALFORMED_DOCUMENT', 'JSON document is malformed');
    }
  },
};
