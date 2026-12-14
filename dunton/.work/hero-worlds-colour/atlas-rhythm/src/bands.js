/* ================= round 4: the two art bands. One full-bleed picture each, the title on open sea. =================
   Delight (#pencil): midsummer coast, the title on the teal sea, the pencilled road runs from the House to the far hill.
   Closing (#add): the end state, dusk, the sea gone dark blue, the lamps lit on every road home. */
var DUSKPAL = {field:SPOT.field, tree:SUM.tree, hill:SPOT.hill, meadow:'#A9CF86'};
function bandMode(sec){ return sec.clientWidth / sec.clientHeight < 1 ? 'tall' : 'wide'; }
function lighthouse(g, x, y, s, lit){
  var tower = pth(['M', x - 13 * s, y, 'L', x - 8 * s, y - 80 * s, 'H', x + 8 * s, 'L', x + 13 * s, y, 'Z']), lamp = R(x - 9 * s, y - 94 * s, 18 * s, 14 * s), cap = pth(['M', x - 11 * s, y - 94 * s, 'L', x, y - 106 * s, 'L', x + 11 * s, y - 94 * s, 'Z']), bands = [];
  for (var i = 0; i < 4; i++) bands.push([pth(['M', x - 13 * s + i * 1.25 * s, y - i * 20 * s, 'L', x - 12 * s + i * 1.25 * s, y - i * 20 * s - 10 * s, 'H', x + 12 * s - i * 1.25 * s, 'L', x + 13 * s - i * 1.25 * s, y - i * 20 * s, 'Z']), C.coral, .95]);
  body(g, tower + lamp + cap, C.cream, 1);
  glaze(g, bands.concat([[cap, C.brick, .95], [pth(['M', x + 2 * s, y, 'L', x + 2 * s, y - 80 * s, 'H', x + 8 * s, 'L', x + 13 * s, y, 'Z']), C.violet, .3]]));
  if (lit) el('path', {d:lamp, fill:C.sun}, g);
  line(inkGroup(g), tower + lamp + cap, 1.3, .9);
}

/* ---------- the delight band ---------- */
var PENLAY = {
  wide:{W:1600, H:800, wx:0, wy:1, grat:200,
    coast:[[-40, 540], [220, 520], [460, 552], [700, 500], [900, 420], [1100, 330], [1300, 250], [1500, 200], [1700, 170]], close:[[1700, 860], [-40, 860]],
    deep:'M 1000 -60 L 1700 -60 L 1700 300 C 1500 200 1250 130 1000 -60 Z',
    town:[330, 690, 1.6], inRoad:[[-30, 745], [140, 728], [310, 700]],
    way:[[420, 690], [580, 705], [730, 650], [880, 575], [1030, 500], [1180, 440], [1290, 412]], hut:[1290, 410, 44, 26, 20],
    hill:[1300, 480, 240, 120, 5], fields:[920, 722, 3, 2, 104, 58, -3], trees:[[590, 610, 90, 34, 8], [1440, 650, 80, 56, 7]],
    compass:[1120, 140, 60], waves:46, skip:function(x, y){ return x < 780 && y < 470; }},
  tall:{W:700, H:1170, wx:0, wy:1, grat:160,
    coast:[[-40, 700], [140, 670], [300, 710], [460, 690], [600, 650], [740, 620]], close:[[740, 1300], [-40, 1300]],
    deep:'M 360 -60 L 760 -60 L 760 350 C 650 230 480 140 360 -60 Z',
    town:[190, 950, 1.3], inRoad:[[-30, 1035], [100, 1000], [230, 970]],
    way:[[280, 970], [350, 1030], [440, 960], [500, 870], [535, 800], [545, 775]], hut:[545, 772, 36, 22, 17],
    hill:[540, 830, 170, 100, 5], fields:[400, 1100, 3, 2, 82, 48, -3], trees:[[110, 1110, 70, 30, 6], [590, 1050, 50, 40, 5]],
    compass:null, waves:30, skip:function(x, y){ return y < 600; }}
};
var penSec = document.getElementById('pencil'), penSvg = document.getElementById('penArt'), penMode = null;
function buildDelight(m){
  penMode = m;
  var L = PENLAY[m], sd = 600;
  L.poly = L.coast.concat(L.close);
  penSvg.textContent = '';
  penSvg.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
  var M = layers(penSvg, SPOT);
  L.deepC = 'blue'; L.deepO = .3;
  ground(M, L, 31, ['teal', .86]);
  graticule(M.ink, L.W, L.H, L.grat);
  hill(M, L.hill[0], L.hill[1], L.hill[2], L.hill[3], L.hill[4], sd++);
  fields(M, L.fields[0], L.fields[1], L.fields[2], L.fields[3], L.fields[4], L.fields[5], L.fields[6], sd++);
  L.trees.forEach(function(t){ trees(M, t[0], t[1], t[2], t[3], t[4], sd++, 1.5); });
  if (L.compass) compass(M.ink, L.compass[0], L.compass[1], L.compass[2]);
  /* ambient loop (the only one): the wave marks drift */
  waves(el('g', {'class':'band-waves'}, M.ink), L, 41, L.waves);
  road(M.ink, L.inRoad, 10);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, M.ink), r = rng(607);
  for (var i = 0; i < 3; i++) el('path', {d:curve(L.way.map(function(p){ return [p[0] + (r() - .5) * 6, p[1] + (r() - .5) * 6 + (i - 1) * 4]; })), 'stroke-width':1.8, opacity:.92}, g);
  /* the ink version waits under a dash, drawn along the route when you ask */
  var d = curve(L.way), inkG = el('g', {filter:'url(#nib)', fill:'none', 'stroke-linecap':'round'}, M.ink);
  el('path', {d:d, 'class':'penInk', stroke:C.ink, 'stroke-width':13.2}, inkG);
  el('path', {d:d, 'class':'penInk', stroke:C.sun, 'stroke-width':10}, inkG);
  penSvg.style.setProperty('--len', Math.ceil(inkG.firstChild.getTotalLength()) + 20);
  town(M.ink, L.town[0], L.town[1], L.town[2], 'house', sd++, {name:'House', size:17});
  var hutInk = [];
  house(M.ink, hutInk, L.hut[0] - L.hut[2] / 2, L.hut[1], L.hut[2], L.hut[3], L.hut[4], C.coral, C.viridian, {});
  line(inkGroup(M.ink), hutInk.join(' '), 1.3, .9);
}

/* ---------- the closing band: dusk, the lamps are on ---------- */
var CLOSELAY = {
  wide:{W:1600, H:800, wx:0, wy:1, grat:200,
    coast:[[-40, 480], [260, 455], [520, 490], [800, 462], [1080, 495], [1340, 450], [1700, 470]], close:[[1700, 860], [-40, 860]],
    deep:'M -60 -60 L 1700 -60 L 1700 380 C 1300 350 900 390 -60 350 Z',
    house:[800, 650, 2.4], lighthouse:[1400, 520, 1.6],
    roads:[[[-30, 600], [300, 640], [600, 668], [800, 650]], [[1630, 590], [1300, 640], [1000, 672], [800, 650]], [[640, 860], [730, 770], [800, 650]]],
    fields:[[330, 600, 3, 2, 100, 58, -5], [1290, 700, 3, 2, 100, 58, 5]], trees:[[560, 560, 80, 30, 7], [1050, 720, 80, 36, 7]], hill:null,
    waves:34, skip:function(x, y){ return x > 300 && x < 1300 && y < 440; }},
  tall:{W:700, H:1330, wx:0, wy:1, grat:160,
    coast:[[-40, 720], [180, 700], [360, 740], [540, 710], [740, 690]], close:[[740, 1400], [-40, 1400]],
    deep:'M -60 -60 L 760 -60 L 760 600 C 520 570 260 620 -60 580 Z',
    house:[350, 1000, 2.0], lighthouse:[600, 800, 1.3],
    roads:[[[-30, 900], [150, 950], [300, 1000], [350, 1020]], [[740, 880], [600, 940], [450, 1000], [350, 1020]], [[200, 1400], [300, 1220], [350, 1020]]],
    fields:[[110, 1090, 2, 2, 70, 40, -5], [600, 1105, 2, 2, 64, 40, 5]], trees:[[520, 950, 60, 28, 6], [150, 950, 50, 26, 5]], hill:null,
    waves:22, skip:function(x, y){ return y < 660; }}
};
var closeSec = document.getElementById('add'), closeSvg = document.getElementById('closeArt'), closeMode = null;
function buildClose(m){
  closeMode = m;
  var L = CLOSELAY[m], sd = 800;
  L.poly = L.coast.concat(L.close);
  L.waveColor = C.cream;
  closeSvg.textContent = '';
  closeSvg.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
  var M = layers(closeSvg, DUSKPAL);
  L.deepC = 'violet'; L.deepO = .4;
  ground(M, L, 51, ['blue', .8]);
  /* the night sea: one even indigo glaze over the water only (no bloom holes), so the cream headline always has a dark ground */
  el('path', {d:curve(L.coast) + ' L' + (L.W + 60) + ' -60 L-60 -60 Z', fill:'#2B3A9A', opacity:.6, style:'mix-blend-mode:multiply', filter:'url(#bodyF)'}, M.one);
  L.fields.forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], sd++); });
  if (L.hill) hill(M, L.hill[0], L.hill[1], L.hill[2], L.hill[3], L.hill[4], sd++);
  L.trees.forEach(function(t){ trees(M, t[0], t[1], t[2], t[3], t[4], sd++, 1.5); });
  /* painted in daylight colours, then one even dusk glaze: the brights deepen, no paper mist shows through */
  el('rect', {x:-40, y:-40, width:L.W + 80, height:L.H + 80, fill:'#4F57C4', opacity:.3, style:'mix-blend-mode:multiply'}, M.one);
  graticule(M.ink, L.W, L.H, L.grat);
  /* ambient loop (the only one): the wave marks drift */
  waves(el('g', {'class':'band-waves'}, M.ink), L, 61, L.waves);
  lighthouse(M.ink, L.lighthouse[0], L.lighthouse[1], L.lighthouse[2], true);
  var lamps = L.roads.map(function(p){ return road(M.ink, p, 10); });
  /* lamps along every road home, opaque paint over the dusk glaze */
  var lg = el('g', {}, M.ink);
  lamps.forEach(function(d){
    var p = el('path', {d:d}, lg), len = p.getTotalLength(); lg.removeChild(p);
    for (var t = 70; t < len - 150; t += 130){ var q = p.getPointAtLength(t); el('circle', {cx:fx(q.x + 14), cy:fx(q.y - 10), r:5, fill:C.sun, stroke:C.ink, 'stroke-width':1.3}, lg); el('path', {d:pth(['M', q.x + 14, q.y - 5, 'v', 12]), stroke:C.ink, 'stroke-width':1.3}, lg); }
  });
  town(M.ink, L.house[0], L.house[1], L.house[2], 'house', sd++, {lit:true});
}

function bands(){
  var m = bandMode(penSec); if (m !== penMode) buildDelight(m);
  m = bandMode(closeSec); if (m !== closeMode) buildClose(m);
}
addEventListener('resize', bands);
bands();
/* the ambient loops rest while their band is off screen */
var bandWatch = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('paused', !e.isIntersecting); }); });
bandWatch.observe(penSec); bandWatch.observe(closeSec);
