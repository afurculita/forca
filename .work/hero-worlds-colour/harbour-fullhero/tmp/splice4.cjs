const fs = require('fs'); let c = fs.readFileSync('src/style.css', 'utf8');
const rep = (f, t) => { if (!c.includes(f)) throw new Error('missing ' + f); c = c.replace(f, t); };
rep("  .hero{grid-template-columns:minmax(0,1fr);gap:22px;padding:84px 16px 28px;min-height:0;align-items:start}\n  .copy{text-align:center}\n", "  .copy{text-align:center;padding:92px 16px 0;margin:0 auto}\n");
rep("  .hero .pic > .art{aspect-ratio:auto;height:min(270px,32svh);min-height:0;margin:0 -4px}\n  .control{justify-content:center;padding-left:0}\n", "  .hero .control{bottom:28px;justify-content:center}\n");
fs.writeFileSync('src/style.css', c);
