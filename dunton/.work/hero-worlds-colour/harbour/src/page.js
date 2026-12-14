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

var PLACES = [];
function place(g, host, wide, tall){ PLACES.push({g:g, host:host, wide:wide, tall:tall}); }
function placeAll(){ PLACES.forEach(function(p){ var t = p.host.clientWidth / Math.max(1, p.host.clientHeight) < .8, m = t ? p.tall : p.wide; p.m = m; p.g.setAttribute('transform', tr(m[0], m[1], m[2])); }); }
function mapPt(p, x, y){ return [p.m[0] + x * p.m[2], p.m[1] + y * p.m[2]]; }

/* ================= 1. hero, 07:30 ================= */
var hero = $('hero'), paint = $('paint'), calmS = $('calm'), windyS = $('windy'), capsS = $('caps'), isles = $('isles'), boatsS = $('boats');
paperRect(paint, -600, -600, 2800, 2200);
sky(paint, 1600, 600, 5, MORNING);
farShore(paint, 600, C.violet, .34, [[-140, 330, 36], [250, 520, 18]]);
farShore(paint, 600, C.ultra, .16, [[-60, 240, 22]]);
seaBase(paint, 1600, 600, 1060, 9, [['teal', .64], ['viridian', .44, .22], ['ultra', .38, .58]]);
glints(paint, 210, 604, 8, 280, 'sun');
streaks(calmS, 1600, 600, 1060, 12, 30); ripples(calmS, 1600, 600, 1060, 13, 26, .45);
wash(windyS, R(-300, 600, 2200, 600), C.ultra, .22, 'washSea'); chop(windyS, 1600, 600, 1060, 14, 240);
whitecaps(capsS, 1600, 600, 1060, 15, 64);
var harbG = el('g', {}, isles), HB = harbour(harbG, {T:ident, seed:7, bunting:true, laundry:true});

/* the loose paper boats: tabs. [x, y, scale, colour, the wind at which it leaves] */
var BOATS = [[90,700,.85,'cream',.05],[215,652,.6,'sun',.3],[335,738,1.05,'coral',.12],[470,668,.7,'teal',.42],[150,822,1.25,'magenta',.2],[395,862,1.15,'sun',0],
  [560,800,.95,'violet',.36],[265,915,1.45,'cream',.26],[650,905,1.2,'teal',.08],[505,975,1.55,'coral',.5],[880,890,1.05,'magenta',.16],[1130,912,1.25,'sun',.32],
  [1370,886,.95,'cream',.46],[1010,968,1.45,'violet',.22],[1500,955,1.3,'teal',.55]];
var boats = BOATS.map(function(b, i){ return {x:b[0], y:b[1], s:b[2], t:b[4], bob:i * 1.7, el:paperBoat(boatsS, b[3])}; });

var tall = false;
function frame(){
  tall = hero.clientWidth / hero.clientHeight < .8;
  harbG.setAttribute('transform', tall ? tr(253, 300, .62) : '');
  placeAll();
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
  HB.wind.forEach(function(f){ f(w); });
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
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }
}).observe(hero);
hero.addEventListener('animationend', function(e){ if (e.target.id === 'boats') hero.classList.remove('arrive'); });

/* ---------- drop-in stills: art/harbour-*.jpg replace the code art for their scene ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/harbour-' + name + '.jpg'; });
}
function art(w){
  var a = $('artA'), b = $('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - w).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - w).toFixed(3);
  else if (ART.b) b.style.opacity = w.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
var portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
Promise.all(['a','b','a-portrait','b-portrait'].map(probe)).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt($('artA'), ART.a);
  if (ART.b) useArt($('artB'), ART.b);
  if (ART.a && ART.b) hero.querySelector('.art').classList.add('has-art');
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ================= 3. the four rows: the bay from the quay, noon to 17:30 ================= */
var ROWS = {
  1:{seed:51, T:ident, sky:NOON, sea:[['teal', .72], ['viridian', .46, .2], ['ultra', .44, .56]], town:[560, 470, .42], light:[1330, 476, .42], shore:[[-120, 300, 30], [1180, 1720, 24]],
     paper:[[230, 626, .9, 'sun'], [420, 716, 1.2, 'coral'], [140, 800, 1.3, 'cream'], [1320, 686, 1, 'teal']], gozzi:[[700, 800, 1.4, 'sun'], [1100, 800, 1.3, 'teal']]},
  2:{seed:52, T:ident, sky:EARLY, sea:[['teal', .66], ['viridian', .44, .24], ['ultra', .42, .6]], town:[40, 470, .44], light:[1180, 476, .4], shore:[[600, 1100, 22], [1300, 1760, 30]],
     paper:[[900, 666, 1, 'magenta'], [1220, 756, 1.3, 'sun'], [1460, 626, .8, 'cream']], gozzi:[[620, 800, 1.4, 'coral'], [960, 800, 1.5, 'ultra'], [1360, 800, 1.3, 'sun']]},
  3:{seed:53, T:toneT('#F2B84B', .05), sky:AFTER, sea:[['teal', .62], ['viridian', .44, .26], ['ultra', .42, .62]], town:[880, 470, .42], shore:[[-140, 420, 34], [400, 800, 18]],
     paper:[[260, 666, 1.1, 'violet'], [560, 766, 1.3, 'teal'], [120, 586, .7, 'coral']], gozzi:[[420, 800, 1.4, 'teal']], glint:[1260, 'sun']},
  4:{seed:54, T:toneT('#E99A3B', .1), sky:LATE, sea:[['teal', .52], ['ochre', .18, 0], ['viridian', .42, .28], ['ultra', .42, .62]], town:[500, 470, .44], light:[150, 476, .4], shore:[[1100, 1720, 30]],
     paper:[[1200, 666, 1.1, 'coral'], [1420, 766, 1.4, 'cream']], gozzi:[[880, 800, 1.5, 'sun']], ferry:[1180, 520], glint:[1000, 'sun']}
};
function rowBg(svg, o){
  var hz = 470, r = rng(o.seed + 9);
  paperRect(svg, -400, -400, 2400, 1700);
  sky(svg, 1600, hz, o.seed, o.sky);
  farShore(svg, hz, C.violet, .32, o.shore);
  seaBase(svg, 1600, hz, 900, o.seed + 1, o.sea);
  if (o.glint) glints(svg, o.glint[0], hz + 4, 10, 300, o.glint[1]);
  streaks(svg, 1600, hz, 900, o.seed + 2, 26, C.cream, .8); ripples(svg, 1600, hz, 900, o.seed + 3, 18, .4);
  var haze = both(o.T, toneT(C.cer, .14));
  var tg = el('g', {transform:tr(o.town[0], o.town[1], o.town[2])}, svg), refl = coat(svg, 'washSea', true);
  var t = town(tg, {seed:o.seed + 4, T:haze, rows:4, span:400, small:true, x1:900, tower:true});
  quay(tg, -40, 980, 2, haze, r);
  t.fronts.forEach(function(f){ M(refl, R(o.town[0] + (f.x + 3) * o.town[2], hz + 12, (f.w - 6) * o.town[2], 30 + r() * 24), haze(C[f.cn]), .4); });
  if (o.light){ var lg = el('g', {}, svg); body(lg, blob(r, o.light[0], o.light[1] + 2, 40, 9, 8), haze(C.stone)); lighthouse(lg, o.light[0], o.light[1], o.light[2], haze, {}); M(refl, R(o.light[0] - 7, hz + 12, 14, 40), haze(C.coral), .4); }
  if (o.ferry){ /* the evening ferry: a sunflower hull, a white wheelhouse */
    var fg = el('g', {transform:tr(o.ferry[0], o.ferry[1], 1)}, svg), fb = coat(fg, 'bodyF');
    P(fb, 'M-90 -8L96 -8L80 14L-80 14Z', o.T(C.sun)); P(fb, R(-56, -34, 92, 26), C.cream); P(fb, R(-36, -50, 52, 16), o.T(C.coral)); P(fb, 'M-90 -8L96 -8L94 -2L-88 -2Z', o.T(C.ultra));
    var fk = inkGroup(fg), wd = ''; for (var i = 0; i < 6; i++) wd += R(-50 + i * 15, -28, 9, 10);
    P(fb, wd, o.T(C.pane)); line(fk, 'M-90 -8L96 -8L80 14L-80 14ZM-56 -8V-34H36V-8M-36 -34V-50H16V-34M-10 -50V-66', 1.2, .8);
    M(coat(fg, 'washSea', true), 'M-80 16L80 16L70 40L-70 40Z', o.T(C.sun), .35);
  }
  (o.gozzi || []).forEach(function(b){ gozzo(svg, refl, b[0], b[1], b[2], b[3], o.T); });
  (o.paper || []).forEach(function(b){ var pb = paperBoat(svg, b[3]); pb.setAttribute('transform', tr(b[0], b[1], b[2])); });
}
[1, 2, 3, 4].forEach(function(n){ rowBg($('bg' + n), ROWS[n]); });

/* ================= 4. the delight, 18:10: the lamp, wound by hand ================= */
var cove = $('cove'), coveArt = $('coveArt'), beamS = $('beam'), COVE, covePlace;
(function(){
  var s = coveArt, hz = 440;
  paperRect(s, -400, -400, 2400, 1500);
  sky(s, 1600, hz, 31, GOLDEN);
  body(s, circ(610, 356, 47), mix(C.sun, C.cream, .3)); wash(s, circ(610, 356, 47), C.sun, .9, 'washS', 5); wash(s, circ(622, 368, 34), C.coral, .16, 'washS');
  farShore(s, hz, C.violet, .36, [[-120, 380, 42], [1280, 1760, 30]]);
  seaBase(s, 1600, hz, 640, 33, [['teal', .46], ['ochre', .26, 0], ['viridian', .4, .3], ['ultra', .4, .62]]);
  glints(s, 610, hz + 4, 14, 320, 'sun');
  streaks(s, 1600, hz, 640, 34, 24, C.cream, .65);
  var hg = el('g', {}, s);
  COVE = harbour(hg, {T:GOLD, seed:23, bunting:true});
  COVE.wind.forEach(function(f){ f(.12); });
  place(hg, cove, [330, -74, .8], [419, 125, .5]);
  covePlace = PLACES[PLACES.length - 1];
})();

/* ================= 5. questions, 19:20 ================= */
var faqSec = $('faq');
(function(){
  var s = $('faqArt'), hz = 1080;
  paperRect(s, -400, -400, 2400, 2200);
  sky(s, 1600, hz, 41, TWILIGHT);
  farShore(s, hz, C.ultra, .3, [[-120, 520, 50], [1120, 1720, 36]]);
  seaBase(s, 1600, hz, 1400, 43, [['ultra', .56], ['viridian', .3, .14], ['prussian', .5, .5]]);
  streaks(s, 1600, hz, 1400, 44, 24, C.cer, .5);
  var hg = el('g', {}, s), H = harbour(hg, {T:TWI, seed:29, lit:.3, lamp:true, bunting:true, beams:[[-13, 1700, .5], [194, 800, .28]]});
  H.wind.forEach(function(f){ f(.1); });
  place(hg, faqSec, [-262, 398, 1], [347, 636, .7]);
})();

/* ================= 6. closing, 20:40: dusk, the same town, lit ================= */
(function(){
  var s = $('closeArt');
  paperRect(s, -400, -400, 2400, 1800);
  sky(s, 1600, 600, 61, DUSKS);
  farShore(s, 600, C.prussian, .4, [[-140, 360, 36], [240, 560, 18]]);
  seaBase(s, 1600, 600, 1000, 63, [['ultra', .7], ['prussian', .6, .3], ['violet', .14, .05]]);
  streaks(s, 1600, 600, 1000, 64, 26, C.cer, .4);
  var hg = el('g', {}, s), H = harbour(hg, {T:DUSK, seed:7, lit:.64, lamp:true, beams:[[192, 1700, .55], [-8, 900, .22]]});
  H.wind.forEach(function(f){ f(0); });
  place(hg, $('add'), [300, 150, .8], [253, 300, .62]);
})();

/* ================= 7. footer: night water, the town's lamps in it ================= */
(function(){
  var s = $('footArt'), r = rng(73), d = '';
  paperRect(s, -400, -400, 2400, 1300);
  seaBase(s, 1600, -20, 500, 71, [['prussian', .86], ['ultra', .52, .1], ['violet', .12, .5]]);
  streaks(s, 1600, -20, 500, 72, 30, C.cer, .32);
  for (var i = 0; i < 46; i++){ var x = 1060 + r() * 560, y = 10 + r() * 480, w = 4 + r() * 18; d += R(x, y, w, 2.4); }
  P(coat(s, 'washS'), d, C.lamp, .7);
})();

/* ================= street-scale painting, in pixels, around the live layout ================= */
function pxSvg(svg, W, H){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:visible';
}
function rel(e, a){ var A = a.getBoundingClientRect(), B = e.getBoundingClientRect(); return {x:B.left - A.left, y:B.top - A.top, w:B.width, h:B.height, r:B.right - A.left, b:B.bottom - A.top}; }
function evenodd(p){ p.setAttribute('fill-rule', 'evenodd'); return p; }
function wallPx(svg, x, y, w, h, cn, r, T){
  var d = R(x, y, w, h);
  P(coat(svg, 'bodyF'), d, T(mix(C[cn], C.cream, WMIX[cn] + .03)));
  var g = coat(svg, 'wash', true);
  M(g, d, T(C[cn]), .3); rimP(g, d, T(C[cn]), 6, .5);
  for (var i = 0, n = Math.max(3, Math.round(w * h / 60000)); i < n; i++) M(g, blob(r, x + r() * w, y + r() * h, 40 + r() * 90, 22 + r() * 46, 8), T(i % 2 ? C.ochre : C[cn]), .22);
  return g;
}
function stonesPx(svg, cx, cy, rw, rh, r, T){ /* where the plaster has fallen: bare stones */
  var d = blob(r, cx, cy, rw, rh, 9), sd = '';
  P(coat(svg, 'bodyF'), d, T(mix(C.stone, C.cream, .15)));
  M(coat(svg, 'washS', true), d, T(C.ochre), .3);
  for (var i = 0; i < 8; i++) sd += blob(r, cx + (r() - .5) * rw * 1.2, cy + (r() - .5) * rh * 1.2, 8 + r() * 9, 5 + r() * 4, 6);
  var k = inkGroup(svg); line(k, sd, 1, .5); line(k, d, 1.2, .5);
}
function eavePx(svg, x0, x1, y, h, r, T){
  var d = R(x0, y, x1 - x0, h), gb = coat(svg, 'bodyF'), gg = coat(svg, 'washS', true), sh = '', td = '', rows = Math.max(1, Math.round(h / 17)), rh = h / rows;
  P(gb, d, T(mix(C.terra, C.coral, .2)));
  for (var j = 0; j < rows; j++){
    var yy = y + h - j * rh, x = x0 - 26 + (j % 2) * 13;
    td += 'M' + fx(x) + ' ' + fx(yy - 1);
    for (; x < x1 + 26; x += 26){ td += 'q13 8 26 0'; sh += R(x + 2, yy - rh, 7, rh); }
  }
  M(gg, sh, T(C.brick), .3); M(gg, d, T(C.brick), .18); rimP(gg, d, T(C.brick), 3, .5);
  wash(svg, band(r, x0, x1, y + h + 2, 4, y + h + 36), T(C.violet), .42, 'washS');
  var k = inkGroup(svg); line(k, td, 1, .6); line(k, 'M' + x0 + ' ' + fx(y + h + 1) + 'H' + x1, 1.4, .75);
}
function shutterPx(svg, x, y, w, h, col, T){
  var d = R(x, y, w, h), sd = '', k;
  P(coat(svg, 'bodyF'), d, T(col));
  var g = coat(svg, 'washS', true); M(g, d, T(col), .25); M(g, R(x, y, w * .22, h), T(C.ultra), .22); rimP(g, d, T(col), 3, .5);
  for (var yy = y + 16; yy < y + h - 12; yy += 9) if (Math.abs(yy - (y + h / 2)) > 6) sd += 'M' + fx(x + 9) + ' ' + fx(yy) + 'h' + fx(w - 18);
  k = inkGroup(svg); line(k, d, 1.5, .8); line(k, R(x + 6, y + 8, w - 12, h - 16) + 'M' + fx(x + 6) + ' ' + fx(y + h / 2) + 'h' + fx(w - 12), 1, .55); line(k, sd, .8, .5);
}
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
function bougainPx(svg, x, y, w, h, r, T){ /* bougainvillea: magenta bracts over dark leaves, on ink stems */
  var gb = coat(svg, 'bodyF'), lf = '', fl = '', fl2 = '', st = '', n = Math.max(10, Math.round(w * h / 700));
  for (var i = 0; i < n; i++){
    var px = x + r() * w, py = y + r() * h;
    if (r() < .45) lf += blob(r, px, py, 8 + r() * 8, 6 + r() * 5, 6);
    else if (r() < .8) fl += blob(r, px, py, 6 + r() * 6, 5 + r() * 4, 6); else fl2 += blob(r, px, py, 5 + r() * 5, 4 + r() * 4, 6);
  }
  for (i = 0; i < 6; i++){ var sx = x + r() * w; st += 'M' + fx(sx) + ' ' + fx(y + h) + 'C' + fx(sx + (r() - .5) * 60) + ' ' + fx(y + h * .6) + ' ' + fx(sx + (r() - .5) * 80) + ' ' + fx(y + h * .3) + ' ' + fx(x + r() * w) + ' ' + fx(y + r() * h * .3); }
  line(inkGroup(svg, {opacity:.6}), st, 1.2, .7);
  P(gb, lf, T(mix(C.green, C.viridian, .4))); P(gb, fl, T(C.magenta)); P(gb, fl2, T(mix(C.magenta, C.violet, .3)));
  M(coat(svg, 'washS', true), fl, T(C.magenta), .3);
}
function cobblesPx(svg, y, W, H, r, T){
  var d = R(-20, y, W + 40, H - y + 20), cd = '', row = 0;
  var gb = coat(svg, 'bodyF'); P(gb, d, T(mix(C.terra, C.stone, .45))); P(gb, R(-20, y - 2, W + 40, 14), T(mix(C.stone, C.cream, .3)));
  var g = coat(svg, 'washS', true); M(g, R(-20, y + 12, W + 40, H - y), T(C.ochre), .3); M(g, R(-20, y + 12, W + 40, 9), T(C.violet), .4);
  var kj = ''; for (var jx = -10; jx < W + 20; jx += 46) kj += 'M' + fx(jx) + ' ' + fx(y - 2) + 'v14';
  line(inkGroup(svg), kj, .9, .55);
  for (var yy = y + 24; yy < H; yy += 13 + row * 2.2, row++){
    var cw = 22 + row * 5;
    for (var x = -20 + (row % 2) * cw / 2; x < W + 20; x += cw) cd += 'M' + fx(x + 2) + ' ' + fx(yy) + 'q' + fx(cw / 2 - 2) + ' ' + fx(-5 - row) + ' ' + fx(cw - 4) + ' 0';
  }
  var k = inkGroup(svg); line(k, 'M-20 ' + fx(y - 2) + 'H' + (W + 20) + 'M-20 ' + fx(y + 12) + 'H' + (W + 20), 1.3, .7); line(k, cd, 1, .62);
}
function windowsPx(svg, x, y, w, h, r, T, sc){ /* a neighbour's windows, at street scale */
  var ww = 44, wh = 66, gapx = 120, gapy = 130, dark = '', sh = '', k = '';
  for (var yy = y + 40; yy + wh < y + h - 40; yy += gapy) for (var xx = x + 34; xx + ww < x + w - 24; xx += gapx){
    dark += R(xx, yy, ww, wh); sh += R(xx - 24, yy - 2, 21, wh + 4) + R(xx + ww + 3, yy - 2, 21, wh + 4);
    k += R(xx, yy, ww, wh) + 'M' + (xx - 6) + ' ' + (yy + wh + 6) + 'h' + (ww + 12) + 'M' + (xx + ww / 2) + ' ' + yy + 'v' + wh;
  }
  var gb = coat(svg, 'bodyF'); P(gb, dark, T(C.pane)); P(gb, sh, T(C[sc]));
  M(coat(svg, 'washS', true), sh, T(C.ultra), .16);
  line(inkGroup(svg), k, 1.1, .7);
}
function lampPx(svg, x, y){ /* an iron wall lantern on a scrolled bracket */
  var gb = coat(svg, 'bodyF'); P(gb, 'M' + (x - 13) + ' ' + (y + 10) + 'h26l-4 34h-18Z', mix(C.cer, C.cream, .45)); P(gb, 'M' + (x - 17) + ' ' + (y + 10) + 'l17 -14l17 14Z', C.ink);
  line(inkGroup(svg), 'M' + (x + 60) + ' ' + (y - 6) + 'H' + x + 'V' + (y - 4) + 'M' + (x + 60) + ' ' + (y + 22) + 'C' + (x + 30) + ' ' + (y + 22) + ' ' + (x + 26) + ' ' + (y - 2) + ' ' + (x + 40) + ' ' + (y - 6) + 'M' + (x - 13) + ' ' + (y + 10) + 'h26l-4 34h-18ZM' + x + ' ' + (y + 10) + 'v34', 1.5, .85);
}
function sector(cx, cy, r1, r2, a0, a1){
  function p(rr, a){ return fx(cx + Math.cos(a) * rr) + ' ' + fx(cy + Math.sin(a) * rr); }
  return 'M' + p(r2, a0) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + p(r2, a1) + 'L' + p(r1, a1) + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + p(r1, a0) + 'Z';
}
function windowFrame(fo, sh, t, r, T){ /* a deep reveal and a stone surround around a sheet */
  wash(fo, R(sh.x - 8, sh.y - 8, sh.w + 16, sh.h + 16), C.ultra, .6, 'washS');
  var sur = R(sh.x - t - 8, sh.y - t - 8, sh.w + 2 * t + 16, sh.h + 2 * t + 16) + R(sh.x - 8, sh.y - 8, sh.w + 16, sh.h + 16);
  evenodd(P(coat(fo, 'bodyF'), sur, T(mix(C.stone, C.cream, .25))));
  evenodd(M(coat(fo, 'washS', true), sur, T(C.ochre), .25));
  var cx = sh.x + sh.w / 2, key = 'M' + fx(cx - 20) + ' ' + fx(sh.y - t - 16) + 'H' + fx(cx + 20) + 'L' + fx(cx + 13) + ' ' + fx(sh.y - 6) + 'H' + fx(cx - 13) + 'Z';
  P(coat(fo, 'bodyF'), key, T(C.stone));
  var sill = R(sh.x - t - 28, sh.b + t, sh.w + 2 * t + 56, 16);
  P(coat(fo, 'bodyF'), sill, T(C.stone));
  wash(fo, band(r, sh.x - t - 28, sh.x + sh.w + t + 28, sh.b + t + 16, 3, sh.b + t + 34), T(C.violet), .45, 'washS');
  line(inkGroup(fo), sur + key + sill, 1.3, .7);
}

/* 10:40: the House wall, the real window set in it */
function drawS2(){
  var host = $('real-thing'), artEl = host.querySelector('.art'), W = Math.round(artEl.clientWidth), H = Math.round(artEl.clientHeight), Hb = H - EDGE;
  var bg = $('s2bg'), fo = $('s2fore'); pxSvg(bg, W, H); pxSvg(fo, W, H);
  var r = rng(41), T = ident, sh = rel(host.querySelector('.s2 .sheet'), artEl), pl = rel(host.querySelector('.s2 .plaque'), artEl);
  var t = 22, room = sh.x - t - 8, wide = room >= 64;
  paperRect(bg, 0, 0, W, H);
  var cx0 = -20, cx1 = W + 20;
  if (room > 240){ cx0 = sh.x - t - 8 - 140 - 70; cx1 = W - cx0; wallPx(bg, -20, -20, cx0 + 20, H + 40, 'magenta', r, T); wallPx(bg, cx1, -20, W - cx1 + 20, H + 40, 'teal', r, T);
    windowsPx(bg, -20, 60, cx0, Hb - 260, r, T, 'viridian'); windowsPx(bg, cx1, 60, W - cx1, Hb - 260, r, T, 'coral'); }
  wallPx(bg, cx0, -20, cx1 - cx0, H + 40, 'sun', r, T);
  wash(bg, band(r, -20, W + 20, Hb - 160, 4, H + 20), C.coral, .62, 'wash', 5);
  line(inkGroup(bg), curve(wobble(r, -20, W + 20, Hb - 160, 4, 70)), 1.2, .5);
  if (wide){ stonesPx(bg, Math.max(40, sh.x * .4), Hb - 250, 40, 60, r, T); stonesPx(bg, W - Math.max(40, sh.x * .4), pl.y + 70, 36, 54, r, T); }
  else stonesPx(bg, W - 54, pl.b + 26, 30, 20, r, T);
  if (W > 900){ var px = W - Math.max(26, sh.x * .22); P(coat(bg, 'bodyF'), R(px - 7, 40, 14, Hb - 60), T(C.terra)); line(inkGroup(bg), R(px - 7, 40, 14, Hb - 60) + 'M' + (px - 10) + ' 200h20M' + (px - 10) + ' ' + (Hb - 300) + 'h20', 1.2, .7); }
  eavePx(bg, -20, W + 20, -20, 84, r, T);
  windowFrame(fo, sh, t, r, T);
  flowerBoxPx(fo, sh.x - t + 6, sh.b + t + 18, sh.w + 2 * t - 12, r, T);
  if (wide){
    var swd = Math.min(126, room - 8);
    shutterPx(fo, sh.x - t - 10 - swd, sh.y - 14, swd, sh.h + 28, C.teal, T);
    shutterPx(fo, sh.r + t + 10, sh.y - 14, swd, sh.h + 28, C.teal, T);
    wash(fo, R(sh.r + t + 10 + swd, sh.y - 4, 16, sh.h + 20), C.violet, .4, 'washS');
    bougainPx(fo, -10, Hb - 520, Math.max(70, sh.x - t - 30), 500, r, T);
    bougainPx(fo, sh.x - t - swd - 60, sh.y - 120, swd + 160, 110, r, T);
  } else bougainPx(fo, W - 140, 70, 150, 90, r, T);
  if (W - pl.r > 200) lampPx(fo, pl.r + 110, pl.y + 34);
  cobblesPx(fo, Hb - 44, W, H, r, T);
}

/* 12:10: the House door, open; the Projects list stands in it */
function foreDoor(fo, W, H, gy, sh, r, T){
  var m = Math.max(28, Math.min(140, sh.w * .6)), x0 = sh.x - m, x1 = sh.r + m, top = sh.y - Math.max(92, Math.min(150, sh.w * .5));
  if (W - x1 < 90) x1 = W + 20;
  else { wallPx(fo, x1, top - 90, W - x1 + 20, gy - top + 100, 'violet', r, T); eavePx(fo, x1 - 8, W + 20, top - 130, 40, r, T); windowsPx(fo, x1, top - 70, W - x1, gy - top + 40, r, T, 'sun'); }
  wallPx(fo, x0, top, x1 - x0, gy - top + 10, 'coral', r, T);
  eavePx(fo, x0 - 18, x1 + 18, top - 44, 44, r, T);
  var j = 18, cx = sh.x + sh.w / 2, ax0 = sh.x - 6 - j, ax1 = sh.r + 6 + j, rise = Math.min(48, sh.w * .2), ay = sh.y - 4;
  wash(fo, R(sh.x - 7, sh.y - 7, sh.w + 14, sh.h + 14), C.ultra, .6, 'washS');
  var tran = 'M' + fx(sh.x - 6) + ' ' + fx(ay) + 'Q' + fx(cx) + ' ' + fx(ay - 2 * rise) + ' ' + fx(sh.r + 6) + ' ' + fx(ay) + 'Z';
  P(coat(fo, 'bodyF'), tran, T(C.pane));
  var arch = 'M' + fx(ax0) + ' ' + fx(ay) + 'Q' + fx(cx) + ' ' + fx(ay - 2 * (rise + j)) + ' ' + fx(ax1) + ' ' + fx(ay) + 'L' + fx(sh.r + 6) + ' ' + fx(ay) + 'Q' + fx(cx) + ' ' + fx(ay - 2 * rise) + ' ' + fx(sh.x - 6) + ' ' + fx(ay) + 'Z';
  var jambs = R(ax0, ay, j, sh.b - ay + 8) + R(sh.r + 6, ay, j, sh.b - ay + 8);
  var gs = coat(fo, 'bodyF'); P(gs, arch + jambs, T(mix(C.stone, C.cream, .2)));
  M(coat(fo, 'washS', true), arch + jambs, T(C.ochre), .28);
  var spokes = '', vous = '';
  for (var i = 1; i < 6; i++){ var tt = i / 6, u = 1 - tt, qx = u * u * (sh.x - 6) + 2 * u * tt * cx + tt * tt * (sh.r + 6), qy = u * u * ay + 2 * u * tt * (ay - 2 * rise) + tt * tt * ay; spokes += 'M' + fx(cx) + ' ' + fx(ay) + 'L' + fx(qx) + ' ' + fx(qy); }
  for (i = 1; i < 9; i++){ var t2 = i / 9, u2 = 1 - t2, ix = u2 * u2 * (sh.x - 6) + 2 * u2 * t2 * cx + t2 * t2 * (sh.r + 6), iy = u2 * u2 * ay + 2 * u2 * t2 * (ay - 2 * rise) + t2 * t2 * ay, ox = u2 * u2 * ax0 + 2 * u2 * t2 * cx + t2 * t2 * ax1, oy = u2 * u2 * ay + 2 * u2 * t2 * (ay - 2 * (rise + j)) + t2 * t2 * ay; vous += 'M' + fx(ix) + ' ' + fx(iy) + 'L' + fx(ox) + ' ' + fx(oy); }
  var k = inkGroup(fo); line(k, spokes + 'M' + fx(sh.x - 6) + ' ' + fx(ay) + 'H' + fx(sh.r + 6), 1, .6); line(k, arch + jambs + vous, 1.3, .7);
  if (m > 64){ /* the door leaves, opened back against the wall */
    var lw = Math.min(m - 30, sh.w * .32), L = 'M' + fx(ax0 - 2) + ' ' + fx(sh.y + 2) + 'L' + fx(ax0 - lw) + ' ' + fx(sh.y + 14) + 'L' + fx(ax0 - lw) + ' ' + fx(sh.b - 8) + 'L' + fx(ax0 - 2) + ' ' + fx(sh.b + 6) + 'Z';
    var Rr = 'M' + fx(ax1 + 2) + ' ' + fx(sh.y + 2) + 'L' + fx(ax1 + lw) + ' ' + fx(sh.y + 14) + 'L' + fx(ax1 + lw) + ' ' + fx(sh.b - 8) + 'L' + fx(ax1 + 2) + ' ' + fx(sh.b + 6) + 'Z';
    P(coat(fo, 'bodyF'), L + Rr, T(mix(C.teal, C.viridian, .35)));
    M(coat(fo, 'washS', true), L, T(C.ultra), .25);
    var pn = '', hh = sh.b - sh.y; [ .08, .55 ].forEach(function(f0){ pn += 'M' + fx(ax0 - lw + 8) + ' ' + fx(sh.y + 14 + hh * f0) + 'L' + fx(ax0 - 8) + ' ' + fx(sh.y + 8 + hh * f0) + 'L' + fx(ax0 - 8) + ' ' + fx(sh.y + hh * (f0 + .36)) + 'L' + fx(ax0 - lw + 8) + ' ' + fx(sh.y + 6 + hh * (f0 + .36)) + 'Z'; pn += 'M' + fx(ax1 + lw - 8) + ' ' + fx(sh.y + 14 + hh * f0) + 'L' + fx(ax1 + 8) + ' ' + fx(sh.y + 8 + hh * f0) + 'L' + fx(ax1 + 8) + ' ' + fx(sh.y + hh * (f0 + .36)) + 'L' + fx(ax1 + lw - 8) + ' ' + fx(sh.y + 6 + hh * (f0 + .36)) + 'Z'; });
    line(inkGroup(fo), L + Rr + pn, 1.2, .7);
  }
  var steps = R(ax0 - 16, sh.b + 8, ax1 - ax0 + 32, 12) + R(ax0 - 34, sh.b + 20, ax1 - ax0 + 68, 12);
  P(coat(fo, 'bodyF'), steps, T(C.stone)); M(coat(fo, 'washS', true), R(ax0 - 34, sh.b + 26, ax1 - ax0 + 68, 6), T(C.violet), .3);
  line(inkGroup(fo), steps, 1.2, .7);
  var side = (x1 - ax1) > (ax0 - x0) ? 1 : -1, room = side > 0 ? x1 - ax1 - (m > 64 ? Math.min(m - 30, sh.w * .32) : 0) : ax0 - x0 - (m > 64 ? Math.min(m - 30, sh.w * .32) : 0);
  if (room > 70 || (side > 0 && W - ax1 > 200)){ /* a lemon tree in a pot by the door */
    var lx = side > 0 ? Math.min(W - 60, ax1 + Math.max(70, Math.min(m, 120))) : ax0 - Math.max(70, Math.min(m, 120)), py = sh.b + 32;
    var pot = 'M' + fx(lx - 26) + ' ' + fx(py - 50) + 'H' + fx(lx + 26) + 'L' + fx(lx + 18) + ' ' + fx(py) + 'H' + fx(lx - 18) + 'Z';
    var gl = coat(fo, 'bodyF'); P(gl, pot, T(C.terra)); P(gl, R(lx - 2, py - 110, 4, 62), T(C.wood));
    var crown = blob(r, lx, py - 140, 52, 42, 10) + blob(r, lx - 30, py - 118, 30, 24, 8) + blob(r, lx + 30, py - 122, 30, 24, 8);
    P(gl, crown, T(C.green)); M(coat(fo, 'washS', true), crown, T(C.viridian), .35);
    var lem = ''; for (i = 0; i < 9; i++) lem += blob(r, lx + (r() - .5) * 90, py - 160 + r() * 70, 6, 4.5, 6);
    P(coat(fo, 'bodyF'), lem, T(C.sun));
    line(inkGroup(fo), pot + 'M' + fx(lx - 26) + ' ' + fx(py - 44) + 'H' + fx(lx + 26), 1.2, .7);
  }
}
/* 13:30: the harbour notice board, the return summary pinned to it */
function foreBoard(fo, W, H, gy, sh, r, T){
  var t = 20, bx = sh.x - t, by = sh.y - t, bw = sh.w + 2 * t, bh = sh.h + 2 * t, pw = 18;
  var posts = R(bx + 26, by + bh - 6, pw, gy - by - bh + 16) + R(bx + bw - 26 - pw, by + bh - 6, pw, gy - by - bh + 16);
  P(coat(fo, 'bodyF'), posts, T(C.wood)); M(coat(fo, 'washS', true), posts, T(C.ultra), .2);
  var bd = R(bx, by, bw, bh);
  P(coat(fo, 'bodyF'), bd, T(mix(C.viridian, C.teal, .25)));
  var gg = coat(fo, 'washS', true); M(gg, bd, T(C.viridian), .3); rimP(gg, bd, T(C.ultra), 3, .5);
  var rd = 'M' + fx(bx - 28) + ' ' + fx(by + 2) + 'L' + fx(bx + 14) + ' ' + fx(by - 40) + 'L' + fx(bx + bw - 14) + ' ' + fx(by - 40) + 'L' + fx(bx + bw + 28) + ' ' + fx(by + 2) + 'Z';
  P(coat(fo, 'bodyF'), rd, T(C.terra));
  var td = ''; for (var yy = by - 4; yy > by - 38; yy -= 9){ var f = (by + 2 - yy) / 42, xl = bx - 28 + 42 * f, xr = bx + bw + 28 - 42 * f; td += 'M' + fx(xl) + ' ' + fx(yy); for (var xx = xl; xx < xr - 14; xx += 14) td += 'q7 5 14 0'; }
  var g2 = coat(fo, 'washS', true); M(g2, rd, T(C.brick), .25); M(g2, R(bx, by, bw, 20), T(C.ultra), .35);
  var k = inkGroup(fo); line(k, bd + R(bx + 7, by + 7, bw - 14, bh - 14) + rd + posts, 1.3, .75); line(k, td, .8, .5);
  var left = bx > 150, rx = left ? bx - 80 : bx + bw + 80;
  if (left || W - (bx + bw) > 160){ /* a lifebuoy on its post, striped */
    var ry = by + 70, ring = '', ringC = '';
    P(coat(fo, 'bodyF'), R(rx - 7, ry, 14, gy - ry + 8), T(C.wood));
    for (var i = 0; i < 8; i++){ var a0 = i / 8 * Math.PI * 2, a1 = (i + 1) / 8 * Math.PI * 2; if (i % 2) ring += sector(rx, ry, 19, 34, a0, a1); else ringC += sector(rx, ry, 19, 34, a0, a1); }
    var gb = coat(fo, 'bodyF'); P(gb, ringC, C.cream); P(gb, ring, T(C.coral));
    M(coat(fo, 'washS', true), sector(rx, ry, 19, 34, .2, 2.6), T(C.ultra), .2);
    line(inkGroup(fo), circ(rx, ry, 34) + circ(rx, ry, 19) + 'M' + fx(rx - 30) + ' ' + fx(ry - 16) + 'Q' + fx(rx) + ' ' + fx(ry - 50) + ' ' + fx(rx + 30) + ' ' + fx(ry - 16), 1.3, .75);
  }
  var bx2 = left ? bx + bw + 60 : bx - 60;
  if (bx2 > 40 && bx2 < W - 40){ /* a bollard with its rope */
    var bol = 'M' + fx(bx2 - 16) + ' ' + fx(gy + 6) + 'V' + fx(gy - 30) + 'Q' + fx(bx2 - 24) + ' ' + fx(gy - 40) + ' ' + fx(bx2) + ' ' + fx(gy - 44) + 'Q' + fx(bx2 + 24) + ' ' + fx(gy - 40) + ' ' + fx(bx2 + 16) + ' ' + fx(gy - 30) + 'V' + fx(gy + 6) + 'Z';
    P(coat(fo, 'bodyF'), bol, T(mix(C.prussian, C.ink, .3)));
    var rope = ''; for (i = 0; i < 4; i++) rope += 'M' + fx(bx2 - 22) + ' ' + fx(gy - 12 - i * 5) + 'Q' + fx(bx2) + ' ' + fx(gy - 4 - i * 5) + ' ' + fx(bx2 + 22) + ' ' + fx(gy - 12 - i * 5);
    var kr = inkGroup(fo); line(kr, bol, 1.2, .7); el('path', {d:rope, stroke:T(C.ochre), 'stroke-width':4, fill:'none', 'stroke-linecap':'round'}, coat(fo, 'bodyF')); line(kr, rope, .7, .6);
  }
}
/* 15:00: the keeper's window at the foot of the lighthouse */
function foreKeeper(fo, W, H, gy, sh, r, T){
  var m = Math.max(26, Math.min(120, sh.w * .32)), x0 = sh.x - m, x1 = sh.r + m, top = sh.y - Math.max(84, Math.min(120, sh.h * .45));
  var tw = Math.max(120, Math.min(210, W * .14)), tcx = Math.min(W - tw * .25, x1 + tw * .3), hb = tw / 2, ht = hb * .82, i;
  var tower = 'M' + fx(tcx - hb) + ' ' + fx(gy) + 'L' + fx(tcx - ht) + ' -40L' + fx(tcx + ht) + ' -40L' + fx(tcx + hb) + ' ' + fx(gy) + 'Z';
  P(coat(fo, 'bodyF'), tower, C.cream);
  var sd = '', sl = '', bandH = 120;
  function hwAt(y){ return hb - (hb - ht) * (gy - y) / (gy + 40); }
  for (var y = gy, n = 0; y > -40; y -= bandH, n++){
    var y2 = Math.max(-40, y - bandH);
    sl += 'M' + fx(tcx - hwAt(y)) + ' ' + fx(y) + 'Q' + fx(tcx) + ' ' + fx(y + 14) + ' ' + fx(tcx + hwAt(y)) + ' ' + fx(y);
    if (n % 2 === 0) sd += 'M' + fx(tcx - hwAt(y)) + ' ' + fx(y) + 'Q' + fx(tcx) + ' ' + fx(y + 14) + ' ' + fx(tcx + hwAt(y)) + ' ' + fx(y) + 'L' + fx(tcx + hwAt(y2)) + ' ' + fx(y2) + 'Q' + fx(tcx) + ' ' + fx(y2 + 14) + ' ' + fx(tcx - hwAt(y2)) + ' ' + fx(y2) + 'Z';
  }
  P(coat(fo, 'bodyF'), sd, T(C.coral));
  var gt = coat(fo, 'washS', true); M(gt, sd, T(C.brick), .22); M(gt, 'M' + fx(tcx + hb * .35) + ' ' + fx(gy) + 'L' + fx(tcx + ht * .35) + ' -40L' + fx(tcx + ht) + ' -40L' + fx(tcx + hb) + ' ' + fx(gy) + 'Z', T(C.ultra), .28);
  P(coat(fo, 'bodyF'), R(tcx - 7, gy - 420, 14, 26), T(C.pane));
  var kt = inkGroup(fo); line(kt, 'M' + fx(tcx - hb) + ' ' + fx(gy) + 'L' + fx(tcx - ht) + ' -40M' + fx(tcx + hb) + ' ' + fx(gy) + 'L' + fx(tcx + ht) + ' -40', 1.6, .8); line(kt, sl, 1, .5);
  /* the cottage, whitewashed, violet shutters */
  wallPx(fo, x0, top, x1 - x0, gy - top + 10, 'teal', r, T);
  M(coat(fo, 'washS', true), R(x0 + (x1 - x0) * .7, top, (x1 - x0) * .3, gy - top), T(C.ultra), .14);
  eavePx(fo, x0 - 16, x1 + 16, top - 40, 40, r, T);
  windowFrame(fo, sh, 16, r, T);
  if (m >= 56){ var swd = Math.min(96, m - 18); shutterPx(fo, sh.x - 16 - 10 - swd, sh.y - 10, swd, sh.h + 20, C.sun, T); shutterPx(fo, sh.r + 16 + 10, sh.y - 10, swd, sh.h + 20, C.sun, T); }
  flowerBoxPx(fo, sh.x - 10, sh.b + 34, sh.w + 20, r, T);
  if (x0 > 160){ /* a bench against the wall */
    var bxx = x0 - 140, byy = gy - 40, bench = R(bxx, byy, 120, 10) + R(bxx + 10, byy + 10, 8, 30) + R(bxx + 102, byy + 10, 8, 30) + R(bxx, byy - 40, 120, 8);
    P(coat(fo, 'bodyF'), bench, T(mix(C.ultra, C.teal, .3))); line(inkGroup(fo), bench, 1.1, .7);
  }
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
var ROWF = {1:foreDoor, 2:foreBoard, 3:foreKeeper, 4:foreKiosk};
function drawRow(n){
  var host = $('f' + n), artEl = host.querySelector('.art'), W = Math.round(artEl.clientWidth), H = Math.round(artEl.clientHeight), Hb = H - EDGE, fo = $('fore' + n);
  pxSvg(fo, W, H);
  var sh = rel(host.querySelector('.sheet'), artEl), gy = Hb - 28, r = rng(60 + n), T = ROWS[n].T;
  ROWF[n](fo, W, H, gy, sh, r, T);
  cobblesPx(fo, gy, W, H, r, T);
}

/* ---------- wet edges: every painted band stops at a drying wash line over the next ---------- */
function edges(){
  document.querySelectorAll('.band > .art').forEach(function(a, n){
    if (a.parentElement.classList.contains('last')) return;
    var W = Math.max(1, Math.round(a.clientWidth)), r = rng(300 + n), pts = wobble(r, -20, W + 20, 30, 7, 46), cd = curve(pts);
    var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + cd + "L" + (W + 40) + " -4L-40 -4Z' fill='#000'/></svg>";
    a.style.setProperty('--em', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")');
    a.classList.add('masked');
    var rim = a.querySelector('svg.rim');
    if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector('.paper')); }
    rim.setAttribute('viewBox', '0 0 ' + W + ' ' + EDGE); rim.setAttribute('preserveAspectRatio', 'none');
    while (rim.firstChild) rim.removeChild(rim.firstChild);
    var col = a.getAttribute('data-rim') || C.ultra, g = el('g', {fill:'none', stroke:col, style:'mix-blend-mode:multiply'}, rim);
    el('path', {d:cd, 'stroke-width':7, 'stroke-opacity':.32}, g);
    el('path', {d:cd, 'stroke-width':2.4, 'stroke-opacity':.55}, g);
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
var layoutT = 0, lastW = 0;
function doLayout(){
  placeCrops();
  document.querySelectorAll('.sheet,.panel,.plaque').forEach(inkFrame);
  drawS2(); [1, 2, 3, 4].forEach(drawRow);
  if (innerWidth !== lastW) { edges(); lastW = innerWidth; }
  frame();
}
function layout(){ clearTimeout(layoutT); layoutT = setTimeout(doLayout, 90); }
window.__placeSheet = layout;
addEventListener('resize', layout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
if ('ResizeObserver' in window) { var ro = new ResizeObserver(layout); document.querySelectorAll('.band').forEach(function(b){ ro.observe(b); }); }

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
  var house = COVE.town.fronts.reduce(function(b, f){ return Math.abs(f.x + f.w / 2 - 150) < Math.abs(b.x + b.w / 2 - 150) ? f : b; });
  function geo(){
    var L = mapPt(covePlace, COVE.LH.lantern[0], COVE.LH.lantern[1]), Hs = mapPt(covePlace, 760 + house.x + house.w / 2, 792 - house.h * .55);
    lit.setAttribute('transform', tr(covePlace.m[0], covePlace.m[1], covePlace.m[2]));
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
  settle:function(){ nudgeOff = true; document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); cur = target; apply(); doLayout(); },
  lamp:function(on){ window.__lamp(on); }
};

doLayout();
