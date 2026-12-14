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

/* 18:10 — the delight band: the front step at dusk. The plain plaster wall on the left holds the title; on the right a
   brick pier carries the big teal door, the stone arch, one bay tree and the lantern. The light layer is a second sheet. */
function drawPorch(D, q, light){
  var W = D.W, H = D.H, u = D.u, r = D.r, phone = D.phone;
  pc(D.Wl, R(0, 0, W, H), P.peach, 1, .5);
  pen(D.Wl, R(0, 0, W, H * .6), P.rose, .16);
  var step = (phone ? 14 : 22) * u, dw = (phone ? 118 : 200) * u, floor = H - (phone ? 30 : 44);
  var dbot = floor - 3 * step, titleEnd = q.find.x + q.find.w;
  var cx = phone ? W * .46 : Math.max(W * .74, titleEnd + 90 * u + 270 * u);
  var dx = cx - dw / 2, hmax = (phone ? 220 : 420) * u;
  var dtop = Math.max(phone ? q.find.y + q.find.h + dw / 2 + 56 : D.top + dw / 2 + 70 * u, dbot - hmax), dh = dbot - dtop;
  /* the brick pier behind the door (wide screens only): coursed brick between two firm ink edges, cut off at the top of the band */
  if (!phone){
    var px0 = cx - 280 * u, pw = 560 * u, bricks = '', dark = '';
    for (var y = 6; y < floor; y += 17 * u){
      bricks += 'M' + fx(px0) + ' ' + fx(y) + 'h' + fx(pw);
      var off = Math.round(y / (17 * u)) % 2 ? 24 * u : 0;
      for (var x = px0 + off; x < px0 + pw; x += 48 * u){ bricks += 'M' + fx(x) + ' ' + fx(y) + 'v' + fx(17 * u); if (r() < .1) dark += R(x, y, 48 * u, 17 * u); }
    }
    pc(D.Bk, R(px0, -4, pw, floor + 4), P.coral, .55, .6);
    pen(D.Bk, dark, P.brick, .3);
    line(D.Bk.ink, bricks, .6, .25);
    line(D.Bk.ink, 'M' + fx(px0) + ' -4V' + fx(floor) + 'M' + fx(px0 + pw) + ' -4V' + fx(floor), 2.2, .9);
  }
  /* the three steps and the pavement */
  var steps = '';
  for (var i = 0; i < 3; i++) steps += R(dx - 46 * u - i * 26 * u, dbot + i * step, dw + 92 * u + i * 52 * u, step);
  pc(D.Ob, steps, P.stone, 1, .3); line(D.Ob.ink, steps, 1.3, .9);
  /* the stone arch round the door, the fanlight, the keystone */
  var sr = dw / 2 + 28 * u;
  var sur = 'M' + fx(dx - 28 * u) + ' ' + fx(dbot) + 'V' + fx(dtop) + 'A' + fx(sr) + ' ' + fx(sr) + ' 0 0 1 ' + fx(dx + dw + 28 * u) + ' ' + fx(dtop) + 'V' + fx(dbot) + 'Z';
  var fan = 'M' + fx(dx) + ' ' + fx(dtop) + 'A' + fx(dw / 2) + ' ' + fx(dw / 2) + ' 0 0 1 ' + fx(dx + dw) + ' ' + fx(dtop) + 'Z';
  var key = R(cx - 16 * u, dtop - sr - 6 * u, 32 * u, 36 * u), spokes = '';
  for (i = 1; i < 6; i++){ var a = Math.PI * i / 6; spokes += 'M' + fx(cx) + ' ' + fx(dtop) + 'L' + fx(cx - Math.cos(a) * dw / 2) + ' ' + fx(dtop - Math.sin(a) * dw / 2); }
  pc(D.Ob, sur + key, P.stone, 1, .22);
  pc(D.Fr, fan, P.ultra, .8, .55);
  line(D.Fr.ink, sur + key + fan + spokes, 1.3, .9);
  door(D.Fr, dx, dtop, dw, dh, P.teal);
  var kn = E(cx, dtop + dh * .34, 14 * u), lb = R(cx - 28 * u, dtop + dh * .56, 56 * u, 12 * u), hd = E(dx + dw - 24 * u, dtop + dh * .5, 6.5 * u);
  pc(D.Fr, kn + lb + hd, P.brass, 1, .2); line(D.Fr.ink, kn + E(cx, dtop + dh * .34, 7.5 * u) + lb + hd, 1.2, .9);
  var mat = R(cx - dw * .4, dbot - 6 * u, dw * .8, 6 * u);
  pc(D.Fr, mat, P.ochre, 1, .3); line(D.Fr.ink, mat, 1, .85);
  /* the lantern on its bracket, and the brass switch under it */
  var lx = dx + dw + 96 * u, ly = dtop - 4 * u, lw = 32 * u, lh = 52 * u;
  var lan = TAB(lx - lw / 2, ly, lw, lh, 9 * u), cap = R(lx - lw / 2 - 5 * u, ly - 9 * u, lw + 10 * u, 9 * u) + R(lx - lw / 3, ly + lh, lw * .66, 8 * u);
  var swi = R(lx - 8 * u, ly + 130 * u, 16 * u, 24 * u);
  pc(D.Fr, lan, P.stoneD, 1, .3); pc(D.Fr, cap, P.ultraD, 1, .4); pc(D.Fr, swi, P.brass, 1, .2);
  line(D.Fr.ink, lan + cap + swi + 'M' + fx(lx) + ' ' + fx(ly + 5) + 'V' + fx(ly + lh - 4) + 'M' + fx(lx) + ' ' + fx(ly - 9 * u) + 'V' + fx(ly - 30 * u) + 'H' + fx(dx + dw + 32 * u) + 'M' + fx(lx) + ' ' + fx(ly + 154 * u) + 'v' + fx(8 * u), 1.3, .9);
  /* one bay tree in its pot, on the left of the door */
  var tx = dx - (phone ? 50 : 124) * u, base = dbot + 2 * step, tr = (phone ? 32 : 62) * u;
  var pot = poly([[tx - tr * .6, base - tr * .85], [tx + tr * .6, base - tr * .85], [tx + tr * .42, base], [tx - tr * .42, base]]);
  var ball = E(tx, base - tr * 2.2, tr, tr * .96), trunk = R(tx - 3.5 * u, base - tr * 1.35, 7 * u, tr * .55);
  pc(D.Fr, trunk, P.wood, 1, .3); pc(D.Fr, ball, P.leafD, 1, .35); pen(D.Fr, E(tx - tr * .2, base - tr * 2.35, tr * .55, tr * .42), P.leaf, .8);
  pc(D.Fr, pot, P.coral, 1, .25);
  line(D.Fr.ink, pot + ball + trunk + R(tx - tr * .68, base - tr * .95, tr * 1.36, 8 * u), 1.3, .9);
  /* the ground: pavement, then earth under the cut */
  var gr = R(0, floor, W, H - floor + 2);
  pc(D.Ob, gr, P.stoneD, 1, .3); el('path', {d:gr, fill:'url(#earthHatch)'}, D.Ob.base);
  line(inkGroup(D.root), 'M0 ' + fx(floor) + 'H' + fx(W), 2, .9);
  /* dusk: one glaze over everything */
  var gz = grp(D.root, {style:'mix-blend-mode:multiply', opacity:.4});
  pc(level(gz, 30, 'pencilH'), R(0, 0, W, H), P.violet, 1, .4);
  /* the light layer: its own sheet, drawn opaque after the glaze, faded in when the switch is on; the pool breathes */
  while (light.firstChild) light.removeChild(light.firstChild);
  light.setAttribute('viewBox', '0 0 ' + W + ' ' + H); light.setAttribute('preserveAspectRatio', 'none');
  var glow = grp(light, {'class':'glow-breath'}), Lg = level(glow, -26, 'pencilL'), Lh = level(light, -30, 'pencilH');
  pen(Lg, 'M' + fx(lx - 8 * u) + ' ' + fx(ly + lh) + 'L' + fx(lx + 190 * u) + ' ' + fx(floor) + 'L' + fx(dx - 140 * u) + ' ' + fx(floor) + 'L' + fx(dx + dw * .5) + ' ' + fx(ly + lh + 10 * u) + 'Z', P.sunL, .5);
  pen(Lg, E(lx, ly + lh / 2, 130 * u, 118 * u), P.sun, .42);
  pc(Lh, lan, P.lamp, 1, .02);
  pc(Lh, fan, P.sunL, 1, .05);
  line(Lh.ink, lan + fan + spokes, 1.2, .85);
}

/* 20:40 — the closing band: the house at night from across the street, every room lit, the ground cut at the foot.
   The night sky on the left is left plain for the title. */
function drawClose(D, q){
  var W = D.W, H = D.H, r = D.r, phone = W < 700, u = D.u;
  var ground = phone ? 72 : 70, gy = H - ground;
  var topY = phone ? q.find.y + q.find.h + 34 : 36;
  var s = Math.max(.2, (gy - topY) / (GL - 74));
  var hx = phone ? W * .5 : Math.max(W * .7, q.find.x + q.find.w + 340 * s);
  var tx = hx - 1200 * s, ty = gy - GL * s;
  /* the sky: deep ultramarine, darker to the top */
  pc(D.Wl, R(0, 0, W, gy), P.ultra, 1, .3);
  pen(D.Wl, R(0, 0, W, gy), P.night, .55);
  pen(D.Sk, R(0, 0, W, gy * .62), P.night, .7);
  pen(D.Sk, R(0, gy * .66, W, gy * .34), P.violetD, .35);
  var hg = grp(D.root, {transform:'translate(' + fx(tx) + ' ' + fx(ty) + ') scale(' + s.toFixed(4) + ')'});
  var NB = level(hg, -28, 'pencil'), nb = '', nwin = [];
  if (!phone){
    var n = [1600, 1860, 260, P.violet], top = GL - n[2], d = poly([[n[0], GL], [n[0], top], [(n[0] + n[1]) / 2, top - 70], [n[1], top], [n[1], GL]]);
    pc(NB, d, n[3], 1, .45); nb += d;
    for (var wy = top + 30; wy < GL - 60; wy += 76) for (var wx = n[0] + 28; wx < n[1] - 50; wx += 70) nwin.push([wx, wy, r() < .6]);
    line(NB.ink, nb, 1.4, .75);
  }
  houseSectionCalm(hg, rng(23), true);
  facade(hg, rng(31), true, true);
  var ST = level(hg, -30, 'pencil'), lamp = phone ? null : [790, 470];
  if (lamp){ var post = R(lamp[0] - 5, lamp[1], 10, GL - lamp[1]); pc(ST, post, P.ultraD, 1, .4); line(ST.ink, post + 'M' + (lamp[0] - 18) + ' ' + lamp[1] + 'h36', 1.6, .85); }
  /* the ground: pavement, then earth under the cut */
  var gr = R(-10, gy, W + 20, ground + 12), g2 = grp(D.root);
  pc(level(g2, -30, 'pencil'), gr, P.violetD, 1, .25); el('path', {d:gr, fill:'url(#earthHatch)'}, g2);
  line(inkGroup(D.root), 'M0 ' + fx(gy) + 'H' + fx(W), 2.2, .9);
  /* night: one glaze over everything, then the lights on top of it */
  var gz = grp(D.root, {style:'mix-blend-mode:multiply', opacity:.78});
  el('path', {d:R(-10, -10, W + 20, H + 20), fill:P.ultraD, opacity:.7}, gz);
  var hl = grp(D.root, {transform:hg.getAttribute('transform')}), LT = level(hl, -28, 'pencilH');
  windowsLit(LT, r, [P.lamp, P.sunL, P.peach, P.lamp, P.rose, P.mint], true);
  var nw = '';
  nwin.forEach(function(w){ if (w[2]){ var d2 = TAB(w[0], w[1], 30, 42, 8); pc(LT, d2, pick(r, [P.lamp, P.sunL, P.peach]), 1, .04); nw += d2; } });
  line(LT.ink, nw, 1, .8);
  if (lamp){
    var lan = TAB(lamp[0] - 14, lamp[1] - 40, 28, 38, 7);
    pc(LT, lan, P.lamp, 1, .02); line(LT.ink, lan, 1.4, .9);
    pen(LT, E(lamp[0], GL - 6, 120, 16), P.sunL, .5);
  }
  /* the moon, far from the title */
  var ML = level(grp(D.root), -20, 'pencilH'), mx = phone ? W * .86 : W * .93, my = phone ? topY + 24 : H * .2, mr = phone ? 15 : 30 * u;
  pc(ML, E(mx, my, mr), P.lamp, 1, .04); line(ML.ink, E(mx, my, mr), 1, .6);
}
