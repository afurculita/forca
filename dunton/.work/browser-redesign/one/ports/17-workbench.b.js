// 17 Project workbench · B Desk View (Fable), ported to the one prototype. Round 1: 17-workbench/b-desk-view.html.
// The workbench is a View of its own in the page slot: two columns at rest (brief + needs you · Threads and the
// composer); a sub-panel (keep, decide, Knowledge, review) opens beside the brief. ⌘J summons it over the page;
// Esc, or the named "Back to <page>" button, returns to the page.
(() => {
  const { esc, kbd, fav } = DuntonKit;
  Dunton.view({
    id: '17-workbench', variant: 'b', name: 'Desk View', familiar: 'arc', slot: 'page',
    states: FableWorkbench.STATES, quietState: 'rest', taskState: 'keep',
    settings: FableWorkbench.SETTINGS, keys: FableWorkbench.KEYS, summonKeys: ['Meta+J'], summonState: 'rest',
    mount(ctx) {
      const back = () => (ctx.summoned ? ctx.close() : ctx.back());
      const backBtn = () => {
        const all = ctx.shell.tabs.list(), a = all.find(x => x.id === ctx.shell.tabs.activeId());
        const t = a && !a.view ? a : all.find(x => !x.view);
        return `<button type="button" class="dk-btn dk-quiet fw-b-back" data-act="page">${t ? fav(t.site) : ''}Back to <span data-heft="content">${esc(t?.title ?? 'the page')}</span> ${kbd('Esc')}</button>`;
      };
      ctx.root.addEventListener('click', e => { if (e.target.closest('[data-act="page"]')) back(); }, { signal: ctx.signal });
      return FableWorkbench.create(ctx, {
        onEscape: back,
        layout: p => {
          if (p.none) return `<div class="fw-b"><div class="fw-b-top"><div></div>${backBtn()}</div><div class="fw-b-cols fw-b-one">${p.none}</div></div>`;
          const main = `${p.health()}${p.since()}${p.needs()}${p.keep()}${p.know()}`;
          const side = p.panel ? `<div class="fw-b-panel"><p class="fw-back"><button type="button" class="dk-btn dk-quiet" data-act="home">‹ Desk ${kbd('Esc')}</button><span data-text="meta">${p.title}</span></p>${p.panel()}</div>` : `${p.threads()}${p.composer()}`;
          return `<div class="fw-b"><div class="fw-b-top">${p.head()}${backBtn()}</div><div class="fw-b-cols"><div class="fw-b-main">${main}</div><div class="fw-b-side">${side}</div></div></div>`;
        },
      });
    },
  });
})();
