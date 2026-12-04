// Continue (save changed answers, lock the stage) and the idle checkpoint (save only).
import { handle, json, readJson, reqIdOf, HttpError } from '../lib/http.mjs';
import { checkRef, checkChanges, updateAttempt, saveOp } from '../lib/attempts.mjs';

export const config = { path: '/api/save', method: 'POST' };

export default handle('POST', async (req) => {
  const body = await readJson(req);
  const ref = checkRef(body);
  const changes = checkChanges(body.stage, body.changes);
  if (!Number.isInteger(body.rev) || body.rev < 0) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  const reqId = reqIdOf(body);
  if (!reqId) throw new HttpError(400, 'bad_request', 'The request was not understood. Reload the page and try again.');
  const out = await updateAttempt(ref.learnerId, ref.n, saveOp({ token: ref.token, reqId, stage: body.stage, rev: body.rev, changes, advance: body.advance === true }));
  return json(200, out);
});
