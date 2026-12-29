/**
 * Zero-dependency 2-Tier Authenticated Browser & Multi-Route Exploration Engine.
 *
 * Tier 1 (`cdp_chromium`): Spawns local headless Chromium/Chrome via Chrome DevTools
 * Protocol (CDP) using Node 22 native WebSocket, with Fetch.enable SSRF interception,
 * origin-scoped ephemeral auth injection, CAPTCHA immediate halt, single-attempt
 * fail-closed form login, and bounded hydration settle timers (safe against SPAs
 * with persistent setInterval clocks).
 *
 * Tier 2 (`http_cookie_jar`): Pure-Node HTTP session + Set-Cookie jar fallback when
 * Chrome binary is absent or disabled (`CHROME_DISABLE=1`).
 *
 * Zero credential persistence: supplied password, cookieHeader, and bearerToken are
 * used transiently in memory only, never logged, never returned, and masked in notes.
 * Compiled under tsconfig.base.json `"lib": ["ES2022"]` (zero DOM lib globals).
 */

import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type {
  AuthExplorationSummary,
  BrownfieldDomElement,
  BrownfieldRouteItem,
  ExploredPageGateResult,
  ExploredPageRecord,
  SandboxAuthConfigInput,
} from '@doctest-forge/contracts';

interface MinimalWsEvent {
  data?: unknown;
}

interface MinimalWebSocket {
  addEventListener(type: string, listener: (ev: MinimalWsEvent) => void): void;
  removeEventListener?(type: string, listener: (ev: MinimalWsEvent) => void): void;
  send(data: string): void;
  close(): void;
  readyState: number;
}

interface CdpMessage {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  result?: Record<string, unknown>;
  error?: { message?: string };
}

export interface ObservedApiCall {
  method: string;
  path: string;
  status: number;
}

export interface AuthenticatedExplorationOptions {
  targetUrl: URL;
  authConfig?: SandboxAuthConfigInput;
  candidateRoutes?: readonly string[];
  validateSubRequest: (urlStr: string) => Promise<boolean>;
  redact: (text: string) => string;
  totalTimeoutMs?: number;
}

export interface AuthenticatedExplorationOutput {
  summary: AuthExplorationSummary;
  discoveredRoutes: BrownfieldRouteItem[];
  domElements: BrownfieldDomElement[];
  observedApis: ObservedApiCall[];
  consoleErrors: string[];
  blockedSsrfRequests: string[];
  a11yGapsCount: number;
  avgLoadMs: number;
  renderedHtmlSample: string;
}

const DEFAULT_CHROME_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const DESTRUCTIVE_OR_LOGOUT_RE =
  /\b(delete|hapus|remove|drop|reset|terminate|cancel|reject|pay|transfer|bayar|kirim\s*dana|logout|keluar|sign\s*out|log\s*out)\b/i;

const CAPTCHA_HTML_RE =
  /cf-turnstile|challenges\.cloudflare\.com|google\.com\/recaptcha|g-recaptcha|hcaptcha\.com|h-captcha|data-sitekey/i;

const LOGIN_PATH_RE = /\/(?:login|signin|sign-in|auth\/login|masuk)(?:[/?#]|$)/i;

function truncStr(value: string, max: number): string {
  const s = value.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : s.slice(0, Math.max(0, max - 1)) + '…';
}

function clampNum(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function maskUsername(username?: string): string {
  if (!username) return 'account';
  const trimmed = username.trim();
  if (trimmed.length <= 2) return trimmed[0] ? `${trimmed[0]}***` : '***';
  const atIdx = trimmed.indexOf('@');
  if (atIdx > 1) {
    return `${trimmed.slice(0, 2)}***${trimmed.slice(atIdx)}`;
  }
  return `${trimmed.slice(0, 2)}***`;
}

function normalizeRouteCandidate(raw: string, targetOrigin: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(?:javascript|mailto|tel|data|blob):/i.test(trimmed)) return null;
  if (DESTRUCTIVE_OR_LOGOUT_RE.test(trimmed)) return null;

  if (trimmed.startsWith('#') && trimmed.length > 1) {
    return `/${trimmed}`;
  }
  try {
    const resolved = new URL(trimmed, targetOrigin);
    if (resolved.origin !== targetOrigin) return null;
    if (/\.(?:css|js|mjs|png|jpe?g|svg|ico|woff2?|pdf|zip|map)$/i.test(resolved.pathname)) return null;
    if (/^\/(?:_nuxt|assets|static|favicon|images|fonts|__nuxt|api\/_auth\/logout|api\/auth\/logout)/i.test(resolved.pathname)) {
      return null;
    }
    if (resolved.pathname.includes('*')) return null;
    const hydratedPath = resolved.pathname.replace(/:([a-zA-Z0-9_]+)(?:\([^)]*\))?/g, '1').replace(/\(\)/g, '').replace(/\[[^\]]+\]/g, '1');
    const suffix = resolved.hash && resolved.hash.length > 1 ? resolved.hash : '';
    const candidate = `${hydratedPath || '/'}${suffix}`;
    return candidate.slice(0, 200);
  } catch {
    return null;
  }
}

function buildRouteDisplayPath(urlStr: string, origin: string): string {
  try {
    const u = new URL(urlStr, origin);
    const out = `${u.pathname || '/'}${u.search ? u.search.slice(0, 40) : ''}${u.hash ? u.hash.slice(0, 60) : ''}`;
    return truncStr(out || '/', 235);
  } catch {
    return truncStr(urlStr || '/', 235);
  }
}

function isLoginPath(pathOrUrl: string): boolean {
  return LOGIN_PATH_RE.test(pathOrUrl);
}

function classifyGateResult(opts: {
  requestedPath: string;
  finalPath: string;
  httpStatus: number;
  hasCaptcha: boolean;
  hasPasswordInput: boolean;
  authenticated: boolean;
}): ExploredPageGateResult {
  if (opts.hasCaptcha) return 'captcha_halted';
  if (opts.httpStatus >= 400 && opts.httpStatus !== 401 && opts.httpStatus !== 403) {
    return 'forbidden_or_error';
  }
  if (opts.httpStatus === 401 || opts.httpStatus === 403) {
    return opts.authenticated ? 'forbidden_or_error' : 'redirected_to_login';
  }
  const reqIsLogin = isLoginPath(opts.requestedPath);
  const finalIsLogin = isLoginPath(opts.finalPath);
  if (!reqIsLogin && finalIsLogin && !opts.authenticated) {
    return 'redirected_to_login';
  }
  if (!reqIsLogin && opts.hasPasswordInput && !opts.authenticated && opts.requestedPath !== '/') {
    return 'redirected_to_login';
  }
  if (opts.authenticated && !finalIsLogin) {
    return 'authenticated_rendered';
  }
  return 'public_rendered';
}

function classifyRouteSensitivity(pathStr: string): 'public' | 'internal' | 'regulated' {
  if (/pay|settle|transfer|wallet|invoice|ledger|billing|payment|bank|allowance|payroll|salary|audit/i.test(pathStr)) {
    return 'regulated';
  }
  if (/login|signin|health|status|public|docs|manual|faq|about/i.test(pathStr)) {
    return 'public';
  }
  return 'internal';
}

function parseCookieHeaderPairs(cookieHeader: string): Array<{ name: string; value: string }> {
  const out: Array<{ name: string; value: string }> = [];
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (name && value && !/[\r\n;]/.test(name) && !/[\r\n;]/.test(value)) {
      out.push({ name, value });
    }
  }
  return out;
}

function getWebSocketCtor(): (new (url: string) => MinimalWebSocket) | null {
  const ctor = (globalThis as unknown as { WebSocket?: new (url: string) => MinimalWebSocket }).WebSocket;
  return typeof ctor === 'function' ? ctor : null;
}

/**
 * Returns local Chrome/Chromium executable path, or `null` when unavailable
 * or explicitly disabled via `CHROME_DISABLE=1`.
 */
export function detectChromeBinary(): string | null {
  if (process.env.CHROME_DISABLE === '1') return null;
  const envBin = process.env.CHROME_BIN?.trim();
  if (envBin && existsSync(envBin)) return envBin;
  for (const candidate of DEFAULT_CHROME_PATHS) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

class CdpClient {
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void; timer: ReturnType<typeof setTimeout> }>();
  private readonly listeners = new Map<string, Array<(params: Record<string, unknown>) => void>>();
  private closed = false;

  constructor(private readonly ws: MinimalWebSocket) {
    ws.addEventListener('message', (ev) => {
      const raw = typeof ev.data === 'string' ? ev.data : '';
      if (!raw) return;
      let msg: CdpMessage;
      try {
        msg = JSON.parse(raw) as CdpMessage;
      } catch {
        return;
      }
      if (typeof msg.id === 'number') {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          clearTimeout(entry.timer);
          if (msg.error) {
            entry.reject(new Error(msg.error.message ?? 'CDP error'));
          } else {
            entry.resolve(msg.result ?? {});
          }
        }
      } else if (msg.method) {
        const list = this.listeners.get(msg.method);
        if (list) {
          const params = msg.params ?? {};
          for (const fn of list) fn(params);
        }
      }
    });
    ws.addEventListener('close', () => {
      this.closed = true;
      for (const [, entry] of this.pending) {
        clearTimeout(entry.timer);
        entry.reject(new Error('CDP socket closed'));
      }
      this.pending.clear();
    });
  }

  on(method: string, handler: (params: Record<string, unknown>) => void): void {
    const existing = this.listeners.get(method) ?? [];
    existing.push(handler);
    this.listeners.set(method, existing);
  }

  send(method: string, params?: Record<string, unknown>, timeoutMs = 5000): Promise<Record<string, unknown>> {
    if (this.closed) return Promise.reject(new Error('CDP socket already closed'));
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout on ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.ws.send(JSON.stringify({ id, method, ...(params ? { params } : {}) }));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err instanceof Error ? err : new Error('CDP send failed'));
      }
    });
  }

  waitForEvent(method: string, timeoutMs: number): Promise<boolean> {
    return new Promise((resolve) => {
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        const list = this.listeners.get(method);
        if (list) {
          const idx = list.indexOf(handler);
          if (idx >= 0) list.splice(idx, 1);
        }
        resolve(ok);
      };
      const handler = () => finish(true);
      const timer = setTimeout(() => finish(false), timeoutMs);
      this.on(method, handler);
    });
  }

  close(): void {
    this.closed = true;
    try {
      this.ws.close();
    } catch {
      // ignore close errors
    }
  }
}

async function waitForWsOpen(ws: MinimalWebSocket, timeoutMs = 4000): Promise<void> {
  if (ws.readyState === 1) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('WebSocket open timeout')), timeoutMs);
    ws.addEventListener('open', () => {
      clearTimeout(timer);
      resolve();
    });
    ws.addEventListener('error', () => {
      clearTimeout(timer);
      reject(new Error('WebSocket connection error'));
    });
  });
}

async function launchChromeForCdp(chromePath: string, tmpDir: string): Promise<{ proc: ChildProcess; port: number }> {
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--incognito',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-dev-shm-usage',
      '--mute-audio',
      '--window-size=1440,900',
      '--remote-debugging-port=0',
      `--user-data-dir=${tmpDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );

  const port = await new Promise<number>((resolve, reject) => {
    let stderrBuf = '';
    const timer = setTimeout(() => reject(new Error('Chrome DevTools startup timeout')), 6000);
    const onErr = (chunk: Buffer) => {
      stderrBuf += chunk.toString('utf8');
      const match = /DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//i.exec(stderrBuf);
      if (match && match[1]) {
        clearTimeout(timer);
        proc.stderr?.off('data', onErr);
        resolve(Number(match[1]));
      }
    };
    proc.stderr?.on('data', onErr);
    proc.once('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early with code ${String(code)}`));
    });
  });

  return { proc, port };
}

interface DomInspectionSnapshot {
  finalUrl: string;
  finalPath: string;
  title: string;
  hasCaptcha: boolean;
  hasPasswordInput: boolean;
  hasAlertError: boolean;
  alertText: string;
  formsCount: number;
  interactiveCount: number;
  a11yGaps: number;
  links: string[];
  domElements: Array<{
    tag: string;
    label: string;
    rawSelector: string;
    recommendedLocator: string;
    testability: 'resilient' | 'needs_testid' | 'brittle';
  }>;
  htmlSnippet: string;
}

const DOM_INSPECTOR_EXPR = `(() => {
  const safeText = (s, n) => String(s || '').replace(/\\s+/g, ' ').trim().slice(0, n);
  const hasCaptcha = Boolean(
    document.querySelector('iframe[src*="recaptcha" i], iframe[src*="hcaptcha" i], iframe[src*="turnstile" i], .cf-turnstile, .g-recaptcha, .h-captcha, [data-sitekey]')
  );
  const hasPasswordInput = Boolean(document.querySelector('input[type="password"]'));
  const alertEl = document.querySelector('[role="alert"], .error-message, .alert-danger');
  const alertText = alertEl ? safeText(alertEl.textContent, 160) : '';
  const hasAlertError = Boolean(alertText && /invalid|incorrect|salah|gagal|failed|wrong|unauthorized|error|denied|required/i.test(alertText));
  const formsCount = document.querySelectorAll('form').length;
  const interactives = Array.from(document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], [role="menuitem"], [role="tab"]'));
  let a11yGaps = 0;
  const domElements = [];
  const seenSel = new Set();
  for (const el of interactives) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'input' && el.getAttribute('type') === 'password' && el.value) {
      // Never inspect password values
    }
    const id = el.getAttribute('id') || '';
    const testId = el.getAttribute('data-testid') || el.getAttribute('data-test') || '';
    const aria = el.getAttribute('aria-label') || '';
    const name = el.getAttribute('name') || '';
    const placeholder = el.getAttribute('placeholder') || '';
    const roleAttr = el.getAttribute('role') || '';
    let label = aria || '';
    if (!label && id) {
      const lbl = document.querySelector('label[for="' + id.replace(/"/g, '') + '"]');
      if (lbl) label = lbl.textContent || '';
    }
    if (!label) label = (tag === 'input' || tag === 'textarea') ? (placeholder || name) : (el.textContent || placeholder || name);
    label = safeText(label, 90);
    if ((tag === 'button' || tag === 'a' || tag === 'input' || tag === 'select') && !aria && !label) {
      a11yGaps += 1;
    }
    if (domElements.length < 18 && label) {
      const rawSelector = id
        ? (tag + '#' + id.slice(0, 48))
        : name
          ? (tag + '[name="' + name.slice(0, 40) + '"]')
          : testId
            ? ('[data-testid="' + testId.slice(0, 40) + '"]')
            : (tag + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/)[0].slice(0, 28) : ''));
      if (!seenSel.has(rawSelector)) {
        seenSel.add(rawSelector);
        let rec = '';
        let testability = 'needs_testid';
        if (testId) {
          rec = "getByTestId('" + testId.slice(0, 50) + "')";
          testability = 'resilient';
        } else if (tag === 'button' || roleAttr === 'button') {
          rec = "getByRole('button', { name: /" + label.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&').slice(0, 36) + "/i })";
          testability = aria ? 'resilient' : 'needs_testid';
        } else if (tag === 'a') {
          rec = "getByRole('link', { name: /" + label.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&').slice(0, 36) + "/i })";
          testability = 'needs_testid';
        } else if (tag === 'input' || tag === 'textarea' || tag === 'select') {
          if (aria || (id && document.querySelector('label[for="' + id.replace(/"/g, '') + '"]'))) {
            rec = "getByLabel(/" + label.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&').slice(0, 36) + "/i)";
            testability = 'resilient';
          } else if (placeholder) {
            rec = "getByPlaceholder(/" + placeholder.replace(/[.*+?^$()|[\\]\\\\]/g, '\\\\$&').slice(0, 36) + "/i)";
            testability = 'needs_testid';
          } else {
            rec = "locator('" + rawSelector.replace(/'/g, '') + "')";
            testability = 'brittle';
          }
        } else {
          rec = "locator('" + rawSelector.replace(/'/g, '') + "')";
          testability = 'brittle';
        }
        domElements.push({ tag, label, rawSelector: safeText(rawSelector, 160), recommendedLocator: safeText(rec, 200), testability });
      }
    }
  }
  const links = [];
  const seenHref = new Set();
  for (const a of document.querySelectorAll('a[href], [data-view]')) {
    const dv = a.getAttribute('data-view');
    if (dv && /^[a-z0-9_-]{2,32}$/i.test(dv)) {
      const h = '#' + dv;
      if (!seenHref.has(h)) { seenHref.add(h); links.push(h); }
    }
    const href = a.getAttribute('href') || '';
    if (href && !seenHref.has(href) && links.length < 40) {
      seenHref.add(href);
      links.push(href);
    }
  }
  const loc = window.location;
  const htmlSample = (document.documentElement ? document.documentElement.outerHTML : '').slice(0, 8000);
  return {
    finalUrl: String(loc.href),
    finalPath: (loc.pathname || '/') + (loc.hash || ''),
    title: safeText(document.title, 180),
    hasCaptcha,
    hasPasswordInput,
    hasAlertError,
    alertText,
    formsCount,
    interactiveCount: interactives.length,
    a11yGaps,
    links,
    domElements,
    htmlSnippet: htmlSample,
  };
})()`;

async function evaluateJson<T>(cdp: CdpClient, expression: string, timeoutMs = 4500): Promise<T | null> {
  try {
    const res = await cdp.send(
      'Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: false },
      timeoutMs,
    );
    const result = res.result as { value?: unknown } | undefined;
    return (result?.value as T | undefined) ?? null;
  } catch {
    return null;
  }
}

async function runCdpExploration(
  chromePath: string,
  options: AuthenticatedExplorationOptions,
): Promise<AuthenticatedExplorationOutput> {
  const wsCtor = getWebSocketCtor();
  if (!wsCtor) throw new Error('Node WebSocket API unavailable');

  const authCfg = options.authConfig;
  const strategy = authCfg?.strategy ?? 'none';
  const maxPages = clampNum(authCfg?.maxPagesToExplore ?? 10, 1, 60);
  const totalDeadline = Date.now() + clampNum(options.totalTimeoutMs ?? 38_000, 8_000, 120_000);
  const targetOrigin = options.targetUrl.origin;

  const reaStepsLog: string[] = [];
  const logRea = (phase: 'REASON' | 'ACT' | 'EXPLORE' | 'VERIFY', msg: string) => {
    if (reaStepsLog.length >= 75) return;
    reaStepsLog.push(truncStr(options.redact(`[${phase}] ${msg}`), 255));
  };

  // Ephemeral copies wiped after auth step
  let ephemeralUsername = authCfg?.username ?? '';
  let ephemeralPassword = authCfg?.password ?? '';
  let ephemeralBearer = authCfg?.bearerToken ?? '';
  let ephemeralCookie = authCfg?.cookieHeader ?? '';

  const tmpDir = mkdtempSync(join(tmpdir(), 'dtf-cdp-'));
  let proc: ChildProcess | null = null;
  let cdp: CdpClient | null = null;

  const exploredPages: ExploredPageRecord[] = [];
  const discoveredRoutes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const domElements: BrownfieldDomElement[] = [];
  const domSeen = new Set<string>();
  const observedApiMap = new Map<string, ObservedApiCall>();
  const consoleErrors: string[] = [];
  const blockedSsrfRequests: string[] = [];
  let a11yGapsCount = 0;
  let renderedHtmlSample = '';
  let loginAttempted = false;
  let authenticated = strategy === 'cookie_header' || strategy === 'bearer_token';
  let authNote =
    strategy === 'cookie_header'
      ? 'Ephemeral session cookie header injected (origin-scoped; zero persistence).'
      : strategy === 'bearer_token'
        ? 'Ephemeral Bearer token injected (origin-scoped; zero persistence).'
        : 'Public & protected auth-guard verification mode (no credentials supplied).';

  const currentPageApis = new Set<string>();
  let currentPageConsoleErrors = 0;
  let currentPageMainStatus = 200;
  const requestUrlById = new Map<string, { method: string; url: string; resourceType: string }>();

  const addRoute = (method: string, pathStr: string, purpose: string, authRequired: boolean) => {
    const cleanPath = truncStr(pathStr.split('?')[0] || '/', 195);
    if (cleanPath.includes('*')) return;
    const key = `${method.toUpperCase()} ${cleanPath}`;
    if (routeSeen.has(key) || discoveredRoutes.length >= 110) return;
    routeSeen.add(key);
    discoveredRoutes.push({
      path: cleanPath,
      method: method.toUpperCase().slice(0, 8),
      purpose: truncStr(options.redact(purpose), 255),
      authRequired,
      dataSensitivity: classifyRouteSensitivity(cleanPath),
    });
  };

  try {
    const launched = await launchChromeForCdp(chromePath, tmpDir);
    proc = launched.proc;

    const listRes = await fetch(`http://127.0.0.1:${launched.port}/json/list`, {
      signal: AbortSignal.timeout(3000),
    });
    const targets = (await listRes.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
    let pageWsUrl = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl)?.webSocketDebuggerUrl ?? '';
    if (!pageWsUrl) {
      const newRes = await fetch(`http://127.0.0.1:${launched.port}/json/new?about:blank`, {
        method: 'PUT',
        signal: AbortSignal.timeout(3000),
      });
      const created = (await newRes.json()) as { webSocketDebuggerUrl?: string };
      pageWsUrl = created.webSocketDebuggerUrl ?? '';
    }
    if (!pageWsUrl) throw new Error('Unable to acquire CDP page target');

    const ws = new wsCtor(pageWsUrl);
    await waitForWsOpen(ws, 4000);
    cdp = new CdpClient(ws);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    // Origin-scoped SSRF guard + ephemeral Cookie / Bearer injection (works for __Host- cookies over localhost too!)
    await cdp.send('Fetch.enable', {
      patterns: [{ urlPattern: '*', requestStage: 'Request' }],
    });
    cdp.on('Fetch.requestPaused', (params) => {
      const requestId = String(params.requestId ?? '');
      const reqObj = params.request as { url?: string; headers?: Record<string, string> } | undefined;
      const reqUrl = String(reqObj?.url ?? '');
      if (!requestId) return;
      if (reqUrl.startsWith('data:') || reqUrl.startsWith('blob:') || reqUrl === 'about:blank') {
        void cdp?.send('Fetch.continueRequest', { requestId }).catch(() => undefined);
        return;
      }
      void (async () => {
        const allowed = await options.validateSubRequest(reqUrl).catch(() => false);
        if (!allowed) {
          if (blockedSsrfRequests.length < 20) {
            const safeUrl = options.redact(truncStr(reqUrl, 160));
            if (!blockedSsrfRequests.includes(safeUrl)) blockedSsrfRequests.push(safeUrl);
          }
          await cdp?.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => undefined);
          return;
        }
        // Inject Authorization Bearer or Cookie ONLY for the target origin (never third-party hosts!)
        let sameOrigin = false;
        try {
          sameOrigin = new URL(reqUrl).origin === targetOrigin;
        } catch {
          sameOrigin = false;
        }
        const injectBearer = sameOrigin && strategy === 'bearer_token' && Boolean(ephemeralBearer);
        const injectCookie = sameOrigin && strategy === 'cookie_header' && Boolean(ephemeralCookie);
        if (injectBearer || injectCookie) {
          const origHeaders = reqObj?.headers ?? {};
          const nextHeaders = Object.entries(origHeaders)
            .filter(([k]) => {
              const low = k.toLowerCase();
              if (injectBearer && low === 'authorization') return false;
              if (injectCookie && low === 'cookie') return false;
              return true;
            })
            .map(([name, value]) => ({ name, value }));
          if (injectBearer) nextHeaders.push({ name: 'Authorization', value: `Bearer ${ephemeralBearer}` });
          if (injectCookie) nextHeaders.push({ name: 'Cookie', value: ephemeralCookie });
          await cdp?.send('Fetch.continueRequest', { requestId, headers: nextHeaders }).catch(() => undefined);
          return;
        }
        await cdp?.send('Fetch.continueRequest', { requestId }).catch(() => undefined);
      })();
    });

    cdp.on('Network.requestWillBeSent', (params) => {
      const reqId = String(params.requestId ?? '');
      const req = params.request as { url?: string; method?: string } | undefined;
      const resType = String(params.type ?? '');
      if (reqId && req?.url) {
        requestUrlById.set(reqId, {
          method: String(req.method ?? 'GET').toUpperCase(),
          url: req.url,
          resourceType: resType,
        });
      }
    });

    cdp.on('Network.responseReceived', (params) => {
      const reqId = String(params.requestId ?? '');
      const resObj = params.response as { url?: string; status?: number } | undefined;
      const resType = String(params.type ?? '');
      const status = Number(resObj?.status ?? 0);
      const tracked = requestUrlById.get(reqId);
      const urlStr = String(resObj?.url ?? tracked?.url ?? '');
      if (resType === 'Document' && urlStr.startsWith(targetOrigin)) {
        currentPageMainStatus = status || currentPageMainStatus;
      }
      if ((resType === 'XHR' || resType === 'Fetch') && urlStr.startsWith(targetOrigin)) {
        try {
          const u = new URL(urlStr);
          const apiPath = u.pathname
            .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:id')
            .replace(/\/user\/[^/?#]+/gi, '/user/:userId')
            .replace(/\/\d+(?=\/|$)/g, '/:id');
          const method = tracked?.method ?? 'GET';
          const key = `${method} ${apiPath}`;
          currentPageApis.add(key);
          if (observedApiMap.size < 80) {
            observedApiMap.set(key, { method, path: truncStr(apiPath, 195), status });
          }
        } catch {
          // ignore malformed URL
        }
      }
    });

    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (String(params.type ?? '') === 'error') {
        currentPageConsoleErrors += 1;
        const args = Array.isArray(params.args) ? (params.args as Array<{ value?: unknown; description?: string }>) : [];
        const text = args.map((a) => String(a.value ?? a.description ?? '')).join(' ');
        if (text && consoleErrors.length < 15) {
          consoleErrors.push(truncStr(options.redact(text), 220));
        }
      }
    });

    cdp.on('Runtime.exceptionThrown', (params) => {
      currentPageConsoleErrors += 1;
      const details = params.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined;
      const msg = details?.exception?.description ?? details?.text ?? 'Uncaught runtime exception';
      if (consoleErrors.length < 15) {
        consoleErrors.push(truncStr(options.redact(msg), 220));
      }
    });

    const navigateAndSettle = async (fullUrl: string, waitLoadMs = 5500, settleMs = 1100): Promise<number> => {
      currentPageApis.clear();
      currentPageConsoleErrors = 0;
      currentPageMainStatus = 200;
      const t0 = Date.now();
      const loadWaiter = cdp!.waitForEvent('Page.loadEventFired', waitLoadMs);
      await cdp!.send('Page.navigate', { url: fullUrl }, waitLoadMs).catch(() => undefined);
      await loadWaiter;
      await sleep(settleMs);
      return Date.now() - t0;
    };

    const routeQueue: string[] = [];
    const queuedSet = new Set<string>();
    const enqueueRoute = (raw: string) => {
      const norm = normalizeRouteCandidate(raw, targetOrigin);
      if (!norm || queuedSet.has(norm)) return;
      queuedSet.add(norm);
      routeQueue.push(norm);
    };

    // Always seed entry URL + supplied bundle routes
    enqueueRoute(options.targetUrl.pathname + (options.targetUrl.hash || ''));
    if (options.candidateRoutes) {
      for (const r of options.candidateRoutes) enqueueRoute(r);
    }

    // Step A: Ephemeral Single-Attempt Form Login (ONLY if user explicitly supplied credentials)
    if (strategy === 'form_login') {
      if (!ephemeralUsername || !ephemeralPassword) {
        authNote = 'Form login requested without username/password; ran public auth-guard exploration.';
        logRea('REASON', 'No credentials supplied for form_login; proceeding with unauthenticated auth-guard exploration.');
      } else {
        const loginTargetUrl = authCfg?.loginUrl
          ? new URL(authCfg.loginUrl, targetOrigin).toString()
          : options.targetUrl.toString();
        const loginAllowed = await options.validateSubRequest(loginTargetUrl).catch(() => false);
        if (!loginAllowed) {
          authNote = 'Login URL blocked by SSRF security policy; login aborted.';
          logRea('VERIFY', 'Login URL blocked by SSRF guard.');
        } else {
          const uSel = authCfg?.usernameSelector || '#username, input[autocomplete="username"], input[name*="user" i], input[name*="login" i], input[type="email"], input[type="text"]:not([readonly])';
          const pSel = authCfg?.passwordSelector || '#password, input[type="password"]';
          const sSel = authCfg?.submitSelector || 'button[type="submit"], input[type="submit"]';
          logRea('REASON', `Opening login screen at ${buildRouteDisplayPath(loginTargetUrl, targetOrigin)} (max 1 attempt, zero persistence).`);
          await navigateAndSettle(loginTargetUrl, 7000, 900);
          // Poll until username input hydrates on client-rendered SPAs (e.g. Nuxt 3 data-ssr="false")
          for (let hAttempt = 0; hAttempt < 14 && Date.now() < totalDeadline; hAttempt++) {
            const ready = await evaluateJson<boolean>(cdp, `Boolean(document.querySelector(${JSON.stringify(uSel)}) || document.querySelector('iframe[src*="recaptcha" i], iframe[src*="turnstile" i], .cf-turnstile, .g-recaptcha, [data-sitekey]'))`);
            if (ready) break;
            await sleep(500);
          }
          const preSnap = await evaluateJson<DomInspectionSnapshot>(cdp, DOM_INSPECTOR_EXPR);
          if (preSnap?.hasCaptcha) {
            authNote = 'CAPTCHA/anti-bot gate detected on login page; halted immediately per policy.';
            logRea('VERIFY', 'CAPTCHA challenge detected; halted login without bypass.');
            exploredPages.push({
              path: buildRouteDisplayPath(loginTargetUrl, targetOrigin),
              finalPath: truncStr(preSnap.finalPath || '/', 235),
              httpStatus: currentPageMainStatus,
              title: truncStr(options.redact(preSnap.title || ''), 195),
              authGateResult: 'captcha_halted',
              interactiveCount: preSnap.interactiveCount || 0,
              formsCount: preSnap.formsCount || 0,
              apiCallsObserved: currentPageApis.size,
              consoleErrors: currentPageConsoleErrors,
              loadMs: 1250,
            });
            ephemeralUsername = '';
            ephemeralPassword = '';
            return finalizeOutput();
          }

          // Optional pre-login role tab ("Masuk Sebagai" e.g. Pancaran vs External on Reka UI tabs)
          if (authCfg?.loginAsRole) {
            const roleClicked = await evaluateJson<{ text?: string } | null>(
              cdp,
              `(() => {
                const target = ${JSON.stringify(authCfg.loginAsRole)}.trim().toLowerCase();
                const candidates = Array.from(document.querySelectorAll('[role="tab"], [role="radio"], button, label'));
                const match = candidates.find(el => {
                  const tx = (el.textContent || '').replace(/\\s+/g, ' ').trim().toLowerCase();
                  return tx === target;
                }) || candidates.find(el => {
                  const tx = (el.textContent || '').replace(/\\s+/g, ' ').trim().toLowerCase();
                  return tx.length > 0 && tx.length < 40 && tx.includes(target) && el.getAttribute('type') !== 'submit';
                });
                if (!match) return null;
                for (const evType of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
                  match.dispatchEvent(new MouseEvent(evType, { bubbles: true, cancelable: true, view: window }));
                }
                return { text: (match.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40) };
              })()`,
            );
            if (roleClicked?.text) {
              logRea('ACT', `Selected login role tab "${roleClicked.text}" using pointer+mouse sequence.`);
              await sleep(350);
            }
          } else if (authCfg?.preLoginClickSelector) {
            const safePreSel = JSON.stringify(authCfg.preLoginClickSelector);
            await evaluateJson(
              cdp,
              `(() => { const el = document.querySelector(${safePreSel}); if (!el) return false; for (const evType of ['pointerdown','mousedown','pointerup','mouseup','click']) { el.dispatchEvent(new MouseEvent(evType, { bubbles: true, cancelable: true, view: window })); } return true; })()`,
            );
            logRea('ACT', `Clicked pre-login selector "${authCfg.preLoginClickSelector}".`);
            await sleep(400);
          }

          const maskedUser = maskUsername(ephemeralUsername);
          const beforeUrl = preSnap?.finalUrl ?? loginTargetUrl;

          // Strictly ONE login attempt using real CDP keyboard Input.insertText (Vue 3 / VeeValidate / React / HTML safe)
          loginAttempted = true;
          const focusUser = await evaluateJson<boolean>(
            cdp,
            `(() => { const u = document.querySelector(${JSON.stringify(uSel)}); if (!u) return false; u.focus(); u.value = ''; u.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`,
          );
          let submitted = false;
          if (focusUser) {
            await cdp.send('Input.insertText', { text: ephemeralUsername });
            await sleep(200);
            const focusPass = await evaluateJson<boolean>(
              cdp,
              `(() => { const p = document.querySelector(${JSON.stringify(pSel)}); if (!p) return false; p.focus(); p.value = ''; p.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`,
            );
            if (focusPass) {
              await cdp.send('Input.insertText', { text: ephemeralPassword });
              await sleep(260);
              const subRes = await evaluateJson<{ ok: boolean }>(
                cdp,
                `(() => {
                  const btn = document.querySelector(${JSON.stringify(sSel)});
                  if (btn && typeof btn.click === 'function') { btn.click(); return { ok: true }; }
                  const p = document.querySelector(${JSON.stringify(pSel)});
                  const form = p ? p.closest('form') : null;
                  if (form && typeof form.requestSubmit === 'function') { form.requestSubmit(); return { ok: true }; }
                  if (form && typeof form.submit === 'function') { form.submit(); return { ok: true }; }
                  return { ok: false };
                })()`,
              );
              submitted = Boolean(subRes?.ok);
            }
          }
          // Wipe ephemeral credential strings immediately after single submit
          ephemeralUsername = '';
          ephemeralPassword = '';

          if (!submitted) {
            authNote = `Single-attempt login form probe could not locate/submit fields.`;
            logRea('VERIFY', 'Login form fields or submit control not found.');
          } else {
            logRea('ACT', `Submitted single-attempt login via CDP keyboard Input.insertText as ${maskedUser}.`);
            let postSnap: DomInspectionSnapshot | null = null;
            for (let poll = 0; poll < 7 && Date.now() < totalDeadline; poll++) {
              await sleep(poll === 0 ? 1100 : 800);
              postSnap = await evaluateJson<DomInspectionSnapshot>(cdp, DOM_INSPECTOR_EXPR);
              if (postSnap && ((postSnap.finalUrl !== beforeUrl && !isLoginPath(postSnap.finalPath)) || postSnap.hasAlertError)) {
                break;
              }
            }
            const movedAway = Boolean(postSnap && postSnap.finalUrl !== beforeUrl && !isLoginPath(postSnap.finalPath));
            const authApi2xx = Array.from(observedApiMap.values()).some(
              (a) => /login|auth|session|me/i.test(a.path) && a.status >= 200 && a.status < 300,
            );
            const pwGone = Boolean(postSnap && !postSnap.hasPasswordInput && !postSnap.hasAlertError);
            const login401 = Array.from(observedApiMap.values()).some(
              (a) => /login|auth/i.test(a.path) && (a.status === 401 || a.status === 403),
            );
            authenticated = !login401 && !postSnap?.hasAlertError && (movedAway || (pwGone && (authApi2xx || currentPageMainStatus < 400)));
            const roleSuffix = authCfg?.loginAsRole ? ` (role: ${authCfg.loginAsRole})` : '';
            authNote = authenticated
              ? `Authenticated via single-attempt CDP keyboard login as ${maskedUser}${roleSuffix} (zero persistence).`
              : `Single-attempt login rejected for ${maskedUser}${roleSuffix}; stopped fail-closed without retry.`;
            logRea('VERIFY', authNote);

            if (postSnap && authenticated) {
              enqueueRoute(postSnap.finalPath);
              for (const lnk of postSnap.links) enqueueRoute(lnk);
              if (postSnap.htmlSnippet && !renderedHtmlSample) {
                renderedHtmlSample = options.redact(postSnap.htmlSnippet.slice(0, 8000));
              }
              // REA Phase: Expand collapsed sidebar accordions one-by-one to harvest all authenticated sub-menus
              if (authCfg?.enableReaExploration !== false) {
                await sleep(800);
                const accordionMeta = await evaluateJson<{ expanded: number; links: string[] }>(
                  cdp,
                  `(() => {
                    const skipRe = /keluar|logout|sign\\s*out|hapus|delete|ciutkan|toggle|tema|bahasa|profil/i;
                    const seenTxt = new Set();
                    const foundLinks = new Set();
                    const harvest = () => {
                      for (const a of document.querySelectorAll('a[href]')) {
                        const h = a.getAttribute('href');
                        if (h && h.startsWith('/')) foundLinks.add(h);
                      }
                    };
                    harvest();
                    const triggers = Array.from(document.querySelectorAll('aside button, nav button, [aria-expanded="false"], [data-state="closed"]'));
                    let count = 0;
                    for (const b of triggers) {
                      const txt = (b.textContent || '').replace(/\\s+/g, ' ').trim();
                      const aria = b.getAttribute('aria-label') || '';
                      if (!txt || txt.length > 40 || skipRe.test(txt + ' ' + aria) || seenTxt.has(txt)) continue;
                      seenTxt.add(txt);
                      if (b.getAttribute('aria-expanded') === 'true' || b.getAttribute('data-state') === 'open') continue;
                      try { b.click(); count += 1; harvest(); } catch {}
                    }
                    return { expanded: count, links: Array.from(foundLinks).slice(0, 80) };
                  })()`,
                  6000,
                );
                if (accordionMeta) {
                  for (const lnk of accordionMeta.links) enqueueRoute(lnk);
                  logRea('EXPLORE', `REA expanded ${accordionMeta.expanded} nav group(s), harvested ${accordionMeta.links.length} authenticated menu links.`);
                }
              }
            }
          }
        }
      }
    }

    // Step B: Autonomous Multi-Route Exploration Queue (with fast Vue/Nuxt SPA router traversal when authenticated!)
    let queueIdx = 0;
    let lastOriginPath = '';
    while (queueIdx < routeQueue.length && exploredPages.length < maxPages && Date.now() < totalDeadline) {
      const reqRoute = routeQueue[queueIdx++]!;
      if (authenticated && isLoginPath(reqRoute) && routeQueue.length > 1) continue;
      const fullTarget = new URL(reqRoute, targetOrigin).toString();
      const targetAllowed = await options.validateSubRequest(fullTarget).catch(() => false);
      if (!targetAllowed) continue;

      const isSameDocHashNav =
        reqRoute.includes('#') && lastOriginPath !== '' && fullTarget.split('#')[0] === lastOriginPath.split('#')[0];

      let loadMs = 0;
      let navigatedViaSpaRouter = false;
      if (isSameDocHashNav) {
        currentPageApis.clear();
        currentPageConsoleErrors = 0;
        const t0 = Date.now();
        const hashPart = fullTarget.slice(fullTarget.indexOf('#'));
        await evaluateJson(cdp, `(() => { window.location.hash = ${JSON.stringify(hashPart)}; return true; })()`);
        await sleep(550);
        loadMs = Date.now() - t0;
      } else if (authenticated && !reqRoute.includes('#') && exploredPages.length >= 1) {
        // Attempt in-app SPA Vue Router transition to reuse single hydrated session & avoid edge resets
        currentPageApis.clear();
        currentPageConsoleErrors = 0;
        currentPageMainStatus = 200;
        const t0 = Date.now();
        const routerRes = await evaluateJson<{ ok: boolean; path?: string }>(
          cdp,
          `(() => {
            const app = document.querySelector('#__nuxt')?.__vue_app__;
            const r = app && app.config && app.config.globalProperties ? app.config.globalProperties.$router : null;
            if (!r || typeof r.push !== 'function') return { ok: false };
            try { r.push(${JSON.stringify(reqRoute)}); return { ok: true }; } catch { return { ok: false }; }
          })()`,
          4000,
        );
        if (routerRes?.ok) {
          navigatedViaSpaRouter = true;
          await sleep(800);
          loadMs = Date.now() - t0;
        }
      }
      if (!isSameDocHashNav && !navigatedViaSpaRouter) {
        loadMs = await navigateAndSettle(fullTarget, 5500, 950);
        lastOriginPath = fullTarget;
      }

      let snap = await evaluateJson<DomInspectionSnapshot>(cdp, DOM_INSPECTOR_EXPR);
      const maxHydratePolls = navigatedViaSpaRouter ? 2 : 5;
      for (let waitAttempt = 0; snap && snap.interactiveCount === 0 && !snap.hasCaptcha && waitAttempt < maxHydratePolls && Date.now() < totalDeadline; waitAttempt++) {
        await sleep(450);
        snap = await evaluateJson<DomInspectionSnapshot>(cdp, DOM_INSPECTOR_EXPR);
      }
      if (!snap) continue;

      const gate = classifyGateResult({
        requestedPath: reqRoute,
        finalPath: snap.finalPath || reqRoute,
        httpStatus: currentPageMainStatus,
        hasCaptcha: snap.hasCaptcha,
        hasPasswordInput: snap.hasPasswordInput,
        authenticated,
      });

      exploredPages.push({
        path: truncStr(reqRoute, 235),
        finalPath: truncStr(snap.finalPath || reqRoute, 235),
        httpStatus: clampNum(currentPageMainStatus, 0, 599),
        title: truncStr(options.redact(snap.title || ''), 195),
        authGateResult: gate,
        interactiveCount: clampNum(snap.interactiveCount, 0, 10_000),
        formsCount: clampNum(snap.formsCount, 0, 1_000),
        apiCallsObserved: currentPageApis.size,
        consoleErrors: currentPageConsoleErrors,
        loadMs: clampNum(loadMs, 0, 60_000),
      });
      if (exploredPages.length <= 20 || gate !== 'authenticated_rendered') {
        logRea('EXPLORE', `${reqRoute} -> ${snap.finalPath} [${gate}, ${snap.interactiveCount} ctl, ${currentPageApis.size} api, ${loadMs}ms]`);
      }

      if (!renderedHtmlSample && snap.htmlSnippet) {
        renderedHtmlSample = options.redact(snap.htmlSnippet.slice(0, 8000));
      }
      a11yGapsCount += snap.a11yGaps;

      const purposeText =
        gate === 'redirected_to_login'
          ? `Auth-guard verified: unauthenticated browser redirected to ${snap.finalPath}`
          : gate === 'authenticated_rendered'
            ? `Authenticated screen rendered (${snap.interactiveCount} controls, ${snap.formsCount} forms, ${currentPageApis.size} XHR APIs)`
            : gate === 'captcha_halted'
              ? 'Anti-bot/CAPTCHA gate detected — halted safely'
              : `Hydrated DOM rendered (${snap.interactiveCount} controls, ${snap.formsCount} forms)`;
      addRoute('GET', reqRoute, purposeText, gate === 'redirected_to_login' || gate === 'authenticated_rendered');

      for (const el of snap.domElements) {
        const cleanSel = truncStr(options.redact(el.rawSelector), 195);
        if (!cleanSel || domSeen.has(cleanSel) || domElements.length >= 70) continue;
        domSeen.add(cleanSel);
        domElements.push({
          tag: truncStr(el.tag, 28),
          label: truncStr(options.redact(el.label), 155),
          rawSelector: cleanSel,
          recommendedLocator: truncStr(options.redact(el.recommendedLocator), 235),
          testability: el.testability,
        });
      }

      if (gate === 'captcha_halted') {
        authNote = 'CAPTCHA/anti-bot gate encountered during exploration; halted safely.';
        logRea('VERIFY', 'CAPTCHA detected mid-crawl; stopped exploration.');
        break;
      }

      // Enqueue newly discovered same-origin links (including post-login menus!)
      for (const lnk of snap.links) enqueueRoute(lnk);
    }

    // Record live observed XHR/Fetch API endpoints as verified routes
    for (const api of observedApiMap.values()) {
      addRoute(
        api.method,
        api.path,
        `Observed live browser XHR/Fetch endpoint (HTTP ${api.status})`,
        api.status === 401 || api.status === 403 || authenticated,
      );
    }

    return finalizeOutput();
  } finally {
    ephemeralUsername = '';
    ephemeralPassword = '';
    ephemeralBearer = '';
    ephemeralCookie = '';
    cdp?.close();
    if (proc && !proc.killed) {
      try {
        proc.kill('SIGKILL');
      } catch {
        // ignore kill errors
      }
    }
    try {
      rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors
    }
  }

  function finalizeOutput(): AuthenticatedExplorationOutput {
    const protectedRoutesVerifiedCount = exploredPages.filter((p) => p.authGateResult === 'redirected_to_login').length;
    const authenticatedRoutesUnlockedCount = exploredPages.filter((p) => p.authGateResult === 'authenticated_rendered').length;
    const avgLoadMs =
      exploredPages.length > 0
        ? Math.round(exploredPages.reduce((sum, p) => sum + p.loadMs, 0) / exploredPages.length)
        : 0;
    const summary: AuthExplorationSummary = {
      engine: 'cdp_chromium',
      strategy,
      loginAttempted,
      authenticated,
      authNote: truncStr(options.redact(authNote), 295),
      pagesExploredCount: exploredPages.length,
      protectedRoutesVerifiedCount,
      authenticatedRoutesUnlockedCount,
      observedApiEndpointsCount: observedApiMap.size,
      exploredPages: exploredPages.slice(0, 80),
      ...(reaStepsLog.length > 0 ? { reaStepsLog: reaStepsLog.slice(0, 80) } : {}),
    };
    return {
      summary,
      discoveredRoutes,
      domElements,
      observedApis: Array.from(observedApiMap.values()),
      consoleErrors,
      blockedSsrfRequests,
      a11yGapsCount,
      avgLoadMs,
      renderedHtmlSample,
    };
  }
}

/* ==================== TIER 2: PURE-NODE HTTP COOKIE-JAR FALLBACK ==================== */

function parseSetCookieHeaders(headers: Headers): Map<string, string> {
  const jar = new Map<string, string>();
  const maybeGetSetCookie = (headers as unknown as { getSetCookie?: () => string[] }).getSetCookie;
  const lines = typeof maybeGetSetCookie === 'function' ? maybeGetSetCookie.call(headers) : [];
  if (lines.length === 0) {
    const single = headers.get('set-cookie');
    if (single) lines.push(single);
  }
  for (const line of lines) {
    const first = line.split(';')[0]?.trim() ?? '';
    const eqIdx = first.indexOf('=');
    if (eqIdx > 0) {
      jar.set(first.slice(0, eqIdx).trim(), first.slice(eqIdx + 1).trim());
    }
  }
  return jar;
}

function serializeCookieJar(jar: Map<string, string>): string {
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

function extractHtmlMeta(html: string): {
  title: string;
  hasCaptcha: boolean;
  hasPasswordInput: boolean;
  formsCount: number;
  interactiveCount: number;
  links: string[];
  formAction: string | null;
  csrfField: { name: string; value: string } | null;
  userFieldName: string;
  passFieldName: string;
  domElements: BrownfieldDomElement[];
} {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = truncStr((titleMatch?.[1] ?? '').replace(/<[^>]+>/g, ''), 180);
  const hasCaptcha = CAPTCHA_HTML_RE.test(html);
  const hasPasswordInput = /<input[^>]+type=["']?password["']?/i.test(html);
  const formsCount = (html.match(/<form\b/gi) ?? []).length;
  const interactiveCount = (html.match(/<(?:a\s+href|button|input|select|textarea)\b/gi) ?? []).length;

  const links: string[] = [];
  const hrefRe = /href=["']([^"'#][^"']*|#[a-z0-9/_-]+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRe.exec(html)) !== null && links.length < 35) {
    if (m[1]) links.push(m[1]);
  }

  const formMatch = /<form\b[^>]*action=["']([^"']+)["']/i.exec(html);
  const formAction = formMatch?.[1] ?? null;

  let csrfField: { name: string; value: string } | null = null;
  const csrfMatch = /<input[^>]*type=["']?hidden["']?[^>]*name=["']([^"']*(?:csrf|token|_token)[^"']*)["'][^>]*value=["']([^"']*)["']/i.exec(html);
  if (csrfMatch && csrfMatch[1]) {
    csrfField = { name: csrfMatch[1], value: csrfMatch[2] ?? '' };
  }

  const userNameMatch = /<input[^>]*type=["']?(?:text|email)["']?[^>]*name=["']([^"']+)["']/i.exec(html);
  const passNameMatch = /<input[^>]*type=["']?password["']?[^>]*name=["']([^"']+)["']/i.exec(html);

  const domElements: BrownfieldDomElement[] = [];
  const seenSel = new Set<string>();
  const elemRe = /<(input|button|a|select)\b([^>]*)>(?:([\s\S]*?)<\/\1>)?/gi;
  let em: RegExpExecArray | null;
  while ((em = elemRe.exec(html)) !== null && domElements.length < 24) {
    const tag = (em[1] ?? '').toLowerCase();
    const attrs = em[2] ?? '';
    const inner = (em[3] ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const id = /\bid=["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
    const name = /\bname=["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
    const testId = /\bdata-testid=["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
    const aria = /\baria-label=["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
    const placeholder = /\bplaceholder=["']([^"']+)["']/i.exec(attrs)?.[1] ?? '';
    const label = truncStr(aria || inner || placeholder || name || id, 90);
    if (!label) continue;
    const rawSelector = testId ? `[data-testid="${testId}"]` : id ? `${tag}#${id}` : name ? `${tag}[name="${name}"]` : tag;
    if (seenSel.has(rawSelector)) continue;
    seenSel.add(rawSelector);
    const rec = testId
      ? `getByTestId('${testId}')`
      : tag === 'button'
        ? `getByRole('button', { name: /${label.slice(0, 32)}/i })`
        : tag === 'a'
          ? `getByRole('link', { name: /${label.slice(0, 32)}/i })`
          : `getByLabel(/${label.slice(0, 32)}/i)`;
    domElements.push({
      tag,
      label,
      rawSelector: truncStr(rawSelector, 160),
      recommendedLocator: truncStr(rec, 200),
      testability: testId ? 'resilient' : id || name ? 'needs_testid' : 'brittle',
    });
  }

  return {
    title,
    hasCaptcha,
    hasPasswordInput,
    formsCount,
    interactiveCount,
    links,
    formAction,
    csrfField,
    userFieldName: userNameMatch?.[1] ?? 'username',
    passFieldName: passNameMatch?.[1] ?? 'password',
    domElements,
  };
}

async function runHttpCookieJarExploration(
  options: AuthenticatedExplorationOptions,
): Promise<AuthenticatedExplorationOutput> {
  const authCfg = options.authConfig;
  const strategy = authCfg?.strategy ?? 'none';
  const maxPages = clampNum(authCfg?.maxPagesToExplore ?? 10, 1, 25);
  const targetOrigin = options.targetUrl.origin;

  const cookieJar = new Map<string, string>();
  let ephemeralUser = authCfg?.username ?? '';
  let ephemeralPass = authCfg?.password ?? '';
  let ephemeralBearer = authCfg?.bearerToken ?? '';

  if (strategy === 'cookie_header' && authCfg?.cookieHeader) {
    for (const pair of parseCookieHeaderPairs(authCfg.cookieHeader)) {
      cookieJar.set(pair.name, pair.value);
    }
  }

  const exploredPages: ExploredPageRecord[] = [];
  const discoveredRoutes: BrownfieldRouteItem[] = [];
  const routeSeen = new Set<string>();
  const domElements: BrownfieldDomElement[] = [];
  const domSeen = new Set<string>();
  const observedApiMap = new Map<string, ObservedApiCall>();
  const blockedSsrfRequests: string[] = [];
  let renderedHtmlSample = '';

  const buildHeaders = (sameOrigin: boolean): Record<string, string> => {
    const headers: Record<string, string> = {
      'user-agent': 'DocTest-Forge-Authorized-Explorer/2.0',
      accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
    };
    if (sameOrigin && cookieJar.size > 0) headers.cookie = serializeCookieJar(cookieJar);
    if (sameOrigin && strategy === 'bearer_token' && ephemeralBearer) {
      headers.authorization = `Bearer ${ephemeralBearer}`;
    }
    return headers;
  };

  const safeRequest = async (urlStr: string, init?: RequestInit): Promise<{ status: number; finalUrl: string; text: string; contentType: string }> => {
    let cur = urlStr;
    let method = init?.method ?? 'GET';
    let body = init?.body;
    let lastStatus = 0;
    let lastCt = '';
    for (let hop = 0; hop < 4; hop++) {
      const allowed = await options.validateSubRequest(cur).catch(() => false);
      if (!allowed) {
        blockedSsrfRequests.push(options.redact(truncStr(cur, 160)));
        return { status: 0, finalUrl: cur, text: '', contentType: '' };
      }
      const sameOrigin = new URL(cur).origin === targetOrigin;
      const reqHeaders: Record<string, string> = {
        ...buildHeaders(sameOrigin),
        ...((init?.headers as Record<string, string> | undefined) ?? {}),
      };
      const res = await fetch(cur, {
        method,
        body: hop === 0 ? body : undefined,
        headers: reqHeaders,
        redirect: 'manual',
        signal: AbortSignal.timeout(7000),
      });
      if (sameOrigin) {
        const added = parseSetCookieHeaders(res.headers);
        for (const [k, v] of added.entries()) cookieJar.set(k, v);
      }
      lastStatus = res.status;
      lastCt = res.headers.get('content-type') ?? '';
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        const nextUrl = new URL(loc, cur).toString();
        if (new URL(nextUrl).origin !== targetOrigin) {
          return { status: res.status, finalUrl: cur, text: '', contentType: lastCt };
        }
        cur = nextUrl;
        method = 'GET';
        body = undefined;
        continue;
      }
      const text = await res.text();
      return { status: lastStatus, finalUrl: cur, text: text.slice(0, 260_000), contentType: lastCt };
    }
    return { status: lastStatus, finalUrl: cur, text: '', contentType: lastCt };
  };

  let loginAttempted = false;
  let authenticated = strategy === 'cookie_header' || strategy === 'bearer_token';
  let authNote =
    strategy === 'cookie_header'
      ? 'HTTP cookie jar seeded from ephemeral cookie header.'
      : strategy === 'bearer_token'
        ? 'HTTP session configured with ephemeral Bearer token.'
        : 'HTTP session auth-guard verification mode (no credentials supplied).';

  const routeQueue: string[] = [];
  const queuedSet = new Set<string>();
  const enqueueRoute = (raw: string) => {
    const norm = normalizeRouteCandidate(raw, targetOrigin);
    if (!norm || queuedSet.has(norm)) return;
    queuedSet.add(norm);
    routeQueue.push(norm);
  };
  enqueueRoute(options.targetUrl.pathname || '/');
  if (options.candidateRoutes) {
    for (const r of options.candidateRoutes) enqueueRoute(r);
  }

  try {
    if (strategy === 'form_login' && ephemeralUser && ephemeralPass) {
      const loginUrl = authCfg?.loginUrl ? new URL(authCfg.loginUrl, targetOrigin).toString() : options.targetUrl.toString();
      const loginPage = await safeRequest(loginUrl);
      const loginMeta = extractHtmlMeta(loginPage.text);
      if (loginMeta.hasCaptcha) {
        authNote = 'CAPTCHA/anti-bot gate detected on login HTML; halted immediately.';
        ephemeralUser = '';
        ephemeralPass = '';
      } else {
        const submitUrl = loginMeta.formAction ? new URL(loginMeta.formAction, loginUrl).toString() : loginUrl;
        const formParams = new URLSearchParams();
        formParams.set(loginMeta.userFieldName, ephemeralUser);
        formParams.set(loginMeta.passFieldName, ephemeralPass);
        if (loginMeta.csrfField) formParams.set(loginMeta.csrfField.name, loginMeta.csrfField.value);
        const masked = maskUsername(ephemeralUser);
        // Single-attempt POST only
        loginAttempted = true;
        const postRes = await safeRequest(submitUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded' },
          body: formParams.toString(),
        });
        ephemeralUser = '';
        ephemeralPass = '';

        const finalAfterPost = buildRouteDisplayPath(postRes.finalUrl, targetOrigin);
        const hasErrorAlert = /role=["']alert["'][^>]*>[^<]*(?:invalid|incorrect|wrong|gagal|salah|error)/i.test(postRes.text);
        authenticated = postRes.status >= 200 && postRes.status < 400 && !isLoginPath(finalAfterPost) && !hasErrorAlert;
        authNote = authenticated
          ? `Authenticated via HTTP cookie-jar single-attempt POST as ${masked} (zero persistence).`
          : `HTTP single-attempt login rejected for ${masked}; stopped fail-closed without retry.`;
        if (authenticated) enqueueRoute(finalAfterPost);
      }
    }

    let idx = 0;
    while (idx < routeQueue.length && exploredPages.length < maxPages) {
      const reqRoute = routeQueue[idx++]!;
      if (authenticated && isLoginPath(reqRoute) && routeQueue.length > 1) continue;
      const cleanReq = reqRoute.split('#')[0] || '/';
      const fullUrl = new URL(cleanReq, targetOrigin).toString();
      const t0 = Date.now();
      const res = await safeRequest(fullUrl);
      const loadMs = Date.now() - t0;
      const finalPath = buildRouteDisplayPath(res.finalUrl, targetOrigin);
      const meta = extractHtmlMeta(res.text);
      if (!renderedHtmlSample && res.text) {
        renderedHtmlSample = options.redact(res.text.slice(0, 8000));
      }

      // Discover API calls referenced inside rendered page scripts/inline fetches
      const fetchMatches = res.text.match(/\/api\/[a-zA-Z0-9_./:-]{2,64}/g) ?? [];
      let pageApiCount = 0;
      for (const apiPath of fetchMatches.slice(0, 12)) {
        const key = `GET ${apiPath}`;
        if (!observedApiMap.has(key)) {
          observedApiMap.set(key, { method: 'GET', path: truncStr(apiPath, 195), status: 200 });
          pageApiCount += 1;
        }
      }

      const gate = classifyGateResult({
        requestedPath: cleanReq,
        finalPath,
        httpStatus: res.status,
        hasCaptcha: meta.hasCaptcha,
        hasPasswordInput: meta.hasPasswordInput,
        authenticated,
      });

      exploredPages.push({
        path: truncStr(cleanReq, 235),
        finalPath: truncStr(finalPath, 235),
        httpStatus: clampNum(res.status, 0, 599),
        title: truncStr(options.redact(meta.title), 195),
        authGateResult: gate,
        interactiveCount: meta.interactiveCount,
        formsCount: meta.formsCount,
        apiCallsObserved: pageApiCount,
        consoleErrors: 0,
        loadMs: clampNum(loadMs, 0, 60_000),
      });

      const key = `GET ${cleanReq}`;
      if (!routeSeen.has(key) && discoveredRoutes.length < 45) {
        routeSeen.add(key);
        discoveredRoutes.push({
          path: truncStr(cleanReq, 195),
          method: 'GET',
          purpose:
            gate === 'redirected_to_login'
              ? `HTTP auth-guard verified: redirected to ${finalPath}`
              : gate === 'authenticated_rendered'
                ? `Authenticated HTTP page rendered (${meta.interactiveCount} controls, ${meta.formsCount} forms)`
                : `HTTP page explored (${meta.interactiveCount} controls, ${meta.formsCount} forms)`,
          authRequired: gate === 'redirected_to_login' || gate === 'authenticated_rendered',
          dataSensitivity: classifyRouteSensitivity(cleanReq),
        });
      }

      for (const el of meta.domElements) {
        if (!domSeen.has(el.rawSelector) && domElements.length < 36) {
          domSeen.add(el.rawSelector);
          domElements.push({
            ...el,
            label: truncStr(options.redact(el.label), 155),
          });
        }
      }
      for (const lnk of meta.links) enqueueRoute(lnk);
    }

    // Active probe on discovered /api/* endpoints when authenticated
    if (authenticated) {
      for (const [k, api] of Array.from(observedApiMap.entries()).slice(0, 6)) {
        if (/logout|delete|drop/i.test(api.path)) continue;
        const apiRes = await safeRequest(new URL(api.path, targetOrigin).toString());
        observedApiMap.set(k, { ...api, status: apiRes.status });
        const rk = `GET ${api.path}`;
        if (!routeSeen.has(rk) && discoveredRoutes.length < 45) {
          routeSeen.add(rk);
          discoveredRoutes.push({
            path: api.path,
            method: 'GET',
            purpose: `Authenticated API endpoint verified (HTTP ${apiRes.status})`,
            authRequired: true,
            dataSensitivity: classifyRouteSensitivity(api.path),
          });
        }
      }
    }
  } finally {
    ephemeralUser = '';
    ephemeralPass = '';
    ephemeralBearer = '';
  }

  const protectedRoutesVerifiedCount = exploredPages.filter((p) => p.authGateResult === 'redirected_to_login').length;
  const authenticatedRoutesUnlockedCount = exploredPages.filter((p) => p.authGateResult === 'authenticated_rendered').length;
  const avgLoadMs =
    exploredPages.length > 0
      ? Math.round(exploredPages.reduce((sum, p) => sum + p.loadMs, 0) / exploredPages.length)
      : 0;

  return {
    summary: {
      engine: 'http_cookie_jar',
      strategy,
      loginAttempted,
      authenticated,
      authNote: truncStr(options.redact(authNote), 295),
      pagesExploredCount: exploredPages.length,
      protectedRoutesVerifiedCount,
      authenticatedRoutesUnlockedCount,
      observedApiEndpointsCount: observedApiMap.size,
      exploredPages: exploredPages.slice(0, 80),
    },
    discoveredRoutes,
    domElements,
    observedApis: Array.from(observedApiMap.values()),
    consoleErrors: [],
    blockedSsrfRequests,
    a11yGapsCount: 0,
    avgLoadMs,
    renderedHtmlSample,
  };
}

/**
 * Runs Tier-1 Headless Chrome CDP exploration when Chrome is available, falling back
 * automatically to Tier-2 pure-Node HTTP cookie-jar session exploration if Chrome
 * is disabled, missing, or cannot launch in the host runtime.
 */
export async function runAuthenticatedExploration(
  options: AuthenticatedExplorationOptions,
): Promise<AuthenticatedExplorationOutput> {
  const chromePath = detectChromeBinary();
  if (chromePath && getWebSocketCtor()) {
    try {
      return await runCdpExploration(chromePath, options);
    } catch {
      // Fall back cleanly to portable Tier-2 pure-Node HTTP cookie jar
    }
  }
  return runHttpCookieJarExploration(options);
}
