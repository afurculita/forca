'use strict';
/* ------------------------------------------------------------------ *
 * Set up this space (K1–K9): the setup panel with live counts, “Add to *
 * this space” as a search, the Security rows in place (and the Answers *
 * limit), the kit picker with pictures, your own kits, Save as a kit   *
 * with a template, and New space › Copy from a space.                  *
 * ------------------------------------------------------------------ */

IC.task = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="11" height="11" rx="2"></rect><path d="m5.5 8 2 2 3-4"></path></svg>';

/* Kits you own carry their parts (`inc`) and a template (`tpl`). Client work is the Work Profile's own kit. */
const INC = [['knowledge', 'Knowledge'], ['files', 'Files'], ['tasks', 'Tasks'], ['lock', 'Lock when away'], ['sites', 'Only these sites'], ['noAnswers', 'No answers here']];
const CLIENT0 = { inc: ['knowledge', 'files', 'tasks', 'lock'], tpl: { brief: true, tasks: ['Kickoff call', 'Collect logins', 'Agree scope'] }, own: true };
Object.assign(KITS.client, JSON.parse(JSON.stringify(CLIENT0)));
const kitOf = sid => S.spaces[sid] ? KITS[sid === S.space ? S.kit : S.spaces[sid].kit] : KITS.browse;
const kitHas = (sid, part) => (kitOf(sid).inc || []).includes(part);
const itemsOf = sid => S.spaces[sid].items || (S.spaces[sid].items = {});
const hasTasks = (sid = S.space) => !!itemsOf(sid).tasks || kitHas(sid, 'tasks');

/* ---------------- Tasks (C4: an item you add to a space) ---------------- */
function tasksOf(sid) {
  S.tasks = S.tasks || {};
  if (!S.tasks[sid]) S.tasks[sid] = sid === 'harbor' ? [{ t: 'Kickoff call', done: true }, { t: 'Collect logins' }, { t: 'Agree scope' }]
    : sid === 'lenses' ? [{ t: 'Ask the museum for a photo of the 3rd-order lens' }, { t: 'Check the year Cordouan got its lens' }] : [];
  return S.tasks[sid];
}
const openTasks = sid => tasksOf(sid).filter(x => !x.done).length;
const tasksLine = sid => { const n = openTasks(sid); return n ? `${n} open` : 'nothing open'; };
LIVE.taskNew = v => { S.taskNew = v; };
ACT['open-tasks'] = () => { closeFloating(); S.taskNew = ''; S.sheet = 'tasks'; };
ACT['task-tick'] = el => { const x = tasksOf(S.space)[+el.dataset.i]; x.done = !x.done; };
ACT['task-add'] = () => { const t = (S.taskNew || '').trim(); if (!t) return; tasksOf(S.space).push({ t }); S.taskNew = ''; };
function sheetTasks() {
  const list = tasksOf(S.space);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:460px" role="dialog" aria-label="Tasks">
    <h2>Tasks</h2><p class="lead">What is done and what is next, in ${esc(spaceName(S.space))} only. ${tasksLine(S.space)[0].toUpperCase() + tasksLine(S.space).slice(1)}.</p>
    <div class="colpick">${list.map((x, i) => `<button class="cp${x.done ? ' on' : ''}" data-act="task-tick" data-i="${i}"><i>${x.done ? '✓' : ''}</i><span class="${x.done ? 'tdone' : ''}">${esc(x.t)}</span></button>`).join('') || '<p class="meta">No tasks yet.</p>'}</div>
    <div class="taskadd"><input id="taskNew" value="${esc(S.taskNew || '')}" placeholder="Add a task" aria-label="Add a task" autocomplete="off"><button class="btn small" data-act="task-add" ${(S.taskNew || '').trim() ? '' : 'disabled'}>Add</button></div>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Done</button></div></div></div>`;
}

/* ---------------- Security, in place (K2), and the Answers limit (K3) ---------------- */
function secOf(sid = S.space) {
  const sp = S.spaces[sid]; const k = sid === S.space ? S.kit : sp.kit;
  if (k === 'banking' || (S.profiles[sp.profile] || {}).banking) return { profile: true, sites: true, noAnswers: true, lock: true, fixed: true };
  return { profile: false, sites: kitHas(sid, 'sites'), noAnswers: kitHas(sid, 'noAnswers'), lock: kitHas(sid, 'lock'), ...(sp.sec || {}) };
}
function secWord(sec) {
  if (sec.fixed) return 'strict';
  const on = [['lock', 'lock when away'], ['sites', 'only these sites'], ['noAnswers', 'no answers']].filter(([k]) => sec[k]);
  return !on.length ? 'standard' : on.length === 1 ? on[0][1] : `${on.length} switched on`;
}
ACT['sec-toggle'] = () => { S.secOpen = !S.secOpen; mark('security'); };
ACT['sec-row'] = el => {
  const k = el.dataset.k; const sec = secOf(); if (sec.fixed) return;
  if (k === 'profile') { ACT['bank-offer'](); return; }
  if (k === 'noAnswers' && S.answers === 'off') return;
  const sp = curSpace(); sp.sec = { sites: sec.sites, noAnswers: sec.noAnswers, lock: sec.lock, [k]: !sec[k] }; mark('security');
};
function secRows() {
  const sec = secOf(); const pr = curProject(); const where = pr ? 'This Project' : 'This space';
  const locked = S.answers === 'off' && !sec.fixed;
  const limit = locked ? 'Profile: off · The Profile sets the limit.' : `Profile: on · ${where}: ${sec.noAnswers ? 'off' : 'on'}`;
  const row = (k, name, line, extra = '', dis = false) => `<div class="srow secr${dis ? ' dis' : ''}"><span class="two"><span>${name}</span><small>${line}</small>${extra ? `<small class="lim">${extra}</small>` : ''}</span><button class="sw${sec[k] ? ' on' : ''}" data-act="sec-row" data-k="${k}" role="switch" aria-checked="${!!sec[k]}" aria-label="${name}" ${dis ? 'aria-disabled="true"' : ''}></button></div>`;
  return `<div class="secbox">
    ${row('profile', 'Its own Profile', 'Separate logins, cookies, passwords and extensions.', '', sec.fixed)}
    ${row('sites', 'Only these sites', 'Links to other sites open in Personal.', '', sec.fixed)}
    ${row('noAnswers', 'No answers here', 'Nothing in this space asks a model.', sec.fixed ? 'The Banking kit keeps answers off.' : limit, sec.fixed || locked)}
    ${row('lock', 'Lock when away', 'Touch ID to reopen after 5 idle minutes.', '', sec.fixed)}
    ${sec.fixed ? '<p class="small" style="margin:0 10px 6px">Banking keeps all four on. Only this space’s kit can change them.</p>' : '<p class="small" style="margin:0 10px 6px">Each switch is stricter than the Profile, never looser.</p>'}</div>`;
}

/* ---------------- The setup panel ---------------- */
const partBtn = (act, ico, name, line, extra = '') => `<button class="part" data-act="${act}"${extra}><span class="ico">${ico}</span><span class="two"><b>${name}</b><small>${line}</small></span><span class="chev">›</span></button>`;
function setupPanel() {
  const k = S.kit; const sp = curSpace(); const pr = curProject(); const sec = secOf(); const it = itemsOf(S.space);
  let parts = '';
  if (pr) {
    const rules = sp.project === 'lenses' ? plural(S.proj.rules.length, 'Instruction') : 'no Instructions yet';
    parts += partBtn('go-project', IC.knowledge, 'Knowledge', `${keptLine(pr)} kept · ${rules}`);
    parts += partBtn('open-files', IC.file, 'Files', `${filesOf(sp.project).length} in the folder`);
  } else if (k !== 'banking') parts += `<div class="note" style="margin:0 0 6px">This space keeps nothing. Pages you visit go to History, as in any browser.</div>`;
  if (hasTasks()) parts += partBtn('open-tasks', IC.task, 'Tasks', tasksLine(S.space));
  if (k === 'build' || it.code) parts += partBtn('toast-code', IC.code, 'Code Environments', '2 · one running');
  if (k === 'build' || it.sessions) parts += partBtn('toast-code', IC.code, 'Development Sessions', '1 open');
  const open = S.secOpen || sec.fixed;
  return `<div class="menu setup spmenu" style="${menuAt('spacebtn', 0, 340)}" id="setup">
    <div class="top"><b>${esc(spaceName(S.space))}</b><span class="meta">From the ${esc(KITS[k].name)} kit · only this space</span></div>
    <div style="padding:0 4px">${parts}</div>
    ${k === 'banking' ? '' : `<button class="mi" data-act="open-add">${IC.plus}<span>Add to this space</span></button>`}
    <div class="hr"></div>
    <button class="mi secrow" data-act="sec-toggle" aria-expanded="${open}">${IC.shield}<span class="two"><span>Security · ${secWord(sec)}</span><small>${sec.fixed ? 'Its own Profile, locked, no answers' : `Sign-ins shared with ${esc(S.profiles[S.profile].name)}`}</small></span><span class="chev">${open ? '⌄' : '›'}</span></button>
    ${open ? secRows() : ''}
    <div class="row"><button class="btn small" data-act="open-kits">${IC.kit} Kit: ${esc(KITS[k].name)} ▾</button><button class="btn small ghost" data-act="open-savekit">Save as a kit…</button></div>
  </div>`;
}

/* ---------------- Add to this space, a search (K1, C2) ---------------- */
const CONN_WORDS = ['github', 'gitlab', 'slack', 'zotero', 'notion', 'figma', 'jira', 'linear', 'dropbox', 'google', 'drive', 'calendar', 'email', 'mail'];
function addables() {
  const it = itemsOf(S.space);
  return [
    { id: 'tasks', name: 'Tasks', line: S.space === 'lenses' ? 'You wrote 2 to-dos' : 'A list of what is next', sub: 'What is done and what is next.', w: 'tasks task to-do to-dos todo todos list next done checklist', ok: !hasTasks() },
    { id: 'knowledge', name: 'Knowledge', line: 'Remember pages, notes and decisions', sub: 'Adding it makes this space a Project.', w: 'knowledge remember keep memory notes note decisions project research', ok: !curProject() },
    { id: 'code', name: 'Code Environments', line: 'A Build item', sub: 'Run code beside your tabs.', w: 'code environment environments terminal build dev programming', ok: S.kit !== 'build' && !it.code, rest: true },
    { id: 'sessions', name: 'Development Sessions', line: 'A Build item', sub: 'Keeps your dev servers and logs together.', w: 'development dev sessions session server servers logs build', ok: S.kit !== 'build' && !it.sessions, rest: true },
  ].filter(x => x.ok);
}
function addMatches(q) {
  const toks = q.toLowerCase().split(/\s+/).filter(Boolean);
  return addables().filter(x => toks.every(t => (x.name + ' ' + x.w).toLowerCase().split(/[^a-z0-9-]+/).some(w => w.startsWith(t) || w.replace(/-/g, '').startsWith(t.replace(/-/g, '')))));
}
LIVE.addq = v => { S.addq = v; };
ACT['open-add'] = () => { S.menu = 'add'; S.addq = ''; };
ACT['add-item'] = el => {
  const x = addables().find(a => a.id === el.dataset.i); if (!x) return;
  if (x.id === 'knowledge') { ACT['make-project'](); return; }
  itemsOf(S.space)[x.id] = true; S.addUndo = x.id; S.menu = 'setup'; S.addq = ''; mark('add');
  toast(`${x.name} added to ${spaceName(S.space)}.${x.id === 'tasks' ? ` It shows in this panel: ${tasksLine(S.space)}.` : ''}`, { act: 'add-undo', label: 'Undo' });
};
ACT['add-undo'] = () => { if (S.addUndo) delete itemsOf(S.space)[S.addUndo]; S.addUndo = null; S.toast = null; };
ACT['add-conns'] = () => toLensesPart('conns');
function addRow(x, first) {
  return `<button class="mi${first ? ' hi' : ''}" data-act="add-item" data-i="${x.id}"><span class="ico">${x.id === 'tasks' ? IC.task : x.id === 'knowledge' ? IC.knowledge : IC.code}</span><span class="two"><span><b>${x.name}</b> · ${esc(x.line)}</span><small>${esc(x.sub)}</small></span>${first ? '<span class="k">↵ Add</span>' : ''}</button>`;
}
function addMenu() {
  const q = (S.addq || '').trim(); let body;
  if (!q) {
    const sugg = addables().filter(x => !x.rest); const rest = addables().filter(x => x.rest);
    body = `${sugg.length ? `<h3>Suggested for this work</h3>${sugg.map((x, i) => addRow(x, i === 0)).join('')}` : ''}
      ${rest.length ? `<h3>Everything else</h3>${rest.map(x => addRow(x, false)).join('')}` : ''}
      ${!sugg.length && !rest.length ? '<p class="meta" style="padding:6px 10px">Everything you can add is here already.</p>' : ''}`;
  } else {
    const hits = addMatches(q); const conn = CONN_WORDS.find(w => q.toLowerCase().includes(w));
    const lenses = curSpace().project === 'lenses';
    body = hits.map((x, i) => addRow(x, i === 0)).join('')
      + (conn ? `<div class="addconn"><p><b>${esc(q[0].toUpperCase() + q.slice(1))}</b> is a Connection, not a part of the space. Connections live on the Project page, and only a Run you start uses them.</p>${lenses ? '<button class="btn small" data-act="add-conns">Project page › Connections</button>' : ''}</div>` : '')
      + (!hits.length && !conn ? `<p class="meta" style="padding:6px 10px">Nothing to add for “${esc(q)}”. Skills, Connections and Runs live on the Project page.</p>` : '');
  }
  return `<div class="menu setup spmenu" style="${menuAt('spacebtn', 0, 340)}" id="addmenu">
    <button class="back" data-act="open-setup" style="margin:8px 10px">‹ Back</button>
    <h3>Add to this space</h3>
    <div class="lsearch" style="margin:4px 6px 6px">${IC.search}<input id="addq" value="${esc(S.addq || '')}" placeholder="Add… type a need, like “to-dos”" aria-label="Add to this space" autocomplete="off"></div>
    ${body}
    <p class="small" style="padding:0 10px 8px">Each item shows up only once you add it.</p></div>`;
}
hook('after', () => { if (S.menu === 'add') { const el = $('#addq'); if (el && document.activeElement !== el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } } });
hook('menu', () => S.menu === 'setup' ? setupPanel() : S.menu === 'add' ? addMenu() : '');

/* ---------------- The kit picker, with a picture of the window (K4, K5, K7) ---------------- */
const KIT_SEE = {
  browse: ['Tabs, history and bookmarks, as in any browser.', 'Nothing is kept for answers.', 'The address bar searches the web.'],
  research: ['A dot on the space label. What you keep, note and decide is searchable from the address bar.', 'Ask this space in the address bar answers only from what you kept.', 'Files wait in the space menu, not on the screen.'],
  build: ['Everything Research shows.', 'Code Environments wait in the space menu.', 'Development Sessions keep your servers and logs together.'],
  banking: ['Its own Profile, with its own logins and cookies.', 'Only the sites you list. Links to other sites open in Personal.', 'Locks after 5 idle minutes. Nothing asks a model.'],
};
function kitSee(id) {
  if (KIT_SEE[id]) return KIT_SEE[id]; const k = KITS[id]; const inc = k.inc || [];
  return [`${INC.filter(([p]) => inc.includes(p) && p !== 'lock').map(([, n]) => n).join(', ') || 'Nothing kept'} in the space menu.`,
    k.tpl && (k.tpl.brief || (k.tpl.tasks || []).length) ? `New spaces start with ${[k.tpl.brief ? 'a “Brief” note' : '', (k.tpl.tasks || []).length ? `${numWord(k.tpl.tasks.length)} starting tasks` : ''].filter(Boolean).join(' and ')}.` : 'New spaces start empty.',
    inc.includes('lock') ? 'Locks when you are away.' : 'Sign-ins shared with the Profile.'];
}
function kitPic(id) {
  const k = KITS[id]; const remembers = k.asks; const bank = id === 'banking'; const build = id === 'build' || (k.inc || []).includes('code');
  return `<span class="kpic${bank ? ' kp-bank' : ''}" aria-hidden="true"><span class="kp-bar"><i class="kp-pill">${remembers ? '<em></em>' : ''}${bank ? '<u></u>' : ''}</i><i class="kp-addr">${remembers ? '<s></s>' : ''}</i></span>
    <span class="kp-body"><span class="kp-page"><i></i><i></i><i></i></span>${build ? '<span class="kp-code"><i></i><i></i><i></i></span>' : ''}${(k.inc || []).includes('tasks') ? '<span class="kp-list"><i></i><i></i></span>' : ''}${bank ? '<span class="kp-lock"></span>' : ''}</span></span>`;
}
const kitCards = () => Object.entries(KITS).filter(([, k]) => !k.profile || k.profile === S.profile);
hook('sheet', () => {
  if (S.sheet !== 'kits') return '';
  const p = KITS[S.kitPick] ? S.kitPick : S.kit;
  return `<div class="scrim" data-act="sheet-close"><div class="sheet kitsheet" data-stop="1" role="dialog" aria-label="Choose a kit">
    <h2>How should this space work?</h2><p class="lead">Pick by what you will see. Only this space changes.</p>
    <div class="kits kitgrid">${kitCards().map(([id, kt]) => `<button class="kit${p === id ? ' on' : ''}" data-act="kit-pick" data-k="${id}">${kitPic(id)}
      <b>${esc(kt.name)}${kt.own ? ' <small>· your kit</small>' : ''}</b><span class="meta">${esc(kt.line)}</span>${S.kit === id ? '<span class="cur">This space now</span>' : ''}</button>`).join('')}</div>
    <div class="kitsee"><p class="flab">What you will see with ${esc(KITS[p].name)}</p><ul>${kitSee(p).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    ${p === 'banking' && p !== S.kit ? `<div class="note"><b>Banking opens in its own Profile.</b> Spaces in one Profile share their logins, cookies and history. A separate Profile keeps your bank apart from ${esc(S.profiles[S.profile].name)}.</div>` : ''}
    <div class="acts kitfoot"><button class="link" data-act="kit-tune">Fine-tune each part</button><span class="grow"></span><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="kit-use">${p === S.kit ? 'Done' : p === 'banking' ? 'Continue' : 'Use ' + esc(KITS[p].name)}</button></div>
  </div></div>`;
});
ACT['kit-tune'] = () => { S.sheet = null; S.menu = 'setup'; S.secOpen = true; };

/* ---------------- Save as a kit, with a template (K5, K6); edit and delete from Settings › Kits and pins ---------------- */
const briefIn = sid => [...S.kept, ...LIB].some(x => x.t === 'Brief' && x.kind === 'Note' && x.space === spaceName(sid));
function skFrom(sid) {
  const sec = sid ? secOf(sid) : {}; const sp = sid ? S.spaces[sid] : null;
  const inc = sid ? { knowledge: !!sp.project, files: !!sp.project, tasks: hasTasks(sid), lock: sec.lock && !sec.fixed, sites: sec.sites && !sec.fixed, noAnswers: sec.noAnswers && !sec.fixed } : { knowledge: true, files: true };
  return { from: sid || '', inc, brief: sid ? briefIn(sid) : false, tasks: sid && hasTasks(sid) ? tasksOf(sid).map(x => x.t) : [], useBrief: sid ? briefIn(sid) : false, useTasks: sid ? hasTasks(sid) && tasksOf(sid).length > 0 : false };
}
LIVE.skName = v => { S.sk.name = v; };
LIVE.skFrom = v => { const name = S.sk.name; S.sk = { ...skFrom(v), name, mode: S.sk.mode }; };
ACT['open-savekit'] = () => {
  closeFloating(); const sid = S.space;
  S.sk = { ...skFrom(sid), name: sid === 'lenses' ? 'Museum talk' : `Like ${curSpace().name}`, mode: 'save' }; S.sheet = 'savekit';
};
ACT['kit-new'] = () => { S.sk = { ...skFrom(S.space), name: '', mode: 'new' }; S.sheet = 'savekit'; };
ACT['kit-edit'] = el => {
  const id = el.dataset.k; const k = KITS[id]; const inc = {}; (k.inc || []).forEach(p => { inc[p] = true; });
  S.kitBefore = JSON.parse(JSON.stringify(k));
  S.sk = { name: k.name, mode: 'edit', edit: id, from: '', inc, brief: !!(k.tpl && k.tpl.brief), tasks: (k.tpl && k.tpl.tasks) || [], useBrief: !!(k.tpl && k.tpl.brief), useTasks: !!(k.tpl && (k.tpl.tasks || []).length) };
  S.sheet = 'savekit';
};
ACT['sk-inc'] = el => { S.sk.inc[el.dataset.k] = !S.sk.inc[el.dataset.k]; };
ACT['sk-tpl'] = el => { const k = el.dataset.k === 'brief' ? 'useBrief' : 'useTasks'; S.sk[k] = !S.sk[k]; };
const kitNameTaken = (name, except) => kitCards().some(([id, k]) => id !== except && k.name.toLowerCase() === name.trim().toLowerCase());
ACT['sk-go'] = () => {
  const sk = S.sk; const name = sk.name.trim(); if (!name || kitNameTaken(name, sk.edit)) return;
  const id = sk.edit || nextId('kit'); const inc = INC.map(([p]) => p).filter(p => sk.inc[p]);
  const from = sk.from ? spaceName(sk.from) : '';
  KITS[id] = { ...(KITS[id] || {}), name, line: sk.edit ? KITS[id].line : from ? `Your kit, like ${from}.` : 'Your kit, from scratch.', keeps: inc.map(p => INC.find(x => x[0] === p)[1]), asks: inc.includes('knowledge'),
    profile: S.profile, own: true, inc, tpl: { brief: sk.useBrief, tasks: sk.useTasks ? sk.tasks.slice() : [] } };
  S.sheet = null; mark('savekit');
  S.kitUnsave = { id, was: sk.edit ? S.kitBefore : null };
  toast(`Saved the kit “${name}”.`, [{ act: 'kit-unsave', label: 'Undo' }, { act: 'open-settings-shape', label: 'Edit in Settings' }]);   // item 17: one toast
};
ACT['kit-unsave'] = () => { const u = S.kitUnsave; if (!u) return; if (u.was) KITS[u.id] = u.was; else delete KITS[u.id]; S.kitUnsave = null; S.toast = null; };
/* Deleting a kit leaves the spaces made from it as they are: they keep its parts, under Research or Browse. */
ACT['kit-delete'] = () => {
  const id = S.sk.edit; const k = KITS[id]; if (!id || !k) return;
  const before = { kit: JSON.parse(JSON.stringify(k)), spaces: JSON.parse(JSON.stringify(S.spaces)), cur: S.kit };
  Object.keys(S.spaces).forEach(sid => {
    const sp = S.spaces[sid]; const using = sid === S.space ? S.kit === id : sp.kit === id; if (!using) return;
    const sec = secOf(sid); sp.sec = { lock: sec.lock, sites: sec.sites, noAnswers: sec.noAnswers }; itemsOf(sid).tasks = hasTasks(sid);
    sp.kit = k.asks ? 'research' : 'browse'; if (sid === S.space) S.kit = sp.kit;
  });
  delete KITS[id]; S.sheet = null; S.kitDelUndo = { id, ...before };
  toast(`Deleted the kit “${k.name}”. Spaces made from it keep their setup.`, { act: 'kit-del-undo', label: 'Undo' });   // item 10
};
ACT['kit-del-undo'] = () => { const u = S.kitDelUndo; if (!u) return; KITS[u.id] = u.kit; S.spaces = u.spaces; S.kit = u.cur; S.kitDelUndo = null; S.toast = null; };
function sheetSaveKit() {
  const sk = S.sk; const pf = S.profiles[S.profile].name; const name = sk.name.trim(); const taken = name && kitNameTaken(name, sk.edit);
  const src = sk.from ? spaceName(sk.from) : '';
  const title = sk.mode === 'edit' ? `Edit the kit “${esc(KITS[sk.edit].name)}”` : sk.mode === 'new' ? 'New kit' : 'Save as a kit';
  const lead = sk.mode === 'edit' ? 'Spaces you make from now on use the changes. Spaces made before keep their setup.'
    : sk.mode === 'new' ? 'Start from a space you like, or from scratch.' : `Set up new spaces like ${esc(src)} in one click.`;
  const tplRows = [sk.brief ? ['brief', 'A “Brief” note', 'Its headings, not its text.', sk.useBrief] : null,
    sk.tasks.length ? ['tasks', `${plural(sk.tasks.length, 'starting task')}`, sk.tasks.join(' · '), sk.useTasks] : null].filter(Boolean);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:500px" role="dialog" aria-label="${title}">
    <h2>${title}</h2><p class="lead">${lead}</p>
    ${sk.mode === 'new' ? `<label class="fld"><span>Start from</span><select id="skFrom"><option value="">Scratch: nothing switched on</option>${spacesOf(S.profile).map(id => `<option value="${id}" ${sk.from === id ? 'selected' : ''}>${esc(spaceName(id))}</option>`).join('')}</select></label>` : ''}
    <label class="fld"><span>Kit name</span><input id="skName" value="${esc(sk.name)}" placeholder="For example: Museum talk" autocomplete="off"></label>
    ${taken ? `<p class="ferr">You already have a kit called “${esc(name)}”.</p>` : ''}
    <p class="flab">Includes</p>
    <div class="incs">${INC.map(([p, n]) => `<button class="cp${sk.inc[p] ? ' on' : ''}" data-act="sk-inc" data-k="${p}"><i>${sk.inc[p] ? '✓' : ''}</i>${n}</button>`).join('')}</div>
    <p class="flab">Also start with (a template)</p>
    ${tplRows.length ? `<div class="colpick">${tplRows.map(([k, n, line, on]) => `<button class="cp tplrow${on ? ' on' : ''}" data-act="sk-tpl" data-k="${k}"><i>${on ? '✓' : ''}</i><span class="two"><span>${esc(n)}</span><small>${esc(line)}</small></span></button>`).join('')}</div>`
      : `<p class="meta">Nothing to start with. A “Brief” note or a list of Tasks can start a new space.</p>`}
    ${src ? `<p class="flab">Saved pages and notes</p><p class="fline">Never copied: they belong to ${esc(src)}.</p>` : ''}
    <p class="meta">Available in the ${esc(pf)} Profile. Edit or delete it in Settings › Kits and pins.</p>
    <div class="acts kitfoot">${sk.mode === 'edit' ? '<button class="btn small ghost danger" data-act="kit-delete">Delete kit</button>' : ''}<span class="grow"></span><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="sk-go" ${name && !taken ? '' : 'disabled'}>${sk.mode === 'edit' ? 'Save changes' : 'Save kit'}</button></div></div></div>`;
}

/* ---------------- New space: a kit's template, and Copy from a space (K5, K8) ---------------- */
const nsGo0 = ACT['ns-go'];
ACT['ns-go'] = () => {
  const n = S.ns; if (!n.name.trim()) return;
  const copyFrom = n.how === 'copy' ? n.copy : null; const kitId = n.how === 'kit' ? n.kit : null;
  const fromSec = copyFrom ? secOf(copyFrom) : null; const fromItems = copyFrom ? { ...itemsOf(copyFrom), tasks: hasTasks(copyFrom) } : null;
  nsGo0(); const sid = S.space; const sp = curSpace();
  if (copyFrom) {
    if (!fromSec.fixed) sp.sec = { lock: fromSec.lock, sites: fromSec.sites, noAnswers: fromSec.noAnswers };
    sp.items = fromItems; S.tasks = S.tasks || {}; S.tasks[sid] = [];   // its tasks stay where they are
    mark('copysetup'); toast(`Made the space “${spaceName(sid)}”, with a one-time copy of ${spaceName(copyFrom)}’s setup. The two are separate from now on.`);
  } else if (kitId && KITS[kitId].tpl) {
    const tpl = KITS[kitId].tpl; const made = [];
    if ((tpl.tasks || []).length) { S.tasks = S.tasks || {}; S.tasks[sid] = tpl.tasks.map(t => ({ t })); itemsOf(sid).tasks = true; made.push(`${numWord(tpl.tasks.length)} starting tasks`); }
    if (tpl.brief && sp.project) { S.kept.unshift({ t: 'Brief', kind: 'Note', chip: 'Notes & decisions', space: spaceName(sid), from: `Started by the ${KITS[kitId].name} kit`, when: 'just now', profile: S.profile, project: sp.project }); S.projects[sp.project].notes++; made.unshift('a “Brief” note'); }
    if (made.length) toast(`Made the space “${spaceName(sid)}” from the kit “${KITS[kitId].name}”: ${made.join(' and ')}.`);
  }
};

/* Start over also forgets the kits you saved. */
const reset0 = ACT.reset;
ACT.reset = () => { Object.keys(KITS).forEach(id => { if (KITS[id].own && id !== 'client') delete KITS[id]; }); Object.assign(KITS.client, JSON.parse(JSON.stringify(CLIENT0)), { name: 'Client work' }); reset0(); };

hook('sheet', () => ({ tasks: sheetTasks, savekit: sheetSaveKit }[S.sheet] || (() => ''))());
hook('key', e => {
  if (e.key === 'Enter' && e.target.id === 'addq') { e.preventDefault(); const x = (S.addq || '').trim() ? addMatches(S.addq)[0] : addables()[0]; if (x) ACT['add-item']({ dataset: { i: x.id } }); render(); return true; }
  if (e.key === 'Enter' && e.target.id === 'taskNew') { e.preventDefault(); ACT['task-add'](); render(); const el = $('#taskNew'); if (el) el.focus(); return true; }
  if (e.key === 'Enter' && e.target.id === 'skName') { e.preventDefault(); ACT['sk-go'](); render(); return true; }
  return false;
});
const G_SPACE = 'This space';
STEPS.push(
  { id: 'add', g: G_SPACE, t: 'Add to this space', s: 'Set up this space › Add to this space. Type “to-dos”, or “GitHub”.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'add'; S.addq = ''; } },
  { id: 'security', g: G_SPACE, t: 'Security, row by row', s: 'In the space panel, open Security. Each switch is stricter than the Profile.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'setup'; S.secOpen = true; } },
  { id: 'savekit', g: G_SPACE, t: 'Save as a kit, with a template', s: 'Harbor Co. (Work): Set up this space › Save as a kit…. Then New space › A kit.', go: () => { prep('h-kickoff'); ACT['open-savekit'](); } },
  { id: 'copysetup', g: G_SPACE, t: 'Copy a space’s setup, once', s: 'New space › Copy from a space. Its pages and notes stay where they are.', go: () => { prep('article'); S.seen.readOffer = true; ACT['new-space'](); S.ns.how = 'copy'; S.ns.touched = true; S.ns.name = 'Talk rehearsal'; } },
);
