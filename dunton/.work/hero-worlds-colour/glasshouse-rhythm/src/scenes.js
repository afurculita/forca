
/* ---------- a row of square leaded lights, all in one group so light can be thrown from it once ---------- */
var LIGHTS = [
  {sky:'cobalt', mid:'aqua', low:'leaf', motif:'sun'}, {sky:'violet', mid:'teal', low:'moss', motif:'flower', col:'coral'},
  {sky:'ultra', mid:'aqua', low:'ochre', motif:'leaf'}, {sky:'teal', mid:'sun', low:'leaf', motif:'flower', col:'magenta'},
  {sky:'cobalt', mid:'moss', low:'ochre', motif:'flower', col:'violet'}, {sky:'violet', mid:'aqua', low:'leaf', motif:'sun'}
];
function squareLight(par, x, y, s, k, seed){
  var D = LIGHTS[k % LIGHTS.length], ix = x + 10, iy = y + 10, iw = s - 20, cx = ix + iw / 2, cy = iy + iw / 2;
  var shapes = [];
  if (D.motif === 'sun') shapes.push({ring:[cx, cy - iw * .08, iw * .14, iw * .27, 10], glass:'sun', glass2:'ochre'}, {d:circ(cx, cy - iw * .08, iw * .12), glass:'sun'});
  else if (D.motif === 'leaf') [0, 1, 2, 3].forEach(function(i){ shapes.push({d:leafD(cx, cy + iw * .3, iw * .34, iw * .1, -2.5 + i * .62), glass:i % 2 ? 'moss' : 'leaf'}); });
  else { for (var i = 0; i < 6; i++) shapes.push({d:leafD(cx, cy - iw * .06, iw * .22, iw * .09, i / 6 * 6.283 + .2), glass:D.col}); shapes.push({d:circ(cx, cy - iw * .06, iw * .07), glass:'sun'}); }
  var h1 = [[ix - 30, iy + iw * .62], [cx, iy + iw * .56], [ix + iw + 30, iy + iw * .64]], h2 = [[ix - 30, iy + iw * .82], [cx, iy + iw * .78], [ix + iw + 30, iy + iw * .84]];
  return panel(par, {x:x, y:y, w:s, h:s, square:true, bw:10, lw:4, cellH:iw / 3.2, cellW:iw / 3, border:k % 2 ? 'ruby' : 'ultra', border2:k % 2 ? 'sun' : 'aqua', seg:18, seed:seed + k, seeds:5, tex:.4,
    bands:[{d:rect(ix - 30, iy - 30, iw + 60, iw + 60), glass:D.sky}, {d:under(h1, ix - 30, ix + iw + 30, iy + iw + 30), glass:D.mid, edge:curve(h1)}, {d:under(h2, ix - 30, ix + iw + 30, iy + iw + 30), glass:D.low, edge:curve(h2)}],
    shapes:shapes});
}

/* ---------- 2. one clerestory pane beside the real window; its light falls on the ground, never on the sheet ---------- */
function drawS2(){
  var svg = document.getElementById('s2art'), s = 104, px = 300, py = 6;
  el('path', {d:'M236 -2 H420', stroke:IRON, 'stroke-width':6}, svg);
  el('path', {d:rect(px - 8, py - 8, s + 16, s + 16), fill:IRON}, svg);
  var g = grp(svg, {id:'clere' + (PID++)});
  squareLight(g, px, py, s, 3, 50);
  /* the same glass, sheared down to the left onto the ground: lead gaps stay paper, the colours lie on the cream */
  thrown(svg, '#' + g.id, null, 'multiply').set([1.25, 0, -.865, .596, -199.8, 146.4], .42);
}

/* ---------- spot drawings: small, beside the crop, each standing on a short lead line ---------- */
function ground(svg, y, w){ el('path', {d:rect(0, y, w, 5), fill:LEAD}, svg); el('path', {d:'M0 ' + (y + 2) + ' H' + w, stroke:SHEEN, 'stroke-width':1, opacity:.6}, svg); }
/* No. 01: a seed tray for the House bed */
function drawTray(){
  var svg = document.getElementById('sc1'), r = rng(23), L = layers(svg);
  el('ellipse', {cx:160, cy:224, rx:150, ry:7}, L.shade);
  el('path', {d:rect(30, 140, 260, 8), fill:'#7d5131'}, L.body);
  el('path', {d:poly([[30, 147], [290, 147], [300, 172], [20, 172]]), fill:'#4a3426'}, L.body);
  el('path', {d:rect(20, 170, 280, 54), fill:'#966540'}, L.body);
  el('path', {d:rect(16, 168, 288, 7), fill:'#b07d4f'}, L.body);
  el('path', {d:'M20 190 H300 M20 208 H300', stroke:'#6a4429', 'stroke-width':2, opacity:.55}, L.body);
  el('path', {d:rect(20, 212, 280, 12)}, L.shade);
  for (var c = 0; c < 8; c++){ seedling(L, 48 + c * 31, 156, 1.5, r); seedling(L, 40 + c * 32 + 8, 167, 1.6, r); }
  var g = grp(svg, {transform:'rotate(-5 252 160)'});
  el('path', {d:'M252 128 V168', stroke:'#efe5cf', 'stroke-width':6}, g);
  el('path', {d:rect(214, 100, 76, 28), fill:'#f6eedd', stroke:'#c9bba0', 'stroke-width':1}, g);
  el('text', {x:252, y:119, 'text-anchor':'middle', 'font-family':'IBM Plex Mono, monospace', 'font-size':13, fill:'#33291F'}, g).textContent = 'House';
  ground(svg, 230, 320);
}
/* No. 03: a pot in bud, and Steward's cuttings waiting in the trug */
function drawBud(){
  var svg = document.getElementById('sc3'), r = rng(31), L = layers(svg);
  el('ellipse', {cx:160, cy:244, rx:150, ry:7}, L.shade);
  var soil = pot(L, 92, 248, 94, 84, r); plant(L, 92, soil, 2.1, 'bud', r);
  el('path', {d:'M176 248 L190 204 H298 L312 248 Z', fill:'#a87548'}, L.body);
  el('path', {d:'M190 204 H298', stroke:'#7d5131', 'stroke-width':5}, L.body);
  el('path', {d:'M182 232 L306 232', stroke:'#7d5131', 'stroke-width':2, opacity:.6}, L.body);
  for (var i = 0; i < 5; i++){
    var x = 202 + i * 19;
    el('path', {d:'M' + x + ' 206 L' + (x + 10) + ' 158', stroke:'#3f7a34', 'stroke-width':2.4}, L.stem);
    el('path', {d:leafD(x + 10, 160, 20, 7, -1.2 - i * .1), fill:any(LEAF, r)}, L.leaf);
  }
  el('path', {d:'M190 204 Q244 132 298 204', fill:'none', stroke:'#7d5131', 'stroke-width':6}, L.stem);
  ground(svg, 252, 320);
}

/* ---------- 4. the delight, a full-bleed band: the garden door, misted, in a whitewashed wall ---------- */
/* One big plain pane on the left holds the words. The door, its sunburst fanlight and the floor light stand right.
   Two designs: wide (1600 x 800) and portrait (800 x 1100); the page redraws when the screen turns between them. */
function drawDelight(svg, portrait){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var W = portrait ? 800 : 1600, H = portrait ? 1200 : 860, yF = portrait ? 1010 : 640, r = rng(77), defs = el('defs', {}, svg), x, y;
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
  for (y = ch; y < sill; y += ch) if (!portrait || y >= ph) bars += 'M' + (portrait ? 0 : pw) + ' ' + y + ' H' + W;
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
  /* 18:10: a warm glaze over the room, before the door */
  el('path', {d:rect(0, 0, W, H), fill:'#f2b988', opacity:.2, style:'mix-blend-mode:multiply'}, back);

  /* the door, in its own 300 x 420 units, scaled and stood on the floor line */
  var s = portrait ? 1.35 : 1.45, cx = portrait ? 400 : 1200, D = grp(svg, {transform:'translate(' + fx(cx - 150 * s) + ' ' + fx(yF - 409 * s) + ') scale(' + s + ')'});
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
  function throwIt(b){ pool.set(floorMatrix(409, Math.min(.3, floorD / 420) * (1 + .06 * b), portrait ? -.2 : -.5, 150, .3), .8 + .1 * b); }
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

/* ---------- 5. the small lancet over the potting bench, in bud, on the green plane ---------- */
function drawVign(){
  var svg = document.getElementById('vignArt');
  el('path', {d:arch(12, 6, 216, 420), fill:IRON}, svg);
  panel(svg, Object.assign({x:24, y:18, w:192, h:396, bw:12, lw:5, cellH:46, cellW:40, border:'ruby', border2:'sun', seed:9}, lancetSpec({x:24, y:18, w:192, h:396}, {sky:'cobalt', ring:'magenta'})));
  el('path', {d:rect(0, 426, 240, 14), fill:'#d3b98c'}, svg);
  el('path', {d:rect(0, 436, 240, 4), fill:'#2b2a5a', opacity:.3}, svg);
}
