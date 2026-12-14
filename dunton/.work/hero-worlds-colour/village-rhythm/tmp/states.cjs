const { chromium } = require('@playwright/test');
(async () => {
  const [url, out] = process.argv.slice(2), b = await chromium.launch();
  for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'p']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    await p.evaluate(() => __hero.settle());
    for (const m of (tag === 'd' ? [420, 1140, 1200, 1260] : [1260])) {
      await p.evaluate(m => __hero.set(m), m); await p.waitForTimeout(250);
      await p.screenshot({ path: `${out}/${tag}-t${m}.png` });
    }
    await p.evaluate(() => { document.getElementById('cove').scrollIntoView(); __hero.sign(true); }); await p.waitForTimeout(1900);
    await p.screenshot({ path: `${out}/${tag}-sign.png` });
    await p.close();
  }
  await b.close();
})();
