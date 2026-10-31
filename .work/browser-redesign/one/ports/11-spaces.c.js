// 11 Spaces and Profiles · C Floor plan (Fable), ported to the one prototype. Round 1: 11-spaces/c-floor-plan.html.
// A page: Profiles are rooms with a wall between them ("nothing crosses"), spaces are desks inside a room. A desk moves
// inside its room, never through a wall. The plaque's ⋯ holds the Profile actions and its frame; the desk's ⋯ the space's.
(() => {
  const F = FableSpaces; const { esc, icon, mark, kbd, short } = DuntonKit;
  const ID = '11-spaces', L = 'c';
  const DIALOGS = ['retire', 'add-profile', 'remove-profile'];
  const STATES = [
    { id: 'plan', label: 'Floor plan' }, { id: 'create', label: 'New space (inline)' }, { id: 'move-view', label: 'Move a View through the wall' },
    { id: 'frame', label: 'Frame for this space' }, { id: 'retire', label: 'Retire a space' }, { id: 'managed', label: 'Managed Profile · locked' },
    { id: 'unavailable', label: 'Profile unavailable' }, { id: 'one-profile', label: 'One Profile' }, { id: 'rename', label: 'Rename inline' },
    { id: 'add-profile', label: 'Add a Profile' }, { id: 'remove-profile', label: 'Remove a Profile' },
  ];

  function render(ctx, m) {
    const here = ctx.shell.spaces.current(); const projects = F.showProjects(ctx); const one = m.oneProfile; const cur = F.space(ctx, m, here);
    const ps = F.profiles(ctx, m);
    let rooms = '';
    ps.forEach((p, i) => {
      const down = m.unavailable === p.id; const list = F.spaces(ctx, m, p.id);
      if (i > 0) rooms += `<div class="fp-wall" aria-hidden="true"><span data-text="meta">nothing crosses</span></div>`;
      rooms += `<section class="fp-room" aria-label="${esc(p.name)}" ${down ? 'data-down' : ''}>
        <div class="fp-plaque">${mark(p, 18)}<div><h2 data-heft="content">${esc(short(p))}</h2><span data-text="meta" data-heft="content">${esc(p.account)}</span></div><button type="button" class="dk-iconbtn" aria-label="${esc(short(p))} actions" aria-haspopup="menu" data-prof="${esc(p.id)}">${icon('more', 16)}</button></div>
        ${down ? F.unavailableNote(ctx, m, p.id) : `<p class="fp-holds" data-text="meta">${(p.signIns ?? []).length} sign-ins · ${(p.extensions ?? []).length} extensions${p.managed ? ' · Halden Bank IT sets them' : ''}</p>`}
        <ul class="fp-desks" aria-label="Spaces in ${esc(p.name)}">${list.map(s => desk(ctx, m, s, here, projects, down)).join('')}</ul>
        ${m.creating === p.id ? createForm(ctx, m, p, list.length) : `<button type="button" class="fp-new" data-new="${esc(p.id)}" ${down ? 'disabled' : ''}>${icon('plus', 14)}New space in ${esc(short(p))}</button>`}</section>`;
    });
    rooms += `${one ? '' : `<div class="fp-wall" aria-hidden="true"><span data-text="meta">nothing crosses</span></div>`}<button type="button" class="fp-addroom" data-act="add-profile">${icon('plus', 18)}<span>Add a Profile or Sign-in</span></button>`;
    ctx.root.innerHTML = `<div class="fp"><div class="fp-in">
      <h1>Spaces and Profiles</h1>
      <p class="fp-sub">${one ? 'One Profile.' : `${ps.length} Profiles, a wall between them.`} A space uses everything its Profile has. This window: <b data-heft="content">${esc(cur?.name ?? '')}</b> in <b data-heft="content">${esc(short(ctx.profile))}</b>.</p>
      <div class="fp-rooms">${rooms}</div>
      <p class="fp-legend" data-text="meta">Sign-ins, extensions and history stay in the room. Views can move${projects ? '; Projects link anywhere' : ''}.</p>
    </div></div>`;
    const inp = ctx.root.querySelector('input.fs-rename, #fp-name'); if (inp) { inp.focus(); if (inp.classList.contains('fs-rename')) inp.select(); }
  }
  function desk(ctx, m, s, here, projects, down) {
    const vs = F.viewsOf(ctx, s.id); const cur = s.id === here; const pj = projects && s.project ? F.project(ctx, s.project) : null; const fx = cur ? ctx.settings.explain('frame.space') : null;
    const meta = [pj ? `<span data-heft="content">${esc(pj.name)}</span>` : (s.project && !projects ? '' : 'General'), cur ? 'this window' : vs.length ? F.plural(vs.length, 'View') : 'closed', fx && fx.stored !== undefined ? `${esc(fx.label)} here` : ''].filter(Boolean).join(' · ');
    return `<li class="fp-desk" data-sid="${esc(s.id)}" ${cur ? 'aria-current="true"' : ''} draggable="${!down}"><button type="button" class="fp-sp" aria-label="${esc(s.name)}" data-open="${esc(s.id)}" ${down ? 'disabled' : ''}>${m.renaming === s.id ? F.renameInput(ctx, m, s.id) : `<span class="fp-name" data-heft="content">${esc(s.name)}</span>`}<span class="fp-meta" data-text="meta">${meta}</span></button><button type="button" class="dk-iconbtn fp-more" aria-label="Actions for ${esc(s.name)}" aria-haspopup="menu" data-more="${esc(s.id)}" ${down ? 'disabled' : ''}>${icon('more', 16)}</button></li>`;
  }
  function createForm(ctx, m, p, n) {
    return `<div class="fp-form" role="group" aria-label="New space in ${esc(short(p))}"><h3>New space in ${esc(short(p))}</h3>
      <label for="fp-name">Name</label><input id="fp-name" type="text" autocomplete="off" placeholder="Q4 pricing page">
      <p>Uses ${esc(short(p))}'s sign-ins and extensions as they are. Nothing to set up.</p>
      <div class="fs-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel-create">Not now ${kbd('esc')}</button><button type="button" class="dk-btn dk-primary" data-act="create">Create space ${kbd('↵')}</button></div></div>`;
  }

  Dunton.view({
    id: ID, variant: L, name: 'Floor plan', familiar: 'chrome',
    slot: { default: 'page', retire: 'dialog', 'add-profile': 'dialog', 'remove-profile': 'dialog' },
    states: STATES, quietState: 'plan', taskState: 'plan',
    settings: ['frame.profile', 'frame.space'],
    keys: ['Escape', 'Shift+Meta+M'], summonKeys: ['Shift+Meta+M'], summonState: 'plan',
    mount(ctx) {
      const m = F.model(L);
      const goState = s => ctx.go(ID, { state: s });
      const draw = () => { if (!DIALOGS.includes(ctx.state)) render(ctx, m); };
      const hooks = {
        refresh: draw,
        open: sid => { ctx.shell.spaces.activate(sid); },
        rename: sid => { m.renaming = sid; draw(); },
        newSpace: pid => { m.creating = pid; draw(); },
        retire: sid => { m.retiring = sid; m.returnTo = 'plan'; goState('retire'); },
        removeProfile: pid => { m.removing = pid; m.returnTo = 'plan'; goState('remove-profile'); },
        link: (sid, pj) => { m.links[sid] = pj; draw(); },
        back: () => goState('plan'),
      };
      const moreOf = sid => { const b = ctx.root.querySelector(`[data-more="${sid}"]`); b?.closest('.fp-desk')?.querySelector('.fp-sp')?.focus(); return b; };
      F.wireRename(ctx, m, hooks);
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.act === 'add-profile') { m.returnTo = 'plan'; return goState('add-profile'); }
        if (b.dataset.act === 'cancel-create') { m.creating = null; return draw(); }
        if (b.dataset.act === 'create') { const inp = ctx.root.querySelector('#fp-name'); const name = inp.value.trim() || 'New space'; const pid = m.creating; const p = F.profile(ctx, pid); const id = ctx.shell.spaces.create({ project: null, profile: pid, name }) ?? `${pid}-${name.toLowerCase().replace(/\W+/g, '-')}`; if (!ctx.shell.spaces.list().some(s => s.id === id)) m.created.push({ id, name, profile: pid, project: null }); m.names[id] = name; m.creating = null; draw(); ctx.toast(`${name} · ${short(p)} created`, { undo: () => { m.retired.add(id); draw(); } }); return; }
        if (b.dataset.prof) return F.profileMenu(ctx, m, b.dataset.prof, b, hooks);
        if (b.dataset.more) return F.spaceMenu(ctx, m, b.dataset.more, b, hooks);
        if (b.dataset.new) return hooks.newSpace(b.dataset.new);
        if (b.hasAttribute('data-retry')) { m.unavailable = null; return draw(); }
        if (b.dataset.open && !e.target.closest('input')) return hooks.open(b.dataset.open);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('dblclick', e => { const r = e.target.closest('.fp-desk'); if (r) hooks.rename(r.dataset.sid); }, { signal: ctx.signal });
      ctx.root.addEventListener('contextmenu', e => { const r = e.target.closest('.fp-desk'); if (!r) return; e.preventDefault(); F.spaceMenu(ctx, m, r.dataset.sid, moreOf(r.dataset.sid) ?? r, hooks); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.target.closest('.fp-form')) { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); ctx.root.querySelector('[data-act="create"]')?.click(); } return; }
        if (F.rowKeys(ctx, m, e, hooks)) return e.preventDefault();
        const desk = e.target.closest('.fp-desk');
        if (desk && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const rooms = [...ctx.root.querySelectorAll('.fp-room')]; const i = rooms.findIndex(r => r.contains(desk)); const n = rooms[i + (e.key === 'ArrowRight' ? 1 : -1)]; n?.querySelector('.fp-sp')?.focus(); }
      }, { signal: ctx.signal });
      let drag = null;
      ctx.root.addEventListener('dragstart', e => { const r = e.target.closest('.fp-desk'); if (!r) return; drag = r.dataset.sid; r.dataset.dragging = ''; }, { signal: ctx.signal });
      ctx.root.addEventListener('dragover', e => { const r = e.target.closest('.fp-desk'); ctx.root.querySelectorAll('[data-over]').forEach(x => delete x.dataset.over); if (!r || !drag || r.dataset.sid === drag) return; if (F.space(ctx, m, r.dataset.sid).profile !== F.space(ctx, m, drag).profile) return; e.preventDefault(); const rc = r.getBoundingClientRect(); r.dataset.over = e.clientY < rc.top + rc.height / 2 ? 'before' : 'after'; }, { signal: ctx.signal });
      ctx.root.addEventListener('drop', e => { const r = e.target.closest('.fp-desk'); if (!r || !drag) return; e.preventDefault(); const s = F.space(ctx, m, drag); const ids = F.spaces(ctx, m, s.profile).map(x => x.id).filter(x => x !== drag); let j = ids.indexOf(r.dataset.sid); if (r.dataset.over === 'after') j += 1; ids.splice(j, 0, drag); m.order[s.profile] = ids; drag = null; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('dragend', () => { drag = null; draw(); }, { signal: ctx.signal });
      ctx.settings.on('frame', draw);
      return {
        setState(s) {
          F.closeMenu();
          if (DIALOGS.includes(s)) { let arg = { retire: m.retiring ?? 'studio-runtime', 'remove-profile': m.removing ?? 'personal' }[s] ?? null; if (s === 'retire' && !F.space(ctx, m, arg)) m.retiring = arg = F.spaces(ctx, m)[0]?.id; return F.dialog(ctx, m, s, arg, hooks); }
          m.oneProfile = s === 'one-profile'; m.unavailable = s === 'unavailable' ? 'personal' : null;
          m.creating = s === 'create' ? 'studio' : (s === 'plan' ? m.creating : null);
          m.renaming = s === 'rename' ? 'studio-runtime' : null;
          draw();
          if (ctx.summoned && ctx.summonedBy) ctx.root.querySelector('[data-prof]')?.focus();
          const cur = ctx.shell.spaces.current();
          setTimeout(() => { if (ctx.state !== s) return;
          if (s === 'managed') F.profileMenu(ctx, m, 'halden', ctx.root.querySelector('[data-prof="halden"]'), hooks);
          if (s === 'frame') F.spaceMenu(ctx, m, cur, moreOf(cur), hooks);
          if (s === 'move-view') { const t = ctx.shell.tabs.list()[1] ?? ctx.shell.tabs.list()[0]; if (t) F.moveMenu(ctx, m, cur, moreOf(cur), hooks, t.id); } }, 30);
        },
        update: draw,
        onKey(c) {
          if (c === 'Shift+Meta+M') { ctx.root.querySelector('[data-prof]')?.focus(); return true; }
          if (c === 'Escape') { if (m.renaming) return false; if (m.creating) { m.creating = null; draw(); return true; } if (ctx.summoned) { ctx.close(); return true; } return false; }
          return false;
        },
        unmount() { F.closeMenu(); },
      };
    },
  });
})();
