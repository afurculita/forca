/* ================= 1. hero: the high street at eye level, 17:00 to 23:00 ================= */
/* sky per half hour, flat gouache. Each step is light enough for ink or dark enough for cream (>= 4.5:1). */
var SKY = ['#F4E6C2', '#F1DDB0', '#EDD29C', '#E6C385', '#CBCBA8', '#9DB5B2', '#4A6383', '#3B4F7A', '#2F3F6E', '#283565', '#222D5A', '#1D264F', '#1A2147'];
function skyAt(v){ var i = Math.min(11, Math.floor(v)); return mix(SKY[i], SKY[i + 1], v - i); }
var SHOPS = [
  {name:'HOUSE', fas:C.green, pil:C.stone, awn:[C.sun, C.cream], dcol:C.magenta, num:'1', door:'r', a0:3, seed:31},
  {name:'INTERVIEWS', fas:C.oxblood, pil:'#F1D7A2', awn:[C.teal, C.cream], dcol:C.violet, num:'3', door:'l', a0:3.5, seed:47},
  {name:'PRODUCT WORK', fas:C.ultra, pil:'#EADFCB', awn:[C.coral, C.cream], dcol:C.sun, num:'5', door:'r', a0:4, seed:63}
];
function withShop(i, o){ var s = {}, k; for (k in SHOPS[i]) s[k] = SHOPS[i][k]; for (k in o) s[k] = o[k]; return s; }
var HLAY = {
  /* desktop: a low parade (House, Interviews) under open sky for the headline; Product work rises on the corner */
  wide:{W:1600, H:1000, gy:930, ky:984, sliver:[-20, 126, 592], plate:[16, 640, 100, 40, 'HIGH ST'],
    shops:[withShop(0, {x:126, w:466, y0:548, fH:88, bed:860, gy:930, par:522, awnD:66, lamps:3, items:1}),
           withShop(1, {x:592, w:478, y0:548, fH:88, bed:860, gy:930, par:522, awnD:66, lamps:3, items:1}),
           withShop(2, {x:1070, w:560, y0:548, fH:88, bed:860, gy:930, awnD:66, lamps:3, items:1, up:{top:176, wall:C.brick, rows:2, cols:3, chim:[1452], seed:9}})],
    lamp:[592, 446], hang:[1076, 956, 346], moon:[1240, 96, 34], smoke:[1492, 52]},
  /* phone: the same street, closer; two whole shops and the next one beginning at the edge */
  tall:{W:800, H:1730, gy:1470, ky:1692, sliver:[-20, 24, 900], plate:null,
    shops:[withShop(0, {x:24, w:380, y0:900, fH:110, bed:1330, gy:1470, par:872, awnD:88, lamps:2, items:1, k:1.12}),
           withShop(1, {x:404, w:380, y0:900, fH:110, bed:1330, gy:1470, par:872, awnD:88, lamps:2, items:1, k:1.12}),
           withShop(2, {x:784, w:380, y0:900, fH:110, bed:1330, gy:1470, par:872, awnD:88, lamps:2, items:1, k:1.12})],
    lamp:[404, 840], hang:null, moon:[690, 800, 26], smoke:null}
};
var heroEl = document.getElementById('hero'), hSvg = document.getElementById('hArt'), heroMode = null, HS = null, skyEl = null, moonEl = null;
function buildStreet(S, L, lights){
  var g = S.root;
  if (L.sliver){ fill(S, g, R(L.sliver[0], L.sliver[2], L.sliver[1] - L.sliver[0], L.gy - L.sliver[2]), C.lime); fill(S, g, R(L.sliver[0] - 6, L.sliver[2] - 6, L.sliver[1] - L.sliver[0] + 12, 16), C.stone); }
  if (L.plate) enamel(S, g, L.plate[0], L.plate[1], L.plate[2], L.plate[3], L.plate[4], 1);
  L.shops.forEach(function(o){ shop(S, g, lights, o); });
  pavement(S, g, L.W, L.gy, L.ky, L.H, 1);
  if (L.lamp) streetLamp(S, g, lights, L.lamp[0], L.lamp[1], L.gy + 30, 1);
}
function buildHero(m){
  heroMode = m;
  var L = HLAY[m];
  var S = HS = scene(hSvg, L.W, L.H);
  skyEl = flat(S.under, R(-60, -60, L.W + 120, L.H + 120), SKY[0]);
  moonEl = flat(S.under, circ(L.moon[0], L.moon[1], L.moon[2]), C.moon, {opacity:0});
  /* ambient: chimney smoke, flat puffs that drift up and thin out */
  if (L.smoke){
    var sm = el('g', {'class':'smoke'}, S.root);
    for (var i = 0; i < 3; i++) fill(S, sm, circ(L.smoke[0] + i * 14, L.smoke[1] - i * 24, 16 + i * 7), '#F7EFE0', {opacity:.75 - i * .18, style:'animation-delay:' + (-i * 5) + 's'});
  }
  var lights = el('g', {style:'mix-blend-mode:screen'}, hSvg);
  buildStreet(S, L, lights);
  if (L.hang) hangSign(S, S.root, L.hang[0], L.hang[1], L.hang[2], 1);
  S.fx.push(function(st){ skyEl.setAttribute('fill', skyAt(st.v)); moonEl.setAttribute('opacity', smooth(6, 9, st.v).toFixed(3)); });
}

/* ---------- the one number: closing time. Displays come down, awnings roll in; the signs light and stay ---------- */
var dial = document.getElementById('dial'), dialOut = document.getElementById('dialOut'), dialCap = document.getElementById('dial-cap');
var target = 0, cur = 0, raf = 0, live = true;
function hhmm(v){ var m = 17 * 60 + Math.round(v) * 30; return Math.floor(m / 60) + ':' + ('0' + m % 60).slice(-2); }
function capFor(s){
  if (s === 0) return 'Fig. 1 — 17:00. Three shops on the high street, their windows full of the day’s tabs.';
  if (s <= 3) return 'Fig. 1 — ' + hhmm(s) + '. Closing time. The window displays come down, one by one.';
  if (s <= 6) return 'Fig. 1 — ' + hhmm(s) + '. The awnings roll in. The painted signs light up.';
  if (s <= 9) return 'Fig. 1 — ' + hhmm(s) + '. The windows are bare. House, Interviews and Product work are still lit.';
  return 'Fig. 1 — ' + hhmm(s) + '. The street is dark. Every sign is lit, right where you left it.';
}
function heroState(v){ return {v:v, n:smooth(3, 10, v), lit:smooth(4.5, 6.5, v)}; }
function apply(){
  var st = heroState(cur);
  setState(HS, st);
  var sky = skyAt(cur), dark = contrast(sky, C.cream) > contrast(sky, C.ink);
  heroEl.style.setProperty('--hero-ink', dark ? C.cream : C.ink);
  document.documentElement.classList.toggle('hero-dark', dark);
  var s = Math.round(target);
  dialOut.textContent = hhmm(s);
  dial.setAttribute('aria-valuetext', hhmm(s));
  dialCap.textContent = capFor(s);
  heroArt(st.n);
}
function tick(){
  raf = 0;
  cur += (target - cur) * .08;
  if (Math.abs(target - cur) < .01) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(12, Math.max(0, Math.round(+v)));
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
setTimeout(function(){ heroEl.classList.remove('arrive'); }, reduce ? 0 : 4600);
function frame(){
  var m = heroEl.clientWidth / heroEl.clientHeight < .8 ? 'tall' : 'wide';
  if (m !== heroMode) buildHero(m);
  apply();
}
