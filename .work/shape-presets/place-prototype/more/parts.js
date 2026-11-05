'use strict';
/* ------------------------------------------------------------------ *
 * The Lighthouse lenses Project page and its parts (J1–J10, J12–J14):  *
 * Instructions you edit and proposals, kept rows that open, a search    *
 * of this Project only, Chats, Files, Skills (edit,       *
 * teach, import, save from a Run's receipt), Connections (add, remove). *
 * Runs, “Run it”, “Run again” and Try it live in more/runs.js.        *
 * ------------------------------------------------------------------ */

function freshParts() {
  return {
    skills: [
      { id: 'compare', name: 'Compare lens orders', state: 'tried', uses: 4, from: 'Saved from a Run’s receipt, 28 Oct', steps: ['Open each lens-order page you kept', 'Read the focal length and size', 'Make a table, citing each page'], reads: 'Reads kept pages only · needs no Connection', v: 1 },
      { id: 'hours', name: 'Check a museum’s opening hours', state: 'draft', from: 'You taught it yesterday', steps: ['Open the museum’s website', 'Find the page for visits', 'Read the opening hours for the day you pick', 'Note them in this Project'], reads: 'Reads the museum’s site · needs no Connection', v: 1 },
      { id: 'watch', name: 'Watch listings', state: 'tried', uses: 6, from: 'Used by the Scheduled Run “Watch auctions for lens parts”', steps: ['Open Auction listings', 'Search for lens parts', 'List what is new since last time'], reads: 'Uses the Connection “Auction listings”', v: 1 },
    ],
    conns: [
      { id: 'museum', name: 'Museum archive', host: 'archive.maritime-museum.example', via: 'signin', note: 'read only', used: 'No Run uses it now' },
      { id: 'auction', name: 'Auction listings', host: 'lots.auction-house.example', via: 'signin', note: 'read only · used by 1 Scheduled Run', used: 'Used by the Scheduled Run “Watch auctions for lens parts”' },
      { id: 'citeshelf', name: 'Citeshelf', via: 'key', note: 'Key added 12 Oct · reads your library and adds items · asks each time', used: 'No Run uses it now' },
    ],
    props: [
      { id: 'metric', src: 'Proposed', text: 'Give sizes in metric first.', why: 'You did this in 3 notes.' },
      { id: 'brief', src: 'Proposed from “Brief” note', text: 'Keep it under 30 minutes', why: '' },
      { id: 'claude', src: 'Proposed from an imported CLAUDE.md', text: 'Use plain English', why: '' },
    ],
    qs: [
      { q: 'Which lighthouses still use their first lens?', when: 'Asked 2 days ago', a: ['Cordouan still shines through the first-order lens it was given in 1854', 'Most other towers swapped theirs for smaller lenses and electric lamps after 1950'], src: ['Cordouan lighthouse — Lumen · kept page', 'Optics of lighthouse lenses (PDF) · kept file'] },
      { q: 'Why rings of prisms?', when: 'Asked 5 days ago', a: ['A plain lens edge cannot bend light far enough, so the outer rings are prisms', 'The prisms bounce stray light back into the beam instead of losing it'], src: ['Optics of lighthouse lenses (PDF) · kept file', 'Note · Compare the sizes across the lens orders'] },
    ],
    editSkill: null, conn: null, adding: null, qOpen: null, teach: null, propsAll: false,
  };
}
const partsOf = () => S.parts || (S.parts = freshParts());
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const numWord = n => NUM[n] || String(n);

/* Files in a Project's folder on this Mac (J7). Downloads you keep or attach join them. */
const FILES0 = {
  lenses: [{ f: 'lenses.pdf', from: 'optics-archive.example', size: '2.1 MB', when: '2 days ago' }, { f: 'talk-outline.pages', from: 'You made it', size: '340 KB', when: '4 days ago' }, { f: 'cordouan-lens.jpg', from: 'archive.maritime-museum.example', size: '1.6 MB', when: '1 week ago' }],
  thesis: [{ f: 'chapter-2-draft.pages', from: 'You made it', size: '520 KB', when: '2 weeks ago' }],
  harbor: [{ f: 'lens-supplier-quote.pdf', from: 'quotes.lens-supply.example', size: '310 KB', when: '1 month ago' }],
};
function filesOf(pid) { S.files = S.files || {}; return S.files[pid] || (S.files[pid] = (FILES0[pid] || []).map(x => ({ ...x }))); }
const appFor = f => /\.pages$/.test(f) ? 'Pages' : /\.key$/.test(f) ? 'Keynote' : 'Preview';
ACT['open-files'] = () => { closeFloating(); if (!curProject()) return; S.sheet = 'files'; mark('files'); };
ACT['file-open'] = el => toast(`Opened ${el.dataset.f} in ${appFor(el.dataset.f)}.`);
ACT['files-finder'] = () => toast(`Opened the ${curProject().name} folder in Finder.`);
function sheetFiles() {
  const pr = curProject(); const files = filesOf(curSpace().project);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:520px" role="dialog" aria-label="Files">
    <h2>Files</h2><p class="lead">${plural(files.length, 'file')} in ${esc(pr.name)}’s folder on this Mac. They open in any app.</p>
    <div class="dllist">${files.map(x => `<div class="dlrow"><span class="ico">${IC.file}</span><span class="two"><b>${esc(x.f)}</b><small>${esc(x.from)} · ${x.size} · ${x.how === 'attached' ? 'attached' : 'added'} ${x.when}</small></span><span class="dlbtns"><button class="btn small" data-act="file-open" data-f="${esc(x.f)}">Open</button></span></div>`).join('') || '<p class="meta">The folder is empty.</p>'}</div>
    <div class="acts" style="justify-content:space-between"><button class="btn small ghost" data-act="files-finder">Show in Finder</button><button class="btn" data-act="sheet-close">Done</button></div></div></div>`;
}

/* ---------------- Knowledge: Instructions (J1, J2) ---------------- */
LIVE.rulesText = v => { S.proj.editing.text = v; };
ACT['rules-edit'] = () => { S.proj.editing = { text: S.proj.rules.join('\n') }; mark('instr'); };
ACT['rules-cancel'] = () => { S.proj.editing = null; };
ACT['rules-save'] = () => {
  const rules = S.proj.editing.text.split('\n').map(x => x.trim()).filter(Boolean);
  S.proj.rules = rules; S.proj.editing = null; mark('instr');
  toast(rules.length ? `Saved. Every answer and Run in this Project follows ${plural(rules.length, 'Instruction')}.` : 'Saved. This Project has no Instructions now.');
};
ACT['rule-adopt'] = el => {
  const P = partsOf(); const x = P.props.find(p => p.id === el.dataset.i) || P.props.find(p => !p.done); if (!x) return;
  x.done = 'adopted'; S.proj.rules.push(x.text); S.ruleUndo = x.id;
  toast('Adopted. Every answer and Run in this Project follows it now. Change it with Edit.', [{ act: 'rule-undo', label: 'Undo' }]);
};
ACT['rule-dismiss'] = el => {
  const P = partsOf(); const x = P.props.find(p => p.id === el.dataset.i) || P.props.find(p => !p.done); if (!x) return;
  x.done = 'dismissed'; S.ruleUndo = x.id;
  toast('Dismissed. It won’t be proposed again; find it under “Show dismissed”.', [{ act: 'rule-undo', label: 'Undo' }]);
};
/* Undo either: an adopted rule leaves the list, a dismissed one is proposed again. */
ACT['rule-undo'] = () => {
  const x = partsOf().props.find(p => p.id === S.ruleUndo); if (!x) return;
  if (x.done === 'adopted') { const i = S.proj.rules.lastIndexOf(x.text); if (i >= 0) S.proj.rules.splice(i, 1); }
  delete x.done; S.ruleUndo = null; S.toast = null;
};
ACT['props-all'] = () => { partsOf().propsAll = !partsOf().propsAll; };
ACT['props-dismissed'] = () => { partsOf().showDismissed = !partsOf().showDismissed; };
ACT['rule-again'] = el => { const x = partsOf().props.find(p => p.id === el.dataset.i); if (x) delete x.done; };
function instrBlock() {
  const p = S.proj; const P = partsOf();
  if (p.editing) return `<div class="instr"><h3>Instructions · one rule per line</h3>
    <textarea id="rulesText" class="ftext" rows="5" aria-label="Instructions, one per line" placeholder="For example: UK spelling.">${esc(p.editing.text)}</textarea>
    <div class="acts" style="margin-top:8px"><button class="btn small primary" data-act="rules-save">Save</button><button class="btn small" data-act="rules-cancel">Cancel</button></div>
    <p class="small">Every answer and Run in this Project follows them.</p></div>`;
  const props = P.props.filter(x => !x.done); const shown = P.propsAll ? props : props.slice(0, 1);
  const gone = P.props.filter(x => x.done === 'dismissed');
  // Item 12: a plain list with Edit; each proposal one quiet line.
  return `<div class="instr"><div class="ihead"><h3>Instructions · followed in every answer and Run</h3>${p.rules.length ? '<button class="link" data-act="rules-edit">Edit</button>' : ''}</div>
    ${p.rules.length ? `<ul>${p.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>`
      : `<p class="iempty">No Instructions yet. Answers here follow only what you kept.</p><button class="btn small" data-act="rules-edit">${IC.plus} Add instructions</button>`}
    ${shown.map(x => `<p class="propline" title="${esc(x.src + (x.why ? '. ' + x.why : ''))}">Proposed: “${esc(x.text)}” · <button class="link" data-act="rule-adopt" data-i="${x.id}">Adopt</button> · <button class="link quiet" data-act="rule-dismiss" data-i="${x.id}">Dismiss</button></p>`).join('')}
    ${props.length > 1 || gone.length ? `<p class="propmore">${props.length > 1 ? `<button class="link quiet" data-act="props-all">${P.propsAll ? 'Show one proposal' : plural(props.length - 1, 'more proposal')}</button>` : ''}${props.length > 1 && gone.length ? ' · ' : ''}${gone.length ? `<button class="link quiet" data-act="props-dismissed" aria-expanded="${!!P.showDismissed}">${P.showDismissed ? 'Hide dismissed' : 'Show dismissed'}</button>` : ''}</p>` : ''}
    ${P.showDismissed ? gone.map(x => `<p class="propline gone">Dismissed: “${esc(x.text)}” · <button class="link quiet" data-act="rule-again" data-i="${x.id}">Propose it again</button></p>`).join('') : ''}</div>`;
}

/* ---------------- Knowledge: kept rows open (J3), search this Project (J5) ---------------- */
const LENS_KEPT = [
  { t: 'Optics of lighthouse lenses (PDF)', kind: 'File', when: 'kept 2 days ago', src: 'g-optics' },
  { t: 'Cordouan lighthouse — Lumen', kind: 'Page', when: 'kept 3 days ago', src: 'g-cordouan' },
  { t: 'Compare the sizes across the lens orders', kind: 'Note', when: 'kept 4 days ago' },
  { t: 'The talk ends at Cordouan', kind: 'Decision', when: 'kept 5 days ago' },
  { t: 'Lens orders 1–6, from a Run', kind: 'Table', when: 'yesterday' },
];
const KEPT_TEXT = {
  'Compare the sizes across the lens orders': 'First and second orders are room-sized; the 5th and 6th fit on a desk. Check the 3½ order against the museum’s photo.',
  'Compare ring counts across the lens orders': 'First and second orders are room-sized; the 5th and 6th fit on a desk. Check the 3½ order against the museum’s photo.',
  'The talk ends at Cordouan': 'Decided 30 Oct: the last slide is Cordouan’s first-order lens, still in use.',
};
const keptLabel = x => x.kind === 'Page' || x.kind === 'File' ? x.t : `${x.kind} · ${x.t}`;
function lensKept() {
  return [...S.kept.filter(x => x.project === 'lenses').map(x => ({ t: x.t, kind: x.kind, when: `kept ${x.when}`, tabId: x.tabId, dl: x.dl })), ...LENS_KEPT];
}
function openKept(x) { S.keptView = { t: x.t, kind: x.kind, when: x.when }; S.sheet = 'kept-view'; mark('kepts'); }
ACT['kept-open'] = el => {
  const x = lensKept().find(k => k.t === el.dataset.t); if (!x) return; mark('kepts');
  if (x.kind === 'Note' || x.kind === 'Decision') { openKept(x); return; }
  if (x.kind === 'Table') { S.proj.panel = 'runs'; return; }
  if (x.dl) { ACT['open-files'](); return; }
  if (x.tabId && curSpace().tabs.includes(x.tabId)) { enterTab(x.tabId); return; }
  if (x.src) openCopyOf(x.src);
};
function sheetKeptView() {
  const k = S.keptView;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:480px" role="dialog" aria-label="${esc(k.t)}">
    <p class="meta">${k.kind} · ${esc(k.when)} in Lighthouse lenses</p><h2>${esc(k.t)}</h2>
    <p class="kvbody">${esc(KEPT_TEXT[k.t] || k.t)}</p>
    <p class="small">${k.kind === 'Decision' ? 'Answers and Runs here follow what you decided.' : 'Answers and Runs here can use this note.'}</p>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Close</button></div></div></div>`;
}
LIVE.projq = v => { S.proj.q = v; };
ACT['proj-search'] = () => { S.proj.q = ''; S.proj.qFocus = true; mark('kepts'); };
ACT['proj-search-close'] = () => { S.proj.q = null; };
ACT['lib-from-proj'] = () => { S.lib.q = S.proj.q || ''; S.lib.chip = 'All'; S.lib.group = null; S.proj.q = null; S.side = { kind: 'lib' }; };
function projHits(q) {
  const P = partsOf(); const all = [...lensKept(), ...(S.madeAdded ? [{ t: 'Lens orders', kind: 'Made by Runs', when: 'just now' }] : []),
    ...S.proj.rules.map(r => ({ t: r, kind: 'Instruction', when: 'followed in every answer and Run' })), ...P.qs.map(x => ({ t: x.q, kind: 'Chat', when: x.when.toLowerCase() }))];
  return all.filter(x => (x.t + ' ' + x.kind).toLowerCase().includes(q));
}
ACT['hit-open'] = el => {
  const k = el.dataset.k; const t = el.dataset.t; S.proj.q = null;
  if (k === 'Instruction') { ACT['rules-edit'](); return; }
  if (k === 'Chat') { S.proj.panel = 'questions'; partsOf().qOpen = t; return; }
  if (k === 'Made by Runs') { ACT['open-made'](); return; }
  ACT['kept-open']({ dataset: { t } });
};
function keptBlock() {
  const pr = S.projects.lenses; const p = S.proj;
  if (p.q != null) {
    const q = p.q.trim().toLowerCase(); const hits = q ? projHits(q) : [];
    return `<div class="psearch">${IC.search}<input id="projq" value="${esc(p.q)}" placeholder="Search ${esc(pr.name)} only" aria-label="Search this Project" autocomplete="off"><button class="ib" data-act="proj-search-close" aria-label="Close search">${IC.close}</button></div>
      <div class="presults">${!q ? `<p class="meta">Searches only what ${esc(pr.name)} kept: ${keptLine(pr)}, its Instructions and your questions.</p>`
        : hits.length ? `<p class="meta">${plural(hits.length, 'result')} in ${esc(pr.name)}</p>` + hits.map(x => `<button class="krow kbtn" data-act="hit-open" data-k="${x.kind}" data-t="${esc(x.t)}"><span>${esc(x.kind === 'Page' || x.kind === 'File' ? x.t : x.kind + ' · ' + x.t)}</span><span class="meta">${esc(x.when)}</span></button>`).join('')
        : `<p class="meta">Nothing in ${esc(pr.name)} matches “${esc(p.q.trim())}”.</p><button class="link" data-act="lib-from-proj">Search all of Library instead</button>`}</div>`;
  }
  return `${S.madeAdded ? `<div class="krow" style="border-top:none">${IC.table}<b>Lens orders</b><span class="state">Made by a Run · refreshes ${S.makeRefresh === 'weekly' ? 'Mondays' : 'when you press Refresh'}</span><button class="link" style="margin-left:auto" data-act="open-made">Open</button></div>` : ''}
    ${lensKept().map(k => `<button class="krow kbtn" data-act="kept-open" data-t="${esc(k.t)}"><span>${esc(keptLabel(k))}</span><span class="meta">${esc(k.when)}</span></button>`).join('')}
    <div class="krow"><button class="link" data-act="proj-search">${IC.search} Search all ${keptLine(pr)}</button></div>`;
}
hook('after', () => { if (S.proj && S.proj.qFocus) { S.proj.qFocus = false; const el = $('#projq'); if (el) el.focus(); } });

/* ---------------- The page ---------------- */
hook('view', t => pageOf(t) === 'project' ? renderLenses() : '');
/* Places 5: up to three lines in the person's own words, from this Project's own things. Each is an Ask or a Run.
 * Project page only; never "I", a name or a face. "Not these" hides them. */
const LINES = [
  { t: 'Summarise what Lighthouse lenses kept this week', kind: 'Ask', from: 'from your 14 pages and 6 notes', act: 'line-sum' },
  { t: 'Check the 3½ order against the museum’s photo', kind: 'Run', from: 'from your note “Compare the sizes across the lens orders”', act: 'run-open-start', r: 'photo' },
  { t: 'Compare lens orders 1–6 again', kind: 'Run', from: 'you ran it yesterday', act: 'toast-run' },
];
ACT['line-sum'] = () => { S.side = { kind: 'sum' }; mark('pl-lines'); };
ACT['lines-hide'] = () => { S.proj.linesHidden = true; mark('pl-lines'); toast('Hidden until next week. No new lines are written about this.', [{ act: 'lines-undo', label: 'Undo' }]); };
ACT['lines-undo'] = () => { S.proj.linesHidden = false; S.toast = null; };
ACT['lines-show'] = () => { S.proj.linesHidden = false; };
/* As the Dunton Places page draws them: serif lines, Ask or Run on the right, one quiet line under them.
 * An Ask line shows only where Ask works; a Run line only with Agent Runs on. */
function linesBlock() {
  const lines = LINES.filter(x => x.kind === 'Ask' ? asks() : S.agentRuns); if (!lines.length) return '';
  if (S.proj.linesHidden) return `<div class="lfoot lhidden">These lines are hidden until next week. <button class="link" data-act="lines-show">Show them again</button></div>`;
  return `<section class="lines" aria-label="Things you might do next">${lines.map(x => `<button class="lrow" data-act="${x.act}"${x.r ? ` data-r="${x.r}"` : ''}><span>${esc(x.t)}</span><span class="k">${x.kind === 'Ask' ? IC.ask : IC.run}${x.kind}</span></button>`).join('')}
    <div class="lfoot"><span>From what this Project kept this week.</span><button class="link" data-act="lines-hide">Not these</button></div></section>`;
}
/* "Spaces: this one · Lens drawings" (hidden with one space); a Project in no space says so, with the way back. */
function spacesLine(pid) {
  const ids = spacesOf(S.profile).filter(id => S.spaces[id].project === pid);
  if (!ids.length) return `<p class="meta pspaces">Not in a space · <button class="link" data-act="proj-put" data-p="${pid}">Put it in a space…</button></p>`;
  if (ids.length === 1 && ids[0] === S.space) return '';
  return `<p class="meta pspaces">Spaces: ${ids.map(id => id === S.space ? 'this one' : esc(spaceName(id))).join(' · ')}</p>`;
}
function renderLenses() {
  if (S.make) return renderMake();
  const p = S.proj;
  return `<div class="proj">
    <p class="eyebrow"><span class="dot"></span>Project · ${esc(S.profiles[S.profile].name)}</p>
    <h1>Lighthouse lenses</h1>
    <p class="lead">How Fresnel lenses changed coastal lighthouses, for a museum talk in March.</p>
    ${spacesLine('lenses')}
    ${linesBlock()}
    <div class="pcols">
      <section class="box"><h2>${IC.knowledge} Knowledge <small>what this Project remembers</small></h2>
        ${instrBlock()}${keptBlock()}
      </section>
      <section>${p.panel ? renderPart(p.panel) : renderParts()}</section>
    </div>
    <p class="meta" style="margin-top:16px">Private · a folder on this Mac · “Set up this space” chooses what shows here</p>
    ${drawHooks('project')}
  </div>`;
}
ACT.part = el => { S.proj.panel = el.dataset.p; mark('project'); };
ACT['part-back'] = () => { S.proj.panel = null; const P = partsOf(); P.adding = null; P.conn = null; P.editSkill = null; P.qOpen = null; };
/* The places, then Connections: one card each, with the place's line and its count, as on the Dunton Places page.
 * Chats, Runs, Skills and Files open their page (dunton://…); right-click one to pin it by the address. */
function renderParts() {
  const P = partsOf(); const pid = curSpace().project || 'lenses';
  const row = id => `<button class="plprow" data-act="place-go" data-p="${id}" data-place="${id}"><span class="ico">${IC[PLACES[id].icon]}</span><span class="two"><b>${PLACES[id].name}</b><small>${PLACES[id].line}</small></span><em>${plWaitDot(id, pid)}${placeCount(id, pid)}</em></button>`;
  return `${typeof PLACES === 'object' ? PLACE_IDS.map(row).join('') : ''}
    <button class="plprow" data-act="part" data-p="conns"><span class="ico">${IC.conn}</span><span class="two"><b>Connections</b><small>Connections are sites you are signed in to. A Run borrows one only when you lend it.</small></span><em>${P.conns.length}</em></button>`;
}
function renderPart(which) {
  const back = `<button class="back" data-act="part-back">‹ All parts</button>`;
  if (which === 'skills') return back + skillsPanel();
  if (which === 'conns') return back + connsPanel();
  if (which === 'questions') return back + questionsPanel();
  return back + runsPanel();
}

/* ---------------- Skills (J8, J9, J10, J14) ---------------- */
const skillState = s => s.state === 'tried' ? `<span class="state">Tried · used ${plural(s.uses, 'time')}</span>`
  : s.state === 'imported' ? '<span class="state draft">Imported · untested draft · no access of its own</span>'
  : `<span class="state draft">Draft · not tried yet${s.fresh ? ` · ${plural(s.steps.length, 'step')}` : ''}</span>`;
function skillCard(s) {
  const P = partsOf(); const ed = P.editSkill && P.editSkill.id === s.id;
  const body = ed ? `<p class="flab" style="margin-top:8px">The steps · one per line</p><textarea id="skillSteps" class="ftext" rows="${Math.max(3, s.steps.length + 1)}" aria-label="Steps, one per line">${esc(P.editSkill.text)}</textarea>
      <p class="meta">${esc(s.reads)}</p><div class="acts"><button class="btn small primary" data-act="skill-save">Save</button><button class="btn small" data-act="skill-cancel">Cancel</button></div>
      <p class="small">Saving makes version ${s.v + 1}. Runs from now on use it.</p>`
    : `<ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="meta">${esc(s.reads)}${s.v > 1 ? ` · version ${s.v}` : ''}</p>
      ${s.trying ? '<p class="tryline">Trying it on this tab…</p>' : s.tryNeeds ? `<p class="tryline">Trying starts a Run on this tab. Runs are off. Turn on Agent Runs in Settings. <button class="link" data-act="open-settings-runs">Open Settings</button></p>` : ''}
      <div class="acts">${s.state === 'tried' ? `<button class="btn small primary" data-act="toast-run" data-i="${s.id}">Run it</button>` : `<button class="btn small primary" data-act="skill-try" data-i="${s.id}">Try it</button>`}<button class="btn small" data-act="skill-edit" data-i="${s.id}">Edit the steps</button></div>`;
  return `<div class="card${s.fresh ? ' fresh' : ''}"><b>${esc(s.name)}</b>${skillState(s)}<p class="meta" style="margin-top:4px">${esc(s.from)}</p>${body}</div>`;
}
function skillsPanel() {
  const P = partsOf();
  return `<div class="box"><p class="ptitle">Skills</p><p class="psub">Ways of doing a job that you can reuse.</p>
    ${P.skills.map(skillCard).join('')}
    ${S.proj.skillOffer ? `<div class="card" style="background:var(--tray-ground);border-color:transparent;color:var(--tray-ink)"><b>Teach a Skill?</b><p style="font-size:13px">This week you copied a citation from 4 pages the same way. <button class="link" data-act="toast-pages">See the 4 pages</button></p>
      <div class="acts"><button class="btn small primary" data-act="teach-open">Teach it</button><button class="btn small" data-act="skill-offer-no">Not now</button></div>
      <p class="small" style="color:var(--tray-ink)">From your Browsing journal. Nothing is recorded until you start teaching.</p></div>` : ''}
    <div class="acts"><button class="btn small" data-act="teach-open">${IC.plus} Teach a Skill</button><button class="btn small ghost" data-act="skill-import">Import a SKILL.md…</button></div>
    <p class="small">Or choose “Save as a Skill” on any Run’s receipt.</p></div>`;
}
ACT['skill-offer-no'] = () => { S.proj.skillOffer = false; };
LIVE.skillSteps = v => { partsOf().editSkill.text = v; };
ACT['skill-edit'] = el => { const s = partsOf().skills.find(x => x.id === el.dataset.i); partsOf().editSkill = { id: s.id, text: s.steps.join('\n') }; mark('skills2'); };
ACT['skill-cancel'] = () => { partsOf().editSkill = null; };
ACT['skill-save'] = () => {
  const P = partsOf(); const s = P.skills.find(x => x.id === P.editSkill.id); const steps = P.editSkill.text.split('\n').map(x => x.trim()).filter(Boolean);
  if (!steps.length) return;
  s.steps = steps; s.v++; P.editSkill = null; mark('skills2'); toast(`Saved “${s.name}” as version ${s.v}. Runs from now on use it.`);
};
/* Try a draft once on this tab. A Run does it, so it needs Agent Runs. Builder 3 may replace this with a real Run. */
ACT['skill-try'] = el => {
  const s = el.dataset.ss ? S.ss : partsOf().skills.find(x => x.id === el.dataset.i); if (!s) return;
  if (!S.agentRuns) { s.tryNeeds = true; return; }
  s.tryNeeds = false; s.trying = true;
  setTimeout(() => { s.trying = false; s.tried = true; if (!el.dataset.ss) { s.state = 'tried'; s.uses = 1; s.fresh = false; } render(); }, 1400);
};
ACT['skill-import'] = () => {
  const P = partsOf(); if (P.skills.some(x => x.id === 'imported')) { toast('“Cite sources in UK style” is already here.'); return; }
  P.skills.push({ id: 'imported', name: 'Cite sources in UK style', state: 'imported', from: 'Imported from a SKILL.md file, just now', steps: ['Find the author, title and year', 'Write the citation in UK style', 'Put it under the paragraph that uses it'], reads: 'No access of its own · asks for what it needs', v: 1 });
  mark('skills2'); toast('Imported as an untested draft. It has no access of its own.');
};

/* Teach a Skill (J9): starts on that gesture, shows it is recording, stops when you press Stop. */
LIVE.teachName = v => { S.teachName = v; };
ACT['teach-open'] = () => { closeFloating(); S.teachName = ''; S.sheet = 'teach'; };
ACT['teach-start'] = () => {
  const name = (S.teachName || '').trim(); if (!name) return;
  partsOf().teach = { name, steps: [], project: curSpace().project, sid: S.space }; S.sheet = null; mark('skills2');
  const web = curSpace().tabs.find(id => tabOf(id).host); if (web) enterTab(web);
};
ACT['teach-stop'] = () => {
  const P = partsOf(); const tc = P.teach; P.teach = null; if (!tc) return;
  if (!tc.steps.length) { toast('Nothing was recorded, so there is no draft.'); return; }
  const sk = { id: nextId('sk'), name: tc.name, state: 'draft', fresh: true, from: 'You taught it just now', steps: tc.steps, reads: 'Reads the pages you showed it · needs no Connection', v: 1 };
  if (tc.project !== 'lenses' && typeof PL === 'function') {   // Places 4: kept for this Project, or for the whole Profile
    PL().profSkills.forEach(s => { s.fresh = false; }); PL().profSkills.unshift({ ...sk, project: tc.project || null, profile: S.profile, from: `You taught it just now in ${spaceName(tc.sid)}` });
    openPlace('skills'); toast(`A draft: “${tc.name}”, for ${tc.project ? S.projects[tc.project].name : `all of ${S.profiles[S.profile].name}`}. Check the steps, then try it.`); return;
  }
  P.skills.forEach(s => { s.fresh = false; }); P.skills.push(sk);
  toLensesPart('skills'); toast(`A draft: “${tc.name}”. Check the steps, then try it.`);
};
function sheetTeach() {
  const n = (S.teachName || '').trim();
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:480px" role="dialog" aria-label="Teach a Skill">
    <h2>Teach a Skill</h2><p class="meta">For ${curSpace().project ? esc(S.projects[curSpace().project].name) : `all of ${esc(S.profiles[S.profile].name)}, in any space`}</p><p class="lead">Do the job once, the way you always do. Dunton writes down each step for you to check. Nothing is recorded until you press Start, and it stops when you press Stop.</p>
    <label class="fld"><span>What is the job?</span><input id="teachName" value="${esc(S.teachName || '')}" placeholder="For example: Find a lens maker’s mark" autocomplete="off"></label>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="teach-start" ${n ? '' : 'disabled'}>Start teaching</button></div></div></div>`;
}
/* While teaching, each tab you open and each thing you press on the page becomes a step. */
document.addEventListener('click', e => {
  const tc = S.parts && S.parts.teach; if (!tc || !e.target.closest('#win') || e.target.closest('#teachband,.menu,.sheet,.scrim,.toast')) return;
  const tabBtn = e.target.closest('[data-tab]'); const lk = e.target.closest('a.lk'); const inView = e.target.closest('#view');
  const txt = el => (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 48);
  let step = '';
  if (tabBtn) step = `Open the tab “${shortTitle(tabOf(tabBtn.dataset.tab))}”`;
  else if (lk) step = `Follow the link “${txt(lk)}”`;
  else if (inView) { const b = e.target.closest('button,a,input,label'); if (b && txt(b)) step = `Press “${txt(b)}”`; }
  if (step && tc.steps[tc.steps.length - 1] !== step && tc.steps.length < 12) tc.steps.push(step);
}, true);
hook('overlay', () => {
  const tc = S.parts && S.parts.teach; if (!tc) return '';
  return `<div class="teachband" id="teachband" role="status"><span class="rec" aria-hidden="true"></span><span class="tbname">Teaching “${esc(tc.name)}”</span><span class="meta">${plural(tc.steps.length, 'step')}</span><button class="btn small" data-act="teach-stop">Stop</button></div>`;
});

/* Save as a Skill from a receipt (J10): the Run's values become inputs. */
LIVE.ssName = v => { S.ss.name = v; };
LIVE.ssOrders = v => { S.ss.orders = v; };
ACT['skill-save-open'] = () => { S.ss = { name: 'Compare lens orders 1–6', orders: '1–6' }; S.sheet = 'saveskill'; };
ACT['ss-go'] = () => {
  const ss = S.ss; const name = ss.name.trim(); if (!name) return; const P = partsOf();
  P.skills.forEach(s => { s.fresh = false; });
  P.skills.push({ id: nextId('sk'), name, state: ss.tried ? 'tried' : 'draft', uses: ss.tried ? 1 : 0, fresh: !ss.tried, from: 'Saved from a Run’s receipt, just now', steps: ['Open each lens-order page you kept', 'Read the focal length and size', 'Make a table, citing each page'], reads: `Inputs: lens orders ${ss.orders} · kept pages only · needs no Connection`, v: 1 });
  S.sheet = null; S.proj.panel = 'skills'; mark('saveskill');
  toast(ss.tried ? `Saved as a Skill “${name}”. It shows under Skills.` : `Saved “${name}” as a draft. Try it once before a Run uses it.`);
};
function sheetSaveSkill() {
  const ss = S.ss;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:520px" role="dialog" aria-label="Save as a Skill">
    <h2>Save as a Skill</h2><p class="lead">From the Run “Compare lens orders 1–6”, yesterday. The specific values in the Run become inputs.</p>
    <label class="fld"><span>Name</span><input id="ssName" value="${esc(ss.name)}" autocomplete="off"></label>
    <p class="flab">Inputs</p>
    <div class="ssin"><label class="fld"><span>Lens orders</span><input id="ssOrders" value="${esc(ss.orders)}" autocomplete="off"></label><p class="meta">Was 1–6 in the Run.</p></div>
    <div class="ssin"><div class="fld"><span>Pages</span><p class="ssfix">The pages you kept in this Project</p></div></div>
    <p class="flab">Steps</p><ol class="ssteps"><li>Open each lens-order page you kept</li><li>Read the focal length and size</li><li>Make a table, citing each page</li></ol>
    <div class="trybox">${ss.trying ? '<span>Trying it on this tab… reading kept page 3 of 6</span>' : ss.tried ? `<span>Tried once on this tab: 6 rows, the same as the Run.</span>`
      : ss.tryNeeds ? `<span>Trying starts a Run on this tab. Runs are off. Turn on Agent Runs in Settings. <button class="link" data-act="open-settings-runs">Open Settings</button></span>`
      : '<span>Try it once before you rely on it.</span>'}<button class="btn small" data-act="skill-try" data-ss="1" ${ss.trying || ss.tried ? 'disabled' : ''}>Try on this tab</button></div>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="ss-go" ${ss.name.trim() ? '' : 'disabled'}>Save Skill</button></div>
    <p class="small">${ss.tried ? 'It saves as tried.' : 'Until you try it, it saves as “Draft · not tried yet”.'}</p></div></div>`;
}
/* Library lists the Skills behind their chip (L7). */
function skillsForLibrary() {
  return partsOf().skills.map(s => ({ t: s.name, kind: 'Skill', chip: 'Skills', space: 'Lighthouse lenses', from: s.state === 'tried' ? `used ${plural(s.uses, 'time')}` : 'a draft', when: '', profile: 'personal' }));
}

/* ---------------- Connections (J12, J13) ---------------- */
const SIGNED_IN = [['archive.maritime-museum.example', 'Museum archive'], ['lots.auction-house.example', 'Auction listings'], ['lumen-encyclopedia.example', 'Lumen'], ['drawings.example', 'Drawings'], ['mail.example', 'Mail']];
LIVE.ckName = v => { partsOf().key.name = v; };
LIVE.ckKey = v => { partsOf().key.key = v; };
LIVE.ckUrl = v => { partsOf().key.url = v; };
ACT['conn-add'] = () => { const P = partsOf(); P.adding = 'pick'; P.conn = null; P.key = { name: '', key: '', url: '' }; mark('conns2'); };
ACT['conn-add-cancel'] = () => { partsOf().adding = null; };
ACT['conn-open'] = el => { const P = partsOf(); P.conn = P.conn === el.dataset.i ? null : el.dataset.i; };
ACT['conn-site'] = el => {
  const P = partsOf(); const [host, name] = SIGNED_IN.find(x => x[0] === el.dataset.h);
  P.conns.push({ id: nextId('cn'), name, host, via: 'signin', note: 'read only · added just now', used: 'No Run uses it now' });
  P.adding = null; mark('conns2'); toast(`Added ${name}, read only. A Run can use it only when you start that Run.`);
};
ACT['conn-key'] = () => {
  const P = partsOf(); const k = P.key; if (!k.name.trim() || !(k.key.trim() || k.url.trim())) return;
  P.conns.push({ id: nextId('cn'), name: k.name.trim(), via: 'key', note: `${k.url.trim() ? 'Server added' : 'Key added'} today · asks each time`, used: 'No Run uses it now' });
  P.adding = null; mark('conns2'); toast(`Added ${k.name.trim()}. It asks each time a Run wants it.`);
};
ACT['conn-remove'] = el => {
  const P = partsOf(); const i = P.conns.findIndex(c => c.id === el.dataset.i); const [c] = P.conns.splice(i, 1); P.conn = null; S.connUndo = { c, i };
  toast(c.via === 'signin' ? `Removed from Lighthouse lenses. Your sign-in to ${c.host} stays in ${S.profiles[S.profile].name}.` : `Removed from Lighthouse lenses. The key is deleted from this Project.`, { act: 'conn-undo', label: 'Undo' });
};
ACT['conn-undo'] = () => { const u = S.connUndo; if (u) partsOf().conns.splice(u.i, 0, u.c); S.connUndo = null; S.toast = null; };
function connCard(c) {
  const P = partsOf(); const open = P.conn === c.id;
  return `<div class="card conn${open ? ' open' : ''}"><button class="cardh" data-act="conn-open" data-i="${c.id}" aria-expanded="${open}"><b>${esc(c.name)}</b>${c.via === 'signin' ? '<span class="state">You’re signed in</span>' : ''}<span class="chev">${open ? '⌄' : '›'}</span></button>
    <p class="meta" style="margin-top:4px">${c.host ? esc(c.host) + ' · ' : ''}${esc(c.note)}</p>
    ${open ? `<ol style="list-style:none;margin-left:0"><li>Lent to one Run at a time, then taken back</li><li>Shows you the exact rows on this Mac before anything is kept</li><li>Never fills in or sends a form</li></ol>
      <p class="meta">${esc(c.used)}</p>
      <div class="acts"><button class="btn small danger" data-act="conn-remove" data-i="${c.id}">Remove from this Project</button></div>
      <p class="small">${c.via === 'signin' ? `Your sign-in to ${esc(c.host)} stays in the ${esc(S.profiles[S.profile].name)} Profile.` : 'The key is deleted from this Project.'}</p>` : ''}</div>`;
}
function connsPanel() {
  const P = partsOf();
  if (P.adding) {
    const k = P.key; const have = new Set(P.conns.map(c => c.host));
    return `<div class="box"><p class="ptitle">Add a Connection</p><p class="psub">Two ways. You pick the site first; a Run can never propose one.</p>
      <div class="lab">Through your sign-in</div><p class="meta">Sites you are signed in to in ${esc(S.profiles[S.profile].name)}:</p>
      <div class="sitepick">${SIGNED_IN.map(([h, n]) => `<button class="mi" data-act="${have.has(h) ? 'noop' : 'conn-site'}" data-h="${h}" ${have.has(h) ? 'aria-disabled="true"' : ''}><span class="two"><span>${esc(n)}</span><small>${esc(h)}</small></span><span class="k">${have.has(h) ? 'Added' : 'Add · read only'}</span></button>`).join('')}</div>
      <div class="lab">Through a key</div>
      <label class="fld"><span>Service</span><input id="ckName" value="${esc(k.name)}" placeholder="For example: Citeshelf" autocomplete="off"></label>
      <div class="fgrid"><label class="fld"><span>Paste an API key</span><input id="ckKey" value="${esc(k.key)}" placeholder="sk-…" autocomplete="off"></label>
        <label class="fld"><span>Or add an MCP server</span><input id="ckUrl" value="${esc(k.url)}" placeholder="https://…" autocomplete="off"></label></div>
      <div class="acts"><button class="btn small primary" data-act="conn-key" ${k.name.trim() && (k.key.trim() || k.url.trim()) ? '' : 'disabled'}>Add with this key</button><button class="btn small" data-act="conn-add-cancel">Cancel</button></div>
      <p class="small">A key stays on this Mac. A Connection asks each time unless you tell it not to.</p></div>`;
  }
  const signin = P.conns.filter(c => c.via === 'signin'); const keys = P.conns.filter(c => c.via === 'key');
  return `<div class="box"><p class="ptitle">Connections</p><p class="psub">Where a job can reach, if you allow it.</p>
    ${signin.length ? `<div class="lab">Through your sign-in</div>${signin.map(connCard).join('')}` : ''}
    ${keys.length ? `<div class="lab">Through a key</div>${keys.map(connCard).join('')}` : ''}
    ${!P.conns.length ? '<p class="meta">No Connections. Runs here read only what you kept.</p>' : ''}
    <div class="acts"><button class="btn small" data-act="conn-add">${IC.plus} Add a Connection</button></div>
    <p class="small">A Connection does nothing on its own. Only a Run you start uses it.</p></div>`;
}

/* ---------------- Chats (J6; “Chats” replaced “Questions you asked”, LOG 11-04) ---------------- */
ACT['q-open'] = el => { const P = partsOf(); P.qOpen = P.qOpen === el.dataset.q ? null : el.dataset.q; mark('kepts'); };
function questionsPanel() {
  const P = partsOf(); const back = typeof chatsOf === 'function' ? chatsOf('lenses').filter(c => c.runChat) : [];
  return `<div class="box"><p class="ptitle">Chats</p><p class="psub">Answered only from what this Project kept, with sources. Runs come back here too. <button class="link" data-act="place-go" data-p="chats">All chats</button></p>
    ${back.map(c => `<div class="card"><button class="cardh" data-act="chat-open" data-c="${esc(c.id)}"><b>${esc(c.q)}</b>${c.unread ? '<span class="state run">Unread</span>' : ''}<span class="chev">›</span></button><p class="meta">A Run that came back · ${esc(c.when)}</p></div>`).join('')}
    ${P.qs.map(x => { const open = P.qOpen === x.q; return `<div class="card"><button class="cardh" data-act="q-open" data-q="${esc(x.q)}" aria-expanded="${open}"><b>${esc(x.q)}</b><span class="chev">${open ? '⌄' : '›'}</span></button><p class="meta">${x.when}</p>
      ${open ? `<div class="ans" style="margin-top:8px">${x.a.map((s, i) => `<p>· ${esc(s)} <button class="cite">${i + 1}</button></p>`).join('')}</div>
        <div class="srcs">${x.src.map((s, i) => `<div class="src"><span class="cite">${i + 1}</span>${esc(s)}</div>`).join('')}</div>` : ''}</div>`; }).join('')}
    <p class="small">Ask a new one from the address bar.</p></div>`;
}

/* ---------------- Runs: runsPanel() is in more/runs.js. Save as a Skill (J10) stays above. ---------------- */

/* ---------------- Sheets, keys, guide ---------------- */
hook('sheet', () => ({ files: sheetFiles, 'kept-view': sheetKeptView, teach: sheetTeach, saveskill: sheetSaveSkill }[S.sheet] || (() => ''))());
hook('key', e => {
  if (e.key === 'Enter' && e.target.id === 'teachName') { e.preventDefault(); ACT['teach-start'](); render(); return true; }
  if (e.key === 'Escape' && S.proj && S.proj.q != null && e.target.id === 'projq') { S.proj.q = null; render(); return true; }
  return false;
});
const G_PJ = 'Projects';
STEPS.push(
  { id: 'instr', g: G_PJ, t: 'Edit the Instructions', s: 'On the Project page, press Edit beside Instructions: one rule per line. Adopt or dismiss a proposal.', go: () => { prep('project'); } },
  { id: 'kepts', g: G_PJ, t: 'Open what the Project kept', s: 'Click a kept row, or “Search all 14 pages…” (only this Project). Then “Chats”.', go: () => { prep('project'); } },
  { id: 'skills2', g: G_PJ, t: 'Edit, teach or import a Skill', s: 'Skills › Edit the steps. Or Teach a Skill: do the job on a tab, then Stop.', go: () => { prep('project'); S.proj.panel = 'skills'; } },
  { id: 'saveskill', g: G_PJ, t: 'Save a Run as a Skill', s: 'Runs › the recorded Run › Save as a Skill. Its values become inputs.', go: () => { prep('project'); S.proj.panel = 'runs'; } },
  { id: 'conns2', g: G_PJ, t: 'Add or remove a Connection', s: 'Connections › Add a Connection: pick a site you are signed in to, or add a key. Open one to remove it.', go: () => { prep('project'); S.proj.panel = 'conns'; } },
);
