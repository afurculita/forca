/* Exact-string replace, like Edit: node rep.cjs <edits-file>.
   Blocks:  @@@ FILE <abs path>  /  @@@ OLD  /  ...  /  @@@ NEW  /  ...  /  @@@ END
   Each OLD must occur exactly once, or nothing is written. */
const fs = require('fs');
const txt = fs.readFileSync(process.argv[2], 'utf8');
const re = /@@@ FILE (.+)\n@@@ OLD\n([\s\S]*?)\n@@@ NEW\n([\s\S]*?)\n@@@ END/g;
const files = {}; let m, n = 0, bad = 0;
while ((m = re.exec(txt))) {
  const [, f, oldS, newS] = m; n++;
  if (!(f in files)) files[f] = fs.readFileSync(f, 'utf8');
  const c = files[f].split(oldS).length - 1;
  if (c !== 1) { console.error('edit ' + n + ': OLD found ' + c + ' times in ' + f + '\n' + oldS.slice(0, 120)); bad++; continue; }
  files[f] = files[f].replace(oldS, () => newS);
}
if (bad) { console.error(bad + ' edit(s) failed; nothing written'); process.exit(1); }
for (const f in files) fs.writeFileSync(f, files[f]);
console.log(n + ' edit(s) applied');
