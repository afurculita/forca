const path = require('path'); const { chromium } = require('@playwright/test');
const HERE = __dirname; const INDEX = 'file://' + path.resolve(HERE, '../../../index.html');
(async () => {
  const browser = await chromium.launch(); const page = await (await browser.newContext({ viewport: { width: 960, height: 700 }, deviceScaleFactor: 1 })).newPage();
  await page.goto(`${INDEX}#/02-frame/core?shot=1&w=960`, { waitUntil: 'load' }); await page.waitForFunction(() => window.DN_READY === true);
  await page.addStyleTag({ path: path.join(HERE, '10-switcher.e.css') }); await page.addScriptTag({ path: path.join(HERE, '10-switcher.e.js') });
  await page.evaluate(() => { location.hash = '#/10-switcher/e?state=open&frame=strip&w=960&shot=1'; }); await page.waitForTimeout(400);
  const r = await page.evaluate(() => {
    const scrim = document.querySelector('.sw-scrim'); scrim.remove();
    const a = DuntonHeft.measureWindow(document).active;
    // dialog hole: put a heavy box into the dialog slot
    const d = document.querySelector('.fr-dialog-box'); d.dataset.view = 'x'; d.dataset.variant = 'a';
    d.innerHTML = `<div style="width:600px;height:400px;background:var(--card);border:1px solid #000;padding:20px;overflow:hidden"><p>${'heavy word '.repeat(120)}</p>${'<button type="button" style="margin:2px">button</button>'.repeat(24)}</div>`;
    document.querySelector('.fr-dialog').hidden = false;
    const m = DuntonHeft.measureWindow(document);
    const dlg = m.surfaces.find(s => s.kind === 'dialog');
    const box = d.getBoundingClientRect();
    return { scrimless: { heft: a.heft, band: a.band, terr: a.raw.territory }, dialog: dlg ? { heft: dlg.heft, band: dlg.band, raw: dlg.raw } : 'not measured', active: m.active?.kind, dialogBoxRect: [box.width, box.height], window: m.window.heft };
  });
  console.log(JSON.stringify(r));
  await browser.close();
})();
