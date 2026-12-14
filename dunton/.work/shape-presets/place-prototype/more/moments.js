'use strict';
/* ------------------------------------------------------------------ *
 * Moments (founder picks, 2026-11-06). Ported from                    *
 * .work/feel/moments/index.html: edge-b2, edge-c3 and nt-a2.          *
 *   - End of the line. Past the last space: B2, a narrow tide at the  *
 *     page's right edge, and the page gives up to 8px. Before the     *
 *     first space: C3, one rope from a cleat on the page to a bollard *
 *     at the window's left edge; it sags 14px and pulls taut as the   *
 *     page gives up to 8px. The first space is tied to the quay; past *
 *     the last space is open water. Only at a true end: mvNext()      *
 *     reads Settings › Moving between spaces (Cross freely: the first *
 *     and last space across Profiles; else the ends of this Profile's *
 *     line). Banking keeps the old resisting lane. A note says        *
 *     “Last/First space in {Profile} · All spaces” from the 8px       *
 *     limit; the end-of-line card takes its place when it opens.      *
 *   - New Tab: A2, the lamp that fades with use, counted per Profile  *
 *     (S.profiles[id].ntUses). 1st–3rd: the full lamp, 0.45s. 4th–20th:*
 *     a paler beam, 0.25s. Then only a glint on the box's top rim,    *
 *     0.16s. The box is solid and focused from the first frame.       *
 *   - Reduce Motion: the moments page's still forms.                  *
 * The six picked moments (2026-11-07, further down): keep-a, cite-ab, *
 * profile-a then profile-b, run-a, undo-b and last-b.                 *
 * Hooks: edge (switching.js mvMove/mvSpring), ntOpen (newtab.js       *
 * newTab), after. Drawing: three SVG layers over #win (under, ink,    *
 * plain), removed when the moment ends. Nothing here changes layout.  *
 * ------------------------------------------------------------------ */

/* ---------------- Toolkit (the moments page's, with an mo prefix) ---------------- */
const MO_NS = 'http://www.w3.org/2000/svg';
function moEl(tag, a, p) { const e = document.createElementNS(MO_NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
function moSet(e, a) { for (const k in a) e.setAttribute(k, a[k]); return e; }
const moF1 = v => (Math.round(v * 10) / 10).toString();
const moCl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const moSeg = (t, a, b) => moCl((t - a) / (b - a));
function moBez(x1, y1, x2, y2) {
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 10; i++) {
      const u = 1 - t, cx = 3 * x1 * t * u * u + 3 * x2 * t * t * u + t * t * t - x, d = 3 * x1 * u * u + 6 * (x2 - x1) * t * u + 3 * (1 - x2) * t * t;
      if (Math.abs(d) < 1e-6) break; t = moCl(t - cx / d);
    }
    const u = 1 - t; return 3 * y1 * t * u * u + 3 * y2 * t * t * u + t * t * t;
  };
}
const MO_EASE = { needle: moBez(.3, 1.42, .36, 1), out: t => 1 - Math.pow(1 - t, 3), io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
function moCurve(pts) {   // open Catmull-Rom, as in harbour-art.js
  let d = 'M' + moF1(pts[0][0]) + ' ' + moF1(pts[0][1]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += 'C' + moF1(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + moF1(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + moF1(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + moF1(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + moF1(p2[0]) + ' ' + moF1(p2[1]);
  }
  return d;
}
function moRrect(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); const f = moF1; return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`; }
function moBeamPath(x, y, ang, len, spread) {   // harbour-art.js beamPath
  const a1 = (ang - spread) * Math.PI / 180, a2 = (ang + spread) * Math.PI / 180, n0 = (ang - 90) * Math.PI / 180, w0 = 3, f = moF1;
  return 'M' + f(x + Math.cos(n0) * w0) + ' ' + f(y + Math.sin(n0) * w0) + 'L' + f(x + Math.cos(a1) * len) + ' ' + f(y + Math.sin(a1) * len) + 'L' + f(x + Math.cos(a2) * len) + ' ' + f(y + Math.sin(a2) * len) + 'L' + f(x - Math.cos(n0) * w0) + ' ' + f(y - Math.sin(n0) * w0) + 'Z';
}
const moOp = (e, v) => e.setAttribute('opacity', moCl(v).toFixed(3));
/* draw a path (pathLength=1) from its start up to p; show only the window [a,b] of it */
function moDrawP(e, p) { p = moCl(p); e.style.strokeDasharray = '1 2'; e.style.strokeDashoffset = (1 - p).toFixed(4); e.style.visibility = p <= 0.001 ? 'hidden' : 'visible'; }
function moSpanP(e, a, b) { a = moCl(a); b = moCl(b); const len = Math.max(0.0001, b - a); e.style.strokeDasharray = len.toFixed(4) + ' 3'; e.style.strokeDashoffset = (-a).toFixed(4); e.style.visibility = b - a <= 0.002 ? 'hidden' : 'visible'; }
function moWobV(x, y0, y1, amp, seed, wfn) {   // a vertical edge with a hand wobble; wfn(y) gives extra width
  const pts = []; for (let y = y0; y <= y1 + .1; y += 18) pts.push([x - (wfn ? wfn(y) : 0) + Math.sin(y * .071 + seed) * amp + Math.sin(y * .19 + seed * 2.3) * amp * .55, y]); return pts;
}
const moBox = (x, y, w, h) => ({ x, y, w, h, cx: x + w / 2, cy: y + h / 2, r: x + w, b: y + h });
/* The harbour palette, per theme: dark gets its own pigments and a lower strength (st.k). */
const moPal = dark => dark
  ? { ink: '#E9DFCF', lamp: '#F2B544', core: '#FFD27A', water: '#4F86A6', board: '#B08A62', ochre: '#E0A84E', paper: '#F3E9DA', brick: '#C8664C', mark: '#4A3E22' }
  : { ink: '#4A3B2C', lamp: '#FFD45E', core: '#FFC945', water: '#7EC3E6', board: '#9A6B43', ochre: '#D99A3A', paper: '#FFF7EC', brick: '#B84A32', mark: '#FFF1C6' };

/* The harbour's filters (the moments page's fw, fwS, fnib), each made for one mark with a region around it,
 * in window pixels, so a thin line keeps its edges and the noise is only worked out where it shows. */
const MO_FILTERS = {
  fw: '<feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="3" seed="3" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="20" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.1" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.007" numOctaves="4" seed="11" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.62" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
  fwS: '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="8" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".5" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="13" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.4" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
  fnib: '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="2" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".35"/>',
  fbody: '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="8" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".5"/>',
  fwet: '<feTurbulence type="fractalNoise" baseFrequency="0.02 0.03" numOctaves="3" seed="5" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="22" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="3" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.015 0.03" numOctaves="4" seed="21" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.1 1.85" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
  fsea: '<feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="3" seed="3" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="16" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.1" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.0025 0.022" numOctaves="4" seed="17" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.38" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
};

/* ---------------- The stage: three SVG layers over the window ---------------- */
let moSeq = 0;
function moStage(kind) {
  const win = $('#win'); const wr = win.getBoundingClientRect();
  const ox = wr.left + win.clientLeft, oy = wr.top + win.clientTop, W = win.clientWidth, H = win.clientHeight;
  const layer = cls => { const s = moEl('svg', { class: `mofx mo-${kind} ${cls}`, width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true', focusable: 'false' }); win.appendChild(s); return s; };
  const st = { kind, id: `mo${++moSeq}`, W, H, dark: wlDark() };
  st.u = layer('u'); st.o = layer('o'); st.n = layer('n');   // under (water, light), ink (blended), plain (rope, posts)
  st.defs = moEl('defs', {}, st.u);
  st.p = moPal(st.dark); st.k = st.dark ? .6 : 1;
  st.b = el => { const r = el.getBoundingClientRect(); return moBox(r.left - ox, r.top - oy, r.width, r.height); };
  let n = 0;
  st.filter = (name, bx, m = 40) => {
    const id = `${st.id}-${name}-${++n}`;
    const f = moEl('filter', { id, filterUnits: 'userSpaceOnUse', x: bx.x - m, y: bx.y - m, width: bx.w + 2 * m, height: bx.h + 2 * m, 'color-interpolation-filters': 'sRGB' }, st.defs);
    f.innerHTML = MO_FILTERS[name]; return `url(#${id})`;
  };
  st.clip = bx => { const id = `${st.id}-clip-${++n}`; moEl('rect', { x: bx.x, y: bx.y, width: bx.w, height: bx.h }, moEl('clipPath', { id }, st.defs)); return `url(#${id})`; };
  return st;
}
function moStageEnd(st) {
  if (!st) return;
  cancelAnimationFrame(st.raf); st.raf = 0; st.over = true;
  [st.u, st.o, st.n, st.note].forEach(e => e && e.remove());
}
/* Run fn(t) for dur ms on animation frames, then end(). */
function moRun(st, dur, fn, end) {
  cancelAnimationFrame(st.raf); const t0 = performance.now();
  const step = now => { if (st.over) return; const t = Math.min(dur, now - t0); fn(t); if (t < dur) st.raf = requestAnimationFrame(step); else end(); };
  fn(0); st.raf = requestAnimationFrame(step);
}
function moInk(parent, d, w, o, filter) { return moEl('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter, pathLength: 1, opacity: o == null ? .85 : o }, parent); }

/* ---------------- End of the line: B2 (past the last space) and C3 (before the first) ---------------- */
const moPull = raw => 72 * (1 - Math.exp(-raw / 70));                                       // finger travel → pull, with resistance
const moGive = pp => Math.min(8, pp * .2);                                                  // how far the page moves under a pull
const moGiveBack = (t, s0) => Math.max(-1.5, s0 * (1 - MO_EASE.needle(moSeg(t, 0, 360))));  // home in 0.36s, one small overshoot
const moSlackFor = sh => Math.pow(1 - moCl(sh / 8), 1.4);                                   // 1 = fully slack, 0 = taut at 8px
const moSlackBack = (t, s0) => s0 + (1 - s0) * MO_EASE.needle(moSeg(t, 40, 400));          // slack again, one small settle
/* The page itself gives: a transform on #view, so nothing else moves and nothing reflows. A render may replace
 * #view during the release (the end-of-line card), so it is found again on every frame. */
function moPageAt(st, sh) { st.sh = sh; const v = $('#view'); if (v) v.style.transform = Math.abs(sh) > .01 ? `translateX(${moF1(-st.dir * sh)}px)` : ''; }

/* The note: what the end-of-line card will say, where the card will open. */
function moNote(st) {
  const win = $('#win'); const wr = win.getBoundingClientRect();
  const pid = S.spaces[G_MV.sid || S.space].profile;
  const d = document.createElement('div'); d.className = 'monote'; d.setAttribute('role', 'status');
  d.innerHTML = `<b>${st.dir > 0 ? 'Last' : 'First'} space in ${esc(pfName(pid))}</b><span aria-hidden="true">·</span><button class="lnk" data-act="all-spaces">All spaces</button>`;
  win.appendChild(d);
  const col = $('#frame .col'); const lb = mvLabelEl();
  if (col) { const r = col.getBoundingClientRect(); d.style.left = `${Math.min(r.right - wr.left + 12, wr.width - d.offsetWidth - 8)}px`; d.style.top = `${r.top - wr.top + 8}px`; }
  else if (lb) { const r = lb.getBoundingClientRect(); d.style.left = `${Math.max(8, Math.min(r.left - wr.left, wr.width - d.offsetWidth - 8))}px`; d.style.top = `${r.bottom - wr.top + 10}px`; }
  return d;
}
const moNoteOp = (st, v) => { if (st.note) st.note.style.opacity = moCl(v).toFixed(3); };

const MO_B2 = {   // A narrow tide, and the page gives
  relDur: 500, rmDur: 600,
  setup(st) { const P = st.P, p = st.p; st.E = P.r;
    st.wash = moEl('path', { fill: p.water, 'fill-opacity': .5 * st.k, filter: st.filter('fwS', moBox(P.r - 30, P.y, 30, P.h), 12), 'clip-path': st.clip(P) }, st.u);
    st.mark = moInk(moEl('g', { color: p.ink }, st.o), `M${st.E - 5} ${moF1(P.cy - 16)}V${moF1(P.cy + 16)}`, 2.2, 0, st.filter('fnib', moBox(st.E - 8, P.cy - 20, 6, 40), 10)); moDrawP(st.mark, 1); },
  washD(st, w, sh) { const P = st.P; if (w < .3 && sh < .3) return 'M0 0'; return moCurve(moWobV(st.E - sh, P.y - 6, P.b + 6, .9, 5, () => w)) + `L${st.E} ${P.b + 6}L${st.E} ${P.y - 6}Z`; },   // clipped to the page's place anyway
  drag(st, pp) { const sh = moGive(pp); moPageAt(st, sh); moSet(st.wash, { d: this.washD(st, Math.min(12, pp * .25), sh) }); if (sh >= 8) st.atLimit = true; moNoteOp(st, st.atLimit ? 1 : 0); },
  release(st, t, p0, passed) { const sh = moGiveBack(t, moGive(p0)); moPageAt(st, sh);
    moSet(st.wash, { d: this.washD(st, Math.min(12, p0 * .25) * (1 - MO_EASE.out(moSeg(t, 0, 220))), Math.max(0, sh)) });
    if (st.atLimit) moNoteOp(st, 1); else if (passed) moNoteOp(st, moSeg(t, 0, 120)); },
  rm(st) { moOp(st.mark, .9); moNoteOp(st, 1); },
};

/* C3 mirrored: the bollard stands at the window's left edge (where the page meets the column in Vertical tabs
 * and Sidebar only), the cleat sits in the page's left margin, and the page gives to the right. */
function moBollard(st, x, y, s) {   // a mooring post seen from the side; (x, y) is its neck, where the rope ties
  const g = moEl('g', { transform: `translate(${moF1(x)} ${moF1(y)}) scale(${s})` }, st.n), d = 'M-3.2 7.5V1.2Q-3.2 -.4 -4.6 -1.4Q-5.4 -3.8 0 -3.8Q5.4 -3.8 4.6 -1.4Q3.2 -.4 3.2 1.2V7.5Z';
  moEl('path', { d, fill: st.p.board, 'fill-opacity': .9 }, g);
  moEl('path', { d: d + 'M-3.2 1.4H3.2', fill: 'none', stroke: st.p.ink, 'stroke-width': 1.1 / s * .8, 'stroke-linejoin': 'round', filter: st.filter('fnib', moBox(x - 7, y - 6, 14, 16), 8) }, g); return g;
}
function moCleat(st) {   // a horn cleat fixed to the page; it moves with the page
  const g = moEl('g', { color: st.p.ink }, st.n);
  moEl('path', { d: 'M-5.5 -1.2Q-6 -3.2 -3.6 -2.8H3.6Q6 -3.2 5.5 -1.2M-2 -2.8V1.8M2 -2.8V1.8M-3.6 1.8H3.6', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.15, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); return g;
}
function moSagD(x0, y0, x1, y1, sag) {   // a rope from (x0,y0) to (x1,y1), left to right, hanging `sag` px at its middle
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  return `M${moF1(x0)} ${moF1(y0)}Q${moF1(mx + nx * sag * 2)} ${moF1(my + ny * sag * 2)} ${moF1(x1)} ${moF1(y1)}`;
}
const MO_C3 = {   // One line to the window's edge
  relDur: 800, rmDur: 800,
  setup(st) { const P = st.P, p = st.p; st.cx = P.x + 30; st.y = P.cy; st.bx = P.x + 6;
    const g = moEl('g', { color: p.ink }, st.n), f = st.filter('fnib', moBox(P.x - 4, st.y - 34, 54, 46), 10);
    st.rope = { g, base: moEl('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', filter: f }, g),
      lay: moEl('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7 * 1.6, 'stroke-dasharray': (1.7 * .55).toFixed(2) + ' ' + (1.7 * 1.2).toFixed(2), opacity: .25 }, g) };
    st.cleat = moCleat(st); st.cleat.setAttribute('filter', st.filter('fnib', moBox(P.x, st.y - 8, 60, 16), 8));
    st.post = moBollard(st, st.bx, st.y, 1.05);
    this.at(st, 0, 0, 1); },
  at(st, sh, o, slack) { moPageAt(st, sh); const x0 = st.cx + sh;
    moSet(st.cleat, { transform: `translate(${moF1(x0)} ${moF1(st.y)})` }); moOp(st.cleat, o); moOp(st.post, o);
    const d = moSagD(st.bx + 3.4, st.y, x0 - 2, st.y - .5, 14 * slack);
    moSet(st.rope.base, { d }); moSet(st.rope.lay, { d }); moOp(st.rope.base, o * .9); moOp(st.rope.lay, o * .25); },
  drag(st, pp) { const sh = moGive(pp); this.at(st, sh, moSeg(pp, 0, 6), moSlackFor(sh)); if (sh >= 8) st.atLimit = true; moNoteOp(st, st.atLimit ? 1 : 0); },
  release(st, t, p0, passed) { this.at(st, moGiveBack(t, moGive(p0)), 1 - moSeg(t, 480, 700), moSlackBack(t, moSlackFor(moGive(p0))));
    if (st.atLimit) moNoteOp(st, 1); else if (passed) moNoteOp(st, moSeg(t, 280, 400)); },
  rm(st, t) { this.at(st, 0, t < 600 ? 1 : 0, 1); moNoteOp(st, 1); },
};

let MO_EDGE = null;   // the end-of-line moment playing now
function moEdgeEnd(st) {
  moStageEnd(st); const v = $('#view'); if (v) v.style.transform = '';
  if (MO_EDGE === st) MO_EDGE = null;
}
function moEdgeMake(dir) {
  const view = $('#view'); if (!view) return null;
  const st = moStage('edge'); st.dir = dir; st.fx = dir > 0 ? MO_B2 : MO_C3; st.P = st.b(view); st.sh = 0; st.pp = 0;
  st.fx.setup(st); st.note = moNote(st); moNoteOp(st, 0);
  return st;
}
function moEdgeLetGo(st, passed) {
  st.letGo = true;
  if (mvReduced()) { if (passed) moRun(st, st.fx.rmDur, t => st.fx.rm(st, t), () => moEdgeEnd(st)); else moEdgeEnd(st); return; }
  const p0 = st.pp; moRun(st, st.fx.relDur, t => st.fx.release(st, t, p0, passed), () => moEdgeEnd(st));
}
/* switching.js asks at each move past an end ('pull'), when the swipe finds a space again ('off'), and on
 * release ('release', with whether the end-of-line card opens). Returning true takes the pull: the lane stays still. */
hook('edge', (phase, dir, arg) => {
  if (phase === 'off') { if (MO_EDGE && !MO_EDGE.letGo) moEdgeLetGo(MO_EDGE, false); return ''; }
  if (phase === 'release') { if (MO_EDGE && !MO_EDGE.letGo) moEdgeLetGo(MO_EDGE, !!arg); return ''; }
  if (phase !== 'pull' || mvBank(G_MV.sid)) return '';   // Banking is not on a line: the lane resists as before
  if (MO_EDGE && (MO_EDGE.dir !== dir || MO_EDGE.letGo)) moEdgeEnd(MO_EDGE);
  if (!MO_EDGE) MO_EDGE = moEdgeMake(dir);
  if (!MO_EDGE) return '';
  MO_EDGE.pp = moPull(arg);
  if (!mvReduced()) MO_EDGE.fx.drag(MO_EDGE, MO_EDGE.pp);   // Reduce Motion: no rubber band; the still form plays on release
  return true;
});

/* ---------------- New Tab: A2, the lamp that fades with use ---------------- */
let MO_LAMP = null, moLampDue = null;
const MO_LAMP_DUR = n => n <= 3 ? 450 : n <= 20 ? 250 : 160;
hook('ntOpen', mode => {
  const pf = S.profiles[S.profile]; pf.ntUses = (pf.ntUses || 0) + 1;
  moLampDue = { n: pf.ntUses, mode }; return '';
});
function moLamp(due) {
  moStageEnd(MO_LAMP); MO_LAMP = null;
  const box = due.mode === 'n2' ? $('#palBox') : $('#view .ntcomp'); if (!box) return;
  const st = moStage('lamp'); MO_LAMP = st; st.uses = due.n;
  const bx = st.b(box), rad = parseFloat(getComputedStyle(box).borderTopLeftRadius) || 12, p = st.p; st.bx = bx;
  /* The beam and the pool lie under the box: a mask keeps them off it, as the box sits over them on the moments page. */
  const mid = `${st.id}-mask`; const m = moEl('mask', { id: mid, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: st.W, height: st.H }, st.defs);
  moEl('rect', { x: 0, y: 0, width: st.W, height: st.H, fill: '#fff' }, m); moEl('path', { d: moRrect(bx.x, bx.y, bx.w, bx.h, rad), fill: '#000' }, m);
  const under = moEl('g', { mask: `url(#${mid})` }, st.u);
  const dot = $('#spacebtn .dot') || $('#spacebtn');
  if (dot) {   // the lamp is your space's dot (or the space button when the space has no dot)
    const o = st.b(dot); st.from = dot.classList.contains('dot') ? { x: o.cx, y: o.cy } : { x: o.x + 10, y: o.cy };
    const tx = bx.x + 26, ty = bx.cy; st.ang = Math.atan2(ty - st.from.y, tx - st.from.x) * 180 / Math.PI; st.len = Math.hypot(tx - st.from.x, ty - st.from.y);
    const g = moEl('g', { filter: st.filter('fwS', moBox(Math.min(st.from.x, tx), Math.min(st.from.y, ty), Math.abs(tx - st.from.x), Math.abs(ty - st.from.y)), 60) }, under);
    st.beam = { g, outer: moEl('path', { fill: p.lamp, 'fill-opacity': st.dark ? .3 : .34 }, g), core: moEl('path', { fill: p.core, 'fill-opacity': st.dark ? .32 : .2 }, g) }; moOp(g, 0);
  }
  st.pool = moEl('ellipse', { cx: bx.cx, cy: bx.b - 5, rx: bx.w * .44, ry: 9, fill: p.lamp, 'fill-opacity': st.dark ? .34 : .55, filter: st.filter('fw', moBox(bx.x, bx.b - 14, bx.w, 18), 40), opacity: 0 }, under);
  const fld = box.querySelector('#fld') || box; const fb = st.b(fld);
  st.rule = moInk(moEl('g', { color: p.ink }, st.o), `M${moF1(fb.x + 38)} ${moF1(fb.b - 9)}H${moF1(fb.r - 14)}`, 1.1, .55, st.filter('fnib', moBox(fb.x, fb.b - 12, fb.w, 6), 10)); moDrawP(st.rule, 0);
  /* the glint: lamplight catching the box's top rim (the rim path starts at the top-left and runs right) */
  st.glint = moEl('path', { d: moRrect(bx.x - 1, bx.y - 1, bx.w + 2, bx.h + 2, rad + 1), fill: 'none', stroke: st.dark ? p.lamp : p.ochre, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-opacity': st.dark ? .85 : .8, filter: st.filter('fnib', moBox(bx.x, bx.y - 4, bx.w, 8), 10), pathLength: 1 }, st.o);
  moSpanP(st.glint, 0, 0);
  const end = () => { moStageEnd(st); if (MO_LAMP === st) MO_LAMP = null; };
  if (mvReduced()) { moRun(st, 300, t => moOp(st.pool, 1 - moSeg(t, 0, 200)), end); return; }   // a still pool under the box, gone in 0.2s, at every count
  moRun(st, MO_LAMP_DUR(st.uses), t => moLampFrame(st, t), end);
}
function moLampFull(st, t, T, k) {   // nt-a's beam and pool on a T ms clock, at strength k (A2 never animates the glass)
  const u = t * 450 / T;
  if (st.beam) {
    const ang = st.ang - 8 * (1 - MO_EASE.out(moSeg(u, 0, 200))), fade = moSeg(u, 220, 450), sp = 1 - .4 * fade, o = st.from;
    moSet(st.beam.outer, { d: moBeamPath(o.x, o.y, ang, st.len, 3.2 * sp) }); moSet(st.beam.core, { d: moBeamPath(o.x, o.y, ang, st.len * .9, 1.3 * sp) });
    moOp(st.beam.g, k * moSeg(u, 0, 40) * (1 - MO_EASE.io(fade)));
  }
  moOp(st.pool, k * moSeg(u, 80, 200) * (1 - moSeg(u, 200, 450)));
}
function moLampFrame(st, t) {
  if (st.uses <= 3) { moLampFull(st, t, 450, 1); moDrawP(st.rule, moSeg(t, 160, 260)); moOp(st.rule, .55 * (1 - moSeg(t, 330, 450))); }   // the rule fades at the end: nothing stays at rest
  else if (st.uses <= 20) moLampFull(st, t, 250, .6);
  else { const m = moSeg(t, 0, 160), a = .004 + .1 * MO_EASE.out(m), len = .075 * Math.sin(Math.PI * m); moSpanP(st.glint, a, a + len); }
}

/* A guide step starts clean: an end-of-line moment from the last step stops at once. */
document.addEventListener('click', e => { if (MO_EDGE && e.target.closest('[data-step]')) moEdgeEnd(MO_EDGE); }, true);
hook('after', () => {
  if (moLampDue) { const due = moLampDue; moLampDue = null; moLamp(due); }
  if (MO_EDGE && MO_EDGE.note && $('#frame .mvedge')) { MO_EDGE.note.remove(); MO_EDGE.note = null; }   // the card says it now
});

/* ---------------- Guide: each end shows its moment once ---------------- */
/* A slow pull past the end, held, then let go: the moments page's scripted drag (110px over 0.7s, held 0.12s). */
function moEdgeDemo(dir) {
  const at = activeStep;   // a later guide step cancels it
  setTimeout(() => {
    if (activeStep !== at || !mvStart('demo')) return;
    const t0 = performance.now();
    const tick = now => { if (!G_MV.on) return; const t = now - t0; mvMove(-dir * 110 * MO_EASE.out(moSeg(t, 0, 700))); if (t < 700) requestAnimationFrame(tick); else setTimeout(mvEnd, 120); };
    requestAnimationFrame(tick);
  }, 450);
}
STEPS.push(
  { id: 'mo-end-last', g: G_SW, t: 'Past the last space: open water', s: 'Swipe on past Sources, the last space in Personal. A narrow tide runs in at the page’s right edge, the page gives a little and springs back, and a note says so, with All spaces.', go: () => { prep('s-optics'); S.seen.readOffer = true; mvLineDefaults(); MOVE.edge = 'stop'; moEdgeDemo(1); } },
  { id: 'mo-end-first', g: G_SW, t: 'Before the first space: tied to the quay', s: 'Swipe back past General, the first space. A rope ties the page to a post at the window’s edge: it pulls straight as the page gives, then goes slack again.', go: () => { prep('g-fresnel'); S.seen.readOffer = true; mvLineDefaults(); MOVE.edge = 'free'; moEdgeDemo(-1); } },
);

/* ================================================================== *
 * The six picked moments (founder, 2026-11-07), ported from          *
 * .work/feel/moments/index.html. The result is always there at once; *
 * the effect is short, never blocks a key or a click, and the same   *
 * effect never plays twice within 10 seconds (the second time shows  *
 * its still form). Nothing plays in Banking or over Reading view.    *
 *   keep-a     Keep this page: a paper boat from the page's title to *
 *              the space's dot, “Kept in {Project}” at the label.    *
 *   cite-ab    A citation opened: the lamp points from the number to *
 *              its source (a paragraph of the page for a summary, or *
 *              the source row under an answer); the nib underline    *
 *              stays until Esc, the same number again, or another.   *
 *   profile-a  Crossing into another Profile, first time this        *
 *              session: a narrow tide along the chrome's edge, then  *
 *              the bleed. Later: profile-b, the bleed only. The      *
 *              Profile's colour then stays faintly in the chrome. It  *
 *              takes the place of the crossing card's colour wash.   *
 *   run-a      A Run finished: the Runs lantern fills and “Ready”    *
 *              shows until its result is opened. It never pulses.    *
 *   undo-b     Undo close tab: the tab is back at once, inked round. *
 *   last-b     Last tab closed: Low tide, with a clear New Tab.      *
 * The prototype had no tab closing, so this adds the smallest real   *
 * version: ⌘W closes the tab (toast with Undo), ⌘⇧T reopens it. A    *
 * space whose last tab closed holds one hidden “Nothing open” tab.   *
 * ================================================================== */
const moMix = (a, b, t) => { const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const x = h(a), y = h(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const moQ = (a, c, b, s) => [(1 - s) * (1 - s) * a[0] + 2 * (1 - s) * s * c[0] + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * (1 - s) * s * c[1] + s * s * b[1]];
const MO_PLAYED = {};   // effect → when it last played
function moFresh(kind) { const now = Date.now(); if (now - (MO_PLAYED[kind] || -1e9) < 10000) return false; MO_PLAYED[kind] = now; return true; }
/* The still form: Reduce Motion, Banking, or the same effect within 10 seconds. */
const moStill = kind => mvReduced() || mvBank(S.space) || !moFresh(kind);
const moDue = {};   // what the next render's after-hook plays
/* A small note under a chrome control (the moments page's chromeNote); it never takes a click. `at` is a box in window pixels. */
function moTag(html, at) {
  const win = $('#win'); const d = document.createElement('div'); d.className = 'monote motag'; d.setAttribute('role', 'status'); d.innerHTML = html; win.appendChild(d);
  d.style.left = `${moCl(at.cx - d.offsetWidth / 2, 8, win.clientWidth - d.offsetWidth - 8)}px`; d.style.top = `${at.b + 6}px`; return d;
}
/* A loop on animation frames for marks that live inside the page (not on a stage): stops when they leave the page. */
function moLoop(dur, alive, fn) { const t0 = performance.now(); const step = now => { if (!alive()) return; const t = Math.min(dur, now - t0); fn(t); if (t < dur) requestAnimationFrame(step); }; fn(0); requestAnimationFrame(step); }

/* ---------------- Keep this page: keep-a, a paper boat to Knowledge ---------------- */
function moBoat(st, parent, scale) {   // harbour-art.js paperBoat, as on the moments page; (0,0) is its waterline
  const p = st.p, B = moEl('g', {}, parent), g = moEl('g', {}, B), base = moMix(p.paper, '#FFF7EC', .12), rg = moBox(-30, -36, 60, 60);
  moEl('path', { d: 'M-16 8L16 8L11 17L-11 17Z', fill: p.water, 'fill-opacity': .3 }, g);
  const gb = moEl('g', { filter: st.filter('fbody', rg, 6) }, g);
  moEl('path', { d: 'M-23 -5L23 -5L15 7L-15 7Z', fill: base }, gb);
  moEl('path', { d: 'M-12 -5L1 -28L12 -5Z', fill: moMix(base, '#FFF7EC', .3) }, gb);
  moEl('path', { d: 'M1 -28L12 -5L1 -5Z', fill: moMix(base, '#2F4FA8', .2) }, gb);
  moEl('path', { d: 'M3 -5L23 -5L15 7L6 7Z', fill: moMix(base, '#2F4FA8', .16) }, gb);
  moEl('path', { d: 'M-23 -5L23 -5L15 7L-15 7Z M-12 -5L1 -28L12 -5M1 -28V-5', fill: 'none', stroke: '#33291F', 'stroke-width': 1.7, 'stroke-opacity': .9, 'stroke-linejoin': 'round', filter: st.filter('fnib', rg, 6) }, g);
  B.place = (x, y, rot, s, o, flip) => { moSet(B, { transform: `translate(${moF1(x)} ${moF1(y)}) rotate(${(+rot).toFixed(2)}) scale(${(flip ? -s : s).toFixed(3)} ${s.toFixed(3)})` }); moOp(B, o); };
  B.place(-99, -99, 0, scale, 0); return B;
}
let MO_KEEP = null;
const moKeepAct = ACT['keep-page'];
ACT['keep-page'] = el => {
  const n = S.kept.length; const from = el && el.dataset && el.dataset.t; moKeepAct(el);
  if (S.kept.length > n && S.kept[0].kind === 'Page' && curProject()) moDue.keep = { name: curProject().name, tab: S.kept[0].tabId, card: !!from && from !== S.tab };
};
/* Where the page starts from: its title on the page, or its tab when it was kept from a tab's card. */
function moKeepFrom(d) {
  const tabEl = id => $(`#frame :is(.tab,.vtab,.otab)[data-tab="${id}"]`);
  const v = $('#view'); const h = !d.card && v && v.querySelector('h1');
  if (h) { const r = h.getBoundingClientRect(), vr = v.getBoundingClientRect(); if (r.bottom > vr.top + 10 && r.top < vr.bottom - 10) return h; }
  return tabEl(d.tab) || null;
}
function moKeep(d) {
  moStageEnd(MO_KEEP); MO_KEEP = null;
  const btn = $('#spacebtn'); if (!btn) return; const dock = btn.querySelector('.dot') || btn;
  const label = btn.closest('.space,.plate,.ident') || btn;
  const st = moStage('keep'); MO_KEEP = st; const p = st.p, K = st.b(dock);
  st.note = moTag(`<b>Kept in ${esc(d.name)}</b>`, st.b(label));   // in the chrome, never on the site's text
  const end = () => { label.classList.remove('mo-keptfill'); moStageEnd(st); if (MO_KEEP === st) MO_KEEP = null; };
  const src = moKeepFrom(d);
  if (!src || S.reader[S.tab] || moStill('keep')) {   // still: the note at the label, which holds a soft fill for 1s
    label.classList.add('mo-keptfill');
    moRun(st, 2100, t => { if (t >= 1000) label.classList.remove('mo-keptfill'); st.note.style.opacity = (1 - moSeg(t, 1900, 2100)).toFixed(3); }, end); return;
  }
  const A = st.b(src); st.a = [A.x + 10, A.y + 6]; st.z = [K.cx, K.cy + 2]; st.c = [(st.a[0] + st.z[0]) / 2, Math.min(st.a[1], st.z[1]) - 40]; st.flip = st.z[0] < st.a[0];
  const bb = moBox(Math.min(st.a[0], st.z[0]), st.c[1], Math.abs(st.z[0] - st.a[0]), Math.max(st.a[1], st.z[1]) - st.c[1]);
  st.wake = moInk(moEl('g', { color: p.ink }, st.o), `M${moF1(st.a[0])} ${moF1(st.a[1])}Q${moF1(st.c[0])} ${moF1(st.c[1])} ${moF1(st.z[0])} ${moF1(st.z[1])}`, 1, .45, st.filter('fnib', bb, 12)); moSpanP(st.wake, 0, 0);
  st.ring = moEl('ellipse', { cx: st.z[0], cy: st.z[1] + 3, rx: 3, ry: 1, fill: 'none', stroke: p.ink, 'stroke-width': 1, opacity: 0 }, st.n);
  st.boat = moBoat(st, st.n, .5);
  moRun(st, 2100, t => {   // the boat sails in 0.45s and docks with one ripple; the note shows from the dock
    const s = MO_EASE.io(moSeg(t, 0, 450)), pt = moQ(st.a, st.c, st.z, s);
    st.boat.place(pt[0], pt[1], Math.sin(t / 60) * 5 * (1 - s), .5 - .16 * s, moSeg(t, 0, 60) * (1 - moSeg(t, 450, 540)), st.flip);
    moSpanP(st.wake, MO_EASE.io(moSeg(t, 170, 650)), s);
    const m = moSeg(t, 450, 650); moSet(st.ring, { rx: moF1(3 + 12 * MO_EASE.out(m)), ry: moF1(1 + 4 * MO_EASE.out(m)) }); moOp(st.ring, .8 * (1 - m) * (m > 0));
    st.note.style.opacity = (moSeg(t, 450, 540) * (1 - moSeg(t, 1900, 2100))).toFixed(3);
  }, end);
}

/* ---------------- A citation opened: cite-ab, the lamp points, the nib marks ---------------- */
let MO_CITE = null;   // { tab, idx, n, fresh }: the citation whose mark stays
const moCites = () => [...document.querySelectorAll('#frame .cite')].filter(c => !c.closest('.src'));
/* Its source: in a page summary each number is a paragraph of the page; under an answer, the row with that number. */
function moCiteTarget(c, n) {
  if (c.closest('#pageside')) { const v = $('#view'); const ps = v ? [...v.querySelectorAll('p')].filter(p => p.textContent.trim().length > 40 && !p.closest('.nav,.ad')) : []; return ps[+n - 1] || null; }
  let a = c.parentElement; while (a && a !== document.body && !a.querySelector('.srcs')) a = a.parentElement;
  if (!a || a === document.body) return null;
  return [...a.querySelectorAll('.srcs .src')].find(r => { const k = r.querySelector('.cite'); return k && k.textContent.trim() === n; }) || null;
}
function moCiteClear() { document.querySelectorAll('#frame .mocite').forEach(x => x.remove()); document.querySelectorAll('#frame .mo-cited').forEach(x => x.classList.remove('mo-cited')); }
/* Is the first solid background under el light? */
function moLightUnder(el) {
  for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g);
    if (m && (m.length < 4 || +m[3] > .5)) return (.2126 * m[0] + .7152 * m[1] + .0722 * m[2]) / 255 > .5; }
  return !wlDark();
}
/* The mark lives inside its source, so it scrolls with it: a soft highlight per line and a broken nib line under each. */
function moMarkLines(host) {
  host.classList.add('mo-cited');
  const hr = host.getBoundingClientRect(), ox = hr.left + host.clientLeft - host.scrollLeft, oy = hr.top + host.clientTop - host.scrollTop, lines = [];
  const rg = document.createRange(); const tw = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, { acceptNode: x => x.parentElement.closest('.cite,.mocite') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let x; (x = tw.nextNode());) { rg.selectNodeContents(x); for (const c of rg.getClientRects()) { if (c.width < 1) continue; const y = c.top - oy, l = lines[lines.length - 1];
    if (l && Math.abs(l.y - y) < 3) { const r = Math.max(l.x + l.w, c.left - ox + c.width); l.x = Math.min(l.x, c.left - ox); l.w = r - l.x; } else lines.push({ x: c.left - ox, y, w: c.width, h: c.height }); } }
  if (!lines.length) return null;
  const dark = !moLightUnder(host), p = moPal(dark), id = `mocite-${++moSeq}`;   // a web page stays light in dark mode: the mark follows what it sits on
  const svg = moEl('svg', { class: `mocite${dark ? ' ondark' : ''}`, width: host.scrollWidth, height: host.scrollHeight, 'aria-hidden': 'true', focusable: 'false' }); host.appendChild(svg);
  const f = moEl('filter', { id, filterUnits: 'userSpaceOnUse', x: -20, y: -20, width: host.scrollWidth + 40, height: host.scrollHeight + 40 }, moEl('defs', {}, svg)); f.innerHTML = MO_FILTERS.fnib;
  const hl = moEl('path', { d: lines.map(l => moRrect(l.x - 2, l.y + 1, l.w + 4, l.h - 1, 2)).join(''), fill: p.mark, opacity: 1 }, svg);
  const k = moEl('g', { color: p.ink }, svg);
  const strokes = lines.map((l, i) => { const y = l.y + l.h - .5, x0 = l.x, x1 = l.x + l.w, g1 = x0 + (x1 - x0) * (.55 + .1 * (i % 2));
    return moInk(k, `M${moF1(x0)} ${moF1(y)}H${moF1(g1 - 3)}M${moF1(g1 + 4)} ${moF1(y + .4)}H${moF1(x1)}`, 1.1, .8, `url(#${id})`); });
  strokes.forEach(e => moDrawP(e, 1));
  return { svg, hl, strokes, l0: { x: lines[0].x + ox, y: lines[0].y + oy, h: lines[0].h } };
}
function moCiteDraw() {
  const m = MO_CITE; const fresh = m.fresh; m.fresh = false; moCiteClear();
  const c = m.tab === S.tab ? moCites()[m.idx] : null;
  if (!c || c.textContent.trim() !== m.n) { MO_CITE = null; return; }   // its answer or panel has gone: the mark goes with it
  const tgt = moCiteTarget(c, m.n); if (!tgt) { MO_CITE = null; return; }
  if (fresh) tgt.scrollIntoView({ block: 'nearest' });
  const mk = moMarkLines(tgt); if (!mk || !fresh || S.reader[S.tab] || moStill('cite')) return;
  const st = moStage('cite'), C = st.b(c), win = $('#win'), wr = win.getBoundingClientRect();
  const tx = mk.l0.x - wr.left - win.clientLeft + 30, ty = mk.l0.y - wr.top - win.clientTop + mk.l0.h / 2;
  const tgtAng = Math.atan2(ty - C.cy, tx - C.cx) * 180 / Math.PI, len = Math.hypot(tx - C.cx, ty - C.cy);
  const g = moEl('g', { filter: st.filter('fwS', moBox(Math.min(C.cx, tx), Math.min(C.cy, ty), Math.abs(tx - C.cx), Math.abs(ty - C.cy)), 40) }, st.u);
  const outer = moEl('path', { fill: st.p.lamp, 'fill-opacity': st.dark ? .3 : .34 }, g), core = moEl('path', { fill: st.p.core, 'fill-opacity': st.dark ? .32 : .2 }, g);
  const n = mk.strokes.length;
  moRun(st, 400, t => {
    const ang = tgtAng + 8 * (1 - MO_EASE.out(moSeg(t, 0, 120)));
    moSet(outer, { d: moBeamPath(C.cx, C.cy, ang, len, 3.5) }); moSet(core, { d: moBeamPath(C.cx, C.cy, ang, len * .9, 1.4) });
    moOp(g, moSeg(t, 0, 30) * (1 - MO_EASE.io(moSeg(t, 120, 250))));
    if (mk.svg.isConnected) mk.strokes.forEach((e, i) => moDrawP(e, moSeg(t, 40 + 220 * i / n, 40 + 220 * (i + 1) / n)));
  }, () => { moStageEnd(st); if (mk.svg.isConnected) mk.strokes.forEach(e => moDrawP(e, 1)); });
}
/* Picked in the capture phase, before the window's click handler may render; drawn by the after-hook, or here. */
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('#frame .cite'); if (!c || c.closest('.src')) return;
  const idx = moCites().indexOf(c); if (idx < 0) return;
  if (MO_CITE && MO_CITE.tab === S.tab && MO_CITE.idx === idx) { MO_CITE = null; moCiteClear(); return; }   // the same number again puts the mark away
  MO_CITE = { tab: S.tab, idx, n: c.textContent.trim(), fresh: true };
}, true);
window.addEventListener('click', () => { if (MO_CITE && MO_CITE.fresh) moCiteDraw(); });

/* ---------------- Crossing into another Profile: profile-a once a session, then profile-b ---------------- */
/* Each Profile's pigment: Work its blue water; Personal a brick wash, never pink. */
const MO_PF_INK = { work: ['#2F7FA8', '#5FA8CF'], personal: ['#B84A32', '#C8664C'] };
const moPfInk = (pid, dark) => (MO_PF_INK[pid] || [moMix(mvPf(pid).tint, '#8A7560', .35), moMix(mvPf(pid).tint, '#CDBFA8', .35)])[dark ? 1 : 0];
const MO_PF_REST = {};   // Profiles crossed into this session: their colour stays faintly in the chrome
let moPfAt = null, moPfDue = null, moPfTided = false, MO_PF = null;
hook('space', id => {
  const to = S.spaces[id]; if (!to || !moPfAt || to.profile === moPfAt) return;
  if (MOVE.win !== 'all' || mvBank(id)) return;   // another window comes forward instead; Banking plays nothing
  const from = (S.recent || [])[0], order = Object.keys(S.spaces);
  moPfDue = { pid: to.profile, dir: order.indexOf(id) >= order.indexOf(from) ? 1 : -1 };
});
const moChrome = () => [...document.querySelectorAll('#frame > .strip, #frame > .bar, #frame .col')].filter(e => e.offsetWidth && e.offsetHeight);
function moPfMake(d) {   // d: the crossing to play, or null for the faint colour at rest
  const els = moChrome(); if (!els.length) return null;
  const st = moStage('pf'), p = st.p, ink = moPfInk(S.profile, st.dark);
  const bx = els.map(e => Object.assign(st.b(e), { rad: parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, el: e }));
  const U = moBox(Math.min(...bx.map(b => b.x)), Math.min(...bx.map(b => b.y)), 0, 0); U.r = Math.max(...bx.map(b => b.r)); U.b = Math.max(...bx.map(b => b.b)); U.w = U.r - U.x; U.h = U.b - U.y; U.cx = U.x + U.w / 2; U.cy = U.y + U.h / 2;
  const cid = `${st.id}-chrome`; const cp = moEl('clipPath', { id: cid }, st.defs); bx.forEach(b => moEl('path', { d: moRrect(b.x, b.y, b.w, b.h, b.rad) }, cp));
  st.rest = moEl('rect', { x: U.x, y: U.y, width: U.w, height: U.h, fill: ink, 'fill-opacity': .09 * st.k, 'clip-path': `url(#${cid})` }, st.u);
  if (!d) return st;
  st.anim = true; moOp(st.rest, 0);
  const sb = S.layout === 'sidebar', bar = bx.find(b => b.el.classList.contains('bar')) || bx[0], col = bx.find(b => b.el.classList.contains('col'));
  st.ox = sb && col ? col.r : d.dir > 0 ? U.r : U.x; st.oy = sb && col ? col.cy : bar.b; st.R = Math.max(U.w, U.h) * 1.5;
  st.blot = moEl('circle', { cx: st.ox, cy: st.oy, r: 0, fill: ink, 'fill-opacity': .24 * st.k, filter: st.filter(st.dark ? 'fw' : 'fwet', U, 40), 'clip-path': `url(#${cid})` }, st.u);
  if (d.tide) { st.bandG = { sb: sb && col, col, bar, dir: d.dir };
    st.band = moEl('path', { fill: moMix(p.water, ink, .45), 'fill-opacity': .5 * st.k, filter: st.filter('fwS', sb && col ? moBox(col.r - 8, col.y, 16, col.h) : moBox(bar.x, bar.b - 8, bar.w, 16), 20) }, st.u); }
  return st;
}
function moPfFrame(st, t) {
  if (st.band) {   // the tide runs along the boundary in 0.22s, then goes
    const G = st.bandG, s = MO_EASE.out(moSeg(t, 0, 220));
    if (G.sb) { const x = G.col.r - 6, y1 = G.col.y + G.col.h * s; moSet(st.band, { d: s > 0 ? moCurve(moWobV(x + 12, G.col.y, Math.max(G.col.y + 1, y1), 1, 4)) + `L${x} ${moF1(y1)}L${x} ${G.col.y}Z` : 'M0 0' }); }
    else { const y = G.bar.b - 6, a = G.dir > 0 ? G.bar.r : G.bar.x, z = a - G.dir * G.bar.w * s; moSet(st.band, { d: s > 0 ? `M${moF1(a)} ${y}H${moF1(z)}V${y + 12}H${moF1(a)}Z` : 'M0 0' }); }
    moOp(st.band, 1 - moSeg(t, 220, 380)); t -= 150;
  }
  moSet(st.blot, { r: moF1(st.R * MO_EASE.out(moSeg(t, 0, 400))) });   // the colour soaks in from the edge you went towards
  const settle = moSeg(t, 350, 520); moOp(st.blot, (t > 0) * (1 - settle)); moOp(st.rest, settle);
}
function moPfAfter() {
  const d = moPfDue; moPfDue = null;
  if (d) {
    MO_PF_REST[d.pid] = true;
    const mc = [...document.querySelectorAll('#win > .mvcross')].pop(); if (mc) mc.classList.add('mo-plain');   // the card keeps its name and sign-in; the bleed is the colour
    const tide = !moPfTided; moPfTided = true;
    moStageEnd(MO_PF); MO_PF = null;
    if (mvReduced()) { MO_PF = moPfMake(null); return; }   // still: the faint colour is there at once
    const st = moPfMake({ dir: d.dir, tide }); if (!st) return; MO_PF = st;
    moRun(st, tide ? 700 : 520, t => moPfFrame(st, t), () => { st.anim = false; moOp(st.rest, 1); });
    return;
  }
  if (MO_PF && MO_PF.anim) return;
  moStageEnd(MO_PF); MO_PF = null;
  if (MO_PF_REST[S.profile] && !mvBank(S.space)) MO_PF = moPfMake(null);
}
window.addEventListener('resize', () => { if (!MO_PF || !MO_PF.anim) { moStageEnd(MO_PF); MO_PF = MO_PF_REST[S.profile] && !mvBank(S.space) ? moPfMake(null) : null; } });

/* ---------------- A Run finished: run-a, the lantern lights, “Ready” ---------------- */
const MO_LANTERN = '<svg class="molantern" width="15" height="15" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="molamp" d="M4.2 4.4h3.6l-.3 4.6H4.5z"/><path d="M4.5 2.2h3M6 1.2v1M3.6 3.6h4.8M4.2 3.6l.3 5.4h3l.3-5.4M3.6 10.4h4.8"/></svg>';
const MO_LIT = new WeakSet();   // results whose lantern has lit once (it lights once, then holds still)
/* Run results not yet opened: a Run's result lands as an unread chat (places.js landRunChat). */
const moReady = () => (S.pl ? S.pl.runChats : []).filter(c => c.live && c.unread && !c.moSeen && c.profile === S.profile);
/* Where Runs shows: its row above the tabs (Vertical tabs, Sidebar) or its pin by the address. */
const moRunsShown = () => (S.pl && S.pl.pins.includes('runs')) || ((S.layout === 'vtabs' || S.layout === 'sidebar') && placeCount('runs') > 0);
hook('toolbar', () => {   // no Runs icon in this layout: the lantern stands by the address on its own
  if (!moReady().length || moRunsShown()) return '';
  return `<button class="ib moready-b" data-act="mo-run-open" title="A Run is ready · open its result" aria-label="A Run is ready: open its result">${MO_LANTERN}<span class="moready">Ready</span></button>`;
});
ACT['mo-run-open'] = () => { const c = moReady()[0]; if (c) openChat(c.id); };
function moRunAfter() {
  if (cur() && pageOf(cur()) === 'runs') moReady().forEach(c => { c.moSeen = true; });   // opening Runs counts as looking
  const ready = moReady(); if (!ready.length) return;
  document.querySelectorAll('#frame :is(.earned,.pins) [data-place="runs"]').forEach(b => {
    b.classList.add('molit'); const ic = b.querySelector('svg'); if (ic && !ic.classList.contains('molantern')) ic.outerHTML = MO_LANTERN;
    if (!b.querySelector('.moready')) { const em = b.querySelector('em'); if (em) em.insertAdjacentHTML('beforebegin', '<span class="moready">Ready</span>'); else b.insertAdjacentHTML('beforeend', '<span class="moready">Ready</span>'); }
  });
  const fresh = ready.filter(c => !MO_LIT.has(c)); if (!fresh.length) return;
  fresh.forEach(c => MO_LIT.add(c));
  const bank = fresh.every(c => { const r = RN().runs[c.run]; return r && defOf(r).bank; });
  if (bank || mvReduced()) return;   // lit at once
  document.querySelectorAll('#frame :is(.molit,.moready-b)').forEach(b => b.classList.add('mo-lighting'));   // the glass fills in 0.2s, once
}

/* ---------------- Closing tabs: undo-b and last-b ---------------- */
const MO_CLOSED = [];   // tabs closed with ⌘W, newest last: { id, sid, i }
let moEmptyN = 0, moFadeHTML = null;
const moIsEmpty = t => !!t && pageOf(t) === 'mo-empty';
function moEmptyTab() { const id = `mo-empty-${++moEmptyN}`; TABS.push({ id, page: 'mo-empty', title: 'Nothing open', host: null, path: null, fav: '', favBg: 'transparent' }); return id; }
function moCloseTab() {
  const sp = curSpace(), t = cur(); const i = sp.tabs.indexOf(S.tab); if (i < 0 || moIsEmpty(t)) return false;
  closeFloating(); S.card = null; S.split = null; S.glance = null; if (S.side && S.side.tab === t.id) S.side = null;
  const v = $('#view'); moFadeHTML = v && sp.tabs.length === 1 ? v.innerHTML : null;
  sp.tabs.splice(i, 1); MO_CLOSED.push({ id: t.id, sid: S.space, i });
  if (sp.tabs.length) enterTab(sp.tabs[Math.min(i, sp.tabs.length - 1)]);
  else { const e = moEmptyTab(); sp.tabs.push(e); enterTab(e); moDue.last = true; }
  toast(`Closed “${shortTitle(t)}”.`, { act: 'mo-tab-undo', label: 'Undo' });
  return true;
}
function moReopen() {
  const x = MO_CLOSED.pop(); if (!x) return false; const sp = S.spaces[x.sid]; if (!sp || !tabOf(x.id)) return false;
  closeFloating(); S.toast = null;
  sp.tabs = sp.tabs.filter(id => !moIsEmpty(tabOf(id)));
  if (!sp.tabs.includes(x.id)) sp.tabs.splice(Math.min(x.i, sp.tabs.length), 0, x.id);
  if (x.sid !== S.space) switchSpace(x.sid, x.id); else enterTab(x.id);
  moDue.undo = x.id; return true;
}
ACT['mo-tab-undo'] = () => { moReopen(); };
function moEmptyNew() {   // New Tab from an empty space always opens a tab (never the box over nothing)
  const dr = N.start === 'n4'; closeFloating();
  const id = addNewTab(S.space, dr ? { page: 'draft', title: 'New chat', draft: true } : { title: 'New Tab' });
  enterTab(id); syncTab(); mark('newtab'); drawHooks('ntOpen', dr ? 'n4' : 'n1');
}
const moNewTabAct = ACT['new-tab'];
ACT['new-tab'] = el => moIsEmpty(cur()) ? moEmptyNew() : moNewTabAct(el);
/* The hidden “Nothing open” tab goes as soon as the space has a real tab again. */
hook('before', () => {
  const sp = curSpace(); if (!sp) return;
  const empty = sp.tabs.filter(id => moIsEmpty(tabOf(id))); if (!empty.length || sp.tabs.length === empty.length) return;
  sp.tabs = sp.tabs.filter(id => !empty.includes(id)); if (empty.includes(S.tab)) enterTab(sp.tabs[sp.tabs.length - 1]);
});
hook('view', t => moIsEmpty(t) ? `<div class="moempty"><svg class="mosea" aria-hidden="true" focusable="false"></svg><div class="moempty-w"><b>Nothing open in ${esc(spaceName(S.space))}</b><button class="btn monew" data-act="new-tab">New Tab</button></div></div>` : '');
/* Low tide: a horizon over a thin, pale band of sea, the words and New Tab under it. Drawn to the view's size. */
function moEmptyDraw(play) {
  const box = $('#view .moempty'); if (!box) return; const svg = box.querySelector('.mosea'), words = box.querySelector('.moempty-w');
  const W = box.clientWidth, H = box.clientHeight, y = Math.round(H * .46), p = moPal(wlDark()), m = 30;
  moSet(svg, { width: W, height: H, viewBox: `0 0 ${W} ${H}` }); svg.innerHTML = ''; words.style.top = `${y + 34}px`;
  const defs = moEl('defs', {}, svg); const fl = (id, name, x, yy, w, h) => { const f = moEl('filter', { id, filterUnits: 'userSpaceOnUse', x, y: yy, width: w, height: h, 'color-interpolation-filters': 'sRGB' }, defs); f.innerHTML = MO_FILTERS[name]; return `url(#${id})`; };
  const sea = moEl('path', { d: `M${m} ${y}H${W - m}V${y + 16}Q${W / 2} ${y + 21} ${m} ${y + 16}Z`, fill: p.water, 'fill-opacity': wlDark() ? .1 : .2, filter: fl('mosea-f', 'fsea', 0, y - 40, W, 100) }, svg);
  const pts = []; for (let x = m; x <= W - m; x += 22) pts.push([x, y + Math.sin(x * .05) * 1.2]);
  const line = moInk(moEl('g', { color: p.ink }, svg), moCurve(pts), 1.2, .7, fl('monib-f', 'fnib', 0, y - 20, W, 40)); moDrawP(line, 1);
  if (!play) return;
  const old = moFadeHTML; moFadeHTML = null;
  if (old) { const c = $('#frame .content'); if (c) { const d = document.createElement('div'); d.className = 'mofade'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<div class="view">${old}</div>`; c.appendChild(d); setTimeout(() => d.remove(), 200); } }
  moLoop(600, () => svg.isConnected, t => { moDrawP(line, MO_EASE.io(moSeg(t, 120, 520))); moOp(sea, moSeg(t, 200, 600)); });   // the words and New Tab are there from the first frame
}
function moTabEl(id) { return $(`#frame :is(.tab,.vtab,.otab)[data-tab="${id}"]`) || (S.layout === 'onerow' && S.tab === id ? $('#frame .otabs > :not(.otab)') : null); }
function moUndoInk(id) {   // the same tab, inked round once: the line draws in 0.15s and lifts by 0.25s
  const el = moTabEl(id); if (!el || moStill('undo')) return;
  const st = moStage('undo'), T = st.b(el), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 6;
  const line = moInk(moEl('g', { color: st.p.ink }, st.n), moRrect(T.x - 1.5, T.y - 1.5, T.w + 3, T.h + 3, rad + 1.5), 1.1, .9, st.filter('fnib', T, 10)); moDrawP(line, 0);
  moRun(st, 250, t => { moDrawP(line, MO_EASE.out(moSeg(t, 0, 150))); moOp(line, .9 * (1 - moSeg(t, 150, 250))); }, () => moStageEnd(st));
}
hook('key', e => {
  if (e.key === 'Escape' && MO_CITE) { MO_CITE = null; moCiteClear(); return false; }   // Esc puts the citation mark away, and goes on as usual
  const cmd = e.metaKey || e.ctrlKey; const k = e.key.toLowerCase();
  if (!cmd || e.altKey) return false;
  if (k === 'w' && !e.shiftKey) { e.preventDefault(); if (moCloseTab()) render(); return true; }
  if (k === 't' && e.shiftKey) { e.preventDefault(); if (moReopen()) render(); return true; }
  return false;
});

/* ---------------- After every render ---------------- */
hook('after', () => {
  if (moDue.last) { delete moDue.last; moEmptyDraw(!moStill('last')); } else moEmptyDraw(false);
  if (moDue.keep) { const d = moDue.keep; delete moDue.keep; moKeep(d); }
  if (moDue.undo) { const id = moDue.undo; delete moDue.undo; moUndoInk(id); }
  if (MO_CITE) moCiteDraw();
  moRunAfter(); moPfAfter(); moPfAt = S.profile;
});

/* ---------------- Guide: each moment once ---------------- */
const G_MO = 'Small moments';
function moSoon(fn, ms = 450) { const at = activeStep; setTimeout(() => { if (activeStep !== at || window.Onboarding.isOpen()) return; fn(); render(); }, ms); }
STEPS.push(
  { id: 'mo-keep', g: G_MO, t: 'Keep this page', s: 'Press ⌘D on the article. A paper boat carries the page to Lighthouse lenses, and “Kept in Lighthouse lenses” shows there.', go: () => { prep('article'); S.seen.readOffer = true; moSoon(() => ACT['keep-page']()); } },
  { id: 'mo-cite', g: G_MO, t: 'Open a citation', s: 'Click a number in the summary. A narrow lamp points to the paragraph it came from, and the paragraph stays marked until you press Esc, click the number again or pick another.', go: () => { prep('article'); S.seen.readOffer = true; S.side = { kind: 'page-sum', tab: 'article' }; moSoon(() => { const c = moCites()[2]; if (c) c.click(); }); } },
  { id: 'mo-cross', g: G_MO, t: 'Go into Work', s: 'From Sources to Work’s General. The first time, a narrow tide runs along the edge of the window’s bar, then Work’s colour soaks in and stays faintly. After that, only the colour.', go: () => { prep('s-optics'); S.seen.readOffer = true; mvLineDefaults(); moSoon(() => mvGo('w-general')); } },
  { id: 'mo-run', g: G_MO, t: 'A Run finishes while you read', s: 'Stay on the article. In a moment a Run finishes: its lantern fills, and “Ready” stays by Runs until you open the result. It never blinks.', go: () => { prep('article'); S.seen.readOffer = true; runsOn(false); RN().runs.compare = { id: 'compare', task: 'compare', state: 'running', step: 2, page: 6, access: 'ask', tab: 'run-compare', space: 'lenses', started: 'Started 2 minutes ago' }; addTabToSpace('lenses', 'run-compare'); } },
  { id: 'mo-undo', g: G_MO, t: 'Close a tab, then Undo', s: 'Press ⌘W to close the forum, then Undo (or ⌘⇧T). The same tab is back in its place at once, and an ink line draws round it once.', go: () => { prep('forum'); S.seen.readOffer = true; moSoon(() => moCloseTab()); moSoon(() => moReopen(), 1300); } },
  { id: 'mo-last', g: G_MO, t: 'Close the last tab in a space', s: 'Sources holds one tab. Close it with ⌘W: the page goes, a quiet low tide shows, and New Tab waits under it.', go: () => { prep('s-optics'); S.seen.readOffer = true; moSoon(() => moCloseTab()); } },
);
