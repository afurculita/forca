'use strict';
/* ------------------------------------------------------------------ *
 * ⌘K, the palette (X1, R12), and Keep (J4, L8): keep a page, a note,   *
 * a decision. Also the shortcuts ⌘D, ⌘J and ⌘T.                        *
 * Needs more/spaces.js first (LIVE, addNewTab).                        *
 * ------------------------------------------------------------------ */

/* ---------------- Keep ---------------- */
const keptHere = t => S.kept.some(x => x.tabId === t.id && x.project === curSpace().project);
/* The first keep in a Profile also offers a quiet Library link (ADR-0025 amendment). */
function keptReceipt(pr) {
  const p = S.profiles[S.profile]; const first = !p.keptOnce; p.keptOnce = true;
  toast(`Kept in ${pr.name}.`, first && libOn() ? [{ act: 'keep-undo', label: 'Undo' }, { act: 'lib-open', label: 'Open Library' }] : { act: 'keep-undo', label: 'Undo' });
}
ACT['keep-page'] = el => {
  const t = (el && el.dataset && el.dataset.t && tabOf(el.dataset.t)) || cur();   // a tab card or a list row names its tab
  closeFloating(); S.pal = null; const pr = curProject();
  if (!t.host) { toast('There is no page here to keep.'); return; }
  if (!pr) { toast(`${curSpace().name} is a plain space. It keeps nothing.`, { act: 'make-keep', label: 'Make it a Project and keep this page' }); return; }   // item 5
  if (keptHere(t)) { toast(`Already kept in ${pr.name}.`); return; }
  S.kept.unshift({ t: t.title, kind: 'Page', chip: 'Pages', space: spaceName(S.space), from: t.host, when: 'just now', profile: S.profile, tabId: t.id, project: curSpace().project });
  pr.pages++; mark('keep'); keptReceipt(pr);
};
ACT['keep-undo'] = () => {
  const x = S.kept.shift(); if (!x) return; const pr = S.projects[x.project];
  if (pr) { if (x.kind === 'Page') pr.pages--; else if (x.kind === 'Note') pr.notes--; else pr.decisions--; }
  S.toast = null;
};
LIVE.noteText = v => { S.note.text = v; };
ACT['keep-note'] = el => { closeFloating(); S.pal = null; if (!curProject()) { ACT['keep-page'](); return; } S.note = { kind: el.dataset.k || 'Note', text: '' }; S.sheet = 'note'; };
ACT['note-go'] = () => {
  const pr = curProject(); const text = S.note.text.trim(); if (!text || !pr) return;
  const isNote = S.note.kind === 'Note';
  S.kept.unshift({ t: text, kind: S.note.kind, chip: 'Notes & decisions', space: spaceName(S.space), from: isNote ? 'Your note' : 'Your decision', when: 'just now', profile: S.profile, project: curSpace().project });
  if (isNote) pr.notes++; else pr.decisions++;
  S.sheet = null; mark('keep'); keptReceipt(pr);
};
hook('sheet', () => {
  if (S.sheet !== 'note') return '';
  const isNote = S.note.kind === 'Note'; const pr = curProject();
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:480px" role="dialog" aria-label="${isNote ? 'New note' : 'Note a decision'}">
    <h2>${isNote ? 'New note' : 'Note a decision'}</h2>
    <p class="lead">${isNote ? `Kept in ${esc(pr.name)}. Answers and Runs here can use it.` : `Kept in ${esc(pr.name)}. Answers and Runs here follow what you decided.`}</p>
    <textarea id="noteText" class="ftext" rows="4" placeholder="${isNote ? 'Write a note' : 'What did you decide?'}">${esc(S.note.text)}</textarea>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="note-go" ${S.note.text.trim() ? '' : 'disabled'}>${isNote ? 'Keep note' : 'Keep decision'}</button></div></div></div>`;
});
/* “Keep this page” in the lock menu is a row of the one page-actions list (more/pageactions.js). */

/* ---------------- The palette ---------------- */
/* Every row: id, title, one sentence, the need words it answers to, what it does, and whether it shows with no typing.
 * A row that cannot act here is `off`: it still shows when asked for, with its reason (s) and `way`, the button that is
 * the way there (item 5, K4). */
const projectProfile = pid => { const sid = Object.keys(S.spaces).find(id => S.spaces[id].project === pid); return sid ? S.spaces[sid].profile : (S.projects[pid].profile || 'personal'); };
function askRow() {
  const why = !KITS[S.kit].asks ? (S.kit === 'banking' ? ['Answers are off in this space: it uses the Banking kit.', { act: 'open-setup', label: 'Set up this space…' }] : ['This space keeps nothing, so there is nothing to ask.', { act: 'make-project', label: 'Make this a Project…' }])
    : S.answers === 'off' ? [`Answers are off for the ${S.profiles[S.profile].name} Profile, so Ask is not in the address bar.`, { act: 'open-settings-answers', label: 'Open Settings' }]
    : ((curSpace().sec || {}).noAnswers) ? ['This space is set to “No answers here”.', { act: 'open-setup', label: 'Set up this space…' }]
    : !ansOn('ask') ? ['Ask this space is off in Settings › Answers.', { act: 'open-settings-answers', label: 'Open Settings' }] : null;
  return { id: 'ask', t: 'Ask this space', s: why ? why[0] : 'Type a question in the address bar', w: 'ask question answer answers why how what', act: 'pal-ask', off: !!why, way: why && why[1] };
}
function paletteRows() {
  const pr = curProject(); const sp = curSpace(); const inLenses = sp.project === 'lenses';
  const lensesSpace = spacesOf(S.profile).find(id => S.spaces[id].project === 'lenses');
  const plain = { act: 'make-project', label: 'Make this a Project…' };
  const rows = [
    libOn() ? { id: 'lib', t: 'Library', s: 'Everything you kept in this Profile, in one place', w: 'library find search kept saved all everything', act: 'lib-open', rest: true }
      : { id: 'lib', t: 'Library', s: 'Library is off for this Profile.', w: 'library find search kept saved all everything', act: 'lib-open', off: true, way: { act: 'open-settings-general', label: 'Open Settings' } },
    pr ? { id: 'projpage', t: 'Project page', s: `What “${pr.name}” keeps, its Skills and its Runs`, w: 'project page remember memory knowledge', k: '⌘J', act: 'go-project', rest: true }
       : { id: 'make', t: 'Make this a Project…', s: 'Give this work its own memory, kept and searchable', w: 'make project remember memory goal research keep organise these tabs', act: 'make-project', rest: true },
    { id: 'setup', t: 'Set up this space…', s: 'What it keeps, its kit and how safe it is', w: 'set up setup kit simple less clutter quiet research banking security safe', act: sp.parent ? 'open-subsetup' : 'open-setup', rest: true },
    askRow(),
    // In a plain space a Skill is kept for the whole Profile (Places 4), so the row names the Profile.
    !pr ? { id: 'teach', t: 'Teach a Skill', s: `For all of ${S.profiles[S.profile].name}: do a job once, and check the steps`, w: 'teach skill steps repeat again same way', act: 'teach-open', rest: true }
      : { id: 'teach', t: 'Teach a Skill', s: inLenses ? 'Do a job once; Dunton writes the steps down for you to check' : 'In Lighthouse lenses: do a job once, and check the steps', w: 'teach skill steps repeat again same way', act: 'pal-teach', rest: true, off: !lensesSpace, way: plain },
    { id: 'tracker', t: 'Make a tracker', s: inLenses ? 'A table from a Run that stays up to date' : 'In Lighthouse lenses: a table from a Run that stays up to date', w: 'make tracker table track compare list', act: 'pal-tracker', rest: true, off: !lensesSpace, way: plain },
    pr ? { id: 'keep', t: 'Keep this page', s: `Keep it in ${pr.name}’s Knowledge`, w: 'keep save bookmark remember page these tabs', k: '⌘D', act: 'keep-page', rest: true }
       : { id: 'keep', t: 'Keep this page', s: `${sp.name} is a plain space. It keeps nothing.`, w: 'keep save bookmark remember page these tabs', k: '⌘D', act: 'keep-page', off: !!cur().host, way: { act: 'make-keep', label: 'Make it a Project and keep this page' } },
    { id: 'note', t: 'New note', s: pr ? `A note ${pr.name} keeps` : 'Notes live in a Project.', w: 'new note write jot', act: 'keep-note', data: { k: 'Note' }, off: !pr, way: plain },
    { id: 'decision', t: 'Note a decision', s: pr ? 'Write down what you decided, so answers follow it' : 'Decisions live in a Project.', w: 'note decision decide decided', act: 'keep-note', data: { k: 'Decision' }, off: !pr, way: plain },
    { id: 'schedule', t: 'Schedule a Run', s: S.agentRuns ? 'Run a Skill on a schedule, like Mondays 9:00' : 'Scheduled Runs are off. Turn on Agent Runs in Settings.', w: 'schedule every weekly daily monday later automatic watch run', act: 'pal-schedule', off: !S.agentRuns,
      way: { act: 'pal-open-runs', label: 'Open Settings' } },   // R12: reached on purpose, so it explains itself
    ...(typeof morePaletteRows === 'function' ? morePaletteRows() : []),
    { id: 'settings', t: 'Settings', s: `What Dunton brings to the ${S.profiles[S.profile].name} Profile`, w: 'settings preferences options answers agent runs layout colour pins kits', k: '⌘,', act: 'open-settings' },
    { id: 'newspace', t: 'New space', s: 'A space keeps its own tabs and its own setup', w: 'new space create', k: '⌃⇧N', act: 'new-space' },
    { id: 'allspaces', t: 'All spaces', s: 'Every space of every Profile, as cards with pictures', w: 'all spaces overview switch go move reorder projects', k: '⌘⇧\\', act: 'all-spaces', rest: true },
    { id: 'newtab', t: 'New tab', s: 'Open a new tab in this space', w: 'new tab open', k: '⌘T', act: 'new-tab' },
    ...spacesOf(S.profile).filter(id => id !== S.space).map(id => ({ id: `go-${id}`, t: `Go to ${spaceName(id)}`, s: `${plural(S.spaces[id].tabs.length, 'tab')} · ${S.profiles[S.profile].name}`, w: `go switch space ${spaceName(id)}`, act: 'go-space', data: { s: id } })),
    // Projects by name (item 1): its page when a space holds it; Library › Projects when none does.
    ...Object.keys(S.projects).filter(pid => projectProfile(pid) === S.profile).map(pid => {
      const p = S.projects[pid]; const sid = spacesOf(S.profile).find(id => S.spaces[id].project === pid);
      return { id: `pr-${pid}`, t: p.name, s: sid ? `Project page · in ${spaceName(sid)}` : 'A Project in no space · Library › Projects', w: `project page ${p.name}`, act: sid ? 'pal-project' : 'pal-lib-projects', data: { p: pid } };
    }),
    ...Object.keys(S.profiles).filter(pid => pid !== S.profile).map(pid => ({ id: `pf-${pid}`, t: `Switch to ${S.profiles[pid].name}`, s: 'Another Profile: its own spaces, sign-ins and Library', w: `switch profile ${S.profiles[pid].name}`, act: 'go-profile', data: { p: pid } })),
  ].map(r => r.off && !r.way && r.card ? { ...r, s: r.card, way: { act: 'pal-open-runs', label: 'Open Settings' } } : r);
  const q = (S.pal.q || '').trim().toLowerCase();
  if (!q) return rows.filter(r => r.rest);
  const words = r => (r.t + ' ' + r.w).toLowerCase().split(/[^a-z0-9⌘]+/);
  return rows.filter(r => q.split(/\s+/).every(tok => words(r).some(w => w.startsWith(tok))));
}
ACT['pal-ask'] = () => { S.pal = null; closeFloating(); S.addr = { focus: true, text: '' }; };
ACT['pal-project'] = el => { const pid = el.dataset.p; const sid = spacesOf(S.profile).find(id => S.spaces[id].project === pid); if (!sid) return; if (sid !== S.space) switchSpace(sid); openProjectPage(); };
ACT['pal-lib-projects'] = () => { ACT['lib-open'](); S.lib.chip = 'Projects'; };
LIVE.palq = v => { S.pal.q = v; S.pal.i = 0; };
ACT['pal-open'] = () => { closeFloating(); S.pal = { q: '', i: 0 }; };
ACT['pal-close'] = () => { S.pal = null; };
ACT['pal-run'] = el => {
  const r = paletteRows().find(x => x.id === el.dataset.id); if (!r) return;
  if (r.off) { if (r.way && ACT[r.way.act]) { S.pal = null; ACT[r.way.act]({ dataset: {} }); } return; }
  S.pal = null; mark('palette'); ACT[r.act]({ dataset: r.data || {} });
};
/* Teach a Skill and Make a tracker live on the Lighthouse lenses Project page. */
function toLensesPart(panel) {
  if (curSpace().project !== 'lenses') { const id = spacesOf(S.profile).find(x => S.spaces[x].project === 'lenses'); if (!id) return; switchSpace(id); }
  openProjectPage(); S.proj.panel = panel; mark('project');
}
ACT['pal-teach'] = () => toLensesPart('skills');
ACT['pal-tracker'] = () => toLensesPart('runs');
ACT['pal-schedule'] = () => toLensesPart('runs');
hook('overlay', () => {
  if (!S.pal) return '';
  const rows = paletteRows(); const i = Math.min(S.pal.i, Math.max(0, rows.length - 1));
  const row = (r, n) => r.off
    ? `<div class="mi off${n === i ? ' hi' : ''}" role="option" aria-selected="${n === i}" aria-disabled="true" id="pal-${esc(r.id)}"><span class="two"><span>${esc(r.t)}</span><small>${esc(r.s)}</small></span>${r.way ? `<button class="btn small" data-act="pal-run" data-id="${esc(r.id)}">${esc(r.way.label)}</button>` : ''}</div>`
    : `<button class="mi${n === i ? ' hi' : ''}" role="option" aria-selected="${n === i}" data-act="pal-run" data-id="${esc(r.id)}"><span class="two"><span>${esc(r.t)}</span><small>${esc(r.s)}</small></span>${r.k ? `<span class="k">${r.k}</span>` : ''}</button>`;
  return `<div class="palscrim" data-act="pal-close"></div><div class="pal" role="dialog" aria-label="Find anything">
    <div class="palin">${IC.search}<input id="palq" value="${esc(S.pal.q)}" placeholder="A page, a space, or something to do…" autocomplete="off" aria-label="Find anything"><span class="k">esc</span></div>
    <div class="pallist" role="listbox">${rows.length ? rows.map(row).join('')
      : `<p class="meta" style="padding:10px">Nothing matches “${esc(S.pal.q)}”. Try fewer words.</p>`}</div>
    <p class="palfoot">${esc(spaceLabel())} · ↑↓ to choose · ↵ to open</p></div>`;
});
hook('after', () => { if (S.pal) { const el = $('#palq'); if (el && document.activeElement !== el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } } });

/* ---------------- Shortcuts ---------------- */
hook('key', e => {
  const cmd = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
  if (S.pal) {
    const rows = paletteRows();
    if (e.key === 'Escape' || (cmd && k === 'k')) { e.preventDefault(); S.pal = null; render(); return true; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.pal.i = Math.max(0, Math.min(rows.length - 1, S.pal.i + (e.key === 'ArrowDown' ? 1 : -1))); render(); return true; }
    if (e.key === 'Enter') { e.preventDefault(); const r = rows[Math.min(S.pal.i, rows.length - 1)]; if (r) ACT['pal-run']({ dataset: { id: r.id } }); render(); return true; }
    return false;
  }
  if (!cmd || e.shiftKey || e.altKey) return false;
  if (k === 'k') { e.preventDefault(); ACT['pal-open'](); render(); return true; }
  if (k === 'd') { e.preventDefault(); ACT['keep-page'](); render(); return true; }
  if (k === 'j') { e.preventDefault(); if (!openProjectPage()) toast(`${curSpace().name} is a plain space. It has no Project page.`, { act: 'make-project', label: 'Make it a Project…' }); render(); return true; }   // item 5: says why
  if (k === 't') { e.preventDefault(); ACT['new-tab'](); render(); return true; }
  return false;
});

STEPS.push(
  { id: 'palette', g: 'New tab and ⌘K', t: 'Find anything (⌘K)', s: 'In General, press ⌘K (Ctrl K). Type “remember”, “simple”, “ask” or “schedule”: a row that cannot act here says why, with the way there.', go: () => { prep('g-fresnel'); S.pal = { q: '', i: 0 }; } },
  { id: 'keep', g: 'New tab and ⌘K', t: 'Keep a page', s: 'Click the lock, then “Keep this page” (or ⌘D). The first keep shows a Library link.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'site'; } },
);
