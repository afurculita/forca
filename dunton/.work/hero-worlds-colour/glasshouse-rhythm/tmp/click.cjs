const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.argv[2], { waitUntil: 'networkidle' });
  await p.click('#delight'); await p.waitForTimeout(1800);
  const r = await p.evaluate(() => ({ pressed: document.getElementById('delight').getAttribute('aria-pressed'), off: getComputedStyle(document.getElementById('wipe')).strokeDashoffset, h: document.getElementById('door').getBoundingClientRect().height, c: document.getElementById('add').getBoundingClientRect().height }));
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600);
  r.afterResizePressed = await p.evaluate(() => [document.getElementById('delight').getAttribute('aria-pressed'), getComputedStyle(document.getElementById('wipe')).strokeDashoffset, document.documentElement.scrollWidth - innerWidth]);
  console.log(JSON.stringify({ r, errs })); await b.close();
})();
