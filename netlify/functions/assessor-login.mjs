// Assessor sign in: one passcode, a signed eight hour session cookie, bounded lockout after wrong passcodes.
import { handle, json, readJson, isStr, HttpError, makeSession, sessionCookie } from '../lib/http.mjs';
import { sha, sameHash, hashKey } from '../lib/identity.mjs';
import { readJSON, createJSON, replaceJSON, removeKey } from '../lib/store.mjs';

export const config = { path: '/api/assessor-login', method: 'POST' };

const MAX_WRONG = 5;
const LOCK_MS = 15 * 60 * 1000;

export default handle('POST', async (req, context) => {
  const pass = process.env.ASSESSOR_PASSCODE; const secret = process.env.SESSION_SECRET;
  if (!pass || pass.length < 16 || !secret || secret.length < 16) {
    throw new HttpError(503, 'not_configured', 'The assessor passcode is not set up. Set ASSESSOR_PASSCODE and SESSION_SECRET, each 16 characters or more, in the site environment variables, then deploy again.');
  }
  const body = await readJson(req, 2048);
  if (!isStr(body.passcode, 200)) throw new HttpError(400, 'bad_request', 'Enter the assessor passcode.');
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || 'unknown';
  const key = `lock/${hashKey(String(ip))}`;
  const now = Date.now();
  const cur = await readJSON(key);
  if (cur && cur.data.until > now) {
    const mins = Math.ceil((cur.data.until - now) / 60000);
    throw new HttpError(429, 'locked', `Too many wrong passcodes. Try again in ${mins} minute${mins === 1 ? '' : 's'}.`);
  }
  if (!sameHash(sha(body.passcode), sha(pass))) {
    const fresh = !cur || now - cur.data.first > LOCK_MS;
    const count = fresh ? 1 : cur.data.count + 1;
    const next = { count, first: fresh ? now : cur.data.first, until: count >= MAX_WRONG ? now + LOCK_MS : 0 };
    if (cur) await replaceJSON(key, next, cur.etag); else await createJSON(key, next);
    throw new HttpError(401, 'wrong', next.until ? 'Too many wrong passcodes. Try again in 15 minutes.' : 'That passcode is not right. Check it and try again.');
  }
  if (cur) await removeKey(key);
  return json(200, { ok: true }, { 'set-cookie': sessionCookie(makeSession(secret)) });
});
