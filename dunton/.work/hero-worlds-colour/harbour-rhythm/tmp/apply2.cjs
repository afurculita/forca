const fs = require('fs'), path = require('path');
const S = p => path.join(__dirname, '..', 'src', p);
function cut(txt, from, to, repl){
  const a = txt.indexOf(from), b = txt.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error('marker missing: ' + from + ' / ' + to);
  return txt.slice(0, a) + repl + txt.slice(b);
}
function sub(txt, from, to){ if (txt.indexOf(from) < 0) throw new Error('missing: ' + from); return txt.replace(from, () => to); }
let js = fs.readFileSync(S('page.js'), 'utf8');

/* drop-in probes: full file names */
js = sub(js, "i.src = 'art/harbour-fullhero-' + name + '.jpg'; });", "i.src = 'art/' + name + '.jpg'; });");
js = sub(js, "Promise.all(['a','b','a-portrait','b-portrait'].map(probe))", "Promise.all(['a','b','a-portrait','b-portrait'].map(function(n){ return probe('harbour-fullhero-' + n); }))");
js = sub(js, "/* ---------- drop-in stills: art/harbour-fullhero-*.jpg replace the code art for their picture ---------- */", "/* ---------- drop-in stills: art/harbour-fullhero-*.jpg (hero), art/harbour-delight.jpg, art/harbour-close.jpg replace the code art for their picture ---------- */");

/* frame(): fit and edge the two bands */
js = cut(js, "  vignette(coveBox, 202,", "  apply();\n}", `  var coveNarrow = coveBox.clientWidth / Math.max(1, coveBox.clientHeight) < .9;
  fitVB(coveBox, coveNarrow ? [420, -110, 450, 1030] : [-80, 150, 976, 640], coveNarrow ? .5 : .3, .55, [-290, 1890]);
  bandEdge(coveBox, 202, C.ultra, C.ultra);
  var duskNarrow = duskBox.clientWidth / Math.max(1, duskBox.clientHeight) < .9;
  fitVB(duskBox, duskNarrow ? [420, -20, 470, 940] : [-118, 110, 1360, 740], duskNarrow ? .5 : .3, .55, [-290, 2090]);
  bandEdge(duskBox, 203, C.ultra, C.violet);
`);

/* section 4 */
js = cut(js, "/* ================= 4. the delight", "/* ================= 6. closing", `/* ================= 4. the delight, 18:10: a full-bleed band, the lighthouse large at golden hour ================= */
var cove = $('cove'), coveArt = $('coveArt'), beamS = $('beam'), coveBox = coveArt.parentElement, COVE;
(function(){
  var s = coveArt, hz = 600;
  paperRect(s, -600, -600, 2800, 2200);
  sky(s, 1600, hz, 31, GOLDEN2);
  body(s, circ(700, 360, 46), mix(C.sun, C.cream, .3)); wash(s, circ(700, 360, 46), C.sun, .9, 'washS', 5);
  farShore(s, hz, C.violet, .3, [[-120, 520, 30]]);
  seaBase(s, 1600, hz, 1060, 33, [['teal', .4], ['ochre', .16, 0], ['viridian', .3, .3], ['ultra', .34, .62]]);
  streaks(s, 1600, hz, 1060, 34, 20, C.cream, .6);
  glints($('coveShine'), 700, hz + 4, 9, 300, 'sun');
  COVE = harbour(el('g', {}, $('coveTown')), {T:GOLD, seed:23, rows:2});
  COVE.wind.forEach(function(f){ f(.12); });
})();

`);

/* section 6 */
js = cut(js, "/* ================= 6. closing", "/* ================= street-scale painting", `/* ================= 6. closing, 20:40: a full-bleed band, the end state: the same town lit, the paper boats gone ================= */
var duskBox = $('closeArt').parentElement;
(function(){
  var s = $('closeArt');
  paperRect(s, -600, -600, 2800, 2200);
  sky(s, 2000, 600, 61, Object.assign({}, DUSK2, {clouds:null})); /* painted 2000 wide (-300 to 2300), so the wide band never reaches bare paper */
  sky($('closeDrift'), 2000, 600, 62, {clouds:[[.1, .8, .1, .03], [.54, .36, .1, .03]], under:'violet', underOp:.22, liftOp:.4, cloudCol:'#B9C0E8'});
  farShore(s, 600, C.violet, .34, [[-140, 360, 30], [240, 560, 16]]);
  seaBase(s, 2000, 600, 1000, 63, [['ultra', .4], ['violet', .1, .05], ['prussian', .26, .45]]);
  streaks(s, 2000, 600, 1000, 64, 22, C.cer, .4);
  var H = harbour(el('g', {}, $('closeTown')), {T:toneT('#4A5A98', .24), seed:7, lit:.64, lamp:true, rows:3, beams:[[165, 1700, .5]]});
  H.wind.forEach(function(f){ f(0); });
})();

`);

/* wet edges for a band: the first and last EDGE px of the art are masked by a wobbling wash line, with a drying rim in pigment */
js = sub(js, "/* ---------- sheets: a quick ink frame", `/* An art band's top and bottom edges: the first and last EDGE px of its picture are cut by a wobbling wash line, each with a drying rim in pigment. */
function bandEdge(a, seed, topCol, botCol){
  var W = Math.max(1, Math.round(a.clientWidth)), H = Math.max(1, Math.round(a.clientHeight)), r = rng(seed);
  var topD = curve(wobble(r, -20, W + 20, 28, 7, 46)), botD = curve(wobble(r, -20, W + 20, 28, 7, 46));
  function mask(d){ return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 " + W + " " + EDGE + "' preserveAspectRatio='none'><path d='" + d + "' fill='#000'/></svg>") + '")'; }
  a.style.setProperty('--emt', mask(topD + 'L' + (W + 40) + ' ' + (EDGE + 4) + 'L-40 ' + (EDGE + 4) + 'Z'));
  a.style.setProperty('--emb', mask(botD + 'L' + (W + 40) + ' -4L-40 -4Z'));
  var rim = a.querySelector(':scope > svg.rim');
  if (!rim) { rim = el('svg', {class:'rim', 'aria-hidden':'true'}); a.insertBefore(rim, a.querySelector(':scope > .paper')); }
  rim.setAttribute('viewBox', '0 0 ' + W + ' ' + H); rim.setAttribute('preserveAspectRatio', 'none');
  while (rim.firstChild) rim.removeChild(rim.firstChild);
  [[topD, 0, topCol], [botD, H - EDGE, botCol]].forEach(function(e){
    var g = el('g', {fill:'none', stroke:e[2], style:'mix-blend-mode:multiply', transform:'translate(0 ' + e[1] + ')'}, rim);
    el('path', {d:e[0], 'stroke-width':18, 'stroke-opacity':.14}, g);
    el('path', {d:e[0], 'stroke-width':7, 'stroke-opacity':.32}, g);
    el('path', {d:e[0], 'stroke-width':2.4, 'stroke-opacity':.6}, g);
  });
}

/* ---------- sheets: a quick ink frame`);

/* resize observer + pause bands */
js = sub(js, "querySelectorAll('#hero,#real-thing,#faq,#add,.win')", "querySelectorAll('#hero,#real-thing,#faq,#cove,#add,.win')");
js = sub(js, "/* ---------- section 2: if nobody touches", `/* ---------- the art bands' one slow loop each runs only while the band is on screen ---------- */
[cove, $('add')].forEach(function(b){
  new IntersectionObserver(function(es){ b.classList.toggle('paused', !es[0].isIntersecting); }).observe(b);
});

/* ---------- section 2: if nobody touches`);
fs.writeFileSync(S('page.js'), js);

/* head.html */
let hd = fs.readFileSync(S('head.html'), 'utf8');
hd = sub(hd, 'Dunton — Harbour, full hero', 'Dunton — Harbour, rhythm');
hd = cut(hd, '  Dunton homepage, colour round 3', '<link rel="preconnect" href="https://fonts.googleapis.com">', `  Dunton homepage, colour round 4 (rhythm): HARBOUR.
  An island harbour town in saturated watercolour and ink nib on cold-press paper, drawn in code (SVG) and seeded, so it
  is the same on every load. The scroll moves through one day: 07:30 morning to 20:40 dusk.
  The page alternates. Hero (art): the full-screen harbour, gently alive. Real thing and features (calm): cream ground,
  the product leads, three small spot drawings. Delight (art): a full-bleed band, the lighthouse large at golden hour,
  title on the open sky, one slow loop (the sun's glints breathe). Questions (plane): one deep navy plane. Closing (art):
  a full-bleed band, the end state at dusk with the lamps lit, one slow loop (clouds drift). Each band ends in a wet
  watercolour edge. All loops pause off screen and stop under reduced motion.

  Drop-in slots: each picture first tries art/<name>.jpg and shows it instead of the code art.
  (The probes' ERR_FILE_NOT_FOUND messages are expected.)
    harbour-fullhero-a           hero, 07:30, calm water (full screen) ............. 2400 x 1500
    harbour-fullhero-b           hero, 07:30, full wind (cross-fades) .............. 2400 x 1500
    harbour-fullhero-a-portrait  hero calm, phone framing .......................... 1200 x 2600
    harbour-fullhero-b-portrait  hero wind, phone framing .......................... 1200 x 2600
    harbour-delight              18:10, the lighthouse band (full bleed) ........... 2880 x 1900  (the lamp beam stays code-drawn)
    harbour-close                20:40, the dusk band (full bleed) ................. 2880 x 1560
-->
`);
fs.writeFileSync(S('head.html'), hd);
