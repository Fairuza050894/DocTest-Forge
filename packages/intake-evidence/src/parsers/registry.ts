import { SOURCE_CONTENT_TYPES, type SourceContentType } from '@doctest-forge/contracts';
import { ParserError } from '../errors.js';
import { csvParser } from './csv.js';
import { docxTextParser } from './docx-text.js';
import { htmlParser } from './html.js';
import { jsonParser } from './json.js';
import { markdownParser } from './markdown.js';
import { pdfTextParser } from './pdf-text.js';
import { textParser } from './text.js';
import type { DocumentParser, ParserRegistry } from './types.js';

export function createDefaultParserRegistry(): ParserRegistry {
  const parsers = [markdownParser, textParser, jsonParser, csvParser, htmlParser, pdfTextParser, docxTextParser];
  const byType = new Map<string, DocumentParser>();
  for (const parser of parsers) {
    for (const mediaType of parser.mediaTypes) {
      if (byType.has(mediaType)) throw new Error(`Duplicate parser media type: ${mediaType}`);
      byType.set(mediaType, parser);
    }
  }
  if (byType.size !== SOURCE_CONTENT_TYPES.length) throw new Error('Parser registry does not cover supported content types');

  return {
    resolve(contentType: string): DocumentParser {
      const normalized = contentType.split(';', 1)[0]?.trim().toLowerCase();
      const parser = byType.get(normalized ?? '');
      if (!parser) throw new ParserError('UNSUPPORTED_CONTENT', 'Content type is not supported');
      return parser;
    },
  };
}

export function isSourceContentType(contentType: string): contentType is SourceContentType {
  return SOURCE_CONTENT_TYPES.includes(contentType.split(';', 1)[0]?.trim().toLowerCase() as SourceContentType);
}
