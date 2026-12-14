const { chromium } = require('/Users/afurculita/Developer/dunton/node_modules/playwright');
const fs = require('fs');
const DIR = '/Users/afurculita/Developer/dunton/.work/feel/moments', FR = DIR + '/shots/frames', SH = DIR + '/shots/sheets';
const URL = 'file://' + DIR + '/index.html?still';
const BANNED = [/\bAI\b/, /\bAgents\b/, /\bthreads?\b/i, /\bmagic\b/i, /\bworkspaces?\b/i, /\bsweep\b/i, /\bconnectors?\b/i, /reader mode/i];
const MODE = process.argv[2] || 'all';
/* extra rows: variants whose form changes with the use count or the opener */
const EXTRA = {'nt-a2':[{n:10}, {n:50}], 'nt-a3':[{src:'key'}], 'nt-a4':[{n:10}], 'nt-b2':[{n:50}], 'nt-b3':[{n:10}], 'nt-b4':[{n:10}], 'nt-b5':[{n:10}]};
const tag = o => o.src === 'key' ? '-key' : o.n ? '-n' + o.n : '';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const pg = await b.newPage({viewport:{width:1280, height:900}});
  pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.goto(URL); await pg.waitForFunction(() => window.__moments && __moments.ready());
  const report = [];
  if (MODE === 'more'){ await more(b, pg, report); report.push('errors: ' + (errs.length ? errs.join('\n') : 'none')); console.log(report.join('\n')); await b.close(); return; }
  const ids =(await pg.evaluate(() => __moments.ids())).filter(i => /^(edge|nt)-/.test(i));
  report.push('ids: ' + ids.join(' '));
  for (const theme of ['light', 'dark']) for (const layout of ['sb', 'st']){
    await pg.evaluate(o => __moments.set(o), {theme, layout}); await pg.waitForTimeout(150);
    const ov = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const txt = await pg.evaluate(() => document.body.innerText); const bad = BANNED.filter(r => r.test(txt)).map(String);
    report.push(`${theme}-${layout}: overflow ${ov}px, banned ${bad.length ? bad.join(',') : 'none'}`);
    if (MODE === 'quick') continue;
    for (const id of ids){
      const el = await pg.$(`#v-${id} .scaler`); await el.scrollIntoViewIfNeeded();
      process.stderr.write(`${theme}-${layout} ${id}\n`);
      for (const opt of [{}].concat(EXTRA[id] || [])){
        for (const f of [0, .25, .5, .75, 1]){ await pg.evaluate(a => __moments.seek(a[0], a[1], false, a[2]), [id, f, opt]); await el.screenshot({path:`${FR}/${theme}-${layout}-${id}-mo${tag(opt)}-${f * 100}.png`}); }
        for (const f of [.5, 1]){ await pg.evaluate(a => __moments.seek(a[0], a[1], true, a[2]), [id, f, opt]); await el.screenshot({path:`${FR}/${theme}-${layout}-${id}-rm${tag(opt)}-${f * 100}.png`}); }
      }
    }
    const key = await pg.evaluate(() => Object.fromEntries(__moments.ids().map(i => [i, document.querySelector('#v-' + i + ' .key').textContent])));
    for (const g of ['edge', 'nt']){
      const rows = ids.filter(i => i.startsWith(g + '-')).flatMap(id => [{}].concat(EXTRA[id] || []).map(o => ({id, o})));
      const lab = r => key[r.id] + (r.o.src === 'key' ? ' · ⌘T' : r.o.n ? ` · ${r.o.n}th` : (EXTRA[r.id] && EXTRA[r.id].some(x => x.n) ? ' · 1st' : EXTRA[r.id] ? ' · click' : ''));
      const html = `<style>body{margin:0;background:#6d6d6d;font:14px sans-serif;color:#fff}.r{display:flex;gap:5px;padding:4px 6px;align-items:flex-start}b{width:84px;padding-top:6px}figure{margin:0}img{width:330px;display:block}figcaption{padding:1px 0 2px;font-size:12px}</style><h3 style="margin:8px">${g} · ${theme}-${layout}</h3>` +
        rows.map(r => `<div class="r"><b>${lab(r)}</b>` + ['25', '50', '75', '100'].map(p => `<figure><img src="../frames/${theme}-${layout}-${r.id}-mo${tag(r.o)}-${p}.png"><figcaption>${p}%</figcaption></figure>`).join('') + `<figure><img src="../frames/${theme}-${layout}-${r.id}-rm${tag(r.o)}-100.png"><figcaption>Reduce Motion, end</figcaption></figure></div>`).join('');
      const hp = `${SH}/${g}-${theme}-${layout}.html`; fs.writeFileSync(hp, html);
      const sp = await b.newPage({viewport:{width:1800, height:800}}); await sp.goto('file://' + hp); await sp.waitForLoadState('load');
      await sp.screenshot({path:`${SH}/${g}-${theme}-${layout}.jpg`, fullPage:true, type:'jpeg', quality:78}); await sp.close();
    }
  }
  /* real-time playback and the controls, to catch errors outside seek */
  await pg.evaluate(o => __moments.set(o), {theme:'light', layout:'sb'});
  for (const id of ids){ await pg.click(`#v-${id} .replay`); }
  for (const sel of ['[data-n="50"]', '[data-src="key"]']) for (const h of await pg.$$(sel)) await h.click();
  await pg.click('#v-nt-a3 [data-r=newTab]'); await pg.waitForTimeout(900);
  const durs = await pg.evaluate(() => __moments.ids().filter(i => /^nt-/.test(i)).map(i => [i, [1, 10, 50].map(n => __moments.seek(i, 0, false, {n})).join('/'), __moments.seek(i, 0, false, {src:'key'}), __moments.seek(i, 0, true)]));
  report.push('nt durations n1/n10/n50, key, rm: ' + JSON.stringify(durs));
  /* phone */
  const ph = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:2}); ph.on('pageerror', e => errs.push('phone pageerror: ' + e.message));
  await ph.goto(URL); await ph.waitForFunction(() => window.__moments && __moments.ready());
  for (const th of ['light', 'dark']){ await ph.evaluate(o => __moments.set(o), {theme:th, layout:'sb'}); await ph.waitForTimeout(100);
    report.push(`phone ${th}: overflow ${await ph.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)}px`);
    for (const id of ['edge-c4', 'nt-a2']){ const el = await ph.$('#v-' + id); await el.scrollIntoViewIfNeeded(); await ph.evaluate(i => __moments.seek(i, .5), id); await el.screenshot({path:`${DIR}/shots/phone-${th}-${id}.png`}); } }
  report.push('errors: ' + (errs.length ? errs.join('\n') : 'none'));
  console.log(report.join('\n')); await b.close();
})().catch(e => { console.error(e); process.exit(1); });

/* node check.cjs more — the six more moments (2026-11-07): frames at 0–100% and the Reduce Motion form, one judge
 * sheet per theme × layout (sheets/more-{theme}-{layout}.jpg), the real-time Replay of each, and a phone pass. */
async function more(b, pg, report){
  const ids = (await pg.evaluate(() => __moments.ids())).filter(i => /^(nohist|carry|drop|join|restore|import)-/.test(i));
  report.push('more ids: ' + ids.join(' '));
  for (const theme of ['light', 'dark']) for (const layout of ['sb', 'st']){
    await pg.evaluate(o => __moments.set(o), {theme, layout}); await pg.waitForTimeout(150);
    const ov = await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const txt = await pg.evaluate(() => document.getElementById('more').innerText); const bad = BANNED.filter(r => r.test(txt)).map(String);
    report.push(`${theme}-${layout}: overflow ${ov}px, banned ${bad.length ? bad.join(',') : 'none'}`);
    for (const id of ids){
      const el = await pg.$(`#v-${id} .scaler`); await el.scrollIntoViewIfNeeded();
      for (const f of [0, .25, .5, .75, 1]){ await pg.evaluate(a => __moments.seek(a[0], a[1], false), [id, f]); await el.screenshot({path:`${FR}/${theme}-${layout}-${id}-mo-${f * 100}.png`}); }
      for (const f of [.5, 1]){ await pg.evaluate(a => __moments.seek(a[0], a[1], true), [id, f]); await el.screenshot({path:`${FR}/${theme}-${layout}-${id}-rm-${f * 100}.png`}); }
    }
    const html = `<style>body{margin:0;background:#6d6d6d;font:14px sans-serif;color:#fff}.r{display:flex;gap:5px;padding:4px 6px;align-items:flex-start}b{width:84px;padding-top:6px}figure{margin:0}img{width:330px;display:block}figcaption{padding:1px 0 2px;font-size:12px}</style><h3 style="margin:8px">Six more moments · ${theme}-${layout}</h3>` +
      ids.map(id => `<div class="r"><b>${id}</b>` + ['0', '25', '50', '75'].map(p => `<figure><img src="../frames/${theme}-${layout}-${id}-mo-${p}.png"><figcaption>${p}%</figcaption></figure>`).join('') + `<figure><img src="../frames/${theme}-${layout}-${id}-rm-50.png"><figcaption>Reduce Motion, middle</figcaption></figure></div>`).join('');
    const hp = `${SH}/more-${theme}-${layout}.html`; fs.writeFileSync(hp, html);
    const sp = await b.newPage({viewport:{width:1800, height:800}}); await sp.goto('file://' + hp); await sp.waitForLoadState('load');
    await sp.screenshot({path:`${SH}/more-${theme}-${layout}.jpg`, fullPage:true, type:'jpeg', quality:78}); await sp.close();
  }
  await pg.evaluate(o => __moments.set(o), {theme:'light', layout:'sb'});
  for (const id of ids){ await pg.click(`#v-${id} .replay`); await pg.click(`#v-${id} .slow`); await pg.click(`#v-${id} .rmb`); }
  await pg.waitForTimeout(1500);
  report.push('durations mo/rm: ' + JSON.stringify(await pg.evaluate(ids => ids.map(i => [i, __moments.seek(i, 0, false), __moments.seek(i, 0, true)]), ids)));
  const ph = await b.newPage({viewport:{width:390, height:844}, deviceScaleFactor:2});
  await ph.goto(URL); await ph.waitForFunction(() => window.__moments && __moments.ready());
  report.push(`phone: overflow ${await ph.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)}px`); await ph.close();
}
