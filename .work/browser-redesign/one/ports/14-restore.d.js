// 14 Working Set restore · D Already back (Opus), ported to the one prototype. Round 1: 14-restore/d-already-back.html.
// Synthesis §4 (14-D): banner = one line "13 tabs back in 3 windows · 2 need you · Undo", plus "Next time: Reopen like
// this · Start fresh" asked once at the first restore, then silent; failed items only where recovery happens; Undo
// scoped to the restore (no global ⌘Z). Ghost tabs in the strip wait for R-25 (the frame owns the strip).
// UX build 2 (P4): the launch line is the kit's one notice (DuntonKit.band, inside the card's top edge; the card never
// moves, OP3). Check names ("Browser: … Runtime: …") live only in the log. The Working Set page is on the page template
// and lists only what is not already open in the sidebar (D5 B, OP5). Fixture names follow kit/data.js.
(() => {
  const { esc, icon, plate, kbd, fav } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch · already back (zero prompt)' }, { id: 'form', label: 'Persona tab · form text not kept' },
    { id: 'locked', label: 'Personal Profile locked' }, { id: 'runtime', label: 'Runtime unavailable' },
    { id: 'undone', label: 'After Undo (put back)' }, { id: 'ws', label: 'Working Set · selection and target' },
    { id: 'restoring', label: 'Restoring' }, { id: 'partial', label: 'Partial · each failure named' }, { id: 'none', label: 'No Working Set' },
  ];
  // Threads are an Answers feature: with it off, the Thread tab and every mention of it are gone.
  const spaceName = (ctx, sid) => ctx.data.spaces.find(s => s.id === sid)?.name ?? sid;
  const views = (ctx, sid) => (ctx.data.views[sid] ?? []).filter(v => v.kind !== 'thread' || ctx.ai.on('threads'));
  const lastWins = ctx => ctx.data.lastSession.windows.map(w => ({ sid: w.space, list: views(ctx, w.space) }));
  const count = ctx => lastWins(ctx).reduce((n, w) => n + w.list.length, 0);
  // Onboarding redesign's Working Set: the pages saved in KYC flow (Studio), open or closed now, and in Compliance (Halden (client)).
  const saved = (ctx, sid) => [...(ctx.data.workingSet?.halden ?? []), ...views(ctx, sid)].filter((v, i, all) => all.findIndex(x => x.title === v.title) === i);
  const workingSet = ctx => [...saved(ctx, 'studio-halden').map(v => ({ ...v, at: 'studio-halden' })), ...views(ctx, 'halden-sso').map(v => ({ ...v, at: 'halden-sso' }))]
    .map(r => ({ ...r, result: r.site === 'onfido' ? '404' : r.kind === 'thread' ? 'thread' : r.site === 'jira' ? 'policy' : r.site === 'linear' || r.site === 'confluence' ? 'signedOut' : 'ok' }));
  const lostTitle = ctx => ctx.data.lastSession.lost[0].title.replace(/ \(.*\)$/, '');
  // Already open in this space's sidebar: the Working Set page does not list those again (D5 B).
  const openTitles = ctx => new Set(ctx.shell.tabs.list().map(t => t.title));
  const SSO = 'Halden (client) · Compliance';

  // The launch setting, in place: asked once at the first restore, silent once answered (synthesis #11): "Next time ⌄"
  // in the notice, while the value is still the default. Its menu heading names where the value comes from.
  // One notice (kit band): one sentence, then its buttons. Menus are quiet buttons with a chevron; Undo is the text button.
  const menuBtn = (act, label, aria, cls = 'dk-quiet') => `<button type="button" class="dk-btn ${cls}" data-act="${act}" aria-haspopup="menu"${aria ? ` aria-label="${esc(aria)}"` : ''}${act === 'next' ? ' data-setting-entry="launch"' : ''}>${esc(label)}${icon('chevron', 14)}</button>`;
  const btn = (act, label, cls = 'dk-quiet', aria) => `<button type="button" class="dk-btn ${cls}" data-act="${act}"${aria ? ` aria-label="${esc(aria)}"` : ''}>${esc(label)}</button>`;
  const notice = (text, buttons) => DuntonKit.band({ text, buttons: `<div class="dk-btn-pair" data-choice-set>${buttons.join('')}</div>` });
  function band(ctx, state) {
    const n = count(ctx);
    if (state === 'undone') return notice(`Put back: ${n} tabs closed. Your last session stays in History for 30 days.`, [btn('redo', 'Resume', 'dk-primary')]);
    if (state === 'locked') {
      const lis = views(ctx, 'personal-lisbon').length;
      return notice(`${n - lis} tabs back in 2 windows. ${spaceName(ctx, 'personal-lisbon')} waits: Personal is locked.`, [btn('undo', 'Undo', 'dk-quiet', 'Undo restore'), btn('open-personal', 'Unlock Personal…', 'dk-primary')]);
    }
    if (state === 'runtime') return notice(`${n} tabs back in 3 windows. The Working Set waits until the Runtime answers.`, [btn('undo', 'Undo', 'dk-quiet', 'Undo restore'), btn('retry', 'Try again', 'dk-primary')]);
    const next = ctx.settings.explain('launch').from === 'default' ? [menuBtn('next', 'Next time', 'When Dunton opens next time')] : [];
    return notice(`${n} tabs back in 3 windows.`, [btn('undo', 'Undo', 'dk-quiet', 'Undo restore'), ...next, menuBtn('need', '2 tabs need you', null, 'dk-primary')]); // one row like every band: text, then the one filled button rightmost (UX build 6)
  }

  function row(ctx, r, i, m) {
    const st = m.mode === 'restoring' ? (i < m.done ? `<span class="rs-ok">${icon('check', 14)}open</span>` : 'waiting') : '';
    if (r.result === 'policy' && m.mode === 'ws') return `<li class="rs-blocked">${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why" data-text="meta">Opens only on Halden (client)</span></span>
      <button type="button" class="dk-btn dk-quiet" data-act="sso">Open in ${SSO}</button></li>`; // fix round: the ws page drops the policy lines
    if (r.result === 'policy') return `<li class="rs-blocked">${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why">Halden Bank IT keeps Jira on the Halden (client) Profile, so it cannot open in Studio.</span></span>
      ${m.mode === 'ws' ? `<button type="button" class="dk-btn dk-quiet" data-act="sso">Open in ${SSO}</button>` : ''}</li>`;
    const meta = r.at === 'halden-sso' ? '<span class="rs-why" data-text="meta">Opens signed out in Studio</span>' : r.kind === 'thread' ? '<span class="rs-why" data-text="meta" data-ai-feature="threads">New Thread tab · no messages replayed</span>' : '';
    if (m.mode !== 'ws') return `<li>${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b>${meta}</span><span class="rs-st" data-text="meta">${st}</span></li>`;
    return `<li${r.kind === 'thread' ? ' data-ai-feature="threads"' : ''}><button type="button" role="checkbox" aria-checked="${!m.drop.has(i)}" data-keep="${i}" class="rs-pick"><span class="rs-box">${icon('check', 12)}</span>${fav(r.site)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b>${meta}</span></button></li>`;
  }
  const title = status => `<header class="dn-page-title">${icon('undo', 20)}<h1 tabindex="-1">Working Set</h1></header><p class="dn-page-status">${status}</p>`;
  function wsPage(ctx, m) {
    const open = openTitles(ctx);
    // Only what is not open yet: the sidebar already shows the rest (D5 B).
    const ws = workingSet(ctx).map((r, i) => [r, i]).filter(([r]) => !open.has(r.title));
    const here = ws.filter(([r]) => r.at === 'studio-halden');
    const there = ws.filter(([r]) => r.at === 'halden-sso');
    const can = ws.filter(([r, i]) => r.result !== 'policy' && !m.drop.has(i)).length;
    const total = ws.filter(([r]) => r.result !== 'policy').length;
    const already = workingSet(ctx).length - ws.length;
    const place = ['This window', 'New window', 'Split'][m.place];
    const status = `<span data-heft="content">Onboarding redesign</span> · the pages you saved to this Project.${already ? ` ${already} are open in the sidebar already.` : ''}`;
    const go = m.mode === 'restoring'
      ? `<span class="rs-rail" style="--p:${Math.round((m.done / Math.max(total, 1)) * 100)}%"><i></i></span><span>Opening <b class="dn-num">${m.done} of ${total}</b>. Opened tabs stay if you stop.</span>${DuntonKit.buttons({ secondary: { label: 'Stop', act: 'stop' } })}`
      : `${DuntonKit.buttons({ primary: { label: `Open ${can} tab${can === 1 ? '' : 's'}`, act: 'open', disabled: !can } })}`;
    const section = (id, head, rows) => (rows.length ? `<section class="dn-page-section" aria-labelledby="${id}"><h2 id="${id}">${head}</h2><ul class="rs-list" data-choice-set>${rows.map(([r, i]) => row(ctx, r, i, m)).join('')}</ul></section>` : '');
    return `<div class="dn-page rs-page"><div class="dn-page-body">${title(status)}
      <p class="rs-dest">Opens in ${plate('studio-halden')} <button type="button" class="dk-btn dk-quiet" data-act="place" aria-haspopup="menu" aria-label="Where it opens: ${place}">${place} ${icon('chevron', 14)}</button></p>
      ${section('rs-here', `Saved in ${spaceName(ctx, 'studio-halden')}`, here)}${section('rs-there', 'Saved under Halden (client)', there)}
      <div class="dn-page-actions rs-go">${go}</div></div></div>`;
  }
  function partialPage(ctx) {
    const ws = workingSet(ctx), open = openTitles(ctx);
    // Only what the restore tried to open can fail; a page already open in the sidebar is simply back.
    const fails = ws.filter(r => !open.has(r.title) && ['404', 'thread', 'policy'].includes(r.result));
    const back = ws.length - fails.length;
    const line = r => r.result === '404' ? 'onfido.com answered 404: the page moved. The saved record is kept.'
      : r.result === 'thread' ? 'claude.ai did not answer, so the live Thread could not open. The Thread and its 18 messages are safe.'
      : 'Halden Bank IT keeps Jira on the Halden (client) Profile, so it cannot open in Studio.';
    const retry = fails.filter(r => r.result !== 'policy').length;
    return `<div class="dn-page rs-page"><div class="dn-page-body">${title(`<span class="dn-num">${back} of ${ws.length}</span> are back. ${fails.length === 1 ? '1 did not open.' : `${fails.length} did not open, each for its own reason.`}`)}
      <ul class="rs-fails" aria-label="Did not open">${fails.map(r => `<li${r.result === 'thread' ? ' data-ai-feature="threads"' : ''}>${icon(r.result === 'thread' ? 'thread' : 'warning', 16)}<span class="rs-t"><b data-heft="content">${esc(r.title)}</b><span class="rs-why">${line(r)}</span></span><button type="button" class="dk-btn" data-act="${r.result === 'policy' ? 'sso' : 'retry-one'}">${r.result === 'policy' ? `Open in ${SSO}` : 'Retry'}</button></li>`).join('')}</ul>
      <p class="rs-lede" data-text="meta">Opened signed out: HAL-212 (Linear asks you to sign in) and the compliance notes (Studio has no Halden sign-in).</p>
      <div class="dn-page-actions rs-go">${DuntonKit.buttons(retry ? { secondary: { label: 'Go to the first tab', act: 'first' }, primary: { label: `Retry ${retry}`, act: 'retry-all' } } : { primary: { label: 'Go to the first tab', act: 'first' } })}</div></div></div>`;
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
    if (s === 'none' && ctx.project) {
      r.innerHTML = `<div class="dn-page rs-page"><div class="dn-page-body">${title('<span data-heft="content">Talk: local-first browsers</span> has no saved pages yet. A Working Set holds only what you save, one page at a time; it never guesses from your history.')}<div class="dn-page-actions">${DuntonKit.buttons({ primary: { label: 'Open Home', act: 'home' } })}</div></div></div>`;
      return;
    }
    // A space with no Project has no Working Set to show (UX build 4: the place decides). The one quiet way to start
    // one is the frame's "Make this a Project…" step (ctx.shell.spaces.makeProject), offered here, never a setting.
    if (!ctx.project) { r.innerHTML = `<div class="dn-page rs-page"><div class="dn-page-body">${title(`A Working Set holds the pages saved to a Project. <span data-heft="content">${esc(ctx.space.name)}</span> is not a Project, so there is nothing to restore here.`)}<div class="dn-page-actions">${DuntonKit.buttons({ secondary: { label: 'Make this a Project…', act: 'make-project' } })}</div></div></div>`; return; }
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
        const open = openTitles(ctx), total = workingSet(ctx).filter(r => r.result !== 'policy' && !open.has(r.title)).length;
        ctx.announce(`Opening ${total} tabs into ${spaceName(ctx, 'studio-halden')}.`);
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
          return (m.menu = ctx.openMenu([{ heading: `In Studio · ${spaceName(ctx, 'studio-halden')}` }, ...items.map(it => ({ label: `${it.title}: ${it.why}`, title: it.title }))], { at: b, label: '2 tabs need you', onPick: it => {
            if (ctx.space.id !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
            const t = ctx.shell.tabs.list().find(x => x.title === it.title); if (t) ctx.shell.tabs.activate(t.id);
          } }));
        }
        if (act === 'undo') { go('undone'); return ctx.toast(`Put back ${count(ctx)} tabs`, { undo: () => go('launch') }); }
        if (act === 'redo') { go('launch'); return ctx.toast(`${count(ctx)} tabs back in 3 windows`, { undo: () => go('undone') }); }
        if (act === 'open-personal') { go('launch'); return ctx.toast(`Personal is unlocked. ${spaceName(ctx, 'personal-lisbon')} is back in its window`, { undo: () => go('locked') }); }
        if (act === 'retry') return ctx.toast('The Runtime is still not answering. Your windows are fine');
        if (act === 'ok') return ctx.go('02-frame', { state: 'rest' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'make-project') return ctx.shell.spaces.makeProject() || undefined;
        if (act === 'place') {
          return (m.menu = ctx.openMenu(['This window', 'New window', 'Split'].map((label, i) => ({ label, role: 'menuitemradio', checked: m.place === i, i })), { at: b, label: 'Where it opens', onPick: it => { m.place = it.i; draw(); } }));
        }
        if (act === 'open') return run();
        if (act === 'stop') { clearTimeout(m.timer); m.mode = 'ws'; draw(); return ctx.toast(`Stopped. ${m.done} tabs opened and stay`); }
        if (act === 'sso') return ctx.toast('Opening in Compliance, on the Halden (client) Profile');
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
