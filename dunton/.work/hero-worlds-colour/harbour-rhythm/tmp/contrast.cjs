const { chromium } = require('@playwright/test'); const { execFileSync } = require('child_process'); const fs = require('fs');
const lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
const L = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const ink = L(0x33, 0x29, 0x1F);
(async () => {
  const b = await chromium.launch();
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + process.cwd() + '/harbour-rhythm.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    for (const [name, sec, title] of [['delight', '#cove', '#cove-title'], ['close', '#add', '#close-title']]) {
      await p.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'start' }), sec); await p.waitForTimeout(900);
      await p.addStyleTag({ content: '.find > *{visibility:hidden !important}' });
      const bb = await p.evaluate(t => { const r = document.querySelector(t).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }, title);
      const f = `harbour-rhythm/tmp/c-${name}-${w}.png`;
      await p.screenshot({ path: f, clip: bb });
      const buf = execFileSync('magick', [f, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 });
      const rs = []; for (let i = 0; i < buf.length; i += 3) rs.push((L(buf[i], buf[i + 1], buf[i + 2]) + .05) / (ink + .05));
      rs.sort((a, c) => a - c);
      console.log(w, name, 'min', rs[0].toFixed(2), 'p1', rs[Math.floor(rs.length * .01)].toFixed(2), 'median', rs[rs.length >> 1].toFixed(2));
      await p.evaluate(() => document.querySelectorAll('style').forEach(s => s.textContent.startsWith('.find > *') && s.remove()));
    }
    await p.close();
  }
  await b.close();
})();
