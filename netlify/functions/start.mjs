// Login, resume and Start shift. Login alone never consumes an attempt; Start shift does.
import { handle, json, readJson, isStr, HttpError } from '../lib/http.mjs';
import { resolveLogin, readLearner, setLearnerToken, newToken, sha, sameHash, isLearnerId } from '../lib/identity.mjs';
import { createJSON } from '../lib/store.mjs';
import { readAttempts, updateAttempt, learnerView, newAttempt, attemptKey, MAX_ATTEMPTS } from '../lib/attempts.mjs';

export const config = { path: '/api/start', method: 'POST' };

function payload(learner, attempts, token, openRec) {
  const list = attempts.filter(Boolean).map((a) => learnerView(a.rec));
  const open = openRec || (attempts.find((a) => a && a.rec.status === 'open') || {}).rec || null;
  return {
    ok: true,
    learner: { id: learner.id, name: learner.name, email: learner.email },
    ...(token ? { token } : {}),
    max: MAX_ATTEMPTS,
    attempts: list,
    open: open ? { n: open.n, rev: open.rev, stage: open.stage, answers: open.answers, reset: !!open.resetUsed } : null,
  };
}

async function login(body) {
  let cur = await resolveLogin(body.name, body.email);
  for (let tries = 0; tries < 5; tries++) {
    const token = newToken(); const th = sha(token);
    if (!(await setLearnerToken(cur.data, cur.etag, th))) { cur = await readLearner(cur.data.id); continue; }
    const attempts = await readAttempts(cur.data.id);
    const open = attempts.find((a) => a && a.rec.status === 'open');
    let openRec = null;
    if (open) {
      // A new login takes over the open attempt. The older device stops saving.
      openRec = await updateAttempt(cur.data.id, open.n, (rec) => (rec && rec.status === 'open' ? { rec: { ...rec, tokenHash: th }, result: { ...rec, tokenHash: th } } : { result: rec }));
      attempts[open.n - 1] = { n: open.n, rec: openRec };
    }
    return json(200, payload(cur.data, attempts, token, openRec && openRec.status === 'open' ? openRec : null));
  }
  throw new HttpError(409, 'busy', 'The server is busy. Try again in a moment.');
}

async function withLearner(body) {
  if (!isLearnerId(body.learnerId) || !isStr(body.token, 64)) throw new HttpError(401, 'taken_over', 'Log in again to continue.');
  const cur = await readLearner(body.learnerId);
  if (!cur || !sameHash(cur.data.tokenHash, sha(body.token))) throw new HttpError(401, 'taken_over', 'This shift is open on another device. Log in again here to take it over.');
  return cur;
}

async function resume(body) {
  const cur = await withLearner(body);
  return json(200, payload(cur.data, await readAttempts(cur.data.id), null));
}

async function begin(body) {
  const cur = await withLearner(body);
  for (let tries = 0; tries < 4; tries++) {
    const attempts = await readAttempts(cur.data.id);
    const open = attempts.find((a) => a && a.rec.status === 'open');
    if (open) return json(200, payload(cur.data, attempts, null));
    const next = attempts.findIndex((a) => !a) + 1;
    if (next === 0) throw new HttpError(403, 'no_attempts', 'All three attempts have been used.');
    const rec = newAttempt(cur.data.id, next, sha(body.token));
    if (await createJSON(attemptKey(cur.data.id, next), rec)) { attempts[next - 1] = { n: next, rec }; return json(200, payload(cur.data, attempts, null, rec)); }
  }
  throw new HttpError(409, 'busy', 'The server is busy. Try again in a moment.');
}

export default handle('POST', async (req) => {
  const body = await readJson(req, 4096);
  if (body.action === 'login') return login(body);
  if (body.action === 'resume') return resume(body);
  if (body.action === 'begin') return begin(body);
  throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
});
