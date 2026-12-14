// Tour runner. A tour is Dunton.tour({ id, title, persona, steps }) in tours/<slug>.js; steps are
//   { go, state, variant, narration, seconds } | { press: 'Control+T' } | { click: 'role=…[name="…"]', button } | { mustSee: 'role=…' }
// using the same selectors as scripts/ux/reach.cjs, so a tour also runs in CI (scripts/ux/measure.cjs --tours).
(() => {
  let run = null; // { tour, i, results }
  const fire = (combo, target = document.activeElement ?? document.body) => {
    const parts = combo.split('+'); const key = parts.pop();
    const map = { Comma: ',', Space: ' ', Backslash: '\\' };
    const ev = new KeyboardEvent('keydown', { key: map[key] ?? (key.length === 1 ? key.toLowerCase() : key), bubbles: true, cancelable: true,
      ctrlKey: parts.includes('Control'), altKey: parts.includes('Alt'), shiftKey: parts.includes('Shift'), metaKey: parts.includes('Meta') });
    target.dispatchEvent(ev);
  };
  async function step(s) {
    if (s.go) { Dunton.router.go(s.go, { state: s.state, variant: s.variant }); await new Promise(r => setTimeout(r, 60)); return { ok: true }; }
    if (s.press) { fire(s.press); return { ok: true }; }
    if (s.click) { const el = DuntonReach.resolve(s.click); if (!el) return { ok: false, why: `not found: ${s.click}` }; if (s.button === 'right') el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: el.getBoundingClientRect().left + 4, clientY: el.getBoundingClientRect().top + 4 })); else el.click(); return { ok: true }; }
    if (s.mustSee) { const el = DuntonReach.resolve(s.mustSee); return el ? { ok: true } : { ok: false, why: `missing: ${s.mustSee}` }; }
    return { ok: true };
  }
  const Tours = {
    list: () => [...Dunton.tours.values()],
    current: () => run,
    async start(id, at = 0) { const tour = Dunton.tours.get(id); if (!tour) return Dunton.notice(`Unknown tour "${id}"`); run = { tour, i: -1, results: [] }; for (let k = 0; k <= at; k++) await Tours.next(); },
    async next() {
      if (!run) return null;
      run.i++;
      if (run.i >= run.tour.steps.length) { const done = run; run = null; Dunton.bus.emit('tour', null); return done; }
      const s = run.tour.steps[run.i];
      const res = await step(s);
      run.results[run.i] = res;
      if (!res.ok) Dunton.notice(`Tour ${run.tour.id} step ${run.i + 1}: ${res.why}`);
      Dunton.bus.emit('tour', { id: run.tour.id, i: run.i, n: run.tour.steps.length, narration: s.narration ?? '', ok: res.ok });
      return run;
    },
    stop() { run = null; Dunton.bus.emit('tour', null); },
  };
  window.Tours = Tours;
})();
