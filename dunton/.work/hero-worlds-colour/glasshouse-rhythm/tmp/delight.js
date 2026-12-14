/* ---------- 4. the delight, a full-bleed band: the garden door, misted, in a whitewashed wall ---------- */
/* One big plain pane on the left holds the words. The door, its sunburst fanlight and the floor light stand right.
   Two designs: wide (1600 x 800) and portrait (800 x 1100); the page redraws when the screen turns between them. */
function drawDelight(svg, portrait){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var W = portrait ? 800 : 1600, H = portrait ? 1100 : 800, yF = portrait ? 1010 : 630, r = rng(77), defs = el('defs', {}, svg), x, y;
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('preserveAspectRatio', portrait ? 'xMidYMax slice' : 'xMaxYMid slice');
  /* the whitewashed wall: one big plain pane (left, or above the door on a phone), then smaller panes behind the door */
  var back = grp(svg), sill = yF - 40, pw = portrait ? W : 780, ph = portrait ? 420 : sill;
  el('path', {d:rect(0, 0, W, sill), fill:'#dbe7dc'}, back);
  var ww = paint(back), cw = 270, ch = 220, gx = (portrait ? 400 : 1200) - cw / 2 - cw * 3;
  for (y = 0; y < sill; y += ch) for (x = gx; x < W; x += cw) if (x + cw > pw && (portrait ? y + ch > ph : true)) el('path', {d:rect(x, y, cw, ch), fill:pick('wash', r)}, ww);
  el('path', {d:rect(0, 0, pw, ph), fill:'#e0ebe0'}, ww);
  streaks(back, 0, 0, W, sill, .3);
  var bars = '';
  for (x = gx; x < W; x += cw) if (x > pw) bars += 'M' + x + ' 0 V' + sill;
  for (y = ch; y < sill; y += ch) bars += 'M' + (portrait ? 0 : pw) + ' ' + y + ' H' + W;
  if (portrait) bars += 'M0 ' + ph + ' H' + W;
  el('path', {d:bars, stroke:'#8fa79a', 'stroke-width':4, fill:'none', opacity:.6}, back);
  /* the iron that holds the big pane: a column beside it (wide), a rail under it (phone) */
  if (portrait) el('path', {d:rect(-10, ph - 9, W + 20, 18), fill:IRON}, back); else ironColumn(back, pw + 14, -10, sill + 4);
  /* dwarf wall and brick floor, in shade */
  var wall = paint(back);
  el('path', {d:rect(0, sill, W, 13), fill:'#d3b98c'}, wall);
  bricks(wall, r, 0, sill + 13, W, yF, 12.4, 38);
  brickFloor(paint(back), r, [portrait ? 400 : 1200, yF - 320], yF, H, 0, W);
  var fg = defs.appendChild(el('linearGradient', {id:'dshade' + (PID++), x1:0, y1:0, x2:0, y2:1}));
  el('stop', {offset:0, 'stop-color':'#2b2a5a', 'stop-opacity':.4}, fg); el('stop', {offset:1, 'stop-color':'#2b2a5a', 'stop-opacity':.16}, fg);
  el('path', {d:rect(0, yF, W, H - yF), fill:'url(#' + fg.id + ')', style:'mix-blend-mode:multiply'}, back);
  surface(back, 0, 0, W, H, .7);

  /* the door, in its own 300 x 420 units, scaled and stood on the floor line */
  var s = portrait ? 1.35 : 1.3, cx = portrait ? 400 : 1200, D = grp(svg, {transform:'translate(' + fx(cx - 150 * s) + ' ' + fx(yF - 409 * s) + ') scale(' + s + ')'});
  var dd = el('defs', {}, D);
  /* the fanlight */
  el('path', {d:arch(22, -6, 256, 134), fill:IRON}, D);
  var fcx = 150, by = 120, shapes = [{ring:[fcx, by, 22, 40, 8], glass:'sun', glass2:'ochre'}, {d:circ(fcx, by, 20), glass:'sun'}];
  for (var k = 0; k < 7; k++) shapes.push({d:leafD(fcx, by, 96, 13, -Math.PI + (k + .5) / 7 * Math.PI), glass:k % 2 ? 'coral' : 'magenta'});
  var fan = panel(D, {x:30, y:0, w:240, h:128, bw:10, lw:4, cellH:34, cellW:40, border:'ultra', border2:'aqua', seg:16, seed:61, seeds:5, tex:.4, lit:true,
    bands:[{d:rect(10, -10, 280, 150), glass:'cobalt'}], shapes:shapes});
  /* the garden outside, drawn once and used twice: sharp where wiped, misted elsewhere */
  var gd = el('g', {id:'garden'}, dd), G2 = layers(gd);
  el('path', {d:rect(30, 128, 240, 120), fill:'#4679cf'}, G2.body);
  el('path', {d:rect(30, 220, 240, 40), fill:'#76dac6'}, G2.body);
  el('path', {d:under([[20, 262], [90, 246], [160, 260], [230, 242], [290, 256]], 20, 290, 410), fill:'#237858'}, G2.body);
  el('path', {d:'M118 410 L146 282 L158 282 L196 410 Z', fill:'#e0972a'}, G2.body);
  el('path', {d:circ(226, 170, 15), fill:'#ffd567'}, G2.bloom);
  for (var i = 0; i < 6; i++){
    var sx = 52 + i * 40 + (r() - .5) * 10, sy = 290 + r() * 50;
    if (sx > 124 && sx < 190) sy += 40;
    el('path', {d:'M' + fx(sx) + ' 410 L' + fx(sx) + ' ' + fx(sy), stroke:'#2b8763', 'stroke-width':3}, G2.stem);
    el('path', {d:leafD(sx, sy + 34, 16, 5, -.5) + leafD(sx, sy + 52, 16, 5, -2.6), fill:'#3c8f52'}, G2.leaf);
    flower(G2, sx, sy, 1.4, any(BLOOM, r), r);
  }
  /* the door: two leaves of three panes each */
  var panes = '';
  [44, 154].forEach(function(px){ for (var q = 0; q < 3; q++) panes += rect(px, 142 + q * 86, 102, 80); });
  var clip = clipPath(dd, panes);
  el('use', {href:'#garden'}, grp(D, {'clip-path':clip}));
  var mask = el('mask', {id:'wipeMask', maskUnits:'userSpaceOnUse', x:0, y:0, width:300, height:420}, dd);
  el('rect', {x:0, y:0, width:300, height:420, fill:'#fff'}, mask);
  var wipe = el('path', {id:'wipe', d:'M62 268 C 92 240, 128 240, 150 262 S 212 290, 240 258', fill:'none', stroke:'#000', 'stroke-width':66, 'stroke-linecap':'round', 'stroke-linejoin':'round', pathLength:1, 'stroke-dasharray':'1 1', 'stroke-dashoffset':1}, mask);
  var mist = grp(D, {'clip-path':clip, id:'mistLayer'}), mm = grp(mist, {mask:'url(#wipeMask)'});
  el('use', {href:'#garden', filter:'url(#mistF)'}, mm);
  el('path', {d:rect(30, 128, 240, 280), fill:'#eef2ea', opacity:.72}, mm);
  for (i = 0; i < 16; i++){ var dx = 52 + r() * 196, dy = 152 + r() * 200; el('path', {d:'M' + fx(dx) + ' ' + fx(dy) + ' q.6 ' + fx(6 + r() * 14) + ' 0 ' + fx(10 + r() * 20), stroke:'#ffffff', 'stroke-width':fx(1.1 + r()), opacity:.8, fill:'none', 'stroke-linecap':'round'}, mm); }
  var fr = grp(D, {fill:'none', stroke:IRON});
  el('path', {d:rect(37, 135, 226, 270), 'stroke-width':14}, fr);
  el('path', {d:'M150 128 V405 M44 225 H256 M44 311 H256', 'stroke-width':8}, fr);
  el('path', {d:'M143 262 v22 M157 262 v22', stroke:'#c79a45', 'stroke-width':4, 'stroke-linecap':'round'}, fr);
  surface(D, 0, 0, 300, 420, .5);
  /* the fanlight's light, thrown on the floor in front of the door: the same panes, the lead gaps left dark */
  var pool = thrown(D, fan.ref, clipPath(dd, rect(-3000, 411, 6000, 900)));
  var floorD = (H - yF) / s;
  function throwIt(b){ pool.set(floorMatrix(409, Math.min(.36, floorD / 440) * (1 + .06 * b), portrait ? -.2 : -.5, 150, .3), .8 + .1 * b); }
  throwIt(0);
  /* one big pot of buds beside the door on the wide band */
  if (!portrait){
    var P = layers(svg), soil = pot(P, 1500, yF + 26, 130, 120, r);
    plant(P, 1500, soil, 2.5, 'bud', r);
  }
  return {wipe:wipe, breathe:function(b){
    throwIt(b);
    fan.cells.forEach(function(c){ c.lit.setAttribute('opacity', fx3(.14 + .12 * b + .06 * Math.sin(c.cx * .05))); });
  }};
}
