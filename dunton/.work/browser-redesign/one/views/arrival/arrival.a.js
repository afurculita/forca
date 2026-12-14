// Arrival · Fable (a): 00 first run, 01 default browser, 08 Shape, 42 import. Design: NOTES-fable.md.
// One mechanism, "Already set": every surface opens with one sentence that says what is already true, then the
// alternatives with the current one marked Now. Choosing applies at once and the sentence rewrites itself. Leaving is
// the answer. Import is the same card as a list whose rows change tense (choose → writing → result).
(() => {
  const { esc, icon, settingRow, receipt, short, buttons } = DuntonKit;
  const pageHead = h1 => `<header class="dn-page-title">${icon('gear', 20)}${h1}</header>`;
  const K = {};

  // ── shared ──────────────────────────────────────────────────────────────────────────────────────────────────────
  const profileName = ctx => short(ctx.profile);
  // The ordinary browser behind a state that draws nothing of its own: the active tab's page, issued by the core.
  function webPage(ctx) {
    const tabs = ctx.shell.tabs.list();
    const t = tabs.find(x => x.id === ctx.shell.tabs.activeId() && !x.view) ?? tabs.find(x => !x.view);
    ctx.root.innerHTML = '';
    if (!t) return;
    const el = ctx.contentRegion('web-page', { tabId: t.id });
    el.classList.add('ar-webpage');
    ctx.root.append(el);
  }
  // Radios: the checked one is the Tab stop; arrows move and apply (the sentence rewrites, the window changes).
  function roving(root) {
    root.addEventListener('keydown', e => {
      const r = e.target.closest('[role="radio"], [role="checkbox"]'); if (!r) return;
      const group = r.closest('[role="radiogroup"], [role="group"]'); if (!group) return;
      const all = [...group.querySelectorAll('[role="radio"], [role="checkbox"]')], i = all.indexOf(r);
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      const next = all[(i + step + all.length) % all.length];
      next.focus();
      if (r.getAttribute('role') === 'radio') next.click();
    });
  }
  // Re-render without losing the keyboard: remember which control had focus, draw, focus its new copy.
  function refocus(ctx, render) {
    const a = document.activeElement, inside = ctx.root.contains(a);
    const key = inside ? ['data-setting', 'data-value', 'data-feature', 'data-act', 'data-type', 'role'].filter(k => a.hasAttribute(k)).map(k => `[${k}="${a.getAttribute(k)}"]`).join('') : '';
    render();
    if (!inside) return;
    const again = key ? ctx.root.querySelector(key) : null;
    (again ?? ctx.root.querySelector('[role="radio"][aria-checked="true"], h1'))?.focus();
  }
  const radio = (o, checked, extra = '') => `<button type="button" role="radio" aria-checked="${checked}" aria-label="${esc(o.name ?? o.label)}" tabindex="${checked ? 0 : -1}" data-value="${esc(o.value)}" ${extra}><span class="ar-pic" data-heft="picture">${o.pic ?? ''}</span><span class="ar-opt-name">${esc(o.label)}</span>${o.what ? `<span class="ar-opt-what">${esc(o.what)}</span>` : ''}</button>`;

  // ── 00 · first run ─────────────────────────────────────────────────────────────────────────────────────────────
  // UX build 4 (founder, 2026-10-31: "Projects are subtle, never a mode"): first run asks two things, where tabs go and
  // whether a model answers, then it is done. It never asks about Projects: a space with no Project is a plain browser,
  // and "Make this a Project…" starts one when the person wants it.
  const ANSWERS = [
    { value: 'off', label: 'Off', what: 'Nothing reads your pages and nothing replies.', pic: '<svg class="dk-icon" width="40" height="40" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><path d="M3 21 21 3"/></svg>', answers: false }, // a crossed bubble: the thing that is off (review ux7 #11)
    { value: 'on', label: 'Answers', name: 'Answers, a model replies when you ask', what: 'A model replies when you ask. It never acts on its own.', pic: icon('thread', 40), answers: true },
  ];
  // Miniatures of the four windows (168×104; UX build 7, review ux7 § 3 A): the chrome in the muted tint, the raised page
  // card inside, no words. All four layouts are offered (founder, 2026-11-04). Arrow keys apply as they move, so the
  // window changes live behind the page.
  const rect = (x, y, w, h, cls, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
  const miniBars = (x, y, w, n) => Array.from({ length: n }, (_, i) => rect(x, y + i * 10, w, 5, 'ar-m-bar', 2.5)).join('');
  const miniTabs = (x, y, n) => Array.from({ length: n }, (_, i) => rect(x + i * 29, y, 26, 11, i ? 'ar-m-tab' : 'ar-m-field')).join('');
  const MINI = {
    strip: miniTabs(8, 7, 3) + rect(8, 22, 152, 11, 'ar-m-field', 5.5) + rect(8, 39, 152, 57, 'ar-m-page', 4),
    vtabs: rect(8, 7, 152, 11, 'ar-m-field', 5.5) + miniBars(12, 27, 28, 3) + rect(48, 24, 112, 72, 'ar-m-page', 4),
    onerow: rect(8, 7, 62, 11, 'ar-m-field', 5.5) + miniTabs(74, 7, 3) + rect(8, 24, 152, 72, 'ar-m-page', 4),
    sidebar: rect(8, 8, 40, 11, 'ar-m-field', 5.5) + rect(8, 25, 24, 4, 'ar-m-bar', 2) + miniBars(8, 36, 40, 3) + rect(56, 8, 104, 88, 'ar-m-page', 4),
  };
  const layoutPic = v => `<svg class="ar-mini" viewBox="0 0 168 104" aria-hidden="true">${rect(0, 0, 168, 104, 'ar-m-chrome', 8)}${MINI[v] ?? ''}</svg>`;
  const LAYOUT_WHAT = { strip: 'Tabs across the top, the address under them.', vtabs: 'The address on top, tabs down the left.', onerow: 'Tabs and the address share one row. The most room for the page.', sidebar: 'Address, space and tabs in one sidebar.' };
  const answersNow = ctx => (ctx.ai.answers ? 'on' : 'off');

  // The Answers question lives in the core-issued place (ctx.aiTurnOnPlace), the one place outside Settings that may
  // turn a model on (ADR-0034 §12).
  // Asked last (founder, 2026-11-04): it says which Profile it is for, in the words the person met on the step before
  // ("into Studio"), and where to change it later.
  function renderAnswers(ctx) {
    const now = answersNow(ctx), r = ctx.root, who = profileName(ctx);
    r.innerHTML = `<div class="dn-page"><div class="dn-page-body ar-card ar-q">${pageHead('<h1 id="ar-q" tabindex="-1" data-tab-title="Set up">Should a model answer when you ask?</h1>')}<p class="ar-sub">For ${esc(who)}, the Profile you are in. Change it any time in Settings › Shape.</p></div></div>`;
    const place = ctx.aiTurnOnPlace('shape-question');
    place.innerHTML = `<div role="radiogroup" class="ar-options ar-two" aria-labelledby="ar-q" data-choice-set data-setting="ai.answers">${ANSWERS.map(o => radio(o, o.value === now)).join('')}</div>`;
    const card = r.querySelector('.ar-card');
    card.append(place);
    card.insertAdjacentHTML('beforeend', `<p class="ar-result" role="status">${now === 'on' ? `Answers on, only in ${esc(who)}.` : `Answers off in ${esc(who)}.`}</p><p class="ar-foot">${buttons({ primary: { label: 'Done', act: 'done' } })}</p>`);
  }
  // The window is the preview: a pick changes the frame at once; the line under the cards names the result in words.
  function renderLayout(ctx) {
    const now = ctx.settings.get('layout');
    ctx.root.innerHTML = `<div class="dn-page"><div class="dn-page-body ar-card ar-q">${pageHead('<h1 id="ar-q" tabindex="-1" data-tab-title="Set up">Where should tabs go?</h1>')}
      <p class="ar-sub">For every space. Change it any time from Browser menu › Layout…; a space can keep its own.</p>
      <div role="radiogroup" class="ar-options ar-four" aria-labelledby="ar-q" data-choice-set data-setting="layout">${ctx.settings.values('layout').map(o => radio({ ...o, what: LAYOUT_WHAT[o.value], pic: layoutPic(o.value) }, o.value === now)).join('')}</div>
      <p class="ar-result" role="status">${esc(ctx.settings.labelOf('layout', now))}, everywhere.</p>
      <p class="ar-foot">${buttons({ primary: { label: 'Next', act: 'next' } })}</p></div></div>`;
  }
  function pickAnswers(ctx, value) {
    const o = ANSWERS.find(x => x.value === value); if (!o) return;
    if (ctx.ai.answers !== o.answers) ctx.settings.set('ai.answers', o.answers, { scope: 'profile', toast: `Answers ${o.answers ? 'on' : 'off'} for ${profileName(ctx)}` });
    ctx.announce(`Answers ${o.answers ? 'on' : 'off'}, now`);
  }

  Dunton.view({
    id: '00-first-run', variant: 'a', name: 'Already set', familiar: 'new', slot: 'page',
    // Order (founder, 2026-11-04): layout → bring over → Answers last. The first run is its own tab from first paint
    // (tabSet empty): no inbox before the person has one.
    states: [
      { id: 'layout', label: 'First paint · Layout offered', tabSet: 'empty' },
      { id: 'import', label: 'Bring over · its own step (Skip / Bring over N things)', tabSet: 'empty' },
      { id: 'answers', label: 'Answers offered · last', tabSet: 'empty' },
      { id: 'declined', label: 'Done · just browsing (never asked again)', tabSet: 'one' },
    ],
    quietState: 'layout', taskState: 'answers',
    settings: ['ai.answers', 'layout'],
    keys: ['Enter'],
    mount(ctx) {
      const imp = importModel(ctx, { firstRun: true });
      const draw = () => refocus(ctx, () => {
        const s = ctx.state;
        if (s === 'answers') renderAnswers(ctx);
        else if (s === 'layout') renderLayout(ctx);
        else if (s === 'import') renderImport(ctx, imp, imp.phase);
        else webPage(ctx);
      });
      roving(ctx.root);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[role="radio"], [data-act]'); if (!b) return;
        if (b.getAttribute('role') === 'radio') {
          const g = b.closest('[role="radiogroup"]').dataset.setting;
          if (g === 'layout') { ctx.settings.set('layout', b.dataset.value, { scope: 'browser' }); ctx.announce(`${ctx.settings.labelOf('layout', b.dataset.value)}, everywhere`); } // no toast: the page shows the result
          else pickAnswers(ctx, b.dataset.value);
          return;
        }
        const act = b.dataset.act;
        if (act === 'next') return ctx.go('00-first-run', { state: K.import.sources.length ? 'import' : 'answers' });
        if (act === 'done') return ctx.go('00-first-run', { state: 'declined' });
        if (importAct(ctx, imp, b)) return;
      }, { signal: ctx.signal });
      for (const id of ['ai.answers', 'layout']) ctx.settings.on(id, () => { if (ctx.state !== 'import') draw(); });
      const asking = s => s === 'answers' || s === 'layout' || s === 'import';
      return {
        setState(s) {
          // A first run has no Project yet: it happens in a plain space, so the frame shows no Project title (UX build 4).
          if (ctx.project) ctx.shell.spaces.activate('studio-general');
          if (s === 'import') imp.reset('select');
          if (asking(s)) ctx.shell.asks.claim('arrival-shape'); else ctx.shell.asks.release('arrival-shape');
          draw();
          if (s === 'answers' || s === 'layout') requestAnimationFrame(() => {
            if (ctx.signal.aborted || ctx.state !== s) return;
            ctx.root.querySelector('[role="radio"][aria-checked="true"]')?.focus();
          });
        },
        update: draw,
        onKey(c) {
          if (c !== 'Enter') return false;
          const a = document.activeElement;
          if (!ctx.root.contains(a) || a.matches('button, [role="radio"], [role="checkbox"]')) return false; // the address field or a control takes it
          if (ctx.state === 'import') return importEnter(ctx, imp);
          ctx.root.querySelector('[data-act="next"], [data-act="done"]')?.click();
          return true;
        },
        unmount() { ctx.shell.asks.release('arrival-shape'); },
      };
    },
  });

  // ── 42 · import: one list whose rows change tense ──────────────────────────────────────────────────────────────
  // Fixture: counts and sources are local until DuntonData.importSources exists (REQUESTS R-42a-1).
  K.import = {
    sources: [{ id: 'chrome-ilinca', name: 'Chrome › Ilinca', empty: false }, { id: 'chrome-work', name: 'Chrome › Work', empty: false }, { id: 'firefox', name: 'Firefox › default', empty: true }, { id: 'safari', name: 'Safari', empty: false }],
    types: [
      { id: 'bookmarks', name: 'Bookmarks', what: '412 bookmarks and folders.', thing: '412 bookmarks', on: true },
      { id: 'history', name: 'History', what: '6,300 pages you visited in the last 90 days.', thing: '6,300 history pages', on: true },
      { id: 'passwords', name: 'Saved passwords', what: '87 passwords. Only in {dest}.', thing: '87 passwords', sensitive: true, confirm: 'Move 87 passwords from {src} into {dest}?', yes: 'Yes, move them' },
      { id: 'sessions', name: 'Signed-in sessions', what: 'Stay signed in to sites the way {src} is.', thing: 'your signed-in sessions', sensitive: true, confirm: 'Copy your signed-in sessions from {src} into {dest}?', yes: 'Yes, copy them' },
      { id: 'extensions', name: 'Extensions', what: '14 extensions. Each asks for its permissions again.', thing: '14 extensions', sensitive: true, confirm: 'Install 14 extensions from {src} into {dest}?', yes: 'Yes, install them' },
    ],
  };
  // One row's tense in each phase. running/stopped/results are a fixed mid-run picture of the fixture.
  const TENSE = {
    running: { bookmarks: ['done', 'Done · 412 bookmarks'], history: ['busy', '2,100 of 6,300'], passwords: ['wait', 'Waiting'] },
    stopped: { bookmarks: ['done', 'Done · 412 bookmarks'], history: ['part', 'Stopped at 2,100 of 6,300'], passwords: ['wait', 'Not started'] },
    results: { bookmarks: ['done', 'Done · 412 bookmarks'], history: ['part', 'Partly · 6,100 of 6,300. 200 had no date, so they stay in {src} only.'], passwords: ['fail', 'Didn’t move · {src} was open, so its passwords were locked. Quit {srcApp} first.'] },
  };
  const GLYPH = { done: '✓', busy: '…', wait: '○', part: '◑', fail: '✕', none: '' };
  const fill = (ctx, m, s) => s.replace(/\{dest\}/g, profileName(ctx)).replace(/\{src\}/g, m.source.name).replace(/\{srcApp\}/g, m.source.name.split(' › ')[0]);

  function importModel(ctx, { firstRun = false } = {}) {
    const m = { firstRun, source: K.import.sources[0], chosen: new Set(['bookmarks', 'history']), confirming: null, phase: 'select', retrying: false };
    m.reset = phase => { m.source = K.import.sources[0]; m.chosen = new Set(['bookmarks', 'history']); m.confirming = null; m.retrying = false; m.phase = phase; if (phase === 'nothing') m.source = K.import.sources.find(s => s.empty); if (phase === 'preview' || phase === 'running' || phase === 'stopped' || phase === 'results') m.chosen.add('passwords'); if (phase === 'confirm') m.confirming = 'passwords'; if (phase === 'confirm') m.phase = 'select'; };
    return m;
  }
  function renderImport(ctx, m, phase) {
    m.phase = phase === 'confirm' || phase === 'preview' || phase === 'source' ? 'select' : phase;
    const dest = profileName(ctx), ph = m.phase;
    const srcBtn = `<button type="button" class="ar-inline" data-act="source" aria-haspopup="menu" aria-label="From: ${esc(m.source.name)}">${esc(m.source.name)}${icon('chevron', 14)}</button>`;
    const destCtl = m.firstRun ? `<b>${esc(dest)}</b>` : `<button type="button" class="ar-inline" data-act="dest" aria-haspopup="menu" aria-label="Into: ${esc(dest)}">${esc(dest)}${icon('chevron', 14)}</button>`;
    let title, label = '', rows = '', foot = '';
    if (ph === 'nothing' || ph === 'none-found') {
      title = ph === 'nothing' ? 'Nothing to bring over.' : 'No other browser was found on this Mac.';
      rows = ph === 'nothing' ? `<p class="ar-plain">${esc(m.source.name)} has no bookmarks, history or saved passwords that Dunton can read.</p>` : '';
      foot = m.firstRun ? buttons({ primary: { label: 'Next', act: 'back' } }) : `<button type="button" class="dk-btn" data-act="back">Back</button>`; // in the first run the flow goes on to Answers
    } else if (ph === 'select') {
      title = `Bring over from ${srcBtn} into ${destCtl}`; // no period: after a picker it read as a stray " ." (review 42/a)
      label = `Bring over from ${m.source.name} into ${dest}`;
      const row = t => {
        const on = m.chosen.has(t.id);
        if (m.confirming === t.id) return `<li class="ar-row ar-confirm"><button type="button" role="checkbox" aria-checked="false" aria-label="${esc(t.name)}" data-type="${t.id}" tabindex="-1"></button><span class="ar-row-name">${esc(t.name)}</span><span class="ar-row-what">${esc(fill(ctx, m, t.confirm))} <button type="button" class="dk-btn" data-act="no">No</button> <button type="button" class="dk-btn dk-primary" data-act="yes" data-type="${t.id}">${esc(t.yes)}</button></span></li>`;
        const what = on && t.sensitive ? `${esc(fill(ctx, m, t.what).split('.')[0])} · will move` : esc(fill(ctx, m, t.what));
        return `<li class="ar-row"><button type="button" role="checkbox" aria-checked="${on}" aria-label="${esc(t.name)}" data-type="${t.id}"></button><span class="ar-row-name">${esc(t.name)}</span><span class="ar-row-what">${what}</span></li>`;
      };
      const plain = K.import.types.filter(t => !t.sensitive), heavy = K.import.types.filter(t => t.sensitive);
      rows = `<ul class="ar-list" role="group" aria-label="What to bring over" data-choice-set>${plain.map(row).join('')}</ul><p class="ar-heavy">Each of these asks you first.</p><ul class="ar-list" role="group" aria-label="These ask you first">${heavy.map(row).join('')}</ul>`;
      const things = K.import.types.filter(t => m.chosen.has(t.id)).map(t => t.thing);
      const list = things.length ? things.slice(0, -1).join(', ') + (things.length > 1 ? ' and ' : '') + things.at(-1) : '';
      const run = { label: `Bring over ${things.length} ${things.length === 1 ? 'thing' : 'things'}`, act: 'run', disabled: !things.length }, skip = m.firstRun ? { label: 'Skip', act: 'skip' } : undefined; // the first run may pass this step; Skip is plain, the main button last
      foot = `<span class="ar-preview">${things.length ? `Writes ${esc(list)} into ${esc(dest)}. Nothing else.` : 'Nothing chosen. Nothing will be written.'}</span>${buttons(m.confirming ? { extra: [skip, run].filter(Boolean) } : { primary: run, secondary: skip })}`; // while a question is open, its Yes is the one filled button
    } else {
      title = { running: `Bringing over from ${esc(m.source.name)} into ${esc(dest)}.`, stopped: 'Stopped. What came over stays.', results: `${K.import.types.some(t => m.chosen.has(t.id) && ['part', 'fail'].includes(TENSE.results[t.id]?.[0])) ? 'Most of it came over' : 'Brought over'} from ${esc(m.source.name)} into ${esc(dest)}.` }[ph]; // honest when a row failed or came over in part (review 42/a)
      const tense = TENSE[ph];
      rows = `<ul class="ar-list ar-tense">${K.import.types.map(t => {
        const [kind, text] = m.chosen.has(t.id) ? (tense[t.id] ?? ['wait', ph === 'results' ? 'Done' : 'Not started']) : ['none', 'Not chosen'];
        const retry = ph === 'results' && kind === 'fail' ? ` <button type="button" class="dk-btn" data-act="retry" data-type="${t.id}">Retry this one</button>` : '';
        const bar = kind === 'busy' ? '<span class="ar-bar" aria-hidden="true"></span>' : '';
        return `<li class="ar-row ar-${kind}"><span class="ar-glyph" aria-hidden="true">${GLYPH[kind]}</span><span class="ar-row-name">${esc(t.name)}</span><span class="ar-row-what">${esc(fill(ctx, m, text))}${retry}</span>${bar}</li>`;
      }).join('')}</ul>`;
      foot = ph === 'running' ? `<button type="button" class="dk-btn" data-act="stop">Stop</button>`
        : ph === 'stopped' ? buttons({ primary: { label: 'Done', act: 'finish' }, secondary: { label: 'Bring over the rest', act: 'rest' } })
        : buttons({ primary: { label: 'Done', act: 'finish' } });
    }
    ctx.root.innerHTML = `<div class="dn-page"><div class="dn-page-body ar-card ar-import" data-phase="${ph}">${pageHead(`<h1 id="ar-q" tabindex="-1" data-tab-title="Bring over"${label ? ` aria-label="${esc(label)}"` : ''}>${title}</h1>`)}${rows}<p class="ar-foot">${foot}</p></div></div>`;
    if (m.confirming) ctx.root.querySelector('[data-act="yes"]')?.focus();
    else if (ph === 'results' || ph === 'stopped') { ctx.root.querySelector('h1')?.focus(); ctx.announce(ctx.root.querySelector('h1').textContent); }
  }
  // Returns true when the click was an import action.
  function importAct(ctx, m, b) {
    const act = b.dataset.act, viewId = m.firstRun ? '00-first-run' : '42-profile-import';
    const redraw = ph => refocus(ctx, () => renderImport(ctx, m, ph ?? m.phase));
    // 42 has a state per phase; the first run keeps every phase inside its one "import" step, and its fixed mid-run
    // picture gives way to the results after a moment.
    const show = ph => {
      if (!m.firstRun) return ctx.go(viewId, { state: ph });
      clearTimeout(m.timer); redraw(ph);
      if (ph === 'running') m.timer = setTimeout(() => { if (!ctx.signal.aborted && ctx.state === 'import' && m.phase === 'running') redraw('results'); }, 1800);
    };
    if (b.getAttribute('role') === 'checkbox' && b.dataset.type) {
      const t = K.import.types.find(x => x.id === b.dataset.type);
      if (m.chosen.has(t.id)) { m.chosen.delete(t.id); redraw(); ctx.announce(`${t.name}, not chosen`); }
      else if (t.sensitive) { m.confirming = t.id; redraw(); }
      else { m.chosen.add(t.id); redraw(); ctx.announce(`${t.name}, chosen`); }
      return true;
    }
    if (act === 'yes') { m.chosen.add(b.dataset.type); m.confirming = null; redraw(); ctx.root.querySelector(`[data-type="${b.dataset.type}"]`)?.focus(); return true; }
    if (act === 'no') { const id = m.confirming; m.confirming = null; redraw(); ctx.root.querySelector(`[data-type="${id}"]`)?.focus(); return true; }
    if (act === 'source') {
      ctx.openMenu(K.import.sources.map(s => ({ label: s.name, role: 'menuitemradio', checked: s.id === m.source.id, src: s })), { at: b, label: 'Bring over from', onPick: it => { m.source = it.src; if (it.src.empty) show('nothing'); else redraw(); } });
      return true;
    }
    if (act === 'dest') {
      const cur = ctx.shell.spaces.current();
      ctx.openMenu(ctx.data.profiles.map(p => ({ label: short(p), role: 'menuitemradio', checked: p.id === ctx.profile.id, p })), { at: b, label: 'Into which Profile', onPick: it => { const sp = ctx.shell.spaces.list().find(s => s.profile === it.p.id && !s.project) ?? ctx.shell.spaces.list().find(s => s.profile === it.p.id); if (sp && sp.id !== cur) ctx.shell.spaces.activate(sp.id); redraw(); } });
      return true;
    }
    if (act === 'run' || act === 'rest') return show('running'), true;
    if (act === 'stop') return show('stopped'), true;
    if (act === 'retry') { ctx.toast('Retrying saved passwords on their own'); return show('running'), true; }
    if (act === 'finish' || act === 'back' || act === 'skip') { if (m.firstRun) ctx.go('00-first-run', { state: 'answers' }); else ctx.openSettings({ search: 'import' }); return true; } // the first run always goes on to Answers
    return false;
  }
  function importEnter(ctx, m) {
    if (m.confirming) { ctx.root.querySelector('[data-act="yes"]')?.click(); return true; }
    const b = ctx.root.querySelector('[data-act="run"], [data-act="finish"]');
    if (b && !b.disabled) b.click();
    return true;
  }

  Dunton.view({
    id: '42-profile-import', variant: 'a', name: 'Already set', familiar: 'new', slot: 'page',
    states: [
      { id: 'source', label: 'Source discovery (menu open)' }, { id: 'select', label: 'Data types · least-sensitive default' },
      { id: 'confirm', label: 'A sensitive type asks first' }, { id: 'preview', label: 'Preview · 3 things chosen' },
      { id: 'running', label: 'Running' }, { id: 'stopped', label: 'Cancelled mid-run' }, { id: 'results', label: 'Per-item results · one failure' },
      { id: 'nothing', label: 'Nothing to bring over' }, { id: 'none-found', label: 'No other browser found' },
    ],
    quietState: 'select', taskState: 'results',
    keys: ['Enter', 'Escape'],
    mount(ctx) {
      const m = importModel(ctx);
      roving(ctx.root);
      ctx.root.addEventListener('click', e => { const b = e.target.closest('[role="checkbox"], [data-act]'); if (b) importAct(ctx, m, b); }, { signal: ctx.signal });
      return {
        setState(s) {
          m.reset(s === 'source' ? 'select' : s);
          renderImport(ctx, m, s);
          if (s === 'source') ctx.root.querySelector('[data-act="source"]')?.click();
        },
        update() { refocus(ctx, () => renderImport(ctx, m, m.confirming ? 'confirm' : m.phase)); },
        onKey(c) {
          if (c === 'Escape') { if (!m.confirming) return false; m.confirming = null; renderImport(ctx, m, 'select'); return true; }
          const a = document.activeElement;
          if (!ctx.root.contains(a) || a.matches('button, [role="checkbox"]')) return false;
          return importEnter(ctx, m);
        },
      };
    },
  });

  // ── 01 · default browser ───────────────────────────────────────────────────────────────────────────────────────
  const linksLabel = ctx => ctx.settings.labelOf('links.external', ctx.settings.get('links.external')).replace(/^A /, 'a ');
  const currentBrowser = ctx => ctx.data.defaultBrowser?.current ?? 'Safari';
  function renderDefault(ctx) {
    const s = ctx.state, r = ctx.root, isDunton = ctx.settings.get('browser.default') === 'dunton';
    if (s === 'not-offered' || s === 'declined') return webPage(ctx);
    if (s === 'offered') r.innerHTML = `<div class="ar-band"><span class="ar-line">Dunton isn’t your default browser.</span><span class="ar-btns"><button type="button" class="dk-btn dk-quiet" data-act="notnow">Not now</button><button type="button" class="dk-btn dk-primary" data-act="make" data-setting="browser.default">Make Dunton the default</button></span></div>`;
    else if (s === 'set') r.innerHTML = `<div class="ar-band"><span class="ar-line">Dunton is your default browser. Links from other apps open in ${esc(linksLabel(ctx))}.</span><span class="ar-btns"><button type="button" class="dk-link" data-act="change" data-setting-entry="links.external">Change</button></span></div>`;
    else if (s === 'unavailable') r.innerHTML = `<div class="ar-band"><span class="ar-line">${ctx.profile.managed ? 'Your organisation sets the default browser.' : 'Your Mac’s settings decide the default browser.'}</span></div>`;
    else if (s === 'pending') {
      r.innerHTML = `<div class="ar-sheet"><p class="ar-line">Choose Dunton in the system window.</p></div>`;
      const sheet = ctx.contentRegion('system-sheet', { sheet: 'default-browser' });
      r.firstElementChild.append(sheet);
      requestAnimationFrame(() => sheet.querySelector('button')?.focus());
    } else { // settings · reverted
      const text = ctx.settings.explain('browser.default').text;
      r.innerHTML = `<div class="ar-card ar-settings"><h1 tabindex="-1">${isDunton ? 'Dunton opens links from other apps.' : `${esc(currentBrowser(ctx))} opens links from other apps.`}</h1>
        <div class="dk-setting"><span class="dk-setting-label">Default browser</span><span class="dk-setting-source">${esc(text)}</span><span class="dk-setting-control">${isDunton ? `<button type="button" class="dk-btn" data-act="revert" data-setting="browser.default">Use ${esc(currentBrowser(ctx))} instead</button>` : `<button type="button" class="dk-btn dk-primary" data-act="make" data-setting="browser.default">Make Dunton the default</button>`}</span></div>
        <p class="ar-plain" data-setting-entry="links.external">${isDunton ? `Links from other apps open in ${esc(linksLabel(ctx))}.` : `Once Dunton is the default, links from other apps open in ${esc(linksLabel(ctx))}.`} <button type="button" class="dk-link" data-act="change">Change</button></p></div>`;
    }
  }
  Dunton.view({
    id: '01-default-browser', variant: 'a', name: 'Already set', familiar: 'chrome',
    states: [
      { id: 'not-offered', label: 'Not yet offered' }, { id: 'offered', label: 'Offered · first link from another app' },
      { id: 'pending', label: 'The system asks' }, { id: 'set', label: 'Set · one page load' }, { id: 'declined', label: 'Declined · never again' },
      { id: 'settings', label: 'Settings row · not default' }, { id: 'reverted', label: 'Reverted' }, { id: 'unavailable', label: 'Unavailable' },
    ],
    quietState: 'offered', taskState: 'pending',
    slot: { default: 'band', 'not-offered': 'page', declined: 'page', pending: 'dialog', settings: 'page', reverted: 'page' },
    settings: ['browser.default'],
    keys: ['Escape', 'Enter'],
    mount(ctx) {
      const draw = () => refocus(ctx, () => renderDefault(ctx));
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-system-choice]'); if (!b) return;
        if (b.dataset.systemChoice) {
          if (b.dataset.systemChoice === 'dunton') { ctx.settings.set('browser.default', 'dunton', { scope: 'browser', toast: 'Dunton is your default browser' }); ctx.go('01-default-browser', { state: 'set' }); }
          else ctx.go('01-default-browser', { state: 'declined' });
          return;
        }
        const act = b.dataset.act;
        if (act === 'make') return ctx.go('01-default-browser', { state: 'pending' });
        if (act === 'notnow') { ctx.announce('Not now. Dunton will not ask again.'); return ctx.go('01-default-browser', { state: 'declined' }); }
        if (act === 'change') return ctx.openSettings({ setting: 'links.external' });
        if (act === 'revert') { ctx.settings.set('browser.default', 'current', { scope: 'browser', toast: `${currentBrowser(ctx)} is your default browser again` }); return draw(); }
      }, { signal: ctx.signal });
      ctx.settings.on('browser.default', draw); ctx.settings.on('links.external', draw);
      return {
        setState(s) {
          if (s === 'set') ctx.settings.set('browser.default', 'dunton', { scope: 'browser', silent: true });
          else if (s === 'reverted') { ctx.settings.reset('browser.default', { scope: 'browser' }); }
          else if (s !== 'pending') ctx.settings.reset('browser.default', { scope: 'browser' });
          draw();
          if (s === 'reverted') ctx.toast(`${currentBrowser(ctx)} is your default browser again`);
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape' && ctx.state === 'offered') { ctx.root.querySelector('[data-act="notnow"]')?.click(); return true; }
          return false;
        },
      };
    },
  });

  // ── 08 · Shape settings: a sentence, then the switches ──────────────────────────────────────────────────────────
  // Off means gone, even here: an off feature is described by what it would do, never named (gone.cjs word rule).
  const FEATURES = {
    answers: [['threads', 'Chats', 'Conversations with a provider, kept with the Project.'], ['lens', 'Reading help', 'Summaries and answers about the page you are reading.'], ['sweep', 'Summarise', 'Summarises what this space kept, with a source for each point.'], ['provider', 'Provider conversations', 'Open your Claude or ChatGPT conversations here.']],
    acts: [['runs', 'Runs', 'Bounded work you start, with a grant and a receipt.'], ['scheduled', 'Scheduled Runs', 'Work that starts at a time you set.'], ['outside', 'Outside agents', 'Agents outside Dunton that ask to use it.']],
  };
  const MASTER_WHAT = { answers: 'A model replies when you ask.', acts: 'A model starts or continues work on its own.' };
  const onCount = (ctx, g) => FEATURES[g].filter(([id]) => ctx.ai.on(id)).length;
  // "Scheduled Runs" names Runs: while Runs is off the row says what it does instead (gone.cjs word rule).
  const nameOk = (ctx, fid) => ctx.ai.on(fid) && !(fid === 'scheduled' && !ctx.ai.on('runs'));
  function shapeTitle(ctx) {
    // UX build 4: no level to name. The sentence says only what a model does for this Profile.
    const who = profileName(ctx), a = ctx.ai.answers, c = ctx.ai.acts;
    return !a && !c ? `In ${who}, nothing answers or acts on its own.` : a && c ? `In ${who}, a model answers when you ask and can work on its own.` : a ? `In ${who}, a model answers when you ask; nothing acts on its own.` : `In ${who}, a model can work on its own; nothing answers.`;
  }
  function masterRow(ctx, g, open) {
    const id = `ai.${g}`, on = ctx.settings.get(id), ex = ctx.settings.explain(id), n = onCount(ctx, g), total = FEATURES[g].length;
    const label = g === 'answers' ? 'Answers' : 'Acts';
    const val = on && n < total ? `${n} of ${total} on` : ex.text;
    const feats = !open ? '' : FEATURES[g].map(([fid, name, what]) => {
      const fon = ctx.ai.on(fid), named = nameOk(ctx, fid);
      return `<div class="ar-feat"><span class="ar-row-name">${named ? esc(name) : fon ? 'On' : 'Off'}</span><span class="ar-row-what">${esc(what)}</span><button type="button" role="switch" class="dk-switch" aria-checked="${fon}" aria-label="${esc(named ? name : what)}" data-feature="${fid}"></button></div>`;
    }).join('');
    return `<div class="ar-master"><span class="ar-row-name">${label}</span><span class="ar-val" data-text="meta">${esc(val)}</span><button type="button" role="switch" class="dk-switch" aria-checked="${!!on}" aria-label="${label}" data-setting="${id}" ${on && n < total ? 'data-mixed' : ''}></button>
      <span class="ar-row-what">${MASTER_WHAT[g]}</span><details class="ar-feats" data-group="${g}" ${open ? 'open' : ''}><summary>${total} features</summary>${feats}</details></div>`;
  }
  function renderProfileShape(ctx, { open = null, withReceipt = false } = {}) {
    const r = ctx.root;
    r.innerHTML = `<div class="ar-card ar-settings"><h1 tabindex="-1">${esc(shapeTitle(ctx))}</h1></div>`;
    const place = ctx.aiTurnOnPlace('shape-question');
    place.innerHTML = masterRow(ctx, 'answers', open === 'answers') + masterRow(ctx, 'acts', open === 'acts');
    r.firstElementChild.append(place);
    if (withReceipt) r.firstElementChild.insertAdjacentHTML('beforeend', `<div class="ar-receipt">${receipt('Today 14:02 · Linear’s agent asked Dunton to act. Acts is off, so nothing ran.')}</div>`);
  }
  function renderProjectShape(ctx) {
    const who = profileName(ctx), p = ctx.project ?? ctx.data.projects[0], off = ctx.settings.get('ai.project') === 'off';
    const anyProfile = ctx.ai.answers || ctx.ai.acts;
    let body = '';
    if (!anyProfile) body = `<p class="ar-plain">Nothing answers or acts on its own in ${esc(who)}, and ${esc(who)} sets the limit. Nothing to change here.</p>`;
    else {
      body = settingRow({ id: 'ai.project', label: 'AI in this Project', values: ctx.settings.values('ai.project') }, ctx.settings.explain('ai.project', { scope: 'project' }));
      if (off) body += `<p class="ar-plain">Everything a model could do here is off for this Project.</p>`;
      else body += ['answers', 'acts'].flatMap(g => FEATURES[g].map(([fid, name, what]) => {
        const prof = ctx.settings.explain(`ai.feature.${fid}`, { scope: 'profile' }).value && ctx.settings.get(`ai.${g}`);
        const here = ctx.ai.on(fid), label = nameOk(ctx, fid) ? name : here ? 'On' : 'Off';
        if (!prof) return `<div class="ar-feat ar-locked"><span class="ar-row-name">Off</span><span class="ar-row-what">${esc(what)} ${esc(who)}: Off. ${esc(who)} sets the limit; nothing to change here.</span></div>`;
        return `<div class="ar-feat"><span class="ar-row-name">${esc(label)}</span><span class="ar-row-what">${esc(what)} ${esc(who)}: On · This Project: ${here ? 'On' : 'Off'}</span><button type="button" class="dk-btn" data-feature="${fid}" data-project="${here ? 'off' : 'inherit'}">${here ? 'Off' : `Same as ${esc(who)}`}</button></div>`;
      })).join('');
    }
    ctx.root.innerHTML = `<div class="ar-card ar-settings"><h1 tabindex="-1"><span data-heft="content">${esc(p.name)}</span> follows ${esc(who)}.</h1>${body}</div>`;
  }
  Dunton.view({
    id: '08-shape', variant: 'a', name: 'Already set', familiar: 'new', slot: 'page',
    states: [
      { id: 'profile-off', label: 'Profile Shape · all off' }, { id: 'profile-answers', label: 'Profile Shape · Answers on, Acts off', needsAI: 'answers' },
      { id: 'profile-mixed', label: 'Profile Shape · Acts mixed, expanded', needsAI: 'acts' },
      { id: 'project', label: 'Project Shape · Chats off here', needsAI: 'answers' }, { id: 'project-locked', label: 'Project row locked by the Profile', needsAI: 'answers' },
      { id: 'receipt', label: 'Refused request receipt' },
    ],
    quietState: 'profile-off', taskState: 'profile-mixed',
    settings: ['ai.answers', 'ai.acts', 'ai.project'],
    mount(ctx) {
      const m = { open: null };
      const draw = () => refocus(ctx, () => {
        const s = ctx.state;
        if (s === 'project' || s === 'project-locked') renderProjectShape(ctx);
        else renderProfileShape(ctx, { open: m.open, withReceipt: s === 'receipt' });
      });
      ctx.root.addEventListener('toggle', e => { const d = e.target; if (!d.matches('details.ar-feats')) return; const g = d.dataset.group; if (d.open && m.open !== g) { m.open = g; draw(); } else if (!d.open && m.open === g) { m.open = null; draw(); } }, { capture: true, signal: ctx.signal });
      // A state only turns things off or resets what this view set before. It never turns anything on (gone.cjs
      // switches features off itself before it renders a state).
      const touched = [];
      const put = (id, v, scope) => { ctx.settings.set(id, v, { scope, silent: true }); touched.push([id, scope]); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[role="radio"], [role="switch"], [data-feature]'); if (!b) return;
        const who = profileName(ctx);
        if (b.getAttribute('role') === 'radio') {
          const id = b.closest('[data-setting]').dataset.setting, v = b.dataset.value === 'true' ? true : b.dataset.value === 'false' ? false : b.dataset.value;
          const scope = id === 'ai.project' ? 'project' : 'profile';
          return ctx.settings.set(id, v, { scope, toast: `${ctx.settings.labelOf(id, v)} ${scope === 'project' ? 'in this Project' : `for ${who}`}` });
        }
        if (b.dataset.setting) { const id = b.dataset.setting, on = ctx.settings.get(id); return ctx.settings.set(id, !on, { scope: 'profile', toast: `${id === 'ai.answers' ? 'Answers' : 'Acts'} ${on ? 'off' : 'on'} for ${who}` }); }
        const fid = `ai.feature.${b.dataset.feature}`;
        if (b.dataset.project) return ctx.settings.set(fid, b.dataset.project === 'off' ? false : true, { scope: 'project', toast: b.dataset.project === 'off' ? 'Off in this Project' : `Same as ${who} in this Project` });
        const on = ctx.settings.explain(fid, { scope: 'profile' }).value;
        return ctx.settings.set(fid, !on, { scope: 'profile', toast: `${on ? 'Off' : 'On'} for ${who}` });
      }, { signal: ctx.signal });
      for (const id of ['ai.answers', 'ai.acts', 'ai.project', ...Object.values(FEATURES).flat().map(([f]) => `ai.feature.${f}`)]) ctx.settings.on(id, draw);
      return {
        setState(s) {
          for (const [id, scope] of touched.splice(0)) ctx.settings.reset(id, { scope });
          m.open = s === 'profile-mixed' ? 'acts' : null;
          if (s === 'project' || s === 'project-locked') { if (!ctx.project) ctx.shell.spaces.activate('studio-halden'); }
          if (s === 'profile-answers') put('ai.acts', false, 'profile');
          if (s === 'profile-mixed') put('ai.feature.scheduled', false, 'profile');
          if (s === 'project') put('ai.feature.threads', false, 'project');
          if (s === 'project-locked') put('ai.feature.threads', false, 'profile');
          draw();
        },
        update: draw,
        unmount() { for (const [id, scope] of touched.splice(0)) ctx.settings.reset(id, { scope }); },
      };
    },
  });
})();
