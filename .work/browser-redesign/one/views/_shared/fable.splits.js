// 15 Splits · shared engine for Fable's three ports (A Edge drop, B Follow focus, C Layout deck).
// Round 1: 15-splits/{a-edge-drop,b-follow-focus,c-layout-deck}.html. The frame owns tabs, the address field and
// back/forward; this engine owns panes, widths, focus, dividers, the pane menu, cross-space refusal and the states.
// The focused pane's URL is mirrored into the frame's address field (ctx.shell.address.setText); tabs.activate is
// not used because it routes (core/REQUESTS.md R-10).
(() => {
  const { esc, icon, fav, kbd } = DuntonKit;
  const MIN_PANE = 380, GUT = 10, SNAPS = [1 / 3, 1 / 2, 2 / 3];
  const PRESETS = [
    { id: 'single', name: 'Single', cols: [100] }, { id: 'halves', name: 'Halves', cols: [50, 50] },
    { id: 'wide-left', name: 'Wide left', cols: [200 / 3, 100 / 3] }, { id: 'wide-right', name: 'Wide right', cols: [100 / 3, 200 / 3] },
    { id: 'thirds', name: 'Thirds', cols: [100 / 3, 100 / 3, 100 / 3] },
  ];
  const STATES = [
    { id: 'split', label: 'Split created · Figma | Persona' }, { id: 'single', label: 'Single View' }, { id: 'three', label: 'Three panes' },
    { id: 'thread', label: 'Thread beside its source', needsAI: 'answers' }, { id: 'cross-space', label: 'Cross-space comparison: refused kindly' },
    { id: 'promoted', label: 'Pane promoted' }, { id: 'closed', label: 'Pane closed, undo' }, { id: 'narrow', label: 'Narrow / reflow' },
    { id: 'restored', label: 'Restored after restart' },
  ];
  const splitGlyph = cols => `<span class="sp-glyph" aria-hidden="true">${cols.map(c => `<i style="flex:${c}"></i>`).join('')}</span>`;

  function mount(ctx, V) {
    const root = ctx.root;
    const M = { space: null, panes: [], w: [], focus: 0, preset: 'halves', adjusted: false, remember: false, forcedNarrow: false, undo: null, cross: null, notice: null, picker: false, drag: null };
    const viewsOf = spaceId => (ctx.data.views[spaceId] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
    const views = () => viewsOf(M.space);
    const mkPane = v => (v ? { v, key: `${v.site}|${v.url}` } : null);
    const filled = () => M.panes.filter(Boolean);
    const idxOf = v => M.panes.findIndex(p => p && p.key === `${v.site}|${v.url}`);
    const preset = () => PRESETS.find(p => p.id === M.preset);
    const equalize = () => { const n = M.panes.length; M.w = M.panes.map(() => 100 / n); M.adjusted = false; };
    const spaceOf = id => ctx.shell.spaces.list().find(s => s.id === id);
    const profileOf = s => ctx.data.profiles.find(p => p.id === s.profile);
    const short = p => DuntonKit.short(p);

    /* ---- model changes ---- */
    function setPanes(list, focus = 0) { M.panes = list.map(mkPane); M.focus = Math.min(focus, M.panes.length - 1); if (V === 'c') { M.preset = ({ 1: 'single', 2: 'halves', 3: 'thirds' })[M.panes.length] ?? 'halves'; M.w = preset().cols.slice(); M.adjusted = false; } else equalize(); }
    function openBeside(v, side = 'right') {
      if (M.panes.length >= 3 && idxOf(v) < 0) { ctx.toast('Three panes is the most one Window holds. Close a pane first.'); return; }
      const ex = idxOf(v); if (ex >= 0) M.panes.splice(ex, 1);
      const empty = M.panes.findIndex(p => !p);
      if (empty >= 0) { M.panes[empty] = mkPane(v); M.focus = empty; }
      else { const p = mkPane(v); if (side === 'left') M.panes.unshift(p); else M.panes.splice(M.focus + 1, 0, p); M.focus = M.panes.indexOf(p); if (V === 'c') { M.preset = ({ 1: 'single', 2: 'halves', 3: 'thirds' })[M.panes.length]; M.w = preset().cols.slice(); M.adjusted = false; } else equalize(); }
      draw(); mirror();
      ctx.toast(`${v.title} opened ${side === 'left' ? 'on the left' : 'beside'}. Same space, same Profile.`);
    }
    function splitNext() {
      const free = views().filter(v => idxOf(v) < 0);
      if (!free.length) { ctx.toast('Every View in this space is already in a pane.'); return; }
      const cur = M.panes[M.focus]?.v; const after = free.find(v => views().indexOf(v) > views().indexOf(cur)) ?? free[0];
      openBeside(after);
    }
    function closePane(i) {
      if (M.panes.length === 1) { ctx.toast('This is the only pane. Close the tab from the tab strip instead.'); return; }
      const before = { panes: M.panes.slice(), w: M.w.slice(), focus: M.focus, preset: M.preset };
      const gone = M.panes.splice(i, 1)[0]; M.w.splice(i, 1);
      if (V === 'c') { M.preset = ({ 1: 'single', 2: 'halves', 3: 'thirds' })[M.panes.length]; M.w = preset().cols.slice(); M.adjusted = false; } else equalize();
      M.focus = Math.min(M.focus, M.panes.length - 1); M.undo = before; draw(); mirror();
      const keep = M.panes[M.focus]?.v;
      ctx.toast(`${gone ? gone.v.title + ' left the split; its tab is still open.' : 'Empty pane removed.'}${keep ? ` ${keep.title} kept its scroll and history.` : ''}`, { undo: reopen });
    }
    function reopen() { if (!M.undo) return; Object.assign(M, M.undo); M.undo = null; draw(); mirror(); }
    function swap() {
      const n = M.panes.length; if (n < 2) { ctx.toast('Nothing to swap: one pane.'); return; }
      const i = M.focus, j = i === n - 1 ? i - 1 : i + 1; [M.panes[i], M.panes[j]] = [M.panes[j], M.panes[i]]; M.focus = j; draw(); mirror();
      ctx.toast('Panes swapped. Each pane kept its own page.');
    }
    function promote(i) { const keep = M.panes[i]; M.panes = [keep]; M.w = [100]; M.focus = 0; M.preset = 'single'; M.adjusted = false; draw(); mirror(); ctx.toast(`${keep.v.title} is the only View now, page as it was. The other tabs are still open.`); }
    function copyTo(i, spaceId) {
      const v = M.panes[i].v, s = spaceOf(spaceId), p = profileOf(s);
      const r = ctx.shell.spaces.activate(spaceId); if (!r) return;
      ctx.shell.tabs.open({ title: v.title, url: v.url, site: v.site });
      ctx.toast(`${v.title} opened fresh in ${s.name} on ${short(p)}${r.windowChanged ? ', in its own Window' : ''}. Your split stays in ${spaceOf(M.space)?.name ?? 'the other space'}.`);
    }
    function openCrossWindow() {
      const c = M.cross; if (!c) return; M.cross = null;
      const r = ctx.shell.spaces.activate(c.s.id);
      if (r) ctx.toast(`${c.v.title} is in ${c.s.name} on ${short(c.p)}${r.windowChanged ? "'s own Window" : ''}. Tile the two Windows to compare.`);
      else draw();
    }
    function setFrac(gi, frac, snap) {
      const total = ctx.bounds().width - 16 - GUT * (M.panes.length - 1);
      const pairPx = total * (M.w[gi] + M.w[gi + 1]) / 100;
      const min = Math.max(0.2, MIN_PANE / pairPx), max = 1 - min;
      let f = Math.min(max, Math.max(min, frac));
      if (snap) for (const s of SNAPS) if (Math.abs(f - s) < 0.025) f = s;
      const pair = M.w[gi] + M.w[gi + 1]; M.w[gi] = pair * f; M.w[gi + 1] = pair - M.w[gi];
      M.adjusted = V === 'c' ? M.w.some((w, k) => Math.abs(w - preset().cols[k]) > 0.5) : true;
      return f;
    }
    function nudge(d) {
      if (M.panes.length < 2) return;
      const last = M.focus === M.panes.length - 1, gi = last ? M.focus - 1 : M.focus;
      setFrac(gi, M.w[gi] / (M.w[gi] + M.w[gi + 1]) + 0.05 * (last ? -d : d), true); draw();
    }
    function applyPreset(id) {
      const pr = PRESETS.find(p => p.id === id), keep = filled(), dropped = keep.slice(pr.cols.length);
      M.preset = id; M.w = pr.cols.slice(); M.adjusted = false;
      M.panes = pr.cols.map((_, i) => keep[i] ?? null); M.focus = Math.min(M.focus, M.panes.length - 1);
      const empty = M.panes.findIndex(p => !p);
      if (dropped.length) ctx.toast(`${pr.name}. ${dropped.map(p => p.v.title).join(' and ')} left the layout; the tabs are still open.`);
      else if (empty >= 0) { M.focus = empty; ctx.toast(`${pr.name}. Pick a View for the empty pane, or press ⌘\\ for the next one.`); }
      draw(); mirror();
    }
    function mirror() { const v = M.panes[M.focus]?.v; if (v) ctx.shell.address.setText(v.url); else ctx.shell.address.restoreText(); }

    /* ---- menus (the frame's one menu) ---- */
    function splitMenu(at, slot) {
      const items = [];
      const free = views().filter(v => idxOf(v) < 0);
      const s = spaceOf(M.space), p = profileOf(s);
      items.push({ heading: `In ${s.name} · ${short(p)}` });
      free.forEach(v => items.push({ label: v.title, v, act: 'same', note: v.kind === 'thread' ? 'Thread' : undefined }));
      if (!free.length) items.push({ heading: 'Every View here is already in a pane' });
      ctx.shell.spaces.list().filter(x => x.id !== M.space).forEach(x => {
        const vs = viewsOf(x.id); if (!vs.length) return;
        items.push('separator', { heading: `${x.name} · ${short(profileOf(x))} · opens its own Window` });
        vs.slice(0, 2).forEach(v => items.push({ label: v.title, v, s: x, act: 'other' }));
      });
      ctx.openMenu(items, { at, label: 'Split with', onPick: it => {
        if (it.act === 'same') { if (slot != null && V === 'c') { M.panes[slot] = mkPane(it.v); M.focus = slot; draw(); mirror(); } else openBeside(it.v); }
        else if (it.act === 'other') { M.cross = { v: it.v, s: it.s, p: profileOf(it.s), slot }; draw(); }
      } });
    }
    function paneMenu(at, i) {
      const items = [
        { label: 'Split with…', shortcut: '⌘\\', act: 'split' },
        { label: 'Make this the only View here', note: 'the page stays as it is', act: 'only' },
        { label: 'Swap with the pane beside it', shortcut: '⌥⌘\\', act: 'swap', disabled: M.panes.length < 2 },
        { label: V === 'c' ? 'Change layout…' : 'Equal widths', shortcut: V === 'c' ? '⌃⌥\\' : (V === 'b' ? '⌃⌥=' : undefined), act: V === 'c' ? 'layout' : 'equal' },
        'separator', { heading: 'Open a copy in another space · fresh load, its own Profile' },
        ...ctx.shell.spaces.list().filter(x => x.id !== M.space).map(x => ({ label: `${x.name} · ${short(profileOf(x))}`, act: 'copy', space: x.id })),
        'separator', { label: 'Close this pane', act: 'close' },
      ];
      ctx.openMenu(items, { at, label: 'Pane', onPick: it => {
        if (it.act === 'split') return void setTimeout(() => splitMenu(at), 0);
        if (it.act === 'only') promote(i); else if (it.act === 'swap') { M.focus = i; swap(); } else if (it.act === 'equal') { equalize(); draw(); }
        else if (it.act === 'layout') { M.picker = true; draw(); } else if (it.act === 'copy') copyTo(i, it.space); else if (it.act === 'close') closePane(i);
      } });
    }

    /* ---- drawing ---- */
    let raf = 0;
    const draw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); };
    function collapsed() { const n = M.panes.length; return n > 1 && (M.forcedNarrow || (ctx.bounds().width - 16 - GUT * (n - 1)) / n < MIN_PANE); }
    function paneHeader(p, i, focused, n) {
      const v = p.v;
      const title = `${fav(v.site)}<span class="sp-title" data-heft="content">${esc(v.title)}</span>${v.kind === 'thread' ? `<span class="sp-kind" data-ai-feature="threads">${icon('thread', 14, 'Thread')}</span>` : ''}`;
      const btns = `<button type="button" class="dk-iconbtn" data-act="menu" data-i="${i}" aria-label="Pane menu" aria-haspopup="menu">${icon('more')}</button><button type="button" class="dk-iconbtn" data-act="close" data-i="${i}" aria-label="Close pane">${icon('close')}</button>`;
      if (V === 'c') return `<div class="sp-bar" data-i="${i}"><span class="sp-no" data-text="meta">${i + 1}</span>${title}${btns}</div>`;
      if (V === 'a') return `<div class="sp-bar" data-i="${i}" draggable="true" title="Drag onto an edge to move this pane">${title}${n === 1 ? `<button type="button" class="dk-btn dk-quiet" data-act="split" data-i="${i}" aria-haspopup="menu">Open beside ${kbd('⌘\\')}</button>` : ''}${btns}</div>`;
      return '';
    }
    function emptyPane(i, n) {
      const s = spaceOf(M.space), p = profileOf(s);
      const free = views().filter(v => idxOf(v) < 0);
      return `<div class="sp-empty"><h2>pick a View</h2><p>Pane ${i + 1} of ${n} in ${esc(s.name)} on ${esc(short(p))}. Only Views from this space can sit here.</p><div class="sp-pick" role="list" data-choice-set>${free.map((v, k) => `<button type="button" role="listitem" data-act="pick" data-i="${i}" data-k="${k}">${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></button>`).join('')}</div><button type="button" class="dk-link" data-act="split" data-i="${i}">A View from another space…</button></div>`;
    }
    function crossCard() {
      const c = M.cross; if (!c) return '';
      const s = spaceOf(M.space), p = profileOf(s);
      return `<div class="sp-cross" role="status"><p>A Window holds one space, so <b data-heft="content">${esc(c.v.title)}</b> cannot join this split. This Window is <b data-heft="content">${esc(s.name)}</b> on ${esc(short(p))}; that View lives in <b data-heft="content">${esc(c.s.name)}</b> on ${esc(short(c.p))}.</p><p>Safe option: open it in its own Window and tile the two.</p><div class="sp-cross-acts"><button type="button" class="dk-btn dk-primary" data-act="cross-open">Open its Window</button><button type="button" class="dk-btn dk-quiet" data-act="cross-no">Not now</button></div></div>`;
    }
    function noticeCard() {
      if (!M.notice) return '';
      return `<div class="sp-notice" role="status"><p>${M.notice}</p><div class="sp-cross-acts"><button type="button" class="dk-btn" data-act="restore-add">Put Onfido back in the split</button><button type="button" class="dk-btn dk-quiet" data-act="notice-ok">Fine as it is</button></div></div>`;
    }
    function picker() {
      if (V !== 'c' || !M.picker) return '';
      const s = spaceOf(M.space), p = profileOf(s);
      return `<div class="sp-picker" role="group" aria-label="Layout"><div class="sp-picker-hd"><b>Layout</b><span data-text="meta">this Window · <span data-heft="content">${esc(s.name)}</span> · ${esc(short(p))}</span></div>
        <div class="sp-presets" role="radiogroup" aria-label="Arrangement" data-choice-set>${PRESETS.map((pr, k) => `<button type="button" role="radio" aria-checked="${pr.id === M.preset}" data-act="preset" data-preset="${pr.id}">${splitGlyph(pr.cols)}<span>${esc(pr.name)}</span>${kbd(String(k + 1))}</button>`).join('')}</div>
        <div class="sp-remember"><button type="button" class="dk-switch" role="switch" aria-checked="${M.remember}" data-act="remember" aria-labelledby="sp-rem-${ctx.view.variant}"></button><span><span id="sp-rem-${ctx.view.variant}">Remember this layout for ${esc(s.name)} on this Mac</span><small data-text="meta">Never written to the Project. Off: the layout lives with this Window.</small></span></div>
        <div class="sp-picker-ft" data-text="meta">${kbd('1')}–${kbd('5')} arrangement · ${kbd('esc')} close</div></div>`;
    }
    function topLine(n, col) {
      if (V === 'c') {
        const pr = preset();
        return `<div class="sp-top">${col ? `<div class="dk-seg" role="radiogroup" aria-label="Panes, one at a time">${M.panes.map((p, i) => `<button type="button" role="radio" aria-checked="${i === M.focus}" data-act="show" data-i="${i}">${p ? fav(p.v.site) + `<span data-heft="content">${esc(p.v.title)}</span>` : `<span>Empty pane</span>`}</button>`).join('')}</div><span class="sp-status" data-text="meta">${esc(pr.name)} paused: not enough room. Back side by side when the window is wider.</span>` : `<span class="sp-status" data-text="meta">${M.remember ? `Remembered for ${esc(spaceOf(M.space).name)} on this Mac` : 'Layout lives with this Window'}</span>`}<button type="button" class="dk-btn" data-act="layout" aria-haspopup="true" aria-expanded="${M.picker}">${splitGlyph(M.w)}<span>${esc(pr.name)}${M.adjusted ? ' · adjusted' : ''}</span>${kbd('⌃⌥\\')}</button></div>`;
      }
      if (col && V === 'a') return `<div class="sp-top"><div class="dk-seg" role="radiogroup" aria-label="Panes, one at a time">${M.panes.map((p, i) => `<button type="button" role="radio" aria-checked="${i === M.focus}" data-act="show" data-i="${i}">${fav(p.v.site)}<span data-heft="content">${esc(p.v.title)}</span></button>`).join('')}</div><span class="sp-status" data-text="meta">Not enough room for ${n} side by side. They come back when the window is wider.</span><button type="button" class="dk-btn dk-quiet" data-act="only">Keep only this one</button></div>`;
      return '';
    }
    function navLine(n, col, template) {
      if (V !== 'b') return '';
      const cols = M.panes.map((p, i) => {
        const focused = i === M.focus;
        if (focused) return `<div class="sp-col" data-col="${i}">${col ? `<div class="dk-seg" role="radiogroup" aria-label="Panes, one at a time">${M.panes.map((q, k) => `<button type="button" role="radio" aria-checked="${k === M.focus}" data-act="show" data-i="${k}">${fav(q.v.site)}<span data-heft="content">${esc(q.v.title)}</span></button>`).join('')}</div>` : `${fav(p.v.site)}<span class="sp-title" data-heft="content">${esc(p.v.title)}</span>`}${p.v.kind === 'thread' ? `<span class="sp-kind" data-ai-feature="threads">${icon('thread', 14, 'Thread')}</span>` : ''}<button type="button" class="dk-iconbtn" data-act="menu" data-i="${i}" aria-label="Pane menu" aria-haspopup="menu">${icon('more')}</button><button type="button" class="dk-iconbtn" data-act="close" data-i="${i}" aria-label="Close pane">${icon('close')}</button></div>`;
        return `<div class="sp-col" data-col="${i}"><button type="button" class="sp-ttl" data-act="focus" data-i="${i}" title="Focus this pane: address, back and forward move here">${fav(p.v.site)}<span data-heft="content">${esc(p.v.title)}</span></button></div>`;
      });
      const html = col ? cols[M.focus] : cols.flatMap((h, i) => i < n - 1 ? [h, '<div></div>'] : [h]).join('');
      return `<div class="sp-nav" role="toolbar" aria-label="Panes"><div class="sp-navcols" style="grid-template-columns:${template}"><div class="sp-focusbg"></div>${html}</div></div>`;
    }
    function render() {
      const n = M.panes.length, col = collapsed();
      const template = col ? '1fr' : M.w.map(w => `${w}fr`).join(` ${GUT}px `);
      const wrap = root.querySelector('.sp') ?? (() => { const d = document.createElement('div'); d.className = 'sp'; root.append(d); return d; })();
      wrap.dataset.collapsed = col ? '' : undefined; if (!col) delete wrap.dataset.collapsed;
      let panesEl = wrap.querySelector('.sp-panes');
      const top = wrap.querySelector('.sp-head') ?? (() => { const d = document.createElement('div'); d.className = 'sp-head'; wrap.append(d); return d; })();
      top.innerHTML = topLine(n, col) + noticeCard() + crossCard();
      if (!panesEl) { panesEl = document.createElement('div'); panesEl.className = 'sp-panes'; wrap.append(panesEl); }
      const have = new Map([...panesEl.querySelectorAll('.sp-pane')].map(el => [el.dataset.key, el]));
      const frag = document.createDocumentFragment();
      M.panes.forEach((p, i) => {
        const key = p ? p.key : `empty${i}`;
        let el = have.get(key);
        if (!el) { el = document.createElement('section'); el.className = 'sp-pane'; el.dataset.key = key; if (p) { const body = document.createElement('div'); body.className = 'sp-body'; body.append(ctx.contentRegion('web-page', { site: p.v.site, title: p.v.title, url: p.v.url })); el.append(document.createElement('div'), body); el.firstChild.className = 'sp-hd'; } }
        have.delete(key);
        const focused = i === M.focus;
        el.dataset.i = i; el.classList.toggle('is-empty', !p); el.setAttribute('aria-current', focused ? 'true' : 'false');
        el.setAttribute('aria-label', p ? `Pane ${i + 1} of ${n}: ${p.v.title}${focused ? ' (focused)' : ''}` : `Pane ${i + 1} of ${n}: empty`);
        el.hidden = col && !focused;
        if (p) el.querySelector('.sp-hd').innerHTML = paneHeader(p, i, focused, n); else el.innerHTML = emptyPane(i, n);
        frag.append(el);
        if (i < n - 1 && !col) {
          const g = document.createElement('div'); g.className = 'sp-gut'; g.tabIndex = 0; g.dataset.gut = i;
          g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical');
          const frac = M.w[i] / (M.w[i] + M.w[i + 1]);
          g.setAttribute('aria-valuenow', Math.round(frac * 100)); g.setAttribute('aria-valuemin', 20); g.setAttribute('aria-valuemax', 80);
          g.setAttribute('aria-label', `Divider after pane ${i + 1}. Arrow keys resize, Shift jumps between thirds and half, Enter resets.`);
          g.innerHTML = `<span class="sp-ratio" data-text="meta">${Math.round(frac * 100)} · ${100 - Math.round(frac * 100)}</span>`;
          frag.append(g);
        }
      });
      have.forEach(el => el.remove());
      panesEl.replaceChildren(frag);
      panesEl.style.gridTemplateColumns = template;
      let nav = wrap.querySelector('.sp-navwrap'); if (!nav) { nav = document.createElement('div'); nav.className = 'sp-navwrap'; wrap.append(nav); }
      nav.innerHTML = navLine(n, col, template);
      if (V === 'b') { const c = nav.querySelector(`.sp-col[data-col="${M.focus}"]`), bg = nav.querySelector('.sp-focusbg'), g = nav.querySelector('.sp-navcols'); if (c && bg && g) { const r = c.getBoundingClientRect(), b = g.getBoundingClientRect(); bg.style.left = `${r.left - b.left + 2}px`; bg.style.width = `${r.width - 4}px`; } }
      let pk = wrap.querySelector('.sp-pickerwrap'); if (!pk) { pk = document.createElement('div'); pk.className = 'sp-pickerwrap'; wrap.append(pk); }
      pk.innerHTML = picker();
    }

    /* ---- events ---- */
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const a = b.dataset.act, i = Number(b.dataset.i);
      if (a === 'menu') return paneMenu(b, i);
      if (a === 'close') return closePane(i);
      if (a === 'split') return splitMenu(b, Number.isFinite(i) ? i : undefined);
      if (a === 'focus' || a === 'show') { M.focus = i; draw(); mirror(); return; }
      if (a === 'only') return promote(M.focus);
      if (a === 'pick') { const v = views().filter(x => idxOf(x) < 0)[Number(b.dataset.k)]; if (v) { M.panes[i] = mkPane(v); M.focus = i; draw(); mirror(); ctx.toast(`${v.title} opened in pane ${i + 1}.`); } return; }
      if (a === 'cross-open') return openCrossWindow();
      if (a === 'cross-no') { M.cross = null; draw(); return; }
      if (a === 'restore-add') { M.notice = null; const v = views().find(x => x.site === 'onfido'); if (v) openBeside(v); else draw(); return; }
      if (a === 'notice-ok') { M.notice = null; draw(); return; }
      if (a === 'layout') { M.picker = !M.picker; draw(); return; }
      if (a === 'preset') return applyPreset(b.dataset.preset);
      if (a === 'remember') { M.remember = !M.remember; draw(); ctx.toast(M.remember ? `Layout remembered for ${spaceOf(M.space).name} on this Mac. Nothing was written to the Project.` : 'Layout no longer remembered. This Window keeps it until it closes.'); }
    }, { signal: ctx.signal });
    root.addEventListener('mousedown', e => {
      const pane = e.target.closest('.sp-pane'); if (!pane || e.target.closest('[data-act]')) return;
      const i = Number(pane.dataset.i); if (i !== M.focus) { M.focus = i; draw(); mirror(); }
    }, { signal: ctx.signal });
    // dividers: pointer with snaps, keyboard with steps and jumps
    root.addEventListener('pointerdown', e => {
      const g = e.target.closest('.sp-gut'); if (!g) return; e.preventDefault();
      const gi = Number(g.dataset.gut), panesEl = root.querySelector('.sp-panes'); g.dataset.active = ''; g.setPointerCapture(e.pointerId);
      const move = ev => {
        const total = panesEl.clientWidth - GUT * (M.panes.length - 1); let left = panesEl.getBoundingClientRect().left;
        for (let k = 0; k < gi; k++) left += total * M.w[k] / 100 + GUT;
        const f = setFrac(gi, (ev.clientX - left) / (total * (M.w[gi] + M.w[gi + 1]) / 100), !ev.altKey);
        const t = M.w.map(w => `${w}fr`).join(` ${GUT}px `); panesEl.style.gridTemplateColumns = t; const nav = root.querySelector('.sp-navcols'); if (nav) nav.style.gridTemplateColumns = t;
        g.querySelector('.sp-ratio').textContent = `${Math.round(f * 100)} · ${100 - Math.round(f * 100)}`; g.setAttribute('aria-valuenow', Math.round(f * 100));
      };
      const up = () => { delete g.dataset.active; g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); draw(); };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', up);
    }, { signal: ctx.signal });
    root.addEventListener('dblclick', e => { const g = e.target.closest('.sp-gut'); if (!g) return; if (V === 'c') { M.w = preset().cols.slice(); M.adjusted = false; } else equalize(); draw(); }, { signal: ctx.signal });
    root.addEventListener('keydown', e => {
      const g = e.target.closest('.sp-gut');
      if (g) {
        const gi = Number(g.dataset.gut), f0 = M.w[gi] / (M.w[gi] + M.w[gi + 1]); let f = null;
        if (e.key === 'ArrowLeft') f = e.shiftKey ? [...SNAPS].reverse().find(s => s < f0 - 0.01) ?? SNAPS[0] : f0 - 0.05;
        else if (e.key === 'ArrowRight') f = e.shiftKey ? SNAPS.find(s => s > f0 + 0.01) ?? SNAPS[2] : f0 + 0.05;
        else if (e.key === 'Enter' || e.key === ' ') f = 0.5; else if (e.key === 'Home') f = SNAPS[0]; else if (e.key === 'End') f = SNAPS[2];
        if (f === null) return; e.preventDefault(); e.stopPropagation(); setFrac(gi, f, false); render(); root.querySelector(`[data-gut="${gi}"]`)?.focus(); return;
      }
      if (V === 'c' && M.picker && /^[1-5]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target instanceof HTMLSelectElement)) { e.preventDefault(); e.stopPropagation(); applyPreset(PRESETS[Number(e.key) - 1].id); }
    }, { signal: ctx.signal });
    // A: drag a pane's bar onto an edge (move) or onto another pane (swap)
    if (V === 'a') {
      const zones = x => {
        const pe = root.querySelector('.sp-panes'), r = pe.getBoundingClientRect(), rel = (x - r.left) / r.width;
        if (rel < 0.18) return { kind: 'left', left: 0, width: r.width / 2, label: 'Move to the left edge' };
        if (rel > 0.82) return { kind: 'right', left: r.width / 2, width: r.width / 2, label: 'Move to the right edge' };
        for (const p of pe.querySelectorAll('.sp-pane')) { const pr = p.getBoundingClientRect(); if (x >= pr.left && x <= pr.right) return { kind: 'swap', i: Number(p.dataset.i), left: pr.left - r.left, width: pr.width, label: `Swap with ${M.panes[Number(p.dataset.i)]?.v.title ?? 'this pane'}` }; }
        return null;
      };
      root.addEventListener('dragstart', e => { const bar = e.target.closest('.sp-bar'); if (!bar) return; M.drag = Number(bar.dataset.i); e.dataTransfer.setData('text/plain', String(M.drag)); e.dataTransfer.effectAllowed = 'move'; }, { signal: ctx.signal });
      root.addEventListener('dragover', e => {
        if (M.drag === null) return; e.preventDefault(); const z = zones(e.clientX); const pe = root.querySelector('.sp-panes');
        let d = pe.querySelector('.sp-drop'); if (!d) { d = document.createElement('div'); d.className = 'sp-drop'; d.setAttribute('aria-hidden', 'true'); pe.append(d); }
        d.innerHTML = z ? `<div class="sp-zone" style="left:${z.left}px;width:${z.width}px"><span>${esc(z.label)}</span></div>` : '';
      }, { signal: ctx.signal });
      root.addEventListener('dragend', () => { M.drag = null; root.querySelector('.sp-drop')?.remove(); }, { signal: ctx.signal });
      root.addEventListener('drop', e => {
        e.preventDefault(); const z = zones(e.clientX), from = M.drag; M.drag = null; root.querySelector('.sp-drop')?.remove(); if (!z || from === null) return;
        const p = M.panes[from];
        if (z.kind === 'swap' && z.i !== from) { [M.panes[from], M.panes[z.i]] = [M.panes[z.i], M.panes[from]]; M.focus = z.i; }
        else if (z.kind !== 'swap') { M.panes.splice(from, 1); if (z.kind === 'left') M.panes.unshift(p); else M.panes.push(p); M.focus = M.panes.indexOf(p); }
        draw(); mirror();
      }, { signal: ctx.signal });
    }
    const ro = new ResizeObserver(() => draw()); ro.observe(root);
    ctx.signal.addEventListener('abort', () => { ro.disconnect(); cancelAnimationFrame(raf); });

    /* ---- states ---- */
    function base(sites, focus = 0) {
      if (ctx.shell.spaces.current() !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
      M.space = ctx.shell.spaces.current();
      const vs = views(); setPanes(sites.map(s => vs.find(v => v.site === s)).filter(Boolean), focus);
      M.forcedNarrow = false; M.undo = null; M.cross = null; M.notice = null; M.picker = false; M.remember = false;
    }
    function setState(id) {
      switch (id) {
        case 'single': base(['figma']); break;
        case 'three': base(['figma', 'persona', 'onfido'], 1); break;
        case 'thread': base(['onfido', 'claude'], 1); M.w = [55, 45]; break;
        case 'cross-space': { base(['figma', 'persona']); const s = spaceOf('personal-lisbon'); const v = viewsOf('personal-lisbon')[0]; if (s && v) M.cross = { v, s, p: profileOf(s), slot: 1 }; if (V === 'c') M.picker = true; break; }
        case 'promoted': base(['persona']); render(); ctx.toast('Pricing · Persona is the only View now, page as it was. The other tabs are still open.'); mirror(); return;
        case 'closed': base(['figma', 'persona']); render(); closePane(1); return;
        case 'narrow': base(['figma', 'persona']); M.forcedNarrow = true; break;
        case 'restored': base(['figma', 'persona']); M.notice = `<b>Restored from last night</b> (${esc(ctx.data.lastSession.quit)}): Figma and Persona side by side, in <span data-heft="content">Halden onboarding</span> on Studio, as before. The third pane, Onfido, did not come back: its page state was lost in the quit. Its tab is open as a fresh load, in this same space.`; break;
        default: base(['figma', 'persona'], V === 'b' ? 1 : 0);
      }
      render(); mirror();
    }
    function update() {
      if (ctx.shell.spaces.current() !== M.space) { M.space = ctx.shell.spaces.current(); const vs = views(); setPanes(vs.slice(0, 1)); M.cross = null; M.notice = null; }
      else M.panes = M.panes.map(p => (p && p.v.kind === 'thread' && !ctx.ai.on('threads') ? null : p)).filter((p, i, a) => p || a.length === 1);
      if (!M.panes.length) { const vs = views(); setPanes(vs.slice(0, 1)); }
      render(); mirror();
    }
    function onKey(c) {
      if (c === 'Escape') { if (M.picker || M.cross) { M.picker = false; M.cross = null; draw(); return true; } return false; }
      if (c === 'Meta+Backslash') { splitNext(); return true; }
      if (c === 'Alt+Meta+Backslash') { swap(); return true; }
      if (c === 'Control+Alt+ArrowLeft' || c === 'Control+Alt+ArrowRight') { const n = M.panes.length; M.focus = (M.focus + (c.endsWith('Right') ? 1 : n - 1)) % n; draw(); mirror(); return true; }
      if (c === 'Shift+Meta+T') { if (M.undo) { reopen(); return true; } return false; }
      if (V === 'b' && (c === 'Control+Alt+Shift+ArrowLeft' || c === 'Control+Alt+Shift+ArrowRight')) { nudge(c.endsWith('Right') ? 1 : -1); return true; }
      if (V === 'b' && c === 'Control+Alt+Equal') { equalize(); draw(); return true; }
      if (V === 'c' && c === 'Control+Alt+Backslash') { M.picker = !M.picker; draw(); return true; }
      return false;
    }
    return { setState, update, onKey, unmount() { ctx.shell.address.restoreText(); } };
  }

  const KEYS = ['Escape', 'Meta+Backslash', 'Alt+Meta+Backslash', 'Control+Alt+ArrowLeft', 'Control+Alt+ArrowRight', 'Shift+Meta+T'];
  window.FableSplits = {
    STATES, KEYS,
    register(variant, name, familiar, extraKeys = []) {
      Dunton.view({ id: '15-splits', variant, name, familiar, slot: 'page', states: STATES, quietState: 'split', taskState: 'split', keys: [...KEYS, ...extraKeys], mount: ctx => mount(ctx, variant) });
    },
  };
})();
