/* Assembles cutaway-fullhero.html from the parts in src/. Never hand-edit the output. */
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, 'src');
const read = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const out = path.join(__dirname, '..', 'cutaway-fullhero.html');
const listen = `<script>
/* Listen before the iframe can load: the real browser posts its height as soon as it renders. */
addEventListener('message', function(e){
  var f = document.getElementById('real');
  if (!f || e.source !== f.contentWindow || !e.data || e.data.type !== 'dunton-real-browser:height') return;
  var h = Number(e.data.height);
  if (h > 0 && h < 4000) { f.style.height = Math.ceil(h) + 'px'; if (window.__placeSheet) window.__placeSheet(); }
});
</script>
`;
const js = ['kit.js', 'house.js', 'rooms.js', 'page.js'].map(read).join('\n');
const html = read('head.html') + '<style>\n' + read('style.css') + '</style>\n' + listen + '</head>\n<body>\n' +
  read('body.html') + '\n<script>\n(function(){\n' + js + '\n})();\n</script>\n</body>\n</html>\n';
fs.writeFileSync(out, html);
console.log('wrote', out, (html.length / 1024).toFixed(1) + ' KB');
