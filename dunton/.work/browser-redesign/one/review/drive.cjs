// Cold find driver (synthesis §2b). The reviewer sees the moment's sentence, never its path, and acts by visible label.
//   node drive.cjs --moments 06-threads/a
//   node drive.cjs 06-threads/a open [--layout strip] [--width 1440] [--config heaviest] [--out <dir>] "click:Undo" \
//                  [--tabset month3] "rclick:KYC vendor comparison" "hover:Studio" "key:Meta+K" "type:vertical tabs" "focus:Undo"
// --tabset day1|month3|one|empty sets the starting tabs (month3 = 40 tabs).
// `focus:Label` tabs until the label has focus and prints the Tab stops. `--diff` prints only what the steps changed.
// Each run replays its steps from a fresh page, then prints the accessibility snapshot and writes one screenshot.
// A label that is not on screen stops the run and prints the snapshot: that is a wrong turn, record it.
// Run from the repo root with NODE_PATH reaching @playwright/test.
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const ux = require('../../../../scripts/ux/run.cjs');

const argv = process.argv.slice(2);
const val = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] ?? d : d; };
const has = k => argv.includes(k);
const ROLES = ['button', 'link', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'tab', 'radio', 'checkbox', 'switch', 'option', 'treeitem', 'textbox', 'combobox'];
// A control named by the label wins over the label's own text, so a click reaches the switch and not the words beside it.
const byLabel = async (page, name) => {
  for (const role of ROLES) {
    const control = page.getByRole(role, { name }).first();
    if (await control.count()) return control;
  }
  return page.getByText(name).first();
};
const ONE = path.resolve(__dirname, '..');

// Moments of one variant, read from its .paths.js with the path and keys left out.
function moments(file, view, letter) {
  const found = [];
  const pathsFile = path.join(ONE, file.replace(/\.js$/, '.paths.js'));
  if (!fs.existsSync(pathsFile)) return found;
  const sandbox = { Dunton: { paths: (v, l, rows) => { if (v === view && l === letter) found.push(rows); } } };
  vm.runInNewContext(fs.readFileSync(pathsFile, 'utf8'), sandbox);
  return found.flatMap(rows => Object.entries(rows).flatMap(([setting, list]) => list.map(m => ({ setting, ...m }))));
}

(async () => {
  const browser = await ux.chromium.launch();
  try {
    const width = Number(val('--width', '1440'));
    const { page } = await ux.open(browser, width);
    const known = await ux.variants(page);
    const target = has('--moments') ? val('--moments', '') : argv.find(a => /^[^-].*[/.][a-i]$/.test(a));
    const m = target?.match(/^(.+?)[/.]([a-i])$/);
    const v = m && known.find(x => x.view === m[1] && x.letter === m[2]);
    if (!v) throw new Error(`unknown variant "${target ?? ''}"`);
    if (has('--moments')) {
      const list = moments(v.file, v.view, v.letter);
      if (!list.length) process.stdout.write(`${target} owns no settings moments: no Cold find here.\n`);
      for (const x of list) {
        process.stdout.write(`${x.setting}/${x.id}${x.primaryMoment ? ' (primary)' : ''} · state ${x.state} · ${x.layout ?? 'any'} · ${x.config ?? 'default'} · declared steps ${x.path?.length ?? '?'} · "${x.doing}"\n`);
      }
      return;
    }
    const rest = argv.slice(argv.indexOf(target) + 1);
    const state = rest[0];
    if (!v.states.includes(state)) throw new Error(`"${state}" is not a state of ${target}: ${v.states.join(', ')}`);
    const steps = rest.slice(1).filter(a => /^(click|rclick|hover|key|type|focus):/.test(a));
    const layout = val('--layout', 'strip');
    const config = v.needsAI[state] ? 'heaviest' : val('--config', 'default');
    await ux.fresh(page, ux.hashFor({ view: v.view, letter: v.letter, state, layout, width, config, extra: val('--tabset', '') ? { tabSet: val('--tabset', '') } : {} }));
    const before = new Set((await page.locator('body').ariaSnapshot()).split('\n'));
    const focused = () => page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return 'nothing (the page)';
      const name = el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 60) ?? '';
      return `${el.getAttribute('role') ?? el.tagName.toLowerCase()} "${name}"`;
    });
    for (const step of steps) {
      const [, verb, arg] = step.match(/^(\w+):(.*)$/s);
      try {
        if (verb === 'focus') { // Tab until the label has focus; prints the Tab stops a keyboard user pays
          let stops = 0;
          while (stops < 40 && !(await focused()).includes(arg)) { await page.keyboard.press('Tab'); stops++; }
          process.stdout.write(`${(await focused()).includes(arg) ? `Tab stops to "${arg}": ${stops}` : `NOT REACHED by Tab in ${stops} stops: "${arg}"`}\n`);
        } else if (verb === 'key') await page.keyboard.press(arg);
        else if (verb === 'type') await page.keyboard.type(arg);
        else if (verb === 'hover') await (await byLabel(page, arg)).hover({ timeout: 3000 });
        else await (await byLabel(page, arg)).click({ timeout: 3000, button: verb === 'rclick' ? 'right' : 'left' });
      } catch {
        process.stdout.write(`NOT FOUND: ${step}\n`);
        break;
      }
      await page.waitForTimeout(120);
      await ux.settle(page);
    }
    const out = path.resolve(val('--out', path.join(__dirname, 'shots')));
    fs.mkdirSync(out, { recursive: true });
    const file = path.join(out, `drive.${v.view}.${v.letter}.${Date.now()}.png`);
    await page.screenshot({ path: file });
    const snapshot = await page.locator('body').ariaSnapshot();
    // --diff prints only what the steps changed, so the tab strip is not repeated on every run.
    const shown = has('--diff') ? snapshot.split('\n').filter(line => !before.has(line)).join('\n') : snapshot;
    process.stdout.write(`${shown}\nFOCUS: ${await focused()}\n${file}\n`);
  } finally {
    await browser.close();
  }
})().catch(e => { process.stderr.write(`${e.message}\n`); process.exit(1); });
