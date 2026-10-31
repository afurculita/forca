// 15 Splits and layout · E Margin (Opus), ported to the one prototype. Round 1: 15-splits/e-margin.html.
// The main page keeps the room; a margin docks a reference page (or a small stack, or two pages top and bottom)
// beside it. The empty margin is itself the picker. When the page box is too narrow for both, the margin opens over
// the page from a handle at the edge. Port changes: the frame owns tabs and the one address (it shows the focused
// page), so the margin's own address row is gone; keycaps live only in menus.
(() => {
  const O = OpusSplits, { esc, icon, fav } = DuntonKit;
  const GAP = 6, MAIN_MIN = 560, MW_MIN = 360, NAMES = ['Narrow', 'Third', 'Half'];
  const STATES = [
    { id: 'margin', label: 'Onfido with the Thread in the margin' },
    { id: 'make', label: 'Making a margin: the empty margin picks' },
    { id: 'resize', label: 'Resizing: Figma with Pricing at Half' },
    { id: 'three', label: 'Three pages: margin top and bottom' },
    { id: 'switch', label: 'A new main page: the margin stays' },
    { id: 'menu', label: 'Margin menu: swap, main page, width' },
    { id: 'cross', label: 'House hunt page opens its own Window' },
    { id: 'closed', label: 'Margin closed, Undo offered' },
    { id: 'restored', label: 'Restored after a restart' },
  ];
  const PRESET = {
    margin: ['onfido', ['thread', 'drive']], make: ['figma', []], resize: ['figma', ['persona']], three: ['onfido', ['thread', 'persona', 'drive']],
    switch: ['persona', ['thread', 'drive']], menu: ['onfido', ['thread', 'drive']], cross: ['onfido', ['thread', 'drive']], closed: ['onfido', []], restored: ['onfido', ['lost', 'thread']],
  };

  Dunton.view({
    id: '15-splits', variant: 'e', name: 'Margin', familiar: 'arc', slot: 'page',
    states: STATES, quietState: 'margin', taskState: 'make',
    keys: ['Meta+Backslash', 'Shift+Meta+Backslash', 'Control+Alt+ArrowLeft', 'Control+Alt+ArrowRight', 'Control+Alt+ArrowUp', 'Control+Alt+ArrowDown', 'Control+Alt+Shift+ArrowLeft', 'Control+Alt+Shift+ArrowRight', 'Escape'],
    mount(ctx) {
      const R = O.regions(ctx);
      let menuH = null; // the open frame menu, closed when the state changes
      const openM = (items, o) => (menuH = ctx.openMenu(items, o));
      const m = { main: null, stack: [], top: null, bottom: null, hs: 0.5, mw: 460, open: true, ov: false, left: false, focus: 'main', picking: false, drag: false, cross: null, width: 0 };
      const pg = k => (k === 'lost' ? O.lostPage(ctx) : O.page(ctx, k));
      const at = w => (w === 'main' ? m.main : w === 'top' ? m.stack[m.top] : m.stack[m.bottom]);
      const snapshot = () => ({ main: m.main, stack: [...m.stack], top: m.top, bottom: m.bottom, open: m.open, focus: m.focus });
      const restore = s => () => { Object.assign(m, s); render(); };
      function geo(W) {
        const overlay = W - MW_MIN - GAP < MAIN_MIN;
        const max = W - MAIN_MIN - GAP;
        return { overlay, mw: overlay ? Math.min(420, W - 80) : O.clamp(m.mw, MW_MIN, max), snaps: [380, Math.round(W / 3), Math.round(W / 2)].map(v => O.clamp(v, MW_MIN, max)) };
      }
      const shown = G => m.picking || (m.stack.length > 0 && (G.overlay ? m.ov : m.open));

      function preset(s) {
        const [main, stack] = PRESET[s] ?? PRESET.margin;
        Object.assign(m, { main: pg(main), stack: stack.map(pg), top: stack.length ? 0 : null, bottom: s === 'three' ? 1 : null, hs: 0.5, open: stack.length > 0, ov: false, focus: s === 'three' || s === 'menu' ? 'top' : 'main', picking: s === 'make', drag: s === 'resize', mw: s === 'resize' ? Math.round(ctx.bounds().width / 2) : 460 });
      }
      const noteOf = (p, w) => (p.lost ? `<p class="os-note" role="status"><span><b>Came back after the restart.</b> ${esc(p.lost)}.</span><button type="button" class="dk-btn" data-act="reload" data-w="${w}">Reload</button></p>` : '');
      function slotHTML(w, n, flex) {
        const p = at(w), f = m.focus === w;
        const note = noteOf(p, w);
        return `<div class="mg-slot" style="flex:${flex} 1 0"><div class="os-card ${f ? 'is-f' : ''}" data-w="${w}" role="region" aria-label="${esc(p.title)}, ${w === 'bottom' ? 'lower margin' : 'margin'}${f ? ', focused' : ''}">${note}<div class="os-body"><div data-slot="${n}"></div></div></div></div>`;
      }
      function pickerHTML() {
        const here = ctx.data.views[O.HOME].filter(v => v.title !== m.main.title && !m.stack.some(s => s.url === v.url));
        return `<div class="mg-pick"><p class="mg-pick-h">Open in the margin</p>
          <ul data-choice-set aria-label="Pages in ${esc(O.idText(O.HOME))}">${here.map(v => `<li><button type="button" data-act="add" data-key="${esc(O.keyOf(v))}">${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></button></li>`).join('')}</ul>
          <p class="mg-pick-h" data-text="meta">Other spaces open their own Window</p>
          <ul data-choice-set aria-label="Other spaces">${O.others(ctx).map(o => `<li><button type="button" data-act="away" data-sp="${o.sp}">${fav(o.site)}<span><span data-heft="content">${esc(o.title)}</span><small data-text="meta">${O.named(o.sp)}</small></span></button></li>`).join('')}</ul></div>`;
      }
      function render() {
        R.save();
        if (ctx.state === 'cross') return O.crossView(ctx, R, m.cross ?? { sp: 'personal-lisbon' });
        const W = ctx.bounds().width, G = geo(W), show = shown(G);
        m.width = W;
        if (!show && m.focus !== 'main') m.focus = 'main';
        const chips = m.stack.map((p, i) => {
          const on = i === m.top || i === m.bottom;
          return `<span class="mg-chip ${on ? 'is-on' : ''}"><button type="button" role="tab" aria-selected="${on}" data-act="chip" data-i="${i}">${fav(p.site)}<span data-heft="content">${esc(p.title)}</span></button><button type="button" class="mg-x" data-act="close" data-i="${i}" aria-label="Close ${esc(p.title)}">${icon('close', 14)}</button></span>`;
        }).join('');
        const body = m.picking ? pickerHTML()
          : m.bottom != null ? `${slotHTML('top', 1, m.hs)}<div class="mg-hdiv" role="separator" tabindex="0" aria-orientation="horizontal" aria-label="Resize the two margin pages. Up and down arrows."></div>${slotHTML('bottom', 2, 1 - m.hs)}`
          : m.top != null ? slotHTML('top', 1, 1) : '';
        const margin = !show ? '' : `${G.overlay ? '' : `<div class="os-div" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Margin width. Arrows resize it, Shift jumps between Narrow, Third and Half." aria-valuemin="${MW_MIN}" aria-valuemax="${W - MAIN_MIN - GAP}" aria-valuenow="${G.mw}"></div>`}
          <aside class="mg-margin" aria-label="Margin" style="flex-basis:${G.mw}px">
            <header class="mg-head">${chips ? `<span class="mg-chips" role="tablist" aria-label="Pages in the margin">${chips}</span>` : '<span class="mg-chips"></span>'}
              ${m.picking ? '' : `<button type="button" class="dk-iconbtn" data-act="pick" aria-label="Open a page in the margin">${icon('plus')}</button>`}
              <button type="button" class="dk-iconbtn" data-act="menu" aria-label="Margin menu" aria-haspopup="menu">${icon('more')}</button>
              ${G.overlay || m.picking ? `<button type="button" class="dk-iconbtn" data-act="hide" aria-label="Hide the margin">${icon('close')}</button>` : ''}</header>
            ${body}</aside>`;
        const top = m.stack[m.top];
        const handle = !show && top ? `<button type="button" class="mg-handle" data-act="show" aria-label="Show the margin: ${esc(top.title)}">${fav(top.site)}<span class="os-spine-t" data-heft="content">${esc(top.title)}</span></button>` : '';
        ctx.root.innerHTML = `<div class="mg ${m.left ? 'is-left' : ''} ${G.overlay ? 'is-overlay' : ''} ${m.drag ? 'is-drag' : ''}">
          <section class="mg-main" aria-label="Main page"><div class="os-card ${show && m.focus === 'main' && !m.picking ? 'is-f' : ''}" data-w="main" role="region" aria-label="${esc(m.main.title)}, main page">${noteOf(m.main, 'main')}<div class="os-body"><div data-slot="0"></div></div></div></section>
          ${margin}${handle}${m.drag && show && !G.overlay ? readout(W, G) : ''}</div>`;
        R.place(ctx.root, [m.main, m.stack[m.top] ?? null, m.bottom != null ? m.stack[m.bottom] : null]);
        ctx.shell.address.setText(at(m.focus).url);
      }
      function readout(W, G) {
        const x = mw => (m.left ? GAP + mw + GAP / 2 : W - GAP - mw - GAP / 2), hit = G.snaps.indexOf(G.mw);
        return `<div class="os-ticks" aria-hidden="true">${G.snaps.map((s, i) => `<i style="left:${x(s)}px"><span data-text="meta">${NAMES[i]}</span></i>`).join('')}</div>
          <div class="os-read" style="left:${x(G.mw)}px" role="status"><b>${G.mw} px</b><span>${hit >= 0 ? `${NAMES[hit]} · ` : ''}the main page keeps ${W - 3 * GAP - G.mw} px</span></div>`;
      }

      function setFocus(w) {
        if (w !== 'main' && !shown(geo(ctx.bounds().width))) return true;
        if (w === 'bottom' && m.bottom == null) return true;
        m.focus = w; render();
        ctx.announce(`${at(w).title} is focused. The address shows it.`);
        return true;
      }
      function toggle() {
        if (!m.stack.length) { m.picking = !m.picking; return render(); }
        const G = geo(ctx.bounds().width);
        if (m.picking) m.picking = false; else if (G.overlay) m.ov = !m.ov; else m.open = !m.open;
        render(); ctx.announce(shown(geo(ctx.bounds().width)) ? 'Margin shown' : 'Margin hidden. Its pages are kept.');
      }
      function add(key) {
        const p = pg(key);
        m.stack.push(p); const i = m.stack.length - 1;
        if (m.bottom != null && m.focus === 'bottom') m.bottom = i; else m.top = i;
        Object.assign(m, { open: true, ov: true, picking: false, focus: m.bottom === i ? 'bottom' : 'top' });
        render(); ctx.announce(`${p.title} opened in the margin`);
      }
      function chip(i) {
        if (i >= m.stack.length) return true;
        if (i === m.bottom) [m.top, m.bottom] = [m.bottom, m.top]; else if (m.focus === 'bottom' && m.bottom != null) m.bottom = i; else m.top = i;
        Object.assign(m, { open: true, ov: true, focus: i === m.bottom ? 'bottom' : 'top' });
        render(); return true;
      }
      function close(i) {
        const p = m.stack[i]; if (!p) return;
        const before = snapshot();
        m.stack.splice(i, 1);
        const fix = v => (v == null || v === i ? null : v > i ? v - 1 : v);
        m.top = fix(m.top); m.bottom = fix(m.bottom);
        if (m.top == null && m.bottom != null) [m.top, m.bottom] = [m.bottom, null];
        if (m.top == null && m.stack.length) m.top = 0;
        if (m.bottom === m.top) m.bottom = null;
        if (!m.stack.length) { m.open = false; m.focus = 'main'; } else if (m.focus === 'bottom' && m.bottom == null) m.focus = 'top';
        render();
        ctx.toast(m.stack.length ? `Closed ${p.title}. The margin shows ${m.stack[m.top].title}.` : `Closed ${p.title}, the last page in the margin, so the margin closed. ${m.main.title} kept its place.`, { undo: restore(before) });
      }
      function swap() {
        if (!m.stack.length || !shown(geo(ctx.bounds().width))) return true;
        const j = m.focus === 'bottom' ? m.bottom : m.top;
        [m.main, m.stack[j]] = [m.stack[j], m.main];
        render(); ctx.announce(`${m.main.title} is the main page; ${m.stack[j].title} moved to the margin`);
        return true;
      }
      function promote() {
        const w = m.focus === 'bottom' ? 'bottom' : 'top', j = w === 'bottom' ? m.bottom : m.top, p = m.stack[j];
        if (!p) return;
        const before = snapshot();
        m.stack.splice(j, 1);
        m.top = m.stack.length ? 0 : null; m.bottom = null; m.open = m.stack.length > 0; m.main = p; m.focus = 'main';
        render();
        ctx.toast(`${p.title} is the main page now, exactly as it was.`, { undo: restore(before) });
      }
      function divide() {
        if (m.stack.length < 2) return;
        if (m.bottom != null) { m.bottom = null; if (m.focus === 'bottom') m.focus = 'top'; } else { m.bottom = m.stack.findIndex((_, j) => j !== m.top); m.hs = 0.5; }
        render();
      }
      function menu(btn) {
        const G = geo(ctx.bounds().width), p = m.focus === 'main' ? m.stack[m.top] : at(m.focus);
        if (!p) return;
        const items = () => [
          { label: 'Swap with the main page', shortcut: '⌃⌥⇧←', act: 'swap' },
          { label: `Make “${p.title}” the main page`, act: 'promote' },
          ...(m.stack.length > 1 ? [{ label: m.bottom != null ? 'One page at a time' : 'Two pages, top and bottom', act: 'divide' }] : []),
          { label: `Move the margin to the ${m.left ? 'right' : 'left'}`, act: 'side' },
          ...(G.overlay ? [] : ['separator', ...NAMES.map((n, i) => ({ label: ['Narrow margin', 'Margin at a third', 'Margin at half'][i], role: 'menuitemradio', checked: G.snaps[i] === G.mw, act: 'width', v: G.snaps[i] }))]),
          'separator',
          { label: 'Open a fresh copy in another space…', act: 'copy' },
          { label: 'Hide the margin', shortcut: '⌘\\', act: 'hide' },
          { label: `Close “${p.title}”`, act: 'close' },
        ];
        openM(items, { at: btn, label: 'Margin', onPick: it => {
          if (it.act === 'swap') return void swap();
          if (it.act === 'promote') return void promote();
          if (it.act === 'divide') return void divide();
          if (it.act === 'side') { m.left = !m.left; return void render(); }
          if (it.act === 'width') { m.mw = it.v; return void render(); }
          if (it.act === 'hide') return void toggle();
          if (it.act === 'close') return void close(m.stack.indexOf(p));
          if (it.act === 'copy') return void setTimeout(() => openM(O.copyItems(ctx), { at: btn, label: `Open a fresh copy of “${p.title}” in`, onPick: c => { m.cross = { sp: c.sp, page: p, copyOf: p.title }; ctx.go('15-splits', { variant: 'e', state: 'cross' }); } }));
        } });
      }
      const order = () => (m.left ? ['top', 'main'] : ['main', 'top']);
      function focusDir(d) { const o = order(), i = o.indexOf(m.focus === 'bottom' ? 'top' : m.focus) + d; return i >= 0 && i < o.length ? setFocus(o[i]) : true; }

      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'putback') { O.home(ctx); m.cross = null; return ctx.go('15-splits', { variant: 'e', state: 'margin' }); }
        if (act === 'add') return add(b.dataset.key);
        if (act === 'away') { m.cross = { sp: b.dataset.sp }; return ctx.go('15-splits', { variant: 'e', state: 'cross' }); }
        if (act === 'chip') return chip(+b.dataset.i);
        if (act === 'close') return close(+b.dataset.i);
        if (act === 'pick') { m.picking = true; return render(); }
        if (act === 'menu') return m.picking ? undefined : menu(b);
        if (act === 'hide') { if (m.picking) { m.picking = false; return render(); } return toggle(); }
        if (act === 'show') { m.ov = true; m.open = true; return render(); }
        if (act === 'reload') { const w = b.dataset.w, p = at(w); R.reload(p); const fresh = { ...p, lost: null }; if (w === 'main') m.main = fresh; else m.stack[w === 'top' ? m.top : m.bottom] = fresh; return render(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerdown', e => {
        const d = e.target.closest('.os-div');
        if (d) {
          const box = ctx.root.querySelector('.mg'), aside = box.querySelector('.mg-margin');
          m.drag = true; box.classList.add('is-drag');
          return O.drag(e, d, box, (x, alt) => {
            const G = geo(m.width); let mw = m.left ? x - GAP - GAP / 2 : m.width - x - GAP - GAP / 2;
            if (!alt) mw = O.snap(mw, G.snaps, 16);
            m.mw = Math.round(O.clamp(mw, MW_MIN, m.width - MAIN_MIN - GAP));
            const G2 = geo(m.width); aside.style.flexBasis = `${G2.mw}px`;
            box.querySelector('.os-ticks')?.remove(); box.querySelector('.os-read')?.remove(); box.insertAdjacentHTML('beforeend', readout(m.width, G2));
          }, () => { m.drag = false; render(); ctx.announce(`Margin ${geo(m.width).mw} pixels`); });
        }
        const h = e.target.closest('.mg-hdiv');
        if (h) {
          const aside = ctx.root.querySelector('.mg-margin'), r0 = aside.getBoundingClientRect();
          h.setPointerCapture(e.pointerId);
          const mv = ev => { m.hs = O.clamp(O.snap((ev.clientY - r0.top - 46) / (r0.height - 46), [1 / 3, 1 / 2, 2 / 3], 0.03), 0.25, 0.75); const s = aside.querySelectorAll('.mg-slot'); s[0].style.flex = `${m.hs} 1 0`; s[1].style.flex = `${1 - m.hs} 1 0`; };
          h.addEventListener('pointermove', mv); h.addEventListener('pointerup', () => h.removeEventListener('pointermove', mv), { once: true });
          return;
        }
        const card = e.target.closest('.os-card[data-w]');
        if (card && !e.target.closest('[data-act], .os-note') && card.dataset.w !== m.focus) setFocus(card.dataset.w);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.target.closest('.mg-hdiv') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); m.hs = O.clamp(m.hs + (e.key === 'ArrowUp' ? -0.05 : 0.05), 0.25, 0.75); render(); ctx.root.querySelector('.mg-hdiv')?.focus(); return; }
        if (!e.target.closest('.os-div')) return;
        const G = geo(m.width), grow = m.left ? 'ArrowRight' : 'ArrowLeft', shrink = m.left ? 'ArrowLeft' : 'ArrowRight';
        let v = null;
        if (e.key === grow || e.key === shrink) { const dir = e.key === grow ? 1 : -1; v = e.shiftKey ? (dir > 0 ? G.snaps.find(s => s > G.mw + 2) : [...G.snaps].reverse().find(s => s < G.mw - 2)) ?? G.mw : G.mw + dir * 20; }
        else if (e.key === 'Home') v = MW_MIN; else if (e.key === 'End') v = m.width - MAIN_MIN - GAP;
        if (v == null) return;
        e.preventDefault(); m.mw = Math.round(O.clamp(v, MW_MIN, m.width - MAIN_MIN - GAP)); render();
        ctx.root.querySelector('.os-div')?.focus(); ctx.announce(`Margin ${geo(m.width).mw} pixels`);
      }, { signal: ctx.signal });
      const ro = new ResizeObserver(() => { if (Math.abs(ctx.bounds().width - m.width) > 1 && ctx.state !== 'cross') render(); });
      ro.observe(ctx.root); ctx.signal.addEventListener('abort', () => ro.disconnect());
      ctx.shell.address.onMove(() => ctx.state !== 'cross' && m.main && ctx.shell.address.setText(at(m.focus).url));

      return {
        setState(s) {
          menuH?.close(); menuH = null;
          if (s === 'cross') { O.enterCross(ctx, (m.cross ?? { sp: 'personal-lisbon' }).sp); return render(); }
          O.home(ctx); m.cross = null; preset(s); render();
          if (s === 'menu') menu(ctx.root.querySelector('[data-act="menu"]'));
          if (s === 'switch') ctx.toast(`${m.main.title} is the main page. The margin stayed: it belongs to the Window, not to one page.`);
          if (s === 'closed') ctx.toast(`Closed ${O.page(ctx, 'thread').title}, the last page in the margin, so the margin closed. ${m.main.title} kept its place.`, { undo: () => { m.stack = [O.page(ctx, 'thread')]; m.top = 0; m.open = true; render(); } });
          if (s === 'restored') ctx.toast(`Restored this Window and its margin, as you left them on ${ctx.data.lastSession.quit}. ${O.SAVE_LINE}`);
        },
        update: render,
        onKey(c) {
          if (ctx.state === 'cross') return false;
          if (c === 'Escape') { if (m.picking) { m.picking = false; render(); return true; } if (geo(ctx.bounds().width).overlay && m.ov) { m.ov = false; render(); return true; } return false; }
          if (c === 'Meta+Backslash') { toggle(); return true; }
          if (c === 'Shift+Meta+Backslash') { m.picking = true; render(); return true; }
          if (c === 'Control+Alt+ArrowLeft') return focusDir(-1);
          if (c === 'Control+Alt+ArrowRight') return focusDir(1);
          if (c === 'Control+Alt+ArrowUp') return m.focus === 'bottom' ? setFocus('top') : true;
          if (c === 'Control+Alt+ArrowDown') return m.bottom != null ? setFocus('bottom') : true;
          if (c === 'Control+Alt+Shift+ArrowLeft' || c === 'Control+Alt+Shift+ArrowRight') return swap();
          return false;
        },
        unmount() { ctx.shell.address.restoreText(); },
      };
    },
  });
})();
