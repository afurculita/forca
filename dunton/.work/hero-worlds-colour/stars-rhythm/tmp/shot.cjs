// hero at 21:00 and 05:00, both bands, and the titles' background luminance (text hidden) for contrast
const { chromium } = require('@playwright/test');
const { execSync } = require('child_process');
(async () => {
  const [url, w, h, pre] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h }, reducedMotion: 'reduce' });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => window.__hero.settle());
  const out = {};
  for (const v of [0, 16]) { await p.evaluate(v => { scrollTo(0, 0); window.__hero.set(v); }, v); await p.waitForTimeout(300); await p.screenshot({ path: `${pre}-hero${v}.png` }); }
  for (const id of ['keep', 'add']) { await p.evaluate(id => document.getElementById(id).scrollIntoView(), id); await p.waitForTimeout(400); await p.locator('#' + id).screenshot({ path: `${pre}-${id}.png` }); }
  for (const [sel, v] of [['#hero-title', 0], ['#hero-title', 16], ['#keep-title', 0], ['#close-title', 0]]) {
    await p.evaluate(([sel, v]) => { window.__hero.set(v); document.querySelector(sel).scrollIntoView({ block: 'center' }); document.querySelector(sel).style.color = 'transparent'; }, [sel, v]);
    await p.waitForTimeout(300);
    const f = `${pre}-bg-${sel.slice(1)}-${v}.png`;
    await p.locator(sel).screenshot({ path: f });
    await p.evaluate(sel => document.querySelector(sel).style.color = '', sel);
    // brightest background pixel under the title, as relative luminance (linear RGB), vs cream text #FFF7EC (L = 0.934)
    const L = parseFloat(execSync(`magick ${f} -colorspace RGB -fx "0.2126*r+0.7152*g+0.0722*b" -format "%[fx:maxima]" info:`).toString());
    const L99 = parseFloat(execSync(`magick ${f} -colorspace RGB -fx "0.2126*r+0.7152*g+0.0722*b" -format "%[fx:mean]" info:`).toString());
    out[sel + '@' + v] = { worst: +((0.934 + 0.05) / (L + 0.05)).toFixed(2), mean: +((0.934 + 0.05) / (L99 + 0.05)).toFixed(2) };
  }
  console.log(JSON.stringify(out)); await b.close();
})();
