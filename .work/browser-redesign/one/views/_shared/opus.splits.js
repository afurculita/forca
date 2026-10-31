// 15 Splits and layout · Opus ports (D Lean, E Margin, F Columns): shared helpers. Public API only (core/API.md).
// A page in a split is one of the person's Views in Halden onboarding, keyed by its site (the Thread by 'thread').
// Pages are core content regions (API § 10), cached per mount so a page keeps its scroll when the layout changes.
(() => {
  const { esc, mark, short, space, profileOf } = DuntonKit;
  const HOME = 'studio-halden';
  const keyOf = v => (v.kind === 'thread' ? 'thread' : v.site);
  // With Threads off (AI off, or the feature off) the Thread is gone: it is never offered and never shown in a pane.
  const viewsOf = (ctx, sp = HOME) => (ctx.data.views[sp] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
  // A missing page (the Thread with Threads off) falls back to the Linear issue, so a state never shows one page twice.
  const page = (ctx, key, sp = HOME) => {
    const all = viewsOf(ctx, sp), v = all.find(x => keyOf(x) === key) ?? all.find(x => keyOf(x) === 'linear') ?? all[0];
    return v && { key: keyOf(v), site: v.site, title: v.title, url: v.url, thread: v.kind === 'thread' };
  };
  // The page that lost its form text at the last quit (DuntonData.lastSession.lost).
  const lostPage = ctx => ({ key: 'lost', site: 'persona', title: ctx.data.lastSession.lost[0].title, url: 'withpersona.com/contact-sales', lost: ctx.data.lastSession.lost[0].why });
  const idText = sp => `${space(sp).name} · ${short(profileOf(sp))}`;
  const named = sp => `<span data-heft="content">${esc(space(sp).name)}</span> · <span data-heft="content">${esc(short(profileOf(sp)))}</span>`;
  // Other spaces' Views offered in "open beside": they open their own Window, never a mixed split.
  const OTHERS = [['personal-lisbon', 0], ['studio-general', 2], ['halden-sso', 1]];
  const others = ctx => OTHERS.map(([sp, i]) => { const v = viewsOf(ctx, sp)[i]; return v && { sp, site: v.site, title: v.title, url: v.url, key: keyOf(v) }; }).filter(Boolean);
  const SAVE_LINE = 'Kept with this Window on this Mac. Never saved to the Project.';

  // Items for ctx.openMenu: this Window's pages, then other spaces' pages, each saying it opens its own Window.
  // No headings or notes: the kit draws those at 12 px (R-34), so the labels carry everything at 13 px.
  function pickItems(ctx, shown) {
    const here = viewsOf(ctx).filter(v => !shown.includes(keyOf(v))).map(v => ({ label: v.kind === 'thread' ? `${v.title} · Thread` : v.title, key: keyOf(v) }));
    const away = others(ctx).map(o => ({ label: `${o.title} · ${space(o.sp).name}, its own Window`, other: o }));
    return [...here, 'separator', ...away];
  }
  // Spaces for "Open a copy in another space".
  const copyItems = ctx => ctx.data.spaces.filter(s => s.id !== HOME).map(s => ({ label: idText(s.id), sp: s.id }));

  function regions(ctx) {
    const cache = new Map(), scroll = new Map();
    const specOf = p => (p.lost ? { title: p.title, url: p.url } : { site: p.site, title: p.title, url: p.url });
    return {
      el(p) { let el = cache.get(p.url); if (!el) { el = ctx.contentRegion('web-page', specOf(p)); cache.set(p.url, el); } return el; },
      reload(p) { cache.delete(p.url); scroll.delete(p.url); },
      save() { for (const [url, el] of cache) { const s = el.querySelector('.site'); if (s && el.isConnected) scroll.set(url, s.scrollTop); } },
      // Put each page into its slot (<div data-slot="i">), then give it back its scroll.
      place(root, pages) {
        root.querySelectorAll('[data-slot]').forEach(slot => {
          const p = pages[+slot.dataset.slot]; if (!p) return;
          const el = this.el(p); slot.replaceWith(el);
          const s = el.querySelector('.site'); if (s) s.scrollTop = scroll.get(p.url) ?? 0;
        });
      },
    };
  }

  // The one line in the new Window: why it is its own Window, and how to undo it.
  function crossNote(sp, copyOf) {
    const p = profileOf(sp), same = p.id === profileOf(HOME).id;
    const why = copyOf
      ? `<b>A fresh copy of <span data-heft="content">${esc(copyOf)}</span>.</b> It loaded again on the <span data-heft="content">${esc(short(p))}</span> Profile. The original stays where it was.`
      : same
        ? `<b>Opened in its own Window.</b> <span data-heft="content">${esc(space(sp).name)}</span> is its own space, so it gets its own Window. It shares <span data-heft="content">${esc(short(p))}</span>’s sign-ins with <span data-heft="content">${esc(space(HOME).name)}</span>.`
        : `<b>Opened in its own Window.</b> <span data-heft="content">${esc(space(sp).name)}</span> is on your <span data-heft="content">${esc(short(p))}</span> Profile, so it can’t share a Window with <span data-heft="content">${esc(space(HOME).name)}</span>.`;
    return `<p class="os-cross" role="status">${mark(p, 16)}<span>${why}</span><button type="button" class="dk-btn" data-act="putback">${copyOf ? 'Close the copy' : 'Put back'}</button></p>`;
  }
  // Cross-space: switch to that space (its Profile's Window comes forward) and show its page there with the note.
  function crossView(ctx, R, pick) {
    const pg = pick.page ?? others(ctx).find(o => o.sp === pick.sp) ?? others(ctx)[0];
    ctx.root.innerHTML = `<div class="os-crosswin">${crossNote(pick.sp, pick.copyOf)}<div class="os-body"><div data-slot="0"></div></div></div>`;
    R.place(ctx.root, [pg]);
    ctx.shell.address.setText(pg.url);
  }
  function enterCross(ctx, sp) { if (ctx.shell.spaces.current() !== sp) ctx.shell.spaces.activate(sp); }
  function home(ctx) { if (ctx.shell.spaces.current() !== HOME) ctx.shell.spaces.activate(HOME); }

  // Divider drag: pointer capture on the handle; move(x) gets the pointer x relative to the box's left edge.
  function drag(e, handle, box, move, end) {
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    const left = box.getBoundingClientRect().left;
    const mv = ev => move(ev.clientX - left, ev.altKey);
    const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); end(); };
    handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
  }
  const snap = (v, points, tol) => { for (const s of points) if (Math.abs(v - s) <= tol) return s; return v; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  window.OpusSplits = { HOME, keyOf, page, lostPage, idText, named, others, pickItems, copyItems, regions, crossView, enterCross, home, drag, snap, clamp, SAVE_LINE };
})();
