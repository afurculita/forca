/* ---------- the Project house, in section (hero units: a 1600 x 1000 sheet) ---------- */
var GL = 700;
var FLOOR = {attic:[108, 300], f1:[314, 486], g:[500, 686], lg:[700, 840], cel:[854, 970]};
function roofIn(x){ return 300 - (300 - 108) * (1 - Math.abs(x - 1200) / 304); }
var ROOF_T = 30;
var FACADE = 'M862 296 L1200 74 L1538 296 L1528 304 V700 H872 V304 Z';
var BANDS = [[40, 306], [306, 494], [494, 706]];
var CUT_X0 = 858, CUT_X1 = 1546;

/* the rooms behind the street front: the whole house, sliced through */
function houseSection(root, r, night){
  var W = level(root, -28, 'pencil'), F = level(root, -30, 'pencil'), O = level(root, -26, 'pencilH'), ST = level(root, -30, 'pencil');
  var S = grp(root), T = level(root, -28, 'pencil'), ink = inkGroup(root);
  /* back walls, one colour per room */
  pc(W, poly([[896, 300], [1200, 108], [1504, 300]]), P.sun, 1, .42);
  pc(W, R(896, 314, 496, 172), P.teal, 1, .4);
  pc(W, R(896, 500, 496, 186), P.coral, 1, .42);
  pc(W, R(896, 700, 496, 140), P.violet, 1, .5);
  pc(W, R(896, 854, 608, 116), P.brick, 1, .5);
  pc(W, R(1400, 314, 104, 526), P.stone, 1, .3);
  var st = '';
  for (var x = 906; x < 1390; x += 22) st += R(x, 314, 8, 172);
  pen(W, st, P.viridian, .32);
  st = '';
  for (x = 906; x < 1390; x += 22) st += R(x, 500, 8, 186);
  pen(W, st, P.brick, .26);
  /* cellar: brick arches on the back wall, lime-washed inside */
  var arch = '';
  for (x = 904; x < 1390; x += 162) arch += 'M' + (x + 8) + ' 970V912Q' + (x + 81) + ' 862 ' + (x + 154) + ' 912V970Z';
  pc(W, arch, P.ochre, 1, .55);
  line(W.ink, arch, .9, .6);
  /* skirtings */
  [[314, 486], [500, 686], [700, 840], [854, 970]].forEach(function(f){ pc(W, R(896, f[1] - 7, 496, 7), P.woodL, 1, .4); line(W.ink, 'M896 ' + (f[1] - 7) + 'H1392', .7, .55); });
  line(W.ink, 'M896 300H1504', .8, .5);

  /* attic: the main room under the roof, the House Project desk */
  pc(F, E(1200, 198, 26), P.cream, 1, .2); pc(F, E(1200, 198, 20), P.sky, 1, .4);
  line(F.ink, E(1200, 198, 26) + E(1200, 198, 20) + 'M1200 178V218M1180 198H1220', 1, .8);
  table(F, 1112, 300, 176, 40, .6, P.woodL);
  pc(F, R(1252, 266, 30, 34), P.wood, 1, .35); line(F.ink, R(1252, 266, 30, 34) + 'M1252 283h30', .8, .8);
  books(F, 992, 1062, 300, 30, r);
  plant(F, 1332, 300, .45, P.violet, r);
  pc(F, R(1060, 296, 262, 4), P.magenta, 1, .2);
  /* the chair at the desk */
  var ch = R(1082, 274, 24, 5) + R(1082, 246, 5, 54) + R(1101, 279, 4, 21);
  pc(F, ch, P.teal, 1, .3); line(F.ink, ch, .9, .85);
  pc(O, R(1146, 222, 84, 36), P.cream, 1, .04);
  line(O.ink, R(1146, 222, 84, 36) + 'M1154 232h30M1154 240h52M1154 248h40', .8, .8);
  deskLamp(O, 1268, 260, .42, P.coral, -1);
  mug(O, 1236, 260, .5, P.magenta);
  bulb(O, 1200, 112, 36, .5);
  var bask = R(1372, 284, 30, 16);
  pc(O, 'M1376 286L1392 248L1398 250L1384 286Z M1386 286L1408 256L1412 259L1394 286Z', P.cream, 1, .1);
  pc(O, bask, P.ochre, 1, .3);
  line(O.ink, bask + 'M1376 286L1392 248L1398 250L1384 286Z M1386 286L1408 256L1412 259L1394 286Z', .8, .8);

  /* first floor: the Projects room */
  shelf(F, 910, 372, 224, .6); shelf(F, 910, 430, 224, .6);
  boxFiles(O, 914, 1128, 372, 46, r);
  books(O, 914, 1128, 430, 40, r);
  pc(F, R(1160, 334, 150, 80), P.ochre, 1, .35);
  var pins = R(1160, 334, 150, 80);
  [[1170, 344, 30, 22, P.cream], [1208, 340, 34, 26, P.sunL], [1250, 346, 46, 20, P.cream], [1174, 374, 40, 28, P.rose], [1222, 376, 30, 24, P.cream], [1260, 372, 38, 30, P.mint]].forEach(function(c){
    pc(O, R(c[0], c[1], c[2], c[3]), c[4], 1, .05); pins += R(c[0], c[1], c[2], c[3]);
  });
  line(F.ink, pins, .8, .8);
  table(F, 1150, 486, 174, 36, .6, P.woodL);
  pc(O, R(1166, 440, 42, 10), P.sun, 1, .25); pc(O, R(1214, 436, 48, 14), P.violet, 1, .3); pc(O, R(1268, 442, 40, 8), P.coral, 1, .25);
  line(O.ink, R(1166, 440, 42, 10) + R(1214, 436, 48, 14) + R(1268, 442, 40, 8) + 'M1214 443h48', .8, .8);
  pendant(O, 1238, 314, 12, P.magenta, .55);
  var fl = 'M1360 486V392M1350 486h20';
  line(F.ink, fl, 1, .85);
  pc(F, 'M1346 392l14 -24l14 24Z', P.violet, 1, .3); line(F.ink, 'M1346 392l14 -24l14 24Z', 1, .85);

  /* ground floor: the hall, a note pinned on the inner door */
  door(F, 1188, 560, 66, 126, P.violet);
  pc(O, R(1204, 582, 34, 24), P.cream, 1, .04);
  line(O.ink, R(1204, 582, 34, 24) + 'M1209 590h22M1209 596h16', .8, .85);
  pc(O, E(1221, 582, 2.6), P.coral, 1, .1);
  pc(F, R(924, 532, 124, 6), P.wood, 1, .3); line(F.ink, R(924, 532, 124, 6), .8, .85);
  coat(O, 948, 538, .56, P.magenta); coat(O, 990, 538, .5, P.teal); coat(O, 1030, 538, .52, P.sun);
  pc(F, R(1062, 650, 24, 36), P.ultra, 1, .35); line(F.ink, R(1062, 650, 24, 36), .9, .85);
  umbrella(O, 1068, 660, .5, P.coral); umbrella(O, 1080, 662, .44, P.teal);
  picture(F, 1100, 540, 56, 42, 'hills', P.brass);
  table(F, 1292, 686, 86, 44, .5, P.woodL);
  pc(O, 'M1308 642q12 -10 24 0Z', P.teal, 1, .3); line(O.ink, 'M1308 642q12 -10 24 0Z', .8, .8);
  pc(F, E(1334, 594, 23), P.brass, 1, .3); pc(F, E(1334, 594, 18), P.skyL, 1, .2);
  line(F.ink, E(1334, 594, 23) + E(1334, 594, 18), .9, .85);
  pendant(O, 1128, 500, 20, P.brass, .5);
  var tiles = '';
  for (x = 896; x < 1392; x += 12) if (((x - 896) / 12) % 2 === 0) tiles += R(x, 680, 12, 6);
  flat(W.ink, tiles, P.ink, .5);

  /* lower ground: Steward's room, its trays and pigeonholes */
  pigeonholes(F, 1170, 714, 156, 66, 6, 3, r);
  table(F, 1160, 840, 182, 32, .5, P.woodL);
  trays(O, 1178, 808, 46, .5, [P.sun, P.coral, P.teal]);
  bell(O, 1300, 808, .55);
  teapot(O, 1256, 808, .44, P.magenta);
  winView(F, 914, 716, 52, 40, r);
  pc(F, R(962, 800, 124, 40), P.wood, 1, .35); line(F.ink, R(962, 800, 124, 40) + 'M1024 800V840', .9, .85);
  deskLamp(O, 990, 800, .4, P.viridian, 1);
  jar(O, 1050, 800, .55, P.sun); jar(O, 1068, 800, .5, P.magenta);
  clock(F, 1110, 744, 15);

  /* cellar: drawers of plain files */
  drawerBank(F, 912, 902, 100, 68, 2, 3, P.viridian, r);
  drawerBank(F, 1018, 902, 100, 68, 2, 3, P.ochre, r);
  drawerBank(F, 1124, 902, 100, 68, 2, 3, P.viridian, r);
  drawerBank(F, 1230, 902, 100, 68, 2, 3, P.ochre, r);
  pc(O, R(1060, 936, 48, 20), P.ochre, 1, .2); pc(O, R(1066, 928, 36, 10), P.cream, 1, .04);
  line(O.ink, R(1060, 936, 48, 20) + R(1066, 928, 36, 10), .8, .85);
  bulb(O, 1124, 854, 18, .5); bulb(O, 1290, 854, 18, .5);
  crate(O, 1340, 970, 44, 30, P.woodL);
  shelf(F, 1334, 912, 54, .5); jar(O, 1346, 912, .42, P.magenta); jar(O, 1362, 912, .42, P.sun); jar(O, 1378, 912, .42, P.coral);

  /* the stair, floor to floor, in its own bay */
  flight(ST, 1404, 970, 1496, 854, 7, .5, null);
  flight(ST, 1496, 840, 1404, 700, 8, .5, P.magenta);
  flight(ST, 1404, 686, 1496, 500, 10, .5, P.magenta);
  flight(ST, 1496, 486, 1408, 300, 10, .5, P.magenta);

  /* the cut: walls, floors, roof, footings */
  var cut = R(880, 300, 16, 696) + R(1504, 300, 16, 696) + R(880, 300, 640, 14) + R(880, 486, 640, 14) + R(880, 686, 640, 14) + R(880, 840, 640, 14) +
    R(1392, 314, 8, 52) + R(1392, 500, 8, 56) + R(1392, 700, 8, 40) + R(1392, 854, 8, 30) + R(866, 970, 668, 26);
  poche(S, cut);
  var roofD = 'M846 ' + fx(roofIn(896) + 50 * .632 - ROOF_T) + 'L1200 ' + (108 - ROOF_T) + 'L1554 ' + fx(roofIn(1504) + 50 * .632 - ROOF_T) + 'V' + fx(roofIn(1504) + 50 * .632) + 'L1200 108L846 ' + fx(roofIn(896) + 50 * .632) + 'Z';
  el('path', {d:roofD, fill:'url(#roofHatch)'}, S);
  line(ink, cut + roofD, 1.5, .92);
  /* the chimney through the roof, the ridge beam and purlins cut through */
  var chim = R(1366, 104, 40, 116);
  pc(T, chim, P.brick, 1, .4);
  pc(T, R(1360, 98, 52, 10), P.stone, 1, .3);
  pc(T, R(1372, 82, 12, 16) + R(1390, 86, 11, 12), P.coral, 1, .3);
  var cc = '';
  for (var cy = 116; cy < 220; cy += 9) cc += 'M1366 ' + cy + 'h40';
  line(T.ink, chim + R(1360, 98, 52, 10) + R(1372, 82, 12, 16) + R(1390, 86, 11, 12), 1.1, .9);
  line(T.ink, cc, .5, .3);
  [990, 1092, 1308, 1410].forEach(function(px){ var y = roofIn(px); pc(T, R(px - 7, y, 14, 14), P.woodL, 1, .3); cutTimber(T.ink, px - 7, y, 14, 14); });
  pc(T, R(1193, 108, 14, 16), P.woodL, 1, .3); cutTimber(T.ink, 1193, 108, 14, 16);
  return {walls:W, objects:O};
}

/* lit windows, each a different colour, shaped like the tabs they stand for */
var WINS = [
  {x:1040, y:222, w:38, h:52, band:0}, {x:1322, y:222, w:38, h:52, band:0},
  {x:920, y:344, w:84, h:116, band:1, box:1, sh:1}, {x:1050, y:344, w:84, h:116, band:1, box:1, sh:1}, {x:1180, y:344, w:84, h:116, band:1, box:1, sh:1}, {x:1426, y:344, w:50, h:116, band:1},
  {x:920, y:548, w:84, h:106, band:2, sh:1}, {x:1040, y:548, w:84, h:106, band:2, sh:1}, {x:1426, y:556, w:50, h:100, band:2}
];
function windowsLit(L, r, cols, night){
  var d = '';
  WINS.forEach(function(w, i){
    var c = cols[i % cols.length];
    pc(L, TAB(w.x, w.y, w.w, w.h), c, 1, .06);
    var cur = 'M' + w.x + ' ' + (w.y + 4) + 'q' + fx(w.w * .22) + ' ' + fx(w.h * .2) + ' ' + fx(w.w * .1) + ' ' + fx(w.h * .58) + 'L' + w.x + ' ' + fx(w.y + w.h * .62) + 'Z' +
      'M' + (w.x + w.w) + ' ' + (w.y + 4) + 'q' + fx(-w.w * .22) + ' ' + fx(w.h * .2) + ' ' + fx(-w.w * .1) + ' ' + fx(w.h * .58) + 'L' + (w.x + w.w) + ' ' + fx(w.y + w.h * .62) + 'Z';
    pen(L, cur, night ? P.coral : DEEP[i % 5], .55);
    d += TAB(w.x, w.y, w.w, w.h) + 'M' + fx(w.x + w.w / 2) + ' ' + w.y + 'V' + (w.y + w.h) + 'M' + w.x + ' ' + fx(w.y + w.h * .45) + 'H' + (w.x + w.w);
  });
  pc(L, E(1200, 190, 30), night ? P.lamp : P.sun, 1, .06);
  d += E(1200, 190, 30) + 'M1200 160V220M1170 190H1230M1179 169L1221 211M1221 169L1179 211';
  /* the fanlight over the front door */
  var fan = 'M1160 560A45 45 0 0 1 1250 560Z';
  pc(L, fan, night ? P.lamp : P.sunL, 1, .06);
  d += fan + 'M1205 560L1172 530M1205 560L1205 515M1205 560L1238 530';
  /* the lantern by the door */
  var lan = TAB(1264, 566, 16, 24, 5);
  pc(L, lan, P.lamp, 1, .04);
  d += lan + 'M1262 566h20M1272 560V548H1290V560';
  line(L.ink, d, 1.1, .88);
}
function facade(root, r, night, bodyOnly){
  var B = level(root, -32, 'pencil'), D = level(root, -26, 'pencil'), L = level(root, -30, 'pencilH');
  pc(B, FACADE, P.coral, 1, .4);
  /* brick courses and a few darker bricks */
  var cr = '', dk = '';
  for (var y = 305; y < 700; y += 9){
    cr += 'M872 ' + y + 'H1528';
    var off = ((y - 305) / 9) % 2 ? 13 : 0;
    for (var x = 878 + off; x < 1524; x += 26){ cr += 'M' + x + ' ' + y + 'v9'; if (r() < .07) dk += R(x, y, 26, 9); }
  }
  for (y = 92; y < 296; y += 9){
    var hw = (y - 74) / 222 * 338;
    cr += 'M' + fx(1200 - hw + 8) + ' ' + y + 'H' + fx(1200 + hw - 8);
    for (x = 1200 - hw + 14 + (((y - 92) / 9) % 2 ? 13 : 0); x < 1200 + hw - 10; x += 26){ cr += 'M' + fx(x) + ' ' + y + 'v9'; if (r() < .07) dk += R(x, y, 26, 9); }
  }
  pen(B, dk, P.brick, .55);
  line(B.ink, cr, .55, .2);
  /* stone: quoins, the gable coping, cornice, string course, plinth */
  var stone = '';
  for (y = 304; y < 660; y += 26){ var k = ((y - 304) / 26) % 2; stone += R(872, y, k ? 22 : 34, 13) + R(k ? 1506 : 1494, y, k ? 22 : 34, 13); }
  stone += 'M862 296L1200 74L1538 296L1520 296L1200 88L880 296Z';
  stone += R(856, 292, 688, 14) + R(866, 486, 668, 10) + R(872, 660, 656, 40);
  pc(D, stone, P.stone, 1, .3);
  var dent = '';
  for (x = 862; x < 1540; x += 12) dent += R(x, 306, 6, 5);
  pc(D, dent, P.stone, 1, .3);
  line(D.ink, stone, .9, .8); line(D.ink, dent, .6, .6);
  /* window surrounds, sills, shutters, window boxes */
  var sur = '', sh = '', bx = '';
  WINS.forEach(function(w){
    sur += TAB(w.x - 7, w.y - 7, w.w + 14, w.h + 10) + R(w.x - 11, w.y + w.h + 2, w.w + 22, 7);
    if (w.sh){ sh += R(w.x - 30, w.y, 20, w.h) + R(w.x + w.w + 10, w.y, 20, w.h); }
    if (w.box) bx += R(w.x - 6, w.y + w.h + 9, w.w + 12, 12);
  });
  pc(D, sur, P.cream, 1, .2);
  pc(D, sh, P.viridian, 1, .35);
  pc(D, bx, P.brick, 1, .3);
  var slats = '';
  WINS.forEach(function(w){ if (!w.sh) return; for (var yy = w.y + 8; yy < w.y + w.h - 4; yy += 8) slats += 'M' + (w.x - 28) + ' ' + yy + 'h16M' + (w.x + w.w + 12) + ' ' + yy + 'h16'; });
  line(D.ink, sur + sh + bx, 1, .85); line(D.ink, slats, .55, .5);
  /* flowers in the window boxes */
  var fl = '';
  WINS.forEach(function(w){
    if (!w.box) return;
    for (var fx0 = w.x - 2; fx0 < w.x + w.w + 4; fx0 += 9){
      var c = pick(r, [P.magenta, P.sun, P.violet, P.coral, P.cream]);
      pc(L, E(fx0, w.y + w.h + 5 - r() * 6, 4.2), c, 1, .1);
      fl += 'M' + fx0 + ' ' + (w.y + w.h + 9) + 'v-5';
    }
    pen(L, R(w.x - 4, w.y + w.h + 4, w.w + 8, 6), P.leaf, .8);
  });
  line(L.ink, fl, .6, .6);
  /* the front door, its surround and keystone, the steps */
  var dsur = 'M1148 686V560A57 57 0 0 1 1262 560V686Z', dk2 = 'M1196 506h18l-3 14h-12Z';
  pc(D, dsur, P.stone, 1, .25); pc(D, dk2, P.stone, 1, .2);
  door(D, 1160, 560, 90, 126, P.teal);
  pc(L, E(1205, 610, 6) + R(1190, 640, 30, 6), P.brass, 1, .2);
  line(L.ink, E(1205, 610, 6) + R(1190, 640, 30, 6) + E(1236, 628, 3), .9, .85);
  var steps = R(1146, 686, 118, 7) + R(1138, 693, 134, 7);
  pc(D, steps, P.stone, 1, .25);
  line(D.ink, dsur + dk2 + steps, 1.1, .85);
  /* the downpipe */
  line(D.ink, 'M1520 300V700M1516 300h8M1514 400h12M1514 500h12M1514 600h12', 1.4, .75);
  if (bodyOnly) return;
  if (night){
    var gz = grp(root, {style:'mix-blend-mode:multiply', opacity:.62});
    var GZ = level(gz, 30, 'pencilH');
    pc(GZ, FACADE, P.ultraD, 1, .35);
  }
  windowsLit(level(root, -28, 'pencilH'), r, night ? [P.lamp, P.sunL, P.peach, P.lamp, P.rose] : LIT, night);
}
/* the cut through the street front: one band per storey, the top storey first */
function bandOpen(t){ return BANDS.map(function(b, i){ return smooth(i * .25, i * .25 + .5, t); }); }
function cutGeometry(t){
  var e = bandOpen(t), xs = e.map(function(v){ return CUT_X0 + (CUT_X1 - CUT_X0 + 12) * v; });
  var clip = '', edge = '';
  BANDS.forEach(function(b, i){ clip += R(xs[i], b[0], 1700 - xs[i], b[1] - b[0]); });
  edge = 'M' + fx(xs[0]) + ' ' + BANDS[0][0] + 'V' + BANDS[0][1] + 'H' + fx(xs[1]) + 'V' + BANDS[1][1] + 'H' + fx(xs[2]) + 'V' + BANDS[2][1];
  return {clip:clip, edge:edge, open:e};
}

/* the street at 07:30: sky, the town behind, a tree, a lamp, a bench, the ground cut through */
function street(root, defs, r){
  /* sky: pencil pressure eases off towards the words, down to the bare paper */
  el('rect', {x:-900, y:-1900, width:3400, height:2700, fill:P.paper}, root);
  var SK = level(root, -24, 'pencilL');
  var hg = el('linearGradient', {id:'skyH', gradientUnits:'userSpaceOnUse', x1:420, y1:0, x2:1020, y2:0}, defs);
  el('stop', {offset:0, 'stop-color':'#383838'}, hg); el('stop', {offset:1, 'stop-color':'#fff'}, hg);
  var vg = el('linearGradient', {id:'skyT', gradientUnits:'userSpaceOnUse', x1:0, y1:-560, x2:0, y2:30}, defs);
  el('stop', {offset:0, 'stop-color':'#000', 'stop-opacity':.72}, vg); el('stop', {offset:1, 'stop-color':'#000', 'stop-opacity':0}, vg);
  var mk = el('mask', {id:'skyM', maskUnits:'userSpaceOnUse', x:-900, y:-1900, width:3400, height:2700}, defs);
  el('rect', {x:-900, y:-1900, width:3400, height:2700, fill:'url(#skyH)'}, mk);
  el('rect', {x:-900, y:-1900, width:3400, height:2700, fill:'url(#skyT)'}, mk);
  SK.g.setAttribute('mask', 'url(#skyM)');
  pc(SK, R(-900, -1900, 3400, 2600), P.sky, .9, .5);
  pen(SK, R(900, -1900, 1600, 2060), P.ultra, .16);
  var CL = level(root, -18, 'pencilL');
  cloud(CL, 1010, 214, 150); cloud(CL, 250, 590, 150); cloud(CL, 1240, -180, 170); cloud(CL, 860, -330, 130);
  /* the town behind, pale */
  var TW = level(root, -26, 'pencilL'), tw = '', win = '';
  function town(x0, x1, seed){
    var q = rng(seed), x = x0;
    while (x < x1){
      var w = 50 + q() * 50, h = 70 + q() * 90, top = GL - 30 - h, gable = q() < .55;
      var hp = gable ? poly([[x, GL - 20], [x, top], [x + w / 2, top - w * .45], [x + w, top], [x + w, GL - 20]]) : R(x, top, w, h + 10);
      pc(TW, hp, q() < .5 ? P.lilac : P.mint, 1, .5);
      tw += hp;
      for (var wy = top + 14; wy < GL - 50; wy += 30) for (var wx = x + 10; wx < x + w - 14; wx += 18) if (q() < .55) win += TAB(wx, wy, 8, 12, 3);
      x += w + 4 + q() * 10;
    }
  }
  town(-900, 740, 5); town(1560, 2500, 8);
  pc(TW, win, P.sunL, 1, .2);
  line(TW.ink, tw, .8, .45); line(TW.ink, win, .5, .4);
  /* trees, a hedge, flowers, a lamp post, a bench, a bicycle */
  var TR = level(root, -30, 'pencil');
  function canopy(cx, cy, rad, seed){
    var q = rng(seed), d = '';
    for (var i = 0; i <= 14; i++){ var a = i / 14 * 6.283, rr = rad * (.86 + q() * .2); d += (i ? 'L' : 'M') + fx(cx + Math.cos(a) * rr) + ' ' + fx(cy + Math.sin(a) * rr * .9); }
    return d + 'Z';
  }
  [[796, 572, 74, 3, 14], [1588, 604, 52, 4, 10], [96, 612, 58, 6, 10]].forEach(function(t){
    var tr = R(t[0] - t[4] / 2, t[1], t[4], GL - t[1]), cn = canopy(t[0], t[1], t[2], t[3]);
    pc(TR, tr, P.wood, 1, .35);
    pc(TR, cn, P.leaf, 1, .4);
    pen(TR, canopy(t[0] + t[2] * .2, t[1] + t[2] * .25, t[2] * .55, t[3] + 1), P.leafD, .7);
    pen(TR, canopy(t[0] - t[2] * .3, t[1] - t[2] * .3, t[2] * .32, t[3] + 2), P.teal, .45);
    line(TR.ink, tr + cn + 'M' + t[0] + ' ' + fx(t[1] + 10) + 'l-' + fx(t[2] * .3) + ' -' + fx(t[2] * .3) + 'M' + t[0] + ' ' + fx(t[1] + 20) + 'l' + fx(t[2] * .35) + ' -' + fx(t[2] * .25), 1, .8);
  });
  var hedge = 'M560 ' + GL + 'V672Q560 656 576 656H846Q862 656 862 672V' + GL + 'Z';
  pc(TR, hedge, P.leafD, 1, .4);
  var tul = '';
  for (var tx = 572; tx < 856; tx += 13){ var c = pick(r, [P.magenta, P.coral, P.sun, P.violet]); pc(TR, 'M' + tx + ' 652q-5 -10 0 -14q5 4 5 0q5 4 0 14Z', c, 1, .2); tul += 'M' + (tx + 2) + ' 652v6'; }
  line(TR.ink, hedge, 1, .8); line(TR.ink, tul, .6, .6);
  var post = R(686, 520, 7, 180) + R(680, 690, 19, 10), lan = TAB(678, 486, 23, 30, 6);
  pc(TR, post, P.ultraD, 1, .4); pc(TR, lan, P.lamp, 1, .05);
  line(TR.ink, post + lan + 'M674 486h31M689 476v10M678 516h23', 1, .85);
  var bench = R(452, 662, 104, 7) + R(452, 640, 104, 6) + R(460, 669, 6, 31) + R(542, 669, 6, 31);
  pc(TR, bench, P.teal, 1, .3); line(TR.ink, bench, 1, .85);
  var wheels = E(312, 676, 22) + E(384, 676, 22);
  line(TR.ink, wheels + 'M312 676L338 650L372 650L384 676M338 650L352 676L372 650M352 676L312 676M336 644h10M372 650l-4 -14h10', 1.3, .85);
  el('path', {d:'M312 676L338 650L372 650L384 676M338 650L352 676L372 650M352 676L312 676', stroke:P.coral, 'stroke-width':3.5, fill:'none'}, TR.pen);
  pc(TR, R(380, 624, 24, 14), P.sun, 1, .3); line(TR.ink, R(380, 624, 24, 14), .9, .85);
  /* the pavement and the ground, cut through */
  var GR = level(root, -20, 'pencilL');
  el('path', {d:R(-900, GL, 3400, 600), fill:'url(#earthHatch)'}, root.insertBefore(grp(root), GR.g));
  pen(GR, R(-900, GL, 3400, 50), P.ochre, .5);
  pen(GR, R(-900, GL + 50, 3400, 110), P.brick, .32);
  pen(GR, R(-900, GL + 160, 3400, 400), P.violetD, .2);
  var stones = '';
  for (var i = 0; i < 70; i++){ var sx = -600 + r() * 2900, sy = GL + 20 + r() * 300; if (sx > 840 && sx < 1560) continue; stones += E(sx, sy, 4 + r() * 7, 3 + r() * 4); }
  pc(GR, stones, P.stone, 1, .3);
  line(GR.ink, stones, .7, .55);
  var pave = R(-900, GL - 8, 3400, 8);
  pc(GR, pave, P.stone, 1, .3);
  line(GR.ink, 'M-900 ' + (GL - 8) + 'H880M1520 ' + (GL - 8) + 'H2500', .9, .7);
  line(GR.ink, 'M-900 ' + GL + 'H2500', 1.8, .92);
  var roots = 'M792 700q-10 30 -36 44M800 700q8 40 30 58M796 700q-2 30 -4 70';
  line(GR.ink, roots, 1, .5);
  var pipe = E(620, 792, 14);
  poche(root, pipe); line(GR.ink, pipe + E(620, 792, 8), 1, .8);
  /* the light well for Steward's window */
  pc(GR, R(846, GL, 34, 66), P.skyL, 1, .3);
  line(GR.ink, R(846, GL, 34, 66) + 'M846 ' + GL + 'v-26M856 ' + GL + 'v-26M866 ' + GL + 'v-26M876 ' + GL + 'v-26M842 ' + (GL - 22) + 'h40', 1, .8);
}
function heroBackDraw(svg){
  var defs = el('defs', {}, svg), root = grp(svg), r = rng(11);
  street(root, defs, r);
  houseSection(root, rng(23), false);
  return root;
}
function heroFrontDraw(svg){
  var defs = el('defs', {}, svg);
  var cp = el('clipPath', {id:'cutClip', clipPathUnits:'userSpaceOnUse'}, defs), cpath = el('path', {d:'M0 0Z'}, cp);
  var op = el('clipPath', {id:'facClip', clipPathUnits:'userSpaceOnUse'}, defs);
  el('path', {d:FACADE}, op);
  var g = grp(svg, {'clip-path':'url(#cutClip)'}), fac = grp(g), live = grp(fac);
  facade(live, rng(31), false);
  var eg = grp(svg, {'clip-path':'url(#facClip)'});
  var band = el('path', {d:'M0 0', fill:'none', stroke:'url(#secHatch)', 'stroke-width':14, 'stroke-linejoin':'miter'}, eg);
  var edgeInk = el('path', {d:'M0 0', fill:'none', stroke:P.ink, 'stroke-width':2.4, filter:'url(#nib)'}, eg);
  return {
    fac:fac, live:live, edgeG:eg,
    set:function(t){
      var c = cutGeometry(t);
      cpath.setAttribute('d', c.clip || 'M0 0Z');
      band.setAttribute('d', c.edge); edgeInk.setAttribute('d', c.edge);
      eg.setAttribute('opacity', Math.min(1, t * 10).toFixed(2));
      return c;
    }
  };
}
function heroSmokeDraw(svg){
  var ink = inkGroup(svg);
  line(ink, 'M1378 80c-12 -16 10 -26 0 -42c-8 -14 14 -26 8 -42c-4 -12 10 -20 16 -30', 1.3, .55);
  line(ink, 'M1396 84c8 -16 -6 -28 6 -44c10 -12 -2 -24 10 -36', 1.1, .45);
}

/* the same section for the closing band, kept as round 2 drew it: fewer objects, firmer colour. The hero uses houseSection. */
function houseSectionCalm(root, r, night){
  var W = level(root, -28, 'pencil'), F = level(root, -30, 'pencil'), O = level(root, -26, 'pencilH'), ST = level(root, -30, 'pencil');
  var S = grp(root), T = level(root, -28, 'pencil'), ink = inkGroup(root);
  /* back walls, one colour per room */
  pc(W, poly([[896, 300], [1200, 108], [1504, 300]]), P.sun, 1, .54);
  pc(W, R(896, 314, 496, 172), P.teal, 1, .52);
  pc(W, R(896, 500, 496, 186), P.coral, 1, .54);
  pc(W, R(896, 700, 496, 140), P.violet, 1, .62);
  pc(W, R(896, 854, 608, 116), P.brick, 1, .62);
  pc(W, R(1400, 314, 104, 526), P.stone, 1, .3);
  var st = '';
  for (var x = 906; x < 1390; x += 22) st += R(x, 314, 8, 172);
  pen(W, st, P.viridian, .32);
  st = '';
  for (x = 906; x < 1390; x += 22) st += R(x, 500, 8, 186);
  pen(W, st, P.brick, .26);
  /* cellar: brick arches on the back wall, lime-washed inside */
  var arch = '';
  for (x = 904; x < 1390; x += 162) arch += 'M' + (x + 8) + ' 970V912Q' + (x + 81) + ' 862 ' + (x + 154) + ' 912V970Z';
  pc(W, arch, P.ochre, 1, .55);
  line(W.ink, arch, .9, .6);
  /* skirtings */
  [[314, 486], [500, 686], [700, 840], [854, 970]].forEach(function(f){ pc(W, R(896, f[1] - 7, 496, 7), P.woodL, 1, .4); line(W.ink, 'M896 ' + (f[1] - 7) + 'H1392', .7, .55); });
  line(W.ink, 'M896 300H1504', .8, .5);

  /* attic: the main room under the roof, the House Project desk */
  pc(F, E(1200, 198, 26), P.cream, 1, .2); pc(F, E(1200, 198, 20), P.sky, 1, .4);
  line(F.ink, E(1200, 198, 26) + E(1200, 198, 20) + 'M1200 178V218M1180 198H1220', 1, .8);
  table(F, 1112, 300, 176, 40, .6, P.woodL);
  pc(F, R(1252, 266, 30, 34), P.wood, 1, .35); line(F.ink, R(1252, 266, 30, 34) + 'M1252 283h30', .8, .8);
  books(F, 992, 1062, 300, 30, r);
  plant(F, 1332, 300, .45, P.violet, r);
  pc(F, R(1060, 296, 262, 4), P.magenta, 1, .2);
  /* the chair at the desk */
  var ch = R(1082, 274, 24, 5) + R(1082, 246, 5, 54) + R(1101, 279, 4, 21);
  pc(F, ch, P.teal, 1, .3); line(F.ink, ch, .9, .85);
  pc(O, R(1146, 222, 84, 36), P.cream, 1, .04);
  line(O.ink, R(1146, 222, 84, 36) + 'M1154 232h30M1154 240h52M1154 248h40', .8, .8);
  deskLamp(O, 1268, 260, .42, P.coral, -1);
  bulb(O, 1200, 112, 36, .5);

  /* first floor: the Projects room */
  shelf(F, 910, 372, 224, .6); shelf(F, 910, 430, 224, .6);
  boxFiles(O, 914, 1128, 372, 46, r);
  books(O, 914, 1128, 430, 40, r);
  pc(F, R(1160, 334, 150, 80), P.ochre, 1, .35);
  var pins = R(1160, 334, 150, 80);
  [[1170, 344, 30, 22, P.cream], [1208, 340, 34, 26, P.sunL], [1250, 346, 46, 20, P.cream], [1174, 374, 40, 28, P.rose], [1222, 376, 30, 24, P.cream], [1260, 372, 38, 30, P.mint]].forEach(function(c){
    pc(O, R(c[0], c[1], c[2], c[3]), c[4], 1, .05); pins += R(c[0], c[1], c[2], c[3]);
  });
  line(F.ink, pins, .8, .8);
  table(F, 1150, 486, 174, 36, .6, P.woodL);
  pc(O, R(1166, 440, 42, 10), P.sun, 1, .25); pc(O, R(1214, 436, 48, 14), P.violet, 1, .3); pc(O, R(1268, 442, 40, 8), P.coral, 1, .25);
  line(O.ink, R(1166, 440, 42, 10) + R(1214, 436, 48, 14) + R(1268, 442, 40, 8) + 'M1214 443h48', .8, .8);
  pendant(O, 1238, 314, 12, P.magenta, .55);
  var fl = 'M1360 486V392M1350 486h20';
  line(F.ink, fl, 1, .85);
  pc(F, 'M1346 392l14 -24l14 24Z', P.violet, 1, .3); line(F.ink, 'M1346 392l14 -24l14 24Z', 1, .85);

  /* ground floor: the hall, a note pinned on the inner door */
  door(F, 1188, 560, 66, 126, P.violet);
  pc(O, R(1204, 582, 34, 24), P.cream, 1, .04);
  line(O.ink, R(1204, 582, 34, 24) + 'M1209 590h22M1209 596h16', .8, .85);
  pc(O, E(1221, 582, 2.6), P.coral, 1, .1);
  pc(F, R(924, 532, 124, 6), P.wood, 1, .3); line(F.ink, R(924, 532, 124, 6), .8, .85);
  coat(O, 948, 538, .56, P.magenta); coat(O, 990, 538, .5, P.teal); coat(O, 1030, 538, .52, P.sun);
  pc(F, E(1334, 594, 23), P.brass, 1, .3); pc(F, E(1334, 594, 18), P.skyL, 1, .2);
  line(F.ink, E(1334, 594, 23) + E(1334, 594, 18), .9, .85);
  pendant(O, 1128, 500, 20, P.brass, .5);
  var tiles = '';
  for (x = 896; x < 1392; x += 12) if (((x - 896) / 12) % 2 === 0) tiles += R(x, 680, 12, 6);
  flat(W.ink, tiles, P.ink, .5);

  /* lower ground: Steward's room, its trays and pigeonholes */
  pigeonholes(F, 1170, 714, 156, 66, 6, 3, r);
  table(F, 1160, 840, 182, 32, .5, P.woodL);
  trays(O, 1178, 808, 46, .5, [P.sun, P.coral, P.teal]);
  bell(O, 1300, 808, .55);
  winView(F, 914, 716, 52, 40, r);
  pc(F, R(962, 800, 124, 40), P.wood, 1, .35); line(F.ink, R(962, 800, 124, 40) + 'M1024 800V840', .9, .85);
  deskLamp(O, 990, 800, .4, P.viridian, 1);

  /* cellar: drawers of plain files */
  drawerBank(F, 912, 902, 100, 68, 2, 3, P.viridian, r);
  drawerBank(F, 1018, 902, 100, 68, 2, 3, P.ochre, r);
  drawerBank(F, 1124, 902, 100, 68, 2, 3, P.viridian, r);
  drawerBank(F, 1230, 902, 100, 68, 2, 3, P.ochre, r);
  pc(O, R(1060, 936, 48, 20), P.ochre, 1, .2); pc(O, R(1066, 928, 36, 10), P.cream, 1, .04);
  line(O.ink, R(1060, 936, 48, 20) + R(1066, 928, 36, 10), .8, .85);
  bulb(O, 1124, 854, 18, .5); bulb(O, 1290, 854, 18, .5);

  /* the stair, floor to floor, in its own bay */
  flight(ST, 1404, 970, 1496, 854, 7, .5, null);
  flight(ST, 1496, 840, 1404, 700, 8, .5, P.magenta);
  flight(ST, 1404, 686, 1496, 500, 10, .5, P.magenta);
  flight(ST, 1496, 486, 1408, 300, 10, .5, P.magenta);

  /* the cut: walls, floors, roof, footings */
  var cut = R(880, 300, 16, 696) + R(1504, 300, 16, 696) + R(880, 300, 640, 14) + R(880, 486, 640, 14) + R(880, 686, 640, 14) + R(880, 840, 640, 14) +
    R(1392, 314, 8, 52) + R(1392, 500, 8, 56) + R(1392, 700, 8, 40) + R(1392, 854, 8, 30) + R(866, 970, 668, 26);
  poche(S, cut);
  var roofD = 'M846 ' + fx(roofIn(896) + 50 * .632 - ROOF_T) + 'L1200 ' + (108 - ROOF_T) + 'L1554 ' + fx(roofIn(1504) + 50 * .632 - ROOF_T) + 'V' + fx(roofIn(1504) + 50 * .632) + 'L1200 108L846 ' + fx(roofIn(896) + 50 * .632) + 'Z';
  el('path', {d:roofD, fill:'url(#roofHatch)'}, S);
  line(ink, cut + roofD, 1.5, .92);
  /* the chimney through the roof, the ridge beam and purlins cut through */
  var chim = R(1366, 104, 40, 116);
  pc(T, chim, P.brick, 1, .4);
  pc(T, R(1360, 98, 52, 10), P.stone, 1, .3);
  pc(T, R(1372, 82, 12, 16) + R(1390, 86, 11, 12), P.coral, 1, .3);
  var cc = '';
  for (var cy = 116; cy < 220; cy += 9) cc += 'M1366 ' + cy + 'h40';
  line(T.ink, chim + R(1360, 98, 52, 10) + R(1372, 82, 12, 16) + R(1390, 86, 11, 12), 1.1, .9);
  line(T.ink, cc, .5, .3);
  [990, 1092, 1308, 1410].forEach(function(px){ var y = roofIn(px); pc(T, R(px - 7, y, 14, 14), P.woodL, 1, .3); cutTimber(T.ink, px - 7, y, 14, 14); });
  pc(T, R(1193, 108, 14, 16), P.woodL, 1, .3); cutTimber(T.ink, 1193, 108, 14, 16);
  return {walls:W, objects:O};
}

/* the cloud that drifts: it is its own layer, so the baked street and house stay still. It sits right of the chimney, clear of the roof and under no control. */
function heroSkyDraw(svg){
  var L = level(grp(svg), -18, 'pencilL');
  cloud(L, 1520, 150, 130);
}
/* the street lamp's glow, one soft halo that breathes. Drawn on top of the street, away from the house. */
function heroGlowDraw(svg){
  var defs = el('defs', {}, svg);
  var g = el('radialGradient', {id:'lampGlow', gradientUnits:'userSpaceOnUse', cx:689, cy:501, r:84}, defs);
  el('stop', {offset:0, 'stop-color':P.lamp, 'stop-opacity':.95}, g);
  el('stop', {offset:.35, 'stop-color':P.lamp, 'stop-opacity':.55}, g);
  el('stop', {offset:1, 'stop-color':P.lamp, 'stop-opacity':0}, g);
  el('circle', {cx:689, cy:501, r:84, fill:'url(#lampGlow)'}, svg);
}
