// Reset: uses the one reset for an attempt, clears its answers and restarts the shift.
import { handle, json, readJson, reqIdOf } from '../lib/http.mjs';
import { checkRef, updateAttempt, resetOp } from '../lib/attempts.mjs';

export const config = { path: '/api/reset', method: 'POST' };

export default handle('POST', async (req) => {
  const body = await readJson(req, 4096);
  const ref = checkRef(body);
  const reqId = reqIdOf(body);
  const out = await updateAttempt(ref.learnerId, ref.n, resetOp({ token: ref.token, reqId }));
  return json(200, out);
});
