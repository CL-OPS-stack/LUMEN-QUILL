'use strict';
/* ════════ reliability ════════ */
// 1. never fail silently when device storage is full
LS.set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) {
  if (!k.startsWith('scrip.lib') && !k.startsWith('quill.mtext')) { if (!LS.warned || Date.now() - LS.warned > 60000) { LS.warned = Date.now(); toast('⚠ This device’s storage is full. Your work is still being saved to GitHub. Make a backup in Settings and free some space.', 8000); } }
  return false; } };
// 2. save everything the moment the app is left or closed
function flushAll() {
  const ta = $('#draft'); if (ta && ta.dataset.pid && getDraft(ta.dataset.pid, ta.dataset.sid).text !== ta.value) setDraft(ta.dataset.pid, ta.dataset.sid, ta.value);
  if (!canWrite()) return;
  for (const k of Object.keys(localStorage)) if (k.startsWith('scrip.draft.')) { const [, , pid, sid] = k.split('.'); if (getDraft(pid, sid).dirty) pushDraft(pid, sid); }
  if (LS.get('scrip.dirty', false)) pushState();
  for (const k of Object.keys(localStorage)) if (k.startsWith('lumen.doc.media/')) { const id = k.slice(16); if (getMdoc(id).dirty) pushMdoc(id); }
  flushItems();
}
addEventListener('pagehide', flushAll);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushAll(); });
// 3. one-tap full backup of everything
async function fullBackup() {
  setBusy('Packing your whole library…');
  try {
    await loadScript(CDN_JSZIP); indexSources(); const zip = new JSZip(), day = new Date().toISOString().slice(0, 10);
    zip.file('quill/state.json', JSON.stringify(ST, null, 1));
    const libm = LS.get('lumen.libm', null); if (libm) zip.file('quill/library.json', JSON.stringify(libm, null, 1));
    let nd = 0, nn = 0;
    for (const p of live(ST.projects)) for (const s of p.sections) { const t = getDraft(p.id, s.id).text; if (t) { zip.file(`quill/drafts/${p.id}/${s.id}.md`, t); zip.file(`readable/${slug(p.title)}/${String(p.sections.indexOf(s) + 1).padStart(2, '0')} ${slug(s.title)}.md`, `# ${s.title}\n\n${t}`); nd++; } }
    for (const b of Object.values(LIB.books)) { const d = LS.get('lumen.doc.' + b.path, null); const anns = mergeById(b.anns || [], (d?.annotations || []).filter(a => !a.deleted)); if (!anns.length && !b.source) continue; nn += anns.length;
      zip.file(`annotations/${b.path.replace(/[\\/:*?"<>|]+/g, '__')}.json`, JSON.stringify({ book: b.path, title: b.title, source: d?.source || b.source, annotations: anns }, null, 1)); }
    for (const k of Object.keys(localStorage)) if (k.startsWith('quill.mtext.')) zip.file(`media/${k.slice(12)}.md`, LS.get(k, ''));
    for (const p of live(ST.projects)) zip.file(`readable/${slug(p.title)}.md`, buildMarkdown(p));
    let ni = 0, na = 0; for (const it of AT.items.values()) { zip.file(itemPath(it), JSON.stringify(stripLocal(it), null, 1)); ni++;
      if (!it.deleted && it.kind !== 'ctype') zip.file(`readable/${KLABEL[it.kind] || it.kind}/${slug(it.title || it.id)}.${it.kind === 'transcript' ? 'srt' : 'md'}`, it.kind === 'concept' ? conceptMarkdown(it) : it.kind === 'song' ? songText(it) : it.kind === 'transcript' ? trExport(it, 'srt') : it.kind === 'canvas' && it.mode === 'jewelry' ? specMarkdown(it) : itemMarkdown(it)); }
    try { for (const p of [...TREE.keys()].filter(k => k.startsWith(ASSET_DIR + '/')).concat([...AT.blobQ])) { const rec = await IDB.get('blobs', p); if (rec?.blob) { zip.file(p, rec.blob); na++; } } } catch {}
    zip.file('README.txt', `Lumen Quill backup — ${day}\n\n${live(ST.projects).length} works, ${nd} drafted sections, ${live(ST.ideas).length} ideas, ${nn} reading notes, ${ni} atelier items, ${na} pictures/recordings kept on this device.\n\nreadable/ holds your writing as plain Markdown files you can open anywhere.\nThe other folders mirror your GitHub library repo and can be uploaded back to restore.\n`);
    download(`lumen-quill-backup-${day}.zip`, await zip.generateAsync({ type: 'blob' }), 'application/zip'); toast('Backup ready ✦');
  } catch (e) { toast('Backup failed: ' + e.message, 6000); } finally { setBusy(null); }
}
ACT.backup = fullBackup;

/* settings */
function openSettings() {
  sheet(`<h3>Settings</h3><div class="hint" style="color:#ffe7a1">Lumen Quill v${BUILD} · Celestial atelier</div>
    <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="chkupd">Check for updates</button><button class="btn ghost sm" data-act="reloadapp">Reload app</button><button class="btn ghost sm" data-act="backup">Download full backup</button></div>
    <p class="hint">Your library repository holds your books, reading notes and writing. Quill saves its writing in a <b>quill/</b> folder there. The reader uses the same connection.</p>
    <label for="cRepo">Library repository</label><input type="text" id="cRepo" value="${esc(CFG.owner && CFG.repo ? CFG.owner + '/' + CFG.repo : '')}" placeholder="username/LUMEN-LIBRARIES-ARCHIVE" autocapitalize="off">
    <div class="two"><div><label for="cBr">Branch</label><input type="text" id="cBr" value="${esc(CFG.branch)}"></div><div><label for="cNd">Lumen notes folder</label><input type="text" id="cNd" value="${esc(CFG.notesDir)}"></div></div>
    <label for="cTok">Access token</label><input type="password" id="cTok" value="${esc(CFG.token)}" placeholder="github_pat_…" autocomplete="off">
    <label>Writing page</label><div class="seg" id="cPaper"><button data-act="segpick" data-v="ink" class="${document.body.dataset.paper === 'ink' ? 'on' : ''}">Ink (dark)</button><button data-act="segpick" data-v="ivory" class="${document.body.dataset.paper === 'ivory' ? 'on' : ''}">Ivory paper</button></div>
    <div class="hint" id="cOut" style="margin-top:10px"></div>
    ${settingsExtra()}
    <div class="acts"><button class="btn ghost" data-act="ctest">Test</button><button class="btn" data-act="csave">Save</button></div>`);
}
function readCfg() { const m = $('#cRepo').value.trim().replace(/\.git$/, '').match(/(?:github\.com[/:])?([\w.-]+)\/([\w.-]+)\/?$/); return { owner: m?.[1] || '', repo: m?.[2] || '', branch: $('#cBr').value.trim() || 'main', notesDir: clean($('#cNd').value) || 'annotations', token: $('#cTok').value.trim() }; }
ACT.ctest = async () => { const prev = CFG; CFG = Object.assign({}, CFG, readCfg()); $('#cOut').textContent = 'Consulting GitHub…'; try { const d = await GH.json(''); $('#cOut').textContent = `✦ Connected to ${d.full_name} · ${d.permissions?.push ? 'write access ✓' : 'read-only'}`; } catch (e) { $('#cOut').textContent = '✕ ' + e.message; } CFG = prev; };
ACT.csave = () => { if ($('#sttU')) LS.set('quill.stt', { url: $('#sttU').value.trim() || STT_DEF.url, model: $('#sttM').value.trim() || STT_DEF.model, lang: $('#sttL').value.trim(), key: $('#sttK').value.trim() });
  CFG = Object.assign({}, CFG, readCfg()); LS.set('scrip.cfg', CFG); shareCfg(true); const paper = $('#cPaper .on')?.dataset.v || 'ink'; document.body.dataset.paper = paper; LS.set('scrip.paper', paper); closeSheet(); LIB = { files: {}, books: {} }; loadAll(); };

function shareCfg(tell) {
  const c = { owner: CFG.owner, repo: CFG.repo, branch: CFG.branch, notesDir: CFG.notesDir, token: CFG.token, booksDir: CFG.booksDir || 'books' };
  LS.set('lumen.cfg', Object.assign({}, LS.get('lumen.cfg', {}), c));
  if (tell) try { $('#reader').contentWindow?.postMessage({ lumen: 'cfg', cfg: c }, location.origin); } catch {}
}
/* Android back button */
window.lumenBack = () => {
  if (!$('#modal').hidden) { closeSheet(); return true; }
  if (UI.view === 'read') { try { if ($('#reader').contentWindow?.lumenBack?.()) return true; } catch {} UI.view = 'sources'; render(); return true; }
  if (UI.view === 'projects' && UI.pid) { UI.pid = null; render(); return true; }
  if (UI.view === 'media' && UI.mid) { stopMedia(); UI.mid = null; render(); return true; }
  if (UI.open) { if (S.wire) endWire(); UI.open = null; S.it = null; SC.it = null; render(); return true; }
  if (UI.view !== 'sources') { UI.view = 'sources'; render(); return true; }
  return false;
};
/* celestial backdrop: golden geometry around a sun, silver orbits with blue pearls, stars and light streaks */
function drawBackdrop() {
  const svg = $('#ring'), W = innerWidth, H = innerHeight, M = Math.max(W, H), cx = W / 2, cy = Math.min(H * .16, 150);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const G = 'rgba(233,196,106,', r0 = Math.min(W, H) * .2;
  let geo = '';
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; geo += `<circle cx="${cx + Math.cos(a) * r0 * .5}" cy="${cy + Math.sin(a) * r0 * .5}" r="${r0 * .5}" fill="none" stroke="${G}.22)" stroke-width=".8"/>`; }
  const tri = k => Array.from({ length: 3 }, (_, i) => { const a = -Math.PI / 2 + k * Math.PI / 3 + i * 2 * Math.PI / 3; return `${cx + Math.cos(a) * r0 * 1.02},${cy + Math.sin(a) * r0 * 1.02}`; }).join(' ');
  geo += `<polygon points="${tri(0)}" fill="none" stroke="${G}.25)" stroke-width=".8"/><polygon points="${tri(1)}" fill="none" stroke="${G}.25)" stroke-width=".8"/>`;
  [1.02, 1.32, 1.9, 2.6, 3.5].forEach((k, i) => { geo += `<circle cx="${cx}" cy="${cy}" r="${r0 * k}" fill="none" stroke="${G}${.32 - i * .05})" stroke-width="${i ? .7 : 1.1}" ${i === 2 ? 'stroke-dasharray="2 6"' : ''}/>`; });
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; geo += `<line x1="${cx + Math.cos(a) * r0 * 1.32}" y1="${cy + Math.sin(a) * r0 * 1.32}" x2="${cx + Math.cos(a) * r0 * (i % 2 ? 1.6 : 1.9)}" y2="${cy + Math.sin(a) * r0 * (i % 2 ? 1.6 : 1.9)}" stroke="${G}.22)" stroke-width=".7"/>`; }
  const eq = ['e^{iπ}+1=0', 'φ = (1+√5)/2', '∮ E·dA = Q/ε₀', 'ds² = −c²dt² + dx²', 'ψ(x,t)', '∇×B = μ₀J', 'π r²', '√2', 'Σ 1/n²  = π²/6', 'ħ ω'];
  const ring = (rr, i) => `<path id="eqp${i}" d="M${cx - rr},${cy}a${rr},${rr} 0 1,1 ${2 * rr},0a${rr},${rr} 0 1,1 ${-2 * rr},0" fill="none"/><text font-family="Cormorant Garamond, Georgia, serif" font-style="italic" font-size="${Math.max(11, rr * .05)}" fill="${G}.30)"><textPath href="#eqp${i}">${(eq.join('   ·   ') + '   ·   ').repeat(3)}</textPath></text>`;
  const orbits = [[.62, .25, -18, 3], [.85, .32, 12, 4], [1.15, .2, -6, 5]].map(([k, e, rot, n], i) => { const rx = M * k * .5, ry = rx * e, ox = cx, oy = H * .62;
    let o = `<ellipse cx="${ox}" cy="${oy}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(205,214,236,.28)" stroke-width="1" transform="rotate(${rot} ${ox} ${oy})"/>`;
    for (let j = 0; j < n; j++) { const t = j / n * Math.PI * 2 + i, x = ox + Math.cos(t) * rx, y = oy + Math.sin(t) * ry, pr = 3 + ((i + j) % 3) * 2.2;
      o += `<g transform="rotate(${rot} ${ox} ${oy})"><circle cx="${x}" cy="${y}" r="${pr * 2.4}" fill="url(#pearlGlow)"/><circle cx="${x}" cy="${y}" r="${pr}" fill="url(#pearl)"/></g>`; }
    return `<g class="ringg" style="transform-origin:${ox}px ${oy}px;--d:${420 + i * 160}s;--dir:${i % 2 ? 'reverse' : 'normal'}">${o}</g>`; }).join('');
  svg.innerHTML = `<defs><radialGradient id="pearl" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#f2f8ff"/><stop offset=".25" stop-color="#9cc4ff"/><stop offset=".65" stop-color="#2f5bff"/><stop offset="1" stop-color="#0a1650"/></radialGradient>
      <radialGradient id="pearlGlow"><stop offset="0" stop-color="rgba(120,170,255,.45)"/><stop offset="1" stop-color="rgba(120,170,255,0)"/></radialGradient>
      <radialGradient id="sun"><stop offset="0" stop-color="#fff6d0"/><stop offset=".22" stop-color="#ffc060"/><stop offset=".5" stop-color="rgba(255,138,61,.55)"/><stop offset="1" stop-color="rgba(255,138,61,0)"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${r0 * .85}" fill="url(#sun)" opacity=".75"/>
    <g class="ringg" style="transform-origin:${cx}px ${cy}px;--d:600s;--dir:normal">${geo}</g>
    <g class="ringg" style="transform-origin:${cx}px ${cy}px;--d:900s;--dir:reverse">${ring(r0 * 2.25, 0)}</g>${orbits}`;
  const c = $('#sky'), dpr = Math.min(devicePixelRatio || 1, 2); c.width = W * dpr; c.height = H * dpr; const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const tint = ['255,255,255', '169,205,255', '255,230,166', '255,179,228', '159,240,255'];
  const stars = Array.from({ length: W < 700 ? 90 : 170 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.2 + .2, ph: Math.random() * 6, sp: Math.random() * .03 + .005, c: tint[Math.random() * tint.length | 0] }));
  let streak = null, next = performance.now() + 4000;
  cancelAnimationFrame(drawBackdrop.raf);
  const loop = now => { if (document.hidden || document.body.classList.contains('still')) { drawBackdrop.raf = requestAnimationFrame(loop); return; }
    ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
    for (const p of stars) { p.ph += p.sp; const a = (Math.sin(p.ph) + 1) / 2; ctx.fillStyle = `rgba(${p.c},${.15 + a * .75})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.7 + a * .5), 0, 6.283); ctx.fill();
      if (p.r > 1.15 && a > .85) { ctx.strokeStyle = `rgba(${p.c},${(a - .85) * 3})`; ctx.lineWidth = .6; ctx.beginPath(); ctx.moveTo(p.x - 5, p.y); ctx.lineTo(p.x + 5, p.y); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x, p.y + 5); ctx.stroke(); } }
    if (!streak && now > next) { const a = Math.random() * Math.PI * 2; streak = { x: cx, y: cy, a, v: 0, life: 0, hue: Math.random() * 360 }; }
    if (streak) { const s2 = streak; s2.life++; s2.v += .9; const x2 = s2.x + Math.cos(s2.a) * s2.v * s2.life * .35, y2 = s2.y + Math.sin(s2.a) * s2.v * s2.life * .35, x1 = s2.x + Math.cos(s2.a) * s2.v * s2.life * .2, y1 = s2.y + Math.sin(s2.a) * s2.v * s2.life * .2;
      const g = ctx.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, `hsla(${s2.hue},100%,75%,0)`); g.addColorStop(1, `hsla(${s2.hue},100%,85%,.7)`); ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (s2.life > 60) { streak = null; next = now + 5000 + Math.random() * 9000; } }
    drawBackdrop.raf = requestAnimationFrame(loop); };
  drawBackdrop.raf = requestAnimationFrame(loop);
}

/* boot */
$$('[data-i]').forEach(el => { if (!el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', svgIcon(el.dataset.i)); });
$$('.glyphbar').forEach(b => b.dataset.glyphs = randGlyphs(70));
document.body.dataset.paper = LS.get('scrip.paper', 'ink');
if (matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('still');
drawBackdrop(); addEventListener('resize', debounce(drawBackdrop, 300));
addEventListener('beforeunload', () => { if (SESS) toggleSession(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) (fn => document.readyState === 'complete' ? fn() : addEventListener('load', fn))(() => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {}));
if (GH.ready()) shareCfg(false);
setSync(GH.ready() ? 'syncing' : 'local', GH.ready() ? '' : 'Not connected');
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  else if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); openCapture(); }
  else if (e.key === 'Escape' && !$('#modal').hidden) closeSheet();
});
atLoading.then(() => { render(); loadAll(); });
;(window.__q = window.__q || []).push('q6');
