// Routing · D "The site button speaks" (Opus). Views 20–24 in one module. Design: views/routing/NOTES-opus.md.
// One sentence, one place: "Links to figma.com open in Halden onboarding · Studio Profile", hung from the site button.
// Silent when the person chose or the window decided; a note (W1) when a rule or the General fallback chose; a question
// (W2, the dialog slot: it traps focus) only when nothing can decide; a Glance route line (W3) for links from other apps;
// a row in the site button's menu (W4, frame hook) any time; and Settings › Where links open (24) lists the same sentences.
// Build departures from the notes: W2 sits in the dialog slot (the core measures a focus trap as a dialog), its four
// actions became candidate buttons + Always + Cancel with ⌥ for a Glance, and low confidence asks "how" in a second step.
(() => {
  const { esc, icon, mark, fav } = DuntonKit;
  const VIEWS = { plan: '20-routeplan', ask: '21-route-conflict', ext: '22-external-link', note: '23-route-announce', rules: '24-route-rules' };
  const DN = () => M.data; // ctx.data, kept by the latest mount (views read data through ctx; API § 4)
  const sp = id => DN().spaces.find(s => s.id === id);
  const pf = id => DN().profiles.find(p => p.id === sp(id)?.profile);
  const hostOf = url => (url ?? '').replace(/^[a-z]+:\/\//, '').split('/')[0];
  const C = s => `<span data-heft="content">${esc(s)}</span>`;
  // A space is always written with its Profile, Profile first, as the frame's space button does: "Studio · Halden onboarding".
  const who = (id, size = 16) => { const s = sp(id), p = pf(id); return s && p ? `<span class="rd-who">${mark(p, size)}<span>${C(DuntonKit.short(p))} · ${C(s.name)}</span></span>` : ''; };
  const whoText = id => `${DuntonKit.short(pf(id))} · ${sp(id)?.name}`;
  const ext = id => DN().external.find(e => e.id === id);
  const ruleOf = site => DN().rules.find(r => r.site === site && !r.path);
  const rectOf = r => r ? { left: r.left ?? r.x, top: r.top ?? r.y, right: (r.left ?? r.x) + r.width, bottom: (r.top ?? r.y) + r.height, width: r.width, height: r.height } : null;
  const later = fn => setTimeout(() => requestAnimationFrame(fn), 30);
  // In-place changes confirm inside the surface with their own Undo: remember what was stored and put exactly that back.
  const UNDO = [];
  function change(ctx, id, value, opts = {}) { const scope = opts.site ? 'site' : opts.scope; UNDO.push({ ctx, id, site: opts.site, scope, prev: ctx.settings.explain(id, { scope: scope ?? 'browser', site: opts.site }).stored }); ctx.settings.set(id, value, opts); }
  function undoChange() { const u = UNDO.pop(); if (!u) return; const o = { site: u.site, ...(u.scope ? { scope: u.scope } : {}) }; if (u.prev === undefined) u.ctx.settings.reset(u.id, { scope: u.scope ?? 'browser', site: u.site }); else u.ctx.settings.set(u.id, u.prev, o); }

  // Module memory (one page load): a pick carried from the question to the state after it, paused rules, the last route.
  // Hooks have no ctx (API § 7b) and views may not touch core settings, so the site-menu hook uses the ctx of the routing
  // view that is mounted now (requested as R-23d-1: settings in hookInfo).
  const M = { pick: null, lastRoute: null, detail: null, open: {}, data: null, ctx: null };
  const live = () => (M.ctx && !M.ctx.signal.aborted ? M.ctx : null);
  const hold = ctx => { M.data = ctx.data; M.ctx = ctx; };
  // Premises the fixtures do not hold yet (requested as R-20d-1): a second rule that disagrees, a locked Profile, a retired
  // space. Every string is a DuntonData string or plain UI copy.
  const FIGMA = 'figma.com', SHEETS = 'docs.google.com/spreadsheets', REVIEW = 'figma.com/design/k2Pq/Onboarding-v3?node-id=140';
  const JIRA_SITE = 'halden.atlassian.net';
  const SHEETS_URL = 'docs.google.com/spreadsheets/d/1Qx…', JIRA = 'halden.atlassian.net/browse/MOB-96', PR = 'github.com/tessellate/halden-app/pull/418';

  // The rule store is the `routes` row (per site). The fixtures' rules seed it silently, only where nothing is stored, so
  // the note, the site menu and Settings say the same thing.
  // The store keeps a site's rule per Profile, while a fixture rule holds in every Profile: seed in the Profile on screen,
  // after the space is active. `force` puts the fixture back when a state starts (a state is a premise).
  function seed(ctx, site, force = false) {
    const r = ruleOf(site); if (!r || r.paused) return;
    if (force || ctx.settings.explain('routes', { site }).stored === undefined) ctx.settings.set('routes', r.policy === 'ask' ? 'ask' : r.space, { site, silent: true });
  }
  function selectTab(ctx, test) { const t = ctx.shell.tabs.list().find(test); if (t) ctx.shell.tabs.select(t.id); return t; }

  // ── W1 · the note that hangs from the site button (overlay; never takes focus; F6 reaches it) ──
  function Note(ctx, onAct) {
    const host = document.createElement('div'); host.className = 'rd-note-host'; ctx.root.append(host);
    let timer = 0;
    function place() {
      const box = host.querySelector('.rd-note'); if (!box) return;
      const plate = rectOf(ctx.shell.anchor('plate')); // the space button (the anchor is a rect in window coordinates)
      const a = (plate?.width ? plate : null) ?? rectOf(ctx.shell.address.rect()) ?? { left: 96, top: 40, right: 600, bottom: 76 }, p = rectOf(ctx.shell.page.rect()), W = ctx.windowSize.width;
      const w = Math.min(560, W - 32); box.style.width = 'auto'; box.style.maxWidth = `${w}px`;
      if (p && a.right <= p.left + 4) { // the address sits in a side column: open to its right, arrow pointing left
        box.dataset.side = 'left'; Object.assign(box.style, { left: `${p.left + 12}px`, top: `${Math.max(8, a.top - 4)}px` });
      } else {
        const left = Math.max(16, Math.min(a.left, W - w - 16));
        box.dataset.side = 'up'; box.style.setProperty('--ax', `${Math.max(14, Math.min(w - 28, a.left + 12 - left))}px`);
        Object.assign(box.style, { left: `${left}px`, top: `${a.bottom + 8}px` });
      }
    }
    function fold() { clearTimeout(timer); const box = host.querySelector('.rd-note'); if (!box) return; box.classList.add('rd-fold'); setTimeout(() => { host.innerHTML = ''; }, 220); }
    function arm() { clearTimeout(timer); timer = setTimeout(fold, 60000); } // stays a minute; the clock stops while used
    function draw(m) {
      clearTimeout(timer);
      if (!m) { host.innerHTML = ''; return; }
      host.innerHTML = `<section class="rd-note" data-f6-region aria-label="${esc(m.label ?? 'Where this page opened')}"${m.ai ? ` data-ai-feature="${m.ai}"` : ''}>
        ${m.blocks.map((b, i) => `<div class="rd-block" data-b="${i}"><div class="rd-words"><p class="rd-l1">${b.title}</p>${b.detail ? `<p class="rd-l2">${b.detail}</p>` : ''}</div>
          ${b.actions?.length ? `<p class="rd-acts">${b.actions.map(x => `<button type="button" class="dk-btn${x.primary ? ' dk-primary' : ''}" data-act="${x.act}"${x.name ? ` aria-label="${esc(x.name)}"` : ''}${x.menu ? ' aria-haspopup="menu"' : ''}>${esc(x.label)}${x.menu ? ` ${icon('chevron', 12)}` : ''}</button>`).join('')}</p>` : ''}</div>`).join('')}
</section>`;
      place(); arm();
    }
    host.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; onAct(b.dataset.act, b, +(b.closest('[data-b]')?.dataset.b ?? 0)); }, { signal: ctx.signal });
    host.addEventListener('pointerenter', () => clearTimeout(timer), { signal: ctx.signal, capture: true });
    host.addEventListener('focusin', () => clearTimeout(timer), { signal: ctx.signal });
    host.addEventListener('focusout', arm, { signal: ctx.signal });
    ctx.shell.address.onMove(place);
    const focus = sel => later(() => host.querySelector(sel)?.focus());
    const has = el => host.contains(el);
    return { draw, place, fold, focus, has, stop: () => clearTimeout(timer) };
  }

  // The routed page: a rule chose the space; the note says so, with Undo and Change rule (20 rule-selected, all of 23).
  function Routed(ctx, N) {
    // The route a rule made: a Jira link clicked in Studio's Halden onboarding opened in the client's own Profile.
    const R = { site: JIRA_SITE, dest: 'halden-sso', from: 'studio-halden', kind: 'cross' };
    const models = {
      cross: () => ({ blocks: [{ title: `Opened in ${who(R.dest, 18)}`, detail: `Your rule for ${C(R.site)}`, actions: [{ act: 'undo-nav', label: 'Undo' }, { act: 'change', label: 'Change rule', menu: true }] }] }),
      same: () => ({ blocks: [{ title: `Opened in ${who(R.dest, 18)}`, detail: `Your rule for ${C(R.site)} · From ${who('halden-staging', 14)}: same Profile, same sign-ins`, actions: [{ act: 'undo-nav', label: 'Undo' }, { act: 'change', label: 'Change rule', menu: true }] }] }),
      'undo-used': () => ({ blocks: [{ title: `Closed it and brought you back to ${who(R.from, 18)}`, detail: `Your rule for ${C(R.site)} hasn’t changed.`, actions: [{ act: 'here', label: 'Open here instead', name: `Open in ${whoText(R.from)} this time` }, { act: 'change', label: 'Change rule', menu: true }] }] }),
      paused: () => ({ blocks: [{ title: 'Rule paused', detail: `Links to ${C(R.site)} now open where you click them.`, actions: [{ act: 'unpause', label: 'Undo' }, { act: 'all', label: 'See all rules' }] }] }),
      repeated: () => ({ blocks: [
        { title: `3 links to ${C(R.site)} opened in ${who(R.dest, 18)}`, detail: `Your rule for ${C(R.site)}`, actions: [{ act: 'undo-nav', label: 'Undo last', name: 'Undo the last one' }, { act: 'change', label: 'Change rule', menu: true }] },
        { title: `Opened in ${who('studio-halden', 18)}`, detail: `Your rule for ${C(FIGMA)}`, actions: [{ act: 'undo-nav', label: 'Undo', name: 'Undo the figma.com link' }, { act: 'change-2', label: 'Change rule', name: 'Change rule for figma.com', menu: true }] }] }),
    };
    function enter(kind) {
      R.kind = kind; R.back = null; R.from = kind === 'same' ? 'halden-staging' : 'studio-halden';
      ctx.shell.spaces.activate(kind === 'undo-used' ? R.from : R.dest);
      seed(ctx, JIRA_SITE, true); seed(ctx, FIGMA, true);
      if (kind === 'paused') { change(ctx, 'routes', 'none', { site: R.site }); ctx.announce(`Rule paused. Links to ${R.site} now open where you click them.`); }
      if (kind !== 'undo-used') selectTab(ctx, t => hostOf(t.url) === R.site);
      if (kind === 'expired') { M.lastRoute = { site: R.site, space: R.dest }; return N.draw(null); }
      N.draw(models[kind === 'undo-available' ? 'cross' : kind]());
      if (kind === 'cross' || kind === 'same') ctx.announce(`Opened in ${whoText(R.dest)} by your rule for ${R.site}. Press F6 to undo or change it.`);
      if (kind === 'undo-available') N.focus('[data-act="undo-nav"]');
    }
    function menu(at, site) {
      seed(ctx, site); const ex = ctx.settings.explain('routes', { site });
      ctx.openMenu([{ heading: `Links to ${site}${ex.source ? ` · ${ex.source}` : ''}` }, { label: 'Always open in another space…', act: 'move' },
        { label: 'Ask each time', act: 'ask', setting: 'routes' }, { label: 'Stop opening here', act: 'none', setting: 'routes' },
        { label: 'Pause this rule', act: 'pause' }, { label: 'See all rules', act: 'all' }], { at, label: 'Change rule', onPick: it => pick(it, site) });
    }
    function pick(it, site) {
      if (it.act === 'all') return ctx.go(VIEWS.rules, { state: 'list', variant: 'd' });
      if (it.act === 'pause') { change(ctx, 'routes', 'none', { site }); N.draw(models.paused()); ctx.announce(`Rule paused. Links to ${site} now open where you click them.`); return N.focus('[data-act="unpause"]'); }
      // The space menu opens after "Change rule" has closed: opened inside onPick, the closing menu took it along (fix round 2).
      // It changes the rule, not only this link (fix round 3: "Open this link in" left a tester unsure which changed).
      if (it.act === 'move') return later(() => spaceMenu(ctx, N.has(document.activeElement) ? document.activeElement : null, `Always open ${site} links in`, id => {
        R.back = ctx.space.id; change(ctx, 'routes', id, { site }); ctx.shell.spaces.activate(id);
        const text = `Links to ${site} now open in ${whoText(id)}. This one moved there too.`;
        ctx.announce(text);
        N.draw({ blocks: [{ title: `Links to ${C(site)} now open in ${who(id, 18)}`, detail: 'This one moved there too.', actions: [{ act: 'undo-set', label: 'Undo' }, { act: 'all', label: 'See all rules' }] }] });
        N.focus('[data-act="undo-set"]');
      }, { current: ctx.settings.get('routes', { site }), from: R.from }));
      change(ctx, 'routes', it.act, { site });
      const text = it.act === 'ask' ? `Links to ${site} will ask each time.` : `Links to ${site} now open where you click them.`;
      ctx.announce(text);
      N.draw({ blocks: [{ title: esc(text), detail: 'Nothing else changed.', actions: [{ act: 'undo-set', label: 'Undo' }, { act: 'all', label: 'See all rules' }] }] });
      N.focus('[data-act="undo-set"]');
    }
    function act(a, el, i) {
      if (a === 'change') return menu(el, R.site);
      if (a === 'change-2') return menu(el, FIGMA);
      if (a === 'undo-nav') { R.kind = 'undo-used'; ctx.shell.spaces.activate(R.from); seed(ctx, R.site); N.draw(models['undo-used']()); ctx.announce(`Closed it. You are back in ${whoText(R.from)}. Your rule did not change.`); return N.focus('[data-act="here"]'); }
      if (a === 'here') { N.draw(null); return ctx.announce(`Opened in ${whoText(R.from)}`); }
      if (a === 'unpause' || a === 'undo-set') { undoChange(); if (R.back) { ctx.shell.spaces.activate(R.back); R.back = null; } N.draw(models[R.kind === 'same' ? 'same' : 'cross']()); ctx.announce('Put back. The rule works as before.'); return N.focus('[data-act="change"]'); }
      if (a === 'all') return ctx.go(VIEWS.rules, { state: 'list', variant: 'd' });
      return i;
    }
    return { enter, act };
  }

  // A menu of every usable space, grouped by Profile (an explicit, exactly labelled choice: silent afterwards).
  // A rule's menu (`rule`: { current, from }) writes Profile first, ticks the rule's space and marks where the link was clicked.
  function spaceMenu(ctx, at, heading, done, rule) {
    const groups = DN().profiles.map(p => DN().spaces.filter(s => s.profile === p.id));
    const items = [{ heading }];
    groups.forEach((g, i) => { if (i) items.push('separator'); for (const s of g) items.push(rule ? { label: whoText(s.id), role: 'menuitemradio', checked: s.id === rule.current, note: s.id === rule.from ? 'You clicked the link here' : undefined, act: 'space', value: s.id } : { label: `${s.name} · ${DuntonKit.short(pf(s.id))}`, act: 'space', value: s.id }); });
    ctx.openMenu(items, { at: at ?? { x: (rectOf(ctx.shell.page.rect())?.left ?? 0) + 160, y: (rectOf(ctx.shell.page.rect())?.top ?? 0) + 120 }, label: heading, onPick: it => it.value && done(it.value) });
  }

  // ── W3 · a Glance window (links from other apps; also the in-window Glance after a question) ──
  function Glance(ctx) {
    const host = document.createElement('div'); host.className = 'rd-glance-host'; ctx.root.append(host);
    let g = null;
    function place() {
      const box = host.querySelector('.rd-glance'); if (!box) return;
      const W = ctx.windowSize.width, H = ctx.windowSize.height;
      if (g.inWindow) { const p = rectOf(ctx.shell.page.rect()); const w = Math.min(680, p.width - 48), h = Math.min(460, p.height - 48); return Object.assign(box.style, { width: `${w}px`, height: `${h}px`, left: `${p.left + (p.width - w) / 2}px`, top: `${p.top + 24}px` }); }
      const w = Math.min(720, W - 200), h = g.card ? null : Math.min(520, H - 140);
      Object.assign(box.style, { width: `${g.card ? Math.min(420, W - 200) : w}px`, height: h ? `${h}px` : '', left: `${Math.round((W - (g.card ? Math.min(420, W - 200) : w)) / 2 + 40)}px`, top: '92px' });
    }
    const site = () => hostOf(g.url);
    function route() {
      if (g.inWindow) return `<p class="rd-route rd-route-still">Glance in ${who(g.space, 14)}</p>`;
      if (g.guest) return `<div class="rd-guest"><p class="rd-l1">From ${C(g.app)} · Opened as a guest, signed in nowhere</p>${g.guestKept ? '' : `<p class="rd-l2">This address is new and looks like halden-bank.eu.</p>
        <p class="rd-acts"><button type="button" class="dk-btn" data-act="guest-open" aria-label="Open in ${esc(whoText('studio-general'))}">Open in ${who('studio-general', 14)}</button><button type="button" class="dk-btn" data-act="guest-keep">Keep browsing as guest</button></p>`}</div>`;
      const why = g.why === 'rule' ? `your rule for ${C(site())}` : g.why === 'none' ? `no rule for ${C(site())}` : '';
      const as = g.signIn ? ` · as ${C(g.signIn)}` : '';
      return `<button type="button" class="rd-route" data-act="route" aria-haspopup="menu" aria-label="Opened in ${esc(whoText(g.space))} from ${esc(g.app)}. Change where links open">
        <span>From ${C(g.app)} · ${who(g.space, 14)}${why ? ` · ${why}` : ''}${as}</span>${g.tail ? `<span class="rd-tail" data-text="meta"> · already open, brought forward</span>` : ''}<span class="rd-change"> · Change</span>${icon('chevron', 12)}</button>`;
    }
    function cue() {
      if (g.cue === 'general') return `<div class="rd-cue"><p>Links from other apps open in General until you pick a space for a site.</p>
        <p class="rd-acts"><button type="button" class="dk-btn" data-act="once">Open in another space…</button><label class="rd-always"><input type="checkbox" data-act="remember"${g.always ? ' checked' : ''}> Always use the space I pick for ${C(site())}</label><button type="button" class="dk-btn dk-quiet" data-act="keep">Hide this tip</button></p></div>`;
      if (g.cue === 'default-browser') return `<div class="rd-cue"><p>Dunton isn’t your default browser.</p><p class="rd-acts"><button type="button" class="dk-btn" data-act="make-default">Make it the default</button><button type="button" class="dk-btn" data-act="keep">Not now</button></p></div>`;
      return '';
    }
    function draw(m) {
      g = m; if (!g) { host.innerHTML = ''; return; }
      if (g.card) {
        host.innerHTML = `<section class="rd-glance rd-card" data-f6-region aria-label="Link from ${esc(g.app)} not opened"><p class="rd-l1">Dunton didn’t open this link from ${C(g.app)}</p>
          <p class="rd-l2">It would run code instead of opening a page.</p><p class="rd-acts"><button type="button" class="dk-btn" data-act="close-card">Close</button></p></section>`;
        place(); return later(() => host.querySelector('[data-act="close-card"]')?.focus());
      }
      host.innerHTML = `<section class="rd-glance${g.inWindow ? ' rd-inwindow' : ''}" data-f6-region tabindex="-1" aria-label="Glance from ${esc(g.app ?? 'this window')}">
        <header class="rd-gbar">${fav(g.site)}<span class="rd-gurl">${C(g.url)}</span>
          <button type="button" class="dk-btn dk-quiet" data-act="promote">${g.closed ? 'Open in a new window' : 'Open as tab'}</button>
          <button type="button" class="dk-iconbtn" data-act="close" aria-label="${g.inWindow ? 'Close this Glance' : `Close and go back to ${esc(g.app)}`}">${icon('close', 14)}</button></header>
        ${route()}${cue()}${g.done ? `<p class="rd-done">${g.done} <button type="button" class="dk-btn" data-act="undo">Undo</button></p>` : ''}<div class="rd-gpage"></div></section>`;
      host.querySelector('.rd-gpage').append(ctx.contentRegion('web-page', { site: g.site, title: g.title, url: g.url }));
      place();
    }
    function routeMenu(at) {
      const exS = ctx.settings.explain('links.externalSpace', { scope: 'browser' }), exP = ctx.settings.explain('links.external', { scope: 'browser' });
      const s = site();
      const items = [
        ...(g.why === 'rule' ? [{ label: 'Open in another space…', act: 'once' }, { label: `Ask each time for ${s}`, act: 'ask' }, { label: 'Stop opening here', act: 'stop' }]
          : [{ label: `Always use the space I pick for ${s}`, role: 'menuitemcheckbox', checked: !!g.always, act: 'remember' }, { label: 'Open in another space…', act: 'once' }]),
        ...(g.signIn ? [{ heading: 'Open as' }, ...(DN().signInsByProfile[pf(g.space)?.id] ?? []).map(x => ({ label: `Open as ${x.name}`, role: 'menuitemradio', checked: x.name === g.signIn, act: 'sign-in', value: x.name }))] : []),
        { heading: `Links from other apps open in · ${exS.label}${exS.source ? ` · ${exS.source}` : ''}` }, // the value after the dot, never a bare dot (fix round 2)
        ...ctx.settings.values('links.externalSpace').map(o => ({ label: o.label, role: 'menuitemradio', checked: exS.value === o.value, act: 'xspace', value: o.value, setting: 'links.externalSpace' })),
        { heading: `Open as · ${exP.label}${exP.source ? ` · ${exP.source}` : ''}` },
        ...ctx.settings.values('links.external').map(o => ({ label: o.label, role: 'menuitemradio', checked: exP.value === o.value, act: 'xplace', value: o.value, setting: 'links.external' })),
        'separator', { label: 'Where links open…', act: 'all' }];
      ctx.openMenu(items, { at, label: 'Where links open', onPick: it => { if (it.act === 'remember') { g.always = !g.always; it.checked = g.always; return true; } return act(it.act, at, it); } });
    }
    const confirm = (text, focusUndo = true) => { g.done = esc(text); draw(g); ctx.announce(text); if (focusUndo) later(() => host.querySelector('[data-act="undo"]')?.focus()); };
    function act(a, el, it) {
      const s = g && site();
      if (a === 'route') return routeMenu(el);
      if (a === 'xspace' || a === 'xplace') {
        const id = a === 'xspace' ? 'links.externalSpace' : 'links.external';
        change(ctx, id, it.value);
        return confirm(a === 'xspace' ? `Links from other apps now open in ${ctx.settings.labelOf(id, it.value)}.` : `Links from other apps now open as ${ctx.settings.labelOf(id, it.value).toLowerCase()}.`);
      }
      if (a === 'undo') { undoChange(); g.done = null; draw(g); ctx.announce('Put back'); return later(() => host.querySelector('[data-act="route"]')?.focus()); }
      if (a === 'remember') { g.always = !!el.checked; return; }
      if (a === 'once') return later(() => spaceMenu(ctx, el, g.always ? `Always open ${s} links in` : 'Open this link in', id => {
        const always = !!g.always; g.space = id; g.why = always ? 'rule' : 'picked'; g.cue = null; g.always = false;
        if (always) { ctx.settings.set('routes', id, { site: s }); return confirm(`Saved: links to ${s} open in ${whoText(id)}.`); }
        g.done = null; draw(g); ctx.announce(`Opened in ${whoText(id)}`);
      }));
      if (a === 'ask' || a === 'stop') { ctx.settings.set('routes', a === 'ask' ? 'ask' : 'none', { site: s }); g.why = a === 'ask' ? 'picked' : 'none'; return confirm(a === 'ask' ? `Links to ${s} will ask each time.` : `Links to ${s} now open where you click them.`); }
      if (a === 'sign-in') { g.signIn = it.value; draw(g); return ctx.announce(`Opened as ${it.value}`); }
      if (a === 'keep') { g.cue = null; draw(g); ctx.announce('Tip hidden. Links from other apps keep opening in General.'); return later(() => host.querySelector('[data-act="route"]')?.focus()); }
      if (a === 'make-default') { g.cue = null; draw(g); return ctx.announce('Your Mac will ask you to confirm Dunton as the default browser.'); }
      if (a === 'guest-open') { Object.assign(g, { guest: false, space: 'studio-general', why: 'picked' }); draw(g); return ctx.announce(`Opened in ${whoText('studio-general')}`); }
      if (a === 'guest-keep') { g.guestKept = true; draw(g); return ctx.announce('Browsing as a guest. The page has no sign-ins.'); }
      if (a === 'promote') { const sp0 = g.space, t = { title: g.title, url: g.url, site: g.site }; draw(null); ctx.shell.desktop(null); ctx.shell.spaces.activate(sp0); ctx.shell.tabs.open(t);
        // Open as tab acts once (S19): say so, and offer the setting beside the receipt.
        const once = `Opened this link as a tab in ${whoText(sp0)}. Links from other apps still open as a Glance.`;
        if (ctx.settings.get('links.external') === 'tab') return ctx.announce(`Opened as a tab in ${whoText(sp0)}`);
        ctx.toast(once, { action: { label: 'Always as a tab', run: () => { ctx.settings.set('links.external', 'tab', { toast: 'Links from other apps now open as a tab' }); ctx.announce('Links from other apps now open as a tab'); } } });
        return ctx.announce(once); }
      if (a === 'close' || a === 'close-card') { const app = g.app; draw(null); return ctx.announce(g.inWindow ? 'Glance closed' : `Closed. Back to ${app}.`); }
      if (a === 'all') return ctx.go(VIEWS.rules, { state: 'list', variant: 'd' });
    }
    host.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && host.contains(b)) act(b.dataset.act, b, null); }, { signal: ctx.signal });
    ctx.shell.address.onMove(place);
    return { draw, place, arrive: () => later(() => (host.querySelector('.rd-card [data-act]') ?? host.querySelector('.rd-glance'))?.focus()), focusRoute: () => later(() => (host.querySelector('[data-act="route"]') ?? host.querySelector('button'))?.focus()), get: () => g };
  }
  // The links from other apps, from the fixtures (DuntonData.external), as Glance models.
  const fromExt = (id, extra = {}) => { const e = ext(id); const r = ruleOf(hostOf(e.url)); return { app: e.app, url: e.url, title: e.title, site: e.site, space: r && !r.paused ? r.space : 'studio-general', why: r && !r.paused ? 'rule' : 'none', ...extra }; };
  const APP_SITE = { Slack: 'slackapp', Mail: 'gmail', Calendar: 'calendar', Linear: 'linear' };
  function stage(ctx, app) { ctx.shell.desktop({ site: APP_SITE[app] ?? 'slackapp', title: app }); }

  // ── W2 · the question (dialog slot: it holds focus until answered) ──
  const ASKS = {
    explicit: { url: REVIEW, scope: FIGMA, line: 'Neither wins on its own.', cands: [{ space: 'studio-halden', why: `Your rule for ${C(FIGMA)}` }, { space: 'studio-halden-review', why: `${C('Halden onboarding redesign')} keeps this page here` }] },
    'same-profile': { url: REVIEW, scope: FIGMA, title: 'Which Studio space should this open in?', line: 'Neither wins on its own.',
      cands: [{ space: 'studio-halden', why: `Your rule for ${C(FIGMA)}` }, { space: 'studio-halden-review', why: `Your rule for ${C('figma.com/design')}` }] },
    'cross-profile': { url: SHEETS_URL, scope: SHEETS, line: 'Neither wins on its own.',
      cands: [{ space: 'personal-lisbon', why: `Your rule from ${C('21 Oct 2026')}` }, { space: 'studio-general', why: `Your rule from ${C('12 Oct 2026')}` }] },
    unavailable: { url: JIRA, scope: 'halden.atlassian.net', line: 'Your rule sends this link to a Profile that is locked.', cands: [{ space: 'halden-sso', why: 'Your rule', disabled: true }, { space: 'studio-halden', why: 'This window’s space' }] },
    low: { url: PR, scope: 'github.com', line: 'No rule covers this link.', low: true,
      cands: [{ space: 'halden-sso', why: 'The Profile you used last' }, { space: 'studio-general', why: '' }, { space: 'personal-general', why: '' }] },
  };
  function Sheet(ctx, { onOpen, onGlance, onCancel }) {
    const host = document.createElement('div'); host.className = 'rd-sheet-host'; ctx.root.append(host);
    let cfg = null, m = { always: false, step2: null };
    function draw() {
      if (!cfg) { host.innerHTML = ''; return; }
      if (m.step2) {
        host.innerHTML = `<div class="rd-sheet"><h2 class="rd-h" tabindex="-1">Open it in ${who(m.step2, 18)} as</h2><p class="rd-url">${C(cfg.url)}</p>
          <div class="rd-how" data-choice-set><button type="button" class="dk-btn dk-primary" data-act="glance">A Glance</button><button type="button" class="dk-btn" data-act="tab">A tab</button></div>
          <label class="rd-always"><input type="checkbox" data-act="always"${m.always ? ' checked' : ''}> Always use the space I pick for ${C(cfg.scope)}</label>
          <p class="rd-foot"><button type="button" class="dk-btn dk-quiet" data-act="back">Back</button></p></div>`;
        return;
      }
      host.innerHTML = `<div class="rd-sheet"><h2 class="rd-h" tabindex="-1">${esc(cfg.title ?? `Where should this link${cfg.app ? ` from ${cfg.app}` : ''} open?`)}</h2>
        <p class="rd-url">${C(cfg.url)}</p>${cfg.line ? `<p class="rd-line">${esc(cfg.line)}</p>` : ''}
        <div class="rd-cands" data-choice-set>${cfg.cands.map(c => `<button type="button" class="rd-cand" data-pick="${c.space}"${c.disabled ? ' aria-disabled="true"' : cfg.low ? '' : ' title="⌥-click opens it as a Glance" aria-keyshortcuts="Alt+Enter"'}>${who(c.space, 16)}${c.why ? `<span class="rd-why">${c.why}</span>` : ''}</button>`).join('')}</div>
        ${cfg.low ? '' : `<label class="rd-always"><input type="checkbox" data-act="always"${m.always ? ' checked' : ''}> Always use the space I pick for ${C(cfg.scope)}</label>
`}
        <p class="rd-foot"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Don’t open</button></p></div>`;
    }
    const focusables = () => [...host.querySelectorAll('button:not([aria-disabled="true"]), input, button[aria-disabled="true"]')];
    host.addEventListener('click', e => {
      const c = e.target.closest('[data-pick]');
      if (c) { if (c.getAttribute('aria-disabled') === 'true') return ctx.announce('Not available until its Profile is back'); return choose(c.dataset.pick, e.altKey ? 'glance' : null); }
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'always') { m.always = b.checked; const f = b.closest('label') ? 'always' : null; draw(); if (f) later(() => host.querySelector('[data-act="always"]')?.focus()); return; }
      if (b.dataset.act === 'cancel') return onCancel();
      if (b.dataset.act === 'back') { m.step2 = null; draw(); return later(() => host.querySelector('.rd-h')?.focus()); }
      if (b.dataset.act === 'glance' || b.dataset.act === 'tab') return finish(m.step2, b.dataset.act);
    }, { signal: ctx.signal });
    host.addEventListener('keydown', e => { // the question holds focus: Tab cycles inside it
      if (e.key !== 'Tab') return;
      const f = focusables(); if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }, { signal: ctx.signal });
    function choose(space, how) {
      if (cfg.low && !how) { m.step2 = space; draw(); return later(() => host.querySelector('[data-act="glance"]')?.focus()); }
      finish(space, how ?? 'tab');
    }
    function finish(space, how) {
      const site = hostOf(cfg.url);
      if (m.always) ctx.settings.set('routes', space, { site });
      M.pick = { space, url: cfg.url, remembered: m.always };
      return how === 'glance' ? onGlance(space) : onOpen(space);
    }
    return {
      show(c, opts = {}) { cfg = c; m = { always: !!opts.always, step2: opts.step2 ?? null }; draw(); later(() => host.querySelector(m.step2 ? '[data-act="glance"]' : '.rd-h')?.focus()); },
      clear() { cfg = null; draw(); },
      altEnter() { const c = document.activeElement?.closest?.('[data-pick]'); if (c && host.contains(c) && c.getAttribute('aria-disabled') !== 'true') { choose(c.dataset.pick, 'glance'); return true; } return false; },
    };
  }

  // ── W4 · the site button's own menu: where links to this site open, any time (frame hook, API 1.1 § 7b) ──
  Dunton.frameHook({ view: VIEWS.note, variant: 'd', hook: 'menu', menu: 'site',
    items: info => {
      M.data = info.data; const c = live(); const site = info.site;
      if (!site) return [];
      if (!c) return ['separator', { label: 'Where links open…', act: 'all' }];
      seed(c, site);
      const ex = c.settings.explain('routes', { site }), cur = ex.value, here = typeof info.space === 'string' ? info.space : info.space?.id;
      const items = ['separator', { heading: `Links to ${site}${ex.source ? ` · ${ex.source}` : ''}` },
        { label: 'Open where I click them', role: 'menuitemradio', checked: cur === 'none', value: 'none', setting: 'routes' }];
      if (sp(cur) && cur !== here) items.push({ label: `Always open in ${sp(cur).name}`, role: 'menuitemradio', checked: true, value: cur, setting: 'routes' });
      if (here) items.push({ label: `Always open in ${sp(here).name}`, role: 'menuitemradio', checked: cur === here, value: here, setting: 'routes' });
      items.push({ label: 'Ask each time', role: 'menuitemradio', checked: cur === 'ask', value: 'ask', setting: 'routes' });
      if (M.lastRoute?.site === site) items.push({ heading: 'This page opened here by your rule' }, { label: 'Undo this route', act: 'undo-route' });
      items.push({ label: 'Where links open…', act: 'all' });
      return items;
    },
    onPick: (it, info) => {
      if (it.act === 'all') return info.go(VIEWS.rules, { state: 'list', variant: 'd' });
      if (it.act === 'undo-route') return info.go(VIEWS.note, { state: 'undo-used', variant: 'd' });
      if (it.value === undefined) return;
      const c = live(); if (!c) return;
      const text = it.value === 'ask' ? `Links to ${info.site} will ask each time` : it.value === 'none' ? `Links to ${info.site} open where you click them` : `Links to ${info.site} always open in ${sp(it.value)?.name}`;
      c.settings.set('routes', it.value, { site: info.site, toast: text });
      c.announce(text);
    } });

  // ── 20 · RoutePlan resolution ──
  Dunton.view({
    id: VIEWS.plan, variant: 'd', name: 'The site button speaks', familiar: 'chrome',
    states: [
      { id: 'deliberate', label: 'Resolved, deliberate named space' }, { id: 'inherited', label: 'Resolved, inherited' },
      { id: 'rule', label: 'Resolved, rule-selected' }, { id: 'general', label: 'Resolved, General external fallback' },
      { id: 'hazard', label: 'Hazard refused (later, gated)' }, { id: 'guest', label: 'Advisory guest preview (later, gated)' },
      { id: 'session', label: 'Session selection (later, gated)' }, { id: 'suggested', label: 'Suggested', needsAI: 'answers' },
      { id: 'conflict', label: 'Conflict' }, { id: 'deferred', label: 'Deferred to Glance/Scratch' },
      { id: 'run', label: 'Run target', needsAI: 'acts' }, { id: 'thread', label: 'Provider Thread continuation', needsAI: 'answers' },
      { id: 'busy', label: 'Difficult · rule-selected in a full window', tabSet: 'month3' },
    ],
    quietState: 'inherited', taskState: 'rule',
    slot: { default: 'overlay', conflict: 'dialog' },
    keys: ['Escape', 'Alt+Enter'],
    mount(ctx) {
      hold(ctx);
      let route = null;
      const N = Note(ctx, (a, el, i) => (cur === 'suggested' || cur === 'hazard' ? local(a) : route.act(a, el, i)));
      route = Routed(ctx, N);
      const G = Glance(ctx);
      const S = Sheet(ctx, { onOpen: id => { ctx.shell.spaces.activate(id); ctx.go(VIEWS.plan, { state: 'inherited', variant: 'd' }); }, onGlance: () => ctx.go(VIEWS.plan, { state: 'deferred', variant: 'd' }), onCancel: () => ctx.go(VIEWS.plan, { state: 'inherited', variant: 'd' }) });
      let cur = null, noted = null;
      function local(a) {
        if (a === 'nopass') { N.draw(null); return ctx.announce('Opened without the password'); }
        if (a === 'suggest-open') { ctx.shell.spaces.activate('studio-halden'); N.draw(null); return ctx.announce(`Opened in ${whoText('studio-halden')}`); }
        if (a === 'suggest-no') { N.draw(null); return ctx.announce('Dunton won’t suggest a space for github.com again.'); }
      }
      function clearExtras() { if (noted) { ctx.shell.tabs.note(noted, null); noted = null; } ctx.shell.desktop(null); }
      return {
        setState(s) {
          cur = s; clearExtras(); N.draw(null); G.draw(null);
          if (s !== 'conflict') S.clear();
          // The person picked "Open link in General · Studio" from the link's menu: the new window says nothing more.
          // (Measured: drawing that menu as the state costs 27.8 on the frame-at-rest budget, so the state is the silent result.)
          if (s === 'deliberate') { ctx.shell.spaces.activate('studio-general'); return ctx.announce(`New window: ${whoText('studio-general')}`); }
          if (s === 'inherited' || s === 'run') { ctx.shell.spaces.activate('studio-general'); return; } // an ordinary page; nothing added
          if (s === 'rule' || s === 'busy') return route.enter('cross');
          if (s === 'general') { stage(ctx, 'Calendar'); G.draw(fromExt('ext-4')); return G.arrive(); }
          if (s === 'hazard') { ctx.shell.spaces.activate('studio-general'); return N.draw({ blocks: [{ title: 'Didn’t open that link', detail: `It has a password written into it (ilinca:•••@${C('drive.google.com')}), a common trick.`, actions: [{ act: 'nopass', label: 'Open without the password' }] }] }); }
          if (s === 'guest') { stage(ctx, 'Mail'); G.draw({ app: 'Mail', url: 'halden-bank.eu-secure.example/login', title: 'Sign in', site: 'onfido', space: null, guest: true }); return G.arrive(); }
          // The sign-in inside the space follows the page it came from, silently; "Open as Client A" is the explicit way, shown
          // on the Glance route line (22 · sign-in). Measured: drawing the link menu here costs 26.4 on the frame-at-rest budget.
          if (s === 'session') { ctx.shell.spaces.activate('studio-general'); return ctx.announce(`Opened signed in as ${DN().signInsByProfile.studio.find(x => x.default)?.name}, like the page it came from`); }
          if (s === 'suggested') {
            if (!ctx.ai.on('sweep') || ctx.interfaceLevel !== 'standard') return;
            ctx.shell.spaces.activate('studio-general'); selectTab(ctx, t => /github/.test(t.url));
            return N.draw({ ai: 'sweep', label: 'A suggested space', blocks: [{ title: `This page may belong in ${who('studio-halden', 18)}`, detail: 'It matches pages kept there.', actions: [{ act: 'suggest-open', label: 'Open it there', name: `Open in ${whoText('studio-halden')}` }, { act: 'suggest-no', label: 'Not for this site' }] }] });
          }
          if (s === 'conflict') return S.show(ASKS.explicit);
          if (s === 'deferred') { const id = M.pick?.space ?? 'studio-general'; ctx.shell.spaces.activate(id); G.draw({ inWindow: true, app: null, url: M.pick?.url ?? PR, title: 'Add passkey step-up flow #418', site: 'github', space: id }); return; }
          if (s === 'thread') {
            if (!ctx.ai.on('provider') || !ctx.ai.on('threads')) return;
            ctx.shell.spaces.activate('studio-halden'); const t = selectTab(ctx, x => /claude\.ai/.test(x.url)); if (!t) return;
            noted = t.id; ctx.shell.tabs.note(t.id, { icon: 'thread', text: 'This Thread can only be read here.', actions: [{ label: 'Open on claude.ai in Halden onboarding', run: () => ctx.announce('Opened on claude.ai in Halden onboarding') }] });
          }
        },
        update() { N.place(); G.place(); },
        onKey(c) {
          if (c === 'Alt+Enter') return cur === 'conflict' ? S.altEnter() : false;
          if (c !== 'Escape') return false;
          if (cur === 'conflict') { ctx.go(VIEWS.plan, { state: 'inherited', variant: 'd' }); return true; }
          if (N.has(document.activeElement)) { N.fold(); ctx.shell.anchor('active-tab')?.focus(); return true; }
          return false;
        },
        unmount() { N.stop(); clearExtras(); },
      };
    },
  });

  // ── 21 · Route conflict prompt ──
  Dunton.view({
    id: VIEWS.ask, variant: 'd', name: 'The site button speaks', familiar: 'chrome',
    states: [
      { id: 'explicit', label: 'Conflict between explicit sources' }, { id: 'same-profile', label: 'Same-Profile, different-space conflict' },
      { id: 'cross-profile', label: 'Cross-Profile candidate' }, { id: 'unavailable', label: 'Unavailable candidate' },
      { id: 'low', label: 'Low confidence' }, { id: 'low-picked', label: 'Low confidence · space picked, Glance first' },
      { id: 'remember', label: 'Remember scope preview' }, { id: 'once', label: 'Once chosen' }, { id: 'cancelled', label: 'Cancelled' },
    ],
    quietState: 'explicit', taskState: 'cross-profile',
    slot: { default: 'dialog', once: 'overlay', cancelled: 'overlay' },
    keys: ['Escape', 'Alt+Enter'],
    mount(ctx) {
      hold(ctx);
      let cur = null;
      const S = Sheet(ctx, { onOpen: () => ctx.go(VIEWS.ask, { state: 'once', variant: 'd' }), onGlance: () => ctx.go(VIEWS.plan, { state: 'deferred', variant: 'd' }), onCancel: () => ctx.go(VIEWS.ask, { state: 'cancelled', variant: 'd' }) });
      return {
        setState(s) {
          cur = s;
          if (s === 'once') { const p = M.pick ?? { space: 'personal-lisbon', url: SHEETS_URL }; S.clear(); ctx.shell.spaces.activate(p.space); selectTab(ctx, t => t.url === p.url); return ctx.announce(`Opened in ${whoText(p.space)}${p.remembered ? '. Your rule is saved.' : ''}`); }
          if (s === 'cancelled') { S.clear(); ctx.shell.spaces.activate('studio-general'); return ctx.announce('Not opened. Nothing changed.'); }
          ctx.shell.spaces.activate(s === 'cross-profile' || s === 'remember' ? 'studio-general' : s === 'low' || s === 'low-picked' ? 'halden-sso' : 'studio-halden');
          if (s === 'remember') return S.show(ASKS['cross-profile'], { always: true });
          if (s === 'low-picked') return S.show(ASKS.low, { step2: 'studio-general' });
          S.show(ASKS[s]);
        },
        onKey(c) {
          if (c === 'Alt+Enter') return S.altEnter();
          if (c === 'Escape' && cur !== 'once' && cur !== 'cancelled') { ctx.go(VIEWS.ask, { state: 'cancelled', variant: 'd' }); return true; }
          return false;
        },
      };
    },
  });

  // ── 22 · External link handoff ──
  Dunton.view({
    id: VIEWS.ext, variant: 'd', name: 'The site button speaks', familiar: 'arc',
    states: [
      { id: 'default', label: 'Default: Window Glance in General' }, { id: 'cue', label: 'First-week onboarding cue' },
      { id: 'saved', label: 'Saved compatible rule' }, { id: 'conflict', label: 'Conflict or ambiguity' },
      { id: 'not-default', label: 'Dunton is not the default browser' }, { id: 'unsafe', label: 'Unsafe or unusual scheme' },
      { id: 'guest', label: 'Flagged link → guest preview (later, gated)' }, { id: 'sign-in', label: 'Site-to-sign-in preference (later, gated)' },
      { id: 'duplicate', label: 'Duplicate URL' }, { id: 'closed', label: 'Main Window closed' },
    ],
    quietState: 'default', taskState: 'cue',
    slot: { default: 'overlay', conflict: 'dialog' },
    settings: ['links.external', 'links.externalSpace'],
    keys: ['Escape', 'Alt+Enter'],
    mount(ctx) {
      hold(ctx);
      let cur = null;
      const G = Glance(ctx);
      const S = Sheet(ctx, { onOpen: id => { M.pick = { ...M.pick, space: id }; ctx.go(VIEWS.ext, { state: 'default', variant: 'd' }); }, onGlance: () => ctx.go(VIEWS.ext, { state: 'default', variant: 'd' }), onCancel: () => ctx.go(VIEWS.ext, { state: 'default', variant: 'd' }) });
      return {
        setState(s) {
          cur = s; G.draw(null); if (s !== 'conflict') S.clear();
          const e = { default: 'ext-4', cue: 'ext-4', 'not-default': 'ext-4', closed: 'ext-4', saved: 'ext-1', 'sign-in': 'ext-1', duplicate: 'ext-2', unsafe: 'ext-1', conflict: 'ext-3' }[s];
          stage(ctx, s === 'guest' ? 'Mail' : ext(e).app);
          if (s === 'conflict') return S.show({ ...ASKS.low, app: ext('ext-3').app });
          if (s === 'unsafe') return G.draw({ card: true, app: 'Slack' });
          if (s === 'guest') { G.draw({ app: 'Mail', url: 'halden-bank.eu-secure.example/login', title: 'Sign in', site: 'onfido', space: null, guest: true }); return G.arrive(); }
          const m = fromExt(e, { cue: s === 'cue' ? 'general' : s === 'not-default' ? 'default-browser' : null, tail: s === 'duplicate', closed: s === 'closed', signIn: s === 'sign-in' ? 'Client A' : null });
          if (s === 'default' && M.pick?.space && M.pick.url === PR) Object.assign(m, { space: M.pick.space, why: 'picked' });
          G.draw(m); G.arrive();
          ctx.announce(`From ${m.app}. Opened in ${whoText(m.space)}${m.why === 'none' ? `, because ${hostOf(m.url)} has no rule` : m.why === 'rule' ? `, by your rule for ${hostOf(m.url)}` : ''}.`);
        },
        update() { G.place(); },
        onKey(c) {
          if (c === 'Alt+Enter') return cur === 'conflict' ? S.altEnter() : false;
          if (c === 'Escape' && cur === 'conflict') { ctx.go(VIEWS.ext, { state: 'default', variant: 'd' }); return true; }
          return false;
        },
        unmount() { ctx.shell.desktop(null); },
      };
    },
  });

  // ── 23 · Resolved-route announcement and undo ──
  Dunton.view({
    id: VIEWS.note, variant: 'd', name: 'The site button speaks', familiar: 'chrome',
    states: [
      { id: 'cross', label: 'Announced, cross-Profile' }, { id: 'same', label: 'Announced, same Profile' },
      { id: 'general', label: 'Announced, General fallback' }, { id: 'undo-available', label: 'Undo available' },
      { id: 'undo-used', label: 'Undo used' }, { id: 'paused', label: 'Rule paused or deleted from here' },
      { id: 'repeated', label: 'Repeated matching routes' }, { id: 'expired', label: 'Expired' },
    ],
    quietState: 'cross', taskState: 'paused',
    slot: 'overlay', settings: ['routes'], keys: ['Escape'],
    mount(ctx) {
      hold(ctx);
      let route = null;
      const N = Note(ctx, (a, el, i) => route.act(a, el, i));
      route = Routed(ctx, N);
      const G = Glance(ctx);
      return {
        setState(s) {
          G.draw(null); ctx.shell.desktop(null);
          if (s === 'general') { N.draw(null); stage(ctx, 'Calendar'); G.draw(fromExt('ext-4')); return G.arrive(); }
          route.enter(s);
        },
        update() { N.place(); G.place(); },
        onKey(c) { if (c === 'Escape' && N.has(document.activeElement)) { N.fold(); ctx.shell.anchor('active-tab')?.focus(); return true; } return false; },
        unmount() { N.stop(); ctx.shell.desktop(null); },
      };
    },
  });

  // ── 24 · Saved route rules: Settings › Where links open ──
  const LOCKED = 'halden-sso', RETIRED = 'studio-runtime'; // premises for two states (R-20d-1)
  function rulesFor(state) {
    const base = DN().rules.map(r => ({ ...r }));
    if (state === 'none') return [];
    if (state === 'conflict') base.push({ id: 'rule-sheets-2', site: 'docs.google.com', path: '/spreadsheets', space: 'studio-general', policy: 'always', created: '12 Oct', lastFired: null, conflictWith: 'rule-sheets' });
    if (state !== 'many') return base;
    const hosts = new Set(base.map(r => r.site)); const targets = ['studio-general', 'studio-halden', 'personal-general', 'studio-runtime', 'personal-lisbon', 'studio-halden-review'];
    const urls = Object.values(DN().views).flat().map(v => v.url).concat((DN().history ?? []).map(h => h.url), (DN().glances?.closed ?? []).map(g => g.url));
    for (const u of urls) { const h = hostOf(u); if (!h || hosts.has(h) || base.length >= 30) continue; hosts.add(h); base.push({ id: `rule-x${base.length}`, site: h, path: null, space: targets[base.length % targets.length], policy: 'always', created: null, lastFired: null }); }
    return base;
  }
  const scopeOf = r => (r.path ? `pages under ${C(r.site + r.path)}` : C(r.site));
  const stateOf = (r, st) => (r.paused ? '‖ Paused' : r.space === LOCKED && st === 'unavailable' ? 'Waiting for its Profile' : r.policy === 'ask' ? 'Asks each time' : '');
  Dunton.view({
    id: VIEWS.rules, variant: 'd', name: 'The site button speaks', familiar: 'chrome',
    states: [
      { id: 'none', label: 'No rules' }, { id: 'list', label: 'Rule list' }, { id: 'detail', label: 'Rule detail' },
      { id: 'edit', label: 'Editing / scope preview' }, { id: 'paused', label: 'Paused' }, { id: 'unavailable', label: 'Temporarily unavailable' },
      { id: 'retired', label: 'Retired-space target' }, { id: 'deleted', label: 'Deleted Profile' }, { id: 'conflict', label: 'Conflicting rules' },
      { id: 'last-fired', label: 'Last fired' }, { id: 'many', label: 'Difficult · 30 rules, folded by space' },
    ],
    quietState: 'list', taskState: 'edit',
    slot: { default: 'page', deleted: 'dialog' },
    settings: ['links.external', 'links.externalSpace'],
    mount(ctx) {
      hold(ctx);
      let st = 'list', q = '', edit = null;
      const LABEL = { 'links.external': 'Links from other apps open as', 'links.externalSpace': 'Links from other apps open in' }; // settings.js row labels
      const row = id => ({ id, label: LABEL[id], values: ctx.settings.values(id) });
      const settingsHTML = () => ['links.externalSpace', 'links.external'].map(id => DuntonKit.settingRow(row(id), ctx.settings.explain(id, { scope: 'browser' }))).join('');
      function listHTML() {
        const rules = rulesFor(st), many = rules.length > 12;
        const qq = q.trim().toLowerCase(), isUrl = /[./]/.test(qq) && qq.includes('/');
        const match = r => !qq || (isUrl ? hostOf(qq).endsWith(r.site) && (!r.path || qq.includes(r.path)) : (r.site + (r.path ?? '')).includes(qq));
        const hit = isUrl ? rules.find(r => match(r) && !r.paused) : null;
        const test = !isUrl ? '' : hit ? `<p class="rd-test" role="status">This link would open in ${who(hit.space, 14)}, by your rule for ${scopeOf(hit)}.</p>` : '<p class="rd-test" role="status">No rule covers this link. Clicked in Dunton, it opens in the same space. From another app, it opens as a Glance in General.</p>';
        const decide = [];
        if (st === 'conflict') decide.push(`<li class="rd-decide"><p>Two rules cover ${C(SHEETS)}. Until you pick one, Dunton asks each time.</p><p class="rd-acts"><button type="button" class="dk-btn" data-keep="personal-lisbon">Keep ${esc(sp('personal-lisbon').name)}</button><button type="button" class="dk-btn" data-keep="studio-general">Keep ${esc(whoText('studio-general').replace(' Profile', ''))}</button></p></li>`);
        if (st === 'retired') decide.push(`<li class="rd-decide"><p>Links to ${C('github.com/tokio-rs')} went to ${C(sp(RETIRED).name)}, which you retired. Pick a space for future links, or delete the rule. Windows already open stay as they are.</p><p class="rd-acts"><button type="button" class="dk-btn" data-act="repair" aria-haspopup="menu">Pick a space ${icon('chevron', 12)}</button><button type="button" class="dk-btn dk-quiet" data-act="delete-retired">Delete rule</button></p></li>`);
        const shown = rules.filter(match).filter(r => !(st === 'retired' && r.id === 'rule-tokio') && !r.conflictWith && !(st === 'conflict' && r.id === 'rule-sheets'));
        const groups = [...new Set(shown.map(r => r.space))].map(space => ({ space, rules: shown.filter(r => r.space === space) }));
        const body = groups.map(g => {
          const open = !many || M.open[g.space] || !!qq;
          const head = many ? `<button type="button" class="rd-gh" data-group="${g.space}" aria-expanded="${open}">${who(g.space, 16)}<span data-text="meta">${g.rules.length} ${g.rules.length === 1 ? 'rule' : 'rules'}</span>${icon(open ? 'chevron' : 'forward', 12)}</button>` : `<h2 class="rd-gh">${who(g.space, 16)}</h2>`;
          return `<li>${head}${open ? `<ul class="rd-rules">${g.rules.map(r => `<li><button type="button" class="rd-row${hit === r ? ' rd-hit' : ''}" data-rule="${r.id}" aria-label="Links to ${esc(r.site + (r.path ?? ''))} open in ${esc(whoText(r.space))}. ${r.lastFired ? `Last used ${esc(r.lastFired)}` : 'Not used yet'}${r.paused ? '. Paused' : ''}">
            <span class="rd-scope">Links to ${scopeOf(r)}${stateOf(r, st) ? ` <em>${stateOf(r, st)}</em>` : ''}${hit === r ? ' <em>Matches</em>' : ''}</span><span class="rd-meta" data-text="meta">${r.lastFired ? `Last used ${C(r.lastFired)}` : 'Not used yet'}</span></button></li>`).join('')}</ul>` : ''}</li>`;
        }).join('');
        return `${test}${decide.length ? `<section class="rd-needs" aria-label="Needs a decision"><h2 class="rd-gh">Needs a decision</h2><ul>${decide.join('')}</ul></section>` : ''}<ul class="rd-groups">${body}</ul>`;
      }
      function page() {
        if (st === 'none') return `<h1 tabindex="-1">Where links open</h1><p class="rd-intro">No rules yet. Most people never need one.</p>
          <ul class="rd-facts"><li>A link you click opens in the same space as its page.</li><li>A link from another app opens as a Glance in General.</li></ul>
          <p class="rd-intro">To add a rule, tick “Always…” when Dunton asks where a link should open, or use the site button beside the address.</p>${settingsHTML()}`;
        if (st === 'detail' || st === 'edit' || st === 'paused' || st === 'unavailable') {
          const r = DN().rules.find(x => x.id === (st === 'paused' ? 'rule-linear' : st === 'unavailable' ? 'rule-confluence' : M.detail ?? 'rule-figma')) ?? DN().rules[0];
          const target = edit ?? r.space;
          const opts = DN().spaces.filter(s => s.id !== LOCKED || st !== 'unavailable').map(s => `<option value="${s.id}"${s.id === target ? ' selected' : ''}>${esc(whoText(s.id))}</option>`).join('');
          const status = r.paused ? `<p class="rd-status">Paused on ${C(r.lastFired ?? r.created)}. Links to ${scopeOf(r)} open where you click them until you resume it.</p>`
            : st === 'unavailable' ? `<p class="rd-status">The ${C(pf(r.space).name)} Profile is locked right now. Until it’s back, these links ask where to open. Dunton won’t send them anywhere else.</p>` : '';
          const preview = target !== r.space ? `<p class="rd-preview" role="status">After you save: links to ${scopeOf(r)} open in ${who(target, 14)}. Windows already open stay as they are.</p><p class="rd-acts"><button type="button" class="dk-btn dk-primary" data-act="save">Save</button><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button></p>` : '';
          return `<p><button type="button" class="dk-link" data-act="back">‹ Where links open</button></p><h1 tabindex="-1">Links to ${scopeOf(r)}</h1>${status}
            <div class="rd-fields"><label>Open in <select data-f="space">${opts}</select></label>
            <label>Covers <select data-f="covers"><option>${esc(r.path ? `Only pages under ${r.site}${r.path}` : `${r.site} and all its pages`)}</option><option>Only pages that start with…</option><option>Only this page</option></select></label>
            <label>Opens as <select data-f="as"><option>A new tab in that space</option><option>A Glance in that space</option></select></label></div>
            <p class="rd-prov" data-text="meta">${r.correction ? C(r.correction) : `You made it on ${C(r.created)}`}. ${r.lastFired ? `Last used ${C(r.lastFired)}, ${r.fired} links so far.` : 'Not used yet.'}</p>
            ${preview || `<p class="rd-acts">${r.paused ? '<button type="button" class="dk-btn" data-act="resume">Resume rule</button>' : '<button type="button" class="dk-btn" data-act="pause">Pause rule</button>'}<button type="button" class="dk-btn dk-quiet" data-act="delete">Delete rule</button></p>`}`;
        }
        return `<h1 tabindex="-1">Where links open</h1><p class="rd-intro">Links you click open in the same space. Links from other apps open as a Glance in General. A rule changes that for one site.</p>
          ${settingsHTML()}<label class="rd-find"><span class="sr-only">Find a site or paste a link</span><input type="search" placeholder="Find a site or paste a link" value="${esc(q)}"></label><div class="rd-list">${listHTML()}</div>`;
      }
      function draw() {
        if (st === 'deleted') {
          ctx.root.innerHTML = `<div class="rd-sheet"><h2 class="rd-h" tabindex="-1">Delete the ${C('Halden (client)')} Profile?</h2><p>This link rule is deleted with it:</p>
            <ul class="rd-facts"><li>Links to ${C('halden.atlassian.net')} → ${who('halden-sso', 14)}</li></ul><p>Afterwards those links open where you click them.</p>
            <p class="rd-foot"><button type="button" class="dk-btn dk-quiet" data-act="cancel-delete">Cancel</button><button type="button" class="dk-btn dk-destructive" data-act="confirm-delete">Delete Profile and 1 rule</button></p></div>`;
          return;
        }
        ctx.root.innerHTML = `<div class="rd-page">${page()}</div>`;
        for (const el of ctx.root.querySelectorAll('.dk-setting-source')) el.dataset.text = 'meta'; // the row's “value · source” line is metadata
      }
      ctx.root.addEventListener('click', e => {
        const radio = e.target.closest('[data-setting] [role=radio]');
        if (radio) { const id = radio.closest('[data-setting]').dataset.setting, v = radio.dataset.value; const said = `${LABEL[id]}: ${ctx.settings.labelOf(id, v)}`; ctx.settings.set(id, v, { toast: said }); ctx.announce(said); draw(); return ctx.root.querySelector(`[data-setting="${id}"] [data-value="${v}"]`)?.focus(); }
        const rw = e.target.closest('[data-rule]'); if (rw) { M.detail = rw.dataset.rule; edit = null; return ctx.go(VIEWS.rules, { state: 'detail', variant: 'd' }); }
        const gh = e.target.closest('[data-group]'); if (gh) { M.open[gh.dataset.group] = !M.open[gh.dataset.group]; draw(); return ctx.root.querySelector(`[data-group="${gh.dataset.group}"]`)?.focus(); }
        const keep = e.target.closest('[data-keep]'); if (keep) { st = 'list'; draw(); return ctx.announce(`Kept the rule for ${whoText(keep.dataset.keep)}. The other rule is deleted.`); }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'back') return ctx.go(VIEWS.rules, { state: 'list', variant: 'd' });
        if (a === 'save') { edit = null; draw(); return ctx.announce('Saved. Future links follow the new rule.'); }
        if (a === 'cancel') { edit = null; draw(); return ctx.root.querySelector('[data-f="space"]')?.focus(); }
        if (a === 'pause' || a === 'resume' || a === 'delete') return ctx.announce(a === 'pause' ? 'Rule paused' : a === 'resume' ? 'Rule resumed' : 'Rule deleted');
        if (a === 'repair') return spaceMenu(ctx, b, 'Future links open in', id => { st = 'list'; draw(); ctx.announce(`Repaired: links go to ${whoText(id)}`); });
        if (a === 'delete-retired') { st = 'list'; draw(); return ctx.announce('Rule deleted'); }
        if (a === 'cancel-delete' || a === 'confirm-delete') return ctx.go(VIEWS.rules, { state: a === 'cancel-delete' ? 'list' : 'none', variant: 'd' });
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => { if (e.target.matches('[data-f="space"]')) { edit = e.target.value; draw(); ctx.root.querySelector('[data-act="save"]')?.focus(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { if (!e.target.matches('.rd-find input')) return; q = e.target.value; const l = ctx.root.querySelector('.rd-list'); if (l) l.innerHTML = listHTML(); }, { signal: ctx.signal });
      ctx.settings.on('links.external', () => st !== 'deleted' && draw());
      ctx.settings.on('links.externalSpace', () => st !== 'deleted' && draw());
      return {
        setState(s) {
          st = s; edit = s === 'edit' ? 'studio-runtime' : null; q = s === 'last-fired' ? ext('ext-1').url : '';
          if (s === 'edit') M.detail = 'rule-figma';
          draw();
          if (s === 'deleted') later(() => ctx.root.querySelector('.rd-h')?.focus());
        },
        update() { draw(); },
      };
    },
  });
})();
