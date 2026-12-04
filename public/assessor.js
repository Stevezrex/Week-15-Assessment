// Assessor dashboard for the Week 15 lead desk shift. Plain ES module, no build step.
// Shows learners and attempts, review markers kept in this browser, close all active attempts, and exports.
// Everything from the server is drawn with textContent or DOM methods. Only the trusted icon strings from art.js use innerHTML.
import { icon, logo } from './img/art.js?v=1';

const ASSESSMENT = 'w15_lead_desk';
const STAGE_NAME = { setup: 'Setup', capture: 'Capture', day1: 'Day 1', day3: 'Day 3' };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MIME = { csv: 'text/csv;charset=utf-8', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', pdf: 'application/pdf' };
export const p2 = (n) => String(n).padStart(2, '0');
export const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const byName = new Intl.Collator('en', { sensitivity: 'base', numeric: true }).compare;

// ---------- Pure logic (also used by vendor/exports.js and run by the Node tests) ----------
export const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function fmtTime(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return '';
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
export function fmtScore(score) {
  if (typeof score !== 'number' || !isFinite(score)) return 'Not marked';
  const r = Math.round(score * 10 + 1e-9) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}
export const isOpen = (a) => a.status !== 'submitted';
export const sourceLabel = (a) => (a.source === 'assessor' ? 'Closed by assessor' : a.source === 'logout' ? 'Logged out' : 'Submitted');

// Learners with their three attempt slots, built from the cached records (key -> { etag, data }).
export function buildLearners(cache) {
  const by = new Map();
  for (const [key, rec] of cache) if (key.startsWith('learner/')) { const d = rec.data; by.set(d.id, { id: d.id, name: d.name || 'Unnamed learner', email: d.email || '', emails: d.emails || [], attempts: [null, null, null] }); }
  for (const [key, rec] of cache) {
    const m = /^attempt\/([^/]+)\/([1-3])$/.exec(key);
    if (!m) continue;
    if (!by.has(m[1])) by.set(m[1], { id: m[1], name: 'Unknown learner', email: '', emails: [], attempts: [null, null, null] });
    by.get(m[1]).attempts[+m[2] - 1] = { ...rec.data, etag: rec.etag, learnerId: m[1], n: +m[2] };
  }
  return [...by.values()].sort((a, b) => byName(a.name, b.name) || (a.id < b.id ? -1 : 1));
}
export function countsOf(cache) {
  let registered = 0, open = 0, submitted = 0;
  for (const [key, rec] of cache) { if (key.startsWith('learner/')) registered++; else if (key.startsWith('attempt/')) { if (isOpen(rec.data)) open++; else submitted++; } }
  return { registered, open, submitted };
}
export const inView = (a, view) => !!a && (view === 'all' || (view === 'open' ? isOpen(a) : !isOpen(a)));
export const shownAttempts = (L, view) => L.attempts.filter((a) => inView(a, view));
// Search ignores case and accents and also looks in linked emails. Every word typed must match.
export function visibleLearners(learners, view, query) {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return learners.filter((L) => {
    if (view !== 'all' && !L.attempts.some((a) => inView(a, view))) return false;
    const hay = norm([L.name, L.email, ...L.emails].join(' '));
    return words.every((w) => hay.includes(w));
  });
}
// The attempts an export holds. The export sheet counts with it, and buildModel in vendor/exports.js builds the files from it.
export const attemptKey = (a) => `attempt/${a.learnerId}/${a.n}`;
export function pickAttempts(all, scope, target, includeOpen, selected) {
  const chosen = new Set(selected);
  const pool = scope === 'selected' ? all.filter((a) => chosen.has(attemptKey(a))) : scope === 'learner' ? all.filter((a) => a.learnerId === target) : scope === 'attempt' ? all.filter((a) => attemptKey(a) === target) : all;
  const withOpen = scope === 'attempt' ? pool.some(isOpen) : !!includeOpen;
  const kept = pool.filter((a) => withOpen || !isOpen(a));
  return { kept, leftOut: pool.length - kept.length, learners: new Set(kept.map((a) => a.learnerId)).size, withOpen };
}
// Review markers: a record counts as reviewed only while its ETag matches the one stored when it was marked.
// A new attempt has no entry and a changed record has a new ETag, so both read as unreviewed again.
export function createReviews(getStorage) {
  const KEY = `${ASSESSMENT}.reviewed`;
  let items = {}; let blocked = false;
  try { const raw = getStorage().getItem(KEY); const v = raw ? JSON.parse(raw) : null; if (v && typeof v === 'object') items = v; } catch { blocked = true; }
  try { const s = getStorage(); s.setItem(`${KEY}.probe`, '1'); s.removeItem(`${KEY}.probe`); } catch { blocked = true; }
  const id = (a) => `${a.learnerId}/${a.n}`;
  return {
    get blocked() { return blocked; },
    isReviewed: (a) => items[id(a)] === a.etag,
    mark(list, reviewed) {
      for (const a of list) { if (reviewed) items[id(a)] = a.etag; else delete items[id(a)]; }
      try { getStorage().setItem(KEY, JSON.stringify(items)); } catch { blocked = true; }
    },
  };
}

// ---------- DOM helpers ----------
const $ = (s, r = document) => r.querySelector(s);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
}
const art = (html) => { const t = document.createElement('template'); t.innerHTML = html; return t.content.firstElementChild; };
const ic = (name) => art(icon(name));
const chip = (kind, name, text) => h('span', { class: `chip ${kind}` }, ic(name), text);
const NOTE_ICON = { err: 'error', warn: 'warning', ok: 'check', info: 'info' };
const notice = (kind, text, extra) => h('div', { class: `notice ${kind}`, role: kind === 'err' ? 'alert' : 'status', ...extra }, ic(NOTE_ICON[kind]), h('div', null, h('p', null, text)));
let flip = false;
const announce = (msg) => { flip = !flip; const n = $('#live'); if (n) n.textContent = msg + (flip ? ' ' : ''); };
const fid = () => (document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fid : null);
function refocus(id) { if (!id) return; const n = document.querySelector(`[data-fid="${CSS.escape(id)}"]`); if (n) n.focus({ preventScroll: true }); }

async function api(name, body) {
  try {
    const res = await fetch(`/api/${name}`, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    let data = {}; try { data = (await res.json()) || {}; } catch { /* not JSON */ }
    return { status: res.status, data };
  } catch { return { status: 0, data: {} }; }
}
const NET = 'The page could not reach the server. Check your connection, then try again.';

// ---------- State ----------
const S = { cache: new Map(), loaded: false, error: '', view: 'all', query: '', expanded: new Map(), selected: new Set(), busy: false, closeResult: null };
let learners = []; let counts = { registered: 0, open: 0, submitted: 0 }; let ui = { num: {} }; let reviews; let sheet = null;
const bar = {}; // nodes of the selection bar, which lives for the whole page
const allAttempts = () => learners.flatMap((L) => L.attempts.filter(Boolean));

function resetState() {
  Object.assign(S, { cache: new Map(), loaded: false, error: '', view: 'all', query: '', expanded: new Map(), selected: new Set(), busy: false, closeResult: null });
  learners = []; counts = { registered: 0, open: 0, submitted: 0 };
}

// ---------- Sign in ----------
function showLogin(note) {
  closeSheet();
  $('#desk').classList.add('has-seal'); $('#sel').hidden = true; document.body.classList.remove('has-sel');
  const input = h('input', { id: 'pw', class: 'input', type: 'password', name: 'passcode', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'pw-msg' });
  const msg = h('div', { id: 'pw-msg' });
  const field = h('div', { class: 'field' }, h('label', { for: 'pw' }, 'Passcode', h('span', { class: 'req' }, 'Required')), input);
  const show = h('button', { type: 'button', class: 'btn quiet as-show', onclick() { const on = input.type === 'password'; input.type = on ? 'text' : 'password'; show.lastChild.textContent = on ? 'Hide passcode' : 'Show passcode'; } }, ic('eye'), h('span', null, 'Show passcode'));
  const go = h('button', { type: 'submit', class: 'btn block' }, 'Sign in');
  const again = h('button', { type: 'button', class: 'btn quiet', hidden: true }, 'Check again');
  field.append(show, msg);
  const form = h('form', { novalidate: true }, field, go, again);
  const say = (kind, text) => {
    field.classList.toggle('is-error', kind === 'err'); if (kind === 'err') input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    msg.replaceChildren(kind === 'err' ? h('p', { class: 'msg err', role: 'alert' }, ic('error'), text) : kind === 'locked' ? notice('err', text) : '');
  };
  const lock = (on) => { input.disabled = on; go.disabled = on; go.replaceChildren(on ? h('span', null, 'Sign in ', h('span', { class: 'unav' }, 'Unavailable')) : 'Sign in'); again.hidden = !on; };
  again.addEventListener('click', () => { say('', ''); lock(false); input.focus(); });
  let busy = false;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (busy) return;
    if (!input.value) { say('err', 'Enter the passcode, then select Sign in.'); input.focus(); return; }
    busy = true; say('', ''); go.setAttribute('aria-busy', 'true'); go.textContent = 'Signing in'; input.readOnly = true; announce('Signing in');
    const r = await api('assessor-login', { passcode: input.value });
    busy = false; go.removeAttribute('aria-busy'); go.textContent = 'Sign in'; input.readOnly = false;
    if (r.status === 200 && r.data.ok) { input.value = ''; rememberHint(); showDashboard(); return; }
    const text = r.status === 0 ? NET : r.data.message || 'The passcode could not be checked. Try again in a moment.';
    if (r.data.error === 'locked' || (r.data.error === 'wrong' && /too many/i.test(text))) { say('locked', text); lock(true); again.focus(); } else { say('err', text); input.focus(); }
  });
  const h1 = h('h1', { tabindex: '-1' }, 'Assessor sign in');
  $('#app').replaceChildren(h('div', { class: 'card e3 as-login enter' }, h('div', { class: 'as-lg' }, art(logo(64, ''))), h1,
    h('p', null, 'Enter the assessor passcode to see learner results.'), note ? notice(note.kind, note.text) : null, form));
  if (note) h1.focus();
}

// A hint, not a secret: it only lets a reload go straight to the dashboard while the eight hour session may still be valid.
const HINT = `${ASSESSMENT}.signedIn`;
const rememberHint = () => { try { window.localStorage.setItem(HINT, String(Date.now() + 8 * 3600 * 1000)); } catch { /* the page then asks for the passcode after a reload */ } };
const forgetHint = () => { try { window.localStorage.removeItem(HINT); } catch { /* nothing stored */ } };
const hasHint = () => { try { return Number(window.localStorage.getItem(HINT)) > Date.now(); } catch { return false; } };
const ENDED = 'Your session ended. Enter the passcode to continue.';
function sessionEnded() { forgetHint(); resetState(); showLogin({ kind: 'warn', text: ENDED }); announce(ENDED); }
async function signOut() {
  forgetHint(); resetState();
  showLogin({ kind: 'info', text: 'You are signed out.' }); announce('Signed out.');
  await api('assessor-logout', {});
}

// ---------- Dashboard shell (built once, then updated in place) ----------
function showDashboard() {
  resetState();
  $('#desk').classList.remove('has-seal');
  const stat = (key, name, label) => { ui.num[key] = h('span', { class: 'as-num' }, '0'); return h('div', { class: 'card as-stat' }, h('span', { class: 'tile', 'aria-hidden': 'true' }, ic(name)), ui.num[key], h('span', { class: 'as-lbl' }, label)); };
  ui = { num: {} }; bar.msg.replaceChildren();
  ui.refreshText = h('span', null, 'Refresh');
  ui.refresh = h('button', { type: 'button', class: 'btn secondary', id: 'btn-refresh', onclick: () => refresh() }, ic('refresh'), ui.refreshText);
  ui.status = h('p', { class: 'as-status' });
  ui.notes = h('div', { class: 'as-notes' });
  ui.closeText = h('p'); ui.closeBtn = h('button', { type: 'button', class: 'btn danger', 'data-fid': 'close-all', onclick: confirmClose }); ui.closeRes = h('div', { tabindex: '-1' });
  ui.search = h('input', { id: 'q', class: 'input', type: 'search', autocomplete: 'off', oninput() { S.query = ui.search.value; ui.clear.hidden = !S.query; renderList(); } });
  ui.clear = h('button', { type: 'button', class: 'btn quiet as-clear', 'aria-label': 'Clear search', hidden: true, onclick: clearSearch }, ic('close'));
  const sicon = ic('search'); sicon.classList.add('as-sicon');
  ui.views = [['all', 'All learners'], ['open', 'Open attempts'], ['submitted', 'Submitted attempts']].map(([v, t]) => h('button', { type: 'button', 'aria-pressed': 'false', 'data-view': v, onclick() { S.view = v; ui.views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v))); renderList(); } }, t));
  ui.all = h('input', { type: 'checkbox', id: 'sel-all', 'data-fid': 'sel-all', onchange() { toggleShown(ui.all.checked); } });
  ui.count = h('p', { class: 'as-count', role: 'status', 'aria-live': 'polite' });
  ui.list = h('div', { id: 'list' });
  ui.list.addEventListener('change', onListChange); ui.list.addEventListener('click', onListClick);
  const h1 = h('h1', { tabindex: '-1' }, 'Assessor results');
  $('#app').replaceChildren(
    h('div', { class: 'as-pagehead enter' }, h1),
    h('div', { class: 'as-actions enter' }, ui.refresh,
      h('button', { type: 'button', class: 'btn secondary', id: 'btn-export', onclick: () => openExport(S.selected.size ? 'selected' : 'all') }, ic('download'), 'Export'),
      h('button', { type: 'button', class: 'btn secondary', id: 'btn-out', onclick: signOut }, ic('logout'), 'Sign out'), ui.status),
    ui.notes,
    h('div', { class: 'as-grid' },
      h('aside', { class: 'as-aside', 'aria-label': 'Overview and active attempts' },
        h('section', { class: 'enter', 'aria-labelledby': 'h-over' }, h('h2', { class: 'as-sech', id: 'h-over' }, 'Overview'),
          h('div', { class: 'as-stats' }, stat('registered', 'user', 'Registered learners'), stat('open', 'clock', 'Open attempts'), stat('submitted', 'check', 'Submitted attempts'))),
        h('section', { class: 'card as-close enter', 'aria-labelledby': 'h-close' }, h('h2', { id: 'h-close' }, 'Active attempts'), ui.closeText, ui.closeBtn, ui.closeRes)),
      h('section', { class: 'as-main', 'aria-labelledby': 'h-list' },
        h('div', { class: 'card as-controls enter' }, h('h2', { id: 'h-list' }, 'Learners'),
          h('div', { class: 'field' }, h('label', { for: 'q' }, 'Search by name or email'), h('div', { class: 'as-search' }, sicon, ui.search, ui.clear)),
          h('div', { class: 'seg as-seg', role: 'group', 'aria-label': 'Show' }, ui.views),
          h('div', { class: 'as-listhead' }, h('label', { class: 'as-cb wide' }, ui.all, h('span', { class: 'as-box' }), h('span', null, 'Select all shown')), ui.count)),
        ui.list)));
  ui.views[0].setAttribute('aria-pressed', 'true');
  if (reviews.blocked) ui.notes.append(storageNote());
  renderAll(); h1.focus();
  refresh();
}

const storageNote = () => notice('warn', 'This browser blocks local storage, so review markers are kept in memory only. They are lost when you close or reload this page.', { id: 'note-storage' });
function clearSearch() { ui.search.value = ''; S.query = ''; ui.clear.hidden = true; renderList(); ui.search.focus(); }

function renderAll() {
  learners = buildLearners(S.cache); counts = countsOf(S.cache);
  const L = !S.loaded;
  ui.num.registered.textContent = L ? '...' : counts.registered; ui.num.open.textContent = L ? '...' : counts.open; ui.num.submitted.textContent = L ? '...' : counts.submitted;
  renderClose(); renderList();
}

function renderClose() {
  const n = counts.open; const off = !S.loaded || n === 0;
  ui.closeText.textContent = !S.loaded ? 'Loading records.' : n ? `Open attempts: ${n}.` : 'There are no open attempts to close.';
  ui.closeBtn.disabled = off;
  ui.closeBtn.replaceChildren(ic('lock'), h('span', null, 'Close all active attempts'), ...(off ? [h('span', { class: 'unav' }, 'Unavailable')] : []));
  const r = S.closeResult;
  ui.closeRes.replaceChildren(r == null ? '' : r > 0 ? notice('ok', `Closed ${pl(r, 'attempt')}. ${r === 1 ? 'It now appears' : 'They now appear'} under Submitted attempts as Closed by assessor.`) : notice('warn', 'No attempts were closed. They may have been submitted already. Select Refresh to check.'));
}

function setStatus(kind, text) {
  ui.status.className = `as-status${kind === 'err' ? ' is-err' : ''}`;
  ui.status.replaceChildren(kind === 'ok' ? ic('check') : kind === 'err' ? ic('error') : '', text);
}

// ---------- Refresh: conditional retrieval, only on this button and at first load ----------
async function refresh() {
  if (S.busy) return;
  S.busy = true; ui.refresh.setAttribute('aria-busy', 'true'); ui.refreshText.textContent = 'Refreshing'; setStatus('', 'Refreshing'); announce('Refreshing');
  const known = {}; for (const [k, v] of S.cache) known[k] = v.etag;
  const r = await api('assessor-data', { known });
  S.busy = false; ui.refresh.removeAttribute('aria-busy'); ui.refreshText.textContent = 'Refresh';
  if (r.status === 401 && r.data.error === 'auth') return sessionEnded();
  ui.notes.querySelector('#note-refresh')?.remove();
  if (r.status !== 200 || !r.data.ok) {
    S.error = r.status === 0 ? NET : r.data.message || 'The records could not be loaded. Try again in a moment.';
    setStatus('err', 'Refresh did not finish.'); ui.notes.append(notice('err', `${S.error} Your last records are still shown.`, { id: 'note-refresh' })); announce('Refresh did not finish.');
    renderList(); return;
  }
  const d = r.data; let changed = 0; S.error = '';
  for (const [k, v] of Object.entries(d.items || {})) { S.cache.set(k, { etag: v.etag, data: v.data }); changed++; }
  const keep = new Set(d.keys || []);
  for (const k of [...S.cache.keys()]) if (!keep.has(k)) { S.cache.delete(k); S.selected.delete(k); changed++; }
  const wasFirst = !S.loaded; S.loaded = true;
  const when = new Date(d.at); const t = isNaN(when) ? new Date() : when; const at = `${p2(t.getHours())}:${p2(t.getMinutes())}`;
  const text = `Updated at ${at}. ${changed === 0 ? (wasFirst ? 'No records yet.' : 'No records changed.') : `${pl(changed, 'record')} ${wasFirst ? 'loaded' : 'changed'}.`}`;
  setStatus('ok', text); announce(text); renderAll();
}

// ---------- List ----------
const isExpanded = (id) => (S.expanded.has(id) ? S.expanded.get(id) : S.view !== 'all');
const scoreText = (a) => (isOpen(a) || typeof a.score !== 'number' ? 'Not marked' : `${fmtScore(a.score)} out of 100`);

function statusChip(a) {
  if (isOpen(a)) return chip('info', 'clock', 'Open');
  return a.source === 'assessor' ? chip('warn', 'lock', 'Closed by assessor') : chip('ok', 'check', 'Submitted');
}
const marker = (done) => (done ? h('span', { class: 'as-mark rev' }, ic('check'), h('span', { class: 'as-mark-t' }, 'Reviewed')) : h('span', { class: 'as-mark unrev' }, h('span', { class: 'as-dot', 'aria-hidden': 'true' }), h('span', { class: 'as-mark-t' }, 'Unreviewed')));
const cbox = (attrs, label, wide) => h('label', { class: `as-cb${wide ? ' wide' : ''}` }, h('input', { type: 'checkbox', ...attrs }), h('span', { class: 'as-box' }), h('span', { class: 'sr-only' }, label));

function emptyState(name, title, text, action) {
  return h('div', { class: 'card as-empty' }, h('span', { class: 'tile', 'aria-hidden': 'true' }, ic(name)), h('h3', null, title), h('p', null, text), action || null);
}

function attemptItem(L, a) {
  const key = attemptKey(a); const done = reviews.isReviewed(a); const open = isOpen(a);
  const fields = open ? [['Stage reached', STAGE_NAME[a.stage] || 'Setup'], ['Submission time', 'Not submitted'], ['Score', 'Not marked']] : [['Source', sourceLabel(a)], ['Submission time', fmtTime(a.submittedAt) || 'Not recorded'], ['Score', scoreText(a)]];
  return h('li', { class: `as-att ${done ? 'is-rev' : 'is-unrev'}` },
    h('div', { class: 'as-att-head' },
      cbox({ checked: S.selected.has(key), 'data-kind': 'attempt', 'data-key': key, 'data-fid': `a:${key}:c` }, `Select attempt ${a.n} for ${L.name}`),
      h('span', { class: 'as-att-title' }, `Attempt ${a.n}`), marker(done), statusChip(a),
      h('button', { type: 'button', class: 'btn quiet as-ex', 'data-act': 'export-attempt', 'data-key': key, 'data-fid': `a:${key}:x` }, ic('download'), `Export attempt ${a.n}`)),
    h('dl', { class: 'as-fields' }, fields.map(([k, v]) => h('div', null, h('dt', null, k), h('dd', null, v)))));
}
const notStarted = (n) => h('li', { class: 'as-att is-none' }, h('div', { class: 'as-att-head' }, h('span', { class: 'as-att-title' }, `Attempt ${n}`), chip('', 'inbox', 'Not started')));

function learnerItem(L) {
  const att = shownAttempts(L, S.view); const open = isExpanded(L.id);
  const unrev = att.filter((a) => !reviews.isReviewed(a)).length;
  const used = L.attempts.filter(Boolean).length; const nOpen = L.attempts.filter((a) => a && isOpen(a)).length; const nSub = used - nOpen;
  const sel = att.filter((a) => S.selected.has(attemptKey(a))).length;
  const cb = cbox({ checked: att.length > 0 && sel === att.length, disabled: att.length === 0, 'data-kind': 'learner', 'data-id': L.id, 'data-fid': `l:${L.id}:c` }, att.length ? `Select all shown attempts for ${L.name}` : `${L.name} has no attempts to select`);
  cb.querySelector('input').indeterminate = sel > 0 && sel < att.length;
  const toggle = h('button', { type: 'button', class: 'as-toggle', 'aria-expanded': String(open), 'aria-controls': open ? `lb-${L.id}` : null, 'data-act': 'toggle', 'data-id': L.id, 'data-fid': `l:${L.id}:t` },
    h('span', { class: 'as-who' }, h('span', { class: 'as-name' }, L.name), h('span', { class: 'as-email' }, L.email || 'No email recorded')),
    h('span', { class: 'as-sum' }, h('span', null, `${used} of 3 attempts used`), nOpen ? chip('info', 'clock', `${nOpen} open`) : null, nSub ? chip('ok', 'check', `${nSub} submitted`) : null,
      unrev ? h('span', { class: 'as-mark unrev' }, h('span', { class: 'as-dot', 'aria-hidden': 'true' }), `${unrev} unreviewed`) : null),
    h('span', { class: 'as-chev', 'aria-hidden': 'true' }, ic('chevronDown')));
  const extra = L.emails.filter((e) => e !== L.email);
  const rows = S.view === 'all' ? [1, 2, 3].map((n) => (L.attempts[n - 1] ? attemptItem(L, L.attempts[n - 1]) : notStarted(n))) : att.map((a) => attemptItem(L, a));
  const body = open ? h('div', { class: 'as-lbody', id: `lb-${L.id}` }, extra.length ? h('p', { class: 'as-linked' }, `Other linked emails: ${extra.join(', ')}`) : null,
    h('ul', { class: 'as-atts', 'aria-label': `Attempts for ${L.name}` }, rows),
    h('div', { class: 'as-lfoot' }, h('button', { type: 'button', class: 'btn secondary', 'data-act': 'export-learner', 'data-id': L.id, 'data-fid': `l:${L.id}:x` }, ic('download'), 'Export this learner'))) : null;
  return h('li', { class: `as-learner${unrev ? ' is-unrev' : att.length ? ' is-rev' : ''}` }, h('div', { class: 'card as-lcard' }, h('div', { class: 'as-lhead' }, cb, toggle), body));
}

let shownKeys = new Set();
function renderList() {
  const keep = fid();
  const shown = visibleLearners(learners, S.view, S.query);
  shownKeys = new Set(shown.flatMap((L) => shownAttempts(L, S.view).map(attemptKey)));
  const sel = [...shownKeys].filter((k) => S.selected.has(k)).length;
  ui.all.checked = shownKeys.size > 0 && sel === shownKeys.size; ui.all.indeterminate = sel > 0 && sel < shownKeys.size; ui.all.disabled = shownKeys.size === 0;
  ui.count.textContent = !S.loaded ? 'Loading records' : `Showing ${shown.length} of ${learners.length} ${learners.length === 1 ? 'learner' : 'learners'}`;
  let out;
  if (!S.loaded && S.error) out = [emptyState('cloudOff', 'Records did not load', `${S.error} Select Refresh to try again.`)];
  else if (!S.loaded) out = [h('div', { class: 'as-skel' }), h('div', { class: 'as-skel' }), h('div', { class: 'as-skel' })];
  else if (!learners.length) out = [emptyState('inbox', 'No learners yet', 'Select Refresh to check again.')];
  else if (!shown.length && S.query) out = [emptyState('search', 'No learners match your search', 'Check the spelling, or search by part of a name or email address.', h('button', { type: 'button', class: 'btn secondary', 'data-act': 'clear-search', 'data-fid': 'clear-search' }, ic('close'), 'Clear search'))];
  else if (!shown.length) out = [S.view === 'open' ? emptyState('clock', 'No open attempts', 'Select Refresh to check again.') : emptyState('check', 'No submitted attempts yet', 'Select Refresh to check again.')];
  else out = [h('ul', { class: 'as-list' }, shown.map(learnerItem))];
  ui.list.setAttribute('aria-busy', String(!S.loaded && !S.error)); ui.list.replaceChildren(...out); refocus(keep); renderSel();
}

const setSelected = (k, on) => (on ? S.selected.add(k) : S.selected.delete(k));
function onListChange(ev) {
  const t = ev.target; if (!t.dataset || !t.dataset.kind) return;
  if (t.dataset.kind === 'attempt') setSelected(t.dataset.key, t.checked);
  else { const L = learners.find((l) => l.id === t.dataset.id); if (L) for (const a of shownAttempts(L, S.view)) setSelected(attemptKey(a), t.checked); }
  bar.msg.replaceChildren(); renderList();
}
function toggleShown(on) { for (const k of shownKeys) setSelected(k, on); bar.msg.replaceChildren(); renderList(); }
function onListClick(ev) {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const { act, id, key } = b.dataset;
  if (act === 'toggle') { S.expanded.set(id, !isExpanded(id)); renderList(); }
  else if (act === 'export-learner') openExport('learner', id);
  else if (act === 'export-attempt') openExport('attempt', key);
  else if (act === 'clear-search') clearSearch();
}

// ---------- Selection bar and review markers ----------
function buildSelBar() {
  bar.n = h('span'); bar.hidden = h('small'); bar.msg = h('span', { class: 'msg ok', role: 'status' });
  const btn = (cls, text, fn) => h('button', { type: 'button', class: `btn ${cls}`, onclick: fn }, text);
  $('#sel').replaceChildren(h('div', { class: 'as-selin' }, h('p', null, bar.n, ' ', bar.hidden, bar.msg),
    h('div', { class: 'as-selbtns' }, btn('', 'Mark as reviewed', () => markSelected(true)), btn('secondary', 'Mark as not reviewed', () => markSelected(false)), btn('secondary', 'Export selected', () => openExport('selected')),
      btn('quiet', 'Clear selection', () => { S.selected.clear(); bar.msg.replaceChildren(); renderList(); ui.all.focus(); }))));
}
function renderSel() {
  const n = S.selected.size; const hidden = [...S.selected].filter((k) => !shownKeys.has(k)).length;
  bar.n.textContent = `${pl(n, 'attempt')} selected`; bar.hidden.textContent = hidden ? `(${hidden} not shown with this view or search)` : '';
  $('#sel').hidden = n === 0; document.body.classList.toggle('has-sel', n > 0);
}
function markSelected(reviewed) {
  const list = [...S.selected].map((k) => ({ rec: S.cache.get(k), k })).filter((x) => x.rec).map(({ rec }) => ({ learnerId: rec.data.learnerId, n: rec.data.n, etag: rec.etag }));
  reviews.mark(list, reviewed);
  if (reviews.blocked && !$('#note-storage')) ui.notes.append(storageNote());
  const text = `Marked ${pl(list.length, 'attempt')} as ${reviewed ? 'reviewed' : 'not reviewed'}.`;
  renderList(); bar.msg.replaceChildren(ic('check'), text); announce(text);
}

// ---------- Dialogs ----------
function closeSheet() { if (sheet) sheet.close(); }
function openSheet(render) {
  closeSheet();
  const opener = document.activeElement; const openerId = opener && opener.dataset ? opener.dataset.fid : null;
  const box = h('div', { class: 'sheet as-sheet', role: 'dialog', 'aria-modal': 'true', tabindex: '-1' });
  const scrim = h('div', { class: 'scrim' }, box);
  const shut = ['#top', '#main', '#sel'].map((s) => $(s));
  const s = { box, locked: false };
  const onKey = (ev) => {
    if (ev.key === 'Escape' && !s.locked) { ev.preventDefault(); s.close(); }
    else if (ev.key === 'Tab') {
      const f = [...box.querySelectorAll('button, input, [tabindex]')].filter((n) => !n.disabled && n.tabIndex >= 0 && n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0]; const last = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === first || document.activeElement === box)) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    }
  };
  s.redraw = () => { const k = fid(); box.replaceChildren(h('div', { class: 'handle', 'aria-hidden': 'true' }), ...render(s).filter(Boolean)); box.setAttribute('aria-labelledby', box.querySelector('h2').id); refocus(k); };
  s.close = () => {
    scrim.remove(); document.removeEventListener('keydown', onKey, true); document.body.classList.remove('as-lock'); shut.forEach((n) => { n.inert = false; }); sheet = null;
    const back = (opener && opener.isConnected ? opener : openerId && document.querySelector(`[data-fid="${CSS.escape(openerId)}"]`)) || $('h1');
    if (back) back.focus();
  };
  scrim.addEventListener('mousedown', (ev) => { if (ev.target === scrim && !s.locked) s.close(); });
  document.addEventListener('keydown', onKey, true); $('#dialog').append(scrim); document.body.classList.add('as-lock'); shut.forEach((n) => { n.inert = true; });
  sheet = s; s.redraw(); (box.querySelector('[data-autofocus]') || box).focus();
  return s;
}

function confirmClose() {
  const n = counts.open; if (!n) return;
  const st = { busy: false, err: '' };
  openSheet((sh) => [
    h('h2', { id: 'cc-h' }, 'Close all active attempts?'),
    h('p', null, `This affects ${pl(n, 'open attempt')}.`),
    h('p', null, 'Each one is submitted from its latest saved answers and then marked. Only answers already saved can be included. Learners do not get a replacement attempt.'),
    st.err ? h('p', { class: 'msg err', role: 'alert' }, ic('error'), st.err) : null,
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn danger', 'aria-busy': st.busy ? 'true' : null, 'data-fid': 'cc-go', onclick: () => runClose(st, sh) }, st.busy ? 'Closing' : 'Close all active attempts'),
      h('button', { type: 'button', class: 'btn secondary', 'data-autofocus': '', 'data-fid': 'cc-cancel', disabled: st.busy, onclick: sh.close }, 'Cancel'))]);
}
async function runClose(st, sh) {
  if (st.busy) return;
  st.busy = true; st.err = ''; sh.locked = true; sh.redraw(); announce('Closing active attempts');
  const settled = {}; for (const [k, v] of S.cache) if (k.startsWith('attempt/') && !isOpen(v.data)) settled[k] = v.etag;
  const r = await api('assessor-close-all', { settled });
  sh.locked = false;
  if (r.status === 401 && r.data.error === 'auth') return sessionEnded();
  if (r.status !== 200 || !r.data.ok) { st.busy = false; st.err = r.status === 0 ? NET : r.data.message || 'The attempts could not be closed. Select Close all active attempts to try again.'; sh.redraw(); return; }
  sh.close(); S.closeResult = r.data.closed;
  announce(r.data.closed ? `Closed ${pl(r.data.closed, 'attempt')}.` : 'No attempts were closed.');
  renderClose(); await refresh(); renderClose(); if (!document.activeElement || document.activeElement === document.body || document.activeElement.disabled) ui.closeRes.focus();
}

// ---------- Export sheet ----------
function radioGroup(labelId, items, value, onPick, cls, fidPrefix) {
  const g = h('div', { role: 'radiogroup', 'aria-labelledby': labelId, class: cls });
  const on = items.filter((i) => !i.disabled); const tabbable = (items.find((i) => i.v === value && !i.disabled) || on[0] || {}).v;
  for (const it of items) {
    g.append(h('button', { type: 'button', role: 'radio', class: it.cls || null, 'aria-checked': String(it.v === value), tabindex: it.v === tabbable ? '0' : '-1', disabled: it.disabled, 'data-fid': fidPrefix + it.v,
      onclick: () => onPick(it.v),
      onkeydown(ev) {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d || !on.length) return;
        ev.preventDefault(); const i = on.findIndex((x) => x.v === it.v); onPick(on[(i + d + on.length) % on.length].v);
      } }, ...it.kids));
  }
  return g;
}

function openExport(scope, target) {
  const ex = { format: 'csv', scope, target, includeOpen: false, busy: false, done: '', error: false };
  const all = allAttempts();
  const att = scope === 'attempt' ? all.find((a) => attemptKey(a) === target) : null;
  const who = scope === 'learner' ? (learners.find((L) => L.id === target) || {}).name : att ? (learners.find((L) => L.id === att.learnerId) || {}).name : '';
  openSheet((sh) => {
    const forced = scope === 'attempt' && att && isOpen(att);
    const pick = (sc) => pickAttempts(all, sc, target, ex.includeOpen, S.selected);
    const cur = pick(ex.scope);
    const opt = (v, title, desc, disabled) => ({ v, disabled, cls: 'choice', kids: [h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, h('span', { class: 'as-cht' }, title), h('span', { class: 'as-chd' }, disabled ? `${desc} Unavailable.` : desc))] });
    const scopes = [];
    if (scope === 'learner' || scope === 'attempt') scopes.push(opt(scope, scope === 'learner' ? `This learner: ${who}` : `This attempt: ${who}, attempt ${att ? att.n : ''}`, pl(pick(scope).kept.length, 'attempt') + ' in the file.'));
    scopes.push(opt('all', 'All records', pl(pick('all').kept.length, 'attempt') + ' in the file.'), opt('selected', 'Selected records', S.selected.size ? pl(pick('selected').kept.length, 'attempt') + ' in the file.' : 'Select attempts in the list first.', S.selected.size === 0));
    const set = (k, v) => { if (ex.busy) return; ex[k] = v; ex.done = ''; ex.error = false; sh.redraw(); };
    const fmts = ['csv', 'docx', 'pdf'].map((f) => ({ v: f, kids: [f.toUpperCase()] }));
    const help = { csv: 'One row per attempt.', docx: 'Attempts grouped under each learner.', pdf: 'Attempts grouped under each learner. Letters the PDF font lacks print as the plain letter or a question mark.' }[ex.format];
    const ok = cur.kept.length > 0;
    return [
      h('h2', { id: 'ex-h' }, 'Export results'),
      h('div', { class: 'field' }, h('div', { class: 'lbl', id: 'ex-f' }, 'Format'), radioGroup('ex-f', fmts, ex.format, (v) => set('format', v), 'seg', 'fmt:'), h('p', { class: 'as-fmthelp' }, help)),
      h('div', { class: 'field' }, h('div', { class: 'lbl', id: 'ex-s' }, 'What to export'), radioGroup('ex-s', scopes, ex.scope, (v) => set('scope', v), null, 'scope:')),
      h('div', { class: 'field' }, h('button', { type: 'button', role: 'checkbox', class: 'choice sq', 'aria-checked': String(forced || ex.includeOpen), disabled: forced || ex.busy, 'data-fid': 'inc-open', onclick: () => set('includeOpen', !ex.includeOpen) },
        h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', null, h('span', { class: 'as-cht' }, 'Include open attempts'), h('span', { class: 'as-chd' }, forced ? 'Included because this attempt is open. It is labelled Open, not submitted.' : 'Open attempts are labelled Open, not submitted.')))),
      ok ? h('p', { class: 'as-sumline' }, `The file will hold ${pl(cur.kept.length, 'attempt')} from ${pl(cur.learners, 'learner')}.`) : h('p', { class: 'msg warn as-sumline', role: 'status' }, ic('warning'), 'Nothing to export with these choices. Choose another scope or include open attempts.'),
      cur.leftOut ? h('p', { class: 'msg warn' }, ic('warning'), `${pl(cur.leftOut, 'open attempt')} left out. Select Include open attempts to add ${cur.leftOut === 1 ? 'it' : 'them'}.`) : null,
      ex.error ? h('p', { class: 'msg err', role: 'alert' }, ic('error'), 'The file could not be prepared. Reload the page, then select Download again.') : null,
      ex.done ? h('p', { class: 'msg ok as-done', role: 'status' }, h('span', { class: 'stamp' }, ic('check'), 'Downloaded'), ex.done) : null,
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn', 'data-autofocus': '', 'data-fid': 'ex-go', 'aria-busy': ex.busy ? 'true' : null, disabled: !ok, onclick: () => runExport(ex, sh) },
          ic('download'), h('span', null, ex.busy ? 'Preparing file' : `Download ${ex.format.toUpperCase()}`), !ok ? h('span', { class: 'unav' }, 'Unavailable') : null),
        h('button', { type: 'button', class: 'btn secondary', 'data-fid': 'ex-close', disabled: ex.busy, onclick: sh.close }, 'Close')),
    ];
  });
}

async function runExport(ex, sh) {
  if (ex.busy) return;
  ex.busy = true; ex.done = ''; ex.error = false; sh.locked = true; sh.redraw();
  try {
    const mod = await import('./vendor/exports.js?v=1'); const now = new Date();
    const model = mod.buildModel({ learners, attempts: allAttempts(), scope: ex.scope, includeOpen: ex.includeOpen, selected: S.selected, target: ex.target, now });
    const data = ex.format === 'csv' ? mod.buildCsv(model.rows) : ex.format === 'docx' ? mod.buildDocx(model) : mod.buildPdf(model);
    const name = mod.exportFileName(ex.format, now); const url = URL.createObjectURL(new Blob([data], { type: MIME[ex.format] }));
    const a = h('a', { href: url, download: name, class: 'sr-only' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
    ex.done = name; announce(`Downloaded ${name}.`);
  } catch { ex.error = true; announce('The file could not be prepared.'); }
  ex.busy = false; sh.locked = false; if (sheet === sh) sh.redraw();
}

// ---------- Start ----------
function init() {
  reviews = createReviews(() => window.localStorage);
  $('#logo').replaceChildren(art(logo(32, '')));
  buildSelBar();
  if (hasHint()) showDashboard(); else showLogin();
}
if (typeof document !== 'undefined' && document.getElementById('app')) init();
