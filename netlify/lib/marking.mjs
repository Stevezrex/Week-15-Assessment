// Server marking for Week 15. Runs at submit and at assessor closure. Marks are kept in thousandths of a point
// so partial credit such as 0.125 adds up exactly. No negative marking: every item is 0 or more.
import { KEY } from './key.mjs';

const LEADS = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7', 'L8'];
// The capture each lead is recorded from. Chidi Nwosu (L2) has two: c2 first, c8 repeat.
const CAPTURE_OF = { L1: 'c1', L3: 'c3', L4: 'c4', L5: 'c5', L6: 'c6', L7: 'c7', L8: 'c9' };
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const phoneClean = (s) => String(s ?? '').replace(/[\s\-()]/g, '');
const noPlus = (s) => phoneClean(s).replace(/^\+/, '');
const toMinutes = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm ?? '')); return m ? +m[1] * 60 + +m[2] : null; };
const fromMinutes = (t) => String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
const slotDate = (iso) => String(iso ?? '').slice(0, 10);
const slotTime = (iso) => String(iso ?? '').slice(11, 16);

// 0.2 for the full phone, 0.1 for the national format with the right digits.
function phonePoints(given, key) {
  if (norm(key) === 'unclear') return norm(given) === 'unclear' ? 200 : 0;
  const g = phoneClean(given);
  if (!g) return 0;
  if (noPlus(g) === noPlus(key)) return 200;
  const digits = noPlus(key);
  let national = null;
  if (digits.startsWith('234')) national = '0' + digits.slice(3);
  else if (digits.startsWith('44')) national = '0' + digits.slice(2);
  return national && g === national ? 100 : 0;
}

function optionPoints(itemKey, value, { best, mid }) {
  const set = KEY.opts[itemKey];
  if (!set || !value) return 0;
  if (set.best.includes(value)) return best;
  if (set.mid.includes(value)) return mid;
  return 0;
}

export function markAnswers(answers) {
  const a = answers || {};
  const items = {};
  const put = (k, v) => { items[k] = Math.max(0, Math.round(v)); };

  // ----- Setup: 25 decisions at 0.32 each -----
  for (const state of ['required', 'optional', 'none']) for (const id of KEY.setup[state]) put('a.' + id, a['a.' + id] === state ? 320 : 0);

  // ----- Capture -----
  const rowKeys = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];
  const exists = (ck) => Object.keys(a).some((k) => k.startsWith(`b.${ck}.`) && !k.endsWith('.done') && String(a[k] ?? '') !== '');
  const present = Object.fromEntries(rowKeys.map((ck) => [ck, exists(ck)]));
  const rowOf = (L) => {
    if (L === 'L2') return present.c2 ? 'c2' : present.c8 ? 'c8' : null;
    const ck = CAPTURE_OF[L];
    return present[ck] ? ck : null;
  };
  const field = (ck, f) => (ck ? a[`b.${ck}.${f}`] : undefined);
  // One row only for Chidi Nwosu earns 1 point. Two rows (c2 and c8) lose it. No rows earns nothing.
  put('b.rows.l2', (present.c2 ? 1 : 0) + (present.c8 ? 1 : 0) === 1 ? 1000 : 0);

  for (const L of LEADS) {
    const k = KEY.capture[L];
    const ck = rowOf(L);
    const eq = (f) => (ck && field(ck, f) === k[f] ? 200 : 0);
    put(`b.${L}.source`, eq('source'));
    put(`b.${L}.name`, ck && norm(field(ck, 'name')) === norm(k.name) ? 200 : 0);
    put(`b.${L}.phone`, ck ? phonePoints(field(ck, 'phone'), k.phone) : 0);
    put(`b.${L}.channel`, eq('channel'));
    put(`b.${L}.location`, eq('location'));
    put(`b.${L}.enquiry`, eq('enquiry'));
    put(`b.${L}.urgency`, eq('urgency'));
    put(`b.${L}.consent`, eq('consent'));
    put(`b.${L}.need`, ck && field(ck, 'need') === k.need ? 300 : 0);
    put(`b.${L}.authority`, ck && field(ck, 'authority') === k.authority ? 400 : 0);
    put(`b.${L}.budget`, ck && field(ck, 'budget') === k.budget ? 300 : 0);
    put(`b.${L}.priority`, ck && field(ck, 'priority') === k.priority ? 500 : 0);
    const statusOk = ck && field(ck, 'status') === k.status;
    if (L === 'L4') {
      put('b.L4.status', statusOk ? 500 : 0);
      put('b.L4.reason', ck && field(ck, 'reason') === k.reason ? 250 : 0);
      put('b.L4.review', ck && field(ck, 'review') === k.review ? 250 : 0);
    } else if (L === 'L5' || L === 'L8') {
      put(`b.${L}.status`, statusOk ? 500 : 0);
      put(`b.${L}.reason`, ck && field(ck, 'reason') === k.reason ? 500 : 0);
    } else {
      put(`b.${L}.status`, statusOk ? 1000 : 0);
    }
    put(`b.${L}.action`, ck && field(ck, 'action') === k.action ? 200 : 0);
    put(`b.${L}.due`, ck && field(ck, 'due') === k.due ? 200 : 0);
  }

  // ----- Day 1 -----
  for (const L of ['L1', 'L2', 'L4', 'L6', 'L7']) {
    const ch = KEY.day1.channel[L];
    const v = a[`c.${L}.channel`];
    put(`c.${L}.channel`, v && v === ch.best ? 1000 : v && ch.half && v === ch.half ? 500 : 0);
    for (let n = 1; n <= 5; n++) put(`c.${L}.p${n}`, optionPoints(`c.${L}.p${n}`, a[`c.${L}.p${n}`], { best: 500, mid: 250 }));
    const u = KEY.day1.update[L];
    put(`c.${L}.status`, a[`c.${L}.status`] === u.status ? 500 : 0);
    put(`c.${L}.action`, a[`c.${L}.action`] === u.action ? 250 : 0);
    put(`c.${L}.date`, a[`c.${L}.date`] === u.date ? 250 : 0);
  }
  for (const id of KEY.day1.L3.include) put(`c.L3.${id}`, a[`c.L3.${id}`] === 'include' ? 250 : 0);
  for (const id of KEY.day1.L3.leave) put(`c.L3.${id}`, a[`c.L3.${id}`] === 'leave' ? 250 : 0);
  for (const L of ['L5', 'L8']) {
    put(`c.${L}.reply`, optionPoints(`c.${L}.reply`, a[`c.${L}.reply`], { best: 1000, mid: 500 }));
    put(`c.${L}.action`, a[`c.${L}.action`] === KEY.day1[L].action ? 500 : 0);
  }

  // ----- Day 3 -----
  const S = KEY.slots;
  const surveyFree = (iso) => {
    const d = slotDate(iso); const t = slotTime(iso);
    return S.days.includes(d) && S.surveyTimes.includes(t) && !S.surveyBooked.includes(iso);
  };
  const callFree = (iso) => S.days.includes(slotDate(iso)) && S.callTimes.includes(slotTime(iso));
  const slotPoints = (iso, spec, isFree) => {
    if (!iso || !isFree(iso)) return 0;
    if (spec.slotBest.includes(iso)) return 2000;
    return spec.days.includes(slotDate(iso)) ? 500 : 0;
  };
  const bookedUpdate = (L, slot) => {
    put(`d.${L}.status`, a[`d.${L}.status`] === KEY.day3[L].status ? 500 : 0);
    put(`d.${L}.action`, a[`d.${L}.action`] === KEY.day3[L].action ? 500 : 0);
    put(`d.${L}.when`, slot && a[`d.${L}.when`] === slot ? 500 : 0);
  };
  const confirm = (L) => put(`d.${L}.confirm`, optionPoints(`d.${L}.confirm`, a[`d.${L}.confirm`], { best: 1500, mid: 750 }));

  const s1 = a['d.L1.slot'];
  put('d.L1.slot', slotPoints(s1, KEY.day3.L1, surveyFree)); confirm('L1'); bookedUpdate('L1', surveyFree(s1) ? s1 : null);

  const s2 = a['d.L2.slot'];
  put('d.L2.price', optionPoints('d.L2.price', a['d.L2.price'], { best: 1500, mid: 750 }));
  put('d.L2.slot', slotPoints(s2, KEY.day3.L2, surveyFree)); confirm('L2'); bookedUpdate('L2', surveyFree(s2) ? s2 : null);

  const ch6 = a['d.L6.channel'];
  put('d.L6.channel', ch6 === KEY.day3.L6.channelBest ? 1500 : ch6 === KEY.day3.L6.channelHalf ? 750 : 0);
  for (let n = 1; n <= 5; n++) put(`d.L6.p${n}`, optionPoints(`d.L6.p${n}`, a[`d.L6.p${n}`], { best: 500, mid: 250 }));
  put('d.L6.status', a['d.L6.status'] === KEY.day3.L6.status ? 500 : 0);
  put('d.L6.action', a['d.L6.action'] === KEY.day3.L6.action ? 250 : 0);
  put('d.L6.date', a['d.L6.date'] === KEY.day3.L6.date ? 250 : 0);

  const s7 = a['d.L7.slot'];
  put('d.L7.slot', slotPoints(s7, KEY.day3.L7, callFree));
  // London time is the chosen WAT start minus one hour. It earns full marks even when the slot is wrong.
  const watMin = callFree(s7) ? toMinutes(slotTime(s7)) : null;
  put('d.L7.london', watMin !== null && a['d.L7.london'] === fromMinutes(watMin - 60) ? 1500 : 0);
  confirm('L7'); bookedUpdate('L7', callFree(s7) ? s7 : null);

  put('d.L4.reply', optionPoints('d.L4.reply', a['d.L4.reply'], { best: 1500, mid: 750 }));
  put('d.L4.consent', a['d.L4.consent'] === KEY.day3.L4.consent ? 500 : 0);
  put('d.L4.status', a['d.L4.status'] === KEY.day3.L4.status ? 1000 : 0);
  put('d.L4.reason', a['d.L4.reason'] === KEY.day3.L4.reason ? 500 : 0);
  put('d.L4.action', a['d.L4.action'] === KEY.day3.L4.action ? 500 : 0);
  put('d.L4.date', a['d.L4.date'] === KEY.day3.L4.date ? 1000 : 0);

  let total = 0; const out = {};
  for (const [k, v] of Object.entries(items)) { total += v; out[k] = v / 1000; }
  return { score: total / 1000, items: out };
}
