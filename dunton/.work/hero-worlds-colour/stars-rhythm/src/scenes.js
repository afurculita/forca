/* ================= spots on the cream page: small plates from the same atlas, printed in ink and hand-coloured ================= */
/* No. 01: the House constellation as a plate, and one tab falling past it in pencil */
(function(){
  var s = document.getElementById('sc1');
  meteor(s, 110, 52, 24, 90, LIGHT);
  figure(s, 'house', 220, 138, .92, 3, LIGHT);
  cartouche(s, 220, 246, 'House', LIGHT, 15, C.teal);
})();
/* No. 03: the telescope; Steward's suggested figure is pencilled between three unjoined stars, waiting for your yes */
(function(){
  var s = document.getElementById('sc3');
  var tube = poly([[70, 200], [80, 214], [282, 108], [274, 90]]), cap = poly([[262, 92], [296, 76], [306, 96], [274, 112]]), eye = poly([[58, 204], [66, 196], [82, 214], [74, 222]]);
  var legs = pth(['M', 176, 156, 'L', 128, 266, 'M', 176, 156, 'L', 196, 270, 'M', 176, 156, 'L', 244, 262]);
  tint(s, tube + cap, C.sun, LIGHT); tint(s, eye, C.coral, LIGHT);
  hatch(s, poly([[80, 214], [282, 108], [278, 100], [76, 206]]), LIGHT);
  engrave(s, tube + cap + eye + legs + pth(['M', 160, 166, 'L', 192, 146, 'M', 110, 196, 'L', 116, 186, 'M', 200, 150, 'L', 206, 140]), LIGHT, 1.7);
  engrave(s, pth(['M', 100, 262, 'H', 270]), LIGHT, 1.2, .5);
  var g = el('g', {filter:'url(#lead)', fill:'none', stroke:C.lead, 'stroke-linecap':'round'}, s);
  el('path', {d:'M 318 40 L 362 88 L 330 128 M 362 88 L 384 52', 'stroke-width':1.5, 'stroke-dasharray':'6 5', opacity:.9}, g);
  el('path', {d:'M 300 86 C 310 70 314 56 316 46', 'stroke-width':1.1, 'stroke-dasharray':'2 4', opacity:.7}, g);
  [[318, 40, 2], [362, 88, 1], [330, 128, 3], [384, 52, 3]].forEach(function(p){ el('path', {d:starD(p[0], p[1], MAG[p[2]] * 1.1), fill:C.cream, stroke:C.ink, 'stroke-width':1}, s); });
})();
/* No. 04: the star catalogue card, entered in ink, and the quill that wrote it */
(function(){
  var s = document.getElementById('sc4');
  var g = el('g', {transform:'rotate(-4 200 150)'}, s);
  var card = R(70, 64, 230, 170), tab = R(214, 46, 70, 20);
  tint(g, tab, C.teal, LIGHT);
  el('path', {d:card, fill:'#FFFCF6'}, g);
  tint(g, R(70, 64, 230, 24), C.sun, LIGHT, .55);
  var rules = ''; for (var i = 0; i < 4; i++) rules += pth(['M', 104, 116 + i * 30, 'H', 278]);
  engrave(g, card + tab + rules + pth(['M', 70, 88, 'H', 300]), LIGHT, 1.5);
  [[88, 112, 2], [88, 142, 3], [88, 172, 2], [88, 202, 3]].forEach(function(p){ star(g, p[0], p[1], p[2], LIGHT, 1); });
  var dots = el('g', {fill:C.ink, opacity:.7}, g);
  for (var r = 0; r < 4; r++) for (var c = 0; c < 9 - (r % 2) * 3; c++) el('rect', {x:108 + c * 18, y:104 + r * 30, width:11, height:2.2, rx:1}, dots);
  /* the receipt seal, coral, pressed at the corner */
  tint(g, 'M 262 214 m -24 0 a 24 24 0 1 0 48 0 a 24 24 0 1 0 -48 0', C.coral, LIGHT, .85);
  engrave(g, 'M 262 214 m -24 0 a 24 24 0 1 0 48 0 a 24 24 0 1 0 -48 0 M 262 214 m -17 0 a 17 17 0 1 0 34 0 a 17 17 0 1 0 -34 0', LIGHT, 1.2);
  el('path', {d:starD(262, 214, 9), fill:C.cream, stroke:C.ink, 'stroke-width':1}, g);
  var quill = closed([[318, 30], [346, 40], [354, 72], [336, 120], [300, 176], [292, 182], [300, 150], [310, 96]]);
  tint(s, quill, C.violet, LIGHT);
  hatch(s, closed([[318, 30], [310, 96], [300, 150], [292, 182], [306, 100]]), LIGHT);
  engrave(s, quill + pth(['M', 292, 182, 'L', 270, 236, 'M', 340, 44, 'C', 330, 90, 310, 140, 292, 182]), LIGHT, 1.4);
})();
/* section 2: a small eight-point star by the title */
(function(){
  var s = document.getElementById('roseArt');
  tint(s, starD(100, 100, 86), C.sun, LIGHT, .85);
  hatch(s, poly([[100, 14], [100, 100], [186, 100], [100, 186], [100, 100], [14, 100]]), LIGHT, .35);
  engrave(s, starD(100, 100, 86) + 'M 100 100 m -30 0 a 30 30 0 1 0 60 0 a 30 30 0 1 0 -60 0', LIGHT, 2.2);
  el('path', {d:starD(100, 100, 22), fill:C.teal, stroke:C.ink, 'stroke-width':1.6}, s);
})();
