const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.cwd() + '/harbour-rhythm.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.querySelector('#cove').scrollIntoView()); await p.waitForTimeout(500);
  const anim = await p.evaluate(() => getComputedStyle(document.getElementById('coveShine')).animationPlayState);
  await p.click('#delight'); await p.waitForTimeout(3200);
  await p.screenshot({ path: 'harbour-rhythm/tmp/lamp.png' });
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  console.log(anim, await p.evaluate(() => [document.getElementById('cove').className, getComputedStyle(document.getElementById('coveShine')).animationPlayState]), errs);
  await b.close();
})();
