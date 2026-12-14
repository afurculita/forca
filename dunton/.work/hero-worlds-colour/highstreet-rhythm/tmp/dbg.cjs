const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(process.argv[2], { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  await p.evaluate(() => { window.__hero.settle(); window.__hero.set(12); }); await p.waitForTimeout(1200);
  console.log(await p.evaluate(() => [getComputedStyle(document.getElementById('hero')).getPropertyValue('--hero-ink'), getComputedStyle(document.getElementById('hero-title')).color, document.getElementById('dialOut').textContent, document.documentElement.className]));
  await p.screenshot({ path: 'tmp/night-d.png' }); await b.close();
})();
