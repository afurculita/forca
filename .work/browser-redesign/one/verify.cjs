// Check the one prototype. From the repo root:
//   NODE_PATH=/Users/afurculita/Developer/workspace/node_modules node .work/browser-redesign/one/verify.cjs [--views 03-home,07-command] [--shots <dir>] [--quick] [--no-heft]
//   --views also takes one variant (17-workbench/c); --variants 03-home.e,03-home.f takes a list of them.
//   settings.core is the Settings page (core/settings-page.js): in the default run, and chosen with --variants settings.core.
// Every variant × state × each layout it declares × Cream/Ink/Paper × 1440×900 and 960×700. Fails (exit 1) on:
//   JS or console errors; sideways overflow (document, window, chrome bars); the document scrolling vertically;
//   an anchor a view uses (shell.anchor / place({ from, under }) names in its file) with no visible element in some layout
//   (Cream 1440, every state; the anchor table is read from core/frame.js, so it never drifts; `lease` and `health` are conditional chrome and skipped);
//   a control in the view's slot, or any [data-setting] control, cut off by an ancestor that does not scroll or by the
//   window edge; refused registrations (Dunton.notices); old globals or private core in views, ports or tours.
// --quick: Cream only. --shots writes one contact sheet per variant (Cream 1440: every state in Tab strip, the quiet
// state in the other layouts). At the end it runs scripts/ux/measure.cjs --verify (every prescribed checkpoint has a
// current Heft row); --no-heft skips that step, for a quick look while building.
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const ux = require('../../../scripts/ux/run.cjs');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('--views', '').split(',').filter(Boolean);
const onlyVariants = arg('--variants', '').split(',').filter(Boolean);
const shots = arg('--shots', null);
const quick = process.argv.includes('--quick');
const THEMES = quick ? ['cream'] : ux.THEMES;
const SETTINGS_ID = 'settings.core';
const SETTINGS = { view: 'settings', letter: 'core', hashLetter: '', layouts: ux.LAYOUTS, states: ['main'], quietState: 'main', needsAI: {} }; // one state; its link has no letter
const RUN_ONLY = new Set(['50-run-context', '51-lease-grant', '52-lease-audit', '53-brokered-actions', '17d-run-review']); // Dunton.RUN_ONLY_VIEWS, which lives in the page

// Views and ports use the public API only: the old global names (renamed in API 1: DN → DuntonData, DK → DuntonKit)
// and private core (Frame.*, Dunton.settings, Dunton.router, DuntonData; use ctx) fail. Round-1 originals keep theirs.
function lintOldGlobals() {
  const out = [];
  const walk = dir => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])) : []);
  for (const f of ['views', 'ports', 'tours'].flatMap(d => walk(path.join(ux.files.ONE, d))).filter(f => f.endsWith('.js'))) {
    fs.readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').split('\n').forEach((line, i) => {
      const at = `${path.relative(ux.files.ONE, f)}:${i + 1}`;
      if (/\b(DN|DK)\./.test(line)) out.push(`${at} uses ${line.match(/\b(DN|DK)\./)[0]} (renamed DuntonData. / DuntonKit.)`);
      const priv = line.match(/\bFrame\.|\bDunton\.(settings|router)\b|\bDuntonData\b/); // views use ctx (API.md § 4)
      if (priv) out.push(`${at} uses private core ${priv[0]} (use ctx)`);
    });
  }
  return out;
}
// Shared files are named <author>.<cluster or view name>.<ext> (API.md § 1): fable.glance.js, opus.splits.css.
// A bare <author>.* or <letter>.* collides when one author works in eight clusters at once.
function lintSharedNames() {
  const dir = path.join(ux.files.ONE, 'views/_shared');
  if (!fs.existsSync(dir)) return [];
  const facts = fs.readFileSync(path.join(ux.files.ONE, 'core/views.js'), 'utf8');
  const views = new Set([...[...facts.matchAll(/"id": "\d+[a-z]?-([a-z0-9-]+)"/g)].map(m => m[1]), ...[...facts.matchAll(/"cluster": "([a-z0-9-]+)"/g)].map(m => m[1]),
    ...fs.readdirSync(path.join(ux.files.ONE, 'views'), { withFileTypes: true }).filter(d => d.isDirectory() && d.name !== '_shared').map(d => d.name)]);
  return fs.readdirSync(dir).filter(f => !/^\./.test(f)).flatMap(f => {
    const m = f.match(/^(fable|opus|astra)\.([a-z0-9-]+)\.[a-z.]+$/);
    if (!m) return [`views/_shared/${f}: name it <author>.<cluster or view name>.<ext> (fable, opus or astra; e.g. fable.glance.js)`];
    return views.has(m[2]) ? [] : [`views/_shared/${f}: "${m[2]}" is not a cluster or a view name (${[...views].slice(0, 6).join(', ')}, …)`];
  });
}

// Anchor names a view uses: shell.anchor('x'), place(el, { from: 'x' }), { under: 'x' }. The table is core/frame.js's own ANCHORS.
const ANCHORS = Function(`return ${fs.readFileSync(path.join(ux.files.ONE, 'core/frame.js'), 'utf8').match(/const ANCHORS = (\{[\s\S]*?\});/)[1]}`)();
const CONDITIONAL_ANCHORS = new Set(['lease', 'health']);
function anchorsUsed(v) {
  const files = [v.file, ...(v.shared ?? []).map(f => `views/_shared/${f}`)].filter(Boolean).map(f => path.join(ux.files.ONE, f)).filter(f => fs.existsSync(f) && fs.statSync(f).isFile());
  const names = new Set(files.flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/(?:anchor\(|\bfrom:\s*|\bunder:\s*)['"]([a-z-]+)['"]/g)].map(m => m[1])));
  return [...names].filter(n => ANCHORS[n] && !CONDITIONAL_ANCHORS.has(n));
}
// Runs in the page: what the person cannot see or reach.
function cutOff() {
  const ACTION = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=menuitem], [role=menuitemradio], [role=menuitemcheckbox], [role=option], [role=link], [role=checkbox], [role=radio], [tabindex="0"]';
  const sel = el => { const out = []; for (let e = el; e && e.tagName && out.length < 3; e = e.parentElement) { let t = e.tagName.toLowerCase(); if (e.classList?.[0]) t += `.${e.classList[0]}`; out.unshift(t); } return out.join(' > '); };
  const name = el => (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  const out = [];
  const de = document.documentElement;
  if (de.scrollHeight - de.clientHeight > 1) out.push(`the document scrolls ${de.scrollHeight - de.clientHeight}px vertically`);
  const els = [...document.querySelectorAll('[data-view]')].flatMap(r => [...r.querySelectorAll(ACTION)]);
  for (const el of document.querySelectorAll('[data-surface="frame"] [data-setting]')) if (el.matches(ACTION)) els.push(el);
  for (const el of new Set(els)) {
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (el.closest('[inert], [aria-hidden="true"], [data-site], .dn-review, .dn-meter')) continue;
    let r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; // visually-hidden helpers
    let why = null;
    for (let a = el.parentElement; a && a !== document.body && !why; a = a.parentElement) {
      const s = getComputedStyle(a);
      const q = a.getBoundingClientRect();
      const clipsY = /hidden|clip/.test(s.overflowY), clipsX = /hidden|clip/.test(s.overflowX);
      if ((clipsY && (r.top < q.top - 1 || r.bottom > q.bottom + 1)) || (clipsX && (r.left < q.left - 1 || r.right > q.right + 1))) why = `cut off by ${sel(a)}`;
      else if (/auto|scroll/.test(s.overflowY + s.overflowX)) r = q; // the person can scroll to it; the scroller itself must be reachable
    }
    if (!why && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < -1 || r.left < -1)) why = 'outside the window';
    if (why) out.push(`"${name(el)}" (${sel(el)}) ${why}`);
  }
  return out;
}

(async () => {
  ux.files.write();
  let failed = 0;
  for (const l of lintOldGlobals()) { failed++; console.log(`OLD NAME ${l}`); }
  for (const l of lintSharedNames()) { failed++; console.log(`SHARED NAME ${l}`); }
  const browser = await ux.chromium.launch();
  const report = {};
  for (const size of ux.WIDTHS) {
    const s = await ux.open(browser, size);
    // The Settings page (core/settings-page.js, the router's 'settings') is not a registered variant: it is the target settings.core,
    // included in a run with no selection and chosen by --variants settings.core. It gets the same checks, in all four layouts.
    // Not applied there: the live-grant check (RUN_ONLY views only) and the Heft rows (per registered variant).
    const ids = [...only, ...onlyVariants], asked = ids.filter(x => x !== SETTINGS_ID && x !== 'settings');
    const sel = ids.length && !asked.length ? { list: [], unknown: [] } : ux.select(await ux.variants(s.page), asked.length ? ['--variants', asked.join(',')] : []);
    const list = [...sel.list, ...(!ids.length || asked.length < ids.length ? [SETTINGS] : [])];
    if (size === ux.WIDTHS[0]) {
      for (const n of await s.page.evaluate(() => Dunton.notices.filter(n => /refused|unknown setting|renamed/i.test(n)))) { failed++; console.log(`REFUSED ${n}`); }
      for (const v of sel.unknown) { failed++; console.log(`FAIL --views/--variants: no registered variant for ${v}`); }
    }
    for (const v of list) {
      const key = `${v.view}/${v.letter}`;
      const r = (report[key] ??= { errors: [], checks: 0 });
      await ux.fresh(s.page, ux.hashFor({ view: v.view, letter: v.hashLetter ?? v.letter, state: v.quietState, layout: v.layouts[0], width: size })); // no tabs left over from the last view
      for (const layout of v.layouts) for (const theme of THEMES) for (const state of v.states) {
        s.errors.length = 0;
        const at = `${state} ${layout} ${theme} ${size}`;
        await ux.route(s.page, ux.hashFor({ view: v.view, letter: v.hashLetter ?? v.letter, state, layout, theme, width: size, config: v.needsAI[state] ? 'heaviest' : undefined }));
        const o = await s.page.evaluate(() => {
          const els = [document.documentElement, document.body, document.querySelector('.dn-window'), ...document.querySelectorAll('.fr-top, .fr-tabs, .fr-side, .fr-onerow-tabs, .fr-band')].filter(Boolean);
          let worst = 0, where = '';
          for (const e of els) { const d = e.scrollWidth - e.clientWidth; if (d > worst) { worst = d; where = e.className || e.tagName; } }
          return { worst, where };
        });
        r.checks++;
        if (o.worst > 0) r.errors.push(`sideways overflow ${o.worst}px in ${o.where} · ${at}`);
        for (const c of await s.page.evaluate(cutOff)) r.errors.push(`${c} · ${at}`);
        if (theme === 'cream' && size === ux.WIDTHS[0]) {
          const lost = await s.page.evaluate(list => list.filter(a => ![...document.querySelectorAll(a.sel)].some(x => x.getClientRects().length && x.checkVisibility({ visibilityProperty: true }))).map(a => a.name), anchorsUsed(v).map(name => ({ name, sel: ANCHORS[name] })));
          for (const a of lost) r.errors.push(`ANCHOR "${a}" has no visible element in ${layout} · ${state}`);
        }
        for (const e of s.errors) r.errors.push(`${e} · ${at}`);
        // Synthesis §2.1: a person can always stop a send, from any tab. Move away while the grant is live: the bar, its buttons and the tab's mark stay.
        if (size === 1440 && theme === 'cream' && RUN_ONLY.has(v.view)) {
          const moved = await s.page.evaluate(() => {
            const read = () => { const l = document.querySelector('.fr-lease'); return l.hidden ? null : JSON.stringify([l.textContent.trim(), [...document.querySelectorAll('.fr-leased')].map(t => t.getAttribute('aria-label'))]); };
            const before = read(), away = [...document.querySelectorAll('.fr-tablist [role=tab]')].find(t => t.getAttribute('aria-selected') !== 'true' && !t.classList.contains('fr-leased') && !t.dataset.tab.includes(':v-'));
            if (!before || !away) return null;
            away.click(); return { before, after: read() };
          });
          if (moved && moved.after !== moved.before) r.errors.push(`moving to another tab changed the grant: ${moved.before} → ${moved.after} · ${at}`);
          if (moved) await ux.fresh(s.page, ux.hashFor({ view: v.view, letter: v.letter, state: v.quietState, layout, width: size }));
        }
        if (shots && size === 1440 && theme === 'cream' && (layout === 'strip' || state === v.quietState)) {
          fs.mkdirSync(shots, { recursive: true });
          await s.page.screenshot({ path: path.join(shots, `${v.view}.${v.letter}-${layout}-${state}.png`) });
        }
      }
    }
    await s.ctx.close();
  }
  await browser.close();
  let checks = 0, problems = 0;
  for (const [k, r] of Object.entries(report)) {
    checks += r.checks; problems += r.errors.length;
    if (r.errors.length) failed++;
    console.log(`${k}: checks=${r.checks} problems=${r.errors.length}${r.errors.length ? '\n  ' + [...new Set(r.errors)].slice(0, 8).join('\n  ') : ''}`);
  }
  console.log(`verify: ${checks} checks, ${problems} problems`);
  if (shots) {
    for (const k of Object.keys(report)) {
      const [view, letter] = k.split('/');
      const imgs = fs.readdirSync(shots).filter(f => f.startsWith(`${view}.${letter}-`) && f.endsWith('.png') && !f.includes('sheet')).sort().map(f => path.join(shots, f));
      try { execFileSync('montage', [...imgs, '-tile', '4x', '-geometry', '720x450+4+4', '-background', '#888', path.join(shots, `${view}.${letter}-sheet.png`)]); } catch { console.log(`no contact sheet for ${k} (ImageMagick montage missing?)`); }
    }
  }
  // Heft rows exist per registered variant; the Settings page has none, so a run for it alone skips this step.
  const heftIds = [...only, ...onlyVariants].filter(x => x !== SETTINGS_ID && x !== 'settings');
  if (!process.argv.includes('--no-heft') && (heftIds.length || ![...only, ...onlyVariants].length)) {
    try { execFileSync(process.execPath, [path.join(__dirname, '../../../scripts/ux/measure.cjs'), '--verify', ...(only.length ? ['--views', only.filter(x => x !== 'settings').join(',')] : []), ...(onlyVariants.length ? ['--variants', onlyVariants.filter(x => x !== SETTINGS_ID).join(',')] : [])], { stdio: 'inherit' }); }
    catch { failed++; console.log('Heft rows are missing or stale: run scripts/ux/measure.cjs'); }
  }
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
