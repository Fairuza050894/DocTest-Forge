import type { SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { decodeUtf8, normalizeText, type DocumentParser } from './types.js';

export const htmlParser: DocumentParser = {
  id: 'html', version: '1.0', mediaTypes: ['text/html' satisfies SourceContentType],
  parse(bytes) {
    try {
      const html = decodeUtf8(bytes)
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<(head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
        .replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
        .replace(/<\/(?:p|div|section|article|header|footer|li|ul|ol|h[1-6]|tr|table|blockquote|pre)\s*>/gi, '\n\n')
        .replace(/<br\s*\/?\s*>/gi, '\n')
        .replace(/<[^>]*>/g, '');
      const text = normalizeText(decodeEntities(html).replace(/[\t ]+/g, ' ').replace(/ *\n */g, '\n'));
      if (!text) throw new Error('empty');
      return { text };
    } catch {
      throw new ParserError('MALFORMED_DOCUMENT', 'HTML document is malformed or contains no readable text');
    }
  },
};

function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] !== '#') return named[code.toLowerCase()] ?? entity;
    const point = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return Number.isInteger(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : '\uFFFD';
  });
}
