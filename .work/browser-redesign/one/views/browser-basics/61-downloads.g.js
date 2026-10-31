// Astra · browser basics · API 1.1. A local current-Profile transaction, not inferred historical ownership.
(() => {
  const { esc } = DuntonKit;
  const sessions = new Map();
  const sessionFor = profile => {
    if (!sessions.has(profile)) sessions.set(profile, { state: '', q: '', edit: '', target: '', destination: '', removed: new Set(), attached: new Map(), hints: new Map(), transactions: new Map(), focusReturn: '', selected: null, warning: false });
    return sessions.get(profile);
  };
  const states = [
    ['complete', 'Complete, unattached'], ['in-progress', 'In progress'], ['profile-list', 'Profile-scoped list'],
    ['attach', 'Attach review'], ['attached', 'Attached Resource'], ['capture-hint', 'Local capture-space hint'],
    ['reopen', 'Capture-space reopening'], ['reopen-no-hint', 'Reopening without a hint'],
    ['capture-space-unavailable', 'Capture space unavailable'], ['profile-deletion', 'Profile deletion'],
    ['run-initiated', 'Run-initiated', 'acts'], ['failed', 'Failed download'], ['cancelled', 'Cancelled download'],
    ['cleanup-failed', 'Partial-file cleanup failed'], ['dangerous', 'Dangerous file warning'],
    ['attach-failed', 'Attachment failed'], ['missing-file', 'File moved or deleted'],
    ['delete-file', 'Delete file confirmation'], ['empty', 'No downloads'], ['settings', 'Download destination'],
    ['difficult', 'Blocked file and action record'],
  ].map(([id, label, needsAI]) => ({ id, label, ...(needsAI ? { needsAI } : {}) }));
  const button = (act, label, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attrs}>${label}</button>`;
  Dunton.frameHook({ view: '61-downloads', variant: 'g', hook: 'menu', menu: 'browser',
    items: () => [{ label: 'Downloads', act: 'downloads' }], onPick: (_item, info) => info.go('61-downloads', { variant: 'g', state: 'complete' }) });
  Dunton.command({ id: 'astra-browser-basics-downloads', label: 'Downloads in this Profile', need: ['find a downloaded file', 'my downloads'],
    run: ctx => ctx.go('61-downloads', { variant: 'g', state: 'complete' }) });
  Dunton.view({
    id: '61-downloads', variant: 'g', name: 'Open the file row', familiar: 'chrome', states,
    quietState: 'complete', taskState: 'attach',
    slot: { default: 'page', 'in-progress': 'overlay', 'profile-deletion': 'dialog', 'delete-file': 'dialog' },
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['downloads.folder'], keys: ['Escape'],
    mount(ctx) {
      let m = sessionFor(ctx.profile.id);
      const space = id => ctx.data.spaces.find(s => s.id === id);
      const project = id => ctx.data.projects.find(p => p.id === id);
      const prototypeFile = () => ctx.data.downloads.find(d => ctx.data.history?.some(h => h.title === d.name)) || ctx.data.downloads[0];
      const transaction = () => {
        if (!m.transactions.has(ctx.profile.id)) {
          const file = prototypeFile();
          if (!file) return null;
          const source = ctx.data.history?.find(h => h.title === file.name);
          // This simulated initiation records its actual current Profile and space. A file's Project is never consulted.
          m.transactions.set(ctx.profile.id, { ...file, id: `current-${ctx.profile.id}`, profile: ctx.profile.id, space: ctx.space.id,
            origin: source?.url.split('/')[0] || file.origin || null, url: source?.url || null, status: 'complete', project: undefined });
        }
        return m.transactions.get(ctx.profile.id);
      };
      const scoped = () => {
        const list = (ctx.data.downloads || []).filter(d => (d.profile || space(d.space)?.profile) === ctx.profile.id);
        const own = transaction();
        return [...(own ? [own] : []), ...list].filter(d => !m.removed.has(d.id || d.name));
      };
      const current = () => scoped().find(d => (d.id || d.name) === m.selected) || scoped()[0];
      const key = d => d.id || d.name;
      const receiptFor = file => file && (m.attached.get(key(file)) || file.resource);
      const resourceSpace = receipt => ctx.data.spaces.find(s => s.project === receipt?.project && s.profile === ctx.profile.id);
      const scope = () => `<span data-heft="content">${esc(ctx.profile.name)}</span> Profile`;
      const options = (list, value) => list.map(o => `<option value="${esc(o.value)}" ${o.value === value ? 'selected' : ''}>${esc(o.label)}</option>`).join('');
      const knownProjects = () => ctx.data.projects.filter(p => !p.archived);
      const handoff = state => ctx.go('61-downloads', { variant: 'g', state });
      const makeReceipt = (file, target) => ({ project: target, name: file.name, origin: file.origin, size: file.size, capturedAt: ctx.data.now });
      const rememberFocus = () => {
        const a = document.activeElement;
        return ctx.root.contains(a) ? { act: a.dataset.act, id: a.dataset.id, field: a.dataset.focus, start: a.selectionStart, end: a.selectionEnd } : null;
      };
      const restoreFocus = f => {
        if (!f) return;
        const a = [...ctx.root.querySelectorAll('button,input,select,a')].find(n => (f.field && n.dataset.focus === f.field) || (f.act && n.dataset.act === f.act && n.dataset.id === f.id));
        if (a) { a.focus({ preventScroll: true }); if (typeof f.start === 'number' && a.setSelectionRange) a.setSelectionRange(f.start, f.end); }
      };
      const runFact = () => {
        if (!ctx.ai.on('runs')) return '';
        const run = ctx.data.runs.find(r => (ctx.data.actionLog?.[r.id] || []).some(a => a.kind === 'downloaded'));
        if (!run) return '';
        return `<p data-ai-feature="runs">Run <span data-heft="content">${esc(run.id)}</span> · Download access could not be verified. ${button('action-log', 'View action log')}</p>`;
      };
      const detail = file => {
        const receipt = receiptFor(file);
        if (receipt && ['attached', 'capture-hint', 'reopen', 'reopen-no-hint', 'capture-space-unavailable'].includes(m.state)) {
          let local = '';
          const hint = m.state === 'reopen-no-hint' || m.state === 'capture-space-unavailable' ? null : m.hints.get(key(file)) || file.captureSpace;
          const sp = hint && space(hint), pr = sp && ctx.data.profiles.find(p => p.id === sp.profile);
          if (m.state === 'capture-space-unavailable') local = `<p>Capture space is unavailable.</p>${button('choose-destination', 'Open Resource in another space')}`;
          else if (sp && ['capture-hint', 'reopen'].includes(m.state)) local = `<p>Capture space: <span data-heft="content">${esc(sp.name)}</span> · <span data-heft="content">${esc(pr?.name || '')}</span> Profile</p>${sp.project === receipt.project ? button('capture-space', 'Open in capture space') : `<p>This space belongs to another Project.</p>${button('choose-destination', 'Choose a space for this Resource')}`}`;
          else if (m.state === 'reopen-no-hint') local = `${destinationEditor()}`;
          return `<div class="dg-detail"><p role="status">Attached to <span data-heft="content">${esc(project(receipt.project)?.name || '')}</span>.</p><p class="dg-meta">Source: <span data-heft="content">${esc(receipt.origin || file.origin || 'Not recorded')}</span> · <span data-heft="content">${esc(receipt.size || file.size)}</span></p>${resourceSpace(receipt) ? button('resource', 'Open Resource') : '<p>This Project has no space in this Profile.</p>'}${local}${m.edit === 'destination' && m.state !== 'reopen-no-hint' ? destinationEditor() : ''}</div>`;
        }
        if (m.edit === 'attach') return `<div class="dg-detail"><p>Attach <span data-heft="content">${esc(file.name)}</span> to a Project.</p><label>Project <select name="download-project" data-focus="project">${options([{ value: '', label: 'Choose a Project' }, ...knownProjects().map(p => ({ value: p.id, label: p.name }))], m.target)}</select></label><p>Creates a Project Resource.</p>${m.state === 'attach-failed' ? '<p role="status">Couldn’t attach. The file is still in Downloads.</p>' : ''}<div class="dg-actions">${button('attach-submit', m.state === 'attach-failed' ? 'Try again' : 'Attach to Project')}${button('close-edit', 'Cancel')}</div></div>`;
        if (m.edit === 'actions') return `<div class="dg-detail dg-actions">${button('show-folder', 'Show in folder')}${button('attach-open', 'Attach to Project')}${button('remove-record', 'Remove from list')}${button('delete-open', 'Delete file…')}${button('close-edit', 'Close')}</div>`;
        return '';
      };
      const destinationEditor = () => {
        const receipt = receiptFor(current()), destinations = ctx.data.spaces.filter(s => s.project === receipt?.project);
        return `<div class="dg-detail">${destinations.length ? `<label>Open Resource in <select name="resource-destination" data-focus="destination">${options([{ value: '', label: 'Choose a space' }, ...destinations.map(s => ({ value: s.id, label: `${s.name} · ${ctx.data.profiles.find(p => p.id === s.profile)?.name || ''} Profile` }))], m.destination)}</select></label>${button('open-destination', 'Open in selected space')}` : '<p>This Project has no available browsing space. Its Resource is kept.</p>'}</div>`;
      };
      const draw = () => {
        const focus = rememberFocus(), scroll = ctx.root.querySelector('.dg-scroll')?.scrollTop || 0, file = current();
        if (m.state === 'profile-deletion') {
          ctx.root.innerHTML = `<section class="dg-dialog"><h1>Delete ${scope()}?</h1><p>Download records and capture-space shortcuts will be removed. Attached Project Resources remain.</p><p>Choose what happens to files in the next step.</p><div class="dg-actions">${button('cancel-dialog', 'Cancel')}${button('profile-delete', 'Review files and deletion')}</div></section>`; return;
        }
        if (m.state === 'delete-file') {
          ctx.root.innerHTML = `<section class="dg-dialog"><h1>Delete this file?</h1><p data-heft="content">${esc(file?.name || '')}</p><p>Removes it from disk and ${scope()} downloads. Attached Resources remain.</p><div class="dg-actions">${button('cancel-dialog', 'Cancel')}${button('confirm-delete', 'Delete file')}</div></section>`; return;
        }
        const ex = ctx.settings.explain('downloads.folder', { scope: 'profile' });
        if (m.state === 'in-progress') {
          ctx.root.innerHTML = `<section class="dg-pop dk-on-page"><header><h1>Downloads · ${scope()}</h1>${button('close', 'Close')}</header><p>Folder: ${esc(ex.label)} · ${esc(ex.source)}</p>${file ? `<p data-heft="content">${esc(file.name)}</p><p>${file.origin ? `<span data-heft="content">${esc(file.origin)}</span> · ` : ''}Downloading · <span data-heft="content">${esc(file.size)}</span></p><progress aria-label="Download progress" value="50" max="100">50%</progress><p>From <span data-heft="content">${esc(space(file.space)?.name || '')}</span> · ${scope()}</p><div class="dg-actions">${button('cancel-download', 'Cancel download')}${button('all-downloads', 'All downloads')}</div>` : '<p>No active download.</p>'}</section>`; restoreFocus(focus); return;
        }
        let rows = scoped().filter(d => !m.q || `${d.name} ${d.origin || ''}`.toLowerCase().includes(m.q.toLowerCase()));
        if (m.state === 'empty') rows = [];
        const editor = m.edit === 'settings' ? `<section class="dg-edit" data-setting-entry="downloads.folder"><p>Save downloads to <strong>${esc(ex.label)}</strong> · ${esc(ex.source)}</p>${button('folder-menu', 'Where downloads are saved', 'aria-haspopup="menu"')} ${button('close-edit', 'Close')}</section>` : '';
        const body = rows.map(d => {
          const chosen = file && key(d) === key(file), sp = space(d.space);
          let status = 'Complete', actions = button('file-actions', 'File actions', `data-id="${esc(key(d))}" aria-label="File actions for ${esc(d.name)}" aria-expanded="${chosen && !!m.edit}"`);
          if (chosen && m.state === 'failed') { status = d.reason || 'Connection lost; partial file removed.'; actions = `${button('retry-download', 'Retry')}${button('remove-record', 'Dismiss')}`; }
          if (chosen && m.state === 'cancelled') { status = 'Cancelled. Partial file removed.'; actions = button('retry-download', 'Retry'); }
          if (chosen && m.state === 'cleanup-failed') { status = 'Cancelled. Partial file couldn’t be removed.'; actions = `${button('show-partial', 'Show partial file')}${button('retry-cleanup', 'Retry removal')}`; }
          if (chosen && ['dangerous', 'difficult'].includes(m.state)) { status = 'Blocked: couldn’t check this file.'; actions = `${button('delete-open', 'Delete file')}${button('review-warning', 'Review warning')}`; }
          if (chosen && m.state === 'missing-file') { status = 'File moved or deleted.'; actions = `${button('retry-download', 'Download again')}${button('remove-record', 'Remove from list')}`; }
          if (chosen && m.state === 'run-initiated' && ctx.ai.on('runs')) { status = 'Not started.'; actions = button('all-downloads', 'Back to downloads'); }
          const blocked = chosen && (['dangerous', 'difficult', 'failed', 'cancelled', 'cleanup-failed', 'missing-file'].includes(m.state) || (m.state === 'run-initiated' && ctx.ai.on('runs')));
          return `<article class="dg-row"><div class="dg-name">${blocked ? `<strong data-heft="content">${esc(d.name)}</strong>` : `<button type="button" class="dg-file" data-act="open-file" data-id="${esc(key(d))}" data-heft="content">${esc(d.name)}</button>`}</div><p><span data-heft="content">${esc(d.size)}</span> · ${status}</p><p class="dg-meta"><span data-heft="content">${esc(d.origin || 'Origin not recorded')}</span> · ${sp ? `From <span data-heft="content">${esc(sp.name)}</span>` : 'No space recorded'}</p>${chosen && ['run-initiated', 'difficult'].includes(m.state) ? runFact() : ''}<div class="dg-actions">${actions}</div>${chosen && m.warning ? '<p>This file has not passed the browser’s safety check. Keep it blocked or delete it.</p>' : ''}${chosen ? detail(d) : ''}</article>`;
        }).join('');
        ctx.root.innerHTML = `<main class="dg"><header><h1 tabindex="-1">Downloads <span>· ${scope()}</span></h1><p>Shared by this Profile’s spaces.</p><div class="dg-tools"><input type="search" placeholder="Search downloads" aria-label="Search downloads" data-focus="search" value="${esc(m.q)}">${button('download-settings', 'Download settings', 'data-setting-entry="downloads.folder"')}</div></header>${editor}<section class="dg-scroll" aria-label="Downloaded files" tabindex="-1" data-f6-region>${body || `<p>${m.q ? `No downloads match “${esc(m.q)}”.` : 'No downloads here yet.'}</p>${m.q ? button('clear-search', 'Clear search') : ''}`}</section></main>`;
        const s = ctx.root.querySelector('.dg-scroll'); if (s) s.scrollTop = scroll;
        restoreFocus(focus);
      };
      ctx.root.addEventListener('input', e => { if (e.target.dataset.focus === 'search') { m.q = e.target.value; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => { if (e.target.name === 'download-project') m.target = e.target.value; if (e.target.name === 'resource-destination') m.destination = e.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.id) m.selected = b.dataset.id;
        const act = b.dataset.act, file = current();
        if (act === 'download-settings') { m.edit = 'settings'; m.focusReturn = 'download-settings'; }
        if (act === 'file-actions') { m.edit = m.edit === 'actions' ? '' : 'actions'; m.focusReturn = 'file-actions'; }
        if (act === 'close-edit') { m.edit = ''; draw(); ctx.root.querySelector(`[data-act="${m.focusReturn}"]`)?.focus(); return; }
        if (act === 'clear-search') m.q = '';
        if (act === 'attach-open') { m.edit = 'attach'; m.target = ''; }
        if (act === 'attach-submit') {
          if (!m.target) { ctx.announce('Choose a Project before attaching.'); ctx.root.querySelector('[name="download-project"]')?.focus(); return; }
          if (file) { m.attached.set(key(file), makeReceipt(file, m.target)); m.hints.set(key(file), ctx.space.id); m.destination = ''; m.state = 'attached'; m.edit = ''; ctx.announce('Attached to Project.'); }
        }
        if (act === 'resource') {
          const destination = resourceSpace(receiptFor(file));
          if (!destination) { ctx.announce('This Project has no space in this Profile. Your attached Resource is kept.'); return; }
          ctx.shell.spaces.activate(destination.id); return ctx.go('16-knowledge', {});
        }
        if (act === 'choose-destination') m.edit = 'destination';
        if (act === 'open-destination') {
          const receipt = receiptFor(file), destination = space(m.destination);
          if (!destination || destination.project !== receipt?.project) { ctx.announce('Choose a space for this Project.'); return; }
          ctx.shell.spaces.activate(destination.id); return ctx.go('16-knowledge', {});
        }
        if (act === 'capture-space') { const hint = file && m.hints.get(key(file)), destination = space(hint); if (destination && destination.project === receiptFor(file)?.project) { ctx.shell.spaces.activate(hint); return ctx.go('16-knowledge', {}); } }
        if (act === 'action-log') return ctx.go('52-lease-audit', { state: 'action-log' });
        if (act === 'cancel-download') return handoff('cancelled');
        if (act === 'all-downloads' || act === 'cancel-dialog') return handoff('complete');
        if (act === 'close') { if (ctx.summoned) ctx.close(); else ctx.go('04-browsing', { variant: 'g', state: 'navigation' }); return; }
        if (act === 'retry-download') return handoff('in-progress');
        if (act === 'retry-cleanup') return handoff('cancelled');
        if (act === 'review-warning') m.warning = !m.warning;
        if (act === 'delete-open') return handoff('delete-file');
        if (act === 'confirm-delete' && file) { m.removed.add(key(file)); ctx.announce('File deleted.'); return handoff('complete'); }
        if (act === 'remove-record' && file) { const id = key(file); m.removed.add(id); m.edit = ''; draw(); ctx.toast('Removed from this list. The file stays on disk.', { undo: () => { m.removed.delete(id); draw(); } }); return; }
        if (act === 'profile-delete') return ctx.go('43-isolation', { state: 'profile-deletion-preflight' });
        if (act === 'open-file' || act === 'show-folder' || act === 'show-partial') { ctx.toast(act === 'open-file' ? 'File selected to open' : 'File selected in Downloads'); return; }
        if (act === 'folder-menu') {
          const ex = ctx.settings.explain('downloads.folder', { scope: 'profile' });
          return ctx.openMenu([{ heading: ex.text }, ...ctx.settings.values('downloads.folder').filter(o => o.value !== 'project' || ctx.project).map(o => ({ label: o.label, value: o.value, role: 'menuitemradio', checked: ex.value === o.value, setting: 'downloads.folder' }))],
            { at: b, label: 'Where downloads are saved', onPick: it => ctx.settings.set('downloads.folder', it.value, { scope: 'profile', toast: `Download destination changed for ${ctx.profile.name}` }) });
        }
        draw();
      }, { signal: ctx.signal });
      ctx.settings.on('downloads.folder', draw);
      return {
        setState(id) {
          if (m.state === id) return draw();
          m.state = id; m.edit = ''; m.warning = false;
          if (id === 'settings') { m.edit = 'settings'; m.focusReturn = 'download-settings'; }
          if (id === 'attach' || id === 'attach-failed') m.edit = 'attach';
          const file = current();
          if (file && ['attached', 'capture-hint', 'reopen', 'reopen-no-hint', 'capture-space-unavailable'].includes(id)) {
            const target = m.target || ctx.project?.id || knownProjects()[0]?.id;
            m.attached.set(key(file), makeReceipt(file, target));
            if (id !== 'reopen-no-hint') m.hints.set(key(file), ctx.space.id); else m.hints.delete(key(file));
          }
          draw(); ctx.root.querySelector(['profile-deletion', 'delete-file'].includes(id) ? '[data-act="cancel-dialog"]' : 'h1')?.focus({ preventScroll: true });
        }, update() { m = sessionFor(ctx.profile.id); draw(); },
        onKey(combo) {
          if (combo === 'Escape' && m.edit) { m.edit = ''; draw(); ctx.root.querySelector(`[data-act="${m.focusReturn || 'file-actions'}"]`)?.focus(); return true; }
          return false;
        },
      };
    },
  });
})();
