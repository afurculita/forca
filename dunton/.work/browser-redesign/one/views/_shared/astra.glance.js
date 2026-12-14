// Astra · Glance g. Prototype-local View state, never Project state or persisted form data.
(() => {
  const G = window.AstraGlance = {
    current: null, records: null, pending: [], suspended: [], returnTo: null,
    sourceNode: null, sourceLink: null, sourceRect: null, restoreRecord: null,
    where(ctx, id) {
      const s = ctx.data.spaces.find(x => x.id === id) ?? ctx.space;
      const p = ctx.data.profiles.find(x => x.id === s.profile) ?? ctx.profile;
      return `${s.name} — ${p.name} Profile`;
    },
    archive(ctx) { return G.records ??= ctx.data.glances.closed.map(x => ({ ...x })); },
    setArchive(records) { G.records = records; },
    show(ctx, view, state) { G.ticket = { view, state }; ctx.go(view, { variant: 'g', state }); },
    page(ctx) { return ctx.data.views['studio-halden'].find(x => x.site === 'persona'); },
    source(ctx) { const src = ctx.data.views['studio-general'].find(x => x.site === 'slack'); return { ...src, site: ctx.data.sites.slackapp ? 'slackapp' : src.site }; },
    start(ctx, spec = {}) {
      const page = spec.page ?? G.page(ctx);
      G.current = { title: page.title, url: page.url, site: page.site, space: spec.space ?? ctx.space.id, kind: spec.kind ?? 'window',
        node: null, risk: spec.risk ?? null, history: [page], position: 0, fresh: !!spec.fresh,
        unavailable: false, promoted: false, tabId: null, closed: false, ...spec };
      return G.current;
    },
    ensure(ctx) { return G.current ?? G.start(ctx); },
    region(ctx) {
      const m = G.ensure(ctx);
      if (!m.node) m.node = ctx.contentRegion('web-page', m);
      // Attributes on the issued wrapper are allowed. Never edit its issued HTML.
      m.node.tabIndex = -1;
      m.node.setAttribute('aria-label', m.title);
      return m.node;
    },
    archiveCurrent(ctx) {
      const m = G.ensure(ctx);
      if (m.kind === 'inline' || ctx.settings.get('glance.keep') === 'never' || m.unavailable) return false;
      const profile = ctx.data.spaces.find(s => s.id === m.space)?.profile;
      G.archive(ctx).unshift({ id: `g-local-${G.archive(ctx).length}`, title: m.title, url: m.url,
        site: m.site, space: m.space, profile, closedAt: ctx.data.now });
      return true;
    },
    restore(ctx, record, { asTab = false } = {}) {
      if (record.suspended || !ctx.data.spaces.some(s => s.id === record.space)) {
        ctx.announce('This space is unavailable. Reopening is paused.'); return false;
      }
      G.restoreRecord = record;
      // Explicit exact-space choice. A switch focuses its Window, never moves a renderer across spaces.
      ctx.shell.spaces.activate(record.space);
      G.start(ctx, { page: record, space: record.space, fresh: true });
      G.show(ctx, asTab ? '32-glance-promotion' : '30-window-glance', asTab ? 'fresh-tab' : 'restored');
      return true;
    },
    openTab(ctx, { fresh = false } = {}) {
      const m = G.ensure(ctx);
      if (m.unavailable) return false;
      if (ctx.space.id !== m.space) ctx.shell.spaces.activate(m.space);
      // Keep the issued node in this prototype's page slot. tabs.open creates only the frame entry;
      // native renderer adoption is a requested host seam, not something this prototype proves.
      if (!m.tabId || !ctx.shell.tabs.list().some(t => t.id === m.tabId))
        m.tabId = ctx.shell.tabs.open({ title: m.title, url: m.url, site: m.site }, { background: true });
      ctx.shell.tabs.select(m.tabId);
      m.promoted = true;
      if (fresh) { m.node = null; m.fresh = true; }
      ctx.announce(`${fresh ? 'Fresh page opened' : 'Opened as a tab'} in ${G.where(ctx, m.space)}.`);
      return true;
    },
    focusPage() { G.current?.node?.focus({ preventScroll: true }); },
    focusSource(ctx) {
      if (G.sourceLink?.isConnected) G.sourceLink.focus({ preventScroll: true });
      else if (G.sourceNode?.isConnected) {
        G.sourceNode.tabIndex = -1; G.sourceNode.focus({ preventScroll: true });
        ctx.announce('The original link is no longer available. Returned to the source page.');
      }
    },
  };
})();
