// 11 Spaces and Profiles · A Shelf (Fable), ported to the one prototype. Round 1: 11-spaces/a-shelf.html.
// The shelf is a side panel: spaces grouped under their Profiles, the Profile is a button (what it holds, its frame),
// each space has a ⋯ (rename, move a View, its frame, retire). Manage mode adds the handles, "New space" and "Add a Profile".
(() => {
  const F = FableSpaces; const { esc, icon, mark, kbd, short } = DuntonKit;
  const ID = '11-spaces', L = 'a';
  const DIALOGS = ['create', 'retire', 'add-profile', 'remove-profile'];
  const MANAGE = ['manage', 'rename'];
  const STATES = [
    { id: 'spaces', label: 'Shelf · browsing' }, { id: 'manage', label: 'Manage' }, { id: 'create', label: 'New space' },
    { id: 'move-view', label: 'Move a View across Profiles' }, { id: 'frame', label: 'Frame for this space' }, { id: 'retire', label: 'Retire a space' },
    { id: 'managed', label: 'Managed Profile · locked' }, { id: 'unavailable', label: 'Profile unavailable' }, { id: 'one-profile', label: 'One Profile' },
    { id: 'rename', label: 'Rename inline' }, { id: 'add-profile', label: 'Add a Profile' }, { id: 'remove-profile', label: 'Remove a Profile' },
  ];

  function render(ctx, m, manage) {
    const here = ctx.shell.spaces.current(); const projects = F.showProjects(ctx); const one = m.oneProfile;
    let groups = '';
    for (const p of F.profiles(ctx, m)) {
      const down = m.unavailable === p.id;
      groups += `<li class="sh-grp">${one ? '' : `<button type="button" class="sh-prof" aria-label="${esc(p.name)}" aria-haspopup="menu" data-prof="${esc(p.id)}">${mark(p, 16)}<b data-heft="content">${esc(short(p))}</b>${p.managed ? `<span data-text="meta">managed</span>` : ''}${icon('chevron', 14)}</button>`}
        ${down ? F.unavailableNote(ctx, m, p.id) : ''}
        <ul class="sh-rows" aria-label="Spaces in ${esc(p.name)}">${F.spaces(ctx, m, p.id).map(s => row(ctx, m, s, here, projects, down, manage)).join('')}
</ul></li>`;
    }
    ctx.root.innerHTML = `<div class="sh">
      <header class="sh-head"><h2>Spaces</h2><button type="button" class="dk-btn dk-quiet" data-act="manage" aria-pressed="${manage}">${manage ? `Done ${kbd('esc')}` : `Manage ${kbd('⌘⇧M')}`}</button></header>
      <ul class="sh-list">${groups}</ul>
      ${manage ? `<button type="button" class="sh-new sh-addprof" data-act="add-profile">${icon('plus', 14)}Add a Profile or Sign-in</button>` : ''}
    </div>`;
    const inp = ctx.root.querySelector('input.fs-rename'); if (inp) { inp.focus(); inp.select(); }
  }
  function row(ctx, m, s, here, projects, down, manage) {
    const vs = F.viewsOf(ctx, s.id); const cur = s.id === here; const pj = projects && s.project ? F.project(ctx, s.project) : null;
    const fx = cur ? ctx.settings.explain('frame.space') : null;
    const meta = [pj ? `<span data-heft="content">${esc(pj.name)}</span>` : (s.project && !projects ? '' : 'General'), cur ? 'this window' : vs.length ? F.plural(vs.length, 'View') : 'closed', fx && fx.stored !== undefined ? `${esc(fx.label)} here` : ''].filter(Boolean).join(' · ');
    return `<li class="sh-row" data-sid="${esc(s.id)}" ${cur ? 'aria-current="true"' : ''} ${manage && !down ? 'draggable="true"' : ''}>
      ${manage ? `<span class="sh-grip" aria-hidden="true">${icon('gearbox', 12)}</span>` : ''}
      <button type="button" class="sh-sp" aria-label="${esc(s.name)}" data-open="${esc(s.id)}" ${down ? 'disabled' : ''}>${m.renaming === s.id ? F.renameInput(ctx, m, s.id) : `<span class="sh-name" data-heft="content">${esc(s.name)}</span>`}<span class="sh-meta" data-text="meta">${meta}</span></button>
      <button type="button" class="dk-iconbtn sh-more" aria-label="Actions for ${esc(s.name)}" aria-haspopup="menu" data-more="${esc(s.id)}" ${down ? 'disabled' : ''}>${icon('more', 16)}</button></li>`;
  }

  Dunton.view({
    id: ID, variant: L, name: 'Shelf', familiar: 'arc',
    slot: { default: 'side-panel', create: 'dialog', retire: 'dialog', 'add-profile': 'dialog', 'remove-profile': 'dialog' },
    states: STATES, quietState: 'spaces', taskState: 'manage',
    settings: ['frame.profile', 'frame.space'],
    keys: ['Escape', 'Shift+Meta+M'], summonKeys: ['Shift+Meta+M'], summonState: 'spaces',
    mount(ctx) {
      const m = F.model(L);
      const manage = () => MANAGE.includes(ctx.state);
      const draw = () => { if (!DIALOGS.includes(ctx.state)) render(ctx, m, manage()); };
      const goState = s => ctx.go(ID, { state: s });
      const hooks = {
        refresh: draw,
        open: sid => { ctx.shell.spaces.activate(sid); },
        rename: sid => { m.renaming = sid; draw(); },
        newSpace: pid => { m.creating = pid; m.returnTo = manage() ? 'manage' : 'spaces'; goState('create'); },
        retire: sid => { m.retiring = sid; m.returnTo = manage() ? 'manage' : 'spaces'; goState('retire'); },
        removeProfile: pid => { m.removing = pid; m.returnTo = manage() ? 'manage' : 'spaces'; goState('remove-profile'); },
        link: (sid, pj) => { m.links[sid] = pj; draw(); },
        back: () => goState(m.returnTo ?? 'spaces'),
      };
      const moreOf = sid => { const b = ctx.root.querySelector(`[data-more="${sid}"]`); b?.closest('.sh-row')?.querySelector('.sh-sp')?.focus(); return b; };
      F.wireRename(ctx, m, hooks);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.act === 'manage') return goState(manage() ? 'spaces' : 'manage');
        if (b.dataset.act === 'add-profile') { m.returnTo = 'manage'; return goState('add-profile'); }
        if (b.dataset.prof) return F.profileMenu(ctx, m, b.dataset.prof, b, hooks);
        if (b.dataset.more) return F.spaceMenu(ctx, m, b.dataset.more, b, hooks);
        if (b.dataset.new) return hooks.newSpace(b.dataset.new);
        if (b.hasAttribute('data-retry')) { m.unavailable = null; return draw(); }
        if (b.dataset.open && !e.target.closest('input')) return hooks.open(b.dataset.open);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dblclick', e => { const r = e.target.closest('.sh-row'); if (r && manage()) hooks.rename(r.dataset.sid); }, { signal: ctx.signal });
      ctx.root.addEventListener('contextmenu', e => { const r = e.target.closest('.sh-row'); if (!r) return; e.preventDefault(); F.spaceMenu(ctx, m, r.dataset.sid, moreOf(r.dataset.sid) ?? r, hooks); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { if (F.rowKeys(ctx, m, e, hooks)) e.preventDefault(); }, { signal: ctx.signal });
      // Drag to reorder inside one Profile (manage mode). Across Profiles the drop is refused: a space stays on its Profile.
      let drag = null;
      ctx.root.addEventListener('dragstart', e => { const r = e.target.closest('.sh-row'); if (!r) return; drag = r.dataset.sid; r.dataset.dragging = ''; }, { signal: ctx.signal });
      ctx.root.addEventListener('dragover', e => { const r = e.target.closest('.sh-row'); ctx.root.querySelectorAll('[data-over]').forEach(x => delete x.dataset.over); if (!r || !drag || r.dataset.sid === drag) return; if (F.space(ctx, m, r.dataset.sid).profile !== F.space(ctx, m, drag).profile) return; e.preventDefault(); const rc = r.getBoundingClientRect(); r.dataset.over = e.clientY < rc.top + rc.height / 2 ? 'before' : 'after'; }, { signal: ctx.signal });
      ctx.root.addEventListener('drop', e => { const r = e.target.closest('.sh-row'); if (!r || !drag) return; e.preventDefault(); const s = F.space(ctx, m, drag); const ids = F.spaces(ctx, m, s.profile).map(x => x.id).filter(x => x !== drag); let j = ids.indexOf(r.dataset.sid); if (r.dataset.over === 'after') j += 1; ids.splice(j, 0, drag); m.order[s.profile] = ids; drag = null; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('dragend', () => { drag = null; draw(); }, { signal: ctx.signal });
      ctx.settings.on('frame', draw);
      return {
        setState(s) {
          F.closeMenu();
          if (DIALOGS.includes(s)) { let arg = { create: m.creating ?? 'studio', retire: m.retiring ?? 'studio-runtime', 'remove-profile': m.removing ?? 'personal' }[s] ?? null; if (s === 'retire' && !F.space(ctx, m, arg)) m.retiring = arg = F.spaces(ctx, m)[0]?.id; return F.dialog(ctx, m, s, arg, hooks); }
          m.oneProfile = s === 'one-profile'; m.unavailable = s === 'unavailable' ? 'personal' : null;
          if (s === 'rename') m.renaming = 'studio-runtime'; else if (s !== 'manage') m.renaming = null;
          draw();
          if (ctx.summoned && ctx.summonedBy) ctx.root.querySelector('[data-act="manage"]')?.focus();
          const cur = ctx.shell.spaces.current();
          setTimeout(() => { if (ctx.state !== s) return;
          if (s === 'managed') F.profileMenu(ctx, m, 'halden', ctx.root.querySelector('[data-prof="halden"]'), hooks);
          if (s === 'frame') F.spaceMenu(ctx, m, cur, moreOf(cur), hooks);
          if (s === 'move-view') { const t = ctx.shell.tabs.list()[1] ?? ctx.shell.tabs.list()[0]; if (t) F.moveMenu(ctx, m, cur, moreOf(cur), hooks, t.id); } }, 30);
        },
        update: draw,
        onKey(c) {
          if (c === 'Shift+Meta+M') { ctx.root.querySelector('[data-act="manage"]')?.focus(); return true; }
          if (c === 'Escape') { if (m.renaming) return false; if (manage()) { goState('spaces'); return true; } if (ctx.summoned) { ctx.close(); return true; } return false; }
          return false;
        },
        unmount() { F.closeMenu(); },
      };
    },
  });
})();
