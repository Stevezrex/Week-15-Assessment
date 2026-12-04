// Live smoke test for the deployed site. Local mocks do not prove Netlify Blobs behaviour, so run this once after the first deploy.
//
//   SITE=https://your-site.netlify.app ASSESSOR_PASSCODE='your passcode' node test/live.mjs
//
// It registers throwaway learners named "Zz Live Check ...", uses one attempt on each, and leaves them in the store
// (there is no delete endpoint). They are easy to spot in the assessor dashboard by that name. It never calls
// "close all", never repeats a wrong passcode, and writes nothing else. Needs Node 22 or newer.
import assert from 'node:assert/strict';

const SITE = (process.env.SITE || '').replace(/\/+$/, '');
const PASSCODE = process.env.ASSESSOR_PASSCODE || '';
if (!/^https:\/\/|^http:\/\/localhost[:/]/.test(SITE)) { console.error('Set SITE to the https address of the deployed site.'); process.exit(2); }
if (PASSCODE.length < 16) { console.error('Set ASSESSOR_PASSCODE to the deployed passcode (16 characters or more).'); process.exit(2); }

const rid = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const post = async (path, body, cookie) => {
  const t0 = performance.now();
  const r = await fetch(`${SITE}/api/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });
  let data = null; try { data = await r.json(); } catch { /* not JSON */ }
  return { status: r.status, data, headers: r.headers, ms: performance.now() - t0 };
};
const tag = Date.now().toString(36);
let passed = 0, failed = 0; const times = [];
async function check(name, fn) {
  try { await fn(); passed++; console.log('  ok   ' + name); } catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n').slice(0, 4).join('\n       ')); }
}
const learnerFlow = async (label) => {
  const name = `Zz Live Check ${tag} ${label}`, email = `zz.live.${tag}.${label}@example.com`;
  const lg = await post('start', { action: 'login', name, email }); times.push(lg.ms); assert.equal(lg.status, 200, JSON.stringify(lg.data));
  const bg = await post('start', { action: 'begin', learnerId: lg.data.learner.id, token: lg.data.token }); times.push(bg.ms); assert.equal(bg.status, 200, JSON.stringify(bg.data));
  return { name, email, id: lg.data.learner.id, token: lg.data.token, n: bg.data.open.n, rev: bg.data.open.rev };
};
const SETUP = Object.fromEntries(['lead_id', 'date_time', 'source', 'name', 'phone', 'channel', 'location', 'enquiry', 'urgency', 'consent', 'owner', 'status', 'next_action', 'national_id', 'bank_account', 'family_names'].map((k) => ['a.' + k, ['national_id', 'bank_account', 'family_names'].includes(k) ? 'none' : 'required']));
const save = (t, stage, changes, advance, rev = t.rev) => post('save', { learnerId: t.id, n: t.n, token: t.token, reqId: rid(), stage, rev, changes, advance });

console.log(`Live check against ${SITE}`);

await check('pages load with the security headers and the planned cache policy', async () => {
  const home = await fetch(SITE + '/'); assert.equal(home.status, 200);
  const csp = home.headers.get('content-security-policy') || ''; assert.ok(/default-src 'self'/.test(csp) && /script-src 'self'/.test(csp) && /style-src 'self'/.test(csp) && /frame-ancestors 'none'/.test(csp), 'CSP: ' + csp);
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff'); assert.match(home.headers.get('cache-control') || '', /max-age=0|must-revalidate/);
  const font = await fetch(SITE + '/fonts/lexend-600.woff2?v=1'); assert.equal(font.status, 200); assert.match(font.headers.get('cache-control') || '', /immutable/);
  const app = await fetch(SITE + '/app.js'); assert.equal(app.status, 200); assert.match(app.headers.get('cache-control') || '', /max-age=0|must-revalidate/);
  for (const p of ['/assessor.html', '/data.js', '/style.css', '/assessor.js', '/vendor/exports.js?v=1', '/img/art.js?v=1']) assert.equal((await fetch(SITE + p)).status, 200, p);
  assert.equal((await fetch(SITE + '/netlify/lib/key.mjs')).status, 404, 'the answer key must not be served'); assert.equal((await fetch(SITE + '/key.mjs')).status, 404);
});

let a;
await check('register, begin an attempt, save and advance; the saved revision is read back at once (strong consistency)', async () => {
  a = await learnerFlow('a');
  const s = await save(a, 'setup', SETUP, true); times.push(s.ms); assert.equal(s.status, 200, JSON.stringify(s.data)); assert.equal(s.data.stage, 'capture');
  const rs = await post('start', { action: 'resume', learnerId: a.id, token: a.token }); assert.equal(rs.status, 200); assert.equal(rs.data.open.rev, s.data.rev, 'resume returned an older revision'); assert.equal(rs.data.open.stage, 'capture');
});

await check('five parallel registrations of one new name and email give one learner (create only if new)', async () => {
  const name = `Zz Live Check ${tag} race`, email = `zz.live.${tag}.race@example.com`;
  const rs = await Promise.all(Array.from({ length: 5 }, () => post('start', { action: 'login', name, email })));
  assert.ok(rs.every((r) => r.status === 200), JSON.stringify(rs.map((r) => r.status)));
  assert.equal(new Set(rs.map((r) => r.data.learner.id)).size, 1, 'more than one learner was created');
});

await check('two saves on the same revision at the same moment: one wins, the other is refused as stale (update only if unchanged)', async () => {
  const t = await learnerFlow('b'); const keys = Object.keys(SETUP);
  const rs = await Promise.all([save(t, 'setup', { [keys[0]]: 'required' }, false), save(t, 'setup', { [keys[0]]: 'none' }, false), save(t, 'setup', { [keys[1]]: 'required' }, false)]);
  const ok = rs.filter((r) => r.status === 200), refused = rs.filter((r) => r.status === 409);
  assert.equal(ok.length, 1, 'statuses ' + JSON.stringify(rs.map((r) => [r.status, r.data && r.data.error]))); assert.equal(ok.length + refused.length, 3);
  const rs2 = await post('start', { action: 'resume', learnerId: t.id, token: t.token }); assert.equal(rs2.data.open.rev, ok[0].data.rev);
});

await check('three parallel submits end the attempt once and return the same result', async () => {
  const t = await learnerFlow('c'); const s = await save(t, 'setup', SETUP, true); assert.equal(s.status, 200);
  const rs = await Promise.all([1, 2, 3].map(() => post('submit', { learnerId: t.id, n: t.n, token: t.token, reqId: rid(), stage: 'capture', rev: s.data.rev, changes: {}, source: 'submit' })));
  assert.equal(rs.filter((r) => r.status === 200).length >= 1, true, JSON.stringify(rs.map((r) => [r.status, r.data && r.data.error])));
  assert.ok(rs.every((r) => r.status === 200 || r.status === 409), JSON.stringify(rs.map((r) => r.status)));
  const times2 = new Set(rs.filter((r) => r.status === 200).map((r) => r.data.submittedAt)); assert.equal(times2.size, 1, 'submission time differs between replies');
  const late = await save(t, 'capture', {}, false, s.data.rev); assert.equal(late.status, 409); assert.equal(late.data.error, 'closed');
  t.done = true; globalThis.__submitted = t;
});

await check('a learner never sees a mark, a score or a key in any response', async () => {
  const t = globalThis.__submitted; const rs = await post('start', { action: 'resume', learnerId: t.id, token: t.token }); const text = JSON.stringify(rs.data);
  assert.ok(!/"score"|"marks?"|"key"|"correct"/i.test(text), text.slice(0, 200));
});

await check('assessor: a wrong passcode is refused, the right one opens the dashboard and reads back the new learners', async () => {
  const bad = await post('assessor-login', { passcode: 'this passcode is wrong 123' }); assert.equal(bad.status, 401, JSON.stringify(bad.data));
  const ok = await post('assessor-login', { passcode: PASSCODE }); assert.equal(ok.status, 200, 'the passcode was refused: ' + JSON.stringify(ok.data));
  const set = ok.headers.get('set-cookie') || ''; assert.ok(/HttpOnly/i.test(set) && /Secure/i.test(set) && /SameSite=Strict/i.test(set), set);
  const cookie = set.split(';')[0];
  const data = await post('assessor-data', { known: {} }, cookie); assert.equal(data.status, 200); times.push(data.ms);
  const items = data.data.items || {}; const mine = Object.entries(items).filter(([k, v]) => k.startsWith('learner/') && /Zz Live Check/.test(v.data.name) && v.data.name.includes(tag));
  assert.ok(mine.length >= 4, `found ${mine.length} test learners`);
  const t = globalThis.__submitted; const att = items[`attempt/${t.id}/${t.n}`]; assert.ok(att, 'the submitted attempt is missing'); assert.equal(att.data.status, 'submitted'); assert.equal(typeof att.data.score, 'number');
  const known = Object.fromEntries(Object.entries(items).map(([k, v]) => [k, v.etag])); const again = await post('assessor-data', { known }, cookie);
  assert.equal(again.status, 200); assert.equal(Object.keys(again.data.items || {}).length, 0, 'unchanged records were sent again'); times.push(again.ms);
  const nocookie = await post('assessor-data', { known: {} }); assert.equal(nocookie.status, 401);
  const out = await post('assessor-logout', {}, cookie); assert.equal(out.status, 200); assert.match(out.headers.get('set-cookie') || '', /Max-Age=0/i);
});

times.sort((x, y) => x - y);
const avg = times.reduce((s, x) => s + x, 0) / Math.max(1, times.length);
console.log(`\nResponse time over ${times.length} calls: average ${avg.toFixed(0)} ms, median ${times[Math.floor(times.length / 2)].toFixed(0)} ms, slowest ${times[times.length - 1].toFixed(0)} ms (includes your network).`);
console.log(`${passed} passed, ${failed} failed. Test learners are named "Zz Live Check ${tag} ..." and stay in the store.`);
process.exit(failed ? 1 : 0);
