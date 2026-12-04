// Submit and log out, and Log out (which submits the latest available answers). A repeat returns the first result.
import { handle, json, readJson, reqIdOf } from '../lib/http.mjs';
import { checkRef, checkChanges, updateAttempt, submitOp } from '../lib/attempts.mjs';

export const config = { path: '/api/submit', method: 'POST' };

export default handle('POST', async (req) => {
  const body = await readJson(req);
  const ref = checkRef(body);
  const changes = checkChanges(body.stage, body.changes);
  const source = body.source === 'logout' ? 'logout' : 'submit';
  const rev = Number.isInteger(body.rev) ? body.rev : -1;
  const reqId = reqIdOf(body);
  const out = await updateAttempt(ref.learnerId, ref.n, submitOp({ token: ref.token, reqId, stage: body.stage, rev, changes, source }));
  return json(200, out);
});
