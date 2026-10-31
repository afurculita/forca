// 14 Working Set restore · F Ink in place (Opus), ported to the one prototype. Round 1: 14-restore/f-ink-in-place.html.
// The page you were on is back at once. The rest of last night waits as dashed rows; ↵ brings them back, and each one
// becomes a real tab in the frame (ctx.shell.tabs.open). Put back closes exactly those tabs and the rows return.
// Round 1 drew the rows inside the Views list; the frame owns that list, so they live in the side panel (R-25 asks
// for rows in the frame's own list).
(() => {
  const { esc, icon, mark, plate, kbd, fav } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch · page back, the rest one ↵ away' }, { id: 'pick', label: 'Selection · 2 dropped' },
    { id: 'restoring', label: 'Restoring (rows become tabs)' }, { id: 'back', label: 'Back · receipt and Put back' },
    { id: 'locked', label: 'Personal Profile locked' }, { id: 'runtime', label: 'Runtime unavailable' },
    { id: 'ws', label: 'Working Set · blocked item open' }, { id: 'partial', label: 'Partial · each failure named' }, { id: 'none', label: 'No Working Set' },
  ];
  const views = (ctx, sid) => (ctx.data.views[sid] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
  const spaceName = (ctx, sid) => ctx.data.spaces.find(s => s.id === sid)?.name ?? sid;
  const flagOf = v => (v.site === 'persona' ? 'Form text not kept' : v.site === 'linear' ? 'Linear signed you out' : '');
  const session = ctx => [
    ...views(ctx, 'studio-halden').slice(1).map(v => ({ kind: 'view', v, keep: true })),
    ...ctx.data.lastSession.windows.filter(w => w.space !== 'studio-halden').map(w => ({ kind: 'win', sid: w.space, n: views(ctx, w.space).length, keep: true })),
  ];
  const workingSet = ctx => [...views(ctx, 'studio-halden').map(v => ({ ...v, at: 'studio-halden' })), ...views(ctx, 'halden-sso').map(v => ({ ...v, at: 'halden-sso' }))]
    .map(r => ({ kind: 'view', v: r, keep: r.site !== 'jira', result: r.site === 'onfido' ? '404' : r.kind === 'thread' ? 'thread' : r.site === 'jira' ? 'policy' : r.site === 'linear' || r.site === 'confluence' ? 'signedOut' : 'ok' }));
  const verdicts = (core, rt) => `<span class="rf-vd"><span>${icon(core ? 'check' : 'close', 14)}Browser: ${core || 'blocked'}</span><span>${icon(rt ? 'check' : 'close', 14)}Runtime: ${rt || 'not answering'}</span></span>`;
  const why = { 404: 'onfido.com answered 404: the page moved.', thread: 'claude.ai did not answer. The Thread and its 18 messages are safe.', policy: 'Halden Bank IT keeps Jira on the Halden (client) Profile.' };

  // The launch setting, in place: asked once at the first restore, silent once answered (synthesis #11). One menu
  // button; its heading names where the value comes from.
  function nextTime(ctx) {
    if (ctx.settings.explain('launch').from !== 'default') return '';
    return `<button type="button" class="dk-btn dk-quiet" data-setting-entry="launch" data-act="next" aria-haspopup="menu" aria-label="When Dunton opens next time">Next time ${icon('chevron', 14)}</button>`;
  }

  const waiting = (m, locked) => m.items.filter(x => x.keep && !x.inked && !(locked && x.sid === 'personal-lisbon')).reduce((n, x) => n + (x.kind === 'win' ? x.n : 1), 0);

  function row(ctx, x, i, m) {
    if (x.inked) return '';
    const thread = x.v?.kind === 'thread' ? ' data-ai-feature="threads"' : '';
    if (x.kind === 'win') {
      const p = DuntonKit.profileOf(x.sid);
      if (m.locked && x.sid === 'personal-lisbon') return `<li class="rf-lk">${mark(p, 16)}<span class="rf-t"><span><span data-heft="content">${esc(spaceName(ctx, x.sid))}</span> · ${esc(p.name)}</span><span>${icon('lock', 13)} Personal is locked. These ${x.n} open only on Personal.</span><button type="button" class="dk-btn" data-act="open-personal">Open with Touch ID</button></span></li>`;
      return `<li><button type="button" role="checkbox" class="rf-row" aria-checked="${x.keep}" data-i="${i}">${mark(p, 16)}<span class="rf-t"><span><span data-heft="content">${esc(spaceName(ctx, x.sid))}</span> · ${esc(p.name)}</span></span><span class="dn-num" data-text="meta">${x.n}</span></button></li>`;
    }
    if (x.result === 'policy' || x.fail) {
      const f = x.fail ?? x.result;
      return `<li class="rf-open"${thread}>${fav(x.v.site)}<span class="rf-t"><b data-heft="content">${esc(x.v.title)}</b><span>${why[f]}</span>${f === 'policy' ? verdicts('', 'allowed') : ''}<button type="button" class="dk-btn" data-act="${f === 'policy' ? 'sso' : 'retry-one'}">${f === 'policy' ? 'Open in Halden SSO' : 'Retry'}</button></span></li>`;
    }
    const note = x.v.at === 'halden-sso' ? 'Opens signed out in Studio' : m.mode === 'ws' ? '' : flagOf(x.v);
    return `<li${thread}><button type="button" role="checkbox" class="rf-row" aria-checked="${x.keep}" data-i="${i}">${fav(x.v.site)}<span class="rf-t"><span data-heft="content">${esc(x.v.title)}</span>${note ? `<span data-text="meta">${note}</span>` : ''}</span></button></li>`;
  }

  function render(ctx, m) {
    const r = ctx.root;
    const s = m.mode;
    const list = (filter, label, choice = '') => `<ul class="rf-list" ${choice} aria-label="${label}">${m.items.map((x, i) => (filter(x) ? row(ctx, x, i, m) : '')).join('')}</ul>`;
    if (s === 'none') {
      r.innerHTML = `<section class="rf"><header class="rf-h"><h2>Working Set</h2></header><p class="rf-sub"><b data-heft="content">Talk: local-first browsers</b> has none yet. A Working Set holds only what you capture, one gesture at a time. Restoring never guesses from your history.</p><p class="rf-go"><button type="button" class="dk-btn dk-primary" data-act="home">Open Project Home</button></p></section>`;
      return;
    }
    if (s === 'back') {
      const n = m.items.filter(x => x.inked).reduce((k, x) => k + (x.kind === 'win' ? x.n : 1), 0);
      r.innerHTML = `<section class="rf" aria-label="Last night"><p class="rf-rcpt" role="status">${icon('check', 15)}<span><b>${n} back</b> <span data-text="meta">· Mon 23:48</span></span><button type="button" class="dk-btn dk-quiet" data-act="putback">Put back</button></p>
        <p class="rf-sub">Pricing · Persona: form text not kept. The page itself is back. HAL-212: Linear signed you out.</p>
        <p class="rf-grp">Their own windows are open</p><ul class="rf-list">${m.items.filter(x => x.kind === 'win').map(x => `<li class="rf-done">${mark(DuntonKit.profileOf(x.sid), 16)}<span class="rf-t"><span><span data-heft="content">${esc(spaceName(ctx, x.sid))}</span> · ${esc(DuntonKit.profileOf(x.sid).name)}</span></span>${icon('window', 14)}</li>`).join('')}</ul>${nextTime(ctx)}</section>`;
      return;
    }
    if (s === 'ws' || s === 'partial') {
      const ws = m.items;
      if (s === 'partial') {
        const fails = ws.filter(x => x.fail);
        r.innerHTML = `<section class="rf" aria-label="Did not open"><header class="rf-h"><h2>${fails.length} did not open</h2></header><p class="rf-sub">${ws.length - fails.length} of ${ws.length} are back as tabs in this window. Each row says why.</p>
          ${list(x => x.fail, 'Did not open')}<p class="rf-sub" data-text="meta">Opened signed out: HAL-212 and the compliance notes.</p>
          <p class="rf-go"><button type="button" class="dk-btn dk-primary" data-act="retry-all">Retry ${fails.filter(x => x.fail !== 'policy').length} ${kbd('↵')}</button></p></section>`;
        return;
      }
      const can = ws.filter(x => x.keep).length;
      const place = ['This window', 'New window', 'Split'][m.place];
      r.innerHTML = `<section class="rf" aria-label="Working Set"><header class="rf-h"><h2>Working Set</h2></header>
        <p class="rf-sub">Into ${plate('studio-halden')}</p>
        ${list(x => x.v.at === 'studio-halden', 'Captured in this space', 'data-choice-set')}
        <p class="rf-grp">Captured under Halden (client)</p>${list(x => x.v.at === 'halden-sso', 'Captured under Halden (client)')}
        <p class="rf-go"><button type="button" class="dk-btn dk-primary" data-act="ink">Open ${can} ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="place" aria-haspopup="menu" aria-label="Where it opens: ${place}">${place} ${icon('chevron', 14)}</button></p></section>`;
      return;
    }
    const total = m.total ?? waiting(m, m.locked);
    const head = s === 'restoring'
      ? `<span class="rf-rail" style="--p:${Math.round((m.done / Math.max(1, total)) * 100)}%"><i></i></span><span class="dn-num" data-text="meta">${m.done} of ${total}</span>`
      : `<span data-text="meta">Mon 23:48</span>`;
    const go = s === 'restoring' ? `<button type="button" class="dk-btn" data-act="stop">Stop</button>` : `<button type="button" class="dk-btn dk-primary" data-act="ink">Bring back ${waiting(m, m.locked)} ${kbd('↵')}</button>`;
    r.innerHTML = `<section class="rf" aria-label="Last night"><header class="rf-h"><h2>last night</h2>${head}</header>${s === 'restoring' ? '' : nextTime(ctx)}
      <p class="rf-sub">${s === 'restoring' ? 'Each row becomes a tab. Opened ones stay if you stop.' : 'Your page is back. The rest waits here, not loaded.'}</p>
      ${list(x => x.kind === 'view', 'This window', 'data-choice-set')}
      <p class="rf-grp">Their own windows</p>${list(x => x.kind === 'win', 'Other windows')}
      ${m.rtDown ? `<p class="rf-sub">${verdicts('last night is back from this Mac’s own record', '')} Working Set restore waits. <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : ''}
      <p class="rf-go">${go}</p></section>`;
  }

  Dunton.view({
    id: '14-restore', variant: 'f', name: 'Ink in place', familiar: 'new', slot: 'side-panel',
    states: STATES, quietState: 'launch', taskState: 'ws',
    settings: ['launch'], keys: ['Enter', 'Escape'],
    mount(ctx) {
      const m = { mode: 'launch', items: [], opened: [], done: 0, total: null, place: 0, timer: 0, locked: false, rtDown: false };
      const draw = () => render(ctx, m);
      const go = state => ctx.go('14-restore', { state, variant: 'f' });
      const ink = () => {
        const wasWs = m.mode === 'ws';
        const queue = m.items.filter(x => x.keep && !x.inked && !(m.locked && x.sid === 'personal-lisbon'));
        m.total = queue.reduce((n, x) => n + (x.kind === 'win' ? x.n : 1), 0); m.done = 0; m.mode = 'restoring'; draw();
        ctx.announce(`Bringing back ${m.total}.`);
        const step = () => {
          if (m.mode !== 'restoring') return;
          const x = queue.shift();
          if (!x) { m.total = null; if (wasWs) return go('partial'); m.mode = 'back'; draw(); return ctx.toast(`${m.items.filter(y => y.inked).reduce((n, y) => n + (y.kind === 'win' ? y.n : 1), 0)} back from last night`, { undo: putBack }); }
          if (x.kind === 'view' && !ctx.shell.tabs.list().some(t => t.url === x.v.url)) m.opened.push(ctx.shell.tabs.open({ title: x.v.title, url: x.v.url, site: x.v.site }));
          x.inked = true; m.done += x.kind === 'win' ? x.n : 1; draw(); m.timer = setTimeout(step, 150);
        };
        m.timer = setTimeout(step, 100);
      };
      // Put back closes exactly the tabs this restore opened; the rows come back dashed, nothing is lost.
      const putBack = () => {
        clearTimeout(m.timer);
        for (const id of m.opened.splice(0)) ctx.shell.tabs.close(id);
        m.items.forEach(x => { x.inked = false; }); m.mode = 'launch'; draw();
        ctx.toast('Put back. They wait in the list again', { undo: ink });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.i) { const x = m.items[+b.dataset.i]; x.keep = !x.keep; draw(); return ctx.root.querySelector(`[data-i="${b.dataset.i}"]`)?.focus(); }
        const act = b.dataset.act;
        if (act === 'next') {
          const ex = ctx.settings.explain('launch');
          return (m.menu = ctx.openMenu([{ heading: `When Dunton opens · ${ex.source}` }, ...ctx.settings.values('launch').map(o => ({ label: o.label, role: 'menuitemradio', checked: ex.from !== 'default' && ex.value === o.value, value: o.value, setting: 'launch' }))],
            { at: b, label: 'Next time', onPick: it => ctx.settings.set('launch', it.value, { toast: it.value === 'fresh' ? 'Next time Dunton starts fresh' : 'Next time Dunton reopens your windows' }) }));
        }
        if (act === 'ink') return ink();
        if (act === 'stop') { clearTimeout(m.timer); m.mode = 'back'; m.total = null; draw(); return ctx.toast('Stopped. What came back stays', { undo: putBack }); }
        if (act === 'putback') return putBack();
        if (act === 'open-personal') { m.locked = false; draw(); return ctx.toast('Personal is open. Lisbon move can come back'); }
        if (act === 'retry') return ctx.toast('The Runtime is still not answering. Your tabs are fine');
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'place') return (m.menu = ctx.openMenu(['This window', 'New window', 'Split'].map((label, i) => ({ label, role: 'menuitemradio', checked: m.place === i, i })), { at: b, label: 'Where it opens', onPick: it => { m.place = it.i; draw(); } }));
        if (act === 'sso') return ctx.toast('Opening in Halden SSO, on the Halden (client) Profile');
        if (act === 'retry-one' || act === 'retry-all') return ctx.toast('Retrying. The rest stay as they are');
      }, { signal: ctx.signal });
      // ↑ ↓ move between rows inside the panel (keys inside my own list are mine, API § 6).
      ctx.root.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const rows = [...ctx.root.querySelectorAll('.rf-row')]; const i = rows.indexOf(document.activeElement);
        if (i < 0) return; e.preventDefault(); rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);
      return {
        setState(s) {
          clearTimeout(m.timer); m.menu?.close(); m.menu = null;
          const ws = ['ws', 'partial'].includes(s);
          Object.assign(m, { mode: s, items: ws ? workingSet(ctx) : s === 'none' ? [] : session(ctx), opened: [], done: 0, total: null, place: 0, locked: s === 'locked', rtDown: s === 'runtime' });
          if (s === 'pick') { m.items[1].keep = false; m.items.find(x => x.sid === 'personal-lisbon').keep = false; m.mode = 'launch'; }
          if (s === 'restoring') { m.items.slice(0, 2).forEach(x => { x.inked = true; }); m.total = waiting(m) + 2; m.done = 2; }
          if (s === 'back') m.items.forEach(x => { x.inked = true; });
          if (s === 'partial') m.items.forEach(x => { if (['404', 'thread', 'policy'].includes(x.result)) x.fail = x.result; else x.inked = true; });
          if (['launch', 'locked', 'runtime'].includes(s)) m.mode = 'launch';
          ctx.shell.status({ runtimeProblem: s === 'runtime' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c, e) {
          if (e.target.closest?.('input, textarea') || (c === 'Enter' && e.target.closest?.('button'))) return false;
          if (c === 'Enter' && ['launch', 'ws'].includes(m.mode)) { ink(); return true; }
          if (c === 'Enter' && m.mode === 'partial') { ctx.toast('Retrying. The rest stay as they are'); return true; }
          if (c === 'Escape' && m.mode === 'restoring') { ctx.root.querySelector('[data-act="stop"]')?.click(); return true; }
          return false;
        },
        unmount() { clearTimeout(m.timer); m.menu?.close(); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
