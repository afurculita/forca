const { chromium } = require('@playwright/test');
const out = process.argv[2];
const lum = (r,g,b)=>{const f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4)};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['d',1440,900],['m',390,844]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + out + '/../../cutaway-fullhero.html', { waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${out}/s-${name}-load.png` });
    await p.waitForTimeout(5000);
    await p.screenshot({ path: `${out}/s-${name}-after.png` });
    await p.evaluate(() => window.__hero.set(0)); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/s-${name}-cut0.png` });
    await p.evaluate(() => window.__hero.set(1)); await p.waitForTimeout(700);
    await p.screenshot({ path: `${out}/s-${name}-cut1.png` });
    await p.evaluate(() => window.__hero.set(0.7)); await p.waitForTimeout(500);
    // contrast: hide copy text, sample the backdrop under h1 / lede
    const boxes = await p.evaluate(() => ['h1', '.lede'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }));
    await p.addStyleTag({ content: '.copy{visibility:hidden}' });
    const buf = await p.screenshot();
    const { PNG } = require('pngjs');
    const png = PNG.sync.read(buf);
    const res = [];
    for (const [i, [x, y, bw, bh]] of boxes.entries()) {
      const ls = [];
      for (let yy = Math.floor(y); yy < y + bh; yy += 2) for (let xx = Math.floor(x); xx < x + bw; xx += 2) { const k = (yy * png.width + xx) * 4; ls.push(lum(png.data[k], png.data[k+1], png.data[k+2])); }
      ls.sort((a,c)=>a-c);
      const darkest = ls[Math.floor(ls.length * .02)], txt = i === 0 ? lum(0x33,0x29,0x1F) : lum(0x4a,0x3e,0x31);
      res.push({el: i ? 'lede' : 'h1', worstContrast: +((darkest + .05) / (txt + .05)).toFixed(2), medianContrast: +((ls[ls.length>>1] + .05) / (txt + .05)).toFixed(2)});
    }
    console.log(name, JSON.stringify(res));
    await p.close();
  }
  await b.close();
})();
