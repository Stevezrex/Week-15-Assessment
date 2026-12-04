// Original SVG art for the Week 15 lead desk shift: line icons, the logo mark, the pin, clay objects and
// clay figurine characters. Everything is drawn here. Strings only, no DOM, no external files, no inline styles.
let n = 0;
const NS = 'xmlns="http://www.w3.org/2000/svg"';
const hexv = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const x = hexv(a), y = hexv(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lt = (c, t = .3) => mix(c, '#ffffff', t);
const dk = (c, t = .3) => mix(c, '#000000', t);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const aria = (label) => (label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true" focusable="false"');
const grad = (id, c, cx = '.32', cy = '.25', r = '.9') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${lt(c, .34)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${dk(c, .26)}"/></radialGradient>`;
const lin = (id, c1, c2, x2 = '1', y2 = '1') => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
const blur = (id, s = 3) => `<filter id="${id}" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
const shadow = (id, cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2B1B3D" opacity=".22" filter="url(#${id})"/>`;
const svg = (vb, w, h, label, defs, body) => `<svg ${NS} viewBox="${vb}" width="${w}" height="${h}" ${aria(label)}><defs>${defs}</defs>${body}</svg>`;

// ---------- Line icons: 24 px, 2 px stroke, colour from CSS `color` ----------
const I = {
  inbox: '<path d="M3 13l2.4-7.2A2 2 0 0 1 7.3 4.4h9.4a2 2 0 0 1 1.9 1.4L21 13"/><path d="M3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5h-5.2l-1.3 2.5h-5L8.2 13z"/>',
  lead: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="10.5" r="2.2"/><path d="M5.6 16.2c.6-1.8 1.9-2.7 3.4-2.7s2.8.9 3.4 2.7"/><path d="M15 9.5h3.5M15 13h3.5"/>',
  tracker: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9.5h18M3 14.5h18M9.5 9.5v10"/>',
  board: '<rect x="3" y="4" width="5" height="16" rx="1.6"/><rect x="9.5" y="4" width="5" height="10" rx="1.6"/><rect x="16" y="4" width="5" height="13" rx="1.6"/>',
  reference: '<path d="M5 5.2A2.2 2.2 0 0 1 7.2 3H19v14.5H7.2A2.2 2.2 0 0 0 5 19.7z"/><path d="M5 19.7A2.2 2.2 0 0 0 7.2 21.9H19v-4.4"/><path d="M9 7.5h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.6a2.7 2.7 0 1 1 3.8 2.4c-.8.4-1.2 1-1.2 1.8"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4.6h4.6"/>',
  checklist: '<path d="M9.5 6h10.5M9.5 12h10.5M9.5 18h10.5"/><path d="M3.5 6l1.3 1.3L7 5M3.5 12l1.3 1.3L7 11M3.5 18l1.3 1.3L7 17"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  phone: '<path d="M5.2 4h3.6l1.5 3.9-2 1.4a11.2 11.2 0 0 0 5.4 5.4l1.4-2 3.9 1.5v3.6a2 2 0 0 1-2 2A15.5 15.5 0 0 1 3.2 6a2 2 0 0 1 2-2z"/>',
  chat: '<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7.6l-4.4 3.5V17H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.6 7.2l8.4 6 8.4-6"/>',
  check: '<path d="M4.5 12.6l5 5 10-11"/>',
  flag: '<path d="M5.5 21V4"/><path d="M5.5 4.5h11.2l-2.2 3.8 2.2 3.8H5.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.3 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/>',
  filter: '<path d="M3.5 5h17l-6.6 8v5.8l-3.8 1.8V13z"/>',
  warning: '<path d="M12 3.6L21.4 20H2.6z"/><path d="M12 10v4.4"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/>',
  error: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r=".7" fill="currentColor"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevronLeft: '<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  chevronRight: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  chevronDown: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v4.6h-4.6"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M4.5 19.5h15"/>',
  logout: '<path d="M10 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H10"/><path d="M15 8l4 4-4 4M19 12H9"/>',
  sortUp: '<path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/>',
  sortDown: '<path d="M12 5v13M6.5 12.5L12 18l5.5-5.5"/>',
  cloudOff: '<path d="M7.5 18h9.8a3.4 3.4 0 0 0 .9-6.7 5.5 5.5 0 0 0-9.4-1.8A4.3 4.3 0 0 0 7.500 18z"/><path d="M4 4l16 16"/>',
  user: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.9-3.6 3.8-5.5 7.5-5.5s6.6 1.9 7.5 5.5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
};
export function icon(name, label) {
  const body = I[name] || '<circle cx="12" cy="12" r="8"/>';
  return `<svg ${NS} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${aria(label)}>${body}</svg>`;
}

// ---------- Logo mark, seal and pin ----------

export function logo(size = 32, label) {
  const u = 'l' + ++n;
  const defs = grad(u + 'a', '#E9EEF3', '.3', '.25', '.95') + lin(u + 'b', '#B7C1CC', '#F7F9FB') + blur(u + 'f', 1.6);
  const body = `<ellipse cx="33" cy="60" rx="20" ry="3" fill="#2B1B3D" opacity=".2" filter="url(#${u}f)"/>
<circle cx="32" cy="29" r="26" fill="url(#${u}a)" stroke="#6B5F7C" stroke-width="1.5"/>
<circle cx="32" cy="29" r="19" fill="none" stroke="#14706C" stroke-width="3.2"/>
<circle cx="32" cy="29" r="15.2" fill="url(#${u}b)"/>
<path d="M24.5 29.5l5.6 5.6 10.4-11.6" fill="none" stroke="#14706C" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M14 55.5h36" stroke="#6B5F7C" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="14" cy="55.5" r="3" fill="#F2A900" stroke="#6B5F7C" stroke-width="1.2"/><circle cx="32" cy="55.5" r="3" fill="#F2A900" stroke="#6B5F7C" stroke-width="1.2"/><circle cx="50" cy="55.5" r="3" fill="#F2A900" stroke="#6B5F7C" stroke-width="1.2"/>`;
  return svg('0 0 64 64', size, size, label, defs, body);
}

export function pin(size = 28) {
  const u = 'p' + ++n;
  const defs = grad(u + 'a', '#F2A900', '.32', '.28', '.8') + lin(u + 'b', '#8E98A3', '#E3E9EE', '1', '0') + blur(u + 'f', 1.4);
  const body = `<ellipse cx="17" cy="34" rx="7" ry="2" fill="#2B1B3D" opacity=".28" filter="url(#${u}f)"/>
<path d="M13.3 17.5l.7 15.4 1.3.9 1.3-.9.7-15.4z" fill="url(#${u}b)" stroke="#6B5F7C" stroke-width=".7"/>
<ellipse cx="15" cy="17.6" rx="8.6" ry="2.5" fill="#B88100"/>
<circle cx="15" cy="9.5" r="8.5" fill="url(#${u}a)" stroke="#B88100" stroke-width="1"/>
<ellipse cx="11.6" cy="6.4" rx="3.4" ry="2.1" fill="#fff" opacity=".5" transform="rotate(-30 11.6 6.4)"/>`;
  return svg('0 0 30 36', size * 30 / 36, size, null, defs, body);
}

// ---------- Clay objects ----------
export function clay(name, size = 128, label) {
  const u = 'c' + ++n; const f = u + 'f';
  let defs = blur(f, 3.4); let body;
  const sh = (cx, cy, rx, ry) => shadow(f, cx, cy, rx, ry);
  if (name === 'phone') {
    defs += lin(u + 'a', '#6E5E82', '#2B1B3D') + lin(u + 'b', '#F7F9FB', '#D2DAE2') + grad(u + 'c', '#14706C');
    body = `${sh(84, 148, 38, 6)}
<rect x="50" y="14" width="58" height="126" rx="15" fill="url(#${u}a)"/>
<rect x="50.8" y="14.8" width="56.4" height="124.4" rx="14.4" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.4"/>
<rect x="56.5" y="25" width="45" height="102" rx="9" fill="url(#${u}b)"/>
<rect x="70" y="19" width="18" height="3.4" rx="1.7" fill="#0F0818" opacity=".6"/>
<rect x="62" y="38" width="26" height="14" rx="7" fill="#fff" stroke="#6B5F7C" stroke-opacity=".5"/><path d="M66 52l-3 5 7-3z" fill="#fff"/>
<rect x="70" y="60" width="26" height="14" rx="7" fill="url(#${u}c)"/><path d="M92 74l3 5-7-3z" fill="#14706C"/>
<rect x="62" y="82" width="20" height="12" rx="6" fill="#fff" stroke="#6B5F7C" stroke-opacity=".5"/>
<path d="M76 106l4 4 8-9" fill="none" stroke="#17693A" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
<rect x="71" y="120" width="16" height="3" rx="1.5" fill="#5A4B6B" opacity=".6"/>`;
  } else if (name === 'notebook') {
    defs += lin(u + 'a', '#FFFFFF', '#E3E9EE') + grad(u + 'b', '#F2A900', '.3', '.2', .9) + grad(u + 'c', '#14706C');
    const lines = [58, 72, 86, 100, 114].map((y) => `<path d="M46 ${y}h72" stroke="#6B5F7C" stroke-opacity=".35" stroke-width="1.4"/>`).join('');
    const rings = Array.from({ length: 6 }, (_, i) => `<rect x="${44 + i * 14}" y="14" width="6" height="16" rx="3" fill="#8D97A3" stroke="#5A4B6B" stroke-width="1"/>`).join('');
    body = `${sh(84, 148, 48, 6)}
<g transform="rotate(-4 80 80)"><rect x="40" y="24" width="88" height="116" rx="8" fill="#B9C3CD" transform="translate(5 5)"/>
<rect x="40" y="24" width="88" height="116" rx="8" fill="url(#${u}a)" stroke="#6B5F7C" stroke-opacity=".5"/>
<path d="M54 36v96" stroke="#B3261E" stroke-opacity=".45" stroke-width="1.4"/>${lines}${rings}
<path d="M64 46h40" stroke="#2B1B3D" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>
<g transform="rotate(-38 96 118)"><rect x="52" y="111" width="82" height="13" rx="3" fill="url(#${u}b)"/><rect x="52" y="111" width="82" height="4.4" rx="2" fill="#fff" opacity=".35"/>
<path d="M134 111l16 6.500-16 6.500z" fill="#E7C79A"/><path d="M145 114.500l5 2-5 2z" fill="#2B1B3D"/><rect x="44" y="111" width="10" height="13" rx="3" fill="#B3261E"/><rect x="52" y="111" width="3" height="13" fill="#8D97A3"/></g>`;
  } else if (name === 'stamp') {
    defs += grad(u + 'a', '#F2A900', '.32', '.25', '.9') + grad(u + 'b', '#14706C') + lin(u + 'c', '#FFFFFF', '#DDE4EA');
    body = `${sh(82, 148, 52, 7)}
<rect x="22" y="124" width="116" height="20" rx="5" fill="url(#${u}c)" stroke="#6B5F7C" stroke-opacity=".5"/>
<path d="M62 134l6 6 14-14" fill="none" stroke="#17693A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><rect x="92" y="130" width="34" height="3" rx="1.500" fill="#17693A" opacity=".5"/><rect x="92" y="136" width="24" height="3" rx="1.500" fill="#17693A" opacity=".5"/>
<rect x="44" y="94" width="72" height="32" rx="9" fill="url(#${u}b)"/><rect x="44" y="94" width="72" height="9" rx="4.500" fill="#fff" opacity=".22"/>
<rect x="66" y="58" width="28" height="42" rx="10" fill="url(#${u}a)"/>
<circle cx="80" cy="44" r="23" fill="url(#${u}a)"/><ellipse cx="72" cy="35" rx="9" ry="6" fill="#fff" opacity=".45" transform="rotate(-30 72 35)"/>`;
  } else {
    defs += grad(u + 'a', '#8A5A3C') + grad(u + 'b', '#B27A55') + grad(u + 'c', '#14706C') + grad(u + 'd', '#F2A900');
    const fing = [0, 1, 2, 3].map((i) => `<rect x="${63 + i * 10}" y="${58 + (i === 1 || i === 2 ? -3 : 0)}" width="11" height="33" rx="5.500" fill="url(#${u}b)" stroke="#6E4630" stroke-opacity=".55" stroke-width="1.300" transform="rotate(${-12 + i * 3} ${68 + i * 10} 76)"/>`).join('');
    body = `${sh(80, 122, 56, 6)}
<rect x="2" y="56" width="42" height="48" rx="10" fill="url(#${u}c)" stroke="#0E4F4C" stroke-width="1.600" transform="rotate(-6 23 80)"/><rect x="2" y="56" width="10" height="48" rx="5" fill="#fff" opacity=".18" transform="rotate(-6 23 80)"/>
<rect x="116" y="56" width="42" height="48" rx="10" fill="url(#${u}d)" stroke="#B88100" stroke-width="1.600" transform="rotate(6 137 80)"/><rect x="116" y="56" width="10" height="48" rx="5" fill="#fff" opacity=".25" transform="rotate(6 137 80)"/>
<ellipse cx="62" cy="82" rx="30" ry="22" fill="url(#${u}a)" stroke="#5E3A26" stroke-opacity=".55" stroke-width="1.300"/>
<ellipse cx="98" cy="82" rx="30" ry="22" fill="url(#${u}b)" stroke="#6E4630" stroke-opacity=".55" stroke-width="1.300"/>
${fing}
<ellipse cx="62" cy="64" rx="20" ry="7.500" fill="url(#${u}a)" stroke="#5E3A26" stroke-opacity=".55" stroke-width="1.300" transform="rotate(14 62 64)"/>
<path d="M44 72q12-12 32-6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/>`;
  }
  return svg('0 0 160 160', size, size, label, defs, body);
}

// ---------- Characters ----------
const INK = '#2B1B3D'; const TEAL = '#14706C'; const LEAF = '#17693A'; const BRICK = '#B3261E'; const BRONZE = '#7A5200'; const GOLD = '#F2A900'; const ROSE = '#9B3F6B';
const PEOPLE = {
  L1: { name: 'Folake Adeyemi', skin: '#8A5A3C', hair: '#1E1522', cloth: TEAL, ex: ['neutral', 'pleased'] },
  L2: { name: 'Chidi Nwosu', skin: '#6E4430', hair: '#1E1522', cloth: LEAF, ex: ['neutral', 'pleased'] },
  L3: { name: 'H. Ibrahim', skin: '#9A90A8', hair: '#1E1522', cloth: '#6F6580', ex: ['neutral'] },
  L4: { name: 'Tamuno Briggs', skin: '#7B4B33', hair: '#1E1522', cloth: BRICK, ex: ['neutral', 'concerned'] },
  L5: { name: 'Emeka Obi', skin: '#5B3626', hair: '#1E1522', cloth: BRONZE, ex: ['neutral'] },
  L6: { name: 'Segun Balogun', skin: '#6A4130', hair: '#1E1522', cloth: GOLD, ex: ['neutral'] },
  L7: { name: 'Kehinde Taylor', skin: '#8F5E41', hair: '#1E1522', cloth: INK, ex: ['neutral', 'pleased'] },
  L8: { name: 'Ngozi Eze', skin: '#7A4A34', hair: '#1E1522', cloth: ROSE, ex: ['neutral'] },
};

const limb = (d, w, c) => `<path d="${d}" fill="none" stroke="${dk(c, .28)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" transform="translate(1.4 1.6)"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w - 1}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="${(w * .3).toFixed(1)}" stroke-linecap="round" transform="translate(-2 -2)"/>`;
const MOUTH = '#3A1F28';

function face(ex, hairC) {
  const eye = (x) => `<ellipse cx="${x}" cy="54.500" rx="3.500" ry="4.100" fill="#2A1B22"/><circle cx="${x - 1.100}" cy="53" r="1.100" fill="#fff"/>`;
  const brow = (d) => `<path d="${d}" fill="none" stroke="${hairC}" stroke-width="3.200" stroke-linecap="round"/>`;
  const cheeks = '<circle cx="39" cy="66" r="5.500" fill="#E0796B" opacity=".3"/><circle cx="81" cy="66" r="5.500" fill="#E0796B" opacity=".3"/>';
  const line = (d) => `<path d="${d}" fill="none" stroke="${MOUTH}" stroke-width="2.800" stroke-linecap="round"/>`;
  const nose = '<path d="M58 60.500Q60.500 66.500 64 63" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>';
  let parts;
  if (ex === 'pleased') parts = eye(47) + eye(73) + brow('M41 46Q47 42 53 45') + brow('M67 45Q73 42 79 46') + cheeks + line('M50 71Q60 81 70 71');
  else if (ex === 'concerned') parts = eye(47) + eye(73) + brow('M40.500 50L54 44.500') + brow('M79.500 50L66 44.500') + line('M52.500 76.500Q60 71.500 67.500 76.500');
  else parts = eye(47) + eye(73) + brow('M41 46Q47 43.500 53 45') + brow('M67 45Q73 43.500 79 46') + line('M52 73Q60 75.500 68 73');
  return nose + parts;
}

const HAIR_CAP = (c) => `<path d="M26.500 50C22 24 40 10.500 60 10.500S98 24 93.500 50C90.500 40 84.500 33.500 76 30.500 68 34 52 34 44 30.500 35.500 33.500 29.500 40 26.500 50Z" fill="${c}"/><ellipse cx="46" cy="22" rx="12" ry="5" fill="#fff" opacity=".13" transform="rotate(-22 46 22)"/>`;

const ARMS = {
  down: { L: 'M31 106Q21 128 24 148', R: 'M89 106Q99 128 96 148', hL: [24, 152], hR: [96, 152] },
};

function outfit(id, u, c) {
  const trim = lt(c, .5);
  if (id === 'L8') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M44 97Q60 112 76 97L80 104Q60 124 40 104Z" fill="${lt(c, .5)}" stroke="${dk(c, .3)}" stroke-width="1"/><path d="M60 120V160" stroke="${dk(c, .35)}" stroke-width="1.600" opacity=".6"/><circle cx="48" cy="140" r="2" fill="${lt(c, .45)}"/><circle cx="72" cy="148" r="2" fill="${lt(c, .45)}"/><circle cx="52" cy="128" r="1.600" fill="${lt(c, .45)}"/>`;
  if (id === 'L1') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M44 106H76L78 128Q92 132 92 158Q60 168 28 158Q28 132 42 128Z" fill="#F6F1E7" stroke="#CDBFA6" stroke-width="1.200"/><path d="M45 106L53 94M75 106L67 94" stroke="#F6F1E7" stroke-width="3.200" stroke-linecap="round"/>
<path d="M60 129V128" stroke="#CDBFA6"/><circle cx="52" cy="142" r="2" fill="#E2D6C0"/><circle cx="68" cy="148" r="2.600" fill="#E2D6C0"/><circle cx="61" cy="136" r="1.500" fill="#E2D6C0"/><circle cx="36" cy="122" r="1.600" fill="#F6F1E7"/><circle cx="84" cy="116" r="1.900" fill="#F6F1E7"/><circle cx="30" cy="140" r="1.400" fill="#F6F1E7"/>`;
  if (id === 'L2') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M50 97L60 112 70 97 66 93.500 60 100 54 93.500Z" fill="${trim}" stroke="${dk(c, .3)}" stroke-width="1"/><path d="M60 112V160" stroke="${dk(c, .4)}" stroke-width="1.600" opacity=".7"/><circle cx="60" cy="124" r="1.800" fill="${trim}"/><circle cx="60" cy="140" r="1.800" fill="${trim}"/>`;
  if (id === 'L3') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/><path d="M50 118V146M70 118V146M50 132H70" stroke="#fff" stroke-width="6.500" stroke-linecap="round"/>`;
  if (id === 'L4') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M45 97L58 99.500 59 114 47 106Z" fill="#F3EFE9" stroke="${dk(c, .3)}" stroke-width="1"/><path d="M75 97L62 99.500 61 114 73 106Z" fill="#F3EFE9" stroke="${dk(c, .3)}" stroke-width="1"/>
<path d="M60 112V140" stroke="${GOLD}" stroke-width="4.500" stroke-linecap="round"/><circle cx="60" cy="122" r="1.700" fill="${INK}"/><circle cx="60" cy="132" r="1.700" fill="${INK}"/>`;
  if (id === 'L5') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M44 96L58 98.500 60 112 46 108Z" fill="#F6F2EA" stroke="${dk(c, .3)}" stroke-width="1"/><path d="M76 96L62 98.500 60 112 74 108Z" fill="#F6F2EA" stroke="${dk(c, .3)}" stroke-width="1"/>
<path d="M56 105L64 105 66.500 116 60 150 53.500 116Z" fill="${GOLD}" stroke="#B88100" stroke-width="1"/><path d="M55.500 104h9l-1 6h-7z" fill="#E09A00"/>`;
  if (id === 'L6') return `<path d="M30 100Q60 90 90 100Q98 130 94 158Q60 168 26 158Q22 130 30 100Z" fill="url(#${u}c)"/>
<path d="M45 97L58 99.500 59 113 47 106Z" fill="${lt(c, .5)}" stroke="${dk(c, .3)}" stroke-width="1"/><path d="M75 97L62 99.500 61 113 73 106Z" fill="${lt(c, .5)}" stroke="${dk(c, .3)}" stroke-width="1"/>
<path d="M50 95L60 130 70 95" fill="none" stroke="${INK}" stroke-width="3.400" stroke-linejoin="round" stroke-linecap="round"/><rect x="52" y="128" width="16" height="20" rx="3" fill="#fff" stroke="${INK}" stroke-width="1.600"/><rect x="56" y="125" width="8" height="5" rx="1.500" fill="#8D97A3" stroke="${INK}" stroke-width="1"/>`;
  return `<path d="M26 100Q60 88 94 100Q104 132 100 168Q60 178 20 168Q16 132 26 100Z" fill="url(#${u}c)"/>
<path d="M46 97L60 120 51 132Z" fill="${lt(c, .2)}" opacity=".4"/><path d="M74 97L60 120 69 132Z" fill="${lt(c, .2)}" opacity=".4"/><path d="M60 120V172" stroke="${lt(c, .3)}" stroke-width="1.800" opacity=".6"/><circle cx="55" cy="140" r="2.200" fill="${lt(c, .45)}"/><circle cx="55" cy="156" r="2.200" fill="${lt(c, .45)}"/>
<path d="M36 94Q60 112 84 94Q88 106 80 109Q60 120 40 109Q32 106 36 94Z" fill="url(#${u}d)"/><path d="M65 108L77 107 79 144 66 146Z" fill="url(#${u}d)"/><path d="M66 128L79 126M66 136L79 135" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>`;
}

function hairBack(id, c) {
  if (id === 'L1') return `<ellipse cx="60" cy="36" rx="45" ry="35" fill="${c}"/>`;
  if (id === 'L8') return `<ellipse cx="60" cy="30" rx="44" ry="30" fill="${GOLD}"/>`;
  if (id === 'L7') return `<path d="M60 7C25 7 13 40 17 80c1 22 10 30 18 30V62h50v48c8 0 17-8 18-30 4-40-8-73-43-73z" fill="${c}"/>`;
  return '';
}
function hairFront(id, c) {
  if (id === 'L3') return '';
  if (id === 'L1') return `<path d="M26 52C22 28 38 14 60 14S98 28 94 52C90 40 84 32 74 29 66 33 52 33 46 29 36 32 30 40 26 52Z" fill="${c}"/><ellipse cx="44" cy="24" rx="12" ry="5" fill="#fff" opacity=".13" transform="rotate(-22 44 24)"/>`;
  if (id === 'L7') return `<path d="M26 52C22 26 38 12 60 12S98 26 94 52C88 38 76 30 66 29 54 38 38 40 26 52Z" fill="${c}"/><ellipse cx="44" cy="22" rx="12" ry="5" fill="#fff" opacity=".13" transform="rotate(-22 44 22)"/>`;
  if (id === 'L8') return `<path d="M25 52C20 24 38 8 60 8S100 24 95 52C90 38 82 32 72 30 66 34 52 34 48 30 38 32 30 40 25 52Z" fill="${GOLD}" stroke="#B88100" stroke-width="1"/><path d="M34 20Q60 4 86 20M30 30Q60 12 90 30" fill="none" stroke="#B88100" stroke-width="1.400" opacity=".7"/><ellipse cx="44" cy="19" rx="11" ry="4.500" fill="#fff" opacity=".25" transform="rotate(-22 44 19)"/>`;
  let h = HAIR_CAP(c);
  if (id === 'L5') h += '<ellipse cx="29.500" cy="42" rx="4.500" ry="9" fill="#A9A9B5" opacity=".9"/><ellipse cx="90.500" cy="42" rx="4.500" ry="9" fill="#A9A9B5" opacity=".9"/>';
  return h;
}

function figure(id, ex) {
  const u = 'f' + ++n; const P = PEOPLE[id];
  const sil = id === 'L3';
  const A = ARMS.down; const sleeve = P.cloth; const trouser = '#3B3350';
  const defs = grad(u + 'a', P.skin, '.34', '.28', '.85') + grad(u + 'b', dk(P.skin, .12)) + grad(u + 'c', P.cloth) + grad(u + 'd', id === 'L7' ? TEAL : P.cloth) + blur(u + 'f', 3);
  const hand = (p) => `<circle cx="${p[0]}" cy="${p[1]}" r="8.500" fill="url(#${u}a)"/>`;
  const ears = sil ? '' : `<circle cx="26.500" cy="57" r="6.500" fill="url(#${u}b)"/><circle cx="93.500" cy="57" r="6.500" fill="url(#${u}b)"/>`;
  const glasses = id === 'L4' ? `<g fill="#fff" fill-opacity=".12" stroke="${INK}" stroke-width="2.200"><circle cx="47" cy="54.500" r="10.500"/><circle cx="73" cy="54.500" r="10.500"/></g><path d="M57.500 54.500H62.500M36.500 53L29 51.500M83.500 53L91 51.500" stroke="${INK}" stroke-width="2.200" stroke-linecap="round"/>` : '';
  const body = `${shadow(u + 'f', 62, 195, 36, 5)}
${hairBack(id, P.hair)}
${limb('M48 150L47 184', 17, trouser)}${limb('M72 150L73 184', 17, trouser)}
<ellipse cx="45" cy="188" rx="12" ry="6" fill="#1E1522"/><ellipse cx="75" cy="188" rx="12" ry="6" fill="#1E1522"/><ellipse cx="41.500" cy="185.500" rx="5" ry="2" fill="#fff" opacity=".18"/><ellipse cx="71.500" cy="185.500" rx="5" ry="2" fill="#fff" opacity=".18"/>
${outfit(id, u, P.cloth)}
${limb(A.L, 15, sleeve)}${limb(A.R, 15, sleeve)}${hand(A.hL)}${hand(A.hR)}
<ellipse cx="60" cy="92" rx="11.500" ry="8.500" fill="url(#${u}b)"/>
${ears}<ellipse cx="60" cy="52" rx="34" ry="38" fill="url(#${u}a)"/><ellipse cx="45" cy="30" rx="15" ry="9" fill="#fff" opacity=".2" transform="rotate(-25 45 30)"/>
${sil ? '' : face(ex, P.hair)}${glasses}${hairFront(id, P.hair)}`;
  return { u, defs, body };
}

export function character(id, expression, size = 160, opts = {}) {
  const key = PEOPLE[id] ? id : 'L1'; const P = PEOPLE[key];
  const ex = P.ex.includes(expression) ? expression : P.ex[0];
  const f = figure(key, ex);
  const label = opts.decorative ? null : (opts.label || `${P.name}, ${ex} expression`);
  return svg('0 0 120 200', (size * 0.6).toFixed(1), size, label, f.defs, f.body);
}
