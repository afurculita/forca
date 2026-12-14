const { chromium } = require('@playwright/test');
(async () => {
  const [url, out] = process.argv.slice(2), b = await chromium.launch();
  for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'p']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { __hero.settle(); __hero.set(1); }); await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/${tag}-wind1.png` });
    await p.evaluate(() => { document.getElementById('cove').scrollIntoView(); __hero.lamp(true); }); await p.waitForTimeout(600);
    await p.screenshot({ path: `${out}/${tag}-lamp.png` });
    await p.close();
  }
  await b.close();
})();
