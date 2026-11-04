// Fable · shared helpers for the 11-spaces ports (a Shelf, b Passport, c Floor plan). Public API only (core/API.md).
// One model per letter survives slot changes (a dialog state remounts the view): renames, order, retired and
// created spaces, the "unavailable" and "one Profile" review fixtures. Menus and dialogs are shared so the three
// variants say the same words for the same facts: what a Profile holds, what a space uses, what crosses.
(() => {
  const { esc, icon, mark, kbd, short } = DuntonKit;
  const models = {};
  const fresh = () => ({ names: {}, links: {}, order: {}, retired: new Set(), created: [], unavailable: null, oneProfile: false, renaming: null, creating: null, retiring: null, removing: null, returnTo: null });
  const model = letter => (models[letter] ??= fresh());
  const reset = letter => Object.assign(model(letter), fresh());

  // The one open menu these helpers made; a state change closes it so no menu outlives its anchor.
  let lastMenu = null;
  const openMenu = (ctx, items, o) => (lastMenu = ctx.openMenu(items, o));
  const closeMenu = () => { try { lastMenu?.close?.(); } catch (e) { /* already closed */ } lastMenu = null; };
  const profiles = (ctx, m) => ctx.data.profiles.filter(p => !m.oneProfile || p.id === 'studio');
  function spaces(ctx, m, pid) {
    const live = [...ctx.shell.spaces.list(), ...m.created.filter(c => !ctx.shell.spaces.list().some(s => s.id === c.id))]
      .filter(s => !m.retired.has(s.id) && (!pid || s.profile === pid) && (!m.oneProfile || s.profile === 'studio'))
      .map(s => ({ ...s, name: m.names[s.id] ?? s.name, project: s.id in m.links ? m.links[s.id] : s.project }));
    if (!pid) return live;
    const order = m.order[pid]; if (!order) return live;
    return live.sort((a, b) => (order.indexOf(a.id) < 0 ? 99 : order.indexOf(a.id)) - (order.indexOf(b.id) < 0 ? 99 : order.indexOf(b.id)));
  }
  const space = (ctx, m, sid) => spaces(ctx, m).find(s => s.id === sid);
  const profile = (ctx, pid) => ctx.data.profiles.find(p => p.id === pid);
  const project = (ctx, pid) => ctx.data.projects.find(p => p.id === pid);
  const viewsOf = (ctx, sid) => (sid === ctx.shell.spaces.current() ? ctx.shell.tabs.list().map(t => ({ title: t.title, url: t.url, site: t.site, id: t.id })) : (ctx.data.views[sid] ?? []));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const host = url => String(url ?? '').replace(/^https?:\/\//, '').split('/')[0];
  // The browser knows a sign-in for an origin when the Profile's saved logins name that site (kit/data.js signIns).
  const signedIn = (ctx, pid, site) => { const name = ctx.data.sites[site]?.name?.toLowerCase() ?? ''; return !!name && (profile(ctx, pid).signIns ?? []).some(s => s.toLowerCase().includes(name.split(' ')[0])); };

  function reorder(ctx, m, sid, dir) {
    const s = space(ctx, m, sid); if (!s) return false;
    const ids = spaces(ctx, m, s.profile).map(x => x.id); const i = ids.indexOf(sid); const j = i + dir;
    if (j < 0 || j >= ids.length) return false;
    ids.splice(i, 1); ids.splice(j, 0, sid); m.order[s.profile] = ids; return true;
  }

  // Layout rows for a Profile or a space: the heading shows stored › inherited › effective honestly.
  function layoutItems(ctx, rowId, who) {
    const ex = ctx.settings.explain(rowId);
    const items = [{ heading: `Layout: ${ex.text}` }];
    if (rowId === 'layout.profile') { const sp = ctx.settings.explain('layout.space'); if (sp.stored !== undefined) items.push({ heading: `${ctx.space.name} keeps its own: ${sp.text}` }); }
    for (const o of ctx.settings.values('layout')) items.push({ label: o.label, role: 'menuitemradio', checked: ex.value === o.value, layout: o.value, setting: rowId, row: rowId, who });
    if (ex.stored !== undefined) items.push({ label: rowId === 'layout.profile' ? 'Same as everywhere' : `Same as ${short(ctx.profile)}`, role: 'menuitemradio', checked: false, layoutReset: true, row: rowId, setting: rowId });
    return items;
  }
  function pickLayout(ctx, it) {
    if (it.layoutReset) { ctx.settings.reset('layout', { scope: it.row === 'layout.profile' ? 'profile' : 'space' }); ctx.toast(`${it.row === 'layout.profile' ? short(ctx.profile) : ctx.space.name} follows the shared layout again`); return true; }
    if (it.row) { ctx.settings.set(it.row, it.layout, { toast: `${ctx.settings.labelOf('layout', it.layout)} ${it.row === 'layout.profile' ? 'for ' + short(ctx.profile) : 'in ' + ctx.space.name}` }); return true; }
    return false;
  }

  // Profile menu: what it holds, a new space, its frame, remove. Managed Profiles say who manages them.
  function profileMenu(ctx, m, pid, at, hooks) {
    const p = profile(ctx, pid); const h = { signIns: p.signIns ?? [], extensions: p.extensions ?? [] };
    const items = [{ heading: `${p.name} · ${p.account}` },
      { label: `Sign-ins · ${h.signIns.length}`, act: 'signins' },
      p.managed ? { heading: 'Extensions locked · Halden Bank IT' } : { label: `Extensions · ${h.extensions.length}`, act: 'ext' },
      { label: `New space in ${short(p)}`, act: 'new' }, 'separator',
      ...layoutItems(ctx, 'layout.profile', pid), 'separator',
      p.managed ? { heading: 'Managed by Halden Bank IT · cannot be removed here' } : { label: 'Remove Profile…', act: 'remove' }];
    return openMenu(ctx, items, { at, label: p.name, onPick(it) {
      if (pickLayout(ctx, it)) return;
      if (it.act === 'signins') return listMenu(ctx, at, `Sign-ins in ${short(p)} · all its spaces`, h.signIns, p.managed ? "Signing out goes through Halden's SSO" : 'Sign out of all', () => ctx.toast(`Signed out of every ${short(p)} space`));
      if (it.act === 'ext') return listMenu(ctx, at, `Extensions in ${short(p)} · on in all its spaces`, h.extensions, 'Add an extension', () => ctx.toast('Extensions are added in Settings', {}));
      if (it.act === 'new') return hooks.newSpace(pid);
      if (it.act === 'remove') return hooks.removeProfile(pid);
    } });
  }
  function listMenu(ctx, at, heading, rows, action, onAction) {
    const items = [{ heading }, ...rows.map(r => ({ heading: r })), 'separator', { label: action, act: 'go' }];
    setTimeout(() => openMenu(ctx, items, { at, label: heading, onPick: it => { if (it.act === 'go') onAction(); } }), 0);
  }

  // Space menu (synthesis §4, #3): Open · Rename · Project · Move a View · frame rows · Retire. An ellipsis never retires.
  function spaceMenu(ctx, m, sid, at, hooks) {
    const s = space(ctx, m, sid); const here = sid === ctx.shell.spaces.current(); const p = profile(ctx, s.profile);
    const items = [{ heading: `${s.name} · ${short(p)}` },
      { label: here ? 'This window' : 'Open in its window', act: 'open', shortcut: '↵' },
      { label: 'Rename', act: 'rename', shortcut: 'R' },
      { label: s.project ? 'Change Project…' : 'Link to a Project…', act: 'link' }, // UX build 4: Projects are never hidden, so a space's own Project is always named
      { label: here ? 'Move a tab out…' : 'Move a tab out… (open the space first)', act: 'move' }, 'separator'];
    if (here) items.push(...layoutItems(ctx, 'layout.space', sid), 'separator'); else items.push({ heading: 'Layout: set from inside the space' });
    // AI for this one space, from here, without switching to it first (R-ux6-S2-5, opus-control 3.7). Only while an AI
    // master is on: with AI off everywhere there is nothing to allow.
    const where = { space: sid, profile: s.profile, project: s.project ?? null };
    if (ctx.settings.get('ai.answers') || ctx.settings.get('ai.acts')) {
      const off = ctx.settings.get('ai.space', { where }) === 'off';
      items.push({ heading: `AI in ${s.name}` }, { label: 'Allowed', role: 'menuitemradio', checked: !off, aiSpace: 'inherit' }, { label: 'Off', role: 'menuitemradio', checked: off, aiSpace: 'off' }, 'separator');
    }
    items.push({ label: 'Retire space…', act: 'retire', shortcut: '⌫' });
    return openMenu(ctx, items, { at, label: `${s.name} actions`, onPick(it) {
      if (pickLayout(ctx, it)) return;
      if (it.aiSpace) { ctx.settings.set('ai.space', it.aiSpace === 'off' ? 'off' : undefined, { where, toast: it.aiSpace === 'off' ? `AI is off in ${s.name}` : `AI is allowed in ${s.name} again` }); return hooks.refresh?.(); }
      if (it.act === 'open') return hooks.open(sid);
      if (it.act === 'rename') return hooks.rename(sid);
      if (it.act === 'link') return linkMenu(ctx, m, sid, at, hooks);
      if (it.act === 'move') return here ? moveMenu(ctx, m, sid, at, hooks) : ctx.toast(`Open ${s.name} first, then move a tab out of it`);
      if (it.act === 'retire') return hooks.retire(sid);
    } });
  }
  function linkMenu(ctx, m, sid, at, hooks) {
    const s = space(ctx, m, sid); const p = profile(ctx, s.profile);
    const items = [{ heading: `Links from that Project open in ${s.name}` },
      ...ctx.data.projects.filter(x => !x.archived).map(x => ({ label: x.defaultSpace && x.defaultSpace !== sid ? `${x.name} · now opens in ${space(ctx, m, x.defaultSpace)?.name ?? 'another space'}` : x.name, role: 'menuitemradio', checked: s.project === x.id, pj: x.id })),
      'separator', { heading: `A Project is work, not an identity: it never gets ${short(p)}'s saved logins` }];
    setTimeout(() => openMenu(ctx, items, { at, label: 'Link to a Project', onPick(it) { if (it.pj) { hooks.link(sid, it.pj); ctx.toast(`${project(ctx, it.pj).name} opens in ${s.name} from now on`, { undo: () => hooks.link(sid, s.project ?? null) }); } } }), 0);
  }
  // Move a View: pick the View, then the destination. The consequence is on the destination line, before the pick.
  function moveMenu(ctx, m, sid, at, hooks, tabId) {
    const tabs = ctx.shell.tabs.list();
    if (!tabId) {
      if (!tabs.length) return ctx.toast('Nothing open in this space');
      return setTimeout(() => openMenu(ctx, [{ heading: 'Which tab?' }, ...tabs.map(t => ({ label: t.title, tab: t.id }))], { at, label: 'Move a tab', onPick: it => { if (it.tab) moveMenu(ctx, m, sid, at, hooks, it.tab); } }), 0);
    }
    const t = tabs.find(x => x.id === tabId); const from = space(ctx, m, sid); const origin = host(t.url);
    const items = [{ heading: `Move “${t.title}” to` }];
    for (const p of profiles(ctx, m)) {
      const same = p.id === from.profile; const down = m.unavailable === p.id;
      const list = spaces(ctx, m, p.id).filter(x => x.id !== sid); if (!list.length) continue;
      items.push({ heading: `${p.name}${down ? " · can't open now" : ''}` });
      for (const x of list) items.push({ label: `${x.name} · ${down ? 'try again later' : same ? 'same Profile, stays signed in' : signedIn(ctx, p.id, t.site) ? `reopens as ${short(p)}'s own ${origin} account` : `no sign-in for ${origin}, reopens signed out`}`, to: x.id });
    }
    setTimeout(() => openMenu(ctx, items, { at, label: 'Move to', onPick(it) {
      if (!it.to || m.unavailable === space(ctx, m, it.to).profile) return;
      const to = space(ctx, m, it.to); const cross = to.profile !== from.profile;
      ctx.shell.tabs.close(t.id);
      ctx.shell.spaces.activate(to.id);
      const newId = ctx.shell.tabs.open({ title: t.title, url: t.url, site: t.site });
      ctx.toast(`Moved to ${to.name} · ${short(profile(ctx, to.profile))}${cross ? '. Reopened without ' + short(profile(ctx, from.profile)) + "'s sign-in." : ''}`, {
        undo: () => { ctx.shell.tabs.close(newId); ctx.shell.spaces.activate(from.id); ctx.shell.tabs.open({ title: t.title, url: t.url, site: t.site }); } });
      hooks.refresh?.();
    } }), 0);
  }

  // Dialogs (the frame paints the box): create a space, retire a space, add a Profile, remove a Profile.
  function dialog(ctx, m, kind, arg, hooks) {
    const back = () => hooks.back();
    let html = '';
    if (kind === 'create') {
      const p = profile(ctx, arg); const n = spaces(ctx, m, arg).length;
      html = `<h2>${mark(p, 20)} New space in ${esc(short(p))}</h2>
        <label for="fs-name">Name</label><input id="fs-name" type="text" autocomplete="off" placeholder="Q4 pricing page">
        <p>It uses ${esc(short(p))}'s ${plural((p.signIns ?? []).length, 'saved login')} and ${plural((p.extensions ?? []).length, 'extension')} as they are. Nothing to set up. It shares history with ${esc(short(p))}'s other ${plural(n, 'space')}.</p>
        <div class="fs-acts"><button type="button" class="dk-btn dk-quiet" data-act="back">Not now ${kbd('esc')}</button><button type="button" class="dk-btn dk-primary" data-act="create">Create space ${kbd('↵')}</button></div>`;
    } else if (kind === 'retire') {
      const s = space(ctx, m, arg); const p = profile(ctx, s.profile); const vs = viewsOf(ctx, s.id); const pj = s.project ? project(ctx, s.project) : null;
      html = `<h2>Retire “<span data-heft="content">${esc(s.name)}</span>”?</h2>
        <p>${vs.length ? `Its ${plural(vs.length, 'open tab')} close; their pages stay in ${esc(short(p))}'s history.` : 'It has no open tabs.'} Sign-ins and extensions stay in ${esc(short(p))}: a space never owned them.${pj ? ` <span data-heft="content">${esc(pj.name)}</span> keeps its ${pj.counts.sources} sources; it just has no space until you link one.` : ''}</p>
        <div class="fs-acts"><button type="button" class="dk-btn dk-quiet" data-act="back">Keep space ${kbd('esc')}</button><button type="button" class="dk-btn dk-destructive fs-danger" data-act="retire">Retire space</button></div>`;
    } else if (kind === 'add-profile') {
      html = `<h2>Add</h2>
        <p>What do you need?</p>
        <div class="fs-choices"><button type="button" class="dk-btn" data-act="add-profile">Keep work and personal separate</button><span data-text="meta">makes a Profile: its own sign-ins, extensions and history</span>
        <button type="button" class="dk-btn" data-act="add-signin">Use another account on a website</button><span data-text="meta">makes a Sign-in under ${esc(short(ctx.profile))}, like Admin or Client A</span></div>
        <div class="fs-acts"><button type="button" class="dk-btn dk-quiet" data-act="back">Not now ${kbd('esc')}</button></div>`;
    } else if (kind === 'remove-profile') {
      const p = profile(ctx, arg); const list = spaces(ctx, m, arg);
      html = `<h2>${mark(p, 20)} Remove ${esc(short(p))}?</h2>
        <p>Gone for good: ${plural((p.signIns ?? []).length, 'saved login')}, ${plural((p.extensions ?? []).length, 'extension')}, cookies and history. Its ${plural(list.length, 'space')} close. Projects keep their records. Other Profiles are not touched.</p>
        <div class="fs-acts"><button type="button" class="dk-btn dk-quiet" data-act="back">Keep Profile ${kbd('esc')}</button><button type="button" class="dk-btn dk-destructive fs-danger" data-act="remove-profile">Remove ${esc(short(p))}</button></div>`;
    }
    ctx.root.innerHTML = `<div class="fs-dialog" role="group">${html}</div>`;
    const input = ctx.root.querySelector('input'); (input ?? ctx.root.querySelector('.dk-primary, .fs-danger'))?.focus();
    const act = a => {
      if (a === 'back') return back();
      if (a === 'create') { const name = input.value.trim() || 'New space'; const p = profile(ctx, arg); const id = ctx.shell.spaces.create({ project: null, profile: arg, name }) ?? `${arg}-${name.toLowerCase().replace(/\W+/g, '-')}`; if (!ctx.shell.spaces.list().some(s => s.id === id)) m.created.push({ id, name, profile: arg, project: null }); m.names[id] = name; hooks.back(); ctx.toast(`${name} · ${short(p)} created`, { undo: () => { m.retired.add(id); hooks.refresh?.(); } }); return; }
      if (a === 'retire') { const s = space(ctx, m, arg); m.retired.add(arg); if (ctx.shell.spaces.current() === arg) { const next = spaces(ctx, m, s.profile)[0] ?? spaces(ctx, m)[0]; if (next) ctx.shell.spaces.activate(next.id); } hooks.back(); ctx.toast(`${s.name} retired · ${short(profile(ctx, s.profile))} kept its sign-ins and history`, { undo: () => { m.retired.delete(arg); hooks.refresh?.(); } }); return; }
      if (a === 'add-profile') { hooks.back(); ctx.toast('Profiles are made in Settings › Profiles'); return; }
      if (a === 'add-signin') { hooks.back(); ctx.toast(`Sign-ins are added under ${short(ctx.profile)} in Settings › Profiles`); return; }
      if (a === 'remove-profile') { hooks.back(); ctx.toast(`Removing ${short(profile(ctx, arg))} needs Settings › Profiles. Nothing was removed.`); return; }
    };
    ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act(b.dataset.act); }, { signal: ctx.signal });
    ctx.root.addEventListener('keydown', e => { if (input && e.key === 'Enter' && e.target === input) { e.preventDefault(); act(kind); } }, { signal: ctx.signal });
  }

  // Keys inside a list of space rows: ↑↓ move, ⌥↑↓ reorder, R rename, N new, ⌫ retire (Enter is the button's own click).
  function rowKeys(ctx, m, e, hooks) {
    const row = e.target.closest('[data-sid]'); if (!row || e.target.matches('input')) return false;
    const sid = row.dataset.sid; const all = [...ctx.root.querySelectorAll('[data-sid] > button:first-of-type, button[data-sid]')]; const i = all.findIndex(b => b === e.target || row.contains(b));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const d = e.key === 'ArrowDown' ? 1 : -1; if (e.altKey) { if (reorder(ctx, m, sid, d)) { hooks.refresh(); ctx.root.querySelector(`[data-sid="${sid}"] button, button[data-sid="${sid}"]`)?.focus(); } } else all[Math.max(0, Math.min(all.length - 1, i + d))]?.focus(); return true; }
    if (e.key === 'r' || e.key === 'R') { hooks.rename(sid); return true; }
    if (e.key === 'n' || e.key === 'N') { hooks.newSpace(space(ctx, m, sid).profile); return true; }
    if (e.key === 'Backspace' || e.key === 'Delete') { hooks.retire(sid); return true; }
    return false;
  }
  const renameInput = (ctx, m, sid, hooks) => `<input class="fs-rename" type="text" value="${esc(space(ctx, m, sid).name)}" aria-label="Rename space" data-rename="${esc(sid)}">`;
  function wireRename(ctx, m, hooks) {
    ctx.root.addEventListener('keydown', e => { const inp = e.target.closest('input.fs-rename'); if (!inp) return; if (e.key === 'Enter') { e.preventDefault(); commit(inp); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); m.renaming = null; hooks.refresh(); } }, { signal: ctx.signal });
    ctx.root.addEventListener('focusout', e => { const inp = e.target; if (inp.matches?.('input.fs-rename')) setTimeout(() => { if (m.renaming === inp.dataset.rename && ctx.root.contains(inp)) commit(inp); }, 0); }, { signal: ctx.signal });
    const commit = inp => { const v = inp.value.trim(); if (v) m.names[inp.dataset.rename] = v; const sid = inp.dataset.rename; m.renaming = null; hooks.refresh(); ctx.root.querySelector(`[data-sid="${sid}"] button, button[data-sid="${sid}"]`)?.focus(); };
  }
  const unavailableNote = (ctx, m, pid) => `<p class="fs-note" role="status">${esc(short(profile(ctx, pid)))} can't open now: another Dunton holds its storage. Nothing is lost. <button type="button" class="dk-link" data-retry>Try again</button></p>`;

  window.FableSpaces = { model, reset, openMenu, closeMenu, profiles, spaces, space, profile, project, viewsOf, plural, host, reorder, layoutItems, pickLayout, profileMenu, spaceMenu, linkMenu, moveMenu, dialog, rowKeys, renameInput, wireRename, unavailableNote };
})();
