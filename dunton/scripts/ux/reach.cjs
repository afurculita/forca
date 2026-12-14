// Reach replay (synthesis §2b). First it reconciles three lists, and any gap fails:
//   - every setting a variant declares (its `settings`) has a moment for that variant (core moments or its .paths.js);
//   - every variant of a row's owner view (settings.js `owners`) declares the row and has a moment for it;
//   - every moment names a registered view and variant.
// Then every moment is replayed in a fresh page, in each of its layouts ('any' = all four) at 1440 and 960:
//   pointer: every target visible and uncovered before it is clicked; afterwards the complete settings store differs from
//            before in exactly one place (this setting, this scope, this Profile/space/Project/site) and no other row's
//            effective value moved; Undo shows within 400 ms, puts the whole store back and returns focus.
//   keys:    the same change by keyboard alone ({ tabTo } presses Tab until the target has focus, 8 stops at most), the
//            same one-place difference, and an announcement.
//   in place: the control's menu or row shows ctx.settings.explain(id).source ("Same as Studio") → 1; otherwise .75.
//   backstop: Settings search and the palette each find the row by every one of its need phrases.
//   fallback: the row's Settings path really changes the value.
// Score = 30·Steps + 20·InPlace + 15·Words + 15·Cold + 10·Undo + 10·Backstop (Cold stays pending until a person runs it;
// a failed Cold caps the moment at 59). A moment's score is its worst run. Rows go to one/ledger/reach.jsonl.
//   NODE_PATH=…/node_modules node scripts/ux/reach.cjs [--views 03-home,07-command] [--quick]   (--quick: 1440 only)
const R = require('./run.cjs');
const ledger = require('./ledger.cjs');
const reach = require('./reach-core.js');

const argv = process.argv.slice(2);
const arg = n => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : null; };
// --views 03-home,17-workbench/c and --variants 03-home.e,03-home.f choose variants (run.cjs select).
const widths = argv.includes('--quick') ? [1440] : [1440, 960];
const run = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
const fresh = R.fresh;
// Banned words and their scoped exceptions (founder, R-1): kit/vocabulary.json is the one list.
const VOCAB = JSON.parse(require('fs').readFileSync(require('path').join(R.files.RD, 'kit/vocabulary.json'), 'utf8'));
const allowedFor = settingId => (VOCAB.exceptions ?? []).filter(e => e.settings?.includes(settingId)).map(e => e.word);
if (JSON.stringify([...reach.BANNED].sort()) !== JSON.stringify([...VOCAB.banned].sort())) { console.log('FAIL scripts/ux/reach-core.js BANNED differs from kit/vocabulary.json "banned"'); process.exitCode = 1; }

// The complete store (every row, scope and scope key) plus every row's effective value in the current context.
const snapshot = () => {
  const store = {};
  for (const [id, v] of Dunton.settings.dump()) { store[`${id}|browser|`] = v.browser; for (const sc of ['profile', 'space', 'project', 'site']) for (const [k, x] of Object.entries(v[sc] ?? {})) store[`${id}|${sc}|${k}`] = x; }
  const effective = {}; for (const r of Dunton.settings.rows()) if (r.target !== 'site') effective[r.id] = Dunton.settings.get(r.id);
  return { store, effective, context: Dunton.settings.context() };
};
const diff = (a, b) => Object.keys({ ...a, ...b }).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));

async function step(page, s) {
  if (s.key) { await page.keyboard.press(s.key); await page.waitForTimeout(60); return { ok: true }; }
  if (s.type) { await page.keyboard.type(s.type, { delay: 5 }); await page.waitForTimeout(120); return { ok: true }; }
  const sel = s.click ?? s.hover;
  if (reach.classSelector(sel)) return { ok: false, why: `class selector ${sel}: paths name what a person sees` };
  // A target that a just-typed search is still drawing gets up to 1 s to appear (R-06a-1); a missing one still fails.
  await page.waitForFunction(sel => DuntonReach.resolveAll(sel).some(el => el.getBoundingClientRect().width > 0), sel, { timeout: 1000 }).catch(() => {});
  const t = await page.evaluate(sel => {
    const all = DuntonReach.resolveAll(sel).filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    const el = all[0]; if (!el) return null;
    el.scrollIntoView?.({ block: 'nearest' });
    const r = el.getBoundingClientRect(); const x = r.left + Math.min(r.width / 2, 12), y = r.top + r.height / 2;
    const inView = x >= 0 && y >= 0 && x <= innerWidth && y <= innerHeight;
    const hit = document.elementFromPoint(x, y); const covered = !hit || !(el === hit || el.contains(hit) || hit.contains(el));
    const row = el.closest('[role=menu], [data-setting-row], [data-setting-entry], [role=dialog], [role=radiogroup], footer, li, p, label') ?? el.parentElement;
    return { x, y, inView, covered, many: all.length, name: DuntonReach.nameOf(el), rowText: (row?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 300) };
  }, sel);
  if (!t) { // say what the person could pick instead, so a wrong menu item name is fixed in one step
    const role = sel.match(/^role=([a-z]+)/)?.[1];
    const items = role ? await page.evaluate(r => [...document.querySelectorAll(r.startsWith('menuitem') ? '[role^=menuitem]' : `[role=${r}]`)].filter(e => e.getClientRects().length).map(e => `"${DuntonReach.nameOf(e)}"`).slice(0, 12).join(', '), role) : '';
    return { ok: false, why: `not visible: ${sel}${items ? ` (visible ${role}: ${items}; at ${await page.evaluate(() => location.hash.slice(0, 60))})` : ''}` };
  }
  if (!t.inView || t.covered) return { ok: false, why: `${t.inView ? 'covered' : 'off screen'}: ${sel}` };
  if (s.hover) await page.mouse.move(t.x, t.y); else await page.mouse.click(t.x, t.y, { button: s.button ?? 'left' });
  await page.waitForTimeout(90);
  return { ok: true, name: t.name, rowText: t.rowText, many: t.many };
}
async function replay(page, list) {
  let last = {};
  for (const s of list) { const r = await step(page, s); if (!r.ok) return r; last = r; }
  return { ok: true, ...last };
}
async function keys(page, list) {
  let stops = 0;
  for (const k of list) {
    if (typeof k === 'string') { await page.keyboard.press(k); await page.waitForTimeout(60); stops++; continue; }
    if (k.tabTo) {
      const at = () => page.evaluate(sel => { const el = DuntonReach.resolve(sel); return !!el && (document.activeElement === el || el.contains(document.activeElement)); }, k.tabTo);
      let n = 0;
      while (!(await at())) { // already there = 0 presses
        if (n === 8) return { ok: false, why: `Tab did not reach ${k.tabTo} in 8 stops`, stops };
        await page.keyboard.press('Tab'); await page.waitForTimeout(30); stops++; n++;
      }
    }
  }
  return { ok: true, stops };
}
const valueAt = (page, m) => page.evaluate(({ setting, expect }) => Dunton.settings.raw(setting, expect.scope, { site: expect.site }) ?? null, { setting: m.setting, expect: m.expect });
// Exactly one store key may change: this row (or the row it is an alias of), this scope, this scope's key.
const exemptKey = (row, m, ctx) => `${row.of ?? row.id}|${m.expect.scope}|${m.expect.scope === 'browser' ? '' : m.expect.scope === 'site' ? `${ctx.profile}|${m.expect.site}` : ctx[m.expect.scope]}`;
function checkChange(label, before, after, row, m, rowsById) {
  const fails = [];
  const key = exemptKey(row, m, before.context);
  const changed = diff(before.store, after.store);
  if (!changed.includes(key)) fails.push(`${label}: ${key} did not change`);
  const other = changed.filter(k => k !== key); if (other.length) fails.push(`${label}: other settings changed too (${other.join(', ')})`);
  const base = row.of ?? row.id;
  const moved = diff(before.effective, after.effective).filter(id => id !== base && rowsById[id]?.of !== base && !(rowsById[id]?.all ?? []).includes(base)); // a row worked out from this one (`all`) moves with it
  if (moved.length) fails.push(`${label}: effective values moved for ${moved.join(', ')}`);
  return fails;
}

async function oneRun(page, row, m, layout, w, rowsById) {
  const hash = R.hashFor({ view: m.view, letter: m.variant, state: m.state, layout, width: w, config: m.config });
  const res = { layout, w, fails: [] };
  await fresh(page, hash);
  const before = await page.evaluate(snapshot);
  const view0 = await page.evaluate(() => location.hash.split('?')[0]);
  // In place: the menu or row of the last control shows where the value comes from, read just before the last step.
  const path = m.path ?? [];
  const firstSteps = await replay(page, path.slice(0, -1));
  if (!firstSteps.ok) { res.fails.push(`pointer: ${firstSteps.why}`); return res; }
  const source = await page.evaluate(({ setting, expect }) => Dunton.settings.explain(setting, { scope: Dunton.settings.row(setting).of ? undefined : expect.scope, site: expect.site }).source, { setting: m.setting, expect: m.expect });
  const lastStep = await step(page, path[path.length - 1] ?? {});
  if (!lastStep.ok) { res.fails.push(`pointer: ${lastStep.why}`); return res; }
  if (lastStep.many > 1) res.fails.push(`pointer: ${lastStep.many} visible matches for the last target`);
  if ((await valueAt(page, m)) !== m.expect.value) res.fails.push(`pointer: ${m.setting} is not ${JSON.stringify(m.expect.value)} for ${m.expect.scope}`);
  const after = await page.evaluate(snapshot);
  res.fails.push(...checkChange('pointer', before, after, row, m, rowsById));
  const view1 = await page.evaluate(() => location.hash.split('?')[0]);
  const viaPalette = path.some(s => /^(Control|Meta)\+K$/.test(s.key ?? ''));
  res.inPlace = view1 !== view0 || view1.startsWith('#/settings') ? 0 : viaPalette ? 0.5 : (lastStep.rowText ?? '').includes(source) ? 1 : 0.75;
  const w0 = reach.wordsScore(lastStep.name, lastStep.rowText, row.need ?? [], { allowBanned: allowedFor(row.id) });
  res.words = w0.score; if (w0.bad.length) res.fails.push(`words: banned ${w0.bad.join(', ')} in "${lastStep.name}"`);
  // undo: shown within 400 ms, puts the whole store back, returns focus
  if (m.undo) {
    const first = m.undo[0]?.click;
    const shown = !first || await page.waitForFunction(sel => { const el = DuntonReach.resolve(sel); return !!el && el.getBoundingClientRect().height > 0; }, first, { timeout: 310 }).then(() => true, () => false); // + the 90 ms settle = 400
    if (!shown) res.fails.push('undo: not shown within 400 ms');
    const u = await replay(page, m.undo);
    await page.waitForTimeout(120);
    const back = await page.evaluate(snapshot);
    const left = diff(before.store, back.store), moved = diff(before.effective, back.effective);
    const focus = await page.evaluate(() => !!document.activeElement && document.activeElement !== document.body);
    const restored = u.ok && !left.length && !moved.length;
    res.undo = shown && restored && focus ? 1 : 0;
    if (!u.ok) res.fails.push(`undo: ${u.why}`); else if (!restored) res.fails.push(`undo: not everything was put back (${[...left, ...moved].join(', ')})`); else if (!focus) res.fails.push('undo: focus lost');
  } else res.undo = 0;
  // keys
  const kl = Array.isArray(m.keys) ? m.keys : m.keys?.[layout] ?? m.keys?.default;
  if (kl) {
    await fresh(page, hash);
    const kb = await page.evaluate(snapshot);
    const k = await keys(page, kl);
    if (!k.ok) res.fails.push(`keys: ${k.why}`);
    else {
      if ((await valueAt(page, m)) !== m.expect.value) res.fails.push(`keys: ${m.setting} is not ${JSON.stringify(m.expect.value)} after ${k.stops} keys`);
      res.fails.push(...checkChange('keys', kb, await page.evaluate(snapshot), row, m, rowsById));
      if (!(await page.evaluate(() => !!document.querySelector('#dn-live')?.textContent.trim()))) res.fails.push('keys: nothing announced the change');
    }
    res.keyStops = k.stops;
  } else res.fails.push('keys: no keyboard path');
  return res;
}

async function backstop(page, row) { // Settings search and the palette must each find the row by every need phrase
  const phrases = row.need ?? [];
  if (!phrases.length) return { score: 0, missS: ['(no need phrases)'], missP: [] };
  const base = R.hashFor({ view: '02-frame', letter: 'core', state: 'rest', layout: 'strip', width: 1440, config: /^ai\./.test(row.id) ? 'heaviest' : undefined });
  const missS = [], missP = [];
  await fresh(page, base);
  await page.keyboard.press('Control+Comma'); await page.waitForTimeout(150);
  for (const q of phrases) {
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A'); await page.keyboard.press('Backspace'); await page.keyboard.type(q, { delay: 2 }); await page.waitForTimeout(120); // Control+A on Mac moves the caret (R-ux2-P3-3)
    if (!(await page.evaluate(id => { const el = document.querySelector(`[data-setting-row="${id}"]`); return !!el && el.getBoundingClientRect().height > 0; }, row.id))) missS.push(q);
  }
  for (const q of phrases) {
    await fresh(page, base);
    await page.keyboard.press('Control+K'); await page.waitForTimeout(150); await page.keyboard.type(q, { delay: 2 }); await page.waitForTimeout(180);
    if (!(await page.evaluate(id => { const el = document.querySelector(`[role=option][data-setting="${id}"]`); return !!el && el.getBoundingClientRect().height > 0; }, row.id))) missP.push(q);
  }
  const inSettings = !missS.length, inPalette = !missP.length;
  return { score: inSettings && inPalette ? 1 : inSettings || inPalette ? 0.5 : 0, inSettings, inPalette, missS, missP };
}
async function fallback(page, row) {
  if (!row.fallback?.path) return { ok: false, why: 'no Settings path' };
  for (const config of [undefined, 'heaviest']) {
    await fresh(page, R.hashFor({ view: '02-frame', letter: 'core', state: 'rest', layout: 'strip', width: 1440, config }));
    const before = await page.evaluate(snapshot);
    const r = await replay(page, row.fallback.path);
    if (!r.ok) { if (config) return { ok: false, why: r.why }; continue; }
    const after = await page.evaluate(snapshot);
    const changed = diff(before.store, after.store).filter(k => k.startsWith(`${row.of ?? row.id}|`));
    return changed.length ? { ok: true, config: config ?? 'default' } : { ok: false, why: `${row.id} did not change` };
  }
  return { ok: false, why: 'unreachable' };
}

(async () => {
  R.files.write();
  const browser = await R.chromium.launch();
  const pages = await Promise.all([0, 1, 2, 3].map(async () => { const { page, errors } = await R.open(browser, 1440); return { page, errors }; }));
  const { rows, moments, variants, refused } = await pages[0].page.evaluate(() => {
    const rows = Dunton.settings.rows().map(r => ({ id: r.id, of: r.of ?? null, all: r.all ?? null, owners: r.owners ?? [], scope: r.scope, target: r.target ?? null, need: r.need, fallback: r.fallback, hidden: !!r.hidden, inPlaceForbidden: !!r.inPlaceForbidden }));
    const ms = [];
    for (const r of Dunton.settings.rows()) for (const m of r.moments ?? []) ms.push({ ...m, setting: r.id });
    for (const list of Dunton.pathRegistry.values()) for (const m of list) ms.push(m);
    const variants = [...Dunton.variants.values()].map(v => ({ view: v.id, letter: v.variant, settings: v.settings ?? [], notOffered: v.notOffered ?? {} }));
    return { rows, moments: JSON.parse(JSON.stringify(ms)), variants, refused: Dunton.notices.filter(n => /refused/.test(n)) };
  });
  const byId = Object.fromEntries(rows.map(r => [r.id, r]));
  const gaps = [...refused];
  // 1. reconcile: declared settings ↔ moments ↔ owners ↔ registered variants
  const sel = R.select(variants);
  const only = sel.ids.length ? sel.ids : null;
  for (const v of sel.unknown) gaps.push(`--views/--variants: no registered variant for ${v}`);
  for (const m of moments) if (!variants.some(v => v.view === m.view && v.letter === m.variant)) gaps.push(`moment ${m.setting}/${m.id} names ${m.view}/${m.variant}, which is not registered`);
  for (const v of sel.list) {
    for (const sid of v.settings) if (!moments.some(m => m.setting === sid && m.view === v.view && m.variant === v.letter)) gaps.push(`${v.view}/${v.letter} declares ${sid} but has no moment for it (add it to its .paths.js)`);
    // A variant may leave an owned row unoffered with a reason (notOffered, API.md § 8; REQUESTS R-30): it has nothing
    // the row would change. The view still owns the row: at least one of its variants must offer it in place.
    for (const r of rows.filter(x => x.owners.includes(v.view))) if (!v.settings.includes(r.id) && !v.notOffered[r.id]) gaps.push(`${v.view}/${v.letter} owns the moment of need for ${r.id} (settings.js owners) but does not declare it (or list it in notOffered with a reason)`);
  }
  for (const r of rows) for (const view of r.owners) {
    const vs = variants.filter(v => v.view === view);
    if (vs.length && sel.list.some(v => v.view === view) && vs.every(v => v.notOffered[r.id])) gaps.push(`every variant of ${view} lists ${r.id} in notOffered: the owner view must offer it in at least one variant`);
  }
  const todo = moments.filter(m => sel.wanted(m.view, m.variant));
  if (!todo.length) gaps.push('nothing to replay');
  // 2. replay
  const jobs = todo.flatMap(m => (m.layout === 'any' || !m.layout ? R.LAYOUTS : [m.layout]).flatMap(f => widths.map(w => ({ m, f, w }))));
  const results = await R.pool(jobs, pages.length, async (j, wk) => {
    const { page } = pages[wk];
    await page.setViewportSize(R.SIZES[j.w]);
    return { ...j, r: await oneRun(page, byId[j.m.setting], j.m, j.f, j.w, byId) };
  });
  const back = {}, fb = {};
  // A hidden row (an AI feature switch inside Shape) gets its Settings path and Backstop checked when a moment names it (R-06a-1).
  for (const row of rows.filter(r => (!r.hidden || todo.some(m => m.setting === r.id)) && (!only || todo.some(m => m.setting === r.id)))) { back[row.id] = await backstop(pages[0].page, row); fb[row.id] = await fallback(pages[0].page, row); }
  const errs = pages.flatMap(p => p.errors);
  await browser.close();

  const out = [];
  for (const m of todo) {
    const rs = results.filter(x => x.m === m).map(x => x.r);
    const row = byId[m.setting];
    const worst = k => Math.min(...rs.map(r => r[k] ?? 0));
    const parts = { steps: reach.stepsScore(reach.steps(m.path ?? [])), inPlace: worst('inPlace'), words: worst('words'), cold: null, undo: worst('undo'), backstop: back[m.setting]?.score ?? 0 };
    // Only a moment that turns AI on is restricted (Words + Backstop, target 55). Turning it off in place is a normal moment.
    const inPlaceForbidden = !!(m.inPlaceForbidden || (row.inPlaceForbidden && m.expect?.value === true));
    const t = reach.total(parts, { inPlaceForbidden });
    const fails = [...new Set(rs.flatMap(r => r.fails.map(f => `${f} [${r.layout} ${r.w}]`)))];
    if (!fb[m.setting]?.ok) fails.push(`fallback: ${fb[m.setting]?.why}`);
    if (back[m.setting]?.score < 1) fails.push(`backstop: Settings misses ${JSON.stringify(back[m.setting].missS)} · palette misses ${JSON.stringify(back[m.setting].missP)}`);
    const best = t.pending ? t.value + reach.WEIGHTS.cold : t.value; // even if the Cold find passes
    if (m.primaryMoment && best < 80) fails.push(`target: primary moment at ${best} even with Cold passed (needs 80)`);
    else if (best < (inPlaceForbidden ? 55 : 60)) fails.push(`target: ${best} even with Cold passed (needs ${inPlaceForbidden ? 55 : 60})`);
    out.push({ at: ledger.stamp(), run, id: m.setting, moment: m.id, view: m.view, variant: m.variant, primaryMoment: !!m.primaryMoment, inPlaceForbidden, steps: reach.steps(m.path ?? []), parts, reach: t.label, value: t.value, pending: t.pending, keyStops: Math.max(...rs.map(r => r.keyStops ?? 0)), backstop: back[m.setting], fallback: fb[m.setting], runs: rs.length, ok: fails.length === 0, fails });
  }
  ledger.append('reach', out);
  ledger.writeLatest();
  for (const g of gaps) console.log(`GAP  ${g}`);
  for (const o of out) console.log(`${o.ok ? 'ok  ' : 'FAIL'} ${`${o.id}/${o.moment}`.padEnd(30)} ${`${o.view}/${o.variant}`.padEnd(16)} Reach ${o.reach.padEnd(12)} steps ${o.steps} keys ${o.keyStops} runs ${o.runs}${o.fails.length ? `\n       ${o.fails.slice(0, 6).join('\n       ')}` : ''}`);
  const uncovered = rows.filter(r => !r.hidden && !moments.some(m => m.setting === r.id));
  console.log(`rows waiting for their owner view to be built: ${uncovered.map(r => `${r.id} (${r.owners.join(', ')})`).join(', ') || 'none'}`);
  if (errs.length) console.log(`console errors: ${[...new Set(errs)].slice(0, 5).join(' | ')}`);
  console.log(`reach: ${out.filter(o => o.ok).length}/${out.length} moments pass · ${gaps.length} gaps`);
  process.exit(out.every(o => o.ok) && !gaps.length && !errs.length && !process.exitCode ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
