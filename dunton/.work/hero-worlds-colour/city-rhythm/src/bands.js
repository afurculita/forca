/* ================= round 4: the two art bands. One full-bleed print each, the title on a flat field of ink or stock. ================= */
function bandMode(sec){ return sec.clientWidth / sec.clientHeight < 1 ? 'tall' : 'wide'; }
function bandBox(sec, m){ var W = m === 'tall' ? 700 : 1600; return {W:W, H:Math.round(W * sec.clientHeight / sec.clientWidth)}; }

/* ---------- 4. the delight: one street is still only a yellow proof; "Print it" runs the pink and blue drums ---------- */
var PRINT = {
  wide:{u:60, OX:200, OY:78, xw:-30, yn:-30, day:true, stock:INK.sky, T:1,
    districts:[
      {name:'House', ink:'M', y0:.6, xa:-8, xb:22, hN:[2.4, 3.8], hS:[1, 1.6], plaza:[8.6, 14], label:9, fs:1.05, tower:4, seed:404, cars:2},
      {name:'Next project', pass:true, ink:'C', y0:7.4, xa:-8, xb:17, hN:[1.8, 2.9], noSouth:true, label:7.2, fs:.7, tower:11, seed:505}]},
  tall:{u:46, OX:350, OY:830, xw:-30, yn:-30, day:true, stock:INK.sky, T:1,
    districts:[
      {name:'House', ink:'M', y0:.4, xa:-8, xb:16, hN:[2.2, 3.4], hS:[1, 1.5], plaza:[-3.6, 1.4], label:-3.2, fs:1.05, tower:6, seed:414, cars:1},
      {name:'Next project', pass:true, ink:'C', y0:7.2, xa:-6, xb:12, hN:[1.6, 2.6], noSouth:true, label:1.6, fs:.66, tower:5, seed:515}]}
};
var printSec = document.getElementById('print'), printSvg = document.getElementById('printArt'), PH = {sc:null, live:false}, printKey = '';
watch(PH, printSec);
function buildPrint(){
  var m = bandMode(printSec), o = Object.assign({}, PRINT[m], bandBox(printSec, m));
  PH.sc = city(printSvg, o, function(){ return zonesOf(printSvg, printSec.querySelectorAll('.find > *'), 22); });
  still(PH);
}

/* ---------- 6. the closing: 24:00. The traffic has gone home, the last tram runs, every street is lit ---------- */
var CLOSE = {
  wide:{u:58, OX:800, OY:470, xw:0, yn:0, flood:INK.flood, T:.04,
    districts:[
      {name:'House', ink:'M', y0:.7, xa:.6, xb:16, hN:[2.4, 3.8], hS:[1, 1.8], plaza:[2.6, 8.2], label:3.1, fs:1.1, tower:9, seed:606, tram:1},
      {name:'Interviews', ink:'T', y0:7.6, xa:.6, xb:14, hN:[2, 3.2], hS:[1, 1.6], plaza:[1, 6], label:1.2, fs:.95, tower:7, seed:707, cars:1},
      {name:'Product work', ink:'Y', y0:14.4, xa:.6, xb:12, hN:[1.8, 2.8], hS:[1, 1.5], plaza:[1, 7], label:1.2, fs:.8, tower:5, seed:808, cars:1}]},
  tall:{u:36, OX:350, OY:800, xw:0, yn:0, flood:INK.flood, T:.04,
    districts:[
      {name:'House', ink:'M', y0:.7, xa:.6, xb:16, hN:[2.2, 3.4], hS:[1, 1.6], plaza:[2.5, 8], label:2.9, fs:1.1, tower:8, seed:616, tram:1},
      {name:'Interviews', ink:'T', y0:7.6, xa:.6, xb:16, hN:[2, 3], hS:[1, 1.5], plaza:[3, 9.5], label:3.3, fs:.95, tower:11, seed:717, cars:1},
      {name:'Product work', ink:'Y', y0:14.4, xa:3, xb:18, hN:[1.8, 2.8], hS:[1, 1.5], plaza:[6, 13], label:6.3, fs:.8, tower:12, seed:818, cars:1}]}
};
var closeSec = document.getElementById('add'), closeSvg = document.getElementById('closeArt'), CH = {sc:null, live:false};
watch(CH, closeSec);
function buildClose(){
  var m = bandMode(closeSec), o = Object.assign({}, CLOSE[m], bandBox(closeSec, m));
  CH.sc = city(closeSvg, o, function(){ return zonesOf(closeSvg, closeSec.querySelectorAll('.inner > *'), 22); });
  closeSvg.style.setProperty('--night', 1); closeSvg.style.setProperty('--lit', 1);
  still(CH);
}
