/* ================= the page ================= */
function $(id){ return document.getElementById(id); }
var EDGE = 56;

/* ---------- paper: a smooth cartridge tile under the gouache, made once ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.05' numOctaves='4' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='1.6' result='l'><feDistantLight azimuth='225' elevation='64'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.36' intercept='.67'/><feFuncG type='linear' slope='.36' intercept='.66'/><feFuncB type='linear' slope='.36' intercept='.64'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

/* Fit a picture to its box. R = [x, y, w, h] is the part of the drawing that must show; the box's extra width or
   height is added on the side ax / ay names (0 = right or below, 1 = left or above). Every layer shares the viewBox. */
function fitVB(box, R, ax, ay){
  var W = Math.max(1, box.clientWidth), H = Math.max(1, box.clientHeight), a = W / H, x = R[0], y = R[1], w = R[2], h = R[3];
  if (a > w / h){ var w2 = h * a; x -= (w2 - w) * ax; w = w2; } else { var h2 = w / a; y -= (h2 - h) * ay; h = h2; }
  var vb = [x, y, w, h].map(fx).join(' ');
  box.querySelectorAll('svg.layer').forEach(function(s){ s.setAttribute('viewBox', vb); });
}

/* ---------- dry-brush edges: a loaded brush dragged across the width runs out in streaks, the paper showing between ---------- */
function taper(x0, x1, y, h){ var q = (x1 - x0) * .22; return 'M' + fx(x0) + ' ' + fx(y) + 'C' + fx(x0 + q) + ' ' + fx(y - h) + ' ' + fx(x1 - q) + ' ' + fx(y - h * .8) + ' ' + fx(x1) + ' ' + fx(y) + 'C' + fx(x1 - q) + ' ' + fx(y + h * .7) + ' ' + fx(x0 + q) + ' ' + fx(y + h) + ' ' + fx(x0) + ' ' + fx(y) + 'Z'; }
/* the solid paint ends on a wobbly line at y0; past it (dir +1 = downwards, -1 = upwards) the bristles thin out over depth px */
function bristles(r, W, y0, depth, dir){
  var pts = wobble(r, -20, W + 20, y0, 2.5, 40), d = '';
  for (var i = 0; i < 9; i++){
    var t = (i + .6) / 9, yy = y0 + dir * depth * t, th = 3.4 - 2.4 * t, cover = .95 - .8 * t, x = -20 + r() * 30;
    while (x < W + 20){
      var len = 24 + r() * (60 + 280 * cover), gap = 3 + r() * (10 + 80 * (1 - cover));
      if (r() < cover + .1) d += taper(x, Math.min(W + 30, x + len), yy + (r() - .5) * 2.4, th * (.6 + r() * .8));
      x += len + gap;
    }
  }
  return {line:pts, streaks:d};
}
function maskUrl(W, H, solid, streaks){
  return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none'><path d='" + solid + "' fill='#000'/><path d='" + streaks + "' fill='#000'/></svg>") + '")';
}
function bottomMask(W, seed, y0){ var b = bristles(rng(seed), W, y0, EDGE - y0 - 6, 1); return maskUrl(W, EDGE, curve(b.line) + 'L' + (W + 40) + ' -4L-40 -4Z', b.streaks); }
function topMask(W, seed, y0){ var b = bristles(rng(seed), W, y0, y0 - 6, -1); return maskUrl(W, EDGE, curve(b.line) + 'L' + (W + 40) + ' ' + (EDGE + 4) + 'L-40 ' + (EDGE + 4) + 'Z', b.streaks); }
function heroEdge(){ var a = heroArt, W = Math.max(1, Math.round(a.clientWidth)); a.style.setProperty('--em', bottomMask(W, 300, 14)); a.classList.add('masked'); }
function bandEdge(a, seed, topY, botY){ var W = Math.max(1, Math.round(a.clientWidth)); a.style.setProperty('--emt', topMask(W, seed, topY)); a.style.setProperty('--emb', bottomMask(W, seed + 1, botY)); }
function planeEdge(p, seed){ /* the Questions plane: one solid coat, dragged on with a dry brush at its top and bottom */
  var W = Math.round(p.clientWidth), H = Math.round(p.clientHeight); if (W < 8 || H < 8) return;
  var r = rng(seed), t = bristles(r, W, 34, 28, -1), b = bristles(r, W, H - 34, 28, 1), bl = b.line.slice().reverse();
  p.style.setProperty('--vm', maskUrl(W, H, curve(t.line) + 'L' + fx(bl[0][0]) + ' ' + fx(bl[0][1]) + through(bl) + 'Z', t.streaks + b.streaks)); p.classList.add('vig');
}

/* ================= 1. hero: the pantry in spring, full screen, gently alive ================= */
var hero = $('hero'), heroArt = hero.querySelector(':scope > .art');
var HL = {paint:$('paint'), light:$('light'), shelf:$('shelfS'), table:$('tableS'), steam:$('steamS')};
var HP = null, tall = null;
function buildHero(t){
  tall = t;
  Object.keys(HL).forEach(function(k){ clear(HL[k]); });
  HP = pantryHero(HL, t ? HERO_TALL : HERO_WIDE);
  HP.spec = t ? HERO_TALL : HERO_WIDE;
}

/* ---------- the one number: the season, spring (0) to winter (1) ---------- */
var MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January'];
var dial = $('dial'), out = $('dialOut');
var target = 0, cur = 0, raf = 0, live = true;
function apply(){
  var s = cur;
  if (HP.skies) HP.skies.forEach(function(g, i){ if (i) g.setAttribute('opacity', clamp01((s - (i - 1) / 3) * 3).toFixed(3)); });
  if (HP.leaves) HP.leaves.forEach(function(g, i){ g.setAttribute('opacity', clamp01(1 - Math.abs(s - i / 3) * 3).toFixed(3)); });
  var pc = patchColour(s);
  HP.patch.setAttribute('d', patchPath(HP.spec.patch, s)); HP.patch.setAttribute('fill', pc[0]); HP.patch.setAttribute('fill-opacity', pc[1].toFixed(3));
  HP.glaze.setAttribute('opacity', (.07 * smooth(.4, 1, s)).toFixed(3));
  HP.produce.forEach(function(p){
    var v = 1 - smooth(p.t, p.t + .1, s);
    p.g.setAttribute('transform', tr(p.x, p.y + (1 - v) * 6, p.s * (.78 + .22 * v)));
    p.g.setAttribute('opacity', v.toFixed(3));
    p.g.style.display = v < .01 ? 'none' : '';
  });
  art(s);
  out.textContent = MONTHS[Math.round(s * 9)];
}
function tick(){
  raf = 0;
  cur += (target - cur) * .12;
  if (Math.abs(target - cur) < .002) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(1, Math.max(0, +v));
  if (instant || reduce) { cur = target; apply(); return; }
  if (!raf && live) raf = requestAnimationFrame(tick);
}
dial.addEventListener('input', function(){ setTarget(dial.value); });
/* the hero's three slow loops (the light on the wall, the curtain, the teapot's steam) are CSS; they pause off screen */
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }
}).observe(hero);
hero.addEventListener('animationend', function(e){ if (e.target.id === 'tableS') hero.classList.remove('arrive'); });

/* ---------- drop-in stills: art/pantry-fullhero-*.jpg (hero), art/pantry-delight.jpg, art/pantry-close.jpg replace the code art for their picture ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/' + name + '.jpg'; });
}
function art(w){
  var a = $('artA'), b = $('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - w).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - w).toFixed(3);
  else if (ART.b) b.style.opacity = w.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
var portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
Promise.all(['a','b','a-portrait','b-portrait'].map(function(n){ return probe('pantry-fullhero-' + n); })).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt($('artA'), ART.a);
  if (ART.b) useArt($('artB'), ART.b);
  if (ART.a && ART.b) hero.querySelector('.art').classList.add('has-art');
  if (HP) apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ================= street-scale painting, in pixels, around the live layout ================= */
function pxSvg(svg, W, H){
  clear(svg);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:visible';
}
function rel(e, a){ var A = a.getBoundingClientRect(), B = e.getBoundingClientRect(); return {x:B.left - A.left, y:B.top - A.top, w:B.width, h:B.height, r:B.right - A.left, b:B.bottom - A.top}; }

/* ================= 2. the real window: it stands on a pantry shelf; one small jar beside it ================= */
function drawS2(){
  var win = document.querySelector('#real-thing .win'), fo = $('s2fore'), W = Math.round(win.clientWidth), H = Math.round(win.clientHeight);
  pxSvg(fo, W, H + 120);
  var sh = rel(win.querySelector('.sheet'), win), narrow = W < 600, sy = sh.b + 4;
  var x0 = sh.x - (narrow ? 8 : 40), x1 = sh.r + (narrow ? 8 : 150);
  shelf(fo, x0, x1, sy, narrow ? [] : [sh.x + 70, sh.r - 70]);
  if (!narrow) jar(fo, sh.r + 78, sy + 2, 92, 122, PANTRY[0], {seed:9, tilt:-2});
  shelfLip(fo, x0, x1, sy, 41);
}

/* ================= 3. spot drawings: two in the features (rows 1 and 4), each beside its text ================= */
function spotSvg(svg, W, H, k){ /* drawn in W x H units, shown at k times that, shrinking with its column, in the normal flow */
  clear(svg);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', Math.round(W * k)); svg.setAttribute('height', Math.round(H * k));
  svg.style.maxWidth = '100%'; svg.style.height = 'auto';
}
(function(){ /* No. 01: a jar that keeps (House), and two loose fruits beside it, a tab each */
  var svg = $('spot1');
  spotSvg(svg, 340, 230, .8);
  P(gou(svg), 'M10 214Q170 200 330 214L330 222Q170 230 10 222Z', C.woodL);
  jar(svg, 112, 214, 112, 150, PANTRY[0], {seed:5, tilt:-2});
  tomato(el('g', {transform:tr(222, 214, 1)}, svg));
  plum(el('g', {transform:tr(292, 214, .9) + ' rotate(14)'}, svg));
})();
(function(){ /* No. 04: a jar with a brown paper tag tied to its neck: its receipt */
  var svg = $('spot4');
  spotSvg(svg, 240, 304, .66);
  P(gou(svg), 'M10 290Q120 280 230 290L230 298Q120 306 10 298Z', C.woodL);
  jar(svg, 96, 290, 128, 176, PANTRY[1], {seed:7, tilt:1.5});
  var tg = el('g', {transform:'translate(184 196) rotate(8)'}, svg), b = gou(tg);
  P(b, 'M-26 -30L18 -30L30 -18L30 52L-26 52Z', '#E2BE84');
  P(b, circ(16, -16, 4), C.cream);
  var k = inkGroup(tg); line(k, 'M-16 -8h32M-16 4h26M-16 16h34M-16 28h18', 1.3, .7); line(k, 'M-26 -30L18 -30L30 -18L30 52L-26 52Z', 1, .5);
  line(inkGroup(svg), 'M150 140Q170 150 196 168', 1.4, .75);
})();

/* ================= 4. the delight: a full-bleed band, the jam pot and one jar still open ================= */
var stove = $('stove'), stoveBox = $('stoveArt').parentElement, stoveTall = null;
function buildStove(t){ stoveTall = t; clear($('stoveArt')); clear($('stoveSteam')); pantryStove({art:$('stoveArt'), steam:$('stoveSteam')}, t ? STOVE_TALL : STOVE_WIDE); }

/* ================= 6. closing: a full-bleed band, the end state: a winter evening, the shelf full, the lamp lit ================= */
var duskBox = $('closeArt').parentElement, closeTall = null;
function buildClose(t){ closeTall = t; clear($('closeArt')); pantryClose({art:$('closeArt')}, t ? CLOSE_TALL : CLOSE_WIDE); }

/* The hero fills the screen; on a tall phone screen it is re-composed (copy above, three jars and the table below).
   The bands keep their title on the plain wall: wide, the extra width goes to the wall on the left; tall, the picture sits at the bottom. */
function fitBottom(box, x0, w){ var W = Math.max(1, box.clientWidth), H = Math.max(1, box.clientHeight), h = w * H / W;
  box.querySelectorAll('svg.layer').forEach(function(s){ s.setAttribute('viewBox', [x0, 1000 - h, w, h].map(fx).join(' ')); }); }
function frame(){
  var t = hero.clientWidth / hero.clientHeight < .8;
  if (t !== tall) buildHero(t);
  heroEdge();
  var st = stoveBox.clientWidth / Math.max(1, stoveBox.clientHeight) < .9;
  if (st !== stoveTall) buildStove(st);
  if (st) fitBottom(stoveBox, 500, 600); else fitVB(stoveBox, [0, 0, 1600, 1000], 1, .5);
  bandEdge(stoveBox, 202, 40, 16);
  var ct = duskBox.clientWidth / Math.max(1, duskBox.clientHeight) < .9;
  if (ct !== closeTall) buildClose(ct);
  if (ct) fitBottom(duskBox, 500, 600); else fitVB(duskBox, [40, 0, 1600, 1000], 1, .5);
  bandEdge(duskBox, 203, 40, 16);
  apply();
}

/* ---------- sheets: a quick ink frame, corners overshooting; crops of the real browser ---------- */
function inkFrame(sheet){
  var svg = sheet.querySelector(':scope > .sheet-ink'); if (!svg) return;
  var w = sheet.clientWidth + 24, h = sheet.clientHeight + 24, o = 12, e = 9;
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.querySelector('.ink-path').setAttribute('d',
    'M ' + (o - e) + ' ' + (o + 1) + ' L ' + (w - o + e) + ' ' + (o - 1) +
    ' M ' + (w - o) + ' ' + (o - e) + ' L ' + (w - o + 1) + ' ' + (h - o + e) +
    ' M ' + (w - o + e) + ' ' + (h - o) + ' L ' + (o - e) + ' ' + (h - o + 1) +
    ' M ' + (o + 1) + ' ' + (h - o + e) + ' L ' + (o - 1) + ' ' + (o - e));
}
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
var layoutT = 0;
function doLayout(){
  placeCrops();
  document.querySelectorAll('.sheet').forEach(inkFrame);
  drawS2();
  planeEdge(document.querySelector('#faq .plane'), 401);
  frame();
}
function layout(){ clearTimeout(layoutT); layoutT = setTimeout(doLayout, 90); }
window.__placeSheet = layout;
addEventListener('resize', layout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
if ('ResizeObserver' in window) { var ro = new ResizeObserver(layout); document.querySelectorAll('#hero,#real-thing,#faq,#stove,#add,.win').forEach(function(b){ ro.observe(b); }); }

/* ---------- the art bands' one slow loop each (the pot's steam, the snow) runs only while the band is on screen ---------- */
[stove, $('add')].forEach(function(b){
  new IntersectionObserver(function(es){ b.classList.toggle('paused', !es[0].isIntersecting); }).observe(b);
});

/* ---------- section 2: if nobody touches the window for a second, it nudges once ---------- */
var nudgeOff = false;
(function(){
  var sheet = document.querySelector('.s2 .sheet'), inv = $('invite'), touched = false, done = false, timer = 0;
  function touch(){ touched = true; clearTimeout(timer); }
  ['pointerenter', 'pointerdown', 'focusin'].forEach(function(ev){ sheet.addEventListener(ev, touch); });
  addEventListener('blur', function(){ if (document.activeElement && document.activeElement.id === 'real') touch(); });
  new IntersectionObserver(function(es){
    if (!es[0].isIntersecting) { clearTimeout(timer); return; }
    if (done || touched || nudgeOff) return;
    timer = setTimeout(function(){
      if (touched || done || nudgeOff) return;
      done = true; inv.classList.add('lit');
      if (!reduce) sheet.classList.add('nudge');
    }, 1100);
  }, {threshold:.4}).observe(sheet);
  sheet.addEventListener('animationend', function(e){ if (e.animationName === 'nudge') sheet.classList.remove('nudge'); });
})();

/* ---------- the delight: seal the last jar; its cap goes on and its label is written ---------- */
var sealed = false;
(function(){
  var btn = $('delight'), cap = $('stove-cap');
  function set(on){
    sealed = on; stove.classList.toggle('sealed', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? 'Open it again' : 'Seal the jar';
    cap.textContent = on ? 'Fig. 7 — Sealed and labelled: House. It goes up on the shelf with the rest.' : 'Fig. 7 — 18:10, late summer. Jam cooling on the board, one jar still open.';
  }
  btn.addEventListener('click', function(){ set(!sealed); });
  window.__seal = set;
})();

/* test-only hooks, for deterministic captures */
window.__hero = {
  set:function(v){ dial.value = v; setTarget(v, true); },
  settle:function(){ nudgeOff = true; document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); cur = target; apply(); doLayout(); },
  seal:function(on){ window.__seal(on); }
};

doLayout();
