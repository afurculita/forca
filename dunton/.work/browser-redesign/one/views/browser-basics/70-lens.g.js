// Astra · Reading view (UX build 8: the name, the offer, the Aa panel, a layout per kind of page, Arrange this page).
// Source bodies are issued by core and never edited here; layouts read the issued page and show its own words.
(() => {
  const { esc, icon, short } = DuntonKit;
  // The reading layouts by site; a page none fits can be arranged by the model on this Mac (a normal Run, conflict 12).
  const LAYOUT = { wikipedia: 'article', nature: 'article', hn: 'discussion', idealista: 'product' };
  const KIND = { article: 'Article', discussion: 'Discussion', product: 'Product', arranged: 'Arranged' };
  const NO_MODEL = ['persona', 'onfido', 'formsgov', 'gmail']; // sensitive routes: never arranged
  const hostOfUrl = url => (url ?? '').replace(/^[a-z]+:\/\//, '').split('/')[0];
  const canArrange = (site, ai) => !!site && !LAYOUT[site] && !NO_MODEL.includes(site) && !!ai?.on?.('runs');
  const OFFER_WORD = { offer: 'Offer it', always: 'Always', never: 'Never' };
  let invokedSource = null, readerOn = false, exitCurrent = null, offerUp = false; // the address icon toggles: it opens Reading view, and returns to the page while it is on
  const invoke = info => { if (readerOn && exitCurrent) return exitCurrent(); invokedSource = info.tab; info.go('70-lens', { state: 'rendered', variant: 'g' }); };
  const labels = {
    quiet: 'Original page', offer: 'A long article offers Reading view', unavailable: 'Unsupported page', sensitive: 'Sensitive page', blocked: 'Blocked page',
    rendering: 'Authorized and rendering', rendered: 'Article, reversible', settings: 'Reading view settings', discussion: 'A discussion', product: 'A product page',
    arrange: 'No layout fits: Arrange this page', arranged: 'Arranged, the page’s own words',
    split: 'Original beside Reading view', anchored: 'Source anchor unavailable', appearance: 'Reading view colours',
    'navigated-away': 'Navigated away', capture: 'Explicit capture', captured: 'Captured', mismatch: 'Extractor mismatch',
    'lost-anchor': 'Lost source anchor', denied: 'Read access denied', 'runtime-unavailable': 'Runtime unavailable',
    difficult: 'Split with long content and active access',
  };
  const NEEDS_ACTS = ['difficult', 'arrange', 'arranged'];
  const appearanceClass = value => ({ page: '', light: 'light', sepia: 'paper', dark: 'dark' })[value] || '';
  Dunton.view({
    id: '70-lens', variant: 'g', name: 'Read, return, keep', familiar: 'safari', slot: 'page', tab: 'current',
    states: Object.entries(labels).map(([id, label]) => ({ id, label, ...(NEEDS_ACTS.includes(id) ? { needsAI: 'acts' } : {}) })),
    quietState: 'quiet', taskState: 'rendered', settings: ['reading.appearance', 'reading.offer'],
    keys: ['Escape', 'Control+Meta+R'], summonKeys: ['Control+Meta+R'], summonState: 'rendered',
    mount(ctx) {
      let mode = 'quiet', layout = 'article', previousState, editing = '', destination = ctx.project?.id || '', receipt = null, readReceipt = false, contents = false;
      let panel = null, fromOffer = false, collapsed = false, askKeep = false, arrangeTimer = 0, chromeKey = '';
      let originalScroll = 0, articleScroll = 0, selectedSource = null;
      const invoked = invokedSource || (ctx.summoned ? ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()) : null); invokedSource = null;
      const button = (label, act, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attrs}>${label}</button>`;
      const pageOf = site => { const h = ctx.data.history.find(x => x.site === site) ?? Object.values(ctx.data.views ?? {}).flat().find(x => x?.site === site); return h ? { site, title: h.title, url: h.url } : { site, title: ctx.data.sites[site]?.name ?? site, url: '' }; };
      const source = () => {
        if (selectedSource) return selectedSource;
        const wiki = ctx.data.history.find(x => x.id === 'h06');
        if (wiki) return { site: wiki.site, title: wiki.title, url: wiki.url };
        const entry = ctx.shell.tabs.list().find(t => t.site === 'wikipedia');
        return entry || { site: 'wikipedia', title: ctx.data.sites.wikipedia.name, url: '' };
      };
      const host = () => hostOfUrl(source().url) || ctx.data.sites[source().site]?.name || '';
      // Which layout fits a page: one of the reading layouts, Arrange (Agent Runs and Runs on, never a sensitive route), or none.
      const fit = spec => (LAYOUT[spec.site] ? { mode: 'rendered', layout: LAYOUT[spec.site] } : canArrange(spec.site, ctx.ai) ? { mode: 'arrange', layout: 'arranged' } : { mode: 'unavailable', layout: 'article' });
      const resourceSpace = () => {
        if (!receipt) return null;
        const matches = ctx.shell.spaces.list().filter(s => s.profile === ctx.profile.id && s.project === receipt.project.id);
        return matches.find(s => s.id === ctx.space.id) || matches.find(s => s.id === receipt.project.defaultSpace) || matches[0] || null;
      };
      function keepScroll() {
        originalScroll = ctx.root.querySelector('.lg-original')?.scrollTop ?? originalScroll;
        articleScroll = ctx.root.querySelector('.lg-reader')?.scrollTop ?? articleScroll;
      }
      // The address end shows the labelled offer while it is up, the book icon otherwise: redraw the chrome when that changes.
      function syncChrome() { const k = `${offerUp}|${readerOn}|${mode === 'difficult'}`; if (k === chromeKey) return; chromeKey = k; ctx.shell.status({ leaseShown: mode === 'difficult' && ctx.ai.on('runs') }); }
      function exit(message = '') {
        clearTimeout(arrangeTimer); mode = 'quiet'; editing = ''; readReceipt = false; contents = false; receipt = null; panel = null; fromOffer = false; askKeep = false; draw(message);
        ctx.root.querySelector('.lg-original')?.focus({ preventScroll: true });
      }
      function appendOriginal(where, spec = source()) {
        const region = ctx.contentRegion('web-page', spec); region.classList.add('lg-fill'); where.append(region); where.scrollTop = originalScroll; // the page fills the slot, as a tab does
      }
      // ── the layouts: the page's own words (data-heft content), each item with a way back to where it is on the page ──
      const onPage = text => `<button type="button" class="dk-btn dk-quiet lg-on" data-act="on-page" data-text="${esc(text.slice(0, 80))}">on page</button>`;
      const words = s => `<span data-heft="content">${esc(s)}</span>`;
      const issued = () => ctx.contentRegion('web-page', source()); // read only: never attached, never changed
      const txt = (el, sel) => el.querySelector(sel)?.textContent.replace(/\s+/g, ' ').trim() ?? '';
      function discussionHTML() {
        const src = issued(), all = [...src.querySelectorAll('.c')].map(c => ({ by: txt(c, '.by'), text: txt(c, 'p'), reply: c.matches('.l1, .l2') }));
        const tops = []; for (const c of all) { if (!c.reply || !tops.length) tops.push({ ...c, replies: [] }); else tops[tops.length - 1].replies.push(c); }
        const one = (c, cls) => `<div class="lg-c ${cls}"><p class="lg-by">${words(c.by)} ${onPage(c.text)}</p><p>${words(c.text)}</p></div>`;
        return `<article class="lg-layout"><h1>${words(txt(src, 'h1') || source().title)}</h1><p class="lg-meta">${words(txt(src, '.sub'))}</p>
          <div class="lg-tools"><span>${all.length} comments, ${tops.length} top comments</span>${button(collapsed ? 'Show all replies' : 'Collapse all replies', 'collapse')}${button('Next top comment ↓', 'next-top')}</div>
          ${tops.map((t, i) => `<section class="lg-top" tabindex="-1" data-top="${i}">${one(t, '')}${t.replies.length ? (collapsed ? `<p class="lg-hidden">${t.replies.length} ${t.replies.length === 1 ? 'reply' : 'replies'} hidden</p>` : t.replies.map(r => one(r, 'lg-reply')).join('')) : ''}</section>`).join('')}</article>`;
      }
      function productHTML() {
        const src = issued(), facts = [...src.querySelectorAll('.facts span')].map(s => s.textContent.trim()), about = [...src.querySelectorAll('.site-wrap > p')].map(p => p.textContent.trim());
        return `<article class="lg-layout"><h1>${words(txt(src, 'h1') || source().title)}</h1><p class="lg-price">${words(txt(src, '.price'))}</p>
          <h2>Key facts</h2><ul class="lg-facts">${facts.map(f => `<li>${words(f)} ${onPage(f)}</li>`).join('')}</ul>
          ${about.length ? `<h2>About it</h2>${about.map(p => `<p>${words(p)} ${onPage(p)}</p>`).join('')}` : ''}
          <p class="lg-left">Left out: the site’s menu and the photo strip. ${button('Show them', 'split')}</p></article>`;
      }
      function arrangedHTML() {
        const src = issued(), meta = [...src.querySelectorAll('.meta span')].map(s => s.textContent.trim()), ps = [...src.querySelectorAll('.site-wrap > p')].map(p => p.textContent.trim());
        const keys = ['Status', 'Priority', 'Assignee', 'Cycle'];
        const keep = askKeep ? `<section class="lg-edit" aria-label="Use this arrangement again"><p><b>Use this arrangement on ${esc(host())} next time?</b></p><p>It is saved on this Mac, and the page is not sent again.</p>${DuntonKit.buttons({ secondary: { label: 'Just this once', act: 'keep-once' }, primary: { label: 'Use it next time', act: 'keep-always' } })}</section>` : '';
        return `<article class="lg-layout"><p class="lg-meta">Arranged by Dunton. The words are the page’s own.</p><h1>${words(txt(src, 'h1') || source().title)}</h1>
          ${meta.length ? `<h2>Key facts</h2><dl class="lg-facts">${meta.map((m, i) => `<div><dt>${keys[i] ?? 'Also'}</dt><dd>${words(m)} ${onPage(m)}</dd></div>`).join('')}</dl>` : ''}
          ${ps[0] ? `<h2>What it says</h2><p>${words(ps[0])} ${onPage(ps[0])}</p>` : ''}${ps[1] ? `<h2>Latest</h2><p>${words(ps[1])} ${onPage(ps[1])}</p>` : ''}
          <p class="lg-left">Left out: the site’s menu. ${button('Show them', 'split')}</p></article>${keep}`;
      }
      const arrangeHTML = () => `<section class="lg-arrange" aria-labelledby="lg-arr-h"><h2 class="dk-head" id="lg-arr-h">None of the reading layouts fit this page</h2>
        <p>Dunton can arrange it for reading. It finds the title, the key facts and the latest words, and shows the page’s own words in a clean layout. Nothing is rewritten, and each item links to where it is on the page.</p>
        <dl class="lg-facts"><div><dt>Done by</dt><dd>The model on this Mac</dd></div><div><dt>What it reads</dt><dd>The text you can see on this page</dd></div><div><dt>What is kept</dt><dd>Nothing, unless you choose to use it again</dd></div></dl>
        ${DuntonKit.buttons({ primary: { label: 'Arrange this page', act: 'arrange' } })}<p class="lg-foot">Choose a different model in Settings › Answers. In Banking only the model on this Mac is used.</p></section>`;
      // ── the Aa panel: the offer per site, space and Profile (the most specific wins), then Look (Profile only, conflict 11) ──
      const LEVELS = () => [['site', 'This site', host()], ['space', 'This space', ctx.space.name], ['profile', 'Everywhere', `${short(ctx.profile)} Profile`]];
      const FROM = { site: 'set for this site', space: 'set for this space', profile: 'your Profile default', default: 'your Profile default' };
      const radio = (act, value, label, on) => `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-act="${act}" data-value="${esc(value)}">${esc(label)}</button>`;
      function panelHTML() {
        const site = host(), at = sc => ctx.settings.explain('reading.offer', { scope: sc, site: sc === 'site' ? site : undefined });
        const stored = at(panel).stored, picked = panel === 'profile' ? at('profile').value : stored ?? 'follow';
        const opts = [...(panel === 'profile' ? [] : [['follow', panel === 'site' ? 'Follow this space' : 'Follow everywhere']]), ...ctx.settings.values('reading.offer').map(o => [o.value, o.label])];
        const eff = ctx.settings.explain('reading.offer', { site }), from = eff.from === 'default' ? 'profile' : eff.from;
        const over = ['site', 'space', 'profile'].slice(['site', 'space', 'profile'].indexOf(from) + 1).map(sc => (sc === 'profile' ? `everywhere (${OFFER_WORD[at('profile').value]})` : at(sc).stored !== undefined ? `this space (${OFFER_WORD[at(sc).stored]})` : null)).filter(Boolean);
        const look = ctx.settings.explain('reading.appearance', { scope: 'profile' });
        return `<section class="lg-panel" role="group" aria-labelledby="lg-panel-h"><header class="lg-panel-head"><h2 class="dk-head" id="lg-panel-h">Reading view settings</h2>${DuntonKit.closeButton('Reading view settings', { act: 'panel-close' })}</header>
          <div class="lg-tabs" role="tablist" aria-label="Where this applies">${LEVELS().map(([id, l, sub]) => `<button type="button" role="tab" id="lg-tab-${id}" aria-selected="${id === panel}" tabindex="${id === panel ? 0 : -1}" aria-controls="lg-tabpanel" data-act="level" data-value="${id}"><span>${l}</span><small data-heft="content" data-text="meta">${esc(sub)}</small></button>`).join('')}</div>
          <div role="tabpanel" id="lg-tabpanel" aria-labelledby="lg-tab-${panel}"><p class="lg-q" id="lg-q">When a page can be read this way</p>
          <div class="dk-seg lg-seg" role="radiogroup" aria-labelledby="lg-q">${opts.map(([v, l]) => radio('pick-offer', v, l, picked === v)).join('')}</div></div>
          <div class="lg-wins" role="status"><p><b>On this page: ${esc(OFFER_WORD[eff.value])}, ${FROM[eff.from]}.</b></p><p>${over.length ? `It wins over ${over.join(' and ')}. The most specific setting wins.` : 'Nothing more specific is set.'}</p></div>
          <p class="lg-q" id="lg-look">Look${look.source ? ` · ${esc(look.source)}` : ''}</p>
          <div class="dk-seg lg-seg" role="radiogroup" aria-labelledby="lg-look">${ctx.settings.values('reading.appearance').map(o => radio('pick-look', o.value, o.label, look.value === o.value)).join('')}</div></section>`;
      }
      function draw(message = '') {
        keepScroll();
        const active = document.activeElement, activeAct = ctx.root.contains(active) ? active.dataset.act || active.dataset.field : null, activeValue = active?.dataset.value;
        const error = {
          unavailable: 'Reading view isn’t available for this page type.', sensitive: 'Reading view isn’t available on this sign-in page.',
          blocked: 'Reading view isn’t available because this page is blocked.',
          anchored: 'The source anchor couldn’t be matched. The original page is shown.', mismatch: 'Reading view couldn’t match this page. The original is shown.',
          'lost-anchor': 'The source anchor is no longer available. The original page is shown.', denied: 'Read access was denied for this sensitive page. The original remains open.',
          'runtime-unavailable': 'Reading view couldn’t start. The original page remains open.',
        }[mode];
        offerUp = mode === 'offer'; readerOn = !(mode === 'quiet' || mode === 'offer' || mode === 'navigated-away' || error); exitCurrent = exit; syncChrome();
        if (!readerOn) {
          const ad = ctx.shell.anchor('address'), pr = ctx.shell.page.rect(), left = !!ad && ad.x + ad.width < pr.x + 40; // the address sits left of the page (Sidebar): the note sits left too
          const offer = offerUp ? `<section class="lg-offer${left ? ' lg-offer-left' : ''}" tabindex="-1" aria-labelledby="lg-offer-h"><h2 class="dk-head" id="lg-offer-h">This is a long article</h2><p>Reading view shows just the text and pictures, without ads and menus.</p>${DuntonKit.buttons({ secondary: { label: 'Not on this site', act: 'offer-never' }, primary: { label: 'Read it this way', act: 'offer-read' } })}<p class="lg-foot">You see this note once. After that, Reading view is the book button in the address.</p></section>` : '';
          ctx.root.innerHTML = `<div class="lg-page">${offer}${error || message ? `<div class="lg-notice" role="status">${esc(error || message)}${button('Dismiss', 'dismiss')}</div>` : ''}<div class="lg-original" tabindex="-1" aria-label="Original page"></div></div>`;
          appendOriginal(ctx.root.querySelector('.lg-original'));
          return;
        }
        const a = ctx.settings.explain('reading.appearance'), split = mode === 'split' || mode === 'difficult';
        const plain = mode === 'rendering' || mode === 'arrange' || mode === 'arranging'; // nothing to set yet: the way back only
        const scope = `<span data-heft="content">${esc(short(ctx.profile))} · ${esc(ctx.space.name)}</span>`;
        let row = '';
        if (editing === 'capture') { const dest = ctx.data.projects.find(p => p.id === destination) ?? ctx.data.projects.find(p => !p.archived); row = `<section class="lg-edit" aria-label="Capture to Project"><p>Capture to <button type="button" class="dk-btn" data-act="pick-project" aria-haspopup="menu" aria-label="Capture to Project">${esc(dest.name)}${icon('chevron', 14)}</button></p><p>Keep this page’s text and source address.</p>${DuntonKit.buttons({ secondary: { label: 'Cancel', act: 'close-edit' }, primary: { label: 'Capture', act: 'keep' } })}</section>`; }
        if (receipt) {
          const targetSpace = resourceSpace();
          row = `<section class="lg-edit" role="status">Captured to <span data-heft="content">${esc(receipt.project.name)}</span>.<p>Source: <span data-heft="content">${esc(receipt.source.url)}</span></p>${targetSpace ? `<p>Opens in <span data-heft="content">${esc(short(ctx.profile))} · ${esc(targetSpace.name)}</span>.</p>${button('Open Resource', 'resource')}` : `<p>No space for this Project in <span data-heft="content">${esc(short(ctx.profile))}</span>. The Resource remains saved.</p>`}${button('Close receipt', 'close-edit')}</section>`;
        }
        const notice = mode === 'rendering' ? `<div class="lg-notice" role="status">Preparing this page for reading. ${button('Read receipt', 'receipt')}${button('Continue reading', 'ready')}</div>`
          : mode === 'arranging' ? '<div class="lg-notice" role="status">Finding the parts of this page… On this Mac, about 5 seconds.</div>' : '';
        const audit = readReceipt ? `<section class="lg-edit">${esc(host())} · Public article · You · This document · Allowed.<p>Duration: 2 seconds. Access ends on navigation.</p>${button('Close read receipt', 'receipt')}</section>` : '';
        const tools = plain ? '' : `<button type="button" class="dk-btn dk-quiet lg-kind" data-act="kind" aria-haspopup="menu" aria-label="Layout: ${KIND[layout]}">${KIND[layout]}${icon('chevron', 14)}</button>${fromOffer ? button('Always on this site', 'offer-always') + button('Not on this site', 'offer-never') : ''}<button type="button" class="dk-iconbtn lg-aa" data-act="panel" aria-haspopup="true" aria-expanded="${!!panel}" aria-label="Reading view settings" data-setting-entry="reading.offer"><span aria-hidden="true">Aa</span></button>`;
        const back = `<button type="button" class="dk-btn dk-quiet" data-act="original" aria-keyshortcuts="Escape">Back to the page <kbd class="lg-key">Esc</kbd></button>`;
        ctx.root.innerHTML = `<div class="lg-page" tabindex="-1"><header class="lg-bar"><span class="lg-origin">${icon('reader', 16)} Reading view · ${esc(host())}</span>${tools}${back}</header>${panel && !plain ? panelHTML() : ''}${row}${notice}${audit}<div class="lg-panes ${split ? 'lg-split' : ''}">${split ? `<section class="lg-pane"><p class="lg-caption">Original · ${scope}</p><div class="lg-original" tabindex="0" aria-label="Original page"></div></section>` : ''}<section class="lg-pane">${split ? `<p class="lg-caption">Reading view · ${scope}</p>` : ''}<div class="lg-reader ${appearanceClass(a.value)}" tabindex="0" aria-label="Reading view, ${KIND[layout]}"></div></section></div></div>`;
        if (split) appendOriginal(ctx.root.querySelector('.lg-original'));
        const reader = ctx.root.querySelector('.lg-reader');
        if (mode === 'arrange') reader.innerHTML = arrangeHTML();
        else if (layout === 'discussion' && mode !== 'rendering') reader.innerHTML = discussionHTML();
        else if (layout === 'product' && mode !== 'rendering') reader.innerHTML = productHTML();
        else if (layout === 'arranged' && mode !== 'rendering' && mode !== 'arranging') reader.innerHTML = arrangedHTML();
        else if (mode !== 'rendering' && mode !== 'arranging') {
          const article = ctx.contentRegion('article', source());
          reader.append(article);
          if (contents) {
            // Read headings without changing the core-issued region. This is navigation within the projection only.
            const headings = [...article.querySelectorAll('h1,h2,h3')];
            const nav = document.createElement('nav'); nav.className = 'lg-contents'; nav.setAttribute('aria-label', 'Article contents');
            nav.innerHTML = headings.map((h, i) => button(esc(h.textContent), 'heading', `data-index="${i}"`)).join('');
            reader.prepend(nav);
          }
        }
        reader.scrollTop = articleScroll;
        if (activeAct) [...ctx.root.querySelectorAll('[data-act], [data-field]')].find(n => (n.dataset.act || n.dataset.field) === activeAct && (!activeValue || n.dataset.value === activeValue))?.focus({ preventScroll: true });
      }
      function openEdit(which) {
        editing = which; receipt = null; draw();
        if (which === 'capture') ctx.root.querySelector('[data-act="pick-project"]')?.focus();
      }
      // The layout button's menu: what this page is read as, then contents, open beside, capture.
      function openKind() {
        const at = ctx.root.querySelector('[data-act="kind"]'); if (!at) return;
        const split = mode === 'split' || mode === 'difficult';
        ctx.openMenu([{ heading: `Read as ${KIND[layout]}` }, ...(layout === 'article' ? [{ label: 'Contents', role: 'menuitemcheckbox', checked: contents, act: 'contents' }] : []),
          { label: split ? 'Full page' : 'Open beside original', act: 'split' }, { label: 'Capture to a Project…', act: 'capture' }],
          { at, label: 'Reading view layout', onPick: it => act(it.act, it) });
      }
      const levelWord = sc => (sc === 'site' ? `on ${host()}` : sc === 'space' ? `in ${ctx.space.name}` : `everywhere in ${short(ctx.profile)}`);
      function pickOffer(value) {
        const sc = panel, opts = { scope: sc, site: sc === 'site' ? host() : undefined };
        const now = ctx.settings.explain('reading.offer', opts);
        if ((value === 'follow' ? now.stored === undefined : now.stored === value) && sc !== 'profile') return;
        if (sc === 'profile' && now.value === value) return;
        if (value === 'follow') ctx.settings.reset('reading.offer', { ...opts, toast: `Reading view ${levelWord(sc)} follows ${sc === 'site' ? 'this space' : 'everywhere'}` });
        else ctx.settings.set('reading.offer', value, { ...opts, toast: `Reading view ${levelWord(sc)}: ${OFFER_WORD[value]}` });
        draw();
      }
      function act(act, b) {
        if (act === 'original' || act === 'dismiss') return exit();
        if (act === 'kind' || act === 'options') return openKind();
        if (act === 'offer-read') { fromOffer = true; ({ mode, layout } = fit(source())); draw(); ctx.root.querySelector('.lg-page')?.focus({ preventScroll: true }); return; }
        if (act === 'offer-never') {
          const site = host(); ctx.settings.set('reading.offer', 'never', { scope: 'site', site, toast: `Reading view won’t be offered on ${site}. Change it from the site settings button.` });
          if (mode === 'offer') { mode = 'quiet'; draw(); ctx.root.querySelector('.lg-original')?.focus({ preventScroll: true }); } else exit(); return;
        }
        if (act === 'offer-always') { const site = host(); fromOffer = false; ctx.settings.set('reading.offer', 'always', { scope: 'site', site, toast: `Pages on ${site} open in Reading view. Change it in Reading view settings › This site.` }); draw(); ctx.root.querySelector('[data-act="panel"]')?.focus(); return; }
        if (act === 'panel') { panel = panel ? null : 'site'; draw(); ctx.root.querySelector(panel ? '.lg-tabs [aria-selected="true"]' : '[data-act="panel"]')?.focus(); return; }
        if (act === 'panel-close') { panel = null; draw(); ctx.root.querySelector('[data-act="panel"]')?.focus(); return; }
        if (act === 'level') { panel = b.value; draw(); ctx.root.querySelector('.lg-tabs [aria-selected="true"]')?.focus(); return; }
        if (act === 'pick-offer') return pickOffer(b.value);
        if (act === 'pick-look' || act === 'colour') { if (ctx.settings.get('reading.appearance') === b.value) return; return ctx.settings.set('reading.appearance', b.value, { scope: 'profile', toast: `Reading view colours: ${ctx.settings.labelOf('reading.appearance', b.value)}, in ${short(ctx.profile)}` }); }
        if (act === 'pick-project') return ctx.openMenu(ctx.data.projects.filter(p => !p.archived).map(p => ({ label: p.name, role: 'menuitemradio', checked: p.id === destination, value: p.id })), { at: ctx.root.querySelector('[data-act="pick-project"]'), label: 'Capture to Project', onPick: it => { destination = it.value; draw(); ctx.root.querySelector('[data-act="pick-project"]')?.focus(); } });
        if (act === 'capture') return openEdit('capture');
        if (act === 'close-edit') { editing = ''; receipt = null; draw(); ctx.root.querySelector('[data-act="kind"]')?.focus(); return; }
        if (act === 'contents') { contents = !contents; draw(); return; }
        if (act === 'heading') { const h = ctx.root.querySelectorAll('.lg-reader article h1,.lg-reader article h2,.lg-reader article h3')[Number(b.index)]; h?.scrollIntoView({ block: 'start' }); ctx.root.querySelector('.lg-reader')?.focus({ preventScroll: true }); return; }
        if (act === 'split') { mode = mode === 'split' || mode === 'difficult' ? 'rendered' : 'split'; draw(); return; }
        if (act === 'collapse') { collapsed = !collapsed; draw(); return; }
        if (act === 'next-top') { const tops = [...ctx.root.querySelectorAll('.lg-top')], at = tops.findIndex(t => t.contains(document.activeElement)); tops[(at + 1) % tops.length]?.focus(); return; }
        if (act === 'on-page') { // the item where it is on the original, beside this layout
          if (mode !== 'split' && mode !== 'difficult') { mode = 'split'; draw(); }
          const hit = [...ctx.root.querySelectorAll('.lg-original p, .lg-original span, .lg-original h1, .lg-original div')].find(n => n.children.length === 0 && n.textContent.trim().startsWith(b.text.slice(0, 40)));
          hit?.scrollIntoView({ block: 'center' }); ctx.announce('Shown on the original page, on the left.'); return;
        }
        if (act === 'arrange') { mode = 'arranging'; draw(); ctx.announce('Finding the parts of this page, on this Mac.'); arrangeTimer = setTimeout(() => { mode = 'rendered'; layout = 'arranged'; askKeep = true; draw(); ctx.root.querySelector('.lg-reader')?.focus({ preventScroll: true }); ctx.announce('Arranged. The words are the page’s own.'); }, 1200); return; }
        if (act === 'keep-once') { askKeep = false; draw(); ctx.root.querySelector('.lg-reader')?.focus({ preventScroll: true }); ctx.announce('Used just this once. Nothing was kept.'); return; }
        if (act === 'keep-always') { const site = host(); askKeep = false; ctx.settings.set('reading.offer', 'always', { scope: 'site', site, toast: `Saved for ${site}. Change it in Reading view settings › This site.` }); draw(); ctx.root.querySelector('.lg-reader')?.focus({ preventScroll: true }); return; }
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
        act(b.dataset.act, { value: b.dataset.value, index: b.dataset.index, text: b.dataset.text ?? '' });
      }, { signal: ctx.signal });
      // Tabs and radios in the Aa panel: arrows move, and the choice follows (as the Settings page radios do).
      ctx.root.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], el = e.target.closest?.('.lg-panel [role=radio], .lg-panel [role=tab]'); if (!step || !el) return;
        e.preventDefault(); e.stopPropagation();
        const all = [...el.parentElement.querySelectorAll(`[role=${el.getAttribute('role')}]`)], next = all[(all.indexOf(el) + step + all.length) % all.length];
        next.focus(); next.click();
      }, { signal: ctx.signal });
      ctx.shell.page.onNav(() => { if (mode === 'quiet') return false; exit(); return false; });
      ctx.shell.tabs.onActivate(() => { receipt = null; editing = ''; mode = 'quiet'; panel = null; return false; });
      ctx.settings.on('reading.appearance', draw); ctx.settings.on('reading.offer', draw);
      return {
        setState(id) {
          if (previousState === id) { draw(); return; } previousState = id;
          clearTimeout(arrangeTimer); editing = id === 'capture' ? 'capture' : ''; receipt = null; contents = false; readReceipt = false; panel = null; fromOffer = false; collapsed = false; askKeep = false; layout = 'article';
          mode = ['appearance', 'settings'].includes(id) ? 'rendered' : id;
          const own = { discussion: 'hn', product: 'idealista', arrange: 'linear', arranged: 'linear' }[id];
          if (own) selectedSource = pageOf(own);
          else { const active = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); selectedSource = invoked || (['quiet', 'navigated-away'].includes(id) && active && !active.view ? { site: active.site, title: active.title, url: active.url } : null); }
          if (own) ({ mode, layout } = fit(selectedSource));
          if (id === 'arranged' && mode === 'arrange') { mode = 'rendered'; askKeep = true; } // routed straight to the result
          if (invoked && id === 'rendered') ({ mode, layout } = fit(invoked));
          const offerNow = ctx.settings.get('reading.offer', { site: host() });
          if (id === 'offer' && offerNow === 'never') mode = 'quiet'; // not offered on this site
          if (id === 'quiet' && offerNow === 'always' && LAYOUT[source().site]) ({ mode, layout } = fit(source())); // Always: the page opens in Reading view
          if (id === 'appearance' || id === 'settings') panel = 'site';
          if (id !== 'navigated-away') {
            const spec = source(), existing = ctx.shell.tabs.list().find(t => t.url === spec.url);
            if (existing) ctx.shell.tabs.select(existing.id); else { const tabId = ctx.shell.tabs.open(spec, { background: true }); ctx.shell.tabs.select(tabId); }
          }
          if (id === 'captured') receipt = { project: ctx.project || ctx.data.projects.find(p => !p.archived), source: { ...source() } };
          chromeKey = ''; draw();
          if (id === 'appearance') ctx.root.querySelector('[data-act="pick-look"][aria-checked="true"]')?.focus();
          else if (id === 'settings') ctx.root.querySelector('.lg-tabs [aria-selected="true"]')?.focus();
          else if (mode === 'offer') ctx.root.querySelector('.lg-offer')?.focus({ preventScroll: true }); // Tab reaches its answers first
          else if (id !== 'quiet' && id !== 'navigated-away') ctx.root.querySelector('[data-act="ready"], [data-act="dismiss"], .lg-page')?.focus({ preventScroll: true }); // the page itself: no ring, and Tab reaches the bar first
        },
        update() { chromeKey = ''; draw(); },
        onKey(combo) {
          if (combo === 'Control+Meta+R') { if (mode === 'quiet' || mode === 'offer') { ({ mode, layout } = fit(source())); draw(); } else exit(); return true; }
          if (combo === 'Escape') {
            if (panel) { panel = null; draw(); ctx.root.querySelector('[data-act="panel"]')?.focus(); return true; }
            if (editing || contents || receipt || readReceipt || askKeep) { editing = ''; contents = false; receipt = null; readReceipt = false; askKeep = false; draw(); ctx.root.querySelector('[data-act="kind"]')?.focus(); return true; }
            if (mode !== 'quiet') { exit(); return true; }
            return false;
          }
          return false;
        },
        unmount() { clearTimeout(arrangeTimer); receipt = null; selectedSource = null; readerOn = false; offerUp = false; exitCurrent = null; },
      };
    },
  });
  Dunton.frameHook({ view: '70-lens', variant: 'g', hook: 'menu', menu: 'browser', items: () => [{ label: 'Reading view', shortcut: '⌃⌘R' }], onPick: (_, info) => invoke(info) });
  // The book button at the address end: labelled while the offer is up, the icon after; gone where the offer is Never.
  Dunton.frameHook({ view: '70-lens', variant: 'g', hook: 'address-end',
    render: info => { const s = info.tab?.site; if (!LAYOUT[s] && !canArrange(s, info.ai)) return ''; if (!readerOn && info.settings.get('reading.offer', { site: hostOfUrl(info.tab?.url) }) === 'never') return '';
      return offerUp && info.layout !== 'sidebar' ? `<button type="button" class="dk-btn dk-quiet lg-offer-btn" aria-label="Reading view" aria-expanded="true">${icon('reader', 15)}<span>Reading view</span></button>` : `<button type="button" class="dk-iconbtn" aria-label="${readerOn ? 'Back to the page' : 'Reading view'}" aria-pressed="${readerOn}"${offerUp ? ' aria-expanded="true"' : ''}>${icon('reader')}</button>`; },
    onClick: (_, info) => invoke(info) });
  // "Helpers on this site" in the site menu (frame.js siteMenu): one switch, Offer it or Never for this site.
  Dunton.frameHook({ view: '70-lens', variant: 'g', hook: 'menu', menu: 'site', helper: true,
    items: info => { const s = info.tab?.site; if (!info.site || (!LAYOUT[s] && !canArrange(s, info.ai))) return []; const v = info.settings.get('reading.offer', { site: info.site }), src = info.settings.explain('reading.offer', { scope: 'site', site: info.site }).source;
      return [{ label: 'Reading view', role: 'menuitemcheckbox', checked: v !== 'never', setting: 'reading.offer', note: `${v === 'never' ? 'Not offered here' : v === 'always' ? 'Pages here open in it' : 'Offered on long pages'}${src ? ` · ${src}` : ''}` }]; },
    onPick: (_, info) => { const off = info.settings.get('reading.offer', { site: info.site }) !== 'never';
      info.settings.set('reading.offer', off ? 'never' : 'offer', { scope: 'site', site: info.site, toast: off ? `Reading view won’t be offered on ${info.site}` : `Reading view is offered on ${info.site} again` }); } });
  Dunton.command({ id: 'astra-browser-basics-reader', label: 'Reading view', need: ['read this page', 'Reading view', 'article without distractions'], run: ctx => { invokedSource = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); ctx.go('70-lens', { state: 'rendered', variant: 'g' }); } });
})();
