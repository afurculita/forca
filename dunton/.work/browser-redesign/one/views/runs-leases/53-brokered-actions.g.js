// Astra · 53. One current action, an exact access record, then its receipt.
// PROTOTYPE: Browser Core action previews are required before any external effect can be approved.
(() => {
  const E = DuntonKit.esc;
  const c = value => `<span data-heft="content">${E(value ?? '')}</span>`;
  const button = (act, label) => `<button type="button" class="dk-btn" data-act="${act}">${E(label)}</button>`;
  const STATES = [
    ['quiet', 'Waiting for a browser action'], ['navigate', 'Navigation requested'], ['validated', 'Navigation validated'],
    ['navigated', 'Navigation receipt'], ['form-fill', 'Review form fill · may send'], ['filled', 'Form fill receipt'],
    ['submit', 'Review form send · may send'], ['sending', 'Send dispatched'], ['sent', 'Send receipt'],
    ['send-unknown', 'Send result unknown'], ['download', 'Review download'], ['downloaded', 'Download receipt'],
    ['upload', 'Review upload'], ['upload-missing', 'Upload needs a chosen file'], ['uploaded', 'Upload receipt'],
    ['refused', 'Outside approved tabs'], ['read-only-refused', 'Form filling refused · read only'],
    ['expired', 'Access expired'], ['interrupted', 'Form fill stopped with a partial effect'],
    ['upload-interrupted', 'Upload interrupted with a possible partial effect'], ['stopped', 'Browser access stopped'],
  ].map(([id, label]) => ({ id, label }));
  const MUTATING = new Set(['form-fill', 'filled', 'submit', 'sending', 'sent', 'send-unknown', 'download', 'downloaded', 'upload', 'upload-missing', 'uploaded', 'interrupted', 'upload-interrupted']);
  const REVIEW = new Set(['form-fill', 'submit', 'download', 'upload', 'upload-missing']);
  const kindOf = state => state.startsWith('upload') ? 'upload' : state.startsWith('download') ? 'download' : ['submit', 'sending', 'sent', 'send-unknown'].includes(state) ? 'submit' : 'fill';
  const currentTime = ctx => (ctx.clock?.iso ?? ctx.data.clock.iso).slice(11, 16);
  function facts(ctx, grant) {
    const space = ctx.data.spaces.find(x => x.id === grant.space);
    const profile = ctx.data.profiles.find(x => x.id === space?.profile);
    const project = ctx.data.projects.find(x => x.id === grant.project);
    const run = ctx.data.runs.find(x => x.id === grant.run);
    const tabs = AstraRuns.targetRows(ctx, grant);
    return { space, profile, project, run, tabs };
  }
  function record(ctx, grant) {
    const f = facts(ctx, grant);
    return `<dl class="ga53-record">
      <dt>For</dt><dd>${c(f.project?.name)}</dd>
      <dt>Run</dt><dd>${c(f.run?.title ?? grant.run)}</dd>
      <dt>Run by</dt><dd>${c(ctx.data.executor.name)} · Mode: ${E(ctx.data.executor.mode)}</dd>
      <dt>From</dt><dd>${c(f.space?.name)} · Profile: ${c(f.profile?.name)}</dd>
      <dt>On</dt><dd>${f.tabs.map(t => `${c(t.title)}<br>${c(t.url)}`).join('<br>')}</dd>
      <dt>Can</dt><dd>${E(grant.scope)}</dd>${grant.useLimit ? `<dt>Use</dt><dd>${E(grant.useLimit)}</dd>` : ''}
      <dt>Until</dt><dd>${E(grant.expires)} or this Run ends</dd>
    </dl>`;
  }
  function preview(ctx, kind) {
    // Requested core schema. Never reconstruct values from a historical log, a tab title or a Profile.
    const p = ctx.data.browserActionExamples?.[kind];
    if (!p || !p.target || !p.destination) return null;
    if ((kind === 'fill' || kind === 'submit') && (!Array.isArray(p.fields) || !p.fields.length || p.fields.some(f => !f.name || f.value === undefined))) return null;
    if (kind === 'download' && (!p.file?.name || !p.file?.folder || !p.capabilityGranted)) return null;
    if (kind === 'upload' && (!p.file?.name || !p.file?.path || !p.file?.size || !p.file?.revision || !p.file?.chosenByPerson || !p.capabilityGranted)) return null;
    return p;
  }
  function payload(p, kind) {
    if (kind === 'fill' || kind === 'submit') return `<dl class="ga53-payload">${p.fields.map(f => `<dt>${E(f.name)}</dt><dd>${E(f.value)}</dd>`).join('')}</dl>`;
    if (kind === 'download') return `<p>${c(p.file.name)}<br>Save to: ${c(p.file.folder)}</p>`;
    return `<p>${c(p.file.name)}<br>Chosen by you · ${c(p.file.path)} · ${c(p.file.size)}</p>`;
  }
  function review(ctx, state, grant) {
    const kind = kindOf(state), p = preview(ctx, kind);
    if (['fill', 'submit'].includes(kind) && grant.scope !== ctx.data.accessExamples.withSending.scope) return '<h2 tabindex="-1">Action refused · Read-only access</h2><p>This access does not permit form changes or sending. Nothing changed. Run notified.</p>';
    if (p && ['download', 'upload'].includes(kind) && p.grant?.id !== grant.id) return '<h2 tabindex="-1">Action refused · Outside approved access</h2><p>This file transfer needs its own approval. Nothing transferred. Run notified.</p>'; 
    const titles = { fill: 'Fill this form?', submit: 'Send this pricing request?', download: 'Download this file?', upload: 'Upload this file?' };
    if (!p) return `<h2 tabindex="-1">${titles[kind]}</h2><p>${kind === 'upload' ? 'The exact chosen file and destination are needed before upload.' : 'The complete action preview is not available yet.'}</p><p>${kind === 'fill' ? 'No fields changed.' : kind === 'download' ? 'No file downloaded.' : 'Nothing sent.'}</p><div class="ga53-actions">${button('cancel', 'Stop action')}</div>`;
    const warning = { fill: 'These values will be entered on the site and may be transmitted by its scripts. Password fields are excluded.', submit: 'This sends the form to the named site. It cannot be recalled here.', download: 'This file stays in the named Profile. Saving it to the Project is a separate action.', upload: 'Only this exact file will be sent to the named site.' }[kind];
    const label = { fill: `Fill these ${p.fields?.length ?? 0} fields`, submit: 'Send this pricing request', download: 'Download this file', upload: 'Upload this file' }[kind];
    return `<h2 tabindex="-1">${titles[kind]}</h2><p>To: ${c(p.destination)}</p>${payload(p, kind)}<p>${warning}</p><div class="ga53-actions">${button('cancel', 'Stop action')}${button('approve', label)}</div>`;
  }
  function receipt(ctx, state, grant, m) {
    const f = facts(ctx, grant), target = f.tabs[0];
    if (state === 'quiet') return '<h2 tabindex="-1">Waiting for the next browser action</h2>';
    if (state === 'navigate' || state === 'validated') return `<h2 tabindex="-1">${state === 'validated' ? 'Opening approved page' : 'Opening page'}</h2><p>${c(target?.title)}<br>${c(target?.url)}</p><div class="ga53-actions">${button('cancel', 'Stop action')}</div>`;
    if (state === 'navigated') return `<h2 tabindex="-1">Page opened</h2><p>${c(target?.title)} · ${E(currentTime(ctx))}</p>${button('inspect', 'View page')}`;
    if (REVIEW.has(state)) return review(ctx, state, grant);
    if (state === 'sending') return '<h2 tabindex="-1">Sending pricing request</h2><p>Dispatch has begun. It can no longer be cancelled here.</p>';
    if (state === 'send-unknown') return `<h2 tabindex="-1">Send result unknown</h2><p>Request sent; confirmation unavailable. Do not send again yet.</p>${button('check', 'Check result')}${m.checked ? '<p role="status">Confirmation is still unavailable.</p>' : ''}`;
    if (state === 'read-only-refused') return '<h2 tabindex="-1">Action refused</h2><p>Form filling is outside this read-only access. No fields changed. Run notified.</p>';
    if (state === 'refused') { const outside = ctx.data.spaces.find(s => s.id === 'studio-runtime'); return `<h2 tabindex="-1">Action refused · Outside approved tabs</h2><p>Cannot open ${c(outside?.name)}. Run notified.</p>`; }
    if (state === 'expired') return `<h2 tabindex="-1">Action refused · Access ended</h2><p>Access ended at ${E(grant.expires)}. Browser actions stopped. Run notified.</p>`;
    if (state === 'stopped') return `<h2 tabindex="-1">Browser access stopped</h2><p>Stopped by you · ${E(currentTime(ctx))}. Run notified.</p>`;
    if (state === 'interrupted') {
      const p = preview(ctx, 'fill');
      return `<h2 tabindex="-1">Form fill stopped by you</h2><p>${p?.partialEffect ? E(p.partialEffect) : 'Some fields may have changed. The final field status is unavailable.'} Browser access remains active.</p>${button('inspect', 'View page')}`;
    }
    if (state === 'upload-interrupted') return '<h2 tabindex="-1">Upload stopped by you</h2><p>The site may have received part of this file. Browser access remains active.</p>';
    const kind = kindOf(state), p = preview(ctx, kind);
    if (state === 'filled') return `<h2 tabindex="-1">${p ? 'Form fields filled' : 'Field receipt unavailable'}</h2><p>${p ? p.fields.map(x => E(x.name)).join(', ') : 'Field receipt unavailable.'} ${p ? '· Values not kept' : 'No completion can be confirmed.'}</p>`;
    if (state === 'sent') return `<h2 tabindex="-1">${p ? 'Pricing request sent' : 'Send receipt unavailable'}</h2>${p ? `<p>Sent to ${c(p.destination)} · ${E(currentTime(ctx))}</p>` : '<p>No completion can be confirmed. Do not send again yet.</p>'}`;
    if (state === 'downloaded') return `<h2 tabindex="-1">${p ? 'File downloaded' : 'Download receipt unavailable'}</h2>${p ? `<p>${c(p.file.name)} · ${c(p.file.folder)} · By this Run</p>${button('downloads', 'View in downloads')}` : '<p>No completion can be confirmed.</p>'}`;
    if (state === 'uploaded') return `<h2 tabindex="-1">${p ? 'File uploaded' : 'Upload receipt unavailable'}</h2>${p ? `<p>${c(p.file.name)} to ${c(p.destination)} · ${E(currentTime(ctx))}</p>` : '<p>No completion can be confirmed. Do not upload again yet.</p>'}`;
    return '';
  }
  Dunton.view({
    id: '53-brokered-actions', variant: 'g', name: 'One action at a time', familiar: 'new',
    states: STATES, quietState: 'quiet', taskState: 'submit', slot: 'page',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], shared: ['astra.runs-leases.js'], settings: [], keys: ['Escape', 'Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { seed: null, state: null, access: null, checked: false, stoppedAction: false, previewRevision: null, changed: false };
      const grant = () => m.access ?? ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending'];
      const live = () => !['expired', 'stopped'].includes(m.state);
      const go = state => { m.state = state; m.checked = false; draw(); ctx.root.querySelector('h2')?.focus(); ctx.announce(state === 'stopped' ? 'Browser access stopped. Run notified.' : 'Browser action updated.'); };
      const stop = () => go('stopped');
      const audit = state => { AstraRuns.approved = grant(); ctx.go('52-lease-audit', { variant: 'g', state }); };
      function draw() {
        if (!ctx.ai.on('runs')) { ctx.root.replaceChildren(ctx.contentRegion('web-page', { tabId: ctx.shell.tabs.activeId() })); AstraRuns.clearAccess(ctx); return; }
        const g = grant();
        const focused = ctx.root.contains(document.activeElement) ? document.activeElement?.dataset?.act : null;
        const scrollTop = ctx.root.scrollTop;
        if (REVIEW.has(m.state)) m.previewRevision = JSON.stringify(preview(ctx, kindOf(m.state)));
        AstraRuns.setAccess(ctx, { grant: g, state: live() ? 'active' : 'none', onStop: stop, onDetails: () => audit(live() ? 'granted' : 'received-stopped') });
        ctx.root.innerHTML = `<main class="ga53" data-ai-feature="runs" data-text-size="${E(ctx.settings.get('text.size'))}"><header><h1>Browser action</h1>${live() ? button('stop', 'Stop access') : ''}</header>${record(ctx, g)}<section class="ga53-current" aria-live="polite">${m.changed ? '<p>The requested action changed. Review it again before approving.</p>' : ''}${m.stoppedAction ? '<h2 tabindex="-1">Action stopped by you</h2><p>Nothing dispatched. Browser access remains active.</p>' : receipt(ctx, m.state, g, m)}</section><footer>${button('activity', 'View activity')}</footer></main>`;
        ctx.root.scrollTop = scrollTop;
        if (focused) ctx.root.querySelector(`[data-act="${focused}"]`)?.focus({ preventScroll: true });
      }
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b || !ctx.ai.on('runs')) return;
        const act = b.dataset.act;
        if (act === 'stop') return stop();
        if (act === 'activity') return audit(m.state === 'stopped' ? 'received-stopped' : m.state === 'expired' ? 'received-expired' : 'received-actions');
        if (act === 'inspect') { AstraRuns.approved = grant(); return ctx.go('50-run-context', { variant: 'g', state: grant().scope === ctx.data.accessExamples.withSending.scope ? 'inspected-sending' : 'inspected-restricted' }); }
        if (act === 'downloads') return ctx.go('61-downloads', {});
        if (act === 'cancel') { m.stoppedAction = true; draw(); ctx.root.querySelector('h2')?.focus(); ctx.announce('Action stopped. Browser access remains active.'); return; }
        if (act === 'check') { m.checked = true; draw(); return; }
        if (act === 'approve') {
          const kind = kindOf(m.state), p = preview(ctx, kind); if (!p) return;
          if (JSON.stringify(p) !== m.previewRevision) { m.changed = true; draw(); ctx.announce('The requested action changed. Review it again.'); return; }
          if (!grant().tabs.includes(p.target) || (['fill', 'submit'].includes(kind) && grant().scope !== ctx.data.accessExamples.withSending.scope) || (['upload', 'download'].includes(kind) && p.grant?.id !== grant().id)) { go('refused'); return; }
          m.changed = false;
          go({ fill: 'filled', submit: 'sent', download: 'downloaded', upload: 'uploaded' }[kind]);
        }
      }, { signal: ctx.signal });
      return {
        setState(s) { if (m.seed !== s) { m.seed = s; m.state = s; m.checked = false; m.stoppedAction = false; m.changed = false; m.access = (s === 'read-only-refused' ? ctx.data.accessExamples.readOnly : AstraRuns.approved) ?? (MUTATING.has(s) ? ctx.data.browserActionExamples?.[kindOf(s)]?.grant ?? ctx.data.accessExamples.withSending : ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending']); } draw(); },
        update: draw,
        onKey(key) {
          if (!ctx.ai.on('runs')) return false;
          if (key === 'Escape') { ctx.go('02-frame', { state: 'rest' }); return true; }
          if (key.endsWith('Period') && live()) { stop(); return true; }
          return false;
        },
        unmount() { AstraRuns.clearAccess(ctx); },
      };
    },
  });
})();
