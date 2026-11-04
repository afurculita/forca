// Ledger: append-only JSONL under .work/browser-redesign/one/ledger/ (heft, reach, felt) and the page-readable
// summary ledger/latest.js (no fetch() on file://). Nobody types a measured number: measure.cjs and reach.cjs write
// rows; people add felt scores and Cold find results here:
//   node scripts/ux/ledger.cjs felt 07-command/d main fable 3 "key footer; scope line"
//   node scripts/ux/ledger.cjs cold layout overflow 02-frame/core astra pass "found it in one right-click"
//   node scripts/ux/ledger.cjs latest | status      (status exits 1 while any variant is blocked)
const fs = require('fs');
const path = require('path');
const { ONE } = require('./files.cjs');

const DIR = path.join(ONE, 'ledger');
const file = n => path.join(DIR, `${n}.jsonl`);
// A ledger is read one line at a time, never as one string: heft.jsonl outgrew Node's largest string (about 537 MB) on
// 2026-10-30. Splitting on the newline byte keeps a multi-byte character whole across chunks. A last line with no newline
// is a row still being written by another process, so it waits for the next read.
function* lines(n) {
  if (!fs.existsSync(file(n))) return;
  const fd = fs.openSync(file(n), 'r'); const chunk = Buffer.allocUnsafe(1 << 20); let rest = Buffer.alloc(0);
  try {
    for (let got = fs.readSync(fd, chunk); got > 0; got = fs.readSync(fd, chunk)) {
      const buf = rest.length ? Buffer.concat([rest, chunk.subarray(0, got)]) : chunk.subarray(0, got);
      let from = 0;
      for (let nl = buf.indexOf(10, from); nl >= 0; nl = buf.indexOf(10, from)) { if (nl > from) yield buf.toString('utf8', from, nl); from = nl + 1; }
      rest = Buffer.from(buf.subarray(from));
    }
  } finally { fs.closeSync(fd); }
}
// The ledgers are history and are never rewritten. Rows from before 2026-11-04 call the layout `frame`, and two views named the layout
// step "frame"; each row is mapped here at read time, so old rows still count (setting ids: RENAMED in writeLatest).
const OLD_STATES = { '00-first-run': { frame: 'layout' }, '11-spaces': { frame: 'layout', 'frame-profile': 'layout-profile', 'frame-space': 'layout-space' } };
const upgrade = r => { if (r.layout === undefined && r.frame !== undefined) r.layout = r.frame; const to = OLD_STATES[r.view ?? r.key?.split('/')[0]]?.[r.state]; if (to) r.state = to; return r; };
function* rows(n) { for (const l of lines(n)) yield upgrade(JSON.parse(l)); }
const read = n => [...rows(n)]; // small ledgers only (reach, felt, cold); heft callers walk rows('heft') and keep what they need
const BATCH = 2000; // rows per write, so one run never builds one giant string either
function append(n, list) {
  fs.mkdirSync(DIR, { recursive: true });
  for (let i = 0; i < list.length; i += BATCH) fs.appendFileSync(file(n), list.slice(i, i + BATCH).map(r => JSON.stringify(r)).join('\n') + '\n');
}
const stamp = () => new Date().toISOString().slice(0, 16) + 'Z';

// latest.js: per variant the quiet-state Heft (Tab strip, 1440, Cream, comfortable, default config), the worst required
// checkpoint, the final band (measured and felt: the worse band wins), Reach per moment (a failed Cold find caps it at 59),
// and an acceptance status. Rows from an older heftVersion are kept in the files but never mixed into latest.js.
const heftCore = require('./heft-core.js');
const reachCore = require('./reach-core.js');
const BANDS = ['green', 'amber', 'red'];
const worse = (a, b) => (BANDS.indexOf(a) >= BANDS.indexOf(b) ? a : b);
const AUTHOR = { a: 'fable', b: 'fable', c: 'fable', d: 'opus', e: 'opus', f: 'opus', g: 'astra', h: 'astra', i: 'astra' };
// Felt (synthesis §2a): mean of two reviewers who did not build it; 1–2 green, 3 amber, 4–5 red; any single 5 is red;
// a gap of 2 or more needs a third look. Returns { band, needs } where needs says what review is missing.
function feltBand(scores) {
  const by = {}; for (const f of scores) by[f.reviewer] = f.score; // latest score per reviewer
  const v = Object.values(by);
  if (v.length < 2) return { band: null, needs: `${2 - v.length} felt review(s)` };
  if (v.length === 2 && Math.abs(v[0] - v[1]) >= 2) return { band: null, needs: 'a third felt look (gap ≥ 2)' };
  const mean = v.reduce((x, y) => x + y, 0) / v.length;
  return { band: v.includes(5) || mean >= 4 ? 'red' : mean >= 3 ? 'amber' : 'green', mean: Math.round(mean * 10) / 10, needs: null };
}
function writeLatest({ typical = null } = {}) {
  const V = heftCore.version;
  // The ledgers are history and are never rewritten; a setting renamed since keeps its rows through this map (2026-11-03).
  const RENAMED = { frame: 'layout', 'frame.profile': 'layout.profile', 'frame.space': 'layout.space' };
  const renamed = r => (RENAMED[r.id] ? { ...r, id: RENAMED[r.id] } : r);
  const reach = read('reach').map(renamed), felt = read('felt'), cold = read('cold').map(renamed);
  const prevPath = path.join(DIR, 'latest.js');
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(prevPath, 'utf8').replace(/^window\.DN_LEDGER = /, '').replace(/;\s*$/, '')); } catch {}
  // One pass over heft.jsonl. A variant's numbers come from the newest row of each checkpoint on its current files, so a
  // partial run (--states) updates only those checkpoints, and older files are dropped as the pass reaches them.
  const r1 = {};
  const seenRuns = new Set();
  const byKey = {};
  for (const r of rows('heft')) {
    if (r.legacy) { r1[r.view] = { heft: r.heft, band: r.band, heftVersion: r.heftVersion }; continue; }
    if (r.heftVersion !== V || r.calib || r.tour || r.check) continue;
    seenRuns.add(r.run);
    const key = `${r.view}/${r.variant}`;
    if (byKey[key]?.fileHash !== r.fileHash) byKey[key] = { fileHash: r.fileHash, rows: new Map() };
    byKey[key].rows.set(`${r.state}|${r.layout}|${r.width}|${r.theme}|${r.density}|${r.config}`, r);
  }
  const lastRun = [...seenRuns].pop();
  const latest = {};
  const rc = {};
  for (const r of reach) {
    const k = `${r.id}/${r.moment}/${r.view}/${r.variant}`;
    const c = cold.filter(x => x.id === r.id && x.moment === r.moment && x.key === `${r.view}/${r.variant}`).pop();
    const parts = { ...r.parts, cold: c ? (c.result === 'pass' ? 1 : 0) : null };
    const t = reachCore.total(parts, { inPlaceForbidden: !!r.inPlaceForbidden });
    rc[k] = { parts, label: t.label, value: t.value, pending: t.pending, ok: r.ok && !(c && c.result === 'fail'), primary: !!r.primaryMoment };
  }
  for (const [key, entry] of Object.entries(byKey)) {
    const cur = [...entry.rows.values()];
    const run = cur[cur.length - 1].run;
    const quiet = cur.find(r => r.role === 'quiet' && r.layout === 'strip' && r.width === 1440 && r.theme === 'cream' && r.density === 'comfortable' && r.config === 'default') ?? cur[0];
    const req = cur.filter(r => r.role === 'quiet' || r.role === 'task');
    const worst = Math.max(...(req.length ? req : cur).map(r => r.window));
    const measuredBand = req.reduce((b, r) => worse(r.band, b), 'green');
    const blocks = [...new Set(cur.flatMap(r => r.blocks ?? []))];
    const states = [...new Set(req.map(r => r.state))];
    const feltBy = Object.fromEntries(states.map(st => [st, feltBand(felt.filter(x => x.key === key && x.state === st && x.reviewer !== AUTHOR[key.split('/')[1]]))]));
    const feltWorst = Object.values(feltBy).reduce((b, f) => (f.band ? worse(f.band, b) : b), 'green');
    const band = worse(measuredBand, feltWorst);
    const moments = Object.entries(rc).filter(([k]) => k.endsWith(`/${key}`));
    const reachFails = moments.filter(([, m]) => !m.ok || (!m.pending && m.value < (m.primary ? 80 : 60))).map(([k]) => k.split('/').slice(0, 2).join('/'));
    const missing = [...Object.entries(feltBy).filter(([, f]) => f.needs).map(([st, f]) => `${st}: ${f.needs}`), ...moments.filter(([, m]) => m.pending).map(([k]) => `Cold find for ${k.split('/').slice(0, 2).join('/')}`)];
    const status = blocks.length || band === 'red' || reachFails.length ? 'blocked' : missing.length ? 'needs review' : 'accepted';
    const before = prev.rows?.[key];
    latest[key] = { heft: quiet.heft, window: quiet.window, worst, band, measuredBand, felt: feltBy, fileHash: quiet.fileHash, run,
      delta: before && before.run !== run ? Math.round((quiet.heft - before.heft) * 10) / 10 : before?.delta ?? 0, status, blocks, reachFails, missing };
  }
  const measured = new Set(Object.keys(latest).map(k => k.split('/')[0]));
  const pending = Object.values(rc).filter(x => x.pending).length;
  const worstAll = Object.values(latest).length ? Math.max(...Object.values(latest).map(r => r.worst)) : null;
  const out = { at: stamp(), heftVersion: V, run: lastRun ?? null, rows: latest, reach: rc, round1: r1, typical: typical ?? prev.typical ?? null, worst: worstAll, coverage: `${measured.size}/47 views checked · ${pending} moments pending` };
  fs.writeFileSync(prevPath, `window.DN_LEDGER = ${JSON.stringify(out)};\n`);
  return out;
}
module.exports = { read, rows, append, writeLatest, stamp, DIR };

if (require.main === module) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'felt') {
    const [key, state, reviewer, score, del = ''] = a;
    // `<model>-fresh` is a second instance of a model that did not build the variant (founder, 2026-10-29: with Astra
    // out, Fable work is reviewed by Opus and a fresh Fable); it counts as its own reviewer.
    if (!/^\S+\/\S+$/.test(key) || !/^(fable|opus|astra)(-fresh)?$/.test(reviewer) || !(+score >= 1 && +score <= 5)) { console.error('usage: ledger.cjs felt <view/letter> <state> <fable|opus|astra>[-fresh] <1-5> "<up to three things to delete>"'); process.exit(2); }
    if (AUTHOR[key.split('/')[1]] === reviewer) { console.error(`${reviewer} built ${key}; felt reviews come from the other two`); process.exit(2); }
    append('felt', [{ at: stamp(), key, state, reviewer, score: +score, delete: del }]);
  } else if (cmd === 'cold') {
    const [id, moment, key, reviewer, result, note = ''] = a;
    if (!['pass', 'fail'].includes(result)) { console.error('usage: ledger.cjs cold <setting> <moment> <view/letter> <reviewer> pass|fail "<note>"'); process.exit(2); }
    if (AUTHOR[key.split('/')[1]] === reviewer) { console.error(`${reviewer} built ${key}; Cold finds come from the other two`); process.exit(2); }
    append('cold', [{ at: stamp(), id, moment, key, reviewer, result, note }]);
  } else if (!['latest', 'status'].includes(cmd)) { console.error('commands: felt · cold · latest · status'); process.exit(2); }
  const out = writeLatest();
  console.log(`latest.js: ${Object.keys(out.rows).length} variants · ${out.coverage}`);
  if (cmd === 'status') { // acceptance per variant; exits 1 while any variant is blocked
    for (const [k, r] of Object.entries(out.rows)) console.log(`${r.status.padEnd(13)} ${k.padEnd(20)} band ${r.band}${r.blocks.length ? ` · ${r.blocks.length} blocks` : ''}${r.reachFails.length ? ` · Reach: ${r.reachFails.join(', ')}` : ''}${r.missing.length ? ` · needs ${r.missing.length} reviews` : ''}`);
    process.exit(Object.values(out.rows).some(r => r.status === 'blocked') ? 1 : 0);
  }
}
