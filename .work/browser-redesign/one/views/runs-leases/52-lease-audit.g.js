// Astra · 52 · A plain access record followed by chronological receipts.
// Prototype only. Older Run actions are not attributed to a newer access grant.
(() => {
  const { esc } = DuntonKit;
  const VIEW = '52-lease-audit';
  const states = [
    ['no-leases', 'No browser access'], ['active-lease', 'Active · read-only'],
    ['active-may-send', 'Active · may send'], ['action-log', 'Actions · older record unavailable'],
    ['revoked', 'Stopped by you'], ['expired', 'Ended automatically'],
    ['multi-fault', 'Stopped · record pending'], ['enforcement-unknown', 'Stop not confirmed'],
    ['historical', 'Past browser access'], ['multiple-active', 'Two Profiles with access'],
    ['granted', 'Approved access · from review'], ['received-actions', 'Approved access · activity'],
    ['received-stopped', 'Approved access · stopped'], ['received-expired', 'Approved access · expired'],
  ].map(([id, label]) => ({ id, label }));
  const content = s => `<span data-heft="content">${esc(s ?? '')}</span>`;
  const button = (act, label, extra = '') => `<button type="button" class="dk-btn ${act === 'stop' ? 'dk-destructive' : 'dk-quiet'}" data-audit="${act}" ${extra}>${label}</button>`;
  const identity = (ctx, g, historical) => {
    const space = ctx.data.spaces.find(s => s.id === g.space);
    const profile = ctx.data.profiles.find(p => p.id === space?.profile);
    const project = ctx.data.projects.find(p => p.id === (g.project ?? space?.project));
    const run = ctx.data.runs.find(r => r.id === g.run);
    return `<dl class="ag-audit-facts">
      <dt>For</dt><dd>${content(project?.name)}</dd>
      <dt>Run</dt><dd>${content(g.run)}${run ? ` · ${content(run.title)}` : ''}</dd>
      <dt>Run by</dt><dd>${historical ? 'Executor unavailable' : `${content(ctx.data.executor.name)} · ${esc(ctx.data.executor.mode)}`}</dd>
      <dt>From</dt><dd>${content(space?.name)} · Profile: ${content(profile?.name)}</dd>
      <dt>On</dt><dd>${g.tabs.map(title => {
        const tab = (ctx.data.views[g.space] ?? []).find(t => t.title === title);
        return `<div>${content(title)}${tab ? `<span class="ag-audit-url">${content(tab.url)}</span>` : ''}</div>`;
      }).join('')}</dd>
      <dt>Can</dt><dd>${esc(g.scope)}</dd>${g.useLimit ? `<dt>Use</dt><dd>${esc(g.useLimit)}</dd>` : ''}
    </dl>`;
  };
  const logRow = a => `<li><time>${esc(a.at)}</time><div>${esc({ opened: 'Opened', filled: 'Filled fields on', sent: 'Sent form on', downloaded: 'Downloaded', uploaded: 'Uploaded', held: 'Asked to upload, not uploaded:', refused: 'Refused' }[a.kind] ?? a.kind)} ${content(a.target)}${a.fields?.length ? `<p>Fields: ${a.fields.map(content).join(', ')}. Values not kept.</p>` : ''}</div></li>`;
  const filterLog = (rows, filter) => rows.filter(a => filter === 'all' || (filter === 'sent' ? a.kind === 'sent' : filter === 'files' ? ['downloaded', 'uploaded', 'held'].includes(a.kind) : a.kind === 'refused'));

  Dunton.view({
    id: VIEW, variant: 'g', name: 'The access record', familiar: 'new', slot: 'page',
    states, quietState: 'no-leases', taskState: 'active-lease', settings: [],
    shared: ['astra.runs-leases.js'], layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    keys: ['Escape', 'Alt+Meta+Period', 'Control+Alt+Period'],
    mount(ctx) {
      const m = { input: null, state: 'no-leases', sending: false, multiple: false, past: 0, filter: 'all', activity: false, showHistory: false, stopped: new Set(), stoppedAt: null, checked: false };
      const isEnabled = () => ctx.ai.on('runs');
      const grant = () => m.access ?? ctx.data.accessExamples[m.sending ? 'withSending' : 'readOnly'];
      const activeState = () => ['active-lease', 'active-may-send', 'action-log', 'multiple-active', 'enforcement-unknown'].includes(m.state);
      const liveGrants = () => activeState() ? (m.multiple ? [grant(), ctx.data.accessExamples.lisbon] : [grant()]).filter(g => !m.stopped.has(g.id)) : [];
      const stop = id => {
        if (m.state === 'enforcement-unknown') {
          m.state = 'multi-fault'; m.stoppedAt = ctx.clock.iso.slice(11, 16);
          ctx.announce('Browser access stopped. Saved record and Run notification pending.');
        } else {
          m.stopped.add(id); m.stoppedAt = ctx.clock.iso.slice(11, 16);
          if (!liveGrants().length) m.state = 'revoked';
          ctx.announce('Browser access stopped. Run notified.');
        }
        draw(); ctx.root.querySelector('[data-audit-status]')?.focus();
      };
      const stopAll = () => { for (const g of [...liveGrants()]) stop(g.id); };
      const viewActivity = () => { m.activity = true; draw(); ctx.root.querySelector('[data-audit-actions]')?.focus(); };
      const projection = () => {
        if (!isEnabled() || m.state === 'no-leases' || m.state === 'historical') {
          window.AstraRuns?.clearAccess?.(ctx); return;
        }
        const live = liveGrants();
        window.AstraRuns?.setAccess?.(ctx, {
          grant: live[0] ?? grant(), grants: live,
          state: m.state === 'multi-fault' ? 'pending' : m.state === 'enforcement-unknown' ? 'unknown' : live.length ? 'active' : 'stopped',
          onStop: id => id ? stop(id) : stopAll(), onDetails: viewActivity,
        });
      };
      const log = g => {
        // A Run is given no file to upload: without the person's yes on Run review (Dunton.runs) it stayed on this Mac (opus-control 3.1).
        const rows = (ctx.data.actionLog[g.run] ?? []).filter(a => a.at >= g.granted).map(a => (a.kind === 'uploaded' && Dunton.runs.answer(g.run, a.target) !== 'allow' ? { ...a, kind: 'held', fields: null } : a));
        const visible = filterLog(rows, m.filter);
        const older = m.state === 'action-log' ? filterLog((ctx.data.actionLog[g.run] ?? []).filter(a => a.at < g.granted), m.filter) : [];
        return `<section class="ag-audit-log" aria-label="Actions">
          <div class="ag-audit-loghead"><h2 tabindex="-1" data-audit-actions>Actions · Oldest first</h2>
            <label>Show <select aria-label="Show actions" data-audit-filter>
              <option value="all"${m.filter === 'all' ? ' selected' : ''}>All actions</option>
              <option value="sent"${m.filter === 'sent' ? ' selected' : ''}>Forms sent</option>
              <option value="files"${m.filter === 'files' ? ' selected' : ''}>Files transferred</option>
              <option value="refused"${m.filter === 'refused' ? ' selected' : ''}>Refused actions</option>
            </select></label></div>
          ${visible.length ? `<ol class="ag-audit-events">${visible.map(logRow).join('')}</ol>` : '<p>No matching actions in this access.</p>'}
          ${m.state === 'action-log' ? `<h3>Earlier Run actions</h3><p>Access details unavailable. These actions predate this access.</p>${older.length ? `<ol class="ag-audit-events">${older.map(logRow).join('')}</ol>` : '<p>No matching earlier actions.</p>'}` : ''}
        </section>`;
      };
      const record = (g, { historical = false, secondary = false } = {}) => {
        const stopped = !historical && (m.stopped.has(g.id) || m.state === 'revoked');
        const pending = !historical && m.state === 'multi-fault';
        const unknown = !historical && m.state === 'enforcement-unknown';
        const active = !historical && activeState() && !stopped;
        const status = historical ? (g.ended === 'expired' ? 'Ended automatically' : g.ended === 'denied' ? 'Denied' : 'Stopped by you')
          : unknown ? 'Cannot confirm access has stopped' : pending ? 'Browser access stopped' : stopped ? 'Stopped by you' : m.state === 'expired' ? 'Ended automatically' : 'Active';
        return `<article class="ag-audit-record" data-access-id="${esc(g.id)}" aria-label="${esc(g.run)} browser access">
          <header class="ag-audit-recordhead"><h2 tabindex="-1" data-audit-status>${status}${active && !unknown ? ` · Until ${esc(g.expires)}` : m.state === 'expired' ? ` · ${esc(g.expires)}` : ''}</h2>
          ${active ? button('stop', 'Stop access', `data-grant="${esc(g.id)}" aria-label="Stop access${secondary ? ` in ${esc(ctx.data.spaces.find(s => s.id === g.space)?.name)}` : ''}"`) : ''}</header>
          ${identity(ctx, g, historical)}
          <p class="ag-audit-times">${g.ended === 'denied' ? 'Requested' : 'Granted'} ${esc(g.granted ?? g.from)} · ${historical ? `Scheduled end ${esc(g.until)}` : `Scheduled end ${esc(g.expires)}`}${stopped || pending ? ` · Stopped ${esc(m.stoppedAt ?? ctx.clock.iso.slice(11, 16))}` : ''}</p>
          ${pending ? `<p role="status">Run service unavailable. Notification and saved record pending.<br>Browser actions are blocked here.</p>${m.checked ? '<p role="status">Still unavailable. Actions remain blocked.</p>' : ''}` : unknown ? '<p role="status">Browser enforcement is not answering. Stop is still available.</p>' : stopped || m.state === 'expired' ? '<p role="status">Run notified. Actions kept below.</p>' : historical ? '<p>Saved access record. Action details are unavailable.</p>' : '<p>No forms sent in this access.</p>'}
          <div class="ag-audit-actions">
            ${pending ? button('check', 'Check saved record') : ''}
            ${!historical && !m.activity && m.state !== 'action-log' ? button('activity', 'View activity') : ''}
            ${historical || secondary ? '' : button('run', 'Open Run', `data-run="${esc(g.run)}"`)}
          </div>
          ${!historical && (m.activity || ['action-log', 'revoked', 'expired'].includes(m.state)) && !secondary ? log(g) : ''}
        </article>`;
      };
      const history = () => `<section class="ag-audit-past" aria-label="Past browser access"><h2>Past access</h2>${record(ctx.data.pastGrants[m.past], { historical: true })}<nav class="ag-audit-actions" aria-label="Past access records">${m.past > 0 ? button('newer', 'Newer record') : ''}${m.past < ctx.data.pastGrants.length - 1 ? button('older', 'Older record') : ''}</nav></section>`;
      function draw() {
        if (!isEnabled()) { ctx.root.replaceChildren(); projection(); return; }
        const scroll = ctx.root.scrollTop;
        const focused = ctx.root.contains(document.activeElement) ? document.activeElement : null;
        const focusAct = focused?.dataset.audit;
        const focusGrant = focused?.dataset.grant;
        const focusFilter = focused?.matches('[data-audit-filter]');
        let body;
        if (m.state === 'no-leases') body = '<h1>Browser access</h1><p>No browser access has been granted.</p>';
        else if (m.state === 'historical') {
          body = `<h1>Browser access</h1>${history()}`;
        } else {
          body = `<h1>Browser access</h1>${record(grant())}${m.multiple ? record(ctx.data.accessExamples.lisbon, { secondary: true }) : ''}${m.showHistory ? history() : `<div class="ag-audit-history">${button('history', 'Past access')}</div>`}`;
        }
        const size = { larger: 16, largest: 18 }[ctx.settings.get('text.size')] ?? 14;
        ctx.root.innerHTML = `<div class="ag-audit" data-ai-feature="runs" style="--ag-audit-size:${size}px">${body}</div>`;
        ctx.root.scrollTop = scroll;
        projection();
        if (focusFilter) ctx.root.querySelector('[data-audit-filter]')?.focus({ preventScroll: true });
        else if (focusAct) ctx.root.querySelector(`[data-audit="${focusAct}"]${focusGrant ? `[data-grant="${focusGrant}"]` : ''}`)?.focus({ preventScroll: true });
      }
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('[data-audit]'); if (!b) return;
        switch (b.dataset.audit) {
          case 'stop': stop(b.dataset.grant); break;
          case 'activity': viewActivity(); break;
          case 'check': m.checked = true; draw(); ctx.root.querySelector('[data-audit="check"]')?.focus(); break;
          case 'history': m.showHistory = true; m.past = 0; draw(); ctx.root.querySelector('.ag-audit-past [data-audit-status]')?.focus(); break;
          case 'newer': m.past = Math.max(0, m.past - 1); draw(); ctx.root.querySelector('.ag-audit-past [data-audit-status]')?.focus(); break;
          case 'older': m.past = Math.min(ctx.data.pastGrants.length - 1, m.past + 1); draw(); ctx.root.querySelector('.ag-audit-past [data-audit-status]')?.focus(); break;
          case 'run': ctx.go('17d-run-review', {}); break;
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        if (!event.target.matches('[data-audit-filter]')) return;
        m.filter = event.target.value; draw(); ctx.root.querySelector('[data-audit-filter]')?.focus();
      }, { signal: ctx.signal });
      return {
        setState(id) {
          if (m.input !== id) {
            m.input = id; m.state = ({ granted: 'active-lease', 'received-actions': 'action-log', 'received-stopped': 'revoked', 'received-expired': 'expired' })[id] ?? id;
            m.sending = ctx.runAccess !== 'read-only' || id === 'action-log'; m.multiple = id === 'multiple-active';
            m.access = ['granted', 'received-actions', 'received-stopped', 'received-expired'].includes(id) ? window.AstraRuns?.approved : null;
            m.past = 0; m.filter = 'all'; m.activity = m.state === 'action-log'; m.showHistory = false;
            m.stopped.clear(); m.stoppedAt = null; m.checked = false;
          }
          draw();
        },
        update: draw,
        onKey(combo) {
          if (!isEnabled()) return false;
          if (['Alt+Meta+Period', 'Control+Alt+Period'].includes(combo) && liveGrants().length) {
            const selected = ctx.root.contains(document.activeElement) ? document.activeElement.closest('[data-access-id]')?.dataset.accessId : null;
            if (selected && liveGrants().some(g => g.id === selected)) stop(selected); else stopAll();
            return true;
          }
          if (combo === 'Escape') { ctx.go('02-frame', { state: 'rest' }); return true; }
          return false;
        },
        unmount() { window.AstraRuns?.clearAccess?.(ctx); },
      };
    },
  });
})();
