'use strict';
/* ------------------------------------------------------------------ *
 * Helpers (A1–A8): the layout switcher in the Reading view bar, a kept *
 * arrangement you can forget, Open in split view from a link and from  *
 * a Glance, select text → Chat about this, Reading view side by side   *
 * with the source. Needs more/pageactions.js first.                    *
 * ------------------------------------------------------------------ */

/* ---------------- A1: Article ▾ · Discussion · Product · Arrange this page ---------------- */
const RV_LAYOUTS = ['Article', 'Discussion', 'Product'];
const naturalLayout = t => t.layout || 'Arranged';
const rvLayout = t => (S.rvLay || {})[t.id] || naturalLayout(t);
ACT['toast-layout'] = () => { const was = S.menu; closeFloating(); S.menu = was === 'rv-layout' ? null : 'rv-layout'; };
ACT['rv-lay'] = el => {
  const t = cur(); const L = el.dataset.l; S.rvLay = S.rvLay || {}; closeFloating(); mark('rv-layout');
  if (L === naturalLayout(t)) delete S.rvLay[t.id]; else S.rvLay[t.id] = L;
  if (L === 'Arranged' && pageOf(t) === 'plan') { delete S.rvLay[t.id]; S.arrange.plan = S.keptArrangement ? 'done' : S.arrange.plan === 'done' ? 'done' : 'offer'; }
};
hook('menu', () => {
  if (S.menu !== 'rv-layout' || !S.reader[S.tab]) return '';
  const t = cur(); const now = rvLayout(t); const ans = answersHere(t);
  const row = (L, label, line) => `<button class="mi" role="menuitemradio" aria-checked="${now === L}" data-act="rv-lay" data-l="${L}"><span class="tick">${now === L ? '✓' : ''}</span><span class="two"><span>${label}</span><small>${line}</small></span></button>`;
  return `<div class="menu" style="${menuAt('rvlay', 0, 290)};width:290px" id="rvlaymenu" role="menu"><h3>Read it as</h3>
    ${row('Article', 'Article', 'The text and its pictures')}${row('Discussion', 'Discussion', 'Comments you can fold')}${row('Product', 'Product', 'Price, key facts and what buyers say')}
    ${ans ? `<div class="hr"></div>${row('Arranged', 'Arrange this page', 'When no layout fits; the words stay the page’s own')}` : ''}</div>`;
});
/* The same page's words, laid out another way. */
const PAGE_TEXT = {
  article: { h: 'How the Fresnel lens let a lighthouse reach the horizon', by: 'Lighthouse Heritage · 12 min read',
    p: ['In 1822 Augustin Fresnel showed that a lens cut into rings could bend light as well as a solid glass one, at a fraction of the weight.', 'Within a generation the rings had spread along every coast.', 'The first big lens went to Cordouan, at the mouth of the Gironde. It is still there, and it still turns.'],
    f: [['Subject', 'The Fresnel lens'], ['First lens', '1822'], ['Cordouan', 'Still turns'], ['Read', '12 minutes']], c: [] },
  forum: { h: 'How the Fresnel lens let a lighthouse reach the horizon', by: 'forum.example · 186 comments',
    p: ['I restored a third-order lens. The brass frame weighs more than the glass, which surprised everyone.', 'The bit about Cordouan is right, but the first trial lens was earlier, in 1822.', 'Anyone know a museum near London with a working first-order lens?'],
    f: [['Points', '412'], ['Comments', '186'], ['Posted by', 'mara_r'], ['Links to', 'lighthouse-heritage.example']],
    c: [['harbourlight', 'I restored a third-order lens. The brass frame weighs more than the glass.'], ['mara_r', 'The first trial lens was earlier, in 1822.'], ['n_ferris', 'Anyone know a museum near London with a working first-order lens?']] },
  shop: { h: 'Fresnel lens desk lamp, brass', by: 'shop.example · sold by Harbour Lighting',
    p: ['A brass desk lamp with a 120 mm glass Fresnel lens.', 'In stock; arrives Friday 6 Nov.'],
    f: [['Price', '£84.00'], ['Lens', '120 mm glass Fresnel'], ['Bulb', 'E27, LED up to 8 W'], ['Height', '38 cm']],
    c: [['verified buyer', '“The rings throw a lovely soft pattern on the ceiling.”'], ['verified buyer', '“Base wobbles on a soft desk.”']] },
  plan: { h: 'Planning application 24/0815: Keeper’s Cottage extension', by: 'planning.example',
    p: ['Single-storey rear extension at Keeper’s Cottage, Point Rd.', 'Heritage officer consulted 23 Oct 2026.'],
    f: [['Status', 'Awaiting decision'], ['Decision due', '18 Dec 2026'], ['Comments close', '20 Nov 2026']], c: [] },
};
function otherLayout(t, L) {
  const x = PAGE_TEXT[pageOf(t)]; if (!x) return '';
  const fam = "font-family:'IBM Plex Sans',sans-serif;font-size:calc(var(--rs) - 3px)";
  let body = '';
  if (L === 'Article') body = `<div class="by">${esc(x.by)}</div>${x.p.map(p => `<p>${esc(p)}</p>`).join('')}`;
  if (L === 'Discussion') body = `<div class="by">${esc(x.by)}</div>${x.c.length ? x.c.map(c => `<div class="ccard"><div class="h"><b>${esc(c[0])}</b></div><p>${esc(c[1])}</p></div>`).join('')
    : `<p class="hidden-line">This page has no comments. Its paragraphs are shown one by one.</p>${x.p.map(p => `<div class="ccard"><p>${esc(p)}</p></div>`).join('')}`}`;
  if (L === 'Product') body = `<div class="rsec">Key facts</div><div class="facts">${x.f.map(f => `<span>${esc(f[0])}</span><span class="v">${esc(f[1])}</span><button class="onpage" data-act="onpage">on page</button>`).join('')}</div>`;
  if (L === 'Arranged') body = `<div class="by">Arranged by Dunton · the words are the page’s own</div><div class="rsec">Key facts</div><div class="facts">${x.f.map(f => `<span>${esc(f[0])}</span><span class="v">${esc(f[1])}</span><button class="onpage" data-act="onpage">on page</button>`).join('')}</div><div class="rsec">What it says</div>${x.p.map(p => `<p>${esc(p)}</p>`).join('')}`;
  return `<div class="rv ${S.look.paper}" style="${lookStyle()}">${readerBar(t)}<div class="rbody" style="${L === 'Article' ? '' : fam}"><h1 style="font-family:'IBM Plex Serif',serif">${esc(x.h)}</h1>${body}</div></div>`;
}
hook('view', t => S.reader[t.id] && S.rvLay && S.rvLay[t.id] && S.rvLay[t.id] !== naturalLayout(t) ? otherLayout(t, S.rvLay[t.id]) : '');

/* ---------------- A3: forget a kept arrangement, from the lock ---------------- */
hook('siteMenu', t => t.host === 'planning.example' && S.keptArrangement
  ? `<div class="hr"></div><button class="mi" data-act="arr-forget">${IC.kit}<span class="two"><span>Forget this arrangement</span><small>Saved on this Mac · used on every visit</small></span></button>` : '');
ACT['arr-forget'] = () => { S.keptArrangement = false; closeFloating(); if (S.reader.plan) S.arrange.plan = 'offer'; mark('arr-forget'); toast('Forgotten. Next time, Reading view offers to arrange the page again.'); };

/* ---------------- A4, A5: Open in split view, from a link's menu or a Glance ---------------- */
TABS.push(
  { id: 'lk-memoir', page: 'glancepage', which: 'memoir', title: 'Mémoire sur la diffraction de la lumière', host: 'memoirs-archive.example', path: '/memoire-diffraction', fav: 'G', favBg: '#6E2C2C' },
  { id: 'lk-orders', page: 'glancepage', which: 'orders', title: 'Lighthouse lens sizes — Lumen', host: 'lumen-encyclopedia.example', path: '/p/Fresnel_lens#sizes', fav: 'W', favBg: '#6B6F5E' },
);
hook('view', t => {
  if (pageOf(t) !== 'glancepage') return ''; const g = GLANCES[t.which];
  return `<div class="pg"><div class="kick">${esc(g.url)}</div><h1>${esc(g.h)}</h1>${g.p.map(x => `<p>${esc(x)}</p>`).join('')}<div style="height:220px;border-radius:8px;background:#F1EDE4;margin-top:10px"></div></div>`;
});
function splitWithLink(which) {
  const id = `lk-${which}`; const sp = curSpace(); if (!sp.tabs.includes(id)) sp.tabs.splice(sp.tabs.indexOf(S.tab) + 1, 0, id);
  S.split = { base: S.tab, with: id }; mark('pa-split');
}
hook('linkMenu', () => `<button class="mi" data-act="ctx-split">Open in split view</button>`);
ACT['ctx-split'] = () => { const w = S.ctx.which; S.ctx = null; splitWithLink(w); };
hook('glanceHead', () => `<button class="btn small" data-act="glance-split">Open in split view</button>`);
ACT['glance-split'] = () => { const w = S.glance.which; S.glance = null; S.seen.glance = true; splitWithLink(w); };

/* ---------------- A7: Reading view side by side with the source ---------------- */
hook('readerBar', t => isPhone() || (S.side && !(S.split && S.split.rv)) ? '' : `<button class="btn small ghost" data-act="rv-split">${S.split && S.split.rv && S.split.base === t.id ? 'One page' : 'Side by side'}</button>`);
ACT['rv-split'] = () => { const t = cur(); S.split = S.split && S.split.rv ? null : { base: t.id, with: t.id, rv: true }; mark('rv-split'); };

/* ---------------- A6: select text → Copy · Chat about this · Search for this (· Add to your chat, N4) ---------------- */
document.addEventListener('mouseup', e => {
  if (window.Onboarding.isOpen() || e.target.closest('.selbar')) return;
  setTimeout(() => {
    const sel = window.getSelection(); const text = sel ? sel.toString().trim() : '';
    const inPage = sel && sel.rangeCount && sel.anchorNode && sel.anchorNode.parentElement && sel.anchorNode.parentElement.closest('#view .pg,#view .rbody,#view .wk,#view .pdf-page');
    if (!text || text.length < 3 || !inPage) { if (S.selbar) { S.selbar = null; render(); } return; }
    const r = sel.getRangeAt(0).getBoundingClientRect(); const win = $('#win').getBoundingClientRect();
    S.selbar = { text: text.slice(0, 160), x: r.left + r.width / 2 - win.left, y: r.top - win.top, tab: S.tab };
    mark('select'); drawSelbar();
  }, 0);
});
function selbarHTML() {
  const sb = S.selbar; if (!sb || sb.tab !== S.tab) return '';
  const t = cur(); const ask = answersHere(t); const w = (ask ? 300 : 196) + (drawHooks('selbar', t) ? 130 : 0); const win = $('#win').getBoundingClientRect();
  const left = Math.max(8, Math.min(sb.x - w / 2, win.width - w - 8)); const top = Math.max(8, sb.y - 46);
  return `<div class="selbar" id="selbar" style="left:${left}px;top:${top}px" role="toolbar" aria-label="Selected text">
    <button data-act="sel-copy">Copy</button>${ask ? `<button data-act="sel-ask">${IC.ask}Chat about this</button>` : ''}<button data-act="sel-search">${IC.search}Search for this</button>${drawHooks('selbar', t)}</div>`;
}
/* Drawn without a full redraw, so the selection stays. */
function drawSelbar() { let el = $('#sellayer'); if (!el) { $('#win').insertAdjacentHTML('beforeend', '<div id="sellayer"></div>'); el = $('#sellayer'); } el.innerHTML = selbarHTML(); }
hook('after', drawSelbar);
document.addEventListener('pointerdown', e => { if (S.selbar && !e.target.closest('.selbar')) { S.selbar = null; drawSelbar(); } });
ACT['sel-copy'] = () => { S.selbar = null; toast('Copied.'); };
ACT['sel-search'] = () => { const q = S.selbar.text; S.selbar = null; toast(`Searching the web for “${q.slice(0, 40)}${q.length > 40 ? '…' : ''}” in a new tab.`); };
ACT['sel-ask'] = () => { const q = S.selbar.text; S.selbar = null; window.getSelection().removeAllRanges(); openPageChat(cur(), { q: `“${q}”`, kind: 'sel' }); };

/* ---------------- Guide ---------------- */
const G_RH = 'Reading and helpers';
STEPS.push(
  { id: 'rv-layout', g: G_RH, t: 'Read a page as another layout', s: 'In Reading view, press “Article ▾” and pick Discussion or Product. “Side by side” shows the page next to it.', go: () => { prep('article'); S.seen.readOffer = true; S.reader.article = true; S.menu = 'rv-layout'; } },
  { id: 'select', g: G_RH, t: 'Select text, then chat about it', s: 'Select a sentence on the page: Copy · Chat about this · Search for this. With Chat off there is no Chat.', go: () => { prep('article'); S.seen.readOffer = true; } },
  { id: 'arr-forget', g: G_RH, t: 'A kept arrangement', s: 'The planning page opens arranged, nothing sent. The lock › “Forget this arrangement”.', go: () => { prep('plan'); S.seen.readOffer = true; S.keptArrangement = true; S.reader.plan = true; S.arrange.plan = 'done'; } },
);
