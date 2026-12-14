const { chromium } = require('@playwright/test'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const tag of ['d', 'm']) {
    const c = JSON.parse(fs.readFileSync(`cutaway-rhythm/tmp/c-${tag}.json`, 'utf8'));
    for (const id of ['porch', 'add']) {
      const img = fs.readFileSync(`cutaway-rhythm/tmp/art-${tag}-${id}.png`).toString('base64');
      const r = c[id]; r.isAdd = id === 'add';
      const res = await p.evaluate(async ([img, r]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + img; await im.decode();
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
        const lum = ([R,G,B]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(R) + .7152 * f(G) + .0722 * f(B); };
        const Lf = lum(r.fg);
        function box(bx, by, bw, bh){
          const d = x.getImageData(bx, by, bw, bh).data, rat = [];
          for (let i = 0; i < d.length; i += 4){ const L = lum([d[i], d[i+1], d[i+2]]); rat.push((Math.max(L, Lf) + .05) / (Math.min(L, Lf) + .05)); }
          rat.sort((a, b) => a - b); return {min: +rat[0].toFixed(2), p1: +rat[Math.floor(rat.length * .01)].toFixed(2), med: +rat[Math.floor(rat.length / 2)].toFixed(2)};
        }
        return {title: box(r.tx, r.ty, r.tw, r.th), block: box(r.x, r.y, r.isAdd ? Math.max(r.tw, 260) : r.w, r.h)};
      }, [img, r]);
      console.log(tag, id, JSON.stringify(res));
    }
  }
  await b.close();
})();
