// Heft measurement → ledger. From the repo root, NODE_PATH=/Users/afurculita/Developer/workspace/node_modules:
//   node scripts/ux/measure.cjs                     every variant × state × frame × 1440/960 × Cream/Ink/Paper × comfortable/compact × default/heaviest
//   node scripts/ux/measure.cjs --views 03-home     only these views (unknown ids fail); a view/letter pair re-measures one
//                                                   variant (--views 17-workbench/c); the ledger keeps the other letters' rows
//   node scripts/ux/measure.cjs --variants 03-home.e,03-home.f   only these variants (same as --views 03-home/e,03-home/f)
//   node scripts/ux/measure.cjs --looks [ids]       each frame look (Dunton.frameLook) as 02-frame/core with frameLook=<id>,
//                                                   only the frames the look is built for; rows are 02-frame/look:<id>
//   node scripts/ux/measure.cjs ... --dry           print the checkpoints a run would measure, measure nothing
//   node scripts/ux/measure.cjs ... --states a,b    only these states (the ledger keeps the other states' rows)
//   node scripts/ux/measure.cjs ... --fresh         reload the page for every checkpoint (rules out state a view keeps between checkpoints)
//   node scripts/ux/measure.cjs --calib             measure the browser replicas and write scripts/ux/calib/references.js
//   node scripts/ux/measure.cjs --rest              the frame-at-rest check only (02-frame/core, one tab, vs the replicas)
//   node scripts/ux/measure.cjs --round1            measure the 48 round-1 originals (their own frame)
//   node scripts/ux/measure.cjs --tours             walk every tour; Typical = seconds-weighted mean window Heft
//   node scripts/ux/measure.cjs --verify            fail when any prescribed checkpoint has no row for the current files
// Exit code 1 when anything blocks (synthesis §2a "Blocks a merge"): a red at a quiet or task state on any surface or the
// assembled window, the window at rest above its replica + 5, nesting depth ≥ 3, text under 13 px (12 px metadata), or a
// measurement violation (an exemption the DOM does not prove, UI outside the window). Rows go to one/ledger/heft.jsonl.
const fs = require('fs');
const path = require('path');
const ux = require('./run.cjs');
const ledger = require('./ledger.cjs');
const heftCore = require('./heft-core.js');

const argv = process.argv.slice(2);
const has = k => argv.includes(k);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const V = heftCore.version;
const run = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
const CALIB = path.join(__dirname, 'calib');
const fail = msg => { console.log(`FAIL ${msg}`); process.exitCode = 1; };

const MEASURE = opts => { const m = DuntonHeft.measureWindow(document, { probeFocus: true, ...opts }); const pick = x => x && { kind: x.kind, slot: x.slot, measuredAsDialog: x.measuredAsDialog, raw: x.raw, heft: x.heft, band: x.band, text: x.text, top: x.top }; return { atRest: m.atRest, window: pick(m.window), frame: pick(m.frame), active: pick(m.active), surfaces: m.surfaces.map(pick), violations: m.violations, restRule: m.window?.restRule ?? null, reference: m.window?.reference ?? null }; };

async function calibrate(browser) {
  // Each replica is measured at both review widths: a 960 window is compared with a 960 replica, never a 1440 one.
  const shapes = { onerow: 'safari.html', strip: 'chrome.html', sidebar: 'arc.html', vtabs: 'edge.html?mode=vtabs' };
  const url = f => 'file://' + path.join(CALIB, f.split('?')[0]) + (f.includes('?') ? `?${f.split('?')[1]}` : '');
  const out = { byWidth: {}, measured: {}, at: ledger.stamp(), heftVersion: V };
  for (const w of ux.WIDTHS) {
    const ctx = await browser.newContext({ viewport: ux.SIZES[w], deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const at = { territory: {}, heft: {} };
    for (const [shape, f] of Object.entries(shapes)) { // pass 1: the chrome share of each shape is its territory low
      await page.goto(url(f), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
      at.territory[shape] = await page.evaluate(() => DuntonHeft.measureWindow(document, { atRest: true }).frame.raw.territory);
    }
    for (const [shape, f] of Object.entries(shapes)) { // pass 2: each replica scored against those lows
      await page.goto(url(f), { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200);
      const m = await page.evaluate(refs => { DuntonHeft.references = { territory: refs, heft: null }; const x = DuntonHeft.measureWindow(document, {}); return { heft: x.window.heft, raw: x.window.raw, parts: x.window.parts, violations: x.violations }; }, at.territory);
      // The text minimum is our product rule, not a fact about other browsers (Edge's tab labels are 12 px), so a replica
      // only fails on a measurement violation: an exemption its DOM does not prove.
      const bad = m.violations.filter(v => !/^(text|metadata) at /.test(v.rule));
      if (bad.length) fail(`replica ${f} at ${w}: ${bad.map(v => v.rule).join('; ')}`);
      out.measured[`${shape}@${w}`] = m; at.heft[shape] = m.heft;
    }
    if (errors.length) fail(`replica errors at ${w}: ${errors.join(' | ')}`);
    out.byWidth[w] = at;
    await ctx.close();
  }
  const refs = { territory: out.byWidth[1440].territory, heft: out.byWidth[1440].heft, byWidth: out.byWidth, at: out.at, heftVersion: V };
  fs.writeFileSync(path.join(CALIB, 'references.js'), `// Written by scripts/ux/measure.cjs --calib on ${out.at}. Do not edit by hand.\n// Per width: territory = the replica's chrome share (the frame-at-rest low); heft = the replica's window Heft at rest.\nDuntonHeft.references = ${JSON.stringify(refs)};\n`);
  fs.writeFileSync(path.join(CALIB, 'references.json'), JSON.stringify(out, null, 1));
  ledger.append('heft', Object.entries(out.measured).map(([k, m]) => { const [shape, w] = k.split('@'); return { at: out.at, run, heftVersion: V, calib: true, view: `calib/${shapes[shape]}`, shape, width: +w, heft: m.heft, raw: m.raw, parts: m.parts }; }));
  for (const [k, m] of Object.entries(out.measured)) { const [s] = k.split('@'); console.log(`calib ${k.padEnd(13)} ${shapes[s].padEnd(20)} Heft ${String(m.heft).padStart(5)}  territory ${m.raw.territory}  controls ${m.raw.controls}  words ${m.raw.words}  signals ${m.raw.signals}`); }
}

async function round1(browser) {
  const list = ux.files.list().round1;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const rows = [];
  for (const f of list) {
    await page.goto('file://' + path.join(ux.files.RD, f) + '?shot=1&theme=cream', { waitUntil: 'load' });
    await page.waitForTimeout(1200);
    await page.addScriptTag({ path: path.join(__dirname, 'heft-core.js') });
    const m = await page.evaluate(() => DuntonHeft.measureWindow(document, {}).window);
    rows.push({ at: ledger.stamp(), run, heftVersion: V, legacy: true, view: f, heft: m.heft, band: m.band, raw: m.raw });
  }
  await ctx.close();
  ledger.append('heft', rows);
  console.log(`round 1: ${rows.length} originals measured (window Heft, their own frame); median ${rows.map(r => r.heft).sort((a, b) => a - b)[rows.length >> 1]}`);
}

async function tours(browser) {
  const s = await ux.open(browser, 1440);
  const list = await s.page.evaluate(() => [...Dunton.tours.values()].map(t => ({ id: t.id, steps: t.steps })));
  let sum = 0, secs = 0; const rows = [];
  for (const t of list) {
    await ux.fresh(s.page, '#/02-frame/core?screenshot=on');
    for (const [i, st] of t.steps.entries()) {
      if (st.go) await ux.route(s.page, await s.page.evaluate(x => Dunton.router.build(x.go, x.variant ?? Dunton.router.letterFor(x.go) ?? '', { ...Dunton.router.params(), state: x.state, screenshot: 'on' }), st));
      else if (st.press) await s.page.keyboard.press(st.press);
      else if (st.click) await s.page.locator(st.click).first().click({ button: st.button === 'right' ? 'right' : 'left' });
      else if (st.mustSee && !(await s.page.locator(st.mustSee).count())) fail(`tour ${t.id} step ${i + 1}: ${st.mustSee} is not on screen`);
      await s.page.waitForTimeout(400);
      if (st.mustSee) continue; // a check, not a place where the person stays
      const m = await s.page.evaluate(MEASURE, {});
      const d = st.seconds ?? 3; sum += m.window.heft * d; secs += d;
      rows.push({ at: ledger.stamp(), run, heftVersion: V, tour: t.id, step: i + 1, view: 'tour', heft: m.window.heft, band: m.window.band, seconds: d });
    }
  }
  await s.ctx.close();
  ledger.append('heft', rows);
  return secs ? Math.round((sum / secs) * 10) / 10 : null;
}

// What blocks one row (its own surface, the window, text, violations); the rest rule is checked separately with one tab.
function blocksOf(r) {
  const out = [];
  if (r.role !== 'other') {
    for (const s of r.surfaces) if (s.band === 'red') out.push(`${s.kind} Heft ${s.heft} red`);
    if (r.windowBand === 'red') out.push(`window Heft ${r.window} red`);
    if (r.atRest && r.frameBand === 'red') out.push(`frame at rest ${r.frameHeft} red`);
  }
  if ((r.raw?.nesting ?? 0) >= 2) out.push(`nesting depth ${r.raw.nesting + 1} (box-in-box)`);
  for (const v of r.violations) out.push(`${v.rule} (${v.at})`);
  return out;
}
async function variantsMatrix(browser, list) {
  const core = ux.coreHash();
  const all = [];
  for (const w of ux.WIDTHS) {
    const pages = await Promise.all([0, 1, 2, 3].map(() => ux.open(browser, w)));
    const onlyStates = (arg('--states', '') || '').split(',').filter(Boolean);
    const jobs = list.flatMap(v => ux.prescribed(v).filter(k => k.width === w && (!onlyStates.length || onlyStates.includes(k.state))).map(k => ({ v, ...k })));
    const lastKey = [];
    const rows = await ux.pool(jobs, pages.length, async (j, wk) => {
      const p = pages[wk].page;
      const hash = ux.hashFor({ view: j.v.view, letter: j.v.letter, state: j.state, layout: j.layout, theme: j.theme, width: w, density: j.density, config: j.config, extra: j.v.look ? { frameLook: j.v.look } : {} });
      const key = `${j.v.view}/${j.v.look ?? j.v.letter}/${j.state}`; // a new view or state starts from a clean window, so order never matters
      if (lastKey[wk] !== key || has('--fresh')) { await ux.fresh(p, hash); lastKey[wk] = key; } else await ux.route(p, hash);
      const m = await p.evaluate(MEASURE, {});
      const top = m.active ?? m.window;
      const r = { at: ledger.stamp(), run, heftVersion: V, view: j.v.view, variant: j.v.look ? `look:${j.v.look}` : j.v.letter, file: j.v.file, state: j.state, role: j.state === j.v.quietState ? 'quiet' : j.state === j.v.taskState ? 'task' : 'other',
        layout: j.layout, width: w, theme: j.theme, density: j.density, config: j.config, surface: top.kind, fileHash: ux.fileHash(j.v, core), coreHash: core, ownHash: ux.ownHash(j.v),
        raw: top.raw, heft: top.heft, band: top.band, surfaces: m.surfaces.map(s => ({ kind: s.kind, heft: s.heft, band: s.band })), window: m.window.heft, windowBand: m.window.band,
        frameHeft: m.frame.heft, frameBand: m.frame.band, atRest: m.atRest, text: top.text, violations: m.violations, top: top.top, why: '', exception: null };
      r.blocks = [...new Set(blocksOf(r))];
      return r;
    });
    all.push(...rows);
    ledger.append('heft', rows); // after each width, so a crash in the second keeps the first
    await Promise.all(pages.map(p => p.ctx.close()));
  }
  return all;
}
// The frame at rest against its replica: same window sizes, one ordinary tab like the replicas, both configs.
async function restRule(browser, list) {
  const rows = [];
  for (const w of ux.WIDTHS) {
    const s = await ux.open(browser, w);
    for (const v of list) for (const layout of v.layouts) for (const config of Object.keys(ux.CONFIGS)) {
      await ux.fresh(s.page, ux.hashFor({ view: v.view, letter: v.letter, state: v.quietState, layout, width: w, config, extra: { tabSet: 'one' } }));
      const m = await s.page.evaluate(MEASURE, { compareWithReplica: true });
      if (!m.atRest) continue; // the quiet state shows a surface: the rule is about the bare window
      rows.push({ at: ledger.stamp(), run, heftVersion: V, check: 'rest-rule', view: v.view, variant: v.letter, layout, width: w, config, window: m.window.heft, reference: m.reference, result: m.restRule, fileHash: ux.fileHash(v) });
    }
    await s.ctx.close();
  }
  ledger.append('heft', rows);
  for (const r of rows) if (r.result === 'fail') fail(`${r.view}/${r.variant} ${r.layout} ${r.width} ${r.config}: window at rest ${r.window} > replica ${r.reference} + 5 (one tab)`);
  const fmt = f => rows.filter(r => r.layout === f && r.view === '02-frame').map(r => `${r.width}/${r.config === 'default' ? 'def' : 'heavy'} ${r.window} vs ${r.reference}`).join(', ');
  for (const f of ux.LAYOUTS) if (rows.some(r => r.layout === f)) console.log(`rest ${f.padEnd(7)} ${fmt(f)}`);
  return rows;
}

function verifyFresh(list) { // every prescribed checkpoint needs a row measured on the current files
  // One pass over the ledger, keeping only keys: heft.jsonl is far too large to hold (ledger.cjs lines()).
  const have = new Map(), rest = new Set(), newest = new Map();
  for (const r of ledger.rows('heft')) {
    if (r.legacy || r.calib || r.tour) continue;
    if (!r.check) newest.set(`${r.view}/${r.variant}`, { heftVersion: r.heftVersion, ownHash: r.ownHash, coreHash: r.coreHash });
    if (r.heftVersion !== V) continue;
    const k = `${r.view}/${r.variant}/${r.fileHash}`;
    if (r.check === 'rest-rule') rest.add(k);
    else if (!r.check) { if (!have.has(k)) have.set(k, new Set()); have.get(k).add(ux.keyOf(r)); }
  }
  const core = ux.coreHash();
  const why = v => { // what changed since this variant's newest row
    const last = newest.get(`${v.view}/${v.look ? `look:${v.look}` : v.letter}`);
    if (!last) return 'never measured';
    if (last.heftVersion !== V) return `last measured with Heft v${last.heftVersion}; scripts/ux/heft-core.js is v${V}`;
    if (!last.ownHash) return 'measured before rows kept their hash parts';
    const own = last.ownHash === ux.ownHash(v), coreSame = last.coreHash === core;
    return !coreSame && own ? 'core, kit or heft-core changed since it was measured (not your files)' : !own && coreSame ? 'your files changed since it was measured' : 'your files and the core both changed';
  };
  let bad = 0;
  for (const v of list) {
    const h = ux.fileHash(v, core);
    const k = `${v.view}/${v.letter}/${h}`;
    const got = have.get(k) ?? new Set();
    const missing = ux.prescribed(v).filter(c => !got.has(ux.keyOf(c)));
    if (missing.length) { bad++; console.log(`STALE ${v.view}/${v.letter}: ${missing.length} of ${ux.prescribed(v).length} checkpoints have no row for the current files: ${why(v)} (run measure.cjs --views ${v.view}/${v.letter})`); }
    else if (!rest.has(k) && v.view === '02-frame' && !v.look) { bad++; console.log(`STALE ${v.view}/${v.letter}: no rest-rule row for the current files`); }
  }
  if (!bad) console.log(`Every module has a current Heft row for all its checkpoints (${list.length} variants).`);
  return bad;
}

function summary(rows) {
  const by = {};
  for (const r of rows) (by[`${r.view}/${r.variant}`] ??= []).push(r);
  for (const [k, list] of Object.entries(by)) {
    const q = ux.LAYOUTS.map(f => list.find(r => r.role === 'quiet' && r.layout === f && r.width === 1440 && r.theme === 'cream' && r.density === 'comfortable' && r.config === 'default')).filter(Boolean);
    const req = list.filter(r => r.role !== 'other');
    const worst = req.reduce((a, r) => (r.window > a.window ? r : a), req[0]);
    console.log(`${k.padEnd(22)} quiet ${q.map(r => `${r.layout} ${r.heft} ${r.band}`).join(' · ')} | worst window ${worst?.window} (${worst?.state} ${worst?.layout} ${worst?.width} ${worst?.config})`);
  }
  const blocks = rows.filter(r => r.blocks.length).map(r => `${r.view}/${r.variant} ${r.state} ${r.layout} ${r.width} ${r.theme} ${r.density} ${r.config}: ${r.blocks.join('; ')}`);
  if (blocks.length) { fail(`${blocks.length} checkpoints block:`); for (const b of blocks.slice(0, 30)) console.log(`  ${b}`); if (blocks.length > 30) console.log(`  … ${blocks.length - 30} more`); }
}

(async () => {
  ux.files.write();
  const browser = await ux.chromium.launch();
  const probe = await ux.open(browser, 1440);
  const known = await ux.variants(probe.page);
  const refused = await probe.page.evaluate(() => Dunton.notices.filter(n => /refused/.test(n)));
  const lookDefs = await probe.page.evaluate(() => [...Dunton.treatments.values()].map(t => ({ id: t.id, layouts: t.layouts ?? null, file: t.file ?? null })));
  await probe.ctx.close();
  for (const n of refused) fail(n);
  const sel = ux.select(known, argv);
  if (sel.unknown.length) fail(`--views/--variants: no registered variant for ${sel.unknown.join(', ')}`);
  // --looks [ids]: a frame look is measured like a variant of 02-frame/core (REQUESTS R-10, Fable 02 looks).
  const lookIds = has('--looks') ? (arg('--looks', '') || '').split(',').filter(x => x && !x.startsWith('--')) : [];
  const frameCore = known.find(v => v.view === '02-frame' && v.letter === 'core');
  const unknownLooks = lookIds.filter(id => !lookDefs.some(t => t.id === id)); if (unknownLooks.length) fail(`--looks: no frame look ${unknownLooks.join(', ')}`);
  const looks = !has('--looks') || !frameCore ? [] : lookDefs.filter(t => !lookIds.length || lookIds.includes(t.id))
    .map(t => ({ ...frameCore, look: t.id, file: t.file, shared: [], layouts: frameCore.layouts.filter(f => !t.layouts || t.layouts.includes(f)) }));
  const looksOnly = has('--looks') && !sel.ids.length;
  const list = looksOnly ? looks : [...sel.list, ...looks];
  if (has('--dry')) { for (const v of list) console.log(`${v.view}/${v.look ? `look:${v.look}` : v.letter}: ${ux.prescribed(v).length} checkpoints · fileHash ${ux.fileHash(v)} · e.g. ${ux.hashFor({ view: v.view, letter: v.letter, state: v.quietState, layout: v.layouts[0], config: 'default', extra: v.look ? { frameLook: v.look } : {} })}`); await browser.close(); return; }
  if (has('--verify')) { await browser.close(); if (verifyFresh(list)) process.exitCode = 1; return; }
  let typical = null;
  if (has('--calib')) await calibrate(browser);
  if (has('--round1')) await round1(browser);
  if (!looksOnly && (has('--rest') || has('--all') || (!has('--calib') && !has('--round1') && !has('--tours')))) await restRule(browser, list.filter(v => !v.look));
  if (has('--all') || (!has('--calib') && !has('--round1') && !has('--tours') && !has('--rest'))) summary(await variantsMatrix(browser, list));
  if (has('--tours') || has('--all')) typical = await tours(browser);
  await browser.close();
  const out = ledger.writeLatest({ typical });
  console.log(`ledger: ${Object.keys(out.rows).length} variants · Typical ${out.typical ?? '—'} · Worst ${out.worst ?? '—'} · ${out.coverage}`);
})().catch(e => { console.error(e); process.exit(1); });
