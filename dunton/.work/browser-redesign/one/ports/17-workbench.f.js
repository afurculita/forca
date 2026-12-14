// 17 Project workbench · F Record (Opus), ported to the one prototype. Round 1: 17-workbench/f-record.html.
// The Project as a record: a timeline with a "Since you left" label, the one box (what waits for you), and the
// composer. Changes is a pull-request review: every change by its claim and state, the open one with its source and
// verbs. What you keep is printed into the record as a receipt. Wave 1: the Stage of thumbnails left the rest state
// (the frame shows the tabs) and lives only in capture, where it is the exact View picker; fake toasts became routes;
// Project ⋯ → "AI in this Project"; in a space with no Project or with a feature off, its tab, rows and actions are gone.
(() => {
  const W = OpusWB, { esc, icon } = DuntonKit;
  const STATES = [
    { id: 'record', label: 'The record · since you left' }, { id: 'changes', label: 'Changes (pull-request review)', needsAI: 'acts' },
    { id: 'knowledge', label: 'Project Knowledge by kind' }, { id: 'threads', label: 'Conversations kept here', needsAI: 'answers' },
    { id: 'decide', label: 'Decide the vendor' }, { id: 'capture', label: 'Capture: the Stage picks exact Views' },
    { id: 'saved', label: 'Kept · receipt printed into the record' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'run-failed', label: 'A Run stopped', needsAI: 'acts' }, { id: 'provider-down', label: 'A provider is not answering', needsAI: 'answers' },
    { id: 'no-project', label: 'No active Project' },
  ];
  const OVERLAY = ['capture'];
  const RECORD = ['record', 'saved', 'runtime-down', 'run-failed'];
  const S = W.session();

  function tabs(ctx, st) {
    const list = [['record', 'Record'], ...(W.on(ctx, 'runs') ? [['changes', 'Changes']] : []), ['knowledge', 'Knowledge'], ...(W.on(ctx, 'threads') ? [['threads', 'Threads']] : [])];
    const cur = RECORD.includes(st) || st === 'decide' ? 'record' : st === 'provider-down' ? (W.on(ctx, 'threads') ? 'threads' : 'record') : list.some(t => t[0] === st) ? st : 'record';
    return `<div class="ow-f-tabs" role="tablist" aria-label="Project record">${list.map(([id, l]) => `<button type="button" role="tab" aria-selected="${id === cur}" tabindex="${id === cur ? 0 : -1}" data-to="${id}"${id === 'changes' ? ' data-ai-feature="runs"' : id === 'threads' ? ' data-ai-feature="threads"' : ''}>${l}</button>`).join('')}</div>`;
  }

  function record(ctx, M, st) {
    const runs = W.on(ctx, 'runs'), p = W.proj(ctx), off = st === 'runtime-down' ? 'disabled' : '';
    const events = ctx.data.events.filter(e => e.project === 'halden' && (runs || !/^Run /.test(e.what)));
    const [left, ...after] = events;
    const row = e => {
      const run = /^Run /.test(e.what);
      if (run && st === 'run-failed' && /finished/.test(e.what)) return `<li class="ow-tl-item" data-ai-feature="runs"><time data-text="meta">15:09</time>${W.status('runfail')}</li>`;
      const act = /finished/.test(e.what) ? '<button type="button" class="dk-link" data-to="changes">See the changes</button>' : /^Andrei/.test(e.what) ? '<button type="button" class="dk-link" data-act="open-squad">Open #halden-squad</button>' : '';
      return `<li class="ow-tl-item"${run ? ' data-ai-feature="runs"' : ''}><time data-text="meta">${e.at}</time><span><span data-heft="content">${esc(e.what)}</span>${act}</span></li>`;
    };
    const printed = [];
    if (M.reviewed && runs) printed.push(`<li class="ow-tl-item" data-ai-feature="runs"><time data-text="meta">15:21</time><span>You saved your review of Run r-412 · rcpt-9a57</span></li>`);
    if (M.decided) printed.push(`<li class="ow-tl-item"><time data-text="meta">15:21</time><span>You decided: ${esc(M.decided)} for document checks · rcpt-9a56</span></li>`);
    if (st === 'saved') printed.push(`<li class="ow-tl-item ow-tl-new"><time data-text="meta">15:21</time>${W.receipt(W.savedReceipt(ctx, M))}</li>`);
    const wait = M.decided
      ? `<section class="ow-wait" aria-label="Waiting for you"><p class="ow-kind" data-text="meta">Waiting for you</p><p>Nothing waits for you. The open question stays open.</p></section>`
      : `<section class="ow-wait" aria-label="Waiting for you"><p class="ow-kind" data-text="meta">Waiting for you</p><p class="ow-wait-what"><span data-heft="content">${esc(p.why)}</span></p><p class="ow-acts">${W.evButton('decision')}<button type="button" class="dk-btn dk-primary" data-act="decide" ${off}>Decide</button></p></section>`;
    return `${st === 'runtime-down' ? W.status('runtime') : ''}
      <ol class="ow-tl" aria-label="Project record">
        <li class="ow-tl-item ow-before"><time data-text="meta">${left.at}</time><span data-heft="content">${esc(left.what)}</span></li>
        <li class="ow-datum"><span>Since you left</span></li>${after.map(row).join('')}${printed.join('')}
        <li class="ow-tl-item ow-now"><time data-text="meta">now</time><span>${wait}</span></li>
      </ol>${W.composer(ctx, st)}`;
  }
  function threads(ctx, st) {
    const list = ctx.data.threads.filter(t => t.project === 'halden');
    return `${st === 'provider-down' && W.on(ctx, 'provider') ? W.status('provider') : ''}<ul class="ow-f-list" data-ai-feature="threads">${list.map(t => `<li><span class="ow-what"><span data-heft="content">${esc(t.title)}</span><small data-text="meta">${esc(ctx.data.sites[t.provider].name)} · ${t.messages} messages · ${esc(t.last)}</small></span><button type="button" class="dk-btn" data-act="open-thread" data-thread="${esc(t.title)}">Open</button></li>`).join('')}</ul>`;
  }

  function render(ctx) {
    const M = S.M, st = ctx.state;
    if (st === 'capture') {
      ctx.root.innerHTML = `<section class="ow-pop ow-pop-stage" aria-label="Keep in Project">${W.captureHTML(ctx, M, 'stage')}</section>`;
      W.fillThumbs(ctx);
      return W.place(ctx, 560);
    }
    const p = W.proj(ctx);
    let body;
    if (st === 'no-project') body = W.noProjectHTML(ctx);
    else {
      let inner;
      if (st === 'changes' && W.on(ctx, 'runs')) inner = `<div data-ai-feature="runs">${W.changesHTML(ctx, M)}</div>`;
      else if (st === 'knowledge') inner = W.knowledgeHTML(ctx, M);
      else if ((st === 'threads' || st === 'provider-down') && W.on(ctx, 'threads')) inner = threads(ctx, st);
      else if (st === 'decide') inner = W.decideHTML(ctx, M);
      else inner = record(ctx, M, st);
      body = `<header class="ow-head"><h1 tabindex="-1">${icon(p.glyph, 22)}<span data-heft="content">${esc(p.name)}</span></h1>${W.projectMenuButton(ctx)}<span class="ow-grow"></span><button type="button" class="dk-btn dk-quiet" data-act="page">${icon('back', 15)}Back to the page</button></header>
        ${tabs(ctx, st)}<div class="ow-f-body" role="tabpanel">${inner}</div>`;
    }
    ctx.root.innerHTML = `<div class="ow ow-f"><div class="ow-col">${body}</div></div>`;
    W.focusKind(ctx, M);
  }

  Dunton.view({
    id: '17-workbench', variant: 'f', name: 'Record', familiar: 'new',
    slot: { default: 'page', capture: 'overlay' },
    states: STATES, quietState: 'record', taskState: 'changes',
    settings: ['ai.project'], keys: W.KEYS, summonKeys: ['Meta+J'], summonState: 'record',
    mount(ctx) {
      const draw = () => render(ctx);
      const { verb, acts } = W.bind(ctx, S, { draw, states: { home: 'record', review: 'changes', picker: 'capture' }, mode: () => 'stage' });
      W.bindComposer(ctx, S, { health: () => ctx.state });
      const to = id => { S.go(ctx, id); ctx.root.querySelector(`[data-to="${id}"][role="tab"]`)?.focus(); };
      ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) to(b.dataset.to); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const b = e.target.closest('[role="tab"][data-to]'); if (!b || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        const ids = [...ctx.root.querySelectorAll('[role="tab"][data-to]')].map(x => x.dataset.to), i = ids.indexOf(b.dataset.to);
        e.preventDefault();
        to(ids[e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length]);
      }, { signal: ctx.signal });
      ctx.settings.on('ai.project', draw);
      ctx.shell.address.onMove(() => W.place(ctx, 560));
      return {
        setState(s) {
          S.enter();
          if (s === 'no-project') ctx.shell.spaces.activate('studio-general');
          else if (ctx.project?.id !== 'halden') ctx.shell.spaces.activate('studio-halden');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c, e) { return W.keys(ctx, S, c, e, { states: { home: 'record' }, reviewState: 'changes', overlay: OVERLAY, verb, acts }); },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
