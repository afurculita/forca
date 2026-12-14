// Astra · Profile-owned extension rows. All changes here are local prototype state.
(() => {
  const { esc } = DuntonKit;
  const states = [
    ['none-installed', 'None installed'], ['installed-list', 'Installed extensions'],
    ['several-spaces', 'Several spaces share one Profile'], ['another-profile', 'Another Profile’s Window'],
    ['install-review', 'Review installation'], ['install-pending', 'Installation pending'],
    ['installed', 'Installed'], ['install-rejected', 'Installation rejected'],
    ['restricted', 'Restricted site access'], ['compatibility-disabled', 'Disabled by Dunton'],
    ['migration-review', 'Opt in to extension import'], ['migrated', 'Per-item import results'],
    ['first-party', 'Built-in components'], ['removal', 'Confirm removal'],
    ['managed', 'Managed access'], ['failure', 'Change failed'], ['difficult', 'Long list and permissions'],
  ].map(([id, label]) => ({ id, label }));
  const btn = (act, label, attributes = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attributes}>${label}</button>`;
  const sitesByProfile = new Map();
  let explicitProfile = false;
  let session; // A dialog changes slots; retain the selected extension and its local transaction.
  Dunton.view({
    id: '05-extensions', variant: 'g', name: 'The affected extension', familiar: 'chrome',
    states, quietState: 'installed-list', taskState: 'restricted',
    slot: { default: 'page', 'install-review': 'dialog', 'migration-review': 'dialog', removal: 'dialog' },
    settings: ['ext.siteAccess'], keys: ['Escape'],
    mount(ctx) {
      const m = session ??= { state: null, expanded: null, scope: false, access: false, components: false, component: null,
        selected: null, imported: false, permissions: false, removed: new Map(), enabled: new Map(), message: '', query: '' };
      const rows = () => (ctx.data.extensions ?? []).filter(x => x.profile === ctx.profile.id && !m.removed.has(x.id));
      const selected = () => rows().find(x => x.id === m.selected) ?? rows()[0];
      const name = x => `<span data-heft="content">${esc(x?.name ?? '')}</span>`;
      const profile = () => `<span data-heft="content">${esc(ctx.profile.name)}</span> Profile`;
      const site = () => {
        const tabs = ctx.shell.tabs.list();
        const tab = tabs.find(t => t.id === ctx.shell.tabs.activeId() && t.url) ?? tabs.find(t => !t.view && t.url);
        return sitesByProfile.get(ctx.profile.id) || (tab?.url ?? '').replace(/^https?:\/\//, '').split('/')[0];
      };
      const go = state => ctx.go('05-extensions', { variant: 'g', state });
      const isOn = x => m.enabled.has(x.id) ? m.enabled.get(x.id) : !x.off;
      const permissionList = x => Array.isArray(x?.permissions) && x.permissions.length
        ? `<ul>${x.permissions.map(p => `<li data-heft="content">${esc(typeof p === 'string' ? p : p.summary)}</li>`).join('')}</ul>`
        : '<p>The permission list is unavailable. Check it before installing.</p>';
      function row(x) {
        const expanded = m.expanded === x.id;
        const access = x.sites?.length ? `Only ${x.sites.join(', ')}` : x.siteAccess === 'click' ? 'Only when clicked' : x.siteAccess === 'always' ? 'On all sites' : 'Site list unavailable';
        let status = x.off ? esc(x.off) : isOn(x) ? 'On' : 'Off';
        if (x.id === selected()?.id && m.state === 'install-pending') status = 'Installing';
        if (x.id === selected()?.id && m.state === 'installed') status = 'Installed';
        return `<li class="eg-row"><div class="eg-title">
          ${btn(`details:${x.id}`, name(x), `aria-expanded="${expanded}" aria-label="Details for ${esc(x.name)}"`)}<span>${status}</span></div>
          <p data-heft="content">${esc(x.summary)}</p>
          ${m.state === 'migrated' && x.imported ? `<p data-heft="content">${esc(x.imported)}</p>` : ''}
          ${expanded ? `<div class="eg-details"><p>${esc(access)}</p>
            ${x.off ? `<p>${esc(x.compatibility?.reason ?? 'The compatibility reason is unavailable. Keep it off until checked.')}</p>` : ''}
            ${m.permissions ? permissionList(x) : ''}
            ${ctx.profile.managed ? `<p data-heft="content">${esc(ctx.profile.policy)}</p>${btn('policy', 'Policy details')}` : `<div class="eg-actions">
              ${btn(`enable:${x.id}`, `${isOn(x) ? 'Turn off' : 'Turn on'} ${esc(x.name)}`, x.off ? 'disabled' : '')}
              ${btn('permissions', 'Permissions', `aria-expanded="${m.permissions}"`)}
              ${btn(`remove:${x.id}`, 'Remove')}
              ${x.off ? btn('check-update', 'Check for update') : ''}</div>`}
          </div>` : ''}</li>`;
      }
      function accessEditor() {
        if (!site()) return '<p>Open a website to change extension access for it.</p>';
        if (ctx.profile.managed) return `<section class="eg-access"><p data-heft="content">${esc(ctx.profile.policy)}</p></section>`;
        const ex = ctx.settings.explain('ext.siteAccess', { site: site() });
        return `<section class="eg-access" data-setting-entry="ext.siteAccess">
          ${btn('site-access', 'Extensions on this site', `aria-expanded="${m.access}"`)}
          <p>${esc(ex.label)} · ${esc(ex.source)}</p>
          ${m.access ? `<p><span data-heft="content">${esc(site())}</span> · ${profile()}</p><div class="eg-options" role="group" aria-label="Extensions on this site" data-choice-set>
            ${ctx.settings.values('ext.siteAccess').map((v, i) => `<button type="button" class="dk-btn dk-quiet" data-setting="ext.siteAccess" data-choice="${i}" aria-label="${esc(v.label)}" aria-pressed="${ex.value === v.value}">${esc(v.label)}</button>`).join('')}
            <span class="eg-source">${esc(ex.source)}</span></div>` : ''}</section>`;
      }
      function draw() {
        const active = ctx.root.contains(document.activeElement) ? document.activeElement : null;
        const focus = active?.dataset.act, choice = active?.dataset.choice;
        const scroll = ctx.root.querySelector('.eg-page')?.scrollTop ?? 0;
        const s = m.state, x = selected();
        if (['install-review', 'migration-review', 'removal'].includes(s)) {
          let body;
          if (s === 'removal') body = `<h1 tabindex="-1">Remove ${name(x)}?</h1><p>${profile()}</p><p>Extension data will be removed. Reinstall to use it again.</p><div class="eg-actions">${btn('cancel-dialog', 'Cancel')}${btn('confirm-remove', 'Remove')}</div>`;
          else if (s === 'migration-review') body = `<h1 tabindex="-1">Import extensions into ${profile()}?</h1>
            <label class="eg-check"><input type="checkbox" data-field="import" ${m.imported ? 'checked' : ''}> Include extensions</label>
            <p>Review each extension’s permissions before installing.</p><div class="eg-actions">${btn('cancel-dialog', 'Cancel')}${btn('review-import', 'Review extensions', m.imported ? '' : 'disabled')}</div>`;
          else body = `<h1 tabindex="-1">Install ${name(x)}?</h1><p>${profile()}</p>${permissionList(x)}
            <div class="eg-actions">${btn('cancel-dialog', 'Cancel')}${btn('confirm-install', 'Install', x?.permissions?.length ? '' : 'disabled')}</div>`;
          ctx.root.innerHTML = `<section class="eg-dialog">${body}</section>`;
        } else {
          let content = '';
          if (s === 'none-installed') content = '<p>No extensions installed. Extensions are optional.</p>';
          else if (s === 'install-rejected') content = `<h2>${name(x)} wasn’t installed</h2><p>${esc(x?.install?.reason ?? 'The package could not be verified.')}</p>${btn('retry-install', 'Review again')}`;
          else if (s === 'install-pending') content = `<h2>${name(x)}</h2><p role="status">Installing in ${profile()}</p>${btn('cancel-install', 'Cancel installation')}`;
          else {
            const list = rows().filter(e => `${e.name} ${e.summary}`.toLowerCase().includes(m.query.toLowerCase()));
            content = `<ul class="eg-list" id="eg-results-g" tabindex="-1" aria-label="Extensions">${list.map(row).join('')}</ul>`;
            if (!list.length) content += '<p>No extensions match.</p>';
          }
          const inherited = ctx.data.spaces.filter(sp => sp.profile === ctx.profile.id);
          ctx.root.innerHTML = `<section class="eg-page">
            <header><h1 tabindex="-1">Extensions · ${profile()}</h1>${btn('find', 'Find extensions')}</header>
            <div class="eg-tools">${btn('scope', 'Profile scope', `aria-expanded="${m.scope}"`)}
              ${btn('built-in', 'Built into Dunton', `aria-expanded="${m.components}"`)}</div>
            ${m.scope ? `<section class="eg-scope"><p><span data-heft="content">${inherited.map(sp => esc(sp.name)).join(', ')}</span> share ${profile()}’s extensions and data.</p>
              ${btn('other-profile', 'Open another Profile’s extensions')}</section>` : ''}
            ${s === 'another-profile' ? '<p>This Window has a separate extension installation. No extension data was copied.</p>' : ''}
            ${s === 'failure' || m.message ? `<p role="status">${esc(m.message || 'Couldn’t change access. The previous setting is still in effect.')}</p>` : ''}
            ${s === 'none-installed' || s === 'install-pending' || s === 'install-rejected' ? '' : accessEditor()}
            ${content}
            ${m.components ? `<section class="eg-components"><h2>Built into Dunton</h2><ul class="eg-list">${(ctx.data.duntonComponents ?? []).map(c => `<li class="eg-row">${btn(`component:${c.id}`, c.id === 'dc-reader' ? 'Reader mode' : `<span data-heft="content">${esc(c.name)}</span>`, `aria-expanded="${m.component === c.id}"`)}${m.component === c.id ? `<p data-heft="content">${esc(c.summary)}</p><p>Browser component. Managed with Dunton updates.</p>` : ''}</li>`).join('')}</ul></section>` : ''}
          </section>`;
        }
        const page = ctx.root.querySelector('.eg-page'); if (page) page.scrollTop = scroll;
        if (focus) [...ctx.root.querySelectorAll('[data-act]')].find(el => el.dataset.act === focus)?.focus({ preventScroll: true });
        else if (choice !== undefined) ctx.root.querySelector(`[data-choice="${choice}"]`)?.focus({ preventScroll: true });
      }
      ctx.root.addEventListener('change', event => {
        if (event.target.dataset.field === 'import') { m.imported = event.target.checked; draw(); ctx.root.querySelector('[data-field="import"]')?.focus(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const option = event.target.closest('[data-choice]');
        if (option) {
          if (ctx.profile.managed || !site()) return;
          const value = ctx.settings.values('ext.siteAccess')[Number(option.dataset.choice)];
          ctx.settings.set('ext.siteAccess', value.value, { site: site(), scope: 'site', toast: `${value.label} · ${site()} · ${ctx.profile.name} Profile` }); return;
        }
        const el = event.target.closest('[data-act]'); if (!el) return;
        const [act, id] = el.dataset.act.split(':');
        if (act === 'details') { m.expanded = m.expanded === id ? null : id; m.selected = id; m.permissions = false; draw(); return; }
        if (act === 'component') { m.component = m.component === id ? null : id; draw(); return; }
        if (act === 'scope') { m.scope = !m.scope; draw(); return; }
        if (act === 'built-in') { m.components = !m.components; draw(); return; }
        if (act === 'site-access') { m.access = !m.access; draw(); return; }
        if (act === 'permissions') { m.permissions = !m.permissions; draw(); return; }
        if (act === 'enable') {
          const x = rows().find(e => e.id === id); if (!x || x.off || ctx.profile.managed) return;
          const old = isOn(x); m.enabled.set(id, !old); draw();
          ctx.toast(`${x.name} ${old ? 'off' : 'on'} · ${ctx.profile.name} Profile`, { undo: () => { m.enabled.set(id, old); draw(); } }); return;
        }
        if (act === 'remove') { m.selected = id; go('removal'); return; }
        if (act === 'confirm-remove') {
          const x = selected(); if (!x) return; m.removed.set(x.id, x); m.expanded = null;
          go('installed-list'); ctx.toast(`${x.name} removed from ${ctx.profile.name} Profile. Reinstall to use it again.`); return;
        }
        if (act === 'other-profile') return ctx.openMenu(ctx.data.profiles.filter(p => p.id !== ctx.profile.id).map(p => ({ label: `Open ${p.name} extensions`, profile: p.id })), {
          at: el, label: 'Open another Profile', onPick: item => { const sp = ctx.data.spaces.find(s => s.profile === item.profile && !s.project) ?? ctx.data.spaces.find(s => s.profile === item.profile); if (sp) { explicitProfile = true; ctx.shell.spaces.activate(sp.id); go('another-profile'); } } });
        if (act === 'cancel-dialog' || act === 'cancel-install') return go('installed-list');
        if (act === 'review-import' && m.imported) return go('install-review');
        if (act === 'retry-install') return go('install-review');
        if (act === 'confirm-install') { if (selected()?.permissions?.length) go('install-pending'); return; }
        if (act === 'find') return go('install-review');
        if (act === 'policy') { m.message = ctx.profile.policy; draw(); return; }
        if (act === 'check-update') { m.message = 'An update result is unavailable. The extension stays off.'; draw(); }
      }, { signal: ctx.signal });
      ctx.settings.on('ext.siteAccess', draw);
      return {
        setState(id) {
          if (m.state === id && ctx.root.childElementCount) return;
          const before = m.state;
          m.state = id; m.message = ''; m.scope = id === 'several-spaces'; m.access = id === 'restricted'; m.components = id === 'first-party';
          if (id === 'another-profile' && !explicitProfile && ctx.profile.id !== 'personal') ctx.shell.spaces.activate('personal-general');
          if (id === 'another-profile') explicitProfile = false;
          if (id === 'managed' && ctx.profile.id !== 'halden') ctx.shell.spaces.activate('halden-sso');
          if (['compatibility-disabled', 'difficult'].includes(id)) m.selected = rows().find(x => x.off)?.id ?? rows()[0]?.id;
          else if (!rows().some(x => x.id === m.selected)) m.selected = rows()[0]?.id;
          m.expanded = ['compatibility-disabled', 'difficult', 'managed', 'installed'].includes(id) ? m.selected : null;
          m.permissions = id === 'difficult';
          draw();
          if (['install-review', 'migration-review', 'removal'].includes(id)) ctx.root.querySelector('[data-act="cancel-dialog"]')?.focus();
          else if (['install-review', 'migration-review', 'removal'].includes(before)) ctx.root.querySelector(`[data-act="details:${m.selected}"]`)?.focus({ preventScroll: true });
          else ctx.root.querySelector('h1')?.focus({ preventScroll: true });
        },
        update: draw,
        onKey(key) {
          if (key !== 'Escape') return false;
          if (m.access) { m.access = false; draw(); ctx.root.querySelector('[data-act="site-access"]')?.focus(); return true; }
          if (m.expanded) { const id = m.expanded; m.expanded = null; draw(); ctx.root.querySelector(`[data-act="details:${id}"]`)?.focus(); return true; }
          if (['install-review', 'migration-review', 'removal'].includes(m.state)) { go('installed-list'); return true; }
          return false;
        },
      };
    },
  });
  Dunton.frameHook({ view: '05-extensions', variant: 'g', hook: 'menu', menu: 'browser',
    items: () => [{ label: 'Extensions', act: 'extensions' }],
    onPick: (_item, info) => { if (info.site) sitesByProfile.set(info.profile, info.site); info.go('05-extensions', { variant: 'g', state: 'installed-list' }); } });
  Dunton.frameHook({ view: '05-extensions', variant: 'g', hook: 'menu', menu: 'site',
    items: () => [{ label: 'Extensions on this site', act: 'access' }],
    onPick: (_item, info) => { if (info.site) sitesByProfile.set(info.profile, info.site); info.go('05-extensions', { variant: 'g', state: 'restricted' }); } });
})();
