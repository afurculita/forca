/* ================= below the hero: the product leads; three small spot drawings and one small bell ================= */
function spotScene(id){ var s = document.getElementById(id); return scene(s, 400, 280); }

/* No. 01: a hanging sign for the House Project, gilded on bottle green */
(function(){
  var S = spotScene('sc1'), g = S.root;
  var iron = el('path', {d:'M40 40H330M40 92Q86 46 150 46M104 58a14 14 0 1 1 16 12', fill:'none', stroke:C.iron, 'stroke-width':6, 'stroke-linecap':'round'}, g);
  S.tint.push([iron, C.iron, 'stroke']);
  fill(S, g, R(30, 26, 14, 90), C.iron);
  fill(S, g, R(150, 40, 3, 34) + R(300, 40, 3, 34), C.iron);
  fill(S, g, R(124, 72, 206, 150), C.ink, {opacity:.18, transform:'translate(6 7)'});
  fill(S, g, R(124, 72, 206, 150), C.green);
  el('path', {d:concave(136, 84, 318, 210, 10), fill:'none', stroke:C.gold, 'stroke-width':2.6}, g);
  var sz = signSize('HOUSE', 182, 126);
  gilt(S, g, 'HOUSE', 227, 147 + sz.fs * .35, sz.fs, sz.tl, {cls:'spotgild'});
  setState(S, {v:0, n:0, lit:0});
})();

/* No. 03: a sign half gilded; the rest is still chalk, waiting for a yes. A jar of the sign-writer's brushes beside it. */
(function(){
  var S = spotScene('sc3'), g = S.root;
  fill(S, g, R(26, 70, 270, 132), C.ink, {opacity:.18, transform:'translate(6 7)'});
  fill(S, g, R(26, 70, 270, 132), C.oxblood);
  el('path', {d:concave(38, 82, 284, 190, 10), fill:'none', stroke:C.gold, 'stroke-width':2.4}, g);
  var name = 'QUOTES', sz = signSize(name, 246, 132), by = 136 + sz.fs * .35;
  chalk(g, name, 161, by, sz.fs, sz.tl);
  var gt = gilt(S, g, name, 161, by, sz.fs, sz.tl, {cls:'spotgild'});
  var cp = el('clipPath', {id:'half3'}, g); el('rect', {x:0, y:0, width:122, height:280}, cp);
  gt.setAttribute('clip-path', 'url(#half3)');
  /* the brush jar: a teal pot, three brushes and a gilder's tip */
  fill(S, g, R(322, 166, 4, 70) + R(340, 150, 4, 86) + R(356, 172, 4, 64), C.wood);
  fill(S, g, 'M318 170l8-16 8 16z M336 154l8-18 8 18z M352 176l8-14 8 14z', C.shade);
  fill(S, g, RR(310, 196, 68, 62, 12), C.teal);
  fill(S, g, R(316, 214, 56, 14), C.cream);
  fill(S, g, 'M300 256h88', C.ink);
  setState(S, {v:0, n:0, lit:0});
})();

/* No. 04: the shop's receipt spike, the day's slips on it */
(function(){
  var S = spotScene('sc4'), g = S.root;
  fill(S, g, RR(126, 232, 150, 24, 8), C.wood);
  fill(S, g, R(198, 58, 6, 178), C.brass);
  fill(S, g, 'M198 58l3-14 3 14z', C.brass);
  [[150, 176, -4, C.cream], [146, 140, 5, '#FFF2CF'], [156, 104, -2, C.cream]].forEach(function(p, i){
    var s = el('g', {transform:'rotate(' + p[2] + ' 201 ' + (p[1] + 28) + ')'}, g);
    fill(S, s, R(p[0], p[1], 104, 58), C.ink, {opacity:.14, transform:'translate(4 5)'});
    fill(S, s, R(p[0], p[1], 104, 58), p[3]);
    fill(S, s, R(p[0] + 12, p[1] + 12, 40, 5) + R(p[0] + 12, p[1] + 26, 78, 3) + R(p[0] + 12, p[1] + 36, 62, 3), C.ink, {opacity:.55});
    fill(S, s, R(p[0] + 76, p[1] + 10, 16, 8), BRIGHT[i * 2 % 5]);
  });
  fill(S, g, R(198, 58, 6, 46), C.brass);
  setState(S, {v:0, n:0, lit:0});
})();

/* section 2: the shop bell on its curled spring, beside the real window */
(function(){
  var s = document.getElementById('bellArt'); s.textContent = '';
  var S = scene(s, 200, 200), g = S.root;
  var iron = el('path', {d:'M20 30H120M120 30q22 0 22 20t-12 26', fill:'none', stroke:C.iron, 'stroke-width':6, 'stroke-linecap':'round'}, g);
  S.tint.push([iron, C.iron, 'stroke']);
  fill(S, g, R(14, 18, 12, 40), C.iron);
  fill(S, g, 'M130 76c-30 0-36 30-36 56l-10 14h92l-10-14c0-26-6-56-36-56z', C.gold);
  fill(S, g, 'M108 100c4-10 10-14 18-15-6 6-9 16-10 30z', C.goldL);
  fill(S, g, circ(130, 156, 9), C.goldD);
  fill(S, g, R(84, 144, 92, 5), C.goldD);
  setState(S, {v:0, n:0, lit:0});
})();
