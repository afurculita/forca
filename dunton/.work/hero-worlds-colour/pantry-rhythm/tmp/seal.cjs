const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(process.argv[2], { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__hero.settle(); document.querySelector('#stove').scrollIntoView(); });
  await p.click('#delight'); await p.waitForTimeout(1800);
  console.log(await p.evaluate(() => { const j = document.getElementById('openJar'), l = j && j.querySelector('.lid'); return [!!j, document.getElementById('stove').className, l && getComputedStyle(l).opacity, l && getComputedStyle(l).transform, l && l.childNodes.length]; }));
  await p.screenshot({ path: 'pantry-rhythm/tmp/sealed.png', clip: { x: 700, y: 150, width: 740, height: 560 } });
  await b.close();
})();
