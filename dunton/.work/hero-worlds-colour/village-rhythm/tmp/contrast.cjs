const { chromium } = require('@playwright/test');
const { execSync } = require('child_process');
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
const L = (r, g, b) => .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
(async () => {
  const [url, dir] = process.argv.slice(2), b = await chromium.launch(), res = {};
  for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'p']]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    await p.evaluate(() => __hero.settle()); if (process.env.DIAL) { await p.evaluate(v => __hero.set(+v), process.env.DIAL); await p.waitForTimeout(1200); }
    for (const id of ['hero-title', 'cove-title', 'close-title']) {
      const info = await p.evaluate(id => {
        const e = document.getElementById(id); e.scrollIntoView({ block: 'center' });
        const c = getComputedStyle(e).color.match(/\d+/g).map(Number); e.style.color = 'transparent';
        return c;
      }, id);
      await p.waitForTimeout(500);
      const r = await p.evaluate(id => { const q = document.getElementById(id).getBoundingClientRect(); return { x: q.left, y: q.top, width: q.width, height: q.height }; }, id);
      const f = `${dir}/c-${tag}-${id}.png`;
      await p.screenshot({ path: f, clip: r });
      await p.evaluate(id => { document.getElementById(id).style.color = ''; }, id);
      const txt = execSync(`magick ${f} -resize 120x40! txt:-`).toString().split('\n').slice(1).filter(Boolean);
      const ls = txt.map(t => { const m = t.match(/\((\d+),(\d+),(\d+)/); return L(+m[1], +m[2], +m[3]); }).sort((a, b) => a - b);
      const lt = L(...info), worst = lt > .5 ? ls[Math.floor(ls.length * .02)] : ls[Math.floor(ls.length * .98)];
      res[`${tag} ${id}`] = { text: info.join(','), worstBg: worst.toFixed(3), ratio: ratio(lt, worst).toFixed(2), median: ratio(lt, ls[ls.length >> 1]).toFixed(2) };
    }
    await p.close();
  }
  console.log(JSON.stringify(res, null, 1)); await b.close();
})();
