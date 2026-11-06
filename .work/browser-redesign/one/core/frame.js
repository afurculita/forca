// The frame: the Dunton window in four layouts (Tab strip, Vertical tabs, One row, Sidebar only), the slots views
// render into, the identity plate, tabs, address, menus, New View, keys and toasts. Integrator-owned; views never
// draw chrome. Layout = space override ?? Profile override ?? onboarding answer ?? 'sidebar' (settings 'layout').
// The view lifecycle (core/API.md § 3) lives here: one sequence for state, space, context and review-axis changes.
(() => {
  const { esc, icon, mark, menu, menuBehave, toast } = DuntonKit;
  const LAYOUT_NAMES = { strip: 'Tab strip', vtabs: 'Vertical tabs', onerow: 'One row', sidebar: 'Sidebar only' };

  const S = { // frame state (not settings)
    space: 'studio-halden', tabSet: 'day1', bySpace: {}, status: { leaseShown: false, runtimeProblem: null, health: null, runWindow: null, projectProgress: null, pendingProject: null, projectWaiting: null }, statusOwner: null,
    preview: null, desktop: null, ask: null, linkSubs: [], activateSubs: [], navSubs: [], // owned by a view (API.md § 4 shell): cleared when it unmounts
    notes: {}, // tabId → { icon, text, actions }: a one-line notice on that tab's page (shell.tabs.note); kept until cleared
    heldGrant: null, retired: null, // a live grant kept by the frame after its view left; a panel a switch closed (Undo brings it back)
    hintDismissed: {}, newTabs: 0, menuClose: null, quietFocus: false, lastHost: {}, lastWeb: {}, // per space: the last web page's host and tab
    side: { w: null, hidden: false, peek: false }, // the Sidebar column (API.md § 5b): width set by its edge (null = the layout's default), ⌃⌘S hides it
    placed: new Map(), // el → { spec, inst }: notices and sheets a view placed (shell.place, API.md § 5b)
    instances: [], // [{ def, state, slot, api, ctl, ctx, summoned, invoker, ctxKey }] primary first
    arranging: 0, // > 0 while a view's mount, setState or update runs: a space it switches to there is its own fixture (setSpace)
  };
  let win, els = {};
  const applying = () => !!Dunton.router?.isApplying?.();
  const arrange = fn => { S.arranging++; try { return fn(); } finally { S.arranging--; } }; // a view's own lifecycle call (S.arranging)

  const space = id => DuntonKit.space(id ?? S.space);
  const project = () => DuntonData.projects.find(p => p.id === space()?.project) ?? null;
  const profile = () => DuntonKit.profileOf(S.space);
  const layout = () => S.preview?.layout ?? Dunton.settings.get('layout'); // a view may preview a layout (shell.previewLayout)
  // Views a key summons only in a space with a Project: the switcher and the Project drawer (ux4: no Project, no Project chrome).
  const PROJECT_ONLY_VIEWS = ['10-switcher', '17-workbench'];
  const projectAiOff = () => Dunton.settings.get('ai.project') === 'off' || Dunton.settings.get('ai.space') === 'off'; // the Project or this one space
  const featureOff = id => { const f = Dunton.FEATURE_VIEWS[id]; return !!f && !ai().on(f); }; // a view that is one AI feature, with it off
  const ai = () => {
    const answers = !!Dunton.settings.get('ai.answers') && !projectAiOff();
    const acts = !!Dunton.settings.get('ai.acts') && !projectAiOff();
    return { answers, acts, on: f => { const meta = Dunton.aiFeatures[f]; if (!meta) return false; return (meta.group === 'answers' ? answers : acts) && !!Dunton.settings.get(`ai.feature.${f}`); } };
  };

  // ── tabs, per space: each space keeps its own tabs and selection while you switch away and back ──
  const tabsOf = (id = S.space) => {
    if (!S.bySpace[id]) S.bySpace[id] = { tabs: ((DuntonData.loads[S.tabSet] ?? DuntonData.views)[id] ?? []).map((v, i) => ({ ...v, id: `${id}:t${i}` })), active: 0 };
    return S.bySpace[id];
  };
  const T = () => tabsOf();
  const activeTab = () => T().tabs[T().active];
  const hostOf = url => (url ?? '').split('/')[0];
  const rel = r => { const w = win.getBoundingClientRect(); const x = r.left - w.left, y = r.top - w.top; return { x, y, left: x, top: y, width: r.width, height: r.height, right: r.right - w.left, bottom: r.bottom - w.top }; };

  // ── skeleton: slots are created once and survive layout changes (views, drafts and scroll are kept) ──
  function mount(root) {
    root.innerHTML = `<div class="dn-window" data-surface="frame" aria-label="Dunton window">
      <div class="fr-tabs" data-chrome></div><div class="fr-top" data-chrome></div><div class="fr-side" data-chrome></div><div class="fr-peek" aria-hidden="true"></div>
      <div class="fr-body"><div class="fr-lease" data-chrome data-surface="band"></div><div class="fr-band dn-slot" data-surface="band"></div>
        <div class="fr-main"><main class="fr-page dn-slot" data-surface="page"></main><div class="fr-page fr-cover" data-surface="page" hidden></div><aside class="fr-side-panel dn-slot" data-surface="side-panel" aria-label="Side panel"></aside></div>
        <div class="fr-dialog" data-dialog-host hidden><div data-scrim></div><div class="fr-dialog-box dn-slot" data-surface="dialog" role="dialog" aria-modal="true"></div></div></div>
      <div class="fr-desktop" hidden></div>
      <div class="fr-overlay dn-slot" data-surface="overlay"></div>
      <div class="fr-menus"></div><div class="fr-toast" role="status" aria-live="polite"></div><div class="sr-only" id="dn-live" aria-live="polite"></div>
    </div>`;
    win = root.firstElementChild;
    for (const k of ['tabs', 'top', 'side', 'peek', 'lease', 'band', 'body', 'page', 'side-panel', 'overlay', 'dialog', 'menus', 'toast', 'desktop']) els[k] = win.querySelector(`.fr-${k}`);
    sideEvents();
    els.dialogBox = win.querySelector('.fr-dialog-box'); els.cover = win.querySelector('.fr-cover');
    win.addEventListener('click', onClick);
    // The grant's picker works wherever a view places it: a page step or a dialog. It needs no wiring in the view.
    const pickAccess = radio => { setRunAccess(radio.dataset.value); win.querySelector(`[data-run-access] [data-value="${radio.dataset.value}"]`)?.focus(); };
    win.addEventListener('click', e => { const r = e.target.closest?.('[data-run-access] [role=radio]'); if (r) pickAccess(r); });
    win.addEventListener('keydown', e => { const r = e.target.closest?.('[data-run-access] [role=radio]'), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!r || !step) return; e.preventDefault(); e.stopPropagation(); const all = [...r.parentElement.querySelectorAll('[role=radio]')]; pickAccess(all[(all.indexOf(r) + step + all.length) % all.length]); });
    // A tab's title is its page's heading, read from the page, so a view cannot drift (founder, 2026-10-30).
    new MutationObserver(tabFromHeading).observe(els.page, { childList: true, subtree: true, characterData: true });
    win.addEventListener('contextmenu', onContext);
    win.addEventListener('click', onLink, true); win.addEventListener('keydown', onLink, true);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'webkitmouseforcedown']) win.addEventListener(t, onLink, true); // hold and force click (UX build 8)
    // Focusing the address summons the command box when nothing else owns it (never while focus is being restored).
    // It never displaces a view already in the overlay (an Arrival card, a note, a Glance): ⌘K still does, on purpose.
    // Suggestions belong to the address: focus leaving both closes them (a click already does).
    win.addEventListener('focusin', e => { const box = S.instances.find(i => i.def.id === '07-command' && i.summoned); if (box && !S.quietFocus && !e.target.closest('.fr-address, .fr-menus, .fr-toast') && !box.slot?.contains(e.target)) unmountInst(box); });
    // The address shows the domain at rest and the full URL while it has focus (API.md § 5b). Before the command box's listener.
    win.addEventListener('focusin', e => { if (e.target.matches('.fr-address input') && e.target.value === e.target.dataset.rest) { e.target.value = e.target.dataset.url; e.target.select(); } });
    win.addEventListener('focusout', e => { if (e.target.matches('.fr-address input') && e.target.value === e.target.dataset.url) e.target.value = e.target.dataset.rest; });
    win.addEventListener('focusin', e => { if (!S.quietFocus && e.target.matches('.fr-address input') && !S.instances.some(i => i.def.id === '07-command' || i.slot === els.overlay)) summon('07-command', 'empty', { invoker: e.target }); });
    // Frame tabs are a drag source: a page view that accepts the drop reads text/x-dunton-tab (a tab id) and shell.tabs.list().
    win.addEventListener('dragstart', e => { const t = e.target.closest?.('[data-chrome] [role=tab][data-tab]'); if (!t) return; e.dataTransfer.setData('text/x-dunton-tab', t.dataset.tab); e.dataTransfer.effectAllowed = 'move'; });
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => { for (const i of [...S.instances]) try { i.api?.onCancel?.('blur'); } catch (e) { console.error(e); } });
    window.addEventListener('resize', () => { placeSlots(); placeAll(); });
    // The page box also changes when a view widens its panel (--dn-panel-w, 62-library Expand): re-place on the next frame.
    new ResizeObserver(() => requestAnimationFrame(() => { placeSlots(); placeAll(); })).observe(els.page);
    Dunton.bus.on('toast', showToast);
    Dunton.bus.on('announce', t => { const l = win.querySelector('#dn-live'); l.textContent = ''; requestAnimationFrame(() => (l.textContent = t)); });
    Dunton.bus.on('setting', e => { if (applying()) return; if (['layout', 'ai.answers', 'ai.acts', 'ai.project', 'ai.space', 'profile.colour', 'run.colour', 'text.size', 'newView'].includes(e.id) || e.id.startsWith('ai.feature.')) { render(); refreshViews(); } });
    return api;
  }

  // ── frame hooks (API.md § 7b): a variant file adds items to a frame menu or a control to the chrome. A hook shows
  // only while its variant is the one the current combination picks for its view. The frame keeps placement. ──
  const hookInfo = (extra = {}) => ({ space: S.space, profile: profile().id, project: project()?.id ?? null, site: hostOf(activeTab()?.url) || null,
    tab: activeTab() ? { id: activeTab().id, title: activeTab().title, url: activeTab().url ?? '', site: activeTab().site ?? null, view: activeTab().view ?? null } : null,
    layout: layout(), ai: ai(), data: DuntonData,
    go: (view, o = {}) => Dunton.router.go(view, o), // a hook routes to its own view (views never touch the router)
    toast: (text, o) => Dunton.toast(text, o), // a receipt in place, with undo or action (R-16a-1)
    announce: t => Dunton.announce(t),
    settings: { get: (id, o) => Dunton.settings.get(id, o), explain: (id, o) => Dunton.settings.explain(id, o), values: id => Dunton.settings.values(id), labelOf: (id, v) => Dunton.settings.labelOf(id, v), confirmOf: id => Dunton.settings.row(id)?.confirm ?? null,
      set: (id, v, o) => Dunton.settings.set(id, v, o), reset: (id, o) => Dunton.settings.reset(id, o), undo: () => Dunton.settings.undo() }, // hooks change settings like ctx (R-23d-1)
    ...extra });
  // A cluster's frame hooks show while a view of that cluster is on screen, or when the combination names it
  // (`variants=` or a preset). So one view's measure never carries another cluster's chrome (REQUESTS R-12a-1, R-52d-2);
  // the assembled browser's rest-rule check happens on the merged preset.
  const hookInPlay = h => { const cur = Dunton.router?.current?.(); const cl = Dunton.facts.get(h.view)?.cluster;
    const named = String(cur?.p?.variants ?? '').split(',').some(x => [h.view, cl].includes(x.split('.')[0]));
    return named || Dunton.facts.get(cur?.view)?.cluster === cl || S.instances.some(i => Dunton.facts.get(i.def.id)?.cluster === cl); };
  const hooksFor = (hook, menuName) => (Dunton.frameHooks ?? []).map((h, i) => ({ h, i })).filter(({ h }) => h.hook === hook && (!menuName || h.menu === menuName) && Dunton.router?.letterFor?.(h.view) === h.variant && hookInPlay(h));
  function hookHTML(hook) {
    let out = '';
    let list = hooksFor(hook);
    if (hook === 'lease-bar' && list.length > 1) { const own = list.find(({ h }) => h.view === S.statusOwner?.def?.id); list = [own ?? list[0]]; } // one access bar
    for (const { h, i } of list) { try { const html = h.render(hookInfo()); if (html) out += `<span class="fr-hook" data-hook="${i}">${html}</span>`; } catch (e) { console.error(e); Dunton.notice(`${h.view}/${h.variant} ${hook} hook failed: ${e.message}`); } }
    return out;
  }
  function hookItems(menuName, extra = {}) {
    const info = hookInfo(extra), out = [];
    for (const { h } of hooksFor('menu', menuName)) {
      let items = []; try { items = h.items(info) ?? []; } catch (e) { console.error(e); Dunton.notice(`${h.view}/${h.variant} ${menuName} menu hook failed: ${e.message}`); }
      if (items.length) out.push('separator', ...items.map(it => (it && typeof it === 'object' && !it.heading ? { ...it, hookOwner: h, hookInfo: info } : it)));
    }
    return out;
  }
  const pickHook = it => it.hookOwner.onPick?.(it, it.hookInfo);

  // ── chrome per layout ──
  const nav = () => `<span class="fr-nav"><button type="button" class="dk-iconbtn" aria-label="Back" data-act="nav-back">${icon('back')}</button><button type="button" class="dk-iconbtn" aria-label="Forward" data-act="nav-forward"${S.navSubs.length ? '' : ' disabled'}>${icon('forward')}</button><button type="button" class="dk-iconbtn" aria-label="Reload" data-act="nav-reload">${icon('reload')}</button></span>`;
  // Back, Forward and Reload: a page view that holds several pages (a split) claims them for its focused pane (page.onNav).
  const navAct = kind => [...S.navSubs].reverse().some(sub => sub.fn(kind) === true);
  const traffic = () => '<span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span>';
  function address() {
    const url = activeTab()?.url ?? '';
    const host = hostOf(url);
    // At rest the field shows the domain only ("figma.com"); focus puts the full URL back (FF4). dataset keeps both.
    const site = `<button type="button" class="dk-siteinfo" aria-label="Site settings for ${esc(host || 'this page')}" data-act="siteinfo">${icon('siteinfo', 15)}</button>`;
    // One row (B7-2): the address is the current tab, so at rest it names the page (its title, Dunton's own pages too); focus shows the URL.
    const rest = (layout() === 'onerow' && activeTab()?.title) || host || url;
    const field = `<input type="text" aria-label="Address" spellcheck="false" autocomplete="off" value="${esc(rest)}" data-url="${esc(url)}" data-rest="${esc(rest)}" title="${esc(url)}" placeholder="Search or type an address">`;
    // In the Sidebar the icon sits at the field's right end, so it comes after the field in the markup too: Tab order
    // follows what the person sees (WCAG 2.4.3), never a CSS `order` that reverses it.
    return layout() === 'sidebar'
      ? `<div class="dk-address fr-address">${field}${hookHTML('address-end')}${site}</div>`
      : `<div class="dk-address fr-address">${site}${field}${hookHTML('address-end')}</div>`;
  }
  function projectButton() {
    const rw = S.status.runWindow && DuntonData.runs.find(r => r.id === S.status.runWindow);
    if (rw) return `<button type="button" class="dk-btn dk-quiet fr-project fr-project-run" aria-label="Run: ${esc(rw.title)}" data-act="project">${icon('run', 15)}<span data-heft="content">Run: ${esc(rw.title)}</span></button>`;
    const pr = S.status.projectProgress;
    const ring = pr ? `<span class="fr-progress" role="img" aria-label="${esc(pr.label ?? '')}" style="--p:${Math.max(0, Math.min(1, +pr.value || 0))}"></span>` : '';
    const p = project();
    // A space with no Project is a plain browser: no Project control (ux4). "Make this a Project…" is on the plate's right-click and in ⌘K.
    if (!p) return '';
    // What waits in the Project, as in the Sidebar's title line (ux7): "Onboarding redesign · 1 decision", its own quiet button.
    const wt = S.status.projectWaiting;
    const count = wt ? `<button type="button" class="dk-btn dk-quiet fr-project-count" data-act="project-waiting" aria-label="${esc(wt.words)} in ${esc(p.name)}">${esc(wt.words)}</button>` : '';
    return `<button type="button" class="dk-btn dk-quiet fr-project" aria-label="Project: ${esc(p.name)}" data-act="project" title="${esc(p.name)}">${icon(p.glyph ?? 'compass', 15)}<span class="fr-project-name" data-heft="content">${esc(p.name)}</span>${ring}</button>${count}`;
  }
  // The identity group of a top bar (ux7): the plate, then the Project control and its count, side by side before the address.
  const identGroup = pl => `<span class="fr-ident-group">${pl}${projectButton()}</span>`;
  // The space plate (ux6 S1.2, fable-afternoon 2): the space is the bold word and the Profile is its mark. The Profile's
  // name shows only where the space's name alone is not clear (another Profile has a space of that name: two Generals).
  // So the Sidebar's identity reads "Onboarding redesign / KYC flow", never three nouns.
  // In a top bar (Tab strip, Vertical tabs, One row) the plate names both in the § 4 order, Profile first: "Studio · KYC flow"
  // (review/SYNTHESIS.md § 4, ux7): there is no caption under a title to carry the Profile, and notices name it ("Only in Studio").
  function spacePlate(id = S.space, { profileFirst = false } = {}) {
    const sp = space(id), pr = DuntonKit.profileOf(id); if (!sp || !pr) return '';
    if (profileFirst) return `<span class="dk-plate" title="${esc(pr.name)} · ${esc(pr.account)}">${mark(pr, 16)}<span class="dk-plate-space">${esc(DuntonKit.short(pr))}</span><span class="dk-plate-sep">·</span><b data-heft="content">${esc(sp.name)}</b></span>`;
    const twin = DuntonData.spaces.some(x => x.id !== id && x.name === sp.name && x.profile !== sp.profile);
    // A name two Profiles share ("General") is told apart by its Profile, which comes first (SYNTHESIS § 4).
    return `<span class="dk-plate" title="${esc(pr.name)} · ${esc(pr.account)}">${mark(pr, 16)}${twin ? `<span class="dk-plate-space">${esc(DuntonKit.short(pr))}</span><span class="dk-plate-sep">·</span>` : ''}<b data-heft="content">${esc(sp.name)}</b></span>`;
  }
  // The Sidebar's identity block (API.md § 5b, D1): the Project title opens the one switcher; the space caption
  // under it opens spaces and Profiles. A space with no Project shows the caption only (ux4). A Run's own window says Run instead.
  function identity() {
    const sp = space(), pr = profile();
    const rw = S.status.runWindow && DuntonData.runs.find(r => r.id === S.status.runWindow);
    if (rw) return `<div class="fr-ident"><button type="button" class="fr-title fr-project-run" data-act="project" aria-label="Run: ${esc(rw.title)}">${icon('run', 15)}<span class="fr-title-name" data-heft="content">Run: ${esc(rw.title)}</span></button><span class="dk-plate fr-run-plate" title="A separate browser for Run ${esc(S.status.runWindow)}"><b>Run</b></span></div>`;
    const caption = `<button type="button" class="fr-plate-btn fr-caption" data-act="caption" aria-label="${esc(pr ? DuntonKit.short(pr) : '')} · ${esc(sp?.name ?? '')}: spaces and Profiles">${spacePlate()}</button>`;
    const pend = S.status.pendingProject && DuntonData.projects.find(x => x.id === S.status.pendingProject); // a Project opened, its space not yet picked (R-ux2-P4-20)
    const p = pend || project(), pg = S.status.projectProgress;
    if (!p) return `<div class="fr-ident">${caption}</div>`;
    const ring = pg ? `<span class="fr-progress" role="img" aria-label="${esc(pg.label ?? '')}" style="--p:${Math.max(0, Math.min(1, +pg.value || 0))}"></span>` : '';
    const title = `<span class="fr-title-name" data-heft="content">${esc(p.name)}</span>`;
    // The ··· is the Project menu, named like the Project control in the other layouts ("Project: <name>"); it shows on hover and focus.
    const menuBtn = !pend ? `<button type="button" class="dk-iconbtn fr-project-menu" data-act="project" aria-label="Project: ${esc(p.name)}" title="Project menu" aria-haspopup="menu">${icon('more')}</button>` : '';
    // What waits in this Project, as a quiet count after its name ("1 decision", dropping under it when the column is narrow); it opens that view (R-ux2-P4-1).
    const wt = !pend && p && S.status.projectWaiting;
    const count = wt ? `<button type="button" class="fr-title-count" data-act="project-waiting" aria-label="${esc(wt.words)} in ${esc(p.name)}">${esc(wt.words)}</button>` : '';
    return `<div class="fr-ident"><div class="fr-title-row"${count ? ' data-count' : ''}><button type="button" class="fr-title" data-act="title" aria-label="${esc(p.name)}, switch Project">${title}${ring}</button>${count}${menuBtn}</div>${caption}</div>`;
  }
  // UX build 8 (founder 2026-11-04): no Library button in any layout. The browser's own places live in the Browser menu in
  // all four layouts; the Library opens beside the page from the space menus and ⌘K ("Bookmarks" became "Library").
  const BROWSER_PLACES = [{ label: 'History', act: 'place', view: '60-history', shortcut: '⌘Y', word: /history/i }, { label: 'Downloads', act: 'place', view: '61-downloads', shortcut: '⇧⌘J', word: /downloads/i },
    { label: 'Library', act: 'library', view: '62-library', word: /^library|bookmarks/i }, { label: 'Closed Glances', act: 'place', view: '34-glance-archive', word: /closed glances/i },
    { label: 'Extensions', act: 'place', view: '05-extensions', word: /extensions/i }];
  // The Library is a panel beside the page (62-library): summoned over what you are on, never a route away from it.
  const openLibrary = by => summon('62-library', undefined, { invoker: document.activeElement, by });
  // "Set up this space…" (ux8): what the space keeps, a popover from the caption (08-shape `space-setup`). Only in a space in
  // a Project for now: the plain-space panel waits on the founder's kits answer (UX build 8, conflict 5).
  const SETUP = 'Set up this space…';
  const openSetup = () => summon('08-shape', 'space-setup', { invoker: shownEl('.fr-caption, .fr-plate-btn') ?? document.activeElement, by: 'caption' });
  const spaceDoors = () => [...(project() ? [{ label: SETUP, act: 'space-setup' }] : []), { label: 'Library', act: 'library' }];
  const pickSpaceDoor = it => (it.act === 'space-setup' ? (setTimeout(openSetup), true) : it.act === 'library' ? (setTimeout(() => openLibrary('caption')), true) : false);
  const hideItem = () => ({ label: `${S.side.hidden ? 'Show' : 'Hide'} ${sideName()}`, act: 'side-hide', shortcut: '⌃⌘S' });
  const more = () => `<button type="button" class="dk-iconbtn" aria-label="Browser menu" data-act="menu">${icon('more')}</button>`;
  const health = () => (S.status.runtimeProblem ? `<button type="button" class="dk-btn dk-quiet fr-health" data-act="health" aria-label="${esc(S.status.runtimeProblem)}" title="${esc(S.status.runtimeProblem)}">${icon('warning', 15)}<span>${esc(S.status.runtimeProblem)}</span></button>`
    : S.status.health ? `<button type="button" class="dk-btn dk-quiet fr-health" data-act="health-words" aria-label="${esc(S.status.health.words)}" title="${esc(S.status.health.words)}">${icon('info', 15)}<span>${esc(S.status.health.words)}</span></button>` : '');
  const toolbar = () => hookHTML('toolbar');
  const sideEntries = () => { const h = hookHTML('side-entry'); return h ? `<div class="fr-side-entries">${h}</div>` : ''; };
  function tabsHTML({ vertical = false } = {}) {
    const a = ai();
    const leased = new Set(grantOn() ? grantTabs() : []); // the hatch follows the grant the view names (R-52d-1)
    // Pinned tabs first, then open tabs (FF9); the order on screen only, the tab ids and the selection stay as they are.
    // A split is one row holding both pages (FF8): the tabs it holds leave the list while it lasts, unless one is selected.
    const held = new Set(T().tabs.flatMap(t => (t.pages ?? []).map(x => x.url)).filter(Boolean));
    const order = T().tabs.map((t, i) => ({ t, i })).filter(({ t, i }) => !(held.has(t.url) && !t.pages && i !== T().active)).sort((x, y) => (y.t.pinned ? 1 : 0) - (x.t.pinned ? 1 : 0));
    const items = order.map(({ t, i }) => {
      // A Dunton page shows its page glyph in plain ink, never a site's letter tile (OA2, FD10): `glyph` in core/views.js.
      const look = { ...t, ...(t.view && !t.glyph ? { glyph: glyphOf(t.view) } : {}) };
      if (t.pages) Object.assign(look, { glyph: null, site: t.pages[0].site, title: t.pages.map(x => x.title).join(' · ') });
      let html = DuntonKit.tab(look, { active: i === T().active, id: t.id, thread: t.kind === 'thread' && a.on('threads') });
      if (t.pages) html = html.replace(DuntonKit.fav(t.pages[0].site), `<span class="fr-pair" aria-hidden="true">${t.pages.map(x => DuntonKit.fav(x.site)).join('')}</span>`)
        .replace(/<span class="dk-tab-title"[^>]*>[^<]*<\/span>/, `<span class="dk-tab-title fr-pair-names">${t.pages.map(x => `<span data-heft="content">${esc(x.title)}</span>`).join('')}</span>`).replace('class="dk-tab"', 'class="dk-tab fr-split-row"');
      html = html.replace('role="tab"', `role="tab" draggable="true"${t.placeholder ? ` data-placeholder="${t.placeholder}"` : ''}${t.pinned ? ' data-pinned' : ''}`); // drag source: text/x-dunton-tab
      if (!leased.has(t.title)) return html;
      // A tab a Run can use: one small hatch mark after the name, so the title keeps its width (OA5). Its words are in the name and the tooltip.
      return html.replace('class="dk-tab"', 'class="dk-tab fr-leased"').replace(/aria-label="([^"]*)"/, (m, l) => `aria-label="${l} · Run has access" title="Run has access"`)
        .replace('<span class="dk-tab-close"', '<span class="fr-hatch" aria-hidden="true"></span><span class="dk-tab-close"');
    }).join('');
    return `<div role="tablist" aria-label="Tabs" aria-orientation="${vertical ? 'vertical' : 'horizontal'}" class="fr-tablist">${items}</div>`;
  }
  // A live grant belongs to the frame, not to the page on screen (synthesis §2.1). A lease belongs to a Run: gone when Runs is off.
  const grantOn = () => (S.status.leaseShown || !!S.heldGrant) && ai().on('runs');
  const grantTabs = () => (S.status.leaseShown ? S.status.leaseTabs ?? DuntonData.lease.tabs : S.heldGrant?.tabs ?? []);
  const grantHolder = () => (S.status.leaseShown && ai().on('runs') ? S.statusOwner : null);
  const sideW = () => S.side.w ?? (layout() === 'vtabs' ? (win.hasAttribute('data-narrow') ? 208 : 232) : win.hasAttribute('data-narrow') ? 220 : 248); // the person's width, else the layout's default
  // A side column (Sidebar, Vertical tabs) shares one shape (ux7): New tab row, scrolling list, floor, drag edge, ⌃⌘S.
  const hasSide = () => ['sidebar', 'vtabs'].includes(layout());
  const sideName = () => (layout() === 'vtabs' ? 'tab list' : 'sidebar');
  const newRow = () => `<button type="button" class="fr-newrow" data-act="newtab">${icon('plus', 15)}<span>New tab</span></button>`;
  const sideEdge = () => `<div class="fr-side-edge" role="separator" tabindex="0" aria-orientation="vertical" aria-label="${layout() === 'vtabs' ? 'Tab list' : 'Sidebar'} width" aria-valuemin="200" aria-valuemax="360" aria-valuenow="${sideW()}"></div>`;
  const glyphOf = view => (view === 'settings' ? 'gear' : Dunton.facts.get(view)?.glyph ?? 'home'); // Settings is the frame's own page, not a sitemap view
  const newTab = () => `<button type="button" class="dk-iconbtn fr-newtab" aria-label="New tab" data-act="newtab">${icon('plus')}</button>`;

  function render() {
    const L = layout();
    const p = profile();
    // A tab left open on a feature's view follows that feature: no feature name stays in the frame after it is off (R-founder-2026-10-30).
    T().tabs.forEach((t, i) => { if (i !== T().active && Dunton.FEATURE_VIEWS[t.view]) t.title = featureOff(t.view) ? 'Turned off' : t.ownTitle ?? t.title; });
    win.dataset.layout = L;
    if (project()) win.dataset.project = project().id; else delete win.dataset.project; // a space in a Project (ux4); none = a plain browser
    win.dataset.profile = p.id;
    win.dataset.tint = Dunton.settings.get('profile.colour') ? 'on' : 'off';
    win.dataset.textSize = Dunton.settings.get('text.size');
    win.dataset.runTint = Dunton.settings.get('run.colour'); // kit/tokens.css remaps the one Run tint
    win.style.setProperty('--dn-profile', `var(--${p.tint})`);
    const t = activeTab(); if (t && !t.view && t.url) { S.lastHost[S.space] = hostOf(t.url); S.lastWeb[S.space] = t.id; }
    const sp = space(), pr = profile();
    const pl = S.status.runWindow ? `<span class="dk-plate fr-run-plate" title="A separate browser for Run ${esc(S.status.runWindow)}"><b>Run</b></span>`
      : `<button type="button" class="fr-plate-btn" data-act="space-switch" aria-label="${esc(pr ? DuntonKit.short(pr) : '')} · ${esc(sp?.name ?? '')}: switch space">${spacePlate(S.space, { profileFirst: true })}</button>`;
    els.tabs.innerHTML = ''; els.top.innerHTML = ''; els.side.innerHTML = '';
    if (L === 'strip') {
      els.tabs.innerHTML = `${traffic()}${tabsHTML()}${newTab()}<span class="fr-hint-slot"></span>`;
      els.top.innerHTML = `${nav()}${identGroup(pl)}${address()}${health()}${toolbar()}${more()}`;
    } else if (L === 'onerow') {
      els.top.innerHTML = `${traffic()}${nav()}${pl}<div class="fr-onerow-tabs">${tabsHTML()}${address()}</div>${newTab()}${health()}${toolbar()}${projectButton()}${more()}`;
    } else if (L === 'vtabs') {
      // The column is the Sidebar's without the address and identity (ux7): a fixed top (New tab), the list that scrolls, the edge (no floor, ux8).
      els.top.innerHTML = `${traffic()}${nav()}${identGroup(pl)}${address()}${health()}${toolbar()}${more()}`;
      els.side.innerHTML = `<div class="fr-side-top">${sideEntries()}${newRow()}</div><div class="fr-side-list">${tabsHTML({ vertical: true })}</div>${sideEdge()}`;
      els.side.querySelector('.fr-side-list').addEventListener('scroll', onSideScroll, { passive: true });
    } else {
      // The Sidebar (API.md § 5b): a fixed top (head, address, identity, New tab), the tab list that scrolls, the edge (no floor, ux8).
      els.side.innerHTML = `<div class="fr-side-top"><div class="fr-side-head">${traffic()}${nav()}${more()}</div>${address()}${identity()}${health()}${sideEntries()}${newRow()}</div>`
        + `<div class="fr-side-list">${tabsHTML({ vertical: true })}</div>${sideEdge()}`;
      els.side.querySelector('.fr-side-list').addEventListener('scroll', onSideScroll, { passive: true });
    }
    win.style.setProperty('--fr-side-w', `${sideW()}px`);
    win.toggleAttribute('data-side-hidden', hasSide() && S.side.hidden);
    win.toggleAttribute('data-side-peek', hasSide() && S.side.hidden && S.side.peek);
    const leaseOn = grantOn();
    const leaseHook = leaseOn ? hookHTML('lease-bar') : '';
    els.lease.innerHTML = leaseOn ? leaseHook || DuntonKit.lease({ ...DuntonData.lease, tabs: grantTabs() }) : '';
    els.lease.hidden = !leaseOn;
    const stop = leaseOn && S.status.leaseShown && S.status.leaseStop; // a send can be stopped from the bar, on any tab (API.md § 12)
    if (stop) { const b = `<button type="button" class="dk-btn" data-lease-stop>${esc(stop.label)}</button>`; const end = els.lease.querySelector('[data-revoke]'); if (end) end.insertAdjacentHTML('beforebegin', b); else (els.lease.firstElementChild ?? els.lease).insertAdjacentHTML('beforeend', b); }
    const selected = activeTab(); win.toggleAttribute('data-leased-active', !!selected && leaseOn && grantTabs().includes(selected.title)); // One row has no selected tab: the address carries the hatch
    // A round-1 identity look (02-E plate, 02-D livery): CSS under [data-frame-look] + optional decorate()
    const look = Dunton.treatments.get(Dunton.router?.params?.().frameLook);
    const lookOk = look && (!look.layouts || look.layouts.includes(L));
    if (look && !lookOk) Dunton.notice(`Frame look ${look.id} is not built for ${L}`);
    if (lookOk) { win.dataset.frameLook = look.id; look.decorate?.(win, { layout: L, profile: p, space: S.space }); } else delete win.dataset.frameLook;
    win.toggleAttribute('data-inactive', !!S.desktop);
    requestAnimationFrame(() => { fitTabs(); tooSmallHint(); sideFade(); placeSlots(); placeAll(); Dunton.bus.emit('frame:chrome'); });
  }
  // A side column's list fades at the end that has more tabs (ux7); its thin scrollbar shows too.
  function sideFade() {
    const l = win.querySelector('.fr-side-list'); if (!l) return;
    const up = l.scrollTop > 1, down = l.scrollTop + l.clientHeight < l.scrollHeight - 1;
    if (up || down) l.dataset.more = up && down ? 'both' : up ? 'start' : 'end'; else delete l.dataset.more;
  }
  function onSideScroll() { sideFade(); placeAll(); }
  // The page box, for views that centre on the page from a window-wide slot (overlay): --page-x/-y/-w/-h on every slot.
  function placeSlots() {
    if (!win) return;
    const narrow = win.offsetWidth <= 1024;
    win.toggleAttribute('data-panel-narrow', narrow);
    const panelOpen = !els['side-panel'].hidden;
    const bodyW = els.body.getBoundingClientRect().width;
    const panelW = parseFloat(getComputedStyle(els['side-panel']).getPropertyValue('--dn-panel-w')) || (narrow ? 300 : 360); // a view may set --dn-panel-w
    win.toggleAttribute('data-panel-covers', panelOpen && bodyW - panelW < 520); // the page never drops under 520 px
    const r = rel(els.page.getBoundingClientRect());
    for (const el of [els.overlay, els.band, els.menus]) { el.style.setProperty('--page-x', `${r.left}px`); el.style.setProperty('--page-y', `${r.top}px`); el.style.setProperty('--page-w', `${r.width}px`); el.style.setProperty('--page-h', `${r.height}px`); }
  }
  // ── the Sidebar column: hide (⌃⌘S), peek from the left edge, drag its edge 200–360 px (API.md § 5b, D3) ──
  function toggleSide() {
    S.side.hidden = !S.side.hidden; S.side.peek = false; render();
    const n = sideName(), N = n[0].toUpperCase() + n.slice(1);
    Dunton.toast(S.side.hidden ? `${N} hidden. Point at the left edge to see it` : `${N} shown`, { undo: () => { S.side.hidden = !S.side.hidden; render(); } });
  }
  function setSideW(px) { S.side.w = Math.round(Math.max(200, Math.min(360, px))); win.style.setProperty('--fr-side-w', `${S.side.w}px`); win.querySelector('.fr-side-edge')?.setAttribute('aria-valuenow', S.side.w); placeSlots(); placeAll(); Dunton.bus.emit('frame:chrome'); }
  function sideEvents() {
    els.peek.addEventListener('pointerenter', () => { if (!S.side.hidden || S.side.peek) return; S.side.peek = true; win.toggleAttribute('data-side-peek', true); });
    els.side.addEventListener('pointerleave', e => { if (!S.side.peek || e.relatedTarget?.closest?.('.fr-menus')) return; S.side.peek = false; win.toggleAttribute('data-side-peek', false); });
    els.side.addEventListener('pointerdown', e => {
      const edge = e.target.closest('.fr-side-edge'); if (!edge) return;
      e.preventDefault(); edge.setPointerCapture(e.pointerId); win.toggleAttribute('data-side-drag', true);
      const left = els.side.getBoundingClientRect().left;
      const move = m => setSideW(m.clientX - left);
      const up = () => { edge.removeEventListener('pointermove', move); win.toggleAttribute('data-side-drag', false); };
      edge.addEventListener('pointermove', move); edge.addEventListener('pointerup', up, { once: true }); edge.addEventListener('lostpointercapture', up, { once: true });
    });
    els.side.addEventListener('keydown', e => {
      if (!e.target.matches('.fr-side-edge')) return;
      const step = { ArrowLeft: -8, ArrowRight: 8, Home: -999, End: 999 }[e.key]; if (!step) return;
      e.preventDefault(); e.stopPropagation(); setSideW(sideW() + step);
    });
  }
  // ── the placement rule (API.md § 5b, D4): a notice under its sidebar row, or a sheet centred over the page ──
  const NOTICE_W = 320, SHEET_W = 640, SHEET_W_NARROW = 520; // a page under 1000 px gets the narrower sheet
  function placeOne(el, spec) {
    if (!el.isConnected) return;
    const W = win.offsetWidth, page = rel(els.page.getBoundingClientRect());
    // x, y are window coordinates; the element is positioned in its offset parent (the overlay is the window, a page slot is not).
    const set = (x, y, w, kind) => {
      const op = el.offsetParent, o = op && op !== win ? rel(op.getBoundingClientRect()) : { left: 0, top: 0 }, sx = op && op !== win ? op.scrollLeft : 0, sy = op && op !== win ? op.scrollTop : 0;
      Object.assign(el.style, { position: 'absolute', left: `${Math.round(x - o.left + sx)}px`, top: `${Math.round(y - o.top + sy)}px`, width: `${Math.round(w)}px` }); el.dataset.placed = kind;
    };
    // A sheet that names its door (`from`) hangs from it when the door is in a top bar (ux7: the Project switcher under the
    // Project control in Tab strip, Vertical tabs, One row); in the Sidebar the door is top-left, so the sheet stays centred.
    const door = spec.sheet && spec.from ? anchorEl(spec.from) : null;
    if (spec.sheet && !(door && !door.closest('.fr-side'))) { const w = Math.min(spec.width ?? (page.width < 1000 ? SHEET_W_NARROW : SHEET_W), page.width - 48); return set(page.left + (page.width - w) / 2, page.top + 48, w, 'sheet'); }
    // Under a control in the window's right half, a box hangs from the control's right edge (Chrome's bubbles from their icon, ux7).
    const hang = (r, w) => (r.width < w && r.left + r.width / 2 > W / 2 ? r.right - w : r.left); // a wide row (the address) keeps its left edge
    if (spec.from) { // a popover from its control (ux6 S1.3, S1.5): under it, or beside the side column at its row
      const ctl = door ?? anchorEl(spec.from);
      if (!ctl) return placeOne(el, { sheet: true, width: spec.width }); // its control is not on screen (column hidden): a sheet
      const r = rel(ctl.getBoundingClientRect()), H = win.offsetHeight, w = Math.min(Math.max(spec.width ?? (spec.sheet ? SHEET_W_NARROW : 0), r.width), W - 16);
      const beside = spec.beside && hasSide() && ctl.closest('.fr-side');
      const x = beside ? rel(els.side.getBoundingClientRect()).right + 4 : hang(r, w), y = beside ? r.top - 6 : r.top + r.height + 4;
      return set(Math.max(8, Math.min(x, W - w - 8)), Math.max(8, Math.min(y, H - el.offsetHeight - 8)), w, 'popover');
    }
    const rowOf = () => (spec.under?.tab ? [...win.querySelectorAll('[data-chrome] [role=tab][data-tab]')].find(x => x.dataset.tab === spec.under.tab) : anchorEl(spec.under));
    let row = rowOf();
    const list = win.querySelector('.fr-side-list');
    const sideOpen = !S.side.hidden || S.side.peek;
    // Hidden column: a row in it is not on screen. The Sidebar's notices then sit top-left of the page; Vertical tabs falls back to the address.
    if (layout() === 'sidebar' && !sideOpen) return set(page.left + 16, page.top + 16, NOTICE_W, 'notice');
    const onScreen = r => { if (!r) return false; const b = r.getBoundingClientRect(); if (!b.height || (r.closest('.fr-side') && !sideOpen)) return false; if (!list?.contains(r)) return true; const l = list.getBoundingClientRect(); return b.top >= l.top && b.bottom <= l.bottom; };
    if (!onScreen(row)) row = win.querySelector('.fr-address');
    if (!row) return set(page.left + 16, page.top + 16, NOTICE_W, 'notice');
    const r = rel(row.getBoundingClientRect());
    if (hasSide() && row.closest('.fr-side')) { // a row in a side column: under it, at the column's inner width (Sidebar and Vertical tabs alike)
      const sd = rel(els.side.getBoundingClientRect()); set(sd.left + 8, r.top + r.height + 4, sd.width - 16, 'notice');
      return undefined;
    }
    return set(Math.max(8, Math.min(hang(r, NOTICE_W), W - NOTICE_W - 8)), r.top + r.height + 4, NOTICE_W, 'notice');
  }
  function placeAll() { for (const [el, p] of S.placed) { if (!el.isConnected) S.placed.delete(el); else placeOne(el, p.spec); } }
  // One-time line when tabs are narrower than 72 px (inventory #1).
  // Tab overflow is never silent and never leaves zero tabs (02-D, 02-F): tabs that do not fit are hidden farthest from
  // the active tab first, and one control counts them and lists every tab (Tab strip "All tabs · N", One row "+N").
  function fitTabs() {
    const L = layout(); if (L !== 'strip' && L !== 'onerow') return;
    const list = win.querySelector('[data-chrome] .fr-tablist'); if (!list) return;
    // Every pass starts from the whole row: a second pass (two renders before one frame) never adds a second button (ux7).
    win.querySelectorAll('[data-chrome] .fr-tabs-more').forEach(x => x.remove()); list.querySelectorAll('[data-fit-hidden]').forEach(x => x.removeAttribute('data-fit-hidden'));
    // The kept tab is the selected row on screen: the list's order is not T().tabs (pinned first, split-held tabs left out).
    const tabs = [...list.querySelectorAll('[role=tab]')]; const a = Math.max(0, tabs.findIndex(t => t.getAttribute('aria-selected') === 'true'));
    // No 1px allowance: in One row the address sits over the current tab, so a sliver of overflow scrolls the row.
    const over = () => list.scrollWidth > list.clientWidth;
    if (!over()) return;
    const more = document.createElement('button');
    more.type = 'button'; more.className = 'dk-btn dk-quiet fr-tabs-more'; more.dataset.act = 'all-tabs';
    if (L === 'onerow') list.before(more); else list.after(more); // One row: at the row's start, away from New tab (B7-2)
    const order = tabs.map((el, i) => ({ el, d: Math.abs(i - a) + (i > a ? 0.5 : 0) })).filter(x => x.el !== tabs[a]).sort((x, y) => y.d - x.d);
    let hidden = 0;
    const label = () => { more.textContent = L === 'onerow' ? `${hidden} more tabs` : `All tabs · ${tabs.length}`; more.setAttribute('aria-label', `All tabs: ${tabs.length}, ${hidden} not shown`); };
    for (const x of order) { if (!over()) break; x.el.setAttribute('data-fit-hidden', ''); hidden++; label(); }
    label();
  }
  // The All tabs list (API.md § 7a, Chrome's Tab search): a search field over this space's tabs with their favicons and
  // sites. Focus stays in the field; ↑ ↓ move the highlight (aria-activedescendant); Enter or a click selects the tab.
  function allTabs(at) {
    closeMenu();
    const door = at ?? [...win.querySelectorAll('[data-chrome] .fr-tabs-more, .fr-address')].find(onView) ?? null;
    els.menus.innerHTML = '<div class="dk-menu fr-alltabs" role="dialog" aria-label="All tabs"><input type="text" class="fr-alltabs-q" role="combobox" aria-expanded="true" aria-controls="fr-alltabs-list" aria-autocomplete="list" aria-label="Search tabs" placeholder="Search tabs" spellcheck="false" autocomplete="off"><div role="listbox" id="fr-alltabs-list" aria-label="Tabs"></div></div>';
    const box = els.menus.firstElementChild, q = box.querySelector('input'), list = box.querySelector('[role=listbox]');
    const lead = t => (t.view && !t.glyph ? `<span class="dk-tab-glyph">${icon(glyphOf(t.view), 14)}</span>` : t.glyph ? `<span class="dk-tab-glyph">${icon(t.glyph, 14)}</span>` : DuntonKit.fav(t.pages?.[0]?.site ?? t.site));
    let rows = [], cur = 0;
    const draw = () => {
      const s = q.value.trim().toLowerCase();
      rows = T().tabs.map((t, i) => ({ t, i })).sort((x, y) => (y.t.pinned ? 1 : 0) - (x.t.pinned ? 1 : 0)).filter(({ t }) => !s || `${t.title} ${hostOf(t.url)}`.toLowerCase().includes(s));
      cur = Math.max(0, Math.min(cur, rows.length - 1));
      list.innerHTML = rows.length ? rows.map(({ t, i }, k) => `<div role="option" id="fr-at-${k}" class="fr-at-row" data-tab="${esc(t.id)}" aria-selected="${i === T().active}"${k === cur ? ' data-cur' : ''}>${lead(t)}<span class="fr-at-title" data-heft="content">${esc(t.title)}</span><span class="fr-at-site" data-text="meta">${esc(hostOf(t.url))}</span></div>`).join('')
        : `<p class="fr-at-none" data-text="meta">No tab matches “${esc(q.value.trim())}”</p>`;
      if (rows.length) { q.setAttribute('aria-activedescendant', `fr-at-${cur}`); list.querySelector('[data-cur]')?.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
    };
    const wr = win.getBoundingClientRect(), w = Math.min(360, wr.width - 16);
    box.style.width = `${w}px`;
    draw(); cur = Math.max(0, rows.findIndex(x => x.i === T().active)); draw(); // the highlight starts on the selected tab
    const r = door ? rel(door.getBoundingClientRect()) : { left: 8, right: 8 + w, bottom: 8, width: w };
    const x = r.width < w && r.left + r.width / 2 > wr.width / 2 ? r.right - w : r.left; // from the button's right edge when it sits in the right half
    box.style.left = `${Math.max(8, Math.min(x, wr.width - w - 8))}px`; box.style.top = `${Math.min(r.bottom + 4, wr.height - box.offsetHeight - 8)}px`;
    const back = door?.matches('.fr-address') ? null : door, opener = markOf(back);
    const done = (refocus = true) => { closeMenu(); if (refocus) focusQuietly(back?.isConnected ? back : twinOf(opener)); };
    const pick = id => { done(false); activate(id); requestAnimationFrame(() => focusQuietly(win.querySelector('[data-chrome] .fr-tablist [aria-selected="true"]'))); };
    const key = e => {
      const move = { ArrowDown: cur + 1, ArrowUp: cur - 1, Home: 0, End: rows.length - 1 }[e.key];
      if (move !== undefined && rows.length && !(e.key in { Home: 1, End: 1 } && q.value)) { e.preventDefault(); cur = (move + rows.length) % rows.length; draw(); }
      else if (e.key === 'Enter' && rows[cur]) { e.preventDefault(); pick(rows[cur].t.id); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); }
      else if (e.key === 'Tab') done(false);
    };
    q.addEventListener('input', () => { cur = 0; draw(); });
    q.addEventListener('keydown', key);
    list.addEventListener('mousedown', e => e.preventDefault()); // focus stays in the field
    list.addEventListener('click', e => { const o = e.target.closest('[role=option]'); if (o) pick(o.dataset.tab); });
    const outside = e => { if (!box.contains(e.target)) done(false); };
    setTimeout(() => document.addEventListener('pointerdown', outside), 0);
    S.menuClose = () => document.removeEventListener('pointerdown', outside);
    q.focus();
    return { close: done };
  }
  // The two identity doors (D1). The title opens the one switcher (10-switcher); the caption opens spaces and Profiles
  // (11-spaces). Each falls back to a frame menu when no variant is built in this combination.
  function summonFor(viewId, by) {
    const l = Dunton.router.letterFor(viewId); const def = l && Dunton.variant(viewId, l);
    const st = def && (def.summonState ?? Object.values(def.summonKeys ?? {})[0]);
    return st ? summon(viewId, st, { invoker: document.activeElement, by }) : null;
  }
  function switcher(at) {
    if (!project() && !S.status.runWindow) return spacesSheet(at); // a space with no Project has no Project switcher (ux4)
    if (summonFor('10-switcher', 'title')) return;
    const items = DuntonData.projects.map(p => { const sp = DuntonData.spaces.find(x => x.project === p.id); return sp && { label: p.name, note: [sp.name, sp.profile === profile().id ? null : DuntonKit.short(DuntonKit.profileOf(sp.id))].filter(Boolean).join(' · '), role: 'menuitemradio', checked: project()?.id === p.id, act: 'space', space: sp.id }; }).filter(Boolean);
    openMenu(items, { at, label: 'Switch Project', onPick: it => { if (it.act === 'space' && it.space !== S.space) setSpace(it.space); } });
  }
  function spacesSheet(at) {
    if (summonFor('11-spaces', 'caption')) return;
    const items = S.status.runWindow ? [] : [{ heading: `This space: ${space().name}` }, ...spaceDoors(), 'separator']; // then the spaces, grouped by Profile
    for (const p of DuntonData.profiles) { const list = DuntonData.spaces.filter(x => x.profile === p.id); if (!list.length) continue; items.push({ heading: p.name }); for (const x of list) items.push({ label: x.name, role: 'menuitemradio', checked: x.id === S.space, act: 'space', space: x.id }); }
    items.push('separator', { label: 'Spaces on one Profile share its saved logins', note: 'Each Profile keeps its own', act: 'none' });
    openMenu(items, { at, label: 'Spaces and Profiles', onPick: it => { if (pickSpaceDoor(it)) return; if (it.act === 'space' && it.space !== S.space) setSpace(it.space); } });
  }
  // "Make this a Project…" (ux4, founder 2026-10-31): Projects are a quiet action, never a mode. One step names the tabs
  // the Project will hold; picking it makes this space's fixture Project in place (kit/data.js `madeProjects`), with Undo.
  const MAKE_PROJECT = 'Make this a Project…';
  const shownEl = sel => [...win.querySelectorAll(sel)].find(el => el.getClientRects().length > 0) ?? null;
  function askMakeProject(at) {
    const sp = space(); if (!sp || project() || S.status.runWindow) return false;
    const name = DuntonData.madeProjects?.[sp.id] ?? 'New Project';
    const web = T().tabs.filter(t => !t.view), sites = [...new Set(web.map(t => DuntonData.sites[t.site]?.name ?? hostOf(t.url)).filter(Boolean))];
    const holds = !web.length ? 'It starts with no tabs' : `It holds this space’s ${web.length === 1 ? 'tab' : `${web.length} tabs`}: ${sites.join(', ')}`;
    openMenu([{ heading: `New Project: ${name}` }, { label: 'Make Project', act: 'make', note: holds }, { label: 'Cancel', act: 'cancel' }],
      { at: at ?? shownEl('.fr-caption, .fr-plate-btn') ?? { x: 8, y: 8 }, label: MAKE_PROJECT, onPick: it => { if (it.act === 'make') makeProject(sp.id, name, web.length); } });
    return true;
  }
  function makeProject(spaceId, name, tabCount) {
    const sp = space(spaceId);
    const p = { id: `made-${spaceId}`, name, attention: 'quiet', why: 'Made from this space just now', last: 'just now', defaultSpace: spaceId, counts: { sources: 0, decisions: 0, threads: 0, views: tabCount } };
    const placeChanged = () => { if (S.space === spaceId) Dunton.settings.setContext({ space: spaceId, profile: sp.profile, project: sp.project ?? null }); spacesChanged(); };
    DuntonData.projects.push(p); sp.project = p.id; placeChanged();
    Dunton.toast(`${name} is a Project now, with ${sp.name}’s ${tabCount === 1 ? 'tab' : `${tabCount} tabs`}`, {
      undo: () => { const i = DuntonData.projects.indexOf(p); if (i >= 0) DuntonData.projects.splice(i, 1); sp.project = null; placeChanged(); },
    });
  }
  function tooSmallHint() {
    const slot = win.querySelector('.fr-hint-slot'); if (!slot) return;
    const t = win.querySelector('.fr-tablist .dk-tab');
    const small = t && (t.getBoundingClientRect().width < 72 || !!win.querySelector('.fr-tablist [data-fit-hidden]')); // tabs at their 72 px floor, the rest in All tabs
    // It names the layout it switches to and where (ux7): this space, or everywhere. Once per space.
    const sp = space()?.name ?? 'this space';
    slot.innerHTML = small && !S.hintDismissed[S.space] ? `<span class="fr-hint">Tabs too small? Vertical tabs:<button type="button" class="dk-btn dk-quiet" data-act="put-side" aria-label="Vertical tabs in ${esc(sp)}">In ${esc(sp)}</button><button type="button" class="dk-btn dk-quiet" data-act="put-side-all" aria-label="Vertical tabs everywhere">Everywhere</button><button type="button" class="dk-iconbtn" aria-label="Dismiss" data-act="hint-off">${icon('close', 12)}</button></span>` : '';
  }

  // ── the web page for the active tab (when no view owns the page). The frame's own page is the only valid [data-site]. ──
  function webPage(el = els.page) {
    if (el === els.page && S.instances.some(i => i.slot === els.page)) return; // a view owns the page
    const t = activeTab();
    const n = t && !t.view && el === els.page ? S.notes[t.id] : null;
    const note = n ? `<div class="fr-tab-note" role="status" data-chrome>${icon(n.icon, 15)}<span>${esc(n.text)}</span>${n.actions.map((x, i) => `<button type="button" class="dk-btn" data-act="note-action" data-i="${i}">${esc(x.label)}</button>`).join('')}</div>` : '';
    el.innerHTML = t && !t.view ? note + Sites.forView(t) : !t && el === els.page ? emptySpace() : '';
  }
  // A space with no open tab shows its own page, never another space's tab or address (ux6 S1.1).
  const emptySpace = () => `<div class="fr-empty" data-chrome><p><b data-heft="content">${esc(space()?.name ?? '')}</b> has no open tabs.</p><button type="button" class="dk-btn dk-primary" data-act="newtab">New tab</button></div>`;

  // ── content regions (API.md § 10): the person's content inside a view, issued and filled by the core ──
  // web-page: a tab's or link's page (a Glance). article: that page's own words, re-rendered (reading mode).
  // run-output: strings from DuntonData (a Run's result). The measures skip a region only while its HTML is unchanged.
  const regions = new WeakMap();
  const dataText = () => { const out = []; const walk = v => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); }; walk(DuntonData); return out; };
  function contentRegion(kind, spec = {}) {
    const el = document.createElement('div');
    el.className = 'dn-content-region'; el.dataset.contentRegion = kind;
    const page = spec.tabId ? T().tabs.find(t => t.id === spec.tabId) : spec;
    if (kind === 'web-page') el.innerHTML = Sites.forView(page ?? {});
    else if (kind === 'article') {
      const src = document.createElement('div'); src.innerHTML = Sites.forView(page ?? {});
      const blocks = [...src.querySelectorAll('h1, h2, h3, p, li, blockquote')].filter(b => !b.closest('nav, header, footer, aside') && !b.matches('.src') && !b.querySelector('h1, h2, h3, p, li') && b.textContent.trim());
      el.innerHTML = `<article>${blocks.map(b => { const t = /^H[123]$/.test(b.tagName) ? b.tagName.toLowerCase() : 'p'; return `<${t}>${esc(b.textContent.replace(/\s+/g, ' ').trim())}</${t}>`; }).join('')}</article>`;
    } else if (kind === 'run-output') {
      const known = new Set(dataText()); const blocks = spec.blocks ?? [];
      const bad = blocks.filter(b => !known.has(b)); if (bad.length) Dunton.notice(`contentRegion run-output: "${String(bad[0]).slice(0, 40)}" is not a DuntonData string; it was left out`);
      el.innerHTML = blocks.filter(b => known.has(b)).map(b => `<p>${esc(b)}</p>`).join('');
    } else if (kind === 'system-sheet') { // the operating system's own prompt: not Dunton UI (macOS wording)
      const cur = DuntonData.defaultBrowser?.current ?? 'Safari';
      const sheets = {
        'default-browser': { text: `Do you want to change your default web browser to “Dunton” or keep using “${cur}”?`, choices: [['dunton', 'Use “Dunton”'], ['keep', `Keep “${cur}”`]] },
        folder: { text: `Choose a folder for downloads: “${esc(DuntonData.downloadsFolder ?? 'Desktop')}”`, choices: [['cancel', 'Cancel'], ['choose', 'Choose']] },
        keychain: { text: `Dunton wants to use your confidential information stored in “${esc(spec.item ?? 'Chrome Safe Storage')}” in your keychain.`, choices: [['always', 'Always Allow'], ['deny', 'Deny'], ['allow', 'Allow']] },
      };
      const sh = sheets[spec.sheet];
      if (!sh) { Dunton.notice(`contentRegion system-sheet: unknown sheet "${spec.sheet}" (default-browser, folder, keychain)`); return el; }
      el.innerHTML = `<div class="dn-system-sheet" role="alertdialog" aria-label="System"><p>${esc(sh.text)}</p><div>${sh.choices.map(([v, l]) => `<button type="button" data-system-choice="${v}">${esc(l)}</button>`).join('')}</div></div>`;
    } else if (kind === 'page-picture') { // a picture of a page (a thumbnail): content, not Dunton UI; inert, scaled to the box
      el.setAttribute('role', 'img'); el.setAttribute('aria-label', `Picture of ${page?.title ?? 'a page'}`);
      el.innerHTML = `<div class="dn-page-picture" inert aria-hidden="true">${Sites.forView(page ?? {})}</div>`;
      // the scale lives on the region's own style, so the issued HTML never changes (contentRegionOf stays proven)
      new ResizeObserver(() => el.style.setProperty('--dn-picture-scale', String(el.clientWidth / 1280 || 0.2))).observe(el);
    } else { Dunton.notice(`contentRegion: unknown kind "${kind}" (web-page, article, run-output, system-sheet, page-picture)`); return el; }
    regions.set(el, { kind, html: el.innerHTML });
    return el;
  }
  const contentRegionOf = el => { const r = el && regions.get(el); return r && el.innerHTML === r.html ? r.kind : null; };

  // ── AI turn-on places: the only elements outside Settings where a control may turn AI on (Dunton.AI_TURN_ON_PLACES) ──
  const turnOnPlaces = new WeakSet();
  function aiTurnOnPlace(inst, place) {
    const el = document.createElement('div');
    el.className = 'dn-turn-on'; el.dataset.aiTurnOn = place;
    if ((Dunton.AI_TURN_ON_PLACES[place] ?? []).includes(inst.def.id) && place !== 'settings') turnOnPlaces.add(el);
    else Dunton.notice(`${inst.def.id}/${inst.def.variant}: aiTurnOnPlace("${place}") refused. AI turns on only in Settings and the first-run Shape question (${Dunton.AI_TURN_ON_PLACES['shape-question'].join(', ')})`);
    return el;
  }
  const aiTurnOnPlaceOf = el => { const p = el?.closest?.('[data-ai-turn-on]'); return p && turnOnPlaces.has(p) ? p.dataset.aiTurnOn : null; };

  // ── focus-trap probe (heft-core asks; core only). Tab from the last control and Shift+Tab from the first: if either is
  // stopped and focus stays inside, the surface keeps focus (a trap), and Heft measures it as a dialog. Focus is restored.
  const TABBABLE = 'button:not([disabled]), a[href], input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
  function probeFocusTrap(surface) {
    const inst = S.instances.find(i => i.slot && (i.slot === surface || surface.contains(i.slot)));
    if (inst && (inst.def.keys ?? []).some(k => k === 'Tab' || k === 'Shift+Tab')) return 'declares Tab in its keys';
    const f = [...surface.querySelectorAll(TABBABLE)].filter(e => e.getClientRects().length > 0 && e.checkVisibility({ visibilityProperty: true }) && !e.closest('[inert]'));
    if (!f.length) return null;
    const back = document.activeElement; let why = null;
    S.quietFocus = true; S.probing = true;
    try {
      for (const [el, shiftKey] of [[f[f.length - 1], false], [f[0], true]]) {
        el.focus({ preventScroll: true });
        const ev = new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', shiftKey, bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        if (ev.defaultPrevented && surface.contains(document.activeElement)) why = 'keeps Tab inside';
      }
    } finally { if (back && back !== document.body) back.focus({ preventScroll: true }); else document.activeElement?.blur?.(); S.quietFocus = false; S.probing = false; }
    return why;
  }

  // ── menus: one at a time, in the window's menu layer. Item shape: core/API.md § 6. ──
  function openMenu(items, { at, label = 'Menu', onPick } = {}) {
    closeMenu();
    const list = []; const fill = () => list.splice(0, list.length, ...(typeof items === 'function' ? items() : items));
    fill();
    els.menus.innerHTML = menu(list, { label });
    const m = els.menus.firstElementChild;
    const wr = win.getBoundingClientRect();
    const p = at instanceof Element ? (r => ({ x: r.left - wr.left, y: r.bottom - wr.top + 4 }))(at.getBoundingClientRect()) : { x: at?.x ?? 8, y: at?.y ?? 8 };
    const x = Math.min(p.x, wr.width - m.offsetWidth - 8), y = Math.min(p.y, wr.height - m.offsetHeight - 8);
    m.style.left = `${Math.max(8, x)}px`; m.style.top = `${Math.max(8, y)}px`;
    const back = at instanceof Element ? at : document.activeElement, opener = markOf(back);
    const done = () => { closeMenu(); focusQuietly(back?.isConnected ? back : twinOf(opener)); }; // a view may have redrawn the opener
    const refresh = () => { const cur = document.activeElement?.dataset.i; fill(); const t = document.createElement('div'); t.innerHTML = menu(list, { label }); m.innerHTML = t.firstElementChild.innerHTML; if (cur != null) m.querySelector(`[data-i="${cur}"]`)?.focus(); };
    const off = menuBehave(m, list, { onPick: it => { if (!it || it.heading) return; const keep = onPick?.(it); if (keep === true && (typeof items === 'function' || ['menuitemcheckbox', 'menuitemradio'].includes(it.role))) refresh(); else done(); }, onClose: done });
    const outside = e => { if (!m.contains(e.target)) done(); };
    setTimeout(() => document.addEventListener('pointerdown', outside), 0);
    S.menuClose = () => { off(); document.removeEventListener('pointerdown', outside); };
    return { close: done };
  }
  function closeMenu() { S.menuClose?.(); S.menuClose = null; els.menus.innerHTML = ''; }
  // What identifies a control after a redraw has replaced it: its action, its name, its words.
  const markOf = el => ({ home: el?.closest?.('.dn-slot, [data-chrome]') ?? null, act: el?.dataset?.act, label: el?.getAttribute?.('aria-label'), text: el?.textContent?.trim() });
  const twinOf = ({ home, act, label, text } = {}) => { // only inside the opener's own slot: a page's menu button has no twin in the chrome
    const all = [...(home ?? win).querySelectorAll('button, a[href], [role=tab], [role=button], [role=switch]')].filter(el => el.getClientRects().length > 0);
    return all.find(el => act && el.dataset.act === act) ?? all.find(el => label && el.getAttribute('aria-label') === label) ?? all.find(el => text && el.textContent.trim() === text) ?? null;
  };
  // Focus without side effects (never summons the command box). Falls back to the page when el cannot take focus
  // (gone, hidden, or visibility:hidden like One row's active tab).
  function focusQuietly(el) {
    const ok = e => !!e?.isConnected && e.getClientRects().length > 0 && e.checkVisibility({ visibilityProperty: true });
    S.quietFocus = true;
    try { if (ok(el)) el.focus(); if (!ok(el) || document.activeElement !== el) { els.page.tabIndex = -1; els.page.focus(); } } finally { S.quietFocus = false; }
  }

  const layoutItems = () => {
    const ex = Dunton.settings.explain('layout', { scope: 'space' });
    return [
      { heading: `Layout · ${Dunton.settings.explain('layout').source}` },
      ...Object.entries(LAYOUT_NAMES).map(([v, l]) => ({ label: l, role: 'menuitemradio', checked: layout() === v, act: 'layout', value: v, setting: 'layout' })),
      { label: 'Only in this space', role: 'menuitemcheckbox', checked: spaceOnlyArmed, act: 'space-only', setting: 'layout.space', note: ex.text },
      'separator',
      { label: 'Profile colour on the frame', role: 'menuitemcheckbox', checked: !!Dunton.settings.get('profile.colour'), act: 'tint', setting: 'profile.colour', note: tintNote() },
    ];
  };
  let spaceOnlyArmed = false;
  // The frame block: layout, "Only in this space", Profile colour. Browser menu › Layout…, and right-click on empty sidebar
  // space or on the space caption (that one adds this space's AI switch first, R-fix3-1). Never on a tab (FF3).
  function layoutMenu(at, onSpace = false) {
    spaceOnlyArmed = Dunton.settings.explain('layout', { scope: 'space' }).stored !== undefined;
    // On the space: in a Project, this space's AI switch (R-fix3-1); with no Project, the one quiet way to start one (ux4).
    // Then the space's doors (ux8): Set up this space… (in a Project) and Library.
    const spaceHead = !onSpace || S.status.runWindow ? [] : [{ heading: `This space: ${space().name}` },
      ...(project() ? (spaceAiShown() ? [spaceAiItem()] : []) : [{ label: MAKE_PROJECT, act: 'make-project' }]), ...spaceDoors(), 'separator'];
    const hide = hasSide() ? ['separator', hideItem()] : [];
    openMenu(() => [...spaceHead, ...layoutItems(), ...hide], {
      at, label: 'Layout',
      onPick(it) {
        if (pickSpaceAi(it) || pickSpaceDoor(it)) return false;
        if (it.act === 'make-project') { setTimeout(() => askMakeProject(at)); return false; }
        if (it.act === 'layout') { const scope = spaceOnlyArmed ? 'space' : 'browser'; Dunton.settings.set('layout', it.value, { scope, toast: `${LAYOUT_NAMES[it.value]}${scope === 'space' ? ' in this space' : ''}` }); }
        else if (it.act === 'space-only') { spaceOnlyArmed = !spaceOnlyArmed; if (!spaceOnlyArmed && Dunton.settings.explain('layout.space').stored !== undefined) Dunton.settings.reset('layout.space', { toast: 'This space uses the default frame again' }); return true; }
        else if (it.act === 'tint') { // it changes where the colour comes from: All Profiles, or the Profile that set its own
        const own = Dunton.settings.explain('profile.colour').from === 'profile', on = !!Dunton.settings.get('profile.colour');
        Dunton.settings.set('profile.colour', !on, { scope: own ? 'profile' : 'browser', toast: `Profile colour is ${on ? 'off' : 'on'} ${own ? `in ${DuntonKit.short(profile())}` : 'in all Profiles'}` });
      }
        else if (it.act === 'side-hide') toggleSide();
        return false;
      },
    });
  }
  // The tab menu: tab verbs only, as in every browser (FF3). Views add items with a `menu: 'tab'` hook.
  function tabMenu(at, tabId) {
    const t = T().tabs.find(x => x.id === tabId); if (!t) return;
    const info = { id: t.id, title: t.title, url: t.url ?? '', site: t.site ?? null, view: t.view ?? null };
    const others = T().tabs.length > 1, isActive = activeTab()?.id === tabId;
    const moveTo = DuntonData.spaces.filter(x => x.profile === profile().id && x.id !== S.space);
    const items = [
      { label: 'Close tab', act: 'close', shortcut: '⌘W' }, { label: 'Reload', act: 'reload', shortcut: '⌘R' }, { label: 'Duplicate', act: 'duplicate' },
      { label: t.pinned ? 'Unpin' : 'Pin', act: 'pin' },
      ...(!isActive && !t.view ? [{ label: 'Open beside this page', act: 'beside' }] : []),
      ...(moveTo.length ? [{ label: 'Move to space…', act: 'move' }] : []),
      ...(others ? ['separator', { label: 'Close other tabs', act: 'close-others' }] : []),
      ...hookItems('tab', { tab: info }),
    ];
    openMenu(items, { at, label: 'Tab', onPick(it) {
      if (it.hookOwner) return pickHook(it);
      if (it.act === 'close') closeTab(tabId);
      else if (it.act === 'reload') { if (activeTab()?.id === tabId && !t.view) webPage(); }
      else if (it.act === 'duplicate') { const i = T().tabs.indexOf(t); T().tabs.splice(i + 1, 0, { ...t, id: `${t.id}:c${++S.newTabs}`, pinned: false }); render(); Dunton.toast(`Duplicated ${t.title}`); }
      else if (it.act === 'pin') { t.pinned = !t.pinned; render(); Dunton.toast(t.pinned ? `Pinned ${t.title}` : `Unpinned ${t.title}`, { undo: () => { t.pinned = !t.pinned; render(); } }); }
      else if (it.act === 'beside') Dunton.router.go('15-splits', { state: 'split' });
      else if (it.act === 'move') setTimeout(() => openMenu([{ heading: `Move “${t.title}” to` }, ...moveTo.map(x => ({ label: x.name, act: 'to', space: x.id }))], { at, label: 'Move to space', onPick: m => { if (m.act === 'to') { moveTab(tabId, m.space); Dunton.toast(`Moved ${t.title} to ${space(m.space).name}`); } } }));
      else if (it.act === 'close-others') closeOthers(tabId);
      return false;
    } });
  }
  // The Run bar's menu: the colour of every Run mark, in place (setting run.colour). Same scope rule as the Profile colour switch.
  function runMenu(at) {
    openMenu([{ heading: 'Run access' }, { label: 'Run colour…', act: 'run-colour', note: Dunton.settings.labelOf('run.colour', Dunton.settings.get('run.colour')) }], { at, label: 'Run bar', onPick(it) {
      if (it.act !== 'run-colour') return false;
      const own = Dunton.settings.explain('run.colour').from === 'profile', now = Dunton.settings.get('run.colour');
      setTimeout(() => openMenu([{ heading: 'Run colour' }, ...Dunton.settings.values('run.colour').map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === now, act: 'run-colour-pick', value: o.value }))], { at, label: 'Run colour',
        onPick: m => { Dunton.settings.set('run.colour', m.value, { scope: own ? 'profile' : 'browser', toast: `Run colour: ${Dunton.settings.labelOf('run.colour', m.value)}${own ? ` in ${DuntonKit.short(profile())}` : ''}` }); return false; } }));
      return false;
    } });
  }
  const contextMenu = (at, tabId, onSpace, onRunBar) => (onRunBar ? runMenu(at) : tabId != null ? tabMenu(at, tabId) : layoutMenu(at, onSpace));
  function closeOthers(tabId) {
    const before = [...T().tabs], active = T().active, keep = T().tabs.filter(x => x.id === tabId || x.pinned);
    T().tabs = keep; T().active = Math.max(0, keep.findIndex(x => x.id === tabId)); activate(tabId);
    Dunton.toast(`Closed ${before.length - keep.length} tabs`, { undo: () => { T().tabs = before; T().active = active; activate(before[active].id); } });
  }
  function browserMenu(at) {
    const size = Dunton.settings.get('text.size');
    const bigger = { standard: 'larger', larger: 'largest', largest: null }[size], smaller = { largest: 'larger', larger: 'standard', standard: null }[size];
    const hooked = hookItems('browser'); // a design may name these places itself: one line each
    const items = [
      { label: 'New tab', act: 'newtab', shortcut: '⌘T' }, { label: 'New window', act: 'noop', shortcut: '⌘N' }, 'separator',
      { heading: `Browser text · ${Dunton.settings.explain('text.size').text}` },
      ...(bigger ? [{ label: 'Bigger browser text', act: 'text', value: bigger, setting: 'text.size' }] : []),
      ...(smaller ? [{ label: 'Smaller browser text', act: 'text', value: smaller, setting: 'text.size' }] : []),
      'separator', ...BROWSER_PLACES.filter(p => !hooked.some(h => h.label && p.word.test(h.label))), { label: 'Settings', act: 'settings', shortcut: '⌘,' },
      ...hooked,
      'separator', { label: 'Layout…', act: 'layout-menu' },
      ...(hasSide() ? [hideItem()] : []),
    ];
    openMenu(items, { at, label: 'Browser menu', onPick(it) {
      if (it.hookOwner) return pickHook(it);
      if (it.act === 'newtab') newView();
      else if (it.act === 'text') Dunton.settings.set('text.size', it.value, { toast: `Browser text: ${Dunton.settings.labelOf('text.size', it.value)}` });
      else if (it.act === 'settings') openSettings({});
      else if (it.act === 'place') Dunton.router.go(it.view, {});
      else if (it.act === 'library') setTimeout(() => openLibrary('menu'));
      else if (it.act === 'layout-menu') setTimeout(() => layoutMenu(at));
      else if (it.act === 'side-hide') toggleSide();
    } });
  }
  // The colour switch says where it applies before you flip it (ux3 FA7): All Profiles, unless a Profile set its own.
  const tintNote = () => { const ex = Dunton.settings.explain('profile.colour'); return ex.source ? ex.text : `${ex.label} · ${Dunton.SCOPE_LABEL.browser}`; };
  // The one Project page (UX build 8, founder 11-04 answer 6): 03-home's `project` state, on ⌘J and from the Project button.
  // A 03-home letter without that state opens its own Project Home.
  function projectPage() { const l = Dunton.router.letterFor('03-home'), d = l && Dunton.variant('03-home', l); Dunton.router.go('03-home', d?.states.some(s => s.id === 'project') ? { state: 'project' } : {}); }
  function projectMenu(at) {
    const p = project();
    const aiOffHere = Dunton.settings.get('ai.project') === 'off'; // the one Project menu: views add to it, never a second one
    const items = [
      ...(p ? [{ heading: p.name }, { label: 'Open the Project page', act: 'home', shortcut: '⌘J' }] : [{ label: 'Open Home', act: 'home' }]),
      ...(layout() === 'sidebar' ? [] : [{ label: 'Switch Project…', act: 'switch', shortcut: '⌥Space' }]), // in the Sidebar the title is that door
      ...(spaceAiShown() ? [{ heading: `AI in this Project · ${Dunton.settings.explain('ai.project').text}` }, aiOffHere ? { label: 'Change in Settings', act: 'ai-settings' } : { label: 'Turn off AI in this Project', act: 'ai-off', setting: 'ai.project' },
        spaceAiItem()] : []),
      ...hookItems('project'),
    ];
    openMenu(items, { at, label: 'Project', onPick(it) {
      if (it.hookOwner) return pickHook(it);
      if (it.act === 'home') p ? projectPage() : Dunton.router.go('03-home', {});
      else if (it.act === 'switch') setTimeout(() => switcher(at));
      else if (it.act === 'ai-off') Dunton.settings.set('ai.project', 'off', { toast: 'AI is off in this Project' });
      else if (it.act === 'ai-settings') openSettings({ setting: 'ai.project' });
      else pickSpaceAi(it);
    } });
  }
  // The space's own AI switch: in the Project menu and on the space button's right-click, where a person looking for
  // "keep AI out of the bank work" goes first (final-round cold finds, R-fix3-1). One item and one pick for both menus.
  // Off means gone (ux3 opus-control 8): with both AI masters off there is no AI to switch off here, so no row, whatever
  // the Project or space switch says. With a master on and this Project's AI off, the row stays: it is the way back.
  const aiMasterOn = () => !!Dunton.settings.get('ai.answers') || !!Dunton.settings.get('ai.acts');
  const spaceAiShown = () => !!project() && aiMasterOn();
  const spaceAiItem = () => { const sp = space(); return Dunton.settings.get('ai.space') === 'off' ? { label: `AI is off in ${sp.name} · Change in Settings`, act: 'ai-space-settings' } : { label: `Turn off AI in ${sp.name} only`, act: 'ai-space-off', setting: 'ai.space' }; };
  function pickSpaceAi(it) {
    if (it.act === 'ai-space-off') Dunton.settings.set('ai.space', 'off', { toast: `AI is off in ${space().name}. The rest of ${project().name} keeps it.` });
    else if (it.act === 'ai-space-settings') openSettings({ setting: 'ai.space' });
    else return false;
    return true;
  }
  function siteMenu(at) {
    const site = hostOf(activeTab()?.url);
    if (!site) return Dunton.toast('This page has no site settings');
    const pn = DuntonKit.short(profile());
    // Helpers that offer themselves on the page (a `menu: 'site'` hook with `helper: true`) gather under one heading at
    // the end, one switch each (UX build 8); other site hooks keep their own groups.
    const hooked = () => { const all = hookItems('site', { site }), helpers = all.filter(it => it?.hookOwner?.helper);
      const rest = all.filter(it => !it?.hookOwner?.helper).filter((it, i, a) => !(it === 'separator' && (a[i + 1] === 'separator' || i === a.length - 1)));
      return [...rest, ...(helpers.length ? ['separator', { heading: 'Helpers on this site' }, ...helpers] : [])]; }; // last, so the arrow counts above stay
    const items = () => [
      { heading: `${site} · in ${pn}` },
      { label: 'Blocking on this site', role: 'menuitemcheckbox', checked: !!Dunton.settings.get('site.blocking', { site }), act: 'block', setting: 'site.blocking', note: Dunton.settings.explain('site.blocking', { site }).text },
      'separator', { heading: `Microphone · ${Dunton.settings.explain('site.permissions', { site }).source}` },
      ...Dunton.settings.values('site.permissions').map(o => ({ label: o.label, role: 'menuitemradio', checked: Dunton.settings.get('site.permissions', { site }) === o.value, act: 'mic', value: o.value, setting: 'site.permissions' })),
      ...hooked(),
    ];
    openMenu(items, { at, label: 'Site settings', onPick(it) {
      if (it.hookOwner) return pickHook(it);
      if (it.act === 'block') { const on = !!Dunton.settings.get('site.blocking', { site }); Dunton.settings.set('site.blocking', !on, { site, toast: on ? `Blocking is off on ${site}` : `Blocking is on for ${site}` }); }
      else if (it.act === 'mic') Dunton.settings.set('site.permissions', it.value, { site, toast: `Microphone: ${Dunton.settings.labelOf('site.permissions', it.value)} on ${site}` });
    } });
  }

  // ── events ──
  function onClick(e) {
    const hk = e.target.closest('[data-hook]');
    if (hk && win.contains(hk) && hk.closest('[data-chrome]')) {
      const h = Dunton.frameHooks[+hk.dataset.hook]; const el = e.target.closest('button, a, [role=button]');
      if (el && hk.contains(el) && !el.matches('[data-revoke], [data-lease-stop]')) { try { h?.onClick?.(el, hookInfo()); } catch (err) { console.error(err); } return; }
    }
    const b = e.target.closest('[data-act], [role=tab], [data-undo], [data-revoke], [data-lease-stop]');
    if (!b || !win.contains(b) || b.closest('.fr-menus') || !b.closest('[data-chrome], .fr-toast')) return;
    if (b.matches('[data-undo]')) { Dunton.settings.undo(); clearToast(); refocus(); return; }
    if (b.matches('[data-lease-stop]')) { try { S.status.leaseStop?.run(); } catch (err) { console.error(err); } return; }
    if (b.matches('[data-revoke]')) { const end = S.status.leaseEnd; S.status.leaseShown = false; S.status.leaseStop = null; S.status.leaseEnd = null; S.heldGrant = null; try { end?.(); } catch (err) { console.error(err); } render(); Dunton.toast(`Run ${DuntonData.lease.run}’s access to your tabs ended`); return; }
    if (b.matches('[role=tab]')) { if (e.target.closest('[data-close]')) return closeTab(b.dataset.tab); return activate(b.dataset.tab); }
    switch (b.dataset.act) {
      case 'newtab': return newView();
      case 'nav-back': return navAct('back');
      case 'nav-forward': return navAct('forward');
      case 'nav-reload': return navAct('reload') || (activeTab() && !activeTab().view ? webPage() : undefined);
      case 'all-tabs': return allTabs(b);
      case 'space-switch': case 'caption': return spacesSheet(b);
      case 'title': return switcher(b);
      case 'note-action': { const t = activeTab(); const n = t && S.notes[t.id]; const act = n?.actions?.[+b.dataset.i]; if (!act) return; delete S.notes[t.id]; webPage(); act.run?.(); return; }
      case 'menu': return browserMenu(b);
      case 'project': return S.status.runWindow ? Dunton.router.go('17d-run-review', {}) : projectMenu(b);
      case 'siteinfo': return siteMenu(b);
      case 'put-side': return Dunton.settings.set('layout', 'vtabs', { scope: 'space', toast: `Vertical tabs in ${space()?.name ?? 'this space'}` });
      case 'put-side-all': return Dunton.settings.set('layout', 'vtabs', { toast: 'Vertical tabs everywhere' });
      case 'hint-off': S.hintDismissed[S.space] = true; return tooSmallHint();
      case 'health': return Dunton.toast('The Runtime is not answering. Browsing works; Project features wait.');
      case 'project-waiting': { const pw = S.status.projectWaiting; return pw?.view ? Dunton.router.go(pw.view, { state: pw.state }) : undefined; }
      case 'health-words': { const hw = S.status.health; return hw?.view ? Dunton.router.go(hw.view, { state: hw.state }) : Dunton.toast(hw?.words ?? ''); }
    }
  }
  // A web page's own links (the frame's page, a Glance's page): subscribers get { url, title, element, rect, how }.
  const inWebPage = el => { const site = el.closest('[data-site]'); if (!site) return false; const reg = el.closest('[data-content-region]'); return reg ? contentRegionOf(reg) === 'web-page' : site.parentElement === els.page; };
  // how: click, enter, new-tab-click, alt-click, alt-enter, hold (the primary button held ~500 ms without moving), force
  // (a force click). The click that ends a hold someone took is swallowed.
  const HOLD_MS = 500;
  let held = null;
  const linkSend = (a, how) => {
    const ev = { url: a.getAttribute('href'), title: a.textContent.trim(), element: a, rect: rel(a.getBoundingClientRect()), how, inGlance: !!a.closest('[data-content-region]') };
    for (const sub of [...S.linkSubs].reverse()) { let took = false; try { took = sub.fn(ev) === true; } catch (err) { console.error(err); } if (took) return { ev, took: true }; }
    return { ev, took: false };
  };
  function onLink(e) {
    if (e.type === 'pointermove') { if (held && !held.fired && Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) { clearTimeout(held.timer); held = null; } return; }
    if (e.type === 'pointerup' || e.type === 'pointercancel') { if (held && !held.fired) { clearTimeout(held.timer); held = null; } return; }
    if (e.type === 'keydown' && e.key !== 'Enter') return;
    const a = e.target.closest?.('a[href]'); if (!a || !win.contains(a) || !inWebPage(a)) return;
    if (e.type === 'pointerdown') { if (e.button !== 0 || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return; clearTimeout(held?.timer); const h = { a, x: e.clientX, y: e.clientY, fired: false, took: false }; h.timer = setTimeout(() => { h.fired = true; h.took = linkSend(a, 'hold').took; }, HOLD_MS); held = h; return; }
    if (e.type === 'webkitmouseforcedown') { clearTimeout(held?.timer); held = { a, fired: true, took: linkSend(a, 'force').took }; return; }
    if (e.type === 'click' && held?.fired) { const took = held.took && held.a === a; held = null; if (took) { e.preventDefault(); e.stopPropagation(); return; } }
    const how = e.type === 'keydown' ? (e.altKey ? 'alt-enter' : 'enter') : e.altKey ? 'alt-click' : (e.metaKey || e.ctrlKey) ? 'new-tab-click' : 'click';
    const { ev, took } = linkSend(a, how);
    if (took) { e.preventDefault(); e.stopPropagation(); return; }
    if (/^#|^$/.test(ev.url)) e.preventDefault(); // stand-in pages never navigate
  }
  function onContext(e) {
    if (!e.target.closest('[data-chrome]') && inWebPage(e.target)) { // the page's own context menu: only hook items (API.md § 7b)
      const a = e.target.closest('a[href]');
      const items = hookItems('page', { link: a ? { url: a.getAttribute('href'), title: a.textContent.trim() } : null, selection: String(getSelection?.() ?? '') });
      if (!items.length) return;
      e.preventDefault(); const w = win.getBoundingClientRect();
      return openMenu(items.slice(1), { at: { x: e.clientX - w.left, y: e.clientY - w.top }, label: 'Page', onPick: it => (it.hookOwner ? pickHook(it) : undefined) });
    }
    if (!e.target.closest('[data-chrome]') || e.target.closest('input')) return;
    e.preventDefault();
    const tabEl = e.target.closest('[role=tab]');
    contextMenu({ x: e.clientX - win.getBoundingClientRect().left, y: e.clientY - win.getBoundingClientRect().top }, tabEl?.dataset.tab ?? null, !!e.target.closest('.fr-plate-btn'), !!e.target.closest('.fr-lease'));
  }
  // Mounted views, top slot first (dialog › overlay › side panel › band › page), the newest first within a slot.
  const SLOT_ORDER = ['dialog', 'overlay', 'side-panel', 'band', 'page', 'none'];
  const top = () => [...S.instances].reverse().sort((a, b) => SLOT_ORDER.indexOf(Dunton.slotFor(a.def, a.state)) - SLOT_ORDER.indexOf(Dunton.slotFor(b.def, b.state)));
  function onKeyDown(e) {
    if (S.probing || e.defaultPrevented || !win || win.closest('[hidden]')) return; // the trap probe's Tab reaches views' own listeners only
    const c = Dunton.comboOf(e);
    const typing = e.target.matches?.('input, textarea, [contenteditable]');
    const cmd = name => c === `Meta+${name}` || c === `Control+${name}`;
    const inChrome = e.target.closest?.('[data-chrome]');
    if ((c === 'Shift+F10' || c === 'ContextMenu') && inChrome) {
      e.preventDefault(); const r = rel(e.target.getBoundingClientRect());
      return contextMenu({ x: r.left + 8, y: r.bottom + 4 }, e.target.closest('[role=tab]')?.dataset.tab ?? null, !!e.target.closest('.fr-plate-btn'), !!e.target.closest('.fr-lease'));
    }
    // A summoned window-like view (a Glance) takes ⌘W, ⌘L and F6 while focus is inside it (its windowKeys).
    const owner = top().find(i => i.summoned && (i.def.windowKeys ?? []).includes(c) && i.slot?.contains(document.activeElement));
    if (owner?.api?.onKey && owner.api.onKey(c, e) !== false) { e.preventDefault(); return; }
    if (c === 'F6' || c === 'Shift+F6') { e.preventDefault(); return cycle(c === 'F6' ? 1 : -1); }
    if (cmd('T')) { e.preventDefault(); return newView(); }
    if (c === 'Control+Meta+S' && hasSide()) { e.preventDefault(); return toggleSide(); }
    if (c === 'Shift+Meta+A' || c === 'Control+Shift+A') { e.preventDefault(); return allTabs(null); } // Tab search (Chrome ⌘⇧A), every layout
    if (cmd('L')) { e.preventDefault(); const i = win.querySelector('.fr-address input'); i?.focus(); i?.select(); return; }
    if (cmd('K')) { e.preventDefault(); return summon('07-command', 'empty', { invoker: document.activeElement }); }
    if (cmd('Comma')) { e.preventDefault(); return openSettings({}); }
    if (cmd('W')) { e.preventDefault(); return closeTab(activeTab()?.id); } // ⌘W types nothing, so it works from a search box too
    if ((c === 'Meta+BracketLeft' || c === 'Meta+BracketRight') && !typing) { e.preventDefault(); return navAct(c === 'Meta+BracketLeft' ? 'back' : 'forward'); }
    if (inChrome?.matches?.('[data-chrome]') && e.target.closest('[role=tablist]') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(c)) {
      e.preventDefault(); const tabs = [...win.querySelectorAll('[data-chrome] .fr-tablist [role=tab]:not([data-fit-hidden])')]; let i = tabs.indexOf(e.target.closest('[role=tab]'));
      i = c === 'Home' ? 0 : c === 'End' ? tabs.length - 1 : i + (c === 'ArrowRight' || c === 'ArrowDown' ? 1 : -1);
      tabs[(i + tabs.length) % tabs.length].focus(); return;
    }
    if ((c === 'Enter' || c === 'Space') && inChrome && e.target.matches?.('[role=tab]')) { e.preventDefault(); return activate(e.target.dataset.tab); }
    // views: top-most first; plain keys never reach a view while the person is typing outside it
    for (const inst of top()) {
      if (!(inst.def.keys ?? []).includes(c) || !inst.api?.onKey) continue;
      if (typing && !/^(Control|Alt|Meta)\+|^Escape$|^Enter$|^Arrow|^Tab$/.test(c) && !inst.slot?.contains(e.target)) continue;
      if (inst.api.onKey(c, e) !== false) { e.preventDefault(); return; }
    }
    // summon keys: a view that is not on screen opens itself (its variant from the current combination)
    for (const id of Dunton.facts.keys()) {
      const l = Dunton.router.letterFor(id); const def = l && Dunton.variant(id, l);
      if (!def || !Dunton.summonChordsOf(def).includes(c) || S.instances.some(i => i.def === def)) continue;
      if (PROJECT_ONLY_VIEWS.includes(id) && !project()) continue; // a space with no Project has no switcher and no drawer (ux4): the chord does nothing
      e.preventDefault(); return summon(id, Dunton.summonStateOf(def, c), { invoker: document.activeElement, by: c });
    }
    if (c === 'Meta+J' && project()) { e.preventDefault(); return projectPage(); } // no view took ⌘J: the Project page (UX build 8); a plain space has none

    if (c === 'Escape') {
      if (S.menuClose) { e.preventDefault(); return closeMenu(); }
      const t = top().find(i => i.summoned) ?? S.instances.find(i => i.slot === els['side-panel'] && i.slot.contains(document.activeElement));
      if (t) { e.preventDefault(); return dismiss(t); } // Escape closes a side panel too (FD9)
    }
  }
  function onKeyUp(e) {
    const c = Dunton.comboOf(e);
    for (const inst of top()) if ((inst.def.keyUps ?? []).includes(c) && inst.api?.onKeyUp) { if (inst.api.onKeyUp(c, e) !== false) return; }
  }
  function cycle(dir) {
    const shown = el => !!el && el.getClientRects().length > 0;
    const tabs = [...win.querySelectorAll('.fr-tablist [role=tab]')].filter(shown); // One row hides the active tab (the address is it)
    const firstIn = el => el && el.childElementCount ? el.querySelector('[tabindex]:not([tabindex="-1"]), button:not([disabled]), a[href], input:not([disabled]), select, textarea') ?? el : null;
    // address → tabs → band → page → side panel → notes and cards a view marks data-f6-region (API.md § 6)
    // Each region is [where focus lands, the box it owns]. Focus anywhere in a box counts as being there; nowhere counts as the page.
    const addressBox = win.querySelector('.fr-address'), livePage = els.page.hidden ? els.cover : els.page;
    const regions = [[addressBox?.querySelector('input'), addressBox], [els.lease.hidden ? null : firstIn(els.lease), els.lease], [tabs.find(t => t.getAttribute('aria-selected') === 'true') ?? tabs[0], win.querySelector('.fr-tablist')], [firstIn(els.band), els.band],
      [livePage.querySelector('[tabindex], button, a, input') ?? livePage, livePage], [els['side-panel'].hidden ? null : firstIn(els['side-panel']), els['side-panel']],
      ...[...win.querySelectorAll('.dn-slot [data-f6-region]')].map(r => [firstIn(r) ?? r, r])].filter(([to]) => shown(to));
    const active = document.activeElement;
    let i = active === document.body ? regions.findIndex(([, box]) => box === livePage) : regions.findLastIndex(([, box]) => box?.contains(active));
    i = i < 0 ? (dir > 0 ? 0 : regions.length - 1) : (i + dir + regions.length) % regions.length;
    const [to] = regions[i];
    if (to === els.page) els.page.tabIndex = -1;
    if (!to.matches('[tabindex], button, a[href], input, select, textarea')) to.tabIndex = -1;
    to.focus();
  }
  // Select a tab without routing: the chrome (address, Back, Forward) follows it and the mounted views stay.
  function selectTab(tabId) {
    const i = T().tabs.findIndex(t => t.id === tabId); if (i < 0) return false;
    T().active = i; render(); Dunton.bus.emit('tab:select', { id: tabId }); return true;
  }
  function activate(tabId) {
    const i = T().tabs.findIndex(t => t.id === tabId); if (i < 0) return false;
    const pick = T().tabs[i]; const info = { id: pick.id, title: pick.title, url: pick.url ?? '', site: pick.site ?? null, view: pick.view ?? null };
    if ([...S.activateSubs].reverse().some(sub => sub.fn(info) === true)) return selectTab(tabId); // a page view that holds this tab keeps it
    T().active = i;
    const t = T().tabs[i];
    const holder = grantHolder();
    if (holder && (!t.view || t.view === holder.def.id)) { // the view holding a live grant stays mounted: bar, stop, keys and clock go with the person
      const owner = S.instances.find(x => x.slot === els.page), cover = !!owner && !t.view;
      els.page.hidden = cover; els.cover.hidden = !cover; els.cover.innerHTML = '';
      render(); if (cover) webPage(els.cover); else if (!owner) webPage();
      return Dunton.bus.emit('tab:select', { id: tabId }), true;
    }
    if (t.view) Dunton.router.go(t.view, {});
    else if (Dunton.router.current()?.view !== '02-frame' || Dunton.router.current()?.state === 'palette') Dunton.router.go('02-frame', { state: 'rest' });
    else { render(); webPage(); }
    return true;
  }
  function closeTab(tabId, { silent = false } = {}) {
    const i = T().tabs.findIndex(t => t.id === tabId);
    if (i < 0 || T().tabs.length <= 1) return false;
    const wasActive = i === T().active;
    const t = T().tabs.splice(i, 1)[0]; delete S.notes[t.id];
    if (i < T().active) T().active -= 1;
    if (T().active >= T().tabs.length) T().active = T().tabs.length - 1;
    if (wasActive && !silent) activate(activeTab().id); // the page goes with its tab
    else { render(); if (!activeTab().view) webPage(); }
    if (silent) return true; // a view that sets up its own starting tabs (a restore) closes without a toast or an Undo
    const undo = () => { T().tabs.splice(i, 0, t); T().active = i; if (wasActive) activate(t.id); else { render(); webPage(); } };
    // Closing a Thread's tab never looks like losing the Thread (B16): it stays in the Project.
    const thread = t.kind === 'thread' && ai().on('threads');
    Dunton.toast(thread ? `Thread “${t.title}” is still in ${project() ? 'the Project' : 'Threads'}` : `Closed ${t.title}`, { undo });
    return true;
  }
  const TAB_LOOK = ['title', 'glyph', 'phrase', 'tooltip', 'streaming', 'placeholder', 'pages']; // what a view may set on a tab it opened
  const PLACEHOLDERS = ['waiting', 'failed']; // a dashed tab that is not loaded yet; tabs.update(id, { placeholder: null }) promotes it
  function openTab({ title, url = '', site = null, kind, glyph, phrase, tooltip, streaming, placeholder, fromRect } = {}, { background = false } = {}) {
    if (placeholder && !PLACEHOLDERS.includes(placeholder)) { Dunton.notice(`tabs.open: placeholder must be ${PLACEHOLDERS.join(' or ')}`); placeholder = null; }
    const t = { id: `${S.space}:o${Date.parse(Dunton.clock.iso) % 1000}${T().tabs.length}`, title: title ?? url, url, site, ...(kind ? { kind } : {}), glyph, phrase, tooltip, streaming: !!streaming, placeholder: placeholder ?? null };
    T().tabs.push(t);
    if (background || placeholder) { render(); if (fromRect) flyTo(fromRect, t.id); return t.id; } // stays where the person is
    activate(t.id); // like a click on the new tab: a page view gives way to the web page
    if (fromRect) flyTo(fromRect, t.id);
    return t.id;
  }
  function updateTab(id, patch = {}) {
    const t = T().tabs.find(x => x.id === id); if (!t) return false;
    if (patch.placeholder && !PLACEHOLDERS.includes(patch.placeholder)) { Dunton.notice(`tabs.update: placeholder must be ${PLACEHOLDERS.join(' or ')} or null`); return false; }
    if (patch.pages && !(Array.isArray(patch.pages) && patch.pages.length === 2 && patch.pages.every(x => x?.title))) { Dunton.notice('tabs.update: pages must be two { title, url, site } (a split) or null'); return false; }
    for (const k of TAB_LOOK) if (k in patch) t[k] = patch[k];
    render(); return true;
  }
  // A one-line notice on a tab's own page, shown whenever that tab is selected (Form text not kept · Sign in again).
  function noteTab(id, spec) {
    if (!T().tabs.some(t => t.id === id)) return false;
    if (!spec) delete S.notes[id];
    else S.notes[id] = { icon: spec.icon ?? 'info', text: String(spec.text ?? ''), actions: (spec.actions ?? []).slice(0, 2).map(x => ({ label: String(x.label), run: x.run })) };
    if (activeTab()?.id === id) webPage();
    return true;
  }
  // Move a tab (a View) to another space without closing it, so it keeps its history.
  function moveTab(id, spaceId) {
    if (!space(spaceId)) return false;
    const from = Object.keys(S.bySpace).find(k => S.bySpace[k].tabs.some(t => t.id === id)); if (!from || from === spaceId) return false;
    const src = S.bySpace[from]; const i = src.tabs.findIndex(t => t.id === id);
    if (src.tabs.length <= 1) return false;
    const [t] = src.tabs.splice(i, 1); if (src.active >= src.tabs.length || src.active > i) src.active = Math.max(0, src.active - 1);
    tabsOf(spaceId).tabs.push(t);
    render(); if (from === S.space && !activeTab()?.view) webPage(); Dunton.bus.emit('tabs:change', { id, from, to: spaceId });
    return true;
  }
  const spacesChanged = () => { render(); refreshViews(); Dunton.bus.emit('spaces:change'); };
  function retireSpace(id) {
    const L = DuntonData.spaces; const i = L.findIndex(x => x.id === id); if (i < 0 || L.length <= 1) return null;
    const [s] = L.splice(i, 1);
    if (S.space === id) setSpace((L.find(x => x.profile === s.profile) ?? L[0]).id);
    spacesChanged();
    return { undo: () => { if (!L.includes(s)) { L.splice(Math.min(i, L.length), 0, s); spacesChanged(); } } };
  }
  // A short shrink from where something was kept to its new tab (reduced motion: none).
  function flyTo(from, tabId) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    requestAnimationFrame(() => {
      const tabEl = win.querySelector(`[data-tab="${CSS.escape(tabId)}"]`); if (!tabEl) return;
      const to = rel(tabEl.getBoundingClientRect());
      const g = document.createElement('div'); g.className = 'fr-fly'; g.setAttribute('aria-hidden', 'true');
      Object.assign(g.style, { left: `${from.x ?? from.left}px`, top: `${from.y ?? from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
      els.menus.append(g);
      requestAnimationFrame(() => Object.assign(g.style, { left: `${to.x}px`, top: `${to.y}px`, width: `${to.width}px`, height: `${to.height}px`, opacity: '0' }));
      setTimeout(() => g.remove(), 360);
    });
  }

  // ── toasts (Undo appears in under 400 ms; the toast stays until the next change or 6 s) ──
  let toastTimer, lastFocus = null;
  document.addEventListener('focusin', e => { if (!e.target.closest?.('.fr-toast')) lastFocus = e.target; });
  // Undo returns focus: the same element, else its twin after a re-render (same name), else the active tab, else the page.
  // Queued, so it runs after retireOff() (also queued, by refreshViews) has brought a retired view back (R-fix-runs-leases-1).
  const refocus = () => queueMicrotask(() => {
    const shown = el => !!el && el.isConnected && el !== document.body && el.getClientRects().length > 0 && el.checkVisibility({ visibilityProperty: true });
    const label = lastFocus?.getAttribute?.('aria-label');
    const twin = label && [...win.querySelectorAll('[aria-label]')].find(el => el.getAttribute('aria-label') === label && shown(el));
    focusQuietly([lastFocus, twin, win.querySelector('.fr-tablist [aria-selected="true"]')].find(shown) ?? els.page);
  });
  function showToast({ text, undo, action, at }) {
    els.toast.innerHTML = toast(text, { undo: !!undo, action: action?.label });
    const b = els.toast.querySelector('[data-undo]');
    if (b && undo) b.onclick = e => { e.stopPropagation(); undo(); clearToast(); refocus(); };
    const ab = els.toast.querySelector('[data-toast-action]');
    if (ab && action?.run) ab.onclick = e => { e.stopPropagation(); action.run(); clearToast(); refocus(); };
    // at: an element (a Glance): the toast sits at that element's bottom edge instead of the window's
    const r = at instanceof Element && win.contains(at) ? rel(at.getBoundingClientRect()) : null;
    els.toast.toggleAttribute('data-at', !!r);
    if (r) { els.toast.style.setProperty('--toast-x', `${r.x + r.width / 2}px`); els.toast.style.setProperty('--toast-y', `${r.y + r.height - 16}px`); }
    Dunton.announce(text);
    clearTimeout(toastTimer); toastTimer = setTimeout(clearToast, Dunton.toastMs ?? 6000);
  }
  function clearToast() { els.toast.innerHTML = ''; }

  // ── views in slots: one view per slot; a new view in an occupied slot disposes the old one ──
  const slotEl = name => ({ page: els.page, overlay: els.overlay, 'side-panel': els['side-panel'], band: els.band, dialog: els.dialogBox, none: null }[name]); // none: core frame states only
  // The fields of ctx the frame keeps current. update() runs when any of them (other than state) changed.
  function context() {
    const at = Dunton.settings.context();
    return {
      runAccess: DuntonData.lease.access ?? Dunton.RUN_ACCESS_DEFAULT, // what the grant holds: 'read-only' (Read and fill only, the default) or 'may-send'
      layout: layout(), newTabShows: Dunton.settings.get('newView') === 'palette' ? 'palette' : 'home', ai: ai(),
      theme: document.documentElement.dataset.protoTheme ?? 'cream', density: document.documentElement.dataset.density ?? 'comfortable',
      greyscale: 'grey' in document.documentElement.dataset, windowSize: { width: win.offsetWidth, height: win.offsetHeight },
      profile: profile(), space: space(), project: project(), contextIds: `${at.profile}|${at.space}|${at.project}`, ask: S.ask?.id ?? null,
      input: Dunton.input(), // the words typed with this move (link part `input`), or null (R-ux2-I2-1)
    };
  }
  const keyOf = c => JSON.stringify({ ...c, ai: { answers: c.ai.answers, acts: c.ai.acts, f: Object.keys(Dunton.aiFeatures ?? {}).filter(f => c.ai.on(f)) }, profile: c.profile?.id, space: c.space?.id, project: c.project?.id });
  function refresh(inst) { const c = context(); const k = keyOf(c); const changed = k !== inst.ctxKey; Object.assign(inst.ctx, c); inst.ctxKey = k; return changed; }
  function makeCtx(inst) {
    const { def, ctl, slot } = inst;
    const settings = {
      // `where` reads the value for another place ({ space, profile, project }), as set() writes it (R-ux6-S2-5).
      get: (id, o) => (o?.where ? Dunton.settings.resolve(id, { site: o.site, where: { ...Dunton.settings.context(), ...o.where } }).value : Dunton.settings.get(id, o)), explain: (id, o) => Dunton.settings.explain(id, o), values: id => Dunton.settings.values(id), labelOf: (id, v) => Dunton.settings.labelOf(id, v), confirmOf: id => Dunton.settings.row(id)?.confirm ?? null,
      search: q => { const typed = String(q).trim().toLowerCase(); return Dunton.settings.search(q).map(r => ({ id: r.id, label: r.label, of: r.of ?? null, scope: r.scope, scopes: r.scopes, onInSettingsOnly: !!r.onInSettingsOnly, exact: (r.need ?? []).some(p => p.toLowerCase() === typed) })); },
      set: (id, v, o) => Dunton.settings.set(id, v, o), reset: (id, o) => Dunton.settings.reset(id, o),
      undo: () => Dunton.settings.undo(), // the last set, as the toast's Undo does (REQUESTS R-23d-1)
      // fires when the row's stored value changes at any scope, and when a context change (space, Profile, Project) changes its effective value
      on(id, fn) {
        const base = Dunton.settings.row(id)?.of ?? id; let last = Dunton.settings.get(id);
        const offs = [Dunton.bus.on('setting', e => { if (e.id === base) { last = Dunton.settings.get(id); fn(e); } }), Dunton.bus.on('context', () => { const v = Dunton.settings.get(id); if (v !== last) { last = v; fn({ id, context: true, value: v }); } })];
        ctl.signal.addEventListener('abort', () => offs.forEach(o => o()));
      },
    };
    const address = () => win.querySelector('.fr-address');
    const input = () => win.querySelector('.fr-address input');
    const shell = {
      address: {
        element: () => address(), input: () => input(),
        rect: () => (address() ? rel(address().getBoundingClientRect()) : null),
        focus: () => { const i = input(); i?.focus(); i?.select(); },
        setText: v => { const i = input(); if (i) i.value = v; }, restoreText: () => { const i = input(); if (i) i.value = document.activeElement === i ? i.dataset.url ?? '' : i.dataset.rest ?? ''; }, // at rest the domain (§ 5b)
        on: (type, fn) => win.addEventListener(type, e => { if (e.target.matches?.('.fr-address input')) fn(e); }, { signal: ctl.signal }),
        onMove: fn => { const off = Dunton.bus.on('frame:chrome', fn); ctl.signal.addEventListener('abort', off); },
      },
      page: {
        rect: () => rel(els.page.getBoundingClientRect()),
        onLink: fn => { const sub = { fn }; S.linkSubs.push(sub); ctl.signal.addEventListener('abort', () => { S.linkSubs = S.linkSubs.filter(x => x !== sub); }); },
        onNav: fn => { const sub = { fn }; S.navSubs.push(sub); render(); ctl.signal.addEventListener('abort', () => { S.navSubs = S.navSubs.filter(x => x !== sub); render(); }); },
      },
      tabs: {
        list: () => T().tabs.map(t => ({ id: t.id, title: t.title, url: t.url ?? '', site: t.site ?? null, view: t.view ?? null })),
        activeId: () => activeTab()?.id ?? null, activate: (id, o) => (o?.route === false ? selectTab(id) : activate(id)), select: id => selectTab(id),
        close: (id, o) => closeTab(id, o ?? {}), open: (spec, o) => openTab(spec, o ?? {}),
        update: (id, patch) => updateTab(id, patch), note: (id, spec) => noteTab(id, spec), move: (id, spaceId) => moveTab(id, spaceId),
        rect: id => { const el = [...win.querySelectorAll('[data-chrome] [role=tab][data-tab]')].find(x => x.dataset.tab === id); return el && !el.hasAttribute('data-fit-hidden') && el.getClientRects().length ? rel(el.getBoundingClientRect()) : null; },
        onActivate: fn => { const sub = { fn }; S.activateSubs.push(sub); ctl.signal.addEventListener('abort', () => { S.activateSubs = S.activateSubs.filter(x => x !== sub); }); },
      },
      anchor: name => { const sel = ANCHORS[name]; if (!sel) { Dunton.notice(`shell.anchor: unknown "${name}" (${Object.keys(ANCHORS).join(', ')})`); return null; } const el = anchorEl(name); return el ? rel(el.getBoundingClientRect()) : null; },
      place: (el, spec) => {
        if (!el || !inst.slot?.contains(el)) { Dunton.notice(`shell.place: the element must be inside ${def.id}/${def.variant}'s own slot`); return; }
        if (!spec) { S.placed.delete(el); return; }
        if (!spec.sheet && !spec.under && !spec.from) { Dunton.notice('shell.place: pass { under: <anchor> | { tab } }, { from: <anchor> } or { sheet: true }'); return; }
        if (spec.from && !ANCHORS[spec.from]) { Dunton.notice(`shell.place: unknown anchor "${spec.from}" (${Object.keys(ANCHORS).join(', ')})`); return; }
        if (typeof spec.under === 'string' && !ANCHORS[spec.under]) { Dunton.notice(`shell.place: unknown anchor "${spec.under}" (${Object.keys(ANCHORS).join(', ')})`); return; }
        S.placed.set(el, { spec, inst }); placeOne(el, spec);
        if (!inst.placing) { inst.placing = true; ctl.signal.addEventListener('abort', () => { for (const [e, p] of S.placed) if (p.inst === inst) S.placed.delete(e); }); }
      },
      desktop: spec => setDesktop(inst, spec),
      previewLayout: name => { if (name && !LAYOUT_NAMES[name]) { Dunton.notice(`previewLayout: unknown layout "${name}"`); return; } S.preview = name ? { layout: name, owner: inst } : null; render(); refreshViews(); },
      asks: {
        current: () => S.ask?.id ?? null,
        claim: id => { if (S.ask && S.ask.id !== id) return false; S.ask = { id, owner: inst }; refreshViews(); return true; },
        release: id => { if (S.ask?.id === id) { S.ask = null; refreshViews(); } },
      },
      spaces: {
        list: () => DuntonData.spaces.map(s => ({ id: s.id, name: s.name, profile: s.profile, project: s.project ?? null })),
        current: () => S.space, activate: id => setSpace(id), create: spec => createSpace(spec),
        rename: (id, name) => { const x = DuntonData.spaces.find(y => y.id === id); const n = String(name ?? '').trim(); if (!x || !n) return false; x.name = n; spacesChanged(); return true; },
        retire: id => retireSpace(id), // → { undo() } or null (the last space cannot be retired)
        makeProject: () => askMakeProject(), // "Make this a Project…" for the current space (ux4): true when its step opened
        move: (id, beforeId = null) => { const L = DuntonData.spaces; const i = L.findIndex(x => x.id === id); if (i < 0) return false; const [x] = L.splice(i, 1); const j = beforeId ? L.findIndex(y => y.id === beforeId) : -1; L.splice(j < 0 ? L.length : j, 0, x); spacesChanged(); return true; },
      },
      status: patch => { S.statusOwner = inst; setStatus({ ...S.status, ...patch }); },
      newTabCount: () => S.newTabs,
    };
    return {
      root: slot, view: { id: def.id, variant: def.variant }, state: inst.state, summoned: inst.summoned, summonedBy: inst.by, data: DuntonData, clock: Dunton.clock, signal: ctl.signal,
      bounds: () => { const r = (slot ?? els.page).getBoundingClientRect(); return { width: Math.round(r.width), height: Math.round(r.height) }; },
      settings, shell,
      go: (id, o = {}) => Dunton.router.go(id, o), back: () => history.back(),
      close: () => (inst.summoned || inst.slot === els['side-panel'] ? dismiss(inst) : Dunton.router.go(def.id, { variant: def.variant, state: def.quietState })), // a side panel closes (FD9)
      summon: (id, state) => !!summon(id, state, { invoker: document.activeElement }),
      openMenu: (items, o) => openMenu(items, o), openSettings: o => openSettings(o ?? {}), setRunAccess: v => setRunAccess(v),
      contentRegion: (kind, spec) => contentRegion(kind, spec),
      aiTurnOnPlace: place => aiTurnOnPlace(inst, place),
      toast: (t, o) => Dunton.toast(t, o), announce: t => Dunton.announce(t),
    };
  }
  // A card in place of a view that cannot run here (not built for this frame, or its AI switch is off).
  const cardDef = (def, why, state) => { const row = offSetting(def, state); return { id: def.id, variant: def.variant, card: true, origin: row ? { def, state } : null, slot: { default: 'page' }, quietState: 'none', taskState: 'none', states: [{ id: 'none', label: why }], layouts: Dunton.LAYOUTS,
    // A Run that turning Runs off stopped leaves its sentence here, under the off line, so the page it was on says what
    // happened (R-ux6-S2-3, opus-control 3.6). Only on a Runs page: another feature's page never shows a Run's words.
    mount: ctx => { const f = Dunton.FEATURE_VIEWS[def.id], note = f && Dunton.aiFeatures[f]?.group === 'acts' && featureOff(def.id) ? Dunton.runs.offNote() : null;
      ctx.root.innerHTML = `<div class="fr-notbuilt" data-unavailable><p>${esc(why)}</p>${note ? `<p>${esc(note)}</p>` : ''}${row ? '<button type="button" class="dk-btn">Open Settings</button>' : ''}</div>`; ctx.root.querySelector('button')?.addEventListener('click', () => openSettings({ setting: row }), { signal: ctx.signal }); return {}; } }; };
  // The switch that keeps this state from showing, if one does.
  const offSetting = (def, state) => {
    const f = Dunton.FEATURE_VIEWS[def.id];
    if (f && !ai().on(f)) { const group = Dunton.aiFeatures[f].group; return ai()[group] ? `ai.feature.${f}` : `ai.${group}`; } // the group first, then its one feature
    const g = def.states.find(s => s.id === state)?.needsAI; return g && !ai()[g] ? `ai.${g}` : null;
  };
  function eligible(def, state) {
    const st = def.states.find(s => s.id === state);
    if (featureOff(def.id)) return 'This is turned off. You can turn it back on in Settings.'; // the view never mounts, so no part of it shows
    if (!def.layouts.includes(layout())) return `${def.name} is not built for ${LAYOUT_NAMES[layout()]}. It is built for ${def.layouts.map(f => LAYOUT_NAMES[f]).join(', ')}.`;
    if (st?.needsAI && !ai()[st.needsAI]) return `This state needs ${st.needsAI === 'answers' ? 'Answers' : 'Agent Runs'} on. It is turned on in Settings › Shape.`;
    return null;
  }
  // Show a view. Primary (routed): replaces every view and closes summoned ones. Summoned: replaces only its slot.
  // Sequence for an instance that stays: refresh ctx → update() when context changed → setState(state).
  function show(def, state, { summoned = false, invoker = null, by = null } = {}) {
    if (!summoned) { keepGrant(def); S.retired = null; els.page.hidden = false; els.cover.hidden = true; els.cover.innerHTML = ''; }
    const why = eligible(def, state);
    if (why) { if (summoned) { Dunton.toast(why); return null; } Dunton.notice(`${def.id}/${def.variant}: ${why}`); def = cardDef(def, why, state); state = 'none'; }
    const slot = slotEl(Dunton.slotFor(def, state));
    if (!summoned) for (const i of S.instances.filter(x => x.summoned)) unmountInst(i);
    let inst = S.instances.find(i => i.def === def && !def.card);
    if (inst && inst.slot === slot) {
      const changed = refresh(inst); inst.state = state; inst.ctx.state = state;
      try { arrange(() => { if (changed) inst.api?.update?.(); inst.api?.setState?.(state); }); } catch (err) { console.error(err); }
      after(); return inst;
    }
    if (inst) unmountInst(inst);
    if (!summoned) for (const i of [...S.instances]) unmountInst(i); // a new primary view replaces everything
    for (const i of S.instances.filter(x => x.slot === slot)) unmountInst(i); // one view per slot
    const ctl = new AbortController();
    if (slot) { slot.dataset.view = def.id; slot.dataset.variant = def.variant; }
    inst = { def, state, slot, ctl, summoned, invoker, by };
    inst.ctx = makeCtx(inst); refresh(inst);
    try { arrange(() => { inst.api = def.mount(inst.ctx) ?? {}; inst.api.setState?.(state); }); }
    catch (err) { console.error(err); (slot ?? els.page).innerHTML = `<div class="fr-notbuilt">${esc(def.id)}/${esc(def.variant)} failed to mount: ${esc(err.message)}</div>`; inst.api = {}; }
    S.instances.push(inst);
    // A view that switched space while mounting was not listed yet, so refreshViews() skipped it: catch its ctx up now (R-fix2-1).
    if (refresh(inst)) { try { arrange(() => inst.api?.update?.()); } catch (err) { console.error(err); } }
    after();
    return inst;
  }
  function tabFromHeading() {
    const owner = S.instances.find(i => i.slot === els.page && !i.def.card), t = owner && T().tabs.find(x => x.view === owner.def.id);
    if (!t || t.view === 'settings' || t.title === 'Turned off') return; // Settings keeps its one-word name
    // A heading that is a question or a sentence names its tab with data-tab-title (build 7: onboarding, import).
    const h1 = els.page.querySelector('h1');
    let h = (h1?.dataset.tabTitle ?? h1?.textContent)?.replace(/\s+/g, ' ').trim();
    // Home is "Home", except a Project's page, which takes the Project's name (ux3 cleanup, 03-home/d).
    if (t.view === '03-home') h = h && (window.DN?.projects ?? []).some(p => p.name === h) ? h : 'Home';
    if (h && h !== t.title) { t.title = h; t.ownTitle = h; render(); }
  }
  // A person leaving for another view (Home, Settings, ⌘K) does not end a grant: the frame keeps the bar, End access and the
  // hatch. A link or a Run view starts clean, so one measured state never carries a grant into the next.
  function keepGrant(def) {
    if (!Dunton.router.movedByPerson() || Dunton.RUN_ONLY_VIEWS.includes(def.id)) { S.heldGrant = null; return; }
    const holder = grantHolder(); if (holder && holder.def !== def) S.heldGrant = { tabs: [...grantTabs()] };
  }
  function unmountInst(inst, { restoreFocus = false } = {}) {
    try { inst.api?.unmount?.(); } catch (e) { console.error(e); }
    inst.ctl.abort();
    if (inst.slot) { inst.slot.innerHTML = ''; delete inst.slot.dataset.view; delete inst.slot.dataset.variant; }
    let redraw = false; // what a view owned ends with it: status, a layout preview, the desktop stage, the one ask
    if (S.statusOwner === inst) { S.statusOwner = null; S.status = { leaseShown: false, leaseStop: null, runtimeProblem: null, health: null, runWindow: null, projectProgress: null, pendingProject: null, projectWaiting: null }; redraw = true; }
    if (S.preview?.owner === inst) { S.preview = null; redraw = true; }
    if (S.desktop?.owner === inst) { S.desktop = null; els.desktop.innerHTML = ''; els.desktop.hidden = true; redraw = true; }
    if (S.ask?.owner === inst) S.ask = null;
    if (redraw && !applying()) render();
    S.instances = S.instances.filter(i => i !== inst);
    after();
    if (restoreFocus) focusQuietly(inst.invoker);
  }
  function after() {
    if (!S.instances.some(i => i.slot === els.page)) webPage();
    els.dialog.hidden = !els.dialogBox.childElementCount;
    els['side-panel'].hidden = !els['side-panel'].childElementCount;
    placeSlots();
    Dunton.bus.emit('frame:changed');
  }
  // After a context or axis change: refresh every ctx and call update() where something changed.
  function refreshViews() { for (const inst of [...S.instances]) { if (refresh(inst)) { try { arrange(() => inst.api?.update?.()); } catch (e) { console.error(e); } } } queueMicrotask(() => { if (!applying()) retireOff(); }); } // after every listener of this change has run: a view's own listener must not draw over the card
  // A switch turned off in place leaves nothing blank (synthesis S2): a page shows the card, whose button opens Settings; a
  // panel or overlay closes. Undo turns the switch back on and brings the view back.
  function retireOff() {
    if (S.retired && !offSetting(S.retired.def, S.retired.state)) { const r = S.retired; S.retired = null; show(r.def, r.state); return; }
    for (const inst of [...S.instances]) {
      if (!S.instances.includes(inst)) continue;
      if (inst.def.card) { const o = inst.def.origin; if (o && !offSetting(o.def, o.state)) { show(o.def, o.state); return; } continue; }
      const off = offSetting(inst.def, inst.state), empty = inst.slot === els['side-panel'] && !inst.slot.childElementCount;
      if (!off && !empty) continue;
      if (!inst.summoned && [els.page, els.dialogBox].includes(inst.slot)) { show(inst.def, inst.state); return; }
      S.retired = { def: inst.def, state: inst.state };
      unmountInst(inst);
    }
  }
  function summon(viewId, state, { invoker = null, by = null } = {}) {
    const letter = Dunton.router.letterFor(viewId);
    const def = letter && Dunton.variant(viewId, letter);
    if (!def) { Dunton.toast(`${Dunton.facts.get(viewId)?.title ?? viewId} is not built yet`); return null; }
    return show(def, state ?? def.summonState ?? def.taskState, { summoned: true, invoker, by });
  }
  function dismiss(inst) { if (S.instances.includes(inst)) unmountInst(inst, { restoreFocus: true }); }
  function openSettings(o) { Dunton.router.go('settings', { search: o.search, setting: o.setting ?? o.settingId, scope: o.scope }); }
  // Named chrome controls a note or bubble can point at (shell.anchor): window coordinates of the visible one.
  // API.md § 5b. `project` and `plate` are the old names of `title` and `caption` (strip layouts: the Project control and the plate).
  const ANCHORS = { address: '.fr-address', site: '.dk-siteinfo', title: ['.fr-title, .fr-project', '.fr-caption, .fr-plate-btn, .fr-run-plate'], project: ['.fr-title, .fr-project', '.fr-caption, .fr-plate-btn, .fr-run-plate'], caption: '.fr-caption, .fr-plate-btn, .fr-run-plate', plate: '.fr-caption, .fr-plate-btn, .fr-run-plate',
    health: '.fr-health', tabs: '.fr-tablist', 'active-tab': '.fr-tablist [aria-selected="true"]', 'new-tab': '.fr-newtab, .fr-newrow', menu: '[data-act="menu"]',
    // A list is tried in order (ux7): `bookmark` and `downloads` are the controls a view's hook names with data-anchor, else
    // where those places live. No layout has a Library button (ux8): `library` (old `floor`) is the Browser menu, which lists it.
    floor: '[data-act="menu"]', library: '[data-act="menu"]', lease: '.fr-lease',
    bookmark: ['[data-chrome] [data-anchor="bookmark"]', '.fr-address'], downloads: ['[data-chrome] [data-anchor="downloads"]', '[data-act="menu"]'] };
  const onView = x => x.getClientRects().length > 0 && x.checkVisibility({ visibilityProperty: true });
  const anchorEl = name => [].concat(ANCHORS[name] ?? []).map(sel => [...win.querySelectorAll(sel)].find(onView)).find(Boolean) ?? null;
  // The desktop stage: another app's window in front of the Dunton window (a Window Glance opens over it). The app is
  // a core-issued web-page region; the Dunton window behind is inactive. Cleared when the view that asked unmounts.
  function setDesktop(inst, spec) {
    if (!spec) { if (S.desktop?.owner === inst) { S.desktop = null; els.desktop.innerHTML = ''; els.desktop.hidden = true; render(); } return; }
    S.desktop = { owner: inst, site: spec.site };
    els.desktop.innerHTML = '';
    const app = contentRegion('web-page', { site: spec.site, title: spec.title ?? DuntonData.sites[spec.site]?.name ?? spec.site, url: spec.url ?? '' });
    els.desktop.append(app); els.desktop.hidden = false; render();
  }

  function setSpace(id) {
    const sp = space(id);
    if (!sp) { Dunton.notice(`Unknown space ${id}`); return null; }
    if (S.space === id) return { windowChanged: false };
    const from = profile();
    S.space = id; tabsOf(id);
    Dunton.settings.setContext({ space: id, profile: sp.profile, project: sp.project ?? null });
    const windowChanged = from.id !== sp.profile;
    if (!applying()) {
      Dunton.bus.emit('space', { id, windowChanged }); // the router keeps the link true
      render(); if (!S.instances.some(i => i.slot === els.page)) webPage(); refreshViews();
      if (!S.arranging) showSelected(); // a person's switch: the page follows the space's selected tab (ux6 S1.1)
      if (windowChanged) { win.dataset.windowSwap = ''; setTimeout(() => delete win.dataset.windowSwap, 400); Dunton.announce(`${DuntonKit.short(profile())}’s window came forward`); }
    }
    return { windowChanged };
  }
  // After a person switches space, the address, the selected tab and the page always agree (ux6 S1.1, fable-afternoon 1):
  // the page shows that space's selected tab, its view or its web page, and a space with no tab shows its own empty page.
  // A view that switches space inside its own mount, setState or update (a review fixture) arranges the page itself.
  function showSelected() {
    const t = activeTab(), owner = S.instances.find(i => i.slot === els.page && !i.summoned);
    if (t?.view) { if (owner?.def.id !== t.view) Dunton.router.go(t.view, {}); return; }
    if (owner) Dunton.router.go('02-frame', { state: 'rest' }); // a page view gives way to the web page (or the empty page)
  }
  function createSpace({ project: pid = null, profile: prof, name } = {}) {
    if (!DuntonData.profiles.some(p => p.id === prof)) { Dunton.notice(`createSpace: unknown Profile ${prof}`); return null; }
    const p = DuntonData.projects.find(x => x.id === pid);
    const id = `${prof}-${Dunton.slug(name ?? p?.name ?? 'space')}`;
    if (!DuntonData.spaces.some(s => s.id === id)) { DuntonData.spaces.push({ id, name: name ?? p?.name ?? 'New space', profile: prof, project: pid }); DuntonData.views[id] = []; }
    return id;
  }
  function setTabSet(set) { if (S.tabSet !== set) { S.tabSet = set; S.bySpace = {}; if (!applying()) render(); } }
  // The grant's own choice (founder, 2026-10-30). The picker (DuntonKit.accessPicker) and the review panel's link both end here.
  function setRunAccess(value) {
    if (!Dunton.RUN_ACCESS.some(o => o.value === value)) return Dunton.notice(`setRunAccess: "${value}" is not may-send or read-only`);
    const g = DuntonData.lease; if (g.access === value) return undefined;
    g.access = value; g.scope = (value === 'read-only' ? DuntonData.accessExamples.readOnly : DuntonData.accessExamples.withSending).scope;
    if (!applying()) { render(); refreshViews(); }
    return undefined;
  }
  function setStatus(st) {
    const known = DuntonData.runs.some(r => r.id === st.runWindow);
    if (st.runWindow && !known) Dunton.notice(`shell.status: unknown Run "${st.runWindow}"`);
    const pendKnown = DuntonData.projects.some(p => p.id === st.pendingProject);
    if (st.pendingProject && !pendKnown) Dunton.notice(`shell.status: unknown Project "${st.pendingProject}"`);
    S.status = { leaseTabs: Array.isArray(st.leaseTabs) ? st.leaseTabs.map(String) : null, leaseShown: !!st.leaseShown, leaseStop: st.leaseStop?.run ? st.leaseStop : null, leaseEnd: typeof st.leaseEnd === 'function' ? st.leaseEnd : null, runtimeProblem: st.runtimeProblem ?? null, health: st.health?.words ? st.health : null, runWindow: known ? st.runWindow : null, projectProgress: st.projectProgress ?? null,
      pendingProject: pendKnown ? st.pendingProject : null, projectWaiting: st.projectWaiting?.words ? st.projectWaiting : null };
    render();
  }
  function newView() {
    S.newTabs++;
    if (Dunton.settings.get('newView') === 'palette') {
      if (!T().tabs.some(t => t.view === '03-home')) { T().tabs.unshift({ id: `${S.space}:home`, title: 'Home', view: '03-home', pinned: true, site: null, url: '' }); T().active++; }
      render(); return summon('07-command', 'empty', { invoker: document.activeElement });
    }
    // A window has one Home tab: ⌘T with Home already open selects it (OP10, FD13). Either way the tab is in this space
    // and the cursor is in the empty address. Home opens in its quiet state: a review state is a fixture that may move
    // the space (03-home 'first-tab' sits in General); Home counts new tabs itself (shell.newTabCount) for its first-tab line.
    const home = T().tabs.findIndex(t => t.view === '03-home');
    const focusAddress = () => { const i = win.querySelector('.fr-address input'); i?.focus(); i?.select(); };
    if (home >= 0 && T().active === home && Dunton.router.current()?.view === '03-home') return focusAddress();
    if (home >= 0) T().active = home;
    else { T().tabs.push({ id: `${S.space}:n${S.newTabs}`, title: 'Home', view: '03-home', site: null, url: '' }); T().active = T().tabs.length - 1; }
    const off = Dunton.bus.on('ready', () => { off(); focusAddress(); }); // after the route has drawn the chrome
    render(); Dunton.router.go('03-home', {}); return undefined;
  }

  const api = {
    mount, render, webPage, show, summon, dismiss, openMenu, allTabs, openSettings, setRunAccess, newView, refreshViews, setSpace, setTabSet, setStatus, createSpace, contentRegionOf, aiTurnOnPlaceOf, probeFocusTrap, aiOn: f => ai().on(f), aiGroupOn: g => !!ai()[g],
    layoutNames: LAYOUT_NAMES, el: () => win, state: () => ({ space: S.space, tabSet: S.tabSet, tabs: T().tabs, active: T().active, status: S.status, instances: S.instances }),
    currentSite: () => S.lastHost[S.space] ?? hostOf(activeTab()?.url) ?? null,
    // Back to the web tab the person was on, when it still matches (OP11: a drawer or panel never moves the selection elsewhere).
    setActiveTab(match) { const last = T().tabs.findIndex(t => t.id === S.lastWeb[S.space] && match(t)); const i = last >= 0 ? last : T().tabs.findIndex(match); if (i >= 0) T().active = i; },
    ensureViewTab(viewId, title, ownTitle = title) {
      // A view that shows the current page (Reader mode, a Project drawer over it) declares tab: 'current': no tab of its own (FS13, OP11).
      const def = Dunton.variant(viewId, Dunton.router.letterFor(viewId) ?? '');
      if (def?.tab === 'current') { if (activeTab()?.view) this.setActiveTab(t => !t.view); return; }
      let i = T().tabs[T().active]?.view === viewId ? T().active : T().tabs.findIndex(t => t.view === viewId);
      if (i < 0) { T().tabs.push({ id: `${S.space}:v-${viewId}`, title, view: viewId, site: null, url: '' }); i = T().tabs.length - 1; }
      T().tabs[i].title = title; T().tabs[i].ownTitle = ownTitle; // a title can change with the context (a feature turned off)
      T().active = i;
    },
  };
  // ⌘K finds the same quiet action (ux4). `project: false`: listed only in a space with no Project (API.md § 7b).
  Dunton.command({ id: 'core:make-project', label: MAKE_PROJECT, project: false, need: ['make this a Project', 'start a Project', 'new Project', 'show Projects', 'keep these tabs together'],
    run: () => setTimeout(() => askMakeProject()) }); // after the command box has closed and given focus back
  window.Frame = api;
})();
