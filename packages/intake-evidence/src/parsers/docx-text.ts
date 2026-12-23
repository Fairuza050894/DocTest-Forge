import type { SourceContentType } from '@doctest-forge/contracts';
import { inflateRawSync } from 'node:zlib';
import { ParserError } from '../errors.js';
import { normalizeText, type DocumentParser } from './types.js';

const MEDIA_TYPE: SourceContentType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_EXPANDED_BYTES = 25 * 1024 * 1024;

export const docxTextParser: DocumentParser = {
  id: 'docx-text',
  version: '1.0',
  mediaTypes: [MEDIA_TYPE],
  parse(bytes) {
    try {
      const xml = readDocumentXml(bytes);
      const paragraphs: string[] = [];
      for (const match of xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)) {
        const text = [...match[1]!.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)]
          .map((part) => decodeXml(part[1]!))
          .join('');
        if (text) paragraphs.push(text);
      }
      const result = normalizeText(paragraphs.join('\n'));
      if (!result) throw new ParserError('MALFORMED_DOCUMENT', 'DOCX contains no readable text');
      return { text: result };
    } catch (error) {
      if (error instanceof ParserError) throw error;
      throw new ParserError('MALFORMED_DOCUMENT', 'DOCX document is malformed');
    }
  },
};

function readDocumentXml(bytes: Uint8Array): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const start = Math.max(0, bytes.length - 65_557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= start; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('ZIP end record not found');
  const entryCount = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  for (let entry = 0; entry < entryCount; entry += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) throw new Error('Invalid ZIP directory');
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const expandedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    if (name === 'word/document.xml') {
      if ((flags & 1) !== 0) throw new Error('Encrypted ZIP entries are not supported');
      if (expandedSize > MAX_EXPANDED_BYTES) throw new Error('DOCX entry exceeds size limit');
      if (localOffset + 30 > bytes.length || view.getUint32(localOffset, true) !== 0x04034b50) throw new Error('Invalid local ZIP header');
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.subarray(dataStart, dataStart + compressedSize);
      if (compressed.length !== compressedSize) throw new Error('Truncated ZIP entry');
      let output: Uint8Array;
      if (method === 0) output = compressed;
      else if (method === 8) output = inflateRawSync(compressed, { maxOutputLength: MAX_EXPANDED_BYTES });
      else throw new Error('Unsupported ZIP compression');
      if (output.length !== expandedSize) throw new Error('Invalid expanded ZIP size');
      return new TextDecoder('utf-8', { fatal: true }).decode(output);
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('word/document.xml is missing');
}

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, code: string) => {
    if (code === 'amp') return '&';
    if (code === 'lt') return '<';
    if (code === 'gt') return '>';
    if (code === 'quot') return '"';
    if (code === 'apos') return "'";
    const point = code[1]?.toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number.parseInt(code.slice(1), 10);
    return Number.isFinite(point) && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  });
}
