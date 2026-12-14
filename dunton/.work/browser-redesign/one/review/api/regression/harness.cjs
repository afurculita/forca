// API 1 freeze check: port 10-switcher/e from the public API only and prove it behaves (founder ask, 2026-10-28).
//   NODE_PATH=/Users/afurculita/Developer/workspace/node_modules node .work/browser-redesign/one/review/api/regression/harness.cjs
// The port is injected with addScriptTag after boot (never in the catalog). The harness itself may read private core
// to check results; the port may not. Exit 1 on any failure.
const fs = require('fs');
const path = require('path');
const ux = require('../../../../../../scripts/ux/run.cjs');

const HERE = __dirname;
const PORT = path.join(HERE, '10-switcher.e.js');
const fails = [], passes = [];
const check = (ok, what) => (ok ? passes : fails).push(what);

// 1. The port uses the public API only (comments stripped).
const code = fs.readFileSync(PORT, 'utf8').replace(/\/\/.*$/gm, '');
for (const [re, why] of [[/\bFrame\./, 'Frame.*'], [/Dunton\.settings/, 'Dunton.settings'], [/Dunton\.router/, 'Dunton.router'], [/\bDuntonData\b/, 'DuntonData'], [/\b(DN|DK)\./, 'old globals'], [/data-heft="identity"/, 'identity exemption'], [/scrim/, 'a scrim']])
  check(!re.test(code), `port does not use ${why}`);

// The real 10-switcher/e port now lives in ports/, so this copy registers as letter i (a letter no 10 port uses) and
// every route picks it with variants=10-switcher.i.
const LETTER = 'i';
const MIX = { variants: `10-switcher.${LETTER}` };
async function inject(page) {
  await page.addStyleTag({ content: fs.readFileSync(path.join(HERE, '10-switcher.e.css'), 'utf8').replace(/\[data-variant='e'\]/g, `[data-variant='${LETTER}']`) });
  await page.addScriptTag({ content: fs.readFileSync(PORT, 'utf8').replace("id: '10-switcher', variant: 'e'", `id: '10-switcher', variant: '${LETTER}'`) });
}
const ctxOf = page => page.evaluate(() => ({ space: Dunton.settings.context().space, profile: Dunton.settings.context().profile, tabs: Frame.state().tabs.map(t => t.id).join(','), active: Frame.state().tabs[Frame.state().active]?.id, open: !!document.querySelector('.sw-panel'), cb: !!document.querySelector('.cb-drop') }));

(async () => {
  ux.files.write();
  const browser = await ux.chromium.launch();
  const STATES = ['quiet', 'open', 'filter-cross', 'after-same', 'after-cross', 'first-space', 'runtime-down'];
  for (const width of ux.WIDTHS) {
    const s = await ux.open(browser, width);
    await inject(s.page);
    const reg = await s.page.evaluate(() => ({ refused: Dunton.notices.filter(n => new RegExp(`10-switcher/${'i'}`).test(n)), has: !!Dunton.variant('10-switcher', 'i') }));
    check(reg.has && !reg.refused.length, `${width}: registers without notices ${JSON.stringify(reg.refused)}`);
    // 2. Every state in every frame: no errors, Heft violations or off-page centring.
    for (const layout of ux.LAYOUTS) for (const state of STATES) {
      s.errors.length = 0;
      await ux.route(s.page, ux.hashFor({ view: '10-switcher', letter: LETTER, state, layout, width, extra: MIX }));
      const r = await s.page.evaluate(() => {
        const m = DuntonHeft.measureWindow(document, { compareWithReplica: true, probeFocus: true });
        const p = document.querySelector('.sw-panel')?.getBoundingClientRect(), g = document.querySelector('[data-surface="page"]').getBoundingClientRect();
        return { viol: m.violations.map(v => v.rule), asDialog: m.active?.measuredAsDialog ?? null, active: m.active?.kind ?? null, heft: m.active?.heft ?? null, band: m.active?.band ?? null, centre: p ? Math.round(p.left + p.width / 2 - (g.left + g.width / 2)) : null, top: p ? Math.round(p.top - g.top) : null, space: Dunton.settings.context().space };
      });
      const at = `${width} ${layout} ${state}`;
      check(!s.errors.length, `${at}: no errors ${s.errors.slice(0, 2).join(' | ')}`);
      check(!r.viol.length, `${at}: no Heft violations ${r.viol.join(' | ')}`);
      const opens = !['quiet', 'after-same', 'after-cross'].includes(state);
      check(opens ? r.active === 'overlay' && !r.asDialog && Math.abs(r.centre) <= 2 && r.top >= 0 : r.active === null, `${at}: ${opens ? `centred on the page (∆${r.centre}px, top ${r.top}px), overlay Heft ${r.heft} ${r.band}` : `nothing open (active ${r.active})`}`);
      if (state === 'after-cross') check(r.space === 'personal-lisbon', `${at}: space is personal-lisbon (${r.space})`);
      if (state === 'after-same') check(r.space === 'studio-runtime', `${at}: space is studio-runtime (${r.space})`);
    }
    await s.ctx.close();
  }

  // 3. Behaviour (1440, Tab strip): summon by key, commit on Option release, quick flip back, tabs kept per space.
  const s = await ux.open(browser, 1440);
  await inject(s.page);
  const p = s.page;
  await ux.route(p, ux.hashFor({ view: '02-frame', letter: 'core', state: 'rest', layout: 'strip', extra: MIX }));
  const tabs = p.locator('[data-chrome] .fr-tablist [role=tab]');
  await tabs.nth(2).click(); await p.waitForTimeout(80);
  const halden = await ctxOf(p);
  await tabs.nth(2).focus();
  await p.keyboard.down('Alt'); await p.keyboard.press('Space'); await p.waitForTimeout(80);
  const opened = await p.evaluate(() => ({ open: !!document.querySelector('.sw-panel'), focus: document.activeElement?.className, sel: document.querySelector('.sw-row[aria-selected=true]')?.id }));
  check(opened.open && /sw-q/.test(opened.focus), `Option+Space summons it from a tab, focus in its field (${opened.focus})`);
  await p.keyboard.press('Space'); await p.waitForTimeout(60);
  const second = await p.evaluate(() => ({ sel: document.querySelector('.sw-row[aria-selected=true]')?.id, name: document.querySelector('.sw-row[aria-selected=true] .sw-nm')?.textContent, typed: document.querySelector('.sw-q')?.value }));
  check(second.sel === 'sw-o1' && second.typed === '', `Space with Option held moves down without typing (${second.sel}, "${second.typed}")`);
  const want = await p.evaluate(n => DuntonData.spaces.find(x => DuntonData.projects.find(q => q.id === x.project)?.name === n)?.id, second.name);
  await p.keyboard.up('Alt'); await p.waitForTimeout(120);
  const away = await ctxOf(p);
  check(away.space === want && !away.open && !away.cb, `releasing Option switches to ${want} (${away.space}); closed; command box not summoned`);
  check(away.tabs !== halden.tabs, `${want} shows its own tabs`);
  await p.keyboard.press('Alt+Space'); await p.waitForTimeout(120);
  const back = await ctxOf(p);
  check(back.space === 'studio-halden', `a quick Option+Space flips back to the previous space (${back.space})`);
  check(back.tabs === halden.tabs && back.active === halden.active, `Halden keeps its tabs and selected tab (${back.active} vs ${halden.active})`);
  // 4. Blur mid-hold cancels; nothing switches.
  await p.keyboard.down('Alt'); await p.keyboard.press('Space'); await p.waitForTimeout(60);
  await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(60);
  await p.keyboard.up('Alt'); await p.waitForTimeout(80);
  const blurred = await ctxOf(p);
  check(!blurred.open && blurred.space === 'studio-halden', `the Window losing focus mid-hold closes it without switching (${blurred.space})`);
  // 5. Summoned from Home's "All Projects": Escape returns focus to the button; typing + Enter crosses Profiles.
  await ux.route(p, ux.hashFor({ view: '03-home', letter: 'd', state: 'reentry', layout: 'strip', extra: MIX }));
  await p.getByRole('button', { name: 'All Projects' }).click(); await p.waitForTimeout(80);
  check(await p.evaluate(() => !!document.querySelector('.sw-panel')), 'Home › All Projects summons it (ctx.summon)');
  await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  const esc = await p.evaluate(() => ({ open: !!document.querySelector('.sw-panel'), focus: document.activeElement?.textContent?.trim(), cb: !!document.querySelector('.cb-drop') }));
  check(!esc.open && esc.focus === 'All Projects' && !esc.cb, `Escape closes it and focus goes back to "All Projects" (${esc.focus}); no other overlay opens`);
  await p.getByRole('button', { name: 'All Projects' }).click(); await p.waitForTimeout(80);
  await p.keyboard.type('lis'); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
  const cross = await ctxOf(p);
  const said = await p.evaluate(() => [...document.querySelectorAll('[aria-live]')].map(e => e.textContent).join(' '));
  check(cross.space === 'personal-lisbon' && cross.profile === 'personal', `typing "lis" + Enter switches to Lisbon on Personal (${cross.space}/${cross.profile})`);
  check(/window came forward/i.test(said), `the layout announces the other Window (${said.trim().slice(0, 60)})`);
  check(await p.evaluate(() => /space=personal-lisbon/.test(location.hash)), 'the link keeps the new space');
  check(!s.errors.length, `behaviour run: no errors ${s.errors.slice(0, 2).join(' | ')}`);
  await browser.close();

  console.log(`10-switcher regression (the 10-E design as letter ${LETTER}): ${passes.length} passed, ${fails.length} failed`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  if (process.argv.includes("--show")) for (const x of passes.filter(x => !/no errors|no Heft/.test(x))) console.log(`  ok ${x}`);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
