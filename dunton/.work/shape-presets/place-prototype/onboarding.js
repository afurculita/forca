/* Onboarding: a day in the harbour.
 *
 * The founder's picked world (harbour-rhythm) is the stage; the light moves from morning to dusk.
 * Order is the decided one (LOG 2026-11-04): layout → bring over → Answers, Answers last, naming the Profile.
 * Review round 1 (review/merged.md) shaped this version:
 *   - one house is "your first space": the welcome boat delivers to it, imported tabs dock at it,
 *     the Answers lamp rests on it, an ink tag names it at dusk;
 *   - the picture answers the hand (pointer = breeze; the lamp can be turned by hand);
 *   - the import is honest (the Mac asks; Safari can need permission; receipts say only what came over);
 *   - keyboard first: no focus loss on choices, arrow keys in choice groups, Esc = Back, a real dialog.
 *
 * Talks to the prototype through window.Place: state(), apply(choices), render().
 */
(function () {
  'use strict';
  const H = window.HarbourArt;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => n.toLocaleString('en-GB');

  /* ---------- the light of each hour (from harbour-rhythm/src/page.js) ---------- */
  const SKIES = {
    morning: { base: ['#CFE7F2', .5, .74], bands: [['cer', .4, 0, .68], ['ultra', .07, 0, .26], ['sun', .26, .84, 1.04, 0, 12]], clouds: [[.58, .34, .09, .045], [.86, .2, .1, .04]], under: 'ultra', underOp: .1, liftOp: .85 },
    noon: { bands: [['cer', .72, 0, .82], ['ultra', .22, 0, .4], ['cer', .2, .55, 1.04, 0, 12]], clouds: [[.2, .42, .09, .05], [.72, .3, .12, .05]], under: 'ultra', underOp: .14 },
    after: { bands: [['cer', .56, 0, .66], ['ultra', .14, 0, .3], ['sun', .34, .78, 1.04, 0, 10]], blobs: [['sun', .22, .8, .9, .2, .1]], clouds: [[.3, .4, .1, .05], [.75, .5, .08, .04]], under: 'violet', underOp: .16 },
    golden: { base: ['#F6DDB0', .45, .7], bands: [['cer', .24, 0, .34], ['sun', .48, .44, 1.04], ['ochre', .26, .7, 1.04, 0, 10], ['coral', .14, .88, 1.04, 0, 6]], clouds: [[.36, .36, .06, .04]], under: 'coral', underOp: .18, liftOp: .7 },
    dusk: { base: ['#A9B3E0', .5, .8], bands: [['ultra', .24, 0, .5], ['violet', .1, .22, .74], ['cer', .26, .46, .8], ['sun', .4, .84, 1.04, 0, 12], ['coral', .14, .92, 1.04, 0, 8]], clouds: [[.2, .52, .08, .03], [.7, .6, .1, .03]], under: 'violet', underOp: .22, liftOp: .4, cloudCol: '#B9C0E8' },
  };
  const STEP_SKY = ['morning', 'noon', 'noon', 'after', 'golden', 'dusk'];
  /* Where the camera looks at each step: [scale, x %, y %]. Step 4 looks at the lighthouse, right of the card. */
  const CAMERA = [[1, 0, 0], [1.1, -4, 3], [1.16, -10, 1], [1.22, 6, -9], [1.9, 30, -10], [1.02, 0, 0]];

  const LAYOUT_CARDS = [
    { id: 'strip', name: 'Tab strip', like: 'Tabs on top · familiar from Chrome' },
    { id: 'vtabs', name: 'Vertical tabs', like: 'Tabs in a column · familiar from Edge' },
    { id: 'onerow', name: 'One row', like: 'Everything in one row · familiar from Safari' },
    { id: 'sidebar', name: 'Sidebar only', like: 'One column, no top bar · familiar from Arc' },
  ];
  const SOURCES = [
    { id: 'chrome-personal', name: 'Chrome', sub: 'Personal', tile: '#E8A33D', counts: { bookmarks: 412, history: 1284, tabs: 9, passwords: 38 } },
    { id: 'chrome-work', name: 'Chrome', sub: 'Work', tile: '#E8A33D', counts: { bookmarks: 138, history: 2210, tabs: 23, passwords: 12 } },
    { id: 'safari', name: 'Safari', sub: 'This Mac', tile: '#2F7FD8', counts: { bookmarks: 96, history: 640, tabs: 4, passwords: 21 }, needsAccess: true },
    { id: 'arc', name: 'Arc', sub: 'Your Arc Spaces come along as spaces', tile: '#E4599B', counts: { bookmarks: 61, history: 980, tabs: 17, passwords: 0 } },
  ];
  const ITEMS = [
    { k: 'bookmarks', name: 'Bookmarks', note: n => `${fmt(n)} · kept in your Library. Add any to a space when you need it.` },
    { k: 'history', name: 'History', note: n => `the last 90 days · ${fmt(n)} pages` },
    { k: 'tabs', name: 'Open tabs', note: n => `${fmt(n)} · they open in your first space` },
    { k: 'passwords', name: 'Passwords', note: () => 'Your Mac asks for your permission. You can say no.' },
  ];
  const ANSWERS = [
    { id: 'mac', name: 'On this Mac', note: 'The thinking happens on this Mac. Nothing you keep leaves it.', tag: 'Most private' },
    { id: 'mac-cloud', name: 'On this Mac, plus a service for hard questions', note: 'Later, in Settings › Chat, you paste a key from a service you trust. Nothing is connected now.' },
    { id: 'off', name: 'Off', note: 'Everything else works the same. Chat and Summarise stay hidden.' },
  ];
  /* Step 2 (founder, 11-05): how windows hold your spaces. Browser-wide; Settings › Moving between spaces changes it. */
  const WINDOWS = [
    { id: 'all', name: 'One window for everything', cap: 'Swipe from space to space, and on into Work.' },
    { id: 'profile', name: 'One window per Profile', cap: 'Personal and Work each keep a window. Crossing brings the other forward.' },
    { id: 'space', name: 'One window per space', cap: 'Every space opens in a window of its own.' },
  ];
  /* Each choice as a small painted scene: the harbour's sky and water, paper windows inked with the nib.
   * more/switching.css moves them while a card is pointed at, focused or chosen; at rest they still read. */
  const C = H.C, TINT = { personal: C.magenta, work: '#2F7FA8', thesis: C.teal };
  const washG = (d, col, op) => `<g filter="url(#washS)" style="mix-blend-mode:multiply" opacity="${op}"><path d="${d}" fill="${col}" fill-opacity=".8"/></g>`;
  const mono = (x, y, t, size, cls, anchor) => `<text${cls ? ` class="${cls}"` : ''} x="${x}" y="${y}" text-anchor="${anchor || 'middle'}" font-family="IBM Plex Mono, monospace" font-size="${size}" fill="${C.ink}">${t}</text>`;
  const lines = (x, y, w, n) => `<g filter="url(#nib)" stroke="${C.ink}" stroke-linecap="round" stroke-width=".9" opacity=".38">${Array.from({ length: n }, (_, i) => `<path d="M${x} ${y + i * 6}h${(w * (i % 3 === 2 ? .55 : .9)).toFixed(1)}"/>`).join('')}</g>`;
  /* A paper window: shadow, paper, a tinted title bar with its name, an inked edge. `title` may hold two labels that swap. */
  function paperWin(x, y, w, h, tint, title, body) {
    return `<rect x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="4" fill="${C.ink}" opacity=".13"/>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#FFFCF6"/>
      ${washG(H.R(x, y, w, 13), tint, .62)}${body || ''}
      <g filter="url(#nib)" fill="none" stroke="${C.ink}" stroke-linecap="round"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" stroke-width="1.3"/><path d="M${x} ${y + 13}H${x + w}" stroke-width=".8" opacity=".55"/></g>
      ${[0, 1, 2].map(i => `<circle cx="${x + 6 + i * 5}" cy="${y + 6.5}" r="1.5" fill="${C.ink}" opacity=".5"/>`).join('')}${title}`;
  }
  const water = `${washG('M-10 -10H250V100H-10Z', C.cer, .34)}${washG('M-10 108C40 104 80 111 120 107C160 103 200 110 250 106V160H-10Z', C.ultra, .42)}${washG('M150 104C170 96 196 95 216 103Z', C.ochre, .3)}
    <g filter="url(#nib)" stroke="${C.ink}" stroke-linecap="round" stroke-width=".8" opacity=".3"><path d="M18 128h16M60 138h22M188 132h18M206 142h12"/></g>`;
  function winScene(id) {
    if (id === 'all') {   // one window; its spaces slide past, then it crosses from Personal into Work
      const panel = (k, name, tint) => { const x = 46 + k * 150; return `<g>${washG(H.R(x, 34, 140, 30), tint, .5)}${mono(x + 4, 43, name, 6.6, '', 'start')}${lines(x + 4, 72, 120, 5)}</g>`; };
      const title = `<g class="obw-pfW">${washG(H.R(36, 16, 168, 13), TINT.work, .7)}</g>${mono(120, 25.6, 'Personal', 7, 'obw-pfP')}${mono(120, 25.6, 'Work', 7, 'obw-pfW')}`;
      return `<svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice">${water}
        <defs><clipPath id="obwc-all"><rect x="37" y="30" width="166" height="77"/></clipPath></defs>
        ${paperWin(36, 16, 168, 92, TINT.personal, title, `<g clip-path="url(#obwc-all)"><g class="obw-line">${panel(0, 'Lighthouse lenses', C.magenta)}${panel(1, 'Thesis', C.teal)}${panel(2, 'General · Work', TINT.work)}${panel(3, 'Harbor Co. · Work', TINT.work)}</g></g>`)}
        <rect class="obw-wash" x="36" y="16" width="168" height="92" rx="4" fill="${TINT.work}"/>
        <g opacity=".9">${[88, 104, 120].map(x => `<circle cx="${x}" cy="126" r="3" fill="${C.magenta}" opacity=".75"/>`).join('')}${[152, 168].map(x => `<circle cx="${x}" cy="126" r="3" fill="${TINT.work}" opacity=".8"/>`).join('')}
          <path d="M136 119v14" stroke="${C.ink}" stroke-width=".9" stroke-dasharray="2 2" opacity=".5"/>
          <circle class="obw-dotnow" cx="104" cy="126" r="5.6" fill="none" stroke="${C.ink}" stroke-width="1.2"/>
          ${mono(104, 142, 'Personal', 6.2)}${mono(160, 142, 'Work', 6.2)}</g></svg>`;
    }
    if (id === 'profile') {   // two windows, one per Profile; Work comes forward, then Personal again
      const work = paperWin(94, 14, 124, 78, TINT.work, mono(156, 23.6, 'Work', 7), lines(102, 34, 100, 6));
      return `<svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice">${water}
        <g>${work}</g>
        <g class="obw-dim">${paperWin(24, 40, 124, 78, TINT.personal, mono(86, 49.6, 'Personal', 7), `${washG(H.R(32, 60, 60, 26), C.magenta, .32)}${lines(98, 62, 42, 4)}${lines(32, 94, 100, 3)}`)}</g>
        <g class="obw-front">${work}</g></svg>`;
    }
    // one window per space: each lifts forward in turn
    const small = (x, y, w, h, tint, name, delay) => `<g class="obw-lift" style="animation-delay:${delay}s">${paperWin(x, y, w, h, tint, mono(x + w / 2, y + 9.6, name, 6.4), `${washG(H.R(x + 6, y + 19, w * .45, h * .34), tint, .4)}${lines(x + 6, y + h - 16, w - 16, 2)}`)}</g>`;
    return `<svg viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice">${water}
      ${small(14, 18, 82, 54, C.magenta, 'Lenses', 0)}${small(110, 10, 76, 50, C.teal, 'Thesis', 1.5)}${small(150, 70, 80, 52, TINT.work, 'Harbor Co.', 3)}${small(44, 84, 84, 52, C.teal, 'Sources', 4.5)}</svg>`;
  }

  /* ---------- state ---------- */
  let ob = null, O = null, parts = {}, boats = [];
  let raf = 0, lampRaf = 0, importTimer = 0, demoTimers = [];
  const wind = { now: .08, target: .08, base: .08, lx: 0, ly: 0, lt: 0 };

  function freshState() {
    const cur = window.Place.state();
    return {
      step: 0, layout: cur.layout || 'strip', windows: (window.Place.windows && window.Place.windows()) || 'all', preview: null, source: 'chrome-personal',
      items: { bookmarks: true, history: true, tabs: true, passwords: false },
      imp: { status: 'idle', rows: {}, t0: 0 }, results: [],
      answers: null, example: false, lamp: { angle: null, turning: false, rested: false },
      returnTo: null, demo: null, demoDone: false, closing: false, cap: '',
    };
  }

  /* ---------- the picture ---------- */
  const svgLayer = cls => H.el('svg', { class: 'ob-layer ' + (cls || ''), viewBox: '0 0 1600 1000', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true' });
  function paint() {
    const art = ob.querySelector('.ob-cam');
    Object.keys(SKIES).forEach((k, i) => {
      const s = svgLayer('ob-sky');
      H.paperRect(s, -600, -600, 2800, 2200);
      H.sky(s, 1600, 600, 5 + i, SKIES[k]);
      H.farShore(s, 600, H.C.violet, k === 'dusk' ? .5 : .34, [[-140, 330, 36], [250, 520, 18]]);
      H.farShore(s, 600, H.C.ultra, .16, [[-60, 240, 22]]);
      art.appendChild(s); parts['sky-' + k] = s;
    });
    const sea = svgLayer();
    H.seaBase(sea, 1600, 600, 1060, 9, [['teal', .64], ['viridian', .44, .22], ['ultra', .38, .58]]);
    H.streaks(sea, 1600, 600, 1060, 12, 30); H.ripples(sea, 1600, 600, 1060, 13, 26, .45);
    H.glints(sea, 210, 604, 8, 280, '#FFEBB0', .85);
    art.appendChild(sea);
    const tintG = svgLayer('ob-tint'); H.wash(tintG, H.R(-300, 560, 2200, 600), H.C.ochre, .26, 'washSea'); H.wash(tintG, H.R(-300, 560, 2200, 600), H.C.coral, .12, 'washSea'); art.appendChild(tintG); parts.tintG = tintG;
    const tintD = svgLayer('ob-tint'); H.wash(tintD, H.R(-300, 560, 2200, 600), H.C.prussian, .42, 'washSea'); H.wash(tintD, H.R(-300, 560, 2200, 600), H.C.violet, .18, 'washSea'); art.appendChild(tintD); parts.tintD = tintD;
    const day = svgLayer(); parts.HB = H.harbour(H.el('g', {}, day), { T: x => x, seed: 7, bunting: true, laundry: true }); art.appendChild(day);
    parts.dusk = svgLayer('ob-dusk'); art.appendChild(parts.dusk); parts.duskLit = null; // painted on the first visit to dusk
    // your first space: the quay house nearest the end of the lamp's resting beam
    const f = parts.HB.town.fronts.reduce((a, b) => Math.abs(b.x + b.w / 2 - 420) < Math.abs(a.x + a.w / 2 - 420) ? b : a);
    parts.house = { x: 760 + f.x, w: f.w, top: 792 + f.top, cx: 760 + f.x + f.w / 2 };
    const hz = parts.house;
    // marks: the welcome window glow and the ink tag
    const marks = svgLayer('ob-marks'); art.appendChild(marks);
    parts.glowWin = H.el('g', { class: 'ob-win', opacity: 0 }, marks);
    H.el('rect', { x: hz.cx - 22, y: hz.top + 8, width: 44, height: 40, rx: 8, fill: '#FFE6A6', 'fill-opacity': .45, style: 'mix-blend-mode:screen' }, parts.glowWin);
    H.el('rect', { x: hz.cx - 5, y: hz.top + 14, width: 10, height: 14, fill: H.C.lamp }, parts.glowWin);
    const tag = H.el('g', { class: 'ob-tag', opacity: 0 }, marks); parts.tag = tag;
    const tx = hz.cx - 250, ty = hz.top - 96;
    H.el('path', { d: `M${hz.cx} ${hz.top - 4} C${hz.cx - 6} ${hz.top - 50} ${tx + 260} ${ty + 30} ${tx + 226} ${ty + 4}`, fill: 'none', stroke: H.C.ink, 'stroke-width': 2, filter: 'url(#nib)', 'stroke-linecap': 'round' }, tag);
    H.el('rect', { x: tx - 4, y: ty - 22, width: 228, height: 36, rx: 3, fill: '#FFFCF6', 'fill-opacity': .92 }, tag);
    const t = H.el('text', { x: tx + 8, y: ty + 3, 'font-family': 'IBM Plex Mono, monospace', 'font-size': 20, fill: H.C.ink }, tag); t.textContent = 'your first space';
    // the lamp: a glow, a beam that turns, and a handle you can turn by hand on step 3
    const lamp = svgLayer('ob-lamp'); const L = parts.HB.LH.lantern;
    const glow = H.el('g', { opacity: 0, class: 'ob-glow' }, lamp);
    H.el('circle', { cx: L[0], cy: L[1], r: 46, fill: '#FFE6A6', 'fill-opacity': .35 }, glow);
    H.el('circle', { cx: L[0], cy: L[1], r: 14, fill: H.C.lamp }, glow);
    const beamG = H.el('g', { opacity: 0, class: 'ob-beam' }, lamp), rot = H.el('g', {}, beamG), bg = H.el('g', { style: 'mix-blend-mode:screen' }, rot);
    H.el('path', { d: H.beamPath(0, 0, 0, 1700, 5.5), fill: '#FFE6A6', 'fill-opacity': .5 }, bg);
    H.el('path', { d: H.beamPath(0, 0, 0, 1400, 2.2), fill: '#FFF1C9', 'fill-opacity': .55 }, bg);
    const handle = H.el('circle', { cx: L[0], cy: L[1], r: 64, class: 'ob-handle', tabindex: '-1', role: 'slider', 'aria-label': 'Turn the lamp by hand', 'aria-valuemin': 0, 'aria-valuemax': 359, 'aria-valuenow': 0 }, lamp);
    art.appendChild(lamp); Object.assign(parts, { lamp, glow, beamG, rot, handle, lantern: L });
    wireHandle();
    const bl = svgLayer('ob-boats'); art.appendChild(bl); parts.boats = bl;
    [[120, 700, .85, 'cream'], [240, 652, .6, 'sun'], [350, 738, 1.05, 'coral'], [480, 668, .7, 'teal'], [160, 830, 1.25, 'magenta'], [420, 870, 1.15, 'sun'], [570, 800, .95, 'violet'], [280, 925, 1.4, 'cream'], [660, 910, 1.15, 'teal']]
      .forEach((b, i) => addBoat(b[0], b[1], b[2], b[3], i * 1.7));
  }
  function paintDusk(lit) {
    if (parts.duskLit === lit) return;
    while (parts.dusk.firstChild) parts.dusk.removeChild(parts.dusk.firstChild);
    parts.duskHB = H.harbour(H.el('g', {}, parts.dusk), { T: H.toneT('#34457E', .3), seed: 7, lit, lamp: 1 });
    parts.duskLit = lit;
  }

  /* ---------- boats ---------- */
  function addBoat(x, y, s, col, bob, from) {
    const el = H.paperBoat(parts.boats, col);
    const b = { el, x, y, s, bob, tx: x, ty: y, lean: 0, leanTarget: 0 };
    if (from) { b.from = from; b.t0 = performance.now() + (from.delay || 0); b.dur = from.dur; b.x = from.x; b.y = from.y; }
    boats.push(b); placeBoat(b, performance.now()); return b;
  }
  function placeBoat(b, now) {
    let x = b.x, y = b.y, rotate = 0, op = 1;
    if (b.from) {
      const p = reduce ? 1 : Math.min(1, Math.max(0, (now - b.t0) / b.dur)), e = 1 - Math.pow(1 - p, 3);
      x = b.from.x + (b.tx - b.from.x) * e; y = b.from.y + (b.ty - b.from.y) * e; rotate = (1 - e) * -6; op = Math.min(1, p * 4);
      if (p >= 1) { b.x = b.tx; b.y = b.ty; b.from = null; if (b.onArrive) { const f = b.onArrive; b.onArrive = null; f(); } }
    }
    if (b.leave) {
      const p = reduce ? 1 : Math.min(1, Math.max(0, (now - b.leave.t0) / b.leave.dur)), e = p * p;
      x = b.x - e * (b.x + 260); y = b.y - e * 40; rotate = -e * 12; op = 1 - Math.max(0, (p - .6) / .4);
    }
    const k = reduce ? 0 : 1 + wind.now * 2.2;
    const bobY = Math.sin(now / 900 + b.bob) * 3.2 * k, bobR = Math.sin(now / 1300 + b.bob) * 2.2 * k;
    b.el.setAttribute('transform', `translate(${H.fx(x)} ${H.fx(y + bobY + b.lean * 2)}) rotate(${(rotate + bobR + b.lean * 6).toFixed(2)}) scale(${b.s.toFixed(3)})`);
    b.el.setAttribute('opacity', op.toFixed(3));
  }

  /* ---------- the hand: wind and leaning boats ---------- */
  function onPointerMove(e) {
    if (reduce) return;
    const now = performance.now(), dt = Math.max(16, now - wind.lt), d = Math.hypot(e.clientX - wind.lx, e.clientY - wind.ly);
    if (wind.lt) wind.target = Math.min(1, Math.max(wind.target, d / dt * .9));
    wind.lx = e.clientX; wind.ly = e.clientY; wind.lt = now;
    const m = parts.boats.getScreenCTM(); if (!m) return;
    const pt = parts.boats.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(m.inverse());
    boats.forEach(b => { const dd = Math.hypot(q.x - b.x, q.y - b.y); b.leanTarget = dd < 90 ? (q.x < b.x ? 1 : -1) * (1 - dd / 90) : 0; });
  }
  function loop(now) {
    raf = 0;
    if (!ob || ob.hidden) return;
    wind.target += (wind.base - wind.target) * .04;
    wind.now += (wind.target - wind.now) * .08;
    [...(parts.HB.wind || []), ...((parts.duskHB && parts.duskHB.wind) || [])].forEach(f => f(wind.now));
    boats.forEach(b => { b.lean += (b.leanTarget - b.lean) * .12; placeBoat(b, now); });
    raf = requestAnimationFrame(loop);
  }

  /* ---------- the lamp ---------- */
  const angleTo = (x, y) => Math.atan2(y - parts.lantern[1], x - parts.lantern[0]) * 180 / Math.PI;
  const restAngle = () => angleTo(parts.house.cx, parts.house.top + 40);
  function setBeam(a) {
    const L = parts.lantern; O.lamp.angle = a;
    parts.rot.setAttribute('transform', `translate(${H.fx(L[0])} ${H.fx(L[1])}) rotate(${a.toFixed(2)})`);
    parts.handle.setAttribute('aria-valuenow', Math.round(((a % 360) + 360) % 360));
  }
  function lightOn(on) { parts.glow.setAttribute('opacity', on ? 1 : 0); parts.beamG.setAttribute('opacity', on ? 1 : 0); }
  /* Ease the beam from where it points to `to`; spin starts a full turn back (the lamp wound by hand). */
  function turnTo(to, opts) {
    cancelAnimationFrame(lampRaf);
    const o = opts || {};
    lightOn(true);
    let from = O.lamp.angle == null || o.spin ? to - 330 : O.lamp.angle;
    if (reduce || o.instant) { setBeam(to); O.lamp.turning = false; O.lamp.rested = true; caption(); if (o.done) o.done(); return; }
    const DUR = o.dur || 2600; let t0 = 0;
    O.lamp.turning = true; caption();
    lampRaf = requestAnimationFrame(function run(ts) {
      if (!t0) t0 = ts; const p = Math.min(1, (ts - t0) / DUR), e = 1 - Math.pow(1 - p, 3);
      setBeam(from + (to - from) * e);
      if (p < 1) lampRaf = requestAnimationFrame(run); else { O.lamp.turning = false; O.lamp.rested = true; caption(); if (o.done) o.done(); }
    });
  }
  function lampOff() { cancelAnimationFrame(lampRaf); if (O) O.lamp.turning = false; lightOn(false); caption(); }
  function wireHandle() {
    const h = parts.handle; let drag = false;
    const toAngle = e => { const m = parts.lamp.getScreenCTM(); const pt = parts.lamp.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(m.inverse()); return angleTo(q.x, q.y); };
    h.addEventListener('pointerdown', e => { if (O.step !== 4) return; drag = true; h.setPointerCapture(e.pointerId); cancelAnimationFrame(lampRaf); lightOn(true); setBeam(toAngle(e)); });
    h.addEventListener('pointermove', e => { if (drag) setBeam(toAngle(e)); });
    const up = () => { if (!drag) return; drag = false; settleLamp(); };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    h.addEventListener('keydown', e => {
      if (O.step !== 4) return;
      const d = { ArrowRight: 15, ArrowDown: 15, ArrowLeft: -15, ArrowUp: -15 }[e.key];
      if (!d) return;
      e.preventDefault(); e.stopPropagation(); cancelAnimationFrame(lampRaf); lightOn(true);
      setBeam((O.lamp.angle == null ? restAngle() : O.lamp.angle) + d);
      clearTimeout(h._t); h._t = setTimeout(settleLamp, 900);
    });
  }
  /* After the hand lets go: with Answers on, the light comes to rest on your space; otherwise it fades. */
  function settleLamp() {
    if (O.answers && O.answers !== 'off') turnTo(restAngle(), { dur: 1400 });
    else setTimeout(() => { if (!O.lamp.turning && (!O.answers || O.answers === 'off')) lampOff(); }, 700);
  }

  /* ---------- the inked window over the water ---------- */
  // [left, top, width, height] in % of the drawing; null hides the part. Labels: [left, top] in %.
  const GW = {
    strip:   { tabs: [0, 0, 100, 11], tool: [0, 11, 100, 11], addr: [21, 13.5, 58, 6], side: null, page: [0, 22, 100, 78], ti: i => [14 + i * 15, 2.6, 13.5, 6], lights: [2, 3.6], lTabs: [76, 2.4], lAddr: [44, 14.2] },
    vtabs:   { tabs: null, tool: [0, 0, 100, 11], addr: [24, 2.5, 60, 6], side: [0, 11, 23, 89], page: [23, 11, 77, 89], ti: i => [2.2, 15 + i * 7.5, 18.5, 5], lights: [2, 3.6], lTabs: [6, 47], lAddr: [48, 3.2] },
    onerow:  { tabs: null, tool: [0, 0, 100, 11], addr: [24, 2.5, 42, 6], side: null, page: [0, 11, 100, 89], ti: i => [68 + i * 7.6, 2.5, 6.6, 6], lights: [2, 3.6], lTabs: [76, 12.5], lAddr: [38, 3.2] },
    sidebar: { tabs: null, tool: null, addr: [2, 9, 21, 6], side: [0, 0, 25, 100], page: [25, 0, 75, 100], ti: i => [2.2, 24 + i * 7.5, 20.5, 5], lights: [2, 2.4], lTabs: [6, 56], lAddr: [5, 9.8] },
  };
  function ghostHTML() {
    return `<div class="gw" aria-hidden="true">
      <div class="gw-p" data-p="side"></div><div class="gw-p" data-p="tabs"></div><div class="gw-p" data-p="tool"></div>
      <div class="gw-p gw-page" data-p="page"><i style="width:46%;height:7%;top:12%"></i><i style="width:78%;top:26%"></i><i style="width:72%;top:33%"></i><i style="width:80%;top:40%"></i><i style="width:58%;top:47%"></i><i class="gw-img" style="top:58%"></i><span class="gw-l" style="right:5%;bottom:5%">the page</span></div>
      <div class="gw-p gw-addr" data-p="addr"></div>
      ${[0, 1, 2, 3].map(i => `<div class="gw-p gw-ti${i === 0 ? ' on' : ''}" data-ti="${i}"></div>`).join('')}
      <div class="gw-lights" data-p="lights"><b></b><b></b><b></b></div>
      <span class="gw-l gw-move" data-lab="lTabs">tabs</span><span class="gw-l gw-move" data-lab="lAddr">address</span>
      <p class="gw-name"></p></div>`;
  }
  function placeGhost() {
    const gw = ob.querySelector('.gw'); if (!gw) return;
    const id = O.preview || O.layout, g = GW[id];
    gw.classList.toggle('previewing', !!O.preview && O.preview !== O.layout);
    const put = (el, r) => { if (!r) { el.style.opacity = 0; return; } el.style.opacity = 1; el.style.left = r[0] + '%'; el.style.top = r[1] + '%'; el.style.width = r[2] + '%'; el.style.height = r[3] + '%'; };
    gw.querySelectorAll('[data-p]').forEach(el => { const k = el.dataset.p; if (k === 'lights') { el.style.left = g.lights[0] + '%'; el.style.top = g.lights[1] + '%'; } else put(el, g[k]); });
    gw.querySelectorAll('[data-ti]').forEach(el => put(el, g.ti(+el.dataset.ti)));
    gw.querySelectorAll('[data-lab]').forEach(el => { const r = g[el.dataset.lab]; el.style.left = r[0] + '%'; el.style.top = r[1] + '%'; });
    const card = LAYOUT_CARDS.find(c => c.id === id);
    gw.querySelector('.gw-name').textContent = (O.preview && O.preview !== O.layout ? 'Trying: ' : 'Your window: ') + card.name;
  }

  /* ---------- the import: honest, row by row ---------- */
  const src = () => SOURCES.find(x => x.id === O.source);
  const TERMINAL = ['done', 'denied', 'failed'];
  function startImport() {
    const s = src(), keys = ITEMS.map(i => i.k).filter(k => O.items[k]);
    O.imp = { status: 'running', rows: {}, t0: performance.now(), from: `${s.name} · ${s.sub}`, src: s.id };
    keys.forEach((k, i) => { O.imp.rows[k] = { state: 'wait', p: 0, start: i * .1 }; });
    wind.base = .55;
    if (O.items.tabs) sailTabs(s);
    tickImport();
  }
  function sailTabs(s) {
    const n = Math.min(s.counts.tabs, 14), hz = parts.house;
    const already = boats.filter(b => b.imported).length;
    for (let i = 0; i < n && already + i < 20; i++) {
      const j = already + i, tx = hz.cx - 150 + (j % 6) * 58 + (j % 2) * 14, ty = 846 + Math.floor(j / 6) * 46 + (j % 3) * 7;
      const b = addBoat(tx, ty, .7 + (i % 3) * .12, i % 3 === 2 ? 'cream' : s.tile, i * 1.3, { x: -160 - i * 30, y: 760 + (i % 4) * 30, delay: 150 + i * 200, dur: 2600 });
      b.imported = true;
    }
  }
  function tickImport() {
    clearInterval(importTimer);
    const DUR = reduce ? 30 : 3400;
    importTimer = setInterval(() => {
      const imp = O.imp; if (imp.status !== 'running') { clearInterval(importTimer); return; }
      const p = Math.min(1, (performance.now() - imp.t0) / DUR), s = SOURCES.find(x => x.id === imp.src);
      let redraw = false;
      Object.entries(imp.rows).forEach(([k, r]) => {
        if (TERMINAL.includes(r.state) || r.state === 'ask' || r.state === 'access') return;
        const q = Math.min(1, Math.max(0, (p - r.start) / (1 - r.start * 1.2)));
        if (k === 'passwords') { if (p > .45) { r.state = 'ask'; redraw = true; } return; }
        if (s.needsAccess && (k === 'bookmarks' || k === 'history') && !r.granted && q > .15) { r.state = 'access'; r.p = .15; redraw = true; return; }
        r.state = q >= 1 ? 'done' : 'run'; r.p = q;
      });
      if (redraw) drawSheet(); else updateRows();
      if (Object.values(imp.rows).every(r => TERMINAL.includes(r.state))) finishImport();
    }, 60);
  }
  function finishImport() {
    clearInterval(importTimer); wind.base = .08;
    const imp = O.imp, s = SOURCES.find(x => x.id === imp.src);
    imp.status = 'done';
    const r = { from: imp.from, bookmarks: 0, history: 0, tabs: 0, passwords: null, failed: [] };
    Object.entries(imp.rows).forEach(([k, row]) => {
      if (row.state === 'done') r[k] = s.counts[k];
      else if (k === 'passwords' && row.state === 'denied') r.passwords = 'denied';
      else r.failed.push(k);
    });
    O.results.push(r);
    if (O.step === 3) { drawSheet(true); const c = ob.querySelector('[data-ob="next"]'); if (c) c.focus({ preventScroll: true }); }
    stage();
    announce(`Done. ${receipt(r)}`);
    document.dispatchEvent(new CustomEvent('ob-imported'));   // more/moments-more.js: the waterline settles
  }
  function receipt(r) {
    const bits = [];
    if (r.tabs) bits.push(`${fmt(r.tabs)} tabs in your first space`);
    if (r.bookmarks) bits.push(`${fmt(r.bookmarks)} bookmarks in Library`);
    if (r.history) bits.push(`${fmt(r.history)} pages of history`);
    if (typeof r.passwords === 'number' && r.passwords) bits.push(`${fmt(r.passwords)} passwords`);
    return bits.length ? bits.join(', ') + '.' : 'Nothing came over.';
  }
  function rowStatus(k, r, s) {
    const n = s.counts[k] || 0;
    if (k === 'passwords') return r.state === 'done' ? `${fmt(n)} saved` : r.state === 'denied' ? 'Your Mac said no' : r.state === 'ask' ? 'Waiting for you' : 'Waiting for your Mac';
    if (r.state === 'access') return 'Needs permission';
    if (r.state === 'done') return fmt(n);
    return `${fmt(Math.round(n * r.p))} of ${fmt(n)}`;
  }
  function updateRows() {
    const s = SOURCES.find(x => x.id === O.imp.src); if (!s || !ob) return;
    Object.entries(O.imp.rows).forEach(([k, r]) => {
      const row = ob.querySelector(`.ob-item[data-row="${k}"]`); if (!row) return;
      const bar = row.querySelector('.ob-bar i'), cnt = row.querySelector('.cnt'), pb = row.querySelector('.ob-bar'), pct = r.state === 'done' ? 100 : r.p * 100;
      if (bar) bar.style.width = pct.toFixed(1) + '%';
      if (pb) pb.setAttribute('aria-valuenow', Math.round(pct));
      if (cnt) cnt.textContent = rowStatus(k, r, s);
      row.classList.toggle('done', r.state === 'done');
    });
  }

  /* ---------- the card for each step ---------- */
  const ink = () => `<svg class="ob-ink" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100"><g filter="url(#nib)"><path pathLength="1" d="M1.2 1.6 C30 .8 70 1.9 98.6 1.1 C99.2 30 98.4 70 98.9 98.6 C70 99.3 30 98.2 1.4 98.9 C.8 70 1.7 30 1.2 1.6 Z" vector-effect="non-scaling-stroke"></path></g></svg>`;
  const progress = (n, what) => `<p class="ob-step mono"><span>${n} of 4</span> · ${what}</p>`;
  const capIn = () => `<p class="ob-cap-in mono" aria-hidden="true">${O.cap}</p>`;
  const radio = (group, v, on, inner, cls, first) => `<button type="button" role="radio" aria-checked="${on}" tabindex="${on || first ? 0 : -1}" class="${cls}${on ? ' on' : ''}" data-ob="${group}" data-v="${v}">${inner}</button>`;
  const foot = (left, right) => `<div class="ob-foot"><div class="ob-foot-l">${left}</div><div class="ob-foot-r">${right}</div></div>`;
  const nextLabel = () => O.returnTo != null ? 'Back to the summary' : 'Continue';
  /* Step 3 (K1): before a choice, “Not now” is a quiet button beside Back; a choice brings the filled Continue. */
  const foot3 = () => O.answers || O.returnTo != null
    ? foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button>`, `<button type="button" class="ob-cta" data-ob="next">${nextLabel()}</button>`)
    : foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button><button type="button" class="ob-quiet" data-ob="next" title="Chat stays off. Turn it on later in Settings › Chat.">Not now</button>`, '');
  function sheet() {
    const s = O.step;
    if (s === 0) return `<div class="ob-hero" data-k="0">
      <p class="ob-mark"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><g stroke-width="2.4" stroke-linecap="round"><path d="M22 12.5A7.5 7.5 0 0 0 14.15 11.79" stroke="#3ECFB2"/><path d="M14.15 11.79A7.5 7.5 0 0 0 10 18.5" stroke="#FFC945"/><path d="M10 18.5A7.5 7.5 0 0 0 14.15 25.21" stroke="#FF6B4A"/><path d="M14.15 25.21A7.5 7.5 0 0 0 22 24.5" stroke="#8B5CF6"/><path d="M22 4v23" stroke="#33291F"/></g></svg>dunton</p>
      <h1 class="ob-h1" id="ob-title"><span>Tabs drift.</span><span>Work stays.</span></h1>
      <p class="ob-lead">A browser for work that lasts weeks. Tabs come and go. What you keep stays, in a space: one for each thing you work on.</p>
      <p class="ob-key">In the picture, the paper boats are tabs, the houses are what you keep, and the lighthouse is Chat: it answers from what you keep.</p>
      <div class="ob-acts"><button type="button" class="ob-cta" data-ob="next">Begin <span aria-hidden="true">→</span></button>
        <span class="ob-skipwrap"><button type="button" class="ob-quiet" data-ob="skip">Skip the setup</button><small>Uses the Tab strip and brings nothing over. Change either later.</small></span></div>
      ${capIn()}</div>`;
    if (s === 1) return `<div class="ob-sheet" data-k="1" role="group" aria-labelledby="ob-title">${ink()}
      ${progress(1, 'Your window')}
      <h2 id="ob-title">How should your window look?</h2>
      <p class="ob-p">Choose where your tabs and the address go. Point at a layout to see it on the water; choose one to keep it.</p>
      <div class="ob-lays" role="radiogroup" aria-label="Layout">${LAYOUT_CARDS.map(c => radio('layout', c.id, O.layout === c.id, `<span class="mini mini-${c.id}"><i></i><i></i><i></i></span><b>${c.name}</b><small>${c.like}</small>`, 'ob-lay')).join('')}</div>
      <p class="ob-fine">Your starting layout. Any space can pick its own later, and the ··· menu changes it any time.</p>
      ${capIn()}
      ${foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button>`, `<button type="button" class="ob-cta" data-ob="next">${nextLabel()}</button>`)}</div>`;
    if (s === 2) return `<div class="ob-sheet ob-wide" data-k="2" role="group" aria-labelledby="ob-title">${ink()}
      ${progress(2, 'Your windows')}
      <h2 id="ob-title">How do you like your windows?</h2>
      <p class="ob-p">You move between spaces with a swipe. Choose how windows hold them. Point at a picture to see it move.</p>
      <div class="ob-wins" role="radiogroup" aria-label="Windows">${WINDOWS.map(w => radio('windows', w.id, O.windows === w.id, `<span class="obw-art" aria-hidden="true">${winScene(w.id)}</span><b>${w.name}</b><small>${w.cap}</small>`, 'ob-wc')).join('')}</div>
      <p class="ob-fine">For every Profile. Change it any time in Settings › Moving between spaces.</p>
      ${capIn()}
      ${foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button>`, `<button type="button" class="ob-cta" data-ob="next">${nextLabel()}</button>`)}</div>`;
    if (s === 3) {
      const imp = O.imp, running = imp.status === 'running', done = imp.status === 'done', sc = running || done ? SOURCES.find(x => x.id === imp.src) : src();
      const rows = ITEMS.map(it => {
        const on = O.items[it.k], n = sc.counts[it.k] || 0, r = imp.rows[it.k];
        if (running || done) {
          if (!r) return '';
          let extra = '';
          if (r.state === 'ask') extra = `<span class="ob-macask" role="alertdialog" aria-label="Your Mac asks"><b>macOS</b> Dunton wants to read the passwords ${sc.name} saved in your keychain.<span class="row"><button type="button" class="ob-mbtn" data-ob="pw" data-v="deny">Don’t allow</button><button type="button" class="ob-mbtn primary" data-ob="pw" data-v="allow">Allow</button></span></span>`;
          if (r.state === 'access' && Object.entries(imp.rows).find(([, x]) => x.state === 'access')[0] === it.k) extra = `<span class="ob-macask warn">Dunton needs permission to read Safari. In System Settings › Privacy &amp; Security › Full Disk Access, turn on Dunton.<span class="row"><button type="button" class="ob-mbtn" data-ob="privacy">Open Privacy settings</button><button type="button" class="ob-mbtn primary" data-ob="retry" data-v="${it.k}">Try again</button></span></span>`;
          const pct = r.state === 'done' ? 100 : r.p * 100;
          return `<div class="ob-item on locked${r.state === 'done' ? ' done' : ''}" data-row="${it.k}"><span class="box" aria-hidden="true"></span>
            <span class="two"><b>${it.name}</b>${it.k === 'passwords' ? '' : `<span class="ob-bar" role="progressbar" aria-label="${it.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct.toFixed(1)}%"></i></span>`}</span>
            <span class="cnt mono">${rowStatus(it.k, r, sc)}</span>${extra}</div>`;
        }
        return `<label class="ob-item${on ? ' on' : ''}" data-row="${it.k}"><input type="checkbox" data-ob="item" data-v="${it.k}" ${on ? 'checked' : ''}><span class="box" aria-hidden="true"></span>
          <span class="two"><b>${it.name}</b><small>${it.note(n)}</small></span></label>`;
      }).join('');
      const last = O.results[O.results.length - 1];
      const anyTicked = Object.values(O.items).some(Boolean);
      return `<div class="ob-sheet" data-k="3" role="group" aria-labelledby="ob-title">${ink()}
        ${progress(3, 'Bring your things')}
        <h2 id="ob-title">${done ? 'Your things are here.' : running ? `Bringing them over from ${sc.name}.` : 'Bring your things over.'}</h2>
        <p class="ob-p">${done ? (last ? receipt(last) : '') : running ? 'You can go on. It keeps coming over while you choose the rest.' : 'From one browser, once. Nothing is sent anywhere; it all stays on this Mac.'}</p>
        ${running || done ? '' : `<div class="ob-srcs" role="radiogroup" aria-label="Bring from">${SOURCES.map(x => radio('source', x.id, O.source === x.id, `<span class="tile" style="background:${x.tile}">${x.name[0]}</span><span class="two"><b>${x.name}</b><small>${x.sub}</small></span>`, 'ob-src')).join('')}</div>`}
        <div class="ob-items">${rows}</div>
        ${done && last && last.failed.length ? `<p class="ob-fine">Not brought over: ${last.failed.join(', ')}. Try again any time from Settings › Bring things over.</p>` : ''}
        ${capIn()}
        ${done ? foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button><button type="button" class="ob-quiet" data-ob="again">Bring from another browser too</button>`, `<button type="button" class="ob-cta" data-ob="next">${nextLabel()}</button>`)
          : running ? foot(`<span class="ob-fine" style="margin:0">Still coming over.</span>`, `<button type="button" class="ob-cta" data-ob="next">${nextLabel()}</button>`)
          : foot(`<button type="button" class="ob-quiet" data-ob="back">Back</button><span class="ob-skipwrap"><button type="button" class="ob-quiet" data-ob="fresh">Bring nothing</button><small>You can bring things over later from Settings.</small></span>`, `<button type="button" class="ob-cta" data-ob="import" ${anyTicked ? '' : 'disabled aria-describedby="ob-why"'}>Bring over</button>${anyTicked ? '' : '<small id="ob-why" class="ob-why">Tick one, or bring nothing.</small>'}`)}</div>`;
    }
    if (s === 4) return `<div class="ob-sheet" data-k="4" role="group" aria-labelledby="ob-title">${ink()}
      ${progress(4, 'Chat')}
      <h2 id="ob-title">Chat, for your Personal Profile.</h2>
      <p class="ob-p">Chat with a space, and Dunton answers from what that space keeps, nothing else. It can also sum a space up, or tidy a messy page for reading. Choose where that thinking happens.</p>
      <div class="ob-ans" role="radiogroup" aria-label="Chat">${ANSWERS.map((a, i) => radio('answers', a.id, O.answers === a.id, `<span class="dot" aria-hidden="true"></span><span class="two"><b>${a.name}${a.tag ? ` <em>${a.tag}</em>` : ''}</b><small>${a.note}</small></span>`, 'ob-an', !O.answers && i === 0)).join('')}</div>
      <button type="button" class="ob-quiet ob-ex" data-ob="example" aria-expanded="${O.example}">${O.example ? 'Hide the example' : 'See an example'}</button>
      ${O.example ? `<div class="ob-example"><p class="q">Which lighthouses still use their first lens?</p><p>Cordouan still turns its first-order lens, fitted in 1823. <span class="cite">1</span></p><p class="src"><span class="cite">1</span> Cordouan lighthouse — a page you kept in this space</p></div>` : ''}
      <p class="ob-fine"><b>Personal</b> is the Profile you are in now: your own sign-ins, history and spaces. A new Profile asks again. Change this any time in Settings › Chat.</p>
      ${capIn()}
      ${foot3()}</div>`;
    // dusk: the summary
    const lay = LAYOUT_CARDS.find(x => x.id === O.layout), wn = WINDOWS.find(x => x.id === O.windows) || WINDOWS[0], an = ANSWERS.find(x => x.id === O.answers);
    const res = O.results;
    const brought = O.imp.status === 'running' ? `Still coming over from ${O.imp.from}.` : res.length ? res.map(r => `${r.from}: ${receipt(r)}`).join(' ') : 'Nothing. You can bring things over later from Settings.';
    const row = (label, value, step) => `<div><span class="mono">${label}</span><b>${value}</b><button type="button" class="ob-change" data-ob="goto" data-v="${step}" aria-label="Change ${label}">Change</button></div>`;
    return `<div class="ob-hero ob-end" data-k="5">
      <h1 class="ob-h1 light" id="ob-title"><span>Let the tabs go.</span><span>Keep the work.</span></h1>
      <div class="ob-sum">
        ${row('Window', lay.name, 1)}${row('Windows', wn.name, 2)}${row('Brought over', brought, 3)}${row('Chat · Personal', an ? an.name : 'Off', 4)}
        <p class="ob-fore">In the browser, Reading view and Glance (hold a link to open it on top) offer themselves once, where they help. You can say no on the spot.</p>
      </div>
      <div class="ob-acts"><button type="button" class="ob-cta light" data-ob="finish">Open Dunton <span aria-hidden="true">→</span></button></div>
      ${capIn()}</div>`;
  }

  /* ---------- captions: what the picture is doing ---------- */
  function captionText() {
    const s = O.step;
    if (s === 0) return O.demo === 'docked' ? 'Fig. 1 — A tab came in. You kept its page in your space.' : O.demo === 'left' ? 'Fig. 1 — The tab drifted off. The page stayed, and its window is still lit.' : 'Fig. 1 — 07:30, morning in the harbour. The paper boats are tabs. The houses are what you keep.';
    if (s === 1) return 'Fig. 2 — 10:40. The window on the water is yours. Point at a layout to try it.';
    if (s === 2) return 'Fig. 3 — 11:50. Each space is a window on the water. Point at a picture to see how they move.';
    if (s === 3) return O.imp.status === 'done' ? (O.results.some(r => r.tabs) ? 'Fig. 4 — 13:30. Your tabs docked at your first space.' : 'Fig. 4 — 13:30. Everything you brought is in the harbour.') : O.imp.status === 'running' ? 'Fig. 4 — 13:30. Your tabs are sailing in.' : 'Fig. 4 — 13:30. What you bring over comes in by boat.';
    if (s === 4) {
      if (O.lamp.turning) return 'Fig. 5 — 18:10. The lamp turns once.';
      if (O.answers && O.answers !== 'off') return 'Fig. 5 — 18:10. The light rests on your space. It reads what the space keeps, not the boats going past.';
      if (O.answers === 'off') return 'Fig. 5 — 18:10. The lamp stays dark. You can light it later in Settings › Chat.';
      return 'Fig. 5 — 18:10, golden hour. The lighthouse is Chat. Choose below, or turn the lamp by hand.';
    }
    return 'Fig. 6 — 20:40, dusk. The lights come on. The harbour’s boats go; yours stay moored at your space.';
  }
  function caption() {
    if (!ob || !O) return;
    const t = captionText(); if (t === O.cap) return;
    O.cap = t;
    const c = ob.querySelector('.ob-cap'); if (c) c.textContent = t;
    ob.querySelectorAll('.ob-cap-in').forEach(x => { x.textContent = t; });
  }
  function announce(t) { const a = ob && ob.querySelector('.ob-live'); if (a) { a.textContent = ''; setTimeout(() => { a.textContent = t; }, 30); } }

  /* ---------- drawing ---------- */
  function stage() {
    const s = O.step;
    ob.dataset.hour = s;
    Object.keys(SKIES).forEach(k => { parts['sky-' + k].style.opacity = k === STEP_SKY[s] ? 1 : 0; });
    parts.tintG.style.opacity = s === 4 ? 1 : 0;
    parts.tintD.style.opacity = s === 5 ? 1 : 0;
    const [k, x, y] = CAMERA[s];
    ob.querySelector('.ob-cam').style.transform = `translate(${x}%, ${y}%) scale(${k})`;
    parts.handle.setAttribute('tabindex', s === 4 ? '0' : '-1');
    parts.handle.classList.toggle('live', s === 4);
    const lampOnNow = O.answers && O.answers !== 'off';
    if (s === 4) { if (lampOnNow && O.lamp.rested) turnTo(restAngle(), { instant: true }); else if (!lampOnNow) lampOff(); }
    else if (s === 5) { if (lampOnNow) turnTo(restAngle(), { instant: true }); else lampOff(); }
    else lampOff();
    const docked = O.results.some(r => r.tabs);
    parts.tag.setAttribute('opacity', (s === 5 || (s === 3 && docked)) ? 1 : 0);
    parts.glowWin.setAttribute('opacity', (s === 0 && O.demoDone) || s >= 3 ? 1 : 0);
    if (s === 5) {
      paintDusk(O.results.some(r => r.bookmarks) ? 1 : .35);
      parts.dusk.style.opacity = 1;
      // light first, then the harbour's own boats drift; yours stay moored
      boats.forEach((b, i) => { if (!b.imported && !b.demo && !b.leave) b.leave = { t0: performance.now() + (reduce ? 0 : 2400) + i * 90, dur: 3000 }; });
    } else {
      parts.dusk.style.opacity = 0;
      boats.forEach(b => { if (!b.demo) b.leave = null; });
    }
  }
  /* Redraw the card. Focus survives: the control with the same action and value is focused again. */
  function drawSheet(animate) {
    const holder = ob.querySelector('.ob-ui'), a = document.activeElement;
    const key = a && holder.contains(a) && a.dataset ? [a.dataset.ob, a.dataset.v] : null;
    holder.innerHTML = sheet() + (O.step === 1 ? ghostHTML() : '');
    if (!animate) holder.querySelectorAll('[data-k]').forEach(n => n.classList.add('still'));
    if (O.step === 1) placeGhost();
    if (key && key[0]) { const el = holder.querySelector(`[data-ob="${key[0]}"]` + (key[1] ? `[data-v="${key[1]}"]` : '')); if (el) el.focus({ preventScroll: true }); }
    ob.setAttribute('aria-labelledby', 'ob-title');
    O.cap = ''; caption();
  }
  function go(step) {
    clearDemo();
    O.step = Math.max(0, Math.min(5, step));
    stage(); drawSheet(true);
    if (O.step === 0) { const b = ob.querySelector('[data-ob="next"]'); if (b) setTimeout(() => b.focus({ preventScroll: true }), 60); }
    else { const h = ob.querySelector('#ob-title'); if (h) { h.setAttribute('tabindex', '-1'); setTimeout(() => h.focus({ preventScroll: true }), 60); } }
    if (O.step === 0 && !O.demoDone) playDemo();
  }

  /* ---------- the welcome demo: a tab comes in, its page is kept, the tab drifts off ---------- */
  function clearDemo() {
    demoTimers.forEach(clearTimeout); demoTimers = [];
    boats.filter(b => b.demo).forEach(b => b.el.remove()); boats = boats.filter(b => !b.demo);
    if (O && O.demo && !O.demoDone) { O.demoDone = true; } // leaving mid-demo counts as seen
  }
  function playDemo() {
    const hz = parts.house;
    if (reduce) { O.demoDone = true; parts.glowWin.setAttribute('opacity', 1); return; }
    demoTimers.push(setTimeout(() => {
      O.demo = 'sailing';
      const b = addBoat(hz.cx - 40, 852, 1.05, 'coral', 0, { x: -140, y: 820, dur: 3200 });
      b.demo = true;
      b.onArrive = () => {
        O.demo = 'docked'; caption();
        parts.glowWin.setAttribute('opacity', 1);
        demoTimers.push(setTimeout(() => {
          b.leave = { t0: performance.now(), dur: 3600 };
          demoTimers.push(setTimeout(() => { O.demo = 'left'; O.demoDone = true; caption(); b.el.remove(); boats = boats.filter(x => x !== b); }, 3600));
        }, 1500));
      };
    }, 1900));
  }

  /* ---------- keys: roving focus in choice groups, Esc = Back ---------- */
  function onKey(e) {
    if (O.closing) return;
    if (e.key === 'Escape') { if (O.step > 0) { e.preventDefault(); back(); } return; }
    const r = e.target.closest && e.target.closest('[role="radio"]');
    if (r && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const all = [...r.parentElement.querySelectorAll('[role="radio"]')], i = all.indexOf(r), d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      const nx = all[(i + d + all.length) % all.length]; nx.click(); const again = ob.querySelector(`[data-ob="${nx.dataset.ob}"][data-v="${nx.dataset.v}"]`); if (again) again.focus();
      return;
    }
    if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'INPUT') { const n = ob.querySelector('[data-ob="next"]:not([disabled])'); if (n) n.click(); }
  }
  function select(group, v) {
    ob.querySelectorAll(`[data-ob="${group}"]`).forEach(x => { const on = x.dataset.v === v; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
  }

  /* ---------- actions ---------- */
  function back() {
    if (O.returnTo != null) { const r = O.returnTo; O.returnTo = null; go(r); return; }
    go(O.step - 1);
  }
  function next() {
    if (O.returnTo != null) { const r = O.returnTo; O.returnTo = null; go(r); return; }
    go(O.step + 1);
  }
  function onClick(e) {
    if (O.closing) return;
    const b = e.target.closest('[data-ob]'); if (!b || b.disabled) return;
    const a = b.dataset.ob, v = b.dataset.v;
    if (a === 'item') return; // handled by change
    if (a === 'next') next();
    else if (a === 'back') back();
    else if (a === 'skip') { O.items = { bookmarks: false, history: false, tabs: false, passwords: false }; go(4); }
    else if (a === 'layout') { O.layout = v; O.preview = null; select('layout', v); placeGhost(); }
    else if (a === 'source') { O.source = v; drawSheet(); }
    else if (a === 'import') { startImport(); drawSheet(); }
    else if (a === 'fresh') go(4);
    else if (a === 'again') { O.imp = { status: 'idle', rows: {}, t0: 0 }; drawSheet(); }
    else if (a === 'pw') { const r = O.imp.rows.passwords; r.state = v === 'allow' ? 'done' : 'denied'; r.p = 1; drawSheet(); if (Object.values(O.imp.rows).every(x => TERMINAL.includes(x.state))) finishImport(); else tickImport(); }
    else if (a === 'privacy') announce('In the real app this opens System Settings at Full Disk Access. Turn on Dunton, then press Try again.');
    else if (a === 'retry') { Object.values(O.imp.rows).forEach(r => { if (r.state === 'access') { r.state = 'run'; r.granted = true; } }); O.imp.t0 = performance.now() - 700; drawSheet(); tickImport(); }
    else if (a === 'answers') { const was = O.answers; O.answers = v; select('answers', v); updateFoot(); if (v === 'off') lampOff(); else if (!was || was === 'off' || !O.lamp.rested) turnTo(restAngle(), { spin: true }); caption(); }
    else if (a === 'example') { O.example = !O.example; drawSheet(); }
    else if (a === 'goto') { O.returnTo = 5; go(+v); }
    else if (a === 'windows') { O.windows = v; select('windows', v); }
    else if (a === 'finish') finish();
  }
  function updateFoot() {
    const f = ob.querySelector('.ob-sheet[data-k="4"] .ob-foot'); if (f) f.outerHTML = foot3();
  }
  function finish() {
    O.closing = true;
    const sum = { bookmarks: 0, tabs: 0, history: 0 };
    O.results.forEach(x => { sum.bookmarks += x.bookmarks; sum.tabs += x.tabs; sum.history += x.history; });
    const imported = O.results.length ? { from: O.results.map(x => x.from).join(' and '), ...sum } : null;
    const sp = document.getElementById('spacebtn'), win = document.getElementById('win').getBoundingClientRect();
    let target = null;
    if (sp) { const q = sp.getBoundingClientRect(); target = [q.left + q.width / 2, q.top + q.height / 2]; }
    // The browser behind takes the choices first, so the circle closes on the space button where it will be.
    if (window.Place.setWindows) window.Place.setWindows(O.windows);
    window.Place.apply({ layout: O.layout, answers: O.answers || 'off', imported });
    const sp2 = document.getElementById('spacebtn'); if (sp2) { const q = sp2.getBoundingClientRect(); target = [q.left + q.width / 2, q.top + q.height / 2]; }
    if (target) { ob.style.setProperty('--cx', (target[0] - win.left) + 'px'); ob.style.setProperty('--cy', (target[1] - win.top) + 'px'); }
    const closeNow = () => { ob.classList.add('closing'); setTimeout(close, reduce ? 0 : 1300); };
    // the light finds your space button, then the harbour closes into it
    if (target && O.answers && O.answers !== 'off' && !reduce) {
      const m = parts.lamp.getScreenCTM(), pt = parts.lamp.createSVGPoint(); pt.x = target[0]; pt.y = target[1]; const q = pt.matrixTransform(m.inverse());
      let to = angleTo(q.x, q.y); const fromA = O.lamp.angle == null ? restAngle() : O.lamp.angle;
      while (to - fromA > 180) to -= 360; while (fromA - to > 180) to += 360;
      turnTo(to, { dur: 700, done: () => setTimeout(closeNow, 150) });
    } else closeNow();
  }
  function close() {
    if (!ob) return;
    ob.hidden = true; ob.classList.remove('closing'); cancelAnimationFrame(raf); raf = 0; clearInterval(importTimer); clearDemo();
    const frame = document.getElementById('frame'); if (frame) frame.inert = false;
    window.Place.render();
    const sp = document.getElementById('spacebtn'); if (sp) sp.focus({ preventScroll: true });
  }

  /* ---------- open ---------- */
  function build() {
    ob = document.getElementById('ob');
    const tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
      "<feTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='5' seed='4' stitchTiles='stitch' result='n'/>" +
      "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='2.4' result='l'><feDistantLight azimuth='225' elevation='62'/></feDiffuseLighting>" +
      "<feComponentTransfer><feFuncR type='linear' slope='.42' intercept='.62'/><feFuncG type='linear' slope='.42' intercept='.61'/><feFuncB type='linear' slope='.42' intercept='.59'/></feComponentTransfer>" +
      "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
    document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');
    ob.setAttribute('role', 'dialog'); ob.setAttribute('aria-modal', 'true');
    ob.innerHTML = `<div class="ob-art"><div class="ob-cam"></div><div class="ob-paper"></div></div><div class="ob-ui"></div><p class="ob-cap mono" aria-hidden="true"></p><p class="ob-live" role="status" aria-live="polite"></p>`;
    O = freshState();
    paint();
    ob.addEventListener('click', onClick);
    ob.addEventListener('keydown', onKey);
    ob.addEventListener('pointermove', onPointerMove);
    ob.addEventListener('change', e => { const t = e.target; if (t.dataset.ob === 'item') { O.items[t.dataset.v] = t.checked; drawSheet(); } });
    // point at a layout to try it on the water; leave to go back to your pick
    ob.addEventListener('pointerover', e => { const c = e.target.closest('.ob-lay'); if (c && O.step === 1 && O.preview !== c.dataset.v) { O.preview = c.dataset.v; placeGhost(); } });
    ob.addEventListener('pointerout', e => { const c = e.target.closest('.ob-lay'); if (c && !c.contains(e.relatedTarget) && O.step === 1) { O.preview = null; placeGhost(); } });
    ob.addEventListener('focusin', e => { const c = e.target.closest('.ob-lay'); if (c && O.step === 1) { O.preview = c.dataset.v; placeGhost(); } });
  }
  function open() {
    if (!ob) build();
    O = freshState();
    boats.filter(b => b.imported || b.demo).forEach(b => b.el.remove());
    boats = boats.filter(b => !b.imported && !b.demo);
    boats.forEach(b => { b.leave = null; b.from = null; });
    wind.base = .08;
    const frame = document.getElementById('frame'); if (frame) frame.inert = true;
    ob.hidden = false; ob.classList.remove('closing', 'arrive'); void ob.offsetWidth; ob.classList.add('arrive');
    go(0);
    if (!raf) raf = requestAnimationFrame(loop);
  }

  /* openAt(n): the guide reopens the onboarding at one step (2: windows). */
  window.Onboarding = { open, close, isOpen: () => !!ob && !ob.hidden, openAt: n => { open(); go(n); } };
})();
