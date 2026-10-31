// 11 Spaces and Profiles · F Rail (Opus), ported to the one prototype.
// Round 1: 11-spaces/f-rail.html. The identity rail (Profile › space › site) and the emblem shapes are the frame's
// now: the kit's Profile marks carry F's shapes (square, circle, shield). What stays here is F's management model:
// one keyboard-first list that rises from the page's bottom-left, where every space hangs under its Profile like
// files under a folder. → (or the Actions button) opens the actions for whatever is picked, and a space's actions
// and a Profile's actions are different lists, because they are different things. Typing turns the list into a
// command line ("new" → New space in Studio / Personal / Halden). ⌘K is the frame's now, so actions moved to →.
(() => {
  const { esc, icon, kbd, mark, short } = DuntonKit;
  const STATES = [
    { id: 'quiet', label: 'Browsing · the frame names the Profile' },
    { id: 'list', label: 'Spaces list · all six' },
    { id: 'space-actions', label: 'Space actions · Browser frame for this space' },
    { id: 'frame-profile', label: 'Profile actions · Browser frame for Studio' },
    { id: 'profile-actions', label: 'Profile actions · Halden locks' },
    { id: 'create', label: 'New space (typed “new”)' },
    { id: 'move-view', label: 'Move a View · sign-in hints' },
    { id: 'move-confirm', label: 'Move across Profiles · confirm' },
    { id: 'retire', label: 'Retire a space' },
    { id: 'rename', label: 'Rename in place' },
    { id: 'link', label: 'Link a space to a Project' },
    { id: 'halden', label: 'Halden window · managed' },
    { id: 'unavailable', label: 'Profile unavailable' },
    { id: 'one-profile', label: 'Only one Profile' },
  ];

  Dunton.view({
    id: '11-spaces', variant: 'f', name: 'Rail', familiar: 'new', slot: 'overlay',
    states: STATES, quietState: 'quiet', taskState: 'list',
    settings: ['frame.profile', 'frame.space'],
    summonKeys: ['Shift+Meta+M'], summonState: 'list',
    keys: ['Escape', 'Shift+Meta+M'],
    mount(ctx) {
      const { data } = ctx;
      const m = { open: false, q: '', sel: null, mode: null, target: null, create: null, move: null, confirm: null, broken: null, one: false, names: {}, links: {}, retired: new Set(), order: [], keys: [] };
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
      const profiles = () => (m.one ? [ctx.profile] : data.profiles);
      const signedIn = (pid, site) => { const n = data.sites[site]?.name; return !!n && (P(pid).signIns ?? []).some(s => s.startsWith(n)); };
      const host = url => String(url).split('/')[0];
      const views = n => `${n} View${n === 1 ? '' : 's'}`;
      const moving = () => (m.move ? tabsOf(here())[m.move.i] : null);

      function commands(q) {
        const v = tabsOf(here())[1] ?? tabsOf(here())[0];
        const all = [
          ...profiles().map(p => ({ key: `cmd:new:${p.id}`, label: `New space in ${p.name}`, run: () => startCreate(p.id), off: m.broken === p.id })),
          ...(v && tabsOf(here()).length > 1 ? [{ key: 'cmd:move', label: `Move “${v.title}” to another space`, run: () => startMove(tabsOf(here()).indexOf(v)) }] : []),
          { key: 'cmd:rename', label: `Rename ${S(here())?.name ?? 'this space'}`, run: () => { Object.assign(m, { mode: 'rename', target: here(), sel: here(), q: '' }); draw(); } },
          { key: 'cmd:add', label: 'Add a Profile', run: () => ctx.go('12-create-profile', {}) },
        ];
        const words = q.split(/\s+/).filter(Boolean);
        return all.filter(c => words.every(w => c.label.toLowerCase().includes(w)));
      }
      function spaceRow(s, last) {
        const isHere = s.id === here(), sel = m.sel === s.id, j = s.project ? J(s.project) : null, broken = m.broken === s.profile;
        if (m.mode === 'rename' && m.target === s.id) return `<div class="rl-sr rl-editing${last ? ' rl-last' : ''}"><input class="rl-rn" type="text" value="${esc(s.name)}" aria-label="New name for ${esc(s.name)}"><span class="rl-meta" data-text="meta">${kbd('↵')} save</span></div>`;
        let right = sel && !broken ? `<span class="rl-meta" data-text="meta">${views(tabsOf(s.id).length)}</span>` : '';
        if (m.move) {
          const v = moving(), same = s.profile === ctx.profile.id;
          right = `<span class="rl-sig">${same ? `${icon('check', 13)} same sign-ins` : signedIn(s.profile, v.site) ? `its own ${esc(host(v.url))} sign-in` : `signed out of ${esc(host(v.url))}`}</span>`;
        }
        return `<button type="button" class="rl-row rl-sr${last ? ' rl-last' : ''}" data-key="${esc(s.id)}" ${sel ? 'data-sel' : ''} ${broken ? 'disabled' : ''} aria-label="${esc(s.name)}, in ${esc(P(s.profile).name)}${isHere ? ', this Window' : ''}">
            <span class="rl-name"><b data-heft="content">${esc(s.name)}</b>${isHere && !m.move ? '<span class="rl-here" data-text="meta">This Window</span>' : ''}${j && !m.move ? `<span class="rl-proj">${icon(j.glyph, 13)}<span data-heft="content">${esc(j.name)}</span></span>` : ''}</span>${right}
          </button>${sel && !broken && !m.move ? `<button type="button" class="dk-iconbtn rl-acts" data-acts="${esc(s.id)}" aria-label="Actions for ${esc(s.name)}" aria-haspopup="menu">${icon('right')}</button>` : ''}`;
      }
      function personRow(p) {
        const k = `pf:${p.id}`, sel = m.sel === k, broken = m.broken === p.id;
        return `<button type="button" class="rl-row rl-prow" data-key="${k}" ${sel ? 'data-sel' : ''} aria-haspopup="menu" aria-label="${esc(p.name)} Profile">
          ${mark(p, 20)}<span class="rl-pname"><b>${esc(p.name)}</b>${sel ? `<span class="rl-meta" data-text="meta">${esc(p.account)}</span>` : ''}</span>
          ${broken ? `<span class="rl-meta" data-text="meta">${icon('warning', 13)} Can’t open</span>` : p.managed ? `<span class="rl-meta" data-text="meta">${icon('lock', 12)} Managed</span>` : sel ? `<span class="rl-meta" data-text="meta">${p.signIns.length} sign-ins · ${p.extensions.length} extensions</span>` : ''}
        </button>`;
      }
      function inlineCreate(pid) {
        const p = P(pid);
        return `<div class="rl-inline" role="group" aria-label="New space in ${esc(p.name)}">
          <div class="rl-two"><label><span class="rl-label">Name</span><input id="rl-cname" class="rl-input" type="text" value="${esc(m.create.name)}" placeholder="For example: Q4 pricing page" autocomplete="off"></label>
          <label><span class="rl-label">Project</span><select id="rl-cproj" class="rl-input"><option value="">None</option>${data.projects.filter(j => !j.archived).map(j => `<option value="${j.id}" ${m.create.proj === j.id ? 'selected' : ''}>${esc(j.name)}</option>`).join('')}</select></label></div>
          <p class="rl-say">Opens with ${esc(short(p))}’s ${p.signIns.length} sign-ins${p.managed ? '. Its extension is set by Halden Bank IT' : ` and ${p.extensions.length} extensions`}. Nothing is copied.</p>
          <div class="rl-actrow"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="create">Create and open</button></div></div>`;
      }
      function inlineRetire(s) {
        const p = P(s.profile), j = s.project ? J(s.project) : null;
        return `<div class="rl-inline" role="group" aria-label="Retire ${esc(s.name)}"><p class="rl-q">Retire “<span data-heft="content">${esc(s.name)}</span>”? Its Window and ${views(tabsOf(s.id).length)} close.</p>
          <p class="rl-say">Nothing leaves ${esc(short(p))}: its history and sign-ins stay.${j ? ` ${esc(j.name)} keeps its ${j.counts.sources} sources.` : ''}</p>
          <div class="rl-actrow"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep space</button><button type="button" class="dk-btn rl-danger" data-act="retire">Retire space</button></div></div>`;
      }
      function inlineMove(s) {
        const v = moving(), tp = P(s.profile), fp = ctx.profile;
        return `<div class="rl-inline" role="group" aria-label="Move to another Profile"><p class="rl-q">Move “<span data-heft="content">${esc(v.title)}</span>” to ${esc(short(tp))}?</p>
          <p class="rl-say">${signedIn(tp.id, v.site) ? `It uses ${esc(short(tp))}’s own ${esc(host(v.url))} sign-in.` : `${esc(short(tp))} isn’t signed in to ${esc(host(v.url))}, so it opens signed out.`} Nothing is copied.</p>
          <div class="rl-actrow"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Back</button><button type="button" class="dk-btn dk-primary" data-act="do-move">Move to ${esc(s.name)}</button></div></div>`;
      }
      function brokenRow(p) {
        return `<div class="rl-inline" role="status"><p class="rl-q">${icon('warning', 15)} ${esc(short(p))} can’t open. Nothing was deleted.</p>
          <div class="rl-actrow"><button type="button" class="dk-btn dk-quiet" data-act="folder">Show folder</button><button type="button" class="dk-btn" data-act="retry">Try again</button></div></div>`;
      }
      // A task (new space, retire, move to another Profile) replaces the list, with a way back.
      const task = () => (m.mode === 'create' ? inlineCreate(m.create.pf) : m.mode === 'retire' ? inlineRetire(S(m.target)) : m.confirm ? inlineMove(S(m.confirm)) : '');
      function list() {
        const q = m.q.trim().toLowerCase(), keys = [];
        let html = '';
        if (q && !m.move) {
          const cmds = commands(q);
          if (cmds.length) html += `<p class="rl-sec" data-text="meta">Commands</p>` + cmds.map(c => { if (!c.off) keys.push(c.key); return `<button type="button" class="rl-row rl-cmd" data-key="${c.key}" ${m.sel === c.key ? 'data-sel' : ''} ${c.off ? 'disabled' : ''}><span data-heft="content">${esc(c.label)}</span></button>`; }).join('');
          html += `<p class="rl-sec" data-text="meta">Spaces</p>`;
        }
        profiles().forEach(p => {
          let rows = spacesOf(p.id);
          if (q && !m.move) rows = rows.filter(s => [s.name, p.name, s.project ? J(s.project).name : ''].join(' ').toLowerCase().includes(q));
          if (m.move) rows = rows.filter(s => s.id !== here());
          if (q && !m.move && !rows.length && !p.name.toLowerCase().includes(q)) return;
          if (!m.one) { if (!m.move) keys.push(`pf:${p.id}`); html += personRow(p); }
          if (m.broken === p.id) { html += brokenRow(p); return; }
          rows.forEach((s, i) => { keys.push(s.id); html += spaceRow(s, i === rows.length - 1); });
        });
        if (m.one && !q) { keys.push('cmd:add'); html += `<button type="button" class="rl-row rl-cmd" data-key="cmd:add" ${m.sel === 'cmd:add' ? 'data-sel' : ''}>Add a Profile for separate sign-ins, like a client’s accounts</button>`; }
        m.keys = keys;
        return html;
      }
      function panel() {
        const v = moving(), t = task();
        if (t) { m.keys = []; return `<section class="rl" aria-label="Spaces"><button type="button" class="dk-link rl-back" data-act="cancel">${icon('back', 14)} Spaces</button>${t}</section>`; }
        const lead = v ? `<span class="rl-mode">Move “<span data-heft="content">${esc(v.title)}</span>” to</span>` : '';
        return `<section class="rl" aria-label="Spaces">
          ${m.one && !m.move ? '' : `<div class="rl-head">${icon('search', 16)}${lead}<input class="rl-q-input" type="text" value="${esc(m.q)}" placeholder="${v ? 'Pick a space' : 'Go to a space, or type a command'}" aria-label="Find a space or a command"></div>`}
          <div class="rl-list${m.one ? ' rl-one' : ''}" data-choice-set>${list()}</div>
          <p class="rl-foot" data-text="meta">Open ${kbd('↵')} · Actions ${kbd('→')}</p>
        </section>`;
      }

      function draw() {
        const r = ctx.root, a = document.activeElement, keep = a && r.contains(a) ? (a.getAttribute('aria-label') ?? '') : null;
        r.innerHTML = m.open ? panel() : '';
        if (!m.open) return;
        const rn = r.querySelector('.rl-rn'); if (rn) { rn.focus(); rn.select(); return; }
        const cn = r.querySelector('#rl-cname'); if (cn) { cn.focus(); return; }
        const back = !keep ? null : [...r.querySelectorAll('button, input')].find(el => el.getAttribute('aria-label') === keep);
        const inline = r.querySelector('.rl-inline .dk-primary, .rl-inline .rl-danger');
        (back ?? ((m.confirm || m.mode === 'retire') ? inline : null) ?? r.querySelector('.rl-q-input') ?? r.querySelector('.rl-row'))?.focus({ preventScroll: true });
        r.querySelector('[data-sel]')?.scrollIntoView({ block: 'nearest' });
      }

      // ---------- actions: one list for a space, another for a Profile ----------
      function actionsFor(key) {
        if (key.startsWith('pf:')) {
          const p = P(key.slice(3)), isCur = p.id === ctx.profile.id, items = [{ heading: `${p.name} · Profile` }];
          items.push({ label: `New space in ${short(p)}`, act: 'new', pid: p.id });
          if (isCur) {
            const ex = ctx.settings.explain('frame.profile');
            items.push({ heading: `Browser frame for ${short(p)}: ${ex.text}` },
              { label: 'Same as everywhere', role: 'menuitemradio', checked: ex.stored === undefined, act: 'pf-reset', setting: 'frame.profile' },
              ...ctx.settings.values('frame.profile').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.stored === o.value, act: 'pf-frame', value: o.value, setting: 'frame.profile' })));
          } else items.push({ heading: 'Open one of its spaces to choose its Browser frame' });
          items.push('separator', { label: `Sign-ins · ${p.signIns.length}`, act: 'signins' },
            p.managed ? { label: 'Extensions are locked by Halden Bank IT', act: 'locked' } : { label: `Extensions · ${p.extensions.length}`, act: 'extensions' },
            { label: 'Add a Profile…', act: 'add' },
            p.managed ? { label: 'Only Halden Bank IT can remove it', act: 'locked' } : { label: `Remove ${short(p)}…`, act: 'remove' });
          return { items, label: `${p.name} Profile` };
        }
        const s = S(key), isHere = key === here();
        const items = [{ label: isHere ? 'Show its Window' : 'Open', act: 'open', shortcut: '↵' }, { label: 'Rename', act: 'rename' }];
        if (!isHere && tabsOf(here()).length > 1) items.push({ label: `Move “${tabsOf(here())[1].title}” here`, act: 'move-here' });
        items.push({ label: s.project ? 'Change Project…' : 'Link to a Project…', act: 'link' });
        if (isHere) {
          const ex = ctx.settings.explain('frame.space');
          items.push({ heading: `Browser frame for this space: ${ex.text}` },
            { label: `Same as ${short(ctx.profile)}`, role: 'menuitemradio', checked: ex.stored === undefined, act: 'frame-reset', setting: 'frame.space' },
            ...ctx.settings.values('frame.space').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.stored === o.value, act: 'frame', value: o.value, setting: 'frame.space' })));
        }
        items.push('separator', { label: 'Retire space…', act: 'retire' });
        return { items, label: `Actions for ${s.name}` };
      }
      function openActions(key, at) {
        if (!key || key.startsWith('cmd:')) return;
        const a = actionsFor(key);
        ctx.openMenu(a.items, { at: at ?? ctx.root.querySelector(`[data-acts="${CSS.escape(key)}"]`) ?? ctx.root.querySelector(`[data-key="${CSS.escape(key)}"]`), label: a.label, onPick: it => pick(key, it) });
      }
      function pick(key, it) {
        const s = key.startsWith('pf:') ? null : S(key), p = key.startsWith('pf:') ? P(key.slice(3)) : null;
        if (it.act === 'pf-frame') return ctx.settings.set('frame.profile', it.value, { toast: `${it.label} for ${short(p)}` });
        if (it.act === 'pf-reset') return ctx.settings.reset('frame.profile', { toast: `${short(p)} uses the frame set for everywhere` });
        if (it.act === 'frame') return ctx.settings.set('frame.space', it.value, { toast: `${it.label} in ${s.name} only` });
        if (it.act === 'frame-reset') return ctx.settings.reset('frame.space', { toast: `${s.name} uses ${short(ctx.profile)}’s frame` });
        if (it.act === 'new') return startCreate(it.pid);
        if (it.act === 'signins') return ctx.openSettings({ search: 'sign-ins' });
        if (it.act === 'extensions') return ctx.go('05-extensions', {});
        if (it.act === 'add') return ctx.go('12-create-profile', {});
        if (it.act === 'remove') return ctx.go('43-isolation', {});
        if (it.act === 'locked') return ctx.toast('Halden Bank IT manages this Profile');
        if (it.act === 'open') return go(key);
        if (it.act === 'move-here') { m.move = { i: 1 }; return choose(key); }
        if (it.act === 'link') return linkMenu(key);
        Object.assign(m, { mode: it.act, target: key, sel: key, q: '' }); draw();
      }
      function linkMenu(sid) {
        const s = S(sid), p = P(s.profile);
        ctx.openMenu([{ heading: `Link ${s.name}: the Project can open pages here, with ${short(p)}’s sign-ins. Linking moves nothing.` },
          ...data.projects.filter(j => !j.archived).map(j => ({ label: j.name, role: 'menuitemradio', checked: s.project === j.id, value: j.id })),
          'separator', { label: 'Project routes…', act: 'routes' }], { at: ctx.root.querySelector(`[data-key="${CSS.escape(sid)}"]`), label: `Link ${s.name} to a Project`, onPick: it => {
          if (it.act === 'routes') return ctx.go('40-space-binding', {});
          const prev = s.project; m.links[sid] = it.value; m.mode = null; draw();
          ctx.toast(`${s.name} is linked to ${J(it.value).name} · its main space stays ${S(J(it.value).defaultSpace)?.name ?? 'as it is'}`, { undo: () => { m.links[sid] = prev; draw(); } });
        } });
      }

      // ---------- behaviour ----------
      function go(sid) {
        if (m.broken === S(sid)?.profile) return;
        m.open = false; draw();
        if (sid !== here()) ctx.shell.spaces.activate(sid);
        ctx.close();
      }
      function startCreate(pid) { Object.assign(m, { mode: 'create', create: { pf: pid, name: '', proj: '' }, q: '', open: true }); draw(); }
      function startMove(i) { Object.assign(m, { move: { i }, q: '', mode: null, confirm: null, open: true }); m.sel = spacesOf(ctx.profile.id).find(s => s.id !== here())?.id; draw(); }
      function choose(sid) {
        if (S(sid).profile === ctx.profile.id) return moveView(sid);
        m.confirm = sid; m.sel = sid; draw();
      }
      function moveView(to) {
        const from = here(), tab = ctx.shell.tabs.list()[m.move.i], spec = { title: tab.title, url: tab.url, site: tab.site };
        const cross = S(to).profile !== ctx.profile.id, toName = S(to).name;
        ctx.shell.tabs.close(tab.id);
        ctx.shell.spaces.activate(to); const nid = ctx.shell.tabs.open(spec);
        if (!cross) ctx.shell.spaces.activate(from);
        m.move = null; m.confirm = null; m.open = false; draw(); ctx.close();
        ctx.toast(`Moved “${tab.title}” to ${toName}${cross ? ` · now under ${short(P(S(to).profile))}` : ' · same sign-ins'}`, { undo: () => { ctx.shell.spaces.activate(to); ctx.shell.tabs.close(nid); ctx.shell.spaces.activate(from); ctx.shell.tabs.open(spec); } });
      }
      function retire(sid) {
        const s = S(sid), was = here() === sid;
        m.retired.add(sid);
        if (was) ctx.shell.spaces.activate(spacesOf(s.profile)[0]?.id ?? spaces()[0].id);
        m.mode = null; m.sel = here(); draw();
        ctx.toast(`Retired ${s.name} · nothing left ${short(P(s.profile))}`, { undo: () => { m.retired.delete(sid); if (was) ctx.shell.spaces.activate(sid); draw(); } });
      }
      function create() {
        const name = (ctx.root.querySelector('#rl-cname')?.value ?? '').trim() || 'New space', proj = ctx.root.querySelector('#rl-cproj')?.value || null, pf = m.create.pf;
        const id = ctx.shell.spaces.create({ project: proj, profile: pf, name });
        if (!id) return ctx.toast('That space could not be made');
        m.mode = null; m.create = null;
        ctx.toast(`${name} is ready · ${short(P(pf))}’s sign-ins work here`);
        go(id);
      }
      function activate(key) {
        if (!key) return;
        if (key.startsWith('cmd:')) return commands(m.q.trim().toLowerCase()).concat(commands('')).find(c => c.key === key)?.run();
        if (key.startsWith('pf:')) return openActions(key);
        if (m.move) return choose(key);
        go(key);
      }
      function act(a) {
        if (a === 'cancel') { if (m.confirm) m.confirm = null; else { m.mode = null; m.create = null; } return draw(); }
        if (a === 'create') return create();
        if (a === 'retire') return retire(m.target);
        if (a === 'do-move') return moveView(m.confirm);
        if (a === 'retry') { const pid = m.broken; m.broken = null; draw(); return ctx.toast(`${short(P(pid))} opened · its spaces are back`); }
        if (a === 'folder') return ctx.toast(`Its folder is ~/Library/Dunton/Profiles/${short(P(m.broken))}`);
      }

      // ---------- events ----------
      const R = ctx.root;
      R.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t || !R.contains(t)) return;
        if (t.dataset.acts) { m.sel = t.dataset.acts; return openActions(t.dataset.acts, t); }
        if (t.dataset.key) { m.sel = t.dataset.key; return activate(t.dataset.key); }
        if (t.dataset.act) return act(t.dataset.act);
      }, { signal: ctx.signal });
      R.addEventListener('input', e => {
        if (e.target.matches('.rl-q-input')) { m.q = e.target.value; m.confirm = null; draw(); m.sel = m.keys[0] ?? null; draw(); }
        if (e.target.id === 'rl-cname') m.create.name = e.target.value;
        if (e.target.id === 'rl-cproj') m.create.proj = e.target.value;
      }, { signal: ctx.signal });
      R.addEventListener('keydown', e => {
        const k = e.key;
        if (e.target.matches('.rl-rn')) {
          if (k === 'Enter') { m.names[m.target] = e.target.value.trim() || S(m.target).name; m.mode = null; draw(); ctx.announce(`Renamed to ${m.names[m.target]}`); }
          return;
        }
        if (m.mode === 'create') { if (k === 'Enter' && e.target.matches('#rl-cname')) { e.preventDefault(); create(); } return; }
        if (e.target.closest('.rl-inline')) return;
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation();
          if (e.altKey && e.metaKey && m.sel && S(m.sel)) {
            const same = spacesOf(S(m.sel).profile).map(s => s.id), j = same.indexOf(m.sel) + (k === 'ArrowDown' ? 1 : -1);
            if (same[j]) { const a = m.order.indexOf(m.sel), b = m.order.indexOf(same[j]); [m.order[a], m.order[b]] = [m.order[b], m.order[a]]; draw(); ctx.announce(`${S(m.sel).name} moved ${k === 'ArrowDown' ? 'down' : 'up'}`); }
            return;
          }
          const i = m.keys.indexOf(m.sel); m.sel = m.keys[(i + (k === 'ArrowDown' ? 1 : m.keys.length - 1 + (i < 0 ? 1 : 0))) % m.keys.length]; return draw();
        }
        const atEnd = !e.target.matches('input') || e.target.selectionStart === e.target.value.length;
        if (k === 'ArrowRight' && atEnd && m.sel && !m.move) { e.preventDefault(); e.stopPropagation(); return openActions(m.sel); }
        if (k === 'Enter' && e.target.matches('.rl-q-input')) { e.preventDefault(); return activate(m.sel); }
      }, { signal: ctx.signal });
      for (const id of ['frame.profile', 'frame.space']) ctx.settings.on(id, () => draw());

      const enter = s => {
        Object.assign(m, { open: s !== 'quiet', q: '', sel: here(), mode: null, target: null, create: null, move: null, confirm: null, broken: null, one: false });
        if (s === 'halden' && here() !== 'halden-sso') ctx.shell.spaces.activate('halden-sso');
        m.sel = here();
        if (s === 'profile-actions') m.sel = 'pf:halden';
        if (s === 'frame-profile') m.sel = `pf:${ctx.profile.id}`;
        if (s === 'create') { m.q = ''; m.mode = 'create'; m.create = { pf: ctx.profile.id, name: 'Q4 pricing page', proj: 'pricing' }; }
        if (s === 'move-view' || s === 'move-confirm') { m.move = { i: Math.min(1, tabsOf(here()).length - 1) }; m.sel = 'personal-lisbon'; if (s === 'move-confirm') m.confirm = 'personal-lisbon'; }
        if (s === 'retire') Object.assign(m, { mode: 'retire', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'rename') Object.assign(m, { mode: 'rename', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'unavailable') m.broken = 'personal';
        if (s === 'one-profile') m.one = true;
        draw();
        if (s === 'space-actions' || s === 'frame-profile' || s === 'profile-actions') openActions(m.sel);
        if (s === 'link') { m.sel = 'halden-sso'; draw(); linkMenu('halden-sso'); }
      };
      return {
        setState: enter,
        update: draw,
        onKey(c) {
          if (c === 'Shift+Meta+M') { if (m.open) { m.open = false; draw(); ctx.close(); return true; } enter('list'); return true; }
          if (c === 'Escape') {
            if (m.confirm) { m.confirm = null; draw(); return true; }
            if (m.mode || m.move) { m.mode = null; m.move = null; m.create = null; draw(); return true; }
            if (m.q) { m.q = ''; draw(); return true; }
            if (!ctx.summoned && ctx.state !== 'quiet') { ctx.close(); return true; }
            return false;
          }
          return false;
        },
        unmount() {},
      };
    },
  });
})();
