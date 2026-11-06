// 17 Project workbench · E One at a time (Opus), ported to the one prototype. Round 1: 17-workbench/e-one-at-a-time.html.
// UX build 8 (founder 2026-11-04, answer 6): the drawer is gone. ⌘J and the Project button open the one Project page
// (03-home.d `project`), whose Runs part holds what the drawer's Needs you and Changed segments held. What stays here is
// the work those rows open, one thing at a time over the page: review a Run, decide, what the Project knows, the save
// sheet, and the problem states. Back, Done and Escape return to the Project page; the sheet's Cancel returns to the page.
// The view is not a tab (tab: 'current', OP11): the web tab stays selected and keeps its address. In a space with no
// Project there is nothing here (UX build 4: the place decides). Saving a page ends in the frame's toast with Undo (T3).
(() => {
  const W = OpusWB, { esc, icon } = DuntonKit;
  const STATES = [
    { id: 'decide', label: 'Decide the vendor' }, { id: 'review', label: 'Review one at a time', needsAI: 'acts' },
    { id: 'knowledge', label: 'Project Knowledge by kind' }, { id: 'capture', label: 'Explicit current-View capture' },
    { id: 'picker', label: 'Exact View picker' }, { id: 'saved', label: 'Kept · receipt' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'run-failed', label: 'A Run stopped', needsAI: 'acts' },
    { id: 'provider-down', label: 'A provider is not answering', needsAI: 'answers' }, { id: 'no-project', label: 'No active Project' },
  ];
  const OVERLAY = ['capture', 'picker'];
  const S = W.session();

  // The chats kept in this Project, readable while their provider is down (chats replace Threads, founder 11-04 answer 2).
  const chats = ctx => `<ul class="ow-e-chats" data-ai-feature="threads">${ctx.data.threads.filter(t => t.project === 'halden').map(t => `<li><span><span data-heft="content">${esc(t.title)}</span><small data-text="meta">${esc(ctx.data.sites[t.provider].name)} · ${t.messages} messages · ${esc(t.last)}</small></span><button type="button" class="dk-btn dk-quiet" data-act="open-thread" data-thread="${esc(t.title)}">Open</button></li>`).join('')}</ul>`;
  // One thing over the page: its back link to the Project page, then the work. A state whose feature is off shows the decision.
  function over(ctx, M, st) {
    const p = W.proj(ctx), runs = W.on(ctx, 'runs');
    const inner = st === 'review' && runs ? `<div data-ai-feature="runs">${W.reviewHTML(ctx, M)}</div>`
      : st === 'knowledge' ? W.knowledgeHTML(ctx, M)
      : st === 'run-failed' && runs ? W.status('runfail')
      : st === 'provider-down' && W.on(ctx, 'provider') && W.on(ctx, 'threads') ? `${W.status('provider')}${chats(ctx)}`
      : st === 'runtime-down' ? W.status('runtime')
      : W.decideHTML(ctx, M);
    return `<nav class="ow-crumb" aria-label="Back"><button type="button" class="dk-link" data-act="home">${icon('back', 14)}<span data-heft="content">${esc(p.name)}</span></button></nav><div class="ow-e-scroll">${inner}</div>`;
  }

  // The page region is issued once per tab and never touched; only the work over it redraws.
  let regionTab = null;
  function render(ctx) {
    const M = S.M, st = ctx.state;
    if (OVERLAY.includes(st)) {
      regionTab = null;
      ctx.root.innerHTML = `<section class="ow-pop" aria-label="Save to Project">${W.captureHTML(ctx, M, st === 'picker' ? 'pick' : 'one')}</section>`;
      return W.place(ctx);
    }
    let shell = ctx.root.querySelector('.ow-e');
    const t = W.pageTab(ctx);
    if (!shell || (t?.id ?? null) !== regionTab) {
      ctx.root.innerHTML = '<div class="ow ow-e"><section class="ow-e-over" aria-label="Project work"></section><div class="ow-e-page"></div></div>';
      shell = ctx.root.querySelector('.ow-e');
      regionTab = t?.id ?? null;
      if (t) shell.querySelector('.ow-e-page').append(ctx.contentRegion('web-page', { tabId: t.id }));
    }
    // The page alone: no Project here, or the save is done (its receipt is the toast).
    const pageOnly = !ctx.project || st === 'saved' || st === 'no-project';
    shell.dataset.up = pageOnly ? 'none' : 'page';
    shell.querySelector('.ow-e-over').innerHTML = pageOnly ? '' : over(ctx, M, st);
    W.focusKind(ctx, M);
    syncStatus(ctx);
  }
  // The frame's status: the runtime problem, and the title line's quiet "1 decision" while the vendor decision still
  // waits (R-ux2-P4-1). It opens the state where that decision is. Sent only when it changes.
  let statusKey = null;
  function syncStatus(ctx) {
    const waiting = !!ctx.project && ctx.state !== 'no-project' && !S.M.decided;
    const st = { runtimeProblem: ctx.state === 'runtime-down' ? 'Runtime not answering' : null, projectWaiting: waiting ? { words: '1 decision', view: '17-workbench', state: 'decide' } : null };
    const key = JSON.stringify(st);
    if (key !== statusKey) { statusKey = key; ctx.shell.status(st); }
  }

  Dunton.view({
    id: '17-workbench', variant: 'e', name: 'One at a time', familiar: 'new',
    slot: { default: 'page', capture: 'overlay', picker: 'overlay' }, tab: 'current',
    states: STATES, quietState: 'decide', taskState: 'review',
    settings: ['ai.project'], keys: W.KEYS,
    mount(ctx) {
      regionTab = null; statusKey = null;
      const draw = () => render(ctx);
      // Home is the Project page: its Runs part when Runs are on (where Review and Decide live), else the page itself.
      const exits = { home: () => ctx.go('03-home', { state: W.on(ctx, 'runs') ? 'part-runs' : 'project' }), cancel: () => W.backToPage(ctx) };
      const { verb, acts } = W.bind(ctx, S, { draw, states: { home: null, review: 'review', picker: 'picker' }, mode: () => (ctx.state === 'picker' ? 'pick' : 'one'), exits });
      for (const id of ['ai.project', 'ai.space']) ctx.settings.on(id, draw);
      ctx.shell.address.onMove(() => W.place(ctx)); // a sheet: the frame keeps it placed; this only re-asks after a redraw
      return {
        setState(s) {
          S.enter();
          if (s === 'no-project') ctx.shell.spaces.activate('studio-general');
          else if (ctx.project?.id !== 'halden') ctx.shell.spaces.activate('studio-halden');
          draw(); // draw also sends the frame its status
          // Saved: the receipt is the toast. keep() already showed it when the person saved from the sheet.
          if (s === 'saved' && !S.M.toasted && ctx.project) { const t = W.pageTab(ctx); if (t) ctx.toast(W.savedText(ctx, [t]), { undo: () => ctx.toast('Taken out of the Project again. Nothing else changed.') }); }
          S.M.toasted = false;
        },
        update: draw,
        onKey(c, e) {
          if (c === 'Escape' && (ctx.state === 'saved' || ctx.state === 'no-project')) return false; // the page alone: Escape is the page's
          return W.keys(ctx, S, c, e, { states: { home: null }, reviewState: 'review', overlay: OVERLAY, verb, acts });
        },
        unmount() { statusKey = null; ctx.shell.status({ runtimeProblem: null, projectWaiting: null }); },
      };
    },
  });
})();
