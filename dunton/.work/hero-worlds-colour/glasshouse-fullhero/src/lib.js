var NS = 'http://www.w3.org/2000/svg';
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F'};
var LEAD = '#2A2420', SHEEN = '#7a6e62', IRON = '#22332d', IRON2 = '#36503f';
/* glass: Dunton's five brights as pot metal, deepened and broken, three cuts of each so neighbours never match */
var G = {
  ultra:['#22378c','#2b44a0','#3450b0'], cobalt:['#2f5fb8','#3a6cc4','#4679cf'],
  teal:['#15897a','#1f9c89','#2cb29b'], aqua:['#5fd0bb','#76dac6','#92e2d1'],
  leaf:['#1c6a4c','#237858','#2b8763'], moss:['#5f9e45','#70ae53','#82bd61'],
  sun:['#f4b52c','#ffc945','#ffd567'], ochre:['#d4861d','#e0972a','#eaa83d'],
  coral:['#e4553a','#ff6b4a','#ff825f'], terra:['#b8532f','#c76238','#d27143'],
  ruby:['#a2302e','#b53b33'], magenta:['#c84285','#e4599b','#ea72aa'],
  violet:['#6b45cf','#8b5cf6','#9b73f6'], plum:['#553896','#6444aa'],
  clear:['#e6ead8','#edeedf','#e0e6d6'], wash:['#dce9dd','#e3ede0','#d6e6dc','#e7eee2','#dfeadf']
};
var BRICK = ['#97462f','#a4523a','#8a412d','#ad5b3e','#954e38','#b4633f'];
var WOOD = ['#8a5a36','#966540','#7d5131','#a06e45'];
var POT = ['#c8643a','#d27345','#bd5a33','#cc6b3f'];
var LEAF = ['#1f6e4f','#2a8060','#3c8f52','#5a9e45','#247a5c'];
var BLOOM = ['#E4599B','#FF6B4A','#FFC945','#8B5CF6','#ff8a5c','#f06aa8'];
var PID = 0;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function grp(parent, attrs){ return el('g', attrs || {}, parent); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function fx(v){ return v.toFixed(1); }
function fx3(v){ return v.toFixed(3); }
function pt(p){ return fx(p[0]) + ' ' + fx(p[1]); }
function pick(k, r){ var a = G[k] || [k]; return a[Math.floor(r() * a.length)]; }
function any(a, r){ return a[Math.floor(r() * a.length)]; }
function curve(pts){ /* open Catmull-Rom through the points */
  var d = 'M' + pt(pts[0]);
  for (var i = 0; i < pts.length - 1; i++){
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + pt(p2);
  }
  return d;
}
function rect(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + ' H' + fx(x + w) + ' V' + fx(y + h) + ' H' + fx(x) + ' Z'; }
function circ(cx, cy, r){ return 'M' + fx(cx - r) + ' ' + fx(cy) + ' a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(2 * r) + ' 0 a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(-2 * r) + ' 0Z'; }
function arch(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y + h) + ' L' + fx(x) + ' ' + fx(y + w / 2) + ' A' + fx(w / 2) + ' ' + fx(w / 2) + ' 0 0 1 ' + fx(x + w) + ' ' + fx(y + w / 2) + ' L' + fx(x + w) + ' ' + fx(y + h) + ' Z'; }
function poly(pts){ return 'M' + pts.map(pt).join(' L') + 'Z'; }
function under(pts, x0, x1, yb){ return curve(pts) + ' L' + x1 + ' ' + yb + ' L' + x0 + ' ' + yb + ' Z'; }
/* a leaf from its base toward angle a (radians): length len, half-width w */
function leafD(x, y, len, w, a){
  var ca = Math.cos(a), sa = Math.sin(a);
  function P(u, v){ return [x + u * ca - v * sa, y + u * sa + v * ca]; }
  return 'M' + pt(P(0, 0)) + ' C' + pt(P(len * .25, w * 1.25)) + ' ' + pt(P(len * .72, w * .95)) + ' ' + pt(P(len, 0)) +
    ' C' + pt(P(len * .72, -w * .95)) + ' ' + pt(P(len * .25, -w * 1.25)) + ' ' + pt(P(0, 0)) + 'Z';
}
function along(x, y, a, d){ return [x + Math.cos(a) * d, y + Math.sin(a) * d]; }

/* ---------- surfaces: grain and mottle laid over paint ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.09' numOctaves='4' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='1.6' result='l'><feDistantLight azimuth='225' elevation='58'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.3' intercept='.74'/><feFuncG type='linear' slope='.3' intercept='.73'/><feFuncB type='linear' slope='.3' intercept='.72'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.getElementById('grainImg').setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(tile));
function surface(g, x, y, w, h, k){
  k = k == null ? 1 : k;
  el('rect', {x:x, y:y, width:w, height:h, fill:'url(#grain)', style:'mix-blend-mode:multiply', opacity:fx3(.6 * k)}, g);
  el('rect', {x:x, y:y, width:w, height:h, filter:'url(#mottle)', style:'mix-blend-mode:soft-light', opacity:fx3(.5 * k)}, g);
}
function streaks(g, x, y, w, h, op, rot){
  var s = el('rect', {x:x, y:y, width:w, height:h, filter:'url(#streak)', style:'mix-blend-mode:soft-light', opacity:op}, g);
  if (rot) s.setAttribute('transform', 'rotate(' + rot + ' ' + fx(x + w / 2) + ' ' + fx(y + h / 2) + ')');
  return s;
}
function paint(par){ return grp(par, {filter:'url(#bodyF)'}); }
function glaze(par, op, col){ return grp(par, {filter:'url(#washS)', style:'mix-blend-mode:multiply', opacity:op, fill:col || '#3a3f8a'}); }

/* ---------- leaded glass ---------- */
/* an irregular grid of cuts: tilted rows, slanted joints, so no two panes are the same */
function grid(r, ix, iy, iw, ih, ch, cw){
  var lines = [{a:iy - 400, b:iy - 400}], x0 = ix - 30, x1 = ix + iw + 30, y = iy + ch * (.6 + r() * .5);
  while (y < iy + ih - ch * .45){ var tilt = (r() - .5) * ch * .3; lines.push({a:y + tilt, b:y - tilt}); y += ch * (.8 + r() * .45); }
  lines.push({a:iy + ih + 400, b:iy + ih + 400});
  function yAt(L, x){ return L.a + (L.b - L.a) * (x - x0) / (x1 - x0); }
  var cells = [], d = '', i, j;
  for (i = 1; i < lines.length - 1; i++) d += 'M' + fx(x0) + ' ' + fx(lines[i].a) + ' L' + fx(x1) + ' ' + fx(lines[i].b);
  for (i = 0; i < lines.length - 1; i++){
    var T = lines[i], B = lines[i + 1], cuts = [[x0, x0]], xx = ix + cw * (.3 + r() * .7);
    while (xx < ix + iw - cw * .35){ var s = (r() - .5) * cw * .35; cuts.push([xx + s, xx - s]); xx += cw * (.75 + r() * .6); }
    cuts.push([x1, x1]);
    for (j = 0; j < cuts.length - 1; j++){
      var L = cuts[j], R = cuts[j + 1];
      cells.push({
        d:'M' + fx(L[0]) + ' ' + fx(yAt(T, L[0])) + ' L' + fx(R[0]) + ' ' + fx(yAt(T, R[0])) + ' L' + fx(R[1]) + ' ' + fx(yAt(B, R[1])) + ' L' + fx(L[1]) + ' ' + fx(yAt(B, L[1])) + 'Z',
        cx:(L[0] + R[0] + L[1] + R[1]) / 4, cy:Math.max(iy, Math.min(iy + ih, (yAt(T, (L[0] + R[0]) / 2) + yAt(B, (L[1] + R[1]) / 2)) / 2))
      });
      if (j > 0) d += 'M' + fx(L[0]) + ' ' + fx(yAt(T, L[0])) + ' L' + fx(L[1]) + ' ' + fx(yAt(B, L[1]));
    }
  }
  cells.d = d;
  return cells;
}
/*
  One leaded panel (arched, or square with o.square). A border of small panes in two colours; inside, bands cut by
  the grid, subject shapes leaded around their edges, painted line work, streaks and seeds, then the lead on top:
  steady width, round joints, a faint sheen down the middle of each came.
*/
function panel(parent, o){
  var r = rng(o.seed || 1), id = 'gp' + (PID++), n = 0, x = o.x, y = o.y, w = o.w, h = o.h, bw = o.bw || 14, lw = o.lw || 6;
  var shape = o.square ? function(a, b, c, e){ return rect(a, b, c, e); } : arch;
  var defs = el('defs', {}, parent);
  function clip(d){ var c = el('clipPath', {id:id + 'c' + (n++)}, defs); el('path', {d:d}, c); return 'url(#' + c.id + ')'; }
  var ix = x + bw, iy = y + bw, iw = w - 2 * bw, ih = h - 2 * bw, inner = shape(ix, iy, iw, ih);
  var root = grp(parent, {'clip-path':clip(shape(x, y, w, h)), id:id + 'r'});
  var mid = shape(x + bw / 2, y + bw / 2, w - bw, h - bw), sg = o.seg || 30;
  el('path', {d:mid, fill:'none', stroke:G[o.border][1], 'stroke-width':bw + 2}, root);
  el('path', {d:mid, fill:'none', stroke:G[o.border2][G[o.border2].length - 1], 'stroke-width':bw + 2, 'stroke-dasharray':sg + ' ' + sg}, root);
  var glass = grp(root, {'clip-path':clip(inner)});
  var cells = grid(r, ix, iy, iw, ih, o.cellH || 62, o.cellW || 66);
  var mask = el('mask', {id:id + 'm', maskUnits:'userSpaceOnUse', x:x - 20, y:y - 20, width:w + 40, height:h + 40}, defs);
  el('rect', {x:x - 20, y:y - 20, width:w + 40, height:h + 40, fill:'#fff'}, mask);
  var lead = '', rings = [];
  o.bands.forEach(function(b){
    var bg = grp(glass, {'clip-path':clip(b.d)});
    cells.forEach(function(c){ el('path', {d:c.d, fill:pick(b.glass, r)}, bg); });
    if (b.edge) lead += b.edge;
  });
  (o.shapes || []).forEach(function(s){
    if (s.ring){
      var q = s.ring, rm = (q[2] + q[3]) / 2, sl = Math.PI * 2 * rm / q[4];
      el('circle', {cx:fx(q[0]), cy:fx(q[1]), r:fx(rm), fill:'none', stroke:G[s.glass][1], 'stroke-width':fx(q[3] - q[2])}, glass);
      el('circle', {cx:fx(q[0]), cy:fx(q[1]), r:fx(rm), fill:'none', stroke:G[s.glass2][1], 'stroke-width':fx(q[3] - q[2]), 'stroke-dasharray':fx3(sl) + ' ' + fx3(sl)}, glass);
      el('circle', {cx:fx(q[0]), cy:fx(q[1]), r:fx(q[3] + lw / 2), fill:'#000'}, mask);
      lead += circ(q[0], q[1], q[3]) + circ(q[0], q[1], q[2]);
      rings.push([q[0], q[1], rm, q[3] - q[2], sl]);
      return;
    }
    el('path', {d:s.d, fill:pick(s.glass, r)}, glass);
    el('path', {d:s.d, fill:'#000', stroke:'#000', 'stroke-width':lw}, mask);
    lead += s.d;
  });
  if (o.paint) el('path', {d:o.paint, fill:'none', stroke:'#2b211b', 'stroke-width':o.paintW || 3, 'stroke-linecap':'round', 'stroke-linejoin':'round', opacity:.8}, glass);
  el('rect', {x:x, y:y, width:w, height:h, filter:'url(#glassTex)', style:'mix-blend-mode:overlay', opacity:o.tex == null ? .5 : o.tex}, glass);
  for (var i = 0; i < (o.seeds == null ? 14 : o.seeds); i++) el('circle', {cx:fx(ix + r() * iw), cy:fx(iy + r() * ih), r:fx(.8 + r() * 1.5), fill:'#fff', opacity:fx3(.16 + r() * .24)}, glass);
  var out = {cells:cells, ref:'#' + id + 'r', root:root};
  if (o.dim) out.dim = el('rect', {x:x, y:y, width:w, height:h, fill:'#1d2340', opacity:0}, glass);
  if (o.lit) cells.forEach(function(c){ c.lit = el('path', {d:c.d, fill:'#fff2cc', style:'mix-blend-mode:screen', opacity:0}, glass); });
  var Lg = grp(root, {fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round'});
  var mk = 'url(#' + mask.id + ')';
  el('path', {d:cells.d, stroke:LEAD, 'stroke-width':lw, mask:mk}, Lg);
  el('path', {d:lead + inner, stroke:LEAD, 'stroke-width':lw}, Lg);
  rings.forEach(function(q){ el('circle', {cx:fx(q[0]), cy:fx(q[1]), r:fx(q[2]), stroke:LEAD, 'stroke-width':fx(q[3] + 2), 'stroke-dasharray':fx3(lw * .8) + ' ' + fx3(q[4] - lw * .8), 'stroke-dashoffset':fx3(lw * .4)}, Lg); });
  el('path', {d:mid, stroke:LEAD, 'stroke-width':bw + 3, 'stroke-linecap':'butt', 'stroke-dasharray':fx3(lw * .8) + ' ' + fx3(sg - lw * .8), 'stroke-dashoffset':fx3(lw * .4)}, Lg);
  el('path', {d:cells.d, stroke:SHEEN, 'stroke-width':fx(lw * .24), opacity:.5, mask:mk}, Lg);
  el('path', {d:lead + inner, stroke:SHEEN, 'stroke-width':fx(lw * .24), opacity:.5}, Lg);
  el('path', {d:shape(x, y, w, h), stroke:LEAD, 'stroke-width':lw * 2}, Lg);
  return out;
}
/* light through glass, thrown onto a surface: the glass itself, skewed into place, lead gaps left dark. Screen only lightens. */
function thrown(par, ref, clipUrl, blend){
  var w = grp(par, {filter:'url(#projS)', style:'mix-blend-mode:' + (blend || 'screen'), opacity:0});
  if (clipUrl) w.setAttribute('clip-path', clipUrl);
  var u = el('use', {href:ref}, w);
  return {set:function(m, op){
    if (!m || op <= .003){ w.setAttribute('opacity', 0); return; }
    u.setAttribute('transform', 'matrix(' + m.map(fx3).join(' ') + ')'); w.setAttribute('opacity', fx3(op));
  }};
}
/* glass that throws light onto a horizontal plane yP below it: the sun's height lengthens it, its bearing shears it */
function floorMatrix(yP, fy, sh, vpx, spread){
  var s = 1 + (spread == null ? .3 : spread) * fy;
  return [s, 0, -sh * s, -fy, s * sh * yP + vpx * (1 - s), yP * (1 + fy)];
}
function clipPath(defs, d){ var c = el('clipPath', {id:'k' + (PID++)}, defs); el('path', {d:d}, c); return 'url(#' + c.id + ')'; }
