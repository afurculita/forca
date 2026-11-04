// Astra · explicit source, explicit target, then one complete preview.
(() => {
  const { esc } = DuntonKit;
  const ID = '19-provider-binding', models = new Map();
  const STATES = [
    ['rest', 'No provider Project connected'], ['source-selected', 'Source selected; choose a destination'],
    ['destination', 'Name the Dunton destination'], ['preview', 'Review separate import scopes'], ['difficult', 'Selected references with guidance and file scope'],
    ['selection', 'Select current conversation references'], ['messages', 'Message scope'],
    ['description', 'Project description scope'], ['instructions', 'Project instructions scope'], ['files', 'File scope'],
    ['access-review', 'Exact access review'], ['bound', 'Reference import result'], ['imported', 'Material import result'],
    ['existing', 'Source already connected'], ['independent', 'Independent import destination'],
    ['refresh', 'Explicit refresh preview'], ['manual', 'Manual links only'],
    ['disconnected', 'Connection lost'], ['error', 'Could not confirm access'],
    ['deleted', 'Externally deleted'], ['inaccessible', 'Access denied; existence unknown'],
    ['paused', 'Paused for this Project'], ['unlink', 'Unlink confirmation'], ['unlinked', 'Unlinked; local work kept'],
    ['archive', 'Archive unavailable connection'], ['archived', 'Connection hidden from active list'],
    ['receipt', 'Inspect the exact receipt'], ['export', 'Choose a provider export'], ['manual-preview', 'Review a supplied link'], ['manual-saved', 'Manual link kept'],
  ].map(([id, label]) => ({ id, label }));
  const content = text => `<span data-heft="content">${esc(text ?? '')}</span>`;
  const btn = (act, label, primary = false, attrs = '') => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" ${attrs}>${esc(label)}</button>`;
  const enabled = ctx => ctx.ai.on('provider') && ctx.ai.on('threads');
  const scopeLabel = value => ({ none: 'None', link: 'Link only', source: 'Import as source', proposal: 'Propose Project guidance change' })[value];
  Dunton.view({
    id: ID, variant: 'g', name: 'Open the record', familiar: 'new',
    states: STATES, quietState: 'rest', taskState: 'difficult',
    slot: { default: 'page', unlink: 'dialog', archive: 'dialog' },
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['ai.feature.provider'], keys: ['Escape'],
    mount(ctx) {
      const model = () => {
        if (!models.has(ctx.contextIds)) models.set(ctx.contextIds, {
          url: '', mode: 'manual', destinationKind: '', destinationId: ctx.project?.id ?? '', newName: '',
          selected: new Set(), files: new Set(), messages: 'none', description: 'link', instructions: 'link',
          query: '', limit: 5, error: '', fileName: '', back: 'rest', returnFocus: '', paused: false, unlinked: false, archived: false, sourceId: null, manualRecord: null,
        });
        return models.get(ctx.contextIds);
      };
      let m = model(), state = ctx.state;
      const binding = () => ctx.data.bindings.find(b => b.id === m.sourceId) ?? ctx.data.bindings.find(b => b.project === ctx.project?.id);
      const provider = () => ctx.data.sites[binding().provider]?.name ?? binding().provider;
      const project = () => ctx.data.projects.find(p => p.id === m.destinationId);
      const targetName = () => m.destinationKind === 'new' ? m.newName.trim() || 'Unnamed new Project' : project()?.name ?? 'No destination chosen';
      const selected = () => binding().conversations.filter(c => m.selected.has(c.id) && !c.unavailable && !c.alreadyIn);
      const go = (id, returnFocus = '') => { m.returnFocus = returnFocus; ctx.go(ID, { variant: 'g', state: id }); };
      const back = () => go(m.back, m.returnFocus);
      const preserveFocusDraw = selector => { draw(); ctx.root.querySelector(selector)?.focus(); };
      const path = () => `<p class="pg-source">From ${content(provider())} / ${content(binding().name)}</p><p>Into ${m.destinationKind === 'new' ? esc(targetName()) : content(targetName())}</p>`;
      const settingsEntry = () => `<p class="pg-settings" data-setting-entry="ai.feature.provider">${btn('settings', 'Provider conversations settings')}<span data-text="meta">${esc(ctx.settings.explain('ai.feature.provider').text)}</span></p>`;
      const recordActions = () => `${btn('actions', 'Project connection actions', false, 'aria-haspopup="menu"')}${settingsEntry()}`;
      const choices = (name, values, value) => `<fieldset><legend>${esc(name)}</legend>${values.map(([v, label]) => `<label class="pg-radio"><input type="radio" name="scope" value="${v}" ${v === value ? 'checked' : ''}>${esc(label)}</label>`).join('')}</fieldset>`;
      const effect = () => {
        const parts = [`Adds ${selected().length} saved ${selected().length === 1 ? 'link' : 'links'}. No conversations open.`, m.messages === 'none' ? 'No messages are copied.' : 'Selected messages require a supported import.'];
        if (m.description === 'source') parts.push('Description becomes a source copy.');
        if (m.instructions === 'source') parts.push('Instructions become a source copy.');
        if (m.instructions === 'proposal') parts.push('Instructions become a proposal for Project guidance review.');
        if (m.files.size) parts.push(`${m.files.size} file copies requested.`);
        return parts.join(' ');
      };
      function draw() {
        m = model(); ctx.root.replaceChildren();
        if (!enabled(ctx)) {
          if (!['unlink', 'archive'].includes(state)) {
            const ordinary = ctx.shell.tabs.list().find(t => !t.view && !['claude', 'chatgpt'].includes(t.site));
            if (ordinary) ctx.root.append(ctx.contentRegion('web-page', { tabId: ordinary.id }));
          }
          return;
        }
        const b = binding();
        if (!b && !['rest', 'export', 'manual-preview', 'manual-saved'].includes(state)) {
          ctx.root.innerHTML = `<section class="pg" data-ai-feature="provider"><h1 tabindex="-1">Choose a provider source</h1><p>No provider Project is connected to ${content(ctx.project?.name ?? '')}.</p>${btn('connection', 'Choose a source')}${btn('manual-source', 'Use a manual link')}</section>`;
          return;
        }
        const who = b ? provider() : '', count = b ? selected().length : 0;
        let heading = '', body = '', focusHeading = true;
        if (state === 'rest') {
          heading = 'Connect a provider Project'; focusHeading = false;
          body = `<p>Your Dunton Project keeps the work. The provider keeps its original.</p><label class="pg-field">Project link<input type="url" aria-label="Project link" placeholder="Paste a provider Project link…" value="${esc(m.url)}" autocomplete="off"></label><div class="pg-actions">${btn('choose-export', 'Choose export file')}${btn('connection', 'Use supported connection')}${btn('preview-link', 'Preview link', true)}</div>`;
        } else if (state === 'manual-preview') {
          heading = 'Review the supplied link';
          body = `<p class="pg-url">${esc(m.url)}</p><p>The provider Project name and contents have not been inspected.</p><label class="pg-field">Dunton Project<select aria-label="Dunton Project"><option value="">Choose a Project</option>${ctx.data.projects.filter(p => !p.archived).map(p => `<option value="${esc(p.id)}" ${p.id === m.destinationId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><p>Keeps this Project link only. No conversations, messages or files are read. No provider connection is used.</p><div class="pg-actions">${btn('rest', 'Back')}${btn('save-manual', 'Keep this link', true)}</div>`;
        } else if (state === 'manual-saved') {
          heading = m.manualRecord ? 'Project link kept' : 'No link has been kept';
          body = m.manualRecord ? `<p class="pg-url">${esc(m.manualRecord.url)}</p><p>Kept in ${content(ctx.data.projects.find(p => p.id === m.manualRecord.project)?.name)} · ${esc(m.manualRecord.at)}</p><p>Link only. No provider contents copied.</p>${btn('undo-manual', 'Undo')}${btn('manual-source', 'Add another link')}` : '<p>Review a supplied link before keeping it.</p>' + btn('manual-source', 'Add a link');
        } else if (state === 'export') {
          heading = 'Choose a provider export'; focusHeading = false;
          body = `<p>An export is read only when you select it. The preview names what would be added.</p><label class="pg-field">Export file<input type="file" aria-label="Export file" accept=".json,.zip,.html"></label>${m.fileName ? `<p>${esc(m.fileName)}</p><p>This export cannot be inspected yet. No contents have been copied.</p>` : ''}${btn('rest', 'Back')}`;
        } else if (state === 'source-selected') {
          heading = 'Where should this work live?';
          body = `<p>From ${content(who)} / ${content(b.name)}</p>${m.url ? `<p class="pg-url">${esc(m.url)}</p>` : '<p class="pg-meta" data-text="meta">Provider Project URL not supplied.</p>'}<fieldset><legend>Keep in Dunton</legend><label class="pg-radio"><input type="radio" name="destination-kind" value="new" ${m.destinationKind === 'new' ? 'checked' : ''}>Create a new Project</label><label class="pg-radio"><input type="radio" name="destination-kind" value="existing" ${m.destinationKind === 'existing' ? 'checked' : ''}>Choose an existing Project</label></fieldset><div class="pg-actions">${btn('rest', 'Back')}${btn('choose-destination', 'Choose destination', true)}</div>`;
        } else if (['destination', 'independent'].includes(state)) {
          heading = state === 'independent' ? 'Import independently elsewhere' : 'Choose the Dunton Project';
          const available = ctx.data.projects.filter(p => !p.archived && (state !== 'independent' || p.id !== b.project));
          body = `<p>From ${content(who)} / ${content(b.name)}</p>${state === 'independent' ? '<p>A separate target needs its own selection and access review.</p>' : ''}${m.destinationKind === 'new' && state !== 'independent' ? `<label class="pg-field">New Project name<input type="text" aria-label="New Project name" value="${esc(m.newName)}"></label><p>The Project is created only after the final preview is accepted.</p>` : `<label class="pg-field">Dunton Project<select aria-label="Dunton Project"><option value="">Choose a Project</option>${available.map(p => `<option value="${esc(p.id)}" ${p.id === m.destinationId ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`}<div class="pg-actions">${btn('source-selected', 'Back')}${btn('preview', 'Review scope', true)}</div>`;
        } else if (state === 'preview' || state === 'difficult') {
          heading = 'Review what will be kept';
          body = `${path()}<p class="pg-meta" data-text="meta">Direction: Into Dunton when you request it · ${m.mode === 'manual' ? 'Manual references' : 'Read access requires review'}</p><dl class="pg-scopes"><div><dt>Threads</dt><dd>${count} of ${b.conversations.length} current references ${btn('selection', 'Review selection')}</dd></div><div><dt>Messages</dt><dd>${esc(scopeLabel(m.messages))}${btn('messages', 'Change messages')}</dd></div><div><dt>Project description</dt><dd>${esc(scopeLabel(m.description))}${btn('description', 'Change description')}</dd></div><div><dt>Project instructions</dt><dd>${esc(scopeLabel(m.instructions))}${btn('instructions', 'Change instructions')}</dd></div><div><dt>Files</dt><dd>${m.files.size ? `${m.files.size} selected` : 'None'}${btn('files', 'Change files')}</dd></div></dl><p class="pg-effect">${esc(effect())}</p><div class="pg-actions">${btn('destination', 'Back')}${btn('access-review', `Review access and ${count ? `add ${count} references` : 'selected scope'}`, true)}</div>`;
        } else if (state === 'selection') {
          heading = 'Select references';
          const matches = b.conversations.filter(c => c.title.toLocaleLowerCase().includes(m.query.toLocaleLowerCase()));
          body = `<p><span class="pg-count" role="status">${count} of ${b.conversations.length} selected</span></p><label class="pg-field">Find conversation<input type="search" aria-label="Find conversation" value="${esc(m.query)}" autocomplete="off"></label><ul class="pg-references" data-choice-set>${matches.slice(0, m.limit).map(c => `<li>${c.unavailable ? `${content(c.title)}<p class="pg-meta" data-text="meta">Unavailable ${btn(`unavailable:${c.id}`, 'Details')}</p>` : c.alreadyIn ? `${content(c.title)}<p class="pg-meta" data-text="meta">Already in ${content(ctx.data.projects.find(p => p.id === c.alreadyIn)?.name ?? c.alreadyIn)} ${btn(`existing:${c.id}`, 'Open existing')}</p>` : `<label><input type="checkbox" data-reference="${esc(c.id)}" ${m.selected.has(c.id) ? 'checked' : ''}>${content(c.title)}</label>`}</li>`).join('')}</ul>${matches.length > m.limit ? btn('more', 'Show more') : ''}<div class="pg-actions">${btn('select-all', `Select all ${b.conversations.filter(c => !c.unavailable && !c.alreadyIn).length} available references`)}${count ? btn('clear', 'Clear selection') : ''}</div><p class="pg-meta" data-text="meta">Unavailable and already-kept references are excluded. Future arrivals are never selected.</p><div class="pg-actions">${btn('preview', 'Back')}${btn('review-selected', `Review ${count} references`, true)}</div>`;
        } else if (state === 'messages') {
          heading = 'Messages';
          body = '<p>No messages are selected or copied.</p><p>Message import is not confirmed for this connection. Reference links can be reviewed separately.</p>' + btn('scope-back', 'Back to preview');
        } else if (state === 'description') {
          heading = 'Project description';
          body = '<p>Link only. No description text has been supplied for import.</p><p>The provider description cannot change your Project objective.</p>' + btn('scope-back', 'Back to preview');
        } else if (state === 'instructions') {
          heading = 'Project instructions';
          body = `<blockquote>${content(b.instructions)}</blockquote>${choices('Keep instructions as', [['link', 'Keep link'], ['source', 'Import as source'], ['proposal', 'Propose Project guidance change']], m.instructions)}<p>A proposal waits for review. It never overwrites DUNTON.md.</p>${btn('scope-back', 'Back to preview', true)}`;
        } else if (state === 'files') {
          heading = 'Select files';
          body = `<p>Choose exact files for the import preview. Copy support and rights must be confirmed before import.</p><ul class="pg-references" data-choice-set>${b.files.map(file => `<li><label><input type="checkbox" data-file="${esc(file)}" ${m.files.has(file) ? 'checked' : ''}>${content(file)}</label></li>`).join('')}</ul>${btn('scope-back', 'Back to preview', true)}`;
        } else if (state === 'access-review') {
          heading = 'Review access before adding';
          body = `${path()}<p>${count} references selected · ${m.files.size} files selected</p>${count ? `<details><summary>Exact selected references</summary><ul>${selected().map(c => `<li>${content(c.title)} · ${content(c.id)}</li>`).join('')}</ul></details>` : ''}<p>${esc(effect())}</p><dl class="pg-facts"><dt>Capability</dt><dd>${m.mode === 'manual' ? 'Keep supplied links locally' : 'Provider read capability not confirmed'}</dd><dt>Connection, expiry and budget</dt><dd>${m.mode === 'manual' ? 'No provider connection is used for manual links' : 'Not supplied; access cannot start'}</dd><dt>Sending</dt><dd>No Project contents sent</dd></dl><p role="status">${!m.url ? 'The provider Project URL is missing. ' : ''}Individual source URLs and an exact write preview are not available. Nothing has been added.</p>${btn('preview', 'Back to scope')}${btn('manual-source', 'Use a manual link')}`;
        } else if (state === 'existing') {
          heading = 'This provider Project is already connected';
          const destination = ctx.data.projects.find(p => p.id === b.project);
          body = `<p>${content(who)} / ${content(b.name)}</p><p>Dunton Project: ${content(destination?.name)}</p><div class="pg-actions">${btn('independent', 'Import independently elsewhere')}${btn('rest', 'Back')}${btn('manual', 'Open existing connection', true)}</div>`;
        } else if (state === 'refresh') {
          heading = 'Review changes from the provider';
          body = `<p>${content(who)} / ${content(b.name)}</p><p>${b.refreshDiff.added} additions · ${b.refreshDiff.changed} change · ${b.refreshDiff.removed} removals reported</p><p>Exact changed references and the access receipt are not available. Nothing is selected.</p><p>Your saved records stay unchanged.</p>${btn('refresh-access', 'Review refresh access')}${btn('manual', 'Keep current records')}${btn('receipt', 'Receipt')}`;
        } else if (state === 'bound' || state === 'imported') {
          heading = 'Review import result';
          body = `<p>${content(who)} / ${content(b.name)} → ${content(ctx.data.projects.find(p => p.id === b.project)?.name)}</p><p role="status">The import receipt is unavailable. Added, failed and copied items cannot be confirmed.</p>${state === 'imported' ? '<p>Any proposed findings remain in review until explicitly accepted.</p>' : ''}${btn('receipt', 'Receipt')}${btn('preview', 'Review requested scope')}`;
        } else if (state === 'manual') {
          heading = b.name;
          body = `<p>${content(who)} → ${content(ctx.data.projects.find(p => p.id === b.project)?.name)}</p><p>Manual references · ${b.conversations.length} listed</p><p>No supported message import or continuation is confirmed here.</p>${m.url ? `<p class="pg-url">${esc(m.url)}</p>${btn('open-provider', 'Open provider Project')}` : '<p class="pg-meta" data-text="meta">Provider Project URL not supplied.</p>'}<div class="pg-actions">${btn('manual-source', 'Add another link')}${btn('refresh', 'Review provider changes')}${btn('receipt', 'Receipt')}</div>${recordActions()}`;
        } else if (['disconnected', 'error', 'inaccessible', 'deleted'].includes(state)) {
          heading = b.name;
          const messages = { disconnected: 'The connection no longer permits access. Your saved work is here.', error: 'Access could not be confirmed. Your saved work is unchanged.', inaccessible: `${who} did not allow access. Dunton cannot tell whether the Project still exists.`, deleted: `${who} reports this Project was deleted. Your Dunton Project and saved records remain here.` };
          body = `<p>${esc(messages[state])}</p><p class="pg-meta" data-text="meta">Last confirmed access is not supplied.</p><div class="pg-actions">${btn('repair', state === 'deleted' ? 'Change provider link' : 'Repair access')}${btn('manual-source', 'Use a manual link')}${state === 'deleted' ? btn('archive', 'Archive this Project connection') : ''}</div>${recordActions()}`;
        } else if (state === 'paused') {
          heading = 'Paused for this Project'; body = `<p>${content(b.name)} · ${content(ctx.project?.name)}</p><p>Other Projects and sign-in are unchanged. The next refresh still needs its own access review.</p>${recordActions()}${btn('resume', 'Resume for this Project', true)}`;
        } else if (state === 'unlink' || state === 'archive') {
          heading = state === 'unlink' ? `Unlink ${who} / ${b.name}?` : 'Archive this Project connection?';
          body = `<p>Keeps ${content(ctx.data.projects.find(p => p.id === b.project)?.name)}, saved links and imported material.</p>${state === 'archive' ? '<p>Hides only this unavailable connection from active connections.</p>' : ''}<div class="pg-actions">${btn('cancel', 'Cancel')}${btn(`${state}-confirm`, state === 'unlink' ? 'Unlink' : 'Archive connection', true)}</div>`;
        } else if (state === 'unlinked' || state === 'archived') {
          heading = state === 'unlinked' ? 'Provider Project unlinked' : 'Connection hidden from active list';
          body = `<p>${content(b.name)}</p><p>Your Dunton Project, saved links and imported work remain.</p>${btn('undo-local', 'Undo')}${btn('home', 'Open Project Home')}`;
        } else if (state === 'receipt') {
          heading = 'Connection receipt'; body = `<p>${content(b.name)}</p><p>The receipt is unavailable. No write, copy or access success can be confirmed from this record.</p>${btn('receipt-back', 'Back')}`;
        }
        ctx.root.innerHTML = `<section class="pg" data-ai-feature="provider">${['unlink', 'archive'].includes(state) ? '' : `<p class="pg-project">${content(ctx.project?.name ?? '')}</p>`}<h1 tabindex="-1" data-initial="${focusHeading ? 'heading' : 'field'}">${state === 'manual' || ['disconnected', 'error', 'inaccessible', 'deleted'].includes(state) ? content(heading) : esc(heading)}</h1>${body}${m.error ? `<p class="pg-error" role="status">${esc(m.error)}</p>` : ''}</section>`;
      }
      ctx.root.addEventListener('input', event => {
        const el = event.target;
        if (el.matches('[aria-label="Project link"]')) m.url = el.value;
        else if (el.matches('[aria-label="New Project name"]')) m.newName = el.value;
        else if (el.matches('[aria-label="Find conversation"]')) {
          const position = el.selectionStart; m.query = el.value; m.limit = 5; draw();
          const field = ctx.root.querySelector('[aria-label="Find conversation"]'); field?.focus(); field?.setSelectionRange(position, position);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        const el = event.target;
        if (el.name === 'destination-kind') m.destinationKind = el.value;
        else if (el.matches('[aria-label="Dunton Project"]')) { m.destinationId = el.value; m.destinationKind = 'existing'; }
        else if (el.matches('[aria-label="Export file"]')) { m.fileName = el.files?.[0]?.name ?? ''; draw(); }
        else if (el.dataset.reference) { if (el.checked) m.selected.add(el.dataset.reference); else m.selected.delete(el.dataset.reference); preserveFocusDraw(`[data-reference="${CSS.escape(el.dataset.reference)}"]`); }
        else if (el.dataset.file) { if (el.checked) m.files.add(el.dataset.file); else m.files.delete(el.dataset.file); }
        else if (el.name === 'scope') m[state] = el.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', event => {
        const el = event.target.closest('[data-act]'); if (!el || !enabled(ctx)) return;
        const act = el.dataset.act; m.error = '';
        if (act.startsWith('unavailable:')) { m.error = 'The provider did not make this reference available. It cannot be selected.'; draw(); return; }
        if (act.startsWith('existing:')) {
          const ref = binding().conversations.find(c => c.id === act.slice(9));
          m.error = `Already kept in ${ctx.data.projects.find(p => p.id === ref.alreadyIn)?.name}. Its saved record link is unavailable; nothing was imported again.`; draw(); return;
        }
        switch (act) {
          case 'preview-link': {
            try { const url = new URL(m.url); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error(); }
            catch { m.error = 'Enter a complete website URL without account credentials.'; draw(); ctx.root.querySelector('input')?.focus(); return; }
            m.mode = 'manual'; m.selected.clear(); m.files.clear(); m.instructions = 'link'; m.description = 'link'; m.messages = 'none'; m.destinationKind = 'existing'; return go('manual-preview');
          }
          case 'choose-export': m.mode = 'export'; return go('export');
          case 'connection': return ctx.openMenu(ctx.data.bindings.map(source => ({ label: `${ctx.data.sites[source.provider]?.name ?? source.provider} / ${source.name}`, sourceId: source.id })), { at: el, label: 'Choose provider source', onPick: item => { m.sourceId = item.sourceId; m.url = binding()?.url ?? ''; m.mode = 'supported'; m.selected.clear(); m.files.clear(); m.instructions = 'link'; m.description = 'link'; m.messages = 'none'; m.destinationKind = ''; go('source-selected'); } });
          case 'save-manual': if (!m.url || !m.destinationId) { m.error = 'Supply a link and choose a Dunton Project first.'; redraw(); return; } m.manualRecord = { url: m.url, project: m.destinationId, at: ctx.clock.label }; go('manual-saved'); ctx.announce('Project link kept in this preview. No provider contents copied.'); return;
          case 'undo-manual': m.manualRecord = null; return go('manual-preview');
          case 'choose-destination': if (!m.destinationKind) { m.error = 'Choose whether to create a Project or use an existing one.'; draw(); return; } return go('destination');
          case 'preview':
            if (['destination', 'independent'].includes(state) && !(m.destinationKind === 'new' ? m.newName.trim() : m.destinationId)) { m.error = 'Choose a named destination first.'; draw(); return; }
            return go('preview');
          case 'selection': case 'messages': case 'description': case 'instructions': case 'files': m.returnFocus = act; return go(act);
          case 'scope-back': return go('preview', state);
          case 'review-selected': return go('preview', 'selection');
          case 'select-all': m.selected = new Set(binding().conversations.filter(c => !c.unavailable && !c.alreadyIn).map(c => c.id)); redraw(); ctx.announce(`${m.selected.size} current references selected. No future arrivals selected.`); return;
          case 'clear': m.selected.clear(); preserveFocusDraw('[data-act="select-all"]'); return;
          case 'more': m.limit += 5; redraw(); return;
          case 'access-review': if (!selected().length && !m.files.size && m.instructions === 'link' && m.description === 'link') { m.error = 'Select references or source material to review first.'; draw(); return; } return go('access-review');
          case 'independent': m.selected.clear(); m.files.clear(); m.destinationKind = 'existing'; m.destinationId = ''; return go('independent');
          case 'manual-source': m.mode = 'manual'; return go('rest');
          case 'repair': m.mode = 'supported'; return go(state === 'deleted' ? 'rest' : 'access-review');
          case 'refresh-access': m.mode = 'supported'; m.selected.clear(); m.files.clear(); return go('access-review');
          case 'receipt': m.back = state; return go('receipt');
          case 'receipt-back': return back();
          case 'settings': return ctx.openSettings({ search: 'answers', setting: 'ai.feature.provider' });
          case 'actions': return ctx.openMenu([{ label: 'Pause for this Project', act: 'pause' }, { label: 'Unlink provider Project', act: 'unlink' }, { label: 'View receipt', act: 'receipt' }], { at: el, label: 'Project connection actions', onPick: item => { m.back = state; if (item.act === 'pause') { m.paused = true; go('paused'); } else go(item.act); } });
          case 'resume': m.paused = false; go('manual'); ctx.announce('Resumed for this Project. Access still needs review.'); return;
          case 'archive': m.back = state; return go('archive');
          case 'cancel': return back();
          case 'unlink-confirm': m.unlinked = true; go('unlinked'); ctx.announce('Provider Project unlinked in this preview. Local work remains.'); return;
          case 'archive-confirm': m.archived = true; go('archived'); ctx.announce('Connection hidden from active connections. Local work remains.'); return;
          case 'undo-local': m.unlinked = false; m.archived = false; return back();
          case 'home': return ctx.go('03-home', {});
          case 'open-provider': if (m.url) ctx.shell.tabs.open({ title: binding().name, url: m.url, site: binding().provider }); return;
          default: if (STATES.some(s => s.id === act)) return go(act);
        }
      }, { signal: ctx.signal });
      function redraw() {
        const focused = document.activeElement;
        const attr = ctx.root.contains(focused) ? ['data-act', 'data-reference', 'data-file', 'aria-label'].find(a => focused.hasAttribute(a)) : null;
        const value = attr ? focused.getAttribute(attr) : null;
        draw();
        if (attr) ([...ctx.root.querySelectorAll(`[${attr}]`)].find(el => el.getAttribute(attr) === value) ?? ctx.root.querySelector('[data-act="review-selected"], h1'))?.focus();
      }
      return {
        setState(id) {
          state = id; m = model(); m.error = '';
          if (id === 'manual' && (m.paused || m.unlinked || m.archived)) state = m.unlinked ? 'unlinked' : m.archived ? 'archived' : 'paused';
          if (['preview', 'difficult', 'access-review'].includes(id) && binding() && !m.destinationKind) { m.destinationKind = 'existing'; m.destinationId = ctx.project?.id ?? binding().project; }
          // A declared busy snapshot uses the core's chosen items. Entering the normal flow never preselects.
          if (id === 'difficult' && binding()) { m.mode = 'supported'; m.selected = new Set(binding().conversations.filter(c => c.chosen && !c.unavailable && !c.alreadyIn).map(c => c.id)); m.instructions = 'proposal'; m.files = new Set(binding().files.slice(0, 1)); }
          draw();
          if (enabled(ctx)) requestAnimationFrame(() => {
            if (ctx.signal.aborted) return;
            const returnTarget = m.returnFocus ? ctx.root.querySelector(`[data-act="${CSS.escape(m.returnFocus)}"]`) : null;
            (returnTarget ?? ctx.root.querySelector(['unlink', 'archive'].includes(id) ? '[data-act="cancel"]' : id === 'rest' || id === 'export' ? 'input' : 'h1'))?.focus(); m.returnFocus = '';
          });
        },
        update: redraw,
        onKey(combo) { if (combo === 'Escape' && ['unlink', 'archive'].includes(state)) { back(); return true; } return false; },
      };
    },
  });
})();
