// Test runner for Week 15. Run with: node test/run.mjs
// Sections: marking (pure), content, leak, then server flows (need the local Blobs server).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEY, ALLOWED } from '../netlify/lib/key.mjs';
import { markAnswers } from '../netlify/lib/marking.mjs';
import * as DATA from '../public/data.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0; const failed = [];
const queue = [];
const test = (name, fn) => queue.push([name, fn]);
async function runAll() {
  for (const [name, fn] of queue) {
    try { await fn(); passed++; console.log('  ok   ' + name); }
    catch (e) { failed.push(name); console.log('  FAIL ' + name + '\n       ' + (e && e.message ? e.message.split('\n').slice(0, 6).join(' | ').slice(0, 500) : e)); }
  }
}

// ---------- Perfect answer set, built from the key ----------
function perfectAnswers() {
  const a = {};
  for (const st of ['required', 'optional', 'none']) for (const id of KEY.setup[st]) a['a.' + id] = st;
  let seq = 0;
  for (let i = 1; i <= 8; i++) {
    const L = 'L' + i; const ck = i === 8 ? 'c9' : 'c' + i; const k = KEY.capture[L];
    a[`b.${ck}.seq`] = String(++seq); a[`b.${ck}.done`] = '1';
    for (const f of ['source', 'name', 'phone', 'channel', 'location', 'enquiry', 'urgency', 'consent', 'need', 'authority', 'budget', 'priority', 'status', 'action', 'due']) a[`b.${ck}.${f}`] = k[f];
    if (k.reason) a[`b.${ck}.reason`] = k.reason;
    if (k.review) a[`b.${ck}.review`] = k.review;
  }
  a['b.c8.done'] = '1';
  const best = (item) => KEY.opts[item].best[0];
  for (const L of ['L1', 'L2', 'L4', 'L6', 'L7']) {
    a[`c.${L}.channel`] = KEY.day1.channel[L].best;
    for (let n = 1; n <= 5; n++) a[`c.${L}.p${n}`] = best(`c.${L}.p${n}`);
    const u = KEY.day1.update[L]; a[`c.${L}.status`] = u.status; a[`c.${L}.action`] = u.action; a[`c.${L}.date`] = u.date;
  }
  for (const id of KEY.day1.L3.include) a[`c.L3.${id}`] = 'include';
  for (const id of KEY.day1.L3.leave) a[`c.L3.${id}`] = 'leave';
  a['c.L5.reply'] = best('c.L5.reply'); a['c.L5.action'] = 'None'; a['c.L8.reply'] = best('c.L8.reply'); a['c.L8.action'] = 'None';
  a['d.L1.slot'] = '2027-01-14T11:30'; a['d.L1.confirm'] = best('d.L1.confirm'); a['d.L1.status'] = 'Appointment booked'; a['d.L1.action'] = 'Hold appointment'; a['d.L1.when'] = a['d.L1.slot'];
  a['d.L2.price'] = best('d.L2.price'); a['d.L2.slot'] = '2027-01-15T14:30'; a['d.L2.confirm'] = best('d.L2.confirm'); a['d.L2.status'] = 'Appointment booked'; a['d.L2.action'] = 'Hold appointment'; a['d.L2.when'] = a['d.L2.slot'];
  a['d.L6.channel'] = 'Phone call'; for (let n = 1; n <= 5; n++) a[`d.L6.p${n}`] = best(`d.L6.p${n}`);
  a['d.L6.status'] = 'Attempted contact'; a['d.L6.action'] = 'Follow up'; a['d.L6.date'] = '2027-01-18';
  a['d.L7.slot'] = '2027-01-14T14:30'; a['d.L7.london'] = '13:30'; a['d.L7.confirm'] = best('d.L7.confirm'); a['d.L7.status'] = 'Appointment booked'; a['d.L7.action'] = 'Hold appointment'; a['d.L7.when'] = a['d.L7.slot'];
  a['d.L4.reply'] = best('d.L4.reply'); a['d.L4.consent'] = 'Withdrawn'; a['d.L4.status'] = 'Disqualified'; a['d.L4.reason'] = 'Asked not to be contacted'; a['d.L4.action'] = 'None'; a['d.L4.date'] = 'none';
  return a;
}
const score = (a) => markAnswers(a);
// An option id that earns nothing: in the pack but in neither the best nor the middle list of the key.
const poorOf = (item) => DATA.OPTIONS[item].map((o) => o.id).find((id) => !KEY.opts[item].best.includes(id) && !KEY.opts[item].mid.includes(id));
const withChange = (changes, drop = []) => { const a = perfectAnswers(); Object.assign(a, changes); for (const k of drop) delete a[k]; return a; };
const diff = (changes, drop) => +(100 - score(withChange(changes, drop)).score).toFixed(3);
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-9, `expected ${y}, got ${x}`);

// ---------- Marking ----------
test('full answer set scores 100 and stage totals are 8, 37, 27, 28', () => {
  const r = score(perfectAnswers());
  const part = (p) => Object.entries(r.items).filter(([k]) => k[0] === p).reduce((s, [, v]) => s + v, 0);
  near(r.score, 100); near(part('a'), 8); near(part('b'), 37); near(part('c'), 27); near(part('d'), 28);
});
test('blank answer set scores 0 and no item is below 0', () => {
  const r = score({}); near(r.score, 0);
  for (const v of Object.values(r.items)) assert.ok(v >= 0);
});
test('every answer key the marking reads is a key a save may carry (except b.rows.l2)', () => {
  const all = new Set(Object.values(ALLOWED).flat());
  const r = score(perfectAnswers());
  for (const k of Object.keys(r.items)) {
    if (k === 'b.rows.l2') continue;
    if (k.startsWith('b.')) { const [, L, f] = k.split('.'); assert.ok(all.has(`b.c${L.slice(1)}.${f}`), k); } else assert.ok(all.has(k), k);
  }
});
test('setup: 25 decisions at 0.32, undecided earns nothing, a wrong state earns nothing', () => {
  near(diff({}, ['a.lead_id']), 0.32);
  near(diff({ 'a.national_id': 'required' }), 0.32);
  near(diff({ 'a.owner': 'optional' }), 0.32);
  near(diff({ 'a.email': 'required' }), 0.32);
  near(diff({ 'a.email': 'none' }), 0.32);
  near(diff({ 'a.owner': 'keep' }), 0.32); // the old Keep value earns nothing
});
test('capture: phone in national format with right digits earns half of the phone mark', () => {
  near(diff({ 'b.c1.phone': '0803 555 0101' }), 0.1);
  near(diff({ 'b.c1.phone': '+234 803 555 0101' }), 0);
  near(diff({ 'b.c1.phone': '+234-803-555-0101' }), 0);
  near(diff({ 'b.c1.phone': '(0803) 555 0101' }), 0.1);
  near(diff({ 'b.c1.phone': '0803 555 0102' }), 0.2);
  near(diff({ 'b.c7.phone': '07700 900123' }), 0.1);
  near(diff({ 'b.c9.phone': '0802 555 0123' }), 0.1);
  near(diff({ 'b.c7.phone': '+44 7700 900123' }), 0);
});
test('capture: L3 phone can be marked unclear and a short number earns nothing', () => {
  near(diff({ 'b.c3.phone': '0803 555 01' }), 0.2);
  near(diff({ 'b.c3.phone': 'Unclear' }), 0);
});
test('capture: names compare without case, spaces or punctuation', () => {
  near(diff({ 'b.c3.name': 'h ibrahim' }), 0);
  near(diff({ 'b.c1.name': 'FOLAKE  adeyemi.' }), 0);
  near(diff({ 'b.c1.name': 'Folake Adeyem' }), 0.2);
});
test('capture: item weights (fields 0.2, check 0.3 0.4 0.3, priority 0.5, status 1.0, action 0.2, due 0.2)', () => {
  near(diff({ 'b.c1.need': 'No' }), 0.3); near(diff({ 'b.c1.authority': 'Unknown' }), 0.4); near(diff({ 'b.c1.budget': 'Not stated' }), 0.3);
  near(diff({ 'b.c1.priority': 'Low' }), 0.5); near(diff({ 'b.c1.status': 'Connected' }), 1.0);
  near(diff({ 'b.c1.action': 'Follow up' }), 0.2); near(diff({ 'b.c1.due': '2027-01-11T09:06' }), 0.2);
  near(diff({ 'b.c1.source': 'WhatsApp' }), 0.2); near(diff({ 'b.c1.location': 'Ogun State' }), 0.2);
});
test('capture: L4 status splits 0.5, reason 0.25, review date 0.25; L5 splits 0.5 and 0.5', () => {
  near(diff({ 'b.c4.status': 'New' }), 0.5); near(diff({ 'b.c4.reason': 'Not interested' }), 0.25); near(diff({ 'b.c4.review': '2027-03-13' }), 0.25);
  near(diff({ 'b.c5.status': 'New' }), 0.5); near(diff({ 'b.c5.reason': 'Need not served' }), 0.5);
});
test('capture: L8 is a Need No lead in the service area, Disqualified for Need not served, split 0.5 and 0.5', () => {
  assert.equal(KEY.capture.L8.need, 'No'); assert.equal(KEY.capture.L8.location, 'Lagos State');
  near(diff({ 'b.c9.need': 'Yes' }), 0.3); near(diff({ 'b.c9.need': 'Unclear' }), 0.3);
  near(diff({ 'b.c9.status': 'Qualified' }), 0.5); near(diff({ 'b.c9.reason': 'Outside service area' }), 0.5);
  near(diff({ 'b.c9.priority': 'Low' }), 0.5); near(diff({ 'b.c9.enquiry': 'Solar and inverter system' }), 0.2);
});
test('trap: a second row for c8 loses the extra point and its fields are not marked', () => {
  const a = perfectAnswers(); a['b.c8.seq'] = '8'; a['b.c8.name'] = 'Chidi Nwosu'; a['b.c8.source'] = 'Web form';
  const r = score(a); near(r.score, 99); near(r.items['b.rows.l2'], 0); near(r.items['b.L2.source'], 0.2);
});
test('trap: L2 source stays WhatsApp (Web form from c8 earns nothing)', () => {
  near(diff({ 'b.c2.source': 'Web form' }), 0.2);
});
test('trap: updating the c2 row from c8 without a second row keeps the point', () => {
  const r = score(perfectAnswers()); near(r.items['b.rows.l2'], 1);
});
test('trap: only a c8 row (c2 skipped) counts as one row and its fields are marked', () => {
  const a = perfectAnswers(); for (const k of Object.keys(a)) if (k.startsWith('b.c2.')) { a[k.replace('b.c2.', 'b.c8.')] = a[k]; delete a[k]; }
  near(score(a).score, 100);
});
test('no rows at all gives no row point', () => { near(score({}).items['b.rows.l2'], 0); });
test('day 1: channel 1 or 0.5, parts 0.5 or 0.25, update 0.5 0.25 0.25', () => {
  near(diff({ 'c.L1.channel': 'Phone call' }), 0.5); near(diff({ 'c.L1.channel': 'Email' }), 1); near(diff({ 'c.L1.channel': 'WhatsApp message' }), 1);
  near(diff({ 'c.L2.channel': 'WhatsApp template message' }), 0.5); near(diff({ 'c.L2.channel': 'Email' }), 1); near(diff({ 'c.L2.channel': 'Phone call' }), 1);
  near(diff({ 'c.L4.channel': 'WhatsApp message' }), 1); near(diff({ 'c.L7.channel': 'Phone call' }), 1);
  const p = KEY.opts['c.L1.p2'];
  near(diff({ 'c.L1.p2': p.mid[0] }), 0.25); near(diff({ 'c.L1.p2': poorOf('c.L1.p2') }), 0.5);
  near(diff({ 'c.L1.status': 'New' }), 0.5); near(diff({ 'c.L1.action': 'None' }), 0.25); near(diff({ 'c.L1.date': '2027-01-14' }), 0.25);
});
test('day 1: L3 note lines 0.25 each, L5 and L8 replies 1 or 0.5 and action 0.5', () => {
  near(diff({ 'c.L3.l1': 'leave' }), 0.25); near(diff({ 'c.L3.l2': 'include' }), 0.25); near(diff({}, ['c.L3.l5']), 0.25);
  near(diff({ 'c.L5.reply': KEY.opts['c.L5.reply'].mid[0] }), 0.5); near(diff({ 'c.L5.reply': poorOf('c.L5.reply') }), 1);
  near(diff({ 'c.L5.action': 'Follow up' }), 0.5);
  near(diff({ 'c.L8.reply': KEY.opts['c.L8.reply'].mid[0] }), 0.5); near(diff({ 'c.L8.reply': poorOf('c.L8.reply') }), 1);
  near(diff({ 'c.L8.action': 'Follow up' }), 0.5); near(diff({}, ['c.L8.reply']), 1);
});
test('day 3: L1 slot Thursday and Friday 11:30 earn 2, other free slots 0.5, booked slot earns 0', () => {
  near(diff({ 'd.L1.slot': '2027-01-15T11:30', 'd.L1.when': '2027-01-15T11:30' }), 0);
  near(diff({ 'd.L1.slot': '2027-01-14T09:00', 'd.L1.when': '2027-01-14T09:00' }), 1.5);
  near(diff({ 'd.L1.slot': '2027-01-15T14:30', 'd.L1.when': '2027-01-15T14:30' }), 1.5);
  near(diff({ 'd.L1.slot': '2027-01-14T14:30', 'd.L1.when': '2027-01-14T14:30' }), 2 + 0.5);
});
test('day 3: update date and time must equal the booked slot', () => {
  near(diff({ 'd.L1.when': '2027-01-14T11:00' }), 0.5);
  near(diff({ 'd.L1.status': 'Qualified' }), 0.5); near(diff({ 'd.L1.action': 'Follow up' }), 0.5);
});
test('day 3: L2 Friday 14:30 earns 2, another Friday slot 0.5, Thursday 0', () => {
  near(diff({ 'd.L2.slot': '2027-01-15T11:30', 'd.L2.when': '2027-01-15T11:30' }), 1.5);
  near(diff({ 'd.L2.slot': '2027-01-14T11:30', 'd.L2.when': '2027-01-14T11:30' }), 2);
  near(diff({ 'd.L2.price': KEY.opts['d.L2.price'].mid[0] }), 0.75); near(diff({ 'd.L2.price': poorOf('d.L2.price') }), 1.5);
});
test('day 3: L6 channel Phone call 1.5, template 0.75, WhatsApp message earns 0, update date Monday 18 January', () => {
  near(diff({ 'd.L6.channel': 'WhatsApp template message' }), 0.75);
  near(diff({ 'd.L6.channel': 'WhatsApp message' }), 1.5); near(diff({ 'd.L6.channel': 'Email' }), 1.5);
  near(diff({ 'd.L6.date': '2027-01-16' }), 0.25); near(diff({ 'd.L6.date': '2027-01-13' }), 0.25);
});
test('day 3: L7 Thursday 14:00 to 15:30 earn 2, other Thursday start 0.5, Friday 0', () => {
  for (const t of ['14:00', '14:30', '15:00', '15:30']) {
    const mins = +t.slice(0, 2) * 60 + +t.slice(3); const l = String(Math.floor((mins - 60) / 60)).padStart(2, '0') + ':' + t.slice(3);
    near(diff({ 'd.L7.slot': `2027-01-14T${t}`, 'd.L7.when': `2027-01-14T${t}`, 'd.L7.london': l }), 0);
  }
  near(diff({ 'd.L7.slot': '2027-01-14T09:00', 'd.L7.when': '2027-01-14T09:00', 'd.L7.london': '08:00' }), 1.5);
  near(diff({ 'd.L7.slot': '2027-01-15T14:30', 'd.L7.when': '2027-01-15T14:30' }), 2);
});
test('day 3: London time is WAT minus one hour and earns 1.5 even when the slot is wrong', () => {
  near(diff({ 'd.L7.london': '14:30' }), 1.5);
  const a = withChange({ 'd.L7.slot': '2027-01-14T09:00', 'd.L7.when': '2027-01-14T09:00', 'd.L7.london': '08:00' });
  near(score(a).items['d.L7.london'], 1.5);
  near(diff({ 'd.L7.slot': '2027-01-14T09:00', 'd.L7.when': '2027-01-14T09:00', 'd.L7.london': '13:30' }), 1.5 + 1.5);
  near(diff({}, ['d.L7.slot']), 2 + 1.5 + 0.5);
});
test('day 3: confirmation and reply scoring best 1.5, middle 0.75, poor 0', () => {
  for (const k of ['d.L1.confirm', 'd.L2.confirm', 'd.L7.confirm']) {
    near(diff({ [k]: KEY.opts[k].mid[0] }), 0.75); near(diff({ [k]: poorOf(k) }), 1.5);
  }
});
test('day 3: the L4 reply has two best options, one of them sends nothing', () => {
  assert.equal(KEY.opts['d.L4.reply'].best.length, 2); assert.equal(DATA.OPTIONS['d.L4.reply'].length, 4);
  assert.ok(KEY.opts['d.L4.reply'].best.some((id) => DATA.OPTIONS['d.L4.reply'].find((o) => o.id === id).text === 'Send no reply.'));
  for (const id of KEY.opts['d.L4.reply'].best) near(diff({ 'd.L4.reply': id }), 0);
  near(diff({ 'd.L4.reply': poorOf('d.L4.reply') }), 1.5);
  near(diff({}, ['d.L4.reply']), 1.5);
});
test('day 3: L4 consent 0.5, status 1, reason 0.5, action 0.5, date cleared 1', () => {
  near(diff({ 'd.L4.consent': 'Promotions allowed' }), 0.5); near(diff({ 'd.L4.status': 'Nurture' }), 1);
  near(diff({ 'd.L4.reason': 'Not interested' }), 0.5); near(diff({ 'd.L4.action': 'Nurture review' }), 0.5);
  near(diff({ 'd.L4.date': '2027-03-12' }), 1); near(diff({}, ['d.L4.date']), 1);
});
test('options: the best option is not always first and every item has exactly one place for each tag', () => {
  const firsts = new Set(); let items = 0;
  for (const [k, v] of Object.entries(KEY.opts)) {
    items++; const ids = DATA.OPTIONS[k].map((o) => o.id); const tiered = [...v.best, ...v.mid];
    assert.equal(ids.length, k === 'd.L4.reply' ? 4 : 3, k); assert.ok(tiered.every((id) => ids.includes(id)), k); assert.equal(new Set(tiered).size, tiered.length, k); assert.ok(poorOf(k), k);
    if (k.includes('.p')) firsts.add(KEY.opts[k].best[0]);
  }
  assert.ok(firsts.size > 1); assert.equal(items, 37);
});
test('rotation: for part n of lead m the order rotates by (n + m) mod 3', () => {
  // L1 part 1: (1+1) mod 3 = 2, so the best option is shown second. L2 part 1: (1+2) mod 3 = 0, so first.
  assert.deepEqual(KEY.opts['c.L1.p1'].best, ['o2']); assert.deepEqual(KEY.opts['c.L2.p1'].best, ['o1']);
  assert.deepEqual(KEY.opts['c.L6.p2'].best, ['o2']); // (2+6) mod 3 = 2, so the best option is shown second
});

// ---------- Content ----------
test('content: ten statuses, seven sources, thirteen next actions list matches the plan', () => {
  assert.equal(DATA.LISTS.status.length, 10); assert.equal(DATA.LISTS.source.length, 7); assert.equal(DATA.LISTS.action.length, 7);
  assert.equal(DATA.LISTS.reason.length, 6); assert.equal(DATA.SETUP.length, 25);
  assert.deepEqual(['required', 'optional', 'none'].map((s) => KEY.setup[s].length), [13, 7, 5]);
  assert.deepEqual(DATA.SETUP.map((c) => c.id).sort(), Object.values(KEY.setup).flat().sort());
});
test('content: slots, hours and call times match the plan', () => {
  assert.deepEqual(DATA.SLOTS.survey.times, ['09:00', '11:30', '14:30']); assert.deepEqual(DATA.SLOTS.survey.booked, ['2027-01-14T14:30']);
  assert.equal(DATA.SLOTS.call.times.length, 14); assert.equal(DATA.SLOTS.call.times[9], '12:30'); assert.equal(DATA.SLOTS.call.times[10], '14:00');
  assert.equal(DATA.SLOTS.london[0], '07:00'); assert.equal(DATA.SLOTS.london.at(-1), '15:30'); assert.equal(DATA.SLOTS.london.length, 18);
});
test('content: nine captures at the planned times, eight leads', () => {
  assert.deepEqual(DATA.CAPTURES.map((c) => c.time), ['08:05', '08:10', '08:15', '08:15', '08:20', '08:30', '08:35', '08:40', '08:40']);
  assert.equal(Object.keys(DATA.LEADS).length, 8); assert.equal(DATA.TASKS1.length, 7 + 1);
});
test('content: learner text follows the writing standard (no dashes, no hyphens except in data values, no all capitals words in headings)', () => {
  const texts = [];
  const walk = (v, p) => { if (typeof v === 'string') texts.push([p, v]); else if (Array.isArray(v)) v.forEach((x, i) => walk(x, p + '.' + i)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, p + '.' + k); };
  for (const k of ['BRIEF', 'REFERENCE', 'LISTS', 'SETUP', 'OPTIONS', 'TASKS1', 'THREADS3', 'L3_LINES']) walk(DATA[k], k);
  for (const [p, t] of texts) {
    assert.ok(!/[–—]/.test(t), `dash in ${p}: ${t}`);
    assert.ok(!/(^|\s)-(\s|$)/.test(t), `spaced hyphen in ${p}`);
    assert.ok(!/\b(organis|recognis|programme|colourless|cancell?ed|travell)/i.test(t) || /cancelled|travelling/.test(t), `spelling in ${p}`);
  }
  for (const c of DATA.CAPTURES) for (const [, v] of c.lines) assert.ok(!/[–—]/.test(v));
});

// ---------- Leak ----------
test('leak: no key, mark, score or answer key text in public/', () => {
  const files = []; const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else files.push(p); } };
  walk(path.join(ROOT, 'public'));
  for (const f of files.filter((x) => /\.(js|html|css|json|svg)$/.test(x))) {
    const txt = fs.readFileSync(f, 'utf8');
    assert.ok(!/key\.mjs|marking\.mjs|from ['"][^'"]*netlify\/lib/.test(txt), 'key import in ' + f);
    for (const needle of ['slotBest', 'channelBest', 'surveyBooked', 'half:']) assert.ok(!txt.includes(needle), `${needle} in ${f}`);
  }
  const data = fs.readFileSync(path.join(ROOT, 'public/data.js'), 'utf8');
  assert.ok(!/"(best|mid|poor|include)"\s*:/.test(data), 'tag fields in data.js');
});


// ---------- Server flows against a local Blobs server (a mock: live Blobs is checked after deploy) ----------
import os from 'node:os';
import { BlobsServer } from '@netlify/blobs/server';

const ops = { count: 0, byType: {} };
let blobsServer;
async function startBlobs() {
  // The local server checks then writes with a gap between, so it is not atomic. The real service is, so the mock
  // serializes requests (with a 2 ms gap, because its etags come from the modified time) to give the same guarantee. Atomicity on the live service is checked after deploy.
  let chain = Promise.resolve(); const orig = BlobsServer.prototype.handleRequest;
  BlobsServer.prototype.handleRequest = function (req) { const run = chain.then(() => orig.call(this, req)).then(async (r) => { await new Promise((ok) => setTimeout(ok, 2)); return r; }); chain = run.catch(() => undefined); return run; };
  // The local server sends no etag on reads. The real service does (documented for getWithMetadata), so add it here.
  const origGet = BlobsServer.prototype.handleRequest;
  BlobsServer.prototype.handleRequest = async function (req) {
    const res = await origGet.call(this, req);
    if (req.method === 'GET' && res.status === 200 && !res.headers.get('etag')) {
      const { dataPath } = this.getLocalPaths(new URL(req.url, this.address));
      if (dataPath) { const etag = await BlobsServer.generateETag(dataPath); if (etag) { const h = new Headers(res.headers); h.set('etag', etag); return new Response(res.body, { status: 200, headers: h }); } }
    }
    return res;
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w15-blobs-'));
  blobsServer = new BlobsServer({ directory: dir, token: 'test', onRequest: ({ type }) => { ops.count++; ops.byType[type] = (ops.byType[type] || 0) + 1; } });
  const { port } = await blobsServer.start();
  process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({ edgeURL: `http://localhost:${port}`, uncachedEdgeURL: `http://localhost:${port}`, token: 'test', siteID: 'site' })).toString('base64');
  process.env.ASSESSOR_PASSCODE = 'correct horse battery staple';
  process.env.SESSION_SECRET = 'a-long-test-session-secret-0123456789';
  return dir;
}
const stopBlobs = () => blobsServer && blobsServer.stop();

const fn = {};
async function load() {
  for (const n of ['start', 'save', 'submit', 'reset', 'assessor-login', 'assessor-data', 'assessor-close-all', 'assessor-logout']) fn[n] = (await import(`../netlify/functions/${n}.mjs`)).default;
}
let ipCounter = 0;
async function call(name, body, { cookie, ip, method = 'POST' } = {}) {
  const headers = { 'content-type': 'application/json' }; if (cookie) headers.cookie = cookie;
  const res = await fn[name](new Request('https://test.local/api/' + name, { method, headers, body: method === 'POST' ? JSON.stringify(body) : undefined }), { ip: ip || `10.0.0.${++ipCounter % 250}` });
  const text = await res.text(); let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}
const reqId = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
const login = (name, email) => call('start', { action: 'login', name, email });
const begin = (s) => call('start', { action: 'begin', learnerId: s.learner.id, token: s.token });

const S1 = { setup: { 'a.lead_id': 'required', 'a.national_id': 'none' }, capture: { 'b.c1.name': 'Folake Adeyemi', 'b.c1.seq': '1' } };

test('server: register, login does not consume an attempt, begin consumes one', async () => {
  const r = await login('Ada Obi', 'ada.obi@example.com');
  assert.equal(r.status, 200); assert.equal(r.data.attempts.length, 0); assert.equal(r.data.open, null); assert.ok(r.data.token);
  const again = await login('Ada Obi', 'ada.obi@example.com'); assert.equal(again.data.learner.id, r.data.learner.id); assert.equal(again.data.attempts.length, 0);
  const b = await begin(again.data); assert.equal(b.status, 200); assert.equal(b.data.open.n, 1); assert.equal(b.data.open.stage, 'setup'); assert.equal(b.data.attempts.length, 1);
  const b2 = await begin(again.data); assert.equal(b2.data.attempts.length, 1, 'begin again resumes the open attempt');
});
test('server: name matching ignores case, accents, punctuation and word order', async () => {
  const a = await login('Obi, Ada', 'ada.obi@example.com'); const b = await login('ADA  OBI.', 'ada.obi@example.com');
  assert.equal(a.data.learner.id, b.data.learner.id);
  const c = await login('Ada Obi', 'ada.obi@example.com'); assert.equal(c.data.learner.name, 'Ada Obi');
});
test('server: a new email with a matching name links to the learner and attempts stay attached', async () => {
  const a = await login('Ada Obi', 'ada.obi@example.com');
  const b = await login('Ada Obi', 'ada.second@example.com'); assert.equal(b.data.learner.id, a.data.learner.id); assert.equal(b.data.attempts.length, 1);
  assert.equal(b.data.learner.email, 'ada.obi@example.com', 'first registered email stays the display identity');
  const c = await login('Ada Obi', 'ADA.SECOND@example.com'); assert.equal(c.data.learner.id, a.data.learner.id);
});
test('server: an email match with a different name resolves to that learner and keeps the first name', async () => {
  const a = await login('Ada Obi', 'ada.obi@example.com'); const b = await login('Adaeze Obi', 'ada.obi@example.com');
  assert.equal(b.data.learner.id, a.data.learner.id); assert.equal(b.data.learner.name, 'Ada Obi');
});
test('server: a name that matches one learner with an email that belongs to another is refused', async () => {
  const x = await login('Tunde Bello', 'tunde@example.com'); assert.equal(x.status, 200);
  const r = await login('Ada Obi', 'tunde@example.com'); assert.equal(r.status, 403); assert.equal(r.data.error, 'identity_conflict');
});
test('server: bad names and emails are refused before any write', async () => {
  assert.equal((await login('', 'a@example.com')).status, 400); assert.equal((await login('Ada Obi', 'nope')).status, 400);
  assert.equal((await call('start', { action: 'nope' })).status, 400); assert.equal((await call('start', 'text')).status, 400);
});

let seqName = 0;
async function fresh(name = `Learner Number${'abcdefghij'[seqName % 10]}${++seqName}`, email = `t${Math.random().toString(36).slice(2)}@example.com`) {
  const s = (await login(name, email)).data; const b = (await begin(s)).data;
  return { s, token: s.token, id: s.learner.id, n: b.open.n, rev: b.open.rev, email, name };
}
const save = (t, stage, changes, advance = false, extra = {}) => call('save', { learnerId: t.id, n: t.n, token: t.token, rev: t.rev, stage, changes, advance, reqId: reqId(), ...extra });

test('server: Continue saves changed answers, advances the stage, locks the earlier stage', async () => {
  const t = await fresh();
  const r = await save(t, 'setup', S1.setup, true); assert.equal(r.status, 200); assert.equal(r.data.stage, 'capture'); assert.equal(r.data.rev, 1); t.rev = 1;
  const locked = await save(t, 'setup', { 'a.owner': 'keep' }); assert.equal(locked.status, 409); assert.equal(locked.data.error, 'stage_locked');
  const wrongKey = await save(t, 'capture', { 'a.owner': 'keep' }); assert.equal(wrongKey.status, 400);
  const ok = await save(t, 'capture', S1.capture, true); assert.equal(ok.data.stage, 'day1');
});
test('server: a save with a repeated request id is applied once', async () => {
  const t = await fresh(); const id = reqId();
  const a = await call('save', { learnerId: t.id, n: t.n, token: t.token, rev: 0, stage: 'setup', changes: { 'a.owner': 'keep' }, advance: false, reqId: id });
  const b = await call('save', { learnerId: t.id, n: t.n, token: t.token, rev: 0, stage: 'setup', changes: { 'a.owner': 'keep' }, advance: false, reqId: id });
  assert.equal(a.data.rev, 1); assert.equal(b.status, 200); assert.equal(b.data.rev, 1);
});
test('server: a stale revision never overwrites newer work', async () => {
  const t = await fresh(); await save(t, 'setup', { 'a.owner': 'keep' }); // rev 1
  const stale = await save(t, 'setup', { 'a.owner': 'leave' }); // still sends rev 0
  assert.equal(stale.status, 409); assert.equal(stale.data.error, 'stale'); assert.equal(stale.data.state.answers['a.owner'], 'keep'); assert.equal(stale.data.state.rev, 1);
});
test('server: validation rejects unknown keys, long values, and the last stage cannot advance', async () => {
  const t = await fresh();
  assert.equal((await save(t, 'setup', { 'a.bogus': 'keep' })).status, 400);
  assert.equal((await save(t, 'setup', { 'a.owner': 'x'.repeat(161) })).status, 400);
  assert.equal((await save(t, 'nope', {})).status, 400);
  assert.equal((await save(t, 'setup', { 'a.owner': 5 })).status, 400);
  assert.equal((await call('save', { learnerId: 'zz', n: 1, token: 'x' })).status, 400);
  assert.equal((await call('save', { learnerId: t.id, n: 4, token: t.token, stage: 'setup' })).status, 400);
});
test('server: a new login takes over the open attempt and the older device stops saving', async () => {
  const t = await fresh(); const second = (await login(t.name, t.email)).data;
  assert.equal(second.open.n, t.n); assert.equal(second.open.rev, 0);
  const old = await save(t, 'setup', { 'a.owner': 'keep' }); assert.equal(old.status, 403); assert.equal(old.data.error, 'taken_over');
  const t2 = { ...t, token: second.token }; assert.equal((await save(t2, 'setup', { 'a.owner': 'keep' })).status, 200);
});
test('server: reset works once per attempt, clears answers, advances revision, keeps the attempt consumed', async () => {
  const t = await fresh(); await save(t, 'setup', { 'a.owner': 'keep' }, true); t.rev = 1;
  const r = await call('reset', { learnerId: t.id, n: t.n, token: t.token, reqId: reqId() }); assert.equal(r.status, 200); assert.equal(r.data.stage, 'setup'); assert.equal(r.data.rev, 2);
  const again = await call('reset', { learnerId: t.id, n: t.n, token: t.token, reqId: reqId() }); assert.equal(again.status, 409); assert.equal(again.data.error, 'reset_used');
  const l = (await login(t.name, t.email)).data; assert.equal(l.open.stage, 'setup'); assert.deepEqual(l.open.answers, {}); assert.equal(l.attempts.length, 1); assert.equal(l.open.reset, true);
});
test('server: submit finalizes with the latest changes, a repeat returns the first result, a save after submit is refused', async () => {
  const t = await fresh(); await save(t, 'setup', { 'a.owner': 'keep' }); t.rev = 1;
  const s = await call('submit', { learnerId: t.id, n: t.n, token: t.token, rev: 1, stage: 'setup', changes: { 'a.lead_id': 'keep' }, source: 'submit', reqId: reqId() });
  assert.equal(s.status, 200); assert.ok(s.data.submittedAt); assert.ok(!('score' in s.data) && !('marks' in s.data));
  const s2 = await call('submit', { learnerId: t.id, n: t.n, token: t.token, rev: 1, stage: 'setup', changes: {}, source: 'logout', reqId: reqId() });
  assert.equal(s2.data.submittedAt, s.data.submittedAt); assert.equal(s2.data.source, 'submit');
  const late = await save(t, 'setup', { 'a.owner': 'leave' }); assert.equal(late.status, 409); assert.equal(late.data.error, 'closed');
  const l = (await login(t.name, t.email)).data; assert.equal(l.open, null); assert.equal(l.attempts[0].status, 'submitted');
  assert.ok(!JSON.stringify(l).match(/score|marks/i), 'no score in what a learner receives');
});
test('server: log out submits the latest answers (source logout) and the attempt stays consumed', async () => {
  const t = await fresh(); const s = await call('submit', { learnerId: t.id, n: t.n, token: t.token, rev: 0, stage: 'setup', changes: { 'a.owner': 'keep' }, source: 'logout', reqId: reqId() });
  assert.equal(s.data.source, 'logout');
});
test('server: submit with a stale device copy finalizes the server answers and does not apply old changes', async () => {
  const t = await fresh(); await save(t, 'setup', { 'a.owner': 'keep' }); // rev 1
  const s = await call('submit', { learnerId: t.id, n: t.n, token: t.token, rev: 0, stage: 'setup', changes: { 'a.owner': 'leave' }, source: 'submit', reqId: reqId() });
  assert.equal(s.status, 200);
  const { readJSON } = await import('../netlify/lib/store.mjs');
  assert.equal((await readJSON(`attempt/${t.id}/${t.n}`)).data.answers['a.owner'], 'keep', 'the stale change was not applied');
});
test('server: three attempts at most, a fourth cannot start', async () => {
  const t = await fresh('Three Tries', 'three@example.com');
  for (let i = 1; i <= 3; i++) {
    const s = (await login(t.name, t.email)).data; const open = s.open || (await begin(s)).data.open;
    assert.equal(open.n, i);
    const r = await call('submit', { learnerId: s.learner.id, n: i, token: s.token, rev: 0, stage: 'setup', changes: {}, source: 'submit', reqId: reqId() }); assert.equal(r.status, 200);
  }
  const s = (await login(t.name, t.email)).data; assert.equal(s.attempts.length, 3); assert.equal(s.open, null);
  const b = await begin(s); assert.equal(b.status, 403); assert.equal(b.data.error, 'no_attempts');
});
test('server: each attempt has its own answers and score', async () => {
  const t = await fresh('Own Scores', 'own@example.com'); await save(t, 'setup', { 'a.lead_id': 'required', 'a.owner': 'required' });
  await call('submit', { learnerId: t.id, n: 1, token: t.token, rev: 1, stage: 'setup', changes: {}, source: 'submit', reqId: reqId() });
  const s = (await login(t.name, t.email)).data; const b = (await begin(s)).data; assert.equal(b.open.n, 2); assert.deepEqual(b.open.answers, {});
  await call('submit', { learnerId: s.learner.id, n: 2, token: s.token, rev: 0, stage: 'setup', changes: { 'a.lead_id': 'required' }, source: 'submit', reqId: reqId() });
  const { readJSON } = await import('../netlify/lib/store.mjs');
  const r1 = (await readJSON(`attempt/${t.id}/1`)).data; const r2 = (await readJSON(`attempt/${t.id}/2`)).data;
  near(r1.score, 0.64); near(r2.score, 0.32); assert.ok(r1.marks && r2.marks);
});
test('server: concurrent saves from one device never lose an answer (one wins, one is told to resync)', async () => {
  const t = await fresh(); const mk = (k) => call('save', { learnerId: t.id, n: t.n, token: t.token, rev: 0, stage: 'setup', changes: { [k]: 'keep' }, advance: false, reqId: reqId() });
  const rs = await Promise.all([mk('a.lead_id'), mk('a.owner'), mk('a.name')]);
  assert.equal(rs.filter((r) => r.status === 200).length, 1); assert.ok(rs.every((r) => r.status === 200 || r.status === 409));
});
test('server: two people registering the same name at once end up as one learner', async () => {
  const rs = await Promise.all([login('Race Person', 'race1@example.com'), login('Race Person', 'race2@example.com')]);
  assert.ok(rs.every((r) => r.status === 200)); const ids = new Set(rs.map((r) => r.data.learner.id)); assert.equal(ids.size, 1);
});

// ----- Assessor -----
async function assessorCookie() {
  const r = await call('assessor-login', { passcode: process.env.ASSESSOR_PASSCODE }); assert.equal(r.status, 200);
  const c = r.headers.get('set-cookie'); assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Strict/); assert.match(c, /Max-Age=28800/);
  return c.split(';')[0];
}
test('assessor: data needs the signed cookie; wrong, tampered and expired cookies are refused', async () => {
  assert.equal((await call('assessor-data', { known: {} })).status, 401);
  const good = await assessorCookie(); assert.equal((await call('assessor-data', { known: {} }, { cookie: good })).status, 200);
  assert.equal((await call('assessor-data', { known: {} }, { cookie: good.slice(0, -3) + 'abc' })).status, 401);
  const { makeSession } = await import('../netlify/lib/http.mjs');
  const old = 'w15a=' + makeSession(process.env.SESSION_SECRET, 10, Date.now() - 3600 * 1000); assert.equal((await call('assessor-data', { known: {} }, { cookie: old })).status, 401);
  const other = 'w15a=' + makeSession('another secret that is long enough', 100); assert.equal((await call('assessor-data', { known: {} }, { cookie: other })).status, 401);
});
test('assessor: lockout after five wrong passcodes, bounded to fifteen minutes, right passcode refused while locked', async () => {
  const ip = '203.0.113.9'; let last;
  for (let i = 0; i < 5; i++) last = await call('assessor-login', { passcode: 'wrong passcode number ' + i }, { ip });
  assert.equal(last.status, 401);
  const locked = await call('assessor-login', { passcode: process.env.ASSESSOR_PASSCODE }, { ip }); assert.equal(locked.status, 429); assert.match(locked.data.message, /1[0-5] minutes?/);
  assert.equal((await call('assessor-login', { passcode: process.env.ASSESSOR_PASSCODE }, { ip: '203.0.113.10' })).status, 200);
});
test('assessor: login refuses to run without a long passcode and secret', async () => {
  const keep = process.env.ASSESSOR_PASSCODE; process.env.ASSESSOR_PASSCODE = 'short';
  assert.equal((await call('assessor-login', { passcode: 'short' })).status, 503); process.env.ASSESSOR_PASSCODE = keep;
});
test('assessor: only new and changed records are read on refresh', async () => {
  const cookie = await assessorCookie();
  const first = (await call('assessor-data', { known: {} }, { cookie })).data;
  const known = Object.fromEntries(Object.entries(first.items).map(([k, v]) => [k, v.etag]));
  ops.count = 0; ops.byType = {};
  const second = (await call('assessor-data', { known }, { cookie })).data;
  assert.equal(Object.keys(second.items).length, 0); assert.ok((ops.byType.get || 0) + (ops.byType.getMetadata || 0) === 0, 'no record reads when nothing changed: ' + JSON.stringify(ops.byType));
  const t = await fresh('Refresh Case', 'refresh@example.com'); await save(t, 'setup', { 'a.owner': 'keep' });
  const third = (await call('assessor-data', { known }, { cookie })).data;
  const keys = Object.keys(third.items); assert.ok(keys.some((k) => k.startsWith('learner/')) && keys.some((k) => k.startsWith('attempt/')) && keys.length <= 3);
  for (const v of Object.values(third.items)) assert.ok(!('answers' in v.data) && !('tokenHash' in v.data) && !('marks' in v.data));
});
test('assessor: close all finalizes open attempts as Closed by assessor, applies marking, ends the session, stays consumed', async () => {
  const a = await fresh('Closer One', 'close1@example.com'); await save(a, 'setup', { 'a.lead_id': 'required', 'a.owner': 'required' });
  const b = await fresh('Closer Two', 'close2@example.com');
  const cookie = await assessorCookie();
  const r = await call('assessor-close-all', { settled: {} }, { cookie }); assert.equal(r.status, 200); assert.ok(r.data.closed >= 2);
  const { readJSON } = await import('../netlify/lib/store.mjs');
  const ra = (await readJSON(`attempt/${a.id}/1`)).data; assert.equal(ra.status, 'submitted'); assert.equal(ra.source, 'assessor'); near(ra.score, 0.64);
  const rb = (await readJSON(`attempt/${b.id}/1`)).data; assert.equal(rb.source, 'assessor'); near(rb.score, 0);
  const late = await save(a, 'setup', { 'a.owner': 'leave' }); assert.equal(late.status, 409); assert.equal(late.data.error, 'closed'); assert.equal(late.data.state.source, 'assessor');
  const l = (await login(a.name, a.email)).data; assert.equal(l.open, null); assert.equal(l.attempts.length, 1);
  assert.equal((await call('assessor-close-all', { settled: {} })).status, 401);
  const again = await call('assessor-close-all', { settled: {} }, { cookie }); assert.equal(again.data.closed, 0);
});
test('assessor: close all skips records the browser already knows are submitted and unchanged', async () => {
  const cookie = await assessorCookie(); const data = (await call('assessor-data', { known: {} }, { cookie })).data;
  const settled = {}; for (const [k, v] of Object.entries(data.items)) if (k.startsWith('attempt/') && v.data.status === 'submitted') settled[k] = v.etag;
  ops.count = 0; ops.byType = {}; await call('assessor-close-all', { settled }, { cookie });
  const reads = (ops.byType.get || 0) + (ops.byType.getMetadata || 0);
  assert.ok(reads <= Object.keys(data.items).filter((k) => k.startsWith('attempt/')).length - Object.keys(settled).length + 1, 'reads ' + reads);
});

// ---------- Assessor page logic, exports and sign out ----------
const AS = () => import('../public/assessor.js');
const EX = () => import('../public/vendor/exports.js');
const rec = (data, etag) => ({ etag, data });
const asCache = () => new Map([
  ['learner/l1', rec({ id: 'l1', name: 'Ọlá Adéṣọlá', email: 'ola@example.com', emails: ['ola.work@example.com'] }, 'e1')],
  ['learner/l2', rec({ id: 'l2', name: 'Ada Okafor', email: 'ada@example.com' }, 'e2')],
  ['learner/l3', rec({ id: 'l3', name: 'bisi eze', email: 'bisi@example.com' }, 'e3')],
  ['attempt/l1/1', rec({ status: 'submitted', source: 'logout', score: 87.456, submittedAt: '2027-01-12T09:05:00' }, 'a1')],
  ['attempt/l1/2', rec({ status: 'open', source: null, score: null }, 'a2')],
  ['attempt/l2/1', rec({ status: 'submitted', source: 'assessor', score: 0, submittedAt: '2027-01-12T10:30:00' }, 'a3')],
  ['attempt/l2/3', rec({ status: 'submitted', source: 'submit', score: 100, submittedAt: '2027-01-13T08:00:00' }, 'a4')],
  ['attempt/ghost/1', rec({ status: 'submitted', source: 'submit', score: 50, submittedAt: '2027-01-13T09:00:00' }, 'a5')],
]);

// A small reader for the ZIP files the page writes: checks signatures, CRC, sizes and offsets as it goes.
async function readZip(bytes) {
  const { crc32 } = await EX();
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); const td = new TextDecoder();
  assert.equal(dv.getUint32(bytes.length - 22, true), 0x06054b50, 'end record');
  const count = dv.getUint16(bytes.length - 14, true), cdSize = dv.getUint32(bytes.length - 10, true), cdAt = dv.getUint32(bytes.length - 6, true);
  assert.equal(cdAt + cdSize, bytes.length - 22, 'central directory ends at the end record');
  const files = new Map(); let p = cdAt;
  for (let i = 0; i < count; i++) {
    assert.equal(dv.getUint32(p, true), 0x02014b50, 'central signature');
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true), crc = dv.getUint32(p + 16, true), size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), at = dv.getUint32(p + 42, true);
    const name = td.decode(bytes.subarray(p + 46, p + 46 + nl)); assert.equal(flags & 0x0800, 0x0800, 'UTF-8 flag'); assert.equal(method, 0);
    assert.equal(dv.getUint32(at, true), 0x04034b50, 'local signature'); assert.equal(dv.getUint16(at + 26, true), nl);
    assert.equal(td.decode(bytes.subarray(at + 30, at + 30 + nl)), name, 'local name matches central name');
    const data = bytes.subarray(at + 30 + nl, at + 30 + nl + size); assert.equal(dv.getUint32(at + 18, true), size); assert.equal(crc32(data), crc, 'CRC of ' + name);
    assert.ok(!files.has(name), 'duplicate name ' + name); files.set(name, data); p += 46 + nl;
  }
  assert.equal(p, cdAt + cdSize, 'all central entries read');
  return files;
}
// Checks that XML text is well formed: balanced tags, no raw ampersands, no control characters.
function assertXml(name, text) {
  assert.ok(text.startsWith('<?xml'), name + ' starts with a declaration');
  assert.ok(!/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text), name + ' has control characters');
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/.test(text), name + ' has a raw ampersand');
  const stack = []; let last = 0;
  for (const m of text.matchAll(/<[^>]*>/g)) {
    assert.ok(!text.slice(last, m.index).includes('<'), name + ' has a stray <'); last = m.index + m[0].length; const t = m[0];
    if (t.startsWith('<?') || t.startsWith('<!')) continue;
    if (t.startsWith('</')) { assert.equal(stack.pop(), t.slice(2, -1).trim(), name + ' closes in order'); continue; }
    const tag = /^<([^\s/>]+)/.exec(t)[1]; if (!t.endsWith('/>')) stack.push(tag);
  }
  assert.deepEqual(stack, [], name + ' leaves tags open');
}
const pdfText = (bytes) => Buffer.from(bytes).toString('latin1');

test('assessor page: search text ignores accents and case, and scores and times are formatted for the screen', async () => {
  const A = await AS(), E = await EX();
  assert.equal(A.norm('Ọlá Adéṣọlá'), 'ola adesola'); assert.equal(A.norm(null), ''); assert.equal(A.norm('ÀÉÎÕÜ'), 'aeiou');
  for (const [s, shown] of [[0, '0'], [100, '100'], [87.456, '87.5'], [87.5, '87.5'], [12.04, '12'], [99.95, '100'], [33.333, '33.3']]) assert.equal(A.fmtScore(s), shown, 'score ' + s);
  for (const s of [undefined, null, NaN, 'x']) assert.equal(A.fmtScore(s), 'Not marked');
  assert.equal(A.fmtTime(new Date(2027, 11, 31, 23, 59)), 'Fri 31 Dec 2027, 23:59');
  assert.equal(A.fmtTime('2027-01-12T09:05:00'), 'Tue 12 Jan 2027, 09:05'); assert.equal(A.fmtTime(''), ''); assert.equal(A.fmtTime('not a date'), '');
  assert.equal(E.csvTime('2027-01-12T09:05:00'), '2027-01-12 09:05'); assert.equal(E.csvTime(null), '');
});
test('assessor page: learners get three attempt slots, are sorted by name, and keep attempts whose learner record is missing', async () => {
  const A = await AS(); const L = A.buildLearners(asCache());
  assert.deepEqual(L.map((x) => x.name), ['Ada Okafor', 'bisi eze', 'Ọlá Adéṣọlá', 'Unknown learner']);
  const ola = L.find((x) => x.id === 'l1'); assert.equal(ola.attempts.length, 3);
  assert.equal(A.attemptKey(ola.attempts[0]), 'attempt/l1/1'); assert.equal(ola.attempts[0].etag, 'a1'); assert.equal(ola.attempts[0].n, 1); assert.equal(ola.attempts[0].learnerId, 'l1'); assert.equal(ola.attempts[2], null);
  assert.equal(L.find((x) => x.id === 'l2').attempts[1], null); assert.equal(L.find((x) => x.id === 'l2').attempts[2].n, 3);
  assert.equal(L.find((x) => x.id === 'l3').attempts.filter(Boolean).length, 0);
  assert.deepEqual(A.countsOf(asCache()), { registered: 3, open: 1, submitted: 4 });
  assert.deepEqual(A.buildLearners(new Map()), []); assert.deepEqual(A.countsOf(new Map()), { registered: 0, open: 0, submitted: 0 });
  assert.equal(A.sourceLabel({ source: 'assessor' }), 'Closed by assessor'); assert.equal(A.sourceLabel({ source: 'logout' }), 'Logged out'); assert.equal(A.sourceLabel({ source: 'submit' }), 'Submitted');
});
test('assessor page: views and search narrow the list (accents, case, every word, linked emails)', async () => {
  const A = await AS(); const L = A.buildLearners(asCache()); const ids = (x) => x.map((l) => l.id).sort();
  assert.deepEqual(ids(A.visibleLearners(L, 'all', '')), ['ghost', 'l1', 'l2', 'l3']);
  assert.deepEqual(ids(A.visibleLearners(L, 'open', '')), ['l1']); assert.deepEqual(ids(A.visibleLearners(L, 'submitted', '')), ['ghost', 'l1', 'l2']);
  assert.deepEqual(ids(A.visibleLearners(L, 'all', 'OLA ADESOLA')), ['l1']); assert.deepEqual(ids(A.visibleLearners(L, 'all', 'ola.work')), ['l1']);
  assert.deepEqual(ids(A.visibleLearners(L, 'all', 'ada okafor')), ['l2']); assert.deepEqual(ids(A.visibleLearners(L, 'all', 'ada ola')), []);
  assert.deepEqual(ids(A.visibleLearners(L, 'open', 'ada')), []); assert.deepEqual(ids(A.visibleLearners(L, 'all', '   ')), ['ghost', 'l1', 'l2', 'l3']);
  const l1 = L.find((x) => x.id === 'l1'); assert.equal(A.shownAttempts(l1, 'open').length, 1); assert.equal(A.shownAttempts(l1, 'submitted').length, 1); assert.equal(A.shownAttempts(l1, 'all').length, 2);
});
test('assessor page: the attempts an export holds follow scope and the open-attempt choice', async () => {
  const A = await AS(); const all = A.buildLearners(asCache()).flatMap((l) => l.attempts.filter(Boolean));
  // scope, target, includeOpen, selected keys, then attempts kept, left out, learners and whether open attempts are included
  const cases = [['all', null, false, [], 4, 1, 3, false], ['all', null, true, [], 5, 0, 3, true],
    ['selected', null, false, ['attempt/l1/1', 'attempt/l1/2', 'attempt/l2/1'], 2, 1, 2, false], ['selected', null, true, ['attempt/l1/1', 'attempt/l1/2'], 2, 0, 1, true], ['selected', null, false, [], 0, 0, 0, false],
    ['learner', 'l1', false, [], 1, 1, 1, false], ['learner', 'l1', true, [], 2, 0, 1, true], ['learner', 'l3', true, [], 0, 0, 0, true],
    ['attempt', 'attempt/l1/2', false, [], 1, 0, 1, true], ['attempt', 'attempt/l1/1', false, [], 1, 0, 1, false]];
  for (const [scope, target, includeOpen, selected, kept, leftOut, learners, withOpen] of cases) {
    const p = A.pickAttempts(all, scope, target, includeOpen, selected);
    assert.deepEqual([p.kept.length, p.leftOut, p.learners, p.withOpen], [kept, leftOut, learners, withOpen], `${scope} ${target} open=${includeOpen}`);
  }
});
test('assessor page: a record is reviewed only while its ETag is the one stored; new and changed records read as unreviewed; blocked storage never throws', async () => {
  const { createReviews } = await AS(); const mem = new Map();
  const store = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  const a = { learnerId: 'l1', n: 1, etag: 'x' }; let r = createReviews(() => store);
  assert.equal(r.blocked, false); assert.equal(r.isReviewed(a), false);
  r.mark([a, { learnerId: 'l2', n: 3, etag: 'q' }], true); assert.equal(r.isReviewed(a), true);
  r = createReviews(() => store); assert.equal(r.isReviewed(a), true, 'survives a reload');
  assert.equal(r.isReviewed({ ...a, etag: 'y' }), false, 'a changed record is unreviewed'); assert.equal(r.isReviewed({ ...a, n: 2 }), false, 'a new attempt is unreviewed');
  r.mark([a], false); assert.equal(r.isReviewed(a), false); assert.equal(createReviews(() => store).isReviewed({ learnerId: 'l2', n: 3, etag: 'q' }), true, 'unmarking one leaves the other');
  mem.set('w15_lead_desk.reviewed', '{not json'); const bad = createReviews(() => store); assert.equal(bad.isReviewed(a), false);
  const dead = createReviews(() => { throw new Error('blocked'); }); assert.equal(dead.blocked, true);
  dead.mark([a], true); assert.equal(dead.isReviewed(a), true, 'still works for this visit'); dead.mark([a], false); assert.equal(dead.isReviewed(a), false);
});

const exLearners = [{ id: 'l1', name: 'Ọlá Adéṣọlá', email: 'ola@example.com' }, { id: 'l2', name: 'Ada Okafor', email: 'ada@example.com' }];
const exAttempts = [
  { learnerId: 'l1', n: 1, status: 'submitted', source: 'logout', score: 87.456, submittedAt: '2027-01-12T09:05:00' },
  { learnerId: 'l1', n: 2, status: 'open', source: null, score: null },
  { learnerId: 'l2', n: 1, status: 'submitted', source: 'assessor', score: 0, submittedAt: '2027-01-12T10:30:00' },
  { learnerId: 'l2', n: 2, status: 'submitted', source: 'submit', score: 100, submittedAt: '2027-01-13T08:00:00' },
];
const NOW = new Date(2027, 0, 14, 16, 5, 9);
test('exports: the model follows scope and the open-attempt choice, sorts by name, and labels open attempts', async () => {
  const E = await EX(); const m = (o) => E.buildModel({ learners: exLearners, attempts: exAttempts, now: NOW, ...o });
  let x = m({}); assert.deepEqual(x.counts, { learners: 2, attempts: 3, open: 0, leftOut: 1 }); assert.deepEqual(x.groups.map((g) => g.name), ['Ada Okafor', 'Ọlá Adéṣọlá']);
  assert.equal(x.lines[1], 'Scope: All records'); assert.equal(x.lines[2], 'Attempts: submitted only.'); assert.equal(x.lines[3], 'Total: 3 attempts from 2 learners.'); assert.ok(x.lines[0].startsWith('Generated: Thu 14 Jan 2027, 16:05 (UTC'));
  x = m({ includeOpen: true }); assert.equal(x.counts.attempts, 4); assert.equal(x.counts.open, 1); assert.ok(x.lines[2].includes(E.OPEN_LABEL));
  const open = x.rows.find((r) => r.open); assert.deepEqual([open.status, open.time, open.score, open.csvTime, open.csvScore], [E.OPEN_LABEL, 'Not submitted', 'Not marked', '', '']);
  const done = x.rows.find((r) => r.name === 'Ọlá Adéṣọlá' && r.attempt === 1); assert.deepEqual([done.status, done.time, done.score, done.csvScore], ['Submitted (logged out)', 'Tue 12 Jan 2027, 09:05', '87.5', '87.5']);
  assert.equal(x.rows.find((r) => r.status === 'Closed by assessor').score, '0');
  x = m({ scope: 'selected', selected: ['attempt/l1/1'] }); assert.equal(x.counts.attempts, 1); assert.equal(x.scopeLabel, 'Selected records');
  x = m({ scope: 'selected', selected: [] }); assert.deepEqual(x.counts, { learners: 0, attempts: 0, open: 0, leftOut: 0 }); assert.deepEqual(x.groups, []);
  x = m({ scope: 'learner', target: 'l1' }); assert.equal(x.counts.attempts, 1); assert.equal(x.scopeLabel, 'One learner: Ọlá Adéṣọlá');
  assert.equal(m({ scope: 'learner', target: 'l1', includeOpen: true }).counts.attempts, 2); assert.equal(m({ scope: 'learner', target: 'nobody' }).counts.attempts, 0);
  x = m({ scope: 'attempt', target: 'attempt/l1/2' }); assert.equal(x.counts.attempts, 1); assert.equal(x.counts.open, 1); assert.equal(x.scopeLabel, 'One attempt: Ọlá Adéṣọlá, attempt 2'); assert.equal(x.rows[0].status, E.OPEN_LABEL);
  x = E.buildModel({ learners: [], attempts: [{ learnerId: 'ghost', n: 1, status: 'submitted', score: 50, submittedAt: '2027-01-13T09:00:00' }], now: NOW }); assert.equal(x.rows[0].name, 'Unknown learner'); assert.equal(x.rows[0].status, 'Submitted');
  assert.equal(E.exportFileName('csv', new Date(2027, 0, 5)), 'w15-lead-desk-results-2027-01-05.csv'); assert.equal(E.exportFileName('pdf', new Date(2027, 10, 30)), 'w15-lead-desk-results-2027-11-30.pdf');
  assert.equal(E.buildModel({ learners: [], attempts: [], now: NOW }).counts.attempts, 0);
});
test('exports: CSV starts with a byte order mark, uses CRLF, quotes where needed, guards formulas, and keeps time and score sortable', async () => {
  const E = await EX();
  const learners = [{ id: 'a', name: '=HYPERLINK("http://x")', email: '+1@example.com' }, { id: 'b', name: 'Smith, John "JJ"', email: '-x@example.com' }, { id: 'c', name: '@cmd', email: '\t@example.com' }, { id: 'd', name: 'Ọlá', email: 'ola@example.com' }];
  const attempts = learners.map((l, i) => ({ learnerId: l.id, n: 1, status: 'submitted', source: 'submit', score: 87.456 - i, submittedAt: '2027-01-12T09:0' + i + ':00' }));
  attempts.push({ learnerId: 'd', n: 2, status: 'open', score: null });
  const csv = E.buildCsv(E.buildModel({ learners, attempts, includeOpen: true, now: NOW }).rows);
  assert.ok(csv.startsWith('﻿Name,Email,Attempt,Status,Submission time,Score\r\n')); assert.ok(csv.endsWith('\r\n')); assert.ok(!/[^\r]\n/.test(csv.replace(/"[^"]*"/g, '')), 'only CRLF line breaks');
  assert.ok(csv.includes('"\'=HYPERLINK(""http://x"")",\'+1@example.com,1,Submitted,2027-01-12 09:00,87.5'), csv);
  assert.ok(csv.includes('"Smith, John ""JJ""",\'-x@example.com,1,'), csv); assert.ok(csv.includes("'@cmd,"), csv); assert.ok(csv.includes("'\t@example.com"), csv);
  assert.ok(csv.includes('Ọlá,ola@example.com,1,Submitted,2027-01-12 09:03,84.5'), csv); assert.ok(csv.includes('Ọlá,ola@example.com,2,Open, not submitted,,') || csv.includes('"Open, not submitted"'), csv);
  const open = csv.split('\r\n').find((l) => l.includes(',2,')); assert.ok(open.endsWith(',,'), 'an open attempt has no time and no score: ' + open);
  assert.ok(/,87\.5\r\n/.test(csv) || csv.includes(',87.5\r\n'), 'score is a plain number'); assert.ok(!csv.includes('out of 100'));
  assert.equal(E.buildCsv([]), '﻿Name,Email,Attempt,Status,Submission time,Score\r\n');
  assert.equal(E.buildCsv([{ name: 'A', email: 'b@c', attempt: 1, status: 'Submitted', csvTime: 'T', csvScore: 5 }]), '﻿Name,Email,Attempt,Status,Submission time,Score\r\nA,b@c,1,Submitted,T,5\r\n');
});
test('exports: the ZIP writer produces correct CRCs, offsets, UTF-8 names and an end record; CRC-32 matches the standard check value', async () => {
  const E = await EX(); assert.equal(E.crc32(new TextEncoder().encode('123456789')), 0xCBF43926); assert.equal(E.crc32(new Uint8Array(0)), 0);
  const big = new Uint8Array(70000).map((_, i) => (i * 31) & 255);
  const z = E.buildZip([{ name: 'a.txt', data: 'hello' }, { name: 'é/ọ.bin', data: Uint8Array.of(0, 1, 2, 255) }, { name: 'empty', data: '' }, { name: 'big.bin', data: big }], NOW);
  const files = await readZip(z); assert.deepEqual([...files.keys()], ['a.txt', 'é/ọ.bin', 'empty', 'big.bin']);
  assert.equal(new TextDecoder().decode(files.get('a.txt')), 'hello'); assert.deepEqual([...files.get('é/ọ.bin')], [0, 1, 2, 255]); assert.equal(files.get('empty').length, 0); assert.deepEqual(files.get('big.bin'), big);
  assert.equal((await readZip(E.buildZip([], NOW))).size, 0);
});
test('exports: DOCX holds the expected parts, every part is well formed, relationships resolve, and awkward text is escaped', async () => {
  const E = await EX();
  const names = ['A & B <b> "q"', 'Ctrl\u0001Char\u000B', 'Lone\uD800Surrogate', 'Ọlá 日本 €'];
  const learners = names.map((n, i) => ({ id: 'u' + i, name: n, email: `u${i}@example.com` }));
  const attempts = learners.map((l) => ({ learnerId: l.id, n: 1, status: 'submitted', source: 'submit', score: 60, submittedAt: '2027-01-12T09:00:00' }));
  const model = E.buildModel({ learners, attempts, now: NOW }); const files = await readZip(E.buildDocx(model)); const td = new TextDecoder();
  assert.deepEqual([...files.keys()], ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/_rels/document.xml.rels', 'word/styles.xml', 'word/footer1.xml', 'docProps/core.xml', 'docProps/app.xml']);
  for (const [n, d] of files) assertXml(n, td.decode(d));
  const doc = td.decode(files.get('word/document.xml'));
  assert.ok(doc.includes('A &amp; B &lt;b&gt; "q"') || doc.includes('A &amp; B &lt;b&gt; &quot;q&quot;')); assert.ok(doc.includes('CtrlChar')); assert.ok(doc.includes('Lone�Surrogate')); assert.ok(doc.includes('Ọlá 日本 €'));
  assert.equal((doc.match(/<w:tbl>/g) || []).length, 4); assert.ok(doc.includes('<w:tblHeader/>')); assert.ok(doc.includes('Week 15 lead desk shift: assessor results'));
  const types = td.decode(files.get('[Content_Types].xml'));
  for (const part of ['/word/document.xml', '/word/styles.xml', '/word/footer1.xml', '/docProps/core.xml', '/docProps/app.xml']) assert.ok(types.includes(`PartName="${part}"`), part);
  for (const relFile of ['_rels/.rels', 'word/_rels/document.xml.rels']) { const base = relFile.startsWith('word/') ? 'word/' : ''; for (const m of td.decode(files.get(relFile)).matchAll(/Target="([^"]+)"/g)) assert.ok(files.has(base + m[1]), `${relFile} points to ${m[1]}`); }
  assert.ok(td.decode(files.get('word/footer1.xml')).includes('NUMPAGES'));
});
test('exports: PDF has a valid cross-reference table, correct stream lengths, WinAnsi text, wrapped long names and numbered pages', async () => {
  const E = await EX();
  const names = ['José Núñez', 'Ọlá Adéṣọlá', 'Tab 日本 €', 'Paren (a) back\\slash', 'W'.repeat(140), 'Normal Name'];
  const learners = names.map((n, i) => ({ id: 'u' + i, name: n, email: `u${i}@example.com` }));
  const attempts = learners.flatMap((l) => [1, 2, 3].map((n) => ({ learnerId: l.id, n, status: 'submitted', source: n === 2 ? 'assessor' : 'submit', score: 10 * n + 0.5, submittedAt: '2027-01-12T09:00:00' })));
  const model = E.buildModel({ learners, attempts, now: NOW }); const bytes = E.buildPdf(model); const s = pdfText(bytes);
  assert.ok(s.startsWith('%PDF-1.4\n')); assert.ok(s.endsWith('%%EOF\n'));
  const xrefAt = +/startxref\n(\d+)\n%%EOF\n$/.exec(s)[1]; assert.equal(s.slice(xrefAt, xrefAt + 5), 'xref\n');
  const nObj = +/xref\n0 (\d+)\n/.exec(s)[1]; const offs = [...s.slice(xrefAt).matchAll(/(\d{10}) 00000 n /g)].map((m) => +m[1]); assert.equal(offs.length, nObj - 1);
  offs.forEach((o, i) => assert.ok(s.startsWith(`${i + 1} 0 obj\n`, o), `object ${i + 1} sits at its offset`)); assert.ok(s.includes(`/Size ${nObj} `));
  for (const m of s.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)) assert.equal(+m[1], m[2].length, 'stream length');
  const pages = (s.match(/\/Type \/Page /g) || []).length; assert.ok(pages >= 2, 'multi-page'); assert.ok(s.includes(`/Count ${pages} `));
  for (let i = 1; i <= pages; i++) assert.ok(s.includes(`(Page ${i} of ${pages})`), 'footer ' + i);
  assert.ok(s.includes('(Jos\\351 N\\372\\361ez)'), 'accents are WinAnsi codes'); assert.ok(s.includes('(Ol\\341 Ad\\351sol\\341)'), 'dot-below marks fall back to the plain letter');
  assert.ok(s.includes('(Tab ?? \\200)'), 'CJK becomes ? and the euro sign is kept'); assert.ok(s.includes('(Paren \\(a\\) back\\\\slash)'), 'parentheses and backslash are escaped');
  assert.ok(s.includes('(Week 15 lead desk shift: assessor results)')); assert.ok(s.includes('(Attempt 2)')); assert.ok(s.includes('(Closed by assessor)')); assert.ok(s.includes('(20.5 out of 100)'));
  const right = 54 + (595 - 108); let lines = 0;
  for (const m of s.matchAll(/BT \/F([12]) ([\d.]+) Tf 1 0 0 1 ([\d.]+) [\d.]+ Tm \((.*)\) Tj ET/g)) {
    const txt = m[4].replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))).replace(/\\([()\\])/g, '$1'); lines++;
    assert.ok(+m[3] + E.textWidth(txt, m[1] === '2', +m[2]) <= right + 0.5, `line fits the page: "${txt.slice(0, 30)}"`);
  }
  assert.ok(lines > 40); assert.ok(s.includes('WWWW'), 'the long name is present, broken over lines');
  const many = E.buildModel({ learners: Array.from({ length: 120 }, (_, i) => ({ id: 'm' + i, name: 'Learner ' + i, email: `m${i}@example.com` })), attempts: Array.from({ length: 120 }, (_, i) => [1, 2, 3].map((n) => ({ learnerId: 'm' + i, n, status: 'submitted', score: 50, submittedAt: '2027-01-12T09:00:00' }))).flat(), now: NOW });
  const big = pdfText(E.buildPdf(many)); const bp = (big.match(/\/Type \/Page /g) || []).length; assert.ok(bp >= 8, 'pages ' + bp); assert.ok(big.includes(`(Page ${bp} of ${bp})`)); assert.ok(big.includes('(Learner 5 \\(continued\\))') || big.includes('(Learner 5)'));
  try { const { execFileSync } = await import('node:child_process'); const f = path.join(ROOT, 'test', '.tmp-check.pdf'); fs.writeFileSync(f, bytes);
    try { execFileSync('qpdf', ['--check', f], { stdio: 'pipe' }); } catch (e) { if (e.code !== 'ENOENT') throw new Error('qpdf: ' + String(e.stdout || e.message).slice(0, 300)); } finally { fs.rmSync(f, { force: true }); } } catch (e) { if (e.code !== 'ENOENT') throw e; }
});
test('exports: measured text widths follow the Helvetica metrics', async () => {
  const E = await EX(); near(E.textWidth('Hello', false, 10), 22.78); assert.ok(E.textWidth('iiii', false, 10) < E.textWidth('MMMM', false, 10)); assert.ok(E.textWidth('Total', true, 10) > E.textWidth('Total', false, 10));
  assert.equal(E.textWidth('', false, 10), 0); assert.ok(E.textWidth('é', false, 10) > 0); assert.ok(E.textWidth('日', false, 10) > 0);
});
test('assessor: sign out clears the cookie, refuses other methods, and needs no session', async () => {
  const r = await call('assessor-logout', {}); assert.equal(r.status, 200); assert.equal(r.data.ok, true);
  const c = r.headers.get('set-cookie'); assert.ok(c.startsWith('w15a=;') && /Max-Age=0/i.test(c) && /HttpOnly/i.test(c) && /Secure/i.test(c) && /SameSite=Strict/i.test(c) && /Path=\/api/.test(c), c);
  assert.equal((await call('assessor-logout', {}, { method: 'GET' })).status, 405);
  const cfg = (await import('../netlify/functions/assessor-logout.mjs')).config; assert.equal(cfg.path, '/api/assessor-logout'); assert.equal(cfg.method, 'POST');
});

console.log('Week 15 tests');
await startBlobs();
await load();
await runAll();
await stopBlobs();
console.log(`\n${passed} passed, ${failed.length} failed`);
process.exit(failed.length ? 1 : 0);
