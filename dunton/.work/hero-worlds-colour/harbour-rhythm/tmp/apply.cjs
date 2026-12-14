const fs = require('fs'), path = require('path');
const S = p => path.join(__dirname, '..', 'src', p);
function cut(txt, from, to, repl){
  const a = txt.indexOf(from), b = txt.indexOf(to, a + 1);
  if (a < 0 || b < 0) throw new Error('marker missing: ' + from + ' / ' + to);
  return txt.slice(0, a) + repl + txt.slice(b);
}
const LAY = 'viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"';
/* ---------- body.html ---------- */
let body = fs.readFileSync(S('body.html'), 'utf8');
body = cut(body, '<!-- 4. The hidden delight', '<!-- 5. Questions', `<!-- 4. The delight: 18:10, golden hour. A full-bleed art band: the lighthouse large, the title on the open sky. -->
<section class="band cove paused" id="cove" aria-labelledby="cove-title">
  <div class="art" aria-hidden="true">
    <svg class="layer bgart" id="coveArt" ${LAY}></svg>
    <svg class="layer bgart" id="coveShine" ${LAY}></svg>
    <svg class="layer bgart" id="coveTown" ${LAY}></svg>
    <svg class="layer" id="beam" ${LAY} style="z-index:2"></svg>
    <div class="paper"></div>
    <img class="drop" data-slot="harbour-delight" alt="">
  </div>
  <div class="find">
    <h2 class="find-title" id="cove-title">The lighthouse lamp is wound by hand.</h2>
    <p class="say">Wind it once. The light goes round and rests on the House.</p>
    <button type="button" id="delight" aria-pressed="false" aria-describedby="cove-cap">Wind the lamp</button>
    <p class="fig mono band-cap" id="cove-cap" aria-live="polite">Fig. 7 — 18:10, golden hour. The lamp waits for dusk.</p>
  </div>
</section>

`);
const a6 = body.indexOf('<!-- 6. Closing'), b6 = body.indexOf('</main>');
if (a6 < 0 || b6 < 0) throw new Error('close markers');
body = body.slice(0, a6) + `<!-- 6. Closing: 20:40, dusk. A full-bleed art band: the end state, the lamps lit, the paper boats gone. -->
<section class="band close-s paused" id="add" aria-labelledby="close-title">
  <div class="art" aria-hidden="true">
    <svg class="layer bgart" id="closeArt" ${LAY}></svg>
    <svg class="layer bgart" id="closeDrift" ${LAY}></svg>
    <svg class="layer bgart" id="closeTown" ${LAY}></svg>
    <div class="paper"></div>
    <img class="drop" data-slot="harbour-close" alt="">
  </div>
  <div class="find">
    <p class="close" id="close-title"><span>Let the tabs go.</span> <span>Keep the work.</span></p>
    <a class="cta" href="#add"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Add to Chrome</a>
    <a class="wait" href="#add">Mac browser: join the waitlist</a>
    <p class="fig mono band-cap">Fig. 9 — 20:40, dusk. The paper boats are gone. The houses stay, and the lamps are lit.</p>
  </div>
</section>
` + body.slice(b6);
fs.writeFileSync(S('body.html'), body);

/* ---------- style.css ---------- */
let css = fs.readFileSync(S('style.css'), 'utf8');
css = cut(css, '/* ---------- 4. the hidden delight', '/* ---------- 5. questions', `/* ---------- art bands (4 delight, 6 closing): full-bleed pictures that end in a wet watercolour edge ---------- */
.band{position:relative;z-index:3;--edge:56px;--et:56px;--eb:56px;min-height:clamp(700px,92svh,880px)}
.band > .art{position:absolute;left:0;right:0;top:calc(-1 * var(--et));bottom:calc(-1 * var(--eb));overflow:hidden;isolation:isolate;z-index:0;pointer-events:none;
  -webkit-mask:linear-gradient(#000 0 0) 0 calc(var(--edge) - 1px)/100% calc(100% - 2 * var(--edge) + 2px) no-repeat, var(--emt) 0 0/100% var(--edge) no-repeat, var(--emb) 0 100%/100% var(--edge) no-repeat;
  mask:linear-gradient(#000 0 0) 0 calc(var(--edge) - 1px)/100% calc(100% - 2 * var(--edge) + 2px) no-repeat, var(--emt) 0 0/100% var(--edge) no-repeat, var(--emb) 0 100%/100% var(--edge) no-repeat}
.band > .art svg.layer{overflow:visible}
.band > .art .paper{opacity:.6}
.band .find{position:relative;z-index:4;max-width:860px;padding:clamp(112px,16vh,168px) var(--gutter) 72px clamp(20px,6.4vw,108px)}
.band-cap{display:inline-block;margin-top:26px;max-width:48ch;color:var(--ink);background:rgba(255,247,236,.94);padding:6px 10px;border-radius:3px}
.cove .find-title{margin:0;font:700 clamp(40px,5.4vw,84px)/1 var(--head);letter-spacing:-.035em;max-width:12.5ch;font-variation-settings:'opsz' 96}
.cove .say{margin:clamp(14px,2.2vh,22px) 0 0;max-width:29ch;font:400 clamp(17px,1.4vw,21px)/1.45 var(--body);color:var(--ink)}
.cove button{display:block;margin-top:clamp(18px,3vh,28px);font:500 12px/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;background:var(--cream);color:var(--ink);border:1px solid var(--ink);border-radius:999px;padding:12px 18px;cursor:pointer}
.cove button:hover,.cove button[aria-pressed="true"]{background:var(--sun)}
.cove button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
/* ambient loop of the delight: the sun's glints on the water breathe. Paused off screen; the reduced-motion rule below stills it. */
#coveShine{animation:glint 6s ease-in-out infinite alternate}
.paused #coveShine,.paused #closeDrift{animation-play-state:paused}

`);
css = cut(css, '/* ---------- 6. closing', '/* ---------- 7. footer', `/* ---------- 6. closing: the end state of the harbour, a full-bleed band; its lower edge dries into the cream footer ---------- */
.close-s{--eb:0px;min-height:clamp(600px,82svh,780px)}
p.close{margin:0;max-width:16ch;font:700 clamp(40px,5vw,78px)/1.02 var(--head);letter-spacing:-.03em}
.close-s .cta{margin-top:30px}
.close-s .wait{display:table;margin:14px 0 0;color:var(--ink)}
/* ambient loop of the closing: the dusk clouds drift. */
#closeDrift{animation:drift 90s ease-in-out infinite alternate}

`);
css = css.replace('.row .wrap,.row.flip .wrap,.cove .wrap{', '.row .wrap,.row.flip .wrap{');
css = css.replace('  .cove .pic{width:220px;order:2}\n', '  .band .find{text-align:center;padding:96px 16px 56px;margin:0 auto}\n  .cove .find-title,.cove .say,p.close{margin-left:auto;margin-right:auto}\n  .cove button{margin-left:auto;margin-right:auto}\n  .close-s .wait{margin-left:auto;margin-right:auto}\n');
css = css.replace('  .close-s .pic > .art{height:min(290px,34svh)}\n', '');
css = css.replace('.find{max-width:none}', '.find{max-width:none}');
fs.writeFileSync(S('style.css'), css);
