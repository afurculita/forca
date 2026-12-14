// Identity cluster · D "One box is one Profile" (Opus). Views 12, 40, 41, 43. Design: views/identity/NOTES-opus.md.
// The one mechanism: only a Profile is drawn with an edge. Its spaces are plain lines inside it and never outside it.
// Groups and Projects are words. A consequence shows inside the box it hits; what survives shows under the box.
// Surfaces: a band (12 offer), one picker overlay (12 choose/create, 40 no space), and pages (40, 41, 43).
// No dialogs: retire, clear and delete confirm inline, in the box they affect.
(() => {
  const K = DuntonKit, { esc, icon } = K;
  const S = list => list.map(l => (typeof l === 'string' ? { id: Dunton.slug(l), label: l } : l));
  const id = l => Dunton.slug(l);

  // ── world helpers (read only; live space names come from the shell) ──
  // OP14: no two Profiles share one tile (colour · shape · texture). A Profile whose tile is already taken shows the
  // next colour that makes it unique. The fixture's own clash (Northwind = Studio) is REQUESTS R-ux2-P4-10.
  const TINTS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];
  const tileOf = p => `${p.tint}|${p.shape ?? 'square'}|${p.texture ?? 'lines'}`;
  const allProfiles = ctx => {
    const seen = new Set();
    return [...ctx.data.profiles, ...(ctx.data.manyProfiles ?? [])].map(p => {
      let q = p;
      if (seen.has(tileOf(p))) {
        const i = TINTS.indexOf(p.tint);
        const tint = TINTS.map((_, k) => TINTS[(i + 1 + k) % TINTS.length]).find(t => !seen.has(tileOf({ ...p, tint: t })));
        if (tint) q = { ...p, tint };
      }
      seen.add(tileOf(q));
      return q;
    });
  };
  const prof = (ctx, pid) => allProfiles(ctx).find(p => p.id === pid) ?? null;
  const nameOf = p => K.short(p);
  const proj = (ctx, pid) => ctx.data.projects.find(p => p.id === pid) ?? null;
  const spacesOf = (ctx, pid) => ctx.shell.spaces.list().filter(s => s.profile === pid);
  const generalOf = (ctx, pid) => spacesOf(ctx, pid).find(s => !s.project) ?? null;
  const projectSpaces = (ctx, pjId) => ctx.shell.spaces.list().filter(s => s.project === pjId);
  const tabsIn = (ctx, sid) => (ctx.data.views[sid] ?? []).length;
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const truth = n => (n < 2 ? '' : `<p class="idd-truth">${n === 2 ? 'Both share' : `These ${n} share`} saved logins, passwords, extensions and history.</p>`);
  const noProject = ctx => !ctx.project; // a space with no Project shows a plain browser (UX build 4)

  // ── the grammar ──
  function spaceLine(ctx, s, { right, retired, gone, extra = '', more = false } = {}) {
    const p = prof(ctx, s.profile);
    const r = right ?? (s.id === ctx.space.id ? 'open now' : tabsIn(ctx, s.id) ? plural(tabsIn(ctx, s.id), 'tab') : 'no tabs yet');
    const proj1 = !noProject(ctx) && s.project && proj(ctx, s.project) && proj(ctx, s.project).name !== s.name ? ` <span class="idd-meta">· ${esc(proj(ctx, s.project).name)}</span>` : '';
    const btn = retired || gone
      ? `<span class="idd-lbtn idd-still"><span class="idd-ln" data-heft="content">${esc(s.name)}</span><span class="idd-meta">${esc(r)}</span></span>`
      : `<button type="button" class="idd-lbtn" data-act="open-space" data-space="${esc(s.id)}" aria-label="${tabsIn(ctx, s.id) ? 'Resume' : 'Open'} ${esc(nameOf(p))} · ${esc(s.name)}"><span class="idd-ln"><span data-heft="content">${esc(s.name)}</span>${proj1}</span><span class="idd-meta">${esc(r)}</span></button>`;
    const m = more ? `<button type="button" class="dk-iconbtn idd-more" data-act="line-menu" data-space="${esc(s.id)}" aria-label="More for ${esc(s.name)}" aria-haspopup="menu">${icon('more')}</button>` : '';
    return `<li class="idd-line">${btn}${m}</li>${extra}`;
  }
  function box(ctx, p, body, { cls = '', more = true, headRight = '', title } = {}) {
    const name = title ?? `<span data-heft="content">${esc(p.name)}</span>`;
    return `<section class="idd-box ${cls}" aria-label="${esc(p.name)} Profile"><header class="idd-bh">${K.mark(p, 20)}<h2 class="idd-bn">${name}</h2>${p.account && !cls.includes('idd-locked') ? `<span class="idd-acct" data-heft="content">${esc(p.account)}</span>` : ''}<span class="idd-bh-end">${headRight}${more ? `<button type="button" class="dk-iconbtn" data-act="box-menu" data-profile="${esc(p.id)}" aria-label="More for ${esc(p.name)}" aria-haspopup="menu">${icon('more')}</button>` : ''}</span></header>${body}</section>`;
  }
  function profileLine(ctx, p, meta) {
    return `<li><button type="button" class="idd-pline" data-act="open-profile" data-profile="${esc(p.id)}" aria-expanded="false">${K.mark(p, 20)}<span class="idd-pn" data-heft="content">${esc(p.name)}</span><span class="idd-meta">${esc(meta)}</span>${icon('right', 16)}</button></li>`;
  }
  const policy = p => (p.policy ? `<p class="idd-truth" data-heft="content">${esc(p.policy)}</p>` : '');

  // The deletion preflight (40, 41, 43): inside the box = what goes; under it = what stays.
  function preflight(ctx, p, { lead = '' } = {}) {
    const st = ctx.data.profileStats?.[p.id] ?? { windows: 0, tabs: 0, glanceArchive: 0, linkRules: 0, storage: '', downloads: 0 };
    const sp = spacesOf(ctx, p.id), n = nameOf(p), here = p.id === ctx.profile.id;
    const items = [
      ctx.ai.on('runs') ? `<li data-ai-feature="runs">Runs that use ${esc(n)}’s spaces stop</li>` : '',
      `<li>${plural(sp.length, 'space')}: <span data-heft="content">${sp.map(s => esc(s.name)).join(', ')}</span></li>`,
      `<li>${plural(st.windows, 'open window')} and their ${plural(st.tabs, 'tab')}${here ? ', including this one' : ''}</li>`,
      `<li>${plural(st.glanceArchive, 'Glance archive')} · ${plural(st.linkRules, 'link rule')} and ${esc(n)}’s link history</li>`,
      `<li>Saved logins, passwords, history, extensions and site data${st.storage ? ` (${esc(st.storage)})` : ''}</li>`,
      `<li>Notes on Project Sources that say they came from ${esc(n)} (the Sources stay)</li>`,
    ].join('');
    const dl = st.downloads
      ? `<p class="idd-under">Downloaded files stay in Downloads. <label class="idd-check"><input type="checkbox" data-act="dl"> Also delete the ${plural(st.downloads, 'file')} ${esc(n)} downloaded</label></p>`
      : `<p class="idd-under">${esc(n)} downloaded no files.</p>`;
    return `${lead}${box(ctx, p, `<p class="idd-gone-h">These go from this Mac for good:</p><ul class="idd-gone">${items}</ul>`, { cls: 'idd-danger', more: false, title: `Delete <span data-heft="content">${esc(p.name)}</span>` })}
      <p class="idd-under">These stay: your Projects with their ${ctx.ai.on('threads') ? 'Threads and ' : ''}Sources.</p>${dl}
      ${K.buttons({ destructive: { label: `Delete ${n}`, act: 'confirm-delete', attr: `data-profile="${esc(p.id)}"` }, secondary: { label: 'Cancel', act: 'cancel-delete' } })}`;
  }
  const deletedLine = (ctx, p) => `<p class="idd-receipt" role="status">${esc(p.name)} was deleted. Nothing on this Mac points to it now.</p>`;

  // ── shared click handling (box and line menus, opening spaces) ──
  function boxMenu(ctx, el, m, draw) {
    const p = prof(ctx, el.dataset.profile);
    const base = ctx.data.profiles.some(x => x.id === p.id);
    ctx.openMenu([
      { label: `${nameOf(p)} settings`, act: 'settings' },
      { label: m.pinned?.has(p.id) ? 'Unpin' : 'Pin to top', act: 'pin' },
      { label: 'Add to a group…', act: 'group' }, 'separator',
      { label: `Delete ${nameOf(p)}…`, act: 'delete' },
    ], { at: el, label: `${p.name} Profile`, onPick: it => {
      if (it.act === 'settings') return base ? ctx.go('43-isolation', { state: id('Scoped list') }) : ctx.toast(`${p.name} has nothing stored yet`);
      if (it.act === 'pin') { m.pinned = m.pinned ?? new Set(); m.pinned.has(p.id) ? m.pinned.delete(p.id) : m.pinned.add(p.id); return draw(); }
      if (it.act === 'group') return ctx.openMenu([{ heading: 'Groups only sort this list. They share nothing.' }, ...groupsOf(ctx).map(g => ({ label: g, role: 'menuitemradio', checked: (m.groupOf?.[p.id] ?? p.group) === g, g })), { label: 'New group…', g: 'New group' }],
        { at: el, label: 'Add to a group', onPick: g => { m.groupOf = { ...(m.groupOf ?? {}), [p.id]: g.g }; ctx.toast(`${p.name} is in ${g.g}. It shares nothing with the others there.`); draw(); } });
      if (it.act === 'delete') { m.deleting = p.id; return draw(); }
    } });
  }
  const groupsOf = ctx => [...new Set((ctx.data.manyProfiles ?? []).map(p => p.group))];
  function openSpace(ctx, sid) {
    const s = ctx.shell.spaces.list().find(x => x.id === sid); if (!s) return;
    if (sid === ctx.space.id) { ctx.announce(`${s.name} · ${nameOf(prof(ctx, s.profile))} is already open`); return ctx.go('02-frame', { state: 'rest' }); }
    ctx.shell.spaces.activate(sid);
    ctx.go('02-frame', { state: 'rest' });
  }
  // ↑ ↓ move between lines of one list; the list is a set of plain buttons.
  function arrows(ctx) {
    ctx.root.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const b = e.target.closest('.idd-lbtn, .idd-pline, .idd-pick-line'); if (!b) return;
      const list = [...b.closest('ul, .idd-pick-list').querySelectorAll('.idd-lbtn:not(.idd-still), .idd-pline, .idd-pick-line')];
      const i = list.indexOf(b), n = list[i + (e.key === 'ArrowDown' ? 1 : -1)];
      if (n) { n.focus(); e.preventDefault(); }
    }, { signal: ctx.signal });
  }
  const focusFirst = (ctx, sel) => requestAnimationFrame(() => ctx.root.querySelector(sel)?.focus({ preventScroll: true }));

  // ── the picker overlay (12 choose existing, 12 create, 40 no space) ──
  function place(ctx) {
    const el = ctx.root.querySelector('.idd-pick'); if (!el) return;
    const pg = ctx.shell.page.rect(), a = ctx.shell.address.rect();
    const w = Math.min(440, pg.width - 32);
    const x = Math.max(pg.x + 16, Math.min(a ? a.x : pg.x + 16, pg.x + pg.width - w - 16));
    Object.assign(el.style, { left: `${x}px`, top: `${pg.y + 8}px`, width: `${w}px`, maxHeight: `${pg.height - 24}px` });
  }

  // ══════════ 12 · Create a Profile ══════════
  const ST12 = S(['Offered at the sign-in moment', 'Continue in current named space', 'Choose existing', 'Create', 'Created', 'Cancelled',
    { id: 'choose-many', label: 'Choose existing · 15 Profiles (difficult)' }, { id: 'create-failed', label: 'Create · this Mac is full (difficult)' }]);
  const SITE12 = 'figma.com';

  // The band only asks and names the sharing fact; the three-way choice sits one click away in the picker
  // (measured: three buttons in the band were 37.9, red on the band budget).
  function band12(ctx) {
    const p = ctx.profile, n = nameOf(p), count = spacesOf(ctx, p.id).length;
    return `<div class="idd-band" role="region" aria-label="Signing in to another account">${K.mark(p, 18)}
      <p class="idd-band-t">Signing in to another account? All ${count} ${esc(n)} spaces would share it.</p>
      <button type="button" class="dk-btn" data-act="choose">Choose a Profile…</button>
      <button type="button" class="dk-iconbtn" data-act="cancel" aria-label="Close">${icon('close')}</button></div>`;
  }
  function choose12(ctx, many, m) {
    const cur = ctx.profile.id;
    let list = (many ? allProfiles(ctx) : ctx.data.profiles).filter(p => p.id !== cur);
    if (many) list = [...list.filter(p => p.pinned), ...list.filter(p => !p.pinned)];
    if (m.q) list = list.filter(p => `${p.name} ${p.group ?? ''}`.toLowerCase().includes(m.q.toLowerCase()));
    const shown = list.slice(0, many ? 5 : 6);
    const lines = shown.map(p => { const g = generalOf(ctx, p.id); return `<button type="button" class="idd-pick-line" data-act="pick-profile" data-profile="${esc(p.id)}">${K.mark(p, 20)}<span class="idd-ln"><span data-heft="content">${esc(p.name)}</span> · <span data-heft="content">${esc(g?.name ?? 'General')}</span>${p.policy ? `<span class="idd-meta idd-block" data-heft="content">${esc(p.policy)}</span>` : ''}</span>${icon('right', 16)}</button>`; }).join('');
    const find = many ? `<input type="search" class="idd-find" data-act="find" aria-label="Find a Profile" placeholder="Find a Profile" value="${esc(m.q ?? '')}">` : '';
    const more = list.length > shown.length ? `<p class="idd-meta">${plural(list.length - shown.length, 'more Profile')}. Type to find them.</p>` : (!list.length ? '<p class="idd-meta">No Profile has that name.</p>' : '');
    const n = nameOf(ctx.profile);
    const stay = `<button type="button" class="idd-pick-line idd-stay" data-act="stay" aria-label="Sign in here, in ${esc(ctx.space.name)} · ${esc(n)}">${K.mark(ctx.profile, 20)}<span class="idd-ln">Sign in here, in ${esc(n)}<span class="idd-meta idd-block">shared by all ${spacesOf(ctx, ctx.profile.id).length} ${esc(n)} spaces</span></span></button>`;
    const make = `<button type="button" class="idd-pick-line" data-act="new">${icon('plus', 20)}<span class="idd-ln">New Profile or Sign-in…</span></button>`;
    return `<div class="idd-pick" role="region" aria-label="Where to sign in"><h2 class="idd-pick-h">Where should this sign-in go?</h2>${find}
      <div class="idd-pick-list" data-choice-set>${m.q ? '' : stay}${lines}${m.q ? '' : make}</div>${more}<p class="idd-pick-foot">Another Profile opens in its own window. This window stays in ${esc(n)}.</p></div>`;
  }
  function create12(ctx, m, failed) {
    const draft = ctx.data.profileDraft, isSignin = m.kind === 'sign-in', n = nameOf(ctx.profile);
    const choice = ctx.data.createChoice ?? [];
    const markP = { ...draft, mark: (m.name || draft.name || 'F').trim().charAt(0).toUpperCase() || 'F' };
    const kinds = `<div role="radiogroup" class="idd-kinds" aria-label="What do you want?">${choice.map(c => `<button type="button" role="radio" class="idd-kind" aria-checked="${(m.kind ?? 'profile') === c.id}" data-act="kind" data-kind="${esc(c.id)}">${esc(c.label)}<span class="idd-meta idd-block">Makes a ${esc(c.makes)}</span></button>`).join('')}</div>`;
    const err = failed ? `<p class="idd-err" role="alert">Couldn’t create ${esc(m.name || draft.name)}: this Mac is out of space. Nothing was changed. <button type="button" class="dk-link" data-act="create">Try again</button></p>`
      : m.err ? `<p class="idd-err" role="alert">Give it a name</p>` : '';
    const body = isSignin
      ? `<p class="idd-say">${esc(choice.find(c => c.id === 'sign-in')?.sharedNote?.replace('Studio', n) ?? '')} Name it for its job.</p>`
      : `<p class="idd-say">Starts empty. Nothing comes from ${esc(n)}: no sign-ins, passwords, extensions, history or site permissions.</p>
         <p class="idd-gen"><span data-heft="content">General</span> <span class="idd-meta">its first space, in its own window</span></p>`;
    return `<form class="idd-pick idd-create" aria-label="${isSignin ? 'Add a Sign-in' : 'New Profile'}" novalidate>${kinds}
      <div class="idd-namerow">${isSignin ? icon('person', 20) : K.mark(markP, 20)}<label class="idd-field"><span>Name</span><input type="text" data-act="name" aria-label="${isSignin ? 'Name of the new Sign-in' : 'Name of the new Profile'}" placeholder="${isSignin ? 'Admin, Client A' : 'Freelance'}" value="${esc(m.name ?? '')}"></label>
      ${isSignin ? '' : `<label class="idd-field idd-group"><span>Group</span><select data-act="group-pick" aria-label="Group (optional)"><option>None</option>${groupsOf(ctx).map(g => `<option>${esc(g)}</option>`).join('')}<option>New group…</option></select></label>`}</div>
      ${err}${body}${K.buttons({ primary: { label: isSignin ? 'Add Sign-in' : 'Create', act: 'create', attr: 'type="submit"' }, secondary: { label: 'Cancel', act: 'back12' } })}</form>`;
  }
  function created12(ctx) {
    const d = ctx.data.profileDraft;
    return `<div class="idd-band" role="status">${K.mark(d, 18)}<p class="idd-band-t"><b data-heft="content">${esc(d.name)}</b> · General: a new, empty Profile. Your ${esc(nameOf(ctx.profile))} window is unchanged.</p><button type="button" class="dk-iconbtn" data-act="cancel" aria-label="Close">${icon('close')}</button></div>`;
  }

  Dunton.view({
    id: '12-create-profile', variant: 'd', name: 'One box is one Profile', familiar: 'chrome',
    states: ST12, quietState: id('Offered at the sign-in moment'), taskState: 'create',
    slot: { default: 'band', [id('Choose existing')]: 'overlay', create: 'overlay', 'choose-many': 'overlay', 'create-failed': 'overlay' },
    keys: ['Escape'],
    mount(ctx) {
      const m = { q: '', name: '', kind: 'profile', err: false };
      const go = state => ctx.go('12-create-profile', { state });
      const draw = () => {
        const s = ctx.state;
        ctx.root.innerHTML = `<div class="idd idd-12">${
          s === id('Offered at the sign-in moment') ? band12(ctx)
          : s === id('Choose existing') || s === 'choose-many' ? choose12(ctx, s === 'choose-many', m)
          : s === 'create' || s === 'create-failed' ? create12(ctx, m, s === 'create-failed')
          : s === 'created' ? created12(ctx) : ''}</div>`;
        place(ctx);
      };
      const redrawPick = () => { const cur = ctx.root.querySelector('.idd-find'); draw(); if (cur) { const f = ctx.root.querySelector('.idd-find'); f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
      const submit = () => {
        const n = (m.name ?? '').trim();
        if (!n) { m.err = true; draw(); return focusFirst(ctx, 'input[data-act="name"]'); }
        if (m.kind === 'sign-in') { ctx.toast(`Added the Sign-in “${n}” to ${nameOf(ctx.profile)}`); return go(id('Continue in current named space')); }
        go('created');
      };
      ctx.shell.address.onMove(() => place(ctx));
      arrows(ctx);
      ctx.root.addEventListener('input', e => {
        if (e.target.dataset.act === 'find') { m.q = e.target.value; redrawPick(); }
        if (e.target.dataset.act === 'name') { m.name = e.target.value; m.err = false; const mk = ctx.root.querySelector('.idd-namerow .dk-mark'); if (mk && m.kind !== 'sign-in') mk.outerHTML = K.mark({ ...ctx.data.profileDraft, mark: (m.name.trim().charAt(0) || 'F').toUpperCase() }, 20); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('submit', e => { e.preventDefault(); submit(); }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT' || b.tagName === 'SELECT') return;
        const a = b.dataset.act;
        if (a === 'stay') { ctx.announce(`Staying in ${ctx.space.name} · ${nameOf(ctx.profile)}.`); return go(id('Continue in current named space')); }
        if (a === 'choose') return go(id('Choose existing'));
        if (a === 'new') return go('create');
        if (a === 'cancel') { ctx.announce('Nothing changed.'); return go('cancelled'); }
        if (a === 'back12') return go(id('Offered at the sign-in moment'));
        if (a === 'kind') { m.kind = b.dataset.kind; m.err = false; draw(); return focusFirst(ctx, 'input[data-act="name"]'); }
        if (a === 'create') { e.preventDefault(); return submit(); }
        if (a === 'pick-profile') {
          const p = prof(ctx, b.dataset.profile), g = generalOf(ctx, p.id);
          if (!g) { ctx.toast(`Opened ${p.name} · General in its own window`); return ctx.go('02-frame', { state: 'rest' }); }
          ctx.shell.spaces.activate(g.id);
          return ctx.go('02-frame', { state: 'rest' });
        }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          if (s === 'create' || s === 'create-failed') { m.name = s === 'create-failed' ? ctx.data.profileDraft.name : ''; m.kind = 'profile'; m.err = false; }
          if (s === 'choose-many' || s === id('Choose existing')) m.q = '';
          if (s === 'created') ctx.announce(`${ctx.data.profileDraft.name} · General is a new, empty Profile. Your ${nameOf(ctx.profile)} window is unchanged.`);
          if (s === id('Offered at the sign-in moment')) ctx.announce(`Signing in to another account? Choices are in the bar above the page. Press F6.`);
          draw();
          if (s === 'create' || s === 'create-failed') focusFirst(ctx, 'input[data-act="name"]');
          else if (s === 'choose-many') focusFirst(ctx, '.idd-find');
          else if (s === id('Choose existing')) focusFirst(ctx, '.idd-pick-line');
        },
        update: draw,
        onKey(c) {
          if (c !== 'Escape') return false;
          const s = ctx.state;
          if (s === id('Offered at the sign-in moment') || s === 'created') { ctx.announce('Nothing changed.'); go('cancelled'); return true; }
          if (ctx.root.querySelector('.idd-pick')) { go(id('Offered at the sign-in moment')); return true; }
          return false;
        },
      };
    },
  });
  // "Open in another Profile" from a tab's menu is the explicit trigger of 12.
  Dunton.frameHook({ view: '12-create-profile', variant: 'd', hook: 'menu', menu: 'tab',
    items: () => [{ label: 'Open in another Profile…', act: 'other-profile' }],
    onPick: (item, info) => info.go('12-create-profile', { state: id('Choose existing') }) });

  // ══════════ 40 · Space binding manager (the Project spaces page) ══════════
  const ST40 = S(['No Project space', 'One space', 'Several spaces', 'General space', 'Temporarily unavailable', 'Wrong-Profile repair', 'Retired',
    'Profile deletion preflight', 'Profile deleted',
    { id: 'retire-ask', label: 'Retiring · the confirm (consequences named)' },
    { id: 'repair-many', label: 'Wrong-Profile repair · 40 tabs (difficult)', tabSet: 'month3' },
    { id: 'run-in-space', label: 'A Run is using a space', needsAI: 'acts' }]);
  const P40 = { [id('One space')]: 'runtime', [id('General space')]: 'pricing', [id('No Project space')]: 'q1-hiring' };

  // The boxes that hold one Project's spaces, grouped by Profile. m.retired / m.gone hide or mute lines.
  function projectBoxes(ctx, pj, m, { lineExtra = () => '', more = true, unavailable = null, right = () => undefined } = {}) {
    const sp = projectSpaces(ctx, pj.id).filter(s => !(m.gone && s.profile === m.gone));
    const byP = [...new Set(sp.map(s => s.profile))].map(pid => prof(ctx, pid));
    return byP.map(p => {
      const lines = sp.filter(s => s.profile === p.id);
      if (p.id === unavailable) return box(ctx, p, `<ul class="idd-lines">${lines.map(s => spaceLine(ctx, s, { gone: true, right: 'paused' })).join('')}</ul>
        <p class="idd-truth">Its windows are paused and links that open here wait. Everything comes back as it was when ${esc(p.name)} returns. <button type="button" class="dk-link" data-act="retry">Try again</button></p>`,
        { cls: 'idd-dashed', more: false, title: `<span data-heft="content">${esc(p.name)}</span> can’t be opened right now` });
      const live = lines.filter(s => !m.retired?.has(s.id)), dead = lines.filter(s => m.retired?.has(s.id));
      return box(ctx, p, `${policy(p)}<ul class="idd-lines">${live.map(s => spaceLine(ctx, s, { more, extra: lineExtra(s), right: right(s) })).join('')}</ul>${truth(live.length)}
        ${dead.map(s => `<p class="idd-retired">Retired 27 Oct: <span data-heft="content">${esc(s.name)}</span> · not used for links or resume</p>`).join('')}`);
    }).join('');
  }
  function head40(ctx, pj, extra = '') {
    if (noProject(ctx)) return `<header class="idd-head"><h1 tabindex="-1">Spaces</h1><p class="idd-lead">Each space belongs to one Profile. The Profile holds the sign-ins.</p>${extra}</header>`;
    return `<header class="idd-head"><h1 tabindex="-1"><span data-heft="content">${esc(pj.name)}</span> <span class="idd-h-sub">› Spaces</span></h1><p class="idd-lead">Each space belongs to one Profile. The Profile holds the sign-ins.</p>${extra}</header>`;
  }
  function retireAsk(ctx, s) {
    const n = tabsIn(ctx, s.id);
    return `<li class="idd-ask" role="group" aria-label="Retire ${esc(s.name)}?"><p>Retire <b data-heft="content">${esc(s.name)}</b>? Its ${plural(n, 'tab')} close. Its Glance archives stay readable. 1 link rule stops: halden-bank.eu → ${esc(s.name)}.</p>
      <p class="idd-actions"><button type="button" class="dk-btn" data-act="keep">Keep</button><button type="button" class="dk-btn dk-destructive idd-dbtn" data-act="retire" data-space="${esc(s.id)}">Retire</button><button type="button" class="dk-link" data-act="rule">Change that rule</button></p></li>`;
  }
  function repair40(ctx, m, many) {
    const from = ctx.shell.spaces.list().find(s => s.id === (many ? 'studio-halden' : 'studio-halden-review'));
    const to = prof(ctx, m.to ?? 'halden');
    const pages = many ? ctx.shell.tabs.list().filter(t => !t.view).map(t => ({ title: t.title, url: t.url, pinned: false })) : (ctx.data.views[from.id] ?? []);
    const ticked = m.ticks ?? new Set(pages.slice(0, many ? 5 : pages.length).map(p => p.url));
    m.ticks = ticked;
    const show = m.all || pages.length <= 6 ? pages : pages.slice(0, 5);
    const checks = show.map(pg => `<label class="idd-check idd-tick"><input type="checkbox" data-act="tick" data-url="${esc(pg.url)}" ${ticked.has(pg.url) ? 'checked' : ''}><span data-heft="content">${esc(pg.title)}</span></label>`).join('');
    const moreBtn = pages.length > show.length ? `<button type="button" class="dk-link" data-act="all-pages">Show all ${pages.length}</button>` : '';
    return `<h2 class="idd-step">Use another Profile for <span data-heft="content">${esc(from.name)}</span></h2><p class="idd-lead">Pages reopen fresh in the new space. Sign-ins don’t come along.</p>
      ${box(ctx, to, `<ul class="idd-lines"><li class="idd-line"><span class="idd-lbtn idd-still"><span class="idd-ln">+ <span data-heft="content">${esc(from.name)}</span></span><span class="idd-meta">new space</span></span></li></ul>
        <p class="idd-gone-h">Reopen here, signed out:</p><div class="idd-ticks">${checks}</div>${moreBtn}`, { more: false, headRight: `<button type="button" class="dk-btn dk-quiet" data-act="to-menu" aria-haspopup="menu" aria-label="Profile for the new space: ${esc(to.name)}">Change ${icon('chevron', 14)}</button>` })}
      ${box(ctx, prof(ctx, from.profile), `<ul class="idd-lines"><li class="idd-line"><span class="idd-lbtn idd-still"><span class="idd-ln" data-heft="content">${esc(from.name)}</span><label class="idd-check"><input type="checkbox" data-act="retire-old" ${m.retireOld === false ? '' : 'checked'}> retire after the new space opens</label></span></li></ul>`, { more: false })}
      ${K.buttons({ primary: { label: `Make it and reopen ${plural(ticked.size, 'page')}`, act: 'do-repair' }, secondary: { label: 'Cancel', act: 'cancel-repair' } })}`;
  }
  function pick40(ctx) {
    const pj = proj(ctx, 'q1-hiring'), g = generalOf(ctx, ctx.profile.id);
    const lines = ctx.data.profiles.map(p => `<button type="button" class="idd-pick-line" data-act="make-space" data-profile="${esc(p.id)}" aria-label="New space ${esc(pj.name)} on ${esc(p.name)}">${K.mark(p, 20)}<span class="idd-ln"><span data-heft="content">${esc(p.name)}</span></span><span class="idd-meta">new space “${esc(pj.name)}”</span></button>`).join('');
    return `<div class="idd-pick" role="region" aria-label="Which Profile should ${esc(pj.name)} sign in with?"><h2 class="idd-pick-h" tabindex="-1">Which Profile should <span data-heft="content">${esc(pj.name)}</span> sign in with?</h2>
      <p class="idd-meta">A new Project has no space yet. That’s normal.</p><div class="idd-pick-list" data-choice-set>${lines}</div>
      <p class="idd-pick-foot"><button type="button" class="dk-link" data-act="use-general" data-space="${esc(g?.id ?? '')}">Or for now: browse in ${esc(g?.name ?? 'General')} · ${esc(nameOf(ctx.profile))}</button></p></div>`;
  }

  function render40(ctx, s, m) {
    if (s === id('No Project space')) return pick40(ctx);
    const pj = proj(ctx, P40[s] ?? 'halden');
    if (m.deleting) return `${head40(ctx, pj)}${preflight(ctx, prof(ctx, m.deleting), { lead: `<p class="idd-lead">${esc(pj.name)} stays. Its spaces on ${esc(nameOf(prof(ctx, m.deleting)))} go with the Profile.</p>` })}`;
    if (s === id('Wrong-Profile repair') || s === 'repair-many') return `${head40(ctx, pj)}${repair40(ctx, m, s === 'repair-many')}`;
    if (s === id('General space')) {
      const g = ctx.shell.spaces.list().find(x => x.id === pj.defaultSpace), p = prof(ctx, g.profile);
      const users = ctx.data.projects.filter(x => x.defaultSpace === g.id && !x.archived).length;
      return `${head40(ctx, pj)}<p class="idd-say"><span data-heft="content">${esc(pj.name)}</span> has no space of its own. It browses in:</p>
        ${box(ctx, p, `<ul class="idd-lines">${spaceLine(ctx, g, { right: `everyday browsing · no Project · used by ${users}` })}</ul>`)}
        <p class="idd-under"><button type="button" class="dk-btn" data-act="own-space">Give it its own space…</button></p>`;
    }
    const opts = {
      unavailable: s === id('Temporarily unavailable') ? 'halden' : null,
      lineExtra: sp => (m.ask === sp.id ? retireAsk(ctx, sp) : ''),
    };
    const run = s === 'run-in-space' && ctx.ai.on('runs') ? `<p class="idd-run" data-ai-feature="runs">A Run is using <b data-heft="content">${esc(ctx.space.name)}</b>. Retiring it or deleting ${esc(nameOf(ctx.profile))} stops the Run first.</p>` : '';
    const gone = s === id('Profile deleted') ? `<p class="idd-receipt" role="status">Studio was deleted. Its spaces for this Project went with it. Nothing points back to it.</p>` : '';
    const add = noProject(ctx) ? '' : `<p class="idd-under"><button type="button" class="dk-btn" data-act="add-space">Add a space…</button></p>`;
    return `${head40(ctx, pj)}${gone}${run}${projectBoxes(ctx, pj, m, opts)}${add}`;
  }

  Dunton.view({
    id: '40-space-binding', variant: 'd', name: 'One box is one Profile', familiar: 'new',
    states: ST40, quietState: id('One space'), taskState: id('Several spaces'),
    slot: { default: 'page', [id('No Project space')]: 'overlay' },
    keys: ['Escape'],
    mount(ctx) {
      const m = {};
      const draw = () => { ctx.root.innerHTML = `<div class="idd idd-page">${render40(ctx, ctx.state, m)}</div>`; place(ctx); };
      ctx.shell.address.onMove(() => place(ctx));
      arrows(ctx);
      ctx.root.addEventListener('change', e => {
        const a = e.target.dataset.act;
        if (a === 'tick') { e.target.checked ? m.ticks.add(e.target.dataset.url) : m.ticks.delete(e.target.dataset.url); const b = ctx.root.querySelector('[data-act="do-repair"]'); if (b) b.textContent = `Make it and reopen ${plural(m.ticks.size, 'page')}`; }
        if (a === 'retire-old') m.retireOld = e.target.checked;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
        const a = b.dataset.act;
        if (a === 'open-space') return openSpace(ctx, b.dataset.space);
        if (a === 'box-menu') return boxMenu(ctx, b, m, draw);
        if (a === 'line-menu') {
          const sp = ctx.shell.spaces.list().find(x => x.id === b.dataset.space);
          return ctx.openMenu([{ label: 'Rename…', act: 'rename' }, { label: 'Use another Profile…', act: 'repair' }, { label: 'Retire…', act: 'retire' }],
            { at: b, label: sp.name, onPick: it => {
              if (it.act === 'rename') return ctx.toast(`Type a new name for ${sp.name} on its line`);
              if (it.act === 'repair') return ctx.go('40-space-binding', { state: id('Wrong-Profile repair') });
              m.ask = sp.id; draw(); focusFirst(ctx, '.idd-ask [data-act="keep"]');
            } });
        }
        if (a === 'keep') { const sid = m.ask; m.ask = null; draw(); return focusFirst(ctx, `[data-act="line-menu"][data-space="${sid}"]`); }
        if (a === 'retire') {
          const sid = b.dataset.space, sp = ctx.shell.spaces.list().find(x => x.id === sid);
          m.ask = null; m.retired = new Set([...(m.retired ?? []), sid]); draw();
          return ctx.toast(`Retired ${sp.name}. Its archives stay readable.`, { undo: () => { m.retired.delete(sid); draw(); } });
        }
        if (a === 'rule') return ctx.go('24-route-rules', {});
        if (a === 'retry') return ctx.toast('Still not available. Nothing was moved.');
        if (a === 'add-space' || a === 'own-space') {
          const pj = proj(ctx, P40[ctx.state] ?? 'halden');
          return ctx.openMenu([{ heading: 'Which Profile signs in for the new space?' }, ...ctx.data.profiles.map(p => ({ label: `New space on ${p.name}`, p: p.id }))], { at: b, label: 'Add a space', onPick: it => {
            const nid = ctx.shell.spaces.create({ project: pj.id, profile: it.p, name: pj.name });
            if (!nid) return ctx.toast(`${pj.name} already has a space on ${nameOf(prof(ctx, it.p))}`);
            ctx.toast(`Made ${pj.name} on ${nameOf(prof(ctx, it.p))}`, { undo: () => ctx.shell.spaces.retire(nid) }); draw();
          } });
        }
        if (a === 'make-space') {
          const pj = proj(ctx, 'q1-hiring'), p = prof(ctx, b.dataset.profile);
          const nid = ctx.shell.spaces.create({ project: pj.id, profile: p.id, name: pj.name });
          if (!nid) return ctx.toast(`${pj.name} already has a space on ${nameOf(p)}`);
          ctx.shell.spaces.activate(nid);
          ctx.toast(`Made ${pj.name} on ${nameOf(p)}`, { undo: () => ctx.shell.spaces.retire(nid) });
          return ctx.go('02-frame', { state: 'rest' });
        }
        if (a === 'use-general') { if (b.dataset.space) ctx.shell.spaces.activate(b.dataset.space); return ctx.go('02-frame', { state: 'rest' }); }
        if (a === 'to-menu') return ctx.openMenu(ctx.data.profiles.filter(p => p.id !== 'studio').map(p => ({ label: p.name, role: 'menuitemradio', checked: (m.to ?? 'halden') === p.id, p: p.id })), { at: b, label: 'Profile for the new space', onPick: it => { m.to = it.p; draw(); } });
        if (a === 'all-pages') { m.all = true; return draw(); }
        if (a === 'cancel-repair') return ctx.go('40-space-binding', { state: id('Several spaces') });
        if (a === 'do-repair') {
          const many = ctx.state === 'repair-many', name = many ? 'KYC flow' : 'Bank review', to = prof(ctx, m.to ?? 'halden');
          ctx.toast(`${name} now has a space on ${nameOf(to)} with ${plural(m.ticks.size, 'page')}.${m.retireOld === false ? '' : ' The old space is retired.'}`, { undo: () => ctx.go('40-space-binding', { state: ctx.state }) });
          return ctx.go('40-space-binding', { state: id('Several spaces') });
        }
        if (a === 'cancel-delete') { m.deleting = null; return draw(); }
        if (a === 'confirm-delete') { m.deleting = null; return ctx.go('40-space-binding', { state: id('Profile deleted') }); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.keys(m).forEach(k => delete m[k]);
          if (s === id('Retired')) m.retired = new Set(['studio-halden-review']);
          if (s === 'retire-ask') m.ask = 'studio-halden-review';
          if (s === id('Profile deletion preflight')) m.deleting = 'studio';
          if (s === id('Profile deleted')) m.gone = 'studio';
          draw();
          if (s === id('No Project space')) focusFirst(ctx, '.idd-pick-h');
          else if (m.deleting) focusFirst(ctx, '[data-act="cancel-delete"]');
          else focusFirst(ctx, 'h1');
        },
        update: draw,
        onKey(c) {
          if (c !== 'Escape') return false;
          if (m.ask) { m.ask = null; draw(); return true; }
          if (m.deleting) { m.deleting = null; draw(); return true; }
          if (ctx.state === id('No Project space')) { ctx.go('02-frame', { state: 'rest' }); return true; }
          return false;
        },
      };
    },
  });

  // ══════════ 41 · Profile groups and resume (the Profiles page) ══════════
  const ST41 = S(['Single Profile', 'Few Profiles', 'Many Profiles', 'Grouped', 'Project resume available', 'Project resume needs a default',
    'Other Project spaces', 'Profile resume available', 'Nothing to resume', 'Temporary Profile unavailability', 'Deletion']);
  const RESUME_STATES = [id('Project resume available'), id('Project resume needs a default'), id('Other Project spaces')];

  // The internal-page template (API.md "Internal pages"): glyph · h1 · search at the right; nothing else in the row.
  const pageTitle = (glyph, h1, right = '') => `<header class="dn-page-title">${glyph}<h1 tabindex="-1">${h1}</h1>${right}</header>`;
  const head41 = right => pageTitle(icon('person', 20), 'Profiles', right);
  const newProfile = (lead = '') => `<div class="dn-page-actions">${lead}<button type="button" class="dk-btn" data-act="new-profile">New Profile…</button></div>`;
  const pageWrap = inner => `<div class="idd idd-scroll"><div class="dn-page"><div class="dn-page-body">${inner}</div></div></div>`;
  function profileBox(ctx, p, m, { resume = false, unavailable = false, nothing = false } = {}) {
    if (m.deletedP === p.id) return deletedLine(ctx, p);
    const sp = spacesOf(ctx, p.id);
    if (unavailable) return box(ctx, p, `<ul class="idd-lines">${sp.map(s => spaceLine(ctx, s, { gone: true, right: `can’t resume until ${p.name} returns` })).join('')}</ul>
      <p class="idd-truth">Its windows are paused and links that open here wait. Nothing moves to another Profile. <button type="button" class="dk-link" data-act="retry">Try again</button></p>`,
      { cls: 'idd-dashed', more: false, title: `<span data-heft="content">${esc(p.name)}</span> can’t be opened right now` });
    const lines = sp.length ? `<ul class="idd-lines">${sp.map(s => spaceLine(ctx, s)).join('')}</ul>${truth(sp.length)}` : `<p class="idd-truth">General is its only space. Nothing opened yet.</p>`;
    const st = ctx.data.profileStats?.[p.id];
    const res = resume && st ? `<p class="idd-resume">Reopen ${esc(nameOf(p))}’s last session: ${plural(st.windows, 'window')} from ${esc(st.lastSession)} <button type="button" class="dk-btn" data-act="profile-resume" data-profile="${esc(p.id)}" aria-label="Reopen ${esc(nameOf(p))}’s ${plural(st.windows, 'window')}">Reopen</button></p>` : '';
    const none = nothing ? `<p class="idd-resume">Nothing to reopen. <button type="button" class="dk-btn" data-act="open-space" data-space="${esc(generalOf(ctx, p.id)?.id ?? '')}">Open ${esc(nameOf(p))} · ${esc(generalOf(ctx, p.id)?.name ?? 'General')}</button></p>` : '';
    return box(ctx, p, `${policy(p)}${lines}${res}${none}`);
  }
  function browse41(ctx, m, grouped) {
    const more = ctx.data.manyProfiles ?? [];
    const pinned = m.pinned ?? new Set([ctx.profile.id, ...more.filter(p => p.pinned).map(p => p.id)]);
    m.pinned = pinned;
    const all = allProfiles(ctx);
    const metaOf = p => { const n = spacesOf(ctx, p.id).length || 1; return `${p.id === ctx.profile.id ? 'this window · ' : ''}${plural(n, 'space')}`; };
    const groupOf = p => m.groupOf?.[p.id] ?? p.group ?? 'No group';
    const groups = [...new Set(all.filter(p => !pinned.has(p.id)).map(groupOf))].sort((a, b) => (a === 'No group') - (b === 'No group'));
    const list = (ps, label) => `<ul class="idd-plist" aria-label="${esc(label)}">${ps.map(p => (m.open === p.id ? `<li>${profileBox(ctx, p, m)}</li>` : profileLine(ctx, p, metaOf(p)))).join('')}</ul>`;
    const pins = `<h2 class="idd-gh idd-gh-first">Pinned</h2>${list(all.filter(p => pinned.has(p.id)), 'Pinned')}`;
    const gs = groups.map(g => {
      const ps = all.filter(p => !pinned.has(p.id) && groupOf(p) === g), open = m.group === g;
      return `<h2 class="idd-gh"><button type="button" class="idd-gbtn" data-act="group-toggle" data-group="${esc(g)}" aria-expanded="${open}">${esc(g)} · ${ps.length} ${icon(open ? 'chevron' : 'right', 16)}</button></h2>
        ${open ? `${grouped && g === groups[0] ? '<p class="idd-truth">Groups only sort this list. Profiles in a group share nothing.</p>' : ''}${list(ps, g)}` : ''}`;
    }).join('');
    return m.q ? results41(ctx, m, all, metaOf) : `${pins}${gs}`;
  }
  const many41 = (ctx, m, grouped) => `${head41(`<input type="search" class="idd-find dn-page-search" data-act="find" aria-label="Find a Profile" placeholder="Find a Profile" value="${esc(m.q ?? '')}">`)}<section class="dn-page-section idd-results" aria-label="Profiles">${browse41(ctx, m, grouped)}</section>${newProfile()}`;
  function results41(ctx, m, all, metaOf) {
    const q = m.q.toLowerCase();
    const hits = all.filter(p => `${p.name} ${p.account} ${p.group ?? ''}`.toLowerCase().includes(q) || spacesOf(ctx, p.id).some(s => s.name.toLowerCase().includes(q)));
    if (!hits.length) return `<p class="idd-truth">No Profile or space is called “${esc(m.q)}”.</p>`;
    return `<ul class="idd-plist" aria-label="Found">${hits.slice(0, 8).map(p => { const s = spacesOf(ctx, p.id).find(x => x.name.toLowerCase().includes(q) && !p.name.toLowerCase().includes(q));
      return `${profileLine(ctx, p, metaOf(p))}${s ? `<li class="idd-hit">› <span data-heft="content">${esc(s.name)}</span></li>` : ''}`; }).join('')}</ul>`;
  }
  // Project resume: one named destination; the default comes from project.defaultSpace.
  function resume41(ctx, s, m) {
    const pj = proj(ctx, 'halden');
    const ex = ctx.settings.explain('project.defaultSpace', { scope: 'project' });
    const def = ctx.settings.get('project.defaultSpace');
    const usable = projectSpaces(ctx, pj.id).filter(x => !m.retired?.has(x.id) && x.profile !== m.unavailable);
    const target = def && def !== 'last' ? usable.find(x => x.id === def) : (s === id('Project resume needs a default') ? null : usable.find(x => x.id === 'studio-halden'));
    const label = t => `Resume ${nameOf(prof(ctx, t.profile))} · ${t.name}`;
    let top;
    if (s === id('Project resume needs a default')) {
      const btn = target ? `<p class="idd-resume-row"><button type="button" class="dk-btn dk-primary" data-act="resume" data-space="${esc(target.id)}">${K.mark(prof(ctx, target.profile), 16)} ${esc(label(target))}</button> <span class="idd-meta">this Project’s default</span></p>` : '';
      top = `<p class="idd-say"><span data-heft="content">${esc(pj.name)}</span> has nothing to resume: its last space, Bank review, was retired.</p>${btn}
        <div class="idd-defaults" data-setting-row="project.defaultSpace"><p class="idd-meta">This Project opens in: ${esc(ex.text)}</p>
        ${usable.map(x => `<div class="idd-defrow"><span>${esc(nameOf(prof(ctx, x.profile)))} · <span data-heft="content">${esc(x.name)}</span></span><button type="button" class="dk-btn" data-setting="project.defaultSpace" data-act="set-default" data-space="${esc(x.id)}" aria-pressed="${def === x.id}" aria-label="Resume here by default: ${esc(nameOf(prof(ctx, x.profile)))} · ${esc(x.name)}">Resume here by default</button></div>`).join('')}</div>`;
    } else if (s === id('Other Project spaces')) {
      top = `<p class="idd-receipt" role="status">Resumed ${esc(nameOf(ctx.profile))} · ${esc(ctx.space.name)}. The other spaces were not reopened.</p>`;
    } else {
      top = target ? `<p class="idd-resume-row"><button type="button" class="dk-btn dk-primary" data-act="resume" data-space="${esc(target.id)}">${K.mark(prof(ctx, target.profile), 16)} ${esc(label(target))}</button> <span class="idd-meta">Brings its window forward. Other windows stay as they are.</span></p>` : '';
    }
    const right = x => (s === id('Other Project spaces') && x.id !== ctx.space.id ? 'not reopened' : undefined);
    return `${pageTitle(icon('person', 20), `<span data-heft="content">${esc(pj.name)}</span>`)}<div class="dn-page-section">${top}${projectBoxes(ctx, pj, m, { right, more: false })}</div>`;
  }
  function render41(ctx, s, m) {
    if (noProject(ctx) && RESUME_STATES.includes(s)) s = id('Few Profiles');
    if (RESUME_STATES.includes(s)) return resume41(ctx, s, m);
    if (m.deleting) return `${head41('')}<div class="dn-page-section">${preflight(ctx, prof(ctx, m.deleting))}</div>`;
    if (s === id('Many Profiles') || s === id('Grouped')) return many41(ctx, m, s === id('Grouped'));
    if (s === id('Single Profile')) {
      return `${head41('')}<div class="dn-page-section">${profileBox(ctx, prof(ctx, ctx.profile.id), m)}</div>${newProfile('<span class="idd-under">Want separate saved logins? A new Profile starts empty.</span>')}`;
    }
    const order = [ctx.profile, ...ctx.data.profiles.filter(p => p.id !== ctx.profile.id)].map(p => prof(ctx, p.id));
    const nothingHere = s === id('Nothing to resume');
    const pjNothing = nothingHere && !noProject(ctx) ? `<p class="idd-say"><span data-heft="content">Q1 hiring</span> has nothing to resume yet. <button type="button" class="dk-btn" data-act="pick-space">Pick a space…</button></p>` : '';
    // Only the window's Profile and the one the state is about stay open; the others are lines (measured: all open
    // was amber at 960). A closed line opens in place.
    const focus = { [id('Profile resume available')]: 'personal', [id('Temporary Profile unavailability')]: 'halden', [id('Nothing to resume')]: 'halden' }[s];
    const isOpen = p => p.id === ctx.profile.id || p.id === focus || m.open === p.id;
    const meta = p => `${plural(spacesOf(ctx, p.id).length, 'space')}${p.managed ? ' · managed' : ''}`;
    let html = '', run = [];
    const flush = () => { if (run.length) html += `<ul class="idd-plist" aria-label="Other Profiles">${run.join('')}</ul>`; run = []; };
    for (const p of order) {
      if (!isOpen(p)) { run.push(profileLine(ctx, p, meta(p))); continue; }
      flush();
      html += profileBox(ctx, p, m, { resume: p.id === focus && s === id('Profile resume available'), unavailable: p.id === focus && s === id('Temporary Profile unavailability'), nothing: p.id === focus && nothingHere });
    }
    flush();
    return `${head41('')}<div class="dn-page-section">${pjNothing}${html}</div>${newProfile()}`;
  }

  Dunton.view({
    id: '41-profile-groups', variant: 'd', name: 'One box is one Profile', familiar: 'chrome',
    states: ST41, quietState: id('Few Profiles'), taskState: id('Many Profiles'),
    slot: 'page', settings: ['project.defaultSpace'],
    keys: ['Escape', 'Slash'],
    mount(ctx) {
      const m = {};
      const draw = () => { ctx.root.innerHTML = pageWrap(render41(ctx, ctx.state, m)); };
      const redrawResults = () => { const r = ctx.root.querySelector('.idd-results'); if (r) r.innerHTML = browse41(ctx, m, ctx.state === id('Grouped')); };
      arrows(ctx);
      ctx.settings.on('project.defaultSpace', () => { const f = document.activeElement?.dataset?.space; draw(); if (f) focusFirst(ctx, `[data-act="set-default"][data-space="${f}"]`); });
      ctx.root.addEventListener('input', e => { if (e.target.dataset.act === 'find') { m.q = e.target.value; redrawResults(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
        const a = b.dataset.act;
        if (a === 'open-space') return b.dataset.space ? openSpace(ctx, b.dataset.space) : undefined;
        if (a === 'box-menu') return boxMenu(ctx, b, m, draw);
        if (a === 'open-profile') { m.open = m.open === b.dataset.profile ? null : b.dataset.profile; draw(); return focusFirst(ctx, `[aria-label="${CSS.escape(prof(ctx, b.dataset.profile).name)} Profile"] .idd-lbtn, [data-profile="${b.dataset.profile}"]`); }
        if (a === 'group-toggle') { m.group = m.group === b.dataset.group ? null : b.dataset.group; draw(); return focusFirst(ctx, `[data-group="${CSS.escape(b.dataset.group)}"]`); }
        if (a === 'new-profile') return ctx.go('12-create-profile', { state: 'create' });
        if (a === 'profile-resume') { const p = prof(ctx, b.dataset.profile); ctx.toast(`Reopened ${nameOf(p)}’s windows. Only ${nameOf(p)}’s spaces came back.`); return; }
        if (a === 'retry') return ctx.toast('Still not available. Nothing was moved.');
        if (a === 'pick-space') return ctx.go('40-space-binding', { state: id('No Project space') });
        if (a === 'resume') { ctx.shell.spaces.activate(b.dataset.space); ctx.announce(b.textContent.trim()); return ctx.go('41-profile-groups', { state: id('Other Project spaces') }); }
        if (a === 'set-default') {
          const sp = ctx.shell.spaces.list().find(x => x.id === b.dataset.space);
          return ctx.settings.set('project.defaultSpace', sp.id, { scope: 'project', toast: `${proj(ctx, 'halden').name} now resumes in ${nameOf(prof(ctx, sp.profile))} · ${sp.name}` });
        }
        if (a === 'cancel-delete') { m.deleting = null; draw(); return focusFirst(ctx, 'h1'); }
        if (a === 'confirm-delete') { m.deletedP = m.deleting; m.deleting = null; draw(); return ctx.announce(`${prof(ctx, m.deletedP).name} was deleted.`); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.keys(m).forEach(k => delete m[k]);
          if (s === id('Grouped')) m.group = 'Clients';
          if (s === id('Project resume needs a default')) m.retired = new Set(['studio-halden-review']);
          if (s === id('Deletion')) m.deleting = 'halden';
          if (s === id('Other Project spaces') && ctx.space.project !== 'halden') ctx.shell.spaces.activate('studio-halden');
          draw();
          focusFirst(ctx, m.deleting ? '[data-act="cancel-delete"]' : 'h1');
        },
        update: draw,
        onKey(c) {
          if (c === 'Slash') { const f = ctx.root.querySelector('.idd-find'); const ae = document.activeElement; if (!f || (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) return false; f.focus(); return true; }
          if (c !== 'Escape') return false;
          if (m.deleting) { m.deleting = null; draw(); focusFirst(ctx, 'h1'); return true; }
          if (m.q) { m.q = ''; draw(); focusFirst(ctx, '.idd-find'); return true; }
          return false;
        },
      };
    },
  });
  // The Project menu reaches resume: the item names the destination before it opens.
  Dunton.frameHook({ view: '41-profile-groups', variant: 'd', hook: 'menu', menu: 'project',
    items: info => (info.project ? [{ label: 'Spaces and resume…', act: 'spaces' }] : []),
    onPick: (item, info) => info.go('41-profile-groups', { state: id('Project resume available') }) });

  // ══════════ 43 · Per-Profile isolation (one box as a page) ══════════
  const ST43 = S(['Scoped list', 'Same-Profile spaces', 'Storage usage', 'Clear data', 'Permissions', 'Extensions', 'History and downloads', 'Session restore',
    'Ephemeral contexts (later, gated)', { id: 'personas-later-gated', label: 'Sign-ins (later, gated)' }, 'Protected Profile (later, gated)', 'Locked Profile',
    'Hidden and locked Profile', 'Temporarily unavailable Profile', 'Profile deletion preflight', 'Profile deleted',
    { id: 'managed-extensions', label: 'Extensions · managed Halden (difficult)' }]);
  const SEC = { spaces: id('Same-Profile spaces'), storage: id('Storage usage'), perms: id('Permissions'), ext: id('Extensions'), hist: id('History and downloads'), session: id('Session restore'),
    private: id('Ephemeral contexts (later, gated)'), signins: 'personas-later-gated', protect: id('Protected Profile (later, gated)') };
  const SITES = ['figma.com', 'linear.app', 'github.com', 'slack.com'];

  // FS14: the Profile is the page title; a section is one h2 under it. The crumb above the title leads back.
  function sectionHead(ctx, p, title, extra = '') {
    return `<div class="idd-sec-h"><h2 class="idd-sec-t">${esc(title)}</h2>${extra}</div>`;
  }
  function list43(ctx, p, s) {
    const st = ctx.data.profileStats?.[p.id] ?? {}, sp = spacesOf(ctx, p.id);
    const rows = [
      ['spaces', 'Spaces', plural(sp.length, 'space')],
      ['storage', 'Saved logins and site data', st.storage ?? ''],
      ['perms', 'Site permissions', plural(st.permissions ?? 0, 'site')],
      ['ext', 'Extensions', String((p.extensions ?? []).length)],
      ['hist', 'History and downloads', ''],
      ['session', 'Reopen last session', plural(st.windows ?? 0, 'window')],
      ...(s === SEC.signins ? [['signins', 'Sign-ins', plural((ctx.data.signInsByProfile?.[p.id] ?? []).length, 'Sign-in')]] : []),
      ...(s === SEC.private ? [['private', 'Private windows', 'none open']] : []),
      ...(s === SEC.protect || s === id('Hidden and locked Profile') ? [['protect', 'Protection', 'Locked']] : []),
    ];
    return `<p class="idd-truth">Everything here is ${esc(nameOf(p))}’s only. All its spaces share it.</p>
      <ul class="idd-secs">${rows.map(([k, l, meta, content]) => `<li><button type="button" class="idd-lbtn" data-act="section" data-sec="${k}"><span class="idd-ln">${esc(l)}</span><span class="idd-meta"${content ? ' data-heft="content"' : ''}>${esc(meta)}</span>${icon('right', 16)}</button></li>`).join('')}</ul>
      <p class="idd-del"><button type="button" class="dk-btn dk-quiet idd-dlink" data-act="ask-delete">Delete ${esc(nameOf(p))}…</button></p>`;
  }
  function perms43(ctx, p) {
    const site = 'figma.com', ex = ctx.settings.explain('site.permissions', { scope: 'site', site }), v = ctx.settings.get('site.permissions', { site });
    const seg = `<div role="radiogroup" class="idd-seg" aria-label="Microphone for ${site}" data-setting="site.permissions"><span class="idd-site" data-heft="content">${site}</span><span class="idd-mic">Microphone</span>
      ${ctx.settings.values('site.permissions').map(o => `<button type="button" role="radio" aria-checked="${v === o.value}" data-act="perm" data-value="${esc(o.value)}" aria-label="${esc(o.label)} microphone for ${site}">${esc(o.label)}</button>`).join('')}
      <span class="idd-src">${esc(ex.text)}</span></div>`;
    const rest = SITES.slice(1).map(x => `<li class="idd-pline-static"><span data-heft="content">${x}</span><span class="idd-meta">Microphone: ${esc(ctx.settings.labelOf('site.permissions', ctx.settings.get('site.permissions', { site: x })))}</span></li>`).join('');
    const st = ctx.data.profileStats?.[p.id] ?? {};
    return `${sectionHead(ctx, p, 'Site permissions', `<p class="idd-meta">${esc(nameOf(p))}’s choices. Other Profiles choose for themselves.</p>`)}${seg}
      <ul class="idd-lines">${rest}</ul><p class="idd-under">${plural(Math.max(0, (st.permissions ?? 4) - SITES.length), 'more site')} · <input type="search" class="idd-find idd-find-s" aria-label="Find a site" placeholder="Find a site"></p>`;
  }
  function storage43(ctx, p, m) {
    const clearing = m.clearing;
    const st = ctx.data.profileStats?.[p.id] ?? {}, sp = spacesOf(ctx, p.id), n = nameOf(p);
    // FS14: the person came here for site data and saved logins, so that is ticked; cached files go with it.
    const pick = m.pick ?? CLEAR_DEFAULT;
    const tick = (k, label) => `<label class="idd-check"><input type="checkbox" data-act="clear-pick" data-pick="${k}" ${pick[k] ? 'checked' : ''}> ${label}</label>`;
    const others = ctx.data.profiles.filter(x => x.id !== p.id).map(x => esc(x.name)).join(' and ');
    const ask = clearing ? `<div class="idd-ask" role="group" aria-label="Clear from ${esc(n)}">
        <p class="idd-gone-h" tabindex="-1">Clear from ${esc(n)}</p><div class="idd-checks">${tick('logins', 'Site data and saved logins')}${tick('cache', 'Cached files (faster loading)')}${tick('offline', 'Offline apps')}</div>
        <p data-signout ${pick.logins ? '' : 'hidden'}>You’ll be signed out of <span data-heft="content">${esc((p.signIns ?? []).join(', '))}</span> in all ${plural(sp.length, `${n} space`)}.</p>
        <p class="idd-meta">${others} are not touched.</p>
        ${K.buttons({ destructive: { label: 'Clear', act: 'do-clear' }, secondary: { label: 'Cancel', act: 'cancel-clear' } })}</div>`
      : `<p class="idd-actions"><button type="button" class="dk-btn" data-act="clear">Clear…</button></p>`;
    return `${sectionHead(ctx, p, 'Saved logins and site data', `<p class="idd-meta">${esc(st.storage ?? '')} in all</p>`)}<p class="idd-say">Signed in to <span data-heft="content">${esc((p.signIns ?? []).join(', '))}</span></p>${ask}`;
  }
  const CLEAR_DEFAULT = { logins: true, cache: true, offline: false };
  function body43(ctx, p, s, m) {
    const n = nameOf(p), st = ctx.data.profileStats?.[p.id] ?? {}, sp = spacesOf(ctx, p.id);
    if (s === SEC.spaces) return `${sectionHead(ctx, p, 'Spaces')}<ul class="idd-lines">${sp.map(x => spaceLine(ctx, x)).join('')}</ul>
      <p class="idd-truth">These spaces share every item on this page. A space sorts windows and links; it keeps no data of its own.</p><p class="idd-under">Need separate saved logins? <button type="button" class="dk-btn" data-act="new-profile">New Profile…</button></p>`;
    if (s === SEC.storage || s === id('Clear data')) return storage43(ctx, p, m);
    if (s === SEC.perms) return perms43(ctx, p);
    if (s === SEC.ext || s === 'managed-extensions') {
      const managed = !!p.managed;
      const rows = (p.extensions ?? []).map(x => `<li class="idd-pline-static"><span data-heft="content">${esc(x)}</span>${managed ? '<span class="idd-meta">Set by Halden Bank IT</span>' : `<button type="button" role="switch" class="dk-switch" aria-checked="${!m.off?.has(x)}" data-act="ext" data-ext="${esc(x)}" aria-label="${esc(x)} in ${esc(n)}"></button>`}</li>`).join('');
      return `${sectionHead(ctx, p, 'Extensions')}<ul class="idd-lines">${rows}</ul><p class="idd-truth">${managed ? `${esc(p.policy)}.` : `On in all ${plural(sp.length, `${n} space`)}. Switching spaces never changes them.`}</p>`;
    }
    if (s === SEC.hist) return `${sectionHead(ctx, p, 'History and downloads')}<p class="idd-say">${esc(n)}’s history and downloads. Each item shows the space it came from. Other Profiles’ items are not here.</p>
      <p class="idd-actions"><button type="button" class="dk-btn" data-act="go" data-to="60-history">Open history</button><button type="button" class="dk-btn" data-act="go" data-to="61-downloads">Open downloads</button></p>`;
    if (s === SEC.session) return `${sectionHead(ctx, p, 'Reopen last session')}<p class="idd-say">${plural(st.windows ?? 0, 'window')} from ${esc(st.lastSession ?? '')}. They reopen in their own spaces: <span data-heft="content">${sp.map(x => esc(x.name)).join(', ')}</span>.</p>
      <p class="idd-actions"><button type="button" class="dk-btn" data-act="reopen">Reopen</button></p>`;
    if (s === SEC.private) return `${sectionHead(ctx, p, 'Private windows')}<p class="idd-say">${esc(n)}’s private windows share one empty set of saved logins and site data. It is erased when the last one closes. They never appear in history or suggestions.</p>
      <p class="idd-actions"><button type="button" class="dk-btn" data-act="private">New private window</button></p>`;
    if (s === SEC.signins) {
      const list = ctx.data.signInsByProfile?.[p.id] ?? [], choice = ctx.data.createChoice ?? [];
      const rows = list.map(x => `<li class="idd-line"><span class="idd-lbtn idd-still"><span class="idd-ln"><span data-heft="content">${esc(x.name)}</span> <span class="idd-meta" data-heft="content">${esc(x.account)}</span></span><span class="idd-meta">${x.default ? 'the Profile’s own account' : ''}</span></span><button type="button" class="dk-iconbtn idd-more" data-act="signin-menu" data-si="${esc(x.id)}" aria-label="More for ${esc(x.name)}" aria-haspopup="menu">${icon('more')}</button></li>`).join('');
      const add = m.adding ? `<div class="idd-ask" role="group" aria-label="Add"><div role="radiogroup" class="idd-kinds" aria-label="What do you want?">${choice.map(c => `<button type="button" role="radio" class="idd-kind" aria-checked="${m.adding === c.id}" data-act="add-kind" data-kind="${esc(c.id)}">${esc(c.label)}<span class="idd-meta idd-block">Makes a ${esc(c.makes)}</span></button>`).join('')}</div>
        ${m.adding === 'sign-in' ? `<label class="idd-field"><span>Name</span><input type="text" aria-label="Name of the new Sign-in" placeholder="Admin, Client A"></label>${K.buttons({ primary: { label: 'Add Sign-in', act: 'add-signin' }, secondary: { label: 'Cancel', act: 'add-cancel' } })}` : ''}</div>`
        : `<p class="idd-actions"><button type="button" class="dk-btn" data-act="add">Add…</button></p>`;
      return `${sectionHead(ctx, p, 'Sign-ins')}<p class="idd-say">A Sign-in is another account on a website inside ${esc(n)}. Passwords, history, bookmarks, extensions and downloads stay ${esc(n)}’s.</p><ul class="idd-lines">${rows}</ul>${add}`;
    }
    if (s === SEC.protect) {
      const ex = ctx.settings.explain('protect.relockOnSwitch', { scope: 'profile' }), on = !!ctx.settings.get('protect.relockOnSwitch');
      const lvl = m.level ?? 'locked';
      return `${sectionHead(ctx, p, 'Protection')}<div role="radiogroup" class="idd-seg idd-seg-wide" aria-label="Protect ${esc(n)}">${[['none', 'Not protected'], ['locked', 'Locked'], ['hidden', 'Hidden and locked']].map(([v, l]) => `<button type="button" role="radio" aria-checked="${lvl === v}" data-act="level" data-value="${v}">${l}</button>`).join('')}</div>
        <p class="idd-say">Stops someone using this Mac while it’s open. It doesn’t stop anyone who can sign in to this Mac, malware, websites or the network. Downloaded files stay ordinary files. ${esc(n)} locks again when the Mac sleeps or locks, and when Dunton restarts.</p>
        <label class="idd-defrow idd-defrow-label" data-setting-row="protect.relockOnSwitch"><span>Ask for Touch ID again when I switch spaces <span class="idd-meta">${esc(ex.source)}</span></span><button type="button" role="switch" class="dk-switch" aria-checked="${on}" data-act="relock" data-setting="protect.relockOnSwitch" aria-label="Ask for Touch ID again when I switch spaces"></button></label>
        <p class="idd-actions"><button type="button" class="dk-btn" data-act="lock-now">Lock protected spaces now</button></p>`;
    }
    return list43(ctx, p, s);
  }
  function render43(ctx, s, m) {
    const scopeId = m.scope ?? ([id('Locked Profile'), id('Temporarily unavailable Profile'), 'managed-extensions'].includes(s) ? 'halden' : ctx.profile.id);
    const p = prof(ctx, scopeId), n = nameOf(p);
    const inSection = Object.values(SEC).includes(s) || s === id('Clear data') || s === 'managed-extensions';
    // One crumb: back to everything in this Profile from a section, back to Profiles from the list.
    const crumb = inSection && s !== id('Hidden and locked Profile')
      ? `<p class="idd-crumb"><button type="button" class="dk-btn dk-quiet" data-act="back43" aria-label="Back to everything in ${esc(n)}">${icon('back', 14)} ${esc(n)}</button></p>`
      : `<p class="idd-crumb"><button type="button" class="dk-btn dk-quiet" data-act="profiles">${icon('back', 14)} Profiles</button></p>`;
    if (s === id('Profile deleted')) return `${crumb}${deletedLine(ctx, p)}`;
    if (m.deleting) return `${crumb}<h1 class="sr-only" tabindex="-1">Delete ${esc(p.name)}</h1>${preflight(ctx, p)}`;
    const switcher = `<button type="button" class="dk-btn dk-quiet dn-page-scope" data-act="scope" aria-haspopup="menu">Switch Profile ${icon('chevron', 14)}</button>`;
    const title = (status, right = switcher) => `<header class="dn-page-title">${K.mark(p, 20)}<h1 tabindex="-1" data-heft="content">${esc(p.name)}</h1>${right}</header><p class="dn-page-status">${status}</p>`;
    const account = `<span data-heft="content">${esc(p.account)}</span>${p.managed ? ' · managed by Halden Bank IT' : ''}`;
    if (s === id('Locked Profile') && !m.opened) return `${crumb}${title(`${icon('lock', 14)} Locked. Nothing in ${esc(n)} shows until you open it.`, '')}<div class="dn-page-actions"><button type="button" class="dk-btn dk-primary" data-act="touch">Open with Touch ID</button></div>`;
    if (s === id('Temporarily unavailable Profile')) return `${crumb}${title('Can’t be opened right now.', '')}<section class="dn-page-section"><p class="idd-say">Its windows are paused: they can’t load, send, download or upload. Links that open here wait. Everything comes back as it was when it returns.</p><div class="dn-page-actions"><button type="button" class="dk-btn" data-act="retry">Try again</button></div></section>`;
    const hidden = s === id('Hidden and locked Profile') ? `<p class="idd-under"><button type="button" class="idd-pline" data-act="hidden">${icon('eyeOff', 18)}<span class="idd-pn">Hidden spaces</span>${icon('right', 16)}</button></p>` : '';
    const under = s === SEC.session ? `<p class="idd-under">Only ${esc(n)}’s windows come back.</p>` : s === SEC.private ? '<p class="idd-under">Guest windows belong to no Profile.</p>' : '';
    const receipt = m.cleared ? `<p class="idd-receipt" role="status">Cleared from ${esc(n)}.${m.cleared === 'logins' ? ` You’re signed out of ${plural((p.signIns ?? []).length, 'site')}.` : ''}</p>` : '';
    return `${crumb}${title(account)}<section class="dn-page-section">${receipt}${body43(ctx, p, s, m)}${under}${hidden}</section>`;
  }

  Dunton.view({
    id: '43-isolation', variant: 'd', name: 'One box is one Profile', familiar: 'chrome',
    states: ST43, quietState: id('Scoped list'), taskState: id('Clear data'),
    slot: 'page', settings: ['site.permissions', 'protect.relockOnSwitch'],
    keys: ['Escape'],
    mount(ctx) {
      const m = {};
      const draw = () => { ctx.root.innerHTML = pageWrap(render43(ctx, ctx.state, m)); };
      const go = state => ctx.go('43-isolation', { state });
      arrows(ctx);
      for (const sid of ['site.permissions', 'protect.relockOnSwitch']) ctx.settings.on(sid, () => { const a = document.activeElement?.dataset?.act; draw(); if (a) focusFirst(ctx, a === 'perm' ? '.idd-seg [aria-checked="true"]' : `[data-act="${a}"]`); });
      ctx.root.addEventListener('change', e => {
        if (e.target.dataset.act !== 'clear-pick') return;
        m.pick = { ...(m.pick ?? CLEAR_DEFAULT), [e.target.dataset.pick]: e.target.checked };
        ctx.root.querySelector('[data-signout]')?.toggleAttribute('hidden', !m.pick.logins);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b || b.tagName === 'INPUT') return;
        const a = b.dataset.act, p = prof(ctx, m.scope ?? ([id('Locked Profile'), id('Temporarily unavailable Profile'), 'managed-extensions'].includes(ctx.state) ? 'halden' : ctx.profile.id)), n = nameOf(p);
        if (a === 'profiles') return ctx.go('41-profile-groups', { state: id('Few Profiles') });
        if (a === 'back43') return go(id('Scoped list'));
        if (a === 'section') { const sec = b.dataset.sec; return go(SEC[sec]); }
        if (a === 'open-space') return openSpace(ctx, b.dataset.space);
        if (a === 'new-profile') return ctx.go('12-create-profile', { state: 'create' });
        if (a === 'scope') {
          const hide = ctx.state === id('Hidden and locked Profile') ? 'halden' : null;
          return ctx.openMenu([...ctx.data.profiles.filter(x => x.id !== hide).map(x => ({ label: x.name, role: 'menuitemradio', checked: x.id === p.id, pid: x.id })), { heading: 'Each Profile keeps its own. There is no combined view.' }],
            { at: b, label: 'Profile shown', onPick: it => { m.scope = it.pid; m.clearing = false; draw(); focusFirst(ctx, '[data-act="scope"]'); } });
        }
        if (a === 'perm') return ctx.settings.set('site.permissions', b.dataset.value, { site: 'figma.com', toast: `Microphone for figma.com in ${n}: ${ctx.settings.labelOf('site.permissions', b.dataset.value)}` });
        if (a === 'relock') return ctx.settings.set('protect.relockOnSwitch', !ctx.settings.get('protect.relockOnSwitch'), { scope: 'profile', toast: ctx.settings.get('protect.relockOnSwitch') ? `${n} no longer asks when you switch spaces` : `${n} asks for Touch ID when you switch spaces` });
        if (a === 'clear') { m.clearing = true; draw(); return focusFirst(ctx, '.idd-ask .idd-gone-h'); }
        if (a === 'cancel-clear') { m.clearing = false; draw(); return focusFirst(ctx, '[data-act="clear"]'); }
        if (a === 'do-clear') { m.clearing = false; m.cleared = m.pick?.logins ? 'logins' : 'data'; draw(); return ctx.announce(`Cleared from ${n}.`); }
        if (a === 'ext') { m.off = m.off ?? new Set(); const x = b.dataset.ext; const was = m.off.has(x); was ? m.off.delete(x) : m.off.add(x); draw(); return ctx.toast(`${x} is ${was ? 'on' : 'off'} in every ${n} space`, { undo: () => { was ? m.off.add(x) : m.off.delete(x); draw(); } }); }
        if (a === 'go') return ctx.go(b.dataset.to, {});
        if (a === 'reopen') return ctx.toast(`Reopened ${n}’s windows in their own spaces`);
        if (a === 'private') return ctx.toast(`A private window on ${n} opened`);
        if (a === 'signin-menu') {
          const si = (ctx.data.signInsByProfile?.[p.id] ?? []).find(x => x.id === b.dataset.si);
          return ctx.openMenu([{ label: `Open as ${si.name}`, act: 'open' }, { label: `Sign out everywhere (${si.name})`, act: 'out' }, ...(si.default ? [] : [{ label: `Delete ${si.name}…`, act: 'del' }])],
            { at: b, label: si.name, onPick: it => ctx.toast(it.act === 'open' ? `Opened as ${si.name}` : it.act === 'out' ? `Signed out of ${si.name} on every site. Other Sign-ins are untouched.` : `${si.name} and its saved logins will be removed. Passwords and history stay.`) });
        }
        if (a === 'add') { m.adding = 'sign-in'; draw(); return focusFirst(ctx, '.idd-kind[aria-checked="true"]'); }
        if (a === 'add-kind') { if (b.dataset.kind === 'profile') return ctx.go('12-create-profile', { state: 'create' }); m.adding = 'sign-in'; return draw(); }
        if (a === 'add-cancel') { m.adding = null; return draw(); }
        if (a === 'add-signin') { const v = ctx.root.querySelector('input[aria-label="Name of the new Sign-in"]')?.value.trim(); m.adding = null; draw(); return ctx.toast(v ? `Added the Sign-in “${v}” to ${n}` : 'Give it a name first'); }
        if (a === 'level') { m.level = b.dataset.value; return draw(); }
        if (a === 'lock-now') return go(id('Locked Profile'));
        if (a === 'touch') { m.opened = true; draw(); return focusFirst(ctx, 'h1'); }
        if (a === 'hidden') return ctx.toast('macOS asks for Touch ID before anything here is shown');
        if (a === 'retry') return ctx.toast('Still not available. Nothing was moved.');
        if (a === 'ask-delete') { m.deleting = true; draw(); return focusFirst(ctx, '[data-act="cancel-delete"]'); }
        if (a === 'cancel-delete') { m.deleting = false; draw(); return focusFirst(ctx, '[data-act="ask-delete"]'); }
        if (a === 'confirm-delete') return go(id('Profile deleted'));
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.keys(m).forEach(k => delete m[k]);
          if (s === id('Clear data')) m.clearing = true;
          if (s === id('Profile deletion preflight')) m.deleting = true;
          draw();
          focusFirst(ctx, m.deleting ? '[data-act="cancel-delete"]' : m.clearing ? '.idd-ask .idd-gone-h' : 'h1');
        },
        update: draw,
        onKey(c) {
          if (c !== 'Escape') return false;
          if (m.clearing) { m.clearing = false; draw(); focusFirst(ctx, '[data-act="clear"]'); return true; }
          if (m.deleting) { m.deleting = false; draw(); focusFirst(ctx, '[data-act="ask-delete"]'); return true; }
          if (m.adding) { m.adding = null; draw(); return true; }
          return false;
        },
      };
    },
  });
})();
