// Off means gone (ADR-0034, synthesis §2b): a switched-off AI feature is neither shown nor named, and nothing offers to
// turn it on outside Settings. Every variant × state × the four layouts at 1440, Cream, in each of these setups:
//   ai=off · answers only (Acts off) · acts only (Answers off) · both on with one feature switch off (one setup per feature),
//   each in a space with no Project (studio-general: a plain browser, ux4)
//   · ai=off in a space in a Project, with that Project's own AI switch off too (ux3 opus-control 8): there the frame's
//     Project menu is opened, and it must hold no "AI in this Project / space" rows: with both masters off there is no AI to switch off.
// For every feature that is off in the setup:
//   - no visible [data-ai-feature="<feature>"];
//   - no visible feature word (Threads, Reading help, Sweep, Provider conversations, Runs, Scheduled Runs, Outside agents)
//     except inside the person's own content (data-heft="content" whose text is in DuntonData), the frame's own web
//     page, or the review tools;
//   - no visible [data-setting] control for that feature or a master that is off, except in Settings and inside a
//     core-issued first-run Shape question (ctx.aiTurnOnPlace, views 00-first-run and 08-shape; ADR-0034 §12).
// A state that needs a master that is off must show the frame's "needs … on" card instead (a deep link cannot open it).
//   NODE_PATH=…/node_modules node scripts/ux/gone.cjs [--views 03-home,17-workbench/c] [--variants 03-home.e] [--bites]
//   (--bites: everything on, must fail)
const R = require('./run.cjs');

const argv = process.argv.slice(2);
// --views 03-home,17-workbench/c and --variants 03-home.e choose variants (run.cjs select).
const FEATURES = { threads: ['answers', '\\bThreads?\\b'], lens: ['answers', '\\bReading help\\b'], sweep: ['answers', '\\bSweeps?\\b'], provider: ['answers', '\\bProvider conversations?\\b'],
  runs: ['acts', '\\bRuns?\\b'], scheduled: ['acts', '\\bScheduled Runs?\\b'], outside: ['acts', '\\bOutside agents?\\b'], helper: ['acts', '\\bProject helper\\b'] };
const mastersOffBoth = ai => !/answers|acts/.test(ai);
const offIn = (ai, featureOff) => Object.keys(FEATURES).filter(f => featureOff === f || !(ai === 'answers,acts' || ai === FEATURES[f][0]));
const PLAIN = 'studio-general'; // a space with no Project (the setups that were "Just a browser" before ux4); no space = the default one, in a Project
const SETUPS = argv.includes('--bites')
  ? [{ name: 'everything on (must fail)', ai: 'answers,acts', off: Object.keys(FEATURES) }]
  : [{ name: 'AI off', ai: 'off', space: PLAIN }, { name: 'AI off, Project AI off', ai: 'off', projectOff: true, menu: true }, { name: 'Answers only', ai: 'answers', space: PLAIN }, { name: 'Acts only', ai: 'acts', space: PLAIN }, ...Object.keys(FEATURES).map(f => ({ name: `${f} off`, ai: 'answers,acts', feature: f, space: PLAIN }))]
    .map(s => ({ ...s, off: offIn(s.ai, s.feature) }));

(async () => {
  R.files.write();
  const browser = await R.chromium.launch();
  const pages = await Promise.all([0, 1, 2, 3].map(() => R.open(browser, 1440)));
  const sel = R.select(await R.variants(pages[0].page), argv);
  const vs = sel.list;
  for (const v of sel.unknown) { console.log(`FAIL --views/--variants: no registered variant for ${v}`); process.exitCode = 1; }
  const jobs = SETUPS.flatMap(setup => vs.flatMap(v => v.states.flatMap(state => R.LAYOUTS.map(layout => ({ setup, v, state, layout })))));
  const fails = [];
  const lastSetup = [];
  await R.pool(jobs, pages.length, async (j, wk) => {
    const { page } = pages[wk];
    const hash = R.hashFor({ view: j.v.view, letter: j.v.letter, state: j.state, layout: j.layout, extra: { ai: j.setup.ai, ...(j.setup.space ? { space: j.setup.space } : {}) } });
    if (lastSetup[wk] !== j.setup.name) { await R.fresh(page, hash); lastSetup[wk] = j.setup.name; } else await R.route(page, hash);
    if (j.setup.projectOff) { await page.evaluate(() => { Dunton.settings.set('ai.project', 'off', { silent: true }); Frame.refreshViews(); Dunton.router.render(); }); await page.waitForFunction(() => window.DN_READY === true); await page.waitForTimeout(60); }
    if (j.setup.feature) { await page.evaluate(f => { Dunton.settings.set(`ai.feature.${f}`, false, { scope: 'profile', silent: true }); Frame.refreshViews(); Dunton.router.render(); }, j.setup.feature); await page.waitForFunction(() => window.DN_READY === true); await page.waitForTimeout(60); }
    const masters = { answers: /answers/.test(j.setup.ai), acts: /acts/.test(j.setup.ai) };
    const needs = j.v.needsAI[j.state];
    const found = await page.evaluate(({ off, words, needsOff, mastersOff, menu }) => {
      const shown = el => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && +st.opacity > 0; };
      const out = [];
      if (needsOff && !document.querySelector('[data-unavailable]')) out.push('a state that needs a switched-off master opened anyway');
      const dn = (() => { const s = []; const walk = v => { if (typeof v === 'string') s.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(DuntonData); return '\u0001' + s.join('\u0001') + '\u0001'; })();
      const exempt = el => {
        // The core's own "needs Agent Runs on" card names the feature on purpose; a view's own words are still checked.
    if (el.closest('.dn-review, .dn-meter, .fr-notbuilt[data-unavailable], script, style')) return true;
        // The two places where AI may be turned on (R-9) may name the features they turn on (REQUESTS R-arrival-d-1).
        if (location.hash.startsWith('#/settings') || Frame.aiTurnOnPlaceOf(el)) return true;
        const site = el.closest('[data-site]'); if (site && site.parentElement?.matches('[data-surface="page"]') && !site.parentElement.hasAttribute('data-view')) return true;
        const region = el.closest('[data-content-region]'); if (region && ['web-page', 'article'].includes(Frame.contentRegionOf(region))) return true; // the page's own words
        const c = el.closest('[data-heft="content"]'); return !!c && dn.includes(c.textContent.replace(/\s+/g, ' ').trim());
      };
      // A whole text or label that is one DuntonData string (a tab title such as "Thread-per-core, measured", a page
      // title, a person's note) is the person's content, not a feature name (REQUESTS R-24, R-32). A tab label may add
      // its phrase after " · ", so each part is checked.
      const fixture = t => { const parts = t.replace(/\s+/g, ' ').trim().split(' · '); return parts.every(x => x && dn.includes('\u0001' + x + '\u0001')); };
      const settingsPage = location.hash.startsWith('#/settings');
      // A turn-on offer is allowed only in Settings and in a core-issued first-run Shape question (Dunton.AI_TURN_ON_PLACES).
      const offerOk = el => settingsPage || !!Frame.aiTurnOnPlaceOf(el);
      for (const g of mastersOff) for (const el of document.querySelectorAll(`[data-setting="ai.${g}"]`)) if (shown(el) && !offerOk(el)) out.push(`an in-place switch that turns ${g} on`);
      for (const f of off) {
        for (const el of document.querySelectorAll(`[data-ai-feature="${f}"]`)) if (shown(el)) out.push(`[data-ai-feature=${f}] "${el.textContent.trim().slice(0, 40)}"`);
        for (const el of document.querySelectorAll(`[data-setting="ai.feature.${f}"]`)) if (shown(el) && !offerOk(el)) out.push(`an in-place switch for ${f} while it is off`);
        const re = new RegExp(words[f]);
        const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) { const el = n.parentElement; if (!el || exempt(el) || fixture(n.textContent) || !shown(el)) continue; const m = n.textContent.match(re); if (m) out.push(`"${m[0]}" in "${n.textContent.trim().slice(0, 60)}"`); }
        for (const el of document.querySelectorAll('[aria-label], [title]')) { if (exempt(el) || !shown(el)) continue; for (const t of [el.getAttribute('aria-label'), el.getAttribute('title')]) if (t && re.test(t) && !fixture(t)) out.push(`label "${t}"`); }
      }
      // The frame's Project menu (opened here, closed again): no AI rows while both masters are off.
      const pm = menu && document.querySelector('.dn-frame [data-act="project"][aria-label^="Project: "], [data-act="project"][aria-label^="Project: "]'); // the Sidebar's ··· shows on hover; a click still opens it
      if (pm) {
        pm.click();
        for (const el of document.querySelectorAll('.dk-menu [data-setting="ai.project"], .dk-menu [data-setting="ai.space"]')) if (shown(el)) out.push(`Project menu row "${el.textContent.trim().slice(0, 50)}" with AI off`);
        for (const el of document.querySelectorAll('.dk-menu [role="presentation"], .dk-menu [role^="menuitem"]')) if (shown(el) && /\bAI\b/.test(el.textContent)) out.push(`Project menu says "${el.textContent.trim().slice(0, 50)}" with AI off`);
        document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      }
      return out;
    }, { menu: !!j.setup.menu && mastersOffBoth(j.setup.ai), off: j.setup.off, words: Object.fromEntries(Object.entries(FEATURES).map(([f, [, w]]) => [f, w])), needsOff: !!needs && !masters[needs], mastersOff: ['answers', 'acts'].filter(g => !masters[g]) });
    for (const f of found) fails.push(`${j.setup.name} · ${j.v.view}/${j.v.letter} ${j.state} ${j.layout}: ${f}`);
  });
  const errors = pages.flatMap(p => p.errors);
  await browser.close();
  console.log(`off means gone: ${jobs.length} checks in ${SETUPS.length} setups, ${fails.length} problems${errors.length ? `, ${errors.length} console errors` : ''}`);
  for (const f of [...new Set(fails)].slice(0, 40)) console.log(`  ${f}`);
  if (errors.length) console.log(`  console: ${[...new Set(errors)].slice(0, 3).join(' | ')}`);
  process.exit(fails.length || errors.length || process.exitCode ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
// Moments that turn AI on outside the allowed places are also refused at registration (Dunton.paths), so a variant
// cannot claim Reach for one; this check catches the controls themselves.
