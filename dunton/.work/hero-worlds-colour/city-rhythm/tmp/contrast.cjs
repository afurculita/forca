const { chromium } = require('@playwright/test'); const { PNG } = require('pngjs');
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
(async () => {
  const [w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto('file://' + process.cwd() + '/city-rhythm.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  const out = {};
  for (const hr of [6, 8, 23]) for (const sel of ['#hero-title', '#print-title', '#close-title']) {
    if (sel !== '#hero-title' && hr !== 8) continue;
    await p.evaluate(([s, hr]) => { window.__hero.set(hr); window.__hero.settle(); const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); }, [sel, hr]);
    await p.waitForTimeout(400);
    const info = await p.evaluate(s => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); const c = getComputedStyle(e).color.match(/\d+/g).map(Number); e.style.color = 'transparent'; return { r: [r.left, r.top, r.width, r.height], c }; }, sel);
    await p.waitForTimeout(150);
    const buf = await p.screenshot({ clip: { x: Math.max(0, info.r[0]), y: Math.max(0, info.r[1]), width: Math.min(info.r[2], +w - info.r[0]), height: info.r[3] } });
    await p.evaluate(s => { document.querySelector(s).style.color = ''; }, sel);
    const png = PNG.sync.read(buf), Lt = lum(info.c), cs = [];
    for (let i = 0; i < png.data.length; i += 16) { const L = lum([png.data[i], png.data[i + 1], png.data[i + 2]]); cs.push((Math.max(L, Lt) + .05) / (Math.min(L, Lt) + .05)); }
    cs.sort((a, b) => a - b);
    out[sel + (sel === '#hero-title' ? '@' + hr : '')] = { min: +cs[0].toFixed(2), p1: +cs[Math.floor(cs.length * .01)].toFixed(2), med: +cs[cs.length >> 1].toFixed(2) };
  }
  console.log(JSON.stringify(out)); await b.close();
})();
