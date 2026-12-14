// Router: the whole combination lives in the hash, readable and validated. Unknown parts are dropped with a notice.
//   #/<view>/<letter>?state=find&layout=vtabs&layoutProfile=&layoutSpace=&newTabs=palette&ai=answers,acts
//     &textSize=larger&profileColour=off&theme=ink&density=compact&greyscale=on&width=960&tabSet=month3&space=studio-general
//     &variants=arrival.a,routing.d,03-home.c&frameLook=&tour=monday:3&screenshot=on&config=heaviest
//   #/settings?search=…&setting=…     #/catalog?search=…
//   #/17d-run-review?state=handoff&input=…   #/06-threads?state=…&input=… : the words the person typed in ⌘K ("Start a Run: “…”",
//   "Ask about this page") go with the move, so the view they open holds those words, never a fixture's (R-ux2-P5-1). A move
//   that does not name an input drops it.
// Review axes map to settings at their scope (layout = the browser default, layoutProfile = this Profile, layoutSpace = this space).
// Render sequence (core/API.md § 3): axes and context → chrome → views (ctx refreshed, update(), setState()).
(() => {
  const WIDTHS = { 1440: [1440, 900], 1280: [1280, 800], 960: [960, 700], 1024: [1024, 640] };
  const THEMES = { cream: null, ink: 'dark', paper: 'paper' };
  const AXES = ['state', 'layout', 'layoutProfile', 'layoutSpace', 'newTabs', 'ai', 'textSize', 'profileColour', 'theme', 'density', 'greyscale', 'width', 'tabSet', 'space', 'scope', 'variants', 'frameLook', 'runAccess', 'tour', 'search', 'setting', 'input', 'screenshot', 'config'];
  const AI_VALUES = { off: [false, false], answers: [true, false], acts: [false, true], 'answers,acts': [true, true] };
  let cur = null;
  let applying = false;

  function parse(hash = location.hash) {
    const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
    const [view = '', letter = ''] = path.split('/');
    const p = Object.fromEntries(new URLSearchParams(query));
    for (const k of Object.keys(p)) if (!AXES.includes(k)) { Dunton.notice(`Dropped unknown link part "${k}"`); delete p[k]; }
    if (p.ai && !AI_VALUES[p.ai]) { Dunton.notice(`Dropped ai=${p.ai} (off, answers, acts or answers,acts)`); delete p.ai; }
    if (p.runAccess && !Dunton.RUN_ACCESS.some(o => o.value === p.runAccess)) { Dunton.notice(`Dropped runAccess=${p.runAccess} (may-send or read-only)`); delete p.runAccess; }
    if (p.config === 'heaviest') Object.assign(p, { ai: 'answers,acts', layout: p.layout ?? 'vtabs' }); // the default space is in a Project, so its chrome shows
    return { view: view || '02-frame', letter, p };
  }
  const build = (view, letter, p) => {
    const q = new URLSearchParams(); for (const k of AXES) if (p[k] != null && p[k] !== '') q.set(k, p[k]);
    const s = q.toString().replace(/%2C/g, ',').replace(/%3A/g, ':');
    return `#/${view}${letter ? `/${letter}` : ''}${s ? `?${s}` : ''}`;
  };
  const variantsMap = v => Object.fromEntries((v ?? '').split(',').filter(Boolean).map(x => { const i = x.lastIndexOf('.'); return [x.slice(0, i), x.slice(i + 1)]; }));

  // Off means gone, tabs included: a state whose AI master is off, or a view that only exists with Runs on (50–53 and 17d),
  // gets the tab "Turned off", never its sitemap title (REQUESTS R-project-ops-d-1, 50-run-context).
  const offTitle = (def, state) => { const g = def.states.find(s => s.id === state)?.needsAI; return (g && !Frame.aiGroupOn(g)) || (Dunton.FEATURE_VIEWS[def.id] && !Frame.aiOn(Dunton.FEATURE_VIEWS[def.id])) ? 'Turned off' : null; };
  function letterFor(viewId, route = cur) {
    const have = Dunton.lettersFor(viewId);
    if (!have.length) return null;
    if (route && route.view === viewId && have.includes(route.letter)) return route.letter;
    const mix = variantsMap(route?.p?.variants);
    const rec = variantsMap(Dunton.presets.get('rec')?.variants);
    const cl = Dunton.facts.get(viewId)?.cluster;
    // A cluster build is one lane per letter: a sibling view follows the letter of the variant on screen (REQUESTS R-52d-2),
    // so its frame hooks, bands and plates never render beside another lane's. Round-1 views (everyday, frame) are separate designs.
    const lane = route && route.view !== viewId && !['everyday', 'frame'].includes(cl) && Dunton.facts.get(route.view)?.cluster === cl ? route.letter : null;
    for (const l of [mix[viewId], mix[cl], lane, rec[viewId], rec[cl]]) if (l && have.includes(l)) return l;
    return have[0];
  }

  // Axis params → settings (silent: these are the reviewer's choices, not the person's actions).
  let first = true;
  function applyAxes(p) {
    const s = Dunton.settings;
    const sp = DuntonKit.space(p.space) ? p.space : 'studio-halden';
    if (p.space && !DuntonKit.space(p.space)) Dunton.notice(`Unknown space "${p.space}"`);
    if (first) { s.clearAll(); first = false; }
    const space = DuntonKit.space(sp);
    s.setContext({ space: sp, profile: space.profile, project: space.project ?? null });
    const val = (id, v) => (v === undefined || s.values(id).some(o => o.value === v) ? v : (Dunton.notice(`Dropped ${id}=${v}`), undefined));
    const want = (id, scope, v) => { v = val(id, v); if (s.raw(id, scope) !== v) s.set(id, v, { scope, silent: true }); };
    want('layout', 'browser', p.layout); want('layout', 'profile', p.layoutProfile); want('layout', 'space', p.layoutSpace);
    want('newView', 'browser', p.newTabs === 'home' ? 'tab' : p.newTabs === 'palette' ? 'palette' : undefined);
    // A grant holds what the Run may do. A link (the review panel's switch) sets it; a person's own pick survives their moves.
    if (!movedByPerson) Frame.setRunAccess(p.runAccess ?? Dunton.RUN_ACCESS_DEFAULT);
    const [a, c] = AI_VALUES[p.ai] ?? [undefined, undefined];
    want('ai.answers', 'profile', a); want('ai.acts', 'profile', c);
    want('text.size', 'browser', p.textSize);
    want('profile.colour', 'profile', p.profileColour === 'off' ? false : undefined);
    return sp;
  }
  // A setting the person changed in the prototype that is also an axis goes back into the link.
  function axesFromSettings(p) {
    const s = Dunton.settings, out = { ...p };
    out.layout = s.raw('layout', 'browser'); out.layoutProfile = s.raw('layout', 'profile'); out.layoutSpace = s.raw('layout', 'space');
    const nv = s.raw('newView', 'browser'); out.newTabs = nv === 'tab' ? 'home' : nv;
    // An AI master turned off for All Profiles (founder, 2026-10-31) is off in the link too, so a reload keeps it off here.
    const master = id => (s.raw(id, 'browser') === false ? false : s.raw(id, 'profile'));
    const a = master('ai.answers'), c = master('ai.acts');
    out.ai = a === undefined && c === undefined ? undefined : Object.keys(AI_VALUES).find(k => AI_VALUES[k][0] === !!a && AI_VALUES[k][1] === !!c);
    out.textSize = s.raw('text.size', 'browser'); out.profileColour = master('profile.colour') === false ? 'off' : undefined; // an All Profiles "Off" (its default scope, ux3 FA7) stays off too
    delete out.config;
    return out;
  }

  let personMove = false, movedByPerson = false; // router.go, not a typed or tool-set link: a live grant goes with the person (Frame.keepGrant)
  function render() {
    if (applying) return;
    movedByPerson = personMove; personMove = false;
    const r = parse();
    const root = document.documentElement;
    const theme = THEMES[r.p.theme] !== undefined ? r.p.theme : 'cream';
    if (THEMES[theme]) root.dataset.theme = THEMES[theme]; else delete root.dataset.theme;
    root.dataset.protoTheme = theme;
    if (r.p.density === 'compact') root.dataset.density = 'compact'; else delete root.dataset.density;
    if (r.p.greyscale === 'on') root.dataset.grey = ''; else delete root.dataset.grey;
    if (r.p.screenshot === 'on') root.dataset.shot = ''; else delete root.dataset.shot;

    if (r.view === 'catalog') { cur = { ...r, letter: '', state: '' }; Catalog.show(r.p.search ?? ''); Dunton.bus.emit('route', cur); return ready(); }
    Catalog.hide();

    // 1. review axes and context (no view hears about the intermediate steps)
    applying = true;
    let def, state;
    try {
      const sp = applyAxes(r.p);
      const [w, h] = WIDTHS[r.p.width] ?? WIDTHS[1440];
      const win = Frame.el();
      win.style.setProperty('--win-w', `${w}px`); win.style.setProperty('--win-h', `${h}px`);
      win.toggleAttribute('data-narrow', w <= 1100);
      root.dataset.mode = innerWidth > w + 40 || innerHeight > h + 40 ? 'review' : 'fit';
      Frame.setTabSet(['month3', 'one', 'empty'].includes(r.p.tabSet) ? r.p.tabSet : 'day1');
      Frame.setSpace(sp);

      if (r.view === 'settings') def = SettingsPage.def;
      else {
        if (!Dunton.facts.has(r.view)) { Dunton.notice(`Unknown view "${r.view}"`); r.view = '02-frame'; }
        const letter = r.letter && Dunton.variant(r.view, r.letter) ? r.letter : (r.letter && Dunton.notice(`No variant ${r.view}/${r.letter} yet`), letterFor(r.view, { ...r, letter: '' }));
        def = letter && Dunton.variant(r.view, letter);
        if (!def) def = { id: r.view, variant: 'none', name: 'Not built', slot: { default: 'page' }, layouts: Dunton.LAYOUTS, states: [{ id: 'none', label: 'Not built' }], quietState: 'none', taskState: 'none', mount: ctx => { ctx.root.innerHTML = `<div class="fr-notbuilt"><b>${DuntonKit.esc(Dunton.facts.get(r.view)?.title ?? r.view)}</b> is not built yet. Its cluster builds it in a later wave.</div>`; } };
      }
      state = def.states.some(s => s.id === r.p.state) ? r.p.state : (r.p.state && Dunton.notice(`Unknown state "${r.p.state}" for ${def.id}`), def.quietState);
      const own = def.states.find(s => s.id === state)?.tabSet; // a state may start from its own tabs (one, empty) unless the link names a set
      if (own && !r.p.tabSet) Frame.setTabSet(own);
      cur = { view: def.id, letter: def.variant, state, p: r.p };
      if (Dunton.slotFor(def, state) === 'page' && def.id !== '02-frame') { const fact = Dunton.facts.get(def.id); const ownTitle = def.tabTitle ?? fact?.heading ?? fact?.title ?? def.id; Frame.ensureViewTab(def.id, def.id === 'settings' ? 'Settings' : def.id === '03-home' ? 'Home' : offTitle(def, state) ?? ownTitle, ownTitle); }
      else if (Frame.state().tabs[Frame.state().active]?.view) Frame.setActiveTab(t => !t.view);
    } finally { applying = false; }
    // 2. chrome  3. views
    Frame.render();
    Frame.show(def, state); // a view that stays gets its ctx refreshed, update() if the context changed, then setState()
    Dunton.bus.emit('route', cur);
    ready();
  }
  function ready() {
    window.DN_READY = false;
    document.fonts.ready.then(() => requestAnimationFrame(() => requestAnimationFrame(() => { window.DN_RENDERS = (window.DN_RENDERS ?? 0) + 1; window.DN_READY = true; Dunton.bus.emit('ready', cur); })));
  }

  function go(view, { state, variant, search, setting, scope, input, replace = false } = {}) {
    personMove = true;
    const r = parse();
    const p = { ...axesFromSettings(r.p), state, search, setting, scope, input };
    if (view === 'settings' || view === 'catalog') delete p.state;
    const letter = view === 'settings' || view === 'catalog' ? '' : variant ?? letterFor(view, { ...r, view: r.view, p: r.p }) ?? '';
    const next = build(view, letter, p);
    if (replace) { history.replaceState(null, '', next); render(); } else if (next !== location.hash) location.hash = next; else render();
  }
  // Keep the link true when the person changes an axis-backed setting inside the prototype.
  Dunton.bus.on('setting', e => {
    if (applying || e.silent) return;
    if (!['layout', 'newView', 'ai.answers', 'ai.acts', 'text.size', 'profile.colour'].includes(e.id)) return;
    const r = parse(); history.replaceState(null, '', build(r.view, r.letter, axesFromSettings(r.p)));
    Dunton.bus.emit('route', cur);
  });

  // A space the person switched to (a switcher, Home) goes into the link too, so the next route keeps it.
  Dunton.bus.on('space', e => {
    if (applying) return;
    const r = parse(); history.replaceState(null, '', build(r.view, r.letter, { ...axesFromSettings(r.p), space: e.id === 'studio-halden' ? undefined : e.id }));
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', () => { const [w, h] = WIDTHS[parse().p.width] ?? WIDTHS[1440]; document.documentElement.dataset.mode = innerWidth > w + 40 || innerHeight > h + 40 ? 'review' : 'fit'; });
  Dunton.router = { parse, build, render, go, letterFor, variantsMap, movedByPerson: () => movedByPerson, current: () => cur, params: () => parse().p, isApplying: () => applying, WIDTHS, THEMES, AI_VALUES,
    set(patch) { const r = parse(); const p = { ...r.p, ...patch }; for (const k of Object.keys(p)) if (p[k] == null || p[k] === '') delete p[k]; location.hash = build(r.view, r.letter, p); } };
})();
