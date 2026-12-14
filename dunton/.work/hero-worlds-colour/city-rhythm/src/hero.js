/* ================= 1. hero: Dunton from above, and the hour ================= */
/* Two cameras on the same kind of city: wide (the copy on the paper top-left, the city down to the right) and tall
   (the copy on the paper at the top, the city below). Each district is one Project with its name on its own street. */
var HERO = {
  wide:{W:1600, H:1000, u:56, OX:1100, OY:80, xw:3, yn:-3, seed:11,
    districts:[
      {name:'Interviews', ink:'T', y0:0, xa:4, xb:15, hN:[2.2, 3.4], hS:[1, 1.7], plaza:[5.6, 13.6], label:6, fs:.95, tower:9.5, seed:101, cars:3},
      {name:'House', ink:'M', y0:7, xa:4.5, xb:21, hN:[2.4, 3.8], hS:[1, 1.8], plaza:[8, 13.4], label:8.3, fs:1.15, tower:13, seed:202, tram:1},
      {name:'Product work', ink:'Y', y0:17.2, xa:6, xb:18, hN:[2, 3.1], hS:[1, 1.6], plaza:[6.2, 15.2], label:6.6, fs:.85, tower:9.5, seed:303, cars:3}],
    river:{y0:14, y1:16.4, bridges:[9.6, 15.6], boats:2}},
  tall:{W:700, H:1520, u:36, OX:255, OY:784, xw:3, yn:-1, seed:12,
    districts:[
      {name:'Interviews', ink:'T', y0:0, xa:3.6, xb:15, hN:[2, 3.2], hS:[1, 1.6], plaza:[4.6, 12.4], label:5, fs:.95, tower:9, seed:111, cars:2},
      {name:'House', ink:'M', y0:7, xa:4.5, xb:23, hN:[2.2, 3.6], hS:[1, 1.7], plaza:[9.4, 14.8], label:9.8, fs:1.15, tower:15.5, seed:212, tram:1},
      {name:'Product work', ink:'Y', y0:17.2, xa:9, xb:22, hN:[1.8, 3], hS:[1, 1.5], plaza:[11.5, 20.2], label:11.8, fs:.85, tower:15, seed:313, cars:2}],
    river:{y0:14, y1:16.4, bridges:[10.5, 17], boats:1}}
};
var heroEl = document.getElementById('hero'), heroSvg = document.getElementById('cityHero'), heroMode = null, heroKey = '';
var HH = {sc:null, live:true};
watch(HH, heroEl);
function buildHero(){
  var m = heroEl.clientWidth / heroEl.clientHeight < .8 ? 'tall' : 'wide';
  heroMode = m;
  HH.sc = city(heroSvg, HERO[m], function(){ return zonesOf(heroSvg, document.querySelectorAll('#hero .copy > *, .topbar a'), 18); });
  apply();
}

/* ---------- the one number: the hour. Traffic swells and thins; the districts stay and light up ---------- */
var TRAFFIC = [[6, .18], [7, .5], [8.5, 1], [10.5, .62], [13, .78], [15, .6], [17.5, 1], [19.5, .5], [21.5, .16], [23, .05], [24, 0]];
var NIGHT = [[6, .6], [7, .22], [8, 0], [17, 0], [18.5, .3], [20, .74], [21.5, 1], [24, 1]];
var LIT = [[6, .55], [7, .15], [8, 0], [17.5, 0], [19, .35], [21, .8], [22.5, 1], [24, 1]];
function curve(tab, h){
  for (var i = 1; i < tab.length; i++) if (h <= tab[i][0]) { var a = tab[i - 1], b = tab[i], t = (h - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
  return tab[tab.length - 1][1];
}
function hhmm(h){ var H = Math.floor(h), M = Math.round((h - H) * 60); return (H < 10 ? '0' : '') + H + ':' + (M < 10 ? '0' : '') + M; }
var dial = document.getElementById('dial'), dialOut = document.getElementById('dialOut'), dialCap = document.getElementById('dial-cap');
var target = 8, cur = 8, raf = 0;
function capFor(h){
  var t = 'Fig. 1 — ' + hhmm(h) + '. ';
  if (h < 7) return t + 'First light. An early tram or two; the three districts wait on their streets.';
  if (h < 10.5) return t + 'Rush hour. Traffic on every street, like tabs on a busy morning.';
  if (h < 16.5) return t + 'Traffic comes and goes. House, Interviews and Product work stay on their streets.';
  if (h < 21) return t + 'The evening rush thins out. The lights come on, street by street.';
  return t + 'The traffic has gone. Every Project’s street is lit, right where you left it.';
}
function apply(){
  var n = curve(NIGHT, cur), l = curve(LIT, cur);
  heroSvg.style.setProperty('--night', n.toFixed(3));
  heroSvg.style.setProperty('--lit', l.toFixed(3));
  if (HH.sc) { HH.sc.T = curve(TRAFFIC, cur); still(HH); }
  dialOut.textContent = hhmm(target);
  dialCap.textContent = capFor(target);
  heroArt(n);
}
function tick(){
  raf = 0;
  cur += (target - cur) * .1;
  if (Math.abs(target - cur) < .01) cur = target;
  apply();
  if (cur !== target && HH.live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(24, Math.max(6, Math.round(+v * 2) / 2));
  if (instant || reduce || !HH.live) { cur = target; apply(); return; }
  apply();
  if (!raf) raf = requestAnimationFrame(tick);
}
dial.addEventListener('input', function(){ setTarget(dial.value); });
heroEl.addEventListener('animationend', function(e){ if (e.target.classList && e.target.classList.contains('base')) heroEl.classList.remove('arrive'); });
