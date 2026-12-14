const { chromium } = require('@playwright/test');
const D = '/Users/afurculita/Developer/dunton/.work/hero-worlds-colour/';
const lum = (r,g,b) => { const f = c => { c/=255; return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4); }; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
(async () => {
  const b = await chromium.launch();
  for (const [w,h,tag] of [[1440,900,'d'],[390,844,'m']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto('file://' + D + 'harbour-fullhero.html', { waitUntil: 'networkidle' });
    await p.waitForTimeout(3500);
    // contrast: hide text, screenshot, sample bg under h1/lede
    const boxes = await p.evaluate(() => ['#hero-title','.lede'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; }));
    await p.addStyleTag({ content: '.copy,.cta,.wait{color:transparent !important} .copy h1,.copy .lede{color:transparent !important}' });
    await p.waitForTimeout(300);
    const png = D + `harbour-fullhero/tmp/bg-${tag}.png`;
    await p.screenshot({ path: png });
    await p.close();
    const { execSync } = require('child_process');
    for (const [i, bx] of boxes.entries()) {
      const out = execSync(`magick ${png} -crop ${Math.round(bx.w)}x${Math.round(bx.h)}+${Math.round(bx.x)}+${Math.round(bx.y)} +repage -resize 60x60! -depth 8 txt:- | tail -n +2`).toString().split('\n').filter(Boolean);
      let darkest = 2, avg = 0;
      for (const l of out) { const m = l.match(/\((\d+),(\d+),(\d+)/); const L = lum(+m[1],+m[2],+m[3]); darkest = Math.min(darkest, L); avg += L / out.length; }
      const ink = lum(0x33,0x29,0x1F);
      console.log(tag, i ? 'lede' : 'h1', 'worst bg contrast', ((darkest+.05)/(ink+.05)).toFixed(2), 'avg', ((avg+.05)/(ink+.05)).toFixed(2));
    }
  }
  await b.close();
})();
