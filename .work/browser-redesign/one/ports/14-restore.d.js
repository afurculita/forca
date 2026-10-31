// 14 Working Set restore · D Already back (Opus), ported to the one prototype. Round 1: 14-restore/d-already-back.html.
// Synthesis §4 (14-D): banner = one line "13 tabs back in 3 windows · 2 need you · Undo", plus "Next time: Reopen like
// this · Start fresh" asked once at the first restore, then silent; failed items only where recovery happens; Undo
// scoped to the restore (no global ⌘Z). Ghost tabs in the strip wait for R-25 (the frame owns the strip).
(() => {
  const { esc, icon, plate, kbd, fav } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch · already back (zero prompt)' }, { id: 'form', label: 'Persona tab · form text not kept' },
    { id: 'locked', label: 'Personal Profile locked' }, { id: 'runtime', label: 'Runtime unavailable' },
    { id: 'undone', label: 'After Undo (put back)' }, { id: 'ws', label: 'Working Set · selection and target' },
    { id: 'restoring', label: 'Restoring' }, { id: 'partial', label: 'Partial · each failure named' }, { id: 'none', label: 'No Working Set' },
  ];
  // Threads are an Answers feature: with it off, the Thread tab and every mention of it are gone.
  const views = (ctx, sid) => (ctx.data.views[sid] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
  const lastWins = ctx => ctx.data.lastSession.windows.map(w => ({ sid: w.space, list: views(ctx, w.space) }));
  const count = ctx => lastWins(ctx).reduce((n, w) => n + w.list.length, 0);
  // Halden's Working Set: the Resources captured in Halden onboarding (Studio) and in Halden SSO (Halden client).
  const workingSet = ctx => [...views(ctx, 'studio-halden').map(v => ({ ...v, at: 'studio-halden' })), ...views(ctx, 'halden-sso').map(v => ({ ...v, at: 'halden-sso' }))]
    .map(r => ({ ...r, result: r.site === 'onfido' ? '404' : r.kind === 'thread' ? 'thread' : r.site === 'jira' ? 'policy' : r.site === 'linear' || r.site === 'confluence' ? 'signedOut' : 'ok' }));
  const lostTitle = ctx => ctx.data.lastSession.lost[0].title.replace(/ \(.*\)$/, '');
  const verdicts = (core, rt) => `<span class="rs-vd"><span>${icon(core ? 'check' : 'close', 14)}Browser: ${core ? 'restored' : 'blocked by policy'}</span><span>${icon(rt ? 'check' : 'close', 14)}Runtime: ${rt ? 'allowed' : 'not answering'}</span></span>`;

  // The launch setting, in place: asked once at the first restore, silent once answered (synthesis #11). One menu
  // button; its heading names where the value comes from.
  function nextTime(ctx) {
    if (ctx.settings.explain('launch').from !== 'default') return '';
    return `<button type="button" class="dk-btn dk-quiet" data-setting-entry="launch" data-act="next" aria-haspopup="menu" aria-label="When Dunton opens next time">Next time ${icon('chevron', 14)}</button>`;
  }

  function band(ctx, state) {
    const n = count(ctx);
    if (state === 'undone') return `<div class="rs" role="status"><span class="rs-msg">${icon('undo', 15)}<span><b>Put back.</b> ${n} tabs closed. Last session stays in History for 30 days.</span></span>
      <button type="button" class="dk-btn dk-quiet" data-act="redo">Bring it back</button></div>`;
    if (state === 'locked') {
      const lis = views(ctx, 'personal-lisbon').length;
      return `<div class="rs" role="status"><span class="rs-msg">${icon('lock', 15)}<span><b>${n - lis} tabs back</b> in 2 windows. Lisbon move waits: Personal is locked.</span></span>
        <button type="button" class="dk-btn dk-quiet" data-act="open-personal">Open Personal…</button><button type="button" class="dk-btn dk-quiet" data-act="undo" aria-label="Undo restore">Undo</button></div>`;
    }
    if (state === 'runtime') return `<div class="rs" role="status"><span class="rs-msg">${verdicts(true, false).replace('Browser: restored', `Browser: ${n} tabs back in 3 windows`)}<span>Working Set restore waits.</span></span>
      <button type="button" class="dk-btn dk-quiet" data-act="retry">Try again</button><button type="button" class="dk-btn dk-quiet" data-act="undo" aria-label="Undo restore">Undo</button></div>`;
    return `<div class="rs" role="status"><span class="rs-msg">${icon('check', 15)}<span><b>${n} tabs back</b> in 3 windows</span></span>
      <button type="button" class="dk-btn dk-quiet" data-act="need" aria-haspopup="menu">2 tabs need you ${icon('chevron', 14)}</button>
      <button type="button" class="dk-btn dk-quiet" data-act="undo" aria-label="Undo restore">Undo</button>${nextTime(ctx)}</div>`;
  }

  function row(ctx, r, i, m) {
    const st = m.mode === 'restoring' ? (i < m.done ? `<span class="rs-ok">${icon('check', 14)}open</span>` : 'waiting') : '';
    if (r.result === 'policy' && m.mode === 'ws') return `<li class="rs-blocked">${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why" data-text="meta">Opens only on Halden (client)</span></span>
      <button type="button" class="dk-btn dk-quiet" data-act="sso">Open in Halden SSO</button></li>`; // fix round: the ws page drops the policy lines
    if (r.result === 'policy') return `<li class="rs-blocked">${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why">Halden Bank IT keeps Jira on the Halden (client) Profile, so it cannot open in Studio.</span>${verdicts(false, true)}</span>
      ${m.mode === 'ws' ? '<button type="button" class="dk-btn dk-quiet" data-act="sso">Open in Halden SSO</button>' : ''}</li>`;
    const meta = r.at === 'halden-sso' ? '<span class="rs-why" data-text="meta">Opens signed out in Studio</span>' : r.kind === 'thread' ? '<span class="rs-why" data-text="meta" data-ai-feature="threads">New Thread tab · no messages replayed</span>' : '';
    if (m.mode !== 'ws') return `<li>${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b>${meta}</span><span class="rs-st" data-text="meta">${st}</span></li>`;
    return `<li${r.kind === 'thread' ? ' data-ai-feature="threads"' : ''}><button type="button" role="checkbox" aria-checked="${!m.drop.has(i)}" data-keep="${i}" class="rs-pick"><span class="rs-box">${icon('check', 12)}</span>${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b>${meta}</span></button></li>`;
  }
  function wsPage(ctx, m) {
    const ws = workingSet(ctx);
    const here = ws.map((r, i) => [r, i]).filter(([r]) => r.at === 'studio-halden');
    const there = ws.map((r, i) => [r, i]).filter(([r]) => r.at === 'halden-sso');
    const can = ws.filter((r, i) => r.result !== 'policy' && !m.drop.has(i)).length;
    const total = ws.filter(r => r.result !== 'policy').length;
    const place = ['This window', 'New window', 'Split'][m.place];
    const go = m.mode === 'restoring'
      ? `<span class="rs-rail" style="--p:${Math.round((m.done / total) * 100)}%"><i></i></span><span>Opening <b class="dn-num">${m.done} of ${total}</b>. Opened tabs stay if you stop.</span><button type="button" class="dk-btn" data-act="stop">Stop ${kbd('esc')}</button>`
      : `<button type="button" class="dk-btn dk-primary" data-act="open">Open ${can} ${kbd('↵')}</button>`;
    return `<div class="rs-page"><h1><span data-heft="content">Halden onboarding redesign</span> <span class="rs-sub">Working Set</span></h1>
      <p class="rs-lede">A Working Set is the pages you saved to this Project, opened together.</p>
      <p class="rs-dest">Opens in ${plate('studio-halden')} <button type="button" class="dk-btn dk-quiet" data-act="place" aria-haspopup="menu" aria-label="Where it opens: ${place}">${place} ${icon('chevron', 14)}</button></p>
      <ul class="rs-list" data-choice-set aria-label="Captured in this space">${here.map(([r, i]) => row(ctx, r, i, m)).join('')}</ul>
      <h2>Captured under Halden (client)</h2><ul class="rs-list" aria-label="Captured under Halden (client)">${there.map(([r, i]) => row(ctx, r, i, m)).join('')}</ul>
      <p class="rs-go">${go}</p></div>`;
  }
  function partialPage(ctx) {
    const ws = workingSet(ctx);
    const fails = ws.filter(r => ['404', 'thread', 'policy'].includes(r.result));
    const back = ws.length - fails.length;
    const line = r => r.result === '404' ? 'onfido.com answered 404: the page moved. The saved record is kept.'
      : r.result === 'thread' ? 'claude.ai did not answer, so the live Thread could not open. The Thread and its 18 messages are safe.'
      : 'Halden Bank IT keeps Jira on the Halden (client) Profile, so it cannot open in Studio.';
    const act = r => r.result === 'policy' ? 'Open in Halden SSO' : 'Retry';
    const retry = fails.filter(r => r.result !== 'policy').length;
    return `<div class="rs-page"><h1><span class="dn-num">${back} of ${ws.length}</span> are back <span class="rs-sub" data-heft="content">Halden onboarding redesign</span></h1>
      <p class="rs-lede">${fails.length} did not open, each for its own reason.</p>
      <ul class="rs-fails" aria-label="Did not open">${fails.map(r => `<li${r.result === 'thread' ? ' data-ai-feature="threads"' : ''}>${icon(r.result === 'thread' ? 'thread' : 'warning', 16)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why">${line(r)}</span>${r.result === 'policy' ? verdicts(false, true) : ''}</span><button type="button" class="dk-btn" data-act="${r.result === 'policy' ? 'sso' : 'retry-one'}">${act(r)}</button></li>`).join('')}</ul>
      <p class="rs-lede" data-text="meta">Opened signed out: HAL-212 (Linear asks you to sign in) and the compliance notes (Studio has no Halden sign-in).</p>
      <p class="rs-go"><button type="button" class="dk-btn dk-primary" data-act="retry-all">Retry ${retry} ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="first">Go to the first tab</button></p></div>`;
  }

  function render(ctx, m) {
    const s = m.mode;
    const r = ctx.root;
    if (['launch', 'locked', 'runtime', 'undone'].includes(s)) { r.innerHTML = band(ctx, s); return; }
    if (s === 'form') {
      r.innerHTML = `<div class="rs-view"><p class="rs-note" role="status">${icon('info', 16)}<span><b>Form text not kept.</b> The text you typed in “<span data-heft="content">${esc(lostTitle(ctx))}</span>” was not kept. Form text never comes back after a quit. The page itself is back.</span><button type="button" class="dk-btn" data-act="ok">OK</button></p></div>`;
      r.firstChild.append(ctx.contentRegion('web-page', { site: 'persona', title: 'Pricing · Persona', url: 'withpersona.com/pricing' }));
      return;
    }
    if (s === 'none') {
      r.innerHTML = `<div class="rs-page rs-empty"><h1>Nothing to restore for <span data-heft="content">Talk: local-first browsers</span></h1><p class="rs-lede">A Working Set holds only what you capture, one gesture at a time. Restoring never guesses from your history.</p><p class="rs-go"><button type="button" class="dk-btn dk-primary" data-act="home">Open Project Home</button></p></div>`;
      return;
    }
    r.innerHTML = s === 'partial' ? partialPage(ctx) : wsPage(ctx, m);
  }

  Dunton.view({
    id: '14-restore', variant: 'd', name: 'Already back', familiar: 'chrome',
    states: STATES, quietState: 'launch', taskState: 'ws',
    slot: { default: 'band', form: 'page', ws: 'page', restoring: 'page', partial: 'page', none: 'page' },
    settings: ['launch'], keys: ['Enter', 'Escape'],
    mount(ctx) {
      const m = { mode: 'launch', drop: new Set(), place: 0, done: 0, timer: 0 };
      const draw = () => render(ctx, m);
      const go = state => ctx.go('14-restore', { state, variant: 'd' });
      const run = () => {
        m.mode = 'restoring'; m.done = 0; draw();
        const total = workingSet(ctx).filter(r => r.result !== 'policy').length;
        ctx.announce(`Opening ${total} tabs into Halden onboarding.`);
        const step = () => { if (m.mode !== 'restoring') return; if (m.done >= total) return go('partial'); m.done++; draw(); m.timer = setTimeout(step, 160); };
        m.timer = setTimeout(step, 120);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.keep) { const i = +b.dataset.keep; m.drop.has(i) ? m.drop.delete(i) : m.drop.add(i); return draw(); }
        const act = b.dataset.act;
        if (act === 'next') {
          const ex = ctx.settings.explain('launch');
          // The heading shows the value it holds now and that value is checked; the toast says the choice lasts (fix round 2).
          return (m.menu = ctx.openMenu([{ heading: `When Dunton opens · ${ex.label}${ex.source ? ` · ${ex.source}` : ''}` }, ...ctx.settings.values('launch').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.value === o.value, value: o.value, setting: 'launch' }))],
            { at: b, label: 'Next time', onPick: it => ctx.settings.set('launch', it.value, { toast: it.value === 'fresh' ? 'From now on, Dunton starts fresh every time it opens' : 'From now on, Dunton reopens your windows every time it opens' }) }));
        }
        if (act === 'need') {
          const items = [{ title: 'Pricing · Persona', why: 'form text not kept' }, { title: 'HAL-212 Step-up auth with passkeys', why: 'sign in again' }];
          return (m.menu = ctx.openMenu([{ heading: 'In Halden onboarding' }, ...items.map(it => ({ label: `${it.title}: ${it.why}`, title: it.title }))], { at: b, label: '2 tabs need you', onPick: it => {
            if (ctx.space.id !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
            const t = ctx.shell.tabs.list().find(x => x.title === it.title); if (t) ctx.shell.tabs.activate(t.id);
          } }));
        }
        if (act === 'undo') { go('undone'); return ctx.toast(`Put back ${count(ctx)} tabs`, { undo: () => go('launch') }); }
        if (act === 'redo') { go('launch'); return ctx.toast(`${count(ctx)} tabs back in 3 windows`, { undo: () => go('undone') }); }
        if (act === 'open-personal') { go('launch'); return ctx.toast('Personal is open. Lisbon move is back in its window', { undo: () => go('locked') }); }
        if (act === 'retry') return ctx.toast('The Runtime is still not answering. Your windows are fine');
        if (act === 'ok') return ctx.go('02-frame', { state: 'rest' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'place') {
          return (m.menu = ctx.openMenu(['This window', 'New window', 'Split'].map((label, i) => ({ label, role: 'menuitemradio', checked: m.place === i, i })), { at: b, label: 'Where it opens', onPick: it => { m.place = it.i; draw(); } }));
        }
        if (act === 'open') return run();
        if (act === 'stop') { clearTimeout(m.timer); m.mode = 'ws'; draw(); return ctx.toast(`Stopped. ${m.done} tabs opened and stay`); }
        if (act === 'sso') return ctx.toast('Opening in Halden SSO, on the Halden (client) Profile');
        if (act === 'retry-one' || act === 'retry-all') return ctx.toast('Retrying. The rest stay as they are');
        if (act === 'first') return ctx.go('02-frame', { state: 'rest' });
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);
      return {
        setState(s) {
          clearTimeout(m.timer); m.menu?.close(); m.menu = null;
          Object.assign(m, { mode: s, drop: new Set(), place: 0, done: s === 'restoring' ? 4 : 0 });
          ctx.shell.status({ runtimeProblem: s === 'runtime' ? 'Runtime not answering' : null });
          draw();
          if (s === 'launch') ctx.announce(`${count(ctx)} tabs back in 3 windows. 2 tabs need you.`);
        },
        update: draw,
        onKey(c, e) {
          if (e.target.closest?.('input, textarea')) return false;
          if (c === 'Enter' && m.mode === 'ws' && !e.target.closest?.('button')) { run(); return true; }
          if (c === 'Escape' && m.mode === 'restoring') { ctx.root.querySelector('[data-act="stop"]')?.click(); return true; }
          return false;
        },
        unmount() { clearTimeout(m.timer); m.menu?.close(); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
