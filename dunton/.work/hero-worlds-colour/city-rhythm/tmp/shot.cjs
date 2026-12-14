const { chromium } = require('@playwright/test');
(async () => {
  const [w, h, tag, hour, printed] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !m.text().includes('ERR_FILE') && errs.push(m.text()));
  await p.goto('file://' + process.cwd() + '/city-rhythm.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(2200);
  await p.evaluate(([hr, pr]) => { window.__hero.set(+hr); window.__hero.settle(); if (pr === '1') document.getElementById('delight').click(); }, [hour || '8', printed || '0']);
  await p.waitForTimeout(2600);
  await p.screenshot({ path: `city-rhythm/tmp/${tag}-hero.png` });
  for (const id of ['print', 'add']) { await p.locator('#' + id).screenshot({ path: `city-rhythm/tmp/${tag}-${id}.png` }); }
  console.log(JSON.stringify({ errs, n: await p.evaluate(() => document.querySelectorAll('svg *').length) }));
  await b.close();
})();
