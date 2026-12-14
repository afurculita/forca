/* ================= toolkit: multi-colour linocut ================= */
var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  paper:'#FBEFD9', brick:'#B84A32', ochre:'#D99A3A', viridian:'#1F8A7A', green:'#3E9E5A', grass:'#8CC85A', leaf:'#226A48',
  ultra:'#3B4BB5', lilac:'#A98BF5', night:'#2A2C6E', pane:'#2D3570', lamp:'#FFD45E', wood:'#8A5A36', stone:'#E8D3AE', olive:'#9DBB4E', wheat:'#F5B83D'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return (Math.round(v * 10) / 10).toString(); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function hex(c){ return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t){ var x = hex(a), y = hex(b); return '#' + x.map(function(v, i){ var m = Math.round(v + (y[i] - v) * t); return (m < 16 ? '0' : '') + m.toString(16); }).join(''); }
function ident(c){ return c; }
function toneT(to, t){ return function(c){ return mix(c, to, t); }; }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'v' + fx(h) + 'h' + fx(-w) + 'Z'; }
function tr(x, y, s){ return 'translate(' + fx(x) + ' ' + fx(y) + ') scale(' + (+s).toFixed(4) + ')'; }
function circ(x, y, r){ return 'M' + fx(x - r) + ' ' + fx(y) + 'a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(2 * r) + ' 0a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(-2 * r) + ' 0Z'; }
function polyD(P){ return 'M' + P.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join('L'); }
function blob(r, cx, cy, rx, ry, n){
  var pts = [], ph = r() * 6.28, i;
  for (i = 0; i < n; i++){ var a = ph + i / n * 6.283, k = .84 + r() * .3; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  var d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (i = 0; i < n; i++){
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += 'C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d + 'Z';
}
/* a dense open Catmull-Rom through the points, as a polyline */
function catmull(pts, n){
  var out = [pts[0]];
  for (var i = 0; i < pts.length - 1; i++){
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (var j = 1; j <= n; j++){
      var t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(function(k){ return .5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3); }));
    }
  }
  return out;
}

/* The V-tool cut: a lens, fat in the middle, pointed at both ends, bowed by b. */
function gouge(x, y, len, ang, w, b){
  var c = Math.cos(ang), s = Math.sin(ang), h = len / 2, nx = -s, ny = c, bb = b || 0;
  var ax = x - c * h, ay = y - s * h, ex = x + c * h, ey = y + s * h, mx = x + nx * bb, my = y + ny * bb;
  return 'M' + fx(ax) + ' ' + fx(ay) + 'Q' + fx(mx + nx * w) + ' ' + fx(my + ny * w) + ' ' + fx(ex) + ' ' + fx(ey) +
    'Q' + fx(mx - nx * w) + ' ' + fx(my - ny * w) + ' ' + fx(ax) + ' ' + fx(ay) + 'Z';
}
/* Each colour is its own block, so each one lands a little off its outline: the misregistration of a hand-pulled print. */
var REG = {};
function reg(col){
  if (!REG[col]) { var h = 0; for (var i = 0; i < col.length; i++) h = (h * 31 + col.charCodeAt(i)) | 0; var r = rng(h); REG[col] = [(r() - .5) * 3.4, (r() - .5) * 2.6]; }
  return REG[col];
}
function fill(g, d, col, op){
  var o = reg(col), a = {d:d, fill:col, transform:'translate(' + o[0].toFixed(1) + ' ' + o[1].toFixed(1) + ')'};
  if (op != null) a['fill-opacity'] = op;
  return el('path', a, g);
}
/* the key block: one dominant line colour, cut bold */
function key(g, d, w, col){ return el('path', {d:d, fill:'none', stroke:col || C.ink, 'stroke-width':w || 3, 'stroke-linecap':'round', 'stroke-linejoin':'round'}, g); }
function inked(parent, small){ return el('g', {filter:'url(#' + (small ? 'inkS' : 'inkF') + ')'}, parent); }

/* ================= the village: hills, lanes, cottages, the green ================= */
function hill(pts){
  var P = catmull(pts, 12);
  function at(x){
    if (x <= P[0][0]) return P[0][1];
    for (var i = 1; i < P.length; i++) if (P[i][0] >= x){ var a = P[i - 1], b = P[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / Math.max(.01, b[0] - a[0]); }
    return P[P.length - 1][1];
  }
  return {P:P, at:at, top:polyD(P), area:function(bot){ return polyD(P) + 'L' + fx(P[P.length - 1][0]) + ' ' + bot + 'L' + fx(P[0][0]) + ' ' + bot + 'Z'; }};
}
/* contour cuts: rows of gouges that follow the hill's own slope, under its crest */
function contours(r, H, x0, x1, rows, gap, len, w, dens, skip){
  var d = '';
  for (var k = 1; k <= rows; k++){
    var x = x0 + r() * 60;
    while (x < x1){
      var l = len * (.6 + r() * .8), xm = x + l / 2, y = H.at(xm) + k * gap + (r() - .5) * gap * .3, sl = Math.atan2(H.at(xm + 6) - H.at(xm - 6), 12);
      if (r() < dens && !(skip && skip(xm, y))) d += gouge(xm, y, l, sl, w * (.6 + r() * .7), (r() - .5) * 3);
      x += l + 14 + r() * len * .7;
    }
  }
  return d;
}
/* a lane: a ribbon of bare paper, narrow in the distance, wide up close */
function ribbon(pts, w0, w1){
  var P = catmull(pts, 10), A = [], B = [];
  P.forEach(function(p, i){
    var q = P[Math.min(i + 1, P.length - 1)], o = P[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (P.length - 1)) / 2;
    A.push([p[0] - dy / l * w, p[1] + dx / l * w]); B.push([p[0] + dy / l * w, p[1] - dx / l * w]);
  });
  return {d:polyD(A) + 'L' + polyD(B.reverse()).slice(1) + 'Z', A:A, B:B, P:P};
}

/* A cottage is a Project: paper walls, a carved tile roof, a chimney, a door, windows, and a board by the gate with its name.
   x = centre, b = ground line, s = scale (1 = the House in the hero). Returns its windows (for the lights) and its outline. */
function cottage(g, x, b, s, o, T){
  T = T || ident;
  var w = 200 * s, h = 100 * s, rh = 88 * s, ov = 16 * s, x0 = x - w / 2, x1 = x + w / 2, top = b - h, rt = top - rh, lw = Math.max(1.8, 3 * s);
  var chx = x0 + w * .68, chW = 24 * s, chTop = rt - 6 * s;
  fill(g, R(chx, chTop, chW, rh * .6), T(C.brick));
  fill(g, R(x0, top, w, h + 2), T(o.wall || C.paper));
  var ra = x0 + w * .15, rb = x1 - w * .15;
  var roof = 'M' + fx(x0 - ov) + ' ' + fx(top + 5 * s) + 'L' + fx(ra) + ' ' + fx(rt) + 'L' + fx(rb) + ' ' + fx(rt) + 'L' + fx(x1 + ov) + ' ' + fx(top + 5 * s) + 'Z';
  fill(g, roof, T(o.roof));
  var cuts = '', rows = 4, i;
  for (i = 0; i < rows; i++){
    var f = (i + .62) / (rows + .2), yy = rt + rh * f, xa = ra + (x0 - ov - ra) * f + 12 * s, xb = rb + (x1 + ov - rb) * f - 12 * s, st = 25 * s;
    for (var xx = xa + (i % 2) * st / 2; xx < xb - st * .4; xx += st) cuts += gouge(xx + st * .42, yy, st * .72, 0, 4.6 * s, 1.6 * s);
  }
  fill(g, cuts, T(mix(o.roof, C.cream, .5)));
  /* wall cuts: a few short strokes of plaster texture, low on the wall */
  var wc = '', wr = rng(Math.round(x * 7 + b));
  for (i = 0; i < 7; i++) wc += gouge(x0 + 14 * s + wr() * (w - 28 * s), top + h * (.72 + wr() * .2), 16 * s, 0, 2.2 * s, 0);
  fill(g, wc, T(mix(o.wall || C.paper, C.ochre, .28)));
  var door = 'M' + fx(x - 17 * s) + ' ' + fx(b) + 'V' + fx(b - 48 * s) + 'A' + fx(17 * s) + ' ' + fx(17 * s) + ' 0 0 1 ' + fx(x + 17 * s) + ' ' + fx(b - 48 * s) + 'V' + fx(b) + 'Z';
  fill(g, door, T(o.door));
  var win = [[x0 + w * .1, top + 24 * s, 38 * s, 32 * s], [x1 - w * .1 - 38 * s, top + 24 * s, 38 * s, 32 * s]], wd = '', bars = '';
  win.forEach(function(q){ wd += R(q[0], q[1], q[2], q[3]); bars += 'M' + fx(q[0] + q[2] / 2) + ' ' + fx(q[1]) + 'v' + fx(q[3]) + 'M' + fx(q[0]) + ' ' + fx(q[1] + q[3] / 2) + 'h' + fx(q[2]); });
  fill(g, wd, T(C.pane));
  var sill = ''; win.forEach(function(q){ sill += R(q[0] - 4 * s, q[1] + q[3], q[2] + 8 * s, 6 * s); });
  fill(g, sill, T(o.roof));
  key(g, R(chx, chTop, chW, rt + 4 * s - chTop) + R(x0, top + 4 * s, w, h - 4 * s) + roof + door + wd + sill, lw);
  key(g, bars + 'M' + fx(ra) + ' ' + fx(rt) + 'H' + fx(rb), lw * .7);
  /* the gate: a short picket fence in front, and the name board on its own post */
  var fy = b + 16 * s, pk = '', fd = '';
  for (var px = x0 - 26 * s; px < x1 + 26 * s; px += 15 * s){ if (Math.abs(px - x) < 26 * s) continue; pk += 'M' + fx(px) + ' ' + fx(fy) + 'v' + fx(-24 * s) + 'l' + fx(4 * s) + ' ' + fx(-6 * s) + 'l' + fx(4 * s) + ' ' + fx(6 * s) + 'v' + fx(24 * s) + 'Z'; }
  fill(g, pk, T(C.cream));
  fd = 'M' + fx(x0 - 30 * s) + ' ' + fx(fy - 15 * s) + 'H' + fx(x - 26 * s) + 'M' + fx(x + 26 * s) + ' ' + fx(fy - 15 * s) + 'H' + fx(x1 + 30 * s);
  key(g, pk + fd, lw * .66);
  var fs = Math.round(21 * Math.max(s, .62)), bw = o.name.length * fs * .6 + 18, bx = x0 - 26 * s + (o.signR ? w + 52 * s - bw : 0), by = fy - 52 * s - fs * .6;
  fill(g, R(bx + bw / 2 - 2.5, by, 5, fy - by + 4), T(C.wood));
  var board = R(bx, by, bw, fs + 12);
  fill(g, board, T(o.board || C.sun));
  key(g, board + R(bx + bw / 2 - 2.5, by + fs + 12, 5, fy - by - fs - 8), lw * .7);
  var t = el('text', {x:fx(bx + bw / 2), y:fx(by + fs + 3), 'text-anchor':'middle', 'font-family':"'Bricolage Grotesque', sans-serif", 'font-weight':700, 'font-size':fs, fill:C.ink, 'letter-spacing':'.01em'}, g);
  t.textContent = o.name;
  return {win:win, door:[x, b, s], chim:[chx + chW / 2, chTop], top:rt, sil:roof + R(chx - 3, chTop - 3, chW + 6, rh) + R(x0 - 30 * s, top, w + 60 * s, fy - top + 4) + R(bx - 4, by - 4, bw + 8, fy - by + 8)};
}

/* a tree: a round crown on a short trunk, cut with leaf gouges fanning out from its heart */
function tree(g, x, b, h, seed, T){
  T = T || ident;
  var r = rng(seed), cy = b - h * .64, rx = h * .33, ry = h * .36, crown = blob(r, x, cy, rx, ry, 9), cuts = '', i;
  fill(g, R(x - h * .035, b - h * .42, h * .07, h * .42), T(C.wood));
  fill(g, crown, T(C.leaf));
  for (i = 0; i < 16; i++){
    var a = -2.6 + r() * 5.2, k = .25 + r() * .55, gx = x + Math.cos(a - 1.57) * rx * k * 1.05, gy = cy + Math.sin(a - 1.57) * ry * k;
    cuts += gouge(gx, gy, h * (.09 + r() * .05), a - 1.57 + (r() - .5) * .3, h * .026, 0);
  }
  fill(g, cuts, T(mix(C.leaf, C.grass, .72)));
  key(g, crown + 'M' + fx(x) + ' ' + fx(b) + 'V' + fx(cy + ry * .5) + 'M' + fx(x) + ' ' + fx(cy + ry * .9) + 'l' + fx(-h * .07) + ' ' + fx(-h * .08) + 'M' + fx(x) + ' ' + fx(cy + ry * .75) + 'l' + fx(h * .06) + ' ' + fx(-h * .07), Math.max(2, h * .018));
  return {sil:crown};
}

/* the whole village for one picture. S = the layout: hills, fields, lanes, cottages, trees; T = the hour's tone */
function village(g, S, T){
  T = T || ident;
  var r = rng(S.seed || 5), H = {}, out = {cottages:[], sil:[]}, bot = S.bottom || 1700;
  var x0 = S.x0, x1 = S.x1;
  [['far', C.lilac], ['mid', C.wheat], ['near', C.green], ['green', C.grass]].forEach(function(L){
    var name = L[0], pts = S[name]; if (!pts) return;
    var Hh = H[name] = hill(pts), col = S.col && S.col[name] || L[1];
    fill(g, Hh.area(bot), T(col));
    if (name === 'far') out.sil.push(Hh.area(bot));
    if (name === 'mid' && S.fields) S.fields.forEach(function(f){ /* patchwork fields with furrows following the slope */
      var top = function(x){ return Hh.at(x) + f[2]; }, P = [], xx;
      for (xx = f[0]; xx <= f[1]; xx += 12) P.push([xx, top(xx)]);
      var lower = []; for (xx = f[1]; xx >= f[0]; xx -= 12) lower.push([xx, top(xx) + f[3]]);
      var d = polyD(P) + 'L' + polyD(lower).slice(1) + 'Z';
      fill(g, d, T(f[4])); var fu = '';
      for (var k = 1; k < 5; k++){ var yy = f[3] * k / 5; fu += 'M' + fx(f[0] + 10) + ' ' + fx(top(f[0] + 10) + yy); for (xx = f[0] + 22; xx <= f[1] - 10; xx += 12) fu += 'L' + fx(xx) + ' ' + fx(top(xx) + yy); }
      key(g, fu, 1.6, T(mix(f[4], C.ink, .45)));
      key(g, d, 2.2);
    });
    var cutCol = T(mix(col, C.cream, name === 'far' ? .42 : .5));
    fill(g, contours(r, Hh, x0, x1, S.rows && S.rows[name] || 3, S.gap && S.gap[name] || 18, 46, 4.6, .7, S.skip), cutCol);
    key(g, Hh.top, name === 'far' ? 2.6 : 3.2);
  });
  (S.lanes || []).forEach(function(l){
    var rb = ribbon(l[0], l[1], l[2]);
    fill(g, rb.d, T(S.laneCol || C.cream));
    key(g, polyD(rb.A) + polyD(rb.B), 2.2);
    var dots = ''; for (var i = 4; i < rb.P.length - 2; i += 3){ var p = rb.P[i], wv = l[1] + (l[2] - l[1]) * i / rb.P.length; dots += gouge(p[0] + (r() - .5) * wv * .4, p[1], wv * .22, 0, wv * .05, 0); }
    fill(g, dots, T(mix(C.stone, C.ochre, .3)));
  });
  (S.trees || []).forEach(function(t){ if (t[3]) return; out.sil.push(tree(g, t[0], H[t[4] || 'near'].at(t[0]) + (t[2] || 0), t[1], 70 + t[0], T).sil); });
  (S.cottages || []).forEach(function(c){
    var b = H[c.on].at(c.x) + (c.dy || 0), k = cottage(g, c.x, b, c.s, c, T);
    k.name = c.name; out.cottages.push(k); out.sil.push(k.sil);
  });
  (S.trees || []).forEach(function(t){ if (!t[3]) return; out.sil.push(tree(g, t[0], H[t[4] || 'near'].at(t[0]) + (t[2] || 0), t[1], 70 + t[0], T).sil); });
  out.H = H;
  return out;
}

/* ================= the market: stalls, bunting, washing — the tabs ================= */
/* a stall, drawn round its foot so it can rise out of the ground and fold back into it */
function stall(parent, x, b, w, col, seed, T){
  T = T || ident;
  var r = rng(seed), outer = el('g', {}, parent), g = inked(outer, true), h = w * .86, ah = w * .24, st = w / 6, i;
  var poles = R(-w / 2 + 4, -h, 7, h) + R(w / 2 - 11, -h, 7, h);
  fill(g, poles, T(C.wood));
  var cloth = R(-w / 2 - 4, -w * .34, w + 8, w * .34);
  fill(g, cloth, T(C.cream));
  var stripes = ''; for (i = 0; i < 6; i += 2) stripes += R(-w / 2 - 4 + i * (w + 8) / 6, -w * .34, (w + 8) / 6, w * .34);
  fill(g, stripes, T(mix(col, C.cream, .45)));
  var fruit = '', fruit2 = '', box = R(-w * .4, -w * .48, w * .8, w * .14);
  fill(g, box, T(C.ochre));
  for (i = 0; i < 6; i++){ var fxp = -w * .34 + i * w * .136, d = blob(r, fxp, -w * .5, w * .07, w * .06, 6); if (i % 2) fruit += d; else fruit2 += d; }
  fill(g, fruit, T(C.coral)); fill(g, fruit2, T(C.sun));
  var aw = 'M' + fx(-w / 2 - 10) + ' ' + fx(-h + ah) + 'L' + fx(-w / 2 + 6) + ' ' + fx(-h - 8) + 'H' + fx(w / 2 - 6) + 'L' + fx(w / 2 + 10) + ' ' + fx(-h + ah) + 'Z';
  fill(g, aw, T(C.cream));
  var s1 = '', val = '', val2 = '';
  for (i = 0; i < 6; i++){
    var a0 = -w / 2 - 10 + i * (w + 20) / 6, a1 = a0 + (w + 20) / 6, t0 = -w / 2 + 6 + i * (w - 12) / 6, t1 = t0 + (w - 12) / 6;
    var sd = 'M' + fx(t0) + ' ' + fx(-h - 8) + 'H' + fx(t1) + 'L' + fx(a1) + ' ' + fx(-h + ah) + 'H' + fx(a0) + 'Z';
    var vd = 'M' + fx(a0) + ' ' + fx(-h + ah) + 'A' + fx((a1 - a0) / 2) + ' ' + fx((a1 - a0) / 2 * .8) + ' 0 0 0 ' + fx(a1) + ' ' + fx(-h + ah) + 'Z';
    if (i % 2 === 0) { s1 += sd; val += vd; } else val2 += vd;
  }
  fill(g, s1 + val, T(col)); fill(g, val2, T(C.cream));
  key(g, poles + cloth + aw + val + val2 + box + fruit + fruit2, 2.4);
  key(g, s1, 1.6);
  return outer;
}
function swag(A, B, dip, t){ var x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t + dip * 4 * t * (1 - t); return [x, y]; }
/* bunting on a string between two points: the flags are tabs, put up in the morning and taken down at dusk */
function bunting(parent, A, B, dip, n, T){
  T = T || ident;
  var g = inked(parent, true), cols = [C.magenta, C.sun, C.teal, C.coral, C.violet], flags = [], i;
  var str = el('path', {d:'M' + fx(A[0]) + ' ' + fx(A[1]) + 'Q' + fx((A[0] + B[0]) / 2) + ' ' + fx((A[1] + B[1]) / 2 + dip * 2) + ' ' + fx(B[0]) + ' ' + fx(B[1]), fill:'none', stroke:C.ink, 'stroke-width':2}, g);
  for (i = 0; i < n; i++){
    var t = (i + .5) / n, p = swag(A, B, dip, t), q = swag(A, B, dip, t + .5 / n * .9), o = swag(A, B, dip, t - .5 / n * .9);
    var fg = el('g', {class:'flag', style:'animation-delay:' + (-i * .37).toFixed(2) + 's'}, g);
    var d = 'M' + fx(o[0]) + ' ' + fx(o[1]) + 'L' + fx(q[0]) + ' ' + fx(q[1]) + 'L' + fx(p[0]) + ' ' + fx(p[1] + 30) + 'Z';
    fill(fg, d, T(cols[i % 5])); key(fg, d, 1.8);
    flags.push(fg);
  }
  return {g:g, str:str, flags:flags};
}
/* a washing line: shirts and sheets pegged out in the morning, taken in by tea time */
function washing(parent, A, B, T){
  T = T || ident;
  var g = inked(parent, true), items = [], dip = 10, i;
  el('path', {d:'M' + fx(A[0]) + ' ' + fx(A[1]) + 'Q' + fx((A[0] + B[0]) / 2) + ' ' + fx((A[1] + B[1]) / 2 + dip * 2) + ' ' + fx(B[0]) + ' ' + fx(B[1]), fill:'none', stroke:C.ink, 'stroke-width':1.8}, g);
  [[.22, 'shirt', C.teal], [.5, 'sheet', C.cream], [.78, 'sock', C.magenta]].forEach(function(it){
    var p = swag(A, B, dip, it[0]), ig = el('g', {}, g), d;
    if (it[1] === 'shirt') d = 'M' + fx(p[0] - 14) + ' ' + fx(p[1]) + 'h28l9 9-6 6-4-3v26h-26v-26l-4 3-6-6Z';
    else if (it[1] === 'sheet') d = R(p[0] - 17, p[1], 34, 40);
    else d = 'M' + fx(p[0] - 5) + ' ' + fx(p[1]) + 'h11v22l7 6-4 5-14-9Z';
    fill(ig, d, T(it[2])); key(ig, d, 1.6);
    items.push(ig);
  });
  return items;
}
/* chimney smoke: three carved curls, rising */
function smoke(parent, x, y, s){
  var g = el('g', {class:'smoke'}, parent);
  var rb = ribbon([[x, y], [x + 7 * s, y - 26 * s], [x - 5 * s, y - 54 * s], [x + 9 * s, y - 84 * s], [x + 30 * s, y - 108 * s], [x + 58 * s, y - 118 * s]], 9 * s, 26 * s);
  el('path', {d:rb.d, fill:'#EFE6F4', stroke:C.ink, 'stroke-width':2, 'stroke-linejoin':'round'}, g);
  el('path', {d:gouge(x + 2 * s, y - 54 * s, 30 * s, -1.4, 2.4 * s, 3 * s) + gouge(x + 30 * s, y - 104 * s, 30 * s, -.4, 2.6 * s, -2 * s), fill:'#BFB3D6'}, g);
  return g;
}

/* ================= sky pieces: a carved sun, linocut clouds, the moon and stars ================= */
function sunDisc(parent, rad){
  var g = el('g', {}, parent), rays = '', i;
  for (i = 0; i < 16; i++){ var a = i / 16 * 6.283, l = rad * (i % 2 ? .42 : .7), rr = rad * 1.22 + l / 2; rays += gouge(Math.cos(a) * rr, Math.sin(a) * rr, l, a, rad * .17, 0); }
  var rp = el('path', {d:rays, fill:C.sun}, g);
  var disc = el('path', {d:circ(0, 0, rad), fill:C.sun, stroke:C.ink, 'stroke-width':2.6}, g);
  el('path', {d:gouge(-rad * .3, -rad * .42, rad * .7, -.5, rad * .09, 2) + gouge(rad * .18, -rad * .58, rad * .38, -.3, rad * .07, 1) + gouge(-rad * .5, rad * .02, rad * .42, -1.1, rad * .07, 2), fill:'#FFE7A0'}, g);
  return {g:g, rays:rp, disc:disc};
}
function cloud(parent, r, cx, cy, rx, col){
  var d = blob(r, cx, cy, rx * .5, rx * .24, 9) + blob(r, cx - rx * .42, cy + rx * .07, rx * .36, rx * .17, 8) + blob(r, cx + rx * .45, cy + rx * .06, rx * .38, rx * .16, 8);
  var g = el('g', {}, parent);
  el('path', {d:d, fill:col || C.cream}, g);
  el('path', {d:gouge(cx - rx * .1, cy + rx * .05, rx * .8, 0, rx * .03, -4) + gouge(cx + rx * .25, cy + rx * .14, rx * .5, 0, rx * .025, -3), fill:'#C8D8E8', 'fill-opacity':.7}, g);
  return g;
}
function star(x, y, s){ return 'M' + fx(x) + ' ' + fx(y - s) + 'Q' + fx(x + s * .16) + ' ' + fx(y - s * .16) + ' ' + fx(x + s) + ' ' + fx(y) + 'Q' + fx(x + s * .16) + ' ' + fx(y + s * .16) + ' ' + fx(x) + ' ' + fx(y + s) + 'Q' + fx(x - s * .16) + ' ' + fx(y + s * .16) + ' ' + fx(x - s) + ' ' + fx(y) + 'Q' + fx(x - s * .16) + ' ' + fx(y - s * .16) + ' ' + fx(x) + ' ' + fx(y - s) + 'Z'; }
function moon(parent, x, y, rad){
  var g = el('g', {}, parent);
  el('path', {d:circ(x, y, rad), fill:'#FFF3D6', stroke:C.ink, 'stroke-width':2.4}, g);
  el('path', {d:gouge(x - rad * .2, y - rad * .3, rad * .6, -.4, rad * .14, 3) + gouge(x + rad * .3, y + rad * .2, rad * .4, .6, rad * .1, 2) + gouge(x - rad * .35, y + rad * .38, rad * .3, 0, rad * .08, 1), fill:'#E9D7AE'}, g);
  return g;
}
function lit(parent, cs, col){ /* the lit windows and fanlights of every cottage, opaque, over any dark glaze */
  var d = '', bars = '';
  cs.forEach(function(c){
    c.win.forEach(function(q){ d += R(q[0], q[1], q[2], q[3]); bars += 'M' + fx(q[0] + q[2] / 2) + ' ' + fx(q[1]) + 'v' + fx(q[3]) + 'M' + fx(q[0]) + ' ' + fx(q[1] + q[3] / 2) + 'h' + fx(q[2]); });
    var x = c.door[0], b = c.door[1], s = c.door[2];
    d += 'M' + fx(x - 13 * s) + ' ' + fx(b - 48 * s) + 'A' + fx(13 * s) + ' ' + fx(13 * s) + ' 0 0 1 ' + fx(x + 13 * s) + ' ' + fx(b - 48 * s) + 'Z';
  });
  el('path', {d:d, fill:col || C.lamp}, parent);
  key(parent, bars, 2, '#3A2A1C');
}

/* ---------- the carved edge of the block: straight runs, small facets, the odd chip ---------- */
function carve(r, x0, x1, y, amp){
  var pts = [[x0, y]], x = x0;
  while (x < x1){
    x += 22 + r() * 54; var yy = y + (r() - .5) * amp; pts.push([x, yy]);
    if (r() < .18){ var cw = 7 + r() * 12; pts.push([x + cw * .45, yy + 3 + r() * 5]); pts.push([x + cw, yy + (r() - .5) * 2]); x += cw; }
  }
  return pts;
}
function dashes(r, n){ var a = []; for (var i = 0; i < n; i++) a.push(Math.round(40 + r() * 220), Math.round(3 + r() * 9)); return a.join(' '); }
