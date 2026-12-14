const { chromium } = require('@playwright/test');
const { execSync } = require('child_process');
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + process.env.D + '/glasshouse-fullhero.html', { waitUntil: 'networkidle' });
    await p.waitForTimeout(2500);
    const box = await p.evaluate(() => { const t = [...document.querySelectorAll('.words h1 span, .words .lede')].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }); const x0 = Math.min(...t.map(r => r.left)), x1 = Math.max(...t.map(r => r.right)), y0 = Math.min(...t.map(r => r.top)), y1 = Math.max(...t.map(r => r.bottom)); return { x: Math.floor(x0), y: Math.floor(y0), w: Math.ceil(x1 - x0), h: Math.ceil(y1 - y0) }; });
    await p.addStyleTag({ content: '.words{visibility:hidden}' });
    for (const v of [7, 13, 19]) {
      await p.evaluate(v => { const d = document.getElementById('dial'); d.value = v; d.dispatchEvent(new Event('input')); }, v);
      await p.waitForTimeout(1500);
      const f = `${process.env.D}/glasshouse-fullhero/tmp/bg-${w}-${v}.png`;
      await p.screenshot({ path: f, clip: { x: box.x, y: box.y, width: box.w, height: box.h } });
      const min = +execSync(`magick ${f} -colorspace LinearGray -format "%[fx:minima]" info:`).toString();
      const p1 = +execSync(`magick ${f} -colorspace LinearGray -format "%[fx:percent]" -evaluate Pow 1 info: 2>/dev/null || echo 0`).toString();
      const ink = 0.0227, ink2 = 0.0227; // #33291F
      console.log(w, 'dial', v, 'min bg lum', min.toFixed(3), 'contrast vs ink #33291F', ((min + .05) / (ink + .05)).toFixed(1));
    }
    await p.close();
  }
  await b.close();
})();
