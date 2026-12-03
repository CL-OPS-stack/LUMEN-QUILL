'use strict';
/* ════════ atelier: music (songs, chords, melodies, album projects) ════════ */
/* Lyrics with chords written inline: [Am]Under the [F]lantern. Melodies can be
   written in ABC notation and shown as sheet music. Quill does not record, mix
   or master audio; link your recordings as files or media instead. */
const SECT = ['Intro', 'Verse', 'Pre-chorus', 'Chorus', 'Bridge', 'Solo', 'Outro', 'Melody (ABC)', 'Notes'];
const NOTES_S = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], NOTES_F = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const transChord = (ch, n, flat) => ch.replace(/^([A-G])([#b]?)/, (m, r, a) => { const i = (NOTES_S.indexOf(r) + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 120 + n) % 12; return (flat ? NOTES_F : NOTES_S)[i]; }).replace(/\/([A-G])([#b]?)/, (m, r, a) => '/' + (flat ? NOTES_F : NOTES_S)[(NOTES_S.indexOf(r) + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 120 + n) % 12]);
const transText = (t, n, flat) => t.replace(/\[([A-G][#b]?[^\]\s]*)\]/g, (m, c) => '[' + transChord(c, n, flat) + ']');
function chordLine(line) {
  if (!/\[[A-G]/.test(line)) return `<div class="ly">${esc(line) || '&nbsp;'}</div>`;
  const parts = line.split(/(\[[^\]]+\])/); let h = '', ch = '';
  for (const p of parts) { if (/^\[[^\]]+\]$/.test(p)) { if (ch) h += `<span class="cs"><b>${esc(ch)}</b>&nbsp;</span>`; ch = p.slice(1, -1); continue; } if (!p && !ch) continue; h += `<span class="cs"><b>${esc(ch) || '&nbsp;'}</b>${esc(p) || '&nbsp;'}</span>`; ch = ''; }
  if (ch) h += `<span class="cs"><b>${esc(ch)}</b>&nbsp;</span>`; return `<div class="ly cl">${h}</div>`;
}
const plainChart = t => t.split('\n').map(line => { if (!/\[[A-G]/.test(line)) return line; let top = '', bot = ''; for (const p of line.split(/(\[[^\]]+\])/)) { if (/^\[[^\]]+\]$/.test(p)) { top = top.padEnd(bot.length) + p.slice(1, -1) + ' '; } else bot += p; } return top.trimEnd() + '\n' + bot; }).join('\n');

function viewMusic() {
  const it = UI.open && itemById(UI.open);
  if (it && it.kind === 'song') return viewSong(it);
  if (it && it.kind === 'record') return viewRecord(it);
  UI.open = null;
  const songs = items('song'), recs = items('record');
  V(`<div class="vh"><h2>Music</h2><span class="sub">songs · chords · melodies · albums</span><span class="spacer"></span><button class="btn ghost sm" data-act="recnew">+ Album project</button><button class="btn sm" data-act="songnew">+ Song</button></div>
    <p class="lead">Write lyrics with chords inline — <code>[Am]Under the [F]lantern</code> — arrange sections, set key and tempo, transpose, and sketch melodies in <b>ABC notation</b>. Group songs into album projects with track order and credits. Albums you want to <i>listen</i> to live in <b>Collect</b>.</p>
    ${recs.length ? `<div class="meta" style="margin:8px 0">Album projects</div><div class="grid2">${recs.map(r => `<div class="card idea" data-act="musopen" data-id="${r.id}"><div class="meta">輯 Album project · ${(r.tracks || []).length} tracks</div><h3 style="margin-top:4px">${esc(r.title)}</h3><div class="body">${esc(r.concept || '')}</div></div>`).join('')}</div>` : ''}
    <div class="meta" style="margin:14px 0 8px">Songs</div>
    ${songs.length ? `<div class="grid2">${songs.map(s => `<div class="card idea" data-act="musopen" data-id="${s.id}"><div class="meta">樂 ${esc([s.key, s.tempo && s.tempo + ' bpm', s.meter, s.status].filter(Boolean).join(' · ') || 'Song')}</div><h3 style="margin-top:4px">${esc(s.title)}</h3><div class="body">${esc((s.sections || []).find(x => x.text && !/ABC|Notes/.test(x.type))?.text.replace(/\[[^\]]+\]/g, '').slice(0, 160) || '')}</div></div>`).join('')}</div>` : `<div class="empty"><b>樂</b>No songs yet.</div>`}`);
}
function viewSong(s) {
  const prev = UI.songTab === 'preview';
  V(`<div class="vh"><button class="ib" data-act="musback" aria-label="All music">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">樂 Song</div><h2 class="ttl">${esc(s.title)}</h2></div>
      <button class="btn ghost sm" data-act="songhist">History</button><button class="btn ghost sm" data-act="songexp">Export</button></div>
    <div class="seg ptabs" style="max-width:360px"><button data-act="songtab" data-v="edit" class="${prev ? '' : 'on'}">Write</button><button data-act="songtab" data-v="preview" class="${prev ? 'on' : ''}">Chord chart</button></div>
    <div class="card"><div class="songmeta">${[['title', 'Title', 'text'], ['key', 'Key', 'text'], ['tempo', 'Tempo (bpm)', 'number'], ['meter', 'Meter', 'text'], ['capo', 'Capo', 'text'], ['status', 'Status', 'text']].map(([k, l, t]) => `<label>${l}<input class="sel" type="${t}" data-song="${k}" value="${esc(s[k] || '')}" ${k === 'status' ? 'list="songSt"' : ''}></label>`).join('')}<datalist id="songSt"><option>Idea</option><option>Drafting</option><option>Arranging</option><option>Demo recorded</option><option>Finished</option></datalist></div>
      <div class="row" style="margin-top:8px"><span class="meta">Transpose</span><button class="btn ghost sm" data-act="songtr" data-v="-1">−1</button><button class="btn ghost sm" data-act="songtr" data-v="1">+1</button><label class="chk"><input type="checkbox" id="songFlat" ${s.flat ? 'checked' : ''}> Use flats</label></div></div>
    ${prev ? `<div class="chart">${(s.sections || []).map(x => `<section><h4>${esc(x.label || x.type)}</h4>${x.type === 'Melody (ABC)' ? `<div class="abc" data-abc="${esc(x.id)}"></div>` : x.type === 'Notes' ? `<p class="hint" style="white-space:pre-wrap">${esc(x.text)}</p>` : x.text.split('\n').map(chordLine).join('')}</section>`).join('')}
        ${s.arrangement ? `<section><h4>Arrangement</h4><p style="white-space:pre-wrap">${esc(s.arrangement)}</p></section>` : ''}${s.credits ? `<section><h4>Credits</h4><p style="white-space:pre-wrap">${esc(s.credits)}</p></section>` : ''}</div>`
      : `${(s.sections || []).map((x, i) => `<div class="card sect" data-sx="${x.id}"><div class="row"><select class="sel" style="width:auto" data-sect="type">${SECT.map(t => `<option ${t === x.type ? 'selected' : ''}>${t}</option>`).join('')}</select><input class="sel" style="flex:1;min-width:120px" data-sect="label" value="${esc(x.label || '')}" placeholder="Label, e.g. Verse 2">
          <div class="mini"><button class="ib" data-act="sectmv" data-v="-1" aria-label="Move up">${svgIcon('up')}</button><button class="ib" data-act="sectmv" data-v="1" aria-label="Move down">${svgIcon('down')}</button><button class="ib" data-act="sectdel" aria-label="Delete section">${svgIcon('trash')}</button></div></div>
          <textarea class="lyr" data-sect="text" placeholder="${x.type === 'Melody (ABC)' ? 'X:1\nT:Melody\nM:4/4\nL:1/8\nK:C\nCDEF GABc|' : '[C]Words with [G]chords in brackets'}">${esc(x.text || '')}</textarea>${x.type === 'Melody (ABC)' ? `<div class="abc" data-abc="${esc(x.id)}"></div>` : ''}</div>`).join('')}
      <div class="row">${SECT.map(t => `<button class="btn ghost sm" data-act="sectadd" data-v="${t}">+ ${t}</button>`).join('')}</div>
      <div class="card"><label class="meta" style="display:block;margin-bottom:6px" for="sArr">Arrangement notes</label><textarea id="sArr" class="lyr" data-song="arrangement" style="min-height:70px">${esc(s.arrangement || '')}</textarea>
        <label class="meta" style="display:block;margin:10px 0 6px" for="sCred">Credits</label><textarea id="sCred" class="lyr" data-song="credits" style="min-height:60px">${esc(s.credits || '')}</textarea></div>
      <div class="row"><button class="btn ghost sm" data-act="songfromtr">Draft lyrics from a transcript…</button><span class="spacer"></span><button class="btn danger sm" data-act="songdel">Delete song</button></div>`}
    ${linksPanel(s, { rels: ['recording of', 'inspired by', 'uses', 'on album', 'related to'] })}`);
  renderABC();
}
async function renderABC() {
  const els = $$('[data-abc]'); if (!els.length) return; const s = itemById(UI.open);
  try { await loadScript('https://cdn.jsdelivr.net/npm/abcjs@6.4.4/dist/abcjs-basic-min.js'); } catch { els.forEach(e => e.innerHTML = '<p class="hint">Sheet music needs an internet connection the first time. Your ABC text is saved.</p>'); return; }
  for (const el of els) { const sec = s.sections.find(x => x.id === el.dataset.abc); if (!sec?.text.trim()) { el.innerHTML = ''; continue; }
    try { window.ABCJS.renderAbc(el, sec.text, { responsive: 'resize', foregroundColor: '#f5e7c0' }); } catch (e) { el.innerHTML = '<p class="warn">This ABC notation has an error: ' + esc(e.message) + '</p>'; } }
}
function viewRecord(r) {
  V(`<div class="vh"><button class="ib" data-act="musback" aria-label="All music">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">輯 Album project</div><h2 class="ttl">${esc(r.title)}</h2></div><button class="btn ghost sm" data-act="recexp">Export</button></div>
    <div class="card">${[['title', 'Title', 'text'], ['artist', 'Artist', 'text']].map(([k, l]) => `<label class="meta" style="display:block;margin:6px 0">${l}</label><input class="sel" data-rec="${k}" value="${esc(r[k] || '')}">`).join('')}
      <label class="meta" style="display:block;margin:10px 0 6px">Concept / throughline</label><textarea class="lyr" data-rec="concept">${esc(r.concept || '')}</textarea></div>
    <div class="meta" style="margin:10px 0 6px">Track order</div>
    ${(r.tracks || []).map((t, i) => { const s = t.ref ? refInfo(t.ref) : null; return `<div class="secrow" data-tr="${i}"><b class="trn">${i + 1}</b><div class="t">${t.ref ? `<button class="lnk" data-act="openref" data-ref="${esc(t.ref)}">${esc(s.label)}</button>` : `<b>${esc(t.title)}</b>`}<span>${esc(t.note || '')}</span></div>
      <div class="mini"><button class="ib" data-act="trmv" data-v="-1" aria-label="Move up">${svgIcon('up')}</button><button class="ib" data-act="trmv" data-v="1" aria-label="Move down">${svgIcon('down')}</button><button class="ib" data-act="trdel" aria-label="Remove">${svgIcon('close')}</button></div></div>`; }).join('') || '<p class="hint">No tracks yet.</p>'}
    <div class="row"><button class="btn ghost sm" data-act="tradd">+ Add a song</button><button class="btn ghost sm" data-act="tradd2">+ Placeholder title</button></div>
    <div class="card"><label class="meta" style="display:block;margin-bottom:6px">Credits & album notes</label><textarea class="lyr" data-rec="credits">${esc(r.credits || '')}</textarea></div>
    ${linksPanel(r)}<div class="row"><span class="spacer"></span><button class="btn danger sm" data-act="recdel">Delete album project</button></div>`);
}
const abcLater = debounce(() => renderABC(), 900);
const songSave = debounce(() => { const s = itemById(UI.open); if (s) saveItem(s); }, 700);
document.addEventListener('input', e => {
  const t = e.target, s = itemById(UI.open); if (!s) return;
  if (t.dataset.song) { s[t.dataset.song] = t.value; if (t.dataset.song === 'title') $('.ttl').textContent = t.value; songSave(); }
  else if (t.dataset.sect) { const x = s.sections.find(q => q.id === t.closest('[data-sx]').dataset.sx); x[t.dataset.sect] = t.value; songSave(); if (x.type === 'Melody (ABC)' && t.dataset.sect === 'text') abcLater(); }
  else if (t.dataset.rec) { s[t.dataset.rec] = t.value; songSave(); }
  else if (t.id === 'songFlat') { s.flat = t.checked; songSave(); }
});
document.addEventListener('change', e => { const t = e.target; if (t.dataset?.sect === 'type') { const s = itemById(UI.open); s.sections.find(q => q.id === t.closest('[data-sx]').dataset.sx).type = t.value; saveItem(s); render(); } });
function songText(s, { chords = true } = {}) { let t = `${s.title}\n${[s.key && 'Key: ' + s.key, s.tempo && s.tempo + ' bpm', s.meter, s.capo && 'Capo ' + s.capo].filter(Boolean).join(' · ')}\n\n`;
  for (const x of s.sections || []) { t += `[${x.label || x.type}]\n${x.type === 'Melody (ABC)' || x.type === 'Notes' || !chords ? x.text.replace(chords ? /$^/ : /\[[^\]]+\]/g, '') : plainChart(x.text)}\n\n`; }
  if (s.arrangement) t += `Arrangement:\n${s.arrangement}\n\n`; if (s.credits) t += `Credits:\n${s.credits}\n`; return t; }
Object.assign(ACT, {
  songnew: () => askText('New song title', '', t => { const s = newItem('song', { title: t, key: '', tempo: '', meter: '4/4', sections: [{ id: uid(), type: 'Verse', label: 'Verse 1', text: '' }, { id: uid(), type: 'Chorus', label: 'Chorus', text: '' }] }); saveItem(s); UI.view = 'music'; UI.open = s.id; UI.songTab = 'edit'; render(); }),
  recnew: () => askText('Album project title', '', t => { const r = newItem('record', { title: t, tracks: [], concept: '', credits: '' }); saveItem(r); UI.view = 'music'; UI.open = r.id; render(); }),
  musopen: el => { UI.open = el.dataset.id; render(); $('#view').scrollTop = 0; },
  musback: () => { UI.open = null; render(); },
  songtab: el => { UI.songTab = el.dataset.v; render(); },
  sectadd: el => { const s = itemById(UI.open); const n = s.sections.filter(x => x.type === el.dataset.v).length + 1; s.sections.push({ id: uid(), type: el.dataset.v, label: el.dataset.v === 'Melody (ABC)' ? 'Melody' : el.dataset.v + (n > 1 ? ' ' + n : ''), text: '' }); saveItem(s); render(); },
  sectmv: el => { const s = itemById(UI.open), i = s.sections.findIndex(x => x.id === el.closest('[data-sx]').dataset.sx), j = i + +el.dataset.v; if (j < 0 || j >= s.sections.length) return; [s.sections[i], s.sections[j]] = [s.sections[j], s.sections[i]]; saveItem(s); render(); },
  sectdel: el => { if (!armed(el, '?')) return; const s = itemById(UI.open); s.sections = s.sections.filter(x => x.id !== el.closest('[data-sx]').dataset.sx); saveItem(s); render(); },
  songtr: el => { const s = itemById(UI.open), n = +el.dataset.v; for (const x of s.sections) if (x.type !== 'Melody (ABC)' && x.type !== 'Notes') x.text = transText(x.text, n, s.flat); if (s.key) s.key = transChord(s.key, n, s.flat); saveItem(s); render(); toast(`Transposed ${n > 0 ? 'up' : 'down'} a semitone${s.key ? ' · now in ' + s.key : ''}`, 1600); },
  songhist: () => { const s = itemById(UI.open); openHistory('item:' + s.id, s.title, d => { Object.assign(s, d); saveItem(s); }, d => songText(d).slice(0, 400)); },
  songdel: el => { if (!armed(el)) return; trashItem(itemById(UI.open)); UI.open = null; render(); },
  songexp: () => { const s = itemById(UI.open); sheet(`<h3>Export “${esc(s.title)}”</h3><div class="row"><button class="btn ghost sm" data-act="songx" data-v="chart">Chord chart (.txt)</button><button class="btn ghost sm" data-act="songx" data-v="lyrics">Lyrics only (.txt)</button><button class="btn ghost sm" data-act="songx" data-v="md">Markdown with chords inline (.md)</button></div><p class="hint">Chord charts place chords above the words in a fixed-width layout. ABC melodies are exported as text and open in any ABC tool.</p>`); },
  songx: el => { const s = itemById(UI.open), v = el.dataset.v;
    if (v === 'md') download(slug(s.title) + '.md', `# ${s.title}\n\n${[s.key && 'Key: ' + s.key, s.tempo && s.tempo + ' bpm', s.meter].filter(Boolean).join(' · ')}\n\n` + s.sections.map(x => `## ${x.label || x.type}\n\n${x.type === 'Melody (ABC)' ? '```abc\n' + x.text + '\n```' : x.text.replace(/\n/g, '  \n')}\n`).join('\n') + (s.credits ? `\n## Credits\n\n${s.credits}\n` : ''));
    else download(slug(s.title) + (v === 'lyrics' ? ' lyrics' : ' chords') + '.txt', songText(s, { chords: v === 'chart' }), 'text/plain'); },
  songfromtr: () => { const trs = items('transcript'); if (!trs.length) return toast('No transcripts yet. Open a recording in Media and use Transcript.', 4500);
    sheet(`<h3>Draft lyrics from a transcript</h3><p class="hint">Speech recognition often mishears singing. Treat this as a rough draft and correct it by ear.</p>${trs.map(t => `<button class="sres" data-act="songfromtr2" data-id="${t.id}"><b class="g">錄</b><span><span class="t">${esc(t.title)}</span><span class="s">${(t.lines || []).length} lines</span></span></button>`).join('')}`); },
  songfromtr2: el => { const s = itemById(UI.open), t = itemById(el.dataset.id); s.sections.push({ id: uid(), type: 'Verse', label: 'From transcript (check by ear)', text: (t.lines || []).map(l => l.text).join('\n') }); saveItem(s); closeSheet(); render(); },
  /* album projects */
  tradd: () => pickRef('Add a song to the album', ref => { const r = itemById(UI.open); (r.tracks = r.tracks || []).push({ ref }); saveItem(r); render(); }),
  tradd2: () => askText('Track title (placeholder)', '', t => { const r = itemById(UI.open); (r.tracks = r.tracks || []).push({ title: t }); saveItem(r); render(); }),
  trmv: el => { const r = itemById(UI.open), i = +el.closest('[data-tr]').dataset.tr, j = i + +el.dataset.v; if (j < 0 || j >= r.tracks.length) return; [r.tracks[i], r.tracks[j]] = [r.tracks[j], r.tracks[i]]; saveItem(r); render(); },
  trdel: el => { if (!armed(el, '?')) return; const r = itemById(UI.open); r.tracks.splice(+el.closest('[data-tr]').dataset.tr, 1); saveItem(r); render(); },
  recdel: el => { if (!armed(el)) return; trashItem(itemById(UI.open)); UI.open = null; render(); },
  recexp: () => { const r = itemById(UI.open); let md = `# ${r.title}\n\n${r.artist ? '*' + r.artist + '*\n\n' : ''}${r.concept ? r.concept + '\n\n' : ''}## Track list\n\n` + (r.tracks || []).map((t, i) => `${i + 1}. ${t.ref ? refInfo(t.ref).label : t.title}`).join('\n') + '\n\n';
    for (const t of r.tracks || []) { const s = t.ref && itemById(t.ref.slice(5)); if (s?.kind === 'song') md += `## ${s.title}\n\n` + s.sections.filter(x => x.type !== 'Notes').map(x => `**${x.label || x.type}**  \n${x.text.replace(/\n/g, '  \n')}`).join('\n\n') + '\n\n'; }
    if (r.credits) md += `## Credits\n\n${r.credits}\n`; download(slug(r.title) + ' album.md', md); }
});

/* ════════ atelier: 3D sculpt (touch-first clay modelling, plain WebGL) ════════ */
/* A small, original sculpting space: draw, inflate, smooth, flatten, pinch,
   with mirror symmetry, undo and real-world size in millimetres. Models are
   visual previews — Quill does not check that they are watertight, printable
   or ready for casting. Exports: OBJ and STL. */
const SC = { it: null, gl: null, prog: null, pos: null, idx: null, nrm: null, adj: null, sub: 5, cam: { th: .6, ph: 1.2, r: 3.2, tx: 0, ty: 0, tz: 0 }, brush: 'draw', size: .22, str: .5, sym: true, dig: false, mat: 'clay', undo: [], redo: [], ptrs: new Map(), raf: 0 };
const SBRUSH = { draw: 'Draw', inflate: 'Inflate', smooth: 'Smooth', flatten: 'Flatten', pinch: 'Pinch', move: 'Move' };
const SMAT = { clay: [.80, .70, .58, 18, .15, [.9, .8, .6]], gold: [.95, .74, .30, 60, .9, [1, .85, .4]], silver: [.82, .85, .9, 70, .9, [.7, .85, 1]], pearl: [.95, .93, .9, 40, .5, [.75, .8, 1]], obsidian: [.12, .12, .17, 90, .7, [.5, .6, 1]], jade: [.35, .7, .55, 40, .4, [.6, 1, .8]] };
function icosphere(sub) {
  const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(...p); return p.map(x => x / l); });
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let s = 0; s < sub; s++) { const cache = new Map(), nf = []; const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (cache.has(k)) return cache.get(k); const p = v[a].map((x, i) => (x + v[b][i]) / 2), l = Math.hypot(...p); v.push(p.map(x => x / l)); cache.set(k, v.length - 1); return v.length - 1; };
    for (const [a, b, c] of f) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nf.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } f = nf; }
  return { pos: new Float32Array(v.flat()), idx: new Uint16Array(f.flat()) };
}
function buildAdj(n, idx) { const sets = Array.from({ length: n }, () => new Set()); for (let i = 0; i < idx.length; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2]; sets[a].add(b).add(c); sets[b].add(a).add(c); sets[c].add(a).add(b); } return sets.map(s => [...s]); }
function calcNormals() { const p = SC.pos, I = SC.idx, n = SC.nrm || (SC.nrm = new Float32Array(p.length)); n.fill(0);
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const k of [a, b, c]) { n[k] += nx; n[k + 1] += ny; n[k + 2] += nz; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } }
/* matrices */
const M4 = { persp: (fov, a, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  look: (e, c, u) => { const z = norm3(sub3(e, c)), x = norm3(cross3(u, z)), y = cross3(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot3(x, e), -dot3(y, e), -dot3(z, e), 1]; },
  mul: (a, b) => { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; } };
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm3 = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
const camEye = () => { const c = SC.cam; return [c.tx + c.r * Math.sin(c.ph) * Math.sin(c.th), c.ty + c.r * Math.cos(c.ph), c.tz + c.r * Math.sin(c.ph) * Math.cos(c.th)]; };
function initGL(cv) {
  const gl = cv.getContext('webgl', { antialias: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec3 aP;attribute vec3 aN;uniform mat4 uM;varying vec3 vN;varying vec3 vP;void main(){vN=aN;vP=aP;gl_Position=uM*vec4(aP,1.0);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 vN;varying vec3 vP;uniform vec3 uE;uniform vec3 uC;uniform vec3 uR;uniform float uS;uniform float uK;uniform vec3 uH;' +
    'void main(){vec3 n=normalize(vN);vec3 v=normalize(uE-vP);vec3 l1=normalize(vec3(.6,.9,.5));vec3 l2=normalize(vec3(-.7,.2,-.4));' +
    'float d=max(dot(n,l1),0.)*.8+max(dot(n,l2),0.)*.35;vec3 amb=mix(vec3(.10,.12,.22),vec3(.35,.33,.40),n.y*.5+.5);' +
    'float s=pow(max(dot(n,normalize(l1+v)),0.),uS)+.4*pow(max(dot(n,normalize(l2+v)),0.),uS);float f=pow(1.-max(dot(n,v),0.),3.);' +
    'vec3 env=mix(vec3(.05,.07,.18),vec3(1.,.86,.55),clamp(reflect(-v,n).y*.5+.5,0.,1.));' +
    'vec3 c=uC*(amb*.8+d*.62*(1.-uK*.6))+uK*uC*env*.65+s*mix(vec3(.55),uC,uK)*.4+f*uR*.4;' +
    'gl_FragColor=vec4(pow(c,vec3(1.05)),1.);}'));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  SC.gl = gl; SC.prog = p; SC.bP = gl.createBuffer(); SC.bN = gl.createBuffer(); SC.bI = gl.createBuffer(); return gl;
}
function upload(all) { const gl = SC.gl; calcNormals(); gl.bindBuffer(gl.ARRAY_BUFFER, SC.bP); gl.bufferData(gl.ARRAY_BUFFER, SC.pos, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, SC.bN); gl.bufferData(gl.ARRAY_BUFFER, SC.nrm, gl.DYNAMIC_DRAW);
  if (all) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, SC.bI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, SC.idx, gl.STATIC_DRAW); } draw(); }
function draw() { cancelAnimationFrame(SC.raf); SC.raf = requestAnimationFrame(() => {
  const gl = SC.gl, cv = gl?.canvas; if (!gl || !cv.isConnected) return; const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth * dpr | 0, h = cv.clientHeight * dpr | 0; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.useProgram(SC.prog);
  const e = camEye(), c = SC.cam; SC.mvp = M4.mul(M4.persp(.8, w / h, .05, 50), M4.look(e, [c.tx, c.ty, c.tz], [0, 1, 0]));
  const u = n => gl.getUniformLocation(SC.prog, n), m = SMAT[SC.mat] || SMAT.clay;
  gl.uniformMatrix4fv(u('uM'), false, SC.mvp); gl.uniform3fv(u('uE'), e); gl.uniform3fv(u('uC'), m.slice(0, 3)); gl.uniform1f(u('uS'), m[3]); gl.uniform1f(u('uK'), m[4]); gl.uniform3fv(u('uR'), m[5]); gl.uniform3fv(u('uH'), [0, 0, 0]);
  const aP = gl.getAttribLocation(SC.prog, 'aP'), aN = gl.getAttribLocation(SC.prog, 'aN');
  gl.bindBuffer(gl.ARRAY_BUFFER, SC.bP); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, SC.bN); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, SC.bI); gl.drawElements(gl.TRIANGLES, SC.idx.length, gl.UNSIGNED_SHORT, 0);
}); }
/* picking: a ray from the camera through the finger, tested against every triangle */
function rayAt(e) { const cv = SC.gl.canvas, r = cv.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width * 2 - 1, y = -((e.clientY - r.top) / r.height * 2 - 1);
  const eye = camEye(), c = SC.cam, f = norm3(sub3([c.tx, c.ty, c.tz], eye)), rt = norm3(cross3(f, [0, 1, 0])), up = cross3(rt, f), t = Math.tan(.4), a = r.width / r.height;
  return { o: eye, d: norm3([f[0] + rt[0] * x * t * a + up[0] * y * t, f[1] + rt[1] * x * t * a + up[1] * y * t, f[2] + rt[2] * x * t * a + up[2] * y * t]) }; }
function pick(ray) { const p = SC.pos, I = SC.idx, o = ray.o, d = ray.d; let best = Infinity, bn = null;
  for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
    const inv = 1 / det, tx = o[0] - p[a], ty = o[1] - p[a + 1], tz = o[2] - p[a + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * inv; if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-4 && t < best) { best = t; bn = norm3([e1y * e2z - e1z * e2y, e1z * e2x - e1x * e2z, e1x * e2y - e1y * e2x]); } }
  return bn ? { p: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], n: bn } : null; }
function brushAt(h, dir) {
  const P = SC.pos, N = SC.nrm, R = SC.size, s = SC.str * (SC.dig ? -1 : 1), hits = [h];
  if (SC.sym) hits.push({ p: [-h.p[0], h.p[1], h.p[2]], n: [-h.n[0], h.n[1], h.n[2]], mirror: true });
  for (const { p: c, n, mirror } of hits) {
    const near = []; for (let i = 0; i < P.length; i += 3) { const dx = P[i] - c[0], dy = P[i + 1] - c[1], dz = P[i + 2] - c[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < R) { const k = 1 - d / R; near.push([i, k * k * (3 - 2 * k)]); } }
    if (SC.brush === 'smooth') { const tmp = near.map(([i, f]) => { const nb = SC.adj[i / 3]; let x = 0, y = 0, z = 0; for (const j of nb) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; } const m = nb.length || 1; return [i, f, x / m, y / m, z / m]; });
      for (const [i, f, x, y, z] of tmp) { const a = Math.min(1, Math.abs(SC.str) * f * .9); P[i] += (x - P[i]) * a; P[i + 1] += (y - P[i + 1]) * a; P[i + 2] += (z - P[i + 2]) * a; } continue; }
    for (const [i, f] of near) { const a = s * f * R * .09;
      if (SC.brush === 'draw') { P[i] += n[0] * a; P[i + 1] += n[1] * a; P[i + 2] += n[2] * a; }
      else if (SC.brush === 'inflate') { P[i] += N[i] * a; P[i + 1] += N[i + 1] * a; P[i + 2] += N[i + 2] * a; }
      else if (SC.brush === 'flatten') { const k = ((P[i] - c[0]) * n[0] + (P[i + 1] - c[1]) * n[1] + (P[i + 2] - c[2]) * n[2]) * Math.min(1, Math.abs(s) * f * .5); P[i] -= n[0] * k; P[i + 1] -= n[1] * k; P[i + 2] -= n[2] * k; }
      else if (SC.brush === 'pinch') { const k = Math.abs(s) * f * .12; P[i] += (c[0] - P[i]) * k - n[0] * a * .3; P[i + 1] += (c[1] - P[i + 1]) * k - n[1] * a * .3; P[i + 2] += (c[2] - P[i + 2]) * k - n[2] * a * .3; }
      else if (SC.brush === 'move' && dir) { const m = mirror ? -1 : 1; P[i] += dir[0] * m * f; P[i + 1] += dir[1] * f; P[i + 2] += dir[2] * f; } }
  }
}
function viewSculpt() {
  const it = UI.open && itemById(UI.open);
  if (it && it.kind === 'sculpt') return mountSculpt(it);
  UI.open = null; SC.it = null;
  const list = items('sculpt');
  V(`<div class="vh"><h2>Sculpt</h2><span class="sub">3D clay · forms · jewelry models</span><span class="spacer"></span><button class="btn sm" data-act="scnew">+ New sculpt</button></div>
    <p class="lead">Push and pull digital clay with your finger or stylus: <b>draw, inflate, smooth, flatten, pinch, move</b>, with mirror symmetry and undo. Set a real size in millimetres for jewelry. Export OBJ or STL to continue in other software.</p>
    <p class="hint">What this is not: a CAD or printing tool. Quill doesn’t check that a model is watertight, dimensionally exact, printable or castable. Treat exports as visual concepts until checked in dedicated software.</p>
    ${list.length ? `<div class="grid2">${list.map(s => `<div class="card idea" data-act="scopen" data-id="${s.id}"><div class="meta">塑 Sculpt · ${esc(s.mat || 'clay')} · ${s.mm ? s.mm + ' mm' : 'no size set'}</div><h3 style="margin-top:4px">${esc(s.title)}</h3>${s.thumb ? `<img class="scth" data-asset="${esc(s.thumb)}" alt="">` : ''}</div>`).join('')}</div>` : `<div class="empty"><b>塑</b>No sculpts yet.</div>`}`);
  hydrateAssets($('#view'));
}
const b64f = a => bytesToB64(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
const f32b = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Float32Array(u.buffer); };
function mountSculpt(it) {
  V(`<div class="vh stv"><button class="ib" data-act="scback" aria-label="All sculpts">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">塑 Sculpt</div><h2 class="ttl" style="font-size:20px">${esc(it.title)}</h2></div><button class="btn ghost sm" data-act="scmore">More</button></div>
    <div class="sttools" role="toolbar" aria-label="Sculpt brushes">${Object.entries(SBRUSH).map(([k, l]) => `<button class="tl ${SC.brush === k ? 'on' : ''}" data-act="scbrush" data-v="${k}" aria-pressed="${SC.brush === k}"><b>${{ draw: '◉', inflate: '◎', smooth: '≈', flatten: '▬', pinch: '⋈', move: '✥' }[k]}</b><span>${l}</span></button>`).join('')}
      <button class="tl ${SC.brush === 'orbit' ? 'on' : ''}" data-act="scbrush" data-v="orbit"><b>⟲</b><span>Orbit</span></button><span class="tsep"></span><button class="tl" data-act="scundo"><b>↶</b><span>Undo</span></button><button class="tl" data-act="scredo"><b>↷</b><span>Redo</span></button><button class="tl" data-act="scview" data-v="front"><b>⊙</b><span>Front</span></button><button class="tl" data-act="scview" data-v="side"><b>◐</b><span>Side</span></button><button class="tl" data-act="scview" data-v="top"><b>◓</b><span>Top</span></button></div>
    <div class="stopts"><label class="chk">Size <input type="range" id="scSz" min="4" max="80" value="${SC.size * 100}"></label><label class="chk">Strength <input type="range" id="scSt" min="5" max="100" value="${SC.str * 100}"></label>
      <label class="chk"><input type="checkbox" id="scSym" ${SC.sym ? 'checked' : ''}> Mirror (X)</label><label class="chk"><input type="checkbox" id="scDig" ${SC.dig ? 'checked' : ''}> Carve inward</label>
      <select class="sel" id="scMat" style="width:auto">${Object.keys(SMAT).map(k => `<option ${(it.mat || 'clay') === k ? 'selected' : ''}>${k}</option>`).join('')}</select><span class="hint" id="scInfo"></span></div>
    <div class="scwrap"><canvas id="scCv" aria-label="3D sculpt viewport. One finger sculpts on the model or orbits off it; two fingers zoom and pan."></canvas></div>
    <p class="hint">One finger on the model sculpts; on the background it turns the view. Two fingers zoom and pan. Choose <b>Orbit</b> to turn the view anywhere.</p>`);
  const cv = $('#scCv');
  try { if (!initGL(cv)) throw new Error('WebGL is not available'); } catch (e) { $('.scwrap').innerHTML = `<div class="empty">3D needs WebGL, which this browser or device doesn’t provide (${esc(e.message)}). Your sculpts are safe; open them on another device.</div>`; return; }
  if (SC.it?.id !== it.id) { SC.it = it; SC.undo = []; SC.redo = []; SC.mat = it.mat || 'clay'; const g = icosphere(it.sub || 5); SC.idx = g.idx; SC.pos = it.mesh ? f32b(it.mesh) : g.pos; if (SC.pos.length !== g.pos.length) { toast('This sculpt’s data looks damaged; started from a sphere. The original is in History.', 6000); SC.pos = g.pos; } SC.nrm = null; SC.adj = buildAdj(SC.pos.length / 3, SC.idx); }
  upload(true); scInfo();
  cv.addEventListener('pointerdown', scDown); cv.addEventListener('pointermove', scMove); cv.addEventListener('pointerup', scUp); cv.addEventListener('pointercancel', scUp);
  cv.addEventListener('wheel', e => { e.preventDefault(); SC.cam.r = Math.max(1.2, Math.min(12, SC.cam.r * (e.deltaY > 0 ? 1.1 : .9))); draw(); }, { passive: false });
  const on = (id, f) => $('#' + id).addEventListener('input', f);
  on('scSz', e => SC.size = e.target.value / 100); on('scSt', e => SC.str = e.target.value / 100); on('scSym', e => SC.sym = e.target.checked); on('scDig', e => SC.dig = e.target.checked);
  on('scMat', e => { SC.mat = it.mat = e.target.value; saveItem(it, { snap: false }); draw(); });
  new ResizeObserver(() => draw()).observe(cv);
}
function scInfo() { const P = SC.pos; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
  const it = SC.it, k = it.mm ? it.mm / 2 : 0; const d = mx.map((x, i) => x - mn[i]);
  const el = $('#scInfo'); if (el) el.textContent = `${(P.length / 3).toLocaleString()} points · ${k ? `≈ ${d.map(x => (x * k).toFixed(1)).join(' × ')} mm` : 'no real size set (More → Size)'} · ${it._dirty ? 'saving…' : 'saved'}`; }
function scDown(e) { const cv = e.currentTarget; cv.setPointerCapture?.(e.pointerId); SC.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (SC.ptrs.size === 2) { SC.stroke = null; const [a, b] = [...SC.ptrs.values()]; SC.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; return; }
  const h = SC.brush !== 'orbit' ? pick(rayAt(e)) : null;
  if (h) { SC.undo.push(SC.pos.slice()); if (SC.undo.length > 25) SC.undo.shift(); SC.redo = []; SC.stroke = { last: h, x: e.clientX, y: e.clientY }; if (SC.brush !== 'move') { brushAt(h); upload(); } }
  else SC.orbit = { x: e.clientX, y: e.clientY }; }
function scMove(e) { if (SC.ptrs.has(e.pointerId)) SC.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (SC.pinch && SC.ptrs.size === 2) { const [a, b] = [...SC.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; SC.cam.r = Math.max(1.2, Math.min(12, SC.cam.r * SC.pinch.d / d)); SC.cam.ty += (y - SC.pinch.y) * .004 * SC.cam.r / 3; SC.pinch = { d, x, y }; draw(); return; }
  if (SC.orbit) { SC.cam.th -= (e.clientX - SC.orbit.x) * .008; SC.cam.ph = Math.max(.1, Math.min(3.04, SC.cam.ph - (e.clientY - SC.orbit.y) * .008)); SC.orbit = { x: e.clientX, y: e.clientY }; draw(); return; }
  const st = SC.stroke; if (!st) return;
  if (SC.brush === 'move') { const cv = SC.gl.canvas, k = SC.cam.r * .0016, c = SC.cam, f = norm3(sub3([c.tx, c.ty, c.tz], camEye())), rt = norm3(cross3(f, [0, 1, 0])), up = cross3(rt, f), dx = (e.clientX - st.x) * k, dy = -(e.clientY - st.y) * k;
    brushAt(st.last, [rt[0] * dx + up[0] * dy, rt[1] * dx + up[1] * dy, rt[2] * dx + up[2] * dy]); st.x = e.clientX; st.y = e.clientY; st.last = { p: st.last.p.map((v, i) => v + [rt[0] * dx + up[0] * dy, rt[1] * dx + up[1] * dy, rt[2] * dx + up[2] * dy][i]), n: st.last.n }; upload(); return; }
  const h = pick(rayAt(e)); if (!h) return; if (Math.hypot(...sub3(h.p, st.last.p)) < SC.size * .18) return; st.last = h; brushAt(h); upload(); }
function scUp(e) { SC.ptrs.delete(e.pointerId); if (SC.ptrs.size < 2) SC.pinch = null; SC.orbit = null; if (SC.stroke) { SC.stroke = null; scSave(); } }
const scSave = debounce(() => { const it = SC.it; if (!it) return; it.mesh = b64f(SC.pos); it.sub = it.sub || 5; saveItem(it); scInfo(); }, 600);
function toOBJ() { const P = SC.pos, I = SC.idx, k = SC.it.mm ? SC.it.mm / 2 : 1; let s = `# ${SC.it.title} — exported from Lumen Quill (units: ${SC.it.mm ? 'mm' : 'arbitrary'})\n`; for (let i = 0; i < P.length; i += 3) s += `v ${(P[i] * k).toFixed(5)} ${(P[i + 1] * k).toFixed(5)} ${(P[i + 2] * k).toFixed(5)}\n`; for (let i = 0; i < I.length; i += 3) s += `f ${I[i] + 1} ${I[i + 1] + 1} ${I[i + 2] + 1}\n`; return s; }
function toSTL() { const P = SC.pos, I = SC.idx, n = I.length / 3, k = SC.it.mm ? SC.it.mm / 2 : 1, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf); dv.setUint32(80, n, true);
  for (let t = 0; t < n; t++) { const o = 84 + t * 50, v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]].map(j => [P[j * 3] * k, P[j * 3 + 1] * k, P[j * 3 + 2] * k]); const nn = norm3(cross3(sub3(v[1], v[0]), sub3(v[2], v[0])));
    nn.forEach((x, i) => dv.setFloat32(o + i * 4, x, true)); v.forEach((p, a) => p.forEach((x, i) => dv.setFloat32(o + 12 + a * 12 + i * 4, x, true))); } return new Blob([buf], { type: 'model/stl' }); }
Object.assign(ACT, {
  scnew: () => sheet(`<h3>New sculpt</h3><label for="scT">Title</label><input type="text" id="scT" placeholder="e.g. Moon pendant"><label>Detail</label><div class="seg" id="scR"><button data-act="segpick" data-v="4">Light (2,562 pts)</button><button data-act="segpick" data-v="5" class="on">Medium (10,242)</button><button data-act="segpick" data-v="6">Fine (40,962)</button></div><p class="hint">Fine detail is slower on older tablets.</p><label for="scMM">Real size across, in mm (optional)</label><input type="number" id="scMM" placeholder="e.g. 18 for a pendant"><div class="acts"><button class="btn" data-act="sccreate">Create</button></div>`),
  sccreate: () => { const s = newItem('sculpt', { title: $('#scT').value.trim() || 'Untitled sculpt', sub: +$('#scR .on').dataset.v, mm: +$('#scMM').value || 0, mat: 'clay' }); saveItem(s); closeSheet(); UI.view = 'sculpt'; UI.open = s.id; SC.it = null; render(); },
  scopen: el => { UI.open = el.dataset.id; SC.it = null; render(); }, scback: () => { scSave(); UI.open = null; SC.it = null; render(); },
  scbrush: el => { SC.brush = el.dataset.v; $$('.sttools .tl[data-v]').forEach(b => { b.classList.toggle('on', b.dataset.v === SC.brush); b.setAttribute('aria-pressed', b.dataset.v === SC.brush); }); },
  scundo: () => { if (!SC.undo.length) return toast('Nothing to undo', 1200); SC.redo.push(SC.pos.slice()); SC.pos = SC.undo.pop(); upload(); scSave(); },
  scredo: () => { if (!SC.redo.length) return toast('Nothing to redo', 1200); SC.undo.push(SC.pos.slice()); SC.pos = SC.redo.pop(); upload(); scSave(); },
  scview: el => { Object.assign(SC.cam, { front: { th: 0, ph: Math.PI / 2 }, side: { th: Math.PI / 2, ph: Math.PI / 2 }, top: { th: 0, ph: .12 } }[el.dataset.v], { tx: 0, ty: 0, tz: 0 }); draw(); },
  scmore: () => { const it = SC.it; sheet(`<h3>${esc(it.title)}</h3><label for="smT2">Title</label><input type="text" id="smT2" value="${esc(it.title)}"><label for="smMM">Real size across (mm)</label><input type="number" id="smMM" value="${it.mm || ''}" placeholder="Leave empty if not to scale">
      <div class="acts" style="justify-content:flex-start"><button class="btn" data-act="scmsave">Save</button></div>
      <label>Export</label><div class="row"><button class="btn ghost sm" data-act="scobj">OBJ</button><button class="btn ghost sm" data-act="scstl">STL</button><button class="btn ghost sm" data-act="scpng">Picture (PNG)</button></div>
      <p class="hint">OBJ and STL are mesh files for other 3D software. They are not checked for watertightness, wall thickness or printability. The editable sculpt itself stays in your library.</p>
      <div class="row"><button class="btn ghost sm" data-act="screset">Start again from a sphere</button><button class="btn ghost sm" data-act="schist">History</button><span class="spacer"></span><button class="btn danger sm" data-act="scdel">Delete sculpt</button></div>${linksPanel(it)}`); },
  scmsave: () => { const it = SC.it; it.title = $('#smT2').value.trim() || it.title; it.mm = +$('#smMM').value || 0; saveItem(it); closeSheet(); render(); },
  scobj: () => download(slug(SC.it.title) + '.obj', toOBJ(), 'text/plain'), scstl: () => download(slug(SC.it.title) + '.stl', toSTL()),
  scpng: async () => { draw(); await new Promise(r => setTimeout(r, 80)); SC.gl.canvas.toBlob(async b => { download(slug(SC.it.title) + '.png', b, 'image/png'); try { const a = await putAsset(new File([b], 'thumb.png', { type: 'image/png' }), SC.it.title + ' thumb'); SC.it.thumb = a.path; saveItem(SC.it, { snap: false }); } catch {} }, 'image/png'); },
  screset: el => { if (!armed(el, 'Tap again: the current shape goes to History')) return; SC.undo.push(SC.pos.slice()); SC.pos = icosphere(SC.it.sub || 5).pos; upload(); scSave(); closeSheet(); },
  schist: () => { const it = SC.it; openHistory('item:' + it.id, it.title, d => { Object.assign(it, d); SC.it = null; saveItem(it); }, d => `${d.mat || 'clay'} · saved shape`); },
  scdel: el => { if (!armed(el)) return; trashItem(SC.it); closeSheet(); UI.open = null; SC.it = null; render(); }
});

/* ════════ atelier: transcripts (video, podcast, music) ════════ */
/* Ways to make a transcript, from most to least private:
   1. type along while it plays (Enter stamps the time) — nothing leaves the device
   2. import captions you already have (.srt, .vtt, .txt)
   3. dictate with the browser's speech recognition (Chrome sends audio to Google)
   4. automatic transcription of an uploaded file through a speech-to-text service
      YOU configure in Settings (OpenAI-compatible, e.g. Whisper) — the file is sent there.
   Machine lines are marked as such until you correct them. */
const STT_DEF = { url: 'https://api.openai.com/v1/audio/transcriptions', model: 'whisper-1', key: '', lang: '' };
const sttCfg = () => Object.assign({}, STT_DEF, LS.get('quill.stt', {}));
const trId = mid => 'tr-' + mid;
const getTr = mid => itemById(trId(mid));
function ensureTr(mid) { let t = getTr(mid); if (!t || t.deleted) { const b = LIB.books['media/' + mid]; t = newItem('transcript', { id: trId(mid), media: mid, title: 'Transcript · ' + (b?.source?.title || 'media'), lines: [], speakers: [], vocab: [] }); delete t.deleted; AT.items.set(t.id, t); } return t; }
const parseTS = s => { const m = String(s).trim().match(/^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +('0.' + m[4]) : 0) : null; };
function parseCaptions(text) {
  const lines = [], blocks = text.replace(/\r/g, '').split(/\n\s*\n/);
  for (const b of blocks) { const m = b.match(/((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})/); if (!m) continue;
    let body = b.slice(b.indexOf(m[0]) + m[0].length).replace(/^[^\n]*\n?/, l => /-->/.test(l) ? '' : l).trim(); let spk = '';
    const v = body.match(/<v\s+([^>]+)>/); if (v) spk = v[1].trim(); body = body.replace(/<[^>]+>/g, '').replace(/\n+/g, ' ').trim(); if (!body) continue;
    const sm = !spk && body.match(/^([A-Z][\w .'-]{1,30}):\s+(.*)$/); if (sm) { spk = sm[1]; body = sm[2]; }
    lines.push({ id: uid(), t: parseTS(m[1]), end: parseTS(m[2]), spk, text: body }); }
  if (lines.length) return lines;
  /* plain text: optional [12:34] or 12:34 at the start of a line, optional "Name:" */
  let last = 0; for (const raw of text.split('\n')) { const l = raw.trim(); if (!l) continue; const m = l.match(/^\[?((?:\d+:)?\d{1,2}:\d{2})\]?\s*[-–]?\s*(.*)$/); let t = last, body = l; if (m) { t = parseTS(m[1]) ?? last; body = m[2]; } last = t; let spk = ''; const sm = body.match(/^([A-Z][\w .'-]{1,30}):\s+(.*)$/); if (sm) { spk = sm[1]; body = sm[2]; } if (body) lines.push({ id: uid(), t, spk, text: body }); }
  return lines;
}
const srtT = (s, vtt) => { s = Math.max(0, s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = Math.floor(s % 60), ms = Math.round((s % 1) * 1000); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}${vtt ? '.' : ','}${String(ms).padStart(3, '0')}`; };
const trSorted = t => (t.lines || []).slice().sort((a, b) => (a.t || 0) - (b.t || 0));
function trExport(t, f) { const L = trSorted(t); const endOf = (l, i) => l.end || L[i + 1]?.t || (l.t || 0) + 4;
  if (f === 'srt') return L.map((l, i) => `${i + 1}\n${srtT(l.t)} --> ${srtT(endOf(l, i))}\n${l.spk ? l.spk + ': ' : ''}${l.text}\n`).join('\n');
  if (f === 'vtt') return 'WEBVTT\n\n' + L.map((l, i) => `${srtT(l.t, 1)} --> ${srtT(endOf(l, i), 1)}\n${l.spk ? `<v ${l.spk}>` : ''}${l.text}\n`).join('\n');
  if (f === 'md') return `# ${t.title}\n\n` + (L.some(l => l.m) ? '*Lines marked † were machine-generated and not yet checked.*\n\n' : '') + L.map(l => `**[${fmtT(l.t)}]** ${l.spk ? `**${l.spk}:** ` : ''}${l.text}${l.m ? ' †' : ''}`).join('\n\n') + '\n';
  return L.map(l => `[${fmtT(l.t)}] ${l.spk ? l.spk + ': ' : ''}${l.text}`).join('\n') + '\n'; }

const TRS = { iv: 0, typeT: null, rec: null };
function mountTranscript(mid, kind) {
  clearInterval(TRS.iv); if (kind === 'web') return;
  const stage = $('#mstage'); if (!stage) return; let box = $('#mtr'); if (!box) { box = document.createElement('div'); box.id = 'mtr'; box.className = 'trpanel'; stage.appendChild(box); }
  renderTranscript(mid);
  TRS.iv = setInterval(() => { if (MEDIA.id !== mid || !$('#mtr')) { clearInterval(TRS.iv); return; } const now = curT(); const rows = $$('#trL .trl'); let cur = null; for (const r of rows) { if (+r.dataset.t <= now + .2) cur = r; else break; } rows.forEach(r => r.classList.toggle('now', r === cur)); if (cur && UI.trFollow && !cur.contains(document.activeElement)) cur.scrollIntoView({ block: 'nearest' }); }, 500);
}
function renderTranscript(mid) {
  const box = $('#mtr'); if (!box) return; const t = getTr(mid), L = t && !t.deleted ? trSorted(t) : [], open = UI.trOpen !== false;
  const spk = t?.speakers || [];
  box.innerHTML = `<div class="row"><button class="btn ghost sm" data-act="trtoggle">${open ? '▾' : '▸'} 錄 Transcript${L.length ? ` · ${L.length} lines` : ''}</button><span class="spacer"></span>${open ? `<button class="btn ghost sm" data-act="trmenu">Make or import…</button>${L.length ? '<button class="btn ghost sm" data-act="trtools">Speakers · terms · export</button>' : ''}` : ''}</div>
    ${open ? `<div class="trtype"><input type="text" id="trIn" placeholder="Type what you hear, press Enter — the time is stamped from when you started typing"><label class="chk"><input type="checkbox" id="trPause" ${UI.trPause ? 'checked' : ''}> pause while typing</label><label class="chk"><input type="checkbox" id="trFol" ${UI.trFollow ? 'checked' : ''}> follow playback</label></div>
      ${L.some(l => l.m) ? '<p class="hint">Lines marked † were produced by a machine and may be wrong — tap a line to correct it.</p>' : ''}
      <div id="trL" class="trlist">${L.map(l => `<div class="trl ${l.m ? 'mach' : ''}" data-t="${l.t || 0}" data-lid="${l.id}"><button class="tsb" data-act="trseek">${fmtT(l.t)}</button>${spk.length || l.spk ? `<button class="spk" data-act="trspk">${esc(l.spk || '—')}</button>` : ''}<span class="trx" contenteditable="true" spellcheck="true" aria-label="Transcript line at ${fmtT(l.t)}">${esc(l.text)}</span>${l.m ? '<span class="mk" title="Machine-generated, not yet checked">†</span>' : ''}<button class="ib sm2" data-act="trline" aria-label="Line options">⋯</button></div>`).join('') || '<p class="hint">No transcript yet. Type along above, or use “Make or import…”.</p>'}</div>` : ''}`;
  const inp = $('#trIn'); if (!inp) return;
  inp.addEventListener('input', () => { if (TRS.typeT == null && inp.value) { TRS.typeT = curT(); if ($('#trPause').checked) pauseMedia(); } if (!inp.value) TRS.typeT = null; });
  inp.addEventListener('keydown', e => { if (e.key !== 'Enter' || !inp.value.trim()) return; e.preventDefault(); const tr = ensureTr(mid); const at = TRS.typeT ?? curT(); tr.lines.push({ id: uid(), t: Math.round(at * 10) / 10, spk: tr.lastSpk || '', text: inp.value.trim() }); TRS.typeT = null; saveItem(tr); const keep = true; renderTranscript(mid); $('#trIn').focus(); if ($('#trPause').checked) try { MEDIA.yt ? MEDIA.yt.playVideo() : MEDIA.el?.play(); } catch {} });
  $('#trPause').onchange = e => { UI.trPause = e.target.checked; }; $('#trFol').onchange = e => { UI.trFollow = e.target.checked; };
  $('#trL').addEventListener('input', debounce(e => { const row = e.target.closest('.trl'); if (!row) return; const tr = getTr(mid), l = tr.lines.find(x => x.id === row.dataset.lid); if (!l) return; l.text = e.target.textContent.trim(); delete l.m; row.classList.remove('mach'); row.querySelector('.mk')?.remove(); saveItem(tr); }, 700));
}
const trLine = el => { const tr = getTr(MEDIA.id), row = el.closest('.trl'); return { tr, l: tr?.lines.find(x => x.id === row?.dataset.lid), row }; };
async function autoTranscribe() {
  const cfg = sttCfg(), b = LIB.books['media/' + MEDIA.id], s = b?.source || {};
  if (!cfg.key) return toast('Set up a transcription service first: Settings → Transcription.', 5000);
  if (!s.file) return toast(ytId(s.url) ? 'YouTube videos can’t be sent for transcription from here. Download the captions (.vtt/.srt) and import them, or type along.' : 'Only files stored in your library can be transcribed. Upload the audio/video file in Details, or import captions.', 7000);
  setBusy('Fetching the recording…');
  try { const buf = await mediaFile(s.file); if (buf.byteLength > 25 * 1048576) throw new Error('This file is ' + fmtSize(buf.byteLength) + '. Most services accept up to 25 MB. Make a smaller audio-only copy (e.g. MP3 or M4A) and upload that.');
    setBusy('Sending to ' + new URL(cfg.url).host + ' for transcription… this can take a few minutes');
    const fd = new FormData(); fd.append('file', new Blob([buf], { type: s.mime || mimeOf(s.file) }), s.file.split('/').pop()); fd.append('model', cfg.model); fd.append('response_format', 'verbose_json'); fd.append('timestamp_granularities[]', 'segment');
    if (cfg.lang) fd.append('language', cfg.lang); const tr = ensureTr(MEDIA.id); if ((tr.vocab || []).length) fd.append('prompt', tr.vocab.map(v => v.to).join(', ').slice(0, 800));
    const r = await fetch(cfg.url, { method: 'POST', headers: { Authorization: 'Bearer ' + cfg.key }, body: fd }); const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || 'The service answered ' + r.status);
    const segs = j.segments?.length ? j.segments.map(g => ({ id: uid(), t: Math.round(g.start * 10) / 10, end: g.end, spk: '', text: String(g.text).trim(), m: 1 })) : j.text ? [{ id: uid(), t: 0, text: j.text.trim(), m: 1 }] : [];
    if (!segs.length) throw new Error('The service returned no text.');
    if (tr.lines.length) await histSnap('item:' + tr.id, stripLocal(tr), 'Before automatic transcription', true);
    tr.lines = tr.lines.concat(segs); tr.lang = j.language || cfg.lang || ''; applyVocab(tr); saveItem(tr); renderTranscript(MEDIA.id); toast(`✦ ${segs.length} lines transcribed. Check them by ear — they are marked † until corrected.`, 6000);
  } catch (e) { toast('Transcription failed: ' + e.message, 8000); } finally { setBusy(null); }
}
function applyVocab(tr) { let n = 0; for (const l of tr.lines) for (const v of tr.vocab || []) { if (!v.from) continue; const re = new RegExp(v.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'); if (re.test(l.text)) { l.text = l.text.replace(re, v.to); n++; } } return n; }
function dictate() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return toast('Dictation isn’t available in this browser. Type along instead.', 5000);
  if (TRS.rec) { TRS.rec.stop(); return; }
  const mid = MEDIA.id, rec = new SR(); rec.continuous = true; rec.interimResults = false; rec.lang = sttCfg().lang || navigator.language || 'en-US'; let startT = curT();
  rec.onresult = e => { const tr = ensureTr(mid); for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) { const txt = e.results[i][0].transcript.trim(); if (txt) tr.lines.push({ id: uid(), t: Math.round(startT * 10) / 10, spk: tr.lastSpk || '', text: txt, m: 1 }); startT = curT(); } saveItem(tr); renderTranscript(mid); };
  rec.onerror = e => toast('Dictation stopped: ' + e.error, 4000); rec.onend = () => { TRS.rec = null; toast('Dictation off', 1500); };
  rec.start(); TRS.rec = rec; closeSheet(); toast('Listening… speak the words. Tap “Make or import… → Stop dictation” to finish.', 5000);
}
Object.assign(ACT, {
  trtoggle: () => { UI.trOpen = UI.trOpen === false; renderTranscript(MEDIA.id); },
  trseek: el => seekTo(+el.closest('.trl').dataset.t),
  trspk: el => { const { tr, l } = trLine(el); const sp = tr.speakers || []; if (!sp.length) return ACT.trtools(); const i = sp.indexOf(l.spk); l.spk = sp[(i + 1) % (sp.length + 1)] || ''; tr.lastSpk = l.spk; saveItem(tr); el.textContent = l.spk || '—'; },
  trline: el => { const { l } = trLine(el); const sel = getSelection(); const picked = sel && !sel.isCollapsed && el.closest('.trl').contains(sel.anchorNode) ? sel.toString().trim() : '';
    sheet(`<h3>Line at ${fmtT(l.t)}</h3><label for="tlT">Time (m:ss)</label><div class="two"><input type="text" id="tlT" value="${fmtT(l.t)}"><button class="btn ghost sm" data-act="tlnow" style="flex:0 0 auto">Use current time</button></div>
      <label for="tlS">Speaker</label><input type="text" id="tlS" value="${esc(l.spk || '')}" list="tlSs"><datalist id="tlSs">${(getTr(MEDIA.id).speakers || []).map(s => `<option value="${esc(s)}">`).join('')}</datalist>
      <label for="tlX">Text</label><textarea id="tlX">${esc(l.text)}</textarea>
      <div class="acts"><button class="btn danger" data-act="tldel">Delete line</button><span class="spacer"></span><button class="btn ghost" data-act="tlnote">Make a note here</button><button class="btn" data-act="tlsave">Save</button></div>`); $('#sheet').lid = l.id; $('#sheet').picked = picked; },
  tlnow: () => { $('#tlT').value = fmtT(curT()); },
  tlsave: () => { const tr = getTr(MEDIA.id), l = tr.lines.find(x => x.id === $('#sheet').lid); const t = parseTS($('#tlT').value); if (t == null) return toast('Write the time like 12:34'); Object.assign(l, { t, spk: $('#tlS').value.trim(), text: $('#tlX').value.trim() }); delete l.m;
    if (l.spk && !(tr.speakers || []).includes(l.spk)) (tr.speakers = tr.speakers || []).push(l.spk); saveItem(tr); closeSheet(); renderTranscript(MEDIA.id); },
  tldel: el => { if (!armed(el)) return; const tr = getTr(MEDIA.id); tr.lines = tr.lines.filter(x => x.id !== $('#sheet').lid); saveItem(tr); closeSheet(); renderTranscript(MEDIA.id); },
  tlnote: () => { const tr = getTr(MEDIA.id), l = tr.lines.find(x => x.id === $('#sheet').lid), d = getMdoc(MEDIA.id), now = Date.now(), quote = $('#sheet').picked || $('#tlX').value.trim();
    d.annotations.push({ id: uid(), type: 'highlight', nt: 'quote', kind: 'media', text: quote, note: '', why: '', tags: [], color: NT_COLORS.quote, t: l.t, pg: fmtT(l.t), label: fmtT(l.t), created: now, updated: now });
    saveMdoc(MEDIA.id, d); closeSheet(); renderMNotes(true); toast(`Quote saved as a note at ${fmtT(l.t)} ✦ — it’s in your Inbox`); },
  trmenu: () => { const cfg = sttCfg(); sheet(`<h3>Make a transcript</h3>
    <button class="sres" data-act="trimport"><b class="g">入</b><span><span class="t">Import captions or a transcript</span><span class="s">.srt · .vtt · .txt (lines may start with 12:34 and “Name:”) — stays private</span></span></button>
    <button class="sres" data-act="trpaste"><b class="g">貼</b><span><span class="t">Paste a transcript</span><span class="s">e.g. from a podcast’s website or YouTube’s “Show transcript”</span></span></button>
    <button class="sres" data-act="trdict"><b class="g">聲</b><span><span class="t">${TRS.rec ? 'Stop dictation' : 'Dictate'}</span><span class="s">Speak the words; lines are stamped with the playback time. Uses your browser’s speech recognition (Chrome sends audio to Google).</span></span></button>
    <button class="sres" data-act="trauto"><b class="g">機</b><span><span class="t">Automatic transcription</span><span class="s">${cfg.key ? `Sends the uploaded file to ${esc(new URL(cfg.url).host)} (${esc(cfg.model)}). Files up to 25 MB.` : 'Not set up. Add a speech-to-text service in Settings → Transcription.'} Singing is often transcribed poorly.</span></span></button>
    <p class="hint">Typing along needs nothing: write in the box under the player and press Enter.</p>`); },
  trimport: () => { const inp = Object.assign(document.createElement('input'), { type: 'file', accept: '.srt,.vtt,.txt,text/plain,text/vtt' }); inp.onchange = async () => { const f = inp.files[0]; if (!f) return; if (f.size > 5 * 1048576) return toast('That file is too large to be a transcript (over 5 MB).');
    const L = parseCaptions(await f.text()); if (!L.length) return toast('No transcript lines found in that file. Check that it is .srt, .vtt or plain text.', 5000); const tr = ensureTr(MEDIA.id); if (tr.lines.length) await histSnap('item:' + tr.id, stripLocal(tr), 'Before import', true);
    tr.lines = tr.lines.concat(L); for (const l of L) if (l.spk && !(tr.speakers || []).includes(l.spk)) (tr.speakers = tr.speakers || []).push(l.spk); saveItem(tr); closeSheet(); renderTranscript(MEDIA.id); toast(`Imported ${L.length} lines ✦`); }; inp.click(); },
  trpaste: () => sheet(`<h3>Paste a transcript</h3><textarea id="tpX" style="min-height:220px" placeholder="0:00 Host: Welcome back…\n0:12 Guest: Thanks for having me…"></textarea><p class="hint">Times at the start of lines are kept; lines without times get the previous time.</p><div class="acts"><button class="btn" data-act="trpaste2">Add</button></div>`),
  trpaste2: () => { const L = parseCaptions($('#tpX').value); if (!L.length) return toast('Nothing to add'); const tr = ensureTr(MEDIA.id); tr.lines = tr.lines.concat(L); for (const l of L) if (l.spk && !(tr.speakers || []).includes(l.spk)) (tr.speakers = tr.speakers || []).push(l.spk); saveItem(tr); closeSheet(); renderTranscript(MEDIA.id); },
  trdict: () => dictate(), trauto: () => { closeSheet(); autoTranscribe(); },
  trtools: () => { const tr = ensureTr(MEDIA.id); sheet(`<h3>Transcript tools</h3>
    <label for="ttS">Speakers (one per line) — tap a line’s speaker button to cycle through them</label><textarea id="ttS" style="min-height:80px">${esc((tr.speakers || []).join('\n'))}</textarea>
    <label for="ttV">Custom terms — one per line: heard → correct spelling</label><textarea id="ttV" style="min-height:90px" placeholder="hey gel → Hegel\nmanila → Manila">${esc((tr.vocab || []).map(v => (v.from ? v.from + ' → ' : '') + v.to).join('\n'))}</textarea>
    <p class="hint">Correct spellings are also sent as hints to automatic transcription.</p><div class="row"><button class="btn ghost sm" data-act="ttsave">Save</button><button class="btn ghost sm" data-act="ttapply">Save & fix the whole transcript</button></div>
    <label>Export</label><div class="row"><button class="btn ghost sm" data-act="trx" data-v="srt">SRT subtitles</button><button class="btn ghost sm" data-act="trx" data-v="vtt">WebVTT</button><button class="btn ghost sm" data-act="trx" data-v="txt">Text with times</button><button class="btn ghost sm" data-act="trx" data-v="md">Markdown</button><button class="btn ghost sm" data-act="trdraft">Into a draft…</button></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="trhist">History</button><span class="spacer"></span><button class="btn danger sm" data-act="trclear">Delete transcript</button></div>`); },
  ttsave: () => { const tr = ensureTr(MEDIA.id); tr.speakers = $('#ttS').value.split('\n').map(s => s.trim()).filter(Boolean); tr.vocab = $('#ttV').value.split('\n').map(l => l.split(/\s*(?:→|->|=>)\s*/)).filter(p => p[0].trim()).map(p => p.length > 1 ? { from: p[0].trim(), to: p[1].trim() } : { from: '', to: p[0].trim() }); saveItem(tr); closeSheet(); renderTranscript(MEDIA.id); toast('Saved ✦', 1200); },
  ttapply: () => { ACT.ttsave(); const tr = getTr(MEDIA.id); const n = applyVocab(tr); saveItem(tr); renderTranscript(MEDIA.id); toast(`Fixed ${n} line${n === 1 ? '' : 's'} ✦`); },
  trx: el => { const tr = getTr(MEDIA.id), f = el.dataset.v; download(slug(tr.title) + '.' + f, trExport(tr, f), f === 'vtt' ? 'text/vtt' : 'text/plain'); },
  trdraft: () => { const tr = getTr(MEDIA.id); const ps = projects(); if (!ps.length) return toast('Create a work first');
    sheet(`<h3>Copy transcript into a draft</h3><label for="tdP">Section</label><select class="sel" id="tdP">${ps.map(p => p.sections.map(s => `<option value="${p.id}|${s.id}">${esc(p.title)} — ${esc(s.title)}</option>`).join('')).join('')}</select><div class="acts"><button class="btn" data-act="trdraft2">Copy</button></div>`); },
  trdraft2: () => { const tr = getTr(MEDIA.id), [pid, sid] = $('#tdP').value.split('|'), d = getDraft(pid, sid); setDraft(pid, sid, (d.text ? d.text.replace(/\s*$/, '\n\n') : '') + trSorted(tr).map(l => `> [${fmtT(l.t)}] ${l.spk ? l.spk + ': ' : ''}${l.text}`).join('\n>\n') + '\n'); closeSheet(); toast('Copied into the draft ✦'); },
  trhist: () => { const tr = getTr(MEDIA.id); openHistory('item:' + tr.id, tr.title, d => { Object.assign(tr, d); saveItem(tr); renderTranscript(MEDIA.id); }, d => `${(d.lines || []).length} lines · ` + (d.lines || []).slice(0, 3).map(l => l.text).join(' / ')); },
  trclear: el => { if (!armed(el)) return; trashItem(getTr(MEDIA.id)); closeSheet(); renderTranscript(MEDIA.id); }
});

/* ════════ atelier: journal (daily notes, observations, tasks) ════════ */
const todayKey = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const dayItem = k => itemById('day-' + k);
const openTasks = () => items('day').flatMap(d => String(d.body || '').split('\n').map((l, i) => ({ d, i, l })).filter(x => /^\s*[-*] \[ \]/.test(x.l)));
function viewJournal() {
  const k = UI.day || todayKey(); const d = dayItem(k); const days = items('day').sort((a, b) => b.id.localeCompare(a.id));
  const tasks = openTasks();
  V(`<div class="vh"><h2>Journal</h2><span class="sub">daily notes · field notes · tasks</span><span class="spacer"></span><input type="date" class="sel" id="jDate" value="${k}" style="width:auto"><button class="btn ghost sm" data-act="jtoday">Today</button></div>
    <p class="lead">Observations, listening notes, plant sightings, sketches of thought. Write <code>- [ ] something</code> for a task; tick it with <code>- [x]</code>.</p>
    <div class="jwrap"><div class="jmain"><div class="meta">${new Date(k + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
      <textarea id="jBody" class="jbody" placeholder="What did you notice today?">${esc(d?.body || '')}</textarea><div class="hint" id="jSave">${d ? 'Saved' : 'Starts saving when you write'}</div>
      ${d ? linksPanel(d) : ''}</div>
      <aside class="jside"><div class="meta">Open tasks (${tasks.length})</div>${tasks.slice(0, 40).map(x => `<button class="sres" data-act="jtask" data-id="${x.d.id}" data-i="${x.i}"><b class="g">☐</b><span><span class="t">${esc(x.l.replace(/^\s*[-*] \[ \]\s*/, ''))}</span><span class="s">${x.d.id.slice(4)} · tap to tick</span></span></button>`).join('') || '<p class="hint">No open tasks.</p>'}
        <div class="meta" style="margin-top:14px">Days</div>${days.slice(0, 60).map(x => `<button class="sres ${x.id === 'day-' + k ? 'on' : ''}" data-act="jopen" data-k="${x.id.slice(4)}"><b class="g">誌</b><span><span class="t">${x.id.slice(4)}</span><span class="s">${esc(String(x.body || '').slice(0, 70))}</span></span></button>`).join('') || '<p class="hint">No entries yet.</p>'}</aside></div>`);
  $('#jDate').onchange = e => { if (e.target.value) { UI.day = e.target.value; render(); } };
  $('#jBody').addEventListener('input', debounce(e => { let it = dayItem(k); if (!it) { it = newItem('day', { id: 'day-' + k, title: 'Journal ' + k }); } it.body = e.target.value; saveItem(it); const s = $('#jSave'); if (s) s.textContent = canWrite() ? 'Saving…' : 'Saved on this device'; }, 600));
}
Object.assign(ACT, {
  jtoday: () => { UI.day = todayKey(); render(); }, jopen: el => { UI.day = el.dataset.k; render(); },
  jtask: el => { const d = itemById(el.dataset.id), L = d.body.split('\n'); L[+el.dataset.i] = L[+el.dataset.i].replace('[ ]', '[x]'); d.body = L.join('\n'); saveItem(d); render(); toast('Done ✦', 1000); }
});

/* ════════ atelier: works of every form, inbox captures, navigation ════════ */
Object.assign(KINDS, {
  essay: { group: 'Essay', label: 'Essay', g: '散', plan: ['Question or provocation', 'Gather materials', 'Outline', 'First draft', 'Revise for argument', 'Line edit', 'Share or publish'], arg: 'The question the essay pursues, and where it lands.', secs: [['Opening', 1, 'Begin with the question, scene or problem.', 500], ['Movement I', 1, '', 1200], ['Movement II', 1, '', 1200], ['Movement III', 1, '', 1200], ['Close', 1, 'Where the thinking arrives.', 500]] },
  album: { group: 'Creative', label: 'Album', g: '輯', plan: ['Concept & throughline', 'Song list drafted', 'Lyrics complete', 'Arrangements', 'Demos recorded (outside Quill)', 'Track order & credits', 'Artwork brief', 'Release plan'], arg: 'What the album is about, as one thread through every track.', secs: [['Concept & throughline', 1, 'Link your songs and album project under Materials.', 400], ['Track notes', 1, 'One paragraph per track: what it does in the whole.', 1200], ['Liner notes', 1, '', 800], ['Credits', 1, '', 0], ['Artwork brief', 1, 'Link aesthetics from Collect.', 300]] },
  film: { group: 'Creative', label: 'Film', g: '影', plan: ['Logline', 'Treatment', 'Research dossier', 'Script draft', 'Shot list', 'Production notes', 'Edit notes (outside Quill)', 'Release'], arg: 'The logline: who wants what, and what stands in the way — or what the film reveals.', secs: [['Logline', 1, 'One or two sentences.', 60], ['Synopsis', 1, '', 600], ['Treatment', 1, 'The story in prose, present tense.', 3000], ['Characters / subjects', 1, '', 800], ['Scenes', 1, 'One paragraph per scene.', 2500], ['Script', 1, 'INT./EXT. headings, action, dialogue.', 12000], ['Shot list', 1, 'Scene · shot · framing · movement · notes.', 1000], ['Production notes', 1, 'Locations, people, equipment — link places from Collect.', 600]] },
  podcast: { group: 'Creative', label: 'Podcast', g: '播', plan: ['Episode concept', 'Research', 'Guest prep', 'Script / outline', 'Record (outside Quill)', 'Transcript', 'Show notes', 'Publish'], arg: 'What a listener should come away with.', secs: [['Episode plan', 1, 'Segments and timings.', 400], ['Research notes', 1, 'Link sources and media under Materials.', 1500], ['Interview questions', 1, '', 500], ['Script', 1, '', 3000], ['Show notes', 1, 'Summary, timestamps, links, credits.', 500]] },
  visual: { group: 'Creative', label: 'Visual work', g: '畫', plan: ['Concept', 'References & moodboard', 'Studies & sketches', 'Final work', 'Statement', 'Documentation'], arg: 'What the work explores.', secs: [['Concept', 1, '', 400], ['References', 1, 'Link aesthetics and drawings under Materials.', 400], ['Process notes', 1, '', 800], ['Artist statement', 1, '', 400]] },
  dossier: { group: 'Research', label: 'Research dossier', g: '案', plan: ['Scope & questions', 'Sources gathered', 'Sources annotated', 'Synthesis', 'Findings written'], arg: 'The question the dossier answers.', secs: [['Scope & questions', 1, '', 400], ['Background', 1, '', 1200], ['Findings by theme', 1, 'Cite with [@key, page].', 3000], ['Open questions', 1, '', 400], ['Sources', 1, 'Your bibliography is built automatically on export.', 0]] },
  design: { group: 'Research', label: 'Invention / design', g: '創', plan: ['Problem & requirements', 'Research & prior art', 'Concept sketches', 'Diagrams / schematic', 'Prototype notes', 'Test log', 'Revisions', 'Documentation'], arg: 'The problem, and the idea for solving it.', secs: [['Problem & requirements', 1, '', 600], ['Prior art', 1, 'What exists already, with sources.', 800], ['Concept', 1, 'Add figures from Studio with “Add to a draft”.', 800], ['Technical description', 1, '', 1500], ['Bill of materials', 1, '', 0], ['Test log', 1, 'Date · what you tried · result.', 800], ['Limitations & safety notes', 1, 'What has NOT been verified.', 400]] },
  custom: { group: 'Custom', label: 'Your own form', g: '自', plan: ['Plan', 'Gather', 'Draft', 'Revise', 'Finish'], arg: 'What this work is for.', secs: [['Part 1', 1, '', 1000]] }
});
const KIND_GROUPS = ['Thesis', 'Article', 'Book', 'Essay', 'Creative', 'Research', 'Custom'];
function tabMaterials(p, head) {
  const mats = p.materials || [];
  V(head + `<p class="lead">Everything this work draws on — concepts, collection items, drawings, songs, sculpts, media, books. Linking keeps the original where it is, so nothing is copied or lost.</p>
    <div class="row" style="margin-bottom:10px"><button class="btn sm" data-act="matadd">+ Link material</button></div>
    ${mats.length ? mats.map((m, i) => `<div class="lrow">${refChip(m.ref)}<span class="rel" style="flex:1">${esc(m.note || '')}</span><button class="btn ghost sm" data-act="matnote" data-i="${i}">Note</button><button class="rx" data-act="matdel" data-i="${i}" aria-label="Unlink">×</button></div>`).join('') : '<div class="empty"><b>材</b>No materials linked yet.</div>'}`);
}
function newWorkFrom(ref, title) { ACT.newproj(); $('#npT').value = title || ''; $('#sheet').fromRef = ref; }
Object.assign(ACT, {
  matadd: () => { const p = curProj(); pickRef('Link material to “' + p.title + '”', ref => { (p.materials = p.materials || []).push({ ref, note: '' }); touchProj(p); render(); toast('Linked ✦'); }); },
  matdel: el => { if (!armed(el, '?')) return; const p = curProj(); p.materials.splice(+el.dataset.i, 1); touchProj(p); render(); },
  matnote: el => { const p = curProj(), m = p.materials[+el.dataset.i]; askText('Why this material matters here', m.note, v => { m.note = v; touchProj(p); render(); }); }
});

/* captures in the Inbox */
const capItems = () => items('capture', i => i.status === 'inbox');
const CAPG = { thought: '思', link: '鏈', quote: '引', photo: '像', voice: '聲' };
function viewCaptures() {
  const list = UI.showDone ? items('capture') : capItems();
  return list.map(c => `<div class="card cap" data-cid="${c.id}"><div class="meta">${CAPG[c.type] || '收'} ${esc(c.type)} · ${new Date(c.created).toLocaleString()}${c.status !== 'inbox' ? ' · sorted' : ''}</div>
    ${c.asset && /^image\//.test(c.asset.type) ? `<img class="capimg" data-asset="${esc(c.asset.path)}" alt="">` : ''}${c.asset && /^(audio|video)\//.test(c.asset.type) ? `<audio controls data-asset="${esc(c.asset.path)}" style="width:100%"></audio>` : ''}${c.asset && !/^(image|audio|video)\//.test(c.asset.type) ? `<div class="hint">📎 ${esc(c.asset.name || c.asset.path)}</div>` : ''}
    ${c.body ? `<div class="note">${esc(c.body)}</div>` : ''}${c.url ? `<div><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></div>` : ''}
    ${(c.tags || []).length ? `<div class="tags">${c.tags.map(x => `<span class="tag">#${esc(x)}</span>`).join('')}</div>` : ''}
    <div class="acts2"><button class="btn ghost sm" data-act="capto" data-v="idea">思 Idea</button><button class="btn ghost sm" data-act="capto" data-v="col">集 Collect</button><button class="btn ghost sm" data-act="capto" data-v="concept">念 Concept</button><button class="btn ghost sm" data-act="capto" data-v="day">誌 Journal</button>${c.url ? '<button class="btn ghost sm" data-act="capto" data-v="media">觀 Media</button>' : ''}<button class="btn ghost sm" data-act="capto" data-v="work">卷 Work…</button>${c.status === 'inbox' ? '<button class="btn ghost sm" data-act="capdone">✓ Done</button>' : ''}<button class="btn ghost sm" data-act="capdel">Delete</button></div></div>`).join('') || `<div class="empty"><b>收</b>${UI.showDone ? 'No captures yet.' : 'No captures waiting. Tap ✦ to capture anything.'}</div>`;
}
Object.assign(ACT, {
  inboxtab: el => { UI.inboxTab = el.dataset.v; render(); },
  capdone: el => { const c = itemById(el.closest('[data-cid]').dataset.cid); c.status = 'done'; saveItem(c); render(); },
  capdel: el => { if (!armed(el)) return; trashItem(itemById(el.closest('[data-cid]').dataset.cid)); render(); },
  capto: el => { const c = itemById(el.closest('[data-cid]').dataset.cid), v = el.dataset.v, txt = [c.body, c.url].filter(Boolean).join('\n\n'), done = () => { c.status = 'done'; saveItem(c); };
    if (v === 'idea') { const now = Date.now(); const idea = { id: uid(), title: (c.title || '').slice(0, 80), body: txt, tags: c.tags || [], refs: [], created: now, updated: now }; ST.ideas.push(idea); saveState(); done(); UI.view = 'ideas'; render(); openIdea(idea); return; }
    if (v === 'col') { const it = newItem('col', { ctype: 'aesthetic', title: c.title, body: txt, tags: c.tags || [], photos: c.asset && /^image\//.test(c.asset.type) ? [{ path: c.asset.path, caption: '' }] : [], links: [{ to: 'item:' + c.id, rel: 'captured as' }] }); colSheet(Object.assign(it, { fields: undefined })); $('#sheet').it = it; const old = ACT.colsave; ACT.colsave = async () => { ACT.colsave = old; await old(); done(); }; return; }
    if (v === 'concept') { const it = newItem('concept', { title: (c.title || 'New concept').slice(0, 60), def: '', notes: txt, questions: '', examples: '', gen: [], tags: c.tags || [] }); saveItem(it); done(); UI.view = 'concepts'; UI.open = it.id; UI.cTab = 'account'; render(); return; }
    if (v === 'day') { const k = todayKey(c.created ? new Date(c.created) : new Date()); let d = dayItem(k) || newItem('day', { id: 'day-' + k, title: 'Journal ' + k, body: '' }); d.body = (d.body ? d.body.replace(/\s*$/, '\n\n') : '') + txt; if (c.asset) (d.links = d.links || []).push({ to: 'item:' + c.id, rel: 'attachment' }); saveItem(d); done(); UI.view = 'journal'; UI.day = k; render(); return; }
    if (v === 'media') { done(); mediaSheet(null); $('#mUrl').value = c.url; $('#mTitle').value = c.title !== c.url ? c.title : ''; return; }
    if (v === 'work') { const ps = projects(); sheet(`<h3>Link to a work</h3>${ps.map(p => `<button class="sres" data-act="capwork" data-pid="${p.id}"><b class="g">卷</b><span><span class="t">${esc(p.title)}</span></span></button>`).join('') || '<p class="hint">No works yet.</p>'}<div class="acts"><button class="btn ghost" data-act="capnewwork">+ Start a new work from this</button></div>`); $('#sheet').cid = c.id; }
  },
  capwork: el => { const c = itemById($('#sheet').cid), p = projById(el.dataset.pid); (p.materials = p.materials || []).push({ ref: 'item:' + c.id, note: '' }); touchProj(p); c.status = 'done'; saveItem(c); closeSheet(); toast('Linked to ' + p.title + ' ✦'); render(); },
  capnewwork: () => { const c = itemById($('#sheet').cid); c.status = 'done'; saveItem(c); newWorkFrom('item:' + c.id, (c.title || '').slice(0, 60)); }
});

/* navigation for the new workspaces */
const VIEWS = { collect: () => viewCollect(), concepts: () => viewConcepts(), studio: () => viewStudio(), music: () => viewMusic(), sculpt: () => viewSculpt(), journal: () => viewJournal() };

/* settings: transcription service, storage, trash, honest limits */
function settingsExtra() {
  const c = sttCfg(), n = [...AT.items.values()].filter(i => !i.deleted).length, pend = [...AT.items.values()].filter(i => i._dirty).length + AT.blobQ.size;
  return `<label>Your work on this device</label><p class="hint">${n} items in the atelier · ${pend ? `<b>${pend} waiting to upload</b>` : 'all uploaded'}${IDB.memOnly ? ' · <b style="color:#ffb199">this browser won’t keep a device copy — stay connected and make backups</b>' : ''}. Everything is also saved in your GitHub library under <b>quill/</b>.</p>
    <div class="row"><button class="btn ghost sm" data-act="trash">Trash</button><button class="btn ghost sm" data-act="limits">What Quill can and can’t do</button><button class="btn ghost sm" data-act="syncnow">Upload now</button></div>
    <label>Transcription (optional)</label><p class="hint">Automatic transcription sends an uploaded recording to the speech-to-text service you name here, using your own key. Leave empty to keep everything private (type along or import captions instead). The key stays on this device only.</p>
    <label for="sttU">Service address (OpenAI-compatible)</label><input type="text" id="sttU" value="${esc(c.url)}" autocapitalize="off" spellcheck="false">
    <div class="two"><div><label for="sttM">Model</label><input type="text" id="sttM" value="${esc(c.model)}"></div><div><label for="sttL">Language (optional, e.g. en, tl, fil)</label><input type="text" id="sttL" value="${esc(c.lang)}"></div></div>
    <label for="sttK">Service key</label><input type="password" id="sttK" value="${esc(c.key)}" autocomplete="off" placeholder="sk-…">`;
}
ACT.syncnow = () => { if (!canWrite()) return toast('Connect GitHub with a token first'); for (const it of AT.items.values()) if (it._dirty) AT.queue.add(it.id); flushItems(); toast('Uploading…', 1500); };
ACT.limits = () => sheet(`<h3>What Quill can and can’t do</h3><div class="prose small">
  <p><b>Works fully:</b> reading and annotating PDF/EPUB; websites, videos and podcasts with timestamped notes; Chicago citations and Word/Markdown export; ideas, matrix and projects of every form; collections with custom kinds; concepts with relations and genealogies; studio drawings, diagrams, schematics and jewelry sheets; songs with chords, ABC melodies and album projects; journal; search across everything; version history and trash.</p>
  <p><b>Works with limits:</b> 3D sculpt (basic brushes and mirror; no masking, remeshing or multiple objects). Schematic checks find drawing mistakes only. Transcripts: typing along and importing captions are reliable; dictation and automatic transcription depend on outside services and are often wrong with music or noise. Maps show one place at a time through OpenStreetMap. ABC sheet music needs a connection the first time.</p>
  <p><b>Not done in Quill:</b> recording, mixing or mastering audio; editing video; circuit simulation, PCB layout or electrical safety checks; manufacturing, casting or 3D-print validation; publishing. Quill organises and documents that work and links to the files.</p>
  <p><b>Never invented:</b> Quill does not write history, citations, identifications, provenance or meanings for you. Everything is yours, labelled by kind of claim.</p>
  <p><b>Storage:</b> each item is saved on this device first, then to your GitHub library (quill/items, quill/assets). Files over 100 MB can’t be stored on GitHub. The backup in Settings packs everything into one zip.</p></div>`);
/* figures in Word: a real embedded picture with a caption */
async function docxFigure(b, figs) {
  const cap = b.cap ? para('Caption', run(b.cap)) : '';
  try { const u = await assetURL(b.src); if (!u) throw new Error('missing'); let blob = await (await fetch(u)).blob(), type = blob.type;
    if (!/^image\/(png|jpeg)$/.test(type)) { const bm = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); blob = await new Promise(r => c.toBlob(r, 'image/png')); type = 'image/png'; }
    const bmp = await createImageBitmap(blob), buf = await blob.arrayBuffer();
    const emuW = Math.min(5486400, bmp.width * 9525), emuH = Math.round(emuW * bmp.height / bmp.width), n = figs.length + 1, rid = 'rIdImg' + n, name = `image${n}.${type === 'image/png' ? 'png' : 'jpeg'}`; figs.push({ rid, name, buf });
    return para('Figure', `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emuW}" cy="${emuH}"/><wp:docPr id="${n}" name="Figure ${n}" descr="${xe(b.cap)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emuW}" cy="${emuH}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`) + cap;
  } catch { return para('Caption', run(`[Figure: ${b.cap || b.src} — the picture isn’t on this device yet; it is in your library at ${b.src}]`)); }
}
ACT.dhist = () => { const pid = UI.pid, sid = UI.sid, ta = $('#draft'); if (ta && ta.dataset.pid) setDraft(ta.dataset.pid, ta.dataset.sid, ta.value);
  histSnap(`draft:${pid}:${sid}`, { text: getDraft(pid, sid).text }, 'Current version', true).then(() => openHistory(`draft:${pid}:${sid}`, secById(pid, sid)?.title || 'Section', d => setDraft(pid, sid, d.text || ''), d => (d.text || '').slice(0, 300))); };
;(window.__q = window.__q || []).push('q5');
