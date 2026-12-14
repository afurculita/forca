/* ================= 1. hero: the night sky over Dunton, and the night turning ================= */
/* Two compositions of the same plate: wide (the open night on the left, under the headline) and tall (the open night on top). */
var LAY = {
  wide:{W:1600, H:1000, pole:[1180, 470], hz:880,
    figs:[['bird', 1190, 236, 1.12, -8, 'Interviews', [1300, 410], C.magenta], ['house', 800, 600, 1.22, 4, 'House', [600, 700], C.teal], ['ship', 1300, 700, 1.0, -4, 'Product work', [1440, 520], C.violet]],
    clouds:[[400, 640, 300, 41], [1010, 452, 210, 42]],
    meteors:[[900, 92, 26, 170], [1520, 300, 32, 140], [1040, 420, 22, 120], [1560, 600, 28, 120]],
    stars:70, skip:function(x, y){ return (x < 960 && y < 360) || (x < 560 && y < 640) || (x < 980 && y > 760); }, cart:19},
  tall:{W:700, H:1500, pole:[380, 680], hz:1300,
    figs:[['bird', 545, 530, .62, -10, 'Interviews', [580, 650], C.magenta], ['house', 165, 660, .8, 4, 'House', [165, 760], C.teal], ['ship', 470, 790, .62, -4, 'Product work', [430, 900], C.violet]],
    clouds:[[610, 410, 130, 41], [560, 1010, 150, 42]], rot:6,
    meteors:[[400, 500, 24, 90], [660, 730, 30, 80], [330, 960, 26, 80]],
    stars:46, skip:function(x, y){ return y < 330 || (y < 470 && x < 400) || y > 920; }, cart:15}
};
var heroEl = document.getElementById('hero');
var HS = {base:'sBase', sky:'sSky', drift:'sDrift', front:'sFront'};
Object.keys(HS).forEach(function(k){ HS[k] = document.getElementById(HS[k]); });
var heroMode = null, wheel = null, dawnG = null, meteorG = null, cloudG = null, winG = null, heroL = null;
/* the dawn, as an engraver lays it: flat strata, each a step paler toward the horizon (never a smooth gradient) */
function strata(g, W, H, steps, seed){
  var r = rng(seed);
  steps.forEach(function(st){
    var pts = []; for (var x = -60; x <= W + 60; x += 80) pts.push([x, st[0] + Math.sin(x * .006 + r() * 6) * 6 + (r() - .5) * 4]);
    el('path', {d:curve(pts) + pth(['L', W + 60, H + 60, 'L', -60, H + 60, 'Z']), fill:st[1]}, g);
  });
}
var DAWN = function(hz){ return [[hz - 250, '#22306A'], [hz - 180, '#2E4379'], [hz - 120, '#41608F'], [hz - 70, '#6E8DAE'], [hz - 30, '#B6BFB4']]; };
function buildHero(m){
  heroMode = m;
  var L = heroL = LAY[m];
  Object.keys(HS).forEach(function(k){ HS[k].textContent = ''; HS[k].setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H); });
  skyGround(HS.base, L.W, L.H);
  dawnG = el('g', {opacity:0}, HS.base);
  strata(dawnG, L.W, L.H, DAWN(L.hz), 7);
  /* the wheeling sky: background stars, then the three Projects as figures, each named in its cartouche */
  wheel = el('g', {}, HS.sky);
  var bg = el('g', {'class':'bgstars'}, wheel);
  field(bg, L.W, L.H, L.stars, 31, L.skip, DARK, 'tw');
  L.figs.forEach(function(f, i){
    var g = el('g', {'class':'figure f' + i}, wheel);
    figure(g, f[0], f[1], f[2], f[3], f[4], DARK);
    cartouche(g, f[6][0], f[6][1], f[5], DARK, L.cart, f[7]);
  });
  /* tabs: shooting stars and passing clouds */
  meteorG = el('g', {}, HS.drift);
  L.meteors.forEach(function(mt, i){ meteor(meteorG, mt[0], mt[1], mt[2], mt[3], DARK, 'm' + i); });
  cloudG = el('g', {}, HS.drift);
  /* the fixed thing below the sky: Dunton on the horizon */
  village(HS.front, L.W, L.hz, L.H, DARK, 5, .8, m === 'wide' ? 1 : .8);
  L.clouds.forEach(function(c){ cloud(cloudG, c[0], c[1], c[2], DARK, c[3]); });
  winG = HS.front.querySelector('.wins');
}

/* ---------- the one number: the night turns, 21:00 to 05:00. The sky wheels; the tabs burn out; the figures keep their shape. ---------- */
var dial = document.getElementById('dial'), dialOut = document.getElementById('dialOut'), dialCap = document.getElementById('dial-cap');
var MAXV = 16, target = 0, cur = 0, raf = 0, live = true;
function clock(v){ var mins = (21 * 60 + v * 30) % 1440, h = Math.floor(mins / 60), mm = mins % 60; return (h < 10 ? '0' : '') + h + ':' + (mm ? '30' : '00'); }
function capFor(v){
  var t = clock(v);
  if (v === 0) return 'Fig. 1 — 21:00. Night over Dunton. Three constellations, House, Interviews and Product work, and the tabs falling all around them.';
  if (v <= 5) return 'Fig. 1 — ' + t + '. The sky turns. Tabs fall and burn out; the constellations keep their shape.';
  if (v <= 11) return 'Fig. 1 — ' + t + ', past midnight. The clouds have passed and the shooting stars are fewer. Every figure is where you left it.';
  return 'Fig. 1 — ' + t + ', before dawn. The tabs are gone. House, Interviews and Product work are still fixed in the sky.';
}
function apply(){
  var t = cur / MAXV, L = heroL;
  var rot = L.rot || 9;
  wheel.setAttribute('transform', 'rotate(' + fx(-rot + 2 * rot * t) + ' ' + L.pole[0] + ' ' + L.pole[1] + ')');
  meteorG.style.opacity = (1 - .9 * smooth(0, .85, t)).toFixed(3);
  cloudG.setAttribute('transform', 'translate(' + fx(smooth(0, 1, t) * L.W * .22) + ' 0)');
  cloudG.style.opacity = (1 - smooth(.25, .8, t)).toFixed(3);
  dawnG.setAttribute('opacity', smooth(.5, 1, t).toFixed(3));
  HS.sky.querySelector('.bgstars').style.opacity = (1 - .5 * smooth(.6, 1, t)).toFixed(3);
  if (winG) winG.style.opacity = (1 - .45 * smooth(.75, 1, t)).toFixed(3);
  var v = Math.round(target);
  dialOut.textContent = clock(v);
  dial.setAttribute('aria-valuetext', clock(v));
  dialCap.textContent = capFor(v);
  heroArt(t);
}
function tick(){
  raf = 0;
  cur += (target - cur) * .09;
  if (Math.abs(target - cur) < .02) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(MAXV, Math.max(0, Math.round(+v)));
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
heroEl.addEventListener('animationend', function(e){ if (e.target.id === 'sDrift') heroEl.classList.remove('arrive'); });
function frame(){
  var m = heroEl.clientWidth / heroEl.clientHeight < .8 ? 'tall' : 'wide';
  if (m !== heroMode) buildHero(m);
  apply();
}
