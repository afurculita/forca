
/* ================= below the hero: the product leads; the world touches only edges and four small spots ================= */
function layers(svg, pal){
  return {base:el('g', {}, svg), one:el('g', {}, svg), ink:el('g', {}, svg), pal:pal};
}
/* a patch of ground under a spot drawing: its gouache edge is the drawing's edge, no frame, no rectangle */
function patch(M, cx, cy, rx, ry, seed, col, op){
  var d = blob(rng(seed), cx, cy, rx, ry, 11, .12);
  wash(M.base, d, C.sun, .2, 'wash', 0);
  wash(M.one, d, col || M.pal.meadow, op || .5, 'wash', 0);
}
var SPOT = {field:['#FFC945', '#FF6B4A', '#FFC945', '#E4599B', '#8DC26F', '#FF6B4A', '#3ECFB2'], tree:SUM.tree, hill:['#D3E7A0', '#B5D985', '#93C468', '#6FAE5C', '#4E9A56'], meadow:'#B9D77E'};
var GOLD = {field:SPOT.field, tree:SUM.tree, hill:SPOT.hill, meadow:'#E9C76A'};

/* ---------- 2. the real thing: one compass rose beside the sheet ---------- */
(function(){
  var s = document.getElementById('roseArt');
  compass(s, 100, 112, 62);
})();

/* ---------- the four vignettes ---------- */
function theodolite(g, x, y, s){
  var k = inkGroup(g), legs = [[-52, 0], [46, 6], [8, 16]], top = [x, y - 120 * s], d = '';
  var wood = legs.map(function(l){ return pth(['M', top[0], top[1], 'L', x + l[0] * s, y + l[1] * s]); }).join(' ');
  el('path', {d:wood, stroke:C.ochre, 'stroke-width':7 * s, fill:'none', 'stroke-linecap':'round', filter:'url(#washS)', opacity:.95}, g);
  var plate = pth(['M', x - 24 * s, y - 122 * s, 'a', 24 * s, 7 * s, '0 1 0', 48 * s, 0, 'a', 24 * s, 7 * s, '0 1 0', -48 * s, 0]);
  var bodyD = R(x - 13 * s, y - 162 * s, 26 * s, 38 * s), tube = R(x - 40 * s, y - 182 * s, 80 * s, 13 * s), vial = R(x - 9 * s, y - 196 * s, 18 * s, 6 * s);
  body(g, plate + bodyD + tube + vial, C.cream, 1);
  glaze(g, [[plate, C.ochre, .8], [bodyD, C.sun, .9], [pth(['M', x + 2 * s, y - 162 * s, 'h', 11 * s, 'v', 38 * s, 'h', -11 * s, 'Z']), C.violet, .35], [tube, C.sun, .85], [tube, C.ochre, .3], [vial, C.teal, .9]]);
  legs.forEach(function(l){ d += pth(['M', top[0] - 3 * s, top[1], 'L', x + l[0] * s - 3 * s, y + l[1] * s, 'M', top[0] + 3 * s, top[1], 'L', x + l[0] * s + 3 * s, y + l[1] * s]) + ' '; });
  d += plate + bodyD + tube + vial + pth(['M', x - 13 * s, y - 182 * s, 'v', 20 * s, 'M', x + 13 * s, y - 182 * s, 'v', 20 * s, 'M', x - 30 * s, y - 182 * s, 'v', 13 * s, 'M', x + 30 * s, y - 182 * s, 'v', 13 * s]);
  d += pth(['M', x - 6 * s, y - 143 * s, 'a', 6 * s, 6 * s, '0 1 0', 12 * s, 0, 'a', 6 * s, 6 * s, '0 1 0', -12 * s, 0]);
  line(k, d, 1.3, .9);
}
function pole(g, x, y, h, s){ /* a ranging pole, banded red and white */
  var items = [], d = R(x - 2.5 * s, y - h, 5 * s, h);
  for (var i = 0; i < 6; i++) if (i % 2 === 0) items.push([R(x - 2.5 * s, y - h + i * h / 6, 5 * s, h / 6), C.brick, .95]);
  body(g, d, C.cream, 1); glaze(g, items); line(inkGroup(g), d, 1, .9);
}
function stone(g, x, y, s){ /* the benchmark stone: a broad arrow under a bar, cut into the face */
  var face = pth(['M', x - 30 * s, y, 'L', x - 28 * s, y - 70 * s, 'Q', x - 27 * s, y - 94 * s, x, y - 95 * s, 'Q', x + 27 * s, y - 94 * s, x + 28 * s, y - 70 * s, 'L', x + 30 * s, y, 'Z']);
  var side = pth(['M', x + 30 * s, y, 'L', x + 28 * s, y - 70 * s, 'Q', x + 27 * s, y - 94 * s, x, y - 95 * s, 'L', x + 14 * s, y - 99 * s, 'Q', x + 40 * s, y - 96 * s, x + 42 * s, y - 72 * s, 'L', x + 44 * s, y - 6 * s, 'Z']);
  wash(g, pth(['M', x - 30 * s, y, 'L', x - 190 * s, y + 30 * s, 'L', x - 170 * s, y + 52 * s, 'L', x + 44 * s, y + 4 * s, 'Z']), C.violet, .4, 'washS', 0);
  body(g, face + side, C.cream, 1);
  glaze(g, [[face, C.ochre, .4], [face, C.teal, .14], [side, C.violet, .45], [side, C.ochre, .3], [pth(['M', x - 26 * s, y - 40 * s, 'L', x + 28 * s, y - 52 * s, 'L', x + 30 * s, y, 'L', x - 30 * s, y, 'Z']), C.coral, .16]]);
  line(inkGroup(g), face + side + pth(['M', x - 14 * s, y - 64 * s, 'h', 28 * s, 'M', x, y - 61 * s, 'v', 24 * s, 'M', x, y - 61 * s, 'l', -9 * s, 15 * s, 'M', x, y - 61 * s, 'l', 9 * s, 15 * s]), 1.4, .9);
}

function spot(id, pal, draw){ var s = document.getElementById(id), M = layers(s, pal); draw(M, s); }
spot('sc1', SPOT, function(M){ /* No. 01: the House town at noon */
  patch(M, 205, 196, 178, 66, 501);
  fields(M, 318, 214, 2, 1, 46, 32, -6, 502);
  trees(M, 82, 170, 34, 18, 4, 503, 1.4);
  road(M.ink, [[30, 246], [110, 226], [196, 200]], 9);
  town(M.ink, 205, 186, 1.55, 'house', 506, {name:'House', size:17});
});
spot('sc3', SPOT, function(M){ /* No. 03: the theodolite on the hill, Steward's lines still in pencil */
  patch(M, 205, 214, 180, 52, 521);
  hill(M, 262, 214, 118, 46, 4, 522);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, M.ink);
  el('path', {d:'M 262 92 C 200 98 140 120 92 150 M 262 92 C 210 120 150 160 120 200', 'stroke-width':1.5, 'stroke-dasharray':'9 6', opacity:.85}, g);
  pole(M.ink, 92, 210, 66, .9);
  theodolite(M.ink, 262, 236, .9);
});
spot('sc4', GOLD, function(M){ /* No. 04: the benchmark stone at golden hour */
  patch(M, 200, 214, 176, 54, 531);
  road(M.ink, [[24, 244], [140, 236], [270, 226], [380, 214]], 8);
  stone(M.ink, 232, 214, 1.35);
});

/* ---------- the road that links the stops: a thin inked line in the left margin (wide screens only) ---------- */
var roadSvg = document.getElementById('roadArt'), roadW = 0;
function buildRoad(){
  var Wp = document.documentElement.clientWidth;
  if (Wp < 1360) { roadSvg.style.display = 'none'; roadW = 0; return; }
  roadSvg.style.display = '';
  var mr = roadSvg.parentNode.getBoundingClientRect(), sh = document.querySelector('.s2 .sheet').getBoundingClientRect(), pa = document.getElementById('pencil').getBoundingClientRect();
  var top = sh.bottom - mr.top - 120, bot = pa.top - mr.top, W = Wp;
  roadSvg.style.top = fx(top) + 'px'; roadSvg.style.height = fx(bot - top + 40) + 'px';
  roadSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + fx(bot - top + 40));
  roadSvg.textContent = '';
  var mx = Math.max(30, (sh.left - mr.left) * .5), y0 = sh.bottom - mr.top - top, pts = [[sh.left - mr.left + 40, y0 - 40], [sh.left - mr.left - 6, y0 + 10], [mx + 6, y0 + 90]], stops = [];
  document.querySelectorAll('#features .row').forEach(function(rw, i){
    var b = rw.getBoundingClientRect(), y = b.top + b.height / 2 - mr.top - top;
    pts.push([mx + (i % 2 ? 12 : -12), y - b.height * .3], [mx + (i % 2 ? -8 : 8), y + b.height * .3]);
    stops.push([mx + (i % 2 ? 2 : -2), y]);
  });
  var ey = pa.top - mr.top - top;
  pts.push([mx, ey - 70], [mx + 4, ey]);
  var k = el('g', {filter:'url(#nib)', fill:'none', 'stroke-linecap':'round', 'stroke-linejoin':'round'}, roadSvg), d = curve(pts);
  el('path', {d:d, stroke:C.ink, 'stroke-width':4.6, opacity:.85}, k);
  el('path', {d:d, stroke:C.sun, 'stroke-width':2.6}, k);
  /* a survey station at each stop: a small ring on the road */
  var p = el('path', {d:d}, roadSvg), L = p.getTotalLength(); roadSvg.removeChild(p);
  stops.forEach(function(s){
    var best = 0, bd = 1e9; for (var t = 0; t < L; t += 6){ var q = p.getPointAtLength(t), dd = Math.abs(q.y - s[1]); if (dd < bd) { bd = dd; best = t; } }
    var q2 = p.getPointAtLength(best);
    el('circle', {cx:fx(q2.x), cy:fx(q2.y), r:6, fill:C.cream, stroke:C.ink, 'stroke-width':1.4}, roadSvg);
    el('circle', {cx:fx(q2.x), cy:fx(q2.y), r:1.8, fill:C.ink}, roadSvg);
  });
  roadW = Wp;
}

