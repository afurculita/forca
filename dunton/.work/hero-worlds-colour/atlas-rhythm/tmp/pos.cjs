const { chromium } = require('@playwright/test');
(async () => {
  const [url, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(1500);
  console.log(JSON.stringify(await p.evaluate(() => ['#hero', '#real-thing', '#features', '#pencil', '#faq', '#add', 'footer'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [s, Math.round(r.top + scrollY), Math.round(r.height)]; }))));
  await b.close();
})();
