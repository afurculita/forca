// 17 Project workbench · A Sidecar (Fable), ported to the one prototype. Round 1: 17-workbench/a-sidecar.html.
// The workbench is the product's side panel beside the page; ⌘J summons it over any page, Esc returns to the page.
// Sections and states come from views/_shared/fable.js; this file only lays them out in one column.
(() => {
  const { kbd } = DuntonKit;
  Dunton.view({
    id: '17-workbench', variant: 'a', name: 'Sidecar', familiar: 'arc', slot: 'side-panel',
    states: FableWorkbench.STATES, quietState: 'rest', taskState: 'keep',
    settings: FableWorkbench.SETTINGS, keys: FableWorkbench.KEYS, summonKeys: ['Meta+J'], summonState: 'rest',
    mount(ctx) {
      return FableWorkbench.create(ctx, {
        onEscape: () => (ctx.summoned ? ctx.close() : ctx.back()),
        layout: p => {
          if (p.none) return `<div class="fw-a">${p.none}</div>`;
          if (p.panel) return `<div class="fw-a"><p class="fw-back"><button type="button" class="dk-btn dk-quiet" data-act="home">‹ Workbench ${kbd('Esc')}</button><span data-text="meta">${p.title}</span></p>${p.panel()}</div>`;
          return `<div class="fw-a">${p.head()}${p.health()}${p.since()}${p.needs()}${p.keep()}${p.know()}${p.threads()}${p.composer()}</div>`;
        },
      });
    },
  });
})();
