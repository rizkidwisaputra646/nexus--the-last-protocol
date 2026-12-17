/**
 * Virtual HTTP layer. There is NO real networking: every request is answered by the
 * in-memory site definition in src/data/website.ts. Any host other than nexus.local fails
 * to resolve, which keeps the sandbox isolated from real websites.
 */
import { SITE_HOST, routeRequest, type RouteContext } from '@/data/website';

export const HOST = SITE_HOST;

export interface HttpRequest {
  method: string;
  url: string; // absolute, e.g. http://nexus.local/login
  headers: Record<string, string>;
  body?: string;
}
export interface HttpResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
}
export interface HandleResult {
  res: HttpResponse;
  /** Cookies the server asked the client to store (name -> value). */
  setCookies: Record<string, string>;
}

const STATUS_TEXT: Record<number, string> = {
  200: 'OK', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed',
};

export type Target = { ok: true; url: URL } | { ok: false; error: string };

/** Accepts "nexus.local/x", "http://nexus.local/x" or a relative path (with `base`). */
export function parseTarget(input: string, base?: string): Target {
  const raw = input.trim();
  if (!raw) return { ok: false, error: 'Empty address.' };
  let candidate = raw;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
    candidate = raw.startsWith('/') || raw.startsWith('?') || raw.startsWith('#') || (base && !raw.includes('.') && !raw.includes(':'))
      ? new URL(raw, base ?? `http://${HOST}/`).toString()
      : `http://${raw}`;
  }
  let url: URL;
  try {
    url = new URL(candidate, base);
  } catch {
    return { ok: false, error: `Invalid address: ${raw}` };
  }
  if (url.protocol !== 'http:') return { ok: false, error: `Only http:// is available in this sandbox (got ${url.protocol}//).` };
  if (url.hostname !== HOST) return { ok: false, error: `DNS_PROBE_FINISHED_NXDOMAIN: ${url.hostname} could not be resolved. This sandbox only reaches ${HOST}.` };
  return { ok: true, url };
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const jar: Record<string, string> = {};
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) jar[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  }
  return jar;
}

export function handleRequest(req: HttpRequest): HandleResult {
  const target = parseTarget(req.url);
  if (!target.ok) {
    return { res: { status: 502, statusText: 'Bad Gateway', headers: {}, body: target.error }, setCookies: {} };
  }
  const url = target.url;
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) lower[k.toLowerCase()] = v;
  const ctx: RouteContext = {
    method: req.method.toUpperCase(),
    path: url.pathname,
    query: url.searchParams,
    form: new URLSearchParams(req.body ?? ''),
    cookies: parseCookieHeader(lower.cookie),
  };
  const out = routeRequest(ctx);
  const headers: Record<string, string> = { Server: 'nexus-gateway/2.3.1', 'Content-Type': out.contentType, 'Content-Length': String(out.body.length) };
  const setCookies = out.setCookies ?? {};
  const names = Object.keys(setCookies);
  if (names.length) headers['Set-Cookie'] = names.map((n) => `${n}=${setCookies[n]}; Path=/`).join(', ');
  return { res: { status: out.status, statusText: STATUS_TEXT[out.status] ?? 'OK', headers, body: out.body }, setCookies };
}
