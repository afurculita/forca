const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const rd = f => fs.readFileSync(path.join(dir, f), 'utf8'), wr = (f, s) => fs.writeFileSync(path.join(dir, f), s);
function cut(s, a, b, rep) { const i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < 0 || j < i) throw new Error('marker ' + a + ' / ' + b); return s.slice(0, i) + rep + s.slice(j); }
// scenes.js: drop old delight + close scenes and the old DUSK palette
let sc = rd('scenes.js');
sc = cut(sc, '/* ---------- 4. the delight', '/* ---------- the road that links', '');
sc = sc.slice(0, sc.indexOf('/* ---------- 6. home on the map at dusk'));
sc = sc.replace(/\/\* dusk: mid values[^\n]*\n[^\n]*var DUSK[^\n]*\n/, '');
wr('scenes.js', sc);
// page.js road end: the road now ends at the delight band's top neatline
let pg = rd('page.js');
pg = pg.replace("pa = document.querySelector('.pen-art').getBoundingClientRect();", "pa = document.getElementById('pencil').getBoundingClientRect();");
pg = pg.replace("bot = pa.top - mr.top + pa.height, W = Wp;", "bot = pa.top - mr.top, W = Wp;");
pg = pg.replace(/  var ey = pa\.top[^\n]*\n  pts\.push\([^\n]*\n/, "  var ey = pa.top - mr.top - top;\n  pts.push([mx, ey - 70], [mx + 4, ey]);\n");
wr('page.js', pg);
// art.js waves: optional skip zone and colour
let art = rd('art.js');
art = art.replace("var r = rng(seed), k = inkGroup(g, {opacity:.4}), d = '', c = 0, tries = 0;", "var r = rng(seed), k = inkGroup(g, {opacity:.4, stroke:L.waveColor || C.ink}), d = '', c = 0, tries = 0;");
art = art.replace("if (inPoly([x + 50 * L.wx, y + 50 * L.wy], L.poly)) continue;", "if (inPoly([x + 50 * L.wx, y + 50 * L.wy], L.poly) || (L.skip && L.skip(x, y))) continue;");
wr('art.js', art);
// hero.js: deeper sea on phones
let h = rd('hero.js');
h = h.replace("var heroEl = document.getElementById('hero');", `/* phones: the sea is 160 units deeper, so the headline, the button and the waitlist link all sit on open sea */
(function(){
  var T = LAY.tall, dy = 160;
  function dn(pts, i){ return pts.map(function(p){ var q = p.slice(); q[i] += dy; return q; }); }
  T.H += dy;
  T.coast = dn(T.coast, 1); T.close = dn(T.close, 1); T.river = dn(T.river, 1);
  T.roads = T.roads.map(function(r){ return dn(r, 1); });
  T.towns = dn(T.towns, 2); T.bridges = dn(T.bridges, 1); T.hills = dn(T.hills, 1); T.forests = dn(T.forests, 1); T.fields = dn(T.fields, 1);
  T.compass = [T.compass[0], T.compass[1] + dy, T.compass[2]];
  T.deep = 'M -60 -60 L 760 -60 L 760 ' + (240 + dy) + ' C 500 ' + (290 + dy) + ' 200 ' + (330 + dy) + ' -60 ' + (400 + dy) + ' Z';
})();
var heroEl = document.getElementById('hero');`);
wr('hero.js', h);
