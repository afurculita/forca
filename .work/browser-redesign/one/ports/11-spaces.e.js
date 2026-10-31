// 11 Spaces and Profiles · E Lanes (Opus), ported to the one prototype. The round-1 pick.
// Round 1: 11-spaces/e-lanes.html. Each Profile is a lane; its spaces sit side by side in it. ⌃⇧← / ⌃⇧→ moves
// between the spaces of one Profile and stops at the Profile's edge (a band says why). The Spaces page shows every
// lane at once; spaces are live pictures you open, move Views between, rename, link and retire in place.
// Synthesis § 4 (11-E) applied: "uses its sign-ins as they are" said once in the header; a lane is mark, name and
// spaces, with counts only on focus; one Profile button replaces the three Profile controls; a real space ⋯ menu
// (Open, Rename, Move a View, Project, Browser frame, Retire) where the ellipsis never retires; targets ≥ 24 px;
// the sign-in consequence shows on the destination lane during a move. The swipe moved off ⌃←/→ (macOS desktops).
(() => {
  const { esc, icon, mark, short } = DuntonKit;
  const STATES = [
    { id: 'overview', label: 'All spaces · three lanes' },
    { id: 'move-view', label: 'Move a View to another Profile' },
    { id: 'menu', label: 'Space ⋯ menu · Browser frame for this space' },
    { id: 'frame-profile', label: 'Profile menu · Browser frame for Studio' },
    { id: 'create', label: 'New space in a lane' },
    { id: 'retire', label: 'Retire a space' },
    { id: 'rename', label: 'Rename in place' },
    { id: 'link', label: 'Link a space to a Project' },
    { id: 'wall', label: 'Swipe stops at the Profile' },
    { id: 'swipe', label: 'Swipe to the next space' },
    { id: 'unavailable', label: 'Profile unavailable' },
    { id: 'one-profile', label: 'Only one Profile' },
  ];
  const SWIPE = ['Control+Shift+ArrowLeft', 'Control+Shift+ArrowRight'];

  Dunton.view({
    id: '11-spaces', variant: 'e', name: 'Lanes', familiar: 'arc',
    slot: { default: 'page', wall: 'band', swipe: 'band' },
    states: STATES, quietState: 'overview', taskState: 'move-view',
    settings: ['frame.profile', 'frame.space'],
    summonKeys: SWIPE, summonState: 'swipe',
    keys: [...SWIPE, 'Escape'],
    mount(ctx) {
      const { data } = ctx;
      const m = { sel: null, mode: null, target: null, create: null, linkSel: null, move: null, broken: null, one: false, wall: false, swiped: null, names: {}, links: {}, retired: new Set(), order: [] };
      const P = id => data.profiles.find(p => p.id === id);
      const J = id => data.projects.find(p => p.id === id);
      const spaces = () => {
        const list = ctx.shell.spaces.list().filter(s => !m.retired.has(s.id)).map(s => ({ ...s, name: m.names[s.id] ?? s.name, project: s.id in m.links ? m.links[s.id] : s.project }));
        list.forEach(s => { if (!m.order.includes(s.id)) m.order.push(s.id); });
        return list.sort((a, b) => m.order.indexOf(a.id) - m.order.indexOf(b.id));
      };
      const S = id => spaces().find(s => s.id === id);
      const spacesOf = pid => spaces().filter(s => s.profile === pid);
      const here = () => ctx.shell.spaces.current();
      const tabsOf = sid => (sid === here() ? ctx.shell.tabs.list() : (data.views[sid] ?? []));
      const lanes = () => (m.one ? [ctx.profile] : data.profiles);
      const signedIn = (pid, site) => { const n = data.sites[site]?.name; return !!n && (P(pid).signIns ?? []).some(s => s.startsWith(n)); };
      const host = url => String(url).split('/')[0];
      const views = n => `${n} View${n === 1 ? '' : 's'}`;
      const isBand = () => ctx.state === 'wall' || ctx.state === 'swipe';

      // ---------- the Spaces page ----------
      // A space's picture is its first View's page, issued by the core (a content region), scaled from outside.
      const pics = new Map();
      function picture(s) {
        const v = tabsOf(s.id)[0];
        return `<span class="ln-pic" inert>${v ? `<span class="ln-pic-page" data-pic="${esc(s.id)}"></span>` : '<span class="ln-pic-empty">No Views yet</span>'}</span>`;
      }
      function fillPictures() {
        ctx.root.querySelectorAll('[data-pic]').forEach(slot => {
          const v = tabsOf(slot.dataset.pic)[0]; if (!v) return;
          const key = `${slot.dataset.pic}|${v.url}`;
          if (!pics.has(key)) pics.set(key, ctx.contentRegion('web-page', { site: v.site, title: v.title, url: v.url }));
          slot.append(pics.get(key));
        });
      }
      function thumb(s) {
        if (m.mode === 'retire' && m.target === s.id) return retireCard(s);
        const isHere = s.id === here(), j = s.project ? J(s.project) : null, renaming = m.mode === 'rename' && m.target === s.id;
        const tabs = tabsOf(s.id), carrying = m.move && m.move.i != null, src = carrying && m.move.from === s.id;
        return `<li class="ln-thumb${m.sel === s.id ? ' ln-sel' : ''}${src ? ' ln-src' : ''}" data-tsid="${esc(s.id)}">
          <button type="button" class="ln-open" data-open="${esc(s.id)}" ${m.broken === s.profile ? 'disabled' : ''} aria-label="${carrying && !src ? `Move here: ${esc(s.name)}` : `Open ${esc(s.name)}`}, in ${esc(P(s.profile).name)}${isHere ? ', this Window' : ''}"></button>${picture(s)}
          <div class="ln-cap">${renaming ? `<input class="ln-rn" type="text" value="${esc(s.name)}" aria-label="New name for ${esc(s.name)}">` : `<b data-heft="content">${esc(s.name)}</b>${isHere ? '<span class="ln-here" data-text="meta">This Window</span>' : ''}<button type="button" class="dk-iconbtn ln-more" data-more="${esc(s.id)}" aria-label="More for ${esc(s.name)}" aria-haspopup="menu">${icon('more')}</button>`}</div>
          <p class="ln-meta" data-text="meta">${views(tabs.length)}${j ? ` · <span data-heft="content">${esc(j.name)}</span>` : ''}</p>
          <span class="ln-chips">${tabs.slice(0, 6).map((v, i) => `<span class="ln-chip" draggable="true" data-chip="${i}" data-from="${esc(s.id)}" title="${esc(v.title)} · drag to another space">${DuntonKit.fav(v.site)}</span>`).join('')}</span>
        </li>`;
      }
      function retireCard(s) {
        const p = P(s.profile), j = s.project ? J(s.project) : null;
        return `<li class="ln-card" role="group" aria-label="Retire ${esc(s.name)}">
          <p class="ln-q">Retire “<span data-heft="content">${esc(s.name)}</span>”? Its Window and ${views(tabsOf(s.id).length)} close.</p>
          <p class="ln-say">Nothing leaves ${esc(short(p))}: pages stay in its history, sign-ins stay.${j ? ` ${esc(j.name)} keeps its ${j.counts.sources} sources.` : ''}</p>
          <div class="ln-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep</button><button type="button" class="dk-btn ln-danger" data-act="retire">Retire space</button></div></li>`;
      }
      function createCard(pid) {
        return `<li class="ln-card" role="group" aria-label="New space in ${esc(P(pid).name)}">
          <label class="ln-label" for="ln-cname">New space in ${esc(short(P(pid)))}</label><input id="ln-cname" class="ln-input" type="text" value="${esc(m.create.name)}" placeholder="For example: Q4 pricing page" autocomplete="off">
          <label class="ln-label" for="ln-cproj">Project</label><select id="ln-cproj" class="ln-input"><option value="">None</option>${data.projects.filter(j => !j.archived).map(j => `<option value="${j.id}" ${m.create.proj === j.id ? 'selected' : ''}>${esc(j.name)}</option>`).join('')}</select>
          <div class="ln-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="create">Create and open</button></div></li>`;
      }
      function moveNote(p) {
        if (!m.move || m.move.i == null) return '';
        const v = tabsOf(m.move.from)[m.move.i], same = p.id === S(m.move.from).profile;
        if (same) return `<span class="ln-note">Same sign-ins</span>`;
        return `<span class="ln-note">${signedIn(p.id, v.site) ? `Its own ${esc(host(v.url))} sign-in` : `Opens signed out of ${esc(host(v.url))}`}</span>`;
      }
      function confirmMove(p) {
        const v = tabsOf(m.move.from)[m.move.i], fp = P(S(m.move.from).profile), to = S(m.move.to);
        return `<div class="ln-confirm" role="group" aria-label="Move to another Profile">
          <p class="ln-q">Move “<span data-heft="content">${esc(v.title)}</span>” to ${esc(to.name)}?</p>
          <p class="ln-say">${esc(short(p))} ${signedIn(p.id, v.site) ? `uses its own ${esc(host(v.url))} sign-in.` : `isn’t signed in to ${esc(host(v.url))}, so the page opens signed out.`} ${signedIn(fp.id, v.site) ? `${esc(short(fp))} keeps its sign-in. ` : ''}Nothing is copied.</p>
          <div class="ln-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep it in ${esc(S(m.move.from).name)}</button><button type="button" class="dk-btn dk-primary" data-act="do-move">Move and open ${esc(short(p))}</button></div></div>`;
      }
      function lane(p) {
        const list = spacesOf(p.id), broken = m.broken === p.id;
        const head = `<div class="ln-head">
          <button type="button" class="ln-pf" data-pf="${p.id}" aria-haspopup="menu" aria-label="${esc(p.name)} Profile">${mark(p, 20)}<b>${esc(p.name)}</b>${icon('chevron', 14)}</button>
          ${p.managed ? `<span class="ln-meta" data-text="meta">${icon('lock', 12)} Managed by Halden Bank IT</span>` : ''}
          ${!broken && !m.move ? `<span class="ln-meta ln-count" data-text="meta">${p.signIns.length} sign-ins · ${p.extensions.length} extension${p.extensions.length === 1 ? '' : 's'}</span>` : ''}
          ${moveNote(p)}
        </div>`;
        if (broken) return `<section class="ln-lane" aria-label="${esc(p.name)} Profile">${head}<div class="ln-broken" role="status"><p class="ln-q">${icon('warning', 15)} ${esc(short(p))} can’t open right now</p><p class="ln-say">Dunton can’t read its folder on this Mac. Nothing was deleted.</p><div class="ln-acts ln-left"><button type="button" class="dk-btn" data-act="retry">Try again</button><button type="button" class="dk-btn dk-quiet" data-act="folder">Show folder</button></div></div></section>`;
        const track = list.map(thumb).join('') + (m.mode === 'create' && m.create.pf === p.id ? createCard(p.id) : m.move ? '' : `<li class="ln-thumb"><button type="button" class="ln-ghost" data-new="${p.id}" aria-label="New space in ${esc(p.name)}">${icon('plus', 18)}<span>New space</span></button></li>`);
        return `<section class="ln-lane" data-lane="${p.id}" aria-label="${esc(p.name)} Profile, ${list.length} spaces">${head}
          ${m.move?.to && S(m.move.to)?.profile === p.id ? confirmMove(p) : ''}
          <ul class="ln-track" data-choice-set>${track}</ul></section>`;
      }
      function page() {
        const carrying = m.move && m.move.i != null ? tabsOf(m.move.from)[m.move.i] : null;
        const sub = carrying ? `Moving “<span data-heft="content">${esc(carrying.title)}</span>”. Pick a space. <button type="button" class="dk-link" data-act="cancel">Cancel</button>`
          : m.one ? 'Spaces keep your work apart. They all use Studio’s sign-ins as they are.'
          : 'A Profile keeps its own sign-ins. Its spaces use them as they are.';
        return `<div class="ln">
          <header class="ln-top"><h1>Spaces</h1><p class="ln-sub">${sub}</p>
            <span class="ln-gap"></span><button type="button" class="dk-btn dk-quiet" data-act="add-profile">Add a Profile</button><button type="button" class="dk-btn" data-act="done">Done</button></header>
          <div class="ln-lanes">${lanes().map(lane).join('<hr class="ln-sep">')}</div>
          ${m.one ? '<p class="ln-say ln-onehint">Add a Profile when you need separate sign-ins, like a client’s accounts.</p>' : ''}
        </div>`;
      }
      // ---------- the band: swipe and the Profile's edge ----------
      function band() {
        const p = ctx.profile, list = spacesOf(p.id), s = S(here()), i = list.findIndex(x => x.id === here());
        if (!m.wall) return `<div class="ln-band" role="status">${mark(p, 18)}<b data-heft="content">${esc(s?.name ?? '')}</b><span class="ln-meta" data-text="meta">${i + 1} of ${list.length} in ${esc(short(p))}</span></div>`;
        const others = data.profiles.filter(x => x.id !== p.id).map(x => short(x)).join(' and ');
        return `<div class="ln-band" role="status">${mark(p, 18)}<span><b>End of ${esc(short(p))}.</b> ${esc(others)} have their own sign-ins, so a swipe stops here.</span>
          <button type="button" class="dk-btn dk-quiet" data-act="all">All spaces</button><button type="button" class="dk-iconbtn" data-act="close-band" aria-label="Close">${icon('close')}</button></div>`;
      }

      function draw() {
        const r = ctx.root, a = document.activeElement;
        const keep = a && r.contains(a) ? (a.getAttribute('aria-label') ?? a.id) : null;
        r.innerHTML = isBand() ? band() : page();
        if (isBand()) return;
        fillPictures();
        const rn = r.querySelector('.ln-rn'); if (rn) { rn.focus(); rn.select(); return; }
        const cn = r.querySelector('#ln-cname'); if (cn) { cn.focus(); return; }
        const back = !keep ? null : [...r.querySelectorAll('button, input')].find(el => (el.getAttribute('aria-label') ?? el.id) === keep);
        back?.focus({ preventScroll: true });
      }

      // ---------- behaviour ----------
      function open(sid) {
        if (m.move && m.move.i != null) return place(sid);
        if (m.broken === S(sid)?.profile) return;
        if (sid !== here()) ctx.shell.spaces.activate(sid);
        ctx.go('02-frame', { state: 'rest' });
      }
      function swipe(dir) {
        const list = spacesOf(ctx.profile.id), i = list.findIndex(x => x.id === here()), next = list[i + dir];
        m.wall = !next;
        if (next) ctx.shell.spaces.activate(next.id);
        if (!isBand()) { draw(); if (!next) ctx.announce(`End of ${short(ctx.profile)}. Other Profiles have their own sign-ins.`); return; }
        draw();
        clearTimeout(m.swiped);
        if (next && ctx.summoned) m.swiped = setTimeout(() => ctx.close(), 1600);
      }
      function profileMenu(pid, at) {
        const p = P(pid), isCur = pid === ctx.profile.id, items = [{ heading: `${p.name} · ${p.signIns.length} sign-ins · ${p.extensions.length} extension${p.extensions.length === 1 ? '' : 's'}` }];
        if (isCur) {
          const ex = ctx.settings.explain('frame.profile');
          items.push({ heading: `Browser frame for ${short(p)}: ${ex.text}` },
            { label: 'Same as everywhere', role: 'menuitemradio', checked: ex.stored === undefined, act: 'pf-reset', setting: 'frame.profile' },
            ...ctx.settings.values('frame.profile').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.stored === o.value, act: 'pf-frame', value: o.value, setting: 'frame.profile' })));
        } else items.push({ heading: 'Open one of its spaces to choose its Browser frame' });
        items.push('separator', { label: 'Sign-ins…', act: 'signins' }, p.managed ? { label: 'Extensions are set by Halden Bank IT', act: 'locked' } : { label: 'Extensions…', act: 'extensions' }, { label: 'Add a Profile…', act: 'add-profile' });
        ctx.openMenu(items, { at, label: `${p.name} Profile`, onPick: it => {
          if (it.act === 'pf-frame') return ctx.settings.set('frame.profile', it.value, { toast: `${it.label} for ${short(p)}` });
          if (it.act === 'pf-reset') return ctx.settings.reset('frame.profile', { toast: `${short(p)} uses the frame set for everywhere` });
          if (it.act === 'locked') return ctx.toast('Halden Bank IT sets this Profile’s extensions');
          return act(it.act);
        } });
      }
      function spaceMenu(sid, at) {
        const s = S(sid), isHere = sid === here(), tabs = tabsOf(sid);
        const items = [{ label: 'Open', act: 'open', shortcut: '↵' }, { label: 'Rename', act: 'rename', shortcut: 'R' }];
        if (tabs.length > 1) items.push({ label: 'Move a View…', act: 'move', shortcut: 'M' });
        items.push({ label: s.project ? 'Change Project…' : 'Link to a Project…', act: 'link', shortcut: 'L' });
        if (isHere) {
          const ex = ctx.settings.explain('frame.space');
          items.push('separator', { heading: `Browser frame for this space: ${ex.text}` },
            { label: `Same as ${short(ctx.profile)}`, role: 'menuitemradio', checked: ex.stored === undefined, act: 'frame-reset', setting: 'frame.space' },
            ...ctx.settings.values('frame.space').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.stored === o.value, act: 'frame', value: o.value, setting: 'frame.space' })));
        }
        items.push('separator', { label: 'Retire space…', act: 'retire' });
        ctx.openMenu(items, { at, label: `More for ${s.name}`, onPick: it => pickSpace(sid, it) });
      }
      function pickSpace(sid, it) {
        const s = S(sid);
        if (it.act === 'open') return open(sid);
        if (it.act === 'frame') return ctx.settings.set('frame.space', it.value, { toast: `${it.label} in ${s.name} only` });
        if (it.act === 'frame-reset') return ctx.settings.reset('frame.space', { toast: `${s.name} uses ${short(ctx.profile)}’s frame` });
        if (it.act === 'move') {
          const tabs = tabsOf(sid), at = ctx.root.querySelector(`[data-more="${CSS.escape(sid)}"]`);
          return ctx.openMenu(tabs.map((v, i) => ({ label: v.title, act: 'carry', i })), { at, label: `Move a View from ${s.name}`, onPick: v => { m.move = { from: sid, i: v.i, to: null }; m.sel = sid; draw(); ctx.announce(`Moving ${v.label}. Pick a space.`); } });
        }
        Object.assign(m, { mode: it.act, target: sid, sel: sid, linkSel: it.act === 'link' ? s.project : m.linkSel });
        draw();
        if (it.act === 'link') linkMenu(sid);
      }
      function linkMenu(sid) {
        const s = S(sid), p = P(s.profile), at = ctx.root.querySelector(`[data-more="${CSS.escape(sid)}"]`);
        ctx.openMenu([{ heading: `Link ${s.name}: the Project can open pages here, with ${short(p)}’s sign-ins. Linking moves nothing.` },
          ...data.projects.filter(j => !j.archived).map(j => ({ label: j.name, role: 'menuitemradio', checked: s.project === j.id, act: 'proj', value: j.id })),
          'separator', { label: 'Project routes…', act: 'routes' }], { at, label: `Link ${s.name} to a Project`, onPick: it => {
          m.mode = null;
          if (it.act === 'routes') return ctx.go('40-space-binding', {});
          const prev = s.project; m.links[sid] = it.value; draw();
          ctx.toast(`${s.name} is linked to ${J(it.value).name} · its main space stays ${S(J(it.value).defaultSpace)?.name ?? 'as it is'}`, { undo: () => { m.links[sid] = prev; draw(); } });
        } });
      }
      function place(sid) {
        const s = S(sid);
        if (sid === m.move.from) return;
        if (s.profile === S(m.move.from).profile) return moveView(sid);
        m.move.to = sid; m.sel = sid; draw();
        ctx.root.querySelector('[data-act="do-move"]')?.focus();
      }
      function moveView(to) {
        const from = m.move.from, i = m.move.i, wasHere = here();
        if (from !== here()) ctx.shell.spaces.activate(from);
        const tab = ctx.shell.tabs.list()[i], spec = { title: tab.title, url: tab.url, site: tab.site };
        const cross = S(to).profile !== S(from).profile, toName = S(to).name;
        ctx.shell.tabs.close(tab.id);
        ctx.shell.spaces.activate(to); const nid = ctx.shell.tabs.open(spec);
        if (!cross) ctx.shell.spaces.activate(wasHere);
        m.move = null; m.mode = null; draw();
        ctx.toast(`Moved “${tab.title}” to ${toName}${cross ? ` · now under ${short(P(S(to).profile))}` : ' · same sign-ins'}`, { undo: () => { ctx.shell.spaces.activate(to); ctx.shell.tabs.close(nid); ctx.shell.spaces.activate(from); ctx.shell.tabs.open(spec); ctx.shell.spaces.activate(wasHere); } });
      }
      function retire(sid) {
        const s = S(sid), was = here() === sid;
        m.retired.add(sid);
        if (was) ctx.shell.spaces.activate(spacesOf(s.profile)[0]?.id ?? spaces()[0].id);
        m.mode = null; draw();
        ctx.toast(`Retired ${s.name} · nothing left ${short(P(s.profile))}`, { undo: () => { m.retired.delete(sid); if (was) ctx.shell.spaces.activate(sid); draw(); } });
      }
      function create() {
        const name = (ctx.root.querySelector('#ln-cname')?.value ?? '').trim() || 'New space', proj = ctx.root.querySelector('#ln-cproj')?.value || null, pf = m.create.pf;
        const id = ctx.shell.spaces.create({ project: proj, profile: pf, name });
        if (!id) return ctx.toast('That space could not be made');
        m.mode = null; m.create = null;
        ctx.toast(`${name} is ready · ${short(P(pf))}’s sign-ins work here`);
        open(id);
      }
      function act(a) {
        if (a === 'cancel') { m.mode = null; m.create = null; m.move = null; return draw(); }
        if (a === 'create') return create();
        if (a === 'retire') return retire(m.target);
        if (a === 'do-move') return moveView(m.move.to);
        if (a === 'retry') { const pid = m.broken; m.broken = null; draw(); return ctx.toast(`${short(P(pid))} opened · its spaces are back`); }
        if (a === 'folder') return ctx.toast(`Its folder is ~/Library/Dunton/Profiles/${short(P(m.broken))}`);
        if (a === 'add-profile') return ctx.go('12-create-profile', {});
        if (a === 'signins') return ctx.openSettings({ search: 'sign-ins' });
        if (a === 'extensions') return ctx.go('05-extensions', {});
        if (a === 'done') return ctx.go('02-frame', { state: 'rest' });
        if (a === 'all') return ctx.go('11-spaces', { state: 'overview', variant: 'e' });
        if (a === 'close-band') return ctx.close();
      }

      // ---------- events ----------
      const R = ctx.root;
      R.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t || !R.contains(t)) return;
        if (t.dataset.open) return open(t.dataset.open);
        if (t.dataset.more) { m.sel = t.dataset.more; return spaceMenu(t.dataset.more, t); }
        if (t.dataset.pf) return profileMenu(t.dataset.pf, t);
        if (t.dataset.new) { m.mode = 'create'; m.create = { pf: t.dataset.new, name: '', proj: '' }; return draw(); }
        if (t.dataset.act) return act(t.dataset.act);
      }, { signal: ctx.signal });
      // Counts show on focus through CSS (:focus-within), so focus never redraws the page under a click.
      R.addEventListener('focusin', e => {
        const li = e.target.closest('[data-tsid]');
        if (li) m.sel = li.dataset.tsid;
      }, { signal: ctx.signal });
      // Drag a View's favicon onto another space; drag a picture to reorder inside its lane.
      R.addEventListener('dragstart', e => {
        const c = e.target.closest('.ln-chip'); const th = e.target.closest('[data-tsid]');
        if (c) m.move = { from: c.dataset.from, i: +c.dataset.chip, to: null }; else if (th) m.dragSid = th.dataset.tsid;
        e.dataTransfer.setData('text/plain', 'space'); e.dataTransfer.effectAllowed = 'move';
      }, { signal: ctx.signal });
      R.addEventListener('dragover', e => {
        const th = e.target.closest('[data-tsid]'); if (!th) return;
        const to = S(th.dataset.tsid);
        if ((m.move && m.move.i != null && to.id !== m.move.from) || (m.dragSid && S(m.dragSid).profile === to.profile)) { e.preventDefault(); th.classList.add('ln-drop'); }
      }, { signal: ctx.signal });
      R.addEventListener('dragleave', e => e.target.closest?.('[data-tsid]')?.classList.remove('ln-drop'), { signal: ctx.signal });
      R.addEventListener('drop', e => {
        const th = e.target.closest('[data-tsid]'); if (!th) return; e.preventDefault();
        if (m.dragSid) { const a = m.order.indexOf(m.dragSid); m.order.splice(a, 1); m.order.splice(m.order.indexOf(th.dataset.tsid), 0, m.dragSid); m.dragSid = null; return draw(); }
        if (m.move) place(th.dataset.tsid);
      }, { signal: ctx.signal });
      R.addEventListener('dragend', () => { m.dragSid = null; if (m.move && !m.move.to && ctx.state !== 'move-view') { m.move = null; draw(); } }, { signal: ctx.signal });
      R.addEventListener('keydown', e => {
        const k = e.key;
        if (e.target.matches('.ln-rn')) {
          if (k === 'Enter') { m.names[m.target] = e.target.value.trim() || S(m.target).name; m.mode = null; draw(); ctx.announce(`Renamed to ${m.names[m.target]}`); R.querySelector(`[data-more="${CSS.escape(m.target)}"]`)?.focus(); }
          return;
        }
        if (m.mode === 'create' && k === 'Enter' && e.target.matches('#ln-cname')) { e.preventDefault(); return create(); }
        if (e.target.matches('input, select')) return;
        const cur = e.target.closest('[data-tsid]')?.dataset.tsid;
        const opens = [...R.querySelectorAll('.ln-open:not([disabled]), .ln-ghost')];
        const i = opens.indexOf(e.target.closest('.ln-open, .ln-ghost') ?? opens.find(b => b.dataset.open === m.sel));
        const lanesEls = [...R.querySelectorAll('.ln-track')];
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k) && !e.ctrlKey && !e.metaKey) {
          e.preventDefault(); e.stopPropagation();
          if (e.altKey && cur && (k === 'ArrowLeft' || k === 'ArrowRight')) {
            const same = spacesOf(S(cur).profile).map(s => s.id), j = same.indexOf(cur) + (k === 'ArrowRight' ? 1 : -1);
            if (same[j]) { const a = m.order.indexOf(cur), b = m.order.indexOf(same[j]); [m.order[a], m.order[b]] = [m.order[b], m.order[a]]; draw(); R.querySelector(`[data-open="${CSS.escape(cur)}"]`)?.focus(); ctx.announce(`${S(cur).name} moved ${k === 'ArrowRight' ? 'right' : 'left'}`); }
            return;
          }
          if (k === 'ArrowLeft' || k === 'ArrowRight') return opens[Math.max(0, Math.min(opens.length - 1, i + (k === 'ArrowRight' ? 1 : -1)))]?.focus();
          const li = lanesEls.findIndex(l => l.contains(opens[i])), next = lanesEls[li + (k === 'ArrowDown' ? 1 : -1)];
          return next?.querySelector('.ln-open:not([disabled]), .ln-ghost')?.focus();
        }
        if (!cur || e.metaKey || e.ctrlKey || e.altKey) return;
        const L = k.toUpperCase(), more = R.querySelector(`[data-more="${CSS.escape(cur)}"]`);
        if (L === 'R') { e.preventDefault(); return pickSpace(cur, { act: 'rename' }); }
        if (L === 'L') { e.preventDefault(); return pickSpace(cur, { act: 'link' }); }
        if (L === 'M') { e.preventDefault(); return pickSpace(cur, { act: 'move' }); }
        if (L === 'N') { e.preventDefault(); m.mode = 'create'; m.create = { pf: S(cur).profile, name: '', proj: '' }; return draw(); }
        if (L === 'P') { e.preventDefault(); return profileMenu(S(cur).profile, R.querySelector(`[data-pf="${S(cur).profile}"]`)); }
        if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); return pickSpace(cur, { act: 'retire' }); }
        if (k === 'ContextMenu') { e.preventDefault(); return spaceMenu(cur, more); }
      }, { signal: ctx.signal });
      for (const id of ['frame.profile', 'frame.space']) ctx.settings.on(id, () => draw());

      const enter = s => {
        clearTimeout(m.swiped);
        Object.assign(m, { sel: here(), mode: null, target: null, create: null, linkSel: null, move: null, broken: null, one: false, wall: false });
        if (s === 'swipe') {
          if (ctx.summonedBy) return swipe(ctx.summonedBy.endsWith('Right') ? 1 : -1);
          m.wall = false; return draw();
        }
        if (s === 'wall') { const list = spacesOf(ctx.profile.id); if (here() !== list[list.length - 1]?.id) ctx.shell.spaces.activate(list[list.length - 1].id); m.wall = true; return draw(); }
        if (s === 'create') { m.mode = 'create'; m.create = { pf: ctx.profile.id, name: 'Q4 pricing page', proj: 'pricing' }; }
        if (s === 'retire') Object.assign(m, { mode: 'retire', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'rename') Object.assign(m, { mode: 'rename', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'move-view') { const tabs = tabsOf(here()); m.move = { from: here(), i: Math.min(1, tabs.length - 1), to: 'personal-lisbon' }; m.sel = 'personal-lisbon'; }
        if (s === 'unavailable') m.broken = 'personal';
        if (s === 'one-profile') m.one = true;
        draw();
        if (s === 'menu') { const b = R.querySelector(`[data-more="${CSS.escape(here())}"]`); if (b) spaceMenu(here(), b); }
        if (s === 'frame-profile') { const b = R.querySelector(`[data-pf="${ctx.profile.id}"]`); if (b) profileMenu(ctx.profile.id, b); }
        if (s === 'link') { m.mode = 'link'; m.target = 'halden-sso'; linkMenu('halden-sso'); }
      };
      return {
        setState: enter,
        update: draw,
        onKey(c) {
          if (SWIPE.includes(c)) { swipe(c.endsWith('Right') ? 1 : -1); return true; }
          if (c === 'Escape') {
            if (m.mode || m.move) { m.mode = null; m.move = null; m.create = null; draw(); return true; }
            return false;
          }
          return false;
        },
        unmount() { clearTimeout(m.swiped); },
      };
    },
  });
})();
