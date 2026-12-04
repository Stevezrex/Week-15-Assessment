// Week 15 lead desk shift: learner app. Plain ES module, no build step, no third party code.
// Answers are only ever selections, date or time picks, or a typed name or phone number. Nothing here knows what is correct.
import { icon, logo, pin, clay, character } from './img/art.js?v=1';
import * as D from './data.js';

const IDLE_MS = 10 * 60 * 1000;
// Same condition as the two-pane layout in style.css. When it is false the open item hides the list, so the item carries the page's h1.
const TWO_PANE = matchMedia('((min-width: 720px) and (max-width: 1023px) and (min-height: 600px)), (min-width: 1024px)');
const PREFIX = { setup: 'a.', capture: 'b.', day1: 'c.', day3: 'd.' };
const STAGE_IDS = D.STAGES.map((s) => s.id);
const STAGE_LABEL = Object.fromEntries(D.STAGES.map((s) => [s.id, s.label]));
const CAP = Object.fromEntries(D.CAPTURES.map((c) => [c.id, c]));
const T1 = Object.fromEntries(D.TASKS1.map((t) => [t.id, t]));
const T3 = Object.fromEntries(D.THREADS3.map((t) => [t.id, t]));
const ROW_KEYS = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'];
const NO_REPLY = 'Send no reply.';

// ---------- DOM helpers ----------
let uidN = 0;
const uid = (p = 'u') => `${p}${++uidN}`;
const $ = (s, r = document) => r.querySelector(s);
const add = (el, kids) => { for (const k of kids.flat(Infinity)) { if (k == null || k === false) continue; el.append(k.nodeType ? k : document.createTextNode(String(k))); } return el; };
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'value') el.value = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  return add(el, kids);
}
const svgEl = (s) => { const t = document.createElement('template'); t.innerHTML = s; return t.content.firstElementChild; };
const ic = (name, label) => svgEl(icon(name, label));
const clone = (o) => JSON.parse(JSON.stringify(o));
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

// ---------- Dates and times (all pack dates are fixed, so no time zone maths is needed) ----------
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dparts = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(iso || ''); return m ? { y: +m[1], mo: +m[2], d: +m[3], hh: m[4], mm: m[5] } : null; };
const dowOf = (p) => new Date(Date.UTC(p.y, p.mo - 1, p.d)).getUTCDay();
const pad2 = (n) => String(n).padStart(2, '0');
const isoDate = (y, mo, d) => `${y}-${pad2(mo)}-${pad2(d)}`;
const dShort = (iso) => { const p = dparts(iso); return p ? `${DOW[dowOf(p)].slice(0, 3)} ${p.d} ${MONTHS[p.mo - 1].slice(0, 3)} ${p.y}` : ''; };
const dLong = (iso) => { const p = dparts(iso); return p ? `${DOW[dowOf(p)]} ${p.d} ${MONTHS[p.mo - 1]}` : ''; };
const dDay = (iso) => { const p = dparts(iso); return p ? DOW[dowOf(p)] : ''; };
const tOf = (iso) => String(iso || '').slice(11, 16);
const dtShort = (iso) => (dparts(iso) && dparts(iso).hh ? `${dShort(iso)}, ${tOf(iso)}` : dShort(iso));
const addMin = (hhmm, m) => { const [a, b] = hhmm.split(':').map(Number); const t = a * 60 + b + m; return `${pad2(Math.floor(t / 60))}:${pad2(t % 60)}`; };
const fill = (text, ctx) => String(text).replace(/\{([^}]+)\}/g, (_, k) => (ctx && ctx[k] != null ? ctx[k] : `[${k}]`));

// ---------- Storage (every access wrapped: it can be blocked) ----------
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
const copyKey = (lid, n) => `w15:copy:${lid}:${n}`;
const readCopy = (lid, n) => { try { return JSON.parse(store.get(copyKey(lid, n)) || 'null'); } catch { return null; } };

// ---------- State ----------
const S = {
  view: 'boot', learner: null, token: null, max: 3, attempts: [],
  n: 0, rev: 0, stage: 'setup', reset: false, A: {}, base: {},
  tab: 'inbox', item: null, save: 'ok', busy: null, pending: null, notice: null, end: null, form: { name: '', email: '', error: '', busy: false },
  ui: { saved: {}, target: {}, search: {}, pend: {}, day: {}, tview: 'table', trackerSeen: false, sort: { col: 0, dir: 1 }, filter: '', q: '', open: {}, advice: null, missing: {} },
  lastScreen: '',
};

const has = (k) => S.A[k] !== undefined && S.A[k] !== '';
const dirty = () => {
  const p = PREFIX[S.stage]; const ch = {};
  for (const k in S.A) if (k.startsWith(p) && S.A[k] !== S.base[k]) ch[k] = S.A[k];
  for (const k in S.base) if (k.startsWith(p) && !(k in S.A)) ch[k] = null;
  return ch;
};
const stageIdx = () => STAGE_IDS.indexOf(S.stage);
const used = () => S.attempts.length;
const openAttempt = () => S.attempts.find((a) => a.status === 'open');

function persist() {
  if (!S.learner || !S.n) return;
  store.set(copyKey(S.learner.id, S.n), JSON.stringify({ rev: S.rev, stage: S.stage, A: S.A, ts: Date.now() }));
}
function setAns(k, v) {
  if (v === undefined || v === null || v === '') delete S.A[k]; else S.A[k] = String(v);
  persist(); refreshChrome(); activity();
}

// ---------- Server calls ----------
async function api(name, body) {
  let res;
  try { res = await fetch(`/api/${name}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' }); }
  catch { throw { net: true }; }
  let data = null; try { data = await res.json(); } catch { /* not json */ }
  if (res.ok && data && data.ok) return data;
  throw { status: res.status, code: data && data.error, message: data && data.message, state: data && data.state, net: res.status >= 500 || (data && data.error === 'busy') };
}
const ref = () => ({ learnerId: S.learner.id, n: S.n, token: S.token });

function adoptOpen(open, keepLocal) {
  S.n = open.n; S.rev = open.rev; S.stage = open.stage; S.reset = !!open.reset;
  S.base = clone(open.answers || {}); S.A = clone(S.base);
  if (keepLocal) {
    const c = readCopy(S.learner.id, open.n);
    // A device copy is used only when it was made on top of the same server revision. A stale copy never wins.
    if (c && c.rev === open.rev && c.stage === open.stage && c.A) S.A = clone(c.A);
  }
  persist();
}
function adoptPayload(p, { keepLocal = true } = {}) {
  S.learner = p.learner; if (p.token) S.token = p.token; S.max = p.max; S.attempts = p.attempts;
  if (p.open) adoptOpen(p.open, keepLocal); else { S.n = 0; S.A = {}; S.base = {}; S.rev = 0; S.stage = 'setup'; S.reset = false; }
}
const saveSession = () => store.set('w15:session', JSON.stringify({ learner: S.learner, token: S.token }));
function clearSession() { store.del('w15:session'); }
function dropLocal() { if (S.learner && S.n) store.del(copyKey(S.learner.id, S.n)); }

// ---------- Save status ----------
function saveState() { if (S.busy) return 'saving'; if (S.save === 'waiting') return 'waiting'; return Object.keys(dirty()).length ? 'device' : 'saved'; }
const SAVE_TEXT = { saved: 'Saved', saving: 'Saving', waiting: 'Waiting for signal', device: 'Saved on this device' };
function chipNode() {
  const st = saveState();
  const icn = st === 'waiting' ? 'cloudOff' : st === 'saved' ? 'check' : st === 'saving' ? 'refresh' : 'info';
  const cls = st === 'waiting' ? 'warn' : st === 'saved' ? 'ok' : 'info';
  return h('span', { class: `chip savechip ${cls}`, 'data-save': st }, ic(icn), SAVE_TEXT[st]);
}
function refreshChrome() {
  document.querySelectorAll('.savechip').forEach((c) => c.replaceWith(chipNode()));
  document.querySelectorAll('[data-count]').forEach((n) => { n.textContent = countText(); });
  document.querySelectorAll('[data-bar]').forEach((b) => b.replaceWith(barNode()));
}
function setBusy(v) { S.busy = v; document.documentElement.toggleAttribute('data-busy', !!v); refreshChrome(); }
function say(msg) { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 30); } }

// ---------- Idle checkpoint: one save after 10 quiet minutes, only if there is something unsent ----------
let idleT = null;
function activity() {
  clearTimeout(idleT);
  if (S.view === 'shift') idleT = setTimeout(checkpoint, IDLE_MS);
}
async function checkpoint() {
  if (S.view !== 'shift' || S.busy || !Object.keys(dirty()).length) return;
  await sendSave(false);
}
window.addEventListener('online', () => { if (S.view === 'shift' && S.save === 'waiting' && !S.busy) { if (S.pending && S.pending.kind === 'submit') endShift(S.pending.source); else checkpoint(); } });

function handleErr(e) {
  if (e && (e.code === 'taken_over' || e.status === 401 && e.code !== 'auth')) { clearSession(); S.view = 'taken'; return true; }
  if (e && e.state) {
    // The server holds a newer or locked copy. Bring this device up to date.
    if (e.state.status && e.state.status !== 'open') { finishEnd(e.state.source === 'assessor' ? 'assessor' : 'closed'); return true; }
    S.rev = e.state.rev; S.stage = e.state.stage; S.base = clone(e.state.answers || {}); S.A = clone(S.base); persist(); S.pending = null; S.save = 'ok';
    S.notice = { kind: 'warn', text: e.message || 'A newer copy of this shift exists. Your device has been brought up to date.' };
    S.item = null; return true;
  }
  if (e && e.code === 'closed') { finishEnd('closed'); return true; }
  if (e && e.net) { S.save = 'waiting'; return false; }
  S.notice = { kind: 'err', text: (e && e.message) || 'That could not be saved. Reload the page and try again.' };
  return true;
}

// Continue (advance true) and the idle checkpoint (advance false) share one save call.
async function sendSave(advance) {
  if (S.busy) return false;
  const changes = dirty(); const sentCopy = clone(S.A);
  const sig = JSON.stringify([S.stage, S.rev, advance, changes]);
  const reqId = S.pending && S.pending.sig === sig ? S.pending.reqId : rid();
  S.pending = { sig, reqId, kind: 'save' };
  setBusy(advance ? 'continue' : 'checkpoint');
  try {
    const out = await api('save', { ...ref(), reqId, stage: S.stage, rev: S.rev, changes, advance });
    S.base = sentCopy; S.rev = out.rev; S.stage = out.stage; S.pending = null; S.save = 'ok'; S.notice = null;
    persist(); setBusy(null);
    return true;
  } catch (e) {
    setBusy(null);
    const handled = handleErr(e);
    if (!handled) say('Waiting for signal. Your work is kept on this device.');
    render(); return false;
  }
}

async function doContinue() {
  const from = S.stage;
  const ok = await sendSave(true);
  if (ok) {
    S.item = null; S.tab = 'inbox'; S.ui.advice = null;
    const next = STAGE_LABEL[S.stage];
    toast(`${STAGE_LABEL[from]} is saved and locked. ${next} is open.`);
    render(); window.scrollTo(0, 0);
  } else if (S.save === 'waiting') S.notice = { kind: 'warn', text: 'Waiting for signal. Your work is kept on this device. Press Continue again when you have signal.' };
  render();
}

async function endShift(source) {
  if (S.busy) return;
  const changes = dirty();
  const sig = JSON.stringify(['submit', S.stage, S.rev, source, changes]);
  const reqId = S.pending && S.pending.sig === sig ? S.pending.reqId : rid();
  S.pending = { sig, reqId, kind: 'submit', source };
  setBusy('submit'); render();
  try {
    await api('submit', { ...ref(), reqId, stage: S.stage, rev: S.rev, changes, source });
    S.pending = null; setBusy(null);
    finishEnd(source);
  } catch (e) {
    setBusy(null);
    if (!handleErr(e)) S.notice = { kind: 'warn', text: 'Not submitted yet. Waiting for signal. Your work is kept on this device. Press the same button again when you have signal.' };
    render();
  }
}
function finishEnd(kind) {
  dropLocal(); clearTimeout(idleT);
  S.end = kind; S.view = 'done'; S.item = null; S.tab = 'inbox'; S.notice = null; S.pending = null;
  const a = S.attempts.find((x) => x.n === S.n); if (a) a.status = 'submitted';
  if (kind === 'logout') clearSession();
  render(); window.scrollTo(0, 0);
}

async function doReset() {
  if (S.busy || S.reset) return;
  setBusy('reset'); render();
  try {
    const out = await api('reset', { ...ref(), reqId: rid() });
    dropLocal();
    S.rev = out.rev; S.stage = 'setup'; S.A = {}; S.base = {}; S.reset = true; S.item = null; S.tab = 'inbox'; S.pending = null; S.save = 'ok'; S.ui = { ...S.ui, saved: {}, target: {}, search: {}, pend: {}, day: {}, advice: null, missing: {} };
    S.notice = { kind: 'ok', text: 'Reset done. Your answers are cleared and the shift starts again at Setup.' };
    persist(); setBusy(null); window.scrollTo(0, 0);
  } catch (e) {
    setBusy(null);
    if (!handleErr(e)) S.notice = { kind: 'warn', text: 'The reset has not been sent. Waiting for signal. Press Reset again when you have signal.' };
  }
  render();
}

// ---------- Login, resume and start ----------
async function doLogin() {
  const f = S.form; if (f.busy) return;
  f.error = ''; f.busy = true; render();
  try {
    const p = await api('start', { action: 'login', name: f.name, email: f.email });
    adoptPayload(p); saveSession(); f.busy = false; S.view = 'welcome'; S.notice = null;
  } catch (e) {
    f.busy = false; f.error = e.net ? 'No signal. Check your connection and press Log in again.' : (e.message || 'Log in did not work. Check your name and email address and try again.');
  }
  render(); window.scrollTo(0, 0);
}
async function doBegin() {
  if (S.form.busy) return;
  S.form.busy = true; S.form.error = ''; render();
  try {
    const p = await api('start', { action: 'begin', learnerId: S.learner.id, token: S.token });
    adoptPayload(p); S.view = 'shift'; S.tab = 'inbox'; S.item = null; S.ui.advice = null; activity();
  } catch (e) {
    if (e.code === 'taken_over' || e.status === 401) { clearSession(); S.view = 'taken'; }
    else S.form.error = e.net ? 'No signal. Check your connection and press Start shift again.' : (e.message || 'The shift could not start. Try again.');
  }
  S.form.busy = false; render(); window.scrollTo(0, 0);
}
function toWelcome() { S.view = 'welcome'; S.notice = null; render(); window.scrollTo(0, 0); }
function logoutLocal() { clearSession(); clearTimeout(idleT); Object.assign(S, { view: 'login', learner: null, token: null, attempts: [], n: 0, A: {}, base: {}, end: null, item: null, tab: 'inbox', notice: null, pending: null, save: 'ok' }); S.form = { name: '', email: '', error: '', busy: false }; render(); }

// ---------- Toasts and dialogs ----------
function toast(text) {
  const box = $('#toasts'); if (!box) return;
  const t = h('div', { class: 'toast' }, ic('check'), h('span', null, text));
  box.replaceChildren(t); say(text);
  setTimeout(() => { if (t.isConnected) t.remove(); }, 4800);
}

let sheets = [];
const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
function syncInert() {
  const app = $('#app'); if (app) app.toggleAttribute('inert', sheets.length > 0);
  sheets.forEach((s, i) => s.toggleAttribute('inert', i !== sheets.length - 1));
}
function openSheet({ title, body, actions, dismissable = true, onClose, cls = '' }) {
  const opener = document.activeElement; const tid = uid('t');
  const tb = $('#toasts'); if (tb) tb.replaceChildren();
  const sheet = h('div', { class: `sheet ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid, tabindex: '-1' },
    h('div', { class: 'handle', 'aria-hidden': 'true' }), h('h2', { id: tid }, title), body, actions && actions.length ? h('div', { class: 'actions' }, actions) : null);
  const scrim = h('div', { class: 'scrim' }, sheet);
  let closed = false;
  const onKey = (e) => {
    if (sheets[sheets.length - 1] !== scrim) return;
    if (e.key === 'Escape' && dismissable) { e.stopPropagation(); close(); }
    else if (e.key === 'Tab') {
      const f = [...sheet.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
      if (!f.length) { e.preventDefault(); return; }
      const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  function close(result) {
    if (closed) return; closed = true;
    document.removeEventListener('keydown', onKey, true);
    scrim.remove(); sheets = sheets.filter((s) => s !== scrim); syncInert();
    if (opener && opener.isConnected && opener.focus) opener.focus();
    if (onClose) onClose(result);
  }
  scrim.addEventListener('mousedown', (e) => { if (e.target === scrim && dismissable) close(); });
  document.addEventListener('keydown', onKey, true);
  sheets.push(scrim); document.body.append(scrim); syncInert();
  const first = sheet.querySelector('[aria-checked="true"]:not([disabled]), [autofocus]') || sheet.querySelector(FOCUSABLE);
  (first || sheet).focus();
  return { close, sheet };
}
function arrowNav(group) {
  group.addEventListener('keydown', (e) => {
    if (!['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const items = [...group.querySelectorAll('[role="radio"]:not([disabled])')]; const i = items.indexOf(document.activeElement); if (i < 0) return;
    e.preventDefault(); items[(i + (e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length].focus();
  });
  return group;
}
function pick({ title, options, value }) {
  return new Promise((res) => {
    let s;
    const list = arrowNav(h('div', { role: 'radiogroup', 'aria-label': title }, options.map((o) => h('button', {
      type: 'button', class: 'choice', role: 'radio', 'aria-checked': String(o.value === value), disabled: o.disabled, on: { click: () => s.close(o.value) },
    }, h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, o.label, o.note ? h('span', { class: 'help' }, o.note) : null)))));
    s = openSheet({ title, body: list, actions: [h('button', { type: 'button', class: 'btn secondary', on: { click: () => s.close() } }, 'Cancel')], onClose: res });
  });
}
function confirmBox({ title, text, ok, danger, keep = 'Keep working' }) {
  return new Promise((res) => {
    let s;
    s = openSheet({
      title, body: (Array.isArray(text) ? text : [text]).map((t) => h('p', null, t)),
      actions: [h('button', { type: 'button', class: `btn${danger ? ' danger' : ''}`, on: { click: () => s.close(true) } }, ok), h('button', { type: 'button', class: 'btn secondary', on: { click: () => s.close(false) } }, keep)],
      onClose: (v) => res(!!v),
    });
  });
}

// Date (and optional time) picker. Returns an ISO date or date and time, 'none' when allowed and chosen, or undefined when cancelled.
const todayIso = () => (S.stage === 'day3' ? '2027-01-13' : '2027-01-11');
function dateSheet({ title, value, time, allowNone }) {
  return new Promise((res) => {
    const p0 = dparts(value) || dparts(todayIso());
    const st = { y: p0.y, mo: p0.mo, date: dparts(value) ? isoDate(p0.y, p0.mo, p0.d) : '', hh: dparts(value) && p0.hh ? p0.hh : '', mm: dparts(value) && p0.mm ? p0.mm : '' };
    const body = h('div', { class: 'dpick' }); let s;
    const sel = () => (st.date ? (time ? (st.hh && st.mm ? `${st.date}T${st.hh}:${st.mm}` : '') : st.date) : '');
    const draw = () => {
      const first = new Date(Date.UTC(st.y, st.mo - 1, 1)); const lead = (first.getUTCDay() + 6) % 7; const days = new Date(Date.UTC(st.y, st.mo, 0)).getUTCDate();
      const cells = []; for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'dc blank', 'aria-hidden': 'true' }));
      for (let d = 1; d <= days; d++) {
        const iso = isoDate(st.y, st.mo, d); const wk = (lead + d - 1) % 7 >= 5;
        cells.push(h('button', { type: 'button', class: `dc${iso === todayIso() ? ' today' : ''}${wk ? ' wk' : ''}`, 'aria-pressed': String(iso === st.date), 'aria-label': `${dLong(iso)} ${st.y}${iso === todayIso() ? ', today' : ''}`, on: { click: () => { st.date = iso; draw(); } } }, String(d)));
      }
      const hours = []; for (let x = 7; x <= 18; x++) hours.push(pad2(x)); const mins = []; for (let x = 0; x < 60; x += 5) mins.push(pad2(x));
      const chip = (arr, key, lab) => h('div', { class: 'tgrid', role: 'group', 'aria-label': lab }, arr.map((v) => h('button', { type: 'button', class: 'tc', 'aria-pressed': String(st[key] === v), on: { click: () => { st[key] = v; draw(); } } }, v)));
      const out = sel();
      body.replaceChildren(
        h('div', { class: 'dhead' },
          h('button', { type: 'button', class: 'tile sm', 'aria-label': 'Previous month', disabled: st.y === 2027 && st.mo === 1, on: { click: () => { st.mo--; if (st.mo < 1) { st.mo = 12; st.y--; } draw(); } } }, ic('chevronLeft')),
          h('strong', { 'aria-live': 'polite' }, `${MONTHS[st.mo - 1]} ${st.y}`),
          h('button', { type: 'button', class: 'tile sm', 'aria-label': 'Next month', disabled: st.y === 2027 && st.mo === 6, on: { click: () => { st.mo++; if (st.mo > 12) { st.mo = 1; st.y++; } draw(); } } }, ic('chevronRight'))),
        h('div', { class: 'dgrid', role: 'group', 'aria-label': `${MONTHS[st.mo - 1]} ${st.y}` }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => h('span', { class: 'dw', 'aria-hidden': 'true' }, n)), cells),
        time ? h('div', { class: 'tpick' }, h('h3', null, 'Hour'), chip(hours, 'hh', 'Hour'), h('h3', null, 'Minutes'), chip(mins, 'mm', 'Minutes')) : null,
        h('p', { class: 'dsel', 'aria-live': 'polite' }, out ? `Chosen: ${dtShort(out)}` : time ? 'Choose a day, an hour and the minutes.' : 'Choose a day.'));
      const ok = $('.sheet .actions .btn', s.sheet); if (ok) { ok.disabled = !out; ok.classList.toggle('is-unavail', !out); }
    };
    s = openSheet({
      title, body, cls: 'dsheet',
      actions: [h('button', { type: 'button', class: 'btn', on: { click: () => { const o = sel(); if (o) s.close(o); } } }, time ? 'Set date and time' : 'Set date'),
        allowNone ? h('button', { type: 'button', class: 'btn secondary', on: { click: () => s.close('none') } }, 'No date') : null,
        h('button', { type: 'button', class: 'btn quiet', on: { click: () => s.close() } }, 'Cancel')],
      onClose: res,
    });
    draw();
  });
}

// ---------- Field builders ----------
const optsOf = (list) => list.map((x) => (typeof x === 'string' ? { value: x, label: x } : x));
const labelOf = (list, v) => { const o = optsOf(list).find((x) => x.value === v); return o ? o.label : v; };
function onChange(k) {
  if (S.item) S.ui.saved[S.item] = false;
  const m = /^(b\.c\d|d\.L4)\.status$/.exec(k);
  if (m) {
    const st = S.A[k]; const base = m[1];
    if (st !== 'Nurture' && st !== 'Disqualified') { delete S.A[`${base}.reason`]; delete S.A[`${base}.review`]; }
    else if (st === 'Disqualified') delete S.A[`${base}.review`];
    persist();
  }
}
function change(k, v) { setAns(k, v); onChange(k); render(); }
// A two button radio group, such as Keep or Leave out. A click saves the choice on the device and redraws.
function segGroup({ k, labelledby, opts, locked }) {
  const val = S.A[k];
  return arrowNav(h('div', { class: 'seg', role: 'radiogroup', 'aria-labelledby': labelledby }, opts.map(([v, t]) => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(val === v), disabled: locked, 'data-k': `${k}:${v}`, on: { click: () => change(k, v) },
  }, val === v ? ic('check') : null, t))));
}

function fieldBox({ label, locked, id, ctl }) {
  return h('div', { class: `field${locked ? ' ro' : ''}` }, h('div', { class: 'lbl', id: `${id}l` }, label, locked ? null : h('span', { class: 'req' }, 'Required')), ctl);
}
function pickField({ k, label, list, locked, ph = 'Choose', title }) {
  const id = uid('f'); const val = S.A[k];
  const btn = h('button', {
    type: 'button', class: 'picker-btn', 'aria-haspopup': 'dialog', 'aria-labelledby': `${id}l ${id}v`, 'data-k': k, disabled: locked,
    on: { click: async () => { const v = await pick({ title: title || label, options: optsOf(list), value: val }); if (v !== undefined) change(k, v); } },
  }, h('span', { id: `${id}v`, class: val ? '' : 'ph' }, val ? labelOf(list, val) : ph), ic(locked ? 'lock' : 'chevronDown'));
  return fieldBox({ label, locked, id, ctl: btn });
}
function dateField({ k, label, locked, time, allowNone, ph = 'Choose a date', title }) {
  const id = uid('f'); const val = S.A[k];
  const show = val === 'none' ? 'No date' : val ? (time ? dtShort(val) : dShort(val)) : ph;
  const btn = h('button', {
    type: 'button', class: 'picker-btn', 'aria-haspopup': 'dialog', 'aria-labelledby': `${id}l ${id}v`, 'data-k': k, disabled: locked,
    on: { click: async () => { const v = await dateSheet({ title: title || label, value: val === 'none' ? '' : val, time, allowNone }); if (v !== undefined) change(k, v); } },
  }, h('span', { id: `${id}v`, class: val ? '' : 'ph' }, show), ic(locked ? 'lock' : time ? 'clock' : 'calendar'));
  return fieldBox({ label, locked, id, ctl: btn });
}
function textField({ k, label, locked, inputmode }) {
  const id = uid('f');
  const input = h('input', {
    class: 'input', id, type: 'text', value: S.A[k] || '', 'data-k': k, readonly: locked, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', inputmode, maxlength: '120',
    on: { input: (e) => { setAns(k, e.target.value); if (S.item) S.ui.saved[S.item] = false; } },
  });
  return h('div', { class: `field${locked ? ' ro' : ''}` }, h('label', { for: id, class: 'lbl' }, label, locked ? null : h('span', { class: 'req' }, 'Required')), input);
}
function choices({ k, key, label, ctx, locked }) {
  const val = S.A[k]; const id = uid('f');
  const g = arrowNav(h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': `${id}l` }, D.OPTIONS[key || k].map((o) => h('button', {
    type: 'button', class: 'choice', role: 'radio', 'aria-checked': String(val === o.id), disabled: locked, 'data-k': `${k}:${o.id}`, on: { click: () => { change(k, o.id); } },
  }, h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, fill(o.text, ctx))))));
  return h('div', { class: `field${locked ? ' ro' : ''}` }, h('div', { class: 'lbl', id: `${id}l` }, label, !locked ? h('span', { class: 'req' }, 'Required') : null), g);
}
const optText = (key, id, ctx) => { const o = (D.OPTIONS[key] || []).find((x) => x.id === id); return o ? fill(o.text, ctx) : null; };

// ---------- Records derived from the learner's own answers ----------
const hasRow = (ck) => Object.keys(S.A).some((k) => k.startsWith(`b.${ck}.`) && !k.endsWith('.done') && S.A[k] !== '');
const rowVal = (ck, f) => S.A[`b.${ck}.${f}`];
const digits = (s) => String(s || '').replace(/\D/g, '');
function records() {
  const list = [];
  for (const ck of ROW_KEYS) if (hasRow(ck)) list.push({ ck, lead: CAP[ck].lead, seq: Number(rowVal(ck, 'seq')) || 0 });
  list.sort((a, b) => (a.seq || 99) - (b.seq || 99) || a.ck.localeCompare(b.ck));
  const maxSeq = Math.max(0, ...list.map((r) => r.seq)); let extra = 0; const seen = new Set();
  const rows = list.map((r, i) => {
    const o = { ck: r.ck, lead: r.lead, id: `LD${pad2(r.seq || maxSeq + 1 + i).padStart(3, '0')}`, f: {} };
    for (const f of ['source', 'name', 'phone', 'channel', 'location', 'enquiry', 'urgency', 'consent', 'need', 'authority', 'budget', 'priority', 'status', 'reason', 'review', 'action', 'due']) o.f[f] = rowVal(r.ck, f) || '';
    o.when = `${dShort('2027-01-11')}, ${CAP[r.ck].time}`;
    return o;
  });
  const bare = [];
  for (const L of Object.keys(D.LEADS)) {
    const first = rows.find((r) => r.lead === L);
    const st = S.A[`d.${L}.status`] || S.A[`c.${L}.status`]; const ac = S.A[`d.${L}.action`] || S.A[`c.${L}.action`]; const dt = S.A[`d.${L}.date`] || S.A[`d.${L}.when`] || S.A[`c.${L}.date`];
    if (first && !seen.has(L)) { seen.add(L); if (st) first.f.status = st; if (ac) first.f.action = ac; if (dt) { first.f.due = dt === 'none' ? '' : dt; first.dateOnly = true; } }
    if (!first && (st || ac || dt)) { extra++; bare.push({ ck: null, lead: L, id: `LD${String(maxSeq + rows.length + extra).padStart(3, '0')}`, bare: true, when: '', f: { name: D.LEADS[L].name, status: st || '', action: ac || '', due: dt === 'none' ? '' : dt || '', source: '', phone: '', channel: '', location: '', enquiry: '', urgency: '', consent: '' }, dateOnly: true }); }
  }
  return rows.concat(bare);
}
const nextText = (r) => (r.f.action ? `${r.f.action}${r.f.due ? `, ${r.dateOnly || !tOf(r.f.due) ? dShort(r.f.due) : dtShort(r.f.due)}` : ''}` : '');

// ---------- Item rules ----------
const STAGE_OF_ITEM = (id) => (id.startsWith('d3:') ? 'day3' : id.startsWith('d1:') ? 'day1' : 'capture');
const isLocked = (id) => stageIdx() > STAGE_IDS.indexOf(STAGE_OF_ITEM(id));
const isFuture = (id) => stageIdx() < STAGE_IDS.indexOf(STAGE_OF_ITEM(id));
function reqKeys(id) {
  const [kind, L] = id.split(':');
  if (kind === 'd1') {
    if (L === 'L3') return ['l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'sent'].map((x) => `c.L3.${x}`);
    if (L === 'L5' || L === 'L8') return ['reply', 'sent', 'action'].map((x) => `c.${L}.${x}`);
    return ['channel', 'p1', 'p2', 'p3', 'p4', 'p5', 'sent', 'status', 'action', 'date'].map((x) => `c.${L}.${x}`);
  }
  if (kind === 'd3') {
    const upd = (when) => ['status', 'action', when].map((x) => `d.${L}.${x}`);
    if (L === 'L1') return ['slot', 'confirm', 'sent'].map((x) => `d.L1.${x}`).concat(upd('when'));
    if (L === 'L2') return ['price', 'slot', 'confirm', 'sent'].map((x) => `d.L2.${x}`).concat(upd('when'));
    if (L === 'L7') return ['slot', 'london', 'confirm', 'sent'].map((x) => `d.L7.${x}`).concat(upd('when'));
    if (L === 'L6') return ['channel', 'p1', 'p2', 'p3', 'p4', 'p5', 'sent'].map((x) => `d.L6.${x}`).concat(upd('date'));
    const base = ['reply', 'consent', 'status', 'reason', 'action', 'date'].map((x) => `d.L4.${x}`);
    return optText('d.L4.reply', S.A['d.L4.reply']) === NO_REPLY ? base : base.concat('d.L4.sent');
  }
  return [];
}
function itemState(id) {
  if (isFuture(id)) return 'unavailable';
  if (id.startsWith('c') && !id.includes(':')) { if (has(`b.${id}.done`)) return 'done'; return hasRow(id) || S.ui.target[id] ? 'progress' : 'new'; }
  const ks = reqKeys(id); const n = ks.filter(has).length;
  return n === ks.length ? 'done' : n ? 'progress' : 'new';
}
function todo(stage) {
  if (stage === 'setup') return D.SETUP.filter((c) => !has(`a.${c.id}`)).length;
  if (stage === 'capture') return ROW_KEYS.filter((c) => itemState(c) !== 'done').length;
  if (stage === 'day1') return D.TASKS1.filter((t) => itemState(`d1:${t.id}`) !== 'done').length;
  return D.THREADS3.filter((t) => itemState(`d3:${t.id}`) !== 'done').length;
}
const TOTAL = { setup: D.SETUP.length, capture: ROW_KEYS.length, day1: D.TASKS1.length, day3: D.THREADS3.length };
const UNIT = { setup: 'decision', capture: 'capture', day1: 'task', day3: 'thread' };
function countText() { const t = todo(S.stage); const done = TOTAL[S.stage] - t; return `${done} of ${TOTAL[S.stage]} ${UNIT[S.stage]}s done`; }

// ---------- Whole screen views: log in, welcome, brief, done, taken over ----------
const screen = (cls, ...kids) => h('main', { class: `screen ${cls}`, id: 'main', tabindex: '-1' }, ...kids);

function field(label, input, id) { return h('div', { class: 'field' }, h('label', { for: id, class: 'lbl' }, label, h('span', { class: 'req' }, 'Required')), input); }

function loginScreen() {
  const f = S.form; const nid = uid('n'); const eid = uid('e');
  const name = h('input', { class: 'input', id: nid, type: 'text', value: f.name, autocomplete: 'name', autocapitalize: 'words', spellcheck: 'false', maxlength: '80', 'data-k': 'login.name', on: { input: (e) => { f.name = e.target.value; } } });
  const email = h('input', { class: 'input', id: eid, type: 'email', value: f.email, autocomplete: 'email', inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', maxlength: '254', 'data-k': 'login.email', on: { input: (e) => { f.email = e.target.value; } } });
  return screen('center',
    h('div', { class: 'login card e3 enter' },
      h('div', { class: 'logorow' }, svgEl(logo(64, null)), h('p', { class: 'small muted' }, 'Certificate in Customer Service and Virtual Assistance')),
      h('h1', { class: 'display', tabindex: '-1', 'data-h': '1' }, D.SETTINGS.title),
      h('p', null, 'Log in with your full name and email address. Use the same ones every time.'),
      h('form', { novalidate: '', on: { submit: (e) => { e.preventDefault(); doLogin(); } } },
        field('Full name', name, nid), field('Email address', email, eid),
        f.error ? h('div', { class: 'notice err', role: 'alert' }, ic('error'), h('div', null, f.error)) : null,
        h('button', { type: 'submit', class: 'btn block', 'aria-busy': f.busy ? 'true' : null, disabled: f.busy }, f.busy ? 'Logging in' : 'Log in'))),
    decor());
}
const decor = () => h('div', { class: 'decor', 'aria-hidden': 'true' }, svgEl(clay('notebook', 150, null)), svgEl(clay('phone', 130, null)));

function welcomeScreen() {
  const open = openAttempt();
  const dots = h('ul', { class: 'dots', 'aria-hidden': 'true' }, Array.from({ length: S.max }, (_, i) => h('li', { class: i < used() ? 'on' : '' })));
  const can = open || used() < S.max;
  return screen('welcome',
    h('div', { class: 'hero' },
      h('div', { class: 'heroart enter' }, svgEl(logo(200, null))),
      h('div', { class: 'card e3 enter' },
        h('h1', { class: 'display', tabindex: '-1', 'data-h': '1' }, 'Lead desk shift'),
        h('p', null, `Welcome, ${S.learner.name}. You will work one day shift at a lead desk.`),
        h('div', { class: 'attempts' }, dots, h('span', { class: 'chip' }, `Attempts used: ${used()} of ${S.max}`)),
        S.notice ? h('div', { class: `notice ${S.notice.kind}`, role: 'status' }, ic(S.notice.kind === 'ok' ? 'check' : 'info'), h('div', null, S.notice.text)) : null,
        S.form.error ? h('div', { class: 'notice err', role: 'alert' }, ic('error'), h('div', null, S.form.error)) : null,
        can
          ? h('button', { type: 'button', class: 'btn block', 'aria-busy': S.form.busy ? 'true' : null, disabled: S.form.busy, on: { click: open ? () => { S.view = 'shift'; S.notice = null; activity(); render(); window.scrollTo(0, 0); } : () => { S.view = 'brief'; render(); window.scrollTo(0, 0); } } }, open ? 'Resume shift' : 'Read the brief')
          : h('div', { class: 'notice warn' }, ic('lock'), h('div', null, 'All three attempts are used. Your assessor has your results.')),
        h('button', { type: 'button', class: 'btn quiet', on: { click: logoutLocal } }, 'Use a different name or email'))),
    decor());
}

function briefBody() {
  const B = D.BRIEF;
  return [
    h('p', null, B.paras[0]), h('p', null, B.lead),
    h('ol', { class: 'parts' }, B.parts.map(([n, t]) => h('li', null, h('strong', null, `${n}:`), ` ${t}`))),
    h('p', null, B.after),
  ];
}
function briefScreen() {
  const msg = S.form.error;
  return screen('brief',
    h('div', { class: 'card e3 enter briefcard' },
      h('div', { class: 'briefhead' }, svgEl(logo(96, null)), h('h1', { tabindex: '-1', 'data-h': '1' }, 'Briefing')),
      briefBody(),
      msg ? h('div', { class: 'notice err', role: 'alert' }, ic('error'), h('div', null, msg)) : null),
    h('div', { class: 'actionbar fixed' }, h('button', { type: 'button', class: 'btn secondary', on: { click: toWelcome } }, 'Back'), h('button', { type: 'button', class: 'btn', 'aria-busy': S.form.busy ? 'true' : null, disabled: S.form.busy, on: { click: doBegin } }, S.form.busy ? 'Starting shift' : 'Start shift')));
}

function doneScreen() {
  const k = S.end; const a = used();
  const head = k === 'logout' ? 'You are logged out' : k === 'assessor' || k === 'closed' ? 'This attempt has ended' : 'Shift submitted';
  const txt = k === 'logout' ? 'Your latest answers are submitted and this attempt has ended. Log in again to continue with another attempt.'
    : k === 'assessor' ? 'Your assessor ended this attempt. The answers you had saved are submitted.'
      : k === 'closed' ? 'This attempt has ended. The answers that were saved are submitted.'
        : 'This attempt has ended.';
  return screen('welcome done',
    h('div', { class: 'hero' },
      h('div', { class: 'heroart enter' }, svgEl(logo(200, null))),
      h('div', { class: 'card e3 enter' },
        h('div', { class: 'claypair', 'aria-hidden': 'true' }, svgEl(clay('handshake', 130, null)), svgEl(clay('stamp', 110, null))),
        h('h1', { class: 'display', tabindex: '-1', 'data-h': '1' }, head),
        h('p', null, txt),
        h('div', { class: 'attempts' }, h('span', { class: 'chip ok' }, ic('check'), 'Submitted'), h('span', { class: 'chip' }, `Attempts used: ${a} of ${S.max}`)),
        k === 'logout' ? h('button', { type: 'button', class: 'btn block', on: { click: logoutLocal } }, 'Log in again')
          : [a < S.max ? h('button', { type: 'button', class: 'btn block', on: { click: toWelcome } }, 'Back to the start') : null, h('button', { type: 'button', class: 'btn quiet', on: { click: logoutLocal } }, 'Log out')])),
    decor());
}
function takenScreen() {
  return screen('center',
    h('div', { class: 'login card e3 enter' }, svgEl(clay('phone', 110, null)), h('h1', { tabindex: '-1', 'data-h': '1' }, 'This shift is open on another device'),
      h('p', null, 'Someone logged in with your name and email on another device, so this one has stopped saving. Log in again here to take the shift back.'),
      h('button', { type: 'button', class: 'btn block', on: { click: logoutLocal } }, 'Log in again')));
}

// ---------- The shift: top bar, navigation, panes ----------
const TABS = [['inbox', 'Inbox', 'inbox'], ['tracker', 'Tracker', 'tracker'], ['reference', 'Reference', 'reference'], ['help', 'Brief and help', 'help']];
function gotoTab(t) { S.tab = t; render(); window.scrollTo(0, 0); }

function trail() {
  return h('ol', { class: 'trail', 'aria-label': 'Progress' }, D.STAGES.map((s, i) => {
    const st = i < stageIdx() ? 'done' : i === stageIdx() ? 'now' : 'next';
    return h('li', { class: `st ${st}`, 'aria-current': st === 'now' ? 'step' : null }, h('span', { class: 'mk' }, st === 'done' ? ic('check') : String(i + 1)), h('span', { class: 'tl' }, s.label), h('span', { class: 'sr-only' }, st === 'done' ? ', saved and locked' : st === 'now' ? ', current part' : ', not started'));
  }));
}
const hasSetter = () => S.item && /^d3:L[127]$/.test(S.item);
function clockChip() {
  const c = h('span', { class: 'chip clockchip' }, ic('clock'), D.CLOCKS[S.stage]);
  if (hasSetter()) c.append(h('span', { class: 'clock2' }, ' · London 07:30 GMT'));
  return c;
}
// The Reset, Log out and Submit buttons. The top bar and the strip under it show the same three.
function actionButtons(resetClass = '') {
  const b = S.busy;
  return [
    h('button', { type: 'button', class: `btn secondary${resetClass}`, disabled: S.reset || !!b, 'aria-disabled': S.reset ? 'true' : null, on: { click: askReset } }, 'Reset', S.reset ? h('span', { class: 'unav' }, 'Unavailable') : null),
    h('button', { type: 'button', class: 'btn secondary', disabled: !!b, on: { click: askLogout } }, 'Log out'),
    S.stage === 'day3' ? h('button', { type: 'button', class: 'btn', disabled: !!b, 'aria-busy': b === 'submit' ? 'true' : null, on: { click: askSubmit } }, b === 'submit' ? 'Submitting' : 'Submit and log out') : null,
  ];
}
async function askReset() {
  if (S.reset) return;
  if (await confirmBox({ title: 'Reset this attempt?', text: ['Reset uses your one reset for this attempt. It clears all your answers and restarts the shift at Setup.', 'The attempt stays used. You cannot reset this attempt again.'], ok: 'Reset', danger: true })) doReset();
}
async function askLogout() {
  if (await confirmBox({ title: 'Log out?', text: [`Your attempt will be used. Your latest answers are submitted and attempt ${S.n} ends.`, 'You cannot change this attempt afterwards.'], ok: 'Log out', danger: true })) endShift('logout');
}
async function askSubmit() {
  const t = todo('day3');
  if (await confirmBox({ title: 'Submit and log out?', text: [`This ends attempt ${S.n}. You cannot change your answers afterwards.`, t ? `${plural(t, 'thread')} ${t === 1 ? 'is' : 'are'} not done.` : 'Every thread is done.'], ok: 'Submit and log out' })) endShift('submit');
}
async function askContinue() {
  const t = todo(S.stage); const next = STAGE_LABEL[STAGE_IDS[stageIdx() + 1]];
  const ok = await confirmBox({
    title: `Continue to ${next}?`,
    text: [`${STAGE_LABEL[S.stage]} will be saved and locked. You cannot change it afterwards.`, t ? `${plural(t, UNIT[S.stage])} ${t === 1 ? 'is' : 'are'} not done.` : 'Everything in this part is done.'], ok: 'Continue',
  });
  if (ok) doContinue();
}

function topbar() {
  return h('header', { class: 'topbar' },
    h('div', { class: 'brand' }, svgEl(logo(32, null)), h('span', { class: 'brandname' }, 'Lead desk shift')),
    trail(), h('div', { class: 'tb-right' }, clockChip(), chipNode()),
    h('div', { class: 'topactions' }, actionButtons()));
}
function strip() { return h('div', { class: 'strip' }, actionButtons(' tabletonly')); }
function rail() {
  return h('nav', { class: 'rail', 'aria-label': 'Sections' }, TABS.map(([id, label, icn]) => h('button', { type: 'button', class: `key${S.tab === id ? ' on' : ''}`, 'aria-current': S.tab === id ? 'page' : null, 'data-k': `nav:${id}`, on: { click: () => gotoTab(id) } }, h('span', { class: 'tile' }, ic(icn)), h('span', { class: 'kl' }, label))));
}
function dock() {
  return h('nav', { class: 'dock', 'aria-label': 'Sections' },
    TABS.map(([id, label, icn]) => h('button', { type: 'button', class: `dk${S.tab === id ? ' on' : ''}`, 'aria-current': S.tab === id ? 'page' : null, 'data-k': `dock:${id}`, on: { click: () => gotoTab(id) } }, ic(icn), h('span', null, label))),
    h('button', { type: 'button', class: 'dk', disabled: S.reset || !!S.busy, on: { click: askReset } }, ic('reset'), h('span', null, S.reset ? 'Reset unavailable' : 'Reset')));
}

function shell() {
  const inbox = S.tab === 'inbox'; const setupNow = inbox && S.stage === 'setup' && S.item !== 'setup';
  const cls = ['shell', `tab-${S.tab}`, S.item && inbox ? 'has-item' : '', setupNow ? 'is-setup' : ''].filter(Boolean).join(' ');
  let main;
  if (S.tab === 'tracker') main = trackerView();
  else if (S.tab === 'reference') main = referenceView();
  else if (S.tab === 'help') main = helpView();
  else if (setupNow) main = h('div', { class: 'pane solo' }, setupView(false), barNode());
  else main = [listPane(), itemPane()];
  return h('div', { class: cls },
    topbar(), strip(), rail(),
    h('main', { class: 'main', id: 'main', tabindex: '-1' },
      S.notice ? h('div', { class: `notice ${S.notice.kind} shiftnotice`, role: S.notice.kind === 'err' ? 'alert' : 'status' }, ic(S.notice.kind === 'ok' ? 'check' : S.notice.kind === 'err' ? 'error' : 'warning'), h('div', null, S.notice.text), h('button', { type: 'button', class: 'btn quiet', on: { click: () => { S.notice = null; render(); } } }, 'Dismiss')) : null,
      h('div', { class: 'mainbody' }, main)),
    h('aside', { class: 'panel', 'aria-label': 'Source notes' }, inbox && S.item && S.item !== 'setup' ? notepad(S.item) : inbox && !setupNow ? emptyPad() : null),
    dock());
}

// ---------- Inbox list ----------
const STATE_CHIP = { done: ['ok', 'check', 'Done'], progress: ['info', 'clock', 'In progress'], new: ['', 'inbox', 'Not started'], unavailable: ['', 'lock', 'Unavailable'] };
function stateChip(st, locked) { const [c, i, t] = STATE_CHIP[st]; return h('span', { class: `chip ${c}` }, ic(locked && st === 'done' ? 'lock' : i), locked && st === 'done' ? 'Done and locked' : t); }
function capTitle(c) {
  const nm = c.lines.find(([k]) => k === 'Name' || k === 'Profile name');
  return nm ? nm[1] : 'Voicemail message';
}
const capMeta = (c) => `${c.time} · ${c.heading.split(',')[0]}`;
const firstCap = (L) => D.CAPTURES.find((c) => c.lead === L);
function listRow(id, lead, title, meta, expr = 'neutral') {
  const st = itemState(id); const un = st === 'unavailable'; const locked = isLocked(id);
  return h('li', null, h('button', {
    type: 'button', class: `li${S.item === id ? ' on' : ''}${un ? ' is-unavail' : ''}`, 'aria-current': S.item === id ? 'true' : null, disabled: un, 'data-k': `li:${id}`,
    on: { click: () => { S.item = id; render(); const it = $('.item'); if (it) it.scrollTop = 0; } },
  }, h('span', { class: 'av' }, svgEl(character(lead, expr, 72, { decorative: true }))), h('span', { class: 'lt' }, h('strong', null, title), h('span', { class: 'small muted' }, meta)), stateChip(st, locked)));
}
const STAGE_INTRO = {
  setup: 'Set every field for the tracker as Required, Optional or Not collected. The field rules are in the Reference tab.',
  capture: 'Open each capture. Search the tracker first, then add a record or update one.',
  day1: 'Send the first reply to each lead. Build every message from five parts, then update the lead.',
  day3: 'Read the replies. Book appointments from the slot lists, then update each lead.',
};
function stageBanner() {
  const last = S.stage === 'day3';
  return h('div', { class: 'card stagecard' },
    h('p', { class: 'small muted' }, `Part ${stageIdx() + 1} of 4`),
    h('h1', { tabindex: '-1', 'data-h': '1' }, STAGE_LABEL[S.stage]), h('p', null, STAGE_INTRO[S.stage]),
    h('p', { class: 'chip info', 'data-count': '1' }, countText()),
    last ? null
      : h('button', { type: 'button', class: 'btn', disabled: !!S.busy, 'aria-busy': S.busy === 'continue' ? 'true' : null, on: { click: askContinue } }, S.busy === 'continue' ? 'Saving' : 'Continue'));
}
function listPane() {
  const g = (title, rows) => h('section', { class: 'grp', 'aria-label': title }, h('h2', { class: 'gh' }, title), h('ul', { class: 'li-list' }, rows));
  return h('section', { class: 'list', 'data-scroll': 'list', 'aria-label': 'Inbox' },
    stageBanner(),
    stageIdx() > 0 ? g('Setup', [h('li', null, h('button', { type: 'button', class: `li${S.item === 'setup' ? ' on' : ''}`, 'data-k': 'li:setup', on: { click: () => { S.item = 'setup'; render(); } } }, h('span', { class: 'av tileav' }, h('span', { class: 'tile' }, ic('checklist'))), h('span', { class: 'lt' }, h('strong', null, 'Tracker fields'), h('span', { class: 'small muted' }, `${D.SETUP.length} decisions`)), h('span', { class: 'chip ok' }, ic('lock'), 'Done and locked')))]) : null,
    g('Captures', D.CAPTURES.map((c) => listRow(c.id, c.lead, capTitle(c), capMeta(c)))),
    g('Day 1 tasks', D.TASKS1.map((t) => listRow(`d1:${t.id}`, t.id, t.title, capMeta(firstCap(t.id))))),
    g('Day 3 threads', D.THREADS3.map((t) => listRow(`d3:${t.id}`, t.id, t.title, `${t.channel}${t.time ? ` · ${t.time}` : ''}`, t.expression))));
}
const emptyPad = () => h('div', { class: 'notepad empty' }, h('div', { class: 'pinwrap', 'aria-hidden': 'true' }, svgEl(pin(30))), h('h3', null, 'Source notes'), h('p', { class: 'muted' }, 'Source text appears here.'));

function itemPane() {
  const id = S.item;
  const inner = id === 'setup' ? setupView(true) : id ? itemView(id) : h('div', { class: 'card empty' }, svgEl(clay('notebook', 120, null)), h('h2', null, 'Nothing open'), h('p', { class: 'muted' }, 'Choose a capture, task or thread from the inbox to start.'));
  return h('section', { class: `item${id ? ' open' : ''}`, 'data-scroll': 'item', 'aria-label': 'Open item' },
    id ? h('div', { class: 'backrow' }, h('button', { type: 'button', class: 'btn quiet back', 'data-k': 'back', on: { click: () => { S.item = null; render(); } } }, ic('chevronLeft'), 'Back to the inbox'), chipNode()) : null,
    id && id !== 'setup' ? notepadInline(id) : null, inner, id ? h('div', { class: 'barslot' }, barNode()) : null);
}

// ---------- Source notes (the notepad: lined paper, torn top edge, a pin) ----------
function srcBlock(c) {
  const dl = (rows) => (rows.length ? h('dl', null, rows.flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)])) : null);
  return h('div', { class: 'src' }, h('p', { class: 'srch' }, `${c.time} · ${c.heading}`), dl(c.lines), c.message ? h('p', { class: 'quote' }, c.message) : null, dl(c.after));
}
function slotsBlock() {
  const r = D.REFERENCE.find((x) => x.id === 'slots');
  return h('div', { class: 'src' }, h('p', { class: 'srch' }, 'Booking slots'), r.blocks.map((b) => h('p', null, b.text)));
}
function padNodes(id) {
  if (/^c\d$/.test(id)) return { title: `Capture, ${CAP[id].time}`, nodes: [srcBlock(CAP[id])] };
  const [kind, L] = id.split(':');
  if (kind === 'd1') return { title: `Source for ${D.LEADS[L].name}`, nodes: D.CAPTURES.filter((c) => c.lead === L).map(srcBlock) };
  const T = T3[L];
  return { title: `Thread with ${D.LEADS[L].name}`, nodes: [h('div', { class: 'src' }, h('p', { class: 'srch' }, `${T.channel}${T.time ? `, ${T.time}` : ''}`), T.text ? h('p', { class: 'quote' }, T.text) : h('p', { class: 'quote' }, T.note || ''), T.chip ? h('p', { class: 'small' }, T.chip) : null), /^L[127]$/.test(L) ? slotsBlock() : null] };
}
function notepad(id) {
  const { title, nodes } = padNodes(id);
  return h('div', { class: 'notepad' }, h('div', { class: 'pinwrap', 'aria-hidden': 'true' }, svgEl(pin(30))), h('h3', null, title), nodes);
}
const notepadInline = (id) => h('div', { class: 'padinline' }, notepad(id));

// ---------- Setup ----------
function setupView(locked) {
  const lk = locked || stageIdx() > 0;
  return h('div', { class: 'setup' },
    h('div', { class: 'card stagecard' },
      h('p', { class: 'small muted' }, 'Part 1 of 4'), h('h1', { tabindex: '-1', 'data-h': '1' }, 'Setup'),
      lk ? h('p', { class: 'chip ok' }, ic('lock'), 'Saved and locked')
        : h('p', null, STAGE_INTRO.setup)),
    h('ul', { class: 'cands' }, D.SETUP.map((c) => {
      const id = uid('c');
      return h('li', { class: 'card cand' }, h('div', { class: 'ct' }, h('h2', { id, class: 'h3' }, c.label)),
        segGroup({ k: `a.${c.id}`, labelledby: id, opts: [['required', 'Required'], ['optional', 'Optional'], ['none', 'Not collected']], locked: lk }));
    })),
    locked ? null : h('div', { class: 'spacer' }));
}

// ---------- The main action bar (fixed at the bottom on a phone) ----------
function sendIt(k, text) { setAns(k, '1'); S.ui.saved[S.item] = false; toast(text); render(); }
function stepAction(id) {
  if (isLocked(id)) return { label: 'Saved and locked', done: true };
  const [kind, L] = id.split(':');
  if (!kind || /^c\d$/.test(id)) {
    const tgt = captureTarget(id); const saved = S.ui.saved[id] ?? has(`b.${id}.done`);
    if (!tgt) return { label: 'Save lead', disabled: true };
    return saved ? { label: 'Lead saved', done: true } : { label: 'Save lead', run: () => saveLead(id) };
  }
  const all = (ks) => ks.every(has);
  const P = (pre) => ['p1', 'p2', 'p3', 'p4', 'p5'].map((x) => pre + x);
  const sentOf = (k, label, ready, run) => (has(k) ? { label: label.done, done: true } : { label: label.go, disabled: !ready, run: run || (() => sendIt(k, label.done)) });
  if (kind === 'd1') {
    if (L === 'L3') return sentOf('c.L3.sent', { go: 'Send note', done: 'Note sent' }, all(['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].map((x) => `c.L3.${x}`)));
    if (L === 'L5' || L === 'L8') return sentOf(`c.${L}.sent`, L === 'L5' ? { go: 'Log call', done: 'Call logged' } : { go: 'Send message', done: 'Message sent' }, has(`c.${L}.reply`));
    const call = S.A[`c.${L}.channel`] === 'Phone call';
    return sentOf(`c.${L}.sent`, call ? { go: 'Log call', done: 'Call logged' } : { go: 'Send message', done: 'Message sent' }, has(`c.${L}.channel`) && all(P(`c.${L}.`)));
  }
  if (L === 'L6') { const call = S.A['d.L6.channel'] === 'Phone call'; return sentOf('d.L6.sent', call ? { go: 'Log call', done: 'Call logged' } : { go: 'Send message', done: 'Message sent' }, has('d.L6.channel') && all(P('d.L6.'))); }
  if (L === 'L4') {
    const r = S.A['d.L4.reply'];
    if (r && optText('d.L4.reply', r) === NO_REPLY) return { label: 'No message to send', done: true };
    return sentOf('d.L4.sent', { go: 'Send message', done: 'Message sent' }, !!r);
  }
  const booked = S.A[`d.${L}.slot`]; const pend = S.ui.pend[L];
  if (has(`d.${L}.sent`)) return { label: 'Message sent', done: true };
  if (!booked || (pend && pend !== booked)) return { label: 'Book appointment', disabled: !pend, run: () => bookSlot(L) };
  const ready = has(`d.${L}.confirm`) && (L !== 'L2' || has('d.L2.price')) && (L !== 'L7' || has('d.L7.london'));
  return { label: 'Send message', disabled: !ready, run: () => sendIt(`d.${L}.sent`, 'Message sent') };
}
function barNode() {
  const id = S.item; const kids = [];
  if (S.tab === 'inbox' && S.stage === 'setup' && id !== 'setup') {
    kids.push(h('span', { class: 'small muted barcount', 'data-count': '1' }, countText()), h('button', { type: 'button', class: 'btn', disabled: !!S.busy, 'aria-busy': S.busy === 'continue' ? 'true' : null, on: { click: askContinue } }, S.busy === 'continue' ? 'Saving' : 'Continue'));
  } else if (id && id !== 'setup') {
    const a = stepAction(id);
    kids.push(
      h('button', { type: 'button', class: 'btn secondary backbtn', on: { click: () => { S.item = null; render(); } } }, 'Back to the inbox'),
      h('button', { type: 'button', class: `btn${a.done ? ' is-done' : ''}`, disabled: a.disabled || a.done, 'aria-disabled': a.disabled || a.done ? 'true' : null, 'data-k': 'main-action', on: { click: a.run } }, a.done ? ic('check') : null, a.label, a.disabled ? h('span', { class: 'unav' }, 'Unavailable') : null));
  }
  return h('div', { class: 'actionbar', 'data-bar': '1' }, kids);
}

// ---------- Item views ----------
function itemHeader(L, expr, title, chips) {
  return h('div', { class: 'ihead' }, TWO_PANE.matches ? null : h('h1', { class: 'sr-only' }, STAGE_LABEL[S.stage]), h('div', { class: 'fig' }, svgEl(character(L, expr, 160, { label: `${D.LEADS[L].name}, ${expr} expression` }))),
    h('div', { class: 'it' }, h('h2', { tabindex: '-1', 'data-h': '1' }, title), h('div', { class: 'chips' }, chips)));
}
const lockedChip = (id) => (isLocked(id) ? h('span', { class: 'chip ok' }, ic('lock'), 'Saved and locked') : null);
function itemView(id) {
  if (/^c\d$/.test(id)) return captureItem(id);
  const [kind, L] = id.split(':');
  if (kind === 'd1') return L === 'L3' ? referralItem() : L === 'L5' || L === 'L8' ? declineItem(L) : firstReplyItem(L);
  return L === 'L4' ? stopItem() : L === 'L6' ? secondItem() : surveyItem(L);
}
function sec(title, hint, ...kids) { return h('section', { class: 'sec' }, h('h3', null, title), hint ? h('p', { class: 'small muted' }, hint) : null, ...kids); }

// ----- Capture (the lead card) -----
function captureTarget(id) {
  if (S.ui.target[id]) return S.ui.target[id];
  if (hasRow(id)) return id;
  if (id === 'c8' && has('b.c8.done') && hasRow('c2')) return 'c2';
  return null;
}
function nextSeq() { return Math.max(0, ...ROW_KEYS.map((c) => Number(rowVal(c, 'seq')) || 0)) + 1; }
function addRecord(id) { setAns(`b.${id}.seq`, nextSeq()); S.ui.target[id] = id; S.ui.saved[id] = false; render(); }
function matchRows(q) {
  const t = String(q).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean); const qd = digits(q);
  return records().filter((r) => {
    if (r.bare) return false;
    const nm = (r.f.name || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const pd = digits(r.f.phone);
    const byName = t.length && t.every((w) => nm.includes(w));
    const byPhone = qd.length >= 4 && pd && (pd.endsWith(qd.slice(-10)) || pd.includes(qd) || qd.endsWith(pd.slice(-9)));
    return byName || byPhone;
  });
}
function searchPanel(id) {
  const q = S.ui.search[id] || ''; const rid_ = uid('s');
  const out = h('div', { class: 'results', 'aria-live': 'polite' });
  const draw = () => {
    const query = S.ui.search[id] || ''; const all = records().filter((r) => !r.bare);
    if (!query.trim()) { out.replaceChildren(h('p', { class: 'small muted' }, all.length ? `Your tracker has ${plural(all.length, 'record')}.` : 'Your tracker is empty. Press Add a record to create the first one.')); return; }
    const found = matchRows(query);
    out.replaceChildren(found.length ? h('ul', { class: 'found' }, found.map((r) => h('li', { class: 'card flat-in' }, h('div', null, h('strong', null, r.f.name || 'No name yet'), h('p', { class: 'small muted' }, `${r.id} · ${r.f.phone || 'No phone yet'} · ${r.f.status || 'No status yet'}`)),
      r.ck !== id ? h('button', { type: 'button', class: 'btn secondary', on: { click: () => { S.ui.target[id] = r.ck; S.ui.saved[id] = false; render(); } } }, 'Update this record') : null)))
      : h('p', { class: 'small' }, `No record matches “${query.trim()}”. Press Add a record to create one.`));
  };
  const input = h('input', { class: 'input', id: rid_, type: 'search', value: q, autocomplete: 'off', spellcheck: 'false', maxlength: '60', placeholder: 'Name or phone number', 'data-k': `search:${id}`, on: { input: (e) => { S.ui.search[id] = e.target.value; draw(); } } });
  draw();
  return sec('Search the tracker first', null,
    h('div', { class: 'field' }, h('label', { for: rid_, class: 'lbl' }, 'Search'), input), out,
    h('button', { type: 'button', class: 'btn', on: { click: () => addRecord(id) } }, ic('plus'), 'Add a record'));
}
function missingFields(ck) {
  const need = [['source', 'Source'], ['name', 'Name'], ['phone', 'Phone'], ['channel', 'Preferred channel'], ['location', 'Location'], ['enquiry', 'Enquiry'], ['urgency', 'Urgency'], ['consent', 'Consent'], ['need', 'Need'], ['authority', 'Authority'], ['budget', 'Budget'], ['priority', 'Priority'], ['status', 'Status'], ['action', 'Next action'], ['due', 'Date and time']];
  const st = rowVal(ck, 'status'); if (st === 'Nurture' || st === 'Disqualified') need.push(['reason', 'Reason']); if (st === 'Nurture') need.push(['review', 'Review date']);
  return need.filter(([f]) => !rowVal(ck, f)).map(([, l]) => l);
}
function saveLead(id) {
  const ck = captureTarget(id); if (!ck) return;
  S.ui.missing = S.ui.missing || {}; S.ui.missing[id] = missingFields(ck);
  setAns(`b.${id}.done`, '1'); S.ui.saved[id] = true; toast('Lead saved'); say('Lead saved'); render();
}
async function discardRecord(id) {
  if (!(await confirmBox({ title: 'Discard this record?', text: 'This removes the record you started for this capture. You can add it again.', ok: 'Discard record', danger: true, keep: 'Keep the record' }))) return;
  for (const k of Object.keys(S.A)) if (k.startsWith(`b.${id}.`)) delete S.A[k];
  delete S.ui.target[id]; S.ui.saved[id] = false; persist(); refreshChrome(); render();
}
function checkSheet(ck) {
  const spec = [['need', 'Need', D.LISTS.need, 'b.' + ck + '.need'], ['authority', 'Authority', D.LISTS.authority, 'b.' + ck + '.authority'], ['budget', 'Budget', D.LISTS.budget, 'b.' + ck + '.budget']];
  const body = h('div', { class: 'checks' }); let s;
  const draw = () => body.replaceChildren(...spec.map(([, t, list, k], i) => {
    const gid = uid('g');
    return h('section', { class: 'sec' }, h('h3', { id: gid }, `${i + 1}. ${t}`), arrowNav(h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': gid }, list.map((v) => h('button', { type: 'button', class: 'choice', role: 'radio', 'aria-checked': String(S.A[k] === v), on: { click: () => { change0(k, v); draw(); } } }, h('span', { class: 'dot', 'aria-hidden': 'true' }), v)))));
  }));
  const change0 = (k, v) => { setAns(k, v); if (S.item) S.ui.saved[S.item] = false; };
  draw();
  s = openSheet({ title: 'Qualification', body, actions: [h('button', { type: 'button', class: 'btn', on: { click: () => s.close(true) } }, 'Save check')], onClose: (v) => { if (v) toast('Check saved'); render(); } });
}
function captureItem(id) {
  const cap = CAP[id]; const L = cap.lead; const locked = isLocked(id);
  const ck = locked ? (hasRow(id) ? id : id === 'c8' && has('b.c8.done') ? 'c2' : null) : captureTarget(id);
  const saved = S.ui.saved[id] ?? has(`b.${id}.done`);
  const rec = ck ? records().find((r) => r.ck === ck) : null;
  const k = (f) => `b.${ck}.${f}`;
  const miss = (S.ui.missing && S.ui.missing[id]) || [];
  const card = h('article', { class: `card itemcard${saved && !locked ? ' stamped' : ''}`, 'aria-label': `Lead card, capture ${id}` });
  add(card, [
    itemHeader(L, 'neutral', capTitle(cap), [h('span', { class: 'chip' }, ic('clock'), cap.time), h('span', { class: 'chip' }, cap.heading.split(',')[0]), lockedChip(id), saved && !locked ? h('span', { class: 'stamp' }, ic('check'), 'Lead saved') : null]),
    locked && !ck ? h('div', { class: 'notice' }, ic('info'), h('div', null, 'No record was started for this capture.')) : null,
    !ck && !locked ? searchPanel(id) : null,
  ]);
  if (!ck) return card;
  add(card, [
    h('div', { class: 'notice ok recbar' }, ic('lead'), h('div', null, ck === id ? `Record ${rec ? rec.id : ''}. Lead ID, Date and time and Owner (Tola) are filled for you.` : `Updating record ${rec ? rec.id : ''}, ${rowVal(ck, 'name') || 'no name yet'}.`,
      !locked ? (ck === id ? h('button', { type: 'button', class: 'btn quiet', on: { click: () => discardRecord(id) } }, 'Discard this record') : h('button', { type: 'button', class: 'btn quiet', on: { click: () => { delete S.ui.target[id]; S.ui.saved[id] = false; render(); } } }, 'Choose a different record')) : null)),
    sec('Record', null,
      pickField({ k: k('source'), label: 'Source', list: D.LISTS.source, locked }),
      textField({ k: k('name'), label: 'Name', locked }),
      phoneField(k('phone'), locked),
      pickField({ k: k('channel'), label: 'Preferred channel', list: D.LISTS.channel, locked }),
      pickField({ k: k('location'), label: 'Location', list: D.LISTS.location, locked }),
      pickField({ k: k('enquiry'), label: 'Enquiry', list: D.LISTS.enquiry, locked }),
      pickField({ k: k('urgency'), label: 'Urgency', list: D.LISTS.urgency, locked }),
      pickField({ k: k('consent'), label: 'Consent', list: D.LISTS.consent, locked })),
    sec('Check', null,
      h('div', { class: 'checksum' }, ['need', 'authority', 'budget'].map((f) => h('span', { class: `chip${rowVal(ck, f) ? ' info' : ''}` }, `${f[0].toUpperCase()}${f.slice(1)}: ${rowVal(ck, f) || 'Not set'}`))),
      locked ? null : h('button', { type: 'button', class: 'btn secondary', 'data-k': 'open-check', on: { click: () => checkSheet(ck) } }, ic('checklist'), 'Qualification check')),
    sec('Decision', null,
      pickField({ k: k('priority'), label: 'Priority', list: D.LISTS.priority, locked }),
      pickField({ k: k('status'), label: 'Status', list: STATUS_LIST, locked }),
      ['Nurture', 'Disqualified'].includes(rowVal(ck, 'status')) ? pickField({ k: k('reason'), label: 'Reason', list: D.LISTS.reason, locked }) : null,
      rowVal(ck, 'status') === 'Nurture' ? dateField({ k: k('review'), label: 'Review date', locked, title: 'Review date' }) : null),
    sec('Next action', null,
      pickField({ k: k('action'), label: 'Next action', list: D.LISTS.action, locked }),
      dateField({ k: k('due'), label: 'Date and time', time: true, locked, ph: 'Choose a date and time', title: 'Due date and time' })),
    miss.length && saved ? h('div', { class: 'notice warn', role: 'status' }, ic('warning'), h('div', null, `Lead saved with ${plural(miss.length, 'field')} still empty: ${miss.join(', ')}.`)) : null,
  ]);
  return card;
}
function phoneField(k, locked) {
  const val = S.A[k]; const unclear = val === 'Unclear';
  const f = textField({ k, label: 'Phone', locked: locked || unclear, inputmode: 'tel' });
  if (!locked) f.append(unclear
    ? h('div', { class: 'row' }, h('span', { class: 'chip warn' }, ic('flag'), 'Marked as unclear'), h('button', { type: 'button', class: 'btn quiet', on: { click: () => change(k, '') } }, 'Enter a number instead'))
    : h('button', { type: 'button', class: 'btn secondary small', on: { click: () => change(k, 'Unclear') } }, ic('flag'), 'Mark as unclear'));
  return f;
}

// ----- Day 1 and Day 3: exchange, five part builder, update lead -----
const STATUS_LIST = D.LISTS.status.map((v) => ({ value: v, label: v, note: /^Closed/.test(v) ? 'Set by the sales team when a deal ends.' : '' }));
const bubble = (kind, text, meta) => h('div', { class: `bubble ${kind}` }, h('p', null, text), meta ? h('span', { class: 'small meta' }, meta) : null);
function mailCard(dir, who, subject, lines) {
  return h('div', { class: `mail ${dir}` }, h('dl', null, h('dt', null, dir === 'in' ? 'From' : 'To'), h('dd', null, who), h('dt', null, 'Subject'), h('dd', null, subject)), lines.map((t) => h('p', null, t)));
}
const windowChip = (t) => (t ? h('span', { class: 'chip info' }, ic('chat'), t) : null);
// The text of each of the five chosen parts, or null for a part not chosen yet.
const partTexts = (pre) => [1, 2, 3, 4, 5].map((i) => (S.A[`${pre}p${i}`] ? optText(`${pre}p${i}`, S.A[`${pre}p${i}`]) : null));
function mondayMsg(L) {
  const pre = `c.${L}.`; if (!has(`${pre}sent`)) return null;
  const parts = partTexts(pre); if (parts.some((p) => !p)) return null;
  return { text: parts.join(' '), channel: S.A[`${pre}channel`] };
}
function outPreview(texts, channel, who, sent, subject = 'Your enquiry to Eko Sunline Solar') {
  const t = texts.filter(Boolean);
  const stamp = sent ? h('span', { class: 'stamp' }, ic('check'), channel === 'Phone call' ? 'Call logged' : 'Message sent') : null;
  if (!t.length) return h('div', { class: 'preview' }, bubble('out ghost', 'Your message appears here as you choose.'));
  if (channel === 'Email') return h('div', { class: 'preview' }, mailCard('out', who, subject, t), stamp);
  if (channel === 'Phone call') return h('div', { class: 'preview' }, h('div', { class: 'script' }, h('p', { class: 'srch' }, `Call script for ${who}`), t.map((x) => h('p', null, x))), stamp);
  return h('div', { class: 'preview' }, bubble('out', t.join(' '), sent ? 'Sent' : 'Preview'), stamp);
}
function builder(pre, locked) {
  return h('ol', { class: 'pbuild' }, D.PARTS.map((name, i) => {
    const k = `${pre}p${i + 1}`; const val = S.A[k]; const text = val ? optText(k, val) : null;
    return h('li', null, h('button', {
      type: 'button', class: 'partrow', disabled: locked, 'data-k': k, 'aria-haspopup': 'dialog',
      on: { click: async () => { const v = await pick({ title: `${i + 1}. ${name}`, options: D.OPTIONS[k].map((o) => ({ value: o.id, label: o.text })), value: val }); if (v !== undefined) change(k, v); } },
    }, h('span', { class: 'pn' }, `${i + 1}. ${name}`), h('span', { class: text ? 'pt' : 'pt ph' }, text || 'Choose'), ic(locked ? 'lock' : 'chevronRight')));
  }));
}
function updateLead({ pre, locked, dateKey = 'date', time, noStatus, noDate }) {
  return sec('Update lead', null,
    noStatus ? null : pickField({ k: `${pre}status`, label: 'Status', list: STATUS_LIST, locked }),
    pickField({ k: `${pre}action`, label: 'Next action', list: D.LISTS.action, locked }),
    noDate ? null : dateField({ k: `${pre}${dateKey}`, label: time ? 'Appointment date and time' : 'Next date', time, allowNone: true, locked, ph: time ? 'Choose a date and time' : 'Choose a date', title: time ? 'Appointment date and time' : 'Next date' }));
}
function itemCard(id, L, expr, title, chips, ...kids) {
  const sent = S.ui.saved[id];
  return h('article', { class: `card itemcard${sent ? ' stamped' : ''}`, 'aria-label': title }, itemHeader(L, expr, title, [...chips, lockedChip(id)]), ...kids);
}

function firstReplyItem(L) {
  const id = `d1:${L}`; const T = T1[L]; const pre = `c.${L}.`; const locked = isLocked(id); const sent = has(`${pre}sent`); const lk = locked || sent;
  const ch = S.A[`${pre}channel`];
  const texts = partTexts(pre);
  return itemCard(id, L, 'neutral', T.title, [windowChip(T.chip)],
    sec('Channel', null, pickField({ k: `${pre}channel`, label: 'Channel', list: D.LISTS.dayChannel, locked: lk })),
    sec('Message', 'Tap a part to choose from three options.', builder(pre, lk), outPreview(texts, ch, D.LEADS[L].name, sent)),
    updateLead({ pre, locked }));
}
function referralItem() {
  const id = 'd1:L3'; const T = T1.L3; const locked = isLocked(id); const sent = has('c.L3.sent'); const lk = locked || sent;
  const inc = D.L3_LINES.filter((l) => S.A[`c.L3.${l.id}`] === 'include');
  return itemCard(id, 'L3', 'neutral', T.title, [],
    sec('Referral note to the events team', 'The events team will check the sign up sheet. Mark each line Include or Leave out.',
      h('ul', { class: 'lines' }, D.L3_LINES.map((l) => { const gid = uid('g');
        return h('li', { class: 'card flat-in' }, h('p', { id: gid }, l.text), segGroup({ k: `c.L3.${l.id}`, labelledby: gid, opts: [['include', 'Include'], ['leave', 'Leave out']], locked: lk }));
      }))),
    sec('Note preview', null, inc.length ? h('div', { class: 'preview' }, mailCard('out', 'Events team', `Referral: ${D.LEADS.L3.name}`, inc.map((l) => l.text)), sent ? h('span', { class: 'stamp' }, ic('check'), 'Note sent') : null) : h('div', { class: 'preview' }, bubble('out ghost', 'Lines you include appear here.'))));
}
function declineItem(L) {
  const id = `d1:${L}`; const T = T1[L]; const pre = `c.${L}.`; const locked = isLocked(id); const sent = has(`${pre}sent`); const lk = locked || sent;
  const r = S.A[`${pre}reply`]; const call = L === 'L5'; const label = call ? 'Call script' : 'Email reply';
  return itemCard(id, L, 'neutral', T.title, [],
    sec(label, null, choices({ k: `${pre}reply`, label, locked: lk }), r ? outPreview([optText(`${pre}reply`, r)], call ? 'Phone call' : 'Email', D.LEADS[L].name, sent) : null),
    updateLead({ pre, locked, noStatus: true, noDate: true }));
}

// ----- Appointment setter -----
function slotCtx(L) {
  const s = S.A[`d.${L}.slot`]; const o = {};
  if (s) { o.slot = `${dLong(s)} at ${tOf(s)}`; o.day = dDay(s); o['day and date'] = dLong(s); o['WAT time'] = tOf(s); }
  if (L === 'L7' && S.A['d.L7.london']) o['London time'] = S.A['d.L7.london'];
  return o;
}
function bookSlot(L) {
  const p = S.ui.pend[L]; if (!p) return;
  setAns(`d.${L}.slot`, p); S.ui.saved[S.item] = false; toast('Appointment booked'); render();
}
function setter(L, kind) {
  const locked = isLocked(`d3:${L}`) || has(`d.${L}.sent`); const booked = S.A[`d.${L}.slot`]; const pend = S.ui.pend[L] ?? booked ?? '';
  const spec = D.SLOTS[kind]; const mins = spec.minutes;
  const day = S.ui.day[L] || (pend ? pend.slice(0, 10) : D.SLOTS.days[0].date);
  const times = spec.times; const bookedOther = new Set(spec.booked || []);
  const slotRows = [];
  times.forEach((t) => {
    const iso = `${day}T${t}`; const taken = bookedOther.has(iso);
    if (kind === 'call' && t === '14:00') slotRows.push(h('li', { class: 'closedrow', 'aria-hidden': 'true' }, '13:00 to 14:00, closed'));
    slotRows.push(h('li', null, h('button', {
      type: 'button', class: 'choice slot', role: 'radio', 'aria-checked': String(pend === iso), disabled: taken || locked, 'data-k': `slot:${L}:${iso}`,
      on: { click: () => { S.ui.pend[L] = iso; render(); } },
    }, h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, `${t} to ${addMin(t, mins)} WAT`, taken ? h('span', { class: 'help' }, 'Booked for another customer') : null))));
  });
  const dayBtns = D.SLOTS.days.map((d) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(day === d.date), 'data-k': `day:${L}:${d.date}`, on: { click: () => { S.ui.day[L] = d.date; render(); } } }, d.short));
  const grid = []; const firstDow = (new Date(Date.UTC(2027, 0, 1)).getUTCDay() + 6) % 7;
  for (let i = 0; i < firstDow; i++) grid.push(h('span', { class: 'dc blank', 'aria-hidden': 'true' }));
  for (let d = 1; d <= 31; d++) { const iso = isoDate(2027, 1, d); const ok = D.SLOTS.days.some((x) => x.date === iso); grid.push(h('button', { type: 'button', class: `dc${ok ? '' : ' is-unavail'}`, disabled: !ok, 'aria-pressed': String(day === iso), 'aria-label': `${dLong(iso)}${ok ? '' : ', no slots'}`, tabindex: ok ? null : '-1', 'data-k': `grid:${L}:${iso}`, on: { click: () => { S.ui.day[L] = iso; render(); } } }, String(d))); }
  const isBooked = booked && pend === booked;
  return h('div', { class: 'setter' },
    booked ? h('p', { class: 'stamp' }, ic('check'), `Appointment booked: ${dtShort(booked)} to ${addMin(tOf(booked), mins)} WAT`) : h('p', { class: 'small muted' }, 'Times are Lagos time (WAT).'),
    h('div', { class: 'setgrid' },
      h('div', { class: 'monthcol' }, h('p', { class: 'dhead2' }, 'January 2027'), h('div', { class: 'dgrid', role: 'group', 'aria-label': 'January 2027' }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((n) => h('span', { class: 'dw', 'aria-hidden': 'true' }, n)), grid)),
      h('div', { class: 'slotcol' }, arrowNav(h('div', { class: 'seg wide daystrip', role: 'radiogroup', 'aria-label': 'Day' }, dayBtns)), h('p', { class: 'small muted' }, `${dLong(day)} 2027 · ${plural(mins, 'minute')} each`), arrowNav(h('ul', { class: 'slots', role: 'radiogroup', 'aria-label': `${kind === 'call' ? 'Call' : 'Site survey'} slots on ${dLong(day)}` }, slotRows)))),
    h('button', { type: 'button', class: `btn block${isBooked || locked ? ' is-done' : ''}`, disabled: locked || !S.ui.pend[L] || isBooked, 'aria-disabled': locked || !S.ui.pend[L] || isBooked ? 'true' : null, on: { click: () => bookSlot(L) } }, isBooked ? ic('check') : null, isBooked ? 'Appointment booked' : 'Book appointment', !isBooked && !S.ui.pend[L] && !locked ? h('span', { class: 'unav' }, 'Unavailable') : null));
}
function surveyItem(L) {
  const id = `d3:${L}`; const T = T3[L]; const locked = isLocked(id); const sent = has(`d.${L}.sent`); const lk = locked || sent;
  const kind = L === 'L7' ? 'call' : 'survey'; const booked = S.A[`d.${L}.slot`]; const ctx = slotCtx(L); const mon = mondayMsg(L);
  const conf = S.A[`d.${L}.confirm`] ? optText(`d.${L}.confirm`, S.A[`d.${L}.confirm`], ctx) : null; const price = L === 'L2' && S.A['d.L2.price'] ? optText('d.L2.price', S.A['d.L2.price']) : null;
  const ch = T.channel === 'Email' ? 'Email' : 'WhatsApp message';
  return itemCard(id, L, T.expression, T.title, [windowChip(T.chip), h('span', { class: 'chip' }, ic('clock'), `${T.channel}, ${T.time}`)],
    sec('Conversation', null,
      mon ? bubble('out', mon.text, `Your message on Monday${mon.channel ? `, ${mon.channel}` : ''}`) : null,
      T.channel === 'Email' ? mailCard('in', D.LEADS[L].name, 'Re: your enquiry', [T.text]) : bubble('in', T.text, `${T.time} · ${T.channel}`)),
    L === 'L2' ? sec('Price reply', null, choices({ k: 'd.L2.price', label: 'Reply to the price question', locked: lk })) : null,
    sec('Appointment setter', kind === 'call' ? 'Book a 30 minute call.' : 'Book a site survey.', setter(L, kind)),
    L === 'L7' ? sec('London time', null, pickField({ k: 'd.L7.london', label: 'London time', list: D.SLOTS.london.map((t) => ({ value: t, label: `${t} London time` })), locked: lk, title: 'London time', ph: 'Choose the London time' })) : null,
    sec('Confirmation message', null,
      booked ? choices({ k: `d.${L}.confirm`, label: 'Confirmation message', ctx, locked: lk }) : h('div', { class: 'notice' }, ic('lock'), h('div', null, 'Unavailable until you book an appointment.')),
      conf ? outPreview([price, conf], ch, D.LEADS[L].name, sent, 'Your site survey') : null),
    updateLead({ pre: `d.${L}.`, locked, dateKey: 'when', time: true }));
}
function secondItem() {
  const L = 'L6'; const id = 'd3:L6'; const T = T3.L6; const locked = isLocked(id); const sent = has('d.L6.sent'); const lk = locked || sent; const mon = mondayMsg('L6'); const ch = S.A['d.L6.channel'];
  const texts = partTexts('d.L6.');
  return itemCard(id, L, 'neutral', T.title, [windowChip(T.chip)],
    sec('Conversation', null, mon ? bubble('out', mon.text, `Your message on Monday${mon.channel ? `, ${mon.channel}` : ''}`) : null, h('p', { class: 'sysline' }, ic('clock'), T.note)),
    sec('Channel', null, pickField({ k: 'd.L6.channel', label: 'Channel', list: D.LISTS.dayChannel, locked: lk })),
    sec('Message or call script', 'Tap a part to choose from three options.', builder('d.L6.', lk), outPreview(texts, ch, D.LEADS.L6.name, sent)),
    updateLead({ pre: 'd.L6.', locked }));
}
function stopItem() {
  const id = 'd3:L4'; const T = T3.L4; const locked = isLocked(id); const sent = has('d.L4.sent'); const noReply = optText('d.L4.reply', S.A['d.L4.reply']) === NO_REPLY; const lk = locked || sent;
  const reply = S.A['d.L4.reply']; const st = S.A['d.L4.status'];
  return itemCard(id, 'L4', T.expression, T.title, [h('span', { class: 'chip' }, ic('email'), `Email, ${T.time}`)],
    sec('Conversation', null, mailCard('in', D.LEADS.L4.name, 'Re: your enquiry', [T.text])),
    sec('Reply', null, choices({ k: 'd.L4.reply', label: 'Reply', locked: lk }), reply && !noReply ? outPreview([optText('d.L4.reply', reply)], 'Email', D.LEADS.L4.name, sent, 'Re: your enquiry') : null),
    sec('Update lead', null,
      pickField({ k: 'd.L4.consent', label: 'Consent', list: D.LISTS.consent, locked }),
      pickField({ k: 'd.L4.status', label: 'Status', list: STATUS_LIST, locked }),
      ['Nurture', 'Disqualified'].includes(st) ? pickField({ k: 'd.L4.reason', label: 'Reason', list: D.LISTS.reason, locked }) : null,
      pickField({ k: 'd.L4.action', label: 'Next action', list: D.LISTS.action, locked }),
      dateField({ k: 'd.L4.date', label: 'Next date', allowNone: true, locked, ph: 'Choose a date', title: 'Next date' })));
}

// ---------- Tracker and board ----------
const STATUS_STYLE = { New: ['info', 'lead'], 'Attempted contact': ['warn', 'phone'], Connected: ['info', 'chat'], 'In qualification': ['warn', 'search'], Qualified: ['ok', 'check'], 'Appointment booked': ['ok', 'calendar'], Nurture: ['info', 'clock'], Disqualified: ['err', 'close'], 'Closed won': ['ok', 'flag'], 'Closed lost': ['err', 'flag'] };
const statusChip = (st) => { const [c, i] = STATUS_STYLE[st] || ['', 'info']; return h('span', { class: `chip ${c}` }, ic(i), st); };
const COLS = [['id', 'Lead ID'], ['when', 'Date and time'], ['source', 'Source'], ['name', 'Name'], ['phone', 'Phone'], ['channel', 'Preferred channel'], ['location', 'Location'], ['enquiry', 'Enquiry'], ['urgency', 'Urgency'], ['consent', 'Consent'], ['owner', 'Owner'], ['status', 'Status'], ['next', 'Next action and date']];
const cellVal = (r, key) => (key === 'id' ? r.id : key === 'when' ? r.when : key === 'owner' ? 'Tola' : key === 'next' ? nextText(r) : r.f[key] || '');
function openFromTracker(r) { if (S.stage === 'capture' && r.ck) { S.tab = 'inbox'; S.item = r.ck === 'c8' ? 'c8' : r.ck; render(); } }
function trackerView() {
  const rows = S.stage === 'setup' ? [] : records(); const view = S.ui.tview;
  const body = h('div', { class: 'tbody' });
  const draw = () => {
    const q = (S.ui.q || '').toLowerCase().trim(); const sf = S.ui.filter;
    let list = rows.filter((r) => (!sf || r.f.status === sf) && (!q || [r.f.name, r.f.phone, r.id].some((x) => String(x || '').toLowerCase().includes(q))));
    const { col, dir } = S.ui.sort; const key = COLS[col][0];
    list = list.slice().sort((a, b) => String(cellVal(a, key)).localeCompare(String(cellVal(b, key)), 'en', { numeric: true }) * dir);
    if (S.stage === 'setup') { body.replaceChildren(h('div', { class: 'card empty' }, svgEl(clay('notebook', 120, null)), h('h2', null, 'The tracker opens after Setup'), h('p', { class: 'muted' }, 'Finish the Setup choices and press Continue. Then the tracker holds the leads you record.'))); return; }
    if (!rows.length) { body.replaceChildren(h('div', { class: 'card empty' }, svgEl(clay('notebook', 120, null)), h('h2', null, 'No leads yet'), h('p', { class: 'muted' }, 'Open a capture from the inbox and add a record. It appears here.'), h('button', { type: 'button', class: 'btn', on: { click: () => gotoTab('inbox') } }, 'Go to the inbox'))); return; }
    if (!list.length) { body.replaceChildren(h('div', { class: 'card empty' }, h('h2', null, 'No leads match'), h('p', { class: 'muted' }, 'Clear the search or choose All statuses to see every lead.'), h('button', { type: 'button', class: 'btn secondary', on: { click: () => { S.ui.q = ''; S.ui.filter = ''; render(); } } }, 'Clear the filters'))); return; }
    const animate = !S.ui.trackerSeen;
    if (view === 'board') { body.replaceChildren(boardView(list)); return; }
    const table = h('div', { class: 'tbl-wrap', 'data-scroll': 'tbl', tabindex: '0', role: 'region', 'aria-label': 'Lead tracker table, scrolls sideways' },
      h('table', { class: 'tbl' }, h('caption', { class: 'sr-only' }, 'Lead tracker'),
        h('thead', null, h('tr', null, COLS.map(([, t], i) => h('th', { scope: 'col', 'aria-sort': S.ui.sort.col === i ? (S.ui.sort.dir === 1 ? 'ascending' : 'descending') : 'none' }, h('button', { type: 'button', 'data-k': `sort:${i}`, on: { click: () => { S.ui.sort = { col: i, dir: S.ui.sort.col === i ? -S.ui.sort.dir : 1 }; render(); } } }, t, S.ui.sort.col === i ? ic(S.ui.sort.dir === 1 ? 'sortUp' : 'sortDown') : null))))),
        h('tbody', null, list.map((r, ri) => { const tr = h('tr', { class: animate ? 'rowin' : '' }, COLS.map(([k], i) => h(i === 3 ? 'th' : 'td', i === 3 ? { scope: 'row' } : null, k === 'status' ? (r.f.status ? statusChip(r.f.status) : '') : cellVal(r, k)))); tr.style.setProperty('--i', String(ri)); return tr; }))));
    const cards = h('ul', { class: 'tcards' }, list.map((r, ri) => {
      const open = !!S.ui.open[r.id]; const c = h('li', { class: `card tcard${animate ? ' rowin' : ''}` }, h('button', { type: 'button', class: 'tsum', 'aria-expanded': String(open), 'data-k': `tc:${r.id}`, on: { click: () => { S.ui.open[r.id] = !open; render(); } } }, h('span', { class: 'tn' }, h('strong', null, r.f.name || 'No name yet'), h('span', { class: 'small muted' }, nextText(r) || 'No next action')), r.f.status ? statusChip(r.f.status) : h('span', { class: 'chip' }, 'No status yet'), ic(open ? 'chevronDown' : 'chevronRight')),
        open ? h('dl', { class: 'tdl' }, COLS.filter(([k]) => !['name', 'status', 'next'].includes(k)).flatMap(([k, t]) => [h('dt', null, t), h('dd', null, cellVal(r, k) || 'Not set')]), S.stage === 'capture' && r.ck ? h('button', { type: 'button', class: 'btn secondary', on: { click: () => openFromTracker(r) } }, 'Open lead card') : null) : null);
      c.style.setProperty('--i', String(ri)); return c;
    }));
    body.replaceChildren(table, cards);
  };
  draw();
  const filterBtn = h('button', { type: 'button', class: 'picker-btn filterbtn', 'aria-haspopup': 'dialog', 'data-k': 'tfilter', on: { click: async () => { const v = await pick({ title: 'Filter by status', options: [{ value: '', label: 'All statuses' }, ...D.LISTS.status.map((s) => ({ value: s, label: s }))], value: S.ui.filter }); if (v !== undefined) { S.ui.filter = v; render(); } } } }, ic('filter'), h('span', null, S.ui.filter || 'All statuses'), ic('chevronDown'));
  const out = h('div', { class: 'pane tracker' },
    h('div', { class: 'phead' }, h('h1', { tabindex: '-1', 'data-h': '1' }, 'Lead tracker'), h('p', { class: 'muted' }, plural(rows.length, 'record')),
      arrowNav(h('div', { class: 'seg', role: 'radiogroup', 'aria-label': 'View' }, [['table', 'Table', 'tracker'], ['board', 'Board', 'board']].map(([v, t, i]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(view === v), 'data-k': `tv:${v}`, on: { click: () => { S.ui.tview = v; render(); } } }, ic(i), t))))),
    view === 'table' && rows.length ? h('div', { class: 'tools' }, h('div', { class: 'field' }, h('label', { for: 'tq', class: 'lbl' }, 'Search the tracker'), h('input', { class: 'input', id: 'tq', type: 'search', value: S.ui.q || '', placeholder: 'Name, phone or lead ID', autocomplete: 'off', 'data-k': 'tq', on: { input: (e) => { S.ui.q = e.target.value; draw(); } } })), h('div', { class: 'field' }, h('div', { class: 'lbl' }, 'Status filter'), filterBtn)) : null,
    body);
  if (rows.length) S.ui.trackerSeen = true;
  return out;
}
function boardView(list) {
  const none = list.filter((r) => !r.f.status).length;
  return h('div', { class: 'boardwrap' }, h('div', { class: 'board', 'data-scroll': 'board', role: 'region', tabindex: '0', 'aria-label': 'Board by status, scrolls sideways' }, D.LISTS.status.map((st) => {
    const col = list.filter((r) => r.f.status === st);
    return h('section', { class: 'col', 'aria-label': `${st}, ${plural(col.length, 'lead')}` }, h('header', { class: 'colh' }, statusChip(st), h('span', { class: 'count' }, String(col.length))),
      col.length ? col.map((r) => h('div', { class: 'card bcard' }, h('strong', null, r.f.name || 'No name yet'), h('span', { class: 'small muted' }, nextText(r) || 'No next action'))) : h('p', { class: 'small muted' }, 'No leads here.'));
  })), none ? h('p', { class: 'small muted' }, `${plural(none, 'record')} without a status do not appear on the board.`) : null);
}

// ---------- Reference and help ----------
function refBlock(b) {
  if (b.t === 'p') return h('p', null, b.text);
  if (b.t === 'ul') return h('ul', null, b.items.map((x) => h('li', null, x)));
  return h('div', { class: 'tbl-wrap', tabindex: '0', role: 'region', 'aria-label': 'Status meanings' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, b.head.map((t) => h('th', { scope: 'col' }, t)))), h('tbody', null, b.rows.map((r) => h('tr', null, r.map((c, i) => h(i ? 'td' : 'th', i ? null : { scope: 'row' }, c)))))));
}
function referenceView() {
  return h('div', { class: 'pane ref' }, h('h1', { tabindex: '-1', 'data-h': '1' }, 'Reference'),
    D.REFERENCE.map((s) => { const id = uid('r'); return h('section', { class: 'card refsec', 'aria-labelledby': id }, h('h2', { id }, s.title), s.blocks.map(refBlock)); }));
}
function helpView() {
  return h('div', { class: 'pane helpv' }, h('h1', { tabindex: '-1', 'data-h': '1' }, 'Brief and help'),
    h('section', { class: 'card' }, h('h2', null, 'Help'), h('ul', { class: 'helplist' }, ['Work saves when you press Continue.', 'Waiting for signal means your work is kept on this device.', 'Reset uses your one reset for this attempt.', 'Log out ends this attempt.'].map((t) => h('li', null, ic('info'), t)))),
    h('section', { class: 'card' }, h('h2', null, 'Briefing'), briefBody()));
}

// ---------- Render and start ----------
function snap() {
  const a = document.activeElement; const key = a && a.dataset ? a.dataset.k || null : null;
  return { key, sel: a && typeof a.selectionStart === 'number' && a.tagName === 'INPUT' && a.type !== 'email' ? [a.selectionStart, a.selectionEnd] : null, y: window.scrollY, sc: [...document.querySelectorAll('[data-scroll]')].map((e) => [e.dataset.scroll, e.scrollTop, e.scrollLeft]) };
}
function restore(s, fresh) {
  if (fresh) {
    window.scrollTo(0, 0);
    const hd = document.querySelector('#app .item [data-h]') || document.querySelector('#app [data-h]'); if (hd) hd.focus({ preventScroll: true });
    return;
  }
  window.scrollTo(0, s.y);
  for (const [n, t, l] of s.sc) { const e = document.querySelector(`[data-scroll="${n}"]`); if (e) { e.scrollTop = t; e.scrollLeft = l; } }
  if (s.key) { const e = document.querySelector(`[data-k="${CSS.escape(s.key)}"]`); if (e && !e.disabled) { e.focus({ preventScroll: true }); if (s.sel && e.setSelectionRange) try { e.setSelectionRange(s.sel[0], s.sel[1]); } catch { /* not a text input */ } } }
}
const TITLES = { login: 'Log in', welcome: 'Welcome', brief: 'Briefing', done: 'Shift submitted', taken: 'Shift open on another device', boot: 'Loading' };
function render() {
  const app = $('#app'); if (!app) return;
  const s = snap();
  app.classList.toggle('still', [S.view, S.tab, S.item, S.stage].join('|') === S.lastScreen);
  try {
    app.replaceChildren(S.view === 'login' ? loginScreen() : S.view === 'welcome' ? welcomeScreen() : S.view === 'brief' ? briefScreen() : S.view === 'shift' ? shell() : S.view === 'done' ? doneScreen() : S.view === 'taken' ? takenScreen() : screen('center', h('div', { class: 'card e3' }, svgEl(logo(64, null)), h('p', { role: 'status' }, 'Loading your shift'))));
  } catch (e) {
    console.error(e);
    app.replaceChildren(screen('center', h('div', { class: 'card e3' }, h('div', { class: 'notice err', role: 'alert' }, ic('error'), h('div', null, 'The page could not be drawn. Reload the page. Your work is kept on this device.')), h('button', { type: 'button', class: 'btn', on: { click: () => location.reload() } }, 'Reload the page'))));
  }
  const desk = $('.desk'); if (desk) desk.classList.toggle('has-seal', S.view !== 'shift');
  if (S.view !== 'shift') { const tb = $('#toasts'); if (tb) tb.replaceChildren(); }
  document.title = `${S.view === 'shift' ? (S.tab === 'inbox' ? STAGE_LABEL[S.stage] : TABS.find((t) => t[0] === S.tab)[1]) : TITLES[S.view] || ''}, ${D.SETTINGS.title}`;
  const key = [S.view, S.tab, S.item, S.stage].join('|'); const fresh = key !== S.lastScreen; S.lastScreen = key;
  restore(s, fresh);
}

async function boot() {
  TWO_PANE.addEventListener('change', () => { if (S.view === 'shift') render(); });
  for (const ev of ['pointerdown', 'keydown', 'input']) document.addEventListener(ev, () => activity(), true);
  let sess; try { sess = JSON.parse(store.get('w15:session') || 'null'); } catch { sess = null; }
  if (sess && sess.learner && sess.learner.id && sess.token) {
    S.learner = sess.learner; S.token = sess.token; render();
    try {
      const p = await api('start', { action: 'resume', learnerId: sess.learner.id, token: sess.token });
      adoptPayload(p); S.view = p.open ? 'shift' : 'welcome'; activity();
    } catch (e) {
      if (e.net) { S.view = 'login'; S.form.error = 'No signal. Check your connection, then log in again. Your work on this device is kept.'; S.learner = null; S.token = null; }
      else { clearSession(); S.learner = null; S.token = null; S.view = 'login'; }
    }
  } else S.view = 'login';
  render();
}
boot();
