// Glance · Opus (d): one bar. Views 30–35. Design: views/glance/NOTES-opus.md; UX build 2: review/ux2/SYNTHESIS.md T3.
// Every Glance, window or inline, wears the kit's one bar (✕ Close · domain · Profile · space · Open as tab ⌄). A question
// (closing would lose something) is a kit note under the bar; a fact about the route is a bubble under the Profile · space
// chip; a plain receipt is the bottom pill with Undo. The frame's chrome never shows a Glance stack, count or limit.
// Closed Glances live in the floor's Library (view 34). No desktop stage: nothing slides over the sidebar (D4).
(() => {
  const { esc, icon, plate, short, space, profileOf, fav } = DuntonKit;
  let DATA = null; // ctx.data, set at each mount (module helpers below read it)
  const D = () => DATA;
  const ID = { win: '30-window-glance', inline: '31-inline-glance', promo: '32-glance-promotion', close: '33-glance-close', archive: '34-glance-archive', over: '35-glance-overflow' };
  const WINDOW_KEYS = ['Meta+W', 'Control+W', 'F6', 'Shift+F6'];
  const KEYS = ['Escape', 'Meta+O', 'Shift+Meta+O'];
  const statesOf = (id, extra = []) => [...Dunton.facts.get(id).states, ...extra];
  const where = sp => `${short(profileOf(sp))} · ${space(sp).name}`;
  const domainOf = url => url.split('/')[0];
  // gl-1 is the tax form with a sign-in started: it cannot move to a tab without loading again, in every view (32 and 33
  // agree, SYNTHESIS S14). Typing on a page that can move goes with it to the tab.
  const openG = id => ({ ...D().glances.open.find(g => g.id === id), ...(id === 'gl-1' ? { cantMove: true } : {}) });
  const closedG = id => { const r = D().glances.closed.find(g => g.id === id); return { ...r, from: null, busy: null }; };
  const viewG = (sp, site, extra = {}) => { const v = (D().views[sp] ?? []).find(x => x.site === site); return { id: `v-${sp}-${site}`, title: v.title, url: v.url, site, space: sp, busy: null, ...extra }; };
  const content = s => `<span data-heft="content">${esc(s)}</span>`;
  const btn = (a, label, { primary, quiet = !primary, name, attrs = '' } = {}) =>
    `<button type="button" class="dk-btn${primary ? ' dk-primary' : quiet ? ' dk-quiet' : ''}" data-act="${a}"${name ? ` aria-label="${esc(name)}"` : ''} ${attrs}>${esc(label)}</button>`;

  // ── What a Glance says. A question (close safeguards) is a kit note under the bar. A fact about the route is a bubble
  // under the Profile · space chip (§ 4). A plain receipt ("closed X") is the bottom pill with Undo (FD5). ──
  const NOTE = {
    typing: g => ({ ask: true, text: `You typed in 2 fields on this page. Closing loses it.${g && !g.cantMove ? ' Open as tab keeps it.' : ''}`, acts: [['keep', 'Keep open', true], ['discard', 'Close anyway']] }),
    download: g => ({ ask: true, text: `A file from ${domainOf(g.url)} is still downloading (${Math.round((g.progress ?? 0.45) * 100)}%). It keeps going if you close.`, acts: [['discard', 'Close', true], ['keep', 'Keep open']] }),
    permission: g => ({ ask: true, text: `${domainOf(g.url)} is asking to use your location. Closing says no, this time only.`, acts: [['discard', 'Close', true], ['keep', 'Keep open']] }),
    media: () => ({ ask: true, text: 'A video is playing. Closing stops it.', acts: [['discard', 'Close', true], ['keep', 'Keep open']] }),
    loss: g => ({ ask: true, text: `As a tab this page loads again, so what you typed in 2 fields and your sign-in on ${domainOf(g.url)} would be lost. In the Glance, both stay.`, acts: [['keep', 'Stay in Glance', true], ['fresh-tab', 'Open a fresh copy as tab']] }),
    quit: () => ({ ask: true, text: 'Dunton is quitting. You typed in 2 fields here.', acts: [['promote', 'Open as tab and quit', true], ['discard', 'Quit anyway']] }),
    full: sp => ({ ask: true, text: `${where(sp)} is at its limit of 5 Glances and each has something in progress, so none was closed. Keep this one open too?`, acts: [['keep-all', 'Keep all 6 open', true], ['discard', 'Close this one']] }),
    paused: g => ({ ask: true, text: `${profileOf(g.space).name} is not available right now, so this Glance is paused. It comes back when the Profile does.`, acts: [['discard', 'Close']] }),
    // Read from the settings at each draw, so the bubble follows a change made from the menu (and its Undo).
    route: (g, ctx) => {
      const xs = ctx.settings.get('links.externalSpace'), asTab = ctx.settings.get('links.external') === 'tab';
      const to = xs === 'last-general' ? 'the General space of your last Profile' : where(xs);
      const text = !asTab && (xs === 'last-general' || xs === g.space)
        ? `Links from other apps open in ${esc(to)}${xs === 'last-general' ? `, so this one opened in ${esc(where(g.space))}` : ''}.`
        : `From the next link on, links from other apps open ${asTab ? 'as tabs' : 'in a Glance'} in ${esc(to)}. This one stays in ${esc(where(g.space))}.`;
      return { bubble: true, route: g, text, acts: [['more', 'Change', 'Change where links from other apps open']] };
    },
    rule: (g, site) => ({ bubble: true, text: `Your rule for ${esc(site)} links opened this in its own window, in ${esc(where(g.space))}.`, acts: [['rule', 'Change rule']] }),
    // The first Glance opened by holding a link explains itself, once (UX build 8, HelpGlance): Got it is the main answer.
    first: () => ({ bubble: true, label: 'A Glance', text: 'Holding the link opened it on top of your page, so you keep your place. Esc closes it.', acts: [['hold-off', 'Don’t open links this way'], ['first-ok', 'Got it']] }),
  };
  let firstHold = true; // the first-Glance note shows once per session of the prototype
  let pendingLink = null; // a link picked with "Open in a Glance" before 31 was on screen
  const SAY = {
    evicted: (g, sp) => ({ text: `Closed ${g.title}: the Glance limit in ${where(sp)} is 5, and nothing was in progress there.`, undo: 'reopen', action: ['Change limit', 'limit'] }),
    typingKept: (g, sp) => ({ text: `Closed ${g.title}: the Glance limit in ${where(sp)} is 5. The one you were typing in stays.`, undo: 'reopen', action: ['Change limit', 'limit'] }),
    repeated: (g, sp) => ({ text: `Closed ${g.title} to stay at the limit of 5 in ${where(sp)}, the 3rd time today.`, undo: 'reopen', action: ['Change limit', 'limit'] }),
    duplicate: g => ({ text: `Already open. You opened this at ${g.openedAt} from ${g.from}.`, action: ['Open another copy', 'another'] }),
    fresh: () => ({ text: 'A fresh copy, loaded again from Closed Glances.' }),
    restart: () => ({ text: 'Dunton restarted. This is a fresh copy; what you typed could not be kept.' }),
    auto: () => ({ text: 'Links out of linear.app open in a Glance because you turned that on for this site.' }),
  };

  // ── One stage per mount: Window Glances (front last), an Inline Glance, or a split pane. ──
  function stage(ctx) {
    DATA = ctx.data;
    const root = ctx.root;
    let m = blank();
    function blank() { return { wins: [], inline: null, split: null, note: null, say: null, inactive: false, paused: false, lift: false, evicted: null, opener: null }; }

    const front = () => m.inline ?? m.wins[m.wins.length - 1] ?? null;
    const frontEl = () => root.querySelector('.g-win.g-front, .g-sheet');
    const toWin = el => { const a = el.getBoundingClientRect(), r = root.getBoundingClientRect(); return { x: a.left - r.left, y: a.top - r.top, width: a.width, height: a.height }; };

    // One bar for every Glance (the kit's glanceHead): domain · title · Profile · space · Open as tab · one chevron for the
    // other ways to open · ✕ at the top right, like every close. "Open as tab" is one click; the chevron holds Side by side
    // and where links open.
    function dress(el, g, inline) {
      const d = domainOf(g.url);
      const ask = m.note?.ask ? `<div class="g-note">${DuntonKit.note(m.note.text, m.note.acts.map(([act, label, primary]) => ({ act, label, primary })))}</div>` : '';
      el.innerHTML = DuntonKit.glanceHead({ space: g.space, domain: d, title: g.title === g.url ? '' : g.title, promote: { menu: false } }) + ask + '<div class="g-page"></div>';
      el.querySelector('.dk-glance-head .dk-close').insertAdjacentHTML('beforebegin', `<button type="button" class="dk-iconbtn g-more" data-act="more" aria-label="More ways to open" aria-haspopup="menu">${icon('chevron', 14)}</button>`);
      el.querySelector('.dk-glance-head').setAttribute('data-f6-region', '');
      el.querySelector('.g-page').append(ctx.contentRegion('web-page', { site: g.site, title: g.title, url: g.url }));
      if (inline) el.querySelector('[data-act="close"]').setAttribute('aria-keyshortcuts', 'Escape');
    }
    function winEl(g) {
      const el = document.createElement('section');
      el.className = `g-win g-front${m.inactive ? ' g-inactive' : ''}${m.lift ? ' g-lift' : ''}${m.paused ? ' g-paused' : ''}`;
      el.setAttribute('aria-label', `Glance: ${g.title}`); el.tabIndex = -1;
      dress(el, g, false);
      return el;
    }
    function sheetEl(g) {
      const el = document.createElement('section');
      el.className = 'g-sheet'; el.setAttribute('aria-label', `Glance over your page: ${g.title}`); el.tabIndex = -1;
      dress(el, g, true);
      return el;
    }
    function splitEl(g) {
      const el = document.createElement('section');
      el.className = 'g-split'; el.setAttribute('aria-label', `Side by side: ${g.title}`); el.tabIndex = -1;
      el.innerHTML = `<div class="g-pane-head" data-f6-region>${content(g.title)}<button type="button" class="dk-btn dk-quiet" data-act="close-pane">${icon('close', 14)}<span>Close pane</span></button></div><div class="g-page"></div>`;
      el.querySelector('.g-page').append(ctx.contentRegion('web-page', { site: g.site, title: g.title, url: g.url }));
      return el;
    }
    // The route bubble: a kit popover under the Profile · space chip of the front Glance (§ 4: never over the page title).
    function bubbleEl(n) {
      const el = document.createElement('div');
      el.className = 'g-bubble'; el.setAttribute('data-f6-region', '');
      const [act, label, name] = n.acts[0], main = n.acts[1];
      el.innerHTML = DuntonKit.popover({ label: n.label ?? 'Where this Glance opened', body: `<p>${n.text}</p>`, buttons: { secondary: { label, act, attr: name ? `aria-label="${esc(name)}"` : '' }, ...(main ? { primary: { label: main[1], act: main[0] } } : {}) } });
      return el;
    }

    function place() {
      const W = ctx.bounds().width, w = Math.max(520, Math.min(760, Math.round(W * 0.44)));
      const left = W - 12 - w;
      root.querySelectorAll('.g-win').forEach(el => { el.style.width = `${w}px`; el.style.left = `${left}px`; });
      const p = ctx.shell.page.rect();
      const sheet = root.querySelector('.g-sheet');
      if (sheet) {
        const sw = Math.min(p.width - 24, Math.max(520, Math.min(880, Math.round(p.width * 0.62))));
        Object.assign(sheet.style, { left: `${p.x + p.width - 12 - sw}px`, top: `${p.y + 12}px`, width: `${sw}px`, height: `${p.height - 24}px` });
      }
      const split = root.querySelector('.g-split');
      if (split) { const sw = Math.round(p.width / 2); Object.assign(split.style, { left: `${p.x + p.width - sw}px`, top: `${p.y}px`, width: `${sw}px`, height: `${p.height}px` }); }
      const here = root.querySelector('.g-here');
      if (here && m.opener) { const r = m.opener; Object.assign(here.style, { left: `${r.x}px`, top: `${r.y + r.height - 2}px`, width: `${r.width}px` }); }
      const bubble = root.querySelector('.g-bubble'), chip = frontEl()?.querySelector('.dk-plate'), box = frontEl();
      if (bubble && chip && box) {
        const c = toWin(chip), b = toWin(box), bw = Math.min(360, b.width - 16);
        const x = Math.max(b.x + 8, Math.min(c.x, b.x + b.width - 8 - bw));
        Object.assign(bubble.style, { left: `${x}px`, top: `${c.y + c.height + 8}px`, width: `${bw}px` });
        bubble.style.setProperty('--ax', `${Math.max(14, Math.min(bw - 28, c.x + c.width / 2 - x - 6))}px`);
      }
    }

    function render() {
      root.innerHTML = '';
      if (m.note?.route) m.note = NOTE.route(m.note.route, ctx);
      const n = m.wins.length;
      if (n) root.append(winEl(m.wins[n - 1]));
      if (m.inline) { if (m.opener) { const h = document.createElement('div'); h.className = 'g-here'; h.setAttribute('aria-hidden', 'true'); root.append(h); } root.append(sheetEl(m.inline)); }
      if (m.split) root.append(splitEl(m.split));
      if (m.note?.bubble && frontEl()) root.append(bubbleEl(m.note));
      place();
    }
    // A receipt: the bottom pill, at the Glance's foot, with Undo or one action.
    function speak(s) {
      if (!s) return;
      ctx.toast(s.text, { undo: s.undo ? () => act[s.undo]() : undefined, action: s.action ? { label: s.action[0], run: () => act[s.action[1]]() } : undefined });
    }
    function set(next) { m = { ...blank(), ...next }; render(); const s = m.say; m.say = null; speak(s); }
    const focusFront = () => frontEl()?.focus({ preventScroll: true });
    // A question under the bar: the Glance itself takes focus (no ring on an answer nobody chose yet); Tab reaches the answers.
    const focusAsk = () => focusFront();
    const plainNote = () => root.querySelector('.g-note .dk-note-text, .g-bubble .dk-body')?.textContent ?? '';

    function requestClose() {
      const g = front(); if (!g) return false;
      if (m.note?.ask) return true;
      if (g.busy) { m.note = NOTE[g.busy](g); render(); focusAsk(); ctx.announce(plainNote()); return true; }
      closeFront(); return true;
    }
    function closeFront() {
      if (m.inline) { m.inline = null; m.note = null; render(); ctx.announce('Back on your page.'); m.openerEl?.focus(); return; }
      m.wins.pop(); m.note = null; render();
      if (m.wins.length) focusFront();
    }
    function promote({ fresh = false } = {}) {
      const g = front(), el = frontEl(); if (!g || !el) return;
      if (g.cantMove && !fresh) { m.note = NOTE.loss(g); render(); focusAsk(); ctx.announce(plainNote()); return; }
      const rect = toWin(el);
      if (m.inline) m.inline = null; else m.wins.pop();
      m.note = null; render();
      const r = ctx.shell.spaces.activate(g.space);
      const had = ctx.shell.tabs.list().find(t => t.url === g.url);
      if (had) ctx.shell.tabs.select(had.id); else ctx.shell.tabs.open({ title: g.title, url: g.url, site: g.site, fromRect: rect });
      if (!r?.windowChanged) ctx.announce(`${fresh ? 'Opened a fresh copy' : 'Opened'} as a tab in ${where(g.space)}.`);
    }
    function sideBySide() {
      const g = front(); if (!g) return;
      if (!m.inline) { m.wins.pop(); ctx.shell.spaces.activate(g.space); }
      m.inline = null; m.note = null; m.split = g; render();
      ctx.announce(`Side by side in ${where(g.space)}.`);
    }
    // The chevron: Side by side, and (a window Glance) where links from other apps open. One menu, one place.
    function moreMenu(at) {
      const g = front(); if (!g) return;
      const items = [{ label: m.inline ? 'Side by side' : 'Open beside the current tab', shortcut: '⇧⌘O', act: 'side' }];
      if (!m.inline) {
        const xs = ctx.settings.explain('links.externalSpace'), xt = ctx.settings.explain('links.external');
        items.push('separator', { heading: `Links from other apps open in${xs.source ? ` · ${xs.source}` : ''}` },
          ...ctx.settings.values('links.externalSpace').map(v => ({ label: `Open links in ${v.label}`, role: 'menuitemradio', checked: v.value === xs.value, setting: 'links.externalSpace', row: 'links.externalSpace', value: v.value })),
          { heading: `Links from other apps open as${xt.source ? ` · ${xt.source}` : ''}` },
          { label: 'Open links from other apps in a Glance', role: 'menuitemradio', checked: xt.value === 'glance', setting: 'links.external', row: 'links.external', value: 'glance' },
          { label: 'Open links from other apps as tabs', role: 'menuitemradio', checked: xt.value === 'tab', setting: 'links.external', row: 'links.external', value: 'tab' });
      }
      ctx.openMenu(items, { at: at instanceof Element ? at : root.querySelector('.g-more'), label: 'More ways to open', onPick: it => {
        if (it.act) return act[it.act]();
        if (!it.row) return;
        const back = change(ctx, it.row, it.value, 'browser');
        ctx.toast(`${it.label}, from the next link on. This Glance stays where it is.`, { undo: back });
      } });
    }
    function limitMenu() {
      const sp = ctx.space.id, ex = ctx.settings.explain('glance.limit');
      ctx.openMenu([{ heading: `Glance limit in ${where(sp)}${ex.source ? ` · ${ex.source}` : ''}` },
        ...ctx.settings.values('glance.limit').map(v => ({ label: v.label, role: 'menuitemradio', checked: v.value === ex.value, setting: 'glance.limit', value: v.value }))],
        { at: frontEl()?.querySelector('.dk-plate') ?? root.querySelector('.g-more'), label: 'Glance limit', onPick: it => {
          if (!it.value || ctx.settings.get('glance.limit') === it.value) return;
          const back = change(ctx, 'glance.limit', it.value, 'space');
          ctx.toast(`Glance limit in ${where(sp)}: ${it.label}`, { undo: back });
        } });
    }

    const act = {
      close: () => requestClose(), discard: () => closeFront(),
      keep: () => { m.note = null; render(); focusFront(); ctx.announce('Still open.'); },
      'keep-all': () => { m.note = null; render(); focusFront(); ctx.announce('All 6 stay open.'); },
      promote: () => promote(), 'fresh-tab': () => promote({ fresh: true }),
      side: () => sideBySide(), more: b => moreMenu(b),
      reopen: () => { const g = m.evicted; if (!g) return; m.evicted = null; m.wins.push({ ...g, busy: null }); render(); focusFront(); speak(SAY.fresh()); ctx.announce(`Opened again: ${g.title}. A fresh copy.`); },
      limit: () => limitMenu(),
      another: () => { const g = front(); m.note = null; m.lift = false; m.wins.push({ ...g, id: `${g.id}-copy` }); render(); focusFront(); ctx.announce(`Opened another copy of ${g.title}.`); },
      rule: () => ctx.openSettings({ search: 'where links open' }),
      'first-ok': () => { m.note = null; render(); focusFront(); },
      'hold-off': () => { m.note = null; render(); focusFront(); const back = change(ctx, 'glance.hold', false, 'profile'); ctx.toast(`Holding a link won’t open it on top any more, anywhere in ${short(ctx.profile)}.`, { undo: back }); },
      'close-pane': () => { m.split = null; render(); ctx.announce('Pane closed.'); },
    };

    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (b && root.contains(b)) act[b.dataset.act]?.(b);
    }, { signal: ctx.signal });
    root.addEventListener('pointerdown', e => { if (m.inactive && e.target.closest('.g-win')) { m.inactive = false; e.target.closest('.g-win').classList.remove('g-inactive'); } }, { signal: ctx.signal });
    // Click-away on the source page dismisses an Inline Glance (a busy one asks first).
    document.addEventListener('pointerdown', e => { if (m.inline && !m.note?.ask && e.target.closest?.('.fr-page')) requestClose(); }, { signal: ctx.signal });
    ctx.shell.address.onMove(place);
    const routeNote = () => { if (!m.note?.route) return; m.note = NOTE.route(m.note.route, ctx); const p = root.querySelector('.g-bubble .dk-body p'); if (p) p.innerHTML = m.note.text; };
    ctx.settings.on('links.externalSpace', routeNote); ctx.settings.on('links.external', routeNote);

    function inGlance() { const el = frontEl(), a = document.activeElement; return !!el && (el.contains(a) || root.querySelector('.g-bubble')?.contains(a) || (m.inline && (a === document.body || a?.closest?.('.fr-page')))); }
    function onKey(c) {
      const el = frontEl();
      if (c === 'Escape') { if (!el) return false; if (m.note?.ask) { act.keep(); return true; } return requestClose(); }
      if (!inGlance()) return false;
      if (c === 'Meta+W' || c === 'Control+W') return requestClose();
      if (c === 'Meta+O') { promote(); return true; }
      if (c === 'Shift+Meta+O') { sideBySide(); return true; }
      if (c === 'F6' || c === 'Shift+F6') {
        const stops = [el, el.querySelector('.dk-glance-head [data-act]'), el.querySelector('.g-note [data-act]') ?? root.querySelector('.g-bubble [data-act]')].filter(Boolean);
        const a = document.activeElement, zone = a?.closest?.('.g-note, .g-bubble') ? 2 : a?.closest?.('.dk-glance-head') ? 1 : 0;
        const at = Math.min(zone, stops.length - 1), next = stops[(at + (c === 'F6' ? 1 : -1) + stops.length) % stops.length];
        next.focus(); return true;
      }
      return false;
    }
    return { get m() { return m; }, set, render, place, focusFront, focusAsk, onKey, act, plainNote };
  }

  // Change a setting row and remember how to put it back exactly (reset when that scope held nothing before).
  function change(ctx, row, value, scope) {
    const prev = ctx.settings.set(row, value, { scope, toast: false });
    return () => (prev === undefined ? ctx.settings.reset(row, { scope }) : ctx.settings.set(row, prev, { scope, silent: true }));
  }
  // Radios for one setting row (the Closed Glances panel, 34/d): plain buttons, the value's source beside them, Undo after a change.
  function radiosHTML(ctx, row, { scope, head, name, undo }) {
    const ex = ctx.settings.explain(row);
    return `<div class="g-radios" role="radiogroup" aria-label="${esc(head)}" data-setting="${row}" data-choice-set>
      <span class="g-radios-head">${esc(head)}</span>
      ${ctx.settings.values(row).map(v => `<button type="button" role="radio" class="g-radio" data-row="${row}" data-value="${esc(v.value)}" ${scope ? `data-scope="${scope}"` : ''} aria-checked="${v.value === ex.value}" tabindex="${v.value === ex.value ? 0 : -1}" aria-label="${esc(name(v))}">${esc(v.label)}</button>`).join('')}
      <span class="g-src" data-text="meta">${esc(ex.source)}</span>
    </div>${undo ? btn('undo', 'Undo') : ''}`;
  }

  // ── The six states pictures, by view. Each returns the stage model for a state. ──
  const PS = 'personal-general';
  const deck = (...ids) => ids.map(openG);
  const NIF = () => ({ ...viewG('personal-lisbon', 'gov'), id: 'gl-new', space: PS, from: 'Slack', openedAt: '15:20' });

  function windowState(ctx, s) {
    const octo = openG('gl-2');
    switch (s) {
      case 'opened': return { wins: [octo] };
      case 'main-workspace-untouched': return { wins: [octo] };
      case 'route-explained-when-needed': return { wins: [octo], note: NOTE.route(octo, ctx) };
      case 'navigated-within': return { wins: [{ ...openG('gl-3'), busy: null, from: 'Slack' }] };
      case 'closed-untouched': return { wins: [] };
      case 'closed-interactive': { const g = openG('gl-1'); return { wins: [g], note: NOTE.typing(g) }; }
      case 'overflow': return overflowState(ctx, 'overflow-safe-eviction');
      case 'difficult': { const g = viewG('halden-sso', 'confluence', { from: 'Mail', rule: 'halden.atlassian.net' }); return { wins: [g], note: NOTE.rule(g, 'halden.atlassian.net') }; }
      default: return { wins: [octo] };
    }
  }
  function overflowState(ctx, s) {
    const five = deck('gl-3', 'gl-4', 'gl-5', 'gl-1', 'gl-2'); // oldest first; gl-2 is the only one with nothing in progress
    ctx.shell.spaces.activate(PS); // the limit is set per space: the note and its radios name the same one
    switch (s) {
      case 'duplicate-within-one-space': { const g = openG('gl-2'); return { wins: [...deck('gl-3', 'gl-4', 'gl-1'), g], say: SAY.duplicate(g), lift: true }; }
      case 'same-url-another-space': return { wins: [openG('gl-2'), { ...openG('gl-2'), id: 'gl-2-studio', space: 'studio-general', from: 'Mail' }] };
      case 'overflow-safe-eviction': case 'overflow': return { wins: [...deck('gl-3', 'gl-4', 'gl-5', 'gl-1'), NIF()], say: SAY.evicted(five[4], PS), evicted: five[4] };
      case 'overflow-nothing-safe-to-evict': return { wins: [...deck('gl-3', 'gl-4', 'gl-5', 'gl-1'), { ...openG('gl-2'), busy: 'typing' }, NIF()].slice(-6), note: NOTE.full(PS) };
      case 'cap-reached-repeatedly': { const gone = { ...viewG('studio-halden', 'figma'), space: PS }; return { wins: [...deck('gl-3', 'gl-4', 'gl-5', 'gl-1', 'gl-2'), NIF()].slice(-5), say: SAY.repeated(gone, PS), evicted: gone }; }
      case 'cap-disabled': return { wins: [...deck('gl-3', 'gl-4', 'gl-5', 'gl-1', 'gl-2'), NIF()] };
      default: return { wins: [openG('gl-2')] }; // under the cap: an ordinary open, no words
    }
  }
  function inlineState(ctx, s) {
    const src = { 'inherited-identity': ['halden-sso', 'jira'], 'opt-in-automatic-glance': ['studio-halden', 'linear'] }[s] ?? ['studio-runtime', 'blog'];
    const sel = (ctx.data.views[src[0]] ?? []).find(v => v.site === src[1]);
    ctx.shell.spaces.activate(src[0]);
    const tab = ctx.shell.tabs.list().find(t => t.url === sel?.url); if (tab) ctx.shell.tabs.select(tab.id);
    const tokio = viewG('studio-runtime', 'tokio');
    switch (s) {
      case 'inherited-identity': return { inline: viewG('halden-sso', 'confluence') };
      case 'another-space-requested': { const g = { ...viewG('studio-halden', 'figma'), rule: 'figma.com' }; return { wins: [g], note: NOTE.rule(g, 'figma.com') }; }
      case 'dismissed': return {};
      case 'first-glance': return { inline: tokio, note: NOTE.first() };
      case 'promoted-split': return { split: tokio };
      case 'interactive-glance': { const g = { ...tokio, busy: 'typing' }; return { inline: g, note: NOTE.typing(g) }; }
      case 'opt-in-automatic-glance': return { inline: { ...viewG('studio-general', 'github'), space: 'studio-halden' }, say: SAY.auto() };
      default: return { inline: tokio };
    }
  }
  function promoState(ctx, s) {
    const octo = openG('gl-2');
    switch (s) {
      case 'promotion-to-split': ctx.shell.spaces.activate('studio-runtime'); return { split: viewG('studio-runtime', 'tokio') };
      case 'state-loss-warning': { const g = { ...openG('gl-1'), cantMove: true }; return { wins: [g], note: NOTE.loss(g) }; }
      case 'another-space-request': {
        ctx.shell.spaces.activate('studio-general');
        if (!ctx.shell.tabs.list().find(t => t.url === octo.url)) ctx.shell.tabs.open({ title: octo.title, url: octo.url, site: octo.site });
        return { wins: [octo], inactive: true };
      }
      case 'promotion-declined': return { wins: [{ ...openG('gl-1'), cantMove: true }] };
      case 'promotion-after-archive-restore': { const g = closedG('gc-3'); ctx.shell.spaces.activate(g.space); return { wins: [g], say: SAY.fresh() }; }
      default: { // clean promotion: the live page moved into a tab of its own space; no dialog, no toast
        ctx.shell.spaces.activate(octo.space);
        const had = ctx.shell.tabs.list().find(t => t.url === octo.url);
        if (had) ctx.shell.tabs.select(had.id); else ctx.shell.tabs.open({ title: octo.title, url: octo.url, site: octo.site, fromRect: { x: ctx.bounds().width - 532, y: 12, width: 520, height: 600 } });
        return {};
      }
    }
  }
  function closeState(ctx, s) {
    const busy = { 'typed-input-present': 'gl-1', 'download-in-progress': 'gl-3', 'permission-request-open': 'gl-5', 'active-media': 'gl-4' }[s];
    if (busy) { const g = openG(busy); return { wins: [g], note: NOTE[g.busy](g) }; }
    switch (s) {
      case 'overflow-eviction': { ctx.shell.spaces.activate(PS); const gone = openG('gl-2'); return { wins: [...deck('gl-3', 'gl-4', 'gl-5', 'gl-1'), NIF()], say: SAY.typingKept(gone, PS), evicted: gone }; }
      case 'session-end-or-restart': return { wins: [{ ...openG('gl-1'), busy: null }], say: SAY.restart() };
      case 'profile-loss': { const g = closedG('gc-9'); return { wins: [g], note: NOTE.paused(g), paused: true }; }
      default: return { wins: [] }; // untouched close: nothing, no delay
    }
  }

  function windowView(id, name, picture, { quiet, task, extra = [], settings = [], familiar = 'arc', ownState } = {}) {
    Dunton.view({
      id, variant: 'd', name, familiar, states: statesOf(id, extra), quietState: quiet, taskState: task,
      slot: 'overlay', settings, keys: KEYS, windowKeys: WINDOW_KEYS,
      mount(ctx) {
        const S = stage(ctx);
        // Hold a link (or force click) opens it on top (UX build 8, conflict 9); ⌥-click no longer does. Off per site or Profile: glance.hold.
        const pageSite = () => { const t = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId()); return (t?.url ?? '').replace(/^[a-z]+:\/\//, '').split('/')[0]; };
        const openLink = info => {
          const note = firstHold && info.how !== 'menu' ? NOTE.first() : null; if (note) firstHold = false;
          S.set({ inline: { id: 'gl-link', title: info.title || info.url, url: info.url, site: 'article', space: ctx.space.id }, opener: info.rect ?? null, openerEl: info.element ?? null, note });
          S.focusFront(); ctx.announce(`Glance over your page: ${info.title || info.url}. Escape returns to your page.${note ? ` ${S.plainNote()}` : ''}`); return true;
        };
        if (id === ID.inline) ctx.shell.page.onLink(info => (info.inGlance || !['hold', 'force'].includes(info.how) || !ctx.settings.get('glance.hold', { site: pageSite() }) ? false : openLink(info)));
        return {
          setState(s) {
            if (id === ID.inline && pendingLink) { const l = pendingLink; pendingLink = null; openLink(l); return; } // "Open in a Glance" from the page menu
            S.set(picture(ctx, s));
            if (S.m.note?.ask) S.focusAsk(); else S.focusFront();
            if (s === 'dismissed') ctx.announce('Back on your page.');
            else if (S.m.note) ctx.announce(S.plainNote());
            else if (S.m.wins.length) ctx.announce(`Glance: ${S.m.wins[S.m.wins.length - 1].title}, in ${where(S.m.wins[S.m.wins.length - 1].space)}.`);
            ownState?.(ctx, s);
          },
          update() { S.render(); },
          onKey: c => S.onKey(c),
          unmount() {},
        };
      },
    });
  }

  windowView(ID.win, 'One bar', windowState, { quiet: 'opened', task: 'route-explained-when-needed', settings: ['links.external', 'links.externalSpace'],
    extra: [{ id: 'difficult', label: 'Difficult: Halden, a rule, long address' }] });
  windowView(ID.inline, 'One bar', inlineState, { quiet: 'glance-open', task: 'interactive-glance', settings: ['glance.hold'], extra: [{ id: 'first-glance', label: 'First Glance explains itself' }] });
  // Quiet is the Glance before a choice: the clean promotion's result is the frame with one more tab (measured with the frame).
  windowView(ID.promo, 'One bar', promoState, { quiet: 'promotion-declined', task: 'state-loss-warning' });
  windowView(ID.close, 'One bar', closeState, { quiet: 'untouched-close', task: 'typed-input-present', familiar: 'new' });
  windowView(ID.over, 'One bar', overflowState, { quiet: 'under-the-cap', task: 'overflow-safe-eviction', settings: ['glance.limit'] });

  // ── 34 Closed Glances: a side panel opened from History, the palette or an eviction note. ──
  const ARCH_STATES = statesOf(ID.archive);
  const groupOf = r => (r.closedAt.includes('·') ? r.closedAt.split(' · ')[0] : 'Today');
  const timeOf = r => (r.closedAt.includes('·') ? r.closedAt.split(' · ')[1] : r.closedAt);
  Dunton.view({
    id: ID.archive, variant: 'd', name: 'History › Closed Glances', familiar: 'chrome',
    states: ARCH_STATES, quietState: 'empty', taskState: 'populated',
    slot: { default: 'side-panel', restored: 'overlay', 'profile-deleted': 'dialog' },
    settings: ['glance.keep', 'glance.limit'], keys: KEYS, windowKeys: WINDOW_KEYS,
    mount(ctx) {
      DATA = ctx.data;
      const root = ctx.root;
      if (ctx.state === 'restored') {
        const S = stage(ctx);
        return {
          setState() { const g = closedG(chosen ?? 'gc-3'); ctx.shell.spaces.activate(g.space); S.set({ wins: [g], say: SAY.fresh() }); S.focusFront(); ctx.announce(`Opened again: ${g.title}. A fresh copy, loaded again.`); },
          update() { S.render(); }, onKey: c => S.onKey(c),
        };
      }
      let a = {};
      const list = () => D().glances.closed.filter(r => !a.removed.has(r.id) && !a.cleared);
      function rowHTML(r, i) {
        const off = !!r.suspended, site = D().sites[r.site]?.name ?? domainOf(r.url);
        return `<button type="button" class="g-open${off ? ' g-off' : ''}" data-rec="${r.id}" tabindex="${i === 0 ? 0 : -1}" aria-keyshortcuts="Enter Meta+O Delete"
          title="${off ? 'Not available now' : 'Opens again in a Glance · ⌘O opens it as a tab'}"${off ? ' aria-disabled="true"' : ''}>
          ${fav(r.site)}<span class="g-row-text"><span class="g-row-title" data-heft="content">${esc(r.title)}</span>
          <span class="g-row-meta" data-text="meta">${content(site)} · ${plate(r.space)} · ${off ? 'not available now' : esc(timeOf(r))}</span></span></button>
          ${off ? '<span></span>' : `<span class="g-row-acts">${btn('row-tab', 'Open as tab', { attrs: `data-rec="${r.id}" tabindex="-1"` })}<button type="button" class="dk-iconbtn" data-act="row-remove" data-rec="${r.id}" tabindex="-1" aria-label="Remove this one from Closed Glances">${icon('close', 14)}</button></span>`}
          ${a.focusOff === r.id ? `<p class="g-off-why" role="status">This space isn’t available right now, so this can’t open. It comes back if the space does.</p>` : ''}`;
      }
      function draw() {
        if (ctx.state === 'profile-deleted') {
          const gone = D().glances.closed.filter(r => r.profile === 'halden');
          root.innerHTML = `<div class="g-del"><h2>Delete the ${esc(profileOf('halden-sso').name)} Profile?</h2>
            <p>Its sign-ins, history and settings are deleted from this Mac. Its ${gone.length} closed Glances are deleted too:</p>
            <ul class="g-del-list">${gone.map(r => `<li>${content(r.title)}</li>`).join('')}</ul>
            <div class="g-acts">${btn('del-cancel', 'Cancel')}${btn('del-go', 'Delete Profile', { primary: true })}</div></div>`;
          return;
        }
        const keep = ctx.settings.explain('glance.keep'), keepLabel = ctx.settings.labelOf('glance.keep', keep.value);
        const kept = keep.value === 'never' ? 'Closed Glances are not kept' : `Kept for ${keepLabel}`;
        const rows = list();
        let body;
        if (a.settings) {
          body = `<div class="g-set">${radiosHTML(ctx, 'glance.keep', { scope: 'browser', head: 'Keep closed Glances for', name: v => `How long closed Glances are kept: ${v.label}`, undo: a.undo === 'glance.keep' })}
            ${radiosHTML(ctx, 'glance.limit', { scope: 'space', head: `Glances kept at once in ${ctx.space.name}`, name: v => `Glance limit: ${v.label}`, undo: a.undo === 'glance.limit' })}
            <span class="g-set-acts">${btn('done', 'Done')}${list().length ? btn('clear', `Clear all ${list().length} now`, { name: `Clear all ${list().length} closed Glances now` }) : ''}</span></div>`;
        } else if (!rows.length) {
          body = `<div class="g-empty">${a.cleared ? '<p class="g-lead" role="status">Cleared. Nothing was kept.</p>' : '<p class="g-lead">Nothing here yet.</p>'}
            <p>When you close a Glance window, its address waits here${keep.value === 'never' ? ' only until you close the next one' : ` for ${esc(keepLabel)}`}, in case you want it back. Only the address, title and time are kept.</p></div>`;
        } else {
          const groups = [...new Set(rows.map(groupOf))];
          let i = 0;
          body = groups.map(gname => `<h3 class="g-group" data-text="meta">${esc(gname)}</h3><div class="g-list" role="group" aria-label="Closed ${esc(gname)}">${rows.filter(r => groupOf(r) === gname).map(r => rowHTML(r, i++)).join('')}</div>`).join('');
        }
        root.innerHTML = `<div class="g-arch"><header class="g-arch-head"><h2 tabindex="-1">Closed Glances</h2>
          <p class="g-keep">${a.settings ? '' : `<span>${esc(kept)}</span> ${btn('settings', 'Change', { name: 'Change how long closed Glances are kept' })}`}</p></header>
          <div class="g-arch-body">${body}</div></div>`;
      }
      const focusRec = id => root.querySelector(`.g-open[data-rec="${id}"]`)?.focus();
      const rowsEls = () => [...root.querySelectorAll('.g-open')];
      function restore(id, asTab) {
        const r = D().glances.closed.find(x => x.id === id); if (!r || r.suspended) { if (r) { a.focusOff = r.id; draw(); focusRec(r.id); ctx.announce(`${where(r.space)} isn’t available, so this can’t open now.`); } return; }
        chosen = id;
        if (!asTab) return ctx.go(ID.archive, { state: 'restored' });
        a.removed.add(id); draw();
        ctx.shell.spaces.activate(r.space);
        if (!ctx.shell.tabs.list().find(t => t.url === r.url)) ctx.shell.tabs.open({ title: r.title, url: r.url, site: r.site });
        ctx.announce(`Opened a fresh copy as a tab in ${where(r.space)}.`);
        rowsEls()[0]?.focus();
      }
      function remove(id) { const els = rowsEls(), i = els.findIndex(e => e.dataset.rec === id); a.removed.add(id); draw(); const n = rowsEls(); (n[Math.min(i, n.length - 1)] ?? root.querySelector('[data-act="settings"]'))?.focus(); ctx.announce('Removed.'); }
      const act = {
        settings: () => { a.settings = true; draw(); root.querySelector('[data-row="glance.keep"][aria-checked="true"]')?.focus(); },
        done: () => { a.settings = false; a.undo = null; draw(); root.querySelector('[data-act="settings"]')?.focus(); },
        clear: () => { a.cleared = true; a.settings = false; draw(); root.querySelector('[data-act="settings"]')?.focus(); ctx.announce('Cleared. Nothing was kept.'); },
        'row-tab': b => restore(b.dataset.rec, true), 'row-remove': b => remove(b.dataset.rec),
        undo: () => { const row = a.undo; a.back?.(); a.undo = null; a.back = null; draw(); root.querySelector(`[data-row="${row}"][aria-checked="true"]`)?.focus(); },
        'del-cancel': () => ctx.go(ID.archive, { state: 'populated' }), 'del-go': () => ctx.go(ID.archive, { state: 'populated' }),
      };
      function pickRadio(r) {
        const row = r.dataset.row, value = r.dataset.value;
        if (ctx.settings.get(row) === value) return;
        a.back = change(ctx, row, value, r.dataset.scope);
        a.undo = row; draw(); root.querySelector(`[data-row="${row}"][aria-checked="true"]`)?.focus();
        ctx.announce(`${ctx.settings.labelOf(row, value)}. Undo is next to it.`);
      }
      root.addEventListener('click', e => {
        const r = e.target.closest('[role="radio"][data-row]'); if (r) return pickRadio(r);
        const b = e.target.closest('[data-act]'); if (b) return act[b.dataset.act]?.(b);
        const o = e.target.closest('.g-open'); if (o) restore(o.dataset.rec, false);
      }, { signal: ctx.signal });
      root.addEventListener('keydown', e => {
        const r = e.target.closest?.('[role="radio"][data-row]');
        if (r && /^Arrow(Right|Left|Up|Down)$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); const all = [...r.parentElement.querySelectorAll('[role="radio"]')]; pickRadio(all[(all.indexOf(r) + (/Right|Down/.test(e.key) ? 1 : -1) + all.length) % all.length]); return; }
        const o = e.target.closest?.('.g-open'); if (!o) return;
        const els = rowsEls(), i = els.indexOf(o);
        const go = j => { const t = els[(j + els.length) % els.length]; els.forEach(x => (x.tabIndex = -1)); t.tabIndex = 0; t.focus(); };
        if (e.key === 'ArrowDown') { e.preventDefault(); go(i + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); go(i - 1); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(o.dataset.rec); }
        else if (e.key === 'o' && e.metaKey) { e.preventDefault(); e.stopPropagation(); restore(o.dataset.rec, true); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          a = { removed: new Set(), cleared: false, settings: false, undo: null, focusOff: null };
          if (s === 'empty') a.cleared = false, a.removed = new Set(D().glances.closed.map(r => r.id));
          if (s === 'promoted-from-archive') { a.removed.add('gc-1'); const r = D().glances.closed[0]; ctx.shell.spaces.activate(r.space); if (!ctx.shell.tabs.list().find(t => t.url === r.url)) ctx.shell.tabs.open({ title: r.title, url: r.url, site: r.site }); }
          if (s === 'retention-configured') a.settings = true;
          if (s === 'expired-cleared') a.cleared = true;
          if (s === 'space-temporarily-unavailable') a.focusOff = 'gc-2';
          draw();
          if (['empty', 'populated', 'expired-cleared'].includes(s)) root.querySelector('.g-arch-head h2')?.focus({ preventScroll: true }); // the person opened it: focus lands on its name
          if (s === 'retention-configured') root.querySelector('[data-row="glance.keep"][aria-checked="true"]')?.focus();
          if (s === 'space-temporarily-unavailable') focusRec('gc-2');
          if (s === 'promoted-from-archive') ctx.announce('Opened a fresh copy as a tab in Studio · KYC flow.');
          if (s === 'profile-deleted') root.querySelector('[data-act="del-cancel"]')?.focus();
        },
        update() { draw(); },
        onKey(c) { if (c === 'Meta+O') { const o = document.activeElement?.closest?.('.g-open'); if (o) { restore(o.dataset.rec, true); return true; } } return false; },
      };
    },
  });
  let chosen = null; // the closed Glance picked in the panel, opened by the 'restored' state

  // Ways in to Closed Glances: the browser menu (History, like Chrome's Recently closed) and the palette.
  Dunton.frameHook({ view: ID.archive, variant: 'd', hook: 'menu', menu: 'browser',
    items: () => [{ label: 'History › Closed Glances', act: 'closed-glances' }],
    onPick: (item, info) => info.go(ID.archive, { state: 'populated' }) });
  // UX build 8: "Open in a Glance" in the page's right-click menu (the way in with no hold), and the hold switch under
  // "Helpers on this site" in the site menu (frame.js siteMenu groups `helper` hooks).
  Dunton.frameHook({ view: ID.inline, variant: 'd', hook: 'menu', menu: 'page',
    items: info => (info.link ? [{ label: 'Open in a Glance', act: 'glance-link' }] : []),
    onPick: (_, info) => { pendingLink = { ...info.link, how: 'menu' }; info.go(ID.inline, { state: 'glance-open' }); } });
  Dunton.frameHook({ view: ID.inline, variant: 'd', hook: 'menu', menu: 'site', helper: true,
    items: info => { if (!info.site) return []; const on = !!info.settings.get('glance.hold', { site: info.site }), src = info.settings.explain('glance.hold', { scope: 'site', site: info.site }).source;
      return [{ label: 'Hold a link to open it on top', role: 'menuitemcheckbox', checked: on, setting: 'glance.hold', note: `${on ? 'Esc closes it' : 'Links open as normal tabs'}${src ? ` · ${src}` : ''}` }]; },
    onPick: (_, info) => { const on = !!info.settings.get('glance.hold', { site: info.site });
      info.settings.set('glance.hold', !on, { scope: 'site', site: info.site, toast: on ? `Holding a link on ${info.site} opens it as a normal tab` : `Holding a link on ${info.site} opens it on top` }); } });
  Dunton.command({ id: 'glance-d-closed', label: 'Closed Glances', need: ['reopen a Glance', 'closed Glances', 'get back a Glance I closed'],
    run: ctx => ctx.go(ID.archive, { state: 'populated' }) });
})();
