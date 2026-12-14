/* ================= toolkit: sign-writing and poster gouache ================= */
var NS = 'http://www.w3.org/2000/svg';
var C = {magenta:'#E4599B', teal:'#3ECFB2', sun:'#FFC945', coral:'#FF6B4A', violet:'#8B5CF6', cream:'#FFF7EC', ink:'#33291F',
  green:'#1E4A3B', ultra:'#25357A', oxblood:'#6B2232',
  gold:'#D8A13A', goldL:'#F7DD8C', goldD:'#7E5016', shade:'#20140D', brass:'#B98A3A',
  stone:'#E8D9B8', lime:'#EFE2C2', brick:'#C66B48', pot:'#C46A3E', glass:'#2C4650', glassL:'#A9C7C8', top:'#86A9AC',
  pave:'#C8B391', kerb:'#E6DAC0', lamp:'#FFE08A', moon:'#F6E8BA', chalk:'#F5F0E4', wood:'#9A6B43', enamel:'#F5F2EA', iron:'#2B2A2E'};
var NIGHT = '#1B2250';
var BRIGHT = [C.magenta, C.teal, C.sun, C.coral, C.violet];
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var UID = 0;

function el(tag, attrs, parent){
  var e = document.createElementNS(NS, tag);
  for (var k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function fx(v){ return (Math.round(v * 10) / 10).toString(); }
function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function smooth(a, b, x){ x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
function pick(r, a){ return a[Math.floor(r() * a.length) % a.length]; }
function hex(c){ return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function mix(a, b, t){ t = Math.min(1, Math.max(0, t)); var x = hex(a), y = hex(b); return '#' + x.map(function(v, i){ var m = Math.round(v + (y[i] - v) * t); return (m < 16 ? '0' : '') + m.toString(16); }).join(''); }
function lum(c){ var v = hex(c).map(function(x){ x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
function contrast(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
function R(x, y, w, h){ return 'M' + fx(x) + ' ' + fx(y) + 'h' + fx(w) + 'v' + fx(h) + 'h' + fx(-w) + 'Z'; }
function RR(x, y, w, h, r){ return 'M' + fx(x + r) + ' ' + fx(y) + 'H' + fx(x + w - r) + 'A' + fx(r) + ' ' + fx(r) + ' 0 0 1 ' + fx(x + w) + ' ' + fx(y + r) + 'V' + fx(y + h - r) + 'A' + fx(r) + ' ' + fx(r) + ' 0 0 1 ' + fx(x + w - r) + ' ' + fx(y + h) + 'H' + fx(x + r) + 'A' + fx(r) + ' ' + fx(r) + ' 0 0 1 ' + fx(x) + ' ' + fx(y + h - r) + 'V' + fx(y + r) + 'A' + fx(r) + ' ' + fx(r) + ' 0 0 1 ' + fx(x + r) + ' ' + fx(y) + 'Z'; }
/* the sign-writer's lining: a panel with hollow (concave) corners */
function concave(x0, y0, x1, y1, r){ var a = 'A' + fx(r) + ' ' + fx(r) + ' 0 0 0 '; return 'M' + fx(x0 + r) + ' ' + fx(y0) + 'H' + fx(x1 - r) + a + fx(x1) + ' ' + fx(y0 + r) + 'V' + fx(y1 - r) + a + fx(x1 - r) + ' ' + fx(y1) + 'H' + fx(x0 + r) + a + fx(x0) + ' ' + fx(y1 - r) + 'V' + fx(y0 + r) + a + fx(x0 + r) + ' ' + fx(y0) + 'Z'; }
function circ(x, y, r){ return 'M' + fx(x - r) + ' ' + fx(y) + 'a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(2 * r) + ' 0a' + fx(r) + ' ' + fx(r) + ' 0 1 0 ' + fx(-2 * r) + ' 0Z'; }
function TAB(x, y, w, h, r){ return 'M' + fx(x) + ' ' + fx(y + h) + 'V' + fx(y + r) + 'Q' + fx(x) + ' ' + fx(y) + ' ' + fx(x + r) + ' ' + fx(y) + 'H' + fx(x + w - r) + 'Q' + fx(x + w) + ' ' + fx(y) + ' ' + fx(x + w) + ' ' + fx(y + r) + 'V' + fx(y + h) + 'Z'; }

/* ---------- a scene: every flat colour is registered, so the hour can repaint it toward night ---------- */
function scene(svg, W, H){
  svg.textContent = '';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  var under = el('g', {}, svg), root = el('g', {filter:'url(#gouache)'}, svg);
  return {svg:svg, under:under, root:root, W:W, H:H, tint:[], fx:[]};
}
function night(c, n){ return n ? mix(c, NIGHT, n * .62) : c; }
function fill(S, parent, d, col, extra){
  var a = {d:d, fill:col};
  if (extra) for (var k in extra) a[k] = extra[k];
  var e = el('path', a, parent);
  S.tint.push([e, col]);
  return e;
}
/* paint without night (lights, gold): set by fx */
function flat(parent, d, col, extra){
  var a = {d:d, fill:col};
  if (extra) for (var k in extra) a[k] = extra[k];
  return el('path', a, parent);
}
function setState(S, st){
  S.tint.forEach(function(t){ t[0].setAttribute(t[2] || 'fill', night(t[1], st.n)); });
  S.fx.forEach(function(f){ f(st); });
}
function txt(parent, s, x, y, fs, tl, a){
  var o = {x:fx(x), y:fx(y), 'font-size':fx(fs), 'text-anchor':'middle', 'font-family':"'Bricolage Grotesque', system-ui, sans-serif", 'font-weight':700};
  if (tl) { o.textLength = fx(tl); o.lengthAdjust = 'spacing'; }
  if (a) for (var k in a) o[k] = a[k];
  var e = el('text', o, parent); e.textContent = s; return e;
}

/* ---------- gouache paper: a fine tooth, made once ---------- */
var tile = "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='p' x='0' y='0' width='100%' height='100%'>" +
  "<feTurbulence type='fractalNoise' baseFrequency='.06' numOctaves='4' seed='7' stitchTiles='stitch' result='n'/>" +
  "<feDiffuseLighting in='n' lighting-color='#fff' surfaceScale='1.6' result='l'><feDistantLight azimuth='225' elevation='64'/></feDiffuseLighting>" +
  "<feComponentTransfer><feFuncR type='linear' slope='.3' intercept='.72'/><feFuncG type='linear' slope='.3' intercept='.71'/><feFuncB type='linear' slope='.3' intercept='.69'/></feComponentTransfer>" +
  "</filter><rect width='100%' height='100%' filter='url(#p)'/></svg>";
document.documentElement.style.setProperty('--paper', 'url("data:image/svg+xml,' + encodeURIComponent(tile) + '")');

/* ---------- gold leaf: a shade line, the leaf, its burnished top half ---------- */
function gilt(S, g, name, cx, by, fs, tl, o){
  o = o || {};
  var t = el('g', {'class':o.cls || 'gild'}, g), id = 'gc' + (++UID);
  var cp = el('clipPath', {id:id, clipPathUnits:'userSpaceOnUse'}, t);
  el('rect', {x:fx(cx - tl), y:fx(by - fs * 1.2), width:fx(tl * 2), height:fx(fs * .82)}, cp);
  txt(t, name, cx + fs * .075, by + fs * .075, fs, tl, {fill:C.shade});
  var body = txt(t, name, cx, by, fs, tl, {fill:C.gold, stroke:C.goldD, 'stroke-width':fx(fs * .028), 'paint-order':'stroke'});
  txt(t, name, cx, by, fs, tl, {fill:C.goldL, 'clip-path':'url(#' + id + ')'});
  S.fx.push(function(st){ body.setAttribute('fill', mix(C.gold, C.goldL, (st.lit || 0) * .32)); });
  return t;
}
/* the sign before the gold: a chalk outline, pounced and dashed */
function chalk(g, name, cx, by, fs, tl){
  return txt(g, name, cx, by, fs, tl, {fill:'none', stroke:C.chalk, 'stroke-width':fx(fs * .03), 'stroke-dasharray':fx(fs * .07) + ' ' + fx(fs * .05), opacity:.9});
}
function signSize(name, w, h){
  var fs = Math.min(h * .56, w * .8 / (name.length * .7));
  return {fs:fs, tl:Math.min(w * .82, fs * .7 * name.length)};
}

/* ---------- window displays: the tabs, in the five brights ---------- */
function tabCard(S, g, x, base, w, h, col, k){
  var y = base - h;
  fill(S, g, TAB(x, y, w, h, Math.min(w * .2, 12 * k)), col);
  fill(S, g, R(x + w * .14, y + h * .16, w * .72, Math.max(5 * k, h * .1)), C.cream);
  fill(S, g, circ(x + w * .26, y + h * .44, Math.max(3 * k, w * .07)), mix(col, C.ink, .35));
  fill(S, g, R(x + w * .4, y + h * .42, w * .44, 3.2 * k), mix(col, '#ffffff', .5));
  fill(S, g, R(x + w * .16, y + h * .6, w * .68, 3.2 * k), mix(col, '#ffffff', .5));
  fill(S, g, R(x + w * .16, y + h * .72, w * .46, 3.2 * k), mix(col, '#ffffff', .5));
}
function display(S, g, win, seed, k, t0){
  var r = rng(seed), x0 = win[0], y0 = win[1], x1 = win[2], bed = win[3], hMax = (bed - y0) * .62, x = x0 + 14 * k, i = 0, items = [];
  /* a brass rail across the top, the hanging tabs on strings */
  fill(S, g, R(x0, y0 + 14 * k, x1 - x0, 4 * k), C.brass);
  var hx = x0 + 30 * k + r() * 30 * k;
  while (hx < x1 - 70 * k){
    var hw = (40 + r() * 18) * k, hh = hw * 1.15, hy = y0 + (34 + r() * 36) * k, hg = el('g', {'class':'item'}, g);
    fill(S, hg, R(hx + hw / 2 - 1.2 * k, y0 + 16 * k, 2.4 * k, hy - y0 - 16 * k), C.ink);
    tabCard(S, hg, hx, hy + hh, hw, hh, BRIGHT[(i + 2) % 5], k);
    items.push(hg); i++;
    hx += hw + (26 + r() * 40) * k;
  }
  /* the bed: standing tabs on brass easels, a teal jar, a stack of boxes */
  while (x < x1 - 50 * k){
    var kind = r(), w = (54 + r() * 40) * k, ig = el('g', {'class':'item'}, g), col = BRIGHT[(i * 3 + 1) % 5];
    if (x + w > x1 - 12 * k) w = x1 - 12 * k - x;
    if (w < 40 * k) break;
    if (kind < .16){
      w = Math.min(w, 56 * k);
      var jh = w * 1.3;
      fill(S, ig, RR(x, bed - jh, w, jh, w * .24), mix(C.teal, C.glass, .2));
      fill(S, ig, R(x + w * .12, bed - jh - 8 * k, w * .76, 12 * k), C.gold);
      fill(S, ig, R(x + w * .2, bed - jh * .62, w * .6, jh * .3), C.cream);
    } else if (kind < .3){
      fill(S, ig, R(x, bed - 34 * k, w, 34 * k), col);
      fill(S, ig, R(x + w * .1, bed - 62 * k, w * .8, 28 * k), BRIGHT[(i + 3) % 5]);
      fill(S, ig, R(x + w * .46, bed - 62 * k, 5 * k, 62 * k), C.cream);
    } else {
      var h = Math.min(hMax, (78 + r() * 90) * k);
      fill(S, ig, R(x + w * .28, bed - 14 * k, 4 * k, 14 * k), C.brass);
      fill(S, ig, R(x + w * .68, bed - 14 * k, 4 * k, 14 * k), C.brass);
      fill(S, ig, R(x + w * .18, bed - 3 * k, w * .64, 3 * k), C.brass);
      tabCard(S, ig, x, bed - 12 * k, w, h, col, k);
    }
    items.push(ig); i++;
    x += w + (12 + r() * 16) * k;
  }
  /* each display comes down at its own time (in dial steps: 1 = 17:30) */
  items.forEach(function(it){
    var t = t0 + r() * 4.2;
    S.fx.push(function(st){ var o = 1 - smooth(t, t + .55, st.v); it.style.opacity = o.toFixed(3); it.style.transform = o < 1 ? 'translate(0,' + fx((1 - o) * 10 * k) + 'px)' : ''; });
  });
}

/* ---------- an awning, striped canvas with a scalloped valance; it rolls up into its box ---------- */
function awning(S, g, x0, x1, y, d, cols, k, a0){
  var a = el('g', {'class':'awn', style:'transform-box:fill-box;transform-origin:50% 0'}, g), sw = 30 * k, n = Math.ceil((x1 - x0) / sw);
  sw = (x1 - x0) / n;
  fill(S, a, R(x0, y, x1 - x0, d), cols[1]);
  var st = '', sc1 = '', sc2 = '';
  for (var i = 0; i < n; i++){
    var sx = x0 + i * sw, sc = 'M' + fx(sx) + ' ' + fx(y + d - .5) + 'A' + fx(sw / 2) + ' ' + fx(sw * .42) + ' 0 0 0 ' + fx(sx + sw) + ' ' + fx(y + d - .5) + 'Z';
    if (i % 2 === 0) { st += R(sx, y, sw, d); sc1 += sc; } else sc2 += sc;
  }
  fill(S, a, st, cols[0]); fill(S, a, sc1, cols[0]); fill(S, a, sc2, cols[1]);
  fill(S, a, R(x0, y + d - 16 * k, x1 - x0, 3 * k), C.ink, {opacity:.16});
  fill(S, a, R(x0, y, x1 - x0, 9 * k), C.ink, {opacity:.18});
  S.fx.push(function(st){ var s = 1 - smooth(a0, a0 + 1.4, st.v); a.style.transform = 'scaleY(' + Math.max(s, .002).toFixed(3) + ')'; a.style.opacity = s < .02 ? 0 : 1; });
  return a;
}

/* ---------- the shopfront: pilasters, consoles, the fascia sign, toplights, the window and its display ---------- */
function shop(S, g, lights, o){
  var k = o.k || 1, x = o.x, w = o.w, pw = Math.max(15 * k, w * .05), cH = o.fH * .36, fy0 = o.y0 + cH, fy1 = fy0 + o.fH, tH = o.fH * .44, wy0 = fy1 + tH, bed = o.bed, gy = o.gy;
  var fx0 = x + pw, fx1 = x + w - pw, fw = fx1 - fx0, pil = o.pil, fas = o.fas, pilD = mix(pil, C.ink, .2), fasL = mix(fas, '#ffffff', .16);
  if (o.up) upper(S, g, lights, x, w, o.up, o.y0, k);
  else if (o.par) { fill(S, g, R(x, o.par, w, o.y0 - o.par), mix(pil, C.lime, .5)); fill(S, g, R(x - 5 * k, o.par - 4 * k, w + 10 * k, 12 * k), mix(pil, '#ffffff', .35)); }
  /* pilasters, each with a flute and a plinth */
  [x, x + w - pw].forEach(function(px){
    fill(S, g, R(px, o.y0, pw, gy - o.y0), pil);
    fill(S, g, R(px + pw * .4, wy0 + 10 * k, pw * .2, bed - wy0 - 4 * k), pilD);
    fill(S, g, R(px - 3 * k, gy - 30 * k, pw + 6 * k, 30 * k), pilD);
  });
  /* the cornice over the sign */
  fill(S, g, R(x - 10 * k, o.y0, w + 20 * k, cH * .5), mix(pil, '#ffffff', .3));
  fill(S, g, R(x - 5 * k, o.y0 + cH * .5, w + 10 * k, cH * .5), pil);
  fill(S, g, R(x - 5 * k, o.y0 + cH * .86, w + 10 * k, cH * .14), pilD);
  /* the fascia: deep enamel, a gold pinstripe with hollow corners */
  fill(S, g, R(fx0, fy0, fw, o.fH), fas);
  fill(S, g, R(fx0, fy0, fw, 5 * k), C.ink, {opacity:.25});
  var lin = el('path', {d:concave(fx0 + 10 * k, fy0 + 11 * k, fx1 - 10 * k, fy1 - 9 * k, 11 * k), fill:'none', stroke:C.gold, 'stroke-width':fx(2.4 * k)}, g);
  S.fx.push(function(st){ lin.setAttribute('stroke', mix(C.gold, C.goldL, (st.lit || 0) * .3)); });
  /* consoles: a scroll each side of the sign */
  [x, x + w - pw].forEach(function(px){
    fill(S, g, 'M' + fx(px) + ' ' + fx(fy0 - 2 * k) + 'h' + fx(pw) + 'v' + fx(o.fH * .82) + 'q0 ' + fx(o.fH * .36) + ' ' + fx(-pw / 2) + ' ' + fx(o.fH * .36) + 'q' + fx(-pw / 2) + ' 0 ' + fx(-pw / 2) + ' ' + fx(-o.fH * .36) + 'Z', fasL);
    fill(S, g, circ(px + pw / 2, fy0 + o.fH * .96, pw * .2), C.gold);
  });
  var sz = signSize(o.name, fw, o.fH), cx = fx0 + fw / 2, by = fy0 + o.fH / 2 + sz.fs * .35;
  if (o.chalk) o.chalkG = { line:chalk(g, o.name, cx, by, sz.fs, sz.tl), gold:gilt(S, g, o.name, cx, by, sz.fs, sz.tl, {cls:'gildIn'}) };
  else gilt(S, g, o.name, cx, by, sz.fs, sz.tl);
  /* toplights: a row of small panes over the window */
  fill(S, g, R(fx0, fy1, fw, tH), fas);
  var nT = Math.max(3, Math.round(fw / (64 * k))), tw = fw / nT, tp = '';
  for (var i = 0; i < nT; i++) tp += R(fx0 + i * tw + 5 * k, fy1 + 7 * k, tw - 10 * k, tH - 12 * k);
  fill(S, g, tp, C.top);
  /* the door and the window */
  var dw = Math.max(78 * k, w * .2), dx = o.door === 'l' ? fx0 : fx1 - dw, gx0 = o.door === 'l' ? fx0 + dw : fx0, gx1 = o.door === 'l' ? fx1 : fx1 - dw;
  fill(S, g, R(gx0, wy0, gx1 - gx0, bed - wy0), fas);
  var win = [gx0 + 7 * k, wy0 + 7 * k, gx1 - 7 * k, bed];
  fill(S, g, R(win[0], win[1], win[2] - win[0], bed - win[1]), C.glass);
  if (o.items) display(S, g, win, o.seed, k, o.t0 == null ? 1 : o.t0);
  else {
    /* after closing: a far lamp at the back of the shop, and the street light on the glass */
    flat(g, RR(win[0] + (win[2] - win[0]) * .62, win[1] + 30 * k, 46 * k, 64 * k, 5 * k), C.lamp, {opacity:.5});
  }
  var nL = (gx1 - gx0) > 300 * k ? 3 : 2, lw = (win[2] - win[0]) / nL, bars = '', refl = '';
  for (i = 1; i < nL; i++) bars += R(win[0] + i * lw - 4 * k, win[1], 8 * k, bed - win[1]);
  for (i = 0; i < nL; i++){
    var lx = win[0] + i * lw, wh = bed - win[1];
    refl += 'M' + fx(lx + lw * .12) + ' ' + fx(win[1] + wh) + 'L' + fx(lx + lw * .46) + ' ' + fx(win[1]) + 'h' + fx(lw * .14) + 'L' + fx(lx + lw * .26) + ' ' + fx(win[1] + wh) + 'Z';
    refl += 'M' + fx(lx + lw * .6) + ' ' + fx(win[1] + wh) + 'L' + fx(lx + lw * .86) + ' ' + fx(win[1]) + 'h' + fx(lw * .05) + 'L' + fx(lx + lw * .65) + ' ' + fx(win[1] + wh) + 'Z';
  }
  if (bars) fill(S, g, bars, fas);
  var rf = flat(g, refl, C.glassL, {opacity:.2});
  S.fx.push(function(st){ rf.setAttribute('opacity', (.2 - st.n * .12).toFixed(3)); });
  /* the stall board and the panelled riser */
  fill(S, g, R(gx0 - 5 * k, bed, gx1 - gx0 + 10 * k, 11 * k), mix(pil, '#ffffff', .25));
  fill(S, g, R(gx0, bed + 11 * k, gx1 - gx0, gy - bed - 11 * k), fas);
  var pp = el('path', {d:R(gx0 + 16 * k, bed + 24 * k, gx1 - gx0 - 32 * k, gy - bed - 48 * k), fill:'none', stroke:fasL, 'stroke-width':fx(3 * k)}, g);
  S.tint.push([pp, fasL, 'stroke']);
  doorway(S, g, dx, dw, fy1, wy0, gy, o, k);
  /* the awning, out until closing time; its box stays */
  if (o.awnD) awning(S, g, fx0 - 6 * k, fx1 + 6 * k, fy1 + 4 * k, o.awnD, o.awn, k, o.a0 == null ? 3 : o.a0);
  fill(S, g, R(fx0 - 8 * k, fy1 - 2 * k, fw + 16 * k, 12 * k), fasL);
  fill(S, g, R(fx0 - 8 * k, fy1 + 3 * k, fw + 16 * k, 2 * k), C.gold);
  /* swan-neck sign lamps on the cornice; at night their light falls on the gold */
  var n = o.lamps || 2;
  for (i = 0; i < n; i++){
    var lx2 = fx0 + (i + .5) * fw / n;
    var arm = el('path', {d:'M' + fx(lx2 - 12 * k) + ' ' + fx(o.y0 + 2 * k) + 'C' + fx(lx2 - 12 * k) + ' ' + fx(o.y0 - 30 * k) + ' ' + fx(lx2 + 12 * k) + ' ' + fx(o.y0 - 34 * k) + ' ' + fx(lx2 + 10 * k) + ' ' + fx(o.y0 - 14 * k), fill:'none', stroke:C.brass, 'stroke-width':fx(4 * k), 'stroke-linecap':'round'}, g);
    S.tint.push([arm, C.brass, 'stroke']);
    fill(S, g, 'M' + fx(lx2) + ' ' + fx(o.y0 - 18 * k) + 'h' + fx(20 * k) + 'l' + fx(7 * k) + ' ' + fx(16 * k) + 'h' + fx(-34 * k) + 'Z', C.brass);
    var bulb = flat(g, R(lx2 - 5 * k, o.y0 - 2 * k, 30 * k, 4 * k), C.lamp, {opacity:0});
    var spread = fw / n * .5, fan = flat(lights, 'M' + fx(lx2 - 4 * k) + ' ' + fx(o.y0 + 1 * k) + 'h' + fx(28 * k) + 'L' + fx(lx2 + 10 * k + spread) + ' ' + fx(fy1) + 'H' + fx(lx2 + 10 * k - spread) + 'Z', C.lamp, {opacity:0});
    (function(b, f){ S.fx.push(function(st){ b.setAttribute('opacity', (st.lit || 0).toFixed(3)); f.setAttribute('opacity', ((st.lit || 0) * .16).toFixed(3)); }); })(bulb, fan);
  }
  return {fy0:fy0, fy1:fy1, wy0:wy0};
}
function doorway(S, g, dx, dw, ty, wy0, gy, o, k){
  var fas = o.fas;
  fill(S, g, R(dx, ty, dw, gy - ty), fas);
  fill(S, g, R(dx + 8 * k, ty + 8 * k, dw - 16 * k, wy0 - ty - 14 * k), C.top);
  txt(g, o.num, dx + dw / 2, wy0 - 14 * k, (wy0 - ty) * .52, 0, {fill:C.gold, stroke:C.shade, 'stroke-width':fx(1.4 * k), 'paint-order':'stroke'});
  fill(S, g, R(dx + 9 * k, wy0, dw - 18 * k, gy - wy0 - 8 * k), o.dcol);
  var dh = gy - wy0;
  fill(S, g, R(dx + 20 * k, wy0 + 14 * k, dw - 40 * k, dh * .46), C.glass);
  fill(S, g, R(dx + 20 * k, wy0 + dh * .58, dw - 40 * k, dh * .3), mix(o.dcol, C.ink, .2));
  fill(S, g, R(dx + 26 * k, wy0 + dh * .62, dw - 52 * k, dh * .22), o.dcol);
  fill(S, g, circ(dx + dw - 22 * k, wy0 + dh * .54, 5 * k), C.brass);
  fill(S, g, R(dx - 4 * k, gy - 8 * k, dw + 8 * k, 8 * k), C.stone);
}
/* upper storeys: a stucco or brick wall, stone quoins, sash windows that light one by one at night */
function upper(S, g, lights, x, w, u, base, k){
  var top = u.top, r = rng(u.seed || 5);
  fill(S, g, R(x, top, w, base - top), u.wall);
  var q = '';
  for (var y = top + 24 * k, i = 0; y < base - 10 * k; y += 34 * k, i++){ q += R(x, y, i % 2 ? 30 * k : 46 * k, 28 * k); q += R(x + w - (i % 2 ? 30 * k : 46 * k), y, i % 2 ? 30 * k : 46 * k, 28 * k); }
  fill(S, g, q, C.stone);
  fill(S, g, R(x - 8 * k, top - 6 * k, w + 16 * k, 20 * k), mix(C.stone, '#ffffff', .3));
  fill(S, g, R(x - 4 * k, top + 14 * k, w + 8 * k, 6 * k), mix(u.wall, C.ink, .3));
  if (u.chim) u.chim.forEach(function(cx){
    fill(S, g, R(cx, top - 84 * k, 70 * k, 84 * k), mix(u.wall, C.ink, .12));
    fill(S, g, R(cx - 5 * k, top - 90 * k, 80 * k, 12 * k), C.stone);
    fill(S, g, R(cx + 10 * k, top - 116 * k, 18 * k, 26 * k), C.pot);
    fill(S, g, R(cx + 42 * k, top - 110 * k, 18 * k, 20 * k), C.pot);
  });
  var fh = (base - top - 40 * k) / u.rows, cw = w / u.cols;
  for (var row = 0; row < u.rows; row++) for (var c = 0; c < u.cols; c++){
    var ww = Math.min(108 * k, cw * .46), wh = fh * .62, wx = x + c * cw + (cw - ww) / 2, wy = top + 40 * k + row * fh + fh * .14;
    fill(S, g, R(wx - 10 * k, wy - 12 * k, ww + 20 * k, wh + 18 * k), C.stone);
    fill(S, g, R(wx + ww / 2 - 9 * k, wy - 18 * k, 18 * k, 18 * k), mix(C.stone, '#ffffff', .3));
    fill(S, g, R(wx, wy, ww, wh), C.glass);
    fill(S, g, R(wx, wy, ww, wh * (.22 + r() * .2)), C.cream);
    var lit = flat(g, R(wx, wy, ww, wh), C.lamp, {opacity:0});
    fill(S, g, R(wx, wy + wh * .5 - 3 * k, ww, 6 * k) + R(wx + ww / 2 - 2.5 * k, wy, 5 * k, wh), C.cream);
    fill(S, g, R(wx - 14 * k, wy + wh + 6 * k, ww + 28 * k, 9 * k), C.stone);
    (function(e, on, off){ S.fx.push(function(st){ e.setAttribute('opacity', (smooth(on, on + .4, st.v) * (1 - smooth(off, off + .4, st.v)) * .92).toFixed(3)); }); })(lit, 4.2 + r() * 3, r() < .4 ? 10 + r() * 1.5 : 99);
  }
}
/* the street: flagstones, a shadow at the shop bases, the kerb */
function pavement(S, g, W, gy, ky, H, k){
  fill(S, g, R(-60, gy, W + 120, ky - gy), C.pave);
  var j = '', rowH = (ky - gy) / 2;
  for (var row = 0; row < 2; row++) for (var x = -60 + (row ? 70 : 0) * k; x < W + 60; x += 150 * k) j += R(x, gy + row * rowH, 2.4 * k, rowH);
  j += R(-60, gy + rowH, W + 120, 2.4 * k);
  fill(S, g, j, mix(C.pave, C.ink, .22));
  fill(S, g, R(-60, gy, W + 120, 10 * k), C.ink, {opacity:.14});
  fill(S, g, R(-60, ky, W + 120, H - ky + 60), C.kerb);
  fill(S, g, R(-60, ky, W + 120, 3 * k), mix(C.pave, C.ink, .45));
}
/* a street lamp: green iron post, a lantern; lit, it throws a soft pool */
function streetLamp(S, g, lights, x, top, gy, k){
  var halo = el('g', {opacity:0}, lights);
  flat(halo, circ(x, top + 28 * k, 40 * k), C.lamp, {'class':'halo', opacity:.2});
  fill(S, g, 'M' + fx(x - 6 * k) + ' ' + fx(gy) + 'L' + fx(x - 4 * k) + ' ' + fx(top + 50 * k) + 'h' + fx(8 * k) + 'L' + fx(x + 6 * k) + ' ' + fx(gy) + 'Z', C.green);
  fill(S, g, R(x - 13 * k, gy - 54 * k, 26 * k, 54 * k), C.green);
  fill(S, g, R(x - 24 * k, top + 56 * k, 48 * k, 5 * k), C.green);
  var glassE = flat(g, 'M' + fx(x - 19 * k) + ' ' + fx(top + 10 * k) + 'H' + fx(x + 19 * k) + 'L' + fx(x + 13 * k) + ' ' + fx(top + 48 * k) + 'H' + fx(x - 13 * k) + 'Z', '#D4E2DA');
  fill(S, g, R(x - 1.5 * k, top + 10 * k, 3 * k, 38 * k), C.green);
  fill(S, g, 'M' + fx(x - 25 * k) + ' ' + fx(top + 12 * k) + 'L' + fx(x) + ' ' + fx(top - 8 * k) + 'L' + fx(x + 25 * k) + ' ' + fx(top + 12 * k) + 'Z', C.green);
  fill(S, g, circ(x, top - 11 * k, 5 * k), C.gold);
  fill(S, g, R(x - 15 * k, top + 46 * k, 30 * k, 6 * k), C.green);
  S.fx.push(function(st){ var l = smooth(3.4, 5, st.v); glassE.setAttribute('fill', mix(night('#D4E2DA', st.n), C.lamp, l)); halo.setAttribute('opacity', l.toFixed(3)); });
}
/* an enamel street plate: white vitreous ground, a blue border and letters */
function enamel(S, g, x, y, w, h, text, k){
  fill(S, g, RR(x + 3 * k, y + 4 * k, w, h, 9 * k), C.ink, {opacity:.2});
  fill(S, g, RR(x, y, w, h, 9 * k), C.enamel);
  var b = el('path', {d:RR(x + 5 * k, y + 5 * k, w - 10 * k, h - 10 * k, 6 * k), fill:'none', stroke:C.ultra, 'stroke-width':fx(3.4 * k)}, g);
  S.tint.push([b, C.ultra, 'stroke']);
  var t = txt(g, text, x + w / 2, y + h * .64, h * .4, w * .7, {'font-family':"'IBM Plex Sans', system-ui, sans-serif", 'font-weight':600, fill:C.ultra});
  S.tint.push([t, C.ultra]);
}
/* a hanging bracket sign: a scrolled iron arm, two chains, a lined board with the d painted on */
function hangSign(S, g, x0, x1, y, k, cls){
  var dir = x1 < x0 ? -1 : 1, iron = el('path', {d:'M' + fx(x0) + ' ' + fx(y) + 'H' + fx(x1) + 'M' + fx(x0) + ' ' + fx(y + 46 * k) + 'Q' + fx(x0 + dir * 40 * k) + ' ' + fx(y + 4 * k) + ' ' + fx(x0 + dir * 92 * k) + ' ' + fx(y + 4 * k) + 'M' + fx(x0 + dir * 54 * k) + ' ' + fx(y + 18 * k) + 'a' + fx(12 * k) + ' ' + fx(12 * k) + ' 0 1 1 ' + fx(dir * 14 * k) + ' ' + fx(10 * k), fill:'none', stroke:C.iron, 'stroke-width':fx(5 * k), 'stroke-linecap':'round'}, g);
  S.tint.push([iron, C.iron, 'stroke']);
  var bx = Math.min(x0, x1) + Math.abs(x1 - x0) * (dir < 0 ? .04 : .2), bw = Math.abs(x1 - x0) * .76, bh = bw * .9, by = y + 28 * k;
  var sw = el('g', {'class':cls || 'swing', style:'transform-box:fill-box;transform-origin:50% 0'}, g);
  fill(S, sw, R(bx + bw * .18, y, 2.6 * k, 30 * k) + R(bx + bw * .8, y, 2.6 * k, 30 * k), C.iron);
  fill(S, sw, R(bx, by, bw, bh), C.ultra);
  fill(S, sw, R(bx + 8 * k, by + 8 * k, bw - 16 * k, bh - 16 * k), C.cream);
  var ln = el('path', {d:concave(bx + 15 * k, by + 15 * k, bx + bw - 15 * k, by + bh - 15 * k, 8 * k), fill:'none', stroke:C.gold, 'stroke-width':fx(2.2 * k)}, sw);
  S.tint.push([ln, C.gold, 'stroke']);
  var s = bw / 34, m = el('g', {transform:'translate(' + fx(bx + bw / 2 - 15 * s) + ' ' + fx(by + bh / 2 - 15.5 * s) + ') scale(' + s.toFixed(3) + ')', fill:'none', 'stroke-width':3, 'stroke-linecap':'round'}, sw);
  [['M22 4v23', C.ink], ['M22 12.5A7.5 7.5 0 0 0 14.15 11.79', C.teal], ['M14.15 11.79A7.5 7.5 0 0 0 10 18.5', C.sun], ['M10 18.5A7.5 7.5 0 0 0 14.15 25.21', C.coral], ['M14.15 25.21A7.5 7.5 0 0 0 22 24.5', C.violet]].forEach(function(p){
    var e = el('path', {d:p[0], stroke:p[1]}, m); S.tint.push([e, p[1], 'stroke']);
  });
  return sw;
}
