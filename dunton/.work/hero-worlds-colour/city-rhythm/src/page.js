
/* ---------- drop-in stills: art/city-*.jpg replace the code art for their scene ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/city-' + name + '.jpg'; });
}
function heroArt(n){
  var a = document.getElementById('artA'), b = document.getElementById('artB');
  if (ART.a && ART.b) { b.style.opacity = 1; a.style.opacity = (1 - n).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - n).toFixed(3);
  else if (ART.b) b.style.opacity = n.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
Promise.all(['a', 'b'].map(probe)).then(function(r){
  ART.a = r[0]; ART.b = r[1];
  if (ART.a) useArt(document.getElementById('artA'), ART.a);
  if (ART.b) useArt(document.getElementById('artB'), ART.b);
  if (ART.a || ART.b) heroEl.querySelector('.art').classList.add('has-art');
  apply();
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); (img.closest('.art') || img.parentNode).classList.add('has-art'); });
});

/* ---------- crops: the same real browser, at its desktop width, scaled and moved to the part that matters ---------- */
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
window.__placeSheet = placeCrops;

/* ---------- build every print; rebuild when the size changes (the blocks keep clear of the text) ---------- */
function buildAll(){ buildHero(); buildPrint(); buildClose(); setPrinted(printed, true); }
var resizeT = 0, lastW = innerWidth;
addEventListener('resize', function(){
  placeCrops();
  if (innerWidth === lastW && heroMode === (heroEl.clientWidth / heroEl.clientHeight < .8 ? 'tall' : 'wide')) return;
  lastW = innerWidth; clearTimeout(resizeT); resizeT = setTimeout(buildAll, 180);
});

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

/* ---------- the delight: print the next street, pink drum then blue, or go back to the yellow proof ---------- */
var printed = false, btn = document.getElementById('delight'), printCap = document.getElementById('print-cap');
function setPrinted(on, quiet){
  printed = on;
  btn.setAttribute('aria-pressed', String(on));
  printSec.classList.toggle('printed', on);
  if (quiet) printSec.classList.add('instant');
  btn.textContent = on ? 'Back to the proof' : 'Print it';
  printCap.textContent = on ? 'Fig. 7 — Printed. Yellow, then pink, then blue: the new street keeps its name.' : 'Fig. 7 — 17:50. A new street, with only the yellow drum on the paper.';
  if (quiet) requestAnimationFrame(function(){ requestAnimationFrame(function(){ printSec.classList.remove('instant'); }); });
}
btn.addEventListener('click', function(){ setPrinted(!printed); });

/* test-only hooks, for deterministic captures */
window.__hero = {
  set: function(v){ dial.value = v; setTarget(v, true); },
  settle: function(){ nudgeOff = true; frozen = true; document.documentElement.classList.add('settled'); heroEl.classList.remove('arrive'); cur = target; apply(); HOLDERS.forEach(function(h){ if (h.sc) place(h.sc, STILL_T); }); placeCrops(); }
};

buildAll(); placeCrops();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ placeCrops(); buildAll(); });
