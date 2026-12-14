
/* ================= 1. hero: the map, and the weeks away ================= */
/* Two compositions of the same map: wide (the sea on the left, under the cartouche) and tall (the sea on top). */
/* Poster pigments for the hero (from round 2): sunflower and coral fields, a teal sea, so the brights carry the map, not the greens. */
var HSUM = {field:['#FFC945', '#FF6B4A', '#FFC945', '#E4599B', '#8DC26F', '#FF6B4A', '#3ECFB2'], tree:SUM.tree, hill:['#D3E7A0', '#B5D985', '#93C468', '#6FAE5C', '#4E9A56'], meadow:'#D9E8A0', mop:.5};
var HAUT = {field:AUT.field, tree:AUT.tree, hill:AUT.hill, meadow:'#EDC36E', mop:.58};
var LAY = {
  wide:{W:1600, H:1000, wx:1, wy:0, k:1,
    coast:[[800, -40], [822, 100], [782, 220], [762, 330], [792, 430], [832, 500], [802, 570], [742, 650], [692, 750], [662, 870], [632, 1040]],
    close:[[1640, 1040], [1640, -40]],
    deep:'M -60 -60 L 430 -60 C 390 300 300 700 210 1060 L -60 1060 Z',
    towns:[['house', 1030, 600, 1.55, 'House'], ['interviews', 1335, 300, 1.25, 'Interviews'], ['product', 1395, 800, 1.3, 'Product work']],
    river:[[1080, -30], [1040, 90], [1080, 200], [1010, 320], [940, 420], [880, 480], [826, 504]],
    roads:[[[1030, 600], [1110, 540], [1180, 450], [1260, 380], [1335, 300]], [[1030, 600], [1130, 660], [1250, 720], [1395, 800]],
      [[1030, 600], [960, 560], [905, 470], [880, 360], [900, 240], [870, 120], [880, -30]], [[1335, 300], [1450, 250], [1650, 230]], [[1395, 800], [1480, 880], [1560, 1040]]],
    bridges:[[902, 458, -62, 1]],
    hills:[[1250, 120, 150, 80, 5], [1505, 150, 130, 95, 5], [1530, 500, 90, 66, 4], [1130, 250, 70, 46, 3]],
    forests:[[1470, 650, 70, 46, 9], [1180, 890, 90, 56, 11], [990, 810, 60, 40, 6], [1565, 340, 46, 56, 6], [880, 730, 50, 40, 5], [985, 262, 36, 50, 6], [1290, 525, 50, 30, 6], [1110, 365, 40, 28, 5], [1600, 770, 40, 80, 7]],
    fields:[[1090, 725, 3, 2, 60, 39, -8], [1245, 585, 2, 2, 52, 36, 10], [1230, 935, 3, 2, 57, 36, -4], [1420, 410, 2, 2, 52, 34, 6], [1550, 945, 3, 2, 52, 34, -6], [900, 930, 3, 2, 57, 36, 6]],
    compass:[520, 740, 76], grat:160, per:5, waves:60, label:15, road:8},
  tall:{W:700, H:1400, wx:0, wy:1, k:.8,
    coast:[[-40, 700], [80, 672], [190, 700], [290, 660], [360, 600], [450, 615], [540, 575], [620, 520], [740, 470]],
    close:[[740, 1440], [-40, 1440]],
    deep:'M -60 -60 L 760 -60 L 760 240 C 500 290 200 330 -60 400 Z',
    towns:[['house', 300, 860, 1.15, 'House'], ['interviews', 585, 712, .82, 'Interviews'], ['product', 175, 1050, .95, 'Product work']],
    river:[[740, 880], [640, 860], [560, 900], [470, 860], [420, 780], [380, 700], [362, 626]],
    roads:[[[300, 860], [380, 820], [470, 760], [585, 712]], [[300, 860], [260, 940], [200, 1010], [175, 1050]], [[175, 1050], [120, 1200], [60, 1440]],
      [[300, 860], [380, 960], [470, 1100], [560, 1440]], [[585, 712], [660, 670], [760, 650]]],
    bridges:[[432, 790, 30, .8]],
    hills:[[565, 1090, 110, 60, 4], [110, 800, 70, 45, 3]],
    forests:[[440, 1000, 50, 34, 6], [80, 960, 50, 40, 5], [655, 795, 36, 28, 4], [300, 1230, 80, 50, 8]],
    fields:[[215, 775, 3, 2, 44, 29, -6], [400, 1185, 2, 2, 49, 31, 8], [110, 1150, 3, 2, 42, 26, -4]],
    compass:[606, 945, 34], grat:140, per:4, waves:34, label:13, road:6.5}
};
/* phones: the sea is 160 units deeper, so the headline, the button and the waitlist link all sit on open sea */
(function(){
  var T = LAY.tall, dy = 160;
  function dn(pts, i){ return pts.map(function(p){ var q = p.slice(); q[i] += dy; return q; }); }
  T.H += dy;
  T.coast = dn(T.coast, 1); T.close = dn(T.close, 1); T.river = dn(T.river, 1);
  T.roads = T.roads.map(function(r){ return dn(r, 1); });
  T.towns = dn(T.towns, 2); T.bridges = dn(T.bridges, 1); T.hills = dn(T.hills, 1); T.forests = dn(T.forests, 1); T.fields = dn(T.fields, 1);
  T.compass = [T.compass[0], T.compass[1] + dy, T.compass[2]];
  T.deep = 'M -60 -60 L 760 -60 L 760 ' + (240 + dy) + ' C 500 ' + (290 + dy) + ' 200 ' + (330 + dy) + ' -60 ' + (400 + dy) + ' Z';
})();
var heroEl = document.getElementById('hero');
var HS = {base:'mBase', sum:'mSummer', aut:'mAutumn', wav:'mWaves', pen:'mPencil', trc:'mTrace', ink:'mInk'};
Object.keys(HS).forEach(function(k){ HS[k] = document.getElementById(HS[k]); });
var heroMode = null;
/* ambient 2: the compass needle, a coral and cream needle on the rose that swings and settles (CSS rotates it about its pivot) */
function needle(g, x, y, r){
  var n = el('g', {'class':'needle', style:'transform-origin:' + fx(x) + 'px ' + fx(y) + 'px'}, g), w = r * .075;
  el('path', {d:'M' + fx(x) + ' ' + fx(y - r * 1.04) + ' L' + fx(x - w) + ' ' + fx(y) + ' L' + fx(x + w) + ' ' + fx(y) + ' Z', fill:C.coral, stroke:C.ink, 'stroke-width':1.1, 'stroke-linejoin':'round'}, n);
  el('path', {d:'M' + fx(x) + ' ' + fx(y + r * .74) + ' L' + fx(x - w) + ' ' + fx(y) + ' L' + fx(x + w) + ' ' + fx(y) + ' Z', fill:C.cream, stroke:C.ink, 'stroke-width':1.1, 'stroke-linejoin':'round'}, n);
  el('circle', {cx:fx(x), cy:fx(y), r:fx(r * .06), fill:C.cream, stroke:C.ink, 'stroke-width':1.1}, n);
}
/* ambient 3: a pencil line that wanders from Interviews to the House (looping once there) and on to Product work. It is drawn, rests, fades. */
function traceRoute(towns, k){
  var a = towns[1], b = towns[0], c = towns[2], pts = [], i, u;
  function lerp(p, q, t){ return [p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]; }
  var N = 70, bx = b[1], by = b[2] - 38 * k;
  for (i = 0; i <= N; i++){
    u = i / N;
    var seg = u < .5 ? lerp(a, b, u * 2) : lerp(b, c, (u - .5) * 2), dx = c[1] - a[1], dy = c[2] - a[2], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    var wob = Math.sin(u * 19) * 7 * k + Math.sin(u * 7 + 1) * 15 * k;
    pts.push([seg[0] + nx * wob, seg[1] + ny * wob]);
  }
  var loop = [], R2 = 26 * k;
  for (i = 0; i <= 18; i++){ var ang = -1.2 + i / 18 * 5.0; loop.push([bx + Math.cos(ang) * R2 * (1 + i / 40), by + 38 * k + Math.sin(ang) * R2 * .8]); }
  var half = Math.floor(N / 2);
  return pts.slice(0, half).concat(loop, pts.slice(half));
}
function buildHero(m){
  heroMode = m;
  var L = LAY[m], seed = 20;
  L.poly = L.coast.concat(L.close);
  Object.keys(HS).forEach(function(k){ HS[k].textContent = ''; HS[k].setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H); });
  var M = {base:HS.base, sum:HS.sum, aut:HS.aut, ink:HS.ink, S:HSUM, A:HAUT};
  L.deepC = 'aegean'; L.deepO = .1;
  ground(M, L, 11, ['teal', .86]);
  graticule(HS.ink, L.W, L.H, L.grat);
  L.hills.forEach(function(h){ hill(M, h[0], h[1], h[2], h[3], h[4], seed++); });
  L.fields.forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], seed++); });
  L.forests.forEach(function(f){ trees(M, f[0], f[1], f[2], f[3], f[4], seed++, L.k); });
  river(HS.ink, L.river, 9 * L.k);
  L.roads.forEach(function(p){ road(HS.ink, p, L.road); });
  L.bridges.forEach(function(b){ bridge(HS.ink, b[0], b[1], b[2], b[3]); });
  L.towns.forEach(function(t){ town(HS.ink, t[1], t[2], t[3], t[0], seed++, {name:t[4], size:L.label}); });
  compass(HS.ink, L.compass[0], L.compass[1], L.compass[2]);
  needle(HS.ink, L.compass[0], L.compass[1], L.compass[2]);
  /* ambient 1: two sets of wave marks that drift against each other */
  waves(HS.wav, L, 5, Math.ceil(L.waves / 2));
  waves(HS.wav, L, 6, Math.floor(L.waves / 2));
  pencil(HS.pen, L.towns.map(function(t){ return [t[1], t[2], t[3]]; }), 7, L.per, L.k);
  var tg = el('g', {fill:'none', stroke:C.lead, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, HS.trc), td = curve(traceRoute(L.towns, L.k));
  el('path', {d:td, 'class':'trace', pathLength:1, 'stroke-width':2.8 * Math.max(1, L.k), opacity:.9}, tg);
  el('path', {d:td, 'class':'trace t2', pathLength:1, 'stroke-width':1, opacity:.55, transform:'translate(1.6 1.2)'}, tg);
}

/* ---------- the one number: weeks away. The season turns; the pencil fades; the ink stays. ---------- */
var dial = document.getElementById('dial'), dialOut = document.getElementById('dialOut'), dialCap = document.getElementById('dial-cap');
var target = 0, cur = 0, raf = 0, live = true;
function capFor(w){
  if (w === 0) return 'Fig. 1 — 07:30, week 0, midsummer. Three inked towns, and your pencilled wanderings all around them.';
  if (w <= 5) return 'Fig. 1 — Week ' + w + ' away. The pencil is fading. The roads and the towns are in ink.';
  if (w <= 14) return 'Fig. 1 — Week ' + w + '. Summer turns to ochre, and the pencil routes are almost gone.';
  return 'Fig. 1 — Week ' + w + ', autumn. The pencil is gone. The towns and the roads are right where you left them.';
}
function apply(){
  var t = cur / 21, au = smooth(.06, .95, t);
  HS.aut.style.opacity = au.toFixed(3);
  HS.sum.style.opacity = (1 - au * .92).toFixed(3);
  HS.pen.style.opacity = HS.trc.style.opacity = (1 - smooth(0, .8, t)).toFixed(3);
  var w = Math.round(target);
  dialOut.textContent = w + ' wk';
  dialCap.textContent = capFor(w);
  heroArt(au);
}
function tick(){
  raf = 0;
  cur += (target - cur) * .09;
  if (Math.abs(target - cur) < .02) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(21, Math.max(0, Math.round(+v)));
  if (instant || reduce || !live) { cur = target; apply(); return; }
  apply();
  if (!raf) raf = requestAnimationFrame(tick);
}
dial.addEventListener('input', function(){ setTarget(dial.value); });
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  heroEl.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }
}).observe(heroEl);
heroEl.addEventListener('animationend', function(e){ if (e.target.id === 'mPencil') heroEl.classList.remove('arrive'); });
function frame(){
  var m = heroEl.clientWidth / heroEl.clientHeight < .8 ? 'tall' : 'wide';
  if (m !== heroMode) buildHero(m);
  apply();
}
