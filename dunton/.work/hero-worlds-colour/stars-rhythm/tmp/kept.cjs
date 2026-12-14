const { chromium } = require('@playwright/test');
(async () => {
  const [url, out] = process.argv.slice(2);
  const b = await chromium.launch();
  for (const [w, h, s] of [[1440, 900, 'd'], [390, 844, 'p']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(800);
    await p.evaluate(() => { window.__hero.settle(); document.getElementById('keep').scrollIntoView(); });
    await p.click('#delight'); await p.waitForTimeout(2800);
    await p.locator('#keep').screenshot({ path: `${out}-${s}-kept.png` });
    console.log(s, await p.evaluate(() => [document.getElementById('delight').getAttribute('aria-pressed'), document.getElementById('keep-cap').textContent]));
    await p.close();
  }
  await b.close();
})();
