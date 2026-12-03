'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const GLYPHS = [...'敕令雷霆玄天罡煞靈鎮神明光乾坤震巽坎離艮兌符籙道法真武太乙紫微星斗日月照臨萬象歸元清淨無為金闕玉京護持經藏妙有虛空寶篆雲章丹書秘錄應化通真'];
const COLORS = ['#f6c855', '#e8553d', '#4fbf8f', '#5aa9e6', '#a77be0'];
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { console.warn('storage', e); } },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const throttle = (fn, ms) => { let last = 0, t; return (...a) => { const now = Date.now(); clearTimeout(t); if (now - last >= ms) { last = now; fn(...a); } else t = setTimeout(() => { last = Date.now(); fn(...a); }, ms - (now - last)); }; };
function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function glyphsFor(seed, n) { let h = hash(seed), s = ''; for (let i = 0; i < n; i++) { s += GLYPHS[h % GLYPHS.length]; h = (Math.imul(h ^ (h >>> 13), 2654435761) + i) >>> 0; } return s; }
function randGlyphs(n) { let s = ''; for (let i = 0; i < n; i++) s += GLYPHS[Math.random() * GLYPHS.length | 0]; return s; }
function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
function setBusy(msg) { $('#loading').hidden = !msg; $('#loadMsg').textContent = msg || ''; }
function bytesToB64(bytes) { let s = ''; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(s); }
function b64ToBytes(b64) { const s = atob(b64.replace(/\s/g, '')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
const utf8ToB64 = str => bytesToB64(new TextEncoder().encode(str));
const b64ToUtf8 = b64 => new TextDecoder().decode(b64ToBytes(b64));
async function pool(items, n, fn) { const q = [...items]; await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await fn(q.shift()); })); }

const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>', chevL: '<path d="M14 6l-6 6 6 6"/>', chevR: '<path d="M10 6l6 6-6 6"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  sync: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1"/><path d="M18.5 3v4.3h-4.3M5.5 21v-4.3h4.3"/>',
  notes: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h7M9 7h3"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  device: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
};
const svgIcon = k => `<svg viewBox="0 0 24 24">${ICON[k]}</svg>`;


ICON.flow = '<path d="M5 12h14M13 6l6 6-6 6"/>';
ICON.up = '<path d="M12 19V5M6 11l6-6 6 6"/>';
ICON.down = '<path d="M12 5v14M6 13l6 6 6-6"/>';
ICON.play = '<path d="M7 5l12 7-12 7z"/>';
ICON.ext = '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>';
ICON.link = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';

/* ════════ config + GitHub (shared with Lumen) ════════ */
const DEF = { owner: '', repo: '', branch: 'main', booksDir: 'books', notesDir: 'annotations', token: '', lumenUrl: '' };
let CFG = Object.assign({}, DEF, (() => { const l = LS.get('lumen.cfg', null); return l ? { owner: l.owner, repo: l.repo, branch: l.branch || 'main', notesDir: l.notesDir || 'annotations', token: l.token } : {}; })(), LS.get('scrip.cfg', {}));
if (!CFG.lumenUrl && /\.github\.io$/i.test(location.hostname)) CFG.lumenUrl = `${location.origin}/LUMEN-ARCHIVE/`;
const clean = p => String(p || '').trim().replace(/^\/+|\/+$/g, '');

const GH = {
  ready: () => !!(CFG.owner && CFG.repo),
  base: () => `https://api.github.com/repos/${encodeURIComponent(CFG.owner)}/${encodeURIComponent(CFG.repo)}`,
  enc: p => p.split('/').map(encodeURIComponent).join('/'),
  async req(url, { method = 'GET', accept = 'application/vnd.github+json', body } = {}) {
    const h = { Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' };
    if (CFG.token) h.Authorization = `Bearer ${CFG.token}`;
    if (body) h['Content-Type'] = 'application/json';
    return fetch(url.startsWith('http') ? url : GH.base() + url, { method, headers: h, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  },
  async fail(r) {
    let m = ''; try { m = (await r.json()).message || ''; } catch {}
    if (r.status === 404) m = 'Not found. Check the repository name, or add a token if it is private.';
    if (r.status === 401) m = 'The token was rejected. Check it in Settings.';
    if (r.status === 403 && /rate limit/i.test(m)) m = 'GitHub rate limit reached. Add a token for higher limits.';
    const e = new Error(m || `GitHub error ${r.status}`); e.status = r.status; throw e;
  },
  async json(url, opts) { const r = await GH.req(url, opts); if (!r.ok) await GH.fail(r); return r.status === 204 ? null : r.json(); },
  async tree() { const d = await GH.json(`/git/trees/${encodeURIComponent(CFG.branch)}?recursive=1`); return d.tree || []; },
  async raw(path) {
    const r = await GH.req(`/contents/${GH.enc(path)}?ref=${encodeURIComponent(CFG.branch)}`, { accept: 'application/vnd.github.raw+json' });
    if (!r.ok) await GH.fail(r); return r.arrayBuffer();
  },
  async getText(path) {
    const r = await GH.req(`/contents/${GH.enc(path)}?ref=${encodeURIComponent(CFG.branch)}`);
    if (r.status === 404) return null; if (!r.ok) await GH.fail(r);
    const d = await r.json();
    const text = d.content ? b64ToUtf8(d.content) : new TextDecoder().decode(await GH.raw(path));
    return { text, sha: d.sha };
  },
  put: (path, b64, message, sha) => GH.json(`/contents/${GH.enc(path)}`, { method: 'PUT', body: { message, content: b64, branch: CFG.branch, ...(sha ? { sha } : {}) } })
};


const canWrite = () => GH.ready() && !!CFG.token;

/* ════════ Chicago notes-bibliography (shared with Lumen) ════════ */
const NT = {
  quote: { label: 'Quote', g: '引' }, para: { label: 'Paraphrase', g: '述' }, idea: { label: 'Idea', g: '思' },
  question: { label: 'Question', g: '問' }, counter: { label: 'Counter', g: '駁' }, summary: { label: 'Summary', g: '要' }
};
const NT_ORDER = Object.keys(NT);
const ntOf = a => NT[a.nt] ? a.nt : (a.type === 'note' ? 'idea' : 'quote');
const STATUS = { toread: 'To read', skim: 'Skimmed', read: 'Read', deep: 'Deep read', aside: 'Set aside' };
/* names */
function splitName(str) {
  str = String(str || '').trim(); if (!str) return null;
  if (str.includes(',')) { const [f, ...g] = str.split(','); return { family: f.trim(), given: g.join(',').trim() }; }
  const t = str.split(/\s+/); if (t.length === 1) return { family: t[0], given: '' };
  return { family: t.pop(), given: t.join(' ') };
}
const parseNames = txt => String(txt || '').split(/\n+/).map(splitName).filter(Boolean);
const namesText = list => (list || []).map(p => p.given ? `${p.family}, ${p.given}` : p.family).join('\n');

/* Chicago notes-bibliography (18th ed.) */
const CH = {
  full: p => [p.given, p.family].filter(Boolean).join(' '),
  inv: p => p.given ? `${p.family}, ${p.given}` : p.family,
  noteNames(L) { if (!L.length) return ''; if (L.length === 1) return CH.full(L[0]); if (L.length === 2) return `${CH.full(L[0])} and ${CH.full(L[1])}`; return `${CH.full(L[0])} et al.`; },
  bibNames(L) {
    if (!L.length) return '';
    const n = (L.length > 6 ? L.slice(0, 3) : L).map((p, i) => i ? CH.full(p) : CH.inv(p));
    if (L.length > 6) return n.join(', ') + ', et al.';
    if (n.length === 1) return n[0]; if (n.length === 2) return `${n[0]}, and ${n[1]}`;
    return n.slice(0, -1).join(', ') + ', and ' + n[n.length - 1];
  },
  shortNames(L) { if (!L.length) return ''; if (L.length === 1) return L[0].family; if (L.length === 2) return `${L[0].family} and ${L[1].family}`; return `${L[0].family} et al.`; },
  andList: L => L.length < 2 ? (L[0] ? CH.full(L[0]) : '') : L.length === 2 ? `${CH.full(L[0])} and ${CH.full(L[1])}` : L.slice(0, -1).map(CH.full).join(', ') + ', and ' + CH.full(L[L.length - 1])
};
const it = x => `<i>${esc(x)}</i>`, qt = x => `“${esc(String(x).replace(/[“"](.*?)[”"]/g, '‘$1’'))}”`;
const joinC = arr => arr.filter(Boolean).reduce((acc, x) => !acc ? x : /[?!]’?”$/.test(acc) ? acc + ' ' + x : acc.endsWith('”') ? acc.slice(0, -1) + ',” ' + x : acc + ', ' + x, '');
const joinP = arr => arr.filter(Boolean).reduce((acc, x) => !acc ? x : acc.endsWith('”') ? (/[.?!]”$/.test(acc) ? acc : acc.slice(0, -1) + '.”') + ' ' + x : (/[.?!]$/.test(acc) ? acc + ' ' + x : acc + '. ' + x), '');
const endP = x => !x ? '' : x.endsWith('”') ? (/[.?!]”$/.test(x) ? x : x.slice(0, -1) + '.”') : /[.?!]$/.test(x) ? x : x + '.';
function srcBits(s, fallbackTitle) {
  s = s || {};
  const A = s.authors || [], E = s.editors || [], chap = s.type === 'chapter';
  const names = A.length ? A : (!chap && E.length ? E : []), eds = !A.length && !chap && E.length > 0;
  const title = (s.title || fallbackTitle || 'Untitled').trim();
  const T = s.subtitle ? `${title}: ${s.subtitle}` : title;
  const SW = /^(a|an|the|of|to|and|or|in|on|for|with|at|by|from)$/i;
  let words = title.split(':')[0].trim().split(/\s+/);
  if (words.length > 5) { words = words.slice(0, 4); while (words.length > 1 && SW.test(words[words.length - 1])) words.pop(); }
  const shortT = (s.shortTitle || '').trim() || words.join(' ');
  const pages = (s.pages || '').replace(/\s*-+\s*/g, '–');
  return { names, eds, nEd: E.length > 1 ? 'eds.' : 'ed.', E, T, shortT, pages, type: s.type || 'book', pubYear: [s.publisher, s.year].filter(Boolean).map(esc).join(', ') };
}
function chicagoNote(s, page, fallbackTitle) {
  const b = srcBits(s, fallbackTitle); s = s || {};
  let A = esc(CH.noteNames(b.names)); if (A && b.eds) A += ', ' + b.nEd;
  const pg = page ? esc(String(page)) : '';
  switch (b.type) {
    case 'article': return endP(joinC([A, qt(b.T), [s.container ? it(s.container) : '', s.volume ? esc(s.volume) : '', s.issue ? `no. ${esc(s.issue)}` : ''].filter(Boolean).join(' ').replace(/ no\./, ', no.') + (s.year ? ` (${esc(s.year)})` : '') + (pg ? `: ${pg}` : ''), s.doi ? `https://doi.org/${esc(s.doi)}` : s.url ? esc(s.url) : '']));
    case 'chapter': return endP(joinC([A, qt(b.T), s.container ? 'in ' + it(s.container) : '']) + (b.E.length ? `, ed. ${esc(CH.andList(b.E))}` : '') + (b.pubYear ? ` (${b.pubYear})` : '') + (pg ? `, ${pg}` : ''));
    case 'thesis': return endP(joinC([A, qt(b.T)]) + ` (${[esc(s.degree || 'PhD diss.'), esc(s.publisher || ''), esc(s.year || '')].filter(Boolean).join(', ')})` + (pg ? `, ${pg}` : ''));
    case 'web': return endP(joinC([A, qt(b.T), esc(s.container || ''), esc(s.year || ''), esc(s.url || '')]));
    default: return endP(joinC([A, it(b.T) + (s.edition ? `, ${esc(s.edition)} ed.` : '')]) + (b.pubYear ? ` (${b.pubYear})` : '') + (pg ? `, ${pg}` : ''));
  }
}
function chicagoShort(s, page, fallbackTitle) {
  const b = srcBits(s, fallbackTitle);
  const t = b.type === 'book' ? it(b.shortT) : qt(b.shortT);
  return endP(joinC([esc(CH.shortNames(b.names)), t, page ? esc(String(page)) : '']));
}
function chicagoBib(s, fallbackTitle) {
  const b = srcBits(s, fallbackTitle); s = s || {};
  let A = esc(CH.bibNames(b.names)); if (A && b.eds) A += ', ' + b.nEd;
  switch (b.type) {
    case 'article': return endP(joinP([A, qt(b.T), [s.container ? it(s.container) : '', s.volume ? esc(s.volume) : '', s.issue ? `no. ${esc(s.issue)}` : ''].filter(Boolean).join(' ').replace(/ no\./, ', no.') + (s.year ? ` (${esc(s.year)})` : '') + (b.pages ? `: ${esc(b.pages)}` : ''), s.doi ? `https://doi.org/${esc(s.doi)}` : s.url ? esc(s.url) : '']));
    case 'chapter': return endP(joinP([A, qt(b.T), (s.container ? 'In ' + it(s.container) : '') + (b.E.length ? `, edited by ${esc(CH.andList(b.E))}` : '') + (b.pages ? `, ${esc(b.pages)}` : ''), b.pubYear]));
    case 'thesis': return endP(joinP([A, qt(b.T), [esc(s.degree || 'PhD diss.'), esc(s.publisher || ''), esc(s.year || '')].filter(Boolean).join(', ')]));
    case 'web': return endP(joinP([A, qt(b.T), esc(s.container || ''), esc(s.year || ''), esc(s.url || '')]));
    default: return endP(joinP([A, it(b.T), s.edition ? `${esc(s.edition)} ed` : '', b.pubYear]));
  }
}
const htmlToText = h => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
const htmlToMd = h => htmlToText(h.replace(/<i>(.*?)<\/i>/g, '*$1*'));
async function copyRich(html, label = 'Copied') {
  const text = htmlToText(html);
  try {
    if (window.ClipboardItem && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
      return toast(label + ' ✦');
    }
  } catch {}
  try { await navigator.clipboard.writeText(text); return toast(label + ' ✦'); } catch {}
  const ta = Object.assign(document.createElement('textarea'), { value: text }); document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast(label + ' ✦'); } catch { toast('Could not copy'); } ta.remove();
}


async function lookupId(raw) {
  const v = String(raw || '').trim();
  const doi = v.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '');
  if (/^10\.\d{4,}\//.test(doi)) {
    const r = await fetch('https://api.crossref.org/works/' + encodeURIComponent(doi)); if (!r.ok) throw new Error('DOI not found');
    const m = (await r.json()).message;
    const map = { 'journal-article': 'article', 'book-chapter': 'chapter', 'book-section': 'chapter', 'proceedings-article': 'chapter', book: 'book', monograph: 'book', 'edited-book': 'book', 'reference-book': 'book', dissertation: 'thesis', 'posted-content': 'web' };
    const nm = L => (L || []).map(a => ({ family: a.family || a.name || '', given: a.given || '' }));
    return { type: map[m.type] || 'article', authors: nm(m.author), editors: nm(m.editor), title: (m.title || [])[0] || '', subtitle: (m.subtitle || [])[0] || '', container: (m['container-title'] || [])[0] || '', publisher: m.publisher || '', year: String(m.issued?.['date-parts']?.[0]?.[0] || ''), volume: m.volume || '', issue: m.issue || '', pages: m.page || '', doi: m.DOI || doi, isbn: (m.ISBN || [])[0] || '' };
  }
  const isbn = v.replace(/[^0-9Xx]/g, '');
  if (isbn.length === 10 || isbn.length === 13) {
    const r = await fetch(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`); const d = (await r.json())[`ISBN:${isbn}`];
    if (!d) throw new Error('ISBN not found in Open Library');
    return { type: 'book', authors: (d.authors || []).map(a => splitName(a.name)).filter(Boolean), title: d.title || '', subtitle: d.subtitle || '', publisher: d.publishers?.[0]?.name || '', year: (String(d.publish_date || '').match(/\d{4}/) || [''])[0], isbn };
  }
  throw new Error('Enter a DOI (10.xxxx/…) or a 10/13-digit ISBN');
}


/* ════════ state ════════ */
const DIR = 'quill';
const blank = () => ({ v: 1, ideas: [], sources: [], processed: {}, keys: {}, projects: [], sessions: [], updated: 0 });
let ST = Object.assign(blank(), LS.get('scrip.state', {}));
let STSHA = LS.get('scrip.state.sha', null);
let LIB = LS.get('scrip.lib', { files: {}, books: {} });
let TREE = new Map();
const UI = Object.assign({ view: 'sources', pid: null, ptab: 'outline', sid: null, mode: 'draft', srcQ: '', srcStatus: '*', inboxKind: null, showDone: false, ideaQ: '', ideaTag: null, mxTags: null, mxMode: 'tags' }, LS.get('scrip.ui', {}));
const saveUI = () => LS.set('scrip.ui', { view: UI.view, pid: UI.pid, ptab: UI.ptab, sid: UI.sid, mode: UI.mode, mxTags: UI.mxTags, mxMode: UI.mxMode, open: UI.open, colT: UI.colT, colV: UI.colV, cMode: UI.cMode, cTab: UI.cTab, stM: UI.stM, inboxTab: UI.inboxTab, trFollow: UI.trFollow, trPause: UI.trPause, mxScope: UI.mxScope, mxTagsBy: UI.mxTagsBy });
const live = arr => (arr || []).filter(x => !x.deleted);

function setSync(state, msg) { const d = $('#syncDot'); d.dataset.s = state; d.parentElement.title = msg || state;
  const st = $('#stSave'); if (st) st.textContent = state === 'error' ? 'Not saved yet' : state === 'synced' || state === 'local' ? 'Saved' : 'Saving…';
  if (state === 'synced' || state === 'local') { if ($('#scInfo') && SC.it) scInfo(); }
  const l = $('#saveLbl'); if (l) { l.dataset.s = state; l.textContent = { synced: '✓ Saved', local: 'Saved on device', pending: 'Saving…', syncing: 'Saving…', error: '⚠ Not saved — tap ⟳' }[state] || ''; l.title = msg || ''; } }
function saveState() {
  ST.updated = Date.now(); LS.set('scrip.state', ST); LS.set('scrip.dirty', true);
  if (!canWrite()) { setSync('local', 'Saved on this device'); return; }
  setSync('pending'); clearTimeout(saveState.t); saveState.t = setTimeout(pushState, 3000);
}
const mergeById = (a = [], b = []) => { const m = new Map(); for (const x of [...a, ...b]) { const y = m.get(x.id); if (!y || (x.updated || 0) > (y.updated || 0)) m.set(x.id, x); } return [...m.values()]; };
const mergeState = (L, Rm) => ({ v: 1, ideas: mergeById(L.ideas, Rm.ideas), sources: mergeById(L.sources, Rm.sources), projects: mergeById(L.projects, Rm.projects), sessions: mergeById(L.sessions, Rm.sessions),
  processed: Object.assign({}, Rm.processed, L.processed), keys: Object.assign({}, Rm.keys, L.keys), updated: Math.max(L.updated || 0, Rm.updated || 0) });
async function pullState() {
  try {
    const r = await GH.getText(`${DIR}/state.json`); if (!r) return;
    ST = mergeState(ST, JSON.parse(r.text)); STSHA = r.sha; LS.set('scrip.state', ST); LS.set('scrip.state.sha', STSHA);
  } catch (e) { console.warn('pull', e); }
}
async function pushState(retry = true) {
  if (!canWrite()) return;
  setSync('syncing', 'Saving to GitHub…');
  try {
    const res = await GH.put(`${DIR}/state.json`, utf8ToB64(JSON.stringify(ST, null, 1)), 'quill: save', STSHA || undefined);
    STSHA = res.content.sha; LS.set('scrip.state.sha', STSHA); LS.set('scrip.dirty', false); setSync('synced', 'Saved to GitHub');
  } catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) {
      try { const r = await GH.getText(`${DIR}/state.json`); if (r) { ST = mergeState(ST, JSON.parse(r.text)); STSHA = r.sha; } else STSHA = null; return pushState(false); } catch {}
    }
    setSync('error', 'Not saved: ' + e.message);
  }
}

/* drafts: one Markdown file per section */
const dKey = (pid, sid) => `scrip.draft.${pid}.${sid}`;
const dPath = (pid, sid) => `${DIR}/drafts/${pid}/${sid}.md`;
const getDraft = (pid, sid) => LS.get(dKey(pid, sid), { text: '', sha: null, dirty: false, updated: 0 });
const draftTimers = {};
function setDraft(pid, sid, text) {
  const d = getDraft(pid, sid); d.text = text; d.dirty = true; d.updated = Date.now(); const okLocal = LS.set(dKey(pid, sid), d); histSnap(`draft:${pid}:${sid}`, { text });
  if (okLocal === false) IDB.put('items', '__draft_' + pid + '_' + sid, { id: '__draft_' + pid + '_' + sid, kind: '__draft', text, deleted: 1 }).catch(() => {});
  if (!canWrite()) { setSync('local', 'Saved on this device'); return; }
  setSync('pending'); clearTimeout(draftTimers[pid + sid]); draftTimers[pid + sid] = setTimeout(() => pushDraft(pid, sid), 5000);
}
async function pushDraft(pid, sid, retry = true) {
  const d = getDraft(pid, sid); if (!d.dirty || !canWrite()) return;
  setSync('syncing', 'Saving draft…');
  try {
    const res = await GH.put(dPath(pid, sid), utf8ToB64(d.text), `draft: ${secById(pid, sid)?.title || sid}`, d.sha || TREE.get(dPath(pid, sid)) || undefined);
    const cur = getDraft(pid, sid); cur.sha = res.content.sha; if (cur.updated === d.updated) cur.dirty = false;
    LS.set(dKey(pid, sid), cur); TREE.set(dPath(pid, sid), cur.sha); setSync('synced', 'Saved to GitHub');
    if (cur.dirty) setDraft(pid, sid, cur.text);
  } catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) {
      try { const r = await GH.getText(dPath(pid, sid)); const cur = getDraft(pid, sid); cur.sha = r ? r.sha : null; LS.set(dKey(pid, sid), cur); return pushDraft(pid, sid, false); } catch {}
    }
    setSync('error', 'Draft not saved: ' + e.message);
  }
}
async function freshDraft(pid, sid) {
  const d = getDraft(pid, sid), remote = TREE.get(dPath(pid, sid));
  if (!GH.ready() || d.dirty || !remote || remote === d.sha) return d;
  try { const r = await GH.getText(dPath(pid, sid)); if (r) { d.text = r.text; d.sha = r.sha; LS.set(dKey(pid, sid), d); } } catch {}
  return d;
}
function flushDrafts() { for (const k of Object.keys(localStorage)) if (k.startsWith('scrip.draft.')) { const [, , pid, sid] = k.split('.'); if (getDraft(pid, sid).dirty) pushDraft(pid, sid); } }

/* ════════ loading the Lumen library ════════ */
const titleFromPath = p => p.split('/').pop().replace(/\.(pdf|epub)$/i, '').replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
async function loadAll() {
  if (!GH.ready()) { render(); return; }
  setSync('syncing', 'Reading your library…');
  try {
    const tree = await GH.tree();
    TREE = new Map(tree.filter(t => t.type === 'blob').map(t => [t.path, t.sha]));
    const nd = clean(CFG.notesDir) || 'annotations';
    const files = tree.filter(t => t.type === 'blob' && t.path.startsWith(nd + '/') && t.path.endsWith('.json'));
    const want = files.filter(f => LIB.files[f.path] !== f.sha);
    await pool(want, 6, async f => {
      try {
        const r = await GH.getText(f.path); const d = JSON.parse(r.text); if (!d.book) return;
        LIB.books[d.book] = { path: d.book, title: d.title || titleFromPath(d.book), source: d.source || null, anns: (d.annotations || []).filter(a => !a.deleted && a.type !== 'bookmark') };
        LIB.files[f.path] = f.sha;
      } catch (e) { console.warn(f.path, e); }
    });
    for (const t of tree) if (t.type === 'blob' && /\.(pdf|epub)$/i.test(t.path) && !LIB.books[t.path]) LIB.books[t.path] = { path: t.path, title: titleFromPath(t.path), source: null, anns: [] };
    try { LS.set('scrip.lib', LIB); } catch {}
    await pullState();
    await pullItems();
    LIB_OK = true;
    setSync(canWrite() ? 'synced' : 'local', canWrite() ? 'Connected' : 'Read-only (no token)');
    if (LS.get('scrip.dirty', false)) pushState();
    flushDrafts();
  } catch (e) { setSync('error', e.message); toast(e.message, 5000); }
  render();
}

/* notes written in the built-in reader arrive instantly through local storage */
function syncLocalLumen() {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('lumen.doc.')) continue;
    const path = k.slice(10); if (path.startsWith('local:')) continue;
    const d = LS.get(k, null); if (!d) continue;
    const b = LIB.books[path] || (LIB.books[path] = { path, title: titleFromPath(path), source: null, anns: [] });
    const m = new Map((b.anns || []).map(a => [a.id, a]));
    for (const a of d.annotations || []) {
      const ex = m.get(a.id);
      if (a.deleted || a.type === 'bookmark') { if (ex && (a.updated || 0) >= (ex.updated || 0)) m.delete(a.id); continue; }
      if (!ex || (a.updated || 0) >= (ex.updated || 0)) m.set(a.id, a);
    }
    b.anns = [...m.values()];
    if (d.source && (!b.source || (d.source.updated || 0) >= (b.source.updated || 0))) b.source = d.source;
  }
}
/* updates: the Android app keeps running in the background, so check for new versions ourselves */
const BUILD = '2.2';
async function checkUpdate(manual) {
  try {
    const t = await (await fetch(location.pathname.replace(/[^/]*$/, '') + '?check=' + Date.now(), { cache: 'no-store' })).text();
    const m = t.match(/name="quill-build" content="([\d.]+)"/) || t.match(/const BUILD = '([\d.]+)'/);
    if (m && m[1] !== BUILD) showUpdate(m[1]); else if (manual) toast(`You have the latest version (${BUILD}) ✦`);
  } catch { if (manual) toast('Could not check for updates. Are you online?'); }
}
function reloadApp() { const ta = $('#draft'); if (ta && ta.dataset.pid) setDraft(ta.dataset.pid, ta.dataset.sid, ta.value); location.reload(); }
function showUpdate(v) {
  if ($('#upd')) return;
  const b = Object.assign(document.createElement('button'), { id: 'upd', className: 'btn', textContent: `New version ${v} ready · Tap to update` });
  b.style.cssText = 'position:fixed;z-index:90;left:50%;top:calc(env(safe-area-inset-top) + 70px);transform:translateX(-50%);box-shadow:0 0 0 3px #0d0904,0 0 24px rgba(255,200,80,.8)';
  b.onclick = reloadApp; document.body.appendChild(b);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(false); });
setTimeout(() => checkUpdate(false), 5000);
const READER_SRC = new URL('reader.html?v=3.2', location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '')).href;
function openReader(path, id) {
  const f = $('#reader'), hash = path ? `#open=${encodeURIComponent(path)}${id ? '&jump=' + encodeURIComponent(id) : ''}` : '';
  UI.view = 'read';
  if (!f.getAttribute('src')) f.src = READER_SRC + hash;
  else if (hash) { try { f.contentWindow.location.hash = hash; } catch { f.src = READER_SRC + hash; } }
  if (!$('#modal').hidden) closeSheet();
  render();
}
addEventListener('message', e => { if (e.origin === location.origin && e.data?.lumen === 'changed') { syncLocalLumen(); indexSources(); const n = inboxItems().length; $('#inboxN').hidden = !n; $('#inboxN').textContent = n > 99 ? '99+' : n; } });

/* ════════ sources & citation keys ════════ */
let SRCS = [], SRCMAP = new Map();
function indexSources() {
  const out = [];
  for (const b of Object.values(LIB.books)) if (!b.source?.removed) out.push({ sid: 'b:' + b.path, kind: 'book', path: b.path, title: b.source?.title || b.title, src: b.source || { title: b.title }, anns: b.anns || [] });
  for (const s of live(ST.sources)) out.push({ sid: 'x:' + s.id, kind: 'extra', title: s.title || 'Untitled', src: s, anns: [] });
  const key = s => ((s.src.authors || [])[0]?.family || (s.src.editors || [])[0]?.family || s.title || '').toLowerCase();
  SRCS = out.sort((a, b) => key(a).localeCompare(key(b))); SRCMAP = new Map(SRCS.map(s => [s.sid, s]));
}
function keyFor(sid) {
  if (ST.keys[sid]) return ST.keys[sid];
  const s = SRCMAP.get(sid), p = (s?.src.authors || [])[0] || (s?.src.editors || [])[0];
  let base = (p?.family || (s?.title || 'source').split(/\s+/)[0]).normalize('NFD').replace(/[^A-Za-z0-9]/g, '').toLowerCase() || 'src';
  base += (s?.src.year || 'nd').replace(/[^0-9a-z]/gi, '');
  const used = new Set(Object.values(ST.keys)); let k = base, i = 0;
  while (used.has(k)) k = base + String.fromCharCode(97 + i++);
  ST.keys[sid] = k; saveState(); return k;
}
const sidForKey = k => Object.keys(ST.keys).find(s => ST.keys[s] === k);
const pageOf = a => a.pgOverride || a.pg || (a.kind === 'pdf' ? String(a.loc?.page || a.loc?.rects?.[0]?.p || '') : '');
const shortCite = (sid, pg) => { const s = SRCMAP.get(sid); return chicagoShort(s?.src, pg, s?.title); };
const lumenLink = (path, id) => CFG.lumenUrl ? `${CFG.lumenUrl.replace(/#.*$/, '')}#open=${encodeURIComponent(path)}${id ? '&jump=' + encodeURIComponent(id) : ''}` : '';
const pKey = (path, id) => `${path}#${id}`;
function allAnns() { const out = []; for (const b of Object.values(LIB.books)) for (const a of b.anns || []) out.push({ path: b.path, a }); return out; }
function getRef(r) {
  if (r.t === 'a') { const b = LIB.books[r.b]; const a = b?.anns.find(x => x.id === r.id); return a ? { kind: 'ann', a, path: r.b, sid: 'b:' + r.b } : null; }
  const i = ST.ideas.find(x => x.id === r.id && !x.deleted); return i ? { kind: 'idea', idea: i } : null;
}

/* ════════ templates from the research ════════ */
const P_THESIS = ['Topic and research question', 'Proposal / prospectus approved', 'Literature review: first full draft', 'Methods / approach settled', 'Data or archive work complete', 'All chapters drafted', 'Supervisor feedback addressed', 'Full draft to committee', 'Submission', 'Defence / examination', 'Final corrections'];
const P_ARTICLE = ['Week 1 · Plan your writing, set up citations and backups', 'Week 2 · State your argument', 'Week 3 · Draft the abstract', 'Week 4 · Choose a target journal', 'Week 5 · Refine the works cited and related literature', 'Week 6 · Make your claims for significance', 'Week 7 · Analyse your evidence', 'Week 8 · Present your evidence', 'Week 9 · Strengthen the structure', 'Week 10 · Title, introduction, conclusion', 'Week 11 · Edit at sentence level', 'Week 12 · Apply journal style and submit'];
const P_BOOK_A = ['State the throughline of the whole book', 'Annotated table of contents', '3–5 recent comparable titles', 'Sample chapter (ideally the introduction)', 'Proposal sent to presses', 'Full manuscript draft', 'Peer review received', 'Revisions and final manuscript'];
const P_BOOK_T = ['Overview: answer “So what?” and “Who cares?”', 'Author platform', '5–10 comparable titles', 'Marketing plan', 'Chapter outline', 'Sample chapters', 'Query agents or editors', 'Manuscript draft', 'Developmental edit', 'Copyedit and proofs'];
const P_NARR = ['Central idea in 1–3 paragraphs', 'Whole-book outline', 'Chapter outlines', 'Research dossier per chapter', 'First draft', 'Second pass', 'Third pass', 'Fact-check and endnotes'];
const KINDS = {
  'thesis-emp': { group: 'Thesis', label: 'Empirical', g: '論', plan: P_THESIS, arg: 'Your research question and the answer your thesis defends.', secs: [
    ['Abstract', 1, 'Question, method, main findings and contribution in 250–350 words. Write it last.', 300],
    ['Introduction', 1, 'The problem, your research question(s), why it matters, and a map of the chapters.', 4000],
    ['Literature review', 1, 'Organise by theme, not source by source. Show the debates and the gap your study fills. Revisit it as the project grows.', 8000],
    ['Methodology', 1, 'Design, data or participants, procedures, analysis, ethics and limitations.', 6000],
    ['Results', 1, 'Report findings in the order of your questions. Interpret them later.', 8000],
    ['Discussion', 1, 'What the results mean, how they answer the gap, implications and limitations.', 6000],
    ['Conclusion', 1, 'Your contribution, recommendations and future research.', 2500]] },
  'thesis-hum': { group: 'Thesis', label: 'Humanities', g: '文', plan: P_THESIS, arg: 'The claim that runs through every chapter.', secs: [
    ['Introduction', 1, 'Your argument, corpus or archive, approach, and how each chapter advances the argument.', 6000],
    ['Chapter 1', 1, 'The first case or theme. Lead with its claim; quote primary sources closely.', 12000],
    ['Chapter 2', 1, 'The second case or theme, building on chapter 1.', 12000],
    ['Chapter 3', 1, 'The third case or theme.', 12000],
    ['Conclusion', 1, 'What the chapters prove together, and what follows.', 4000]] },
  'thesis-pub': { group: 'Thesis', label: 'By publication', g: '集', plan: P_THESIS, arg: 'The single question that ties your papers together.', secs: [
    ['Introduction and background', 1, 'The overall problem and how the papers answer it together. Coherence matters more than the number of papers.', 6000],
    ['Paper 1', 1, 'Paste or write the first paper.', 8000],
    ['Linking text: paper 1 → 2', 2, 'Why paper 2 follows from paper 1.', 800],
    ['Paper 2', 1, 'The second paper.', 8000],
    ['Linking text: paper 2 → 3', 2, 'Why paper 3 follows from paper 2.', 800],
    ['Paper 3', 1, 'The third paper.', 8000],
    ['Integrative discussion', 1, 'What the papers show together that none shows alone.', 5000],
    ['Conclusion', 1, 'Contribution and future work.', 2000]] },
  'article-imrad': { group: 'Article', label: 'IMRaD', g: '刊', plan: P_ARTICLE, arg: 'Your argument in one or two sentences. Articles are rejected most often for having none.', secs: [
    ['Abstract', 1, 'Problem, method, key result, significance.', 250],
    ['Introduction', 1, 'The problem, the gap, your aim, and your claim for significance.', 1000],
    ['Methods', 1, 'Enough detail to judge and repeat the study.', 1500],
    ['Results', 1, 'What you found, without interpretation.', 2000],
    ['Discussion', 1, 'Meaning, relation to the literature, limitations.', 2000],
    ['Conclusion', 1, 'The contribution in brief.', 400]] },
  'article-arg': { group: 'Article', label: 'Argument-driven', g: '辯', plan: P_ARTICLE, arg: 'Your argument, stated so a reviewer can find it on page one.', secs: [
    ['Abstract', 1, 'Argument, evidence, significance.', 250],
    ['Introduction', 1, 'State the argument and why it matters on the first page.', 1500],
    ['Literature and context', 1, 'The conversation you are entering and where you stand in it.', 2000],
    ['Evidence and analysis I', 1, 'Your first body of evidence, analysed toward the argument.', 2500],
    ['Evidence and analysis II', 1, 'The second body of evidence.', 2500],
    ['Conclusion', 1, 'What the argument changes.', 700]] },
  'book-acad': { group: 'Book', label: 'Academic', g: '著', plan: P_BOOK_A, arg: 'The throughline: the argument every chapter advances.', secs: [
    ['Book proposal', 1, 'Presses expect these parts. A full proposal can run 30–40 pages.', 0],
    ['Description', 2, 'What the book argues and why now, in 1–2 pages.', 700],
    ['Audience and course use', 2, 'Who will read it, and which courses could adopt it.', 400],
    ['Competing titles', 2, '3–5 relatively recent books (within ten years), and how yours differs.', 600],
    ['Length and illustrations', 2, 'Estimated words including notes and bibliography; number of images.', 150],
    ['Introduction', 1, 'Often the sample chapter. Set out the argument and the chapter map.', 8000],
    ['Chapter 1', 1, 'Write a one-paragraph summary showing how it advances the argument.', 10000],
    ['Chapter 2', 1, '', 10000], ['Chapter 3', 1, '', 10000], ['Chapter 4', 1, '', 10000],
    ['Conclusion', 1, '', 5000]] },
  'book-trade': { group: 'Book', label: 'Trade', g: '書', plan: P_BOOK_T, arg: 'The promise of the book to a general reader.', secs: [
    ['Book proposal', 1, 'A business plan for the book.', 0],
    ['Overview', 2, 'Answer “So what?” and “Who cares?”', 1000],
    ['About the author and platform', 2, 'Why you, and how you reach readers. A missing platform is a common reason for rejection.', 500],
    ['Target audience', 2, 'Who buys this book, specifically.', 400],
    ['Comparable titles', 2, '5–10 comps and how yours fits beside them.', 800],
    ['Marketing plan', 2, 'What you will do to reach readers.', 600],
    ['Chapter outline', 2, 'A paragraph per chapter.', 1500],
    ['Sample chapter 1', 1, '', 6000], ['Sample chapter 2', 1, '', 6000]] },
  'book-narr': { group: 'Book', label: 'Narrative', g: '敘', plan: P_NARR, arg: 'The central idea, distilled to one to three paragraphs before you outline.', secs: [
    ['Central idea', 1, 'Boil the whole book down to 1–3 paragraphs. It may take weeks; it guides everything after.', 300],
    ['Whole-book outline', 1, 'The full arc, chapter by chapter.', 3000],
    ['Chapter 1', 1, 'Outline the chapter first, then gather its stories, quotations and facts as cards.', 7000],
    ['Chapter 2', 1, '', 7000], ['Chapter 3', 1, '', 7000],
    ['Notes and sources', 1, 'Endnotes keyed to page and phrase.', 0]] }
};
const projects = () => live(ST.projects).sort((a, b) => (b.updated || 0) - (a.updated || 0));
const projById = id => ST.projects.find(p => p.id === id && !p.deleted);
const secById = (pid, sid) => projById(pid)?.sections.find(s => s.id === sid);
const touchProj = p => { p.updated = Date.now(); saveState(); };
function newProject(title, kind, arg) {
  const K = KINDS[kind], now = Date.now();
  const p = { id: uid(), title, kind, argument: arg || '', created: now, updated: now,
    sections: K.secs.map(([t, l, h, g]) => ({ id: uid(), title: t, level: l, hint: h, goal: g, status: 'todo', summary: '', cards: [] })),
    plan: K.plan.map(t => ({ id: uid(), title: t, done: 0 })), feedback: [], weeklyGoal: 300 };
  ST.projects.push(p); saveState(); return p;
}
const words = t => (String(t || '').replace(/\[@[^\]]*\]/g, ' ').replace(/[#>*_`]/g, ' ').match(/[\p{L}\p{N}’'-]+/gu) || []).length;
const secWords = (pid, sid) => words(getDraft(pid, sid).text);
const projWords = p => p.sections.reduce((n, s) => n + secWords(p.id, s.id), 0);

/* ════════ manuscript parsing (shared by preview, Markdown and Word) ════════ */
function parseBlocks(text) {
  return String(text || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).map(b => {
    const fig = b.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/); if (fig) return { type: 'img', cap: fig[1], src: fig[2], text: b };
    if (/^#{1,3}\s/.test(b)) return { type: 'h', level: b.match(/^#+/)[0].length, text: b.replace(/^#+\s*/, '') };
    if (b.split('\n').every(l => /^>\s?/.test(l))) return { type: 'quote', text: b.split('\n').map(l => l.replace(/^>\s?/, '')).join(' ') };
    return { type: 'p', text: b.replace(/\n/g, ' ') };
  });
}
function parseInline(str) {
  const out = []; let b = false, i = false;
  for (const part of String(str).split(/(\[@[\w:-]+(?:,[^\]]*)?\])/)) {
    const m = part.match(/^\[@([\w:-]+)(?:,\s*([^\]]*))?\]$/);
    if (m) { const last = out[out.length - 1]; if (last && last.t === 'text') last.s = last.s.replace(/\s+$/, ''); out.push({ t: 'cite', key: m[1], page: (m[2] || '').trim().replace(/^p{1,2}\.\s*/, '') }); continue; }
    for (const tok of part.split(/(\*\*|\*)/)) {
      if (tok === '**') b = !b; else if (tok === '*') i = !i; else if (tok) out.push({ t: 'text', s: tok, b, i });
    }
  }
  return out;
}
function noteCtx() {
  const ctx = { notes: [], seen: new Set(), cited: new Set() };
  ctx.add = (key, page) => {
    const sid = sidForKey(key), s = SRCMAP.get(sid);
    let html;
    if (!s) html = `[Unknown source @${esc(key)}]`;
    else { html = ctx.seen.has(sid) ? chicagoShort(s.src, page, s.title) : chicagoNote(s.src, page, s.title); ctx.seen.add(sid); ctx.cited.add(sid); }
    ctx.notes.push(html); return ctx.notes.length;
  };
  return ctx;
}
const bibFor = sids => [...sids].map(sid => SRCMAP.get(sid)).filter(Boolean).map(s => chicagoBib(s.src, s.title)).sort((a, b) => htmlToText(a).localeCompare(htmlToText(b)));
function inlineHTML(str, ctx) {
  return parseInline(str).map(t => t.t === 'cite' ? `<sup>${ctx.add(t.key, t.page)}</sup>` : (t.b ? '<b>' : '') + (t.i ? '<i>' : '') + esc(t.s) + (t.i ? '</i>' : '') + (t.b ? '</b>' : '')).join('');
}
;(window.__q = window.__q || []).push('q1');
