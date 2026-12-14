/* ================= 4 and 6: the two full-bleed bands ================= */
function bandMode(sec){ return sec.clientWidth / sec.clientHeight < 1 ? 'tall' : 'wide'; }

/* ---------- 4. the delight: 17:50, a new sign over the corner shop, still in chalk; the title on the open sky ---------- */
var DAYSKY = '#DCE8DE';
var DLAY = {
  wide:{W:1600, H:820, gy:760, ky:806, wall:[-20, 820, 600], plate:[70, 650, 170, 46, 'HIGH STREET'],
    shop:{x:820, w:690, y0:318, fH:132, bed:690, gy:760, k:1.15, up:{top:70, wall:'#E9B95E', rows:1, cols:2, seed:4}},
    side:[1510, 1640, 40], hang:[1512, 1380, 150], ladder:[872, 760, 930, 352], kettle:[1012, 760]},
  tall:{W:800, H:1420, gy:1340, ky:1398, wall:null, plate:null,
    shop:{x:26, w:748, y0:842, fH:128, bed:1262, gy:1340, k:1.15},
    side:null, hang:null, ladder:[96, 1340, 150, 874], kettle:[236, 1340]}
};
var penSec = document.getElementById('chalk'), penSvg = document.getElementById('penArt'), penMode = null;
function ladder(S, g, x0, y0, x1, y1, k){
  var dx = 52 * k, n = 9, p = '';
  p += 'M' + fx(x0) + ' ' + fx(y0) + 'L' + fx(x1) + ' ' + fx(y1) + 'l' + fx(9 * k) + ' 0L' + fx(x0 + 9 * k) + ' ' + fx(y0) + 'Z';
  p += 'M' + fx(x0 + dx) + ' ' + fx(y0) + 'L' + fx(x1 + dx) + ' ' + fx(y1) + 'l' + fx(9 * k) + ' 0L' + fx(x0 + dx + 9 * k) + ' ' + fx(y0) + 'Z';
  for (var i = 1; i < n; i++){ var t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; p += R(x, y - 3 * k, dx + 9 * k, 6 * k); }
  fill(S, g, p, C.wood);
}
function kettle(S, g, x, base, k){
  fill(S, g, 'M' + fx(x) + ' ' + fx(base) + 'l' + fx(6 * k) + ' ' + fx(-52 * k) + 'h' + fx(48 * k) + 'l' + fx(6 * k) + ' ' + fx(52 * k) + 'Z', C.coral);
  fill(S, g, R(x + 4 * k, base - 56 * k, 52 * k, 8 * k), C.gold);
  fill(S, g, R(x + 10 * k, base - 40 * k, 40 * k, 14 * k), C.cream);
  fill(S, g, R(x + 30 * k, base - 120 * k, 5 * k, 72 * k), C.wood);
  fill(S, g, circ(x + 32.5 * k, base - 124 * k, 9 * k), C.shade);
}
function buildDelight(m){
  penMode = m;
  var L = DLAY[m], S = scene(penSvg, L.W, L.H), g = S.root, lights = el('g', {}, penSvg);
  flat(S.under, R(-60, -60, L.W + 120, L.H + 120), DAYSKY);
  if (L.wall){ fill(S, g, R(L.wall[0], L.wall[2], L.wall[1] - L.wall[0], L.gy - L.wall[2]), C.lime); fill(S, g, R(L.wall[0] - 6, L.wall[2] - 6, L.wall[1] - L.wall[0] + 12, 18), C.stone); }
  if (L.plate) enamel(S, g, L.plate[0], L.plate[1], L.plate[2], L.plate[3], L.plate[4], 1.1);
  if (L.side) fill(S, g, R(L.side[0], L.side[2], L.side[1] - L.side[0], L.gy - L.side[2]), C.lime);
  var o = {}, kk;
  for (kk in L.shop) o[kk] = L.shop[kk];
  o.name = 'QUOTES'; o.fas = C.green; o.pil = C.stone; o.awn = [C.magenta, C.cream]; o.awnD = 0; o.dcol = C.teal; o.num = '7'; o.door = 'r'; o.lamps = 2; o.items = 1; o.seed = 77; o.t0 = 99; o.chalk = true;
  shop(S, g, lights, o);
  pavement(S, g, L.W, L.gy, L.ky, L.H, 1.1);
  ladder(S, g, L.ladder[0], L.ladder[1], L.ladder[2], L.ladder[3], 1.1);
  kettle(S, g, L.kettle[0], L.kettle[1], 1.1);
  if (L.hang) hangSign(S, g, L.hang[0], L.hang[1], L.hang[2], 1.2);
  setState(S, {v:0, n:0, lit:0});
}

/* ---------- 6. closing: 23:00, the street at night. Windows bare, awnings in, every sign lit ---------- */
var NIGHTSKY = '#1A2147';
var CLAY = {
  wide:{W:1600, H:880, gy:800, ky:848,
    shops:[withShop(0, {x:14, w:436, y0:470, fH:90, bed:724, gy:800, up:{top:236, wall:'#C9897A', rows:1, cols:2, chim:[300], seed:3}}),
           withShop(1, {x:450, w:700, y0:470, fH:90, bed:724, gy:800, par:446}),
           withShop(2, {x:1150, w:470, y0:470, fH:90, bed:724, gy:800, up:{top:218, wall:C.brick, rows:1, cols:2, chim:[1460], seed:8}})],
    lamps:[[450, 392], [1150, 392]], moon:[1300, 104, 38]},
  tall:{W:800, H:1524, gy:1360, ky:1480,
    shops:[withShop(0, {x:24, w:380, y0:708, fH:112, bed:1234, gy:1360, par:680, k:1.12}),
           withShop(1, {x:404, w:380, y0:708, fH:112, bed:1234, gy:1360, par:680, k:1.12}),
           withShop(2, {x:784, w:380, y0:708, fH:112, bed:1234, gy:1360, par:680, k:1.12})],
    lamps:[[784, 650]], moon:[716, 628, 26]}
};
var closeSec = document.getElementById('add'), closeSvg = document.getElementById('closeArt'), closeMode = null;
function buildClose(m){
  closeMode = m;
  var L = CLAY[m], S = scene(closeSvg, L.W, L.H), g = S.root, lights = el('g', {style:'mix-blend-mode:screen'}, closeSvg);
  flat(S.under, R(-60, -60, L.W + 120, L.H + 120), NIGHTSKY);
  flat(S.under, circ(L.moon[0], L.moon[1], L.moon[2]), C.moon);
  L.shops.forEach(function(s){ var o = {}, kk; for (kk in s) o[kk] = s[kk]; o.awnD = 0; o.items = 0; o.lamps = 2; shop(S, g, lights, o); });
  pavement(S, g, L.W, L.gy, L.ky, L.H, 1);
  L.lamps.forEach(function(p){ streetLamp(S, g, lights, p[0], p[1], L.gy + 20, 1); });
  setState(S, {v:12, n:1, lit:1});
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
