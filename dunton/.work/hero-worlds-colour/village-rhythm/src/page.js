/* ================= the page ================= */
function $(id){ return document.getElementById(id); }
var EDGE = 56;
function clear(s){ while (s.firstChild) s.removeChild(s.firstChild); }

/* ---------- paper: a smooth laid printing paper, made once ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.06 .012' numOctaves='4' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='1.6' result='l'><feDistantLight azimuth='225' elevation='64'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.34' intercept='.68'/><feFuncG type='linear' slope='.34' intercept='.67'/><feFuncB type='linear' slope='.34' intercept='.65'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

/* Fit a picture to its box. R = [x, y, w, h] is the part of the drawing that must show; the box's extra width or
   height is added on the side ax / ay names (0 = right or below, 1 = left or above). Every layer shares the viewBox. */
function fitVB(box, R, ax, ay){
  var W = Math.max(1, box.clientWidth), H = Math.max(1, box.clientHeight), a = W / H, x = R[0], y = R[1], w = R[2], h = R[3];
  if (a > w / h){ var w2 = h * a; x -= (w2 - w) * ax; w = w2; } else { var h2 = w / a; y -= (h2 - h) * ay; h = h2; }
  var vb = [x, y, w, h].map(fx).join(' ');
  box.querySelectorAll('svg.layer').forEach(function(s){ s.setAttribute('viewBox', vb); });
  return [x, y, w, h];
}

/* ================= the layouts: one for wide screens (1600 x 1000), one re-composed for phones (800 x 1600) ================= */
var NAMES = {house:{name:'House', roof:C.coral, door:C.teal}, interviews:{name:'Interviews', roof:C.magenta, door:C.sun}, product:{name:'Product work', roof:C.teal, door:C.coral, board:C.cream}};
function cot(k, on, x, s, extra){ return Object.assign({on:on, x:x, s:s}, NAMES[k], extra || {}); }
var HERO = {
  wide:{x0:-320, x1:1920, seed:5,
    far:[[-320,612],[-60,606],[200,618],[460,606],[720,580],[960,532],[1180,486],[1400,468],[1620,482],[1920,500]],
    mid:[[-320,712],[0,700],[300,708],[560,690],[820,662],[1060,610],[1300,588],[1560,604],[1920,630]],
    near:[[-320,840],[0,820],[300,806],[600,786],[880,742],[1120,676],[1300,646],[1460,652],[1640,690],[1920,720]],
    green:[[-320,884],[200,868],[700,852],[1100,838],[1500,846],[1920,862]],
    lanes:[[[[1320,664],[1290,720],[1236,790],[1214,860],[1222,950]], 26, 74], [[[800,680],[846,740],[960,796],[1080,846],[1150,950]], 18, 60], [[[1040,530],[1012,580],[1060,640],[1120,700],[1180,800],[1200,860]], 10, 34]],
    trees:[[1098, 150, 6], [1540, 176, 6], [600, 112, 6, false, 'mid'], [890, 74, 4, false, 'far']],
    cottages:[cot('product', 'far', 1040, .55), cot('interviews', 'mid', 800, .74), cot('house', 'near', 1322, 1, {signR:true})],
    stalls:[[960, 904, 150, C.coral], [1130, 908, 150, C.teal], [1300, 902, 150, C.magenta], [1470, 906, 150, C.violet]],
    bunt:[[875, 700], [1565, 694], 46, 18], poles:[[875, 700, 906], [1565, 694, 908]],
    wash:[[1132, 606], [1222, 592]],
    sun:[[1500, 472], [1330, 196], [1150, 500], 62], clouds:[[1240, 300, 170], [1490, 140, 136]],
    cuts:[1120, 1640, 70, 440], moon:[1410, 214, 52], stars:[1120, 1600, 50, 430, 14], R:[0, 0, 1600, 1000]},
  tall:{x0:-300, x1:1100, seed:9,
    far:[[-300,694],[0,682],[220,692],[420,672],[620,646],[820,654],[1100,672]],
    mid:[[-300,786],[0,776],[200,778],[420,756],[640,742],[900,754],[1100,764]],
    near:[[-300,904],[0,888],[220,876],[420,856],[580,832],[720,840],[900,862],[1100,882]],
    green:[[-300,994],[200,982],[500,974],[800,980],[1100,994]],
    lanes:[[[[590,850],[560,904],[520,964],[500,1050]], 22, 60], [[[150,792],[190,846],[256,924],[296,1010]], 14, 46], [[[330,700],[352,744],[400,804],[440,872],[470,960]], 9, 28]],
    trees:[[40, 124, 6], [748, 134, 6]],
    cottages:[cot('product', 'far', 330, .44), cot('interviews', 'mid', 160, .6), cot('house', 'near', 590, .88)],
    stalls:[[160, 1122, 168, C.coral], [400, 1118, 168, C.teal], [640, 1122, 168, C.magenta]],
    bunt:[[60, 906], [742, 900], 40, 14], poles:[[60, 906, 1124], [742, 900, 1124]],
    sun:[[730, 712], [664, 650], [520, 706], 44], clouds:[[612, 604, 96]],
    cuts:[0, 820, 560, 660], moon:[690, 616, 34], stars:[20, 800, 560, 660, 6], R:[0, 0, 800, 1600]}
};
var COVE = {
  wide:{x0:-320, x1:1920, seed:23, bottom:1300,
    far:[[-320,650],[100,636],[420,652],[760,628],[1000,600],[1200,590],[1450,610],[1700,636],[1920,646]],
    mid:[[-320,770],[120,736],[460,758],[800,726],[1080,694],[1320,688],[1600,716],[1920,730]],
    near:[[-320,880],[200,846],[560,820],[900,844],[1240,826],[1560,840],[1920,858]],
    green:[[-320,950],[300,926],[760,940],[1200,920],[1920,936]],
    lanes:[[[[-120,1080],[300,1000],[700,958],[980,940],[1080,934]], 150, 46], [[[1060,936],[900,896],[700,866],[400,850],[100,842],[-260,846]], 44, 14],
      [[[1084,930],[1160,846],[1250,784],[1316,730],[1330,708]], 40, 8], [[[1094,932],[1250,866],[1400,786],[1480,706],[1510,650]], 46, 8]],
    trees:[[1572, 160, 6], [860, 118, 6, false, 'mid']],
    cottages:[cot('product', 'mid', 1330, .36), cot('house', 'far', 1510, .4)],
    sun:[1290, 604, 100], clouds:[[1260, 250, 190], [1530, 420, 120]],
    post:[1080, 962, 318], arms:[['House', 1, 372, 250, C.sun, 0], ['Interviews', -1, 452, 262, C.teal, 2], ['Product work', 1, 532, 278, C.coral, 5]], fs:30, R:[0, 0, 1600, 1000]},
  tall:{x0:-300, x1:1100, seed:29, bottom:1900,
    far:[[-300,1004],[100,990],[400,998],[650,974],[900,982],[1100,992]],
    mid:[[-300,1104],[100,1094],[400,1084],[700,1074],[1100,1088]],
    near:[[-300,1224],[200,1204],[500,1198],[800,1208],[1100,1218]],
    green:[[-300,1334],[300,1318],[600,1324],[1100,1334]],
    lanes:[[[[-60,1640],[140,1540],[290,1494],[336,1482]], 150, 44], [[[322,1488],[150,1452],[-120,1430]], 44, 18],
      [[[320,1478],[252,1370],[204,1250],[178,1130],[172,1102]], 40, 8], [[[346,1478],[480,1390],[600,1270],[670,1160],[690,1010]], 46, 8]],
    trees:[[760, 150, 6]],
    cottages:[cot('product', 'mid', 172, .3), cot('house', 'far', 690, .34)],
    sun:[600, 996, 74], clouds:[[200, 760, 140]],
    post:[330, 1500, 864], arms:[['House', 1, 900, 250, C.sun, 0], ['Product work', -1, 974, 264, C.coral, -3], ['Interviews', -1, 1050, 236, C.teal, 4]], fs:26, R:[0, 0, 800, 1600]}
};
var CLOSE = {
  wide:{x0:-420, x1:2020, seed:61, bottom:1300, laneCol:'#E9E2EE',
    far:[[-420,702],[0,694],[400,702],[800,674],[1100,632],[1350,614],[1600,630],[2020,652]],
    mid:[[-420,792],[0,782],[400,776],[800,754],[1100,718],[1350,702],[1600,714],[2020,732]],
    near:[[-420,902],[0,886],[400,868],[800,848],[1080,802],[1300,772],[1480,780],[1700,802],[2020,822]],
    green:[[-420,952],[400,940],[900,932],[1400,938],[2020,952]],
    lanes:[[[[1340,790],[1300,850],[1234,920],[1204,1010]], 26, 72], [[[980,748],[1030,812],[1120,882],[1180,1010]], 18, 56], [[[1180,642],[1150,702],[1200,760],[1236,806]], 10, 24]],
    trees:[[1588, 160, 6], [800, 108, 6, false, 'mid']],
    cottages:[cot('product', 'far', 1180, .5), cot('interviews', 'mid', 980, .66), cot('house', 'near', 1340, .95)],
    moon:[1430, 196, 60], stars:[940, 1680, 50, 470, 22], R:[0, 0, 1600, 1000]},
  tall:{x0:-300, x1:1100, seed:67, bottom:1900, laneCol:'#E9E2EE',
    far:[[-300,1082],[100,1070],[400,1078],[650,1052],[900,1062],[1100,1072]],
    mid:[[-300,1172],[100,1162],[400,1152],[700,1142],[1100,1152]],
    near:[[-300,1292],[200,1272],[450,1252],[650,1238],[900,1252],[1100,1262]],
    green:[[-300,1382],[400,1372],[1100,1382]],
    lanes:[[[[600,1258],[560,1322],[520,1402],[500,1510]], 22, 56], [[[400,1168],[420,1232],[462,1322],[480,1400]], 14, 34]],
    trees:[[764, 124, 6], [56, 112, 6, false, 'mid']],
    cottages:[cot('product', 'far', 210, .4), cot('interviews', 'mid', 404, .5), cot('house', 'near', 604, .78)],
    moon:[110, 1012, 40], stars:[20, 800, 985, 1060, 7], R:[0, 0, 800, 1600]}
};

/* ---------- shared pieces of a picture ---------- */
function skyRect(s, col){ return el('rect', {x:-1200, y:-1200, width:4400, height:4400, fill:col}, s); }
function skyCuts(s, r, X0, X1, Y0, Y1){ /* long gouges across the sky block, only where no words sit */
  var d = '';
  for (var y = Y0; y < Y1; y += 30 + r() * 12){ var x = X0 + r() * 60; while (x < X1){ var l = 60 + r() * 170; if (r() < .62) d += gouge(x + l / 2, y + (r() - .5) * 6, l, (r() - .5) * .03, 3 + r() * 2.4, (r() - .5) * 4); x += l + 26 + r() * 90; } }
  return el('path', {d:d, fill:C.cream}, s);
}
function starField(s, r, X0, X1, Y0, Y1, n){ var d = ''; for (var i = 0; i < n; i++) d += star(X0 + r() * (X1 - X0), Y0 + r() * (Y1 - Y0), 5 + r() * 9); return el('path', {d:d, fill:'#FFF3D6'}, s); }
function landOf(svg){ return inked(svg); }

/* ================= 1. hero, 10:30: the village on market day, gently alive ================= */
var hero = $('hero'), heroArt = hero.querySelector(':scope > .art');
var skyS = $('sky'), driftS = $('drift'), landS = $('land'), marketS = $('market'), duskS = $('dusk'), lightsS = $('lights');
var HV = null; /* the hero's live parts: sky, sun, clouds, stalls, flags, washing, the dusk glaze, the lights */
function drawHero(tall){
  var L = tall ? HERO.tall : HERO.wide, r = rng(L.seed + 100);
  [skyS, driftS, landS, marketS, duskS, lightsS].forEach(clear);
  var v = {L:L};
  v.sky = skyRect(skyS, '#D6ECE6');
  v.cuts = skyCuts(skyS, r, L.cuts[0], L.cuts[1], L.cuts[2], L.cuts[3]);
  var sg = el('g', {}, skyS); v.sun = sunDisc(sg, L.sun[3]); v.sunG = sg;
  v.clouds = el('g', {}, driftS); L.clouds.forEach(function(c){ cloud(v.clouds, r, c[0], c[1], c[2]); });
  var g = landOf(landS);
  /* bunting poles stand on the green all year */
  var V = village(g, L);
  var pd = ''; L.poles.forEach(function(p){ pd += R(p[0] - 4, p[1] - 4, 8, p[2] - p[1] + 4); });
  fill(g, pd, C.wood); key(g, pd, 2.2);
  v.V = V;
  v.stalls = L.stalls.map(function(s, i){ return {el:stall(marketS, 0, 0, s[2], s[3], 40 + i), x:s[0], b:s[1], up:445 + i * 22, dn:1065 + i * 24}; });
  v.bunt = bunting(marketS, L.bunt[0], L.bunt[1], L.bunt[2], L.bunt[3]);
  v.wash = L.wash ? washing(marketS, L.wash[0], L.wash[1]) : [];
  var house = V.cottages[V.cottages.length - 1];
  v.smoke = smoke(marketS, house.chim[0], house.chim[1], tall ? .8 : 1);
  /* the dusk glaze: one multiply plane, clipped to the land, over everything but the sky */
  var cp = el('clipPath', {id:'landClip'}, el('defs', {}, duskS));
  V.sil.forEach(function(d){ el('path', {d:d}, cp); });
  v.glaze = el('rect', {x:-1200, y:-1200, width:4400, height:4400, fill:'#3A3C96', opacity:0, 'clip-path':'url(#landClip)'}, duskS);
  v.night = el('g', {opacity:0}, lightsS);
  v.stars = starField(v.night, r, L.stars[0], L.stars[1], L.stars[2], L.stars[3], L.stars[4]);
  moon(v.night, L.moon[0], L.moon[1], L.moon[2]);
  v.lit = el('g', {opacity:0}, lightsS); lit(v.lit, V.cottages);
  HV = v;
}

/* the colour of the sky block through market day; it turns to night in one step, so the headline never sits on a mid tone */
var SKY = [[420,'#FBD5AC'],[540,'#D9EDE6'],[780,'#C6E5EF'],[960,'#CFE7E2'],[1050,'#F9E1A6'],[1140,'#FCCBA2'],[1200,'#F7B89A'],[1205,'#2E3072'],[1260,'#242566']];
function skyAt(m){ for (var i = 1; i < SKY.length; i++) if (m <= SKY[i][0]) { var a = SKY[i - 1], b = SKY[i]; return mix(a[1], b[1], (m - a[0]) / (b[0] - a[0])); } return SKY[SKY.length - 1][1]; }
function bez(a, c, b, t){ var u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }
function hhmm(m){ m = Math.round(m); var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm; }

/* The hero ends in the carved edge of the block: its bottom EDGE px are cut by a faceted line, inked hard along its rim. */
function heroEdge(){
  var a = heroArt, W = Math.max(1, Math.round(a.clientWidth)), r = rng(300), pts = carve(r, -20, W + 20, 26, 7), cd = polyD(pts);
  var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + cd + "L" + (W + 40) + " -4L-40 -4Z' fill='#000'/></svg>";
  a.style.setProperty('--em', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")');
  a.classList.add('masked');
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + EDGE); rim.setAttribute('preserveAspectRatio', 'none');
  clear(rim);
  inkRim(rim, cd, r);
}
/* the inked rim of a carved edge: a hard line where the roller loaded the block's edge, broken where the paper shows */
function inkRim(g, d, r, col){
  el('path', {d:d, fill:'none', stroke:col || C.ink, 'stroke-width':4.2, 'stroke-linejoin':'miter', 'stroke-dasharray':dashes(r, 40), opacity:.9}, g);
  el('path', {d:d, fill:'none', stroke:col || C.ink, 'stroke-width':1.6, 'stroke-linejoin':'miter', opacity:.75}, g);
}

/* Each picture fills its box; on a tall phone screen it is drawn again from the phone layout, not shrunk. */
var heroTall = null, coveTall = null, closeTall = null;
function frame(){
  var t = hero.clientWidth / hero.clientHeight < .8;
  if (t !== heroTall){ heroTall = t; drawHero(t); }
  fitVB(heroArt, HV.L.R, .5, 1);
  heroEdge();
  var cn = coveBox.clientWidth / Math.max(1, coveBox.clientHeight) < .9;
  if (cn !== coveTall){ coveTall = cn; drawCove(cn); }
  fitVB(coveBox, COVE[cn ? 'tall' : 'wide'].R, .5, cn ? 1 : .55);
  bandEdge(coveBox, 202, 26, 30);
  var dn = duskBox.clientWidth / Math.max(1, duskBox.clientHeight) < .9;
  if (dn !== closeTall){ closeTall = dn; drawClose(dn); }
  fitVB(duskBox, CLOSE[dn ? 'tall' : 'wide'].R, .5, dn ? 1 : .55);
  bandEdge(duskBox, 203, 22, 30);
  apply();
}

/* ---------- the one number: the hour of market day ---------- */
var dial = $('dial'), out = $('dialOut');
var target = +dial.value, cur = target, raf = 0, live = true;
function apply(){
  if (!HV) return;
  var m = cur, v = HV, L = v.L, night = smooth(1200, 1205, m), warm = smooth(1040, 1200, m) * (1 - night);
  v.sky.setAttribute('fill', skyAt(m));
  v.cuts.setAttribute('opacity', (.55 - .4 * night).toFixed(3));
  var t = Math.min(1, Math.max(0, (m - 420) / 780)), c = [2 * L.sun[1][0] - (L.sun[0][0] + L.sun[2][0]) / 2, 2 * L.sun[1][1] - (L.sun[0][1] + L.sun[2][1]) / 2], p = bez(L.sun[0], c, L.sun[2], t);
  v.sunG.setAttribute('transform', 'translate(' + fx(p[0]) + ' ' + fx(p[1]) + ')');
  v.sunG.setAttribute('opacity', (1 - night).toFixed(3));
  var sc = mix(C.sun, C.coral, warm * .55); v.sun.rays.setAttribute('fill', sc); v.sun.disc.setAttribute('fill', sc);
  v.clouds.setAttribute('opacity', (1 - .85 * night).toFixed(3));
  v.smoke.setAttribute('opacity', (1 - .62 * night).toFixed(3));
  v.stalls.forEach(function(s){
    var q = smooth(s.up, s.up + 40, m) * (1 - smooth(s.dn, s.dn + 40, m));
    s.el.setAttribute('transform', 'translate(' + fx(s.x) + ' ' + fx(s.b) + ') scale(' + (.25 + .75 * q).toFixed(3) + ' ' + Math.max(.001, q).toFixed(3) + ')');
    s.el.setAttribute('opacity', q > .02 ? '1' : '0');
  });
  var any = 0;
  v.bunt.flags.forEach(function(f, i){ var q = smooth(450 + i * 5, 470 + i * 5, m) * (1 - smooth(1100 + i * 4, 1120 + i * 4, m)); any = Math.max(any, q); f.setAttribute('opacity', q.toFixed(3)); });
  v.bunt.str.setAttribute('opacity', smooth(0, .05, any).toFixed(3));
  v.wash.forEach(function(w, i){ w.setAttribute('opacity', (smooth(480 + i * 14, 500 + i * 14, m) * (1 - smooth(950 + i * 16, 975 + i * 16, m))).toFixed(3)); });
  v.glaze.setAttribute('fill', night > 0 ? '#3A3C96' : '#FFB27E');
  v.glaze.setAttribute('opacity', (.32 * warm + (.66 + .08 * smooth(1205, 1260, m)) * night).toFixed(3));
  v.lit.setAttribute('opacity', smooth(1110, 1195, m).toFixed(3));
  v.night.setAttribute('opacity', night.toFixed(3));
  var dark = night > .5;
  hero.classList.toggle('night', dark); document.documentElement.classList.toggle('night-hero', dark);
  out.textContent = hhmm(m); dial.setAttribute('aria-valuetext', hhmm(target));
  art(smooth(1100, 1205, m));
}
function tick(){
  raf = 0;
  cur += (target - cur) * .14;
  if (Math.abs(target - cur) < .4) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(1260, Math.max(420, +v));
  if (instant || reduce) { cur = target; apply(); return; }
  if (!raf && live) raf = requestAnimationFrame(tick);
}
dial.addEventListener('input', function(){ setTarget(dial.value); });
/* the hero's three slow loops (clouds drift, chimney smoke curls, bunting stirs) are CSS; they pause off screen */
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }
}).observe(hero);
hero.addEventListener('animationend', function(e){ if (e.target.id === 'market') hero.classList.remove('arrive'); });

/* ---------- drop-in stills: art/village-fullhero-*.jpg (hero), art/village-delight.jpg, art/village-close.jpg replace the code art for their picture ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/' + name + '.jpg'; });
}
function art(w){
  var a = $('artA'), b = $('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - w).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - w).toFixed(3);
  else if (ART.b) b.style.opacity = w.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
var portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
Promise.all(['a','b','a-portrait','b-portrait'].map(function(n){ return probe('village-fullhero-' + n); })).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt($('artA'), ART.a);
  if (ART.b) useArt($('artB'), ART.b);
  if (ART.a && ART.b) hero.querySelector('.art').classList.add('has-art');
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ================= 2. the real window, 11:40: the world touches only the garden wall under it ================= */
function drawS2(){
  var win = document.querySelector('#real-thing .win'), fo = $('s2fore'), W = Math.round(win.clientWidth), H = Math.round(win.clientHeight);
  pxSvg(fo, W, H + 120);
  var r = rng(41), sh = rel(win.querySelector('.sheet'), win), narrow = W < 600;
  var sy = sh.b + 14, sx0 = sh.x - (narrow ? 4 : 22), sx1 = sh.r + (narrow ? 4 : 22), g = inked(fo), wh = narrow ? 30 : 38;
  /* a dry-stone garden wall: two courses of flat stones, each one cut round */
  var s1 = '', s2 = '', ol = '', row, x;
  for (row = 0; row < 2; row++){
    x = sx0 + (row ? -(14 + r() * 20) : 0);
    while (x < sx1){ var w = 46 + r() * 54, x2 = Math.min(sx1, x + w), xa = Math.max(sx0, x), y = sy + row * wh / 2, d = 'M' + fx(xa + 3) + ' ' + fx(y + 1) + 'H' + fx(x2 - 3) + 'Q' + fx(x2) + ' ' + fx(y + wh / 4) + ' ' + fx(x2 - 3) + ' ' + fx(y + wh / 2 - 1) + 'H' + fx(xa + 3) + 'Q' + fx(xa) + ' ' + fx(y + wh / 4) + ' ' + fx(xa + 3) + ' ' + fx(y + 1) + 'Z';
      if (x2 - xa > 8) { if (r() < .5) s1 += d; else s2 += d; ol += d; } x = x2 + 2; }
  }
  fill(g, R(sx0, sy, sx1 - sx0, wh), mix(C.stone, C.ink, .35));
  fill(g, s1, C.stone); fill(g, s2, mix(C.stone, C.sun, .35));
  key(g, ol, 1.8);
  /* one clump of flowers at the wall's foot, off centre */
  var fx0 = sh.x + Math.round(sh.w * (narrow ? .08 : .06)), lf = '', fl = '', fl2 = '', i;
  for (i = 0; i < 7; i++) lf += gouge(fx0 + i * 9, sy + wh - 14 - r() * 8, 34 + r() * 14, -1.2 - r() * .7, 4.5, 0);
  for (i = 0; i < 6; i++){ var px = fx0 - 6 + r() * 70, py = sy + wh - 44 - r() * 22; if (i % 2) fl += blob(r, px, py, 8, 7, 6); else fl2 += blob(r, px, py, 8, 7, 6); }
  fill(g, lf, C.green); fill(g, fl, C.magenta); fill(g, fl2, C.sun);
  key(g, lf + fl + fl2, 1.4);
}

/* ================= 3. spot drawings: two in all (rows 1 and 4), each beside its text ================= */
function spotSvg(svg, W, H, k){ /* drawn in W x H units, shown at k times that, shrinking with its column, in the normal flow */
  clear(svg);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', Math.round(W * k)); svg.setAttribute('height', Math.round(H * k));
  svg.style.maxWidth = '100%'; svg.style.height = 'auto';
}
(function(){ /* No. 01: a cottage with its name on the gate, and a market stall beside it, already half packed */
  var svg = $('spot1'), r = rng(81), g;
  spotSvg(svg, 360, 230, .82);
  g = inked(svg);
  var gr = blob(r, 180, 206, 176, 22, 10);
  fill(g, gr, C.grass); key(g, gr, 2.4);
  fill(g, gouge(90, 210, 70, 0, 4, 0) + gouge(250, 214, 90, 0, 4, 0), mix(C.grass, C.cream, .5));
  cottage(g, 132, 190, .78, Object.assign({}, NAMES.house, {signR:false}));
  var st = stall(svg, 0, 0, 104, C.violet, 9);
  st.setAttribute('transform', 'translate(296 206) scale(.82 .6)');
})();
(function(){ /* No. 04: the post box at the gate, a paper receipt in its slot */
  var svg = $('spot4'), r = rng(84), g;
  spotSvg(svg, 240, 304, .66);
  g = inked(svg);
  var gr = blob(r, 120, 286, 104, 14, 9); fill(g, gr, C.grass); key(g, gr, 2.2);
  var post = R(110, 168, 20, 120); fill(g, post, C.wood);
  var box = 'M60 176V92A60 52 0 0 1 180 92V176Z'; fill(g, box, C.coral);
  fill(g, gouge(92, 132, 50, -1.57, 5, 0) + gouge(150, 140, 40, -1.57, 4, 0), mix(C.coral, C.cream, .45));
  var slot = R(84, 104, 72, 10); fill(g, slot, C.ink);
  var slip = 'M92 109L96 52L146 56L142 109Z'; fill(g, slip, C.cream);
  key(g, post + box + slot + 'M60 150H180', 2.6);
  key(g, slip + 'M102 66l34 2M101 76l30 2M100 86l36 2M100 96l18 1', 1.6);
  var lf = ''; for (var i = 0; i < 6; i++) lf += gouge(70 + i * 22 + r() * 6, 272, 30 + r() * 12, -1.3 - r() * .5, 4.4, 0);
  fill(g, lf, C.green); key(g, lf, 1.2);
})();

/* ================= 4. the delight, 17:50: a full-bleed band, the signpost at the crossroads ================= */
var cove = $('cove'), coveBox = $('coveArt').parentElement, CV = null;
function arm(g, x, y, len, h, dir, col, name, fs){ /* a pointed finger board, lettered, pinned to the post at x */
  var e = x + dir * len, b = x + dir * (len - h * .5), d = 'M' + fx(x - dir * 10) + ' ' + fx(y) + 'H' + fx(b) + 'L' + fx(e) + ' ' + fx(y + h / 2) + 'L' + fx(b) + ' ' + fx(y + h) + 'H' + fx(x - dir * 10) + 'Z';
  fill(g, d, col);
  fill(g, gouge(x + dir * len * .45, y + h - 8, len * .6, 0, 3, 0), mix(col, C.cream, .5));
  key(g, d, 3);
  var t = el('text', {x:fx(x + dir * (len - h * .5) / 2 + dir * 4), y:fx(y + h / 2 + fs * .36), 'text-anchor':'middle', 'font-family':"'Bricolage Grotesque', sans-serif", 'font-weight':700, 'font-size':fs, fill:C.ink}, g);
  t.textContent = name;
}
function drawCove(tall){
  var L = COVE[tall ? 'tall' : 'wide'], r = rng(L.seed + 100), T = toneT('#F0A040', .1);
  ['coveSky', 'coveDrift', 'coveArt', 'coveLit'].forEach(function(id){ clear($(id)); });
  var s = $('coveSky');
  skyRect(s, '#FCE2A6');
  skyCuts(s, r, tall ? -40 : 980, tall ? 840 : 1700, tall ? 800 : 140, tall ? 960 : 560).setAttribute('opacity', '.6');
  var sg = el('g', {transform:'translate(' + L.sun[0] + ' ' + L.sun[1] + ')'}, s), sd = sunDisc(sg, L.sun[2]);
  sd.rays.setAttribute('fill', '#FFB347'); sd.disc.setAttribute('fill', '#FFB347');
  var dr = $('coveDrift'); L.clouds.forEach(function(c){ cloud(dr, r, c[0], c[1], c[2], '#FFF3D6'); });
  var g = landOf($('coveArt')), V = village(g, L, T);
  /* the signpost: one tall carved post, three finger boards */
  var P = L.post, pw = tall ? 24 : 28, post = R(P[0] - pw / 2, P[2], pw, P[1] - P[2]);
  fill(g, post, T(C.wood));
  fill(g, gouge(P[0] - 3, (P[1] + P[2]) / 2, (P[1] - P[2]) * .7, 1.57, 3, 0), T(mix(C.wood, C.cream, .45)));
  var cap = 'M' + fx(P[0] - pw * .8) + ' ' + fx(P[2] + 4) + 'L' + fx(P[0]) + ' ' + fx(P[2] - pw) + 'L' + fx(P[0] + pw * .8) + ' ' + fx(P[2] + 4) + 'Z';
  fill(g, cap, T(C.violet));
  key(g, post + cap, 3);
  var arms = L.arms.map(function(a){
    var ag = el('g', {}, g), h = tall ? 52 : 58;
    arm(ag, P[0], a[2], a[3], h, a[1], T(a[4]), a[0], L.fs);
    return {g:ag, y:a[2] + h / 2, base:a[5], swing:(a[1] > 0 ? 1 : -1) * (9 + a[3] * .01)};
  });
  /* the lit lane to House, over everything, opaque */
  var lane = L.lanes[3], rb = ribbon(lane[0], lane[1], lane[2]), lg = $('coveLit');
  var lw = el('g', {class:'lit-lane'}, lg);
  el('path', {d:rb.d, fill:C.lamp}, lw);
  el('path', {d:polyD(rb.A) + polyD(rb.B), fill:'none', stroke:C.ink, 'stroke-width':2.2}, lw);
  lit(lw, [V.cottages[1]]);
  CV = {P:P, arms:arms};
  armsAt(signOn ? 1 : 0);
  lg.classList.toggle('on', signOn);
}
function armsAt(k){ CV.arms.forEach(function(a, i){ a.g.setAttribute('transform', 'rotate(' + (a.base + (i === 0 ? -4 : 2) * k).toFixed(2) + ' ' + fx(CV.P[0]) + ' ' + fx(a.y) + ')'); }); }

/* ================= 6. closing, 21:00: the end state, the stalls packed away, the windows lit ================= */
var duskBox = $('closeArt').parentElement;
function drawClose(tall){
  var L = CLOSE[tall ? 'tall' : 'wide'], r = rng(L.seed + 100), T = toneT('#22245E', .42);
  ['closeSky', 'closeStars', 'closeArt', 'closeLit'].forEach(function(id){ clear($(id)); });
  var s = $('closeSky');
  skyRect(s, '#262866');
  skyCuts(s, r, tall ? -40 : 940, tall ? 840 : 1760, tall ? 980 : 80, tall ? 1060 : 540).setAttribute('opacity', '.12');
  moon(s, L.moon[0], L.moon[1], L.moon[2]);
  starField($('closeStars'), r, L.stars[0], L.stars[1], L.stars[2], L.stars[3], L.stars[4]);
  var V = village(landOf($('closeArt')), L, T);
  lit($('closeLit'), V.cottages);
}

/* ================= street-scale painting, in pixels, around the live layout ================= */
function pxSvg(svg, W, H){
  clear(svg);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H);
  svg.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px;overflow:visible';
}
function rel(e, a){ var A = a.getBoundingClientRect(), B = e.getBoundingClientRect(); return {x:B.left - A.left, y:B.top - A.top, w:B.width, h:B.height, r:B.right - A.left, b:B.bottom - A.top}; }

/* ---------- carved edges: each picture stops in the cut edge of its block, inked along the rim ---------- */
function maskWith(node, W, H, d){
  var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + H + "' preserveAspectRatio='none'><path d='" + d + "' fill='#000'/></svg>";
  node.style.setProperty('--vm', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")'); node.classList.add('vig');
}
function planeEdge(p, seed){ /* the Questions plane: one solid block of ink, its top and bottom cut by hand */
  var W = Math.round(p.clientWidth), H = Math.round(p.clientHeight); if (W < 8 || H < 8) return;
  var r = rng(seed), t = carve(r, -30, W + 30, 14, 7), b = carve(r, -30, W + 30, H - 14, 7).reverse();
  maskWith(p, W, H, polyD(t) + 'L' + polyD(b).slice(1) + 'Z');
}
/* An art band's top and bottom: the first and last EDGE px of its picture are cut by a faceted line, inked along the rim. */
function bandEdge(a, seed, topY, botY){
  var W = Math.max(1, Math.round(a.clientWidth)), H = Math.max(1, Math.round(a.clientHeight)), r = rng(seed);
  var topP = carve(r, -20, W + 20, topY, 7), botP = carve(r, -20, W + 20, botY, 7), topD = polyD(topP), botD = polyD(botP);
  function mask(d){ return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + d + "' fill='#000'/></svg>") + '")'; }
  a.style.setProperty('--emt', mask(topD + 'L' + (W + 40) + ' ' + (EDGE + 4) + 'L-40 ' + (EDGE + 4) + 'Z'));
  a.style.setProperty('--emb', mask(botD + 'L' + (W + 40) + ' -4L-40 -4Z'));
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + H); rim.setAttribute('preserveAspectRatio', 'none');
  clear(rim);
  inkRim(el('g', {}, rim), topD, r);
  inkRim(el('g', {transform:'translate(0 ' + (H - EDGE) + ')'}, rim), botD, r);
}

/* ---------- sheets: a quick ink frame, corners overshooting; crops of the real browser ---------- */
function inkFrame(sheet){
  var svg = sheet.querySelector(':scope > .sheet-ink'); if (!svg) return;
  var w = sheet.clientWidth + 24, h = sheet.clientHeight + 24, o = 12, e = 9;
  svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  svg.querySelector('.ink-path').setAttribute('d',
    'M ' + (o - e) + ' ' + (o + 1) + ' L ' + (w - o + e) + ' ' + (o - 1) +
    ' M ' + (w - o) + ' ' + (o - e) + ' L ' + (w - o + 1) + ' ' + (h - o + e) +
    ' M ' + (w - o + e) + ' ' + (h - o) + ' L ' + (o - e) + ' ' + (h - o + 1) +
    ' M ' + (o + 1) + ' ' + (h - o + e) + ' L ' + (o - 1) + ' ' + (o - e));
}
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
var layoutT = 0;
function doLayout(){
  placeCrops();
  document.querySelectorAll('.sheet').forEach(inkFrame);
  drawS2();
  planeEdge(document.querySelector('#faq .plane'), 401);
  frame();
}
function layout(){ clearTimeout(layoutT); layoutT = setTimeout(doLayout, 90); }
window.__placeSheet = layout;
addEventListener('resize', layout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
if ('ResizeObserver' in window) { var ro = new ResizeObserver(layout); document.querySelectorAll('#hero,#real-thing,#faq,#cove,#add,.win').forEach(function(b){ ro.observe(b); }); }

/* ---------- the art bands' one slow loop each runs only while the band is on screen ---------- */
[cove, $('add')].forEach(function(b){
  new IntersectionObserver(function(es){ b.classList.toggle('paused', !es[0].isIntersecting); }).observe(b);
});

/* ---------- section 2: if nobody touches the window for a second, it nudges once ---------- */
var nudgeOff = false;
(function(){
  var sheet = document.querySelector('.s2 .sheet'), inv = $('invite'), touched = false, done = false, timer = 0;
  function touch(){ touched = true; clearTimeout(timer); }
  ['pointerenter', 'pointerdown', 'focusin'].forEach(function(ev){ sheet.addEventListener(ev, touch); });
  addEventListener('blur', function(){ if (document.activeElement && document.activeElement.id === 'real') touch(); });
  new IntersectionObserver(function(es){
    if (!es[0].isIntersecting) { clearTimeout(timer); return; }
    if (done || touched || nudgeOff) return;
    timer = setTimeout(function(){
      if (touched || done || nudgeOff) return;
      done = true; inv.classList.add('lit');
      if (!reduce) sheet.classList.add('nudge');
    }, 1100);
  }, {threshold:.4}).observe(sheet);
  sheet.addEventListener('animationend', function(e){ if (e.animationName === 'nudge') sheet.classList.remove('nudge'); });
})();

/* ---------- the delight: turn the signpost; its arms swing round and settle, and the lane to House lights up ---------- */
var signOn = false;
(function(){
  var btn = $('delight'), cap = $('cove-cap'), raf2 = 0;
  function swing(k){ /* a damped swing about each arm's pin, ending at the turned rest (k = 0..1 of the way through) */
    var e = Math.exp(-3.2 * k) * Math.sin(k * 3 * Math.PI);
    CV.arms.forEach(function(a, i){ a.g.setAttribute('transform', 'rotate(' + (a.base + (i === 0 ? -4 : 2) * Math.min(1, k * 2) + a.swing * e).toFixed(2) + ' ' + fx(CV.P[0]) + ' ' + fx(a.y) + ')'); });
  }
  function set(on, instant){
    signOn = on; btn.setAttribute('aria-pressed', on ? 'true' : 'false'); cancelAnimationFrame(raf2);
    $('coveLit').classList.toggle('on', on);
    if (!on){ armsAt(0); btn.textContent = 'Turn the signpost'; cap.textContent = 'Fig. 7 — 17:50, golden hour at the crossroads. The signpost points three ways.'; return; }
    btn.textContent = 'Let it rest';
    if (instant || reduce){ armsAt(1); cap.textContent = 'Fig. 7 — The arms swung round and settled. The lane to House is lit.'; return; }
    cap.textContent = 'Fig. 7 — 17:50. The arms swing round.';
    var t0 = 0, DUR = 2200;
    raf2 = requestAnimationFrame(function run(ts){ if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / DUR); swing(k); if (k < 1) raf2 = requestAnimationFrame(run); else { armsAt(1); cap.textContent = 'Fig. 7 — The arms swung round and settled. The lane to House is lit.'; } });
  }
  btn.addEventListener('click', function(){ set(!signOn); });
  window.__sign = function(on){ set(on, true); };
})();

/* test-only hooks, for deterministic captures */
window.__hero = {
  set:function(v){ dial.value = v; setTarget(v, true); },
  settle:function(){ nudgeOff = true; document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); cur = target; apply(); doLayout(); },
  sign:function(on){ window.__sign(on); }
};

doLayout();
