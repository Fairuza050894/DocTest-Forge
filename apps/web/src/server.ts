import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { renderClientAppJs } from './ui/client-app.js';
import { renderManualModuleJs } from './ui/manual-content.js';
import { renderStylesheet } from './ui/styles.js';

export interface WebServerOptions {
  apiBaseUrl?: string;
}

const BROWSER_COOKIE_NAME = 'doctest_web_session';
const UPSTREAM_COOKIE_NAME = '__Host-doctest_session';
const MAX_PROXY_BODY_BYTES = 36 * 1024 * 1024;

const BASE_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'no-referrer',
  'cache-control': 'no-store',
};

const HTML_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'";

function renderHtmlShell(): string {
  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DocTest Forge — Enterprise Governance Platform</title>
  <link rel="stylesheet" href="/assets/app.css" />
</head>
<body>
  <div id="app"></div>
  <script src="/assets/manual.js"></script>
  <script type="module" src="/assets/app.js"></script>
</body>
</html>
`;
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && value.length > 0) return value[0];
  return undefined;
}

function translateRequestCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';').map((part) => part.trim()).filter(Boolean);
  let sessionToken: string | undefined;
  const passthrough: string[] = [];
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const name = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (name === BROWSER_COOKIE_NAME) {
      sessionToken = val;
    } else if (name !== UPSTREAM_COOKIE_NAME) {
      passthrough.push(`${name}=${val}`);
    }
  }
  if (sessionToken !== undefined) {
    passthrough.push(`${UPSTREAM_COOKIE_NAME}=${sessionToken}`);
  }
  return passthrough.length > 0 ? passthrough.join('; ') : undefined;
}

function rewriteSetCookie(rawCookie: string): string {
  const segments = rawCookie.split(';').map((seg) => seg.trim()).filter(Boolean);
  const first = segments[0] ?? '';
  const eqIdx = first.indexOf('=');
  if (eqIdx <= 0) return rawCookie;
  const name = first.slice(0, eqIdx).trim();
  const value = first.slice(eqIdx + 1).trim();
  if (name !== UPSTREAM_COOKIE_NAME) return rawCookie;

  const attrs = ['Path=/', 'HttpOnly', 'SameSite=Lax'];
  for (const seg of segments.slice(1)) {
    if (/^max-age=/i.test(seg)) {
      attrs.push(seg);
    }
  }
  return `${BROWSER_COOKIE_NAME}=${value}; ${attrs.join('; ')}`;
}

async function readRequestBody(request: IncomingMessage, limitBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > limitBytes) {
      throw new Error('PAYLOAD_TOO_LARGE');
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

function writeJson(
  response: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string>,
): void {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    ...BASE_SECURITY_HEADERS,
    'content-type': 'application/json; charset=utf-8',
    ...extraHeaders,
  });
  response.end(body);
}

async function proxyApiRequest(
  request: IncomingMessage,
  response: ServerResponse,
  apiBaseUrl: string,
): Promise<void> {
  const method = (request.method ?? 'GET').toUpperCase();
  const reqUrl = request.url ?? '/api/v1';
  const base = apiBaseUrl.endsWith('/') ? apiBaseUrl.slice(0, -1) : apiBaseUrl;
  const targetUrl = `${base}${reqUrl}`;

  const upstreamHeaders: Record<string, string> = {};
  const forwardReqHeaders = ['content-type', 'x-csrf-token', 'idempotency-key', 'x-request-id', 'accept'];
  for (const headerName of forwardReqHeaders) {
    const val = firstHeader(request.headers[headerName]);
    if (val) upstreamHeaders[headerName] = val;
  }
  const translatedCookie = translateRequestCookie(firstHeader(request.headers.cookie));
  if (translatedCookie) upstreamHeaders.cookie = translatedCookie;

  let body: Buffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      const buf = await readRequestBody(request, MAX_PROXY_BODY_BYTES);
      if (buf.byteLength > 0) body = buf;
    } catch {
      writeJson(response, 413, {
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body exceeds proxy limit' },
      });
      return;
    }
  }

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(targetUrl, {
      method,
      headers: upstreamHeaders,
      body: body ? new Uint8Array(body) : undefined,
      redirect: 'manual',
    });
  } catch {
    writeJson(response, 502, {
      error: {
        code: 'UPSTREAM_UNAVAILABLE',
        message: 'Upstream API server is unreachable',
      },
    });
    return;
  }

  const outHeaders: Record<string, string | string[]> = { ...BASE_SECURITY_HEADERS };
  const forwardResHeaders = [
    'content-type',
    'content-disposition',
    'content-length',
    'x-csrf-token',
    'x-request-id',
    'idempotent-replayed',
    'cache-control',
  ];
  for (const headerName of forwardResHeaders) {
    const val = upstreamRes.headers.get(headerName);
    if (val !== null) outHeaders[headerName] = val;
  }
  const setCookies =
    typeof upstreamRes.headers.getSetCookie === 'function'
      ? upstreamRes.headers.getSetCookie()
      : [];
  if (setCookies.length > 0) {
    outHeaders['set-cookie'] = setCookies.map(rewriteSetCookie);
  }

  const status = upstreamRes.status;
  if (status === 204 || status === 205 || status === 304) {
    response.writeHead(status, outHeaders);
    response.end();
    return;
  }

  const resBytes = Buffer.from(await upstreamRes.arrayBuffer());
  response.writeHead(status, outHeaders);
  response.end(resBytes);
}

/**
 * Self-contained BFF web server hosting the DocTest Forge governance UI
 * and reverse-proxying /api/v1/* with seamless session cookie rewriting.
 */
export function createWebServer(options?: WebServerOptions): Server {
  const apiBaseUrl = options?.apiBaseUrl ?? process.env.API_BASE_URL ?? 'http://127.0.0.1:3000';
  const htmlBody = renderHtmlShell();
  const cssBody = renderStylesheet();
  const appJsBody = renderClientAppJs();

  const handleRequest = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const url = new URL(request.url ?? '/', 'http://web.invalid');
    const method = (request.method ?? 'GET').toUpperCase();
    const pathname = url.pathname;

    if (pathname.startsWith('/api/v1/') || pathname === '/api/v1') {
      await proxyApiRequest(request, response, apiBaseUrl);
      return;
    }

    if (method !== 'GET' && method !== 'HEAD') {
      writeJson(response, 405, {
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' },
      });
      return;
    }

    if (pathname === '/healthz') {
      writeJson(response, 200, { status: 'ok', service: 'web' });
      return;
    }

    if (pathname === '/assets/app.css') {
      response.writeHead(200, {
        ...BASE_SECURITY_HEADERS,
        'content-type': 'text/css; charset=utf-8',
      });
      response.end(method === 'HEAD' ? undefined : cssBody);
      return;
    }

    if (pathname === '/assets/app.js') {
      response.writeHead(200, {
        ...BASE_SECURITY_HEADERS,
        'content-type': 'text/javascript; charset=utf-8',
      });
      response.end(method === 'HEAD' ? undefined : appJsBody);
      return;
    }

    if (pathname === '/assets/manual.js') {
      const manualJs = renderManualModuleJs();
      response.writeHead(200, {
        ...BASE_SECURITY_HEADERS,
        'content-type': 'text/javascript; charset=utf-8',
      });
      response.end(method === 'HEAD' ? undefined : manualJs);
      return;
    }

    if (pathname === '/' || pathname === '/index.html') {
      response.writeHead(200, {
        ...BASE_SECURITY_HEADERS,
        'content-security-policy': HTML_CSP,
        'content-type': 'text/html; charset=utf-8',
      });
      response.end(method === 'HEAD' ? undefined : htmlBody);
      return;
    }

    writeJson(response, 404, {
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  };

  return createServer((request, response) => {
    void handleRequest(request, response).catch(() => {
      if (!response.headersSent) {
        writeJson(response, 500, {
          error: { code: 'INTERNAL_ERROR', message: 'Unexpected web server error' },
        });
      } else {
        response.end();
      }
    });
  });
}
