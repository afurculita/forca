const fs = require('fs');
let h = fs.readFileSync('src/head.html', 'utf8');
h = h.replace('Harbour, balanced', 'Harbour, full hero');
h = h.replace(/  Dunton homepage, colour round 2 \(balance\): HARBOUR\.[\s\S]*?Questions on one deep navy plane; the dusk town as one band under the closing line\.\n/,
`  Dunton homepage, colour round 3 (full hero, balanced page): HARBOUR.
  An island harbour town in saturated watercolour and ink nib on cold-press paper, drawn in code (SVG) and seeded, so it
  is the same on every load. The scroll moves through one day: 07:30 morning to 20:40 dusk.
  Round 3: the hero is round 1's full-screen harbour, gently alive (arrival, then water shimmer, drifting clouds and
  stirring bunting; still under reduced motion), ending in a wet watercolour edge into the cream page. Everything below
  it is round 2, unchanged: plain cream ground, the product on paper, three small spot drawings, Questions on one deep
  navy plane, the dusk town as one band under the closing line.
`);
h = h.replace('art/harbour-balance-<slot>.jpg and shows it instead of the code art.', 'art/harbour-fullhero-<slot>.jpg and shows it instead of the code art.');
h = h.replace('a           hero picture, 07:30, calm water ................... 1520 x 1280', 'a           hero, 07:30, calm water (full screen) ............. 2400 x 1500');
h = h.replace('b           hero picture, 07:30, full wind (cross-fades) ...... 1520 x 1280', 'b           hero, 07:30, full wind (cross-fades) .............. 2400 x 1500');
h = h.replace('a-portrait  hero calm, phone framing .......................... 740 x 540', 'a-portrait  hero calm, phone framing .......................... 1200 x 2600');
h = h.replace('b-portrait  hero wind, phone framing .......................... 740 x 540', 'b-portrait  hero wind, phone framing .......................... 1200 x 2600');
fs.writeFileSync('src/head.html', h);

const r1 = fs.readFileSync('../harbour/src/style.css', 'utf8').split('\n');
let c = fs.readFileSync('src/style.css', 'utf8');
// 1) hero rules: replace from the round-2 hero heading to the end of the .control rule line
const a = c.indexOf('/* ---------- 1. hero: the headline on plain cream');
const bEnd = c.indexOf('\n', c.indexOf('.control{display:flex;align-items:center;gap:12px 18px')) + 1;
const heroCss = `/* ---------- 1. hero: round 1's full-screen picture, edge to edge; the headline on the quiet morning sky ---------- */
.hero{position:relative;z-index:20;height:100svh;min-height:640px;max-height:1100px;--edge:56px}
.hero > .art{position:absolute;left:0;right:0;top:0;bottom:calc(-1 * var(--edge));overflow:hidden;isolation:isolate;z-index:0;pointer-events:none}
.hero > .art.masked{
  -webkit-mask:linear-gradient(#000 0 0) 0 0/100% calc(100% - var(--edge) + 1px) no-repeat, var(--em) 0 100%/100% var(--edge) no-repeat;
  mask:linear-gradient(#000 0 0) 0 0/100% calc(100% - var(--edge) + 1px) no-repeat, var(--em) 0 100%/100% var(--edge) no-repeat}
.hero > .art svg.layer{overflow:visible}
.hero > .art svg.rim{inset:auto;left:0;bottom:0;width:100%;height:var(--edge)}
.hero > .art .paper{opacity:.72}
.base{position:absolute;inset:0}
.sea{position:absolute;inset:0;will-change:transform}
#boats,#drift{will-change:transform}
.copy{position:relative;z-index:4;padding:clamp(108px,17vh,176px) var(--gutter) 0 clamp(20px,6.4vw,108px);max-width:860px}
h1{margin:0;font:700 clamp(48px,6.6vw,112px)/.95 var(--head);letter-spacing:-.035em;font-variation-settings:'opsz' 96}
h1 span{display:block;white-space:nowrap}
.lede{margin:clamp(16px,2.6vh,26px) 0 0;max-width:29ch;font:400 clamp(17px,1.4vw,21px)/1.45 var(--body);color:var(--ink)}
.copy .cta{margin-top:clamp(20px,3.2vh,32px)}
.copy .wait{display:table;margin:14px 0 0}

.hero .control{position:absolute;z-index:5;left:var(--gutter);bottom:clamp(64px,9vh,96px);display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0;padding:0;max-width:calc(100% - 32px)}
`;
c = c.slice(0, a) + heroCss + c.slice(bEnd);
// caption on the art needs its paper chip (round 1)
c = c.replace(/\.caption\{margin:0;max-width:46ch;color:var\(--ink-2\)\}/, '.caption{margin:0;max-width:46ch;color:var(--ink-2)}\n.hero .caption{max-width:48ch;color:var(--ink);background:rgba(255,247,236,.94);padding:6px 10px;border-radius:3px}');
// loops
c = c.replace(/\/\* the one ambient loop: the water laps[^\n]*\n\.sea,#caps\{[^\n]*\n\.paused \.sea,#?[^\n]*\n/,
`/* ambient loops (at most three; each pauses off screen via .paused, none run under reduced motion):
   1. the water laps and its sun-glints breathe, 2. the clouds drift, 3. the bunting stirs (in page.js) */
.sea,#caps{animation:lap 9s ease-in-out infinite alternate}
#shine{animation:glint 6s ease-in-out infinite alternate}
#drift{animation:drift 90s ease-in-out infinite alternate}
.paused .sea,.paused #caps,.paused #shine,.paused #drift{animation-play-state:paused}
`);
c = c.replace(/(@keyframes lap\{[^\n]*\n)/, '$1@keyframes glint{from{opacity:.5}to{opacity:1}}\n@keyframes drift{from{transform:translateX(-2.5%)}to{transform:translateX(2.5%)}}\n');
fs.writeFileSync('src/style.css', c);
