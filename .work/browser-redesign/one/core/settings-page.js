// Settings: every inventory row in 8 sections on the internal-page template (API.md § Internal pages), a sticky section
// rail, and search (the Backstop part of Reach). Opened with ⌘, or ⌃, or from any "Change" link through
// ctx.openSettings({ settingId, scope }). Turning an AI switch on happens only here. UX build 2: FS1–FS7, FD8.
(() => {
  const { esc, settingRow, icon } = DuntonKit;
  const ORDER = ['General', 'Appearance', 'Profiles and spaces', 'Answers and Runs', 'Links and search', 'Sites', 'Browsing', 'Glance'];
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const siteOf = r => (r.target === 'site' ? Frame.currentSite() : undefined); // site rows show the site of the last page
  // The names the captions use: Profile first, then space, then Project (§ 4).
  const names = () => {
    const at = Dunton.settings.context();
    return { profile: DuntonKit.short(DuntonKit.profileOf(at.space)), space: DuntonData.spaces.find(s => s.id === at.space)?.name ?? '', project: Dunton.settings.get('shape.level') === 'minimal' ? '' : DuntonData.projects.find(p => p.id === at.project)?.name ?? '' };
  };
  // Where a change lands, in § 4's words. The button shows the short form; the menu names the space and the Project.
  const scopeWord = sc => ({ browser: 'Everywhere', profile: `Only in ${names().profile}`, space: 'Only in this space', project: 'Only in this Project' })[sc];
  const scopeName = sc => { const n = names(); return { browser: 'Everywhere', profile: `Only in ${n.profile}`, space: `Only in this space, ${n.space}`, project: `Only in this Project, ${n.project || 'none open'}` }[sc]; };

  function rowHTML(r, scope) {
    const site = siteOf(r);
    if (r.target === 'site' && !site) return '';
    const ex = Dunton.settings.explain(r.id, { scope: site ? undefined : scope, site });
    const scoped = !site && r.scopes.length > 1; // the scope is part of the caption, as a small menu (FS3)
    const html = settingRow(r, scoped ? { ...ex, text: '' } : ex, { scopeLabel: site ? `on ${site}` : undefined });
    const value = ex.stored !== undefined || ex.from === 'default' ? ex.label : `${ex.label} · ${ex.source}`; // inherited at this scope: say from where
    const caption = scoped ? `<p class="sp-caption"><span>${esc(value)}</span><span aria-hidden="true">·</span><button type="button" class="sp-scope-btn" aria-haspopup="menu" aria-label="Where this applies: ${esc(scopeName(scope))}" data-scope-menu>${esc(scopeWord(scope))}${icon('chevron', 12)}</button></p>` : '';
    const note = r.note ? `<p class="sp-note">${esc(r.note)}</p>` : '';
    const feats = r.id === 'ai.answers' || r.id === 'ai.acts' ? features(r.id.split('.')[1]) : '';
    return `<div class="sp-row" data-row="${esc(r.id)}" data-scope="${scope}">${html}${caption}${note}${feats}</div>`;
  }
  let searchQ = ''; // the current search: a feature switch it finds opens its list (REQUESTS R-06a-1)
  const openLists = new Set(); // the feature lists the person opened stay open through a redraw
  function features(group) {
    const list = Dunton.settings.rows().filter(r => r.group === group);
    const found = searchQ.trim().length > 1 && Dunton.settings.search(searchQ).some(r => r.group === group);
    return `<details class="sp-features" data-list="${group}"${found || openLists.has(group) ? ' open' : ''}><summary>${list.length} features</summary>${list.map(r => `<div class="sp-row" data-row="${esc(r.id)}" data-scope="profile">${settingRow(r, Dunton.settings.explain(r.id, { scope: 'profile' }))}<p class="sp-note">${esc(r.note)}</p></div>`).join('')}</details>`;
  }
  // Searching lists the hits in rank order, label hits first. A hit on an `of` row (frame.space) is its base row with
  // that scope chosen, so the row a Change link or a search lands on is the one row "Browser frame" (FS2).
  const hitsOf = q => {
    const want = [], preferred = {};
    for (const r of Dunton.settings.search(q)) { const id = r.of ?? r.id; if (r.of) preferred[id] ??= r.scope; if (!want.includes(id)) want.push(id); }
    return { rows: want.map(id => Dunton.settings.row(id)).filter(r => r && !r.hidden), preferred };
  };
  const SITE_NOTE = 'The last page you had open. Each row here is set for that site only.';

  const def = {
    id: 'settings', variant: 'core', name: 'Settings', slot: { default: 'page' }, frames: Dunton.FRAMES, states: [{ id: 'main', label: 'Settings' }], quietState: 'main', taskState: 'main',
    mount(ctx) {
      let raw = Dunton.router.params(), p = raw;
      let q = p.search ?? '';
      const scopes = {};
      let asking = null; // a value waiting for the operating system's own yes (a row's `confirm`)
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
      const sectionHTML = (sec, rows, preferred) => {
        const html = rows.map(r => rowHTML(r, scopes[r.id] ?? preferred[r.id] ?? r.scope)).join(''); if (!html) return ''; // a site row with no site draws nothing
        const site = sec === 'Sites' ? Frame.currentSite() : null;
        const h = site ?? sec, id = `sp-h-${slug(sec)}`;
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
        if (q) { const { rows, preferred } = hitsOf(q); sections = rows.length ? [sectionHTML('Matches', rows, preferred)] : []; }
        else { const rows = Dunton.settings.rows().filter(r => !r.hidden && !r.of); sections = ORDER.map(sec => sectionHTML(sec, rows.filter(r => r.section === sec), {})).filter(Boolean); }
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
        const jump = e.target.closest('[data-jump]');
        if (jump) { ctx.root.querySelector(`[data-section="${CSS.escape(jump.dataset.jump)}"]`)?.scrollIntoView({ block: 'start' }); return; }
        const row = e.target.closest('[data-row]'); if (!row) return;
        const id = row.dataset.row, r = Dunton.settings.row(id);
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
          const opts = { scope: site ? undefined : scope, site, toast: `${r.label}: ${Dunton.settings.labelOf(r.id, v)}${site ? ` on ${site}` : ''}` };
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
          const now = Dunton.settings.explain(id, { scope: site ? undefined : scope, site }).value;
          ctx.openMenu(Dunton.settings.values(id).map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === now, value: o.value, setting: id })), {
            at: menu, label: r.label,
            onPick: it => { if (it.value !== now) requestAnimationFrame(() => choose(it.value)); }, // after the menu gives focus back
          });
          return;
        }
        if (radio) {
          choose(r.values.map(o => (typeof o === 'string' ? o : o.value)).find(x => String(x) === radio.dataset.value));
        } else if (sw) { const on = !!Dunton.settings.get(id, { site }); ctx.settings.set(id, !on, { scope: site ? undefined : scope, site, toast: `${r.label}: ${on ? 'Off' : 'On'}${site ? ` on ${site}` : ''}` }); }
      }, { signal: ctx.signal });
      const off = Dunton.bus.on('setting', () => ctx.root.isConnected && draw()); ctx.signal.addEventListener('abort', off);
      follow();
      return { setState: () => { const next = Dunton.router.params(); if (next.setting !== raw.setting || next.search !== raw.search || next.scope !== raw.scope) follow(); }, unmount() {} };
    },
  };
  window.SettingsPage = { def };
})();
