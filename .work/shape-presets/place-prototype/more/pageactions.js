'use strict';
/* ------------------------------------------------------------------ *
 * What a page can do, founder pick “B+C” (LOG 11-04):                  *
 * one list of page actions, written once. It shows as the “This page”  *
 * row in the address suggestions, at the top of the page's right-click *
 * menu, as a “This page” section in the lock menu, and under More… on  *
 * the tab hover card. Ask about this page knows the same list.          *
 * Also: the tab hover card (all four layouts; a sheet on a phone),     *
 * split view, and the Reading view chip's right-click.                  *
 * Ported from ../page-actions-brainstorm/compare/index.html.            *
 * ------------------------------------------------------------------ */

Object.assign(IC, {
  keep: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4.5 2.5h7v11L8 11l-3.5 2.5z"></path></svg>',
  kept: '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M4.5 2.5h7v11L8 11l-3.5 2.5z"></path></svg>',
  split: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="12" height="10" rx="1.5"></rect><path d="M8 3v10"></path></svg>',
  more: '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.25"></circle><circle cx="8" cy="8" r="1.25"></circle><circle cx="12.5" cy="8" r="1.25"></circle></svg>',
  stop: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="4" width="8" height="8" rx="1.5"></rect></svg>',
});

/* ---------------- Who may do what on a page ---------------- */
const kitOfTab = t => { const sid = spaceOfTab(t.id); return sid === S.space ? S.kit : (S.spaces[sid] || {}).kit; };
const isBankTab = t => pageOf(t) === 'bank' || kitOfTab(t) === 'banking';
const hasReader = t => !!t.host && READERS.includes(pageOf(t)) && !isBankTab(t);
/* Answers here: on for this Profile, not a Banking page, not a space set to “No answers here”. Plain spaces may ask about a page (C28). */
const answersHere = t => S.answers !== 'off' && !isBankTab(t) && !((curSpace().sec || {}).noAnswers);
const projectOfTab = t => S.projects[(S.spaces[spaceOfTab(t.id)] || {}).project] || null;
const tabKept = t => { const pid = (S.spaces[spaceOfTab(t.id)] || {}).project; return !!pid && S.kept.some(x => x.tabId === t.id && x.project === pid); };
const fullTitle = t => t.full || t.title.replace(/…$/, '');

/* ---------------- The one list ----------------
 * An action that does not apply is left out, never greyed. Ask, Summarise and Arrange need Answers.
 * Banking pages: Keep and Split only. Each row's act: read → pa-read, keep → keep-page (palette.js), … */
const PAGE_ACTIONS = [
  { id: 'read', act: 'pa-read', key: '⇧⌘R', icon: () => IC.book,
    short: t => S.reader[t.id] ? 'Back to the page' : 'Reading view',
    label: t => S.reader[t.id] ? 'Back to the page' : 'Reading view',
    line: t => S.reader[t.id] ? 'Return to the page as the site serves it.' : 'Read this page in a simpler layout, without ads and menus.',
    applies: t => hasReader(t) },
  { id: 'keep', act: 'keep-page', key: '⌘D', icon: t => tabKept(t) ? IC.kept : IC.keep,
    short: t => tabKept(t) ? 'Kept' : 'Keep',
    label: t => tabKept(t) ? `Kept in ${projectOfTab(t).name}` : 'Keep this page',
    line: t => { const pr = projectOfTab(t); return tabKept(t) ? 'Already kept. Find it in Library.' : `Keep it in ${pr.name}, with where it came from.`; },
    applies: t => !!t.host && !!projectOfTab(t) },   // item 5: a plain space's page lists leave Keep out; ⌘K and ⌘D say why
  { id: 'split', act: 'pa-split', key: '', icon: () => IC.split,
    short: () => 'Split', label: () => 'Split with…', line: () => 'Show another tab beside this one.',
    applies: () => true },
  { id: 'ask', act: 'pa-ask', key: '', icon: () => IC.ask, answers: true,
    short: () => 'Ask', label: () => 'Ask about this page', line: () => 'Ask a question. The answer opens beside the page.',
    applies: t => !!t.host },
  { id: 'sum', act: 'pa-sum', key: '', icon: () => IC.sum, answers: true,
    short: () => 'Summarise', label: () => 'Summarise this page', line: () => 'The main points, each with where it is on the page.',
    applies: t => !!t.host },
  { id: 'arrange', act: 'pa-arrange', key: '', icon: () => IC.kit, answers: true,
    short: () => 'Arrange', label: () => 'Arrange this page…', line: () => 'No reading layout fits this page. Dunton lays it out; you look before it changes.',
    applies: t => pageOf(t) === 'plan' },
];
const pageList = t => !t ? [] : PAGE_ACTIONS.filter(a => a.applies(t) && (!a.answers || answersHere(t)));
function rowsHTML(t, lines, from) {
  return pageList(t).map(a => `<button class="mi pa${a.id === 'keep' && tabKept(t) ? ' kept' : ''}" data-act="${a.act}" data-t="${t.id}" data-from="${from}">${a.icon(t)}${lines
    ? `<span class="two"><span>${esc(a.label(t))}</span><small>${esc(a.line(t))}</small></span>`
    : `<span>${esc(a.label(t))}</span>`}${a.key ? `<span class="k">${a.key}</span>` : ''}</button>`).join('');
}
/* The quiet “This page” row in the address suggestions (B). */
function thisRow(t) {
  const items = pageList(t); if (!items.length) return '';
  return `<div class="thisrow" id="thisrow"><span class="tl">This page</span>${items.map(a => `<button class="${a.id === 'keep' && tabKept(t) ? 'kept' : ''}" data-act="${a.act}" data-t="${t.id}" data-from="row">${a.icon(t)}${esc(a.short(t))}</button>`).join('')}</div>`;
}
hook('suggTop', (q, t) => {
  if (!t.host || S.addr.about) return '';
  const r = thisRow(t); return r ? r + (q ? '<div class="hr"></div>' : '') : '';
});
/* Ask about one page: “About: {title}” sits in the address; nothing is sent until Return. */
hook('addrIn', () => {
  const a = S.addr.about && tabOf(S.addr.about); if (!a || !answersHere(a)) return '';
  return `<span class="about">About: <span>${esc(fullTitle(a))}</span><button data-act="about-x" aria-label="Ask this space instead">${IC.close}</button></span>`;
});
hook('suggOwn', q => {
  const a = S.addr.about && tabOf(S.addr.about); if (!a || !answersHere(a)) return '';
  if (!q) return `<p class="meta" style="padding:8px 10px">Type your question about this page. Nothing is sent until you press Return.</p>`;
  return `<button class="mi hi" data-act="pa-ask-go">${IC.ask}<span class="two"><span>Ask about this page: “${esc(q)}”</span><small>Answers from this page only. ${projectOfTab(a) ? `Filed in ${esc(projectOfTab(a).name)}.` : 'Nothing is kept.'}</small></span><span class="ret">↵</span></button>
    <button class="mi" data-act="do-web">${IC.search}<span class="two"><span>Search the web</span><small>“${esc(q)}”</small></span><span class="ret">⌘↵</span></button>`;
});
/* The lock menu: a “This page” section at the top (C). */
hook('siteTop', t => {
  const rows = rowsHTML(t, false, 'site'); return rows ? `<h3>This page</h3>${rows}<div class="hr"></div>` : '';
});

/* ---------------- Doing an action ---------------- */
const pickTab = el => tabOf(el && el.dataset && el.dataset.t) || cur();
function goTab(t) { if (t.id !== S.tab) enterTab(t.id); }
ACT['pa-read'] = el => {
  const t = pickTab(el); closeFloating(); S.card = null;
  if (S.reader[t.id]) { goTab(t); closeReader(); return; }
  goTab(t); S.split = null; openReader();
};
ACT['pa-split'] = el => {
  const t = pickTab(el); const from = el && el.dataset && el.dataset.from;
  const cp = from === 'card' ? cardPos(t.id, 310) : null;
  const pos = cp ? `left:${cp.left}px;top:${cp.top}px` : from === 'site' ? menuAt('sitebtn', -4) : from === 'more' && S.paPos ? S.paPos : menuAt('addr', 0, 310);
  closeFloating(); S.card = null; S.sheet = null;
  if (t.id !== S.tab) { S.split = { base: S.tab, with: t.id }; mark('pa-split'); return; }
  S.menu = 'pa-split'; S.paFor = t.id; S.paPos = from === 'ctx' && S.lastCtx ? `left:${S.lastCtx.x}px;top:${S.lastCtx.y}px` : pos;
};
ACT['pa-split-with'] = el => { const base = S.paFor || S.tab; closeFloating(); if (base !== S.tab) enterTab(base); S.split = { base: S.tab, with: el.dataset.t }; mark('pa-split'); };
ACT['split-close'] = () => { S.split = null; };
ACT['pa-ask'] = el => {
  const t = pickTab(el); const from = el && el.dataset && el.dataset.from; closeFloating(); S.card = null; S.sheet = null;
  if (from === 'row' || from === 'card') { S.addr = { focus: true, text: '', about: t.id }; return; }
  openPageAsk(t);
};
ACT['about-x'] = () => { S.addr.about = null; S.addr.focus = true; };
ACT['pa-ask-go'] = () => askFromAddress();
ACT['pa-sum'] = el => { const t = pickTab(el); closeFloating(); S.card = null; S.side = { kind: 'page-sum', tab: t.id }; mark('pa-ask'); };
ACT['pa-arrange'] = el => { const t = pickTab(el); closeFloating(); S.card = null; goTab(t); S.split = null; if (!S.reader[t.id]) openReader(); else S.arrange.plan = S.arrange.plan === 'done' ? 'done' : 'offer'; };

/* ---------------- Ask about this page (it knows the list) ---------------- */
function openPageAsk(t, first) {
  S.side = { kind: 'page-ask', tab: t.id, msgs: [], text: '' }; S.paAskFocus = true; mark('pa-ask');
  if (first) pageAskSubmit(first.q, first.kind);
}
function askFromAddress() {
  const q = S.addr.text.trim(); const t = tabOf(S.addr.about); if (!q || !t) return;
  closeFloating(); openPageAsk(t); S.paAskFocus = false; pageAskSubmit(q);
}
const classify = q => /read|easier|clutter|simpl|\bads\b/i.test(q) ? 'read' : /\bkeep\b|\bsave\b|for (my|the) talk|later/i.test(q) ? 'keep'
  : /summar|main points|short version|tl;?dr/i.test(q) ? 'sum' : /arrange|lay ?out|tidy/i.test(q) ? 'arrange' : 'ans';
function pageAskSubmit(q, kind) {
  const sd = S.side; if (!sd || sd.kind !== 'page-ask' || !q.trim()) return;
  const t = tabOf(sd.tab); const m = { q: q.trim(), kind: kind || classify(q), state: 'open' };
  if (m.kind === 'read') {
    if (!hasReader(t)) m.kind = 'noread';
    else if (S.reader[t.id]) m.kind = 'already';
    else { goTab(t); S.split = null; openReader(); S.side = sd; }   // done at once, with Undo
  }
  if (m.kind === 'arrange' && pageOf(t) !== 'plan') m.kind = hasReader(t) ? 'hasread' : 'ans';
  sd.msgs.push(m); sd.text = '';
  fileChat(t, m);
}
/* In a Project the chat is filed there, with this page as its source; in a plain space nothing is kept (C28). */
function fileChat(t, m) {
  const sid = spaceOfTab(t.id); if (S.spaces[sid].project !== 'lenses' || m.kind !== 'ans' && m.kind !== 'sel') return;
  const P = partsOf(); if (P.qs.some(x => x.q === m.q)) return;
  P.qs.unshift({ q: m.q, when: 'Just now', a: [pageAnswer(t, m).replace(/<[^>]+>/g, '').replace(/\s+\d+\s*/g, ' ').trim()], src: [`${fullTitle(t)} · this page`] });
}
const PAGE_ANSWERS = {
  article: 'The rings keep only the curved face of each part of a lens and drop the solid glass behind it <button class="cite">1</button>. The light bends the same way, so a large lens weighs a fraction of a solid one <button class="cite">2</button>.',
  forum: 'Most replies agree the brass frame weighs more than the glass <button class="cite">1</button>. One reply corrects the article: the first trial lens was in 1822 <button class="cite">2</button>.',
  shop: 'The lamp has a 120 mm glass Fresnel lens and takes an E27 LED bulb up to 8 W <button class="cite">1</button>. It costs £84.00 and arrives Friday 6 Nov <button class="cite">2</button>.',
  plan: 'The application is for a single-storey rear extension at Keeper’s Cottage <button class="cite">1</button>. Comments close on 20 Nov 2026; the decision is due by 18 Dec 2026 <button class="cite">2</button>.',
  wiki: 'Cordouan got the first lens built to Fresnel’s design, in 1823 <button class="cite">1</button>. It is the oldest lighthouse in France still in use <button class="cite">2</button>.',
  pdf: 'The six orders are set by focal length: 920 mm for the first, 150 mm for the sixth <button class="cite">1</button>. Table 3.1 gives the size of each <button class="cite">2</button>.',
};
const pageAnswer = (t, m) => m.kind === 'sel'
  ? `It means Fresnel cut the lens into rings, each with its own curve <button class="cite">1</button>. Each ring bends light like that part of a solid lens, so the glass behind it is not needed, and the lens weighs far less <button class="cite">2</button>.`
  : PAGE_ANSWERS[pageOf(t)] || `This page is “${esc(fullTitle(t))}” on ${esc(t.host)} <button class="cite">1</button>.`;
function ansHTML(t, m, i) {
  const pr = projectOfTab(t);
  if (m.kind === 'read') return `<div class="ans"><p>Opened Reading view. ${m.state === 'undone' ? '<span class="done">Undone.</span>' : `<button class="link" data-act="ans-undo" data-i="${i}">Undo</button>`}</p></div>`;
  if (m.kind === 'noread') return `<div class="ans"><p>This page has no Reading view.</p></div>`;
  if (m.kind === 'already') return `<div class="ans"><p>This page is already in Reading view.</p></div>`;
  if (m.kind === 'hasread') return `<div class="ans"><p>A reading layout already fits this page.</p><div class="acts"><button class="btn small" data-act="pa-read" data-t="${t.id}">Reading view</button></div></div>`;
  if (m.kind === 'keep') {
    if (!pr) return `<div class="ans"><p>This space keeps nothing. Make it a Project to keep pages.</p><div class="acts"><button class="btn small primary" data-act="make-project">Make this a Project…</button></div></div>`;
    if (m.state === 'kept') return `<div class="ans"><p>Kept in ${esc(pr.name)}. <button class="link" data-act="ans-keep-undo" data-i="${i}">Undo</button></p></div>`;
    if (m.state === 'undone') return `<div class="ans"><p class="done">Not kept.</p></div>`;
    if (tabKept(t)) return `<div class="ans"><p>Already kept in ${esc(pr.name)}.</p></div>`;
    return `<div class="ans"><p>Keep this page in ${esc(pr.name)}?</p><div class="acts"><button class="btn small primary" data-act="ans-keep" data-i="${i}">Keep</button></div></div>`;
  }
  if (m.kind === 'sum') return m.state === 'done' ? `<div class="ans"><p class="done">Summary opened.</p></div>`
    : `<div class="ans"><p>Summarise this page?</p><div class="acts"><button class="btn small primary" data-act="ans-sum" data-i="${i}">Summarise</button></div></div>`;
  if (m.kind === 'arrange') return `<div class="ans"><p>Arrange this page for reading? You look before it changes.</p><div class="acts"><button class="btn small primary" data-act="pa-arrange" data-t="${t.id}">Arrange this page…</button></div></div>`;
  return `<div class="ans"><p>${pageAnswer(t, m)}</p></div><div class="srcs"><div class="src"><span class="cite">1</span>${esc(fullTitle(t))} · this page</div><div class="src"><span class="cite">2</span>${esc(fullTitle(t))} · this page, further down</div></div>`;
}
const scopeLine = t => projectOfTab(t) ? `Filed in ${projectOfTab(t).name}, with this page as its source.` : 'About this page · not kept';
const SUMS = {
  article: ['A lens cut into rings bends light like a solid one, at a fraction of the weight', 'Within a generation the rings were on every coast; keepers named lenses by their order', 'Cordouan got the first big lens, and it still turns', 'By the 1850s Paris lens-makers shipped them everywhere; many still work'],
  forum: ['The discussion is about the Lighthouse Heritage article on Fresnel lenses', 'A restorer says the brass frame weighs more than the glass', 'Old putty fails first, so the upper prisms need re-seating', 'One reply dates the first trial lens to 1822'],
  shop: ['A brass desk lamp with a 120 mm glass Fresnel lens, £84.00', 'In stock; arrives Friday 6 Nov; sold by Harbour Lighting', 'Rated 4.3 of 5 from 212 ratings; one buyer says the base wobbles'],
  plan: ['Application 24/0815: a single-storey rear extension at Keeper’s Cottage', 'Awaiting decision; due by 18 Dec 2026', 'Comments close on 20 Nov 2026; the heritage officer asked for a statement'],
  wiki: ['Cordouan stands at the mouth of the Gironde and was first lit in 1611', 'In 1823 it received the first lens built to Fresnel’s design', 'Visitors climb 301 steps to the lantern room'],
  pdf: ['Lighthouse lenses come in six orders, set by focal length', 'The first order is 920 mm; the sixth is 150 mm', 'Table 3.1 gives the size of each'],
};
hook('side', () => {
  const sd = S.side; if (!sd || (sd.kind !== 'page-ask' && sd.kind !== 'page-sum')) return '';
  const t = tabOf(sd.tab);
  const head = (icon, title) => `<header>${icon}<b>${title}</b><span class="grow"></span><button class="ib" data-act="side-close" aria-label="Close">${IC.close}</button></header>`;
  if (sd.kind === 'page-sum') {
    const pts = SUMS[pageOf(t)] || [`What “${fullTitle(t)}” is about`, `Where it comes from: ${t.host}`];
    return `<aside class="side" id="pageside">${head(IC.sum, 'Summary of this page')}
      <div class="scopeln">About: ${esc(fullTitle(t))} · ${tabKept(t) ? 'kept' : 'not kept'}</div>
      <div class="scroll"><div class="ans">${pts.map((p, i) => `<p>· ${esc(p)} <button class="cite">${i + 1}</button></p>`).join('')}</div>
        <p class="small">Each number is a paragraph of this page. Done by the model on this Mac.</p></div></aside>`;
  }
  return `<aside class="side" id="pageside">${head(IC.ask, 'Ask about this page')}
    <div class="scopeln">${esc(scopeLine(t))}</div>
    <div class="scroll">${sd.msgs.map((m, i) => `<div class="q">${esc(m.q)}</div>${ansHTML(t, m, i)}`).join('')}
      ${sd.msgs.length ? `<p class="small">Answered from this page only. Done by the model on this Mac.</p>` : '<p class="meta">Ask anything about this page. It can also do what the page list does, like open Reading view.</p>'}</div>
    <div class="foot"><div class="lsearch" style="margin:0"><input id="paAskIn" value="${esc(sd.text || '')}" placeholder="${sd.msgs.length ? 'Ask a follow-up' : 'Ask about this page'}" aria-label="Ask about this page" autocomplete="off"></div></div></aside>`;
});
document.addEventListener('input', e => { if (e.target.id === 'paAskIn' && S.side) S.side.text = e.target.value; });   // no redraw while typing
ACT['ans-undo'] = el => { const sd = S.side; sd.msgs[+el.dataset.i].state = 'undone'; const t = tabOf(sd.tab); if (S.tab === t.id && S.reader[t.id]) closeReader(); };
ACT['ans-keep'] = el => { const sd = S.side; const m = sd.msgs[+el.dataset.i]; const t = tabOf(sd.tab); ACT['keep-page']({ dataset: { t: t.id } }); S.side = sd; if (tabKept(t)) m.state = 'kept'; };
ACT['ans-keep-undo'] = el => { const sd = S.side; sd.msgs[+el.dataset.i].state = 'undone'; ACT['keep-undo'](); };
ACT['ans-sum'] = el => { const sd = S.side; sd.msgs[+el.dataset.i].state = 'done'; S.side = { kind: 'page-sum', tab: sd.tab }; };
hook('after', () => {
  if (S.paAskFocus) { S.paAskFocus = false; const i = $('#paAskIn'); if (i) i.focus(); }
});

/* ---------------- Menus: Split with…, More… (a tab's list), the page's right-click ---------------- */
hook('menu', () => {
  if (S.menu === 'pa-split') {
    const base = S.paFor || S.tab; const others = spaceTabs().filter(x => x.id !== base);
    return `<div class="menu" style="${S.paPos}" id="splitmenu" role="menu"><h3>Split with…</h3>
      ${others.length ? others.map(x => `<button class="mi" data-act="pa-split-with" data-t="${x.id}">${favHTML(x)}<span class="ell">${esc(x.title)}</span></button>`).join('') : '<p class="meta" style="padding:6px 10px">This space has no other tab.</p>'}</div>`;
  }
  if (S.menu === 'pa-more') {
    const t = tabOf(S.paFor);
    return `<div class="menu" style="${S.paPos}" id="moremenu" role="menu"><h3 class="ttl">${t.id === S.tab ? 'This page' : esc(fullTitle(t))}</h3>
      ${rowsHTML(t, false, 'more') || '<p class="meta" style="padding:6px 10px">Nothing to do on this tab.</p>'}${drawHooks('tabMore', t)}</div>`;
  }
  return '';
});
HOOKS.tabMore = [];   // runs.js adds View Run / Stop to a Run tab's More…
/* Right-click on the page: the list at the top, then the plain browser rows. */
hook('menu', () => {
  if (!S.ctx || S.ctx.kind !== 'page') return '';
  const t = tabOf(S.ctx.t) || cur(); const rows = rowsHTML(t, false, 'ctx');
  const win = $('#win').getBoundingClientRect(); const w = 250; const h = rows ? 330 : 140;
  return `<div class="ctx pctx" id="pagectx" style="width:${w}px;left:${Math.max(8, Math.min(S.ctx.x, win.width - w - 8))}px;top:${Math.max(8, Math.min(S.ctx.y, win.height - h))}px">
    ${rows ? `<h3>This page</h3>${rows}<div class="hr"></div>` : ''}
    <button class="mi" data-act="pctx-reload">Reload</button><button class="mi" data-act="pctx-copy">Copy page address</button></div>`;
});
hook('menu', () => {
  if (!S.ctx || S.ctx.kind !== 'chip') return '';
  const win = $('#win').getBoundingClientRect();
  return `<div class="ctx" id="chipctx" style="left:${Math.min(S.ctx.x, win.width - 238)}px;top:${S.ctx.y}px"><button class="mi" data-act="pa-read">${IC.book}<span>Reading view</span><span class="k">⇧⌘R</span></button><button class="mi" data-act="site-never"><span style="width:15px"></span><span>Not for this site</span></button></div>`;
});
ACT['pctx-reload'] = () => { S.ctx = null; toast('Reloaded.'); };
ACT['pctx-copy'] = () => { const t = cur(); S.ctx = null; toast(`Copied ${t.host}${t.path || ''}.`); };
document.addEventListener('contextmenu', e => {
  if (window.Onboarding.isOpen()) return;
  const win = $('#win').getBoundingClientRect();
  if (e.target.closest('#bookpill') && !S.reader[S.tab]) { e.preventDefault(); closeFloating(); S.ctx = { kind: 'chip', x: e.clientX - win.left, y: e.clientY - win.top + 6 }; render(); return; }
  const tb = e.target.closest(TAB_SEL);
  if (tb) { e.preventDefault(); openTabMore(tb.dataset.tab, tb); render(); return; }
  if (!e.target.closest('#view') || e.target.closest('a.lk,input,textarea,.runbar,.selbar')) return;
  const pane = e.target.closest('.pane');
  e.preventDefault(); closeFloating(); S.card = null;
  S.ctx = { kind: 'page', t: pane ? pane.dataset.t : S.tab, x: e.clientX - win.left, y: e.clientY - win.top }; S.lastCtx = { x: S.ctx.x, y: S.ctx.y }; mark('pa-row'); render();
});

/* ---------------- Split view ---------------- */
let inWrap = false;
HOOKS.pageTop = [];   // runs.js adds the Run bar over a tab a Run is using
function corePage(x, reader) {
  const pg = pageOf(x);
  if (reader) { const r = { article: readArticle, forum: readThread, shop: readProduct, plan: readPlan }[pg]; if (r) return r(x); }
  const page = { article: pageArticle, forum: pageForum, shop: pageShop, plan: pagePlan }[pg];
  return page ? page() : '';
}
function paneView(x, reader) {
  if (reader === false) return corePage(x, false);
  inWrap = true; try { return firstHook('view', x) || corePage(x, !!S.reader[x.id]); } finally { inWrap = false; }
}
const splitOn = () => S.split && S.split.base === S.tab && tabOf(S.split.with) ? S.split : null;
function wrapView(t) {
  if (inWrap) return '';
  const sp = splitOn();
  if (sp) {
    const o = tabOf(sp.with); mark('pa-split');
    const hd = (x, label, closeBtn) => `<div class="panehd">${favHTML(x)}<span class="ell">${esc(label)}</span><span class="grow"></span>${closeBtn ? `<button class="ib" data-act="split-close" aria-label="Close the split">${IC.close}</button>` : ''}</div>`;
    if (sp.rv) return `<div class="splitv"><section class="pane" data-t="${t.id}">${hd(t, `${t.host} · as the site serves it`, false)}${corePage(t, false)}</section><section class="pane" data-t="${t.id}">${hd(t, 'Reading view', true)}${paneView(t)}</section></div>`;
    return `<div class="splitv"><section class="pane" data-t="${t.id}">${hd(t, t.host || t.title, false)}${drawHooks('pageTop', t)}${paneView(t)}</section><section class="pane" data-t="${o.id}">${hd(o, o.host || o.title, true)}${drawHooks('pageTop', o)}${paneView(o)}</section></div>`;
  }
  const top = drawHooks('pageTop', t);
  return top ? top + paneView(t) : '';
}
HOOKS.view.unshift(wrapView);   // first, so it can wrap what the other view hooks draw
/* Moving to another tab leaves a split behind it. */
document.addEventListener('click', e => { const tb = e.target.closest('[data-tab]'); if (tb && S.split && tb.dataset.tab !== S.split.base) S.split = null; }, true);

/* ---------------- The tab hover card ----------------
 * ~500 ms of still hover on a tab; once one is open, the neighbours open at once; it closes 150 ms after leaving.
 * Below the tab in Tab strip and One row, beside it in Vertical tabs and Sidebar only. Phone: long-press → a sheet. */
const TAB_SEL = '.tab[data-tab],.vtab[data-tab],.otab[data-tab]';
const isPhone = () => matchMedia('(max-width: 720px)').matches;
$('#win').insertAdjacentHTML('beforeend', '<div id="cardlayer"></div>');
function cardPos(id, w = 300) {
  const win = $('#win').getBoundingClientRect();
  const el = document.querySelector(`#frame [data-tab="${id}"]`); if (!el) return null;
  const r = el.getBoundingClientRect();
  if (S.layout === 'vtabs' || S.layout === 'sidebar') return { left: Math.min(r.right - win.left + 8, win.width - w - 8), top: Math.max(8, Math.min(r.top - win.top - 6, win.height - 230)) };
  return { left: Math.max(8, Math.min(r.left - win.left, win.width - w - 8)), top: r.bottom - win.top + 6 };
}
function cardInner(t) {
  const head = `<div class="hc-t">${esc(fullTitle(t))}</div><div class="hc-d">${esc(t.host || (pageOf(t) === 'project-page' || t.id === 'project' ? 'Project page' : 'Dunton'))}</div>`;
  const run = drawHooks('tabCard', t); if (run) return head + run;
  const pr = projectOfTab(t); const sname = spaceName(spaceOfTab(t.id));
  const status = !t.host ? `<div class="hc-s">${pr && (t.id === pr.tab) ? `<span class="dot"></span>The Project’s page · ${esc(pr.name)}` : `In ${esc(sname)}`}</div>`
    : isBankTab(t) ? `<div class="hc-s">Banking site · not kept</div>`
    : tabKept(t) ? `<div class="hc-s kept">${IC.kept.replace('width="15" height="15"', 'width="11" height="11"')}Kept in ${esc(pr.name)}</div>`
    : `<div class="hc-s">${pr ? '<span class="dot"></span>' : ''}In ${esc(sname)} · not kept</div>`;
  const btns = [];
  if (t.host) btns.push(`<button class="${tabKept(t) ? 'kept' : ''}" data-act="keep-page" data-t="${t.id}">${tabKept(t) ? IC.kept : IC.keep}${tabKept(t) ? 'Kept' : 'Keep'}</button>`);
  btns.push(`<button data-act="pa-split" data-t="${t.id}" data-from="card">${IC.split}Split</button>`);
  if (t.host && answersHere(t)) btns.push(`<button data-act="pa-ask" data-t="${t.id}" data-from="card">${IC.ask}Ask</button>`);
  btns.push(`<button data-act="card-more" data-t="${t.id}">${IC.more}More…</button>`);
  return `${head}${status}<div class="hc-acts" style="--n:${btns.length}">${btns.join('')}</div>`;
}
HOOKS.tabCard = [];   // runs.js: a Run tab's card
function drawCard() {
  const layer = $('#cardlayer'); if (!layer) return;
  const t = S.card && tabOf(S.card);
  if (!t || S.sheet || S.menu || S.ctx || S.pal || window.Onboarding.isOpen()) { layer.innerHTML = ''; return; }
  const p = cardPos(S.card); if (!p) { layer.innerHTML = ''; return; }
  const ex = layer.querySelector('.hcard'); const html = cardInner(t);
  if (ex) { ex.style.left = p.left + 'px'; ex.style.top = p.top + 'px'; ex.innerHTML = html; ex.dataset.t = S.card; return; }
  layer.innerHTML = `<div class="hcard" id="hcard" role="dialog" aria-label="Tab" data-t="${S.card}" style="left:${p.left}px;top:${p.top}px">${html}</div>`;
  requestAnimationFrame(() => { const c = layer.querySelector('.hcard'); if (c) c.classList.add('in'); });
  mark('pa-card');
}
hook('after', drawCard);
function openTabMore(id, el) {
  const p = cardPos(id, 310) || { left: 120, top: 96 }; S.card = null; S.sheet = null; closeFloating();
  S.menu = 'pa-more'; S.paFor = id; S.paPos = `left:${p.left}px;top:${p.top}px`;
}
ACT['card-more'] = el => openTabMore(el.dataset.t);
/* The card's buttons act on that tab and then close the card (pa-split from a card on another tab splits at once). */
let cardOpenT = null, cardCloseT = null, cardBlocked = null;
document.addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || isPhone() || window.Onboarding.isOpen()) return;
  const tab = e.target.closest(TAB_SEL); const inCard = e.target.closest('.hcard');
  if (tab) {
    const id = tab.dataset.tab; if (cardBlocked === id) return;
    clearTimeout(cardCloseT); cardCloseT = null;
    if (S.card) { if (S.card !== id) { S.card = id; drawCard(); } return; }
    clearTimeout(cardOpenT);
    cardOpenT = setTimeout(() => { if (!S.menu && !S.ctx && !S.sheet && !S.pal) { S.card = id; drawCard(); } }, 500);
    return;
  }
  cardBlocked = null;
  if (inCard) { clearTimeout(cardCloseT); cardCloseT = null; clearTimeout(cardOpenT); return; }
  clearTimeout(cardOpenT);
  if (S.card && !cardCloseT) cardCloseT = setTimeout(() => { cardCloseT = null; S.card = null; drawCard(); }, 150);
});
/* Phone: long-press a tab opens the same card as a sheet. */
let lpT = null, lpStart = null, lpSuppress = false;
document.addEventListener('pointerdown', e => {
  const tab = e.target.closest(TAB_SEL); if (!tab) { if (S.card && !e.target.closest('.hcard')) { S.card = null; drawCard(); } return; }
  clearTimeout(cardOpenT); if (S.card) { S.card = null; drawCard(); } cardBlocked = tab.dataset.tab;
  if (e.pointerType !== 'touch' && !isPhone()) return;
  lpStart = { x: e.clientX, y: e.clientY }; clearTimeout(lpT);
  lpT = setTimeout(() => { lpSuppress = true; closeFloating(); S.sheet = 'tabcard'; S.cardFor = tab.dataset.tab; mark('pa-card'); render(); }, 500);
});
document.addEventListener('pointermove', e => { if (lpT && lpStart && Math.hypot(e.clientX - lpStart.x, e.clientY - lpStart.y) > 8) { clearTimeout(lpT); lpT = null; } });
document.addEventListener('pointerup', () => { clearTimeout(lpT); lpT = null; });
document.addEventListener('click', e => { if (lpSuppress) { lpSuppress = false; if (e.target.closest(TAB_SEL)) { e.stopPropagation(); e.preventDefault(); } } }, true);
hook('sheet', () => {
  if (S.sheet !== 'tabcard') return ''; const t = tabOf(S.cardFor); if (!t) return '';
  return `<div class="scrim lp-scrim" data-act="sheet-close"><div class="lp-sheet" data-stop="1" role="dialog" aria-label="Tab"><div class="lp-grab"></div>${cardInner(t)}<button class="btn lp-close" data-act="sheet-close">Close</button></div></div>`;
});
window.addEventListener('resize', () => { if (S.card) drawCard(); });
/* Keep the address suggestions inside the window (One row puts the address wherever the current tab sits). */
function fitSugg() {
  const sg = $('#sugg'); if (!sg) return; sg.style.left = ''; const w = $('#win').getBoundingClientRect(); const r = sg.getBoundingClientRect();
  if (r.right > w.right - 8) sg.style.left = `${Math.max(w.left + 8 - (r.left - sg.offsetLeft), sg.offsetLeft - (r.right - w.right + 8))}px`;
}
hook('after', fitSugg);
document.addEventListener('input', e => { if (e.target.id === 'addrIn') fitSugg(); });

/* ---------------- Keys: ⇧⌘R, Return in Ask about this page ---------------- */
hook('key', e => {
  if (e.key === 'Enter' && e.target.id === 'addrIn' && S.addr.about && answersHere(tabOf(S.addr.about))) {
    e.preventDefault(); if (e.metaKey || e.ctrlKey) ACT['do-web'](); else askFromAddress(); render(); return true;
  }
  if (e.key === 'Enter' && e.target.id === 'paAskIn') { e.preventDefault(); pageAskSubmit(e.target.value); render(); return true; }
  if (e.key === 'Escape' && S.card) { S.card = null; drawCard(); return true; }
  const tabEl = e.target.closest && e.target.closest(TAB_SEL);
  if (tabEl && (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) { e.preventDefault(); openTabMore(tabEl.dataset.tab, tabEl); render(); return true; }
  if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'r') { e.preventDefault(); if (hasReader(cur())) ACT['pa-read'](); render(); return true; }
  return false;
});

/* ---------------- Guide ---------------- */
const G_PA = 'Page actions';
STEPS.push(
  { id: 'pa-chip', g: G_PA, t: 'The Reading view chip', s: 'Beside the address it says “Reading view” until you use it once. Right-click it for “Not for this site”.', go: () => { prep('article'); S.seen.readOffer = true; S.seen.rvKnown = false; } },
  { id: 'pa-row', g: G_PA, t: 'What this page can do', s: 'Click into the address bar: the “This page” row. The same list is at the top of the page’s right-click menu and the lock.', go: () => { prep('article'); S.seen.readOffer = true; S.addr = { focus: true, text: '' }; } },
  { id: 'pa-card', g: G_PA, t: 'Rest on a tab', s: 'Hold the pointer still on a tab for half a second: Keep · Split · Ask · More…. On a phone, long-press the tab.', go: () => { prep('article'); S.seen.readOffer = true; } },
  { id: 'pa-ask', g: G_PA, t: 'Ask knows the page actions', s: 'A tab’s card › Ask, then type “make this easier to read” and press Return. Try “keep this for my talk”.', go: () => { prep('article'); S.seen.readOffer = true; S.addr = { focus: true, text: '', about: 'article' }; } },
  { id: 'pa-split', g: G_PA, t: 'Two pages side by side', s: 'A tab’s card › Split, or “Split with…” in the list. Close the split with ×.', go: () => { prep('article'); S.seen.readOffer = true; S.split = { base: 'article', with: 'forum' }; } },
  { id: 'pa-off', g: G_PA, t: 'With Answers off', s: 'Answers is off here: Ask, Summarise and Arrange are gone from every list and card. Reading view, Keep and Split stay.', go: () => { prep('plan'); S.answers = 'off'; S.seen.readOffer = true; S.addr = { focus: true, text: '' }; } },
  { id: 'pa-bank', g: G_PA, t: 'A Banking page', s: 'Keep and Split only: no Reading view, no Ask. Rest on the tab, or click the lock.', go: () => { prep('b-accounts'); S.menu = 'site'; } },
);
