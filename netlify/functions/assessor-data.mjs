// Assessor records. The browser sends the etags it already holds; only new and changed records are read and returned.
import { handle, json, readJson, requireAssessor } from '../lib/http.mjs';
import { listKeys, readJSON } from '../lib/store.mjs';

export const config = { path: '/api/assessor-data', method: 'POST' };

const slimLearner = (d) => ({ id: d.id, name: d.name, email: d.email, emails: d.emails || [] });
const slimAttempt = (d) => ({ status: d.status, source: d.source, stage: d.stage, submittedAt: d.submittedAt, score: d.score });

export default handle('POST', async (req) => {
  requireAssessor(req);
  const body = await readJson(req, 262144);
  const known = body.known && typeof body.known === 'object' && !Array.isArray(body.known) ? body.known : {};
  const [learners, attempts] = await Promise.all([listKeys('learner/'), listKeys('attempt/')]);
  const all = [...learners.map((b) => ({ ...b, slim: slimLearner })), ...attempts.map((b) => ({ ...b, slim: slimAttempt }))];
  const changed = all.filter((b) => known[b.key] !== b.etag);
  const items = {};
  for (let i = 0; i < changed.length; i += 20) {
    await Promise.all(changed.slice(i, i + 20).map(async (b) => {
      const r = await readJSON(b.key);
      if (r) items[b.key] = { etag: b.etag, data: b.slim(r.data) };
    }));
  }
  return json(200, { ok: true, keys: all.map((b) => b.key), items, at: new Date().toISOString() });
});
