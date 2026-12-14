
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
/* fit an svg's user space to its box in CSS pixels, then draw */
function fitPx(svg){ var b = svg.getBoundingClientRect(), W = Math.round(b.width), H = Math.round(b.height); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); return [W, H]; }
function clear(svg){ while (svg.firstChild) svg.removeChild(svg.firstChild); }
function relBox(node, host){ var a = node.getBoundingClientRect(), b = host.getBoundingClientRect(); return {x:a.left - b.left, y:a.top - b.top, w:a.width, h:a.height}; }

/* ---------- 2. the House bench under the clerestory, in pixels ---------- */
function drawS2(){
  var svg = document.getElementById('s2art'), sec = document.getElementById('real-thing'); clear(svg);
  var WH = fitPx(svg), W = WH[0], H = WH[1], S = relBox(sec.querySelector('.sheet'), sec), r = rng(41), defs = el('defs', {}, svg);
  var top = S.y + S.h, fl = Math.min(H - 10, top + 150), phone = W < 760;
  var back = grp(svg);
  el('path', {d:rect(0, 0, W, top), fill:'#dbe7dc'}, back);
  var ww = paint(back), cw = 112, ch = 136, x, y;
  for (y = -20; y < top; y += ch) for (x = -20; x < W; x += cw) el('path', {d:rect(x, y, cw, ch), fill:pick('wash', r)}, ww);
  streaks(back, 0, 0, W, top, .4);
  var bars = ''; for (x = -20; x < W; x += cw) bars += 'M' + x + ' 0 V' + top; for (y = -20; y < top; y += ch) bars += 'M0 ' + y + ' H' + W;
  el('path', {d:bars, stroke:'#7d978a', 'stroke-width':3, fill:'none', opacity:.7}, back);
  /* the clerestory: square lights in a cast-iron rail along the top */
  var s = phone ? 96 : 132, n = Math.ceil(W / (s + 18)) + 1, x0 = (W - n * (s + 18)) / 2, cy = 26;
  el('path', {d:rect(0, cy - 14, W, s + 28), fill:IRON}, back);
  var row = grp(back, {id:'clere' + PID}), rowId = row.id;
  for (var k = 0; k < n; k++) squareLight(row, x0 + k * (s + 18) + 9, cy, s, k, 50);
  el('path', {d:'M0 ' + (cy - 6) + ' H' + W + ' M0 ' + (cy + s + 6) + ' H' + W, stroke:IRON2, 'stroke-width':2.5}, back);
  /* the bench, its shelf, the floor */
  var B = paint(back);
  bricks(B, r, 0, fl, W, H + 20, 14, 44);
  el('path', {d:rect(0, fl, W, H - fl), fill:'#2b2a5a', opacity:.3, style:'mix-blend-mode:multiply'}, back);
  surface(back, 0, 0, W, H, .9);
  /* 10:40: the clerestory throws its squares onto the bench top */
  /* the bench top, in the shade of the window, then the clerestory's squares lying on it */
  el('path', {d:rect(-10, top - 4, W + 20, 34), fill:'#6f4a2c'}, paint(back));
  var benchClip = clipPath(defs, rect(0, top - 2, W, 32));
  /* on the bench top the squares lie flat: squashed to the depth of the board, sheared by the sun */
  var kb = 30 / s;
  thrown(svg, '#' + rowId, benchClip).set([1, 0, -.5, kb, .5 * cy + 30, top - kb * cy], .85);
  var front = grp(svg), L = layers(front);
  el('path', {d:rect(-10, top + 30, W + 20, 36), fill:any(WOOD, r)}, L.body);
  for (x = 60 + r() * 60; x < W; x += 150 + r() * 80) el('path', {d:'M' + fx(x) + ' ' + fx(top + 31) + ' v34', stroke:'#5b3a22', 'stroke-width':2, opacity:.7}, L.body);
  el('path', {d:rect(-10, top + 56, W + 20, 10)}, L.shade);
  [40, W * .5, W - 40].forEach(function(x){ el('path', {d:rect(x - 9, top + 66, 18, fl - top - 66), fill:'#6a4429'}, L.body); });
  /* pots beside the window if there is room, and under the bench */
  if (!phone && S.x > 90){
    [[S.x * .5, 74, 66, 'leaf'], [W - S.x * .5, 80, 70, 'bud']].forEach(function(p){ var soil = pot(L, p[0], top + 2, p[1], p[2], r); plant(L, p[0], soil, 1.8, p[3], r); tag(L, p[0] + 18, soil + 2, r, 1.4); });
    fern(L, S.x * .5 - 10, top - 200, 160, -2.4, .12, r, '#2a8060', 1.2);
  }
  for (x = 70; x < W - 40; x += phone ? 110 : 170){ var soil = pot(L, x, fl, 56, 48, r); plant(L, x, soil, 1.3, x % 3 ? 'seed' : 'leaf', r); }
  surface(front, 0, 0, W, H, .5);
}

/* ---------- 3. the fernery behind the rows: deep green, the weeks going by as you scroll ---------- */
function drawFeat(){
  var svg = document.getElementById('featArt'); clear(svg);
  var WH = fitPx(svg), W = WH[0], H = WH[1], r = rng(61), back = grp(svg);
  el('path', {d:rect(0, 0, W, H), fill:'#1d5d4d'}, back);
  var g = paint(back);
  /* broad vertical bands of glass in shadow, then the iron between them */
  var bw = W < 760 ? 130 : 220;
  for (var x = -40, k = 0; x < W; x += bw, k++) el('path', {d:rect(x, 0, bw, H), fill:any(['#1d5d4d', '#20665a', '#1a5646', '#226b55'], r)}, g);
  streaks(back, 0, 0, W, H, .5, 90);
  for (x = -40; x < W; x += bw) el('path', {d:rect(x - 5, 0, 10, H), fill:IRON}, back);
  /* fronds from both edges, staggered down the page */
  var L = layers(svg), side = 0;
  for (var y = 140; y < H - 100; y += 260 + r() * 120, side++){
    var left = side % 2 === 0, ex = left ? -20 : W + 20, u = y / H;
    for (var j = 0; j < 4; j++) fern(L, ex, y + j * 40, 260 + r() * 160, (left ? -.55 : -2.6) + (r() - .5) * .5, (left ? .05 : -.05) + (r() - .5) * .04, r, any(['#123f33', '#2a7a5e', '#3c8f52', '#17493a'], r), 1.4);
    /* lower down the season turns: buds, then flowers on the climbers */
    if (u > .4) for (var f = 0; f < 4; f++){
      var fxp = left ? 40 + r() * 140 : W - 40 - r() * 140, fyp = y + (r() - .3) * 160;
      if (u > .7) flower(L, fxp, fyp, 1.7, any(BLOOM, r), r);
      else el('path', {d:leafD(fxp, fyp, 16, 6, -1.57), fill:any(BLOOM, r)}, L.bloom);
    }
  }
  surface(svg, 0, 0, W, H, .8);
}

/* ---------- framed scenes: a leaded light behind, a bench in front, the light thrown on the bench ---------- */
function room(svg, o){
  var r = rng(o.seed), defs = el('defs', {}, svg), back = grp(svg);
  el('path', {d:rect(-20, -20, 840, 640), fill:'#dbe7dc'}, back);
  el('path', {d:rect(-20, -20, 840, o.glassB + 40), fill:IRON}, back);
  var row = grp(back, {id:'scl' + (PID++)}), s = o.size || 180;
  for (var k = 0; k * (s + 12) < 820; k++) squareLight(row, 8 + k * (s + 12), o.glassB - s - 6, s, k + o.seed, o.seed);
  var wall = paint(back);
  bricks(wall, r, -20, o.glassB + 10, 840, o.top, 13, 40);
  el('path', {d:rect(-20, o.glassB, 840, 12), fill:'#d3b98c'}, wall);
  bricks(paint(back), r, -20, o.top + 80, 840, 620, 15, 46, ['#7e3f2c', '#8a462f', '#733a29', '#90503a']);
  el('path', {d:rect(-20, o.top - 30, 840, 30), fill:'#6f4a2c'}, paint(back));
  surface(back, -20, -20, 840, 640, .9);
  var clipB = clipPath(defs, rect(-20, o.top - 30, 840, 30));
  thrown(svg, '#' + row.id, clipB).set(floorMatrix(o.top - 30, .1, o.shear || -.3, 400, .05), .8);
  var front = grp(svg), L = layers(front);
  el('path', {d:rect(-20, o.top, 840, 34), fill:any(WOOD, r)}, L.body);
  el('path', {d:rect(-20, o.top + 26, 840, 8)}, L.shade);
  [60, 400, 740].forEach(function(x){ el('path', {d:rect(x - 9, o.top + 34, 18, 120), fill:'#6a4429'}, L.body); });
  o.things(L, r);
  surface(front, -20, -20, 840, 640, .5);
  return L;
}
function drawScenes(){
  /* No. 01, week two: seed trays in labelled beds */
  room(document.getElementById('sc1'), {seed:3, glassB:250, top:430, size:170, things:function(L, r){
    [['House', 20, 40], ['Interviews', 160, 40], ['Product work', 300, 40]].forEach(function(t, i){
      var x0 = t[1], tw = 128;
      el('path', {d:rect(x0, 384, tw, 30), fill:'#8a5a36'}, L.body);
      el('path', {d:rect(x0 + 4, 380, tw - 8, 8), fill:'#4a3426'}, L.body);
      for (var c = 0; c < 6; c++) for (var q = 0; q < 2; q++) seedling(L, x0 + 14 + c * 20 + q * 9, 384 - q * 3, 1.3, r);
      var lx = x0 + tw / 2, g = grp(L.bloom, {transform:'rotate(' + (i - 1) * 3 + ' ' + lx + ' 420)'});
      el('path', {d:rect(lx - 46, 396, 92, 22), fill:'#f6eedd'}, g);
      el('path', {d:'M' + (lx - 2) + ' 418 v22', stroke:'#f6eedd', 'stroke-width':5}, g);
      el('text', {x:lx, y:411.5, 'text-anchor':'middle', 'font-family':'IBM Plex Mono, monospace', 'font-size':11.5, fill:'#33291F'}, g).textContent = t[0];
    });
    var soil = pot(L, 470, 400, 70, 62, r); plant(L, 470, soil, 1.6, 'seed', r);
  }});
  /* No. 02, week five: the House bed came into leaf */
  room(document.getElementById('sc2'), {seed:9, glassB:240, top:440, size:160, shear:.3, things:function(L, r){
    var soil;
    [[560, 84, 76], [650, 70, 64], [735, 90, 80], [470, 64, 58]].forEach(function(p){ soil = pot(L, p[0], 440, p[1], p[2], r); plant(L, p[0], soil, 2.6, 'leaf', r); });
    tag(L, 590, 368, r, 1.6);
    /* a watering can on the bench */
    el('path', {d:'M600 438 L606 392 H664 L670 438 Z', fill:'#3a8f86'}, L.body);
    el('path', {d:'M664 404 L716 372 L720 378 L670 414 Z M612 392 Q636 360 660 392', fill:'none', stroke:'#2d736b', 'stroke-width':6}, L.stem);
  }});
  /* No. 03, week seven: buds, and Steward's cuttings waiting in the trug */
  room(document.getElementById('sc3'), {seed:15, glassB:250, top:440, size:170, shear:.25, things:function(L, r){
    var soil;
    [[700, 86, 78], [610, 70, 62]].forEach(function(p){ soil = pot(L, p[0], 440, p[1], p[2], r); plant(L, p[0], soil, 2.8, 'bud', r); });
    el('path', {d:'M450 440 L470 404 H560 L580 440 Z', fill:'#a87548'}, L.body);
    el('path', {d:'M470 404 Q515 350 560 404', fill:'none', stroke:'#7d5131', 'stroke-width':6}, L.stem);
    for (var i = 0; i < 5; i++){ var x = 478 + i * 18; el('path', {d:'M' + x + ' 410 L' + (x + 10) + ' 360', stroke:'#3f7a34', 'stroke-width':2.2}, L.stem); el('path', {d:leafD(x + 10, 362, 18, 6, -1.2 - i * .1), fill:any(LEAF, r)}, L.leaf); }
    el('path', {d:'M520 430 l40 -18 M524 436 l40 -8', stroke:'#c9c2b4', 'stroke-width':5, 'stroke-linecap':'round'}, L.stem);
  }});
  /* No. 04, week nine: the seed drawer, a card in every drawer */
  room(document.getElementById('sc4'), {seed:21, glassB:230, top:450, size:150, shear:-.2, things:function(L, r){
    el('path', {d:rect(-20, 330, 840, 120), fill:'#7d5131'}, L.body);
    for (var c = 0; c < 10; c++) for (var q = 0; q < 2; q++){
      var x = -10 + c * 84, y = 340 + q * 54;
      el('path', {d:rect(x, y, 76, 46), fill:any(['#966540', '#8a5a36', '#a06e45'], r)}, L.body);
      el('path', {d:rect(x + 22, y + 8, 32, 14), fill:'#f3ead6'}, L.body);
      el('path', {d:circ(x + 38, y + 32, 4), fill:'#d3b98c'}, L.body);
    }
    [[40, 'bloom'], [130, 'bud'], [680, 'bloom'], [770, 'bloom']].forEach(function(p){ var soil = pot(L, p[0], 330, 64, 56, r); plant(L, p[0], soil, 2.2, p[1], r); });
  }});
}

/* ---------- 4. the misted garden door ---------- */
function drawDoor(){
  var svg = document.getElementById('doorArt'), r = rng(77), defs = el('defs', {}, svg);
  var back = grp(svg);
  el('path', {d:rect(-40, -40, 1700, 640), fill:'#dbe7dc'}, back);
  var ww = paint(back);
  for (var y = -40; y < 470; y += 136) for (var x = -40; x < 1700; x += 112) el('path', {d:rect(x, y, 112, 136), fill:pick('wash', r)}, ww);
  streaks(back, -40, -40, 1700, 520, .4);
  var bars = ''; for (x = -40; x < 1700; x += 112) bars += 'M' + x + ' -40 V470'; for (y = -40; y < 470; y += 136) bars += 'M-40 ' + y + ' H1700';
  el('path', {d:bars, stroke:'#7d978a', 'stroke-width':4, fill:'none', opacity:.75}, back);
  var wall = paint(back);
  el('path', {d:rect(-40, 462, 1700, 12), fill:'#d3b98c'}, wall);
  bricks(wall, r, -40, 474, 1700, 600, 13, 40);
  /* the garden outside, drawn once and used twice: sharp where wiped, misted elsewhere */
  var gd = el('g', {id:'garden'}, defs), G2 = layers(gd);
  el('path', {d:rect(160, 40, 600, 160), fill:'#4679cf'}, G2.body);
  el('path', {d:rect(160, 160, 600, 60), fill:'#76dac6'}, G2.body);
  el('path', {d:under([[140, 230], [300, 200], [460, 226], [620, 196], [780, 222]], 140, 780, 480), fill:'#237858'}, G2.body);
  el('path', {d:'M400 480 L440 300 L480 300 L560 480 Z', fill:'#e0972a'}, G2.body);
  for (var i = 0; i < 9; i++){
    var sx = 180 + i * 66 + (r() - .5) * 20, sy = 250 + r() * 70, c = any(BLOOM, r);
    el('path', {d:'M' + fx(sx) + ' 480 L' + fx(sx) + ' ' + fx(sy), stroke:'#2b8763', 'stroke-width':5}, G2.stem);
    el('path', {d:leafD(sx, sy + 70, 30, 10, -.5) + leafD(sx, sy + 110, 30, 10, -2.6), fill:'#3c8f52'}, G2.leaf);
    flower(G2, sx, sy, 2.6, c, r);
  }
  el('path', {d:circ(680, 90, 30), fill:'#ffd567'}, G2.bloom);
  /* a transom of square lights over the whole wall */
  el('path', {d:rect(-40, -6, 1700, 124), fill:IRON}, back);
  var tr = grp(back);
  for (var k = 0; k < 16; k++) squareLight(tr, 6 + k * 106, 8, 96, k + 2, 70);
  /* the door: two leaves of three panes each */
  var panes = '';
  [[200, 144], [480, 144]].forEach(function(d){ for (var q = 0; q < 3; q++) panes += rect(d[0], d[1] + q * 112, 240, 104); });
  var clip = clipPath(defs, panes);
  var outside = grp(svg, {'clip-path':clip});
  el('use', {href:'#garden'}, outside);
  var mask = el('mask', {id:'wipeMask', maskUnits:'userSpaceOnUse', x:0, y:0, width:1600, height:560}, defs);
  el('rect', {x:0, y:0, width:1600, height:560, fill:'#fff'}, mask);
  var wipe = el('path', {id:'wipe', d:'M260 290 C 320 230, 400 230, 430 280 S 520 340, 580 290 S 660 250, 690 300', fill:'none', stroke:'#000', 'stroke-width':120, 'stroke-linecap':'round', 'stroke-linejoin':'round', pathLength:1, 'stroke-dasharray':'1 1', 'stroke-dashoffset':1}, mask);
  var mist = grp(svg, {'clip-path':clip, id:'mistLayer'}), mm = grp(mist, {mask:'url(#wipeMask)'});
  el('use', {href:'#garden', filter:'url(#mistF)'}, mm);
  el('path', {d:rect(160, 120, 640, 360), fill:'#eef2ea', opacity:.72}, mm);
  for (i = 0; i < 26; i++){ var dx = 205 + r() * 510, dy = 150 + r() * 260; el('path', {d:'M' + fx(dx) + ' ' + fx(dy) + ' q1 ' + fx(10 + r() * 30) + ' 0 ' + fx(16 + r() * 40), stroke:'#ffffff', 'stroke-width':fx(1.4 + r() * 1.4), opacity:.8, fill:'none', 'stroke-linecap':'round'}, mm); }
  var fr = grp(svg, {fill:'none', stroke:IRON});
  el('path', {d:rect(186, 130, 548, 350), 'stroke-width':20}, fr);
  el('path', {d:'M460 130 V480 M200 252 H720 M200 364 H720', 'stroke-width':12}, fr);
  el('path', {d:'M450 290 v34 M470 290 v34', stroke:'#c79a45', 'stroke-width':6, 'stroke-linecap':'round'}, fr);
  var L = layers(svg);
  [[860, 470, 90, 82, 'leaf'], [960, 470, 70, 64, 'bud'], [100, 470, 80, 74, 'bloom']].forEach(function(p){ var soil = pot(L, p[0], p[1], p[2], p[3], r); plant(L, p[0], soil, 2.6, p[4], r); });
  surface(svg, -40, -40, 1700, 640, .7);
  return wipe;
}

/* ---------- 5. questions: the potting-shed wall, a vine coming into bud ---------- */
function drawFaq(){
  var svg = document.getElementById('faqArt'); clear(svg);
  var WH = fitPx(svg), W = WH[0], H = WH[1], r = rng(91);
  bricks(paint(svg), r, -20, -10, W + 20, H + 20, 22, 66);
  el('path', {d:rect(0, 0, W, H), fill:'#2b2a5a', opacity:.18, style:'mix-blend-mode:multiply'}, svg);
  var L = layers(svg), vine = [], y;
  for (y = H + 20; y > -40; y -= 90) vine.push([W - 60 + Math.sin(y * .01) * 30, y]);
  el('path', {d:curve(vine), stroke:'#3f6b2e', 'stroke-width':4, fill:'none'}, L.stem);
  vine.forEach(function(p, i){
    el('path', {d:leafD(p[0], p[1], 34, 11, -2.6 + (r() - .5) * .6) + leafD(p[0], p[1] - 40, 32, 10, -.5 + (r() - .5) * .6), fill:any(LEAF, r)}, L.leaf);
    if (i % 2) el('path', {d:leafD(p[0] + 6, p[1] - 20, 14, 5, -1.3), fill:any(BLOOM, r)}, L.bloom);
  });
  surface(svg, 0, 0, W, H, .8);
}
function drawVign(){
  var svg = document.getElementById('vignArt'), r = rng(95);
  bricks(paint(svg), r, -10, -10, 420, 520, 18, 54);
  el('path', {d:arch(92, 46, 216, 420), fill:IRON}, svg);
  panel(svg, Object.assign({x:104, y:58, w:192, h:396, bw:12, lw:5, cellH:46, cellW:40, border:'ruby', border2:'sun', seed:9}, lancetSpec({x:104, y:58, w:192, h:396}, {sky:'cobalt', ring:'magenta'})));
  surface(svg, -10, -10, 420, 520, .7);
}
