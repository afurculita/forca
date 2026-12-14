const { chromium } = require('@playwright/test');
(async () => {
  const [w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto('file://' + process.cwd() + '/harbour-rhythm.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  console.log(JSON.stringify(await p.evaluate(() => ['hero','real-thing','features','cove','faq','add'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(r.top + scrollY), Math.round(r.height)]; }))));
  await b.close();
})();
