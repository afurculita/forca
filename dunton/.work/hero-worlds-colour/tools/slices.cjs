const { chromium } = require('@playwright/test');
(async () => {
  const [url, prefix, w = '1440', h = '900', ...ys] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(2000);
  const H = await p.evaluate(() => document.body.scrollHeight);
  const list = ys.length ? ys.map(Number) : Array.from({length: Math.ceil(H / +h)}, (_, i) => i * +h);
  let overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const [i, y] of list.entries()) {
    await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(900);
    overflow = Math.max(overflow, await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    await p.screenshot({ path: `${prefix}-${String(i).padStart(2,'0')}.png` });
  }
  // Missing files are expected (drop-in art probes, real-browser.html font imports): count them, list the rest.
  const missing = errs.filter(e => e.includes('ERR_FILE_NOT_FOUND')).length;
  console.log(JSON.stringify({ errs: errs.filter(e => !e.includes('ERR_FILE_NOT_FOUND')), missing, H, n: list.length, overflow }));
  await b.close();
})();
