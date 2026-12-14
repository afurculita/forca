// 62 · Astra g · A Profile-local bookmark panel with one open editing row.
// All edits and capture receipts below are interaction-prototype state, never durable Runtime writes.
(() => {
  const { esc, icon } = DuntonKit;
  const VIEW = '62-library';
  const sessions = new Map();
  let pendingTab = null;
  let actionRoute = false;
  const STATES = [
    ['closed', 'Closed'], ['placement', 'Library placement'], ['browse', 'Your bookmarks'],
    ['empty', 'No bookmarks'], ['first-bookmark', 'First bookmark'], ['save-confirmed', 'Save confirmed'],
    ['already-bookmarked', 'Already bookmarked'], ['search', 'Search'], ['capture', 'Capture crossing'],
    ['captured', 'Captured bookmark'], ['capture-failed', 'Capture failed'], ['resurfaced', 'Contextual resurfacing · opted in'],
    ['hygiene', 'Review bookmarks'], ['repair', 'Note repair'], ['trash', 'Trash'],
    ['delete-everywhere', 'Delete bookmark and details'], ['export', 'Export field review'],
    ['index-off', 'Page-text index off'], ['private', 'Private window'], ['sensitive', 'Sensitive address'],
    ['difficult', 'Long titles and all folders'], ['collection', 'Collection filter'], ['note', 'Bookmark note'],
    ['read-later', 'Read later'],
  ].map(([id, label]) => ({ id, label }));
  const OVERLAYS = new Set(['first-bookmark', 'save-confirmed', 'already-bookmarked', 'private', 'sensitive']);
  const urlOf = b => /^[a-z][a-z\d+.-]*:/i.test(b.url ?? '') ? b.url : `https://${b.url ?? ''}`;
  const btn = (action, label, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${action}" ${attrs}>${label}</button>`;
  const content = value => `<span data-heft="content">${esc(value ?? '')}</span>`;
  const fields = [
    ['Title', 'exact', 'Title retained.'], ['URL', 'transformed', 'HTTPS added to addresses without a scheme.'],
    ['Folder', 'exact', 'Native folder path retained.'], ['Order', 'transformed', 'Grouped by folder; item order retained.'],
    ['Date saved', 'omitted', 'Dates are not supplied.'], ['Native ID', 'omitted', 'IDs are local to this Profile.'],
    ['Type', 'transformed', 'Only native bookmarks become links.'], ['Site key', 'omitted', 'Internal page identifier.'],
    ['Notes', 'omitted', 'Includes standalone notes.'], ['Collections', 'omitted', 'Includes Collection membership.'],
    ['Reading state', 'omitted', 'Read-later choices.'], ['Capture state', 'omitted', 'Project capture associations.'],
    ['Repair state', 'omitted', 'Failed note writes.'], ['Link status', 'omitted', 'Unavailable-link and duplicate flags.'],
    ['Capture excerpt', 'omitted', 'Includes saved excerpt metadata.'],
  ];

  function model(ctx) {
    if (!sessions.has(ctx.profile.id)) sessions.set(ctx.profile.id, {
      added: [], removed: new Set(), trash: [], notes: {}, collections: {}, later: new Set(), captured: {},
      q: '', folder: '', filterFolder: '', collection: '', collectionDraft: '', selected: '', project: '', note: '', status: '', edit: '',
    });
    return sessions.get(ctx.profile.id);
  }
  function records(ctx, m) { return [...(ctx.data.bookmarks?.[ctx.profile.id] ?? []), ...m.added].filter(b => !m.removed.has(b.id)); }
  function bookmarks(ctx, m) { return records(ctx, m).filter(b => b.type === 'bookmark'); }
  function selected(ctx, m) { return bookmarks(ctx, m).find(b => b.id === m.selected) ?? bookmarks(ctx, m)[0] ?? null; }
  function folders(ctx, m) { return [...new Set(records(ctx, m).map(b => b.folder).filter(Boolean))]; }
  function projects(ctx) { return ctx.data.projects.filter(p => !p.archived); }
  function folderOptions(ctx, m) { return folders(ctx, m).map(f => `<option value="${esc(f)}" ${m.folder === f ? 'selected' : ''}>${esc(f)}</option>`).join(''); }
  function projectOptions(ctx, m) { return projects(ctx).map(p => `<option value="${esc(p.id)}" ${m.project === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join(''); }
  function title(ctx) { return `<h1 tabindex="-1">Your bookmarks <span>· ${content(ctx.profile.name)} Profile</span></h1>`; }
  function header(ctx, heading) { return `<header class="ag62-head">${heading ?? title(ctx)}${btn('close', 'Close', 'aria-label="Close bookmarks"')}</header>`; }

  function row(ctx, m, b, reason = '') {
    const captured = m.captured[b.id];
    const p = ctx.data.projects.find(x => x.id === captured?.project);
    const meta = reason || (b.dead ? 'Link unavailable when last checked' : b.duplicateOf ? 'Another copy is saved' : b.folder);
    return `<li class="ag62-row"><div class="ag62-line"><a href="${esc(urlOf(b))}" data-open="${esc(b.id)}" id="ag62-title-${esc(b.id)}" data-heft="content">${esc(b.title)}</a>${btn('details', 'Details', `data-id="${esc(b.id)}" id="ag62-details-${esc(b.id)}" aria-labelledby="ag62-details-${esc(b.id)} ag62-title-${esc(b.id)}"`)}</div>
      <p class="ag62-meta">${reason || b.dead || b.duplicateOf ? esc(meta) : content(meta)}</p>
      ${p ? `<p class="ag62-meta">Also captured in ${content(p.name)} ✓</p>` : ''}
      ${m.edit === b.id ? details(ctx, m, b) : ''}</li>`;
  }
  function details(ctx, m, b) {
    return `<section class="ag62-edit" aria-label="Bookmark details"><p class="ag62-url">${content(urlOf(b))}</p>
      ${m.notes[b.id] ? `<p>${esc(m.notes[b.id])}</p>` : ''}
      <div class="ag62-actions">${btn('note', 'Add note')}${btn('add-collection', 'Add to Collection')}${btn('read-later', m.later.has(b.id) ? 'Mark read' : 'Read later')}${btn('capture', 'Capture to Project')}${btn('remove', 'Remove bookmark')}${btn('edit-close', 'Close details')}</div></section>`;
  }
  function searchSettings(ctx) {
    const ex = ctx.settings.explain('bookmarks.search', { scope: 'profile' });
    return `<section class="ag62-edit" aria-label="Bookmark search options" data-setting="bookmarks.search">
      <p>Bookmarks in the address field: ${esc(ex.label)} · ${esc(ex.source)}</p>
      ${btn('suggestions', ex.value ? 'Stop suggesting bookmarks' : 'Search my bookmarks in the address field', `role="switch" aria-label="Bookmarks in the address field" aria-checked="${ex.value}" data-setting="bookmarks.search"`)}
      <p class="ag62-meta">Page text is not indexed. Titles, folders and notes stay searchable.</p>${btn('edit-close', 'Close search options')}</section>`;
  }
  function searchReason(ctx, m, b) {
    if (!m.q.trim()) return '';
    const q = m.q.toLocaleLowerCase();
    if (b.title.toLocaleLowerCase().includes(q)) return 'Matches title';
    if (b.url?.toLocaleLowerCase().includes(q)) return 'Matches URL';
    if (b.folder?.toLocaleLowerCase().includes(q)) return 'Matches folder';
    if ((m.notes[b.id] ?? '').toLocaleLowerCase().includes(q)) return 'Matches note';
    if ((m.collections[b.id] ?? []).some(c => c.toLocaleLowerCase().includes(q))) return 'Matches Collection';
    const p = ctx.data.projects.find(p => p.id === m.captured[b.id]?.project);
    if (p?.name.toLocaleLowerCase().includes(q)) return 'Matches capture';
    return null;
  }
  function browse(ctx, m, state) {
    const empty = state === 'empty';
    const all = empty ? [] : bookmarks(ctx, m);
    const collection = records(ctx, m).find(b => b.type === 'collection' && b.id === m.collection);
    const list = all.filter(b => (!m.folder || b.folder === m.folder || b.folder?.startsWith(`${m.folder} › `)) && (!collection || collection.items?.includes(b.title) || (m.collections[b.id] ?? []).includes(collection.title)) && searchReason(ctx, m, b) !== null);
    return `${header(ctx)}<div class="ag62-body"><div class="ag62-search"><input type="search" data-field="q" aria-label="Search your bookmarks" placeholder="Search your bookmarks" value="${esc(m.q)}">${btn('options', 'Search options', 'aria-expanded="' + (m.edit === 'options') + '"')}</div>
      ${m.edit === 'options' ? searchSettings(ctx) : ''}
      <div class="ag62-line ag62-folder"><span>${m.folder ? content(m.folder) : 'All folders'}</span>${btn('folders', 'Folder actions', 'aria-haspopup="menu"')}</div>
      ${m.edit === 'filter' ? `<section class="ag62-edit"><label>Folder <select data-field="filterFolder" aria-label="Bookmark folder"><option value="">All folders</option>${folderOptions(ctx, m)}</select></label>${btn('apply-filter', 'Apply')}${btn('edit-close', 'Cancel')}</section>` : ''}
      ${m.edit === 'collections' ? collectionEditor(ctx, m) : ''}
      ${collection ? `<p class="ag62-meta">Collection: ${content(collection.title)} ${btn('clear-collection', 'Remove filter')}</p>` : ''}
      ${empty ? '<p>Bookmarks stay here, separate from Projects. Use ⌘D to bookmark a page.</p>' : `<ul class="ag62-list" aria-label="Bookmarks">${list.map(b => row(ctx, m, b, searchReason(ctx, m, b))).join('')}</ul>${list.length ? '' : '<p>No bookmarks match. Try a title, address or note.</p>'}`}
      ${m.status ? `<p role="status">${esc(m.status)}</p>` : ''}</div>`;
  }
  function collectionEditor(ctx, m) {
    const list = records(ctx, m).filter(b => b.type === 'collection' && (!m.folder || b.folder === m.folder || b.folder?.startsWith(`${m.folder} › `)));
    return `<section class="ag62-edit"><label>Collection <select aria-label="Collection" data-field="collectionDraft"><option value="">All</option>${list.map(b => `<option value="${esc(b.id)}" ${m.collection === b.id ? 'selected' : ''}>${esc(b.title)}</option>`).join('')}</select></label>${btn('apply-collection', 'Apply')}${btn('edit-close', 'Cancel')}</section>`;
  }
  function capture(ctx, m, state) {
    const b = selected(ctx, m);
    if (!b) return `${header(ctx)}<div class="ag62-body"><p>No bookmark selected.</p>${btn('browse', 'Back to bookmarks')}</div>`;
    const p = projects(ctx).find(p => p.id === m.project) ?? projects(ctx)[0];
    return `${header(ctx)}<div class="ag62-body"><h2>From your profile</h2><p>${content(b.title)}</p><p class="ag62-url">${content(urlOf(b))}</p>
      <section class="ag62-crossing"><h2>To Project</h2>${state === 'captured' ? `<p role="status">Captured to ${content(p?.name)} — visible in this Project.</p>${btn('open-resource', 'Open Resource')}` : `<label>Project <select aria-label="Capture destination Project" data-field="project">${projectOptions(ctx, m)}</select></label>
      ${state === 'capture-failed' ? '<p role="status">Couldn’t capture. Your bookmark is unchanged.</p>' : '<p class="ag62-meta">Creates a separate Project source. Your bookmark stays in this Profile.</p>'}
      <div class="ag62-actions">${btn('capture-confirm', state === 'capture-failed' ? 'Try again' : 'Capture to Project')}${btn('browse', 'Cancel')}</div>`}</section>${state === 'captured' ? btn('browse', 'Back to bookmarks') : ''}</div>`;
  }
  function exportReview(ctx) {
    return `${header(ctx, `<h1 tabindex="-1">Export your bookmarks <span>· ${content(ctx.profile.name)} Profile</span></h1>`)}
      <div class="ag62-body"><p>HTML keeps native links. Saved details need an archive.</p>
      <table class="ag62-report"><caption>bookmarks.html · field report</caption><thead><tr><th scope="col">Field</th><th scope="col">Result</th></tr></thead><tbody>${fields.map(([field, verdict, explanation]) => `<tr><th scope="row">${field}</th><td>${verdict}<span>${explanation}</span></td></tr>`).join('')}</tbody></table>
      <p>Archive unavailable. Notes and Collections won’t be exported.</p><div class="ag62-actions">${btn('export-file', 'Export bookmarks.html')}${btn('browse', 'Back to bookmarks')}</div></div>`;
  }
  function special(ctx, m, state) {
    const b = selected(ctx, m);
    if (state === 'delete-everywhere') return `<div class="ag62-dialog"><h1 tabindex="-1">Delete bookmark and details?</h1><p>${content(m.trash.find(item => item.id === m.selected)?.title ?? b?.title)}</p><p>Existing Project captures remain.</p><div class="ag62-actions">${btn('trash', 'Cancel')}${btn('delete-confirm', 'Delete bookmark and details')}</div></div>`;
    if (state === 'private' || state === 'sensitive') return `${header(ctx)}<div class="ag62-body"><p>${state === 'private' ? 'Bookmarks from a private window need a destination Profile.' : 'This address contains private information. Nothing was saved.'}</p>${state === 'private' ? `<label>Profile <select data-field="destination-profile" aria-label="Destination Profile">${ctx.data.profiles.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>${btn('choose-profile', 'Choose Profile')}` : ''}${btn('close', 'Cancel')}</div>`;
    if (OVERLAYS.has(state)) return `${header(ctx)}<div class="ag62-body"><p>${state === 'already-bookmarked' ? 'Already bookmarked' : 'Bookmarked'} in ${content(b?.folder ?? m.folder)} — saved to your profile.</p>
      ${state === 'first-bookmark' ? `<p>Search inside bookmarked pages?</p><p class="ag62-meta">Stays local — never shared with Projects.</p><div class="ag62-actions">${btn('browse', 'Keep off')}${btn('index-request', 'Search page text')}</div>` : `<div class="ag62-actions">${btn('note', 'Add note')}${btn('add-collection', 'Add to Collection')}${btn('read-later', 'Read later')}${btn('capture', 'Capture to Project')}${state === 'already-bookmarked' ? btn('copy-folder', 'Save another copy to folder…') : ''}${btn('close', 'Done')}</div>`}
      ${m.status ? `<p role="status">${esc(m.status)}</p>` : ''}</div>`;
    if (state === 'index-off') return `${header(ctx)}<div class="ag62-body"><h2>Page-text search is off</h2><p>No page-text index is kept. Titles, folders and notes remain searchable.</p>${searchSettings(ctx)}</div>`;
    if (state === 'note' || state === 'repair') return `${header(ctx)}<div class="ag62-body"><p>${content(b?.title)}</p>${state === 'repair' ? '<p role="status">Bookmark saved. Its note couldn’t be saved.</p>' : ''}<label>Note <textarea rows="4" data-field="note" aria-label="Bookmark note">${esc(m.note)}</textarea></label><div class="ag62-actions">${btn('save-note', state === 'repair' ? 'Retry note' : 'Save note')}${btn('browse', 'Cancel')}</div></div>`;
    if (state === 'trash') return `${header(ctx)}<div class="ag62-body"><h2>Trash</h2>${m.trash.length ? `<ul class="ag62-list">${m.trash.map(item => `<li class="ag62-row"><p>${content(item.title)}</p><div class="ag62-actions">${btn('restore', 'Restore', `data-id="${esc(item.id)}"`)}${btn('delete', 'Delete everywhere…', `data-id="${esc(item.id)}"`)}</div></li>`).join('')}</ul>` : '<p>No bookmarks in Trash.</p>'}${btn('browse', 'Back to bookmarks')}</div>`;
    if (state === 'resurfaced') return `${header(ctx)}<div class="ag62-body"><p>${content(b?.title)}</p><p>Same site as this page; saved in ${content(b?.folder)}.</p><p class="ag62-meta">Shown with site suggestions on. Not shared with Projects.</p><div class="ag62-actions">${btn('capture', 'Capture to Project')}${btn('close', 'Dismiss')}</div></div>`;
    if (state === 'hygiene') return `${header(ctx)}<div class="ag62-body"><h2>Review bookmarks</h2><ul class="ag62-list">${bookmarks(ctx, m).filter(b => b.dead || b.duplicateOf).map(b => row(ctx, m, b)).join('')}</ul>${btn('browse', 'Back to bookmarks')}</div>`;
    if (state === 'read-later') return `${header(ctx)}<div class="ag62-body"><h2>Read later</h2><ul class="ag62-list">${bookmarks(ctx, m).filter(b => m.later.has(b.id)).map(b => row(ctx, m, b)).join('')}</ul>${m.later.size ? '' : '<p>No bookmarks marked for later.</p>'}${btn('browse', 'Back to bookmarks')}</div>`;
    return browse(ctx, m, state);
  }

  function exportHTML(ctx, m) {
    const tree = { children: new Map(), links: [] };
    for (const b of bookmarks(ctx, m)) {
      let node = tree;
      for (const name of (b.folder ?? '').split(' › ').filter(Boolean)) {
        if (!node.children.has(name)) node.children.set(name, { children: new Map(), links: [] });
        node = node.children.get(name);
      }
      node.links.push(b);
    }
    const emit = node => `<DL><p>\n${node.links.map(b => `<DT><A HREF="${esc(urlOf(b))}">${esc(b.title)}</A>`).join('\n')}\n${[...node.children].map(([name, child]) => `<DT><H3>${esc(name)}</H3>\n${emit(child)}`).join('\n')}\n</DL><p>`;
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\n<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\n<TITLE>Bookmarks</TITLE>\n<H1>Bookmarks</H1>\n${emit(tree)}`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'bookmarks.html'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    ctx.announce('Bookmark HTML export created. See the field report for omitted details.');
  }

  Dunton.frameHook({ view: VIEW, variant: 'g', hook: 'address-end', render: () => `<button type="button" class="dk-iconbtn" aria-label="Bookmark to Library">${icon('star', 16)}</button>`, onClick: (_el, info) => { pendingTab = info.tab; info.go(VIEW, { variant: 'g', state: 'first-bookmark' }); } });
  Dunton.frameHook({ view: VIEW, variant: 'g', hook: 'menu', menu: 'browser', items: () => [{ label: 'Your bookmarks', act: 'bookmarks' }], onPick: (_item, info) => info.go(VIEW, { variant: 'g', state: 'browse' }) });
  Dunton.command({ id: 'browser-basics-g-bookmarks', label: 'Open your bookmarks', need: ['my bookmarks', 'open the Library', 'find a saved bookmark'], run: ctx => ctx.go(VIEW, { variant: 'g', state: 'browse' }) });
  Dunton.view({
    id: VIEW, variant: 'g', name: 'Your bookmarks', familiar: 'chrome', states: STATES,
    quietState: 'browse', taskState: 'export',
    slot: { default: 'side-panel', closed: 'overlay', 'first-bookmark': 'overlay', 'save-confirmed': 'overlay', 'already-bookmarked': 'overlay', private: 'overlay', sensitive: 'overlay', 'delete-everywhere': 'dialog' },
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['bookmarks.search'],
    keys: ['Escape', 'Meta+D'], summonKeys: { 'Meta+D': 'first-bookmark' },
    mount(ctx) {
      let m = model(ctx), state = ctx.state, lastState = null, returnFocus = null;
      const focusKey = el => el?.dataset?.field ? `[data-field="${el.dataset.field}"]` : el?.dataset?.act ? `[data-act="${el.dataset.act}"]${el.dataset.id ? `[data-id="${el.dataset.id}"]` : ''}` : null;
      const draw = () => {
        const active = ctx.root.contains(document.activeElement) ? document.activeElement : null;
        const focus = focusKey(active), selection = active?.selectionStart == null ? null : [active.selectionStart, active.selectionEnd];
        const scroll = ctx.root.querySelector('.ag62-body')?.scrollTop ?? 0;
        if (state === 'closed') { ctx.root.replaceChildren(); return; }
        ctx.root.dataset.ag62Size = state === 'export' || state === 'difficult' ? 'large' : 'short';
        const html = ['capture', 'captured', 'capture-failed'].includes(state) ? capture(ctx, m, state) : state === 'export' ? exportReview(ctx) : special(ctx, m, state);
        ctx.root.innerHTML = OVERLAYS.has(state) ? `<section class="ag62-overlay" aria-label="Bookmark" data-f6-region>${html}</section>` : html;
        ctx.root.querySelector('.ag62-body')?.scrollTo(0, scroll);
        const next = focus && ctx.root.querySelector(focus);
        if (next) { next.focus({ preventScroll: true }); if (selection && typeof next.setSelectionRange === 'function' ) next.setSelectionRange(...selection); }
        position();
      };
      const position = () => {
        const el = ctx.root.querySelector('.ag62-overlay'); if (!el) return;
        const r = ctx.shell.address.rect() ?? ctx.shell.page.rect();
        el.style.left = `${Math.max(12, Math.min(r.x + r.width - 360, ctx.windowSize.width - 372))}px`;
        el.style.top = `${r.y + r.height + 8}px`;
        el.style.maxHeight = `${Math.max(120, ctx.windowSize.height - r.y - r.height - 20)}px`;
      };
      const go = next => { actionRoute = true; ctx.go(VIEW, { variant: 'g', state: next }); };
      const close = () => { if (ctx.summoned) ctx.close(); else { go('closed'); ctx.shell.address.focus(); } };
      const restoreFocus = () => { const key = returnFocus; draw(); if (key) ctx.root.querySelector(key)?.focus(); };
      const saveCurrent = () => {
        const tab = pendingTab ?? ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); pendingTab = null;
        if (!tab?.url || tab.view) return;
        const found = bookmarks(ctx, m).find(b => urlOf(b) === urlOf(tab));
        if (found) { m.selected = found.id; state = 'already-bookmarked'; return; }
        const folder = m.folder || folders(ctx, m)[0] || 'Dunton › Inbox';
        const b = { id: `g-save-${m.added.length + 1}`, type: 'bookmark', title: tab.title, url: tab.url, site: tab.site, folder };
        m.added.push(b); m.selected = b.id;
        if (m.indexAsked) state = 'save-confirmed';
        ctx.toast(`Bookmarked in ${folder} — saved to your profile`, { undo: () => { m.added = m.added.filter(x => x.id !== b.id); draw(); } });
      };
      ctx.root.addEventListener('input', e => {
        const field = e.target.dataset.field; if (!field) return;
        if (field === 'destination-profile') return;
        m[field] = e.target.value;
        if (field === 'q') { draw(); const input = ctx.root.querySelector('[data-field="q"]'); input?.focus(); input?.setSelectionRange(m.q.length, m.q.length); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => { if (e.target.dataset.field && e.target.dataset.field !== 'destination-profile') m[e.target.dataset.field] = e.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const link = e.target.closest('[data-open]');
        if (link) { e.preventDefault(); const b = bookmarks(ctx, m).find(x => x.id === link.dataset.open); if (b) ctx.shell.tabs.open({ title: b.title, url: b.url, site: b.site }); return; }
        const button = e.target.closest('[data-act]'); if (!button) return;
        const act = button.dataset.act;
        if (act === 'close') return close();
        if (act === 'browse') { if (state === 'first-bookmark') m.indexAsked = true; m.edit = ''; m.status = ''; return go('browse'); }
        if (act === 'details') { returnFocus = focusKey(button); m.selected = button.dataset.id; m.edit = m.edit === m.selected ? '' : m.selected; return draw(); }
        if (act === 'options') { returnFocus = focusKey(button); m.edit = m.edit === 'options' ? '' : 'options'; return draw(); }
        if (act === 'suggestions') { ctx.settings.set('bookmarks.search', !ctx.settings.get('bookmarks.search'), { scope: 'profile', toast: 'Bookmark suggestions changed for this Profile' }); return; }
        if (act === 'edit-close') { m.edit = ''; return restoreFocus(); }
        if (act === 'folders') return ctx.openMenu([{ label: 'Change folder', act: 'filter' }, { label: 'Collection filter', act: 'collections' }, { label: 'Review bookmarks', act: 'hygiene' }, { label: 'Export bookmarks…', act: 'export' }, { label: 'Trash', act: 'trash' }], { at: button, label: 'Folder actions', onPick: item => { if (['filter', 'collections'].includes(item.act)) { m.edit = item.act; m.filterFolder = m.folder; m.collectionDraft = m.collection; returnFocus = '[data-act="folders"]'; draw(); } else go(item.act); } });
        if (act === 'apply-filter' || act === 'apply-collection') { if (act === 'apply-filter') m.folder = m.filterFolder; else m.collection = m.collectionDraft; m.edit = ''; return restoreFocus(); }
        if (act === 'clear-collection') { m.collection = ''; return draw(); }
        if (act === 'capture') { m.project ||= ctx.project?.id ?? projects(ctx)[0]?.id ?? ''; return go('capture'); }
        if (act === 'capture-confirm') { const b = selected(ctx, m); if (!b || !projects(ctx).some(p => p.id === m.project)) return; m.captured[b.id] = { project: m.project, title: b.title, url: b.url }; return go('captured'); }
        if (act === 'open-resource') { const target = ctx.data.spaces.find(s => s.project === m.project && s.profile === ctx.profile.id); if (target) { ctx.shell.spaces.activate(target.id); ctx.go('16-knowledge', {}); } else ctx.toast('Open this Project from Projects to view its captured source.'); return; }
        if (act === 'note') { m.note = m.notes[selected(ctx, m)?.id] ?? ''; return go('note'); }
        if (act === 'save-note') { const b = selected(ctx, m); if (b) m.notes[b.id] = m.note; ctx.toast('Note saved to your profile'); return go('browse'); }
        if (act === 'add-collection') { const b = selected(ctx, m), list = records(ctx, m).filter(x => x.type === 'collection'); if (!list.length) { m.status = 'No Collections in this Profile.'; return draw(); } return ctx.openMenu(list.map(c => ({ label: c.title, id: c.id })), { at: button, label: 'Add to Collection', onPick: it => { const c = list.find(x => x.id === it.id); if (b && c) m.collections[b.id] = [...new Set([...(m.collections[b.id] ?? []), c.title])]; ctx.toast('Added to Collection in your profile'); } }); }
        if (act === 'read-later') { const b = selected(ctx, m); if (b) { if (m.later.has(b.id)) m.later.delete(b.id); else m.later.add(b.id); } return go('read-later'); }
        if (act === 'remove') { const b = selected(ctx, m); if (!b) return; m.removed.add(b.id); m.trash.push(b); m.edit = ''; ctx.toast('Bookmark removed. Its saved details are in Trash.', { undo: () => { m.removed.delete(b.id); m.trash = m.trash.filter(x => x.id !== b.id); draw(); } }); return draw(); }
        if (act === 'restore') { m.removed.delete(button.dataset.id); m.trash = m.trash.filter(x => x.id !== button.dataset.id); ctx.toast('Bookmark restored to its original folder'); return draw(); }
        if (act === 'delete') { m.selected = button.dataset.id; return go('delete-everywhere'); }
        if (act === 'delete-confirm') { const id = m.selected || m.trash[0]?.id; if (!id) return go('trash'); m.removed.add(id); m.trash = m.trash.filter(x => x.id !== id); delete m.notes[id]; delete m.collections[id]; delete m.captured[id]; m.later.delete(id); return go('trash'); }
        if (act === 'trash') return go('trash');
        if (act === 'export-file') return exportHTML(ctx, m);
        if (act === 'index-request') { m.status = 'Page-text search is not available yet. Your bookmark is saved; indexing stays off.'; return draw(); }
        if (act === 'copy-folder') return ctx.openMenu(folders(ctx, m).map(folder => ({ label: folder, folder })), { at: button, label: 'Save another copy', onPick: it => { const b = selected(ctx, m); if (!b) return; const copy = { ...b, id: `g-copy-${m.added.length + 1}`, folder: it.folder }; m.added.push(copy); m.selected = copy.id; ctx.toast(`Bookmarked in ${it.folder} — saved to your profile`, { undo: () => { m.added = m.added.filter(x => x.id !== copy.id); draw(); } }); go('browse'); } });
        if (act === 'choose-profile') { pendingTab = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()) ?? null; const id = ctx.root.querySelector('[data-field="destination-profile"]')?.value; const space = ctx.data.spaces.find(s => s.profile === id && !s.project); if (space) ctx.shell.spaces.activate(space.id); m = model(ctx); go('first-bookmark'); }
      }, { signal: ctx.signal });
      ctx.settings.on('bookmarks.search', event => { const restore = ctx.root.contains(document.activeElement) || event.undo; draw(); if (restore) ctx.root.querySelector('[data-act="suggestions"]')?.focus({ preventScroll: true }); });
      ctx.shell.address.onMove(position);
      return {
        setState(id) {
          const changed = id !== lastState; if (changed) state = id; m = model(ctx);
          const fromAction = actionRoute; actionRoute = false;
          m.selected ||= bookmarks(ctx, m)[0]?.id ?? ''; m.project ||= ctx.project?.id ?? projects(ctx)[0]?.id ?? '';
          if (changed) {
            m.status = '';
            if (id === 'first-bookmark') saveCurrent();
            if (id === 'search') { m.q = 'verification'; m.folder = ''; }
            if (id === 'difficult') { m.folder = ''; m.q = ''; }
            if (id === 'collection') m.edit = 'collections';
            if (id === 'captured') { const b = selected(ctx, m); if (b) m.captured[b.id] = { project: m.project, title: b.title, url: b.url }; }
            if (id === 'trash' && !fromAction && !m.trash.length) { const b = selected(ctx, m); if (b) { m.trash.push(b); m.removed.add(b.id); } }
          }
          lastState = id; draw();
          if (changed) queueMicrotask(() => { const target = ctx.root.querySelector(id === 'delete-everywhere' ? '[data-act="trash"]' : ['browse', 'search', 'placement', 'difficult'].includes(id) ? '[data-field="q"]' : 'h1'); target?.focus({ preventScroll: true }); });
        },
        update() { m = model(ctx); draw(); },
        onKey(combo) {
          if (combo === 'Meta+D') { if (state === 'first-bookmark' || state === 'already-bookmarked') close(); else go('first-bookmark'); return true; }
          if (combo !== 'Escape') return false;
          if (m.edit) { m.edit = ''; restoreFocus(); return true; }
          if (state === 'delete-everywhere') { go('trash'); return true; }
          if (['note', 'repair', 'capture', 'capture-failed', 'export', 'hygiene'].includes(state)) { go('browse'); return true; }
          close(); return true;
        },
      };
    },
  });
})();
