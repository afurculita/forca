/* ---------- the paper: a soft tooth under every drawing ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.6' numOctaves='3' seed='4' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='1.6' result='l'><feDistantLight azimuth='225' elevation='60'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.34' intercept='.7'/><feFuncG type='linear' slope='.34' intercept='.69'/><feFuncB type='linear' slope='.34' intercept='.67'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.documentElement.style.setProperty('--paper-tile', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

function $(s, c){ return (c || document).querySelector(s); }
var hero = $('#hero'), heroBack = $('#heroBack'), heroFront = $('#heroFront'), heroSmoke = $('#heroSmoke'), heroCloud = $('#heroCloud'), heroGlow = $('#heroGlow'), copy = $('.copy', hero), control = $('.control', hero);
var backRoot = heroBackDraw(heroBack), front = heroFrontDraw(heroFront);
heroSmokeDraw(heroSmoke); heroSkyDraw(heroCloud); heroGlowDraw(heroGlow);
var facLive = front.live;

/* ---------- framing: wide screens see the street and the house, portrait screens the house under the words ---------- */
function frameHero(){
  var b = hero.getBoundingClientRect(), a = b.width / Math.max(1, b.height), vb, par;
  if (a >= 1.45 && b.width > 860){ vb = '0 0 1600 1000'; par = 'xMaxYMax slice'; }
  else {
    var cb = copy.getBoundingClientRect(), ct = control.getBoundingClientRect();
    var top = cb.bottom - b.top + 18, bottom = ct.top - b.top + 6;
    var sc = Math.min((b.width - 20) / 740, Math.max(120, bottom - top) / 870);
    var vw = b.width / sc, vh = b.height / sc, y0 = 940 - bottom / sc;
    vb = fx(1200 - vw / 2) + ' ' + fx(y0) + ' ' + fx(vw) + ' ' + fx(vh); par = 'xMidYMid meet';
  }
  [heroBack, heroCloud, heroFront, heroGlow, heroSmoke].forEach(function(s){ s.setAttribute('viewBox', vb); s.setAttribute('preserveAspectRatio', par); });
}

/* ---------- baking: pencil filters are slow to repaint, so the hero's two drawings become bitmaps once ---------- */
var DEFS = new XMLSerializer().serializeToString(document.querySelector('svg defs'));
function ser(nodes){ var x = new XMLSerializer(); return Array.prototype.map.call(nodes, function(n){ return x.serializeToString(n); }).join(''); }
function raster(markup, x, y, w, h, pw, ph){
  return new Promise(function(done){
    var src = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [x, y, w, h].map(fx).join(' ') + '" width="' + pw + '" height="' + ph + '" preserveAspectRatio="none">' + DEFS + markup + '</svg>';
    var url = URL.createObjectURL(new Blob([src], {type:'image/svg+xml'})), im = new Image();
    im.onload = function(){
      var c = document.createElement('canvas'); c.width = pw; c.height = ph;
      c.getContext('2d').drawImage(im, 0, 0, pw, ph); URL.revokeObjectURL(url);
      try { c.toBlob(function(bl){ done(bl ? URL.createObjectURL(bl) : null); }); } catch (e) { done(null); }
    };
    im.onerror = function(){ URL.revokeObjectURL(url); done(null); };
    im.src = url;
  });
}
function visible(svg){
  var box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, par = svg.getAttribute('preserveAspectRatio') || 'xMidYMid meet';
  if (!box.width || !vb || !vb.width) return null;
  var sc = (/slice/.test(par) ? Math.max : Math.min)(box.width / vb.width, box.height / vb.height), w = box.width / sc, h = box.height / sc;
  var ax = /xMin/.test(par) ? 0 : /xMax/.test(par) ? 1 : .5, ay = /YMin/.test(par) ? 0 : /YMax/.test(par) ? 1 : .5, dpr = Math.min(2, devicePixelRatio || 1);
  return {x:vb.x + (vb.width - w) * ax, y:vb.y + (vb.height - h) * ay, w:w, h:h, pw:Math.round(box.width * dpr), ph:Math.round(box.height * dpr), sc:sc, dpr:dpr};
}
var bk = {token:0, back:null, fac:null};
function unbake(){
  if (bk.back){ bk.back.remove(); bk.back = null; } backRoot.style.display = '';
  if (bk.fac){ bk.fac.remove(); bk.fac = null; } facLive.style.display = '';
}
function bake(){
  var v = visible(heroBack); if (!v) return Promise.resolve();
  var tok = ++bk.token;
  var a = raster(ser(heroBack.querySelectorAll(':scope > defs')) + ser(backRoot.childNodes), v.x, v.y, v.w, v.h, v.pw, v.ph).then(function(url){
    if (!url || tok !== bk.token) return;
    bk.back = el('image', {href:url, x:fx(v.x), y:fx(v.y), width:fx(v.w), height:fx(v.h), preserveAspectRatio:'none'}, heroBack);
    heroBack.insertBefore(bk.back, backRoot); backRoot.style.display = 'none';
  });
  var k = Math.max(.8, Math.min(2.4, v.sc * v.dpr)), fx0 = 850, fy0 = 60, fw = 700, fh = 650;
  var b = raster(ser(facLive.childNodes), fx0, fy0, fw, fh, Math.round(fw * k), Math.round(fh * k)).then(function(url){
    if (!url || tok !== bk.token) return;
    bk.fac = el('image', {href:url, x:fx0, y:fy0, width:fw, height:fh, preserveAspectRatio:'none'}, front.fac);
    facLive.style.display = 'none';
  });
  return Promise.all([a, b]);
}

/* ---------- the cut: one control, one number ---------- */
var dial = $('#dial'), out = $('#dialOut'), cap = $('#dial-cap'), SETTLE = .7, cur = 0, tween = 0;
function words(t){
  return t < .03 ? 'Fig. 1 — 07:30. The street front. Every window is lit, like a tab.'
       : t < .5 ? 'Fig. 1 — 07:30. The front comes away from the roof down. Behind the windows, the rooms.'
       : t < .97 ? 'Fig. 1 — 07:30. Floor by floor the House Project opens: the desk under the roof, the Projects room, the hall.'
       : 'Fig. 1 — 07:30. The front is gone. The windows were only views; the rooms are the work.';
}
function setCut(t){
  cur = t; front.set(t);
  out.textContent = t.toFixed(2);
  dial.setAttribute('aria-valuetext', t.toFixed(2) + (t < .03 ? ', the street front' : t > .97 ? ', the house open' : ', the house part open'));
  cap.textContent = words(t);
  art(t);
}
dial.addEventListener('input', function(){ cancelAnimationFrame(tween); tween = 0; setCut(+dial.value); });
function arrive(){
  if (reduce){ dial.value = SETTLE; setCut(SETTLE); return; }
  var t0 = performance.now() + 500, dur = 2600;
  tween = requestAnimationFrame(function step(now){
    var p = Math.min(1, Math.max(0, (now - t0) / dur)), v = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, t = Math.round(v * SETTLE * 100) / 100;
    dial.value = t; setCut(t);
    if (p < 1 && tween) tween = requestAnimationFrame(step); else tween = 0;
  });
}
control.addEventListener('animationend', function(){ hero.classList.remove('arrive'); });
new IntersectionObserver(function(es){ hero.classList.toggle('paused', !es[0].isIntersecting); }).observe(hero);

/* ---------- drop-in stills: art/cutaway-*.jpg replace the code art for their scene ---------- */
var ART = {};
function probe(name){
  return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i.src); }; i.onerror = function(){ res(null); }; i.src = 'art/cutaway-' + name + '.jpg'; });
}
function art(t){
  var a = $('#artA'), b = $('#artB');
  if (ART.a && ART.b){ b.style.opacity = 1; a.style.opacity = (1 - t).toFixed(3); }
  else if (ART.a) a.style.opacity = (1 - t).toFixed(3);
  else if (ART.b) b.style.opacity = t.toFixed(3);
}
function useArt(img, src){ img.src = src; img.classList.add('on'); img.style.opacity = 1; }
var portrait = matchMedia('(max-aspect-ratio: 4/5)').matches;
Promise.all(['a', 'b', 'a-portrait', 'b-portrait'].map(probe)).then(function(r){
  ART.a = (portrait && r[2]) || r[0]; ART.b = (portrait && r[3]) || r[1];
  if (ART.a) useArt($('#artA'), ART.a);
  if (ART.b) useArt($('#artB'), ART.b);
  if (ART.a && ART.b) hero.querySelector('.art').classList.add('has-art');
  art(cur);
});
document.querySelectorAll('img[data-slot]').forEach(function(img){
  probe(img.getAttribute('data-slot')).then(function(src){ if (!src) return; useArt(img, src); img.closest('.art').classList.add('has-art'); });
});

/* ---------- paper sheets: a quick ink frame, corners overshooting ---------- */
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
/* crops: the same real browser, at its desktop width, scaled and moved to the part that matters */
function placeCrops(){
  document.querySelectorAll('.crop').forEach(function(c){
    var r = c.getAttribute('data-r').split(',').map(Number), s = c.clientWidth / r[2];
    c.style.height = fx(r[3] * s) + 'px';
    c.querySelector('iframe').style.transform = 'translate(' + fx(-r[0] * s) + 'px,' + fx(-r[1] * s) + 'px) scale(' + s.toFixed(4) + ')';
  });
}
function placeSheets(){ placeCrops(); document.querySelectorAll('.sheet').forEach(inkFrame); }

/* ---------- the small drawings below the hero: each drawn at its own pixel size, then baked ---------- */
function rel(n, s){ var a = n.getBoundingClientRect(), b = s.getBoundingClientRect(); return {x:a.left - b.left, y:a.top - b.top, w:a.width, h:a.height}; }
var ROOMS = [
  {s:'#real-thing', a:'#s2art', seed:41, draw:drawDesk, q:function(s){ return {sheet:rel($('#deskSheet', s), s)}; }},
  {s:'#spotCabinet', a:'svg', seed:43, draw:drawCabinet},
  {s:'#spotTrays', a:'svg', seed:47, draw:drawTrays},
  {s:'#spotDrawer', a:'svg', seed:49, draw:drawDrawer},
  {s:'#porch', a:'#porchArt', seed:51, draw:function(D, q){ drawPorch(D, q, $('#porchLight')); }, q:function(s){ return {find:rel($('.find', s), s)}; }},
  {s:'#add', a:'#closeArt', seed:55, draw:drawClose, q:function(s){ var t = rel($('#close-title', s), s), a = rel($('.acts', s), s); return {find:{x:t.x, y:t.y, w:t.w, h:a.y + a.h - t.y}}; }}
];
function render(R, force){
  var s = $(R.s), svg = $(R.a, s), W = s.clientWidth, H = s.clientHeight, key = W + 'x' + H + (R.q ? JSON.stringify(R.q(s)) : '');
  if (!W || !H || (!force && R.key === key)) return;
  R.key = key;
  var D = Room(svg, W, H, R.seed);
  R.draw(D, R.q ? R.q(s) : {});
  bakeRoom(R, svg, D.root, W, H);
}
/* each finished floor becomes one bitmap, one after another, so scrolling never re-runs the pencil */
var chain = Promise.resolve();
function bakeRoom(R, svg, root, W, H){
  var tok = R.tok = (R.tok || 0) + 1, dpr = Math.min(2, devicePixelRatio || 1);
  chain = chain.then(function(){
    if (tok !== R.tok) return;
    return raster(ser(root.childNodes), 0, 0, W, H, Math.round(W * dpr), Math.round(H * dpr)).then(function(url){
      if (!url || tok !== R.tok || !root.isConnected){ if (url) URL.revokeObjectURL(url); return; }
      if (R.url) URL.revokeObjectURL(R.url);
      R.url = url;
      el('image', {href:url, x:0, y:0, width:W, height:H, preserveAspectRatio:'none'}, svg);
      root.style.display = 'none';
    });
  });
}
function renderAll(force){ ROOMS.forEach(function(R, i){ setTimeout(function(){ render(R, force); }, i * 16); }); }
var roomTimer = 0;
if ('ResizeObserver' in window){
  var ro = new ResizeObserver(function(){ placeSheets(); clearTimeout(roomTimer); roomTimer = setTimeout(function(){ renderAll(false); }, 160); });
  ROOMS.forEach(function(R){ ro.observe($(R.s)); });
  document.querySelectorAll('.sheet').forEach(function(s){ ro.observe(s); });
}
window.__placeSheet = placeSheets;

/* ---------- section 2: if nobody touches the window for a second, it nudges once ---------- */
var nudgeOff = false;
(function(){
  var sheet = $('#deskSheet'), inv = $('#invite'), touched = false, done = false, timer = 0;
  function touch(){ touched = true; clearTimeout(timer); }
  ['pointerenter', 'pointerdown', 'focusin'].forEach(function(ev){ sheet.addEventListener(ev, touch); });
  addEventListener('blur', function(){ if (document.activeElement && document.activeElement.id === 'real') touch(); });
  new IntersectionObserver(function(es){
    if (!es[0].isIntersecting){ clearTimeout(timer); return; }
    if (done || touched || nudgeOff) return;
    timer = setTimeout(function(){
      if (touched || done || nudgeOff) return;
      done = true; inv.classList.add('lit');
      if (!reduce) sheet.classList.add('nudge');
    }, 1100);
  }, {threshold:.4}).observe(sheet);
  sheet.addEventListener('animationend', function(e){ if (e.animationName === 'nudge') sheet.classList.remove('nudge'); });
})();

/* ---------- the two art bands pause their one slow loop when off screen ---------- */
new IntersectionObserver(function(es){ es.forEach(function(e){ e.target.classList.toggle('paused', !e.isIntersecting); }); }).observe($('#porch'));

/* ---------- the hidden delight: the porch light ---------- */
(function(){
  var porch = $('#porch'), btn = $('#delight'), pcap = $('#porch-cap');
  btn.addEventListener('click', function(){
    var on = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', on);
    porch.classList.toggle('lit', on);
    pcap.textContent = on ? 'Fig. 7 — 18:10, dusk. The porch light is on. It stays on until you come back.' : 'Fig. 7 — 18:10, dusk. The front step. The porch light is off.';
  });
})();

/* ---------- start ---------- */
var bakeTimer = 0;
addEventListener('resize', function(){
  unbake(); frameHero(); placeSheets();
  clearTimeout(bakeTimer); bakeTimer = setTimeout(bake, 300);
});
frameHero(); placeSheets(); setCut(0); arrive();
setTimeout(bake, 60);
renderAll(true);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ placeSheets(); unbake(); frameHero(); bake(); renderAll(true); });

/* test-only hooks, for deterministic captures */
window.__hero = {
  set:function(v){ cancelAnimationFrame(tween); tween = 0; dial.value = v; setCut(v); },
  settle:function(){ nudgeOff = true; cancelAnimationFrame(tween); tween = 0; document.documentElement.classList.add('settled'); hero.classList.remove('arrive'); dial.value = SETTLE; setCut(SETTLE); placeSheets(); }
};
