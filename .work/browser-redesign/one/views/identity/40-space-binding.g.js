/* 40 / g — Name the place, then act. No live page is moved between Profiles. */
(() => {
  const E = value => DuntonKit.esc(String(value ?? ''));
  const B = (act, label, primary = false) => `<button type="button" class="${primary ? 'dk-btn dk-primary' : 'dk-link'}" data-act="${act}">${E(label)}</button>`;
  const states = [
    ['one', 'One space · quiet'], ['no-space', 'No Project space'], ['create-space', 'Choose a Profile and name'],
    ['several', 'Several spaces · shared Profile'], ['general', 'General space'], ['details', 'Space details'],
    ['unavailable', 'Temporarily unavailable'], ['recovered', 'Exact Profile returned'],
    ['repair', 'Wrong-Profile repair · create replacement'], ['repair-tabs', 'Choose fresh copies · 40 tabs'],
    ['fresh-opened', 'Fresh copies opened'], ['partial-failure', 'Fresh copies · partial failure'],
    ['retire-review', 'Review retirement'], ['retired', 'Retired'], ['retire-blocked', 'Page still in use'],
    ['retire-failed', 'Retirement failed'], ['delete-preflight', 'Profile deletion preflight'], ['deleted', 'Profile deleted'],
  ].map(([id, label]) => ({ id, label, ...(id === 'repair-tabs' ? { tabSet: 'month3' } : {}) }));

  Dunton.view({
    id: '40-space-binding', variant: 'g', name: 'Name the place', familiar: 'new', slot: 'page',
    states, quietState: 'one', taskState: 'repair-tabs', layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    shared: ['astra.identity.js', 'astra.identity.css'], keys: ['Escape'],
    mount(ctx) {
      const A = window.AstraIdentity;
      const m = { state: 'one', profile: '', name: '', query: '', selected: new Set(), expanded: false,
        source: ctx.data.spaces.find(s => s.project === ctx.project?.id && s.project) ?? ctx.data.spaces.find(s => s.id === 'studio-halden'), dest: null, error: '', opened: [], failed: [], project: null };
      const source = () => m.source;
      const label = s => A.spaceLabel(ctx, s);
      const project = () => m.project ?? ctx.project ?? ctx.data.projects.find(p => p.id === 'halden');
      const spaces = () => ctx.shell.spaces.list().filter(s => s.project === project().id && !A.retiredSpaces.has(s.id) && !A.deletedProfiles.has(s.profile) && !A.disconnectedProfiles.has(s.profile));
      const tabs = () => (ctx.data.loads.month3[source().id] ?? ctx.data.views[source().id] ?? []).filter(t => t.url);
      const destination = () => m.dest ?? ctx.shell.spaces.list().find(s => s.project === project().id && s.profile !== source().profile);
      const title = text => `<h1 tabindex="-1">${E(text)}</h1>`;
      const back = () => B('back', 'Back to Project spaces');
      const launch = s => `<li><button type="button" class="ag-choice" data-open="${E(s.id)}">Open ${E(label(s))}</button><div class="ag-muted">Ready · ${E(project().last ?? ctx.clock)}</div></li>`;
      const step = id => { m.state = id; m.error = ''; m.expanded = false; draw(); ctx.root.querySelector('h1')?.focus(); };
      function draw() {
        const state = m.state, src = source(), dst = destination();
        if (['repair-tabs', 'fresh-opened', 'partial-failure'].includes(state) && !dst) { m.state = 'repair'; return draw(); }
        let html = '';
        if (state === 'delete-preflight') html = A.deletion(ctx, { profile: A.profile(ctx, src.profile), expanded: m.expanded });
        else if (state === 'deleted') html = `${title(`${project().name} · Project`)}<p>Profile deleted. Project and saved Resources kept.</p><p>No browsing spaces for the deleted Profile.</p>${B('choose', 'Choose a Profile for a new space')}`;
        else if (state === 'no-space') html = `${title(`${project().name} · Project`)}${B('caller', 'Back to Project')}<p>Choose a Profile for this Project’s browsing space.</p><ul class="ag-list" data-choice-set>${ctx.data.profiles.filter(p => !A.deletedProfiles.has(p.id)).map(p => `<li><button type="button" class="ag-choice" data-profile="${E(p.id)}">Create a space using ${E(p.name)} Profile</button></li>`).join('')}</ul>${B('general', `Browse in ${label(ctx.data.spaces.find(s => s.id === 'personal-general'))} instead`)}`;
        else if (state === 'create-space' || state === 'repair') {
          const repair = state === 'repair';
          html = `${title(repair ? label(src) : `${project().name} · Project`)}${back()}<p>${repair ? 'Need different sign-ins? Create a replacement space.' : 'Choose which Profile’s logins and browser data this space uses.'}</p>
            <label class="ag-field">Profile<select data-field="profile"><option value="">Choose a Profile</option>${ctx.data.profiles.filter(p => !A.deletedProfiles.has(p.id) && (!repair || p.id !== src.profile)).map(p => `<option value="${E(p.id)}" ${m.profile === p.id ? 'selected' : ''}>${E(p.name)} Profile</option>`).join('')}</select></label>
            <label class="ag-field">Space name<input data-field="name" value="${E(m.name)}" autocomplete="off"></label>
            <p>${repair ? 'Existing pages stay here. Forms and sign-ins are not copied.' : 'No other space changes. A new space shares this Profile’s logins and browser data.'}</p>
            ${m.error ? `<p class="ag-error" role="alert">${E(m.error)}</p>` : ''}<div class="ag-actions">${B('create', m.profile && m.name.trim() ? `Create ${m.name.trim()} — ${A.profile(ctx, m.profile).name} Profile` : 'Create space', true)}${B('back', 'Cancel')}</div>`;
        } else if (state === 'repair-tabs') {
          html = `${title(`Open fresh copies in ${label(dst)}`)}${back()}<p>Choose from ${tabs().length} tabs in ${E(label(src))}.</p>
            <label class="ag-field">Find a tab<input type="search" data-field="query" value="${E(m.query)}" autocomplete="off"></label>
            <fieldset class="ag-checklist"><legend>Pages to open afresh</legend><div class="ag-tab-choices" data-choice-set>${tabChoices()}</div></fieldset>
            <p data-selection role="status">${m.selected.size} selected${m.selected.size ? '' : ' · Choose at least one tab.'}</p><p>Forms and sign-ins stay in the original pages.</p>
            <div class="ag-actions"><button type="button" class="dk-btn dk-primary" data-act="fresh" ${m.selected.size ? '' : 'disabled'}>Open selected links in ${E(label(dst))}</button></div>`;
        } else if (state === 'fresh-opened' || state === 'partial-failure') {
          html = `${title(label(dst))}<p>${m.opened.length || (state === 'partial-failure' ? 2 : 0)} links opened afresh.${state === 'partial-failure' ? ` ${m.failed.length || 1} could not open.` : ''}</p>
            ${state === 'partial-failure' ? `<ul class="ag-list">${(m.failed.length ? m.failed : [tabs()[0]]).map((t, i) => `<li><span data-heft="content">${E(t.title)}</span> — Could not open <button type="button" class="dk-link" data-retry="${i}">Try again</button></li>`).join('')}</ul>` : ''}
            <p>Original pages remain in ${E(label(src))}.</p><div class="ag-actions">${B('retire', `Review retirement of ${label(src)}`)}${B('open-destination', `Open ${label(dst)}`)}</div>`;
        } else if (state === 'retire-review') {
          const rules = ctx.data.rules.filter(r => r.space === src.id), glances = ctx.data.glances.closed.filter(g => g.space === src.id);
          const records = ctx.data.lastSession.windows.filter(w => w.space === src.id);
          html = `${title(`Retire ${label(src)}?`)}${B('back', 'Cancel')}<p>Closes ${records.length} saved window${records.length === 1 ? '' : 's'} and its ${records.reduce((n, w) => n + w.views, 0)} tabs, plus any open pages in this space.</p>
            <p>${glances.length} named saved Glances become unavailable; ${rules.length} saved link rules stop. Nothing moves to another Profile.</p>
            <button type="button" class="dk-link" data-act="expand" aria-expanded="${m.expanded}">Review affected items</button>
            ${m.expanded ? `<ul class="ag-inventory">${[...(ctx.data.views[src.id] ?? []).map(t => t.title), ...glances.map(g => g.title), ...rules.map(r => r.site)].map(s => `<li><span data-heft="content">${E(s)}</span></li>`).join('')}</ul>` : ''}
            <div class="ag-actions">${B('retire-commit', `Retire ${label(src)}`)}</div>`;
        } else if (state === 'retire-blocked') html = `${title(`Retire ${label(src)}?`)}${B('back', 'Cancel')}<p>A page is still in use. Stop access before retiring.</p>${B('check-access', 'Check again')}`;
        else if (state === 'retire-failed') html = `${title(label(src))}<p>Could not retire this space. It is still available.</p><div class="ag-actions">${B('retire', 'Try again')}${B('back', 'Cancel')}</div>`;
        else if (state === 'retired') html = `${title(`${label(src)} · Retired`)}<p>No longer opens links or resumes. Nothing moved.</p><div class="ag-actions">${B('rules', 'Review stopped link rules')}${back()}</div>`;
        else if (state === 'unavailable' || state === 'recovered') html = `${title(label(src))}<p>${state === 'unavailable' ? `${E(A.profile(ctx, src.profile).name)} Profile is unavailable. Its pages are stopped.` : `${E(A.profile(ctx, src.profile).name)} Profile is available. You can open this space.`}</p>${state === 'unavailable' ? '<p>Links and saved opening locations are paused.</p>' : ''}<div class="ag-actions">${state === 'unavailable' ? B('recover', 'Check again') : `<button type="button" class="dk-btn dk-primary" data-open="${E(src.id)}">Open ${E(label(src))}</button>`}${B('choose', 'Create another space')}</div>`;
        else if (state === 'general') {
          const general = ctx.data.spaces.find(s => s.id === 'studio-general');
          html = `${title(label(general))}${back()}<p>Ordinary browsing, outside a Project. Shares ${E(A.profile(ctx, general.profile).name)}’s logins and browser data.</p><ul class="ag-list">${launch(general)}</ul>${B('manage', `Manage ${A.profile(ctx, general.profile).name} Profile`)}`;
        } else if (state === 'details') html = `${title(label(src))}${back()}<p>Shares logins, passwords, history, extensions, permissions and downloads with every space using ${E(A.profile(ctx, src.profile).name)} Profile.</p><ul class="ag-list"><li>${B('repair', 'Use a different Profile')}</li><li>${B('retire', 'Review retirement')}</li><li>${B('manage', `Manage ${A.profile(ctx, src.profile).name} Profile`)}</li></ul>`;
        else {
          const list = state === 'one' ? spaces().slice(0, 1) : spaces();
          html = `${title(`${project().name} · Project`)}${B('caller', 'Back to Project')}<ul class="ag-list" data-choice-set>${list.map(launch).join('')}</ul>
            ${list.some((s, i) => list.slice(i + 1).some(t => t.profile === s.profile)) ? '<p>Spaces using the same Profile share its logins and browser data.</p>' : ''}
            <div class="ag-actions">${list.length ? B('details', 'Space details') : ''}${B('choose', 'Create another space')}</div>`;
        }
        ctx.root.innerHTML = `<section class="ag-sheet">${html}</section>`;
      }
      function tabChoices() {
        const needle = m.query.trim().toLowerCase();
        const matches = tabs().map((t, i) => ({ t, i })).filter(({ t }) => `${t.title} ${t.url}`.toLowerCase().includes(needle));
        return matches.length ? matches.map(({ t, i }) => `<input type="checkbox" id="ag40-tab-${i}" data-tab-index="${i}" ${m.selected.has(i) ? 'checked' : ''}><label for="ag40-tab-${i}"><span data-heft="content">${E(t.title)}</span>${m.selected.has(i) ? `<span class="ag-tab-url" data-heft="content">${E(t.url)}</span>` : ''}</label>`).join('') : '<p>No tabs match. Your selections are kept.</p>';
      }
      function refreshChoices() {
        ctx.root.querySelector('.ag-tab-choices').innerHTML = tabChoices();
        ctx.root.querySelector('[data-selection]').textContent = `${m.selected.size} selected${m.selected.size ? '' : ' · Choose at least one tab.'}`;
        ctx.root.querySelector('[data-act="fresh"]').disabled = !m.selected.size;
      }
      function openFresh(items) {
        const dst = destination();
        if (!ctx.shell.spaces.activate(dst.id)) { m.failed = items; return step('partial-failure'); }
        m.failed = [];
        for (const t of items) {
          const id = ctx.shell.tabs.open({ title: t.title, url: t.url, site: t.site }, { background: true });
          if (id) m.opened.push(t); else m.failed.push(t);
        }
        step(m.failed.length ? 'partial-failure' : 'fresh-opened');
        ctx.announce(`${m.opened.length} links opened afresh. Original pages kept.`);
      }
      ctx.root.addEventListener('input', e => {
        if (e.target.dataset.field === 'query') { m.query = e.target.value; refreshChoices(); }
        if (e.target.dataset.field === 'name') {
          m.name = e.target.value;
          ctx.root.querySelector('[data-act="create"]').textContent = m.profile && m.name.trim() ? `Create ${m.name.trim()} — ${A.profile(ctx, m.profile).name} Profile` : 'Create space';
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => {
        if (e.target.dataset.field === 'profile') { m.profile = e.target.value; draw(); ctx.root.querySelector('[data-field="profile"]')?.focus(); }
        if (e.target.dataset.tabIndex !== undefined) {
          const i = Number(e.target.dataset.tabIndex); e.target.checked ? m.selected.add(i) : m.selected.delete(i);
          refreshChoices(); ctx.root.querySelector(`[data-tab-index="${i}"]`)?.focus();
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const el = e.target.closest('button'); if (!el) return;
        if (el.dataset.open) { ctx.shell.spaces.activate(el.dataset.open); ctx.go('02-frame', { state: 'rest' }); return; }
        if (el.dataset.profile) { m.profile = el.dataset.profile; m.name = project().name; return step('create-space'); }
        if (el.dataset.retry !== undefined) return openFresh([m.failed[Number(el.dataset.retry)] ?? tabs()[0]]);
        const act = el.dataset.act;
        if (act === 'back' || act === 'delete-cancel') return step('one');
        if (act === 'caller') return ctx.back();
        if (act === 'choose') return step('no-space');
        if (act === 'general') { ctx.shell.spaces.activate('personal-general'); return ctx.go('03-home', { state: 'general' }); }
        if (act === 'details') return step('details');
        if (act === 'manage') return A.goProfile(ctx, source().profile);
        if (act === 'repair') { m.profile = ''; m.name = ''; return step('repair'); }
        if (act === 'create') {
          if (!m.profile || !m.name.trim()) { m.error = !m.profile ? 'Choose a Profile.' : 'Enter a space name.'; draw(); return ctx.root.querySelector(`[data-field="${!m.profile ? 'profile' : 'name'}"]`)?.focus(); }
          const existing = ctx.shell.spaces.list().some(s => s.profile === m.profile && s.name.toLowerCase() === m.name.trim().toLowerCase());
          if (existing) { m.error = 'A space already uses this name in that Profile. Choose a different name.'; return draw(); }
          const id = ctx.shell.spaces.create({ project: project().id, profile: m.profile, name: m.name.trim() });
          if (!id) { m.error = 'Could not create the space. Try again.'; return draw(); }
          m.dest = ctx.shell.spaces.list().find(s => s.id === id);
          if (m.state === 'repair') { m.selected.clear(); return step('repair-tabs'); }
          m.source = m.dest;
          ctx.announce(`${label(m.dest)} created.`); return step('several');
        }
        if (act === 'fresh') return m.selected.size && openFresh([...m.selected].map(i => tabs()[i]));
        if (act === 'open-destination') { ctx.shell.spaces.activate(destination().id); return ctx.go('02-frame', { state: 'rest' }); }
        if (act === 'retire') return step('retire-review');
        if (act === 'expand' || act === 'delete-expand') { m.expanded = !m.expanded; return draw(); }
        if (act === 'retire-commit') {
          const result = ctx.shell.spaces.retire(source().id);
          if (!result) return step('retire-failed');
          A.retiredSpaces.add(source().id); ctx.announce('Space retired. Nothing moved.'); return step('retired');
        }
        if (act === 'recover') { A.disconnectedProfiles.delete(source().profile); ctx.announce('The exact Profile is available again.'); return step('recovered'); }
        if (act === 'check-access') return ctx.announce('Access must stop before retirement can continue.');
        if (act === 'rules') return ctx.go('24-route-rules', {});
        if (act === 'delete-confirm') { A.deletedProfiles.add(source().profile); ctx.announce('Profile deleted. Project and saved Resources kept.'); return step('deleted'); }
      }, { signal: ctx.signal });
      return {
        setState(id) {
          if (m.state !== id) { m.expanded = false; m.error = ''; }
          m.state = id;
          m.project = ctx.project ?? ctx.data.projects.find(p => p.id === (id === 'no-space' ? 'q1-hiring' : 'halden'));
          if (id === 'partial-failure' && !m.failed.length) { m.opened = tabs().slice(1, 3); m.failed = tabs().slice(0, 1); }
          ctx.shell.status({ leaseShown: id === 'retire-blocked' && ctx.ai.on('runs') });
          draw();
        },
        update: draw,
        onKey(combo) { if (combo !== 'Escape') return false; if (m.state === 'one') ctx.back(); else step('one'); return true; },
      };
    },
  });
})();
