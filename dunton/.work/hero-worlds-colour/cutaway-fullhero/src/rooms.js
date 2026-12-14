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

/* ---------- small drawings on the plain page: each in its own design box, scaled to the box it is shown in ---------- */
function Spot(D, vw, vh){
  var k = Math.min(D.W / vw, D.H / vh), g = grp(D.root, {transform:'translate(' + fx((D.W - vw * k) / 2) + ' ' + fx(D.H - vh * k) + ') scale(' + k.toFixed(4) + ')'});
  return {g:g, k:k, A:level(g, -28, 'pencil'), B:level(g, -26, 'pencil'), C:level(g, -30, 'pencilH')};
}
/* a short floor or shelf line with the cut at each end, so a drawing stands on something and stops cleanly */
function sill(L, x0, x1, y, t){
  var d = R(x0, y, x1 - x0, t);
  el('path', {d:d, fill:'url(#secHatch)'}, L.base);
  line(L.ink, d, 1.2, .9);
}

/* 10:40 — the real window stands on the House Project desk. Only the desk edge and a lamp beside it are drawn. */
function drawDesk(D, q){
  var sh = q.sheet, W = D.W, k = Math.max(.8, Math.min(1.1, W / 1300));
  var x0 = Math.max(6, sh.x - 70 * k), x1 = Math.min(W - 6, sh.x + sh.w + 70 * k), y = sh.y + sh.h + 2;
  var top = R(x0, y, x1 - x0, 13 * k), lip = R(x0 + 4 * k, y + 13 * k, x1 - x0 - 8 * k, 5 * k);
  var ap = R(x0 + 40 * k, y + 18 * k, x1 - x0 - 80 * k, 20 * k), cx = (x0 + x1) / 2;
  var legs = R(x0 + 48 * k, y + 38 * k, 13 * k, 46 * k) + R(x1 - 61 * k, y + 38 * k, 13 * k, 46 * k);
  pc(D.Ob, top, P.woodL, 1, .3); pc(D.Ob, lip, P.wood, 1, .3); pc(D.Ob, ap, P.woodL, 1, .35); pc(D.Ob, legs, P.wood, 1, .35);
  var grain = '';
  for (var i = 0; i < 5; i++){ var gx = x0 + (x1 - x0) * (.08 + i * .2) + D.r() * 40; grain += 'M' + fx(gx) + ' ' + fx(y + 5 * k) + 'q' + fx(40 * k) + ' ' + fx(-3 * k) + ' ' + fx(90 * k) + ' 1'; }
  var pull = R(cx - 22 * k, y + 24 * k, 44 * k, 8 * k);
  pc(D.Fr, pull, P.brass, 1, .2);
  line(D.Ob.ink, top + lip + ap + legs + pull, 1.2, .88);
  line(D.Ob.ink, grain, .6, .4);
  /* the legs stop at the cut line: the floor sliced through */
  sill(D.Ob, x0 - 10 * k, x1 + 10 * k, y + 84 * k, 9 * k);
  /* the lamp beside the window, only where there is room for it */
  var room = W - (sh.x + sh.w);
  if (room > 150 * k){
    var s = 1.3 * k, lx = sh.x + sh.w + Math.min(room - 34 * s, 102 * s);
    deskLamp(D.Fr, lx, y, s, P.coral, -1);
    var LT = level(D.root, -26, 'pencilL');
    pen(LT, E(lx - 74 * s, y - 2, 44 * s, 5 * s), P.sunL, .6);
  }
}

/* No. 01 — the Projects room's cabinet: cubbies of folders, a drawer bank under them */
function drawCabinet(D){
  var S = Spot(D, 240, 290), r = D.r;
  pc(S.A, R(12, 18, 216, 14), P.wood, 1, .3);
  pigeonholes(S.A, 20, 32, 200, 150, 4, 3, r, P.woodL);
  drawerBank(S.B, 20, 182, 200, 68, 2, 2, P.sun, r);
  pc(S.B, R(20, 250, 200, 14) + R(26, 264, 12, 14) + R(202, 264, 12, 14), P.woodD, 1, .35);
  line(S.A.ink, R(12, 18, 216, 14), 1.1, .85);
  line(S.B.ink, R(20, 250, 200, 14) + R(26, 264, 12, 14) + R(202, 264, 12, 14), 1.1, .85);
  sill(S.C, 0, 240, 278, 8);
}

/* No. 03 — Steward's trays: three trays, papers waiting in each, the bell beside them */
function drawTrays(D){
  var S = Spot(D, 250, 200);
  trays(S.A, 24, 176, 150, 1.7, [P.sun, P.coral, P.teal]);
  var note = R(60, 58, 70, 30);
  pc(S.B, note, P.cream, 1, .04); line(S.B.ink, note + 'M68 68h40M68 76h28', .9, .85);
  pc(S.B, E(124, 61, 3.4), P.magenta, 1, .1);
  bell(S.B, 212, 176, 1.25);
  sill(S.C, 0, 250, 176, 10);
}

/* No. 04 — the card drawer, pulled out under the receipt; drawn at the size of the sheet above it */
function drawDrawer(D){
  var W = D.W, H = D.H, m = 22, rim = 14;
  var box = poly([[m + 10, 0], [W - m - 10, 0], [W - m, rim], [m, rim]]);
  var front = R(m, rim, W - 2 * m, H - rim - 22), cx = W / 2;
  var label = R(cx - 34, rim + 12, 68, 18), ring = E(cx, rim + 44, 7);
  pc(D.Bk, box, P.woodD, 1, .5);
  pc(D.Ob, front, P.woodL, .6, .56);
  pc(D.Fr, label + ring, P.brass, 1, .2);
  pc(D.Fr, R(cx - 26, rim + 16, 52, 10), P.cream, 1, .04);
  line(D.Ob.ink, box + front + label + ring + E(cx, rim + 44, 3) + 'M' + (cx - 20) + ' ' + (rim + 21) + 'h40', 1.1, .88);
  sill(D.Ob, m - 14, W - m + 14, H - 20, 8);
}

/* 18:10 — the front step at dusk: the door, the fanlight, the lantern; the light layer is faded in by the switch */
function drawPorch(D, light){
  var S = Spot(D, 300, 340), r = D.r;
  var cx = 150, dw = 104, dx = cx - dw / 2, dtop = 120, dbot = 286, step = 12, lx = dx + dw + 44, ly = 112;
  var steps = '';
  for (var s = 0; s < 3; s++) steps += R(dx - 26 - s * 16, dbot + s * step, dw + 52 + s * 32, step);
  pc(S.B, steps, P.stone, 1, .3); line(S.B.ink, steps, 1.1, .85);
  var sur = 'M' + (dx - 18) + ' ' + dbot + 'V' + dtop + 'A' + (dw / 2 + 18) + ' ' + (dw / 2 + 18) + ' 0 0 1 ' + (dx + dw + 18) + ' ' + dtop + 'V' + dbot + 'Z';
  var fan = 'M' + dx + ' ' + dtop + 'A' + (dw / 2) + ' ' + (dw / 2) + ' 0 0 1 ' + (dx + dw) + ' ' + dtop + 'Z';
  var key = R(cx - 9, dtop - dw / 2 - 22, 18, 22), spokes = '';
  for (var i = 1; i < 6; i++){ var a = Math.PI * i / 6; spokes += 'M' + cx + ' ' + dtop + 'L' + fx(cx - Math.cos(a) * dw / 2) + ' ' + fx(dtop - Math.sin(a) * dw / 2); }
  pc(S.A, sur + key, P.stone, 1, .25);
  pc(S.B, fan, P.ultra, 1, .45);
  line(S.B.ink, fan + spokes, 1, .85);
  door(S.B, dx, dtop, dw, dbot - dtop, P.teal);
  var brass = E(cx, dtop + 60, 9) + R(cx - 19, dtop + 92, 38, 8) + E(dx + dw - 16, dtop + 86, 4.5);
  pc(S.C, brass, P.brass, 1, .2); line(S.C.ink, brass, 1, .9);
  line(S.A.ink, sur + key, 1.1, .85);
  /* the lantern on its bracket, and the brass switch under it */
  var lan = TAB(lx - 12, ly, 24, 34, 6), cap = R(lx - 15, ly - 6, 30, 6) + R(lx - 9, ly + 34, 18, 6);
  pc(S.C, lan, P.stoneD, 1, .3); pc(S.C, cap, P.ultraD, 1, .4);
  var sw = R(lx - 6, ly + 92, 12, 18);
  pc(S.C, sw, P.brass, 1, .2);
  line(S.C.ink, lan + cap + sw + 'M' + lx + ' ' + (ly + 3) + 'V' + (ly + 31) + 'M' + lx + ' ' + (ly - 6) + 'V' + (ly - 18) + 'H' + (dx + dw + 20) + 'M' + lx + ' ' + (ly + 98) + 'v6', 1, .88);
  /* one bay tree in its pot, a doormat */
  var tx = dx - 54, base = dbot + 2 * step, pot = poly([[tx - 20, base - 36], [tx + 20, base - 36], [tx + 14, base], [tx - 14, base]]);
  var ball = E(tx, base - 90, 31, 30);
  pc(S.C, R(tx - 2.5, base - 64, 5, 28), P.wood, 1, .3);
  pc(S.C, ball, P.leafD, 1, .35); pen(S.C, E(tx - 7, base - 97, 17, 14), P.leaf, .8);
  pc(S.C, pot, P.coral, 1, .25);
  line(S.C.ink, pot + ball + R(tx - 2.5, base - 64, 5, 28) + R(tx - 23, base - 40, 46, 5), 1.1, .85);
  var mat = R(cx - dw * .38, dbot - 4, dw * .76, 4);
  pc(S.C, mat, P.ochre, 1, .3); line(S.C.ink, mat, .9, .8);
  sill(S.C, 0, 300, dbot + 3 * step, 8);
  /* the light layer, drawn on its own sheet at the same scale */
  while (light.firstChild) light.removeChild(light.firstChild);
  light.setAttribute('viewBox', '0 0 ' + D.W + ' ' + D.H); light.setAttribute('preserveAspectRatio', 'none');
  var lg = grp(light, {transform:S.g.getAttribute('transform')}), Lg = level(lg, -26, 'pencilL'), Lh = level(lg, -30, 'pencilH');
  pen(Lg, 'M' + (lx - 6) + ' ' + (ly + 30) + 'L' + (lx + 70) + ' ' + (dbot + 3 * step) + 'L' + (dx - 70) + ' ' + (dbot + 3 * step) + 'L' + (cx + 6) + ' ' + (ly + 36) + 'Z', P.sunL, .5);
  pen(Lg, E(lx, ly + 18, 52, 48), P.sun, .45);
  pc(Lh, lan, P.lamp, 1, .02);
  pc(Lh, fan, P.sunL, 1, .05);
  line(Lh.ink, lan + fan + spokes, 1, .8);
}

/* 20:40 — the closing band: the house at night from across the street, every room lit, the ground cut at the foot */
function drawClose(D){
  var W = D.W, H = D.H, r = D.r, phone = W < 700;
  pc(D.Wl, R(0, 0, W, H), P.ultra, 1, .38);
  pen(D.Wl, R(0, 0, W, H * .55), P.night, .5);
  var s = Math.max(.2, (H - 14) / (GL - 60)), hx = phone ? W * .5 : W * .62, tx = hx - 1200 * s, ty = H - GL * s;
  var mx = phone ? W * .14 : W * .2, my = H * .26;
  var hg = grp(D.root, {transform:'translate(' + fx(tx) + ' ' + fx(ty) + ') scale(' + s.toFixed(4) + ')'});
  var NB = level(hg, -28, 'pencil'), nb = '', nwin = [];
  [[540, 800, 300, P.teal], [1600, 1860, 260, P.violet]].forEach(function(n){
    var top = GL - n[2], d = poly([[n[0], GL], [n[0], top], [(n[0] + n[1]) / 2, top - 70], [n[1], top], [n[1], GL]]);
    pc(NB, d, n[3], 1, .45); nb += d;
    for (var wy = top + 30; wy < GL - 60; wy += 76) for (var wx = n[0] + 28; wx < n[1] - 50; wx += 70) nwin.push([wx, wy, r() < .6]);
  });
  line(NB.ink, nb, 1.4, .75);
  houseSectionCalm(hg, rng(23), true);
  facade(hg, rng(31), true, true);
  var ST = level(hg, -30, 'pencil');
  [[1640, 470]].forEach(function(p){ var post = R(p[0] - 5, p[1], 10, GL - p[1]); pc(ST, post, P.ultraD, 1, .4); line(ST.ink, post + 'M' + (p[0] - 18) + ' ' + p[1] + 'h36', 1.6, .85); });
  line(ST.ink, 'M-1400 ' + GL + 'H3800', 2.2, .9);
  /* night: one glaze over everything, then the lights on top of it */
  var gz = grp(D.root, {style:'mix-blend-mode:multiply', opacity:.5});
  el('path', {d:R(-10, -10, W + 20, H + 20), fill:P.ultraD, opacity:.7}, gz);
  var hl = grp(D.root, {transform:hg.getAttribute('transform')}), LT = level(hl, -28, 'pencilH');
  windowsLit(LT, r, [P.lamp, P.sunL, P.peach, P.lamp, P.rose, P.mint], true);
  var nw = '';
  nwin.forEach(function(w){ if (w[2]){ var d = TAB(w[0], w[1], 30, 42, 8); pc(LT, d, pick(r, [P.lamp, P.sunL, P.peach]), 1, .04); nw += d; } });
  line(LT.ink, nw, 1, .8);
  [[1640, 470]].forEach(function(p){
    var lan = TAB(p[0] - 14, p[1] - 40, 28, 38, 7);
    pc(LT, lan, P.lamp, 1, .02); line(LT.ink, lan, 1.4, .9);
    pen(LT, E(p[0], GL - 6, 120, 16), P.sunL, .5);
  });
  /* the band meets the page above with a firm ink edge; the slab under it is the ground cut */
  line(inkGroup(D.root), 'M0 1.5H' + W, 2.4, .9);
  var ML = level(grp(D.root), -20, 'pencilH');
  pc(ML, E(mx, my, Math.max(14, 24 * s)), P.lamp, 1, .04); line(ML.ink, E(mx, my, Math.max(14, 24 * s)), 1, .6);
}
