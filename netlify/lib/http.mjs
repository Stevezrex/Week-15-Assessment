// Small HTTP helpers shared by every function: JSON replies, body limits, cookies and error mapping.
import { createHmac, timingSafeEqual } from 'node:crypto';

export class HttpError extends Error {
  constructor(status, code, message, extra) { super(message); this.status = status; this.code = code; this.extra = extra; }
}

const BASE = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

export const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { ...BASE, ...headers } });

export async function readJson(req, max = 98304) {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, 'too_large', 'The request is too large. Reload the page and try again.');
  try {
    const v = JSON.parse(text || '{}');
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('shape');
    return v;
  } catch {
    throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  }
}

// Wraps a handler: only the named method is allowed, and every failure becomes a clean JSON error.
export const handle = (method, fn) => async (req, context) => {
  try {
    if (req.method !== method) throw new HttpError(405, 'method', 'This address does not accept that kind of request.');
    return await fn(req, context);
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { error: e.code, message: e.message, ...(e.extra || {}) });
    console.error('function error', e && e.stack ? e.stack : e);
    return json(500, { error: 'server', message: 'The server could not finish that. Try again in a moment.' });
  }
};

export const isStr = (v, max = 200) => typeof v === 'string' && v.length <= max;
// The client's request id for safe retries: 8 to 40 characters, or null.
export const reqIdOf = (body) => (isStr(body.reqId, 40) && body.reqId.length >= 8 ? body.reqId : null);

// ----- Signed assessor session cookie -----
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const sign = (payload, secret) => createHmac('sha256', secret).update(payload).digest();

export function makeSession(secret, ttlSeconds = 8 * 3600, now = Date.now()) {
  const payload = b64u(JSON.stringify({ v: 1, exp: Math.floor(now / 1000) + ttlSeconds }));
  return `${payload}.${b64u(sign(payload, secret))}`;
}

function checkSession(cookieHeader, secret, now = Date.now()) {
  if (!secret || secret.length < 16) return false;
  const m = /(?:^|;\s*)w15a=([^;]+)/.exec(cookieHeader || '');
  if (!m) return false;
  const [payload, mac] = m[1].split('.');
  if (!payload || !mac) return false;
  const want = sign(payload, secret); let got;
  try { got = Buffer.from(mac, 'base64url'); } catch { return false; }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return false;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp * 1000 > now; } catch { return false; }
}

export const sessionCookie = (value, ttlSeconds = 8 * 3600) =>
  `w15a=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${ttlSeconds}`;
export const clearCookie = () => 'w15a=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0';

export function requireAssessor(req) {
  if (!checkSession(req.headers.get('cookie'), process.env.SESSION_SECRET)) {
    throw new HttpError(401, 'auth', 'Sign in with the assessor passcode to continue.');
  }
}
