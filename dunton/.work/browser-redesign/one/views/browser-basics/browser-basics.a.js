// Browser basics · a (Fable). One module for 04, 05, 60, 61, 62, 63, 70. Design: NOTES-fable.md.
// Mechanism: the title says whose ("Studio's history"), run headers say where ("In KYC flow", only when the
// Profile has two or more spaces), rows say nothing. Outside data pages: one scope line, only where the Profile
// changes what will happen; never on error pages. Capture and attach exist only in a space with a Project (gone elsewhere, UX build 4).
(() => {
  const K = DuntonKit; const { esc, icon, kbd } = K;
  const V = 'a';
  const host = url => (url ?? '').split('/')[0];
  const content = s => `<span data-heft="content">${esc(s)}</span>`;
  const meta = s => `<span data-text="meta">${s}</span>`;
  const pname = ctx => K.short(ctx.profile);
  const inProject = ctx => !!ctx.project; // Project actions show only in a space that has a Project (UX build 4)
  const spacesOf = (ctx, pid = ctx.profile.id) => ctx.data.spaces.filter(s => s.profile === pid);
  const spaceById = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const projectOf = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const projectOfSpace = (ctx, sid) => { const s = spaceById(ctx, sid); return s?.project ? projectOf(ctx, s.project) : null; };
  const tabs = ctx => ctx.shell.tabs.list();
  const activeTab = ctx => tabs(ctx).find(t => t.id === ctx.shell.tabs.activeId()) ?? tabs(ctx)[0];
  const siteNow = ctx => host(activeTab(ctx)?.url) || 'figma.com';
  const selectSite = (ctx, site) => { const t = tabs(ctx).find(x => x.site === site); if (t && ctx.shell.tabs.activeId() !== t.id) ctx.shell.tabs.select(t.id); };
  const btn = (act, label, { primary = false, quiet = false, extra = '' } = {}) => `<button type="button" class="dk-btn${primary ? ' dk-primary' : ''}${quiet ? ' dk-quiet' : ''}" data-act="${act}"${extra}>${label}</button>`;
  const more = (label, act = 'row-menu', id = '') => `<button type="button" class="dk-iconbtn" data-act="${act}" data-id="${esc(id)}" aria-label="${esc(label)}" aria-haspopup="menu">${icon('more')}</button>`;
  const assistant = ctx => (ctx.ai.on('threads') ? ' and its assistant' : '');

  // ── The mechanism ──
  // Title: "<Profile>'s <thing>" plus, with two or more spaces, the chooser as the title's last word.
  // The chooser is plain text with a chevron (a bordered chip next to the title read as a tag, ux4); the page's "···" ends the row.
  function head(ctx, { title, chooser, chooserLabel = 'All spaces', options, search, sub = '', glyph = 'puzzle' }) {
    const many = chooser && spacesOf(ctx).length >= 2;
    const scope = many ? `<button type="button" class="dk-btn dk-quiet dn-page-scope" data-act="chooser" aria-haspopup="menu">${esc(chooserLabel)}${icon('chevron', 14)}</button>` : '';
    return `<header class="dn-page-title">${icon(glyph, 20)}<h1 tabindex="-1">${title}</h1>${scope}${search ? `<label class="dn-page-search"><input type="search" class="bb-search" aria-label="${esc(search)}" placeholder="${esc(search)}" data-act="search"></label>` : ''}${options ? more(options, 'options') : ''}</header>${sub ? `<p class="dn-page-status">${sub}</p>` : ''}`;
  }
  // Run headers: one quiet line where the key changes; only when the Profile has two or more spaces (or always: folders).
  function runs(ctx, rows, keyOf, labelOf, { always = false } = {}) {
    const show = always || spacesOf(ctx).length >= 2; let last = {}; let out = '';
    for (const r of rows) { const k = keyOf(r); if (show && k !== last) { out += `<h3 class="bb-run">${labelOf(k)}</h3>`; last = k; } out += r.html; }
    return out;
  }
  const spaceLabel = (ctx, sid) => { const s = spaceById(ctx, sid); return s ? `In ${content(s.name)}` : 'Not in a space'; };
  const inProfile = (ctx, sid) => !sid || spaceById(ctx, sid)?.profile === ctx.profile.id;
  function chooserMenu(ctx, at, m, { all = 'All spaces', items = null, tail = [], onPick }) {
    const list = items ?? [{ label: all, value: null }, ...spacesOf(ctx).map(s => ({ label: s.name, value: s.id })), 'separator', { label: 'Not in a space', value: 'none' }];
    ctx.openMenu([...list.map(it => (it === 'separator' ? it : { ...it, role: 'menuitemradio', checked: (m.filter ?? null) === it.value })), ...tail], { at, label: 'Show', onPick: it => { if ('value' in it) { m.filter = it.value; onPick?.(); } else it.run?.(); } });
  }
  function settingMenu(ctx, at, id, { site, scope, toast } = {}) {
    const ex = ctx.settings.explain(id, { site }), cur = ctx.settings.get(id, { site });
    ctx.openMenu([{ heading: ex.text }, ...ctx.settings.values(id).map(o => ({ label: o.label, role: 'menuitemradio', checked: cur === o.value, value: o.value, setting: id }))],
      { at, label: ex.label, onPick: it => ctx.settings.set(id, it.value, { site, scope, toast: toast ? toast(it) : `${ex.label}: ${it.label}${site ? ` on ${site}` : ''}` }) });
  }
  // One in-place control that names its setting, shows the value and the source: "Where downloads are saved: Downloads · All Profiles".
  const settingLine = (ctx, id, name, { site } = {}) => { const ex = ctx.settings.explain(id, { site }); return `<p class="bb-line"><button type="button" class="bb-linebtn" data-act="setting" data-setting="${id}" data-host="${esc(site ?? '')}" aria-haspopup="menu" aria-label="${esc(name)}">${esc(name)}: ${esc(ex.label)} ${meta(`· ${esc(ex.source)}`)}</button></p>`; };
  // 05's line: what extensions can read on this site, as a control that looks like one.
  const ACCESS_RUN = { click: 'when I click them', always: 'on every page', never: 'never' };
  const accessLine = (ctx, site) => { const ex = ctx.settings.explain('ext.siteAccess', { site }), v = ACCESS_RUN[ex.value] ?? ex.label.toLowerCase();
    return `<p class="bb-line">On ${content(site)}, extensions run <button type="button" class="dk-btn dk-quiet bb-press" data-act="setting" data-setting="ext.siteAccess" data-host="${esc(site)}" aria-haspopup="menu" aria-label="Extensions on ${esc(site)} run ${esc(v)}">${esc(v)}${icon('chevron', 14)}</button>${ex.source ? ` ${meta(esc(ex.source))}` : ''}</p>`; };
  // The capture dialog shared by 60, 61, 62 and 70: choose the Project; the receipt names the consequence.
  // One dialog to keep a page, file or record in a Project: the Project is one menu button (the current one first), not a
  // radio list of every Project, so the dialog asks one thing (60/a keep measured red with five radios, I2).
  function captureDialog(ctx, { verb, item }) {
    const list = ctx.data.projects.filter(p => !p.archived); const cur = ctx.project ?? list[0];
    return `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h" data-project="${esc(cur?.id ?? '')}"><h2 id="bb-dlg-h">${esc(verb)} ${content(item)} in a Project</h2>
      <p class="bb-dest">${dlgMenuBtn('pick-project', 'Project', cur?.name ?? '')}</p>
      <p class="bb-actions">${btn('cancel', 'Cancel')}${btn('capture', esc(verb), { primary: true })}</p></div>`;
  }
  const dlgMenuBtn = (act, what, value) => `<button type="button" class="dk-btn bb-dlg-pick" data-act="${act}" aria-haspopup="menu" aria-label="${esc(what)}: ${esc(value)}, change">${content(value)} ${icon('chevron', 14)}</button>`;
  const CLEAR_RANGES = ['the last hour', 'today', 'all time'];
  function clearDialog(ctx) {
    return `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h" data-range="0"><h2 id="bb-dlg-h">Clear ${esc(pname(ctx))}’s history?</h2>
      <p class="bb-dest">From ${dlgMenuBtn('pick-range', 'From', CLEAR_RANGES[0])}</p>
      <p class="bb-actions">${btn('cancel', 'Cancel')}${btn('clear', 'Clear', { primary: true })}</p></div>`;
  }
  // The dialogs' one menu each: which Project, or how far back. Returns true when it handled the click.
  function dlgPick(ctx, b) {
    const dlg = b.closest('.bb-dlg'); if (!dlg) return false;
    const set = (label, attr, v) => { dlg.dataset[attr] = v; b.outerHTML = dlgMenuBtn(b.dataset.act, attr === 'project' ? 'Project' : 'From', label); dlg.querySelector(`[data-act="${b.dataset.act}"]`)?.focus(); };
    if (b.dataset.act === 'pick-project') {
      const list = ctx.data.projects.filter(p => !p.archived);
      ctx.openMenu([{ heading: 'Keep it in' }, ...list.map(p => ({ label: p.name, role: 'menuitemradio', checked: p.id === dlg.dataset.project, id: p.id }))], { at: b, label: 'Project', onPick: it => set(it.label, 'project', it.id) });
      return true;
    }
    if (b.dataset.act === 'pick-range') {
      ctx.openMenu(CLEAR_RANGES.map((l, i) => ({ label: l.charAt(0).toUpperCase() + l.slice(1), role: 'menuitemradio', checked: String(i) === dlg.dataset.range, i })), { at: b, label: 'From', onPick: it => set(CLEAR_RANGES[it.i], 'range', String(it.i)) });
      return true;
    }
    return false;
  }
  const captureReceipt = (ctx, past, pid) => `${past} to ${projectOf(ctx, pid)?.name ?? 'the Project'} — visible to this Project${assistant(ctx)}`;
  const pickedProject = ctx => ctx.root.querySelector('.bb-dlg[data-project]')?.dataset.project || ctx.project?.id;
  const errorPage = (title, line, action) => `<section class="bb-error" role="status"><h1 tabindex="-1">${title}</h1><p>${line}</p>${action}</section>`;
  const fill = (ctx, region) => { ctx.root.innerHTML = ''; region.classList.add('bb-fill'); ctx.root.append(region); };

  // ════════ 04 · Ordinary browsing quality ════════
  const S04 = [
    { id: 'rest', label: 'Navigation · a normal page' }, { id: 'popup', label: 'Pop-up blocked' }, { id: 'download', label: 'Download started' },
    { id: 'permission', label: 'Permission prompt' }, { id: 'stack', label: 'Difficult · three prompts at once' }, { id: 'history', label: 'History' },
    { id: 'error-dns', label: 'Error · site not found' }, { id: 'error-cert', label: 'Error · certificate' }, { id: 'restore', label: 'Session restore after a crash' },
    { id: 'runtime-down', label: 'Runtime unavailable' },
  ];
  const PERMS = [['microphone', 'site.permissions'], ['camera', null], ['notifications', null]];
  function permPrompt(ctx, m, site) {
    const managed = ctx.profile.managed;
    const one = (what, setting) => {
      if (m.decided[what]) return `<p class="bb-pop-done" role="status">${esc(what[0].toUpperCase() + what.slice(1))} ${esc(m.decided[what])} for ${content(site)} in ${esc(pname(ctx))}. ${setting ? `<button type="button" class="dk-link" data-act="perm-change" data-setting="${setting}" aria-haspopup="menu">Change</button>` : ''}</p>`;
      const ex = setting ? ctx.settings.explain(setting, { site }) : null;
      return `<div class="bb-perm" data-what="${what}"><p class="bb-pop-title">${content(site)} wants to use your ${what}</p>
        ${ex ? `<p class="bb-pop-meta">${meta(esc(ex.text))}</p>` : ''}
        <p class="bb-actions">${managed ? btn('perm-ok', 'OK') : `${btn('perm', 'Block', { extra: ` data-what="${what}" data-v="block"${setting ? ` data-setting="${setting}"` : ''}` })}${btn('perm', 'Allow', { primary: true, extra: ` data-what="${what}" data-v="allow"${setting ? ` data-setting="${setting}"` : ''}` })}`}</p></div>`;
    };
    const list = ctx.state === 'stack' ? PERMS : PERMS.slice(0, 1);
    return `<div class="bb-pop bb-pop-left" role="group" aria-label="Permission">${list.map(([w, s]) => one(w, s)).join('')}
      <p class="bb-pop-scope">${managed ? `In ${esc(pname(ctx))}. Halden Bank IT decides this.` : `In ${esc(pname(ctx))}. Your other Profiles are not affected.`}</p></div>`;
  }
  function downloadBubble(ctx) {
    const rows = ctx.data.downloads.filter(d => !d.failed).slice(0, 3);
    return `<div class="bb-pop bb-pop-right" role="group" aria-label="Downloads"><p class="bb-pop-title">${esc(pname(ctx))}’s downloads <button type="button" class="dk-link" data-act="show-all">Show all</button></p>
      ${rows.map((d, i) => `<div class="bb-row bb-dlrow"><button type="button" class="bb-open" data-act="open-file">${content(d.name)}</button>${i === 0 ? `${meta('1.2 of 2.4 MB · 4 s left')}<span class="bb-bar" aria-hidden="true"><i style="width:50%"></i></span>${btn('cancel-dl', 'Cancel', { quiet: true })}` : meta(`Done · ${esc(d.when)}`)}</div>`).join('')}</div>`;
  }
  function render04(ctx, m) {
    const s = ctx.state, r = ctx.root, site = siteNow(ctx), sp = ctx.space;
    if (s === 'rest' || s === 'runtime-down') return fill(ctx, ctx.contentRegion('web-page', { tabId: activeTab(ctx)?.id }));
    if (s === 'history') return render60(ctx, m);
    if (s === 'popup') { const ex = ctx.settings.explain('site.popups', { site });
      r.innerHTML = `<div class="bb-band" role="status"><span>Blocked a pop-up from ${content(site)}.</span>${btn('open-popup', 'Open it', { quiet: true })}<span class="bb-band-set"><button type="button" class="dk-btn dk-quiet" data-act="allow-popups" data-setting="site.popups">Allow pop-ups on ${esc(site)}</button>${meta(`· ${esc(ex.source)}`)}</span><button type="button" class="dk-iconbtn bb-x" data-act="close" aria-label="Dismiss">×</button></div>`; return; }
    if (s === 'restore') { r.innerHTML = `<div class="bb-band" role="status"><span>This tab crashed and came back. Still in ${esc(pname(ctx))} › ${content(sp.name)}.</span><button type="button" class="dk-iconbtn bb-x" data-act="close" aria-label="Dismiss">×</button></div>`; return; }
    if (s === 'permission' || s === 'stack') { r.innerHTML = permPrompt(ctx, m, site); place(ctx, r.firstElementChild, 'left'); return; }
    if (s === 'download') { r.innerHTML = downloadBubble(ctx); place(ctx, r.firstElementChild, 'right'); return; }
    if (s === 'error-dns') { r.innerHTML = errorPage('This site can’t be reached', `${content('brr.engineering')} does not exist. Check the address, then try again.`, btn('reload', 'Try again', { primary: true })); return; }
    if (s === 'error-cert') { r.innerHTML = errorPage('Your connection is not private', `The certificate for ${content('onfido.com')} is not trusted on this Mac.`, `${btn('details', 'Details', { quiet: true })}${btn('back', 'Back to safety', { primary: true })}`); }
  }
  // Anchor a popover to the address field (left: the site button; right: its end). Re-placed when the chrome moves.
  function place(ctx, el, side) {
    if (!el) return;
    const a = ctx.shell.address.rect(); if (!a) return;
    const w = Math.min(380, ctx.windowSize.width - 24);
    el.style.width = `${w}px`; el.style.top = `${a.y + a.height + 6}px`;
    el.style.left = `${Math.max(12, Math.min(side === 'left' ? a.x : a.x + a.width - w, ctx.windowSize.width - w - 12))}px`;
  }
  Dunton.view({
    id: '04-browsing', variant: V, name: 'Scope line', familiar: 'chrome', states: S04, quietState: 'rest', taskState: 'permission',
    slot: { default: 'page', popup: 'band', restore: 'band', download: 'overlay', permission: 'overlay', stack: 'overlay' },
    settings: ['site.blocking', 'site.permissions', 'site.popups'], keys: ['Escape'],
    mount(ctx) {
      const m = { decided: {}, filter: null, kept: null };
      const draw = () => render04(ctx, m);
      ctx.shell.address.onMove(() => { const el = ctx.root.querySelector('.bb-pop'); if (el) place(ctx, el, el.classList.contains('bb-pop-left') ? 'left' : 'right'); });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, site = siteNow(ctx);
        if (act === 'close') return ctx.close();
        if (act === 'show-all') return ctx.go('61-downloads', {});
        if (act === 'allow-popups') return ctx.settings.set('site.popups', 'allow', { site, toast: `Pop-ups allowed on ${site}` });
        if (act === 'open-popup') { ctx.shell.tabs.open({ title: 'Onboarding v3 · Flows', url: 'figma.com/design/k2Pq/Onboarding-v3', site: 'figma' }); return; }
        if (act === 'perm') { const what = b.dataset.what, v = b.dataset.v; m.decided[what] = v === 'allow' ? 'allowed' : 'blocked';
          if (b.dataset.setting) ctx.settings.set(b.dataset.setting, v, { site, toast: `Microphone ${m.decided[what]} for ${site} in ${pname(ctx)}` }); else ctx.toast(`${what[0].toUpperCase() + what.slice(1)} ${m.decided[what]} for ${site} in ${pname(ctx)}`);
          draw(); (ctx.root.querySelector('[data-act="perm-change"], [data-act="perm"]') ?? ctx.root.querySelector('button'))?.focus(); return; }
        if (act === 'perm-ok') return ctx.close();
        if (act === 'perm-change') return settingMenu(ctx, b, 'site.permissions', { site, toast: it => `Microphone: ${it.label} on ${site}` });
        if (act === 'reload') return ctx.toast('Still not reachable');
        if (act === 'back') return ctx.back();
        if (act === 'details') return ctx.toast('The certificate was issued for another host');
        if (act === 'cancel-dl') return ctx.toast('Download cancelled', { undo: () => ctx.toast('Download resumed') });
        if (act === 'open-file') return ctx.toast('Opening the file');
        handle60(ctx, m, b, draw);
      }, { signal: ctx.signal });
      return {
        setState(s) {
          m.decided = {};
          if (['popup', 'permission', 'stack'].includes(s)) selectSite(ctx, 'figma');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
          if (s === 'permission' || s === 'stack') ctx.root.querySelector('[data-act="perm"]')?.focus();
          if (s === 'download') ctx.root.querySelector('.bb-open')?.focus();
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && ctx.root.querySelector('.bb-pop, .bb-band')) { ctx.close(); return true; } return false; },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });

  // ════════ 05 · Extensions ════════
  const S05 = [
    { id: 'list', label: 'Installed list · several spaces, one Profile' }, { id: 'none', label: 'None installed' }, { id: 'other-profile', label: 'Space under another Profile' },
    { id: 'install', label: 'Install · permissions first' }, { id: 'rejected', label: 'Install rejected' }, { id: 'imported', label: 'Migrated from Chrome' }, { id: 'many', label: 'Difficult · 40 rows' },
  ];
  const ACCESS = { click: 'When I click it', always: 'On all sites', 'some-sites': 'Only on' };
  function extRow(ext, { locked = false, why = false } = {}) {
    const narrowed = ext.siteAccess === 'some-sites';
    const sentence = ext.off ? `${esc(ext.off)}: not compatible yet. <button type="button" class="dk-btn dk-quiet bb-why-btn" data-act="why" data-id="${esc(ext.id)}" aria-expanded="${why}">Why</button>` : narrowed ? `Only on ${ext.sites.map(content).join(', ')}` : '';
    return `<div class="bb-row bb-ext"><span class="bb-name">${content(ext.name)}</span>${sentence ? `<span class="bb-status">${sentence}</span>` : ''}
      ${locked ? meta('Added by Halden Bank IT') : `<button type="button" role="switch" class="dk-switch" aria-checked="${!ext.off}" aria-label="${esc(ext.name)}" data-act="toggle" data-id="${esc(ext.id)}"></button>${more('Options', 'row-menu', ext.id)}`}</div>${why ? `<p class="bb-why" role="status">Dunton turned it off on 20 Oct: it needs a browser part Dunton does not have yet.</p>` : ''}`;
  }
  function render05(ctx, m) {
    const s = ctx.state, r = ctx.root, pn = pname(ctx), site = siteNow(ctx);
    const own = ctx.data.extensions.filter(x => x.profile === ctx.profile.id);
    const sub = `Used in every ${esc(pn)} space: ${spacesOf(ctx).map(x => content(x.name)).join(', ')}.${ctx.profile.policy ? ` ${esc(ctx.profile.policy)}.` : ''}`;
    if (s === 'imported') { r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'puzzle', title: 'Extensions from Chrome', sub: `Reported one by one. Only what you chose in the import.` })}
      ${own.map(x => `<div class="bb-row"><span class="bb-name">${content(x.name)}</span><span class="bb-status">${x.imported ? `Added to ${esc(pn)}` : 'Skipped: no Dunton version yet'}</span></div>`).join('')}<p class="bb-actions">${btn('done', 'Done', { primary: true })}</p></div></div>`; return; }
    const list = s === 'none' ? [] : s === 'many' ? Array.from({ length: 40 }, (_, i) => own[i % own.length]) : own;
    const rows = list.map(x => extRow(x, { locked: ctx.profile.managed, why: m.why === x.id }));
    r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'puzzle', title: `Extensions in ${esc(pn)}`, sub, search: s === 'many' ? 'Find an extension' : '' })}
      ${accessLine(ctx, site)}
      ${list.length ? rows.join('') : `<p class="bb-empty">No extensions in ${esc(pn)}. Extensions you add here work in every ${esc(pn)} space.</p>`}
      <p class="bb-actions"><button type="button" class="dk-link" data-act="get">Get extensions ↗</button></p>
      <h3 class="bb-run">Part of Dunton</h3>${ctx.data.duntonComponents.map(c => `<div class="bb-row"><span class="bb-name">${content(c.name)}</span></div>`).join('')}
      ${s === 'other-profile' && m.from ? `<p class="bb-sub">Looking for ${esc(m.from)}? <button type="button" class="dk-link" data-act="back-space">Open its Window</button></p>` : ''}</div></div>`;
  }
  function installDialog(ctx, rejected) {
    const pn = pname(ctx), other = ctx.data.profiles.find(p => p.id !== ctx.profile.id);
    if (rejected) return `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h"><h2 id="bb-dlg-h">Grammarly was not added</h2><p>It asks to read every page you open, and ${esc(pn)} does not allow that.</p><p class="bb-actions">${btn('cancel', 'OK', { primary: true })}</p></div>`;
    return `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h"><h2 id="bb-dlg-h">Add Grammarly to ${esc(pn)}?</h2><p>It can:</p><ul class="bb-perms"><li>Read and change what you type on sites you allow</li><li>See the address of pages you open</li></ul>
      <p>Works in every ${esc(pn)} space. Not in ${esc(K.short(other))}.</p><p class="bb-actions">${btn('cancel', 'Cancel')}${btn('add', 'Add', { primary: true })}</p></div>`;
  }
  Dunton.view({
    id: '05-extensions', variant: V, name: 'Scope line', familiar: 'chrome', states: S05, quietState: 'list', taskState: 'list',
    slot: { default: 'page', install: 'dialog', rejected: 'dialog' }, settings: ['ext.siteAccess'], keys: ['Escape'],
    mount(ctx) {
      const m = { from: null, why: null };
      const draw = () => { if (ctx.state === 'install' || ctx.state === 'rejected') ctx.root.innerHTML = installDialog(ctx, ctx.state === 'rejected'); else render05(ctx, m); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, site = siteNow(ctx);
        if (act === 'setting') return settingMenu(ctx, b, 'ext.siteAccess', { site, toast: it => `Extensions on ${site}: ${it.label.toLowerCase()}` });
        if (act === 'cancel' || act === 'done') return ctx.go('05-extensions', { state: 'list' });
        if (act === 'add') { ctx.toast(`Grammarly added to ${pname(ctx)}`, { undo: () => ctx.toast('Grammarly removed') }); return ctx.go('05-extensions', { state: 'list' }); }
        if (act === 'toggle') { const on = b.getAttribute('aria-checked') === 'true'; b.setAttribute('aria-checked', String(!on)); ctx.announce(`${b.getAttribute('aria-label')} ${on ? 'off' : 'on'}`); return; }
        if (act === 'why') { m.why = m.why === b.dataset.id ? null : b.dataset.id; draw(); return ctx.root.querySelector(`[data-act="why"][data-id="${b.dataset.id}"]`)?.focus(); }
        if (act === 'get') return ctx.toast('Opens the extension store in a new tab');
        if (act === 'back-space') { ctx.shell.spaces.activate('studio-halden'); return ctx.go('05-extensions', { state: 'list' }); }
        if (act === 'row-menu') { const x = ctx.data.extensions.find(y => y.id === b.dataset.id); const other = ctx.data.profiles.find(p => p.id !== ctx.profile.id);
          return ctx.openMenu([{ label: 'Permissions', act: 'perms' }, { heading: `Site access · ${ACCESS[x.siteAccess]}${x.siteAccess === 'some-sites' ? ` ${x.sites.join(', ')}` : ''}` },
            ...[['always', 'On all sites'], ['some-sites', 'Only on sites I pick'], ['click', 'When I click it']].map(([v, l]) => ({ label: l, role: 'menuitemradio', checked: x.siteAccess === v, act: 'access', value: v })),
            'separator', { label: `Open in ${K.short(other)} too…`, act: 'other' }, { label: 'Remove', act: 'remove' }], { at: b, label: x.name, onPick: it => {
              if (it.act === 'remove') ctx.toast(`${x.name} removed from ${pname(ctx)}`, { undo: () => ctx.toast(`${x.name} is back`) });
              else if (it.act === 'access') ctx.toast(`${x.name}: ${it.label.toLowerCase()}`);
              else if (it.act === 'other') ctx.toast(`${K.short(other)} asks for its own permission first`);
              else ctx.toast(x.summary);
            } });
        }
      }, { signal: ctx.signal });
      ctx.settings.on('ext.siteAccess', draw);
      return {
        setState(s) {
          if (s === 'other-profile') { m.from = pname(ctx) === 'Halden' ? null : pname(ctx); const h = spacesOf(ctx, 'halden')[0]; if (h && ctx.shell.spaces.current() !== h.id) ctx.shell.spaces.activate(h.id); }
          draw();
          if (s === 'install' || s === 'rejected') ctx.root.querySelector('.dk-primary')?.focus();
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && (ctx.state === 'install' || ctx.state === 'rejected')) { ctx.go('05-extensions', { state: 'list' }); return true; } return false; },
      };
    },
  });

  // ════════ 60 · History ════════
  const S60 = [
    { id: 'rest', label: 'All spaces · attributed and unattributed' }, { id: 'filtered', label: 'KYC flow only' }, { id: 'glance', label: 'Glance visits · ordinary rows' },
    { id: 'keep', label: 'Keep in a Project' }, { id: 'unavailable', label: 'Profile not available' }, { id: 'retention', label: 'Keep history for…' }, { id: 'clear', label: 'Clear history' },
  ];
  function historyRows(ctx, m) {
    let rows = ctx.data.history.filter(h => inProfile(ctx, h.space));
    if (m.filter === 'none') rows = rows.filter(h => !h.space); else if (m.filter) rows = rows.filter(h => h.space === m.filter);
    if (m.q) rows = rows.filter(h => (h.title + ' ' + h.url).toLowerCase().includes(m.q.toLowerCase()));
    return rows;
  }
  function render60(ctx, m) {
    const pn = pname(ctx), r = ctx.root, filtered = m.filter != null;
    if (ctx.state === 'unavailable') { r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'clock', title: `${esc(pn)}’s history` })}<p class="bb-empty">${esc(pn)} is not available right now. Its history comes back when it does.</p></div></div>`; return; }
    const rows = historyRows(ctx, m);
    const days = [...new Set(rows.map(h => h.day))];
    const row = h => ({ key: h.space ?? null, html: `<div class="bb-row"><time data-text="meta">${esc(h.at)}</time><button type="button" class="bb-open" data-act="open" data-id="${h.id}">${K.fav(h.site)}${content(h.title)}</button><span class="bb-host" data-text="meta">${content(host(h.url))}</span>${more('Options', 'row-menu', h.id)}</div>` });
    // Inside a day, rows of one space sit together under one heading (first space seen first), so no heading repeats.
    const bySpace = list => { const keys = [...new Set(list.map(x => x.key))]; return keys.flatMap(k => list.filter(x => x.key === k)); };
    const body = days.map(d => `<h2 class="bb-day">${esc(d)}</h2>${filtered ? rows.filter(h => h.day === d).map(h => row(h).html).join('') : runs(ctx, bySpace(rows.filter(h => h.day === d).map(row)), x => x.key, k => spaceLabel(ctx, k))}`).join('');
    const label = m.filter === 'none' ? 'Not in a space' : m.filter ? spaceById(ctx, m.filter)?.name ?? 'All spaces' : 'All spaces';
    const sub = filtered ? `Spaces on ${esc(pn)} share one history. This only narrows the list. <button type="button" class="dk-link" data-act="show-all-spaces">Show all spaces</button>` : '';
    r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'clock', title: `${esc(pn)}’s history`, chooser: true, chooserLabel: label, options: 'History options', search: 'Search history', sub })}${body || `<p class="bb-empty">Nothing here yet.</p>`}</div></div>`;
    if (m.q) { const i = r.querySelector('.bb-search'); i.value = m.q; }
  }
  function handle60(ctx, m, b, draw) {
    const act = b.dataset.act, h = ctx.data.history.find(x => x.id === b.dataset.id);
    if (act === 'chooser') return chooserMenu(ctx, b, m, { onPick: draw });
    if (act === 'show-all-spaces') { m.filter = null; return draw(); }
    if (act === 'open' && h) return ctx.shell.tabs.open({ title: h.title, url: h.url, site: h.site });
    if (act === 'options') { const src = ctx.settings.explain('history.keep').source; return ctx.openMenu([{ heading: src ? `Keep history for · ${src}` : 'Keep history for' }, ...ctx.settings.values('history.keep').map(o => ({ label: o.label, role: 'menuitemradio', checked: ctx.settings.get('history.keep') === o.value, value: o.value, setting: 'history.keep' })), 'separator', { label: 'Clear history…', act: 'clear' }],
      { at: b, label: 'History options', onPick: it => (it.act === 'clear' ? ctx.go('60-history', { state: 'clear' }) : ctx.settings.set('history.keep', it.value, { toast: it.value === 'forever' ? `${pname(ctx)} keeps history until you clear it` : `${pname(ctx)} keeps history for ${it.label.toLowerCase()}. Older pages are deleted; Undo keeps them.` })) }); }
    if (act === 'row-menu' && h) { const p = projectOfSpace(ctx, h.space), s = spaceById(ctx, h.space);
      return ctx.openMenu([{ label: 'Open', act: 'open' }, { label: 'Open in a Glance', act: 'glance' }, ...(inProject(ctx) ? [{ label: p ? `Keep in ${p.name}…` : 'Keep in a Project…', act: 'keep' }] : []),
        ...(s ? [{ label: `Show only ${s.name}`, act: 'only' }] : []), 'separator', { label: 'Remove from history', act: 'remove' }, { label: `Remove all from ${host(h.url)}`, act: 'remove-host' }], { at: b, label: h.title, onPick: it => {
          if (it.act === 'open') ctx.shell.tabs.open({ title: h.title, url: h.url, site: h.site });
          else if (it.act === 'glance') ctx.shell.tabs.open({ title: h.title, url: h.url, site: h.site, kind: 'glance' });
          else if (it.act === 'keep') { m.kept = h; ctx.go('60-history', { state: 'keep' }); }
          else if (it.act === 'only') { m.filter = h.space; draw(); }
          else ctx.toast(it.act === 'remove' ? `Removed from ${pname(ctx)}’s history` : `Removed everything from ${host(h.url)}`, { undo: () => ctx.toast('Put back') });
        } }); }
  }
  Dunton.view({
    id: '60-history', variant: V, name: 'Scope line', familiar: 'chrome', states: S60, quietState: 'rest', taskState: 'rest',
    slot: { default: 'page', keep: 'dialog', clear: 'dialog' }, settings: ['history.keep'], summonKeys: ['Meta+Y'], summonState: 'rest', keys: ['Escape', 'Slash'],
    mount(ctx) {
      const m = { filter: null, q: '', kept: null };
      const draw = () => {
        if (ctx.state === 'keep') { const h = m.kept ?? ctx.data.history.find(x => x.id === 'h03'); ctx.root.innerHTML = captureDialog(ctx, { verb: 'Keep', item: h.title }); return; }
        if (ctx.state === 'clear') { ctx.root.innerHTML = clearDialog(ctx); return; }
        render60(ctx, m);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
        if (act === 'cancel') return ctx.go('60-history', { state: 'rest' });
        if (dlgPick(ctx, b)) return;

        if (act === 'capture') { const h = m.kept ?? ctx.data.history.find(x => x.id === 'h03'); ctx.toast(captureReceipt(ctx, 'Kept', pickedProject(ctx))); m.kept = null; return ctx.go('60-history', { state: 'rest' }); }
        if (act === 'clear') { ctx.toast(`${pname(ctx)}’s history from ${CLEAR_RANGES[+(b.closest('.bb-dlg')?.dataset.range ?? 0)]} cleared`, { undo: () => ctx.toast('History is back') }); return ctx.go('60-history', { state: 'rest' }); }
        handle60(ctx, m, b, draw);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { if (e.target.matches('.bb-search')) { m.q = e.target.value; const v = e.target.value; draw(); const i = ctx.root.querySelector('.bb-search'); i.focus(); i.setSelectionRange(v.length, v.length); } }, { signal: ctx.signal });
      ctx.settings.on('history.keep', () => { if (ctx.state === 'rest') draw(); });
      return {
        setState(s) {
          m.filter = s === 'filtered' ? 'studio-halden' : s === 'glance' ? 'none' : null; m.q = '';
          draw();
          if (s === 'retention') ctx.root.querySelector('[data-act="options"]')?.click();
          if (s === 'keep' || s === 'clear') ctx.root.querySelector('.bb-dlg-pick')?.focus();
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape' && (ctx.state === 'keep' || ctx.state === 'clear')) { ctx.go('60-history', { state: 'rest' }); return true; }
          if (c === 'Slash' && ctx.root.querySelector('.bb-search') && document.activeElement !== ctx.root.querySelector('.bb-search')) { ctx.root.querySelector('.bb-search').focus(); return true; }
          return false;
        },
      };
    },
  });

  // ════════ 61 · Downloads ════════
  const S61 = [
    { id: 'rest', label: 'In progress · complete · failed' }, { id: 'attach', label: 'Attach to a Project' }, { id: 'attached', label: 'Attached · open in its space' },
    { id: 'run', label: 'Run-initiated', needsAI: 'acts' }, { id: 'unavailable', label: 'Profile not available' }, { id: 'dangerous', label: 'Dangerous file warning' }, { id: 'delete', label: 'Profile deletion preflight' },
  ];
  const dlSpace = (ctx, d) => projectOf(ctx, d.project)?.defaultSpace ?? null;
  function render61(ctx, m) {
    const pn = pname(ctx), r = ctx.root, s = ctx.state;
    if (s === 'unavailable') { r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'download', title: `${esc(pn)}’s downloads` })}<p class="bb-empty">${esc(pn)} is not available right now. Its downloads and their “open in space” notes come back when it does. Attached files are still in their Projects.</p></div></div>`; return; }
    let list = ctx.data.downloads.filter(d => inProfile(ctx, dlSpace(ctx, d)) || !spaceById(ctx, dlSpace(ctx, d)));
    if (m.filter === 'none') list = list.filter(d => !spaceById(ctx, dlSpace(ctx, d))); else if (m.filter) list = list.filter(d => dlSpace(ctx, d) === m.filter);
    if (s === 'dangerous') list = [{ name: 'setup.dmg', when: '15:10', dangerous: true, project: null }, ...list];
    const runOn = ctx.ai.on('runs');
    const row = (d, i) => {
      const attached = m.attached === d.name || (s === 'attached' && d.name === 'onfido-pricing-2026.pdf');
      const isRun = runOn && d.name === 'onfido-pricing-2026.pdf';
      const status = d.dangerous ? `This file may harm your Mac ${btn('keep-file', 'Keep', { quiet: true })}${btn('discard', 'Discard', { quiet: true })}`
        : d.failed ? `Failed: ${esc(d.reason.toLowerCase())} ${btn('retry', 'Retry', { quiet: true })}${btn('remove', 'Remove', { quiet: true, extra: ` data-id="${esc(d.name)}"` })}`
        : i === 0 && s !== 'dangerous' && !m.attached ? `${meta('1.2 of 2.4 MB · 4 s left')}<span class="bb-bar" aria-hidden="true"><i style="width:50%"></i></span>${btn('cancel-dl', 'Cancel', { quiet: true })}`
        : attached ? `Attached to ${content(projectOf(ctx, 'halden').name)}` : meta(`${esc(d.size)} · ${esc(d.when)}`);
      return { key: spaceById(ctx, dlSpace(ctx, d)) ? dlSpace(ctx, d) : null, html: `<div class="bb-row bb-dlrow${isRun ? ' bb-two' : ''}"><button type="button" class="bb-open" data-act="open-file">${content(d.name)}</button><span class="bb-status">${status}</span>${more('Options', 'row-menu', d.name)}
        ${isRun ? `<p class="bb-second" data-ai-feature="runs">By the Run ${content('Compare Persona and Onfido pricing')} · allowed until ${esc(ctx.data.accessExamples.readOnly.expires)}</p>` : ''}</div>` };
    };
    const label = m.filter === 'none' ? 'Not in a space' : m.filter ? spaceById(ctx, m.filter)?.name : 'All spaces';
    r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'download', title: `${esc(pn)}’s downloads`, chooser: true, chooserLabel: label, search: 'Search downloads', sub: m.filter != null ? `Spaces on ${esc(pn)} share one downloads list and one folder. This only narrows the list.` : '' })}
      ${settingLine(ctx, 'downloads.folder', 'Where downloads are saved')}
      <h2 class="bb-day">Today and earlier</h2>${m.filter != null ? list.map((d, i) => row(d, i).html).join('') : runs(ctx, list.map(row), x => x.key, k => spaceLabel(ctx, k))}</div></div>`;
  }
  Dunton.view({
    id: '61-downloads', variant: V, name: 'Scope line', familiar: 'chrome', states: S61, quietState: 'rest', taskState: 'rest',
    slot: { default: 'page', attach: 'dialog', delete: 'dialog' }, settings: ['downloads.folder'], summonKeys: ['Shift+Meta+J'], summonState: 'rest', keys: ['Escape'],
    mount(ctx) {
      const m = { filter: null, attached: null, item: null };
      const draw = () => {
        if (ctx.state === 'attach') { ctx.root.innerHTML = captureDialog(ctx, { verb: 'Attach', item: m.item ?? 'onfido-pricing-2026.pdf' }); return; }
        if (ctx.state === 'delete') { const pn = pname(ctx); ctx.root.innerHTML = `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h"><h2 id="bb-dlg-h">Delete the ${esc(pn)} Profile?</h2><p>This removes ${esc(pn)}’s downloads list and its “open in space” notes. Files you downloaded stay in your Downloads folder. Attached files stay in their Projects.</p><p class="bb-actions">${btn('cancel', 'Cancel')}${btn('delete', 'Delete Profile', { primary: true })}</p></div>`; return; }
        render61(ctx, m);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
        if (act === 'chooser') return chooserMenu(ctx, b, m, { onPick: draw });
        if (act === 'setting') return settingMenu(ctx, b, 'downloads.folder', { toast: it => `Downloads go to ${it.label === 'Ask each time' ? 'where you choose each time' : it.label}` });
        if (act === 'cancel') return ctx.go('61-downloads', { state: 'rest' });
        if (dlgPick(ctx, b)) return;

        if (act === 'capture') { ctx.toast(captureReceipt(ctx, 'Attached', pickedProject(ctx))); m.attached = m.item ?? 'onfido-pricing-2026.pdf'; return ctx.go('61-downloads', { state: 'attached' }); }
        if (act === 'delete') { ctx.toast(`${pname(ctx)} Profile deleted`, { undo: () => ctx.toast(`${pname(ctx)} is back`) }); return ctx.go('61-downloads', { state: 'rest' }); }
        if (act === 'cancel-dl') return ctx.toast('Download cancelled', { undo: () => ctx.toast('Download resumed') });
        if (act === 'retry') return ctx.toast('Trying again from where it stopped');
        if (act === 'remove') return ctx.toast(`Removed ${b.dataset.id} and its partial file`, { undo: () => ctx.toast('Put back') });
        if (act === 'keep-file' || act === 'discard') return ctx.toast(act === 'discard' ? 'setup.dmg discarded' : 'setup.dmg kept');
        if (act === 'open-file') return ctx.toast('Opening the file');
        if (act === 'row-menu') { const d = ctx.data.downloads.find(x => x.name === b.dataset.id); if (!d) return; const sp = spaceById(ctx, dlSpace(ctx, d)), p = sp?.project ? projectOf(ctx, sp.project) : null;
          const attached = m.attached === d.name || (ctx.state === 'attached' && d.name === 'onfido-pricing-2026.pdf'); const isRun = ctx.ai.on('runs') && d.name === 'onfido-pricing-2026.pdf';
          return ctx.openMenu([{ label: 'Open', act: 'open' }, { label: 'Show in Finder', act: 'finder' }, ...(attached && sp ? [{ label: `Open in ${sp.name}`, act: 'space' }] : []),
            ...(inProject(ctx) && !attached && !isRun ? [{ label: p ? `Attach to ${p.name}…` : 'Attach to a Project…', act: 'attach' }] : []), { label: 'Copy link', act: 'copy' }, 'separator', { label: 'Remove from list', act: 'remove' }, { label: 'Delete file…', act: 'delete-file' }],
            { at: b, label: d.name, onPick: it => {
              if (it.act === 'attach') { m.item = d.name; ctx.go('61-downloads', { state: 'attach' }); }
              else if (it.act === 'space') { ctx.shell.spaces.activate(sp.id); ctx.toast(`Opened in ${sp.name}`); }
              else ctx.toast({ open: 'Opening the file', finder: 'Shown in Finder', copy: 'Link copied', remove: 'Removed from the list', 'delete-file': `${d.name} deleted` }[it.act], it.act === 'remove' || it.act === 'delete-file' ? { undo: () => ctx.toast('Put back') } : {});
            } }); }
      }, { signal: ctx.signal });
      ctx.settings.on('downloads.folder', () => { if (ctx.state === 'rest') draw(); });
      return {
        setState(s) { m.filter = null; if (s !== 'attached') m.attached = null; draw(); if (s === 'attach' || s === 'delete') ctx.root.querySelector('input:checked, .bb-dlg-pick, .dk-primary')?.focus(); },
        update: draw,
        onKey(c) { if (c === 'Escape' && (ctx.state === 'attach' || ctx.state === 'delete')) { ctx.go('61-downloads', { state: 'rest' }); return true; } return false; },
      };
    },
  });

  // ════════ 62 · Bookmarks (exploratory) ════════
  const S62 = [
    { id: 'browse', label: 'Browse · folders as headers' }, { id: 'save', label: 'Save confirmed (⌘D)' }, { id: 'already', label: 'Already bookmarked' }, { id: 'first', label: 'First bookmark' },
    { id: 'search', label: 'Search · results say why' }, { id: 'empty', label: 'Empty' }, { id: 'capture', label: 'Capture to a Project' }, { id: 'captured', label: 'Captured badge' },
    { id: 'resurface', label: 'Resurfaced (opt-in)' }, { id: 'hygiene', label: 'Needs attention' }, { id: 'repair', label: 'Note not saved' }, { id: 'trash', label: 'Recently removed' }, { id: 'export', label: 'Export' },
  ];
  const marks62 = (ctx, pn) => ctx.data.bookmarks[ctx.profile.id] ?? [];
  const folderOf = ctx => (ctx.profile.id === 'personal' ? 'Lisbon' : 'Research › Competitors');
  function saveBubble(ctx, m) {
    const folder = folderOf(ctx), already = ctx.state === 'already', first = ctx.state === 'first';
    return `<div class="bb-pop bb-pop-right bb-save" role="group" aria-label="Bookmark"><p class="bb-pop-title"><span class="bb-star" aria-hidden="true">★</span> ${already ? 'Already in' : 'Bookmarked in'} ${content(folder)} — <em>saved to your profile</em></p>
      ${first ? `<p class="bb-pop-line">Keep Chrome’s folders, or start a Dunton folder? ${btn('keep-folders', 'Keep', { quiet: true })}${btn('start-folder', 'Start', { quiet: true })}</p>` : ''}
      <p class="bb-actions bb-save-row"><span>Folder</span><button type="button" class="dk-btn" data-act="folder" aria-haspopup="menu">${content(folder)} ${icon('chevron', 14)}</button>${btn('remove-bm', 'Remove', { quiet: true })}${btn('close', 'Done', { primary: true })}</p>
      <p class="bb-pop-line">${btn('note', 'Add a note', { quiet: true })}${btn('later', 'Read later', { quiet: true })}${inProject(ctx) ? btn('to-capture', 'Capture to a Project…', { quiet: true }) : ''}</p></div>`;
  }
  function render62(ctx, m) {
    const pn = pname(ctx), r = ctx.root, s = ctx.state, all = marks62(ctx);
    if (s === 'save' || s === 'already' || s === 'first') { r.innerHTML = saveBubble(ctx, m); place(ctx, r.firstElementChild, 'right'); return; }
    if (s === 'resurface') { r.innerHTML = `<div class="bb-band" role="status"><span><span class="bb-star" aria-hidden="true">★</span> You bookmarked this in ${content(folderOf(ctx))} on 3 Oct.</span>${btn('open-bm', 'Open', { quiet: true })}${inProject(ctx) ? btn('to-capture', 'Capture…', { quiet: true }) : ''}<button type="button" class="dk-iconbtn bb-x" data-act="close" aria-label="Dismiss">×</button></div>`; return; }
    if (s === 'export') { r.innerHTML = `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h"><h2 id="bb-dlg-h">Export ${esc(pn)}’s bookmarks</h2><div class="bb-export"><p><b>bookmarks.html</b> ${meta('folders, titles, addresses, order: exact')}</p><p><b>notes.json</b> ${meta('notes, Collections: exact · reading state: omitted')}</p></div><p class="bb-actions">${btn('cancel', 'Cancel')}${btn('do-export', 'Export', { primary: true })}</p></div>`; return; }
    if (s === 'capture') { r.innerHTML = captureDialog(ctx, { verb: 'Capture', item: m.item ?? activeTab(ctx)?.title ?? 'this page' }); return; }
    if (s === 'empty') { r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'star', title: `${esc(pn)}’s bookmarks` })}<p class="bb-empty">No bookmarks in ${esc(pn)} yet. Press ${kbd('⌘D')} on any page. Bookmarks stay in your profile — they are part of no Project.</p></div></div>`; return; }
    const captured = s === 'captured' || m.captured;
    let list = all.filter(x => x.type !== 'kept' && x.type !== 'collection');
    const q = s === 'search' ? (m.q || 'pricing') : m.q;
    const why = x => { const t = q.toLowerCase(); if (x.title.toLowerCase().includes(t)) return 'Matched in title'; if ((x.url ?? '').toLowerCase().includes(t)) return 'Matched in address'; if ((x.note ?? '').toLowerCase().includes(t)) return `Matched in note`; if (x.folder.toLowerCase().includes(t)) return 'Matched in folder'; return null; };
    if (q) list = list.filter(x => why(x));
    if (m.filter === 'attention') list = all.filter(x => x.dead || x.duplicateOf);
    if (m.filter === 'trash') list = all.filter(x => x.id.endsWith('-7'));
    if (m.filter && !['attention', 'trash'].includes(m.filter)) list = list.filter(x => x.folder === m.filter);
    const status = x => {
      if (m.filter === 'trash') return `Removed today ${btn('restore-bm', 'Put back', { quiet: true })}${btn('delete-everywhere', 'Delete everywhere', { quiet: true })}`;
      if (x.dead) return `Not reachable since 12 Oct ${btn('remove-row', 'Remove', { quiet: true })}`;
      if (x.duplicateOf) { const o = all.find(y => y.id === x.duplicateOf); return `Also in ${content(o.folder)} ${btn('keep-one', 'Keep one', { quiet: true })}`; }
      if (s === 'repair' && x.type === 'note') return `Note not saved ${btn('retry-note', 'Retry', { quiet: true })}`;
      if (captured && inProject(ctx) && x.id === all[0].id) return `Also captured in ${content(projectOf(ctx, ctx.profile.id === 'personal' ? 'lisbon' : 'halden').name)} ✓`;
      if (q) return meta(esc(why(x)));
      return '';
    };
    const row = x => ({ key: x.folder, html: `<div class="bb-row"><span class="bb-star" aria-hidden="true">${x.type === 'note' ? '✎' : '★'}</span><button type="button" class="bb-open" data-act="open-bm">${x.site ? K.fav(x.site) : ''}${content(x.title)}</button>${x.url ? `<span class="bb-host" data-text="meta">${content(host(x.url))}</span>` : meta('Note')}<span class="bb-status">${status(x)}</span>${more('Options', 'row-menu', x.id)}</div>` });
    const label = m.filter === 'attention' ? 'Needs attention' : m.filter === 'trash' ? 'Recently removed' : m.filter ?? 'All folders';
    const sub = q ? `${list.length} result${list.length === 1 ? '' : 's'} for “${esc(q)}”` : m.filter === 'trash' ? 'Removed bookmarks stay here for 30 days. “Delete everywhere” is the only way to lose one.' : '';
    r.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'star', title: `${esc(pn)}’s bookmarks`, chooser: true, chooserLabel: label, options: 'Bookmark options', search: 'Search bookmarks', sub })}
      ${list.length ? runs(ctx, list.map(row), x => x.key, k => content(k), { always: true }) : `<p class="bb-empty">Nothing matches.</p>`}</div></div>`;
    if (q) { const i = r.querySelector('.bb-search'); i.value = q; }
  }
  Dunton.view({
    id: '62-library', variant: V, name: 'Scope line', familiar: 'chrome', states: S62, quietState: 'browse', taskState: 'save',
    slot: { default: 'page', save: 'overlay', already: 'overlay', first: 'overlay', resurface: 'band', capture: 'dialog', export: 'dialog' },
    settings: ['bookmarks.search'], summonKeys: { 'Meta+D': 'save', 'Alt+Meta+B': 'browse' }, keys: ['Escape', 'Slash'],
    mount(ctx) {
      const m = { filter: null, q: '', captured: false, item: null };
      const draw = () => render62(ctx, m);
      ctx.shell.address.onMove(() => { const el = ctx.root.querySelector('.bb-pop'); if (el) place(ctx, el, 'right'); });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, all = marks62(ctx);
        if (act === 'close' || act === 'cancel') return ctx.summoned ? ctx.close() : ctx.go('62-library', { state: 'browse' });
        if (act === 'chooser') { const folders = [...new Set(all.filter(x => x.type !== 'kept').map(x => x.folder))];
          return chooserMenu(ctx, b, m, { items: [{ label: 'All folders', value: null }, ...folders.map(f => ({ label: f, value: f })), 'separator', { label: 'Needs attention', value: 'attention' }, { label: 'Recently removed', value: 'trash' }], onPick: draw }); }
        if (act === 'options') return ctx.openMenu([{ heading: ctx.settings.explain('bookmarks.search').text }, { label: 'Find bookmarks as I type an address', role: 'menuitemcheckbox', checked: !!ctx.settings.get('bookmarks.search'), act: 'find', setting: 'bookmarks.search' }, 'separator', { label: 'Export bookmarks…', act: 'export' }],
          { at: b, label: 'Bookmark options', onPick: it => (it.act === 'export' ? ctx.go('62-library', { state: 'export' }) : ctx.settings.set('bookmarks.search', !ctx.settings.get('bookmarks.search'), { toast: ctx.settings.get('bookmarks.search') ? 'The address field no longer suggests bookmarks' : 'The address field suggests bookmarks again' })) });
        if (act === 'folder') return ctx.openMenu([...['Research › Competitors', 'Research', 'Halden', 'Reading'].map(f => ({ label: f, role: 'menuitemradio', checked: f === folderOf(ctx), value: f })), 'separator', { label: 'Save another copy to a folder…', act: 'copy' }], { at: b, label: 'Folder', onPick: it => ctx.toast(it.act === 'copy' ? 'Choose the folder for the copy' : `Moved to ${it.label}`) });
        if (act === 'to-capture') { m.item = activeTab(ctx)?.title; return ctx.go('62-library', { state: 'capture' }); }
        if (dlgPick(ctx, b)) return;

        if (act === 'capture') { ctx.toast(captureReceipt(ctx, 'Captured', pickedProject(ctx))); m.captured = true; return ctx.go('62-library', { state: 'captured' }); }
        if (act === 'do-export') { ctx.toast('Two files saved to Downloads'); return ctx.go('62-library', { state: 'browse' }); }
        if (act === 'open-bm') return ctx.toast('Opening');
        if (act === 'remove-bm') { ctx.toast('Bookmark removed', { undo: () => ctx.toast('Bookmark is back') }); return ctx.close(); }
        if (act === 'row-menu') { const x = all.find(y => y.id === b.dataset.id); return ctx.openMenu([{ label: 'Open', act: 'open' }, { label: 'Add a note', act: 'note' }, ...(inProject(ctx) ? [{ label: 'Capture to a Project…', act: 'cap' }] : []), 'separator', { label: 'Remove', act: 'remove' }], { at: b, label: x.title, onPick: it => {
          if (it.act === 'cap') { m.item = x.title; ctx.go('62-library', { state: 'capture' }); } else if (it.act === 'remove') ctx.toast('Moved to Recently removed', { undo: () => ctx.toast('Put back') }); else ctx.toast(it.act === 'open' ? 'Opening' : 'Type your note'); } }); }
        ctx.toast({ 'keep-folders': 'Your Chrome folders stay as they are', 'start-folder': 'New bookmarks go to a Dunton folder', note: 'Type your note', later: 'Added to Reading', 'restore-bm': 'Put back', 'delete-everywhere': 'Deleted everywhere', 'remove-row': 'Removed', 'keep-one': 'Kept one copy', 'retry-note': 'Note saved' }[act] ?? 'Done');
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { if (e.target.matches('.bb-search')) { m.q = e.target.value; const v = m.q; draw(); const i = ctx.root.querySelector('.bb-search'); i.focus(); i.setSelectionRange(v.length, v.length); } }, { signal: ctx.signal });
      return {
        setState(s) { m.filter = s === 'hygiene' ? 'attention' : s === 'trash' ? 'trash' : null; m.q = ''; draw();
          if (['save', 'already', 'first'].includes(s)) ctx.root.querySelector('.dk-primary')?.focus(); if (s === 'capture' || s === 'export') ctx.root.querySelector('input:checked, .bb-dlg-pick, .dk-primary')?.focus(); },
        update: draw,
        onKey(c) {
          if (c === 'Escape' && ['save', 'already', 'first', 'resurface', 'capture', 'export'].includes(ctx.state)) { ctx.summoned ? ctx.close() : ctx.go('62-library', { state: 'browse' }); return true; }
          if (c === 'Slash' && ctx.root.querySelector('.bb-search') && document.activeElement !== ctx.root.querySelector('.bb-search')) { ctx.root.querySelector('.bb-search').focus(); return true; }
          return false;
        },
      };
    },
  });

  // ════════ 63 · Bangs (exploratory) ════════
  const S63 = [
    { id: 'typed', label: 'Typing !wiki octopus · Route Card' }, { id: 'first-custom', label: 'First use of a custom route' }, { id: 'unknown', label: 'Unknown bang' }, { id: 'literal', label: 'Literal escape !!' },
    { id: 'url', label: 'URL-shaped input · no card' }, { id: 'as', label: 'Opens as a Sign-in' }, { id: 'shelf', label: 'My bangs shelf' }, { id: 'create', label: 'Add a bang' }, { id: 'two-line', label: 'After navigation · two lines' },
  ];
  const TEXT63 = { typed: '!wiki octopus', 'first-custom': '!hal 212', unknown: '!wk octopus', literal: '!!wiki octopus', url: 'en.wikipedia.org/wiki/Octopus', as: '!as Client A !wiki octopus' };
  // The bang row is the first row inside ⌘K (FD11, R-ux2-P6-3), through P5's first-row hook, while 63/a is the bangs design
  // in play. "!wiki octopus" → "Wikipedia (English) · octopus"; "!!…" searches as typed; an unknown bang says so and searches.
  function bangRow(ctx, text) {
    const t = String(text).trim(), B = ctx.data.bangs, engine = ctx.settings.explain('search.engine').label;
    const search = q => c => c.shell.tabs.open({ title: `${q} · ${engine}`, url: OpusCommand.searchUrl(c, q), site: null });
    if (!t.startsWith('!')) return null;
    if (t.startsWith('!!')) return { label: `Search for “${t.slice(1)}” as typed`, meta: 'The bang is not applied', action: 'Search', run: search(t.slice(1)) };
    const m = t.match(/^(?:!as\s+(.+?)\s+)?(!\S+)\s*(.*)$/); if (!m) return null;
    const [, as, code, q] = m;
    const b = [...B.builtIn, ...B.custom].find(x => x.bang === code);
    if (!b) return { label: `No bang ${code}`, meta: `Searches ${engine} for “${t}”`, action: 'Search', run: search(t) };
    const mine = B.custom.includes(b), h = host(b.url);
    return { label: `${b.name} · ${q || '…'}`, site: Object.keys(ctx.data.sites).find(k => h.includes(k)) ?? null,
      meta: `${h} · ${mine ? 'yours: your search goes to this site' : 'built in'}${as ? ` · opens as ${as}` : ''}`, action: 'Go',
      run: c => c.shell.tabs.open({ title: `${q} · ${b.name}`, url: b.url.replace('%s', encodeURIComponent(q)), site: Object.keys(c.data.sites).find(k => h.includes(k)) ?? null }) };
  }
  OpusCommand.firstRow.add('bangs', (ctx, text) => (Dunton.inPlay('63-bangs', V) ? bangRow(ctx, text) : null));
  // A typing state shows the ⌘K box as it is for that text: the same rows (bang row first) and the engine line, one sheet.
  function bangBox(ctx) {
    const rows = OpusCommand.web(ctx, TEXT63[ctx.state], { front: true }).rows;
    return { rows, html: `<div class="bb-pop bb-drop" role="region" aria-label="Address suggestions">${OpusCommand.groupHTML('', rows, 0, 0)}${OpusCommand.engineFoot(ctx)}</div>` };
  }
  function shelf(ctx, m) {
    const B = ctx.data.bangs, pn = pname(ctx);
    const row = (b, section, status) => ({ key: section, html: `<div class="bb-row bb-bang"><code class="bb-code">${content(b.bang)}</code><span class="bb-name">${content(b.name)}</span><span class="bb-host" data-text="meta">${content(b.url)}</span><span class="bb-status">${status}</span></div>` });
    const rows = [
      ...B.builtIn.filter(b => b.bang === B.pinned).map(b => row(b, 'Pinned', btn('unpin', 'Unpin', { quiet: true }))),
      ...B.custom.map(b => row(b, 'Yours', btn('edit', 'Edit', { quiet: true }))),
      { key: 'Yours', html: `<div class="bb-row bb-bang"><code class="bb-code">${content(B.broken)}</code><span class="bb-name">Old intranet</span><span class="bb-status">Broken since 20 Oct: host not found ${btn('repair', 'Repair', { quiet: true })} ${meta(`· searches ${esc(ctx.settings.explain('search.engine').label)} meanwhile`)}</span></div>` },
      ...B.builtIn.filter(b => b.bang !== B.pinned).map(b => row(b, 'Built in', '')),
    ];
    const list = m.filter ? rows.filter(r => r.key === m.filter) : rows;
    ctx.root.innerHTML = `<div class="bb-page dn-page"><div class="dn-page-body">${head(ctx, { glyph: 'search', title: `${esc(pn)}’s bangs`, search: 'Search bangs', sub: `Bangs stay in ${esc(pn)} — part of no Project. Order: pinned, then most recent.` })}
      ${runs(ctx, list, r => r.key, k => esc(k), { always: true })}<p class="bb-actions">${btn('add', 'Add a bang…')}</p></div></div>`;
  }
  function createDialog(ctx, m) {
    const url = m.url ?? 'https://linear.app/tessellate/search?q=%s', err = !/^https:\/\//.test(url) ? 'Needs https://' : (url.match(/%s/g) ?? []).length !== 1 ? 'Needs one %s' : /@/.test(url) ? 'Remove the password from the address' : '';
    return `<div class="bb-dlg" role="group" aria-labelledby="bb-dlg-h"><h2 id="bb-dlg-h">Add a bang</h2>
      <label class="bb-field">Shortcut <input type="text" value="${esc(m.bang ?? '!lin')}" data-field="bang"></label>
      <label class="bb-field">Search address <input type="text" value="${esc(url)}" data-field="url" aria-describedby="bb-live"></label>
      <p id="bb-live" class="bb-live" role="status">${err ? `<b>${esc(err)}</b>` : `Will open ${content(host(url.replace(/^https:\/\//, '')))}`}</p>
      <p class="bb-actions">${btn('cancel', 'Cancel')}<button type="button" class="dk-btn dk-primary" data-act="save-bang"${err ? ' disabled' : ''}>Save</button></p></div>`;
  }
  Dunton.view({
    id: '63-bangs', variant: V, name: 'Scope line', familiar: 'chrome', states: S63, quietState: 'typed', taskState: 'typed',
    slot: { default: 'overlay', shelf: 'page', create: 'dialog', 'two-line': 'band' }, settings: ['search.engine'], keys: ['Escape'],
    mount(ctx) {
      const m = { filter: null, url: null, bang: null, rows: null };
      const draw = () => {
        const s = ctx.state;
        if (s === 'shelf') return shelf(ctx, m);
        if (s === 'create') { ctx.root.innerHTML = createDialog(ctx, m); return; }
        if (s === 'two-line') { ctx.root.innerHTML = `<div class="bb-band bb-band-two" role="status"><span>${content('Wikipedia (English)')} search, built from ${content('!wiki')}.</span><span>Opened here: ${content(ctx.space.name)}, your rule for ${content('en.wikipedia.org')}.</span><button type="button" class="dk-iconbtn bb-x" data-act="close" aria-label="Dismiss">×</button></div>`; return; }
        if (s === 'url') { ctx.root.innerHTML = ''; return; }
        const box = bangBox(ctx); m.rows = box.rows; ctx.root.innerHTML = box.html; ctx.shell.place(ctx.root.firstElementChild, { from: 'address', width: 560 }); // in ⌘K's place, attached to the address (ux7)
      };
      ctx.root.addEventListener('mousedown', e => { if (e.target.closest('[role=option]')) e.preventDefault(); }, { signal: ctx.signal }); // focus stays in the address
      // The box is a sheet over the page, far from the field in the DOM: Tab from the field goes to its Change button and
      // Shift+Tab comes back, as in the ⌘K box (07/d). Nothing is trapped.
      const changeBtn = () => ctx.root.querySelector('.bb-drop [data-act="engine"]');
      ctx.shell.address.on('keydown', e => { if (e.key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && changeBtn()) { e.preventDefault(); changeBtn().focus(); } });
      ctx.root.addEventListener('keydown', e => { if (e.key === 'Tab' && e.shiftKey && e.target === changeBtn()) { e.preventDefault(); ctx.shell.address.focus(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const opt = e.target.closest('[role=option]');
        if (opt) { const r = m.rows?.[+opt.dataset.i]; const q = TEXT63[ctx.state]; ctx.shell.address.restoreText(); ctx.close();
          if (r?.kind === 'hook') r.run(ctx, q); else if (r?.kind === 'url') ctx.shell.tabs.open({ title: r.label, url: r.label, site: null }); else ctx.shell.tabs.open({ title: `${q} · ${ctx.settings.explain('search.engine').label}`, url: OpusCommand.searchUrl(ctx, q), site: null }); return; }
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
        if (act === 'engine') return settingMenu(ctx, b, 'search.engine', { toast: it => `Searching with ${it.label} in ${pname(ctx)}` });
        if (act === 'close') return ctx.close();
        if (act === 'add') return ctx.go('63-bangs', { state: 'create' });
        if (act === 'cancel') return ctx.go('63-bangs', { state: 'shelf' });
        if (act === 'save-bang') { ctx.toast(`${m.bang ?? '!lin'} saved in ${pname(ctx)}`, { undo: () => ctx.toast('Bang removed') }); return ctx.go('63-bangs', { state: 'shelf' }); }
        ctx.toast({ unpin: 'Unpinned', edit: 'Edit the address below', repair: 'Type the new address' }[act] ?? 'Done');
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { const f = e.target.dataset.field; if (!f) return; m[f] = e.target.value; const sel = e.target.selectionStart; draw(); const i = ctx.root.querySelector(`[data-field="${f}"]`); i.focus(); i.setSelectionRange(sel, sel); }, { signal: ctx.signal });
      ctx.settings.on('search.engine', draw);
      return {
        setState(s) { m.filter = null; if (TEXT63[s]) ctx.shell.address.setText(TEXT63[s]); else ctx.shell.address.restoreText(); draw(); if (s === 'create') ctx.root.querySelector('input')?.focus(); },
        update: draw,
        onKey(c) {
          // The box never takes focus by itself; Tab reaches its Change button, Esc goes back to typing.
          if (c === 'Escape') { if (ctx.state === 'create') { ctx.go('63-bangs', { state: 'shelf' }); return true; } if (ctx.root.contains(document.activeElement) && ctx.state !== 'shelf') { ctx.shell.address.focus(); return true; } if (ctx.state !== 'shelf') { ctx.shell.address.restoreText(); ctx.close(); return true; } }
          return false;
        },
        unmount() { ctx.shell.address.restoreText(); },
      };
    },
  });

  // ════════ 70 · Reader mode ════════
  const S70 = [
    { id: 'reading', label: 'Reader mode · an article' }, { id: 'unavailable', label: 'Not available' }, { id: 'split', label: 'Split · original and Reader mode' },
    { id: 'anchored', label: 'A discussion, anchored' }, { id: 'away', label: 'Navigated away · nothing kept' }, { id: 'capture', label: 'Capture to a Project' },
  ];
  const DOCS = { wiki: { site: 'wikipedia', title: 'Octopus - Wikipedia', url: 'en.wikipedia.org/wiki/Octopus' }, hn: { site: 'hn', title: 'Local-first software: you own your data, in spite of the cloud', url: 'news.ycombinator.com/item?id=41022817' } };
  function lensBar(ctx, doc) {
    const ex = ctx.settings.explain('reading.appearance');
    return `<div class="bb-lens-bar"><span class="bb-lens-title">Reader mode ${meta(`· ${content(host(doc.url))} › ${content(doc.title)}`)}</span>
      <button type="button" class="bb-linebtn" data-act="colours" data-setting="reading.appearance" aria-haspopup="menu" aria-label="Reader mode colours">Reader mode colours: ${esc(ex.label)} ${meta(`· ${esc(ex.source)}`)}</button>
      ${ctx.root.getBoundingClientRect().width >= 1100 && ctx.state !== 'split' ? btn('split', 'Split', { quiet: true }) : ''}${inProject(ctx) ? btn('to-capture', 'Capture…', { quiet: true }) : ''}${btn('return', `Return to original ${kbd('esc')}`, { quiet: true })}</div>`;
  }
  // The table of contents reads the core-issued article (never writes into it): each entry is the anchor back to that section.
  function toc(region) {
    const hs = [...region.querySelectorAll('h2, h3')].slice(0, 12); if (!hs.length) return '';
    return `<nav class="bb-toc" aria-label="Sections"><ul>${hs.map((h, i) => `<li><button type="button" class="dk-link" data-act="toc" data-i="${i}">${esc(h.textContent)}</button></li>`).join('')}</ul></nav>`;
  }
  function render70(ctx, m) {
    const s = ctx.state, r = ctx.root; r.dataset.reading = ctx.settings.get('reading.appearance');
    if (s === 'capture') { r.innerHTML = captureDialog(ctx, { verb: 'Capture', item: DOCS.wiki.title }); return; }
    if (s === 'unavailable') { r.innerHTML = `<div class="bb-pop bb-pop-right" role="status"><p>Reader mode can’t open this page: it is a sign-in page.</p><p class="bb-actions">${btn('close', 'OK', { primary: true })}</p></div>`; place(ctx, r.firstElementChild, 'right'); return; }
    if (s === 'away') return fill(ctx, ctx.contentRegion('web-page', { tabId: activeTab(ctx)?.id }));
    const doc = s === 'anchored' ? DOCS.hn : DOCS.wiki;
    r.innerHTML = `<div class="bb-lens">${lensBar(ctx, doc)}<div class="bb-lens-body${s === 'split' ? ' bb-split' : ''}"></div></div>`;
    const body = r.querySelector('.bb-lens-body');
    const article = ctx.contentRegion('article', doc); article.classList.add('bb-article');
    if (s === 'split') {
      const wide = r.getBoundingClientRect().width >= 1100;
      if (!wide) { body.classList.remove('bb-split'); body.insertAdjacentHTML('beforeend', `<p class="bb-sub">Split needs a wider window. Showing Reader mode only.</p>`); }
      else { const orig = ctx.contentRegion('web-page', doc); orig.classList.add('bb-orig'); body.insertAdjacentHTML('beforeend', `<p class="bb-pane-label">Original ${meta(`· ${esc(pname(ctx))} › ${content(ctx.space.name)}`)}</p>`); body.append(orig); body.insertAdjacentHTML('beforeend', `<p class="bb-pane-label bb-pane-right">Reader mode ${meta(`· ${esc(pname(ctx))} › ${content(ctx.space.name)}`)}</p>`); }
    }
    const t = s === 'split' ? '' : toc(article);
    body.insertAdjacentHTML('beforeend', t); body.append(article);
  }
  Dunton.view({
    id: '70-lens', variant: V, name: 'Scope line', familiar: 'safari', states: S70, quietState: 'reading', taskState: 'reading', tab: 'current',
    slot: { default: 'page', unavailable: 'overlay', capture: 'dialog' }, settings: ['reading.appearance'], notOffered: { 'reading.offer': 'not the picked Reading view (70-lens.g offers it)' }, summonKeys: ['Control+Meta+R'], summonState: 'reading', keys: ['Escape', 'Control+Meta+R'],
    mount(ctx) {
      const m = {};
      const draw = () => render70(ctx, m);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act;
        if (act === 'colours') return settingMenu(ctx, b, 'reading.appearance', { toast: it => `Reader mode colours: ${it.label.toLowerCase()} in ${pname(ctx)}` });
        if (act === 'return' || act === 'close') return ctx.summoned ? ctx.close() : ctx.go('70-lens', { state: 'away' });
        if (act === 'split') return ctx.go('70-lens', { state: 'split' });
        if (act === 'to-capture') return ctx.go('70-lens', { state: 'capture' });
        if (act === 'cancel') return ctx.go('70-lens', { state: 'reading' });
        if (dlgPick(ctx, b)) return;

        if (act === 'capture') { ctx.toast(captureReceipt(ctx, 'Captured', pickedProject(ctx))); return ctx.go('70-lens', { state: 'reading' }); }
        if (act === 'toc') { const h = [...ctx.root.querySelectorAll('.bb-article h2, .bb-article h3')][+b.dataset.i]; h?.scrollIntoView({ block: 'start' }); ctx.announce(`${h?.textContent ?? 'Section'}. The same heading is in the original page.`); }
      }, { signal: ctx.signal });
      ctx.settings.on('reading.appearance', () => { ctx.root.dataset.reading = ctx.settings.get('reading.appearance'); });
      ctx.shell.address.onMove(() => { const el = ctx.root.querySelector('.bb-pop'); if (el) place(ctx, el, 'right'); });
      return {
        setState(s) { draw(); if (s === 'capture') ctx.root.querySelector('.bb-dlg-pick')?.focus(); else if (s === 'unavailable') ctx.root.querySelector('.dk-primary')?.focus(); else ctx.root.querySelector('.bb-lens-bar button, .bb-fill')?.focus(); },
        update: draw,
        onKey(c) {
          if (c === 'Escape') { if (ctx.state === 'capture') ctx.go('70-lens', { state: 'reading' }); else if (ctx.state === 'away') return false; else if (ctx.summoned) ctx.close(); else ctx.go('70-lens', { state: 'away' }); return true; }
          if (c === 'Control+Meta+R') { ctx.summoned ? ctx.close() : ctx.go('70-lens', { state: ctx.state === 'away' ? 'reading' : 'away' }); return true; }
          return false;
        },
      };
    },
  });

  // ── Frame hooks: one control each (measured with the frame). Downloads in the toolbar; the star and Reader mode at the address end. ──
  Dunton.frameHook({ view: '61-downloads', variant: V, hook: 'toolbar', render: () => `<button type="button" class="dk-iconbtn" aria-label="Downloads">${icon('download')}</button>`, onClick: (el, info) => info.go('04-browsing', { state: 'download' }) });
  Dunton.frameHook({ view: '62-library', variant: V, hook: 'address-end', render: () => `<button type="button" class="dk-iconbtn bb-hook-star" aria-label="Bookmark this page">★</button>`, onClick: (el, info) => info.go('62-library', { state: 'save' }) });
  Dunton.frameHook({ view: '70-lens', variant: V, hook: 'address-end', render: () => `<button type="button" class="dk-iconbtn" aria-label="Reader mode">${icon('ledger')}</button>`, onClick: (el, info) => info.go('70-lens', { state: 'reading' }) });
  // Palette commands: the Backstop part of Reach for the pages.
  Dunton.command({ id: 'bb-a-history', label: 'Show my history', need: ['history', 'what was I reading', 'pages I opened', 'find a page I visited', 'search history'], run: ctx => ctx.go('60-history', {}) });
  Dunton.command({ id: 'bb-a-downloads', label: 'Show my downloads', need: ['downloads', 'the file I downloaded', 'find a downloaded file', 'my downloads'], run: ctx => ctx.go('61-downloads', {}) });
  Dunton.command({ id: 'bb-a-bookmarks', label: 'Show my bookmarks', need: ['bookmarks', 'saved pages'], run: ctx => ctx.go('62-library', {}) });
  Dunton.command({ id: 'bb-a-reader', label: 'Reader mode', need: ['read this page', 'reader mode', 'plain text'], run: ctx => ctx.go('70-lens', { state: 'reading' }) });
  Dunton.command({ id: 'bb-a-bangs', label: 'Show my bangs', need: ['bangs', 'search shortcuts'], run: ctx => ctx.go('63-bangs', { state: 'shelf' }) });
})();
