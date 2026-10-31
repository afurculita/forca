const fs = require('fs'), path = require('path');
const S = p => path.join(__dirname, '..', 'src', p);
function sub(txt, from, to){ if (txt.indexOf(from) < 0) throw new Error('missing: ' + from); return txt.replace(from, () => to); }
let js = fs.readFileSync(S('page.js'), 'utf8');
js = sub(js, "[-80, 150, 976, 640]", "[-80, 205, 976, 640]");
js = sub(js, "bandEdge(coveBox, 202, C.ultra, C.ultra);", "bandEdge(coveBox, 202, C.ultra, C.ultra, 28, 44);");
js = sub(js, "[-118, 110, 1360, 740]", "[-150, 130, 1470, 800]");
js = sub(js, "bandEdge(duskBox, 203, C.ultra, C.violet);", "bandEdge(duskBox, 203, C.ultra, C.violet, 14, 28);");
js = sub(js, "function bandEdge(a, seed, topCol, botCol){", "function bandEdge(a, seed, topCol, botCol, topY, botY){ /* topY, botY: where each wash line runs inside its EDGE zone; a lower topY and a higher botY lap further over the neighbour */");
js = sub(js, "wobble(r, -20, W + 20, 28, 7, 46)), botD = curve(wobble(r, -20, W + 20, 28, 7, 46))", "wobble(r, -20, W + 20, topY, 7, 46)), botD = curve(wobble(r, -20, W + 20, botY, 7, 46))");
fs.writeFileSync(S('page.js'), js);
let css = fs.readFileSync(S('style.css'), 'utf8');
css = sub(css, "font:700 clamp(40px,5.4vw,84px)/1 var(--head);letter-spacing:-.035em;max-width:12.5ch", "font:700 clamp(40px,5.2vw,80px)/1 var(--head);letter-spacing:-.035em;max-width:15ch");
fs.writeFileSync(S('style.css'), css);
