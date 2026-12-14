// 11 Spaces and Profiles · D Livery (Opus), ported to the one prototype.
// Round 1: 11-spaces/d-livery.html. The frame now owns the tab strip and its Profile colour (the livery itself is a
// frame look, 02-D). What stays here is D's management model: one small Spaces menu at the page's top-left
// (Edge workspaces' place) and a Profile card at the top-right (Chrome's profile button place). Left organizes,
// right isolates. New since round 1: the Profile card and the current space's ⋯ menu choose a layout,
// showing stored, inherited and effective values (sitemap 11, "Frame per Profile or space").
(() => {
  const { esc, icon, kbd, mark, short } = DuntonKit;
  const STATES = [
    { id: 'quiet', label: 'Browsing · identity in the frame' },
    { id: 'menu', label: 'Spaces menu · all six' },
    { id: 'first', label: 'First time · explainer, once' },
    { id: 'create', label: 'New space' },
    { id: 'move-view', label: 'Move a View to another Profile' },
    { id: 'retire', label: 'Retire a space' },
    { id: 'rename', label: 'Rename' },
    { id: 'link', label: 'Link a space to a Project' },
    { id: 'layout-space', label: 'Layout for this space' },
    { id: 'profile', label: 'Profile card · Studio' },
    { id: 'managed', label: 'Halden window · managed Profile' },
    { id: 'unavailable', label: 'Profile unavailable' },
    { id: 'one-profile', label: 'Only one Profile' },
  ];
  const FRAME_ICON = { strip: 'tabsTop', vtabs: 'tabsSide', onerow: 'oneRow', sidebar: 'sidebar' };

  Dunton.view({
    id: '11-spaces', variant: 'd', name: 'Livery', familiar: 'chrome', slot: 'overlay',
    states: STATES, quietState: 'quiet', taskState: 'menu',
    settings: ['layout.profile', 'layout.space'],
    summonKeys: ['Shift+Meta+M'], summonState: 'menu',
    keys: ['Escape', 'Shift+Meta+M'],
    mount(ctx) {
      const { data } = ctx;
      // The view's own model. Rename, order, retire and links are kept here until the shell can do them (R-10).
      const m = { open: false, card: null, q: '', sel: null, mode: null, target: null, create: null, linkSel: null, move: null, first: false, broken: null, one: false, names: {}, links: {}, retired: new Set(), order: [] };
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
      const countOf = sid => (sid === here() ? ctx.shell.tabs.list().length : (data.views[sid] ?? []).length);
      const viewsOf = sid => (sid === here() ? ctx.shell.tabs.list() : (data.views[sid] ?? []));
      const profiles = () => (m.one ? [ctx.profile] : data.profiles);
      const signedIn = (pid, site) => { const n = data.sites[site]?.name; return !!n && (P(pid).signIns ?? []).some(s => s.startsWith(n)); };
      const host = url => String(url).split('/')[0];
      const views = n => `${n} View${n === 1 ? '' : 's'}`;
      const others = pid => data.profiles.filter(p => p.id !== pid).map(p => p.name).join(' and ');

      // ---------- Spaces menu (organize) ----------
      function row(s) {
        const isHere = s.id === here(), sel = m.sel === s.id, j = s.project ? J(s.project) : null, broken = m.broken === s.profile;
        if (m.mode === 'rename' && m.target === s.id) {
          return `<div class="lv-editing"><input class="lv-rn" type="text" value="${esc(s.name)}" aria-label="New name for ${esc(s.name)}"><span class="lv-meta" data-text="meta">${kbd('↵')} save</span></div>`;
        }
        return `<button type="button" class="lv-row" data-sid="${esc(s.id)}" ${isHere ? 'aria-current="true"' : ''} ${sel ? 'data-sel' : ''} ${broken ? 'disabled' : ''} aria-label="${esc(s.name)}, in ${esc(P(s.profile).name)}${isHere ? ', this Window' : ''}">
            <span class="lv-name"><b data-heft="content">${esc(s.name)}</b>${isHere ? '<span class="lv-here" data-text="meta">This Window</span>' : ''}</span>
            ${j ? `<span class="lv-proj">${icon(j.glyph, 13)}<span data-heft="content">${esc(j.name)}</span></span>` : ''}
            ${sel && !broken ? `<span class="lv-meta" data-text="meta">${views(countOf(s.id))}</span>` : ''}
          </button>
          ${sel && !broken ? `<button type="button" class="dk-iconbtn lv-more" data-more="${esc(s.id)}" aria-label="More for ${esc(s.name)}" aria-haspopup="menu">${icon('more')}</button>` : ''}`;
      }
      function createPanel() {
        const pid = m.create.pf, p = P(pid);
        return `<div class="lv-panel" role="group" aria-label="New space">
          <div class="lv-seg" role="radiogroup" aria-label="Profile it lives in">${data.profiles.map(x => `<button type="button" role="radio" aria-checked="${x.id === pid}" data-cpf="${x.id}">${mark(x, 16)}<span>${esc(short(x))}</span></button>`).join('')}</div>
          <label class="lv-label" for="lv-cname">Name</label><input id="lv-cname" class="lv-input" type="text" value="${esc(m.create.name)}" placeholder="For example: Q4 pricing page" autocomplete="off">
          <label class="lv-label" for="lv-cproj">Project</label><select id="lv-cproj" class="lv-input"><option value="">None</option>${data.projects.filter(j => !j.archived).map(j => `<option value="${j.id}" ${m.create.proj === j.id ? 'selected' : ''}>${esc(j.name)}</option>`).join('')}</select>
          <p class="lv-say">Opens with ${esc(short(p))}’s ${p.signIns.length} sign-ins${p.managed ? '. Its extension is set by Halden Bank IT' : ` and ${p.extensions.length} extensions`}. Nothing is copied.</p>
          <div class="lv-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="create">Create and open</button></div>
        </div>`;
      }
      function retirePanel(s) {
        const p = P(s.profile), j = s.project ? J(s.project) : null, n = countOf(s.id);
        return `<div class="lv-panel" role="group" aria-label="Retire ${esc(s.name)}">
          <p class="lv-q">Retire “<span data-heft="content">${esc(s.name)}</span>”? Its Window and ${views(n)} close.</p>
          <p class="lv-say">Nothing leaves ${esc(short(p))}: the pages stay in its history and every sign-in stays.${j ? ` ${esc(j.name)} keeps its ${j.counts.sources} sources and ${j.counts.decisions} decisions.` : ''}</p>
          <div class="lv-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep space</button><button type="button" class="dk-btn lv-danger" data-act="retire">Retire space</button></div>
        </div>`;
      }
      function linkPanel(s) {
        const p = P(s.profile), pick = m.linkSel;
        return `<div class="lv-panel" role="group" aria-label="Link ${esc(s.name)} to a Project">
          <p class="lv-say">The Project can then open pages here, with ${esc(short(p))}’s sign-ins. Linking moves nothing.</p>
          <div class="lv-plist" role="radiogroup" aria-label="Project" data-choice-set>${data.projects.filter(j => !j.archived).map(j => `<button type="button" role="radio" aria-checked="${pick === j.id}" data-proj="${j.id}">${icon(j.glyph, 14)}<span data-heft="content">${esc(j.name)}</span></button>`).join('')}</div>
          ${pick ? `<p class="lv-say">Its main space stays ${esc(S(J(pick).defaultSpace)?.name ?? 'as it is')}. <button type="button" class="dk-link" data-act="routes">Project routes</button></p>` : ''}
          <div class="lv-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="link" ${pick ? '' : 'disabled'}>Link</button></div>
        </div>`;
      }
      function movePanel(s) {
        const v = viewsOf(here())[m.move.i], tp = P(s.profile), fp = P(ctx.profile.id);
        const yes = signedIn(tp.id, v.site), had = signedIn(fp.id, v.site);
        return `<div class="lv-panel" role="group" aria-label="Move to another Profile">
          <p class="lv-q">Move “<span data-heft="content">${esc(v.title)}</span>” to ${esc(s.name)}?</p>
          <p class="lv-say">${esc(s.name)} is in ${esc(short(tp))}, another Profile. ${yes ? `It uses ${esc(short(tp))}’s own ${esc(host(v.url))} sign-in.` : `${esc(short(tp))} isn’t signed in to ${esc(host(v.url))}, so the page opens signed out.`} ${had ? `${esc(short(fp))} keeps its sign-in. ` : ''}Nothing is copied.</p>
          <div class="lv-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep it here</button><button type="button" class="dk-btn dk-primary" data-act="do-move">Move and open ${esc(short(tp))}</button></div>
        </div>`;
      }
      function brokenPanel(p) {
        return `<div class="lv-panel" role="status"><p class="lv-q">${icon('warning', 15)} ${esc(short(p))} can’t open. Nothing was deleted.</p>
          <div class="lv-acts"><button type="button" class="dk-btn dk-quiet" data-act="folder">Show folder</button><button type="button" class="dk-btn" data-act="retry">Try again</button></div></div>`;
      }
      function explainer() {
        const plates = data.profiles.map((p, i) => {
          const n = spacesOf(p.id).length, x = [8, 128, 228][i], w = [108, 88, 64][i];
          const wins = Array.from({ length: n }, (_, k) => `<rect x="${x + 8 + k * 30}" y="22" width="24" height="30" rx="3" class="lv-ill-win"/><path d="M${x + 8 + k * 30} 28h24" class="lv-ill-line"/>`).join('');
          return `<rect x="${x}" y="12" width="${w}" height="50" rx="6" class="lv-ill-plate"/>${wins}<text x="${x + 4}" y="78" class="lv-ill-text">${esc(short(p))}</text>`;
        }).join('');
        return `<section class="lv-explain" aria-label="How spaces and Profiles work">
          <svg class="lv-ill" data-heft="picture" viewBox="0 0 300 86" aria-hidden="true">${plates}</svg>
          <p class="lv-q">Profiles keep sign-ins apart. Spaces keep work apart.</p>
          <p class="lv-say">Every space under a Profile uses its sign-ins, each in its own Window.</p>
          <div class="lv-acts lv-left"><button type="button" class="dk-btn dk-primary" data-act="gotit">Got it</button><span class="lv-meta" data-text="meta">Shown once</span></div>
        </section>`;
      }
      const profileBtn = () => `<button type="button" class="lv-pfbtn" data-card="${ctx.profile.id}" aria-label="${esc(ctx.profile.name)} Profile">${mark(ctx.profile, 18)}<span>${esc(short(ctx.profile))}</span>${icon('right', 14)}</button>`;
      // A task replaces the list: one thing at a time, with a way back.
      const task = inner => `<section class="lv-menu" aria-label="Spaces"><button type="button" class="dk-link lv-back" data-act="cancel">${icon('back', 14)} Spaces</button>${inner}</section>`;
      function menu() {
        if (m.first) return `<section class="lv-menu" aria-label="Spaces">${explainer()}</section>`;
        if (m.mode === 'create') return task(createPanel());
        if (m.mode === 'retire') return task(retirePanel(S(m.target)));
        if (m.mode === 'link') return task(linkPanel(S(m.target)));
        if (m.move?.to) return task(movePanel(S(m.move.to)));
        const q = m.q.trim().toLowerCase();
        let body = '', shown = 0;
        profiles().forEach(p => {
          let list = spacesOf(p.id);
          if (q) list = list.filter(s => [s.name, p.name, s.project ? J(s.project).name : ''].join(' ').toLowerCase().includes(q));
          if (q && !list.length) return;
          shown += list.length;
          if (!m.one) body += `${body ? '<p class="lv-wall" data-text="meta" aria-hidden="true">separate sign-ins</p>' : ''}<div class="lv-gh">${mark(p, 18)}<b>${esc(p.name)}</b>${p.managed ? `<span class="lv-meta" data-text="meta">${icon('lock', 12)} Managed</span>` : ''}</div>`;
          // A Profile that can't open shows why, in place of rows that would only be disabled.
          body += m.broken === p.id ? brokenPanel(p) : list.map(row).join('');
        });
        if (!shown && q) body += `<p class="lv-say lv-pad">No space matches “${esc(m.q)}”.</p>`;
        const v = m.move ? viewsOf(here())[m.move.i] : null;
        const foot = v ? `<p class="lv-say lv-pad">Pick a space for “<span data-heft="content">${esc(v.title)}</span>”.</p>`
          : `<div class="lv-foot"><button type="button" class="lv-new" data-act="new">${icon('plus', 14)} New space</button>${m.one ? `<button type="button" class="lv-new" data-act="add-profile">Add a Profile</button>${profileBtn()}` : ''}</div>`;
        return `<section class="lv-menu" aria-label="Spaces">
          ${m.one ? '' : `<div class="lv-head"><label class="lv-search">${icon('search', 15)}<input type="text" value="${esc(m.q)}" placeholder="Find a space" aria-label="Find a space"></label>${profileBtn()}</div>`}
          <div class="lv-list" data-choice-set>${body}</div>${foot}
        </section>`;
      }

      // ---------- Profile card (isolate) ----------
      function layoutRow(id, label) {
        const ex = ctx.settings.explain(id);
        // The radiogroup holds its label and where the value comes from, so the choice and its source read together.
        return `<div class="lv-layout" data-setting-row="${id}">
          <div class="lv-fgroup" role="radiogroup" aria-label="${esc(label)}" data-setting="${id}"><span class="lv-flabel">${esc(label)}</span><span class="lv-meta lv-source" data-text="meta">${esc(ex.text)}</span>
          <div class="lv-seg">${ctx.settings.values(id).map(o => `<button type="button" role="radio" aria-checked="${ex.stored === o.value}" data-layout-value="${o.value}" data-id="${id}" aria-label="${esc(o.label)}">${icon(FRAME_ICON[o.value], 15)}<span>${esc(o.label)}</span></button>`).join('')}</div></div>
          ${ex.stored !== undefined ? `<button type="button" class="dk-link" data-reset="${id}">Use ${esc(ctx.settings.labelOf(id, ex.inherited))}, ${esc(id === 'layout.space' ? `same as ${short(ctx.profile)}` : 'same as everywhere')}</button>` : ''}
          ${ex.effective !== ex.value ? `<p class="lv-meta" data-text="meta">This Window uses ${esc(ctx.settings.labelOf(id, ex.effective))}: this space chose it.</p>` : ''}
        </div>`;
      }
      function card(pid) {
        const p = P(pid), n = spacesOf(pid).length, isCur = pid === ctx.profile.id;
        return `<section class="lv-card" aria-label="${esc(p.name)} Profile">
          <header class="lv-chead">${mark(p, 36)}<div><h2>${esc(p.name)}</h2><span class="lv-meta" data-text="meta">${esc(p.account)}</span></div></header>
          ${p.managed ? `<p class="lv-say">${icon('lock', 13)} ${esc(p.policy)}. You can still add, rename and retire spaces.</p>` : ''}
          <button type="button" class="lv-crow" data-act="signins"><span>Sign-ins</span><span class="lv-meta" data-text="meta">${p.signIns.length}</span></button>
          <button type="button" class="lv-crow" data-act="extensions" ${p.managed ? 'disabled' : ''}><span>Extensions</span><span class="lv-meta" data-text="meta">${p.managed ? 'Locked' : p.extensions.length}</span></button>
          <p class="lv-say">${n === 1 ? 'Its 1 space uses' : `All ${n} of its spaces use`} these. ${esc(others(pid))} can’t see them.</p>
          ${isCur ? layoutRow('layout.profile', `Layout for ${short(p)}`) : `<p class="lv-say">Open one of its spaces to choose its layout.</p>`}
          <div class="lv-acts lv-split"><button type="button" class="dk-link" data-act="back">${icon('back', 14)} All spaces</button><span><button type="button" class="dk-btn dk-quiet" data-act="add-profile">Add a Profile</button>${p.managed ? '' : `<button type="button" class="dk-btn dk-quiet" data-act="pf-settings">Settings</button>`}</span></div>
        </section>`;
      }

      // ---------- render ----------
      function draw() {
        const r = ctx.root;
        const active = document.activeElement, keep = active && r.contains(active) ? (active.dataset.sid ?? active.dataset.more ?? active.getAttribute('aria-label')) : null;
        r.innerHTML = m.card ? card(m.card) : m.open ? menu() : '';
        if (!m.open && !m.card) return;
        const rn = r.querySelector('.lv-rn'); if (rn) { rn.focus(); rn.select(); return; }
        const cn = r.querySelector('#lv-cname'); if (cn) { cn.focus(); return; }
        const back = !keep ? null : [...r.querySelectorAll('button, input')].find(el => (el.dataset.sid ?? el.dataset.more ?? el.getAttribute('aria-label')) === keep);
        (back ?? r.querySelector('.lv-search input') ?? r.querySelector('button'))?.focus({ preventScroll: true });
        r.querySelector('[data-sel]')?.scrollIntoView({ block: 'nearest' });
      }
      const rowIds = () => [...ctx.root.querySelectorAll('.lv-row:not([disabled])')].map(b => b.dataset.sid);
      function go(sid) {
        if (m.broken === S(sid)?.profile) return;
        Object.assign(m, { open: false, card: null, mode: null, q: '' });
        if (sid !== here()) ctx.shell.spaces.activate(sid);
        draw(); ctx.close();
      }
      function spaceMenu(sid, at) {
        const s = S(sid), isHere = sid === here();
        const items = [{ label: 'Rename', act: 'rename', shortcut: 'R' }, { label: 'Link to a Project…', act: 'link', shortcut: 'L' }];
        if (!isHere && ctx.shell.tabs.list().length > 1) items.push({ label: 'Move a View here…', act: 'move', shortcut: 'M' });
        if (isHere) {
          const ex = ctx.settings.explain('layout.space');
          items.push('separator', { heading: `Layout for this space: ${ex.text}` },
            { label: `Same as ${short(ctx.profile)} (${ctx.settings.labelOf('layout.space', ex.inherited)})`, role: 'menuitemradio', checked: ex.stored === undefined, act: 'layout-reset', setting: 'layout.space' },
            ...ctx.settings.values('layout.space').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.stored === o.value, act: 'layout', value: o.value, setting: 'layout.space' })));
        }
        items.push('separator', { label: 'Retire space…', act: 'retire' });
        ctx.openMenu(items, { at, label: `More for ${s.name}`, onPick: it => pickSpace(sid, it) });
      }
      function pickSpace(sid, it) {
        const s = S(sid);
        if (it.act === 'layout') return ctx.settings.set('layout.space', it.value, { toast: `${it.label} in ${s.name} only` });
        if (it.act === 'layout-reset') return ctx.settings.reset('layout.space', { toast: `${s.name} uses ${short(ctx.profile)}’s layout` });
        if (it.act === 'move') { const tabs = ctx.shell.tabs.list(); m.move = { i: Math.min(1, tabs.length - 1), to: null }; return place(sid); }
        Object.assign(m, { mode: it.act, target: sid, sel: sid, linkSel: it.act === 'link' ? s.project : m.linkSel });
        draw();
      }
      function place(sid) {
        const s = S(sid);
        if (s.profile === ctx.profile.id) return moveView(m.move.i, sid);
        m.move.to = sid; m.sel = sid; draw();
      }
      function moveView(i, to) {
        const from = here(), tab = ctx.shell.tabs.list()[i], spec = { title: tab.title, url: tab.url, site: tab.site };
        const cross = S(to).profile !== ctx.profile.id, toName = S(to).name;
        ctx.shell.tabs.close(tab.id);
        ctx.shell.spaces.activate(to); const nid = ctx.shell.tabs.open(spec);
        if (!cross) ctx.shell.spaces.activate(from);
        m.move = null; m.mode = null; draw();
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
        const name = (ctx.root.querySelector('#lv-cname')?.value ?? m.create.name).trim() || 'New space';
        const proj = ctx.root.querySelector('#lv-cproj')?.value || null, pf = m.create.pf;
        const id = ctx.shell.spaces.create({ project: proj, profile: pf, name });
        if (!id) return ctx.toast('That space could not be made');
        m.mode = null; m.create = null; go(id);
        ctx.toast(`${name} is ready · ${short(P(pf))}’s sign-ins work here`);
      }
      function act(a, el) {
        if (a === 'cancel') { m.mode = null; m.create = null; if (m.move) m.move = null; return draw(); }
        if (a === 'new') { m.mode = 'create'; m.create = { pf: ctx.profile.id, name: '', proj: '' }; return draw(); }
        if (a === 'create') return create();
        if (a === 'retire') return retire(m.target);
        if (a === 'do-move') return moveView(m.move.i, m.move.to);
        if (a === 'link') { const s = S(m.target); m.links[m.target] = m.linkSel; m.mode = null; draw(); return ctx.toast(`${s.name} is linked to ${J(m.linkSel).name}`, { undo: () => { delete m.links[s.id]; draw(); } }); }
        if (a === 'routes') return ctx.go('40-space-binding', {});
        if (a === 'gotit') { m.first = false; try { localStorage.setItem('dn-11d-explained', '1'); } catch {} return draw(); }
        if (a === 'retry') { const pid = m.broken; m.broken = null; draw(); return ctx.toast(`${short(P(pid))} opened · its spaces are back`); }
        if (a === 'folder') return ctx.toast(`Its folder is ~/Library/Dunton/Profiles/${short(P(m.broken))}`);
        if (a === 'add-profile') return ctx.go('12-create-profile', {});
        if (a === 'signins') return ctx.openSettings({ search: 'sign-ins' });
        if (a === 'extensions') return ctx.go('05-extensions', {});
        if (a === 'pf-settings') return ctx.openSettings({ setting: 'layout.profile' });
        if (a === 'back') { m.card = null; m.open = true; return draw(); }
      }

      // ---------- events: everything inside the root ----------
      ctx.root.addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t || !ctx.root.contains(t)) return;
        if (t.dataset.sid) return m.move ? place(t.dataset.sid) : go(t.dataset.sid);
        if (t.dataset.more) return spaceMenu(t.dataset.more, t);
        if (t.dataset.card) { m.card = t.dataset.card; m.open = false; return draw(); }
        if (t.dataset.cpf) { m.create.name = ctx.root.querySelector('#lv-cname').value; m.create.pf = t.dataset.cpf; return draw(); }
        if (t.dataset.proj) { m.linkSel = t.dataset.proj; return draw(); }
        if (t.dataset.layoutValue) { const lab = ctx.settings.labelOf(t.dataset.id, t.dataset.layoutValue); return ctx.settings.set(t.dataset.id, t.dataset.layoutValue, { toast: t.dataset.id === 'layout.profile' ? `${lab} for ${short(ctx.profile)}` : `${lab} in this space only` }); }
        if (t.dataset.reset) return ctx.settings.reset(t.dataset.reset, { toast: 'Back to the default layout' });
        if (t.dataset.act) return act(t.dataset.act, t);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => {
        if (e.target.matches('.lv-search input')) { m.q = e.target.value; m.sel = null; draw(); m.sel = rowIds()[0] ?? null; const s = ctx.root.querySelector('.lv-search input'); draw(); s?.focus(); }
        if (e.target.id === 'lv-cname') m.create.name = e.target.value;
        if (e.target.id === 'lv-cproj') m.create.proj = e.target.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const k = e.key, inRename = e.target.matches('.lv-rn'), inField = e.target.matches('input, select');
        if (inRename) {
          if (k === 'Enter') { m.names[m.target] = e.target.value.trim() || S(m.target).name; m.mode = null; draw(); ctx.announce(`Renamed to ${m.names[m.target]}`); }
          return;
        }
        if (m.mode === 'create' && k === 'Enter' && !e.target.matches('select, button')) { e.preventDefault(); return create(); }
        if (!m.open || m.mode === 'create') return;
        const ids = rowIds();
        if (k === 'ArrowDown' || k === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation();
          if (e.altKey && m.sel) { const i = m.order.indexOf(m.sel), j = i + (k === 'ArrowDown' ? 1 : -1), other = m.order[j]; if (other && S(other)?.profile === S(m.sel).profile) { [m.order[i], m.order[j]] = [m.order[j], m.order[i]]; draw(); ctx.announce(`${S(m.sel).name} moved ${k === 'ArrowDown' ? 'down' : 'up'}`); } return; }
          const i = ids.indexOf(m.sel); m.sel = ids[(i + (k === 'ArrowDown' ? 1 : ids.length - 1 + (i < 0 ? 1 : 0))) % ids.length]; draw();
          ctx.root.querySelector(`.lv-row[data-sid="${CSS.escape(m.sel)}"]`)?.focus(); return;
        }
        if (k === 'Enter' && inField && m.sel) { e.preventDefault(); return m.move ? place(m.sel) : go(m.sel); }
        if (inField || !m.sel || e.metaKey || e.ctrlKey) return;
        const L = k.toUpperCase();
        if (L === 'R' || L === 'L') { e.preventDefault(); return pickSpace(m.sel, { act: L === 'R' ? 'rename' : 'link' }); }
        if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); return pickSpace(m.sel, { act: 'retire' }); }
        if (L === 'N') { e.preventDefault(); return act('new'); }
      }, { signal: ctx.signal });
      for (const id of ['layout.profile', 'layout.space']) ctx.settings.on(id, () => draw());

      const enter = s => {
        Object.assign(m, { open: s !== 'quiet' && s !== 'profile' && s !== 'managed', card: null, q: '', mode: null, target: null, create: null, linkSel: null, move: null, first: false, broken: null, one: false });
        m.sel = here();
        if (s === 'first') { let seen = false; try { seen = ctx.summoned && localStorage.getItem('dn-11d-explained') === '1'; } catch {} m.first = !seen; }
        if (s === 'create') { m.mode = 'create'; m.create = { pf: ctx.profile.id, name: 'Q4 pricing page', proj: 'pricing' }; }
        if (s === 'retire') Object.assign(m, { mode: 'retire', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'rename') Object.assign(m, { mode: 'rename', target: 'studio-runtime', sel: 'studio-runtime' });
        if (s === 'link') Object.assign(m, { mode: 'link', target: 'halden-sso', sel: 'halden-sso', linkSel: 'halden' });
        if (s === 'move-view') { m.move = { i: Math.min(1, ctx.shell.tabs.list().length - 1), to: 'personal-lisbon' }; m.sel = 'personal-lisbon'; }
        if (s === 'unavailable') m.broken = 'personal';
        if (s === 'one-profile') m.one = true;
        if (s === 'profile') m.card = ctx.profile.id;
        if (s === 'managed') { if (here() !== 'halden-sso') ctx.shell.spaces.activate('halden-sso'); m.card = 'halden'; }
        draw();
        if (s === 'layout-space') { const b = ctx.root.querySelector(`[data-more="${CSS.escape(here())}"]`); if (b) spaceMenu(here(), b); }
      };
      return {
        setState: enter,
        update: draw,
        onKey(c) {
          if (c === 'Shift+Meta+M') { if (m.open || m.card) { ctx.close(); return true; } enter('menu'); return true; }
          if (c === 'Escape') {
            if (m.mode || m.move) { m.mode = null; m.move = null; m.create = null; draw(); return true; }
            if (m.card && ctx.state !== 'profile' && ctx.state !== 'managed') { m.card = null; m.open = true; draw(); return true; }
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
