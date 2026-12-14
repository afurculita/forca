// 11 Spaces and Profiles · B Passport (Fable), ported to the one prototype. Round 1: 11-spaces/b-passport.html.
// A sheet over the page (overlay, not modal): passports on the left (what each Profile holds), the chosen Profile's
// spaces on the right. Profile actions live on the right header's ⋯, space actions on each row's ⋯. Quiet state: closed.
(() => {
  const F = FableSpaces; const { esc, icon, mark, kbd, short } = DuntonKit;
  const ID = '11-spaces', L = 'b';
  const DIALOGS = ['create', 'retire', 'add-profile', 'remove-profile'];
  const STATES = [
    { id: 'closed', label: 'Closed · browsing' }, { id: 'sheet', label: 'Passport sheet' }, { id: 'create', label: 'New space' },
    { id: 'move-view', label: 'Move a View across Profiles' }, { id: 'layout', label: 'Layout for this space' }, { id: 'retire', label: 'Retire a space' },
    { id: 'managed', label: 'Managed Profile · locked' }, { id: 'unavailable', label: 'Profile unavailable' }, { id: 'one-profile', label: 'One Profile' },
    { id: 'rename', label: 'Rename inline' }, { id: 'add-profile', label: 'Add a Profile' }, { id: 'remove-profile', label: 'Remove a Profile' },
  ];

  function render(ctx, m) {
    const here = ctx.shell.spaces.current(); (m.lastOf ??= {})[ctx.profile.id] = here; const one = m.oneProfile;
    const pid = one ? 'studio' : (m.pid ?? ctx.profile.id); const p = F.profile(ctx, pid); const down = m.unavailable === pid; const list = F.spaces(ctx, m, pid);
    // Under 1000 px the sheet shows one pane (founder 2026-10-31 21:45): the spaces, or the Profiles. "‹ Profiles" over the
    // spaces and a Profile's own row lead between them; a Profile picked there shows its spaces, it does not switch yet.
    const narrow = !one && ctx.windowSize.width < 1000, pane = narrow ? (m.pane ?? 'spaces') : null;
    const passports = one || pane === 'spaces' ? '' : `<nav class="pp-left" aria-label="Profiles"><h2>${narrow ? 'Profiles' : 'Spaces and Profiles'}</h2><ul>${F.profiles(ctx, m).map(x => `<li><button type="button" class="pp-pass" aria-label="${esc(x.name)}" title="${x.id === ctx.profile.id || narrow ? `Spaces in ${esc(short(x))}` : `Switch to ${esc(short(x))}`}" aria-pressed="${x.id === pid}" data-pass="${esc(x.id)}">${mark(x, 20)}<span><b data-heft="content">${esc(short(x))}</b>${m.unavailable === x.id ? `<small data-text="meta">can't open now</small>` : x.managed ? '<small data-text="meta">managed</small>' : ''}</span></button></li>`).join('')}</ul>
      <button type="button" class="pp-add" data-act="add-profile">${icon('plus', 14)}New Profile or Sign-in…</button></nav>`;
    const rows = list.map(s => {
      const vs = F.viewsOf(ctx, s.id); const cur = s.id === here; const pj = s.project ? F.project(ctx, s.project) : null; const fx = cur ? ctx.settings.explain('layout.space') : null;
      // The space is the row's bold word; under it its Project (when it has one) and where it is. The Profile is the
      // pane's heading, so no row repeats it (ux6 S1.2: never three nouns, never "General / General").
      const meta = [pj ? `<span data-heft="content">${esc(pj.name)}</span>` : '', cur ? 'this window' : vs.length ? F.plural(vs.length, 'tab') : 'no open tabs', fx && fx.stored !== undefined ? `${esc(fx.label)} here` : ''].filter(Boolean).join(' · ');
      return `<li class="pp-row" data-sid="${esc(s.id)}" ${cur ? 'aria-current="true"' : ''} draggable="${!down}"><button type="button" class="pp-sp" aria-label="${esc(s.name)}" data-open="${esc(s.id)}" ${down ? 'disabled' : ''}>${m.renaming === s.id ? F.renameInput(ctx, m, s.id) : `<span class="pp-name" data-heft="content">${esc(s.name)}</span>`}<span class="pp-meta" data-text="meta">${meta}</span></button><button type="button" class="dk-iconbtn pp-more" aria-label="Actions for ${esc(s.name)}" aria-haspopup="menu" data-more="${esc(s.id)}" ${down ? 'disabled' : ''}>${icon('more', 16)}</button></li>`;
    }).join('');
    const spacesPane = pane === 'profiles' ? '' : `<section class="pp-right">${narrow ? `<button type="button" class="pp-back" data-act="profiles">${icon('back', 14)}Profiles</button>` : ''}<header><h2>${mark(p, 20)}<span>Spaces in <span data-heft="content">${esc(short(p))}</span></span></h2><button type="button" class="dk-iconbtn" aria-label="${esc(short(p))} actions" aria-haspopup="menu" data-prof="${esc(pid)}">${icon('more', 16)}</button></header>
        ${down ? F.unavailableNote(ctx, m, pid) : `<p class="pp-lede">${list.length === 1 ? 'Uses' : 'All use'} ${esc(short(p))}'s logins, extensions, history.${p.managed ? ' Halden Bank IT sets its extensions.' : ''}</p>`}
        <ul class="pp-rows" aria-label="Spaces in ${esc(p.name)}">${rows}</ul>
        <button type="button" class="pp-new" data-new="${esc(pid)}" ${down ? 'disabled' : ''}>${icon('plus', 14)}New space in ${esc(short(p))}</button></section>`;
    ctx.root.innerHTML = `<div class="pp" role="group" aria-label="Spaces and Profiles" tabindex="-1" ${one ? 'data-one' : ''}${pane ? ` data-pane="${pane}"` : ''}>${hereGroup(ctx)}${passports}${spacesPane}</div>`;
    place(ctx, narrow || one);
    const inp = ctx.root.querySelector('input.fs-rename'); if (inp) { inp.focus(); inp.select(); }
  }
  // UX build 8 (conflict 7): the sheet stays the space label's click, with a "This space" door on top, as the canvas
  // SpaceMenu: Set up this space… (only in a Project: the plain-space panel waits on kits) and Library (62-library).
  // Build 8 fix (Heft red): one quiet line, not a headed group of two described doors. In a Project it is the space's
  // menu ("This space: KYC flow" ▾ → Set up this space… · Library, each with its line of what it holds); in a plain
  // space Library is the only door, so it is the line itself.
  function hereGroup(ctx) {
    const door = ctx.project
      ? `<button type="button" class="pp-do" data-act="here" aria-haspopup="menu">${icon('gearbox', 16)}<span>This space: <span data-heft="content">${esc(ctx.space.name)}</span></span>${icon('chevron', 14)}</button>`
      : `<button type="button" class="pp-do" data-act="library">${icon('archive', 16)}<span>Library</span></button>`;
    return `<div class="pp-here">${door}</div>`;
  }
  const hereItems = ctx => [
    { label: 'Set up this space…', note: 'What it keeps: Knowledge and Files', act: 'setup' },
    { label: 'Library', note: `Everything you kept in ${short(ctx.profile)}`, act: 'library' },
  ];
  // A popover from the space caption (ux6 S1.5, fable-afternoon 4: it opened mid-page, far from its row): beside the
  // Sidebar column at the caption's row, under the plate in the other layouts (core/API.md § 5b). The frame keeps it placed.
  // Two panes take 520 px (a row's Project and "this window" fit); one pane (under 1000 px, or one Profile) 320.
  function place(ctx, onePane) { const box = ctx.root.querySelector('.pp'); if (box) ctx.shell.place(box, { from: 'caption', beside: true, width: onePane ? 320 : 520 }); }

  // The sheet's visible door (fix round): the Browser menu names it and its key.
  Dunton.frameHook({ view: ID, variant: L, hook: 'menu', menu: 'browser', items: () => [{ label: 'Spaces and Profiles', shortcut: '⇧⌘M', act: 'spaces-b' }],
    onPick: (_, info) => info.go(ID, { variant: L, state: 'sheet' }) });

  Dunton.view({
    id: ID, variant: L, name: 'Passport', familiar: 'chrome',
    slot: { default: 'overlay', create: 'dialog', retire: 'dialog', 'add-profile': 'dialog', 'remove-profile': 'dialog' },
    states: STATES, quietState: 'closed', taskState: 'sheet',
    settings: ['layout.profile', 'layout.space'],
    keys: ['Escape', 'Shift+Meta+M'], summonKeys: ['Shift+Meta+M'], summonState: 'sheet',
    mount(ctx) {
      const m = F.model(L);
      const goState = s => ctx.go(ID, { state: s });
      const draw = () => { if (DIALOGS.includes(ctx.state)) return; if (ctx.state === 'closed') { ctx.root.innerHTML = ''; return; } render(ctx, m); };
      const hooks = {
        refresh: draw,
        // Picking a space closes the sheet so the page you switched to is in view (ux3 FA5); ⌥-click keeps it open.
        open: (sid, keep = false) => { ctx.shell.spaces.activate(sid); m.pid = F.space(ctx, m, sid)?.profile ?? m.pid; if (keep) draw(); else ctx.close(); },
        rename: sid => { m.renaming = sid; draw(); },
        newSpace: pid => { m.creating = pid; m.returnTo = 'sheet'; goState('create'); },
        retire: sid => { m.retiring = sid; m.returnTo = 'sheet'; goState('retire'); },
        removeProfile: pid => { m.removing = pid; m.returnTo = 'sheet'; goState('remove-profile'); },
        link: (sid, pj) => { m.links[sid] = pj; draw(); },
        back: () => goState(m.returnTo ?? 'sheet'),
      };
      // A Profile's last space: where its window was this session, else where it was at quit, else its first space.
      const lastSpaceOf = pid => [m.lastOf?.[pid], ...(ctx.data.lastSession?.windows ?? []).map(w => w.space)]
        .find(sid => sid && F.space(ctx, m, sid)?.profile === pid) ?? F.spaces(ctx, m, pid)[0]?.id;
      const moreOf = sid => { const b = ctx.root.querySelector(`[data-more="${sid}"]`); b?.closest('.pp-row')?.querySelector('.pp-sp')?.focus(); return b; };
      // Focus starts where you are: the current space's row (never its "···"), so its actions are one Tab away.
      const focusStart = () => (ctx.root.querySelector('.pp-row[aria-current="true"] .pp-sp') ?? ctx.root.querySelector('.pp'))?.focus();
      F.wireRename(ctx, m, hooks);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.act === 'close') return ctx.close();
        // A summoned sheet closes first, so focus is back on the caption: the panel opened next returns there on Escape.
        // (A routed sheet stays: closing it would route and close the panel too.)
        const door = act => { if (ctx.summoned) ctx.close(); ctx.summon(...(act === 'setup' ? ['08-shape', 'space-setup'] : ['62-library'])); };
        if (b.dataset.act === 'library') return door('library');
        if (b.dataset.act === 'here') return F.openMenu(ctx, hereItems(ctx), { at: b, label: `This space: ${ctx.space.name}`, onPick: it => { setTimeout(() => door(it.act)); } }); // after the menu has closed and given focus back
        if (b.dataset.act === 'add-profile') return goState('add-profile');
        if (b.dataset.act === 'profiles') { m.pane = 'profiles'; draw(); ctx.root.querySelector('.pp-pass[aria-pressed="true"]')?.focus(); return; }
        if (b.dataset.pass && ctx.root.querySelector('.pp[data-pane]')) { m.pid = b.dataset.pass; m.pane = 'spaces'; draw(); (ctx.root.querySelector('.pp-row[aria-current="true"] .pp-sp') ?? ctx.root.querySelector('.pp-sp') ?? ctx.root.querySelector('.pp'))?.focus(); return; } // one pane: a Profile shows its spaces
        // A Profile click goes where it says (ux3 FA6): another Profile opens its last space; this Profile, or one that
        // can't open now, shows its spaces. Arrow keys only preview. The counts live in the Profile ⋯ (Sign-ins · N).
        if (b.dataset.pass) {
          const pid = b.dataset.pass, last = pid !== ctx.profile.id && m.unavailable !== pid ? lastSpaceOf(pid) : null;
          if (last) return hooks.open(last, e.altKey);
          m.pid = pid; draw(); ctx.root.querySelector(`[data-pass="${m.pid}"]`)?.focus(); return;
        }
        if (b.dataset.prof) return F.profileMenu(ctx, m, b.dataset.prof, b, hooks);
        if (b.dataset.more) return F.spaceMenu(ctx, m, b.dataset.more, b, hooks);
        if (b.dataset.new) return hooks.newSpace(b.dataset.new);
        if (b.hasAttribute('data-retry')) { m.unavailable = null; return draw(); }
        if (b.dataset.open && !e.target.closest('input')) return hooks.open(b.dataset.open, e.altKey);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dblclick', e => { const r = e.target.closest('.pp-row'); if (r) hooks.rename(r.dataset.sid); }, { signal: ctx.signal });
      ctx.root.addEventListener('contextmenu', e => { const r = e.target.closest('.pp-row'); if (!r) return; e.preventDefault(); F.spaceMenu(ctx, m, r.dataset.sid, moreOf(r.dataset.sid) ?? r, hooks); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (F.rowKeys(ctx, m, e, hooks)) return e.preventDefault();
        const pass = e.target.closest('.pp-pass');
        if (pass && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); const all = [...ctx.root.querySelectorAll('.pp-pass')]; const i = all.indexOf(pass); const n = all[Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) { m.pid = n.dataset.pass; draw(); ctx.root.querySelector(`[data-pass="${m.pid}"]`)?.focus(); } return; }
        const onePane = ctx.root.querySelector('.pp[data-pane]'); // under 1000 px the arrows lead between the two panes
        if (onePane && e.key === 'ArrowRight' && e.target.closest('.pp-left')) { e.preventDefault(); m.pane = 'spaces'; draw(); focusStart(); return; }
        if (onePane && e.key === 'ArrowLeft' && e.target.closest('.pp-right') && !e.target.matches('input')) { e.preventDefault(); m.pane = 'profiles'; draw(); ctx.root.querySelector('.pp-pass[aria-pressed="true"]')?.focus(); return; }
        if (e.key === 'ArrowRight' && e.target.closest('.pp-left')) { e.preventDefault(); (ctx.root.querySelector('.pp-row[aria-current="true"] .pp-sp') ?? ctx.root.querySelector('.pp-sp'))?.focus(); }
        if (e.key === 'ArrowLeft' && e.target.closest('.pp-right') && !e.target.matches('input')) { e.preventDefault(); ctx.root.querySelector('.pp-pass[aria-pressed="true"]')?.focus(); }
      }, { signal: ctx.signal });
      let drag = null;
      ctx.root.addEventListener('dragstart', e => { const r = e.target.closest('.pp-row'); if (!r) return; drag = r.dataset.sid; r.dataset.dragging = ''; }, { signal: ctx.signal });
      ctx.root.addEventListener('dragover', e => { const r = e.target.closest('.pp-row'); ctx.root.querySelectorAll('[data-over]').forEach(x => delete x.dataset.over); if (!r || !drag || r.dataset.sid === drag) return; e.preventDefault(); const rc = r.getBoundingClientRect(); r.dataset.over = e.clientY < rc.top + rc.height / 2 ? 'before' : 'after'; }, { signal: ctx.signal });
      ctx.root.addEventListener('drop', e => { const r = e.target.closest('.pp-row'); if (!r || !drag) return; e.preventDefault(); const s = F.space(ctx, m, drag); const ids = F.spaces(ctx, m, s.profile).map(x => x.id).filter(x => x !== drag); let j = ids.indexOf(r.dataset.sid); if (r.dataset.over === 'after') j += 1; ids.splice(j, 0, drag); m.order[s.profile] = ids; drag = null; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('dragend', () => { drag = null; draw(); }, { signal: ctx.signal });
      ctx.settings.on('layout', draw);
      return {
        setState(s) {
          F.closeMenu();
          if (DIALOGS.includes(s)) { let arg = { create: m.creating ?? 'studio', retire: m.retiring ?? 'studio-runtime', 'remove-profile': m.removing ?? 'personal' }[s] ?? null; if (s === 'retire' && !F.space(ctx, m, arg)) m.retiring = arg = F.spaces(ctx, m)[0]?.id; return F.dialog(ctx, m, s, arg, hooks); }
          m.oneProfile = s === 'one-profile'; m.pane = null; m.unavailable = s === 'unavailable' ? 'personal' : null;
          if (s === 'unavailable') m.pid = 'personal'; else if (s === 'managed') m.pid = 'halden'; else if (s === 'sheet' && m.returnTo !== 'sheet') m.pid = m.pid ?? ctx.profile.id;
          if (s === 'rename') m.renaming = 'studio-runtime'; else m.renaming = null;
          draw();
          if (s !== 'closed' && !ctx.root.contains(document.activeElement)) focusStart(); // focus moves into the sheet however it opened
          const cur = ctx.shell.spaces.current();
          setTimeout(() => { if (ctx.state !== s) return;
          if (s === 'managed') F.profileMenu(ctx, m, 'halden', ctx.root.querySelector('[data-prof]'), hooks);
          if (s === 'layout') F.spaceMenu(ctx, m, cur, moreOf(cur), hooks);
          if (s === 'move-view') { const t = ctx.shell.tabs.list()[1] ?? ctx.shell.tabs.list()[0]; if (t) F.moveMenu(ctx, m, cur, moreOf(cur), hooks, t.id); } }, 30);
        },
        update: draw,
        onKey(c) {
          if (c === 'Shift+Meta+M') { if (ctx.state === 'closed') goState('sheet'); else focusStart(); return true; }
          if (c === 'Escape') { if (m.renaming) return false; if (ctx.state === 'closed') return false; ctx.close(); return true; }
          return false;
        },
        unmount() { F.closeMenu(); },
      };
    },
  });
})();
