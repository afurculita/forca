const { chromium } = require('@playwright/test');
(async () => {
  const [url, w, h, tag] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(4500);
  const rects = await p.evaluate(() => ['#hero-title', '.lede', '.cta', '.wait'].map(s => { const r = document.querySelector('.copy ' + s.replace('#hero-title','h1')).getBoundingClientRect(); return [s, r.x, r.y, r.width, r.height]; }));
  await p.addStyleTag({ content: '.copy{visibility:hidden !important}' });
  await p.waitForTimeout(300);
  const buf = await p.screenshot();
  const q = await b.newPage();
  const res = await q.evaluate(async ([b64, rects]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const inkL = lum(0x33, 0x29, 0x1F);
    return rects.map(([s, rx, ry, rw, rh]) => {
      const d = x.getImageData(Math.max(0, rx | 0), ry | 0, Math.min(rw | 0, img.width - (rx | 0)), rh | 0).data, ls = [];
      for (let i = 0; i < d.length; i += 16) ls.push(lum(d[i], d[i + 1], d[i + 2]));
      ls.sort((a, b) => a - b);
      const cr = L => ((L + .05) / (inkL + .05)).toFixed(2);
      return { s, worst: cr(ls[0]), p5: cr(ls[Math.floor(ls.length * .05)]), median: cr(ls[Math.floor(ls.length / 2)]) };
    });
  }, [buf.toString('base64'), rects]);
  console.log(tag, JSON.stringify(res));
  await b.close();
})();
