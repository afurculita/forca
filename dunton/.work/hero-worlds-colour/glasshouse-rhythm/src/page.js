
/* ---------- the hero and the closing: one glasshouse, two moments ---------- */
var hero = document.getElementById('hero'), heroSvg = document.getElementById('heroArt'), closeSvg = document.getElementById('closeArt');
var slider = document.getElementById('dial'), out = document.getElementById('dialOut'), capTime = document.getElementById('capTime');
var heroScene = null, closeScene = null, heroPortrait = null, closeKey = '';
/* the hero is the whole end wall, redrawn only when the screen turns between wide and portrait; the closing band is cut to its own box */
function build(){
  var p = frameHero(heroSvg);
  if (p !== heroPortrait){ heroPortrait = p; heroScene = glasshouseHero(heroSvg, {seed:7, stage:'seed', portrait:p}); apply(); }
  var Q = frameClose(closeSvg);
  if (Q.key !== closeKey){ closeKey = Q.key; closeScene = glasshouse(closeSvg, {seed:7, stage:'bloom', crop:Q, noFrame:true, lift:.18}); closeScene.set(1); }
  buildDelight();
}
function hhmm(h){ var m = Math.round(h * 60), s = ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); return s; }
var cur = +slider.value, target = cur, raf = 0, live = true;
function apply(){
  if (heroScene) heroScene.set((cur - 7) / 12);
  art((cur - 7) / 12);
}
function tick(){
  raf = 0;
  cur += (target - cur) * .14;
  if (Math.abs(target - cur) < .004) cur = target;
  apply();
  if (cur !== target && live) raf = requestAnimationFrame(tick);
}
function setTarget(v, instant){
  target = Math.min(19, Math.max(7, +v));
  var t = hhmm(target); out.textContent = t; capTime.textContent = t; slider.setAttribute('aria-valuetext', t);
  if (instant || reduce) { cur = target; apply(); return; }
  if (!raf && live) raf = requestAnimationFrame(tick);
}
slider.addEventListener('input', function(){ setTarget(slider.value); });
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }
  breathing();
}).observe(hero);

/* ambient loop 3: the floor light breathes (9 s, a few percent). The basket and the leaf are CSS loops in the same hero.
   Off screen it stops; under reduced motion, or once the page is settled for a capture, it never starts. */
var breathRaf = 0, breathT0 = 0, breathLast = 0;
function breathStep(now){
  breathRaf = 0;
  if (!live || reduce || document.documentElement.classList.contains('settled')) return;
  if (now - breathLast > 40){ breathLast = now; if (heroScene) heroScene.breathe(Math.sin((now - breathT0) / 9000 * 2 * Math.PI)); }
  breathRaf = requestAnimationFrame(breathStep);
}
function breathing(){ if (!breathRaf && live && !reduce && !document.documentElement.classList.contains('settled')) { breathT0 = performance.now(); breathRaf = requestAnimationFrame(breathStep); } }
hero.addEventListener('animationend', function(e){ if (e.target.classList && e.target.classList.contains('control')) hero.classList.remove('arrive'); });

/* ---------- drop-in stills: art/glasshouse-*.jpg replace the code art for their scene ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/glasshouse-' + name + '.jpg'; });
}
function art(w){
  var a = document.getElementById('artA'), b = document.getElementById('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - w).toFixed(3); }
  else if (ART.a) a.style.opacity = 1;
  else if (ART.b) b.style.opacity = 1;
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; img.alt = ''; }
var portraitArt = matchMedia('(max-width: 760px)').matches;
Promise.all(['a', 'b', 'a-portrait', 'b-portrait'].map(probe)).then(function(r){
  ART.a = (portraitArt && r[2]) || r[0]; ART.b = (portraitArt && r[3]) || r[1];
  if (ART.a) useArt(document.getElementById('artA'), ART.a);
  if (ART.b) useArt(document.getElementById('artB'), ART.b);
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  var slot = img.getAttribute('data-slot');
  Promise.all([probe(slot), portraitArt ? probe(slot + '-portrait') : Promise.resolve(null)]).then(function(r){ var src = r[1] || r[0]; if (src) useArt(img, src); });
});

/* ---------- crops: the same real browser, at its desktop width, scaled and moved to the part that matters ---------- */
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
function placeSheets(){ placeCrops(); }
window.__placeSheet = placeSheets;
addEventListener('resize', function(){ build(); placeCrops(); });

/* ---------- section 2: if nobody touches the window for a second, it nudges once ---------- */
var nudgeOff = false;
(function(){
  var sheet = document.querySelector('.s2 .sheet'), inv = document.getElementById('invite'), touched = false, done = false, timer = 0;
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

/* ---------- the delight: wipe the misted pane, it mists again on its own ---------- */
var doorSvg = document.getElementById('doorArt'), btn = document.getElementById('delight'), cap = document.getElementById('door-cap');
var mistTimer = 0, wipe = null, wiped = false, delightScene = null, delightPortrait = null;
function setWiped(on, instant){
  wiped = on;
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  btn.textContent = on ? 'Let it mist' : 'Wipe the pane';
  wipe.style.transition = instant ? 'none' : on ? '' : 'stroke-dashoffset 6s ease-in';
  wipe.setAttribute('stroke-dashoffset', on ? 0 : 1);
  wipe.style.strokeDashoffset = on ? '0' : '1';
  cap.textContent = on ? 'Fig. 7 — 18:10, week ten. A wiped pane: the garden outside, in flower.' : 'Fig. 7 — 18:10, week ten. The garden door, misted from the inside.';
  if (instant) return;
  clearTimeout(mistTimer);
  if (on) mistTimer = setTimeout(function(){ setWiped(false); }, 9000);
}
/* the band is redrawn only when the screen turns between wide and portrait; a wiped pane stays wiped across the redraw */
function buildDelight(){
  var b = doorSvg.getBoundingClientRect(), p = b.width / Math.max(1, b.height) < 1.2;
  if (p === delightPortrait) return;
  delightPortrait = p; delightScene = drawDelight(doorSvg, p); wipe = delightScene.wipe; setWiped(wiped, true);
}
btn.addEventListener('click', function(){ setWiped(btn.getAttribute('aria-pressed') !== 'true'); });

/* ---------- ambient loops of the two bands: the light breathes through the glass (9 s, a few percent) ----------
   Off screen they stop; under reduced motion, or once the page is settled for a capture, they never start. */
function ambient(host, scene){
  var raf = 0, t0 = 0, last = 0, on = false;
  function step(now){
    raf = 0;
    if (!on || reduce || document.documentElement.classList.contains('settled')) return;
    if (now - last > 40){ last = now; var sc = scene(); if (sc) sc.breathe(Math.sin((now - t0) / 9000 * 2 * Math.PI)); }
    raf = requestAnimationFrame(step);
  }
  new IntersectionObserver(function(es){
    on = es[0].isIntersecting;
    if (on && !raf && !reduce){ t0 = performance.now(); raf = requestAnimationFrame(step); }
  }).observe(host);
}
ambient(document.getElementById('door'), function(){ return delightScene; });
ambient(document.getElementById('add'), function(){ return closeScene; });

/* ---------- draw once ---------- */
drawS2(); drawTray(); drawBud(); drawVign(); build();
if (!reduce && !document.documentElement.classList.contains('settled')){
  /* the one arrival: the sun comes up from seven to half past */
  cur = 7; apply(); setTimeout(function(){ setTarget(7.5); }, 350);
} else setTarget(7.5, true);
breathing();
placeCrops();

/* test-only hooks, for deterministic captures */
window.__hero = {
  set: function(v){ slider.value = v; setTarget(v, true); },
  settle: function(){ nudgeOff = true; if (heroScene) heroScene.breathe(0); document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); cur = target; apply(); placeSheets(); },
  wipe: function(on){ setWiped(!!on); }
};
