const { chromium } = require('@playwright/test');
(async () => {
  const [w, h, tag] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto('file://' + process.cwd() + '/cutaway-rhythm.html', { waitUntil: 'networkidle', timeout: 90000 }); await p.waitForTimeout(2500);
  const out = {};
  for (const [id, t, title, fg] of [['porch', '#porch', '#porch-title', [51,41,31]], ['add', '#add', '#close-title', [255,247,236]]]) {
    await p.evaluate(s => document.querySelector(s).scrollIntoView({block:'center'}), t); await p.waitForTimeout(1500);
    const r = await p.evaluate(([s, ti]) => { const a = document.querySelector(s).getBoundingClientRect(), f = document.querySelector(ti).getBoundingClientRect(); const els = [...document.querySelectorAll(s + ' .find > *, ' + s + ' .inner > *')]; const rs = els.map(e => e.getBoundingClientRect()); const L = Math.min(...rs.map(x => x.left)), T = Math.min(...rs.map(x => x.top)), R = Math.max(...rs.map(x => x.right)), B = Math.max(...rs.map(x => x.bottom)); return {x: Math.round(L - a.left), y: Math.round(T - a.top), w: Math.round(R - L), h: Math.round(B - T), tx: Math.round(f.left - a.left), ty: Math.round(f.top - a.top), tw: Math.round(f.width), th: Math.round(f.height)}; }, [t, title]);
    await p.addStyleTag({content: `${t} .inner, ${t} .wrap, ${t} .band-cap{visibility:hidden !important}`}); await p.waitForTimeout(300);
    await p.locator(t).screenshot({ path: `cutaway-rhythm/tmp/art-${tag}-${id}.png` });
    out[id] = r; out[id].fg = fg;
    await p.evaluate(() => { document.querySelectorAll('style').forEach(s => { if (s.textContent.includes('visibility:hidden !important')) s.remove(); }); });
  }
  console.log(JSON.stringify(out)); await b.close();
})();
