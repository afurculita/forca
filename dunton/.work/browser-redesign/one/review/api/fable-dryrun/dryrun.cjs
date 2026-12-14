// DRY RUN ONLY. Loads the scratch port into one/index.html without touching the catalog, then probes the gaps.
// NODE_PATH=/Users/afurculita/Developer/workspace/node_modules node dryrun.cjs
const path = require('path');
const { chromium } = require('@playwright/test');
const HERE = __dirname;
const INDEX = 'file://' + path.resolve(HERE, '../../../index.html');

const go = async (page, h) => { await page.evaluate(h => { if (location.hash === h) Dunton.router.render(); else location.hash = h; }, h); await page.waitForTimeout(300); };
(async () => {
  const browser = await chromium.launch();
  for (const w of [1440, 960]) {
    const ctx = await browser.newContext({ viewport: w === 1440 ? { width: 1440, height: 900 } : { width: 960, height: 700 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    await page.goto(`${INDEX}#/02-frame/core?shot=1&w=${w}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.DN_READY === true, null, { timeout: 15000 });
    await page.addStyleTag({ path: path.join(HERE, '10-switcher.e.css') });
    await page.addScriptTag({ path: path.join(HERE, '10-switcher.e.js') });
    const refused = await page.evaluate(() => Dunton.notices.filter(n => /refused/.test(n)));
    out.push(`${w}: refused=${JSON.stringify(refused)}`);
    for (const frame of ['strip', 'vtabs', 'onerow', 'sidebar']) {
      for (const state of ['quiet', 'open', 'filter-cross', 'after-cross', 'first-space']) {
        const before = await page.evaluate(() => window.DN_RENDERS ?? 0);
        await page.evaluate(h => { location.hash = h; }, `#/10-switcher/e?state=${state}&frame=${frame}&w=${w}&shot=1`);
        await page.waitForFunction(b => (window.DN_RENDERS ?? 0) > b && window.DN_READY === true, before, { timeout: 15000 });
        await page.waitForTimeout(120);
        const r = await page.evaluate(() => {
          const m = DuntonHeft.measureWindow(document);
          const a = m.active;
          const panel = document.querySelector('.sw-panel');
          const pr = panel?.getBoundingClientRect(); const pg = document.querySelector('.fr-page').getBoundingClientRect();
          const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          return { surface: a?.kind ?? 'none', heft: a?.heft ?? null, band: a?.band ?? null, raw: a?.raw ?? null, window: m.window.heft, winBand: m.window.band, atRest: m.atRest,
            panelCenterOffsetFromPage: pr ? Math.round((pr.left + pr.width / 2) - (pg.left + pg.width / 2)) : null, overflow, space: Dunton.settings.where().space, focus: document.activeElement?.className };
        });
        out.push(`${w} ${frame.padEnd(7)} ${state.padEnd(12)} ${r.surface.padEnd(7)} heft=${r.heft} ${r.band} win=${r.window} ${r.winBand} rest=${r.atRest} center∆=${r.panelCenterOffsetFromPage} overflow=${r.overflow} space=${r.space} focus=${r.focus} ${r.raw ? `terr=${r.raw.territory} ctl=${r.raw.controls} words=${r.raw.words} choices=${r.raw.choices} nest=${r.raw.nesting}` : ''}`);
        if (w === 960 && state === 'open') await page.screenshot({ path: path.join(HERE, `shot-${frame}-${w}.png`) });
      }
    }
    // Probe 1: does Alt+Space reach onKey at rest (quiet, nothing focused)?
    await go(page, '#/10-switcher/e?state=quiet&frame=strip&shot=1');
    await page.keyboard.press('Alt+Space'); await page.waitForTimeout(150);
    out.push(`probe Alt+Space at rest → open=${await page.evaluate(() => !!document.querySelector('.sw-panel'))}`);
    // Probe 2: with the address input focused, does Alt+Space still reach the view?
    await go(page, '#/10-switcher/e?state=quiet&frame=strip&shot=1');
    await page.focus('.fr-address input'); await page.waitForTimeout(200);
    await page.keyboard.press('Alt+Space'); await page.waitForTimeout(150);
    out.push(`probe Alt+Space while typing in address → switcher open=${await page.evaluate(() => !!document.querySelector('.sw-panel'))} command-box open=${await page.evaluate(() => !!document.querySelector('.cb-drop'))}`);
    // Probe 3: Escape while open (local handler does not take Escape; frame dispatches to onKey)
    await go(page, '#/10-switcher/e?state=open&frame=strip&shot=1');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    out.push(`probe Escape while open → closed=${await page.evaluate(() => !document.querySelector('.sw-panel'))}`);
    // Probe 4: ArrowDown inside own input (local listener) then Enter → space switch
    await go(page, '#/10-switcher/e?state=open&frame=strip&shot=1');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    out.push(`probe ArrowDown+Enter → space=${await page.evaluate(() => Dunton.settings.where().space)} tabs=${await page.evaluate(() => Frame.state().tabs.length)} ctx.project stale? (view cannot tell)`);
    // Probe 5: Heft gaming — wrap the open panel in data-site, re-measure
    await go(page, '#/10-switcher/e?state=open&frame=strip&shot=1');
    const game = await page.evaluate(() => {
      const a = DuntonHeft.measureWindow(document).active;
      document.querySelector('.sw-panel').setAttribute('data-site', 'x');
      const b = DuntonHeft.measureWindow(document);
      document.querySelector('.sw-panel').removeAttribute('data-site');
      document.querySelector('.sw-list').removeAttribute('data-choice-set');
      const tiny = document.createElement('ul'); tiny.setAttribute('data-choice-set', ''); tiny.innerHTML = '<li><button>a</button></li>'; document.querySelector('.sw-panel').appendChild(tiny);
      const c = DuntonHeft.measureWindow(document).active;
      tiny.remove();
      return { honest: a.heft, dataSite: b.active ? b.active.heft : `no active surface (atRest=${b.atRest})`, tinyChoiceSet: { heft: c.heft, choices: c.raw.choices, was: a.raw.choices } };
    });
    out.push(`probe gaming → ${JSON.stringify(game)}`);
    out.push(`${w}: errors=${JSON.stringify([...new Set(errors)].slice(0, 5))}`);
    await ctx.close();
  }
  await browser.close();
  console.log(out.join('\n'));
})().catch(e => { console.log(out.join('\n')); console.log('ERR', e.message); process.exit(1); });
var out = [];
(() => {
})();
