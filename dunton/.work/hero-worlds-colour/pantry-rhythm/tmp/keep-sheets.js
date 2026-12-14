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

