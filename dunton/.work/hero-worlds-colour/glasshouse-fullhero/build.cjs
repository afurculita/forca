const fs = require('fs'), p = require('path');
const S = p.join(__dirname, 'src');
const OUT = p.join(__dirname, '..', 'glasshouse-fullhero.html');
const r = f => fs.readFileSync(p.join(S, f), 'utf8');
const js = ['lib.js', 'hero.js', 'scenes.js', 'page.js'].map(r).join('\n');
const html = r('head.html').replace('/*CSS*/', r('style.css')) + r('body.html') +
  '<script>\n(function(){\n\'use strict\';\n' + js + '\n})();\n</script>\n</body>\n</html>\n';
fs.writeFileSync(OUT, html);
console.log('wrote', OUT, html.length, 'bytes');
