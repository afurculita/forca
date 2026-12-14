/* ================= toolkit: risograph inks on paper, drawn as isometric blocks ================= */
/* Four drums: fluorescent pink, teal, sunflower and blue. Where two inks overlap they overprint (multiply),
   tones are halftone dots, and the pink, teal and yellow drums land a hair off the blue one (misregistration). */
var NS = 'http://www.w3.org/2000/svg';
var INK = {M:'#F0509A', T:'#3ECFB2', Y:'#FFC945', B:'#3D5EBB', paper:'#FFF7EC', sky:'#DCE7F2', night:'#5563B3', lit:'#FFE27A', flood:'#2B3680'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return v.toFixed(1); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rgb(c){ return [1, 3, 5].map(function(i){ return parseInt(c.substr(i, 2), 16); }); }
/* overprint: inks multiply, the way they do on the drum */
function mul(){
  var r = [255, 255, 255];
  for (var i = 0; i < arguments.length; i++){ var h = rgb(arguments[i]); r = r.map(function(v, j){ return v * h[j] / 255; }); }
  return '#' + r.map(function(v){ var s = Math.round(v).toString(16); return s.length < 2 ? '0' + s : s; }).join('');
}
INK.C = mul(INK.M, INK.Y); INK.G = mul(INK.T, INK.Y); INK.V = mul(INK.M, INK.B);
var ANG = {M:15, T:45, Y:75, C:15, B:30};
var MIS = '-1.6 1.1';

/* ---------- halftone screens: one pattern per (cell, dot, paper, ink, angle), made once ---------- */
var defsEl = document.querySelector('#riso-defs defs'), patN = 0, PATS = {};
function pat(cell, r, bg, dot, ang){
  var key = [cell, r, bg, dot, ang].join('|');
  if (PATS[key]) return PATS[key];
  var id = 'h' + (patN++), p = el('pattern', {id:id, patternUnits:'userSpaceOnUse', width:cell, height:cell, patternTransform:'rotate(' + ang + ')'}, defsEl);
  if (bg) el('rect', {width:cell, height:cell, fill:bg}, p);
  el('circle', {cx:cell / 2, cy:cell / 2, r:r, fill:dot}, p);
  return (PATS[key] = 'url(#' + id + ')');
}
/* the faces of one ink on one paper stock: a halftone roof, a solid side, a side overprinted with blue dots; and the same at night */
var FILLS = {};
function fills(k, stock){
  var key = k + stock;
  if (FILLS[key]) return FILLS[key];
  var ink = INK[k], a = ANG[k] || 15, n = INK.night, sh = mul(ink, INK.B);
  return (FILLS[key] = {
    top:pat(5.4, 1.95, stock, ink, a), sw:ink, se:pat(5.4, 1.85, ink, sh, 15),
    winSW:sh, winSE:mul(ink, INK.B, '#A7B2DD'), tint:pat(6, 1.3, null, ink, a),
    topN:pat(5.4, 1.95, mul(stock, n), mul(ink, n), a), swN:mul(ink, n), seN:mul(ink, n, '#B4BBE0')
  });
}

/* ---------- isometric projection: x runs down-right, y down-left, z up ---------- */
function iso(u, OX, OY){
  var cu = u * .8660254, su = u * .5;
  var P = function(x, y, z){ return [OX + (x - y) * cu, OY + (x + y) * su - (z || 0) * u]; };
  P.u = u; P.cu = cu; P.su = su; P.OX = OX; P.OY = OY;
  P.inv = function(X, Y){ var a = (X - OX) / cu, b = (Y - OY) / su; return [(a + b) / 2, (b - a) / 2]; };
  return P;
}
function poly(pts){ return 'M' + pts.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + 'Z'; }
function quad(P, x0, y0, x1, y1, z){ return poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)]); }
function seg(P, a, b){ var p = P(a[0], a[1], a[2]), q = P(b[0], b[1], b[2]); return 'M' + fx(p[0]) + ' ' + fx(p[1]) + ' L' + fx(q[0]) + ' ' + fx(q[1]); }
function faces(P, x, y, w, d, h, z0){
  z0 = z0 || 0; var z1 = z0 + h;
  return {top:[P(x, y, z1), P(x + w, y, z1), P(x + w, y + d, z1), P(x, y + d, z1)],
    sw:[P(x, y + d, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x, y + d, z1)],
    se:[P(x + w, y, z0), P(x + w, y + d, z0), P(x + w, y + d, z1), P(x + w, y, z1)]};
}
function vbox(g, P, x, y, w, d, h, z0, top, sw, se){
  var f = faces(P, x, y, w, d, h, z0);
  el('path', {d:poly(f.top), fill:top}, g); el('path', {d:poly(f.sw), fill:sw}, g); el('path', {d:poly(f.se), fill:se}, g);
}
/* window slits on the two faces we see, split three ways so they light one group at a time */
function windows(P, x, y, w, d, h, z0, r){
  var o = {sw:['', '', ''], se:['', '', ''], swAll:'', seAll:''}, ww = .3, wh = .32, q, s, z;
  for (z = z0 + .34; z + wh < z0 + h - .2; z += .62){
    for (s = .3; s + ww < w - .18; s += .58){ q = poly([P(x + s, y + d, z), P(x + s + ww, y + d, z), P(x + s + ww, y + d, z + wh), P(x + s, y + d, z + wh)]); o.swAll += q; o.sw[Math.floor(r() * 3)] += q; }
    for (s = .3; s + ww < d - .18; s += .58){ q = poly([P(x + w, y + s, z), P(x + w, y + s + ww, z), P(x + w, y + s + ww, z + wh), P(x + w, y + s, z + wh)]); o.seAll += q; o.se[Math.floor(r() * 3)] += q; }
  }
  return o;
}
/* one block of the city. b.pass: the unprinted street, only its yellow pass is down until "Print it" */
function block(g, P, b, stock){
  var z0 = b.z0 || 0, f = faces(P, b.x, b.y, b.w, b.d, b.h, z0), r = rng(b.seed), wn = windows(P, b.x, b.y, b.w, b.d, b.h, z0, r), F = b.F;
  if (b.pass){
    el('path', {d:poly(f.top), fill:fills('Y', stock).top}, g);
    el('path', {d:poly(f.sw), fill:INK.Y, transform:'translate(' + MIS + ')'}, g);
    el('path', {d:poly(f.se), fill:pat(5.4, 2.4, stock, INK.Y, 75)}, g);
    var p2 = el('g', {'class':'p2'}, g);
    el('path', {d:poly(f.top), fill:F.top}, p2); el('path', {d:poly(f.sw), fill:INK.C, transform:'translate(' + MIS + ')'}, p2); el('path', {d:poly(f.se), fill:INK.C}, p2);
    var p3 = el('g', {'class':'p3'}, g);
    el('path', {d:poly(f.se), fill:pat(5.4, 1.85, null, mul(INK.C, INK.B), 15)}, p3);
    if (wn.swAll) el('path', {d:wn.swAll, fill:F.winSW}, p3);
    if (wn.seAll) el('path', {d:wn.seAll, fill:F.winSE}, p3);
  } else {
    el('path', {d:poly(f.top), fill:F.top}, g);
    el('path', {d:poly(f.sw), fill:F.sw, transform:'translate(' + MIS + ')'}, g);
    el('path', {d:poly(f.se), fill:F.se}, g);
    if (wn.swAll) el('path', {d:wn.swAll, fill:F.winSW}, g);
    if (wn.seAll) el('path', {d:wn.seAll, fill:F.winSE}, g);
    if (!b.day){
      var n = el('g', {'class':'nt'}, g);
      el('path', {d:poly(f.top), fill:F.topN}, n); el('path', {d:poly(f.sw), fill:F.swN, transform:'translate(' + MIS + ')'}, n); el('path', {d:poly(f.se), fill:F.seN}, n);
      var lt = r();
      for (var i = 0; i < 3; i++){
        var t = ((lt + i * .31) % .88 + .05).toFixed(2);
        if (wn.sw[i]) el('path', {d:wn.sw[i], fill:INK.lit, 'class':'lw', style:'--t:' + t}, g);
        if (wn.se[i]) el('path', {d:wn.se[i], fill:'#FFD35C', 'class':'lw', style:'--t:' + t}, g);
      }
    }
  }
  if (b.top > .4) block(g, P, {x:b.x + b.w * .22, y:b.y + b.d * .22, w:b.w * .52, d:b.d * .52, h:b.top, z0:z0 + b.h, seed:b.seed + 1, F:F, pass:b.pass, day:b.day}, stock);
}

/* ---------- traffic: the tabs. Small boxes that drive along the streets ---------- */
var CARS = [INK.C, INK.T, INK.Y, INK.M, INK.G, INK.V, INK.B];
function shade(c){ return mul(c, '#AEB8E2'); }
function car(g, P, y, col){
  vbox(g, P, -.55, y - .26, 1.1, .52, .28, .06, col, col, shade(col));
  vbox(g, P, -.28, y - .21, .56, .42, .2, .34, INK.paper, mul(INK.paper, '#D5DAF0'), mul(INK.paper, '#B9C1E6'));
}
function tram(g, P, y, col){
  vbox(g, P, -1.7, y - .4, 3.4, .8, .72, .08, col, col, shade(col));
  el('path', {d:poly([P(-1.45, y + .4, .38), P(1.45, y + .4, .38), P(1.45, y + .4, .62), P(-1.45, y + .4, .62)]), fill:INK.paper}, g);
  el('path', {d:poly([P(1.7, y - .26, .38), P(1.7, y + .26, .38), P(1.7, y + .26, .62), P(1.7, y - .26, .62)]), fill:INK.paper}, g);
  el('path', {d:seg(P, [0, y, .8], [.5, y, 1.3]) + seg(P, [0, y, .8], [-.3, y, 1.3]), stroke:INK.B, 'stroke-width':fx(P.u * .045), fill:'none', 'stroke-linecap':'round'}, g);
}
function boat(g, P, y, hull, cab){
  vbox(g, P, -.95, y - .3, 1.9, .6, .2, 0, hull, hull, shade(hull));
  vbox(g, P, -.35, y - .2, .75, .4, .32, .2, cab, cab, shade(cab));
}
/* the x range of a street at depth y that can be on screen */
function visX(P, o, y){
  var lo = Math.max(y + (-90 - P.OX) / P.cu, (-90 - P.OY) / P.su - y), hi = Math.min(y + (o.W + 90 - P.OX) / P.cu, (o.H + 140 - P.OY) / P.su - y);
  return [lo - 1, hi + 1];
}
function lane(sc, g, P, o, y, dir, xa, xb, kind, n, seed){
  var r = rng(seed), L = xb - xa, v = dir * (kind === 'tram' ? .3 : kind === 'boat' ? .16 : .52 + (dir > 0 ? .06 : 0));
  for (var i = 0; i < n; i++){
    var mg = el('g', {}, g);
    if (kind === 'tram') tram(mg, P, y, dir > 0 ? INK.T : INK.Y);
    else if (kind === 'boat') boat(mg, P, y, i % 2 ? INK.Y : INK.paper, i % 2 ? INK.M : INK.T);
    else car(mg, P, y, CARS[Math.floor(r() * CARS.length)]);
    sc.movers.push({g:mg, xa:xa, xb:xb, x0:xa + (i + .2 + r() * .5) / n * L, v:v, t:kind === 'tram' ? .02 : kind === 'boat' ? .03 + i * .2 : .06 + ((i + r() * .9) / n) * .86});
  }
}
/* every mover at time `time` (seconds): wrap along its street, fade at the ends, show only as much traffic as the hour has */
function place(sc, time){
  sc.movers.forEach(function(m){
    var L = m.xb - m.xa, x = m.xa + (((m.x0 + m.v * time - m.xa) % L) + L) % L;
    var fade = Math.max(0, Math.min(1, (x - m.xa) / 1.8, (m.xb - x) / 1.8)), vis = Math.min(1, Math.max(0, (sc.T - m.t) * 9)) * fade;
    m.g.setAttribute('transform', 'translate(' + fx(x * sc.P.cu) + ' ' + fx(x * sc.P.su) + ')');
    m.g.setAttribute('opacity', vis.toFixed(2));
  });
}

/* ---------- street furniture ---------- */
function lampRow(g, P, x0, x1, y, seed){
  var r = rng(seed);
  for (var x = x0; x < x1; x += 2.8){
    var b = P(x, y, .85);
    el('path', {d:seg(P, [x, y, 0], [x, y, .85]), stroke:INK.B, 'stroke-width':fx(P.u * .05), 'stroke-linecap':'round'}, g);
    el('circle', {cx:fx(b[0]), cy:fx(b[1]), r:fx(P.u * .2), fill:INK.lit, 'class':'lw', style:'--t:' + (r() * .22).toFixed(2)}, g);
    el('circle', {cx:fx(b[0]), cy:fx(b[1]), r:fx(P.u * .08), fill:INK.B}, g);
  }
}
function pools(g, P, x0, x1, y){ /* the light the lamps throw on the street at night */
  for (var x = x0; x < x1; x += 2.8) el('path', {d:poly([P(x - .9, y, 0), P(x, y - .55, 0), P(x + .9, y, 0), P(x, y + .55, 0)]), fill:INK.lit, 'fill-opacity':.42, 'class':'lw', style:'--t:.1'}, g);
}
/* a name painted on the street: the blue drum lands a little off the colour drum */
function streetName(g, P, x, y, text, fs, ink, cls){
  var p = P(x, y, 0), a = {transform:'matrix(.8660254 .5 -.8660254 .5 ' + fx(p[0]) + ' ' + fx(p[1]) + ')', 'font-family':"'Bricolage Grotesque', sans-serif", 'font-weight':800, 'font-size':fx(fs * P.u), 'letter-spacing':fx(fs * P.u * .03)};
  var t1 = el('text', Object.assign({x:-2.4, y:1.7, fill:INK.B, opacity:.85}, a), g); t1.textContent = text;
  var t2 = el('text', Object.assign({x:0, y:0, fill:ink}, a), g); t2.textContent = text;
  if (cls) { t1.setAttribute('class', cls[0]); t2.setAttribute('class', cls[1]); }
  return [t1, t2];
}
function bridge(g, P, bx, y0, y1, stock, day){
  var w = 1.5, f = faces(P, bx, y0, w, y1 - y0, .3, 0);
  el('path', {d:poly(f.top), fill:stock}, g);
  el('path', {d:poly(f.sw), fill:pat(5.4, 1.9, stock, INK.B, 30)}, g);
  el('path', {d:poly(f.se), fill:INK.B}, g);
  if (!day){ var n = el('g', {'class':'nt'}, g); el('path', {d:poly(f.top), fill:mul(stock, '#9AA5DD')}, n); el('path', {d:poly(f.se), fill:mul(INK.B, INK.night)}, n); }
  var rail = '';
  [bx + .1, bx + w - .1].forEach(function(x){ rail += seg(P, [x, y0 + .2, .66], [x, y1 - .2, .66]); for (var y = y0 + .2; y <= y1 - .1; y += .9) rail += seg(P, [x, y, .3], [x, y, .66]); });
  el('path', {d:rail, stroke:INK.B, 'stroke-width':fx(P.u * .045), fill:'none', 'stroke-linecap':'round'}, g);
}
/* the plate: everything with x >= xw and y >= yn, its edge a halftone fade (dots grow from nothing to solid) */
function region(g, P, o, fill){
  var dl = 1.1, cell = 6, rmax = 4.3, dots = '';
  el('path', {d:quad(P, o.xw + dl, o.yn + dl, o.xw + 300, o.yn + 300, 0), fill:fill}, g);
  for (var j = 0, Y = -4; Y < o.H + 8; Y += cell, j++) for (var X = (j % 2 ? cell / 2 : 0) - 4; X < o.W + 8; X += cell){
    var q = P.inv(X, Y), dist = Math.min(q[0] - o.xw, q[1] - o.yn);
    if (dist <= 0 || dist >= dl) continue;
    var rr = rmax * Math.pow(dist / dl, .9);
    if (rr < .4) continue;
    dots += 'M' + fx(X - rr) + ' ' + fx(Y) + 'a' + fx(rr) + ' ' + fx(rr) + ' 0 1 0 ' + fx(rr * 2) + ' 0a' + fx(rr) + ' ' + fx(rr) + ' 0 1 0 ' + fx(-rr * 2) + ' 0Z';
  }
  if (dots) el('path', {d:dots, fill:fill}, g);
}
/* page text as rectangles in the svg's own units, so the blocks can keep below it */
function zonesOf(svg, list, pad){
  var m = svg.getScreenCTM(), out = [];
  if (!m) return out;
  var inv = m.inverse(), pt = svg.createSVGPoint(), s = 1 / m.a;
  Array.prototype.forEach.call(list, function(e){
    var r = e.getBoundingClientRect(); if (!r.width) return;
    pt.x = r.left; pt.y = r.top; var a = pt.matrixTransform(inv);
    pt.x = r.right; pt.y = r.bottom; var b = pt.matrixTransform(inv);
    out.push([a.x - pad * s, a.y - pad * s, b.x + pad * s, b.y + pad * s]);
  });
  return out;
}
/* a block may not rise into a text zone: lower it, or leave the plot empty */
function cap(P, b, zones){
  var xl = P(b.x, b.y + b.d)[0], xr = P(b.x + b.w, b.y)[0], yb = P(b.x, b.y)[1], ybot = P(b.x + b.w, b.y + b.d)[1];
  zones.forEach(function(z){
    if (z[2] < xl || z[0] > xr || z[1] > ybot) return;
    var hm = (yb - z[3]) / P.u;
    if (hm < b.h + (b.top || 0)) { if (b.top && hm > b.h + .6) b.top = hm - b.h; else { b.top = 0; b.h = Math.min(b.h, hm); } }
  });
  return b.h >= .6;
}

/* ---------- a city: districts (one Project each, one street each), a river with bridges ---------- */
var D = 2.2, S = 1.8; /* a row of blocks is 2.2 deep, a street 1.8 wide (grid units) */
function rowBlocks(xa, xb, yA, hs, skip, seed){
  var x = xa, r = rng(seed), list = [];
  while (x < xb - 1.5){
    var w = Math.min(1.9 + r() * 1.3, xb - x);
    if (skip && x + w > skip[0] && x < skip[1]) { x = skip[1] + .5; continue; }
    list.push({x:x, y:yA + .15, w:w, d:D - .3, h:hs[0] + r() * (hs[1] - hs[0]), seed:seed + list.length * 7 + 3});
    x += w + .45 + r() * .3;
  }
  return list;
}
function city(svg, o, zonesFn){
  svg.textContent = '';
  svg.setAttribute('viewBox', '0 0 ' + o.W + ' ' + o.H);
  var P = iso(o.u, o.OX, o.OY), stock = o.stock || INK.paper, sc = {P:P, movers:[], T:o.T == null ? 1 : o.T};
  var zones = zonesFn ? zonesFn() : [], items = [];
  if (o.flood) { el('rect', {x:-60, y:-60, width:o.W + 120, height:o.H + 120, fill:o.flood}, svg); region(svg, P, o, stock); }
  var ground = el('g', {}, svg);
  o.districts.forEach(function(ds){
    var F = fills(ds.ink, stock), yS = ds.y0 + D;
    el('path', {d:quad(P, ds.xa - .4, ds.y0 - .4, ds.xb + .4, yS + S + D + .4, 0), fill:ds.pass ? fills('Y', stock).tint : F.tint}, ground);
    el('path', {d:quad(P, ds.xa - .4, yS, ds.xb + 8, yS + S, 0), fill:stock}, ground);
    if (ds.tram) [-.7, -.2, .2, .7].forEach(function(dy){ el('path', {d:seg(P, [ds.xa - .4, yS + S / 2 + dy, 0], [ds.xb + 8, yS + S / 2 + dy, 0]), stroke:INK.B, 'stroke-width':fx(P.u * .035), opacity:.7}, ground); });
  });
  var rv = o.river;
  if (rv){
    /* where the plate ends (hero), the river ends too, in a halftone fade */
    var rx0 = o.xw > -30 ? o.xw + 1.1 : -60;
    el('path', {d:quad(P, rx0, rv.y0, 90, rv.y1, 0), fill:pat(5.4, 2.25, stock, INK.B, 30)}, ground);
    el('path', {d:seg(P, [rx0, rv.y0, 0], [90, rv.y0, 0]) + seg(P, [rx0, rv.y1, 0], [90, rv.y1, 0]), stroke:INK.B, 'stroke-width':fx(P.u * .08)}, ground);
    if (o.xw > -30){
      var fd = '';
      for (var j = 0, Y = -4; Y < o.H + 8; Y += 6, j++) for (var X = (j % 2 ? 3 : 0) - 4; X < o.W + 8; X += 6){
        var q = P.inv(X, Y), dq = q[0] - o.xw;
        if (q[1] < rv.y0 || q[1] > rv.y1 || dq <= 0 || dq >= 1.1) continue;
        var fr = 2.7 * Math.pow(dq / 1.1, .9); if (fr < .4) continue;
        fd += 'M' + fx(X - fr) + ' ' + fx(Y) + 'a' + fx(fr) + ' ' + fx(fr) + ' 0 1 0 ' + fx(fr * 2) + ' 0a' + fx(fr) + ' ' + fx(fr) + ' 0 1 0 ' + fx(-fr * 2) + ' 0Z';
      }
      if (fd) el('path', {d:fd, fill:INK.B}, ground);
    }
    var rr = rng(o.seed || 9), vx = visX(P, o, (rv.y0 + rv.y1) / 2), rp = ['', ''];
    vx[0] = Math.max(vx[0], rx0 + .4);
    for (var i = 0; i < 46; i++){ var x = vx[0] + rr() * (vx[1] - vx[0]), y = rv.y0 + .3 + rr() * (rv.y1 - rv.y0 - .6); rp[i % 2] += seg(P, [x, y, 0], [x + .5 + rr() * .5, y, 0]); }
    rp.forEach(function(d, k){ el('path', {d:d, 'class':'ripple' + (k ? ' r2' : ''), stroke:INK.B, 'stroke-width':fx(P.u * .07), 'stroke-linecap':'round', fill:'none'}, ground); });
  }
  if (!o.day){
    var nt = el('g', {'class':'nt'}, svg);
    region(nt, P, o, mul(stock, INK.night));
    o.districts.forEach(function(ds){ var yS = ds.y0 + D; el('path', {d:quad(P, Math.max(o.xw + 1.2, ds.xa - .4), yS, ds.xb + 8, yS + S, 0), fill:mul(stock, '#9AA5DD')}, nt); });
  }
  var top = el('g', {}, svg);
  o.districts.forEach(function(ds){
    var F = fills(ds.ink, stock), yS = ds.y0 + D, yS1 = yS + S, fs = ds.fs || 1, name = ds.name.toUpperCase();
    if (!o.day) { var vx = visX(P, o, yS); pools(top, P, Math.max(vx[0], ds.xa) + .6, Math.min(vx[1], ds.xb), yS + .3); pools(top, P, Math.max(vx[0], ds.xa) + 1.9, Math.min(vx[1], ds.xb), yS1 - .3); }
    if (ds.pass){
      streetName(top, P, ds.label, yS1 - .42, name, fs, INK.Y);
      streetName(top, P, ds.label, yS1 - .42, name, fs, INK.C, ['p3 mb', 'p2']);
    } else streetName(top, P, ds.label, yS1 - .42, name, fs, F.sw);
    var north = rowBlocks(ds.xa, ds.xb, ds.y0, ds.hN, ds.plazaN, ds.seed + 1), south = ds.noSouth ? [] : rowBlocks(ds.xa, ds.xb, yS1, ds.hS, ds.plaza, ds.seed + 2);
    if (ds.tower != null && north.length){
      var tw = north.reduce(function(a, b){ return Math.abs(b.x + b.w / 2 - ds.tower) < Math.abs(a.x + a.w / 2 - ds.tower) ? b : a; });
      tw.h = ds.hN[1] * 1.12; tw.top = 1.4;
    }
    north.concat(south).forEach(function(b){
      b.F = ds.pass ? fills('C', stock) : F; b.pass = ds.pass; b.day = o.day;
      if (cap(P, b, zones)) items.push({k:b.y, x:b.x, draw:function(g){ block(g, P, b, stock); }});
    });
    var ve = visX(P, o, yS + S / 2), xs0 = Math.max(ve[0], o.xw + 1.2, ds.xa - 1.2), xs1 = Math.min(ve[1], ds.xb + 5);
    items.push({k:yS + S / 2, x:0, draw:function(g){
      lampRow(g, P, Math.max(xs0, ds.xa) + .6, Math.min(xs1, ds.xb), yS + .16, ds.seed + 3);
      if (xs1 > xs0 + 3){
        var kind = ds.tram ? 'tram' : 'car', n = ds.tram ? 1 : (ds.cars || 0);
        if (n) { lane(sc, g, P, o, yS + S / 2 - .45, -1, xs0, xs1, kind, n, ds.seed + 5); lane(sc, g, P, o, yS + S / 2 + .45, 1, xs0, xs1, kind, n, ds.seed + 6); }
      }
      lampRow(g, P, Math.max(xs0, ds.xa) + 1.9, Math.min(xs1, ds.xb), yS1 - .16, ds.seed + 4);
    }});
  });
  if (rv) items.push({k:(rv.y0 + rv.y1) / 2, x:0, draw:function(g){
    var yc = (rv.y0 + rv.y1) / 2, vx = visX(P, o, yc);
    vx[0] = Math.max(vx[0], o.xw + 1.6);
    if (rv.boats) { lane(sc, g, P, o, yc - .55, -1, vx[0], vx[1], 'boat', rv.boats, 71); lane(sc, g, P, o, yc + .55, 1, vx[0], vx[1], 'boat', rv.boats, 72); }
    (rv.bridges || []).forEach(function(bx){ bridge(g, P, bx, rv.y0 - .75, rv.y1 + .75, stock, o.day); });
  }});
  items.sort(function(a, b){ return a.k - b.k || a.x - b.x; });
  var cg = el('g', {}, svg);
  items.forEach(function(it){ it.draw(cg); });
  return sc;
}

/* ---------- one clock for every scene's traffic: runs only while a scene is on screen ---------- */
var HOLDERS = [], loopRaf = 0, clock0 = performance.now(), STILL_T = 37, frozen = false;
function loop(now){
  loopRaf = 0; var on = false;
  HOLDERS.forEach(function(h){ if (h.live && h.sc) { place(h.sc, (now - clock0) / 1000 + STILL_T); on = true; } });
  if (on && !reduce && !frozen) loopRaf = requestAnimationFrame(loop);
}
function wake(){ if (!reduce && !frozen && !loopRaf) loopRaf = requestAnimationFrame(loop); }
function still(h){ if (h.sc && (reduce || frozen || !h.live)) place(h.sc, STILL_T); }
function watch(h, sec){
  HOLDERS.push(h);
  new IntersectionObserver(function(es){ h.live = es[0].isIntersecting; sec.classList.toggle('paused', !h.live); if (h.live) wake(); }).observe(sec);
}

/* ---------- riso paper: the ink skips on the paper tooth, a few specks of paper show through ---------- */
var grain = "<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='g' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='3' stitchTiles='stitch'/>" +
  "<feColorMatrix values='0 0 0 0 1  0 0 0 0 .97  0 0 0 0 .92  -13 0 0 0 4.7'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>";
document.documentElement.style.setProperty('--grain', 'url("data:image/svg+xml,' + encodeURIComponent(grain) + '")');
/* the print edge between sections: dots of the next colour grow until they close up, with a pink drum a hair off */
function edgeTile(col){
  var s = "<svg xmlns='http://www.w3.org/2000/svg' width='12' height='60'>", a = '', b = '';
  for (var j = 0; j < 10; j++){
    var r = (.5 + Math.pow(j / 9, 1.25) * 4.4).toFixed(2), y = 3 + j * 6, xs = j % 2 ? [0, 6, 12] : [3, 9];
    xs.forEach(function(x){ a += "<circle cx='" + (x + 1.4) + "' cy='" + (y - 1) + "' r='" + r + "'/>"; b += "<circle cx='" + x + "' cy='" + y + "' r='" + r + "'/>"; });
  }
  s += "<g fill='" + INK.M + "' fill-opacity='.55'>" + a + "</g><g fill='" + col + "'>" + b + "</g><rect y='57' width='12' height='3' fill='" + col + "'/></svg>";
  return 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
}
(function(){
  var st = document.documentElement.style;
  st.setProperty('--rz-cream', edgeTile('#FFF7EC'));
  st.setProperty('--rz-deep', edgeTile('#0E5A5C'));
  st.setProperty('--rz-foot', edgeTile('#F2E6CF'));
})();
