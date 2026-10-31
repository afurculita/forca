// The review panel: review tooling (not the product's side panel), outside the simulated window, greyscale, ≤ 8 controls visible at once.
// Closed: one handle "Heft 31 · Reach 82". Open: Preset, This view (variant + state), Frame; everything else in More.
// Keys while the panel has focus: [ ] variant, , . state, 1–4 frame, T theme, G greyscale, D density, W width. ⌃\ toggles.
(() => {
  const { esc, icon } = DuntonKit;
  const FRAMES = [['strip', 'Tab strip', 'tabsTop'], ['vtabs', 'Vertical tabs', 'tabsSide'], ['onerow', 'One row', 'oneRow'], ['sidebar', 'Sidebar only', 'sidebar']];
  const WIDTH_LABEL = { 1440: '1440 × 900', 1280: '1280 × 800', 960: '960 × 700', 1024: '13-inch, large text' };
  let el, open = false;
  const P = () => Dunton.router.params();
  const route = () => Dunton.router.current() ?? { view: '02-frame', letter: 'core', state: 'rest', p: {} };

  function setMix(viewId, letter) {
    const mix = Dunton.router.variantsMap(P().variants); mix[viewId] = letter;
    Dunton.router.set({ variants: Object.entries(mix).map(([k, v]) => `${k}.${v}`).join(',') });
  }
  function applyPreset(id) {
    const pr = Dunton.presets.get(id); if (!pr) return;
    let mix = pr.variants ?? '';
    if (pr.computed) mix = calmestMix();
    if (pr.stored) { try { const last = localStorage.getItem('dn.founderLast'); if (last) { location.hash = last; return; } } catch {} return Dunton.toast('No link copied yet'); }
    if (pr.familiar) mix = [...Dunton.facts.keys()].map(v => { const l = Dunton.lettersFor(v).find(x => pr.familiar.includes(Dunton.variant(v, x).familiar)); return l ? `${v}.${l}` : null; }).filter(Boolean).join(',');
    const r = route();
    const p = { ...P(), variants: mix, ...(pr.axes.frame ? { frame: pr.axes.frame } : {}), ...(pr.axes.newTabs ? { newTabs: pr.axes.newTabs } : {}), ...(pr.axes.runAccess ? { runAccess: pr.axes.runAccess } : {}) };
    location.hash = Dunton.router.build(r.view, Dunton.router.letterFor(r.view, { view: '', letter: '', p }) ?? '', p);
  }
  function calmestMix() { // lowest worst-state Heft per view among measured variants
    const rows = window.DN_LEDGER?.rows ?? {}; const best = {};
    for (const [key, r] of Object.entries(rows)) { const [v, l] = key.split('/'); if (!best[v] || r.worst < best[v].worst) best[v] = { l, worst: r.worst ?? r.heft }; }
    return Object.entries(best).map(([v, b]) => `${v}.${b.l}`).join(',');
  }

  function html() {
    const r = route(), p = P();
    const def = r.view === 'settings' ? SettingsPage.def : Dunton.variant(r.view, r.letter);
    const letters = r.view === 'settings' ? [] : Dunton.lettersFor(r.view);
    const states = def?.states ?? [];
    const frame = Dunton.settings.get('frame');
    const fact = Dunton.facts.get(r.view);
    const m = Meter.last();
    const handle = m ? `Heft ${m.window.heft} · ${m.reach.label}${m.reach.blocked ? ` · ${m.reach.blocked} paths blocked` : ''}` : 'Measuring…';
    const sel = (label, act, opts, value, extra = '') => `<label class="tw-row"><span>${esc(label)}</span><select data-act="${act}" ${extra}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
    const chk = (label, act, on) => `<label class="tw-check"><input type="checkbox" data-act="${act}" ${on ? 'checked' : ''}> ${esc(label)}</label>`;
    const more = `
      ${sel('New tabs show', 'newTabs', [['', 'Home (not chosen yet)'], ['home', 'Home'], ['palette', 'The palette']], p.newTabs ?? '')}
      ${sel('How much Dunton shows', 'level', [['', 'Just a browser (not chosen yet)'], ['minimal', 'Just a browser'], ['standard', 'Browser and Projects']], p.level ?? '')}
      <div class="tw-pair">${chk('Answers', 'answers', /answers/.test(p.ai ?? ''))}${chk('Agent Runs', 'acts', /acts/.test(p.ai ?? ''))}</div>
      ${sel('Theme', 'theme', [['cream', 'Cream'], ['ink', 'Ink'], ['paper', 'Paper']], p.theme ?? 'cream')}
      ${sel('Run access', 'runAccess', [['may-send', 'Also send'], ['read-only', 'Read and fill']], p.runAccess ?? 'may-send')}
      <div class="tw-pair">${chk('Compact', 'density', p.density === 'compact')}${chk('Greyscale', 'greyscale', p.greyscale === 'on')}</div>
      ${sel('Window', 'width', Object.entries(WIDTH_LABEL), p.width ?? 1440)}
      ${(() => { const list = [...Dunton.treatments.values()].filter(t => !t.frames || t.frames.includes(p.frame ?? Dunton.settings.get('frame'))); return list.length ? sel('Frame look', 'frameLook', [['', 'Plain'], ...list.map(t => [t.id, t.name])], p.frameLook ?? '') : ''; })()}
      ${sel('Tabs', 'tabSet', [['day1', 'Day 1 (6 tabs)'], ['month3', 'Month 3 (40 tabs)'], ['one', 'One tab']], p.tabSet ?? 'day1')}
      ${sel('Frame for', 'scope', [['browser', 'All Profiles'], ['profile', `${DuntonKit.short(DuntonKit.profileOf(Dunton.settings.context().space))} only`], ['space', 'This space only']], p.frameSpace ? 'space' : p.frameProfile ? 'profile' : 'browser')}
      <p class="tw-note">${esc(Dunton.settings.explain('frame', { scope: 'space' }).text)}</p>
      ${sel('Tour', 'tour', [['', 'Run a tour…'], ...Tours.list().map(t => [t.id, t.title])], '')}
      <label class="tw-row"><span>All views</span><input type="search" data-act="catalog" placeholder="Search the catalog"></label>
      <button type="button" class="dk-btn" data-act="copy">Copy link</button>
      ${Meter.detailsHTML()}`;
    return `
      <button type="button" class="tw-handle" data-act="toggle" aria-expanded="${open}" aria-controls="tw-sheet">${esc(handle)}</button>
      <div class="tw-sheet" id="tw-sheet" ${open ? '' : 'hidden'} role="group" aria-label="Review controls">
        <div class="tw-tour" ${Tours.current() ? '' : 'hidden'}></div>
        ${sel('Preset', 'preset', [['', 'Choose a preset…'], ...[...Dunton.presets.values()].map(x => [x.id, `${x.name}${x.provisional ? ' (provisional)' : ''}`])], '')}
        <div class="tw-view"><span class="tw-title">${esc(fact?.title ?? (r.view === 'settings' ? 'Settings' : r.view))}</span>
          ${letters.length > 1 ? sel('Variant', 'variant', letters.map(l => [l, `${l.toUpperCase()} · ${Dunton.variant(r.view, l).name}`]), r.letter, 'aria-label="Variant"') : ''}
          ${states.length > 1 ? sel('State', 'state', states.map(s => [s.id, s.label]), r.state, 'aria-label="State"') : ''}</div>
        <div class="tw-frames" role="radiogroup" aria-label="Frame">${FRAMES.map(([v, l, ic]) => `<button type="button" role="radio" aria-checked="${frame === v}" data-act="frame" data-value="${v}" title="${esc(l)}">${icon(ic, 18)}<span>${esc(l)}</span></button>`).join('')}</div>
        <p class="tw-note" data-self></p>
        <details class="tw-more"><summary>More</summary>${more}</details>
      </div>`;
  }
  function draw() {
    if (!el) return;
    const moreOpen = el.querySelector('.tw-more')?.open;
    const focused = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.act : null;
    el.innerHTML = html();
    if (moreOpen) el.querySelector('.tw-more').open = true;
    if (focused) el.querySelector(`[data-act="${focused}"]`)?.focus();
    const t = Tours.current();
    if (t) { const box = el.querySelector('.tw-tour'); const s = t.tour.steps[t.i]; box.innerHTML = `<span>${esc(t.tour.title)} · ${t.i + 1}/${t.tour.steps.length}</span><p>${esc(s?.narration ?? '')}</p><button type="button" class="dk-btn" data-act="tour-next" aria-label="Next step">▸</button><button type="button" class="dk-btn dk-quiet" data-act="tour-stop">Stop</button>`; }
    const self = el.querySelector('[data-self]');
    if (self && open && el.querySelector('.tw-more')?.open === false) { const h = DuntonHeft.measureRoot(el, 'side-panel'); self.textContent = `This panel: Heft ${h.heft} · ${h.band}`; el.dataset.selfHeft = h.heft; }
  }
  function onChange(e) {
    const t = e.target, act = t.dataset.act, p = P(), r = route();
    if (act === 'preset') return applyPreset(t.value);
    if (act === 'variant') { setMix(r.view, t.value); return Dunton.router.go(r.view, { variant: t.value, state: r.state }); }
    if (act === 'state') return Dunton.router.go(r.view, { variant: r.letter, state: t.value });
    if (['newTabs', 'level', 'theme', 'width', 'tabSet', 'frameLook', 'runAccess'].includes(act)) return Dunton.router.set({ [act]: t.value || null, ...(act === 'width' && t.value === '1024' ? { textSize: 'larger' } : {}) });
    if (act === 'answers' || act === 'acts') { const a = act === 'answers' ? t.checked : /answers/.test(p.ai ?? ''), c = act === 'acts' ? t.checked : /acts/.test(p.ai ?? ''); return Dunton.router.set({ ai: a && c ? 'answers,acts' : a ? 'answers' : c ? 'acts' : 'off' }); }
    if (act === 'density') return Dunton.router.set({ density: t.checked ? 'compact' : null });
    if (act === 'greyscale') return Dunton.router.set({ greyscale: t.checked ? 'on' : null });
    if (act === 'scope') { const f = Dunton.settings.get('frame'); return Dunton.router.set({ frameProfile: t.value === 'profile' ? f : null, frameSpace: t.value === 'space' ? f : null }); }
    if (act === 'tour' && t.value) return Tours.start(t.value);
  }
  function onClick(e) {
    const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const act = b.dataset.act;
    if (act === 'toggle') { open = !open; return draw(); }
    if (act === 'frame') { const sc = P().frameSpace ? 'frameSpace' : P().frameProfile ? 'frameProfile' : 'frame'; return Dunton.router.set({ [sc]: b.dataset.value }); }
    if (act === 'copy') { const link = location.href; try { localStorage.setItem('dn.founderLast', location.hash); } catch {} navigator.clipboard?.writeText(link).catch(() => {}); return Dunton.toast('Link copied'); }
    if (act === 'tour-next') return Tours.next();
    if (act === 'tour-stop') return Tours.stop();
  }
  function onKey(e) {
    if (e.ctrlKey && e.key === '\\') { e.preventDefault(); open = !open; draw(); if (open) el.querySelector('select, button')?.focus(); return; }
    if (!el.contains(document.activeElement) || e.target.matches('input[type=search]') || e.metaKey || e.ctrlKey || e.altKey) return;
    const r = route(), p = P(), def = Dunton.variant(r.view, r.letter);
    const k = e.key;
    const cyc = (list, cur, d) => list[(list.indexOf(cur) + d + list.length) % list.length];
    if (k === '[' || k === ']') { const ls = Dunton.lettersFor(r.view); if (ls.length > 1) { const l = cyc(ls, r.letter, k === ']' ? 1 : -1); setMix(r.view, l); Dunton.router.go(r.view, { variant: l, state: r.state }); } }
    else if ((k === ',' || k === '.') && def) Dunton.router.go(r.view, { variant: r.letter, state: cyc(def.states.map(s => s.id), r.state, k === '.' ? 1 : -1) });
    else if (/^[1-4]$/.test(k)) Dunton.router.set({ frame: FRAMES[+k - 1][0] });
    else if (k === 't' || k === 'T') Dunton.router.set({ theme: cyc(['cream', 'ink', 'paper'], p.theme ?? 'cream', 1) });
    else if (k === 'g' || k === 'G') Dunton.router.set({ greyscale: p.greyscale === 'on' ? null : 'on' });
    else if (k === 'd' || k === 'D') Dunton.router.set({ density: p.density === 'compact' ? null : 'compact' });
    else if (k === 'w' || k === 'W') Dunton.router.set({ width: cyc(['1440', '1280', '960', '1024'], p.width ?? '1440', 1) });
    else return;
    e.preventDefault();
  }
  function mount() {
    el = document.createElement('div'); el.className = 'dn-review';
    document.body.append(el);
    el.addEventListener('change', onChange);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.act === 'catalog') Dunton.router.go('catalog', { search: e.target.value }); });
    document.addEventListener('keydown', onKey);
    for (const t of ['route', 'meter', 'tour', 'notice']) Dunton.bus.on(t, draw);
    draw();
  }
  window.ReviewPanel = { mount, draw, isOpen: () => open };
})();
