// Astra · g · Activity is a dated account of one Project, opened on demand.
(() => {
  const { esc } = DuntonKit;
  const statePairs = [
    ['rest', 'Healthy and quiet'], ['degraded', 'Saving unavailable'], ['unavailable', 'Project service unavailable'],
    ['incompatible', 'Project service incompatible'], ['recovering', 'Recovering confirmed work'],
    ['execution-unavailable', 'Execution unavailable'], ['capture-denied', 'Browser blocked capture'],
    ['activity', 'Project activity'], ['receipt', 'Available Project receipt'], ['pending', 'Pending capture'],
    ['policy-allow', 'Policy allowed'], ['policy-ask', 'Policy asks'], ['policy-deny', 'Policy denied'],
    ['policy-rejected', 'Source changed'], ['policy-revoked', 'Permission withdrawn'], ['policy-expired', 'Permission expired'],
    ['capture-review', 'Review the bounded capture'], ['capture-failed', 'Capture failed'], ['retry-capture', 'Identical capture retry'],
    ['run-attention', 'Exact result needs review'], ['run-recovery', 'Exact live Run lost contact'], ['run-terminal', 'Terminal Run needs a new proposal'],
    ['vault-conflict', 'File conflict'], ['vault-moved', 'Project folder moved'], ['vault-editor', 'Editor unavailable'], ['vault-invalid', 'Protected edit rejected'],
    ['browser-access', 'Separate browser access audit'], ['find', 'Find in Project activity'],
    ['many-failures', 'Stable list of simultaneous failures'], ['receipt-detail', 'Receipt details'],
    ['future-observation', 'Observation gate absent'],
  ];
  const button = (act, label, extra = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${extra}>${label}</button>`;
  const policyText = {
    'policy-allow': ['Capture allowed for this Project. Nothing saved yet.', 'Continue'],
    'policy-ask': ['Saving this captured page needs your permission.', 'Review'],
    'policy-deny': ['Project policy blocks this capture. Nothing saved.', 'See reason'],
    'policy-rejected': ['Capture rejected: source changed. Nothing saved.', 'Review again'],
    'policy-revoked': ['Permission withdrawn. Capture stopped. Nothing saved.', 'Inspect'],
    'policy-expired': ['Capture permission expired. Nothing saved.', 'Review'],
  };
  Dunton.view({
    id: '17e-health', variant: 'g', name: 'The next recovery sentence', familiar: 'new',
    states: statePairs.map(([id, label]) => ({ id, label })), quietState: 'rest', taskState: 'activity',
    slot: 'page', layouts: ['strip','vtabs','onerow','sidebar'], settings: [], shared: ['astra.project-ops.css'], keys: ['Escape'],
    mount(ctx) {
      let state = ctx.state, selected = null, query = '', stack = [], lastState = null;
      const announced = new Set();
      const project = () => ['rest','activity','find','receipt','receipt-detail','future-observation'].includes(state) ? (ctx.project || ctx.data.projects.find(p => p.id === 'halden')) : ctx.data.projects.find(p => p.id === (state === 'run-recovery' ? 'runtime' : 'halden'));
      const source = () => ctx.data.views['studio-halden'].find(t => t.site === 'persona');
      const recorded = () => (ctx.data.receipts || []).filter(r => r.what.includes(project().name) && (ctx.ai.on('runs') || !/Run|proposal|finding/.test(r.actor + ' ' + r.what))).map(r => ({ key:r.id, at:r.at, operation:r.what, outcome:r.outcome, actor:r.actor, receipt:r.id, validator:r.validators.join('; '), detail:r.what }));
      const runOnly = s => ['run-attention','run-recovery','run-terminal','execution-unavailable','browser-access'].includes(s);
      const facts = rows => `<dl class="pg-facts">${rows.map(([k,v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
      function transition(s, focus = true) {
        const focused = ctx.root.contains(document.activeElement) ? document.activeElement?.dataset?.act : null;
        stack.push({ state, focus: focused, scroll: ctx.root.scrollTop || 0, selected });
        state = s; draw(focus);
      }
      function back() {
        const prev = stack.pop();
        if (!prev) return ctx.go('03-home', { state: 'reentry' });
        state = prev.state; selected = prev.selected; draw(false);
        ctx.root.scrollTop = prev.scroll;
        const target = prev.focus ? ctx.root.querySelector(`[data-act="${prev.focus}"]`) : null;
        (ctx.root.querySelector(`[data-entry="${selected}"]`) || target || ctx.root.querySelector('h1'))?.focus();
      }
      function list(items) {
        return `<ul class="pg-list pg-health-list" aria-label="Project activity" data-choice-set>${items.map((x,i) => `<li${/^Run/.test(x.actor) ? ' data-ai-feature="runs"' : ''}><button type="button" data-act="inspect-entry" data-entry="${x.key}" tabindex="${i === 0 ? '0' : '-1'}"><span class="pg-meta" data-text="meta">${esc(x.at)}</span><span>${esc(x.operation)} — ${esc(x.outcome)}</span><span>${esc(x.detail)}</span></button></li>`).join('')}</ul>`;
      }
      function receipt() {
        const r = recorded().find(e => e.key === selected) || recorded()[0];
        if (!r) return '<p>No confirmed receipt is available for this Project in this view. Nothing is retried by opening it.</p>'; 
        return facts([['Actor', esc(r.actor)], ['Project', `<span data-heft="content">${esc(project().name)}</span>`], ['Operation', esc(r.operation)], ['Outcome', esc(r.outcome)], ['Time', esc(r.at)], [r.outcome === 'Pending' ? 'Request' : 'Receipt', esc(r.receipt)], ['Validation evidence', esc(r.validator)]]) +
          `<p>${esc(r.detail)}</p>` +
          (r.key === 'capture-failed' ? button('retry-capture', 'Retry this capture') : r.key === 'delivery' ? button('delivery', 'Review moved destination') : r.key === 'file' ? button('vault-conflict', 'Review file conflict') : '');
      }
      function draw(focus = false) {
        if (runOnly(state) && !ctx.ai.on('runs')) { ctx.root.replaceChildren(); queueMicrotask(() => { if (!ctx.signal.aborted) ctx.go('17e-health', { variant:'g', state:'rest' }); }); return; }
        const p = project();
        let body = '', ai = (runOnly(state) || (['receipt','receipt-detail'].includes(state) && recorded().some(r => /^Run/.test(r.actor)))) ? ' data-ai-feature="runs"' : '';
        if (state === 'rest' || state === 'future-observation') body = `<p>Project ready.</p><div class="pg-actions">${button('last-receipt','View last receipt')}${button('activity','View activity')}</div>`;
        else if (state === 'degraded') body = `<p>You can browse and read this Project. Saving is unavailable.</p>${button('repair-saving','Repair saving')}`;
        else if (state === 'unavailable') body = `<p>Project service is unavailable. Browser tabs still work.</p><p>The last confirmed save receipt is unavailable.</p>${button('reconnect','Reconnect Project service')}`;
        else if (state === 'incompatible') body = `<p>Project service needs an update before this Project can open. Browser tabs still work.</p>${button('update','Update Project service')}`;
        else if (state === 'recovering') body = `<p>Checking saved work after restart. Reading is available; saving waits.</p>${button('last-receipt','View confirmed receipt')}`;
        else if (state === 'execution-unavailable') body = `<p>Project reading works. Runs cannot start.</p>${button('repair-execution','Repair execution')}`;
        else if (state === 'capture-denied') body = `<p>Browser blocked this capture. Nothing saved.</p>${button('review-access','Review access')}`;
        else if (state === 'activity') body = `${button('find','Find in activity')}${recorded().length ? list(recorded()) : '<p>No confirmed activity loaded for this Project.</p>'}`;
        else if (state === 'many-failures') body = `<p>Several operations need a decision. Accepted work is kept.</p><ul class="pg-list">${[['degraded','Saving unavailable'],['capture-failed','Capture failed'],['vault-conflict','File conflict'],['vault-editor','Editor unavailable'],['vault-moved','Folder moved'],['vault-invalid','Protected edit rejected']].map(([id,label]) => `<li>${button(id,label)}</li>`).join('')}</ul>`;
        else if (state === 'find') body = `<form data-search><label class="pg-field">Find in activity<input type="search" name="activity" value="${esc(query)}" autocomplete="off"></label>${button('search','Search this Project')}</form>${list(recorded().filter(x => `${x.operation} ${x.outcome} ${x.receipt}`.toLowerCase().includes(query.toLowerCase())))}`;
        else if (state === 'receipt' || state === 'receipt-detail') body = receipt();
        else if (state === 'pending') body = `<p>Capture requested. Pending Runtime confirmation.</p><p>Source: <span data-heft="content">${esc(source().title)}</span>. No Project write or receipt is confirmed.</p>`;
        else if (policyText[state]) body = `<p>${policyText[state][0]}</p>${button(state === 'policy-deny' ? 'reason' : state === 'policy-revoked' ? 'policy-detail' : 'capture-review',policyText[state][1])}`;
        else if (state === 'capture-review' || state === 'retry-capture') body = `<p>${state === 'retry-capture' ? 'Retry only the identical failed capture.' : 'Review this capture before saving.'}</p>${facts([['Source', `<span data-heft="content">${esc(source().title)}</span>`],['Scope','Selected page text, bounded to this capture'],['Destination',`<span data-heft="content">${esc(p.name)}</span>`],['Approval','Local Project write only; no cloud delivery']])}<div class="pg-actions">${button('back','Cancel')}${button('capture-submit',state === 'retry-capture' ? 'Retry this capture' : 'Save this captured page')}</div>`;
        else if (state === 'capture-failed') body = `<p>Capture failed. Nothing saved. The exact bounded request is kept.</p>${button('retry-capture','Retry this capture')}`;
        else if (state === 'run-attention') body = `<p>r-412 has a result to review.</p>${button('review-result','Review result')}`;
        else if (state === 'run-recovery') body = `<p>r-415 lost contact. Confirmed progress is kept.</p>${button('reconnect-run','Reconnect Run')}`;
        else if (state === 'run-terminal') body = `<p>r-412 ended. Confirmed output is kept. A retry needs a new bounded proposal and fresh permission.</p>${button('new-run','Review new Run')}`;
        else if (state === 'vault-conflict') body = `<p><span data-heft="content">${esc(ctx.data.vault.conflict.path)}</span> has a conflict between the accepted and external versions.</p><p>Your accepted version is kept.</p>${button('files-conflict','Review file conflict')}`;
        else if (state === 'vault-moved') body = `<p>Project folder moved. The accepted revision is kept. No replacement folder has been selected.</p>${button('files-moved','Locate Project folder')}`;
        else if (state === 'vault-editor') body = `<p>The selected editor is unavailable. The accepted Project is unchanged.</p>${button('files-editor','Choose an available editor')}`;
        else if (state === 'vault-invalid') body = `<p>A protected edit was rejected. The accepted Project version is kept.</p>${button('files-invalid','Review protected edit')}`;
        else if (state === 'browser-access') body = `<p>Browser access withdrawn.</p>${button('browser-log','Open browser access log')}`;
        ctx.root.innerHTML = `<section class="pg" data-f6-region${ai}><div class="pg-actions">${button('back','Back')}</div><h1 tabindex="-1"><span data-heft="content">${esc(p.name)}</span></h1><h2>Activity</h2>${body}</section>`;
        if (focus) ctx.root.querySelector('h1')?.focus();
      }
      ctx.root.addEventListener('input', e => { if (e.target.name === 'activity') query = e.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('submit', e => { if (e.target.matches('[data-search]')) { e.preventDefault(); draw(false); ctx.root.querySelector('input')?.focus(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const row = e.target.closest('[data-entry]'); if (!row) return;
        const rows = [...ctx.root.querySelectorAll('[data-entry]')], i = rows.indexOf(row);
        const n = ({ ArrowDown: Math.min(rows.length-1,i+1), ArrowUp: Math.max(0,i-1), Home: 0, End: rows.length-1 })[e.key];
        if (n !== undefined) { e.preventDefault(); rows.forEach((r,j) => r.tabIndex = j === n ? 0 : -1); rows[n]?.focus(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const el = e.target.closest('[data-act]'); if (!el) return;
        const a = el.dataset.act;
        if (a === 'back') return back();
        if (a === 'inspect-entry') { selected = el.dataset.entry; return transition('receipt-detail'); }
        if (a === 'last-receipt') { selected = recorded()[0]?.key || null; return transition('receipt'); }
        if (a === 'search') { draw(false); ctx.root.querySelector('input')?.focus(); return; }
        if (a === 'capture-submit') { selected = 'pending'; transition('pending'); ctx.announce('Capture requested. Waiting for Runtime confirmation.'); return; }
        if (['repair-saving','reconnect','update'].includes(a)) { transition('recovering'); ctx.announce('Checking the Project service. No save confirmed yet.'); return; }
        if (a === 'repair-execution') { ctx.toast('Execution is still unavailable. Project reading works.'); return; }
        if (a === 'review-access') return ctx.openSettings({ search: 'site permissions' });
        if (a === 'reason') { ctx.toast('Project policy does not permit this capture. Nothing saved.'); return; }
        if (a === 'policy-detail') { ctx.toast('Capture permission was withdrawn; this request cannot continue.'); return; }
        if (a === 'review-result') return ctx.go('17d-run-review', { variant:'g', state:'result' });
        if (a === 'reconnect-run') return ctx.go('17d-run-review', { variant:'g', state:'reconnecting-r415' });
        if (a === 'new-run') return ctx.go('17d-run-review', { variant:'g', state:'retry' });
        if (a === 'delivery') return ctx.go('25-export-sync', { variant:'g', state:'moved' });
        if (a === 'browser-log') return ctx.go('52-lease-audit', {});
        if (a.startsWith('files-')) return ctx.go('26-vault', { variant:'g', state: { 'files-conflict':'conflict', 'files-moved':'folder-moved', 'files-editor':'editor-unavailable', 'files-invalid':'protected' }[a] });
        transition(a);
      }, { signal: ctx.signal });
      return {
        setState(s) {
          const changed = s !== lastState; state = s; lastState = s;
          if (changed) { stack = []; selected = recorded()[0]?.key || null; }
          draw(changed);
          if (['degraded','unavailable','incompatible'].includes(s) && !announced.has(s)) { announced.add(s); ctx.announce('Project service needs attention. Browser tabs still work.'); }
        },
        update() { const active = ctx.root.contains(document.activeElement) ? document.activeElement : null; const key = active?.name === 'activity' ? 'input[name="activity"]' : active?.dataset?.entry ? `[data-entry="${active.dataset.entry}"]` : active?.dataset?.act ? `[data-act="${active.dataset.act}"]` : null; const position = active?.selectionStart, scroll = ctx.root.scrollTop; draw(false); ctx.root.scrollTop = scroll; const next = key && ctx.root.querySelector(key); if (next) { next.focus(); if (typeof position === 'number') next.setSelectionRange?.(position, position); } },
        onKey(c) { if (c === 'Escape' && ctx.summoned) { ctx.close(); return true; } return false; },
      };
    },
  });
  Dunton.frameHook({ view:'17e-health', variant:'g', hook:'menu', menu:'project',
    items: () => [{ label:'Project activity', act:'project-activity' }],
    onPick: (item, info) => { if (item.act === 'project-activity') info.go('17e-health',{ variant:'g', state:'activity' }); },
  });
})();
