const { chromium } = require('@playwright/test');
(async () => {
  const [url, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const R = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top + scrollY), Math.round(b.width), Math.round(b.height)]; };
    const V = innerWidth * innerHeight, m = document.getElementById('heroMap').getBoundingClientRect();
    const vis = Math.max(0, Math.min(m.bottom, innerHeight) - Math.max(m.top, 0)) * m.width;
    const out = { map: R('#heroMap'), mapfig: R('.mapfig'), heroShare: +(vis / V * 100).toFixed(1), band: R('.band-map'), bandShare: +(document.querySelector('.band-map').getBoundingClientRect().width * document.querySelector('.band-map').getBoundingClientRect().height / V * 100).toFixed(1), svh: getComputedStyle(document.querySelector('.mapfig')).width };
    out.spots = [...document.querySelectorAll('.spot, .pen-art')].map(s => { const b = s.getBoundingClientRect(), row = s.closest('.row, .pen-in').getBoundingClientRect(); return [s.firstElementChild.id, Math.round(b.width), Math.round(b.height), +(b.width * b.height / (row.width * row.height) * 100).toFixed(1)]; });
    return out;
  });
  console.log(JSON.stringify(r)); await b.close();
})();
