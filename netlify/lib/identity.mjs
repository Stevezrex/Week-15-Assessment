// Learner identity: name and email only. No access code, no verification, no outside service.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { HttpError, isStr } from './http.mjs';
import { readJSON, createJSON, replaceJSON, removeKey } from './store.mjs';

const ID_RE = /^[a-f0-9]{16}$/;
export const isLearnerId = (v) => isStr(v, 16) && ID_RE.test(v);

export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const hashKey = (s) => sha(s).slice(0, 32);
export const newToken = () => randomBytes(24).toString('base64url');
export function sameHash(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// Lowercase, remove accents and punctuation, sort the words: "Obi, Ada" matches "ada obi".
function normName(name) {
  return String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(Boolean).sort().join(' ');
}
const normEmail = (email) => String(email).trim().toLowerCase();

function checkCredentials(name, email) {
  if (typeof name !== 'string' || typeof email !== 'string') throw new HttpError(400, 'bad_request', 'Enter your name and your email address.');
  const n = normName(name);
  if (name.length > 80 || n.length < 2) throw new HttpError(400, 'bad_name', 'Enter your full name, for example Ada Obi.');
  const e = normEmail(email);
  if (e.length > 254 || !/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e)) throw new HttpError(400, 'bad_email', 'Enter a valid email address, for example ada.obi@example.com.');
  return { n, e, displayName: name.trim().replace(/\s+/g, ' ') };
}

const learnerKey = (id) => `learner/${id}`;
export const readLearner = (id) => readJSON(learnerKey(id));

// Resolve a login to one learner, following the five cases in the plan. Returns { learner, etag }.
export async function resolveLogin(name, email) {
  const { n, e, displayName } = checkCredentials(name, email);
  const nk = `name/${hashKey(n)}`; const ek = `email/${hashKey(e)}`;
  for (let tries = 0; tries < 5; tries++) {
    const [ni, ei] = await Promise.all([readJSON(nk), readJSON(ek)]);
    const A = ni && ni.data.id; const B = ei && ei.data.id;
    if (A && B && A !== B) {
      throw new HttpError(403, 'identity_conflict', 'This name and email address belong to different learners. Use the name and email address you first registered with.');
    }
    const id = A || B;
    if (id) {
      const cur = await readLearner(id);
      if (!cur) throw new HttpError(500, 'broken_index', 'This learner record could not be found. Tell your assessor.');
      if (A && !B) {
        // Name matches and the email is new: link it. Attempts stay attached.
        if (!(await createJSON(ek, { id }))) continue;
        const next = { ...cur.data, emails: [...new Set([...(cur.data.emails || []), e])] };
        if (!(await replaceJSON(learnerKey(id), next, cur.etag))) continue;
        return readLearner(id);
      }
      return cur; // both match, or email matches and the name differs: keep the first registered name
    }
    // Neither matches: register a new learner.
    const lid = randomBytes(8).toString('hex');
    const learner = { id: lid, name: displayName, email: e, emails: [e], created: new Date().toISOString() };
    if (!(await createJSON(learnerKey(lid), learner))) continue;
    const claimedName = await createJSON(nk, { id: lid });
    const claimedEmail = claimedName ? await createJSON(ek, { id: lid }) : null;
    if (!claimedName || !claimedEmail) {
      if (claimedName) await removeKey(nk);
      await removeKey(learnerKey(lid));
      continue; // someone registered at the same moment: evaluate again
    }
    return readLearner(lid);
  }
  throw new HttpError(409, 'busy', 'Too many people registered at once. Try again in a moment.');
}

export async function setLearnerToken(learner, etag, tokenHash) {
  return replaceJSON(learnerKey(learner.id), { ...learner, tokenHash }, etag);
}
