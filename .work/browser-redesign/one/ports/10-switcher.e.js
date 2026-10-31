// 10 Project switcher · E One line (Opus), ported to the one prototype. Round 1: 10-switcher/e-one-line.html.
// A Spotlight-sized switcher with big type and at most five answers. Nothing about identity shows while you stay
// on your Profile; a door line appears only when the answer would cross to another Profile.
// Keys: ⌥Space opens the finder (Alfred's default). ⌥Tab: tap = previous space, hold = walk, let go = switch.
// Round-1 ⌘1–⌘5 became ⌃1–⌃5 (REVIEW.md keyboard clashes). The shared one line lives in views/_shared/opus.switcher.js.
(() => {
  const O = OpusSwitch;
  const STATES = [
    { id: 'quiet', label: 'Quiet · closed' }, { id: 'open', label: 'Open · this Project first' },
    { id: 'filter-cross', label: 'Typing “lis” · door to Personal' }, { id: 'gen', label: 'Two spaces called General' },
    { id: 'after-same', label: 'After KYC flow → Sync engine' }, { id: 'after-cross', label: 'After KYC flow → House hunt (direct, silent)' },
    { id: 'resolver', label: 'Resolver route · announced + undo' }, { id: 'first-space', label: 'First space · choose a Profile' },
    { id: 'missing', label: 'Archived Project' }, { id: 'runtime-down', label: 'Runtime unavailable' },
  ];
  const ROWS = ['Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5'];

  Dunton.view({
    id: '10-switcher', variant: 'e', name: 'One line', familiar: 'arc',
    states: STATES, quietState: 'quiet', taskState: 'open',
    slot: { default: 'overlay', resolver: 'band' },
    summonKeys: ['Alt+Space', 'Alt+Tab'], summonState: 'open',
    keys: ['Alt+Space', 'Alt+Tab', 'Alt+Shift+Tab', 'Escape', ...ROWS],
    keyUps: ['Alt'],
    mount(ctx) {
      O.touch(ctx.space.id);
      ctx.root.innerHTML = '<div class="e-line-host"></div><div class="e-band-host"></div>';
      const band = ctx.root.querySelector('.e-band-host');
      const close = () => { L.close(); ctx.close(); };
      // The first row opens the current Project's own page, Project Home (ux3 FA1; D1 keeps this one switcher on the title).
      const L = O.line(ctx, ctx.root.querySelector('.e-line-host'), { done: () => ctx.close(), plainRows: true, openProject: () => ctx.go('03-home', { state: 'reentry' }) });
      const H = O.hold({ show: () => L.open({ held: true }), step: d => L.step(d), commit: () => L.commit(), previous: () => L.go(O.previous(ctx)) });
      let holdUsed = false;
      ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-act^="route-"]'); if (b) O.routeBandAct(ctx, b.dataset.act); }, { signal: ctx.signal });

      return {
        setState(s) {
          O.runtime(ctx, s === 'runtime-down');
          L.m.down = s === 'runtime-down';
          band.innerHTML = '';
          if (s === 'quiet') return L.close();
          if (s === 'after-same' || s === 'after-cross') { const id = s === 'after-same' ? 'studio-runtime' : 'personal-lisbon'; ctx.shell.spaces.activate(id); O.touch(id); return L.close(); }
          if (s === 'resolver') { ctx.shell.spaces.activate('personal-lisbon'); L.close(); band.innerHTML = O.routeBand(ctx); return; }
          if (s === 'open' && ctx.summonedBy === 'Alt+Tab' && !holdUsed) { holdUsed = true; return H.start(); }
          L.open();
          if (s === 'filter-cross') L.m.q = 'lis';
          if (s === 'gen') { L.m.q = 'gen'; L.m.sel = 1; }
          if (s === 'first-space') L.m.pick = 'talk';
          if (s === 'missing') { L.m.q = 'brand'; L.m.missing = true; }
          L.draw();
        },
        update() { O.touch(ctx.space.id); if (L.m.open) L.draw(); },
        onKey(c) {
          if (c === 'Alt+Space') { if (!L.m.open) L.open(); else if (!L.m.held) close(); return true; }
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') {
            const d = c === 'Alt+Tab' ? 1 : -1;
            if (H.tab(d)) return true;
            if (!L.m.open) { H.start(); return true; }
            L.step(d); return true;
          }
          if (c === 'Escape') { if (!L.m.open) return false; if (!L.back()) close(); return true; }
          const n = ROWS.indexOf(c); if (n >= 0 && L.m.open) { L.row(n + 1); return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt') return H.release(); return false; },
        onCancel() { H.cancel(); if (L.m.held) close(); }, // the Window lost focus mid-hold: nothing switches
        unmount() { H.cancel(); },
      };
    },
  });
})();
