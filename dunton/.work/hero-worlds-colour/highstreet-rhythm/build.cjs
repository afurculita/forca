const fs = require('fs'), path = require('path');
const S = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const out = path.join(__dirname, '..', 'highstreet-rhythm.html');
const js = ['art.js', 'hero.js', 'scenes.js', 'bands.js', 'page.js'].map(S).join('\n');
const html = S('head.html') + '<style>\n' + S('style.css') + '</style>\n' + S('early.html') + '</head>\n<body>\n' + S('defs.svg') + S('body.html') +
  '<script>\n(function(){\n\'use strict\';\n' + js + '\n})();\n</script>\n</body>\n</html>\n';
fs.writeFileSync(out, html);
console.log('wrote', out, html.length, 'bytes');
