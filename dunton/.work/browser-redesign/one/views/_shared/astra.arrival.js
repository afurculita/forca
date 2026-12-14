// Arrival g: one addressed, flat import flow shared by 00 and 42. API 1.1.
// Facts come from firstRun. Missing host facts fail visibly (R-arrival-g-1).
(() => {
  const esc = DuntonKit.esc;
  const TYPES = [
    { id: 'bookmarks', label: 'Bookmarks', meaning: 'Saved links.' },
    { id: 'history', label: 'History', meaning: 'Sites you visited; reveals browsing activity.' },
    { id: 'passwords', label: 'Passwords', meaning: 'Saved sign-in secrets.', sensitive: true },
    { id: 'cookies', label: 'Cookies', meaning: 'Website data; may sign you in.', sensitive: true },
    { id: 'sessions', count: 'tabs', label: 'Sessions', meaning: 'Open tabs and saved sign-in sessions.', sensitive: true },
    { id: 'extensions', label: 'Extensions', meaning: 'Add-ons that may read or change websites.', sensitive: true },
  ];
  const IMPORT_STATES = [
    ['source', 'Source discovery'], ['selection', 'Choose data'],
    ['confirm-passwords', 'Confirm passwords'], ['confirm-cookies', 'Confirm cookies'],
    ['confirm-sessions', 'Confirm sessions'], ['confirm-extensions', 'Confirm extensions'],
    ['preview', 'Preview the destination and data'], ['plan-unavailable', 'Preview details unavailable'],
    ['running', 'Per-item progress'], ['stopping', 'Stop awaiting confirmation'], ['results', 'Per-item results'],
    ['failed-item', 'Unreadable password items'], ['retrying', 'Retry only failed items'],
    ['cancelled', 'Stopped; completed items retained'], ['nothing', 'Nothing readable'],
    ['destination-unavailable', 'Difficult: destination unavailable'], ['source-changed', 'Source changed'],
  ].map(([id, label]) => ({ id, label }));
  const sessions = new Map();
  const offers = new Map();
  const button = (act, label, primary = false) => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-arrival="${act}" data-focus="action-${act}">${label}</button>`;
  const wrap = (body, title = 'Import from another browser') => `<section class="ag-arrival" data-f6-region tabindex="-1" aria-label="${esc(title)}">${body}</section>`;
  const heading = text => `<h1 tabindex="-1">${esc(text)}</h1>`;
  function preserve(ctx, draw) {
    const old = document.activeElement;
    const key = old && ctx.root.contains(old) ? old.getAttribute('data-focus') : null;
    draw();
    if (key) [...ctx.root.querySelectorAll('[data-focus]')].find(el => el.dataset.focus === key)?.focus({ preventScroll: true });
  }
  function importFlow(ctx, { done, doneLabel = 'Back to browsing', profileId = ctx.profile.id }) {
    const data = ctx.data.firstRun;
    const m = sessions.get(profileId) || {
      source: 0, destination: profileId, selected: new Set(['bookmarks']), approved: new Set(),
      step: null, pending: null, expanded: false, resultMode: false,
    };
    sessions.set(profileId, m);
    let checkpoint = null;
    const source = () => data.sources[m.source] || data.sources[0];
    const destination = () => ctx.data.profiles.find(p => p.id === m.destination)?.name || 'Unavailable Profile';
    const amount = t => source()?.counts[t.count || t.id];
    const receipt = t => data.results.find(r => r.type === t.id);
    const selected = () => TYPES.filter(t => m.selected.has(t.id));
    const exactReceipt = () => m.source === 0;
    const address = () => `<p class="ag-address"><span data-heft="content">${esc(source()?.browser)} · ${esc(source()?.profile)}</span> → <span data-heft="content">${esc(destination())}</span> Profile</p>`;
    const receiptAddress = () => '<p class="ag-address">Import receipt · Source and destination not reported</p>';
    const footer = body => `<div class="ag-actions">${body}</div>`; // the filled button is written last at each call: DOM order is Tab order
    const defaultSelection = () => { m.selected = new Set(['bookmarks']); m.approved.clear(); m.pending = null; };
    const go = (step, focus = true) => {
      m.step = step;
      if (focus) draw(); else preserve(ctx, draw);
      if (focus) ctx.root.querySelector('h1')?.focus();
    };
    const row = (t, value, extra = '') => `<div class="ag-result"><strong>${esc(t.label)}</strong><div>${value}${extra}</div></div>`;
    function confirmation(t) {
      if (!(amount(t) > 0)) return `<div class="ag-confirm"><p>Availability has not been confirmed. ${esc(t.label)} cannot be selected.</p>${footer(button('keep-out', 'Keep out'))}</div>`;
      const specific = { passwords: 'Add saved passwords', cookies: 'Add cookies', sessions: 'Add tabs and sign-in sessions', extensions: 'Add extensions' }[t.id];
      return `<div class="ag-confirm"><p>${specific} to <span data-heft="content">${esc(destination())}</span>?</p>
        ${t.id === 'cookies' ? '<p>They may sign you in.</p>' : t.id === 'extensions' ? '<p>They can change websites.</p>' : ''}
        ${footer(button('keep-out', 'Keep out') + button(`approve:${t.id}`, `Add ${t.id}`))}</div>`;
    }
    function selection() {
      return `${address()}${heading('Choose what to bring')}
        <div class="ag-type-list" data-choice-set aria-label="Data types">${TYPES.map(t => {
          const n = amount(t), reviewing = m.pending === t.id;
          const missing = n === undefined;
          const available = n > 0;
          const label = `<strong>${esc(t.label)}</strong><span>${esc(t.meaning)}</span>`;
          return `${t.id === 'passwords' ? '<p class="ag-meta ag-sensitive">Sign-ins and extensions — each needs your confirmation</p>' : ''}
            <div class="ag-type">${available ? `<label><input type="checkbox" data-type="${t.id}" data-focus="type-${t.id}" aria-label="${t.label}" ${m.selected.has(t.id) ? 'checked' : ''}>${label}</label>` : `<div class="ag-type-static">${label}<span class="ag-meta">${missing ? 'Availability not reported.' : 'Nothing available.'}</span></div>`}
            ${t.id === 'sessions' && available ? '<p class="ag-meta ag-inset">Only tab counts are available; signed-in sessions are not reported.</p>' : ''}
            ${reviewing ? confirmation(t) : ''}</div>`;
        }).join('')}</div>
        <p class="ag-meta">Available: ${TYPES.filter(t => amount(t) > 0).map(t => t.label).join(', ')}. Selected: ${selected().map(t => t.label).join(', ') || 'none'}.</p>
        ${footer(button('source', 'Back') + (selected().length ? button('preview', 'Preview import', true) : '<span>Choose at least one type.</span>'))}`;
    }
    function resultRows(mode) {
      const shown = mode === 'cancelled' ? TYPES.filter(t => t.id === 'bookmarks') : selected();
      return shown.map(t => {
        const r = exactReceipt() ? receipt(t) : null;
        let value;
        if (mode === 'cancelled') value = `Kept. Imported: ${esc(data.cancelled.imported)}. Completed count not reported.`;
        else if (mode === 'running') value = t.id === 'bookmarks' && r ? esc(r.text) : 'Waiting for a result.';
        else value = r ? esc(r.text) : 'No result reported. Completion is unknown.';
        let extra = '';
        if (mode !== 'running' && r?.outcome === 'partial') {
          extra = ` ${button('failed-item', 'View unreadable passwords')}`;
        }
        if (mode !== 'running' && t.id === 'extensions' && r) {
          extra = ` ${button('extension-details', m.expanded ? 'Hide details' : 'View item')}${m.expanded ? '<p>Two extensions have no Dunton match. Their names were not reported.</p>' : ''}`;
        }
        return row(t, value, extra);
      }).join('');
    }
    function draw() {
      let body;
      const step = m.step;
      if (step === 'source') {
        const browsers = [...new Set(data.sources.map(s => s.browser))];
        const s = source();
        body = `${heading('Import from another browser')}<div class="ag-source-grid">
          <label>From<select data-source-browser data-focus="browser" aria-label="Source browser">${browsers.map(b => `<option ${b === s?.browser ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
          <label>Profile<select data-source-profile data-focus="source-profile" aria-label="Source Profile">${data.sources.map((p, i) => p.browser === s?.browser ? `<option value="${i}" ${i === m.source ? 'selected' : ''}>${esc(p.profile)}</option>` : '').join('')}</select></label>
          <label class="ag-destination">To Profile<select data-destination data-focus="destination" aria-label="Destination Profile">${ctx.data.profiles.map(p => `<option value="${esc(p.id)}" ${p.id === m.destination ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
          </div><p class="ag-meta">Only browsers Dunton can read are listed.</p>${footer(button('done', doneLabel) + button('selection', 'Choose data', true))}`;
      } else if (step === 'selection' || step?.startsWith('confirm-')) {
        body = selection();
      } else if (step === 'preview' || step === 'plan-unavailable' || step === 'source-changed') {
        body = `${address()}${heading(step === 'source-changed' ? 'Source data changed' : 'Ready to import')}
          ${step === 'source-changed' ? '<p>Review an updated preview before importing.</p>' : ''}
          ${selected().map(t => row(t, amount(t) === undefined ? 'Count not reported.' : `${amount(t).toLocaleString('en-US')} ${t.id === 'sessions' ? 'open tabs; sign-ins not included' : t.label.toLowerCase()}`)).join('')}
          <p class="ag-meta">Not selected: ${TYPES.filter(t => !m.selected.has(t.id)).map(t => t.label).join(', ') || 'none'}.</p>
          <p>Destination: <span data-heft="content">${esc(destination())}</span>, shared by all its spaces. Nothing becomes Project content or is sent to a model.</p>
          <p ${step === 'plan-unavailable' ? 'role="status"' : ''}>Duplicate and replacement details are unavailable. Nothing will be written until they can be reviewed.</p>
          ${footer(button('selection', 'Back') + button('review-plan', 'Check import preview', true))}`;
      } else if (step === 'running') {
        body = `${receiptAddress()}${heading('Import in progress')}${resultRows('running')}
          ${footer(button('stop', 'Stop import') + '<span class="ag-meta">Completed items will stay.</span>')}`;
      } else if (step === 'stopping') {
        body = `${receiptAddress()}${heading('Stopping import…')}<p>Waiting for the browser to confirm what completed. Completed items will stay.</p>${footer(button('results', 'View available results'))}`;
      } else if (step === 'results') {
        body = `${receiptAddress()}${heading('Import results')}${resultRows('results')}${footer(button('done', 'Done', true))}`;
      } else if (step === 'failed-item' || step === 'retrying') {
        const r = receipt(TYPES.find(t => t.id === 'passwords'));
        body = `${receiptAddress()}${heading('Passwords could not be read')}<p>${esc(r?.text || 'No password result was reported.')}</p>
          <p>${step === 'retrying' ? 'Retry is unavailable. Completed results are kept.' : 'Retry only the two unreadable passwords. Other results stay.'}</p>
          ${footer(button('results', 'Back to results') + (step === 'retrying' ? '' : button('retry', 'Retry unreadable passwords', true)))}`;
      } else if (step === 'cancelled') {
        body = `<p class="ag-address"><span data-heft="content">${esc(data.cancelled.browser)} · ${esc(data.cancelled.at)}</span> · Destination not reported</p>${heading('Import stopped')}${resultRows('cancelled')}<p>Remaining items were not imported.</p>${footer(button('remaining', 'Review remaining items') + button('done', 'Done'))}`;
      } else if (step === 'nothing') {
        body = `${address()}${heading('Nothing to import')}<p>Dunton could not find readable browser data here.</p><p>Nothing was added to <span data-heft="content">${esc(destination())}</span>.</p>${footer(button('source', 'Choose another source') + button('done', doneLabel))}`;
      } else {
        body = `${receiptAddress()}${heading('Import paused')}<p>The destination Profile is unavailable.</p><p>Completed items are kept. No other Profile will be used.</p>${footer(button('results', 'View results') + button('done', doneLabel))}`;
      }
      ctx.root.innerHTML = wrap(body);
    }
    function setState(id) {
      if (!IMPORT_STATES.some(s => s.id === id)) return false;
      if (checkpoint === id) { draw(); return true; }
      const reopening = !checkpoint && id === 'source' && ['running', 'stopping', 'results', 'retrying', 'cancelled'].includes(m.step);
      checkpoint = id;
      if (reopening) { draw(); return true; }
      if (m.step !== id) {
        m.step = id;
        m.pending = id.startsWith('confirm-') ? id.slice(8) : null;
        if (m.pending) m.selected.delete(m.pending);
        if (['running', 'results', 'failed-item', 'retrying', 'destination-unavailable'].includes(id)) {
          // The available recorded batch belongs to the first source only.
          m.source = 0;
          m.selected = new Set(data.results.map(r => r.type));
        }
        if (id === 'cancelled') {
          const index = data.sources.findIndex(s => s.browser === data.cancelled.browser);
          if (index >= 0) m.source = index;
        }
      }
      draw();
      return true;
    }
    function click(act) {
      if (!act) return;
      if (act === 'done') return done();
      if (act === 'keep-out') {
        const id = m.pending; m.pending = null; go('selection', false);
        (ctx.root.querySelector(`[data-type="${id}"]`) || ctx.root.querySelector('h1'))?.focus(); return;
      }
      if (act.startsWith('approve:')) {
        const id = act.slice(8), type = TYPES.find(t => t.id === id);
        if (!type || !(amount(type) > 0)) return;
        m.approved.add(id); m.selected.add(id); m.pending = null;
        go('selection', false); ctx.root.querySelector(`[data-type="${id}"]`)?.focus();
        return ctx.announce(`${id} selected for ${destination()}. Nothing imported yet.`);
      }
      if (act === 'review-plan') { go('plan-unavailable'); return ctx.announce('Import preview is incomplete. Nothing imported.'); }
      if (act === 'retry') { go('retrying'); return ctx.announce('Retry is unavailable. Completed results are kept.'); }
      if (act === 'stop') {
        // No stop acknowledgement exists in API 1.1. Never show the unrelated Arc receipt as this batch.
        go('stopping'); return ctx.announce('Stop requested. Completed items will stay.');
      }
      if (act === 'remaining') { m.selected = new Set(TYPES.filter(t => t.id !== 'bookmarks' && amount(t) > 0 && !t.sensitive).map(t => t.id)); return go('preview'); }
      if (act === 'extension-details') { m.expanded = !m.expanded; return go('results', false); }
      if (IMPORT_STATES.some(s => s.id === act)) return go(act);
    }
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-arrival]');
      if (b) click(b.dataset.arrival);
    }, { signal: ctx.signal });
    ctx.root.addEventListener('change', e => {
      const el = e.target;
      if (el.matches('[data-type]')) {
        const t = TYPES.find(t => t.id === el.dataset.type);
        if (el.checked && t.sensitive && !m.approved.has(t.id)) {
          el.checked = false; m.pending = t.id; go(`confirm-${t.id}`, false);
          ctx.root.querySelector('[data-arrival="keep-out"]')?.focus();
        } else {
          el.checked ? m.selected.add(t.id) : m.selected.delete(t.id);
          if (!el.checked) m.approved.delete(t.id);
          preserve(ctx, draw);
        }
      } else if (el.matches('[data-source-browser], [data-source-profile], [data-destination]')) {
        if (el.matches('[data-source-browser]')) m.source = data.sources.findIndex(s => s.browser === el.value);
        if (el.matches('[data-source-profile]')) m.source = Number(el.value);
        if (el.matches('[data-destination]')) m.destination = el.value;
        defaultSelection(); preserve(ctx, draw);
        ctx.announce('Source or destination changed. Sensitive selections cleared.');
      }
    }, { signal: ctx.signal });
    return {
      setState, update() { if (IMPORT_STATES.some(s => s.id === m.step)) preserve(ctx, draw); },
      onKey(combo) {
        if (combo === 'Escape' && m.pending && ctx.root.contains(document.activeElement)) { click('keep-out'); return true; }
        return false;
      },
      enter() { go(m.step && !['source', 'selection'].includes(m.step) ? m.step : 'source'); },
      active() { return IMPORT_STATES.some(s => s.id === m.step); },
      leave() { m.step = null; },
    };
  }
  window.AstraArrival = { IMPORT_STATES, importFlow, button, wrap, heading, preserve, offers };
})();
