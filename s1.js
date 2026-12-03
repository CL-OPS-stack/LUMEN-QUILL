'use strict';
const EMBED = window.top !== window;
/* ════════════════ basics ════════════════ */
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

/* ════════════════ config + GitHub ════════════════ */
const DEFAULT_CFG = { owner: '', repo: '', branch: 'main', booksDir: 'books', notesDir: 'annotations', token: '' };
let CFG = Object.assign({}, DEFAULT_CFG, LS.get('lumen.cfg', {}));
(() => { // On GitHub Pages, guess the repo from the URL the first time.
  const m = location.hostname.match(/^([^.]+)\.github\.io$/i);
  if (m && !CFG.owner) { CFG.owner = m[1]; CFG.repo = location.pathname.split('/').filter(Boolean)[0] || `${m[1]}.github.io`; }
})();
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

/* ════════════════ library ════════════════ */
let BOOKS = [], LOCAL = [], NOTEFILES = new Map(), LIB_INFO = null;
const UI = { q: '', type: 'all', folder: '*', status: '*', ptab: 'notes', pcolor: null, ptype: null, nbTag: null };

function mkBook(path, size = 0, sha = '') {
  const bd = clean(CFG.booksDir).toLowerCase();
  const rel = bd && path.toLowerCase().startsWith(bd + '/') ? path.slice(bd.length + 1) : path;
  const parts = rel.split('/'); const name = parts.pop();
  const ext = (name.split('.').pop() || '').toLowerCase();
  const title = name.replace(/^local:/, '').replace(/\.(pdf|epub)$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return { path, rel, name, title, ext, folder: parts.join('/'), size, sha };
}
const findBook = p => BOOKS.find(b => b.path === p) || LOCAL.find(b => b.path === p);
const notePath = b => `${clean(CFG.notesDir) || 'annotations'}/${b.rel.replace(/\//g, '__')}.json`;

async function loadLibrary() {
  if (!GH.ready()) { renderLibrary(); return; }
  setSync('syncing');
  try {
    const tree = await GH.tree();
    const bd = clean(CFG.booksDir), nd = clean(CFG.notesDir) || 'annotations';
    // Every PDF/EPUB in the repo counts, wherever it was uploaded; folders become shelves.
    BOOKS = tree.filter(t => t.type === 'blob' && /\.(pdf|epub)$/i.test(t.path)).map(t => mkBook(t.path, t.size, t.sha));
    LIB_INFO = { files: tree.filter(t => t.type === 'blob').length, branch: CFG.branch };
    NOTEFILES = new Map(tree.filter(t => t.type === 'blob' && t.path.startsWith(nd + '/') && t.path.endsWith('.json')).map(t => [t.path, t.sha]));
    LS.set('lumen.books', BOOKS);
    await pullLibm();
    setSync(CFG.token ? 'synced' : 'local', CFG.token ? 'Connected' : 'Read-only (no token)');
    flushDirty();
  } catch (e) {
    BOOKS = LS.get('lumen.books', []);
    setSync('error', e.message); toast(e.message, 5000);
  }
  renderLibrary();
}

/* ════════════════ never fail silently when storage is full ════════════════ */
LS.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (!k.startsWith('lumen.loc.')) { if (!LS.warned || Date.now() - LS.warned > 60000) { LS.warned = Date.now(); toast('⚠ This device’s storage is full. Notes are still saved to GitHub. Make a backup in Quill’s Settings and free some space.', 8000); } } return false; } };
addEventListener('pagehide', () => { if (R.book && R.doc) { saveDoc(R.book.path, R.doc); if (canSync(R.book) && (R.doc.dirty || R.progressDirty)) pushDoc(R.book, R.doc); } });

/* ════════════════ organising the study: shelves, collections, details ════════════════ */
const LIBM_PATH = 'quill/library.json';
let LIBM = Object.assign({ shelves: [], assign: {}, collections: {}, updated: 0 }, LS.get('lumen.libm', {}));
let LIBMSHA = LS.get('lumen.libm.sha', null);
const SEL = new Set();
UI.arrange = LS.get('lumen.arrange', 'shelf'); UI.coll = '*'; UI.select = false;
const LEATHER = [['#d8204f', '#4a0619'], ['#2f5bff', '#0a1558'], ['#14b083', '#053a29'], ['#8a4bff', '#26095e'], ['#f0961d', '#5e2c03'], ['#12a9c6', '#043a46'], ['#e8559a', '#560f33'], ['#c9a22e', '#433106']];
function saveLibm() {
  LIBM.updated = Date.now(); LS.set('lumen.libm', LIBM);
  if (!GH.ready() || !CFG.token) return;
  clearTimeout(saveLibm.t); saveLibm.t = setTimeout(() => pushLibm(), 2000);
}
async function pushLibm(retry = true) {
  try { const r = await GH.put(LIBM_PATH, utf8ToB64(JSON.stringify(LIBM, null, 1)), 'library: organise shelves', LIBMSHA || undefined); LIBMSHA = r.content.sha; LS.set('lumen.libm.sha', LIBMSHA); }
  catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) { try { const rem = await GH.getText(LIBM_PATH); LIBMSHA = rem ? rem.sha : null; return pushLibm(false); } catch {} }
    toast('Shelf changes kept on this device. ' + e.message, 4000);
  }
}
async function pullLibm() {
  try {
    const r = await GH.getText(LIBM_PATH); if (!r) return;
    const rem = JSON.parse(r.text); LIBMSHA = r.sha; LS.set('lumen.libm.sha', LIBMSHA);
    if ((rem.updated || 0) > (LIBM.updated || 0)) { LIBM = Object.assign({ shelves: [], assign: {}, collections: {} }, rem); LS.set('lumen.libm', LIBM); }
  } catch (e) { console.warn('library.json', e); }
}
const docPeek = b => LS.get('lumen.doc.' + b.path, null);
function srcFor(b) { return docPeek(b)?.source || LS.get('scrip.lib', null)?.books?.[b.path]?.source || null; }
const dispTitle = b => srcFor(b)?.title || b.title;
const shelfOf = b => (b.path in LIBM.assign) ? LIBM.assign[b.path] : (b.folder || '');
function allShelves() {
  const used = [...new Set([...LOCAL, ...BOOKS].map(shelfOf).filter(Boolean))];
  return [...LIBM.shelves, ...used.filter(x => !LIBM.shelves.includes(x)).sort()];
}
const collsOf = path => Object.keys(LIBM.collections).filter(c => LIBM.collections[c].includes(path));
const authorKey = b => { const s = srcFor(b); return ((s?.authors || s?.editors || [])[0]?.family || dispTitle(b)).toLowerCase(); };
function sortBooks(list) {
  const recent = LS.get('lumen.recent', {}), by = UI.arrange;
  const t = (a, b) => dispTitle(a).localeCompare(dispTitle(b));
  const f = { title: t, author: (a, b) => authorKey(a).localeCompare(authorKey(b)) || t(a, b), year: (a, b) => (+(srcFor(b)?.year) || 0) - (+(srcFor(a)?.year) || 0) || t(a, b),
    progress: (a, b) => (docPeek(b)?.progress?.pct || 0) - (docPeek(a)?.progress?.pct || 0) || t(a, b) }[by] || ((a, b) => (recent[b.path] || 0) - (recent[a.path] || 0) || t(a, b));
  return [...list].sort(by === 'shelf' ? (a, b) => authorKey(a).localeCompare(authorKey(b)) || t(a, b) : f);
}
function renderLibrary() {
  const shelf = $('#shelf'), all = [...LOCAL, ...BOOKS], shelves = allShelves();
  if (UI.folder !== '*' && UI.folder !== '' && !shelves.includes(UI.folder)) UI.folder = '*';
  const unshelved = all.filter(b => !shelfOf(b)).length;
  $('#folders').innerHTML = (shelves.length ? [`<button class="chip ${UI.folder === '*' ? 'on' : ''}" data-folder="*">All shelves</button>`,
    ...shelves.map(f => `<button class="chip ${UI.folder === f ? 'on' : ''}" data-folder="${esc(f)}">${esc(f)}<span class="n">${all.filter(b => shelfOf(b) === f).length}</span></button>`),
    unshelved ? `<button class="chip ${UI.folder === '' ? 'on' : ''}" data-folder="">Unshelved<span class="n">${unshelved}</span></button>` : ''] : []).join('');
  const colls = Object.keys(LIBM.collections).sort();
  if (UI.coll !== '*' && !colls.includes(UI.coll)) UI.coll = '*';
  $('#colls').innerHTML = colls.length ? [`<button class="chip ${UI.coll === '*' ? 'on' : ''}" data-coll="*">All collections</button>`, ...colls.map(c => `<button class="chip ${UI.coll === c ? 'on' : ''}" data-coll="${esc(c)}">❦ ${esc(c)}<span class="n">${LIBM.collections[c].length}</span></button>`)].join('') : '';
  $('#folderList').innerHTML = shelves.map(f => `<option value="${esc(f)}">`).join('');
  $('#arrange').value = UI.arrange; $('#btnSelect').classList.toggle('on', UI.select); $('#btnSelect').textContent = UI.select ? 'Done' : 'Select';
  $('#statuses').innerHTML = [`<button class="chip ${UI.status === '*' ? 'on' : ''}" data-status="*">Any status</button>`, ...Object.entries(STATUS).map(([k, v]) => `<button class="chip ${UI.status === k ? 'on' : ''}" data-status="${k}">${v}</button>`)].join('');
  if (!GH.ready() && !LOCAL.length) {
    shelf.innerHTML = `<div class="scrollpanel"><div class="big">書</div><h2>Furnish your study</h2>
      <p>Connect your GitHub library in Lumen Quill’s settings (☼) to bring in your PDFs, EPUBs and every annotation.</p>
      <div class="row"><button class="btn" data-act="settings">Connect GitHub</button><button class="btn ghost" data-act="local">Open a file</button></div></div>`;
    renderBulk(); return;
  }
  const q = UI.q.toLowerCase();
  const list = sortBooks(all.filter(b => { const m = srcFor(b) || {};
    return (UI.type === 'all' || b.ext === UI.type) && (UI.folder === '*' || shelfOf(b) === UI.folder) && (UI.coll === '*' || (LIBM.collections[UI.coll] || []).includes(b.path)) &&
      (UI.status === '*' || (m.status || 'toread') === UI.status) &&
      (!q || `${b.title} ${dispTitle(b)} ${shelfOf(b)} ${(m.authors || []).map(CH.full).join(' ')} ${m.year || ''} ${collsOf(b.path).join(' ')}`.toLowerCase().includes(q)); }));
  if (!list.length) {
    shelf.innerHTML = `<div class="scrollpanel"><div class="big">空</div><h2>${all.length ? 'Nothing on these shelves' : 'The shelves are empty'}</h2>
      <p>${all.length ? 'Try another search, shelf or collection.' : `No PDF or EPUB found on the <b>${esc(CFG.branch)}</b> branch of <b>${esc(CFG.owner)}/${esc(CFG.repo)}</b>. Add books with the brass <b>+</b> button.`}</p></div>`;
    renderBulk(); return;
  }
  let i = 0; const grid = arr => `<div class="grid">${arr.map(b => cardHTML(b, i++)).join('')}</div>`;
  if (UI.arrange === 'shelf' && UI.folder === '*') {
    const groups = [...shelves, ''].map(sh => ({ sh, books: list.filter(b => shelfOf(b) === sh) })).filter(g => g.books.length);
    shelf.innerHTML = `<div class="count">${list.length} ${list.length === 1 ? 'volume' : 'volumes'}</div>` + groups.map(g => `<section class="shelfsec"><div class="nameplate"><span>${esc(g.sh || 'Unshelved')} <em>${g.books.length}</em></span></div>${grid(g.books)}</section>`).join('');
  } else shelf.innerHTML = `<div class="count">${list.length} ${list.length === 1 ? 'volume' : 'volumes'}</div>${grid(list)}`;
  renderBulk();
}
function cardHTML(b, i) {
  const d = docPeek(b), src = srcFor(b);
  const n = d ? d.annotations.filter(a => !a.deleted && a.type !== 'bookmark').length : 0;
  const pct = Math.round((d?.progress?.pct || 0) * 100);
  const au = src ? [CH.shortNames(src.authors || src.editors || []), src.year].filter(Boolean).join(' · ') : '';
  const [lea, lea2] = LEATHER[hash(b.path) % LEATHER.length], sel = SEL.has(b.path);
  return `<div class="slot"><article class="book ${sel ? 'sel' : ''}" data-path="${esc(b.path)}" style="--lea:${lea};--lea2:${lea2};animation-delay:${Math.min(i, 14) * 35}ms">
    <div class="spine"></div>
    ${src?.status && src.status !== 'toread' ? `<span class="stl">${esc(STATUS[src.status])}</span>` : ''}
    <div class="frame"><div class="orn">❦</div><div class="ttl">${esc(dispTitle(b))}</div>${au ? `<div class="au">${esc(au)}</div>` : ''}</div>
    <div class="plate">${b.local ? 'ON DEVICE' : b.ext.toUpperCase()}${n ? ` · ${n} NOTE${n > 1 ? 'S' : ''}` : ''}${pct ? ` · ${pct}%` : ''}</div>
    ${pct ? `<i class="ribbon" style="height:${14 + pct * .5}%"></i>` : ''}
    ${UI.select ? `<span class="tick">${sel ? '✓' : ''}</span>` : `<button class="bmenu" data-bmenu aria-label="Book details">⋯</button>`}
  </article></div>`;
}
/* sheets */
function libSheet(html) { $('#libSheet').innerHTML = `<button class="ib x" data-close aria-label="Close">${svgIcon('close')}</button>` + html; $('#libModal').hidden = false; $('#libSheet').scrollTop = 0; }
function closeLib() { $('#libModal').hidden = true; $('#libSheet').innerHTML = ''; }
const shelfSelect = (cur, id = 'bkShelf') => `<select class="arr" id="${id}" style="width:100%;height:44px;border-radius:8px;font-size:16px">
  <option value="">Unshelved</option>${allShelves().map(s => `<option value="${esc(s)}" ${s === cur ? 'selected' : ''}>${esc(s)}</option>`).join('')}<option value="__new">＋ New shelf…</option></select>
  <input type="text" id="${id}New" placeholder="Name of the new shelf" hidden style="margin-top:8px">`;
function readShelf(id = 'bkShelf') {
  const v = $('#' + id).value; if (v !== '__new') return v;
  const nv = $('#' + id + 'New').value.trim(); if (nv && !LIBM.shelves.includes(nv)) LIBM.shelves.push(nv); return nv;
}
async function openBookSheet(b) {
  const doc = loadDoc(b.path);
  if (!b.local && GH.ready()) await pullDoc(b, doc);
  const s = doc.source || srcFor(b) || {};
  libSheet(`<h3>Book details</h3><div class="hint">${esc(b.path.replace(/^local:/, 'On this device: '))}${b.size ? ' · ' + fmtSize(b.size) : ''}</div>
    <label for="bkTitle">Title</label><input type="text" id="bkTitle" value="${esc(s.title || b.title)}">
    <label for="bkSub">Subtitle</label><input type="text" id="bkSub" value="${esc(s.subtitle || '')}">
    <label for="bkAuth">Authors <span style="opacity:.7">(one per line: Last, First)</span></label><textarea id="bkAuth" style="min-height:70px">${esc(namesText(s.authors || []))}</textarea>
    <div class="two"><div><label for="bkYear">Year</label><input type="text" id="bkYear" inputmode="numeric" value="${esc(s.year || '')}"></div><div><label for="bkPub">Publisher</label><input type="text" id="bkPub" value="${esc(s.publisher || '')}"></div></div>
    <label>Shelf</label>${shelfSelect(shelfOf(b))}
    <label>Collections</label><div class="chips wrap" id="bkColls">${Object.keys(LIBM.collections).sort().map(c => `<button class="chip ${LIBM.collections[c].includes(b.path) ? 'on' : ''}" data-tog="${esc(c)}">❦ ${esc(c)}</button>`).join('') || '<span class="hint">No collections yet.</span>'}</div>
    <input type="text" id="bkNewColl" placeholder="Add to a new collection, e.g. Thesis ch. 2" style="margin-top:8px">
    <label>Reading status</label><div class="seg wrap" id="bkSt">${Object.entries(STATUS).map(([k, v]) => `<button data-v="${k}" class="${(s.status || 'toread') === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="hint" style="margin-top:10px">For full citation details (edition, DOI, page numbers), open the book → Notes → Source.</div>
    <div class="acts">${b.local ? '' : '<button class="btn danger" id="bkDel">Delete book</button>'}<span class="spacer"></span><button class="btn ghost" id="bkOpen">Open</button><button class="btn" id="bkSave">Save</button></div>`);
  wireShelfSelect();
  $('#bkColls').onclick = e => { const c = e.target.closest('[data-tog]'); if (c) c.classList.toggle('on'); };
  $('#bkSt').onclick = e => { const x = e.target.closest('button'); if (x) $$('#bkSt button').forEach(y => y.classList.toggle('on', y === x)); };
  $('#bkOpen').onclick = () => { closeLib(); openBook(b); };
  $('#bkSave').onclick = () => {
    const title = $('#bkTitle').value.trim() || b.title;
    doc.source = Object.assign({ type: 'book', editors: [] }, doc.source || srcFor(b) || {}, { title, subtitle: $('#bkSub').value.trim(), authors: parseNames($('#bkAuth').value), year: $('#bkYear').value.trim(), publisher: $('#bkPub').value.trim(), status: $('#bkSt .on')?.dataset.v || 'toread', auto: false, updated: Date.now() });
    doc.dirty = true; saveDoc(b.path, doc); if (canSync(b)) pushDoc(b, doc);
    LIBM.assign[b.path] = readShelf();
    for (const c of Object.keys(LIBM.collections)) { const on = !!$(`#bkColls [data-tog="${CSS.escape(c)}"]`)?.classList.contains('on'); LIBM.collections[c] = LIBM.collections[c].filter(p => p !== b.path); if (on) LIBM.collections[c].push(b.path); }
    const nc = $('#bkNewColl').value.trim(); if (nc) { (LIBM.collections[nc] ||= []); if (!LIBM.collections[nc].includes(b.path)) LIBM.collections[nc].push(b.path); }
    saveLibm(); notifyQuill(); closeLib(); renderLibrary(); toast('Saved to your study ✦');
  };
  const del = $('#bkDel'); if (del) del.onclick = async () => {
    if (!del.dataset.armed) { del.dataset.armed = 1; del.textContent = 'Tap again: delete the file (notes are kept)'; return; }
    del.disabled = true; try { await deleteBooks([b]); closeLib(); } catch (e) { toast(e.message, 5000); del.disabled = false; }
  };
}
function wireShelfSelect(id = 'bkShelf') { const s = $('#' + id); s.onchange = () => { $('#' + id + 'New').hidden = s.value !== '__new'; if (s.value === '__new') $('#' + id + 'New').focus(); }; }
async function deleteBooks(books) {
  setBusy(`Removing ${books.length} book${books.length > 1 ? 's' : ''}…`);
  try {
    for (const b of books) {
      if (b.local) { LOCAL = LOCAL.filter(x => x !== b); continue; }
      await GH.json(`/contents/${GH.enc(b.path)}`, { method: 'DELETE', body: { message: `remove ${b.name}`, sha: b.sha, branch: CFG.branch } });
      BOOKS = BOOKS.filter(x => x.path !== b.path); delete LIBM.assign[b.path];
      for (const c of Object.keys(LIBM.collections)) LIBM.collections[c] = LIBM.collections[c].filter(p => p !== b.path);
      SEL.delete(b.path);
    }
    LS.set('lumen.books', BOOKS); saveLibm(); toast('Removed. Your notes are still kept.');
  } finally { setBusy(null); renderLibrary(); notifyQuill(); }
}
function notifyQuill() { if (EMBED) try { parent.postMessage({ lumen: 'changed' }, location.origin); } catch {} }
function openShelfManager() {
  LIBM.shelves = allShelves();
  const all = [...LOCAL, ...BOOKS];
  libSheet(`<h3>Shelves &amp; collections</h3>
    <label>Shelves</label><p class="hint">A book sits on one shelf. Renaming or removing a shelf never deletes books.</p>
    <div id="mShelves">${LIBM.shelves.map((s, i) => `<div class="mrow" data-i="${i}"><input type="text" class="sel" value="${esc(s)}" data-ren="shelf" style="background:rgba(10,6,1,.6);border:1px solid rgba(201,161,90,.45);border-radius:7px;color:#fff6df;padding:8px 10px;font:16px var(--serif)">
      <span class="n">${all.filter(b => shelfOf(b) === s).length} books</span><button class="ib" data-mv="-1" aria-label="Move up">${svgIcon('chevL').replace('M14 6l-6 6 6 6', 'M6 14l6-6 6 6')}</button><button class="ib" data-mv="1" aria-label="Move down">${svgIcon('chevR').replace('M10 6l6 6-6 6', 'M6 10l6 6 6-6')}</button><button class="ib" data-rm="shelf" aria-label="Remove shelf">${svgIcon('close')}</button></div>`).join('') || '<div class="hint">No shelves yet.</div>'}</div>
    <div class="two" style="margin-top:8px"><input type="text" id="mNewShelf" placeholder="New shelf, e.g. Primary sources"><button class="btn ghost" id="mAddShelf" style="flex:0 0 auto">Add shelf</button></div>
    <label style="margin-top:22px">Collections</label><p class="hint">A book can belong to many collections, e.g. “Thesis”, “To cite”, “Favourites”.</p>
    <div id="mColls">${Object.keys(LIBM.collections).sort().map(c => `<div class="mrow" data-c="${esc(c)}"><input type="text" value="${esc(c)}" data-ren="coll" style="background:rgba(10,6,1,.6);border:1px solid rgba(201,161,90,.45);border-radius:7px;color:#fff6df;padding:8px 10px;font:16px var(--serif)">
      <span class="n">${LIBM.collections[c].length} books</span><button class="ib" data-rm="coll" aria-label="Remove collection">${svgIcon('close')}</button></div>`).join('') || '<div class="hint">No collections yet.</div>'}</div>
    <div class="two" style="margin-top:8px"><input type="text" id="mNewColl" placeholder="New collection"><button class="btn ghost" id="mAddColl" style="flex:0 0 auto">Add collection</button></div>
    <div class="acts"><button class="btn" data-close>Done</button></div>`);
  const sh = $('#libSheet');
  sh.onchange = e => {
    const inp = e.target.closest('[data-ren]'); if (!inp) return; const nv = inp.value.trim();
    if (inp.dataset.ren === 'shelf') {
      const i = +inp.closest('.mrow').dataset.i, old = LIBM.shelves[i]; if (!nv || nv === old) return;
      for (const b of all) if (shelfOf(b) === old) LIBM.assign[b.path] = nv;
      LIBM.shelves[i] = nv; if (UI.folder === old) UI.folder = nv;
    } else {
      const old = inp.closest('.mrow').dataset.c; if (!nv || nv === old) return;
      LIBM.collections[nv] = [...new Set([...(LIBM.collections[nv] || []), ...LIBM.collections[old]])]; delete LIBM.collections[old]; if (UI.coll === old) UI.coll = nv;
    }
    saveLibm(); renderLibrary(); openShelfManager();
  };
  sh.onclick = e => {
    const mv = e.target.closest('[data-mv]'), rm = e.target.closest('[data-rm]');
    if (mv) { const i = +mv.closest('.mrow').dataset.i, j = i + +mv.dataset.mv; if (j < 0 || j >= LIBM.shelves.length) return; [LIBM.shelves[i], LIBM.shelves[j]] = [LIBM.shelves[j], LIBM.shelves[i]]; saveLibm(); renderLibrary(); return openShelfManager(); }
    if (rm) {
      if (!rm.dataset.armed) { rm.dataset.armed = 1; rm.style.background = '#7a1f12'; toast('Tap ✕ again to remove'); return; }
      if (rm.dataset.rm === 'shelf') { const i = +rm.closest('.mrow').dataset.i, old = LIBM.shelves[i]; for (const b of all) if (shelfOf(b) === old) LIBM.assign[b.path] = ''; LIBM.shelves.splice(i, 1); }
      else delete LIBM.collections[rm.closest('.mrow').dataset.c];
      saveLibm(); renderLibrary(); return openShelfManager();
    }
    if (e.target.id === 'mAddShelf') { const v = $('#mNewShelf').value.trim(); if (v && !LIBM.shelves.includes(v)) { LIBM.shelves.push(v); saveLibm(); renderLibrary(); openShelfManager(); } }
    if (e.target.id === 'mAddColl') { const v = $('#mNewColl').value.trim(); if (v && !LIBM.collections[v]) { LIBM.collections[v] = []; saveLibm(); renderLibrary(); openShelfManager(); } }
  };
}
/* selecting many books */
function renderBulk() {
  const bar = $('#bulk'); bar.hidden = !UI.select || !SEL.size;
  if (bar.hidden) return;
  bar.innerHTML = `<b>${SEL.size} SELECTED</b><button class="btn sm" data-bulk="move">Move to shelf</button><button class="btn ghost sm" data-bulk="coll">Add to collection</button><button class="btn ghost sm" data-bulk="status">Status</button><button class="btn ghost sm" data-bulk="del">Delete</button><button class="btn ghost sm" data-bulk="all">Select all</button>`;
}
function bulkBooks() { return [...LOCAL, ...BOOKS].filter(b => SEL.has(b.path)); }
async function bulkAction(kind) {
  const books = bulkBooks(); if (!books.length && kind !== 'all') return;
  if (kind === 'all') { $$('#shelf .book').forEach(c => SEL.add(c.dataset.path)); return renderLibrary(); }
  if (kind === 'move') {
    libSheet(`<h3>Move ${books.length} book${books.length > 1 ? 's' : ''}</h3><label>To shelf</label>${shelfSelect('', 'bmShelf')}<div class="acts"><button class="btn" id="bmGo">Move</button></div>`);
    wireShelfSelect('bmShelf');
    $('#bmGo').onclick = () => { const sh = readShelf('bmShelf'); books.forEach(b => LIBM.assign[b.path] = sh); saveLibm(); closeLib(); SEL.clear(); renderLibrary(); toast(`Moved to ${sh || 'Unshelved'} ✦`); };
  }
  if (kind === 'coll') {
    libSheet(`<h3>Add ${books.length} book${books.length > 1 ? 's' : ''} to a collection</h3><div class="chips wrap" id="bcList">${Object.keys(LIBM.collections).sort().map(c => `<button class="chip" data-c="${esc(c)}">❦ ${esc(c)}</button>`).join('')}</div>
      <label>Or a new collection</label><div class="two"><input type="text" id="bcNew" placeholder="e.g. To cite"><button class="btn" id="bcGo" style="flex:0 0 auto">Add</button></div>`);
    const add = name => { (LIBM.collections[name] ||= []); books.forEach(b => { if (!LIBM.collections[name].includes(b.path)) LIBM.collections[name].push(b.path); }); saveLibm(); closeLib(); SEL.clear(); renderLibrary(); toast(`Added to ${name} ✦`); };
    $('#bcList').onclick = e => { const c = e.target.closest('[data-c]'); if (c) add(c.dataset.c); };
    $('#bcGo').onclick = () => { const v = $('#bcNew').value.trim(); if (v) add(v); };
  }
  if (kind === 'status') {
    libSheet(`<h3>Reading status for ${books.length} book${books.length > 1 ? 's' : ''}</h3><div class="seg wrap" id="bsList">${Object.entries(STATUS).map(([k, v]) => `<button data-v="${k}">${v}</button>`).join('')}</div>`);
    $('#bsList').onclick = async e => {
      const x = e.target.closest('button'); if (!x) return; closeLib(); setBusy('Updating…');
      try { await pool(books, 3, async b => { const doc = loadDoc(b.path); if (!b.local && GH.ready()) await pullDoc(b, doc); doc.source = Object.assign({ type: 'book', title: dispTitle(b), authors: [], editors: [] }, doc.source || srcFor(b) || {}, { status: x.dataset.v, updated: Date.now() }); doc.dirty = true; saveDoc(b.path, doc); if (canSync(b)) await pushDoc(b, doc); }); }
      finally { setBusy(null); SEL.clear(); renderLibrary(); notifyQuill(); toast(`Marked as ${STATUS[x.dataset.v]} ✦`); }
    };
  }
  if (kind === 'del') {
    libSheet(`<h3>Delete ${books.length} book${books.length > 1 ? 's' : ''}?</h3><p class="hint">The files are removed from your GitHub library. Your highlights and notes are kept.</p><ul style="color:#f3e2bb">${books.map(b => `<li>${esc(dispTitle(b))}</li>`).join('')}</ul><div class="acts"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="bdGo">Delete</button></div>`);
    $('#bdGo').onclick = async () => { closeLib(); await deleteBooks(books); };
  }
}

function setSync(state, msg) { for (const el of [$('#syncDot'), $('#rSync')]) { el.dataset.s = state; el.parentElement.title = msg || state; } }

/* ════════════════ annotation store + sync ════════════════ */
const R = { book: null, doc: null, kind: null, pending: null, pushTimer: null, pdf: null, epub: null, progressDirty: false };
const loadDoc = p => Object.assign({ annotations: [], progress: {}, sha: null, dirty: false }, LS.get('lumen.doc.' + p, {}));
const saveDoc = (p, d) => LS.set('lumen.doc.' + p, d);
const liveAnns = () => (R.doc?.annotations || []).filter(a => !a.deleted);
const findAnn = id => R.doc?.annotations.find(a => a.id === id && !a.deleted);
function mergeAnn(a, b) {
  const m = new Map();
  for (const x of [...a, ...b]) { const y = m.get(x.id); if (!y || (x.updated || 0) > (y.updated || 0)) m.set(x.id, x); }
  return [...m.values()];
}
const canSync = b => !b.local && GH.ready() && !!CFG.token;

function touchDoc() {
  R.doc.dirty = true; saveDoc(R.book.path, R.doc);
  if (EMBED) try { parent.postMessage({ lumen: 'changed' }, location.origin); } catch {}
  if (canSync(R.book)) { setSync('pending', 'Changes waiting'); clearTimeout(R.pushTimer); const b = R.book, d = R.doc; R.pushTimer = setTimeout(() => pushDoc(b, d), 3000); }
  else setSync('local', 'Saved on this device');
  redrawMarks(); renderPanel();
}
async function pushDoc(book, doc, retry = true) {
  if (!canSync(book)) return;
  setSync('syncing', 'Saving to GitHub…');
  const path = notePath(book);
  try {
    const payload = { app: 'lumen-archive', version: 2, book: book.path, title: book.title, updated: Date.now(), source: doc.source || null, progress: doc.progress, annotations: doc.annotations };
    const res = await GH.put(path, utf8ToB64(JSON.stringify(payload, null, 1)), `notes: ${book.title}`, doc.sha || undefined);
    doc.sha = res.content.sha; doc.dirty = false; saveDoc(book.path, doc); NOTEFILES.set(path, doc.sha);
    setSync('synced', 'Saved to GitHub');
  } catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) {
      try {
        const remote = await GH.getText(path);
        if (remote) { const rd = JSON.parse(remote.text); doc.annotations = mergeAnn(rd.annotations || [], doc.annotations); if (rd.source && (!doc.source || (rd.source.updated || 0) > (doc.source.updated || 0))) doc.source = rd.source; doc.sha = remote.sha; } else doc.sha = null;
        return pushDoc(book, doc, false);
      } catch {}
    }
    setSync('error', 'Not saved: ' + e.message); toast('Notes kept on this device. ' + e.message, 4500);
  }
}
async function pullDoc(book, doc) {
  if (book.local || !GH.ready()) return;
  try {
    const remote = await GH.getText(notePath(book)); if (!remote) return;
    const rd = JSON.parse(remote.text);
    doc.annotations = mergeAnn(doc.annotations, rd.annotations || []); doc.sha = remote.sha;
    if ((rd.progress?.t || 0) > (doc.progress?.t || 0)) doc.progress = rd.progress;
    if (rd.source && (!doc.source || (rd.source.updated || 0) > (doc.source.updated || 0))) doc.source = rd.source;
    saveDoc(book.path, doc);
  } catch (e) { console.warn('pull', e); }
}
async function flushDirty() {
  if (!CFG.token) return;
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('lumen.doc.')) continue;
    const p = k.slice(10); if (p.startsWith('local:') || (R.book && R.book.path === p)) continue;
    const d = loadDoc(p); if (d.dirty) { const b = findBook(p) || mkBook(p); await pushDoc(b, d); }
  }
}
const saveProgress = throttle(() => { if (R.book) { R.progressDirty = true; saveDoc(R.book.path, R.doc); } }, 1200);

/* ════════════════ opening books ════════════════ */
const CDN = {
  pdf: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/legacy/build/pdf.min.mjs',
  pdfWorker: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/legacy/build/pdf.worker.min.mjs',
  jszip: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  epub: 'https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js'
};
const loaded = {};
function loadScript(src) {
  return loaded[src] || (loaded[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res;
    s.onerror = () => { delete loaded[src]; rej(new Error('Could not load the reader engine. Check your connection.')); };
    document.head.appendChild(s);
  }));
}
let pdfjsLib = null;
async function loadPdfjs() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import(CDN.pdf);
  pdfjsLib.GlobalWorkerOptions.workerSrc = CDN.pdfWorker;
  return pdfjsLib;
}

async function fetchBookData(book) {
  if (book.local) return book.data.slice(0);
  const key = `${location.origin}/__lumen__/${encodeURIComponent(book.sha || book.path)}`;
  let cache = null;
  try { cache = await caches.open('lumen-books-v1'); const hit = await cache.match(key); if (hit) return hit.arrayBuffer(); } catch {}
  const buf = await GH.raw(book.path);
  try { if (cache) await cache.put(key, new Response(buf.slice(0))); } catch {}
  return buf;
}

async function openBook(book, opts = {}) {
  if (!book) return;
  showView('reader'); setBusy('Unsealing the scroll…'); BG.pause(true);
  R.book = book; R.doc = loadDoc(book.path); R.kind = book.ext; R.progressDirty = false; R.pending = null;
  $('#rTitle').textContent = book.title; $('#rSub').textContent = book.folder || ''; $('#footLabel').textContent = '—'; $('#footBar').style.width = '0';
  const recent = LS.get('lumen.recent', {}); recent[book.path] = Date.now(); LS.set('lumen.recent', recent);
  setSync(R.doc.dirty ? 'pending' : canSync(book) ? 'synced' : 'local');
  $('#pdfView').hidden = book.ext !== 'pdf'; $('#epubWrap').hidden = book.ext !== 'epub';
  $('#ePrev').hidden = $('#eNext').hidden = book.ext !== 'epub';
  $('#rDraw').hidden = book.ext !== 'pdf'; R.drawing = false; $('#pdfView').classList.remove('drawing'); $('#rDraw').classList.remove('on');
  try {
    const [buf] = await Promise.all([fetchBookData(book), pullDoc(book, R.doc)]);
    if (R.book !== book) return;
    if (book.ext === 'pdf') await openPdf(buf); else await openEpub(buf);
    if (R.doc.dirty && canSync(book)) { const b = R.book, d = R.doc; R.pushTimer = setTimeout(() => pushDoc(b, d), 1500); }
    if (opts.jump) { const a = findAnn(opts.jump); if (a) setTimeout(() => jumpTo(a), 200); }
  } catch (e) {
    console.error(e); toast('Could not open: ' + e.message, 5000); closeReader();
  } finally { setBusy(null); }
}
function closeReader() {
  const book = R.book, doc = R.doc;
  hideSelBar(); togglePanel(false); $('#aaPop').hidden = true;
  if (book && doc) {
    saveDoc(book.path, doc);
    if (canSync(book) && (doc.dirty || R.progressDirty)) { clearTimeout(R.pushTimer); pushDoc(book, doc); }
  }
  try { R.pdf?.io?.disconnect(); R.pdf?.doc?.destroy(); } catch {}
  try { R.epub?.book?.destroy(); } catch {}
  R.pdf = R.epub = null; R.book = null; R.doc = null; R.kind = null;
  $('#pdfView').innerHTML = ''; $('#epubView').innerHTML = '';
  showView('library'); BG.pause(false); renderLibrary();
}
function showView(name) { for (const v of $$('.view')) v.hidden = v.id !== name + 'View'; document.body.dataset.v = name; }

/* ════════════════ PDF ════════════════ */
async function openPdf(buf) {
  const lib = await loadPdfjs();
  // Scanned books (e.g. from the Internet Archive) use JPEG 2000 / JBIG2 images, which need the decoder files.
  const PJ = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/';
  const doc = await lib.getDocument({ data: new Uint8Array(buf), wasmUrl: PJ + 'wasm/', cMapUrl: PJ + 'cmaps/', cMapPacked: true, standardFontDataUrl: PJ + 'standard_fonts/', iccUrl: PJ + 'iccs/' }).promise;
  const first = await doc.getPage(1);
  const P = R.pdf = { doc, base: first.getViewport({ scale: 1 }), zoom: LS.get('lumen.pdfzoom', 1), pages: [], live: [], layoutId: 0, io: null, scale: 1 };
  try { P.labels = await doc.getPageLabels(); } catch { P.labels = null; }
  refreshPages();
  doc.getMetadata().then(m => autoSource({ title: m?.info?.Title, author: m?.info?.Author })).catch(() => {});
  if (R.doc.source?.title) $('#rTitle').textContent = R.doc.source.title;
  layoutPdf();
  const p = R.doc.progress || {};
  await new Promise(r => requestAnimationFrame(r));
  pdfGoto(p.page || 1, p.y || 0);
  const view = $('#pdfView');
  view.onscroll = throttle(onPdfScroll, 120);
  view.onclick = onPdfTap;
  onPdfScroll();
}
function layoutPdf() {
  const P = R.pdf, view = $('#pdfView');
  P.io?.disconnect(); P.layoutId++; view.innerHTML = ''; P.pages = []; P.live = [];
  const avail = Math.min(view.clientWidth - 20, 1100);
  P.scale = (avail / P.base.width) * P.zoom;
  const frag = document.createDocumentFragment();
  for (let n = 1; n <= P.doc.numPages; n++) {
    const el = document.createElement('div'); el.className = 'pg'; el.dataset.n = n;
    el.style.width = Math.floor(P.base.width * P.scale) + 'px'; el.style.height = Math.floor(P.base.height * P.scale) + 'px';
    el.innerHTML = `<canvas></canvas><div class="hl"></div><div class="textLayer"></div><div class="pgnum">${n}</div>`;
    frag.appendChild(el); P.pages.push({ el, n, state: 0 });
  }
  view.appendChild(frag);
  P.io = new IntersectionObserver(ents => { for (const e of ents) if (e.isIntersecting) queueRender(P.pages[e.target.dataset.n - 1]); }, { root: view, rootMargin: '700px 0px' });
  P.pages.forEach(p => P.io.observe(p.el));
}
/* Pages are drawn one or two at a time, nearest first, with a cap on canvas size,
   so big scanned books never run a tablet out of graphics memory (which shows as
   blank white pages). Any failure shows a message and a retry button on the page. */
const TOUCH = matchMedia('(pointer: coarse)').matches;
const MAXPX = TOUCH ? 3.2e6 : 6e6, MAXLIVE = TOUCH ? 6 : 10;
const RQ = { q: [], busy: 0 };
function queueRender(pg) { if (!pg || pg.state) return; if (!RQ.q.includes(pg)) RQ.q.push(pg); pumpRender(); }
function pumpRender() {
  const P = R.pdf; if (!P) { RQ.q = []; return; }
  const cur = R.doc?.progress?.page || 1;
  RQ.q = RQ.q.filter(p => !p.state && P.pages[p.n - 1] === p && Math.abs(p.n - cur) <= MAXLIVE);
  while (RQ.busy < (TOUCH ? 1 : 2) && RQ.q.length) {
    RQ.q.sort((a, b) => Math.abs(a.n - cur) - Math.abs(b.n - cur));
    const pg = RQ.q.shift(); RQ.busy++;
    renderPdfPage(pg).finally(() => { RQ.busy--; pumpRender(); });
  }
}
function pageMsg(pg, html) { let m = pg.el.querySelector('.pgmsg'); if (!html) { m?.remove(); return; } if (!m) { m = document.createElement('div'); m.className = 'pgmsg'; pg.el.appendChild(m); } m.innerHTML = html; }
async function renderPdfPage(pg) {
  const P = R.pdf; if (!P || pg.state) return;
  pg.state = 1; const id = P.layoutId; pageMsg(pg, '<span class="pgspin"></span>Drawing page ' + pg.n + '…');
  let task = null;
  try {
    const page = await P.doc.getPage(pg.n); if (id !== P.layoutId) return;
    const vp = page.getViewport({ scale: P.scale });
    const el = pg.el; el.style.width = Math.floor(vp.width) + 'px'; el.style.height = Math.floor(vp.height) + 'px';
    let dpr = pg.lowres ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    if (vp.width * vp.height * dpr * dpr > MAXPX) dpr = Math.sqrt(MAXPX / (vp.width * vp.height));
    const old = el.querySelector('canvas'), c = document.createElement('canvas');
    c.width = Math.max(1, Math.floor(vp.width * dpr)); c.height = Math.max(1, Math.floor(vp.height * dpr)); c.style.width = Math.floor(vp.width) + 'px'; c.style.height = Math.floor(vp.height) + 'px';
    const ctx = c.getContext('2d', { alpha: false }); if (!ctx) throw new Error('the device has no graphics memory left');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    c.addEventListener('contextlost', () => { pg.state = 0; el.classList.remove('done'); queueRender(pg); });
    task = page.render({ canvasContext: ctx, canvas: c, viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined });
    let timer; await Promise.race([task.promise, new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('it took too long')), 90000); })]).finally(() => clearTimeout(timer));
    if (id !== P.layoutId) return;
    old.replaceWith(c); el.classList.add('done'); pageMsg(pg, null);
    pg.state = 2; drawPdfMarks(pg); P.live.push(pg.n);
    if (P.live.length > MAXLIVE) { // free memory far from where we are
      const cur = R.doc.progress.page || pg.n;
      P.live.sort((a, b) => Math.abs(b - cur) - Math.abs(a - cur));
      const drop = P.live.shift(); const d = P.pages[drop - 1];
      if (d && d !== pg) { const cv = d.el.querySelector('canvas'); cv.width = cv.height = 0; d.el.querySelector('.textLayer').innerHTML = ''; d.el.classList.remove('done'); d.state = 0; }
    }
    try {
      const tl = el.querySelector('.textLayer'); tl.innerHTML = '';
      el.style.setProperty('--total-scale-factor', vp.scale); el.style.setProperty('--scale-factor', vp.scale);
      const tc = await page.getTextContent(); if (id !== P.layoutId) return;
      if (!tc.items.some(i => (i.str || '').trim())) {
        P.noText = (P.noText || 0) + 1;
        if ((P.noText >= 2 || pg.n > 1) && !P.warned) { P.warned = true; toast('This PDF is scanned pictures, so its text can’t be selected. Tap ✎ at the top to mark areas instead.', 7000); }
      }
      await new pdfjsLib.TextLayer({ textContentSource: tc, container: tl, viewport: vp }).render();
      const eoc = document.createElement('div'); eoc.className = 'endOfContent'; tl.appendChild(eoc);
    } catch (e) { console.warn('text layer', pg.n, e); }
  } catch (e) {
    try { task?.cancel(); } catch {}
    console.warn('page', pg.n, e); pg.state = 3;
    if (!pg.lowres) { pg.lowres = true; pg.state = 0; pageMsg(pg, '<span class="pgspin"></span>Trying page ' + pg.n + ' again…'); setTimeout(() => queueRender(pg), 800); return; }
    pageMsg(pg, `<b>Page ${pg.n} couldn’t be drawn</b><br>${esc(e?.message || String(e))}<br><button class="btn ghost" data-retry="${pg.n}">Try again</button>`);
  }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-retry]'); if (!b || !R.pdf) return; e.stopPropagation(); const pg = R.pdf.pages[+b.dataset.retry - 1]; pg.state = 0; queueRender(pg); }, true);
function drawPdfMarks(pg) {
  const hl = pg.el.querySelector('.hl'); let h = '';
  for (const a of liveAnns()) {
    if (a.kind !== 'pdf') continue;
    if (a.type === 'bookmark') { if (a.loc.page === pg.n) h += '<div class="bmrib"></div>'; continue; }
    const rs = (a.loc.rects || []).filter(r => r.p === pg.n);
    rs.forEach((r, i) => { h += `<div class="mark ${a.area ? 'area' : a.style === 'underline' ? 'underline' : ''}" style="left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%;--c:${a.color}"></div>`; });
    if (a.note && rs.length) { const l = rs[rs.length - 1]; h += `<div class="notepin" style="left:auto;right:4px;top:${l.y * 100}%">註</div>`; }
    if (a.type === 'note' && a.loc.page === pg.n && !rs.length) h += `<div class="notepin" style="right:6px;top:10px;left:auto">註</div>`;
  }
  hl.innerHTML = h;
}
function onPdfScroll() {
  const P = R.pdf; if (!P) return;
  const view = $('#pdfView'), probe = view.scrollTop + view.clientHeight * 0.3;
  let cur = P.pages[0];
  for (const p of P.pages) { if (p.el.offsetTop <= probe) cur = p; else break; }
  const y = Math.max(0, Math.min(1, (view.scrollTop - cur.el.offsetTop) / cur.el.offsetHeight));
  R.doc.progress = { page: cur.n, y: +y.toFixed(4), pct: cur.n / P.doc.numPages, label: `p. ${cur.n}`, t: Date.now() };
  saveProgress(); updateFoot();
  for (let k = cur.n - 1; k <= cur.n + 1; k++) { const q = P.pages[k - 1]; if (q && !q.state) queueRender(q); }
  pumpRender();
}
function pdfGoto(n, yFrac = 0) {
  const P = R.pdf; if (!P) return; n = Math.max(1, Math.min(P.doc.numPages, n));
  const el = P.pages[n - 1].el; $('#pdfView').scrollTop = el.offsetTop + yFrac * el.offsetHeight - 14;
}
function onPdfTap(e) {
  if (R.drawing) return;
  const sel = getSelection(); if (sel && !sel.isCollapsed) return;
  const pgEl = e.target.closest('.pg'); if (!pgEl) return;
  const n = +pgEl.dataset.n, r = pgEl.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  const hit = liveAnns().find(a => a.kind === 'pdf' && (a.loc.rects || []).some(q => q.p === n && x >= q.x - .01 && x <= q.x + q.w + .01 && y >= q.y - .006 && y <= q.y + q.h + .006));
  if (hit) openEditor(hit);
}
function setDrawing(on) {
  R.drawing = !!on && R.kind === 'pdf';
  $('#pdfView').classList.toggle('drawing', R.drawing); $('#rDraw').classList.toggle('on', R.drawing);
  if (R.drawing) { clearSelection(); hideSelBar(); toast('Drag across the page to mark an area', 2200); }
}
function bindDrawing() {
  const view = $('#pdfView'); let d = null;
  view.addEventListener('pointerdown', e => {
    if (!R.drawing) return;
    const pg = e.target.closest('.pg'); if (!pg) return;
    e.preventDefault();
    const r = pg.getBoundingClientRect();
    d = { pg, r, n: +pg.dataset.n, x0: (e.clientX - r.left) / r.width, y0: (e.clientY - r.top) / r.height, box: document.createElement('div') };
    d.box.className = 'drawbox'; pg.appendChild(d.box);
    try { view.setPointerCapture(e.pointerId); } catch {}
  });
  view.addEventListener('pointermove', e => {
    if (!d) return; e.preventDefault();
    const x1 = Math.max(0, Math.min(1, (e.clientX - d.r.left) / d.r.width)), y1 = Math.max(0, Math.min(1, (e.clientY - d.r.top) / d.r.height));
    d.x = Math.min(d.x0, x1); d.y = Math.min(d.y0, y1); d.w = Math.abs(x1 - d.x0); d.h = Math.abs(y1 - d.y0);
    Object.assign(d.box.style, { left: d.x * 100 + '%', top: d.y * 100 + '%', width: d.w * 100 + '%', height: d.h * 100 + '%' });
  });
  const end = () => {
    if (!d) return; const g = d; d = null;
    setTimeout(() => g.box.remove(), 400);
    if (!(g.w > 0.015 && g.h > 0.006)) return;
    const f = v => +v.toFixed(5);
    R.pending = { kind: 'pdf', area: true, text: '', loc: { page: g.n, rects: [{ p: g.n, x: f(g.x), y: f(g.y), w: f(g.w), h: f(g.h) }] }, label: `p. ${printedPage(g.n)} · area`, pct: g.n / R.pdf.doc.numPages };
    showSelBar();
  };
  view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
}
function pdfSelection() {
  const sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  if (!$('#pdfView').contains(range.commonAncestorContainer)) return null;
  const text = sel.toString().replace(/\s+\n/g, '\n').trim(); if (!text) return null;
  const pages = R.pdf.pages.filter(p => p.state === 2).map(p => ({ n: p.n, r: p.el.getBoundingClientRect() }));
  const rects = [];
  for (const cr of range.getClientRects()) {
    if (cr.width < 1 || cr.height < 1) continue;
    const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    const pg = pages.find(p => cx >= p.r.left && cx <= p.r.right && cy >= p.r.top && cy <= p.r.bottom); if (!pg) continue;
    if (cr.height / pg.r.height > 0.08) continue;
    rects.push({ p: pg.n, x: (cr.left - pg.r.left) / pg.r.width, y: (cr.top - pg.r.top) / pg.r.height, w: cr.width / pg.r.width, h: cr.height / pg.r.height });
  }
  if (!rects.length) return null;
  const merged = mergeRects(rects);
  return { kind: 'pdf', text, loc: { page: merged[0].p, rects: merged }, label: `p. ${printedPage(merged[0].p)}`, pct: merged[0].p / R.pdf.doc.numPages };
}
function mergeRects(rs) {
  rs.sort((a, b) => a.p - b.p || a.y - b.y || a.x - b.x);
  const out = [];
  for (const r of rs) {
    const l = out.find(o => o.p === r.p && Math.abs((o.y + o.h / 2) - (r.y + r.h / 2)) < Math.min(o.h, r.h) * 0.6 && r.x <= o.x + o.w + 0.015 && r.x + r.w >= o.x - 0.015);
    if (l) { const x1 = Math.min(l.x, r.x), y1 = Math.min(l.y, r.y), x2 = Math.max(l.x + l.w, r.x + r.w), y2 = Math.max(l.y + l.h, r.y + r.h); Object.assign(l, { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }); }
    else out.push({ ...r });
  }
  const f = v => +v.toFixed(5);
  return out.map(r => ({ p: r.p, x: f(r.x), y: f(r.y), w: f(r.w), h: f(r.h) }));
}
function setPdfZoom(z) {
  const P = R.pdf; if (!P) return;
  P.zoom = Math.max(.5, Math.min(3, Math.round(z * 10) / 10)); LS.set('lumen.pdfzoom', P.zoom);
  const { page = 1, y = 0 } = R.doc.progress; layoutPdf(); pdfGoto(page, y); syncAa();
}

/* ════════════════ EPUB ════════════════ */
const THEMES = { ivory: { bg: '#f3e6c8', fg: '#2b1d10', a: '#7d3b14' }, paper: { bg: '#ffffff', fg: '#1b1b1b', a: '#7d3b14' }, night: { bg: '#1a120a', fg: '#e8d6b0', a: '#d6b268' } };
let themeN = 0;
async function openEpub(buf) {
  await loadScript(CDN.jszip); await loadScript(CDN.epub);
  const book = ePub(buf);
  R.epub = { book, rendition: null, toc: [], chapter: '', drawn: [] };
  book.loaded.metadata.then(m => autoSource({ title: m.title, author: m.creator, publisher: m.publisher, date: m.pubdate, id: m.identifier })).catch(() => {});
  if (R.doc.source?.title) $('#rTitle').textContent = R.doc.source.title;
  book.loaded.navigation.then(nav => { const flat = []; const walk = (items, d) => items.forEach(i => { flat.push({ label: (i.label || '').trim(), href: i.href, d }); if (i.subitems?.length) walk(i.subitems, d + 1); }); walk(nav.toc || [], 0); if (R.epub) R.epub.toc = flat; renderPanel(); }).catch(() => {});
  await makeRendition(R.doc.progress?.cfi);
  book.ready.then(async () => {
    const key = 'lumen.loc.' + (R.book.sha || R.book.path);
    const saved = localStorage.getItem(key);
    if (saved) book.locations.load(saved); else { await book.locations.generate(1600); try { localStorage.setItem(key, book.locations.save()); } catch {} }
    if (R.epub?.book === book) { const loc = R.epub.rendition.currentLocation(); if (loc?.start) onRelocated(loc); }
  }).catch(e => console.warn('locations', e));
}
async function makeRendition(startCfi) {
  const E = R.epub, view = $('#epubView');
  if (E.rendition) { try { E.rendition.destroy(); } catch {} view.innerHTML = ''; }
  const flow = LS.get('lumen.flow', 'paginated');
  const rd = E.rendition = E.book.renderTo(view, { width: '100%', height: '100%', flow, spread: 'none', allowScriptedContent: false });
  E.drawn = [];
  rd.hooks.content.register(contents => {
    try { contents.addStylesheet('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&display=swap'); } catch {}
    contents.document.addEventListener('selectionchange', debounce(() => {
      const s = contents.window.getSelection(); if ((!s || s.isCollapsed) && R.pending?.kind === 'epub' && !R.selbarBusy) hideSelBar();
    }, 250));
  });
  applyEpubTheme();
  rd.on('selected', (cfiRange, contents) => {
    const text = contents.window.getSelection().toString().trim(); if (!text) return;
    R.pending = { kind: 'epub', text, loc: { cfi: cfiRange }, label: E.chapter || '', pct: epubPct(cfiRange), contents };
    showSelBar();
  });
  rd.on('relocated', onRelocated);
  let tx = 0, ty = 0;
  rd.on('touchstart', e => { const t = e.changedTouches[0]; tx = t.screenX; ty = t.screenY; });
  rd.on('touchend', e => {
    const t = e.changedTouches[0], dx = t.screenX - tx, dy = t.screenY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6 && !epubHasSel()) dx < 0 ? rd.next() : rd.prev();
  });
  rd.on('keyup', onKey);
  await rd.display(startCfi || undefined);
  drawEpubMarks();
}
function epubPct(cfi) { try { const L = R.epub.book.locations; return L && L.length() ? L.percentageFromCfi(cfi) : null; } catch { return null; } }
function epubHasSel() { try { return R.epub.rendition.getContents().some(c => { const s = c.window.getSelection(); return s && !s.isCollapsed; }); } catch { return false; } }
function onRelocated(loc) {
  const E = R.epub; if (!E || !loc?.start) return;
  const href = (loc.start.href || '').split('#')[0];
  const hit = [...E.toc].reverse().find(t => t.href && href && (t.href.split('#')[0].endsWith(href) || href.endsWith(t.href.split('#')[0])));
  E.chapter = hit?.label || E.chapter || '';
  const pct = epubPct(loc.start.cfi);
  R.doc.progress = { cfi: loc.start.cfi, pct: pct ?? R.doc.progress?.pct ?? 0, label: E.chapter, t: Date.now() };
  saveProgress(); updateFoot();
}
function applyEpubTheme() {
  const E = R.epub; if (!E?.rendition) return;
  const t = THEMES[LS.get('lumen.theme', 'ivory')] || THEMES.ivory, name = 'lumen' + (++themeN);
  E.rendition.themes.register(name, {
    'html, body': { background: `${t.bg} !important`, color: `${t.fg} !important` },
    'body': { 'font-family': "'Cormorant Garamond', Georgia, serif !important", 'line-height': '1.6 !important' },
    'p, li, span, div, h1, h2, h3, h4, h5, h6, blockquote, td': { color: 'inherit !important', background: 'transparent !important' },
    'a, a *': { color: `${t.a} !important` },
    '::selection': { background: 'rgba(255,186,40,.42)' },
    'img, svg': { 'max-width': '100% !important' }
  });
  E.rendition.themes.select(name);
  E.rendition.themes.fontSize(LS.get('lumen.fs', 110) + '%');
}
function drawEpubMarks() {
  const E = R.epub; if (!E?.rendition) return;
  for (const d of E.drawn) { try { E.rendition.annotations.remove(d.cfi, d.type); } catch {} }
  E.drawn = [];
  const night = LS.get('lumen.theme', 'ivory') === 'night';
  for (const a of liveAnns()) {
    if (a.kind !== 'epub' || a.type === 'bookmark' || !a.loc.cfi || a.type === 'note' && !a.text) continue;
    const type = a.style === 'underline' ? 'underline' : 'highlight';
    const styles = type === 'underline' ? { stroke: a.color, 'stroke-width': '2', 'stroke-opacity': '0.95' } : { fill: a.color, 'fill-opacity': night ? '0.3' : '0.4', 'mix-blend-mode': night ? 'screen' : 'multiply' };
    try { E.rendition.annotations.add(type, a.loc.cfi, { id: a.id }, () => openEditor(findAnn(a.id)), 'lumen-' + type, styles); E.drawn.push({ cfi: a.loc.cfi, type }); } catch (e) { console.warn(e); }
  }
}
async function setFlow(flow) {
  if (!R.epub) return; LS.set('lumen.flow', flow);
  setBusy('Re-binding pages…'); try { await makeRendition(R.doc.progress?.cfi); } finally { setBusy(null); } syncAa();
}

/* ════════════════ shared reader actions ════════════════ */
function updateFoot() {
  const p = R.doc?.progress || {}; let label = '';
  if (R.kind === 'pdf' && R.pdf) { const n = p.page || 1, pr = printedPage(n); label = `Page ${n} of ${R.pdf.doc.numPages}${pr !== String(n) ? ` · printed p. ${pr}` : ''}`; $('#rSub').textContent = `${Math.round((p.pct || 0) * 100)}% · p. ${pr}`; }
  else if (R.kind === 'epub') { const pc = p.pct != null ? Math.round(p.pct * 100) + '%' : ''; label = [p.label, pc].filter(Boolean).join(' · ') || '—'; $('#rSub').textContent = p.label || ''; }
  $('#footLabel').textContent = label; $('#footBar').style.width = ((p.pct || 0) * 100) + '%';
  $('#rMark').classList.toggle('on', !!bookmarkHere());
}
function go(dir) {
  if (R.kind === 'epub' && R.epub) dir > 0 ? R.epub.rendition.next() : R.epub.rendition.prev();
  else if (R.kind === 'pdf' && R.pdf) { const v = $('#pdfView'); v.scrollBy({ top: dir * v.clientHeight * 0.85, behavior: 'smooth' }); }
}
function onKey(e) {
  if (!R.book || !$('#editor').hidden || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
}
function currentLoc() {
  if (R.kind === 'pdf') { const pg = R.doc.progress.page || 1; return { kind: 'pdf', loc: { page: pg, rects: [] }, pg: printedPage(pg), label: `p. ${printedPage(pg)}`, pct: pg / R.pdf.doc.numPages }; }
  const loc = R.epub.rendition.currentLocation(); const cfi = loc?.start?.cfi || R.doc.progress.cfi;
  return { kind: 'epub', loc: { cfi }, label: R.epub.chapter || 'Location', pct: epubPct(cfi) };
}
function bookmarkHere() {
  if (!R.doc) return null;
  const bms = liveAnns().filter(a => a.type === 'bookmark');
  if (R.kind === 'pdf') return bms.find(b => b.loc.page === (R.doc.progress.page || 1));
  try {
    const loc = R.epub?.rendition?.currentLocation(); if (!loc?.start) return null;
    const C = new ePub.CFI();
    return bms.find(b => C.compare(b.loc.cfi, loc.start.cfi) >= 0 && C.compare(b.loc.cfi, loc.end.cfi) <= 0);
  } catch { return null; }
}
function toggleBookmark() {
  if (!R.doc || (!R.pdf && !R.epub)) return;
  const ex = bookmarkHere();
  if (ex) { ex.deleted = true; ex.updated = Date.now(); toast('Bookmark released'); }
  else { const c = currentLoc(); R.doc.annotations.push({ id: uid(), type: 'bookmark', ...c, color: '#f6c855', text: '', note: '', tags: [], created: Date.now(), updated: Date.now() }); toast('Bookmarked ✦'); }
  touchDoc(); updateFoot();
}
function redrawMarks() {
  if (R.kind === 'pdf' && R.pdf) R.pdf.pages.filter(p => p.state === 2).forEach(drawPdfMarks);
  if (R.kind === 'epub') drawEpubMarks();
}
function jumpTo(a) {
  if (a.kind === 'pdf') pdfGoto(a.loc.page || a.loc.rects?.[0]?.p || 1, Math.max(0, (a.loc.rects?.[0]?.y || 0) - 0.08));
  else if (R.epub && a.loc.cfi) R.epub.rendition.display(a.loc.cfi);
}

/* selection toolbar */
function buildSelBar() {
  const nt = LS.get('lumen.nt', 'quote');
  $('#selbar').innerHTML = `<button class="sb ntp" data-sel="type" aria-label="Kind of note"><b>${NT[nt].g}</b><span>${NT[nt].label}</span></button>` + COLORS.map(c => `<button class="dot" data-color="${c}" style="--c:${c}" aria-label="Highlight"></button>`).join('') +
    `<span class="sep"></span><button class="sb" data-sel="note" aria-label="Add note">${svgIcon('pen')}</button><button class="sb" data-sel="copy" aria-label="Copy">${svgIcon('copy')}</button><button class="sb" data-sel="close" aria-label="Dismiss">${svgIcon('close')}</button>`;
}
function showSelBar() { $('#selbar').classList.add('show'); }
function hideSelBar() { $('#selbar').classList.remove('show'); R.pending = null; }
function clearSelection() {
  try { R.pending?.contents?.window.getSelection().removeAllRanges(); } catch {}
  try { getSelection().removeAllRanges(); } catch {}
}
function createFromSelection(color, withNote) {
  const p = R.pending; if (!p) return;
  const nt = LS.get('lumen.nt', 'quote');
  const a = { id: uid(), type: 'highlight', nt, kind: p.kind, ...(p.area ? { area: true } : {}), style: p.area ? 'highlight' : LS.get('lumen.style', 'highlight'), color, text: p.text.slice(0, 6000), note: '', why: '', tags: [], label: p.label, pct: p.pct, loc: p.loc, created: Date.now(), updated: Date.now() };
  if (p.kind === 'pdf' && p.loc?.page) a.pg = printedPage(p.loc.page);
  R.doc.annotations.push(a); clearSelection(); hideSelBar(); touchDoc();
  if (p.area) setDrawing(false);
  if (withNote || nt !== 'quote') openEditor(a);
}

/* editor */
let ED = null;
function openEditor(a) {
  if (!a) return; ED = a;
  $('#edLoc').textContent = [a.type === 'note' ? 'Page note' : a.type === 'bookmark' ? 'Bookmark' : 'Highlight', annLabel(a), new Date(a.created).toLocaleDateString()].filter(Boolean).join(' · ');
  $('#edType').innerHTML = NT_ORDER.map(k => `<button data-v="${k}" class="${ntOf(a) === k ? 'on' : ''}"><span class="g">${NT[k].g}</span>${NT[k].label}</button>`).join('');
  $('#edWhy').value = a.why || '';
  $('#edPage').value = a.pgOverride || ''; $('#edPage').placeholder = a.pg || (a.kind === 'pdf' ? String(pdfPageOf(a) || '') : 'e.g. 42 (from the print edition)');
  syncEditorType(); updateEditorCite();
  $('#edText').value = a.text || ''; $('#edText').style.setProperty('--c', a.color); $('#edText').hidden = $('#edTextLbl').hidden = a.type === 'bookmark';
  $('#edNote').value = a.note || ''; $('#edTags').value = (a.tags || []).join(', ');
  $('#edColors').innerHTML = COLORS.map(c => `<button class="dot ${c === a.color ? 'on' : ''}" data-c="${c}" style="--c:${c}"></button>`).join('');
  $$('#edStyle button').forEach(b => b.classList.toggle('on', b.dataset.v === (a.style || 'highlight')));
  $('#edStyle').parentElement && ($('#edStyle').previousElementSibling.hidden = $('#edStyle').hidden = a.type !== 'highlight');
  $('#edDelete').textContent = 'Delete'; $('#edDelete').dataset.armed = '';
  openModal('#editor');
  if (!a.note && !matchMedia('(hover:none)').matches) setTimeout(() => $('#edNote').focus(), 200);
}
function edType() { return $('#edType button.on')?.dataset.v || 'quote'; }
function syncEditorType() {
  const t = edType(); $('#edNoteLbl').textContent = NT[t].note; $('#edNote').placeholder = NT[t].ph; checkOverlap();
}
function checkOverlap() {
  const t = edType(), w = $('#edWarn');
  const r = ED && ['para', 'summary', 'idea'].includes(t) ? overlap($('#edNote').value, ED.text) : 0;
  w.hidden = r < 0.25;
  if (!w.hidden) w.textContent = `⚠ ${Math.round(r * 100)}% of your phrases match the original wording. Rewrite it in your own words, or keep it as a Quote.`;
}
function updateEditorCite() {
  if (!ED) return;
  const pg = $('#edPage').value.trim() || citePage(ED);
  const s = R.doc?.source;
  $('#edCite').classList.toggle('empty', !s?.title && !(s?.authors || []).length);
  $('#edCite').innerHTML = chicagoNote(s, pg, R.book?.title) + (!s?.title && !(s?.authors || []).length ? '<br><span style="font-size:14px">Add the book’s details in Notes → Source to complete this citation.</span>' : '');
}
function saveEditor() {
  const a = ED; if (!a) return;
  a.nt = edType(); a.why = $('#edWhy').value.trim(); a.pgOverride = $('#edPage').value.trim(); if (a.type !== 'bookmark') a.text = $('#edText').value.trim();
  a.note = $('#edNote').value.trim();
  a.tags = [...new Set($('#edTags').value.split(/[,#\n]+/).map(t => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean))];
  a.color = $('#edColors .dot.on')?.dataset.c || a.color;
  a.style = $('#edStyle button.on')?.dataset.v || a.style;
  a.updated = Date.now(); closeModal('#editor'); touchDoc();
}
function deleteEditor() {
  const b = $('#edDelete');
  if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; return; }
  const a = ED; Object.keys(a).forEach(k => { if (!['id', 'kind', 'type'].includes(k)) delete a[k]; });
  a.deleted = true; a.updated = Date.now(); closeModal('#editor'); touchDoc(); updateFoot();
}
function addPageNote() {
  if (!R.doc) return; const c = currentLoc();
  const a = { id: uid(), type: 'note', nt: 'idea', ...c, color: '#f6c855', style: 'highlight', text: '', note: '', why: '', tags: [], created: Date.now(), updated: Date.now() };
  R.doc.annotations.push(a); togglePanel(false); openEditor(a);
  // a blank note is removed if the editor is dismissed without text
  ED._fresh = true;
}

/* side panel */
function togglePanel(open) {
  $('#panel').classList.toggle('open', open); $('#scrim').classList.toggle('show', open); $('#rPanel').classList.toggle('on', open);
  if (open) renderPanel();
}
function sortAnns(list) {
  return [...list].sort((a, b) => {
    if (a.kind === 'pdf' && b.kind === 'pdf') { const pa = a.loc.page || a.loc.rects?.[0]?.p || 0, pb = b.loc.page || b.loc.rects?.[0]?.p || 0; return pa - pb || (a.loc.rects?.[0]?.y || 0) - (b.loc.rects?.[0]?.y || 0); }
    if (a.kind === 'epub' && b.kind === 'epub') { try { return new ePub.CFI().compare(a.loc.cfi, b.loc.cfi); } catch {} }
    return (a.pct ?? 0) - (b.pct ?? 0) || a.created - b.created;
  });
}
function annHTML(a, book) {
  const tags = (a.tags || []).map(t => `<span class="tag">#${esc(t)}</span>`).join('');
  const t = ntOf(a), bm = a.type === 'bookmark';
  return `<div class="ann ${bm ? 'bm' : 'nt-' + t}" data-id="${a.id}" ${book ? `data-book="${esc(book)}"` : ''} style="--c:${a.color || '#f6c855'}">
    <div class="loc">${bm ? '✦ Bookmark · ' : `<span class="ntb">${NT[t].g}</span>${NT[t].label} · `}${esc(annLabel(a))}${a.pct ? ` · ${Math.round(a.pct * 100)}%` : ''}</div>
    ${a.text ? `<blockquote>${esc(a.text)}</blockquote>` : ''}${a.note ? `<div class="note">${esc(a.note)}</div>` : ''}${a.why ? `<div class="why"><b>WHY</b>${esc(a.why)}</div>` : ''}${tags ? `<div class="tags">${tags}</div>` : ''}
    ${bm ? '' : `<div class="cprow"><button class="btn ghost sm" data-cpa="both" data-id="${a.id}">Copy highlight + note</button>${a.text ? `<button class="btn ghost sm" data-cpa="text" data-id="${a.id}">Copy highlight</button>` : ''}${a.note ? `<button class="btn ghost sm" data-cpa="note" data-id="${a.id}">Copy note</button>` : ''}</div>`}
    ${book ? '' : `<button class="edit" data-edit="${a.id}" aria-label="Edit">${svgIcon('pen')}</button>`}</div>`;
}
function renderPanel() {
  if (!$('#panel').classList.contains('open') || !R.doc) return;
  $$('.tab').forEach(t => t.classList.toggle('on', t.dataset.tab === UI.ptab));
  $('#pfilter').hidden = UI.ptab === 'toc' || UI.ptab === 'source';
  $('#ptypes').hidden = UI.ptab !== 'notes';
  $('#ptypes').innerHTML = NT_ORDER.map(k => `<button class="chip ${UI.ptype === k ? 'on' : ''}" data-pt="${k}"><span class="g" style="font-family:var(--glyph);letter-spacing:0;margin-right:4px">${NT[k].g}</span>${NT[k].label}</button>`).join('');
  $('#pcolors').innerHTML = COLORS.map(c => `<button class="dot ${UI.pcolor === c ? 'on' : ''}" data-pc="${c}" style="--c:${c}"></button>`).join('');
  const list = $('#plist');
  if (UI.ptab === 'source') { list.innerHTML = sourcePanelHTML(); return; }
  if (UI.ptab === 'toc') {
    if (R.kind === 'epub') { const toc = R.epub?.toc || []; list.innerHTML = toc.length ? `<div class="toc">${toc.map((t, i) => `<a href="#" data-toc="${i}" style="padding-left:${4 + t.d * 16}px">${esc(t.label)}</a>`).join('')}</div>` : '<div class="empty"><b>無</b>No table of contents</div>'; }
    else renderPdfOutline(list);
    return;
  }
  const q = $('#pq').value.trim().toLowerCase();
  const anns = sortAnns(liveAnns().filter(a => (UI.ptab === 'marks' ? a.type === 'bookmark' : a.type !== 'bookmark') && (!UI.pcolor || a.color === UI.pcolor) &&
    (UI.ptab !== 'notes' || !UI.ptype || ntOf(a) === UI.ptype) &&
    (!q || [a.text, a.note, a.why, annLabel(a), NT[ntOf(a)].label, ...(a.tags || []).map(t => '#' + t)].join(' ').toLowerCase().includes(q))));
  list.innerHTML = anns.length ? anns.map(a => annHTML(a)).join('') : `<div class="empty"><b>${UI.ptab === 'marks' ? '籤' : '註'}</b>${UI.ptab === 'marks' ? 'No bookmarks yet. Tap the ribbon at the top.' : 'Select any text to highlight it, or add a page note.'}</div>`;
}
async function renderPdfOutline(list) {
  const P = R.pdf; if (!P) return;
  if (!P.outline) {
    list.innerHTML = '<div class="empty">Reading outline…</div>';
    const out = [];
    try {
      const walk = async (items, d) => { for (const it of items || []) {
        let page = null;
        try { const dest = typeof it.dest === 'string' ? await P.doc.getDestination(it.dest) : it.dest; if (dest?.[0]) page = (typeof dest[0] === 'number' ? dest[0] : await P.doc.getPageIndex(dest[0])) + 1; } catch {}
        out.push({ label: it.title, page, d }); await walk(it.items, d + 1);
      } };
      await walk(await P.doc.getOutline(), 0);
    } catch {}
    P.outline = out;
  }
  if (UI.ptab !== 'toc') return;
  list.innerHTML = P.outline.length ? `<div class="toc">${P.outline.map(o => `<a href="#" data-page="${o.page || ''}" style="padding-left:${4 + o.d * 16}px">${esc(o.label)}${o.page ? ` <span style="float:right;opacity:.6">${o.page}</span>` : ''}</a>`).join('')}</div>` : '<div class="empty"><b>無</b>This PDF has no outline.</div>';
}
function buildMd(title, anns, src) {
  let s = `# ${src?.title || title}\n\n`;
  s += `**Bibliography:** ${htmlToMd(chicagoBib(src, title))}\n\n_Exported from Lumen Archive · ${new Date().toLocaleString()}_\n\n`;
  for (const a of sortAnns(anns)) {
    if (a.type === 'bookmark') { s += `### 🔖 Bookmark · ${annLabel(a)}\n\n`; continue; }
    const t = ntOf(a);
    s += `### ${NT[t].label} · ${annLabel(a)}\n\n`;
    if (a.text) s += a.text.split('\n').map(l => '> ' + l).join('\n') + '\n\n';
    if (a.note) s += (t === 'quote' ? '' : `**${NT[t].note}:** `) + a.note + '\n\n';
    if (a.why) s += `_Why:_ ${a.why}\n\n`;
    if (a.text || t === 'para' || t === 'summary') s += `Note: ${htmlToMd(chicagoShort(src, citePage(a), title))}\n\n`;
    if (a.tags?.length) s += a.tags.map(x => '#' + x).join(' ') + '\n\n';
  }
  return s;
}
function download(name, text) {
  const AB = window.LumenAndroid || (EMBED ? parent.LumenAndroid : null);
  if (AB?.saveText) { AB.saveText(name, text); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name }); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const safeName = s => {
  const clean = s.replace(/[\\/:*?"<>|#%]+/g, '_').replace(/\s+/g, ' ').trim();
  const m = clean.match(/^(.*?)(\.[a-z0-9]{1,5})?$/i);
  return m[1].slice(0, 90).trim() + (m[2] || '');   // shorten the title, never the .pdf/.epub ending
};

/* display popover */
function syncAa() {
  $$('#aaPop [data-for]').forEach(r => r.hidden = r.dataset.for !== R.kind);
  $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === LS.get('lumen.theme', 'ivory')));
  $$('#flowSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === LS.get('lumen.flow', 'paginated')));
  $$('#styleSeg button').forEach(b => b.classList.toggle('on', b.dataset.v === LS.get('lumen.style', 'highlight')));
  $('#fsOut').textContent = LS.get('lumen.fs', 110) + '%';
  $('#zOut').textContent = Math.round((R.pdf?.zoom || LS.get('lumen.pdfzoom', 1)) * 100) + '%';
}
function setTheme(t) { LS.set('lumen.theme', t); document.body.dataset.theme = t; applyEpubTheme(); drawEpubMarks(); syncAa(); }
;(window.__s = window.__s || []).push('s1');
