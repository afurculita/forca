'use strict';
/* ------------------------------------------------------------------ *
 * Six more moments (2026-11-07). Designed on .work/feel/moments/     *
 * (group “Six more moments”: nohist-a, carry-a, drop-a, join-a,      *
 * restore-a, import-a). Uses the toolkit in more/moments.js.          *
 *   - Back or Forward with nowhere to go (every tab here starts with  *
 *     no history): a narrow tide against the toolbar edge beside the  *
 *     button, 0.36s. Click, ⌘[ or ⌘].                                 *
 *   - Dragging a tab: the smallest real reorder, within its own list  *
 *     (Tab strip, One row, Vertical tabs, Sidebar only), with a rope  *
 *     drop marker. The tab tilts with your speed (≤ 8°; a wide row    *
 *     less, so its ends move ≤ 6px) and settles flat in 0.3s with the *
 *     needle ease when you stop.                                      *
 *   - A tab dropped into place: it is in its new place at once; the   *
 *     marker gives like a mooring rope and pulls straight in 0.16s.   *
 *   - A page joining a chat (Add a page, or @): its chip is there at  *
 *     once; a folded paper corner settles 8px into it in 0.18s.       *
 *   - A space opened again from All spaces (or Reopen where I left    *
 *     off): a rope from its name turns once round its dot (or a post) *
 *     and goes slack, 0.34s: tied up here again.                      *
 *   - An import finishing (onboarding.js fires 'ob-imported'): the    *
 *     waterline under the rows settles in 0.24s; the words stay.      *
 * Never in Banking or in the onboarding's own steps other than the    *
 * import; each one plays at most once in 10 seconds; Reduce Motion    *
 * gives the still form; Reduce transparency drops the water wash.     *
 * ------------------------------------------------------------------ */

/* ---------------- Shared ---------------- */
const MM_LAST = {};   // effect → when it last played
function mmOnce(key) { const now = performance.now(); if (MM_LAST[key] && now - MM_LAST[key] < 10000) return false; MM_LAST[key] = now; return true; }
window.__mmReset = () => { for (const k in MM_LAST) delete MM_LAST[k]; };   // for the headless checks
const mmQuiet = () => mvBank(S.space) || !!S.locked || window.Onboarding.isOpen();
function mmStage(kind, z) { const st = moStage(`mm-${kind}`); [st.u, st.o, st.n].forEach(l => { l.classList.add('mmfx'); l.style.zIndex = z; }); return st; }
function mmRope(st, w) {   // the moments page's rope: a nib line and its lay
  const g = moEl('g', { color: st.p.ink }, st.n);
  return { g, base: moEl('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g),
    lay: moEl('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': w * 1.6, 'stroke-dasharray': (w * .55).toFixed(2) + ' ' + (w * 1.2).toFixed(2), opacity: .25 }, g) };
}
function mmRopeD(R, d, o) { moSet(R.base, { d }); moSet(R.lay, { d }); moOp(R.base, o * .9); moOp(R.lay, o * .25); }
const mmLine = (l, sag) => moSagD(l[0], l[1], l[2], l[3], sag);

/* ---------------- Back or Forward with nowhere further to go ---------------- */
function mmTideD(E, y0, y1, w, s) {   // a narrow tide against x = E; s = 1: the water lies left of E, -1: right
  if (w < .3) return 'M0 0'; const pts = [];
  for (let i = 0; i <= 5; i++) pts.push([E - s * (w * (.7 + .3 * Math.sin(Math.PI * i / 5)) + Math.sin(i * 1.9) * .5), y0 + (y1 - y0) * i / 5]);
  return moCurve(pts) + `L${moF1(E)} ${moF1(y1)}L${moF1(E)} ${moF1(y0)}Z`;
}
function mmTide(btn, s) {
  if (mmQuiet() || !btn.isConnected || !mmOnce('tide')) return;
  const st = mmStage('tide', 31), B = st.b(btn), p = st.p, E = s > 0 ? B.x - 1 : B.r + 1, y0 = B.cy - 11, y1 = B.cy + 11;
  const wash = moEl('path', { class: 'wash', fill: st.dark ? '#6FB0D6' : p.water, 'fill-opacity': st.dark ? .95 : .55, filter: st.filter('fwS', moBox(E - 10, y0, 20, y1 - y0), 12) }, st.u);
  const mark = moInk(moEl('g', { color: p.ink }, st.o), `M${moF1(E)} ${moF1(B.cy - 7)}V${moF1(B.cy + 7)}`, st.dark ? 2.2 : 1.8, 0, st.filter('fnib', moBox(E - 3, B.cy - 9, 6, 18), 8)); moDrawP(mark, 1);
  if (mvReduced()) { moSet(wash, { d: mmTideD(E, y0, y1, 5, s) }); moOp(mark, .85); moRun(st, 300, () => {}, () => moStageEnd(st)); return; }
  moRun(st, 360, t => {
    moSet(wash, { d: mmTideD(E, y0, y1, 6 * MO_EASE.out(moSeg(t, 0, 120)) * (1 - MO_EASE.io(moSeg(t, 180, 360))), s) });
    moOp(mark, .85 * moSeg(t, 0, 40) * (1 - moSeg(t, 240, 360)));
  }, () => moStageEnd(st));
}
const MM_NAV = '#frame button[aria-label="Back"],#frame button[aria-label="Forward"]';
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(MM_NAV); if (b) mmTide(b, b.getAttribute('aria-label') === 'Back' ? 1 : -1); });
hook('key', e => {
  if (!e.metaKey || e.ctrlKey || e.altKey || (e.code !== 'BracketLeft' && e.code !== 'BracketRight')) return false;
  const back = e.code === 'BracketLeft', b = $(`#frame button[aria-label="${back ? 'Back' : 'Forward'}"]`); if (!b) return false;
  e.preventDefault(); mmTide(b, back ? 1 : -1); return true;
});

/* ---------------- Dragging a tab, and dropping it ---------------- */
const MM_TAB = '#frame .strip > .tab[data-tab],#frame .otabs > .otab[data-tab],#frame .tlist > .vtab[data-tab]';
let MM_DRAG = null, mmNoClick = false, mmDropDue = null;
/* The list a tab sits in, in order. One row draws the current tab as the address, in its place, so there each child
 * is a tab; elsewhere only the [data-tab] children are. Null when the list does not match the space's tabs. */
function mmList(el) {
  const list = el.parentElement, one = list.classList.contains('otabs');
  const items = [...list.children].filter(c => one || c.dataset.tab);
  return items.length === curSpace().tabs.length ? { list, items, vert: list.classList.contains('tlist') } : null;
}
function mmSlot(d, i) {   // the line between d.rs[i - 1] and d.rs[i] among the tabs that stay (layout boxes, window pixels)
  const rs = d.rs, n = rs.length, a = rs[Math.min(Math.max(i, 0), n - 1)];
  if (d.vert) { const y = i <= 0 ? rs[0].y : i >= n ? rs[n - 1].b : (rs[i - 1].b + rs[i].y) / 2; return [a.x + 4, y, a.r - 4, y]; }
  const x = i <= 0 ? rs[0].x - 1 : i >= n ? rs[n - 1].r + 1 : (rs[i - 1].r + rs[i].x) / 2; return [x, a.y + 3, x, a.b - 3];
}
const mmMarkD = (d, ln, sag) => d.vert ? mmLine(ln, sag) : mmLine([ln[2], ln[3], ln[0], ln[1]], sag);   // a vertical marker bows to the right
function mmPose(d) {
  let el = d.el; if (!el.isConnected) { el = d.el = $(`#frame [data-tab="${d.id}"]`); if (!el) return; el.classList.add('mm-carry'); }
  el.style.transform = `${d.vert ? 'translateY' : 'translateX'}(${moF1(d.pos)}px) rotate(${(d.vert ? -d.tilt : d.tilt).toFixed(2)}deg)`;
}
function mmDragStart(d) {
  const lst = mmList(d.el); if (!lst) return false;
  Object.assign(d, lst, { on: true, from: lst.items.indexOf(d.el), pos: 0, v: 0, tilt: 0, still: mvReduced() || mvBank(S.space), last: performance.now() });
  d.st = mmStage('drop', 34);
  const others = d.items.filter(x => x !== d.el); d.rs = others.map(x => d.st.b(x)); d.b0 = d.st.b(d.el);
  d.cap = d.vert ? Math.min(8, Math.atan(12 / d.b0.w) * 180 / Math.PI) : 8;   // a wide row tilts less: its ends move at most 6px
  d.rope = mmRope(d.st, 1.5); d.at = d.from;
  d.el.classList.add('mm-carry'); $('#win').classList.add('mm-dragging');
  const tick = now => {
    if (!d.on) return;
    if (!d.still) {
      if (now - d.last > 50) { if (!d.settle) d.settle = { t0: now, from: d.tilt }; d.tilt = d.settle.from * (1 - MO_EASE.needle(moSeg(now - d.settle.t0, 0, 300))); }   // you stopped: flat in 0.3s
      else d.tilt += (moCl(d.v * 40, -d.cap, d.cap) - d.tilt) * .35;
    }
    mmPose(d); d.raf = requestAnimationFrame(tick);
  };
  d.raf = requestAnimationFrame(tick);
  return true;
}
function mmDragMove(d, delta) {
  const now = performance.now(), dt = Math.max(1, now - d.last);
  d.v = d.v * .6 + ((delta - d.pos) / dt) * .4; d.pos = delta; d.last = now; d.settle = null;
  const c = (d.vert ? d.b0.cy : d.b0.cx) + d.pos;
  d.at = d.rs.filter(r => (d.vert ? r.cy : r.cx) < c).length;   // its index among the others when it lands
  mmRopeD(d.rope, mmMarkD(d, mmSlot(d, d.at), 0), 1); mmPose(d);
}
function mmDragStop(d, drop) {
  d.on = false; cancelAnimationFrame(d.raf); moStageEnd(d.st);
  const el = d.el.isConnected ? d.el : $(`#frame [data-tab="${d.id}"]`); if (el) { el.classList.remove('mm-carry'); el.style.transform = ''; }
  $('#win').classList.remove('mm-dragging'); MM_DRAG = null;
  if (!drop || d.at === d.from) return;
  const tabs = curSpace().tabs; tabs.splice(d.from, 1); tabs.splice(d.at, 0, d.id);   // the result, at once
  mmDropDue = { id: d.id, tilt: d.still ? 0 : d.tilt, vert: d.vert };
  render();
}
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || e.pointerType === 'touch' || isPhone() || window.Onboarding.isOpen() || S.renaming) return;
  const el = e.target.closest && e.target.closest(MM_TAB); if (!el || e.target.closest('[data-act]')) return;
  MM_DRAG = { el, id: el.dataset.tab, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false };
});
document.addEventListener('pointermove', e => {
  const d = MM_DRAG; if (!d || e.pointerId !== d.pid) return;
  const dx = e.clientX - d.x, dy = e.clientY - d.y;
  if (!d.on) {
    const vert = !!d.el.closest('.tlist'), along = vert ? dy : dx, across = vert ? dx : dy;
    if (Math.abs(across) > 8 && Math.abs(across) > Math.abs(along)) { MM_DRAG = null; return; }   // a sideways move on the column is the space swipe
    if (Math.abs(along) < 5 || !mmDragStart(d)) return;
  }
  e.preventDefault(); mmDragMove(d, d.vert ? dy : dx);
});
const mmUp = e => { const d = MM_DRAG; if (!d || e.pointerId !== d.pid) return; if (!d.on) { MM_DRAG = null; return; }
  mmNoClick = true; setTimeout(() => { mmNoClick = false; }, 60); mmDragStop(d, e.type === 'pointerup'); };
document.addEventListener('pointerup', mmUp);
document.addEventListener('pointercancel', mmUp);
document.addEventListener('click', e => { if (mmNoClick) { e.stopPropagation(); e.preventDefault(); mmNoClick = false; } }, true);   // a drag is not a click
hook('key', e => { if (e.key === 'Escape' && MM_DRAG && MM_DRAG.on) { mmDragStop(MM_DRAG, false); return true; } return false; });

function mmDropPlay(due) {
  const el = $(`#frame [data-tab="${due.id}"]`); if (!el) return;
  const lst = mmList(el); if (!lst) return;
  if (due.tilt && Math.abs(due.tilt) > .2) {   // it lands still tilted: flat in 0.3s with the needle ease
    const t0 = performance.now(), a0 = due.vert ? -due.tilt : due.tilt;
    const step = now => { if (!el.isConnected) return; const k = 1 - MO_EASE.needle(moSeg(now - t0, 0, 300)); el.style.transform = Math.abs(k) > .002 ? `rotate(${(a0 * k).toFixed(2)}deg)` : ''; if (now - t0 < 300) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  if (mvBank(S.space) || !mmOnce('drop')) return;
  const st = mmStage('drop', 34), d = { vert: lst.vert, rs: lst.items.map(x => st.b(x)) }, i = lst.items.indexOf(el);
  const ln = mmSlot(d, i), rope = mmRope(st, 1.5), end = () => moStageEnd(st);
  if (mvReduced()) { mmRopeD(rope, mmMarkD(d, ln, 0), 1); moRun(st, 200, () => {}, end); return; }
  moRun(st, 280, t => mmRopeD(rope, mmMarkD(d, ln, 3.2 * (1 - MO_EASE.needle(moSeg(t, 0, 160)))), 1 - moSeg(t, 160, 280)), end);
}

/* ---------------- A page joining a chat ---------------- */
let mmAtts = null;   // the chips as the last render drew them (an action changes N.atts before it renders)
const mmAttSnap = () => ({ tab: S.tab, where: N.where, ids: N.atts.filter(a => !a.thisPage).map(a => a.id) });
function mmJoin(i) {
  const chips = [...document.querySelectorAll('#win .tchip.at')], chip = chips[i]; if (!chip || mmQuiet() || !mmOnce('join')) return;
  const st = mmStage('join', 75), C = st.b(chip), s = 9, p = st.p, rad = 3;
  const cut = moEl('path', { d: `M${moF1(C.r - s)} ${moF1(C.y - .5)}H${moF1(C.r + .5)}V${moF1(C.y + s)}Z`, style: 'fill:var(--pop)', opacity: 0 }, st.n);
  const g = moEl('g', {}, st.n);
  moEl('path', { d: `M${moF1(C.r - s)} ${moF1(C.y + .5)}L${moF1(C.r - .5)} ${moF1(C.y + s)}H${moF1(C.r - s + rad)}Q${moF1(C.r - s)} ${moF1(C.y + s)} ${moF1(C.r - s)} ${moF1(C.y + s - rad)}Z`,
    fill: st.dark ? '#D9CCB6' : '#FFF7EC', stroke: p.ink, 'stroke-width': .9, 'stroke-linejoin': 'round', 'stroke-opacity': .8, filter: st.filter('fnib', moBox(C.r - 12, C.y - 10, 18, 18), 6) }, g);
  const end = () => moStageEnd(st);
  if (mvReduced()) { moOp(cut, 1); moRun(st, 300, () => {}, end); return; }
  moRun(st, 420, t => { const k = 1 - MO_EASE.needle(moSeg(t, 0, 180)); moSet(g, { transform: `translate(${moF1(5.6 * k)} ${moF1(-5.6 * k)})` });   // 8px on the diagonal
    moOp(g, moSeg(t, 0, 40) * (1 - moSeg(t, 300, 420))); moOp(cut, moSeg(t, 120, 180) * (1 - moSeg(t, 300, 420))); }, end);
}

/* ---------------- A space opened again ---------------- */
let mmBack = null;
const mmBackMark = el => { const c = el.closest('.allsp [data-act="as-go"]') || el.closest('[data-act="re-open"]'); if (c) mmBack = { id: c.dataset.s || S.space, from: S.space, pf: S.profile, at: performance.now(), re: !c.dataset.s }; };
document.addEventListener('click', e => { if (e.target.closest) mmBackMark(e.target); }, true);
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest) mmBackMark(e.target); }, true);
/* The rope runs from under the name to the space's dot and takes one turn round it, as a line round a post; a space
 * with no dot (not in a Project) gets a small mooring post just left of its name instead. Then it goes slack. */
function mmHitchD(D, rx, ry, T, sag) {
  const a = 50 * Math.PI / 180, A = [D.x + rx * Math.cos(a), D.y + ry * Math.sin(a)], mx = (T[0] + A[0]) / 2, my = (T[1] + A[1]) / 2 + sag * 2, pts = [];
  for (let i = 0; i <= 5; i++) { const u = i / 5; pts.push([(1 - u) * (1 - u) * T[0] + 2 * (1 - u) * u * mx + u * u * A[0], (1 - u) * (1 - u) * T[1] + 2 * (1 - u) * u * my + u * u * A[1]]); }
  for (let i = 1; i <= 14; i++) { const b = a + i / 14 * Math.PI * 2.15, k = 1 + .22 * i / 14; pts.push([D.x + rx * k * Math.cos(b), D.y + ry * k * Math.sin(b)]); }
  return moCurve(pts);
}
function mmMoor() {
  const nm = $('#spacebtn b'); if (!nm || mmQuiet() || !mmOnce('restore')) return;
  const st = mmStage('moor', 33), N0 = st.b(nm), dot = $('#spacebtn .dot'), T = [N0.x + Math.min(26, N0.w * .45), N0.b + 1.5];
  let D, rx, ry, post = null;
  if (dot) { const B = st.b(dot); D = { x: B.cx, y: B.cy }; rx = ry = B.w / 2 + 2.6; }
  else { const lab = st.b(nm.closest('.space,.plate,.ident') || nm); D = { x: Math.max(lab.x + 6, N0.x - 8), y: N0.cy - 1 }; rx = 4.4; ry = 2; post = moBollard(st, D.x, D.y, .95); }
  const rope = mmRope(st, 1.3); rope.base.setAttribute('pathLength', 1);
  const at = (sag, draw, o, lay) => { const d = mmHitchD(D, rx, ry, T, sag); moSet(rope.base, { d }); moSet(rope.lay, { d }); moDrawP(rope.base, draw); moOp(rope.base, .9 * o); moOp(rope.lay, .25 * o * lay); if (post) moOp(post, o); };
  const end = () => moStageEnd(st);
  if (mvReduced()) { at(0, 1, 1, 1); moRun(st, 260, () => {}, end); return; }
  moRun(st, 340, t => at(3.5 * MO_EASE.out(moSeg(t, 220, 320)), MO_EASE.out(moSeg(t, 0, 150)), 1 - moSeg(t, 260, 340), moSeg(t, 140, 160)), end);   // thrown and turned, taut, then slack
}

hook('after', () => {
  if (mmDropDue) { const due = mmDropDue; mmDropDue = null; mmDropPlay(due); }
  const now = mmAttSnap(), was = mmAtts; mmAtts = now;
  if (was && now.where && now.tab === was.tab && now.where === was.where && now.ids.length === was.ids.length + 1 && was.ids.every((id, i) => now.ids[i] === id)) mmJoin(now.ids.length - 1);
  if (mmBack) {
    const b = mmBack; mmBack = null;
    /* only a real return, in the same Profile (a Profile crossing has its own moment) */
    if (performance.now() - b.at < 1500 && S.space === b.id && (b.re || b.id !== b.from) && S.profile === b.pf) mmMoor();
  }
});

/* ---------------- An import finishing ---------------- */
/* The onboarding is always on paper, so this uses the light pigments. The marks live in the sheet, so they move
 * and scroll with it. */
document.addEventListener('ob-imported', () => {
  const sheet = $('#ob .ob-sheet[data-k="3"]'), rows = sheet && sheet.querySelector('.ob-items'); if (!rows || !mmOnce('import')) return;
  const R = { x: rows.offsetLeft, y: rows.offsetTop, w: rows.offsetWidth, h: rows.offsetHeight }, p = moPal(false), id = `mmlv${performance.now() | 0}`;
  const W = sheet.scrollWidth, H = sheet.scrollHeight, y = R.y + R.h + 5, x0 = R.x, x1 = R.x + R.w;
  const svg = moEl('svg', { class: 'mmfx mm-level', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' }); sheet.appendChild(svg);
  const defs = moEl('defs', {}, svg), f = (name, bx) => { const e = moEl('filter', { id: `${id}-${name}`, filterUnits: 'userSpaceOnUse', x: bx.x - 12, y: bx.y - 12, width: bx.w + 24, height: bx.h + 24, 'color-interpolation-filters': 'sRGB' }, defs); e.innerHTML = MO_FILTERS[name]; return `url(#${id}-${name})`; };
  const band = moEl('path', { class: 'wash', fill: p.water, 'fill-opacity': .45, filter: f('fwS', moBox(x0, y - 4, R.w, 12)) }, svg);
  const line = moInk(moEl('g', { color: p.ink }, svg), 'M0 0', 1.1, 0, f('fnib', moBox(x0, y - 4, R.w, 8))); moDrawP(line, 1);
  const at = (amp, o) => { const pts = []; for (let i = 0; i <= 14; i++) { const x = x0 + R.w * i / 14; pts.push([x, y + amp * Math.sin((x - x0) * .09 + 1)]); }
    const d = moCurve(pts); moSet(line, { d }); moOp(line, .8 * o); moSet(band, { d: d + `L${moF1(x1)} ${moF1(y + 6)}L${moF1(x0)} ${moF1(y + 6)}Z` }); moOp(band, o); };
  const st = { over: false }, end = () => svg.remove();
  if (mvReduced()) { at(0, 1); setTimeout(end, 300); return; }
  moRun(st, 400, t => at(3 * (1 - MO_EASE.needle(moSeg(t, 0, 240))), moSeg(t, 0, 30) * (1 - moSeg(t, 240, 400))), end);
});
