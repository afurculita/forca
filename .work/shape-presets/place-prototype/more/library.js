'use strict';
/* ------------------------------------------------------------------ *
 * Library and Downloads (L1–L7): the Library panel, open an item where *
 * it lives or in a Glance, drag it into a page, the Skills chip and    *
 * Instructions in search; the Downloads and History pages; Bookmarks.  *
 * Needs more/spaces.js (nextId) and more/settings.js (openBrowserPage). *
 * ------------------------------------------------------------------ */

/* Open a copy of a drawn tab in a space, or the tab already there with the same title. */
function openCopyOf(srcId, sid = S.space, extra = {}) {
  const src = tabOf(srcId); const sp = S.spaces[sid];
  const have = sp.tabs.map(tabOf).find(t => t && t.title === src.title);
  let id = have && have.id;
  if (!id) { id = nextId('c'); TABS.push({ ...src, ...extra, id, page: pageOf(src) }); sp.tabs.push(id); }
  if (sid !== S.space) switchSpace(sid, id); else enterTab(id);
  return id;
}
const spaceIdByName = name => spacesOf(S.profile).find(id => spaceName(id) === name);

/* Where a Library item came from: a drawn tab to copy, a file name, a bookmark's site. */
const LIB_SRC = { 'Optics of lighthouse lenses (PDF)': 'g-optics', 'Cordouan lighthouse — Lumen': 'g-cordouan', 'Fresnel’s 1822 memoir (scan)': 't-memoir' };
const LIB_FILE = { 'Optics of lighthouse lenses (PDF)': 'lenses.pdf', 'Fresnel’s 1822 memoir (scan)': 'memoir-1822-scan.pdf', 'Lens supplier quote': 'lens-supplier-quote.pdf' };
const BOOKMARK_SITE = { 'Lighthouse Directory — lens list': ['lighthouse-directory.example', '/lenses'], 'Fresnel lens kit for kids': ['toys.example', '/fresnel-kit'] };
const fileOf = x => LIB_FILE[x.t] || (x.kind === 'File' ? x.t : null);

/* ---------------- The Library panel ---------------- */
function libItems() {
  const L = S.lib; const q = L.q.trim().toLowerCase(); const here = spaceName(S.space);
  const brought = S.imported && S.imported.bookmarks && S.profile === 'personal' ? [{ t: `Bookmarks from ${S.imported.from}`, kind: 'Bookmarks', chip: 'Pages', group: 'none', space: '—', from: `${S.imported.bookmarks} bookmarks, brought over`, when: 'just now' }] : [];
  // Instructions show only when searched for (L7); Edit opens their Project's Knowledge.
  const lenses = spaceIdByName('Lighthouse lenses');
  const rules = q && lenses ? S.proj.rules.map(r => ({ t: r, kind: 'Instruction', chip: 'Instructions', space: 'Lighthouse lenses', from: 'Followed in every answer and Run', when: '', rule: true, profile: 'personal' })) : [];
  const skills = lenses ? skillsForLibrary() : [];
  // Only this Profile's items (ADR-0025). The group follows the space you are in.
  return [...S.kept, ...(S.madeAdded ? [MADE] : []), ...LIB, ...brought, ...skills, ...rules]
    .filter(x => (x.profile || 'personal') === S.profile)
    .map(x => ({ ...x, chip: x.chip === 'Made' ? 'Made by Runs' : x.chip, group: x.space === '—' ? 'none' : x.space === here ? 'here' : 'other' }));
}
/* Item 14: Downloads and History are chips of the same panel; Projects is a chip (item 1). */
const LIB_CHIPS = ['All', 'Pages', 'Files', 'Notes & decisions', 'Chats', 'Skills', 'Made by Runs', 'Projects', 'Downloads', 'History'];
const BEHIND = ['Skills', 'Made by Runs', 'Projects', 'Downloads', 'History'];   // only under their own chip (ADR-0025 amendment)
const OWN_LIST = ['Projects', 'Downloads', 'History'];   // chips that list something other than kept things
const libIcon = x => x.kind === 'File' ? IC.file : x.kind === 'Tracker' || x.kind === 'Run result' ? IC.table : x.kind === 'Chat' ? IC.ask : x.kind === 'Skill' ? IC.skill : x.kind === 'Instruction' ? IC.sum : IC.knowledge;
const libSmall = x => x.kind === 'Instruction' ? `Instruction · ${esc(x.space)} · followed in every answer and Run`
  : x.kind === 'Skill' ? `Skill · ${esc(x.space)} · ${esc(x.from)}` : x.chip === 'Made by Runs' ? `${x.kind} · made by a Run · ${esc(x.space)} · ${x.when}` : `${x.kind} · ${x.group === 'other' ? esc(x.space) + ' · ' : ''}kept ${x.when}`;
function libCard(sel) {
  const L = S.lib; const isFile = !!fileOf(sel); const canGlance = !['Instruction', 'Skill', 'Tracker'].includes(sel.kind);
  const where = sel.group === 'other' ? `Open in ${esc(sel.space.split(' ›')[0])}` : 'Open';
  let acts;
  if (sel.rule) acts = `<button class="btn small primary" data-act="lib-edit-rule">Edit</button>`;
  else if (sel.kind === 'Skill') acts = `<button class="btn small primary" data-act="lib-go">${sel.group === 'here' ? 'Open on the Project page' : 'Open in Lighthouse lenses'}</button>`;
  else acts = `<button class="btn small primary" data-act="lib-go">${where}</button>
    ${canGlance ? '<button class="btn small" data-act="lib-glance">Open in a Glance</button>' : ''}
    <button class="btn small" data-act="toast-where">Where it came from</button>
    ${isFile ? '<button class="btn small" data-act="lib-drag">Drag into the page</button>' : ''}`;
  // Places 10: a made thing links back to the chat or Run that made it, and its sources.
  const made = sel.chip === 'Made by Runs' && typeof madeItems === 'function' ? madeItems().find(m => m.t === sel.t) : null;
  const back = made ? `<p class="madeback">Made by ${esc(made.by)}, ${esc(made.when)} · from ${esc(made.from)} · <button class="link" data-act="chat-open" data-c="${made.chat}">Open the chat</button></p>` : '';
  const hint = L.hint === 'drag' ? `<p class="small">Drag it from the list onto a page’s upload box.${uploadTabHere() ? ' <button class="link" data-act="go-upload">Go to the workshop tab</button>' : ''}</p>` : '';
  return `<div class="card" style="margin-top:12px"${isFile ? ` draggable="true" data-drag="${esc(sel.t)}"` : ''}><b>${esc(sel.t)}</b>
    <p class="meta">${sel.kind} · ${esc(sel.space)}${sel.from && !made ? ' · ' + esc(sel.from) : ''}</p>${back}
    <div class="acts">${acts}</div>${hint}</div>`;
}
/* ---------------- Projects, findable again (item 1) ---------------- */
/* Each Project carries its Profile, stamped while it has a space, so one in no space still lists in the right Profile. */
function projProfile(pid) { const sid = Object.keys(S.spaces).find(id => S.spaces[id].project === pid); if (sid) S.projects[pid].profile = S.spaces[sid].profile; return S.projects[pid].profile || 'personal'; }
const projSpaces = pid => spacesOf(S.profile).filter(id => S.spaces[id].project === pid);
function libProjects(q) {
  return Object.keys(S.projects).filter(pid => projProfile(pid) === S.profile && (!q || S.projects[pid].name.toLowerCase().includes(q)))
    .map(pid => ({ pid, pr: S.projects[pid], where: S.projects[pid].archived ? 'arch' : projSpaces(pid).length ? 'in' : 'none' }));
}
function projectsList(q) {
  const all = libProjects(q); const groups = [['in', 'In a space'], ['none', 'Not in a space'], ['arch', 'Archived']];
  return groups.map(([g, name]) => { const xs = all.filter(x => x.where === g); if (!xs.length) return '';
    return `<div class="grp">${name} <span>${xs.length}</span></div>` + xs.map(({ pid, pr }) => `<div class="prjrow"><span class="ico">${IC.knowledge}</span><span class="two"><b>${esc(pr.name)}</b><small>${g === 'in' ? projSpaces(pid).map(id => esc(spaceName(id))).join(' · ') : g === 'arch' ? 'Its folder stays on this Mac' : 'Its page and folder stay; no space remembers for it'} · ${keptLine(pr)}</small></span>
      <span class="dlbtns"><button class="btn small" data-act="proj-open" data-p="${pid}">Open its page</button><button class="btn small ghost" data-act="proj-put" data-p="${pid}">Put it in a space…</button></span></div>`).join(''); }).join('')
    || '<p class="meta" style="margin-top:12px">No Project matches.</p>';
}
ACT['proj-open'] = el => { S.side = null; openProjectPage(el.dataset.p); mark('pl-projects'); };
ACT['proj-put'] = el => { closeFloating(); S.put = { pid: el.dataset.p }; S.sheet = 'proj-put'; };
function sheetPut() {
  const pr = S.projects[S.put.pid]; const plain = spacesOf(S.profile).filter(id => !S.spaces[id].project);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:480px" role="dialog" aria-modal="true" aria-label="Put ${esc(pr.name)} in a space">
    <h2>Put “${esc(pr.name)}” in a space</h2><p class="lead">That space remembers for this Project again, and its page joins the tabs. The tabs there stay as they are.</p>
    <div class="sitepick">${plain.map(id => `<button class="mi" data-act="put-go" data-s="${id}"><span class="two"><span>${esc(spaceName(id))}</span><small>A plain space · ${plural(S.spaces[id].tabs.length, 'tab')}</small></span></button>`).join('')}
      <button class="mi" data-act="put-go" data-s="">${IC.plus}<span class="two"><span>A new space for it</span><small>Named “${esc(pr.name)}”</small></span></button></div>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button></div></div></div>`;
}
hook('sheet', () => S.sheet === 'proj-put' ? sheetPut() : '');
ACT['put-go'] = el => {
  const pid = S.put.pid; const pr = S.projects[pid]; let sid = el.dataset.s; const from = S.space;
  if (!sid) { sid = nextId('sp'); S.spaces[sid] = { name: pr.name, profile: S.profile, project: null, parent: null, kit: 'research', tabs: [], tab: null }; }
  const sp = S.spaces[sid]; S.putUndo = { pid, sid, made: !el.dataset.s, kit: sp.kit, archived: !!pr.archived, from };
  sp.project = pid; sp.kit = 'research'; pr.archived = false; if (!sp.tabs.includes(pr.tab)) sp.tabs.push(pr.tab);
  S.sheet = null; S.side = null; mark('pl-projects');
  if (sid === S.space) { S.kit = 'research'; enterTab(pr.tab); } else switchSpace(sid, pr.tab);
  toast(`“${pr.name}” is in ${spaceName(sid)} now. Its page is the last tab.`, [{ act: 'put-undo', label: 'Undo' }]);
};
ACT['put-undo'] = () => {
  const u = S.putUndo; if (!u) return; const sp = S.spaces[u.sid]; const pr = S.projects[u.pid];
  sp.project = null; sp.kit = u.kit; sp.tabs = sp.tabs.filter(id => id !== pr.tab); pr.archived = u.archived;
  if (S.space === u.sid) { if (u.made || !sp.tabs.length) switchSpace(u.from); else { S.kit = u.kit; enterTab(sp.tabs[0]); } }
  if (u.made) delete S.spaces[u.sid];
  S.putUndo = null; S.toast = null;
};
/* Archive marks the Project (the space's Archive lives in more/spaces.js; this wraps it, it does not replace it). */
const archGoCore = ACT['arch-go'], archUndoCore = ACT['arch-undo'];
ACT['arch-go'] = el => { const pr = curProject(); archGoCore(el); if (pr) pr.archived = true; };
ACT['arch-undo'] = el => { const u = S.archUndo; if (u && S.projects[u.pid]) S.projects[u.pid].archived = false; archUndoCore(el); };
/* Any other Project's page, opened while no space holds it, says so and offers the way back. */
hook('project', () => {
  const t = cur(); if (pageOf(t) !== 'project-page') return '';
  const pid = Object.keys(S.projects).find(id => S.projects[id].tab === t.id); if (!pid || projSpaces(pid).length) return '';
  return `<p class="meta pspaces">${S.projects[pid].archived ? 'Archived' : 'Not in a space'} · <button class="link" data-act="proj-put" data-p="${pid}">Put it in a space…</button></p>`;
});

/* ---------------- The Library panel, and the same family as one tab (Expand) ---------------- */
const histRows = q => spacesOf(S.profile).flatMap(sid => S.spaces[sid].tabs.map(tabOf).filter(x => x && x.host && !INTERNAL.includes(pageOf(x))).map(x => ({ x, sid })))
  .filter(r => !q || (r.x.title + ' ' + r.x.host).toLowerCase().includes(q));
const dlHits = q => dlsOf().filter(d => d.profile === S.profile && (!q || (d.f + ' ' + d.from).toLowerCase().includes(q)));
function libBody(inTab) {
  const L = S.lib; const here = spaceName(S.space);
  const all = libItems(); const q = L.q.trim().toLowerCase();
  const match = x => !q || (x.rule ? x.t : x.t + ' ' + x.kind + ' ' + x.space).toLowerCase().includes(q);
  const kept = c => all.filter(x => match(x) && (x.rule ? c === 'All' : c === 'All' ? !BEHIND.includes(x.chip) : x.chip === c));
  const count = c => c === 'Projects' ? libProjects(q).length : c === 'Downloads' ? dlHits(q).length : c === 'History' ? histRows(q).length : kept(c).length;
  const own = OWN_LIST.includes(L.chip);
  const hits = own ? [] : kept(L.chip).filter(x => !L.group || x.group === L.group);
  const n = own ? count(L.chip) : hits.length;
  // Item 14: never "nothing" when something matches under another chip. Say where, with counts and links.
  const others = LIB_CHIPS.filter(c => c !== L.chip && c !== 'All' && (L.chip === 'All' ? BEHIND.includes(c) : true)).map(c => [c, count(c)]).filter(([, k]) => k);
  const elsewhere = others.length ? `${n ? 'Also' : 'These match'}: ${others.map(([c, k]) => `<button class="link" data-act="lib-chip" data-c="${esc(c)}">${esc(c)} · ${k}</button>`).join(' · ')}` : '';
  const summary = q ? `<p class="meta lsum">${n ? `${n} under ${esc(L.chip)} match “${esc(L.q.trim())}”.` : `Nothing under ${esc(L.chip)} matches “${esc(L.q.trim())}”.`} ${elsewhere}${!n && !others.length ? 'Nothing in Library, Downloads or History matches.' : ''}</p>`
    : `<p class="meta">${own ? plural(n, L.chip === 'Projects' ? 'Project' : L.chip === 'Downloads' ? 'download' : 'page') : `${n} kept thing${n === 1 ? '' : 's'} · grouped by where they live`}</p>`;
  const groups = [['here', `This space · ${here}`], ['other', `Other spaces in ${S.profiles[S.profile].name}`], ['none', 'Your bookmarks · in no space']];
  const sel = L.sel != null ? all.find(x => x.t === L.sel) : null;
  const drag = x => fileOf(x) || x.kind === 'Page' ? ` draggable="true" data-drag="${esc(x.t)}"` : '';
  const list = L.chip === 'Projects' ? projectsList(q)
    : L.chip === 'Downloads' ? `<div class="dllist">${dlHits(q).map(dlRow).join('')}</div>${curProject() ? '' : '<p class="small">This space keeps nothing, so Keep and Attach wait for a Project.</p>'}`
    : L.chip === 'History' ? `<p class="flab">Today · 4 Nov</p><div class="dllist">${histRows(q).map((r, i) => histRow(r, i)).join('')}</div>`
    : groups.map(([g, name]) => { const items = hits.filter(x => x.group === g); if (!items.length) return '';
      return `<div class="grp">${name} <span>${items.length}</span></div>` + items.map(x => `<button class="item${L.sel === x.t ? ' sel' : ''}" data-act="lib-sel" data-t="${esc(x.t)}"${drag(x)}><span class="ico">${libIcon(x)}</span><span class="two"><span>${esc(x.t)}</span><small>${libSmall(x)}</small></span></button>`).join(''); }).join('');
  return `<div class="lsearch">${IC.search}<input id="libq" value="${esc(L.q)}" placeholder="Search everything you kept" aria-label="Search Library"><span class="k">⌘K</span></div>
    <div class="chips" role="group" aria-label="Show">${LIB_CHIPS.map(c => `<button class="chip${L.chip === c ? ' on' : ''}" aria-pressed="${L.chip === c}" data-act="lib-chip" data-c="${esc(c)}">${c}</button>`).join('')}</div>
    <div class="${inTab ? 'libtabbody' : 'scroll'}" style="padding-top:0">
      ${L.group ? `<p class="lfilter">Showing only your bookmarks · <button class="link" data-act="lib-all">Show everything</button></p>` : ''}
      ${summary}${list}
      ${sel && !own ? libCard(sel) : ''}
    </div>`;
}
hook('side', () => {
  if (!S.side || S.side.kind !== 'lib') return '';
  return `<aside class="side" id="lib"><header>${IC.library}<b>Library</b><span class="meta">${esc(S.profiles[S.profile].name)} Profile</span><span class="grow"></span>
      <button class="btn small" data-act="lib-expand">${IC.expand} Expand</button><button class="ib" data-act="side-close" aria-label="Close Library">${IC.close}</button></header>
    ${libBody(false)}
    <div class="foot">Only this Profile. Nothing here goes to a model unless you add it to a space.</div></aside>`;
});
/* Expand: the whole family (kept things, Projects, Downloads, History) as one tab at dunton://library. */
BROWSER_PAGES.library = ['Library', 'L'];
ACT['lib-expand'] = () => { S.side = null; openBrowserPage('library'); mark('library'); };
hook('view', t => pageOf(t) !== 'library' ? '' : `<div class="bpage libpage"><h1>Library</h1><p class="lead">Everything you kept in the ${esc(S.profiles[S.profile].name)} Profile, your Projects, Downloads and History.</p>${libBody(true)}</div>`);
ACT['lib-all'] = () => { S.lib.group = null; };
ACT['lib-sel'] = el => { S.lib.sel = S.lib.sel === el.dataset.t ? null : el.dataset.t; S.lib.hint = null; };
const libSel = () => libItems().find(x => x.t === S.lib.sel);

/* Open it where it lives (L4): the label changes to that space. */
ACT['lib-go'] = () => {
  const x = libSel(); if (!x) return;
  if (x.kind === 'Skill') { toLensesPart('skills'); return; }
  if (x.space === '—') { openBookmark(x); return; }
  const sid = spaceIdByName(x.space) || S.space;
  if (x.tabId && S.spaces[sid].tabs.includes(x.tabId)) { if (sid !== S.space) switchSpace(sid, x.tabId); else enterTab(x.tabId); return; }
  if (LIB_SRC[x.t]) { openCopyOf(LIB_SRC[x.t], sid); return; }
  if (sid !== S.space) switchSpace(sid);
  if (x.kind === 'Chat') { S.side = { kind: 'ask', q: x.t }; return; }
  if (!openProjectPage()) return;
  if (x.kind === 'Tracker') ACT['open-made']();
  else if (x.kind === 'Note' || x.kind === 'Decision') { if (S.spaces[sid].project === 'lenses') openKept(x); }
};
function openBookmark(x) {
  const [host, path] = BOOKMARK_SITE[x.t] || ['bookmark.example', '/']; const sp = curSpace();
  const have = sp.tabs.map(tabOf).find(t => t.title === x.t);
  const id = have ? have.id : nextId('bm');
  if (!have) { TABS.push({ id, page: 'bookmark', title: x.t, host, path, fav: x.t[0], favBg: '#5E6B4E' }); sp.tabs.push(id); }
  enterTab(id);
}
hook('view', t => pageOf(t) !== 'bookmark' ? '' : `<div class="bmpage"><p class="kick">${esc(t.host)}</p><h1>${esc(t.title)}</h1>
  <p>A page from your bookmarks. It opened in ${esc(spaceName(S.space))}, the space you are in, because a bookmark lives in no space.</p><div class="bmimg"></div></div>`);

/* Open it on top of the page (L5). */
ACT['lib-glance'] = () => {
  const x = libSel(); if (!x) return;
  const body = x.kind === 'Note' || x.kind === 'Decision' ? (KEPT_TEXT[x.t] || x.t) : x.kind === 'Chat' ? 'Your chat, with the answers and their sources, as you left it.' : `Kept ${x.when} in ${x.space}.`;
  GLANCES.lib = { url: `${x.from} › ${x.t}`, h: x.t, p: [`${x.kind} · ${x.space}`, body] };
  openGlance('lib'); if (S.glance) S.glance.explain = false;
};
ACT['lib-edit-rule'] = () => { toLensesPart(null); S.proj.editing = { text: S.proj.rules.join('\n') }; };

/* ---------------- Drag a file from Library into a page (L6) ---------------- */
const uploadTabHere = () => curSpace().tabs.find(id => pageOf(tabOf(id)) === 'upload');
ACT['go-upload'] = () => { const id = uploadTabHere(); if (id) enterTab(id); };
ACT['lib-drag'] = () => { const x = libSel(); if (pageOf(cur()) === 'upload') attachUpload(x.t); else S.lib.hint = 'drag'; };
function attachUpload(title) {
  const x = libItems().find(i => i.t === title); if (!x) return;
  const f = fileOf(x);
  S.upload = f && /\.pdf$/.test(f) ? { f, space: x.space, size: (DOWNLOADS.find(d => d.f === f) || {}).size || '1.2 MB' } : { bad: x.t };
}
ACT['up-remove'] = () => { S.upload = null; };
document.addEventListener('dragstart', e => {
  const it = e.target.closest && e.target.closest('[data-drag]'); if (!it) return;
  e.dataTransfer.setData('text/plain', it.dataset.drag); e.dataTransfer.effectAllowed = 'copy';
  const z = $('#dropzone'); if (z) z.classList.add('ready');
});
document.addEventListener('dragend', () => { const z = $('#dropzone'); if (z) z.classList.remove('ready', 'over'); });
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('#dropzone'); if (!z) return; e.preventDefault(); z.classList.add('over'); });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('#dropzone'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('#dropzone'); if (!z) return;
  e.preventDefault(); attachUpload(e.dataTransfer.getData('text/plain')); render();
});
hook('view', t => {
  if (pageOf(t) !== 'upload') return '';
  const u = S.upload;
  const zone = u && u.f
    ? `<div class="drop done" id="dropzone">${IC.file}<span class="two"><b>${esc(u.f)} · ${esc(u.size)}</b><small>From Library · ${esc(u.space)}</small></span><button class="upx" data-act="up-remove">Remove</button></div>`
    : `<div class="drop" id="dropzone"><b class="d0">Drop a PDF here to upload</b><b class="d1">Drop to attach</b><small>or choose a file</small>${u && u.bad ? `<p class="uperr">“${esc(u.bad)}” is a page, not a PDF. Drag a file.</p>` : ''}</div>`;
  return `<div class="up"><div class="up-top"><b>Lens-maker’s workshop</b><span>Members</span><span>Events</span><span class="on">Submit</span></div>
    <div class="up-body"><h1>Submit a drawing</h1><p>Share a lens drawing with the workshop. We print the best ones in the spring newsletter.</p>
      <label>Title<input placeholder="For example: 4th-order lens, cross-section" aria-label="Drawing title"></label>
      ${zone}<button class="up-btn" data-act="noop">Submit drawing</button></div></div>`;
});

/* ---------------- Downloads (L1) ---------------- */
const DOWNLOADS = [
  { f: 'lenses.pdf', from: 'optics-archive.example', size: '2.1 MB', when: '2 days ago', profile: 'personal', state: 'kept', space: 'Lighthouse lenses' },
  { f: 'memoir-1822-scan.pdf', from: 'memoirs-archive.example', size: '14.8 MB', when: '3 weeks ago', profile: 'personal' },
  { f: 'desk-lamp-receipt.pdf', from: 'shop.example', size: '84 KB', when: 'yesterday', profile: 'personal' },
  { f: 'lens-supplier-quote.pdf', from: 'quotes.lens-supply.example', size: '310 KB', when: '1 month ago', profile: 'work', state: 'attached', space: 'Harbor Co.' },
];
const dlsOf = () => S.dls || (S.dls = DOWNLOADS.map(d => ({ ...d })));
LIVE.dlq = v => { S.dlq = v; };
/* Item 14: the Browser menu's Library, History, Downloads and Bookmarks all open the one Library panel. */
ACT['open-downloads'] = () => { closeFloating(); S.lib.chip = 'Downloads'; S.lib.group = null; S.lib.sel = null; S.side = { kind: 'lib' }; mark('downloads'); };
/* Keep: in this space's Files, and answers can use it. Attach: in its Files only. Both join Library. */
function dlTo(f, how) {
  const d = dlsOf().find(x => x.f === f); const pr = curProject(); if (!d || !pr) return;
  d.state = how; d.space = spaceName(S.space);
  filesOf(curSpace().project).push({ f: d.f, from: d.from, size: d.size, when: 'just now', how });
  S.kept.unshift({ t: d.f, kind: 'File', chip: 'Files', space: d.space, from: how === 'kept' ? d.from : 'A download you attached', when: 'just now', profile: S.profile, project: curSpace().project, dl: true });
  toast(how === 'kept' ? `Kept ${d.f} in ${pr.name}. Answers there can use it, and Library finds it.` : `Attached ${d.f} to ${pr.name}’s Files. Library finds it; answers don’t read it.`, { act: 'dl-undo', label: 'Undo' });
  S.dlUndo = f;
}
ACT['dl-keep'] = el => dlTo(el.dataset.f, 'kept');
ACT['dl-attach'] = el => dlTo(el.dataset.f, 'attached');
ACT['dl-undo'] = () => {
  const f = S.dlUndo; const d = dlsOf().find(x => x.f === f); if (!d) return;
  const i = S.kept.findIndex(x => x.dl && x.t === f); if (i >= 0) { const [x] = S.kept.splice(i, 1); const files = filesOf(x.project); const j = files.findIndex(y => y.f === f); if (j >= 0) files.splice(j, 1); }
  delete d.state; delete d.space; S.toast = null;
};
ACT['dl-lib'] = el => { S.lib.q = el.dataset.f.replace(/\.pdf$/, ''); S.lib.chip = 'Files'; S.lib.group = null; S.side = { kind: 'lib' }; };
hook('view', t => {
  if (pageOf(t) !== 'downloads') return '';
  const q = (S.dlq || '').trim().toLowerCase(); const mine = dlsOf().filter(d => d.profile === S.profile);
  const hits = mine.filter(d => !q || (d.f + ' ' + d.from).toLowerCase().includes(q));
  const pr = curProject();
  return `<div class="bpage"><h1>Downloads</h1><p class="lead">Files you downloaded in the ${esc(S.profiles[S.profile].name)} Profile. Keep one in a space and it joins Library.</p>
    <div class="lsearch bsearch">${IC.search}<input id="dlq" value="${esc(S.dlq || '')}" placeholder="Search Downloads" aria-label="Search Downloads" autocomplete="off"></div>
    <p class="meta">${q ? `${hits.length} of ${mine.length} match “${esc(S.dlq.trim())}”` : plural(mine.length, 'download')}${q ? ' · <button class="link" data-act="dl-clear">Show all</button>' : ''}</p>
    <div class="dllist">${hits.map(dlRow).join('') || '<p class="meta" style="padding:12px 0">No download matches.</p>'}</div>
    ${pr ? `<p class="small">Keep in this space: in ${esc(pr.name)}’s Files, and answers there can use it. Attach: in its Files, but answers don’t read it.</p>`
      : `<div class="note">This space keeps nothing, so Keep and Attach wait for a Project. <button class="link" data-act="make-project">Make this a Project…</button></div>`}</div>`;
});
function dlRow(d) {
  const pr = curProject();
  return `<div class="dlrow"><span class="ico">${IC.file}</span><span class="two"><b>${esc(d.f)}</b><small>${esc(d.from)} · ${d.size} · ${d.when}</small></span>
    ${d.state ? `<span class="dlst">${d.state === 'kept' ? 'Kept in' : 'Attached in'} ${esc(d.space)}</span><button class="btn small" data-act="dl-lib" data-f="${esc(d.f)}">Show in Library</button>`
      : pr ? `<span class="dlbtns"><button class="btn small primary" data-act="dl-keep" data-f="${esc(d.f)}">Keep in this space</button><button class="btn small" data-act="dl-attach" data-f="${esc(d.f)}">Attach</button></span>` : ''}</div>`;
}
ACT['dl-clear'] = () => { S.dlq = ''; };

/* ---------------- History (L2) and Bookmarks (L3) ---------------- */
const INTERNAL = ['newtab', 'settings', 'downloads', 'history', 'project-page', 'project', 'library', 'chat', 'chats', 'runs', 'skills', 'files'];
LIVE.hq = v => { S.hq = v; };
ACT['open-history'] = () => { closeFloating(); S.lib.chip = 'History'; S.lib.group = null; S.lib.sel = null; S.side = { kind: 'lib' }; mark('history'); };
const histTime = i => { const m = 58 - i * 6; return m >= 0 ? `9:${String(m).padStart(2, '0')}` : `8:${String(60 + m).padStart(2, '0')}`; };
const histRow = (r, i) => `<button class="hrow" data-act="hist-go" data-s="${r.sid}" data-t="${r.x.id}"><span class="htime">${histTime(i)}</span>${favHTML(r.x)}<span class="two"><b>${esc(r.x.title)}</b><small>${esc(r.x.host)} · ${esc(spaceName(r.sid))}</small></span></button>`;
ACT['hist-go'] = el => { S.side = null; const sid = el.dataset.s; if (sid !== S.space) switchSpace(sid, el.dataset.t); else enterTab(el.dataset.t); };
hook('view', t => {
  if (pageOf(t) !== 'history') return '';
  const q = (S.hq || '').trim().toLowerCase(); let n = 0;
  const rows = spacesOf(S.profile).flatMap(sid => S.spaces[sid].tabs.map(tabOf).filter(x => x && x.host && !INTERNAL.includes(pageOf(x))).map(x => ({ x, sid })))
    .filter(r => !q || (r.x.title + ' ' + r.x.host).toLowerCase().includes(q));
  const time = () => { const m = 58 - (n++) * 6; return m >= 0 ? `9:${String(m).padStart(2, '0')}` : `8:${String(60 + m).padStart(2, '0')}`; };
  return `<div class="bpage"><h1>History</h1><p class="lead">Pages you opened in the ${esc(S.profiles[S.profile].name)} Profile. Other Profiles keep their own.</p>
    <div class="lsearch bsearch">${IC.search}<input id="hq" value="${esc(S.hq || '')}" placeholder="Search History" aria-label="Search History" autocomplete="off"></div>
    <p class="flab">Today · 4 Nov</p>
    <div class="dllist">${rows.map(r => `<button class="hrow" data-act="hist-go" data-s="${r.sid}" data-t="${r.x.id}"><span class="htime">${time()}</span>${favHTML(r.x)}<span class="two"><b>${esc(r.x.title)}</b><small>${esc(r.x.host)} · ${esc(spaceName(r.sid))}</small></span></button>`).join('') || '<p class="meta" style="padding:12px 0">Nothing in History matches.</p>'}</div></div>`;
});
ACT['open-bookmarks'] = () => { closeFloating(); S.lib.q = ''; S.lib.chip = 'Pages'; S.lib.sel = null; S.lib.group = 'none'; S.side = { kind: 'lib' }; mark('bookmarks'); };

/* ---------------- Keys and guide ---------------- */
hook('key', e => {
  const cmd = e.metaKey || e.ctrlKey; if (!cmd || S.pal) return false;
  if (e.altKey && e.code === 'KeyL') { e.preventDefault(); ACT['open-downloads'](); render(); return true; }
  if (!e.altKey && !e.shiftKey && e.key.toLowerCase() === 'y') { e.preventDefault(); ACT['open-history'](); render(); return true; }
  return false;
});
const G_LIB = 'Library';
/* Two Projects no space holds: one left by "Make this a plain space", one archived (guide only). */
TABS.push({ id: 'pp-keepers', page: 'project-page', title: 'Keepers’ logs', host: null, path: null, fav: '●', favBg: '#E4599B' }, { id: 'pp-bridges', page: 'project-page', title: 'Harbour bridges', host: null, path: null, fav: '●', favBg: '#E4599B' });
function seedLoneProjects() {
  S.projects.keepers = { name: 'Keepers’ logs', pages: 7, notes: 2, decisions: 0, tab: 'pp-keepers', profile: 'personal' };
  S.projects.bridges = { name: 'Harbour bridges', pages: 4, notes: 1, decisions: 0, tab: 'pp-bridges', profile: 'personal', archived: true };
}
STEPS.push(
  { id: 'libopen', g: G_LIB, t: 'Open a thing where it lives', s: 'In Library, pick “Fresnel’s 1822 memoir”, then “Open in Thesis”. Or “Open in a Glance”.', go: () => { prep('article'); S.seen.readOffer = true; S.side = { kind: 'lib' }; S.lib.sel = 'Fresnel’s 1822 memoir (scan)'; } },
  { id: 'libfind', g: G_LIB, t: 'Instructions and Skills in Library', s: 'Search “UK spelling”: the Instruction, with Edit. Skills sit behind their chip.', go: () => { prep('article'); S.seen.readOffer = true; S.side = { kind: 'lib' }; S.lib.q = 'UK spelling'; } },
  { id: 'libdrag', g: G_LIB, t: 'Drag a file into a page', s: 'The workshop tab takes a PDF. Drag “Optics of lighthouse lenses (PDF)” from Library onto its box.', go: () => { prep('article'); S.seen.readOffer = true; const id = 'upload'; if (!tabOf(id)) TABS.push({ id, page: 'upload', title: 'Lens-maker’s workshop — submit a drawing', host: 'lensmakers.example', path: '/submit', fav: 'W', favBg: '#4B3F72' }); S.spaces.lenses.tabs.push(id); S.tab = id; S.side = { kind: 'lib' }; S.lib.q = 'optics'; } },
  { id: 'downloads', g: G_LIB, t: 'Downloads', s: 'Downloads is a chip in Library (⌥⌘L opens it). Keep a download in this space. Expand makes the whole Library one tab.', go: () => { prep('article'); S.seen.readOffer = true; S.lib.q = ''; S.lib.chip = 'Downloads'; S.side = { kind: 'lib' }; } },
  { id: 'history', g: G_LIB, t: 'History and Bookmarks', s: 'Browser menu (···) › History (⌘Y) or Bookmarks: both open the Library panel, on their chip.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'browser'; } },
  { id: 'libnone', g: G_LIB, t: 'Search never says “nothing” wrongly', s: 'Under Files, search “compare”: nothing there, but it says where it does match, with counts.', go: () => { prep('article'); S.seen.readOffer = true; S.side = { kind: 'lib' }; S.lib.chip = 'Files'; S.lib.q = 'compare'; } },
  { id: 'pl-projects', g: G_LIB, t: 'Find a Project again', s: 'Library › Projects: in a space, not in a space, archived. “Open its page” or “Put it in a space…”.', go: () => { prep('article'); S.seen.readOffer = true; seedLoneProjects(); S.side = { kind: 'lib' }; S.lib.q = ''; S.lib.chip = 'Projects'; } },
  { id: 'pl-made', g: G_LIB, t: 'Made by Runs', s: 'A shelf in Library. Each made thing links back to the chat or Run that made it, and its sources.', go: () => { prep('article'); S.seen.readOffer = true; S.madeAdded = true; S.side = { kind: 'lib' }; S.lib.q = ''; S.lib.chip = 'Made by Runs'; S.lib.sel = 'Lens orders'; } },
);
