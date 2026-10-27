
/* ================= 1. hero: one bounded map, framed by its own neatline, and the weeks away ================= */
/* Two compositions of the same map, both about 6:5: wide (desktop, more room) and small (phones: fewer, larger things). */
/* Poster pigments for the hero: sunflower and coral fields, a teal sea, so the brights carry the map, not the greens. */
var HSUM = {field:['#FFC945', '#FF6B4A', '#FFC945', '#E4599B', '#8DC26F', '#FF6B4A', '#3ECFB2'], tree:SUM.tree, hill:['#D3E7A0', '#B5D985', '#93C468', '#6FAE5C', '#4E9A56'], meadow:'#D9E8A0', mop:.5};
var HAUT = {field:AUT.field, tree:AUT.tree, hill:AUT.hill, meadow:'#EDC36E', mop:.58};
var LAY = {
  wide:{W:1000, H:834, wx:1, wy:0, k:.9,
    coast:[[330, -40], [352, 90], [318, 200], [300, 300], [326, 400], [360, 470], [332, 540], [286, 620], [250, 720], [230, 880]],
    close:[[1040, 880], [1040, -40]],
    deep:'M -60 -60 L 120 -60 C 100 300 70 600 30 900 L -60 900 Z',
    towns:[['house', 590, 500, 1.4, 'House'], ['interviews', 830, 220, 1.1, 'Interviews'], ['product', 865, 690, 1.12, 'Product work']],
    river:[[640, -30], [610, 70], [640, 160], [580, 260], [500, 340], [420, 400], [352, 446]],
    roads:[[[590, 500], [660, 420], [730, 330], [830, 220]], [[590, 500], [680, 580], [770, 640], [865, 690]],
      [[590, 500], [520, 450], [470, 370], [455, 260], [470, 150], [450, -30]], [[830, 220], [930, 180], [1040, 160]], [[865, 690], [930, 770], [990, 880]]],
    hills:[[500, 150, 105, 58, 4], [960, 470, 70, 52, 3]],
    forests:[[720, 390, 50, 30, 6], [470, 690, 58, 38, 6], [960, 80, 50, 40, 5]],
    fields:[[700, 600, 3, 2, 40, 28, -8], [680, 250, 2, 2, 36, 26, 10], [880, 430, 2, 2, 36, 24, 6], [640, 780, 3, 1, 42, 30, -4]],
    compass:[150, 650, 58], grat:125, per:4, waves:40, label:15, road:8},
  small:{W:700, H:584, wx:1, wy:0, k:.85,
    coast:[[230, -40], [248, 70], [220, 160], [206, 250], [232, 330], [214, 410], [184, 480], [160, 620]],
    close:[[740, 620], [740, -40]],
    deep:'M -60 -60 L 70 -60 C 60 200 40 400 20 640 L -60 640 Z',
    towns:[['house', 400, 330, 1.45, 'House'], ['interviews', 590, 140, 1.05, 'Interviews'], ['product', 600, 465, 1.05, 'Product work']],
    river:[[470, -30], [450, 60], [400, 130], [330, 190], [215, 246]],
    roads:[[[400, 330], [470, 260], [530, 200], [590, 140]], [[400, 330], [480, 390], [540, 430], [600, 465]],
      [[400, 330], [330, 280], [300, 180], [310, 60], [300, -30]], [[590, 140], [740, 110]], [[600, 465], [650, 540], [680, 620]]],
    hills:[[330, 90, 70, 40, 3]],
    forests:[[660, 300, 30, 24, 4], [300, 480, 40, 28, 5]],
    fields:[[490, 525, 2, 1, 40, 28, -6], [520, 290, 2, 1, 36, 24, 8], [340, 425, 2, 1, 36, 24, 4]],
    compass:[95, 470, 44], grat:120, per:3, waves:22, label:19, road:9}
};
var heroEl = document.getElementById('hero'), mapEl = document.getElementById('heroMap');
var HS = {base:'mBase', sum:'mSummer', aut:'mAutumn', wav:'mWaves', pen:'mPencil', ink:'mInk'};
Object.keys(HS).forEach(function(k){ HS[k] = document.getElementById(HS[k]); });
var heroMode = null;
/* where an inked road crosses the river: the nearest pair of points on the two paths */
function crossing(g, dRoad, dRiver){
  var a = el('path', {d:dRoad}, g), b = el('path', {d:dRiver}, g), La = a.getTotalLength(), Lb = b.getTotalLength(), pb = [], best = [1e9, null, 0], i, j;
  for (j = 0; j <= Lb; j += 4) pb.push(b.getPointAtLength(j));
  for (i = 0; i <= La; i += 4){ var p = a.getPointAtLength(i); for (j = 0; j < pb.length; j++){ var dd = (p.x - pb[j].x) * (p.x - pb[j].x) + (p.y - pb[j].y) * (p.y - pb[j].y); if (dd < best[0]) best = [dd, p, i]; } }
  var p0 = a.getPointAtLength(Math.max(0, best[2] - 4)), p1 = a.getPointAtLength(Math.min(La, best[2] + 4));
  g.removeChild(a); g.removeChild(b);
  return best[0] < 30 ? [best[1].x, best[1].y, Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI] : null;
}
function buildHero(m){
  heroMode = m;
  var L = LAY[m], seed = 20;
  L.poly = L.coast.concat(L.close);
  Object.keys(HS).forEach(function(k){ HS[k].textContent = ''; HS[k].setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H); });
  var M = {base:HS.base, sum:HS.sum, aut:HS.aut, ink:HS.ink, S:HSUM, A:HAUT};
  L.deepC = 'aegean'; L.deepO = .5;
  ground(M, L, 11, ['teal', .86]);
  graticule(HS.ink, L.W, L.H, L.grat);
  L.hills.forEach(function(h){ hill(M, h[0], h[1], h[2], h[3], h[4], seed++); });
  L.fields.forEach(function(f){ fields(M, f[0], f[1], f[2], f[3], f[4], f[5], f[6], seed++); });
  L.forests.forEach(function(f){ trees(M, f[0], f[1], f[2], f[3], f[4], seed++, L.k); });
  var rv = river(HS.ink, L.river, 9 * L.k);
  L.roads.forEach(function(p){ var d = road(HS.ink, p, L.road), x = crossing(HS.ink, d, rv); if (x) bridge(HS.ink, x[0], x[1], x[2], L.k); });
  L.towns.forEach(function(t){ town(HS.ink, t[1], t[2], t[3], t[0], seed++, {name:t[4], size:L.label}); });
  compass(HS.ink, L.compass[0], L.compass[1], L.compass[2]);
  waves(HS.wav, L, 5, L.waves);
  pencil(HS.pen, L.towns.map(function(t){ return [t[1], t[2], t[3]]; }), 7, L.per, L.k);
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
  HS.pen.style.opacity = (1 - smooth(0, .8, t)).toFixed(3);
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
  var m = mapEl.clientWidth < 560 ? 'small' : 'wide';
  if (m !== heroMode) buildHero(m);
  apply();
}
