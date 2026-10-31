// Astra · g · Activation follows the named space into its own Window.
(() => {
  const { esc } = DuntonKit;
  const states = [
    ['rest', 'Restore eligible View'], ['new-view', 'Create a View in the chosen space'],
    ['first-use', 'First Project use: choose a Profile'], ['general', 'Ordinary browsing'],
    ['last-active', 'Last-active space'], ['default-space', 'Explicit default space'],
    ['choose-space', 'Direct named-space choice'], ['resolved', 'Unchosen cross-Profile route'],
    ['why', 'Why this space opened'], ['ambiguous', 'Ambiguous destination'],
    ['disposable', 'Temporary execution browser'], ['restricted', 'Restricted browser: access record unavailable'],
    ['unavailable', 'Profile unavailable'], ['repair', 'Profile repair'],
    ['thread-unavailable', 'Unavailable continuation'], ['difficult', 'Forty tabs, exact identity'],
  ].map(([id, label]) => ({ id, label, ...(id === 'difficult' ? { tabSet: 'month3' } : id === 'new-view' ? { tabSet: 'empty' } : {}) }));
  const button = (act, label, extra = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${extra}>${label}</button>`;
  Dunton.view({
    id: '13-activation', variant: 'g', name: 'The named next place', familiar: 'new',
    states, quietState: 'rest', taskState: 'first-use',
    slot: { default: 'page', resolved: 'band', why: 'band' },
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: [], shared: ['astra.project-ops.css'], keys: ['Escape'],
    mount(ctx) {
      let state = ctx.state, stack = [], firstProject = false, origin = ctx.shell.spaces.current(), originTab = ctx.shell.tabs.activeId();
      let routedTab = null, routed = false, drewState = null, providerMissing = false;
      const project = () => ctx.data.projects.find(p => p.id === (firstProject ? 'q1-hiring' : 'halden'));
      const space = id => ctx.shell.spaces.list().find(s => s.id === id);
      const profile = id => ctx.data.profiles.find(p => p.id === id);
      const destination = id => { const s = space(id); return s ? `<span data-heft="content">${esc(s.name)}</span><span class="pg-destination-profile">${esc(profile(s.profile)?.name)} Profile</span>` : ''; };
      const change = s => { stack.push({ state, act: document.activeElement?.dataset?.act, scroll:ctx.root.scrollTop || 0 }); state = s; draw(true); };
      const exit = () => ctx.go('03-home', { state: 'reentry' });
      function resume(id, create = false, thread = false) {
        if (!space(id)) return change('unavailable');
        ctx.shell.spaces.activate(id);
        const tabs = ctx.shell.tabs.list();
        const target = !create && tabs.find(t => !t.view && (!t.kind || t.kind !== 'thread'));
        if (target) { ctx.shell.tabs.activate(target.id); ctx.shell.anchor('active-tab')?.focus(); }
        else {
          const saved = ctx.data.views[id]?.find(t => thread ? t.kind === 'thread' : t.kind !== 'thread');
          if (saved?.url) {
            const tab = ctx.shell.tabs.open({ title: saved.title, url: saved.url, site: saved.site });
            ctx.shell.tabs.activate(tab); ctx.shell.anchor('active-tab')?.focus();
          } else if (thread) { providerMissing = true; draw(true); } else { ctx.shell.tabs.open({ title: 'Home', url: '', site: null }); ctx.go('03-home', { state: 'reentry' }); }
        }
      }
      function undoRoute() {
        if (routedTab) { ctx.shell.spaces.activate('halden-staging'); if (ctx.shell.tabs.list().some(t => t.id === routedTab)) ctx.shell.tabs.close(routedTab, { silent:true }); }
        ctx.shell.spaces.activate(origin);
        if (originTab) ctx.shell.tabs.activate(originTab); else exit();
      }
      function draw(focus = false) {
        if (['disposable', 'restricted'].includes(state) && !ctx.ai.on('runs')) { ctx.root.replaceChildren(); queueMicrotask(() => { if (!ctx.signal.aborted) exit(); }); return; }
        if (state === 'thread-unavailable' && !ctx.ai.on('threads')) { ctx.root.replaceChildren(); queueMicrotask(() => { if (!ctx.signal.aborted) exit(); }); return; }
        const p = project();
        if (state === 'resolved' || state === 'why') {
          ctx.root.innerHTML = `<div class="pg-band" data-f6-region>${state === 'resolved'
            ? `<span>Opened in ${destination('halden-staging')}.</span>${button('undo-route', 'Undo')}${button('why', 'Why?')}`
            : `<span>The originating rule is unavailable.</span>${button('open-rule', 'Inspect link rules')}${button('resolved', 'Back')}`}</div>`;
          return;
        }
        let body = '';
        const choose = ['choose-space', 'ambiguous'].includes(state);
        if (state === 'first-use') body = `<p>Choose a Profile for <span data-heft="content">${esc(p.name)}</span>.</p><div class="pg-actions" data-choice-set>${ctx.data.profiles.map(pr => button('create-space', `Use ${esc(pr.name)} Profile`, `data-profile="${esc(pr.id)}"`)).join('')}${button('general', 'Browse in a General space')}</div><p>Spaces using one Profile share its sign-ins.</p>${button('cancel', 'Cancel')}`;
        else if (state === 'general') body = `<p>Choose where to browse without opening a Project space.</p><div class="pg-actions" data-choice-set>${ctx.shell.spaces.list().filter(s => !s.project && ['studio-general','personal-general'].includes(s.id)).map(s => button('space', destination(s.id), `data-space="${esc(s.id)}"`)).join('')}</div>`;
        else if (choose) body = `<p>${state === 'ambiguous' ? 'Choose where to open this link.' : 'Open this Project in:'}</p><div class="pg-activation-list" data-choice-set>${ctx.shell.spaces.list().filter(s => s.project === 'halden').map(s => button('space', destination(s.id), `data-space="${esc(s.id)}"`)).join('')}</div>${state === 'ambiguous' ? button('cancel', 'Cancel') : ''}`;
        else if (state === 'new-view') body = `<p>No eligible open tab in ${destination('studio-halden')}.</p>${button('new-view-open', `Open a tab in ${destination('studio-halden')}`)}`;
        else if (state === 'unavailable' || state === 'repair') body = `<p>${esc(profile('halden').name)} Profile could not open. Your Project is safe.</p>${state === 'repair' ? '<p>Check that this Profile is available on this device, then try opening it again. No other Profile is selected.</p>' : ''}<div class="pg-actions">${button(state === 'repair' ? 'retry-profile' : 'repair', state === 'repair' ? 'Try this Profile again' : 'Repair Profile')}${button('choose-space', 'Choose another space')}${button('cancel', 'Cancel')}</div>`;
        else if (state === 'thread-unavailable') {
          const t = ctx.data.threads.find(t => t.project === 'halden');
          body = `<div data-ai-feature="threads"><p><span data-heft="content">${esc(t.title)}</span> could not reopen. Its reference is kept.</p>${providerMissing ? '<p>The saved provider link is unavailable. The reference remains in this Project.</p>' : button('external-thread', `Open on Claude in ${destination('studio-halden')}`)}</div>`;
        } else if (state === 'disposable' || state === 'restricted') body = `<div data-ai-feature="runs"><p>${state === 'disposable' ? 'Temporary Run browser. No personal sign-ins.' : 'Run browser. Its confirmed browser-access record is unavailable. Pages stay inaccessible.'}</p>${button('view-run', 'View Run')}</div>`;
        else body = `${button('resume', `Resume in ${destination('studio-halden')}`)}<p>${state === 'default-space' ? 'Your default for this Project.' : state === 'last-active' ? 'Last used here.' : `Last open: <span data-heft="content">${esc(ctx.data.views['studio-halden'][0].title)}</span>`}</p>${['last-active','default-space'].includes(state) ? button('choose-space', 'Choose another space') : ''}`;
        ctx.root.innerHTML = `<section class="pg" data-f6-region><div class="pg-actions">${button('back', 'Back')}</div><h1 tabindex="-1"><span data-heft="content">${esc(p.name)}</span></h1><h2>Open Project</h2>${body}</section>`;
        if (focus) ctx.root.querySelector('h1')?.focus();
      }
      ctx.root.addEventListener('click', e => {
        const el = e.target.closest('[data-act]'); if (!el) return;
        const act = el.dataset.act;
        if (act === 'resume') return resume('studio-halden');
        if (act === 'new-view-open') return resume('studio-halden', true);
        if (act === 'external-thread') return resume('studio-halden', true, true);
        if (act === 'space') return resume(el.dataset.space);
        if (act === 'create-space') {
          const p = project();
          const id = ctx.shell.spaces.create({ project: p.id, profile: el.dataset.profile, name: p.name });
          if (id) resume(id); return;
        }
        if (act === 'undo-route') return undoRoute();
        if (act === 'why' || act === 'resolved') return ctx.go('13-activation', { variant: 'g', state: act });
        if (act === 'open-rule') return ctx.go('23-route-announce', { state: 'recall' });
        if (act === 'view-run') return ctx.go('17d-run-review', { variant: 'g', state: 'running' });
        if (act === 'retry-profile') { ctx.announce('This Profile is still unavailable. Your Project is safe.'); return; }
        if (act === 'cancel') return exit();
        if (act === 'back') { const old = stack.pop(); if (!old) return exit(); state = old.state; draw(false); ctx.root.scrollTop = old.scroll; (ctx.root.querySelector(`[data-act="${old.act}"]`) || ctx.root.querySelector('h1'))?.focus(); return; }
        change(act);
      }, { signal: ctx.signal });
      return {
        setState(s) {
          const changed = s !== drewState; state = s; drewState = s; if (changed) { stack = []; firstProject = s === 'first-use'; }
          if (s === 'resolved' && !routed) {
            origin = ctx.shell.spaces.current(); originTab = ctx.shell.tabs.activeId(); routed = true;
            ctx.shell.spaces.activate('halden-staging');
            const t = ctx.data.views['halden-staging'][0];
            routedTab = ctx.shell.tabs.open({ title: t.title, url: t.url, site: t.site });
            ctx.announce('Opened in Halden staging, Halden client Profile. Undo is available.');
          }
          if (['restricted','disposable'].includes(s) && ctx.ai.on('runs')) ctx.shell.status({ runWindow: 'r-412', leaseShown: false });
          else ctx.shell.status({ runWindow:null, leaseShown:false });
          draw(changed && s !== 'resolved');
        },
        update() { const active = ctx.root.contains(document.activeElement) ? document.activeElement : null; const key = active?.dataset?.space ? `[data-space="${active.dataset.space}"]` : active?.dataset?.profile ? `[data-profile="${active.dataset.profile}"]` : active?.dataset?.act ? `[data-act="${active.dataset.act}"]` : null; const scroll = ctx.root.scrollTop; draw(false); ctx.root.scrollTop = scroll; if (key) ctx.root.querySelector(key)?.focus(); },
        onKey(c) { if (c === 'Escape' && ctx.summoned) { ctx.close(); return true; } return false; },
      };
    },
  });
})();
