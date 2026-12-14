// 17 Project workbench · D Letter (Opus), ported to the one prototype. Round 1: 17-workbench/d-letter.html.
// Synthesis §4 (17-D): the letter is at most 90 words (a sentence, two steps, one Review button); the legend went to
// Help; labelled Evidence sits beside each consequential claim; Knowledge by kind is its own state; Decide has one
// accent; Project ⋯ → "AI in this Project"; Add sources and Set up a Run route to 17d's source picker and Run setup;
// review is E's one at a time. ⌘J lifts the page and puts the letter in its place; leaving gives the page back.
(() => {
  const W = OpusWB, { esc, icon, kbd, fav } = DuntonKit;
  const STATES = [
    { id: 'letter', label: 'Bound Project · the letter (re-entry)' }, { id: 'review', label: 'Review one at a time', needsAI: 'acts' },
    { id: 'decide', label: 'Decide the vendor' }, { id: 'knowledge', label: 'Project Knowledge by kind' },
    { id: 'capture', label: 'Explicit current-View capture' }, { id: 'picker', label: 'Exact View picker' }, { id: 'saved', label: 'Kept · receipt' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'run-failed', label: 'A Run stopped', needsAI: 'acts' },
    { id: 'provider-down', label: 'A provider is not answering', needsAI: 'answers' }, { id: 'no-project', label: 'No active Project' },
  ];
  const OVERLAY = ['capture', 'picker', 'saved'];
  const S = W.session();

  // The sentence: what changed since you left, with its Evidence one step away.
  function lead(ctx, state) {
    if (state === 'runtime-down') return W.status('runtime');
    if (W.on(ctx, 'runs')) return state === 'run-failed'
      ? `<p class="ow-lead" data-ai-feature="runs">Since you left at 13:20, Run r-412 stopped before it finished. ${W.evButton('runfail')}</p>`
      : `<p class="ow-lead" data-ai-feature="runs">Since you left at 13:20, Run r-412 finished. One decision still needs you. ${W.evButton('run')}</p>`;
    return `<p class="ow-lead">Since you left at 13:20, Andrei P. asked for the vendor decision by Friday. ${W.evButton('squad')}</p>`;
  }
  // Two steps at most. Only the first carries the one primary button.
  function steps(ctx, state) {
    const runs = W.on(ctx, 'runs'), p = W.proj(ctx), off = state === 'runtime-down' ? 'disabled' : '';
    const out = [];
    if (runs && state === 'run-failed') out.push(`<li data-ai-feature="runs">${W.status('runfail')}</li>`);
    else if (runs) out.push(`<li data-ai-feature="runs"><span class="ow-n" aria-hidden="true">1</span><span class="ow-what"><b>Review what Run r-412 found</b><small data-text="meta">3 findings and 1 proposal · about 2 minutes</small></span><span class="ow-do"><button type="button" class="dk-btn dk-primary" data-act="review" ${off}>Review</button>${kbd('↵')}</span></li>`);
    const first = !out.length || state === 'run-failed';
    out.push(`<li><span class="ow-n" aria-hidden="true">${runs ? 2 : 1}</span><span class="ow-what"><b data-heft="content">${esc(p.why)}</b><small data-text="meta">Needed by Friday</small></span><span class="ow-do">${W.evButton('decision')}<button type="button" class="dk-btn ${first ? 'dk-primary' : 'dk-quiet'}" data-act="decide" ${off}>Decide</button>${first ? kbd('↵') : ''}</span></li>`);
    return `<ol class="ow-steps">${out.join('')}</ol>`;
  }
  function letter(ctx, M, state) {
    const p = W.proj(ctx), t = W.pageTab(ctx), n = W.knowledge(ctx, M).length;
    const provider = state === 'provider-down' && W.on(ctx, 'threads') && W.on(ctx, 'provider') ? W.status('provider') : '';
    const back = t ? `<p class="ow-return">${fav(t.site)}<span data-heft="content">${esc(t.title)}</span><button type="button" class="dk-link" data-act="page">Back to the page</button>${ctx.summoned ? kbd('esc') : ''}<button type="button" class="dk-link" data-act="keep-open">Keep it in the Project</button>${kbd('⌘⇧S')}</p>` : '';
    return `<header class="ow-head"><h1 tabindex="-1">${icon(p.glyph, 22)}<span data-heft="content">${esc(p.name)}</span></h1>${W.projectMenuButton(ctx)}</header>
      ${lead(ctx, state)}${steps(ctx, state)}${provider}
      <p class="ow-know">This Project knows ${n} things from ${p.counts.sources} sources. <button type="button" class="dk-link" data-act="kinds">Browse by kind</button>${W.on(ctx, 'runs') ? ' · <button type="button" class="dk-link" data-act="add-sources" data-ai-feature="runs">Add sources</button>' : ''}</p>
      ${W.composer(ctx, state)}${back}`;
  }
  const crumb = ctx => `<nav class="ow-crumb" aria-label="Back"><button type="button" class="dk-link" data-act="home">${icon('back', 14)}<span data-heft="content">${esc(W.proj(ctx).name)}</span></button></nav>`;

  function render(ctx) {
    const M = S.M, st = ctx.state;
    if (OVERLAY.includes(st)) {
      const inner = st === 'saved' ? W.receipt(W.savedReceipt(ctx, M), W.doneActs) : W.captureHTML(ctx, M, st === 'picker' ? 'pick' : 'one');
      ctx.root.innerHTML = `<section class="ow-pop ${st === 'saved' ? 'ow-pop-receipt' : ''}" aria-label="Keep in Project">${inner}</section>`;
      return W.place(ctx);
    }
    let body;
    if (st === 'no-project') body = W.noProjectHTML(ctx);
    else if (st === 'review' && W.on(ctx, 'runs')) body = `${crumb(ctx)}<div data-ai-feature="runs">${W.reviewHTML(ctx, M)}</div>`;
    else if (st === 'decide') body = `${crumb(ctx)}${W.decideHTML(ctx, M)}`;
    else if (st === 'knowledge') body = `${crumb(ctx)}${W.knowledgeHTML(ctx, M)}`;
    else body = letter(ctx, M, st);
    ctx.root.innerHTML = `<div class="ow ow-d"><div class="ow-col">${body}</div></div>`;
    W.focusKind(ctx, M);
  }

  Dunton.view({
    id: '17-workbench', variant: 'd', name: 'Letter', familiar: 'new',
    slot: { default: 'page', capture: 'overlay', picker: 'overlay', saved: 'overlay' },
    states: STATES, quietState: 'letter', taskState: 'review',
    settings: ['ai.project'], keys: W.KEYS, summonKeys: ['Meta+J'], summonState: 'letter',
    mount(ctx) {
      const draw = () => render(ctx);
      const health = () => ctx.state;
      const { verb, acts } = W.bind(ctx, S, { draw, states: { home: 'letter', review: 'review', picker: 'picker' }, mode: () => (ctx.state === 'picker' ? 'pick' : 'one') });
      W.bindComposer(ctx, S, { health });
      ctx.settings.on('ai.project', draw);
      ctx.shell.address.onMove(() => W.place(ctx));
      return {
        setState(s) {
          S.enter();
          if (s === 'no-project') ctx.shell.spaces.activate('studio-general');
          else if (ctx.project?.id !== 'halden') ctx.shell.spaces.activate('studio-halden');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c, e) {
          if (c === 'Enter' && ctx.state === 'letter' && (document.activeElement === document.body || document.activeElement === ctx.root.querySelector('h1'))) {
            if (W.on(ctx, 'runs')) acts.review(); else acts.decide();
            return true;
          }
          return W.keys(ctx, S, c, e, { states: { home: 'letter' }, reviewState: 'review', overlay: OVERLAY, verb, acts });
        },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
