// Dunton unified prototype: the global registry, the settings store, the key grammar, the fixture clock and the bus.
// Classic script (file:// blocks ES modules). The contract for builders is core/API.md. Integrator-owned.
(() => {
  // Author lanes (synthesis §3). Reviewers do not open authors.json; the review panel never shows authors.
  const LANES = { a: 'fable', b: 'fable', c: 'fable', d: 'opus', e: 'opus', f: 'opus', g: 'astra', h: 'astra', i: 'astra', core: 'integrator' };
  // Where a view can render. Each slot holds one view at a time (core/API.md § 4).
  const SLOTS = ['page', 'overlay', 'side-panel', 'band', 'dialog'];
  const LAYOUTS = ['strip', 'onerow', 'vtabs', 'sidebar'];
  const AI_GROUPS = ['answers', 'acts'];
  // Where AI may be turned on (ADR-0034 §12, founder 2026-10-28, REQUESTS R-9): Settings, and the first-run Shape question
  // ("Projects and AI") inside a core-issued place (ctx.aiTurnOnPlace) in these views only. Everywhere else it is refused.
  const AI_TURN_ON_PLACES = Object.freeze({ settings: Object.freeze(['settings']), 'shape-question': Object.freeze(['00-first-run', '08-shape']) });

  // ── key grammar: modifiers in this order, then one key name. Reserved chords belong to the frame. ──
  const KEY_NAMES = '[A-Z0-9]|Enter|Escape|Tab|Space|Backspace|Delete|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Home|End|PageUp|PageDown|F[1-9]|F1[0-2]|Comma|Period|Slash|Backslash|Minus|Equal|BracketLeft|BracketRight|ContextMenu';
  const KEY_COMBO = new RegExp(`^(Control\\+)?(Alt\\+)?(Shift\\+)?(Meta\\+)?(${KEY_NAMES})$`);
  const KEY_RELEASE = /^(Control|Alt|Shift|Meta)$/;
  // Frame chords a summoned window-like view (a Glance) may take while focus is inside it: close, address, regions.
  const WINDOW_KEYS = ['Meta+W', 'Control+W', 'Meta+L', 'Control+L', 'F6', 'Shift+F6'];
  // Chords already given to a view (API.md § 6), so two clusters never pick the same one.
  const RUN_VIEWS = ['50-run-context', '51-lease-grant', '52-lease-audit', '53-brokered-actions'];
  const RUN_ONLY_VIEWS = [...RUN_VIEWS, '17d-run-review']; // views that exist only with Runs on
  // Views that are one AI feature: with it off the view never mounts and its tab reads "Turned off" (R-fix-threads-knowledge-1).
  const FEATURE_VIEWS = { ...Object.fromEntries(RUN_ONLY_VIEWS.map(id => [id, 'runs'])), '06-threads': 'threads', '19-provider-binding': 'provider' };
  // What a grant holds; the ids are internal. The words are the grant rows' own (kit accessPicker, OA6, R-ux2-p2-2): each
  // row says the whole of what the Run may do, so neither reads as a toggle. The default is "Read and fill only" (founder,
  // 2026-10-31; it was may-send since 2026-10-30). Written here once: frame, router, presets and review panel read it.
  const RUN_ACCESS = [{ value: 'read-only', label: 'Read and fill only' }, { value: 'may-send', label: 'Read, fill and send' }];
  const RUN_ACCESS_DEFAULT = 'read-only';
  // Where a setting applies, in the captions' words (§ 4). The browser scope reaches every Profile (founder, 2026-10-31).
  const SCOPE_LABEL = Object.freeze({ browser: 'All Profiles', space: 'Only in this space', project: 'Only in this Project' });
  const ASSIGNED_KEYS = Object.freeze({ 'Alt+Space': ['10-switcher'], 'Control+Meta+R': ['70-lens'], 'Control+Alt+Period': RUN_VIEWS, 'Alt+Meta+Period': RUN_VIEWS });
  const RESERVED = ['T', 'L', 'K', 'W', 'N', 'Comma'].flatMap(k => [`Meta+${k}`, `Control+${k}`]).concat(['Shift+Meta+A', 'Control+Shift+A', 'Control+Backslash', 'F6', 'Shift+F6', 'Shift+F10', 'ContextMenu', 'Meta+BracketLeft', 'Meta+BracketRight']); // ⌘[ ⌘]: Back and Forward (a split claims them with page.onNav)
  const summonChordsOf = v => (Array.isArray(v.summonKeys) ? v.summonKeys : Object.keys(v.summonKeys ?? {}));
  const summonStateOf = (v, chord) => (Array.isArray(v.summonKeys) ? v.summonState : v.summonKeys?.[chord] ?? null);
  const TAB_SETS = ['day1', 'month3', 'one', 'empty']; // starting tabs: the link's tabSet, else the state's own (states[].tabSet)
  const comboOf = e => {
    let k = { ',': 'Comma', '\\': 'Backslash', ' ': 'Space', '.': 'Period', '/': 'Slash', '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight' }[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key);
    if (KEY_RELEASE.test(k)) return k; // a bare modifier (keyup of Alt, for example)
    if (e.code === 'Space') k = 'Space'; // macOS Option+Space types a no-break space
    else if (e.altKey && /^(Key[A-Z]|Digit[0-9])$/.test(e.code ?? '')) k = e.code.replace(/^Key|^Digit/, ''); // Option+K types ˚: the physical key names the chord
    return [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Meta', k].filter(Boolean).join('+');
  };

  const listeners = new Map();
  const bus = {
    on(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); return () => listeners.get(type).delete(fn); },
    emit(type, detail) { for (const fn of [...(listeners.get(type) ?? [])]) { try { fn(detail); } catch (e) { console.error(e); } } },
  };
  const notices = [];
  const notice = msg => { notices.push(msg); bus.emit('notice', msg); };

  // ── view facts (core/views.js) and variants (views/**, ports/**) ──
  const facts = new Map();
  const variants = new Map();
  const paths = new Map();
  const treatments = new Map();
  const tours = new Map();
  const presets = new Map();
  const commands = new Map();
  const frameHooks = [];
  const slug = s => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const ONE = new URL('..', document.currentScript?.src ?? location.href).href; // one/
  const fileOf = () => { const src = document.currentScript?.src ?? ''; return src.startsWith(ONE) ? src.slice(ONE.length) : src; };

  function defineViews(list) {
    for (const f of list) facts.set(f.id, { ...f, states: (f.states ?? []).map(label => ({ id: slug(label), label })) });
  }

  // Dunton.view({...}): one call per variant. Invalid definitions are refused with a visible notice, never half-loaded.
  function view(def) {
    const where = `${def?.id}/${def?.variant}`;
    const fail = msg => { notice(`View ${where} refused: ${msg}`); return false; };
    if (!def || typeof def !== 'object') return fail('no definition');
    for (const k of ['rest', 'main', 'where', 'needs']) if (k in def) return fail(`"${k}" was renamed in API 1 (see core/API.md § 2)`);
    const f = facts.get(def.id);
    if (!f) return fail('unknown id (add it to core/views.js through core/REQUESTS.md)');
    if (def.cluster && def.cluster !== f.cluster) return fail(`cluster must be "${f.cluster}"`);
    if (!LANES[def.variant]) return fail('variant letter outside every lane (a–i)');
    if (typeof def.mount !== 'function') return fail('mount(ctx) missing');
    const states = (def.states ?? f.states).map(s => (typeof s === 'string' ? { id: s, label: s } : s));
    if (!states.length) return fail('no states');
    const ids = states.map(s => s.id);
    const dup = ids.find((id, i) => ids.indexOf(id) !== i); if (dup) return fail(`state "${dup}" is listed twice`);
    for (const s of states) if (s.needsAI && !AI_GROUPS.includes(s.needsAI)) return fail(`state "${s.id}": needsAI must be ${AI_GROUPS.join(' or ')}`);
    const quietState = def.quietState ?? states[0].id, taskState = def.taskState ?? states[Math.min(1, states.length - 1)].id;
    if (!ids.includes(quietState) || !ids.includes(taskState)) return fail('quietState and taskState must be state ids');
    const slot = typeof def.slot === 'string' ? { default: def.slot } : { ...(def.slot ?? { default: 'page' }) };
    for (const [k, v] of Object.entries(slot)) {
      if (k !== 'default' && !ids.includes(k)) return fail(`slot.${k}: "${k}" is not a state id`);
      if (!SLOTS.includes(v) && !(v === 'none' && def.variant === 'core')) return fail(`slot.${k} must be one of ${SLOTS.join(', ')}`); // 'none': a core frame state with no surface of its own
    }
    for (const s of states) if (!slot[s.id] && !slot.default) return fail(`state "${s.id}" has no slot (or set slot.default)`);
    const layouts = def.layouts ?? LAYOUTS;
    if (!Array.isArray(layouts) || !layouts.length || layouts.some(x => !LAYOUTS.includes(x))) return fail(`layouts must be a non-empty list of ${LAYOUTS.join(', ')}`);
    for (const s of def.settings ?? []) if (!settings.row(s)) return fail(`setting "${s}" is not in core/settings.js`);
    for (const k of def.keys ?? []) { if (!KEY_COMBO.test(k)) return fail(`key "${k}" does not follow the key grammar`); if (RESERVED.includes(k)) return fail(`key "${k}" is reserved for the frame`); }
    const summonChords = Array.isArray(def.summonKeys) ? def.summonKeys : Object.keys(def.summonKeys ?? {});
    for (const k of [...(def.keys ?? []), ...summonChords]) if (ASSIGNED_KEYS[k] && !ASSIGNED_KEYS[k].includes(def.id)) return fail(`key "${k}" is assigned to ${ASSIGNED_KEYS[k].join(', ')} (API.md § 6)`);
    for (const k of def.keyUps ?? []) if (!KEY_RELEASE.test(k) && !KEY_COMBO.test(k)) return fail(`keyUps "${k}" is not a key name`);
    for (const k of def.windowKeys ?? []) if (!WINDOW_KEYS.includes(k)) return fail(`windowKeys "${k}": only ${WINDOW_KEYS.join(', ')} (a summoned window-like view, such as a Glance)`);
    for (const k of summonChords) {
      if (!KEY_COMBO.test(k) || RESERVED.includes(k)) return fail(`summon key "${k}" is not allowed (grammar or reserved)`);
      const other = [...variants.values()].find(v => v.id !== def.id && summonChordsOf(v).includes(k)); if (other) return fail(`summon key "${k}" already opens ${other.id}`);
    }
    if (Array.isArray(def.summonKeys) && !ids.includes(def.summonState ?? '')) return fail('summonKeys needs a summonState that is a state id');
    if (def.summonKeys && !Array.isArray(def.summonKeys)) for (const [k, st] of Object.entries(def.summonKeys)) if (!ids.includes(st)) return fail(`summonKeys["${k}"] must name a state id`);
    // A variant may leave an owned setting row unoffered when it has nothing the row would change (REQUESTS R-30).
    if (def.notOffered !== undefined) {
      if (!def.notOffered || typeof def.notOffered !== 'object' || Array.isArray(def.notOffered)) return fail('notOffered must be { settingId: "why this variant has nothing it would change" }');
      for (const [sid, why] of Object.entries(def.notOffered)) {
        const row = settings.row(sid);
        if (!row) return fail(`notOffered: setting "${sid}" is not in core/settings.js`);
        if (!(row.owners ?? []).includes(def.id)) return fail(`notOffered: ${def.id} does not own "${sid}" (settings.js owners), so it has nothing to leave out`);
        if ((def.settings ?? []).includes(sid)) return fail(`notOffered: "${sid}" is also in settings; pick one`);
        if (typeof why !== 'string' || why.trim().split(/\s+/).length < 2) return fail(`notOffered: "${sid}" needs a reason of a few words`);
      }
    }
    if (def.tabTitle !== undefined && (typeof def.tabTitle !== 'string' || !def.tabTitle.trim())) return fail('tabTitle must be the words the tab shows');
    if (def.shared !== undefined && (!Array.isArray(def.shared) || def.shared.some(f => typeof f !== 'string' || !/^(fable|opus|astra)\.[a-z0-9-]+\.[a-z.]+$/.test(f)))) return fail('shared: a list of views/_shared file names (<author>.<cluster or view>.<ext>)');
    for (const s of states) if (s.tabSet && !TAB_SETS.includes(s.tabSet)) return fail(`state "${s.id}": tabSet must be ${TAB_SETS.join(', ')}`);
    const key = `${def.id}/${def.variant}`;
    if (variants.has(key)) return fail('defined twice');
    variants.set(key, Object.freeze({ ...def, cluster: f.cluster, states, quietState, taskState, slot, layouts, file: fileOf(), author: LANES[def.variant], familiar: def.familiar ?? 'new', name: def.name ?? `Variant ${def.variant.toUpperCase()}` }));
    bus.emit('view', key);
    return true;
  }
  const slotFor = (def, state) => def.slot[state] ?? def.slot.default;

  // ── settings store: scopes browser › profile › space, plus project and site. Integrator-owned (core/settings.js) ──
  const settings = (() => {
    const rows = new Map();
    const vals = new Map();
    const undoStack = [];
    let at = { profile: 'studio', space: 'studio-halden', project: 'halden' };
    const ORDER = ['project', 'space', 'profile', 'browser']; // narrowest first
    const slot = id => { if (!vals.has(id)) vals.set(id, { browser: undefined, profile: {}, space: {}, project: {}, site: {} }); return vals.get(id); };
    const keyFor = (scope, w, site) => (scope === 'browser' ? '' : scope === 'site' ? `${w.profile}|${site}` : w[scope]);
    const read = (id, scope, w = at, site) => { const v = slot(id); return scope === 'browser' ? v.browser : v[scope][keyFor(scope, w, site)]; };
    const write = (id, scope, value, w = at, site) => { const v = slot(id); if (scope === 'browser') v.browser = value; else if (value === undefined) delete v[scope][keyFor(scope, w, site)]; else v[scope][keyFor(scope, w, site)] = value; };
    const baseOf = id => { const r = rows.get(id); return r?.of ? rows.get(r.of) : r; };
    const valuesOf = id => (baseOf(id)?.values ?? []).map(o => (typeof o === 'object' ? o : { value: o, label: String(o) }));
    const labelOf = (id, value) => valuesOf(id).find(o => o.value === value)?.label ?? String(value);
    const shortName = pid => (DuntonData.profiles.find(p => p.id === pid)?.name ?? pid).replace(/ \(.*\)$/, '');
    const needSite = (row, site) => { if (row.target === 'site' && !site) notice(`${row.id} needs { site } (it is set per site)`); };

    // Effective value in a context: { value, from } where from is the scope that supplied it, or 'default'.
    function resolve(id, { site, where = at, skip = [] } = {}) {
      const r0 = rows.get(id); if (!r0) return { value: undefined, from: null };
      if (r0.of) return resolve(r0.of, { site, where, skip });
      const row = r0;
      // A row over other rows ("AI in Dunton" over Answers and Agent Runs, opus-control 3.3): on while any of them is on
      // in any Profile; off at All Profiles when every one of them is.
      if (row.all) {
        const on = row.all.some(x => DuntonData.profiles.some(p => resolve(x, { where: { profile: p.id } }).value));
        return { value: on, from: !on && row.all.every(x => read(x, 'browser') === false) ? 'browser' : 'default' };
      }
      if (row.resolve === 'stricter') { // AI: on only if All Profiles allows it, the Profile allows it and the Project did not turn it off (ADR-0034 §3)
        // All Profiles off is off in every Profile, even one that turned it on for itself; a Profile can still turn it off alone.
        const brow = row.scopes.includes('browser') && !skip.includes('browser') ? read(id, 'browser', where) : undefined;
        const prof = skip.includes('profile') ? undefined : read(id, 'profile', where); // All Profiles never inherits one Profile's value
        const proj = where.project ? read(id, 'project', where) : undefined;
        if (brow === false) return { value: false, from: 'browser' };
        const from = prof !== undefined ? 'profile' : brow !== undefined ? 'browser' : 'default';
        if (!(prof ?? brow ?? row.default)) return { value: false, from };
        if (proj === false && !skip.includes('project')) return { value: false, from: 'project' };
        return { value: true, from };
      }
      if (row.target === 'site') { needSite(row, site); const v = site && !skip.includes('site') ? read(id, 'site', where, site) : undefined; return v === undefined ? { value: row.default, from: 'default' } : { value: v, from: 'site' }; }
      // A siteLevel row (UX build 8, conflict 10): this site, then this space, then the Profile; the most specific wins.
      if (row.siteLevel && site && !skip.includes('site')) { const v = read(id, 'site', where, site); if (v !== undefined) return { value: v, from: 'site' }; }
      for (const scope of ORDER) {
        if (!row.scopes.includes(scope) || skip.includes(scope)) continue;
        if (scope !== 'browser' && !where[scope]) continue;
        const v = read(id, scope, where); if (v !== undefined) return { value: v, from: scope };
      }
      return { value: row.default, from: 'default' };
    }
    const sourceText = (row, from, asked, site) => {
      if (from === 'default') return ''; // a value at its default shows no caption
      if (from === asked) return { ...SCOPE_LABEL, profile: `Only in ${shortName(at.profile)}`, site: `Only on ${site}` }[from];
      return { browser: `From ${SCOPE_LABEL.browser}`, profile: `From ${shortName(at.profile)}`, space: 'From this space', project: 'From this Project', site: `Only on ${site}` }[from];
    };
    // explain(id, { scope, site }) → { stored, inherited, value, effective, from, source, label, text }.
    // With a scope: stored = what that scope itself holds, inherited = what it would get without it, value = stored ?? inherited
    // (what an editor for that scope shows). effective = what the person gets right now, in this context.
    function explain(id, { scope, site } = {}) {
      const r0 = rows.get(id); if (!r0) return { value: undefined, text: '' };
      const row = r0.of ? rows.get(r0.of) : r0;
      if (row.all) { const v = resolve(row.id).value, label = labelOf(row.id, v); return { stored: undefined, inherited: v, value: v, effective: v, from: 'default', source: '', label, text: label }; }
      const asked = r0.of ? r0.scope : scope ?? (row.target === 'site' ? 'site' : row.scope);
      const eff = resolve(row.id, { site });
      const stored = row.resolve === 'stricter' && asked === 'project' ? read(row.id, 'project', at) : read(row.id, asked, at, site);
      const narrower = ORDER.slice(0, ORDER.indexOf(asked) + 1).concat(asked === 'site' || row.siteLevel ? ['site'] : []); // a site value is narrower than every scope
      const inh = resolve(row.id, { site, skip: narrower });
      const scoped = !!(scope || r0.of); // without a scope: what the person gets now (effective)
      const own = scoped && stored !== undefined;
      // All Profiles off is off at every scope, so every scope of that row reads "Off · All Profiles" (UX5 Q1 item 2).
      const allOff = row.resolve === 'stricter' && eff.from === 'browser' && eff.value === false;
      const value = allOff ? false : !scoped ? eff.value : own ? stored : inh.value;
      const from = allOff ? 'browser' : !scoped ? eff.from : own ? asked : inh.from;
      const source = from === 'default' ? '' : row.resolve === 'stricter' ? (from === 'project' ? 'Only in this Project' : from === 'browser' ? SCOPE_LABEL.browser : sourceText(row, from, asked, site)) : sourceText(row, from, asked, site);
      // An AI row at All Profiles, unless All Profiles is off: its switch shows what All Profiles holds (nothing held: on
      // only if AI is on in every Profile), and its words name each Profile where it is off. It never borrows one
      // Profile's value ("Off · From Studio" under "All Profiles", opus-control 3.2).
      if (row.resolve === 'stricter' && scoped && asked === 'browser' && stored !== false) {
        const offIn = DuntonData.profiles.filter(p => !resolve(row.id, { where: { profile: p.id } }).value).map(p => shortName(p.id));
        const v = stored ?? !offIn.length, list = offIn.length > 1 ? `${offIn.slice(0, -1).join(', ')} and ${offIn.at(-1)}` : offIn[0];
        const words = !offIn.length ? labelOf(row.id, true) : v ? `On, but off in ${list}` : offIn.length === DuntonData.profiles.length ? labelOf(row.id, false) : `Off in ${list}`;
        return { stored, inherited: v, value: v, effective: eff.value, from: 'default', source: '', label: words, text: words };
      }
      const label = labelOf(row.id, value);
      return { stored, inherited: inh.value, value, effective: eff.value, from, source, label, text: source ? `${label} · ${source}` : label };
    }
    // `where`: another place than the one Settings was opened from ({ space, profile, project }), e.g. a space's own menu.
    function set(id, value, { scope, site, toast, silent = false, where } = {}) {
      const r0 = rows.get(id);
      if (!r0) throw new Error(`Unknown setting ${id}`);
      if (r0.of) return set(r0.of, value, { scope: r0.scope, site, toast, silent, where });
      const row = r0;
      if (row.all) return setAll(row, value, { toast, silent });
      const sc = scope ?? (row.target === 'site' ? 'site' : row.scope);
      if (!row.scopes.includes(sc) && !(sc === 'site' && row.siteLevel)) throw new Error(`${id} cannot be set for scope ${sc}`);
      if (sc === 'site' && !site) throw new Error(`${id} is set per site: pass { site }`);
      if (value !== undefined && !valuesOf(id).some(o => o.value === value)) throw new Error(`${id}: ${value} is not one of its values`);
      const w = { ...at, ...where };
      const prev = read(id, sc, w, site);
      write(id, sc, value, w, site);
      if (!silent) undoStack.push({ id, scope: sc, prev, where: w, site });
      bus.emit('setting', { id, scope: sc, site, value, prev, silent });
      if (toast && !silent) Dunton.toast(toast, { undo: () => undo() });
      return prev;
    }
    // Off writes Off for All Profiles on each row it covers and keeps what they held; On puts that back, and when that
    // leaves every one off (nothing was on before), turns each on for All Profiles. One press, one Undo.
    let beforeAllOff = null;
    function setAll(row, value, { toast, silent }) {
      if (!valuesOf(row.id).some(o => o.value === value)) throw new Error(`${row.id}: ${value} is not one of its values`);
      const w = { ...at }, many = row.all.map(x => ({ id: x, scope: 'browser', prev: read(x, 'browser'), where: w }));
      if (value === false) { beforeAllOff = Object.fromEntries(many.map(e => [e.id, e.prev])); for (const x of row.all) write(x, 'browser', false); }
      else {
        for (const x of row.all) write(x, 'browser', beforeAllOff?.[x]);
        beforeAllOff = null;
        if (!resolve(row.id).value) for (const x of row.all) write(x, 'browser', true);
      }
      if (!silent) undoStack.push({ many });
      for (const e of many) bus.emit('setting', { id: e.id, scope: 'browser', value: read(e.id, 'browser'), prev: e.prev, silent });
      bus.emit('setting', { id: row.id, scope: 'browser', value, silent });
      if (toast && !silent) Dunton.toast(toast, { undo: () => undo() });
    }
    function undo() {
      const u = undoStack.pop(); if (!u) return false;
      if (u.many) {
        for (const e of u.many) write(e.id, e.scope, e.prev, e.where);
        for (const e of u.many) bus.emit('setting', { id: e.id, scope: e.scope, value: e.prev, undo: true });
        Dunton.announce('Put back');
        return true;
      }
      write(u.id, u.scope, u.prev, u.where, u.site);
      bus.emit('setting', { id: u.id, scope: u.scope, site: u.site, value: u.prev, undo: true });
      Dunton.announce('Put back');
      return true;
    }
    // Settings search (UX build 2, FS5): every typed word must start a word in one of the row's phrases, so "ai" finds
    // "AI in this Project" and not "Ask for Touch ID again". Ranked: label hits, then the palette line, then need
    // phrases, then a need phrase the typed sentence contains ("turn off blocking on figma"); ties keep definition order.
    function search(q) {
      const t = q.toLowerCase().trim(); if (t.length < 2) return [];
      const words = t.split(/\s+/);
      // A hidden AI feature switch is findable (the palette's Backstop) while that feature is on; off means gone (R-06a-1).
      const findable = r => !r.hidden || (r.id.startsWith('ai.feature.') && !!window.Frame?.aiOn?.(r.id.slice(11)));
      const startsWord = (phrase, w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(phrase);
      const hit = phrases => phrases.filter(Boolean).some(p => { const low = p.toLowerCase(); return words.every(w => startsWord(low, w)); });
      const inTyped = phrases => phrases.filter(Boolean).some(p => p.length >= 4 && t.includes(p.toLowerCase()));
      const rank = r => (hit([r.label]) ? 0 : hit([r.palette]) ? 1 : hit(r.need ?? []) ? 2 : inTyped(r.need ?? []) ? 3 : -1);
      return [...rows.values()].map((r, i) => ({ r, i, k: findable(r) ? rank(r) : -1 })).filter(x => x.k >= 0).sort((a, b) => a.k - b.k || a.i - b.i).map(x => x.r);
    }
    return {
      define(list) {
        for (const r of list) {
          const row = { scope: 'browser', resolve: 'override', ...r };
          row.scopes = r.scopes ?? (r.target === 'site' ? ['site'] : [row.scope]);
          if (r.onInSettingsOnly && !r.inPlaceForbidden) { notice(`Setting ${r.id} refused: an AI turn-on row must set inPlaceForbidden`); continue; }
          rows.set(r.id, row);
        }
      },
      rows: () => [...rows.values()], row: id => rows.get(id),
      setContext(next) { at = { ...at, ...next }; bus.emit('context', { ...at }); }, context: () => ({ ...at }),
      get: (id, { site } = {}) => resolve(id, { site }).value,
      raw: (id, scope, { site } = {}) => { const r = rows.get(id); return read(r?.of ?? id, scope ?? r?.scope, at, site); },
      resolve, explain, set, undo, search, values: valuesOf, labelOf,
      reset: (id, opts = {}) => set(id, undefined, opts),
      dump: () => JSON.parse(JSON.stringify([...vals.entries()])),
      clearAll() { vals.clear(); undoStack.length = 0; },
    };
  })();

  // ── Runs at the moment they ask (opus-control 3.1, 3.4, 3.6) ──
  // answer(run, target[, value]): what the person said when a Run paused to ask for something outside what they gave it
  // (a file to upload, a tab to open): 'allow' (once) or 'block'; null while nobody has answered. working(): the Run
  // working right now ({ run, task, space, profile, project, steps(), stop() }), so Settings can say what turning Runs
  // off stops. offNote(): the sentence that Run left when it was stopped that way, for the page it was on.
  const runs = (() => {
    const answers = new Map(); let now = null, note = null;
    return {
      answer(run, target, value) { const k = `${run}|${target}`; if (value !== undefined) { answers.set(k, value); bus.emit('run-answer', { run, target, value }); } return answers.get(k) ?? null; },
      clear(run) { for (const k of [...answers.keys()]) if (k.startsWith(`${run}|`)) answers.delete(k); },
      working(w) { if (w !== undefined) now = w; return now; },
      stopForOff() { const w = now; if (!w) return null; const n = w.steps(); now = null; w.stop();
        note = `Your Run “${w.task}” stopped when you turned Runs off, ${n ? `after ${n === 1 ? '1 step' : `${n} steps`}` : 'before its first step'}. Nothing was saved${w.project ? ' to the Project' : ''}.`;
        return note; },
      offNote: () => note,
    };
  })();

  // ── fixture clock: views never read Date.now() ──
  const clock = { iso: DuntonData.clock.iso, label: DuntonData.clock.label, now: () => new Date(DuntonData.clock.iso) };

  window.Dunton = {
    api: 1, apiMinor: 1, RUN_VIEWS, RUN_ONLY_VIEWS, FEATURE_VIEWS, RUN_ACCESS, RUN_ACCESS_DEFAULT, SCOPE_LABEL, summonChordsOf, summonStateOf, TAB_SETS, LANES, SLOTS, LAYOUTS, AI_GROUPS, AI_TURN_ON_PLACES, WINDOW_KEYS, ASSIGNED_KEYS, KEY_COMBO, RESERVED, comboOf, bus, notice, notices, slug, clock, settings, runs,
    facts, variants, pathRegistry: paths, treatments, tours, presets, commands,
    defineViews, view, slotFor,
    variant: (id, letter) => variants.get(`${id}/${letter}`),
    lettersFor: id => [...variants.values()].filter(v => v.id === id).map(v => v.variant).sort(),
    // Reach paths for one variant: Dunton.paths('03-home', 'd', { newView: [moment, …] }) (core/API.md § 8).
    paths(id, letter, byId) {
      for (const [sid, moments] of Object.entries(byId)) {
        const row = settings.row(sid);
        if (!row) { notice(`Paths ${id}/${letter} refused: unknown setting ${sid}`); continue; }
        const bad = moments.find(m => ['where', 'primary'].some(k => k in m)); if (bad) { notice(`Paths ${id}/${letter}/${sid} refused: "where"/"primary" were renamed surface/primaryMoment`); continue; }
        if (row.inPlaceForbidden && moments.some(m => m.expect?.value === true) && !AI_TURN_ON_PLACES['shape-question'].includes(id)) { notice(`Paths ${id}/${letter}/${sid} refused: AI is turned on only in Settings and the first-run Shape question`); continue; }
        paths.set(`${id}/${letter}/${sid}`, moments.map(m => ({ ...m, view: id, variant: letter, setting: sid, file: fileOf() })));
      }
    },
    // A round-1 identity look for the frame (core/API.md § 9): CSS under .dn-window[data-frame-look="<id>"].
    frameLook(t) { if (!LANES[t.variant]) return notice(`Frame look ${t.id} refused: bad letter`); if (t.layouts?.some(x => !LAYOUTS.includes(x))) return notice(`Frame look ${t.id} refused: unknown layout`); treatments.set(t.id, { ...t, file: fileOf() }); },
    tour(t) { if (t.steps?.some(s => 'dwell' in s || 'expect' in s || 'say' in s)) return notice(`Tour ${t.id} refused: dwell/expect/say were renamed seconds/mustSee/narration`); tours.set(t.id, t); },
    preset(p) { presets.set(p.id, p); },
    command(c) { commands.set(c.id, c); },
    // Frame hooks (API.md § 7b). Registered from a variant file; shown only while that variant is the current pick.
    frameHook(h) {
      const where = `frameHook ${h?.view}/${h?.variant} ${h?.hook}`;
      const HOOKS = { menu: ['items'], 'address-end': ['render'], toolbar: ['render'], 'side-entry': ['render'], 'lease-bar': ['render'] };
      const MENUS = ['project', 'site', 'browser', 'tab', 'page'];
      if (!HOOKS[h?.hook]) return notice(`${where} refused: hook must be one of ${Object.keys(HOOKS).join(', ')}`);
      if (!facts.has(h.view) || !LANES[h.variant]) return notice(`${where} refused: unknown view or variant letter`);
      if (h.hook === 'menu' && !MENUS.includes(h.menu)) return notice(`${where} refused: menu must be one of ${MENUS.join(', ')}`);
      for (const f of HOOKS[h.hook]) if (typeof h[f] !== 'function') return notice(`${where} refused: ${f}(info) missing`);
      frameHooks.push(Object.freeze({ ...h }));
      return true;
    },
    frameHooks,
    // A variant's own cross-view hook (OpusCommand.firstRow) answers only while that variant is the pick in play, as frame
    // hooks do: the letter the router would show for the view, on screen or not (API.md § 7b).
    inPlay: (id, letter) => window.Dunton.router?.letterFor?.(id) === letter,
    // The words the person typed that came with this move (link part `input`, `ctx.go(view, { state, input })`): the task
    // of "Start a Run: “…”" or the question of "Ask about this page" (R-ux2-P5-1). null when the move named none.
    input: () => window.Dunton.router?.params?.().input || null,
    searchCommands(q) { const t = q.toLowerCase().trim(); if (t.length < 2) return []; const inProject = !!settings.context().project; return [...commands.values()].filter(c => !c.aiFeature || !!window.Frame?.aiOn?.(c.aiFeature)).filter(c => c.project === undefined || c.project === inProject).filter(c => [c.label, ...(c.need ?? [])].some(s => s.toLowerCase().includes(t))); },
    toast: (text, opts) => bus.emit('toast', { text, ...opts }),
    announce: text => bus.emit('announce', text),
  };
})();
