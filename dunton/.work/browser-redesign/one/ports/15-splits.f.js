// 15 Splits and layout · F Columns (Opus), ported to the one prototype. Round 1: 15-splits/f-columns.html.
// Each column holds its own small stack of pages with its own tab row. The lit column's header carries the chrome
// wash and its card the accent ring; the one address shows the lit column's page. A column never gets narrower than
// 480 px: below that the columns join into one, and a third page opens as a tab instead of a third column.
// Port changes: the frame owns the window's tabs and the one address, so a column header only lists that column's pages.
(() => {
  const O = OpusSplits, { esc, icon, fav } = DuntonKit;
  const GAP = 6, PAD = 6, MIN = 480, SQUEEZE = 320, NAMES = ['Third', 'Half', 'Two thirds'];
  const STATES = [
    { id: 'columns', label: 'Figma and Pricing in two columns' },
    { id: 'make', label: 'Opening a page beside: the landing column' },
    { id: 'resize', label: 'Resizing: Pricing at its narrowest' },
    { id: 'three', label: 'A third page opens as a tab' },
    { id: 'thread', label: 'The Thread in its own column' },
    { id: 'menu', label: 'Column menu: move, swap, widths' },
    { id: 'cross', label: 'House hunt page opens its own Window' },
    { id: 'closed', label: 'A page taken out, Undo offered' },
    { id: 'restored', label: 'Restored after a restart' },
  ];
  const PRESET = {
    columns: [['figma'], ['persona']], make: [['figma']], resize: [['figma'], ['persona']], three: [['figma'], ['persona', 'onfido']], thread: [['figma'], ['thread']],
    menu: [['figma'], ['persona']], cross: [['figma'], ['persona']], closed: [['figma']], restored: [['figma'], ['lost']],
  };
  const equal = n => Array.from({ length: n }, () => 1 / n);

  Dunton.view({
    id: '15-splits', variant: 'f', name: 'Columns', familiar: 'new', slot: 'page',
    states: STATES, quietState: 'columns', taskState: 'make',
    keys: ['Meta+Backslash', 'Control+Alt+ArrowLeft', 'Control+Alt+ArrowRight', 'Control+Alt+Shift+ArrowLeft', 'Control+Alt+Shift+ArrowRight', 'Control+Alt+Equal', 'Escape'],
    mount(ctx) {
      const R = O.regions(ctx);
      let menuH = null; // the open frame menu, closed when the state changes
      const openM = (items, o) => (menuH = ctx.openMenu(items, o));
      const m = { cols: [], fr: [], focus: 0, join: false, force: false, landing: false, drag: false, dragTab: null, cross: null, width: 0 };
      const pg = k => (k === 'lost' ? O.lostPage(ctx) : O.page(ctx, k));
      const lit = () => m.cols[m.focus];
      const active = (c = lit()) => c.pages[c.a];
      const snapshot = () => ({ cols: m.cols.map(c => ({ pages: [...c.pages], a: c.a })), fr: [...m.fr], focus: m.focus });
      const restore = s => () => { Object.assign(m, s); render(); };
      const shownKeys = () => m.cols.flatMap(c => c.pages.map(p => p.key));

      function geo(W, n = m.cols.length) {
        const avail = W - 2 * PAD - GAP * (n - 1);
        const narrow = n > 1 && avail / n < MIN;
        const joined = n > 1 && (m.join || (narrow && !m.force));
        const lo = narrow ? Math.min(SQUEEZE, Math.floor(avail / n)) : MIN;
        // Each column gets its share; any column under the floor takes room from the widest.
        const px = m.fr.map(f => f * avail);
        for (let k = 0; k < n; k++) { const i = px.findIndex(v => v < lo - 0.5); if (i < 0) break; const j = px.indexOf(Math.max(...px)); px[j] -= lo - px[i]; px[i] = lo; }
        return { avail, joined, narrow, lo, px: px.map(Math.round), snaps: [1 / 3, 1 / 2, 2 / 3].map(f => Math.round(f * avail)) };
      }
      const fitsAnother = () => geo(ctx.bounds().width, m.cols.length + 1).avail / (m.cols.length + 1) >= MIN;

      function preset(s) {
        m.cols = (PRESET[s] ?? PRESET.columns).map(keys => ({ pages: keys.map(pg), a: keys.length - 1 }));
        m.fr = equal(m.cols.length);
        Object.assign(m, { focus: s === 'columns' || s === 'make' || s === 'closed' ? 0 : 1, join: false, force: false, landing: s === 'make', drag: s === 'resize', dragTab: null });
        if (s === 'resize') { const G = geo(ctx.bounds().width); if (!G.narrow) m.fr = [1 - MIN / G.avail, MIN / G.avail]; }
      }
      function tabsHTML(c, ci) {
        return c.pages.map((p, i) => {
          const on = i === c.a && (ci === m.focus || !geo(m.width).joined);
          return `<span class="co-tab ${on ? 'is-on' : ''}"><button type="button" role="tab" draggable="true" aria-selected="${on}" data-act="tab" data-c="${ci}" data-i="${i}">${fav(p.site)}<span data-heft="content">${esc(p.title)}</span></button>${shownKeys().length > 1 ? `<button type="button" class="co-x" data-act="out" data-c="${ci}" data-i="${i}" aria-label="Take ${esc(p.title)} out of the split">${icon('close', 14)}</button>` : ''}</span>`;
        }).join('');
      }
      function noteHTML(p, ci) {
        return p.lost ? `<p class="os-note" role="status"><span><b>Came back after the restart.</b> ${esc(p.lost)}.</span><button type="button" class="dk-btn" data-act="reload" data-c="${ci}">Reload</button></p>` : '';
      }
      const menuBtn = ci => `<button type="button" class="dk-iconbtn" data-act="menu" data-c="${ci}" aria-label="Menu for column ${ci + 1}" aria-haspopup="menu">${icon('more')}</button>`;
      function render() {
        R.save();
        if (ctx.state === 'cross') return O.crossView(ctx, R, m.cross ?? { sp: 'personal-lisbon' });
        const W = ctx.bounds().width, G = geo(W);
        m.width = W;
        let html, pages;
        if (G.joined) {
          const groups = m.cols.map((c, ci) => tabsHTML(c, ci)).join('<i class="co-sep" aria-hidden="true"></i>');
          html = `<section class="os-pane" style="flex:1 1 auto"><div class="os-card is-f" data-c="${m.focus}" role="region" aria-label="${esc(active().title)}, columns joined">
            <header class="co-head is-lit"><span class="co-tabs" role="tablist" aria-label="Pages, columns joined">${groups}</span>
              <span class="co-joined" data-text="meta">${m.join ? 'Joined' : 'Joined: too narrow'}</span>
              <button type="button" class="dk-btn" data-act="sbs">Side by side</button>${menuBtn(m.focus)}</header>
            ${noteHTML(active(), m.focus)}<div class="os-body"><div data-slot="0"></div></div></div></section>`;
          pages = [active()];
        } else {
          html = m.cols.map((c, ci) => `${ci ? `<div class="os-div" role="separator" tabindex="0" data-i="${ci - 1}" aria-orientation="vertical" aria-label="Width of column ${ci}. Arrows resize, Shift jumps between Third, Half and Two thirds." aria-valuemin="${G.lo}" aria-valuemax="${G.px[ci - 1] + G.px[ci] - G.lo}" aria-valuenow="${G.px[ci - 1]}"></div>` : ''}
            <section class="os-pane" style="flex-basis:${G.px[ci]}px"><div class="os-card ${ci === m.focus ? 'is-f' : ''}" data-c="${ci}" role="region" aria-label="${esc(active(c).title)}, column ${ci + 1}${ci === m.focus ? ', focused' : ''}">
              <header class="co-head ${ci === m.focus ? 'is-lit' : ''}"><span class="co-tabs" role="tablist" aria-label="Pages in column ${ci + 1}">${tabsHTML(c, ci)}</span>${menuBtn(ci)}</header>
              ${noteHTML(active(c), ci)}<div class="os-body"><div data-slot="${ci}"></div></div></div></section>`).join('');
          pages = m.cols.map(c => active(c));
        }
        const ghost = m.landing || m.dragTab ? `<div class="co-ghost" data-drop="new" role="group" aria-label="Open beside">
            <p>${m.dragTab ? 'Drop here for a column of its own' : 'Opens beside, in a column of its own'}</p>
            ${m.landing ? `<button type="button" class="dk-btn" data-act="pick" data-c="${m.focus}">Pick a page</button><button type="button" class="dk-iconbtn" data-act="unland" aria-label="Cancel">${icon('close')}</button>` : ''}</div>` : '';
        ctx.root.innerHTML = `<div class="co ${m.drag ? 'is-drag' : ''} ${m.dragTab ? 'is-dragging' : ''}">${html}${ghost}${m.drag && !G.joined && m.cols.length === 2 ? readout(G) : ''}</div>`;
        R.place(ctx.root, pages);
        ctx.shell.address.setText(active().url);
      }
      function readout(G) {
        const x = w => PAD + w + GAP / 2, hit = G.snaps.indexOf(G.px[0]);
        return `<div class="os-ticks" aria-hidden="true">${G.snaps.map((s, i) => `<i style="left:${x(s)}px"><span data-text="meta">${NAMES[i]}</span></i>`).join('')}</div>
          <div class="os-read" style="left:${x(G.px[0])}px" role="status"><b>${G.px[1]} px</b><span>${hit >= 0 ? `${NAMES[hit]} · ` : ''}${esc(active(m.cols[1]).title)} · never under ${G.lo} px</span></div>`;
      }

      function focusCol(i) {
        if (i < 0 || i >= m.cols.length) return true;
        m.focus = i; render();
        ctx.announce(`${active().title} is focused. The address shows it.`);
        return true;
      }
      function settle(c) { c.a = Math.min(c.a, c.pages.length - 1); }
      function dropEmpty() {
        const keep = m.cols.filter(c => c.pages.length);
        if (keep.length !== m.cols.length) { m.cols = keep; m.fr = equal(keep.length); }
        m.focus = O.clamp(m.focus, 0, m.cols.length - 1);
      }
      // Move a page to column `to`; `to` equal to the column count makes a new column on the right.
      function move(from, i, to) {
        const p = m.cols[from].pages[i];
        if (!p || to === from) return;
        m.cols[from].pages.splice(i, 1); settle(m.cols[from]);
        if (to >= m.cols.length) { m.cols.push({ pages: [p], a: 0 }); m.fr = equal(m.cols.length); }
        else if (to < 0) { m.cols.unshift({ pages: [p], a: 0 }); m.fr = equal(m.cols.length); }
        else { m.cols[to].pages.push(p); m.cols[to].a = m.cols[to].pages.length - 1; }
        dropEmpty();
        m.focus = m.cols.findIndex(c => c.pages.includes(p));
        render(); ctx.announce(`${p.title} moved to column ${m.focus + 1}`);
      }
      function moveLit(d) {
        const c = lit(), to = m.focus + d;
        if (to >= 0 && to < m.cols.length) return move(m.focus, c.a, to);
        if (c.pages.length > 1 && m.cols.length < 3) move(m.focus, c.a, d > 0 ? m.cols.length : -1);
      }
      function out(ci, i) {
        const p = m.cols[ci]?.pages[i];
        if (!p || shownKeys().length < 2) return;
        const before = snapshot();
        m.cols[ci].pages.splice(i, 1); settle(m.cols[ci]); dropEmpty();
        render();
        ctx.toast(`Took ${p.title} out of the split. It stays open in its own tab.`, { undo: restore(before) });
      }
      // Open beside column `ci`: a new column when one fits at 480 px, otherwise a tab in the neighbouring column.
      function openBeside(ci, key) {
        const p = pg(key), before = snapshot();
        if (m.cols.length < 2 || (m.cols.length < 3 && fitsAnother())) {
          m.cols.splice(ci + 1, 0, { pages: [p], a: 0 }); m.fr = equal(m.cols.length); m.focus = ci + 1; m.landing = false;
          render(); return ctx.announce(`${p.title} opened in a column of its own`);
        }
        const to = ci + 1 < m.cols.length ? ci + 1 : ci - 1, c = m.cols[to];
        c.pages.push(p); c.a = c.pages.length - 1; m.focus = to; m.landing = false;
        render();
        ctx.toast(`Opened ${p.title} as a tab beside ${c.pages[c.a - 1].title}. A third column would be narrower than ${MIN} px.`, { undo: restore(before) });
      }
      function pick(at, ci) {
        openM(O.pickItems(ctx, shownKeys()), { at, label: 'Open a page beside', onPick: it => {
          if (it.other) { m.cross = { sp: it.other.sp }; m.landing = false; return void ctx.go('15-splits', { variant: 'f', state: 'cross' }); }
          if (it.key) openBeside(ci, it.key);
        } });
      }
      function menu(btn, ci) {
        const c = m.cols[ci], p = active(c), G = geo(ctx.bounds().width), n = m.cols.length;
        const items = () => [
          { label: 'Open a page beside…', shortcut: '⌘\\', act: 'pick' },
          ...(ci > 0 ? [{ label: `Move “${p.title}” to the left column`, shortcut: '⌃⌥⇧←', act: 'left' }] : []),
          ...(ci < n - 1 ? [{ label: `Move “${p.title}” to the right column`, shortcut: '⌃⌥⇧→', act: 'right' }] : []),
          ...(c.pages.length > 1 && n < 3 && (n < 2 || fitsAnother()) ? [{ label: `Give “${p.title}” a column of its own`, act: 'own' }] : []),
          ...(n === 2 ? [{ label: 'Swap the columns', act: 'swap' }] : []),
          ...(n > 1 && !G.joined ? [{ label: 'Equal widths', shortcut: '⌃⌥=', act: 'equal' }, { label: 'Join into one column', act: 'join' }] : []),
          ...(G.joined ? [{ label: G.narrow ? `Side by side, each under ${MIN} px` : 'Side by side', act: 'sbs' }] : []),
          'separator',
          { label: 'Open a fresh copy in another space…', act: 'copy' },
          ...(shownKeys().length > 1 ? [{ label: `Take “${p.title}” out of the split`, act: 'out' }] : []),
        ];
        openM(items, { at: btn, label: `Column ${ci + 1}`, onPick: it => {
          if (it.act === 'pick') return void setTimeout(() => pick(btn, ci));
          if (it.act === 'left') return void move(ci, c.a, ci - 1);
          if (it.act === 'right') return void move(ci, c.a, ci + 1);
          if (it.act === 'own') return void move(ci, c.a, m.cols.length);
          if (it.act === 'swap') { m.cols.reverse(); m.fr.reverse(); m.focus = n - 1 - m.focus; return void render(); }
          if (it.act === 'equal') { m.fr = equal(n); return void render(); }
          if (it.act === 'join') { m.join = true; m.force = false; m.focus = ci; return void render(); }
          if (it.act === 'sbs') return void sideBySide();
          if (it.act === 'out') return void out(ci, c.a);
          if (it.act === 'copy') return void setTimeout(() => openM(O.copyItems(ctx), { at: btn, label: `Open a fresh copy of “${p.title}” in`, onPick: s => { m.cross = { sp: s.sp, page: p, copyOf: p.title }; ctx.go('15-splits', { variant: 'f', state: 'cross' }); } }));
        } });
      }
      function sideBySide() {
        m.join = false; m.force = geo(ctx.bounds().width).narrow;
        render();
        if (m.force) ctx.announce(`Side by side. Each column is under ${MIN} pixels at this width.`);
      }

      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act, ci = +b.dataset.c;
        if (act === 'putback') { O.home(ctx); m.cross = null; return ctx.go('15-splits', { variant: 'f', state: 'columns' }); }
        if (act === 'tab') { m.cols[ci].a = +b.dataset.i; m.focus = ci; return render(); }
        if (act === 'out') return out(ci, +b.dataset.i);
        if (act === 'menu') return menu(b, ci);
        if (act === 'pick') return pick(b, ci);
        if (act === 'unland') { m.landing = false; return render(); }
        if (act === 'sbs') return sideBySide();
        if (act === 'reload') { const c = m.cols[ci], p = c.pages[c.a]; R.reload(p); c.pages[c.a] = { ...p, lost: null }; return render(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dblclick', e => { if (e.target.closest('.os-div')) { m.fr = equal(m.cols.length); render(); ctx.announce('Equal widths'); } }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerdown', e => {
        const d = e.target.closest('.os-div');
        if (d) {
          const box = ctx.root.querySelector('.co'), panes = box.querySelectorAll('.os-pane'), i = +d.dataset.i;
          m.drag = true; box.classList.add('is-drag');
          return O.drag(e, d, box, (x, alt) => {
            const G = geo(m.width), left = PAD + G.px.slice(0, i).reduce((a, v) => a + v + GAP, 0), pair = G.px[i] + G.px[i + 1];
            let w = x - left - GAP / 2;
            if (!alt && m.cols.length === 2) w = O.snap(w, G.snaps, 16);
            w = O.clamp(Math.round(w), G.lo, pair - G.lo);
            const px = [...G.px]; px[i] = w; px[i + 1] = pair - w; m.fr = px.map(v => v / G.avail);
            panes[i].style.flexBasis = `${w}px`; panes[i + 1].style.flexBasis = `${pair - w}px`;
            box.querySelector('.os-ticks')?.remove(); box.querySelector('.os-read')?.remove();
            if (m.cols.length === 2) box.insertAdjacentHTML('beforeend', readout(geo(m.width)));
          }, () => { m.drag = false; render(); ctx.announce(`Column ${i + 1} is ${geo(m.width).px[i]} pixels`); });
        }
        const card = e.target.closest('.os-card[data-c]');
        if (card && !e.target.closest('[data-act], .os-note') && +card.dataset.c !== m.focus) focusCol(+card.dataset.c);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const d = e.target.closest('.os-div'); if (!d) return;
        const G = geo(m.width), i = +d.dataset.i, pair = G.px[i] + G.px[i + 1], now = G.px[i];
        let v = null;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const dir = e.key === 'ArrowRight' ? 1 : -1; v = e.shiftKey ? (dir > 0 ? G.snaps.find(s => s > now + 2) : [...G.snaps].reverse().find(s => s < now - 2)) ?? now : now + dir * 20; }
        else if (e.key === 'Home') v = G.lo; else if (e.key === 'End') v = pair - G.lo; else if (e.key === 'Enter') v = pair / 2;
        if (v == null) return;
        e.preventDefault();
        const w = O.clamp(Math.round(v), G.lo, pair - G.lo), px = [...G.px]; px[i] = w; px[i + 1] = pair - w; m.fr = px.map(x => x / G.avail);
        render(); ctx.root.querySelector(`.os-div[data-i="${i}"]`)?.focus(); ctx.announce(`Column ${i + 1} is ${w} pixels`);
      }, { signal: ctx.signal });
      // Drag a tab to another column, or onto the landing column for a column of its own.
      ctx.root.addEventListener('dragstart', e => {
        const t = e.target.closest('[data-act="tab"]'); if (!t) return;
        m.dragTab = { c: +t.dataset.c, i: +t.dataset.i };
        e.dataTransfer.setData('text/plain', t.textContent.trim()); e.dataTransfer.effectAllowed = 'move';
        requestAnimationFrame(render);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dragover', e => {
        if (!m.dragTab) return;
        const z = e.target.closest('.os-card[data-c], .co-ghost'); if (!z) return;
        e.preventDefault();
        ctx.root.querySelectorAll('.is-over').forEach(x => x !== z && x.classList.remove('is-over')); z.classList.add('is-over');
      }, { signal: ctx.signal });
      ctx.root.addEventListener('drop', e => {
        if (!m.dragTab) return;
        const z = e.target.closest('.os-card[data-c], .co-ghost'); if (!z) return;
        e.preventDefault();
        const { c, i } = m.dragTab; m.dragTab = null;
        if (z.matches('.co-ghost')) { if (m.cols.length < 3) move(c, i, m.cols.length); else render(); } else if (+z.dataset.c !== c) move(c, i, +z.dataset.c); else render();
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dragend', () => { if (m.dragTab) { m.dragTab = null; render(); } }, { signal: ctx.signal });
      const ro = new ResizeObserver(() => { if (Math.abs(ctx.bounds().width - m.width) > 1 && ctx.state !== 'cross') render(); });
      ro.observe(ctx.root); ctx.signal.addEventListener('abort', () => ro.disconnect());
      ctx.shell.address.onMove(() => ctx.state !== 'cross' && m.cols.length && ctx.shell.address.setText(active().url));

      return {
        setState(s) {
          menuH?.close(); menuH = null;
          if (s === 'cross') { O.enterCross(ctx, (m.cross ?? { sp: 'personal-lisbon' }).sp); return render(); }
          O.home(ctx); m.cross = null; preset(s); render();
          if (s === 'make') pick(ctx.root.querySelector('[data-act="pick"]'), 0);
          if (s === 'menu') menu(ctx.root.querySelector('.os-card[data-c="1"] [data-act="menu"]') ?? ctx.root.querySelector('[data-act="menu"]'), m.focus);
          if (s === 'three') { const c = m.cols[1]; ctx.toast(`Opened ${c.pages[1].title} as a tab beside ${c.pages[0].title}. A third column would be narrower than ${MIN} px.`, { undo: () => { c.pages.splice(1, 1); c.a = 0; render(); } }); }
          if (s === 'closed') { const p = O.page(ctx, 'persona'); ctx.toast(`Took ${p.title} out of the split. It stays open in its own tab.`, { undo: () => { m.cols.push({ pages: [p], a: 0 }); m.fr = equal(m.cols.length); render(); } }); }
          if (s === 'restored') ctx.toast(`Restored this Window and its columns, as you left them on ${ctx.data.lastSession.quit}. ${O.SAVE_LINE}`);
        },
        update: render,
        onKey(k) {
          if (ctx.state === 'cross') return false;
          if (k === 'Escape') { if (m.landing) { m.landing = false; render(); return true; } return false; }
          if (k === 'Meta+Backslash') { m.landing = m.cols.length < 2 || fitsAnother(); render(); pick(ctx.root.querySelector('[data-act="pick"]') ?? ctx.root.querySelector(`.os-card[data-c="${m.focus}"] [data-act="menu"]`), m.focus); return true; }
          if (k === 'Control+Alt+ArrowLeft') return focusCol(m.focus - 1);
          if (k === 'Control+Alt+ArrowRight') return focusCol(m.focus + 1);
          if (k === 'Control+Alt+Shift+ArrowLeft') { moveLit(-1); return true; }
          if (k === 'Control+Alt+Shift+ArrowRight') { moveLit(1); return true; }
          if (k === 'Control+Alt+Equal') { m.fr = equal(m.cols.length); render(); ctx.announce('Equal widths'); return true; }
          return false;
        },
        unmount() { ctx.shell.address.restoreText(); },
      };
    },
  });
})();
