// Reviewer screenshots for felt Heft and Cold find (synthesis §2a). Shows no measured number.
//   node shot.cjs --list 06-threads                       variants and states of a view
//   node shot.cjs --sheet 06-threads                      every variant of a view on one image, quiet and task, by letter
//   node shot.cjs --strip 06-threads/a                    one image: quiet, task, task at 960, squint; plus .aria.txt
//   node shot.cjs 06-threads/a [--states rest,main] [--layout strip] [--width 1440] [--config heaviest] [--grey]
//                 [--out <dir>] [--tabset month3]
//   node shot.cjs --picks review/final/picks.txt [--limit 8] --sheet-of 4 [--layout vtabs | --layouts all] [--states rest,main]
//                 [--tabset month3] [--width 1440] [--out <dir>]
//                 one browser for every pick (comma list in the file, or a comma list as the value); each pick's quiet state (or --states);
//                 tiles --sheet-of N shots per image (2 columns) -> sheet-<n>.png; --layouts all = strip,vtabs,onerow,sidebar of one state side by side.
// --tabset day1|month3|one|empty sets the starting tabs (month3 = 40 tabs); it works on every mode.
// Default states: the variant's quiet and task states. Writes <view>.<letter>.<state>.<frame>.<width>[.grey].png and,
// beside each normal shot, the accessibility snapshot as .aria.txt. --grey adds the squint shot (greyscale, 6 px blur).
// Run from the repo root with NODE_PATH reaching @playwright/test.
const path = require('path');
const fs = require('fs');
const ux = require('../../../../scripts/ux/run.cjs');

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] ?? d : d; };
const has = k => argv.includes(k);
const tabSetExtra = () => (val('--tabset', '') ? { tabSet: val('--tabset', '') } : {});

(async () => {
  const browser = await ux.chromium.launch();
  try {
    const width = Number(val('--width', '1440'));
    const { page } = await ux.open(browser, width);
    const known = await ux.variants(page);
    if (has('--list')) {
      const view = val('--list', '');
      for (const v of known.filter(x => !view || x.view === view)) {
        process.stdout.write(`${v.view}/${v.letter}  ${v.name ?? ''}  quiet=${v.quietState} task=${v.taskState}\n  states: ${v.states.join(', ')}\n`);
      }
      return;
    }
    if (has('--picks')) {
      const arg = val('--picks', ''), list = (fs.existsSync(arg) ? fs.readFileSync(arg, 'utf8') : arg).split(/[\s,]+/).filter(Boolean).slice(0, Number(val('--limit', '1000')));
      const layouts = val('--layouts', '') === 'all' ? ux.LAYOUTS : [val('--layout', 'strip')];
      const per = Number(val('--sheet-of', '4')), tabSet = val('--tabset', ''), extra = tabSet ? { tabSet } : {};
      const out = path.resolve(val('--out', path.join(__dirname, 'shots')));
      fs.mkdirSync(out, { recursive: true });
      const tiles = [];
      for (const pick of list) {
        const pm = pick.match(/^(.+?)[/.]([a-i])$/), v = pm && known.find(x => x.view === pm[1] && x.letter === pm[2]);
        if (!v) { process.stderr.write(`skip unknown pick "${pick}"\n`); continue; }
        for (const state of (val('--states', '') || v.quietState).split(',').filter(Boolean)) for (const layout of layouts) {
          if (!v.states.includes(state)) continue;
          let config = v.needsAI[state] ? 'heaviest' : 'default';
          await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state, layout, width, config, extra }));
          if (config !== 'heaviest' && (await page.locator('body').innerText()).includes('shows just a browser here')) {
            config = 'heaviest';
            await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state, layout, width, config, extra }));
          }
          tiles.push(`<figure><figcaption>${v.view}.${v.letter} · ${state} · ${layout}${config === 'heaviest' ? ' · features on' : ''}</figcaption><img src="data:image/png;base64,${(await page.screenshot()).toString('base64')}"></figure>`);
        }
      }
      for (let i = 0; i < tiles.length; i += per) {
        const sheet = await browser.newPage({ viewport: { width: 1540, height: 900 } });
        await sheet.setContent(`<style>body{margin:0;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#fff;font:600 18px system-ui}figure{margin:0}figcaption{padding:4px 0}img{width:100%;display:block;border:1px solid #999}</style>${tiles.slice(i, i + per).join('')}`, { waitUntil: 'load' });
        const file = path.join(out, `sheet-${i / per + 1}.png`);
        await sheet.screenshot({ path: file, fullPage: true });
        await sheet.close();
        process.stdout.write(`${file}\n`);
      }
      return;
    }
    if (has('--sheet')) {
      const view = val('--sheet', '');
      const list = known.filter(x => x.view === view && x.letter !== 'core');
      if (!list.length) throw new Error(`unknown view "${view}"`);
      const out = path.resolve(val('--out', path.join(__dirname, 'shots')));
      fs.mkdirSync(out, { recursive: true });
      for (const role of ['quietState', 'taskState']) {
        const tiles = [];
        for (const v of list) {
          if (!v[role]) continue;
          // Heaviest for every variant: the default config hides Project and AI features, and a view then draws only
          // its "just a browser" page, which says nothing about the design.
          await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state: v[role], layout: 'strip', width: 1440, config: 'heaviest', extra: tabSetExtra() }));
          const png = (await page.screenshot()).toString('base64');
          tiles.push(`<figure><figcaption>${v.letter} · ${v[role]}</figcaption><img src="data:image/png;base64,${png}"></figure>`);
        }
        const sheet = await browser.newPage({ viewport: { width: 1540, height: 900 } });
        await sheet.setContent(`<style>body{margin:0;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#fff;font:600 18px system-ui}figure{margin:0}figcaption{padding:4px 0}img{width:100%;display:block;border:1px solid #999}</style>${tiles.join('')}`, { waitUntil: 'load' });
        const file = path.join(out, `${view}.sheet.${role === 'quietState' ? 'quiet' : 'task'}.png`);
        await sheet.screenshot({ path: file, fullPage: true });
        await sheet.close();
        process.stdout.write(`${file}\n`);
      }
      return;
    }
    if (has('--strip')) {
      // One image per variant for felt review: quiet, task, task at 960, quiet greyscale and blurred. Words: the .aria.txt.
      const key = val('--strip', '');
      const sm = key.match(/^(.+?)[/.]([a-i])$/);
      const v = sm && known.find(x => x.view === sm[1] && x.letter === sm[2]);
      if (!v) throw new Error(`unknown variant "${key}"`);
      const out = path.resolve(val('--out', path.join(__dirname, 'shots')));
      fs.mkdirSync(out, { recursive: true });
      const small = await ux.open(browser, 960);
      const shoot = async (p, state, w) => {
        const hash = cfg => ux.hashFor({ view: v.view, letter: v.letter, state, layout: 'strip', width: w, config: cfg, extra: tabSetExtra() });
        let cfg = v.needsAI[state] ? 'heaviest' : 'default';
        await ux.fresh(p, hash(cfg));
        if (cfg !== 'heaviest' && (await p.locator('body').innerText()).includes('shows just a browser here')) {
          cfg = 'heaviest';
          await ux.fresh(p, hash(cfg));
        }
        return { cfg, png: (await p.screenshot()).toString('base64') };
      };
      const task = v.taskState ?? v.quietState;
      const tiles = [];
      const tile = (label, png) => tiles.push(`<figure><figcaption>${label}</figcaption><img src="data:image/png;base64,${png}"></figure>`);
      const quiet = await shoot(page, v.quietState, 1440);
      fs.writeFileSync(path.join(out, `${v.view}.${v.letter}.${v.quietState}.aria.txt`), await page.locator('body').ariaSnapshot());
      tile(`quiet · ${v.quietState}${quiet.cfg === 'heaviest' ? ' · features on' : ''}`, quiet.png);
      await page.addStyleTag({ content: 'html { filter: grayscale(1) blur(6px) !important; }' });
      const grey = (await page.screenshot()).toString('base64');
      const done = await shoot(page, task, 1440);
      fs.writeFileSync(path.join(out, `${v.view}.${v.letter}.${task}.aria.txt`), await page.locator('body').ariaSnapshot());
      tile(`task · ${task}${done.cfg === 'heaviest' ? ' · features on' : ''}`, done.png);
      tile(`task at 960 · ${task}`, (await shoot(small.page, task, 960)).png);
      tile('squint: quiet, greyscale, 6 px blur', grey);
      const sheet = await browser.newPage({ viewport: { width: 1540, height: 900 } });
      await sheet.setContent(`<style>body{margin:0;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#fff;font:600 18px system-ui}figure{margin:0}figcaption{padding:4px 0}img{width:100%;display:block;border:1px solid #999}</style>${tiles.join('')}`, { waitUntil: 'load' });
      const file = path.join(out, `${v.view}.${v.letter}.strip.png`);
      await sheet.screenshot({ path: file, fullPage: true });
      process.stdout.write(`${file}\n`);
      return;
    }
    const target = argv.find(a => /^[^-].*[/.][a-i]$/.test(a));
    const m = target?.match(/^(.+?)[/.]([a-i])$/);
    const v = m && known.find(x => x.view === m[1] && x.letter === m[2]);
    if (!v) throw new Error(`unknown variant "${target ?? ''}"; use --list <view>`);
    const states = (val('--states', '') || [v.quietState, v.taskState].filter(Boolean).join(',')).split(',').filter(Boolean);
    const layout = val('--layout', 'strip');
    const config = val('--config', 'default');
    const out = path.resolve(val('--out', path.join(__dirname, 'shots')));
    fs.mkdirSync(out, { recursive: true });
    for (const state of states) {
      if (!v.states.includes(state)) { process.stdout.write(`skip ${state}: not a state of ${v.view}/${v.letter}\n`); continue; }
      // A state that needs AI exists only with it on, so it is shown in the heaviest config, as measure does.
      let cfg = v.needsAI[state] ? 'heaviest' : config;
      await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state, layout, width, config: cfg, extra: tabSetExtra() }));
      // A view that needs Project features draws only its "just a browser" page in the default config.
      if (cfg !== 'heaviest' && (await page.locator('body').innerText()).includes('shows just a browser here')) {
        cfg = 'heaviest';
        await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state, layout, width, config: cfg, extra: tabSetExtra() }));
      }
      const base = path.join(out, `${v.view}.${v.letter}.${state}.${layout}.${width}${cfg === 'heaviest' ? '.heaviest' : ''}`);
      await page.screenshot({ path: `${base}.png` });
      fs.writeFileSync(`${base}.aria.txt`, await page.locator('body').ariaSnapshot());
      if (has('--grey')) {
        await page.addStyleTag({ content: 'html { filter: grayscale(1) blur(6px) !important; }' });
        await page.screenshot({ path: `${base}.grey.png` });
      }
      process.stdout.write(`${base}.png\n`);
    }
  } finally {
    await browser.close();
  }
})().catch(e => { process.stderr.write(`${e.message}\n`); process.exit(1); });
