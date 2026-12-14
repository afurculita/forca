const { execSync } = require('child_process');
const lin = c => { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
for (const f of process.argv.slice(2)) {
  const t = execSync(`magick ${f} txt:-`, { maxBuffer: 1e9 }).toString().split('\n').slice(1);
  const a = []; 
  for (const l of t) { const m = l.match(/^(\d+),(\d+): \((\d+),(\d+),(\d+)/); if (m) a.push([.2126 * lin(+m[3]) + .7152 * lin(+m[4]) + .0722 * lin(+m[5]), +m[1], +m[2]]); }
  a.sort((x, y) => x[0] - y[0]);
  const q = p => a[Math.floor(a.length * p)][0];
  const c = l => ((l + .05) / .0727).toFixed(1);
  console.log(f.split('/').pop(), 'dark px share<0.25:', (a.filter(v => v[0] < .25).length / a.length * 100).toFixed(2) + '%', 'p1', c(q(.01)), 'p5', c(q(.05)), 'darkest at', a[0][1] + ',' + a[0][2]);
}
