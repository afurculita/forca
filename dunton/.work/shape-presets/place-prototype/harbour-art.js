/* The Harbour watercolour toolkit, copied unchanged from
   .work/hero-worlds-colour/harbour-rhythm/src/art.js (the founder's picked hero world).
   Wrapped so its short helper names stay out of the prototype's scope. */
(function(){
'use strict';
/* ================= toolkit: watercolour and ink, after greek-colour-meander-calm.html ================= */
var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  ultra:'#2F4FA8', viridian:'#1F8A7A', ochre:'#D99A3A', brick:'#B84A32', terra:'#C9693F', cer:'#7EC3E6', prussian:'#1E3557',
  olive:'#7D8F55', green:'#3F8A5F', pane:'#33467A', stone:'#E6CFA6', lamp:'#FFD45E', wood:'#9A6B43'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return (Math.round(v * 10) / 10).toString(); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function pick(r, a){ return a[(r() * a.length) | 0]; }
function hex(c){ return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t){ var x = hex(a), y = hex(b); return '#' + x.map(function(v, i){ var m = Math.round(v + (y[i] - v) * t); return (m < 16 ? '0' : '') + m.toString(16); }).join(''); }
function ident(c){ return c; }
function toneT(to, t){ return function(c){ return mix(c, to, t); }; }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'v' + fx(h) + 'h' + fx(-w) + 'Z'; }
function tr(x, y, s){ return 'translate(' + fx(x) + ' ' + fx(y) + ') scale(' + (+s).toFixed(4) + ')'; }
function circ(x, y, r){ return 'M' + fx(x - r) + ' ' + fx(y) + 'a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(2 * r) + ' 0a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(-2 * r) + ' 0Z'; }

/* One wash: a fill and a denser rim on the same shape, displaced together, glazed with multiply. */
function wash(parent, d, color, op, f, rim){
  var g = el('g', {filter:'url(#' + (f || 'wash') + ')', opacity:op, style:'mix-blend-mode:multiply'}, parent);
  el('path', {d:d, fill:color, 'fill-opacity':.8}, g);
  if (rim) el('path', {d:d, fill:'none', stroke:color, 'stroke-width':rim, 'stroke-opacity':.6, 'stroke-linejoin':'round'}, g);
  return g;
}
function body(parent, d, color, op){ var g = el('g', {filter:'url(#bodyF)', opacity:op == null ? 1 : op}, parent); el('path', {d:d, fill:color}, g); return g; }
/* lifting: a damp brush takes pigment back to the paper (clouds, haze) */
function lift(parent, d, op, f){ var g = el('g', {filter:'url(#' + (f || 'wet') + ')', opacity:op}, parent); el('path', {d:d, fill:C.cream}, g); return g; }
/* one filtered coat that holds many shapes: far fewer filters than one per shape */
function coat(parent, f, multiply, op){ var a = {filter:'url(#' + f + ')'}; if (multiply) a.style = 'mix-blend-mode:multiply'; if (op != null) a.opacity = op; return el('g', a, parent); }
function P(g, d, col, op){ var a = {d:d, fill:col}; if (op != null && op < 1) a['fill-opacity'] = (+op).toFixed(3); return el('path', a, g); }
function M(g, d, col, op){ var p = P(g, d, col, op); p.setAttribute('style', 'mix-blend-mode:multiply'); return p; }
function rimP(g, d, col, w, op){ return el('path', {d:d, fill:'none', stroke:col, 'stroke-width':w, 'stroke-opacity':op == null ? .55 : op, 'stroke-linejoin':'round'}, g); }
function inkGroup(parent, extra){ return el('g', Object.assign({filter:'url(#nib)', fill:'none', stroke:C.ink, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, extra || {}), parent); }
function line(g, d, w, op){ if (d) el('path', {d:d, 'stroke-width':w || 1.6, opacity:op == null ? .85 : op}, g); }
function paperRect(svg, x, y, w, h){ el('rect', {x:x, y:y, width:w, height:h, fill:C.cream}, svg); }

/* ---------- shape makers: wobbly edges, blobs, clouds ---------- */
function wobble(r, x0, x1, y, amp, step){
  var pts = [], p1 = r() * 6.28, p2 = r() * 6.28, f1 = .003 + r() * .004, f2 = .011 + r() * .01;
  for (var x = x0; x <= x1 + step; x += step) pts.push([x, y + Math.sin(x * f1 + p1) * amp + Math.sin(x * f2 + p2) * amp * .45 + (r() - .5) * amp * .3]);
  return pts;
}
function curve(pts){ /* open Catmull-Rom through the points */
  var d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (var i = 0; i < pts.length - 1; i++){
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += 'C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d;
}
function through(pts){ var c = curve(pts); return c.slice(c.indexOf('C')); }
function band(r, x0, x1, top, amp, bottom){ return curve(wobble(r, x0, x1, top, amp, 70)) + 'L' + x1 + ' ' + bottom + 'L' + x0 + ' ' + bottom + 'Z'; }
/* a band with its own wobbly top AND bottom, so colours keep to their own heights */
function band2(r, x0, x1, top, bot, amp){
  var a = wobble(r, x0, x1, top, amp, 70), b = wobble(r, x0, x1, bot, amp, 70).reverse();
  return curve(a) + 'L' + fx(b[0][0]) + ' ' + fx(b[0][1]) + through(b) + 'Z';
}
function blob(r, cx, cy, rx, ry, n){
  var pts = [], ph = r() * 6.28, i;
  for (i = 0; i < n; i++){ var a = ph + i / n * 6.283, k = .78 + r() * .4; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  var d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (i = 0; i < n; i++){
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += 'C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d + 'Z';
}
function cloud(r, cx, cy, rx, ry){
  return blob(r, cx, cy, rx * .62, ry, 9) + blob(r, cx - rx * .48, cy + ry * .3, rx * .5, ry * .7, 8) + blob(r, cx + rx * .45, cy + ry * .25, rx * .55, ry * .75, 8);
}

/* ---------- sky and sea, painted per hour of the day ---------- */
/* S.bands: [colour, op, top, bottom, rim, amp] as shares of the horizon. Each band keeps to its own height. */
function sky(svg, W, hz, seed, S){
  var r = rng(seed), g;
  if (S.base){ P(coat(svg, 'bodyF'), band2(r, -300, W + 300, -900, (S.base[2] - .22) * hz, 16), S.base[0], S.base[1]); P(coat(svg, 'wet', false, S.base[1]), band2(r, -300, W + 300, -900, S.base[2] * hz, 30), S.base[0]); }
  g = coat(svg, 'wet', true);
  (S.bands || []).forEach(function(b){
    var top = b[2] <= 0 ? -900 : b[2] * hz, bot = b[3] == null ? hz + 30 : b[3] * hz, amp = b[5] == null ? 10 + hz * .03 : b[5], d = band2(r, -300, W + 300, top, bot, amp);
    M(g, d, C[b[0]] || b[0], b[1] * .85);
    if (b[4]) rimP(g, d, C[b[0]] || b[0], b[4], b[1] * .6);
  });
  (S.blobs || []).forEach(function(b){ M(g, blob(r, b[2] * W, b[3] * hz, b[4] * W, b[5] * hz, 9), C[b[0]] || b[0], b[1] * .85); });
  if (S.clouds){
    var gu = coat(svg, 'wet', true, S.underOp || .18), gl = coat(svg, 'wet', false, S.liftOp || .9);
    S.clouds.forEach(function(c){
      var cx = c[0] * W, cy = c[1] * hz, rx = c[2] * W, ry = c[3] * hz;
      P(gu, blob(r, cx + rx * .06, cy + ry * .7, rx * .95, ry * .42, 9), C[S.under || 'ultra']);
      P(gl, cloud(r, cx, cy, rx, ry), S.cloudCol || C.cream);
    });
  }
}
/* cols: [colour, op, top as a share of the sea depth] */
function seaBase(svg, W, hz, bot, seed, cols){
  var r = rng(seed), D = bot - hz, g = coat(svg, 'washSea', true);
  M(g, R(-300, hz + 2, W + 600, D + 900), C[cols[0][0]] || cols[0][0], cols[0][1] * .85);
  for (var i = 1; i < cols.length; i++) M(g, band(r, -300, W + 300, hz + D * cols[i][2], 8, bot + 900), C[cols[i][0]] || cols[i][0], cols[i][1] * .85);
  return g;
}
function streaks(svg, W, hz, bot, seed, n, col, op){
  var r = rng(seed), D = bot - hz, k = Math.max(.6, W / 1600), g = el('g', {filter:'url(#washS)', fill:'none', stroke:col || C.cream, 'stroke-linecap':'round', opacity:op == null ? 1 : op}, svg);
  for (var i = 0; i < n; i++){
    var t = r(), y = hz + 10 + (D - 16) * Math.pow(t, 1.35), dep = (y - hz) / D, x = -100 + r() * (W + 200), len = (30 + 260 * dep * (.4 + r())) * k;
    el('path', {d:'M' + fx(x) + ' ' + fx(y) + 'q' + fx(len / 2) + ' ' + fx((r() - .5) * 3) + ' ' + fx(len) + ' 0', 'stroke-width':((1.1 + 4.2 * dep) * k).toFixed(2), opacity:(.45 + .4 * r()).toFixed(2)}, g);
  }
  return g;
}
function ripples(svg, W, hz, bot, seed, n, op){
  var r = rng(seed), k = inkGroup(svg, {opacity:op == null ? .5 : op}), D = bot - hz, s = Math.max(.6, W / 1600), d = '';
  for (var i = 0; i < n; i++){
    var t = r(), y = hz + 14 + (D - 20) * Math.pow(t, 1.3), dep = (y - hz) / D, x = -40 + r() * (W + 80), len = (14 + 64 * dep) * s;
    d += 'M' + fx(x) + ' ' + fx(y) + 'q' + fx(len / 2) + ' ' + fx(-2 - 3 * dep) + ' ' + fx(len) + ' 0';
  }
  line(k, d, 1.1, .8);
}
/* wind on the water: short broken strokes, dark troughs and pale crests */
function chop(svg, W, hz, bot, seed, n){
  var r = rng(seed), D = bot - hz, g = el('g', {filter:'url(#washS)', fill:'none', 'stroke-linecap':'round'}, svg);
  for (var i = 0; i < n; i++){
    var t = r(), y = hz + 8 + (D - 12) * Math.pow(t, 1.25), dep = (y - hz) / D, x = -60 + r() * (W + 120), len = (10 + 50 * dep) * (.6 + r() * .8);
    el('path', {d:'M' + fx(x) + ' ' + fx(y) + 'q' + fx(len * .5) + ' ' + fx(-(2 + 5 * dep)) + ' ' + fx(len) + ' ' + fx(1 + dep * 2), stroke:r() < .55 ? C.ultra : C.cream, 'stroke-width':(1 + 3.4 * dep).toFixed(2), opacity:(.35 + .45 * r()).toFixed(2)}, g);
  }
}
function whitecaps(svg, W, hz, bot, seed, n){
  var r = rng(seed), D = bot - hz, g = coat(svg, 'bodyF'), d = '';
  for (var i = 0; i < n; i++){
    var t = r(), y = hz + 10 + (D - 14) * Math.pow(t, 1.2), dep = (y - hz) / D, x = -40 + r() * (W + 80), w = 6 + 30 * dep;
    d += 'M' + fx(x) + ' ' + fx(y) + 'q' + fx(w / 2) + ' ' + fx(-(3 + 5 * dep)) + ' ' + fx(w) + ' 0q' + fx(-w / 2) + ' ' + fx(1.6) + ' ' + fx(-w) + ' 0Z';
  }
  P(g, d, C.cream, .95);
}
/* sun on the water: a few lifted, warm strokes */
function glints(svg, cx, hz, n, w, col, op){
  var g = el('g', {filter:'url(#washS)', fill:'none', stroke:C[col] || col || C.sun, 'stroke-linecap':'round', opacity:op == null ? 1 : op}, svg), r = rng(cx | 0);
  for (var i = 0; i < n; i++){
    var y = hz + 8 + i * 10 + r() * 6, len = w - i * w / (n + 4) + r() * 40, x = cx - len / 2 + (r() - .5) * 50;
    el('path', {d:'M' + fx(x) + ' ' + fx(y) + 'l' + fx(len) + ' 0', 'stroke-width':(2.6 + i * .35).toFixed(1), opacity:(.7 - i * .035).toFixed(2), style:'mix-blend-mode:screen'}, g);
  }
}
/* low headlands on the horizon: [x0, x1, height] */
function farShore(svg, hz, col, op, xs){
  var g = coat(svg, 'wash', true, op);
  xs.forEach(function(a){
    var x0 = a[0], x1 = a[1], h = a[2], m = (x0 + x1) / 2, L = x1 - x0;
    var d = 'M' + x0 + ' ' + (hz + 4) + 'C' + fx(x0 + L * .15) + ' ' + fx(hz - h * .6) + ' ' + fx(m - L * .18) + ' ' + fx(hz - h) + ' ' + fx(m) + ' ' + fx(hz - h) + 'C' + fx(m + L * .2) + ' ' + fx(hz - h) + ' ' + fx(x1 - L * .14) + ' ' + fx(hz - h * .5) + ' ' + x1 + ' ' + (hz + 4) + 'Z';
    P(g, d, C[col] || col, .85); rimP(g, d, C[col] || col, 3, .5);
  });
}

/* ================= the hill town: houses stacked up a terraced hill ================= */
/* Local coordinates: the quay at y = 0, the town running x 0..940 to the right, the hill rising to about -600. */
var HILL = [[-140,6],[-60,-8],[30,-70],[140,-170],[260,-280],[380,-385],[500,-480],[610,-560],[700,-598],[780,-606],[860,-580],[950,-532],[1040,-502],[1140,-488],[1260,-482]];
function hillAt(x){
  var H = HILL; if (x <= H[0][0]) return H[0][1];
  for (var i = 1; i < H.length; i++) if (x <= H[i][0]) { var a = H[i - 1], b = H[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  return H[H.length - 1][1];
}
var WALLS = ['coral','sun','magenta','sun','coral','teal','violet','ochre','cream','magenta','coral','sun','violet','teal','coral'];
var WMIX = {coral:.04, sun:0, magenta:.08, teal:.2, violet:.36, ochre:.04, cream:0};
var SHUT = {coral:['viridian','teal','ultra'], sun:['viridian','ultra','teal','coral'], magenta:['viridian','teal','sun'], teal:['coral','sun','ultra'],
  violet:['sun','viridian','teal'], ochre:['viridian','teal','ultra'], cream:['ultra','viridian','coral','teal','magenta']};
function rowCoats(parent){ return {b:coat(parent, 'bodyF'), g:coat(parent, 'washS', true), k:inkGroup(parent)}; }
function slats(x, y, w, h, st){ var d = ''; for (var yy = y + st; yy < y + h - st * .3; yy += st) d += 'M' + fx(x + .4) + ' ' + fx(yy) + 'h' + fx(w - .8); return d; }

function house(G, x, b, w, h, s, front, o, r, T, out, forced){
  var cn = forced || pick(r, WALLS), top = b - h, d = R(x, top, w, h);
  P(G.b, d, T(mix(C[cn], C.cream, WMIX[cn])));
  /* the roof: hipped or gabled, terracotta, courses of tiles */
  var oh = 3 * s, rh = (8 + r() * 8) * s, gable = r() < .3, apexY, rd;
  if (gable) { apexY = top - rh * 1.45; rd = 'M' + fx(x - oh) + ' ' + fx(top + 1) + 'L' + fx(x + w / 2) + ' ' + fx(apexY) + 'L' + fx(x + w + oh) + ' ' + fx(top + 1) + 'Z'; }
  else { apexY = top - rh; rd = 'M' + fx(x - oh) + ' ' + fx(top + 1) + 'L' + fx(x + w * .12) + ' ' + fx(apexY) + 'L' + fx(x + w * .88) + ' ' + fx(apexY) + 'L' + fx(x + w + oh) + ' ' + fx(top + 1) + 'Z'; }
  P(G.b, rd, T(mix(C.terra, C.brick, r() * .55)));
  /* windows with shutters, some shut; lit ones at dusk are opaque lamp paint */
  var floors = Math.max(1, Math.floor((h - 20 * s) / (28 * s))), cols = Math.max(1, Math.round(w / (22 * s)));
  var ww = 7.4 * s, wh = 11.5 * s, sw = 3.8 * s, sh = T(C[pick(r, SHUT[cn])]);
  var dark = '', lit = '', shut = '', ink = '', sl = '', gfl = front ? 30 * s : 0;
  for (var f = 0; f < floors; f++){
    var wy = top + 11 * s + f * 28 * s;
    if (wy + wh > b - gfl - 4 * s) break;
    for (var c = 0; c < cols; c++){
      var wx = x + (c + .5) * w / cols - ww / 2;
      if (r() < .16) { shut += R(wx, wy, ww, wh); sl += slats(wx, wy, ww, wh, 2.6 * s); }
      else {
        if (o.lit && r() < o.lit) { lit += R(wx, wy, ww, wh); out.lit.push([wx + ww / 2, wy + wh, front]); } else dark += R(wx, wy, ww, wh);
        shut += R(wx - sw - .5 * s, wy, sw, wh) + R(wx + ww + .5 * s, wy, sw, wh);
      }
      ink += 'M' + fx(wx - .4 * s) + ' ' + fx(wy + wh + 1.3 * s) + 'h' + fx(ww + .8 * s);
    }
  }
  /* the ground floor on the quay: a boat arch and a door */
  if (front){
    var aw = w * (.36 + r() * .14), ax = x + w * .1 + r() * (w * .8 - aw), ah = 25 * s, dw = 8 * s;
    var ad = 'M' + fx(ax) + ' ' + fx(b) + 'V' + fx(b - ah + aw / 2) + 'A' + fx(aw / 2) + ' ' + fx(aw / 2) + ' 0 0 1 ' + fx(ax + aw) + ' ' + fx(b - ah + aw / 2) + 'V' + fx(b) + 'Z';
    if (o.lit && r() < o.lit * 1.3) { lit += ad; out.lit.push([ax + aw / 2, b, true]); } else dark += ad;
    var dx = ax > x + w / 2 ? x + w * .1 : x + w * .9 - dw;
    if (dx + dw < ax - 2 * s || dx > ax + aw + 2 * s) { P(G.b, R(dx, b - 18 * s, dw, 18 * s), T(C[pick(r, SHUT[cn])])); ink += 'M' + fx(dx) + ' ' + fx(b) + 'V' + fx(b - 18 * s) + 'H' + fx(dx + dw) + 'V' + fx(b); }
    ink += ad.replace(/Z$/, '');
  }
  if (dark) P(G.b, dark, T(C.pane));
  if (shut) P(G.b, shut, sh);
  if (lit) P(G.b, lit, C.lamp);
  /* balcony */
  if (r() < .3 && floors > 2){
    var by = top + 11 * s + (1 + ((r() * (floors - 2)) | 0)) * 28 * s + wh + 1.5 * s;
    ink += 'M' + fx(x + w * .16) + ' ' + fx(by) + 'h' + fx(w * .68) + 'M' + fx(x + w * .16) + ' ' + fx(by - 6 * s) + 'h' + fx(w * .68);
    for (var bx = x + w * .16; bx <= x + w * .84; bx += 2.6 * s) ink += 'M' + fx(bx) + ' ' + fx(by) + 'v' + fx(-6 * s);
  }
  /* glazes: a second coat with a drying rim, the turned side in shade, the eave's shadow, old plaster, roof shading */
  M(G.g, d, T(C[cn]), .22); rimP(G.g, d, T(C[cn]), 2.2 * s, .55);
  M(G.g, R(x + w * .8, top, w * .2, h), T(C.ultra), .2);
  M(G.g, R(x, top, w, 6 * s), T(C.violet), .32);
  if (r() < .35) M(G.g, blob(r, x + w * r(), top + h * (.3 + r() * .5), w * .32, h * .12, 7), T(C.ochre), .28);
  M(G.g, rd, T(C.brick), .2);
  if (r() < .16){ /* bougainvillea down one corner */
    var gx = r() < .5 ? x + 3 * s : x + w - 3 * s, gy = top + h * (.2 + r() * .35);
    for (var q = 0; q < 7; q++) M(G.g, blob(r, gx + (r() - .5) * 14 * s, gy + q * 6 * s, (5 + r() * 5) * s, (4 + r() * 3) * s, 6), q % 3 ? T(C.magenta) : T(C.green), .85);
  }
  /* ink: sides and eave, the roof, sills and arches, tile courses */
  line(G.k, 'M' + fx(x) + ' ' + fx(top - 1) + 'V' + fx(b) + 'M' + fx(x + w) + ' ' + fx(top) + 'V' + fx(b) + 'M' + fx(x - oh - 1) + ' ' + fx(top + 1) + 'H' + fx(x + w + oh + 1), 1.1 * s, .62);
  line(G.k, rd.replace(/Z$/, ''), .9 * s, .55);
  if (s > .5){
    var td = '', step = 4.2 * s;
    for (var ty = top - step * .6; ty > apexY + step * .4; ty -= step){
      var ff = (top - ty) / (top - apexY), xl, xr;
      if (gable) { xl = x - oh + (w / 2 + oh) * ff; xr = x + w + oh - (w / 2 + oh) * ff; } else { xl = x - oh + (w * .12 + oh) * ff; xr = x + w + oh - (w * .12 + oh) * ff; }
      td += 'M' + fx(xl) + ' ' + fx(ty);
      for (var tx = xl; tx < xr - step; tx += step * 1.1) td += 'q' + fx(step * .55) + ' ' + fx(step * .5) + ' ' + fx(step * 1.1) + ' 0';
    }
    line(G.k, td, .5 * s, .5);
  }
  line(G.k, ink, .6 * s, .55);
  if (sl) line(G.k, sl, .45 * s, .45);
  var hs = {x:x, w:w, top:top, b:b, cn:cn, h:h};
  if (front) out.fronts.push(hs);
  return hs;
}
function cypress(G, x, b, h, w, T){
  var d = 'M' + fx(x - w * .5) + ' ' + fx(b) + 'C' + fx(x - w * 1.1) + ' ' + fx(b - h * .35) + ' ' + fx(x - w * .5) + ' ' + fx(b - h * .85) + ' ' + fx(x) + ' ' + fx(b - h) + 'C' + fx(x + w * .5) + ' ' + fx(b - h * .85) + ' ' + fx(x + w * 1.1) + ' ' + fx(b - h * .35) + ' ' + fx(x + w * .5) + ' ' + fx(b) + 'Z';
  P(G.b, d, T(mix(C.viridian, C.ink, .3)));
  M(G.g, d, T(C.green), .3);
  line(G.k, 'M' + fx(x) + ' ' + fx(b - h * .92) + 'V' + fx(b - h * .1), .7, .35);
}
function campanile(G, x, b, s, T, o){
  var w = 30 * s, h = 172 * s, x0 = x - w / 2, top = b - h, d = R(x0, top, w, h);
  P(G.b, d, T(mix(C.ochre, C.cream, .22)));
  var ay = top + 14 * s, aw = 8 * s, ah = 18 * s, bel = '';
  [x0 + 5 * s, x0 + w - 5 * s - aw].forEach(function(ax){ bel += 'M' + fx(ax) + ' ' + fx(ay + ah) + 'V' + fx(ay + aw / 2) + 'A' + fx(aw / 2) + ' ' + fx(aw / 2) + ' 0 0 1 ' + fx(ax + aw) + ' ' + fx(ay + aw / 2) + 'V' + fx(ay + ah) + 'Z'; });
  P(G.b, bel, o.lit ? C.lamp : T(C.pane));
  P(G.b, circ(x, top + 54 * s, 6.5 * s), C.cream);
  var rd = 'M' + fx(x0 - 4 * s) + ' ' + fx(top) + 'L' + fx(x) + ' ' + fx(top - 34 * s) + 'L' + fx(x0 + w + 4 * s) + ' ' + fx(top) + 'Z';
  P(G.b, rd, T(C.terra));
  P(G.b, R(x0 - 3 * s, top - 1 * s, w + 6 * s, 4 * s), T(C.stone));
  M(G.g, d, T(C.ochre), .3); rimP(G.g, d, T(C.ochre), 2 * s, .5);
  M(G.g, R(x0 + w * .7, top, w * .3, h), T(C.ultra), .22);
  M(G.g, 'M' + fx(x) + ' ' + fx(top - 34 * s) + 'L' + fx(x0 + w + 4 * s) + ' ' + fx(top) + 'H' + fx(x) + 'Z', T(C.ultra), .28);
  line(G.k, 'M' + fx(x0) + ' ' + fx(top) + 'V' + fx(b) + 'M' + fx(x0 + w) + ' ' + fx(top) + 'V' + fx(b) + rd.replace(/Z$/, '') + bel + 'M' + fx(x) + ' ' + fx(top - 34 * s) + 'v' + fx(-10 * s) + 'M' + fx(x - 3.5 * s) + ' ' + fx(top - 40 * s) + 'h' + fx(7 * s) + 'M' + fx(x) + ' ' + fx(top + 54 * s) + 'l' + fx(3 * s) + ' ' + fx(-3 * s) + 'M' + fx(x) + ' ' + fx(top + 54 * s) + 'v' + fx(4 * s), .9 * s, .7);
}
function stairs(G, x, y0, y1, w, T){
  var d = R(x, y0, w, y1 - y0);
  P(G.b, d, T(mix(C.stone, C.ochre, .25)));
  M(G.g, R(x, y0, w * .42, y1 - y0), T(C.violet), .34); M(G.g, R(x + w * .42, y0, w * .58, y1 - y0), T(C.ochre), .2);
  var td = ''; for (var y = y0 + 6; y < y1; y += 6.5) td += 'M' + fx(x + 1) + ' ' + fx(y) + 'h' + fx(w - 2) + 'M' + fx(x + 1) + ' ' + fx(y + 2.2) + 'h' + fx(w * .4);
  line(G.k, td, .8, .7); line(G.k, 'M' + fx(x) + ' ' + fx(y0) + 'V' + fx(y1) + 'M' + fx(x + w) + ' ' + fx(y0) + 'V' + fx(y1), .9, .6);
}
/* a washing line between two quay houses; garments pivot on the line so the wind can lift them */
function washLine(A, B, s, r){
  var y1 = Math.max(A.top, B.top) + (24 + r() * 26) * s, x1 = A.x + A.w * .55, x2 = B.x + B.w * .45, y2 = y1 + (r() - .5) * 6 * s, sag = 5 * s;
  var L = {d:'M' + fx(x1) + ' ' + fx(y1) + 'Q' + fx((x1 + x2) / 2) + ' ' + fx((y1 + y2) / 2 + sag * 2) + ' ' + fx(x2) + ' ' + fx(y2), items:[]}, n = 2 + ((r() * 3) | 0);
  for (var i = 0; i < n; i++){
    var t = (i + .7) / (n + .4), u = 1 - t, px = u * u * x1 + 2 * u * t * (x1 + x2) / 2 + t * t * x2, py = u * u * y1 + 2 * u * t * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
    L.items.push({x:px, y:py, s:s, kind:(r() * 4) | 0, col:pick(r, ['coral','sun','teal','magenta','violet','cream','cream','ultra']), k:.75 + r() * .5});
  }
  return L;
}
var GARMENT = ['M-4 0H4V10H-4Z', 'M-5 0H5L7.5 3.5L5.6 4.7V12H-5.6V4.7L-7.5 3.5Z', 'M-4 0H4L4.6 12H1.6L0 4.5L-1.6 12H-4.6Z', 'M-7 0H7V13H-7Z'];
function drawLaundry(parent, lines, T){
  var k = inkGroup(parent), gb = coat(parent, 'bodyF'), items = [];
  lines.forEach(function(L){
    line(k, L.d, .8 * L.items[0].s, .75);
    L.items.forEach(function(it){
      var g = el('g', {}, gb);
      el('path', {d:GARMENT[it.kind], fill:T(C[it.col]), transform:'scale(' + it.s.toFixed(3) + ')'}, g);
      el('path', {d:'M-2.5 0h1.2M1.3 0h1.2', stroke:C.ink, 'stroke-width':1.4, transform:'scale(' + it.s.toFixed(3) + ')'}, g);
      it.el = g; items.push(it);
    });
  });
  function wind(w){ items.forEach(function(it, i){ it.el.setAttribute('transform', 'translate(' + fx(it.x) + ' ' + fx(it.y) + ') rotate(' + (w * 64 * it.k + Math.sin(i * 1.9) * 4 * w).toFixed(1) + ')'); }); }
  wind(0);
  return wind;
}

function town(parent, o){
  var r = rng(o.seed || 7), T = o.T || ident, K = o.rows || 6, span = o.span || 500, x1 = o.x1 || 940, out = {lit:[], fronts:[], laundry:[]}, x, y, i;
  /* the hill: olive and viridian, ochre earth, dry-stone terraces along the contour */
  var hd = curve(HILL) + 'L1260 6L-140 6Z';
  P(coat(parent, 'bodyF'), hd, T(mix(C.olive, C.cream, .3)));
  var gw = coat(parent, 'wash', true); M(gw, hd, T(C.green), .5); rimP(gw, hd, T(C.viridian), 5, .55);
  for (i = 0; i < 34; i++){ x = -60 + r() * 1280; var hy = hillAt(x); if (hy > -24) continue; y = hy + 16 + r() * Math.min(-hy * .7, 260); M(gw, blob(r, x, y, 16 + r() * 34, 6 + r() * 8, 7), T(i % 3 ? C.ochre : C.viridian), .4); }
  if (!o.small){
    var td = '';
    for (var dd = 20; dd < 480; dd += 38){
      var pts = [];
      for (x = -120; x <= 1260; x += 34){ y = hillAt(x) + dd + Math.sin(x * .02 + dd) * 3; if (y < -10) pts.push([x, y]); else { if (pts.length > 2) td += curve(pts); pts = []; } }
      if (pts.length > 2) td += curve(pts);
    }
    line(inkGroup(parent, {opacity:.5}), td, .8, .7);
  }
  var stairDone = false, tx = o.towerX || 770;
  for (var k = 0; k < K; k++){
    var dep = K > 1 ? (K - 1 - k) / (K - 1) : 0, base = -dep * span, s = (o.s0 || 1) * (1 - dep * .4), front = k === K - 1;
    var G = rowCoats(parent), xa = null, xb = null;
    for (x = -120; x <= 1240; x += 4){ if (hillAt(x) < base - 30 * s) { if (xa === null) xa = x; xb = x; } }
    if (front) { xa = o.x0 == null ? 0 : o.x0; xb = x1; }
    if (xa === null) continue;
    xb = Math.min(xb, x1 + 40);
    if (k === 0 && o.tower !== false) campanile(G, tx, base + 4, s * 1.05, T, o);
    if (o.lane != null && dep < .45 && !stairDone) { stairs(G, o.lane, base - 70 * s, 2, 34 * s, T); stairDone = true; }
    x = xa + r() * 8 * s;
    var prev = null;
    while (x < xb - 24 * s){
      var w = (44 + r() * 32) * s, h = (front ? 140 + r() * 55 : 100 + r() * 62) * s;
      if (k === 0 && o.tower !== false && x + w > tx - 19 * s && x < tx + 19 * s) { x = tx + 19 * s; prev = null; continue; }
      if (o.lane != null && dep < .45 && x + w > o.lane && x < o.lane + 34 * s) { x = o.lane + 34 * s; prev = null; continue; }
      if (!front && r() < .12) { cypress(G, x + w * .5, base - 4 * s, (60 + r() * 50) * s, 10 * s, T); x += w * .6; prev = null; continue; }
      var hs = house(G, x, base, w, h, s, front, o, r, T, out);
      if (o.laundry && prev && dep < .3 && r() < .65) out.laundry.push(washLine(prev, hs, s, r));
      prev = hs; x += w + (front ? 0 : r() * 4 * s);
    }
  }
  if (out.laundry.length) out.wind = drawLaundry(parent, out.laundry, T);
  return out;
}

/* ================= the harbour: mole, lighthouse, quay, boats ================= */
function lighthouse(g, x, y, s, T, o){
  var L = el('g', {transform:tr(x, y, s)}, g), i;
  function hw(yy){ return 22 - 7 * (-yy / 200); }
  var gb = coat(L, 'bodyF'), gg = coat(L, 'washS', true), k = inkGroup(L);
  P(gb, 'M-22 0L-15 -200L15 -200L22 0Z', C.cream);
  var sd = '', sl = '', n = 7;
  for (i = 0; i <= n; i++){ var a = -200 * i / n; sl += 'M' + fx(-hw(a)) + ' ' + fx(a) + 'Q0 ' + fx(a + 4) + ' ' + fx(hw(a)) + ' ' + fx(a); }
  for (i = 0; i < n; i += 2){ var a1 = -200 * i / n, b1 = -200 * (i + 1) / n; sd += 'M' + fx(-hw(a1)) + ' ' + fx(a1) + 'Q0 ' + fx(a1 + 4) + ' ' + fx(hw(a1)) + ' ' + fx(a1) + 'L' + fx(hw(b1)) + ' ' + fx(b1) + 'Q0 ' + fx(b1 + 4) + ' ' + fx(-hw(b1)) + ' ' + fx(b1) + 'Z'; }
  P(gb, sd, T(C.coral));
  P(gb, 'M-6 0V-14A6 6 0 0 1 6 -14V0Z', T(C.viridian));
  P(gb, R(-2.6, -96, 5.2, 9) + R(-2.6, -152, 5.2, 9), T(C.pane));
  P(gb, R(-27, -205, 54, 6), T(C.stone));
  var lan = R(-11, -231, 22, 26);
  P(gb, lan, o.lamp ? C.lamp : T(mix(C.cer, C.cream, .35)));
  var cap = 'M-14 -231Q-14 -247 0 -251Q14 -247 14 -231Z';
  P(gb, cap, T(mix(C.teal, C.viridian, .5)));
  M(gg, sd, T(C.brick), .22);
  M(gg, 'M7 0L4.6 -200L15 -200L22 0Z', T(C.ultra), .26);
  M(gg, 'M0 -251Q14 -247 14 -231H0Z', T(C.ultra), .28);
  line(k, 'M-22 0L-15 -200M22 0L15 -200', 1.3, .8);
  line(k, sl, .7, .5);
  var rail = 'M-27 -205H27M-27 -199H27M-25 -205V-213M25 -205V-213M-25 -213H25';
  for (i = -21; i <= 21; i += 6) rail += 'M' + i + ' -205V-213';
  line(k, rail, .8, .7);
  line(k, lan.replace(/Z$/, '') + 'M-4 -231V-205M4 -231V-205M-11 -218H11', .8, .7);
  line(k, cap.replace(/Z$/, '') + 'M0 -251V-263', 1, .8);
  line(k, 'M-6 0V-14A6 6 0 0 1 6 -14V0', .8, .7);
  var pen = el('path', {fill:T(C.coral)}, L);
  var LH = {gal:[x + 26 * s, y - 210 * s], lantern:[x, y - 218 * s], s:s};
  LH.wind = function(w){ var len = 8 + 24 * w; pen.setAttribute('d', 'M0 -263L' + fx(-len) + ' ' + fx(-260.5 + 2.5 * (1 - w)) + 'L0 -257Z'); };
  LH.wind(0);
  return LH;
}
function mole(g, T, r){
  var F = [], B = [], Wl = [], i, t;
  for (i = 0; i <= 12; i++){ t = i / 12; var x = 548 + 232 * t, y = 752 + 40 * t - 6 * Math.sin(Math.PI * t); F.push([x, y]); B.push([x + 4, y - 6 - 5 * t]); Wl.push([x, y + 11 + 13 * t]); }
  var topD = curve(B) + 'L' + fx(F[12][0]) + ' ' + fx(F[12][1]) + through(F.slice().reverse()) + 'Z';
  var faceD = curve(F) + 'L' + fx(Wl[12][0]) + ' ' + fx(Wl[12][1]) + through(Wl.slice().reverse()) + 'Z';
  var pd = 'M520 750C520 742 604 742 604 750L604 763C604 771 520 771 520 763Z';
  var gb = coat(g, 'bodyF'); P(gb, topD, T(mix(C.stone, C.cream, .35))); P(gb, faceD, T(C.stone)); P(gb, pd, T(C.stone));
  var bol = ''; [3, 6, 9].forEach(function(j){ bol += R(B[j][0] - 2.2, B[j][1] - 3, 4.4, 7); }); P(gb, bol, T(C.ink));
  var gg = coat(g, 'washS', true);
  M(gg, faceD, T(C.ochre), .3); M(gg, faceD, T(C.violet), .2); rimP(gg, faceD, T(C.ochre), 2, .5); M(gg, topD, T(C.ochre), .12);
  M(gg, pd, T(C.violet), .22);
  var k = inkGroup(g), jd = '';
  for (i = 1; i < 12; i++) jd += 'M' + fx(F[i][0] + (i % 2) * 6) + ' ' + fx(F[i][1] + 1) + 'L' + fx(Wl[i][0] + (i % 2) * 6) + ' ' + fx(Wl[i][1] - 1);
  var mid = F.map(function(p, j){ return [p[0], (p[1] + Wl[j][1]) / 2]; });
  line(k, curve(F) + curve(B) + 'M520 750C520 758 604 758 604 750M520 750V763M604 750V763', 1.1, .75);
  line(k, jd + curve(mid), .6, .45);
  line(k, curve(Wl), .8, .4);
}
function quay(g, x0, x1, y, T, r){
  var gb = coat(g, 'bodyF');
  P(gb, R(x0, y - 4, x1 - x0, 6), T(mix(C.stone, C.cream, .3))); P(gb, R(x0, y + 1, x1 - x0, 15), T(C.stone));
  var gg = coat(g, 'washS', true); M(gg, R(x0, y + 1, x1 - x0, 15), T(C.ochre), .32); M(gg, R(x0, y + 11, x1 - x0, 5), T(C.viridian), .4);
  var k = inkGroup(g), j = '';
  for (var x = x0 + 8; x < x1; x += 16 + r() * 8) j += 'M' + fx(x) + ' ' + (y + 1) + 'v7M' + fx(x + 8) + ' ' + (y + 8) + 'v8';
  line(k, 'M' + x0 + ' ' + (y + 1) + 'H' + x1 + 'M' + x0 + ' ' + (y + 8) + 'H' + x1 + 'M' + x0 + ' ' + (y - 4) + 'H' + x1, 1, .7); line(k, j, .6, .45);
}
/* a moored fishing boat (gozzo): it stays, whatever the wind does */
function gozzo(g, refl, x, y, s, cn, T){
  var B = el('g', {transform:tr(x, y, s)}, g), col = T(C[cn]);
  var hull = 'M-36 -11Q0 -5 39 -15Q31 1 0 2Q-28 1 -36 -11Z', strip = 'M-36 -11Q0 -5 39 -15L37 -11Q0 -2 -35 -8Z';
  var rf = el('g', {transform:tr(x, y, s)}, refl); M(rf, 'M-30 3Q0 6 34 3Q26 13 0 14Q-24 13 -30 3Z', col, .55);
  var gb = coat(B, 'bodyF'); P(gb, hull, col); P(gb, strip, T(cn === 'sun' ? C.ultra : cn === 'coral' ? C.cream : C.sun));
  var gg = coat(B, 'washS', true); M(gg, 'M-34 -4Q0 2 33 -6Q28 1 0 2Q-28 1 -34 -4Z', T(C.ultra), .3);
  var k = inkGroup(B); line(k, hull.replace(/Z$/, '') + 'M4 -6V-38M4 -36L-14 -9M-30 -10L-34 -16', 1, .8);
}
/* bunting from the lighthouse gallery to the quay mast: the wind lifts the string and streams the flags */
function bunting(g, A, Bm, T, quayY){
  var mast = inkGroup(g); line(mast, 'M' + Bm[0] + ' ' + (Bm[1] - 6) + 'V' + quayY, 1.7, .85);
  var gb = coat(g, 'bodyF'), cols = ['coral','sun','teal','magenta','violet'], paths = cols.map(function(c){ return el('path', {fill:T(C[c])}, gb); });
  var mflag = el('path', {fill:T(C.ultra)}, gb), wire = el('path', {'stroke-width':.9, opacity:.8}, inkGroup(g));
  var N = 16, ph = []; for (var i = 0; i < N; i++) ph.push(.82 + .3 * Math.abs(Math.sin(i * 2.3)));
  return function(w){
    var mx = (A[0] + Bm[0]) / 2, my = (A[1] + Bm[1]) / 2 + 52 * (1 - .7 * w) - 10 * w;
    wire.setAttribute('d', 'M' + fx(A[0]) + ' ' + fx(A[1]) + 'Q' + fx(mx) + ' ' + fx(my) + ' ' + fx(Bm[0]) + ' ' + fx(Bm[1]));
    var ds = ['', '', '', '', ''];
    for (i = 0; i < N; i++){
      var t = (i + .5) / N, u = 1 - t;
      var px = u * u * A[0] + 2 * u * t * mx + t * t * Bm[0], py = u * u * A[1] + 2 * u * t * my + t * t * Bm[1];
      var tx = 2 * u * (mx - A[0]) + 2 * t * (Bm[0] - mx), ty = 2 * u * (my - A[1]) + 2 * t * (Bm[1] - my), tl = Math.hypot(tx, ty); tx /= tl; ty /= tl;
      var ang = w * 72 * ph[i] * Math.PI / 180, len = 15, half = 6;
      ds[i % 5] += 'M' + fx(px - tx * half) + ' ' + fx(py - ty * half) + 'L' + fx(px + tx * half) + ' ' + fx(py + ty * half) + 'L' + fx(px - Math.sin(ang) * len) + ' ' + fx(py + Math.cos(ang) * len) + 'Z';
    }
    paths.forEach(function(p, j){ p.setAttribute('d', ds[j]); });
    var fl = 20 + 8 * w; mflag.setAttribute('d', 'M' + Bm[0] + ' ' + fx(Bm[1] - 5) + 'l' + fx(-fl) + ' ' + fx(5 + 3 * (1 - w)) + 'L' + Bm[0] + ' ' + fx(Bm[1] + 9) + 'Z');
  };
}
/* the lamp's light: a pale wedge with a brighter core, opaque-ish paint laid with screen so it lightens */
function beamPath(x, y, ang, len, spread){
  var a1 = (ang - spread) * Math.PI / 180, a2 = (ang + spread) * Math.PI / 180, n0 = (ang - 90) * Math.PI / 180, w0 = 5;
  return 'M' + fx(x + Math.cos(n0) * w0) + ' ' + fx(y + Math.sin(n0) * w0) + 'L' + fx(x + Math.cos(a1) * len) + ' ' + fx(y + Math.sin(a1) * len) + 'L' + fx(x + Math.cos(a2) * len) + ' ' + fx(y + Math.sin(a2) * len) + 'L' + fx(x - Math.cos(n0) * w0) + ' ' + fx(y - Math.sin(n0) * w0) + 'Z';
}
function beam(g, x, y, ang, len, op){
  var b = el('g', {style:'mix-blend-mode:screen', opacity:op}, g);
  el('path', {d:beamPath(x, y, ang, len, 5.5), fill:'#FFE6A6', 'fill-opacity':.42}, b);
  el('path', {d:beamPath(x, y, ang, len * .8, 2.2), fill:'#FFF1C9', 'fill-opacity':.5}, b);
  return b;
}

/* The whole harbour, in hero coordinates (1600 x 1000, horizon 600): mole, lighthouse, town, quay, boats.
   o: {T, seed, lit, lamp, beams, bunting, laundry, rows} */
function harbour(g, o){
  var T = o.T || ident, r = rng((o.seed || 7) + 100), H = {wind:[]};
  var refl = coat(g, 'washSea', true), lights = el('g', {}, g);
  var tg = el('g', {transform:'translate(760 792)'}, g);
  var t = town(tg, {seed:o.seed || 7, T:T, lit:o.lit || 0, laundry:o.laundry, lane:330, rows:o.rows || 6});
  quay(g, 728, 1760, 792, T, r);
  mole(g, T, r);
  var LH = lighthouse(g, 562, 749, 1, T, o);
  t.fronts.forEach(function(f){ var h = 40 + r() * 60; M(refl, R(760 + f.x + 3, 812, f.w - 6, h), T(C[f.cn]), .45); M(refl, R(760 + f.x + 3, 812 + h * .55, f.w - 6, 4), T(C.ultra), .25); });
  M(refl, R(546, 768, 32, 64), T(C.coral), .4); M(refl, R(548, 790, 28, 7), T(C.cream), .3);
  [[818, 826, 1, 'teal'], [1032, 834, 1.1, 'coral'], [1252, 824, .95, 'sun'], [1478, 836, 1.15, 'ultra']].forEach(function(b){ gozzo(g, refl, b[0], b[1], b[2], b[3], T); });
  if (o.lit){ /* the lit windows on the quay draw short lamp strokes in the water: opaque paint, laid after every glaze */
    var lg = coat(lights, 'washS'), ld = '';
    t.lit.forEach(function(p){ if (!p[2]) return; for (var j = 0; j < 3; j++){ var lw = 3 + r() * 7; ld += R(760 + p[0] - lw / 2 + (r() - .5) * 4, 816 + j * 11 + r() * 6, lw, 2.2); } });
    if (o.lamp) for (var j2 = 0; j2 < 6; j2++) ld += R(562 - 9 + (r() - .5) * 8, 776 + j2 * 9, 8 + r() * 10, 2.4);
    P(lg, ld, C.lamp, .9);
  }
  if (o.bunting) H.wind.push(bunting(g, LH.gal, [948, 664], T, 792));
  if (t.wind) H.wind.push(t.wind);
  H.wind.push(LH.wind);
  if (o.beams) o.beams.forEach(function(b){ beam(g, LH.lantern[0], LH.lantern[1], b[0], b[1], b[2]); });
  H.town = t; H.LH = LH;
  return H;
}

/* a loose paper boat: a tab, folded from coloured paper */
function paperBoat(parent, cn){
  var B = el('g', {}, parent), col = C[cn] || cn, base = cn === 'cream' ? C.cream : mix(col, C.cream, .12);
  P(el('g', {opacity:.34}, B), 'M-16 8L16 8L11 17L-11 17Z', cn === 'cream' ? C.ultra : col);
  var gb = coat(B, 'bodyF');
  P(gb, 'M-23 -5L23 -5L15 7L-15 7Z', base);
  P(gb, 'M-12 -5L1 -28L12 -5Z', mix(base, C.cream, .3));
  P(gb, 'M1 -28L12 -5L1 -5Z', mix(base, C.ultra, .2));
  P(gb, 'M3 -5L23 -5L15 7L6 7Z', mix(base, C.ultra, .16));
  line(inkGroup(B), 'M-23 -5L23 -5L15 7L-15 7Z M-12 -5L1 -28L12 -5M1 -28V-5', 1.1, .85);
  return B;
}

window.HarbourArt = {NS:NS, C:C, reduce:reduce, el:el, fx:fx, rng:rng, smooth:smooth, pick:pick, hex:hex, mix:mix, ident:ident, toneT:toneT, R:R, tr:tr, circ:circ, wash:wash, body:body, lift:lift, coat:coat, P:P, M:M, rimP:rimP, inkGroup:inkGroup, line:line, paperRect:paperRect, wobble:wobble, curve:curve, through:through, band:band, band2:band2, blob:blob, cloud:cloud, sky:sky, seaBase:seaBase, streaks:streaks, ripples:ripples, chop:chop, whitecaps:whitecaps, glints:glints, farShore:farShore, harbour:harbour, paperBoat:paperBoat, beam:beam, beamPath:beamPath, lighthouse:lighthouse, town:town, quay:quay};
})();
