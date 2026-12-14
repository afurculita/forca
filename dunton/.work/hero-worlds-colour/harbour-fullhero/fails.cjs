const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const f = {}; p.on('requestfailed', r => { const u = r.url().replace(/^.*\/apps\/dunton\//, ''); f[u] = (f[u] || 0) + 1; });
  await p.goto(process.argv[2], { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
  console.log(JSON.stringify(f, null, 1)); await b.close();
})();
