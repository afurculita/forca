'use strict';
/* ------------------------------------------------------------------ *
 * Pages for the other spaces' tabs, the New tab page (H1–H3), the      *
 * first return to a Project (S14), and the Project page of a Project   *
 * other than Lighthouse lenses. Needs more/spaces.js first.            *
 * ------------------------------------------------------------------ */

/* Tabs the re-entry step reopens (S14). */
TABS.push(
  { id: 'r-optics', page: 'pdf', pdfPage: 12, title: 'Optics of lighthouse lenses (PDF)', host: 'optics-archive.example', path: '/lenses.pdf', fav: 'O', favBg: '#7A4E2D' },
  { id: 'r-fresnel', page: 'article', title: 'Fresnel lens — how lighthouses reach the horizon', host: 'lighthouse-heritage.example', path: '/fresnel-lens', fav: 'L', favBg: '#8A6A3B', layout: 'Article' },
  { id: 'r-cordouan', page: 'wiki', edited: true, title: 'Cordouan lighthouse — Lumen', host: 'lumen-encyclopedia.example', path: '/p/Cordouan_Lighthouse', fav: 'W', favBg: '#6B6F5E' },
);

/* ---------------- Sample pages ---------------- */
const SITES = {
  wiki: t => `<div class="wk"><div class="wk-top"><b>LUMEN</b><span>A shared book of places</span><input value="" placeholder="Search Lumen" aria-label="Search Lumen"></div>
    <h1>Cordouan Lighthouse</h1><p class="wk-sub">From Lumen, a shared book of places${t.edited ? ' · <span class="wk-edit">Edited 2 days ago</span>' : ''}</p>
    <div class="wk-box"><b>Cordouan Lighthouse</b><div class="wk-img"></div><dl><dt>Location</dt><dd>Gironde estuary, France</dd><dt>First lit</dt><dd>1611</dd><dt>Lens</dt><dd>First-order Fresnel lens, 1823</dd><dt>Height</dt><dd>67.5 m</dd></dl></div>
    <p>The <b>Cordouan Lighthouse</b> stands on a rock shelf at the mouth of the Gironde. It is the oldest lighthouse in France still in use.</p>
    <p>In 1823 it received the first lens built to Augustin Fresnel’s design, a ring of prisms that sent the light to the horizon.</p>
    <p>Visitors reach it by boat at low tide and climb 301 steps to the lantern room.</p></div>`,
  pdf: t => `<div class="pdf"><div class="pdf-bar"><span>lenses.pdf</span><span>Page ${t.pdfPage || 1} of 40</span><span>− 100% +</span></div>
    <div class="pdf-page"><p class="pdf-k">OPTICS OF LIGHTHOUSE LENSES · ${t.pdfPage ? 'CHAPTER 3' : 'CONTENTS'}</p>
    <h2>${t.pdfPage ? 'Lens orders and focal length' : 'Optics of Lighthouse Lenses'}</h2>
    <p>${t.pdfPage ? 'The six orders are set by focal length, from 920 mm for the first order to 150 mm for the sixth. Table 3.1 gives the size of each.' : '1. The problem of the solid lens · 2. Fresnel’s rings · 3. Lens orders and focal length · 4. Clockwork and signatures'}</p>
    <div class="pdf-fig"></div><p>Fig. ${t.pdfPage ? '3.2' : '1'} — a first-order lens in section.</p></div></div>`,
  inbox: () => `<div class="mail"><div class="mail-top"><b>Mail</b><input value="" placeholder="Search mail" aria-label="Search mail"></div>
    <div class="mail-list">${[['Maritime Museum', 'Your talk on 12 March: room and timing', '09:12'], ['Harbour Lighting', 'Your order has shipped', 'Yesterday'], ['Lens Society', 'Newsletter: the Bell Rock restoration', 'Mon'], ['Sam', 'Photos from Cordouan', 'Sun']].map(m => `<div class="mail-row"><b>${m[0]}</b><span>${m[1]}</span><span class="meta">${m[2]}</span></div>`).join('')}</div></div>`,
  drawing: t => `<div class="draw"><div class="draw-top"><b>Drawings</b><span>${esc(t.title)}</span></div><div class="draw-sheet"><svg viewBox="0 0 400 260" width="100%" height="260" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M200 30v200"/><path d="M120 60q80-40 160 0M110 100q90-40 180 0M110 160q90 40 180 0M120 200q80 40 160 0"/><circle cx="200" cy="130" r="14"/><path d="M214 130h150M186 130H36" stroke-dasharray="4 4"/></svg><p class="meta">Pencil, scanned · ${esc(t.title)}</p></div></div>`,
  memoir: () => `<div class="pdf"><div class="pdf-bar"><span>Memoirs Archive · scanned papers</span><span>Page 1 of 138</span></div>
    <div class="pdf-page"><p class="pdf-k">MÉMOIRE · 1822</p><h2>Mémoire sur un nouveau système d’éclairage des phares</h2><p>Augustin Fresnel. Lu à l’Académie des sciences, le 29 juillet 1822.</p><div class="pdf-fig"></div></div></div>`,
  bank: () => `<div class="bank"><div class="bank-top"><b>Northwind Bank</b><span>Accounts</span><span>Payments</span><span>Cards</span><span>Sign out</span></div>
    <h1>Accounts</h1><div class="bank-acc"><span>Current account ·· 4471</span></div>
    <table class="bank-tx"><thead><tr><th>Date</th><th>Payee</th><th>Amount</th></tr></thead><tbody>
      <tr><td>3 Nov</td><td>Harbour Lighting</td><td>−£84.00</td></tr><tr><td>1 Nov</td><td>Salary</td><td>+£2,140.00</td></tr>
      <tr><td>28 Oct</td><td>lots.auction-house.example</td><td>−£120.00</td></tr><tr><td>21 Oct</td><td>Maritime Museum membership</td><td>−£45.00</td></tr></tbody></table>
    <p class="bank-promo">Saving for something? <a class="bank-out" data-act="bank-out">Compare savings rates on rates.example</a></p></div>`,
  rates: () => `<div class="wk"><div class="wk-top"><b>Rates</b><span>Savings compared</span></div><h1>Easy-access savings, compared</h1><p>12 accounts, sorted by rate. Updated this morning.</p></div>`,
  brief: () => `<div class="brief"><p class="meta">Harbor Co. · a note from the Client work kit</p><h1>Kickoff notes — Harbor Co.</h1>
    <h2>Brief</h2><h3>Who the client is</h3><p class="empty">Write here.</p><h3>What they want</h3><p class="empty">Write here.</p><h3>By when</h3><p class="empty">Write here.</p>
    <h2>Tasks</h2><ul class="tasks"><li class="done">Kickoff call</li><li>Collect logins</li><li>Agree scope</li></ul></div>`,
  calendar: () => `<div class="wk"><div class="wk-top"><b>Calendar</b><span>November 2026</span></div><h1>This week</h1><p>Thu 5 · Lens Society meeting, 19:00</p><p>Fri 6 · Desk lamp arrives</p></div>`,
  news: () => `<div class="wk"><div class="wk-top"><b>News</b><span>Today</span></div><h1>Bell Rock lighthouse lens returns after restoration</h1><p>The lens was taken down in 2024 for cleaning and re-seating of its prisms.</p></div>`,
  maps: () => `<div class="wk"><div class="wk-top"><b>Maps</b><span>Cordouan, France</span></div><div class="map-ph"></div></div>`,
};
hook('view', t => { const fn = SITES[pageOf(t)]; return fn ? fn(t) : ''; });

/* ---------------- The New tab page (H1), its quiet lines (H2, H3), and the first return (S14) ---------------- */
const homeOf = () => { S.home = S.home || {}; S.home[S.profile] = S.home[S.profile] || { opened: 0, view: null, projectLines: 0, projectNo: false }; return S.home[S.profile]; };
const plainTabs = sp => sp.tabs.filter(id => pageOf(tabOf(id)) !== 'newtab').length;
/* Which quiet line this new tab shows. Decided once, when the tab opens. */
function lineForNewTab() {
  const h = homeOf(); h.opened++;
  if (!h.view && h.opened <= 3) return 'view';
  if (!curProject() && plainTabs(curSpace()) >= 4 && !h.projectNo && h.projectLines < 3) { h.projectLines++; return 'project'; }
  return null;
}
ACT['new-tab'] = () => { closeFloating(); const line = lineForNewTab(); const id = addNewTab(S.space, { line, blank: homeOf().view === 'blank' }); enterTab(id); mark('newtab'); };
ACT['nv-answer'] = el => { homeOf().view = el.dataset.v; cur().line = null; };
ACT['h2-no'] = () => { homeOf().projectNo = true; cur().line = null; };
ACT['nt-go'] = el => {
  const sp = curSpace(); const old = S.tab; const pg = el.dataset.p;
  const names = { inbox: ['Inbox', 'mail.example', 'M', '#2F6B4F'], calendar: ['Calendar', 'calendar.example', 'C', '#3F5FA8'], news: ['News', 'news.example', 'N', '#8A2D2D'], maps: ['Maps', 'maps.example', 'M', '#2E7D5B'] }[pg];
  const id = nextId('x'); TABS.push({ id, page: pg, title: names[0], host: names[1], path: '/', fav: names[2], favBg: names[3] });
  sp.tabs[sp.tabs.indexOf(old)] = id; enterTab(id);
};
LIVE.ntq = v => { S.addr = { focus: true, text: v }; return false; };   // the big field hands typing to the address bar, as in any browser
/* The New tab field shows its ring only once you click into it (item 16): it is not focused for you. */

ACT['re-open'] = () => {
  const sp = curSpace(); sp.tabs = ['r-optics', 'r-fresnel', 'r-cordouan']; enterTab('r-optics'); mark('reentry');
};
ACT['re-fresh'] = () => { cur().reentry = false; mark('reentry'); };
ACT['re-one'] = el => { const sp = curSpace(); if (!sp.tabs.includes(el.dataset.t)) sp.tabs.push(el.dataset.t); enterTab(el.dataset.t); };
function reentryCard() {
  const row = (id, sub) => { const t = tabOf(id); return `<button class="rerow" data-act="re-one" data-t="${id}">${favHTML(t)}<span class="two"><span>${esc(t.title)}</span>${sub ? `<small>${sub}</small>` : ''}</span></button>`; };
  return `<div class="recard"><b>Back after 3 days.</b><p>You closed every tab; nothing was lost.</p>
    <div class="acts" style="margin-top:10px"><button class="btn primary" data-act="re-open">Reopen where I left off</button><button class="btn" data-act="re-fresh">Continue without reopening tabs</button></div>
    <p class="flab">Where you left off</p>${row('r-optics', 'page 12')}${row('r-fresnel')}${row('r-cordouan')}
    <p class="flab">Kept</p><ul class="rekept"><li>4 pages</li><li>1 note · “Compare ring counts across the lens orders”</li><li>1 question · Why rings of prisms?</li></ul>
    <p class="flab">Changed since you left</p><p class="rechg"><button class="link" data-act="re-one" data-t="r-cordouan">Cordouan lighthouse — Lumen</button> was edited.</p></div>`;
}
function homeLine(t) {
  if (t.line === 'view') return `<div class="ntline"><span>What should a new tab open?</span><button class="btn small" data-act="nv-answer" data-v="page">This page</button><button class="btn small" data-act="nv-answer" data-v="blank">A blank page</button></div>`;
  if (t.line === 'project') return `<div class="ntline"><span>Working toward something? Make this space a Project and give it a memory you can search.</span><button class="btn small" data-act="make-project">Make this a Project…</button><button class="btn small ghost" data-act="h2-no">Not now</button></div>`;
  return '';
}
hook('view', t => {
  if (pageOf(t) !== 'newtab') return '';
  if (t.blank && !t.reentry) return `<div class="ntp blank"><p class="meta">A blank page. Settings › General changes what new tabs open.</p></div>`;
  const ph = addrPlaceholder();
  return `<div class="ntp"><h1 class="nth">New tab</h1>
    <div class="ntfield">${IC.search}<input id="ntq" value="" placeholder="${ph}" autocomplete="off" aria-label="${ph}"></div>
    <div class="ntshort">${[['inbox', 'Inbox', 'M', '#2F6B4F'], ['calendar', 'Calendar', 'C', '#3F5FA8'], ['news', 'News', 'N', '#8A2D2D'], ['maps', 'Maps', 'M', '#2E7D5B']].map(x => `<button data-act="nt-go" data-p="${x[0]}"><span class="ntico" style="background:${x[3]}">${x[2]}</span><span>${x[1]}</span></button>`).join('')}</div>
    ${t.reentry ? reentryCard() : homeLine(t)}</div>`;
});

/* ---------------- Project page of any other Project ---------------- */
hook('view', t => {
  if (pageOf(t) !== 'project-page') return '';
  const pid = Object.keys(S.projects).find(id => S.projects[id].tab === t.id); const pr = S.projects[pid]; if (!pr) return '';
  const spaces = spacesOf(S.profile).filter(id => S.spaces[id].project === pid);
  const names = spaces.map(id => spaceName(id));
  const items = [...S.kept, ...LIB].filter(x => (x.profile || 'personal') === S.profile && names.includes(x.space));
  // Tasks is an item of the space (C4), shown here when the Project's space has it (more/setup.js keeps the list).
  const tsid = spaces.find(id => hasTasks(id));
  const tasks = tsid ? `<section class="box"><h2>${IC.task} Tasks <small>${tasksLine(tsid)}</small></h2>${tasksOf(tsid).map(x => `<div class="krow"><span class="${x.done ? 'tdone' : ''}">${x.done ? '✓ ' : ''}${esc(x.t)}</span></div>`).join('')}<div class="krow"><button class="link" data-act="open-tasks">Open the list</button></div></section>` : '';
  return `<div class="proj"><h1>${esc(pr.name)}</h1>
    ${names.length ? `<p class="meta pspaces">Spaces: ${names.map(esc).join(' · ')}</p>` : ''}
    <div class="pcols"><section class="box"><h2>${IC.knowledge} Knowledge <small>what this Project remembers</small></h2>
      ${items.length ? items.map(x => `<div class="krow"><span>${esc(x.kind === 'Page' || x.kind === 'File' ? x.t : `${x.kind} · ${x.t}`)}</span><span class="meta">${x.kind === 'Page' ? 'kept ' : ''}${esc(x.when)}</span></div>`).join('')
        : `<p class="meta" style="padding:8px 0">Nothing kept yet. Keep a page from the lock in the address bar, or press ⌘D.</p>`}
      <div class="krow"><span class="meta">${keptLine(pr)} in all</span></div></section>${tasks}</div>
    <p class="meta" style="margin-top:16px">Private · a folder on this Mac</p>
    ${drawHooks('project')}</div>`;
});

/* ---------------- Guide steps ---------------- */
STEPS.push(
  { id: 'newtab', g: 'New tab and ⌘K', t: 'A new tab', s: 'Press + or ⌘T. The first new tabs ask what they should open.', go: () => { prep('g-fresnel'); } },
  { id: 'homeline', g: 'New tab and ⌘K', t: 'A quiet line on a new tab', s: 'In General (4 tabs, plain), open a new tab. It suggests a Project, at most 3 times.', go: () => { prep('g-fresnel'); homeOf().view = 'page'; homeOf().opened = 3; ACT['new-tab'](); } },
  { id: 'reentry', g: 'Spaces and Profiles', t: 'Coming back to a Project', s: 'You closed every tab in Lighthouse lenses 3 days ago. Reopen, or continue without them.', go: () => { prep('article'); S.seen.readOffer = true; const sp = S.spaces.lenses; sp.tabs = []; const id = addNewTab('lenses', { reentry: true }); S.tab = id; } },
);
