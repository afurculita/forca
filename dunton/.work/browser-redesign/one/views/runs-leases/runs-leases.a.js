// Runs & leases · A "One sentence, one hatch" (Fable). Views 50, 51, 52, 53. Design: NOTES-fable.md.
// Every surface is the same access sentence (Run · verb · tabs in space · Profile plate · until time · one button),
// in four tenses. The grey hatch marks only what a Run can reach: the Run window's outline, the leased tabs (frame),
// and the 14 px square before a live Run's name. Words: "access", never the banned words (kit/vocabulary.json).
(() => {
  const { esc, icon, plate } = DuntonKit;
  const NOW = '15:20'; // the fixture clock: DN.lease has 15 min left of 15:05 → 15:35
  const A = { left: null, lease: null }; // the access band: "time left" (51 expiring) and which access is live (51 sending, 53), so the band and the view never disagree

  const hatch = () => '<span class="rl-hatch" aria-hidden="true"></span>';
  const runOf = (ctx, id) => ctx.data.runs.find(r => r.id === id);
  const runTitle = (ctx, id) => runOf(ctx, id)?.title ?? '';
  const content = s => `<span data-heft="content">${esc(s)}</span>`;
  const tabsWord = n => `${n} tab${n === 1 ? '' : 's'}`;
  const leasedTab = (ctx, l) => ctx.shell.tabs.list().find(t => l.tabs.includes(t.title));
  const inSpace = (ctx, id) => { if (ctx.shell.spaces.current() !== id) ctx.shell.spaces.activate(id); };
  // The live grant follows the grant's own choice (Read and fill only / Read, fill and send), so 50, 52 and 53 count the same tabs.
  const grantOf = ctx => ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending'];
  // Where a grant reaches: the tab's own name when it is one, else the count and the space (one grant, one count).
  const reach = l => (l.tabs.length === 1 ? `in ${content(l.tabs[0])}` : `in ${tabsWord(l.tabs.length)} in ${plate(l.space)}`);
  const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
  // A log row's target that is one of the person's tabs is a jump to that tab.
  const jumpTo = (ctx, title) => { const t = ctx.shell.tabs.list().find(x => x.title === title); if (t) ctx.shell.tabs.activate(t.id); };
  const endAccess = (ctx, l, { then } = {}) => {
    ctx.shell.status({ leaseShown: false });
    ctx.toast(`Run ${l.run}’s access to your tabs ended at ${NOW}. The Run was told and is stopping.`);
    ctx.announce(`Access ended. Run ${l.run} was told.`);
    then?.();
  };
  // The Runs switch, off in place (on is Settings-only). Shows the effective value and its source in the heading.
  const ALSO = 'Scheduled Runs and outside agents stop too';
  // The Project the window is in now: ctx.project can lag a space switch made in the first setState (R-fix2-1).
  const liveProject = ctx => { const sp = ctx.shell.spaces.list().find(s => s.id === ctx.shell.spaces.current()); return ctx.data.projects.find(p => p.id === sp?.project) ?? null; };
  const runsOffItems = (ctx, extra = []) => {
    const ex = ctx.settings.explain('ai.acts'), proj = liveProject(ctx);
    return [...extra, { heading: `Runs: ${ex.text}` },
      ...(proj ? [{ label: `Turn off Runs for ${proj.name}`, note: ALSO, setting: 'ai.acts', scope: 'project' }] : []),
      { label: `Turn off Runs for ${DuntonKit.short(ctx.profile)}`, note: ALSO, setting: 'ai.acts', scope: 'profile' }];
  };
  const pickRunsOff = (ctx, it) => {
    if (it.setting !== 'ai.acts') return false;
    const where = it.scope === 'project' ? liveProject(ctx)?.name : DuntonKit.short(ctx.profile);
    ctx.settings.set('ai.acts', false, { scope: it.scope, toast: `Runs are off for ${where}` });
    return true;
  };
  // The access band (frame hook): task first, then what it may do and where, by the tab's name when it is one.
  // End access is the frame's own button (data-revoke), so it works from any tab and calls the view's leaseEnd.
  Dunton.frameHook({ view: '52-lease-audit', variant: 'a', hook: 'lease-bar',
    render: info => {
      const l = A.lease ?? info.data.lease, title = info.data.runs.find(r => r.id === l.run)?.title ?? l.run;
      return `<div class="dk-lease" data-indicator="task-active"><span class="dk-lease-text"><b>Run</b> ${content(title)} can ${esc(lower(l.scope))} ${reach(l)} · ${esc(A.left ?? l.left)} left</span><button type="button" class="dk-btn" data-revoke>End access</button></div>`;
    } });

  // ── 50 · Run window ─────────────────────────────────────────────────────────────────────────────────────────────
  const S50 = [
    { id: 'disposable', label: 'Disposable · its own window', needsAI: 'acts' }, { id: 'restricted', label: 'Restricted · in your tab', needsAI: 'acts' },
    { id: 'lifecycle', label: 'Created, active, destroyed', needsAI: 'acts' }, { id: 'inspected', label: 'Inspected', needsAI: 'acts' },
    { id: 'terminated', label: 'Terminated by the person', needsAI: 'acts' }, { id: 'denied', label: 'Denied', needsAI: 'acts' }, { id: 'ambient', label: 'Never ambient', needsAI: 'acts' },
  ];
  const GH = 'github.com/tokio-rs/tokio/issues/6431';
  const showUrl = (ctx, m) => { const i = ctx.shell.address.input(); if (!i || i === document.activeElement) return; if (m.url) ctx.shell.address.setText(m.url); else ctx.shell.address.restoreText(); };
  function render50(ctx, m) {
    const r = ctx.root;
    const s = ctx.state, l = grantOf(ctx), rb = ctx.data.runBrowsers['r-415'];
    const restricted = s === 'restricted';
    const run = restricted ? l.run : 'r-415';
    // The heading is the task, so the tab's title is the task too (the tab follows the page's h1). The frame's title
    // line already reads "Run: <task>", so the band says only what this window is (OA5: "Run" once, not three times).
    const h1 = `<h1 class="sr-only">${esc(runTitle(ctx, run))}</h1>`;
    if (restricted) { // the person's own tab: the frame's access bar is the one bar, and End access there the one way out
      r.innerHTML = `<section class="rl-win rl-mine" aria-label="Your tab, which the Run can use"><h1 class="sr-only">${esc(runTitle(ctx, run))}</h1><div class="rl-watch"></div></section>`;
      const tab = leasedTab(ctx, l);
      r.querySelector('.rl-watch').append(ctx.contentRegion('web-page', tab ? { tabId: tab.id } : { site: 'persona', title: l.tabs[0], url: 'withpersona.com/pricing' }));
      return;
    }
    let line1, line2, buttons = `<button type="button" class="dk-btn" data-act="stop">Stop Run</button><button type="button" class="dk-iconbtn" data-act="menu" aria-label="Run menu" aria-haspopup="menu">${icon('more')}</button>`;
    if (m.stopped) {
      line1 = `${h1}Stopped ${NOW} · the Run was told · its window is closed`;
      line2 = ''; buttons = '';
    } else {
      const life = s === 'lifecycle' ? ' · started 15:02 · browsing now' : '';
      line1 = `${h1}Its own window · nobody signed in · nothing kept${life}`;
      line2 = {
        lifecycle: m.closed ? 'Its window closed. Nothing was kept.' : `<b>Run ${esc(run)} ended 15:11 but its window is still open.</b> <button type="button" class="dk-btn" data-act="close-now">Close it now</button>`,
        denied: `Asked to use your Halden (client) tabs · not allowed without you · the Run was told and will not ask for more. ${m.why ? '<span>A Run never gets a signed-in Profile unless you give it specific tabs for a set time.</span>' : '<button type="button" class="dk-link" data-act="why">Why</button>'}`,
        ambient: 'Your tabs in Studio, Personal and Halden (client) are not reachable from here.',
      }[s] ?? 'You are watching. Your clicks do nothing here.';
    }
    r.innerHTML = `<section class="rl-win" aria-label="Run window">
      <header class="rl-win-head"><div class="rl-line" tabindex="-1">${line1}</div><p class="rl-line rl-line2"><span class="rl-text">${line2}</span><span class="rl-acts">${buttons}</span></p></header>
      <div class="rl-watch" aria-label="The page the Run is on"></div></section>`;
    m.url = !m.stopped && !m.closed ? GH : null; // the address shows the page the Run is on
    if (m.url) r.querySelector('.rl-watch').append(ctx.contentRegion('web-page', { site: rb.site, title: rb.snapshotTitle, url: GH }));
    showUrl(ctx, m);
    r.querySelector('.rl-line')?.focus();
  }
  Dunton.view({
    id: '50-run-context', variant: 'a', name: 'One sentence, one hatch', familiar: 'new', slot: 'page',
    states: S50, quietState: 'disposable', taskState: 'restricted', settings: ['ai.acts'],
    keys: ['Escape', 'Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { stopped: false, closed: false, why: false };
      const draw = () => render50(ctx, m);
      const back = () => { const id = ctx.shell.tabs.activeId(); if (id) ctx.shell.tabs.activate(id); else ctx.back(); };
      const lease = () => { // restricted: the grant's tabs are hatched and marked; End access in the frame's bar ends it
        const l = grantOf(ctx); A.lease = l;
        ctx.shell.status({ leaseShown: true, leaseTabs: l.tabs, leaseEnd: back, runWindow: null });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'stop') { m.stopped = true; ctx.shell.status({ runWindow: null }); draw(); return ctx.announce(`Run stopped. The Run was told and its window is closed.`); }
        if (act === 'close-now') { m.closed = true; ctx.shell.status({ runWindow: null }); draw(); return ctx.announce('The Run’s window is closed.'); }
        if (act === 'why') { m.why = true; return draw(); }
        if (act === 'menu') return ctx.openMenu(runsOffItems(ctx, [{ label: 'Open the Run', act: 'open' }, 'separator']), { at: b, label: 'Run',
          onPick: it => (it.act === 'open' ? ctx.go('17d-run-review', {}) : pickRunsOff(ctx, it)) });
      }, { signal: ctx.signal });
      ctx.settings.on('ai.acts', draw);
      ctx.shell.address.onMove(() => showUrl(ctx, m)); // the frame redraws the address on every chrome render
      return {
        setState(s) {
          Object.assign(m, { stopped: false, closed: false, why: false, url: null });
          if (s === 'restricted') { const l = grantOf(ctx); inSpace(ctx, l.space); const t = leasedTab(ctx, l); if (t) ctx.shell.tabs.select(t.id); lease(); }
          else { // the Run's window sits in its own Project, so its menu names that Project (fix round 2)
            const own = ctx.data.projects.find(p => p.id === ctx.data.runs.find(r => r.id === 'r-415')?.project);
            if (own?.defaultSpace) inSpace(ctx, own.defaultSpace);
            A.lease = null; ctx.shell.status({ leaseShown: false, runWindow: 'r-415' });
          }
          draw();
        },
        update() { if (ctx.state === 'restricted') lease(); draw(); },
        onKey(c) {
          if (c === 'Escape') { back(); return true; }
          if (ctx.state === 'restricted') { endAccess(ctx, grantOf(ctx), { then: back }); return true; }
          ctx.announce('This Run has no access to your tabs.'); return true;
        },
        unmount() { A.lease = null; ctx.shell.address.restoreText(); ctx.shell.status({ leaseShown: false, runWindow: null }); },
      };
    },
  });

  // ── 51 · Access request ─────────────────────────────────────────────────────────────────────────────────────────
  const S51 = [
    { id: 'requested', label: 'Requested · read only', needsAI: 'acts' }, { id: 'sending', label: 'Requested · may send forms', needsAI: 'acts' },
    { id: 'fresh', label: 'Fresh grant required', needsAI: 'acts' }, { id: 'narrowed', label: 'Narrowed', needsAI: 'acts' },
    { id: 'granted', label: 'Granted', needsAI: 'acts' }, { id: 'expiring', label: 'Granted · 30 s left', needsAI: 'acts' },
    { id: 'denied', label: 'Denied', needsAI: 'acts' }, { id: 'expired', label: 'Expired', needsAI: 'acts' }, { id: 'revoked', label: 'Revoked mid-Run', needsAI: 'acts' },
  ];
  const DIALOG51 = new Set(['requested', 'sending', 'fresh', 'narrowed']);
  const MINUTES = [{ value: 10, label: '10 minutes', until: '15:15' }, { value: 30, label: '30 minutes', until: '15:35' }, { value: 'run', label: 'Until this Run ends (at most 2 hours)', until: 'the Run ends' }];
  function render51(ctx, m) {
    const r = ctx.root;
    const s = ctx.state;
    r.dataset.narrow = ctx.windowSize.width <= 1024 ? 'yes' : 'no';
    if (!DIALOG51.has(s)) { // the person's own page, with the band (granted) or the tab's note (denied, expired, revoked)
      r.innerHTML = '<div class="rl-page"></div>';
      const t = leasedTab(ctx, ctx.data.lease);
      r.querySelector('.rl-page').append(ctx.contentRegion('web-page', t ? { tabId: t.id } : { site: 'persona', title: 'Pricing · Persona', url: 'withpersona.com/pricing' }));
      return;
    }
    const l = ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending']; // follows Run access
    const tabs = l.tabs.filter(t => !m.removed.has(t));
    const mins = MINUTES.find(x => x.value === m.minutes);
    const narrowed = s === 'narrowed';
    const howMany = narrowed ? `<button type="button" class="dk-btn rl-pick" data-act="pick-tabs" aria-haspopup="menu" aria-label="Which tabs: ${tabsWord(tabs.length)} of ${l.tabs.length}">${tabsWord(tabs.length)} ${icon('chevron', 14)}</button>` : tabsWord(tabs.length);
    const howLong = narrowed ? `<button type="button" class="dk-btn rl-pick" data-act="pick-time" aria-haspopup="menu" aria-label="How long: ${mins.label}">${esc(mins.label)} ${icon('chevron', 14)}</button>` : mins.label;
    const until = mins.value === 'run' ? 'until the Run ends' : `until ${mins.until}`;
    r.innerHTML = `<div class="rl-dlg" role="dialog" aria-modal="true" aria-labelledby="rl-dlg-h" tabindex="-1">
      <h2 id="rl-dlg-h" class="rl-dlg-h">${hatch()}Run ${esc(l.run)} wants to use ${howMany} of yours for ${howLong}</h2>
      <p class="rl-fact">${content(runTitle(ctx, l.run))} · started by you · Project ${content(ctx.data.projects.find(p => p.id === l.project)?.name ?? '')}</p>
      <p class="rl-fact rl-tabs">${tabs.length ? tabs.map(content).join('<br>') : '<span>No tabs left to allow</span>'}<br>in ${plate(l.space)}</p>
      <p class="rl-fact">${content(l.scope)} · ${esc(until)}, then access ends${s === 'fresh' ? ' · Its earlier access ended 15:35. Nothing carries over.' : ''}</p>
      ${narrowed ? '' : '<p class="rl-fact"><button type="button" class="dk-link" data-act="narrow">Change tabs or time</button></p>'}
      <p class="rl-dlg-acts"><button type="button" class="dk-btn" data-act="deny">Not now ${DuntonKit.kbd('esc')}</button><button type="button" class="dk-btn dk-primary" data-act="allow" ${tabs.length ? '' : 'disabled'}>Allow</button></p>
    </div>`;
    r.querySelector('.rl-dlg').focus();
  }
  Dunton.view({
    id: '51-lease-grant', variant: 'a', name: 'One sentence, one hatch', familiar: 'new',
    slot: { default: 'dialog', granted: 'page', expiring: 'page', denied: 'page', expired: 'page', revoked: 'page' },
    states: S51, quietState: 'requested', taskState: 'requested',
    keys: ['Escape', 'Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { removed: new Set(), minutes: 30 };
      const draw = () => render51(ctx, m);
      const note = (text) => { const t = leasedTab(ctx, ctx.data.lease); if (t) ctx.shell.tabs.note(t.id, text ? { icon: 'info', text } : null); };
      const l = () => ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending'];
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'narrow') return ctx.go('51-lease-grant', { state: 'narrowed' });
        if (act === 'deny') return ctx.go('51-lease-grant', { state: 'denied' });
        if (act === 'allow') {
          const n = l().tabs.length - m.removed.size, mins = MINUTES.find(x => x.value === m.minutes);
          ctx.announce(`Run ${l().run} has access to ${tabsWord(n)} ${mins.value === 'run' ? 'until it ends' : `until ${mins.until}`}.`);
          return ctx.go('51-lease-grant', { state: 'granted' });
        }
        if (act === 'pick-tabs') return ctx.openMenu(() => [{ heading: 'Only the tabs you keep ticked. The Run cannot ask for more.' }, ...l().tabs.map(t => ({ label: t, role: 'menuitemcheckbox', checked: !m.removed.has(t), tab: t }))],
          { at: b, label: 'Which tabs', onPick: it => { if (m.removed.has(it.tab)) m.removed.delete(it.tab); else m.removed.add(it.tab); draw(); return true; } });
        if (act === 'pick-time') return ctx.openMenu([{ heading: 'How long' }, ...MINUTES.map(x => ({ label: x.label, role: 'menuitemradio', checked: m.minutes === x.value, value: x.value }))],
          { at: b, label: 'How long', onPick: it => { m.minutes = it.value; draw(); } });
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { // focus stays inside the dialog
        if (e.key !== 'Tab') return;
        const f = [...ctx.root.querySelectorAll('button:not([disabled])')]; if (!f.length) return;
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          if (s !== 'narrowed') { m.removed = new Set(); m.minutes = 30; }
          inSpace(ctx, ctx.data.lease.space);
          const t = leasedTab(ctx, ctx.data.lease); if (t) ctx.shell.tabs.select(t.id);
          A.left = s === 'expiring' ? '30 s' : null; A.lease = l();
          ctx.shell.status({ leaseShown: s === 'granted' || s === 'expiring', leaseTabs: l().tabs });
          note({ denied: `You said not now. Run ${l().run} was told and will not ask for more.`,
            expired: `Run ${l().run}’s access to your tabs ended at 15:35. Nothing asks for a new grant.`,
            revoked: `Run ${l().run}’s access to your tabs ended at ${NOW}. The Run was told and is stopping.` }[s] ?? null);
          if (s === 'granted') ctx.announce(`Run ${l().run} has access to ${tabsWord(l().tabs.length)} until ${l().expires}.`);
          if (s === 'expiring') ctx.announce(`Run ${l().run}’s access ends in 30 seconds.`);
          draw();
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape') { if (DIALOG51.has(ctx.state)) ctx.go('51-lease-grant', { state: 'denied' }); return true; }
          if (ctx.state === 'granted' || ctx.state === 'expiring') { endAccess(ctx, l()); ctx.go('51-lease-grant', { state: 'revoked' }); return true; }
          ctx.announce('No Run has access to your tabs right now.'); return true;
        },
        unmount() { A.left = null; A.lease = null; note(null); ctx.shell.status({ leaseShown: false, leaseTabs: l().tabs }); },
      };
    },
  });

  // ── 52 · Access you gave Runs ───────────────────────────────────────────────────────────────────────────────────
  const S52 = [
    { id: 'none', label: 'No access given', needsAI: 'acts' }, { id: 'active', label: 'Active access', needsAI: 'acts' }, { id: 'log', label: 'Action log', needsAI: 'acts' },
    { id: 'revoked', label: 'Revoked', needsAI: 'acts' }, { id: 'expired', label: 'Expired', needsAI: 'acts' }, { id: 'multifault', label: 'Multi-fault', needsAI: 'acts' }, { id: 'historical', label: 'Historical', needsAI: 'acts' },
  ];
  const VERBS = { opened: 'Opened', filled: 'Filled a form on', sent: 'Sent a form on', downloaded: 'Downloaded', uploaded: 'Uploaded', held: 'Did not upload', refused: 'Not allowed', stopped: 'Stopped by you' };
  // The kit's one log row (OA4): time · verb · object · outcome, the same in 52 and 53.
  const logRowOf = a => DuntonKit.logRow({ time: a.at, verb: VERBS[a.kind] ?? a.kind, object: a.target,
    outcome: [a.fields ? `${a.fields.length} field${a.fields.length === 1 ? '' : 's'}: ${a.fields.join(', ')}` : '', a.kind === 'refused' ? 'outside the tabs you gave · the Run was told' : '', a.note ?? ''].filter(Boolean).join(' · ') });
  const kitLog = (log, label = 'What this Run did') => `<ol class="dk-log" aria-label="${esc(label)}">${log.map(logRowOf).join('')}</ol>`;
  // A past grant is titled by its task (OA12); the Run's code is a detail. Fixtures without a task name the tabs it had.
  const pastTitle = (ctx, g) => { const t = g.task ?? runOf(ctx, g.run)?.title; return t ? content(t) : g.tabs.map(content).join(', '); };
  const LOUD = new Set(['sent', 'downloaded', 'uploaded', 'held', 'refused', 'stopped']);
  const summary = log => { const n = log.length, sent = log.filter(a => a.kind === 'sent').length, dl = log.filter(a => a.kind === 'downloaded').length;
    return `${n} action${n === 1 ? '' : 's'}, ${sent ? `${sent} sent` : 'nothing sent'}${dl ? `, ${dl} download${dl === 1 ? '' : 's'}` : ''}`; };
  // A target that is one of the grant's tabs jumps to that tab.
  const targetOf = (a, tabs) => (tabs.includes(a.target) ? `<button type="button" class="dk-link" data-act="jump" data-tab="${esc(a.target)}">${content(a.target)}</button>` : content(a.target));
  const actionLine = (a, tabs = []) => `<li class="rl-act ${LOUD.has(a.kind) ? 'rl-loud' : ''}"><time data-text="meta">${esc(a.at)}</time><span class="rl-verb">${esc(VERBS[a.kind] ?? a.kind)}</span><span class="rl-target">${targetOf(a, tabs)}${a.fields ? ` · ${a.fields.length} field${a.fields.length === 1 ? '' : 's'}: ${a.fields.map(content).join(', ')}` : ''}${a.kind === 'refused' ? ' · outside the tabs you gave · the Run was told' : ''}</span></li>`;
  // What a read-and-fill grant could never do does not show under it. An action on a tab outside the grant was blocked,
  // so the log never says the Run opened a tab the grant doesn't name (UX3 F1: one grant, one tab list).
  // A Run is given no file to upload, so an upload waited for the person's yes (opus-control 3.1): the answer on Run
  // review (Dunton.runs) says whether it went; without a yes the file stayed on this Mac.
  const uploadOf = (l, a) => { const said = Dunton.runs.answer(l.run, a.target);
    return said === 'allow' ? { ...a, note: 'it asked first · you said yes' } : { ...a, kind: 'held', fields: null, note: said === 'block' ? 'it asked first · you said no' : 'it asked first · nobody said yes, so it stayed on this Mac' }; };
  const logFor = (ctx, l) => (ctx.data.actionLog[l.run] ?? []).filter(a => l !== ctx.data.accessExamples.readOnly || !['sent', 'downloaded', 'uploaded'].includes(a.kind))
    .map(a => (['opened', 'filled', 'sent'].includes(a.kind) && !l.tabs.includes(a.target) ? { ...a, kind: 'refused' } : a.kind === 'uploaded' ? uploadOf(l, a) : a));
  // 52 on the page template (core/pages.css, API.md "Internal pages"): shield glyph · title, one status sentence that is
  // true now, then Now and Before split by space. Rows are titled by task; the Run's code is in the meta line.
  function render52(ctx, m) {
    const r = ctx.root;
    const s = ctx.state, l = grantOf(ctx), log = logFor(ctx, l);
    const live = (s === 'active' || s === 'log') && !m.ended;
    const endedHow = m.ended ? 'you' : s === 'expired' ? 'time' : s === 'revoked' || s === 'multifault' ? 'you' : null;
    const status = live ? `One Run can use ${tabsWord(l.tabs.length)} until ${esc(l.expires)}. End access is in the bar at the top of every page.`
      : s === 'multifault' ? `Access ended ${NOW}. The Runtime is not answering, so the Run may not know yet.`
      : 'No Run has access to your tabs right now. Runs ask you each time; nothing is remembered.';
    let now = '';
    if (live) { // sends, downloads, uploads and refusals each get their own line; the pages it opened or filled fold away
      const loud = log.filter(a => LOUD.has(a.kind)), quiet = log.filter(a => !LOUD.has(a.kind));
      now = `<section class="dn-page-section" aria-labelledby="rl-now"><h2 id="rl-now">Now</h2>
        <p class="rl-title">${hatch()}${content(runTitle(ctx, l.run))}</p>
        <p class="rl-meta" data-text="meta">${content(l.scope)} ${reach(l)} · since ${esc(l.granted)} · until ${esc(l.expires)} · ${esc(l.left)} left · Run ${esc(l.run)}</p>
        ${loud.length ? kitLog(loud) : ''}
        ${quiet.length ? `<details class="rl-details" ${s === 'log' ? 'open' : ''}><summary>Pages it opened or filled · ${quiet.length}</summary>${kitLog(quiet, 'Pages it opened or filled')}</details>` : ''}</section>`;
    }
    const ENDED = { expired: 'time ran out', 'ended by you': 'you ended it', denied: 'you said not now' };
    const justEnded = endedHow ? `<div class="rl-item"><p class="rl-title">${content(runTitle(ctx, l.run))}</p>
      <p class="rl-meta" data-text="meta">${reach(l)} · since ${esc(l.granted)} · ${endedHow === 'you' ? `you ended it ${NOW} · the Run was told` : 'time ran out 15:35'} · ${esc(summary(log))} · Run ${esc(l.run)}</p>
      <p class="dn-page-actions"><button type="button" class="dk-btn dk-quiet" data-act="open-run">Open the Run</button></p></div>` : '';
    const past = s === 'none' && !m.ended ? ctx.data.pastGrants.slice(0, 2) : s === 'historical' ? ctx.data.pastGrants : ctx.data.pastGrants.slice(0, 3);
    const before = past.map(g => `<div class="rl-item"><p class="rl-title">${pastTitle(ctx, g)}</p>
      <p class="rl-meta" data-text="meta">${content(g.scope)} · ${tabsWord(g.tabs.length)} in ${plate(g.space)} · ${esc(g.from)} → ${esc(g.until.replace(/^.*· /, ''))} · ${esc(ENDED[g.ended] ?? g.ended)} · Run ${esc(g.run)}</p></div>`).join('');
    const acts = ctx.settings.explain('ai.acts');
    r.innerHTML = `<div class="dn-page"><div class="dn-page-body">
      <header class="dn-page-title">${icon('shield', 20)}<h1 tabindex="-1">Access you gave Runs</h1></header>
      <p class="dn-page-status">${status}</p>
      ${now}
      <section class="dn-page-section" aria-labelledby="rl-before"><h2 id="rl-before">Before</h2>${justEnded}${before || '<p class="rl-meta">No Run has used your tabs yet.</p>'}</section>
      <section class="dn-page-section" aria-labelledby="rl-runs"><h2 id="rl-runs">Runs</h2>
        <p class="rl-meta" data-text="meta" data-setting-entry="ai.acts">Kept on this Mac only · Runs: ${esc(acts.text)}</p>
        <p class="dn-page-actions"><button type="button" class="dk-btn" data-act="menu" aria-haspopup="menu">Turn off Runs ${icon('chevron', 14)}</button><button type="button" class="dk-btn dk-quiet" data-act="settings" data-setting-entry="ai.acts">Runs in Settings</button></p></section>
    </div></div>`;
  }
  Dunton.view({
    id: '52-lease-audit', variant: 'a', name: 'One sentence, one hatch', familiar: 'new', slot: 'page',
    states: S52, quietState: 'none', taskState: 'active', settings: ['ai.acts'],
    keys: ['Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { ended: false };
      const draw = () => render52(ctx, m);
      const live = () => (ctx.state === 'active' || ctx.state === 'log') && !m.ended;
      // End access is the frame's bar button (one End access); it lands here through leaseEnd.
      const ended = () => { m.ended = true; A.lease = null; draw(); ctx.root.querySelector('h1')?.focus(); };
      const lease = () => { const l = grantOf(ctx); A.lease = live() ? l : null;
        ctx.shell.status({ leaseShown: live(), leaseTabs: l.tabs, leaseEnd: ended, runtimeProblem: ctx.state === 'multifault' ? 'Runtime not answering' : null }); };
      const end = () => { if (!live()) return; endAccess(ctx, grantOf(ctx), { then: ended }); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'jump') return jumpTo(ctx, b.dataset.tab);
        if (act === 'open-run') return ctx.go('17d-run-review', {});
        if (act === 'settings') return ctx.openSettings({ setting: 'ai.acts' });
        if (act === 'menu') return ctx.openMenu(runsOffItems(ctx), { at: b, label: 'Runs', onPick: it => pickRunsOff(ctx, it) });
      }, { signal: ctx.signal });
      ctx.settings.on('ai.acts', draw);
      return {
        setState() {
          m.ended = false;
          inSpace(ctx, grantOf(ctx).space);
          lease();
          draw();
          ctx.root.querySelector('h1')?.focus();
        },
        update() { if (live()) lease(); draw(); },
        onKey() { if (live()) end(); else ctx.announce('No Run has access to your tabs right now.'); return true; },
        unmount() { A.lease = null; ctx.shell.status({ leaseShown: false, runtimeProblem: null }); },
      };
    },
  });

  // ── 53 · Run activity ───────────────────────────────────────────────────────────────────────────────────────────
  const S53 = [
    { id: 'navigate', label: 'Navigate', needsAI: 'acts' }, { id: 'fill', label: 'Form fill', needsAI: 'acts' }, { id: 'submit', label: 'Submit', needsAI: 'acts' },
    { id: 'download', label: 'Download', needsAI: 'acts' }, { id: 'upload', label: 'Upload', needsAI: 'acts' }, { id: 'refused', label: 'Refused', needsAI: 'acts' }, { id: 'interrupted', label: 'Interrupted', needsAI: 'acts' },
  ];
  // How much of the fixture log each state shows, and which consequential action is still pending.
  const UPTO = { navigate: 2, fill: 3, submit: 3, download: 4, upload: 5, refused: 7, interrupted: 3 };
  const PENDING = { submit: 3, upload: 5 }; // index of the action that waits 3 s with Stop
  function render53(ctx, m) {
    const r = ctx.root;
    const s = ctx.state, l = ctx.data.accessExamples.withSending, all = ctx.data.actionLog[l.run] ?? [];
    const lines = all.slice(0, UPTO[s]).map(a => actionLine(a, l.tabs));
    const p = PENDING[s] !== undefined ? all[PENDING[s]] : null;
    if (p && m.stopped) lines.push(actionLine({ at: NOW, kind: 'stopped', target: p.target, fields: null }).replace('</span></li>', ` before it ${p.kind === 'sent' ? 'sent · the form is filled, not sent' : 'uploaded · nothing left your Mac'}</span></li>`));
    else if (p && m.tick > 0) lines.push(`<li class="rl-act rl-loud rl-pending"><time data-text="meta">${esc(NOW)}</time><span class="rl-verb">${p.kind === 'sent' ? 'Sending the form on' : 'Uploading'}</span><span class="rl-target">${p.kind === 'uploaded' ? `${content(p.target)} from ~/Downloads to ${content(all[0].target)}` : content(p.target)} · in ${m.tick} s</span><button type="button" class="dk-btn rl-stop" data-act="stop">Stop</button></li>`);
    else if (p) lines.push(actionLine(p, l.tabs).replace('</li>', '<button type="button" class="dk-btn dk-quiet" data-act="open">Open</button></li>'));
    if (s === 'interrupted') lines.push(actionLine({ at: NOW, kind: 'stopped', target: all[3].target }, l.tabs).replace('</span></li>', ' before it sent · the form is filled, not sent</span></li>'));
    if (s === 'download') lines.push(actionLine(all[4]).replace('</li>', '<button type="button" class="dk-btn dk-quiet" data-act="open">Open</button></li>'));
    r.innerHTML = `<section class="rl-panel" aria-label="Run activity" data-f6-region>
      <header class="rl-panel-head"><p class="rl-line"><b>Run ${esc(l.run)}</b> · ${content(runTitle(ctx, l.run))}<button type="button" class="dk-btn rl-end" data-act="end">End access</button></p>
      <p class="rl-line rl-line2">${hatch()}${tabsWord(l.tabs.length)} in ${plate(l.space)} · ${content(l.scope)} · until ${esc(l.expires)}</p></header>
      <ul class="rl-log rl-feed" aria-live="polite">${lines.join('')}</ul></section>`;
    const feed = r.querySelector('.rl-feed'); feed.scrollTop = feed.scrollHeight;
  }
  Dunton.view({
    id: '53-brokered-actions', variant: 'a', name: 'One sentence, one hatch', familiar: 'new', slot: 'side-panel',
    states: S53, quietState: 'navigate', taskState: 'submit',
    keys: ['Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { tick: 0, stopped: false, timer: null };
      const draw = () => render53(ctx, m);
      const stopTimer = () => { if (m.timer) clearInterval(m.timer); m.timer = null; };
      const l = () => ctx.data.accessExamples.withSending;
      // The grant is the frame's: its tabs are marked, End access in the bar stops the clock, and during a hold
      // the stop sits in the bar too, so it works from any tab (API.md § 12).
      const stopSend = () => { if (m.tick <= 0 || m.stopped) return; m.stopped = true; stopTimer(); lease(); draw(); ctx.announce('Stopped. Access continues.'); };
      const lease = () => {
        const p = m.tick > 0 && !m.stopped ? ctx.data.actionLog[l().run][PENDING[ctx.state]] : null;
        ctx.shell.status({ leaseShown: true, leaseTabs: l().tabs, leaseEnd: () => { const held = m.tick > 0 && !m.stopped; stopTimer(); if (held) { m.stopped = true; draw(); } },
          leaseStop: p ? { label: p.kind === 'sent' ? 'Don’t send' : 'Don’t upload', run: stopSend } : null });
      };
      const startHold = () => { // the 3 s hold before a consequential action, counted in words (no bar, no animation)
        stopTimer(); m.tick = 3; m.stopped = false;
        const p = ctx.data.actionLog[l().run][PENDING[ctx.state]];
        ctx.announce(`Run ${l().run} is about to ${p.kind === 'sent' ? 'send a form' : 'upload a file'} on ${p.target} in 3 seconds. Stop is available.`);
        lease();
        m.timer = setInterval(() => { if (m.stopped) return stopTimer(); m.tick -= 1; if (m.tick <= 0) { stopTimer(); lease(); ctx.announce(p.kind === 'sent' ? 'Form sent.' : 'File uploaded.'); } draw(); }, 1500);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const act = b.dataset.act;
        if (act === 'end') { stopTimer(); return endAccess(ctx, l(), { then: () => ctx.go('52-lease-audit', { state: 'revoked' }) }); }
        if (act === 'stop') return stopSend();
        if (act === 'jump') return jumpTo(ctx, b.dataset.tab);
        if (act === 'open') { const t = leasedTab(ctx, l()); if (t) ctx.shell.tabs.activate(t.id); return; }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { if (e.key === ' ' && m.tick > 0 && !m.stopped && ctx.root.contains(document.activeElement)) { e.preventDefault(); stopSend(); } }, { signal: ctx.signal });
      return {
        setState(s) {
          stopTimer(); m.tick = 0; m.stopped = false;
          inSpace(ctx, l().space);
          const t = leasedTab(ctx, l()); if (t) ctx.shell.tabs.select(t.id);
          A.lease = l(); lease();
          if (PENDING[s] !== undefined) startHold();
          draw();
        },
        update: draw,
        onKey() { stopTimer(); endAccess(ctx, l(), { then: () => ctx.go('52-lease-audit', { state: 'revoked' }) }); return true; },
        unmount() { stopTimer(); A.lease = null; ctx.shell.status({ leaseShown: false }); },
      };
    },
  });

  // One command for the page, named as its title (OA1). Gone while Runs is off.
  Dunton.command({ id: 'fable:see-runs-access', label: 'Access you gave Runs', aiFeature: 'runs',
    need: ['what can Runs use', 'access I gave Runs', 'end a Run’s access', 'what did the Run do', 'which tabs can a Run use'],
    run: ctx => ctx.go('52-lease-audit', { state: 'active' }) });
})();
