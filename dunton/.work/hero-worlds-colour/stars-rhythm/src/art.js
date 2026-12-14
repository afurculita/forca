var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  night:'#17204A', night2:'#1E2A5C', deep:'#0C112C', line:'#F3E6C4', gold:'#E2B04A', lead:'#4E4C50'};
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* two ways to print the same plate: gold and cream line on the night, or ink on the cream page */
var DARK = {line:C.line, lineOp:.92, gold:C.gold, tintOp:.72, under:'#F3E6C4', blend:'normal', star:'#F6D57A', starEdge:C.deep, hatch:'url(#hatchL)', hatchOp:.3, link:C.gold, linkOp:.55, cart:'#F1E2BC', cartInk:C.night, cloud:'#27346C', tails:'url(#tailG)'};
var LIGHT = {line:C.ink, lineOp:.88, gold:'#A8781F', tintOp:.8, blend:'multiply', star:C.sun, starEdge:C.ink, hatch:'url(#hatchD)', hatchOp:.42, link:'#A8781F', linkOp:.7, cart:C.cream, cartInk:C.ink, cloud:C.cream, tails:'url(#tailP)'};

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return v.toFixed(1); }
function pth(a){ return a.map(function(v){ return typeof v === 'number' ? fx(v) : v; }).join(' '); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + ' h' + fx(w) + ' v' + fx(h) + ' h' + fx(-w) + ' Z'; }
function curve(pts){ /* open Catmull-Rom through the points */
  var d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (var i = 0; i < pts.length - 1; i++){
    var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += ' C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d;
}
function closed(pts){
  var n = pts.length, d = 'M' + fx(pts[0][0]) + ' ' + fx(pts[0][1]);
  for (var i = 0; i < n; i++){
    var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ' C' + fx(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + fx(p1[1] + (p2[1] - p0[1]) / 6) + ' ' + fx(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + fx(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + fx(p2[0]) + ' ' + fx(p2[1]);
  }
  return d + 'Z';
}
function poly(pts){ return 'M' + pts.map(function(p){ return fx(p[0]) + ' ' + fx(p[1]); }).join(' L') + ' Z'; }

/* ---------- the engraver's kit ---------- */
function tint(g, d, col, T, op){
  var w = el('g', {filter:'url(#washS)', opacity:op == null ? T.tintOp : op, style:'mix-blend-mode:' + T.blend}, g);
  el('path', {d:d, fill:col}, w);
  return w;
}
function hatch(g, d, T, op){ return el('path', {d:d, fill:T.hatch, opacity:op == null ? T.hatchOp : op}, g); }
function engrave(g, d, T, w, op){
  var k = el('g', {filter:'url(#nib)', fill:'none', stroke:T.line, 'stroke-linecap':'round', 'stroke-linejoin':'round', opacity:op == null ? T.lineOp : op}, g);
  el('path', {d:d, 'stroke-width':w}, k);
  return k;
}
/* an atlas star: four long rays and four short ones, sized by magnitude */
function starD(x, y, r){
  var p = [];
  for (var i = 0; i < 16; i++){ var a = i * Math.PI / 8 - Math.PI / 2, rr = i % 2 ? r * .28 : (i % 4 === 0 ? r : r * .55); p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  return poly(p);
}
var MAG = [0, 10.5, 7.2, 5];
function star(g, x, y, m, T, k){
  var r = MAG[m] * (k || 1);
  return el('path', {d:starD(x, y, r), fill:T.star, stroke:T.starEdge, 'stroke-width':fx(.7 * (k || 1)), 'stroke-linejoin':'round'}, g);
}
/* a cartouche: a scroll-cornered frame with a ribbon behind it, the Project's name inside */
function cartouche(g, x, y, name, T, size, ribbon){
  var s = size || 18, w = name.length * s * .74 + s * 2.6, h = s * 2.05, n = s * .42, x0 = x - w / 2, y0 = y - h / 2, x1 = x + w / 2, y1 = y + h / 2;
  var cg = el('g', {'class':'cart'}, g);
  var rb = ribbon || C.magenta, tl = s * 1.5;
  [[-1, x0], [1, x1]].forEach(function(e){
    var sx = e[0], bx = e[1];
    var d = pth(['M', bx - sx * s * .4, y - h * .28, 'L', bx + sx * tl, y - h * .34, 'L', bx + sx * tl * .62, y, 'L', bx + sx * tl, y + h * .34, 'L', bx - sx * s * .4, y + h * .28, 'Z']);
    el('path', {d:d, fill:rb, opacity:.9}, cg);
    el('path', {d:d, fill:'none', stroke:T.gold, 'stroke-width':1.1, 'stroke-linejoin':'round'}, cg);
  });
  var f = pth(['M', x0 + n, y0, 'H', x1 - n, 'Q', x1 - n, y0 + n, x1, y0 + n, 'V', y1 - n, 'Q', x1 - n, y1 - n, x1 - n, y1, 'H', x0 + n, 'Q', x0 + n, y1 - n, x0, y1 - n, 'V', y0 + n, 'Q', x0 + n, y0 + n, x0 + n, y0, 'Z']);
  el('path', {d:f, fill:T.cart, stroke:T.gold, 'stroke-width':1.6}, cg);
  el('path', {d:pth(['M', x0 + n + 3, y0 + 4, 'H', x1 - n - 3, 'M', x0 + n + 3, y1 - 4, 'H', x1 - n - 3]), stroke:T.gold, 'stroke-width':.8, fill:'none'}, cg);
  var t = el('text', {x:fx(x), y:fx(y + s * .36), 'text-anchor':'middle', fill:T.cartInk, style:'font:600 ' + s + 'px "Bricolage Grotesque",sans-serif;letter-spacing:.14em'}, cg);
  t.textContent = name.toUpperCase();
  return cg;
}

/* ---------- the three figures, drawn in local units (about 340 wide) ---------- */
var FIG = {
  /* House: walls, a gabled roof, a chimney, a lit window */
  house:(function(){
    var walls = R(-70, -8, 140, 88), roof = poly([[-92, -4], [0, -88], [92, -4]]), chim = poly([[34, -58], [34, -86], [56, -86], [56, -38]]);
    var door = R(-13, 30, 26, 50), win1 = R(-52, 10, 24, 24), win2 = R(28, 10, 24, 24);
    return {
      tints:[[walls, C.coral], [roof, C.violet], [chim, C.magenta], [door, C.violet]],
      lights:[win1, win2],
      shade:poly([[0, -88], [92, -4], [0, -4]]) + R(30, -8, 40, 88),
      lines:walls + roof + chim + door + win1 + win2 + pth(['M', -40, 10, 'V', 34, 'M', 40, 10, 'V', 34, 'M', -52, 22, 'H', -28, 'M', 28, 22, 'H', 52, 'M', -100, 80, 'H', 100]),
      stars:[[0, -88, 1], [-92, -4, 2], [92, -4, 2], [-70, 80, 2], [70, 80, 2], [45, -86, 3], [0, 30, 3]],
      links:[[1, 0], [0, 2], [2, 4], [4, 3], [3, 1], [5, 2], [6, 3], [6, 4]],
      box:[-100, -100, 100, 84]
    };
  })(),
  /* Interviews: a swan in flight, the messenger (a cross of stars, like Cygnus) */
  bird:(function(){
    var wingU = closed([[-34, -8], [-58, -60], [-52, -112], [-22, -158], [-4, -150], [6, -126], [10, -110], [22, -96], [24, -74], [34, -58], [30, -36], [22, -8]]);
    var wingD = closed([[-24, 12], [-34, 64], [-14, 110], [36, 148], [50, 140], [50, 116], [62, 104], [58, 82], [64, 62], [52, 44], [40, 26], [26, 12]]);
    var bodyB = closed([[-74, -6], [-30, -18], [30, -14], [86, 2], [122, 18], [96, 26], [40, 20], [-30, 16], [-72, 8]]);
    var neck = pth(['M', -70, 0, 'C', -104, -6, -126, -30, -150, -40]), head = closed([[-150, -50], [-136, -44], [-140, -32], [-158, -32], [-164, -42]]);
    var beak = poly([[-162, -44], [-184, -38], [-160, -34]]);
    return {
      tints:[[wingU, C.teal], [wingD, C.teal], [bodyB, C.teal], [beak, C.coral]],
      lights:[],
      shade:wingD + closed([[-30, 16], [40, 20], [96, 26], [40, 8], [-20, 6]]),
      lines:wingU + wingD + bodyB + neck + head + beak + pth(['M', -40, -40, 'C', -20, -60, -6, -90, -14, -130, 'M', -6, 40, 'C', 10, 70, 20, 100, 30, 132, 'M', 90, 14, 'L', 120, 20]),
      neck:neck,
      stars:[[118, 18, 1], [-6, 0, 2], [-22, -156, 2], [42, 144, 2], [-160, -40, 3], [-44, -78, 3], [20, 86, 3]],
      links:[[4, 1], [1, 0], [2, 5], [5, 1], [1, 6], [6, 3]],
      box:[-186, -162, 124, 150]
    };
  })(),
  /* Product work: a ship under sail (Argo, rebuilt as a Dunton Project) */
  ship:(function(){
    var hull = closed([[-168, 14], [-150, 22], [-60, 30], [60, 30], [160, 18], [176, 6], [150, 52], [100, 72], [-110, 72], [-150, 50]]);
    function sail(x0, x1, y0, y1, b){ return pth(['M', x0, y0, 'Q', (x0 + x1) / 2, y0 + b * .35, x1, y0, 'Q', x1 + b, (y0 + y1) / 2, x1, y1, 'Q', (x0 + x1) / 2, y1 + b * .25, x0, y1, 'Q', x0 + b * .9, (y0 + y1) / 2, x0, y0, 'Z']); }
    var s1 = sail(-96, 14, -160, -98, 14), s2 = sail(-108, 26, -88, -14, 18), s3 = sail(12, 108, -124, -72, 12), s4 = sail(2, 120, -62, 6, 16);
    var jib = poly([[160, 4], [222, -46], [112, -8]]), flag = poly([[-40, -184], [-4, -176], [-40, -168]]);
    return {
      tints:[[hull, C.violet], [s1, C.sun], [s2, C.sun], [s3, C.sun], [s4, C.sun], [jib, C.coral], [flag, C.magenta]],
      lights:[],
      shade:poly([[-110, 72], [100, 72], [150, 52], [-150, 50]]) + sail(-20, 14, -88, -14, 10) + sail(80, 120, -62, 6, 10),
      lines:hull + s1 + s2 + s3 + s4 + jib + flag + pth(['M', -40, 30, 'V', -184, 'M', 60, 30, 'V', -134, 'M', -150, 40, 'H', 156, 'M', 170, 8, 'L', 222, -46, 'M', -40, -168, 'L', 222, -46, 'M', -40, -184, 'L', -168, 14]) +
        pth(['M', -100, 50, 'h', 10, 'M', -70, 50, 'h', 10, 'M', -40, 50, 'h', 10, 'M', -10, 50, 'h', 10, 'M', 20, 50, 'h', 10, 'M', 50, 50, 'h', 10, 'M', 80, 50, 'h', 10]),
      stars:[[-40, -184, 1], [60, -134, 2], [-168, 14, 2], [176, 6, 2], [222, -46, 3], [-10, 72, 3]],
      links:[[2, 0], [0, 1], [1, 4], [4, 3], [3, 5], [5, 2]],
      box:[-172, -190, 226, 74]
    };
  })()
};
/* draw one figure as a tinted engraving. Returns the group (rotated/scaled) */
function figure(g, kind, x, y, s, rot, T, o){
  o = o || {};
  var F = FIG[kind], k = 1 / s;
  var G = el('g', {'class':'fig-' + kind, transform:'translate(' + fx(x) + ' ' + fx(y) + ') rotate(' + fx(rot || 0) + ') scale(' + s.toFixed(3) + ')'}, g);
  if (T.under) tint(G, F.tints.map(function(t){ return t[0]; }).join(' '), T.under, T, .32);
  F.tints.forEach(function(t){ tint(G, t[0], t[1], T); });
  hatch(G, F.shade, T);
  F.lights.forEach(function(d){ el('path', {d:d, fill:C.sun, opacity:o.lit == null ? .95 : o.lit}, G); });
  if (F.neck) engrave(G, F.neck, T, 11 * Math.min(1, s * 1.2), .95);
  if (F.neck) el('path', {d:F.neck, fill:'none', stroke:C.teal, 'stroke-width':7, 'stroke-linecap':'round', opacity:T.tintOp * .9, style:'mix-blend-mode:' + T.blend}, G);
  engrave(G, F.lines, T, 1.7 * k);
  var lk = el('g', {stroke:T.link, 'stroke-width':fx(1.2 * k), opacity:T.linkOp, fill:'none', 'stroke-dasharray':fx(1 * k) + ' ' + fx(5 * k), 'stroke-linecap':'round'}, G);
  F.links.forEach(function(l){ var a = F.stars[l[0]], b = F.stars[l[1]]; el('path', {d:pth(['M', a[0], a[1], 'L', b[0], b[1]])}, lk); });
  F.stars.forEach(function(st){ star(G, st[0], st[1], st[2], T, k * (o.starK || 1)); });
  return G;
}
/* a local point of a figure, in its parent's units */
function figPt(x, y, s, rot, px, py){ var a = (rot || 0) * Math.PI / 180; return [x + s * (px * Math.cos(a) - py * Math.sin(a)), y + s * (px * Math.sin(a) + py * Math.cos(a))]; }

/* ---------- sky furniture ---------- */
/* scattered stars, kept out of the quiet zones */
function field(g, W, H, n, seed, skip, T, cls){
  var r = rng(seed), out = [];
  for (var i = 0, tries = 0; i < n && tries < n * 20; tries++){
    var x = r() * W, y = r() * H, m = r();
    if (skip && skip(x, y)) continue;
    i++;
    if (m > .93) out.push(star(g, x, y, 3, T, .85));
    else el('circle', {cx:fx(x), cy:fx(y), r:fx(.8 + m * 1.3), fill:T.line, opacity:fx(.35 + m * .55)}, g);
  }
  if (cls) out.forEach(function(s, j){ if (j % 2 === 0) s.setAttribute('class', cls); });
  return out;
}
/* an engraved cloud: a flat base, rounded tops, hatched underneath */
function circ(cx, cy, r){ return pth(['M', cx - r, cy, 'a', r, r, '0', '1', '0', 2 * r, 0, 'a', r, r, '0', '1', '0', -2 * r, 0, 'Z']); }
function cloud(g, x, y, w, T, seed){
  var r = rng(seed), base = w * .09, d = pth(['M', x - w * .44, y, 'H', x + w * .44, 'a', base, base, '0', '0', '0', 0, -2 * base, 'H', x - w * .44, 'a', base, base, '0', '0', '0', 0, 2 * base, 'Z']);
  var n = 4, curls = '';
  for (var i = 0; i < n; i++){
    var u = (i + .5) / n, cx = x - w * .36 + w * .72 * u + (r() - .5) * w * .04, rr = w * (.08 + Math.sin(u * Math.PI) * .1 + r() * .03), cy = y - 2 * base - rr * .35;
    d += circ(cx, cy, rr);
    curls += pth(['M', cx - rr * .5, cy - rr * .15, 'a', rr * .5, rr * .5, '0', '0', '1', rr * .8, -rr * .3]);
  }
  var cg = el('g', {'class':'cloud'}, g);
  el('path', {d:d, fill:'none', stroke:T.line, 'stroke-width':3, opacity:T.lineOp * .8, filter:'url(#nib)'}, cg);
  el('path', {d:d, fill:T.cloud}, cg);
  hatch(cg, R(x - w * .44, y - 2 * base, w * .88, 2 * base), T, T.hatchOp);
  engrave(cg, curls + pth(['M', x - w * .3, y - base * .9, 'H', x + w * .3]), T, 1.2, .6);
  return cg;
}
/* a shooting star: a tail behind the head; the inner group is what the CSS animates */
function meteor(g, x, y, ang, len, T, cls){
  var o = el('g', {transform:'translate(' + fx(x) + ' ' + fx(y) + ') rotate(' + fx(ang) + ') scale(' + (len / 170).toFixed(3) + ')'}, g);
  var m = el('g', {'class':'meteor ' + (cls || '')}, o);
  el('path', {d:'M -170 0 L 0 0', stroke:T.tails, 'stroke-width':2.6, 'stroke-linecap':'round', fill:'none'}, m);
  el('path', {d:'M -120 2.2 L -10 .8', stroke:T.tails, 'stroke-width':1, fill:'none', opacity:.7}, m);
  el('path', {d:starD(0, 0, 6), fill:T === DARK ? '#FFF4D6' : C.lead}, m);
  return o;
}
/* a graduated hour ring, in the margin of the plate: two rules, ticks, roman hours */
var ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
function ring(g, cx, cy, r, a0, a1, T, fs){
  var rg = el('g', {fill:'none', stroke:T.gold, 'stroke-linecap':'round', opacity:.75}, g);
  function arc(rr){ var p0 = [cx + rr * Math.cos(a0 * Math.PI / 180), cy + rr * Math.sin(a0 * Math.PI / 180)], p1 = [cx + rr * Math.cos(a1 * Math.PI / 180), cy + rr * Math.sin(a1 * Math.PI / 180)]; return pth(['M', p0[0], p0[1], 'A', rr, rr, '0', (a1 - a0) > 180 ? '1' : '0', '1', p1[0], p1[1]]); }
  el('path', {d:arc(r), 'stroke-width':1.4}, rg); el('path', {d:arc(r + 16), 'stroke-width':.9}, rg); el('path', {d:arc(r + 42), 'stroke-width':1.4}, rg);
  var tk = '';
  for (var a = Math.ceil(a0 / 2.5) * 2.5; a <= a1; a += 2.5){
    var big = Math.abs(a % 15) < .01, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), l = big ? 16 : (Math.abs(a % 7.5) < .01 ? 10 : 6);
    tk += pth(['M', cx + r * c, cy + r * s, 'L', cx + (r + l) * c, cy + (r + l) * s]);
    if (big){
      var t = el('text', {x:fx(cx + (r + 30) * c), y:fx(cy + (r + 30) * s + (fs || 12) * .36), 'text-anchor':'middle', fill:T.gold, stroke:'none', style:'font:500 ' + (fs || 12) + 'px "IBM Plex Mono",monospace'}, rg);
      t.textContent = ROMAN[((Math.round(a / 15) % 12) + 12) % 12];
    }
  }
  el('path', {d:tk, 'stroke-width':1}, rg);
  return rg;
}
/* Dunton on the horizon: hills, roofs, a church, a windmill; windows lit in sunflower */
function village(g, W, y, H, T, seed, lit, k, church){
  k = k || 1;
  var r = rng(seed), vg = el('g', {'class':'village'}, g), shapes = [], wins = [];
  var hp = []; for (var x = -40; x <= W + 40; x += 40) hp.push([x, y + Math.sin(x * .004 + 1) * 18 * k + Math.sin(x * .011) * 8 * k]);
  var hill = curve(hp) + pth(['L', W + 40, H + 40, 'L', -40, H + 40, 'Z']);
  shapes.push(hill);
  var xs = [], step = 120 * k;
  for (var hx = W * .06; hx < W * .96; hx += step * (.7 + r() * .7)) xs.push(hx);
  xs.forEach(function(hx, i){
    var gy = y + Math.sin(hx * .004 + 1) * 18 * k + Math.sin(hx * .011) * 8 * k + 6 * k, w = (36 + r() * 30) * k, h = (24 + r() * 18) * k, kind = i === Math.floor(xs.length * (church == null ? .62 : church)) ? 'church' : (i === 1 ? 'mill' : 'house');
    if (kind === 'church'){
      shapes.push(R(hx - 16 * k, gy - 96 * k, 32 * k, 96 * k), poly([[hx - 20 * k, gy - 96 * k], [hx, gy - 150 * k], [hx + 20 * k, gy - 96 * k]]), R(hx + 16 * k, gy - 44 * k, 60 * k, 44 * k), poly([[hx + 12 * k, gy - 44 * k], [hx + 46 * k, gy - 66 * k], [hx + 80 * k, gy - 44 * k]]));
      wins.push([hx - 4 * k, gy - 74 * k, 8 * k, 14 * k]);
    } else if (kind === 'mill'){
      shapes.push(poly([[hx - 16 * k, gy], [hx - 9 * k, gy - 70 * k], [hx + 9 * k, gy - 70 * k], [hx + 16 * k, gy]]), poly([[hx - 12 * k, gy - 70 * k], [hx, gy - 84 * k], [hx + 12 * k, gy - 70 * k]]));
      var sails = ''; for (var j = 0; j < 4; j++){ var a = j * Math.PI / 2 + .5; sails += pth(['M', hx, gy - 72 * k, 'L', hx + Math.cos(a) * 54 * k, gy - 72 * k + Math.sin(a) * 54 * k]); }
      vg.millSails = sails;
      wins.push([hx - 3 * k, gy - 40 * k, 6 * k, 9 * k]);
    } else {
      shapes.push(R(hx - w / 2, gy - h, w, h), poly([[hx - w / 2 - 5 * k, gy - h], [hx, gy - h - w * .45], [hx + w / 2 + 5 * k, gy - h]]));
      if (r() > .4) shapes.push(R(hx + w * .18, gy - h - w * .5, 7 * k, w * .3));
      if (r() < lit) wins.push([hx - w * .25, gy - h * .66, 7 * k, 8 * k]);
      if (r() < lit * .7) wins.push([hx + w * .1, gy - h * .66, 7 * k, 8 * k]);
    }
  });
  var all = shapes.join(' ');
  var rim = el('g', {filter:'url(#nib)'}, vg);
  el('path', {d:all, fill:'none', stroke:T.gold, 'stroke-width':2.6, 'stroke-linejoin':'round'}, rim);
  if (vg.millSails) el('path', {d:vg.millSails, fill:'none', stroke:T.gold, 'stroke-width':7 * k, 'stroke-linecap':'round'}, rim);
  el('path', {d:all, fill:C.deep}, vg);
  if (vg.millSails) el('path', {d:vg.millSails, fill:'none', stroke:C.deep, 'stroke-width':4.6 * k, 'stroke-linecap':'round'}, vg);
  hatch(vg, hill, DARK, .1);
  var wg = el('g', {'class':'wins', fill:C.sun}, vg);
  wins.forEach(function(w){ el('path', {d:R(w[0], w[1], w[2], w[3])}, wg); });
  return vg;
}
/* the plate's ground: night, and the fine ruling of the copper */
function skyGround(svg, W, H, col){
  el('rect', {x:-400, y:-400, width:W + 800, height:H + 800, fill:col || C.night}, svg);
  el('rect', {x:-400, y:-400, width:W + 800, height:H + 800, fill:'url(#ruleSky)', opacity:.07}, svg);
}
