const { chromium } = require('@playwright/test');
(async () => {
  const [w, h, tag] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto('file://' + process.cwd() + '/cutaway-rhythm.html', { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(2500);
  const out = {};
  for (const [id, t] of [['porch', '#porch'], ['add', '#add']]) {
    await p.evaluate(s => document.querySelector(s).scrollIntoView({block:'center'}), t);
    await p.waitForTimeout(1500);
    out[id] = await p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); const f = document.querySelector(s + ' h2, ' + s + ' p.close').getBoundingClientRect(); return {h: Math.round(r.height), pct: +(r.height / innerHeight).toFixed(2), title: {x: Math.round(f.left), y: Math.round(f.top), w: Math.round(f.width), h: Math.round(f.height)}}; }, t);
    await p.locator(t).screenshot({ path: `cutaway-rhythm/tmp/band-${tag}-${id}.png` });
    // title-only hidden shot for contrast: hide text, capture art
    await p.addStyleTag({content: `${t} .inner, ${t} .wrap, ${t} .band-cap{visibility:hidden !important}`});
    await p.waitForTimeout(300);
    await p.locator(t).screenshot({ path: `cutaway-rhythm/tmp/art-${tag}-${id}.png` });
  }
  await p.reload({waitUntil:'networkidle'}); await p.waitForTimeout(2500);
  await p.evaluate(() => document.querySelector('#delight').scrollIntoView({block:'center'})); await p.click('#delight'); await p.waitForTimeout(1500);
  await p.locator('#porch').screenshot({ path: `cutaway-rhythm/tmp/band-${tag}-porch-lit.png` });
  console.log(JSON.stringify(out));
  await b.close();
})();
