// Astra g · fixture-only access record shared by views 50–53. No Runtime/browser authority.
(() => {
  const esc = DuntonKit.esc;
  let projection = null;
  const enabled = ctx => ctx.ai.on('runs');
  const content = text => `<span data-heft="content">${esc(text ?? '')}</span>`;
  const grant = (ctx, sending = false) => ctx.data.accessExamples[sending ? 'withSending' : 'readOnly'];
  const facts = (ctx, g) => {
    const space = ctx.data.spaces.find(s => s.id === g.space);
    return { space, profile: ctx.data.profiles.find(p => p.id === space?.profile),
      project: ctx.data.projects.find(p => p.id === g.project), run: ctx.data.runs.find(r => r.id === g.run) };
  };
  const identity = (ctx, g, compact = false) => {
    const f = facts(ctx, g);
    return `<div class="ag-record"><p>For ${content(f.project?.name)}${compact ? ' · Run ' : '<br>Run '}${content(f.run?.title ?? g.run)}</p>
      <p>By ${content(ctx.data.executor.name)} · ${esc(ctx.data.executor.mode)}</p>
      <p>From ${content(f.space?.name)} · Profile ${content(f.profile?.name)}</p></div>`;
  };
  const allTargets = (ctx, g) => ctx.data.loads.month3[g.space] ?? ctx.data.views[g.space] ?? [];
  const targetRows = (ctx, g) => (g.targetRows ?? g.tabs.map(title => allTargets(ctx, g).find(t => t.title === title) ?? { title }));
  const targets = (ctx, g) => `<div class="ag-targets">${targetRows(ctx, g).map(t => `<p>${content(t.title)}${t.url ? `<br>${content(t.url)}` : ''}</p>`).join('')}</div>`;
  const button = (act, label, extra = '') => `<button type="button" class="dk-btn" data-act="${act}" ${extra}>${label}</button>`;
  function setAccess(ctx, spec) {
    projection = spec.state === 'none' ? null : { ctx, ...spec };
    const visible = enabled(ctx) && projection !== null && spec.state !== 'stopped';
    const tabs = (spec.grants?.length ? spec.grants : spec.grant ? [spec.grant] : []).flatMap(g => g.tabs);
    ctx.shell.status({ leaseShown: visible, leaseTabs: tabs, runWindow: spec.runWindow ?? null });
  }
  function clearAccess(ctx) {
    if (projection && projection.ctx !== ctx) return;
    projection = null;
    ctx.shell.status({ leaseShown: false });
  }
  for (const view of ['50-run-context', '51-lease-grant', '52-lease-audit', '53-brokered-actions']) {
    Dunton.frameHook({ view, variant: 'g', hook: 'lease-bar', render(info) {
      const p = projection;
      if (!info.ai.on('runs') || p?.ctx.view.id !== view) return '';
      const status = p.state === 'pending' ? 'Access stopped · Record pending' : p.state === 'unknown' ? 'Cannot confirm access has stopped' : p.state === 'stopped' ? 'Access stopped' : `Browser access · Until ${esc(p.grant.expires)}`;
      return (p.grants?.length ? p.grants : [p.grant]).map(g => {
        const f = facts(p.ctx, g);
        const words = p.state === 'active' ? `Browser access · Until ${esc(g.expires)}` : status;
        return `<span data-ai-feature="runs">${words} · ${content(f.space?.name)} · ${content(f.profile?.name)} <button type="button" class="dk-btn dk-quiet" data-astra-access="details" data-access-id="${esc(g.id)}">Details</button>${['active','unknown'].includes(p.state) ? ` <button type="button" class="dk-btn dk-quiet" data-astra-access="stop" data-access-id="${esc(g.id)}">Stop access</button>` : ''}</span>`;
      }).join('<br>');
    }, onClick(el) {
      const act = el.closest('[data-astra-access]')?.dataset.astraAccess;
      if (act === 'stop') projection?.onStop?.(el.closest('[data-access-id]')?.dataset.accessId);
      if (act === 'details') projection?.onDetails?.(el.closest('[data-access-id]')?.dataset.accessId);
    } });
  }
  window.AstraRuns = { esc, enabled, content, grant, facts, identity, allTargets, targetRows, targets, button, setAccess, clearAccess, draft: null, approved: null };
})();
