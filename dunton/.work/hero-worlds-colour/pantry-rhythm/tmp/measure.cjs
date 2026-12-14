/* winter + sealed shots, and title contrast: hide each title, sample the art behind it, compare with the text colour */
const { chromium } = require('@playwright/test');
const { execSync } = require('child_process');
(async () => {
  const [url, pre, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__hero.settle());
  const out = {};
  for (const [name, sel, extra] of [['hero', '#hero-title', 0], ['hero-winter', '#hero-title', 1], ['delight', '#stove-title', 0], ['close', '#close-title', 0]]) {
    if (extra) await p.evaluate(() => window.__hero.set(1)); else await p.evaluate(() => window.__hero.set(0));
    await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); await p.waitForTimeout(500);
    const r = await p.evaluate(s => { const e = document.querySelector(s), q = e.getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height, c: getComputedStyle(e).color }; }, sel);
    await p.evaluate(s => document.querySelector(s).style.visibility = 'hidden', sel);
    const f = `${pre}-${name}-bg.png`;
    await p.screenshot({ path: f, clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: Math.min(r.w, +w - r.x), height: r.h } });
    await p.evaluate(s => document.querySelector(s).style.visibility = '', sel);
    const s = execSync(`magick ${f} -blur 0x2 -colorspace RGB -grayscale Rec709Luminance -format "%[fx:minima] %[fx:maxima]" info:`).toString().split(' ').map(Number);
    const m = r.c.match(/\d+/g).map(Number).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    const L = .2126 * m[0] + .7152 * m[1] + .0722 * m[2];
    const worst = L < s[0] ? (s[0] + .05) / (L + .05) : Math.min((L + .05) / (s[1] + .05), (s[0] + .05) / (L + .05));
    out[name] = +worst.toFixed(2);
  }
  await p.evaluate(() => window.__hero.set(1)); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.screenshot({ path: `${pre}-winter.png` });
  await p.evaluate(() => { window.__hero.seal(true); document.querySelector('#stove').scrollIntoView(); }); await p.waitForTimeout(400);
  await p.screenshot({ path: `${pre}-sealed.png` });
  console.log(JSON.stringify(out)); await b.close();
})();
