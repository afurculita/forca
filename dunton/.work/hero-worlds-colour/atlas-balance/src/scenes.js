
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
/* dusk: mid values over an opaque ground, so no paper shows through the glaze */
var DUSK = {field:SPOT.field, tree:SUM.tree, hill:SPOT.hill, meadow:'#A9CF86'};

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

/* ---------- 4. the delight: one road still in pencil; ink it and it stays ---------- */
var penWay = [[150, 206], [240, 222], [330, 196], [410, 156], [480, 130], [508, 124]];
(function(){
  var s = document.getElementById('penArt'), M = layers(s, SPOT);
  patch(M, 330, 196, 312, 76, 601);
  hill(M, 510, 150, 108, 46, 4, 604);
  road(M.ink, [[-10, 220], [70, 214], [150, 206]], 8);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, M.ink), r = rng(607);
  for (var i = 0; i < 3; i++) el('path', {d:curve(penWay.map(function(p){ return [p[0] + (r() - .5) * 5, p[1] + (r() - .5) * 5 + (i - 1) * 3]; })), 'stroke-width':1.5, opacity:.9}, g);
  /* the ink version waits under a dash, drawn along the route when you ask */
  var d = curve(penWay), inkG = el('g', {filter:'url(#nib)', fill:'none', 'stroke-linecap':'round'}, M.ink);
  el('path', {d:d, class:'penInk', stroke:C.ink, 'stroke-width':11.2}, inkG);
  el('path', {d:d, class:'penInk', stroke:C.sun, 'stroke-width':8}, inkG);
  var len = Math.ceil(inkG.firstChild.getTotalLength ? inkG.firstChild.getTotalLength() : 600) + 20;
  s.style.setProperty('--len', len);
  var hutInk = [];
  house(M.ink, hutInk, 492, 122, 28, 17, 13, C.coral, C.viridian, {});
  line(inkGroup(M.ink), hutInk.join(' '), 1.2, .9);
})();

/* ---------- the road that links the stops: a thin inked line in the left margin (wide screens only) ---------- */
var roadSvg = document.getElementById('roadArt'), roadW = 0;
function buildRoad(){
  var Wp = document.documentElement.clientWidth;
  if (Wp < 1360) { roadSvg.style.display = 'none'; roadW = 0; return; }
  roadSvg.style.display = '';
  var mr = roadSvg.parentNode.getBoundingClientRect(), sh = document.querySelector('.s2 .sheet').getBoundingClientRect(), pa = document.querySelector('.pen-art').getBoundingClientRect();
  var top = sh.bottom - mr.top - 120, bot = pa.top - mr.top + pa.height, W = Wp;
  roadSvg.style.top = fx(top) + 'px'; roadSvg.style.height = fx(bot - top + 40) + 'px';
  roadSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + fx(bot - top + 40));
  roadSvg.textContent = '';
  var mx = Math.max(30, (sh.left - mr.left) * .5), y0 = sh.bottom - mr.top - top, pts = [[sh.left - mr.left + 40, y0 - 40], [sh.left - mr.left - 6, y0 + 10], [mx + 6, y0 + 90]], stops = [];
  document.querySelectorAll('#features .row').forEach(function(rw, i){
    var b = rw.getBoundingClientRect(), y = b.top + b.height / 2 - mr.top - top;
    pts.push([mx + (i % 2 ? 12 : -12), y - b.height * .3], [mx + (i % 2 ? -8 : 8), y + b.height * .3]);
    stops.push([mx + (i % 2 ? 2 : -2), y]);
  });
  var ey = pa.top - mr.top - top + pa.height * (220 / 300);
  pts.push([mx, ey - 90], [mx + 30, ey - 14], [pa.left - mr.left - 4, ey]);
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

/* ---------- 6. home on the map at dusk: one bounded band ---------- */
(function(){
  var s = document.getElementById('closeArt'), M = layers(s, DUSK), sd = 800, W = 1600, H = 600;
  /* painted in daylight colours, then one even dusk glaze with no bloom holes: the brights deepen, no paper mist shows through */
  paperRect(M.base, W, H);
  el('rect', {x:-40, y:-40, width:W + 80, height:H + 80, fill:'#E7EDC2'}, M.base);
  wash(M.one, R(-40, -40, W + 80, H + 80), DUSK.meadow, .5, 'washS', 0);
  [[330, 170, 4, 2, 120, 76, -6], [1270, 150, 4, 2, 120, 76, 6], [1200, 470, 3, 2, 120, 70, -4]].forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], sd++); });
  hill(M, 420, 470, 170, 80, 4, sd++);
  [[600, 250, 80, 34, 7], [1060, 430, 80, 34, 7]].forEach(function(t){ trees(M, t[0], t[1], t[2], t[3], t[4], sd++, 1.5); });
  el('rect', {x:-40, y:-40, width:W + 80, height:H + 80, fill:'#4F57C4', opacity:.3, style:'mix-blend-mode:multiply'}, M.one);
  graticule(M.ink, W, H, 200);
  river(M.ink, [[1700, 330], [1420, 380], [1160, 520], [980, 640]], 12);
  var lamps = [];
  [[[-30, 250], [300, 300], [600, 350], [800, 330]], [[1630, 200], [1300, 260], [1000, 330], [800, 330]], [[560, 640], [700, 480], [800, 330]]].forEach(function(p){ lamps.push(road(M.ink, p, 10)); });
  /* lamps along every road home, opaque paint over the dusk glaze */
  var lg = el('g', {}, M.ink);
  lamps.forEach(function(d){
    var p = el('path', {d:d}, lg), L = p.getTotalLength(); lg.removeChild(p);
    for (var t = 70; t < L - 150; t += 130){ var q = p.getPointAtLength(t); el('circle', {cx:fx(q.x + 14), cy:fx(q.y - 10), r:5, fill:C.sun, stroke:C.ink, 'stroke-width':1.3}, lg); el('path', {d:pth(['M', q.x + 14, q.y - 5, 'v', 12]), stroke:C.ink, 'stroke-width':1.3}, lg); }
  });
  town(M.ink, 800, 330, 2.3, 'house', sd++, {lit:true});
})();
