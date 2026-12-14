const { chromium } = require('@playwright/test');
const fs = require('fs');
(async () => {
  const [url, prefix, w = '1440', h = '900'] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(1500);
  const res = {};
  for (const [name, sel, words, title] of [['delight', '.door-band', '.find', '#door-title'], ['close', '.close-band', '.close-words', '#close-title']]) {
    await p.evaluate(s => document.querySelector(s).scrollIntoView({block:'center'}), sel);
    await p.waitForTimeout(1200);
    const el = await p.$(sel);
    await el.screenshot({ path: `${prefix}-${name}.png` });
    const box = await p.evaluate(([s, t]) => { const a = document.querySelector(s).getBoundingClientRect(), r = document.querySelector(t).getBoundingClientRect(); return { band: [a.width, a.height], x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, vh: innerHeight }; }, [sel, title]);
    // all text boxes in the words block
    const boxes = await p.evaluate(([s, ws]) => { const a = document.querySelector(s).getBoundingClientRect(); return [...document.querySelectorAll(ws + ' > *')].map(e => { const r = e.getBoundingClientRect(); return { tag: e.id || e.className, x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height }; }); }, [sel, words]);
    await p.addStyleTag({ content: `${words}{visibility:hidden !important}` });
    await p.waitForTimeout(300);
    await el.screenshot({ path: `${prefix}-${name}-bare.png` });
    await p.evaluate(() => { const st = [...document.querySelectorAll('style')].pop(); st.remove(); });
    res[name] = { box, boxes, ratio: band => band };
  }
  console.log(JSON.stringify({ errs, res }, (k, v) => typeof v === 'function' ? undefined : v));
  await b.close();
})();
