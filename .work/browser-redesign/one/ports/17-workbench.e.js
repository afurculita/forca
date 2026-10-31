// 17 Project workbench · E One at a time (Opus), ported to the one prototype. Round 1: 17-workbench/e-one-at-a-time.html.
// The page stays where it is (the core's web-page region) and a drawer rises from its bottom edge. The drawer shows one
// thing at a time: one segment (Needs you, Changed, Known, Threads), one card in it, one review item. At rest it is a
// single line. The drawer has the slot's own ground and a hairline on top, so it is a surface, not a box.
// Wave 1: the frame owns tabs and address; fake toasts became routes (17d source picker and Run setup, 17e health,
// Project activity); with Minimal level or a feature off, its segment and cards are gone. Fix round: "AI in this Project"
// is in the frame's one Project menu, so the drawer draws no second one.
(() => {
  const W = OpusWB, { esc, icon, kbd } = DuntonKit;
  const STATES = [
    { id: 'rest', label: 'At rest · one line over the page' }, { id: 'open', label: 'Drawer up · one thing at a time' }, { id: 'bank', label: 'Drawer up · in the Bank review space' },
    { id: 'review', label: 'Review one at a time', needsAI: 'acts' }, { id: 'decide', label: 'Decide the vendor' },
    { id: 'knowledge', label: 'Project Knowledge by kind' }, { id: 'capture', label: 'Explicit current-View capture' },
    { id: 'picker', label: 'Exact View picker' }, { id: 'saved', label: 'Kept · receipt' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'run-failed', label: 'A Run stopped', needsAI: 'acts' },
    { id: 'provider-down', label: 'A provider is not answering', needsAI: 'answers' }, { id: 'no-project', label: 'No active Project' },
  ];
  const OVERLAY = ['capture', 'picker', 'saved'];
  const UP = ['open', 'bank', 'runtime-down', 'run-failed', 'provider-down'];
  const S = W.session();

  // Fix round: no Known segment (reviewers could not say known what); Knowledge opens from ⌘K Find.
  const segments = ctx => [['needs', 'Needs you'], ['changed', 'Changed'], ...(W.on(ctx, 'threads') ? [['threads', 'Threads']] : [])];
  const card = (kind, body, acts = '', feature) => `<article class="ow-e-card"${feature ? ` data-ai-feature="${feature}"` : ''}><p class="ow-kind" data-text="meta">${esc(kind)}</p>${body}${acts ? `<p class="ow-acts">${acts}</p>` : ''}</article>`;
  function cards(ctx, M, st) {
    const runs = W.on(ctx, 'runs'), p = W.proj(ctx), off = st === 'runtime-down' ? 'disabled' : '';
    if (M.seg === 'needs') {
      const out = [];
      if (runs) out.push(st === 'run-failed' ? W.status('runfail')
        : card('Run r-412 finished at 13:47', '<h3>3 findings and 1 proposal wait for your review</h3><p data-text="meta">About 2 minutes · nothing is written until you save</p>', `<button type="button" class="dk-btn dk-primary" data-act="review" ${off}>Review</button>${kbd('↵')}${W.evButton('run')}`, 'runs'));
      const first = !runs || st === 'run-failed';
      out.push(card('Needs a decision', `<h3><span data-heft="content">${esc(p.why)}</span></h3><p data-text="meta">Needed by Friday · Andrei P. asked at 14:58</p>`, `<button type="button" class="dk-btn ${first ? 'dk-primary' : ''}" data-act="decide" ${off}>Decide</button>${W.evButton('decision')}`));
      return out;
    }
    if (M.seg === 'changed') return ctx.data.events.filter(e => e.project === 'halden' && e.at > '13:20' && (runs || !/^Run /.test(e.what))).reverse().map(e => {
      const run = /^Run /.test(e.what);
      const act = /finished/.test(e.what) ? `<button type="button" class="dk-btn" data-act="review">Review</button>` : /^Andrei/.test(e.what) ? '<button type="button" class="dk-btn" data-act="open-squad">Open #halden-squad</button>' : run ? W.evButton('run') : '';
      return card(`At ${e.at}`, `<h3><span data-heft="content">${esc(e.what)}</span></h3>`, act, run ? 'runs' : null);
    });
    const threads = ctx.data.threads.filter(t => t.project === 'halden').map(t => card(`${ctx.data.sites[t.provider].name} · ${t.messages} messages · ${t.last}`, `<h3><span data-heft="content">${esc(t.title)}</span></h3>`, `<button type="button" class="dk-btn" data-act="open-thread" data-thread="${esc(t.title)}">Open</button>`, 'threads'));
    return st === 'provider-down' && W.on(ctx, 'provider') ? [W.status('provider'), ...threads] : threads;
  }

  function drawer(ctx, M, st) {
    const p = W.proj(ctx), runs = W.on(ctx, 'runs');
    const name = `<span data-heft="content">${esc(p.name)}</span>`;
    if (st === 'rest') return `<div class="ow-e-line">${icon(p.glyph, 16)}<h1 class="ow-e-name">${name}</h1><span class="ow-e-sum">${runs ? '<span data-ai-feature="runs">A Run result and 1 decision wait for you.</span>' : '1 decision waits for you.'}</span><button type="button" class="dk-btn" data-act="raise">Open</button>${kbd('⌘J')}</div>`; // the h1 names the tab
    if (st === 'no-project') return W.noProjectHTML(ctx);
    if (!UP.includes(st)) {
      const inner = st === 'review' && runs ? `<div data-ai-feature="runs">${W.reviewHTML(ctx, M)}</div>` : st === 'decide' ? W.decideHTML(ctx, M) : st === 'knowledge' ? W.knowledgeHTML(ctx, M) : '';
      if (inner) return `<nav class="ow-crumb" aria-label="Back"><button type="button" class="dk-link" data-act="home">${icon('back', 14)}${name}</button></nav><div class="ow-e-scroll">${inner}</div>`;
    }
    const segs = segments(ctx);
    if (!segs.some(s => s[0] === M.seg)) M.seg = 'needs';
    const list = cards(ctx, M, st), i = Math.min(M.ci, list.length - 1);
    M.ci = i;
    const pager = list.length > 1 ? `<p class="ow-pager"><button type="button" class="dk-iconbtn" data-act="ci" data-d="-1" aria-label="Previous">${icon('back', 15)}</button><span data-text="meta">${i + 1} of ${list.length}</span><button type="button" class="dk-iconbtn" data-act="ci" data-d="1" aria-label="Next">${icon('forward', 15)}</button></p>` : '';
    return `<header class="ow-e-head"><h1 tabindex="-1">${icon(p.glyph, 18)}${name}</h1><button type="button" class="dk-iconbtn" data-act="lower" aria-label="Lower the drawer">${icon('chevron')}</button></header>
      <div class="ow-e-segs" role="tablist" aria-label="One thing at a time">${segs.map(([id, l]) => `<button type="button" role="tab" aria-selected="${id === M.seg}" tabindex="${id === M.seg ? 0 : -1}" data-seg="${id}"${id === 'threads' ? ' data-ai-feature="threads"' : ''}>${l}</button>`).join('')}</div>
      ${st === 'runtime-down' ? W.status('runtime') : ''}
      <div class="ow-e-one" role="tabpanel">${list[i] ?? '<p>Nothing here right now.</p>'}${pager}</div>
      ${W.on(ctx, 'threads') || W.on(ctx, 'runs') ? W.composer(ctx, st) : ''}`; // no Find box: the address already finds in the Project (⌘K)
  }

  // The page region is issued once per tab and never touched; only the drawer redraws.
  let regionTab = null;
  function render(ctx) {
    const M = S.M, st = ctx.state;
    if (OVERLAY.includes(st)) {
      regionTab = null;
      const inner = st === 'saved' ? W.receipt(W.savedReceipt(ctx, M), W.doneActs) : W.captureHTML(ctx, M, st === 'picker' ? 'pick' : 'one');
      ctx.root.innerHTML = `<section class="ow-pop ${st === 'saved' ? 'ow-pop-receipt' : ''}" aria-label="Keep in Project">${inner}</section>`;
      return W.place(ctx);
    }
    let shell = ctx.root.querySelector('.ow-e');
    const t = W.pageTab(ctx);
    if (!shell || (t?.id ?? null) !== regionTab) {
      ctx.root.innerHTML = '<div class="ow ow-e"><section class="ow-e-drawer" aria-label="Project drawer"></section><div class="ow-e-page"></div></div>';
      shell = ctx.root.querySelector('.ow-e');
      regionTab = t?.id ?? null;
      if (t) shell.querySelector('.ow-e-page').append(ctx.contentRegion('web-page', { tabId: t.id }));
    }
    shell.dataset.up = st === 'rest' ? 'line' : UP.includes(st) ? 'up' : 'tall';
    shell.querySelector('.ow-e-drawer').innerHTML = drawer(ctx, M, st);
    W.focusKind(ctx, M);
  }

  Dunton.view({
    id: '17-workbench', variant: 'e', name: 'One at a time', familiar: 'new',
    slot: { default: 'page', capture: 'overlay', picker: 'overlay', saved: 'overlay' },
    states: STATES, quietState: 'rest', taskState: 'open',
    settings: ['ai.project', 'ai.space'], keys: W.KEYS, summonKeys: ['Meta+J'], summonState: 'open',
    mount(ctx) {
      regionTab = null;
      const draw = () => render(ctx);
      const M = S.M;
      const { verb, acts } = W.bind(ctx, S, {
        draw, states: { home: 'open', review: 'review', picker: 'picker' }, mode: () => (ctx.state === 'picker' ? 'pick' : 'one'),
        extra: (act, el) => {
          if (act === 'raise') { S.go(ctx, 'open'); return true; }
          if (act === 'lower') { S.go(ctx, 'rest'); return true; }
          if (act === 'ci') { M.ci += +el.dataset.d; const n = cards(ctx, M, ctx.state).length; M.ci = (M.ci + n) % n; draw(); return true; }
          return false;
        },
      });
      W.bindComposer(ctx, S, { health: () => ctx.state });
      const seg = id => { M.seg = id; M.ci = 0; draw(); ctx.root.querySelector(`[data-seg="${id}"]`)?.focus(); };
      ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-seg]'); if (b) seg(b.dataset.seg); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const b = e.target.closest('[data-seg]'); if (!b || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        const ids = segments(ctx).map(s => s[0]), i = ids.indexOf(b.dataset.seg);
        e.preventDefault();
        seg(ids[e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]);
      }, { signal: ctx.signal });
      for (const id of ['ai.project', 'ai.space']) ctx.settings.on(id, draw);
      ctx.shell.address.onMove(() => W.place(ctx));
      return {
        setState(s) {
          S.enter();
          if (s === 'provider-down' && W.on(ctx, 'threads')) { M.seg = 'threads'; M.ci = 0; }
          if (s === 'run-failed') { M.seg = 'needs'; M.ci = 0; }
          if (s === 'no-project') ctx.shell.spaces.activate('studio-general');
          else if (s === 'bank') ctx.shell.spaces.activate('studio-halden-review'); // the Halden Project's other space, where the bank work is
          else if (ctx.project?.id !== 'halden') ctx.shell.spaces.activate('studio-halden');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c, e) {
          if (c === 'Escape' && UP.includes(ctx.state)) { S.go(ctx, 'rest'); return true; }
          if (c === 'Escape' && ctx.state === 'rest') return false;
          if (c === 'Enter' && UP.includes(ctx.state) && (document.activeElement === document.body || document.activeElement === ctx.root.querySelector('h1'))) {
            if (W.on(ctx, 'runs') && ctx.state !== 'run-failed') acts.review(); else acts.decide();
            return true;
          }
          return W.keys(ctx, S, c, e, { states: { home: 'open' }, reviewState: 'review', overlay: OVERLAY, verb, acts });
        },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
