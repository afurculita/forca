// Routing g · local presentation helpers; settings and fixtures remain core-owned.
(() => {
  const E = DuntonKit.esc;
  const content = value => `<span data-heft="content">${E(value)}</span>`;
  const space = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const destination = (ctx, id) => {
    const s = space(ctx, id), p = ctx.data.profiles.find(x => x.id === s?.profile);
    return s && p ? `${content(s.name)} · ${content(p.name)} Profile` : 'Destination unavailable';
  };
  const name = (ctx, id) => {
    const s = space(ctx, id), p = ctx.data.profiles.find(x => x.id === s?.profile);
    return s && p ? `${s.name} · ${p.name} Profile` : 'Destination unavailable';
  };
  const button = (act, text, attrs = '') => `<button type="button" class="rg-button" data-act="${act}" ${attrs}>${text}</button>`;
  const actions = (...buttons) => `<div class="rg-actions" data-choice-set>${buttons.join('')}</div>`;
  const heading = text => `<h1 tabindex="-1">${text}</h1>`;
  const sheet = body => `<section class="rg-sheet dk-on-page">${body}</section>`;
  const dialog = body => `<section class="rg-dialog">${body}</section>`;
  const ext = ctx => ctx.data.external[0];
  const general = ctx => {
    const value=ctx.settings.get('links.externalSpace');
    return value==='last-general' ? ctx.data.spaces.find(s=>s.profile===ctx.profile.id&&s.name==='General')?.id : space(ctx,value)?.id;
  };
  const jump = (ctx, state) => ctx.go(ctx.view.id, { variant: 'g', state });
  const go = (ctx, id, state) => ctx.go(id, { variant: 'g', state });
  const focusHeading = ctx => { const put = () => ctx.root.querySelector('h1')?.focus(); put(); requestAnimationFrame(put); };
  function trap(ctx) {
    ctx.root.addEventListener('keydown', event => {
      if (event.key !== 'Tab' || ctx.root.dataset.surface !== 'dialog') return;
      const nodes = [...ctx.root.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex="0"]')].filter(el => el.getClientRects().length);
      if (!nodes.length) return;
      const first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement.matches('h1'))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }, { signal: ctx.signal });
  }
  function safeURL(raw) {
    try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u : null; } catch { return null; }
  }
  function openOnce(ctx, id, item = ext(ctx)) {
    if (!space(ctx, id) || !safeURL(item.url)) return false;
    ctx.shell.spaces.activate(id);
    ctx.shell.tabs.open({ title: item.title, url: item.url, site: item.site });
    go(ctx, '20-routeplan', 'deliberate');
    return true;
  }
  // No new routing store: this is the core's whole-site setting only.
  function sitePolicy(ctx, site, value) {
    ctx.settings.set('routes', value, { scope: 'site', site, toast: value === 'none' ? 'Site rule removed. Open pages stay where they are.' : 'Site rule changed. Open pages stay where they are.' });
  }
  function policyHTML(ctx, site) {
    const ex = ctx.settings.explain('routes', { scope: 'site', site });
    const choices = ctx.settings.values('routes').filter(o => ['ask', 'none'].includes(o.value));
    return `<div class="rg-policy" data-setting="routes" data-setting-entry="routes"><p>${E(ex.text)}</p><div class="rg-actions" data-choice-set>${choices.map(o => button(`policy:${o.value}`, E(o.label), `data-setting="routes" aria-label="Where links open: ${E(o.label)}"`)).join('')}</div></div>`;
  }
  window.AstraRouting = { E, content, space, destination, name, button, actions, heading, sheet, dialog, ext, general, jump, go, focusHeading, trap, safeURL, openOnce, sitePolicy, policyHTML };
})();
