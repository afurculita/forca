// Astra · Reader mode. Source bodies are issued by core and never edited here.
(() => {
  const { esc, icon, short } = DuntonKit;
  let invokedSource = null, readerOn = false, exitCurrent = null; // the address icon toggles: it opens Reader mode, and returns to the original while it is on
  const invoke = info => { if (readerOn && exitCurrent) return exitCurrent(); invokedSource = info.tab; info.go('70-lens', { state: 'rendered', variant: 'g' }); };
  const labels = {
    quiet: 'Original page', unavailable: 'Unsupported page', sensitive: 'Sensitive page', blocked: 'Blocked page',
    rendering: 'Authorized and rendering', rendered: 'Rendered, reversible', discussion: 'Discussion fallback',
    split: 'Original beside Reader mode', anchored: 'Source anchor unavailable', appearance: 'Reader mode colours',
    'navigated-away': 'Navigated away', capture: 'Explicit capture', captured: 'Captured', mismatch: 'Extractor mismatch',
    'lost-anchor': 'Lost source anchor', denied: 'Read access denied', 'runtime-unavailable': 'Runtime unavailable',
    difficult: 'Split with long content and active access',
  };
  const appearanceClass = value => ({ page: '', light: 'light', sepia: 'paper', dark: 'dark' })[value] || '';
  Dunton.view({
    id: '70-lens', variant: 'g', name: 'Read, return, keep', familiar: 'safari', slot: 'page', tab: 'current',
    states: Object.entries(labels).map(([id, label]) => ({ id, label, ...(id === 'difficult' ? { needsAI: 'acts' } : {}) })),
    quietState: 'quiet', taskState: 'rendered', settings: ['reading.appearance'],
    keys: ['Escape', 'Control+Meta+R'], summonKeys: ['Control+Meta+R'], summonState: 'rendered',
    mount(ctx) {
      let mode = 'quiet', previousState, editing = '', destination = ctx.project?.id || '', receipt = null, readReceipt = false, contents = false;
      let originalScroll = 0, articleScroll = 0, selectedSource = null;
      const invoked = invokedSource || (ctx.summoned ? ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()) : null); invokedSource = null;
      const button = (label, act, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attrs}>${label}</button>`;
      const source = () => {
        if (selectedSource) return selectedSource;
        const wiki = ctx.data.history.find(x => x.id === 'h06');
        if (wiki) return { site: wiki.site, title: wiki.title, url: wiki.url };
        const entry = ctx.shell.tabs.list().find(t => t.site === 'wikipedia');
        return entry || { site: 'wikipedia', title: ctx.data.sites.wikipedia.name, url: '' };
      };
      const host = () => { try { return new URL(`https://${source().url.replace(/^https?:\/\//, '')}`).hostname; } catch { return ctx.data.sites[source().site]?.name || ''; } };
      const resourceSpace = () => {
        if (!receipt) return null;
        const matches = ctx.shell.spaces.list().filter(s => s.profile === ctx.profile.id && s.project === receipt.project.id);
        return matches.find(s => s.id === ctx.space.id) || matches.find(s => s.id === receipt.project.defaultSpace) || matches[0] || null;
      };
      function keepScroll() {
        originalScroll = ctx.root.querySelector('.lg-original')?.scrollTop ?? originalScroll;
        articleScroll = ctx.root.querySelector('.lg-reader')?.scrollTop ?? articleScroll;
      }
      function exit(message = '') {
        mode = 'quiet'; editing = ''; readReceipt = false; contents = false; receipt = null; draw(message);
        ctx.root.querySelector('.lg-original')?.focus({ preventScroll: true });
      }
      function appendOriginal(where, spec = source()) {
        const region = ctx.contentRegion('web-page', spec); region.classList.add('lg-fill'); where.append(region); where.scrollTop = originalScroll; // the page fills the slot, as a tab does
      }
      function draw(message = '') {
        keepScroll();
        const active = document.activeElement, activeAct = ctx.root.contains(active) ? active.dataset.act || active.dataset.field : null, activeValue = active?.dataset.value;
        const error = {
          unavailable: 'Reader mode isn’t available for this page type.', sensitive: 'Reader mode isn’t available on this sign-in page.',
          blocked: 'Reader mode isn’t available because this page is blocked.', discussion: 'Reader mode couldn’t preserve the comment links. The original discussion is shown.',
          anchored: 'The source anchor couldn’t be matched. The original page is shown.', mismatch: 'Reader mode couldn’t match this page. The original is shown.',
          'lost-anchor': 'The source anchor is no longer available. The original page is shown.', denied: 'Read access was denied for this sensitive page. The original remains open.',
          'runtime-unavailable': 'Reader mode couldn’t start. The original page remains open.',
        }[mode];
        readerOn = !(mode === 'quiet' || mode === 'navigated-away' || error); exitCurrent = exit;
        if (mode === 'quiet' || mode === 'navigated-away' || error) {
          ctx.root.innerHTML = `<div class="lg-page">${error || message ? `<div class="lg-notice" role="status">${esc(error || message)}${button('Dismiss', 'dismiss')}</div>` : ''}<div class="lg-original" tabindex="-1" aria-label="Original page"></div></div>`;
          appendOriginal(ctx.root.querySelector('.lg-original'));
          return;
        }
        const a = ctx.settings.explain('reading.appearance'), split = mode === 'split' || mode === 'difficult';
        const isRendering = mode === 'rendering';
        const scope = `<span data-heft="content">${esc(short(ctx.profile))} · ${esc(ctx.space.name)}</span>`;
        let row = '';
        if (editing === 'capture') { const dest = ctx.data.projects.find(p => p.id === destination) ?? ctx.data.projects.find(p => !p.archived); row = `<section class="lg-edit" aria-label="Capture to Project"><p>Capture to <button type="button" class="dk-btn" data-act="pick-project" aria-haspopup="menu" aria-label="Capture to Project">${esc(dest.name)}${icon('chevron', 14)}</button></p><p>Keep this article’s text and source address.</p>${DuntonKit.buttons({ secondary: { label: 'Cancel', act: 'close-edit' }, primary: { label: 'Capture', act: 'keep' } })}</section>`; }
        if (receipt) {
          const targetSpace = resourceSpace();
          row = `<section class="lg-edit" role="status">Captured to <span data-heft="content">${esc(receipt.project.name)}</span>.<p>Source: <span data-heft="content">${esc(receipt.source.url)}</span></p>${targetSpace ? `<p>Opens in <span data-heft="content">${esc(short(ctx.profile))} · ${esc(targetSpace.name)}</span>.</p>${button('Open Resource', 'resource')}` : `<p>No space for this Project in <span data-heft="content">${esc(short(ctx.profile))}</span>. The Resource remains saved.</p>`}${button('Close receipt', 'close-edit')}</section>`;
        }
        const notice = isRendering ? `<div class="lg-notice" role="status">Preparing this page for reading. ${button('Read receipt', 'receipt')}${button('Continue reading', 'ready')}</div>` : '';
        const audit = readReceipt ? `<section class="lg-edit">${esc(host())} · Public article · You · This document · Allowed.<p>Duration: 2 seconds. Access ends on navigation.</p>${button('Close read receipt', 'receipt')}</section>` : '';
        ctx.root.innerHTML = `<div class="lg-page" tabindex="-1"><header class="lg-bar"><span class="lg-origin">${icon('reader', 16)} Reader mode · ${esc(host())}</span>${!isRendering ? `<button type="button" class="dk-iconbtn" data-act="options" aria-haspopup="menu" aria-label="Reading options" data-setting-entry="reading.appearance">${icon('more', 16)}</button>` : ''}${DuntonKit.closeButton('Reader mode', { act: 'original' })}</header>${row}${notice}${audit}<div class="lg-panes ${split ? 'lg-split' : ''}">${split ? `<section class="lg-pane"><p class="lg-caption">Original · ${scope}</p><div class="lg-original" tabindex="0" aria-label="Original page"></div></section>` : ''}<section class="lg-pane">${split ? `<p class="lg-caption">Reader mode · ${scope}</p>` : ''}<div class="lg-reader ${appearanceClass(a.value)}" tabindex="0" aria-label="Reader mode article"></div></section></div></div>`;
        if (split) appendOriginal(ctx.root.querySelector('.lg-original'));
        if (!isRendering) {
          const article = ctx.contentRegion('article', source());
          ctx.root.querySelector('.lg-reader').append(article);
          if (contents) {
            // Read headings without changing the core-issued region. This is navigation within the projection only.
            const headings = [...article.querySelectorAll('h1,h2,h3')];
            const nav = document.createElement('nav'); nav.className = 'lg-contents'; nav.setAttribute('aria-label', 'Article contents');
            nav.innerHTML = headings.map((h, i) => button(esc(h.textContent), 'heading', `data-index="${i}"`)).join('');
            ctx.root.querySelector('.lg-reader').prepend(nav);
          }
          ctx.root.querySelector('.lg-reader').scrollTop = articleScroll;
        }
        if (activeAct) [...ctx.root.querySelectorAll('[data-act], [data-field]')].find(n => (n.dataset.act || n.dataset.field) === activeAct && (!activeValue || n.dataset.value === activeValue))?.focus({ preventScroll: true });
      }
      function openEdit(which) {
        editing = which; receipt = null; draw();
        if (which === 'capture') ctx.root.querySelector('[data-act="pick-project"]')?.focus();
      }
      // One menu for reading: colours, contents, open beside, capture. Return is the first row and the address icon.
      function openOptions() {
        const at = ctx.root.querySelector('[data-act="options"]'); if (!at) return;
        const a = ctx.settings.explain('reading.appearance'), split = mode === 'split' || mode === 'difficult';
        ctx.openMenu([{ label: 'Return to original', shortcut: 'Esc', act: 'original' }, 'separator',
          { heading: `Reader mode colours${a.source ? ` · ${a.source}` : ''}` },
          ...ctx.settings.values('reading.appearance').map(o => ({ label: o.label, role: 'menuitemradio', checked: a.value === o.value, act: 'colour', value: o.value, setting: 'reading.appearance' })),
          'separator', { label: 'Contents', role: 'menuitemcheckbox', checked: contents, act: 'contents' }, { label: split ? 'Full page' : 'Open beside original', act: 'split' }, { label: 'Capture to a Project…', act: 'capture' }],
          { at, label: 'Reading options', onPick: it => act(it.act, it) });
      }
      function act(act, b) {
        if (act === 'original' || act === 'dismiss') return exit();
        if (act === 'options') return openOptions();
        if (act === 'pick-project') return ctx.openMenu(ctx.data.projects.filter(p => !p.archived).map(p => ({ label: p.name, role: 'menuitemradio', checked: p.id === destination, value: p.id })), { at: ctx.root.querySelector('[data-act="pick-project"]'), label: 'Capture to Project', onPick: it => { destination = it.value; draw(); ctx.root.querySelector('[data-act="pick-project"]')?.focus(); } });
        if (act === 'capture') return openEdit('capture');
        if (act === 'close-edit') { editing = ''; receipt = null; draw(); ctx.root.querySelector('[data-act="options"]')?.focus(); return; }
        if (act === 'colour') return ctx.settings.set('reading.appearance', b.value, { scope: 'profile', toast: `Reader mode colours: ${ctx.settings.labelOf('reading.appearance', b.value)}, in ${short(ctx.profile)}` });
        if (act === 'contents') { contents = !contents; draw(); return; }
        if (act === 'heading') { const h = ctx.root.querySelectorAll('.lg-reader article h1,.lg-reader article h2,.lg-reader article h3')[Number(b.index)]; h?.scrollIntoView({ block: 'start' }); ctx.root.querySelector('.lg-reader')?.focus({ preventScroll: true }); return; }
        if (act === 'split') { mode = mode === 'split' || mode === 'difficult' ? 'rendered' : 'split'; draw(); return; }
        if (act === 'receipt') { readReceipt = !readReceipt; draw(); return; }
        if (act === 'ready') { mode = 'rendered'; draw(); return; }
        if (act === 'keep') {
          const project = ctx.data.projects.find(p => p.id === destination) || ctx.data.projects.find(p => !p.archived);
          receipt = { project, source: { ...source() } }; editing = ''; mode = 'captured'; draw(); ctx.announce(`Captured to ${project.name}`); return;
        }
        if (act === 'resource') {
          const targetSpace = resourceSpace();
          if (!targetSpace) { draw(); ctx.announce('No space for this Project in this Profile. The Resource remains saved.'); return; }
          if (ctx.shell.spaces.activate(targetSpace.id)) ctx.go('16-knowledge', {});
          else { draw(); ctx.announce('This Project’s space is unavailable. The Resource remains saved.'); }
          return;
        }
      }
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('[data-act]'); if (!b) return;
        act(b.dataset.act, { value: b.dataset.value, index: b.dataset.index });
      }, { signal: ctx.signal });
      ctx.shell.page.onNav(() => { if (mode === 'quiet') return false; exit(); return false; });
      ctx.shell.tabs.onActivate(() => { receipt = null; editing = ''; mode = 'quiet'; return false; });
      ctx.settings.on('reading.appearance', draw);
      return {
        setState(id) {
          if (previousState === id) { draw(); return; } previousState = id; mode = id === 'appearance' ? 'rendered' : id; editing = id === 'capture' ? 'capture' : ''; receipt = null; contents = false; readReceipt = false;
          if (id === 'discussion') { const entry = ctx.data.history.find(h => h.site === 'hn'); selectedSource = entry ? { site: entry.site, title: entry.title, url: entry.url } : { site: 'hn', title: ctx.data.sites.hn.name, url: '' }; } else { const active = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); selectedSource = invoked || (['quiet', 'navigated-away'].includes(id) && active && !active.view ? { site: active.site, title: active.title, url: active.url } : null); }
          if (invoked && id === 'rendered' && !['wikipedia', 'nature'].includes(invoked.site)) mode = invoked.site === 'hn' ? 'discussion' : 'unavailable';
          if (id !== 'navigated-away') {
            const spec = source(), existing = ctx.shell.tabs.list().find(t => t.url === spec.url);
            if (existing) ctx.shell.tabs.select(existing.id); else { const tabId = ctx.shell.tabs.open(spec, { background: true }); ctx.shell.tabs.select(tabId); }
          }
          if (id === 'captured') receipt = { project: ctx.project || ctx.data.projects.find(p => !p.archived), source: { ...source() } };
          ctx.shell.status({ leaseShown: id === 'difficult' && ctx.ai.on('runs') }); draw();
          if (id === 'appearance') requestAnimationFrame(openOptions);
          else if (id !== 'quiet' && id !== 'navigated-away') ctx.root.querySelector('[data-act="ready"], [data-act="dismiss"], .lg-page')?.focus({ preventScroll: true }); // the page itself: no ring, and Tab reaches Reading options first
        },
        update() { ctx.shell.status({ leaseShown: mode === 'difficult' && ctx.ai.on('runs') }); draw(); },
        onKey(combo) {
          if (combo === 'Control+Meta+R') { if (mode === 'quiet') { mode = ['wikipedia', 'nature'].includes(source().site) ? 'rendered' : source().site === 'hn' ? 'discussion' : 'unavailable'; draw(); } else exit(); return true; }
          if (combo === 'Escape') { if (editing || contents || receipt || readReceipt) { editing = ''; contents = false; receipt = null; readReceipt = false; draw(); ctx.root.querySelector('[data-act="options"]')?.focus(); } else if (mode !== 'quiet') exit(); else return false; return true; }
          return false;
        },
        unmount() { receipt = null; selectedSource = null; readerOn = false; exitCurrent = null; },
      };
    },
  });
  Dunton.frameHook({ view: '70-lens', variant: 'g', hook: 'menu', menu: 'browser', items: () => [{ label: 'Reader mode', shortcut: '⌃⌘R' }], onPick: (_, info) => invoke(info) });
  Dunton.frameHook({ view: '70-lens', variant: 'g', hook: 'address-end', render: info => ['wikipedia', 'hn', 'nature'].includes(info.tab?.site) ? `<button type="button" class="dk-iconbtn" aria-label="${readerOn ? 'Return to original' : 'Reader mode'}" aria-pressed="${readerOn}">${icon('reader')}</button>` : '', onClick: (_, info) => invoke(info) });
  Dunton.command({ id: 'astra-browser-basics-reader', label: 'Reader mode', need: ['read this page', 'Reader mode', 'article without distractions'], run: ctx => { invokedSource = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); ctx.go('70-lens', { state: 'rendered', variant: 'g' }); } });
})();
