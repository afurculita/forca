
/* ================= the scenes below the hero: one svg each, painted in one season ================= */
function layers(svg, pal){
  return {base:el('g', {}, svg), one:el('g', {}, svg), ink:el('g', {}, svg), pal:pal};
}
/* land only, no sea: paper, a sun wash and the season's meadow */
function meadow(M, W, H, warm){
  paperRect(M.base, W, H);
  wash(M.base, R(-40, -40, W + 80, H + 80), C.sun, warm || .2, 'wash', 0);
  wash(M.one, R(-40, -40, W + 80, H + 80), M.pal.meadow, .6, 'wash', 0);
}
function glow(svg, W, H, items){ /* the light of the hour, glazed over everything painted so far */
  items.forEach(function(it){ wash(svg, it[0] || R(-40, -40, W + 80, H + 80), C[it[1]] || it[1], it[2], 'wash', 0); });
}
var DUSK = {field:['#5E9A72', '#8DB06A', '#D9B04A', '#3F8A6A', '#8E7BC8', '#2F7A66', '#D9905A'], tree:['#2F6E5E', '#1F5A50', '#3F7A62'], hill:['#8DBF8A', '#6FA57A', '#4F8A6A', '#3F7A62', '#2F6250'], meadow:'#4F9A8A'};
var GOLD = {field:SUM.field, tree:SUM.tree, hill:SUM.hill, meadow:'#B9CF72'};

/* ---------- 2. the fields beside the House, the real window pinned on them ---------- */
(function(){
  var s = document.getElementById('s2art'), M = layers(s, SUM), sd = 300;
  meadow(M, 1600, 1300);
  [[330, 170, 4, 3, 130, 84, -6], [1320, 1230, 6, 2, 130, 74, 4], [110, 720, 2, 7, 110, 120, 3], [1560, 760, 2, 6, 100, 120, -3], [760, 1250, 4, 2, 120, 70, -2]]
    .forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], sd++); });
  hill(M, 1400, 90, 190, 80, 5, sd++);
  [[900, 300, 90, 40, 9], [120, 1180, 80, 60, 9], [1520, 420, 50, 70, 7], [560, 330, 60, 30, 6]].forEach(function(t){ trees(M, t[0], t[1], t[2], t[3], t[4], sd++, 1.4); });
  graticule(M.ink, 1600, 1300, 200);
  river(M.ink, [[1700, 120], [1560, 260], [1500, 520], [1530, 800], [1480, 1080], [1560, 1340]], 14);
  road(M.ink, [[1000, -30], [1040, 120], [1180, 236], [960, 360], [480, 420], [160, 560], [120, 900], [300, 1150], [520, 1340]], 12);
  bridge(M.ink, 1508, 640, 90, 1.4);
  town(M.ink, 1190, 230, 2, 'house', sd++, {name:'House', size:22});
})();

/* ---------- 3. four stops on the road: the road is drawn through the figures as they are laid out ---------- */
var featSvg = document.getElementById('featArt'), featW = 0;
function buildFeat(){
  var sec = document.getElementById('features'), Wp = sec.clientWidth, Hp = sec.clientHeight;
  if (!Wp || Math.abs(Wp - featW) < 2 && featSvg.childNodes.length) return;
  featW = Wp;
  var k = 1600 / Wp, W = 1600, H = Math.round(Hp * k), sr = sec.getBoundingClientRect(), r = rng(410);
  featSvg.textContent = ''; featSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  var M = layers(featSvg, SUM), sd = 420, i;
  meadow(M, W, H);
  for (i = 0; i < Math.ceil(H / 380); i++){
    var y = 120 + i * 380 + r() * 120, x = (i % 2 ? 1300 : 300) + (r() - .5) * 300;
    fields(M, x, y, 3 + Math.floor(r() * 2), 2, 120 + r() * 40, 80, (r() - .5) * 16, sd++);
    fields(M, 1600 - x + (r() - .5) * 200, y + 190, 3, 2, 110, 70, (r() - .5) * 16, sd++);
    trees(M, (i % 2 ? 260 : 1340) + (r() - .5) * 200, y + 200, 90, 50, 8, sd++, 1.5);
    if (i % 3 === 1) hill(M, x < 800 ? 1450 : 150, y + 60, 160, 90, 5, sd++);
  }
  wash(M.base, R(-40, H * .72, W + 80, H * .3), C.coral, .16, 'wash', 0); /* towards golden hour */
  graticule(M.ink, W, H, 200);
  var pts = [[800, -30]];
  document.querySelectorAll('#features .scene').forEach(function(sc){
    var b = sc.getBoundingClientRect();
    pts.push([(b.left + b.width / 2 - sr.left) * k, (b.top + b.height / 2 - sr.top) * k]);
  });
  pts.push([800, H + 30]);
  var way = [pts[0]];
  for (i = 1; i < pts.length; i++){ var a = pts[i - 1], b2 = pts[i]; way.push([(a[0] + b2[0]) / 2 + (i % 2 ? -1 : 1) * 160 * (Wp > 760 ? 1 : .3), (a[1] + b2[1]) / 2]); way.push(b2); }
  road(M.ink, way, 14);
}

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
function signpost(g, x, y, s, text){
  var post = R(x - 3 * s, y - 90 * s, 6 * s, 90 * s), arm = pth(['M', x - 52 * s, y - 80 * s, 'l', -10 * s, 8 * s, 'l', 10 * s, 8 * s, 'h', 58 * s, 'v', -16 * s, 'Z']);
  body(g, post + arm, C.cream, 1); glaze(g, [[post, C.ochre, .8], [arm, C.cream, .3]]);
  line(inkGroup(g), post + arm, 1.3, .9);
  var t = el('text', {x:fx(x - 30 * s), y:fx(y - 68.5 * s), 'text-anchor':'middle', fill:C.ink, style:'font:500 ' + fx(9.5 * s) + 'px "IBM Plex Mono", monospace;letter-spacing:.1em'}, g);
  t.textContent = text;
}
function vignette(id, pal, draw){ var s = document.getElementById(id), M = layers(s, pal); draw(M, s); }
vignette('sc1', SUM, function(M){ /* noon in the House town */
  meadow(M, 800, 600);
  fields(M, 560, 470, 4, 2, 110, 70, -6, 501); fields(M, 120, 140, 3, 2, 100, 60, 8, 502);
  hill(M, 470, 80, 170, 70, 4, 503);
  trees(M, 90, 520, 70, 40, 7, 504, 1.6); trees(M, 420, 230, 70, 30, 6, 505, 1.5);
  road(M.ink, [[-30, 560], [140, 480], [250, 420], [420, 380], [830, 330]], 12);
  town(M.ink, 240, 400, 2.3, 'house', 506, {name:'House', size:20});
});
vignette('sc2', AUT, function(M){ /* three weeks on: the road home, in early autumn */
  meadow(M, 800, 600);
  fields(M, 330, 160, 4, 2, 110, 70, 6, 511); fields(M, 620, 500, 3, 2, 110, 70, -8, 512);
  trees(M, 500, 420, 60, 40, 7, 513, 1.6); trees(M, 760, 140, 50, 50, 6, 514, 1.5);
  road(M.ink, [[860, 620], [700, 520], [640, 400], [640, 300]], 12);
  town(M.ink, 640, 290, 1.5, 'house', 515, {name:'House', size:17});
  signpost(M.ink, 720, 470, 1.3, 'HOUSE');
});
vignette('sc3', SUM, function(M){ /* afternoon: the theodolite on the hill, Steward's lines still in pencil */
  meadow(M, 800, 600);
  fields(M, 300, 480, 5, 2, 110, 70, -4, 521);
  hill(M, 630, 470, 260, 150, 6, 522);
  trees(M, 250, 170, 90, 40, 8, 523, 1.4);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, M.ink);
  el('path', {d:'M 640 300 C 520 260 380 250 250 280 M 640 300 C 520 330 400 380 300 430 M 640 300 L 120 190', 'stroke-width':1.5, 'stroke-dasharray':'10 7', opacity:.8}, g);
  pole(M.ink, 250, 290, 80, 1); pole(M.ink, 120, 196, 56, .8);
  theodolite(M.ink, 640, 470, 1.15);
});
vignette('sc4', GOLD, function(M, s){ /* golden hour at the benchmark stone */
  meadow(M, 800, 600, .3);
  fields(M, 160, 160, 3, 2, 100, 64, 6, 531); fields(M, 400, 540, 4, 2, 110, 70, -6, 532);
  trees(M, 60, 330, 50, 40, 5, 533, 1.5);
  glow(M.one, 800, 600, [[null, 'sun', .28], [R(-40, -40, 880, 300), 'coral', .18]]);
  road(M.ink, [[-30, 470], [120, 430], [260, 400], [830, 360]], 12);
  stone(M.ink, 150, 380, 1.3);
});

/* ---------- 4. the delight: one road still in pencil; ink it and it stays ---------- */
var penWay = [[300, 316], [470, 360], [640, 318], [800, 262], [960, 238], [1010, 236]];
(function(){
  var s = document.getElementById('penArt'), M = layers(s, SUM);
  meadow(M, 1600, 560, .26);
  fields(M, 640, 460, 6, 2, 120, 70, -3, 601); fields(M, 1360, 150, 4, 2, 110, 64, 6, 602); fields(M, 120, 120, 3, 2, 100, 60, -6, 603);
  hill(M, 1010, 250, 220, 120, 6, 604);
  trees(M, 620, 170, 90, 40, 8, 605, 1.4); trees(M, 1400, 420, 80, 50, 7, 606, 1.4);
  glow(M.one, 1600, 560, [[null, 'sun', .16], [R(-40, -40, 1680, 200), 'coral', .12]]);
  graticule(M.ink, 1600, 560, 200);
  road(M.ink, [[-30, 470], [120, 400], [300, 316]], 10);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, M.ink), r = rng(607);
  for (var i = 0; i < 3; i++) el('path', {d:curve(penWay.map(function(p){ return [p[0] + (r() - .5) * 6, p[1] + (r() - .5) * 6 + (i - 1) * 4]; })), 'stroke-width':1.7, opacity:.92}, g);
  /* the ink version waits under a dash, drawn along the route when you ask */
  var d = curve(penWay), inkG = el('g', {filter:'url(#nib)', fill:'none', 'stroke-linecap':'round'}, M.ink);
  el('path', {d:d, class:'penInk', stroke:C.ink, 'stroke-width':13.2}, inkG);
  el('path', {d:d, class:'penInk', stroke:C.sun, 'stroke-width':10}, inkG);
  var len = Math.ceil(inkG.firstChild.getTotalLength ? inkG.firstChild.getTotalLength() : 900) + 20;
  s.style.setProperty('--len', len);
  town(M.ink, 300, 316, 1.3, 'house', 608, {name:'House', size:17});
  var hutInk = [];
  house(M.ink, hutInk, 990, 222, 26, 16, 12, C.coral, C.viridian, {});
  line(inkGroup(M.ink), hutInk.join(' '), 1.2, .9);
})();

/* ---------- 5. the bay at 19:20, behind the questions ---------- */
function lighthouse(g, x, y, s, lit){
  var tower = pth(['M', x - 13 * s, y, 'L', x - 8 * s, y - 80 * s, 'H', x + 8 * s, 'L', x + 13 * s, y, 'Z']), lamp = R(x - 9 * s, y - 94 * s, 18 * s, 14 * s), cap = pth(['M', x - 11 * s, y - 94 * s, 'L', x, y - 106 * s, 'L', x + 11 * s, y - 94 * s, 'Z']), bands = [];
  for (var i = 0; i < 4; i++) bands.push([pth(['M', x - 13 * s + i * 1.25 * s, y - i * 20 * s, 'L', x - 12 * s + i * 1.25 * s, y - i * 20 * s - 10 * s, 'H', x + 12 * s - i * 1.25 * s, 'L', x + 13 * s - i * 1.25 * s, y - i * 20 * s, 'Z']), C.coral, .95]);
  body(g, tower + lamp + cap, C.cream, 1);
  glaze(g, bands.concat([[cap, C.brick, .95], [pth(['M', x + 2 * s, y, 'L', x + 2 * s, y - 80 * s, 'H', x + 8 * s, 'L', x + 13 * s, y, 'Z']), C.violet, .3]]));
  if (lit) el('path', {d:lamp, fill:C.sun}, g);
  line(inkGroup(g), tower + lamp + cap, 1.3, .9);
}
(function(){
  var s = document.getElementById('faqArt'), M = layers(s, SUM);
  paperRect(M.base, 1600, 1400);
  wash(M.base, R(-60, -60, 1720, 1520), C.aegean, .66, 'wash', 0);
  wash(M.base, 'M -60 -60 L 700 -60 C 600 500 500 900 300 1460 L -60 1460 Z', C.blue, .36, 'wash', 0);
  var L = {W:1600, H:1400, wx:1, wy:0, coast:[[1420, -40], [1450, 200], [1400, 420], [1460, 700], [1430, 980], [1480, 1440]], close:[[1700, 1440], [1700, -40]]};
  L.poly = L.coast.concat(L.close);
  var coastD = curve(L.coast), landC = coastD + ' L1700 1440 L1700 -40 Z';
  body(M.base, landC, C.cream, 1); wash(M.base, landC, C.sun, .2, 'wash', 0); wash(M.one, landC, SUM.meadow, .6, 'wash', 0);
  trees(M, 1540, 560, 50, 120, 9, 701, 1.4); trees(M, 1530, 1150, 50, 90, 7, 702, 1.4);
  var k = inkGroup(M.ink);
  line(k, coastD, 2, .9);
  [[7, .42], [15, .3], [25, .2], [38, .12]].forEach(function(o){ el('path', {d:coastD, transform:'translate(' + -o[0] + ' 0)', 'stroke-width':1.1, opacity:o[1]}, k); });
  waves(M.ink, L, 703, 90);
  graticule(M.ink, 1600, 1400, 200);
  glow(M.one, 1600, 1400, [[null, 'violet', .2], [R(-40, 900, 1680, 560), 'coral', .12]]);
  lighthouse(M.ink, 1450, 250, 1.6, true);
  compass(M.ink, 180, 1220, 84);
})();
vignette('vignArt', SUM, function(M){ /* 19:20: the lamps go on in the House */
  meadow(M, 400, 500);
  fields(M, 200, 430, 3, 2, 100, 50, -4, 711); trees(M, 330, 140, 50, 30, 5, 712, 1.3); trees(M, 60, 200, 40, 30, 4, 713, 1.3);
  glow(M.one, 400, 500, [[null, 'violet', .34], [null, 'blue', .14]]);
  road(M.ink, [[-30, 360], [120, 330], [200, 300], [430, 250]], 9);
  town(M.ink, 190, 300, 1.9, 'house', 714, {lit:true});
});

/* ---------- 6. home on the map at dusk ---------- */
(function(){
  var s = document.getElementById('closeArt'), M = layers(s, DUSK), sd = 800;
  meadow(M, 1600, 900);
  [[300, 300, 4, 3, 120, 80, -6], [1300, 280, 4, 3, 120, 80, 6], [380, 760, 4, 2, 120, 70, 4], [1240, 780, 4, 2, 120, 70, -4]].forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], sd++); });
  hill(M, 160, 560, 160, 90, 5, sd++); hill(M, 1460, 560, 170, 90, 5, sd++);
  [[620, 520, 90, 40, 8], [1030, 520, 80, 40, 8], [120, 860, 90, 40, 7], [1500, 860, 90, 40, 7]].forEach(function(t){ trees(M, t[0], t[1], t[2], t[3], t[4], sd++, 1.5); });
  glow(M.one, 1600, 900, [[null, 'viridian', .3], [R(-40, -40, 1680, 560), 'blue', .34], [null, 'violet', .16], [R(-40, 620, 1680, 320), 'coral', .12]]);
  graticule(M.ink, 1600, 900, 200);
  river(M.ink, [[1700, 640], [1400, 690], [1100, 820], [900, 940]], 12);
  var lamps = [];
  [[[-30, 520], [300, 600], [600, 690], [800, 720]], [[1630, 470], [1300, 560], [1000, 680], [800, 720]], [[560, 940], [700, 820], [800, 720]], [[800, -30], [760, 300], [820, 600], [800, 720]]].forEach(function(p){ lamps.push(road(M.ink, p, 10)); });
  bridge(M.ink, 1088, 826, 64, 1.3);
  /* lamps along every road home, opaque paint over the dusk glaze */
  var lg = el('g', {}, M.ink);
  lamps.forEach(function(d){
    var p = el('path', {d:d}, lg), L = p.getTotalLength(); lg.removeChild(p);
    for (var t = 70; t < L - 150; t += 120){ var q = p.getPointAtLength(t); el('circle', {cx:fx(q.x + 14), cy:fx(q.y - 10), r:5, fill:C.sun, stroke:C.ink, 'stroke-width':1.3}, lg); el('path', {d:pth(['M', q.x + 14, q.y - 5, 'v', 12]), stroke:C.ink, 'stroke-width':1.3}, lg); }
  });
  town(M.ink, 800, 720, 2.5, 'house', sd++, {lit:true});
})();
