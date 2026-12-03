'use strict';
/* ════════════════ scholarly layer: note types, sources, Chicago ════════════════ */
const NT = {
  quote: { label: 'Quote', g: '引', note: 'Comment (optional)', ph: 'Why it matters, how you might use it…' },
  para: { label: 'Paraphrase', g: '述', note: 'Your paraphrase, in your own words', ph: 'Restate the idea without copying its phrasing…' },
  idea: { label: 'Idea', g: '思', note: 'Your idea', ph: 'Your own claim, sparked by this passage…' },
  question: { label: 'Question', g: '問', note: 'Your question or gap', ph: 'What is unclear, missing or worth investigating?' },
  counter: { label: 'Counter', g: '駁', note: 'How it challenges the argument', ph: 'What this contradicts, and why it matters…' },
  summary: { label: 'Summary', g: '要', note: 'Summary in your words', ph: 'The gist of this passage or chapter…' }
};
const NT_ORDER = Object.keys(NT);
const STATUS = { toread: 'To read', skim: 'Skimmed', read: 'Read', deep: 'Deep read', aside: 'Set aside' };
const ntOf = a => NT[a.nt] ? a.nt : (a.type === 'note' ? 'idea' : 'quote');
const srcOf = path => (R.book?.path === path ? R.doc?.source : LS.get('lumen.doc.' + path, null)?.source) || null;

/* page numbers */
function printedPage(n) {
  const s = R.doc?.source || {}, off = s.pageOffset;
  if (off !== null && off !== undefined && off !== '' && !isNaN(off)) { const v = n + Number(off); if (v > 0) return String(v); }
  const L = R.pdf?.labels?.[n - 1];
  return (L && String(L).trim()) || String(n);
}
const pdfPageOf = a => a.loc?.page || a.loc?.rects?.[0]?.p || 0;
const citePage = a => a.pgOverride || a.pg || (a.kind === 'pdf' && pdfPageOf(a) ? String(pdfPageOf(a)) : '');
function annLabel(a) {
  if (a.kind === 'pdf') { const pg = citePage(a); return [pg ? `p. ${pg}` : '', a.area ? 'area' : ''].filter(Boolean).join(' · '); }
  return [a.label, a.pgOverride ? `p. ${a.pgOverride}` : ''].filter(Boolean).join(' · ');
}
function refreshPages() {
  if (R.kind !== 'pdf' || !R.doc) return;
  let changed = false;
  for (const a of R.doc.annotations) if (a.kind === 'pdf' && !a.deleted && pdfPageOf(a)) { const pg = printedPage(pdfPageOf(a)); if (a.pg !== pg) { a.pg = pg; changed = true; } }
  if (changed) saveDoc(R.book.path, R.doc);
}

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

/* copy a highlight and/or its note as plain text, with the page, ready to paste anywhere */
function annCopyText(a, what, live) {
  const text = (live?.text ?? a.text ?? '').trim(), note = (live?.note ?? a.note ?? '').trim();
  const pg = (live?.pg ?? a.pgOverride) || citePage(a); const src = R.doc?.source; const t = src?.title || R.book?.title || '';
  const ref = (htmlToText(chicagoShort(src, pg, R.book?.title) || '') || [t, pg && 'p. ' + pg].filter(Boolean).join(', ')).replace(/^anonymous,\s*/i, '');
  if (what === 'text') return text;
  if (what === 'note') return note;
  return [text && `“${text}”`, note && `— ${note}`, ref && `(${ref.replace(/\.$/, '')})`].filter(Boolean).join('\n');
}
async function copyPlain(txt, label) {
  if (!txt) return toast('Nothing to copy yet');
  try { await navigator.clipboard.writeText(txt); return toast(label + ' ✦'); } catch {}
  const ta = Object.assign(document.createElement('textarea'), { value: txt }); ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove();
  toast(ok ? label + ' ✦' : 'Copy blocked here — press and hold the text to select and copy it', 4000);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cpa],[data-cp]'); if (!b) return; e.preventDefault(); e.stopPropagation();
  const what = b.dataset.cpa || b.dataset.cp;
  const a = b.dataset.cp ? ED : liveAnns().find(x => String(x.id) === b.dataset.id); if (!a) return;
  const live = b.dataset.cp ? { text: $('#edText').value, note: $('#edNote').value, pg: $('#edPage').value.trim() || null } : null;
  copyPlain(annCopyText(a, what, live), what === 'both' ? 'Highlight and note copied' : what === 'text' ? 'Highlight copied' : 'Note copied');
}, true);

/* paraphrase safety: share of 4-word phrases copied from the passage */
function overlap(note, text) {
  const w = x => String(x || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  const a = w(note), b = w(text); if (a.length < 8 || b.length < 4) return 0;
  const sh = arr => { const S = new Set(); for (let i = 0; i + 4 <= arr.length; i++) S.add(arr.slice(i, i + 4).join(' ')); return S; };
  const A = sh(a), B = sh(b); let m = 0; A.forEach(x => { if (B.has(x)) m++; });
  return A.size ? m / A.size : 0;
}

/* source cards */
function autoSource(m) {
  if (!R.doc || R.doc.source?.title) return;
  let title = String(m.title || '').trim();
  if (/^(untitled|microsoft word|document\d*$|unknown)/i.test(title) || title.length < 2) title = '';
  const authStr = String(m.author || '').trim();
  const authors = authStr && !/^(unknown|admin|user)$/i.test(authStr) ? authStr.split(/\s*(?:;|&|\band\b)\s*/).map(splitName).filter(Boolean) : [];
  const isbn = (String(m.id || '').replace(/[-\s]/g, '').match(/97[89]\d{10}|\b\d{9}[\dX]\b/) || [''])[0];
  const year = (String(m.date || '').match(/\d{4}/) || [''])[0];
  if (!title && !authors.length) return;
  const [main, ...rest] = title.split(/:\s+/);
  R.doc.source = Object.assign({ type: 'book', authors, editors: [], title: main || '', subtitle: rest.join(': '), publisher: String(m.publisher || '').trim(), year, isbn, auto: true, updated: 0 }, R.doc.source || {});
  saveDoc(R.book.path, R.doc);
  if (R.doc.source.title) $('#rTitle').textContent = R.doc.source.title;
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
let SRC_TYPE = 'book';
function setSrcType(t) {
  SRC_TYPE = t; $$('#sType button').forEach(b => b.classList.toggle('on', b.dataset.v === t));
  $$('#srcModal [data-t]').forEach(el => el.hidden = !el.dataset.t.split(' ').includes(t));
  $('#sContLbl').textContent = { article: 'Journal', chapter: 'Book title', web: 'Website name' }[t] || 'Container';
  $('#sPubLbl').textContent = t === 'thesis' ? 'University' : 'Publisher';
  previewSource();
}
function fillSourceForm(s) {
  const set = (id, v) => { if (v !== undefined && v !== null) $(id).value = v; };
  if (s.type) setSrcType(s.type);
  if (s.authors) $('#sAuthors').value = namesText(s.authors);
  if (s.editors) $('#sEditors').value = namesText(s.editors);
  set('#sTitle', s.title); set('#sSub', s.subtitle); set('#sShort', s.shortTitle); set('#sCont', s.container); set('#sPub', s.publisher); set('#sYear', s.year); set('#sEd', s.edition);
  set('#sVol', s.volume); set('#sIss', s.issue); set('#sPages', s.pages); set('#sDeg', s.degree); set('#sDoi', s.doi); set('#sIsbn', s.isbn); set('#sUrl', s.url);
  previewSource();
}
function readSourceForm() {
  const g = id => $(id).value.trim();
  const s = { type: SRC_TYPE, authors: parseNames($('#sAuthors').value), editors: parseNames($('#sEditors').value), title: g('#sTitle'), subtitle: g('#sSub'), shortTitle: g('#sShort'), container: g('#sCont'), publisher: g('#sPub'), year: g('#sYear'),
    edition: g('#sEd'), volume: g('#sVol'), issue: g('#sIss'), pages: g('#sPages'), degree: g('#sDeg'), doi: g('#sDoi'), isbn: g('#sIsbn'), url: g('#sUrl') };
  const a = parseInt(g('#sPdfPg'), 10), b = parseInt(g('#sPrintPg'), 10);
  s.pageOffset = !isNaN(a) && !isNaN(b) ? b - a : null;
  return s;
}
function previewSource() { $('#sPrev').innerHTML = chicagoBib(readSourceForm(), R.book?.title); }
function openSourceEditor() {
  if (!R.doc) return;
  const s = R.doc.source || {};
  ['#sAuthors', '#sEditors', '#sTitle', '#sSub', '#sShort', '#sCont', '#sPub', '#sYear', '#sEd', '#sVol', '#sIss', '#sPages', '#sDeg', '#sDoi', '#sIsbn', '#sUrl', '#sLook', '#sPdfPg', '#sPrintPg'].forEach(id => $(id).value = '');
  setSrcType(s.type || 'book'); fillSourceForm(s);
  if (!s.title && R.book) $('#sTitle').value = R.book.title;
  $('#sPageBox').hidden = R.kind !== 'pdf';
  if (R.kind === 'pdf') {
    const cur = R.doc.progress?.page || 1;
    $('#sPdfPg').value = cur;
    if (s.pageOffset !== null && s.pageOffset !== undefined && s.pageOffset !== '') $('#sPrintPg').value = cur + Number(s.pageOffset);
    const L = R.pdf?.labels;
    $('#sPgHint').textContent = L ? `This PDF has its own page numbers (PDF page ${cur} is labelled “${L[cur - 1] ?? cur}”). Leave the printed page blank to use them.` : 'Look at the page number printed on the current page and type it here. Leave blank to use PDF page numbers.';
  }
  previewSource(); openModal('#srcModal');
}
function saveSource() {
  const f = readSourceForm(), old = R.doc.source || {};
  R.doc.source = Object.assign({}, old, f, { status: old.status, auto: false, updated: Date.now() });
  refreshPages(); closeModal('#srcModal'); touchDoc(); updateFoot();
  $('#rTitle').textContent = R.doc.source.title || R.book.title;
  toast('Source saved ✦');
}
function setStatus(st) {
  if (!R.doc) return;
  R.doc.source = Object.assign({}, R.doc.source || {}, { status: st, updated: Date.now() });
  touchDoc(); toast(`Marked as ${STATUS[st]}`);
}
function sourcePanelHTML() {
  const s = R.doc?.source || {}, st = s.status || 'toread';
  const has = !!(s.title || (s.authors || []).length);
  const pg = R.kind === 'pdf' ? (s.pageOffset !== null && s.pageOffset !== undefined && s.pageOffset !== '' ? `Printed page = PDF page ${Number(s.pageOffset) >= 0 ? '+' : '−'} ${Math.abs(s.pageOffset)}.` : R.pdf?.labels ? 'Using the page numbers stored in this PDF.' : 'Using PDF page numbers. If the printed numbers differ, set them in the source card.') : 'EPUBs have no fixed pages. Add a print page to a note when you need one.';
  return `<div class="srcview">
    <div class="k">Bibliography · Chicago</div>
    <div class="cite ${has ? '' : 'empty'}">${has ? chicagoBib(s, R.book?.title) : 'No source details yet. Add author, title, publisher and year so your notes cite correctly.'}</div>
    <div class="row left"><button class="btn sm" data-srcedit>${has ? 'Edit source' : 'Add source'}</button>${has ? '<button class="btn ghost sm" data-copybib>Copy entry</button>' : ''}</div>
    <div class="k">Reading status</div>
    <div class="seg wrap">${Object.entries(STATUS).map(([k, v]) => `<button data-status="${k}" class="${st === k ? 'on' : ''}">${v}</button>`).join('')}</div>
    <div class="k">Page numbers</div><div class="hint">${pg}</div></div>`;
}

/* ════════════════ notebook ════════════════ */
let NB = [], NBS = new Map();
async function openNotebook() {
  showView('notebook'); $('#nbList').innerHTML = '<div class="empty"><b>閱</b>Gathering notes…</div>';
  const docs = new Map(); NBS = new Map();
  for (const k of Object.keys(localStorage)) if (k.startsWith('lumen.doc.')) { const d = LS.get(k, null); if (d?.annotations?.length) docs.set(k.slice(10), d.annotations); if (d?.source) NBS.set(k.slice(10), d.source); }
  if (GH.ready()) {
    await pool([...NOTEFILES.keys()], 6, async f => {
      try { const r = await GH.getText(f); if (!r) return; const d = JSON.parse(r.text); if (d.book) { docs.set(d.book, mergeAnn(docs.get(d.book) || [], d.annotations || [])); if (d.source && (!NBS.get(d.book) || (d.source.updated || 0) > (NBS.get(d.book).updated || 0))) NBS.set(d.book, d.source); } } catch {}
    });
  }
  NB = [...docs].map(([path, anns]) => ({ path, book: findBook(path) || mkBook(path.replace(/^local:/, '')), anns: anns.filter(a => !a.deleted && a.type !== 'bookmark') })).filter(g => g.anns.length)
    .sort((a, b) => a.book.title.localeCompare(b.book.title));
  renderNotebook();
}
function renderNotebook() {
  const q = $('#nbSearch').value.trim().toLowerCase(), tag = UI.nbTag;
  const counts = {}; NB.forEach(g => g.anns.forEach(a => (a.tags || []).forEach(t => counts[t] = (counts[t] || 0) + 1)));
  const tags = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  $('#nbTags').innerHTML = tags.map(t => `<button class="chip ${tag === t ? 'on' : ''}" data-nbtag="${esc(t)}">#${esc(t)}<span class="n">${counts[t]}</span></button>`).join('');
  let html = '';
  for (const g of NB) {
    const anns = sortAnns(g.anns.filter(a => (!tag || (a.tags || []).includes(tag)) && (!q || [a.text, a.note, a.why, NT[ntOf(a)].label, ...(a.tags || []).map(t => '#' + t), g.book.title, NBS.get(g.path)?.title, ...((NBS.get(g.path)?.authors) || []).map(CH.full)].join(' ').toLowerCase().includes(q))));
    if (anns.length) html += `<section class="nbg"><h3>${esc(g.book.title)} <span>${anns.length}</span></h3>${anns.map(a => annHTML(a, g.path)).join('')}</section>`;
  }
  $('#nbList').innerHTML = html || '<div class="empty"><b>註</b>No notes yet. Open a book and select some text.</div>';
}

/* ════════════════ modals ════════════════ */
function openModal(sel) { $(sel).hidden = false; }
function closeModal(sel) {
  $(sel).hidden = true;
  if (sel === '#editor' && ED?._fresh) { delete ED._fresh; if (!ED.note && !ED.deleted) { R.doc.annotations = R.doc.annotations.filter(a => a !== ED); renderPanel(); } }
  else if (sel === '#editor' && ED) delete ED._fresh;
}
function openSettings() {
  $('#sRepo').value = CFG.owner && CFG.repo ? `${CFG.owner}/${CFG.repo}` : '';
  $('#sBranch').value = CFG.branch; $('#sBooks').value = CFG.booksDir; $('#sNotes').value = CFG.notesDir; $('#sToken').value = CFG.token;
  $('#sMotion').value = BG.motion; $('#testOut').textContent = ''; openModal('#settings');
}
function readSettings() {
  const v = $('#sRepo').value.trim().replace(/\.git$/, '');
  const m = v.match(/(?:github\.com[/:])?([\w.-]+)\/([\w.-]+)\/?$/);
  return { owner: m ? m[1] : '', repo: m ? m[2] : '', branch: $('#sBranch').value.trim() || 'main', booksDir: clean($('#sBooks').value) || 'books', notesDir: clean($('#sNotes').value) || 'annotations', token: $('#sToken').value.trim() };
}
async function testSettings() {
  const prev = CFG; CFG = Object.assign({}, CFG, readSettings());
  const out = $('#testOut'); out.textContent = 'Consulting GitHub…';
  try {
    if (!GH.ready()) throw new Error('Enter the repository as username/repo.');
    const d = await GH.json('');
    const w = d.permissions ? (d.permissions.push ? 'write access ✓' : 'read-only') : 'read-only (no token)';
    out.textContent = `✦ Connected to ${d.full_name} (${d.private ? 'private' : 'public'}) · ${w}`;
  } catch (e) { out.textContent = '✕ ' + e.message; }
  CFG = prev;
}

/* ════════════════ upload ════════════════ */
async function doUpload() {
  const files = [...$('#upFiles').files];
  if (!files.length) return toast('Choose a PDF or EPUB first');
  if (!GH.ready() || !CFG.token) return toast('Add your repository and token in Settings to upload', 4000);
  const folder = clean($('#upFolder').value).replace(/\.\.+/g, '');
  const log = $('#upLog'); log.innerHTML = ''; $('#upGo').disabled = true;
  for (const f of files) {
    const ext = f.name.split('.').pop().toLowerCase(), name = safeName(f.name);
    const line = document.createElement('div'); line.textContent = `${name} — `; log.appendChild(line);
    if (!['pdf', 'epub'].includes(ext)) { line.innerHTML += '<span class="bad">skipped (not PDF/EPUB)</span>'; continue; }
    if (f.size > 95 * 1048576) { line.innerHTML += '<span class="bad">too large (GitHub limit is 100 MB)</span>'; continue; }
    const path = [clean(CFG.booksDir), folder, name].filter(Boolean).join('/');
    line.innerHTML += '<span>sealing…</span>';
    try {
      const b64 = bytesToB64(new Uint8Array(await f.arrayBuffer()));
      await GH.put(path, b64, `add ${name}`, BOOKS.find(b => b.path === path)?.sha);
      line.lastChild.outerHTML = '<span class="ok">on the shelf ✓</span>';
      if (folder) { LIBM.assign[path] = folder; if (!LIBM.shelves.includes(folder)) LIBM.shelves.push(folder); }
    } catch (e) { line.lastChild.outerHTML = `<span class="bad">${esc(e.message)}</span>`; }
  }
  $('#upGo').disabled = false; $('#upFiles').value = '';
  saveLibm(); await loadLibrary();
}
async function openLocalFiles(files) {
  let first = null;
  for (const f of files) {
    const b = mkBook('local:' + f.name, f.size); if (!['pdf', 'epub'].includes(b.ext)) continue;
    b.local = true; b.data = await f.arrayBuffer(); b.rel = f.name;
    LOCAL = LOCAL.filter(x => x.path !== b.path); LOCAL.unshift(b); first = first || b;
  }
  closeModal('#upload'); renderLibrary();
  if (first) openBook(first); else toast('Choose a PDF or EPUB file');
}

/* ════════════════ radiant background ════════════════ */
const BG = {
  motion: LS.get('lumen.motion', matchMedia('(prefers-reduced-motion: reduce)').matches ? 'calm' : 'full'),
  paused: false, raf: 0, parts: [], W: 0, H: 0,
  init() {
    this.build(); this.sky();
    let lw = innerWidth, lh = innerHeight;
    addEventListener('resize', debounce(() => {
      if (Math.abs(innerWidth - lw) > 2 || Math.abs(innerHeight - lh) > 140) { lw = innerWidth; lh = innerHeight; this.build(); this.sky(); }
    }, 300));
    document.addEventListener('visibilitychange', () => this.apply());
    this.apply();
  },
  build() {
    $('#halo').innerHTML = ''; document.body.classList.remove('calm'); return;
    const svg = $('#halo'), W = innerWidth, H = innerHeight, cx = W / 2, cy = H * 0.22, M = Math.max(W, H), small = W < 700;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    let s = `<defs><radialGradient id="gcore"><stop offset="0" stop-color="#fffef8"/><stop offset=".22" stop-color="#fff4cc" stop-opacity=".95"/><stop offset=".55" stop-color="#ffd76e" stop-opacity=".3"/><stop offset="1" stop-color="#ffc040" stop-opacity="0"/></radialGradient></defs>`;
    s += `<circle cx="${cx}" cy="${cy}" r="${M * .3}" fill="url(#gcore)"/>`;
    // concentric rings of script
    [.055, .095, .145, .205, .275, .355, .45, .56, .69, .84].forEach((f, i) => {
      const r = f * M, fs = Math.max(8, Math.min(small ? 20 : 26, r * .09)), dark = i % 3 === 1 || i === 6, id = 'rg' + i;
      const n = Math.max(6, Math.floor(2 * Math.PI * r / (fs * 1.1)));
      s += `<g class="ring" style="transform-origin:${cx}px ${cy}px;--d:${110 + i * 45}s;--dir:${i % 2 ? 'reverse' : 'normal'}">`;
      if (dark) s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(40,22,3,.5)" stroke-width="${fs * 1.65}"/>`;
      s += `<circle cx="${cx}" cy="${cy}" r="${r + fs * .82}" fill="none" stroke="rgba(255,240,195,.75)" stroke-width=".9"/>`;
      s += `<circle cx="${cx}" cy="${cy}" r="${r - fs * .82}" fill="none" stroke="rgba(255,240,195,.45)" stroke-width=".6"/>`;
      s += `<path id="${id}" d="M${cx - r},${cy}a${r},${r} 0 1,1 ${2 * r},0a${r},${r} 0 1,1 ${-2 * r},0" fill="none"/>`;
      s += `<text font-family="Zhi Mang Xing, KaiTi, serif" font-size="${fs.toFixed(1)}" dy="${(fs * .35).toFixed(1)}" fill="${dark ? '#ffd877' : 'rgba(118,66,8,.5)'}" ${dark ? `stroke="rgba(255,205,100,.35)" stroke-width="${(fs * .08).toFixed(2)}"` : ''}><textPath href="#${id}">${randGlyphs(n)}</textPath></text></g>`;
    });
    // luminous strands, like hair of light
    const ns = small ? 18 : 30;
    for (let k = 0; k < ns; k++) {
      const side = k % 2 ? 1 : -1, ex = cx + side * W * (.15 + Math.random() * .55), ey = cy + H * (.04 + Math.random() * .5);
      const d = `M${cx + side * 5},${cy + 8} C${cx + side * W * (.08 + Math.random() * .12)},${cy - H * .05 * Math.random()} ${ex - side * W * .12},${ey - H * .16} ${ex},${ey}`;
      s += `<path class="strand" d="${d}" fill="none" stroke="rgba(255,252,236,${(.35 + Math.random() * .4).toFixed(2)})" stroke-width="${(.5 + Math.random() * 1.4).toFixed(2)}" stroke-linecap="round"/>`;
    }
    // ribbons of scripture flowing down like robes
    const ribs = [], nr = small ? 7 : 11;
    for (let k = 0; k < nr; k++) {
      const t = (k / (nr - 1)) * 2 - 1, jit = () => (Math.random() - .5);
      ribs.push({ d: `M${cx + t * W * .03},${cy + M * .05} C${cx + t * W * .07},${cy + H * .28} ${cx + t * W * .55 + jit() * W * .12},${H * .6 + Math.random() * H * .1} ${cx + t * W * .78 + jit() * W * .1},${H + 60}`, w: (small ? 20 : 28) * (.75 + Math.random() * .55) });
    }
    ribs.push({ d: `M-80,${H * .7} C${W * .3},${H * .57} ${W * .62},${H * .9} ${W + 80},${H * .75}`, w: small ? 26 : 34 });
    ribs.push({ d: `M-80,${H * .93} C${W * .35},${H * .8} ${W * .7},${H * 1.02} ${W + 80},${H * .86}`, w: small ? 22 : 30 });
    ribs.forEach((r, i) => {
      s += `<path id="rb${i}" d="${r.d}" fill="none"/>`;
      s += `<use href="#rb${i}" stroke="rgba(255,228,150,.92)" stroke-width="${(r.w + 5).toFixed(1)}"/>`;
      s += `<use href="#rb${i}" stroke="#1d1204" stroke-opacity=".84" stroke-width="${r.w.toFixed(1)}"/>`;
      s += `<use href="#rb${i}" stroke="rgba(255,236,180,.5)" stroke-width=".7" transform="translate(0,0)"/>`;
      s += `<text font-family="Zhi Mang Xing, KaiTi, serif" font-size="${(r.w * .64).toFixed(1)}" dy="${(r.w * .22).toFixed(1)}" fill="#ffd36a" stroke="rgba(255,200,90,.3)" stroke-width="${(r.w * .05).toFixed(2)}"><textPath class="flow" href="#rb${i}" data-w="${r.w}"></textPath></text>`;
    });
    svg.innerHTML = s;
    // fill ribbons with glyphs and let them flow
    $$('.flow', svg).forEach((tp, i) => {
      const path = $('#rb' + i, svg), len = path.getTotalLength(), fs = +tp.dataset.w * .64;
      const half = randGlyphs(Math.ceil(len / (fs * 1.02)) + 2);
      tp.textContent = half + half;
      tp.setAttribute('startOffset', -len);
      if (this.motion === 'full') {
        const an = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
        an.setAttribute('attributeName', 'startOffset'); an.setAttribute('from', -len); an.setAttribute('to', 0);
        an.setAttribute('dur', (len / (8 + Math.random() * 8)).toFixed(1) + 's'); an.setAttribute('repeatCount', 'indefinite');
        tp.appendChild(an);
      }
    });
    if (this.motion === 'full') $$('.strand', svg).forEach(p => {
      const L = p.getTotalLength(); p.style.strokeDasharray = `${L * .25} ${L * .9}`;
      p.animate([{ strokeDashoffset: L * 1.15 }, { strokeDashoffset: 0 }], { duration: 5000 + Math.random() * 7000, iterations: Infinity, delay: -Math.random() * 8000 });
    });
    document.body.classList.toggle('calm', this.motion === 'calm');
  },
  sky() {
    const c = $('#sky'), dpr = Math.min(devicePixelRatio || 1, 2);
    this.W = innerWidth; this.H = innerHeight; c.width = this.W * dpr; c.height = this.H * dpr;
    this.ctx = c.getContext('2d'); this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = this.W < 700 ? 22 : 40;
    this.parts = Array.from({ length: n }, () => this.spawn(true));
    this.draw(true);
  },
  spawn(any) {
    return { x: Math.random() * this.W * .7, y: any ? Math.random() * this.H * .7 : this.H * .7, r: Math.random() * 1.1 + .3, vy: -(Math.random() * .08 + .02), vx: (Math.random() - .3) * .08, ph: Math.random() * 6.28, sp: Math.random() * .02 + .006, flare: false };
  },
  draw(once) {
    const ctx = this.ctx; if (!ctx) return;
    ctx.clearRect(0, 0, this.W, this.H); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      if (!once) { p.x += p.vx; p.y += p.vy; p.ph += p.sp; if (p.y < -10) this.parts[i] = this.spawn(false); }
      const a = (Math.sin(p.ph) + 1) / 2;
      ctx.fillStyle = `rgba(255,${210 + (a * 25 | 0)},${150 + (a * 40 | 0)},${(.05 + a * .28).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.6 + a * .6), 0, 6.283); ctx.fill();
      if (p.flare && a > .6) {
        const l = p.r * 7 * a; ctx.strokeStyle = `rgba(255,248,220,${(a - .6) * 2})`; ctx.lineWidth = .6;
        ctx.beginPath(); ctx.moveTo(p.x - l, p.y); ctx.lineTo(p.x + l, p.y); ctx.moveTo(p.x, p.y - l); ctx.lineTo(p.x, p.y + l); ctx.stroke();
      }
    }
  },
  loop() { if (!this.running) return; this.draw(false); this.raf = requestAnimationFrame(() => this.loop()); },
  apply() {
    const still = this.motion === 'off' || this.paused || document.hidden;
    document.body.classList.toggle('still', still);
    const svg = $('#halo');
    try { still ? svg.pauseAnimations() : svg.unpauseAnimations(); } catch {}
    try { $('#bg').getAnimations({ subtree: true }).forEach(a => still ? a.pause() : a.play()); } catch {}
    const run = !still && this.motion !== 'off';
    if (run && !this.running) { this.running = true; this.loop(); }
    if (!run) { this.running = false; cancelAnimationFrame(this.raf); }
  },
  pause(v) { this.paused = v; this.apply(); },
  setMotion(m) { this.motion = m; LS.set('lumen.motion', m); this.build(); this.apply(); }
};

/* ════════════════ wiring ════════════════ */
function bind() {
  $$('[data-i]').forEach(el => el.insertAdjacentHTML('afterbegin', svgIcon(el.dataset.i)));
  $$('.glyphbar').forEach(b => b.dataset.glyphs = randGlyphs(60));
  buildSelBar();
  document.body.dataset.theme = LS.get('lumen.theme', 'ivory');

  // library
  $('#q').addEventListener('input', debounce(e => { UI.q = e.target.value; renderLibrary(); }, 150));
  $('#types').addEventListener('click', e => { const b = e.target.closest('[data-type]'); if (!b) return; UI.type = b.dataset.type; $$('#types .chip').forEach(c => c.classList.toggle('on', c === b)); renderLibrary(); });
  $('#folders').addEventListener('click', e => { const b = e.target.closest('[data-folder]'); if (!b) return; UI.folder = b.dataset.folder; renderLibrary(); });
  $('#colls').addEventListener('click', e => { const b = e.target.closest('[data-coll]'); if (!b) return; UI.coll = b.dataset.coll; renderLibrary(); });
  $('#arrange').onchange = e => { UI.arrange = e.target.value; LS.set('lumen.arrange', UI.arrange); renderLibrary(); };
  $('#btnSelect').onclick = () => { UI.select = !UI.select; SEL.clear(); renderLibrary(); };
  $('#btnShelves').onclick = openShelfManager;
  $('#bulk').onclick = e => { const b = e.target.closest('[data-bulk]'); if (b) bulkAction(b.dataset.bulk); };
  $('#libModal').addEventListener('click', e => { if (e.target.id === 'libModal' || e.target.closest('[data-close]')) closeLib(); });
  $('#shelf').addEventListener('click', e => {
    const c = e.target.closest('.book');
    if (c) {
      const b = findBook(c.dataset.path);
      if (UI.select) { SEL.has(b.path) ? SEL.delete(b.path) : SEL.add(b.path); c.classList.toggle('sel'); const t = c.querySelector('.tick'); if (t) t.textContent = SEL.has(b.path) ? '✓' : ''; return renderBulk(); }
      if (e.target.closest('[data-bmenu]')) return openBookSheet(b);
      return openBook(b);
    }
    const a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'settings') openSettings(); else { $('#upFiles').value = ''; openModal('#upload'); }
  });
  $('#btnSync').onclick = () => { loadLibrary(); toast('Refreshing the archive…', 1400); };
  $('#btnSettings').onclick = openSettings;
  $('#btnNotebook').onclick = openNotebook;
  $('#btnAdd').onclick = () => { $('#upLog').innerHTML = ''; openModal('#upload'); };

  // modals
  $$('.modal').forEach(m => m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal('#' + m.id); }));
  $('#sSave').onclick = () => { CFG = Object.assign({}, CFG, readSettings()); LS.set('lumen.cfg', CFG); const mo = $('#sMotion').value; if (mo !== BG.motion) BG.setMotion(mo); closeModal('#settings'); loadLibrary(); };
  $('#sTest').onclick = testSettings;
  $('#sClear').onclick = async () => { try { await caches.delete('lumen-books-v1'); } catch {} Object.keys(localStorage).filter(k => k.startsWith('lumen.loc.')).forEach(k => LS.del(k)); toast('Offline copies cleared'); };
  $('#upGo').onclick = doUpload;
  $('#upLocal').onclick = () => { const f = [...$('#upFiles').files]; if (f.length) openLocalFiles(f); else { toast('Choose a file first'); } };

  // reader chrome
  $('#rBack').onclick = closeReader;
  $('#rMark').onclick = toggleBookmark;
  $('#rDraw').onclick = () => setDrawing(!R.drawing);
  bindDrawing();
  $('#rPanel').onclick = () => togglePanel(!$('#panel').classList.contains('open'));
  $('#scrim').onclick = () => togglePanel(false);
  $('#rAa').onclick = e => { e.stopPropagation(); const p = $('#aaPop'); p.hidden = !p.hidden; $('#rAa').classList.toggle('on', !p.hidden); syncAa(); };
  document.addEventListener('click', e => { if (!$('#aaPop').hidden && !e.target.closest('#aaPop, #rAa')) { $('#aaPop').hidden = true; $('#rAa').classList.remove('on'); } });
  $('#themeSeg').onclick = e => { const b = e.target.closest('button'); if (b) setTheme(b.dataset.v); };
  $('#flowSeg').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== LS.get('lumen.flow', 'paginated')) setFlow(b.dataset.v); };
  $('#styleSeg').onclick = e => { const b = e.target.closest('button'); if (b) { LS.set('lumen.style', b.dataset.v); syncAa(); } };
  $('#fsDown').onclick = () => { LS.set('lumen.fs', Math.max(70, LS.get('lumen.fs', 110) - 10)); applyEpubTheme(); syncAa(); };
  $('#fsUp').onclick = () => { LS.set('lumen.fs', Math.min(220, LS.get('lumen.fs', 110) + 10)); applyEpubTheme(); syncAa(); };
  $('#zDown').onclick = () => setPdfZoom((R.pdf?.zoom || 1) - .1);
  $('#zUp').onclick = () => setPdfZoom((R.pdf?.zoom || 1) + .1);
  $('#fPrev').onclick = $('#ePrev').onclick = () => go(-1);
  $('#fNext').onclick = $('#eNext').onclick = () => go(1);
  document.addEventListener('keyup', onKey);
  addEventListener('resize', debounce(() => { if (R.pdf && Math.abs($('#pdfView').clientWidth - (R.pdf.lastW || 0)) > 30) { R.pdf.lastW = $('#pdfView').clientWidth; const { page = 1, y = 0 } = R.doc.progress; layoutPdf(); pdfGoto(page, y); } }, 300));

  // PDF text selection
  document.addEventListener('selectionchange', debounce(() => {
    if (R.kind !== 'pdf' || !R.pdf) return;
    if (R.drawing || R.selbarBusy) return;
    const p = pdfSelection();
    if (p) { R.pending = p; showSelBar(); } else if (R.pending?.kind === 'pdf' && !R.pending.area) hideSelBar();
  }, 260));

  // selection toolbar
  $('#selbar').addEventListener('mousedown', e => e.preventDefault()); // keep the selection alive on desktop
  $('#selbar').addEventListener('pointerdown', () => { R.selbarBusy = true; clearTimeout(R.sbT); R.sbT = setTimeout(() => R.selbarBusy = false, 900); });
  $('#selbar').addEventListener('click', e => {
    const d = e.target.closest('[data-color]'); if (d) return createFromSelection(d.dataset.color, false);
    const b = e.target.closest('[data-sel]'); if (!b) return;
    if (b.dataset.sel === 'note') createFromSelection(COLORS[0], true);
    if (b.dataset.sel === 'type') { const cur = LS.get('lumen.nt', 'quote'); LS.set('lumen.nt', NT_ORDER[(NT_ORDER.indexOf(cur) + 1) % NT_ORDER.length]); buildSelBar(); return; }
    if (b.dataset.sel === 'copy') { navigator.clipboard?.writeText(R.pending?.text || '').then(() => toast('Copied')); }
    if (b.dataset.sel === 'close') { clearSelection(); hideSelBar(); if (R.drawing) setDrawing(false); }
  });

  // panel
  $('.tabs').onclick = e => { const t = e.target.closest('.tab'); if (t) { UI.ptab = t.dataset.tab; renderPanel(); } };
  $('#pq').addEventListener('input', debounce(renderPanel, 150));
  $('#pcolors').onclick = e => { const d = e.target.closest('[data-pc]'); if (d) { UI.pcolor = UI.pcolor === d.dataset.pc ? null : d.dataset.pc; renderPanel(); } };
  $('#plist').addEventListener('click', e => {
    if (e.target.closest('[data-srcedit]')) return openSourceEditor();
    if (e.target.closest('[data-copybib]')) return copyRich(chicagoBib(R.doc.source, R.book?.title), 'Bibliography entry copied');
    const stb = e.target.closest('[data-status]'); if (stb) return setStatus(stb.dataset.status);
    const ed = e.target.closest('[data-edit]'); if (ed) return openEditor(findAnn(ed.dataset.edit));
    const toc = e.target.closest('[data-toc]'); if (toc) { e.preventDefault(); R.epub.rendition.display(R.epub.toc[+toc.dataset.toc].href); return togglePanel(false); }
    const pg = e.target.closest('[data-page]'); if (pg) { e.preventDefault(); if (pg.dataset.page) pdfGoto(+pg.dataset.page); return togglePanel(false); }
    const a = e.target.closest('.ann'); if (a) { jumpTo(findAnn(a.dataset.id)); if (innerWidth < 900) togglePanel(false); }
  });
  $('#pAddNote').onclick = addPageNote;
  $('#pExport').onclick = () => { if (R.book) download(safeName(R.book.title) + ' — notes.md', buildMd(R.book.title, liveAnns(), R.doc.source)); };

  // editor
  $('#edColors').onclick = e => { const d = e.target.closest('.dot'); if (d) $$('#edColors .dot').forEach(x => x.classList.toggle('on', x === d)); };
  $('#edStyle').onclick = e => { const b = e.target.closest('button'); if (b) $$('#edStyle button').forEach(x => x.classList.toggle('on', x === b)); };
  $('#edSave').onclick = saveEditor;
  $('#edType').onclick = e => { const b = e.target.closest('button'); if (b) { $$('#edType button').forEach(x => x.classList.toggle('on', x === b)); syncEditorType(); } };
  $('#edNote').addEventListener('input', debounce(checkOverlap, 250));
  $('#edPage').addEventListener('input', debounce(updateEditorCite, 200));
  $('#editor').addEventListener('click', e => {
    const c = e.target.closest('[data-cc]'); if (!c || !ED) return;
    const pg = $('#edPage').value.trim() || citePage(ED), s = R.doc?.source;
    const html = c.dataset.cc === 'full' ? chicagoNote(s, pg, R.book?.title) : c.dataset.cc === 'short' ? chicagoShort(s, pg, R.book?.title) : chicagoBib(s, R.book?.title);
    copyRich(html, c.dataset.cc === 'bib' ? 'Bibliography entry copied' : 'Footnote copied');
  });
  $('#sType').onclick = e => { const b = e.target.closest('button'); if (b) setSrcType(b.dataset.v); };
  $('#srcModal').addEventListener('input', debounce(previewSource, 200));
  $('#sSaveSrc').onclick = saveSource;
  $('#sLookGo').onclick = async () => {
    const b = $('#sLookGo'); b.disabled = true; b.textContent = '…';
    try { fillSourceForm(await lookupId($('#sLook').value)); toast('Details filled in. Check them, then save'); }
    catch (e) { toast(e.message, 4000); } finally { b.disabled = false; b.textContent = 'Look up'; }
  };
  $('#statuses').onclick = e => { const b = e.target.closest('[data-status]'); if (b) { UI.status = b.dataset.status; renderLibrary(); } };
  $('#ptypes').onclick = e => { const b = e.target.closest('[data-pt]'); if (b) { UI.ptype = UI.ptype === b.dataset.pt ? null : b.dataset.pt; renderPanel(); } };
  $('#edDelete').onclick = deleteEditor;

  // notebook
  $('#nbBack').onclick = () => { showView('library'); renderLibrary(); };
  $('#nbSearch').addEventListener('input', debounce(renderNotebook, 150));
  $('#nbTags').onclick = e => { const b = e.target.closest('[data-nbtag]'); if (b) { UI.nbTag = UI.nbTag === b.dataset.nbtag ? null : b.dataset.nbtag; renderNotebook(); } };
  $('#nbList').addEventListener('click', e => {
    const a = e.target.closest('.ann'); if (!a) return;
    const b = findBook(a.dataset.book); if (!b) return toast('That book is not in the archive anymore');
    openBook(b, { jump: a.dataset.id });
  });
  $('#nbExport').onclick = () => {
    if (!NB.length) return toast('No notes to export');
    const bib = NB.map(g => htmlToMd(chicagoBib(NBS.get(g.path), g.book.title))).sort((a, b) => a.localeCompare(b));
    download('Lumen Archive — all notes.md', NB.map(g => buildMd(g.book.title, g.anns, NBS.get(g.path))).join('\n---\n\n') + '\n---\n\n# Bibliography\n\n' + bib.join('\n\n') + '\n');
  };
  addEventListener('beforeunload', () => { if (R.book && R.doc) saveDoc(R.book.path, R.doc); });
}

/* ════════════════ installable app ════════════════ */
let installEvt = null;
const isApp = () => EMBED || /LumenApp/.test(navigator.userAgent) || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!isApp()) $('#btnInstall').hidden = false; });
addEventListener('appinstalled', () => { installEvt = null; $('#btnInstall').hidden = true; toast('Lumen is now on your home screen ✦', 3500); });
async function installApp() {
  if (installEvt) { installEvt.prompt(); const r = await installEvt.userChoice; if (r.outcome === 'accepted') $('#btnInstall').hidden = true; installEvt = null; }
  else toast('Open your browser menu and choose "Add to home screen"', 4500);
}
if (!EMBED && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) (fn => document.readyState === 'complete' ? fn() : addEventListener('load', fn))(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(e => console.warn('sw', e)));

window.lumenBack = () => {
  if (!$('#libModal').hidden) { closeLib(); return true; }
  if (UI.select && $('#readerView').hidden) { UI.select = false; SEL.clear(); renderLibrary(); return true; }
  const m = $$('.modal').find(x => !x.hidden); if (m) { closeModal('#' + m.id); return true; }
  if (!$('#aaPop').hidden) { $('#aaPop').hidden = true; $('#rAa').classList.remove('on'); return true; }
  if ($('#selbar').classList.contains('show')) { clearSelection(); hideSelBar(); return true; }
  if ($('#panel').classList.contains('open')) { togglePanel(false); return true; }
  if (!$('#readerView').hidden) { closeReader(); return true; }
  if (!$('#notebookView').hidden) { showView('library'); renderLibrary(); return true; }
  return false;
};
bind();
$('#btnInstall').onclick = installApp;
$('#sInstall').onclick = installApp; if (isApp()) $('#sInstall').hidden = true;
BG.init();
BOOKS = LS.get('lumen.books', []);
renderLibrary();
// Running inside Lumen Quill
addEventListener('message', e => {
  if (e.origin !== location.origin) return; const m = e.data || {};
  if (m.lumen === 'pause') BG.pause(true);
  if (m.lumen === 'resume') BG.pause(!!R.book);
  if (m.lumen === 'cfg') { CFG = Object.assign({}, CFG, m.cfg); LS.set('lumen.cfg', CFG); loadLibrary(); }
});
if (EMBED) { $('#btnInstall').hidden = true; $('#sInstall').hidden = true; }
// Deep links from Lumen Quill: #open=<book path>&jump=<note id>
function handleHash() {
  const h = new URLSearchParams(location.hash.slice(1)), p = h.get('open'); if (!p) return;
  const b = findBook(p); if (!b) { toast('That book is not in this library'); return; }
  history.replaceState(null, '', location.pathname + location.search);
  if (R.book) closeReader();
  openBook(b, { jump: h.get('jump') || undefined });
}
addEventListener('hashchange', handleHash);
if (GH.ready()) loadLibrary().then(handleHash); else setSync('local', 'Not connected');
;(window.__s = window.__s || []).push('s2');
