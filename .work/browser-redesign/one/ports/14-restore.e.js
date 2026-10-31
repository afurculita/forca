// 14 Working Set restore · E Waiting in its space (Opus), ported to the one prototype. Round 1: 14-restore/e-waiting-in-its-space.html.
// Launch brings back only the window you were last in. Every other space keeps its Views waiting and brings them back,
// as you left them, the first time you enter it (the frame's space switch, or ⌃1–6). A locked Profile is met at its
// space's door. The frame owns tabs and the space button, so the receipt lives in the band and the door is a page.
(() => {
  const { esc, icon, mark, plate, kbd, fav } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch · only this window back' }, { id: 'switcher', label: 'Spaces with Views waiting' },
    { id: 'linear', label: 'Linear View · sign in again' }, { id: 'locked', label: 'Entering a locked Profile’s space' },
    { id: 'runtime', label: 'Runtime unavailable' }, { id: 'undone', label: 'After Undo (put back)' },
    { id: 'ws', label: 'Working Set in an empty space' }, { id: 'partial', label: 'Partial · each failure named' }, { id: 'none', label: 'No Working Set' },
  ];
  const views = (ctx, sid) => (ctx.data.views[sid] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
  const lastIds = ctx => ctx.data.lastSession.windows.map(w => w.space);
  const spaceName = (ctx, sid) => ctx.data.spaces.find(s => s.id === sid)?.name ?? sid;
  const key = (ctx, sid) => `⌃${ctx.shell.spaces.list().findIndex(s => s.id === sid) + 1}`;
  const workingSet = ctx => [...views(ctx, 'studio-halden').map(v => ({ ...v, at: 'studio-halden' })), ...views(ctx, 'halden-sso').map(v => ({ ...v, at: 'halden-sso' }))]
    .map(r => ({ ...r, result: r.site === 'onfido' ? '404' : r.kind === 'thread' ? 'thread' : r.site === 'jira' ? 'policy' : r.site === 'linear' || r.site === 'confluence' ? 'signedOut' : 'ok' }));
  // Both checks, each with its own mark: a blocked browser check gets a cross even though it has words.
  const verdicts = (core, rt) => `<span class="rw-vd"><span>${icon(/blocked/.test(core) ? 'close' : 'check', 14)}Browser: ${core}</span><span>${icon(rt ? 'check' : 'close', 14)}Runtime: ${rt || 'not answering'}</span></span>`;

  // The launch setting, in place: asked once at the first restore, silent once answered (synthesis #11). One menu
  // button; its heading names where the value comes from.
  function nextTime(ctx) {
    if (ctx.settings.explain('launch').from !== 'default') return '';
    return `<button type="button" class="dk-btn dk-quiet" data-setting-entry="launch" data-act="next" aria-haspopup="menu" aria-label="When Dunton opens next time">Next time ${icon('chevron', 14)}</button>`;
  }

  function band(ctx, m) {
    const s = m.mode;
    const here = ctx.space.id;
    const n = views(ctx, here).length;
    const waitWord = `${m.waiting.size} ${m.waiting.size === 1 ? 'space waits' : 'spaces wait'}`;
    const waitBtn = m.waiting.size ? `<button type="button" class="dk-btn dk-quiet" data-act="waiting" aria-haspopup="menu">${waitWord} ${icon('chevron', 14)}</button>` : '';
    const bothBtn = `<button type="button" class="dk-btn dk-quiet" data-act="waiting-need" aria-haspopup="menu">${m.waiting.size ? `${waitWord} · ` : ''}2 need you ${icon('chevron', 14)}</button>`;
    if (s === 'undone') return `<div class="rw" role="status"><span class="rw-msg">${icon('undo', 15)}<span><b>Put back.</b> ${n} Views closed in <span data-heft="content">${esc(spaceName(ctx, here))}</span>. The other spaces still wait.</span></span><button type="button" class="dk-btn dk-quiet" data-act="redo">Bring these back</button></div>`;
    if (s === 'none') return `<div class="rw" role="status"><span class="rw-msg">${icon('info', 15)}<span><b data-heft="content">Talk: local-first browsers</b> has no Working Set yet. It holds only what you capture; restoring never guesses.</span></span><button type="button" class="dk-btn dk-quiet" data-act="home">Open Project Home</button></div>`;
    if (m.entered) return `<div class="rw" role="status"><span class="rw-msg">${icon('check', 15)}<span><b data-heft="content">${esc(spaceName(ctx, m.entered))}</b> is back · ${views(ctx, m.entered).length} Views as you left them</span></span>${waitBtn}<button type="button" class="dk-btn dk-quiet" data-act="putback">Put back</button></div>`;
    const lead = s === 'runtime' ? verdicts(`${n} Views back in <span data-heft="content">${esc(spaceName(ctx, here))}</span>`, '') : `${icon('check', 15)}<span>Back where you were: <b data-heft="content">${esc(spaceName(ctx, here))}</b> · ${n} Views</span>`;
    return `<div class="rw" role="status"><span class="rw-msg">${lead}</span>
      ${s === 'runtime' ? `${waitBtn}<button type="button" class="dk-btn dk-quiet" data-act="retry">Try again</button>` : bothBtn}
      <button type="button" class="dk-btn dk-quiet" data-act="undo" aria-label="Undo restore">Undo</button>${s === 'launch' || s === 'switcher' ? nextTime(ctx) : ''}</div>`;
  }
  function door(ctx) {
    return `<div class="rw-door"><span class="rw-mark">${mark('personal', 40)}${icon('lock', 16)}</span>
      <h1>Personal Profile is locked</h1>
      <p>Lisbon move’s ${views(ctx, 'personal-lisbon').length} Views wait behind it, as you left them. They open only on Personal, never on another Profile.</p>
      <ul>${views(ctx, 'personal-lisbon').map(v => `<li>${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></li>`).join('')}</ul>
      <p class="rw-go"><button type="button" class="dk-btn dk-primary" data-act="open-personal">Open with Touch ID ${kbd('↵')}</button><button type="button" class="dk-btn" data-act="back-halden">Back to Halden onboarding ${kbd(key(ctx, 'studio-halden'))}</button></p></div>`;
  }
  function wsPage(ctx, m) {
    const ws = workingSet(ctx);
    const here = ws.map((r, i) => [r, i]).filter(([r]) => r.at === 'studio-halden');
    const conf = ws.find(r => r.site === 'confluence');
    const jira = ws.find(r => r.result === 'policy');
    const can = ws.filter((r, i) => r.result !== 'policy' && !m.drop.has(i)).length;
    const place = ['This window', 'New window', 'Split'][m.place];
    const tiles = here.map(([r, i]) => `<li${r.kind === 'thread' ? ' data-ai-feature="threads"' : ''}><button type="button" role="checkbox" class="rw-tile" aria-checked="${!m.drop.has(i)}" data-keep="${i}">${fav(r.site)}<span class="rw-tt" data-heft="content">${esc(r.title)}</span>${r.kind === 'thread' ? `<span data-text="meta">New Thread tab</span>` : ''}</button></li>`).join('');
    return `<div class="rw-page"><p class="rw-plate">${plate('studio-halden')}<span data-text="meta">Nothing open in this space yet</span></p>
      <h1>Pick up <span data-heft="content">Halden onboarding redesign</span></h1>
      <p class="rw-lede">Its Working Set has ${ws.length} saved Resources. Each opens as a new View and loads when you open it.</p>
      <ul class="rw-shelf" data-choice-set aria-label="Captured in this space">${tiles}</ul>
      <h2>Captured under Halden (client)</h2>
      <p class="rw-x">${fav(conf.site)}<span class="rw-t"><b data-heft="content">${esc(conf.title)}</b> opens here in Studio, signed out.</span></p>
      <p class="rw-x">${fav(jira.site)}<span class="rw-t"><b data-heft="content">${esc(jira.title)}</b> cannot open in Studio: Halden Bank IT keeps Jira on the Halden (client) Profile. ${verdicts('blocked by policy', 'allowed')}</span><button type="button" class="dk-btn dk-quiet" data-act="sso">Open in Halden SSO</button></p>
      <p class="rw-go"><button type="button" class="dk-btn dk-primary" data-act="open">Open ${can} here ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="place" aria-haspopup="menu" aria-label="Where it opens: ${place}">${place} ${icon('chevron', 14)}</button>${m.running ? `<span role="status">Opening <b class="dn-num">${m.done} of ${can}</b></span>` : ''}</p></div>`;
  }
  function partial(ctx) {
    const ws = workingSet(ctx);
    const fails = ws.filter(r => ['404', 'thread', 'policy'].includes(r.result));
    const line = { 404: 'onfido.com answered 404: the page moved.', thread: 'claude.ai did not answer. The Thread and its 18 messages are safe.', policy: 'Halden Bank IT keeps Jira on the Halden (client) Profile.' };
    return `<section class="rw-card" aria-label="Restore result"><h2><span class="dn-num">${ws.length - fails.length} of ${ws.length}</span> back in Halden onboarding</h2>
      <ul>${fails.map(r => `<li${r.result === 'thread' ? ' data-ai-feature="threads"' : ''}>${icon(r.result === 'thread' ? 'thread' : 'warning', 15)}<span class="rw-t"><b data-heft="content">${esc(r.title)}</b><span>${line[r.result]}</span>${r.result === 'policy' ? verdicts('blocked', 'allowed') : ''}</span><button type="button" class="dk-btn dk-quiet" data-act="${r.result === 'policy' ? 'sso' : 'retry-one'}">${r.result === 'policy' ? 'Open in Halden SSO' : 'Retry'}</button></li>`).join('')}</ul>
      <p data-text="meta">Opened signed out: HAL-212 and the compliance notes.</p>
      <p class="rw-go"><button type="button" class="dk-btn dk-primary" data-act="done">Done</button></p></section>`;
  }

  function render(ctx, m) {
    const r = ctx.root;
    const s = m.mode;
    if (s === 'linear') {
      r.innerHTML = `<div class="rw-view"><p class="rw-note" role="status">${icon('info', 16)}<span><b>Sign in again.</b> Linear signed you out while Dunton was closed. You are in Halden onboarding on the Studio Profile. Dunton never signs in for you.</span><button type="button" class="dk-btn" data-act="ok">OK</button></p></div>`;
      r.firstChild.append(ctx.contentRegion('web-page', { site: 'linear', title: 'HAL-212 Step-up auth with passkeys', url: 'linear.app/tessellate/issue/HAL-212' }));
    } else if (s === 'locked') r.innerHTML = door(ctx);
    else if (s === 'ws') r.innerHTML = wsPage(ctx, m);
    else if (s === 'partial') r.innerHTML = partial(ctx);
    else r.innerHTML = band(ctx, m);
  }

  Dunton.view({
    id: '14-restore', variant: 'e', name: 'Waiting in its space', familiar: 'arc',
    states: STATES, quietState: 'launch', taskState: 'ws',
    slot: { default: 'band', linear: 'page', locked: 'page', ws: 'page', partial: 'overlay' },
    settings: ['launch'], keys: ['Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5', 'Control+6', 'Enter'],
    mount(ctx) {
      const m = { mode: 'launch', waiting: new Set(), entered: null, here: null, drop: new Set(), place: 0, running: false, done: 0, timer: 0 };
      const draw = () => render(ctx, m);
      const go = state => ctx.go('14-restore', { state, variant: 'e' });
      // One menu for what the line summarises: the spaces still waiting, then the Views here that need you. No heading
      // rows: the kit draws them at 12 px untagged (R-25), which blocks a state that shows this menu open.
      const waitMenu = (at, need) => (m.menu = ctx.openMenu([...[...m.waiting].map(sid => ({ label: `${spaceName(ctx, sid)} · ${DuntonKit.profileOf(sid).name} · ${views(ctx, sid).length} Views waiting`, sid })),
        ...(need ? ['separator', { label: 'Pricing · Persona: form text not kept', title: 'Pricing · Persona' }, { label: 'HAL-212 Step-up auth with passkeys: sign in again', title: 'HAL-212 Step-up auth with passkeys' }] : [])],
        { at, label: 'Waiting', onPick: it => { if (it.sid) return ctx.shell.spaces.activate(it.sid); const t = ctx.shell.tabs.list().find(x => x.title === it.title); if (t) ctx.shell.tabs.activate(t.id); } }));
      const run = () => {
        const total = workingSet(ctx).filter((r, i) => r.result !== 'policy' && !m.drop.has(i)).length;
        m.running = true; m.done = 0; draw(); ctx.announce(`Opening ${total} Views into Halden onboarding.`);
        const step = () => { if (!m.running) return; if (m.done >= total) return go('partial'); m.done++; draw(); m.timer = setTimeout(step, 160); };
        m.timer = setTimeout(step, 120);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.keep) { const i = +b.dataset.keep; m.drop.has(i) ? m.drop.delete(i) : m.drop.add(i); return draw(); }
        const act = b.dataset.act;
        if (act === 'next') {
          const ex = ctx.settings.explain('launch');
          return (m.menu = ctx.openMenu([{ heading: `When Dunton opens · ${ex.source}` }, ...ctx.settings.values('launch').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.from !== 'default' && ex.value === o.value, value: o.value, setting: 'launch' }))],
            { at: b, label: 'Next time', onPick: it => ctx.settings.set('launch', it.value, { toast: it.value === 'fresh' ? 'Next time Dunton starts fresh' : 'Next time Dunton reopens your windows' }) }));
        }
        if (act === 'waiting' || act === 'waiting-need') return waitMenu(b, act === 'waiting-need');
        if (act === 'undo') { go('undone'); return ctx.toast('Put back. Your Views wait in their spaces', { undo: () => go('launch') }); }
        if (act === 'redo') { go('launch'); return ctx.toast('Back where you were', { undo: () => go('undone') }); }
        if (act === 'putback') {
          const sid = m.entered; m.waiting.add(sid); m.entered = null; m.here = 'studio-halden'; ctx.shell.spaces.activate('studio-halden');
          return ctx.toast(`${spaceName(ctx, sid)} waits again`, { undo: () => ctx.shell.spaces.activate(sid) });
        }
        if (act === 'open-personal') { ctx.toast('Personal is open. Lisbon move is back as you left it'); m.waiting.delete('personal-lisbon'); return go('launch'); }
        if (act === 'back-halden') { ctx.shell.spaces.activate('studio-halden'); return go('launch'); }
        if (act === 'retry') return ctx.toast('The Runtime is still not answering. Your spaces are fine');
        if (act === 'ok' || act === 'done') return ctx.go('02-frame', { state: 'rest' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'place') return (m.menu = ctx.openMenu(['This window', 'New window', 'Split'].map((label, i) => ({ label, role: 'menuitemradio', checked: m.place === i, i })), { at: b, label: 'Where it opens', onPick: it => { m.place = it.i; draw(); } }));
        if (act === 'open') return run();
        if (act === 'sso') return ctx.toast('Opening in Halden SSO, on the Halden (client) Profile');
        if (act === 'retry-one') return ctx.toast('Retrying. The rest stay as they are');
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);
      return {
        setState(s) {
          clearTimeout(m.timer); m.menu?.close(); m.menu = null;
          const target = s === 'locked' ? 'personal-lisbon' : s === 'none' ? 'studio-general' : 'studio-halden';
          if (ctx.space.id !== target) ctx.shell.spaces.activate(target);
          Object.assign(m, { mode: s, entered: null, here: target, drop: new Set(), place: 0, running: false, done: 0 });
          m.waiting = new Set(s === 'ws' || s === 'partial' || s === 'none' ? [] : lastIds(ctx).filter(id => id !== target && (s !== 'locked' || id !== 'personal-lisbon')));
          ctx.shell.status({ runtimeProblem: s === 'runtime' ? 'Runtime not answering' : null });
          draw();
          if (s === 'switcher') requestAnimationFrame(() => { const b = ctx.root.querySelector('[data-act="waiting-need"]'); if (b) waitMenu(b, true); });
          if (s === 'launch') ctx.announce(`Back where you were. ${m.waiting.size} spaces wait.`);
        },
        // A space switch outside routing: entering a space with Views waiting brings them back, as they were.
        update() {
          const sid = ctx.space.id;
          if (sid !== m.here) {
            m.here = sid; m.entered = null;
            if (m.waiting.has(sid)) { m.waiting.delete(sid); m.entered = sid; ctx.announce(`${spaceName(ctx, sid)} is back. ${views(ctx, sid).length} Views as you left them.`); }
          }
          draw();
        },
        onKey(c, e) {
          const n = /^Control\+([1-6])$/.exec(c);
          if (n) { const sp = ctx.shell.spaces.list()[+n[1] - 1]; if (sp) ctx.shell.spaces.activate(sp.id); return true; }
          if (c === 'Enter' && !e.target.closest?.('input, textarea, button')) {
            if (m.mode === 'ws' && !m.running) { run(); return true; }
            if (m.mode === 'locked') { ctx.root.querySelector('[data-act="open-personal"]')?.click(); return true; }
          }
          return false;
        },
        unmount() { clearTimeout(m.timer); m.menu?.close(); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
