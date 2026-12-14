/* ================= round 4: the two art bands. One full-bleed plate each, the title on open night. =================
   Delight (#keep): 01:20, the House large on the right, one shooting star falling past its chimney. Keep it and it is fixed.
   Closing (#add): the end state, 05:00, the sky pales in strata over Dunton; the three figures are still in place. */
function bandMode(sec){ return sec.clientWidth / sec.clientHeight < 1 ? 'tall' : 'wide'; }

/* ---------- the delight band ---------- */
var KEEPLAY = {
  wide:{W:1600, H:800, hz:720, house:[1130, 420, 1.9, 3], keep:[78, -150], fall:[[862, 72], 22, 230], ring:[1130, 420, 420, -70, 40], cart:[820, 560],
    cloud:[[330, 590, 320, 61]], stars:50, skip:function(x, y){ return (x < 760 && y < 470) || y > 690; }},
  tall:{W:700, H:1250, hz:1130, house:[400, 900, 1.3, 3], keep:[92, -118], fall:[[250, 724], 24, 170], ring:[400, 900, 300, -40, 40], cart:[170, 1010],
    cloud:[[560, 1060, 170, 61]], stars:34, skip:function(x, y){ return y < 700 || y > 1100; }}
};
var keepSec = document.getElementById('keep'), keepArt = document.getElementById('keepArt'), keepMode = null;
function buildKeep(m){
  keepMode = m;
  var L = KEEPLAY[m], s = keepArt;
  s.textContent = ''; s.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
  skyGround(s, L.W, L.H);
  field(s, L.W, L.H, L.stars, 77, L.skip, DARK);
  ring(s, L.ring[0], L.ring[1], L.ring[2], L.ring[3], L.ring[4], DARK, m === 'wide' ? 13 : 11);
  var h = L.house;
  figure(s, 'house', h[0], h[1], h[2], h[3], DARK);
  cartouche(s, L.cart[0], L.cart[1], 'House', DARK, m === 'wide' ? 22 : 17, C.teal);
  /* where the kept star goes: above the chimney, joined to it by a gold line that draws in */
  var top = figPt(h[0], h[1], h[2], h[3], 45, -86), ks = figPt(h[0], h[1], h[2], h[3], L.keep[0], L.keep[1]);
  var jl = el('path', {d:pth(['M', top[0], top[1], 'L', ks[0], ks[1]]), 'class':'keepLine', fill:'none', stroke:C.gold, 'stroke-width':2, 'stroke-linecap':'round'}, s);
  jl.style.setProperty('--len', fx(Math.hypot(ks[0] - top[0], ks[1] - top[1])));
  var kg = el('g', {'class':'keepStar', style:'transform-origin:' + fx(ks[0]) + 'px ' + fx(ks[1]) + 'px'}, s);
  star(kg, ks[0], ks[1], 1, DARK, m === 'wide' ? 2.6 : 2);
  /* the falling one: it ends where the kept star would sit */
  var f = L.fall, a = f[1] * Math.PI / 180, end = [ks[0] - Math.cos(a) * 14, ks[1] - Math.sin(a) * 14];
  meteor(el('g', {'class':'falling'}, s), end[0], end[1], f[1], f[2], DARK, 'mk');
  village(s, L.W, L.hz, L.H, DARK, 9, .7, m === 'wide' ? 1 : .8);
  L.cloud.forEach(function(c){ cloud(s, c[0], c[1], c[2], DARK, c[3]).setAttribute('class', 'cloud band-cloud'); });
}

/* ---------- the closing band: dawn over Dunton ---------- */
var CLOSELAY = {
  wide:{W:1600, H:880, hz:760, sun:[1180, 768],
    figs:[['bird', 230, 300, .78, -14, 'Interviews', [300, 430], C.magenta], ['ship', 1400, 340, .7, -6, 'Product work', [1400, 450], C.violet], ['house', 800, 560, .82, 2, 'House', [620, 590], C.teal]],
    stars:36, skip:function(x, y){ return (x > 380 && x < 1220 && y < 470) || y > 640; }, cart:16},
  tall:{W:700, H:1333, hz:1140, sun:[470, 1150],
    figs:[['bird', 530, 700, .5, -14, 'Interviews', [530, 790], C.magenta], ['ship', 190, 800, .46, -6, 'Product work', [190, 876], C.violet], ['house', 480, 930, .55, 2, 'House', [300, 960], C.teal]],
    stars:26, skip:function(x, y){ return y < 640 || y > 1000; }, cart:13}
};
var closeSec = document.getElementById('add'), closeArt = document.getElementById('closeArt'), closeMode = null;
function buildClose(m){
  closeMode = m;
  var L = CLOSELAY[m], s = closeArt;
  s.textContent = ''; s.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
  skyGround(s, L.W, L.H, C.night2);
  strata(s, L.W, L.H, [[L.hz - 330, '#23326C'], [L.hz - 240, '#2F4579'], [L.hz - 160, '#43618F'], [L.hz - 96, '#7090AE'], [L.hz - 46, '#B9C2B2'], [L.hz - 14, '#E8D9A8']], 13);
  /* the sun, a sliver of opaque sunflower at the horizon, with engraved rays */
  var sx = L.sun[0], sy = L.sun[1], k = m === 'wide' ? 1 : .8, rays = '';
  for (var i = 0; i < 13; i++){ var a = Math.PI + i * Math.PI / 12; rays += pth(['M', sx + Math.cos(a) * 62 * k, sy + Math.sin(a) * 62 * k, 'L', sx + Math.cos(a) * (i % 2 ? 120 : 170) * k, sy + Math.sin(a) * (i % 2 ? 120 : 170) * k]); }
  engrave(s, rays, {line:'#C98A1E', lineOp:.8}, 1.6);
  el('path', {d:'M ' + fx(sx - 50 * k) + ' ' + fx(sy) + ' a ' + fx(50 * k) + ' ' + fx(50 * k) + ' 0 0 1 ' + fx(100 * k) + ' 0 Z', fill:C.sun, stroke:'#C98A1E', 'stroke-width':1.6}, s);
  var sg = el('g', {opacity:.75}, s);
  field(sg, L.W, L.H, L.stars, 91, L.skip, DARK);
  L.figs.forEach(function(f){
    var g = el('g', {opacity:.92}, s);
    figure(g, f[0], f[1], f[2], f[3], f[4], DARK, {lit:.55});
    cartouche(g, f[6][0], f[6][1], f[5], DARK, L.cart, f[7]);
  });
  cloud(s, m === 'wide' ? 560 : 130, m === 'wide' ? L.hz - 190 : L.hz - 140, m === 'wide' ? 260 : 150, {line:C.line, lineOp:.7, cloud:'#7E98B2', hatch:'url(#hatchL)', hatchOp:.3}, 63).setAttribute('class', 'cloud band-cloud');
  village(s, L.W, L.hz, L.H, DARK, 5, .35, k, m === 'wide' ? .62 : .15);
}

function bands(){
  var m = bandMode(keepSec); if (m !== keepMode) buildKeep(m);
  m = bandMode(closeSec); if (m !== closeMode) buildClose(m);
}
addEventListener('resize', bands);
bands();
/* the ambient loops rest while their band is off screen */
var bandWatch = new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('paused', !e.isIntersecting); }); });
bandWatch.observe(keepSec); bandWatch.observe(closeSec);
