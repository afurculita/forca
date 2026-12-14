
/* ---------- painted things: pots, plants, ferns, benches, brick ---------- */
/* a terracotta pot standing on yb; returns the soil line */
function pot(L, cx, yb, w, h, r){
  var rim = h * .24, bw = w * .72, top = yb - h;
  el('path', {d:'M' + fx(cx - w / 2) + ' ' + fx(top + rim) + ' L' + fx(cx + w / 2) + ' ' + fx(top + rim) + ' L' + fx(cx + bw / 2) + ' ' + fx(yb) + ' L' + fx(cx - bw / 2) + ' ' + fx(yb) + 'Z', fill:any(POT, r)}, L.body);
  el('path', {d:rect(cx - w * .55, top, w * 1.1, rim), fill:'#d9814f'}, L.body);
  el('path', {d:'M' + fx(cx + w * .12) + ' ' + fx(top + rim) + ' L' + fx(cx + w / 2) + ' ' + fx(top + rim) + ' L' + fx(cx + bw / 2) + ' ' + fx(yb) + ' L' + fx(cx + bw * .1) + ' ' + fx(yb) + 'Z'}, L.shade);
  el('path', {d:rect(cx - w * .55, top + rim - 2.5, w * 1.1, 4)}, L.shade);
  el('path', {d:'M' + fx(cx - w * .36) + ' ' + fx(top + rim + 5) + ' L' + fx(cx - bw * .32) + ' ' + fx(yb - 4), stroke:'#f0a477', 'stroke-width':fx(Math.max(1.4, w * .05)), 'stroke-linecap':'round', fill:'none', opacity:.8}, L.body);
  el('ellipse', {cx:fx(cx), cy:fx(top + 2), rx:fx(w * .48), ry:fx(Math.max(2, h * .06)), fill:'#4a3426'}, L.body);
  return top + 2;
}
function seedling(L, x, y, s, r){
  var tx = x + (r() - .5) * 5 * s, ty = y - (10 + r() * 7) * s;
  el('path', {d:'M' + fx(x) + ' ' + fx(y) + ' Q' + fx(x + (r() - .5) * 6 * s) + ' ' + fx((y + ty) / 2) + ' ' + fx(tx) + ' ' + fx(ty), stroke:'#4f8a37', 'stroke-width':fx(2 * s), fill:'none', 'stroke-linecap':'round'}, L.stem);
  el('path', {d:leafD(tx, ty, 9 * s, 3.4 * s, -2.7 + r() * .3), fill:any(['#7cbf52', '#8fcb5c', '#6aae46'], r)}, L.leaf);
  el('path', {d:leafD(tx, ty, 9 * s, 3.4 * s, -.5 + r() * .3), fill:any(['#7cbf52', '#8fcb5c', '#6aae46'], r)}, L.leaf);
}
function flower(L, x, y, s, col, r){
  var n = 5 + Math.floor(r() * 2), a0 = r() * 6.28;
  for (var i = 0; i < n; i++) el('path', {d:leafD(x, y, 11 * s, 5 * s, a0 + i / n * 6.283), fill:col}, L.bloom);
  el('path', {d:circ(x, y, 3.6 * s), fill:col === '#FFC945' ? '#5a3a1c' : '#ffd567'}, L.bloom);
}
/* a potted plant at one of four stages: seed, leaf, bud, bloom */
function plant(L, x, y, s, stage, r){
  if (stage === 'seed'){ for (var k = 0; k < 3; k++) seedling(L, x + (k - 1) * 7 * s, y, s * (.8 + r() * .3), r); return; }
  var h = (stage === 'leaf' ? 40 : 52) * s * (.85 + r() * .3), pts = [[x, y]], i;
  for (i = 1; i <= 4; i++) pts.push([x + (r() - .5) * 10 * s, y - h * i / 4]);
  el('path', {d:curve(pts), stroke:'#3f7a34', 'stroke-width':fx(2.4 * s), fill:'none', 'stroke-linecap':'round'}, L.stem);
  var nl = stage === 'leaf' ? 7 : 6;
  for (i = 0; i < nl; i++){
    var u = .18 + .78 * i / nl, p = pts[Math.min(3, Math.floor(u * 4))], q = pts[Math.min(4, Math.floor(u * 4) + 1)], f = u * 4 % 1;
    var px = p[0] + (q[0] - p[0]) * f, py = p[1] + (q[1] - p[1]) * f, side = i % 2 ? 1 : -1;
    el('path', {d:leafD(px, py, (17 - 6 * u) * s, 5.5 * s, side > 0 ? -.45 - r() * .4 : -2.7 + r() * .4), fill:any(LEAF, r)}, L.leaf);
  }
  var top = pts[4];
  if (stage === 'bud'){
    [[0, 0], [-8, 10], [9, 16]].forEach(function(o, j){
      var bx = top[0] + o[0] * s, by = top[1] + o[1] * s;
      el('path', {d:leafD(bx, by + 6 * s, 10 * s, 3.6 * s, -1.57 + (r() - .5) * .5), fill:any(BLOOM, r)}, L.bloom);
      el('path', {d:leafD(bx, by + 7 * s, 6 * s, 3 * s, -1.57), fill:'#3c8f52'}, L.leaf);
    });
  } else if (stage === 'bloom'){
    flower(L, top[0], top[1], s * 1.1, any(BLOOM, r), r);
    flower(L, top[0] - 11 * s, top[1] + 14 * s, s * .8, any(BLOOM, r), r);
    flower(L, top[0] + 12 * s, top[1] + 20 * s, s * .85, any(BLOOM, r), r);
  }
}
/* a fern frond from (x,y): the midrib curls by bend per step, pinnae shorten toward the tip */
function fern(L, x, y, len, a, bend, r, col, s){
  s = s || 1;
  var n = 14, step = len / n, px = x, py = y, rib = [[x, y]], i;
  for (i = 1; i <= n; i++){
    a += bend; px += Math.cos(a) * step; py += Math.sin(a) * step; rib.push([px, py]);
    var u = i / n, pl = len * .2 * Math.sin(Math.PI * Math.min(1, u * 1.15)) + 3, pw = pl * .26;
    el('path', {d:leafD(px, py, pl, pw, a - 1.15), fill:col}, L.fern);
    el('path', {d:leafD(px, py, pl, pw, a + 1.15), fill:col}, L.fern);
  }
  el('path', {d:curve(rib), stroke:'#1f4f33', 'stroke-width':fx(2 * s), fill:'none', 'stroke-linecap':'round', opacity:.8}, L.stem);
}
/* a white-painted wooden label pushed into the soil */
function tag(L, x, y, r, s){
  s = s || 1; var a = (r() - .5) * 14;
  var g = grp(L.body, {transform:'rotate(' + fx(a) + ' ' + fx(x) + ' ' + fx(y) + ')'});
  el('path', {d:'M' + fx(x - 4 * s) + ' ' + fx(y) + ' L' + fx(x - 4 * s) + ' ' + fx(y - 22 * s) + ' L' + fx(x) + ' ' + fx(y - 26 * s) + ' L' + fx(x + 4 * s) + ' ' + fx(y - 22 * s) + ' L' + fx(x + 4 * s) + ' ' + fx(y) + 'Z', fill:'#f3ead6'}, g);
  el('path', {d:'M' + fx(x) + ' ' + fx(y - 20 * s) + ' l0 ' + fx(11 * s), stroke:'#3a2f25', 'stroke-width':fx(1.3 * s), 'stroke-linecap':'round', 'stroke-dasharray':fx(2.5 * s) + ' ' + fx(1.6 * s)}, g);
}
/* a slatted potting bench */
function bench(L, x0, x1, top, fl, r){
  var legs = [x0 + 24, x0 + (x1 - x0) * .5, x1 - 24];
  legs.forEach(function(x){ el('path', {d:rect(x - 8, top + 22, 16, fl - top - 22), fill:'#6a4429'}, L.body); });
  el('path', {d:rect(x0, fl - 44, x1 - x0, 10), fill:'#835634'}, L.body);
  el('path', {d:rect(x0 - 6, top - 9, x1 - x0 + 12, 10), fill:'#b07d4f'}, L.body);
  el('path', {d:rect(x0, top, x1 - x0, 24), fill:any(WOOD, r)}, L.body);
  for (var x = x0 + 90 + r() * 40; x < x1 - 40; x += 120 + r() * 60) el('path', {d:'M' + fx(x) + ' ' + fx(top + 1) + ' v22', stroke:'#5b3a22', 'stroke-width':2, opacity:.7}, L.body);
  el('path', {d:rect(x0, top + 16, x1 - x0, 8)}, L.shade);
  legs.forEach(function(x){ el('path', {d:rect(x + 2, top + 24, 6, fl - top - 24)}, L.shade); });
}
/* brick courses on a wall */
function bricks(par, r, x0, y0, x1, y1, ch, cw, cols){
  var by = {}, k, y, x;
  for (y = y0, k = 0; y < y1; y += ch, k++){
    for (x = x0 - (k % 2 ? cw / 2 : 0); x < x1; x += cw){
      var c = any(cols || BRICK, r); (by[c] = by[c] || []).push(rect(x + 1.2, y + 1.2, cw - 2.4, ch - 2.4));
    }
  }
  el('path', {d:rect(x0, y0, x1 - x0, y1 - y0), fill:'#c9a17a'}, par);
  for (k in by) el('path', {d:by[k].join(''), fill:k}, par);
}
/* brick paving in one-point perspective: courses of equal depth, joints running to the vanishing point */
function brickFloor(par, r, vp, y0, y1, x0, x1){
  var A = (y0 - vp[1]) * 20, kx = .085, by = {}, z, k = 0;
  el('path', {d:rect(x0, y0, x1 - x0, y1 - y0 + 10), fill:'#b48d6a'}, par);
  for (z = 20; ; z -= .5, k++){
    var ya = vp[1] + A / z, yb = vp[1] + A / (z - .5); if (ya > y1) break;
    var g = .05, yt = ya + (yb - ya) * g, ybt = yb - (yb - ya) * g, sa = (yt - vp[1]) * kx, sb = (ybt - vp[1]) * kx;
    var X = Math.floor((x0 - vp[0]) / sb) - 2, Xe = Math.ceil((x1 - vp[0]) / sa) + 2, off = k % 2 ? .5 : 0;
    for (var u = X; u < Xe; u++){
      var a = u + off + .04, b = u + off + 1 - .04, c = any(BRICK, r);
      (by[c] = by[c] || []).push(poly([[vp[0] + a * sa, yt], [vp[0] + b * sa, yt], [vp[0] + b * sb, ybt], [vp[0] + a * sb, ybt]]));
    }
  }
  for (var key in by) el('path', {d:by[key].join(''), fill:key}, par);
}
function vineOn(L, vine, r, bloom){
  el('path', {d:curve(vine), stroke:'#3f6b2e', 'stroke-width':3.4, fill:'none'}, L.stem);
  for (var i = 1; i < vine.length - 1; i++){
    var v = vine[i], w = vine[i + 1], flat = Math.abs(w[1] - v[1]) < Math.abs(w[0] - v[0]);
    for (var k = 0; k < 3; k++){
      var f = k / 3, lx = v[0] + (w[0] - v[0]) * f, ly = v[1] + (w[1] - v[1]) * f;
      el('path', {d:leafD(lx, ly, 24 + r() * 10, 8, (k % 2 ? -.5 : -2.6) + (r() - .5) * .6 + (flat ? 1.4 : 0)), fill:any(LEAF, r)}, L.leaf);
      if (bloom && k === 1) flower(L, lx + (r() - .5) * 14, ly + 6, 1.2, any(BLOOM, r), r);
      else if (!bloom && k === 1 && i % 3 === 0) el('path', {d:leafD(lx, ly, 9, 3, -1.2), fill:'#ff825f'}, L.bloom);
    }
  }
}
function layers(par){
  var L = {body:paint(par)};
  L.shade = grp(par, {fill:'#2b2a5a', opacity:.3, style:'mix-blend-mode:multiply'});
  L.stem = grp(par, {'stroke-linejoin':'round'});
  L.fern = paint(par); L.leaf = paint(par); L.bloom = paint(par);
  return L;
}

/* ---------- the glass in the end wall: a potted plant growing toward the sun ---------- */
function bigWindowSpec(P){
  var ix = P.x + 16, iy = P.y + 16, iw = P.w - 32, ih = P.h - 32, x0 = ix - 30, x1 = ix + iw + 30, yb = iy + ih + 30;
  function hill(y, a, ph){ var pts = []; for (var x = x0; x <= x1 + 1; x += (x1 - x0) / 6) pts.push([x, y + Math.sin(x * .02 + ph) * a]); return pts; }
  var h2 = hill(iy + 300, 14, 1), h3 = hill(iy + 400, 12, 3), h4 = hill(iy + 492, 6, 5);
  var cx = ix + iw / 2, stem = [[cx, iy + 470], [cx - 6, iy + 390], [cx + 4, iy + 300], [cx - 10, iy + 210], [cx - 20, iy + 150]];
  var shapes = [
    {ring:[ix + iw - 74, iy + 104, 26, 42, 10], glass:'sun', glass2:'ochre'},
    {d:circ(ix + iw - 74, iy + 104, 23), glass:'sun'},
    {d:'M' + fx(cx - 66) + ' ' + fx(iy + 474) + ' H' + fx(cx + 66) + ' L' + fx(cx + 52) + ' ' + fx(iy + ih + 4) + ' H' + fx(cx - 52) + 'Z', glass:'terra'},
    {d:rect(cx - 74, iy + 452, 148, 24), glass:'coral'}
  ];
  [[1, 432, -2.55, 66], [2, 404, -.55, 70], [2, 350, -2.7, 64], [3, 300, -.4, 62], [3, 250, -2.5, 56], [4, 196, -.6, 50]].forEach(function(l, i){
    var p = stem[l[0]], q = [p[0] + (i % 2 ? 4 : -3), iy + l[1] - 0];
    shapes.push({d:leafD(q[0], q[1], l[3], l[3] * .3, l[2]), glass:i % 2 ? 'moss' : 'leaf'});
  });
  function bloom(fx0, fy0, rad, g){
    for (var i = 0; i < 6; i++) shapes.push({d:leafD(fx0, fy0, rad, rad * .42, i / 6 * 6.283 + .3), glass:g});
    shapes.push({d:circ(fx0, fy0, rad * .3), glass:'sun'});
  }
  bloom(cx - 20, iy + 140, 44, 'magenta');
  bloom(cx + 92, iy + 232, 34, 'coral');
  bloom(cx - 104, iy + 268, 32, 'violet');
  return {
    bands:[
      {d:rect(x0, iy - 60, x1 - x0, ih + 120), glass:'ultra'},
      {d:under(h2, x0, x1, yb), glass:'teal', edge:curve(h2)},
      {d:under(h3, x0, x1, yb), glass:'aqua', edge:curve(h3)},
      {d:under(h4, x0, x1, yb), glass:'ochre', edge:curve(h4)}
    ],
    shapes:shapes,
    paint:curve(stem) + ' M' + fx(cx + 2) + ' ' + fx(iy + 300) + ' Q' + fx(cx + 50) + ' ' + fx(iy + 280) + ' ' + fx(cx + 92) + ' ' + fx(iy + 232) +
      ' M' + fx(cx - 4) + ' ' + fx(iy + 340) + ' Q' + fx(cx - 60) + ' ' + fx(iy + 320) + ' ' + fx(cx - 104) + ' ' + fx(iy + 268),
    paintW:5
  };
}
function lancetSpec(P, g){
  g = g || {};
  var ix = P.x + 12, iy = P.y + 12, iw = P.w - 24, ih = P.h - 24, x0 = ix - 30, x1 = ix + iw + 30, yb = iy + ih + 30, cx = ix + iw / 2;
  function hill(y, a){ return [[x0, y + a], [cx, y - a], [x1, y + a]]; }
  var h2 = hill(iy + ih * .38, 8), h3 = hill(iy + ih * .62, 6), h4 = hill(iy + ih * .84, 5);
  var shapes = [{ring:[cx, iy + iw * .62, iw * .16, iw * .3, 8], glass:g.ring || 'coral', glass2:'sun'}, {d:circ(cx, iy + iw * .62, iw * .14), glass:'sun'}];
  for (var i = 0; i < 5; i++) shapes.push({d:leafD(cx, iy + ih * (.42 + i * .11), iw * .36, iw * .11, i % 2 ? -.6 : -2.55), glass:i % 2 ? 'moss' : 'leaf'});
  return {
    bands:[
      {d:rect(x0, iy - 60, x1 - x0, ih + 120), glass:g.sky || 'violet'},
      {d:under(h2, x0, x1, yb), glass:'aqua', edge:curve(h2)},
      {d:under(h3, x0, x1, yb), glass:'teal', edge:curve(h3)},
      {d:under(h4, x0, x1, yb), glass:'ochre', edge:curve(h4)}
    ],
    shapes:shapes, paint:'M' + fx(cx) + ' ' + fx(iy + ih) + ' L' + fx(cx) + ' ' + fx(iy + ih * .4), paintW:3
  };
}
function ironColumn(par, x, y0, y1){
  el('path', {d:rect(x - 9, y0, 18, y1 - y0), fill:IRON}, par);
  el('path', {d:'M' + fx(x - 3) + ' ' + y0 + ' V' + y1, stroke:IRON2, 'stroke-width':3}, par);
  el('path', {d:rect(x - 14, y0, 28, 14) + rect(x - 15, y1 - 18, 30, 18), fill:IRON}, par);
}
function bracket(par, x, y, w, dir){
  /* a cast-iron spandrel: a quarter arch from column to beam with a ring in its corner */
  var ex = x + dir * w;
  el('path', {d:'M' + fx(x) + ' ' + fx(y + w) + ' Q' + fx(x) + ' ' + fx(y) + ' ' + fx(ex) + ' ' + fx(y) + ' L' + fx(x) + ' ' + fx(y) + 'Z', fill:'none', stroke:IRON, 'stroke-width':7}, par);
  el('circle', {cx:fx(x + dir * w * .28), cy:fx(y + w * .28), r:fx(w * .14), fill:'none', stroke:IRON, 'stroke-width':5}, par);
}


/* ---------- the glasshouse as one bounded picture: the hero (week one) and the closing band (full bloom) ---------- */
var GH = {P:{x:900, y:170, w:420, h:580}, yB:790, VP:[1110, 470]};
/* the picture's outline: an arch with an elliptical head, or a plain band when ry is 0 */
function frameD(x, y, w, h, ry){
  if (!ry) return rect(x, y, w, h);
  return 'M' + fx(x) + ' ' + fx(y + h) + ' V' + fx(y + ry) + ' A' + fx(w / 2) + ' ' + fx(ry) + ' 0 0 1 ' + fx(x + w) + ' ' + fx(y + ry) + ' V' + fx(y + h) + ' Z';
}
function glasshouse(svg, o){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var F = o.crop, r = rng(o.seed || 7), P = GH.P, yB = GH.yB, bloom = o.stage === 'bloom', band = !F.ry;
  var X0 = F.x - 60, X1 = F.x + F.w + 60, Y0 = F.y - 60, Y1 = F.y + F.h + 60, x, y;
  var defs = el('defs', {}, svg);
  var root = grp(svg, {'clip-path':clipPath(defs, frameD(F.x, F.y, F.w, F.h, F.ry))});
  var back = grp(root);
  /* whitewashed glazing: the panes are painted against the summer sun */
  el('path', {d:rect(X0, Y0, X1 - X0, yB - Y0), fill:'#dbe7dc'}, back);
  var ww = paint(back), cw = 112, ch = 136, gx = 1110 - 56 - cw * Math.ceil((1110 - 56 - X0) / cw), gy = 160 - ch * Math.max(2, Math.ceil((160 - Y0) / ch));
  /* a quiet zone is one plain pane: no grid inside it, and it ends on a bar of the grid */
  var Q = {x:F.quiet && F.quiet.x != null ? gx + cw * Math.ceil((F.quiet.x - gx) / cw) : null, y:F.quiet && F.quiet.y != null ? gy + ch * Math.ceil((F.quiet.y - gy) / ch) : null};
  for (y = gy; y < 760; y += ch) for (x = gx; x < X1; x += cw) if (!(Q.x != null && x < Q.x) && !(Q.y != null && y < Q.y)) el('path', {d:rect(x, y, cw, ch), fill:pick('wash', r)}, ww);
  streaks(back, X0, Y0, X1 - X0, yB - Y0, .35);
  var bars = '';
  for (x = gx; x < X1; x += cw) if (!(Q.x != null && x < Q.x)) bars += 'M' + x + ' ' + (Q.y != null ? Q.y : Y0) + ' V' + yB;
  for (y = gy; y < 760; y += ch) if (!(Q.y != null && y < Q.y)) bars += 'M' + (Q.x != null ? Q.x : X0) + ' ' + y + ' H' + X1;
  el('path', {d:bars, stroke:'#8fa79a', 'stroke-width':4, fill:'none', opacity:.6}, back);
  /* the wide band shows two iron columns either side of the bench and the bed */
  if (band) [-40, 1700].forEach(function(cx){ ironColumn(back, cx, Y0, yB); });
  /* the end window in its heavy iron surround */
  el('path', {d:arch(P.x - 12, P.y - 12, P.w + 24, P.h + 24), fill:IRON}, back);
  var win = panel(back, Object.assign({x:P.x, y:P.y, w:P.w, h:P.h, bw:16, lw:6, cellH:58, cellW:62, border:'ruby', border2:'sun', seed:3, lit:true, dim:true}, bigWindowSpec(P)));
  /* the dwarf wall and the brick floor, in shade so the thrown light reads */
  var wall = paint(back);
  el('path', {d:rect(X0, 740, X1 - X0, 13), fill:'#d3b98c'}, wall);
  bricks(wall, r, X0, 753, X1, yB, 12.4, 38);
  brickFloor(paint(back), r, GH.VP, yB, Y1, X0, X1);
  var fg0 = defs.appendChild(el('linearGradient', {id:'fshade' + (PID++), x1:0, y1:0, x2:0, y2:1}));
  el('stop', {offset:0, 'stop-color':'#2b2a5a', 'stop-opacity':.4}, fg0); el('stop', {offset:.5, 'stop-color':'#2b2a5a', 'stop-opacity':.26}, fg0); el('stop', {offset:1, 'stop-color':'#2b2a5a', 'stop-opacity':.16}, fg0);
  el('path', {d:rect(X0, yB, X1 - X0, Y1 - yB), fill:'url(#' + fg0.id + ')', style:'mix-blend-mode:multiply'}, back);
  surface(back, X0, Y0, X1 - X0, Y1 - Y0, .8);
  /* the hour: one glaze over the room, drawn before any light */
  var tint = el('path', {d:rect(X0, Y0, X1 - X0, Y1 - Y0), fill:'#8e9bd8', opacity:.2, style:'mix-blend-mode:multiply'}, root);
  /* light: the window itself, thrown on the floor; same panes, same order, lead gaps left dark */
  var pool = thrown(root, win.ref, clipPath(defs, rect(X0, yB + 2, X1 - X0, Y1 - yB)));

  /* ---------- the things in the room: few, with air around them ---------- */
  var front = grp(root), L = layers(front), stage = bloom ? 'bloom' : 'seed';
  /* left: the potting bench; at week one two pots of seedlings, at full bloom a row of flowers */
  bench(L, F.bench || (band ? 40 : 610), 880, 676, yB, r);
  (F.pots || (band ? [[150, 62, 56], [300, 70, 62], [450, 58, 52], [600, 72, 64], [760, 66, 60]] : [[705, 64, 58], [800, 72, 64]])).forEach(function(p, j){
    var soil = pot(L, p[0], 667, p[1], p[2], r);
    plant(L, p[0], soil, bloom ? 1.25 : 1.6, stage, r);
    if (j % 2 === 0) tag(L, p[0] + p[1] * .3, soil + 2, r, 1.2);
  });
  /* right: a low raised bed of ferns */
  bricks(L.body, r, 1430, 792, X1, 880, 11.6, 34);
  el('path', {d:rect(1424, 782, X1 - 1424, 12), fill:'#d3b98c'}, L.body);
  el('path', {d:rect(1430, 862, X1 - 1430, 18)}, L.shade);
  (band ? [[1480, 280, -1.9], [1540, 320, -1.55], [1620, 300, -1.3], [1760, 300, -1.75], [1860, 270, -1.4]] : [[1490, 280, -1.95], [1550, 310, -1.5]]).forEach(function(f){
    fern(L, f[0], 790, f[1], f[2], .02, r, any(['#1f6e4f', '#2a8060', '#3c8f52'], r), 1.1);
  });
  if (bloom){
    [[1500, 650], [1580, 700], [1660, 640], [1800, 690], [1880, 650]].forEach(function(p){ flower(L, p[0], p[1], 1.6, any(BLOOM, r), r); });
    vineOn(L, [[1700, 790], [1688, 700], [1712, 610], [1690, 520], [1712, 430], [1690, 340], [1706, 250], [1694, 140]], r, true);
  }
  surface(front, X0, Y0, X1 - X0, Y1 - Y0, .5);
  /* the picture meets the page on its own lead: the outline, with a faint sheen inside it */
  var lw = o.lw || 10;
  if (!o.noFrame){
    el('path', {d:frameD(F.x, F.y, F.w, F.h, F.ry), fill:'none', stroke:LEAD, 'stroke-width':fx(lw * 2)}, root);
    el('path', {d:frameD(F.x + lw * .5, F.y + lw * .5, F.w - lw, F.h - lw, F.ry ? F.ry - lw * .5 : 0), fill:'none', stroke:SHEEN, 'stroke-width':fx(Math.max(1, lw * .16)), opacity:.6}, root);
  }

  /* the sun, 07:00 to 19:00, as t from 0 to 1 */
  function mix(a, b, u){ var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), out = 0; for (var s = 16; s >= 0; s -= 8){ var ca = A >> s & 255, cb = B >> s & 255; out = out << 8 | Math.round(ca + (cb - ca) * u); } return '#' + (out | 0x1000000).toString(16).slice(1); }
  var lastT = 0;
  function draw(t, b){
    lastT = t;
    var e = Math.sin(Math.PI * t), az = 2 * t - 1;
    var fy = (.14 + .28 * (1 - e)) * (1 + .06 * b), sh = -az * fy * .55;
    pool.set(floorMatrix(yB, fy, sh, GH.VP[0]), Math.min(1, (.86 + .14 * e) * (1 + .07 * b)));
    /* the panes nearest the sun wake first */
    var sx = P.x + P.w * (.1 + .8 * t), sy = P.y + P.h * (.75 - .55 * e);
    win.cells.forEach(function(c){ var dx = c.cx - sx, dy = c.cy - sy; c.lit.setAttribute('opacity', fx3((.03 + .08 * e + .42 * Math.exp(-(dx * dx + dy * dy) / 16000) + (o.lift || 0)) * (1 + .3 * b))); });
    win.dim.setAttribute('opacity', fx3(.3 * (1 - smooth(0, .35, t)) + .12 * smooth(.85, 1, t)));
    var col = t < .5 ? mix('#8e9bd8', '#fff3dc', smooth(0, .5, t)) : mix('#fff3dc', '#f2a067', smooth(.5, 1, t));
    tint.setAttribute('fill', col);
    tint.setAttribute('opacity', fx3(t < .5 ? .24 - .2 * smooth(0, .5, t) : .04 + .24 * smooth(.5, 1, t)));
  }
  return {set:function(t){ draw(t, 0); }, breathe:function(b){ draw(lastT, b); }};
}
/*
  Fit the picture to its box. Tall boxes (the desktop hero) get an arched head over the window and a long floor;
  wide boxes (phones, the closing band) see the window, the bench and the floor side by side.
  The crop is in the room's own units; the lead outline stays about 7 CSS pixels wide at any size.
*/
function frameGH(svg, kind){
  var b = svg.getBoundingClientRect(), a = b.width / Math.max(1, b.height), F, H, W;
  if (a < 1){ W = 900; F = {x:1110 - W / 2, y:112, w:W, h:W / a}; F.ry = Math.min(W / 2 * .92, F.h * .42); }
  else { H = 940; F = {x:(kind === 'band' && a > 1.6 ? 1000 : 1110) - H * a / 2, y:110, w:H * a, h:H}; F.ry = kind === 'band' ? 0 : F.w * .16; }
  svg.setAttribute('viewBox', [F.x, F.y, F.w, F.h].map(fx).join(' '));
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  F.lw = 7 * F.w / Math.max(1, b.width);
  F.key = kind + ':' + Math.round(a * 40) + ':' + Math.round(b.width / 24);
  return F;
}

/* ---------- round 4: the closing band, full bleed. The room at 19:00, full bloom. The words sit on the whitewashed glass above and left ---------- */
function frameClose(svg){
  var b = svg.getBoundingClientRect(), a = b.width / Math.max(1, b.height), F, H, W;
  if (a < 1.3){
    /* portrait and tablets: a tall crop, with a deep stretch of whitewash over the window for the words */
    H = 1500; W = H * a; F = {x:1000 - W / 2, y:-500, w:W, h:H, ry:0, pots:[[715, 64, 58], [810, 72, 64]], bench:610, quiet:{y:160}};
  } else {
    /* wide: the window stands right of centre, the whitewashed wall and a low bench fill the left */
    H = 860; W = H * a; F = {x:1110 - .7 * W, y:100, w:W, h:H, ry:0, pots:[[520, 70, 62], [660, 76, 66], [790, 64, 58]], bench:400, quiet:{x:820}};
  }
  svg.setAttribute('viewBox', [F.x, F.y, F.w, F.h].map(fx).join(' '));
  svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  F.key = 'close:' + Math.round(a * 40) + ':' + Math.round(b.width / 24);
  return F;
}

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
  el('path', {d:bars, stroke:'#7d978a', 'stroke-width':4, fill:'none', opacity:.6}, back);
  /* the roof: two curved ribs with cast rings between them */
  var iron = grp(back, {fill:'none'});
  /* round 3: on phones the ribs would cross the words, so only the beam and the columns are drawn */
  if (!portrait){
  el('path', {d:'M40 160 A770 760 0 0 1 1580 160', stroke:IRON, 'stroke-width':24}, iron);
  el('path', {d:'M40 160 A770 760 0 0 1 1580 160', stroke:IRON2, 'stroke-width':4, transform:'translate(0 -6)'}, iron);
  el('path', {d:'M96 160 A714 700 0 0 1 1524 160', stroke:IRON, 'stroke-width':10}, iron);
  for (var i = 1; i < 30; i++){
    var a = Math.PI * i / 30, rx = 742, ry = 730;
    el('circle', {cx:fx(810 - Math.cos(a) * rx), cy:fx(160 - Math.sin(a) * ry), r:12, stroke:IRON, 'stroke-width':4}, iron);
  }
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
  var bk = grp(svg, {'class':'basket'}), BL = layers(bk);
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
    svg.setAttribute('viewBox', fx(1110 - 433.5) + ' ' + fx(790 - .70 * H) + ' 867 ' + fx(H));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    return true;
  }
  svg.setAttribute('viewBox', '0 0 1600 1000');
  svg.setAttribute('preserveAspectRatio', 'xMaxYMid slice');
  return false;
}
