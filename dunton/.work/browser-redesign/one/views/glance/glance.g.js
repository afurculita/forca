// Astra g · Glance 30–33 and 35. API 1.1, notes-first build. BrowserHost gaps: R-glance-g-1/2.
(() => {
  const G = AstraGlance, { esc, icon } = DuntonKit;
  const LAYOUTS = ['strip', 'vtabs', 'onerow', 'sidebar'];
  const B = (act, label, extra = '') => `<button type="button" class="dk-btn ag-button" data-ag="${act}" ${extra}>${label}</button>`;
  const identity = (ctx, spaceId) => { const sp = ctx.data.spaces.find(x => x.id === spaceId) ?? ctx.space; const p = ctx.data.profiles.find(x => x.id === sp.profile) ?? ctx.profile; return `${content(sp.name)} — ${content(p.name)} Profile`; };
  const content = s => `<span data-heft="content">${esc(s)}</span>`;
  const configs = [
    ['30-window-glance', 'A temporary edge', 'opened', 'opened', [
      ['opened', 'Opened · quiet'], ['main-workspace-untouched', 'Main workspace untouched'],
      ['route-explained-when-needed', 'Route explained · one-time General'], ['saved-route', 'Route explained · saved rule'],
      ['navigated-within', 'Navigated within'], ['closed-untouched', 'Closed, untouched'],
      ['closed-interactive', 'Closed, interactive'], ['promoted', 'Promoted'], ['overflow', 'Overflow'],
      ['load-failed', 'Difficult · page could not load'], ['restored', 'Reopened · fresh page'],
    ], { default: 'overlay', 'closed-interactive': 'dialog', promoted: 'page' }],
    ['31-inline-glance', 'The source stays', 'glance-open', 'glance-open', [
      ['glance-open', 'Glance open · quiet'], ['inherited-identity', 'Inherited identity'],
      ['another-space-requested', 'Another space requested'], ['dismissed', 'Dismissed'],
      ['promoted-split', 'Promoted / split'], ['interactive-glance', 'Interactive Glance'],
      ['opt-in-automatic-glance', 'Automatic Glance · later, absent'], ['difficult', 'Difficult · 40 tabs and narrow source', 'month3'],
    ], { default: 'overlay', 'interactive-glance': 'dialog', 'promoted-split': 'page' }],
    ['32-glance-promotion', 'Move the page', 'promotion-declined', 'clean-promotion', [
      ['promotion-declined', 'Quiet · keep glancing'], ['clean-promotion', 'Clean promotion'],
      ['promotion-to-split', 'Promotion to split'], ['choose-page', 'Choose a same-space page'],
      ['state-loss-warning', 'State-loss warning · difficult'], ['another-space-request', 'Another-space request'],
      ['choose-space', 'Choose another space'], ['promotion-after-archive-restore', 'Promotion after archive restore'],
      ['fresh-tab', 'Fresh page from archive'], ['move-failed', 'Move failed · Glance kept'],
      ['fresh-opened', 'Fresh copy opened · original kept'],
    ], { default: 'overlay', 'clean-promotion': 'page', 'promotion-to-split': 'page', 'fresh-tab': 'page',
      'state-loss-warning': 'dialog', 'another-space-request': 'dialog', 'move-failed': 'dialog' }],
    ['33-glance-close', 'Keep what is in progress', 'untouched-close', 'typed-input-present', [
      ['untouched-close', 'Untouched close · quiet'], ['typed-input-present', 'Typed input present'],
      ['download-in-progress', 'Download continues'], ['download-cancels', 'Download would stop'],
      ['permission-request-open', 'Permission request open'], ['active-media', 'Active media'],
      ['overflow-eviction', 'Overflow · nothing safe'], ['session-end-or-restart', 'Session end'],
      ['restart', 'Restart · previous entries not saved'], ['profile-loss', 'Profile unavailable'],
      ['combined-risks', 'Difficult · form, sign-in, media, download, permission'], ['close-options', 'Close options'],
      ['quit-options', 'Quit options'], ['close-failed', 'Close failed · page retained'],
      ['active-action', 'An action is using this page'],
    ], { default: 'dialog', 'untouched-close': 'overlay', restart: 'overlay', 'profile-loss': 'overlay' }],
    ['35-glance-overflow', 'Make room deliberately', 'under-the-cap', 'duplicate-within-one-space', [
      ['under-the-cap', 'Under the cap · quiet'], ['duplicate-within-one-space', 'Duplicate within one space'],
      ['same-url-another-space', 'Same URL, another space'], ['overflow-safe-eviction', 'Overflow · safe eviction'],
      ['overflow-nothing-safe-to-evict', 'Overflow · nothing safe to evict'],
      ['cap-reached-repeatedly', 'Cap reached repeatedly'], ['cap-disabled', 'Cap disabled'],
      ['review-open-glances', 'Review open Glances'], ['archive-failed', 'Difficult · archive unavailable'],
      ['recovery-full', 'Reopen · no room yet'],
    ], { default: 'overlay', 'overflow-nothing-safe-to-evict': 'dialog', 'archive-failed': 'dialog', 'recovery-full': 'dialog' }],
  ];

  function mount(ctx) {
    let state = '', lastState = null, q = '', destination = 'personal-lisbon';
    let stage = null, card = null, settingMenu = null;
    const id = ctx.view.id;
    const go = (view, next) => { G.ticket = { view, state: next }; G.show(ctx, view, next); };
    const own = next => go(id, next);
    const m = () => G.ensure(ctx);
    const where = () => G.where(ctx, m().space);
    const overlay = () => (configs.find(c => c[0] === id)[5][state] ?? 'overlay') === 'overlay';
    const later = fn => requestAnimationFrame(() => { if (!ctx.signal.aborted) fn(); });
    const focus = sel => later(() => ctx.root.querySelector(sel)?.focus({ preventScroll: true }));
    const atSource = () => { ctx.shell.desktop(m().kind === 'window' ? G.source(ctx) : null); };
    const originalView = () => m().kind === 'inline' ? '31-inline-glance' : '30-window-glance';
    const resume = () => {
      if (m().unavailable) return go('33-glance-close', 'profile-loss');
      go(originalView(), m().kind === 'inline' ? 'glance-open' : 'opened');
    };
    const finish = ({ archive = true } = {}) => {
      if (archive) G.archiveCurrent(ctx);
      const closedId = m().page?.id, sourceSpace = m().space;
      if (closedId && G.inventory) G.inventory = G.inventory.filter(x => x.id !== closedId);
      m().closed = true; m().risk = null;
      const waiting = G.pending[0], cap = ctx.settings.get('glance.limit');
      const count = (G.inventory ?? []).filter(x => x.space === sourceSpace).length;
      if (waiting?.space === sourceSpace && (cap === 'off' || count < Number(cap))) {
        G.pending.shift(); G.start(ctx, { page: waiting, space: sourceSpace });
        return go('30-window-glance', 'opened');
      }
      if (ctx.summoned) { ctx.close(); return; }
      go(originalView(), m().kind === 'inline' ? 'dismissed' : 'closed-untouched');
    };
    const close = () => {
      if (m().unavailable) return go('33-glance-close', 'close-options');
      if (m().risk) return go('33-glance-close', m().risk);
      finish();
    };
    function limits(at) {
      const ex = ctx.settings.explain('glance.limit', { scope: 'space' });
      settingMenu = ctx.openMenu([
        { heading: `Glance limit · ${ex.source}` },
        ...ctx.settings.values('glance.limit').map(o => ({ label: `Glance limit: ${o.label}`, value: o.value,
          checked: ex.value === o.value, role: 'menuitemradio', setting: 'glance.limit' })),
      ], { at, label: 'Glance limit', onPick: item => {
        ctx.settings.set('glance.limit', item.value, { scope: 'space', toast: `Glance limit: ${ctx.settings.labelOf('glance.limit', item.value)} in ${G.where(ctx, ctx.space.id)}` });
      } });
    }
    function limitControl() {
      const ex = ctx.settings.explain('glance.limit', { scope: 'space' });
      return `<span class="ag-setting" data-setting-entry="glance.limit">${B('limit', `Glance limit: ${esc(ex.label)}`, 'aria-label="Glance limit" aria-haspopup="menu"')}<span>${esc(ex.source)}</span></span>`;
    }
    function menu(at) {
      ctx.openMenu([
        { label: 'Recently closed Glances', act: 'archive' },
        { label: 'Glance limit', act: 'limit' },
        ...(G.suspended.length ? [{ label: 'Return to original Glance', act: 'original' }] : []),
      ], { at, label: 'Glance menu', onPick: item => {
        if (item.act === 'original') { const current = m(); G.current = G.suspended.pop(); G.suspended.unshift(current); if (ctx.space.id !== m().space) ctx.shell.spaces.activate(m().space); return go(originalView(), m().kind === 'inline' ? 'glance-open' : 'opened'); }
        if (item.act === 'archive') go('34-glance-archive', 'populated');
        if (item.act === 'limit') go('35-glance-overflow', 'cap-reached-repeatedly');
      } });
    }
    function more(at) {
      ctx.openMenu([
        { label: m().kind === 'inline' ? 'Open beside source' : 'Choose a page to open beside', act: 'beside' },
        { label: 'Open a fresh copy in another space', act: 'elsewhere' },
      ], { at, label: 'More ways to open', onPick: item => {
        if (item.act === 'elsewhere') go('32-glance-promotion', 'choose-space');
        else go('32-glance-promotion', m().kind === 'inline' ? 'promotion-to-split' : 'choose-page');
      } });
    }
    function edge() {
      const paused = m().unavailable;
      return `<header class="ag-edge" data-f6-region tabindex="-1" aria-label="Glance controls">
        <span class="ag-name">${B('menu', `Glance ${icon('chevron', 12)}`, 'aria-label="Glance menu" aria-haspopup="menu"')}<span class="ag-temporary">Temporary</span></span>
        <span class="ag-main-actions">${paused ? '' : B('promote', 'Open as tab', `title="Open as tab in ${esc(where())}"`)}${paused ? '' : B('more', icon('chevron', 16), 'aria-label="More ways to open" title="More ways to open" aria-haspopup="menu"')}${B('close', 'Close')}</span>
      </header>`;
    }
    function note() {
      if (id === '30-window-glance' && state === 'route-explained-when-needed')
        return `<p class="ag-note">From Slack · ${esc(where())}. No saved rule; General this time. ${B('undo-opening', 'Undo opening')} ${B('external', 'Links from other apps')}</p>`;
      if (state === 'saved-route') return `<p class="ag-note">${esc(where())}. Saved rule for ${esc(m().url.split('/')[0])}. ${B('undo-opening', 'Undo opening')} ${B('rule', 'Change rule')}</p>`;
      if (m().fresh || state === 'promotion-after-archive-restore')
        return '<p class="ag-note">Reopened from Glance archive. Fresh page; previous form and position were not saved.</p>';
      if (state === 'duplicate-within-one-space')
        return `<p class="ag-note">Already open in ${esc(where())}. ${B('another', 'Open another Glance')}</p>`;
      if (state === 'overflow' || state === 'overflow-safe-eviction')
        return `<p class="ag-note">Closed ${content(G.evicted?.title ?? ctx.data.glances.open[1].title)} to make room. ${B('reopen', 'Reopen Glance')} ${limitControl()}</p>`;
      if (state === 'cap-reached-repeatedly')
        return `<div class="ag-note">${limitControl()}<p>Closed ${content(G.evicted?.title ?? ctx.data.glances.open[1].title)}. ${B('reopen', 'Reopen Glance')}</p></div>`;
      if (state === 'restart')
        return `<p class="ag-note">Dunton stopped with a Glance open. Previous form entries were not saved. ${B('archive', 'Review closed Glances')}</p>`;
      return '';
    }
    function place() {
      if (!card) return;
      const p = ctx.shell.page.rect();
      if (stage) Object.assign(stage.style, { left: `${p.x}px`, top: `${p.y}px`, width: `${p.width}px`, height: `${p.height}px` });
      if (m().kind !== 'inline') {
        const w = Math.min(720, p.width - 32), h = Math.min(540, p.height - 32);
        Object.assign(card.style, { left: `${p.x + (p.width - w) / 2}px`, top: `${p.y + 16}px`, width: `${w}px`, height: `${h}px` });
        return;
      }
      // The actual opener and its surrounding lines stay visible. Never scroll the source to make room.
      const target = G.sourceLink;
      const outer = ctx.root.getBoundingClientRect();
      const rr = target?.isConnected ? target.getBoundingClientRect() : null;
      const r = rr ? { x: rr.left - outer.left, y: rr.top - outer.top, width: rr.width, height: rr.height } : G.sourceRect;
      let w = Math.min(720, p.width - 32), h = Math.min(480, p.height - 32);
      let x = p.x + (p.width - w) / 2, y = p.y + 16;
      if (r && r.x + r.width + 176 < p.x + p.width - 480) {
        x = Math.max(p.x + 176, r.x + r.width + 16); w = p.x + p.width - x - 16;
      } else {
        const bottom = r ? Math.min(p.y + p.height - 120, r.y + r.height + 56) : p.y + Math.min(240, p.height * .44);
        const topRoom = r ? Math.max(0, r.y - p.y - 72) : 0;
        const below = p.y + p.height - bottom - 16;
        if (topRoom > below && topRoom >= 160) { y = p.y + 16; h = topRoom; }
        else { y = bottom; h = Math.max(160, below); }
      }
      Object.assign(card.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    }
    function source() {
      stage = document.createElement('div'); stage.className = 'ag-source';
      if (!G.sourceNode) G.sourceNode = ctx.contentRegion('web-page', G.source(ctx));
      stage.append(G.sourceNode); ctx.root.append(stage);
      G.sourceLink ??= [...G.sourceNode.querySelectorAll('a[href]')].find(a => a.href.includes('wikipedia.org')) ?? G.sourceNode.querySelector('a[href]');
      stage.addEventListener('pointerdown', e => {
        if (state === 'dismissed' || state === 'opt-in-automatic-glance') return;
        e.preventDefault();
      }, { capture: true, signal: ctx.signal });
      stage.addEventListener('click', e => {
        if (state === 'dismissed' || state === 'opt-in-automatic-glance') return;
        e.preventDefault(); e.stopPropagation(); close();
      }, { capture: true, signal: ctx.signal });
    }
    function drawGlance() {
      atSource();
      ctx.root.replaceChildren(); stage = null; card = null;
      if (m().kind === 'inline' && !ctx.summoned && !(G.sourceLink?.isConnected && !G.sourceNode?.contains(G.sourceLink))) source();
      if (['closed-untouched', 'untouched-close', 'dismissed', 'opt-in-automatic-glance'].includes(state)) {
        if (state === 'dismissed') later(() => G.focusSource(ctx));
        return;
      }
      card = document.createElement('section'); card.className = 'ag-glance'; card.dataset.glance = 'true';
      card.setAttribute('aria-label', m().kind === 'inline' ? 'Inline Glance' : 'Window Glance');
      card.innerHTML = edge() + `<div class="ag-context"><span>${identity(ctx, m().space)}</span><span data-heft="content">${esc(m().url)}</span></div>` + note();
      if (state === 'load-failed') card.innerHTML += `<div class="ag-failure"><h2>This page could not load.</h2>${B('retry-page', 'Try again')}</div>`;
      else if (m().unavailable) card.innerHTML += `<div class="ag-failure"><h2>${esc(ctx.data.profiles.find(p => p.id === ctx.data.spaces.find(s => s.id === m().space)?.profile)?.name ?? ctx.profile.name)} Profile is unavailable.</h2><p>This Glance is paused.</p>${B('retry-profile', 'Try again')}</div>`;
      else card.append(G.region(ctx));
      ctx.root.append(card); place();
    }
    function dialog(title, body, actions) {
      ctx.root.innerHTML = `<section class="ag-decision" aria-labelledby="ag-question" aria-describedby="ag-consequences"><h2 id="ag-question" tabindex="-1">${title}</h2><p id="ag-consequences">${body}</p><div class="ag-actions" data-choice-set>${actions}</div></section>`;
      focus('h2');
    }
    const lossCopy = () => ({
      'typed-input-present': 'Form entries will be lost.', 'download-cancels': 'This download will be cancelled.',
      'active-media': 'Playback will stop.', 'permission-request-open': 'The camera request will be dismissed.',
      'combined-risks': 'Loses form entries and sign-in progress; stops playback; cancels the download; dismisses the camera request.',
    })[m().risk] ?? 'Form entries will be lost.';
    function drawDecision() {
      const keep = B('keep', 'Keep open'), promote = B('promote', 'Open as tab'), options = B('options', 'Close options');
      if (state === 'state-loss-warning') return dialog('Opening as a tab needs a reload.', 'Form entries and sign-in progress will be lost. History, scroll and playback will reset.', B('keep', 'Keep Glance open') + B('reload-tab', 'Reload as tab'));
      if (state === 'another-space-request') {
        const sp = ctx.data.spaces.find(s => s.id === destination), p = ctx.data.profiles.find(x => x.id === sp?.profile);
        return dialog(`Open a fresh copy in ${esc(G.where(ctx, destination))}?`, `This Glance stays open. Form, history, scroll and playback stay here. Uses ${esc(p?.name ?? '')}’s existing sign-ins.`, B('keep', 'Cancel') + B('fresh-copy', 'Open fresh copy'));
      }
      if (state === 'move-failed') return dialog('The page could not move.', 'Your Glance is still open.', B('keep', 'Keep Glance open') + B('retry-move', 'Try again'));
      if (state === 'permission-request-open') return dialog(`${esc(m().url.split('/')[0])} is asking to use your camera.`, 'Closing dismisses this request.', B('keep', 'Return to request') + B('discard', 'Dismiss request and close'));
      if (state === 'download-in-progress') return dialog('A download is in progress.', 'Closing this window keeps the download running.', keep + B('discard', 'Close window'));
      if (state === 'download-cancels') return dialog('A download is in progress.', 'Closing cancels this download.', keep + promote + options);
      if (state === 'active-media') return dialog('Closing stops playback.', '', B('keep', 'Keep playing') + promote + options);
      if (state === 'session-end-or-restart') return dialog('Keep Dunton open?', `Quitting loses form entries in ${content(m().title)}.`, B('keep', 'Keep Dunton open') + B('quit-options', 'Quit options'));
      if (state === 'quit-options') return dialog('Quit Dunton?', 'Form entries will be lost. The archive keeps only the link.', B('keep', 'Back') + B('archive-quit', 'Archive link and quit') + B('discard-quit', 'Discard and quit'));
      if (state === 'combined-risks') return dialog('Closing this Glance:', lossCopy(), keep + promote + options);
      if (state === 'close-options') {
        const label = m().risk === 'download-cancels' ? 'Cancel download and close' : m().risk === 'active-media' ? 'Stop and close' : 'Discard and close';
        return dialog('Close this Glance?', `${lossCopy()}${m().kind === 'window' && !m().unavailable ? ' Archive keeps the link only.' : ''}`, B('back-risk', 'Back') + B('discard', label) + (m().kind === 'window' && !m().unavailable ? B('archive-close', 'Archive link and close') : ''));
      }
      if (state === 'close-failed') return dialog('The page could not close.', 'Your Glance is still open.', keep + B('retry-close', 'Try again'));
      if (state === 'active-action' && !ctx.ai.on('runs')) { ctx.root.replaceChildren(); return; }
      if (state === 'active-action') return dialog('An action is using this page.', 'Stop it before closing.', keep + B('review-access', 'Review access'));
      if (['overflow-eviction', 'overflow-nothing-safe-to-evict', 'archive-failed', 'recovery-full'].includes(state)) {
        const count = (G.inventory ?? ctx.data.glances.open).filter(t => t.space === m().space).length;
        const title = state === 'archive-failed' ? 'The link could not be archived.' : state === 'recovery-full' ? 'Make room to reopen this Glance.' : `All ${count} Glances are in use.`;
        return dialog(title, 'Nothing closed.', B('cancel-pending', 'Cancel opening') + B('review-open', 'Review open Glances') + limitControl());
      }
      return dialog('Keep this form open?', 'Closing loses your form entries.', keep + promote + options);
    }
    function drawPage() {
      ctx.shell.desktop(null); ctx.root.replaceChildren();
      const box = document.createElement('div'); box.className = 'ag-promoted';
      if (state === 'fresh-tab') box.classList.add('ag-with-receipt');
      const split = state === 'promotion-to-split' || state === 'promoted-split';
      if (split) {
        box.classList.add('ag-split');
        const src = G.splitSource ? ctx.contentRegion('web-page', G.splitSource) : G.sourceNode ?? ctx.contentRegion('web-page', G.source(ctx));
        src.tabIndex = 0; src.setAttribute('aria-label', 'Source page'); box.append(src);
      }
      if (state === 'fresh-tab') {
        const p = document.createElement('p'); p.className = 'ag-note';
        p.textContent = 'Opened from Glance archive. Fresh page; previous form and position were not saved.'; ctx.root.append(p);
      }
      box.append(G.region(ctx)); ctx.root.append(box); later(() => G.focusPage());
    }
    function drawList() {
      ctx.shell.desktop(null);
      const choosingSpace = state === 'choose-space';
      const reviewing = state === 'review-open-glances';
      let rows = choosingSpace ? ctx.shell.spaces.list().filter(s => s.id !== m().space) : reviewing ? (G.inventory ?? ctx.data.glances.open).filter(t => t.space === m().space) : ctx.shell.tabs.list().filter(t => !t.view && t.id !== m().tabId);
      rows = rows.filter(t => `${t.title ?? t.name} ${t.url ?? ''}`.toLowerCase().includes(q.toLowerCase()));
      ctx.root.innerHTML = `<section class="ag-picker dk-on-page" data-f6-region><header><h2>${choosingSpace ? 'Open a fresh copy' : reviewing ? 'Review open Glances' : 'Open beside a page'}</h2>${B('keep', 'Cancel')}</header><input class="ag-search" type="search" aria-label="${choosingSpace ? 'Find a space' : 'Find a page'}" placeholder="${choosingSpace ? 'Find a space' : 'Find a page'}" value="${esc(q)}"><div class="ag-rows" data-choice-set>${rows.map(t => `<button class="ag-row" type="button" data-pick="${esc(t.id)}"><span data-heft="content">${esc(choosingSpace ? t.name : t.title)}</span><span class="ag-meta">${choosingSpace ? identity(ctx, t.id) : reviewing ? `${identity(ctx, t.space)} · ${({ typing: 'Form entries', download: 'Downloading', media: 'Playing', permission: 'Permission request' })[t.busy] ?? 'Untouched'}` : content(t.url)}</span></button>`).join('') || `<p>No other ${choosingSpace ? 'space' : 'page'} in ${esc(where())}.</p>`}</div><p class="ag-meta">${rows.length} ${choosingSpace ? 'spaces' : 'pages'}</p></section>`;
    }
    function draw() {
      if (['choose-page', 'choose-space', 'review-open-glances'].includes(state)) return drawList();
      const slot = configs.find(c => c[0] === id)[5][state] ?? configs.find(c => c[0] === id)[5].default;
      if (slot === 'dialog') return drawDecision();
      if (slot === 'page') return drawPage();
      drawGlance();
    }
    function setup(s) {
      const ticket = G.ticket?.view === id && G.ticket?.state === s;
      if (ticket) G.ticket = null;
      if (!ticket) {
        const inline = id === '31-inline-glance';
        G.start(ctx, { kind: inline ? 'inline' : 'window', page: inline ? G.hookPage ?? ctx.data.glances.open[1] : G.page(ctx) });
        if (inline) { G.sourceNode = null; G.sourceLink = null; G.hookPage = null; }
      }
      if ((id === '35-glance-overflow' || s === 'overflow-eviction') && !ticket) {
        const sp = ctx.data.glances.open[0].space;
        m().space = sp;
        G.inventory = ctx.data.glances.open.map(x => ({ ...x }));
        if (['overflow-nothing-safe-to-evict', 'overflow-eviction', 'review-open-glances', 'archive-failed'].includes(s))
          G.inventory = G.inventory.map(x => ({ ...x, busy: x.busy ?? 'typing' }));
        if (ctx.space.id !== sp) ctx.shell.spaces.activate(sp);
      }
      if (id === '30-window-glance' && !ticket) m().space = ctx.data.spaces.find(x => x.profile === ctx.profile.id && !x.project)?.id ?? ctx.space.id;
      if (s === 'saved-route') {
        const page = ctx.data.views['halden-sso'][0]; Object.assign(m(), page, { node: null, space: 'halden-sso' });
      }
      if (s === 'navigated-within') {
        const page = Object.values(ctx.data.loads?.month3 ?? {}).flat().find(t => t.url?.endsWith('/pricing/calculator'));
        if (page) { m().history.push(page); m().position = m().history.length - 1; Object.assign(m(), page, { node: null }); }
      }
      if (['closed-interactive', 'interactive-glance', 'typed-input-present'].includes(s)) m().risk = 'typed-input-present';
      if (['download-cancels', 'active-media', 'permission-request-open', 'combined-risks'].includes(s)) m().risk = s;
      if (s === 'close-options' && !m().risk) m().risk = 'typed-input-present';
      if (s === 'profile-loss') m().unavailable = true;
      if (['restored', 'promotion-after-archive-restore', 'fresh-tab'].includes(s)) m().fresh = true;
      if (s === 'same-url-another-space' || s === 'another-space-requested') {
        G.suspended.push(m()); G.start(ctx, { page: m(), space: 'personal-general', kind: 'window' });
      }
      if (s === 'fresh-opened' && G.freshDestination) destination = G.freshDestination;
      if (s === 'another-space-request') destination = G.freshDestination ?? 'personal-lisbon';
      if (['overflow-safe-eviction', 'overflow', 'cap-reached-repeatedly'].includes(s)) {
        G.evicted = { ...ctx.data.glances.open[1], space: m().space };
        if (ctx.settings.get('glance.keep') === 'never') { later(() => go('35-glance-overflow', 'archive-failed')); }
        else if (!G.archive(ctx).some(x => x.id === 'g-evicted')) {
          G.archive(ctx).unshift({ id: 'g-evicted', title: G.evicted.title, url: G.evicted.url, site: G.evicted.site,
            space: G.evicted.space, profile: ctx.data.spaces.find(x => x.id === G.evicted.space)?.profile, closedAt: ctx.data.now });
        }
      }
      if (s === 'duplicate-within-one-space') ctx.announce(`Already open in ${where()}. The existing page was not reloaded.`);
      if (['clean-promotion', 'promoted', 'promotion-to-split', 'promoted-split', 'fresh-tab'].includes(s) && !m().promoted) G.openTab(ctx, { fresh: s === 'fresh-tab' });
      if (['overflow-nothing-safe-to-evict', 'overflow-eviction', 'archive-failed'].includes(s) && !G.pending.length) G.pending.push({ ...G.page(ctx), space: m().space });
      if (s === 'cap-disabled' && ctx.settings.get('glance.limit') !== 'off') ctx.settings.set('glance.limit', 'off', { scope: 'space', silent: true });
    }
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-ag], [data-pick]'); if (!b) return;
      const act = b.dataset.ag;
      if (b.dataset.pick) {
        if (state === 'choose-space') { G.freshDestination = b.dataset.pick; return go('32-glance-promotion', 'another-space-request'); }
        if (state === 'review-open-glances') {
          const p = (G.inventory ?? ctx.data.glances.open).find(x => x.id === b.dataset.pick); G.start(ctx, { page: p, space: p.space, risk: ({ typing: 'typed-input-present', download: 'download-cancels', media: 'active-media', permission: 'permission-request-open' })[p.busy] ?? null });
          return go('30-window-glance', 'opened');
        }
        G.splitSource = ctx.shell.tabs.list().find(t => t.id === b.dataset.pick);
        return go('32-glance-promotion', 'promotion-to-split');
      }
      if (act === 'menu') return menu(b);
      if (act === 'more') return more(b);
      if (act === 'limit') return limits(b);
      if (act === 'close' || act === 'undo-opening') return close();
      if (act === 'promote' || act === 'retry-move') {
        if (m().risk && m().kind === 'inline' && m().risk === 'state-loss-warning') return go('32-glance-promotion', 'state-loss-warning');
        return go('32-glance-promotion', 'clean-promotion');
      }
      if (act === 'keep') return resume();
      if (act === 'options') return go('33-glance-close', 'close-options');
      if (act === 'back-risk') return go('33-glance-close', m().risk ?? 'typed-input-present');
      if (act === 'discard') return finish({ archive: false });
      if (act === 'archive-close') return finish();
      if (act === 'quit-options') return go('33-glance-close', 'quit-options');
      if (act === 'archive-quit' || act === 'discard-quit') return finish({ archive: act === 'archive-quit' });
      if (act === 'retry-close') return go('33-glance-close', m().risk ?? 'typed-input-present');
      if (act === 'reload-tab') { m().node = null; m().risk = null; return go('32-glance-promotion', 'clean-promotion'); }
      if (act === 'retry-page') return resume();
      if (act === 'retry-profile') { ctx.announce('This Profile is still unavailable. The Glance remains paused.'); return; }
      if (act === 'archive') return go('34-glance-archive', 'populated');
      if (act === 'external') return ctx.openSettings({ setting: 'links.external' });
      if (act === 'rule') return ctx.openSettings({ setting: 'routes' });
      if (act === 'reopen') {
        if (ctx.settings.get('glance.limit') === 'off' || Number(ctx.settings.get('glance.limit')) > 5) return G.restore(ctx, G.evicted ?? ctx.data.glances.open[1]);
        return go('35-glance-overflow', 'recovery-full');
      }
      if (act === 'another') {
        const cap = ctx.settings.get('glance.limit');
        if (cap !== 'off' && Number(cap) <= 5) return go('35-glance-overflow', 'overflow-nothing-safe-to-evict');
        G.suspended.push(m()); G.start(ctx, { page: m(), space: m().space }); return go('30-window-glance', 'opened');
      }
      if (act === 'review-open') return go('35-glance-overflow', 'review-open-glances');
      if (act === 'cancel-pending') { G.pending.shift(); return resume(); }
      if (act === 'review-access') {
        // The existing access review owns ending access. No second revoke widget in Glance.
        ctx.go('52-lease-audit', {}); return;
      }
      if (act === 'fresh-copy') {
        const original = m(); G.suspended.push(original);
        ctx.shell.spaces.activate(destination); G.start(ctx, { page: { title: original.title, url: original.url, site: original.site }, space: destination });
        ctx.announce(`Fresh page opened in ${G.where(ctx, destination)}. The original Glance stays open.`);
        return go('32-glance-promotion', 'fresh-opened');
      }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('input', e => {
      if (e.target.matches('.ag-search')) {
        const caret = e.target.selectionStart; q = e.target.value; drawList();
        const input = ctx.root.querySelector('.ag-search'); input.focus(); input.setSelectionRange?.(caret, caret); return;
      }
      if (m().node?.contains(e.target)) m().risk = 'typed-input-present';
    }, { signal: ctx.signal });
    ctx.root.addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'w') {
        e.preventDefault(); e.stopPropagation();
        if (ctx.root.querySelector('.ag-decision')) resume(); else close();
        return;
      }
      if (e.key === 'F6') {
        if (ctx.root.querySelector('.ag-decision')) { e.preventDefault(); e.stopPropagation(); ctx.root.querySelector('.ag-actions button')?.focus(); return; }
        const edgeEl = ctx.root.querySelector('.ag-edge');
        if (m().node?.contains(e.target)) {
          e.preventDefault(); e.stopPropagation();
          if (!e.shiftKey && m().kind === 'inline' && G.sourceLink?.isConnected) G.focusSource(ctx);
          else if (e.shiftKey) edgeEl?.querySelector('button')?.focus();
          else ctx.shell.address.focus();
        } else if (edgeEl?.contains(e.target)) {
          e.preventDefault(); e.stopPropagation();
          if (e.shiftKey) ctx.shell.address.focus(); else G.focusPage();
        }
        return;
      }
      if (e.ctrlKey && e.altKey && ['ArrowLeft', 'ArrowRight'].includes(e.key) && ctx.root.querySelector('.ag-split')) {
        e.preventDefault(); e.stopPropagation();
        const panes = ctx.root.querySelectorAll('.ag-split > .dn-content-region');
        panes[e.key === 'ArrowLeft' ? 0 : 1]?.focus(); return;
      }
      // Only modal states keep Tab inside. The same key in an ordinary overlay passes through.
      if (e.key === 'Tab' && ctx.root.querySelector('.ag-decision')) {
        const controls = [...ctx.root.querySelectorAll('button:not([disabled]), input, select')].filter(x => x.getClientRects().length);
        const index = controls.indexOf(document.activeElement);
        if ((e.shiftKey && index <= 0) || (!e.shiftKey && index === controls.length - 1)) {
          e.preventDefault(); controls[e.shiftKey ? controls.length - 1 : 0]?.focus();
        }
      }
      if (e.target.matches('.ag-row') && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        const rows = [...ctx.root.querySelectorAll('.ag-row')], i = rows.indexOf(e.target);
        const n = e.key === 'Home' ? 0 : e.key === 'End' ? rows.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length;
        e.preventDefault(); rows[n]?.focus();
      }
    }, { signal: ctx.signal });
    ctx.shell.page.onLink(link => {
      if (m().node?.contains(link.element)) {
        const known = Object.values(ctx.data.views).flat().concat(ctx.data.glances.open).find(p => p.url.replace(/^https?:\/\//, '') === link.url.replace(/^https?:\/\//, ''));
        if (!known) { ctx.announce('This prototype has no page fixture for that link.'); return true; }
        m().history.push(known); m().position = m().history.length - 1; Object.assign(m(), known, { node: null }); draw(); return true;
      }
      if (link.how === 'alt-click' || link.how === 'alt-enter') {
        G.sourceLink = link.element; G.sourceRect = link.rect;
        const known = ctx.data.glances.open.find(p => link.url.includes(p.url));
        if (known) { G.start(ctx, { page: known, kind: 'inline' }); go('31-inline-glance', 'glance-open'); return true; }
      }
      return false;
    });
    ctx.shell.page.onNav(how => {
      if (!m().node?.contains(document.activeElement) && !card?.contains(document.activeElement)) return false;
      if (m().unavailable) return true;
      const next = how === 'back' ? m().position - 1 : how === 'forward' ? m().position + 1 : m().position;
      if (next < 0 || next >= m().history.length) return true;
      if (how === 'reload' && m().risk) { ctx.announce('This page has work in progress. Reload was cancelled.'); return true; }
      m().position = next; Object.assign(m(), m().history[next], { node: null }); draw(); return true;
    });
    ctx.shell.address.onMove(place);
    ctx.settings.on('glance.limit', () => {
      // Keep the current opener node for menu Undo focus restoration.
      const setting = ctx.root.querySelector('.ag-setting');
      if (setting) { const ex = ctx.settings.explain('glance.limit', { scope: 'space' }); const b = setting.querySelector('button'); if (b) b.textContent = `Glance limit: ${ex.label}`; const s = setting.querySelector('span'); if (s) s.textContent = ex.source; }
    });
    return {
      setState(s) {
        state = s; if (lastState !== s) { setup(s); q = ''; } lastState = s; draw();
        if (ctx.root.querySelector('.ag-picker')) focus('input');
        else if (['cap-reached-repeatedly', 'overflow-safe-eviction'].includes(s)) focus('.ag-edge button');
        else if (overlay() && !['closed-untouched', 'untouched-close', 'dismissed', 'opt-in-automatic-glance'].includes(s)) later(() => G.focusPage());
      },
      update() { if (state) draw(); },
      onKey(c) {
        if (c === 'Escape') {
          if (ctx.root.querySelector('.ag-decision') || ctx.root.querySelector('.ag-picker')) { resume(); return true; }
          if (['dismissed', 'closed-untouched', 'untouched-close', 'opt-in-automatic-glance'].includes(state)) return false;
          close(); return true;
        }
        if (c === 'Meta+W' || c === 'Control+W') { if (ctx.root.querySelector('.ag-decision')) resume(); else close(); return true; }
        if (c === 'Meta+L' || c === 'Control+L') { ctx.shell.address.focus(); return true; }
        if (c === 'F6' || c === 'Shift+F6') {
          const edgeEl = ctx.root.querySelector('.ag-edge');
          if (m().node?.contains(document.activeElement)) { edgeEl?.querySelector('button')?.focus(); return true; }
          if (edgeEl?.contains(document.activeElement)) { G.focusPage(); return true; }
          return false;
        }
        return false;
      },
      unmount() { settingMenu = null; card = null; stage = null; },
    };
  }
  configs.forEach(([id, name, quietState, taskState, states, slot]) => Dunton.view({
    id, variant: 'g', name, quietState, taskState, slot, layouts: LAYOUTS, familiar: 'arc',
    states: states.map(([sid, label, tabSet]) => ({ id: sid, label, ...(tabSet ? { tabSet } : {}), ...(sid === 'active-action' ? { needsAI: 'acts' } : {}) })),
    settings: id === '35-glance-overflow' ? ['glance.limit'] : [], ...(id === '31-inline-glance' ? { notOffered: { 'glance.hold': 'not the picked Glance (31-inline-glance.d offers it)' } } : {}),
    keys: ['Escape'], windowKeys: ['Meta+W', 'Control+W', 'Meta+L', 'Control+L', 'F6', 'Shift+F6'],
    mount,
  }));
  Dunton.frameHook({ view: '34-glance-archive', variant: 'g', hook: 'menu', menu: 'browser',
    items: () => [{ label: 'Recently closed Glances', act: 'glance-archive-g' }],
    onPick: (item, info) => { if (item.act === 'glance-archive-g') info.go('34-glance-archive', { variant: 'g', state: 'populated' }); },
  });
  Dunton.frameHook({ view: '31-inline-glance', variant: 'g', hook: 'menu', menu: 'page',
    items: info => info.link ? [{ label: 'Open in Glance', act: 'inline-g' }] : [],
    onPick: (item, info) => {
      if (item.act !== 'inline-g' || !info.link) return;
      const page = info.data.glances.open.concat(Object.values(info.data.views).flat()).find(p => info.link.url.includes(p.url));
      if (!page) return;
      G.current = null; G.hookPage = { ...page, space: info.space.id };
      info.go('31-inline-glance', { variant: 'g', state: 'glance-open' });
    },
  });
  Dunton.command({ id: 'astra-glance-archive', label: 'Recently closed Glances', need: ['get back a Glance I closed'], run: ctx => G.show(ctx, '34-glance-archive', 'populated') });
  Dunton.command({ id: 'astra-glance-tab', label: 'Open Glance as tab', need: ['Open as tab'], run: ctx => G.show(ctx, '32-glance-promotion', 'clean-promotion') });
  Dunton.command({ id: 'astra-glance-beside', label: 'Open Glance beside source', need: ['Open beside source'], run: ctx => G.show(ctx, '32-glance-promotion', 'choose-page') });
})();
