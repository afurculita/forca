'use strict';
/* ------------------------------------------------------------------ *
 * Spaces and Profiles: the space-label menu, Make this a Project,      *
 * New space, a sub-space that follows its parent, Rename, Stop          *
 * remembering, Archive and Delete, Profiles (switch, create at sign-in),*
 * Banking as its own Profile, Lock when away.                           *
 * Uses the hooks and helpers in index.html (see "Hooks").               *
 * ------------------------------------------------------------------ */

/* Text fields that redraw as you type: element id → (value) => void. The caret is kept,
 * unless the handler returns false (it sent the typing somewhere else).
 * The other more/ files use it too. */
const LIVE = {};
function liveRedraw(e) {
  const fn = LIVE[e.target.id]; if (!fn) return;
  const id = e.target.id; const pos = e.target.selectionStart;
  if (fn(e.target.value) === false) { render(); return; }   // false: the handler moved the focus itself
  render();
  const el = document.getElementById(id);
  if (el && el.tagName !== 'SELECT') { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) { /* not a text field */ } }
}
document.addEventListener('input', e => { if (e.target.tagName !== 'SELECT') liveRedraw(e); });
document.addEventListener('change', e => { if (e.target.tagName === 'SELECT') liveRedraw(e); });

let newIds = 0;
const nextId = prefix => `${prefix}${++newIds}`;
const shortTitle = t => t.title.split(' — ')[0].replace(/ \(PDF\)$/, '').replace(/…$/, '');
/* A New tab page, as a tab of the given space. */
function addNewTab(sid, extra = {}) {
  const id = nextId('nt'); TABS.push({ id, page: 'newtab', title: 'New tab', host: null, path: null, fav: '+', favBg: '#9A8B78', ...extra });
  S.spaces[sid].tabs.push(id); return id;
}
const projectNameTaken = name => Object.values(S.projects).some(p => p.name.toLowerCase() === name.trim().toLowerCase());

/* ---------------- The space-label menu ---------------- */
function spaceRow(id) {
  const sp = S.spaces[id]; const on = id === S.space; const n = sp.tabs.length;
  return `<button class="mi sprow${on ? ' cur' : ''}" data-act="go-space" data-s="${id}" ${on ? 'aria-current="true"' : ''}>
    <span class="tick">${on ? '✓' : ''}</span><span class="nm${sp.parent ? ' sub' : ''}">${sp.project ? '<i class="pdot"></i>' : ''}${esc(spaceName(id))}</span><span class="cnt">${plural(n, 'tab')}</span></button>`;
}
/* Profiles, as rows. A group (like “Clients”) gets a heading only when it holds two or more (item 17). */
function profileRows() {
  const ids = Object.keys(S.profiles);
  const row = pid => { const p = S.profiles[pid]; const on = pid === S.profile; const n = spacesOf(pid).length;
    return `<button class="mi sprow${on ? ' cur' : ''}" role="menuitemradio" aria-checked="${on}" data-act="go-profile" data-p="${pid}"><span class="tick">${on ? '✓' : ''}</span><span class="nm">${esc(p.name)}</span><span class="cnt">${plural(n, 'space')}</span></button>`; };
  const groups = [...new Set(ids.map(pid => S.profiles[pid].group).filter(Boolean))].filter(g => ids.filter(pid => S.profiles[pid].group === g).length > 1);
  const loose = ids.filter(pid => !groups.includes(S.profiles[pid].group)).map(row).join('');
  return loose + groups.map(g => `<h3>${esc(g)}</h3>` + ids.filter(pid => S.profiles[pid].group === g).map(row).join('')).join('');
}
/* Where the space menu and Profiles open: under the label; in Sidebar only, beside the column (item 8). */
function labelMenuAt(id, w) {
  if (S.layout !== 'sidebar') return menuAt(id, 0, w);
  const win = $('#win').getBoundingClientRect(); const col = $('#frame .col.sb'); const el = document.getElementById(id);
  if (!col || !el) return menuAt(id, 0, w);
  const c = col.getBoundingClientRect(); const r = el.getBoundingClientRect();
  const left = Math.min(c.right - win.left + 8, win.width - w - 8);
  return `left:${Math.max(8, left)}px;top:${Math.max(8, r.top - win.top)}px;right:auto`;
}
/* The space menu lists this space, its sub-spaces and three recent ones; “All spaces…” has the rest. */
function shownSpaces() {
  const mine = spacesOf(S.profile);
  const subs = mine.filter(id => S.spaces[id].parent === S.space);
  const others = mine.filter(id => id !== S.space && !subs.includes(id));
  const recent = [...(S.recent || []).filter(id => others.includes(id)), ...others].filter((id, i, a) => a.indexOf(id) === i).slice(0, 3);   // recent first, then the rest
  return [S.space, ...subs, ...recent];
}
hook('menu', () => {
  if (S.menu !== 'space') return '';
  const sp = curSpace(); const pr = curProject();
  const first = pr
    ? `<button class="mi" role="menuitem" data-act="go-project">${IC.home}<span class="two"><span>Project page</span><small>What “${esc(pr.name)}” keeps</small></span><span class="k">⌘J</span></button>`
    : `<button class="mi" role="menuitem" data-act="make-project">${IC.knowledge}<span class="two">${typeof makeRowWords === 'function' ? makeRowWords() : '<span>Make this a Project…</span><small>Give this work its own memory</small>'}</span></button>`;
  const shown = shownSpaces();
  return `<div class="menu spmenu" style="${labelMenuAt('spacebtn', 320)}" id="spacemenu" role="menu" aria-label="${esc(spaceLabel())}">
    <h3>${esc(spaceLabel())}</h3>
    ${first}
    <button class="mi" role="menuitem" data-act="${sp.parent ? 'open-subsetup' : 'open-setup'}">${IC.kit}<span class="two"><span>Set up this space…</span><small>${pr ? 'What it keeps, its kit, its security' : 'Pick a kit'}</small></span></button>
    ${libOn() ? `<button class="mi" role="menuitem" data-act="lib-open">${IC.library}<span>Library</span></button>` : ''}
    ${drawHooks('spaceMenu')}
    <div class="hr"></div><h3>Spaces</h3>
    ${shown.map(spaceRow).join('')}
    <button class="mi sprow" role="menuitem" data-act="all-spaces"><span class="tick"></span><span class="nm">All spaces…</span><span class="k">⌘⇧\\</span></button>
    <button class="mi" role="menuitem" data-act="new-space">${IC.plus}<span>New space</span><span class="k">⌃⇧N</span></button>
    <button class="mi" role="menuitem" data-act="rename-space"><span class="tick"></span><span>Rename this space…</span></button>
    ${pr ? `<button class="mi" role="menuitem" data-act="stop-remember"><span class="tick"></span><span>Make this a plain space…</span></button>` : ''}
  </div>`;
});
hook('menu', () => {
  if (S.menu !== 'profiles') return '';
  return `<div class="menu spmenu" style="${labelMenuAt('pfbtn', 310)}" id="pfmenu" role="menu" aria-label="Profiles">
    <h3>Profiles</h3>${profileRows()}
    <p class="meta" style="padding:6px 10px 8px">Each Profile has its own sign-ins, history, spaces and Library.</p></div>`;
});
Object.assign(ACT, {
  'go-space': el => { closeFloating(); switchSpace(el.dataset.s); mark('spaces'); },
  'go-profile': el => { closeFloating(); const p = S.profiles[el.dataset.p]; const last = p.last && S.spaces[p.last] && S.spaces[p.last].profile === el.dataset.p ? p.last : spacesOf(el.dataset.p)[0]; switchSpace(last); mark('profiles'); },
  'rename-space': () => { closeFloating(); S.renaming = true; },
  // 'all-spaces' opens All spaces, the cards (more/switching.js).
});

/* ---------------- Rename this space (in place) ---------------- */
function endRename(save) {
  if (!S.renaming) return; const el = $('#renameIn'); const v = el ? el.value.trim() : '';
  S.renaming = false; if (save && v) curSpace().name = v;
}
hook('after', () => { if (S.renaming) { const el = $('#renameIn'); if (el && document.activeElement !== el) { el.focus(); el.select(); } } });
document.addEventListener('focusout', e => { if (e.target.id === 'renameIn' && S.renaming) { endRename(true); render(); } });
hook('key', e => {
  if (e.target.id === 'renameIn' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); endRename(e.key === 'Enter'); render(); return true; }
  return false;
});

/* ---------------- Make this a Project (S4, S5) ---------------- */
LIVE.mkName = v => { S.mk.name = v; };
ACT['make-project'] = () => { closeFloating(); S.side = null; S.sheet = 'make-project'; S.mk = { name: '' }; };
ACT['mk-go'] = () => {
  const name = S.mk.name.trim(); if (!name || projectNameTaken(name)) return;
  const sp = curSpace(); const pid = nextId('pr'); const tabId = `pp-${pid}`;
  TABS.push({ id: tabId, page: 'project-page', title: name, host: null, path: null, fav: '●', favBg: '#E4599B' });
  S.mkUndo = { sid: S.space, name: sp.name, kit: S.kit, pid };
  S.projects[pid] = { name, pages: 0, notes: 0, decisions: 0, tab: tabId };
  sp.name = name; sp.project = pid; sp.kit = 'research'; S.kit = 'research'; S.sheet = null; mark('makeproj');
  const kt = S.mk.keep && tabOf(S.mk.keep);   // ⌘D in a plain space: making the Project finishes the Keep
  if (kt && kt.host) { S.kept.unshift({ t: kt.title, kind: 'Page', chip: 'Pages', space: spaceName(S.space), from: kt.host, when: 'just now', profile: S.profile, tabId: kt.id, project: pid }); S.projects[pid].pages++; mark('keep'); }
  toast(kt && kt.host ? `This space is now the Project “${name}”, and it kept this page. Its page opens with ⌘J.` : `This space is now the Project “${name}”. Its page opens with ⌘J.`, { act: 'mk-undo', label: 'Undo' });
};
ACT['make-keep'] = () => { const id = S.tab; ACT['make-project'](); if (S.mk) S.mk.keep = id; };
ACT['mk-undo'] = () => {
  const u = S.mkUndo; if (!u) return; const sp = S.spaces[u.sid]; const pr = S.projects[u.pid];
  sp.name = u.name; sp.project = null; sp.kit = u.kit; if (S.space === u.sid) S.kit = u.kit;
  sp.tabs = sp.tabs.filter(id => id !== pr.tab); if (S.tab === pr.tab) enterTab(sp.tabs[0]);
  S.kept = S.kept.filter(x => x.project !== u.pid);
  delete S.projects[u.pid]; S.mkUndo = null; S.toast = null;
};
function sheetMakeProject() {
  const tabs = spaceTabs().filter(t => pageOf(t) !== 'newtab');
  const name = S.mk.name.trim(); const taken = name && projectNameTaken(name);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:600px" role="dialog" aria-label="Make this space a Project">
    <h2>Make this space a Project</h2>
    <p class="lead">Your ${plural(tabs.length, 'tab')} stay${tabs.length === 1 ? 's' : ''} open. Pages enter this Project only when you choose Keep${S.mk.keep ? ', and this page is kept as soon as you make it' : ''}.</p>
    <div class="cols2">
      <div class="col2"><p class="flab">Now: a plain space</p><ul><li>${plural(tabs.length, 'open tab')}</li><li>Nothing is kept</li><li>Close the tabs and they are gone</li></ul></div>
      <div class="col2 after"><p class="flab">After: a Project${name ? ` · ${esc(name)}` : ''}</p><ul><li>The same ${plural(tabs.length, 'tab')}</li><li>Knowledge: the pages, notes and decisions you keep, searchable</li><li>Files: a folder on this Mac</li><li>Its own page, on ⌘J</li></ul></div>
    </div>
    <label class="fld"><span>Project name</span><input id="mkName" value="${esc(S.mk.name)}" placeholder="Name it after the goal" autocomplete="off"></label>
    ${taken ? `<p class="ferr">You already have a Project called “${esc(name)}”. Pick another name.</p>` : `<p class="small" style="margin-top:6px">Kept as a folder on this Mac. Nothing is uploaded.</p>`}
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="mk-go" ${!name || taken ? 'disabled' : ''}>Make it a Project</button></div>
  </div></div>`;
}

/* ---------------- Stop remembering here (S10) ---------------- */
ACT['stop-remember'] = () => { closeFloating(); S.sheet = 'stop-remember'; };
ACT['sr-go'] = () => {
  const sp = curSpace(); const pr = curProject();
  S.srUndo = { sid: S.space, project: sp.project, kit: S.kit, tabs: [...sp.tabs], tab: S.tab };
  sp.project = null; sp.kit = 'browse'; S.kit = 'browse'; sp.tabs = sp.tabs.filter(id => id !== pr.tab);
  if (!sp.tabs.length) addNewTab(S.space);
  if (!sp.tabs.includes(S.tab)) enterTab(sp.tabs[0]);
  S.sheet = null; mark('stopmem');
  toast(`This space is plain now. Find “${pr.name}” in Library › Projects.`, { act: 'sr-undo', label: 'Undo' });
};
ACT['sr-undo'] = () => {
  const u = S.srUndo; if (!u) return; const sp = S.spaces[u.sid];
  sp.project = u.project; sp.kit = u.kit; sp.tabs = u.tabs; if (S.space === u.sid) { S.kit = u.kit; enterTab(u.tab); }
  S.srUndo = null; S.toast = null;
};
/* K5: the reverse of Make this a Project. On a Project's only space it says so, and offers Archive instead (item 1). */
function sheetStopRemember() {
  const pr = curProject(); const others = spacesOf(S.profile).filter(id => id !== S.space && S.spaces[id].project === curSpace().project);
  const otherLine = others.length ? ` Its other space${others.length > 1 ? 's' : ''}, ${others.map(id => `“${esc(spaceName(id))}”`).join(', ')}, still remember${others.length > 1 ? '' : 's'}.` : '';
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:540px" role="dialog" aria-label="Make this a plain space?">
    <h2>Make this a plain space?</h2>
    <p class="lead">Nothing is deleted. ${esc(pr.name)} keeps its Knowledge in its folder on this Mac: ${keptLine(pr)}.${otherLine}</p>
    ${others.length ? '' : `<div class="note" style="margin-top:0">This is ${esc(pr.name)}’s only space. If you are done with it, archive it instead.</div>`}
    <p class="fline">Its page leaves this space. Find it in Library › Projects. Files and your questions leave too, and any access you gave a Run here ends. Undo brings the link back, but not ended access.</p>
    <div class="acts">${others.length ? '' : '<button class="btn" data-act="proj-archive">Archive instead…</button>'}<span class="grow" style="flex:1"></span><button class="btn" data-act="sheet-close">Go on remembering</button><button class="btn primary" data-act="sr-go">Make it a plain space</button></div>
  </div></div>`;
}

/* ---------------- Archive and Delete, at the foot of a Project page (S11) ---------------- */
hook('project', () => {
  const pr = curProject(); if (!pr) return '';
  return `<div class="pfoot"><button class="btn small" data-act="proj-archive">Archive this Project…</button><button class="btn small ghost danger" data-act="proj-delete">Delete this Project…</button></div>`;
});
ACT['proj-archive'] = () => { S.sheet = 'archive'; };
ACT['proj-delete'] = () => { S.sheet = 'delete'; S.exported = false; };
ACT['proj-export'] = () => { S.exported = true; };
/* Archive or delete: the Project's spaces close and you land in another space of this Profile. */
function closeProject(how) {
  const pid = curSpace().project; const pr = S.projects[pid];
  const closed = spacesOf(S.profile).filter(id => S.spaces[id].project === pid);
  const saved = closed.map(id => [id, S.spaces[id]]);
  let land = spacesOf(S.profile).find(id => !closed.includes(id));
  if (!land) { land = nextId('sp'); S.spaces[land] = { name: 'General', profile: S.profile, project: null, parent: null, kit: 'browse', tabs: [], tab: null }; addNewTab(land); }
  curSpace().tab = S.tab; switchSpace(land);
  closed.forEach(id => delete S.spaces[id]);
  S.sheet = null; mark('archive');
  if (how === 'archive') { S.archUndo = { pid, saved }; toast(`Archived “${pr.name}”. Its folder stays on this Mac, and Library still finds it.`, { act: 'arch-undo', label: 'Undo' }); }
  else { delete S.projects[pid]; toast(`Deleted “${pr.name}” and its folder.`); }
}
ACT['arch-go'] = () => closeProject('archive');
ACT['del-go'] = () => closeProject('delete');
ACT['arch-undo'] = () => { const u = S.archUndo; if (!u) return; u.saved.forEach(([id, sp]) => { S.spaces[id] = sp; }); switchSpace(u.saved[0][0]); S.archUndo = null; S.toast = null; };
function sheetArchive() {
  const pr = curProject(); const n = spacesOf(S.profile).filter(id => S.spaces[id].project === curSpace().project).length;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:500px" role="dialog" aria-label="Archive this Project">
    <h2>Archive “${esc(pr.name)}”?</h2>
    <p class="lead">Its ${n > 1 ? `${n} spaces close` : 'space closes'} and leave${n > 1 ? '' : 's'} your list. What it kept (${keptLine(pr)}) stays in its folder on this Mac, and Library still finds it.</p>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="arch-go">Archive</button></div></div></div>`;
}
function sheetDelete() {
  const pr = curProject(); const file = pr.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.zip';
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:500px" role="dialog" aria-label="Delete this Project">
    <h2>Delete “${esc(pr.name)}”?</h2>
    <p class="lead">This deletes its ${keptLine(pr)} and its folder from this Mac. Its spaces close. You can’t undo this.</p>
    ${S.exported ? `<div class="note" style="margin-top:0">Exported a copy to Downloads: ${esc(file)}</div>` : `<div class="note" style="margin-top:0">Want a copy first? <button class="link" data-act="proj-export">Export it to Downloads</button></div>`}
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary danger" data-act="del-go">Delete Project</button></div></div></div>`;
}

/* ---------------- New space (S8) ---------------- */
LIVE.nsName = v => { S.ns.name = v; };
LIVE.nsInside = v => { S.ns.inside = v; if (!v && S.ns.how === 'same') S.ns.how = 'kit'; if (v && S.ns.how === 'kit' && !S.ns.touched) S.ns.how = 'same'; };
LIVE.nsCopy = v => { S.ns.copy = v; S.ns.how = 'copy'; S.ns.touched = true; };
LIVE.nsKit = v => { S.ns.kit = v; S.ns.how = 'kit'; S.ns.touched = true; };
ACT['new-space'] = () => {
  closeFloating(); const sp = curSpace();
  S.ns = { name: '', inside: '', how: 'kit', copy: S.space, kit: 'browse', touched: false }; S.sheet = 'new-space';   // not inside a Project, unless you pick one (item 11)
};
ACT['ns-how'] = el => { S.ns.how = el.dataset.h; S.ns.touched = true; };
ACT['ns-go'] = () => {
  const n = S.ns; const name = n.name.trim(); if (!name) return;
  const id = nextId('sp'); const parent = n.inside || null;
  let project = null; let kit = 'browse'; let profile = S.profile; let follow;
  if (n.how === 'same' && parent) { project = S.spaces[parent].project; kit = S.spaces[parent].kit; follow = { knowledge: true, files: true, lock: true, security: true }; }
  else {
    kit = n.how === 'copy' ? (n.copy === S.space ? S.kit : S.spaces[n.copy].kit) : n.kit;
    if (KITS[kit].asks) { project = nextId('pr'); S.projects[project] = { name, pages: 0, notes: 0, decisions: 0, tab: `pp-${project}` }; TABS.push({ id: `pp-${project}`, page: 'project-page', title: name, host: null, path: null, fav: '●', favBg: '#E4599B' }); }
    if (kit === 'banking') profile = ensureBankingProfile();
  }
  S.spaces[id] = { name, profile, project, parent: profile === S.profile ? parent : null, kit, tabs: [], tab: null, follow };
  addNewTab(id); S.sheet = null; switchSpace(id); mark('newspace');
  toast(`Made the space “${spaceName(id)}”.`);
};
function kitChoices() {
  return Object.entries(KITS).filter(([, k]) => !k.profile || k.profile === S.profile);
}
function sheetNewSpace() {
  const n = S.ns; const mine = spacesOf(S.profile);
  const parents = mine.filter(id => !S.spaces[id].parent && S.spaces[id].project);
  const inName = n.inside ? spaceName(n.inside) : '';
  // The pickers sit beside the radio button, not inside it, so choosing from them does not redraw the sheet mid-pick.
  const opt = (h, title, body) => `<div class="opt${n.how === h ? ' on' : ''}"><button class="optb" data-act="ns-how" data-h="${h}" role="radio" aria-checked="${n.how === h}"><span class="rd"></span><b>${title}</b></button><div class="optbody">${body}</div></div>`;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:560px" role="dialog" aria-label="New space">
    <h2>New space</h2><p class="lead">A space keeps its own tabs and its own setup.</p>
    <div class="fgrid">
      <label class="fld"><span>Name</span><input id="nsName" value="${esc(n.name)}" placeholder="For example: Sources" autocomplete="off"></label>
      <label class="fld"><span>Inside</span><select id="nsInside"><option value="">Not inside a Project</option>${parents.map(id => `<option value="${id}" ${n.inside === id ? 'selected' : ''}>${esc(spaceName(id))}</option>`).join('')}</select></label>
    </div>
    <p class="flab">Set it up</p>
    <div class="opts" role="radiogroup">
      ${n.inside ? opt('same', `Follow ${esc(inName)}’s setup`, `<small>Follows ${esc(inName)} as it changes: Knowledge, Instructions, Files.</small><small>Change any one later; that one stops following.</small>`) : ''}
      ${opt('copy', 'Copy from a space', `<small><select id="nsCopy" aria-label="Copy from">${mine.map(id => `<option value="${id}" ${n.copy === id ? 'selected' : ''}>${esc(spaceName(id))}</option>`).join('')}</select> — a one-time copy of its setup; its pages and notes stay where they are.</small>`)}
      ${opt('kit', 'A kit', `<small><select id="nsKit" aria-label="Kit">${kitChoices().map(([id, k]) => `<option value="${id}" ${n.kit === id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}</select> ${esc(KITS[n.kit].line)}${n.kit === 'banking' ? ' It opens in its own Profile, “Banking”.' : ''}</small>`)}
    </div>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="ns-go" ${n.name.trim() ? '' : 'disabled'}>Create space</button></div>
  </div></div>`;
}

/* ---------------- A sub-space follows its parent (S9) ---------------- */
const SUB_ROWS = [
  ['knowledge', 'Knowledge', p => `Shared with ${p}: one memory for both spaces.`, () => 'Its own memory, apart from the rest.'],
  ['files', 'Files', p => `${p}’s folder`, () => 'Its own folder on this Mac'],
  ['lock', 'Lock when away', p => `Off, like ${p}`, () => 'Touch ID after 5 idle minutes'],
  ['security', 'Security', p => `Standard, like ${p}`, () => 'Strict'],
];
ACT['open-subsetup'] = () => { S.menu = 'subsetup'; mark('subspace'); };
ACT['sub-row'] = el => { const f = curSpace().follow; f[el.dataset.k] = !f[el.dataset.k]; };
ACT['sub-follow-all'] = () => { const f = curSpace().follow; const all = SUB_ROWS.every(r => f[r[0]]); SUB_ROWS.forEach(r => { f[r[0]] = !all; }); };
ACT['sub-follow-again'] = () => { const f = curSpace().follow; SUB_ROWS.forEach(r => { f[r[0]] = true; }); };
hook('menu', () => {
  if (S.menu !== 'subsetup') return '';
  const sp = curSpace(); const parent = S.spaces[sp.parent].name; const f = sp.follow || {};
  const changed = SUB_ROWS.filter(r => !f[r[0]]).length; const all = changed === 0;
  return `<div class="menu setup" style="${menuAt('spacebtn', 0, 360)}" id="setup">
    <div class="top"><b>Set up ${esc(sp.name)}</b><span class="meta">A space inside ${esc(parent)}.</span></div>
    <div class="srow"><span class="two"><span>Follow ${esc(parent)}’s setup</span><small>As it changes. Change one here and only that one stops following.</small></span><button class="sw${all ? ' on' : ''}" data-act="sub-follow-all" role="switch" aria-checked="${all}" aria-label="Follow ${esc(parent)}’s setup"></button></div>
    <div style="padding:0 4px">${SUB_ROWS.map(([k, name, same, own]) => `<button class="part subrow" data-act="sub-row" data-k="${k}">
      <span class="two"><b>${name}</b><small>${esc(f[k] ? same(parent) : own())}</small></span>
      <span class="fstate${f[k] ? '' : ' own'}">${f[k] ? `Follows ${esc(parent)}` : 'This space only'}</span></button>`).join('')}</div>
    <div class="row subfoot"><span class="meta">${changed ? `${plural(changed, 'change')} here.` : `Follows ${esc(parent)} in everything.`}</span>${changed ? `<button class="btn small" data-act="sub-follow-again">Follow ${esc(parent)} again</button>` : ''}</div>
  </div>`;
});

/* ---------------- Profiles: Banking as its own Profile (B1, K7) ---------------- */
function ensureBankingProfile() {
  if (!S.profiles.banking) S.profiles.banking = { name: 'Banking', group: null, answers: 'off', last: null, banking: true };
  return 'banking';
}
ACT['bank-keep'] = () => { S.sheet = null; S.kitPick = S.kit; toast(`${curSpace().name} stays in ${S.profiles[S.profile].name}.`); };
ACT['bank-go'] = () => {
  const sid = S.space; const sp = curSpace(); const had = !!S.profiles.banking;
  sp.tab = S.tab; S.profiles[S.profile].answers = S.answers;
  const pid = ensureBankingProfile();
  sp.profile = pid; sp.kit = 'banking'; sp.parent = null;
  if (S.profile !== pid) swapProfilePrefs(S.profile, pid);
  S.profile = pid; S.kit = 'banking'; S.answers = S.profiles[pid].answers; S.profiles[pid].last = sid;
  S.sheet = null; S.menu = null; mark('banking');
  toast(had ? `${sp.name} moved to the Profile “Banking”. Sign in to your bank once more.` : `${sp.name} now has its own Profile, “Banking”. Sign in to your bank once more.`);
};
function sheetBankProfile() {
  const sp = curSpace(); const from = S.profiles[S.profile].name; const had = !!S.profiles.banking;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:640px" role="dialog" aria-label="Give ${esc(sp.name)} its own Profile">
    <h2>Give ${esc(sp.name)} its own Profile</h2>
    <p class="lead">Spaces in one Profile share their logins, cookies, passwords, history and extensions. For banking, a separate Profile keeps them apart.</p>
    <div class="cols2">
      <div class="col2"><p class="flab">Now: inside ${esc(from)}</p><ul><li>Shares 9 extensions with your other spaces</li><li>Shares cookies and history</li><li>Blocking follows ${esc(from)}</li></ul></div>
      <div class="col2 after"><p class="flab">After: its own Profile, “Banking”</p><ul><li>No extensions</li><li>Its own cookies; history kept 7 days</li><li>Strict blocking · no answers</li><li>Lock when away</li><li>Links elsewhere open in ${esc(from)}</li></ul></div>
    </div>
    <p class="fline">You will sign in to your bank again once. Nothing is copied from ${esc(from)}.</p>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="bank-keep">Leave it in ${esc(from)}</button><button class="btn primary" data-act="bank-go">${had ? 'Move to Banking' : 'Create Banking Profile'}</button></div>
  </div></div>`;
}
ACT['bank-offer'] = () => { closeFloating(); S.sheet = 'bank-profile'; };

/* Links to other sites leave a Banking space and open in Personal (B4). */
ACT['bank-out'] = () => {
  const id = nextId('x'); TABS.push({ id, page: 'rates', title: 'Savings rates compared — Rates', host: 'rates.example', path: '/savings', fav: 'R', favBg: '#2E7D5B' });
  if (S.kit === 'banking' && S.spaces.general) {
    S.spaces.general.tabs.push(id); switchSpace('general', id); mark('bankout');
    toast('Opened in Personal: Bank keeps only its own sites.');
  } else { curSpace().tabs.push(id); enterTab(id); }
};

/* Lock when away (B3): the page area shows the lock until Touch ID. */
ACT['unlock'] = () => { S.locked = null; mark('lock'); };
hook('view', t => {
  if (S.locked !== S.space) return '';
  return `<div class="lockscr"><div class="lockcard"><span class="lockico">${IC.lock}</span><b>${esc(curSpace().name)} is locked.</b><p>Touch ID to open.</p>
    <button class="btn primary" data-act="unlock">Use Touch ID</button><p class="small">It locked after 5 idle minutes. Your other spaces and Profiles stay open.</p></div></div>`;
});

/* ---------------- Create a Profile at the sign-in moment (P2–P4) ---------------- */
const ANSWER_CHOICES = [
  { id: 'mac', name: 'On this Mac', note: 'The thinking happens on this Mac. Nothing you keep leaves it.' },
  { id: 'mac-cloud', name: 'On this Mac, plus a service for hard questions', note: 'Later, in Settings › Answers, you paste a key from a service you trust. Nothing is connected now.' },
  { id: 'off', name: 'Off', note: 'Everything else works the same. Ask and Summarise stay hidden.' },
];
const answersWord = a => a === 'off' ? 'Answers off' : a === 'mac' ? 'Answers on this Mac' : 'Answers on this Mac, plus a service';
LIVE.cpName = v => { S.signin.name = v; };
LIVE.cpGroup = v => { S.signin.group = v; };
const freshSignin = () => ({ step: 'offer', name: 'Northwind Mail', group: '', answers: 'off' });
ACT['si-step'] = el => { S.signin.step = el.dataset.s; };
ACT['si-answers'] = el => { S.signin.answers = el.dataset.a; };
ACT['si-continue'] = () => { S.signin.step = 'gone'; };
/* Move the sign-in tab to a space of another Profile and go there. */
function moveSigninTo(sid) {
  const from = curSpace(); from.tabs = from.tabs.filter(id => id !== 'm-signin'); if (!from.tabs.length) addNewTab(S.space);
  S.spaces[sid].tabs.push('m-signin'); S.signin.step = 'gone'; switchSpace(sid, 'm-signin');
}
ACT['si-pick'] = el => { moveSigninTo(el.dataset.s); toast(`Signing in to Northwind Mail in ${spaceLabel()}.`); mark('profile-new'); };
ACT['si-create'] = () => {
  const si = S.signin; const name = si.name.trim(); if (!name) return;
  const pid = nextId('pf'); S.profiles[pid] = { name, group: si.group.trim() || null, answers: si.answers, last: null };
  const sid = `${pid}-general`; S.spaces[sid] = { name: 'General', profile: pid, project: null, parent: null, kit: 'browse', tabs: [], tab: null };
  moveSigninTo(sid); mark('profile-new');
  toast(`Made the Profile “${name}”. It starts empty.`);
};
function signinCard() {
  const si = S.signin; if (si.step === 'gone') return '';
  const here = spaceLabel();
  if (si.step === 'offer') return `<div class="sicard" role="dialog" aria-label="Which Profile">
    <b>Signing in to a new account</b><p>Keep it here, or give it its own Profile so its cookies and passwords stay apart.</p>
    <div class="sistack"><button class="btn primary" data-act="si-continue">Continue in ${esc(here)}</button>
      <button class="btn" data-act="si-step" data-s="choose">Another Profile…</button>
      <button class="btn" data-act="si-step" data-s="create">A new Profile for this account…</button></div></div>`;
  if (si.step === 'choose') {
    const others = Object.keys(S.profiles).filter(pid => pid !== S.profile);
    return `<div class="sicard" role="dialog" aria-label="Choose a Profile"><b>Choose a Profile</b><p>The account opens in that Profile’s first space.</p>
      ${others.map(pid => { const p = S.profiles[pid]; const sid = spacesOf(pid).find(id => S.spaces[id].name === 'General') || spacesOf(pid)[0];
        return `<button class="mi" data-act="si-pick" data-s="${sid}"><span class="two"><span>${esc(p.name)}${p.group ? ` <span class="meta">· ${esc(p.group)}</span>` : ''}</span><small>${esc(S.spaces[sid].name)} space</small></span></button>`; }).join('')}
      <div class="acts"><button class="btn small" data-act="si-step" data-s="offer">‹ Back</button></div></div>`;
  }
  if (si.step === 'answers') return `<div class="sicard" role="dialog" aria-label="Answers for ${esc(si.name)}"><b>Answers for ${esc(si.name || 'this Profile')}</b><p>Only for this Profile. Other Profiles keep their own choice.</p>
    ${ANSWER_CHOICES.map(c => `<button class="opt${si.answers === c.id ? ' on' : ''}" data-act="si-answers" data-a="${c.id}" role="radio" aria-checked="${si.answers === c.id}"><span class="rd"></span><span class="two"><b>${esc(c.name)}</b><small>${esc(c.note)}</small></span></button>`).join('')}
    <div class="acts" style="justify-content:flex-end"><button class="btn primary small" data-act="si-step" data-s="create">Done</button></div></div>`;
  return `<div class="sicard" role="dialog" aria-label="A new Profile for this account"><b>A new Profile for this account</b>
    <p>It starts empty. No cookies, passwords, extensions, permissions or network settings come from other Profiles.</p>
    <label class="fld"><span>Name</span><input id="cpName" value="${esc(si.name)}" autocomplete="off"></label>
    <label class="fld"><span>Group (optional)</span><input id="cpGroup" value="${esc(si.group)}" placeholder="For example: Clients" autocomplete="off"></label>
    <p class="fline">${answersWord(si.answers)} · <button class="link" data-act="si-step" data-s="answers">Change</button></p>
    <p class="small" style="margin-top:2px">Its spaces start plain. Make any one a Project later.</p>
    <div class="acts" style="justify-content:flex-end"><button class="btn small" data-act="si-step" data-s="offer">Cancel</button><button class="btn small primary" data-act="si-create" ${si.name.trim() ? '' : 'disabled'}>Create Profile</button></div></div>`;
}
hook('view', t => {
  if (pageOf(t) !== 'signin') return '';
  if (!S.signin) S.signin = freshSignin();
  return `<div class="nwm"><div class="nwm-form"><div class="nwm-logo">Northwind Mail</div><h1>Sign in to Northwind Mail</h1>
    <label>Email<input value="" placeholder="you@northwind.example" aria-label="Email"></label><label>Password<input type="password" aria-label="Password"></label>
    <button class="nwm-btn" data-act="noop">Sign in</button><p>New to Northwind? Create an account</p></div>${signinCard()}</div>`;
});

/* ---------------- Sheets and keys ---------------- */
hook('sheet', () => ({ 'make-project': sheetMakeProject, 'stop-remember': sheetStopRemember, 'new-space': sheetNewSpace,
  'bank-profile': sheetBankProfile, archive: sheetArchive, delete: sheetDelete }[S.sheet] || (() => ''))());
hook('key', e => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'n') { e.preventDefault(); ACT['new-space'](); render(); return true; }
  if (e.key === 'Enter' && e.target.id === 'mkName') { e.preventDefault(); ACT['mk-go'](); render(); return true; }
  if (e.key === 'Enter' && e.target.id === 'nsName') { e.preventDefault(); ACT['ns-go'](); render(); return true; }
  return false;
});

/* ---------------- Guide steps ---------------- */
const G_SP = 'Spaces and Profiles';
STEPS.push(
  { id: 'spaces', g: G_SP, t: 'A plain space, and switching', s: 'You are in General: tabs and nothing else. Click “General” at the top, then pick another space.', go: () => { prep('g-fresnel'); S.menu = 'space'; } },
  { id: 'makeproj', g: G_SP, t: 'Make this a Project', s: 'In General, open the space menu and pick “Make this a Project…”. Name it, then Undo from the toast. ⌘D in a plain space offers the same, and keeps the page.', go: () => { prep('g-fresnel'); S.menu = 'space'; } },
  { id: 'newspace', g: G_SP, t: 'A new space', s: 'Space menu › New space (⌃⇧N). Try each way to set it up.', go: () => { prep('t-memoir'); ACT['new-space'](); } },
  { id: 'subspace', g: G_SP, t: 'A space inside a Project', s: 'Sources lives inside Thesis and follows its setup. Change one row, then “Follow Thesis again”.', go: () => { prep('s-optics'); S.menu = 'subsetup'; } },
  { id: 'stopmem', g: G_SP, t: 'Make this a plain space', s: 'Space menu › “Make this a plain space…”. Nothing is deleted. On a Project’s only space it offers Archive instead.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'space'; } },
  { id: 'archive', g: G_SP, t: 'Archive or delete a Project', s: 'At the foot of the Thesis page.', go: () => { prep('thesis-project'); } },
  { id: 'profiles', g: G_SP, t: 'Another Profile', s: 'Click “Personal”, the Profile half of the space label, then Work. Then open Library: only Work’s things.', go: () => { prep('g-fresnel'); S.menu = 'profiles'; } },
  { id: 'profile-new', g: G_SP, t: 'A new account, a new Profile', s: 'A sign-in page asks where the account should live. Try “A new Profile for this account…”.', go: () => { prep('g-fresnel'); S.spaces.general.tabs.push('m-signin'); S.tab = 'm-signin'; S.signin = freshSignin(); } },
  { id: 'banking', g: 'Banking', t: 'Give Bank its own Profile', s: 'The bank tab. Or: Set up this space › Kit › Banking.', go: () => { prep('b-accounts'); S.sheet = 'bank-profile'; } },
  { id: 'bankout', g: 'Banking', t: 'Bank keeps only its own sites', s: 'In Bank · Banking, click the savings-rates link on the page.', go: () => { prep('b-accounts'); ACT['bank-go'](); S.toast = null; } },
  { id: 'lock', g: 'Banking', t: 'Lock when away', s: 'Bank after 5 idle minutes. Unlock with Touch ID.', go: () => { prep('b-accounts'); ACT['bank-go'](); S.toast = null; S.locked = 'bank'; } },
);
