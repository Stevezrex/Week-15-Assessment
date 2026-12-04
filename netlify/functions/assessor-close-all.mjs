// Close all active attempts: finalize each open attempt from its latest server saved answers, mark it and end the session.
import { handle, json, readJson, requireAssessor } from '../lib/http.mjs';
import { listKeys } from '../lib/store.mjs';
import { updateAttempt, closeOp } from '../lib/attempts.mjs';

export const config = { path: '/api/assessor-close-all', method: 'POST' };

export default handle('POST', async (req) => {
  requireAssessor(req);
  const body = await readJson(req, 262144);
  // Records the browser already knows are submitted, and that have not changed since, need no read.
  const settled = body.settled && typeof body.settled === 'object' && !Array.isArray(body.settled) ? body.settled : {};
  const blobs = (await listKeys('attempt/')).filter((b) => settled[b.key] !== b.etag);
  let closed = 0;
  for (let i = 0; i < blobs.length; i += 10) {
    const results = await Promise.all(blobs.slice(i, i + 10).map((b) => {
      const m = /^attempt\/([a-f0-9]{16})\/([1-3])$/.exec(b.key);
      return m ? updateAttempt(m[1], +m[2], closeOp()) : { closed: false };
    }));
    closed += results.filter((r) => r.closed).length;
  }
  return json(200, { ok: true, closed, checked: blobs.length });
});
