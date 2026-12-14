/* Title contrast: hide the text, shoot the title box, compare the text colour with the worst 2% of the ground behind it. */
const { chromium } = require('@playwright/test');
const { execFileSync } = require('child_process');
const [url, w, h, out, set] = process.argv.slice(2);
const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(1500);
  await p.evaluate(s => { window.__hero.settle(); if (s) window.__hero.set(+s); }, set || ''); await p.waitForTimeout(1200);
  const res = [];
  for (const sel of ['#hero-title', '#chalk-title', '#close-title']) {
    await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(500);
    const info = await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), c = getComputedStyle(e).color; e.style.visibility = 'hidden'; return { r: [r.left, r.top, r.width, r.height], c }; }, sel);
    const file = `${out}-${sel.slice(1)}.png`;
    await p.screenshot({ path: file, clip: { x: Math.max(0, info.r[0]), y: Math.max(0, info.r[1]), width: Math.min(info.r[2], +w - info.r[0]), height: info.r[3] } });
    await p.evaluate(s => { document.querySelector(s).style.visibility = ''; }, sel);
    const raw = execFileSync('magick', [file, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 });
    const ls = []; for (let i = 0; i < raw.length; i += 3) ls.push(L([raw[i], raw[i + 1], raw[i + 2]]));
    ls.sort((a, b) => a - b);
    const tc = info.c.match(/\d+/g).slice(0, 3).map(Number), tl = L(tc), dark = tl < .2;
    const worst = dark ? ls[Math.floor(ls.length * .02)] : ls[Math.floor(ls.length * .98)];
    const cr = (Math.max(tl, worst) + .05) / (Math.min(tl, worst) + .05), med = ls[ls.length >> 1];
    res.push({ sel, text: info.c, worst2pct: +cr.toFixed(2), median: +((Math.max(tl, med) + .05) / (Math.min(tl, med) + .05)).toFixed(2) });
  }
  console.log(JSON.stringify(res)); await b.close();
})();
