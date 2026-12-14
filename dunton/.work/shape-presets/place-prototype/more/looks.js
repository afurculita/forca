'use strict';
/* ------------------------------------------------------------------ *
 * Window style (2026-11-06): the nine looks from .work/feel/look, as   *
 * one choice in Settings › Appearance. The style is a data- attribute  *
 * on <html> (data-wlook="1".."8"); more/looks.css scopes every rule    *
 * under it. Classic (look 0) is the prototype as it was: no attribute, *
 * no extra rules. A style changes only materials, colours and type:    *
 * no size or place changes. Default: 7 Harbour glass.                  *
 * Also set here: data-scheme (light or dark, as the page shows it),    *
 * data-wframe (6–8: the harbour behind frosted chrome), data-wcontent  *
 * (7–8: ruled content), data-rt (Reduce transparency: glass is solid). *
 * Moments (how each look opens the box) are out of scope; only 6–8's   *
 * plain glass fade of the box and 8's one rim warm-up are here.        *
 * ------------------------------------------------------------------ */

/* The names are the looks page's, with look 0 called Classic. */
const WLOOKS = [[0, 'Classic'], [1, 'Cream glass'], [2, 'Paper first'], [3, 'Harbour light'], [4, 'Ink and margin'],
  [5, 'Survey sheet'], [6, 'Under glass'], [7, 'Harbour glass'], [8, 'Harbour glass, bolder']];
const WL_DEFAULT = 7;
const WL_KEY = 'dunton-place-wlook', WL_RT_KEY = 'dunton-place-rt';
const RT_QUERY = matchMedia('(prefers-reduced-transparency: reduce)');
const DARK_QUERY = matchMedia('(prefers-color-scheme: dark)');

/* Saved on this Mac, so a guide step (which starts S over) keeps the style you picked. */
function wlSaved() {
  try { const v = localStorage.getItem(WL_KEY); return WLOOKS.some(([n]) => String(n) === v) ? +v : WL_DEFAULT; } catch (e) { return WL_DEFAULT; }
}
function wlRtSaved() {
  try { const v = localStorage.getItem(WL_RT_KEY); return v === null ? RT_QUERY.matches : v === '1'; } catch (e) { return RT_QUERY.matches; }
}
function wlSave() {
  try { localStorage.setItem(WL_KEY, String(S.wlook)); localStorage.setItem(WL_RT_KEY, S.wrt ? '1' : '0'); } catch (e) { /* private window: the pick lasts this visit */ }
}
const wlDark = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && DARK_QUERY.matches); };

/* The harbour, after the onboarding's watercolour: sky, far shore, sea, the lighthouse and two boats.
 * Ported from the looks page's painting(); it uses this page's #wash and #washS filters. */
function wlPainting(dark) {
  const c = dark ? { paper: '#10151F', sky: '#1C2843', sky2: '#3A4F78', shore: '#5C4630', sea: '#14383A', sea2: '#1E5650', tower: '#C9B9A3', lamp: '#FFE6A6' }
    : { paper: '#F2E6D0', sky: '#8EA5C6', sky2: '#C8D3E2', shore: '#E0B676', sea: '#4E8C7C', sea2: '#2E6A6A', tower: '#FFF7EC', lamp: '#FFD45E' };
  const blend = dark ? 'screen' : 'multiply';
  return `<svg viewBox="0 0 1180 740" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="1180" height="740" fill="${c.paper}"/>
    <g filter="url(#wash)" style="mix-blend-mode:${dark ? 'normal' : 'multiply'}">
      <path d="M-20 -20H1200V250C980 236 760 272 520 250S120 236 -20 256Z" fill="${c.sky}" opacity="${dark ? .9 : .5}"/>
      <path d="M-20 120C240 96 520 150 800 118S1100 108 1200 126V210C900 196 600 230 300 206S60 200 -20 214Z" fill="${c.sky2}" opacity="${dark ? .4 : .45}"/>
      <path d="M-20 262C200 236 420 268 700 250S1060 236 1200 246V320H-20Z" fill="${c.shore}" opacity="${dark ? .6 : .55}"/>
      <path d="M-20 318H1200V760H-20Z" fill="${c.sea}" opacity="${dark ? .95 : .5}"/>
      <path d="M-20 470C300 446 620 500 900 468S1140 456 1200 462V760H-20Z" fill="${c.sea2}" opacity="${dark ? .5 : .32}"/>
    </g>
    <g filter="url(#washS)"><path d="M118 300 125 150H151L158 300Z" fill="${c.tower}"/><path d="M121 230H155V246H121ZM124 186H152V200H124Z" fill="#B84A32" opacity=".8"/><rect x="124" y="126" width="28" height="22" rx="3" fill="${c.lamp}"/></g>
    ${dark ? '<g style="mix-blend-mode:screen" opacity=".35"><path d="M150 132 1180 40 1180 230Z" fill="#FFE6A6" opacity=".35"/><path d="M150 136 1180 110 1180 170Z" fill="#FFF1C9" opacity=".45"/></g>' : ''}
    <g filter="url(#washS)" style="mix-blend-mode:${blend}"><path d="M640 420h70l-12 14h-46zM672 420 676 380 700 420z" fill="#E4599B" opacity=".8"/><path d="M880 520h56l-10 12h-36zM906 520 909 488 928 520z" fill="#FFC945" opacity=".85"/></g>
  </svg>`;
}

/* Put the style on <html>, and the painting behind the window's chrome for 6–8. */
function wlApply() {
  const root = document.documentElement, n = S.wlook, dark = wlDark();
  root.dataset.scheme = dark ? 'dark' : 'light';
  if (n) root.dataset.wlook = String(n); else delete root.dataset.wlook;
  if (n >= 6) root.dataset.wframe = 'hg'; else delete root.dataset.wframe;
  if (n >= 7) root.dataset.wcontent = 'ruled'; else delete root.dataset.wcontent;
  if (S.wrt) root.dataset.rt = ''; else delete root.dataset.rt;
  const win = document.getElementById('win'); let paint = document.getElementById('wlpaint');
  if (n >= 6 && win) {
    if (!paint) { paint = document.createElement('div'); paint.id = 'wlpaint'; paint.className = 'wl-paint'; paint.setAttribute('aria-hidden', 'true'); win.prepend(paint); }
    const key = dark ? 'dark' : 'light';
    if (paint.dataset.k !== key) { paint.innerHTML = wlPainting(dark); paint.dataset.k = key; }
  } else if (paint) paint.remove();
}

hook('before', () => {
  if (S.wlook === undefined) S.wlook = wlSaved();
  if (S.wrt === undefined) S.wrt = wlRtSaved();
  wlApply();
});
DARK_QUERY.addEventListener('change', () => render());
RT_QUERY.addEventListener('change', () => { try { if (localStorage.getItem(WL_RT_KEY) !== null) return; } catch (e) { /* follow the Mac */ } S.wrt = RT_QUERY.matches; render(); });

/* 6–8: the box fades in as its glass gathers, once, when it opens (not on every redraw while you type).
 * 8 also warms its rim once (looks.css). Reduce Motion: a plain short fade. */
let wlBoxOpen = false;
hook('after', () => {
  const box = document.querySelector('.addr.grow .gbox, .ntpal');
  if (box && !wlBoxOpen && S.wlook >= 6) box.classList.add('wl-in');
  wlBoxOpen = !!box;
});

/* ---------------- Settings › Appearance: Window style ---------------- */
/* A small real window per style: the thumbnail carries data-wl, and looks.css gives it that style's tokens. */
function wlThumb(n, dark) {
  const side = S.layout === 'vtabs' || S.layout === 'sidebar';
  const paint = n >= 6 ? `<span class="t-paint">${wlPainting(dark)}</span>` : '';
  const lights = '<span class="t-lights"><i></i><i></i><i></i></span>';
  const page = '<span class="t-page"><b>Lighthouse lenses</b><s></s><s></s><s class="short"></s></span>';
  if (side) return `<span class="wlt wlt-side" data-wl="${n}" aria-hidden="true">${paint}<span class="t-col">${lights}<span class="t-addr"></span><span class="t-vtab on"></span><span class="t-vtab"></span><span class="t-vtab"></span></span>${page}</span>`;
  return `<span class="wlt" data-wl="${n}" aria-hidden="true">${paint}<span class="t-strip">${lights}<span class="t-tab on"></span><span class="t-tab"></span><span class="t-tab"></span></span><span class="t-bar"><span class="t-pill"></span><span class="t-addr"></span></span>${page}</span>`;
}
function wlookGroup() {
  const dark = wlDark();
  const picks = WLOOKS.map(([n, name]) => `<button class="wlpick${S.wlook === n ? ' on' : ''}" role="radio" aria-checked="${S.wlook === n}" data-act="set-wlook" data-w="${n}">${wlThumb(n, dark)}<span class="wln">${esc(name)}</span></button>`).join('');
  return grp('Window style', 'colours, glass and type; nothing moves', `
      <div class="wlpicks" role="radiogroup" aria-label="Window style">${picks}</div>
      ${srow('Reduce transparency', 'Glass turns solid. It starts the way your Mac is set.', sw('set-wrt', S.wrt, 'Reduce transparency'))}`);
}
ACT['set-wlook'] = el => { S.wlook = +el.dataset.w; wlSave(); mark('set-wlook'); };
ACT['set-wrt'] = () => { S.wrt = !S.wrt; wlSave(); };

STEPS.push({ id: 'set-wlook', g: G_SET, t: 'Window style', s: 'Settings › Appearance: nine styles, each a small window. Harbour glass is the default; Classic is one click away.',
  go: () => { prep('article'); S.seen.readOffer = true; openSettings('appearance'); } });
