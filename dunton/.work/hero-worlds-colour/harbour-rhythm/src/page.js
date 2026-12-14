/* ================= the page ================= */
function $(id){ return document.getElementById(id); }
var EDGE = 56;

/* ---------- paper: cold-press tile, made once ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='5' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='2.4' result='l'><feDistantLight azimuth='225' elevation='62'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.42' intercept='.62'/><feFuncG type='linear' slope='.42' intercept='.61'/><feFuncB type='linear' slope='.42' intercept='.59'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

/* ---------- the light of each hour ---------- */
var MORNING = {bands:[['cer', .6, 0, .62], ['ultra', .14, 0, .3], ['cer', .2, .3, .7], ['sun', .34, .8, 1.04, 0, 12]], blobs:[['sun', .34, .13, .9, .2, .1]],
  clouds:[[.17, .3, .1, .06], [.5, .16, .13, .05], [.85, .36, .09, .05], [.36, .6, .07, .035]], under:'ultra', underOp:.16};
var NOON = {bands:[['cer', .72, 0, .82], ['ultra', .22, 0, .4], ['cer', .2, .55, 1.04, 0, 12]], clouds:[[.2, .42, .09, .05], [.72, .3, .12, .05]], under:'ultra', underOp:.14};
var EARLY = {bands:[['cer', .66, 0, .74], ['ultra', .16, 0, .34], ['sun', .24, .86, 1.04, 0, 10]], clouds:[[.12, .5, .08, .05], [.56, .36, .1, .05], [.9, .26, .08, .04]], under:'violet', underOp:.14};
var AFTER = {bands:[['cer', .56, 0, .66], ['ultra', .14, 0, .3], ['sun', .34, .78, 1.04, 0, 10]], blobs:[['sun', .22, .8, .9, .2, .1]], clouds:[[.3, .4, .1, .05], [.75, .5, .08, .04]], under:'violet', underOp:.16};
var LATE = {bands:[['cer', .46, 0, .5], ['ultra', .14, 0, .25], ['sun', .5, .62, 1.04, 0, 12], ['ochre', .28, .82, 1.04, 0, 10]], clouds:[[.2, .36, .1, .05], [.66, .3, .12, .05]], under:'coral', underOp:.16};
var GOLDEN = {bands:[['ultra', .22, 0, .28], ['cer', .3, 0, .36], ['sun', .6, .5, 1.04], ['ochre', .38, .68, 1.04, 0, 10], ['coral', .2, .88, 1.04, 0, 6]], clouds:[[.12, .4, .1, .05], [.86, .3, .12, .05]], under:'coral', underOp:.24};
var TWILIGHT = {bands:[['ultra', .6, 0, .56], ['violet', .14, .2, .7], ['cer', .36, .42, .78], ['sun', .44, .86, 1.04, 0, 12], ['ochre', .22, .93, 1.04, 0, 8]],
  clouds:[[.2, .5, .1, .03], [.7, .62, .12, .03]], under:'violet', underOp:.3, liftOp:.55, cloudCol:'#A4AEDD', base:['#7486C6', .62, .8]};
var DUSKS = {bands:[['prussian', .78, 0, .62], ['ultra', .58, 0, .86], ['violet', .22, .45, .92], ['ochre', .32, .95, 1.04, 0, 6]],
  clouds:[[.22, .42, .1, .03], [.62, .5, .12, .03]], under:'violet', underOp:.3, liftOp:.6, cloudCol:'#5B66A8', base:['#34437F', .82, .9]};
var GOLD = toneT('#E99A3B', .16), TWI = toneT('#34457E', .3), DUSK = toneT('#2C2C78', .4);
function both(a, b){ return function(c){ return b(a(c)); }; }
/* round 2: calmer light for the bounded pictures. A pale opaque base fills the glaze's bloom holes, so each sky reads
   as one even wash instead of blotches; fewer clouds, lower glaze strength. */
var MORNING2 = {base:['#CFE7F2', .5, .74], bands:[['cer', .4, 0, .68], ['ultra', .07, 0, .26], ['sun', .26, .84, 1.04, 0, 12]],
  clouds:[[.58, .34, .09, .045], [.86, .2, .1, .04]], under:'ultra', underOp:.1, liftOp:.85};
var GOLDEN2 = {base:['#F6DDB0', .45, .7], bands:[['cer', .24, 0, .34], ['sun', .48, .44, 1.04], ['ochre', .26, .7, 1.04, 0, 10], ['coral', .14, .88, 1.04, 0, 6]],
  clouds:[[.36, .36, .06, .04]], under:'coral', underOp:.18, liftOp:.7};
var DUSK2 = {base:['#A9B3E0', .5, .8], bands:[['ultra', .24, 0, .5], ['violet', .1, .22, .74], ['cer', .26, .46, .8], ['sun', .4, .84, 1.04, 0, 12], ['coral', .14, .92, 1.04, 0, 8]],
  clouds:[[.2, .52, .08, .03], [.7, .6, .1, .03]], under:'violet', underOp:.22, liftOp:.4, cloudCol:'#B9C0E8'};

/* Fit a picture to its box. R = [x, y, w, h] is the part of the drawing that must show; the box's extra width or
   height is added on the side ax / ay names (0 = right or below, 1 = left or above). Every layer shares the viewBox. */
function fitVB(box, R, ax, ay, lim){ /* lim: the drawn [left, right]; past it, crop height instead of showing bare paper */
  var W = Math.max(1, box.clientWidth), H = Math.max(1, box.clientHeight), a = W / H, x = R[0], y = R[1], w = R[2], h = R[3];
  if (a > w / h){ var w2 = h * a; x -= (w2 - w) * ax; w = w2; } else { var h2 = w / a; y -= (h2 - h) * ay; h = h2; }
  if (lim && w > lim[1] - lim[0]){ var h3 = (lim[1] - lim[0]) / a; y += (h - h3) / 2; x = lim[0]; w = lim[1] - lim[0]; h = h3; }
  else if (lim){ x = Math.min(Math.max(x, lim[0]), lim[1] - w); }
  var vb = [x, y, w, h].map(fx).join(' ');
  box.querySelectorAll('svg.layer').forEach(function(s){ s.setAttribute('viewBox', vb); });
  return [x, y, w, h];
}

/* ================= 1. hero, 07:30: round 1's full-screen picture, gently alive ================= */
var hero = $('hero'), paint = $('paint'), driftS = $('drift'), calmS = $('calm'), shineS = $('shine'), windyS = $('windy'), capsS = $('caps'), isles = $('isles'), boatsS = $('boats');
var heroArt = hero.querySelector(':scope > .art');
paperRect(paint, -600, -600, 2800, 2200);
/* the sky: round 2's calm morning wash with no clouds in it. The clouds are their own layer so they can drift. The headline sits on the quiet left. */
sky(paint, 1600, 600, 5, Object.assign({}, MORNING2, {clouds:null}));
sky(driftS, 1600, 600, 5, {clouds:[[.58, .3, .1, .05], [.88, .17, .1, .04], [.74, .47, .07, .03]], under:'ultra', underOp:.1, liftOp:.85});
farShore(paint, 600, C.violet, .34, [[-140, 330, 36], [250, 520, 18]]);
farShore(paint, 600, C.ultra, .16, [[-60, 240, 22]]);
seaBase(paint, 1600, 600, 1060, 9, [['teal', .64], ['viridian', .44, .22], ['ultra', .38, .58]]);
glints(shineS, 210, 604, 8, 280, '#FFEBB0', .85);
streaks(calmS, 1600, 600, 1060, 12, 30); ripples(calmS, 1600, 600, 1060, 13, 26, .45);
wash(windyS, R(-300, 600, 2200, 600), C.ultra, .22, 'washSea'); chop(windyS, 1600, 600, 1060, 14, 240);
whitecaps(capsS, 1600, 600, 1060, 15, 64);
var harbG = el('g', {}, isles), HB = harbour(harbG, {T:ident, seed:7, bunting:true, laundry:true});

/* the loose paper boats: tabs. [x, y, scale, colour, the wind at which it leaves] */
var BOATS = [[90,700,.85,'cream',.05],[215,652,.6,'sun',.3],[335,738,1.05,'coral',.12],[470,668,.7,'teal',.42],[150,822,1.25,'magenta',.2],[395,862,1.15,'sun',0],
  [560,800,.95,'violet',.36],[265,915,1.45,'cream',.26],[650,905,1.2,'teal',.08],[505,975,1.55,'coral',.5],[880,890,1.05,'magenta',.16],[1130,912,1.25,'sun',.32],
  [1370,886,.95,'cream',.46],[1010,968,1.45,'violet',.22],[1500,955,1.3,'teal',.55]];
var boats = BOATS.map(function(b, i){ return {x:b[0], y:b[1], s:b[2], t:b[4], bob:i * 1.7, el:paperBoat(boatsS, b[3])}; });


/* The hero ends in a wet watercolour edge: its bottom EDGE px are masked by a wobbling wash line, with a drying rim in pigment. */
function heroEdge(){
  var a = heroArt, W = Math.max(1, Math.round(a.clientWidth)), r = rng(300), pts = wobble(r, -20, W + 20, 30, 7, 46), cd = curve(pts);
  var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + cd + "L" + (W + 40) + " -4L-40 -4Z' fill='#000'/></svg>";
  a.style.setProperty('--em', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")');
  a.classList.add('masked');
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + EDGE); rim.setAttribute('preserveAspectRatio', 'none');
  while (rim.firstChild) rim.removeChild(rim.firstChild);
  var g = el('g', {fill:'none', stroke:C.ultra, style:'mix-blend-mode:multiply'}, rim);
  el('path', {d:cd, 'stroke-width':18, 'stroke-opacity':.14}, g);
  el('path', {d:cd, 'stroke-width':7, 'stroke-opacity':.32}, g);
  el('path', {d:cd, 'stroke-width':2.4, 'stroke-opacity':.6}, g);
}

/* The hero fills the screen. On a tall phone screen the town is redrawn smaller and the boats move into view (round 1). The other pictures show a fixed part of the drawing, grow sky or sea to fit their box, then get their wet edge. */
var tall = false;
function frame(){
  tall = hero.clientWidth / hero.clientHeight < .8;
  harbG.setAttribute('transform', tall ? tr(253, 300, .62) : '');
  heroEdge();
  var coveNarrow = coveBox.clientWidth / Math.max(1, coveBox.clientHeight) < .9;
  fitVB(coveBox, coveNarrow ? [420, -110, 450, 1030] : [-80, 232, 976, 640], coveNarrow ? .5 : .3, .55, [-290, 1890]);
  bandEdge(coveBox, 202, C.ultra, C.ultra, 28, 44);
  var duskNarrow = duskBox.clientWidth / Math.max(1, duskBox.clientHeight) < .9;
  fitVB(duskBox, duskNarrow ? [420, -120, 500, 1000] : [-150, 130, 1470, 800], duskNarrow ? .5 : .3, .55, [-290, 2090]);
  bandEdge(duskBox, 203, C.ultra, C.violet, 14, 28);
  apply();
}


/* ---------- the one number: the wind ---------- */
var dial = $('dial'), out = $('dialOut');
var target = 0, cur = 0, raf = 0, live = true;
function apply(){
  var w = cur;
  calmS.style.opacity = (1 - .7 * w).toFixed(3);
  windyS.style.opacity = w.toFixed(3);
  capsS.style.opacity = smooth(.25, .95, w).toFixed(3);
  boats.forEach(function(b){
    var p = smooth(b.t, b.t + .38, w);
    var bx = tall ? 590 + b.x / 1600 * 420 : b.x, by = tall ? 812 + (b.y - 640) / 340 * 150 : b.y, s = (tall ? .62 : 1) * b.s;
    var dx = -p * (bx + 80 * s + 60), dy = -p * 30 * s + Math.sin(b.bob + p * 5) * p * 6;
    b.el.setAttribute('transform', 'translate(' + fx(bx + dx) + ' ' + fx(by + dy) + ') rotate(' + (-p * 10 - w * 3).toFixed(2) + ') scale(' + s.toFixed(3) + ')');
    b.el.setAttribute('opacity', (1 - smooth(.82, 1, p)).toFixed(3));
  });
  windApply(w);
  art(w);
  out.textContent = w.toFixed(2);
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
/* ambient loop 3: the bunting and the washing stir in a light breath of air. It rides on top of the wind dial: the flags
   get the dial's wind plus a small slow gust that fades as the dial goes up. Paused off screen, off under reduced motion. */
var breath = 0, ambRaf = 0, ambT = 0, ambOff = false;
function windApply(w){ var e = w + breath * (1 - w); HB.wind.forEach(function(f){ f(e); }); }
function ambient(ts){
  ambRaf = 0;
  if (!live || reduce || ambOff) return;
  ambRaf = requestAnimationFrame(ambient);
  if (ts - ambT < 40) return;
  ambT = ts;
  breath = .07 * (1 + Math.sin(ts / 1900)) * (.65 + .35 * Math.sin(ts / 5300 + 1));
  windApply(cur);
}
function ambientStop(){ if (ambRaf) cancelAnimationFrame(ambRaf); ambRaf = 0; }
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); ambientStop(); }
  else if (!ambRaf && !reduce && !ambOff) ambRaf = requestAnimationFrame(ambient);
}).observe(hero);
hero.addEventListener('animationend', function(e){ if (e.target.id === 'boats') hero.classList.remove('arrive'); });

/* ---------- drop-in stills: art/harbour-fullhero-*.jpg (hero), art/harbour-delight.jpg, art/harbour-close.jpg replace the code art for their picture ---------- */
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
Promise.all(['a','b','a-portrait','b-portrait'].map(function(n){ return probe('harbour-fullhero-' + n); })).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt($('artA'), ART.a);
  if (ART.b) useArt($('artB'), ART.b);
  if (ART.a && ART.b) hero.querySelector('.art').classList.add('has-art');
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ================= 2. the real window, 10:40: the world touches only its sill ================= */
function drawS2(){
  var win = document.querySelector('#real-thing .win'), fo = $('s2fore'), W = Math.round(win.clientWidth), H = Math.round(win.clientHeight);
  pxSvg(fo, W, H + 120);
  var r = rng(41), T = toneT(C.cream, .3), sh = rel(win.querySelector('.sheet'), win), narrow = W < 600;
  var sy = sh.b + 16, sx0 = sh.x - (narrow ? 6 : 24), sx1 = sh.r + (narrow ? 6 : 24);
  wash(fo, band(r, sx0 + 8, sx1 - 8, sy + 12, 3, sy + 32), C.violet, .28, 'washS');
  var slab = R(sx0, sy, sx1 - sx0, 14);
  P(coat(fo, 'bodyF'), slab, T(mix(C.stone, C.cream, .2)));
  var gg = coat(fo, 'washS', true); M(gg, R(sx0, sy + 8, sx1 - sx0, 6), T(C.ochre), .35); rimP(gg, slab, T(C.ochre), 2, .5);
  line(inkGroup(fo), slab + 'M' + fx(sx0) + ' ' + fx(sy + 8) + 'H' + fx(sx1), 1.1, .7);
  /* one flower box under the sill, off centre */
  flowerBoxPx(fo, sh.x + Math.round(sh.w * (narrow ? .06 : .07)), sy + 14, Math.round(Math.min(300, sh.w * (narrow ? .48 : .26))), r, T);
}

/* ================= 3. spot drawings: three in all (rows 1 and 4, the delight), each beside its text ================= */
function spotSvg(svg, W, H, k){ /* drawn in W x H units, shown at k times that, shrinking with its column, in the normal flow */
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', Math.round(W * k)); svg.setAttribute('height', Math.round(H * k));
  svg.style.maxWidth = '100%'; svg.style.height = 'auto';
}
(function(){ /* No. 01: a paper boat, a tab, on a small wash of the bay; a second one already drifting off */
  var svg = $('spot1'), r = rng(81);
  spotSvg(svg, 340, 200, .82);
  wash(svg, blob(r, 172, 152, 160, 30, 10), C.teal, .42, 'wash', 4);
  wash(svg, blob(r, 196, 166, 116, 15, 9), C.ultra, .16, 'washS');
  var k = el('g', {filter:'url(#washS)', fill:'none', stroke:C.cream, 'stroke-linecap':'round'}, svg);
  [[54, 150, 64], [214, 170, 84], [118, 178, 46], [262, 144, 40]].forEach(function(s){ el('path', {d:'M' + s[0] + ' ' + s[1] + 'h' + s[2], 'stroke-width':2.2, opacity:.8}, k); });
  paperBoat(svg, 'sun').setAttribute('transform', 'translate(150 140) rotate(-4) scale(3)');
  paperBoat(svg, 'coral').setAttribute('transform', 'translate(286 124) rotate(-10) scale(1.35)');
})();
(function(){ /* No. 04: the ferry ticket kiosk, a plain paper slip in its window */
  var svg = $('spot4'), r = rng(84), T = both(toneT('#E99A3B', .06), toneT(C.cream, .36));
  spotSvg(svg, 240, 304, .66);
  var sh = {x:62, y:150, w:116, h:56}; sh.r = sh.x + sh.w; sh.b = sh.y + sh.h;
  wash(svg, blob(r, 120, 296, 116, 8, 9), C.violet, .3, 'washS');
  foreKiosk(svg, 240, 304, 286, sh, r, T);
  var sg = el('g', {transform:'translate(120 186) rotate(-3)'}, svg);
  P(coat(sg, 'bodyF'), R(-19, -18, 38, 40), C.cream);
  line(inkGroup(sg), R(-19, -18, 38, 40) + 'M-12 -9h24M-12 -1h18M-12 7h22M-12 15h10', .9, .7);
})();

/* ================= 4. the delight, 18:10: a full-bleed band, the lighthouse large at golden hour ================= */
var cove = $('cove'), coveArt = $('coveArt'), beamS = $('beam'), coveBox = coveArt.parentElement, COVE;
(function(){
  var s = coveArt, hz = 600;
  paperRect(s, -600, -600, 2800, 2200);
  sky(s, 1600, hz, 31, GOLDEN2);
  body(s, circ(700, 566, 46), mix(C.sun, C.cream, .3)); wash(s, circ(700, 566, 46), C.sun, .9, 'washS', 5);
  farShore(s, hz, C.violet, .3, [[-120, 520, 30]]);
  seaBase(s, 1600, hz, 1060, 33, [['teal', .4], ['ochre', .16, 0], ['viridian', .3, .3], ['ultra', .34, .62]]);
  streaks(s, 1600, hz, 1060, 34, 20, C.cream, .6);
  glints($('coveShine'), 700, hz + 4, 9, 300, 'sun');
  COVE = harbour(el('g', {}, $('coveTown')), {T:GOLD, seed:23, rows:2});
  COVE.wind.forEach(function(f){ f(.12); });
})();

/* ================= 6. closing, 20:40: a full-bleed band, the end state: the same town lit, the paper boats gone ================= */
var duskBox = $('closeArt').parentElement;
(function(){
  var s = $('closeArt');
  paperRect(s, -600, -600, 2800, 2200);
  sky(s, 2000, 600, 61, Object.assign({}, DUSK2, {clouds:null})); /* painted 2000 wide (-300 to 2300), so the wide band never reaches bare paper */
  sky($('closeDrift'), 2000, 600, 62, {clouds:[[.1, .8, .1, .03], [.54, .36, .1, .03]], under:'violet', underOp:.22, liftOp:.4, cloudCol:'#B9C0E8'});
  farShore(s, 600, C.violet, .34, [[-140, 360, 30], [240, 560, 16]]);
  seaBase(s, 2000, 600, 1000, 63, [['ultra', .4], ['violet', .1, .05], ['prussian', .26, .45]]);
  streaks(s, 2000, 600, 1000, 64, 22, C.cer, .4);
  var H = harbour(el('g', {}, $('closeTown')), {T:toneT('#4A5A98', .24), seed:7, lit:.64, lamp:true, rows:3, beams:[[165, 1700, .5]]});
  H.wind.forEach(function(f){ f(0); });
})();

/* ================= street-scale painting, in pixels, around the live layout ================= */
function pxSvg(svg, W, H){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:visible';
}
function rel(e, a){ var A = a.getBoundingClientRect(), B = e.getBoundingClientRect(); return {x:B.left - A.left, y:B.top - A.top, w:B.width, h:B.height, r:B.right - A.left, b:B.bottom - A.top}; }
function evenodd(p){ p.setAttribute('fill-rule', 'evenodd'); return p; }
function flowerBoxPx(svg, x, y, w, r, T){
  var bh = 34, d = R(x, y, w, bh), gb = coat(svg, 'bodyF'), lf = '', lf2 = '', f1 = '', f2 = '';
  P(gb, d, T(mix(C.teal, C.viridian, .4)));
  for (var xx = x + 12; xx < x + w - 10; xx += 20 + r() * 12){
    lf += blob(r, xx, y - 4 + r() * 6, 15 + r() * 8, 9 + r() * 5, 7);
    if (r() < .5) lf2 += blob(r, xx + (r() - .5) * 10, y + 14 + r() * 24, 7 + r() * 5, 10 + r() * 8, 6);
    for (var q = 0; q < 3; q++){ var fxp = xx + (r() - .5) * 18, fyp = y - 14 - r() * 14; if (r() < .55) f1 += blob(r, fxp, fyp, 5 + r() * 3, 4 + r() * 3, 6); else f2 += blob(r, fxp, fyp, 5 + r() * 3, 4 + r() * 3, 6); }
  }
  P(gb, lf, T(C.green)); P(gb, lf2, T(mix(C.green, C.viridian, .5))); P(gb, f1, T(C.coral)); P(gb, f2, T(C.magenta));
  var gg = coat(svg, 'washS', true); M(gg, R(x, y, w, bh), T(C.ultra), .18); M(gg, lf, T(C.viridian), .25);
  line(inkGroup(svg), d, 1.3, .75);
}

/* 17:30: the ferry ticket kiosk, a receipt in its window */
function foreKiosk(fo, W, H, gy, sh, r, T){
  var m = 26, x0 = sh.x - m, x1 = sh.r + m, top = sh.y - 128, cx = (x0 + x1) / 2, i;
  var bodyD = R(x0, top + 40, x1 - x0, gy - top - 30);
  P(coat(fo, 'bodyF'), bodyD, T(mix(C.ultra, C.teal, .32)));
  var gg = coat(fo, 'washS', true); M(gg, bodyD, T(C.ultra), .22); rimP(gg, bodyD, T(C.ultra), 4, .5); M(gg, R(x1 - (x1 - x0) * .18, top + 40, (x1 - x0) * .18, gy - top - 30), T(C.prussian), .2);
  var panels = '', pw = (x1 - x0 - 30) / 3, py0 = sh.b + 34, ph = Math.max(20, gy - py0 - 20);
  for (i = 0; i < 3; i++) panels += R(x0 + 10 + i * (pw + 5), py0, pw, ph);
  var crest = 'M' + fx(x0 - 10) + ' ' + fx(top + 28) + 'Q' + fx(cx) + ' ' + fx(top - 40) + ' ' + fx(x1 + 10) + ' ' + fx(top + 28) + 'Z';
  var cor = R(x0 - 14, top + 26, x1 - x0 + 28, 16);
  var gb = coat(fo, 'bodyF'); P(gb, crest, T(C.sun)); P(gb, cor, T(mix(C.stone, C.cream, .2))); P(gb, circ(cx, top + 4, 16), C.cream);
  M(coat(fo, 'washS', true), crest, T(C.ochre), .3);
  wash(fo, R(sh.x - 7, sh.y - 7, sh.w + 14, sh.h + 14), C.ultra, .6, 'washS');
  /* the striped awning, its scalloped valance */
  var ay0 = top + 44, ay1 = sh.y - 8, aw0 = x0 + 4, aw1 = x1 - 4, flare = 26, st = 28, s1 = '', s2 = '', val1 = '', val2 = '', n = Math.ceil((aw1 - aw0 + 2 * flare) / st);
  for (i = 0; i < n; i++){
    var t0 = i / n, t1 = (i + 1) / n, xa0 = aw0 + (aw1 - aw0) * t0, xa1 = aw0 + (aw1 - aw0) * t1, xb0 = aw0 - flare + (aw1 - aw0 + 2 * flare) * t0, xb1 = aw0 - flare + (aw1 - aw0 + 2 * flare) * t1;
    var sdp = 'M' + fx(xa0) + ' ' + fx(ay0) + 'L' + fx(xa1) + ' ' + fx(ay0) + 'L' + fx(xb1) + ' ' + fx(ay1) + 'L' + fx(xb0) + ' ' + fx(ay1) + 'Z';
    var vd = 'M' + fx(xb0) + ' ' + fx(ay1) + 'A' + fx((xb1 - xb0) / 2) + ' ' + fx((xb1 - xb0) / 2) + ' 0 0 0 ' + fx(xb1) + ' ' + fx(ay1) + 'Z';
    if (i % 2) { s1 += sdp; val1 += vd; } else { s2 += sdp; val2 += vd; }
  }
  var ga = coat(fo, 'bodyF'); P(ga, s1 + val1, T(C.sun)); P(ga, s2 + val2, C.cream);
  M(coat(fo, 'washS', true), 'M' + fx(aw0) + ' ' + fx(ay0) + 'H' + fx(aw1) + 'L' + fx(aw1 + flare) + ' ' + fx(ay1) + 'H' + fx(aw0 - flare) + 'Z', T(C.ochre), .16);
  wash(fo, R(sh.x - 4, sh.y - 6, sh.w + 8, 26), T(C.violet), .4, 'washS');
  var counter = R(x0 - 16, sh.b + 6, x1 - x0 + 32, 13);
  P(coat(fo, 'bodyF'), counter, T(C.wood));
  var k = inkGroup(fo); line(k, bodyD + crest + cor + counter + circ(cx, top + 4, 16) + circ(cx, top + 4, 9), 1.3, .75); line(k, panels + s1 + val1 + val2, .9, .55);
  if (x0 > 170){ /* fish crates, stacked */
    var cxs = x0 - 150, crates = '', sl = '';
    [[0, 0, 'coral'], [64, 0, 'ultra'], [30, -44, 'teal']].forEach(function(c){ var cxx = cxs + c[0], cyy = gy - 40 + c[1]; P(coat(fo, 'bodyF'), R(cxx, cyy, 60, 40), T(C[c[2]])); crates += R(cxx, cyy, 60, 40); sl += 'M' + (cxx + 4) + ' ' + (cyy + 13) + 'h52M' + (cxx + 4) + ' ' + (cyy + 26) + 'h52'; });
    line(inkGroup(fo), crates, 1.2, .75); line(inkGroup(fo), sl, .8, .5);
  }
}

/* ---------- wet edges: each picture stops in a drying wash line on the plain ground ---------- */
function ring(r, W, H, m, amp){ /* a closed, softly wobbling outline inset by m; the curve rounds the corners */
  var pts = [], st = 28, i, n, k = 1;
  function j(){ k = Math.min(1.6, Math.max(.4, k + (r() - .5) * .5)); return (r() - .5) * 2 * amp * k; }
  n = Math.max(4, Math.round((W - 2 * m) / st)); for (i = 0; i < n; i++) pts.push([m + (W - 2 * m) * (i + .5) / n, m + j()]);
  n = Math.max(4, Math.round((H - 2 * m) / st)); for (i = 0; i < n; i++) pts.push([W - m + j(), m + (H - 2 * m) * (i + .5) / n]);
  n = Math.max(4, Math.round((W - 2 * m) / st)); for (i = 0; i < n; i++) pts.push([W - m - (W - 2 * m) * (i + .5) / n, H - m + j() * .7]);
  n = Math.max(4, Math.round((H - 2 * m) / st)); for (i = 0; i < n; i++) pts.push([m + j(), H - m - (H - 2 * m) * (i + .5) / n]);
  return curve(pts.concat([pts[0], pts[1], pts[2]])) + 'Z';
}
function maskWith(node, W, H, d){
  var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none'><path d='" + d + "' fill='#000'/></svg>";
  node.style.setProperty('--vm', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")'); node.classList.add('vig');
}
/* vb: the picture's viewBox, to find its horizon; skyCol / seaCol: the drying line's pigment above and below it */
function vignette(a, seed, vb, skyCol, seaCol){
  var W = Math.round(a.clientWidth), H = Math.round(a.clientHeight); if (W < 8 || H < 8) return;
  var d = ring(rng(seed), W, H, 10, 4.5);
  maskWith(a, W, H, d);
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  while (rim.firstChild) rim.removeChild(rim.firstChild);
  var hz = Math.min(1, Math.max(0, (600 - vb[1]) / vb[3])), gid = 'rimg' + seed, lg = el('linearGradient', {id:gid, x1:0, y1:0, x2:0, y2:1}, el('defs', {}, rim));
  [[0, skyCol], [hz, skyCol], [Math.min(1, hz + .04), seaCol], [1, seaCol]].forEach(function(s){ el('stop', {offset:s[0].toFixed(3), 'stop-color':s[1]}, lg); });
  var g = el('g', {fill:'none', stroke:'url(#' + gid + ')', style:'mix-blend-mode:multiply', 'stroke-linejoin':'round'}, rim);
  el('path', {d:d, 'stroke-width':7, 'stroke-opacity':.22}, g);
  el('path', {d:d, 'stroke-width':2.2, 'stroke-opacity':.5}, g);
}
function planeEdge(p, seed){ /* the Questions plane: one solid wash with a wet top and bottom edge */
  var W = Math.round(p.clientWidth), H = Math.round(p.clientHeight); if (W < 8 || H < 8) return;
  var r = rng(seed), t = wobble(r, -30, W + 30, 16, 6, 44), b = wobble(r, -30, W + 30, H - 16, 6, 44).reverse();
  maskWith(p, W, H, curve(t) + 'L' + fx(b[0][0]) + ' ' + fx(b[0][1]) + through(b) + 'Z');
}

/* An art band's top and bottom edges: the first and last EDGE px of its picture are cut by a wobbling wash line, each with a drying rim in pigment. */
function bandEdge(a, seed, topCol, botCol, topY, botY){ /* topY, botY: where each wash line runs inside its EDGE zone; a lower topY and a higher botY lap further over the neighbour */
  var W = Math.max(1, Math.round(a.clientWidth)), H = Math.max(1, Math.round(a.clientHeight)), r = rng(seed);
  var topD = curve(wobble(r, -20, W + 20, topY, 7, 46)), botD = curve(wobble(r, -20, W + 20, botY, 7, 46));
  function mask(d){ return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + d + "' fill='#000'/></svg>") + '")'; }
  a.style.setProperty('--emt', mask(topD + 'L' + (W + 40) + ' ' + (EDGE + 4) + 'L-40 ' + (EDGE + 4) + 'Z'));
  a.style.setProperty('--emb', mask(botD + 'L' + (W + 40) + ' -4L-40 -4Z'));
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + H); rim.setAttribute('preserveAspectRatio', 'none');
  while (rim.firstChild) rim.removeChild(rim.firstChild);
  [[topD, 0, topCol], [botD, H - EDGE, botCol]].forEach(function(e){
    var g = el('g', {fill:'none', stroke:e[2], style:'mix-blend-mode:multiply', transform:'translate(0 ' + e[1] + ')'}, rim);
    el('path', {d:e[0], 'stroke-width':18, 'stroke-opacity':.14}, g);
    el('path', {d:e[0], 'stroke-width':7, 'stroke-opacity':.32}, g);
    el('path', {d:e[0], 'stroke-width':2.4, 'stroke-opacity':.6}, g);
  });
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
if ('ResizeObserver' in window) { var ro = new ResizeObserver(layout); document.querySelectorAll('#hero,#real-thing,#faq,#cove,#add,.win').forEach(function(b){ ro.observe(b); }); }

/* ---------- the art bands' one slow loop each runs only while the band is on screen ---------- */
[cove, $('add')].forEach(function(b){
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

/* ---------- the delight: wind the lamp; the light goes round once and rests on the House ---------- */
var lampOn = false;
(function(){
  var btn = $('delight'), cap = $('cove-cap'), g = el('g', {}, beamS), lit = el('g', {}, g), rot = el('g', {}, g), raf2 = 0;
  var bg = el('g', {style:'mix-blend-mode:screen'}, rot);
  el('path', {d:beamPath(0, 0, 0, 1700, 5.5), fill:'#FFE6A6', 'fill-opacity':.5}, bg);
  el('path', {d:beamPath(0, 0, 0, 1400, 2.2), fill:'#FFF1C9', 'fill-opacity':.55}, bg);
  g.style.display = 'none';
  var house = COVE.town.fronts.reduce(function(b, f){ return Math.abs(f.x + f.w / 2 - 60) < Math.abs(b.x + b.w / 2 - 60) ? f : b; });
  function geo(){ /* the beam layer shares the picture's viewBox, so drawing units work directly */
    var L = COVE.LH.lantern, Hs = [760 + house.x + house.w / 2, 792 - house.h * .55];
    return {L:L, a:Math.atan2(Hs[1] - L[1], Hs[0] - L[0]) * 180 / Math.PI};
  }
  P(lit, R(551, 749 - 231, 22, 26), C.lamp);
  function at(a){ var q = geo(); rot.setAttribute('transform', 'translate(' + fx(q.L[0]) + ' ' + fx(q.L[1]) + ') rotate(' + a.toFixed(2) + ')'); }
  function set(on, instant){
    lampOn = on; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); cancelAnimationFrame(raf2);
    if (!on){ g.style.display = 'none'; btn.textContent = 'Wind the lamp'; cap.textContent = 'Fig. 7 — 18:10, golden hour. The lamp waits for dusk.'; return; }
    g.style.display = ''; btn.textContent = 'Let it rest';
    var end = geo().a, start = end - 330, t0 = 0, DUR = 2600;
    if (instant || reduce){ at(end); cap.textContent = 'Fig. 7 — The light went round once. It rests on the House.'; return; }
    cap.textContent = 'Fig. 7 — 18:10. The lamp turns once.';
    at(start);
    raf2 = requestAnimationFrame(function run(ts){ if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / DUR), e = 1 - Math.pow(1 - p, 3); at(start + (end - start) * e); if (p < 1) raf2 = requestAnimationFrame(run); else cap.textContent = 'Fig. 7 — The light went round once. It rests on the House.'; });
  }
  btn.addEventListener('click', function(){ set(!lampOn); });
  window.__lamp = function(on){ set(on, true); };
  addEventListener('resize', function(){ if (lampOn) at(geo().a); });
})();

/* test-only hooks, for deterministic captures */
window.__hero = {
  set:function(v){ dial.value = v; setTarget(v, true); },
  settle:function(){ nudgeOff = true; ambOff = true; ambientStop(); breath = 0; document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); cur = target; apply(); doLayout(); },
  lamp:function(on){ window.__lamp(on); }
};

doLayout();
