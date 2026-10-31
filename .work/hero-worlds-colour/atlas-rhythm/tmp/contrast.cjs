const { chromium } = require('@playwright/test');
(async () => {
  const [url, w, h, out] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(1500);
  const res = [];
  for (const [sec, sel] of [['#pencil', '#pencil-title'], ['#add', '#close-title']]) {
    // box of the text lines, then hide the text so only the art shows
    const info = await p.evaluate(([sec, sel]) => {
      const s = document.querySelector(sec); s.scrollIntoView({ block: 'start' });
      const t = document.querySelector(sel); const r = t.getBoundingClientRect(); const range = document.createRange(); range.selectNodeContents(t);
      const rects = [...range.getClientRects()].map(q => [q.left, q.top, q.width, q.height]);
      t.style.color = 'transparent'; t.style.textShadow = 'none';
      return { rects, color: getComputedStyle(document.querySelector(sel)).color };
    }, [sec, sel]);
    await p.waitForTimeout(500);
    await p.screenshot({ path: `${out}-${sec.slice(1)}.png` });
    res.push({ sec, rects: info.rects });
  }
  console.log(JSON.stringify(res)); await b.close();
})();
