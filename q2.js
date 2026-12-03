'use strict';
/* ════════ rendering ════════ */
function render() {
  syncLocalLumen();
  if (MEDIA.id && UI.view !== 'media') stopMedia();
  const reading = UI.view === 'read', f = $('#reader');
  $('#view').hidden = reading; f.hidden = !reading;
  if (reading && !f.getAttribute('src')) f.src = READER_SRC;
  try { f.contentWindow?.postMessage({ lumen: reading ? 'resume' : 'pause' }, location.origin); } catch {}
  document.body.classList.toggle('still', reading || matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ta = $('#draft'); if (ta && ta.dataset.pid && getDraft(ta.dataset.pid, ta.dataset.sid).text !== ta.value) setDraft(ta.dataset.pid, ta.dataset.sid, ta.value);
  indexSources();
  $$('.rb').forEach(b => b.classList.toggle('on', b.dataset.go === UI.view));
  const n = inboxItems().length + capItems().length; $('#inboxN').hidden = !n; $('#inboxN').textContent = n > 99 ? '99+' : n;
  document.body.dataset.view = UI.view; $('#fab').hidden = reading; requestAnimationFrame(() => $('.rb.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  (Object.assign({ read: () => {}, media: viewMedia, sources: viewSources, inbox: viewInbox, ideas: viewIdeas, matrix: viewMatrix, projects: viewProjects }, VIEWS)[UI.view] || viewSources)();
  saveUI();
}
const V = h => { $('#view').innerHTML = h; };
function annCard(path, a, acts = 'default') {
  const t = ntOf(a), sid = 'b:' + path;
  const buttons = acts === 'default' ? `<button class="btn ghost sm" data-act="mkidea" ><span class="g" style="font-family:var(--glyph)">思</span>Make idea</button><button class="btn ghost sm" data-act="tosec">卷 To section</button>${ST.processed[pKey(path, a.id)] ? '' : '<button class="btn ghost sm" data-act="done">✓ Done</button>'}<button class="btn ghost sm" data-act="showpage">書 Show page</button>` : acts;
  return `<div class="ann" style="--c:${a.color || '#f6c855'}" data-b="${esc(path)}" data-id="${esc(a.id)}">
    <div class="loc"><span class="ntb">${NT[t].g}</span>${NT[t].label} · <span class="sc">${shortCite(sid, pageOf(a))}</span></div>
    ${a.text ? `<blockquote>${esc(a.text)}</blockquote>` : ''}${a.note ? `<div class="note">${esc(a.note)}</div>` : ''}${a.why ? `<div class="why"><b>WHY</b>${esc(a.why)}</div>` : ''}
    ${(a.tags || []).length ? `<div class="tags">${a.tags.map(x => `<span class="tag">#${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="acts2">${buttons}<button class="btn ghost sm" data-act="anncopy" data-v="both">Copy highlight + note</button>${a.text && a.note ? '<button class="btn ghost sm" data-act="anncopy" data-v="text">Copy highlight</button><button class="btn ghost sm" data-act="anncopy" data-v="note">Copy note</button>' : ''}</div></div>`;
}
async function copyPlainQ(txt, label) {
  if (!txt) return toast('Nothing to copy yet');
  try { await navigator.clipboard.writeText(txt); return toast(label + ' ✦'); } catch {}
  const ta = Object.assign(document.createElement('textarea'), { value: txt }); ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); toast(ok ? label + ' ✦' : 'Copy blocked here — press and hold the text to copy it', 4000);
}

/* ── 1. Sources ── */
function viewSources() {
  const q = UI.srcQ.toLowerCase();
  const list = SRCS.filter(s => (UI.srcStatus === '*' || (s.src.status || 'toread') === UI.srcStatus) &&
    (!q || [s.title, ...(s.src.authors || []).map(CH.full), s.src.year].join(' ').toLowerCase().includes(q)));
  const nNotes = SRCS.reduce((n, s) => n + s.anns.length, 0);
  V(`<div class="vh"><h2>Sources</h2><span class="sub">${SRCS.length} sources · ${nNotes} notes from Lumen</span><span class="spacer"></span>
      <button class="btn ghost sm" data-act="annbib">Annotated bibliography</button><button class="btn sm" data-act="addsrc">+ Source</button></div>
    <p class="lead">Every book in your library appears here with its notes. Tap <b>書 Read</b> to open it. Add articles or websites you don’t keep as files with <b>+ Source</b>. Reading status follows Keshav’s passes: skim first, read, then go deep only where it matters.</p>
    <label class="field">${svgIcon('search')}<input data-in="srcQ" value="${esc(UI.srcQ)}" placeholder="Search by title, author, year…"></label>
    <div class="chips">${[['*', 'Any status'], ...Object.entries(STATUS)].map(([k, v]) => `<button class="chip ${UI.srcStatus === k ? 'on' : ''}" data-act="srcst" data-v="${k}">${v}</button>`).join('')}</div>
    ${!GH.ready() ? `<div class="card"><h3>Connect your library</h3><p class="hint">Open Settings and enter the same repository and token you use in Lumen.</p><button class="btn sm" data-act="settings">Open settings</button></div>` : ''}
    ${list.length ? list.map(s => `<div class="card" data-sid="${esc(s.sid)}">
      <div class="meta">${s.kind === 'book' ? (s.path.startsWith('media/') ? MKIND[mkindOf(s.src)].label : s.path.toLowerCase().endsWith('.pdf') ? 'PDF' : 'EPUB') : (s.src.type || 'source')} · ${STATUS[s.src.status || 'toread']}${s.anns.length ? ` · ${s.anns.length} notes` : ''}${ST.keys[s.sid] ? ` · cite as [@${esc(ST.keys[s.sid])}]` : ''}</div>
      <div class="cite" style="margin-top:8px">${chicagoBib(s.src, s.title)}</div>
      <div class="acts2">${s.anns.length ? '<button class="btn ghost sm" data-act="srcnotes">Notes</button>' : ''}<button class="btn ghost sm" data-act="copybib">Copy entry</button><button class="btn ghost sm" data-act="srcwork">卷 Works${(() => { const n = projects().filter(p => Array.isArray(p.srcs) && p.srcs.includes(s.sid)).length; return n ? ' (' + n + ')' : ''; })()}</button>
      ${s.kind === 'extra' ? '<button class="btn ghost sm" data-act="editsrc">Edit</button>' : `<button class="btn ghost sm" data-act="openbook" data-path="${esc(s.path)}">${s.path.startsWith('media/') ? '觀 Open' : '書 Read'}</button>`}
      ${(s.src.authors || []).length && s.src.year ? '' : '<span class="warn">Missing author or year. ' + (s.kind === 'book' ? 'Open it in 書 Read → Notes → Source.' : 'Tap Edit.') + '</span>'}</div></div>`).join('')
      : `<div class="empty"><b>藏</b>No sources yet. Upload a book in 書 Read, or add a source here.</div>`}`);
}
const FIELDS = [['sAuthors', 'authors', 'Authors (one per line: Last, First)', 'all', 'ta'], ['sEditors', 'editors', 'Editors (one per line)', 'book chapter', 'ta'], ['sTitle', 'title', 'Title', 'all'], ['sSub', 'subtitle', 'Subtitle', 'all'],
  ['sCont', 'container', 'Journal / book title / website', 'article chapter web'], ['sPub', 'publisher', 'Publisher / university', 'book chapter thesis'], ['sYear', 'year', 'Year', 'all'], ['sEd', 'edition', 'Edition', 'book'],
  ['sVol', 'volume', 'Volume', 'article'], ['sIss', 'issue', 'Issue', 'article'], ['sPages', 'pages', 'Page range', 'article chapter'], ['sDeg', 'degree', 'Degree (e.g. PhD diss.)', 'thesis'],
  ['sDoi', 'doi', 'DOI', 'article chapter'], ['sIsbn', 'isbn', 'ISBN', 'book chapter'], ['sUrl', 'url', 'URL', 'web article']];
function srcForm(s = {}) {
  const t = s.type || 'book';
  return `<label>Fill in automatically</label><div class="two"><input type="text" id="sLook" placeholder="DOI or ISBN"><button class="btn ghost sm" data-act="lookup" style="flex:0 0 auto">Look up</button></div>
    <label>Type</label><div class="seg wrap" id="sType">${['book', 'article', 'chapter', 'thesis', 'web'].map(k => `<button data-act="srctype" data-v="${k}" class="${k === t ? 'on' : ''}">${k}</button>`).join('')}</div>
    ${FIELDS.map(([id, key, lab, types, ta]) => `<div data-t="${types}" ${types === 'all' || types.split(' ').includes(t) ? '' : 'hidden'}><label for="${id}">${lab}</label>${ta ? `<textarea id="${id}" style="min-height:70px">${esc((s[key] || []).map(p => p.given ? `${p.family}, ${p.given}` : p.family).join('\n'))}</textarea>` : `<input type="text" id="${id}" value="${esc(s[key] || '')}">`}</div>`).join('')}
    <label>Bibliography preview</label><div class="cite" id="sPrev">${chicagoBib(s, s.title)}</div>`;
}
function readSrcForm() {
  const s = { type: $('#sType .on')?.dataset.v || 'book' };
  for (const [id, key, , , ta] of FIELDS) { const v = $('#' + id).value; s[key] = ta ? v.split(/\n+/).map(splitName).filter(Boolean) : v.trim(); }
  return s;
}
function fillSrcForm(d) {
  if (d.type) $$('#sType button').forEach(b => b.classList.toggle('on', b.dataset.v === d.type));
  for (const [id, key, , , ta] of FIELDS) if (d[key] !== undefined && d[key] !== '') $('#' + id).value = ta ? (d[key] || []).map(p => p.given ? `${p.family}, ${p.given}` : p.family).join('\n') : d[key];
  srcTypeVis(); $('#sPrev').innerHTML = chicagoBib(readSrcForm());
}
function srcTypeVis() { const t = $('#sType .on')?.dataset.v || 'book'; $$('#sheet [data-t]').forEach(el => el.hidden = !(el.dataset.t === 'all' || el.dataset.t.split(' ').includes(t))); }

/* ── 2. Inbox ── */
const inboxItems = () => allAnns().filter(x => !ST.processed[pKey(x.path, x.a.id)]);
function viewInbox() {
  const items = (UI.showDone ? allAnns() : inboxItems()).filter(x => !UI.inboxKind || ntOf(x.a) === UI.inboxKind).sort((x, y) => (y.a.created || 0) - (x.a.created || 0));
  const waiting = inboxItems(); const oldest = waiting.length ? Math.floor((Date.now() - Math.min(...waiting.map(x => x.a.created || Date.now()))) / 86400000) : 0;
  const caps = capItems(), capTab = UI.inboxTab === 'cap';
  const tabsH = `<div class="seg ptabs" style="max-width:420px"><button data-act="inboxtab" data-v="notes" class="${capTab ? '' : 'on'}">Reading notes (${waiting.length})</button><button data-act="inboxtab" data-v="cap" class="${capTab ? 'on' : ''}">Captures (${caps.length})</button></div>`;
  if (capTab) { V(`<div class="vh"><h2>Inbox</h2><span class="sub">captures waiting to be sorted</span><span class="spacer"></span><button class="btn ghost sm" data-act="showdone">${UI.showDone ? 'Hide sorted' : 'Show sorted'}</button><button class="btn sm" data-act="capture">✦ Capture</button></div>${tabsH}<p class="lead">Thoughts, links, quotes, photos and voice memos you caught on the go. Turn each into an idea, a collection item, a concept, a journal entry or material for a work.</p>${viewCaptures()}`); hydrateAssets($('#view')); return; }
  V(`<div class="vh"><h2>Inbox</h2><span class="sub">${waiting.length} waiting${waiting.length ? ` · oldest ${oldest} day${oldest === 1 ? '' : 's'}` : ''}</span><span class="spacer"></span>
      <button class="btn ghost sm" data-act="showdone">${UI.showDone ? 'Hide processed' : 'Show processed'}</button></div>${tabsH}
    <p class="lead">Every highlight and note you make while reading lands here. Process them within a day or two, while you still remember why you marked them: turn the thought into an <b>Idea</b> in your own words, file it under a <b>section</b> of a project, or mark it <b>done</b>.</p>
    <div class="chips"><button class="chip ${!UI.inboxKind ? 'on' : ''}" data-act="ikind" data-v="">All kinds</button>${NT_ORDER.map(k => `<button class="chip ${UI.inboxKind === k ? 'on' : ''}" data-act="ikind" data-v="${k}"><span class="g">${NT[k].g}</span>${NT[k].label}</button>`).join('')}</div>
    ${items.length ? items.slice(0, 200).map(x => annCard(x.path, x.a)).join('') : `<div class="empty"><b>收</b>${UI.showDone ? 'No notes yet.' : 'Inbox zero. Everything has been processed.'}</div>`}`);
}
function markDone(path, id, v = true) { if (v) ST.processed[pKey(path, id)] = Date.now(); else delete ST.processed[pKey(path, id)]; saveState(); }

/* ── 3. Ideas (slip-box) ── */
const ideaByTitle = t => live(ST.ideas).find(i => (i.title || '').trim().toLowerCase() === t.trim().toLowerCase());
const linksIn = body => [...String(body || '').matchAll(/\[\[([^\]]+)\]\]/g)].map(m => m[1].trim());
const backlinks = idea => live(ST.ideas).filter(i => i.id !== idea.id && linksIn(i.body).some(t => t.toLowerCase() === (idea.title || '').toLowerCase()));
const linkify = body => esc(body).replace(/\[\[([^\]]+)\]\]/g, (m, t) => `<span class="lnk" data-act="golink" data-t="${t}">${t}</span>`);
function viewIdeas() {
  const q = UI.ideaQ.toLowerCase(), all = live(ST.ideas);
  const tagN = {}; all.forEach(i => (i.tags || []).forEach(t => tagN[t] = (tagN[t] || 0) + 1));
  const list = all.filter(i => (!UI.ideaTag || (i.tags || []).includes(UI.ideaTag)) && (!q || [i.title, i.body, ...(i.tags || [])].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  V(`<div class="vh"><h2>Ideas</h2><span class="sub">${all.length} cards</span><span class="spacer"></span><button class="btn sm" data-act="newidea">+ New idea</button></div>
    <p class="lead">Your slip-box. One idea per card, in your own words, written so it makes sense on its own. Link each card to at least one other with <b>[[Title]]</b>, and the connections become your argument.</p>
    <label class="field">${svgIcon('search')}<input data-in="ideaQ" value="${esc(UI.ideaQ)}" placeholder="Search ideas…"></label>
    <div class="chips">${Object.keys(tagN).sort((a, b) => tagN[b] - tagN[a]).map(t => `<button class="chip ${UI.ideaTag === t ? 'on' : ''}" data-act="itag" data-v="${esc(t)}">#${esc(t)}<span class="n">${tagN[t]}</span></button>`).join('')}</div>
    ${list.length ? `<div class="grid2">${list.map(i => { const bl = backlinks(i).length, ln = linksIn(i.body).length;
      return `<div class="card idea" data-act="openidea" data-id="${i.id}"><h3>${esc(i.title || 'Untitled idea')}</h3><div class="body">${linkify(i.body || '')}</div>
      <div class="meta">${ln} link${ln === 1 ? '' : 's'} · ${bl} backlink${bl === 1 ? '' : 's'} · ${(i.refs || []).length} source note${(i.refs || []).length === 1 ? '' : 's'}${!ln && !bl ? ' · <span style="color:#ffb199">unlinked</span>' : ''}</div></div>`; }).join('')}</div>`
      : `<div class="empty"><b>思</b>No ideas yet. Make one from a note in the Inbox, or start a new card.</div>`}`);
}
function openIdea(idea) {
  const i = idea || { id: '', title: '', body: '', tags: [], refs: [] };
  const others = live(ST.ideas).filter(x => x.id !== i.id && x.title);
  const refs = (i.refs || []).map(getRef).filter(Boolean);
  sheet(`<h3>${i.id ? 'Idea card' : 'New idea'}</h3>
    <label for="iTitle">Title, as a claim</label><input type="text" id="iTitle" value="${esc(i.title)}" placeholder="e.g. Habits beat inspiration for long projects">
    <label for="iBody">Idea</label><textarea id="iBody" style="min-height:160px" placeholder="Write one idea in your own words, as full sentences that would make sense to you in a year.">${esc(i.body)}</textarea>
    <div class="two" style="margin-top:8px"><select class="sel" id="iLink"><option value="">Link to another idea…</option>${others.map(o => `<option value="${esc(o.title)}">${esc(o.title)}</option>`).join('')}</select></div>
    <div class="warn" id="iWarn" ${linksIn(i.body).length || !others.length ? 'hidden' : ''}>Link it to at least one other idea, so it doesn’t get lost.</div>
    <label for="iTags">Tags</label><input type="text" id="iTags" value="${esc((i.tags || []).join(', '))}" placeholder="theme, chapter-2…">
    ${refs.length ? `<label>Source notes</label>${refs.map(r => r.kind === 'ann' ? annCard(r.path, r.a, '<button class="btn ghost sm" data-act="showpage">書 Show page</button>') : '').join('')}` : ''}
    ${i.id && backlinks(i).length ? `<label>Linked from</label><div class="row">${backlinks(i).map(b => `<button class="chip" data-act="openidea" data-id="${b.id}">${esc(b.title)}</button>`).join('')}</div>` : ''}
    <label>File under a section <span style="opacity:.7">(optional)</span></label><select class="sel" id="iSec">${sectionOptions()}</select>
    <div class="acts">${i.id ? '<button class="btn danger" data-act="delidea">Delete</button><span class="spacer"></span>' : ''}<button class="btn" data-act="saveidea">Save idea</button></div>`);
  $('#sheet').dataset.idea = i.id; $('#sheet').dataset.refs = JSON.stringify(i.refs || []);
  $('#iLink').onchange = e => { const t = e.target.value; if (!t) return; const ta = $('#iBody'); ta.setRangeText(`[[${t}]]`, ta.selectionStart, ta.selectionEnd, 'end'); ta.focus(); e.target.value = ''; $('#iWarn').hidden = true; };
}
function saveIdea() {
  const id = $('#sheet').dataset.idea, refs = JSON.parse($('#sheet').dataset.refs || '[]'), now = Date.now();
  const title = $('#iTitle').value.trim(), body = $('#iBody').value.trim();
  if (!title && !body) return toast('Write the idea first');
  let i = ST.ideas.find(x => x.id === id);
  if (!i) { i = { id: uid(), created: now, refs }; ST.ideas.push(i); }
  Object.assign(i, { title: title || body.split(/[.!?]/)[0].slice(0, 80), body, tags: $('#iTags').value.split(/[,#\n]+/).map(t => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean), updated: now });
  for (const r of refs) if (r.t === 'a') ST.processed[pKey(r.b, r.id)] = now;
  const sec = $('#iSec').value; if (sec) attachCard(sec, { t: 'i', id: i.id }, false);
  saveState(); closeSheet(); toast('Idea saved ✦'); render();
}

/* ── 4. Matrix: one per work; combine works only when you choose to ── */
let LIB_OK = false;
function projSrcs(p) {
  if (!Array.isArray(p.srcs)) { // first time: start from the sources this work already uses
    const set = new Set();
    for (const sec of p.sections) for (const c of sec.cards || []) if (c.t === 'a' && c.b) set.add('b:' + c.b);
    const byKey = Object.fromEntries(Object.entries(ST.keys).map(([sid, k]) => [k, sid]));
    for (const sec of p.sections) for (const m of String(getDraft(p.id, sec.id).text || '').matchAll(/\[@([\w:-]+)/g)) if (byKey[m[1]]) set.add(byKey[m[1]]);
    p.srcs = [...set]; touchProj(p);
  }
  if (LIB_OK) { const keep = p.srcs.filter(sid => SRCMAP.has(sid)); if (keep.length !== p.srcs.length) { p.srcs = keep; touchProj(p); } }
  return p.srcs.filter(sid => SRCMAP.has(sid));
}
function addSrcToProj(p, sid) { projSrcs(p); if (!p.srcs.includes(sid)) { p.srcs.push(sid); touchProj(p); return true; } return false; }
function mxScope() {
  const ps = projects(); let sc = UI.mxScope;
  if (!sc || (sc.t === 'work' && !projById(sc.pid)) || (sc.t === 'combo' && !(sc.pids || []).some(projById))) sc = UI.mxScope = ps.length ? { t: 'work', pid: (UI.pid && projById(UI.pid) ? UI.pid : ps[0].id) } : { t: 'all' };
  if (sc.t === 'work') { const p = projById(sc.pid); return { sc, key: 'w:' + p.id, label: p.title, sids: new Set(projSrcs(p)), p }; }
  if (sc.t === 'combo') { const pp = sc.pids.map(projById).filter(Boolean); return { sc, key: 'c:' + pp.map(p => p.id).sort().join(','), label: 'Combined: ' + pp.map(p => p.title).join(' + '), sids: new Set(pp.flatMap(projSrcs)), pp }; }
  return { sc, key: 'all', label: 'Whole library', sids: new Set(SRCS.map(s => s.sid)) };
}
function viewMatrix() {
  const M = mxScope(), scopeSrcs = SRCS.filter(s => M.sids.has(s.sid));
  const anns = scopeSrcs.flatMap(s => s.anns.filter(a => a.type !== 'bookmark').map(a => ({ s, a })));
  UI.mxTagsBy = UI.mxTagsBy || {};
  const colsAll = UI.mxMode === 'kinds' ? NT_ORDER.map(k => ({ id: k, label: NT[k].label })) : (() => { const n = {}; anns.forEach(x => (x.a.tags || []).forEach(t => n[t] = (n[t] || 0) + 1)); return Object.keys(n).sort((a, b) => n[b] - n[a]).map(t => ({ id: t, label: '#' + t, n: n[t] })); })();
  const saved = UI.mxTagsBy[M.key]; let tags = (saved || []).filter(t => colsAll.some(c => c.id === t)); if (!saved || (!tags.length && !saved.includes('\u0000none'))) tags = colsAll.slice(0, 6).map(c => c.id); UI.mxTags = tags;
  const cols = UI.mxMode === 'kinds' ? colsAll : colsAll.filter(c => tags.includes(c.id));
  const has = mxHas, rows = scopeSrcs;
  const srcCount = c => rows.filter(s => s.anns.some(a => has(a, c.id))).length;
  const ps = projects(), sc = M.sc;
  V(`<div class="vh"><h2>Synthesis matrix</h2><span class="sub">who says what about each theme</span><span class="spacer"></span>
      <div class="seg" style="min-width:220px"><button data-act="mxmode" data-v="tags" class="${UI.mxMode === 'tags' ? 'on' : ''}">Themes (tags)</button><button data-act="mxmode" data-v="kinds" class="${UI.mxMode === 'kinds' ? 'on' : ''}">Note kinds</button></div></div>
    <div class="card mxscope"><div class="row"><label class="meta" for="mxW" style="margin:0">Matrix for</label>
      <select class="sel" id="mxW" style="flex:1;min-width:200px">${ps.map(p => `<option value="w:${p.id}" ${sc.t === 'work' && sc.pid === p.id ? 'selected' : ''}>卷 ${esc(p.title)}</option>`).join('')}
        ${sc.t === 'combo' ? `<option value="combo" selected>${esc(M.label)}</option>` : ''}<option value="all" ${sc.t === 'all' ? 'selected' : ''}>Whole library (every source)</option></select>
      <button class="btn ghost sm" data-act="mxcombo">Combine works…</button>${sc.t === 'work' ? '<button class="btn sm" data-act="mxadd">+ Add sources</button>' : ''}</div>
      <p class="hint" style="margin:8px 0 0">${sc.t === 'work' ? `Only sources added to <b>${esc(M.label)}</b> appear here. Filing a note to one of its sections adds that source automatically.` : sc.t === 'combo' ? 'A combined view, for now only. Each work keeps its own matrix.' : 'Every source in your library, across all works.'} ${rows.length} source${rows.length === 1 ? '' : 's'}.</p></div>
    ${UI.mxMode === 'tags' ? `<div class="chips">${colsAll.map(c => `<button class="chip ${tags.includes(c.id) ? 'on' : ''}" data-act="mxtag" data-v="${esc(c.id)}">${esc(c.label)}<span class="n">${c.n}</span></button>`).join('') || (rows.length ? '<span class="hint">Tag your notes while reading (e.g. #method, #identity) to build themes.</span>' : '')}</div>` : ''}
    ${!rows.length ? `<div class="empty"><b>陣</b>${sc.t === 'work' ? 'No sources in this work’s matrix yet. Tap “+ Add sources”.' : 'No sources here yet.'}</div>`
      : `<div class="mxwrap"><table class="mx"><thead><tr><th class="src">Source</th>${cols.map(c => { const n = srcCount(c); return `<th class="${n <= 1 ? 'gap' : ''}" data-act="mxcol" data-c="${esc(c.id)}">${esc(c.label)}<small>${n} source${n === 1 ? '' : 's'}${n <= 1 ? ' · gap' : ''}</small></th>`; }).join('')}</tr></thead>
      <tbody>${rows.map(s => `<tr><td class="src">${esc(s.title)}<small>${htmlToText(shortCite(s.sid, '')).replace(/\.$/, '')}</small>${sc.t === 'work' ? `<button class="mxrm" data-act="mxrm" data-sid="${esc(s.sid)}" aria-label="Remove ${esc(s.title)} from this work">Remove from work</button>` : ''}</td>${cols.map(c => { const n = s.anns.filter(a => has(a, c.id)).length;
        return `<td>${n ? `<button class="cell ${n < 2 ? 'lo' : ''}" data-act="mxcell" data-sid="${esc(s.sid)}" data-c="${esc(c.id)}">${n}</button>` : '<span class="dash">·</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`}`);
  $('#mxW').onchange = e => { const v = e.target.value; if (v === 'all') UI.mxScope = { t: 'all' }; else if (v.startsWith('w:')) UI.mxScope = { t: 'work', pid: v.slice(2) }; render(); };
}
function srcPicker(p) {
  const have = new Set(projSrcs(p));
  sheet(`<h3>Sources for “${esc(p.title)}”</h3><p class="hint">Tick the sources that belong to this work. Only they appear in its matrix. Unticking removes a source from this work only — the book and your notes stay in your library.</p>
    <div class="field"><span>${svgIcon('search')}</span><input type="text" id="spQ" placeholder="Filter by title or author"></div>
    <div id="spL">${SRCS.map(s => `<label class="chk spitem"><input type="checkbox" value="${esc(s.sid)}" ${have.has(s.sid) ? 'checked' : ''}> <span><b>${esc(s.title)}</b> <small class="hint">${esc(htmlToText(shortCite(s.sid, '')).replace(/\.$/, ''))}${s.anns.length ? ' · ' + s.anns.length + ' notes' : ''}</small></span></label>`).join('') || '<p class="hint">Your library has no sources yet.</p>'}</div>
    <div class="acts"><button class="btn" data-act="spsave2">Save</button></div>`);
  $('#sheet').pid = p.id;
  $('#spQ').addEventListener('input', e => { const q = e.target.value.toLowerCase(); $$('#spL .spitem').forEach(l => l.hidden = q && !l.textContent.toLowerCase().includes(q)); });
}
const mxHas = (a, col) => UI.mxMode === 'kinds' ? ntOf(a) === col : (a.tags || []).includes(col);
function synthesisScaffold(col) {
  const M = mxScope(); const groups = SRCS.filter(s => M.sids.has(s.sid)).map(s => ({ s, anns: s.anns.filter(a => mxHas(a, col)) })).filter(g => g.anns.length);
  let md = '';
  for (const g of groups) {
    const key = keyFor(g.s.sid);
    for (const a of g.anns) {
      const t = ntOf(a);
      const body = t === 'quote' ? `“${a.text}”` : (a.note || a.text || '');
      md += `${htmlToText(CH.shortNames((g.s.src.authors || g.s.src.editors || [])) || g.s.title)}: ${body} [@${key}${pageOf(a) ? ', ' + pageOf(a) : ''}]\n\n`;
    }
  }
  return { groups, md: `## ${UI.mxMode === 'kinds' ? NT[col].label : '#' + col}\n\n[Your synthesis: where do these sources agree, disagree, and what is missing?]\n\n${md}` };
}

/* ── 5. Projects ── */
function sectionOptions(sel = '') {
  return '<option value="">— none —</option>' + projects().map(p => `<optgroup label="${esc(p.title)}">${p.sections.map(s => `<option value="${p.id}|${s.id}" ${sel === p.id + '|' + s.id ? 'selected' : ''}>${s.level > 1 ? '  · ' : ''}${esc(s.title)}</option>`).join('')}</optgroup>`).join('');
}
function attachCard(val, ref, announce = true) {
  const [pid, sid] = val.split('|'); const p = projById(pid), s = p?.sections.find(x => x.id === sid); if (!s) return;
  if (!s.cards.some(c => c.t === ref.t && c.id === ref.id && c.b === ref.b)) s.cards.push(ref);
  if (ref.t === 'a') { ST.processed[pKey(ref.b, ref.id)] = Date.now(); addSrcToProj(p, 'b:' + ref.b); }
  touchProj(p); if (announce) toast(`Filed under “${s.title}” ✦`);
}
function viewProjects() {
  const p = UI.pid && projById(UI.pid);
  if (!p) {
    UI.pid = null;
    V(`<div class="vh"><h2>Works</h2><span class="spacer"></span><button class="btn sm" data-act="newproj">+ New work</button></div>
      <p class="lead">A thesis, article or book — or an essay, album, film, podcast, visual work, research dossier, invention, or a form you define. Each starts from a structure that fits it, links the materials it draws on, and exports to Word with Chicago footnotes or to Markdown.</p>
      ${projects().length ? `<div class="grid2">${projects().map(p => { const K = KINDS[p.kind], w = projWords(p), goal = p.sections.reduce((n, s) => n + (s.goal || 0), 0), done = p.sections.filter(s => s.status === 'done').length;
        return `<div class="card idea" data-act="openproj" data-id="${p.id}"><div class="meta">${K.g} ${K.group} · ${K.label}</div><h3 style="margin-top:6px">${esc(p.title)}</h3>
          <div class="hint" style="margin-top:6px">${esc((p.argument || '').slice(0, 160)) || '<i>No argument stated yet.</i>'}</div>
          <div class="meta" style="margin-top:10px">${w.toLocaleString()} / ${goal.toLocaleString()} words · ${done}/${p.sections.length} sections done</div><div class="bar2"><i style="width:${Math.min(100, goal ? w / goal * 100 : 0)}%"></i></div></div>`; }).join('')}</div>`
        : `<div class="empty"><b>卷</b>No works yet. Start one — or develop any concept or collection item into a work.</div>`}`);
    return;
  }
  const K = KINDS[p.kind];
  const tabs = [['outline', 'Outline'], ['write', 'Write'], ['materials', 'Materials'], ['plan', 'Plan'], ['feedback', 'Feedback'], ['export', 'Export']];
  const head = `<div class="vh"><button class="ib" data-act="closeproj" aria-label="All projects">${svgIcon('back')}</button>
      <div style="min-width:0"><div class="meta">${K.g} ${K.group} · ${esc(p.customLabel || K.label)}</div><h2 style="text-transform:none;letter-spacing:.04em;font-family:var(--serif);font-weight:600;font-size:24px;color:#fff3d2">${esc(p.title)}</h2></div><span class="spacer"></span>
      <button class="btn ghost sm" data-act="editproj">Rename</button></div>
    <div class="seg ptabs">${tabs.map(([k, l]) => `<button data-act="ptab" data-v="${k}" class="${UI.ptab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  ({ outline: tabOutline, write: tabWrite, materials: tabMaterials, plan: tabPlan, feedback: tabFeedback, export: tabExport }[UI.ptab] || tabOutline)(p, head, K);
}
function tabOutline(p, head, K) {
  V(head + `<div class="card argbox"><label class="meta" for="pArg">Central argument · 1–3 sentences</label>
      <textarea id="pArg" data-pin="argument" placeholder="${esc(K.arg)}" style="margin-top:8px">${esc(p.argument || '')}</textarea>
      <div class="hint" style="margin-top:6px">State it early and revise it often. Every section below should advance it.</div></div>
    ${p.sections.map((s, ix) => { const w = secWords(p.id, s.id); return `<div class="secrow ${s.level > 1 ? 'l2' : ''}" data-sec="${s.id}">
      <div class="t"><b>${esc(s.title)}</b><span>${esc(s.summary || s.hint || '')}</span>
        <div class="meta">${w.toLocaleString()}${s.goal ? ' / ' + s.goal.toLocaleString() : ''} words · ${s.cards.length} card${s.cards.length === 1 ? '' : 's'}</div>${s.goal ? `<div class="bar2"><i style="width:${Math.min(100, w / s.goal * 100)}%"></i></div>` : ''}</div>
      <span class="pill ${s.status}">${{ todo: 'Not started', drafting: 'Drafting', revising: 'Revising', done: 'Done' }[s.status]}</span>
      <div class="mini"><button class="ib" data-act="secup" ${ix ? '' : 'disabled style="opacity:.3"'} aria-label="Move up">${svgIcon('up')}</button><button class="ib" data-act="secdown" aria-label="Move down">${svgIcon('down')}</button>
      <button class="ib" data-act="secedit" aria-label="Edit section">${svgIcon('pen')}</button><button class="ib" data-act="secwrite" aria-label="Write">${svgIcon('play')}</button></div></div>`; }).join('')}
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="addsec">+ Add section</button></div>`);
}
function secSheet(p, s) {
  const cards = s.cards.map(getRef).filter(Boolean);
  sheet(`<h3>Section</h3>
    <label for="sxT">Title</label><input type="text" id="sxT" value="${esc(s.title)}">
    <label for="sxS">What this section argues <span style="opacity:.7">(becomes your annotated table of contents)</span></label><textarea id="sxS" style="min-height:80px" placeholder="${esc(s.hint || 'One paragraph: the claim and how it advances the argument.')}">${esc(s.summary || '')}</textarea>
    <div class="two"><div><label>Level</label><div class="seg" id="sxL"><button data-act="segpick" data-v="1" class="${s.level === 1 ? 'on' : ''}">Chapter</button><button data-act="segpick" data-v="2" class="${s.level > 1 ? 'on' : ''}">Sub-section</button></div></div>
      <div><label for="sxG">Word goal</label><input type="number" id="sxG" value="${s.goal || 0}" min="0" step="100"></div></div>
    <label>Status</label><div class="seg" id="sxSt">${['todo', 'drafting', 'revising', 'done'].map(k => `<button data-act="segpick" data-v="${k}" class="${s.status === k ? 'on' : ''}">${{ todo: 'Not started', drafting: 'Drafting', revising: 'Revising', done: 'Done' }[k]}</button>`).join('')}</div>
    <label>Cards filed here (${cards.length})</label>
    ${cards.length ? cards.map((r, ix) => r.kind === 'ann' ? annCard(r.path, r.a, `<button class="btn ghost sm" data-act="uncard" data-ix="${ix}">Remove</button>`) : `<div class="ann"><div class="loc"><span class="ntb">思</span>Idea</div><div class="note"><b>${esc(r.idea.title)}</b>\n${esc(r.idea.body)}</div><div class="acts2"><button class="btn ghost sm" data-act="uncard" data-ix="${ix}">Remove</button></div></div>`).join('') : '<div class="hint">File notes here from the Inbox, the Matrix or an Idea card.</div>'}
    <div class="acts"><button class="btn danger" data-act="delsec">Delete section</button><span class="spacer"></span><button class="btn" data-act="savesec">Save</button></div>`);
  $('#sheet').dataset.pid = p.id; $('#sheet').dataset.sid = s.id;
}

/* writing desk */
let SESS = null;
function tabWrite(p, head) {
  if (!UI.sid || !p.sections.some(s => s.id === UI.sid)) UI.sid = (p.sections.find(s => s.goal > 0) || p.sections[0])?.id;
  const s = secById(p.id, UI.sid); if (!s) return V(head + '<div class="empty">Add a section first.</div>');
  const d = getDraft(p.id, s.id);
  V(head + `<div class="wtop"><select class="sel" id="wSec" style="width:auto;flex:1;min-width:180px">${p.sections.map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${x.level > 1 ? '· ' : ''}${esc(x.title)}</option>`).join('')}</select>
      <div class="seg" style="min-width:230px">${[['draft', 'Draft'], ['edit', 'Edit'], ['preview', 'Preview']].map(([k, l]) => `<button data-act="wmode" data-v="${k}" class="${UI.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <button class="btn ghost sm ${SESS ? 'sesson' : ''}" id="wSess" data-act="session">${SESS ? '■ ' + fmtMin(Date.now() - SESS.start) : '▶ Session'}</button>
      <button class="btn ghost sm" data-act="dhist">History</button><span class="wc" id="wWc"></span></div>
    <div class="writer mode-${UI.mode}">
      <div class="page">
        ${UI.mode === 'preview' ? `<div class="preview" id="wPrev"></div>` : `
        <div class="tools"><button class="sb" data-act="cite">${svgIcon('link')}Cite</button><button class="sb" data-act="cardsheet">思 Cards (${s.cards.length})</button>
          <button class="sb ed" data-act="fmt" data-v="**"><b>B</b></button><button class="sb ed" data-act="fmt" data-v="*"><i>I</i></button><button class="sb ed" data-act="fmt" data-v="> ">❝ Block quote</button></div>
        <div class="hintline">${esc(s.summary || s.hint || '')}</div>
        <textarea id="draft" data-pid="${p.id}" data-sid="${s.id}" spellcheck="${UI.mode === 'edit'}" placeholder="${UI.mode === 'draft' ? 'Draft mode: just write. Don’t polish yet. Citations look like [@key, page] and become Chicago footnotes on export.' : 'Edit mode: check the structure on the right, then refine.'}">${esc(d.text)}</textarea>`}
      </div>
      ${UI.mode === 'edit' ? `<aside class="side"><div class="meta" style="margin-bottom:6px">Reverse outline · first sentence of each paragraph</div><div class="ro" id="wRO"></div>
        <div class="meta" style="margin:16px 0 6px">Cards for this section</div><div id="wCards">${cardsHTML(s)}</div></aside>` : ''}
    </div>`);
  $('#wSec').onchange = e => { UI.sid = e.target.value; render(); };
  freshDraft(p.id, s.id).then(fd => { const ta = $('#draft'); if (ta && fd.text !== ta.value && !getDraft(p.id, s.id).dirty) { ta.value = fd.text; afterDraftChange(p, s, false); } });
  if (UI.mode === 'preview') {
    indexSources(); const ctx = noteCtx(); const blocks = parseBlocks(d.text);
    $('#wPrev').innerHTML = `<h2>${esc(s.title)}</h2>` + (blocks.map(b => b.type === 'img' ? `<figure class="fig"><img data-asset="${esc(b.src)}" alt="${esc(b.cap)}"><figcaption>${esc(b.cap)}</figcaption></figure>` : b.type === 'h' ? `<h3>${inlineHTML(b.text, ctx)}</h3>` : b.type === 'quote' ? `<blockquote>${inlineHTML(b.text, ctx)}</blockquote>` : `<p>${inlineHTML(b.text, ctx)}</p>`).join('') || '<p class="hint">Nothing written yet.</p>') +
      (ctx.notes.length ? `<div class="fns">${ctx.notes.map((n, i) => `<p><sup>${i + 1}</sup> ${n}</p>`).join('')}</div>` : ''); hydrateAssets($('#wPrev'));
  } else {
    const ta = $('#draft');
    ta.addEventListener('input', debounce(() => afterDraftChange(p, s, true), 500));
    afterDraftChange(p, s, false);
  }
  updateWc(p, s);
}
const fmtMin = ms => { const m = Math.floor(ms / 60000), sec = Math.floor(ms / 1000) % 60; return `${m}:${String(sec).padStart(2, '0')}`; };
function cardsHTML(s) {
  const cards = s.cards.map(getRef).filter(Boolean);
  return cards.length ? cards.map((r, ix) => r.kind === 'ann' ? annCard(r.path, r.a, `<button class="btn sm" data-act="insert" data-ix="${ix}">Insert</button>`)
    : `<div class="ann"><div class="loc"><span class="ntb">思</span>Idea</div><div class="note"><b>${esc(r.idea.title)}</b>\n${esc(r.idea.body)}</div><div class="acts2"><button class="btn sm" data-act="insert" data-ix="${ix}">Insert</button></div></div>`).join('')
    : '<div class="hint">No cards filed here yet. Use “To section” in the Inbox or Matrix.</div>';
}
function afterDraftChange(p, s, changed) {
  const ta = $('#draft'); if (!ta) return;
  if (changed) { setDraft(p.id, s.id, ta.value); if (s.status === 'todo' && words(ta.value) > 0) { s.status = 'drafting'; touchProj(p); } }
  updateWc(p, s);
  const ro = $('#wRO');
  if (ro) {
    let off = 0; const paras = [];
    for (const part of ta.value.split(/(\n\s*\n)/)) { if (part.trim() && !/^\n\s*\n$/.test(part)) paras.push({ off, first: (part.trim().replace(/^[#>\s]+/, '').match(/^.*?[.!?](\s|$)/) || [part.trim()])[0].slice(0, 160) }); off += part.length; }
    ro.innerHTML = paras.length ? paras.map(x => `<button data-act="jump" data-off="${x.off}">${esc(x.first.replace(/\[@[^\]]*\]/g, ''))}</button>`).join('') : '<div class="hint">Write a few paragraphs to see the outline of what you actually wrote.</div>';
  }
}
function updateWc(p, s) { const el = $('#wWc'); if (el) { const w = secWords(p.id, s.id); el.textContent = `${w.toLocaleString()}${s.goal ? ' / ' + s.goal.toLocaleString() : ''} words`; } }
function insertAtCursor(str) {
  const ta = $('#draft'); if (!ta) return toast('Switch to Draft or Edit to insert');
  const st = ta.selectionStart ?? ta.value.length, en = ta.selectionEnd ?? st;
  ta.setRangeText(str, st, en, 'end'); ta.focus(); ta.dispatchEvent(new Event('input'));
}
function cardText(r) {
  if (r.kind === 'idea') return r.idea.body + (r.idea.refs || []).map(getRef).filter(x => x?.kind === 'ann').map(x => ` [@${keyFor(x.sid)}${pageOf(x.a) ? ', ' + pageOf(x.a) : ''}]`).join('');
  const a = r.a, cite = ` [@${keyFor(r.sid)}${pageOf(a) ? ', ' + pageOf(a) : ''}]`, t = ntOf(a);
  if (t === 'quote' || !a.note) { const q = a.text || ''; return q.split(/\s+/).length > 40 ? `\n\n> ${q}${cite}\n\n` : `“${q}”${cite}`; }
  return a.note + cite;
}
function toggleSession() {
  const p = projById(UI.pid); if (!p) return;
  if (!SESS) { SESS = { start: Date.now(), pid: p.id, sid: UI.sid, w0: projWords(p) }; SESS.timer = setInterval(() => { const b = $('#wSess'); if (b) b.textContent = '■ ' + fmtMin(Date.now() - SESS.start); }, 1000); toast('Session started. Write freely.'); }
  else {
    clearInterval(SESS.timer); const min = Math.round((Date.now() - SESS.start) / 60000), dw = projWords(projById(SESS.pid)) - SESS.w0;
    if (min >= 1) { ST.sessions.push({ id: uid(), pid: SESS.pid, sid: SESS.sid, date: SESS.start, minutes: min, words: dw, updated: Date.now() }); saveState(); }
    toast(min >= 1 ? `Session logged: ${min} min, ${dw >= 0 ? '+' : ''}${dw} words ✦` : 'Session under a minute, not logged'); SESS = null;
  }
  render();
}

/* plan */
function tabPlan(p, head) {
  const ses = live(ST.sessions).filter(x => x.pid === p.id);
  const dayMs = 86400000, today = new Date(); today.setHours(0, 0, 0, 0);
  const days = [...Array(7)].map((_, i) => { const d0 = today.getTime() - (6 - i) * dayMs; const m = ses.filter(x => x.date >= d0 && x.date < d0 + dayMs).reduce((n, x) => n + x.minutes, 0); return { d: new Date(d0), m }; });
  const week = days.reduce((n, d) => n + d.m, 0), max = Math.max(30, ...days.map(d => d.m)), wk = ses.filter(x => x.date >= today.getTime() - 6 * dayMs);
  V(head + `<div class="two" style="flex-wrap:wrap">
    <div class="card" style="flex:1 1 300px"><div class="meta">Last 7 days</div>
      <div class="week">${days.map(d => `<div><i style="height:${d.m / max * 90}px"></i>${'SMTWTFS'[d.d.getDay()]}</div>`).join('')}</div>
      <div class="hint">${week} of ${p.weeklyGoal} minutes this week · ${wk.length} session${wk.length === 1 ? '' : 's'} · ${wk.reduce((n, x) => n + x.words, 0).toLocaleString()} words</div>
      <div class="two" style="margin-top:10px;align-items:center"><label class="meta" for="pGoal" style="flex:0 0 auto">Weekly goal (minutes)</label><input class="sel" type="number" id="pGoal" data-pin="weeklyGoal" value="${p.weeklyGoal}" min="30" step="30" style="max-width:120px"></div>
      <p class="hint" style="margin-top:10px">Regular sessions with someone to report to work better than bingeing. Daily writing is optional: most successful academics don’t write every day. Choose a rhythm you can keep.</p>
      <button class="btn ghost sm" data-act="report">Copy progress report for supervisor</button></div>
    <div class="card" style="flex:1 1 300px"><div class="meta">Milestones</div>
      ${p.plan.map(m => `<div class="ms ${m.done ? 'done' : ''}"><button class="box" data-act="mstoggle" data-id="${m.id}">${m.done ? '✓' : ''}</button><span class="t">${esc(m.title)}</span>${m.done ? `<span class="meta">${new Date(m.done).toLocaleDateString()}</span>` : ''}</div>`).join('')}
      <div class="two" style="margin-top:8px"><input class="sel" type="text" id="msNew" placeholder="Add a milestone…"><button class="btn ghost sm" data-act="msadd" style="flex:0 0 auto">Add</button></div></div></div>`);
}

/* feedback */
function tabFeedback(p, head) {
  const fb = live(p.feedback);
  V(head + `<p class="lead">Comments from your supervisor, committee, reviewers or editor. Answer each one, note where you changed the text, and export a point-by-point response letter.</p>
    <div class="row"><button class="btn sm" data-act="fbnew">+ Add comment</button>${fb.length ? '<button class="btn ghost sm" data-act="fbexport">Export response letter</button>' : ''}</div>
    ${fb.length ? fb.map(f => `<div class="card" data-act="fbedit" data-id="${f.id}" style="cursor:pointer"><div class="meta">${esc(f.from || 'Comment')}${f.sid ? ' · ' + esc(secById(p.id, f.sid)?.title || '') : ''} · <span class="pill ${f.status === 'done' ? 'done' : 'drafting'}">${f.status === 'done' ? 'Addressed' : 'Open'}</span></div>
      <div class="note" style="margin-top:8px;white-space:pre-wrap">${esc(f.comment)}</div>${f.response ? `<div class="why" style="margin-top:8px;color:#9ee6b0"><b>RESPONSE</b> ${esc(f.response)}</div>` : ''}</div>`).join('')
      : `<div class="empty"><b>評</b>No feedback logged yet.</div>`}`);
}
function fbSheet(p, f) {
  f = f || { id: '', from: 'Supervisor', comment: '', response: '', sid: '', status: 'open' };
  sheet(`<h3>Feedback</h3>
    <div class="two"><div><label for="fFrom">From</label><input type="text" id="fFrom" value="${esc(f.from)}" list="fromList"><datalist id="fromList"><option>Supervisor</option><option>Committee</option><option>Reviewer 1</option><option>Reviewer 2</option><option>Reviewer 3</option><option>Editor</option></datalist></div>
      <div><label for="fSec">Section</label><select class="sel" id="fSec"><option value="">General</option>${p.sections.map(s => `<option value="${s.id}" ${f.sid === s.id ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select></div></div>
    <label for="fCom">Comment</label><textarea id="fCom">${esc(f.comment)}</textarea>
    <label for="fRes">Your response and what you changed</label><textarea id="fRes">${esc(f.response)}</textarea>
    <label>Status</label><div class="seg" id="fSt"><button data-act="segpick" data-v="open" class="${f.status !== 'done' ? 'on' : ''}">Open</button><button data-act="segpick" data-v="done" class="${f.status === 'done' ? 'on' : ''}">Addressed</button></div>
    <div class="acts">${f.id ? '<button class="btn danger" data-act="fbdel">Delete</button><span class="spacer"></span>' : ''}<button class="btn" data-act="fbsave">Save</button></div>`);
  $('#sheet').dataset.fid = f.id;
}

/* export */
function tabExport(p, head) {
  indexSources();
  const ctx = noteCtx(); for (const s of p.sections) parseBlocks(getDraft(p.id, s.id).text).forEach(b => parseInline(b.text).forEach(t => t.t === 'cite' && ctx.add(t.key, t.page)));
  const missing = [...ctx.cited].map(sid => SRCMAP.get(sid)).filter(s => s && !((s.src.authors || []).length || (s.src.editors || []).length) || s && !s.src.year);
  const unknown = ctx.notes.filter(n => n.startsWith('[Unknown')).length;
  V(head + `<div class="card"><div class="meta">Manuscript check</div>
      <p class="hint" style="margin-top:8px">${projWords(p).toLocaleString()} words · ${ctx.notes.length} footnote${ctx.notes.length === 1 ? '' : 's'} · ${ctx.cited.size} source${ctx.cited.size === 1 ? '' : 's'} cited</p>
      ${missing.length ? `<div class="warn">Incomplete source details: ${missing.map(s => esc(s.title)).join('; ')}. Fill in author and year so the notes are complete.</div>` : ''}
      ${unknown ? `<div class="warn">${unknown} citation key${unknown === 1 ? '' : 's'} not recognised. Check spelling of [@key].</div>` : ''}</div>
    <div class="grid2">
      <div class="card"><h3>Word document</h3><p class="hint">Chicago notes-bibliography: real footnotes (full note on first citation, short note after), headings, block quotes and a bibliography. Opens in Word and Google Docs for supervisors and journals.</p><button class="btn sm" data-act="docx">Download .docx</button></div>
      <div class="card"><h3>Markdown</h3><p class="hint">Plain text with footnotes. Good for backups, Obsidian or Pandoc.</p><button class="btn ghost sm" data-act="mdexp">Download .md</button></div>
      <div class="card"><h3>Bibliography</h3><p class="hint">Only the sources you actually cited, sorted, in Chicago style.</p><button class="btn ghost sm" data-act="bibexp">Download</button><button class="btn ghost sm" data-act="bibcopy">Copy</button></div>
      <div class="card"><h3>Annotated table of contents</h3><p class="hint">Your argument plus a paragraph per chapter. Presses ask for this in book proposals.</p><button class="btn ghost sm" data-act="tocexp">Download .md</button></div>
    </div>`);
}
const slug = t => t.replace(/[\\/:*?"<>|#%]+/g, '_').slice(0, 80);
function download(name, data, type = 'text/markdown') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (window.LumenAndroid?.saveText2 && !(data instanceof Blob)) { LumenAndroid.saveText2(name, data, type); return; }
  if (window.LumenAndroid?.saveText && !(data instanceof Blob)) { LumenAndroid.saveText(name, data); return; }
  if (/LumenApp/.test(navigator.userAgent) && data instanceof Blob && !window.LumenAndroid?.saveBase64) { toast('This Android app is too old to save Word or zip files. Rebuild Quill.apk (Actions → Run workflow), or open Quill in your browser to export.', 8000); return; }
  if (window.LumenAndroid?.saveBase64 && data instanceof Blob) { const fr = new FileReader(); fr.onload = () => LumenAndroid.saveBase64(name, String(fr.result).split(',')[1], blob.type || 'application/octet-stream'); fr.readAsDataURL(blob); return; }
  const url = URL.createObjectURL(blob); const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 8000);
}
function buildMarkdown(p) {
  indexSources(); const ctx = noteCtx();
  let md = `# ${p.title}\n\n`;
  for (const s of p.sections) {
    md += `${'#'.repeat(Math.min(3, s.level + 1))} ${s.title}\n\n`;
    for (const b of parseBlocks(getDraft(p.id, s.id).text)) {
      if (b.type === 'img') { md += b.text + '\n\n'; continue; }
      const inl = parseInline(b.text).map(t => t.t === 'cite' ? `[^${ctx.add(t.key, t.page)}]` : (t.b ? '**' : '') + (t.i ? '*' : '') + t.s + (t.i ? '*' : '') + (t.b ? '**' : '')).join('');
      md += (b.type === 'quote' ? '> ' : b.type === 'h' ? '#### ' : '') + inl + '\n\n';
    }
  }
  if (ctx.cited.size) md += `## Bibliography\n\n${bibFor(ctx.cited).map(htmlToMd).join('\n\n')}\n\n`;
  md += ctx.notes.map((n, i) => `[^${i + 1}]: ${htmlToMd(n)}`).join('\n') + '\n';
  return md;
}
/* Word (.docx) with real footnotes */
const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
const run = (t, b, i) => `<w:r>${b || i ? `<w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${xe(t)}</w:t></w:r>`;
const htmlRuns = h => { let it = false; return h.split(/(<i>|<\/i>)/).map(x => x === '<i>' ? (it = true, '') : x === '</i>' ? (it = false, '') : x ? run(htmlToText(x), false, it) : '').join(''); };
const para = (style, runs, extra = '') => `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${extra}</w:pPr>${runs}</w:p>`;
async function buildDocx(p) {
  await loadScript(CDN_JSZIP); indexSources();
  const ctx = noteCtx(); let body = para('Title', run(p.title)); const figs = [];
  for (const s of p.sections) {
    body += para(s.level > 1 ? 'Heading2' : 'Heading1', run(s.title));
    for (const b of parseBlocks(getDraft(p.id, s.id).text)) {
      if (b.type === 'img') { body += await docxFigure(b, figs); continue; }
      const runs = parseInline(b.text).map(t => t.t === 'cite' ? `<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="${ctx.add(t.key, t.page)}"/></w:r>` : run(t.s, t.b, t.i)).join('');
      body += para(b.type === 'quote' ? 'Quote' : b.type === 'h' ? 'Heading3' : null, runs);
    }
  }
  if (ctx.cited.size) { body += `<w:p><w:r><w:br w:type="page"/></w:r></w:p>` + para('Heading1', run('Bibliography')); for (const e of bibFor(ctx.cited)) body += para('Bibliography', htmlRuns(e)); }
  body += '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr>';
  const foot = ctx.notes.map((n, i) => `<w:footnote w:id="${i + 1}"><w:p><w:pPr><w:pStyle w:val="FootnoteText"/></w:pPr><w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteRef/></w:r><w:r><w:t xml:space="preserve"> </w:t></w:r>${htmlRuns(n)}</w:p></w:footnote>`).join('');
  const st = (id, name, ppr, rpr, type = 'paragraph', extra = '') => `<w:style w:type="${type}"${id === 'Normal' ? ' w:default="1"' : ''} w:styleId="${id}"><w:name w:val="${name}"/>${type === 'paragraph' && id !== 'Normal' ? '<w:basedOn w:val="Normal"/>' : ''}${extra}${ppr ? `<w:pPr>${ppr}</w:pPr>` : ''}${rpr ? `<w:rPr>${rpr}</w:rPr>` : ''}</w:style>`;
  const zip = new JSZip();
  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footnotes.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footnotes+xml"/></Types>`);
  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes" Target="footnotes.xml"/>${figs.map(f => `<Relationship Id="${f.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${f.name}"/>`).join('')}</Relationships>`);
  for (const f of figs) zip.file('word/media/' + f.name, f.buf);
  zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}</w:body></w:document>`);
  zip.file('word/settings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings ${W}><w:footnotePr><w:footnote w:id="-1"/><w:footnote w:id="0"/></w:footnotePr></w:settings>`);
  zip.file('word/footnotes.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:footnotes ${W}><w:footnote w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:footnote><w:footnote w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:footnote>${foot}</w:footnotes>`);
  zip.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
    st('Normal', 'Normal', '<w:ind w:firstLine="720"/>', '', 'paragraph', '<w:qFormat/>') +
    st('Title', 'Title', '<w:spacing w:after="480"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="36"/>', 'paragraph', '<w:next w:val="Normal"/><w:qFormat/>') +
    st('Heading1', 'heading 1', '<w:keepNext/><w:spacing w:before="480" w:after="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="28"/>', 'paragraph', '<w:next w:val="Normal"/><w:qFormat/>') +
    st('Heading2', 'heading 2', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:ind w:firstLine="0"/><w:outlineLvl w:val="1"/>', '<w:b/><w:sz w:val="24"/>', 'paragraph', '<w:next w:val="Normal"/><w:qFormat/>') +
    st('Heading3', 'heading 3', '<w:keepNext/><w:spacing w:before="240" w:after="0"/><w:ind w:firstLine="0"/><w:outlineLvl w:val="2"/>', '<w:b/><w:i/>', 'paragraph', '<w:next w:val="Normal"/><w:qFormat/>') +
    st('Quote', 'Block Quote', '<w:spacing w:before="0" w:after="240" w:line="240" w:lineRule="auto"/><w:ind w:left="720" w:firstLine="0"/>', '') +
    st('Caption', 'caption', '<w:spacing w:after="240" w:line="240" w:lineRule="auto"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '<w:i/><w:sz w:val="20"/>') +
    st('Figure', 'Figure', '<w:spacing w:before="240" w:after="60" w:line="240" w:lineRule="auto"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '') +
    st('Bibliography', 'Bibliography', '<w:spacing w:after="240" w:line="240" w:lineRule="auto"/><w:ind w:left="720" w:hanging="720"/>', '') +
    st('FootnoteText', 'footnote text', '<w:spacing w:after="120" w:line="240" w:lineRule="auto"/><w:ind w:firstLine="360"/>', '<w:sz w:val="20"/><w:szCs w:val="20"/>') +
    st('FootnoteReference', 'footnote reference', '', '<w:vertAlign w:val="superscript"/>', 'character') + `</w:styles>`);
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const CDN_JSZIP = 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
const loadedS = {};
function loadScript(src) { return loadedS[src] || (loadedS[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete loadedS[src]; rej(new Error('Could not load the export engine. Check your connection.')); }; document.head.appendChild(s); })); }

/* ════════ sheet ════════ */
function sheet(html) { $('#sheet').innerHTML = `<button class="ib x" data-close aria-label="Close">${svgIcon('close')}</button>` + html; $('#modal').hidden = false; $('#sheet').scrollTop = 0; }
function closeSheet() { $('#modal').hidden = true; $('#sheet').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeSheet(); });

/* ════════ actions ════════ */
const annFrom = el => { const c = el.closest('.ann'); return c ? { path: c.dataset.b, a: LIB.books[c.dataset.b]?.anns.find(x => x.id === c.dataset.id) } : {}; };
const curProj = () => projById(UI.pid);
const ACT = {
  chkupd: () => checkUpdate(true),
  reloadapp: () => reloadApp(),
  showpage: el => { const { path, a } = annFrom(el); if (!path) return; if (path.startsWith('media/')) return openMedia(path.slice(6), a?.t ?? a?.loc?.p); openReader(path, a?.id); },
  openbook: el => el.dataset.path.startsWith('media/') ? openMedia(el.dataset.path.slice(6)) : openReader(el.dataset.path),
  refresh: () => { toast('Refreshing…', 1200); loadAll(); },
  settings: openSettings,
  srcst: el => { UI.srcStatus = el.dataset.v; render(); },
  srcnotes: el => { const s = SRCMAP.get(el.closest('[data-sid]').dataset.sid); sheet(`<h3>${esc(s.title)}</h3><div class="cite">${chicagoBib(s.src, s.title)}</div>${s.anns.map(a => annCard(s.path, a)).join('')}`); },
  copybib: el => { const s = SRCMAP.get(el.closest('[data-sid]').dataset.sid); copyRich(chicagoBib(s.src, s.title), 'Bibliography entry copied'); },
  addsrc: () => { sheet(`<h3>New source</h3><p class="hint">For readings you don’t keep as a file: journal articles, chapters, websites, theses.</p>${srcForm({})}<div class="acts"><button class="btn" data-act="savesrc">Save source</button></div>`); $('#sheet').dataset.src = ''; },
  editsrc: el => { const s = SRCMAP.get(el.closest('[data-sid]').dataset.sid); sheet(`<h3>Edit source</h3>${srcForm(s.src)}<label>Reading status</label><div class="seg wrap" id="sSt">${Object.entries(STATUS).map(([k, v]) => `<button data-act="segpick" data-v="${k}" class="${(s.src.status || 'toread') === k ? 'on' : ''}">${v}</button>`).join('')}</div><div class="acts"><button class="btn danger" data-act="delsrc">Delete</button><span class="spacer"></span><button class="btn" data-act="savesrc">Save source</button></div>`); $('#sheet').dataset.src = s.src.id; },
  srctype: el => { $$('#sType button').forEach(b => b.classList.toggle('on', b === el)); srcTypeVis(); $('#sPrev').innerHTML = chicagoBib(readSrcForm()); },
  lookup: async el => { el.disabled = true; try { fillSrcForm(await lookupId($('#sLook').value)); toast('Filled in. Check the details, then save.'); } catch (e) { toast(e.message, 4000); } el.disabled = false; },
  savesrc: () => {
    const f = readSrcForm(); if (!f.title) return toast('Add a title');
    const id = $('#sheet').dataset.src; let s = ST.sources.find(x => x.id === id);
    if (!s) { s = { id: uid(), status: 'toread' }; ST.sources.push(s); }
    Object.assign(s, f, { status: $('#sSt .on')?.dataset.v || s.status, updated: Date.now() }); saveState(); closeSheet(); toast('Source saved ✦'); render();
  },
  delsrc: () => { const s = ST.sources.find(x => x.id === $('#sheet').dataset.src); if (s) { s.deleted = true; s.updated = Date.now(); for (const p of ST.projects) if (Array.isArray(p.srcs) && p.srcs.includes('x:' + s.id)) { p.srcs = p.srcs.filter(x => x !== 'x:' + s.id); p.updated = Date.now(); } saveState(); indexSources(); } closeSheet(); render(); },
  annbib: () => {
    indexSources();
    const md = `# Annotated bibliography\n\n` + SRCS.map(s => { const sums = s.anns.filter(a => ['summary', 'para', 'idea'].includes(ntOf(a)) && a.note).map(a => `- ${a.note}${pageOf(a) ? ` (${pageOf(a)})` : ''}`);
      return `${htmlToMd(chicagoBib(s.src, s.title))}\n\n${sums.length ? sums.join('\n') : '_No summary yet. Add a Summary note in Lumen._'}\n`; }).join('\n');
    download('Annotated bibliography.md', md);
  },
  showdone: () => { UI.showDone = !UI.showDone; render(); },
  ikind: el => { UI.inboxKind = el.dataset.v || null; render(); },
  done: el => { const { path, a } = annFrom(el); if (!a) return; markDone(path, a.id); toast('Processed ✓'); render(); },
  mkidea: el => {
    const { path, a } = annFrom(el); if (!a) return; closeSheet();
    const t = ntOf(a); openIdea({ id: '', title: '', body: ['para', 'idea', 'summary', 'counter', 'question'].includes(t) ? (a.note || '') : '', tags: a.tags || [], refs: [{ t: 'a', b: path, id: a.id }] });
  },
  tosec: el => {
    const { path, a } = annFrom(el); if (!a) return;
    if (!projects().length) return toast('Create a project first (Projects → New project)', 4000);
    sheet(`<h3>File under a section</h3>${annCard(path, a, '')}<label for="toSec">Section</label><select class="sel" id="toSec">${sectionOptions()}</select><div class="acts"><button class="btn" data-act="tosecgo">File it</button></div>`);
    $('#sheet').dataset.ref = JSON.stringify({ t: 'a', b: path, id: a.id });
  },
  tosecgo: () => { const v = $('#toSec').value; if (!v) return toast('Choose a section'); attachCard(v, JSON.parse($('#sheet').dataset.ref)); closeSheet(); render(); },
  newidea: () => openIdea(null),
  openidea: el => openIdea(ST.ideas.find(x => x.id === el.dataset.id)),
  golink: (el, e) => { e.stopPropagation(); const i = ideaByTitle(el.dataset.t); if (i) openIdea(i); else openIdea({ id: '', title: el.dataset.t, body: '', tags: [], refs: [] }); },
  saveidea: saveIdea,
  delidea: () => { const i = ST.ideas.find(x => x.id === $('#sheet').dataset.idea); if (i) { i.deleted = true; i.updated = Date.now(); saveState(); } closeSheet(); render(); },
  itag: el => { UI.ideaTag = UI.ideaTag === el.dataset.v ? null : el.dataset.v; render(); },
  mxmode: el => { UI.mxMode = el.dataset.v; render(); },
  mxtag: el => { const t = el.dataset.v, k = mxScope().key, cur = (UI.mxTags || []).filter(x => x !== '\u0000none'); UI.mxTagsBy[k] = cur.includes(t) ? cur.filter(x => x !== t) : [...cur, t]; if (!UI.mxTagsBy[k].length) UI.mxTagsBy[k] = ['\u0000none']; render(); },
  mxadd: () => { const M = mxScope(); if (M.p) srcPicker(M.p); },
  spsave2: () => { const p = projById($('#sheet').pid); const on = $$('#spL input:checked').map(i => i.value); const keepHidden = (p.srcs || []).filter(x => !SRCMAP.has(x)); p.srcs = [...new Set([...on, ...keepHidden])]; touchProj(p); closeSheet(); render(); toast(`${p.title}: ${on.length} source${on.length === 1 ? '' : 's'} ✦`); },
  mxrm: el => { if (!armed(el, 'Tap again to remove')) return; const M = mxScope(); if (!M.p) return; M.p.srcs = (M.p.srcs || []).filter(x => x !== el.dataset.sid); touchProj(M.p); render(); toast('Removed from this work’s matrix. The source and your notes are still in your library.', 4500); },
  mxcombo: () => { const ps = projects(), cur = UI.mxScope?.t === 'combo' ? UI.mxScope.pids : [];
    sheet(`<h3>Combine works</h3><p class="hint">Choose two or more works to see one matrix with all their sources. This only changes what you’re viewing — each work keeps its own separate matrix.</p>
      ${ps.map(p => `<label class="chk spitem"><input type="checkbox" value="${p.id}" ${cur.includes(p.id) ? 'checked' : ''}> <span><b>${esc(p.title)}</b> <small class="hint">${projSrcs(p).length} sources</small></span></label>`).join('') || '<p class="hint">No works yet.</p>'}
      <div class="acts"><button class="btn" data-act="mxcombo2">Show combined matrix</button></div>`); },
  mxcombo2: () => { const pids = $$('#sheet input:checked').map(i => i.value); if (pids.length < 2) return toast('Pick at least two works'); UI.mxScope = { t: 'combo', pids }; closeSheet(); render(); },
  srcwork: el => { const sid = el.closest('[data-sid]').dataset.sid, ps = projects(); if (!ps.length) return toast('Create a work first');
    sheet(`<h3>Add to works</h3><p class="hint">The source appears in the matrix of each work you tick.</p>${ps.map(p => `<label class="chk spitem"><input type="checkbox" value="${p.id}" ${projSrcs(p).includes(sid) ? 'checked' : ''}> <span><b>${esc(p.title)}</b></span></label>`).join('')}<div class="acts"><button class="btn" data-act="srcwork2">Save</button></div>`); $('#sheet').sid = sid; },
  srcwork2: () => { const sid = $('#sheet').sid, on = new Set($$('#sheet input:checked').map(i => i.value)); for (const p of projects()) { const has = projSrcs(p).includes(sid); if (on.has(p.id) && !has) addSrcToProj(p, sid); if (!on.has(p.id) && has) { p.srcs = p.srcs.filter(x => x !== sid); touchProj(p); } } closeSheet(); render(); toast('Saved ✦'); },
  anncopy: el => { const card = el.closest('.ann'), b = LIB.books[card.dataset.b], a = b?.anns.find(x => String(x.id) === card.dataset.id); if (!a) return; const w = el.dataset.v;
    const ref = htmlToText(shortCite('b:' + b.path, pageOf(a)) || '').replace(/\.$/, ''); const txt = w === 'text' ? a.text : w === 'note' ? a.note : [a.text && `“${a.text}”`, a.note && `— ${a.note}`, ref && `(${ref})`].filter(Boolean).join('\n');
    copyPlainQ(txt, w === 'both' ? 'Highlight and note copied' : w === 'text' ? 'Highlight copied' : 'Note copied'); },
  mxcell: el => { const s = SRCMAP.get(el.dataset.sid), c = el.dataset.c; sheet(`<h3>${esc(s.title)} · ${esc(UI.mxMode === 'kinds' ? NT[c].label : '#' + c)}</h3>${s.anns.filter(a => mxHas(a, c)).map(a => annCard(s.path, a)).join('')}`); },
  mxcol: el => {
    const c = el.dataset.c, { groups, md } = synthesisScaffold(c);
    sheet(`<h3>Synthesis · ${esc(UI.mxMode === 'kinds' ? NT[c].label : '#' + c)}</h3><p class="hint">${groups.length} source${groups.length === 1 ? '' : 's'} speak to this theme. The scaffold lists each one with its citation; write the synthesis on top: where they agree, where they clash, and what nobody has addressed.</p>
      ${groups.length <= 1 ? '<div class="warn">Only one source or none: this may be a gap in the literature, or a sign to read more here.</div>' : ''}
      <textarea id="scaf" style="min-height:220px">${esc(md)}</textarea>
      <label for="scafSec">Add to a section draft</label><select class="sel" id="scafSec">${sectionOptions()}</select>
      <div class="acts"><button class="btn ghost" data-act="scafcopy">Copy</button><button class="btn" data-act="scafadd">Add to draft</button></div>`);
  },
  scafcopy: () => { navigator.clipboard?.writeText($('#scaf').value).then(() => toast('Copied ✦'), () => toast('Could not copy')); },
  scafadd: () => { const v = $('#scafSec').value; if (!v) return toast('Choose a section'); const [pid, sid] = v.split('|'); const d = getDraft(pid, sid); setDraft(pid, sid, (d.text ? d.text.trimEnd() + '\n\n' : '') + $('#scaf').value); closeSheet(); toast('Added to the draft ✦'); },
  newproj: () => {
    const groups = KIND_GROUPS;
    sheet(`<h3>New work</h3><label for="npT">Working title</label><input type="text" id="npT" placeholder="e.g. Memory and Nation in Philippine Fiction">
      ${groups.map(g => `<label>${g}</label><div class="seg wrap">${Object.entries(KINDS).filter(([, k]) => k.group === g).map(([id, k]) => `<button data-act="kindpick" data-v="${id}"><span style="font-family:var(--glyph);font-size:15px;margin-right:5px">${k.g}</span>${k.label}</button>`).join('')}</div>`).join('')}
      <div id="npCustom" hidden><label for="npCL">Name of this form</label><input type="text" id="npCL" placeholder="e.g. Ritual handbook, Cookbook, Field guide"><label for="npCS">Its parts — one per line</label><textarea id="npCS" style="min-height:110px" placeholder="Introduction\nPart one\nPart two\nAppendix"></textarea></div>
      <label for="npA">Central argument or purpose <span style="opacity:.7">(1–3 sentences, revise freely)</span></label><textarea id="npA" style="min-height:80px" placeholder="What will this project show?"></textarea>
      <div class="acts"><button class="btn" data-act="createproj">Create</button></div>`);
  },
  kindpick: el => { $$('#sheet [data-act=kindpick]').forEach(b => b.classList.toggle('on', b === el)); const k = KINDS[el.dataset.v]; $('#npA').placeholder = k.arg; $('#npCustom').hidden = el.dataset.v !== 'custom'; },
  createproj: () => {
    const k = $('#sheet [data-act=kindpick].on')?.dataset.v; const t = $('#npT').value.trim();
    if (!t) return toast('Give it a working title'); if (!k) return toast('Choose a kind of project');
    if (k === 'custom' && !$('#npCS').value.trim()) return toast('List the parts of your form, one per line');
    const p = newProject(t, k, $('#npA').value.trim());
    if (k === 'custom') { p.customLabel = $('#npCL').value.trim(); p.sections = $('#npCS').value.split('\n').map(x => x.trim()).filter(Boolean).map(x => ({ id: uid(), title: x.replace(/^[-*]\s*/, ''), level: /^[-*]\s/.test(x) ? 2 : 1, hint: '', goal: 0, status: 'todo', summary: '', cards: [] })); }
    const from = $('#sheet').fromRef; if (from) p.materials = [{ ref: from, note: 'Started from this' }];
    touchProj(p); UI.view = 'projects'; UI.pid = p.id; UI.ptab = 'outline'; closeSheet(); render();
  },
  openproj: el => { UI.pid = el.dataset.id; UI.ptab = 'outline'; render(); },
  closeproj: () => { UI.pid = null; render(); },
  editproj: () => { const p = curProj(); sheet(`<h3>Project</h3><label for="epT">Title</label><input type="text" id="epT" value="${esc(p.title)}"><div class="acts"><button class="btn danger" data-act="delproj">Delete project</button><span class="spacer"></span><button class="btn" data-act="saveproj">Save</button></div>`); },
  saveproj: () => { const p = curProj(); p.title = $('#epT').value.trim() || p.title; touchProj(p); closeSheet(); render(); },
  delproj: el => { if (!el.dataset.armed) { el.dataset.armed = 1; el.textContent = 'Tap again to delete'; return; } const p = curProj(); p.deleted = true; touchProj(p); UI.pid = null; closeSheet(); render(); },
  ptab: el => { UI.ptab = el.dataset.v; render(); },
  secup: el => moveSec(el, -1), secdown: el => moveSec(el, 1),
  secedit: el => { const p = curProj(); secSheet(p, p.sections.find(s => s.id === el.closest('[data-sec]').dataset.sec)); },
  secwrite: el => { UI.sid = el.closest('[data-sec]').dataset.sec; UI.ptab = 'write'; render(); },
  addsec: () => { const p = curProj(); const s = { id: uid(), title: 'New section', level: 1, hint: '', goal: 2000, status: 'todo', summary: '', cards: [] }; p.sections.push(s); touchProj(p); render(); secSheet(p, s); },
  segpick: el => { $$('button', el.parentElement).forEach(b => b.classList.toggle('on', b === el)); },
  savesec: () => {
    const p = projById($('#sheet').dataset.pid), s = p.sections.find(x => x.id === $('#sheet').dataset.sid);
    Object.assign(s, { title: $('#sxT').value.trim() || s.title, summary: $('#sxS').value.trim(), level: +($('#sxL .on')?.dataset.v || 1), goal: +$('#sxG').value || 0, status: $('#sxSt .on')?.dataset.v || s.status });
    touchProj(p); closeSheet(); render();
  },
  delsec: el => { if (!el.dataset.armed) { el.dataset.armed = 1; el.textContent = 'Tap again to delete'; return; } const p = projById($('#sheet').dataset.pid); p.sections = p.sections.filter(x => x.id !== $('#sheet').dataset.sid); touchProj(p); closeSheet(); render(); },
  uncard: el => { const p = projById($('#sheet').dataset.pid), s = p.sections.find(x => x.id === $('#sheet').dataset.sid); s.cards.splice(+el.dataset.ix, 1); touchProj(p); secSheet(p, s); },
  wmode: el => { UI.mode = el.dataset.v; render(); },
  session: toggleSession,
  fmt: el => {
    const ta = $('#draft'), v = el.dataset.v, a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b);
    if (v === '> ') { const ls = ta.value.lastIndexOf('\n', a - 1) + 1; ta.setRangeText('> ', ls, ls, 'end'); } else ta.setRangeText(v + (sel || 'text') + v, a, b, 'select');
    ta.focus(); ta.dispatchEvent(new Event('input'));
  },
  cite: () => {
    const ta = $('#draft'); if (ta) { CITE_POS = [ta.selectionStart, ta.selectionEnd]; }
    sheet(`<h3>Insert citation</h3><label class="field">${svgIcon('search')}<input id="ciQ" placeholder="Search sources…"></label><div id="ciList"></div>
      <label for="ciP">Page(s)</label><input type="text" id="ciP" placeholder="e.g. 42 or 42–45">`);
    const draw = () => { const q = $('#ciQ').value.toLowerCase(); $('#ciList').innerHTML = SRCS.filter(s => !q || [s.title, ...(s.src.authors || []).map(CH.full)].join(' ').toLowerCase().includes(q)).slice(0, 40).map(s => `<button class="card" style="display:block;width:100%;text-align:left" data-act="citego" data-sid="${esc(s.sid)}"><div class="cite" style="border:0;padding:0;background:none">${chicagoBib(s.src, s.title)}</div></button>`).join('') || '<div class="hint">No matching sources.</div>'; };
    $('#ciQ').oninput = draw; draw();
  },
  citego: el => { const pg = $('#ciP').value.trim(); const str = `[@${keyFor(el.dataset.sid)}${pg ? ', ' + pg : ''}]`; closeSheet(); const ta = $('#draft'); if (ta && CITE_POS) ta.setSelectionRange(...CITE_POS); insertAtCursor(str); },
  cardsheet: () => { const s = secById(UI.pid, UI.sid); const ta = $('#draft'); if (ta) CITE_POS = [ta.selectionStart, ta.selectionEnd]; sheet(`<h3>Cards · ${esc(s.title)}</h3>${cardsHTML(s)}`); },
  insert: el => { const s = secById(UI.pid, UI.sid); const r = getRef(s.cards[+el.dataset.ix]); if (!r) return; const str = cardText(r);
    const fromSheet = !$('#modal').hidden; if (fromSheet) closeSheet(); const ta = $('#draft'); if (ta && fromSheet && CITE_POS) ta.setSelectionRange(...CITE_POS); insertAtCursor(str); },
  jump: el => { const ta = $('#draft'), off = +el.dataset.off; ta.focus(); ta.setSelectionRange(off, off); ta.scrollTop = Math.max(0, off / Math.max(1, ta.value.length) * ta.scrollHeight - 60); },
  mstoggle: el => { const p = curProj(), m = p.plan.find(x => x.id === el.dataset.id); m.done = m.done ? 0 : Date.now(); touchProj(p); render(); },
  msadd: () => { const t = $('#msNew').value.trim(); if (!t) return; const p = curProj(); p.plan.push({ id: uid(), title: t, done: 0 }); touchProj(p); render(); },
  report: () => {
    const p = curProj(), wk = live(ST.sessions).filter(x => x.pid === p.id && x.date >= Date.now() - 7 * 86400000);
    const txt = `Progress report: ${p.title}\nWeek ending ${new Date().toLocaleDateString()}\n\nWriting time: ${wk.reduce((n, x) => n + x.minutes, 0)} minutes in ${wk.length} session(s) (goal ${p.weeklyGoal})\nWords added: ${wk.reduce((n, x) => n + x.words, 0)}\nManuscript: ${projWords(p).toLocaleString()} words\n\nSections:\n${p.sections.map(s => `- ${s.title}: ${{ todo: 'not started', drafting: 'drafting', revising: 'revising', done: 'done' }[s.status]} (${secWords(p.id, s.id)} words)`).join('\n')}\n\nMilestones done: ${p.plan.filter(m => m.done).map(m => m.title).join('; ') || 'none yet'}\nNext: ${p.plan.find(m => !m.done)?.title || '—'}`;
    navigator.clipboard?.writeText(txt).then(() => toast('Report copied. Paste it into a message ✦'), () => download('Progress report.txt', txt, 'text/plain'));
  },
  fbnew: () => fbSheet(curProj()),
  fbedit: el => fbSheet(curProj(), curProj().feedback.find(f => f.id === el.dataset.id)),
  fbsave: () => {
    const p = curProj(), id = $('#sheet').dataset.fid; let f = p.feedback.find(x => x.id === id);
    if (!f) { f = { id: uid() }; p.feedback.push(f); }
    Object.assign(f, { from: $('#fFrom').value.trim(), sid: $('#fSec').value, comment: $('#fCom').value.trim(), response: $('#fRes').value.trim(), status: $('#fSt .on')?.dataset.v || 'open', updated: Date.now() });
    touchProj(p); closeSheet(); render();
  },
  fbdel: () => { const p = curProj(), f = p.feedback.find(x => x.id === $('#sheet').dataset.fid); if (f) { f.deleted = true; touchProj(p); } closeSheet(); render(); },
  fbexport: () => { const p = curProj(); download(`${slug(p.title)} — response to reviewers.md`, `# Response to reviewers\n\n**${p.title}**\n\nThank you for the careful reading. Each comment is answered below.\n\n` + live(p.feedback).map((f, i) => `## ${i + 1}. ${f.from || 'Comment'}${f.sid ? ' (' + (secById(p.id, f.sid)?.title || '') + ')' : ''}\n\n> ${f.comment.replace(/\n/g, '\n> ')}\n\n**Response:** ${f.response || '_to do_'}\n`).join('\n')); },
  docx: async () => { const p = curProj(); setBusy('Binding the manuscript…'); try { download(`${slug(p.title)}.docx`, await buildDocx(p)); toast('Word document ready ✦'); } catch (e) { toast(e.message, 5000); } finally { setBusy(null); } },
  mdexp: () => { const p = curProj(); download(`${slug(p.title)}.md`, buildMarkdown(p)); },
  bibexp: () => { const p = curProj(); const md = buildMarkdown(p); const bib = md.split('## Bibliography\n\n')[1]?.split('\n[^')[0] || ''; download(`${slug(p.title)} — bibliography.md`, '# Bibliography\n\n' + bib); },
  bibcopy: () => { const p = curProj(); indexSources(); const ctx = noteCtx(); p.sections.forEach(s => parseBlocks(getDraft(p.id, s.id).text).forEach(b => parseInline(b.text).forEach(t => t.t === 'cite' && ctx.add(t.key, t.page)))); copyRich(bibFor(ctx.cited).join('<br><br>'), 'Bibliography copied'); },
  tocexp: () => { const p = curProj(); download(`${slug(p.title)} — annotated TOC.md`, `# ${p.title}\n\n**Argument.** ${p.argument || '_State the argument in the Outline tab._'}\n\n## Annotated table of contents\n\n` + p.sections.map(s => `${s.level > 1 ? '###' : '###'} ${s.title}\n\n${s.summary || '_Summary to write._'}\n`).join('\n')); }
};
let CITE_POS = null;
function moveSec(el, dir) { const p = curProj(), i = p.sections.findIndex(s => s.id === el.closest('[data-sec]').dataset.sec), j = i + dir; if (j < 0 || j >= p.sections.length) return; [p.sections[i], p.sections[j]] = [p.sections[j], p.sections[i]]; touchProj(p); render(); }

document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]'); if (go) { UI.view = go.dataset.go; if (UI.view !== 'projects') {} render(); $('#view').scrollTop = 0; return; }
  const el = e.target.closest('[data-act]'); if (el && ACT[el.dataset.act]) { if (el.tagName !== 'A') e.preventDefault(); ACT[el.dataset.act](el, e); }
});
document.addEventListener('input', debounce(e => {
  const k = e.target.dataset?.in; if (k) { UI[k] = e.target.value; const pos = e.target.selectionStart; render(); const el = $(`[data-in="${k}"]`); if (el) { el.focus(); el.setSelectionRange(pos, pos); } return; }
  const pin = e.target.dataset?.pin; if (pin) { const p = curProj(); if (!p) return; p[pin] = pin === 'weeklyGoal' ? Math.max(30, +e.target.value || 30) : e.target.value; touchProj(p); }
  if (e.target.closest('#sheet') && $('#sPrev') && $('#sType')) $('#sPrev').innerHTML = chicagoBib(readSrcForm());
}, 350));
;(window.__q = window.__q || []).push('q2');
