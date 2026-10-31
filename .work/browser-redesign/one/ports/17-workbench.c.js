// 17 Project workbench · C Summons (Fable), ported to the one prototype. Round 1: 17-workbench/c-summons.html.
// ⌘J (or the Project rail, or the command box) raises a glass-framed sheet over the page in the overlay slot. Its
// head answers in one line ("1 needs you · 1 message since 13:20"); the body holds the two steps; Esc returns.
(() => {
  const { kbd } = DuntonKit;
  Dunton.view({
    id: '17-workbench', variant: 'c', name: 'Summons', familiar: 'new', slot: 'overlay',
    states: FableWorkbench.STATES, quietState: 'rest', taskState: 'keep',
    settings: FableWorkbench.SETTINGS, keys: FableWorkbench.KEYS, summonKeys: ['Meta+J'], summonState: 'rest',
    mount(ctx) {
      const hero = m => {
        if (m.state === 'runtime-down') return 'Runtime not answering · browsing works';
        const runs = ctx.interfaceLevel !== 'minimal' && ctx.ai.on('runs');
        const failed = runs && m.state === 'run-failed';
        const n = (m.decision ? 0 : 1) + (runs && m.proposal === 'open' && !failed ? 1 : 0) + (failed ? 1 : 0);
        const changed = failed ? '1 Run stopped' : runs ? (m.proposal === 'open' ? '1 Run finished' : '1 Run reviewed') : '1 message';
        return `<b>${n}</b> need${n === 1 ? 's' : ''} you · ${changed} since 13:20`;
      };
      // The page box, as CSS variables on the slot: .dk-on-page centres the sheet and its height follows the page.
      const place = () => { const r = ctx.shell.page.rect(), s = ctx.root.querySelector('.fw-c'); if (!r || !s) return; for (const [k, v] of [['x', r.x ?? r.left], ['y', r.y ?? r.top], ['w', r.width], ['h', r.height]]) s.style.setProperty(`--page-${k}`, `${v}px`); };
      ctx.shell.address.onMove(place);
      const view = FableWorkbench.create(ctx, {
        onEscape: () => (ctx.summoned ? ctx.close() : ctx.back()),
        layout: p => {
          queueMicrotask(place); // the sheet exists once this HTML is in the slot
          const close = `<button type="button" class="dk-btn dk-quiet fw-c-close" data-act="leave">Back to the page ${kbd('Esc')}</button>`;
          if (p.none) return `<section class="dk-sheet dk-on-page fw-c" role="region" aria-label="Project workbench" data-f6-region><div class="fw-c-body">${close}${p.none}</div></section>`;
          const body = p.panel ? `<p class="fw-back"><button type="button" class="dk-btn dk-quiet" data-act="home">‹ Workbench ${kbd('Esc')}</button><span data-text="meta">${p.title}</span></p>${p.panel()}` : `${p.health()}${p.since()}${p.needs()}${p.keep()}${p.know()}${p.threads()}`;
          return `<section class="dk-sheet dk-on-page fw-c" role="region" aria-label="Project workbench" data-f6-region><div class="fw-c-head">${p.head()}${p.panel ? '' : `<p class="fw-c-hero">${hero(p.m)}</p>`}${close}</div><div class="fw-c-body">${body}</div>${p.panel ? '' : p.composer()}</section>`;
        },
      });
      ctx.root.addEventListener('click', e => { if (e.target.closest('[data-act="leave"]')) (ctx.summoned ? ctx.close() : ctx.back()); }, { signal: ctx.signal });
      return view;
    },
  });
})();
