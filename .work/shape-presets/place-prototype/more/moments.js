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
  ? { ink: '#E9DFCF', lamp: '#F2B544', core: '#FFD27A', water: '#4F86A6', board: '#B08A62', ochre: '#E0A84E' }
  : { ink: '#4A3B2C', lamp: '#FFD45E', core: '#FFC945', water: '#7EC3E6', board: '#9A6B43', ochre: '#D99A3A' };

/* The harbour's filters (the moments page's fw, fwS, fnib), each made for one mark with a region around it,
 * in window pixels, so a thin line keeps its edges and the noise is only worked out where it shows. */
const MO_FILTERS = {
  fw: '<feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="3" seed="3" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="20" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.1" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.007" numOctaves="4" seed="11" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.7 1.62" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
  fwS: '<feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="8" result="warp"/><feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".5" result="soft"/><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="13" result="bloom"/><feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.4" result="bloomA"/><feComposite in="soft" in2="bloomA" operator="in"/>',
  fnib: '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="2" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation=".35"/>',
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
  setTimeout(() => {
    if (!mvStart('demo')) return;
    const t0 = performance.now();
    const tick = now => { if (!G_MV.on) return; const t = now - t0; mvMove(-dir * 110 * MO_EASE.out(moSeg(t, 0, 700))); if (t < 700) requestAnimationFrame(tick); else setTimeout(mvEnd, 120); };
    requestAnimationFrame(tick);
  }, 450);
}
STEPS.push(
  { id: 'mo-end-last', g: G_SW, t: 'Past the last space: open water', s: 'Swipe on past Sources, the last space in Personal. A narrow tide runs in at the page’s right edge, the page gives a little and springs back, and a note says so, with All spaces.', go: () => { prep('s-optics'); S.seen.readOffer = true; mvLineDefaults(); MOVE.edge = 'stop'; moEdgeDemo(1); } },
  { id: 'mo-end-first', g: G_SW, t: 'Before the first space: tied to the quay', s: 'Swipe back past General, the first space. A rope ties the page to a post at the window’s edge: it pulls straight as the page gives, then goes slack again.', go: () => { prep('g-fresnel'); S.seen.readOffer = true; mvLineDefaults(); MOVE.edge = 'free'; moEdgeDemo(-1); } },
);
