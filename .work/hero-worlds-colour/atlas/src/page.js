
/* ---------- drop-in stills: art/atlas-*.jpg replace the code art for their scene ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/atlas-' + name + '.jpg'; });
}
function heroArt(w){
  var a = document.getElementById('artA'), b = document.getElementById('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - w).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - w).toFixed(3);
  else if (ART.b) b.style.opacity = w.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
var portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
Promise.all(['a', 'b', 'a-portrait', 'b-portrait'].map(probe)).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt(document.getElementById('artA'), ART.a);
  if (ART.b) useArt(document.getElementById('artB'), ART.b);
  if (ART.a && ART.b) heroEl.querySelector('.art').classList.add('has-art');
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ---------- crops: the same real browser, at its desktop width, scaled and moved to the part that matters ---------- */
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
function placeSheets(){ placeCrops(); buildFeat(); }
window.__placeSheet = placeSheets;
var resizeT = 0;
addEventListener('resize', function(){ frame(); placeCrops(); clearTimeout(resizeT); resizeT = setTimeout(buildFeat, 200); });

/* ---------- the real window: if nobody touches it for a second, it nudges once ---------- */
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

/* ---------- the delight: ink the pencilled road, or leave it in pencil ---------- */
(function(){
  var btn = document.getElementById('delight'), sec = document.getElementById('pencil'), cap = document.getElementById('pen-cap');
  btn.addEventListener('click', function(){
    var on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(on));
    sec.classList.toggle('inked', on);
    btn.textContent = on ? 'Back to pencil' : 'Ink it in';
    cap.textContent = on ? 'Fig. 7 — Inked. The road to the far hill stays on the map.' : 'Fig. 7 — 17:50. A road to the far hill, still in pencil.';
  });
})();

/* test-only hooks, for deterministic captures */
window.__hero = {
  set: function(v){ dial.value = v; setTarget(v, true); },
  settle: function(){ nudgeOff = true; document.documentElement.classList.add('settled'); heroEl.classList.remove('arrive'); cur = target; apply(); placeSheets(); }
};

frame(); placeSheets();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ featW = 0; buildFeat(); });
