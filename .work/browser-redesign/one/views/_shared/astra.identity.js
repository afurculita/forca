/* Identity g: view-owned lifecycle/preflight models, as R-notes-identity-astra permits. */
(() => {
  const esc = value => DuntonKit.esc(String(value ?? ''));
  const A = window.AstraIdentity = {
    scopeId: null, deletedProfiles: new Set(), retiredSpaces: new Set(), disconnectedProfiles: new Set(),
    profile(ctx, id) { return [...ctx.data.profiles, ...(ctx.data.manyProfiles ?? [])].find(p => p.id === id) ?? ctx.profile; },
    scope(ctx) { return A.profile(ctx, A.scopeId ?? ctx.profile.id); },
    goProfile(ctx, id, state = 'scoped') { A.scopeId = id; ctx.go('43-isolation', { variant: 'g', state }); },
    spaceLabel(ctx, space) { return `${space.name} — ${A.profile(ctx, space.profile).name} Profile`; },
    spaces(ctx, id) { return ctx.shell.spaces.list().filter(s => s.profile === id && !A.retiredSpaces.has(s.id)); },
    deletion(ctx, { profile, expanded = false }) {
      const p = profile ?? A.scope(ctx), stats = ctx.data.profileStats?.[p.id];
      const spaces = A.spaces(ctx, p.id), ids = new Set(spaces.map(s => s.id));
      const glances = (ctx.data.glances?.closed ?? []).filter(g => g.profile === p.id);
      const rules = (ctx.data.rules ?? []).filter(r => ids.has(r.space));
      const signIns = (ctx.data.signInsByProfile?.[p.id] ?? []).filter(s => !s.default);
      const title = text => `<span data-heft="content">${esc(text)}</span>`;
      const list = items => `<ul class="ag-inventory">${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
      return `<h1 tabindex="-1">Delete ${esc(p.name)} Profile?</h1>
        <button type="button" class="dk-btn dk-quiet" data-act="delete-cancel">Cancel</button>
        <p>Permanently removes cookies, logins, passwords, history, permissions, extensions and their data, certificates, temporary files, website background tasks and saved sessions.</p>
        <p>Spaces: ${spaces.map(s => `${title(s.name)} — ${title(p.name)} Profile`).join('; ') || 'None'}.</p>
        <p>${stats ? `Closes ${stats.windows} windows and their ${stats.tabs} tabs` : 'Closes this Profile’s windows and tabs'}, panes and open Glances.</p>
        <p>Deletes ${stats ? stats.glanceArchive : glances.length} saved Glances, ${stats ? stats.linkRules : rules.length} saved link rules, space setup and past link-opening choices. Removes saved capture-opening locations.</p>
        ${signIns.length ? `<p>Also removes ${signIns.map(s => title(s.name)).join(', ')} Sign-ins and all Private sessions.</p>` : '<p>Also removes Private sessions.</p>'}
        <button type="button" class="dk-link" data-act="delete-expand" aria-expanded="${expanded}">${expanded ? 'Hide affected names' : 'Review affected names'}</button>
        ${expanded ? `<h2>Open pages</h2>${list(spaces.flatMap(s => (ctx.data.views[s.id] ?? []).map(t => `${title(t.title)} · ${title(s.name)}`)))}
        <h2>Saved Glances</h2>${list(glances.map(g => title(g.title)))}
        <h2>Saved link rules</h2>${list(rules.map(r => `${title(r.site)}${r.path ? title(r.path) : ''}`))}` : ''}
        <p>Projects and ordinary saved Resources stay. No saved route back to this Profile remains.</p>
        <p>Downloaded files stay on disk. Their browser records are removed. This cannot be undone.</p>
        <div class="ag-actions"><button type="button" class="dk-btn" data-act="delete-confirm">Delete ${esc(p.name)} Profile and its browser data</button></div>`;
    },
  };
})();
