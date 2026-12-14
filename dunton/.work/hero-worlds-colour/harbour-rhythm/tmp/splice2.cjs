const fs = require('fs');
// body.html: hero section from round 1, plus the drift and shine layers
const r1 = fs.readFileSync('../harbour/src/body.html', 'utf8');
const h1s = r1.indexOf('<section class="hero band arrive"'), h1e = r1.indexOf('</section>', h1s) + '</section>'.length;
let hero = r1.slice(h1s, h1e);
hero = hero.replace('class="hero band arrive" id="hero" aria-labelledby="hero-title" style="z-index:20"', 'class="hero arrive" id="hero" aria-labelledby="hero-title"');
hero = hero.replace(' data-rim="#2F4FA8"', '');
const L = (id, extra) => `<svg id="${id}" class="layer" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"${extra || ''}></svg>`;
hero = hero.replace(/(\s*)<svg id="paint"[^\n]*\n/, m => m + `      ${L('drift')}\n`);
hero = hero.replace(/(<div class="sea">\n)/, `$1        ${L('shine')}\n`);
const p = 'src/body.html';
let b = fs.readFileSync(p, 'utf8');
const s = b.indexOf('<section class="hero arrive"'), e = b.indexOf('</section>', s) + '</section>'.length;
b = b.slice(0, s) + hero + b.slice(e);
b = b.replace('<!-- 1. Hero: 07:30, morning. The headline on plain cream; the town is one bounded picture beside it. -->', '<!-- 1. Hero: 07:30, morning. Full screen: the headline on the quiet sky, the harbour below, ending in a wet edge into the cream page. -->');
fs.writeFileSync(p, b);
// page.js probe prefix, head comment
let j = fs.readFileSync('src/page.js', 'utf8').replace(/harbour-balance/g, 'harbour-fullhero');
fs.writeFileSync('src/page.js', j);
