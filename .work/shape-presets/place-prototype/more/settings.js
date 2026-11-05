'use strict';
/* ------------------------------------------------------------------ *
 * Settings (G1–G7, G9, G10): a tab at dunton://settings for the        *
 * current Profile. Answers, Agent Runs (S.agentRuns), Pages (helpers   *
 * for all sites), Appearance (Run colour, layout per space or Profile),*
 * Kits and pins (your kits, learned pins), General, Sites, Links, ...  *
 * Also the browser's own pages as tabs (openBrowserPage) and the pin.  *
 * Not built: Projects Allowed/Never (C20), New spaces start with (C21).*
 * ------------------------------------------------------------------ */

/* ---------------- The browser's own pages, as tabs in the space you are in ---------------- */
const BROWSER_PAGES = { settings: ['Settings', 'S'], downloads: ['Downloads', '↓'], history: ['History', 'H'] };
function openBrowserPage(id) {
  closeFloating(); S.pal = null;
  if (!tabOf(id)) TABS.push({ id, page: id, title: BROWSER_PAGES[id][0], host: null, path: null, fav: BROWSER_PAGES[id][1], favBg: '#6B5B49', ph: `dunton://${id}` });
  const sp = curSpace();
  Object.values(S.spaces).forEach(o => { const i = o.tabs.indexOf(id); if (o !== sp && i >= 0 && o.tabs.length > 1) o.tabs.splice(i, 1); });
  if (!sp.tabs.includes(id)) sp.tabs.push(id);
  enterTab(id);
}

/* ---------------- State ---------------- */
const SET_SECS = [['general', 'General'], ['appearance', 'Appearance'], ['answers', 'Answers'], ['runs', 'Agent Runs'], ['pages', 'Pages'], ['shape', 'Kits and pins'], ['sites', 'Sites'], ['links', 'Links and search'], ['browsing', 'Browsing']];
/* Each page's own subtitle (item 6); the Profile is said once, in the nav. */
const SET_SUB = { general: 'New tabs, and the parts this Profile can turn off.', appearance: 'Where the tabs sit, and the colour of a Run.', answers: 'Replies when you ask a space or a page.',
  runs: 'Jobs that work on their own, and what they may do.', pages: 'Reading view and Glance on every site, unless a site has its own choice.', shape: 'Your kits, and the pins right of the address bar.',
  sites: 'Everything about one site: permissions, Reading view, Glance and arrangements.', links: 'Where searches go and where links open.', browsing: 'History, cookies and clearing them.' };
/* Run colour (G5): Builder 3's Run bar reads runColour(). */
const RUN_COLOURS = { lavender: { name: 'Lavender', ink: '#5A36C9', ground: '#EDE7FE' }, sand: { name: 'Sand', ink: '#7A5A0A', ground: '#F6EBD3' }, sage: { name: 'Sage', ink: '#2F6B4F', ground: '#DCEFE2' }, slate: { name: 'Slate', ink: '#3D4F66', ground: '#E3E8EF' } };
const runColour = () => RUN_COLOURS[S.runColour] || RUN_COLOURS.lavender;
/* Agent Runs (G3, C7): S.agentRuns is the master; runsAllowed(row) says if one kind may start. */
const RUN_ROWS = [['tab', 'Runs in a browser tab', 'A Run may open tabs and read the pages you allow, while you watch.'], ['sched', 'Scheduled Runs', 'A Run may start at a time you set, like Mondays 9:00.'],
  ['outside', 'Outside agents', 'Programs on this Mac that act for you may ask for a Run. You say yes each time.'], ['tidy', 'Tidy Projects on their own', 'Dunton may sort what a Project kept, and tells you what it moved.']];
const runRows = () => S.runRows || (S.runRows = { tab: false, sched: false, outside: false, tidy: false });
const runsAllowed = row => !!S.agentRuns && !!runRows()[row];
/* Answers rows (G2, C6). */
const ANS_ROWS = [['ask', 'Ask this space', 'Questions in the address bar, answered from what the space kept.'], ['sum', 'Summarise what a space kept', 'A short summary, with a source for each point.'],
  ['arrange', 'Arrange a page for Reading view', 'When no layout fits a page, the model arranges it.'], ['services', 'Services you added', 'Hard questions may go to the service you added.']];
function prefsOf(pid = S.profile) {
  S.prefs = S.prefs || {};
  if (!S.prefs[pid]) { const a = profileAnswers(pid); S.prefs[pid] = { ansOpen: false, ans: { ask: true, sum: true, arrange: true, services: true }, model: a === 'off' ? 'mac' : a, key: '', keyAdded: false,
    lib: true, bangs: true, attention: true, engine: 'DuckDuckGo', fromApps: 'last', hist: 'Forever', cookies: true, clear: null, perms: [{ h: 'maps.example', what: 'Location', when: '2 Nov' }] }; }
  return S.prefs[pid];
}

/* ---------------- Open Settings ---------------- */
function openSettings(sec) {
  if (sec) S.setSec = sec; S.setSec = S.setSec || 'general'; S.side = null;
  openBrowserPage('settings'); tabOf('settings').ph = `dunton://settings/${S.setSec}`; mark('settings');
}
ACT['open-settings'] = el => openSettings(el && el.dataset && el.dataset.sec);
['general', 'appearance', 'answers', 'runs', 'pages', 'shape', 'sites'].forEach(sec => { ACT[`open-settings-${sec}`] = () => openSettings(sec); });
ACT['set-sec'] = el => { S.setSec = el.dataset.sec; tabOf('settings').ph = `dunton://settings/${S.setSec}`; const v = $('#view'); if (v) v.scrollTop = 0; };

/* ---------------- Behaviour ---------------- */
ACT['set-answers'] = () => { const p = prefsOf(); if (S.answers === 'off') S.answers = p.model; else { p.model = S.answers; S.answers = 'off'; } mark('set-answers'); };
ACT['set-ans-open'] = () => { prefsOf().ansOpen = !prefsOf().ansOpen; };
ACT['set-ans-row'] = el => { const p = prefsOf(); const k = el.dataset.k; if (k === 'services' && p.model !== 'mac-cloud') return; p.ans[k] = !p.ans[k]; };
ACT['set-model'] = el => { const p = prefsOf(); p.model = el.dataset.m; if (S.answers !== 'off') S.answers = p.model; };
LIVE.setKey = v => { prefsOf().key = v; };
ACT['set-key-add'] = () => { const p = prefsOf(); if (!p.key.trim()) return; p.keyAdded = true; p.key = ''; toast('Key added. It stays on this Mac, and only hard questions use it.'); };
ACT['set-key-remove'] = () => { prefsOf().keyAdded = false; };
ACT['set-runs'] = () => {
  S.agentRuns = !S.agentRuns; const r = runRows();
  if (S.agentRuns && !Object.values(r).some(Boolean)) { r.tab = true; r.sched = true; }   // the two the sample needs; the others stay off
  S.runsOpen = true; mark('set-answers');
};
ACT['set-runs-open'] = () => { S.runsOpen = !S.runsOpen; };
ACT['set-overnight'] = () => { if (!S.agentRuns) return; S.overnight = !S.overnight; mark('set-answers'); };
ACT['set-runrow'] = el => { if (!S.agentRuns) return; const r = runRows(); r[el.dataset.k] = !r[el.dataset.k]; };
ACT['set-runcolour'] = el => { S.runColour = el.dataset.c; mark('set-layout'); };
ACT['set-read'] = el => { S.reading.profile = el.dataset.m; mark('set-pages'); };
ACT['set-glance'] = () => { S.glanceAll = S.glanceAll === false; mark('set-pages'); };
ACT['set-site-reset'] = el => {
  const h = el.dataset.h; const w = el.dataset.w;
  if (w === 'glance') { const o = S.helpersOff[h] || {}; delete o.glance; S.setUndo = () => { (S.helpersOff[h] = S.helpersOff[h] || {}).glance = true; }; }
  else { const prev = S.reading.site[h]; delete S.reading.site[h]; S.setUndo = () => { S.reading.site[h] = prev; }; }
  mark('set-pages'); toast(`${h} follows every site again.`, { act: 'set-undo', label: 'Undo' });
};
ACT['set-space-reset'] = () => { const prev = S.reading.space; S.reading.space = 'follow'; S.setUndo = () => { S.reading.space = prev; }; toast('The space follows every site again.', { act: 'set-undo', label: 'Undo' }); };
ACT['set-arr-forget'] = () => { const plan = S.arrange.plan; S.keptArrangement = false; if (S.arrange.plan === 'done') S.arrange.plan = 'none'; S.setUndo = () => { S.keptArrangement = true; S.arrange.plan = plan; }; toast('Forgot the arrangement for planning.example.', { act: 'set-undo', label: 'Undo' }); };
ACT['set-undo'] = () => { if (S.setUndo) S.setUndo(); S.setUndo = null; S.toast = null; };
ACT['set-lay-own'] = () => { S.layOwn = !S.layOwn; };
ACT['set-sw'] = el => { const p = prefsOf(); p[el.dataset.k] = !p[el.dataset.k]; };
ACT['set-newtab'] = el => { homeOf().view = el.dataset.v; };
ACT['set-perm-remove'] = el => { const p = prefsOf(); p.perms = p.perms.filter(x => x.h !== el.dataset.h); };
ACT['set-clear'] = () => { prefsOf().clear = 'ask'; };
ACT['set-clear-no'] = () => { prefsOf().clear = null; };
ACT['set-clear-go'] = () => { prefsOf().clear = 'done'; };
ACT['set-goto-security'] = () => { closeFloating(); const back = curSpace().tabs.find(id => id !== 'settings'); if (back) enterTab(back); S.menu = 'setup'; S.secOpen = true; };
LIVE.setEngine = v => { prefsOf().engine = v; };
LIVE.setFromApps = v => { prefsOf().fromApps = v; };
LIVE.setHist = v => { prefsOf().hist = v; };

/* Layout (G10): every space, or this Profile, or this space. The most specific one wins. */
const layCfg = () => S.lay || (S.lay = { def: S.layout, profile: {}, space: {} });
const effLayout = sid => { const c = layCfg(); return c.space[sid] || c.profile[S.spaces[sid].profile] || c.def; };
function applyLayout() { S.layout = effLayout(S.space); }
ACT['set-layout-def'] = el => { layCfg().def = el.dataset.l; applyLayout(); try { localStorage.setItem('dunton-place-layout', el.dataset.l); } catch (e) { /* file:// may refuse */ } mark('set-layout'); };
LIVE.setLayP = v => { const c = layCfg(); if (v) c.profile[S.profile] = v; else delete c.profile[S.profile]; applyLayout(); mark('set-layout'); };
LIVE.setLayS = v => { const c = layCfg(); if (v) c.space[S.space] = v; else delete c.space[S.space]; applyLayout(); mark('set-layout'); };
hook('space', sid => { if (S.lay) S.layout = effLayout(sid); });
/* A pick from the guide or the Browser menu changes the layout at the level now in charge. */
const layout0 = ACT.layout;
ACT.layout = el => { const c = S.lay; if (c) { if (c.space[S.space]) c.space[S.space] = el.dataset.l; else if (c.profile[S.profile]) c.profile[S.profile] = el.dataset.l; else c.def = el.dataset.l; } layout0(el); };
const layName = id => (LAYOUTS.find(l => l[0] === id) || [])[1];
hook('browserMenu', () => {
  const c = S.lay; const scope = c && c.space[S.space] ? `For ${esc(spaceName(S.space))} only` : c && c.profile[S.profile] ? `For the ${esc(S.profiles[S.profile].name)} Profile` : 'For every space';
  return `<p class="meta laysc">${scope} · <button class="link" data-act="open-settings-appearance">Change where</button></p>`;
});

/* ---------------- Learned pins (G7, C8) ---------------- */
const pinOf = () => S.pin || (S.pin = { state: 'none', learn: true });
const pinShown = () => { const p = pinOf(); return p.state === 'kept' || (p.state === 'learned' && p.learn); };
hook('toolbar', () => {
  if (!pinShown()) return ''; const p = pinOf(); const by = p.state === 'learned';
  return `<button class="ib pin${by ? ' byuse' : ''}${S.menu === 'pin' ? ' open' : ''}" id="pinbtn" data-act="pin-use" title="Reading view · ${by ? 'pinned by use' : 'pinned by you'} · right-click for more" aria-label="Reading view, ${by ? 'pinned by use' : 'pinned'}">${IC.book}${by ? '<span class="pinmark" aria-hidden="true"></span>' : ''}</button>`;
});
ACT['pin-use'] = () => {
  const t = cur(); if (S.reader[t.id]) { closeReader(); return; }
  if (t.host && READERS.includes(pageOf(t)) && readingFor(t.host).mode !== 'never') { openReader(); mark('pin'); return; }
  toast('This page has no Reading view.');
};
ACT['pin-menu'] = () => { const was = S.menu; closeFloating(); S.menu = was === 'pin' ? null : 'pin'; mark('pin'); };
ACT['pin-unpin'] = () => { const was = pinOf().state; pinOf().state = 'none'; S.menu = null; S.setUndo = () => { pinOf().state = was; }; toast('Unpinned. Dunton pins it again only if you use it more.', { act: 'set-undo', label: 'Undo' }); };
ACT['pin-keep'] = () => { pinOf().state = 'kept'; S.menu = null; toast('Pinned for good. It stays, whatever you use.'); };
ACT['pin-forget'] = () => { const p = pinOf(); if (p.state === 'learned') p.state = 'none'; p.forgot = true; S.menu = null; toast('Forgot what Dunton counted. Pins start from nothing.'); };
ACT['set-learn'] = () => { const p = pinOf(); p.learn = !p.learn; if (!p.learn) { if (p.state === 'learned') p.state = 'none'; p.forgot = true; } };
document.addEventListener('contextmenu', e => { if (!e.target.closest('#pinbtn')) return; e.preventDefault(); ACT['pin-menu'](); render(); });
hook('menu', () => {
  if (S.menu !== 'pin' || !pinShown()) return ''; const by = pinOf().state === 'learned';
  return `<div class="menu" style="${menuAt('pinbtn', 0, 300)};width:300px" id="pinmenu">
    <h3>Reading view · ${by ? 'pinned by use' : 'pinned by you'}</h3>
    <p class="pinwhy">${by ? 'Pinned because you used Reading view on 6 of the last 14 days' : 'You pinned it. It stays until you unpin it.'}</p>
    <button class="mi" data-act="pin-unpin"><span>Unpin</span></button>
    ${by ? '<button class="mi" data-act="pin-keep"><span>Pin for good</span></button>' : ''}
    <div class="hr"></div><button class="mi" data-act="pin-forget"><span>Forget learned choices</span></button>
    <p class="meta" style="padding:2px 10px 8px">Settings › Kits and pins › Pin what I use often</p></div>`;
});

/* ---------------- Drawing ---------------- */
const sw = (act, on, label, extra = '') => `<button class="sw${on ? ' on' : ''}" data-act="${act}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}"${extra}></button>`;
const srow = (name, line, control, cls = '') => `<div class="setrow${cls}"><span class="two"><b>${name}</b>${line ? `<small>${line}</small>` : ''}</span>${control}</div>`;
const grp = (title, sub, body) => `<section class="setgrp"><h2>${title}${sub ? ` <small>${sub}</small>` : ''}</h2>${body}</section>`;
const seg = (act, cur, opts, key = 'm') => `<div class="seg">${opts.map(([v, n]) => `<button class="${cur === v ? 'on' : ''}" data-act="${act}" data-${key}="${v}" aria-pressed="${cur === v}">${n}</button>`).join('')}</div>`;
const sel = (id, cur, opts, label) => `<select id="${id}" class="setsel" aria-label="${esc(label)}">${opts.map(([v, n]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;

function secGeneral() {
  const p = prefsOf(); const nt = homeOf().view || 'page';
  const g9 = [['lib', 'Library', 'Everything you kept, from ⌘K and the space menu.', 'Library in ⌘K and the space menu. What you kept stays in each Project.'],
    ['bangs', 'Bangs', 'Type “!w lens” in the address bar to search Lumen.', 'the ! shortcuts. The address bar searches as usual.'],
    ['attention', 'Attention controls', 'Quiet hours and daily limits for sites that pull you back.', 'the quiet-hours row in the lock menu, and the limits.']];
  return grp('New tabs', '', `<div class="radios">${[['page', 'A page with search and your sites'], ['blank', 'A blank page']].map(([v, n]) => `<button class="radio${nt === v ? ' on' : ''}" data-act="set-newtab" data-v="${v}"><i></i>${n}</button>`).join('')}</div>`)
    + grp('This Profile', 'each one can be off', g9.map(([k, n, line, off]) => srow(n, `${line}<br><span class="offrm">Off removes ${off}</span>`, sw('set-sw', p[k], n, ` data-k="${k}"`))).join(''));
}
function secAppearance() {
  const c = layCfg(); const pf = S.profiles[S.profile].name; const rc = S.runColour || 'lavender';
  const layOpts = LAYOUTS.map(([id, n]) => [id, n]); const own = c.space[S.space] || S.layOwn;
  return grp('Layout', 'where the tabs and the address sit', `
      ${srow('Layout', c.profile[S.profile] ? `The ${esc(pf)} Profile uses ${layName(c.profile[S.profile])}.` : 'Every space, unless one has its own.', seg('set-layout-def', c.def, layOpts, 'l'), ' wrap')}
      ${own ? srow(`This space · ${esc(spaceName(S.space))}`, c.space[S.space] ? `Uses ${layName(c.space[S.space])}.` : 'Pick one for this space only.', sel('setLayS', c.space[S.space] || '', [['', 'Same as every space'], ...layOpts], 'Layout for this space'))
        : `<p class="small" style="padding:4px 0 6px"><button class="link" data-act="set-lay-own">Different for this space…</button></p>`}`)
    + grp('Run colour', 'the edge of a tab while a Run uses it', `
      <div class="swatches">${Object.entries(RUN_COLOURS).map(([id, x]) => `<button class="swatch${rc === id ? ' on' : ''}" data-act="set-runcolour" data-c="${id}" aria-pressed="${rc === id}"><i style="background:${x.ground};border-color:${x.ink}"></i>${x.name}</button>`).join('')}</div>
      <div class="runprev"><b>A Run is using this tab</b><span>Find who made the Cordouan lens · step 2 of 3</span><span class="rpend">Stop</span></div>
      <p class="small">Only you see this colour. It never changes what a Run may do.</p>`);
}
function secAnswers() {
  const p = prefsOf(); const on = S.answers !== 'off';
  const rows = ANS_ROWS.map(([k, n, line]) => { const dis = k === 'services' && p.model !== 'mac-cloud';
    return srow(n, dis ? 'Add a service first, below.' : line, sw('set-ans-row', p.ans[k] && !dis, n, ` data-k="${k}"${dis ? ' aria-disabled="true"' : ''}`), dis ? ' dis' : ''); }).join('');
  return grp('Answers', 'replies when you ask', `
      ${srow('Answers', 'Questions about a page or a Project. Nothing runs while it is off.', sw('set-answers', on, 'Answers'))}
      ${on ? `<button class="setfold" data-act="set-ans-open" aria-expanded="${p.ansOpen}">${p.ansOpen ? '⌄' : '›'} What answers do: ask, summarise, arrange, services</button>${p.ansOpen ? `<div class="setsub">${rows}</div>` : ''}` : ''}`)
    + (on ? grp('Models', 'where the thinking happens', `<div class="radios">${[['mac', 'On this Mac', 'Nothing you keep leaves this Mac.'], ['mac-cloud', 'On this Mac, plus a service I add', 'Hard questions go to a service you trust.']].map(([v, n, s]) => `<button class="radio${p.model === v ? ' on' : ''}" data-act="set-model" data-m="${v}"><i></i>${n}<small>${s}</small></button>`).join('')}</div>
      ${p.model === 'mac-cloud' ? (p.keyAdded ? srow('Your service', 'Key added 4 Nov · stays on this Mac', '<button class="btn small" data-act="set-key-remove">Remove</button>')
        : `<div class="setkey"><input id="setKey" value="${esc(p.key)}" placeholder="Paste a key from a service you trust" aria-label="Service key" autocomplete="off"><button class="btn small" data-act="set-key-add" ${p.key.trim() ? '' : 'disabled'}>Add key</button></div>`) : ''}`) : '');
}
function secRuns() {
  const r = runRows(); const on = !!S.agentRuns;
  return grp('Agent Runs', 'jobs that work on their own', `
    ${srow('Agent Runs', 'Turned on here only, never from a menu or a page.', sw('set-runs', on, 'Agent Runs'))}
    <button class="setfold" data-act="set-runs-open" aria-expanded="${!!S.runsOpen}">${S.runsOpen ? '⌄' : '›'} What a Run may do <span class="meta">${on ? `${Object.values(r).filter(Boolean).length} of 4 on` : 'all off'}</span></button>
    ${S.runsOpen ? `<div class="setsub">${RUN_ROWS.map(([k, n, line]) => srow(n, line, sw('set-runrow', on && r[k], n, ` data-k="${k}"${on ? '' : ' aria-disabled="true"'}`), on ? '' : ' dis')).join('')}
      ${on ? '' : '<p class="small">Turn on Agent Runs first. Each row then has its own switch.</p>'}</div>` : ''}
    ${srow('Review today’s notes overnight', 'On this Mac, at night. It only proposes Instructions; nothing changes until you Adopt.', sw('set-overnight', on && S.overnight, 'Review today’s notes overnight', on ? '' : ' aria-disabled="true"'), on ? '' : ' dis')}
    <p class="small">${on ? 'A Run still shows what it will read and asks you before it starts.' : 'While this is off, a Scheduled Run waits and says “Needs Agent Runs, in Settings”.'}</p>`);
}
function siteChoices() {
  return Object.entries(S.reading.site).filter(([, m]) => m !== 'follow').map(([h, m]) => srow(esc(h), `Reading view: ${m === 'never' ? 'Not offered' : m === 'always' ? 'Always' : 'Offer it'} · 4 Nov`, `<button class="btn small" data-act="set-site-reset" data-h="${esc(h)}" data-w="read">Reset</button>`))
    .concat(Object.entries(S.helpersOff).filter(([, o]) => o.glance).map(([h]) => srow(esc(h), 'Hold a link: off · 4 Nov', `<button class="btn small" data-act="set-site-reset" data-h="${esc(h)}" data-w="glance">Reset</button>`)))
    .concat(S.keptArrangement ? [srow('planning.example', 'Arrangement saved · 4 Nov', '<button class="btn small" data-act="set-arr-forget">Forget</button>')] : [])
    .concat(S.reading.space !== 'follow' ? [srow(`${esc(spaceName('lenses'))} (a space)`, `Reading view: ${MODE_NAME[S.reading.space]}`, '<button class="btn small" data-act="set-space-reset">Reset</button>')] : []);
}
function secPages() {
  const L = S.look; const glance = S.glanceAll !== false; const n = siteChoices().length;
  return grp('Reading view', 'everywhere', `
      ${srow('On long pages', S.reading.profile === 'never' ? 'Off everywhere. The book button stays in the address bar.' : S.reading.profile === 'always' ? 'Long pages open in Reading view.' : 'The book button offers it.', seg('set-read', S.reading.profile, [['offer', 'Offer it'], ['always', 'Always'], ['never', 'Never']]), ' wrap')}
      ${srow('Look', `${L.size} px · ${L.paper[0].toUpperCase() + L.paper.slice(1)} · ${L.width[0].toUpperCase() + L.width.slice(1)}`, `<span class="looks"><span class="seg"><button data-act="look-size" data-d="-1" aria-label="Smaller text">A−</button><button data-act="look-size" data-d="1" aria-label="Larger text">A+</button></span>${seg('look-paper', L.paper, [['paper', 'Paper'], ['white', 'White'], ['dark', 'Dark']], 'p')}${seg('look-width', L.width, [['narrow', 'Narrow'], ['wide', 'Wide']], 'p')}</span>`, ' wrap')}`)
    + grp('Glance', 'a page on top of yours', srow('Hold a link to open it on top', glance ? 'Used twice this week' : 'Links open as normal tabs', sw('set-glance', glance, 'Hold a link to open it on top')))
    + `<p class="small">${n ? `${plural(n, 'site or space')} ${n === 1 ? 'has' : 'have'} a choice of ${n === 1 ? 'its' : 'their'} own.` : 'No site has a choice of its own.'} <button class="link" data-act="set-sec" data-sec="sites">Settings › Sites</button></p>`;
}
function secShape() {
  const mine = kitCards().filter(([, k]) => k.own); const p = pinOf();
  const kitLine = k => { const inc = k.inc || []; const parts = INC.filter(([x]) => inc.includes(x) && !['lock', 'sites', 'noAnswers'].includes(x)).map(([, n]) => n);
    return [k.name, parts.join(', ') || 'nothing kept', inc.includes('lock') ? 'lock when away' : '', k.tpl && k.tpl.brief ? 'starts with a Brief note' : ''].filter(Boolean).join(' · '); };
  return grp('Your kits', `in the ${esc(S.profiles[S.profile].name)} Profile`, `
      ${mine.length ? mine.map(([id, k]) => srow(esc(kitLine(k)), k.tpl && (k.tpl.tasks || []).length ? `And ${plural(k.tpl.tasks.length, 'starting task')}: ${esc(k.tpl.tasks.join(' · '))}` : '', `<button class="btn small" data-act="kit-edit" data-k="${id}">Edit</button>`)).join('')
        : '<p class="meta">No kits of your own yet. Save one from a space: Set up this space › Save as a kit….</p>'}
      ${srow('New kit…', 'Start from a space you like, or from scratch.', '<button class="btn small" data-act="kit-new">New</button>')}`)
    + grp('Pins', 'right of the address bar', `
      ${srow('Pin what I use often', p.learn ? 'Up to two pins. Each shows it was pinned by use.' : `Off.${p.forgot ? ' Dunton forgot what it counted.' : ''}`, sw('set-learn', p.learn, 'Pin what I use often'))}
      ${pinShown() ? srow('Reading view', p.state === 'learned' ? 'Pinned by use · on 6 of the last 14 days' : 'Pinned by you', '<button class="btn small" data-act="pin-unpin">Unpin</button>') : `<p class="meta">${p.learn ? 'Nothing pinned yet.' : 'Pins you choose yourself still stay.'}</p>`}`);
}
function secSites() {
  const p = prefsOf(); const sites = siteChoices();
  return grp('Other sites and spaces', 'Reading view, Glance and arrangements, set for one site from the lock or Aa', sites.length ? sites.join('') : '<p class="meta">None yet. What you choose for one site shows here.</p>')
    + grp('Permissions', 'camera, microphone, location, notifications', `<p class="meta" style="margin-bottom:6px">A site asks the first time. What you allowed:</p>
      ${p.perms.map(x => srow(esc(x.h), `${x.what} · allowed ${x.when}`, `<button class="btn small" data-act="set-perm-remove" data-h="${esc(x.h)}">Remove</button>`)).join('') || '<p class="meta">Nothing allowed.</p>'}`)
    + grp('Sites a space keeps to', '', srow('Only these sites', 'Set for one space, in Set up this space › Security. Links to other sites open in Personal.', '<button class="btn small" data-act="set-goto-security">Open it</button>'));
}
function secLinks() {
  const p = prefsOf();
  return grp('Search', '', srow('Search with', 'When you type words that are not a question for this space.', sel('setEngine', p.engine, [['DuckDuckGo', 'DuckDuckGo'], ['Google', 'Google'], ['Kagi', 'Kagi'], ['Ecosia', 'Ecosia']], 'Search engine')))
    + grp('Links', '', srow('Links from other apps open in', 'Mail, Messages and the rest.', sel('setFromApps', p.fromApps, [['last', 'The space you used last'], ['general', 'General']], 'Links from other apps'))
      + srow('Links from a Banking space', 'Links to other sites open in Personal.', '<span class="meta">Always</span>'));
}
function secBrowsing() {
  const p = prefsOf(); const pf = esc(S.profiles[S.profile].name);
  return grp('History', '', srow('Keep History for', 'Then it is deleted from this Mac.', sel('setHist', p.hist, [['Forever', 'Forever'], ['1 year', '1 year'], ['1 month', '1 month'], ['7 days', '7 days']], 'Keep History for'))
      + srow('Block cookies from other sites', 'Sites you visit keep their own cookies.', sw('set-sw', p.cookies, 'Block cookies from other sites', ' data-k="cookies"')))
    + grp('Clear browsing data', '', p.clear === 'ask' ? `<div class="note" style="margin-top:0">Clear History, cookies and the cache for ${pf}? What you kept stays in its Project.<div class="acts"><button class="btn small" data-act="set-clear-no">Cancel</button><button class="btn small primary danger" data-act="set-clear-go">Clear</button></div></div>`
      : p.clear === 'done' ? `<p class="meta">Cleared 4 Nov. What you kept stays in its Project.</p>` : srow('Clear browsing data…', `History, cookies and the cache, for ${pf} only.`, '<button class="btn small" data-act="set-clear">Clear…</button>'));
}
const SEC_DRAW = { general: secGeneral, appearance: secAppearance, answers: secAnswers, runs: secRuns, pages: secPages, shape: secShape, sites: secSites, links: secLinks, browsing: secBrowsing };
hook('view', t => {
  if (pageOf(t) !== 'settings') return '';
  const sec = S.setSec || 'general'; const pf = esc(S.profiles[S.profile].name);
  return `<div class="setp"><nav class="setnav" aria-label="Settings sections"><p class="setpf">${pf} Profile</p><p class="setpfl">Other Profiles keep their own settings.</p>${SET_SECS.map(([id, n]) => `<button class="${sec === id ? 'on' : ''}" data-act="set-sec" data-sec="${id}" ${sec === id ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav>
    <div class="setmain"><h1>${SET_SECS.find(s => s[0] === sec)[1]}</h1><p class="lead">${SET_SUB[sec]}</p>${SEC_DRAW[sec]()}${drawHooks('settings', sec)}</div></div>`;
});

hook('key', e => {
  if ((e.metaKey || e.ctrlKey) && e.key === ',' && !S.pal) { e.preventDefault(); openSettings(); render(); return true; }
  if (e.key === 'Enter' && e.target.id === 'setKey') { e.preventDefault(); ACT['set-key-add'](); render(); return true; }
  return false;
});
const G_SET = 'Settings';
STEPS.push(
  { id: 'settings', g: G_SET, t: 'Settings', s: 'Browser menu (···) › Settings, or ⌘,. It opens as a tab, for this Profile only.', go: () => { prep('article'); S.seen.readOffer = true; S.menu = 'browser'; } },
  { id: 'set-answers', g: G_SET, t: 'Answers and Agent Runs', s: 'Settings › Answers: open “What answers do”. Then Agent Runs: off until you turn it on here, with “Review today’s notes overnight”. Each Profile keeps its own.', go: () => { prep('article'); S.seen.readOffer = true; openSettings('answers'); } },
  { id: 'set-pages', g: G_SET, t: 'Helpers on every site', s: 'Settings › Pages: Reading view and Glance everywhere. Settings › Sites: the sites with their own choice.', go: () => { prep('article'); S.seen.readOffer = true; S.reading.site['lighthouse-heritage.example'] = 'never'; S.keptArrangement = true; openSettings('pages'); } },
  { id: 'set-shape', g: G_SET, t: 'Your kits', s: 'In Work, Settings › Kits and pins lists Client work. Edit it, or make a New kit.', go: () => { prep('h-kickoff'); openSettings('shape'); } },
  { id: 'pin', g: G_SET, t: 'A pin you earned', s: 'Right of the address bar: Reading view, pinned by use. Right-click it.', go: () => { prep('article'); S.seen.readOffer = true; pinOf().state = 'learned'; } },
  { id: 'set-layout', g: G_SET, t: 'A layout for one space, and the Run colour', s: 'Settings › Appearance: give this space its own layout, then switch spaces. Pick a Run colour.', go: () => { prep('article'); S.seen.readOffer = true; openSettings('appearance'); } },
);
