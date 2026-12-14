/* ================= toolkit: mid-century cookbook gouache — flat opaque paint, dry brush, hand-lettered labels ================= */
var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  ochre:'#D99A3A', brick:'#B84A32', ultra:'#2F4FA8', viridian:'#1F8A7A', leaf:'#5E9E4E', prussian:'#1E3557',
  wood:'#B87A45', woodL:'#E4B97F', woodD:'#7A4A2A', paper:'#F3E2BE', gold:'#E8B23A'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function clear(svg){ while (svg.firstChild) svg.removeChild(svg.firstChild); }
function fx(v){ return (Math.round(v * 10) / 10).toString(); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function clamp01(x){ return Math.min(1, Math.max(0, x)); }
function hex(c){ return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t){ var x = hex(a), y = hex(b); return '#' + x.map(function(v, i){ var m = Math.round(v + (y[i] - v) * t); return (m < 16 ? '0' : '') + m.toString(16); }).join(''); }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'v' + fx(h) + 'h' + fx(-w) + 'Z'; }
function tr(x, y, s){ return 'translate(' + fx(x) + ' ' + fx(y) + ') scale(' + (+s).toFixed(4) + ')'; }
function ell(cx, cy, rx, ry){ return 'M' + fx(cx - rx) + ' ' + fx(cy) + 'a' + fx(rx) + ' ' + fx(ry) + ' 0 1 0 ' + fx(2 * rx) + ' 0a' + fx(rx) + ' ' + fx(ry) + ' 0 1 0 ' + fx(-2 * rx) + ' 0Z'; }
function circ(x, y, r){ return ell(x, y, r, r); }
/* the shade side of a round fruit: the light comes from the upper right, so the shade is a crescent on the left */
function crescentL(cx, cy, rx, ry, k){ return 'M' + fx(cx) + ' ' + fx(cy - ry) + 'A' + fx(rx) + ' ' + fx(ry) + ' 0 0 0 ' + fx(cx) + ' ' + fx(cy + ry) + 'A' + fx(rx * k) + ' ' + fx(ry) + ' 0 0 1 ' + fx(cx) + ' ' + fx(cy - ry) + 'Z'; }
function star(cx, cy, r, n, flat){ var d = ''; for (var i = 0; i < n * 2; i++){ var a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r * .34 : r; d += (i ? 'L' : 'M') + fx(cx + Math.cos(a) * q) + ' ' + fx(cy + Math.sin(a) * q * (flat || .55)); } return d + 'Z'; }

/* one opaque coat holds many flat shapes; its edge wobbles a little, like a loaded brush */
function gou(parent, op){ var a = {filter:'url(#bodyF)'}; if (op != null) a.opacity = op; return el('g', a, parent); }
/* dry brush: streaks of broken colour with the paper showing between the bristles (v: the strokes run up and down) */
function dry(parent, op, v){ return el('g', {filter:'url(#' + (v ? 'dryV' : 'dry') + ')', opacity:op == null ? 1 : op}, parent); }
function P(g, d, col, op){ var a = {d:d, fill:col}; if (op != null && op < 1) a['fill-opacity'] = (+op).toFixed(3); return el('path', a, g); }
function M(g, d, col, op){ var p = P(g, d, col, op); p.setAttribute('style', 'mix-blend-mode:multiply'); return p; }
function stroke(g, d, col, w, op){ return el('path', {d:d, fill:'none', stroke:col, 'stroke-width':fx(w), 'stroke-linecap':'round', 'stroke-linejoin':'round', 'stroke-opacity':op == null ? 1 : op}, g); }
function inkGroup(parent, extra){ return el('g', Object.assign({filter:'url(#nib)', fill:'none', stroke:C.ink, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, extra || {}), parent); }
function line(g, d, w, op){ if (d) el('path', {d:d, 'stroke-width':w || 1.6, opacity:op == null ? .85 : op}, g); }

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

/* ================= the pantry's Projects: each a jar with its name on the label ================= */
var FILL = { /* contents, its shade, the bits of fruit in it, the glass */
  jam:  {c:'#D23C7C', s:'#A02A5E', bit:'#F28AB8', g:'#CBE9DF'},
  marm: {c:'#F6B330', s:'#DB8A1F', bit:'#E8742A', g:'#D3ECE3'},
  tom:  {c:'#F05E3E', s:'#C4432C', bit:'#FF9C7E', g:'#CBE9DF'},
  plum: {c:'#7D4FCB', s:'#5A35A0', bit:'#B9A0EE', g:'#D0E5E8'},
  pick: {c:'#86AC4E', s:'#5F8838', bit:'#C2D985', g:'#93D5C4'},
  apri: {c:'#F48B3E', s:'#D2692B', bit:'#FFC07C', g:'#D3ECE3'}
};
var LID = {teal:['cloth', 'gTeal'], coral:['cloth', 'gCoral'], magenta:['cloth', 'gMag'], gold:['metal', C.gold], cream:['metal', '#EADBBE']};
var PANTRY = [['House', 'jam', 'teal'], ['Interviews', 'marm', 'gold'], ['Product work', 'tom', 'cream'], ['Garden', 'plum', 'coral'],
  ['Lisbon trip', 'apri', 'magenta'], ['Reading', 'pick', 'gold'], ['Tax return', 'marm', 'teal'], ['Recipes', 'jam', 'coral']];

function jarShape(bw, h){
  var r = Math.min(16, bw * .26), sh = -h * .8, nw = bw * .76, ny = -h * .9, ty = -h;
  return 'M' + fx(-bw + r) + ' 0Q' + fx(-bw) + ' 0 ' + fx(-bw) + ' ' + fx(-r) + 'L' + fx(-bw) + ' ' + fx(sh) +
    'C' + fx(-bw) + ' ' + fx(sh - h * .06) + ' ' + fx(-nw) + ' ' + fx(ny + 8) + ' ' + fx(-nw) + ' ' + fx(ny) + 'L' + fx(-nw) + ' ' + fx(ty) +
    'L' + fx(nw) + ' ' + fx(ty) + 'L' + fx(nw) + ' ' + fx(ny) + 'C' + fx(nw) + ' ' + fx(ny + 8) + ' ' + fx(bw) + ' ' + fx(sh - h * .06) + ' ' + fx(bw) + ' ' + fx(sh) +
    'L' + fx(bw) + ' ' + fx(-r) + 'Q' + fx(bw) + ' 0 ' + fx(bw - r) + ' 0Z';
}
function fillShape(bw, h, i, lev, x1){ /* the fruit inside, up to lev of the height; x1 < bw cuts it to its left part (the shade) */
  var b = bw - i, r = Math.min(13, b * .22), y = -h * lev, e = x1 == null ? b : x1;
  if (x1 != null) return 'M' + fx(-b + r) + ' ' + fx(-i) + 'Q' + fx(-b) + ' ' + fx(-i) + ' ' + fx(-b) + ' ' + fx(-i - r) + 'L' + fx(-b) + ' ' + fx(y) + 'L' + fx(e) + ' ' + fx(y + 4) + 'L' + fx(e) + ' ' + fx(-i) + 'Z';
  return 'M' + fx(-b + r) + ' ' + fx(-i) + 'Q' + fx(-b) + ' ' + fx(-i) + ' ' + fx(-b) + ' ' + fx(-i - r) + 'L' + fx(-b) + ' ' + fx(y) + 'Q0 ' + fx(y + 6) + ' ' + fx(b) + ' ' + fx(y) + 'L' + fx(b) + ' ' + fx(-i - r) + 'Q' + fx(b) + ' ' + fx(-i) + ' ' + fx(b - r) + ' ' + fx(-i) + 'Z';
}
function lidDraw(g, nw, ty, L, r){
  if (L[0] === 'metal'){
    var lw = nw + 5, b = gou(g);
    P(b, 'M' + fx(-lw) + ' ' + fx(ty + 5) + 'L' + fx(-lw) + ' ' + fx(ty - 15) + 'Q' + fx(-lw) + ' ' + fx(ty - 22) + ' ' + fx(-lw + 7) + ' ' + fx(ty - 22) + 'L' + fx(lw - 7) + ' ' + fx(ty - 22) + 'Q' + fx(lw) + ' ' + fx(ty - 22) + ' ' + fx(lw) + ' ' + fx(ty - 15) + 'L' + fx(lw) + ' ' + fx(ty + 5) + 'Z', L[1]);
    P(b, R(-lw, ty - 20, lw * .5, 25), mix(L[1], C.woodD, .28));
    P(b, R(lw * .3, ty - 18, lw * .38, 4.5), C.cream, .85);
    var d = ''; for (var x = -lw + 8; x < lw - 5; x += 8) d += 'M' + fx(x) + ' ' + fx(ty - 10) + 'v12';
    line(inkGroup(g), d, 1, .45);
    return;
  }
  /* a gingham cloth cap, tied with string, its hem in soft waves */
  var cw = nw + 15, hy = ty + 20, n = 5, hem = '', b2 = gou(g);
  for (var i = n; i > 0; i--){ var xa = -cw + (i - .5) * 2 * cw / n, xb = -cw + (i - 1) * 2 * cw / n; hem += 'Q' + fx(xa) + ' ' + fx(hy + (i % 2 ? 7 : -1) + r() * 3) + ' ' + fx(xb) + ' ' + fx(hy + r() * 2); }
  var cap = 'M' + fx(-nw - 3) + ' ' + fx(ty - 12) + 'Q0 ' + fx(ty - 32) + ' ' + fx(nw + 3) + ' ' + fx(ty - 12) + 'L' + fx(cw) + ' ' + fx(hy) + hem + 'Z';
  P(b2, cap, 'url(#' + L[1] + ')');
  P(b2, 'M' + fx(-nw - 3) + ' ' + fx(ty - 12) + 'Q' + fx(-nw * .4) + ' ' + fx(ty - 24) + ' ' + fx(-nw * .2) + ' ' + fx(ty - 22) + 'L' + fx(-cw * .45) + ' ' + fx(hy + 3) + 'L' + fx(-cw) + ' ' + fx(hy) + 'Z', C.woodD, .2);
  var k = inkGroup(g);
  line(k, 'M' + fx(-nw - 6) + ' ' + fx(ty + 3) + 'Q0 ' + fx(ty + 7) + ' ' + fx(nw + 6) + ' ' + fx(ty + 3), 1.6, .8);
  line(k, 'M' + fx(nw * .55) + ' ' + fx(ty + 5) + 'q-12 -12 -4 -14q6 2 4 14q10 -10 15 -5q-4 7 -15 5M' + fx(nw * .55) + ' ' + fx(ty + 5) + 'l-5 16M' + fx(nw * .55) + ' ' + fx(ty + 5) + 'l7 15', 1.3, .75);
}
function label(g, w, h, name, F, tilt){
  var words = name.split(' '), lines = (name.length > 8 && words.length > 1) ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [name];
  var lw = w * .84, L = Math.max.apply(null, lines.map(function(s){ return s.length; }));
  var fs = Math.min(w * .19, (lw - 12) / (L * .54)), lh = lines.length * fs * 1.02 + fs * .72;
  var lg = el('g', {transform:'translate(0 ' + fx(-h * .43) + ') rotate(' + tilt.toFixed(2) + ')'}, g);
  P(gou(lg), R(-lw / 2, -lh / 2, lw, lh), C.paper);
  var k = inkGroup(lg);
  el('path', {d:R(-lw / 2 + 4.5, -lh / 2 + 4.5, lw - 9, lh - 9), stroke:F.s, 'stroke-width':1.4, opacity:.85}, k);
  line(k, R(-lw / 2, -lh / 2, lw, lh), 1, .5);
  var t = el('text', {'text-anchor':'middle', 'font-family':"'Bricolage Grotesque', ui-sans-serif, sans-serif", 'font-weight':620, 'font-size':fx(fs), fill:C.ink, filter:'url(#nib)', 'letter-spacing':fx(-fs * .015)}, lg);
  lines.forEach(function(s, i){ var ts = el('tspan', {x:0, y:fx((i - (lines.length - 1) / 2) * fs * 1.02 + fs * .35)}, t); ts.textContent = s; });
}
/* a jar of preserves: teal-tinted glass, flat opaque fruit, a dry-brush shine, its cap, a hand-lettered label */
function jar(parent, x, y, w, h, spec, o){
  o = o || {};
  var g = el('g', {transform:'translate(' + fx(x) + ' ' + fx(y) + ')'}, parent), F = FILL[spec[1]], bw = w / 2, r = rng(o.seed || ((x * 7 + h * 13) | 0)), nw = bw * .76;
  if (o.id) g.id = o.id;
  M(g, 'M' + fx(-bw - 22) + ' 3Q' + fx(-bw - 12) + ' -7 ' + fx(-bw + 10) + ' -6L' + fx(bw - 6) + ' -6L' + fx(bw - 2) + ' 4Z', o.shade || C.woodD, .3);
  var b = gou(g);
  P(b, jarShape(bw, h), F.g);
  P(b, fillShape(bw, h, 7, .75), F.c);
  P(b, fillShape(bw, h, 7, .75, -bw * .3), F.s);
  for (var k = 0; k < 6; k++){
    var bx = (r() - .35) * bw * 1.2, by = -h * (.1 + r() * .6), br = w * (.03 + r() * .03);
    if (Math.abs(by + h * .43) < h * .17) by -= h * .2;
    P(b, spec[1] === 'marm' ? R(bx - br * 1.4, by, br * 2.8, br * .7) : ell(bx, by, br * (spec[1] === 'pick' ? .7 : 1), br * (spec[1] === 'pick' ? 1.6 : 1)), F.bit, .9);
  }
  P(b, R(-nw, -h * .92, nw * 2, 6), mix(F.g, C.cream, .5));
  el('path', {d:jarShape(bw, h), fill:'none', stroke:mix(F.g, C.viridian, .5), 'stroke-width':2.4}, b);
  var s = dry(g, .92, true);
  stroke(s, 'M' + fx(bw * .6) + ' ' + fx(-h * .74) + 'L' + fx(bw * .62) + ' ' + fx(-h * .12), C.cream, w * .085);
  stroke(s, 'M' + fx(bw * .36) + ' ' + fx(-h * .7) + 'L' + fx(bw * .37) + ' ' + fx(-h * .58), C.cream, w * .035);
  var lid = el('g', {class:'lid'}, g); lidDraw(lid, nw, -h, LID[spec[2]], r);
  var lab = el('g', {class:'lab'}, g); label(lab, w, h, spec[0], F, o.tilt == null ? (r() - .5) * 4 : o.tilt);
  return g;
}

/* ================= the room: wall, shelf, window, table ================= */
function wall(svg, col, seed, glaze){
  el('rect', {x:-800, y:-1400, width:3200, height:3600, fill:col}, svg);
  var r = rng(seed), s = dry(svg, .2);
  for (var i = 0; i < 4; i++){ var y = -60 + i * 300 + r() * 80; stroke(s, 'M' + fx(-500 + r() * 300) + ' ' + fx(y) + 'C400 ' + fx(y - 30) + ' 1200 ' + fx(y + 30) + ' ' + fx(2100 - r() * 300) + ' ' + fx(y + 10), mix(col, i % 2 ? C.cream : C.ochre, i % 2 ? .35 : .12), 90 + r() * 60); }
  return glaze ? el('rect', {x:-800, y:-1400, width:3200, height:3600, fill:glaze, opacity:0}, svg) : null;
}
function shelf(svg, x0, x1, y, brackets){
  var b = gou(svg);
  M(svg, R(x0, y + 24, x1 - x0, 22), C.woodD, .22);
  (brackets || []).forEach(function(x){ P(b, 'M' + fx(x - 9) + ' ' + fx(y + 20) + 'h18v14C' + fx(x + 9) + ' ' + fx(y + 58) + ' ' + fx(x - 2) + ' ' + fx(y + 78) + ' ' + fx(x - 9) + ' ' + fx(y + 86) + 'Z', C.woodD); });
  P(b, R(x0, y - 7, x1 - x0, 11), C.woodL);
}
function shelfLip(svg, x0, x1, y, seed){
  var b = gou(svg), r = rng(seed);
  P(b, R(x0, y + 3, x1 - x0, 22), C.wood);
  P(b, R(x0, y + 21, x1 - x0, 4), C.woodD, .5);
  var s = dry(svg, .45);
  for (var i = 0; i < 4; i++){ var yy = y + 8 + i * 4; stroke(s, 'M' + fx(x0 + r() * 80) + ' ' + fx(yy) + 'L' + fx(x1 - r() * 80) + ' ' + fx(yy + (r() - .5) * 2), C.woodD, 2.2); }
}
function table(svg, y, seed, top){
  var b = gou(svg), r = rng(seed);
  P(b, R(-800, y, 3200, 1200), C.wood);
  P(b, R(-800, y, 3200, 28), top || C.woodL);
  P(b, R(-800, y + 28, 3200, 7), C.woodD, .45);
  var s = dry(svg, .5);
  for (var i = 0; i < 6; i++){ var yy = y + 52 + i * 26 + r() * 10; stroke(s, 'M' + fx(-700 + r() * 300) + ' ' + fx(yy) + 'C500 ' + fx(yy - 6) + ' 1100 ' + fx(yy + 6) + ' ' + fx(2300 - r() * 300) + ' ' + fx(yy), C.woodD, 3 + r() * 3); }
  stroke(s, 'M-700 ' + fx(y + 12) + 'L2300 ' + fx(y + 14), C.cream, 4);
}
/* the season outside: four skies, one branch, four sets of leaves. Each sky paints over the one before; the leaves cross-fade. */
var SEASON = [
  {sky:'#CFE6EE', hill:'#9CCB7A', far:'#B9DBC0'},
  {sky:'#8FC6E6', hill:'#5E9E4E', far:'#86BE8E'},
  {sky:'#EBCB98', hill:'#C9853A', far:'#D9A96A'},
  {sky:'#C9CCDF', hill:'#F7F2EA', far:'#E3E2EE'}];
function outside(g, X, Y, W, Hh, seed){
  var r = rng(seed), skies = [], leaves = [], i;
  for (i = 0; i < 4; i++){
    var sg = el('g', {opacity:i ? 0 : 1}, g), S = SEASON[i], b = gou(sg);
    P(b, R(X - 10, Y - 10, W + 20, Hh + 20), S.sky);
    P(b, curve(wobble(rng(seed + 1), X - 20, X + W + 20, Y + Hh * .62, 10, 50)) + 'L' + fx(X + W + 30) + ' ' + fx(Y + Hh + 20) + 'L' + fx(X - 30) + ' ' + fx(Y + Hh + 20) + 'Z', S.far);
    P(b, curve(wobble(rng(seed + 2), X - 20, X + W + 20, Y + Hh * .74, 14, 60)) + 'L' + fx(X + W + 30) + ' ' + fx(Y + Hh + 20) + 'L' + fx(X - 30) + ' ' + fx(Y + Hh + 20) + 'Z', S.hill);
    skies.push(sg);
  }
  /* the branch, from the top left, with one twig hanging down */
  var A = [X - 20, Y + Hh * .2], B = [X + W * .45, Y + Hh * .08], E = [X + W + 10, Y - 8], T = [X + W * .5, Y + Hh * .36];
  var bd = 'M' + fx(A[0]) + ' ' + fx(A[1]) + 'Q' + fx(X + W * .2) + ' ' + fx(Y + Hh * .16) + ' ' + fx(B[0]) + ' ' + fx(B[1]) + 'T' + fx(E[0]) + ' ' + fx(E[1]);
  var tw = 'M' + fx(X + W * .3) + ' ' + fx(Y + Hh * .13) + 'Q' + fx(X + W * .38) + ' ' + fx(Y + Hh * .26) + ' ' + fx(T[0]) + ' ' + fx(T[1]);
  var bg = gou(g); stroke(bg, bd, C.woodD, 11); stroke(bg, tw, C.woodD, 6);
  var spots = [[.08, .19], [.22, .14], [.36, .1], [.5, .07], [.64, .04], [.8, .01], [.93, -.01], [.4, .28], [.5, .35], [.3, .2]];
  var cols = [['#F6A9C9', '#E4599B'], ['#6FB55C', '#3F8A4F'], ['#F08A3A', '#C9533A'], [C.cream, '#DCD8E8']];
  for (i = 0; i < 4; i++){
    var lg = el('g', {opacity:i ? 0 : 1}, g), lb = gou(lg), rr = rng(seed + 10 + i);
    spots.forEach(function(p, j){
      var x = X + W * p[0], y = Y + Hh * p[1];
      if (i === 0){ var cx = x + (rr() - .5) * 10, cy = y + (rr() - .5) * 10; P(lb, star(cx, cy, 15, 5, 1), cols[0][0]); P(lb, circ(cx, cy, 4), cols[0][1]); }
      else if (i === 1){ P(lb, 'M' + fx(x) + ' ' + fx(y) + 'q12 -18 30 -10q-10 20 -30 10Z', j % 2 ? cols[1][0] : cols[1][1]); P(lb, 'M' + fx(x) + ' ' + fx(y) + 'q-18 10 -24 28q22 -2 24 -28Z', cols[1][j % 2 ? 1 : 0]); }
      else if (i === 2){ if (j % 3 !== 1) P(lb, 'M' + fx(x) + ' ' + fx(y) + 'q14 -16 28 -6q-10 18 -28 6Z', j % 2 ? cols[2][0] : cols[2][1]); }
      else { if (j < 7) P(lb, 'M' + fx(x - 14) + ' ' + fx(y - 5) + 'q14 -9 28 0q-14 4 -28 0Z', C.cream); }
    });
    if (i === 2) P(lb, 'M' + fx(X + W * .7) + ' ' + fx(Y + Hh * .4) + 'q14 -16 28 -6q-10 18 -28 6Z', cols[2][0]);
    if (i === 3){ var fl = ''; for (var f = 0; f < 18; f++) fl += circ(X + rr() * W, Y + rr() * Hh * .6, 2 + rr() * 2.5); P(lb, fl, C.cream, .9); }
    leaves.push(lg);
  }
  return {skies:skies, leaves:leaves};
}
/* a sash window: a thick cream frame, 2 x 3 panes, a deep sill */
function windowFrame(g, X, Y, W, Hh, frame){
  var b = gou(g), fc = frame || '#F4E7CE', fd = mix(fc, C.woodD, .22), mw = 13, d = '';
  P(b, R(X - 26, Y - 26, W + 52, 26) + R(X - 26, Y, 26, Hh) + R(X + W, Y, 26, Hh), fc);
  P(b, R(X + W, Y, 9, Hh) + R(X, Y, W, 9), fd);
  d = R(X + W / 2 - mw / 2, Y, mw, Hh) + R(X, Y + Hh / 3 - mw / 2, W, mw) + R(X, Y + Hh * 2 / 3 - mw / 2, W, mw);
  P(b, d, fc);
  P(b, R(X - 44, Y + Hh, W + 88, 20), fc); P(b, R(X - 44, Y + Hh + 20, W + 88, 7), fd);
  M(g, R(X - 40, Y + Hh + 27, W + 80, 22), C.woodD, .16);
  var s = dry(g, .4);
  [[.14, .5], [.62, .16], [.66, .78]].forEach(function(p){ var x = X + W * p[0], y = Y + Hh * p[1]; stroke(s, 'M' + fx(x) + ' ' + fx(y + 40) + 'L' + fx(x + 40) + ' ' + fx(y), C.cream, 10); });
}
/* a café curtain on a brass rod over the lower panes, in two panels that stir */
function curtain(g, X, Y, W, Hh, pat){
  var top = Y + Hh * .52, bot = Y + Hh + 6, k = inkGroup(g);
  [[X - 10, X + W / 2 + 8, 0], [X + W / 2 - 8, X + W + 10, 1]].forEach(function(p){
    var pg = el('g', {class:'curtain' + (p[2] ? ' late' : '')}, g), b = gou(pg), n = 4, hem = '', w = p[1] - p[0];
    for (var i = n; i > 0; i--){ var xa = p[0] + (i - .5) * w / n, xb = p[0] + (i - 1) * w / n; hem += 'Q' + fx(xa) + ' ' + fx(bot + 10) + ' ' + fx(xb) + ' ' + fx(bot); }
    P(b, 'M' + fx(p[0]) + ' ' + fx(top) + 'L' + fx(p[1]) + ' ' + fx(top) + 'L' + fx(p[1] + (p[2] ? 4 : -6)) + ' ' + fx(bot) + hem + 'Z', 'url(#' + pat + ')');
    var f = ''; for (var j = 1; j < 4; j++){ var x = p[0] + w * j / 4; f += 'M' + fx(x) + ' ' + fx(top + 4) + 'L' + fx(x + (j - 2) * 4) + ' ' + fx(bot - 4); }
    stroke(b, f, C.woodD, 5, .16);
    P(b, R(p[0], top, w, 9), C.coral, .7);
  });
  line(k, 'M' + fx(X - 22) + ' ' + fx(top) + 'H' + fx(X + W + 22), 4, .8);
  el('path', {d:circ(X - 24, top, 6) + circ(X + W + 24, top, 6), fill:C.gold, stroke:'none'}, g);
}

/* ================= produce on the table: the tabs, fresh today, used up by winter ================= */
function tomato(g){ var b = gou(g); P(b, ell(0, -30, 37, 30), '#F2563A'); P(b, crescentL(0, -30, 37, 30, .5), '#C43B2A'); P(b, star(0, -58, 15, 5), C.viridian); P(b, R(-2, -70, 4, 12), C.viridian);
  stroke(dry(g, .9), 'M8 -48Q20 -46 25 -36', '#FFB8A0', 7); }
function plum(g){ var b = gou(g); P(b, ell(0, -28, 25, 29), '#7A49C6'); P(b, crescentL(0, -28, 25, 29, .45), '#4D2D8E'); stroke(b, 'M3 -56Q-4 -34 4 -2', '#5A35A0', 3);
  stroke(b, 'M0 -56Q2 -64 8 -70', C.woodD, 3.5); stroke(dry(g, .85, true), 'M12 -44Q16 -32 12 -18', '#CDB8F4', 7); }
function lemon(g){ var b = gou(g); P(b, ell(0, -27, 41, 27) + ell(-41, -27, 7, 5) + ell(41, -27, 7, 5), '#FFC734'); P(b, crescentL(0, -27, 41, 27, .45), '#E0952A');
  stroke(dry(g, .9), 'M6 -44Q22 -44 30 -34', C.cream, 7); }
function pear(g){ var b = gou(g); P(b, ell(0, -38, 38, 38) + ell(4, -86, 21, 26) + 'M-22 -64L30 -64L22 -96L-12 -96Z', '#CDC24E'); P(b, crescentL(0, -38, 38, 38, .5), '#93993A');
  P(b, ell(20, -40, 12, 16), C.coral, .45); stroke(b, 'M6 -110Q8 -122 2 -130', C.woodD, 4); P(b, 'M6 -118q18 -16 32 -6q-14 14 -32 6Z', C.leaf);
  stroke(dry(g, .85, true), 'M24 -96Q28 -72 30 -50', '#F2EBA8', 7); }
function carrots(g){ var b = gou(g);
  [[-6, 0], [6, -16], [0, -32]].forEach(function(c, i){ var y = c[1] - 14;
    P(b, 'M' + (-150 + c[0]) + ' ' + y + 'Q-60 ' + (y - 13) + ' 0 ' + (y - 15) + 'Q8 ' + y + ' 0 ' + (y + 15) + 'Q-60 ' + (y + 13) + ' ' + (-150 + c[0]) + ' ' + y + 'Z', i === 1 ? '#F57E33' : '#F0702C');
    P(b, 'M' + (-150 + c[0]) + ' ' + y + 'Q-60 ' + (y + 6) + ' 0 ' + (y + 5) + 'L0 ' + (y + 15) + 'Q-60 ' + (y + 13) + ' ' + (-150 + c[0]) + ' ' + y + 'Z', '#C9532A');
    stroke(b, 'M2 ' + y + 'q30 -26 64 -30M2 ' + y + 'q36 -8 70 0M2 ' + y + 'q26 12 54 24', i === 1 ? C.leaf : C.viridian, 6); });
  stroke(b, 'M-100 -36v8M-70 -38v9M-40 -40v10M-90 -54v8M-56 -56v9', '#B8461F', 2.4, .7); }
function radishes(g){ var b = gou(g);
  [[-30, 0], [8, -6], [40, 2]].forEach(function(c){ var x = c[0], y = c[1] - 22;
    stroke(b, 'M' + x + ' ' + (y - 18) + 'q-6 -40 -22 -62M' + x + ' ' + (y - 18) + 'q8 -44 26 -60', C.leaf, 5);
    P(b, 'M' + (x - 22) + ' ' + (y - 66) + 'q-4 -26 14 -34q10 22 -14 34Z' + 'M' + (x + 22) + ' ' + (y - 66) + 'q8 -26 26 -24q-4 24 -26 24Z', C.leaf);
    P(b, circ(x, y, 21), '#E0457F'); P(b, crescentL(x, y, 21, 21, .45), '#A82C5E'); stroke(b, 'M' + x + ' ' + (y + 20) + 'q2 10 -3 20', C.cream, 2.5); });
  stroke(dry(g, .8), 'M10 -36q8 -2 12 6', '#FFC4DA', 6); }
function teapot(g){ var b = gou(g);
  stroke(b, 'M-58 -76C-104 -78 -104 -22 -56 -26', '#E9A92C', 13);
  P(b, 'M50 -46C78 -52 84 -78 104 -100L112 -94C98 -70 92 -30 56 -18Z', '#F7BE3A');
  P(b, ell(0, -52, 64, 52), '#F7BE3A'); P(b, crescentL(0, -52, 64, 52, .45), '#D78F22');
  P(b, R(-64, -66, 128, 13), C.magenta);
  P(b, ell(0, -101, 34, 11), '#F7BE3A'); P(b, circ(0, -116, 9), C.magenta);
  stroke(dry(g, .9, true), 'M30 -86Q46 -66 44 -40', C.cream, 8); }
function bowlBack(g, rx){ P(gou(g), ell(0, -80, rx, 16), '#1C6F66'); }
function bowlFront(g, rx){ var b = gou(g);
  P(b, 'M' + (-rx) + ' -80C' + (-rx * .97) + ' -20 ' + (-rx * .45) + ' 0 ' + (-rx * .36) + ' 0L' + (rx * .36) + ' 0C' + (rx * .45) + ' 0 ' + (rx * .97) + ' -20 ' + rx + ' -80Q0 -64 ' + (-rx) + ' -80Z', '#2EA898');
  P(b, 'M' + (-rx) + ' -80C' + (-rx * .97) + ' -20 ' + (-rx * .45) + ' 0 ' + (-rx * .36) + ' 0L' + (-rx * .1) + ' 0C' + (-rx * .4) + ' -10 ' + (-rx * .7) + ' -40 ' + (-rx * .72) + ' -70Z', '#1F8579');
  P(b, R(-rx * .55, -46, rx * 1.1, 10), C.cream, .8);
  stroke(dry(g, .85, true), 'M' + fx(rx * .62) + ' -70Q' + fx(rx * .66) + ' -40 ' + fx(rx * .45) + ' -14', C.cream, 8); }
/* the steam: three soft dry-brush plumes that rise and fade (one slow loop) */
function steam(svg, x, y, s, n){
  var g = el('g', {class:'steam', transform:tr(x, y, s)}, svg), d = dry(g, .85, true);
  for (var i = 0; i < (n || 3); i++){ var o = (i - 1) * 18; var p = stroke(d, 'M' + o + ' 0C' + (o - 16) + ' -40 ' + (o + 18) + ' -70 ' + o + ' -110C' + (o - 14) + ' -140 ' + (o + 8) + ' -160 ' + (o + 2) + ' -180', C.cream, 17 - i * 3, .95); p.style.animationDelay = (-i * 2.4) + 's'; }
  return g;
}
var PRODUCE = {tomato:tomato, plum:plum, lemon:lemon, pear:pear, carrots:carrots, radishes:radishes};

/* ================= 1. the hero pantry, built for a wide or a tall screen ================= */
function pantryHero(L, S){
  var out = {produce:[]};
  out.glaze = wall(L.paint, '#F2DDAE', 11, '#8E9CC4');
  if (S.wains){ var wb = gou(L.paint), wd = ''; P(wb, R(-800, S.wains, 3200, 400), '#A9D3C3'); P(wb, R(-800, S.wains - 10, 3200, 12), '#8EC2B1');
    for (var x = -780; x < 2400; x += 46) wd += 'M' + x + ' ' + (S.wains + 6) + 'V' + (S.wains + 140); stroke(wb, wd, '#83B6A6', 3); }
  if (S.win){
    var w = S.win, og = el('g', {}, L.paint);
    el('clipPath', {id:'winClip'}, og).appendChild(el('path', {d:R(w[0], w[1], w[2], w[3])}));
    var o = outside(el('g', {'clip-path':'url(#winClip)'}, og), w[0], w[1], w[2], w[3], 21);
    out.skies = o.skies; out.leaves = o.leaves;
    windowFrame(L.paint, w[0], w[1], w[2], w[3]);
    curtain(L.paint, w[0], w[1], w[2], w[3], 'gCurtain');
  }
  out.patch = el('path', {d:'', filter:'url(#bodyF)'}, L.light);
  shelf(L.shelf, S.shelf[0], S.shelf[1], S.shelf[2], S.brackets);
  S.jars.forEach(function(j){ jar(L.shelf, j[0], S.shelf[2] + 2, j[1], j[2], PANTRY[j[3]]); });
  shelfLip(L.shelf, S.shelf[0], S.shelf[1], S.shelf[2], 5);
  table(L.table, S.table, 7);
  if (S.bowl) bowlBack(el('g', {transform:tr(S.bowl[0], S.table + 4, S.bowl[2])}, L.table), S.bowl[1]);
  S.produce.forEach(function(p){
    var g = el('g', {}, L.table); PRODUCE[p[0]](g);
    out.produce.push({g:g, x:p[1], y:S.table + 4 + (p[4] || 0), s:p[2], t:p[3]});
  });
  if (S.bowl) bowlFront(el('g', {transform:tr(S.bowl[0], S.table + 4, S.bowl[2])}, L.table), S.bowl[1]);
  var tp = S.teapot; teapot(el('g', {transform:tr(tp[0], S.table + 4, tp[1])}, L.table));
  steam(L.steam, tp[0] + 108 * tp[1], S.table + 4 - 104 * tp[1], tp[1] * .9, 3);
  return out;
}
var HERO_WIDE = {win:[1070, 80, 360, 340], wains:690, shelf:[720, 2400, 640], brackets:[790, 1140, 1480], table:762,
  jars:[[792, 122, 178, 0], [922, 120, 152, 1], [1052, 124, 170, 2], [1182, 120, 186, 3], [1312, 122, 158, 4], [1442, 120, 174, 5]],
  patch:[690, 330, 300, 250], bowl:[330, 128, 1],
  produce:[['plum', 288, 1, .62, -70], ['plum', 345, 1.05, .74, -74], ['lemon', 318, 1, .9, -92], ['plum', 384, .95, .82, -66],
    ['tomato', 598, 1.1, .24], ['tomato', 676, .92, .34], ['tomato', 748, 1.02, .44], ['carrots', 990, 1, .55], ['radishes', 1110, 1, .14], ['pear', 1236, 1.1, .68]],
  teapot:[1372, 1]};
var HERO_TALL = {shelf:[540, 1080, 632], brackets:[600, 1000], table:716,
  jars:[[668, 124, 160, 0], [800, 122, 146, 1], [932, 124, 166, 3]],
  patch:[640, 420, 270, 210],
  produce:[['tomato', 622, .82, .24], ['tomato', 682, .68, .4], ['lemon', 752, .7, .9], ['radishes', 820, .62, .14], ['plum', 846, .68, .7]],
  teapot:[946, .62]};
/* the light from the window falls on the wall in the shape of its panes: high and short in summer, low and long in winter */
var PATCH = [['#FFF6DC', .62], ['#FFFAE8', .72], ['#FFE6B0', .62], ['#F6F3FB', .5]];
function patchPath(p, s){
  var x = p[0] - 50 * s, y = p[1] - 70 * s, w = p[2] * (1 + .3 * s), h = p[3] * (1 - .25 * s), k = -.42 - .3 * s, g = 10, d = '';
  for (var i = 0; i < 2; i++) for (var j = 0; j < 3; j++){
    var x0 = x + i * w / 2 + g / 2, x1 = x + (i + 1) * w / 2 - g / 2, y0 = y + j * h / 3 + g / 2, y1 = y + (j + 1) * h / 3 - g / 2;
    d += 'M' + fx(x0 + k * (y0 - y)) + ' ' + fx(y0) + 'L' + fx(x1 + k * (y0 - y)) + ' ' + fx(y0) + 'L' + fx(x1 + k * (y1 - y)) + ' ' + fx(y1) + 'L' + fx(x0 + k * (y1 - y)) + ' ' + fx(y1) + 'Z';
  }
  return d;
}
function patchColour(s){ var q = Math.min(2.999, s * 3), i = Math.floor(q), t = q - i; return [mix(PATCH[i][0], PATCH[i + 1][0], t), PATCH[i][1] + (PATCH[i + 1][1] - PATCH[i][1]) * t]; }

/* ================= 4. the delight: late summer, the jam pot steaming and one jar still open ================= */
function pot(g, w, h){ var b = gou(g), hw = w / 2;
  P(b, 'M' + (-hw - 24) + ' ' + (-h + 34) + 'q-26 0 -26 20q0 16 26 14Z' + 'M' + (hw + 24) + ' ' + (-h + 34) + 'q26 0 26 20q0 16 -26 14Z', '#E9583E');
  P(b, 'M' + (-hw) + ' ' + (-h + 14) + 'L' + (-hw + 8) + ' -14Q' + (-hw + 10) + ' 0 ' + (-hw + 26) + ' 0L' + (hw - 26) + ' 0Q' + (hw - 10) + ' 0 ' + (hw - 8) + ' -14L' + hw + ' ' + (-h + 14) + 'Z', '#F05A3E');
  P(b, 'M' + (-hw) + ' ' + (-h + 14) + 'L' + (-hw + 8) + ' -14Q' + (-hw + 10) + ' 0 ' + (-hw + 26) + ' 0L' + (-hw * .3) + ' 0Q' + (-hw * .62) + ' -60 ' + (-hw * .62) + ' ' + (-h + 14) + 'Z', '#C2402B');
  P(b, R(-hw - 4, -h + 4, w + 8, 22), '#F6EDDC');
  P(b, ell(0, -h + 6, hw + 4, 18), '#F6EDDC'); P(b, ell(0, -h + 8, hw - 8, 12), '#9C2459');
  P(b, R(-hw, -h * .46, w, 14) + R(-hw + 4, -h * .46 + 22, w - 8, 6), C.cream, .95);
  stroke(dry(g, .85, true), 'M' + fx(hw * .62) + ' ' + fx(-h + 40) + 'Q' + fx(hw * .7) + ' ' + fx(-h * .5) + ' ' + fx(hw * .55) + ' -18', C.cream, 12);
  stroke(b, 'M' + fx(hw * .1) + ' ' + fx(-h + 4) + 'L' + fx(hw * .9) + ' ' + fx(-h - 130), C.woodL, 11);
  P(b, ell(hw * .93, -h - 146, 15, 24), C.woodL);
  stroke(b, 'M' + fx(hw * .1) + ' ' + fx(-h + 4) + 'L' + fx(hw * .9) + ' ' + fx(-h - 130), C.wood, 3, .7); }
function towel(g, w, h){ var b = gou(g), d = '';
  P(b, 'M0 0L' + w + ' 0L' + (w - 4) + ' ' + h + 'L4 ' + h + 'Z', '#FFCB4A');
  for (var i = 0; i < 3; i++) d += R(2, h * .62 + i * 16, w - 4, 7);
  P(b, d, C.teal); P(b, R(0, 0, w * .3, h), C.woodD, .12);
  var k = inkGroup(g, {opacity:.5}); var f = ''; for (var x = 8; x < w; x += 10) f += 'M' + x + ' ' + h + 'v9'; line(k, f, 1.2, .7); }
function pantryStove(L, S){
  wall(L.art, '#CFE6D7', 31);
  var b = gou(L.art);
  if (S.tiles){ var td = ''; for (var x = S.tiles[0]; x < S.tiles[1]; x += 60) for (var y = S.table - 240; y < S.table; y += 60) td += R(x + 3, y + 3, 54, 54); P(b, R(S.tiles[0], S.table - 240, S.tiles[1] - S.tiles[0], 240), '#BFD8CB'); P(b, td, '#F4EEDF'); }
  table(L.art, S.table, 33, '#E9C48E');
  if (S.towel) towel(el('g', {transform:'translate(' + S.towel[0] + ' ' + (S.table + 20) + ') rotate(1.5)'}, L.art), S.towel[1], S.towel[2]);
  var pg = el('g', {transform:tr(S.pot[0], S.table + 6, S.pot[3])}, L.art);
  P(gou(pg), R(-S.pot[1] / 2 + 10, -2, S.pot[1] - 20, 8), '#4A3A2E');
  pot(pg, S.pot[1], S.pot[2]);
  steam(L.steam, S.pot[0] - S.pot[1] * .18 * S.pot[3], S.table - (S.pot[2] + 6) * S.pot[3], S.pot[3] * 1.3, 3);
  S.jars.forEach(function(j, i){ jar(L.art, j[0], S.table + 6, j[1], j[2], PANTRY[j[3]], {id:i ? null : 'openJar', tilt:i ? null : -2}); });
}
var STOVE_WIDE = {table:780, tiles:[800, 1700], pot:[985, 280, 200, 1], towel:[1440, 120, 190],
  jars:[[1262, 150, 204, 0], [1410, 122, 168, 3], [1540, 116, 156, 1]]};
var STOVE_TALL = {table:880, pot:[650, 230, 160, 1], towel:null,
  jars:[[842, 128, 172, 0], [978, 108, 146, 3]]};

/* ================= 6. the closing: a winter evening, the table bare, the shelf full, the lamp lit ================= */
function lampG(g, x, y){ var b = gou(g);
  stroke(b, 'M' + x + ' -900V' + (y - 60), C.ink, 3);
  P(b, ell(x, y + 6, 30, 12), '#FFF3C4');
  P(b, 'M' + (x - 16) + ' ' + (y - 62) + 'L' + (x + 16) + ' ' + (y - 62) + 'L' + (x + 70) + ' ' + y + 'L' + (x - 70) + ' ' + y + 'Z', '#F2B53A');
  P(b, 'M' + (x - 16) + ' ' + (y - 62) + 'L' + (x - 2) + ' ' + (y - 62) + 'L' + (x - 30) + ' ' + y + 'L' + (x - 70) + ' ' + y + 'Z', '#C98A22');
  P(b, R(x - 70, y - 6, 140, 8), C.magenta); }
function pantryClose(L, S){
  wall(L.art, '#DFA457', 61);
  var b = gou(L.art);
  P(b, circ(S.glow[0], S.glow[1], S.glow[2]), '#E8B565'); P(b, circ(S.glow[0], S.glow[1], S.glow[2] * .62), '#F0C47A');
  if (S.win){
    var w = S.win, og = el('g', {}, L.art);
    el('clipPath', {id:'nightClip'}, og).appendChild(el('path', {d:R(w[0], w[1], w[2], w[3])}));
    var cg = el('g', {'clip-path':'url(#nightClip)'}, og), nb = gou(cg), r = rng(65), st = '';
    P(nb, R(w[0] - 10, w[1] - 10, w[2] + 20, w[3] + 20), '#27346E');
    P(nb, curve(wobble(r, w[0] - 20, w[0] + w[2] + 20, w[1] + w[3] * .78, 10, 40)) + 'L' + (w[0] + w[2] + 30) + ' ' + (w[1] + w[3] + 20) + 'L' + (w[0] - 30) + ' ' + (w[1] + w[3] + 20) + 'Z', '#E6E4F0');
    P(nb, circ(w[0] + w[2] * .7, w[1] + w[3] * .18, 16), '#FFF1C9'); P(nb, circ(w[0] + w[2] * .7 + 7, w[1] + w[3] * .18 - 5, 13), '#27346E');
    var snow = el('g', {class:'snowfall'}, cg);
    for (var k = 0; k < 2; k++){ var sd = ''; for (var f = 0; f < 22; f++) sd += circ(w[0] + r() * w[2], w[1] + (r() - k) * w[3], 2 + r() * 2.6); P(snow, sd, C.cream, .9); }
    snow.style.setProperty('--fall', w[3] + 'px');
    windowFrame(L.art, w[0], w[1], w[2], w[3], '#EBD6B0');
    P(gou(L.art), 'M' + (w[0] - 44) + ' ' + (w[1] + w[3]) + 'q30 -18 70 -8q40 -16 80 -4q40 -12 ' + (w[2] - 62) + ' 12Z', C.cream);
  }
  if (S.cup) { var cb = gou(L.art); P(cb, R(S.cup[0], S.cup[1], 6200, 1400), '#3D8F84'); var cd = ''; for (var x = S.cup[0] + 30; x < 2400; x += 170) cd += R(x, S.cup[1] + 40, 140, 300); P(cb, cd, '#46A094'); var kd = ''; for (x = S.cup[0] + 100; x < 2400; x += 170) kd += circ(x + 50, S.cup[1] + 70, 6); P(cb, kd, C.gold); }
  S.shelves.forEach(function(sh, i){
    shelf(L.art, sh[0], sh[1], sh[2], sh[3]);
    sh[4].forEach(function(j){ jar(L.art, j[0], sh[2] + 2, j[1], j[2], PANTRY[j[3]], {shade:'#6B3E1E'}); });
    shelfLip(L.art, sh[0], sh[1], sh[2], 70 + i);
  });
  if (S.lamp) lampG(L.art, S.lamp[0], S.lamp[1]);
}
/* shelves: [x0, x1, y, brackets, jars]; a jar: [x, width, height, which Project] */
var CLOSE_WIDE = {glow:[1400, 230, 640], win:[970, 96, 196, 320], lamp:[1395, 168], cup:[910, 762],
  shelves:[[1190, 2400, 448, [1240, 1560], [[1265, 124, 156, 5], [1405, 126, 170, 6], [1545, 122, 150, 7]]],
    [910, 2400, 736, [990, 1320], [[985, 126, 186, 0], [1127, 124, 164, 1], [1270, 130, 196, 2], [1414, 124, 172, 3], [1556, 128, 182, 4]]]]};
var CLOSE_TALL = {glow:[800, 640, 420], cup:[440, 932],
  shelves:[[440, 1160, 906, [560, 1040], [[660, 128, 176, 0], [800, 126, 158, 1], [940, 130, 184, 3]]]]};
