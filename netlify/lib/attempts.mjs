// Attempt records: creation, saving with stage locking, reset, submission and closure.
// Every write is conditional on the etag that was read, and is re-evaluated when another write got there first.
import { ALLOWED } from './key.mjs';
import { markAnswers } from './marking.mjs';
import { HttpError, isStr } from './http.mjs';
import { readJSON, replaceJSON } from './store.mjs';
import { sha, sameHash, isLearnerId } from './identity.mjs';

export const MAX_ATTEMPTS = 3;
export const STAGES = ['setup', 'capture', 'day1', 'day3'];
const ALLOWED_SETS = Object.fromEntries(Object.entries(ALLOWED).map(([k, v]) => [k, new Set(v)]));

export const attemptKey = (id, n) => `attempt/${id}/${n}`;

// Checks the shape of a request that names an attempt. Runs before any read or write.
export function checkRef(body) {
  const { learnerId, n, token } = body;
  if (!isLearnerId(learnerId)) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  if (!Number.isInteger(n) || n < 1 || n > MAX_ATTEMPTS) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  if (!isStr(token, 64) || token.length < 16) throw new HttpError(401, 'taken_over', 'Log in again to continue.');
  return { learnerId, n, token };
}

export function checkChanges(stage, changes) {
  if (!STAGES.includes(stage)) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  if (changes === undefined) return {};
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  const keys = Object.keys(changes);
  if (keys.length > 400) throw new HttpError(413, 'too_large', 'Too many changes in one save. Reload the page and try again.');
  for (const k of keys) {
    if (!ALLOWED_SETS[stage].has(k)) throw new HttpError(400, 'bad_key', 'This answer does not belong to this part of the shift. Reload the page and try again.');
    const v = changes[k];
    if (v !== null && !(isStr(v, 160) && !/[\u0000-\u001f]/.test(v))) throw new HttpError(400, 'bad_value', 'One answer is not in a form the server can store. Reload the page and try again.');
  }
  return changes;
}

export const newAttempt = (learnerId, n, tokenHash, now = new Date()) => ({
  learnerId, n, status: 'open', source: null, stage: 'setup', rev: 0, answers: {},
  tokenHash, startedAt: now.toISOString(), submittedAt: null,
  resetUsed: false, lastReq: null, score: null, marks: null,
});

// What a learner device may see of each attempt: its number and whether it is open. Never a score, a mark or a key.
export const learnerView = (rec) => ({ n: rec.n, status: rec.status });

export async function readAttempts(learnerId) {
  const reads = Array.from({ length: MAX_ATTEMPTS }, (_, i) => readJSON(attemptKey(learnerId, i + 1)));
  return (await Promise.all(reads)).map((r, i) => (r ? { n: i + 1, rec: r.data, etag: r.etag } : null));
}

const snapshot = (rec) => ({ rev: rec.rev, stage: rec.stage, answers: rec.answers, status: rec.status, source: rec.source });

// Read, decide, write. mutate(rec) returns { rec, result } to write or { result } to leave the record alone.
export async function updateAttempt(learnerId, n, mutate) {
  const key = attemptKey(learnerId, n);
  for (let i = 0; i < 5; i++) {
    const cur = await readJSON(key);
    const out = mutate(cur ? cur.data : null);
    if (!out.rec) return out.result;
    if (await replaceJSON(key, out.rec, cur.etag)) return out.result;
  }
  throw new HttpError(409, 'busy', 'The server is busy with your records. Try again in a moment.');
}

function requireOwner(rec, token) {
  if (!rec) throw new HttpError(404, 'not_found', 'This attempt could not be found. Log in again.');
  if (!sameHash(rec.tokenHash, sha(token))) throw new HttpError(403, 'taken_over', 'This shift is open on another device. Log in again here to take it over.');
}

function applyChanges(rec, changes) {
  const answers = { ...rec.answers };
  for (const [k, v] of Object.entries(changes)) { if (v === null) delete answers[k]; else answers[k] = v; }
  return answers;
}

export function finalize(rec, source, now = new Date()) {
  const m = markAnswers(rec.answers);
  return {
    ...rec, status: 'submitted', source, submittedAt: now.toISOString(), rev: rec.rev + 1, score: m.score, marks: m.items,
  };
}

// Continue and the idle checkpoint. Changes are for the current stage only. A locked stage cannot change.
export function saveOp({ token, reqId, stage, rev, changes, advance }) {
  return (rec) => {
    requireOwner(rec, token);
    if (rec.status !== 'open') throw new HttpError(409, 'closed', 'This attempt has ended.', { state: snapshot(rec) });
    if (rec.lastReq === reqId) return { result: { ok: true, rev: rec.rev, stage: rec.stage } };
    if (stage !== rec.stage) throw new HttpError(409, 'stage_locked', 'That part of the shift is already saved and locked.', { state: snapshot(rec) });
    if (rev !== rec.rev) throw new HttpError(409, 'stale', 'A newer copy of this shift exists. Your device has been brought up to date.', { state: snapshot(rec) });
    const keys = Object.keys(changes);
    if (!keys.length && !advance) return { result: { ok: true, rev: rec.rev, stage: rec.stage } };
    let nextStage = rec.stage;
    if (advance) {
      const i = STAGES.indexOf(rec.stage);
      if (i >= STAGES.length - 1) throw new HttpError(400, 'bad_request', 'The last part ends with Submit and log out.');
      nextStage = STAGES[i + 1];
    }
    const next = { ...rec, answers: applyChanges(rec, changes), stage: nextStage, rev: rec.rev + 1, lastReq: reqId };
    return { rec: next, result: { ok: true, rev: next.rev, stage: next.stage } };
  };
}

// Submit and log out. Takes priority over any pending checkpoint. Newer server work is never overwritten:
// changes are applied only when the device copy matches the server stage and revision.
export function submitOp({ token, reqId, stage, rev, changes, source }) {
  return (rec) => {
    requireOwner(rec, token);
    if (rec.status === 'submitted') return { result: { ok: true, submittedAt: rec.submittedAt, source: rec.source } };
    if (rec.status !== 'open') throw new HttpError(409, 'closed', 'This attempt has ended.');
    const apply = Object.keys(changes).length > 0 && stage === rec.stage && rev === rec.rev;
    const base = apply ? { ...rec, answers: applyChanges(rec, changes) } : rec;
    const done = finalize(base, source);
    return { rec: { ...done, lastReq: reqId || null }, result: { ok: true, submittedAt: done.submittedAt, source } };
  };
}

// One reset per attempt. Clears answers, advances the revision, restarts the shift. The attempt stays consumed.
export function resetOp({ token, reqId }) {
  return (rec) => {
    requireOwner(rec, token);
    if (rec.status !== 'open') throw new HttpError(409, 'closed', 'This attempt has ended.');
    if (reqId && rec.lastReq === reqId) return { result: { ok: true, rev: rec.rev, stage: rec.stage } };
    if (rec.resetUsed) throw new HttpError(409, 'reset_used', 'The one reset for this attempt has already been used.');
    const next = { ...rec, answers: {}, stage: 'setup', rev: rec.rev + 1, resetUsed: true, lastReq: reqId || null };
    return { rec: next, result: { ok: true, rev: next.rev, stage: 'setup', answers: {} } };
  };
}

// Assessor closure: finalize from the latest server saved answers.
export const closeOp = () => (rec) => {
  if (!rec || rec.status !== 'open') return { result: { closed: false } };
  return { rec: finalize(rec, 'assessor'), result: { closed: true } };
};
