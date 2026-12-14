// Dunton kit: shared components as HTML strings (window.DuntonKit). Styles: components.css; sizes, the selected tint
// and the surface width: the kit block at the end of tokens.css. Load after data.js. Every builder escapes its text.
// Probe tags are set here so authors cannot forget them: identity marks carry data-heft="identity", the person's own
// titles carry data-heft="content", metadata carries data-text="meta".
//
// ═══ Kit API (UX build 2 · P2). One template per surface; P3–P6 build on it. ═══════════════════════════════════════
//
// Where a surface goes: the slot API.md § 5 names. The frame places it (D4): a modal question in `dialog` (the frame
// paints the scrim and sizes the box), an anchored transient in `overlay` under its sidebar row, a companion in
// `side-panel`, a notice in `band`. Buttons carry data-act="…"; the view binds clicks on its own root.
//
// Type scale (tokens --dn-text-*; classes .dk-meta .dk-head .dk-title):
//   13 px  body, lists, the sidebar, every control (the default; no class)
//   15 px  the title of a dialog, popover, panel or picker  → .dk-head
//   24 px  a page title                                      → .dk-title
//   12 px  only metadata tagged data-text="meta"             → .dk-meta  (a menu `heading` item stays 12 px, API.md § 7)
//   No other size. Spacing inside a surface is 8 / 16 / 24; no rules, no divider lines.
//
// Selected (one style everywhere): a tinted row, no outline, no shadow (--dn-selected-ground / --dn-selected-ink):
//   the active tab, a picker row [aria-selected=true], a radio row [aria-checked=true] (it also shows ✓), the checked
//   seg, a menu's checked item (✓ only; hover is the tint).
//
// Buttons (.dk-btn): hairline by default; .dk-quiet = text only; .dk-primary = pink filled, at most one per surface;
//   .dk-destructive = dark red filled. Pink appears on nothing but .dk-primary.
//   buttons({ primary, secondary, destructive })  → <div class="dk-btn-pair" data-choice-set>, in the macOS order
//     (Apple HIG: the default action is rightmost): destructive · secondary · primary, left → right. The destructive
//     button sits apart, left of the secondary. With no primary the destructive action is the main one and goes
//     rightmost (Cancel · Delete). Each: { label, act, attr?, setting?, disabled? }. Esc does what `secondary` does.
//     Every secondary is text (in a pair or alone; founder, UX build 6); `extra: [...]` adds text buttons at the far left. On a page the pair sits
//     left under its content (.dn-page); in a dialog, popover or band it sits right.
//   closeButton(label, { act })  → ✕ icon button, aria-label "Close <label>", data-act="close" (or `act`). One close
//     everywhere: the ✕ sits at the surface's top right (a panel, a drawer, a popover with `close`, the Glance bar,
//     Reader mode). Dialogs have no ✕ (Esc + secondary).
//   Links: .dk-link is ink, underlined on hover and focus only; a chrome action is a quiet .dk-btn, not a link.
//     A jump to another page adds .dk-jump (underlined at rest). Never a pink link.
//
// Surfaces:
//   dialog({ id, title, body, buttons })         slot `dialog`. role=dialog aria-modal, labelled by its title, tabindex=-1
//                                                (focus the box or its first control). `buttons`: a buttons() spec or HTML.
//   popover({ id, title?, body, buttons?, close?, label? })  slot `overlay`. Anchored transient: a permission, a route
//                                                bubble, a grant ask. Place it with .dk-under-row and --row-x/-y/-w/-h
//                                                (the anchor row's rect, window-relative, from ctx.shell.anchor(...)).
//                                                It takes the sidebar's width; never modal; `close: true` draws ✕.
//   panel({ id, title, body, more? })            slot `side-panel`. Head = title · [···] when `more` (aria-label; the
//                                                view opens ctx.openMenu from data-act="more") · ✕ Close. Esc closes
//                                                (the view's onKey). Body scrolls.
//   band({ text, buttons })                      slot `band`. One notice at the page card's top edge: 13 px text, one
//                                                .dk-primary and one text button at most. The card never moves
//                                                (frame placement: REQUESTS R-ux2-p2-1).
//   glanceHead({ space, domain, title?, promote?, closeLabel? })  one bar for window and inline Glances:
//                                                domain · title · Profile · space · "Open as tab ⌄" · ✕ (top right,
//                                                like every other close). data-act = close / promote (aria-haspopup
//                                                when promote.menu); `title` is the page title shown after the domain
//                                                when there is room. A view that adds its own chevron inserts it
//                                                before the ✕ (`.dk-close`).
//   toast(text, { undo, action })                "did X · Undo", the bottom pill. Views call ctx.shell.toast; the frame
//                                                places and times it. Every plain receipt is this (FD5).
//   note(text, buttons)                          a question row in place ("Closing loses it." · Keep open · Close anyway).
//                                                Not a receipt. `receipt` is the old name and still works.
//   picker({ id, title, rows })                  one "which Profile? which space?" list: mark · name · email, selected
//                                                row tinted, Esc cancels (no Cancel row). rows: [{ profile | space,
//                                                selected?, value?, note? }]. pickerBehave(el, rows, { onPick, onClose })
//                                                adds ↑ ↓ Home End Enter Esc and returns a cleanup.
//   log(rows) / logRow({ time, verb, object, outcome? })  one Run log row: time (meta, mono) · verb · object (content)
//                                                · outcome. Used by 52, 53 and 17e.
//   radioRows(options, value, { label, attr })   stacked radio rows with ✓ on the checked one. options: [{ value, label,
//                                                note? }]. The ✓ is always in the DOM; CSS shows it when aria-checked.
//   accessPicker(value)                          what a grant holds, as radioRows over Dunton.RUN_ACCESS with
//                                                data-run-access (the frame handles clicks and arrow keys). Labels
//                                                "Read and fill only" / "Read, fill and send": REQUESTS R-ux2-p2-2.
//   settingRow(s, explained, { scopeLabel })     label · "value · source" · control. On/off → switch. Up to 4 values
//                                                whose labels total under 40 characters → seg radios. More → one menu
//                                                button "<current> ⌄" (data-setting, data-setting-menu, aria-haspopup).
//                                                settingMenuItems(s, value) gives ctx.openMenu's items (menuitemradio,
//                                                setting, value) for that button: REQUESTS R-ux2-p2-3.
//   lease(l)                                     the Run banner: one tint inside the card, no hatching. The hatch is
//                                                the tab glyph, icon('hatch'). Shown once, by the frame.
//   icon(name)                                   the line set below; `DuntonKit.icons` lists the names. Internal pages:
//                                                puzzle (Extensions), clock (History), star (Bookmarks), cog (Settings),
//                                                download (Downloads), folder (Project files).
//   fav(site)                                    a site's favicon stand-in: a letter tile in its colour. An AI provider
//                                                (claude, chatgpt) shows its own mark instead, never a letter.
//   mark, plate, kbd, tab, menu, menuBehave, space, profileOf, short, esc: unchanged.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // One line icon set (24-unit grid, stroke = currentColor). No sparkles: AI is never decorated.
  const PATHS = {
    back: 'M15 5l-7 7 7 7', forward: 'M9 5l7 7-7 7', reload: 'M19 12a7 7 0 1 1-2.05-4.95M19 4v4h-4',
    plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6L6 18', more: 'M5 12h.01M12 12h.01M19 12h.01',
    search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM16 16l4 4', lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z',
    siteinfo: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4', chevron: 'M8 10l4 4 4-4', right: 'M10 8l4 4-4 4',
    check: 'M5 12l5 5 9-10', undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
    compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z', house: 'M4 11l8-7 8 7M6 10v10h12V10',
    mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4', tag: 'M3 12V4h8l9 9-8 8zM8 8h.01',
    ledger: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4', archive: 'M4 5h16v4H4zM5 9v10h14V9M10 13h4', gearbox: 'M4 6h16M4 12h16M4 18h16',
    thread: 'M5 5h14v10H9l-4 4z', book: 'M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM5 16a4 4 0 0 1 4-4h9', run: 'M8 5v14l11-7z',
    pin: 'M9 4h6l-1 6 3 3H7l3-3zM12 13v7', picture: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', tabsSide: 'M4 5h16v14H4zM9 5v14',
    tabsTop: 'M4 5h16v14H4zM4 9h16', oneRow: 'M4 5h16v14H4zM4 8h16', sidebar: 'M4 5h16v14H4zM10 5v14M6 8h2M6 11h2',
    warning: 'M12 4l9 16H3zM12 10v4M12 17h.01', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
    person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0', star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.5 2.9 1-6.1L3.2 9.5l6.1-.9z',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14', puzzle: 'M9 4h4v3a2 2 0 1 0 4 0V4h3v6h-3a2 2 0 1 0 0 4h3v6h-6v-3a2 2 0 1 0-4 0v3H4v-7h3a2 2 0 1 0 0-4H4V4z',
    popup: 'M4 6h12v12H4zM10 4h10v10M8 10h4', reader: 'M5 5h14M5 9h14M5 13h10M5 17h8',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', window: 'M4 5h16v14H4zM4 9h16', eyeOff: 'M3 3l18 18M10.6 6.1A9.7 9.7 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-2.7 3.2M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a9 9 0 0 0 4.4-1.1',
    hatch: 'M4 5h16v14H4zM4 13l8-8M4 19l14-14M10 19l10-10M16 19l4-4', // a Run can reach this tab (the one hatch glyph)
    shield: 'M12 3l8 3v5.5c0 4.6-3.4 8.3-8 9.5-4.6-1.2-8-4.9-8-9.5V6z', branch: 'M6 4v10a4 4 0 0 0 4 4h8M18 14l-3 4 3 4M6 4a1 1 0 1 0 0-.01',
    list: 'M5 7h.01M5 12h.01M5 17h.01M9 7h10M9 12h10M9 17h10', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    folder: 'M3 6h6l2 2h10v11H3z', // Project files (26-vault, R-ux2-P1-4)
  };
  PATHS.cog = PATHS.gear; // Settings, by the name the internal-page template uses (R-ux2-P6-4)
  const icon = (name, size = 16, label) =>
    `<svg class="dk-icon" width="${size}" height="${size}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><path d="${PATHS[name] ?? PATHS.info}"/></svg>`;

  // Profile mark: Studio square + lines, Personal circle + dots, Halden shield + ring (data.js shape/texture); hexagon for more.
  function mark(profile, size = 16) {
    const p = typeof profile === 'string' ? DuntonData.profiles.find(x => x.id === profile) : profile;
    if (!p) return '';
    const fill = `var(--${p.tint})`;
    const shape = { square: '<rect x="2" y="2" width="16" height="16" rx="3"', circle: '<circle cx="10" cy="10" r="8"', hexagon: '<path d="M10 1.5l7.4 4.25v8.5L10 18.5l-7.4-4.25v-8.5z"', shield: '<path d="M10 1.5l7.5 3v5.2c0 4.3-3.2 7.6-7.5 8.8-4.3-1.2-7.5-4.5-7.5-8.8V4.5z"' }[p.shape ?? 'square'];
    const tex = {
      lines: '<path class="dk-mark-tex" d="M6 7h8M6 10h8M6 13h8" fill="none"/>',
      dots: '<g class="dk-mark-tex"><circle cx="7" cy="8" r="1.1"/><circle cx="13" cy="8" r="1.1"/><circle cx="10" cy="12.5" r="1.1"/></g>',
      hatching: '<path class="dk-mark-tex" d="M5 12l6-6M7.5 14.5l5.5-5.5M10 16.5l4-4" fill="none"/>',
      ring: '<circle class="dk-mark-tex" cx="10" cy="10.5" r="3.4" fill="none"/>', // hatching means "a Run can reach this"; Profiles use a ring
    }[p.texture ?? 'lines'];
    return `<svg class="dk-mark" data-heft="identity" width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true">${shape} fill="${fill}" class="dk-mark-edge"/>${tex}</svg>`;
  }
  const space = id => DuntonData.spaces.find(s => s.id === id);
  const profileOf = spaceId => DuntonData.profiles.find(p => p.id === space(spaceId)?.profile);
  const profileById = id => (typeof id === 'string' ? DuntonData.profiles.find(p => p.id === id) : id);
  const short = p => p.name.replace(/ \(.*\)$/, '');

  // Identity plate (UX build 6, R-ux6-S1-2, the frame's rule): the Profile's mark, then the space in bold; the Profile's
  // name follows only when another Profile has a space of the same name. `compact` never adds the name. Account on hover.
  function plate(spaceId, { compact = false } = {}) {
    const s = space(spaceId), p = profileOf(spaceId);
    if (!s || !p) return '';
    const twin = !compact && DuntonData.spaces.some(x => x.id !== s.id && x.name === s.name && x.profile !== s.profile);
    return `<span class="dk-plate" title="${esc(p.name)} · ${esc(p.account)}">${mark(p, 16)}<b data-heft="content">${esc(s.name)}</b>${twin ? `<span class="dk-plate-sep">·</span><span class="dk-plate-space" data-heft="content">${esc(short(p))}</span>` : ''}</span>`;
  }

  const kbd = keys => `<kbd class="dk-kbd">${esc(keys)}</kbd>`;
  // An AI provider shows its own mark in its own colour, never a letter tile: ChatGPT's "G" read as Google (OA13, R-ux2-P5-4).
  const PROVIDER_MARKS = {
    claude: '<path d="M10 2.5v15M2.5 10h15M4.7 4.7l10.6 10.6M15.3 4.7L4.7 15.3" stroke-width="2.2" stroke-linecap="round"/>',
    chatgpt: '<g fill="none" stroke-width="1.6"><ellipse cx="10" cy="10" rx="7.5" ry="3.4"/><ellipse cx="10" cy="10" rx="7.5" ry="3.4" transform="rotate(60 10 10)"/><ellipse cx="10" cy="10" rx="7.5" ry="3.4" transform="rotate(120 10 10)"/></g>',
  };
  const providerMark = key => `<span class="dn-fav dk-provider-mark" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 20 20" stroke="${DuntonData.sites[key].color}">${PROVIDER_MARKS[key]}</svg></span>`;
  const fav = key => (PROVIDER_MARKS[key] && DuntonData.sites[key] ? providerMark(key) : window.Proto?.fav ? Proto.fav(key) : `<span class="dn-fav" style="background:${DuntonData.sites[key]?.color ?? '#8a8172'}" aria-hidden="true">${esc(DuntonData.sites[key]?.letter ?? '?')}</span>`);
  const uid = (() => { let n = 0; return p => `${p}-${++n}`; })();

  // A tab may carry a glyph (instead of the favicon), a trailing phrase, a tooltip, and streaming (a loading ring while a
  // Thread answers; nothing at rest). Set through ctx.shell.tabs.open / update (core/API.md § 4).
  function tab(view, { active = false, id, thread = false, close = true } = {}) {
    const lead = view.streaming ? '<span class="dn-fav dk-tab-busy" aria-hidden="true"></span>' : view.glyph ? `<span class="dk-tab-glyph">${icon(view.glyph, 14)}</span>` : fav(view.site);
    return `<div role="tab" tabindex="${active ? 0 : -1}" class="dk-tab" aria-selected="${active}" ${id ? `data-tab="${esc(id)}"` : ''} aria-label="${esc(view.title)}${view.phrase ? ` · ${esc(view.phrase)}` : ''}"${view.streaming ? ' aria-busy="true"' : ''}${view.tooltip ? ` title="${esc(view.tooltip)}"` : ''}>${lead}${thread ? `<span class="dk-tab-kind">${icon('thread', 14, 'Thread')}</span>` : ''}<span class="dk-tab-title" data-heft="content">${esc(view.title)}</span>${view.phrase ? `<span class="dk-tab-phrase" data-text="meta">${esc(view.phrase)}</span>` : ''}${close ? `<span class="dk-tab-close" data-close aria-hidden="true">${icon('close', 12)}</span>` : ''}</div>`;
  }

  // items: 'separator' | { heading } | { label, role?: 'menuitem'|'menuitemradio'|'menuitemcheckbox', checked?, shortcut?, note?, setting?, value?, act? }
  // (core/API.md § 7). The frame renders it through ctx.openMenu; views never build their own menu element.
  function menu(items, { label = 'Menu', id } = {}) {
    const body = items.map((it, i) => {
      if (it === 'separator') return '<hr>';
      if (it.heading) return `<div class="dk-menu-head" role="presentation" data-text="meta">${esc(it.heading)}</div>`;
      const role = it.role ?? 'menuitem';
      const checked = role === 'menuitem' ? '' : ` aria-checked="${!!it.checked}"`;
      return `<button type="button" role="${role}"${checked} tabindex="-1" data-i="${i}" ${it.setting ? `data-setting="${esc(it.setting)}"` : ''}><span class="dk-menu-check">${it.checked ? icon('check', 14) : ''}</span><span class="dk-menu-label">${esc(it.label)}</span>${it.shortcut ? kbd(it.shortcut) : ''}</button>${it.note ? `<div class="dk-menu-note" data-text="meta">${esc(it.note)}</div>` : ''}`;
    }).join('');
    return `<div class="dk-menu" role="menu" aria-label="${esc(label)}" ${id ? `id="${esc(id)}"` : ''}>${body}</div>`;
  }
  // Roving focus for a list element: ↑↓ Home End, Enter/Space picks, Escape closes. Returns a cleanup.
  // `rows` is the CSS selector of one row (menu items by default; pickerBehave passes [role=option]).
  function menuBehave(el, items, { onPick, onClose, rows = '[role^="menuitem"]' }) {
    const btns = () => [...el.querySelectorAll(rows)];
    const focus = i => { const b = btns(); if (b.length) b[(i + b.length) % b.length].focus(); };
    const key = e => {
      const b = btns(), i = b.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); focus(i + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); focus(i - 1); }
      else if (e.key === 'Home') { e.preventDefault(); focus(0); }
      else if (e.key === 'End') { e.preventDefault(); focus(-1); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose?.(); }
      else if (e.key === 'Tab') { onClose?.(); }
    };
    const click = e => { const b = e.target.closest(rows); if (b) onPick?.(items[+b.dataset.i], b); };
    el.addEventListener('keydown', key); el.addEventListener('click', click);
    requestAnimationFrame(() => { const b = btns(); (b.find(x => x.getAttribute('aria-selected') === 'true') ?? b[0])?.focus(); });
    return () => { el.removeEventListener('keydown', key); el.removeEventListener('click', click); };
  }

  // ── Buttons, close, the pair ──
  const attrs = b => `${b.act ? ` data-act="${esc(b.act)}"` : ''}${b.setting ? ` data-setting="${esc(b.setting)}"` : ''}${b.disabled ? ' disabled' : ''}${b.attr ? ` ${b.attr}` : ''}`;
  const btn = (b, cls) => (b ? `<button type="button" class="dk-btn${cls ? ` ${cls}` : ''}"${attrs(b)}>${esc(b.label)}</button>` : '');
  // macOS order, left → right: destructive (dark red, apart) · secondary (text) · primary (pink filled, rightmost). `extra` quiet buttons go first.
  // No primary: the destructive action is the main one, so it takes the rightmost place (Cancel · Delete).
  const buttons = ({ primary, secondary, destructive, extra = [] } = {}) =>
    `<div class="dk-btn-pair" data-choice-set>${extra.map(b => btn(b, 'dk-quiet')).join('')}${primary ? btn(destructive, 'dk-destructive') + btn(secondary, 'dk-quiet') : btn(secondary, 'dk-quiet') + btn(destructive, 'dk-destructive')}${btn(primary, 'dk-primary')}</div>`;
  const pair = b => (typeof b === 'string' ? b : b ? buttons(b) : '');
  const closeButton = (label, { act = 'close' } = {}) =>
    `<button type="button" class="dk-iconbtn dk-close" data-act="${esc(act)}" aria-label="Close ${esc(label)}">${icon('close', 16)}</button>`;
  const head = (id, title, tag = 'h2') => `<${tag} class="dk-head" id="${esc(id)}">${esc(title)}</${tag}>`;

  // ── Surfaces ──
  function dialog({ id = uid('dk-dialog'), title, body = '', buttons: b } = {}) {
    return `<div class="dk-dialog" role="dialog" aria-modal="true" aria-labelledby="${esc(id)}-h" id="${esc(id)}" tabindex="-1">${head(`${id}-h`, title)}<div class="dk-body">${body}</div>${pair(b)}</div>`;
  }
  function popover({ id = uid('dk-popover'), title, body = '', buttons: b, close = false, label } = {}) {
    const name = title ? ` aria-labelledby="${esc(id)}-h"` : label ? ` aria-label="${esc(label)}"` : '';
    const top = title || close ? `<div class="dk-popover-head">${title ? head(`${id}-h`, title, 'h3') : '<span></span>'}${close ? closeButton(title ?? label ?? 'this') : ''}</div>` : '';
    return `<div class="dk-popover" role="group"${name} id="${esc(id)}" tabindex="-1">${top}<div class="dk-body">${body}</div>${pair(b)}</div>`;
  }
  function panel({ id = uid('dk-panel'), title, body = '', more } = {}) {
    const moreBtn = more ? `<button type="button" class="dk-iconbtn" data-act="more" aria-haspopup="menu" aria-label="${esc(more)}">${icon('more', 16)}</button>` : '';
    return `<section class="dk-panel" aria-labelledby="${esc(id)}-h" id="${esc(id)}"><header class="dk-panel-head">${head(`${id}-h`, title)}${moreBtn}${closeButton(title)}</header><div class="dk-panel-body">${body}</div></section>`;
  }
  const band = ({ text, buttons: b } = {}) => `<div class="dk-band" role="status"><span class="dk-band-text">${esc(text)}</span>${pair(b)}</div>`;
  function glanceHead({ space: spaceId, domain, title, promote = { label: 'Open as tab' }, closeLabel = 'Glance' } = {}) {
    const open = promote ? `<button type="button" class="dk-btn" data-act="${esc(promote.act ?? 'promote')}"${promote.menu ? ' aria-haspopup="menu"' : ''}>${esc(promote.label ?? 'Open as tab')}${promote.menu ? icon('chevron', 14) : ''}</button>` : '';
    return `<div class="dk-glance-head"><span class="dk-glance-site"><span class="dk-glance-domain" data-heft="content">${esc(domain)}</span>${title ? `<span class="dk-glance-title" data-heft="content">${esc(title)}</span>` : ''}</span>${plate(spaceId)}${open}${closeButton(closeLabel)}</div>`;
  }
  const toast = (text, { undo = false, action = null } = {}) => `<div class="dk-toast" data-heft="transient"><span>${esc(text)}</span>${action ? `<button type="button" class="dk-btn" data-toast-action>${esc(action)}</button>` : ''}${undo ? '<button type="button" class="dk-btn" data-undo>Undo</button>' : ''}</div>`;
  const note = (text, actions = []) => `<div class="dk-note" role="group"><span class="dk-note-text">${esc(text)}</span>${actions.length ? `<span class="dk-note-acts">${[...actions].sort((a, b) => (a.primary ? 1 : 0) - (b.primary ? 1 : 0)).map(a => `<button type="button" class="dk-btn ${a.primary ? 'dk-primary' : 'dk-quiet'}" ${a.attr ?? ''}${a.act ? ` data-act="${esc(a.act)}"` : ''}>${esc(a.label)}</button>`).join('')}</span>` : ''}</div>`;

  // Picker: one "which Profile? which space?" list. A row is a Profile (mark · name · email) or a space (mark · space · Profile).
  function picker({ id = uid('dk-picker'), title, rows = [] } = {}) {
    const row = (r, i) => {
      const p = r.space ? profileOf(r.space) : profileById(r.profile); const s = r.space ? space(r.space) : null;
      if (!p) return '';
      const name = s ? s.name : short(p), sub = r.note ?? (s ? short(p) : p.account);
      return `<div role="option" class="dk-picker-row" tabindex="-1" aria-selected="${!!r.selected}" data-i="${i}" data-value="${esc(r.value ?? (s ? s.id : p.id))}">${mark(p, 18)}<span class="dk-picker-name" data-heft="content">${esc(name)}</span><span class="dk-picker-sub" data-text="meta">${esc(sub)}</span></div>`;
    };
    return `<div class="dk-picker" role="listbox" aria-labelledby="${esc(id)}-h" id="${esc(id)}">${head(`${id}-h`, title, 'div')}${rows.map(row).join('')}</div>`;
  }
  const pickerBehave = (el, rows, o) => menuBehave(el, rows, { ...o, rows: '[role="option"]' });

  // Run log: time · verb · object · outcome. The object is the person's own page or file name.
  const logRow = ({ time, verb, object, outcome } = {}) => `<li class="dk-log-row"><time class="dk-log-time dn-num" data-text="meta">${esc(time)}</time><span class="dk-log-verb">${esc(verb)}</span><span class="dk-log-object" data-heft="content">${esc(object)}</span>${outcome ? `<span class="dk-log-outcome">${esc(outcome)}</span>` : ''}</li>`;
  const log = (rows, { label = 'What this Run did' } = {}) => `<ol class="dk-log" aria-label="${esc(label)}">${rows.map(logRow).join('')}</ol>`;

  // Stacked radio rows; the checked one is tinted and shows ✓ (the ✓ is always in the DOM so toggling aria-checked is enough).
  const radioRows = (options, value, { label, attr = '' } = {}) =>
    `<div role="radiogroup" class="dk-radio-rows" aria-label="${esc(label)}" ${attr}>${options.map(o => `<button type="button" role="radio" class="dk-radio-row" aria-checked="${o.value === value}" tabindex="${o.value === value ? 0 : -1}" data-value="${esc(o.value)}"><span class="dk-radio-check">${icon('check', 14)}</span><span class="dk-radio-label">${esc(o.label)}${o.note ? `<span class="dk-radio-note" data-text="meta">${esc(o.note)}</span>` : ''}</span></button>`).join('')}</div>`;
  // What a grant holds (API.md § 12). Place it in the grant; the frame handles the click and the arrow keys.
  const accessPicker = value => radioRows(Dunton.RUN_ACCESS, value, { label: 'What this Run may do', attr: 'data-run-access' });

  const receipt = note; // old name

  // A Run's access to tabs (B10): who (the Run), where (Profile mark, Profile and space), what (scope), how long, and the way out.
  const lease = l => { const s = space(l.space), p = profileOf(l.space);
    const where = s && p ? ` in ${mark(p, 14)}<span data-heft="content">${esc(short(p))} · ${esc(s.name)}</span>` : ' here';
    return `<div class="dk-lease" data-indicator="task-active"><span class="dk-lease-text"><b>Run ${esc(l.run)}</b> has access to ${l.tabs.length} tab${l.tabs.length === 1 ? '' : 's'}${where} · ${esc(l.scope ?? '')} · ${esc(l.left ?? `until ${l.expires}`)} left</span><button type="button" class="dk-btn" data-revoke>End access</button></div>`; };

  // Settings row: a switch (on/off), seg radios (up to 4 short values) or one menu button (more), with "value · source" under the label.
  const options = s => s.values.map(o => (typeof o === 'string' ? { value: o, label: o } : o));
  const settingMenuItems = (s, value) => options(s).map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === value, value: o.value, setting: s.id }));
  function settingRow(s, explained, { scopeLabel } = {}) {
    const v = explained.value;
    const opts = options(s);
    const isSwitch = opts.length === 2 && opts.every(o => typeof o.value === 'boolean');
    const fitsSeg = opts.length <= 4 && opts.reduce((n, o) => n + o.label.length, 0) <= 40;
    const control = isSwitch
      ? `<button type="button" role="switch" class="dk-switch" aria-checked="${!!v}" aria-label="${esc(s.label)}" data-setting="${esc(s.id)}"></button>`
      : fitsSeg
        ? `<div role="radiogroup" class="dk-seg" aria-label="${esc(s.label)}" data-setting="${esc(s.id)}">${opts.map(o => `<button type="button" role="radio" aria-checked="${o.value === v}" data-value="${esc(o.value)}">${esc(o.label)}</button>`).join('')}</div>`
        : `<button type="button" class="dk-btn dk-menu-btn" aria-haspopup="menu" aria-label="${esc(s.label)}" data-setting="${esc(s.id)}" data-setting-menu data-value="${esc(v)}">${esc(opts.find(o => o.value === v)?.label ?? String(v ?? ''))}${icon('chevron', 14)}</button>`;
    return `<div class="dk-setting" data-setting-row="${esc(s.id)}"><span class="dk-setting-label">${esc(s.label)}</span><span class="dk-setting-source">${esc(explained.text)}${scopeLabel ? ` · ${esc(scopeLabel)}` : ''}</span><span class="dk-setting-control">${control}</span></div>`;
  }

  window.DuntonKit = {
    esc, icon, mark, plate, kbd, fav, tab, menu, menuBehave, space, profileOf, short, icons: Object.keys(PATHS),
    buttons, closeButton, dialog, popover, panel, band, glanceHead, toast, note, receipt, picker, pickerBehave,
    log, logRow, radioRows, accessPicker, lease, settingRow, settingMenuItems,
  };
})();
