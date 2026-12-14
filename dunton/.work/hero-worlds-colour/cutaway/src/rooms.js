/* ---------- one floor of the house, drawn at the section's own pixel size, around its words and its window ---------- */
function Room(svg, W, H, seed){
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('preserveAspectRatio', 'none');
  var root = grp(svg);
  var D = {svg:svg, root:root, W:W, H:H, r:rng(seed), res:[], phone:W < 700};
  D.u = Math.max(.74, Math.min(1.08, W / 1440));
  D.wt = D.phone ? 10 : 22;
  D.top = 12; D.fl = H - 12;
  D.Wl = level(root, -28, 'pencil'); D.Sk = level(root, -24, 'pencilL'); D.Bk = level(root, -32, 'pencil');
  D.Ob = level(root, -26, 'pencil'); D.Fr = level(root, -30, 'pencilH');
  D.S = grp(root); D.Tp = level(root, -28, 'pencil'); D.ink = inkGroup(root);
  return D;
}
function reserve(D, q, m){ m = m == null ? 10 : m; D.res.push({x:q.x - m, y:q.y - m, w:q.w + 2 * m, h:q.h + 2 * m}); }
function free(D, x, y, w, h){
  if (x < D.wt + 4 || x + w > D.W - D.wt - 4 || y < D.top + 4 || y + h > D.fl + 1) return false;
  return D.res.every(function(q){ return x + w <= q.x || x >= q.x + q.w || y + h <= q.y || y >= q.y + q.h; });
}
function shell(D, col, k, sc, so){
  var W = D.W, H = D.H, u = D.u;
  pc(D.Wl, R(0, 0, W, H), col, 1, k);
  if (sc){ var d = '', step = 36 * u; for (var x = D.wt + 12; x < W; x += step) d += R(x, 0, 12 * u, H); pen(D.Wl, d, sc, so); }
  pc(D.Bk, R(0, D.top, W, 12 * u), P.cream, 1, .25);
  pc(D.Bk, R(0, D.fl - 20 * u, W, 20 * u), P.woodL, 1, .35);
  line(D.Bk.ink, 'M0 ' + fx(D.top + 12 * u) + 'H' + W + 'M0 ' + fx(D.fl - 20 * u) + 'H' + W, .9, .6);
  poche(D.S, R(0, 0, D.wt, H) + R(W - D.wt, 0, D.wt, H));
  line(D.ink, 'M' + D.wt + ' 0V' + H + 'M' + (W - D.wt) + ' 0V' + H, 1.8, .9);
}
/* fill the free wall and floor with small drawn things, never behind the words */
var WALL = {
  pic:{w:76, h:58, draw:function(D, x, y, w, h){ picture(D.Bk, x, y, w, h, pick(D.r, ['hills', 'sea', 'plan']), pick(D.r, [P.woodL, P.brass, P.cream])); }},
  clock:{w:50, h:50, draw:function(D, x, y, w){ clock(D.Bk, x + w / 2, y + w / 2, w / 2 - 5); }},
  shelf:{w:132, h:66, draw:function(D, x, y, w, h){ shelf(D.Bk, x, y + h - 8 * D.u, w, D.u); books(D.Ob, x + 6, x + w - 6, y + h - 8 * D.u, h - 12 * D.u, D.r); }},
  win:{w:74, h:96, draw:function(D, x, y, w, h){ winView(D.Bk, x + 6, y + 6, w - 12, h - 18, D.r); }},
  pins:{w:96, h:70, draw:function(D, x, y, w, h){
    pc(D.Bk, R(x, y, w, h), P.ochre, 1, .4); var d = R(x, y, w, h), r = D.r;
    for (var i = 0; i < 4; i++){ var px = x + 6 + (i % 2) * w * .48, py = y + 6 + Math.floor(i / 2) * h * .46, c = R(px, py, w * .42, h * .38); pc(D.Ob, c, pick(r, [P.cream, P.sunL, P.rose, P.mint]), 1, .05); pc(D.Fr, E(px + w * .21, py + 3, 2.6), pick(r, BR), 1, .1); d += c; }
    line(D.Bk.ink, d, .8, .8);
  }}
};
var FLOORK = {
  plant:{w:58, h:100, draw:function(D, x, w){ plant(D.Ob, x + w / 2, D.fl - 4, D.u * 1.15, pick(D.r, [P.coral, P.violet, P.sun, P.ultra]), D.r); }},
  chair:{w:104, h:84, draw:function(D, x){ armchair(D.Bk, x + 10, D.fl - 4, D.u, pick(D.r, [P.coral, P.magenta, P.teal, P.sun])); }},
  side:{w:74, h:130, draw:function(D, x, w){ table(D.Bk, x + 6, D.fl - 4, w - 12, 58 * D.u, D.u); deskLamp(D.Ob, x + w / 2, D.fl - 4 - 58 * D.u, D.u * .8, pick(D.r, [P.violet, P.teal, P.magenta]), 1); }},
  crates:{w:84, h:80, draw:function(D, x, w){ crate(D.Bk, x, D.fl - 4, w, 40 * D.u, P.woodL); crate(D.Bk, x + 10, D.fl - 4 - 40 * D.u, w - 20, 34 * D.u, P.ochre); }},
  jars:{w:92, h:70, draw:function(D, x, w){ table(D.Bk, x, D.fl - 4, w, 34 * D.u, D.u, P.wood); for (var i = 0; i < 3; i++) jar(D.Ob, x + 18 + i * (w - 36) / 2, D.fl - 4 - 34 * D.u, D.u, pick(D.r, [P.magenta, P.sun, P.coral, P.violet, P.teal])); }},
  boxes:{w:70, h:96, draw:function(D, x, w){ var r = D.r, y = D.fl - 4; for (var i = 0; i < 3; i++){ var c = pick(r, BR), b = R(x + i * 3, y - 30 * D.u, w - 6, 30 * D.u); pc(D.Bk, b, c, 1, .3); pc(D.Ob, R(x + w * .3 + i * 3, y - 22 * D.u, w * .34, 10 * D.u), P.cream, 1, .05); line(D.Bk.ink, b, .9, .85); y -= 30 * D.u; } }},
  bike:{w:150, h:96, draw:function(D, x, w){ var s = D.u, b = D.fl - 4, w1 = E(x + 30 * s, b - 28 * s, 27 * s), w2 = E(x + 118 * s, b - 28 * s, 27 * s), fr = 'M' + fx(x + 30 * s) + ' ' + fx(b - 28 * s) + 'L' + fx(x + 62 * s) + ' ' + fx(b - 62 * s) + 'L' + fx(x + 104 * s) + ' ' + fx(b - 62 * s) + 'L' + fx(x + 118 * s) + ' ' + fx(b - 28 * s) + 'M' + fx(x + 62 * s) + ' ' + fx(b - 62 * s) + 'L' + fx(x + 76 * s) + ' ' + fx(b - 28 * s) + 'L' + fx(x + 104 * s) + ' ' + fx(b - 62 * s) + 'M' + fx(x + 76 * s) + ' ' + fx(b - 28 * s) + 'L' + fx(x + 30 * s) + ' ' + fx(b - 28 * s);
    el('path', {d:fr, stroke:P.sun, 'stroke-width':5 * s, fill:'none'}, D.Ob.pen); pc(D.Ob, R(x + 96 * s, b - 92 * s, 30 * s, 18 * s), P.teal, 1, .3);
    line(D.Ob.ink, w1 + w2 + fr + R(x + 96 * s, b - 92 * s, 30 * s, 18 * s) + 'M' + fx(x + 58 * s) + ' ' + fx(b - 70 * s) + 'h' + fx(14 * s) + 'M' + fx(x + 104 * s) + ' ' + fx(b - 62 * s) + 'l' + fx(-4 * s) + ' ' + fx(-12 * s) + 'h' + fx(12 * s), 1.2, .85); }},
  bench:{w:150, h:70, draw:function(D, x, w){ var s = D.u, b = D.fl - 4, d = R(x, b - 40 * s, w, 8 * s) + R(x, b - 66 * s, w, 7 * s) + R(x + 10 * s, b - 32 * s, 7 * s, 32 * s) + R(x + w - 17 * s, b - 32 * s, 7 * s, 32 * s); pc(D.Ob, d, P.violet, 1, .3); pc(D.Fr, E(x + w * .3, b - 50 * s, 18 * s, 8 * s), P.sun, 1, .2); line(D.Ob.ink, d + E(x + w * .3, b - 50 * s, 18 * s, 8 * s), 1, .85); }},
  pots:{w:96, h:80, draw:function(D, x, w){ var s = D.u, r = D.r; for (var i = 0; i < 3; i++){ var px = x + 16 * s + i * 30 * s, b = D.fl - 4, p = poly([[px - 11 * s, b - 24 * s], [px + 11 * s, b - 24 * s], [px + 8 * s, b], [px - 8 * s, b]]); pc(D.Ob, p, pick(r, [P.coral, P.ochre, P.brick]), 1, .3); for (var f = 0; f < 4; f++){ var fl = E(px + (f - 1.5) * 7 * s, b - (36 + r() * 18) * s, 5 * s); pc(D.Fr, fl, pick(r, [P.magenta, P.sun, P.violet, P.cream]), 1, .1); line(D.Fr.ink, fl, .6, .6); } pen(D.Ob, R(px - 9 * s, b - 34 * s, 18 * s, 10 * s), P.leaf, .9); line(D.Ob.ink, p, 1, .85); } }},
  umb:{w:44, h:110, draw:function(D, x, w){ var s = D.u; pc(D.Bk, R(x + 6, D.fl - 4 - 46 * s, w - 12, 46 * s), P.ultra, 1, .35); line(D.Bk.ink, R(x + 6, D.fl - 4 - 46 * s, w - 12, 46 * s), 1, .85); umbrella(D.Ob, x + w * .4, D.fl - 4 - 30 * s, s, P.coral); umbrella(D.Ob, x + w * .62, D.fl - 4 - 28 * s, s * .9, P.sun); }}
};
var CAP = {clock:1, win:2, pic:3, pins:1, shelf:2, plant:2, chair:1, side:1, crates:2, jars:1, boxes:2, umb:1, bike:1, bench:1, pots:2};
function decorate(D, wall, floor, density){
  var r = D.r, u = D.u, x, n = {};
  function ok(k){ n[k] = (n[k] || 0) + 1; return n[k] <= (CAP[k] || 2); }
  if (floor && floor.length){
    x = D.wt + 18 * u;
    while (x < D.W - D.wt - 40 * u){
      var kn = pick(r, floor), k = FLOORK[kn], w = k.w * u, h = k.h * u;
      if (free(D, x, D.fl - h, w, h) && ok(kn)){ k.draw(D, x, w, h); reserve(D, {x:x, y:D.fl - h, w:w, h:h}, 4); x += w + (60 + r() * 120) * u; }
      else x += 22 * u;
    }
  }
  if (wall && wall.length){
    for (var y = D.top + 40 * u; y < D.fl - 120 * u; y += 104 * u){
      for (x = D.wt + 26 * u + r() * 30 * u; x < D.W - D.wt - 60 * u; x += 118 * u + r() * 40 * u){
        if (r() > (density || .55)) continue;
        var kn2 = pick(r, wall), kk = WALL[kn2], ww = kk.w * u, hh = kk.h * u, yy = y + (r() - .5) * 20 * u;
        if (free(D, x, yy, ww, hh) && ok(kn2)){ kk.draw(D, x, yy, ww, hh); reserve(D, {x:x, y:yy, w:ww, h:hh}, 14 * u); }
      }
    }
  }
}
function pendants(D, col, n){
  var u = D.u, step = D.W / (n + 1);
  for (var i = 1; i <= n; i++){
    var x = step * i + (D.r() - .5) * 60 * u, len = (40 + D.r() * 50) * u;
    if (free(D, x - 24 * u, D.top + 10, 48 * u, len + 40 * u)){ pendant(D.Ob, x, D.top + 12 * u, len, col, u); reserve(D, {x:x - 24 * u, y:D.top, w:48 * u, h:len + 40 * u}, 30 * u); }
  }
}
function floorStrip(D, kind){
  var W = D.W, y = D.fl - 6 * D.u, d = '';
  if (kind === 'check'){ for (var x = 0, i = 0; x < W; x += 14 * D.u, i++) if (i % 2 === 0) d += R(x, y, 14 * D.u, 6 * D.u); flat(D.Bk.ink, d, P.ink, .55); return; }
  pc(D.Bk, R(0, y, W, 6 * D.u), kind === 'stone' ? P.stoneD : P.wood, 1, .35);
  for (x = 0; x < W; x += (kind === 'stone' ? 90 : 60) * D.u) d += 'M' + fx(x) + ' ' + fx(y) + 'v' + fx(6 * D.u);
  line(D.Bk.ink, d, .7, .6);
}

/* 10:40 — the main room under the roof: the House Project desk, the real window standing on it */
function drawMain(D, q){
  var W = D.W, H = D.H, u = D.u, r = D.r, sh = q.sheet, hd = q.head, fg = q.fig;
  reserve(D, sh, 12); reserve(D, hd, 12); reserve(D, fg, 12);
  shell(D, P.sun, .48, P.ochre, .16);
  var ry = Math.max(150, Math.min(sh.y - 44, H * .4)), rx = W * .5, rtop = -50, t = 30 * u + 16;
  var slope = (ry - rtop) / (rx - D.wt);
  function yIn(x){ return rtop + Math.abs(x - rx) * slope; }
  /* sky above the roof, a little weather */
  pc(D.Sk, 'M-10 -10H' + (W + 10) + 'V' + fx(yIn(W + 10) - t) + 'L' + fx(rx) + ' ' + fx(rtop - t) + 'L-10 ' + fx(yIn(-10) - t) + 'Z', P.sky, .9, .5);
  [[.12, .3], [.86, .32], [.95, .1]].forEach(function(c){ var cx = W * c[0], cy = yIn(cx) - t - 34 * u; if (cy > 30 * u) cloud(D.Bk, cx, cy, 110 * u); });
  /* light from the skylight falls across the back wall */
  var sx = rx + (W - rx) * .3, sx2 = sx + Math.max(70, 120 * u);
  pen(D.Sk, poly([[sx, yIn(sx)], [sx2, yIn(sx2)], [sx2 - 40 * u, sh.y + 40], [sx - 220 * u, sh.y + 40]]), P.cream, .55);
  /* the roof, cut through: tiles and battens, purlins boxed and crossed */
  var band = 'M-10 ' + fx(yIn(-10) - t) + 'L' + fx(rx) + ' ' + fx(rtop - t) + 'L' + fx(W + 10) + ' ' + fx(yIn(W + 10) - t) + 'V' + fx(yIn(W + 10)) + 'L' + fx(rx) + ' ' + fx(rtop) + 'L-10 ' + fx(yIn(-10)) + 'Z';
  el('path', {d:band, fill:'url(#roofHatch)'}, D.S);
  line(D.ink, band, 1.8, .92);
  var tiles = '';
  for (var x = -10; x < W + 10; x += 22 * u){ var y0 = yIn(x) - t; tiles += 'M' + fx(x) + ' ' + fx(y0) + 'q' + fx(11 * u) + ' ' + fx(-7 * u) + ' ' + fx(22 * u) + ' ' + fx(x < rx ? -22 * u * slope : 22 * u * slope); }
  el('path', {d:tiles, fill:'none', stroke:P.coral, 'stroke-width':5 * u}, D.Tp.pen);
  line(D.Tp.ink, tiles, .9, .7);
  for (x = D.wt + 120 * u; x < W - D.wt - 60 * u; x += 210 * u){
    if (Math.abs(x - rx) < 60 * u) continue;
    var py = yIn(x) + 2;
    pc(D.Tp, R(x - 10 * u, py, 20 * u, 22 * u), P.woodL, 1, .3); cutTimber(D.Tp.ink, x - 10 * u, py, 20 * u, 22 * u);
  }
  pc(D.Tp, R(rx - 11 * u, Math.max(-20, rtop), 22 * u, 26 * u), P.woodL, 1, .3);
  /* the skylight in the slope */
  var sky = poly([[sx, yIn(sx) - t], [sx2, yIn(sx2) - t], [sx2, yIn(sx2)], [sx, yIn(sx)]]);
  pc(D.Tp, sky, P.skyL, 1, .2);
  line(D.Tp.ink, sky + 'M' + fx((sx + sx2) / 2) + ' ' + fx(yIn((sx + sx2) / 2) - t) + 'V' + fx(yIn((sx + sx2) / 2)), 1.2, .9);
  /* the round window in the gable wall, centre back */
  var gap = sh.y - D.top - 40, rr = Math.min(64 * u, gap / 2 - 20), cy = D.top + 20 + gap / 2;
  if (rr > 22 && free(D, rx - rr - 10, cy - rr - 10, 2 * rr + 20, 2 * rr + 20)){
    pc(D.Bk, E(rx, cy, rr + 9 * u), P.cream, 1, .2); pc(D.Bk, E(rx, cy, rr), P.sky, 1, .4);
    pc(D.Ob, E(rx + rr * .3, cy - rr * .2, rr * .32, rr * .13), P.cream, 1, .1);
    line(D.Bk.ink, E(rx, cy, rr + 9 * u) + E(rx, cy, rr) + 'M' + fx(rx) + ' ' + fx(cy - rr) + 'V' + fx(cy + rr) + 'M' + fx(rx - rr) + ' ' + fx(cy) + 'H' + fx(rx + rr), 1.2, .85);
    reserve(D, {x:rx - rr, y:cy - rr, w:2 * rr, h:2 * rr}, 16);
  }
  /* the desk: its top just below the window, its drawers, its legs */
  var dx0 = Math.max(D.wt + 4, sh.x - 130 * u), dx1 = Math.min(W - D.wt - 4, sh.x + sh.w + 130 * u), dy = sh.y + sh.h - 4, dt = 16 * u;
  var dtop = R(dx0, dy, dx1 - dx0, dt), apron = R(dx0 + 14 * u, dy + dt, dx1 - dx0 - 28 * u, 46 * u);
  pc(D.Fr, dtop, P.woodL, 1, .3); pc(D.Bk, apron, P.wood, 1, .35);
  var dd = dtop + apron, knobs = '', legs = '', nd = Math.max(2, Math.round((dx1 - dx0) / (260 * u)));
  for (var i = 0; i < nd; i++){ var w0 = (dx1 - dx0 - 28 * u) / nd, ax = dx0 + 14 * u + i * w0; dd += R(ax + 6 * u, dy + dt + 6 * u, w0 - 12 * u, 34 * u); knobs += E(ax + w0 / 2, dy + dt + 23 * u, 4 * u); }
  pc(D.Bk, knobs, P.brass, 1, .2);
  var lt = dy + dt + 46 * u;
  if (lt < D.fl - 20){ [dx0 + 18 * u, dx1 - 34 * u].forEach(function(lx){ legs += 'M' + fx(lx) + ' ' + fx(lt) + 'h' + fx(16 * u) + 'l' + fx(-3 * u) + ' ' + fx(D.fl - 4 - lt) + 'h' + fx(-10 * u) + 'Z'; }); pc(D.Bk, legs, P.wood, 1, .35); }
  line(D.Fr.ink, dtop, 1.2, .9); line(D.Bk.ink, dd + knobs + legs, 1.1, .85);
  reserve(D, {x:dx0, y:dy, w:dx1 - dx0, h:D.fl - dy}, 6);
  /* things on the desk, either side of the window */
  var lz = sh.x - dx0, rz = dx1 - sh.x - sh.w;
  if (lz > 60 * u){ jarPencils(D.Fr, dx0 + 16 * u, dy, u * 1.1, r); if (lz > 110 * u) swatchFan(D.Fr, dx0 + 76 * u, dy, u * 1.1); }
  if (rz > 60 * u){ deskLamp(D.Fr, sh.x + sh.w + rz * .55, dy, u * 1.25, P.coral, -1); mug(D.Fr, dx1 - 30 * u, dy, u * 1.1, P.teal); }
  /* the rug under it all */
  var rug = R(Math.max(D.wt, dx0 - 50 * u), D.fl - 9 * u, Math.min(W - 2 * D.wt, dx1 - dx0 + 100 * u), 9 * u);
  pc(D.Fr, rug, P.magenta, 1, .25); line(D.Fr.ink, rug, .9, .8);
  /* a tall bookcase on the left, a plan chest and a palm on the right */
  var bx0 = D.wt + 14 * u, bx1 = sh.x - 18 * u;
  if (bx1 - bx0 > 80 * u){
    var btop = Math.max(hd.y + hd.h + 30, yIn(bx1) + 20, D.top + 30), bh = dy - btop;
    if (bh > 160 * u){
      pc(D.Bk, R(bx0, btop, bx1 - bx0, bh), P.wood, 1, .35);
      line(D.Bk.ink, R(bx0, btop, bx1 - bx0, bh), 1.2, .85);
      reserve(D, {x:bx0, y:btop, w:bx1 - bx0, h:bh}, 12);
      for (var sy = btop + 96 * u; sy < btop + bh - 10; sy += 96 * u){ books(D.Ob, bx0 + 8 * u, bx1 - 8 * u, sy, 80 * u, r); shelf(D.Ob, bx0 + 4 * u, sy, bx1 - bx0 - 8 * u, u * .8); }
    }
  }
  decorate(D, ['pic', 'pins', 'clock'], ['plant', 'boxes', 'plant'], .6);
}

/* 12:10 — the Projects room: a cabinet of Projects, the list pinned to its door */
function drawProjects(D, q){
  var W = D.W, u = D.u, r = D.r, sh = q.sheet;
  reserve(D, q.text, 12); reserve(D, q.cap, 10);
  shell(D, P.teal, .48, P.viridian, .15);
  floorStrip(D, 'boards');
  /* a high shelf of box files right across the room */
  var sy = Math.min(q.text.y, sh.y) - 34 * u;
  if (sy > D.top + 90 * u){
    var bh = Math.min(86 * u, sy - D.top - 30 * u);
    shelf(D.Bk, D.wt, sy, W - 2 * D.wt, u);
    boxFiles(D.Ob, D.wt + 16 * u, W - D.wt - 16 * u, sy, bh, r);
    reserve(D, {x:0, y:sy - bh, w:W, h:bh + 14 * u}, 6);
  }
  /* the tall cabinet: cubbies of folders round the pinned list, drawers below */
  var cx = sh.x - 50 * u, cw = sh.w + 100 * u, cy = Math.max(D.top + 30, sh.y - 74 * u), ch = D.fl - 4 - cy;
  pc(D.Bk, R(cx - 10 * u, cy - 16 * u, cw + 20 * u, 16 * u), P.wood, 1, .3);
  var cub = sh.y + sh.h + 40 * u - cy;
  pigeonholes(D.Bk, cx, cy, cw, Math.min(cub, ch - 40 * u), Math.max(3, Math.round(cw / (54 * u))), Math.max(3, Math.round(cub / (60 * u))), r);
  var low = cy + cub, lh = D.fl - 4 - low - 14 * u;
  if (lh > 50 * u) drawerBank(D.Bk, cx, low, cw, lh, 3, Math.max(1, Math.round(lh / (56 * u))), P.ochre, r);
  pc(D.Bk, R(cx, D.fl - 18 * u, cw, 14 * u), P.woodD, 1, .35);
  line(D.Bk.ink, R(cx - 10 * u, cy - 16 * u, cw + 20 * u, 16 * u) + R(cx, D.fl - 18 * u, cw, 14 * u), 1.1, .85);
  reserve(D, {x:cx - 10 * u, y:cy - 16 * u, w:cw + 20 * u, h:D.fl - cy + 16 * u}, 10);
  pendants(D, P.magenta, 3);
  decorate(D, ['pic', 'win', 'clock', 'pins'], ['chair', 'plant', 'side'], .6);
}

/* 13:30 — the hall: the note pinned on the inner door */
function drawHall(D, q){
  var W = D.W, u = D.u, r = D.r, sh = q.sheet;
  reserve(D, q.text, 12); reserve(D, q.cap, 10);
  shell(D, P.coral, .48, P.brick, .12);
  /* the dado: panelled below, papered above */
  var dy = D.fl - 150 * u, pan = '';
  pc(D.Bk, R(0, dy, W, D.fl - dy - 20 * u), P.brick, 1, .45);
  for (var x = D.wt + 14 * u; x < W - D.wt - 70 * u; x += 96 * u) pan += R(x, dy + 18 * u, 80 * u, D.fl - dy - 58 * u);
  pc(D.Ob, pan, P.coral, .6, .5);
  pc(D.Fr, R(0, dy - 8 * u, W, 10 * u), P.cream, 1, .25);
  line(D.Fr.ink, R(0, dy - 8 * u, W, 10 * u), .9, .8); line(D.Ob.ink, pan, .8, .55);
  floorStrip(D, 'check');
  /* the door: architrave, a lit transom over it, panels, the brass */
  var dw = sh.w + 120 * u, dx = sh.x + sh.w / 2 - dw / 2, dtop = Math.max(D.top + 100 * u, sh.y - 96 * u), dbot = D.fl - 4, ar = 20 * u;
  var arch = R(dx - ar, dtop - 76 * u, dw + 2 * ar, dbot - dtop + 76 * u);
  pc(D.Fr, arch, P.cream, 1, .2);
  var tr = 'M' + fx(dx) + ' ' + fx(dtop - 6 * u) + 'V' + fx(dtop - 40 * u) + 'Q' + fx(dx + dw / 2) + ' ' + fx(dtop - 86 * u) + ' ' + fx(dx + dw) + ' ' + fx(dtop - 40 * u) + 'V' + fx(dtop - 6 * u) + 'Z';
  pc(D.Fr, tr, P.sunL, 1, .06);
  var bars = '';
  for (var i = 1; i < 6; i++) bars += 'M' + fx(dx + dw / 2) + ' ' + fx(dtop - 6 * u) + 'L' + fx(dx + dw * i / 6) + ' ' + fx(dtop - 40 * u - Math.sin(i / 6 * Math.PI) * 24 * u);
  line(D.Fr.ink, arch + tr + bars, 1.1, .85);
  var dr = grp(D.root);
  var DL = level(dr, -30, 'pencil');
  door(DL, dx, dtop, dw, dbot - dtop, P.violet);
  var kx = dx + dw - 30 * u, ky = Math.min(dbot - 60 * u, sh.y + sh.h + 70 * u);
  pc(DL, E(kx, ky, 9 * u) + R(kx - 5 * u, ky + 18 * u, 10 * u, 22 * u), P.brass, 1, .2);
  line(DL.ink, E(kx, ky, 9 * u) + R(kx - 5 * u, ky + 18 * u, 10 * u, 22 * u) + E(kx, ky + 27 * u, 2 * u), 1, .85);
  reserve(D, {x:dx - ar, y:dtop - 90 * u, w:dw + 2 * ar, h:dbot - dtop + 90 * u}, 12);
  /* a lantern over the door */
  var pl = dtop - 96 * u - D.top - 12 * u;
  if (pl > 30) pendant(D.Ob, dx + dw / 2, D.top + 12 * u, pl - 30 * u, P.brass, u);
  /* coats on their hooks, where the wall is free */
  var hx = q.text.x, hy = q.text.y - 150 * u;
  if (!free(D, hx, hy, 190 * u, 130 * u)){ hx = D.wt + 30 * u; }
  if (free(D, hx, hy, 190 * u, 130 * u)){
    pc(D.Bk, R(hx, hy, 190 * u, 9 * u), P.wood, 1, .3); line(D.Bk.ink, R(hx, hy, 190 * u, 9 * u), .9, .85);
    coat(D.Ob, hx + 36 * u, hy + 9 * u, u * 1.1, P.magenta); coat(D.Ob, hx + 96 * u, hy + 9 * u, u, P.teal); coat(D.Ob, hx + 154 * u, hy + 9 * u, u * 1.05, P.sun);
    reserve(D, {x:hx, y:hy, w:190 * u, h:130 * u}, 12);
  }
  decorate(D, ['pic', 'clock', 'pic'], ['umb', 'side', 'plant'], .55);
}

/* 15:00 — Steward's room: pigeonholes and trays, a suggestion waiting in the middle */
function drawSteward(D, q){
  var W = D.W, u = D.u, r = D.r, sh = q.sheet;
  reserve(D, q.text, 12); reserve(D, q.cap, 10);
  shell(D, P.violet, .54, P.violetD, .14);
  floorStrip(D, 'boards');
  /* the bureau: pigeonholes above, a writing top, drawers below */
  var cx = sh.x - 56 * u, cw = sh.w + 112 * u, cy = Math.max(D.top + 30, sh.y - 70 * u), top = sh.y + sh.h + 44 * u;
  pigeonholes(D.Bk, cx, cy, cw, top - cy, Math.max(4, Math.round(cw / (58 * u))), Math.max(3, Math.round((top - cy) / (58 * u))), r);
  pc(D.Bk, R(cx - 10 * u, cy - 16 * u, cw + 20 * u, 16 * u), P.wood, 1, .3);
  var bx = cx - 90 * u, bw = cw + 180 * u;
  bx = Math.max(D.wt + 6, bx); bw = Math.min(W - D.wt - 6 - bx, bw);
  var wt = R(bx, top, bw, 16 * u);
  pc(D.Fr, wt, P.woodL, 1, .3);
  var dtop = top + 16 * u, dh = D.fl - 4 - dtop - 16 * u;
  if (dh > 40 * u) drawerBank(D.Bk, bx + 12 * u, dtop, bw - 24 * u, dh, Math.max(2, Math.round(bw / (150 * u))), Math.max(1, Math.round(dh / (60 * u))), P.wood, r);
  line(D.Fr.ink, wt + R(cx - 10 * u, cy - 16 * u, cw + 20 * u, 16 * u), 1.1, .85);
  /* on the writing top: the trays, a bell, the tea */
  var lz = cx - bx, rz = bx + bw - cx - cw;
  if (lz > 70 * u) trays(D.Fr, bx + 10 * u, top, Math.min(lz - 20 * u, 84 * u), u * 1.1, [P.sun, P.coral, P.teal]);
  if (rz > 60 * u){ bell(D.Fr, cx + cw + rz * .35, top, u * 1.2); if (rz > 120 * u) teapot(D.Fr, cx + cw + rz * .74, top, u, P.magenta); }
  reserve(D, {x:Math.min(bx, cx - 10 * u), y:cy - 16 * u, w:Math.max(bw, cw + 20 * u), h:D.fl - cy + 16 * u}, 10);
  if (lz <= 70 * u && free(D, D.wt + 20 * u, D.fl - 140 * u, 140 * u, 140 * u)){
    table(D.Bk, D.wt + 20 * u, D.fl - 4, 130 * u, 60 * u, u); trays(D.Fr, D.wt + 40 * u, D.fl - 4 - 60 * u, 90 * u, u * 1.1, [P.sun, P.coral, P.teal]);
    reserve(D, {x:D.wt + 20 * u, y:D.fl - 140 * u, w:140 * u, h:140 * u}, 10);
  }
  pendants(D, P.viridian, 2);
  decorate(D, ['clock', 'win', 'pic', 'shelf'], ['chair', 'plant', 'boxes'], .6);
}

/* 17:30 — the cellar: brick vaults, a card cabinet of plain files, one drawer open */
function drawCellar(D, q){
  var W = D.W, H = D.H, u = D.u, r = D.r, sh = q.sheet;
  reserve(D, q.text, 12); reserve(D, q.cap, 10);
  shell(D, P.brick, .48, null);
  /* brick courses */
  var cr = '';
  for (var y = D.top + 14; y < D.fl; y += 15 * u){ cr += 'M0 ' + fx(y) + 'H' + W; var off = Math.round(y / (15 * u)) % 2 ? 22 * u : 0; for (var x = off; x < W; x += 44 * u) cr += 'M' + fx(x) + ' ' + fx(y) + 'v' + fx(15 * u); }
  line(D.Wl.ink, cr, .5, .2);
  /* the vaults: lime-washed arches, the brick above them in shadow */
  var span = Math.max(260 * u, W / Math.max(2, Math.round(W / (380 * u)))), spr = D.top + 120 * u, crown = D.top + 26 * u, sp = '', lime = '';
  for (x = 0; x < W; x += span){
    sp += 'M' + fx(x) + ' ' + fx(D.top) + 'H' + fx(x + span) + 'V' + fx(spr) + 'Q' + fx(x + span / 2) + ' ' + fx(crown - (spr - crown)) + ' ' + fx(x) + ' ' + fx(spr) + 'Z';
    lime += 'M' + fx(x + 6) + ' ' + fx(spr) + 'Q' + fx(x + span / 2) + ' ' + fx(crown - (spr - crown) + 14 * u) + ' ' + fx(x + span - 6) + ' ' + fx(spr) + 'V' + fx(D.fl) + 'H' + fx(x + 6) + 'Z';
  }
  pen(D.Sk, lime, P.sunL, .35);
  pc(D.Bk, sp, P.brickD, 1, .5);
  line(D.Bk.ink, sp, 1.1, .8);
  /* a copper pipe along the springing line */
  el('path', {d:'M0 ' + fx(spr + 10 * u) + 'H' + W, stroke:P.coral, 'stroke-width':6 * u, fill:'none'}, D.Ob.pen);
  var br = '';
  for (x = 60 * u; x < W; x += 180 * u) br += 'M' + fx(x) + ' ' + fx(spr + 4 * u) + 'v' + fx(12 * u);
  line(D.Ob.ink, 'M0 ' + fx(spr + 7 * u) + 'H' + W + 'M0 ' + fx(spr + 13 * u) + 'H' + W + br, .8, .7);
  /* bare bulbs at the crowns, a little light round each */
  for (x = span / 2; x < W; x += span){
    if (!free(D, x - 30 * u, D.top + 20, 60 * u, 90 * u)) continue;
    pen(D.Sk, E(x, D.top + 86 * u, 110 * u, 80 * u), P.sunL, .45);
    bulb(D.Fr, x, crown - 10 * u, 58 * u, u * 1.2);
  }
  floorStrip(D, 'stone');
  /* the card cabinet round the receipt, one drawer pulled out under it */
  var cx = sh.x - 64 * u, cw = sh.w + 128 * u, cy = Math.max(spr + 30 * u, sh.y - 96 * u), ch = D.fl - 4 - cy;
  drawerBank(D.Bk, cx, cy, cw, ch, Math.max(3, Math.round(cw / (74 * u))), Math.max(3, Math.round(ch / (48 * u))), P.ochre, r);
  pc(D.Bk, R(cx - 8 * u, cy - 14 * u, cw + 16 * u, 14 * u), P.wood, 1, .3); line(D.Bk.ink, R(cx - 8 * u, cy - 14 * u, cw + 16 * u, 14 * u), 1, .85);
  var ox = sh.x + sh.w * .22, ow = sh.w * .56, oy = sh.y + sh.h + 4 * u;
  var side = poly([[ox, oy], [ox + ow, oy], [ox + ow + 14 * u, oy + 12 * u], [ox - 14 * u, oy + 12 * u]]), front = R(ox - 14 * u, oy + 12 * u, ow + 28 * u, 34 * u);
  pc(D.Fr, side, P.woodD, 1, .4); pc(D.Fr, front, P.woodL, 1, .3);
  pc(D.Fr, R(ox + ow / 2 - 20 * u, oy + 18 * u, 40 * u, 10 * u) + E(ox + ow / 2, oy + 36 * u, 4 * u), P.brass, 1, .2);
  line(D.Fr.ink, side + front + R(ox + ow / 2 - 20 * u, oy + 18 * u, 40 * u, 10 * u) + E(ox + ow / 2, oy + 36 * u, 4 * u), 1.1, .9);
  reserve(D, {x:cx - 8 * u, y:cy - 14 * u, w:cw + 16 * u, h:D.fl - cy + 14 * u}, 10);
  /* a ladder, crates, archive boxes, jars of last summer */
  if (free(D, D.wt + 24 * u, D.fl - 230 * u, 70 * u, 230 * u)){ ladder(D.Bk, D.wt + 24 * u, D.fl - 4, 220 * u, u * 1.2); reserve(D, {x:D.wt + 24 * u, y:D.fl - 230 * u, w:70 * u, h:230 * u}, 8); }
  decorate(D, ['win', 'shelf'], ['crates', 'jars', 'boxes'], .4);
}

/* 18:10 — the front step at dusk: the door, the lamp, the porch light off until you switch it on */
function drawPorch(D, q, light){
  var W = D.W, H = D.H, u = D.u, r = D.r;
  reserve(D, q.find, 14); reserve(D, q.cap, 10);
  pc(D.Wl, R(0, 0, W, H), P.coral, 1, .42);
  var cr = '', dk = '';
  for (var y = 6; y < H; y += 13 * u){ cr += 'M0 ' + fx(y) + 'H' + W; var off = Math.round(y / (13 * u)) % 2 ? 19 * u : 0; for (var x = off; x < W; x += 38 * u){ cr += 'M' + fx(x) + ' ' + fx(y) + 'v' + fx(13 * u); if (r() < .07) dk += R(x, y, 38 * u, 13 * u); } }
  pen(D.Wl, dk, P.brick, .6);
  line(D.Wl.ink, cr, .55, .22);
  var cx = D.phone ? W * .5 : Math.max(W * .62, q.find.x + q.find.w + 260 * u), dw = (D.phone ? 132 : 158) * u, step = 18 * u;
  var dbot = D.fl - 3 * step, dh = Math.min(330 * u, dbot - D.top - (D.phone ? 230 : 150) * u), dtop = dbot - dh, dx = cx - dw / 2;
  /* the pavement and the three steps */
  var pave = R(0, D.fl - 4, W, 8);
  var steps = '';
  for (var s = 0; s < 3; s++) steps += R(dx - 40 * u - s * 22 * u, dbot + s * step, dw + 80 * u + s * 44 * u, step);
  pc(D.Ob, steps, P.stone, 1, .3);
  line(D.Ob.ink, steps, 1.1, .85);
  /* the stone surround, the fanlight, the keystone */
  var sur = 'M' + fx(dx - 24 * u) + ' ' + fx(dbot) + 'V' + fx(dtop) + 'A' + fx(dw / 2 + 24 * u) + ' ' + fx(dw / 2 + 24 * u) + ' 0 0 1 ' + fx(dx + dw + 24 * u) + ' ' + fx(dtop) + 'V' + fx(dbot) + 'Z';
  var fan = 'M' + fx(dx) + ' ' + fx(dtop) + 'A' + fx(dw / 2) + ' ' + fx(dw / 2) + ' 0 0 1 ' + fx(dx + dw) + ' ' + fx(dtop) + 'Z';
  var key = R(cx - 12 * u, dtop - dw / 2 - 30 * u, 24 * u, 28 * u);
  pc(D.Bk, sur, P.stone, 1, .25); pc(D.Bk, key, P.stone, 1, .2);
  pc(D.Ob, fan, P.ultra, 1, .45);
  var spokes = '';
  for (var i = 1; i < 6; i++){ var a = Math.PI * i / 6; spokes += 'M' + fx(cx) + ' ' + fx(dtop) + 'L' + fx(cx - Math.cos(a) * dw / 2) + ' ' + fx(dtop - Math.sin(a) * dw / 2); }
  line(D.Ob.ink, fan + spokes + E(cx, dtop, 12 * u, 6 * u), 1, .85);
  door(D.Ob, dx, dtop, dw, dh, P.teal);
  pc(D.Fr, E(cx, dtop + dh * .36, 13 * u) + R(cx - 26 * u, dtop + dh * .56, 52 * u, 11 * u) + E(dx + dw - 22 * u, dtop + dh * .52, 6 * u), P.brass, 1, .2);
  line(D.Fr.ink, E(cx, dtop + dh * .36, 13 * u) + E(cx, dtop + dh * .36, 7 * u) + R(cx - 26 * u, dtop + dh * .56, 52 * u, 11 * u) + E(dx + dw - 22 * u, dtop + dh * .52, 6 * u), 1.1, .9);
  line(D.Bk.ink, sur + key, 1.1, .85);
  /* the porch lantern on its bracket */
  var lx = dx + dw + 64 * u, ly = dtop - 10 * u, lan = TAB(lx - 15 * u, ly, 30 * u, 44 * u, 8 * u);
  pc(D.Fr, lan, P.stoneD, 1, .3);
  pc(D.Fr, R(lx - 19 * u, ly - 8 * u, 38 * u, 8 * u) + R(lx - 12 * u, ly + 44 * u, 24 * u, 7 * u), P.ultraD, 1, .4);
  line(D.Fr.ink, lan + R(lx - 19 * u, ly - 8 * u, 38 * u, 8 * u) + R(lx - 12 * u, ly + 44 * u, 24 * u, 7 * u) + 'M' + fx(lx) + ' ' + fx(ly + 4) + 'V' + fx(ly + 40 * u) + 'M' + fx(lx) + ' ' + fx(ly - 8 * u) + 'V' + fx(ly - 26 * u) + 'H' + fx(dx + dw + 26 * u), 1.1, .9);
  /* a bay tree each side, a doormat, the milk */
  [cx - dw / 2 - 96 * u, cx + dw / 2 + 96 * u].forEach(function(tx, k){
    var base = dbot + 2 * step, pot = poly([[tx - 26 * u, base - 46 * u], [tx + 26 * u, base - 46 * u], [tx + 18 * u, base], [tx - 18 * u, base]]);
    var ball = E(tx, base - 112 * u, 40 * u, 38 * u), ball2 = E(tx - 8 * u, base - 120 * u, 22 * u, 18 * u);
    pc(D.Fr, R(tx - 3 * u, base - 80 * u, 6 * u, 36 * u), P.wood, 1, .3);
    pc(D.Fr, ball, P.leafD, 1, .35); pen(D.Fr, ball2, P.leaf, .8);
    pc(D.Fr, pot, P.coral, 1, .25);
    line(D.Fr.ink, pot + ball + R(tx - 3 * u, base - 80 * u, 6 * u, 36 * u) + R(tx - 30 * u, base - 50 * u, 60 * u, 6 * u), 1.1, .85);
  });
  var mat = R(cx - dw * .38, dbot - 5 * u, dw * .76, 5 * u);
  pc(D.Fr, mat, P.ochre, 1, .3); line(D.Fr.ink, mat, .9, .8);
  var mb = 'M' + fx(dx + dw + 4 * u) + ' ' + fx(dbot) + 'v' + fx(-20 * u) + 'q0 -6 4 -8v-5h6v5q4 2 4 8v20Z';
  pc(D.Fr, mb, P.cream, 1, .05); line(D.Fr.ink, mb, .9, .85);
  /* a window either side above, curtained */
  var wy = D.phone ? D.top + 60 * u : D.top + 40 * u;
  [dx - 230 * u, dx + dw + 140 * u].forEach(function(wx){
    if (!free(D, wx - 12, wy - 12, 100 * u + 24, 130 * u + 24) || wy + 140 * u > dtop - dw / 2 - 30 * u + 200 * u) return;
    pc(D.Bk, TAB(wx - 9 * u, wy - 9 * u, 100 * u + 18 * u, 130 * u + 16 * u), P.stone, 1, .25);
    pc(D.Ob, TAB(wx, wy, 100 * u, 130 * u), P.ultra, 1, .4);
    pen(D.Ob, 'M' + fx(wx) + ' ' + fx(wy + 6) + 'q' + fx(26 * u) + ' ' + fx(30 * u) + ' ' + fx(12 * u) + ' ' + fx(80 * u) + 'L' + fx(wx) + ' ' + fx(wy + 86 * u) + 'Z', P.magD, .8);
    var wb = R(wx - 8 * u, wy + 140 * u, 116 * u, 14 * u), fl = '';
    for (var f = 0; f < 9; f++){ var fc = E(wx - 2 * u + f * 13 * u, wy + 136 * u - r() * 6 * u, 5 * u); pc(D.Fr, fc, pick(r, [P.magenta, P.sun, P.violet, P.cream, P.coral]), 1, .1); fl += fc; }
    pen(D.Ob, R(wx - 4 * u, wy + 132 * u, 108 * u, 8 * u), P.leaf, .9); pc(D.Fr, wb, P.ochre, 1, .3); line(D.Fr.ink, wb + fl, .8, .75);
    line(D.Ob.ink, TAB(wx - 9 * u, wy - 9 * u, 118 * u, 146 * u) + TAB(wx, wy, 100 * u, 130 * u) + 'M' + fx(wx + 50 * u) + ' ' + fx(wy) + 'V' + fx(wy + 130 * u) + 'M' + fx(wx) + ' ' + fx(wy + 60 * u) + 'H' + fx(wx + 100 * u), 1, .85);
  });
  /* railings in front of the area */
  var rl = '';
  for (x = D.wt + 8; x < W - D.wt; x += 16 * u){ if (x > dx - 60 * u - 44 * u && x < dx + dw + 60 * u + 44 * u) continue; if (!free(D, x - 2, D.fl - 96 * u, 4, 96 * u)) continue; rl += 'M' + fx(x) + ' ' + fx(D.fl - 4) + 'V' + fx(D.fl - 90 * u) + 'l-4 6M' + fx(x) + ' ' + fx(D.fl - 90 * u) + 'l4 6'; }
  if (rl){ el('path', {d:rl, stroke:P.ultraD, 'stroke-width':3, fill:'none'}, D.Fr.pen); line(D.Fr.ink, rl + 'M' + D.wt + ' ' + fx(D.fl - 30 * u) + 'H' + fx(dx - 104 * u) + 'M' + fx(dx + dw + 104 * u) + ' ' + fx(D.fl - 30 * u) + 'H' + (W - D.wt), 1, .8); }
  pc(D.Ob, pave, P.stoneD, 1, .35);
  /* a window above the door on a tall phone wall, the downpipe, the bench and the bicycle */
  var top2 = dtop - dw / 2 - 40 * u;
  if (D.phone && top2 - D.top > 190 * u && free(D, cx - 60 * u, top2 - 170 * u, 120 * u, 150 * u)){
    pc(D.Bk, TAB(cx - 54 * u, top2 - 166 * u, 108 * u, 146 * u), P.stone, 1, .25); pc(D.Ob, TAB(cx - 45 * u, top2 - 157 * u, 90 * u, 128 * u), P.ultra, 1, .4);
    pc(D.Fr, R(cx - 52 * u, top2 - 22 * u, 104 * u, 14 * u), P.brick, 1, .3);
    line(D.Ob.ink, TAB(cx - 54 * u, top2 - 166 * u, 108 * u, 146 * u) + TAB(cx - 45 * u, top2 - 157 * u, 90 * u, 128 * u) + 'M' + fx(cx) + ' ' + fx(top2 - 157 * u) + 'V' + fx(top2 - 29 * u) + R(cx - 52 * u, top2 - 22 * u, 104 * u, 14 * u), 1, .85);
    reserve(D, {x:cx - 60 * u, y:top2 - 170 * u, w:120 * u, h:170 * u}, 10);
  }
  var dpx = D.phone ? W - D.wt - 26 * u : Math.min(W - D.wt - 30 * u, dx + dw + 290 * u);
  el('path', {d:'M' + fx(dpx) + ' 0V' + fx(D.fl - 10), stroke:P.ultraD, 'stroke-width':7 * u, fill:'none'}, D.Fr.pen);
  line(D.Fr.ink, 'M' + fx(dpx - 4 * u) + ' 0V' + fx(D.fl - 10) + 'M' + fx(dpx + 4 * u) + ' 0V' + fx(D.fl - 10) + 'M' + fx(dpx - 8 * u) + ' 120h' + fx(16 * u) + 'M' + fx(dpx - 8 * u) + ' 300h' + fx(16 * u), .9, .8);
  reserve(D, {x:dx - 150 * u, y:dtop - dw, w:dw + 300 * u, h:D.fl - dtop + dw}, 0);
  reserve(D, {x:dpx - 12 * u, y:0, w:24 * u, h:H}, 20);
  decorate(D, ['win'], ['bench', 'bike', 'pots'], .35);
  /* dusk: one glaze over everything */
  var gz = grp(D.root, {style:'mix-blend-mode:multiply', opacity:.55});
  pc(level(gz, 30, 'pencilH'), R(0, 0, W, H), P.ultra, 1, .35);
  /* the light layer: drawn after the glaze, opaque, faded in when the switch is on */
  while (light.firstChild) light.removeChild(light.firstChild);
  light.setAttribute('viewBox', '0 0 ' + W + ' ' + H); light.setAttribute('preserveAspectRatio', 'none');
  var Lg = level(light, -26, 'pencilL'), Lh = level(light, -30, 'pencilH');
  var pool = 'M' + fx(lx - 8 * u) + ' ' + fx(ly + 30 * u) + 'L' + fx(lx + 160 * u) + ' ' + fx(D.fl) + 'L' + fx(dx - 120 * u) + ' ' + fx(D.fl) + 'L' + fx(dx + dw * .5) + ' ' + fx(ly + 40 * u) + 'Z';
  pen(Lg, pool, P.sunL, .45);
  pen(Lg, E(lx, ly + 22 * u, 120 * u, 110 * u), P.sun, .4);
  pc(Lh, lan, P.lamp, 1, .02);
  pc(Lh, fan, P.sunL, 1, .05);
  line(Lh.ink, lan + fan + spokes, 1, .8);
}

/* 19:20 — the stair: flights down the whole height, a runner, pictures going up the wall */
function drawStair(D, q){
  var W = D.W, H = D.H, u = D.u, r = D.r;
  reserve(D, q.answers, 14); reserve(D, q.stick, 12);
  shell(D, P.magenta, .54, P.magD, .14);
  var x0 = D.wt + 24 * u, x1 = D.phone ? W - D.wt - 24 * u : Math.min(q.answers.x - 30 * u, W - D.wt - 24 * u);
  var hs = Math.max(220 * u, Math.min(320 * u, (x1 - x0) * .7)), n = Math.max(6, Math.round(hs / (26 * u)));
  var LND = grp(D.root);
  for (var y = D.top + 70 * u, k = 0; y < D.fl - 20; y += hs, k++){
    var yb = Math.min(D.fl - 4, y + hs), a = k % 2 ? x1 - 50 * u : x0 + 50 * u, b = k % 2 ? x0 + 50 * u : x1 - 50 * u;
    flight(D.Ob, b, yb, a, y, n, u * 1.2, P.violet);
    poche(D.S, R(k % 2 ? x0 - 10 * u : x1 - 60 * u, y - 2, 70 * u, 12 * u));
    line(D.ink, R(k % 2 ? x0 - 10 * u : x1 - 60 * u, y - 2, 70 * u, 12 * u), 1.2, .85);
  }
  /* a tall landing window with the evening in it */
  var wx = (x0 + x1) / 2 - 50 * u, wy = D.top + 80 * u;
  for (var t = 0; t < 6; t++){
    if (free(D, wx - 14, wy - 14, 100 * u + 28, 170 * u + 28)){
      pc(D.Bk, TAB(wx - 10 * u, wy - 10 * u, 120 * u, 184 * u), P.cream, 1, .2);
      pc(D.Bk, TAB(wx, wy, 100 * u, 170 * u), P.ultra, 1, .4);
      pen(D.Bk, R(wx, wy + 120 * u, 100 * u, 50 * u), P.ochre, .6);
      pc(D.Ob, E(wx + 70 * u, wy + 40 * u, 9 * u), P.lamp, 1, .05);
      line(D.Bk.ink, TAB(wx - 10 * u, wy - 10 * u, 120 * u, 184 * u) + TAB(wx, wy, 100 * u, 170 * u) + 'M' + fx(wx + 50 * u) + ' ' + fx(wy) + 'V' + fx(wy + 170 * u) + 'M' + fx(wx) + ' ' + fx(wy + 85 * u) + 'H' + fx(wx + 100 * u), 1.1, .85);
      reserve(D, {x:wx - 10 * u, y:wy - 10 * u, w:120 * u, h:184 * u}, 16);
      break;
    }
    wy += hs * .7;
  }
  pendants(D, P.sun, D.phone ? 1 : 2);
  decorate(D, ['pic', 'pic', 'clock'], ['plant'], .7);
}

/* 20:40 — evening, from across the street: the house shut, every room lit */
function drawClose(D, q){
  var W = D.W, H = D.H, u = D.u, r = D.r;
  reserve(D, q.inner, 14); reserve(D, q.cap, 10);
  pc(D.Wl, R(0, 0, W, H), P.ultra, 1, .38);
  pen(D.Wl, R(0, 0, W, H * .55), P.night, .5);
  /* the house: placed in the room the words leave */
  var bx, by, bw, bh;
  if (D.phone){ bx = 12; bw = W - 24; by = q.inner.y + q.inner.h + 24; bh = q.cap.y - 14 - by; }
  else { bx = Math.max(W * .44, q.inner.x + q.inner.w + 40); bw = W - D.wt - 20 - bx; by = 30; bh = H - 50; }
  var s = Math.max(.2, Math.min(bw / 1180, bh / 940)), tx = bx + bw / 2 - 1200 * s, ty = by + bh - 1000 * s, gl = ty + GL * s;
  /* the moon */
  var mx = D.phone ? W * .82 : Math.min(W - 90 * u, bx + bw * .9), my = D.phone ? Math.max(40, by - 10) : 110 * u;
  if (free(D, mx - 40, my - 40, 80, 80)) pc(D.Bk, E(mx, my, 26 * u), P.lamp, 1, .05);
  /* the ground, cut through */
  el('path', {d:R(0, gl, W, H - gl), fill:'url(#earthHatch)'}, D.Sk.base);
  pen(D.Sk, R(0, gl, W, 40 * s + 10), P.ochre, .5);
  var hg = grp(D.root, {transform:'translate(' + fx(tx) + ' ' + fx(ty) + ') scale(' + s.toFixed(4) + ')'});
  /* neighbours either side, and the street lamps */
  var NB = level(hg, -28, 'pencil'), nb = '', nwin = [];
  [[200, 560, 250], [560, 820, 320], [1580, 1840, 300], [1860, 2200, 230]].forEach(function(n){
    var top = GL - n[2], d = poly([[n[0], GL], [n[0], top], [(n[0] + n[1]) / 2, top - 70], [n[1], top], [n[1], GL]]);
    pc(NB, d, pick(r, [P.teal, P.violet, P.sun, P.magenta]), 1, .45); nb += d;
    for (var wy = top + 30; wy < GL - 60; wy += 76) for (var wx = n[0] + 28; wx < n[1] - 50; wx += 70) nwin.push([wx, wy, r() < .7]);
  });
  line(NB.ink, nb, 1.4, .75);
  houseSection(hg, rng(23), true);
  facade(hg, rng(31), true, true);
  var ST = level(hg, -30, 'pencil');
  [[740, 470], [1660, 470]].forEach(function(p){ var post = R(p[0] - 5, p[1], 10, GL - p[1]); pc(ST, post, P.ultraD, 1, .4); line(ST.ink, post + 'M' + (p[0] - 18) + ' ' + p[1] + 'h36', 1.6, .85); });
  line(ST.ink, 'M-1000 ' + GL + 'H3400', 2.2, .9);
  /* dusk turns to night: one glaze, holes left where the rooms below ground are lit */
  var gz = grp(D.root, {style:'mix-blend-mode:multiply', opacity:.6});
  var hole = R(tx + 896 * s, ty + 700 * s, 608 * s, 270 * s);
  el('path', {d:R(-10, -10, W + 20, H + 20) + hole, fill:P.ultraD, 'fill-rule':'evenodd', opacity:.7}, gz);
  /* the lights, after the glaze */
  var hl = grp(D.root, {transform:hg.getAttribute('transform')}), LT = level(hl, -28, 'pencilH');
  windowsLit(LT, r, [P.lamp, P.sunL, P.peach, P.lamp, P.rose, P.mint], true);
  var nw = '';
  nwin.forEach(function(w){ if (w[2]){ var d = TAB(w[0], w[1], 30, 42, 8); pc(LT, d, pick(r, [P.lamp, P.sunL, P.peach]), 1, .04); nw += d; } });
  line(LT.ink, nw, 1, .8);
  [[740, 470], [1660, 470]].forEach(function(p){
    var lan = TAB(p[0] - 14, p[1] - 40, 28, 38, 7);
    pc(LT, lan, P.lamp, 1, .02); line(LT.ink, lan, 1.4, .9);
    pen(LT, E(p[0], GL - 6, 120, 16), P.sunL, .5);
  });
  var mk = grp(D.root);
  if (free(D, mx - 40, my - 40, 80, 80)){ var ML = level(mk, -20, 'pencilH'); pc(ML, E(mx, my, 26 * u), P.lamp, 1, .04); line(ML.ink, E(mx, my, 26 * u), 1, .6); }
}
