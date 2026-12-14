const { chromium } = require('@playwright/test');
(async () => {
  const [w, h, prefix] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + process.env.D + '/glasshouse-fullhero.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${prefix}-load.png` });           // mid-arrival
  await p.waitForTimeout(6000);
  await p.screenshot({ path: `${prefix}-after.png` });          // after loops have run
  for (const v of [7, 19]) {
    await p.evaluate(v => { const d = document.getElementById('dial'); d.value = v; d.dispatchEvent(new Event('input')); }, v);
    await p.waitForTimeout(1800);
    await p.screenshot({ path: `${prefix}-dial${v}.png` });
  }
  // loops: sample transforms/opacity twice
  const s = () => p.evaluate(() => ({ basket: getComputedStyle(document.querySelector('.basket')).transform, stir: getComputedStyle(document.querySelector('.stir')).transform, pool: [...document.querySelectorAll('#heroArt g[filter]')].map(g => g.getAttribute('opacity')) }));
  const a = await s(); await p.waitForTimeout(2300); const c = await s();
  console.log(JSON.stringify({ errs, a, c }));
  // reduced motion
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, reducedMotion: 'reduce' });
  const q = await ctx.newPage(); await q.goto('file://' + process.env.D + '/glasshouse-fullhero.html', { waitUntil: 'networkidle' }); await q.waitForTimeout(1500);
  const r1 = await q.evaluate(() => [...document.querySelectorAll('#heroArt g[filter]')].map(g => g.getAttribute('opacity')).join());
  await q.waitForTimeout(2500);
  const r2 = await q.evaluate(() => [...document.querySelectorAll('#heroArt g[filter]')].map(g => g.getAttribute('opacity')).join());
  console.log('reduced still:', r1 === r2, r1, await q.evaluate(() => getComputedStyle(document.querySelector('.basket')).animationName));
  await b.close();
})();
