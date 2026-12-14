// Builds index.html: every view, every variant, as live scaled previews with the variant's name and idea.
// Run from the repo root: node apps/dunton/.work/browser-redesign/build-index.cjs
// Names and ideas come from each view's NOTES-fable.md / NOTES-opus.md ("### A · Name (`file`)" + "- Idea …" line).
const fs = require('fs');
const path = require('path');

const root = __dirname;
const VIEWS = [
  ['02-frame', '02 · Browser frame'],
  ['03-home', '03 · Project Home'],
  ['07-command', '07 · Command box'],
  ['10-switcher', '10 · Project switcher'],
  ['11-spaces', '11 · Spaces and Profiles'],
  ['14-restore', '14 · Working Set restore'],
  ['15-splits', '15 · Splits and layout'],
  ['17-workbench', '17 · Project workbench'],
];

function readNotes(dir) {
  const byLetter = {};
  for (const file of ['NOTES-fable.md', 'NOTES-opus.md']) {
    const p = path.join(dir, file);
    if (!fs.existsSync(p)) continue;
    const lines = fs.readFileSync(p, 'utf8').split('\n');
    lines.forEach((line, i) => {
      const m = line.match(/^###\s+([A-F])\s*[·:.-]\s*(.+?)\s*(?:\(`.*`\))?\s*$/);
      if (!m) return;
      const idea = lines.slice(i + 1, i + 6).find(l => /^-\s/.test(l)) ?? '';
      const name = m[2].replace(/\s*\(`.*$/, '').replace(/\s+[—–]\s.*$/, '');
      byLetter[m[1].toLowerCase()] = { name, idea: idea.replace(/^-\s*(Idea[^:]*:\s*)?/, '').trim() };
    });
  }
  return byLetter;
}

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const md = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

const sections = VIEWS.map(([folder, title]) => {
  const dir = path.join(root, folder);
  if (!fs.existsSync(dir)) return '';
  const notes = readNotes(dir);
  const files = fs.readdirSync(dir).filter(f => /^[a-f]-.+\.html$/.test(f)).sort();
  const cards = files.map(f => {
    const letter = f[0];
    const n = notes[letter] ?? { name: f.slice(2, -5).replace(/-/g, ' '), idea: '' };
    const who = letter <= 'c' ? 'Fable' : 'Opus';
    return `<article class="card">
      <a class="thumb" href="${folder}/${f}" target="_blank" rel="noopener"><iframe src="${folder}/${f}?shot=1" loading="lazy" tabindex="-1" title="${esc(n.name)}"></iframe></a>
      <h3><span class="letter">${letter.toUpperCase()}</span>${esc(n.name)} <small>${who}</small></h3>
      <p>${md(n.idea)}</p>
    </article>`;
  });
  const links = ['NOTES-fable.md', 'NOTES-opus.md'].filter(f => fs.existsSync(path.join(dir, f))).map(f => `<a href="${folder}/${f}">${f}</a>`).join(' · ');
  return `<section id="${folder}"><header><h2>${title}</h2><span>${files.length} variants · ${links}</span></header><div class="grid">${cards.join('')}</div></section>`;
});

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dunton Browser redesign</title>
<link rel="stylesheet" href="kit/dunton.css">
<style>
  body { overflow: auto; padding: 32px 40px 80px; }
  h1 { font: 300 40px/1.1 var(--dn-font-display); letter-spacing: -0.02em; margin: 0 0 6px; }
  .lede { color: var(--muted-foreground); max-width: 760px; margin: 0 0 12px; font-size: 14px; }
  nav { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-bottom: 28px; }
  nav a { color: var(--dn-accent-text); text-decoration: none; font-weight: 500; }
  section { margin: 0 0 48px; }
  section > header { display: flex; align-items: baseline; gap: 16px; border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 16px; }
  h2 { font: 600 22px/1.2 var(--dn-font-display); margin: 0; }
  section > header span { color: var(--muted-foreground); font-size: 12px; }
  section > header a { color: inherit; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px; }
  .thumb { display: block; position: relative; aspect-ratio: 1440 / 900; overflow: hidden; border-radius: var(--dn-r-card); box-shadow: var(--shadow-md); background: var(--card); }
  .thumb iframe { position: absolute; left: 0; top: 0; width: 1440px; height: 900px; border: 0; transform-origin: 0 0; pointer-events: none; }
  h3 { font: 600 15px/1.3 var(--dn-font-display); margin: 12px 0 4px; display: flex; align-items: baseline; gap: 8px; }
  h3 small { margin-left: auto; font: 500 11px/1 var(--dn-font-mono); color: var(--muted-foreground); }
  .letter { font: 500 12px/1 var(--dn-font-mono); color: var(--dn-accent-text); }
  .card p { margin: 0; color: var(--muted-foreground); }
  code { font-family: var(--dn-font-mono); font-size: 12px; }
  @media (max-width: 1100px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 700px) { body { padding: 20px 16px; } .grid { grid-template-columns: 1fr; } }
</style></head><body>
<h1>Dunton Browser redesign</h1>
<p class="lede">Eight everyday views, six variants each. A–C by Fable (improve the earlier picks), D–F by Opus (challenge them). Click a preview to open it; each prototype has a toolbar bottom-left for theme, density, greyscale and state. Read <a href="REVIEW.md">REVIEW.md</a> for the recommendation per view.</p>
<nav>${VIEWS.map(([f, t]) => `<a href="#${f}">${t}</a>`).join('')}</nav>
${sections.join('\n')}
<script src="kit/proto.js"></script>
<script>
  // Scale each 1440×900 preview to its card width.
  const fit = () => document.querySelectorAll('.thumb').forEach(t => { t.firstElementChild.style.transform = 'scale(' + t.clientWidth / 1440 + ')'; });
  addEventListener('resize', fit); fit();
</script>
</body></html>`;

fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('index.html written:', VIEWS.map(([f]) => `${f}=${fs.existsSync(path.join(root, f)) ? fs.readdirSync(path.join(root, f)).filter(x => /^[a-f]-.+\.html$/.test(x)).length : 0}`).join(' '));
