// Astra · 16 Project Knowledge · API 1.1. Every record replaces the list.
// Durable operations here are prototype transitions; no network or Runtime writes.
(() => {
  const { esc } = DuntonKit;
  const ID = '16-knowledge';
  const AI_STATES = new Set(['finding', 'inbox', 'difficult', 'automation', 'automation-failed', 'use-in-run']);
  const STATE_LABELS = [
    ['empty', 'Empty Knowledge · quiet'], ['no-project', 'No Project'], ['browse', 'Browse kept work'],
    ['search', 'Search kept work'], ['command', 'Command search handoff'], ['change-draft', 'Command change draft'],
    ['keep-source', 'Keep this page'], ['keep-selection', 'Keep a selected passage'], ['keep-link', 'Keep only a link'],
    ['save-note', 'Save a note'], ['finding', 'Propose a finding'], ['receipt', 'Capture receipt'],
    ['capture-failed', 'Capture failed, draft retained'], ['inbox', 'Knowledge Inbox'], ['difficult', 'Conflicting replacement review'],
    ['accepted', 'Accepted statement'], ['superseded', 'Superseded statement'], ['expired', 'Expired statement'],
    ['rejected', 'Rejected proposal'], ['duplicate', 'Duplicate source'], ['related', 'Related sources'],
    ['relationship', 'Review a relationship'], ['stale', 'Source changed'], ['conflict', 'Conflicting evidence'],
    ['automation', 'Automation result'], ['automation-failed', 'Partial automation result'], ['use-in-run', 'Exact candidate context'],
    ['shared', 'Shared source handoff'], ['export', 'Export selection review'], ['vault', 'Local file change'],
    ['indexing', 'Search being rebuilt'], ['search-unavailable', 'Search repair failed'], ['runtime-unavailable', 'Records unavailable'],
    ['already-kept', 'Already kept page'], ['record', 'Record details'], ['source', 'Saved source'], ['history', 'Record history'],
  ];
  const PANEL = ['keep-source', 'keep-selection', 'keep-link', 'save-note', 'finding', 'receipt', 'capture-failed', 'already-kept'];
  const slots = Object.fromEntries(PANEL.map(id => [id, 'side-panel']));
  const content = value => `<span data-heft="content">${esc(value ?? '')}</span>`;
  const button = (act, label, primary = false, attrs = '') => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" ${attrs}>${label}</button>`;
  const link = (act, label, attrs = '') => `<button type="button" class="dk-link" data-act="${act}" ${attrs}>${label}</button>`;
  const meta = text => `<p class="kg-meta" data-text="meta">${text}</p>`;
  const actions = html => `<div class="kg-actions">${html}</div>`;
  const back = () => button('back', 'Back');
  const kindLabel = { decision: 'Decision', finding: 'Finding', note: 'Note', memory: 'Remembered', proposal: 'Review', question: 'Question', source: 'Source' };

  const models = new Map();
  const modelFor = key => {
    if (!models.has(key)) models.set(key, {
      query: '', filter: 'All', visible: 3, selected: new Set(), selecting: false,
      itemId: 'ks-1', captureSource: null, returnState: 'browse', returnFocus: null,
      note: '', proposal: '', passage: '', local: [], receipt: null, captureMode: 'page',
      changed: new Map(), paused: false, reviewAction: null, historyFrom: 'record', evidenceOnly: false, fromAction: false,
    });
    return models.get(key);
  };

  Dunton.view({
    id: ID, variant: 'g', name: 'Open the record', familiar: 'new',
    states: STATE_LABELS.map(([id, label]) => ({ id, label })),
    quietState: 'empty', taskState: 'difficult', slot: { default: 'page', ...slots },
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: [], keys: ['Escape'],
    mount(ctx) {
      let modelKey = ctx.contextIds;
      let m = modelFor(modelKey);
      let viewState = '';
      const project = () => ctx.project;
      const projectName = () => project()?.name ?? '';
      const records = () => {
        if (project()?.id !== 'halden') return m.local;
        const sourceRows = (ctx.data.downloads ?? []).filter(x => x.project === project().id).map((x, i) => ({
          id: `source-${i}`, kind: 'source', title: x.name, meta: `${x.size} · ${x.when}`, state: 'kept',
        }));
        return [...(ctx.data.knowledgeStates ?? []), ...sourceRows, ...m.local].filter(x =>
          ctx.ai.on('runs') || x.kind !== 'proposal').map(x => ({ ...x, ...(m.changed.get(x.id) ?? {}) }));
      };
      const record = id => records().find(x => x.id === id) ?? records()[0];
      const selectedWebTab = () => {
        const tab = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId());
        return tab && !tab.view && tab.url ? tab : null;
      };
      const snapshotSource = tab => tab ? Object.freeze({ title: tab.title, url: tab.url, site: tab.site }) : null;
      const source = () => m.captureSource;
      const selectedPassage = () => ctx.data.capture?.url && ctx.data.capture.url === source()?.url ? ctx.data.capture.passage : null;
      const captureEntry = primary => selectedWebTab() ? button('capture', 'Keep current page', primary) : '';
      const run = () => (ctx.data.runs ?? []).find(x => x.id === 'r-412');
      const receipt = () => (ctx.data.receipts ?? []).find(x => x.id === 'rc-3');
      const title = text => `<h1 tabindex="-1">${text}</h1>`;
      const header = () => project() ? `<p class="kg-project">${content(projectName())}</p>` : '';
      const objective = () => project()?.objective ? `<p class="kg-objective">${content(project().objective)}</p>` : '';
      const aiAttrs = 'data-ai-feature="runs"';
      const status = text => `<p class="kg-status" role="status">${text}</p>`;
      const set = (state, focus) => {
        if (focus) m.returnFocus = focus;
        m.fromAction = true;
        ctx.go(ID, { variant: 'g', state });
      };
      const openRecord = id => {
        m.itemId = id; m.returnState = viewState; m.returnFocus = `record-${id}`;
        set('record');
      };
      const sourceLine = () => `<p>${link('provenance', 'Open source and provenance')}</p>`;
      const runLine = () => ctx.ai.on('runs') && run() ? `<p ${aiAttrs}>Suggested by ${content(run().id)} · ${content(run().title)}</p>` : '';
      const availableStates = () => ({
        'ks-1': 'accepted', 'ks-2': 'superseded', 'ks-3': 'accepted', 'ks-4': 'expired',
        'ks-5': 'rejected', 'ks-6': 'duplicate', 'ks-7': 'stale', 'ks-8': 'conflict',
      });
      function recordRow(item) {
        const selected = m.selected.has(item.id);
        return `<li class="kg-row">${m.selecting ? `<label class="kg-check"><input type="checkbox" data-select="${esc(item.id)}" ${selected ? 'checked' : ''} aria-label="Select ${esc(item.title)}"></label>` : ''}
          <div class="kg-row-main"><button type="button" class="kg-title" data-record="${esc(item.id)}" data-focus="record-${esc(item.id)}">${content(item.title)}</button>
          <p class="kg-meta" data-text="meta">${kindLabel[item.kind] ?? 'Record'} · ${content(item.meta)}</p></div>
          ${link('details', 'Details', `data-id="${esc(item.id)}" aria-label="Details for ${esc(item.title)}"`)}</li>`;
      }
      function list() {
        const q = m.query.trim().toLocaleLowerCase();
        const rows = records().filter(x => (!q || `${x.title} ${x.meta}`.toLocaleLowerCase().includes(q)) &&
          (m.filter === 'All' || (m.filter === 'Sources' ? x.kind === 'source' : m.filter === 'Review' ? x.kind === 'proposal' : ['finding', 'memory', 'decision'].includes(x.kind))));
        let intro = '';
        if (viewState === 'indexing') intro = status('Search is being rebuilt. Confirmed records remain available.');
        if (viewState === 'search-unavailable') intro = status(`Search could not be rebuilt. ${link('repair', 'Retry search repair')}`);
        if (viewState === 'command') intro = meta('This Project · Local search');
        const tools = m.selecting
          ? `<p role="status">${m.selected.size} selected</p>${actions(`${ctx.ai.on('runs') && m.selected.size ? button('candidate', 'Review for a Run', false, aiAttrs) : ''}${m.selected.size ? button('export', 'Export selection') : ''}`)}`
          : actions(`${captureEntry(false)}${button('note', 'Save note')}${button('more-actions', 'More', false, 'aria-haspopup="menu"')}`);
        return `${title('Knowledge')}${objective()}${intro}
          <div class="kg-tools"><input type="search" aria-label="Search kept work" placeholder="Search kept work…" value="${esc(m.query)}" data-field="query">
          ${button('filter', `Show: ${esc(m.filter)}`, false, 'aria-haspopup="menu"')}${button('select', m.selecting ? 'Cancel selection' : 'Select')}</div>
          <div data-results><ul class="kg-list">${rows.slice(0, m.visible).map(recordRow).join('')}</ul>
          ${!rows.length ? '<p>No matching kept work.</p>' : ''}
          ${rows.length > m.visible ? link('more', 'Show more') : ''}</div>
          ${tools}`;
      }
      function review() {
        const before = record('ks-2'), after = record('ks-3');
        return `${title('Review a replacement')}<div ${aiAttrs}>
          <div data-result-block></div>${runLine()}${sourceLine()}
          ${meta('Confidence and source revision were not supplied. Acceptance needs the current revision.')}
          <p>Replace ${content(before?.title)} with ${content(after?.title)}.</p>
          <p>The earlier statement stays in History.</p>
          ${actions(`${button('review-menu', 'Review actions', false, 'aria-haspopup="menu"')}${back()}${ctx.data.knowledgeReview?.revision ? button('accept', 'Accept replacement', true) : button('check-revision', 'Check current revision', true)}`)}</div>`;
      }
      function capture() {
        const src = source(), mode = viewState === 'keep-selection' ? 'passage' : viewState === 'keep-link' ? 'link' : m.captureMode;
        if (!src) return `${title('Keep a source')}<p>No source is selected. Return to a web page and choose Keep current page.</p>${button('close', 'Cancel')}`;
        const actualPassage = selectedPassage();
        const choice = mode === 'passage' ? 'Selected passage' : mode === 'link' ? 'Link only' : 'This page';
        return `${title(`Keep in ${content(projectName())}`)}<p>${content(src?.title)}</p>${meta(content(src?.url))}
          <p>Keep: ${choice}</p>${mode === 'passage' ? (actualPassage ? `<blockquote>${content(actualPassage)}</blockquote>` : '<p>No passage was supplied. Select text on the source page before keeping a passage.</p>') : ''}
          <p>${mode === 'passage' ? 'Saves the exact passage and its source link.' : mode === 'link' ? 'Saves only the link.' : 'Saves a captured copy of this page and its source link.'}</p>
          ${actions(`${button('close', 'Cancel')}${mode !== 'passage' || actualPassage ? button('save-capture', `Keep ${mode === 'passage' ? 'passage' : mode === 'link' ? 'link' : 'page'}`, true, `data-mode="${mode}"`) : button('source', 'Open source')}`)}`;
      }
      function historical(state) {
        const ids = { accepted: 'ks-3', superseded: 'ks-2', expired: 'ks-4', rejected: 'ks-5' };
        const item = record(m.itemId !== 'ks-1' && viewState === 'record' ? m.itemId : ids[state]);
        if (!item) return `${title('Record unavailable')}${back()}`;
        return `${title(content(item.title))}${meta(content(item.meta))}
          ${state === 'superseded' ? `<p>Replacement: ${link('replacement', content(record(item.replacedBy)?.title))}</p>` : sourceLine()}
          ${actions(`${button('history', 'History')}${['accepted', 'expired'].includes(state) ? button('draft', 'Propose a replacement') : ''}${back()}`)}`;
      }
      function render() {
        if (AI_STATES.has(viewState) && !ctx.ai.on('runs')) { ctx.root.replaceChildren(); return; }
        let body = '';
        if (viewState === 'no-project' || !project()) body = `${title('Project Knowledge')}<p>Choose a Project to see its kept sources and notes.</p>${button('home', 'Open Project Home', true)}`;
        else if (viewState === 'empty') body = `${title('Knowledge')}<p>Keep useful sources, notes, decisions and findings here.</p>${actions(`${button('note', 'Save note')}${captureEntry(true)}`)}`;
        else if (['browse', 'search', 'command', 'indexing', 'search-unavailable'].includes(viewState)) body = list();
        else if (['keep-source', 'keep-selection', 'keep-link'].includes(viewState)) body = capture();
        else if (viewState === 'save-note') body = `${title('Save a note')}<label class="kg-field">Note<textarea data-field="note" rows="6">${esc(m.note)}</textarea></label><p>Saves your note in this Project.</p>${actions(`${button('close', 'Cancel')}${button('save-note', 'Save note', true)}`)}`;
        else if (viewState === 'change-draft') body = `${title('Change a remembered statement')}${sourceLine()}${meta(`Statement ${content(record('ks-2')?.id)} · Source revision unavailable`)}<p>Current: ${content(record('ks-2')?.title)}</p><label class="kg-field">Proposed replacement<textarea data-field="proposal" rows="3">${esc(m.proposal)}</textarea></label><p>Creates a proposal for review.</p>${actions(`${button('back', 'Cancel')}${button('save-proposal', 'Save proposal', true)}`)}`;
        else if (viewState === 'finding') body = `${title('Propose a finding')}<div ${aiAttrs}><div data-result-block></div>${runLine()}${sourceLine()}<p>Adds a finding to Review.</p>${actions(`${button('close', 'Cancel')}${button('save-finding', 'Save proposal', true)}`)}</div>`;
        else if (viewState === 'receipt') body = `${title(`Saved in ${content(projectName())}`)}${m.receipt ? `<p>${esc(m.receipt.effect)}</p>${meta(content(m.receipt.title))}` : `<p>Capture receipt unavailable. No confirmed capture is shown.</p>`}${actions(`${button('browse', 'Open in Knowledge')}${m.receipt ? button('receipt-detail', 'Receipt') + button('undo-write', 'Undo') : ''}${button('close', 'Close')}`)}`;
        else if (viewState === 'capture-failed') body = `${title('Could not save this passage')}<p>Nothing was added. Your selection is still here.</p>${selectedPassage() ? `<blockquote>${content(selectedPassage())}</blockquote>` : ''}${actions(`${button('close', 'Cancel')}${button('retry-capture', 'Retry', true)}`)}`;
        else if (viewState === 'inbox' || viewState === 'difficult') body = review();
        else if (['accepted', 'superseded', 'expired', 'rejected'].includes(viewState)) body = historical(viewState);
        else if (viewState === 'record') {
          const item = record(m.itemId);
          body = item ? `${title(content(item.title))}${meta(`${kindLabel[item.kind] ?? 'Record'} · ${content(item.meta)}`)}${sourceLine()}${meta(`Record ${content(item.id)} · Revision unavailable`)}${actions(`${button('inspect-state', 'Review status')}${button('history', 'History')}${button('draft', 'Propose a replacement')}${back()}`)}` : `${title('Record unavailable')}${back()}`;
        } else if (viewState === 'duplicate' || viewState === 'related' || viewState === 'relationship') {
          body = `${title(viewState === 'duplicate' ? 'This source may already be kept' : viewState === 'related' ? 'These sources may be related' : 'Add a relationship')}
            <p>${content(record('ks-6')?.title)}</p>${meta(content(record('ks-6')?.meta))}
            <p>${link('earlier', 'Open earlier record')} · ${link('newer', 'Open new record')}</p>
            ${viewState === 'relationship' ? '<p>Adds a relationship. Both sources stay unchanged.</p>' : '<p>Both records remain until you choose what to do.</p>'}
            ${actions(`${back()}${viewState === 'relationship' ? button('add-relationship', 'Add relationship', true) : button('keep-both', 'Keep both') + button('related', 'Link as related')}`)}`;
        } else if (viewState === 'stale') body = `${title('This source may have changed')}<p>${content(record('ks-7')?.title)}</p>${meta(content(record('ks-7')?.meta))}<p>The saved statement has not changed.</p>${actions(`${button('keep-both', 'Keep saved copy')}${back()}${button('compare-source', 'Compare saved and current', true)}`)}`;
        else if (viewState === 'conflict') body = `${title('Sources disagree about retention')}<blockquote>${content(record('ks-8')?.title)}</blockquote>${meta(content(record('ks-8')?.meta))}<p>${link('saved-record', 'Open saved source')} · ${link('conflicting-source', 'Open conflicting source')}</p><p>Both statements remain until you review a replacement.</p>${actions(`${button('leave', 'Leave unresolved')}${back()}${button('draft', 'Propose a replacement', true)}`)}`;
        else if (viewState === 'automation' || viewState === 'automation-failed') body = `${title(content(run()?.title))}<div ${aiAttrs}>${viewState === 'automation' ? `<p>${content(run()?.detail)} · Nothing accepted yet.</p>` : '<p>The check stopped before completion. Completed work can still be reviewed.</p>'}${meta(content(receipt()?.at))}${actions(`${button('run-receipt', 'Receipt')}${viewState === 'automation' ? button('automation-details', 'Check details') : button('candidate', 'Prepare retry')}${back()}${button('inbox', viewState === 'automation' ? 'Review changes' : 'Review partial result', true)}`)}</div>`;
        else if (viewState === 'use-in-run') {
          const chosen = records().filter(x => m.selected.has(x.id));
          body = `${title('Selected for review')}<div ${aiAttrs}><ul class="kg-selection">${chosen.map(x => `<li><label><input type="checkbox" checked data-select="${esc(x.id)}"> ${content(x.title)}</label>${meta(`Record ${content(x.id)} · Exact revision must be confirmed`)}</li>`).join('')}</ul>${!chosen.length ? '<p>No records selected.</p>' : '<p>This selection cannot be passed to Run review yet. It stays here; choose the records again in Run review.</p>'}${actions(`${chosen.length ? button('review-run', 'Open Run review') : ''}${button('back', 'Cancel')}`)}</div>`;
        } else if (viewState === 'shared') {
          const d = ctx.data.domains?.[0], rule = d?.rules?.[0], version = rule?.versions?.at(-1);
          body = `${title('Shared source')}<p>${content(rule?.title)}</p>${meta(`${content(d?.name)} · ${content(d?.org)} · Version ${version?.v ?? 'unavailable'}`)}<p>Open shared knowledge to choose this exact version and check its rights.</p>${actions(`${back()}${button('domain', 'Open shared knowledge', true)}`)}`;
        } else if (viewState === 'export') {
          const chosen = records().filter(x => m.selected.has(x.id));
          body = `${title('Export selection review')}<ul class="kg-selection">${chosen.map(x => `<li>${content(x.title)}${meta('Project-owned record · Selected')}</li>`).join('')}</ul>${!chosen.length ? '<p>No records selected.</p>' : '<p>This selection cannot be passed to destination review yet. It stays here; choose the records again there.</p>'}${actions(`${chosen.length ? button('destination', 'Open destination review') : button('browse', 'Choose records')}${button('back', 'Cancel')}`)}`;
        } else if (viewState === 'vault') body = `${title('Project folder')}<p>${content(ctx.data.vaultEdit?.file)} changed in another editor.</p>${meta(content(ctx.data.vaultEdit?.at))}<p>The accepted decision has not changed.</p><div class="kg-comparison"><p>Saved: ${content(ctx.data.vaultEdit?.before)}</p><p>Proposed: ${content(ctx.data.vaultEdit?.after)}</p></div>${actions(`${button('folder', 'Open folder')}${back()}${button('file-review', 'Review file change', true)}`)}`;
        else if (viewState === 'runtime-unavailable') body = `${title('Current records are unavailable')}<p>The saved list is not confirmed current. Editing is unavailable until the connection returns.</p>${actions(`${back()}${button('reconnect', 'Reconnect', true)}`)}`;
        else if (viewState === 'already-kept') {
          const kept = ctx.data.bookmarks?.studio?.find(x => x.type === 'kept');
          body = `${title('Kept in this Project')}${kept ? `<p>${content(kept.title)}</p>${meta(content(kept.meta))}` : `<p>${content(record('ks-3')?.title)}</p>${meta(content(record('ks-3')?.meta))}`}<p>${link('saved-record', 'Open saved record')}</p><p>Page-change and citation details are unavailable.</p>${actions(`${button('browse', 'Open in Knowledge')}${button('close', 'Close')}`)}`;
        } else if (viewState === 'source') body = m.evidenceOnly
          ? `${title('Source and provenance')}<p>${content(record(m.itemId)?.title)}</p>${meta(content(record(m.itemId)?.meta))}<p>The original source link and immutable revision are not supplied.</p>${actions(back())}`
          : source() ? `${title(content(source().title))}${meta(content(source().url))}<div class="kg-source" data-source-region></div>${actions(`${button('open-source-tab', 'Open source page')}${back()}`)}` : `${title('Source unavailable')}<p>No source page was selected.</p>${back()}`;
        else if (viewState === 'history') {
          const item = record(m.itemId);
          body = `${title('History')}<p>${content(item?.title)}</p>${meta(content(item?.meta))}${item?.replacedBy ? `<p>${link('replacement', `Replacement: ${content(record(item.replacedBy)?.title)}`)}</p>` : ''}<p>Earlier revisions are not supplied in this record.</p>${actions(back())}`;
        }
        ctx.root.innerHTML = `<section class="kg ${PANEL.includes(viewState) ? 'kg-panel' : ''}">${viewState !== 'no-project' ? header() : ''}${body}</section>`;
        const region = ctx.root.querySelector('[data-result-block]');
        if (region && ctx.ai.on('runs')) region.append(ctx.contentRegion('run-output', {
          blocks: [(ctx.data.runOutputs?.['r-412'] ?? [])[viewState === 'finding' ? 1 : 3]].filter(Boolean),
        }));
        const sourceRegion = ctx.root.querySelector('[data-source-region]');
        if (sourceRegion && source()) sourceRegion.append(ctx.contentRegion('web-page', source()));
      }
      const close = () => ctx.summoned ? ctx.close() : set(m.returnState || 'browse');
      const localWrite = (kind, titleText, effect) => {
        const previous = [...m.local];
        const id = `local-${m.local.length + 1}`;
        const savedSource = kind === 'source' ? source() : null;
        m.local.push({ id, title: titleText, kind, state: kind === 'proposal' ? 'review' : 'kept', source: savedSource, meta: `Saved by you · ${ctx.clock.label}` });
        m.receipt = { title: titleText, effect, previous, id, source: savedSource };
        set('receipt'); ctx.announce(effect);
      };
      ctx.root.addEventListener('input', event => {
        const field = event.target.dataset.field;
        if (!field) return;
        m[field] = event.target.value;
        if (field === 'query') {
          const start = event.target.selectionStart;
          render(); const input = ctx.root.querySelector('[data-field="query"]');
          input?.focus(); if (start !== null && input?.type !== 'search') input?.setSelectionRange(start, start);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        const id = event.target.dataset.select;
        if (!id) return;
        if (event.target.checked) m.selected.add(id); else m.selected.delete(id);
        render(); ctx.root.querySelector(`[data-select="${id}"]`)?.focus(); ctx.announce(`${m.selected.size} selected`);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const b = event.target.closest('button'); if (!b || !ctx.root.contains(b)) return;
        if (b.dataset.record) return openRecord(b.dataset.record);
        const act = b.dataset.act;
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'close') return close();
        if (act === 'back') {
          const dest = viewState === 'history' ? m.historyFrom : m.returnState;
          set(dest === viewState ? 'browse' : dest || 'browse'); return;
        }
        if (act === 'browse') return set('browse');
        if (act === 'details') return openRecord(b.dataset.id);
        if (act === 'more') { m.visible += 3; render(); return; }
        if (act === 'select') { m.selecting = !m.selecting; if (!m.selecting) m.selected.clear(); render(); return; }
        if (act === 'filter') return ctx.openMenu(['All', 'Sources', 'Remembered', ...(ctx.ai.on('runs') ? ['Review'] : [])].map(label => ({ label, role: 'menuitemradio', checked: m.filter === label })), {
          at: b, label: 'Show kept work', onPick: item => { m.filter = item.label; render(); ctx.root.querySelector('[data-act="filter"]')?.focus(); ctx.announce(`Showing ${item.label.toLowerCase()}`); },
        });
        if (act === 'more-actions') return ctx.openMenu([
          { label: 'Shared knowledge', act: 'shared' }, { label: 'Project folder', act: 'vault' },
          ...(ctx.ai.on('runs') ? [{ label: 'Review proposed changes', act: 'inbox' }] : []),
        ], { at: b, label: 'More Knowledge actions', onPick: item => set(item.act) });
        if (act === 'capture') {
          const tab = selectedWebTab();
          if (!tab) { ctx.announce('Choose a web page before keeping it.'); return; }
          m.captureSource = snapshotSource(tab); m.returnState = viewState; m.captureMode = 'page';
          return set('keep-source');
        }
        if (act === 'note') { m.returnState = viewState; return set('save-note'); }
        if (act === 'save-note') { if (!m.note.trim()) { ctx.root.querySelector('textarea')?.focus(); ctx.announce('Write a note before saving.'); return; } return localWrite('note', m.note, 'Your note was saved.'); }
        if (act === 'save-capture') {
          const src = source(); if (!src) return;
          if (b.dataset.mode === 'passage' && !selectedPassage()) return;
          return localWrite('source', src.title, b.dataset.mode === 'link' ? 'The source link was kept.' : b.dataset.mode === 'passage' ? 'The selected passage and source link were kept.' : 'The page and source link were kept.');
        }
        if (act === 'retry-capture') return set('keep-selection');
        if (act === 'receipt-detail') return ctx.openMenu([{ heading: m.receipt.effect }, { heading: m.receipt.title }, { label: 'Open saved record', act: 'saved' }], {
          at: b, label: 'Save receipt', onPick: () => { m.itemId = m.receipt.id; set('record'); },
        });
        if (act === 'undo-write') { m.local = m.receipt?.previous ?? m.local; m.receipt = null; ctx.announce('Save undone.'); return set('browse'); }
        if (act === 'source') { m.evidenceOnly = false; m.returnState = viewState; return set('source'); }
        if (act === 'provenance' || act === 'compare-source') {
          const savedSource = record(m.itemId)?.source;
          m.evidenceOnly = !savedSource;
          if (savedSource) m.captureSource = savedSource;
          m.returnState = viewState; return set('source');
        }
        if (act === 'open-source-tab') { if (source()) ctx.shell.tabs.open(source()); return; }
        if (act === 'draft') { m.returnState = viewState; m.proposal ||= record('ks-3')?.title ?? ''; return set('change-draft'); }
        if (act === 'save-proposal') {
          if (!m.proposal.trim()) { ctx.root.querySelector('textarea')?.focus(); return; }
          return localWrite('proposal', m.proposal, 'A proposal was added to Review. Accepted work is unchanged.');
        }
        if (act === 'save-finding') return localWrite('proposal', record('ks-3')?.title ?? '', 'A finding was added to Review. Nothing was accepted.');
        if (act === 'accept') {
          if (!ctx.data.knowledgeReview?.revision) return;
          m.changed.set('ks-2', { state: 'replaced', replacedBy: 'ks-3' });
          m.changed.set('ks-3', { state: 'accepted' }); m.itemId = 'ks-3';
          set('accepted'); ctx.announce('Replacement accepted. The earlier statement remains in History.'); return;
        }
        if (act === 'check-revision') { ctx.announce('Current revision is unavailable. The proposal stays in Review.'); return ctx.toast('Current revision unavailable. Nothing accepted.'); }
        if (act === 'review-menu') return ctx.openMenu([
          { label: 'Edit proposal', act: 'edit' }, { label: 'Reject proposal', act: 'reject' }, { label: 'Review later', act: 'later' }, { label: 'Propose a replacement', act: 'edit' },
        ], { at: b, label: 'Review actions', onPick: item => {
          if (item.act === 'edit') { m.proposal = record('ks-3')?.title ?? ''; set('change-draft'); }
          else if (item.act === 'reject') { m.changed.set('ks-3', { state: 'rejected' }); ctx.toast('Proposal rejected. Accepted work is unchanged.'); set('browse'); }
          else { ctx.toast('Left in Review.'); set('browse'); }
        } });
        if (act === 'history') { m.historyFrom = viewState; return set('history'); }
        if (act === 'inspect-state') return set(availableStates()[m.itemId] ?? 'accepted');
        if (act === 'replacement') { m.itemId = 'ks-3'; return set('accepted'); }
        if (act === 'earlier' || act === 'newer') { m.itemId = act === 'earlier' ? 'ks-6' : 'ks-3'; m.returnState = viewState; return set('record'); }
        if (act === 'related') return set('relationship');
        if (act === 'add-relationship') { ctx.toast('Relationship added. Both source records are unchanged.'); return set('browse'); }
        if (act === 'keep-both' || act === 'leave') { ctx.toast(act === 'leave' ? 'Left unresolved. Both statements remain.' : 'Saved records kept unchanged.'); return set('browse'); }
        if (act === 'saved-record') { m.itemId = viewState === 'conflict' ? 'ks-8' : 'ks-3'; m.returnState = viewState; return set('record'); }
        if (act === 'conflicting-source') {
          const page = ctx.data.loads?.month3?.['studio-halden']?.find(x => /MOB-91/.test(x.title));
          if (page) ctx.shell.tabs.open(page); else ctx.toast('This source is unavailable. The conflict remains unresolved.'); return;
        }
        if (act === 'inbox') return set('inbox');
        if (act === 'run-receipt') return ctx.openMenu([
          { heading: receipt()?.id ?? 'Receipt unavailable' }, { heading: receipt()?.what ?? 'No receipt supplied' }, { heading: receipt()?.at ?? '' },
          { label: 'Open activity', act: 'activity' },
        ], { at: b, label: 'Run receipt', onPick: () => ctx.go('17e-health', {}) });
        if (act === 'automation-details') return ctx.openMenu([
          { heading: run()?.title ?? '' }, { heading: 'Trigger, source selection, budget and sending permissions must be reviewed before changing this check.' },
          { label: 'Open check record', act: 'open' },
        ], { at: b, label: 'Check details', onPick: () => ctx.go('17d-run-review', {}) });
        if (act === 'candidate') { m.returnState = viewState; return set('use-in-run'); }
        if (act === 'review-run') return ctx.go('17d-run-review', {});
        if (act === 'domain') return ctx.go('18-domains', { variant: 'g' });
        if (act === 'export') { m.returnState = viewState; return set('export'); }
        if (act === 'destination') return ctx.go('25-export-sync', {});
        if (act === 'folder' || act === 'file-review') return ctx.go('26-vault', {});
        if (act === 'repair' || act === 'reconnect') { ctx.announce('Confirmed records are available again.'); return set('browse'); }
      }, { signal: ctx.signal });
      return {
        setState(state) {
          const changed = viewState !== state;
          viewState = state;
          if (changed) {
            // Direct review checkpoints may choose an explicit example from this space.
            // Invoked capture always uses the selected tab snapshot, retained across slot remounts.
            if (['keep-source', 'keep-selection', 'keep-link', 'capture-failed'].includes(state) && !m.fromAction && !m.captureSource) {
              const chosenExample = project()?.id === 'halden'
                ? (ctx.data.views?.[ctx.space.id] ?? []).find(x => x.site === 'onfido')
                : null;
              m.captureSource = snapshotSource(chosenExample);
            }
            if ((state === 'search' || state === 'command') && !m.query && !m.fromAction) m.query = 'monthly';
            if (state === 'change-draft' && !m.proposal) m.proposal = record('ks-3')?.title ?? '';
            if (['use-in-run', 'export'].includes(state) && !m.selected.size && !m.selecting && !m.fromAction) { m.selected.add('ks-2'); m.selected.add('ks-3'); }
            const ids = { accepted: 'ks-3', superseded: 'ks-2', expired: 'ks-4', rejected: 'ks-5', conflict: 'ks-8', stale: 'ks-7' };
            if (ids[state]) m.itemId = ids[state];
          }
          m.fromAction = false;
          render();
          if (changed) {
            const input = ['save-note', 'change-draft'].includes(state) ? ctx.root.querySelector('textarea') : ['search', 'command'].includes(state) ? ctx.root.querySelector('input[type="search"]') : null;
            const returning = state === m.returnState && m.returnFocus ? ctx.root.querySelector(`[data-focus="${m.returnFocus}"]`) : null;
            (returning ?? input ?? ctx.root.querySelector('h1'))?.focus();
          }
        },
        update() {
          if (modelKey !== ctx.contextIds) { modelKey = ctx.contextIds; m = modelFor(modelKey); }
          if (!ctx.ai.on('runs')) { m.selected.clear(); m.selecting = false; }
          render();
        },
        onKey(combo) {
          if (combo === 'Escape' && PANEL.includes(viewState)) { close(); return true; }
          return false;
        },
      };
    },
  });
})();
