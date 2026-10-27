
/* ---------- round 3: the full-screen hero, the whole end wall (round 1's picture, now gently alive) ---------- */
var GHH = {P:{x:900, y:170, w:420, h:580}, L:{x:1400, y:300, w:130, h:450}, yB:790, VP:[1110, 470], X0:-220, X1:1820, Y0:-760, Y1:1300};
function glasshouseHero(svg, o){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var r = rng(o.seed || 7), P = GHH.P, LP = GHH.L, yB = GHH.yB, X0 = GHH.X0, X1 = GHH.X1, Y0 = GHH.Y0, Y1 = GHH.Y1;
  var defs = el('defs', {}, svg), bloom = o.stage === 'bloom', portrait = !!o.portrait;
  var back = grp(svg);
  /* whitewashed glazing: the panes are painted against the summer sun */
  el('path', {d:rect(X0, Y0, X1 - X0, yB - Y0), fill:'#dbe7dc'}, back);
  var ww = paint(back), cw = 112, ch = 136, x, y;
  for (y = 160 - ch * 7; y < 760; y += ch) for (x = X0; x < X1; x += cw) el('path', {d:rect(x, y, cw, ch), fill:y < 150 ? any(['#dce8e8', '#e2ece9', '#d7e5e4'], r) : pick('wash', r)}, ww);
  streaks(back, X0, Y0, X1 - X0, yB - Y0, .4);
  var bars = '';
  for (x = X0; x < X1; x += cw) bars += 'M' + x + ' ' + Y0 + ' V' + yB;
  for (y = 160 - ch * 7; y < 760; y += ch) bars += 'M' + X0 + ' ' + y + ' H' + X1;
  el('path', {d:bars, stroke:'#7d978a', 'stroke-width':4, fill:'none', opacity:.75}, back);
  /* the roof: two curved ribs with cast rings between them */
  var iron = grp(back, {fill:'none'});
  el('path', {d:'M40 160 A770 760 0 0 1 1580 160', stroke:IRON, 'stroke-width':24}, iron);
  el('path', {d:'M40 160 A770 760 0 0 1 1580 160', stroke:IRON2, 'stroke-width':4, transform:'translate(0 -6)'}, iron);
  el('path', {d:'M96 160 A714 700 0 0 1 1524 160', stroke:IRON, 'stroke-width':10}, iron);
  for (var i = 1; i < 30; i++){
    var a = Math.PI * i / 30, rx = 742, ry = 730;
    el('circle', {cx:fx(810 - Math.cos(a) * rx), cy:fx(160 - Math.sin(a) * ry), r:12, stroke:IRON, 'stroke-width':4}, iron);
  }
  el('path', {d:rect(X0, 144, X1 - X0, 22), fill:IRON, stroke:'none'}, iron);
  el('path', {d:'M' + X0 + ' 150 H' + X1, stroke:IRON2, 'stroke-width':3}, iron);
  /* round 3: the words sit on the whitewash at the left, so the middle column stands beside the window and the left ones carry no brackets toward the text */
  [[40, [-1]], [800, [1]], [1350, [-1, 1]], [1580, [-1, 1]]].forEach(function(c){ ironColumn(back, c[0], 160, yB); c[1].forEach(function(d){ bracket(back, c[0], 166, 86, d); }); });
  /* the end window and the lancet, each in a heavy iron surround */
  el('path', {d:arch(P.x - 12, P.y - 12, P.w + 24, P.h + 24), fill:IRON}, back);
  el('path', {d:arch(LP.x - 9, LP.y - 9, LP.w + 18, LP.h + 18), fill:IRON}, back);
  var win = panel(back, Object.assign({x:P.x, y:P.y, w:P.w, h:P.h, bw:16, lw:6, cellH:58, cellW:62, border:'ruby', border2:'sun', seed:3, lit:true, dim:true}, bigWindowSpec(P)));
  var lan = panel(back, Object.assign({x:LP.x, y:LP.y, w:LP.w, h:LP.h, bw:12, lw:5, cellH:48, cellW:40, border:'ultra', border2:'aqua', seed:5, lit:true, dim:true}, lancetSpec(LP)));
  /* the dwarf wall and the brick floor */
  var wall = paint(back);
  el('path', {d:rect(X0, 740, X1 - X0, 13), fill:'#d3b98c'}, wall);
  bricks(wall, r, X0, 753, X1, yB, 12.4, 38);
  var fl = paint(back);
  brickFloor(fl, r, GHH.VP, yB, Y1, X0, X1);
  var fg0 = defs.appendChild(el('linearGradient', {id:'fshade' + (PID++), x1:0, y1:0, x2:0, y2:1}));
  el('stop', {offset:0, 'stop-color':'#1d1f4a', 'stop-opacity':.74}, fg0); el('stop', {offset:.35, 'stop-color':'#2b2a5a', 'stop-opacity':.52}, fg0); el('stop', {offset:1, 'stop-color':'#2b2a5a', 'stop-opacity':.34}, fg0);
  el('path', {d:rect(X0, yB, X1 - X0, Y1 - yB), fill:'url(#' + fg0.id + ')', style:'mix-blend-mode:multiply'}, back);
  surface(back, X0, Y0, X1 - X0, Y1 - Y0, .9);
  /* the hour: one glaze over the room, drawn before any light */
  var tint = el('path', {d:rect(X0, Y0, X1 - X0, Y1 - Y0), fill:'#8e9bd8', opacity:.2, style:'mix-blend-mode:multiply'}, svg);
  /* light: the windows themselves, thrown on the floor; same panes, same order, lead gaps left dark */
  var floorClip = clipPath(defs, rect(X0, yB + 2, X1 - X0, Y1 - yB));
  var poolW = thrown(svg, win.ref, floorClip), poolL = thrown(svg, lan.ref, floorClip);

  /* ---------- the things in the room ---------- */
  var front = grp(svg), L = layers(front);
  /* left: the potting bench, a row of pots with labels */
  bench(L, -60, 620, 676, yB, r);
  var stage = bloom ? 'bloom' : 'seed';
  [[60, 62, 56], [150, 70, 62], [246, 58, 52], [336, 72, 64], [438, 62, 56], [534, 68, 60]].forEach(function(p, j){
    var soil = pot(L, p[0], 667, p[1], p[2], r);
    plant(L, p[0], soil, bloom ? 1.25 : 1.6, stage, r);
    if (j % 2 === 0) tag(L, p[0] + p[1] * .3, soil + 2, r, 1.2);
  });
  /* a stack of empty pots on the low shelf */
  [[90, 52, 40], [150, 52, 40], [520, 52, 40]].forEach(function(p){ pot(L, p[0], 745, p[1], p[2], r); });
  /* right: the raised fern bed under the lancet */
  bricks(L.body, r, 1310, 792, X1, 880, 11.6, 34);
  el('path', {d:rect(1304, 782, X1 - 1304, 12), fill:'#d3b98c'}, L.body);
  el('path', {d:rect(1310, 862, X1 - 1310, 18)}, L.shade);
  [[1400, 790, 300, -1.9, .05], [1440, 790, 330, -1.55, .07], [1500, 790, 280, -1.2, .09], [1560, 790, 320, -1.75, -.06], [1620, 790, 300, -1.35, .06], [1360, 790, 240, -2.3, .08], [1690, 790, 260, -1.1, .1]].forEach(function(f, j){
    fern(L, f[0], f[1], f[2], f[3], f[4] * .3, r, any(['#1f6e4f', '#2a8060', '#3c8f52'], r), 1.1);
  });
  if (bloom) [[1420, 660], [1480, 610], [1530, 700], [1600, 640], [1660, 700]].forEach(function(p){ flower(L, p[0], p[1], 1.6, any(BLOOM, r), r); });
  /* climbers up the iron columns and along the beam */
  vineOn(L, [[1350, 790], [1338, 700], [1362, 610], [1340, 520], [1362, 430], [1340, 340], [1360, 250], [1344, 180], [1300, 170], [1220, 182], [1140, 168], [1060, 184]], r, bloom);
  vineOn(L, [[800, 676], [788, 600], [812, 520], [790, 430], [810, 340], [792, 250], [808, 190]], r, bloom);
  vineOn(L, [[40, 676], [52, 590], [30, 500], [50, 410], [32, 320], [48, 230], [40, 176]], r, bloom);
  /* the hanging basket, the one thing that moves: it turns a little on its chain */
  var bk = grp(svg, {'class':'basket', style:'transform-origin:1470px 166px'}), BL = layers(bk);
  el('path', {d:'M1470 166 L1446 226 M1470 166 L1494 226 M1470 166 L1470 226', stroke:LEAD, 'stroke-width':2, fill:'none'}, BL.stem);
  [[1440, 236, 150, 1.75, -.05], [1458, 240, 190, 1.55, .02], [1486, 238, 170, 1.3, .05], [1500, 232, 120, .9, .06], [1430, 232, 110, 2.2, -.06]].forEach(function(f){ fern(BL, f[0], f[1], f[2], f[3], f[4], r, any(['#3c8f52', '#5a9e45', '#2a8060'], r), .9); });
  el('path', {d:'M1424 226 Q1470 284 1516 226 Z', fill:'#5b7a3a'}, BL.body);
  el('path', {d:'M1424 226 Q1470 284 1516 226 M1432 238 H1508 M1446 254 H1494 M1470 226 V268', stroke:LEAD, 'stroke-width':2.2, fill:'none'}, BL.stem);
  if (bloom) flower(BL, 1470, 236, 1.4, '#E4599B', r);
  /* foreground: a big fern at the corner, and on phones a cluster of pots on the floor */
  var fx0 = portrait ? 1545 : 1640, fy0 = portrait ? 1250 : 1010;
  [[-2.2, 360, .05], [-1.9, 420, .06], [-2.6, 300, .08]].forEach(function(f){ fern(L, fx0, fy0, f[1], f[0], f[2], r, any(['#1a5a40', '#1f6e4f'], r), 1.5); });
  /* the one leaf that stirs: its own frond, turning a little at its base */
  var leaf = grp(svg, {'class':'stir'}), LL = layers(leaf);
  fern(LL, fx0, fy0, 330, -1.6, -.04, r, any(['#1a5a40', '#1f6e4f'], r), 1.5);
  if (portrait) [[730, 980, 70, 64], [800, 1000, 58, 52], [868, 978, 66, 60]].forEach(function(p, j){
    var soil = pot(L, p[0], p[1], p[2], p[3], r); plant(L, p[0], soil, bloom ? 1.4 : 1.8, stage, r); if (j !== 1) tag(L, p[0] + 14, soil + 2, r, 1.3);
  });
  surface(front, X0, Y0, X1 - X0, Y1 - Y0, .55);

  /* the sun, 07:00 to 19:00, as t from 0 to 1 */
  function mix(a, b, u){ var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), out = 0; for (var s = 16; s >= 0; s -= 8){ var ca = A >> s & 255, cb = B >> s & 255; out = out << 8 | Math.round(ca + (cb - ca) * u); } return '#' + (out | 0x1000000).toString(16).slice(1); }
  var tNow = 0, br = 0;
  /* br is the slow breath, -1 to 1: the thrown light lengthens and fades a few percent, keeping every pane's shape and lead */
  function show(){
    var t = tNow, e = Math.sin(Math.PI * t), az = 2 * t - 1;
    var fy = (.14 + .28 * (1 - e)) * (1 + .035 * br), sh = -az * fy * .55, fade = 1 - .08 * (1 + br) / 2;
    poolW.set(floorMatrix(yB, fy, sh, GHH.VP[0]), (.86 + .14 * e) * fade);
    poolL.set(floorMatrix(yB, fy, sh, GHH.VP[0]), (.8 + .2 * e) * fade);
    /* the panes nearest the sun wake first */
    var sx = P.x + P.w * (.1 + .8 * t), sy = P.y + P.h * (.75 - .55 * e);
    win.cells.forEach(function(c){ var dx = c.cx - sx, dy = c.cy - sy; c.lit.setAttribute('opacity', fx3(.03 + .08 * e + .42 * Math.exp(-(dx * dx + dy * dy) / 16000))); });
    lan.cells.forEach(function(c){ c.lit.setAttribute('opacity', fx3(.04 + .1 * e)); });
    var d = .3 * (1 - smooth(0, .35, t)) + .12 * smooth(.85, 1, t);
    win.dim.setAttribute('opacity', fx3(d)); lan.dim.setAttribute('opacity', fx3(d));
    var col = t < .5 ? mix('#8e9bd8', '#fff3dc', smooth(0, .5, t)) : mix('#fff3dc', '#f2a067', smooth(.5, 1, t));
    tint.setAttribute('fill', col);
    tint.setAttribute('opacity', fx3(t < .5 ? .24 - .2 * smooth(0, .5, t) : .04 + .24 * smooth(.5, 1, t)));
  }
  return {set:function(t){ tNow = t; show(); }, breathe:function(k){ br = k; show(); }};
}
/* wide screens see the whole end wall; portrait screens see the window low, with the whitewashed roof above for the words */
function frameHero(svg){
  var b = svg.getBoundingClientRect(), a = b.width / Math.max(1, b.height);
  if (a < .9){
    var s = b.width / 867, H = b.height / s;
    svg.setAttribute('viewBox', fx(1110 - 433.5) + ' ' + fx(790 - .72 * H) + ' 867 ' + fx(H));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    return true;
  }
  svg.setAttribute('viewBox', '0 0 1600 1000');
  svg.setAttribute('preserveAspectRatio', 'xMaxYMid slice');
  return false;
}
