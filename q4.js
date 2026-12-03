'use strict';
/* ════════ atelier: philosophical concept system ════════ */
/* The app organises; you research and interpret. Nothing here is generated:
   every definition, connection and genealogical entry is written by you, and
   each one says what kind of claim it is. */
const REL_PRESETS = ['influences', 'is influenced by', 'contrasts with', 'depends on', 'reframes', 'is an example of', 'generalises', 'is a species of', 'opposes', 'presupposes', 'emerges from', 'is translated as', 'is confused with'];
const yearSort = d => { const s = String(d || '').toLowerCase(); let m;
  if ((m = s.match(/(\d{1,2})(?:st|nd|rd|th)\s*(?:c\.?|cent)/))) { const c = +m[1]; return /bce|bc\b/.test(s) ? -(c * 100 - 50) : c * 100 - 50; }
  if ((m = s.match(/-?\d{1,4}/))) { const y = Math.abs(+m[0]); return /bce|bc\b|b\.c/.test(s) || +m[0] < 0 ? -y : y; }
  return null; };
const concepts = () => items('concept').sort((a, b) => (a.title || '').localeCompare(b.title || ''));

function viewConcepts() {
  const it = UI.open && itemById(UI.open);
  if (it && it.kind === 'concept') return viewConcept(it);
  UI.open = null;
  const cs = concepts(), mode = UI.cMode || 'list';
  V(`<div class="vh"><h2>Concepts</h2><span class="sub">connect ideas · trace their genealogy</span><span class="spacer"></span><button class="btn sm" data-act="cnew">+ Concept</button></div>
    <p class="lead">Give each concept a page in your own words, connect it to others with <b>named relations</b>, and trace how its meaning changed over time. You write the history; Quill keeps it organised and shows what is <b>documented</b>, what is <b>interpretation</b> and what is still a <b>question</b>.</p>
    <div class="seg" style="max-width:420px;margin-bottom:12px">${[['list', 'Pages'], ['graph', 'Map'], ['rels', 'All relations'], ['time', 'Timeline']].map(([k, l]) => `<button data-act="cmode" data-v="${k}" class="${mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${!cs.length ? `<div class="empty"><b>念</b>No concepts yet. Start with one you keep returning to.</div>` :
      mode === 'graph' ? conceptGraph(cs) : mode === 'rels' ? allRelations(cs) : mode === 'time' ? allTimeline(cs) :
      `<div class="grid2">${cs.map(c => `<div class="card idea" data-act="copen" data-id="${c.id}"><div class="meta">念 Concept · ${(c.links || []).length} connections · ${(c.gen || []).length} genealogy entries</div><h3 style="margin-top:4px">${esc(c.title)}</h3><div class="body">${esc(c.def || '') || '<i>No definition yet.</i>'}</div></div>`).join('')}</div>`}`);
  if (mode === 'graph') wireGraph();
}
function viewConcept(c) {
  const tab = UI.cTab || 'account';
  const head = `<div class="vh"><button class="ib" data-act="cback" aria-label="All concepts">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">念 Concept</div><h2 class="ttl">${esc(c.title)}</h2></div>
    <button class="btn ghost sm" data-act="chist">History</button><button class="btn ghost sm" data-act="cexp">Export</button><button class="btn ghost sm" data-act="cren">Rename</button></div>
    <div class="seg ptabs">${[['account', 'Account'], ['links', 'Connections'], ['gen', 'Genealogy']].map(([k, l]) => `<button data-act="ctab" data-v="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (tab === 'account') {
    V(head + `<div class="card argbox">${[['def', 'My definition', 'In your own words. Revise as your understanding changes.'], ['notes', 'Notes', 'Working notes, distinctions, problems.'], ['questions', 'Questions', 'What you still need to find out.'], ['examples', 'Examples', 'Cases that illustrate or test the concept.']].map(([k, l, ph]) =>
      `<label class="meta" for="c_${k}" style="display:block;margin:12px 0 6px">${l}</label><textarea id="c_${k}" data-cfield="${k}" placeholder="${esc(ph)}">${esc(c[k] || '')}</textarea>`).join('')}
      <label class="meta" for="c_tags" style="display:block;margin:12px 0 6px">Tags</label><input class="sel" type="text" id="c_tags" data-cfield="tags" value="${esc((c.tags || []).join(', '))}"></div>
      <p class="hint">Saved as you type.</p><div class="row"><button class="btn ghost sm" data-act="coltowork" data-id="${c.id}">Develop into a work…</button><span class="spacer"></span><button class="btn danger sm" data-act="cdel">Delete concept</button></div>`);
    return;
  }
  if (tab === 'links') {
    const back = concepts().filter(o => o.id !== c.id && (o.links || []).some(l => l.to === 'item:' + c.id));
    V(head + `<div class="row" style="margin-bottom:8px"><button class="btn sm" data-act="clink">+ Connect to a concept</button><button class="btn ghost sm" data-act="linkadd" data-id="${c.id}" data-rels="${esc(['discussed in', 'source for', 'illustrated by', ...REL_PRESETS].join('|'))}">+ Connect to a book, media or item</button></div>
      <p class="hint">Each connection has its own explanation, kind of claim and source.</p>
      ${(c.links || []).map((l, i) => relCard(c, l, i)).join('') || '<div class="empty">No connections yet.</div>'}
      ${back.length ? `<div class="meta" style="margin-top:16px">Other concepts that point here</div>${back.map(o => (o.links || []).filter(l => l.to === 'item:' + c.id).map(l => `<div class="ann"><div class="loc"><button class="lnk" data-act="copen" data-id="${o.id}">${esc(o.title)}</button> → <b>${esc(l.rel)}</b> → ${esc(c.title)}</div>${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}<div class="tags">${claimPill(l.claim)}${l.src ? `<span class="srcmini">${esc(l.src)}</span>` : ''}</div></div>`).join('')).join('')}` : ''}`);
    return;
  }
  const gen = (c.gen || []).slice().sort((a, b) => (a.sort ?? 1e9) - (b.sort ?? 1e9));
  const branches = [...new Set(gen.map(g => g.branch || 'Main line'))];
  V(head + `<div class="row" style="margin-bottom:8px"><button class="btn sm" data-act="gnew">+ Add an entry</button><span class="hint">Texts, people, events, traditions and shifts in meaning — in your words, with your sources.</span></div>
    ${gen.length ? `<div class="chips">${branches.map(b => `<span class="chip">${esc(b)}<span class="n">${gen.filter(g => (g.branch || 'Main line') === b).length}</span></span>`).join('')}</div>
      <ol class="gen">${gen.map((g, i) => `${g.cont === 'break' && i ? '<li class="gbreak" aria-label="Discontinuity">— discontinuity / break —</li>' : ''}<li class="gitem" data-gid="${g.id}">
        <div class="gdate">${esc(g.date || 'undated')}${g.uncertain ? '<span class="unc" title="Uncertain date">≈ uncertain</span>' : ''}</div>
        <div class="gbody"><div class="meta">${esc(g.branch || 'Main line')}${g.cont === 'contested' ? ' · contested link' : ''}</div><b>${esc(g.title || '')}</b>${g.text ? `<div class="note">${esc(g.text)}</div>` : ''}${g.quote ? `<blockquote>${esc(g.quote)}</blockquote>` : ''}
          <div class="tags">${claimPill(g.claim)}${g.src ? `<span class="srcmini">${esc(g.src)}</span>` : ''}${g.ref ? refChip(g.ref) : ''}</div>
          <div class="acts2"><button class="btn ghost sm" data-act="gedit" data-gid="${g.id}">Edit</button></div></div></li>`).join('')}</ol>`
      : '<div class="empty"><b>譜</b>No genealogy yet. Add the earliest use you know, then build forward and branch where the meaning splits.</div>'}`);
}
const relCard = (c, l, i) => { const r = refInfo(l.to);
  return `<div class="ann"><div class="loc">${esc(c.title)} → <b>${esc(l.rel || 'related to')}</b> → ${refChip(l.to)}</div>${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}<div class="tags">${claimPill(l.claim)}${l.src ? `<span class="srcmini">${esc(l.src)}</span>` : ''}</div>
    <div class="acts2"><button class="btn ghost sm" data-act="cledit" data-i="${i}">Edit</button><button class="btn ghost sm" data-act="linkdel" data-id="${c.id}" data-i="${i}">Remove</button></div></div>`; };
function allRelations(cs) {
  const rels = []; for (const c of cs) (c.links || []).forEach(l => rels.push({ c, l }));
  const types = [...new Set(rels.map(r => r.l.rel))].sort(); const f = UI.cRel;
  return `<div class="chips"><button class="chip ${!f ? 'on' : ''}" data-act="crelf" data-v="">All relations</button>${types.map(t => `<button class="chip ${f === t ? 'on' : ''}" data-act="crelf" data-v="${esc(t)}">${esc(t)}<span class="n">${rels.filter(r => r.l.rel === t).length}</span></button>`).join('')}</div>
    ${rels.filter(r => !f || r.l.rel === f).map(({ c, l }) => `<div class="ann"><div class="loc"><button class="lnk" data-act="copen" data-id="${c.id}">${esc(c.title)}</button> → <b>${esc(l.rel)}</b> → ${refChip(l.to)}</div>${l.note ? `<div class="note">${esc(l.note)}</div>` : ''}<div class="tags">${claimPill(l.claim)}${l.src ? `<span class="srcmini">${esc(l.src)}</span>` : ''}</div></div>`).join('') || '<div class="empty">No relations yet.</div>'}`;
}
function allTimeline(cs) {
  const all = []; for (const c of cs) for (const g of c.gen || []) all.push({ c, g });
  all.sort((a, b) => (a.g.sort ?? 1e9) - (b.g.sort ?? 1e9));
  return all.length ? `<ol class="gen">${all.map(({ c, g }) => `<li class="gitem"><div class="gdate">${esc(g.date || 'undated')}${g.uncertain ? '<span class="unc">≈ uncertain</span>' : ''}</div><div class="gbody"><div class="meta"><button class="lnk" data-act="copen" data-id="${c.id}">${esc(c.title)}</button> · ${esc(g.branch || 'Main line')}</div><b>${esc(g.title || '')}</b>${g.text ? `<div class="note">${esc(g.text)}</div>` : ''}<div class="tags">${claimPill(g.claim)}</div></div></li>`).join('')}</ol>` : '<div class="empty">No dated entries yet.</div>';
}
/* a small force layout, computed once per view so it stays readable */
function conceptGraph(cs) {
  const W = 900, H = 620, ids = new Set(cs.map(c => 'item:' + c.id));
  const edges = []; for (const c of cs) for (const l of c.links || []) if (ids.has(l.to) && (!UI.cRel || l.rel === UI.cRel)) edges.push({ a: 'item:' + c.id, b: l.to, rel: l.rel, claim: l.claim });
  const N = cs.map((c, i) => ({ id: 'item:' + c.id, c, x: W / 2 + Math.cos(i * 2.4) * (60 + i * 9), y: H / 2 + Math.sin(i * 2.4) * (60 + i * 9), vx: 0, vy: 0 }));
  const M = new Map(N.map(n => [n.id, n]));
  for (let it = 0; it < 320; it++) {
    for (const a of N) for (const b of N) if (a !== b) { const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + .01, f = 5200 / d2; a.vx += dx * f / Math.sqrt(d2); a.vy += dy * f / Math.sqrt(d2); }
    for (const e of edges) { const a = M.get(e.a), b = M.get(e.b); const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 150) * .02; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
    for (const n of N) { n.vx += (W / 2 - n.x) * .004; n.vy += (H / 2 - n.y) * .004; n.x += Math.max(-20, Math.min(20, n.vx)); n.y += Math.max(-20, Math.min(20, n.vy)); n.vx *= .5; n.vy *= .5; n.x = Math.max(70, Math.min(W - 70, n.x)); n.y = Math.max(40, Math.min(H - 40, n.y)); }
  }
  const types = [...new Set(cs.flatMap(c => (c.links || []).filter(l => ids.has(l.to)).map(l => l.rel)))];
  return `<div class="chips"><button class="chip ${!UI.cRel ? 'on' : ''}" data-act="crelf" data-v="">All</button>${types.map(t => `<button class="chip ${UI.cRel === t ? 'on' : ''}" data-act="crelf" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="cgraph"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of concepts and their relations"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#e9c46a"/></marker></defs>
      ${edges.map(e => { const a = M.get(e.a), b = M.get(e.b); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ex = b.x - dx / d * 46, ey = b.y - dy / d * 22;
        return `<g class="ge ${e.claim === 'hypothesis' || e.claim === 'question' ? 'dash' : ''}"><line x1="${a.x}" y1="${a.y}" x2="${ex}" y2="${ey}" marker-end="url(#ah)"/><text x="${mx}" y="${my - 5}" text-anchor="middle">${esc(e.rel)}${e.claim ? ' · ' + CLAIMS[e.claim]?.label : ''}</text></g>`; }).join('')}
      ${N.map(n => `<g class="gn" data-act="copen" data-id="${n.c.id}" tabindex="0" role="button" aria-label="${esc(n.c.title)}"><ellipse cx="${n.x}" cy="${n.y}" rx="${Math.min(110, 26 + n.c.title.length * 4.2)}" ry="22"/><text x="${n.x}" y="${n.y + 5}" text-anchor="middle">${esc(n.c.title.slice(0, 26))}</text></g>`).join('')}</svg></div>
    <p class="hint">Dashed lines are hypotheses or open questions. Tap a concept to open it. The same relations are listed in words under “All relations”.</p>`;
}
function wireGraph() { $$('.gn').forEach(g => g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); UI.open = g.dataset.id; render(); } })); }
function genSheet(c, g) {
  sheet(`<h3>${g.id ? 'Edit' : 'New'} genealogy entry</h3><p class="hint">Record what you found and where. Mark uncertain dates and say what kind of claim this is.</p>
    <div class="two"><div><label for="gDate">Date as written</label><input type="text" id="gDate" value="${esc(g.date || '')}" placeholder="c. 380 BCE · 1781 · 12th century"></div><div><label for="gBr">Lineage / branch</label><input type="text" id="gBr" list="gBrs" value="${esc(g.branch || '')}" placeholder="Main line"><datalist id="gBrs">${[...new Set((c.gen || []).map(x => x.branch).filter(Boolean))].map(b => `<option value="${esc(b)}">`).join('')}</datalist></div></div>
    <label class="chk"><input type="checkbox" id="gUnc" ${g.uncertain ? 'checked' : ''}> The date is uncertain or approximate</label>
    <label for="gT">Text, person, event or tradition</label><input type="text" id="gT" value="${esc(g.title || '')}" placeholder="e.g. Plato, Republic VI–VII">
    <label for="gX">What the concept meant here / how it changed</label><textarea id="gX">${esc(g.text || '')}</textarea>
    <label for="gQ">Quotation (optional)</label><textarea id="gQ" style="min-height:70px">${esc(g.quote || '')}</textarea>
    <label for="gS">Source / citation</label><input type="text" id="gS" value="${esc(g.src || '')}" placeholder="Author, Title, page — exactly as you will cite it">
    <label for="gC">Kind of claim</label>${claimSelect('gC', g.claim || 'documented', ['documented', 'teaching', 'interpretation', 'hypothesis', 'question', 'estimate'])}
    <label for="gK">Link to what came before</label><select class="sel" id="gK"><option value="">Continuity (develops from earlier entries)</option><option value="break" ${g.cont === 'break' ? 'selected' : ''}>Discontinuity / break</option><option value="contested" ${g.cont === 'contested' ? 'selected' : ''}>Contested link (scholars disagree)</option></select>
    <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-act="greflink">${g.ref ? 'Linked: ' + esc(refInfo(g.ref).label) : 'Link a book, media or item'}</button></div>
    <div class="acts">${g.id ? '<button class="btn danger" data-act="gdel">Delete</button><span class="spacer"></span>' : ''}<button class="btn" data-act="gsave">Save entry</button></div>`);
  $('#sheet').g = g;
}
const cfieldSave = debounce(el => { const c = itemById(UI.open); if (!c) return; const k = el.dataset.cfield; c[k] = k === 'tags' ? el.value.split(',').map(s => s.trim()).filter(Boolean) : el.value; saveItem(c); }, 600);
document.addEventListener('input', e => { if (e.target.dataset?.cfield) cfieldSave(e.target); });
Object.assign(ACT, {
  cmode: el => { UI.cMode = el.dataset.v; render(); },
  crelf: el => { UI.cRel = el.dataset.v || null; render(); },
  copen: el => { UI.view = 'concepts'; UI.open = el.dataset.id; UI.cTab = UI.cTab || 'account'; render(); $('#view').scrollTop = 0; },
  cback: () => { UI.open = null; render(); },
  ctab: el => { UI.cTab = el.dataset.v; render(); },
  cnew: () => { sheet(`<h3>New concept</h3><label for="cnT">Name</label><input type="text" id="cnT" placeholder="e.g. Sublime, Dao, Mana, Recognition"><label for="cnD">First definition (optional)</label><textarea id="cnD" style="min-height:80px"></textarea><div class="acts"><button class="btn" data-act="cnsave">Create</button></div>`); setTimeout(() => $('#cnT').focus(), 50); },
  cnsave: () => { const t = $('#cnT').value.trim(); if (!t) return toast('Name the concept'); if (concepts().some(c => c.title.toLowerCase() === t.toLowerCase())) return toast('You already have a concept with that name');
    const c = newItem('concept', { title: t, def: $('#cnD').value.trim(), notes: '', questions: '', examples: '', gen: [] }); saveItem(c); closeSheet(); UI.view = 'concepts'; UI.open = c.id; UI.cTab = 'account'; render(); },
  cren: () => { const c = itemById(UI.open); sheet(`<h3>Rename concept</h3><input type="text" id="crT" value="${esc(c.title)}"><div class="acts"><button class="btn" data-act="crsave">Save</button></div>`); },
  crsave: () => { const c = itemById(UI.open), t = $('#crT').value.trim(); if (t) { c.title = t; saveItem(c); } closeSheet(); render(); },
  cdel: el => { if (!armed(el)) return; trashItem(itemById(UI.open)); UI.open = null; render(); },
  chist: () => { const c = itemById(UI.open); openHistory('item:' + c.id, c.title, d => { Object.assign(c, d); saveItem(c); }, d => [d.def, (d.gen || []).length + ' genealogy entries', (d.links || []).length + ' connections'].filter(Boolean).join(' · ')); },
  cexp: () => { const c = itemById(UI.open); download(slug(c.title) + ' — concept.md', conceptMarkdown(c)); },
  clink: () => { const c = itemById(UI.open);
    sheet(`<h3>Connect “${esc(c.title)}”</h3><label for="clTo">To concept</label><input type="text" id="clTo" list="clTos" placeholder="Pick or type a new concept name"><datalist id="clTos">${concepts().filter(x => x.id !== c.id).map(x => `<option value="${esc(x.title)}">`).join('')}</datalist>
      <label for="clRel">Relation</label><input type="text" id="clRel" list="clRels" placeholder="influences, contrasts with…"><datalist id="clRels">${REL_PRESETS.map(r => `<option value="${r}">`).join('')}</datalist>
      <label for="clNote">Explain the relation</label><textarea id="clNote" style="min-height:80px"></textarea><label for="clClaim">Kind of claim</label>${claimSelect('clClaim', 'interpretation')}
      <label for="clSrc">Source for this connection</label><input type="text" id="clSrc" placeholder="Author, Title, page"><div class="acts"><button class="btn" data-act="clsave">Connect</button></div>`); $('#sheet').edit = null; },
  cledit: el => { const c = itemById(UI.open), l = c.links[+el.dataset.i]; ACT.clink(); $('#sheet').edit = +el.dataset.i; const r = refInfo(l.to); $('#clTo').value = r.label; $('#clRel').value = l.rel || ''; $('#clNote').value = l.note || ''; $('#clClaim').value = l.claim || ''; $('#clSrc').value = l.src || ''; },
  clsave: () => { const c = itemById(UI.open), name = $('#clTo').value.trim(), rel = $('#clRel').value.trim(); if (!name || !rel) return toast('Choose a concept and name the relation');
    let to = concepts().find(x => x.title.toLowerCase() === name.toLowerCase()); if (to && to.id === c.id) return toast('A concept can’t connect to itself here');
    if (!to) { to = newItem('concept', { title: name, def: '', notes: '', questions: '', examples: '', gen: [] }); saveItem(to); toast(`Created concept “${name}”`); }
    const l = { to: 'item:' + to.id, rel, note: $('#clNote').value.trim(), claim: $('#clClaim').value, src: $('#clSrc').value.trim() };
    c.links = c.links || []; const ed = $('#sheet').edit; if (ed != null) c.links[ed] = l; else c.links.push(l); saveItem(c); closeSheet(); render(); },
  gnew: () => genSheet(itemById(UI.open), {}),
  gedit: el => { const c = itemById(UI.open); genSheet(c, Object.assign({}, c.gen.find(g => g.id === el.dataset.gid))); },
  greflink: () => { const g = $('#sheet').g, c = itemById(UI.open); const keep = { date: $('#gDate').value, branch: $('#gBr').value, uncertain: $('#gUnc').checked, title: $('#gT').value, text: $('#gX').value, quote: $('#gQ').value, src: $('#gS').value, claim: $('#gC').value, cont: $('#gK').value };
    pickRef('Link this entry to…', ref => genSheet(c, Object.assign(g, keep, { ref }))); },
  gsave: () => { const c = itemById(UI.open), g = $('#sheet').g; const date = $('#gDate').value.trim();
    Object.assign(g, { date, sort: yearSort(date), branch: $('#gBr').value.trim(), uncertain: $('#gUnc').checked, title: $('#gT').value.trim(), text: $('#gX').value.trim(), quote: $('#gQ').value.trim(), src: $('#gS').value.trim(), claim: $('#gC').value, cont: $('#gK').value });
    if (!g.title && !g.text) return toast('Write at least the text/person or what changed');
    c.gen = c.gen || []; if (g.id) c.gen[c.gen.findIndex(x => x.id === g.id)] = g; else { g.id = uid(); c.gen.push(g); } saveItem(c); closeSheet(); render(); },
  gdel: el => { if (!armed(el)) return; const c = itemById(UI.open), g = $('#sheet').g; c.gen = c.gen.filter(x => x.id !== g.id); saveItem(c); closeSheet(); render(); }
});
function conceptMarkdown(c) {
  let md = `# ${c.title}\n\n`;
  for (const [k, l] of [['def', 'Definition'], ['notes', 'Notes'], ['questions', 'Questions'], ['examples', 'Examples']]) if (c[k]) md += `## ${l}\n\n${c[k]}\n\n`;
  if ((c.links || []).length) md += `## Connections\n\n` + c.links.map(l => `- **${c.title}** ${l.rel} **${refInfo(l.to).label}**${l.claim ? ` — *${CLAIMS[l.claim]?.label}*` : ''}${l.note ? `\n  ${l.note}` : ''}${l.src ? `\n  Source: ${l.src}` : ''}`).join('\n') + '\n\n';
  const gen = (c.gen || []).slice().sort((a, b) => (a.sort ?? 1e9) - (b.sort ?? 1e9));
  if (gen.length) md += `## Genealogy\n\n` + gen.map(g => `${g.cont === 'break' ? '--- *discontinuity* ---\n\n' : ''}### ${g.date || 'Undated'}${g.uncertain ? ' (uncertain date)' : ''} — ${g.title || ''}\n\n*${g.branch || 'Main line'}*${g.claim ? ` · *${CLAIMS[g.claim]?.label}*` : ''}${g.cont === 'contested' ? ' · *contested link*' : ''}\n\n${g.text || ''}\n\n${g.quote ? '> ' + g.quote + '\n\n' : ''}${g.src ? 'Source: ' + g.src + '\n\n' : ''}`).join('');
  return md + `\n---\nAll definitions, connections and historical entries above are the author’s own research and interpretation, labelled by kind of claim.\n`;
}

/* ════════ atelier: studio canvas (sketch · diagram · schematic · jewelry) ════════ */
/* One vector canvas (SVG) for every kind of drawing. Saved as editable JSON, so
   drawings reopen exactly as made. Exports: SVG and PNG images, a CSV parts list
   for schematics, and a design sheet for jewelry. */
const SMODES = {
  sketch: { g: '繪', label: 'Sketch', hint: 'Freehand drawing and visual notes', paper: 'night', unit: 'px' },
  diagram: { g: '圖', label: 'Diagram', hint: 'Flowcharts, block diagrams, concept maps, sacred geometry', paper: 'blueprint', unit: 'px' },
  schematic: { g: '電', label: 'Schematic', hint: 'Electronics: symbols, wires, net labels, parts list', paper: 'blueprint', unit: 'px' },
  jewelry: { g: '飾', label: 'Jewelry', hint: 'Front / side / detail views in millimetres, stones, materials, costs', paper: 'blueprint', unit: 'mm' }
};
const PAPERS = { night: '#070b1c', blueprint: '#0a1838', paper: '#f7f1e3', clear: 'transparent' };
const INKS = ['#f5d77a', '#ffffff', '#9cc8ff', '#5b8cff', '#ff8a3d', '#ff5d8f', '#b892ff', '#5be3b0', '#e6e9f2', '#1b1b2b', '#c0392b', '#2b6cb0'];
/* electronics symbols: drawn around (0,0) on a 10-unit grid; pins are connection points */
const SYMS = {
  R: { n: 'Resistor', pre: 'R', d: 'M-30 0H-18L-15 -6L-9 6L-3 -6L3 6L9 -6L15 6L18 0H30', pins: [[-30, 0], [30, 0]], val: true },
  POT: { n: 'Potentiometer', pre: 'RV', d: 'M-30 0H-18L-15 -6L-9 6L-3 -6L3 6L9 -6L15 6L18 0H30M0 -30V-10M-4 -15L0 -9L4 -15', pins: [[-30, 0], [30, 0], [0, -30]], val: true },
  C: { n: 'Capacitor', pre: 'C', d: 'M-30 0H-4M-4 -12V12M4 -12V12M4 0H30', pins: [[-30, 0], [30, 0]], val: true },
  CP: { n: 'Electrolytic capacitor', pre: 'C', d: 'M-30 0H-4M-4 -12V12M6 -12Q2 0 6 12M3 0H30M-14 -12V-6M-17 -9H-11', pins: [[-30, 0], [30, 0]], val: true },
  L: { n: 'Inductor', pre: 'L', d: 'M-30 0H-20A5 5 0 0 1 -10 0A5 5 0 0 1 0 0A5 5 0 0 1 10 0A5 5 0 0 1 20 0H30', pins: [[-30, 0], [30, 0]], val: true },
  D: { n: 'Diode', pre: 'D', d: 'M-30 0H-8M-8 -9V9L8 0Z M8 -9V9M8 0H30', pins: [[-30, 0], [30, 0]] },
  ZD: { n: 'Zener diode', pre: 'D', d: 'M-30 0H-8M-8 -9V9L8 0Z M4 -11L8 -9V9L12 11M8 0H30', pins: [[-30, 0], [30, 0]], val: true },
  LED: { n: 'LED', pre: 'D', d: 'M-30 0H-8M-8 -9V9L8 0Z M8 -9V9M8 0H30M0 -12L8 -22M4 -22H8V-18M8 -10L16 -20M12 -20H16V-16', pins: [[-30, 0], [30, 0]] },
  BAT: { n: 'Battery', pre: 'BT', d: 'M-30 0H-4M-4 -14V14M4 -7V7M4 0H30M-14 -14V-8M-17 -11H-11', pins: [[-30, 0], [30, 0]], val: true },
  GND: { n: 'Ground', pre: '#GND', d: 'M0 -20V0M-12 0H12M-8 5H8M-4 10H4', pins: [[0, -20]], power: 'GND' },
  VCC: { n: 'Supply (VCC)', pre: '#PWR', d: 'M0 20V4M-10 4H10', pins: [[0, 20]], power: 'VCC' },
  SW: { n: 'Switch', pre: 'SW', d: 'M-30 0H-12M12 0H30M-12 0L10 -11M-12 0m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M12 0m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', pins: [[-30, 0], [30, 0]] },
  PB: { n: 'Push button', pre: 'SW', d: 'M-30 0H-12M12 0H30M-12 -8H12M0 -8V-18M-6 -18H6', pins: [[-30, 0], [30, 0]] },
  NPN: { n: 'NPN transistor', pre: 'Q', d: 'M-30 0H-6M-6 -12V12M-6 -5L10 -16V-30M-6 5L10 16V30M3 9L10 16L1 16M0 0m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0', pins: [[-30, 0], [10, -30], [10, 30]], val: true },
  PNP: { n: 'PNP transistor', pre: 'Q', d: 'M-30 0H-6M-6 -12V12M-6 -5L10 -16V-30M-6 5L10 16V30M2 7L-5 5L-1 12M0 0m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0', pins: [[-30, 0], [10, -30], [10, 30]], val: true },
  OPAMP: { n: 'Op-amp', pre: 'U', d: 'M-20 -24V24L22 0ZM-30 -10H-20M-30 10H-20M22 0H30M-15 -10H-9M-15 10H-9M-12 7V13', pins: [[-30, -10], [-30, 10], [30, 0]], val: true },
  IC8: { n: 'IC (8 pins)', pre: 'U', d: 'M-20 -40H20V40H-20ZM-30 -30H-20M-30 -10H-20M-30 10H-20M-30 30H-20M20 -30H30M20 -10H30M20 10H30M20 30H30M-5 -40A5 5 0 0 0 5 -40', pins: [[-30, -30], [-30, -10], [-30, 10], [-30, 30], [30, 30], [30, 10], [30, -10], [30, -30]], val: true },
  LAMP: { n: 'Lamp', pre: 'LP', d: 'M-30 0H-14M14 0H30M0 0m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M-10 -10L10 10M-10 10L10 -10', pins: [[-30, 0], [30, 0]] },
  MOT: { n: 'Motor', pre: 'M', d: 'M-30 0H-14M14 0H30M0 0m-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M-7 7V-7L0 2L7 -7V7', pins: [[-30, 0], [30, 0]] },
  SPK: { n: 'Speaker', pre: 'LS', d: 'M-30 -6H-12M-30 6H-12M-12 -10H-4V10H-12ZM-4 -10L8 -20V20L-4 10', pins: [[-30, -6], [-30, 6]] },
  FUSE: { n: 'Fuse', pre: 'F', d: 'M-30 0H30M-14 -6H14V6H-14Z', pins: [[-30, 0], [30, 0]], val: true },
  XTAL: { n: 'Crystal', pre: 'Y', d: 'M-30 0H-10M-10 -10V10M10 -10V10M10 0H30M-5 -13H5V13H-5Z', pins: [[-30, 0], [30, 0]], val: true },
  J2: { n: 'Connector (2 pins)', pre: 'J', d: 'M-10 -20H10V20H-10ZM-20 -10H-10M-20 10H-10M-6 -10h0M-6 10h0', pins: [[-20, -10], [-20, 10]] },
  ANT: { n: 'Antenna', pre: 'AE', d: 'M0 20V-16M-12 -28L0 -16L12 -28M0 -16V-28', pins: [[0, 20]] }
};
const S = { it: null, tool: 'pen', ink: '#f5d77a', sw: 3, fill: '', sym: 'R', sel: null, undo: [], redo: [], view: null, draft: null, wire: null, ptrs: new Map(), penOnly: false, snap: true };
const studioItems = () => items('canvas');
function viewStudio() {
  const it = UI.open && itemById(UI.open);
  if (it && it.kind === 'canvas') return mountStudio(it);
  UI.open = null; S.it = null;
  const list = studioItems(), m = UI.stM || '*';
  V(`<div class="vh"><h2>Studio</h2><span class="sub">draw · diagram · invent · design</span><span class="spacer"></span><button class="btn sm" data-act="stnew">+ New</button></div>
    <p class="lead">Sketch ideas, map processes, draw <b>electronics schematics</b> with real symbols and wires, and plan <b>jewelry</b> in millimetres. Everything stays editable. Checks are simple warnings — never proof that a design is safe or correct.</p>
    <div class="chips"><button class="chip ${m === '*' ? 'on' : ''}" data-act="stmf" data-v="*">All<span class="n">${list.length}</span></button>${Object.entries(SMODES).map(([k, v]) => `<button class="chip ${m === k ? 'on' : ''}" data-act="stmf" data-v="${k}"><span class="g">${v.g}</span>${v.label}<span class="n">${list.filter(i => i.mode === k).length}</span></button>`).join('')}</div>
    ${list.filter(i => m === '*' || i.mode === m).length ? `<div class="cgal">${list.filter(i => m === '*' || i.mode === m).map(i => `<button class="cg" data-act="stopen" data-id="${i.id}"><span class="thumb" style="background:${PAPERS[i.paper] === 'transparent' ? '#223' : PAPERS[i.paper]}">${thumbSVG(i)}</span><span class="cgt"><span class="meta">${SMODES[i.mode]?.g} ${SMODES[i.mode]?.label}</span><b>${esc(i.title || 'Untitled')}</b></span></button>`).join('')}</div>`
      : `<div class="empty"><b>繪</b>Nothing drawn yet.</div>`}`);
}
const thumbSVG = it => `<svg viewBox="0 0 ${it.w} ${it.h}" preserveAspectRatio="xMidYMid meet">${renderObjs(it, true)}</svg>`;
function newCanvas(mode, title) {
  const M = SMODES[mode]; const L = uid();
  const it = newItem('canvas', { title, mode, w: mode === 'jewelry' ? 1600 : 1600, h: 1000, paper: M.paper, grid: mode !== 'sketch', unit: M.unit, scale: mode === 'jewelry' ? 10 : 1, layers: [{ id: L, name: mode === 'jewelry' ? 'Design' : 'Layer 1', vis: true, lock: false }], cur: L, objs: [], spec: {}, parts: [] });
  if (mode === 'jewelry') { const G = uid(); it.layers.unshift({ id: G, name: 'Guides', vis: true, lock: true });
    [['FRONT VIEW', 40, 60], ['SIDE VIEW', 560, 60], ['DETAIL', 1080, 60]].forEach(([t, x, y]) => { it.objs.push({ id: uid(), L: G, t: 'rect', x, y, w: 480, h: 480, c: '#5b8cff', sw: 1.5, dash: 1 }); it.objs.push({ id: uid(), L: G, t: 'text', x: x + 10, y: y - 14, text: t, c: '#9cc8ff', fs: 20 }); });
    it.objs.push({ id: uid(), L: G, t: 'text', x: 40, y: 600, text: 'Grid: 1 square = 1 mm · use the Measure tool for dimensions', c: '#9cc8ff', fs: 18 }); }
  return it;
}
/* ── rendering ── */
const symPinsWorld = o => (SYMS[o.s]?.pins || []).map(([x, y]) => { const r = (o.rot || 0) * Math.PI / 180, c = Math.round(Math.cos(r)), s = Math.round(Math.sin(r)); return [o.x + x * c - y * s, o.y + x * s + y * c]; });
function pathD(pts) { if (!pts.length) return ''; if (pts.length < 3) return 'M' + pts.map(p => p.join(' ')).join('L');
  let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += `Q${pts[i][0]} ${pts[i][1]} ${mx.toFixed(1)} ${my.toFixed(1)}`; } const l = pts[pts.length - 1]; return d + `L${l[0]} ${l[1]}`; }
const polyPts = o => Array.from({ length: o.star ? o.n * 2 : o.n }, (_, i) => { const a = (o.rot || -90) * Math.PI / 180 + i * Math.PI * 2 / (o.star ? o.n * 2 : o.n), r = o.star && i % 2 ? o.r * .45 : o.r; return [o.cx + r * Math.cos(a), o.cy + r * Math.sin(a)]; });
function objSVG(o, it, thumb) {
  const st = `stroke="${o.c || '#fff'}" stroke-width="${o.sw || 2}" fill="${o.f || 'none'}" stroke-linecap="round" stroke-linejoin="round"${o.dash ? ' stroke-dasharray="8 6"' : ''}`;
  let inner = '', hit = '';
  switch (o.t) {
    case 'path': inner = `<path d="${pathD(o.pts)}" ${st}/>`; hit = `<path d="${pathD(o.pts)}" class="hit"/>`; break;
    case 'line': case 'dim': { const mk = o.t === 'dim' ? ' marker-start="url(#dimA)" marker-end="url(#dimA)"' : (o.arrow ? ` marker-end="url(#arA)"${o.arrow === 2 ? ' marker-start="url(#arA)"' : ''}` : '');
      inner = `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" ${st}${mk} style="color:${o.c}"/>`; hit = `<line x1="${o.x1}" y1="${o.y1}" x2="${o.x2}" y2="${o.y2}" class="hit"/>`;
      if (o.t === 'dim') { const L = Math.hypot(o.x2 - o.x1, o.y2 - o.y1) / (it.scale || 1); const a = Math.atan2(o.y2 - o.y1, o.x2 - o.x1) * 180 / Math.PI, fl = a > 90 || a < -90 ? 180 : 0;
        inner += `<text x="${(o.x1 + o.x2) / 2}" y="${(o.y1 + o.y2) / 2 - 8}" fill="${o.c}" font-size="${o.fs || 18}" text-anchor="middle" transform="rotate(${a + fl} ${(o.x1 + o.x2) / 2} ${(o.y1 + o.y2) / 2})" font-family="Cormorant Garamond, Georgia, serif">${L.toFixed(it.unit === 'mm' ? 1 : 0)} ${it.unit === 'mm' ? 'mm' : 'px'}</text>`; } break; }
    case 'rect': inner = `<rect x="${Math.min(o.x, o.x + o.w)}" y="${Math.min(o.y, o.y + o.h)}" width="${Math.abs(o.w)}" height="${Math.abs(o.h)}" rx="${o.rx || 0}" ${st}/>`; hit = inner.replace(/ (stroke|fill|stroke-width|stroke-linecap|stroke-linejoin|stroke-dasharray)="[^"]*"/g, '').replace('<rect', '<rect class="hit"'); break;
    case 'ell': inner = `<ellipse cx="${o.cx}" cy="${o.cy}" rx="${Math.abs(o.rx)}" ry="${Math.abs(o.ry)}" ${st}/>`; hit = `<ellipse cx="${o.cx}" cy="${o.cy}" rx="${Math.abs(o.rx)}" ry="${Math.abs(o.ry)}" class="hit"/>`; break;
    case 'poly': { const p = polyPts(o).map(q => q.map(v => v.toFixed(1)).join(',')).join(' '); inner = `<polygon points="${p}" ${st}/>`; hit = `<polygon points="${p}" class="hit"/>`; break; }
    case 'text': inner = `<text x="${o.x}" y="${o.y}" fill="${o.c}" font-size="${o.fs || 22}" font-family="Cormorant Garamond, Georgia, serif">${esc(o.text)}</text>`; hit = `<rect class="hit" x="${o.x}" y="${o.y - (o.fs || 22)}" width="${Math.max(20, String(o.text).length * (o.fs || 22) * .5)}" height="${(o.fs || 22) * 1.2}"/>`; break;
    case 'net': inner = `<path d="M${o.x} ${o.y}h6l6 -10h${Math.max(30, o.text.length * 10)}v20h-${Math.max(30, o.text.length * 10)}l-6 -10" ${st}/><text x="${o.x + 16}" y="${o.y + 6}" fill="${o.c}" font-size="16" font-family="Cinzel, serif">${esc(o.text)}</text>`; hit = `<rect class="hit" x="${o.x}" y="${o.y - 12}" width="${Math.max(40, o.text.length * 10 + 20)}" height="24"/>`; break;
    case 'wire': { const d = 'M' + o.pts.map(p => p.join(' ')).join('L'); inner = `<path d="${d}" stroke="${o.c || '#9cc8ff'}" stroke-width="${o.sw || 2.5}" fill="none" stroke-linejoin="round"/>`; hit = `<path d="${d}" class="hit"/>`; break; }
    case 'sym': { const S2 = SYMS[o.s]; if (!S2) break; inner = `<g transform="translate(${o.x} ${o.y}) rotate(${o.rot || 0})"><path d="${S2.d}" stroke="${o.c || '#f5d77a'}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      if (!thumb) inner += `<text x="${o.x}" y="${o.y - ((o.rot || 0) % 180 ? 40 : 26)}" fill="${o.c || '#f5d77a'}" font-size="14" text-anchor="middle" font-family="Cinzel, serif">${esc(S2.power ? (o.val || S2.power) : [o.ref, o.val].filter(Boolean).join(' '))}</text>`;
      hit = `<rect class="hit" x="${o.x - 32}" y="${o.y - 32}" width="64" height="64"/>`; break; }
    case 'img': inner = `<image href="" data-asset-svg="${esc(o.path)}" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" opacity="${o.op ?? .6}" preserveAspectRatio="xMidYMid meet"/>`; hit = `<rect class="hit" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}" style="fill:transparent;pointer-events:all"/>`; break;
  }
  return thumb ? inner : `<g data-oid="${o.id}" class="${S.sel === o.id ? 'sel' : ''}">${inner}${hit}</g>`;
}
function renderObjs(it, thumb) { const vis = new Set(it.layers.filter(l => l.vis).map(l => l.id)); const order = new Map(it.layers.map((l, i) => [l.id, i]));
  return it.objs.filter(o => vis.has(o.L)).sort((a, b) => order.get(a.L) - order.get(b.L)).map(o => objSVG(o, it, thumb)).join(''); }
function gridSVG(it) { if (!it.grid) return ''; const g = it.unit === 'mm' ? it.scale : 20, big = g * (it.unit === 'mm' ? 10 : 5), col = it.paper === 'paper' ? '#2b6cb0' : '#5b8cff';
  return `<defs><pattern id="gS" width="${g}" height="${g}" patternUnits="userSpaceOnUse"><path d="M${g} 0H0V${g}" fill="none" stroke="${col}" stroke-opacity=".16" stroke-width="1"/></pattern><pattern id="gB" width="${big}" height="${big}" patternUnits="userSpaceOnUse"><rect width="${big}" height="${big}" fill="url(#gS)"/><path d="M${big} 0H0V${big}" fill="none" stroke="${col}" stroke-opacity=".35" stroke-width="1.2"/></pattern></defs><rect width="${it.w}" height="${it.h}" fill="url(#gB)" pointer-events="none"/>`; }
const svgDefs = `<defs><marker id="arA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker><marker id="dimA" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10M5 0V10" fill="none" stroke="context-stroke" stroke-width="1.5"/></marker></defs>`;
function paint() {
  const it = S.it, svg = $('#stSvg'); if (!it || !svg) return;
  svg.innerHTML = svgDefs + `<rect width="${it.w}" height="${it.h}" fill="${PAPERS[it.paper]}" class="paperbg"/>` + gridSVG(it) + `<g id="stObjs">${renderObjs(it)}</g><g id="stDraft"></g>` + (it.mode === 'schematic' ? pinDots(it) : '');
  $$('[data-asset-svg]', svg).forEach(async im => { const u = await assetURL(im.dataset.assetSvg); if (u) im.setAttribute('href', u); });
  setViewBox(); updateStudioBar();
}
const pinDots = it => `<g class="pins">${it.objs.filter(o => o.t === 'sym').flatMap(symPinsWorld).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`;
function setViewBox() { const svg = $('#stSvg'); if (!svg) return; const r = svg.getBoundingClientRect(); const v = S.view; svg.setAttribute('viewBox', `${v.x} ${v.y} ${r.width / v.s} ${r.height / v.s}`); }
function fitView() { const svg = $('#stSvg'); if (!svg) return; const r = svg.getBoundingClientRect(); const s = Math.min(r.width / S.it.w, r.height / S.it.h) * .96 || 1; S.view = { s, x: -(r.width / s - S.it.w) / 2, y: -(r.height / s - S.it.h) / 2 }; setViewBox(); }
function toWorld(e) { const svg = $('#stSvg'), p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }
const snapP = ([x, y], force) => { const it = S.it; if (!(force || S.snap) || !it.grid) return [Math.round(x * 10) / 10, Math.round(y * 10) / 10]; const g = it.mode === 'schematic' ? 10 : it.unit === 'mm' ? it.scale / 2 : 10; return [Math.round(x / g) * g, Math.round(y / g) * g]; };

/* ── screen ── */
function mountStudio(it) {
  if (S.it?.id !== it.id) { S.it = it; S.undo = []; S.redo = []; S.sel = null; S.view = null; S.wire = null; S.tool = it.mode === 'schematic' ? 'sym' : it.mode === 'diagram' ? 'rect' : 'pen'; S.snap = it.mode !== 'sketch'; S.ink = it.paper === 'paper' ? '#1b1b2b' : it.mode === 'schematic' ? '#f5d77a' : '#f5d77a'; }
  const M = SMODES[it.mode];
  const tools = [['select', '☝', 'Select / move'], ['pan', '✋', 'Pan'], ['pen', '✎', 'Pen'], ['eraser', '⌫', 'Eraser'], ['line', '╱', 'Line'], ['arrow', '➝', 'Arrow'], ['rect', '▭', 'Box'], ['ell', '◯', 'Circle / ellipse'], ['poly', '⬡', 'Polygon / star'], ['text', 'T', 'Text'], ['dim', '↔', 'Measure'], ['img', '▣', 'Reference image']];
  if (it.mode === 'schematic') tools.push(['sym', '⏚', 'Symbol'], ['wire', '┘', 'Wire'], ['net', '⌂', 'Net label']);
  V(`<div class="vh stv"><button class="ib" data-act="stback" aria-label="All drawings">${svgIcon('back')}</button><div style="min-width:0;flex:1"><div class="meta">${M.g} ${M.label}</div><h2 class="ttl" style="font-size:20px">${esc(it.title || 'Untitled')}</h2></div>
      <button class="btn ghost sm" data-act="stlayers">Layers</button>${it.mode === 'schematic' ? '<button class="btn ghost sm" data-act="stcheck">Check</button>' : ''}${it.mode === 'jewelry' ? '<button class="btn ghost sm" data-act="stspec">Spec & parts</button>' : ''}<button class="btn ghost sm" data-act="stmore">More</button></div>
    <div class="sttools" role="toolbar" aria-label="Drawing tools">${tools.map(([k, g, l]) => `<button class="tl ${S.tool === k ? 'on' : ''}" data-act="sttool" data-v="${k}" title="${l}" aria-label="${l}" aria-pressed="${S.tool === k}"><b>${g}</b><span>${l.split(' ')[0]}</span></button>`).join('')}
      <span class="tsep"></span><button class="tl" data-act="stundo" aria-label="Undo"><b>↶</b><span>Undo</span></button><button class="tl" data-act="stredo" aria-label="Redo"><b>↷</b><span>Redo</span></button><button class="tl" data-act="stzoom" data-v="1.25" aria-label="Zoom in"><b>＋</b><span>Zoom</span></button><button class="tl" data-act="stzoom" data-v="0.8" aria-label="Zoom out"><b>－</b><span>Zoom</span></button><button class="tl" data-act="stfit" aria-label="Fit to screen"><b>⤢</b><span>Fit</span></button></div>
    <div class="stopts" id="stOpts"></div>
    <div class="stwrap"><svg id="stSvg" class="t-${S.tool}" role="img" aria-label="${esc(it.title || 'Drawing')}" tabindex="0"></svg><div class="stsel" id="stSel" hidden></div></div>
    <div class="hint" id="stHint"></div>`);
  const svg = $('#stSvg');
  svg.addEventListener('pointerdown', stDown); svg.addEventListener('pointermove', stMove); svg.addEventListener('pointerup', stUp); svg.addEventListener('pointercancel', stUp);
  svg.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e); }, { passive: false });
  svg.addEventListener('keydown', stKey); svg.addEventListener('dblclick', () => { if (S.wire) endWire(); });
  requestAnimationFrame(() => { if (!S.view) fitView(); paint(); stOpts(); });
}
function updateStudioBar() {
  const sel = S.sel && S.it.objs.find(o => o.id === S.sel); const box = $('#stSel'); if (!box) return;
  box.hidden = !sel;
  if (sel) box.innerHTML = `<span class="meta">${{ path: 'Stroke', line: 'Line', dim: 'Measure', rect: 'Box', ell: 'Ellipse', poly: 'Polygon', text: 'Text', net: 'Net label', wire: 'Wire', sym: SYMS[sel.s]?.n || 'Symbol', img: 'Image' }[sel.t]}</span>
    ${sel.t === 'sym' ? `<button class="btn ghost sm" data-act="stsymedit">Ref & value</button><button class="btn ghost sm" data-act="strot">Rotate 90°</button>` : ''}${sel.t === 'text' || sel.t === 'net' ? '<button class="btn ghost sm" data-act="sttxtedit">Edit text</button>' : ''}
    ${['rect', 'ell', 'poly', 'path', 'text', 'img'].includes(sel.t) ? '<button class="btn ghost sm" data-act="stscale" data-v="1.1">Bigger</button><button class="btn ghost sm" data-act="stscale" data-v="0.9">Smaller</button>' : ''}
    <button class="btn ghost sm" data-act="stcolor">Use current ink</button><button class="btn ghost sm" data-act="stdup">Duplicate</button><button class="btn danger sm" data-act="stdel">Delete</button>`;
  const h = { pen: S.penOnly ? 'Pen only: draw with a stylus, use fingers to move and pinch.' : 'Draw freely. Two fingers pan and pinch to zoom.', eraser: 'Drag across strokes or shapes to erase them.', select: 'Tap a shape to select it, drag to move. Arrow keys nudge.', dim: `Drag to measure. Lengths show in ${S.it.unit === 'mm' ? 'millimetres (1 grid square = 1 mm)' : 'pixels'}.`,
    wire: 'Tap to place corners. Wires snap to the grid and to pins (small dots). Double-tap or press “End wire” to finish.', sym: 'Choose a symbol above, then tap the canvas to place it.', net: 'Tap where a net label (e.g. VCC, SDA) should attach. Same label = same connection.', text: 'Tap where the text should go.', img: 'Add a reference photo, shown faded behind your drawing.', poly: 'Drag from the centre. Set sides and star in the options above.' }[S.tool];
  $('#stHint').textContent = h || 'Drag to draw.';
}
function stOpts() {
  const el = $('#stOpts'); if (!el) return; const it = S.it;
  el.innerHTML = `<div class="inks">${INKS.map(c => `<button class="ink ${S.ink === c ? 'on' : ''}" style="--ink:${c}" data-act="stink" data-v="${c}" aria-label="Ink ${c}"></button>`).join('')}<input type="color" id="stInk" value="${/^#[0-9a-f]{6}$/i.test(S.ink) ? S.ink : '#f5d77a'}" aria-label="Custom colour"></div>
    <label class="chk">Width <input type="range" id="stW" min="1" max="24" value="${S.sw}"></label>
    ${['rect', 'ell', 'poly'].includes(S.tool) ? `<label class="chk"><input type="checkbox" id="stFill" ${S.fill ? 'checked' : ''}> Fill</label>` : ''}
    ${S.tool === 'poly' ? `<label class="chk">Sides <input type="number" id="stN" min="3" max="24" value="${S.n || 6}" style="width:60px"></label><label class="chk"><input type="checkbox" id="stStar" ${S.star ? 'checked' : ''}> Star</label>` : ''}
    ${S.tool === 'sym' ? `<select class="sel" id="stSym" style="width:auto">${Object.entries(SYMS).map(([k, v]) => `<option value="${k}" ${S.sym === k ? 'selected' : ''}>${v.n}</option>`).join('')}</select>` : ''}
    ${S.tool === 'wire' && S.wire ? '<button class="btn sm" data-act="stendwire">End wire</button>' : ''}
    <label class="chk"><input type="checkbox" id="stSnap" ${S.snap ? 'checked' : ''}> Snap to grid</label>
    <label class="chk"><input type="checkbox" id="stPen" ${S.penOnly ? 'checked' : ''}> Stylus only</label>
    <span class="hint" id="stSave">${it._dirty ? 'Saving…' : 'Saved'}</span>`;
  const on = (id, f) => $('#' + id)?.addEventListener('input', f);
  on('stInk', e => { S.ink = e.target.value; }); on('stW', e => S.sw = +e.target.value); on('stFill', e => S.fill = e.target.checked ? 1 : '');
  on('stN', e => S.n = Math.max(3, Math.min(24, +e.target.value || 6))); on('stStar', e => S.star = e.target.checked);
  on('stSym', e => S.sym = e.target.value); on('stSnap', e => S.snap = e.target.checked); on('stPen', e => { S.penOnly = e.target.checked; updateStudioBar(); });
}
/* ── editing ── */
function snapshot() { S.undo.push(JSON.stringify({ objs: S.it.objs, layers: S.it.layers })); if (S.undo.length > 80) S.undo.shift(); S.redo = []; }
function commit() { saveItem(S.it); const s = $('#stSave'); if (s) s.textContent = 'Saving…'; paint(); }
const curLayer = () => { const it = S.it; let L = it.layers.find(l => l.id === it.cur); if (!L || L.lock || !L.vis) L = it.layers.find(l => !l.lock && l.vis); return L; };
function addObj(o) { const L = curLayer(); if (!L) { toast('All layers are locked or hidden. Open Layers to unlock one.'); return null; } snapshot(); o.id = uid(); o.L = L.id; S.it.objs.push(o); return o; }
function zoomAt(k, e) { const v = S.view, before = e ? toWorld(e) : [v.x + S.it.w / 2, v.y + S.it.h / 2]; v.s = Math.max(.05, Math.min(20, v.s * k)); setViewBox(); if (e) { const after = toWorld(e); v.x += before[0] - after[0]; v.y += before[1] - after[1]; setViewBox(); } }
function pinNear(p, r = 8) { for (const o of S.it.objs) if (o.t === 'sym') for (const q of symPinsWorld(o)) if (Math.hypot(q[0] - p[0], q[1] - p[1]) <= r) return q; return null; }
function stDown(e) {
  const svg = $('#stSvg'); svg.setPointerCapture?.(e.pointerId); S.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (S.ptrs.size === 2) { S.draft = null; $('#stDraft').innerHTML = ''; const [a, b] = [...S.ptrs.values()]; S.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; }
  const touchPan = S.penOnly && e.pointerType === 'touch';
  const p = toWorld(e), tool = touchPan ? 'pan' : S.tool, it = S.it;
  if (tool === 'pan') { S.draft = { pan: [e.clientX, e.clientY, S.view.x, S.view.y] }; return; }
  if (tool === 'select') { const g = e.target.closest('[data-oid]'); const o = g && it.objs.find(x => x.id === g.dataset.oid);
    if (o && it.layers.find(l => l.id === o.L)?.lock) { toast('That is on a locked layer'); return; }
    S.sel = o ? o.id : null; if (o) { snapshot(); S.draft = { move: o, from: p, orig: JSON.stringify(o) }; } paint(); return; }
  if (tool === 'eraser') { S.draft = { erase: true, any: false }; eraseAt(e); return; }
  if (tool === 'text' || tool === 'net') { const q = snapP(p); askText(tool === 'net' ? 'Net label' : 'Text', '', t => { if (addObj(tool === 'net' ? { t: 'net', x: q[0], y: q[1], text: t, c: S.ink, sw: 1.6 } : { t: 'text', x: q[0], y: q[1], text: t, c: S.ink, fs: Math.max(14, S.sw * 6) })) commit(); }, tool === 'net' ? 'VCC, GND, SDA…' : ''); return; }
  if (tool === 'sym') { const q = snapP(p, true); const S2 = SYMS[S.sym]; const n = 1 + Math.max(0, ...it.objs.filter(o => o.t === 'sym' && SYMS[o.s]?.pre === S2.pre).map(o => +(String(o.ref || '').match(/\d+$/) || [0])[0]));
    const o = addObj({ t: 'sym', s: S.sym, x: q[0], y: q[1], rot: 0, ref: S2.power ? '' : S2.pre + n, val: S2.power || '', c: S.ink }); if (o) { S.sel = o.id; commit(); } return; }
  if (tool === 'wire') { let q = pinNear(p) || snapP(p, true);
    if (!S.wire) { S.wire = { t: 'wire', pts: [q], c: '#9cc8ff', sw: 2.5 }; stOpts(); }
    else { const last = S.wire.pts[S.wire.pts.length - 1]; if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 2) { endWire(); return; }
      if (last[0] !== q[0] && last[1] !== q[1]) S.wire.pts.push([q[0], last[1]]); S.wire.pts.push(q); if (pinNear(q) && S.wire.pts.length > 1) { endWire(); return; } }
    drawWireDraft(p); return; }
  if (tool === 'img') { pickImage(p); return; }
  const q = (['line', 'arrow', 'dim', 'rect', 'ell', 'poly'].includes(tool)) ? snapP(p) : p;
  S.draft = { tool, a: q, pts: [p], pressure: e.pressure };
}
function stMove(e) {
  if (S.ptrs.has(e.pointerId)) S.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (S.pinch && S.ptrs.size === 2) { const [a, b] = [...S.ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    zoomAt(d / S.pinch.d, { clientX: cx, clientY: cy }); const k = 1 / S.view.s; S.view.x -= (cx - S.pinch.cx) * k; S.view.y -= (cy - S.pinch.cy) * k; setViewBox(); S.pinch = { d, cx, cy }; return; }
  if (S.wire && S.tool === 'wire') { drawWireDraft(toWorld(e)); return; }
  const D = S.draft; if (!D) return;
  if (D.pan) { const k = 1 / S.view.s; S.view.x = D.pan[2] - (e.clientX - D.pan[0]) * k; S.view.y = D.pan[3] - (e.clientY - D.pan[1]) * k; setViewBox(); return; }
  if (D.erase) { eraseAt(e); return; }
  const p = toWorld(e);
  if (D.move) { const o = D.move, O = JSON.parse(D.orig), dx = snapP(p)[0] - snapP(D.from)[0], dy = snapP(p)[1] - snapP(D.from)[1];
    if ('x' in O && O.t !== 'line' && O.t !== 'dim') { o.x = O.x + dx; o.y = O.y + dy; } if ('cx' in O) { o.cx = O.cx + dx; o.cy = O.cy + dy; }
    if ('x1' in O) { o.x1 = O.x1 + dx; o.y1 = O.y1 + dy; o.x2 = O.x2 + dx; o.y2 = O.y2 + dy; } if (O.pts) o.pts = O.pts.map(([x, y]) => [x + dx, y + dy]);
    D.moved = true; $('#stObjs').innerHTML = renderObjs(S.it); return; }
  if (D.tool === 'pen') { const l = D.pts[D.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) * S.view.s > 2) D.pts.push([+p[0].toFixed(1), +p[1].toFixed(1)]); }
  D.b = ['line', 'arrow', 'dim', 'rect', 'ell', 'poly'].includes(D.tool) ? snapP(p) : p;
  const o = draftObj(D); $('#stDraft').innerHTML = o ? objSVG(Object.assign({ id: 'draft' }, o), S.it, true) : '';
}
function draftObj(D) { const a = D.a, b = D.b || a, base = { c: S.ink, sw: S.sw, f: S.fill ? S.ink + '33' : '' };
  switch (D.tool) { case 'pen': return D.pts.length > 1 ? Object.assign(base, { t: 'path', pts: D.pts, f: '' }) : null;
    case 'line': case 'arrow': return Object.assign(base, { t: 'line', x1: a[0], y1: a[1], x2: b[0], y2: b[1], arrow: D.tool === 'arrow' ? 1 : 0, f: '' });
    case 'dim': return Object.assign(base, { t: 'dim', x1: a[0], y1: a[1], x2: b[0], y2: b[1], sw: 1.5, f: '' });
    case 'rect': return Object.assign(base, { t: 'rect', x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] });
    case 'ell': return Object.assign(base, { t: 'ell', cx: (a[0] + b[0]) / 2, cy: (a[1] + b[1]) / 2, rx: Math.abs(b[0] - a[0]) / 2, ry: Math.abs(b[1] - a[1]) / 2 });
    case 'poly': return Object.assign(base, { t: 'poly', cx: a[0], cy: a[1], r: Math.hypot(b[0] - a[0], b[1] - a[1]), n: S.n || 6, star: !!S.star, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI }); } }
function stUp(e) {
  S.ptrs.delete(e.pointerId); if (S.ptrs.size < 2) S.pinch = null;
  const D = S.draft; S.draft = null; if (!D) return;
  if (D.erase) { if (D.any) commit(); return; }
  if (D.move) { if (D.moved) commit(); else S.undo.pop(); return; }
  if (D.pan) return;
  $('#stDraft').innerHTML = ''; const o = draftObj(D); if (!o) return;
  if ((o.t === 'line' || o.t === 'dim') && Math.hypot(o.x2 - o.x1, o.y2 - o.y1) < 3) return;
  if ((o.t === 'rect' && (Math.abs(o.w) < 3 || Math.abs(o.h) < 3)) || (o.t === 'ell' && o.rx < 2) || (o.t === 'poly' && o.r < 4)) return;
  if (o.t === 'path') o.pts = simplify(o.pts, 1 / S.view.s);
  if (addObj(o)) commit();
}
function simplify(pts, tol) { if (pts.length < 3) return pts; const out = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const l = out[out.length - 1]; if (Math.hypot(pts[i][0] - l[0], pts[i][1] - l[1]) > tol * 1.5) out.push(pts[i]); } out.push(pts[pts.length - 1]); return out; }
function eraseAt(e) { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-oid]'); if (!el) return; const o = S.it.objs.find(x => x.id === el.dataset.oid); if (!o || S.it.layers.find(l => l.id === o.L)?.lock) return; if (!S.draft.any) { snapshot(); S.draft.any = true; } S.it.objs = S.it.objs.filter(x => x !== o); el.remove(); }
function drawWireDraft(p) { const w = S.wire; if (!w) return; const last = w.pts[w.pts.length - 1], q = pinNear(p) || snapP(p, true); const pts = [...w.pts]; if (last[0] !== q[0] && last[1] !== q[1]) pts.push([q[0], last[1]]); pts.push(q);
  $('#stDraft').innerHTML = `<path d="M${pts.map(x => x.join(' ')).join('L')}" stroke="#9cc8ff" stroke-width="2.5" fill="none" stroke-dasharray="6 4"/>${pinNear(p) ? `<circle cx="${q[0]}" cy="${q[1]}" r="7" fill="none" stroke="#5be3b0" stroke-width="2"/>` : ''}`; }
function endWire() { const w = S.wire; S.wire = null; $('#stDraft').innerHTML = ''; if (w && w.pts.length > 1 && addObj(w)) commit(); stOpts(); }
async function pickImage(p) { const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' }); inp.onchange = async () => { const f = inp.files[0]; if (!f) return;
  try { setBusy('Adding image…'); const a = await putAsset(f, 'reference'); const bmp = await createImageBitmap(f).catch(() => null); const w = 400, h = bmp ? w * bmp.height / bmp.width : 300; if (addObj({ t: 'img', x: p[0], y: p[1], w, h, path: a.path, op: .65 })) commit(); } catch (e) { toast(e.message, 5000); } finally { setBusy(null); } }; inp.click(); }
function stKey(e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? ACT.stredo() : ACT.stundo(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); ACT.stredo(); return; }
  if (e.key === 'Escape') { if (S.wire) endWire(); S.sel = null; paint(); return; }
  const o = S.sel && S.it.objs.find(x => x.id === S.sel); if (!o) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); ACT.stdel(); return; }
  const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k) return; e.preventDefault(); snapshot(); moveObj(o, k[0] * (e.shiftKey ? 10 : 1), k[1] * (e.shiftKey ? 10 : 1)); commit();
}
function moveObj(o, dx, dy) { if ('x' in o && o.t !== 'line' && o.t !== 'dim') { o.x += dx; o.y += dy; } if ('cx' in o) { o.cx += dx; o.cy += dy; } if ('x1' in o) { o.x1 += dx; o.x2 += dx; o.y1 += dy; o.y2 += dy; } if (o.pts) o.pts = o.pts.map(([x, y]) => [x + dx, y + dy]); }
function scaleObj(o, k) { const c = objCenter(o);
  if (o.t === 'rect' || o.t === 'img') { o.w *= k; o.h *= k; o.x = c[0] - o.w / 2; o.y = c[1] - o.h / 2; } if (o.t === 'ell') { o.rx *= k; o.ry *= k; } if (o.t === 'poly') o.r *= k; if (o.t === 'text') o.fs = (o.fs || 22) * k;
  if (o.t === 'path') o.pts = o.pts.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]); }
const objCenter = o => o.t === 'rect' || o.t === 'img' ? [o.x + o.w / 2, o.y + o.h / 2] : 'cx' in o ? [o.cx, o.cy] : o.pts ? [o.pts.reduce((s, p) => s + p[0], 0) / o.pts.length, o.pts.reduce((s, p) => s + p[1], 0) / o.pts.length] : [o.x || 0, o.y || 0];

/* ── schematic checks: honest, limited warnings ── */
function schematicCheck(it) {
  const syms = it.objs.filter(o => o.t === 'sym'), wires = it.objs.filter(o => o.t === 'wire'), nets = it.objs.filter(o => o.t === 'net');
  const near = (a, b, r = 3) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r;
  const onSeg = (p, a, b) => { const minx = Math.min(a[0], b[0]) - 2, maxx = Math.max(a[0], b[0]) + 2, miny = Math.min(a[1], b[1]) - 2, maxy = Math.max(a[1], b[1]) + 2; if (p[0] < minx || p[0] > maxx || p[1] < miny || p[1] > maxy) return false; const cr = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); return cr / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) < 2.5; };
  const onAnyWire = (p, except) => wires.some(w => w !== except && w.pts.some((q, i) => near(p, q) || (i && onSeg(p, w.pts[i - 1], q))));
  const allPins = syms.flatMap(o => symPinsWorld(o).map((p, i) => ({ o, i, p })));
  const W = [];
  for (const { o, i, p } of allPins) { const ok = onAnyWire(p) || allPins.some(q => q.o !== o && near(q.p, p)); if (!ok) W.push(`${o.ref || SYMS[o.s].n} — pin ${i + 1} is not connected to anything`); }
  for (const w of wires) for (const end of [w.pts[0], w.pts[w.pts.length - 1]]) if (!allPins.some(q => near(q.p, end)) && !onAnyWire(end, w) && !nets.some(n => near([n.x, n.y], end, 4))) W.push(`A wire ends in empty space near (${Math.round(end[0])}, ${Math.round(end[1])})`);
  const refs = {}; for (const o of syms) if (o.ref) (refs[o.ref] = refs[o.ref] || []).push(o); for (const [r, l] of Object.entries(refs)) if (l.length > 1) W.push(`The reference ${r} is used ${l.length} times`);
  for (const o of syms) if (SYMS[o.s].val && !o.val) W.push(`${o.ref || SYMS[o.s].n} has no value (e.g. 10k, 100nF)`);
  const byLow = {}; for (const n of nets) (byLow[n.text.toLowerCase()] = byLow[n.text.toLowerCase()] || new Set()).add(n.text); for (const s of Object.values(byLow)) if (s.size > 1) W.push(`Net labels ${[...s].join(' / ')} differ only in capitals — they may be meant as one net`);
  for (const n of nets) if (!onAnyWire([n.x, n.y]) && !allPins.some(q => near(q.p, [n.x, n.y], 4))) W.push(`Net label “${n.text}” is not attached to a wire`);
  return W;
}
function bomCSV(it) { const rows = it.objs.filter(o => o.t === 'sym' && !SYMS[o.s].power).sort((a, b) => String(a.ref).localeCompare(String(b.ref), undefined, { numeric: true })); return 'Reference,Part,Value\n' + rows.map(o => [o.ref, SYMS[o.s].n, o.val].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n') + '\n'; }

/* ── export ── */
function canvasSVGString(it, { pad = 0 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${it.w + pad * 2} ${it.h + pad * 2}" width="${it.w}" height="${it.h}">${svgDefs}<rect x="${-pad}" y="${-pad}" width="${it.w + pad * 2}" height="${it.h + pad * 2}" fill="${PAPERS[it.paper]}"/>${gridSVG(it)}${renderObjs(it, true)}</svg>`;
}
async function inlineImages(svgStr) { const paths = [...svgStr.matchAll(/data-asset-svg="([^"]+)"/g)].map(m => m[1]); for (const p of paths) { const u = await assetURL(p); if (!u) continue; const b = await (await fetch(u)).blob(); const d = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); }); svgStr = svgStr.split(`href="" data-asset-svg="${p}"`).join(`href="${d}"`); } return svgStr; }
async function canvasPNG(it, k = 2) {
  const svg = await inlineImages(canvasSVGString(it)); const img = new Image(); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('Could not render the drawing')); img.src = url; });
  const c = document.createElement('canvas'); c.width = it.w * k; c.height = it.h * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
function specMarkdown(it) { const s = it.spec || {}; let md = `# ${it.title}\n\n*Jewelry design sheet — concept, not a validated manufacturing specification.*\n\n`;
  for (const [k, l] of SPEC_FIELDS) if (s[k]) md += `**${l}:** ${s[k]}\n\n`;
  if ((it.parts || []).length) { md += `## Parts & materials\n\n| Item | Qty | Unit cost | Subtotal |\n|---|---|---|---|\n` + it.parts.map(p => `| ${p.name} | ${p.qty || ''} | ${p.cost || ''} | ${p.cost && p.qty ? (p.cost * p.qty).toFixed(2) : ''} |`).join('\n') + `\n\nEstimated total: ${partsTotal(it)} ${s.cur || ''} — only from the costs entered above; excludes labour, losses and price changes.\n`; }
  return md; }
const SPEC_FIELDS = [['type', 'Piece'], ['metal', 'Metal / material'], ['finish', 'Finish'], ['size', 'Size'], ['dims', 'Overall dimensions (mm)'], ['stones', 'Gemstones (stone · cut · size · count · setting)'], ['findings', 'Findings'], ['notes', 'Notes'], ['cur', 'Currency']];
const partsTotal = it => (it.parts || []).reduce((n, p) => n + (+p.cost || 0) * (+p.qty || 0), 0).toFixed(2);

Object.assign(ACT, {
  stmf: el => { UI.stM = el.dataset.v; render(); },
  stnew: () => sheet(`<h3>New drawing</h3><label for="snT">Title</label><input type="text" id="snT" placeholder="e.g. Solar lamp circuit"><label>Kind</label><div class="seg wrap" id="snM">${Object.entries(SMODES).map(([k, v], i) => `<button data-act="segpick" data-v="${k}" class="${i ? '' : 'on'}"><span class="g">${v.g}</span> ${v.label}</button>`).join('')}</div>
    <div class="hint" style="margin-top:8px">${Object.values(SMODES).map(v => `<b>${v.label}</b>: ${v.hint}`).join('<br>')}</div><div class="acts"><button class="btn" data-act="stcreate">Create</button></div>`),
  stcreate: () => { const t = $('#snT').value.trim() || 'Untitled', m = $('#snM .on').dataset.v; const it = newCanvas(m, t); saveItem(it); closeSheet(); UI.view = 'studio'; UI.open = it.id; render(); },
  stopen: el => { UI.open = el.dataset.id; render(); },
  stback: () => { if (S.wire) endWire(); UI.open = null; S.it = null; render(); },
  sttool: el => { if (S.wire) endWire(); S.tool = el.dataset.v; S.sel = null; $$('.sttools .tl').forEach(b => { const on = b.dataset.v === S.tool; b.classList.toggle('on', on); if (b.dataset.v) b.setAttribute('aria-pressed', on); }); $('#stSvg').setAttribute('class', 't-' + S.tool); stOpts(); paint(); },
  stink: el => { S.ink = el.dataset.v; stOpts(); },
  stundo: () => { if (!S.undo.length) return toast('Nothing to undo', 1200); S.redo.push(JSON.stringify({ objs: S.it.objs, layers: S.it.layers })); Object.assign(S.it, JSON.parse(S.undo.pop())); S.sel = null; commit(); },
  stredo: () => { if (!S.redo.length) return toast('Nothing to redo', 1200); S.undo.push(JSON.stringify({ objs: S.it.objs, layers: S.it.layers })); Object.assign(S.it, JSON.parse(S.redo.pop())); commit(); },
  stzoom: el => zoomAt(+el.dataset.v), stfit: () => fitView(), stendwire: () => endWire(),
  stdel: () => { snapshot(); S.it.objs = S.it.objs.filter(o => o.id !== S.sel); S.sel = null; commit(); },
  stdup: () => { const o = S.it.objs.find(x => x.id === S.sel); if (!o) return; snapshot(); const c = JSON.parse(JSON.stringify(o)); c.id = uid(); moveObj(c, 20, 20); if (c.t === 'sym' && c.ref) c.ref = c.ref.replace(/\d+$/, n => +n + 1); S.it.objs.push(c); S.sel = c.id; commit(); },
  strot: () => { const o = S.it.objs.find(x => x.id === S.sel); if (!o) return; snapshot(); o.rot = ((o.rot || 0) + 90) % 360; commit(); },
  stscale: el => { const o = S.it.objs.find(x => x.id === S.sel); if (!o) return; snapshot(); scaleObj(o, +el.dataset.v); commit(); },
  stcolor: () => { const o = S.it.objs.find(x => x.id === S.sel); if (!o) return; snapshot(); o.c = S.ink; if (o.f) o.f = S.ink + '33'; commit(); },
  sttxtedit: () => { const o = S.it.objs.find(x => x.id === S.sel); askText('Edit text', o.text, t => { snapshot(); o.text = t; commit(); }); },
  stsymedit: () => { const o = S.it.objs.find(x => x.id === S.sel); sheet(`<h3>${esc(SYMS[o.s].n)}</h3><div class="two"><div><label for="syR">Reference</label><input type="text" id="syR" value="${esc(o.ref || '')}" placeholder="R1"></div><div><label for="syV">Value</label><input type="text" id="syV" value="${esc(o.val || '')}" placeholder="10k · 100nF · 1N4148 · 5V"></div></div><div class="acts"><button class="btn" data-act="sysave">Save</button></div>`); },
  sysave: () => { const o = S.it.objs.find(x => x.id === S.sel); snapshot(); o.ref = $('#syR').value.trim(); o.val = $('#syV').value.trim(); closeSheet(); commit(); },
  stcheck: () => { const W = schematicCheck(S.it);
    sheet(`<h3>Schematic check</h3><p class="hint"><b>These are basic drawing checks only.</b> Quill does not run electrical rule checks, simulation, PCB layout, or safety or manufacturing validation. A clean result does not mean the circuit works or is safe.</p>
      ${W.length ? `<ul class="warns">${W.map(w => `<li>⚠ ${esc(w)}</li>`).join('')}</ul>` : '<p>✦ No drawing problems found by these basic checks.</p>'}<div class="acts"><button class="btn ghost" data-act="stbom">Download parts list (CSV)</button></div>`); },
  stbom: () => { download(slug(S.it.title) + ' parts.csv', bomCSV(S.it), 'text/csv'); },
  stlayers: () => { const it = S.it;
    sheet(`<h3>Layers</h3><p class="hint">New marks go on the selected layer. Locked layers can’t be changed; hidden layers aren’t shown or exported.</p>
      ${it.layers.slice().reverse().map(l => `<div class="secrow"><button class="ib ${it.cur === l.id ? 'on' : ''}" data-act="lycur" data-id="${l.id}" aria-label="Draw on ${esc(l.name)}">✎</button><div class="t"><b>${esc(l.name)}</b><span>${it.objs.filter(o => o.L === l.id).length} marks</span></div>
        <button class="btn ghost sm" data-act="lyvis" data-id="${l.id}">${l.vis ? 'Hide' : 'Show'}</button><button class="btn ghost sm" data-act="lylock" data-id="${l.id}">${l.lock ? 'Unlock' : 'Lock'}</button><button class="btn ghost sm" data-act="lyren" data-id="${l.id}">Rename</button><button class="btn ghost sm" data-act="lyup" data-id="${l.id}">↑</button>${it.layers.length > 1 ? `<button class="btn danger sm" data-act="lydel" data-id="${l.id}">Delete</button>` : ''}</div>`).join('')}
      <div class="acts"><button class="btn" data-act="lyadd">+ Layer</button></div>`); },
  lycur: el => { S.it.cur = el.dataset.id; saveItem(S.it); ACT.stlayers(); },
  lyvis: el => { const l = S.it.layers.find(x => x.id === el.dataset.id); l.vis = !l.vis; commit(); ACT.stlayers(); },
  lylock: el => { const l = S.it.layers.find(x => x.id === el.dataset.id); l.lock = !l.lock; commit(); ACT.stlayers(); },
  lyren: el => { const l = S.it.layers.find(x => x.id === el.dataset.id); askText('Layer name', l.name, n => { l.name = n; commit(); ACT.stlayers(); }); },
  lyup: el => { const L = S.it.layers, i = L.findIndex(x => x.id === el.dataset.id); if (i < L.length - 1) { [L[i], L[i + 1]] = [L[i + 1], L[i]]; commit(); } ACT.stlayers(); },
  lydel: el => { if (!armed(el)) return; snapshot(); S.it.objs = S.it.objs.filter(o => o.L !== el.dataset.id); S.it.layers = S.it.layers.filter(l => l.id !== el.dataset.id); S.it.cur = S.it.layers[S.it.layers.length - 1].id; commit(); ACT.stlayers(); },
  lyadd: () => { const id = uid(); S.it.layers.push({ id, name: 'Layer ' + (S.it.layers.length + 1), vis: true, lock: false }); S.it.cur = id; commit(); ACT.stlayers(); },
  stspec: () => { const it = S.it, s = it.spec || {};
    sheet(`<h3>Spec & parts</h3><p class="hint">A design sheet for communicating the piece. It is not a manufacturing-ready specification: tolerances and production files are not checked.</p>
      ${SPEC_FIELDS.map(([k, l]) => k === 'stones' || k === 'findings' || k === 'notes' ? `<label for="sp_${k}">${l}</label><textarea id="sp_${k}" data-sp="${k}" style="min-height:70px">${esc(s[k] || '')}</textarea>` : `<label for="sp_${k}">${l}</label><input type="text" id="sp_${k}" data-sp="${k}" value="${esc(s[k] || '')}">`).join('')}
      <label for="spParts">Parts & materials — one per line: item | quantity | unit cost</label><textarea id="spParts" style="min-height:110px">${esc((it.parts || []).map(p => [p.name, p.qty, p.cost].join(' | ')).join('\n'))}</textarea>
      <p class="hint">Estimated total: <b>${partsTotal(it)} ${esc(s.cur || '')}</b> (only from costs you enter).</p><div class="acts"><button class="btn" data-act="spsave">Save</button></div>`); },
  spsave: () => { const it = S.it; it.spec = {}; $$('#sheet [data-sp]').forEach(x => { if (x.value.trim()) it.spec[x.dataset.sp] = x.value.trim(); });
    it.parts = $('#spParts').value.split('\n').map(l => l.split('|').map(s => s.trim())).filter(r => r[0]).map(([name, qty, cost]) => ({ name, qty: parseFloat(qty) || '', cost: parseFloat(String(cost || '').replace(/[^\d.]/g, '')) || '' }));
    saveItem(it); closeSheet(); toast('Saved ✦'); },
  stmore: () => { const it = S.it;
    sheet(`<h3>${esc(it.title || 'Drawing')}</h3>
      <label for="smT">Title</label><input type="text" id="smT" value="${esc(it.title || '')}">
      <label>Paper</label><div class="seg" id="smP">${Object.keys(PAPERS).map(k => `<button data-act="segpick" data-v="${k}" class="${it.paper === k ? 'on' : ''}">${{ night: 'Night', blueprint: 'Blueprint', paper: 'Paper', clear: 'Clear' }[k]}</button>`).join('')}</div>
      <label class="chk"><input type="checkbox" id="smG" ${it.grid ? 'checked' : ''}> Show grid</label>
      <div class="two"><div><label for="smW">Width</label><input type="number" id="smW" value="${it.w}"></div><div><label for="smH">Height</label><input type="number" id="smH" value="${it.h}"></div></div>
      <div class="acts" style="justify-content:flex-start"><button class="btn" data-act="smsave">Save settings</button></div>
      <label>Export</label><div class="row"><button class="btn ghost sm" data-act="stpng">PNG image</button><button class="btn ghost sm" data-act="stsvg">SVG (vector)</button>${it.mode === 'schematic' ? '<button class="btn ghost sm" data-act="stbom">Parts list CSV</button>' : ''}${it.mode === 'jewelry' ? '<button class="btn ghost sm" data-act="stsheet">Design sheet (PNG + Markdown)</button>' : ''}<button class="btn ghost sm" data-act="sttowork">Add to a draft…</button></div>
      <p class="hint">PNG and SVG are pictures for sharing and printing. The editable drawing itself is always saved in your library (quill/items/canvas).</p>
      <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="sthist">History</button><button class="btn ghost sm" data-act="stdupall">Duplicate drawing</button><span class="spacer"></span><button class="btn danger sm" data-act="stdelall">Delete drawing</button></div>
      ${linksPanel(it)}`); },
  smsave: () => { const it = S.it; snapshot(); it.title = $('#smT').value.trim() || it.title; it.paper = $('#smP .on')?.dataset.v || it.paper; it.grid = $('#smG').checked; it.w = Math.max(200, Math.min(8000, +$('#smW').value || it.w)); it.h = Math.max(200, Math.min(8000, +$('#smH').value || it.h)); closeSheet(); commit(); render(); },
  stpng: async () => { try { setBusy('Rendering…'); download(slug(S.it.title || 'drawing') + '.png', await canvasPNG(S.it), 'image/png'); } catch (e) { toast(e.message, 5000); } finally { setBusy(null); } },
  stsvg: async () => { download(slug(S.it.title || 'drawing') + '.svg', new Blob([await inlineImages(canvasSVGString(S.it))], { type: 'image/svg+xml' })); },
  stsheet: async () => { await ACT.stpng(); download(slug(S.it.title) + ' spec.md', specMarkdown(S.it)); },
  sthist: () => { const it = S.it; openHistory('item:' + it.id, it.title, d => { Object.assign(it, d); saveItem(it); }, d => `${(d.objs || []).length} marks on ${(d.layers || []).length} layers`); },
  stdupall: () => { const c = JSON.parse(JSON.stringify(stripLocal(S.it))); c.id = uid(); c.title += ' (copy)'; c.created = Date.now(); saveItem(c); closeSheet(); UI.open = c.id; S.it = null; render(); toast('Duplicated ✦'); },
  stdelall: el => { if (!armed(el)) return; trashItem(S.it); closeSheet(); UI.open = null; S.it = null; render(); },
  sttowork: async () => { const it = S.it; try { setBusy('Rendering…'); const png = await canvasPNG(it); const a = await putAsset(new File([png], slug(it.title) + '.png', { type: 'image/png' }), it.title); setBusy(null); insertFigure(a.path, it.title); } catch (e) { setBusy(null); toast(e.message, 5000); } }
});
/* put a figure line into a section draft: ![caption](path) — exported to Word as a real picture */
function insertFigure(path, caption) {
  const ps = projects(); if (!ps.length) return toast('Create a work in Works first');
  sheet(`<h3>Add figure to a draft</h3><p class="hint">Adds <code>![${esc(caption)}](…)</code> at the end of the section. Word export places the picture there; Markdown keeps the link.</p>
    <label for="fgP">Section</label><select class="sel" id="fgP">${ps.map(p => p.sections.map(s => `<option value="${p.id}|${s.id}">${esc(p.title)} — ${esc(s.title)}</option>`).join('')).join('')}</select>
    <label for="fgC">Caption</label><input type="text" id="fgC" value="${esc(caption)}"><div class="acts"><button class="btn" data-act="fgsave">Add figure</button></div>`);
  $('#sheet').fig = path;
}
ACT.fgsave = () => { const [pid, sid] = $('#fgP').value.split('|'); const d = getDraft(pid, sid); setDraft(pid, sid, (d.text ? d.text.replace(/\s*$/, '\n\n') : '') + `![${$('#fgC').value.trim() || 'Figure'}](${$('#sheet').fig})\n`); closeSheet(); toast('Figure added to the draft ✦'); };
;(window.__q = window.__q || []).push('q4');
