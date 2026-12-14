// Astra · Direct search. Queries stay in this mounted view; routes stay in this Profile's local model.
(() => {
  const { esc } = DuntonKit;
  const states = ['quiet', 'known', 'custom-first', 'unknown', 'ambiguous', 'malformed', 'literal', 'url-wins', 'shelf-empty', 'shelf', 'create', 'rejected', 'broken', 'sign-in', 'unknown-sign-in', 'explanation', 'catalogue-failed', 'difficult'];
  const models = new Map();
  const store = id => { if (!models.has(id)) models.set(id, { routes: [], pinned: new Set(), disabled: new Set() }); return models.get(id); };
  function validate(template) {
    if ((template.match(/%s/g) || []).length !== 1) return 'Include %s exactly once for the query.';
    try {
      const u = new URL(template.replace('%s', 'query')), other = new URL(template.replace('%s', 'different-query'));
      if (u.protocol !== 'https:') return 'Use HTTPS.';
      if (u.username || u.password || other.username || other.password) return 'Remove the username and password.';
      if (u.origin !== other.origin) return 'Keep %s after the hostname. The destination host must stay fixed.';
      if (template.includes('\\')) return 'Use forward slashes in the address.';
      return '';
    } catch { return 'Enter a complete HTTPS address.'; }
  }
  Dunton.view({
    id: '63-bangs', variant: 'g', name: 'Open the search row', familiar: 'chrome', slot: 'overlay',
    states: states.map(id => ({ id, label: id.replaceAll('-', ' ') })), quietState: 'quiet', taskState: 'known',
    settings: ['search.engine'], keys: ['Enter', 'Escape'],
    mount(ctx) {
      let mode = 'quiet', lastState, input = '', shortcut = '', template = '', error = '', previous = '', selectedSignIn = '', target = '', sourceRoute = null, editingBang = null;
      const saved = () => store(ctx.profile.id);
      const routes = () => [...saved().routes, ...ctx.data.bangs.builtIn.filter(r => !saved().routes.some(custom => custom.bang === r.bang))];
      const engine = () => ctx.settings.explain('search.engine');
      const field = (label, key, value) => `<label>${label}<textarea rows="${key === 'template' ? 2 : 1}" data-field="${key}" aria-label="${label}" spellcheck="false">${esc(value)}</textarea></label>`;
      const button = (label, act, attrs = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${attrs}>${label}</button>`;
      function parse() {
        let q = input, account = '';
        if (/^(https?:\/\/|[^\s/]+\.[a-z]{2,}\/)/i.test(q)) return { url: q };
        if (q.startsWith('!!')) return { fallback: q.slice(1), literal: true };
        if (q.startsWith('!as ')) {
          const match = q.match(/^!as\s+(.+?)\s+(!\S+\s+.*)$/);
          if (!match) return { fallback: q };
          account = match[1]; q = match[2];
        }
        const match = q.match(/^(![a-z0-9-]+)(?:\s+([\s\S]*))?$/i);
        const route = match && routes().find(r => r.bang === match[1] && !saved().disabled.has(r.bang));
        if (!route) return { fallback: q, account };
        const full = route.url.startsWith('https://') ? route.url : `https://${route.url}`;
        if (validate(full)) return { fallback: match[2] || '', broken: route, account };
        return { route, query: match[2] || '', url: full.replace('%s', encodeURIComponent(match[2] || '')), host: new URL(full.replace('%s', 'query')).hostname, account };
      }
      function place() {
        const el = ctx.root.querySelector('.bg-card'); if (!el) return;
        const a = ctx.shell.address.rect(), p = ctx.shell.page.rect();
        const width = Math.min(360, ctx.windowSize.width - 32, p.width - 24);
        el.style.width = `${width}px`; el.style.left = `${Math.min(Math.max(12, a?.x ?? p.x + 12), ctx.windowSize.width - width - 12)}px`;
        el.style.top = `${a ? a.y + a.height + 8 : p.y + 12}px`;
        el.style.maxHeight = `${Math.max(100, ctx.windowSize.height - (a ? a.y + a.height + 8 : p.y + 12) - 16)}px`;
      }
      function draw() {
        const old = document.activeElement, inside = ctx.root.contains(old), key = old?.dataset.field || old?.dataset.act;
        const start = old?.selectionStart, end = old?.selectionEnd;
        if (mode === 'quiet' || mode === 'url-wins') { ctx.root.replaceChildren(); return; }
        const e = engine(), p = parse(); let body = '';
        const footer = `<div class="bg-engine" data-setting-entry="search.engine">${button(`Search with ${esc(e.label)}`, 'engine', 'aria-haspopup="menu"')}<span>${esc(e.source)}</span></div>`;
        const head = `<header><h1 tabindex="-1">My Bangs</h1><span data-heft="content">${esc(ctx.profile.name)}</span> Profile</header>`;
        if (mode === 'create' || mode === 'rejected') {
          let host = ''; try { host = new URL(template.replace('%s', 'query')).hostname; } catch {}
          body = `${head}<form>${field('Shortcut', 'shortcut', shortcut)}${field('Exact template · %s is the query', 'template', template)}<p>Final host: ${esc(host || 'Enter an HTTPS address')}</p>${error ? `<p role="alert">${esc(error)}</p>` : ''}<div class="bg-actions">${button('Save route', 'save')}${button('Cancel', 'cancel-edit')}</div></form>`;
        } else if (mode === 'shelf' || mode === 'shelf-empty' || mode === 'catalogue-failed') {
          const list = mode === 'shelf-empty' ? [] : routes().filter(r => saved().pinned.has(r.bang) || saved().disabled.has(r.bang) || saved().routes.includes(r));
          body = `${head}<p>${list.length ? 'Pinned first. Routes belong to this Profile.' : 'No saved routes. These belong to your Profile.'}</p>${mode === 'catalogue-failed' ? '<p role="status">Couldn’t update built-in routes. Previous verified routes remain available.</p>' : ''}<ul>${list.map(r => `<li><span data-heft="content">${esc(r.bang)} · ${esc(r.name)}</span><span>${saved().disabled.has(r.bang) ? 'Disabled' : saved().pinned.has(r.bang) ? 'Pinned' : 'Custom'}</span>${button('Edit', 'edit', `data-bang="${esc(r.bang)}" aria-label="Edit ${esc(r.bang)}"`)}</li>`).join('')}</ul><div class="bg-actions">${button('Add route', 'create')}${button('Back to search', 'back')}${mode === 'catalogue-failed' ? button('Try again', 'retry') : ''}</div>`;
        } else if (mode === 'explanation') {
          body = `<h1>Why this page?</h1><p>Search destination: ${esc(target)}${sourceRoute ? `, from ${esc(sourceRoute.bang)}` : ''}.</p><p>Opened in <span data-heft="content">${esc(ctx.space.name)} · ${esc(ctx.profile.name)}</span> Profile. Search changed the address only.</p>${button('Close', 'close')}`;
        } else if (p.route) {
          const custom = saved().routes.includes(p.route) || mode === 'custom-first';
          const signIns = ctx.data.signInsByProfile[ctx.profile.id] || [], signIn = signIns.find(s => s.name.toLowerCase() === p.account.toLowerCase());
          body = `<header><h1 data-heft="content">${esc(p.route.name)}</h1><span>${esc(p.host)}</span></header><p class="bg-query">${esc(p.query)}</p><p>${custom ? 'Custom' : saved().pinned.has(p.route.bang) ? 'Favourite' : 'Built in'}</p><p class="bg-url">${esc(p.url)}</p>${custom ? `<p>Your search goes directly to ${esc(p.host)}.</p>` : ''}${p.account ? signIn ? `<p>After routing: Open as <span data-heft="content">${esc(signIn.name)}</span> · <span data-heft="content">${esc(ctx.profile.name)}</span> Profile.</p>` : `<p>No saved Sign-in named “${esc(p.account)}” here.</p><div class="bg-actions">${button('Choose saved Sign-in', 'sign-in')}${button('Continue without it', 'without')}</div>` : ''}<div class="bg-actions">${button(saved().pinned.has(p.route.bang) ? 'Unpin' : 'Pin', 'pin')}${button('Disable', 'disable')}${button('Search normally instead', 'normal')}${button('My Bangs', 'shelf')}</div>${footer}`;
        } else {
          body = `<h1>${mode === 'broken' || p.broken ? 'Saved route needs repair' : p.literal ? 'Search literally' : 'No exact match'}</h1><p>Search ${esc(e.label)} for “${esc(p.fallback ?? input)}”.${p.literal ? ' Bang not applied.' : ''}</p>${mode === 'broken' || p.broken ? button('Repair route', 'repair') : ''}${footer}<div class="bg-actions">${button('Search normally instead', 'normal')}${button('My Bangs', 'shelf')}</div>`;
        }
        ctx.root.innerHTML = `<section class="bg-card" aria-label="Direct search" data-f6-region>${body}</section>`; place();
        if (old && ctx.root.contains(old)) return;
        if (key && inside) {
          const next = [...ctx.root.querySelectorAll('[data-field], [data-act]')].find(n => (n.dataset.field || n.dataset.act) === key);
          next?.focus({ preventScroll: true }); if (typeof start === 'number' && next?.setSelectionRange) next.setSelectionRange(start, end);
        }
      }
      function show(next, focus) { mode = next; draw(); if (focus) ctx.root.querySelector(focus)?.focus(); }
      function openSearch(normal = false) {
        const p = parse();
        if (!normal && p.account && !(ctx.data.signInsByProfile[ctx.profile.id] || []).some(s => s.name.toLowerCase() === p.account.toLowerCase())) { show('unknown-sign-in'); return; }
        if (normal || !p.url) {
          const q = p.literal ? p.fallback : p.query ?? p.fallback ?? input;
          const urls = { google: 'https://google.com/search?q=', duckduckgo: 'https://duckduckgo.com/?q=', kagi: 'https://kagi.com/search?q=', ecosia: 'https://ecosia.org/search?q=' };
          target = `${urls[engine().value]}${encodeURIComponent(q)}`;
        } else target = p.url.startsWith('http') ? p.url : `https://${p.url}`;
        sourceRoute = normal ? null : p.route;
        const tabId = ctx.shell.tabs.open({ title: p.route?.name || engine().label, url: target, site: p.route?.id === 'wiki' || p.route?.id === 'w' ? 'wikipedia' : 'blog' }, { background: true });
        ctx.shell.tabs.select(tabId);
        input = ''; ctx.shell.address.restoreText(); show('explanation');
      }
      ctx.root.addEventListener('input', event => { const f = event.target.dataset.field; if (f === 'shortcut') shortcut = event.target.value; if (f === 'template') template = event.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('submit', e => e.preventDefault(), { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, p = parse();
        if (act === 'engine') return ctx.openMenu([{ heading: engine().text }, ...ctx.settings.values('search.engine').map(o => ({ label: `Search with ${o.label}`, value: o.value, role: 'menuitemradio', checked: engine().value === o.value, setting: 'search.engine' }))], { at: b, label: 'Search with', onPick: item => ctx.settings.set('search.engine', item.value, { scope: 'profile', toast: `Search with ${ctx.settings.labelOf('search.engine', item.value)}` }) });
        if (act === 'shelf') { previous = input; return show('shelf', 'h1'); }
        if (act === 'back' || act === 'cancel-edit') { input = previous || input; ctx.shell.address.setText(input); return show(act === 'back' ? 'known' : 'shelf'); }
        if (act === 'create' || act === 'repair' || act === 'edit') {
          const r = routes().find(x => x.bang === b.dataset.bang) || p.broken;
          editingBang = r && saved().routes.includes(r) ? r.bang : null;
          shortcut = r?.bang || (act === 'repair' ? ctx.data.bangs.broken : ''); template = r ? `https://${r.url.replace(/^https:\/\//, '')}` : ''; error = ''; return show('create', '[data-field="shortcut"]');
        }
        if (act === 'save') {
          const collision = shortcut.toLowerCase() === '!as' || routes().some(r => r.bang.toLowerCase() === shortcut.toLowerCase() && r.bang !== editingBang);
          error = !/^![a-z][a-z0-9-]*$/i.test(shortcut) ? 'Start with !, then use letters, numbers or hyphens.' : collision ? 'This shortcut already exists. Choose another shortcut.' : validate(template);
          if (error) { show('rejected', error.startsWith('Start') || collision ? '[data-field="shortcut"]' : '[data-field="template"]'); return; }
          const model = saved(), savedShortcut = shortcut, originalBang = editingBang, old = model.routes.find(r => r.bang === originalBang);
          const route = { id: shortcut.slice(1), bang: shortcut, name: new URL(template.replace('%s', 'query')).hostname, url: template };
          model.routes = [...model.routes.filter(r => r.bang !== originalBang), route];
          ctx.toast('Route saved in this Profile', { undo: () => { model.routes = model.routes.filter(r => r.bang !== savedShortcut); if (old) model.routes.push(old); draw(); } });
          return show('shelf');
        }
        if (act === 'pin' || act === 'disable') {
          if (!p.route) return; const set = act === 'pin' ? saved().pinned : saved().disabled, bang = p.route.bang, was = set.has(bang);
          was ? set.delete(bang) : set.add(bang); draw(); ctx.toast(act === 'pin' ? was ? 'Unpinned' : 'Pinned' : 'Route disabled', { undo: () => { was ? set.add(bang) : set.delete(bang); draw(); } }); return;
        }
        if (act === 'normal') return openSearch(true);
        if (act === 'without') { input = input.replace(/^!as\s+.+?\s+(?=!)/, ''); ctx.shell.address.setText(input); return draw(); }
        if (act === 'sign-in') return ctx.openMenu((ctx.data.signInsByProfile[ctx.profile.id] || []).map(s => ({ label: `Open as ${s.name}`, name: s.name })), { at: b, label: 'Sign-ins', onPick: item => { selectedSignIn = item.name; input = input.replace(/^!as\s+.+?\s+(?=!)/, `!as ${selectedSignIn} `); ctx.shell.address.setText(input); draw(); } });
        if (act === 'retry') { ctx.announce('Built-in routes remain available. Update is still unavailable.'); return; }
        if (act === 'close') { show('quiet'); ctx.close(); }
      }, { signal: ctx.signal });
      ctx.shell.address.on('input', event => { input = event.target.value; mode = /^https?:\/\//i.test(input) || !input.startsWith('!') ? 'quiet' : 'known'; draw(); });
      ctx.shell.address.onMove(place); ctx.settings.on('search.engine', draw);
      return {
        setState(id) {
          if (lastState === id) { draw(); return; } lastState = id; mode = id; error = '';
          const defaults = { known: '!wiki octopus', 'custom-first': '!jira HAL-247', unknown: '!zz octopus', ambiguous: '!wi octopus', malformed: '! wiki octopus', literal: '!!wiki octopus', 'url-wins': 'https://en.wikipedia.org/wiki/Octopus', broken: `${ctx.data.bangs.broken} octopus`, 'sign-in': `!as ${(ctx.data.signInsByProfile[ctx.profile.id] || [])[0]?.name || 'Admin'} !wiki octopus`, 'unknown-sign-in': '!as Research !wiki octopus', difficult: '!wiki octopus anatomy and physiology across shallow reefs and the deep sea' };
          input = defaults[id] || input; if (id === 'custom-first') {
            // Review fixture: a user-created copy, isolated to this Profile; unowned seeded custom routes are never enumerated.
            const original = ctx.data.bangs.builtIn.find(r => r.id === 'wiki');
            const draft = { ...original, id: 'my-wiki', bang: '!my-wiki' };
            if (!saved().routes.some(r => r.bang === draft.bang)) saved().routes.push(draft);
            input = '!my-wiki octopus';
          }
          if (id === 'shelf') saved().pinned.add(ctx.data.bangs.pinned);
          if (id === 'create' || id === 'rejected') { editingBang = null; shortcut = '!docs'; template = id === 'rejected' ? 'http://example.org/search?q=%s' : ''; error = id === 'rejected' ? 'Use HTTPS.' : ''; }
          if (id === 'explanation') { const r = ctx.data.bangs.builtIn.find(x => x.id === 'wiki'); sourceRoute = r; target = `https://${r.url.replace('%s', 'octopus')}`; }
          if (input && !['quiet', 'shelf', 'shelf-empty', 'create', 'rejected', 'catalogue-failed', 'explanation'].includes(id)) ctx.shell.address.setText(input);
          draw();
        },
        update: draw,
        onKey(combo) { if (combo === 'Escape' && mode !== 'quiet') { if (['create', 'rejected'].includes(mode)) show('shelf'); else { show('quiet'); ctx.shell.address.restoreText(); ctx.close(); } return true; } if (combo === 'Enter' && document.activeElement === ctx.shell.address.input() && mode !== 'quiet' && mode !== 'url-wins') { openSearch(); return true; } return false; },
        unmount() { input = ''; ctx.shell.address.restoreText(); },
      };
    },
  });
  Dunton.frameHook({ view: '63-bangs', variant: 'g', hook: 'menu', menu: 'browser', items: () => [{ label: 'My Bangs', act: 'bangs-g' }], onPick: (_, info) => info.go('63-bangs', { state: 'shelf', variant: 'g' }) });
  Dunton.command({ id: 'astra-browser-basics-bangs', label: 'My Bangs', need: ['direct search', 'saved search shortcuts', 'My Bangs'], run: ctx => ctx.go('63-bangs', { state: 'shelf', variant: 'g' }) });
})();
