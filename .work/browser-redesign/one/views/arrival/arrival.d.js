// Arrival · D "One card" (Opus): 00-first-run, 01-default-browser, 08-shape, 42-profile-import.
// Design: views/arrival/NOTES-opus.md. One mechanism: a small card under the right end of the toolbar asks one thing at a
// time, already answered with the calm default. Its rows are Settings rows, its footer names their home in Settings and
// the value's source. A task's rows change in place (choice → progress → result). Settings › Shape (08) is the same rows
// at home. An unanswered question leaves when the person starts browsing; a task stays until "Done".
(() => {
  const { esc, icon } = DuntonKit;
  const fmt = n => Number(n).toLocaleString('en-GB');
  const short = p => DuntonKit.short(p);
  const C = s => `<span data-heft="content">${esc(s)}</span>`; // the person's own names (strings from DuntonData)
  const profileOf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);

  // ── shared card ──
  const btn = (act, label, { primary = false, aria = '', k = act } = {}) =>
    `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" data-k="${k}"${aria ? ` aria-label="${esc(aria)}"` : ''}>${esc(label)}</button>`;
  const link = (act, label) => `<button type="button" class="dk-link" data-act="${act}" data-k="${act}">${esc(label)}</button>`;
  function card({ key, title, meta = '', body = '', home = '', buttons = '', compact = false }) {
    return `<section class="ar-card${compact ? ' ar-compact' : ''}" role="region" aria-labelledby="ar-t-${key}" data-f6-region>
      <header class="ar-head"><h2 id="ar-t-${key}" tabindex="-1">${title}</h2>${meta ? `<span class="ar-meta" data-text="meta">${meta}</span>` : ''}</header>
      ${body ? `<div class="ar-body">${body}</div>` : ''}
      <footer class="ar-foot">${home ? `<span class="ar-home" data-text="meta">${home}</span>` : ''}<span class="ar-btns">${buttons}</span></footer></section>`;
  }
  // one decision: a radio group with roving focus (arrows move and apply, like the platform's radio groups)
  const radios = (label, opts, checked) => `<div role="radiogroup" aria-label="${esc(label)}" data-choice-set>${opts.map(o =>
    `<button type="button" role="radio" class="ar-radio${o.cls ? ` ${o.cls}` : ''}" aria-checked="${o.id === checked}" tabindex="${o.id === checked ? 0 : -1}" data-pick="${o.id}" data-k="pick:${o.id}"${o.attrs ?? ''}>${o.html}</button>`).join('')}</div>`;

  // Redraw without losing focus or the persistent elements (the Shape question place, a system sheet).
  function painter(ctx, html, parts = {}) {
    const k = ctx.root.contains(document.activeElement) ? document.activeElement.closest('[data-k]')?.dataset.k : null;
    ctx.root.innerHTML = html;
    for (const [name, el] of Object.entries(parts)) { const hole = ctx.root.querySelector(`[data-part="${name}"]`); if (hole && el) hole.replaceWith(el); }
    if (k) ctx.root.querySelector(`[data-k="${CSS.escape(k)}"]`)?.focus();
  }
  function roving(ctx) {
    ctx.root.addEventListener('keydown', e => {
      const r = e.target.closest?.('[role=radio]'); const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!r || !d) return;
      const all = [...r.closest('[role=radiogroup]').querySelectorAll('[role=radio]')];
      e.preventDefault(); e.stopPropagation();
      const next = all[(all.indexOf(r) + d + all.length) % all.length];
      next.focus(); next.click();
    }, { signal: ctx.signal });
  }
  const focusIn = ctx => document.activeElement && ctx.root.contains(document.activeElement);

  // ── Answers (00): the first-run question about a model (ADR-0034 §12) ──
  // UX build 4 (founder, 2026-10-31: "Projects are subtle, never a mode"): first run never asks about Projects. A space
  // with no Project is a plain browser; "Make this a Project…" starts one. So the one question left is Answers.
  const SHAPES = [
    { id: 'off', label: 'Off', note: 'Nothing reads your pages and nothing replies.', answers: false },
    { id: 'answers', label: 'Answers', note: 'A model replies when you ask. It never acts on its own.', answers: true },
  ];
  const shapeNow = ctx => (ctx.settings.get('ai.answers') ? 'answers' : 'off');
  const shapeOpt = s => ({ id: s.id, cls: 'ar-opt', attrs: ` aria-label="${esc(s.label)}" aria-describedby="ar-n-${s.id}"`,
    html: `<span class="ar-opt-l">${esc(s.label)}</span><span class="ar-opt-n" id="ar-n-${s.id}">${esc(s.note)}</span>` });
  // Picking applies at once. Only rows whose value changes are written; Undo puts each one back exactly.
  function applyShape(ctx, id) {
    const s = SHAPES.find(x => x.id === id);
    const want = [['ai.answers', s.answers], ['ai.acts', false]];
    const prev = [];
    for (const [row, v] of want) if (ctx.settings.get(row) !== v) prev.push([row, ctx.settings.set(row, v, { scope: 'profile', silent: true })]);
    if (!prev.length) return;
    ctx.toast(`Answers ${s.answers ? 'on' : 'off'} for ${short(ctx.profile)}`, { undo: () => { for (const [row, old] of prev.reverse()) ctx.settings.set(row, old, { scope: 'profile', silent: true }); } });
    ctx.announce(`Answers ${s.answers ? 'on' : 'off'}.`);
  }

  // ── Frame pictures (00): drawn schematics, one radio each ──
  const LAYOUT_PICS = {
    strip: '<i class="pf-tabs"></i><i class="pf-bar"></i>', vtabs: '<i class="pf-bar"></i><i class="pf-side"></i>',
    onerow: '<i class="pf-row"></i>', sidebar: '<i class="pf-side pf-full"></i>',
  };

  // ── Import (00 and 42) ──
  const TYPES = [
    { id: 'bookmarks', label: 'Bookmarks', group: 'everyday', count: n => fmt(n) },
    { id: 'history', label: 'History', group: 'everyday', count: n => `${fmt(n)} pages` },
    { id: 'tabs', label: 'Open tabs', group: 'private', count: n => `${n} tabs` },
    { id: 'passwords', label: 'Saved passwords', group: 'private', count: n => `${n} sites` },
    { id: 'extensions', label: 'Extensions', group: 'private', count: n => `${n}` },
  ];
  const srcText = src => (src.profile === 'Default' ? src.browser : `${src.browser} · ${src.profile}`);
  const srcHtml = src => (src.profile === 'Default' ? C(src.browser) : `${C(src.browser)} · ${C(src.profile)}`);
  const confirmText = (t, src, dest, n) => ({
    tabs: { title: 'Add open tabs?', text: `The ${n} tabs open in ${srcText(src)} will open again in ${dest}, each on the page you left.`, ok: 'Add tabs' },
    passwords: { title: 'Add saved passwords?', text: `Passwords for ${n} sites will be copied from ${srcText(src)} into ${dest}. Anyone who uses ${dest} on this Mac can sign in with them. macOS will ask you to allow it.`, ok: 'Add passwords' },
    extensions: { title: `Add ${n} extensions?`, text: `Dunton installs them fresh. They can read the sites you visit, as they did in ${src.browser}.`, ok: 'Add extensions' },
  })[t];
  const freshImport = (dest, src = 0) => ({ src, dest, sel: { bookmarks: true, history: true }, status: {}, confirm: null, folded: false, sheet: null, timers: [] });
  const resultOf = (ctx, t) => ctx.data.firstRun.results.find(r => r.type === t);
  // A type's outcome in this prototype: the fixture's results; Open tabs fail while Chrome holds them (retry works);
  // passwords fail when the person denies macOS access.
  function outcome(ctx, I, t, retry) {
    if (t === 'tabs' && !retry) return { s: 'failed', text: `Not brought over. ${ctx.data.firstRun.sources[I.src].browser} is open, so its tabs are locked. Quit it, then try again.` };
    if (t === 'passwords' && I.denied && !retry) return { s: 'failed', text: 'Not brought over. macOS didn’t allow access.' };
    const r = resultOf(ctx, t), n = ctx.data.firstRun.sources[I.src].counts[t];
    if (r && I.src === 0) return { s: r.outcome === 'partial' ? 'partial' : 'done', text: r.text, content: true };
    return { s: 'done', text: `${fmt(n)} ${TYPES.find(x => x.id === t).label.toLowerCase()} brought over` };
  }
  const chosen = (ctx, I) => TYPES.filter(t => I.sel[t.id] && ctx.data.firstRun.sources[I.src].counts[t.id] > 0);

  function itemRows(ctx, I) {
    return `<ul class="ar-items">${chosen(ctx, I).map(t => {
      const st = I.status[t.id] ?? { s: 'waiting' };
      const word = { waiting: 'Waiting', copying: 'Copying…', 'not-started': 'Not started', kept: 'Stopped. Kept what was copied.' }[st.s];
      const mark = st.s === 'done' || st.s === 'partial' ? icon('check', 16) : st.s === 'failed' ? `<span class="ar-fail">${icon('warning', 16)}</span>` : '<span class="ar-dot" aria-hidden="true"></span>';
      const text = word ?? (st.content ? C(st.text) : esc(st.text));
      const retry = st.s === 'failed' ? btn(`retry:${t.id}`, 'Try again', { aria: `Try ${t.label} again`, k: `retry:${t.id}` }) : '';
      return `<li class="ar-item ar-${st.s}">${mark}<span class="ar-item-l">${esc(t.label)}</span><span class="ar-item-s" data-text="meta">${text}</span>${retry}</li>`;
    }).join('')}</ul>`;
  }

  function importCard(ctx, I, step, firstRun) {
    const src = ctx.data.firstRun.sources[I.src], dest = profileOf(ctx, I.dest), dn = dest.name;
    const home = link('home-import', 'Settings › Profiles');
    const n = firstRun ? 2 : 3, at = s => `Step ${s - (firstRun ? 1 : 0)} of ${n}`;
    const fromTo = `<p class="ar-line">From ${srcHtml(src)} into ${C(dn)}</p>`;
    if (I.folded && (step === 'running' || step === 'results')) {
      const done = chosen(ctx, I).filter(t => ['done', 'partial'].includes(I.status[t.id]?.s)).length, failed = chosen(ctx, I).filter(t => I.status[t.id]?.s === 'failed').length;
      const title = step === 'running' ? `Bringing over into ${esc(dn)} · ${done} of ${chosen(ctx, I).length} done` : `Brought over ${done} of ${chosen(ctx, I).length}${failed ? ` · ${failed} didn’t work` : ''}`;
      return card({ key: 'imp', title, compact: true, buttons: btn('unfold', 'Show', { aria: 'Show the import' }) });
    }
    if (step === 'from') {
      const list = ctx.data.firstRun.sources.map((s, i) => ({ id: String(i), cls: 'ar-src', html: `<span class="ar-opt-l">${srcHtml(s)}</span>` }));
      return card({ key: 'imp', title: 'Import from another browser', meta: at(1),
        body: `<p class="ar-label">From</p>${radios('From', list, String(I.src))}
          <p class="ar-into">Into <button type="button" class="dk-btn dk-quiet ar-pop" data-act="into" data-k="into" aria-haspopup="menu" aria-label="Into: ${esc(dn)}">${DuntonKit.mark(dest, 16)}${C(dn)}${icon('chevron', 14)}</button></p>
          <p class="ar-note">Dunton can read Chrome, Safari, Arc, Firefox, Edge and Brave.</p>`,
        home, buttons: btn('cancel', 'Cancel') + btn('next', 'Next', { primary: true }) });
    }
    if (step === 'nothing') {
      return card({ key: 'imp', compact: true, title: `${esc(src.browser)} has nothing Dunton can read`,
        body: `<p>macOS keeps ${esc(src.browser)}’s bookmarks and history private from other apps.</p>`, buttons: btn('back-from', 'Back') + btn('close', 'Close', { primary: true }) });
    }
    if (step === 'confirm') {
      const t = I.confirm, c = confirmText(t, src, dn, src.counts[t]);
      return card({ key: 'imp', title: esc(c.title), meta: at(2), body: `<p>${esc(c.text)}</p>`, buttons: btn('no-add', 'Don’t add') + btn('add', c.ok, { primary: true }) });
    }
    if (step === 'what') {
      const managed = dest.managed;
      const row = t => {
        const n = src.counts[t.id]; if (!n) return '';
        const cnt = `<span class="ar-cnt" data-text="meta">${esc(t.count(n))}${t.group === 'private' && I.sel[t.id] ? ' · added' : ''}</span>`;
        if (t.group === 'everyday' || I.sel[t.id]) return `<li><button type="button" role="checkbox" class="ar-check" aria-checked="${!!I.sel[t.id]}" data-act="tick:${t.id}" data-k="tick:${t.id}">${t.group === 'private' ? icon('lock', 15) : ''}<span>${esc(t.label)}</span></button>${cnt}</li>`;
        if (t.id === 'extensions' && managed) return `<li class="ar-locked">${icon('lock', 15)}<span>${esc(t.label)}</span><span class="ar-cnt" data-text="meta">${C(dest.policy)}</span></li>`;
        return `<li class="ar-priv">${icon('lock', 15)}<span>${esc(t.label)}</span>${cnt}${btn(`ask:${t.id}`, 'Add…', { aria: `Add ${t.label.toLowerCase()}…`, k: `ask:${t.id}` })}</li>`;
      };
      return card({ key: 'imp', title: 'What to bring over', meta: at(2),
        body: `${fromTo}<p class="ar-label">Everyday</p><ul class="ar-types" data-choice-set>${TYPES.filter(t => t.group === 'everyday').map(row).join('')}</ul>
          <p class="ar-label">Private · each one asks first</p><ul class="ar-types" data-choice-set>${TYPES.filter(t => t.group === 'private').map(row).join('')}</ul>`,
        home, buttons: btn(firstRun ? 'back-offer' : 'back-from', 'Back') + btn('next', 'Next', { primary: true }) });
    }
    if (step === 'preview') {
      const yes = chosen(ctx, I), no = TYPES.filter(t => src.counts[t.id] > 0 && !I.sel[t.id]);
      return card({ key: 'imp', title: 'Check before anything is copied', meta: at(3),
        body: `${fromTo}<p class="ar-label">Will bring over</p><ul class="ar-list">${yes.map(t => `<li>${esc(t.label)} <span data-text="meta">· ${esc(t.count(src.counts[t.id]))}${t.id === 'passwords' ? ' · macOS will ask' : ''}</span></li>`).join('')}</ul>
          ${no.length ? `<p class="ar-label">Will not bring over</p><p class="ar-line">${esc(no.map(t => t.label).join(', '))}</p>` : ''}
          <p class="ar-note">Only ${C(dn)} changes. Nothing goes into a Project.</p>`,
        home, buttons: btn('back-what', 'Back') + btn('run', 'Bring them over', { primary: true }) });
    }
    const list = chosen(ctx, I), ok = list.filter(t => ['done', 'partial'].includes(I.status[t.id]?.s)).length;
    if (step === 'running') {
      return card({ key: 'imp', title: `Bringing over into ${C(dn)}`, meta: `${ok} of ${list.length} done`, body: itemRows(ctx, I),
        buttons: btn('stop', 'Stop') + btn('fold', 'Keep browsing', { primary: true }) });
    }
    if (step === 'cancelled') {
      const at2 = ctx.data.firstRun.cancelled;
      return card({ key: 'imp', title: `Stopped${I.src === 3 ? ` at ${esc(at2.at)}` : ''}. Kept what was done.`, body: itemRows(ctx, I),
        home, buttons: btn('rest', 'Bring over the rest') + btn('close', 'Done', { primary: true }) });
    }
    return card({ key: 'imp', title: `Brought over ${ok} of ${list.length} into ${C(dn)}`, body: itemRows(ctx, I), home, buttons: btn('close', 'Done', { primary: true }) });
  }

  // The import's behaviour, shared by 00 and 42: clicks, the live run, the macOS sheet.
  function importer(ctx, m, { firstRun, route }) {
    const clear = () => { for (const t of m.I.timers) clearTimeout(t); m.I.timers = []; };
    ctx.signal.addEventListener('abort', () => clear());
    const later = (fn, ms) => m.I.timers.push(setTimeout(() => { if (!ctx.signal.aborted) fn(); }, ms));
    const finish = (t, retry) => { m.I.status[t] = outcome(ctx, m.I, t, retry); ctx.announce(`${TYPES.find(x => x.id === t).label}: ${m.I.status[t].text}`); };
    function go(i, order) {
      if (m.I.stopped) return;
      if (i >= order.length) { m.step = 'results'; m.draw(); ctx.root.querySelector('#ar-t-imp')?.focus(); const ok = order.filter(t => ['done', 'partial'].includes(m.I.status[t].s)).length; ctx.announce(`Finished. ${ok} of ${order.length} brought over.`); return; }
      const t = order[i]; m.I.status[t] = { s: 'copying' }; m.draw();
      if (t === 'passwords') { m.I.sheet = { item: 'Chrome Safe Storage', next: () => { finish(t); go(i + 1, order); } }; m.draw(); return; }
      later(() => { finish(t); go(i + 1, order); }, 900);
    }
    const run = () => { clear(); m.I.stopped = false; m.I.denied = false; const order = chosen(ctx, m.I).map(t => t.id); m.I.status = Object.fromEntries(order.map(t => [t, { s: 'waiting' }])); m.step = 'running'; m.draw(); go(0, order); };
    return {
      run,
      click(act, b) {
        const I = m.I, src = ctx.data.firstRun.sources[I.src];
        if (act === 'next') { if (m.step === 'from') m.step = src.browser === 'Safari' ? 'nothing' : 'what'; else m.step = 'preview'; m.draw(); return ctx.root.querySelector('#ar-t-imp')?.focus(); }
        if (act === 'back-from') { m.step = 'from'; return m.draw(); }
        if (act === 'back-what') { m.step = 'what'; return m.draw(); }
        if (act === 'back-offer') return route('import');
        if (act === 'run') return run();
        if (act.startsWith('tick:')) { const t = act.slice(5); I.sel[t] = !I.sel[t]; return m.draw(); }
        if (act.startsWith('ask:')) { I.confirm = act.slice(4); m.back = 'what'; m.step = 'confirm'; m.draw(); return ctx.root.querySelector('#ar-t-imp')?.focus(); }
        if (act === 'add' || act === 'no-add') { const t = I.confirm; if (act === 'add') I.sel[t] = true; m.step = 'what'; m.draw(); return ctx.root.querySelector(`[data-k="${act === 'add' ? `tick:${t}` : `ask:${t}`}"]`)?.focus(); }
        if (act === 'into') return ctx.openMenu([{ heading: 'Import into one Profile' }, ...ctx.data.profiles.map(p => ({ label: p.name, role: 'menuitemradio', checked: p.id === I.dest, id: p.id }))], { at: b, label: 'Into', onPick: it => { I.dest = it.id; m.draw(); } });
        if (act === 'stop') { clear(); I.stopped = true; for (const [t, st] of Object.entries(I.status)) if (st.s === 'copying') I.status[t] = { s: 'kept' }; else if (st.s === 'waiting') I.status[t] = { s: 'not-started' }; I.sheet = null; m.step = 'cancelled'; m.draw(); ctx.announce('Stopped. What was done is kept.'); return; }
        if (act === 'rest') { const left = Object.keys(I.status).filter(t => !['done', 'partial'].includes(I.status[t].s)); for (const t of Object.keys(I.sel)) if (!left.includes(t)) I.sel[t] = false; return run(); }
        if (act === 'fold') { I.folded = true; m.draw(); return ctx.root.querySelector('[data-k="unfold"]')?.focus(); }
        if (act === 'unfold') { I.folded = false; m.draw(); return ctx.root.querySelector('#ar-t-imp')?.focus(); }
        if (act.startsWith('retry:')) { const t = act.slice(6); I.status[t] = { s: 'copying' }; m.draw(); later(() => { finish(t, true); m.draw(); ctx.root.querySelector('#ar-t-imp')?.focus(); }, 900); return; }
        if (act === 'home-import') return ctx.openSettings({ search: 'import' });
        return undefined;
      },
      sheetChoice(v) { const s = m.I.sheet; if (!s) return; m.I.sheet = null; m.I.denied = v === 'deny'; s.next(); },
      // A state reached by a link: a fixed picture of that step (Chrome · Person 1 unless the state says otherwise).
      stage(state, dest) {
        clear(); m.I = freshImport(dest); m.I.folded = false;
        if (state === 'confirm') m.I.confirm = 'passwords';
        if (['running', 'results'].includes(state)) Object.assign(m.I.sel, { tabs: true, passwords: true });
        if (state === 'running') m.I.status = { bookmarks: outcome(ctx, m.I, 'bookmarks'), history: { s: 'copying' }, tabs: { s: 'waiting' }, passwords: { s: 'waiting' } };
        if (state === 'results') for (const t of ['bookmarks', 'history', 'tabs', 'passwords']) m.I.status[t] = outcome(ctx, m.I, t);
        if (state === 'cancelled') { m.I.src = 3; m.I.sel = { bookmarks: true, tabs: true }; m.I.status = { bookmarks: outcome(ctx, m.I, 'bookmarks'), tabs: { s: 'not-started' } }; }
        if (state === 'nothing') m.I.src = 2;
        if (state === 'managed') m.I.dest = 'halden';
      },
      clear,
    };
  }

  // A view that shows the card in the overlay slot. `render(m)` returns the card HTML for m.step; parts are kept elements.
  function cardView(ctx, m, html) {
    const host = `<div class="ar-host">${m.hidden ? '' : html}</div>`;
    const sheet = m.I?.sheet && !m.hidden ? (m.sheetEl ??= ctx.contentRegion('system-sheet', { sheet: 'keychain', item: m.I.sheet.item })) : m.sheet01 && !m.hidden ? (m.sheetEl ??= ctx.contentRegion('system-sheet', { sheet: 'default-browser' })) : null;
    if (!sheet) m.sheetEl = null;
    painter(ctx, `${host}${sheet ? '<div class="ar-sheet dk-on-page" data-part="sheet"></div>' : ''}`, { place: m.place, sheet });
    if (m.pin) { const c = ctx.root.querySelector('.ar-card'); if (c) Object.assign(c.style, { left: `${m.pin.left}px`, top: `${m.pin.top}px` }); }
    if (sheet && !m.sheetFocused) { m.sheetFocused = true; requestAnimationFrame(() => sheet.querySelector('[data-system-choice="dunton"], [data-system-choice="allow"]')?.focus()); }
    if (!sheet) m.sheetFocused = false;
  }
  const claimAsk = (ctx, m) => { if (!m.hidden) ctx.shell.asks.claim('arrival'); else ctx.shell.asks.release('arrival'); };

  // ═════ 00 · First run and import ═════
  const S00 = [
    { id: 'shape', label: 'First paint · Answers offered', tabSet: 'empty' },
    { id: 'layout', label: 'Layout offered', tabSet: 'empty' },
    { id: 'import', label: 'Import offered', tabSet: 'empty' },
    { id: 'declined', label: 'Declined or skipped · plain browsing', tabSet: 'empty' },
    { id: 'what', label: 'Data-type selection', tabSet: 'empty' },
    { id: 'preview', label: 'Preview', tabSet: 'empty' },
    { id: 'running', label: 'Running', tabSet: 'empty' },
    { id: 'results', label: 'Per-item results (one failed)', tabSet: 'empty' },
    { id: 'nothing', label: 'Nothing to import', tabSet: 'empty' },
  ];
  const QUESTIONS = new Set(['shape', 'layout', 'import']);
  Dunton.view({
    id: '00-first-run', variant: 'd', name: 'One card', familiar: 'chrome', slot: 'overlay',
    states: S00, quietState: 'shape', taskState: 'results',
    settings: ['ai.answers', 'layout'],
    keys: ['Escape'],
    mount(ctx) {
      const m = { step: 'shape', hidden: false, I: freshImport('personal'), place: ctx.aiTurnOnPlace('shape-question') };
      const sources = ctx.data.firstRun.sources.length, total = sources ? 3 : 2;
      const route = state => ctx.go('00-first-run', { state });
      const imp = importer(ctx, m, { firstRun: true, route });
      const render = () => {
        const s = m.step, prof = short(ctx.profile);
        if (s === 'shape') {
          const src = ctx.settings.explain('ai.answers', { scope: 'profile' }).source;
          m.place.innerHTML = radios('Should a model answer when you ask?', SHAPES.map(shapeOpt), shapeNow(ctx));
          return card({ key: 'q', title: 'Should a model answer when you ask?', body: '<div data-part="place"></div>',
            home: `1 of ${total} · ${esc(src)} · ${link('home-shape', 'Settings › Shape')}`, buttons: btn('skip', 'Skip', { aria: 'Skip setup questions' }) + btn('next-layout', 'Next', { primary: true }) });
        }
        if (s === 'layout') {
          const cur = ctx.settings.get('layout'), src = ctx.settings.explain('layout', { scope: 'browser' }).source;
          const opts = ctx.settings.values('layout').map(v => ({ id: v.value, cls: 'ar-pic', html: `<span class="ar-pic-img" data-heft="picture" aria-hidden="true">${LAYOUT_PICS[v.value] ?? ''}</span><span class="ar-opt-l">${esc(v.label)}</span>` }));
          const last = total === 2;
          return card({ key: 'q', title: 'Where should your tabs go?', body: radios('Where should your tabs go?', opts, cur),
            home: `2 of ${total} · ${esc(src)} · ${link('home-layout', 'Settings › Appearance')}`, buttons: btn('skip', 'Skip', { aria: 'Skip setup questions' }) + btn(last ? 'skip' : 'next-import', last ? 'Done' : 'Next', { primary: true, k: 'next-import' }) });
        }
        if (s === 'import') {
          const src = ctx.data.firstRun.sources[0];
          const priv = TYPES.filter(t => t.group === 'private' && src.counts[t.id] > 0).map(t => t.label.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
          return card({ key: 'q', compact: true, title: `Bring over your bookmarks from ${esc(src.browser)}?`,
            body: `<p>Bookmarks and history from ${srcHtml(src)} go into ${C(ctx.profile.name)}. ${esc(priv.charAt(0).toUpperCase() + priv.slice(1))} stay in ${esc(src.browser)} unless you choose them.</p>`,
            home: `3 of 3 · ${link('home-import', 'Settings › Profiles')}`,
            buttons: btn('decline', 'No thanks') + btn('choose', 'Choose what') + btn('run', 'Bring them over', { primary: true, aria: 'Bring them over: bookmarks and history' }) });
        }
        if (s === 'nothing') {
          const src = ctx.data.firstRun.sources[0];
          return card({ key: 'q', compact: true, title: `${srcHtml(src)} has nothing to bring over`, body: '<p>Dunton found no bookmarks, history or passwords in it.</p>', buttons: btn('close', 'OK', { primary: true }) });
        }
        return importCard(ctx, m.I, s, true);
      };
      m.draw = () => { cardView(ctx, m, render()); claimAsk(ctx, m); };
      const hide = () => { m.hidden = true; m.pin = null; imp.clear(); m.draw(); ctx.shell.address.focus(); };
      roving(ctx);
      ctx.root.addEventListener('click', e => {
        const ch = e.target.closest('[data-system-choice]'); if (ch) return imp.sheetChoice(ch.dataset.systemChoice);
        const pick = e.target.closest('[data-pick]');
        if (pick) {
          if (m.step === 'layout') { const v = pick.dataset.pick; if (v !== ctx.settings.get('layout')) ctx.settings.set('layout', v, { scope: 'browser', toast: `${ctx.settings.labelOf('layout', v)} for every Profile` }); return; }
          if (m.step === 'shape') return applyShape(ctx, pick.dataset.pick);
          if (m.step === 'from') { m.I.src = +pick.dataset.pick; return m.draw(); }
        }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'next-layout') return route('layout');
        if (act === 'next-import') return sources ? route('import') : hide();
        if (act === 'skip' || act === 'decline' || act === 'close') { ctx.announce(act === 'close' ? 'Closed.' : 'Setup closed. Nothing more will be asked.'); return route('declined'); }
        if (act === 'choose') return route('what');
        if (act === 'home-shape') return ctx.openSettings({ setting: 'ai.answers' });
        if (act === 'home-layout') return ctx.openSettings({ setting: 'layout' });
        if (act === 'run' && m.step === 'import') { m.I = freshImport('personal'); return imp.run(); }
        imp.click(act, b);
      }, { signal: ctx.signal });
      // Ignoring is a final answer: an unanswered question leaves when the person starts browsing.
      ctx.shell.address.on('keydown', e => { if (e.key === 'Enter' && QUESTIONS.has(m.step) && !m.hidden) { m.hidden = true; m.draw(); } });
      ctx.shell.page.onLink(() => { if (QUESTIONS.has(m.step) && !m.hidden) { m.hidden = true; m.draw(); } return false; });
      for (const id of ['ai.answers', 'layout']) ctx.settings.on(id, () => m.draw());
      return {
        setState(s) {
          if (ctx.shell.spaces.current() !== 'personal-general') ctx.shell.spaces.activate('personal-general');
          m.hidden = s === 'declined'; m.step = s;
          if (!QUESTIONS.has(s) && s !== 'declined' && s !== 'nothing') imp.stage(s, 'personal');
          m.draw();
          if (s === 'layout') { const c = ctx.root.querySelector('.ar-card'); const r = c?.getBoundingClientRect(), w = ctx.root.getBoundingClientRect(); m.pin = r ? { left: r.left - w.left, top: r.top - w.top } : null; }
          else m.pin = null;
          if (s === 'shape') { ctx.announce(`Setup questions are beside the page. Press F6 to answer them, or keep browsing.`); }
          if (['what', 'preview', 'results'].includes(s)) ctx.root.querySelector('#ar-t-imp')?.focus();
        },
        update() { m.draw(); },
        onKey(c) {
          if (c !== 'Escape' || !focusIn(ctx) || m.hidden) return false;
          if (QUESTIONS.has(m.step)) { route('declined'); return true; }
          if (m.step === 'running' || m.step === 'results') { m.I.folded = true; m.draw(); return true; }
          hide(); return true;
        },
        unmount() { imp.clear(); ctx.shell.asks.release('arrival'); },
      };
    },
  });

  // ═════ 42 · Profile import assistant ═════
  const S42 = [
    { id: 'from', label: 'Source discovery' }, { id: 'what', label: 'Data-type selection' }, { id: 'confirm', label: 'Private type asks first (passwords)' },
    { id: 'preview', label: 'Preview' }, { id: 'running', label: 'Running' }, { id: 'results', label: 'Per-item results (one failed)' },
    { id: 'cancelled', label: 'Cancelled mid-run (Arc)' }, { id: 'nothing', label: 'Nothing importable (Safari)' }, { id: 'managed', label: 'Into a managed Profile' },
  ];
  Dunton.view({
    id: '42-profile-import', variant: 'd', name: 'One card', familiar: 'chrome', slot: 'overlay',
    states: S42, quietState: 'from', taskState: 'what',
    keys: ['Escape'],
    mount(ctx) {
      const m = { step: 'from', hidden: false, I: freshImport(ctx.profile.id) };
      const imp = importer(ctx, m, { firstRun: false, route: () => {} });
      m.draw = () => { cardView(ctx, m, importCard(ctx, m.I, m.step === 'managed' ? 'what' : m.step, false)); claimAsk(ctx, m); };
      const hide = () => { m.hidden = true; imp.clear(); m.draw(); ctx.shell.address.focus(); };
      roving(ctx);
      ctx.root.addEventListener('click', e => {
        const ch = e.target.closest('[data-system-choice]'); if (ch) return imp.sheetChoice(ch.dataset.systemChoice);
        const pick = e.target.closest('[data-pick]'); if (pick && m.step === 'from') { m.I.src = +pick.dataset.pick; return m.draw(); }
        const b = e.target.closest('[data-act]'); if (!b) return;
        if (b.dataset.act === 'cancel' || b.dataset.act === 'close') return hide();
        if (m.step === 'managed') m.step = 'what';
        imp.click(b.dataset.act, b);
      }, { signal: ctx.signal });
      return {
        setState(s) {
          m.hidden = false; m.step = s; imp.stage(s, s === 'managed' ? 'halden' : ctx.profile.id === 'halden' ? 'studio' : ctx.profile.id);
          m.draw(); ctx.root.querySelector('#ar-t-imp')?.focus();
        },
        update() { m.draw(); },
        onKey(c) {
          if (c !== 'Escape' || !focusIn(ctx) || m.hidden) return false;
          if (m.step === 'running' || m.step === 'results') { m.I.folded = true; m.draw(); return true; }
          if (m.step === 'confirm') { imp.click('no-add'); return true; }
          hide(); return true;
        },
        unmount() { imp.clear(); ctx.shell.asks.release('arrival'); },
      };
    },
  });

  // ═════ 01 · Default browser handoff ═════
  const S01 = [
    { id: 'not-offered', label: 'Not yet offered' }, { id: 'offered', label: 'Offered · first link from another app' },
    { id: 'pending', label: 'macOS is asking' }, { id: 'set', label: 'Set' }, { id: 'os-kept', label: 'macOS kept Safari' },
    { id: 'declined', label: 'Declined' }, { id: 'reverted', label: 'Reverted' }, { id: 'unavailable', label: 'Unavailable (managed Mac)' },
  ];
  Dunton.view({
    id: '01-default-browser', variant: 'd', name: 'One card', familiar: 'chrome', slot: 'overlay',
    states: S01, quietState: 'not-offered', taskState: 'offered',
    settings: ['browser.default'],
    keys: ['Escape'],
    mount(ctx) {
      const m = { step: 'not-offered', hidden: true };
      const cur = () => ctx.data.defaultBrowser.current;
      const gen = () => `General · ${esc(short(ctx.profile))}`;
      const home = () => `${esc(ctx.settings.explain('browser.default').source)} · ${link('home-links', 'Where links open')}`;
      const render = () => {
        const s = m.step;
        if (s === 'offered') return card({ key: 'db', compact: true, title: 'Dunton isn’t your default browser',
          body: `<p>Links from other apps open in ${esc(cur())}. Make Dunton the default and they open here, in ${gen()}. macOS will ask you to confirm.</p>`,
          home: home(), buttons: btn('not-now', 'Not now') + btn('make', 'Make Dunton the default', { primary: true }) });
        if (s === 'pending') return card({ key: 'db', compact: true, title: 'Waiting for macOS', body: '<p>Choose “Use Dunton” in the macOS window.</p>' });
        if (s === 'set') return card({ key: 'db', compact: true, title: 'Dunton is your default browser', body: `<p>Links from other apps now open here, in ${gen()}.</p>`,
          home: home(), buttons: btn('revert', `Put ${cur()} back`) + btn('done', 'Done', { primary: true }) });
        if (s === 'os-kept') return card({ key: 'db', compact: true, title: `${esc(cur())} is still your default browser`, body: `<p>macOS kept ${esc(cur())}. Nothing changed.</p>`, buttons: btn('done', 'Done', { primary: true }) });
        if (s === 'reverted') return card({ key: 'db', compact: true, title: `${esc(cur())} is your default browser again`,
          body: '<p>Your rules for where links open are kept. They work again if you make Dunton the default.</p>', home: home(), buttons: btn('done', 'Done') + btn('make', 'Make Dunton the default', { primary: true }) });
        if (s === 'unavailable') return card({ key: 'db', compact: true, title: 'This Mac doesn’t let apps change the default browser', body: '<p>Your organisation manages this.</p>', buttons: btn('done', 'Done', { primary: true }) });
        return '';
      };
      m.draw = () => { m.sheet01 = m.step === 'pending'; cardView(ctx, m, render()); claimAsk(ctx, m); };
      const to = (s, focus = true) => { m.step = s; m.hidden = !render(); m.draw(); if (focus) ctx.root.querySelector('#ar-t-db')?.focus(); };
      const leave = () => { m.hidden = true; m.draw(); };
      ctx.root.addEventListener('click', e => {
        const ch = e.target.closest('[data-system-choice]');
        if (ch) { if (ch.dataset.systemChoice === 'dunton') { ctx.settings.set('browser.default', 'dunton', { scope: 'browser', toast: 'Dunton is your default browser' }); return to('set'); } return to('os-kept'); }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'make') return to('pending', false);
        if (act === 'not-now') { ctx.announce('Closed. Dunton won’t ask again.'); return leave(); }
        if (act === 'done') return leave();
        if (act === 'revert') { ctx.settings.set('browser.default', 'current', { scope: 'browser', toast: `${cur()} is your default browser again` }); return to('reverted'); }
        if (act === 'home-links') return ctx.openSettings({ setting: 'links.external' });
        return undefined;
      }, { signal: ctx.signal });
      ctx.settings.on('browser.default', () => { if (m.step === 'set' && ctx.settings.get('browser.default') !== 'dunton') to('offered'); else m.draw(); });
      return {
        setState(s) {
          m.step = s;
          const want = s === 'set' ? 'dunton' : undefined; // the OS owns the registration: a state shows it as already done
          if (ctx.settings.explain('browser.default', { scope: 'browser' }).stored !== want) ctx.settings.set('browser.default', want, { scope: 'browser', silent: true });
          m.hidden = !render(); m.draw();
        },
        update() { m.draw(); },
        onKey(c) { if (c !== 'Escape' || !focusIn(ctx) || m.hidden || m.step === 'pending') return false; leave(); ctx.shell.address.focus(); return true; },
        unmount() { ctx.shell.asks.release('arrival'); },
      };
    },
  });

  // ═════ 08 · Browser Shape ═════
  // UX build 4 (founder, 2026-10-31: "Projects are subtle, never a mode"): no "How much Dunton shows" question. A space
  // with no Project is a plain browser and a space in a Project shows it; the place decides, so Shape is only AI here.
  // Answers and Agent Runs each own one switch, the same words as first run (00-first-run/a).
  const GROUPS = {
    answers: { label: 'Answers', note: 'A model replies when you ask. It never acts on its own.' },
    acts: { label: 'Agent Runs', note: 'A model starts or continues work on its own: Runs, scheduled Runs and outside agents. Turning this off stops all three.' },
  };
  // Row text in plain words: the fixture's says "page lens" and "Home view", which no screen defines (review 08/d).
  const WHERE08 = {
    threads: 'Appear in your tab list, and in each Project under Threads.', // the Sidebar has no tab strip (UX build 2, OP9)
    lens: 'Opens from the address bar and reads only the page you are on.',
    sweep: 'Shows on Home, the page a new tab opens, and offers to tidy tabs you have not used for a week.',
    provider: 'Opens your Claude or ChatGPT conversations as Threads.', // the link beside it goes to the provider choice
  };
  const feats = g => Object.values(Dunton.aiFeatures).filter(f => f.group === g);
  const S08 = [
    { id: 'settings-off', label: 'Profile Shape · all AI off' },
    { id: 'settings-answers', label: 'Profile Shape · Answers on, Agent Runs off', needsAI: 'answers' },
    { id: 'settings-mixed', label: 'Profile Shape · mixed (Answers open)', needsAI: 'answers' },
    { id: 'project', label: 'Project Shape · Threads off here', needsAI: 'answers' },
    { id: 'project-locked', label: 'Project row locked by the Profile', needsAI: 'answers' },
    { id: 'refused', label: 'Refused request receipt' },
    { id: 'acts-on', label: 'Agent Runs on while one works (turning it off)', needsAI: 'acts' },
    { id: 'space-setup', label: 'Set up this space · a space in a Project' },
  ];
  // UX build 8 (surface 1, canvas HelpLean): "Set up this space…" from the space menus. A popover from the caption that
  // holds only what the space keeps: Knowledge, Files, "+ Add to this space", Security folded. Built for a space in a
  // Project only; the plain-space panel and the kit row (Kit ▾, Save as a kit…) wait on the founder (conflict 5).
  const plural = (n, one, many = `${one}s`) => `${fmt(n)} ${n === 1 ? one : many}`;
  Dunton.view({
    id: '08-shape', variant: 'd', name: 'One card at home', familiar: 'chrome',
    slot: { default: 'page', 'space-setup': 'overlay' },
    states: S08, quietState: 'settings-off', taskState: 'settings-mixed',
    settings: ['ai.answers', 'ai.acts'],
    keys: ['Escape'],
    mount(ctx) {
      const m = { open: { answers: false, acts: false }, place: ctx.aiTurnOnPlace('shape-question'), stopped: null, secOpen: false, kept: [] };
      const P = () => short(ctx.profile);
      const ex = (id, scope) => ctx.settings.explain(id, { scope });
      const sw = (id, label, on) => `<button type="button" role="switch" class="dk-switch" aria-checked="${on}" aria-label="${esc(label)}" data-setting="${id}" data-act="flip" data-id="${id}" data-k="sw:${id}"></button>`;

      function master(g) {
        const G = GROUPS[g], on = !!ex(`ai.${g}`, 'profile').value, list = feats(g);
        const open = m.open[g];
        const run = g === 'acts' && ctx.state === 'acts-on' ? ctx.data.runs.find(r => r.state === 'working') : null;
        const line = g === 'acts' && m.stopped ? `<p class="ar-src">Stopped ${C(m.stopped)}.</p>`
          : run && on ? `<p class="ar-src">Working now: ${C(run.title)}</p>` : '';
        const refused = g === 'acts' && ctx.state === 'refused'
          ? `<div class="ar-refused"><p class="ar-label">${on ? 'Refused requests' : 'Refused while Agent Runs is off'}</p><ul class="ar-list">${ctx.data.refusals.map(r => `<li>${esc(r.at)} · ${C(r.from)} ${C(r.what)}${r.count > 1 ? ` <span data-text="meta">(${r.count} times)</span>` : ''}</li>`).join('')}</ul></div>` : '';
        const where = f => C(WHERE08[f.id] ?? ctx.data.aiFeatureWhere[f.id] ?? '');
        const ctl = f => f.id === 'provider' ? link('provider', 'Choose a provider in Settings') : sw(`ai.feature.${f.id}`, f.label, !!ex(`ai.feature.${f.id}`, 'profile').value);
        const items = !open ? '' : on
          ? `<ul class="ar-feats">${list.map(f => `<li><span class="ar-f-l">${esc(f.label)}</span>${ctl(f)}<span class="ar-f-n">${where(f)}</span></li>`).join('')}</ul>`
          : `<p class="ar-src">Turn on ${G.label} to choose these.</p><ul class="ar-feats ar-plain">${list.map(f => `<li><span class="ar-f-l">${esc(f.label)}</span><span class="ar-f-n">${where(f)}</span></li>`).join('')}</ul>`;
        return `<section class="ar-sec dn-page-section" aria-labelledby="ar-g-${g}"><div class="ar-mrow"><h2 id="ar-g-${g}">${G.label}</h2>${sw(`ai.${g}`, G.label, on)}</div>
          <p class="ar-gn">${G.note}</p>${line}${refused}
          <button type="button" class="dk-link ar-disc" aria-expanded="${open}" data-act="disc" data-g="${g}" data-k="disc:${g}">${icon(open ? 'chevron' : 'right', 14)}What ${G.label} includes (${list.length})</button>${items}</section>`;
      }
      function profilePage() {
        m.place.innerHTML = `${master('answers')}${master('acts')}`;
        // On the internal-page template (API.md § Internal pages): one left edge, title row, status line, space between sections.
        return `<div class="dn-page ar-shape"><div class="dn-page-body"><header class="dn-page-title">${icon('gear', 20)}<h1 tabindex="-1">Shape</h1></header><p class="dn-page-status">Only in ${DuntonKit.mark(ctx.profile, 16)}${C(ctx.profile.name)}.</p><div data-part="place"></div></div></div>`;
      }
      // Project › Shape: each row shows the Profile's value and offers only "From Studio" or "Off" (ADR-0034 §3).
      function prow(id, label, depth = 0) {
        const e = ex(id, 'project'), prof = e.inherited;
        let status, ctl = '';
        if (!prof) { status = `Off in ${esc(P())}. ${esc(P())} sets the limit.`; ctl = link('to-profile', `Change in ${P()}’s Shape`); }
        else {
          const off = e.stored === false;
          status = off ? `${esc(P())}: on · This Project: off` : `On, from ${esc(P())}`;
          ctl = `<div role="radiogroup" class="dk-seg" aria-label="${esc(label)} in this Project">${[['same', `From ${P()}`], ['off', 'Off']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${(v === 'off') === off}" tabindex="${(v === 'off') === off ? 0 : -1}" aria-label="${esc(label)} in this Project: ${esc(l)}" data-setting="${id}" data-act="proj" data-id="${id}" data-v="${v}" data-k="proj:${id}:${v}">${esc(l)}</button>`).join('')}</div>`;
        }
        return `<li class="ar-prow${depth ? ' ar-sub' : ''}"><span class="ar-f-l">${esc(label)}</span><span class="ar-f-n">${status}</span>${ctl}</li>`;
      }
      function projectPage() {
        const p = ctx.project; const aiOff = ctx.settings.get('ai.project') === 'off';
        const top = `<li class="ar-prow"><span class="ar-f-l">AI in this Project</span><span class="ar-f-n">${aiOff ? `${esc(P())}: on · This Project: off` : `From ${esc(P())}`}</span>
          <div role="radiogroup" class="dk-seg" aria-label="AI in this Project">${[['inherit', `From ${P()}`], ['off', 'Off']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${(v === 'off') === aiOff}" tabindex="${(v === 'off') === aiOff ? 0 : -1}" aria-label="AI in this Project: ${esc(l)}" data-setting="ai.project" data-act="aiproj" data-v="${v}" data-k="aiproj:${v}">${esc(l)}</button>`).join('')}</div></li>`;
        const rows = aiOff ? '<li class="ar-prow"><span class="ar-f-n">Answers and Agent Runs are off in this Project.</span></li>'
          : ['answers', 'acts'].map(g => prow(`ai.${g}`, GROUPS[g].label) + (g === 'answers' && ex('ai.answers', 'project').inherited && ex('ai.answers', 'project').stored !== false ? feats(g).map(f => prow(`ai.feature.${f.id}`, f.label, 1)).join('') : '')).join('');
        m.place.innerHTML = `<ul class="ar-plist">${top}${rows}</ul>`;
        return `<div class="dn-page ar-shape"><div class="dn-page-body"><header class="dn-page-title">${icon('gear', 20)}<h1 tabindex="-1">Shape for ${C(p?.name ?? '')}</h1></header><p class="dn-page-status">Only in this Project. ${esc(P())} can turn it off for all.</p><div data-part="place"></div></div></div>`;
      }
      // ── space-setup: what this space keeps (its Project's Knowledge and Files), a popover from the caption ──
      function setupPanel() {
        const p = ctx.project, sp = ctx.space, files = (ctx.data.vault?.listing ?? []).filter(f => f.path.split('/')[0].toLowerCase() === p.id).length;
        const aiOn = ctx.ai.answers || ctx.ai.acts, aiOff = ctx.settings.get('ai.space') === 'off', relock = !!ctx.settings.get('protect.relockOnSwitch');
        const firm = [aiOn && aiOff ? 'no AI here' : '', relock ? 'Touch ID on switch' : ''].filter(Boolean); // off means gone: no AI words while AI is off
        const srow = (id, label, value, where) => `<li><span class="ar-f-l">${esc(label)}</span><span class="ar-f-n">${esc(value)}${where ? ` · ${where}` : ''}</span>${link(`sec:${id}`, 'Change in Settings')}</li>`;
        const sec = !m.secOpen ? '' : `<ul class="ar-sec-rows" id="ar-sec-rows">${aiOn ? srow('ai.space', 'AI in this space', ctx.settings.labelOf('ai.space', ctx.settings.get('ai.space')), '') : ''}${srow('protect.relockOnSwitch', 'Ask for Touch ID again when I switch spaces', ctx.settings.labelOf('protect.relockOnSwitch', relock), `every ${esc(P())} space`)}</ul>`;
        const pages = p.counts.sources + m.kept.length, rules = aiOn ? ctx.data.instructions?.[p.id]?.rules.length ?? 0 : 0; // Instructions sit inside Knowledge; they steer answers and Runs, so they go with AI
        return `<section class="ar-setup" role="group" aria-labelledby="ar-setup-h"><h2 id="ar-setup-h" tabindex="-1">${C(sp.name)}</h2><p class="ar-meta" data-text="meta">What this space keeps</p>
          <button type="button" class="ar-keep ar-hero" data-act="knowledge" data-k="knowledge">${icon('book', 18)}<span><b>Knowledge</b><small data-text="meta">${pages + p.counts.decisions ? `${plural(pages, 'page')} and ${plural(p.counts.decisions, 'decision')} kept` : 'Nothing kept yet'}${rules ? ` · ${plural(rules, 'instruction')}` : ''}</small></span></button>
          <button type="button" class="ar-keep" data-act="files" data-k="files">${icon('folder', 16)}<span><b>Files</b><small data-text="meta">${files ? `${plural(files, 'file')} in the folder` : 'No files in the folder yet'}</small></span>${icon('right', 14)}</button>
          <button type="button" class="ar-add" data-act="add" data-k="add" aria-haspopup="menu">${icon('plus', 14)}Add to this space</button>
          <button type="button" class="ar-secbtn" aria-expanded="${m.secOpen}" aria-controls="ar-sec-rows" data-act="sec" data-k="sec">${icon('shield', 16)}<span>Security · ${firm.length ? esc(firm.join(', ')) : 'standard'}</span>${icon(m.secOpen ? 'chevron' : 'right', 14)}</button>${sec}</section>`;
      }
      const setupEl = () => ctx.root.querySelector('.ar-setup');
      const draw = () => {
        const s = ctx.state;
        if (s === 'space-setup') { if (!ctx.project) { if (ctx.summoned) ctx.close(); return; } painter(ctx, setupPanel()); ctx.shell.place(setupEl(), { from: 'caption', beside: true, width: 380 }); return; }
        painter(ctx, s === 'project' || s === 'project-locked' ? projectPage() : profilePage(), { place: m.place });
      };
      // "+ Add to this space": this tab to Knowledge (with Undo), or a file in the Project's Files folder.
      function addMenu(at) {
        const t = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId()), web = t && !t.view && t.url && !m.kept.includes(t.id);
        ctx.openMenu([{ heading: 'Add to this space' }, ...(web ? [{ label: `This tab: ${t.title}`, act: 'keep-tab', note: 'Kept in Knowledge' }] : []), { label: 'A file, in the Files folder', act: 'to-files' }], { at, label: 'Add to this space', onPick(it) {
          if (it.act === 'keep-tab') { m.kept.push(t.id); draw(); ctx.toast(`Kept in Knowledge: ${t.title}`, { undo: () => { m.kept = m.kept.filter(x => x !== t.id); draw(); } }); }
          if (it.act === 'to-files') ctx.go('26-vault', { state: 'browse' });
          return false;
        } });
      }
      roving(ctx);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'provider') return ctx.openSettings({ search: 'Provider conversations' });
        if (act === 'knowledge') return ctx.go('03-home', { variant: 'd', state: 'project' }); // the Project page (B8-3), Knowledge first
        if (act === 'files') return ctx.go('26-vault', { state: 'browse' });
        if (act === 'add') return addMenu(b);
        if (act === 'sec') { m.secOpen = !m.secOpen; return draw(); }
        if (act.startsWith('sec:')) return ctx.openSettings({ setting: act.slice(4) });
        if (act === 'disc') { m.open[b.dataset.g] = !m.open[b.dataset.g]; return draw(); }
        if (act === 'flip') {
          const id = b.dataset.id, on = !ex(id, 'profile').value, label = id.startsWith('ai.feature.') ? Dunton.aiFeatures[id.slice(11)].label : GROUPS[id.slice(3)].label;
          const run = id === 'ai.acts' && !on && ctx.state === 'acts-on' ? ctx.data.runs.find(r => r.state === 'working') : null;
          m.stopped = run ? run.title : null;
          return ctx.settings.set(id, on, { scope: 'profile', toast: run ? `Agent Runs is off. Stopped: ${run.title}` : `${label}: ${on ? 'On' : 'Off'} for ${P()}` });
        }
        if (act === 'proj') { const id = b.dataset.id, label = id.startsWith('ai.feature.') ? Dunton.aiFeatures[id.slice(11)].label : GROUPS[id.slice(3)].label; return ctx.settings.set(id, b.dataset.v === 'off' ? false : undefined, { scope: 'project', toast: `${label} in this Project: ${b.dataset.v === 'off' ? 'Off' : `From ${P()}`}` }); }
        if (act === 'aiproj') return ctx.settings.set('ai.project', b.dataset.v, { scope: 'project', toast: `AI in this Project: ${b.dataset.v === 'off' ? 'Off' : `From ${P()}`}` });
        if (act === 'to-profile') return ctx.go('08-shape', { state: 'settings-off' });
        return undefined;
      }, { signal: ctx.signal });
      for (const id of ['ai.answers', 'ai.acts', 'ai.project', ...Object.keys(Dunton.aiFeatures).map(f => `ai.feature.${f}`)]) ctx.settings.on(id, () => { if (id === 'ai.acts' && ctx.settings.get('ai.acts')) m.stopped = null; draw(); });
      return {
        setState(s) {
          m.stopped = null;
          if (s === 'space-setup') { // a link to the panel opens it in a space in a Project (the plain-space panel waits on kits)
            if (!ctx.project && !ctx.summoned) ctx.shell.spaces.activate('studio-halden');
            m.secOpen = false; draw(); setupEl()?.querySelector('[data-act="knowledge"]')?.focus(); return;
          }
          if (s === 'settings-answers' && ctx.settings.get('ai.acts')) ctx.settings.set('ai.acts', false, { scope: 'profile', silent: true });
          if (s === 'settings-mixed' && ex('ai.feature.sweep', 'profile').stored !== false) ctx.settings.set('ai.feature.sweep', false, { scope: 'profile', silent: true });
          if (s === 'project' || s === 'project-locked') {
            if (ctx.shell.spaces.current() !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
            if (ex('ai.feature.threads', 'project').stored !== false) ctx.settings.set('ai.feature.threads', false, { scope: 'project', silent: true });
            if (s === 'project-locked' && ex('ai.feature.sweep', 'profile').stored !== false) ctx.settings.set('ai.feature.sweep', false, { scope: 'profile', silent: true });
            if (s === 'project-locked' && ctx.settings.get('ai.acts')) ctx.settings.set('ai.acts', false, { scope: 'profile', silent: true });
          }
          m.open = { answers: s === 'settings-mixed', acts: false };
          draw();
        },
        update: draw,
        onKey(c) { if (c !== 'Escape' || ctx.state !== 'space-setup') return false; ctx.close(); return true; },
        unmount() {},
      };
    },
  });
})();
