var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  blue:'#2F5FB3', aegean:'#17A4A1', viridian:'#2F8A6A', green:'#5FA35A', leaf:'#8DC26F', ochre:'#D99A3A', brick:'#B5452F', rust:'#C9693F', lead:'#4E4C50'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* the season, as pigments: summer greens, autumn ochres */
var SUM = {field:['#7DB65A', '#B5D65E', '#FFC945', '#4E9A56', '#9B7BD8', '#2F8A6A', '#F2A65A'], tree:['#2F7A4E', '#2F8A6A', '#4E9A56'], hill:['#A6D27A', '#7FB85E', '#5FA35A', '#3F8A5F', '#2F6E4E'], meadow:'#93C468'};
var AUT = {field:['#D99A3A', '#E8B04A', '#C9693F', '#B5452F', '#A8642F', '#E6C35C', '#D9702F'], tree:['#D9702F', '#C2492F', '#E09A2C'], hill:['#E8BC5C', '#D99A3A', '#C9693F', '#A8552F', '#8E4F2E'], meadow:'#E2AE52'};

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return v.toFixed(1); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + ' h' + fx(w) + ' v' + fx(h) + ' h' + fx(-w) + ' Z'; }
/* one gouache layer of colour, glazed with multiply */
function wash(parent, d, color, op, f, rim){
  var g = el('g', {filter:'url(#' + (f || 'wash') + ')', opacity:op, style:'mix-blend-mode:multiply'}, parent);
  el('path', {d:d, fill:color, 'fill-opacity':.85}, g);
  if (rim) el('path', {d:d, fill:'none', stroke:color, 'stroke-width':rim, 'stroke-opacity':.55, 'stroke-linejoin':'round'}, g);
  return g;
}
/* many coloured shapes under one filter: [[d, colour, opacity], ...] */
function glaze(parent, items, f){
  var g = el('g', {filter:'url(#' + (f || 'washS') + ')', style:'mix-blend-mode:multiply'}, parent);
  items.forEach(function(it){ el('path', {d:it[0], fill:it[1], 'fill-opacity':it[2] == null ? .85 : it[2]}, g); });
  return g;
}
function body(parent, d, color, op){
  var g = el('g', {filter:'url(#bodyF)', opacity:op == null ? 1 : op}, parent);
  el('path', {d:d, fill:color}, g);
  return g;
}
function inkGroup(parent, extra){ return el('g', Object.assign({filter:'url(#nib)', fill:'none', stroke:C.ink, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, extra || {}), parent); }
function line(g, d, w, op){ return el('path', {d:d, 'stroke-width':w || 1.6, opacity:op == null ? .85 : op}, g); }
function paperRect(svg, W, H){ el('rect', {x:-400, y:-400, width:W + 800, height:H + 800, fill:C.cream}, svg); }

function wobble(r, x0, x1, y, amp, step){
  var pts = [], p1 = r() * 6.28, p2 = r() * 6.28, f1 = .003 + r() * .004, f2 = .011 + r() * .01;
  for (var x = x0; x <= x1 + step; x += step) pts.push([x, y + Math.sin(x * f1 + p1) * amp + Math.sin(x * f2 + p2) * amp * .45 + (r() - .5) * amp * .3]);
  return pts;
}
function curve(pts){ /* open Catmull-Rom through the points */
  var d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (var i = 0; i < pts.length - 1; i++){
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d;
}
function closed(pts){
  var n = pts.length, d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (var i = 0; i < n; i++){
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ' C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d + 'Z';
}
function blobPts(r, cx, cy, rx, ry, n, jit){
  var pts = [], ph = r() * 6.28;
  for (var i = 0; i < n; i++){ var a = ph + i / n * 6.283, k = 1 - (jit || .22) + r() * (jit || .22) * 2; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  return pts;
}
function blob(r, cx, cy, rx, ry, n, jit){ return closed(blobPts(r, cx, cy, rx, ry, n || 9, jit)); }
function inPoly(p, poly){
  for (var c = false, i = 0, j = poly.length - 1; i < poly.length; j = i++)
    if (((poly[i][1] > p[1]) !== (poly[j][1] > p[1])) && (p[0] < (poly[j][0] - poly[i][0]) * (p[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0])) c = !c;
  return c;
}

/* ---------- survey paper: cold-press tooth with faint level lines, made once ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.045' numOctaves='5' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='2.2' result='l'><feDistantLight azimuth='225' elevation='62'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.4' intercept='.64'/><feFuncG type='linear' slope='.4' intercept='.63'/><feFuncB type='linear' slope='.4' intercept='.61'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/>" +
  "<g fill='none' stroke='#33291F' stroke-opacity='.06' stroke-width='1'><path d='M0 46 C90 36 270 56 360 46 M0 136 C90 126 270 146 360 136 M0 226 C90 216 270 236 360 226 M0 316 C90 306 270 326 360 316'/></g></svg>";
document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

/* ---------- map makers ---------- */
/* the sea and the land: L.coast plus L.close bound the land. Water lines follow the coast out to sea. */
function ground(M, L, seed, sea){
  var r = rng(seed), W = L.W, H = L.H, b = M.base;
  paperRect(b, W, H);
  wash(b, R(-60, -60, W + 120, H + 120), C[sea && sea[0] || 'aegean'], sea && sea[1] || .62, 'wash', 0);
  wash(b, L.deep, C[L.deepC || 'blue'], L.deepO || .34, 'wash', 0);
  var coastD = curve(L.coast), landC = coastD + ' L' + L.close.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + ' Z';
  body(b, landC, C.cream, 1);
  wash(b, landC, C.sun, .22, 'wash', 0);
  if (M.sum) wash(M.sum, landC, (M.S||SUM).meadow, (M.S||SUM).mop || .74, 'wash', 0);
  if (M.aut) wash(M.aut, landC, (M.A||AUT).meadow, (M.A||AUT).mop || .74, 'wash', 0);
  if (M.one) wash(M.one, landC, M.pal.meadow, .74, 'wash', 0);
  /* a sand line along the shore, kept on the land side */
  el('path', {d:coastD, transform:'translate(' + fx(12 * L.wx) + ' ' + fx(12 * L.wy) + ')', fill:'none', stroke:C.sun, 'stroke-width':20, 'stroke-opacity':.75, filter:'url(#washS)'}, M.ink);
  var k = inkGroup(M.ink);
  line(k, coastD, 2, .9);
  [[7, .42], [15, .3], [25, .2], [38, .12]].forEach(function(o){ el('path', {d:coastD, transform:'translate(' + fx(-o[0] * L.wx) + ' ' + fx(-o[0] * L.wy) + ')', 'stroke-width':1.1, opacity:o[1]}, k); });
  return landC;
}
/* hills drawn as contour rings: the survey's level lines, painted */
function hill(M, cx, cy, rx, ry, n, seed){
  var r = rng(seed), rings = [];
  for (var i = 0; i < n; i++){ var t = 1 - i / n; rings.push(blob(r, cx + (r() - .5) * rx * .12 * i, cy - i * ry * .06, rx * t, ry * t, 11, .14)); }
  rings.forEach(function(d, i){
    if (M.sum) wash(M.sum, d, (M.S||SUM).hill[Math.min(i, 4)], .44, 'washS', 0);
    if (M.aut) wash(M.aut, d, (M.A||AUT).hill[Math.min(i, 4)], .44, 'washS', 0);
    if (M.one) wash(M.one, d, M.pal.hill[Math.min(i, 4)], .44, 'washS', 0);
  });
  var k = inkGroup(M.ink, {opacity:.5});
  rings.forEach(function(d, i){ el('path', {d:d, 'stroke-width':i % 2 ? .8 : 1.2}, k); });
  var top = [cx + (n - 1) * 0, cy - (n - 1) * ry * .06];
  line(k, 'M' + fx(top[0] - 5) + ' ' + fx(top[1] + 3) + ' l5 -9 l5 9 Z', 1.2, 1);
}
/* a copse: round canopies, the season in their colour, ink trunks */
function trees(M, cx, cy, rx, ry, n, seed, s){
  var r = rng(seed), k = inkGroup(M.ink, {opacity:.8}), sItems = [], aItems = [], oItems = [], d = '', pts = [];
  s = s || 1;
  for (var i = 0; i < n; i++){ var a = r() * 6.28, q = Math.sqrt(r()); pts.push([cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q, (.8 + r() * .5) * s]); }
  pts.sort(function(a, b){ return a[1] - b[1]; });
  pts.forEach(function(p, i){
    var c = blob(r, p[0], p[1] - 12 * p[2], 10 * p[2], 9 * p[2], 7, .16);
    sItems.push([c, (M.S||SUM).tree[i % 3], .9]); aItems.push([c, (M.A||AUT).tree[(i + 1) % 3], .9]); oItems.push([c, M.pal ? M.pal.tree[i % 3] : '', .9]);
    d += 'M' + fx(p[0]) + ' ' + fx(p[1] - 4 * p[2]) + ' v' + fx(6 * p[2]) + ' M' + fx(p[0] - 8 * p[2]) + ' ' + fx(p[1] - 9 * p[2]) + ' a ' + fx(9 * p[2]) + ' ' + fx(8 * p[2]) + ' 0 0 0 ' + fx(13 * p[2]) + ' ' + fx(5 * p[2]) + ' ';
  });
  if (M.sum) glaze(M.sum, sItems); if (M.aut) glaze(M.aut, aItems); if (M.one) glaze(M.one, oItems);
  wash(M.base, blob(r, cx + 10 * s, cy + 4 * s, rx * .85, ry * .36, 9), '#2F6E4E', .1, 'washS', 0);
  line(k, d, 1.1, .8);
}
/* a patchwork of fields, hedged in ink */
function fields(M, cx, cy, cols, rows, cw, ch, rot, seed){
  var r = rng(seed), sI = [], aI = [], oI = [], hedge = '', a = rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  function P(u, v){ return [cx + u * ca - v * sa, cy + u * sa + v * ca]; }
  var jx = [], i, j;
  for (i = 0; i <= cols; i++){ jx[i] = []; for (j = 0; j <= rows; j++) jx[i][j] = [(i - cols / 2) * cw + (i % cols ? (r() - .5) * cw * .3 : 0), (j - rows / 2) * ch + (j % rows ? (r() - .5) * ch * .3 : 0)]; }
  for (i = 0; i < cols; i++) for (j = 0; j < rows; j++){
    var q = [jx[i][j], jx[i + 1][j], jx[i + 1][j + 1], jx[i][j + 1]].map(function(p){ return P(p[0], p[1]); });
    var d = 'M' + q.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + ' Z', ci = Math.floor(r() * 7);
    sI.push([d, (M.S||SUM).field[ci], .8]); aI.push([d, (M.A||AUT).field[ci], .8]); if (M.pal) oI.push([d, M.pal.field[ci], .8]);
    hedge += d + ' ';
    if (r() < .45){ /* furrows */
      for (var f = 1; f < 4; f++){ var t = f / 4, p0 = [q[0][0] + (q[3][0] - q[0][0]) * t, q[0][1] + (q[3][1] - q[0][1]) * t], p1 = [q[1][0] + (q[2][0] - q[1][0]) * t, q[1][1] + (q[2][1] - q[1][1]) * t];
        hedge += 'M' + fx(p0[0] + (p1[0] - p0[0]) * .12) + ' ' + fx(p0[1] + (p1[1] - p0[1]) * .12) + ' L' + fx(p0[0] + (p1[0] - p0[0]) * .88) + ' ' + fx(p0[1] + (p1[1] - p0[1]) * .88) + ' '; }
    }
  }
  if (M.sum) glaze(M.sum, sI); if (M.aut) glaze(M.aut, aI); if (M.one) glaze(M.one, oI);
  line(inkGroup(M.ink, {opacity:.45}), hedge, .9, 1);
}
/* water in the land: drawn on top of the season, it does not change colour */
function river(g, pts, w){
  var d = curve(pts);
  var p = el('g', {filter:'url(#washS)', style:'mix-blend-mode:multiply'}, g);
  el('path', {d:d, fill:'none', stroke:C.aegean, 'stroke-width':w + 3, 'stroke-opacity':.5, 'stroke-linecap':'round'}, p);
  el('path', {d:d, fill:'none', stroke:C.blue, 'stroke-width':w * .55, 'stroke-opacity':.45, 'stroke-linecap':'round'}, p);
  var k = inkGroup(g);
  line(k, d, 1.1, .55);
  el('path', {d:d, transform:'translate(1.5 ' + fx(w * .6) + ')', 'stroke-width':.9, opacity:.4}, k);
  return d;
}
/* an inked road: an ink casing with sunflower laid inside it */
function road(g, pts, w, fill){
  var d = curve(pts); w = w || 8;
  var k = el('g', {filter:'url(#nib)', fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round'}, g);
  el('path', {d:d, stroke:C.ink, 'stroke-width':w + 3.2}, k);
  el('path', {d:d, stroke:fill || C.sun, 'stroke-width':w}, k);
  el('path', {d:d, stroke:C.ink, 'stroke-width':.8, 'stroke-dasharray':'2 9', opacity:.5}, k);
  return d;
}
function bridge(g, x, y, a, s){
  var k = inkGroup(g, {transform:'translate(' + fx(x) + ' ' + fx(y) + ') rotate(' + a + ') scale(' + (s || 1) + ')'});
  line(k, 'M -12 -9 q 12 4 24 0 M -12 9 q 12 -4 24 0 M -12 -9 l -4 -4 M 12 -9 l 4 -4 M -12 9 l -4 4 M 12 9 l 4 4', 1.5, .9);
}

/* ---------- towns: little gouache houses, gable to the viewer ---------- */
var WALLS = [C.cream, C.sun, C.coral, C.teal, '#F2C98A', C.magenta];
var ROOFS = [C.brick, C.coral, C.rust, C.violet, C.viridian, C.brick];
function pth(a){ return a.map(function(v){ return typeof v === 'number' ? fx(v) : v; }).join(' '); }
/* x,y: bottom-left of the front wall. o.lit paints the windows as lamps (opaque, over the glaze). */
function house(g, inkD, x, y, w, h, rh, wall, roof, o){
  o = o || {};
  var dx = w * .55, dy = -w * .26;
  var front = pth(['M', x, y, 'v', -h, 'l', w / 2, -rh, 'l', w / 2, rh, 'v', h, 'Z']);
  var side = pth(['M', x + w, y, 'l', dx, dy, 'v', -h, 'l', -dx, -dy, 'Z']);
  var roofS = pth(['M', x + w / 2, y - h - rh, 'l', dx, dy, 'L', x + w + dx, y - h + dy, 'L', x + w, y - h, 'Z']);
  body(g, front + side + roofS, C.cream, 1);
  glaze(g, [[front, wall, .5], [side, wall, .55], [side, C.violet, .34], [roofS, roof, .95], [front, C.ochre, .08]].concat(o.lit ? [[front + side, C.blue, .26], [roofS, C.blue, .18]] : []));
  var win = [], dw = w * .2, dh = h * .5;
  win.push(pth(['M', x + w / 2 - dw / 2, y, 'v', -dh, 'h', dw, 'v', dh]));
  if (w > 18) { var ws = w * .16; win.push(R(x + w * .1, y - h * .82, ws, ws * .9), R(x + w * .9 - ws, y - h * .82, ws, ws * .9)); }
  if (o.lit) win.forEach(function(d, i){ el('path', {d:i ? d : d + 'Z', fill:'#FFB52E'}, g); });
  if (o.chimney) { var cx = x + w / 2 + dx * .55, cy = y - h - rh + dy * .55 + 4; body(g, R(cx, cy - 12, 6, 12), C.cream, 1); glaze(g, [[R(cx, cy - 12, 6, 12), C.brick, .8]]); inkD.push(R(cx, cy - 12, 6, 12)); }
  var A = [x + w / 2, y - h - rh], Dq = [x + w, y - h];
  [.34, .67].forEach(function(t){ var p = [A[0] + (Dq[0] - A[0]) * t, A[1] + (Dq[1] - A[1]) * t]; inkD.push(pth(['M', p[0] + dx * .08, p[1] + dy * .08, 'l', dx * .84, dy * .84])); });
  inkD.push(front, side, roofS);
  inkD.push.apply(inkD, win);
}
/* a town: rows of houses back to front, one landmark, a name lettered under it */
function town(g, x, y, s, kind, seed, o){
  o = o || {};
  var r = rng(seed), t = el('g', {}, g), inkD = [], list = [];
  var rows = [[-26, 2], [0, 2], [28, 3]];
  rows.forEach(function(rw, ri){
    for (var i = 0; i < rw[1]; i++){
      var off = (i - (rw[1] - 1) / 2) * 44 + (r() - .5) * 8 + (ri === 1 ? 0 : (r() - .5) * 10);
      if (ri === 1 && Math.abs(off) < 30) off += off < 0 ? -26 : 26;
      list.push({x:x + off * s, y:y + rw[0] * s, w:(20 + r() * 8) * s, h:(13 + r() * 5) * s, rh:(9 + r() * 5) * s, wall:WALLS[Math.floor(r() * 6)], roof:ROOFS[Math.floor(r() * 6)]});
    }
  });
  list.push({mark:true, x:x, y:y + 4 * s});
  list.sort(function(a, b){ return a.y - b.y; });
  list.forEach(function(h){
    if (!h.mark) return house(t, inkD, h.x - h.w / 2, h.y, h.w, h.h, h.rh, h.wall, h.roof, {lit:o.lit});
    landmark(t, inkD, h.x, h.y, s, kind, o);
  });
  line(inkGroup(t), inkD.join(' '), 1.15 * Math.max(.8, s), .9);
  if (o.name) label(g, x + 6 * s, y + 52 * s, o.name, o.size || 15);
  return t;
}
function landmark(t, inkD, x, y, s, kind, o){
  if (kind === 'house') { /* the House: the biggest roof in town, a chimney, a garden fence */
    house(t, inkD, x - 24 * s, y, 44 * s, 26 * s, 20 * s, C.sun, C.brick, {lit:o.lit, chimney:true});
  } else if (kind === 'interviews') { /* a hall with a clock tower */
    house(t, inkD, x - 16 * s, y, 40 * s, 20 * s, 14 * s, C.cream, C.viridian, {lit:o.lit});
    var tx = x - 30 * s, tw = 14 * s, th = 50 * s, tower = R(tx, y - th, tw, th), cap = pth(['M', tx - 2 * s, y - th, 'L', tx + tw / 2, y - th - 18 * s, 'L', tx + tw + 2 * s, y - th, 'Z']);
    body(t, tower + cap, C.cream, 1);
    glaze(t, [[tower, C.teal, .5], [pth(['M', tx + tw * .55, y, 'V', y - th, 'H', tx + tw, 'V', y, 'Z']), C.violet, .3], [cap, C.coral, .95]]);
    el('circle', {cx:fx(tx + tw / 2), cy:fx(y - th + 9 * s), r:fx(4 * s), fill:C.cream, stroke:C.ink, 'stroke-width':1}, t);
    inkD.push(tower, cap, pth(['M', tx + tw / 2, y - th + 9 * s, 'v', -3 * s, 'M', tx + tw / 2, y - th + 9 * s, 'l', 2.4 * s, 1 * s]));
  } else { /* product work: a workshop with a sawtooth roof and a tall chimney */
    var w = 58 * s, h = 18 * s, x0 = x - w / 2, teeth = '', glass = [];
    var wall = R(x0, y - h, w, h);
    for (var i = 0; i < 3; i++){ var a = x0 + i * w / 3; teeth += pth(['M', a, y - h, 'L', a, y - h - 13 * s, 'L', a + w / 3, y - h, 'Z']); glass.push([pth(['M', a, y - h, 'L', a, y - h - 13 * s, 'L', a + 5 * s, y - h - 9 * s, 'L', a + 5 * s, y - h, 'Z']), C.teal, .7]); }
    var side = pth(['M', x0 + w, y, 'l', 16 * s, -8 * s, 'v', -h, 'l', -16 * s, 8 * s, 'Z']), ch = R(x0 + w * .72, y - h - 40 * s, 7 * s, 40 * s);
    body(t, wall + teeth + side + ch, C.cream, 1);
    glaze(t, [[wall, C.coral, .55], [teeth, C.violet, .45], [side, C.coral, .5], [side, C.violet, .34], [ch, C.brick, .85]].concat(glass));
    if (o.lit) for (var j = 0; j < 4; j++) el('path', {d:R(x0 + 6 * s + j * 13 * s, y - h * .7, 7 * s, 6 * s), fill:C.sun}, t);
    inkD.push(wall, teeth, side, ch, pth(['M', x0 + w * .72, y - h - 30 * s, 'h', 7 * s, 'M', x0 + w * .72, y - h - 20 * s, 'h', 7 * s]));
  }
}
function label(g, x, y, text, size){
  var t = el('text', {x:fx(x), y:fx(y), 'text-anchor':'middle', fill:C.ink, stroke:C.cream, 'stroke-width':4.5, 'stroke-opacity':.85, 'paint-order':'stroke', 'stroke-linejoin':'round',
    style:'font:500 ' + size + 'px "Bricolage Grotesque", sans-serif;letter-spacing:.16em;text-transform:uppercase'}, g);
  t.textContent = text;
  return t;
}

/* ---------- survey furniture ---------- */
function graticule(g, W, H, step){
  var k = inkGroup(g, {opacity:.14}), d = '';
  for (var x = step / 2; x < W; x += step) d += pth(['M', x, -20, 'Q', x + (x - W / 2) * .05, H / 2, x, H + 20]) + ' ';
  for (var y = step / 2; y < H; y += step) d += pth(['M', -20, y, 'Q', W / 2, y - 14, W + 20, y]) + ' ';
  line(k, d, 1, 1);
}
function compass(g, x, y, r){
  var k = inkGroup(g), d = '', i;
  function pt(a, rr){ return [x + Math.cos(a) * rr, y + Math.sin(a) * rr]; }
  function tri(a, b, c){ return 'M' + [a, b, c].map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + ' Z'; }
  var ring = pth(['M', x - r, y, 'a', r, r, '0 1 0', 2 * r, 0, 'a', r, r, '0 1 0', -2 * r, 0]);
  body(g, ring, C.cream, .9);
  glaze(g, [[ring, C.sun, .22]]);
  for (i = 0; i < 36; i++){ var a = i / 36 * 6.283, p0 = pt(a, r * (i % 9 ? .9 : .82)), p1 = pt(a, r); d += pth(['M', p0[0], p0[1], 'L', p1[0], p1[1]]) + ' '; }
  var dark = '', light = [];
  for (i = 0; i < 8; i++){
    var A = -Math.PI / 2 + i * Math.PI / 4, big = i % 2 === 0, tip = pt(A, r * (big ? (i === 0 ? 1.22 : 1.08) : .68)), wl = pt(A - Math.PI / 2, r * (big ? .15 : .09)), wr = pt(A + Math.PI / 2, r * (big ? .15 : .09)), c = [x, y];
    var L1 = tri(c, tip, wl), L2 = tri(c, tip, wr);
    if (big) { dark += L1 + ' '; light.push([L2, C.sun, .95]); } else { light.push([L1, C.teal, .8], [L2, C.cream, .2]); }
    d += L1 + ' ' + L2 + ' ';
  }
  var lg = el('g', {}, g); body(lg, light.map(function(l){ return l[0]; }).join(' '), C.cream, 1); glaze(lg, light);
  el('path', {d:dark, fill:C.ink, opacity:.9}, el('g', {filter:'url(#nib)'}, g));
  line(k, ring + ' ' + pth(['M', x - r * .9, y, 'a', r * .9, r * .9, '0 1 0', 1.8 * r, 0, 'a', r * .9, r * .9, '0 1 0', -1.8 * r, 0]) + ' ' + d, 1.1, .9);
  el('circle', {cx:fx(x), cy:fx(y), r:fx(r * .07), fill:C.coral, stroke:C.ink, 'stroke-width':1}, g);
  label(g, x, y - r * 1.3, 'N', Math.max(12, r * .26));
}
/* wave marks in the open sea, never close to the coast */
function waves(g, L, seed, n){
  var r = rng(seed), k = inkGroup(g, {opacity:.4, stroke:L.waveColor || C.ink}), d = '', c = 0, tries = 0;
  while (c < n && tries++ < n * 30){
    var x = r() * L.W, y = r() * L.H;
    if (inPoly([x + 50 * L.wx, y + 50 * L.wy], L.poly) || (L.skip && L.skip(x, y))) continue;
    var s = .8 + r() * .6; d += pth(['M', x, y, 'q', 5 * s, -5 * s, 10 * s, 0, 'q', 5 * s, -5 * s, 10 * s, 0]) + ' '; c++;
  }
  line(k, d, 1.2, 1);
}
/* pencil: loose wandering routes, the tabs. A loop where you went round in circles, an x where you stopped. */
function wander(r, x, y, steps, step){
  var pts = [[x, y]], a = r() * 6.283, cv = 0;
  for (var i = 0; i < steps; i++){
    cv += (r() - .5) * .45; cv *= .9;
    if (r() < .04) cv = (r() < .5 ? -1 : 1) * (.55 + r() * .3);
    a += cv; x += Math.cos(a) * step; y += Math.sin(a) * step; pts.push([x, y]);
  }
  return pts;
}
function pencil(g, towns, seed, per, k){
  var r = rng(seed), gg = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, g), x = '';
  k = k || 1;
  towns.forEach(function(t){
    for (var i = 0; i < per; i++){
      var pts = wander(r, t[0] + (r() - .5) * 40 * k, t[1] + (r() - .5) * 26 * k, 30 + Math.floor(r() * 50), 10 * k);
      el('path', {d:curve(pts), 'stroke-width':(1.3 + r() * .7).toFixed(2), opacity:(.62 + r() * .32).toFixed(2)}, gg);
      if (r() < .5) { var e = pts[pts.length - 1], q = 4 * k; x += pth(['M', e[0] - q, e[1] - q, 'l', 2 * q, 2 * q, 'M', e[0] + q, e[1] - q, 'l', -2 * q, 2 * q]) + ' '; }
    }
  });
  el('path', {d:x, 'stroke-width':1.3, opacity:.75}, gg);
}
