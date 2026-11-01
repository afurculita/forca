// Settings: every inventory row in 8 sections on the internal-page template (API.md § Internal pages), a sticky section
// rail, and search (the Backstop part of Reach). Opened with ⌘, or ⌃, or from any "Change" link through
// ctx.openSettings({ settingId, scope }). Turning an AI switch on happens only here. UX build 2: FS1–FS7, FD8.
(() => {
  const { esc, settingRow, icon } = DuntonKit;
  // The site section comes last: it is about one page, not the browser (fable-afternoon 3).
  const ORDER = ['General', 'Appearance', 'Profiles and spaces', 'Answers and Runs', 'Links and search', 'Browsing', 'Glance', 'Sites'];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const siteOf = r => (r.target === 'site' ? Frame.currentSite() : undefined); // site rows show the site of the last page
  // The names the captions use: Profile first, then space, then Project (§ 4).
  const names = () => {
    const at = Dunton.settings.context();
    return { profile: DuntonKit.short(DuntonKit.profileOf(at.space)), space: DuntonData.spaces.find(s => s.id === at.space)?.name ?? '', project: DuntonData.projects.find(p => p.id === at.project)?.name ?? '' };
  };
  // Where a change lands, in § 4's words. The button shows the short form; the menu names the space and the Project.
  const scopeWord = sc => ({ browser: Dunton.SCOPE_LABEL.browser, profile: `Only in ${names().profile}`, space: 'Only in this space', project: 'Only in this Project' })[sc];
  const scopeName = sc => { const n = names(); return { browser: Dunton.SCOPE_LABEL.browser, profile: `Only in ${n.profile}`, space: `Only in this space, ${n.space}`, project: `Only in this Project, ${n.project || 'none open'}` }[sc]; };

  // ── AI, said as it is (opus-control 3.2, 3.3, 3.7) ──
  // Whether a master ("AI in Dunton" counts as both) is on in one space: its own switches, then that Project's and that
  // space's own AI rows. A switch draws what holds across the places its scope covers: on, off, or mixed.
  const R = (id, where) => Dunton.settings.resolve(id, { where }).value;
  const whereOf = sp => ({ profile: sp.profile, space: sp.id, project: sp.project ?? null });
  const onIn = (id, sp) => { const w = whereOf(sp); return R('ai.project', w) !== 'off' && R('ai.space', w) !== 'off' && (Dunton.settings.row(id).all ?? [id]).some(x => !!R(x, w)); };
  const spacesIn = sc => { const at = Dunton.settings.context(); return DuntonData.spaces.filter(sp => sc === 'browser' || (sc === 'profile' ? sp.profile === at.profile : sc === 'project' ? sp.project === at.project : sp.id === at.space)); };
  const andList = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] ?? '');
  const profName = pid => DuntonKit.short(DuntonData.profiles.find(p => p.id === pid));
  const isMaster = r => ['ai.all', 'ai.answers', 'ai.acts'].includes(r.id);
  function aiState(id, scope) {
    const list = spacesIn(scope).map(sp => ({ sp, on: onIn(id, sp) })), on = list.filter(x => x.on), off = list.filter(x => !x.on);
    if (!off.length) return { state: 'on' };
    if (!on.length) return { state: 'off' };
    if (scope !== 'browser') return { state: 'mixed', words: on.length >= off.length ? `On, except in ${andList(off.map(x => x.sp.name))}` : `Off, except in ${andList(on.map(x => x.sp.name))}` };
    // All Profiles: name each Profile, and the spaces where a Profile that is on keeps it off.
    const pids = [...new Set(list.map(x => x.sp.profile))];
    const onParts = [], offNames = [];
    for (const pid of pids) {
      const mine = list.filter(x => x.sp.profile === pid), offHere = mine.filter(x => !x.on);
      if (offHere.length === mine.length) offNames.push(profName(pid));
      else onParts.push(offHere.length ? `${profName(pid)} (not ${andList(offHere.map(x => x.sp.name))})` : profName(pid));
    }
    return { state: 'mixed', words: offNames.length ? `On in ${andList(onParts)} · off in ${andList(offNames)}` : `On in ${andList(onParts)}` };
  }
  const mixedSwitch = html => html.replace(/role="switch" class="dk-switch" aria-checked="(true|false)"/, 'role="switch" class="dk-switch is-mixed" aria-checked="mixed"');
  // The place rows name their place (opus-control 3.7): "AI in KYC flow", not "AI in this space".
  // Any other row keeps its base row's label: a scoped copy (frame.profile) draws as "Browser frame" at its scope (FS2).
  const placeLabel = r => (r.id === 'ai.space' ? `AI in ${names().space}` : r.id === 'ai.project' ? `AI in ${names().project}` : (r.of ? Dunton.settings.row(r.of) : r).label);

  // A Run working right now stops when Runs turn off where it works, so the switch asks first (opus-control 3.6).
  const RUN_SWITCHES = ['ai.acts', 'ai.all', 'ai.feature.runs', 'ai.project', 'ai.space'];
  function runStoppedBy(id, value, scope) {
    const w = Dunton.runs.working(); if (!w || !RUN_SWITCHES.includes(id)) return null;
    if ((id === 'ai.project' || id === 'ai.space') ? value !== 'off' : value !== false) return null;
    const at = Dunton.settings.context(), sc = id === 'ai.project' ? 'project' : id === 'ai.space' ? 'space' : scope ?? 'browser';
    const hits = sc === 'browser' || (sc === 'profile' ? w.profile === at.profile : sc === 'project' ? w.project === at.project : w.space === at.space);
    return hits ? w : null;
  }

  // Until the person picks a scope, a row is drawn at the scope its value in force comes from, so it never reads On
  // while a narrower scope (a link's profileColour=off, a space's own frame) has it Off.
  const inForce = r => { const from = r.target === 'site' || r.of ? null : Dunton.settings.explain(r.id).from; return from && r.scopes?.includes(from) ? from : r.scope; };

  // An `of` row (frame.space) draws only as a search hit, and then as its base row "Browser frame" at its fixed scope (FS2).
  // Every row says its value once: the control shows it, so the line under the label carries only what the control
  // cannot (where it applies, where an inherited value comes from). UX5 Q1 item 4 (fable-afternoon 10, opus-control 3.10).
  function rowHTML(r, scope, { inSite = false } = {}) {
    // Off means gone (ux3 opus-control 8): the Project and space AI rows mean nothing while both AI masters are off.
    if ((r.id === 'ai.project' || r.id === 'ai.space') && !Dunton.settings.get('ai.answers') && !Dunton.settings.get('ai.acts')) return '';
    if (r.id === 'ai.project' && !names().project) return ''; // no Project here, so there is no Project to keep AI out of
    if (r.id === 'ai.all') { // one switch over both masters, everywhere: on, off everywhere, or mixed with the places named
      const st = aiState('ai.all', 'browser'), words = st.state === 'on' ? 'On' : st.state === 'off' ? 'Off everywhere' : st.words;
      const row = settingRow(r, { value: st.state === 'on', text: '' });
      return `<div class="sp-row" data-row="ai.all" data-scope="browser" data-ai-state="${st.state}">${st.state === 'mixed' ? mixedSwitch(row) : row}<p class="sp-caption"><span>${esc(words)}</span></p><p class="sp-note">${esc(r.note)}</p></div>`;
    }
    const site = siteOf(r);
    if (r.target === 'site' && !site) return '';
    const base = r.of ? Dunton.settings.row(r.of) : r;
    if (r.of) scope = r.scope;
    // All Profiles off is off in every Profile: the row then edits All Profiles, the only switch that can turn it back on.
    if (base.resolve === 'stricter' && Dunton.settings.explain(r.id).from === 'browser' && !Dunton.settings.get(r.id)) scope = 'browser';
    const ex = Dunton.settings.explain(r.id, { scope: site || r.of ? undefined : scope, site });
    const scoped = !site && base.scopes.length > 1; // the scope is part of the caption, as a small menu (FS3)
    // A site row in its own section needs no "on figma.com"; found by search, it keeps it.
    // A master draws what holds across its scope's places: a press on a mixed switch turns it off (opus-control 3.2).
    const ai = isMaster(r) ? aiState(r.id, scope) : null;
    let html = settingRow({ ...base, id: r.id, label: placeLabel(r) }, { ...ex, ...(ai ? { value: ai.state === 'on' } : {}), text: site && !inSite ? ex.text : '' }, { scopeLabel: site && !inSite ? `on ${site}` : undefined });
    if (ai?.state === 'mixed') html = mixedSwitch(html);
    const opts = Dunton.settings.values(base.id), isSwitch = opts.length === 2 && opts.every(o => typeof o.value === 'boolean');
    // inherited at this scope: say from where; a switch says On or Off beside where it applies; other controls show their value
    const value = ai ? (ai.state === 'mixed' ? ai.words : ai.state === 'on' ? 'On' : ex.label) : ex.stored === undefined && ex.from !== 'default' ? `${ex.label} · ${ex.source}` : isSwitch ? ex.label : '';
    const scopeCtl = r.of ? `<span>${esc(scopeWord(scope))}</span>` : `<button type="button" class="sp-scope-btn" aria-haspopup="menu" aria-label="Where this applies: ${esc(scopeName(scope))}" data-scope-menu>${esc(scopeWord(scope))}${icon('chevron', 12)}</button>`;
    const caption = scoped ? `<p class="sp-caption">${value ? `<span>${esc(value)}</span><span aria-hidden="true">·</span>` : ''}${scopeCtl}</p>` : '';
    const note = r.note ? `<p class="sp-note">${esc(r.note)}</p>` : '';
    const feats = r.id === 'ai.answers' || r.id === 'ai.acts' ? features(r.id.split('.')[1]) : '';
    return `<div class="sp-row" data-row="${esc(r.id)}" data-scope="${scope}"${ai ? ` data-ai-state="${ai.state}"` : ''}>${html}${caption}${note}${feats}</div>`;
  }
  let searchQ = ''; // the current search: a feature switch it finds opens its list (REQUESTS R-06a-1)
  const openLists = new Set(); // the feature lists the person opened stay open through a redraw
  function features(group) {
    const list = Dunton.settings.rows().filter(r => r.group === group);
    const found = searchQ.trim().length > 1 && Dunton.settings.search(searchQ).some(r => r.group === group);
    return `<details class="sp-features" data-list="${group}"${found || openLists.has(group) ? ' open' : ''}><summary>${list.length} features</summary>${list.map(r => `<div class="sp-row" data-row="${esc(r.id)}" data-scope="profile">${settingRow(r, Dunton.settings.explain(r.id, { scope: 'profile' }))}<p class="sp-note">${esc(r.note)}</p></div>`).join('')}</details>`;
  }
  // Searching lists the hits in rank order, label hits first. An `of` row (frame.space) shows only when its base row is
  // not itself a hit, and then as that base row at its scope: one "Browser frame" row per search (FS2).
  // A hidden feature switch ("Reading help") draws inside its master's list, so a hit on it lists the master (R-06a-1).
  const hitsOf = q => {
    const all = Dunton.settings.search(q), masters = all.filter(r => r.hidden && r.group).map(r => Dunton.settings.row(`ai.${r.group}`));
    const hits = [...all.filter(r => !r.hidden), ...masters].filter((r, i, l) => r && l.indexOf(r) === i);
    // One "Browser frame" row per search. When the base and one of its `of` rows both hit, the `of` row wins only if the
    // words named its scope, a word the base row lacks ("tabs for Studio"); "vertical tabs" stays the base row (R-ux2-I1-2).
    const textOf = r => [r.label, ...(r.need ?? []), ...(r.values ?? []).map(v => (typeof v === 'string' ? v : v.label))].join(' ').toLowerCase();
    const qWords = q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    const scoped = r => { const base = textOf(Dunton.settings.row(r.of)), own = textOf(r); return qWords.some(w => own.includes(w) && !base.includes(w)); };
    const hitIds = new Set(hits.map(r => r.id));
    const ofWins = new Set(hits.filter(r => r.of && (!hitIds.has(r.of) || scoped(r))).map(r => r.of)), seen = new Set();
    return hits.filter(r => { const key = r.of ?? r.id; if (seen.has(key) || (r.of ? !ofWins.has(r.of) : ofWins.has(r.id))) return false; seen.add(key); return true; });
  };
  const SITE_NOTE = 'The last page you had open. Each row here is set for that site only.';

  const def = {
    id: 'settings', variant: 'core', name: 'Settings', slot: { default: 'page' }, frames: Dunton.FRAMES, states: [{ id: 'main', label: 'Settings' }], quietState: 'main', taskState: 'main',
    mount(ctx) {
      let raw = Dunton.router.params(), p = raw;
      let q = p.search ?? '';
      const scopes = {};
      let asking = null; // a value waiting for the operating system's own yes (a row's `confirm`)
      let stopping = null; // a change waiting for "Turn off and stop it": it would stop the Run working now
      // Turning Runs off where a Run works asks first, in the row: what stops, and that nothing it did is lost from view.
      const guardRun = (row, id, v, opts) => {
        const w = runStoppedBy(id, v, opts.scope); if (!w) return false;
        row.querySelector('.sp-confirm')?.remove();
        stopping = { id, v, opts };
        row.insertAdjacentHTML('beforeend', `<div class="sp-confirm" role="group" aria-label="Stop the working Run?"><p class="sp-note" role="status">1 Run is working: “${esc(w.task)}”. Turning Runs off here stops it. Nothing it did is saved to the Project.</p>${DuntonKit.buttons({ secondary: { label: 'Cancel', act: 'run-keep' }, primary: { label: 'Turn off and stop it', act: 'run-stop' } })}</div>`);
        row.querySelector('[data-act="run-keep"]').focus(); // the safe answer first
        return true;
      };
      openLists.clear();
      // Where focus is, so a redraw can put it back on the same control (or the radio the arrow keys just reached).
      const focusMark = () => { const a = document.activeElement, row = a?.closest?.('[data-row]'); return a && a !== input() && row && ctx.root.contains(a) ? { row: row.dataset.row, value: a.dataset.value, role: a.getAttribute('role'), summary: a.matches('summary'), scopeMenu: a.hasAttribute('data-scope-menu'), settingMenu: a.hasAttribute('data-setting-menu') } : null; };
      const focusBack = m => {
        const row = m && ctx.root.querySelector(`[data-row="${CSS.escape(m.row)}"]`); if (!row) return;
        const sel = m.summary ? 'summary' : m.scopeMenu ? '[data-scope-menu]' : m.settingMenu ? '[data-setting-menu]' : m.value != null ? `[data-value="${CSS.escape(m.value)}"]` : `[role="${m.role}"]`;
        row.querySelector(sel)?.focus({ preventScroll: true });
      };
      const input = () => ctx.root.querySelector('input');
      const roving = () => { for (const g of ctx.root.querySelectorAll('[role=radiogroup]')) { const radios = [...g.querySelectorAll('[role=radio]')], on = radios.find(b => b.getAttribute('aria-checked') === 'true') ?? radios[0]; for (const b of radios) b.tabIndex = b === on ? 0 : -1; } };
      const sectionHTML = (sec, rows) => {
        const site = sec === 'Sites' ? Frame.currentSite() : null;
        const html = rows.map(r => rowHTML(r, scopes[r.id] ?? inForce(r), { inSite: !!site })).join(''); if (!html) return ''; // a site row with no site draws nothing
        const h = site ? `This site · ${site}` : sec, id = `sp-h-${slug(sec)}`; // the rail says what the domain is (fable-afternoon 3)
        const note = site ? `<p class="dn-page-section-note">${SITE_NOTE}</p>` : '';
        const actions = sec === 'Profiles and spaces' && !q ? '<p class="dn-page-actions"><button type="button" class="dk-btn" data-act="import">Import from another browser…</button></p>' : '';
        return `<section class="dn-page-section" data-section="${esc(sec)}" aria-labelledby="${id}"><h2 id="${id}">${esc(h)}</h2>${note}${html}${actions}</section>`;
      };
      const draw = () => {
        const mark = focusMark();
        searchQ = q;
        const n = names();
        ctx.root.querySelector('.dn-page-status').textContent = `Now in ${n.profile} · ${n.space}${n.project ? ` · ${n.project}` : ''}.`;
        const target = p.setting && Dunton.settings.row(p.setting);
        const noSite = target?.target === 'site' && !siteOf(target) ? `<p class="sp-empty">“${esc(target.label)}” is set per site. Open a site, then come back.</p>` : '';
        let sections;
        if (q) { const rows = hitsOf(q); sections = rows.length ? [sectionHTML('Matches', rows)] : []; }
        else { const rows = Dunton.settings.rows().filter(r => !r.hidden && !r.of); sections = ORDER.map(sec => sectionHTML(sec, rows.filter(r => r.section === sec))).filter(Boolean); }
        ctx.root.querySelector('.sp-list').innerHTML = noSite + (sections.length ? sections.join('') : `<p class="sp-empty">No setting matches “${esc(q)}”. Try fewer words.</p>`);
        ctx.root.querySelector('.dn-page-rail').innerHTML = q ? '' : [...ctx.root.querySelectorAll('[data-section]')].map(s => `<button type="button" data-jump="${esc(s.dataset.section)}">${esc(s.querySelector('h2').textContent)}</button>`).join('');
        if (p.setting) ctx.root.querySelector(`[data-row="${CSS.escape(p.setting)}"]`)?.classList.add('sp-target');
        roving(); focusBack(mark); railCurrent();
      };
      // The rail marks the section at the top of the scrolled page.
      const scroller = (() => { let el = ctx.root; while (el && !/auto|scroll/.test(getComputedStyle(el).overflowY)) el = el.parentElement; return el; })();
      const railCurrent = () => {
        const secs = [...ctx.root.querySelectorAll('[data-section]')]; if (!secs.length) return;
        const top = scroller ? scroller.getBoundingClientRect().top : 0;
        const at = secs.reduce((best, s) => (s.getBoundingClientRect().top - top <= 48 ? s : best), secs[0]);
        for (const b of ctx.root.querySelectorAll('[data-jump]')) { if (b.dataset.jump === at.dataset.section) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
      };
      scroller?.addEventListener('scroll', railCurrent, { passive: true, signal: ctx.signal });
      // ⌘K or a Change link lands on the row itself: its list opened, on screen, with focus on its control.
      const land = () => {
        const row = p.setting && ctx.root.querySelector(`[data-row="${CSS.escape(p.setting)}"]`); if (!row) return false;
        for (let d = row.closest('details'); d; d = d.parentElement?.closest('details')) { d.open = true; openLists.add(d.dataset.list); }
        row.scrollIntoView({ block: 'center' });
        // One selector at a time: a comma list returns the first match in page order, which is the first radio, not the checked one.
        (row.querySelector('[role=switch]') ?? row.querySelector('[role=radio][tabindex="0"]') ?? row.querySelector('[role=radio], button, select, input') ?? row).focus({ preventScroll: true });
        return true;
      };
      const follow = () => {
        raw = Dunton.router.params(); p = raw; q = p.search ?? '';
        const asked = p.setting && Dunton.settings.row(p.setting);
        if (asked?.of) p = { ...p, setting: asked.of, scope: asked.scope }; // a link to frame.space lands on "Browser frame" for this space (FS2)
        if (p.setting && p.scope && Dunton.settings.row(p.setting)?.scopes?.includes(p.scope)) scopes[p.setting] = p.scope;
        input().value = q; draw(); requestAnimationFrame(() => land() || input().focus());
      };
      ctx.root.innerHTML = `<div class="dn-page sp" data-view="settings"><nav class="dn-page-rail" aria-label="Settings sections"></nav><div class="dn-page-body"><header class="dn-page-title">${icon('gear', 20)}<h1>Settings</h1><label class="dk-address dn-page-search">${icon('search', 15)}<input type="search" aria-label="Search settings" placeholder="Search settings" value="${esc(q)}"></label></header><p class="dn-page-status"></p><div class="sp-list"></div></div></div>`;
      input().addEventListener('input', () => { q = input().value; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('toggle', e => { if (e.target.dataset?.list) { if (e.target.open) openLists.add(e.target.dataset.list); else openLists.delete(e.target.dataset.list); } }, { capture: true, signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { // radios move with the arrow keys and choose as they move
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], radio = e.target.closest?.('[role=radio]'); if (!step || !radio) return;
        e.preventDefault();
        const all = [...radio.closest('[role=radiogroup]').querySelectorAll('[role=radio]')], next = all[(all.indexOf(radio) + step + all.length) % all.length];
        next.focus(); next.click();
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        if (e.target.closest('[data-act="import"]')) return ctx.go('42-profile-import', {}); // an action, not a setting (R-notes-identity-*)
        const runAct = e.target.closest('[data-act="run-keep"], [data-act="run-stop"]');
        if (runAct) { // the answer to "Turning Runs off stops it": only Turn off writes, and the Run's own words go in the toast
          const ask = stopping; stopping = null; const box = runAct.closest('.sp-confirm'), row = box.closest('[data-row]'); box.remove();
          if (ask && runAct.dataset.act === 'run-stop') { const said = Dunton.runs.stopForOff(); ctx.settings.set(ask.id, ask.v, { ...ask.opts, toast: `${ask.opts.toast}. ${said}` }); }
          return row?.querySelector('[role=switch], [role=radio][aria-checked="true"]')?.focus();
        }
        const jump = e.target.closest('[data-jump]');
        if (jump) { ctx.root.querySelector(`[data-section="${CSS.escape(jump.dataset.jump)}"]`)?.scrollIntoView({ block: 'start' }); return; }
        const row = e.target.closest('[data-row]'); if (!row) return;
        const id = row.dataset.row, r0 = Dunton.settings.row(id), r = r0.of ? { ...Dunton.settings.row(r0.of), id } : r0; // an `of` row acts as its base at its own scope
        const choice = e.target.closest('[data-system-choice]');
        if (choice) { // the system prompt answered: only its yes writes; any other answer leaves the row as it was
          const ask = asking; asking = null; choice.closest('.dn-content-region').remove();
          if (ask && choice.dataset.systemChoice === ask.yes) ctx.settings.set(id, ask.v, ask.opts);
          return row.querySelector('[role=radio][aria-checked="true"]')?.focus();
        }
        const menuBtn = e.target.closest('[data-scope-menu]');
        if (menuBtn) { // where this row's change lands (FS3): one menu, the current scope checked
          const now = row.dataset.scope;
          ctx.openMenu(r.scopes.map(sc => ({ label: scopeName(sc), role: 'menuitemradio', checked: sc === now, scope: sc })), {
            at: menuBtn, label: `${r.label}: where it applies`,
            onPick: it => { scopes[id] = it.scope; requestAnimationFrame(draw); }, // after the menu gives focus back, so focus lands on the new button
          });
          return;
        }
        const scope = row.dataset.scope;
        const radio = e.target.closest('[role=radio][data-value]');
        const site = siteOf(r);
        const sw = e.target.closest('[role=switch]');
        const choose = v => {
          const opts = { scope: site || r0.of ? undefined : scope, site, toast: `${placeLabel(r)}: ${Dunton.settings.labelOf(r.id, v)}${site ? ` on ${site}` : ''}` };
          if (guardRun(row, id, v, opts)) return;
          // A value the operating system must allow (the default browser) shows its own prompt first, as macOS does (R-fix-arrival-2).
          if (r.confirm?.value === v && Dunton.settings.get(id, { site }) !== v) {
            row.querySelector('.dn-content-region')?.remove();
            asking = { v, opts, yes: r.confirm.yes };
            row.append(ctx.contentRegion('system-sheet', { sheet: r.confirm.sheet }));
            return row.querySelector(`[data-system-choice]:not([data-system-choice="${r.confirm.yes}"])`)?.focus(); // the safe answer, as 01/g does
          }
          return ctx.settings.set(id, v, opts);
        };
        const menu = e.target.closest('[data-setting-menu]');
        if (menu) { // a row the kit draws as one menu button (FS1): its values as checked items
          const ex = Dunton.settings.explain(id, { scope: site || r0.of ? undefined : scope, site });
          ctx.openMenu(Dunton.settings.values(id).map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === ex.value, value: o.value, setting: id })), {
            at: menu, label: r.label, // the base label, "Browser frame"
            // Picking the value this scope inherits still writes it here (it pins it), as clicking a checked radio does.
            onPick: it => { if (it.value !== ex.stored) requestAnimationFrame(() => choose(it.value)); }, // after the menu gives focus back
          });
          return;
        }
        if (radio) {
          choose(r.values.map(o => (typeof o === 'string' ? o : o.value)).find(x => String(x) === radio.dataset.value));
        } else if (sw) { // a switch flips the value this row shows, at its scope (not the value in force: All Profiles On can sit under a Profile's Off)
          // A mixed switch (on in some places it covers, off in others) turns off on the first press, never on (opus-control 3.2).
          const on = sw.getAttribute('aria-checked') !== 'false';
          const opts = { scope: site || r0.of || id === 'ai.all' ? undefined : scope, site, toast: `${r.label}: ${on ? Dunton.settings.labelOf(id, false) : 'On'}${site ? ` on ${site}` : ''}` };
          if (guardRun(row, id, !on, opts)) return;
          ctx.settings.set(id, !on, opts); }
      }, { signal: ctx.signal });
      const off = Dunton.bus.on('setting', () => ctx.root.isConnected && draw()); ctx.signal.addEventListener('abort', off);
      follow();
      return { setState: () => { const next = Dunton.router.params(); if (next.setting !== raw.setting || next.search !== raw.search || next.scope !== raw.scope) follow(); }, unmount() {} };
    },
  };
  window.SettingsPage = { def };
})();
