// 15 Splits and layout · D Lean (Opus), ported to the one prototype. Round 1: 15-splits/d-lean.html.
// Synthesis §4 (15-D), applied: stable widths and 100 % text by default (no fit zoom); "Room follows the focused page"
// is an opt-in in the pane menu; captions ≥ 12 px; keycaps only in menus; pane chips only on hover, focus or drag
// (no landing ghost at rest); one address bar, the frame's, which shows the focused page; a third page joins a pane
// as a tab (F's rule), so "Stays put" holds with three pages: there are never three columns.
(() => {
  const O = OpusSplits, { esc, icon, fav } = DuntonKit;
  const GAP = 6, SPINE = 46, MIN = 360, LEAN = 0.64, SNAPS = [1 / 3, 1 / 2, 2 / 3], LABEL = ['⅓', '½', '⅔'];
  const STATES = [
    { id: 'split', label: 'Split · Figma and Pricing, stable widths' },
    { id: 'make', label: 'Making a split (⌘\\ or the pane menu)' },
    { id: 'resize', label: 'Resizing with snap points' },
    { id: 'menu', label: 'Pane menu: room, swap, own tab, copy' },
    { id: 'follow', label: 'Room follows the focused page (opt-in)' },
    { id: 'three', label: 'A third page joins a pane as a tab' },
    { id: 'thread', label: 'Thread beside Onfido' },
    { id: 'cross', label: 'House hunt page opens its own Window' },
    { id: 'closed', label: 'A page left the split, Undo offered' },
    { id: 'restored', label: 'Restored after a restart' },
  ];
  const PRESET = {
    split: [['figma'], ['persona']], make: [['figma']], resize: [['figma'], ['persona']], menu: [['figma'], ['persona']],
    follow: [['figma'], ['persona']], three: [['figma'], ['persona', 'onfido']], thread: [['onfido'], ['thread']],
    cross: [['figma'], ['persona']], closed: [['figma']], restored: [['figma'], ['lost']],
  };

  Dunton.view({
    id: '15-splits', variant: 'd', name: 'Lean', familiar: 'chrome', slot: 'page',
    states: STATES, quietState: 'split', taskState: 'make',
    keys: ['Control+Alt+ArrowLeft', 'Control+Alt+ArrowRight', 'Control+Alt+Shift+ArrowLeft', 'Control+Alt+Shift+ArrowRight', 'Control+Alt+Equal', 'Meta+Backslash'],
    mount(ctx) {
      const R = O.regions(ctx);
      let menuH = null; // the open frame menu, closed when the state changes
      const openM = (items, o) => (menuH = ctx.openMenu(items, o));
      const m = { panes: [], focus: 0, r: 0.5, follow: false, both: false, drag: false, cross: null, menuOpen: -1, width: 0 };
      const cur = i => m.panes[i].pages[m.panes[i].a];
      const host = url => (url ?? '').split('/')[0]; // the address shows the focused page's domain at rest (core/API.md § 5b)
      const side = i => (m.panes.length < 2 ? 'page' : i ? 'right page' : 'left page');
      const shownKeys = () => m.panes.flatMap(p => p.pages.map(x => x.key));
      const snapshot = () => ({ panes: m.panes.map(p => ({ pages: [...p.pages], a: p.a })), focus: m.focus });
      const restore = s => () => { m.panes = s.panes; m.focus = s.focus; render(); };

      function preset(s) {
        const pg = k => (k === 'lost' ? O.lostPage(ctx) : O.page(ctx, k));
        m.panes = (PRESET[s] ?? PRESET.split).map(keys => ({ pages: keys.map(pg), a: keys.length - 1 }));
        m.focus = s === 'three' || s === 'follow' ? 1 : 0;
        m.r = 0.5; m.follow = s === 'follow'; m.both = false; m.drag = s === 'resize'; m.menuOpen = s === 'menu' ? 1 : -1;
      }
      // Widths stay where the person put them (50 · 50 at first). With "Room follows the focused page" on, the
      // focused page takes 64 %. A page narrower than MIN folds to a spine instead of wrapping word by word.
      function plan(W) {
        const n = m.panes.length, avail = W - 2 * GAP - (n - 1) * GAP;
        if (n === 1) return [{ open: true, w: avail }];
        const w0 = m.follow ? (m.focus === 0 ? LEAN : 1 - LEAN) * avail : m.r * avail, w = [w0, avail - w0];
        if (!m.both && Math.min(...w) < MIN) { const fold = 1 - m.focus; return [0, 1].map(i => (i === fold ? { open: false, w: SPINE } : { open: true, w: avail - SPINE })); }
        return w.map(x => ({ open: true, w: Math.round(x) }));
      }

      function paneHTML(i, L) {
        const l = L[i], p = m.panes[i], pg = cur(i), split = m.panes.length > 1, isF = split && i === m.focus;
        if (!l.open) return `<div class="os-pane" style="flex-basis:${l.w}px"><button type="button" class="os-spine" data-act="focus" data-i="${i}" aria-label="Show ${esc(pg.title)}">${fav(pg.site)}<span class="os-spine-t" data-heft="content">${esc(pg.title)}</span></button></div>`;
        const stack = p.pages.length > 1;
        const tabs = stack
          ? `<span class="ln-stack" role="tablist" aria-label="Pages in the ${side(i)}">${p.pages.map((x, j) => `<button type="button" role="tab" aria-selected="${j === p.a}" data-act="page" data-i="${i}" data-j="${j}">${fav(x.site)}<span data-heft="content">${esc(x.title)}</span></button>`).join('')}</span>`
          : `<span class="ln-chip-t">${fav(pg.site)}<span data-heft="content">${esc(pg.title)}</span></span>`;
        const chip = `<div class="ln-chip ${stack ? 'is-stack' : ''} ${m.menuOpen === i ? 'is-open' : ''}">${tabs}<button type="button" class="dk-iconbtn" data-act="menu" data-i="${i}" aria-label="${split ? `Menu for the ${side(i)}` : 'Split menu'}" aria-haspopup="menu">${icon('more')}</button></div>`;
        const note = pg.lost ? `<p class="os-note" role="status"><span><b>Came back after the restart.</b> ${esc(pg.lost)}.</span><button type="button" class="dk-btn" data-act="reload" data-i="${i}">Reload</button></p>` : '';
        return `<div class="os-pane" style="flex-basis:${l.w}px" data-i="${i}"><div class="os-card ${isF ? 'is-f' : ''}" data-i="${i}" ${split ? `role="region" aria-label="${esc(pg.title)}, ${side(i)}${isF ? ', focused' : ''}"` : ''}>${note}<div class="os-body"><div data-slot="${i}"></div></div>${chip}</div></div>`;
      }
      const share = L => L[0].w / (L[0].w + L[1].w);
      function readout(W, L) {
        if (L.length < 2 || !L[0].open || !L[1].open) return '';
        const avail = W - 3 * GAP, x = s => GAP + s * avail + GAP / 2, a = Math.round(share(L) * 100);
        return `<div class="os-ticks" aria-hidden="true">${SNAPS.map((s, i) => `<i style="left:${x(s)}px"><span data-text="meta">${LABEL[i]}</span></i>`).join('')}</div>
          <div class="os-read" style="left:${x(share(L))}px" role="status"><b>${a} · ${100 - a}</b><span>${m.follow ? 'Room follows the focused page' : 'Widths stay where you put them'}</span></div>`;
      }
      function render() {
        R.save();
        if (ctx.state === 'cross') return O.crossView(ctx, R, m.cross ?? { sp: 'personal-lisbon' });
        const W = ctx.bounds().width, L = plan(W);
        m.width = W;
        const sep = L.length < 2 ? '' : L[0].open && L[1].open
          ? `<div class="os-div" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the two pages. Arrows move it, Shift jumps to a third or half, Enter makes them equal." aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(share(L) * 100)}"></div>`
          : '<div class="ln-gap"></div>';
        ctx.root.innerHTML = `<div class="ln ${m.drag ? 'is-drag' : ''}">${paneHTML(0, L)}${sep}${L.length > 1 ? paneHTML(1, L) : ''}${m.drag ? readout(W, L) : ''}</div>`;
        R.place(ctx.root, m.panes.map((_, i) => (L[i].open ? cur(i) : null)));
        ctx.shell.address.setText(host(cur(L[m.focus]?.open ? m.focus : 1 - m.focus).url));
        sidebarRow();
      }
      // The split is one tab row with both pages (core/API.md § 5b, FF8); the two tabs it holds leave the list meanwhile.
      let shownPages = '';
      function sidebarRow() {
        const tab = ctx.shell.tabs.list().find(t => t.view === '15-splits'); if (!tab) return;
        const pages = m.panes.length === 2 ? [cur(0), cur(1)].map(x => ({ title: x.title, url: x.url, site: x.site })) : null;
        const key = JSON.stringify(pages); if (key === shownPages) return;
        shownPages = key; ctx.shell.tabs.update(tab.id, { pages });
      }

      function setFocus(i) {
        if (!m.panes[i] || (i === m.focus && plan(ctx.bounds().width)[i].open)) return true;
        m.focus = i; m.menuOpen = -1; render();
        ctx.announce(`${cur(i).title} is focused, ${side(i)}. The address shows it.`);
        return true;
      }
      function swap() {
        if (m.panes.length < 2) return true;
        m.panes.reverse(); m.focus = 1 - m.focus; m.r = 1 - m.r; render();
        ctx.announce(`${cur(m.focus).title} moved to the ${side(m.focus)}`);
        return true;
      }
      function follow() { if (m.panes.length < 2) return true; m.follow = !m.follow; render(); ctx.announce(m.follow ? 'Room follows the focused page' : 'Widths stay where you put them'); return true; }
      function openBeside(key) {
        const pg = O.page(ctx, key), before = snapshot();
        if (m.panes.length === 1) { m.panes.push({ pages: [pg], a: 0 }); m.focus = 1; render(); ctx.announce(`${pg.title} opened beside`); return; }
        const t = m.panes[1 - m.focus];
        t.pages.push(pg); t.a = t.pages.length - 1; m.focus = 1 - m.focus; render();
        ctx.toast(`${pg.title} joined the ${side(m.focus)} as a tab. A third column would be too narrow to read.`, { undo: restore(before) });
      }
      function takeOut(i) {
        const p = m.panes[i], pg = cur(i), before = snapshot();
        if (p.pages.length > 1) { p.pages.splice(p.a, 1); p.a = Math.max(0, p.a - 1); }
        else if (m.panes.length > 1) { m.panes.splice(i, 1); m.focus = 0; }
        else return;
        render();
        ctx.toast(`${pg.title} left the split. It is still in your tabs.`, { undo: restore(before) });
      }
      function pick(at) {
        // Fix round: the list has a title, and pages in other spaces sit under one heading that says where they open.
        const items = O.pickItems(ctx, shownKeys()).map(it => (it === 'separator' ? { heading: 'In other spaces · opens there' } : it.other ? { ...it, label: `${it.other.title} · ${ctx.data.spaces.find(x => x.id === it.other.sp)?.name ?? ''}` } : it));
        if (items.at(-1)?.heading) items.pop(); // no other spaces: no heading for them
        openM([{ heading: 'Open beside this page' }, ...items], { at, label: 'Open a page beside', onPick: it => {
          if (it.other) { m.cross = { sp: it.other.sp }; ctx.go('15-splits', { variant: 'd', state: 'cross' }); } else openBeside(it.key);
        } });
      }
      function paneMenu(i, at) {
        const pg = cur(i), split = m.panes.length > 1, folded = plan(ctx.bounds().width).some(l => !l.open);
        const items = () => [
          ...(split ? [{ label: 'Room follows the focused page', role: 'menuitemcheckbox', checked: m.follow, shortcut: '⌃⌥=', act: 'follow' }, { label: 'Swap pages', shortcut: '⌃⌥⇧→', act: 'swap' }] : []),
          { label: 'Open a page beside…', shortcut: '⌘\\', act: 'pick' },
          ...(folded ? [{ label: 'Show both side by side', act: 'both' }] : []),
          ...(split ? [{ label: `Give “${pg.title}” its own tab`, act: 'promote' }] : []),
          { label: 'Open a fresh copy in another space…', act: 'copy' },
          ...(split ? [{ label: `Take “${pg.title}” out of the split`, act: 'out' }] : []),
        ];
        openM(items, { at, label: split ? 'Split' : 'Page', onPick: it => {
          m.menuOpen = -1;
          if (it.act === 'follow') return void follow();
          if (it.act === 'swap') return void swap();
          if (it.act === 'pick') return void setTimeout(() => pick(at));
          if (it.act === 'both') { m.both = true; return void render(); }
          if (it.act === 'out') return void takeOut(i);
          if (it.act === 'promote') { const tab = ctx.shell.tabs.list().find(t => t.url === pg.url); if (!tab || !ctx.shell.tabs.activate(tab.id)) ctx.toast(`${pg.title} is not one of this space’s tabs`); return; }
          if (it.act === 'copy') return void setTimeout(() => openM(O.copyItems(ctx), { at, label: `Open a fresh copy of “${pg.title}” in`, onPick: c => { m.cross = { sp: c.sp, page: pg, copyOf: pg.title }; ctx.go('15-splits', { variant: 'd', state: 'cross' }); } }));
        } });
      }

      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const i = +(b.dataset.i ?? m.focus), act = b.dataset.act;
        if (act === 'putback') { O.home(ctx); m.cross = null; return ctx.go('15-splits', { variant: 'd', state: 'split' }); }
        if (act === 'focus') return setFocus(i);
        if (act === 'page') { m.panes[i].a = +b.dataset.j; m.focus = i; return render(); }
        if (act === 'menu') return paneMenu(i, b);
        if (act === 'reload') { const pg = cur(i); R.reload(pg); m.panes[i].pages[m.panes[i].a] = { ...pg, lost: null }; return render(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerdown', e => {
        const d = e.target.closest('.os-div');
        if (d) {
          const box = ctx.root.querySelector('.ln'); m.drag = true; box.classList.add('is-drag');
          return O.drag(e, d, box, (x, alt) => {
            const avail = m.width - 3 * GAP; let r = (x - GAP - GAP / 2) / avail;
            if (!alt) r = O.snap(r, SNAPS, 16 / avail);
            m.r = O.clamp(r, MIN / avail, 1 - MIN / avail); m.follow = false;
            const L = plan(m.width), panes = box.querySelectorAll(':scope > .os-pane');
            panes.forEach((el, j) => (el.style.flexBasis = `${L[j].w}px`));
            box.querySelector('.os-ticks')?.remove(); box.querySelector('.os-read')?.remove(); box.insertAdjacentHTML('beforeend', readout(m.width, L));
          }, () => { m.drag = false; render(); const a = Math.round(m.r * 100); ctx.announce(`Widths ${a} and ${100 - a}`); });
        }
        const card = e.target.closest('.os-card[data-i]');
        if (card && !e.target.closest('[data-act], .ln-chip, .os-note') && +card.dataset.i !== m.focus) setFocus(+card.dataset.i);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dblclick', e => { if (e.target.closest('.os-div')) { m.r = 0.5; m.follow = false; render(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!e.target.closest('.os-div')) return;
        const avail = m.width - 3 * GAP, now = m.r;
        let r = null;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const dir = e.key === 'ArrowLeft' ? -1 : 1;
          r = e.shiftKey ? (dir > 0 ? SNAPS.find(s => s > now + 0.005) : [...SNAPS].reverse().find(s => s < now - 0.005)) ?? now : now + dir * 0.02;
        } else if (e.key === 'Enter') r = 0.5; else if (e.key === 'Home') r = 0; else if (e.key === 'End') r = 1;
        if (r == null) return;
        e.preventDefault();
        m.r = O.clamp(r, MIN / avail, 1 - MIN / avail); m.follow = false; render();
        ctx.root.querySelector('.os-div')?.focus();
        const a = Math.round(m.r * 100); ctx.announce(`${a} and ${100 - a}`);
      }, { signal: ctx.signal });
      const ro = new ResizeObserver(() => { if (Math.abs(ctx.bounds().width - m.width) > 1 && ctx.state !== 'cross') render(); });
      ro.observe(ctx.root); ctx.signal.addEventListener('abort', () => ro.disconnect());
      ctx.shell.address.onMove(() => ctx.state !== 'cross' && m.panes.length && ctx.shell.address.setText(host(cur(m.focus).url)));

      return {
        setState(s) {
          menuH?.close(); menuH = null;
          if (s === 'cross') { O.enterCross(ctx, (m.cross ?? { sp: 'personal-lisbon' }).sp); return render(); }
          O.home(ctx); m.cross = null; preset(s); render();
          if (s === 'menu') paneMenu(1, ctx.root.querySelector('[data-act="menu"][data-i="1"]'));
          if (s === 'make') pick(ctx.root.querySelector('[data-act="menu"]'));
          if (s === 'three') ctx.toast(`${O.page(ctx, 'onfido').title} joined the right page as a tab. A third column would be too narrow to read.`, { undo: () => { m.panes[1].pages.pop(); m.panes[1].a = 0; render(); } });
          if (s === 'closed') ctx.toast('Pricing left the split. It is still in your tabs.', { undo: () => { m.panes.push({ pages: [O.page(ctx, 'persona')], a: 0 }); render(); } });
          if (s === 'restored') ctx.toast(`Restored the split in ${O.idText(O.HOME)}, as you left it on ${ctx.data.lastSession.quit}. ${O.SAVE_LINE}`);
        },
        update: render,
        onKey(c) {
          if (ctx.state === 'cross') return false;
          if (c === 'Control+Alt+ArrowLeft') return setFocus(0);
          if (c === 'Control+Alt+ArrowRight') return setFocus(Math.min(1, m.panes.length - 1));
          if (c === 'Control+Alt+Shift+ArrowLeft' || c === 'Control+Alt+Shift+ArrowRight') return swap();
          if (c === 'Control+Alt+Equal') return follow();
          if (c === 'Meta+Backslash') { pick(ctx.root.querySelector(`[data-act="menu"][data-i="${m.focus}"]`) ?? ctx.root.querySelector('[data-act="menu"]')); return true; }
          return false;
        },
        unmount() { ctx.shell.address.restoreText(); },
      };
    },
  });
})();
