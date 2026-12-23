export type ParserErrorCode = 'UNSUPPORTED_CONTENT' | 'MALFORMED_DOCUMENT' | 'SOURCE_HASH_MISMATCH';

export class ParserError extends Error {
  constructor(
    readonly code: ParserErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ParserError';
  }
}
