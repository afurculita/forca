// Dunton Browser prototype check. From the repo root:
//   NODE_PATH=$PWD/node_modules node apps/dunton/.work/browser-redesign/verify.cjs <outDir> <page.html>...
// Per page: 1440x900 in Cream, Ink and Paper; 960x700 (the narrowest supported window) in Cream; and one
// Cream 1440x900 shot per extra state the page registers with Proto.states (up to 8).
// Shots: <name>-cream.png, <name>-ink.png, <name>-paper.png, <name>-narrow.png, <name>-s-<state>.png.
// Reports JS/console errors and sideways overflow (content wider than the window, even if clipped).
// Writes <outDir>/report.json and prints a one-line summary per page.
const { chromium } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');

// One image per file holding every shot (Cream, narrow, Ink, Paper, then states), so a reviewer opens one image
// instead of a dozen. Needs ImageMagick `montage`; skipped quietly if it is missing.
function contactSheet(out, name, shots) {
  try {
    execFileSync('montage', [...shots.map(s => `${out}/${s}`), '-tile', '3x', '-geometry', '720x450+4+4', '-background', '#888', `${out}/${name}-sheet.png`]);
  } catch {}
}
const [, , out, ...pages] = process.argv;
fs.mkdirSync(out, { recursive: true });

const SHOTS = [
  ['cream', { width: 1440, height: 900 }, 'cream'],
  ['ink', { width: 1440, height: 900 }, 'ink'],
  ['paper', { width: 1440, height: 900 }, 'paper'],
  ['narrow', { width: 960, height: 700 }, 'cream'],
];

(async () => {
  const browser = await chromium.launch();
  const report = {};
  for (const page of pages) {
    const name = path.basename(page, '.html');
    const r = (report[name] = { errors: [], overflow: {}, states: [] });
    const base = 'file://' + path.resolve(page);
    const open = async (vp, query, label) => {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      p.on('pageerror', e => r.errors.push(`${label}: ${e.message}`));
      p.on('console', m => { if (m.type() === 'error') r.errors.push(`${label} console: ${m.text()}`); });
      await p.goto(`${base}?shot=1&${query}`, { waitUntil: 'load' });
      await p.waitForTimeout(1200);
      return { ctx, p };
    };
    for (const [label, vp, theme] of SHOTS) {
      const { ctx, p } = await open(vp, `theme=${theme}`, label);
      r.overflow[label] = await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth);
      await p.screenshot({ path: `${out}/${name}-${label}.png` });
      if (label === 'cream') r.states = await p.evaluate(() => window.PROTO_STATES ?? []);
      await ctx.close();
    }
    for (const state of r.states.slice(1)) {
      const { ctx, p } = await open({ width: 1440, height: 900 }, `theme=cream&state=${encodeURIComponent(state)}`, `state ${state}`);
      await p.screenshot({ path: `${out}/${name}-s-${state}.png` });
      await ctx.close();
    }
    contactSheet(out, name, [
      ...['cream', 'narrow', 'ink', 'paper'].map(l => `${name}-${l}.png`),
      ...r.states.slice(1).map(s => `${name}-s-${s}.png`),
    ]);
  }
  await browser.close();
  fs.writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
  for (const [k, v] of Object.entries(report)) {
    const worst = Math.max(...Object.values(v.overflow));
    console.log(`${k}: errors=${v.errors.length} overflowMax=${worst}px states=${v.states.length}${v.errors.length ? ' · ' + v.errors.slice(0, 3).join(' | ') : ''}`);
  }
})();
