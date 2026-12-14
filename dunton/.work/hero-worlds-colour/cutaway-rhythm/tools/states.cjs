/* Captures the states the scroll slices miss: the cut closed and open, and the porch light on. */
const { chromium } = require('@playwright/test');
(async () => {
  const [url, out] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({viewport:{width:1440, height:900}});
  await p.goto(url, {waitUntil:'networkidle'}); await p.waitForTimeout(1500);
  await p.evaluate(() => window.__hero.settle());
  for (const v of [0, 1]) { await p.evaluate(v => window.__hero.set(v), v); await p.waitForTimeout(400); await p.screenshot({path:`${out}-cut${v}.png`}); }
  const box = await p.evaluate(() => { const r = document.getElementById('porch').getBoundingClientRect(); return {y:r.top + scrollY, h:r.height}; });
  await p.evaluate(y => scrollTo(0, y - 60), box.y); await p.waitForTimeout(600);
  await p.click('#delight'); await p.waitForTimeout(1200);
  await p.screenshot({path:`${out}-porch.png`});
  console.log(await p.evaluate(() => [document.getElementById('delight').getAttribute('aria-pressed'), document.getElementById('porch-cap').textContent]));
  await b.close();
})();
