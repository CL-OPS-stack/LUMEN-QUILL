'use strict';
/* ════════ media: websites, videos, podcasts ════════ */
const MKIND = { web: { g: '網', label: 'Website' }, video: { g: '影', label: 'Video' }, podcast: { g: '聲', label: 'Podcast' } };
const mkindOf = s => s?.type === 'video' ? 'video' : s?.type === 'podcast' ? 'podcast' : 'web';
const mediaItems = () => Object.values(LIB.books).filter(b => b.path.startsWith('media/') && b.source && !b.source.removed).sort((a, b) => (b.source?.added || 0) - (a.source?.added || 0));
const mdocKey = id => 'lumen.doc.media/' + id;
const mnotesPath = id => `${clean(CFG.notesDir) || 'annotations'}/media__${id}.json`;
const getMdoc = id => Object.assign({ annotations: [], source: null, sha: null, dirty: false }, LS.get(mdocKey(id), {}));
function saveMdoc(id, d) {
  d.dirty = true; LS.set(mdocKey(id), d); syncLocalLumen();
  if (!canWrite()) { setSync('local', 'Saved on this device'); return; }
  setSync('pending'); (saveMdoc.t ||= {}); clearTimeout(saveMdoc.t[id]); saveMdoc.t[id] = setTimeout(() => pushMdoc(id), 2500);
}
async function pushMdoc(id, retry = true) {
  const d = getMdoc(id), path = mnotesPath(id); if (!canWrite()) return;
  setSync('syncing', 'Saving media notes…');
  try {
    const payload = { app: 'lumen-quill', version: 2, book: 'media/' + id, title: d.source?.title || '', updated: Date.now(), source: d.source, progress: d.progress || {}, annotations: d.annotations };
    const r = await GH.put(path, utf8ToB64(JSON.stringify(payload, null, 1)), `notes: ${d.source?.title || id}`, d.sha || TREE.get(path) || undefined);
    const cur = getMdoc(id); cur.sha = r.content.sha; cur.dirty = false; LS.set(mdocKey(id), cur); TREE.set(path, cur.sha); LIB.files[path] = cur.sha; setSync('synced', 'Saved to GitHub');
  } catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) {
      try { const rem = await GH.getText(path); const cur = getMdoc(id);
        if (rem) { const rd = JSON.parse(rem.text); cur.annotations = mergeById(rd.annotations || [], cur.annotations); if (rd.source && (rd.source.updated || 0) > (cur.source?.updated || 0)) cur.source = rd.source; cur.sha = rem.sha; } else cur.sha = null;
        LS.set(mdocKey(id), cur); return pushMdoc(id, false); } catch {}
    }
    setSync('error', 'Not saved: ' + e.message); toast('Media notes kept on this device. ' + e.message, 4500);
  }
}
async function pullMdoc(id) {
  const path = mnotesPath(id), d = getMdoc(id), remote = TREE.get(path);
  if (!GH.ready() || !remote || remote === d.sha) return d;
  try { const r = await GH.getText(path); if (r) { const rd = JSON.parse(r.text); d.annotations = mergeById(d.annotations, rd.annotations || []); if (!d.source || (rd.source?.updated || 0) > (d.source.updated || 0)) d.source = rd.source; d.sha = r.sha; LS.set(mdocKey(id), d); syncLocalLumen(); } } catch {}
  return d;
}
const ytId = u => (String(u || '').match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})/) || [])[1];
const fmtT = sec => { sec = Math.max(0, Math.floor(sec || 0)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s2).padStart(2, '0'); };
const yearOf = d => (String(d || '').match(/\b(1[5-9]\d\d|20\d\d)\b/) || [''])[0];

/* Chicago for videos, podcasts and dated web pages */
const _cNote = chicagoNote, _cShort = chicagoShort, _cBib = chicagoBib;
const isMediaSrc = s => s && (s.type === 'video' || s.type === 'podcast' || (s.type === 'web' && s.date));
const mWhen = s => esc(s.date || s.year || '');
chicagoNote = function (s, page, fb) {
  if (!isMediaSrc(s)) return _cNote(s, page, fb);
  const b = srcBits(s, fb); let A = esc(CH.noteNames(b.names)); if (A && s.type === 'podcast') A += b.names.length > 1 ? ', hosts' : ', host';
  const at = page ? 'at ' + esc(page) : '';
  if (s.type === 'video') return endP(joinC([A, qt(b.T), mWhen(s), [esc(s.container || ''), 'video'].filter(Boolean).join(' '), esc(s.duration || ''), at, esc(s.url || '')]));
  if (s.type === 'podcast') return endP(joinC([A, qt(b.T), s.container ? it(s.container) : '', esc(s.publisher || ''), mWhen(s), 'podcast', esc(s.duration || ''), at, esc(s.url || '')]));
  return endP(joinC([A, qt(b.T), esc(s.container || ''), mWhen(s), esc(s.url || '')]));
};
chicagoShort = function (s, page, fb) {
  if (!isMediaSrc(s)) return _cShort(s, page, fb);
  const b = srcBits(s, fb); return endP(joinC([esc(CH.shortNames(b.names)), qt(b.shortT), page ? (s.type === 'web' ? esc(page) : 'at ' + esc(page)) : '']));
};
chicagoBib = function (s, fb) {
  if (!isMediaSrc(s)) return _cBib(s, fb);
  const b = srcBits(s, fb); let A = esc(CH.bibNames(b.names)); if (A && s.type === 'podcast') A += b.names.length > 1 ? ', hosts' : ', host';
  if (s.type === 'video') return endP(joinP([A, qt(b.T), mWhen(s), [[esc(s.container || ''), 'video'].filter(Boolean).join(' '), esc(s.duration || '')].filter(Boolean).join(', '), esc(s.url || '')]));
  if (s.type === 'podcast') return endP(joinP([A, qt(b.T), s.container ? it(s.container) : '', [esc(s.publisher || ''), mWhen(s)].filter(Boolean).join(', '), ['Podcast', esc(s.duration || '')].filter(Boolean).join(', '), esc(s.url || '')]));
  return endP(joinP([A, qt(b.T), esc(s.container || ''), mWhen(s), esc(s.url || '')]));
};

/* the Media stage */
let MEDIA = { id: null, yt: null, el: null, kind: null, at: 0, nt: 'quote', webP: null, quote: '' };
function stopMedia() { try { MEDIA.yt?.destroy?.(); } catch {} try { MEDIA.el?.pause?.(); } catch {} if (MEDIA.blobUrl) URL.revokeObjectURL(MEDIA.blobUrl); MEDIA = { id: null, yt: null, el: null, kind: null, at: 0, nt: MEDIA.nt || 'quote', webP: null, quote: '' }; $('#mHl')?.remove(); }
const curT = () => { try { return MEDIA.yt ? MEDIA.yt.getCurrentTime() : MEDIA.el ? MEDIA.el.currentTime : 0; } catch { return 0; } };
function seekTo(t) { try { if (MEDIA.yt) { MEDIA.yt.seekTo(t, true); MEDIA.yt.playVideo?.(); } else if (MEDIA.el) { MEDIA.el.currentTime = t; MEDIA.el.play?.().catch(() => {}); } } catch {} }
function pauseMedia() { try { MEDIA.yt ? MEDIA.yt.pauseVideo() : MEDIA.el?.pause(); } catch {} }
function openMedia(id, t) { UI.view = 'media'; UI.mid = id; MEDIA.seekOnLoad = t; if (!$('#modal').hidden) closeSheet(); render(); }
function viewMedia() {
  if (UI.mid && !LIB.books['media/' + UI.mid]) UI.mid = null;
  if (!UI.mid) {
    if (MEDIA.id) stopMedia();
    const all = mediaItems(), list = all.filter(b => !UI.mkind || mkindOf(b.source) === UI.mkind);
    V(`<div class="vh"><h2>Media</h2><span class="sub">websites, videos &amp; podcasts</span><span class="spacer"></span><button class="btn sm" data-act="madd">+ Add</button></div>
      <p class="lead">Watch, listen and read the web like a scholar: every note is stamped with the <b>time</b> (or passage), cited in Chicago style, and flows into your Inbox, Matrix and drafts.</p>
      <div class="chips"><button class="chip ${!UI.mkind ? 'on' : ''}" data-act="mkindf" data-v="">All</button>${Object.entries(MKIND).map(([k, v]) => `<button class="chip ${UI.mkind === k ? 'on' : ''}" data-act="mkindf" data-v="${k}"><span class="g">${v.g}</span>${v.label}s<span class="n">${all.filter(b => mkindOf(b.source) === k).length}</span></button>`).join('')}</div>
      ${list.length ? `<div class="mgrid">${list.map(b => { const s = b.source, k = mkindOf(s), n = (b.anns || []).length;
        return `<div class="card mcard" data-act="mopen" data-id="${esc(b.path.slice(6))}"><span class="mseal">${MKIND[k].g}</span><div style="min-width:0"><div class="meta">${MKIND[k].label}${n ? ` · ${n} note${n > 1 ? 's' : ''}` : ''}</div>
          <h3 style="margin-top:4px">${esc(s.title || 'Untitled')}</h3><div class="hint">${esc([CH.shortNames(s.authors || []), s.container, s.date || s.year].filter(Boolean).join(' · '))}</div></div></div>`; }).join('')}</div>`
        : `<div class="empty"><b>觀</b>Nothing here yet. Add a YouTube link, a podcast episode or a web article.</div>`}`);
    return;
  }
  if (MEDIA.id === UI.mid && $('#mstage')) { renderMNotes(); return; }
  if (MEDIA.id) stopMedia();
  const id = UI.mid, b = LIB.books['media/' + id], s = b.source, k = mkindOf(s);
  MEDIA.id = id; MEDIA.kind = k;
  V(`<div class="vh"><button class="ib" data-act="mclose" aria-label="All media">${svgIcon('back')}</button>
      <div style="min-width:0;flex:1"><div class="meta">${MKIND[k].g} ${MKIND[k].label}${s.container ? ' · ' + esc(s.container) : ''}</div><h2 style="text-transform:none;letter-spacing:.02em;font-family:var(--serif);font-weight:600;font-size:22px;color:#fff3d2">${esc(s.title || 'Untitled')}</h2></div>
      ${s.url ? `<a class="btn ghost sm" href="${esc(s.url)}" target="_blank" rel="noopener">Original ↗</a>` : ''}<button class="btn ghost sm" data-act="medit">Details</button></div>
    <div class="mwrap"><div class="mstage" id="mstage">${k === 'web' ? '<article class="mtext" id="mtext"><p class="hint">Loading the text…</p></article>' : k === 'video' ? '<div class="mplay" id="mplay"><div class="empty" style="position:absolute;inset:0;display:grid;place-items:center">Loading…</div></div>' :
      `<div class="maudio"><span class="mseal">聲</span><div style="font-size:20px;font-weight:600;color:#fff3d2">${esc(s.title || '')}</div><div class="hint">${esc([CH.noteNames(s.authors || []), s.container].filter(Boolean).join(' · '))}</div><div id="mplay"></div>
       <div class="mctl"><button class="btn ghost sm" data-act="mskip" data-v="-15">−15s</button><button class="btn ghost sm" data-act="mskip" data-v="15">+15s</button>${[1, 1.25, 1.5, 2].map(r => `<button class="btn ghost sm" data-act="mrate" data-v="${r}">${r}×</button>`).join('')}</div></div>`}
      ${k !== 'web' ? `<div class="hint">Tip: tap <b>Note at now</b> while it plays. Notes keep the exact time, and tapping a time jumps back to it.</div>` : `<div class="hint">Select a passage to highlight it and add a note.</div>`}</div>
      <aside class="mnotes" id="mnotes"></aside></div>`);
  renderMNotes(true); mountMedia(b); mountTranscript(id, k);
}
async function mountMedia(b) {
  const id = b.path.slice(6), s = b.source, k = mkindOf(s), my = MEDIA;
  await pullMdoc(id);
  if (k === 'web') {
    let text = LS.get('quill.mtext.' + id, null);
    if (text == null && GH.ready()) { try { const r = await GH.getText(`media/${id}.md`); if (r) { text = r.text; LS.set('quill.mtext.' + id, text); } } catch {} }
    if (MEDIA !== my) return;
    const el = $('#mtext'); if (!el) return;
    if (!text) { el.innerHTML = `<p class="hint">No text saved for this page yet.</p><button class="btn sm" data-act="medit">Add the text</button>`; return; }
    el.innerHTML = parseBlocks(text).map((bl, i) => bl.type === 'h' ? `<h3 data-p="${i}">${esc(bl.text.replace(/[*_`]/g, ''))}</h3>` : `<p data-p="${i}">${esc(bl.text.replace(/\*\*|__|`/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1'))}</p>`).join('');
    el.addEventListener('mouseup', webSel); el.addEventListener('touchend', () => setTimeout(webSel, 350));
    document.addEventListener('selectionchange', MEDIA.selH = debounce(webSel, 400));
    paintWeb(); if (MEDIA.seekOnLoad != null) flashPara(MEDIA.seekOnLoad);
    return;
  }
  const yid = ytId(s.url);
  if (k === 'video' && yid) {
    try { await ytReady(); } catch { $('#mplay').innerHTML = '<div class="empty">Could not load YouTube. Check your connection.</div>'; return; }
    if (MEDIA !== my) return;
    $('#mplay').innerHTML = '<div id="ytp"></div>';
    MEDIA.yt = new YT.Player('ytp', { videoId: yid, playerVars: { rel: 0, modestbranding: 1, playsinline: 1, start: Math.floor(MEDIA.seekOnLoad || 0) },
      events: { onReady: e => { const d = e.target.getDuration?.(); if (d && !s.duration) { const doc = getMdoc(id); doc.source = Object.assign({}, doc.source || s, { duration: fmtT(d), updated: Date.now() }); saveMdoc(id, doc); } } } });
    return;
  }
  let src = s.url;
  if (s.file) {
    try { src = MEDIA.blobUrl = URL.createObjectURL(new Blob([await mediaFile(s.file)], { type: s.mime || '' })); } catch (e) { $('#mplay').innerHTML = `<div class="empty">Could not load the file: ${esc(e.message)}</div>`; return; }
  }
  if (MEDIA !== my) return;
  const el = document.createElement(k === 'video' ? 'video' : 'audio'); el.controls = true; el.preload = 'metadata'; el.setAttribute('playsinline', ''); el.src = src;
  el.addEventListener('loadedmetadata', () => { if (MEDIA.seekOnLoad) el.currentTime = MEDIA.seekOnLoad; if (el.duration && isFinite(el.duration) && !s.duration) { const doc = getMdoc(id); doc.source = Object.assign({}, doc.source || s, { duration: fmtT(el.duration), updated: Date.now() }); saveMdoc(id, doc); } });
  el.addEventListener('error', () => toast('This media can’t be played here. Try “Original ↗”.', 5000));
  $('#mplay').innerHTML = ''; $('#mplay').appendChild(el); MEDIA.el = el;
}
function ytReady() {
  if (window.YT?.Player) return Promise.resolve();
  return new Promise((res, rej) => { const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); res(); }; loadScript('https://www.youtube.com/iframe_api').catch(rej); setTimeout(() => window.YT?.Player ? res() : rej(new Error('timeout')), 15000); });
}
async function mediaFile(path) {
  const key = `${location.origin}/__quill_media__/${encodeURIComponent(TREE.get(path) || path)}`;
  let cache = null; try { cache = await caches.open('quill-media-v1'); const hit = await cache.match(key); if (hit) return hit.arrayBuffer(); } catch {}
  const buf = await GH.raw(path); try { if (cache) await cache.put(key, new Response(buf.slice(0))); } catch {} return buf;
}
function webSel() {
  if (MEDIA.kind !== 'web') return;
  const sel = getSelection(), txt = sel && !sel.isCollapsed ? sel.toString().trim() : '';
  const p = txt && sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement)?.closest?.('#mtext [data-p]');
  let btn = $('#mHl');
  if (!txt || !p) { if (btn && !btn.dataset.keep) btn.remove(); return; }
  MEDIA.quote = txt.slice(0, 3000); MEDIA.webP = +p.dataset.p;
  if (!btn) { btn = Object.assign(document.createElement('button'), { id: 'mHl', className: 'btn', textContent: '✦ Highlight & note' }); document.body.appendChild(btn);
    btn.addEventListener('pointerdown', () => btn.dataset.keep = 1);
    btn.onclick = () => { $('#mQ').value = MEDIA.quote; MEDIA.at = MEDIA.webP; $('#mAt').textContent = '¶ ' + (MEDIA.webP + 1); btn.remove(); $('#mN').focus(); }; }
}
function paintWeb() {
  const el = $('#mtext'); if (!el) return;
  el.querySelectorAll('[data-p]').forEach(p => { if (p.dataset.raw) p.innerHTML = p.dataset.raw; else p.dataset.raw = p.innerHTML; });
  const d = getMdoc(MEDIA.id);
  for (const a of d.annotations) {
    if (a.deleted || a.loc?.p == null || !a.text) continue;
    const p = el.querySelector(`[data-p="${a.loc.p}"]`); if (!p) continue;
    const q = esc(a.text.split('\n')[0].slice(0, 400)); const i = p.innerHTML.indexOf(q);
    if (i >= 0) p.innerHTML = p.innerHTML.slice(0, i) + `<mark style="background:${a.color || 'rgba(246,200,85,.45)'}66">${q}</mark>` + p.innerHTML.slice(i + q.length);
  }
}
function flashPara(i) { const p = $(`#mtext [data-p="${i}"]`); if (p) { p.scrollIntoView({ behavior: 'smooth', block: 'center' }); p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); } }
const NT_COLORS = { quote: '#f6c855', para: '#4fbf8f', idea: '#a77be0', question: '#5aa9e6', counter: '#e8553d', summary: '#c98f24' };
function renderMNotes(fresh) {
  const box = $('#mnotes'); if (!box || !MEDIA.id) return;
  const d = getMdoc(MEDIA.id), notes = d.annotations.filter(a => !a.deleted).sort((a, b) => (a.t ?? a.loc?.p ?? 0) - (b.t ?? b.loc?.p ?? 0)), web = MEDIA.kind === 'web';
  const keep = fresh ? null : { q: $('#mQ')?.value, n: $('#mN')?.value, tg: $('#mTags')?.value, why: $('#mWhy')?.value, at: $('#mAt')?.textContent, pause: $('#mPause')?.checked };
  box.innerHTML = `<div class="composer"><div class="row" style="justify-content:space-between"><span class="meta">New note ${web ? '' : 'at'} <span class="tsb" id="mAt">${web ? 'page' : fmtT(curT())}</span></span>${web ? '' : '<button class="btn ghost sm" data-act="mnow">⟲ Note at now</button>'}</div>
      <div class="kinds" id="mKinds">${NT_ORDER.map(k2 => `<button data-v="${k2}" class="${MEDIA.nt === k2 ? 'on' : ''}"><span class="g">${NT[k2].g}</span>${NT[k2].label}</button>`).join('')}</div>
      <textarea id="mQ" placeholder="${web ? 'Quoted passage (select text on the page)' : 'Exact words said (optional transcript)'}"></textarea>
      <textarea id="mN" placeholder="Your note: what it means, why it matters…"></textarea>
      <input type="text" id="mWhy" placeholder="Why I marked this (optional)">
      <input type="text" id="mTags" placeholder="#tags, e.g. nationalism, method">
      ${web ? '' : '<label class="chk"><input type="checkbox" id="mPause" checked> Pause while I write</label>'}
      <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn sm" data-act="msave">Save note</button></div></div>
    <div class="meta">${notes.length} note${notes.length === 1 ? '' : 's'}</div>
    ${notes.map(a => { const t = ntOf(a); return `<div class="ann" style="--c:${a.color || '#f6c855'}" data-mid="${esc(a.id)}"><div class="loc"><button class="tsb" data-act="mseek" data-t="${a.t ?? ''}" data-p="${a.loc?.p ?? ''}">${esc(a.pg || (a.loc?.p != null ? '¶ ' + (a.loc.p + 1) : '—'))}</button> <span class="ntb" style="margin-left:6px">${NT[t].g}</span>${NT[t].label}</div>
      ${a.text ? `<blockquote>${esc(a.text)}</blockquote>` : ''}${a.note ? `<div class="note">${esc(a.note)}</div>` : ''}${a.why ? `<div class="why"><b>WHY</b>${esc(a.why)}</div>` : ''}
      ${(a.tags || []).length ? `<div class="tags">${a.tags.map(x => `<span class="tag">#${esc(x)}</span>`).join('')}</div>` : ''}
      <div class="acts2"><button class="btn ghost sm" data-act="mdel">Delete</button></div></div>`; }).join('') || '<div class="hint">No notes yet.</div>'}`;
  if (keep) { $('#mQ').value = keep.q || ''; $('#mN').value = keep.n || ''; $('#mTags').value = keep.tg || ''; $('#mWhy').value = keep.why || ''; if (keep.at) $('#mAt').textContent = keep.at; if ($('#mPause') && keep.pause != null) $('#mPause').checked = keep.pause; }
  else if (!web) MEDIA.at = curT();
  $('#mKinds').onclick = e => { const x = e.target.closest('button'); if (!x) return; MEDIA.nt = x.dataset.v; $$('#mKinds button').forEach(y => y.classList.toggle('on', y === x)); };
  const onFocus = () => { if (web || box.dataset.writing) return; box.dataset.writing = 1; MEDIA.at = curT(); $('#mAt').textContent = fmtT(MEDIA.at); if ($('#mPause')?.checked) pauseMedia(); };
  ['#mQ', '#mN'].forEach(sel => $(sel).addEventListener('focus', onFocus));
}
function addMediaNote() {
  const id = MEDIA.id, d = getMdoc(id), web = MEDIA.kind === 'web';
  const q = $('#mQ').value.trim(), n = $('#mN').value.trim(); if (!q && !n) return toast('Write a note or a quote first');
  const at = web ? null : MEDIA.at, now = Date.now(), nt = MEDIA.nt || 'quote';
  const a = { id: uid(), type: 'highlight', nt, kind: web ? 'web' : 'media', text: q, note: n, why: $('#mWhy').value.trim(), tags: $('#mTags').value.split(/[,#\n]+/).map(t => t.trim().toLowerCase().replace(/\s+/g, '-')).filter(Boolean),
    color: NT_COLORS[nt], created: now, updated: now };
  if (web) { if (MEDIA.webP != null && q) a.loc = { p: MEDIA.webP }; a.label = a.loc ? '¶ ' + (a.loc.p + 1) : ''; a.pg = ''; }
  else { a.t = Math.round(at * 10) / 10; a.pg = fmtT(at); a.label = a.pg; }
  d.annotations.push(a); saveMdoc(id, d); delete $('#mnotes').dataset.writing; MEDIA.webP = null; renderMNotes(true); if (web) paintWeb();
  toast(web ? 'Note saved ✦' : `Note saved at ${a.pg} ✦`);
  if (!web && $('#mPause') === null) {} else if (!web) try { MEDIA.yt ? MEDIA.yt.playVideo() : MEDIA.el?.play(); } catch {}
}
function mediaSheet(existing) {
  const s = existing?.source || {}, k = existing ? mkindOf(s) : (UI.mkind || 'video');
  sheet(`<h3>${existing ? 'Media details' : 'Add a website, video or podcast'}</h3>
    <label>Type</label><div class="seg" id="mkSeg">${Object.entries(MKIND).map(([kk, v]) => `<button data-act="mkpick" data-v="${kk}" class="${kk === k ? 'on' : ''}">${v.g} ${v.label}</button>`).join('')}</div>
    <label for="mUrl">Link</label><div class="two"><input type="text" id="mUrl" value="${esc(s.url || '')}" placeholder="https://…" autocapitalize="off" spellcheck="false"><button class="btn ghost sm" data-act="mlook" style="flex:0 0 auto">Look up</button></div>
    <div data-mk="video podcast" ${k === 'web' ? 'hidden' : ''}><label for="mFile">…or upload a file from this device</label><input type="file" id="mFile" accept="video/*,audio/*" style="color:#f3e2bb">
      <div class="hint">Stored privately in your library repo. GitHub limits files to 100 MB.${s.file ? ' Current file: ' + esc(s.file) : ''}</div></div>
    <label for="mTitle">Title</label><input type="text" id="mTitle" value="${esc(s.title || '')}">
    <label for="mAuth" id="mAuthL">${k === 'podcast' ? 'Host(s)' : k === 'video' ? 'Creator(s) / channel' : 'Author(s)'} <span style="opacity:.7">(one per line: Last, First)</span></label><textarea id="mAuth" style="min-height:60px">${esc(namesText(s.authors || []))}</textarea>
    <div class="two"><div><label for="mCont" id="mContL">${k === 'podcast' ? 'Podcast (show)' : k === 'video' ? 'Platform' : 'Website'}</label><input type="text" id="mCont" value="${esc(s.container || '')}" placeholder="${k === 'video' ? 'YouTube' : ''}"></div>
      <div><label for="mDate">Date</label><input type="text" id="mDate" value="${esc(s.date || s.year || '')}" placeholder="March 3, 2021"></div></div>
    <div class="two" data-mk="video podcast" ${k === 'web' ? 'hidden' : ''}><div data-mk="podcast" ${k !== 'podcast' ? 'hidden' : ''}><label for="mPub">Network / publisher</label><input type="text" id="mPub" value="${esc(s.publisher || '')}"></div><div><label for="mDur">Length</label><input type="text" id="mDur" value="${esc(s.duration || '')}" placeholder="filled in automatically"></div></div>
    <div data-mk="web" ${k !== 'web' ? 'hidden' : ''}><label for="mText">Page text <span style="opacity:.7">(fetched with Look up, or paste it)</span></label><textarea id="mText" style="min-height:140px" placeholder="Paste the article here if Look up can’t fetch it."></textarea></div>
    <div class="hint" id="mMsg" style="margin-top:8px"></div>
    <div class="acts">${existing ? '<button class="btn danger" data-act="mremove">Remove</button><span class="spacer"></span>' : ''}<button class="btn" data-act="mcreate">${existing ? 'Save' : 'Add'}</button></div>`);
  $('#sheet').dataset.mid = existing ? existing.path.slice(6) : '';
  if (existing && k === 'web') { const t = LS.get('quill.mtext.' + existing.path.slice(6), null); if (t) $('#mText').value = t; }
}
async function mediaLookup() {
  const url = $('#mUrl').value.trim(), k = $('#mkSeg .on')?.dataset.v, msg = $('#mMsg'); if (!url) return toast('Paste a link first');
  msg.textContent = 'Looking it up…';
  try {
    if (ytId(url) || /vimeo\.com\//.test(url)) {
      const api = ytId(url) ? `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json` : `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(url)}`;
      const d = await (await fetch(api)).json();
      if (!$('#mTitle').value) $('#mTitle').value = d.title || '';
      if (!$('#mAuth').value && d.author_name) $('#mAuth').value = d.author_name;
      if (!$('#mCont').value) $('#mCont').value = d.provider_name || (ytId(url) ? 'YouTube' : 'Vimeo');
      msg.textContent = 'Found it ✦ Add the date if you know it.'; return;
    }
    if (k === 'web') {
      const r = await fetch('https://r.jina.ai/' + url, { headers: { Accept: 'text/plain' } }); if (!r.ok) throw new Error('page not reachable');
      const t = await r.text(); const title = (t.match(/^Title:\s*(.+)$/m) || [])[1]; const body = t.split(/Markdown Content:\s*\n/)[1] || t;
      const pub = (t.match(/^Published Time:\s*(.+)$/m) || [])[1];
      if (!$('#mTitle').value && title) $('#mTitle').value = title.trim();
      if (!$('#mCont').value) $('#mCont').value = new URL(url).hostname.replace(/^www\./, '');
      if (!$('#mDate').value && pub) { const dt = new Date(pub); if (!isNaN(dt)) $('#mDate').value = dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
      $('#mText').value = body.trim(); msg.textContent = `Fetched ${words(body).toLocaleString()} words ✦ Check the text, then add.`; return;
    }
    msg.textContent = 'No details found automatically. Fill them in below.';
  } catch (e) { msg.textContent = k === 'web' ? 'Couldn’t fetch this page (some sites block it). Paste the text below instead.' : 'Couldn’t look it up. Fill in the details below.'; }
}
async function mediaCreate() {
  const mid = $('#sheet').dataset.mid, k = $('#mkSeg .on')?.dataset.v || 'video', url = $('#mUrl').value.trim(), file = $('#mFile')?.files?.[0];
  const title = $('#mTitle').value.trim(); if (!title) return toast('Add a title');
  if (!url && !file && !mid && k !== 'web') return toast('Paste a link or choose a file');
  if (file && file.size > 95 * 1048576) return toast('That file is over GitHub’s 100 MB limit. Use a link instead.', 5000);
  const id = mid || uid(), d = getMdoc(id), date = $('#mDate').value.trim();
  const src = Object.assign({}, d.source || {}, { type: k, title, authors: parseNames($('#mAuth').value), editors: [], container: $('#mCont').value.trim(), date, year: yearOf(date), url,
    publisher: $('#mPub')?.value.trim() || '', duration: $('#mDur')?.value.trim() || d.source?.duration || '', added: d.source?.added || Date.now(), updated: Date.now() });
  setBusy(file ? 'Storing the file in your library…' : 'Saving…');
  try {
    if (file) {
      if (!canWrite()) throw new Error('Connect GitHub with a token in Settings to store files');
      const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
      const path = `media/${id}.${ext}`; const r = await GH.put(path, bytesToB64(new Uint8Array(await file.arrayBuffer())), `add media ${title}`, TREE.get(path));
      TREE.set(path, r.content.sha); src.file = path; src.mime = file.type;
    }
    if (k === 'web') { const text = $('#mText').value; LS.set('quill.mtext.' + id, text); if (canWrite() && text) { const p = `media/${id}.md`; const r = await GH.put(p, utf8ToB64(text), `save page text ${title}`, TREE.get(p)); TREE.set(p, r.content.sha); } }
    d.source = src; saveMdoc(id, d);
    closeSheet(); if (MEDIA.id === id) stopMedia(); openMedia(id); toast(mid ? 'Saved ✦' : 'Added to Media ✦');
  } catch (e) { toast(e.message, 5000); } finally { setBusy(null); }
}
Object.assign(ACT, {
  madd: () => mediaSheet(null),
  medit: () => mediaSheet(LIB.books['media/' + UI.mid]),
  mkpick: el => { $$('#mkSeg button').forEach(x => x.classList.toggle('on', x === el)); const k = el.dataset.v;
    $$('#sheet [data-mk]').forEach(x => x.hidden = !x.dataset.mk.split(' ').includes(k));
    $('#mAuthL').firstChild.textContent = (k === 'podcast' ? 'Host(s)' : k === 'video' ? 'Creator(s) / channel' : 'Author(s)') + ' ';
    $('#mContL').textContent = k === 'podcast' ? 'Podcast (show)' : k === 'video' ? 'Platform' : 'Website'; },
  mlook: mediaLookup, mcreate: mediaCreate,
  mremove: el => { if (!el.dataset.armed) { el.dataset.armed = 1; el.textContent = 'Tap again to remove'; return; } const id = $('#sheet').dataset.mid, d = getMdoc(id); d.source = Object.assign({}, d.source, { removed: true, updated: Date.now() }); saveMdoc(id, d); closeSheet(); stopMedia(); UI.mid = null; render(); toast('Removed. Its notes stay in your Inbox and citations.'); },
  mkindf: el => { UI.mkind = el.dataset.v || null; render(); },
  mopen: el => openMedia(el.dataset.id),
  mclose: () => { stopMedia(); UI.mid = null; render(); },
  mnow: () => { MEDIA.at = curT(); $('#mAt').textContent = fmtT(MEDIA.at); $('#mnotes').dataset.writing = 1; if ($('#mPause')?.checked) pauseMedia(); $('#mN').focus(); },
  msave: addMediaNote,
  mseek: el => { if (el.dataset.t !== '') seekTo(+el.dataset.t); else if (el.dataset.p !== '') flashPara(+el.dataset.p); },
  mdel: el => { const box = el.closest('[data-mid]'); if (!el.dataset.armed) { el.dataset.armed = 1; el.textContent = 'Tap again'; return; } const d = getMdoc(MEDIA.id), a = d.annotations.find(x => x.id === box.dataset.mid); if (a) { a.deleted = true; a.updated = Date.now(); } saveMdoc(MEDIA.id, d); renderMNotes(true); if (MEDIA.kind === 'web') paintWeb(); },
  mskip: el => { if (MEDIA.el) MEDIA.el.currentTime = Math.max(0, MEDIA.el.currentTime + +el.dataset.v); },
  mrate: el => { if (MEDIA.el) { MEDIA.el.playbackRate = +el.dataset.v; toast(`Speed ${el.dataset.v}×`, 1200); } }
});


/* ════════ atelier: storage (device database + GitHub, history, trash) ════════ */
/* Every new kind of work (captures, collection items, concepts, drawings, songs,
   sculpts, journal days, transcripts) is one JSON "item". Each is saved first to
   this device (IndexedDB, which holds far more than localStorage) and then to
   GitHub at quill/items/<kind>/<id>.json. Pictures and recordings are "assets"
   at quill/assets/<id>.<ext>. Nothing is reported saved before it really is. */
const IDB = (() => {
  let dbp = null; const mem = { items: new Map(), hist: new Map(), blobs: new Map() };
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    try { const r = indexedDB.open('quill-atelier', 1);
      r.onupgradeneeded = () => { const d = r.result; for (const s of ['items', 'hist', 'blobs']) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked')); } catch (e) { rej(e); }
  }).catch(e => { IDB.memOnly = true; console.warn('IndexedDB unavailable, keeping data in memory', e); return null; }));
  const run = async (store, mode, fn) => { const d = await open(); if (!d) return fn(null, mem[store]);
    return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); let req; try { req = fn(s); } catch (e) { rej(e); return; }
      t.oncomplete = () => res(req && 'result' in req ? req.result : undefined); t.onerror = () => rej(t.error || new Error('Device storage error')); t.onabort = () => rej(t.error || new Error('Device storage is full')); }); };
  return {
    memOnly: false,
    get: (s, k) => run(s, 'readonly', (st, m) => st ? st.get(k) : { result: m.get(k) }),
    put: (s, k, v) => run(s, 'readwrite', (st, m) => st ? st.put(v, k) : (m.set(k, v), undefined)),
    del: (s, k) => run(s, 'readwrite', (st, m) => st ? st.delete(k) : (m.delete(k), undefined)),
    all: s => run(s, 'readonly', (st, m) => st ? st.getAll() : { result: [...m.values()] })
  };
})();

const AT = { items: new Map(), loaded: false, queue: new Set(), blobQ: new Set(), status: '' };
const ITEM_DIR = `${DIR}/items`, ASSET_DIR = `${DIR}/assets`;
const itemPath = it => `${ITEM_DIR}/${it.kind}/${it.id}.json`;
const items = (kind, pred) => [...AT.items.values()].filter(i => !i.deleted && (!kind || i.kind === kind) && (!pred || pred(i))).sort((a, b) => (b.updated || 0) - (a.updated || 0));
const itemById = id => AT.items.get(id);
const stripLocal = it => { const o = {}; for (const k in it) if (k[0] !== '_') o[k] = it[k]; return o; };

function newItem(kind, extra = {}) { const now = Date.now(); return Object.assign({ id: uid(), kind, title: '', tags: [], links: [], body: '', created: now, updated: now }, extra); }

async function atLoadLocal() {
  try { for (const it of await IDB.all('items')) if (it && it.id) AT.items.set(it.id, it); } catch (e) { console.warn(e); }
  try { for (const p of LS.get('quill.blobq', [])) AT.blobQ.add(p); } catch {}
  AT.loaded = true;
}
const atLoading = atLoadLocal();

/* save: device first, then GitHub (debounced). Status is shown in the top bar. */
function saveItem(it, { snap = true } = {}) {
  it.updated = Date.now(); it._dirty = true; AT.items.set(it.id, it);
  const done = IDB.put('items', it.id, it).catch(e => { setSync('error', 'Not saved on this device: ' + e.message); toast('⚠ Couldn’t save on this device (' + e.message + '). Keep this screen open and make a backup in Settings.', 8000); });
  if (snap) histSnap('item:' + it.id, stripLocal(it));
  queueItem(it.id); return done;
}
function queueItem(id) {
  if (!canWrite()) { setSync('local', 'Saved on this device'); return; }
  AT.queue.add(id); setSync('pending', 'Waiting to save…'); clearTimeout(AT.t); AT.t = setTimeout(flushItems, 2500);
}
async function flushItems() {
  clearTimeout(AT.t);
  for (const p of [...AT.blobQ]) await pushBlob(p);
  for (const id of [...AT.queue]) { AT.queue.delete(id); await pushItem(id); }
}
async function pushItem(id, retry = true) {
  const it = AT.items.get(id); if (!it || !canWrite()) return;
  const path = itemPath(it), stamp = it.updated;
  setSync('syncing', 'Saving to GitHub…');
  try {
    const r = await GH.put(path, utf8ToB64(JSON.stringify(stripLocal(it))), `quill: ${it.kind} · ${(it.title || 'untitled').slice(0, 50)}`, it._sha || TREE.get(path) || undefined);
    it._sha = r.content.sha; TREE.set(path, it._sha); if (it.updated === stamp) it._dirty = false;
    await IDB.put('items', id, it).catch(() => {}); if (!AT.queue.size) setSync('synced', 'Saved to GitHub');
  } catch (e) {
    if (retry && [409, 422, 400].includes(e.status)) {
      try { const r = await GH.getText(path);
        if (r) { const rem = JSON.parse(r.text); if ((rem.updated || 0) > (it.updated || 0)) { await histSnap('item:' + id, stripLocal(it), 'Your version before a newer copy arrived from another device', true); Object.assign(it, rem); it._dirty = false; it._sha = r.sha; await IDB.put('items', id, it); toast(`“${it.title || 'Item'}” was changed on another device. Its newer version is shown; yours is kept in History.`, 7000); render(); return; } it._sha = r.sha; } else it._sha = null;
        return pushItem(id, false); } catch {}
    }
    AT.queue.add(id); setSync('error', 'Not saved to GitHub: ' + e.message + ' — it is safe on this device; tap ⟳ to retry');
  }
}
async function pullItems() {
  await atLoading; if (!GH.ready()) return;
  const want = [];
  for (const [p, sha] of TREE) { const m = p.match(/^quill\/items\/[\w-]+\/([\w.-]+)\.json$/); if (!m) continue; const loc = AT.items.get(m[1]); if (!loc || (loc._sha !== sha && !loc._dirty)) want.push([p, sha]); }
  await pool(want, 6, async ([p]) => {
    try { const r = await GH.getText(p); if (!r) return; const rem = JSON.parse(r.text); const loc = AT.items.get(rem.id);
      if (loc && loc._dirty) { if ((loc.updated || 0) >= (rem.updated || 0)) { loc._sha = r.sha; return; } await histSnap('item:' + rem.id, stripLocal(loc), 'Unsent version replaced by a newer copy from GitHub', true); }
      rem._sha = r.sha; AT.items.set(rem.id, rem); await IDB.put('items', rem.id, rem).catch(() => {});
    } catch (e) { console.warn('pull item', p, e); }
  });
  for (const it of AT.items.values()) if (it._dirty) queueItem(it.id);
  if (AT.blobQ.size) queueItem('__none__');
}

/* assets: photos, recordings, drawings exported as images */
async function shrinkImage(file, max = 2000, q = .86) {
  if (!/^image\/(jpeg|png|webp|heic|heif)/.test(file.type) || file.size < 400 * 1024) return file;
  try { const bmp = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); return out && out.size < file.size ? new File([out], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file; } catch { return file; }
}
const ASSET_MAX = 95 * 1048576;
async function putAsset(file, hint = 'file') {
  if (file.size > ASSET_MAX) throw new Error('That file is over GitHub’s 100 MB limit. Keep it elsewhere and add a link instead.');
  if (/^image\//.test(file.type)) file = await shrinkImage(file);
  const ext = ((file.name || '').split('.').pop() || ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg' }[file.type]) || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
  const path = `${ASSET_DIR}/${uid()}-${slug(hint).replace(/\s+/g, '-').toLowerCase().slice(0, 30)}.${ext}`;
  await IDB.put('blobs', path, { blob: file, type: file.type, name: file.name || '' });
  AT.blobQ.add(path); LS.set('quill.blobq', [...AT.blobQ]);
  if (canWrite()) { setSync('pending'); clearTimeout(AT.t); AT.t = setTimeout(flushItems, 800); } else setSync('local', 'Saved on this device');
  return { path, type: file.type, name: file.name || '', size: file.size };
}
async function pushBlob(path) {
  if (!canWrite()) return;
  try { const rec = await IDB.get('blobs', path); if (!rec) { AT.blobQ.delete(path); return; }
    setSync('syncing', 'Uploading ' + (rec.name || 'file') + '…');
    const r = await GH.put(path, bytesToB64(new Uint8Array(await rec.blob.arrayBuffer())), 'quill: add ' + (rec.name || 'file'), TREE.get(path));
    TREE.set(path, r.content.sha); AT.blobQ.delete(path); LS.set('quill.blobq', [...AT.blobQ]);
  } catch (e) { setSync('error', 'Upload failed: ' + e.message + ' — kept on this device, will retry'); }
}
const assetURLs = new Map();
async function assetURL(path) {
  if (!path) return '';
  if (assetURLs.has(path)) return assetURLs.get(path);
  let rec = null; try { rec = await IDB.get('blobs', path); } catch {}
  let blob = rec?.blob;
  if (!blob && GH.ready()) { try { const buf = await GH.raw(path); blob = new Blob([buf], { type: mimeOf(path) }); IDB.put('blobs', path, { blob, type: blob.type, name: path.split('/').pop() }).catch(() => {}); } catch (e) { console.warn('asset', path, e); return ''; } }
  if (!blob) return '';
  const u = URL.createObjectURL(blob); assetURLs.set(path, u); return u;
}
const mimeOf = p => ({ jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', webm: 'audio/webm', m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', mp4: 'video/mp4' })[(p.split('.').pop() || '').toLowerCase()] || 'application/octet-stream';
/* fill every <img data-asset> / <audio data-asset> once its file is available */
function hydrateAssets(root = document) {
  $$('[data-asset]', root).forEach(async el => { if (el.dataset.ok) return; el.dataset.ok = 1; const u = await assetURL(el.dataset.asset); if (u) el.src = u; else { el.alt = 'Not available offline yet'; el.classList.add('missing'); } });
}

/* version history: snapshots kept on this device (25 per item), plus GitHub's own history */
const HIST_KEEP = 25, HIST_GAP = 3 * 60000;
async function histSnap(key, data, why = '', force = false) {
  try { const h = (await IDB.get('hist', key)) || [];
    const last = h[h.length - 1]; const json = JSON.stringify(data);
    if (last && last.json === json) return;
    if (!force && last && Date.now() - last.at < HIST_GAP && !last.why) { last.json = json; last.at = Date.now(); }
    else h.push({ at: Date.now(), why, json });
    while (h.length > HIST_KEEP) h.shift();
    await IDB.put('hist', key, h);
  } catch (e) { console.warn('history', e); }
}
async function openHistory(key, title, onRestore, describe = d => (d.body || d.text || '').slice(0, 220)) {
  const h = ((await IDB.get('hist', key).catch(() => null)) || []).slice().reverse();
  sheet(`<h3>History · ${esc(title)}</h3><p class="hint">Earlier versions kept on this device (the last ${HIST_KEEP}). Restoring keeps your current version in this list too. GitHub also keeps every saved version of your library.</p>
    ${h.length ? h.map((v, i) => { let d = {}; try { d = JSON.parse(v.json); } catch {} return `<div class="card"><div class="meta">${new Date(v.at).toLocaleString()}${v.why ? ' · ' + esc(v.why) : ''}</div><div class="hint" style="white-space:pre-wrap;margin-top:6px">${esc(describe(d)) || '<i>(empty)</i>'}</div><div class="acts2"><button class="btn ghost sm" data-act="histrestore" data-i="${i}">Restore this version</button></div></div>`; }).join('') : '<div class="empty">No earlier versions on this device yet.</div>'}`);
  $('#sheet').histCtx = { h, onRestore };
}
ACT.histrestore = el => { const c = $('#sheet').histCtx; const v = c?.h[+el.dataset.i]; if (!v) return; try { c.onRestore(JSON.parse(v.json)); closeSheet(); toast('Version restored ✦'); render(); } catch (e) { toast('Could not restore: ' + e.message); } };

/* trash: deleting only marks things; everything can be brought back from Settings → Trash */
function trashItem(it) { it.deleted = Date.now(); saveItem(it, { snap: false }); toast(`Moved “${it.title || 'item'}” to Trash. Restore it from Settings → Trash.`, 5000); }
function armed(el, label = 'Tap again to confirm') { if (el.dataset.armed) return true; el.dataset.armed = 1; el.dataset.was = el.innerHTML; el.textContent = label; setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.innerHTML = el.dataset.was; } }, 4000); return false; }
function viewTrash() {
  const its = [...AT.items.values()].filter(i => i.deleted).sort((a, b) => b.deleted - a.deleted);
  const ps = ST.projects.filter(p => p.deleted), ids = ST.ideas.filter(i => i.deleted);
  sheet(`<h3>Trash</h3><p class="hint">Deleted things wait here. Restore brings them back exactly as they were.</p>
    ${[...its.map(i => `<div class="card"><div class="meta">${esc(KLABEL[i.kind] || i.kind)} · deleted ${new Date(i.deleted).toLocaleDateString()}</div><h3>${esc(i.title || 'Untitled')}</h3><div class="acts2"><button class="btn ghost sm" data-act="untrash" data-id="${i.id}">Restore</button></div></div>`),
       ...ps.map(p => `<div class="card"><div class="meta">Project</div><h3>${esc(p.title)}</h3><div class="acts2"><button class="btn ghost sm" data-act="untrashp" data-id="${p.id}">Restore</button></div></div>`),
       ...ids.map(p => `<div class="card"><div class="meta">Idea</div><h3>${esc(p.title || '')}</h3><div class="acts2"><button class="btn ghost sm" data-act="untrashi" data-id="${p.id}">Restore</button></div></div>`)].join('') || '<div class="empty">Trash is empty.</div>'}`);
}
Object.assign(ACT, {
  trash: viewTrash,
  untrash: el => { const it = itemById(el.dataset.id); if (it) { delete it.deleted; saveItem(it); viewTrash(); toast('Restored ✦'); } },
  untrashp: el => { const p = ST.projects.find(x => x.id === el.dataset.id); if (p) { delete p.deleted; p.updated = Date.now(); saveState(); viewTrash(); toast('Restored ✦'); } },
  untrashi: el => { const p = ST.ideas.find(x => x.id === el.dataset.id); if (p) { delete p.deleted; p.updated = Date.now(); saveState(); viewTrash(); toast('Restored ✦'); } }
});

/* claims: every statement can say what kind of claim it is, in words (never colour alone) */
const CLAIMS = {
  documented: { g: '據', label: 'Documented', hint: 'stated in a source you cite' },
  teaching: { g: '傳', label: 'Source’s teaching', hint: 'what a tradition or text itself teaches' },
  interpretation: { g: '解', label: 'My interpretation', hint: 'your reading of the evidence' },
  hypothesis: { g: '假', label: 'Hypothesis', hint: 'a link you suspect but have not shown' },
  question: { g: '問', label: 'Open question', hint: 'unresolved' },
  observation: { g: '見', label: 'My observation', hint: 'what you saw or tried yourself' },
  belief: { g: '信', label: 'Personal belief', hint: 'your own conviction' },
  estimate: { g: '估', label: 'Estimate', hint: 'approximate or uncertain' }
};
const claimPill = c => c && CLAIMS[c] ? `<span class="claim c-${c}" title="${esc(CLAIMS[c].hint)}"><b>${CLAIMS[c].g}</b>${CLAIMS[c].label}</span>` : '';
const claimSelect = (id, val, keys = Object.keys(CLAIMS)) => `<select class="sel" id="${id}"><option value="">— kind of claim —</option>${keys.map(k => `<option value="${k}" ${val === k ? 'selected' : ''}>${CLAIMS[k].g} ${CLAIMS[k].label} (${CLAIMS[k].hint})</option>`).join('')}</select>`;

/* ════════ atelier: references, connections, search, quick capture ════════ */
const KLABEL = { capture: 'Capture', col: 'Collection item', ctype: 'Collection type', concept: 'Concept', canvas: 'Drawing', song: 'Song', record: 'Album project', sculpt: 'Sculpt', day: 'Journal', transcript: 'Transcript' };
const KGLYPH = { capture: '收', col: '集', ctype: '類', concept: '念', canvas: '繪', song: '樂', record: '輯', sculpt: '塑', day: '誌', transcript: '錄' };
/* a "ref" points at anything in the app: item:<id> · book:<path> · media:<id> · proj:<id> · idea:<id> · src:<id> */
function refInfo(ref) {
  const [t, ...rest] = String(ref).split(':'), id = rest.join(':');
  if (t === 'item') { const it = itemById(id); return it ? { g: it.kind === 'col' ? (colType(it.ctype)?.g || '集') : KGLYPH[it.kind] || '•', label: it.title || 'Untitled', kind: it.kind === 'col' ? (colType(it.ctype)?.label || 'Collection') : KLABEL[it.kind], gone: !!it.deleted } : { g: '?', label: 'Missing item', kind: '', gone: true }; }
  if (t === 'book') { const b = LIB.books[id]; return { g: '書', label: b?.title || titleFromPath(id), kind: 'Book' }; }
  if (t === 'media') { const b = LIB.books['media/' + id]; return { g: '觀', label: b?.source?.title || 'Media', kind: 'Media' }; }
  if (t === 'proj') { const p = projById(id); return { g: '卷', label: p?.title || 'Missing project', kind: 'Work', gone: !p }; }
  if (t === 'idea') { const i = ST.ideas.find(x => x.id === id && !x.deleted); return { g: '思', label: i?.title || 'Missing idea', kind: 'Idea', gone: !i }; }
  if (t === 'src') { const s = ST.sources.find(x => x.id === id); return { g: '藏', label: s?.title || 'Source', kind: 'Source' }; }
  return { g: '•', label: ref, kind: '' };
}
function openRef(ref, extra) {
  const [t, ...rest] = String(ref).split(':'), id = rest.join(':');
  if (!$('#modal').hidden) closeSheet();
  if (t === 'item') return openItem(id, extra);
  if (t === 'book') return openReader(id, extra);
  if (t === 'media') return openMedia(id, extra);
  if (t === 'proj') { UI.view = 'projects'; UI.pid = id; UI.ptab = 'outline'; return render(); }
  if (t === 'idea') { UI.view = 'ideas'; render(); const i = ST.ideas.find(x => x.id === id); if (i) openIdea(i); return; }
  if (t === 'src') { UI.view = 'sources'; return render(); }
}
function openItem(id, extra) {
  const it = itemById(id); if (!it) return toast('That item is missing. It may still be loading.');
  const v = { capture: 'inbox', col: 'collect', ctype: 'collect', concept: 'concepts', canvas: 'studio', song: 'music', record: 'music', sculpt: 'sculpt', day: 'journal', transcript: 'media' }[it.kind];
  if (it.kind === 'transcript') return openMedia(it.media, extra);
  if (it.kind === 'capture') { UI.view = 'inbox'; UI.inboxTab = 'cap'; render(); return; }
  UI.view = v; UI.open = id; UI.openExtra = extra; render(); $('#view').scrollTop = 0;
}
const refChip = (ref, rm) => { const r = refInfo(ref); return `<span class="refchip ${r.gone ? 'gone' : ''}"><button data-act="openref" data-ref="${esc(ref)}"><b>${r.g}</b>${esc(r.label)}<small>${esc(r.kind || '')}</small></button>${rm ? `<button class="rx" data-act="${rm}" data-ref="${esc(ref)}" aria-label="Remove link">×</button>` : ''}</span>`; };
ACT.openref = el => openRef(el.dataset.ref);

/* everything searchable, in one list */
function searchIndex() {
  const out = [];
  const push = (ref, kind, g, title, text, extra) => out.push({ ref, kind, g, title: title || 'Untitled', text: String(text || ''), extra });
  for (const it of AT.items.values()) { if (it.deleted || it.kind === 'ctype') continue;
    const ct = it.kind === 'col' ? colType(it.ctype) : null;
    let text = [it.body, Object.values(it.fields || {}).map(v => Array.isArray(v) ? v.join(' ') : typeof v === 'object' ? '' : v).join(' '), (it.tags || []).join(' ')].join(' ');
    if (it.kind === 'concept') text += ' ' + [it.def, it.notes, it.questions, it.examples, (it.gen || []).map(g => [g.date, g.title, g.text, g.src, g.quote].join(' ')).join(' '), (it.links || []).map(l => l.note).join(' ')].join(' ');
    if (it.kind === 'song') text += ' ' + (it.sections || []).map(s => s.label + ' ' + s.text).join(' ') + ' ' + [it.key, it.credits, it.arrangement].join(' ');
    if (it.kind === 'transcript') text += ' ' + (it.lines || []).map(l => l.text).join(' ');
    if (it.kind === 'canvas') text += ' ' + (it.objs || []).filter(o => o.text || o.ref || o.val).map(o => [o.text, o.ref, o.val].join(' ')).join(' ') + ' ' + Object.values(it.spec || {}).join(' ');
    push('item:' + it.id, ct ? ct.label : KLABEL[it.kind], ct ? ct.g : KGLYPH[it.kind], it.title || (it.kind === 'capture' ? (it.body || it.url || '').slice(0, 60) : ''), text);
  }
  for (const p of live(ST.projects)) { push('proj:' + p.id, 'Work', '卷', p.title, p.argument);
    for (const s of p.sections) { const t = getDraft(p.id, s.id).text; if (t) push('proj:' + p.id, 'Draft · ' + s.title, '筆', `${p.title} — ${s.title}`, t, { pid: p.id, sid: s.id }); } }
  for (const i of live(ST.ideas)) push('idea:' + i.id, 'Idea', '思', i.title, i.body + ' ' + (i.tags || []).join(' '));
  for (const b of Object.values(LIB.books)) {
    const isMedia = b.path.startsWith('media/'); const ref = isMedia ? 'media:' + b.path.slice(6) : 'book:' + b.path;
    push(ref, isMedia ? 'Media' : 'Book', isMedia ? '觀' : '書', b.source?.title || b.title, [b.source ? CH.noteNames(b.source.authors || []) : '', LS.get('quill.mtext.' + b.path.slice(6), '') || ''].join(' '));
    for (const a of b.anns || []) push(ref, 'Note in ' + (b.source?.title || b.title), '註', (a.text || a.note || '').slice(0, 80), [a.text, a.note, a.why, (a.tags || []).join(' ')].join(' '), a.id ?? a.t);
  }
  return out;
}
function runSearch(q, limit = 60) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean); if (!terms.length) return [];
  const res = [];
  for (const r of searchIndex()) { const hay = (r.title + ' ' + r.text).toLowerCase(); if (!terms.every(t => hay.includes(t))) continue;
    const i = hay.indexOf(terms[0]); const src = r.title + ' ' + r.text; const snip = src.slice(Math.max(0, i - 50), i + 110).replace(/\s+/g, ' ');
    res.push(Object.assign({}, r, { score: (r.title.toLowerCase().includes(terms[0]) ? 2 : 0) + terms.length, snip })); }
  return res.sort((a, b) => b.score - a.score).slice(0, limit);
}
const hiQ = (s, q) => { let h = esc(s); for (const t of q.split(/\s+/).filter(x => x.length > 1)) h = h.replace(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), m => `<mark>${m}</mark>`); return h; };
function openSearch(q = UI.lastQ || '') {
  sheet(`<h3>Search everything</h3><div class="field"><span>${svgIcon('search')}</span><input type="text" id="gQ" value="${esc(q)}" placeholder="Words from drafts, notes, transcripts, lyrics, concepts, collections…" autocomplete="off"></div><div id="gRes" style="margin-top:10px"></div>`);
  const inp = $('#gQ'); const go = () => { UI.lastQ = inp.value; const rs = runSearch(inp.value);
    $('#gRes').innerHTML = !inp.value.trim() ? '<p class="hint">Search finds words in every kind of work: drafts, reading notes, web pages, transcripts, songs, concepts and their genealogies, collection fields and drawing labels.</p>' :
      rs.length ? rs.map(r => `<button class="sres" data-act="gopen" data-ref="${esc(r.ref)}" data-x="${esc(JSON.stringify(r.extra ?? null))}"><b class="g">${r.g}</b><span><span class="meta">${esc(r.kind || '')}</span><span class="t">${hiQ(r.title, inp.value)}</span><span class="s">${hiQ(r.snip, inp.value)}</span></span></button>`).join('') : '<div class="empty">Nothing matches yet.</div>'; };
  inp.addEventListener('input', debounce(go, 250)); go(); setTimeout(() => inp.focus(), 60);
}
ACT.search = () => openSearch();
ACT.gopen = el => { let x = null; try { x = JSON.parse(el.dataset.x); } catch {} const ref = el.dataset.ref;
  if (x && x.pid) { closeSheet(); UI.view = 'projects'; UI.pid = x.pid; UI.ptab = 'write'; UI.sid = x.sid; return render(); }
  openRef(ref, x ?? undefined); };

/* connection picker: link any item to anything else, with a named relation */
function pickRef(title, onPick, { rel = false, relOpts = [], claim = false, exclude = '' } = {}) {
  sheet(`<h3>${esc(title)}</h3><div class="field"><span>${svgIcon('search')}</span><input type="text" id="pkQ" placeholder="Find a concept, item, book, media, work, idea…" autocomplete="off"></div>
    ${rel ? `<label for="pkRel">Relation</label><input type="text" id="pkRel" list="pkRels" placeholder="e.g. influences, contrasts with, used in…"><datalist id="pkRels">${relOpts.map(r => `<option value="${esc(r)}">`).join('')}</datalist>
      <label for="pkNote">Explain the connection (optional)</label><textarea id="pkNote" style="min-height:70px"></textarea>${claim ? `<label for="pkClaim">Kind of claim</label>${claimSelect('pkClaim', 'interpretation')}<label for="pkSrc">Source for this connection (optional)</label><input type="text" id="pkSrc" placeholder="e.g. Kant, Critique of Pure Reason, A51/B75">` : ''}` : ''}
    <div id="pkRes" style="margin-top:10px"></div>`);
  const inp = $('#pkQ');
  const all = () => { const seen = new Set(); return searchIndex().filter(r => r.ref !== exclude && !r.kind?.startsWith('Note in') && !r.kind?.startsWith('Draft') && !seen.has(r.ref) && seen.add(r.ref)); };
  const go = () => { const q = inp.value.toLowerCase().trim(); const rs = all().filter(r => !q || (r.title + ' ' + r.kind).toLowerCase().includes(q)).slice(0, 40);
    $('#pkRes').innerHTML = rs.map(r => `<button class="sres" data-act="pkpick" data-ref="${esc(r.ref)}"><b class="g">${r.g}</b><span><span class="meta">${esc(r.kind)}</span><span class="t">${esc(r.title)}</span></span></button>`).join('') || '<div class="hint">No matches.</div>'; };
  inp.addEventListener('input', debounce(go, 200)); go();
  $('#sheet').pick = ref => { const extra = rel ? { rel: $('#pkRel').value.trim(), note: $('#pkNote').value.trim(), claim: claim ? $('#pkClaim').value : '', src: claim ? $('#pkSrc').value.trim() : '' } : {}; if (rel && !extra.rel) { toast('Name the relation first'); $('#pkRel').focus(); return; } closeSheet(); onPick(ref, extra); };
}
ACT.pkpick = el => $('#sheet').pick?.(el.dataset.ref);
/* generic connections panel for any item */
function linksPanel(it, { title = 'Connections', rels = ['related to', 'part of', 'used in', 'inspired by', 'source for', 'example of'] } = {}) {
  const back = [...AT.items.values()].filter(o => !o.deleted && o.id !== it.id && (o.links || []).some(l => l.to === 'item:' + it.id));
  return `<div class="card"><div class="row"><div class="meta">${esc(title)}</div><span class="spacer"></span><button class="btn ghost sm" data-act="linkadd" data-id="${it.id}" data-rels="${esc(rels.join('|'))}">+ Connect</button></div>
    ${(it.links || []).length ? (it.links || []).map((l, i) => `<div class="lrow"><span class="rel">${esc(l.rel || 'related to')}</span>${refChip(l.to)}<button class="rx" data-act="linkdel" data-id="${it.id}" data-i="${i}" aria-label="Remove connection">×</button>${l.note || l.claim || l.src ? `<div class="lnote">${claimPill(l.claim)} ${esc(l.note || '')}${l.src ? ` <span class="srcmini">— ${esc(l.src)}</span>` : ''}</div>` : ''}</div>`).join('') : '<p class="hint">Not connected to anything yet. Connect it to books, media, concepts, collection items or works.</p>'}
    ${back.length ? `<div class="meta" style="margin-top:10px">Linked from</div><div class="row" style="margin-top:6px">${back.map(o => refChip('item:' + o.id)).join('')}</div>` : ''}</div>`;
}
Object.assign(ACT, {
  linkadd: el => { const it = itemById(el.dataset.id); pickRef('Connect “' + (it.title || 'item') + '” to…', (ref, x) => { (it.links = it.links || []).push(Object.assign({ to: ref }, x)); saveItem(it); render(); toast('Connected ✦'); }, { rel: true, relOpts: el.dataset.rels.split('|'), claim: it.kind === 'concept', exclude: 'item:' + it.id }); },
  linkdel: el => { if (!armed(el, '?')) return; const it = itemById(el.dataset.id); it.links.splice(+el.dataset.i, 1); saveItem(it); render(); }
});

/* a small in-app question (system prompt() dialogs don't work in every Android app) */
function askText(title, val, cb, ph = '') {
  sheet(`<h3>${esc(title)}</h3><input type="text" id="askV" value="${esc(val || '')}" placeholder="${esc(ph)}"><div class="acts"><button class="btn" data-act="askok">OK</button></div>`);
  $('#sheet').ask = cb; const i = $('#askV'); i.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ACT.askok(); } }); setTimeout(() => i.focus(), 60);
}
ACT.askok = () => { const cb = $('#sheet').ask, v = $('#askV').value.trim(); closeSheet(); if (v && cb) cb(v); };
/* tags editor used by many forms */
const tagsInput = (id, tags = []) => `<input type="text" id="${id}" value="${esc((tags || []).join(', '))}" placeholder="comma, separated, tags">`;
const readTags = id => ($('#' + id)?.value || '').split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);

/* ── Quick capture: one tap from anywhere; sort it later ── */
function openCapture(pre = {}) {
  sheet(`<h3>Capture</h3><p class="hint">Catch it now, sort it later. Captures wait in your Inbox.</p>
    <div class="seg wrap" id="cpK">${[['thought', '思 Thought'], ['link', '鏈 Link'], ['quote', '引 Quote'], ['photo', '像 Photo / file'], ['voice', '聲 Voice memo']].map(([k, l]) => `<button data-act="cpkind" data-v="${k}" class="${(pre.type || 'thought') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div data-cp="link"><label for="cpUrl">Link</label><input type="text" id="cpUrl" placeholder="https://…" value="${esc(pre.url || '')}"></div>
    <div data-cp="photo"><label for="cpFile">Photo or file</label><input type="file" id="cpFile" accept="image/*,audio/*,video/*,application/pdf,.txt,.md"><p class="hint">Photos are reduced to 2000 px to save space. Files over 100 MB can’t be stored on GitHub.</p></div>
    <div data-cp="voice"><div class="row" style="margin-top:10px"><button class="btn" data-act="cprec" id="cpRec">● Record</button><span class="hint" id="cpRecT">${navigator.mediaDevices?.getUserMedia && window.MediaRecorder ? 'Up to 10 minutes.' : 'Voice recording is not supported in this browser. Use Photo / file to attach a recording instead.'}</span></div><audio id="cpAud" controls hidden style="width:100%;margin-top:8px"></audio></div>
    <label for="cpBody" id="cpBodyL">Your words</label><textarea id="cpBody" placeholder="What is it, and why did it catch you?">${esc(pre.body || '')}</textarea>
    <label for="cpTags">Tags</label>${tagsInput('cpTags')}
    <div class="acts"><button class="btn" data-act="cpsave">Save capture</button></div>`);
  ACT.cpkind($(`#cpK [data-v="${pre.type || 'thought'}"]`));
}
let REC = null;
Object.assign(ACT, {
  capture: () => openCapture(),
  cpkind: el => { $$('#cpK button').forEach(b => b.classList.toggle('on', b === el)); const k = el.dataset.v; $$('#sheet [data-cp]').forEach(x => x.hidden = x.dataset.cp !== k); $('#cpBodyL').textContent = k === 'quote' ? 'The quote, and where it comes from' : 'Your words'; },
  cprec: async el => {
    if (REC) { REC.rec.stop(); return; }
    try { const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const chunks = []; const rec = new MediaRecorder(stream);
      REC = { rec, start: Date.now() }; rec.ondataavailable = e => chunks.push(e.data);
      rec.onstop = () => { stream.getTracks().forEach(t => t.stop()); clearInterval(REC.iv); const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); $('#sheet').voice = blob; const a = $('#cpAud'); if (a) { a.src = URL.createObjectURL(blob); a.hidden = false; } if ($('#cpRec')) $('#cpRec').textContent = '● Record again'; REC = null; };
      rec.start(); el.textContent = '■ Stop'; REC.iv = setInterval(() => { const s = (Date.now() - REC.start) / 1000; if ($('#cpRecT')) $('#cpRecT').textContent = 'Recording ' + fmtT(s); if (s > 600) rec.stop(); }, 500);
    } catch (e) { toast('Microphone not available: ' + e.message, 5000); }
  },
  cpsave: async () => {
    const type = $('#cpK .on').dataset.v, body = $('#cpBody').value.trim(), url = $('#cpUrl').value.trim(), file = $('#cpFile')?.files?.[0], voice = $('#sheet').voice;
    if (type === 'link' && !url) return toast('Paste the link');
    if (type === 'photo' && !file) return toast('Choose a photo or file');
    if (type === 'voice' && !voice) return toast('Record something first');
    if (!body && !url && !file && !voice) return toast('Nothing to capture yet');
    const it = newItem('capture', { type, body, url, tags: readTags('cpTags'), status: 'inbox' });
    try { setBusy('Saving…');
      if (file) it.asset = await putAsset(file, file.name || 'capture');
      if (voice) it.asset = await putAsset(new File([voice], 'voice-memo.' + (voice.type.includes('mp4') ? 'm4a' : 'webm'), { type: voice.type }), 'voice memo');
      it.title = (body || url || it.asset?.name || type).split('\n')[0].slice(0, 70);
      await saveItem(it); closeSheet(); toast('Captured ✦ It’s waiting in your Inbox'); render();
    } catch (e) { toast('Not captured: ' + e.message, 6000); } finally { setBusy(null); }
  }
});

/* ════════ atelier: collections & field guides ════════ */
/* field types: text · long · list (one per line) · number · date · url · select · coords · rating · claim · color */
const COLT = {
  recipe: { g: '膳', label: 'Recipe', plural: 'Recipes', fields: [['cuisine', 'Cuisine', 'text'], ['serves', 'Serves', 'text'], ['time', 'Time', 'text'], ['ingredients', 'Ingredients (one per line: quantity — ingredient)', 'list'], ['steps', 'Instructions', 'long'], ['diet', 'Dietary & allergy notes', 'text'], ['source', 'Source (book, site, person)', 'text'], ['revisions', 'My revisions', 'long']] },
  food: { g: '食', label: 'Food', plural: 'Food', fields: [['where', 'Where I had it', 'text'], ['date', 'Date', 'date'], ['tasting', 'Tasting notes', 'long'], ['rating', 'Rating', 'rating']] },
  plant: { g: '草', label: 'Plant', plural: 'Plants & botany', fields: [['sci', 'Scientific name', 'text'], ['family', 'Family', 'text'], ['idconf', 'Identification', 'select', ['Unverified', 'Unsure', 'Likely', 'Confirmed by a reference', 'Confirmed by an expert']], ['observed', 'Observed on', 'date'], ['habitat', 'Habitat / where found', 'text'], ['season', 'Flowering / seasonal notes', 'text'], ['care', 'Care notes', 'long'], ['refs', 'References (one per line)', 'list']] },
  place: { g: '地', label: 'Location', plural: 'Locations', fields: [['address', 'Address or area', 'text'], ['coords', 'Map coordinates', 'coords'], ['privacy', 'Location privacy', 'select', ['Private: never export coordinates', 'Approximate in exports (about 1 km)', 'Exact in exports']], ['visited', 'Visit dates (one per line)', 'list'], ['links', 'Links (one per line)', 'list']] },
  album: { g: '聽', label: 'Album to hear', plural: 'Albums to listen', fields: [['artist', 'Artist', 'text'], ['year', 'Year', 'text'], ['status', 'Listening', 'select', ['To hear', 'Listening', 'Heard']], ['tracks', 'Tracks or favourite moments (one per line)', 'list'], ['links', 'Where to listen (one link per line)', 'list'], ['rating', 'Rating', 'rating']] },
  vintage: { g: '古', label: 'Vintage object', plural: 'Vintage & found', fields: [['maker', 'Maker / brand', 'text'], ['date', 'Approximate date (write “unknown” if unknown)', 'text'], ['dateclaim', 'How sure is the date?', 'claim'], ['materials', 'Materials', 'text'], ['condition', 'Condition', 'select', ['Unknown', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']], ['measure', 'Measurements', 'text'], ['provenance', 'Provenance (who owned it, where it came from)', 'long']] },
  aesthetic: { g: '美', label: 'Aesthetic', plural: 'Aesthetics', fields: [['colors', 'Colours (hex codes or names, one per line)', 'list'], ['materials', 'Materials & textures', 'text'], ['motifs', 'Motifs', 'text'], ['significance', 'Why it matters to me', 'long'], ['attrib', 'Source & attribution', 'text']] },
  symbol: { g: '符', label: 'Symbol', plural: 'Symbols & esoterica', fields: [['tradition', 'Tradition(s)', 'text'], ['sourcetext', 'Source text(s)', 'text'], ['teaching', 'What the source itself teaches', 'long'], ['history', 'Documented history (with citations)', 'long'], ['interp', 'Modern or my interpretations', 'long'], ['claim', 'Overall status', 'claim']] }
};
const colType = k => COLT[k] || (() => { const c = itemById(k); return c && !c.deleted ? { g: c.glyph || '類', label: c.title, plural: c.title, fields: c.fields || [], custom: true } : null; })();
const allColTypes = () => [...Object.entries(COLT).map(([k, v]) => [k, v]), ...items('ctype').map(c => [c.id, colType(c.id)])];

function fieldInput(key, label, type, val, opts) {
  const id = 'f_' + key;
  if (type === 'long') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-f="${key}" style="min-height:90px">${esc(val || '')}</textarea>`;
  if (type === 'list') return `<label for="${id}">${esc(label)}</label><textarea id="${id}" data-f="${key}" data-list="1" style="min-height:80px">${esc((val || []).join('\n'))}</textarea>`;
  if (type === 'select') return `<label for="${id}">${esc(label)}</label><select class="sel" id="${id}" data-f="${key}"><option value=""></option>${(opts || []).map(o => `<option ${val === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  if (type === 'claim') return `<label for="${id}">${esc(label)}</label>${claimSelect(id, val).replace('<select', `<select data-f="${key}"`)}`;
  if (type === 'rating') return `<label>${esc(label)}</label><div class="seg" data-f="${key}" data-rate="1">${[1, 2, 3, 4, 5].map(n => `<button data-act="segpick" data-v="${n}" class="${+val === n ? 'on' : ''}" aria-label="${n} of 5">${'✦'.repeat(n)}</button>`).join('')}</div>`;
  if (type === 'coords') return `<label for="${id}">${esc(label)} <span style="opacity:.7">(latitude, longitude)</span></label><div class="row"><input type="text" id="${id}" data-f="${key}" value="${esc(val || '')}" placeholder="14.5995, 120.9842" style="flex:1"><button class="btn ghost sm" data-act="geohere" data-for="${id}">Use my location</button></div>`;
  return `<label for="${id}">${esc(label)}</label><input type="${type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}" id="${id}" data-f="${key}" value="${esc(val || '')}">`;
}
function readFields() { const f = {}; $$('#sheet [data-f]').forEach(el => { const k = el.dataset.f; if (el.dataset.rate) f[k] = +($('.on', el)?.dataset.v || 0) || ''; else if (el.dataset.list) f[k] = el.value.split('\n').map(s => s.trim()).filter(Boolean); else f[k] = el.value.trim(); }); return f; }
const coordsOf = s => { const m = String(s || '').match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/); return m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180 ? [+m[1], +m[2]] : null; };

function viewCollect() {
  if (UI.open && itemById(UI.open)?.kind === 'col') return viewColItem(itemById(UI.open));
  UI.open = null;
  const types = allColTypes(), t = UI.colT || '*', q = (UI.colQ || '').toLowerCase();
  const list = items('col', i => (t === '*' || i.ctype === t) && (!q || JSON.stringify([i.title, i.fields, i.tags, i.body]).toLowerCase().includes(q)));
  const gallery = UI.colV !== 'list';
  V(`<div class="vh"><h2>Collect</h2><span class="sub">field guides for everything you love</span><span class="spacer"></span><button class="btn ghost sm" data-act="ctypenew">+ New kind</button><button class="btn sm" data-act="colnew">+ Add</button></div>
    <p class="lead">Recipes, plants, places, food, albums, vintage finds, aesthetics, symbols — or any kind you invent. Every item keeps its photos, sources and connections, and can grow into a <b>work</b>.</p>
    <div class="row"><div class="field" style="flex:1;min-width:200px"><span>${svgIcon('search')}</span><input type="text" data-in="colQ" value="${esc(UI.colQ || '')}" placeholder="Search this collection"></div>
      <div class="seg" style="min-width:150px"><button data-act="colview" data-v="gallery" class="${gallery ? 'on' : ''}">Gallery</button><button data-act="colview" data-v="list" class="${gallery ? '' : 'on'}">List</button></div></div>
    <div class="chips"><button class="chip ${t === '*' ? 'on' : ''}" data-act="colt" data-v="*">All<span class="n">${items('col').length}</span></button>${types.map(([k, c]) => `<button class="chip ${t === k ? 'on' : ''}" data-act="colt" data-v="${esc(k)}"><span class="g">${esc(c.g)}</span>${esc(c.plural)}<span class="n">${items('col', i => i.ctype === k).length}</span></button>`).join('')}</div>
    ${t !== '*' && colType(t)?.custom ? `<div class="row" style="margin:-4px 0 10px"><button class="btn ghost sm" data-act="ctypeedit" data-id="${esc(t)}">Edit this kind’s fields</button></div>` : ''}
    ${list.length ? (gallery ? `<div class="cgal">${list.map(i => { const c = colType(i.ctype) || { g: '?', label: '' }; const ph = (i.photos || [])[0];
        return `<button class="cg" data-act="colopen" data-id="${i.id}">${ph ? `<img data-asset="${esc(ph.path)}" alt="">` : `<span class="cgg">${esc(c.g)}</span>`}<span class="cgt"><span class="meta">${esc(c.label)}</span><b>${esc(i.title || 'Untitled')}</b></span></button>`; }).join('')}</div>`
      : list.map(i => { const c = colType(i.ctype) || { g: '?', label: '' }; return `<div class="card idea" data-act="colopen" data-id="${i.id}"><div class="meta">${esc(c.g)} ${esc(c.label)}${(i.tags || []).length ? ' · #' + i.tags.map(esc).join(' #') : ''}</div><h3 style="margin-top:4px">${esc(i.title || 'Untitled')}</h3><div class="hint">${esc(summaryOf(i, c))}</div></div>`; }).join(''))
      : `<div class="empty"><b>集</b>${t === '*' ? 'Nothing collected yet. Tap “+ Add”.' : 'Nothing of this kind yet.'}</div>`}`);
  hydrateAssets($('#view'));
}
const summaryOf = (i, c) => (c.fields || []).map(([k]) => i.fields?.[k]).filter(v => v && typeof v !== 'object' && String(v).length < 80).slice(0, 3).join(' · ') || (i.body || '').slice(0, 120);

function viewColItem(it) {
  const c = colType(it.ctype) || { g: '?', label: 'Unknown kind', fields: [] };
  const val = (k, type) => { const v = it.fields?.[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) return '';
    if (type === 'list') return `<ul>${v.map(x => `<li>${/^https?:\/\//.test(x) ? `<a href="${esc(x)}" target="_blank" rel="noopener">${esc(x)}</a>` : esc(x)}</li>`).join('')}</ul>`;
    if (type === 'rating') return '✦'.repeat(+v) + ` <span class="hint">(${v} of 5)</span>`;
    if (type === 'claim') return claimPill(v);
    if (type === 'coords') { const ll = coordsOf(v); return ll ? `${esc(v)} · <a href="https://www.openstreetmap.org/?mlat=${ll[0]}&mlon=${ll[1]}#map=15/${ll[0]}/${ll[1]}" target="_blank" rel="noopener">Open map ↗</a>` : esc(v); }
    if (k === 'colors' && Array.isArray(v)) return v.map(x => `<span class="swatch" style="--sw:${esc(x)}"></span>${esc(x)}`).join(' ');
    return `<span style="white-space:pre-wrap">${esc(v)}</span>`; };
  const ll = c.fields.some(f => f[2] === 'coords') ? coordsOf(it.fields?.coords) : null;
  V(`<div class="vh"><button class="ib" data-act="colback" aria-label="Back to collection">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">${esc(c.g)} ${esc(c.label)}</div><h2 class="ttl">${esc(it.title || 'Untitled')}</h2></div>
      <button class="btn ghost sm" data-act="colhist" data-id="${it.id}">History</button><button class="btn ghost sm" data-act="colexp" data-id="${it.id}">Export</button><button class="btn sm" data-act="coledit" data-id="${it.id}">Edit</button></div>
    ${(it.photos || []).length ? `<div class="photos">${it.photos.map((p, i) => `<figure><img data-asset="${esc(p.path)}" alt="${esc(p.caption || '')}">${p.caption ? `<figcaption>${esc(p.caption)}</figcaption>` : ''}</figure>`).join('')}</div>` : ''}
    <div class="card"><dl class="dl">${c.fields.map(([k, l, ty]) => { const h = val(k, ty); return h ? `<dt>${esc(l.replace(/\s*\(.*\)$/, ''))}</dt><dd>${h}</dd>` : ''; }).join('') || '<p class="hint">No details yet. Tap Edit.</p>'}</dl>
      ${it.body ? `<div class="meta" style="margin-top:12px">Notes</div><div class="prose">${esc(it.body)}</div>` : ''}
      ${(it.tags || []).length ? `<div class="tags">${it.tags.map(x => `<span class="tag">#${esc(x)}</span>`).join('')}</div>` : ''}</div>
    ${ll && !/^Private/.test(it.fields?.privacy || 'Private') ? `<div class="card"><iframe class="osm" title="Map" loading="lazy" src="https://www.openstreetmap.org/export/embed.html?bbox=${ll[1] - .01},${ll[0] - .006},${ll[1] + .01},${ll[0] + .006}&layer=mapnik&marker=${ll[0]},${ll[1]}"></iframe></div>` : ll ? `<p class="hint">Map hidden because this place is marked Private. It is never shown in exports.</p>` : ''}
    ${linksPanel(it)}
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="coltowork" data-id="${it.id}">Develop into a work…</button><span class="spacer"></span><button class="btn danger sm" data-act="coldel" data-id="${it.id}">Delete</button></div>`);
  hydrateAssets($('#view'));
}
function colSheet(it) {
  const isNew = !it.fields; const c = colType(it.ctype);
  sheet(`<h3>${isNew ? 'Add' : 'Edit'} · ${esc(c?.label || '')}</h3>
    ${isNew ? `<label>Kind</label><select class="sel" id="clT">${allColTypes().map(([k, t]) => `<option value="${esc(k)}" ${k === it.ctype ? 'selected' : ''}>${esc(t.g)} ${esc(t.label)}</option>`).join('')}</select>` : ''}
    <label for="clTitle">Name</label><input type="text" id="clTitle" value="${esc(it.title || '')}">
    <div id="clF">${(c?.fields || []).map(([k, l, ty, o]) => fieldInput(k, l, ty, it.fields?.[k], o)).join('')}</div>
    <label>Photos</label><div class="photos sm">${(it.photos || []).map((p, i) => `<figure><img data-asset="${esc(p.path)}" alt=""><input type="text" data-cap="${i}" value="${esc(p.caption || '')}" placeholder="Caption / credit"><button class="rx" data-act="clphdel" data-i="${i}" aria-label="Remove photo">×</button></figure>`).join('')}</div>
    <input type="file" id="clPh" accept="image/*" multiple><p class="hint">JPEG, PNG, WebP or HEIC. Large photos are reduced to 2000 px.</p>
    <label for="clBody">Notes</label><textarea id="clBody">${esc(it.body || '')}</textarea>
    <label for="clTags">Tags</label>${tagsInput('clTags', it.tags)}
    <div class="acts"><button class="btn" data-act="colsave">Save</button></div>`);
  $('#sheet').it = it; hydrateAssets($('#sheet'));
  $('#clT')?.addEventListener('change', e => { it.ctype = e.target.value; const f = readFields(); it.fields = null; it.fields = undefined; colSheet(Object.assign(it, { _pre: f })); });
}
Object.assign(ACT, {
  colt: el => { UI.colT = el.dataset.v; render(); },
  colview: el => { UI.colV = el.dataset.v; render(); },
  colopen: el => { UI.open = el.dataset.id; render(); $('#view').scrollTop = 0; },
  colback: () => { UI.open = null; render(); },
  colnew: () => colSheet(newItem('col', { ctype: UI.colT && UI.colT !== '*' ? UI.colT : 'recipe', fields: undefined, photos: [] })),
  coledit: el => colSheet(JSON.parse(JSON.stringify(itemById(el.dataset.id)))),
  clphdel: el => { if (!armed(el, '?')) return; const it = $('#sheet').it; it.photos.splice(+el.dataset.i, 1); el.closest('figure').remove(); },
  colsave: async () => {
    const it = $('#sheet').it; const title = $('#clTitle').value.trim(); if (!title) return toast('Give it a name');
    $$('#sheet [data-cap]').forEach(x => { if (it.photos[+x.dataset.cap]) it.photos[+x.dataset.cap].caption = x.value.trim(); });
    Object.assign(it, { title, fields: readFields(), body: $('#clBody').value, tags: readTags('clTags') }); delete it._pre;
    const files = [...($('#clPh').files || [])];
    try { if (files.length) setBusy('Adding photos…'); for (const f of files) { it.photos = it.photos || []; it.photos.push(Object.assign(await putAsset(f, title), { caption: '' })); }
      const live = itemById(it.id); await saveItem(live ? Object.assign(live, it) : it); closeSheet(); UI.view = 'collect'; UI.open = it.id; render(); toast('Saved ✦');
    } catch (e) { toast('Not saved: ' + e.message, 6000); } finally { setBusy(null); }
  },
  coldel: el => { if (!armed(el)) return; trashItem(itemById(el.dataset.id)); UI.open = null; render(); },
  colhist: el => { const it = itemById(el.dataset.id); openHistory('item:' + it.id, it.title, d => { Object.assign(it, d); saveItem(it); }, d => [d.title, ...Object.values(d.fields || {}).map(v => Array.isArray(v) ? v.join(', ') : v)].filter(Boolean).join(' · ').slice(0, 300)); },
  colexp: el => { const it = itemById(el.dataset.id); download(slug(it.title || 'item') + '.md', itemMarkdown(it)); toast('Markdown file ready. Photos stay in your library (quill/assets).', 4000); },
  coltowork: el => { const it = itemById(el.dataset.id); newWorkFrom('item:' + it.id, it.title); },
  geohere: el => { if (!navigator.geolocation) return toast('Location is not available in this browser'); toast('Finding you…', 1500);
    navigator.geolocation.getCurrentPosition(p => { $('#' + el.dataset.for).value = p.coords.latitude.toFixed(5) + ', ' + p.coords.longitude.toFixed(5); }, e => toast('Location not available: ' + e.message, 4000), { enableHighAccuracy: true, timeout: 15000 }); },
  /* custom kinds of collection */
  ctypenew: () => ctypeSheet(newItem('ctype', { glyph: '類', fields: [['notes2', 'Details', 'long']] })),
  ctypeedit: el => ctypeSheet(JSON.parse(JSON.stringify(itemById(el.dataset.id)))),
  ctypesave: () => {
    const it = $('#sheet').it, title = $('#ctN').value.trim(); if (!title) return toast('Name this kind');
    const fields = $('#ctF').value.split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => { const [lab, ty] = l.split('|').map(s => s.trim()); const t = ['text', 'long', 'list', 'number', 'date', 'url', 'rating', 'coords', 'claim'].includes((ty || '').toLowerCase()) ? ty.toLowerCase() : 'text'; return ['c' + i + '_' + slug(lab).replace(/\W+/g, '').toLowerCase().slice(0, 12), lab, t]; });
    if (!fields.length) return toast('Add at least one field');
    const old = it.fields || []; fields.forEach(f => { const o = old.find(x => x[1] === f[1]); if (o) f[0] = o[0]; });
    Object.assign(it, { title, glyph: [...($('#ctG').value.trim() || '類')][0], fields }); const live = itemById(it.id); saveItem(live ? Object.assign(live, it) : it); closeSheet(); UI.colT = it.id; render(); toast('Kind saved ✦');
  }
});
function ctypeSheet(it) {
  sheet(`<h3>${it.title ? 'Edit kind' : 'New kind of collection'}</h3><p class="hint">Invent any kind: tea, fossils, typefaces, rituals, films to watch… Existing items keep their data when you change fields.</p>
    <div class="two"><div><label for="ctN">Name</label><input type="text" id="ctN" value="${esc(it.title || '')}" placeholder="e.g. Teas"></div><div style="flex:0 0 90px"><label for="ctG">Glyph</label><input type="text" id="ctG" value="${esc(it.glyph || '類')}" maxlength="2"></div></div>
    <label for="ctF">Fields — one per line, as “Label | type”</label><textarea id="ctF" style="min-height:150px">${esc((it.fields || []).map(f => f[1] + ' | ' + f[2]).join('\n'))}</textarea>
    <p class="hint">Types: text · long · list · number · date · url · rating · coords · claim</p>
    <div class="acts"><button class="btn" data-act="ctypesave">Save kind</button></div>`);
  $('#sheet').it = it;
}
/* readable Markdown for any item (used by Export, backups and works) */
function itemMarkdown(it, { forExport = true } = {}) {
  let md = `# ${it.title || 'Untitled'}\n\n`;
  if (it.kind === 'col') { const c = colType(it.ctype) || { label: '', fields: [] }; md += `*${c.label}*\n\n`;
    for (const [k, l, ty] of c.fields) { let v = it.fields?.[k]; if (v == null || v === '' || (Array.isArray(v) && !v.length)) continue;
      if (ty === 'coords') { const priv = it.fields?.privacy || 'Private'; const ll = coordsOf(v); if (/^Private/.test(priv) || !ll) continue; if (/^Approx/.test(priv)) v = ll.map(x => x.toFixed(2)).join(', ') + ' (approximate)'; }
      if (ty === 'claim') v = CLAIMS[v]?.label || v; if (ty === 'rating') v = v + ' / 5';
      md += Array.isArray(v) ? `**${l.replace(/\s*\(.*\)$/, '')}**\n\n${v.map(x => '- ' + x).join('\n')}\n\n` : `**${l.replace(/\s*\(.*\)$/, '')}:** ${v}\n\n`; }
    if ((it.photos || []).length) md += `**Photos:** ${it.photos.map(p => `${p.path}${p.caption ? ' (' + p.caption + ')' : ''}`).join('; ')}\n\n`; }
  if (it.body) md += it.body + '\n\n';
  if ((it.tags || []).length) md += 'Tags: ' + it.tags.map(t => '#' + t).join(' ') + '\n\n';
  if ((it.links || []).length) md += '## Connections\n\n' + it.links.map(l => `- ${l.rel || 'related to'} **${refInfo(l.to).label}**${l.claim ? ` [${CLAIMS[l.claim]?.label}]` : ''}${l.note ? ': ' + l.note : ''}${l.src ? ` (source: ${l.src})` : ''}`).join('\n') + '\n';
  return md;
}
;(window.__q = window.__q || []).push('q3');
