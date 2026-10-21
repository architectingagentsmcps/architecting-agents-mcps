import { isRecord, pick } from './json';

export const DEMO_TOKENS = ['demo-reader', 'demo-admin'] as const;
export type DemoToken = (typeof DEMO_TOKENS)[number];

const TOKEN_KEY = 'eiw.demoToken';

export const loadToken = (): DemoToken => {
  try {
    const t = window.localStorage.getItem(TOKEN_KEY);
    return t === 'demo-admin' ? 'demo-admin' : 'demo-reader';
  } catch {
    return 'demo-reader';
  }
};

export const saveToken = (t: DemoToken): void => {
  try {
    window.localStorage.setItem(TOKEN_KEY, t);
  } catch {
    /* storage unavailable: token stays in memory only */
  }
};

let currentToken: DemoToken = loadToken();
export const setCurrentToken = (t: DemoToken): void => {
  currentToken = t;
  saveToken(t);
};
export const getCurrentToken = (): DemoToken => currentToken;

export type ApiFailureKind = 'offline' | 'http' | 'parse' | 'aborted';

export interface ApiSuccess {
  ok: true;
  status: number;
  data: unknown;
  durationMs: number;
}

export interface ApiFailure {
  ok: false;
  kind: ApiFailureKind;
  status?: number;
  message: string;
  reasonCode?: string;
  body?: unknown;
  durationMs: number;
}

export type ApiResult = ApiSuccess | ApiFailure;

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  signal?: AbortSignal;
  auth?: boolean;
}

const describeError = (status: number, body: unknown): { message: string; reasonCode?: string } => {
  if (isRecord(body)) {
    const detail = body.detail;
    if (isRecord(detail)) {
      return {
        message: pick(detail, 'message', 'detail', 'error') ?? `HTTP ${status}`,
        reasonCode: pick(detail, 'reason_code', 'code'),
      };
    }
    if (Array.isArray(detail)) {
      const parts = detail.map((d) => (isRecord(d) ? `${Array.isArray(d.loc) ? d.loc.join('.') : ''}: ${pick(d, 'msg') ?? ''}` : String(d)));
      return { message: `Validation error — ${parts.join('; ')}`, reasonCode: 'VALIDATION_ERROR' };
    }
    return {
      message: pick(body, 'message', 'detail', 'error') ?? `HTTP ${status}`,
      reasonCode: pick(body, 'reason_code', 'code'),
    };
  }
  if (typeof body === 'string' && body.trim()) return { message: body.slice(0, 300) };
  return { message: `HTTP ${status}` };
};

export async function apiRequest(path: string, opts: RequestOptions = {}): Promise<ApiResult> {
  const started = performance.now();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.auth !== false) headers.Authorization = `Bearer ${currentToken}`;
  let body: string | undefined;
  if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(path, { method: opts.method ?? 'GET', headers, body, signal: opts.signal });
  } catch (e) {
    const durationMs = performance.now() - started;
    if (e instanceof DOMException && e.name === 'AbortError') return { ok: false, kind: 'aborted', message: 'Request cancelled', durationMs };
    return { ok: false, kind: 'offline', message: 'Backend unreachable — the API server is offline or the proxy cannot reach it.', durationMs };
  }
  const text = await res.text();
  const durationMs = performance.now() - started;
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (res.ok) return { ok: false, kind: 'parse', status: res.status, message: 'Response was not valid JSON', body: text.slice(0, 2000), durationMs };
      data = text;
    }
  }
  if (!res.ok) {
    // Proxies return 502/504 HTML when the backend container is down.
    if ((res.status === 502 || res.status === 504) && typeof data === 'string') {
      return { ok: false, kind: 'offline', status: res.status, message: `Gateway ${res.status}: backend unavailable behind the proxy.`, body: data, durationMs };
    }
    const { message, reasonCode } = describeError(res.status, data);
    return { ok: false, kind: 'http', status: res.status, message, reasonCode, body: data, durationMs };
  }
  return { ok: true, status: res.status, data, durationMs };
}

export const enc = encodeURIComponent;
