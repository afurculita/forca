// Astra g · Profiles and resume. Browser-local prototype models; fixtures remain read-only.
(() => {
  const esc = value => DuntonKit.esc(String(value ?? ''));
  const content = value => `<span data-heft="content">${esc(value)}</span>`;
  const button = (act, label, attrs = '') => `<button type="button" class="ag-choice" data-act="${act}" ${attrs}>${label}</button>`;
  const states = [
    ['single', 'Single Profile · quiet'], ['few', 'Few Profiles'], ['many', 'Many Profiles'],
    ['many-all', 'All fifteen Profiles'], ['no-match', 'No matching Profile'], ['grouped', 'Grouped Profiles'],
    ['group-edit', 'Edit a group'], ['new-group', 'Create a group'], ['delete-group', 'Delete a group'],
    ['organize', 'Organize Profiles'], ['profile-organize', 'Favourite and group'],
    ['project-resume', 'Resume a Project'], ['project-default', 'Use a saved default'],
    ['project-default-missing', 'No usable default'], ['other-spaces', 'Other Project spaces'],
    ['profile-resume', 'Restore one Profile'], ['profile-resume-40', 'Review forty saved tabs'],
    ['restore-failed', 'One window could not reopen'], ['restored', 'Profile windows reopened'],
    ['nothing', 'No saved windows'], ['project-empty', 'No saved Project browsing'],
    ['unavailable', 'Profile unavailable'], ['deletion', 'Profile deletion preflight'],
    ['deleted', 'Profile deleted'], ['resume-from-menu', 'Named Project-menu resume'],
  ].map(([id, label]) => ({ id, label, ...(id === 'profile-resume-40' ? { tabSet: 'month3' } : {}) }));
  let pendingResume = null;
  const resumePreferences = new Map();
  const changes = { groups: new Map(), favourites: new Map(), names: null, restored: new Set() };

  const allProfiles = ctx => [...ctx.data.profiles, ...(ctx.data.manyProfiles ?? [])]
    .filter(p => !window.AstraIdentity?.deletedProfiles?.has(p.id));
  const profile = (ctx, id) => allProfiles(ctx).find(p => p.id === id) ?? ctx.profile;
  const profileName = (ctx, id) => `${profile(ctx, id).name} Profile`;
  const label = (ctx, sp) => `${sp.name} — ${profileName(ctx, sp.profile)}`;
  const spaceContent = (ctx, sp) => `${content(sp.name)} — ${content(profile(ctx, sp.profile).name)} Profile`;
  const groupOf = p => changes.groups.has(p.id) ? changes.groups.get(p.id) : p.group ?? '';
  const favourite = p => changes.favourites.has(p.id) ? changes.favourites.get(p.id) : !!p.pinned;
  const groups = ctx => {
    if (!changes.names) changes.names = new Set(allProfiles(ctx).map(groupOf).filter(Boolean));
    return [...changes.names];
  };
  const usable = sp => !window.AstraIdentity?.deletedProfiles?.has(sp.profile) &&
    !window.AstraIdentity?.disconnectedProfiles?.has(sp.profile) && !window.AstraIdentity?.retiredSpaces?.has(sp.id);
  const validSpaces = (ctx, projectId) => ctx.shell.spaces.list().filter(sp => sp.project === projectId && usable(sp));
  const projectFor = ctx => ctx.project ?? ctx.data.projects.find(p => p.id === 'halden');
  const projectDefault = (ctx, p) => {
    const available = validSpaces(ctx, p.id);
    const saved = ctx.project?.id === p.id ? ctx.settings.get('project.defaultSpace') : 'last';
    return available.find(sp => sp.id === (saved === 'last' ? p.defaultSpace : saved)) ?? null;
  };
  const manage = (ctx, id, state = 'scoped') => {
    window.AstraIdentity.goProfile(ctx, id, state);
  };

  Dunton.frameHook({ view: '41-profile-groups', variant: 'g', hook: 'menu', menu: 'project',
    items(info) {
      if (!info.project || info.interfaceLevel === 'minimal') return [];
      const project = typeof info.project === 'string' ? info.data.projects.find(p => p.id === info.project) : info.project;
      if (!project) return [];
      const preference = resumePreferences.get(project.id) ?? 'last';
      const sp = info.data.spaces.find(s => s.id === (preference === 'last' ? project.defaultSpace : preference) && s.project === project.id);
      if (!sp || !usable(sp)) return [];
      const p = info.data.profiles.find(p => p.id === sp.profile);
      return [{ label: `Resume in ${sp.name} — ${p.name} Profile`, act: 'identity-resume', space: sp.id }];
    },
    onPick(item, info) {
      if (item.act !== 'identity-resume') return;
      pendingResume = item.space;
      info.go('41-profile-groups', { variant: 'g', state: 'resume-from-menu' });
    },
  });

  Dunton.view({
    id: '41-profile-groups', variant: 'g', name: 'Named destinations', familiar: 'chrome', slot: 'page',
    states, quietState: 'single', taskState: 'project-resume', frames: ['strip', 'vtabs', 'onerow', 'sidebar'],
    settings: ['project.defaultSpace'], keys: ['Escape'],
    shared: ['astra.identity.css', 'astra.identity.js'],
    mount(ctx) {
      const m = { state: 'single', previous: null, history: [], q: '', all: false, expanded: false,
        profileId: window.AstraIdentity?.scopeId ?? ctx.profile.id, group: 'Clients', groupName: 'Clients',
        groupMembers: new Set(), error: '', newGroup: false, restored: [], failed: null };
      const ownedSpaces = () => ctx.shell.spaces.list().filter(sp => sp.profile === m.profileId && usable(sp));
      const general = () => ownedSpaces().find(sp => !sp.project);
      const pHeading = () => `<h1 tabindex="-1">${content(projectFor(ctx).name)} · Project</h1>`;
      const scopeHeading = suffix => `<h1 tabindex="-1">${content(profile(ctx, m.profileId).name)} Profile${suffix ? ` · ${esc(suffix)}` : ''}</h1>`;
      const back = (text = 'Back to Profiles') => button('back', esc(text));
      const createAndHidden = () => `<div class="ag-actions">${button('create-profile', 'Create a Profile')}${button('hidden', 'Hidden spaces')}</div>`;
      const openSpace = (sp, prefix = 'Open') => button('open-space', `${esc(prefix)} ${spaceContent(ctx, sp)}`, `data-space="${esc(sp.id)}"`);
      const profileRow = p => `<li>${button('manage', `Manage ${content(p.name)} Profile`, `data-profile="${esc(p.id)}"`)}</li>`;
      const focusHeading = () => ctx.root.querySelector('h1')?.focus();
      const show = (state, remember = true) => {
        if (remember) m.history.push({ state: m.state, focus: document.activeElement?.dataset?.act, scroll: ctx.root.querySelector('.ag-sheet')?.scrollTop ?? 0 });
        m.state = state; m.error = ''; draw(); focusHeading();
      };
      const returnBack = () => {
        const last = m.history.pop();
        if (!last) {
          if (['single', 'few', 'many', 'grouped'].includes(m.state)) { ctx.back(); return; }
          show('few', false); return;
        }
        m.state = last.state; draw();
        const target = [...ctx.root.querySelectorAll('[data-act]')].find(el => el.dataset.act === last.focus);
        (target ?? ctx.root.querySelector('h1'))?.focus();
        const sheet = ctx.root.querySelector('.ag-sheet'); if (sheet) sheet.scrollTop = last.scroll;
      };
      const activate = sp => {
        if (!sp || !usable(sp)) return;
        const switched = ctx.shell.spaces.activate(sp.id);
        if (!switched) { m.error = 'This space is unavailable. Nothing opened.'; draw(); return; }
        const tab = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()) ?? ctx.shell.tabs.list()[0];
        if (tab) ctx.shell.tabs.activate(tab.id); else ctx.go('03-home', { state: sp.project ? 'reentry' : 'general' });
      };
      const editGroup = (name, isNew = false) => {
        m.group = name; m.groupName = isNew ? '' : name; m.newGroup = isNew;
        m.groupMembers = new Set(allProfiles(ctx).filter(p => groupOf(p) === name && !isNew).map(p => p.id));
        show(isNew ? 'new-group' : 'group-edit');
      };
      const saveGroup = () => {
        const name = m.groupName.trim();
        if (!name) { m.error = 'Enter a group name.'; draw(); ctx.root.querySelector('[name="group-name"]')?.focus(); return; }
        if (groups(ctx).includes(name) && (m.newGroup || name !== m.group)) {
          m.error = 'A group already uses this name.'; draw(); ctx.root.querySelector('[name="group-name"]')?.focus(); return;
        }
        const oldGroups = new Map(changes.groups), oldNames = new Set(changes.names);
        allProfiles(ctx).forEach(p => {
          if (m.groupMembers.has(p.id)) changes.groups.set(p.id, name);
          else if (groupOf(p) === m.group && !m.newGroup) changes.groups.set(p.id, '');
        });
        if (!m.newGroup) changes.names.delete(m.group);
        changes.names.add(name);
        show('grouped');
        ctx.toast('Profile group saved', { undo: () => { changes.groups = oldGroups; changes.names = oldNames; draw(); focusHeading(); } });
      };
      const savedSpaces = () => {
        const spaces = ownedSpaces();
        const saved = ctx.data.lastSession?.windows ?? [];
        return saved.map(win => spaces.find(sp => sp.id === win.space)).filter(Boolean);
      };
      const restore = (retry = false) => {
        const targets = retry && m.failed ? savedSpaces().filter(sp => sp.id === m.failed) : savedSpaces();
        targets.forEach(sp => changes.restored.add(sp.id));
        m.restored = savedSpaces().map(sp => sp.id); m.failed = null;
        show('restored');
        ctx.announce(`${targets.length} ${profileName(ctx, m.profileId)} ${targets.length === 1 ? 'window is' : 'windows are'} ready.`);
      };
      const settingsEntry = () => {
        if (!ctx.project) return '';
        const ex = ctx.settings.explain('project.defaultSpace');
        return `<div data-setting-entry="project.defaultSpace"><p class="ag-muted" data-default-source>${esc(ex.text)}</p>${button('default-menu', 'Which space this Project opens in', 'aria-haspopup="menu"')}</div>`;
      };
      const sharing = spaces => {
        const shared = spaces.filter((sp, i) => spaces.some((other, j) => i !== j && sp.profile === other.profile));
        return shared.length ? `<p>Spaces on ${content(profile(ctx, shared[0].profile).name)} Profile share its logins and browser data.</p>` : '';
      };
      const listMany = () => {
        const query = m.q.trim().toLocaleLowerCase();
        const profiles = allProfiles(ctx).filter(p => !query || `${p.name} ${groupOf(p)}`.toLocaleLowerCase().includes(query));
        const chosen = query || m.all ? profiles : profiles.filter(p => favourite(p)).concat(profiles.filter(p => !favourite(p) && groupOf(p) === 'Clients').slice(0, 2));
        const buckets = new Map();
        chosen.forEach(p => {
          const group = favourite(p) && !query ? 'Favourites' : groupOf(p) || 'Profiles';
          if (!buckets.has(group)) buckets.set(group, []);
          buckets.get(group).push(p);
        });
        return `<h1 tabindex="-1">Profiles</h1>${back('Back to browsing')}
          <label class="ag-field">Find a Profile<input type="search" name="find-profile" value="${esc(m.q)}" autocomplete="off"></label>
          <div class="ag-profile-results">${chosen.length ? [...buckets].map(([group, rows]) => `<h2>${esc(group)}</h2><ul class="ag-list" data-choice-set>${rows.map(profileRow).join('')}</ul>`).join('') : `<p>No Profiles match “${esc(m.q)}”.</p>${button('clear-search', 'Clear search')}`}</div>
          ${!query && !m.all ? button('show-all', `Show all ${profiles.length} Profiles`) : ''}
          <div class="ag-actions">${button('organize', 'Organize Profiles')}${button('new-group', 'New group')}</div>${createAndHidden()}`;
      };
      const render = () => {
        const p = profile(ctx, m.profileId), project = projectFor(ctx), spaces = validSpaces(ctx, project.id);
        const heading = '<h1 tabindex="-1">Profiles</h1>';
        const groupName = m.group || 'Clients';
        if (['many', 'many-all', 'no-match', 'grouped'].includes(m.state)) return listMany();
        if (m.state === 'single') {
          const one = allProfiles(ctx).find(item => item.id === ctx.profile.id) ?? allProfiles(ctx)[0];
          const gen = one && ctx.shell.spaces.list().find(sp => sp.profile === one.id && !sp.project);
          return `${heading}${back('Back to browsing')}<ul class="ag-list">${one ? profileRow(one) : ''}${gen ? `<li>${openSpace(gen)}</li>` : ''}</ul>${createAndHidden()}`;
        }
        if (m.state === 'few' || m.state === 'deleted') return `${heading}${back('Back to browsing')}${m.state === 'deleted' ? '<p>Profile deleted. Projects, saved Resources and downloaded files kept.</p>' : ''}<ul class="ag-list" data-choice-set>${allProfiles(ctx).filter(item => ctx.data.profiles.some(base => base.id === item.id)).map(profileRow).join('')}</ul>${button('organize', 'Organize Profiles')}${createAndHidden()}`;
        if (m.state === 'organize') return `${heading}${back()}<p>Groups organize this list. Logins and data stay separate.</p><h2>Groups</h2><ul class="ag-list">${groups(ctx).map(name => `<li>${button('edit-group', `${esc(name)}`, `data-group="${esc(name)}"`)}</li>`).join('')}</ul>${button('new-group', 'New group')}<h2>Profiles</h2><ul class="ag-list" data-choice-set>${allProfiles(ctx).map(item => `<li>${button('profile-organize', content(item.name) + ' Profile', `data-profile="${esc(item.id)}"`)}</li>`).join('')}</ul>`;
        if (m.state === 'profile-organize') return `${scopeHeading('Organize')}${back('Back to organizing')}<label class="ag-field">Group<select name="profile-group"><option value="">No group</option>${groups(ctx).map(name => `<option value="${esc(name)}" ${groupOf(p) === name ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label><label class="ag-radio"><input type="checkbox" name="profile-favourite" ${favourite(p) ? 'checked' : ''}> Favourite</label><p>Changes organize this list only.</p>`;
        if (m.state === 'group-edit' || m.state === 'new-group') return `<h1 tabindex="-1">${m.newGroup ? 'New Profile group' : `${esc(groupName)} · Profile group`}</h1>${back('Back to organizing')}<p>Groups organize this list. Logins and data stay separate.</p><label class="ag-field">Group name<input name="group-name" value="${esc(m.groupName)}" autocomplete="off" aria-invalid="${!!m.error}"></label>${m.error ? `<p class="ag-error" role="alert">${esc(m.error)}</p>` : ''}<fieldset class="ag-checklist" data-choice-set><legend>Profiles in this group</legend>${allProfiles(ctx).map(item => `<label><input type="checkbox" name="group-member" value="${esc(item.id)}" ${m.groupMembers.has(item.id) ? 'checked' : ''}> ${content(item.name)} Profile</label>`).join('')}</fieldset><div class="ag-actions"><button type="button" class="dk-btn dk-primary" data-act="save-group">Save group</button>${!m.newGroup ? button('delete-group-review', 'Delete group') : ''}</div>`;
        if (m.state === 'delete-group') return `<h1 tabindex="-1">Delete ${esc(groupName)} group?</h1>${button('back', 'Cancel')}<p>Profiles and their data stay. Only their grouping is removed.</p><button type="button" class="dk-btn" data-act="delete-group-confirm">Delete ${esc(groupName)} group</button>`;
        if (m.state === 'project-resume' || m.state === 'resume-from-menu') {
          const dest = projectDefault(ctx, project);
          return `${pHeading()}${back('Back to Project')}<p>${esc(project.last)}. Opens its own Window.</p>${dest ? openSpace(dest, 'Resume in') : '<p>Choose where to browse this Project.</p>'}${button('other-spaces', 'Other spaces for this Project')}${settingsEntry()}`;
        }
        if (m.state === 'project-default') {
          const dest = projectDefault(ctx, project);
          const saved = dest && (ctx.project && ctx.settings.get('project.defaultSpace') !== 'last' || spaces.some(sp => sp.id === project.defaultSpace));
          return `${pHeading()}${back('Back to Project')}<p>No recent space is available.</p>${dest && saved ? `<p>Your saved default:</p>${openSpace(dest)}` : '<p>Choose where to browse this Project.</p>'}${button('other-spaces', 'Choose another space')}${settingsEntry()}`;
        }
        if (m.state === 'project-default-missing' || m.state === 'project-empty') return `${pHeading()}${back('Back to Project')}<p>${m.state === 'project-empty' ? 'No saved browsing to resume.' : 'No recent space or saved default is available.'}</p>${button('choose-space', 'Choose or create a space')}${settingsEntry()}`;
        if (m.state === 'other-spaces') return `${pHeading()}${back('Back to Project resume')}<p>Opening one leaves the others as they are.</p><ul class="ag-list" data-choice-set>${spaces.map(sp => `<li>${openSpace(sp)}</li>`).join('')}</ul>${sharing(spaces)}${button('choose-space', 'Create a space')}${settingsEntry()}`;
        if (m.state === 'profile-resume' || m.state === 'profile-resume-40') {
          const saved = savedSpaces();
          const source = saved.map(sp => ({ sp, tabs: ctx.data.loads?.month3?.[sp.id] ?? [] })).sort((a, b) => b.tabs.length - a.tabs.length)[0];
          const tabs = m.state === 'profile-resume-40' ? source?.tabs ?? [] : [];
          return `${scopeHeading('Saved windows')}${back()}${saved.length ? `<p>Saved ${content(ctx.data.lastSession.quit)}. Reopens only this Profile’s windows. Sites may ask you to sign in.</p>` : '<p>No saved windows to reopen.</p>'}<ul class="ag-list">${saved.map(sp => `<li>${spaceContent(ctx, sp)} · ${ctx.data.lastSession.windows.find(w => w.space === sp.id).views} tabs</li>`).join('')}</ul>${tabs.length ? `<details ${m.expanded ? 'open' : ''}><summary>Review ${tabs.length} tabs in ${esc(source.sp.name)}</summary><ul class="ag-list">${tabs.map(tab => `<li>${content(tab.title)}</li>`).join('')}</ul></details>` : ''}${saved.length ? `<button type="button" class="dk-btn dk-primary" data-act="restore">Restore ${saved.length} ${esc(p.name)} Profile windows</button>` : ''}`;
        }
        if (m.state === 'restore-failed') {
          const failed = savedSpaces().find(sp => sp.id === m.failed) ?? savedSpaces().at(-1);
          return `${scopeHeading('Saved windows')}${back()}<p>${Math.max(0, savedSpaces().length - 1)} windows reopened.</p>${failed ? `<p>Could not reopen ${spaceContent(ctx, failed)}.</p>${button('retry-restore', 'Try the remaining Window again')}` : '<p>No saved windows to reopen.</p>'}`;
        }
        if (m.state === 'restored') return `${scopeHeading('Windows ready')}${back()}<p>Only this Profile’s saved windows reopened. Other Projects and Profiles stayed as they were.</p><ul class="ag-list">${savedSpaces().map(sp => `<li>${openSpace(sp)}</li>`).join('')}</ul>`;
        if (m.state === 'nothing') return `${scopeHeading('Saved windows')}${back()}<p>No saved windows to reopen.</p>${general() ? button('new-general-tab', `Open a new tab in ${spaceContent(ctx, general())}`) : button('create-profile', 'Create a Profile')}`;
        if (m.state === 'unavailable') return `${scopeHeading('Unavailable')}${back()}<p>Its windows cannot reopen until this exact Profile returns. No other Profile will take its place.</p>${button('check-profile', 'Check again')}${m.error ? `<p role="status">${esc(m.error)}</p>` : ''}`;
        if (m.state === 'deletion') return window.AstraIdentity.deletion(ctx, { profile: p, expanded: m.expanded });
        return heading;
      };
      function draw() {
        const active = document.activeElement;
        const focused = ctx.root.contains(active) ? { name: active.name, act: active.dataset?.act, start: active.selectionStart, end: active.selectionEnd } : null;
        ctx.root.innerHTML = `<main class="ag-sheet" aria-label="Profiles and resume">${render()}</main>`;
        if (focused) {
          const candidate = [...ctx.root.querySelectorAll('input, select, button')].find(el => focused.name ? el.name === focused.name : el.dataset.act === focused.act);
          if (candidate) { candidate.focus(); if (typeof candidate.setSelectionRange === 'function' && focused.start !== null) { try { candidate.setSelectionRange(focused.start, focused.end); } catch (_) {} } }
        }
      }
      ctx.root.addEventListener('click', event => {
        const el = event.target.closest('[data-act]'); if (!el) return;
        const act = el.dataset.act;
        if (act === 'back' || act === 'delete-cancel') return returnBack();
        if (act === 'manage') return manage(ctx, el.dataset.profile);
        if (act === 'open-space') return activate(ctx.shell.spaces.list().find(sp => sp.id === el.dataset.space));
        if (act === 'create-profile') return ctx.summon('12-create-profile', 'create-choice');
        if (act === 'hidden') return manage(ctx, m.profileId, 'hidden');
        if (act === 'show-all') { m.all = true; return show('many-all'); }
        if (act === 'clear-search') { m.q = ''; draw(); return ctx.root.querySelector('[name="find-profile"]')?.focus(); }
        if (act === 'organize') return show('organize');
        if (act === 'new-group') return editGroup('', true);
        if (act === 'edit-group') return editGroup(el.dataset.group);
        if (act === 'profile-organize') { m.profileId = el.dataset.profile; return show('profile-organize'); }
        if (act === 'save-group') return saveGroup();
        if (act === 'delete-group-review') return show('delete-group');
        if (act === 'delete-group-confirm') {
          const oldGroups = new Map(changes.groups), oldNames = new Set(changes.names);
          allProfiles(ctx).filter(p => groupOf(p) === m.group).forEach(p => changes.groups.set(p.id, ''));
          changes.names.delete(m.group); show('grouped');
          return ctx.toast('Group deleted. Profiles and data kept.', { undo: () => { changes.groups = oldGroups; changes.names = oldNames; draw(); focusHeading(); } });
        }
        if (act === 'other-spaces') return show('other-spaces');
        if (act === 'choose-space') return ctx.go('40-space-binding', { variant: 'g', state: 'no-space' });
        if (act === 'default-menu') {
          const permitted = validSpaces(ctx, ctx.project.id), ex = ctx.settings.explain('project.defaultSpace');
          const options = ctx.settings.values('project.defaultSpace').filter(o => o.value === 'last' || permitted.some(sp => sp.id === o.value));
          return ctx.openMenu([{ heading: ex.text }, ...options.map(o => ({ label: o.value === 'last' ? o.label : `Resume here by default: ${label(ctx, permitted.find(sp => sp.id === o.value))}`, value: o.value, checked: ex.value === o.value, role: 'menuitemradio', setting: 'project.defaultSpace' }))], {
            at: el, label: 'Which space this Project opens in', onPick: item => ctx.settings.set('project.defaultSpace', item.value, { scope: 'project', toast: 'This Project’s opening space changed' }),
          });
        }
        if (act === 'restore') return restore();
        if (act === 'retry-restore') return restore(true);
        if (act === 'new-general-tab') {
          const gen = general(); if (!gen) return;
          ctx.shell.spaces.activate(gen.id);
          ctx.shell.tabs.open({ title: gen.name, url: '' });
          ctx.go('03-home', { state: 'general' }); return;
        }
        if (act === 'check-profile') { m.error = 'Still unavailable. Your saved windows are kept.'; return draw(); }
        if (act === 'delete-expand') { m.expanded = !m.expanded; return draw(); }
        if (act === 'delete-confirm') { window.AstraIdentity.deletedProfiles.add(m.profileId); show('deleted'); return ctx.announce('Profile deleted. Projects and saved Resources kept.'); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', event => {
        const el = event.target;
        if (el.name === 'group-name') m.groupName = el.value;
        if (el.name === 'find-profile') {
          m.q = el.value; draw();
          const count = allProfiles(ctx).filter(p => `${p.name} ${groupOf(p)}`.toLowerCase().includes(m.q.toLowerCase())).length;
          ctx.announce(`${count} Profiles found.`);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        const el = event.target;
        if (el.name === 'group-member') { if (el.checked) m.groupMembers.add(el.value); else m.groupMembers.delete(el.value); }
        if (el.name === 'profile-group' || el.name === 'profile-favourite') {
          const map = el.name === 'profile-group' ? changes.groups : changes.favourites;
          const id = m.profileId, had = map.has(id), old = map.get(id);
          map.set(id, el.name === 'profile-group' ? el.value : el.checked);
          ctx.toast('Profile list updated', { undo: () => { if (had) map.set(id, old); else map.delete(id); draw(); } });
        }
      }, { signal: ctx.signal });
      const refreshDefault = () => {
        if (!ctx.project) return;
        resumePreferences.set(ctx.project.id, ctx.settings.get('project.defaultSpace'));
        const source = ctx.root.querySelector('[data-default-source]');
        if (source) source.textContent = ctx.settings.explain('project.defaultSpace').text;
        const destination = projectDefault(ctx, ctx.project);
        const resume = ctx.root.querySelector('[data-act="open-space"]');
        if (destination && resume && ['project-resume', 'project-default'].includes(m.state)) {
          resume.dataset.space = destination.id;
          resume.innerHTML = `${m.state === 'project-resume' ? 'Resume in' : 'Open'} ${spaceContent(ctx, destination)}`;
        }
      };
      ctx.settings.on('project.defaultSpace', refreshDefault);
      return {
        setState(state) {
          if (state !== m.previous) {
            m.history = []; m.q = state === 'no-match' ? 'Harbour' : ''; m.all = state === 'many-all';
            m.expanded = state === 'profile-resume-40'; m.error = '';
            if (state === 'group-edit' || state === 'new-group' || state === 'delete-group') {
              groups(ctx); m.group = groups(ctx)[0] ?? ''; m.groupName = state === 'new-group' ? '' : m.group;
              m.newGroup = state === 'new-group';
              m.groupMembers = new Set(allProfiles(ctx).filter(p => !m.newGroup && groupOf(p) === m.group).map(p => p.id));
            }
            if (state === 'restore-failed') m.failed = savedSpaces().at(-1)?.id ?? null;
            m.previous = state;
          }
          m.state = state;
          if (state === 'resume-from-menu' && pendingResume) {
            const id = pendingResume; pendingResume = null;
            const target = ctx.shell.spaces.list().find(sp => sp.id === id && sp.project === ctx.project?.id);
            if (target) return activate(target);
          }
          draw(); refreshDefault(); focusHeading();
        },
        update: draw,
        onKey(key) { if (key === 'Escape') { returnBack(); return true; } return false; },
      };
    },
  });
})();
