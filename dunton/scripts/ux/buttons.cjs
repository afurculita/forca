// Button rule (founder, kit/components.css "Buttons"): a secondary is plain text (no visible border, no fill at rest); in a group of
// buttons that act together (.dk-btn-pair, or any element directly holding 2+ visible .dk-btn) the one filled button (.dk-primary, or
// .dk-destructive) is the LAST visible button, and there is at most one filled button. Every variant × state, sidebar layout,
// 1440, Cream, config default and heaviest. Icon-only buttons (.dk-iconbtn, no text) are ignored.
//   NODE_PATH=…/node_modules node scripts/ux/buttons.cjs [--views 03-home,17-workbench/c] [--variants 03-home.e,07-command.a]
const R = require('./run.cjs');

const argv = process.argv.slice(2);

(async () => {
  R.files.write();
  const browser = await R.chromium.launch();
  const pages = await Promise.all([0, 1, 2, 3].map(() => R.open(browser, 1440)));
  const sel = R.select(await R.variants(pages[0].page), argv);
  for (const v of sel.unknown) { console.log(`FAIL --views/--variants: no registered variant for ${v}`); process.exitCode = 1; }
  const jobs = sel.list.flatMap(v => v.states.flatMap(state => Object.keys(R.CONFIGS).map(config => ({ v, state, config }))));
  const fails = [];
  await R.pool(jobs, pages.length, async (j, wk) => {
    const { page } = pages[wk];
    await R.route(page, R.hashFor({ view: j.v.view, letter: j.v.letter, state: j.state, layout: 'sidebar', config: j.config }));
    const found = await page.evaluate(() => {
      const shown = el => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && +st.opacity > 0; };
      const label = el => el.textContent.replace(/\s+/g, ' ').trim().slice(0, 30);
      const clear = c => c === 'transparent' || /rgba\(.*,\s*0\)$/.test(c);
      const filled = b => b.classList.contains('dk-primary') || b.classList.contains('dk-destructive');
      const text = b => label(b) !== '';
      const btns = [...document.querySelectorAll('.dk-btn, .dk-quiet')].filter(b => shown(b) && text(b));
      const out = [];
      const groups = new Set([...document.querySelectorAll('.dk-btn-pair')].filter(shown));
      for (const b of btns) { const p = b.parentElement; if (p && btns.filter(x => x.parentElement === p).length >= 2) groups.add(p); }
      for (const g of groups) {
        const bs = btns.filter(b => g.contains(b) && (g.matches('.dk-btn-pair') || b.parentElement === g));
        if (!bs.length) continue;
        const name = bs.map(label).join(' | ');
        const f = bs.filter(filled);
        if (f.length > 1) out.push(`${name} — ${f.length} filled buttons (${f.map(label).join(', ')})`);
        else if (f.length === 1 && bs[bs.length - 1] !== f[0]) out.push(`${name} — filled "${label(f[0])}" is not last`);
      }
      for (const b of btns) {
        if (filled(b)) continue;
        const st = getComputedStyle(b);
        const border = parseFloat(st.borderTopWidth) > 0 && !clear(st.borderTopColor);
        if (border || !clear(st.backgroundColor)) out.push(`${label(b)} — secondary has a visible ${border ? 'border' : 'fill'} (${border ? st.borderTopColor : st.backgroundColor})`);
      }
      return out;
    });
    for (const f of found) fails.push(`${j.v.view}/${j.v.letter} ${j.state}${j.config === 'heaviest' ? ' (heaviest)' : ''}: ${f}`);
  });
  const errors = pages.flatMap(p => p.errors);
  await browser.close();
  const uniq = [...new Set(fails)];
  console.log(`buttons: ${jobs.length} checks, ${uniq.length} violations${errors.length ? `, ${errors.length} console errors` : ''}`);
  for (const f of uniq) console.log(`  ${f}`);
  process.exit(uniq.length || process.exitCode ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
