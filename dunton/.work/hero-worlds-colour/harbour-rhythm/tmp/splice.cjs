const fs = require('fs');
const r1 = fs.readFileSync('../harbour/src/page.js', 'utf8').split('\n');
const p = 'src/page.js';
const r2 = fs.readFileSync(p, 'utf8').split('\n');
const iBoats = r1.findIndex(l => l.startsWith('var BOATS = [[90'));
const boatsBlock = r1.slice(iBoats, iBoats + 5).join('\n'); // BOATS (3 lines) + var boats line
if (!/^var boats = /m.test(boatsBlock)) throw new Error('boats block');
const a = r2.findIndex(l => l.startsWith('/* ================= 1. hero, 07:30'));
const b = r2.findIndex((l, i) => i > a && l.startsWith('/* ---------- the one number: the wind'));
const block = `/* ================= 1. hero, 07:30: round 1's full-screen picture, gently alive ================= */
var hero = $('hero'), paint = $('paint'), driftS = $('drift'), calmS = $('calm'), shineS = $('shine'), windyS = $('windy'), capsS = $('caps'), isles = $('isles'), boatsS = $('boats');
var heroArt = hero.querySelector(':scope > .art');
paperRect(paint, -600, -600, 2800, 2200);
/* the sky: round 2's calm morning wash with no clouds in it. The clouds are their own layer so they can drift. The headline sits on the quiet left. */
sky(paint, 1600, 600, 5, Object.assign({}, MORNING2, {clouds:null}));
sky(driftS, 1600, 600, 5, {clouds:[[.58, .3, .1, .05], [.88, .17, .1, .04], [.74, .47, .07, .03]], under:'ultra', underOp:.1, liftOp:.85});
farShore(paint, 600, C.violet, .34, [[-140, 330, 36], [250, 520, 18]]);
farShore(paint, 600, C.ultra, .16, [[-60, 240, 22]]);
seaBase(paint, 1600, 600, 1060, 9, [['teal', .64], ['viridian', .44, .22], ['ultra', .38, .58]]);
glints(shineS, 210, 604, 8, 280, 'sun');
streaks(calmS, 1600, 600, 1060, 12, 30); ripples(calmS, 1600, 600, 1060, 13, 26, .45);
wash(windyS, R(-300, 600, 2200, 600), C.ultra, .22, 'washSea'); chop(windyS, 1600, 600, 1060, 14, 240);
whitecaps(capsS, 1600, 600, 1060, 15, 64);
var harbG = el('g', {}, isles), HB = harbour(harbG, {T:ident, seed:7, bunting:true, laundry:true});

/* the loose paper boats: tabs. [x, y, scale, colour, the wind at which it leaves] */
${boatsBlock}

/* The hero ends in a wet watercolour edge: its bottom EDGE px are masked by a wobbling wash line, with a drying rim in pigment. */
function heroEdge(){
  var a = heroArt, W = Math.max(1, Math.round(a.clientWidth)), r = rng(300), pts = wobble(r, -20, W + 20, 30, 7, 46), cd = curve(pts);
  var m = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + cd + "L" + (W + 40) + " -4L-40 -4Z' fill='#000'/></svg>";
  a.style.setProperty('--em', 'url("data:image/svg+xml,' + encodeURIComponent(m) + '")');
  a.classList.add('masked');
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + EDGE); rim.setAttribute('preserveAspectRatio', 'none');
  while (rim.firstChild) rim.removeChild(rim.firstChild);
  var g = el('g', {fill:'none', stroke:C.ultra, style:'mix-blend-mode:multiply'}, rim);
  el('path', {d:cd, 'stroke-width':7, 'stroke-opacity':.32}, g);
  el('path', {d:cd, 'stroke-width':2.4, 'stroke-opacity':.55}, g);
}

/* The hero fills the screen. On a tall phone screen the town is redrawn smaller and the boats move into view (round 1). The other pictures show a fixed part of the drawing, grow sky or sea to fit their box, then get their wet edge. */
var tall = false;
function frame(){
  tall = hero.clientWidth / hero.clientHeight < .8;
  harbG.setAttribute('transform', tall ? tr(253, 300, .62) : '');
  heroEdge();
  vignette(coveBox, 202, fitVB(coveBox, [430, 250, 520, 650], .3, .8), C.ochre, C.ultra);
  var duskTall = duskBox.clientWidth / Math.max(1, duskBox.clientHeight) < 2;
  vignette(duskBox, 203, fitVB(duskBox, duskTall ? [470, 160, 1060, 800] : [300, 150, 1450, 700], .85, .6, [-270, 2000]), C.ultra, C.prussian);
  apply();
}

`;
r2.splice(a, b - a, ...block.split('\n'));
let s = r2.join('\n');
const rep = (from, to) => { if (!s.includes(from)) throw new Error('missing: ' + from); s = s.replace(from, to); };
rep("    var bx = b.x, by = b.y, s = b.s;\n", "    var bx = tall ? 590 + b.x / 1600 * 420 : b.x, by = tall ? 812 + (b.y - 640) / 340 * 150 : b.y, s = (tall ? .62 : 1) * b.s;\n");
rep("  HB.wind.forEach(function(f){ f(w); });\n  art(w);", "  windApply(w);\n  art(w);");
// ambient loop + observer
rep("new IntersectionObserver(function(es){\n  live = es[0].isIntersecting;\n  hero.classList.toggle('paused', !live);\n  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); }\n}).observe(hero);",
`/* ambient loop 3: the bunting and the washing stir in a light breath of air. It rides on top of the wind dial: the flags
   get the dial's wind plus a small slow gust that fades as the dial goes up. Paused off screen, off under reduced motion. */
var breath = 0, ambRaf = 0, ambT = 0, ambOff = false;
function windApply(w){ var e = w + breath * (1 - w); HB.wind.forEach(function(f){ f(e); }); }
function ambient(ts){
  ambRaf = 0;
  if (!live || reduce || ambOff) return;
  ambRaf = requestAnimationFrame(ambient);
  if (ts - ambT < 40) return;
  ambT = ts;
  breath = .07 * (1 + Math.sin(ts / 1900)) * (.65 + .35 * Math.sin(ts / 5300 + 1));
  windApply(cur);
}
function ambientStop(){ if (ambRaf) cancelAnimationFrame(ambRaf); ambRaf = 0; }
new IntersectionObserver(function(es){
  live = es[0].isIntersecting;
  hero.classList.toggle('paused', !live);
  if (!live) { if (raf) cancelAnimationFrame(raf); raf = 0; cur = target; apply(); ambientStop(); }
  else if (!ambRaf && !reduce && !ambOff) ambRaf = requestAnimationFrame(ambient);
}).observe(hero);`);
rep("settle:function(){ nudgeOff = true;", "settle:function(){ nudgeOff = true; ambOff = true; ambientStop(); breath = 0;");
fs.writeFileSync(p, s);
console.log('ok');
