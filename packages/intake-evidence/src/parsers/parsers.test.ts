import { describe, expect, it } from 'vitest';
import { ParserError } from '../errors.js';
import { createDefaultParserRegistry } from './registry.js';
import { makeDocx } from '../testing/docx-fixture.js';

const registry = createDefaultParserRegistry();
const encoder = new TextEncoder();

const parse = (contentType: string, text: string) =>
  registry.resolve(contentType).parse(encoder.encode(text));

describe('parser registry', () => {
  it('resolves every supported media type to a versioned parser', () => {
    for (const type of [
      'text/markdown',
      'text/plain',
      'application/json',
      'text/csv',
      'text/html',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]) {
      const parser = registry.resolve(type);
      expect(parser.mediaTypes).toContain(type);
      expect(parser.version).toMatch(/^\d+\.\d+$/);
    }
  });

  it('rejects unknown media types with a structured error', () => {
    expect(() => registry.resolve('application/x-msdownload')).toThrowError(ParserError);
    try {
      registry.resolve('application/x-msdownload');
    } catch (error) {
      expect((error as ParserError).code).toBe('UNSUPPORTED_CONTENT');
    }
  });
});

describe('text and markdown parsers', () => {
  it('normalizes line endings and keeps content', () => {
    expect(parse('text/plain', 'a\r\nb\rc').text).toBe('a\nb\nc');
    expect(parse('text/markdown', '# Title\r\n\r\nBody').text).toBe('# Title\n\nBody');
  });

  it('rejects empty documents', () => {
    expect(() => parse('text/plain', '')).toThrowError(ParserError);
  });
});

describe('json parser', () => {
  it('normalizes to stable pretty printed json', () => {
    expect(parse('application/json', '{"b":1,"a":[2]}').text).toBe('{\n  "b": 1,\n  "a": [\n    2\n  ]\n}');
  });

  it('fails closed on malformed json', () => {
    try {
      parse('application/json', '{"a":');
      expect.unreachable();
    } catch (error) {
      expect((error as ParserError).code).toBe('MALFORMED_DOCUMENT');
    }
  });
});

describe('csv parser', () => {
  it('accepts quoted fields and normalizes line endings', () => {
    expect(parse('text/csv', 'a,"b,c"\r\n1,2').text).toBe('a,"b,c"\n1,2');
  });

  it('rejects an unterminated quote', () => {
    try {
      parse('text/csv', 'a,"b');
      expect.unreachable();
    } catch (error) {
      expect((error as ParserError).code).toBe('MALFORMED_DOCUMENT');
    }
  });
});

describe('html parser', () => {
  it('strips tags, drops scripts, and decodes entities', () => {
    const parsed = parse(
      'text/html',
      '<html><head><title>T</title><script>alert(1)</script></head><body><p>Hello &amp; welcome</p><p>Bye &#39;now&#39;</p></body></html>',
    );
    expect(parsed.text).toBe('Hello & welcome\n\nBye \'now\'');
    expect(parsed.text).not.toContain('alert');
  });
});

describe('pdf text layer parser', () => {
  const pdf = (content: string) =>
    `%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< >>\n%%EOF\n`.replace(
      'trailer',
      `stream\n${content}\nendstream\ntrailer`,
    );

  it('extracts text from text-showing operators', () => {
    expect(parse('application/pdf', pdf('BT (Hello) Tj ( world) Tj ET')).text).toBe('Hello world');
  });

  it('rejects a scanned pdf without a text layer', () => {
    try {
      parse('application/pdf', pdf('q 612 0 0 792 0 0 cm /Im0 Do Q'));
      expect.unreachable();
    } catch (error) {
      expect((error as ParserError).code).toBe('UNSUPPORTED_CONTENT');
    }
  });
});

describe('docx parser', () => {
  it('extracts text from word/document.xml', async () => {
    const bytes = makeDocx(['<w:p><w:r><w:t>Hello</w:t></w:r></w:p>', '<w:p><w:r><w:t>World</w:t></w:r></w:p>']);
    const parsed = registry
      .resolve('application/vnd.openxmlformats-officedocument.wordprocessingml.document')
      .parse(bytes);
    expect(parsed.text).toBe('Hello\nWorld');
  });

  it('rejects a zip without document.xml', async () => {
    try {
      registry
        .resolve('application/vnd.openxmlformats-officedocument.wordprocessingml.document')
        .parse(makeDocx([], 'other.xml'));
      expect.unreachable();
    } catch (error) {
      expect((error as ParserError).code).toBe('MALFORMED_DOCUMENT');
    }
  });
});
