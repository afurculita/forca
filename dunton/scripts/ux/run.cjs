// Shared Playwright helpers for verify, measure, reach and gone. NODE_PATH must reach @playwright/test.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { chromium } = require('@playwright/test');
const files = require('./files.cjs');

const INDEX = 'file://' + path.join(files.ONE, 'index.html');
const SIZES = { 1440: { width: 1440, height: 900 }, 960: { width: 960, height: 700 }, 1280: { width: 1280, height: 800 }, 1024: { width: 1024, height: 640 } };
const LAYOUTS = ['strip', 'vtabs', 'onerow', 'sidebar'];
const THEMES = ['cream', 'ink', 'paper'];
const DENSITIES = ['comfortable', 'compact'];
const CONFIGS = { default: {}, heaviest: { config: 'heaviest' } };
const WIDTHS = [1440, 960];

async function open(browser, size = 1440) {
  const ctx = await browser.newContext({ viewport: SIZES[size], deviceScaleFactor: 1, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  await page.goto(`${INDEX}#/02-frame/core?screenshot=on`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.DN_READY === true, null, { timeout: 15000 });
  return { ctx, page, errors, size };
}
// A measure never depends on timing: finite animations and transitions are finished (jumped to their end state) before
// anything reads the page; infinite ones (a spinner) keep running and are read as they are (synthesis §2a).
async function settle(page) {
  await page.evaluate(() => new Promise(done => {
    let pass = 0;
    const step = () => {
      const live = document.getAnimations().filter(a => { const t = a.effect?.getComputedTiming?.(); return t && Number.isFinite(t.endTime) && a.playState !== 'finished'; });
      for (const a of live) { try { a.finish(); } catch { /* an animation that cannot finish (no end) is left as it is */ } }
      if (live.length && ++pass < 4) requestAnimationFrame(step); else requestAnimationFrame(() => requestAnimationFrame(done));
    };
    step();
  }));
}
// Route to a hash and wait until the router has rendered it and fonts and layout settled.
async function route(page, hash) {
  const before = await page.evaluate(() => window.DN_RENDERS ?? 0);
  await page.evaluate(h => { if (location.hash === h) Dunton.router.render(); else location.hash = h; }, hash);
  await page.waitForFunction(b => (window.DN_RENDERS ?? 0) > b && window.DN_READY === true, before, { timeout: 15000 });
  await page.waitForTimeout(60);
  await settle(page);
}
// A full reload, so a measurement never inherits tabs or settings from the view measured before it.
let nonce = 0;
// One retry on a load timeout: this Mac is shared with other agents, and a load under heavy CPU can pass 15 s (a page
// that is broken times out twice and still fails the run).
async function fresh(page, hash, retry = true) {
  try {
    await page.goto(`${INDEX}?r=${nonce++}${hash}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.DN_READY === true, null, { timeout: 15000 });
  } catch (e) { if (!retry || e.name !== 'TimeoutError') throw e; return fresh(page, hash, false); }
  await page.waitForTimeout(80);
  await settle(page);
}
// The link for one checkpoint. ai: 'off' | 'answers' | 'acts' | 'answers,acts'.
const hashFor = ({ view, letter, state, layout, theme = 'cream', width = 1440, density, config, extra = {} }) => {
  const q = new URLSearchParams({ state, layout, theme, width: String(width), screenshot: 'on', ...(density === 'compact' ? { density } : {}), ...(CONFIGS[config] ?? {}), ...extra });
  return `#/${view}/${letter}?${q.toString().replace(/%2C/g, ',')}`;
};
async function variants(page) {
  return page.evaluate(() => [...Dunton.variants.values()].map(v => ({ view: v.id, letter: v.variant, file: v.file, states: v.states.map(s => s.id), needsAI: Object.fromEntries(v.states.filter(s => s.needsAI || Dunton.FEATURE_VIEWS[v.id]).map(s => [s.id, s.needsAI ?? Dunton.aiFeatures[Dunton.FEATURE_VIEWS[v.id]].group])), quietState: v.quietState, taskState: v.taskState, layouts: v.layouts, settings: v.settings ?? [], notOffered: v.notOffered ?? {}, shared: v.shared ?? null, cluster: v.cluster, name: v.name })));
}
// Which variants a run covers. --views takes view ids or single variants (03-home, 17-workbench/c, 03-home.e);
// --variants takes single variants (03-home.e,03-home.f). Both may be given; nothing given = every variant.
// Returns { list, unknown, wanted } — wanted(view, letter) answers for moments and rows that name a variant.
function select(known, argv = process.argv.slice(2)) {
  const val = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] ?? '' : ''; };
  const ids = [...val('--views').split(','), ...val('--variants').split(',')].map(x => x.trim()).filter(Boolean);
  if (!ids.length) return { list: known, unknown: [], wanted: () => true, ids };
  const want = ids.map(id => { const m = id.match(/^(.+?)[/.]([a-i]|core)$/); return m ? { id, view: m[1], letter: m[2] } : { id, view: id, letter: null }; });
  const wanted = (view, letter) => want.some(w => w.view === view && (!w.letter || w.letter === letter));
  return { list: known.filter(v => wanted(v.view, v.letter)), unknown: want.filter(w => !known.some(v => v.view === w.view && (!w.letter || v.letter === w.letter))).map(w => w.id), wanted, ids };
}
// Every checkpoint a variant must have a current Heft row for (synthesis §2a: state × frame × width × theme × density × config).
function prescribed(v) {
  const out = [];
  for (const state of v.states) for (const layout of v.layouts) for (const width of WIDTHS) for (const theme of THEMES) for (const density of DENSITIES) for (const config of Object.keys(CONFIGS)) {
    if (v.needsAI[state] && config === 'default') continue; // a state that needs AI is measured with it on
    out.push({ state, layout, width, theme, density, config });
  }
  return out;
}
const keyOf = r => `${r.state}|${r.layout}|${r.width}|${r.theme}|${r.density}|${r.config}`;
// What a measurement depends on: the core (frame, router, settings, kit, heft-core, replica references) and the module
// that registered the variant, with its .css and .paths.js, plus the views/_shared files it loads: the author's files for
// this view and its cluster (<author>.<view name>.* and <author>.<cluster>.*, e.g. opus.switcher.js for 10-switcher,
// fable.glance.js for the glance cluster; API.md § 1). A variant that also uses another shared file lists it in
// `shared: ['opus.workbench.js']`. So an edit to another lane's shared file no longer stales this variant's rows.
const walk = dir => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)])) : []);
function coreHash() {
  const list = [...walk(path.join(files.ONE, 'core')).filter(f => /\.(js|css)$/.test(f) && !f.endsWith('files.js')), ...walk(path.join(files.RD, 'kit')).filter(f => /\.(js|css|json)$/.test(f)), path.join(__dirname, 'heft-core.js'), path.join(__dirname, 'calib/references.js')].sort();
  const h = crypto.createHash('sha1'); for (const f of list) h.update(fs.readFileSync(f)); return h.digest('hex').slice(0, 12);
}
const LETTERS = { fable: 'abc', opus: 'def', astra: 'ghi' };
// fileHash = core hash + the variant's own files (ownHash). measure.cjs and its --verify (run by verify.cjs) both call
// this one function; rows also keep coreHash and ownHash so a stale row can say what changed.
const ownHash = v => fileHash(v, '');
function fileHash(v, core = coreHash()) {
  const h = crypto.createHash('sha1'); h.update(core);
  if ((v.letter !== 'core' || v.look) && v.file) { // a frame look (measure.cjs --looks) hashes its own module
    const base = path.join(files.ONE, v.file).replace(/\.js$/, '');
    for (const f of [`${base}.js`, `${base}.css`, `${base}.paths.js`]) if (fs.existsSync(f)) h.update(fs.readFileSync(f));
    const author = Object.keys(LETTERS).find(a => LETTERS[a].includes(v.letter));
    const folder = v.file.match(/(?:^|\/)views\/([^/]+)\//)?.[1]; // views/glance/30-window-glance.a.js → glance
    const own = [v.view.replace(/^\d+[a-z]?-/, ''), v.cluster, folder].filter(Boolean).map(n => `${author}.${n}.`); // 10-switcher → switcher
    const extra = new Set(Array.isArray(v.shared) ? v.shared : []);
    for (const f of walk(path.join(files.ONE, 'views/_shared')).sort()) {
      const b = path.basename(f);
      if (own.some(o => b.startsWith(o)) || extra.has(b)) h.update(fs.readFileSync(f));
    }
  }
  return h.digest('hex').slice(0, 12);
}
async function pool(items, n, fn) { // run fn over items with n workers
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async (_, w) => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], w); } }));
  return out;
}
module.exports = { chromium, open, route, fresh, settle, hashFor, variants, select, prescribed, keyOf, coreHash, fileHash, ownHash, pool, INDEX, SIZES, LAYOUTS, THEMES, DENSITIES, CONFIGS, WIDTHS, files };
