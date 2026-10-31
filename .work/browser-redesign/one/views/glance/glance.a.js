// Glance cluster · A "One card, one strap, one sentence" (Fable). Views 30–35 in one module (API 1.1).
// Design: views/glance/NOTES-fable.md. A Glance is always the same card: the live page (a core web-page region) under
// one 44 px strap (Back when there is history, the Profile mark, origin and path, space · Profile, Keep ▾, ✕).
// Everything the cluster ever says — why it opened here, what closing would lose, "this is the one you had", "closed the
// oldest to keep 5", "loaded fresh" — is one plain sentence on a second strap line with at most three buttons, and
// then leaves. The archive (34) is a list of the same straps, opened only when asked. No Glance dock, no counter.
(() => {
  const { esc, icon, mark, short, space: spaceOf, profileOf } = DuntonKit;
  const V = { win: '30-window-glance', inline: '31-inline-glance', promo: '32-glance-promotion', close: '33-glance-close', archive: '34-glance-archive', overflow: '35-glance-overflow' };
  const SLACK = { site: 'slack-app', title: 'Slack', url: 'app.slack.com/client/T0/C-halden-squad' };
  const whereOf = spaceId => { const s = spaceOf(spaceId), p = profileOf(spaceId); return `${s?.name ?? 'General'} · ${p ? short(p) : ''}`; };
  const profName = spaceId => { const p = profileOf(spaceId); return p ? short(p) : ''; };

  // ── model helpers ──
  const open = (ctx, id, extra = {}) => ({ ...ctx.data.glances.open.find(g => g.id === id), history: [], ...extra });
  const closedRec = (ctx, id) => ctx.data.glances.closed.find(c => c.id === id);
  const fromClosed = (ctx, id, extra = {}) => { const c = closedRec(ctx, id); return { id: `re-${c.id}`, url: c.url, title: c.title, site: c.site, space: c.space, from: null, busy: null, history: [], ...extra }; };
  const urlHTML = url => { const i = url.indexOf('/'); return i < 0 ? `<b>${esc(url)}</b>` : `<b>${esc(url.slice(0, i))}</b><span class="gl-path">${esc(url.slice(i))}</span>`; };
  const limitOf = ctx => ctx.settings.get('glance.limit');
  const limitWords = ctx => ctx.settings.labelOf('glance.limit', limitOf(ctx));
  const rel = (ctx, el) => { const w = ctx.root.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - w.left, y: r.top - w.top, width: r.width, height: r.height }; };

  // ── the sentences (one register for the whole cluster) ──
  const N = {
    route: (ctx, g) => ({ html: `Opened in ${esc(spaceOf(g.space).name)} on ${esc(profName(g.space))} — links from ${esc(g.from)} have no rule yet.`,
      buttons: [{ label: `Links from other apps open in: ${ctx.settings.explain('links.externalSpace').label}`, act: 'ext-space', setting: 'links.externalSpace', aria: `Where links from other apps open in: ${ctx.settings.explain('links.externalSpace').label}` }] }),
    remembered: (ctx, g) => ({ html: `Opened in ${esc(spaceOf(g.space).name)} — your rule for ${esc(g.from ?? 'this site’s')} links.`, buttons: [{ label: 'Change rule', act: 'rule' }] }),
    typing: () => ({ html: 'You typed in a form here — closing loses it.', buttons: [{ label: 'Keep as a tab', act: 'keep-tab' }, { label: 'Close anyway', act: 'close-force' }, { label: 'Cancel', act: 'cancel', focus: true }] }),
    download: (ctx, g) => ({ html: `The PDF is still downloading (${Math.round((g.progress ?? 0.45) * 100)} %). If you close, it finishes in Downloads.`, buttons: [{ label: 'Close', act: 'close-force' }, { label: 'Cancel', act: 'cancel', focus: true }] }),
    permission: () => ({ html: 'This page is asking to use your microphone.', buttons: [{ label: 'Don’t allow and close', act: 'close-force' }, { label: 'Cancel', act: 'cancel', focus: true }] }),
    media: () => ({ html: 'A video is playing here — closing stops it.', buttons: [{ label: 'Close', act: 'close-force' }, { label: 'Cancel', act: 'cancel', focus: true }] }),
    stateLoss: (ctx, g) => ({ html: g.busy === 'media' ? 'Keeping this would reload it and restart the video.' : g.busy === 'download' ? 'Keeping this would reload it and stop the download.' : 'Keeping this would reload it and lose what you typed and your sign-in.',
      buttons: [{ label: g.busy === 'typing' ? 'Reload as a tab (loses them)' : 'Reload as a tab', act: 'reload-tab' }, { label: 'Keep glancing', act: 'cancel', focus: true }] }),
    fresh: () => ({ html: 'Loaded fresh — scroll, typing and sign-in did not come back.', buttons: [], leaves: 8000 }),
    copy: (ctx, target) => ({ html: `A fresh copy in ${esc(spaceOf(target).name)} — nothing you typed here came with it.`, buttons: [], leaves: 8000 }),
    duplicate: () => ({ html: 'Already open — this is the one you had.', buttons: [], leaves: 4000 }),
    evicted: (ctx, g, evicted) => ({ html: `Closed <b data-heft="content">${esc(evicted.title)}</b>, your oldest untouched Glance, to keep ${esc(limitWords(ctx))}.`,
      buttons: [{ label: 'Reopen it', act: 'undo-evict' }, { label: 'Keep more Glances', act: 'limit', setting: 'glance.limit', aria: `Keep more Glances · now ${limitWords(ctx)} in ${spaceOf(g.space).name}` }] }),
    allBusy: (ctx, n) => ({ html: `All ${n} other Glances have work in them, so none was closed.`, buttons: [{ label: 'Close one', act: 'close-one', menu: true }, { label: 'Fine', act: 'cancel', focus: true }] }),
    paused: (ctx, g) => ({ html: `${esc(profName(g.space))} is signed out — this Glance is paused.`, buttons: [] }),
  };

  // ── one mount for all six views; `kind` picks the view's states ──
  function mount(ctx, kind) {
    const m = { cards: [], pile: [], layout: 'window', note: null, closed: ctx.data.glances.closed.map(c => ({ ...c })), list: false, editing: null, timers: [], promoted: null, focusAct: null };
    const later = (ms, fn) => m.timers.push(setTimeout(fn, ms));
    const clearTimers = () => { m.timers.forEach(clearTimeout); m.timers = []; };
    const front = () => m.cards[m.cards.length - 1] ?? null;
    const byId = id => m.cards.find(g => g.id === id);
    const cardEl = g => ctx.root.querySelector(`[data-gl="${g.id}"]`);

    const strap = (g, top) => {
      const back = g.history.length ? `<button type="button" class="dk-iconbtn" data-act="back" aria-label="Back">${icon('back')}</button>` : '';
      const addr = m.editing === g.id
        ? `<input class="gl-addr-in" aria-label="Address" value="${esc(g.url)}" spellcheck="false">`
        : `<button type="button" class="gl-addr" data-act="address" aria-label="Address: ${esc(g.url)}"><span data-heft="content">${urlHTML(g.url)}</span></button>`;
      const acts = g.paused ? '' : `<button type="button" class="dk-btn" data-act="keep">Keep</button><button type="button" class="dk-iconbtn gl-more" data-act="keep-menu" aria-label="Keep options" aria-haspopup="menu">${icon('chevron', 14)}</button>`;
      return `<div class="gl-strap" ${top ? 'data-f6-region' : ''}>${back}${mark(profileOf(g.space), 18)}${addr}<span class="gl-where">${esc(whereOf(g.space))}</span>
        <span class="gl-acts">${acts}<button type="button" class="dk-iconbtn" data-act="close" aria-label="Close">${icon('close')}</button></span></div>`;
    };
    const noteHTML = () => {
      const n = m.note; if (!n) return '';
      const btn = b => `<button type="button" class="dk-btn dk-quiet${b.focus ? ' gl-focus' : ''}" data-act="${b.act}"${b.setting ? ` data-setting="${b.setting}"` : ''}${b.setting || b.menu ? ' aria-haspopup="menu"' : ''}${b.aria ? ` aria-label="${esc(b.aria)}"` : ''}>${esc(b.label)}${b.setting || b.menu ? icon('chevron', 14) : ''}</button>`;
      return `<div class="gl-note" role="status"><span class="gl-say">${n.html}</span>${n.buttons.map(btn).join('')}</div>`;
    };
    const card = (g, i) => {
      const top = i === m.cards.length - 1;
      const cls = ['gl-card', m.layout === 'inline' ? 'gl-inline' : m.layout === 'beside' ? 'gl-beside' : m.layout === 'pair' ? 'gl-paired' : 'gl-window', g.nudge ? 'gl-nudge' : ''].join(' ');
      return `<section class="${cls}" data-gl="${esc(g.id)}" aria-label="Glance: ${esc(g.title)}"${g.paused ? ' data-paused' : ''}>${strap(g, top)}${top ? noteHTML() : ''}<div class="gl-page" tabindex="-1"></div></section>`;
    };
    const pile = () => m.pile.map((_, i) => `<div class="gl-pile-box" aria-hidden="true" style="--off:${Math.min(i + 1, 6) * 22}px"></div>`).reverse().join('');

    // 34: the list of the same straps
    // Recency groups (the sitemap's order); each row names its space and Profile. Words are kept to the person's own.
    // An older day is named by its date ("Fri 23 Oct"), as rows elsewhere write it: a weekday alone could be any week.
    const dayOf = c => (c.closedAt.includes('·') ? c.closedAt.split('·')[0].trim() : 'Today');
    const row = c => {
      const meta = `${esc(profName(c.space))} · ${esc(spaceOf(c.space).name)}${c.typed ? ' · unsaved typing' : ''}`;
      // A row whose Profile is signed out cannot open; its last line says why (the Profile is named on the line above), so it never looks broken.
      return c.suspended
        ? `<li><div class="gl-row gl-suspended"><span class="gl-row-title" data-heft="content">${esc(c.title)}</span><span class="gl-row-meta" data-text="meta">${meta}</span><span class="gl-row-why" data-text="meta">Signed out</span></div></li>`
        : `<li><div class="gl-row"><button type="button" class="gl-row-open" data-reopen="${esc(c.id)}"><span class="gl-row-title" data-heft="content">${esc(c.title)}</span><span class="gl-row-meta" data-text="meta">${meta}</span></button><button type="button" class="dk-iconbtn gl-row-x" data-remove="${esc(c.id)}" aria-label="Remove">${icon('close', 14)}</button></div></li>`;
    };
    const archive = () => {
      const keep = ctx.settings.explain('glance.keep');
      const never = keep.value === 'never';
      const head = `<header class="gl-arch-head"><h2>Closed Glances</h2><button type="button" class="dk-btn dk-quiet" data-act="keep-setting" data-setting="glance.keep" aria-haspopup="menu" aria-label="How long closed Glances are kept: ${esc(keep.label)}">${never ? 'Not kept' : `Kept for ${esc(keep.label)}`}${icon('chevron', 14)}</button></header>`;
      if (!m.closed.length) return `<div class="gl-arch dk-on-page" role="region" aria-label="Closed Glances" data-f6-region>${head}<p class="gl-empty">${never ? '<b>Nothing here.</b> Closed Glances are not kept.' : `<b>Nothing here yet.</b> A closed Glance stays here for ${esc(keep.label)}, address and title only.`}</p></div>`;
      const days = [...new Set(m.closed.map(dayOf))];
      const groups = days.map(d => ({ d, rows: m.closed.filter(c => dayOf(c) === d) }));
      return `<div class="gl-arch dk-on-page" role="region" aria-label="Closed Glances" data-f6-region>${head}<div class="gl-arch-list">${groups.map(x => `<section class="gl-group"><h3>${esc(x.d)}</h3><ul data-choice-set>${x.rows.map(row).join('')}</ul></section>`).join('')}</div></div>`;
    };
    const dialog = () => {
      const n = m.closed.filter(c => c.profile === 'halden').length;
      return `<div class="gl-dlg"><h2>Delete the Halden (client) Profile?</h2><p>Its sign-ins and extensions go with it.</p><p><b>Also removes ${n} closed ${n === 1 ? 'Glance' : 'Glances'} from Halden (client).</b> They cannot be brought back.</p>
        <div class="gl-dlg-acts"><button type="button" class="dk-btn gl-focus" data-act="dlg-cancel">Cancel</button><button type="button" class="dk-btn" data-act="dlg-delete">Delete Profile</button></div></div>`;
    };

    function draw() {
      clearTimers();
      if (ctx.state === 'profile-deleted') { ctx.root.innerHTML = dialog(); focusAfter(); return; }
      const cards = m.cards.map(card).join('');
      ctx.root.innerHTML = `${pile()}${m.layout === 'pair' ? `<div class="gl-pair">${cards}</div>` : cards}${m.list && !m.cards.length ? archive() : ''}`;
      for (const g of m.cards) cardEl(g)?.querySelector('.gl-page').append(ctx.contentRegion('web-page', { site: g.site, title: g.title, url: g.url }));
      for (const g of m.cards) delete g.nudge;
      placeArch();
      if (m.note?.leaves) later(m.note.leaves, () => { m.note = null; draw(); });
      focusAfter();
    }
    // 34 hangs from the Browser menu, where Closed Glances lives; with no menu in sight it stays centred on the page.
    function placeArch() {
      const box = ctx.root.querySelector('.gl-arch'), el = box && ctx.shell.anchor('menu');
      if (!el) return;
      const w = ctx.windowSize, root = ctx.root.getBoundingClientRect(), scale = root.width ? root.width / w.width : 1, r = el.getBoundingClientRect?.();
      const a = r ? { left: (r.left - root.left) / scale, top: (r.top - root.top) / scale, right: (r.right - root.left) / scale, bottom: (r.bottom - root.top) / scale }
        : { left: el.x, top: el.y, right: el.x + el.width, bottom: el.y + el.height };
      if (!(a.right > a.left)) return;
      const bw = box.offsetWidth, side = a.right < w.width * 0.35; // Sidebar: the menu sits at the left, so open to its right
      const left = Math.max(12, Math.min(side ? a.right + 8 : a.right - bw, w.width - bw - 12)), top = side ? a.top : a.bottom + 6;
      box.classList.remove('dk-on-page');
      Object.assign(box.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, maxHeight: `${Math.max(200, Math.min(520, w.height - top - 16))}px` });
    }
    if (kind === V.archive) ctx.shell.address.onMove(placeArch);
    function focusAfter() {
      const r = ctx.root;
      const inp = r.querySelector('.gl-addr-in'); if (inp) { inp.focus(); inp.select(); return; }
      const f = r.querySelector('.gl-focus') ?? (m.focusAct ? r.querySelector(`[data-act="${m.focusAct}"]`) : null);
      m.focusAct = null;
      if (f) return f.focus();
      if (m.list && !m.cards.length) return r.querySelector('.gl-row-open')?.focus();
      r.querySelector('.gl-card:last-of-type .gl-page, .gl-pair .gl-card:last-child .gl-page')?.focus();
    }
    const setNote = (n, { focusPage = false } = {}) => { m.note = n; draw(); if (focusPage) cardEl(front())?.querySelector('.gl-page')?.focus(); };
    const show = (cards, { layout = 'window', desktop = null, note = null, pile = [], list = false } = {}) => {
      m.cards = cards; m.layout = layout; m.note = note; m.pile = pile; m.list = list; m.editing = null;
      ctx.shell.desktop(desktop ? SLACK : null);
      draw();
    };

    // ── actions ──
    const remove = g => { m.cards = m.cards.filter(x => x !== g); m.note = null; };
    function doClose(g) {
      remove(g);
      const rec = { id: `gc-${g.id}`, title: g.title, url: g.url, site: g.site, space: g.space, closedAt: 'just now', profile: profileOf(g.space).id, typed: g.busy === 'typing' };
      m.closed.unshift(rec);
      draw();
      ctx.toast(`Closed ${g.title}`, { undo: () => { m.closed = m.closed.filter(c => c !== rec); m.cards.push(g); draw(); }, action: { label: 'Closed Glances', run: () => ctx.go(V.archive, { state: 'populated' }) } });
    }
    const requestClose = g => (g.busy && !g.paused ? setNote(N[g.busy](ctx, g)) : doClose(g));
    function keep(g, how = 'tab', { reload = false, target = null } = {}) {
      if (how === 'copy') { m.cards.push({ ...g, id: `copy-${g.id}-${target}`, space: target, from: null, busy: null, history: [] }); m.layout = m.layout === 'inline' ? 'window' : m.layout === 'window' ? 'pair' : m.layout; m.note = N.copy(ctx, target); return draw(); }
      if (g.cannotMove && !reload) return setNote(N.stateLoss(ctx, g));
      const el = cardEl(g); const fromRect = el ? rel(ctx, el) : undefined;
      const sp = spaceOf(g.space);
      const sourceTitle = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId())?.title ?? 'this page';
      const id = ctx.shell.tabs.open({ title: g.title, url: g.url, site: g.site, fromRect }, { background: how === 'beside' });
      if (how === 'beside') { m.layout = 'beside'; m.note = null; } else remove(g);
      draw();
      const back = () => { ctx.shell.tabs.close(id, { silent: true }); if (how === 'beside') m.layout = 'inline'; else m.cards.push(g); m.note = null; draw(); };
      ctx.toast(how === 'beside' ? `Beside ${sourceTitle}` : `Now a tab in ${sp.name}${reload ? ' — loaded fresh' : ''}`, { undo: back });
    }
    const keepItems = g => {
      const others = ctx.shell.spaces.list().filter(s => s.id !== g.space).slice(0, 4);
      return [{ label: 'Keep as a tab', shortcut: '⌘↵', act: 'tab' }, { label: m.layout === 'inline' ? 'Keep beside this page' : 'Keep beside the current tab', shortcut: '⌥⌘↵', act: 'beside' }, 'separator', { heading: 'A copy in' },
        ...others.map(s => ({ label: `${s.name} · ${profName(s.id)}`, act: 'copy', target: s.id }))];
    };
    const settingMenu = (id, at, toastOf) => {
      const ex = ctx.settings.explain(id), cur = ctx.settings.get(id);
      ctx.openMenu([{ heading: ex.text }, ...ctx.settings.values(id).map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === cur, value: o.value, setting: id }))],
        { at, label: ex.label ?? id, onPick: it => ctx.settings.set(id, it.value, { toast: toastOf(it) }) });
    };
    const clearAll = () => { const was = m.closed; m.closed = []; draw(); ctx.toast(`Cleared ${was.length} closed Glances`, { undo: () => { m.closed = was; draw(); } }); };
    const keepMenu = at => { // 34 header: how long closed Glances are kept, and the one action on the whole list
      const ex = ctx.settings.explain('glance.keep'), cur = ctx.settings.get('glance.keep');
      ctx.openMenu([{ heading: ex.text }, ...ctx.settings.values('glance.keep').map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === cur, value: o.value, setting: 'glance.keep' })),
        ...(m.closed.length ? ['separator', { label: 'Clear the list now', act: 'clear' }] : [])],
        { at, label: 'Closed Glances are kept for', onPick: it => (it.act === 'clear' ? clearAll() : ctx.settings.set('glance.keep', it.value, { toast: it.value === 'never' ? 'Closed Glances are not kept, everywhere' : `Closed Glances are kept for ${it.label}, everywhere` })) });
    };
    function evict(newCard) { // 35: the oldest untouched Glance leaves to the archive; the new card says so
      const untouched = m.cards.filter(g => !g.busy).sort((a, b) => a.openedAt.localeCompare(b.openedAt));
      const old = untouched[0];
      if (!old) { m.cards.push(newCard); m.pile = m.cards.slice(0, -1); m.cards = [newCard]; m.note = N.allBusy(ctx, m.pile.length); return draw(); }
      m.cards = m.cards.filter(g => g !== old); m.closed.unshift({ id: `gc-${old.id}`, title: old.title, url: old.url, site: old.site, space: old.space, closedAt: 'just now', profile: profileOf(old.space).id });
      m.pile = m.cards; m.cards = [newCard]; m.evicted = old; m.note = N.evicted(ctx, newCard, old); draw();
      ctx.announce(`${old.title} closed to keep ${limitWords(ctx)} Glances. Undo is on the new Glance.`);
    }

    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-act], [data-reopen], [data-remove]'); if (!b) return;
      const g = byId(b.closest('[data-gl]')?.dataset.gl) ?? front();
      if (b.dataset.reopen) { const c = m.closed.find(x => x.id === b.dataset.reopen); if (!c) return; const re = fromClosed(ctx, c.id);
        if (e.metaKey) { m.cards = [re]; return keep(re, 'tab', { reload: true }); }
        return show([re], { note: N.fresh(), list: true }); }
      if (b.dataset.remove) { m.closed = m.closed.filter(c => c.id !== b.dataset.remove); draw(); return ctx.announce('Removed'); }
      const act = b.dataset.act;
      if (act === 'back') { g.url = g.history.pop(); return draw(); }
      if (act === 'address') { m.editing = g.id; return draw(); }
      if (act === 'keep' || act === 'keep-tab') return keep(g, 'tab');
      if (act === 'keep-menu') return ctx.openMenu(keepItems(g), { at: b, label: 'Keep', onPick: it => keep(g, it.act, { target: it.target }) });
      if (act === 'close') return requestClose(g);
      if (act === 'close-force') return doClose(g);
      if (act === 'cancel') { m.note = null; draw(); return ctx.announce('Still glancing'); }
      if (act === 'reload-tab') return keep(g, 'tab', { reload: true });
      if (act === 'ext-space') return settingMenu('links.externalSpace', b, it => `Links from other apps open in ${it.label}`);
      if (act === 'limit') return settingMenu('glance.limit', b, it => (it.value === 'off' ? `No limit on Glances in ${spaceOf(g.space).name}` : `Keeps ${it.label} Glances in ${spaceOf(g.space).name}`));
      if (act === 'rule') return ctx.openSettings({ search: 'where links open' });
      if (act === 'undo-evict') { const old = m.evicted; if (!old) return; m.closed = m.closed.filter(c => c.id !== `gc-${old.id}`); m.pile.push(old); m.evicted = null; m.note = null; draw(); return ctx.announce(`${old.title} is back`); }
      if (act === 'close-one') return ctx.openMenu(m.pile.map(x => ({ label: x.title, note: { typing: 'typing', download: 'downloading', media: 'playing', permission: 'asking for the microphone' }[x.busy] ?? '', act: 'pick', id: x.id })), {
        at: b, label: 'Close one', onPick: it => { const x = m.pile.find(p => p.id === it.id); m.pile = m.pile.filter(p => p !== x); m.note = null; draw(); ctx.toast(`Closed ${x.title}`, { undo: () => { m.pile.push(x); draw(); } }); } });
      if (act === 'keep-setting') return keepMenu(b);
      if (act === 'clear') return clearAll();
      if (act === 'dlg-cancel') return ctx.go(V.archive, { state: 'populated' });
      if (act === 'dlg-delete') { m.closed = m.closed.filter(c => c.profile !== 'halden'); ctx.go(V.archive, { state: 'populated' }); return ctx.toast('Halden (client) Profile deleted'); }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('keydown', e => { // keys inside my own fields: the address draft and the archive rows
      const inp = e.target.closest('.gl-addr-in');
      if (inp) {
        const g = byId(inp.closest('[data-gl]').dataset.gl);
        if (e.key === 'Enter') { e.preventDefault(); const v = inp.value.trim(); if (v && v !== g.url) { g.history.push(g.url); g.url = v; } m.editing = null; draw(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); m.editing = null; draw(); }
        return;
      }
      const rowBtn = e.target.closest('.gl-row-open');
      if (rowBtn) {
        const rows = [...ctx.root.querySelectorAll('.gl-row-open')], i = rows.indexOf(rowBtn);
        if (e.key === 'ArrowDown') { e.preventDefault(); rows[Math.min(i + 1, rows.length - 1)].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); rows[Math.max(i - 1, 0)].focus(); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const id = rowBtn.dataset.reopen; m.closed = m.closed.filter(c => c.id !== id); draw(); ctx.root.querySelectorAll('.gl-row-open')[Math.min(i, rows.length - 2)]?.focus(); ctx.announce('Removed'); }
      }
    }, { signal: ctx.signal });
    for (const id of ['glance.limit', 'glance.keep', 'links.externalSpace']) ctx.settings.on(id, () => draw());

    // ── states per view ──
    const ALL = {
      [V.win]: {
        opened: () => show([open(ctx, 'gl-2')], { desktop: true }),
        untouched: () => show([open(ctx, 'gl-2')]),
        route: () => show([open(ctx, 'gl-2')], { desktop: true, note: N.route(ctx, open(ctx, 'gl-2')) }),
        remembered: () => { const g = open(ctx, 'gl-2', { space: 'studio-halden' }); show([g], { desktop: true, note: N.remembered(ctx, g) }); },
        navigated: () => { const a = open(ctx, 'gl-2'), b = open(ctx, 'gl-3'); show([{ ...a, url: b.url, title: b.title, site: b.site, history: [a.url] }], { desktop: true }); },
        closed: () => { show([], { desktop: true }); const g = open(ctx, 'gl-2'); ctx.toast(`Closed ${g.title}`, { undo: () => show([g], { desktop: true }), action: { label: 'Closed Glances', run: () => ctx.go(V.archive, { state: 'populated' }) } }); },
        'closed-busy': () => { const g = open(ctx, 'gl-1'); show([g], { desktop: true, note: N.typing() }); },
        promoted: () => { show([]); if (!m.promoted) { const g = open(ctx, 'gl-2'); m.promoted = ctx.shell.tabs.open({ title: g.title, url: g.url, site: g.site }, { background: true }); ctx.toast(`Now a tab in ${spaceOf(g.space).name}`, { undo: () => { ctx.shell.tabs.close(m.promoted, { silent: true }); m.promoted = null; show([g]); } }); } },
        overflow: () => { ctx.shell.spaces.activate('personal-general'); m.cards = ['gl-1', 'gl-2', 'gl-3', 'gl-4', 'gl-5'].map(id => open(ctx, id)); m.layout = 'window'; ctx.shell.desktop(SLACK); evict(fromClosed(ctx, 'gc-5', { id: 'gl-new', space: 'personal-general', from: 'Slack', openedAt: '15:20' })); },
        'other-profile': () => show([fromClosed(ctx, 'gc-8', { from: 'Mail' })], { desktop: true }),
        paused: () => { const g = fromClosed(ctx, 'gc-8', { paused: true }); show([g], { desktop: true, note: N.paused(ctx, g) }); },
        long: () => show([open(ctx, 'gl-4', { space: 'studio-halden' })], { desktop: true }),
      },
      [V.inline]: {
        open: () => show([open(ctx, 'gl-3', { busy: null, space: ctx.shell.spaces.current() })], { layout: 'inline' }),
        inherited: () => show([open(ctx, 'gl-3', { busy: null, space: ctx.shell.spaces.current() })], { layout: 'inline' }),
        'another-space': () => { const g = open(ctx, 'gl-3', { busy: null, space: 'studio-halden', from: null }); show([g], { note: N.remembered(ctx, g) }); },
        dismissed: () => { show([]); ctx.announce('Back to the page'); },
        promoted: () => { show([open(ctx, 'gl-3', { busy: null, space: ctx.shell.spaces.current() })], { layout: 'beside' }); },
        busy: () => show([open(ctx, 'gl-1', { space: ctx.shell.spaces.current() })], { layout: 'inline', note: N.typing() }),
        auto: () => show([]),
      },
      [V.promo]: {
        clean: () => { show([open(ctx, 'gl-2')]); m.focusAct = 'keep'; focusAfter(); },
        split: () => { show([open(ctx, 'gl-3', { busy: null, space: ctx.shell.spaces.current() })], { layout: 'beside' }); },
        'state-loss': () => { const g = open(ctx, 'gl-1', { cannotMove: true }); show([g], { note: N.stateLoss(ctx, g) }); },
        'another-space': () => { const g = open(ctx, 'gl-2'); show([g, { ...g, id: 'copy-gl-2', space: 'studio-halden', from: null }], { layout: 'pair', note: N.copy(ctx, 'studio-halden') }); },
        declined: () => { show([open(ctx, 'gl-2')]); ctx.announce('Still glancing'); },
        'after-restore': () => show([fromClosed(ctx, 'gc-3')], { note: N.fresh() }),
      },
      [V.close]: {
        untouched: () => show([open(ctx, 'gl-2')], { desktop: true }),
        typed: () => show([open(ctx, 'gl-1')], { desktop: true, note: N.typing() }),
        download: () => { const g = open(ctx, 'gl-3'); show([g], { desktop: true, note: N.download(ctx, g) }); },
        permission: () => show([open(ctx, 'gl-5')], { desktop: true, note: N.permission() }),
        media: () => show([open(ctx, 'gl-4')], { desktop: true, note: N.media() }),
        eviction: () => ALL[V.win].overflow(),
        'session-end': () => { show([]); m.closed = m.closed.map(c => (c.id === 'gc-3' || c.id === 'gc-4' || c.id === 'gc-6' ? { ...c, typed: c.id === 'gc-6' } : c)); ctx.toast('3 Glances from yesterday are in Closed Glances', { action: { label: 'Closed Glances', run: () => ctx.go(V.archive, { state: 'populated' }) } }); },
        'profile-loss': () => ALL[V.win].paused(),
      },
      [V.archive]: {
        empty: () => { m.closed = []; show([], { list: true }); },
        populated: () => { m.closed = ctx.data.glances.closed.map(c => ({ ...c })); show([], { list: true }); },
        restored: () => { m.closed = ctx.data.glances.closed.map(c => ({ ...c })); show([fromClosed(ctx, 'gc-1')], { note: N.fresh(), list: true }); },
        promoted: () => { m.closed = ctx.data.glances.closed.map(c => ({ ...c })); show([], { list: true }); if (!m.promoted) { const g = fromClosed(ctx, 'gc-3'); m.promoted = ctx.shell.tabs.open({ title: g.title, url: g.url, site: g.site }, { background: true }); ctx.toast(`Now a tab in ${spaceOf(g.space).name} — loaded fresh`, { undo: () => { ctx.shell.tabs.close(m.promoted, { silent: true }); m.promoted = null; } }); } },
        retention: () => { ALL[V.archive].populated(); const b = ctx.root.querySelector('[data-act="keep-setting"]'); if (b) keepMenu(b); },
        cleared: () => { const was = ctx.data.glances.closed.map(c => ({ ...c })); m.closed = []; show([], { list: true }); ctx.toast(`Cleared ${was.length} closed Glances`, { undo: () => { m.closed = was; draw(); } }); },
        suspended: () => { ALL[V.archive].populated(); ctx.root.querySelector('.gl-suspended')?.scrollIntoView({ block: 'nearest' }); ctx.announce('Two Glances are waiting for their space to return'); },
        'profile-deleted': () => { m.closed = ctx.data.glances.closed.map(c => ({ ...c })); ctx.shell.desktop(null); draw(); },
      },
      [V.overflow]: {
        duplicate: () => { show([open(ctx, 'gl-2', { nudge: true })], { desktop: true, note: N.duplicate() }); ctx.announce('Already open. This is the Glance you had.'); },
        'two-spaces': () => { const g = open(ctx, 'gl-2'); show([g, { ...g, id: 'gl-2-studio', space: 'studio-general', from: 'Mail' }], { layout: 'pair', desktop: true }); },
        'under-cap': () => show([open(ctx, 'gl-2')], { desktop: true }),
        evicted: () => ALL[V.win].overflow(),
        'all-busy': () => { ctx.shell.spaces.activate('personal-general'); m.cards = ['gl-1', 'gl-3', 'gl-4', 'gl-5'].map(id => open(ctx, id)).concat([open(ctx, 'gl-2', { busy: 'media' })]); m.layout = 'window'; ctx.shell.desktop(SLACK); evict(fromClosed(ctx, 'gc-5', { id: 'gl-new', space: 'personal-general', from: 'Slack', openedAt: '15:20' })); },
        'cap-repeat': () => { ALL[V.win].overflow(); m.note.leaves = 0; m.focusAct = 'limit'; focusAfter(); },
        'cap-off': () => { const all = ['gl-1', 'gl-2', 'gl-3', 'gl-4', 'gl-5'].map(id => open(ctx, id)).concat(['gc-5', 'gc-6', 'gc-7'].map(id => fromClosed(ctx, id, { space: 'personal-general' }))); show([all[all.length - 1]], { desktop: true, pile: all.slice(0, -1) }); },
      },
    }; const S = ALL[kind];

    return {
      setState(s) { (S[s] ?? Object.values(S)[0])(); },
      update() { draw(); },
      onKey(c) {
        const g = front();
        if (c === 'Escape') {
          if (m.editing) { m.editing = null; draw(); return true; }
          if (m.note && m.note.buttons.length) { m.note = null; draw(); ctx.announce('Still glancing'); return true; }
          if (m.note) { m.note = null; draw(); return true; }
          if (g) { requestClose(g); return true; }
          if (m.list) { ctx.close(); return true; }
          return false;
        }
        if (c === 'Meta+Enter') {
          const rowBtn = document.activeElement?.closest?.('.gl-row-open');
          if (rowBtn) { const re = fromClosed(ctx, rowBtn.dataset.reopen); m.cards = [re]; keep(re, 'tab', { reload: true }); return true; }
          if (g && !g.paused) { keep(g, 'tab'); return true; }
          return false;
        }
        if (c === 'Alt+Meta+Enter' && g && !g.paused) { keep(g, 'beside'); return true; }
        if ((c === 'Meta+W' || c === 'Control+W') && g) { requestClose(g); return true; }
        if ((c === 'Meta+L' || c === 'Control+L') && g) { m.editing = g.id; draw(); return true; }
        return false;
      },
      unmount() { clearTimers(); },
    };
  }

  const CARD_KEYS = { keys: ['Escape', 'Meta+Enter', 'Alt+Meta+Enter'], windowKeys: ['Meta+W', 'Control+W', 'Meta+L', 'Control+L'] };
  Dunton.view({ id: V.win, variant: 'a', name: 'One strap', familiar: 'new', slot: 'overlay', ...CARD_KEYS, settings: ['links.externalSpace'],
    states: [{ id: 'opened', label: 'Opened' }, { id: 'untouched', label: 'Main window untouched' }, { id: 'route', label: 'Route explained' }, { id: 'remembered', label: 'Route remembered' }, { id: 'navigated', label: 'Navigated within' },
      { id: 'closed', label: 'Closed, untouched' }, { id: 'closed-busy', label: 'Closed, in progress (→ 33)' }, { id: 'promoted', label: 'Promoted (→ 32)' }, { id: 'overflow', label: 'Overflow (→ 35)' },
      { id: 'other-profile', label: 'Another Profile' }, { id: 'paused', label: 'Profile signed out' }, { id: 'long', label: 'Long names' }],
    quietState: 'opened', taskState: 'route', mount: ctx => mount(ctx, V.win) });
  Dunton.view({ id: V.inline, variant: 'a', name: 'One strap', familiar: 'new', slot: 'overlay', ...CARD_KEYS,
    states: [{ id: 'open', label: 'Glance open' }, { id: 'inherited', label: 'Inherited identity' }, { id: 'another-space', label: 'Another space requested' }, { id: 'dismissed', label: 'Dismissed' }, { id: 'promoted', label: 'Promoted beside (→ 32)' }, { id: 'busy', label: 'Interactive Glance (→ 33)' }, { id: 'auto', label: 'Automatic Glance (later, opt-in)' }],
    quietState: 'open', taskState: 'open', mount: ctx => mount(ctx, V.inline) });
  Dunton.view({ id: V.promo, variant: 'a', name: 'One strap', familiar: 'new', slot: 'overlay', ...CARD_KEYS,
    states: [{ id: 'clean', label: 'Clean promotion' }, { id: 'split', label: 'Promotion to split' }, { id: 'state-loss', label: 'State-loss warning' }, { id: 'another-space', label: 'Another-space request' }, { id: 'declined', label: 'Promotion declined' }, { id: 'after-restore', label: 'After archive restore' }],
    quietState: 'clean', taskState: 'state-loss', mount: ctx => mount(ctx, V.promo) });
  Dunton.view({ id: V.close, variant: 'a', name: 'One strap', familiar: 'new', slot: 'overlay', ...CARD_KEYS,
    states: [{ id: 'untouched', label: 'Untouched close' }, { id: 'typed', label: 'Typed input present' }, { id: 'download', label: 'Download in progress' }, { id: 'permission', label: 'Permission request open' }, { id: 'media', label: 'Active media' }, { id: 'eviction', label: 'Overflow eviction (→ 35)' }, { id: 'session-end', label: 'Session end or restart' }, { id: 'profile-loss', label: 'Profile loss' }],
    quietState: 'untouched', taskState: 'typed', mount: ctx => mount(ctx, V.close) });
  Dunton.view({ id: V.archive, variant: 'a', name: 'One strap', familiar: 'chrome', slot: { default: 'overlay', 'profile-deleted': 'dialog' }, keys: ['Escape', 'Meta+Enter', 'Alt+Meta+Enter'], windowKeys: ['Meta+W', 'Control+W', 'Meta+L', 'Control+L'], settings: ['glance.keep'],
    states: [{ id: 'empty', label: 'Empty' }, { id: 'populated', label: 'Populated' }, { id: 'restored', label: 'Restored' }, { id: 'promoted', label: 'Promoted from archive' }, { id: 'retention', label: 'Retention configured' }, { id: 'cleared', label: 'Expired / cleared' }, { id: 'suspended', label: 'Space temporarily unavailable' }, { id: 'profile-deleted', label: 'Profile deleted' }],
    quietState: 'empty', taskState: 'populated', mount: ctx => mount(ctx, V.archive) });
  Dunton.view({ id: V.overflow, variant: 'a', name: 'One strap', familiar: 'new', slot: 'overlay', ...CARD_KEYS, settings: ['glance.limit'],
    states: [{ id: 'duplicate', label: 'Duplicate within one space' }, { id: 'two-spaces', label: 'Same URL, another space' }, { id: 'under-cap', label: 'Under the cap' }, { id: 'evicted', label: 'Overflow, safe eviction' }, { id: 'all-busy', label: 'Overflow, nothing safe to evict' }, { id: 'cap-repeat', label: 'Cap reached repeatedly' }, { id: 'cap-off', label: 'Cap disabled' }],
    quietState: 'under-cap', taskState: 'evicted', mount: ctx => mount(ctx, V.overflow) });

  // The archive is reached from the toast after a close, the browser menu, and the palette. No new chord.
  Dunton.frameHook({ view: V.archive, variant: 'a', hook: 'menu', menu: 'browser', items: () => [{ label: 'Closed Glances', act: 'closed-glances' }], onPick: (it, info) => { if (it.act === 'closed-glances') info.go(V.archive, { state: 'populated' }); } });
  Dunton.command({ id: 'fable-glance-closed-glances', label: 'Closed Glances', need: ['get back a Glance I closed', 'closed Glances', 'reopen a Glance'], run: ctx => ctx.go(V.archive, { state: 'populated' }) });
})();
