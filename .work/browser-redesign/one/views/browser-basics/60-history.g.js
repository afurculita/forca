// Astra · browser basics · API 1.1. History never supplies a navigation identity.
(() => {
  const { esc } = DuntonKit;
  const sessions = new Map();
  const sessionFor = profile => {
    if (!sessions.has(profile)) sessions.set(profile, { state: '', q: '', expanded: null, editor: '', filter: '', draftFilter: '', target: '', pendingKeep: null, deleted: new Set(), captured: new Map(), returnTo: null });
    return sessions.get(profile);
  };
  const states = [
    ['unattributed', 'Unattributed history'], ['attributed', 'Attributed history'],
    ['space-filter', 'Same-Profile space filter'], ['project-filter', 'Filtered by Project'],
    ['capture', 'Keep from history'], ['captured', 'Capture receipt'], ['capture-failed', 'Capture failed'],
    ['glance-history', 'Glance history'], ['profile-unavailable', 'Profile unavailable'],
    ['retention', 'History retention'], ['retention-review', 'Review retention change'],
    ['delete', 'Delete visits'], ['profile-deletion', 'Profile deletion handoff'],
    ['capture-default', 'No capture by default'], ['empty', 'Empty history'],
    ['search-empty', 'No matching history'], ['read-failed', 'History read failed'],
    ['difficult', 'A week of Project history'],
  ].map(([id, label]) => ({ id, label }));
  const button = (act, label, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attrs}>${label}</button>`;
  Dunton.frameHook({ view: '60-history', variant: 'g', hook: 'menu', menu: 'browser',
    items: () => [{ label: 'History', act: 'history' }],
    onPick: (_item, info) => info.go('60-history', { variant: 'g', state: 'unattributed' }) });
  Dunton.command({ id: 'astra-browser-basics-history', label: 'History in this Profile', need: ['find a page I visited', 'search history'],
    run: ctx => ctx.go('60-history', { variant: 'g', state: 'unattributed' }) });
  Dunton.view({
    id: '60-history', variant: 'g', name: 'Open the history row', familiar: 'chrome', states,
    quietState: 'unattributed', taskState: 'capture',
    slot: { default: 'page', delete: 'dialog', 'profile-deletion': 'dialog' },
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['history.keep'], keys: ['Escape'],
    mount(ctx) {
      let m = sessionFor(ctx.profile.id);
      const space = id => ctx.data.spaces.find(s => s.id === id);
      const project = id => ctx.data.projects.find(p => p.id === id);
      const resourceSpace = receipt => ctx.data.spaces.find(s => s.project === receipt?.project && s.profile === ctx.profile.id);
      const scoped = () => (ctx.data.history || []).filter(h => (h.profile || space(h.space)?.profile) === ctx.profile.id && !m.deleted.has(h.id));
      const current = () => scoped().find(h => h.id === m.expanded) || scoped().find(h => space(h.space)?.project) || scoped()[0];
      const heading = () => `<h1 tabindex="-1">History <span>· <span data-heft="content">${esc(ctx.profile.name)}</span> Profile</span></h1>`;
      const options = (list, value) => list.map(o => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
      const projects = () => ctx.data.projects.filter(p => !p.archived);
      const restoreFocus = focus => {
        if (!focus) return;
        const el = [...ctx.root.querySelectorAll('button,input,select,a')].find(n => (focus.key && n.dataset.focus === focus.key) || (focus.act && n.dataset.act === focus.act && n.dataset.id === focus.id));
        if (el) { el.focus({ preventScroll: true }); if (typeof focus.start === 'number' && el.setSelectionRange) el.setSelectionRange(focus.start, focus.end); }
      };
      const draw = () => {
        const active = document.activeElement;
        const focus = ctx.root.contains(active) ? { key: active.dataset.focus, act: active.dataset.act, id: active.dataset.id, start: active.selectionStart, end: active.selectionEnd } : null;
        const scroll = ctx.root.querySelector('.hg-scroll')?.scrollTop || 0;
        const h = current();
        if (m.state === 'delete') {
          ctx.root.innerHTML = `<section class="hg-dialog"><h1>Delete this visit?</h1><p data-heft="content">${esc(h?.title || '')}</p><p>It will leave <span data-heft="content">${esc(ctx.profile.name)}</span> Profile history, together with its recorded space. Captured Resources remain.</p><div class="hg-actions">${button('cancel-dialog', 'Cancel')}${button('confirm-delete', 'Delete visit')}</div></section>`;
          return;
        }
        if (m.state === 'profile-deletion') {
          ctx.root.innerHTML = `<section class="hg-dialog"><h1>Delete <span data-heft="content">${esc(ctx.profile.name)}</span> Profile?</h1><p>Its history and recorded spaces will be removed. Captured Project Resources remain.</p><div class="hg-actions">${button('cancel-dialog', 'Cancel')}${button('profile-delete', 'Review Profile deletion')}</div></section>`;
          return;
        }
        let edit = '';
        if (m.editor === 'filter') {
          const choices = [{ value: '', label: 'All visits in this Profile' }, ...ctx.data.spaces.filter(s => s.profile === ctx.profile.id).map(s => ({ value: `space:${s.id}`, label: `Space: ${s.name}` })), ...projects().filter(p => ctx.data.spaces.some(s => s.profile === ctx.profile.id && s.project === p.id)).map(p => ({ value: `project:${p.id}`, label: `Project: ${p.name}` }))];
          edit = `<section class="hg-edit"><label>Filter history <select data-focus="filter" name="history-filter">${options(choices, m.draftFilter)}</select></label><p>Spaces share this Profile’s history; this narrows the list.</p><div class="hg-actions">${button('apply-filter', 'Apply filter')}${button('close-edit', 'Cancel')}</div></section>`;
        } else if (m.editor === 'retention') {
          const ex = ctx.settings.explain('history.keep', { scope: 'profile' });
          edit = `<section class="hg-edit" data-setting-entry="history.keep"><p>Keep history for <strong>${esc(ex.label)}</strong> · ${esc(ex.source)}</p>${button('keep-menu', 'Keep history for', 'aria-haspopup="menu"')} ${button('close-edit', 'Close')}</section>`;
        } else if (m.editor === 'retention-review') {
          edit = `<section class="hg-edit" data-setting="history.keep" data-setting-entry="history.keep"><p>Keep history for ${esc(ctx.settings.labelOf('history.keep', m.pendingKeep))} · ${esc(ctx.settings.explain('history.keep', { scope: 'profile' }).source)}</p><p>Older visits and their recorded spaces will be removed. Captured Resources remain.</p><div class="hg-actions">${button('cancel-retention', 'Cancel')}${button('apply-retention', `Keep history for ${esc(ctx.settings.labelOf('history.keep', m.pendingKeep))}`)}</div></section>`;
        }
        let rows = scoped();
        if (m.state === 'unattributed') rows = rows.filter(x => !space(x.space)?.project);
        if (m.state === 'glance-history') rows = rows.filter(x => x.kind === 'glance');
        if (m.filter.startsWith('space:')) rows = rows.filter(x => x.space === m.filter.slice(6));
        if (m.filter.startsWith('project:')) rows = rows.filter(x => space(x.space)?.project === m.filter.slice(8));
        if (m.q) rows = rows.filter(x => `${x.title} ${x.url}`.toLowerCase().includes(m.q.toLowerCase()));
        if (m.state === 'empty' || m.state === 'search-empty') rows = [];
        let body = '';
        if (m.state === 'profile-unavailable') body = `<p>${esc(ctx.profile.name)} Profile is unavailable. Its history can’t be shown.</p>${button('retry', 'Try again')}`;
        else if (m.state === 'read-failed') body = `<p>History couldn’t be read.</p>${button('retry', 'Try again')}`;
        else {
          let day = '';
          body = rows.map(row => {
            const sp = space(row.space), expanded = m.expanded === row.id;
            let dayHead = '';
            if (day !== row.day) { day = row.day; dayHead = `<h2 data-heft="content">${esc(day)}</h2>`; }
            let detail = '';
            if (expanded) {
              const receipt = m.captured.get(row.id) || row.resource;
              if (receipt) detail = `<p role="status">Captured to <span data-heft="content">${esc(project(receipt.project)?.name || '')}</span>.</p>${resourceSpace(receipt) ? button('resource', 'Open Resource') : '<p>This Project has no space in this Profile.</p>'}`;
              else if (m.editor === 'capture') detail = `<p data-heft="content">${esc(row.url)}</p><label>Project <select data-focus="capture-project" name="capture-project">${options([{ value: '', label: 'Choose a Project' }, ...projects().map(p => ({ value: p.id, label: p.name }))], m.target)}</select></label>${m.state === 'capture-failed' ? '<p role="status">Couldn’t capture. Your history is unchanged.</p>' : ''}<div class="hg-actions">${button('capture-submit', m.state === 'capture-failed' ? 'Try again' : 'Capture to Project')}${button('close-edit', 'Cancel')}</div>`;
              else detail = `<p data-heft="content">${esc(row.url)}</p><div class="hg-actions">${button('capture-open', 'Capture to Project')}${button('delete-open', 'Delete visit')}${button('close-edit', 'Close')}</div>`;
            }
            return `${dayHead}<article class="hg-row"><div class="hg-row-main"><a href="https://${esc(row.url.replace(/^https?:\/\//, ''))}" data-act="open" data-id="${esc(row.id)}" id="hg-title-${esc(row.id)}" data-heft="content">${esc(row.title)}</a>${button('details', 'Details', `id="hg-details-${esc(row.id)}" aria-labelledby="hg-details-${esc(row.id)} hg-title-${esc(row.id)}" data-id="${esc(row.id)}" aria-expanded="${expanded}"`)}</div><p class="hg-meta"><time data-heft="content">${esc(row.at)}</time> · ${sp?.project ? `Opened in <span data-heft="content">${esc(sp.name)}</span>` : 'No Project recorded'}</p>${detail ? `<div class="hg-detail">${detail}</div>` : ''}</article>`;
          }).join('');
          if (!rows.length) body = `<p>${m.q ? `No history matches “${esc(m.q)}”.` : m.state === 'glance-history' ? 'No Glance visits are available in this Profile.' : 'No history here yet.'}</p>${m.q ? button('clear-search', 'Clear search') : ''}`;
        }
        const filterLabel = m.filter.startsWith('project:') ? project(m.filter.slice(8))?.name : space(m.filter.slice(6))?.name;
        ctx.root.innerHTML = `<main class="hg"><header>${heading()}<p>Only this Profile’s history. Nothing is captured automatically.</p><div class="hg-tools"><input type="search" aria-label="Search history" placeholder="Search history" data-focus="search" value="${esc(m.q)}">${button('filter', 'Filter history')}${button('settings', 'History settings', 'data-setting-entry="history.keep"')}</div></header>${edit}${m.state === 'glance-history' ? '<p>Window and inline Glances follow this Profile’s history policy.</p>' : ''}${m.filter ? `<p class="hg-filter"><span data-heft="content">${esc(filterLabel || '')}</span> · This Profile only ${button('clear-filter', 'Remove filter')}</p>` : ''}<section class="hg-scroll" aria-label="History visits" tabindex="-1" data-f6-region>${body}</section></main>`;
        const scroller = ctx.root.querySelector('.hg-scroll'); if (scroller) scroller.scrollTop = scroll;
        restoreFocus(focus);
      };
      const route = state => ctx.go('60-history', { variant: 'g', state });
      const closeEdit = () => { const back = m.returnTo; m.editor = ''; m.expanded = null; draw(); if (back) ctx.root.querySelector(`[data-act="${back}"]`)?.focus(); };
      ctx.root.addEventListener('input', e => { if (e.target.dataset.focus === 'search') { m.q = e.target.value; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => {
        if (e.target.name === 'history-filter') m.draftFilter = e.target.value;
        if (e.target.name === 'capture-project') m.target = e.target.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'open') { e.preventDefault(); const row = scoped().find(x => x.id === b.dataset.id); if (row) { ctx.shell.tabs.open({ title: row.title, url: row.url, site: row.site }); ctx.go('04-browsing', { variant: 'g', state: 'navigation' }); } return; }
        if (act === 'filter') { m.editor = 'filter'; m.draftFilter = m.filter; m.returnTo = 'filter'; }
        if (act === 'settings') { m.editor = 'retention'; m.returnTo = 'settings'; }
        if (act === 'apply-filter') { m.filter = m.draftFilter; m.editor = ''; }
        if (act === 'clear-filter') m.filter = '';
        if (act === 'clear-search') m.q = '';
        if (act === 'details') { m.expanded = m.expanded === b.dataset.id ? null : b.dataset.id; m.editor = ''; m.returnTo = 'details'; }
        if (act === 'capture-open') { m.editor = 'capture'; m.target ||= ''; }
        if (act === 'capture-submit') {
          if (!m.target) { ctx.announce('Choose a Project before capturing.'); ctx.root.querySelector('[name="capture-project"]')?.focus(); return; }
          // Local prototype transaction after an explicit choice; no history identity enters its receipt.
          const row = current();
          if (row) { m.captured.set(row.id, { project: m.target, title: row.title, url: row.url }); m.editor = ''; m.state = 'captured'; ctx.announce('Captured to Project.'); }
        }
        if (act === 'resource') {
          const row = current(), receipt = row && (m.captured.get(row.id) || row.resource), destination = resourceSpace(receipt);
          if (!destination) { ctx.announce('This Project has no space in this Profile. Your captured Resource is kept.'); return; }
          ctx.shell.spaces.activate(destination.id); return ctx.go('16-knowledge', {});
        }
        if (act === 'delete-open') return route('delete');
        if (act === 'confirm-delete') { const row = current(); if (row) m.deleted.add(row.id); ctx.announce('Visit deleted.'); return route('attributed'); }
        if (act === 'cancel-dialog') return route('attributed');
        if (act === 'profile-delete') return ctx.go('43-isolation', { state: 'profile-deletion-preflight' });
        if (act === 'retry') { ctx.announce('Still unavailable. Your history is unchanged.'); return; }
        if (act === 'close-edit') return closeEdit();
        if (act === 'keep-menu') {
          const ex = ctx.settings.explain('history.keep', { scope: 'profile' });
          return ctx.openMenu([{ heading: ex.text }, ...ctx.settings.values('history.keep').map(o => ({ label: o.label, value: o.value, role: 'menuitemradio', checked: ex.value === o.value, setting: 'history.keep' }))], { at: b, label: 'Keep history for', onPick: it => { m.pendingKeep = it.value; m.editor = 'retention-review'; draw(); queueMicrotask(() => ctx.root.querySelector('[data-act="cancel-retention"]')?.focus()); } });
        }
        if (act === 'cancel-retention') { m.pendingKeep = null; m.editor = 'retention'; }
        if (act === 'apply-retention') { const value = m.pendingKeep; m.pendingKeep = null; m.editor = 'retention'; ctx.settings.set('history.keep', value, { scope: 'profile', toast: `History retention changed for ${ctx.profile.name}` }); }
        draw();
      }, { signal: ctx.signal });
      ctx.settings.on('history.keep', draw);
      return {
        setState(id) {
          if (m.state === id) return draw();
          m.state = id; m.editor = ''; if (id !== 'delete') m.expanded = null;
          if (id === 'space-filter') { m.editor = 'filter'; m.draftFilter = `space:${ctx.space.id}`; }
          if (id === 'project-filter' || id === 'difficult') m.filter = ctx.project ? `project:${ctx.project.id}` : '';
          else m.filter = '';
          if (['capture', 'captured', 'capture-failed'].includes(id)) { const row = scoped().find(x => space(x.space)?.project); m.expanded = row?.id || null; m.editor = id === 'captured' ? '' : 'capture'; if (row && id === 'captured') m.captured.set(row.id, { project: ctx.project?.id || space(row.space)?.project, title: row.title, url: row.url }); }
          if (id === 'retention') m.editor = 'retention';
          if (id === 'retention-review') { m.pendingKeep = '30d'; m.editor = 'retention-review'; }
          if (id === 'search-empty') m.q = 'document verification unavailable';
          draw(); ctx.root.querySelector(id === 'delete' || id === 'profile-deletion' ? '[data-act="cancel-dialog"]' : 'h1')?.focus({ preventScroll: true });
        }, update() { m = sessionFor(ctx.profile.id); draw(); },
        onKey(combo) { if (combo === 'Escape' && (m.editor || m.expanded)) { closeEdit(); return true; } return false; },
      };
    },
  });
})();
