const { chromium } = require('@playwright/test');
const D = '/Users/afurculita/Developer/dunton/.work/hero-worlds-colour/harbour-fullhero/tmp/';
(async () => {
  const b = await chromium.launch();
  for (const [w,h,tag] of [[1440,900,'d'],[390,844,'m']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file:///Users/afurculita/Developer/dunton/.work/hero-worlds-colour/harbour-fullhero.html', { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    await p.screenshot({ path: D + `load-${tag}.png` });         // during arrival
    await p.waitForTimeout(25000);
    await p.screenshot({ path: D + `after-${tag}.png` });        // after loops ran 25 s
    const anim = await p.evaluate(() => ({ drift: getComputedStyle(document.getElementById('drift')).transform, paused: document.getElementById('hero').classList.contains('paused'), settled: document.documentElement.classList.contains('settled') }));
    await p.evaluate(() => { document.getElementById('dial').value = 1; document.getElementById('dial').dispatchEvent(new Event('input')); });
    await p.waitForTimeout(3500);
    await p.screenshot({ path: D + `wind1-${tag}.png` });
    await p.evaluate(() => scrollTo(0, 1800)); await p.waitForTimeout(500);
    const off = await p.evaluate(() => ({ paused: document.getElementById('hero').classList.contains('paused'), state: getComputedStyle(document.getElementById('drift')).animationPlayState }));
    console.log(tag, JSON.stringify({ anim, off, errs }));
    await p.close();
  }
  // reduced motion
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage(); await p.goto('file:///Users/afurculita/Developer/dunton/.work/hero-worlds-colour/harbour-fullhero.html', { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  const rm = await p.evaluate(() => ['drift','shine','caps'].map(id => getComputedStyle(document.getElementById(id)).animationName).concat(getComputedStyle(document.querySelector('.sea')).animationName));
  console.log('reduced-motion animation names', JSON.stringify(rm));
  await b.close();
})();
