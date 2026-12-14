/* ================= below the hero: the product leads; one small object beside the window, three spot drawings ================= */
/* ---------- 2. the real thing: the tram that stops at the window ---------- */
(function(){
  var s = document.getElementById('tramArt'), P = iso(40, 100, 112);
  el('path', {d:quad(P, -2.6, -.9, 2.6, .9, 0), fill:fills('T', INK.paper).tint}, s);
  el('path', {d:seg(P, [-2.6, -.25, 0], [2.6, -.25, 0]) + seg(P, [-2.6, .25, 0], [2.6, .25, 0]), stroke:INK.B, 'stroke-width':1.6}, s);
  tram(s, P, 0, INK.M);
})();

/* ---------- the three spots: drawn straight on the cream, a halftone plot under each, no frame ---------- */
function spot(id, P, ink, draw){ var s = document.getElementById(id); draw(s, P, fills(ink, INK.paper)); }
spot('sc1', iso(28, 200, 96), 'M', function(s, P, F){ /* No. 01: House Street at noon */
  el('path', {d:quad(P, 0, 0, 7.2, 5.2, 0), fill:F.tint}, s);
  el('path', {d:quad(P, 0, 2.2, 7.2, 3.8, 0), fill:INK.paper}, s);
  streetName(s, P, 1.1, 3.4, 'HOUSE', 1.05, INK.M);
  [{x:.3, y:.2, w:2.2, d:1.8, h:2.4}, {x:2.9, y:.2, w:1.9, d:1.8, h:3.3, top:1}, {x:5.2, y:.2, w:1.8, d:1.8, h:1.9}, {x:.2, y:4, w:2, d:1.1, h:1}].forEach(function(b, i){
    b.F = F; b.day = true; b.seed = 600 + i; block(s, P, b, INK.paper);
  });
  var g = el('g', {}, s); car(g, P, 3.25, INK.T); g.setAttribute('transform', 'translate(' + fx(3.2 * P.cu) + ' ' + fx(3.2 * P.su) + ')');
});
spot('sc3', iso(30, 190, 70), 'T', function(s, P, F){ /* No. 03: the crossing. Steward shows amber; the car waits for your green */
  el('path', {d:quad(P, 0, 0, 7, 5, 0), fill:F.tint}, s);
  el('path', {d:quad(P, -.2, 1.8, 7.2, 3.6, 0), fill:INK.paper}, s);
  var z = ''; for (var x = 3.4; x < 4.9; x += .36) z += quad(P, x, 1.95, x + .2, 3.45, 0);
  el('path', {d:z, fill:INK.B}, s);
  block(s, P, {x:.4, y:.1, w:2.4, d:1.5, h:1.6, F:F, day:true, seed:620}, INK.paper);
  block(s, P, {x:5.2, y:.1, w:1.7, d:1.5, h:2.3, F:F, day:true, seed:621}, INK.paper);
  var g = el('g', {}, s); car(g, P, 3.05, INK.C); g.setAttribute('transform', 'translate(' + fx(2.2 * P.cu) + ' ' + fx(2.2 * P.su) + ')');
  /* the signal on the near kerb: pink, amber lit, teal */
  el('path', {d:seg(P, [5.1, 3.85, 0], [5.1, 3.85, 2.1]), stroke:INK.B, 'stroke-width':3, 'stroke-linecap':'round'}, s);
  vbox(s, P, 4.85, 3.7, .5, .3, 1.05, 2.05, INK.B, INK.B, mul(INK.B, '#AEB8E2'));
  [[INK.M, 2.85, .45], [INK.Y, 2.5, 1], [INK.T, 2.15, .45]].forEach(function(l){ var c = P(5.1, 4, l[1]); el('circle', {cx:fx(c[0]), cy:fx(c[1]), r:4.6, fill:l[0], opacity:l[2]}, s); });
});
spot('sc4', iso(30, 200, 110), 'B', function(s, P){ /* No. 04: the print shop. A stack of plain sheets, a receipt on top */
  el('path', {d:quad(P, -.4, -.4, 6.4, 4.4, 0), fill:pat(6, 1.3, null, INK.B, 30)}, s);
  var inks = [INK.M, INK.T, INK.Y, INK.B, INK.paper, INK.paper], z = 0;
  inks.forEach(function(c, i){
    var dx = (i % 2 ? .12 : -.08), sd = c === INK.paper ? mul(INK.paper, '#D5DAF0') : c;
    vbox(s, P, .6 + dx, .5 - dx, 4.4, 3, .16, z, c === INK.paper ? INK.paper : pat(5.4, 1.95, INK.paper, c, ANG.M), sd, mul(sd, '#AEB8E2'));
    z += .2;
  });
  /* a receipt slip, and a registration mark printed in blue */
  vbox(s, P, 1.5, 1.1, 2.2, 1.1, .05, z, INK.paper, mul(INK.paper, '#D5DAF0'), mul(INK.paper, '#B9C1E6'));
  var ln = ''; for (var k = 0; k < 4; k++) ln += seg(P, [1.75, 1.3 + k * .22, z + .05], [k === 3 ? 2.6 : 3.45, 1.3 + k * .22, z + .05]);
  el('path', {d:ln, stroke:INK.B, 'stroke-width':2, 'stroke-linecap':'round'}, s);
  var c = P(4.3, 2.8, z), rx = .38 * P.cu * 1.15;
  el('ellipse', {cx:fx(c[0]), cy:fx(c[1]), rx:fx(rx), ry:fx(rx * .58), fill:'none', stroke:INK.M, 'stroke-width':1.8}, s);
  el('path', {d:seg(P, [3.75, 2.8, z], [4.85, 2.8, z]) + seg(P, [4.3, 2.25, z], [4.3, 3.35, z]), stroke:INK.B, 'stroke-width':1.6}, s);
});
