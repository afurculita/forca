/* Assemble harbour-fullhero.html from src parts; compile-check the script first. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = p => fs.readFileSync(path.join(__dirname, 'src', p), 'utf8');
const js = '(function(){\n\'use strict\';\n' + src('art.js') + '\n' + src('page.js') + '\n})();';
new vm.Script(js, { filename: 'harbour-fullhero-inline.js' });
const out = src('head.html')
  + '<style>\n' + src('style.css') + '</style>\n'
  + src('early.html')
  + '</head>\n' + src('body.html')
  + '<script>\n' + js + '\n</script>\n</body>\n</html>\n';
const dest = path.join(__dirname, '..', 'harbour-fullhero.html');
fs.writeFileSync(dest, out);
console.log('wrote', dest, out.length, 'bytes');
