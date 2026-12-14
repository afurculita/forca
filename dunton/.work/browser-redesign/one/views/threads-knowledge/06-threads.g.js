// Astra · open the record. No provider access is inferred from a browser session.
(() => {
  const { esc } = DuntonKit;
  const ID = '06-threads';
  const models = new Map();
  const STATES = [
    ['rail', 'Threads kept in the Project'], ['command', 'Approved Ask opens a Thread'],
    ['active', 'Open Thread'], ['already-open', 'Already open in this space'],
    ['streaming', 'Provider is replying'], ['attention', 'Provider needs attention'],
    ['reference-only', 'Saved reference'], ['unavailable', 'Provider unavailable'],
    ['sign-in', 'Provider requests sign-in'], ['missing', 'Externally deleted'],
    ['restored', 'Restored from a saved link'], ['difficult', 'Forty stored Threads'],
    ['details', 'Thread record'], ['change-link', 'Repair the saved link'],
    ['archive', 'Archive confirmation'], ['archived', 'Thread hidden from active list'],
    ['authority', 'Selected context and access review'], ['draft', 'Unsent draft'],
  ].map(([id, label]) => ({ id, label }));
  const pageStates = new Set(['command', 'active', 'streaming', 'attention', 'restored', 'authority', 'draft']);
  const button = (act, label, primary = false, extra = '') => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" ${extra}>${esc(label)}</button>`;
  const content = value => `<span data-heft="content">${esc(value ?? '')}</span>`;
  const provider = (ctx, t) => ctx.data.sites[t.provider]?.name ?? t.provider;
  const enabled = ctx => ctx.ai.on('threads') && ctx.ai.on('provider');

  Dunton.view({
    id: ID, variant: 'g', name: 'Open the record', familiar: 'chrome',
    states: STATES, quietState: 'rail', taskState: 'authority',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    slot: { default: 'side-panel', ...Object.fromEntries([...pageStates].map(s => [s, 'page'])), archive: 'dialog' },
    settings: ['ai.feature.threads', 'ai.answers'], keys: ['Escape'],
    mount(ctx) {
      const model = () => {
        if (!models.has(ctx.contextIds)) models.set(ctx.contextIds, { selected: null, query: '', limit: 3, hidden: new Set(), drafts: {}, link: '', error: '', back: 'rail', returnFocus: null });
        return models.get(ctx.contextIds);
      };
      let m = model(), state = ctx.state;
      const collection = () => ctx.project?.id === 'halden' ? ctx.data.threadsMany : (ctx.data.threads ?? []).filter(t => t.project === ctx.project?.id);
      const key = t => t?.id ?? t?.title;
      const current = () => collection().find(t => key(t) === m.selected) ?? collection()[0];
      const source = t => (ctx.data.views[ctx.space.id] ?? []).find(v => v.kind === 'thread' && v.title === t?.title);
      const tabFor = t => ctx.shell.tabs.list().find(v => v.title === t.title && (v.site === t.provider || v.url === source(t)?.url));
      const go = (s, focus) => { m.returnFocus = focus ?? null; ctx.go(ID, { variant: 'g', state: s }); };
      const close = () => ctx.summoned ? ctx.close() : ctx.go('02-frame', { state: 'rest' });
      const back = () => go(m.back || 'rail', m.selected ? `details:${m.selected}` : null);
      const open = (t, desired = 'active') => {
        m.selected = key(t);
        const existing = tabFor(t);
        if (existing) ctx.shell.tabs.select(existing.id);
        else {
          const s = source(t);
          if (!s?.url) { m.back = state; return go('reference-only'); }
          ctx.shell.tabs.open({ title: t.title, url: s.url, site: t.provider, kind: 'thread', tooltip: `${t.title} · ${provider(ctx, t)}` });
        }
        go(desired);
      };
      const settings = (setting, search) => ctx.openSettings({ setting, search });
      function draw() {
        m = model();
        ctx.root.replaceChildren();
        if (!enabled(ctx)) {
          if (pageStates.has(state)) {
            const ordinary = ctx.shell.tabs.list().find(t => !t.view && !collection().some(x => x.title === t.title));
            if (ordinary) ctx.root.append(ctx.contentRegion('web-page', { tabId: ordinary.id }));
          }
          return;
        }
        const t = current();
        const name = ctx.project?.name;
        if (!t || !name) {
          ctx.root.innerHTML = `<section class="ag-thread" data-ai-feature="threads"><h1 tabindex="-1">Threads</h1><p>${name ? 'No conversations kept here yet.' : 'Choose a Project to see its saved conversations.'}</p>${button('home', 'Open Project Home')}${button('close', 'Close')}</section>`;
          return;
        }
        const who = provider(ctx, t), src = source(t), canOpen = !!src?.url;
        const external = canOpen ? button('external', `Open ${who}`) : '<p class="ag-meta" data-text="meta">The saved URL is not available.</p>';
        let body = '', heading = t.title, list = false;
        if (['rail', 'difficult', 'already-open'].includes(state)) {
          list = true; heading = 'Threads';
          const all = collection().filter(x => !m.hidden.has(key(x)));
          const matches = all.filter(x => `${x.title} ${provider(ctx, x)}`.toLocaleLowerCase().includes(m.query.toLocaleLowerCase()));
          body = `<label class="ag-search">Find a Thread<input type="search" aria-label="Find a Thread" value="${esc(m.query)}" autocomplete="off"></label><ul class="ag-threads" data-choice-set>${matches.slice(0, m.limit).map(x => `<li><button type="button" class="ag-title" data-open="${esc(key(x))}">${content(x.title)}</button><div class="ag-row-tail"><span data-text="meta">${content(provider(ctx, x))}${tabFor(x) ? ' · Open here' : x.state === 'other-window' ? ' · Open in another window' : ''}</span><button type="button" class="dk-link" data-details="${esc(key(x))}" aria-label="Details: ${esc(x.title)}">Details</button></div></li>`).join('')}</ul>${matches.length ? '' : '<p>No matching saved conversations.</p>'}${state === 'difficult' || m.query ? `<p class="ag-meta" data-text="meta">${matches.length} matching · ${all.length} kept</p>` : ''}${matches.length > m.limit ? button('more', 'Show more') : ''}`;
        } else if (state === 'archive') {
          heading = 'Archive this Thread?';
          body = `<p>${content(t.title)}</p><p>Hide it from active Threads. Its record remains.</p><div class="ag-actions">${button('back', 'Cancel')}${button('archive-confirm', 'Archive Thread', true)}</div>`;
        } else if (state === 'archived') {
          heading = 'Hidden from active Threads'; body = `<p>${content(t.title)}</p><p>The saved record and imported material remain.</p>${button('undo-archive', 'Undo')}${button('list', 'Back to Threads')}`;
        } else if (state === 'change-link') {
          heading = 'Change saved link'; body = `<p>${content(t.title)}</p><label>Conversation link<input type="url" aria-label="Conversation link" value="${esc(m.link)}"></label><p>Changing a link needs a review of this saved record. Nothing has changed yet.</p>${m.error ? `<p role="status">${esc(m.error)}</p>` : ''}<div class="ag-actions">${button('back', 'Cancel')}${button('review-link', 'Review link', true)}</div>`;
        } else if (state === 'missing') {
          body = `<p>${content(who)} reports this conversation was deleted.</p><p>Your saved record and imported material are still here.</p><div class="ag-actions">${button('knowledge', 'View saved material')}${button('change-link', 'Change link')}${button('archive', 'Archive Thread')}</div>`;
        } else if (state === 'unavailable' || state === 'sign-in') {
          body = `<p>${state === 'sign-in' ? `${esc(who)} asks you to sign in.` : `${esc(who)} could not be reached.`}</p><p class="ag-meta" data-text="meta">Last confirmed access is not available.</p>${external}${button('retry', state === 'sign-in' ? 'Check again' : 'Retry')}${m.error ? `<p role="status">${esc(m.error)}</p>` : ''}`;
        } else if (state === 'reference-only') {
          body = `<p>Saved link · ${content(who)}</p><p>Dunton cannot continue this conversation here.</p>${external}${button('details', 'Details')}`;
        } else if (state === 'details') {
          const ex = ctx.settings.explain('ai.feature.threads'), answers = ctx.settings.explain('ai.answers');
          body = `<p>Kept in ${content(name)}</p><p>${content(who)} · ${content(t.last)}</p>${src ? `<p class="ag-url">${content(src.url)}</p>` : '<p>The saved URL and receipt are unavailable.</p>'}<p>Closing a tab keeps this Thread in the Project.</p>${external}<div class="ag-settings"><p data-setting-entry="ai.feature.threads">${button('threads-settings', 'Threads settings')}<span class="ag-meta" data-text="meta">${esc(ex.text)}</span></p><p data-setting-entry="ai.answers">${button('answers-settings', 'Answers settings')}<span class="ag-meta" data-text="meta">${esc(answers.text)}</span></p></div>${button('back', 'Back')}`;
        } else if (state === 'authority') {
          body = '<p>No Project sources are selected.</p><p>Provider, source IDs, expiry and sending permission must be confirmed before any Project context is sent.</p><p>No active permission is recorded here.</p>' + (ctx.ai.on('runs') ? `<div data-ai-feature="runs">${button('review-context', 'Review selected context')}</div>` : '') + button('details', 'Details');
        } else if (state === 'draft') {
          body = `<p>This draft stays in this space. It has not been sent.</p><label>Unsent draft<textarea aria-label="Unsent draft" rows="5">${esc(m.drafts[key(t)] ?? '')}</textarea></label>${button('active', 'Back to conversation')}`;
        } else {
          body = `<p>${content(name)} · ${content(who)}</p>${state === 'command' ? '<p>Opened from your approved question. The conversation stays with this Project.</p>' : ''}${state === 'restored' ? '<p>Reopened from your saved link.</p>' : ''}${state === 'streaming' ? `<p role="status">${content(who)} is replying.</p>` : ''}${state === 'attention' ? `<p role="status">${content(who)} needs a response.</p>${external}` : ''}<div class="ag-actions">${button('details', 'Details')}${(state === 'restored' || t.unsent) ? button('draft', 'Review draft') : ''}</div><div class="ag-provider-document"></div>`;
        }
        ctx.root.innerHTML = `<section class="ag-thread ${pageStates.has(state) ? 'ag-thread-page' : ''}" data-ai-feature="threads"><div data-ai-feature="provider">${list ? `<p class="ag-project">${content(name)}</p>` : ''}<header><h1 tabindex="-1">${list || state === 'archive' || state === 'archived' || state === 'change-link' ? esc(heading) : content(heading)}</h1>${state === 'archive' ? '' : button('close', 'Close')}</header>${body}</div></section>`;
        const documentHost = ctx.root.querySelector('.ag-provider-document');
        if (documentHost) {
          const tab = tabFor(t);
          if (tab && src?.url) documentHost.append(ctx.contentRegion('web-page', { tabId: tab.id }));
          else if (src) documentHost.append(ctx.contentRegion('web-page', { site: src.site, title: src.title, url: src.url }));
          else documentHost.innerHTML = '<p>The provider document is unavailable. Your saved record remains.</p>';
        }
      }
      ctx.root.addEventListener('input', event => {
        const input = event.target;
        if (input.matches('[aria-label="Find a Thread"]')) {
          const start = input.selectionStart; m.query = input.value; m.limit = 3; draw();
          const field = ctx.root.querySelector('[aria-label="Find a Thread"]'); field?.focus(); field?.setSelectionRange(start, start);
        } else if (input.matches('[aria-label="Unsent draft"]')) m.drafts[key(current())] = input.value;
        else if (input.matches('[aria-label="Conversation link"]')) m.link = input.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('button'); if (!b || !enabled(ctx)) return;
        if (b.dataset.open) { const t = collection().find(x => key(x) === b.dataset.open); if (t) open(t); return; }
        if (b.dataset.details) { m.selected = b.dataset.details; m.back = state; go('details'); return; }
        const t = current();
        switch (b.dataset.act) {
          case 'close': return close();
          case 'home': return ctx.go('03-home', {});
          case 'more': m.limit += 3; redraw(); return;
          case 'back': return back();
          case 'list': return go('rail');
          case 'details': m.back = state; return go('details');
          case 'threads-settings': return settings('ai.feature.threads', 'answers');
          case 'answers-settings': return settings('ai.answers', 'answers');
          case 'external': { const s = source(t); if (s) { const existing = tabFor(t); if (existing) ctx.shell.tabs.activate(existing.id); else ctx.shell.tabs.open({ ...s }); } return; }
          case 'knowledge': return ctx.go('16-knowledge', { variant: 'g', state: 'browse' });
          case 'change-link': m.back = state; return go('change-link');
          case 'review-link': m.error = 'Source validation is unavailable. The original link is unchanged.'; redraw(); return;
          case 'retry': m.error = 'Access could not be confirmed. Your saved work is unchanged.'; redraw(); return;
          case 'archive': m.back = state; return go('archive');
          case 'archive-confirm': m.hidden.add(key(t)); go('archived'); ctx.announce('Thread hidden from this list. Its saved record remains.'); return;
          case 'undo-archive': m.hidden.delete(key(t)); return go('rail', `details:${key(t)}`);
          case 'review-context': return ctx.go('17d-run-review', {});
          case 'draft': return go('draft');
          case 'active': return open(t);
        }
      }, { signal: ctx.signal });
      function redraw() {
        const focused = document.activeElement;
        const attr = ctx.root.contains(focused) ? ['data-act', 'data-details', 'data-open', 'aria-label'].find(a => focused.hasAttribute(a)) : null;
        const value = attr ? focused.getAttribute(attr) : null;
        const selection = focused?.tagName === 'TEXTAREA' ? [focused.selectionStart, focused.selectionEnd] : null;
        draw();
        if (attr) { const target = [...ctx.root.querySelectorAll(`[${attr}]`)].find(el => el.getAttribute(attr) === value) ?? ctx.root.querySelector('h1'); target?.focus(); if (selection && target?.tagName === 'TEXTAREA') target.setSelectionRange(...selection); }
      }
      return {
        setState(id) {
          const changed = state !== id; state = id; m = model();
          if (!m.selected) m.selected = collection()[0] ? key(collection()[0]) : null;
          if (changed) m.error = '';
          if (id === 'difficult' && !m.query) { m.query = 'vendor'; m.limit = 3; }
          if (id === 'sign-in') m.selected = key(collection().find(t => t.state === 'sign-in') ?? current());
          if (id === 'missing') m.selected = key(collection().find(t => t.state === 'gone') ?? current());
          if (id === 'streaming') m.selected = key(collection().find(t => t.state === 'streaming') ?? current());
          if (enabled(ctx) && pageStates.has(id) && current()) {
            const t = current(), tab = tabFor(t), src = source(t);
            if (tab) ctx.shell.tabs.select(tab.id);
            else {
              const opened = ctx.shell.tabs.open({ title: t.title, url: src?.url ?? '', site: t.provider, kind: 'thread' }, { background: true });
              ctx.shell.tabs.select(opened);
            }
          }
          draw();
          if (enabled(ctx)) requestAnimationFrame(() => {
            if (ctx.signal.aborted) return;
            const target = m.returnFocus?.startsWith('details:') ? [...ctx.root.querySelectorAll('[data-details]')].find(b => b.dataset.details === m.returnFocus.slice(8)) : null;
            (target ?? ctx.root.querySelector(id === 'archive' ? '[data-act="back"]' : ['rail', 'difficult', 'already-open'].includes(id) ? 'input' : 'h1'))?.focus(); m.returnFocus = null;
          });
        },
        update: redraw,
        onKey(combo) { if (combo === 'Escape' && !pageStates.has(state)) { if (state === 'archive' || state === 'details' || state === 'change-link') back(); else close(); return true; } return false; },
      };
    },
  });
  Dunton.frameHook({ view: ID, variant: 'g', hook: 'menu', menu: 'project',
    items: info => info.project && info.ai.on('threads') && info.ai.on('provider') ? [{ label: 'Threads', act: 'threads-g' }] : [],
    onPick: (item, info) => { if (item.act === 'threads-g') info.go(ID, { variant: 'g', state: 'rail' }); },
  });
})();
