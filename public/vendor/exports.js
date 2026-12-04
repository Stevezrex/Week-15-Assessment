// Export builders for the assessor dashboard: CSV, DOCX and PDF. No third party code and no DOM access.
// assessor.js loads this file with import('./vendor/exports.js?v=1') only when an export is requested.
// The time, score, plural and attempt-picking helpers come from assessor.js, which the page has already loaded.
import { fmtTime, fmtScore, isOpen, pl, p2, byName, pickAttempts } from '../assessor.js';

const TITLE = 'Week 15 lead desk shift: assessor results';
export const OPEN_LABEL = 'Open, not submitted';

// For spreadsheets: a sortable local date and time.
export function csvTime(value) {
  const d = new Date(value);
  return !value || isNaN(d) ? '' : `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}
const statusLabel = (a) => (isOpen(a) ? OPEN_LABEL : a.source === 'assessor' ? 'Closed by assessor' : a.source === 'logout' ? 'Submitted (logged out)' : 'Submitted');
const zoneLabel = (d) => { const m = -d.getTimezoneOffset(); const s = m < 0 ? '-' : '+'; return `UTC${s}${p2(Math.floor(Math.abs(m) / 60))}:${p2(Math.abs(m) % 60)}`; };

export function exportFileName(format, now) {
  return `w15-lead-desk-results-${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}.${format}`;
}

// ----- The model: which attempts go in, grouped under learners -----
// scope: 'all' | 'selected' (selected = attempt keys) | 'learner' (target = learner id) | 'attempt' (target = attempt key). Any other scope means all.
// Open attempts are included only with includeOpen. A single open attempt is included because it was named, and stays labelled open.
export function buildModel({ learners, attempts, scope, includeOpen, selected, target, now }) {
  const byId = new Map(learners.map((l) => [l.id, l]));
  const { kept, leftOut, withOpen } = pickAttempts(attempts, scope, target, includeOpen, selected);
  const groups = new Map();
  for (const a of kept) {
    const l = byId.get(a.learnerId) || { id: a.learnerId, name: 'Unknown learner' };
    if (!groups.has(l.id)) groups.set(l.id, { id: l.id, name: l.name || 'Unnamed learner', email: l.email || '', rows: [] });
    const open = isOpen(a); const scored = !open && Number.isFinite(a.score);
    groups.get(l.id).rows.push({ attempt: a.n, status: statusLabel(a), time: open ? 'Not submitted' : fmtTime(a.submittedAt) || 'Not recorded', score: scored ? fmtScore(a.score) : 'Not marked', csvTime: open ? '' : csvTime(a.submittedAt), csvScore: scored ? fmtScore(a.score) : '', open });
  }
  const list = [...groups.values()].sort((x, y) => byName(x.name, y.name) || (x.id < y.id ? -1 : 1));
  for (const g of list) g.rows.sort((x, y) => x.attempt - y.attempt);
  const rows = list.flatMap((g) => g.rows.map((r) => ({ name: g.name, email: g.email, ...r })));
  const who = list[0] ? list[0].name : (byId.get(target) || {}).name || 'Unknown learner';
  const scopeLabel = scope === 'selected' ? 'Selected records' : scope === 'learner' ? `One learner: ${who}` : scope === 'attempt' ? `One attempt: ${who}${rows[0] ? `, attempt ${rows[0].attempt}` : ''}` : 'All records';
  const counts = { learners: list.length, attempts: rows.length, open: rows.filter((r) => r.open).length, leftOut };
  const lines = [
    `Generated: ${fmtTime(now)} (${zoneLabel(now)})`,
    `Scope: ${scopeLabel}`,
    withOpen ? `Attempts: submitted and open. Open attempts are labelled ${OPEN_LABEL}.` : 'Attempts: submitted only.',
    `Total: ${pl(counts.attempts, 'attempt')} from ${pl(counts.learners, 'learner')}.`,
  ];
  return { title: TITLE, generatedAt: now, scopeLabel, groups: list, rows, counts, lines };
}

// ----- CSV: UTF-8 with a byte order mark, quoted where needed, guarded against spreadsheet formulas -----
const CSV_HEAD = ['Name', 'Email', 'Attempt', 'Status', 'Submission time', 'Score'];
const guard = (s) => (/^[=+\-@\t\r]/.test(s) ? `'${s}` : s);
const csvCell = (v, text) => { let s = String(v == null ? '' : v); if (text) s = guard(s); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function buildCsv(rows) {
  const out = [CSV_HEAD.join(',')];
  for (const r of rows) out.push([r.name, r.email, r.attempt, r.status, r.csvTime, r.csvScore].map((x, i) => csvCell(x, i !== 2 && i !== 5)).join(','));
  return '﻿' + out.join('\r\n') + '\r\n';
}

// ----- ZIP writer: store method, CRC-32 -----
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
const utf8 = (s) => new TextEncoder().encode(s);
export function buildZip(files, now) {
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((Math.max(now.getFullYear(), 1980) - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const parts = []; const central = []; let offset = 0;
  for (const f of files) {
    const name = utf8(f.name); const data = typeof f.data === 'string' ? utf8(f.data) : f.data; const crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint32(42, offset, true);
    parts.push(new Uint8Array(lh.buffer), name, data); central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const cdSize = central.reduce((s, b) => s + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, b) => s + b.length, 0)); let at = 0;
  for (const b of all) { out.set(b, at); at += b.length; }
  return out;
}

// ----- DOCX: the smallest set of parts that Word and LibreOffice open -----
const esc = (s) => String(s)
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
  .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '�')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS_W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const NS_R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const run = (t, o = {}) => `<w:r>${o.bold ? '<w:rPr><w:b/></w:rPr>' : ''}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
const para = (t, style, o = {}) => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${o.keepNext ? '<w:keepNext/>' : ''}</w:pPr>${t === '' ? '' : run(t, o)}</w:p>`;
const COLS = [['Attempt', 1300], ['Status', 2900], ['Submission time', 3200], ['Score', 2238]];
const cell = (t, w, head) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${head ? '<w:shd w:val="clear" w:color="auto" w:fill="E3E9EE"/>' : ''}</w:tcPr>${para(t, 'TableText', { bold: head })}</w:tc>`;
const row = (cells, head) => `<w:tr><w:trPr><w:cantSplit/>${head ? '<w:tblHeader/>' : ''}</w:trPr>${cells.map((t, i) => cell(t, COLS[i][1], head)).join('')}</w:tr>`;
const table = (g) => `<w:tbl><w:tblPr><w:tblStyle w:val="TableGrid"/><w:tblW w:w="9638" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="0" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/></w:tblPr><w:tblGrid>${COLS.map((c) => `<w:gridCol w:w="${c[1]}"/>`).join('')}</w:tblGrid>${row(COLS.map((c) => c[0]), true)}${g.rows.map((r) => row([`Attempt ${r.attempt}`, r.status, r.time, r.score === 'Not marked' ? r.score : `${r.score} out of 100`], false)).join('')}</w:tbl>`;
const field = (code, shown) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>${shown}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;
const style = (id, name, body, type = 'paragraph') => `<w:style w:type="${type}" w:styleId="${id}"><w:name w:val="${name}"/>${body}</w:style>`;
const STYLES = XML + `<w:styles ${NS_W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB" w:eastAsia="en-GB" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
  + '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
  + '<w:style w:type="character" w:default="1" w:styleId="DefaultParagraphFont"><w:name w:val="Default Paragraph Font"/><w:uiPriority w:val="1"/><w:semiHidden/></w:style>'
  + '<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:uiPriority w:val="99"/><w:semiHidden/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>'
  + style('Title', 'Title', '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:after="160"/></w:pPr><w:rPr><w:b/><w:color w:val="2B1B3D"/><w:sz w:val="36"/><w:szCs w:val="36"/></w:rPr>')
  + style('Heading1', 'heading 1', '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="40"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="2B1B3D"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>')
  + style('Meta', 'Meta', '<w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/></w:pPr><w:rPr><w:color w:val="5A4B6B"/></w:rPr>')
  + style('TableText', 'Table text', '<w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="50" w:after="50" w:line="240" w:lineRule="auto"/></w:pPr>')
  + style('Footer', 'footer', '<w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0"/><w:jc w:val="center"/></w:pPr><w:rPr><w:color w:val="5A4B6B"/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr>')
  + style('TableGrid', 'Table Grid', '<w:basedOn w:val="TableNormal"/><w:uiPriority w:val="59"/><w:tblPr><w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="A9B4C0"/>`).join('') + '</w:tblBorders></w:tblPr>', 'table')
  + '</w:styles>';

export function buildDocx(model) {
  const now = model.generatedAt;
  const body = [para(model.title, 'Title'), ...model.lines.map((l) => para(l, 'Meta'))];
  for (const g of model.groups) {
    body.push(para(g.name, 'Heading1'), para(`Email: ${g.email || 'Not recorded'}`, 'Meta', { keepNext: true }), table(g), para('', null));
  }
  const document = XML + `<w:document ${NS_W} ${NS_R}><w:body>${body.join('')}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const footer = XML + `<w:ftr ${NS_W}><w:p><w:pPr><w:pStyle w:val="Footer"/></w:pPr>${run('Page ')}${field('PAGE', '1')}${run(' of ')}${field('NUMPAGES', '1')}</w:p></w:ftr>`;
  const iso = now.toISOString().replace(/\.\d+Z$/, 'Z');
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const rels = (items) => XML + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items.map(([id, type, target]) => `<Relationship Id="${id}" Type="${type}" Target="${target}"/>`).join('')}</Relationships>`;
  const types = XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + ['/word/document.xml|wordprocessingml.document.main', '/word/styles.xml|wordprocessingml.styles', '/word/footer1.xml|wordprocessingml.footer'].map((s) => { const [p, t] = s.split('|'); return `<Override PartName="${p}" ContentType="application/vnd.openxmlformats-officedocument.${t}+xml"/>`; }).join('')
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>';
  const core = XML + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(model.title)}</dc:title><dc:creator>Week 15 lead desk</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${iso}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${iso}</dcterms:modified></cp:coreProperties>`;
  const app = XML + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Week 15 lead desk</Application></Properties>';
  return buildZip([
    { name: '[Content_Types].xml', data: types },
    { name: '_rels/.rels', data: rels([['rId1', `${R}/officeDocument`, 'word/document.xml'], ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['rId3', `${R}/extended-properties`, 'docProps/app.xml']]) },
    { name: 'word/document.xml', data: document },
    { name: 'word/_rels/document.xml.rels', data: rels([['rId1', `${R}/styles`, 'styles.xml'], ['rId2', `${R}/footer`, 'footer1.xml']]) },
    { name: 'word/styles.xml', data: STYLES },
    { name: 'word/footer1.xml', data: footer },
    { name: 'docProps/core.xml', data: core },
    { name: 'docProps/app.xml', data: app },
  ], now);
}

// ----- PDF: A4, Helvetica and Helvetica-Bold with WinAnsiEncoding, written by hand -----
// Glyph widths per 1000 units for codes 32 to 126 (the standard Helvetica metrics).
const HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015,
  667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333,
  556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const HELV_B = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975,
  722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333,
  556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
// Unicode for codes 128 to 159 in WinAnsi (null where WinAnsi has no character).
const CP1252 = [0x20AC, 0, 0x201A, 0x0192, 0x201E, 0x2026, 0x2020, 0x2021, 0x02C6, 0x2030, 0x0160, 0x2039, 0x0152, 0, 0x017D, 0, 0, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2013, 0x2014, 0x02DC, 0x2122, 0x0161, 0x203A, 0x0153, 0, 0x017E, 0x0178];
const WIN = new Map(CP1252.map((u, i) => [u, 128 + i]).filter(([u]) => u));
// Widths for the characters above 126 that are not a plain letter with an accent. Others use 556.
const ODD = { 0xDF: 611, 0xC6: 1000, 0xE6: 889, 0xD8: 778, 0xF8: 611, 0x152: 1000, 0x153: 944, 0xDE: 667, 0xFE: 556, 0xD0: 722, 0xF0: 556, 0xD7: 584, 0xF7: 584, 0xB0: 400, 0xB1: 584, 0xB7: 278, 0xA1: 333, 0xBF: 611, 0x2013: 556, 0x2014: 1000, 0x2018: 222, 0x2019: 222, 0x201C: 333, 0x201D: 333, 0x2022: 350, 0x2026: 1000, 0x2122: 1000, 0xA9: 737, 0xAE: 737, 0xA0: 278, 0xAD: 333 };

// The WinAnsi code for a character, or 63 (a question mark) when WinAnsi has none.
function winCode(ch) {
  const c = ch.codePointAt(0);
  if (c >= 32 && c <= 126) return c;
  if (c >= 160 && c <= 255) return c;
  if (c === 9 || c === 10 || c === 13) return 32;
  if (WIN.has(c)) return WIN.get(c);
  // A letter with a mark that WinAnsi lacks (for example a dot below) prints as the plain letter.
  const base = ch.normalize('NFD')[0];
  return base !== ch && base.codePointAt(0) >= 32 && base.codePointAt(0) <= 255 ? winCode(base) : 63;
}
function codeWidth(code, bold) {
  if (code >= 32 && code <= 126) return (bold ? HELV_B : HELV)[code - 32];
  const u = code >= 128 && code <= 159 ? CP1252[code - 128] : code;
  if (ODD[u]) return ODD[u];
  const base = String.fromCharCode(u).normalize('NFD')[0].charCodeAt(0);
  return base >= 32 && base <= 126 ? (bold ? HELV_B : HELV)[base - 32] : 556;
}
const codes = (s) => Array.from(String(s), winCode);
export const textWidth = (s, bold, size) => codes(s).reduce((w, c) => w + codeWidth(c, bold), 0) * size / 1000;
const pdfStr = (s) => codes(s).map((c) => (c === 40 || c === 41 || c === 92 ? '\\' + String.fromCharCode(c) : c < 32 || c > 126 ? '\\' + c.toString(8).padStart(3, '0') : String.fromCharCode(c))).join('');

// Wraps text to a width using measured widths. A word longer than the line is broken by character.
function wrap(text, bold, size, max) {
  const lines = []; let cur = '';
  const fit = (t) => textWidth(t, bold, size) <= max;
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (fit(next)) { cur = next; continue; }
    if (cur) { lines.push(cur); cur = ''; }
    if (fit(word)) { cur = word; continue; }
    for (const ch of Array.from(word)) { if (fit(cur + ch)) cur += ch; else { lines.push(cur); cur = ch; } }
  }
  if (cur || !lines.length) lines.push(cur);
  return lines;
}
const num = (x) => String(Math.round(x * 100) / 100);

export function buildPdf(model) {
  const W = 595, H = 842, ML = 54, MT = 62, MB = 64, CW = W - ML * 2;
  const INK = '0.169 0.106 0.239', PLUM = '0.353 0.294 0.42', BAND = '0.89 0.914 0.933', RULE = '0.72 0.75 0.78';
  const pages = []; let ops; let y;
  const newPage = () => { ops = []; pages.push(ops); y = H - MT; };
  const put = (x, base, str, bold, size, rgb = INK) => ops.push(`${rgb} rg BT /F${bold ? 2 : 1} ${size} Tf 1 0 0 1 ${num(x)} ${num(base)} Tm (${pdfStr(str)}) Tj ET`);
  const hline = (yy, x1, x2) => ops.push(`${RULE} RG 0.6 w ${num(x1)} ${num(yy)} m ${num(x2)} ${num(yy)} l S`);
  const PC = [[0, 'Attempt', 62], [62, 'Status', 160], [222, 'Submission time', 170], [392, 'Score', 95]];
  const LH = 13.5, SZ = 10.5;
  const cellsOf = (r) => [`Attempt ${r.attempt}`, r.status, r.time, r.score === 'Not marked' ? r.score : `${r.score} out of 100`].map((t, i) => wrap(t, false, SZ, PC[i][2] - 8));
  const rowH = (cs) => Math.max(...cs.map((c) => c.length)) * LH + 9;

  newPage();
  for (const l of wrap(model.title, true, 18, CW)) { put(ML, y - 18, l, true, 18); y -= 23; }
  y -= 4;
  for (const line of model.lines) for (const l of wrap(line, false, SZ, CW)) { put(ML, y - SZ, l, false, SZ, PLUM); y -= LH; }
  y -= 10;

  for (const g of model.groups) {
    let i = 0; let first = true;
    while (i < g.rows.length) {
      const nameL = wrap(first ? g.name : `${g.name} (continued)`, true, 13, CW);
      const mailL = wrap(`Email: ${g.email || 'Not recorded'}`, false, SZ, CW);
      const headH = nameL.length * 17 + mailL.length * LH + 8 + 20;
      const firstRow = cellsOf(g.rows[i]);
      if (y - (headH + rowH(firstRow)) < MB && y < H - MT - 1) newPage();
      for (const l of nameL) { put(ML, y - 13, l, true, 13); y -= 17; }
      for (const l of mailL) { put(ML, y - SZ, l, false, SZ, PLUM); y -= LH; }
      y -= 8;
      ops.push(`${BAND} rg ${num(ML)} ${num(y - 20)} ${CW} 20 re f`);
      for (const [x, label] of PC) put(ML + x + 4, y - 14, label, true, SZ);
      y -= 20;
      let drawn = 0;
      while (i < g.rows.length) {
        const cs = cellsOf(g.rows[i]); const h = rowH(cs);
        if (drawn && y - h < MB) break;
        drawn++;
        cs.forEach((lines, c) => lines.forEach((t, k) => put(ML + PC[c][0] + 4, y - 14 - k * LH, t, false, SZ)));
        y -= h; hline(y, ML, ML + CW); i++;
      }
      first = false;
      if (i < g.rows.length) newPage();
    }
    y -= 14;
  }

  const total = pages.length;
  pages.forEach((p, i) => { const t = `Page ${i + 1} of ${total}`; p.push(`${PLUM} rg BT /F1 9.5 Tf 1 0 0 1 ${num((W - textWidth(t, false, 9.5)) / 2)} 32 Tm (${pdfStr(t)}) Tj ET`); });

  const d = model.generatedAt; const off = -d.getTimezoneOffset();
  const created = `D:${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}${off < 0 ? '-' : '+'}${p2(Math.floor(Math.abs(off) / 60))}'${p2(Math.abs(off) % 60)}'`;
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (en) /ViewerPreferences << /DisplayDocTitle true >> >>',
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${6 + 2 * i} 0 R`).join(' ')}] /Count ${total} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title (${pdfStr(model.title)}) /Producer (Week 15 lead desk) /CreationDate (${created}) >>`,
  ];
  pages.forEach((p, i) => {
    const stream = p.join('\n');
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + 2 * i} 0 R >>`);
    objs.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  let out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'; const at = [];
  objs.forEach((o, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
