'use strict';
var NS = 'http://www.w3.org/2000/svg';
/* the pencil tin: Dunton's five brights as pigments, deepened and broken the way pencils are */
var P = {
  ink:'#33291F', paper:'#FBF1E0', cream:'#FFF7EC',
  magenta:'#E4599B', magD:'#B13A78', rose:'#F6AECD',
  teal:'#3ECFB2', viridian:'#1E8C78', tealD:'#14665A', mint:'#A6EADB',
  sun:'#FFC945', ochre:'#D9982A', sunL:'#FFE38E',
  coral:'#FF6B4A', brick:'#B9462E', brickD:'#8A3322', peach:'#FFBFA8',
  violet:'#8B5CF6', violetD:'#5D3DB8', lilac:'#CDBCFB', ultra:'#3B4BB5', ultraD:'#242C78', night:'#1D2366',
  sky:'#86B4EC', skyL:'#CBE0F7',
  wood:'#A2652F', woodL:'#D39B5B', woodD:'#6D4220',
  stone:'#E5D2B0', stoneD:'#B89D77', lamp:'#FFE9A6', brass:'#D6A53A', leaf:'#3E9E64', leafD:'#226A48'
};
var BR = [P.magenta, P.teal, P.sun, P.coral, P.violet];
var DEEP = [P.magD, P.viridian, P.ochre, P.brick, P.ultra];
var LIT = [P.sunL, P.rose, P.mint, P.lilac, P.peach];
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function grp(parent, attrs){ return el('g', attrs || {}, parent); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function fx(v){ return (Math.round(v * 10) / 10).toString(); }
function pick(r, a){ return a[Math.floor(r() * a.length) % a.length]; }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'v' + fx(h) + 'h' + fx(-w) + 'Z'; }
function poly(pts){ return 'M' + pts.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join('L') + 'Z'; }
function E(cx, cy, rx, ry){ ry = ry == null ? rx : ry; return 'M' + fx(cx - rx) + ' ' + fx(cy) + 'a' + fx(rx) + ' ' + fx(ry) + ' 0 1 0 ' + fx(2 * rx) + ' 0a' + fx(rx) + ' ' + fx(ry) + ' 0 1 0 ' + fx(-2 * rx) + ' 0Z'; }
/* a window whose top corners round off like a browser tab: the page's one recurring shape */
function TAB(x, y, w, h, rr){ var r = rr == null ? Math.min(w * .24, 14) : rr; return 'M' + fx(x) + ' ' + fx(y + h) + 'V' + fx(y + r) + 'Q' + fx(x) + ' ' + fx(y) + ' ' + fx(x + r) + ' ' + fx(y) + 'H' + fx(x + w - r) + 'Q' + fx(x + w) + ' ' + fx(y) + ' ' + fx(x + w) + ' ' + fx(y + r) + 'V' + fx(y + h) + 'Z'; }
function leafPath(x, y, a, l, w){
  var tx = x + Math.sin(a) * l, ty = y - Math.cos(a) * l, nx = Math.cos(a) * w, ny = Math.sin(a) * w, mx = (x + tx) / 2, my = (y + ty) / 2;
  return 'M' + fx(x) + ' ' + fx(y) + 'Q' + fx(mx + nx) + ' ' + fx(my + ny) + ' ' + fx(tx) + ' ' + fx(ty) + 'Q' + fx(mx - nx) + ' ' + fx(my - ny) + ' ' + fx(x) + ' ' + fx(y) + 'Z';
}
/* mix a pencil colour with the paper: the soft first layer under the strokes */
function tint(hex, k){
  var a = parseInt(hex.slice(1), 16), b = parseInt(P.paper.slice(1), 16), o = '#';
  [16, 8, 0].forEach(function(s){ var v = Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); o += ('0' + v.toString(16)).slice(-2); });
  return o;
}

/* ---------- the medium ---------- */
/* One drawing level: a burnished tint, then pencil strokes on the paper tooth (rotated, so the strokes run on
   a slant), then the ink. Later levels sit on top of earlier ones. */
function level(parent, angle, press){
  var g = grp(parent), L = {g:g, base:grp(g)};
  var o = grp(g, {transform:'rotate(' + angle + ')', filter:'url(#' + (press || 'pencil') + ')'});
  L.pen = grp(o, {transform:'rotate(' + (-angle) + ')'});
  L.ink = inkGroup(g);
  return L;
}
function pc(L, d, col, op, k){
  el('path', {d:d, fill:tint(col, k == null ? .5 : k)}, L.base);
  var p = el('path', {d:d, fill:col}, L.pen);
  if (op != null && op !== 1) p.setAttribute('fill-opacity', op);
  return p;
}
function pen(L, d, col, op){ return el('path', {d:d, fill:col, 'fill-opacity':op == null ? 1 : op}, L.pen); }
function inkGroup(parent){ return el('g', {filter:'url(#nib)', fill:'none', stroke:P.ink, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, parent); }
function line(g, d, w, op){ if (!d) return null; return el('path', {d:d, 'stroke-width':w || 1.3, opacity:op == null ? .9 : op}, g); }
function poche(g, d){ return el('path', {d:d, fill:'url(#secHatch)'}, g); }
function flat(g, d, col, op){ return el('path', {d:d, fill:col, opacity:op == null ? 1 : op}, g); }
function hatch(g, x0, y0, w, h, gap, wd, op){
  var x1 = x0 + w, y1 = y0 + h, d = '';
  for (var c = x0 + y0 + gap * .5; c < x1 + y1; c += gap){
    var xa = Math.max(x0, c - y1), xb = Math.min(x1, c - y0);
    if (xb > xa) d += 'M' + fx(xa) + ' ' + fx(c - xa) + 'L' + fx(xb) + ' ' + fx(c - xb);
  }
  line(g, d, wd || .7, op == null ? .45 : op);
}

/* ---------- small drawn things: s is the scale, base is the floor or shelf they stand on ---------- */
function shelf(L, x, y, w, s){
  var t = 5 + 2 * s;
  pc(L, R(x, y, w, t), P.woodL, 1, .35);
  line(L.ink, R(x, y, w, t) + 'M' + fx(x + 10 * s) + ' ' + fx(y + t) + 'l' + fx(8 * s) + ' ' + fx(12 * s) + 'M' + fx(x + w - 10 * s) + ' ' + fx(y + t) + 'l' + fx(-8 * s) + ' ' + fx(12 * s), .9, .8);
}
function books(L, x0, x1, base, hmax, r){
  var x = x0, d = '';
  while (x < x1 - 5){
    var w = hmax * (.12 + r() * .13), h = hmax * (.6 + r() * .4), col = r() < .72 ? pick(r, BR) : pick(r, DEEP);
    if (x + w > x1) break;
    pc(L, R(x, base - h, w, h), col, 1, .28);
    d += R(x, base - h, w, h) + 'M' + fx(x) + ' ' + fx(base - h + h * .14) + 'h' + fx(w) + 'M' + fx(x) + ' ' + fx(base - h * .16) + 'h' + fx(w);
    x += w + (r() < .14 ? hmax * .1 : .5);
  }
  line(L.ink, d, .75, .75);
}
function boxFiles(L, x0, x1, base, h, r){
  var x = x0, d = '';
  while (x + h * .36 <= x1){
    var w = h * (.3 + r() * .08), col = pick(r, BR);
    pc(L, R(x, base - h, w, h), col, 1, .3);
    pc(L, R(x + w * .18, base - h * .82, w * .64, h * .26), P.cream, 1, .1);
    d += R(x, base - h, w, h) + R(x + w * .18, base - h * .82, w * .64, h * .26) + E(x + w / 2, base - h * .3, w * .14);
    x += w + 1.2;
  }
  line(L.ink, d, .85, .8);
}
function plant(L, x, base, s, pot, r){
  var ph = 26 * s, pw = 15 * s;
  var potD = poly([[x - pw, base - ph], [x + pw, base - ph], [x + pw * .72, base], [x - pw * .72, base]]);
  var stem = base - ph - 2 * s, d = '';
  for (var i = 0; i < 7; i++){
    var a = -1.15 + i * .38 + (r() - .5) * .2, l = (30 + r() * 22) * s, lp = leafPath(x, stem, a, l, l * .3);
    pc(L, lp, i % 2 ? P.leaf : P.leafD, 1, .32);
    d += lp;
  }
  pc(L, potD, pot || P.coral, 1, .3);
  pc(L, R(x - pw - 2 * s, base - ph - 6 * s, 2 * pw + 4 * s, 7 * s), pot || P.coral, 1, .2);
  line(L.ink, d, .8, .7);
  line(L.ink, potD + R(x - pw - 2 * s, base - ph - 6 * s, 2 * pw + 4 * s, 7 * s), 1, .85);
}
function pendant(L, x, top, len, col, s){
  var y = top + len, d = 'M' + fx(x - 20 * s) + ' ' + fx(y + 16 * s) + 'C' + fx(x - 18 * s) + ' ' + fx(y - 2 * s) + ' ' + fx(x + 18 * s) + ' ' + fx(y - 2 * s) + ' ' + fx(x + 20 * s) + ' ' + fx(y + 16 * s) + 'Z';
  pc(L, E(x, y + 18 * s, 7 * s, 5 * s), P.lamp, 1, .05);
  pc(L, d, col, 1, .3);
  line(L.ink, 'M' + fx(x) + ' ' + fx(top) + 'V' + fx(y), .9, .7);
  line(L.ink, d + E(x, y + 18 * s, 7 * s, 5 * s), 1, .85);
}
function bulb(L, x, top, len, s){
  var y = top + len;
  pc(L, E(x, y + 9 * s, 7 * s, 9 * s), P.lamp, 1, .05);
  line(L.ink, 'M' + fx(x) + ' ' + fx(top) + 'V' + fx(y) + R(x - 3 * s, y - 3 * s, 6 * s, 5 * s) + E(x, y + 9 * s, 7 * s, 9 * s), .9, .8);
}
/* a framed picture: a tiny drawing of hills, or a pencilled plan */
function picture(L, x, y, w, h, kind, frameCol){
  var b = Math.max(3, Math.min(w, h) * .1);
  pc(L, R(x, y, w, h), frameCol || P.woodL, 1, .3);
  var ix = x + b, iy = y + b, iw = w - 2 * b, ih = h - 2 * b, d = R(x, y, w, h) + R(ix, iy, iw, ih);
  if (kind === 'plan'){
    pc(L, R(ix, iy, iw, ih), P.cream, 1, .05);
    var pl = R(ix + iw * .15, iy + ih * .2, iw * .7, ih * .6) + 'M' + fx(ix + iw * .5) + ' ' + fx(iy + ih * .2) + 'v' + fx(ih * .35) + 'M' + fx(ix + iw * .15) + ' ' + fx(iy + ih * .55) + 'h' + fx(iw * .35);
    el('path', {d:pl, fill:'none', stroke:P.ultra, 'stroke-width':1, opacity:.8}, L.ink);
  } else {
    pc(L, R(ix, iy, iw, ih), kind === 'sea' ? P.mint : P.skyL, 1, .1);
    pc(L, E(ix + iw * .7, iy + ih * .32, Math.min(iw, ih) * .12), P.sun, 1, .1);
    var hills = 'M' + fx(ix) + ' ' + fx(iy + ih * .7) + 'Q' + fx(ix + iw * .3) + ' ' + fx(iy + ih * .4) + ' ' + fx(ix + iw * .6) + ' ' + fx(iy + ih * .66) + 'T' + fx(ix + iw) + ' ' + fx(iy + ih * .58) + 'V' + fx(iy + ih) + 'H' + fx(ix) + 'Z';
    pc(L, hills, kind === 'sea' ? P.ultra : P.leaf, 1, .2);
  }
  line(L.ink, d, .9, .8);
}
function winView(L, x, y, w, h, r){
  var fr = Math.max(5, w * .08);
  pc(L, TAB(x - fr, y - fr, w + 2 * fr, h + 2 * fr), P.cream, 1, .15);
  pc(L, TAB(x, y, w, h), P.sky, 1, .45);
  pc(L, E(x + w * .3, y + h * .78, w * .34, h * .26), P.leaf, 1, .3);
  pc(L, E(x + w * .78, y + h * .3, w * .14, h * .06), P.cream, 1, .1);
  var d = TAB(x - fr, y - fr, w + 2 * fr, h + 2 * fr) + TAB(x, y, w, h) + 'M' + fx(x + w / 2) + ' ' + fx(y) + 'V' + fx(y + h) + 'M' + fx(x) + ' ' + fx(y + h * .5) + 'H' + fx(x + w);
  pc(L, R(x - fr * 1.6, y + h + fr, w + fr * 3.2, fr * .9), P.cream, 1, .2);
  line(L.ink, d + R(x - fr * 1.6, y + h + fr, w + fr * 3.2, fr * .9), 1.1, .85);
}
function door(L, x, y, w, h, col){
  pc(L, R(x, y, w, h), col, 1, .32);
  var d = R(x, y, w, h), px = w * .14, pw = (w - 3 * px) / 2;
  [[.06, .3], [.42, .22], [.7, .26]].forEach(function(p){
    var a = R(x + px, y + h * p[0], pw, h * p[1]), b = R(x + 2 * px + pw, y + h * p[0], pw, h * p[1]);
    pc(L, a, col, .5, .5); pc(L, b, col, .5, .5);
    d += a + b;
  });
  line(L.ink, d, 1.1, .85);
}
function armchair(L, x, fl, s, col){
  var back = 'M' + fx(x) + ' ' + fx(fl - 14 * s) + 'V' + fx(fl - 62 * s) + 'Q' + fx(x) + ' ' + fx(fl - 76 * s) + ' ' + fx(x + 14 * s) + ' ' + fx(fl - 76 * s) + 'H' + fx(x + 66 * s) + 'Q' + fx(x + 80 * s) + ' ' + fx(fl - 76 * s) + ' ' + fx(x + 80 * s) + ' ' + fx(fl - 62 * s) + 'V' + fx(fl - 14 * s) + 'Z';
  var seat = R(x - 4 * s, fl - 34 * s, 88 * s, 20 * s), arm1 = R(x - 8 * s, fl - 48 * s, 16 * s, 34 * s), arm2 = R(x + 72 * s, fl - 48 * s, 16 * s, 34 * s);
  pc(L, back, col, 1, .3); pc(L, seat, col, 1, .2); pc(L, arm1, col, 1, .15); pc(L, arm2, col, 1, .15);
  pc(L, E(x + 40 * s, fl - 48 * s, 18 * s, 10 * s), P.sun, 1, .2);
  line(L.ink, back + seat + arm1 + arm2 + E(x + 40 * s, fl - 48 * s, 18 * s, 10 * s) + 'M' + fx(x) + ' ' + fx(fl - 14 * s) + 'v' + fx(14 * s) + 'M' + fx(x + 80 * s) + ' ' + fx(fl - 14 * s) + 'v' + fx(14 * s), 1.1, .85);
}
function table(L, x, fl, w, h, s, col){
  var t = 9 * s, top = R(x, fl - h, w, t);
  pc(L, top, col || P.woodL, 1, .3);
  var legs = R(x + 8 * s, fl - h + t, 7 * s, h - t) + R(x + w - 15 * s, fl - h + t, 7 * s, h - t);
  pc(L, legs, col || P.wood, 1, .3);
  line(L.ink, top + legs, 1.1, .85);
}
function drawerBank(L, x, y, w, h, cols, rows, col, r, open){
  pc(L, R(x, y, w, h), col, 1, .32);
  var d = R(x, y, w, h), cw = (w - 8) / cols, ch = (h - 8) / rows, brass = '', fronts = '';
  for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++){
    var cx = x + 4 + i * cw, cy = y + 4 + j * ch;
    d += R(cx + 1.5, cy + 1.5, cw - 3, ch - 3);
    fronts += R(cx + 1.5, cy + 1.5, cw - 3, ch - 3);
    brass += R(cx + cw * .32, cy + ch * .22, cw * .36, ch * .2) + E(cx + cw / 2, cy + ch * .66, Math.max(1.6, Math.min(cw, ch) * .07));
    d += R(cx + cw * .32, cy + ch * .22, cw * .36, ch * .2);
  }
  pen(L, fronts, col, .55);
  pc(L, brass, P.brass, 1, .25);
  line(L.ink, d, .85, .75);
}
function pigeonholes(L, x, y, w, h, cols, rows, r, inner){
  pc(L, R(x, y, w, h), P.woodL, 1, .3);
  var cw = (w - 8) / cols, ch = (h - 8) / rows, d = R(x, y, w, h), inside = '';
  for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++){
    var cx = x + 4 + i * cw, cy = y + 4 + j * ch;
    inside += R(cx + 1.5, cy + 1.5, cw - 3, ch - 3);
    d += R(cx + 1.5, cy + 1.5, cw - 3, ch - 3);
  }
  pc(L, inside, inner || P.woodD, .55, .45);
  for (var a = 0; a < cols; a++) for (var b = 0; b < rows; b++){
    var px = x + 4 + a * cw, py = y + 4 + b * ch, k = r();
    if (k < .42){ // an envelope standing in the cubby
      var e = R(px + cw * .14, py + ch * .36, cw * .72, ch * .5);
      pc(L, e, k < .2 ? P.cream : pick(r, LIT), 1, .1);
      d += e + 'M' + fx(px + cw * .14) + ' ' + fx(py + ch * .36) + 'l' + fx(cw * .36) + ' ' + fx(ch * .22) + 'l' + fx(cw * .36) + ' ' + fx(-ch * .22);
    } else if (k < .7){ // rolled papers, ends towards us
      for (var q = 0; q < 3; q++){ var rc = E(px + cw * (.28 + q * .22), py + ch * .7, Math.min(cw, ch) * .1); pc(L, rc, pick(r, BR), 1, .2); d += rc; }
    } else if (k < .88){ // a little stack
      var st = R(px + cw * .14, py + ch * .66, cw * .72, ch * .2);
      pc(L, st, pick(r, BR), 1, .25); d += st + 'M' + fx(px + cw * .14) + ' ' + fx(py + ch * .76) + 'h' + fx(cw * .72);
    }
  }
  line(L.ink, d, .85, .78);
}
function trays(L, x, base, w, s, cols){
  var d = '', th = 12 * s, gap = 20 * s;
  for (var i = 0; i < 3; i++){
    var y = base - (i + 1) * gap;
    var paper = R(x + 6 * s, y - 3 * s, w - 12 * s, 4 * s);
    pc(L, paper, P.cream, 1, .05);
    var t = 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'l' + fx(-4 * s) + ' ' + fx(th) + 'h' + fx(-w + 8 * s) + 'Z';
    pc(L, t, cols[i % cols.length], 1, .25);
    d += t + paper;
  }
  d += 'M' + fx(x + 6 * s) + ' ' + fx(base) + 'V' + fx(base - 3 * gap) + 'M' + fx(x + w - 6 * s) + ' ' + fx(base) + 'V' + fx(base - 3 * gap);
  line(L.ink, d, 1, .85);
}
function bell(L, x, base, s){
  var dome = 'M' + fx(x - 15 * s) + ' ' + fx(base - 5 * s) + 'C' + fx(x - 15 * s) + ' ' + fx(base - 26 * s) + ' ' + fx(x + 15 * s) + ' ' + fx(base - 26 * s) + ' ' + fx(x + 15 * s) + ' ' + fx(base - 5 * s) + 'Z';
  pc(L, R(x - 18 * s, base - 5 * s, 36 * s, 5 * s), P.woodD, 1, .3);
  pc(L, dome, P.brass, 1, .2);
  line(L.ink, dome + R(x - 18 * s, base - 5 * s, 36 * s, 5 * s) + 'M' + fx(x) + ' ' + fx(base - 20 * s) + 'v' + fx(-6 * s) + E(x, base - 28 * s, 3 * s), 1, .85);
}
function teapot(L, x, base, s, col){
  var b = E(x, base - 16 * s, 20 * s, 16 * s);
  var spout = 'M' + fx(x + 16 * s) + ' ' + fx(base - 18 * s) + 'q' + fx(14 * s) + ' ' + fx(-2 * s) + ' ' + fx(18 * s) + ' ' + fx(-16 * s);
  var hd = 'M' + fx(x - 18 * s) + ' ' + fx(base - 24 * s) + 'q' + fx(-14 * s) + ' ' + fx(6 * s) + ' ' + fx(-2 * s) + ' ' + fx(18 * s);
  pc(L, b, col, 1, .25);
  pc(L, E(x, base - 32 * s, 9 * s, 3 * s), col, 1, .25);
  line(L.ink, b + spout + hd + E(x, base - 32 * s, 9 * s, 3 * s) + E(x, base - 37 * s, 2.5 * s), 1.1, .85);
  el('path', {d:spout + hd, stroke:col, 'stroke-width':3 * s, fill:'none', opacity:.8}, L.pen);
}
function mug(L, x, base, s, col){
  var m = R(x, base - 18 * s, 15 * s, 18 * s);
  pc(L, m, col, 1, .25);
  line(L.ink, m + 'M' + fx(x + 15 * s) + ' ' + fx(base - 14 * s) + 'q' + fx(8 * s) + ' ' + fx(1 * s) + ' ' + fx(0) + ' ' + fx(9 * s), 1, .85);
}
function jarPencils(L, x, base, s, r){
  var j = R(x, base - 26 * s, 22 * s, 26 * s), d = '';
  for (var i = 0; i < 5; i++){
    var px = x + 3 * s + i * 4 * s, top = base - (40 + r() * 16) * s, p = poly([[px, base - 22 * s], [px + 3.2 * s, base - 22 * s], [px + 3.2 * s, top + 5 * s], [px + 1.6 * s, top], [px, top + 5 * s]]);
    pc(L, p, BR[i], 1, .2); d += p;
  }
  pc(L, j, P.ultra, 1, .35);
  line(L.ink, d, .7, .75); line(L.ink, j, 1, .85);
}
/* a swatch fan: floor and paint samples for the House Project */
function swatchFan(L, x, base, s){
  var cols = [P.woodL, P.ochre, P.coral, P.teal, P.violet, P.magenta], d = '';
  cols.forEach(function(c, i){
    var a = -58 + i * 18, g = grp(L.pen, {transform:'rotate(' + a + ' ' + fx(x) + ' ' + fx(base) + ')'});
    var gb = grp(L.base, {transform:'rotate(' + a + ' ' + fx(x) + ' ' + fx(base) + ')'}), gi = grp(L.ink, {transform:'rotate(' + a + ' ' + fx(x) + ' ' + fx(base) + ')'});
    var sw = R(x - 4.5 * s, base - 44 * s, 9 * s, 44 * s);
    el('path', {d:sw, fill:tint(c, .25)}, gb); el('path', {d:sw, fill:c}, g);
    line(gi, sw, .8, .8);
  });
  line(L.ink, E(x, base - 3 * s, 2.4 * s), 1, .9);
}
function deskLamp(L, x, base, s, col, dir){
  dir = dir || -1;
  var ex = x + dir * 10 * s, ey = base - 64 * s, hx = x + dir * 46 * s, hy = base - 92 * s;
  var shade = 'M' + fx(hx) + ' ' + fx(hy) + 'l' + fx(dir * 26 * s) + ' ' + fx(10 * s) + 'l' + fx(-dir * 6 * s) + ' ' + fx(18 * s) + 'Z';
  pc(L, E(x, base - 3 * s, 18 * s, 4 * s), col, 1, .3);
  pc(L, shade, col, 1, .25);
  el('path', {d:'M' + fx(x) + ' ' + fx(base - 4 * s) + 'L' + fx(ex) + ' ' + fx(ey) + 'L' + fx(hx) + ' ' + fx(hy), stroke:col, 'stroke-width':4 * s, fill:'none'}, L.pen);
  line(L.ink, E(x, base - 3 * s, 18 * s, 4 * s) + shade + 'M' + fx(x) + ' ' + fx(base - 4 * s) + 'L' + fx(ex) + ' ' + fx(ey) + 'L' + fx(hx) + ' ' + fx(hy) + E(ex, ey, 2.4 * s), 1.1, .85);
}
function coat(L, x, y, s, col){
  var c = 'M' + fx(x) + ' ' + fx(y) + 'C' + fx(x - 16 * s) + ' ' + fx(y + 4 * s) + ' ' + fx(x - 22 * s) + ' ' + fx(y + 30 * s) + ' ' + fx(x - 24 * s) + ' ' + fx(y + 92 * s) + 'L' + fx(x + 24 * s) + ' ' + fx(y + 92 * s) + 'C' + fx(x + 22 * s) + ' ' + fx(y + 30 * s) + ' ' + fx(x + 16 * s) + ' ' + fx(y + 4 * s) + ' ' + fx(x) + ' ' + fx(y) + 'Z';
  pc(L, c, col, 1, .3);
  line(L.ink, c + 'M' + fx(x) + ' ' + fx(y + 6 * s) + 'V' + fx(y + 92 * s) + 'M' + fx(x - 18 * s) + ' ' + fx(y + 50 * s) + 'h' + fx(10 * s), 1, .8);
}
function umbrella(L, x, base, s, col){
  var u = poly([[x - 9 * s, base - 16 * s], [x + 9 * s, base - 16 * s], [x + 2 * s, base - 76 * s], [x - 2 * s, base - 76 * s]]);
  pc(L, u, col, 1, .3);
  line(L.ink, u + 'M' + fx(x) + ' ' + fx(base - 76 * s) + 'V' + fx(base - 92 * s) + 'q' + fx(9 * s) + ' ' + fx(-2 * s) + ' ' + fx(7 * s) + ' ' + fx(8 * s) + 'M' + fx(x) + ' ' + fx(base - 16 * s) + 'V' + fx(base - 6 * s), 1, .85);
}
function clock(L, cx, cy, r){
  pc(L, E(cx, cy, r + 4), P.woodL, 1, .3); pc(L, E(cx, cy, r), P.cream, 1, .05);
  var t = '';
  for (var i = 0; i < 12; i++){ var a = i / 12 * 6.283; t += 'M' + fx(cx + Math.cos(a) * r * .8) + ' ' + fx(cy + Math.sin(a) * r * .8) + 'L' + fx(cx + Math.cos(a) * r * .92) + ' ' + fx(cy + Math.sin(a) * r * .92); }
  line(L.ink, E(cx, cy, r + 4) + E(cx, cy, r) + t, 1, .85);
  line(L.ink, 'M' + fx(cx) + ' ' + fx(cy) + 'L' + fx(cx) + ' ' + fx(cy - r * .62) + 'M' + fx(cx) + ' ' + fx(cy) + 'L' + fx(cx + r * .45) + ' ' + fx(cy + r * .2), 1.6, .9);
}
function crate(L, x, base, w, h, col){
  var c = R(x, base - h, w, h), d = c;
  for (var k = 1; k < 3; k++) d += 'M' + fx(x) + ' ' + fx(base - h * k / 3) + 'h' + fx(w);
  pc(L, c, col || P.woodL, 1, .35);
  line(L.ink, d + 'M' + fx(x) + ' ' + fx(base) + 'L' + fx(x + w) + ' ' + fx(base - h), .9, .75);
}
function jar(L, x, base, s, col){
  var j = 'M' + fx(x - 9 * s) + ' ' + fx(base) + 'V' + fx(base - 22 * s) + 'Q' + fx(x - 9 * s) + ' ' + fx(base - 26 * s) + ' ' + fx(x - 6 * s) + ' ' + fx(base - 26 * s) + 'H' + fx(x + 6 * s) + 'Q' + fx(x + 9 * s) + ' ' + fx(base - 26 * s) + ' ' + fx(x + 9 * s) + ' ' + fx(base - 22 * s) + 'V' + fx(base) + 'Z';
  pc(L, j, col, 1, .3);
  pc(L, R(x - 7 * s, base - 31 * s, 14 * s, 5 * s), P.cream, 1, .1);
  pc(L, R(x - 6 * s, base - 16 * s, 12 * s, 7 * s), P.cream, 1, .05);
  line(L.ink, j + R(x - 7 * s, base - 31 * s, 14 * s, 5 * s) + R(x - 6 * s, base - 16 * s, 12 * s, 7 * s), .9, .8);
}
function ladder(L, x, base, h, s){
  var lean = h * .16, d = 'M' + fx(x) + ' ' + fx(base) + 'L' + fx(x + lean) + ' ' + fx(base - h) + 'M' + fx(x + 26 * s) + ' ' + fx(base) + 'L' + fx(x + 26 * s + lean) + ' ' + fx(base - h);
  for (var y = 22 * s; y < h - 6; y += 24 * s){ var f = y / h; d += 'M' + fx(x + lean * f) + ' ' + fx(base - y) + 'h' + fx(26 * s); }
  el('path', {d:d, stroke:P.woodL, 'stroke-width':5 * s, fill:'none'}, L.pen);
  line(L.ink, d, 1, .85);
}
/* a flight of stairs from (x0, y0) on the lower floor up to (x1, y1), with a runner, balusters and a rail */
function flight(L, x0, y0, x1, y1, n, s, runner){
  var dir = x1 > x0 ? 1 : -1, dx = (x1 - x0) / n, dy = (y0 - y1) / n, pts = [[x0, y0]], tread = '', bal = '';
  for (var i = 0; i < n; i++){ var xa = x0 + dx * i, ya = y0 - dy * (i + 1); pts.push([xa, ya]); pts.push([xa + dx, ya]); }
  var under = 18 * s;
  var str = poly(pts.concat([[x1, y1 + under], [x0 + dx * .2, y0]]));
  pc(L, str, P.woodL, 1, .35);
  if (runner){ var rn = ''; for (var k = 0; k < n; k++){ var rx = x0 + dx * k, ry = y0 - dy * (k + 1); rn += R(Math.min(rx, rx + dx), ry, Math.abs(dx), 3.5 * s) + R(Math.min(rx, rx + 3 * s * dir), ry, 3 * s, dy); } pc(L, rn, runner, 1, .25); }
  for (var b = 0; b < n; b++){ var bx = x0 + dx * (b + .5), by = y0 - dy * (b + 1); bal += 'M' + fx(bx) + ' ' + fx(by) + 'v' + fx(-38 * s); tread += 'M' + fx(x0 + dx * b) + ' ' + fx(by) + 'h' + fx(dx); }
  var rail = 'M' + fx(x0 + dx * .5) + ' ' + fx(y0 - dy - 38 * s) + 'L' + fx(x1 - dx * .5) + ' ' + fx(y1 - 38 * s);
  el('path', {d:rail, stroke:P.wood, 'stroke-width':4 * s, fill:'none'}, L.pen);
  line(L.ink, str, 1, .85); line(L.ink, bal, .7, .7); line(L.ink, rail, 1.2, .85);
}
/* the cut through a timber: a box with a cross, the architect's habit */
function cutTimber(g, x, y, w, h){ line(g, R(x, y, w, h) + 'M' + fx(x) + ' ' + fx(y) + 'L' + fx(x + w) + ' ' + fx(y + h) + 'M' + fx(x + w) + ' ' + fx(y) + 'L' + fx(x) + ' ' + fx(y + h), .9, .85); }
function cloud(L, cx, cy, w, s){
  var h = w * .32, d = 'M' + fx(cx - w / 2) + ' ' + fx(cy) + 'q' + fx(w * .02) + ' ' + fx(-h * .7) + ' ' + fx(w * .2) + ' ' + fx(-h * .62) + 'q' + fx(w * .08) + ' ' + fx(-h * .66) + ' ' + fx(w * .28) + ' ' + fx(-h * .4) + 'q' + fx(w * .16) + ' ' + fx(-h * .3) + ' ' + fx(w * .26) + ' ' + fx(h * .18) + 'q' + fx(w * .2) + ' ' + fx(0) + ' ' + fx(w * .26) + ' ' + fx(h * .84) + 'Z';
  pc(L, d, P.cream, 1, .1);
  pen(L, 'M' + fx(cx - w * .44) + ' ' + fx(cy - h * .12) + 'h' + fx(w * .9) + 'v' + fx(h * .12) + 'h' + fx(-w * .9) + 'Z', P.lilac, .7);
  line(L.ink, d, 1, .55);
}
