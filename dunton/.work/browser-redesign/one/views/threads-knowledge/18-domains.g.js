// 18 · Astra · Shared Knowledge. Titles and versions come only from the shared fixtures.
// Missing policy facts are unknown, never implicit authority (R-threads-knowledge-g-181).
(() => {
  const { esc } = DuntonKit;
  const states = [
    ['project-only', 'Project-only Library'], ['available', 'Available domains and mixed results'],
    ['shared-result', 'Shared result'], ['correction', 'Command correction'], ['pinned', 'Pinned version'],
    ['run-selection', 'Exact versions selected'], ['select-records', 'Choose stable Project records'], ['release-candidate', 'Release candidate · difficult'],
    ['publication-review', 'Curator review'], ['returned', 'Returned for changes'], ['published', 'Published version'],
    ['superseded', 'New version available'], ['withdrawn', 'Withdrawn version'], ['conflict', 'Cited conflict'],
    ['access-lost', 'Access ended'], ['service-unavailable', 'Access cannot be confirmed'],
    ['link-domains', 'Link shared knowledge'], ['request-access', 'Access request draft'],
    ['pin-review', 'Review a pin'], ['compare', 'Compare versions'], ['receipt', 'Publication receipt'],
    ['source', 'Source lineage'], ['affected', 'Affected references'], ['grant-review', 'Selected context review'],
  ].map(([id, label]) => ({ id, label }));
  const content = text => `<span data-heft="content">${esc(text ?? '')}</span>`;
  const button = (act, label, primary = false, extra = '') => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" ${extra}>${esc(label)}</button>`;
  const link = (act, label, extra = '') => `<button type="button" class="dk-link" data-act="${act}" ${extra}>${esc(label)}</button>`;
  const actions = (...buttons) => `<div class="dg-actions">${buttons.join('')}</div>`;
  const fact = (name, value) => `<div><dt>${esc(name)}</dt><dd>${value}</dd></div>`;
  const facts = (...rows) => `<dl class="dg-facts">${rows.join('')}</dl>`;

  Dunton.view({
    id: '18-domains', variant: 'g', name: 'Shared versions', familiar: 'new', slot: 'page',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], states, quietState: 'project-only', taskState: 'release-candidate',
    settings: [], keys: ['Escape'],
    mount(ctx) {
      const newModel = () => ({ state: null, ruleId: null, scope: 'all', query: '', draft: '', comment: '', selected: null,
        pinned: null, reviewed: false, showRecords: false, showRedactions: false, localDraft: false, receiptBack: 'shared-result',
        audience: '', classification: '', expires: '', request: '', returnState: 'available',
        candidateIds: [], candidateStarted: false, invokerRule: null, pendingFocus: null });
      const contextModels = new Map();
      let contextKey = ctx.contextIds, m = newModel();
      contextModels.set(contextKey, m);
      const syncContext = () => {
        if (contextKey === ctx.contextIds) return;
        contextKey = ctx.contextIds;
        if (!contextModels.has(contextKey)) contextModels.set(contextKey, newModel());
        m = contextModels.get(contextKey);
        m.state = ctx.state;
      };
      const domain = () => (ctx.data.domains ?? [])[0];
      const rules = () => domain()?.rules ?? [];
      const current = () => rules().find(r => r.id === m.ruleId) ?? rules()[0];
      const latest = r => r?.versions?.[r.versions.length - 1];
      const chosenVersion = () => m.pinned && m.pinned.id === current()?.id ? m.pinned.v : latest(current())?.v;
      const projectName = () => ctx.project?.name ?? '';
      const go = state => ctx.go('18-domains', { variant: 'g', state });
      const back = () => { m.pendingFocus = { act: 'source' }; go(m.returnState || 'available'); };
      const returnToResults = () => { m.pendingFocus = { act: 'open-rule', id: m.invokerRule }; m.returnState = 'available'; go('available'); };
      const focusPending = () => {
        const pending = m.pendingFocus; m.pendingFocus = null;
        const el = pending && [...ctx.root.querySelectorAll('[data-act]')].find(x => x.dataset.act === pending.act && (!pending.id || x.dataset.id === pending.id));
        (el || ctx.root.querySelector('h1'))?.focus();
      };
      const returnButton = () => button('back', 'Back');
      const heading = (text, meta = '') => `<header><h1 tabindex="-1">${esc(text)}</h1>${meta ? `<p class="dg-meta" data-text="meta">${meta}</p>` : ''}</header>`;
      const owner = () => `${content(domain()?.name)} · ${content(domain()?.org)}`;
      const ruleHead = (prefix = '') => heading(`${prefix}${current()?.title ?? 'Shared source'}`, `${owner()} · Version ${esc(chosenVersion() ?? 'unknown')}`);
      const policy = () => {
        const r = current();
        return facts(fact('Source', r?.source?.title ? content(r.source.title) : 'Not supplied'),
          fact('Classification', r?.classification ? content(r.classification) : 'Not confirmed'),
          fact('Checked', r?.checkedAt ? content(r.checkedAt) : 'Not confirmed'),
          fact('Available until', r?.retention ? content(r.retention) : 'Not confirmed'));
      };
      // The current supplied knowledgeStates fixture belongs to Halden. Future per-record ownership wins.
      const stableRecords = () => (ctx.data.knowledgeStates ?? []).filter(r => r.state === 'accepted' && (r.project ? r.project === ctx.project?.id : ctx.project?.id === 'halden'));
      const selectedRecords = () => stableRecords().filter(r => m.candidateIds.includes(r.id));
      const candidateFacts = () => {
        const c = domain()?.candidate;
        const records = selectedRecords();
        return `<p>From ${content(projectName())} · ${records.length} included ${link('records', m.showRecords ? 'Hide records' : 'Review records', 'aria-expanded="' + m.showRecords + '"')}</p>
          ${m.showRecords ? `<ul class="dg-lines">${records.map(r => `<li>${content(r.title)}<small data-text="meta">${content(r.id)} · ${/Thread/i.test(r.meta ?? '') && !ctx.ai.on('threads') ? 'Source details unavailable' : content(r.meta)}</small></li>`).join('')}</ul>` : ''}
          ${facts(fact('Excluded', c?.excluded?.length ? c.excluded.map(content).join('; ') : 'All other Project records'),
            fact('Redactions', c?.redactions?.length ? c.redactions.map(content).join('; ') : 'Not reviewed'),
            fact('Audience', content(m.audience || c?.audience || domain()?.name)),
            fact('Classification', m.classification || c?.classification ? content(m.classification || c.classification) : 'Not chosen'),
            fact('Expires', m.expires || c?.expires ? content(m.expires || c.expires) : 'Not chosen'))}
          ${m.showRedactions ? `<p>Check every included record before sending. No redaction list has been confirmed.</p>` : ''}`;
      };
      const canPublish = () => {
        const c = domain()?.candidate, selected = selectedRecords().map(r => r.id);
        return !!(c?.canPublish && c.id && c.revision && c.redactions && c.expires && c.classification &&
          c.included?.length === selected.length && selected.length && c.included.every(id => selected.includes(id)));
      };
      const rows = () => {
        const term = m.query.toLocaleLowerCase();
        const list = rules().filter(r => (m.scope === 'all' || m.scope === domain()?.id || m.scope === 'org') && r.title.toLocaleLowerCase().includes(term));
        if (!list.length) return '<p>No shared results in this scope.</p>';
        return `<ul class="dg-results" data-choice-set>${list.map(r => {
          const v = latest(r);
          return `<li><button type="button" class="dk-btn dk-quiet" data-act="open-rule" data-id="${esc(r.id)}">${content(r.title)}</button>
            <p>${owner()} · Version ${esc(v?.v ?? 'unknown')} · ${r.state === 'withdrawn' ? 'Withdrawn' : r.state === 'conflict' ? 'Conflict needs review' : 'Availability needs checking'}</p>
            <p class="dg-meta" data-text="meta">Source ${r.source?.title ? content(r.source.title) : 'not supplied'} · ${r.classification ? content(r.classification) : 'Classification unknown'} · ${r.checkedAt ? content(r.checkedAt) : 'Freshness unknown'}</p></li>`;
        }).join('')}</ul>`;
      };
      function draw() {
        const d = domain(), r = current(), v = latest(r);
        let body = '';
        if (!ctx.project) {
          body = heading('Choose a Project') + '<p>Shared knowledge is linked to a Project you choose.</p>' + actions(button('home', 'Project Home', true));
        } else if (m.state === 'project-only') {
          body = heading('Knowledge', content(projectName())) + `<div class="dg-scope">Scope ${button('scope', 'This Project', false, 'aria-haspopup="menu"')}</div><p>No shared sources linked to this Project.</p>` + actions(button('library', 'Project Knowledge'), button('link-domains', 'Link shared knowledge', true));
        } else if (!d) {
          body = heading('Shared knowledge') + '<p>No shared sources are available to your membership.</p>' + actions(button('request-access', 'Request access'), returnButton());
        } else if (m.state === 'available') {
          const scopeLabel = m.scope === 'project' ? 'This Project' : m.scope === d.id ? d.name : m.scope === 'org' ? d.org : 'All available';
          body = heading('Knowledge', content(projectName())) + `<div class="dg-scope">Scope ${button('scope', scopeLabel, false, 'aria-haspopup="menu"')}</div><label class="dg-field">Search kept work<input type="search" data-input="query" value="${esc(m.query)}" placeholder="Find a shared source"></label><div class="dg-search-results">${rows()}</div>` + actions(button('start-candidate', 'Share learning with Team'), button('library', 'Project Knowledge'));
        } else if (m.state === 'link-domains') {
          body = heading('Link shared knowledge') + `<p>${owner()}</p><p>Membership and access must be confirmed before a shared source can be read.</p>` + actions(button('request-access', 'Request access'), returnButton(), button('check-access', 'Check access', true));
        } else if (m.state === 'request-access') {
          body = heading('Request access', owner()) + `<label class="dg-field">Reason<textarea data-input="request" rows="3">${esc(m.request)}</textarea></label><p>This is a local draft. No request will be sent.</p>` + actions(returnButton(), button('save-request', 'Save draft', true));
        } else if (m.state === 'shared-result') {
          body = ruleHead() + `<p>Published ${content(v?.at)} by ${content(v?.by)} · ${link('receipt', 'Receipt')}</p>` + policy() + `<p>${r?.rights?.pin ? 'You may pin this exact version.' : 'Pinning and copying rights have not been confirmed.'}</p>` + actions(button('source', 'Open source'), button('pin-review', 'Review pin'), r?.rights?.copy ? button('copy', 'Keep a copy in Project') : '', returnButton());
        } else if (m.state === 'correction') {
          body = ruleHead('Suggest a correction · ') + `<p>Source ${r?.source?.title ? content(r.source.title) : 'not supplied'} · ${link('source', 'Open source')}</p><label class="dg-field">Correction<textarea data-input="draft" rows="4">${esc(m.draft)}</textarea></label><p>Saves a draft in ${content(projectName())}. Shared material stays unchanged.</p>` + actions(button('cancel-correction', 'Cancel'), button('save-draft', 'Save draft', true));
        } else if (m.state === 'pinned') {
          body = ruleHead() + '<p>Pinned here. A pin keeps this reference.</p>' + actions(button('remove-pin', 'Remove pin'), returnButton(), ctx.ai.on('runs') ? button('select-run', 'Select for a Run', true, 'data-ai-feature="runs"') : '');
        } else if (m.state === 'pin-review') {
          body = ruleHead('Pin this version · ') + `<p>Keep a reference in ${content(projectName())}. This does not copy the source.</p>` + policy() + (r?.rights?.pin ? actions(returnButton(), button('confirm-pin', `Pin version ${chosenVersion()}`, true)) : '<p>Pinning is unavailable until rights and retention are confirmed.</p>' + actions(button('check-access', 'Check rights'), returnButton()));
        } else if (m.state === 'run-selection' || m.state === 'grant-review') {
          if (!ctx.ai.on('runs')) { body = ruleHead() + actions(returnButton()); }
          else {
            body = `<section data-ai-feature="runs">${heading(m.state === 'grant-review' ? 'Review selected context' : 'Selected for a Run')}
              <p>${content(r?.title)} · ${owner()} · Version ${esc(m.selected?.v ?? chosenVersion())}</p><p>Selection does not give a model access.</p>
              ${m.state === 'grant-review' ? '<p>Sharing rights, executor, egress, budget and expiry must be confirmed before access can be granted.</p>' : ''}
              ${actions(button('clear-selection', 'Clear selection'), returnButton(), m.state === 'run-selection' ? button('grant-review', 'Review Run', true) : button('check-access', 'Check sharing rights'))}</section>`;
          }
        } else if (m.state === 'select-records') {
          const records = stableRecords();
          body = heading('Choose records to share', content(projectName())) + '<p>Only the records you select enter the publication preview.</p>' +
            (records.length ? `<div class="dg-record-picker" data-choice-set>${records.map(record => `<label><input type="checkbox" data-record="${esc(record.id)}" ${m.candidateIds.includes(record.id) ? 'checked' : ''}><span>${content(record.title)}<small data-text="meta">${content(record.id)} · Accepted</small></span></label>`).join('')}</div>` : '<p>No confirmed stable records are available in this Project.</p>') +
            `<p class="dg-selection-count" role="status">${selectedRecords().length} selected</p>` + actions(button('available', 'Cancel'), button('review-candidate', 'Review selected records', true));
        } else if (m.state === 'release-candidate' || m.state === 'publication-review') {
          const c = d.candidate;
          body = heading(m.state === 'release-candidate' ? `Share learning with ${d.name}` : 'Publication review', c ? `Candidate ${esc(c.id)} · Revision ${esc(c.revision)}` : 'Local candidate · not submitted') + candidateFacts();
          if (m.state === 'release-candidate') {
            body += '<p>A Team copy needs curator approval. Project originals stay here.</p>' + actions(button('select-records', 'Change selection'), button('review-redactions', 'Review redactions'), button('available', 'Cancel'), button('publication-review', 'Review publication', true));
          } else {
            body += canPublish() ? `<p>Publishing makes these ${selectedRecords().length} records available to ${content(d.name)}.</p>` + actions(button('return-comment', 'Return with comment'), button('release-candidate', 'Back'), button('publish', `Publish to ${d.name}`, true)) : '<p>Publication is waiting for confirmed classification, expiry, redactions and curator authority.</p>' + actions(button('return-comment', 'Return with comment'), button('release-candidate', 'Edit draft'), button('available', 'Back'));
          }
        } else if (m.state === 'returned') {
          body = heading('Returned for changes', 'Local review draft') + `<label class="dg-field">Review comment<textarea rows="3" data-input="comment">${esc(m.comment)}</textarea></label><p>Changes require a new review before publication.</p>` + actions(button('save-comment', 'Save comment'), returnButton(), button('release-candidate', 'Edit draft', true));
        } else if (m.state === 'published') {
          body = ruleHead() + `<p>Published ${content(v?.at)} by ${content(v?.by)}.</p><p>Project originals are unchanged.</p>` + facts(fact('Retention', r?.retention ? content(r.retention) : 'Not confirmed')) + actions(button('receipt', 'Receipt'), returnButton(), button('shared-result', `Open version ${v?.v}`, true));
        } else if (m.state === 'superseded') {
          const older = r?.versions?.[0];
          body = heading(r?.title ?? 'Shared source', `${owner()} · Pinned version ${esc(older?.v ?? 'unknown')}`) + `<p>Version ${esc(v?.v)} is available. Your pin still uses version ${esc(older?.v)}.</p>` + actions(button('pin-review', 'Review pin update'), returnButton(), button('compare', 'Compare versions', true));
        } else if (m.state === 'compare') {
          body = heading('Compare versions', content(r?.title)) + facts(...(r?.versions ?? []).map(x => fact(`Version ${x.v}`, `${content(x.by)} · ${content(x.at)}`))) + '<p>Source text is unavailable. Compare the source changes before updating your pin.</p>' + actions(button('source', 'Open source'), button('superseded', 'Keep current pin'), returnButton());
        } else if (m.state === 'withdrawn') {
          body = heading('Shared version withdrawn') + `<p>Withdrawal date and permitted reference details are not confirmed.</p>${ctx.ai.on('runs') ? '<p data-ai-feature="runs">This reference cannot be used for a new Run. Earlier receipts remain.</p>' : '<p>Earlier receipts remain.</p>'}` + actions(button('receipt', 'Withdrawal receipt'), button('affected', 'Review affected references'), returnButton());
        } else if (m.state === 'affected') {
          body = heading('Affected references') + '<p>Affected pins and separately captured copies have not been confirmed. Their retained rights must be checked individually.</p><p>No saved Project material has been deleted.</p>' + actions(button('check-access', 'Check references'), returnButton());
        } else if (m.state === 'conflict') {
          body = ruleHead('Conflict · ') + `<p>The shared version conflicts with Project evidence. Neither replaces the other.</p>` + facts(fact('Shared source', r?.source?.title ? content(r.source.title) : 'Citation not supplied'), fact('Project evidence', 'Citation not supplied')) + actions(button('source', 'Open shared source'), button('library', 'Open saved evidence'), button('correction', 'Prepare correction'), button('leave-unresolved', 'Leave unresolved'));
        } else if (m.state === 'access-lost') {
          body = heading('Shared source unavailable') + '<p>Your access has ended. Last confirmed access was not supplied.</p><p>Restricted content is unavailable.</p>' + actions(button('request-access', 'Review access'), returnButton());
        } else if (m.state === 'service-unavailable') {
          body = heading('Shared source unavailable') + '<p>Dunton cannot confirm access right now.</p>' + actions(returnButton(), button('check-access', 'Check again', true));
        } else if (m.state === 'receipt') {
          const restricted = ['withdrawn', 'access-lost', 'affected'].includes(m.receiptBack);
          body = heading(restricted ? 'Reference receipt' : 'Publication receipt') + (restricted ? '<p>The receipt and retained reference metadata are unavailable.</p>' : `${facts(fact('Version', esc(v?.v ?? 'unknown')), fact('Published by', content(v?.by)), fact('Published', content(v?.at)), fact('Receipt', r?.receipt ? content(r.receipt) : 'Not supplied'))}`) + actions(button('receipt-back', 'Back'));
        } else if (m.state === 'source') {
          body = heading('Source lineage', content(r?.title)) + (r?.source?.title ? facts(fact('Source', content(r.source.title)), fact('Version', esc(r.source.version ?? 'unknown'))) : '<p>The source citation and original material were not supplied. This version cannot establish its evidence yet.</p>') + actions(button('source-back', 'Back'));
        }
        ctx.root.innerHTML = `<div class="dg">${body}${m.localDraft && m.state === 'shared-result' ? '<p role="status">Correction draft saved in this Project.</p>' : ''}</div>`;
      }
      ctx.root.addEventListener('input', e => {
        const id = e.target.dataset.input;
        if (!id || !(id in m)) return;
        m[id] = e.target.value;
        if (id === 'query') ctx.root.querySelector('.dg-search-results').innerHTML = rows();
        if (['audience', 'classification', 'expires'].includes(id)) m.reviewed = false;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => {
        const id = e.target.dataset.record;
        if (!id || !stableRecords().some(r => r.id === id)) return;
        m.candidateStarted = true; m.reviewed = false;
        m.candidateIds = e.target.checked ? [...new Set([...m.candidateIds, id])] : m.candidateIds.filter(x => x !== id);
        const count = ctx.root.querySelector('.dg-selection-count');
        if (count) count.textContent = `${selectedRecords().length} selected`;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (!b) return;
        const act = b.dataset.act, r = current();
        if (act === 'scope') {
          const d = domain();
          const choices = [{ label: 'This Project', value: 'project' }, ...(d ? [{ label: d.name, value: d.id }, { label: d.org, value: 'org' }] : []), { label: 'All available', value: 'all' }];
          return ctx.openMenu(choices.map(x => ({ ...x, role: 'menuitemradio', checked: x.value === m.scope })), { at: b, label: 'Knowledge scope', onPick: item => { m.scope = item.value; go(item.value === 'project' ? 'project-only' : 'available'); ctx.announce(`Scope: ${item.label}`); } });
        }
        if (act === 'start-candidate') { m.candidateIds = []; m.candidateStarted = true; m.reviewed = false; return go('select-records'); }
        if (act === 'review-candidate') { if (!selectedRecords().length) { ctx.announce('Choose at least one record'); return ctx.root.querySelector('[data-record]')?.focus(); } return go('release-candidate'); }
        if (act === 'open-rule') { m.invokerRule = b.dataset.id; m.ruleId = b.dataset.id; const record = current(); m.returnState = 'available'; return go(record?.state === 'withdrawn' ? 'withdrawn' : record?.state === 'conflict' ? 'conflict' : 'shared-result'); }
        if (act === 'records' || act === 'review-redactions') { const key = act === 'records' ? 'showRecords' : 'showRedactions'; m[key] = !m[key]; draw(); ctx.root.querySelector(`[data-act="${act}"]`)?.focus(); return; }
        if (act === 'source') { m.returnState = m.state; return go('source'); }
        if (act === 'source-back') return back();
        if (act === 'receipt') { m.receiptBack = m.state; return go('receipt'); }
        if (act === 'receipt-back') return go(m.receiptBack);
        if (act === 'confirm-pin' && r?.rights?.pin) { m.pinned = { id: r.id, v: chosenVersion() }; ctx.announce('Exact version pinned in this Project'); return go('pinned'); }
        if (act === 'remove-pin') { const old = m.pinned, origin = m, originContext = contextKey; m.pinned = null; go('shared-result'); return ctx.toast('Pin removed', { undo: () => { origin.pinned = old; if (contextKey === originContext) go('pinned'); } }); }
        if (act === 'select-run' && ctx.ai.on('runs')) { m.selected = { id: r.id, v: chosenVersion() }; return go('run-selection'); }
        if (act === 'clear-selection') { m.selected = null; return go(m.pinned ? 'pinned' : 'shared-result'); }
        if (act === 'save-draft') { if (!m.draft.trim()) { ctx.announce('Write a correction before saving'); return ctx.root.querySelector('textarea')?.focus(); } m.localDraft = true; return go('shared-result'); }
        if (act === 'save-request') { ctx.toast('Access request draft saved locally'); return go('link-domains'); }
        if (act === 'save-comment') { ctx.toast('Review comment saved locally'); return go('release-candidate'); }
        if (act === 'publish' && canPublish()) { m.reviewed = true; return go('published'); }
        if (act === 'return-comment') return go('returned');
        if (act === 'cancel-correction') return go('shared-result');
        if (act === 'leave-unresolved') { ctx.toast('Both references kept. No Project statement changed.'); return returnToResults(); }
        if (act === 'check-access') { go('service-unavailable'); return ctx.announce('Access could not be confirmed. No content was disclosed.'); }
        if (act === 'library' || act === 'copy') return ctx.go('16-knowledge', { variant: 'g' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'back') return returnToResults();
        if (states.some(s => s.id === act)) return go(act);
      }, { signal: ctx.signal });
      return {
        setState(state) {
          syncContext();
          const changed = state !== m.state;
          m.state = state;
          if (!m.ruleId) m.ruleId = rules()[0]?.id;
          if (changed && state === 'withdrawn') m.ruleId = rules().find(r => r.state === 'withdrawn')?.id ?? m.ruleId;
          if (changed && state === 'conflict') m.ruleId = rules().find(r => r.state === 'conflict')?.id ?? m.ruleId;
          if (changed && ['superseded', 'pinned'].includes(state) && !m.pinned) { const r = current(); m.pinned = { id: r?.id, v: r?.versions?.[0]?.v }; }
          if (changed && state === 'release-candidate') {
            // A direct difficult-state checkpoint represents an already-selected candidate.
            // Ordinary Share enters select-records with an empty selection before reaching this state.
            if (!m.candidateStarted) {
              const ids = domain()?.candidate?.included;
              m.candidateIds = (ids ? stableRecords().filter(r => ids.includes(r.id)) : stableRecords().slice(0, 2)).map(r => r.id);
              m.candidateStarted = true;
            }
            m.showRecords = true; m.showRedactions = true;
          }
          if (changed && state === 'run-selection' && ctx.ai.on('runs')) m.selected = { id: current()?.id, v: chosenVersion() };
          draw();
          if (changed || m.pendingFocus) focusPending();
        },
        update() { syncContext(); if (!ctx.ai.on('runs')) m.selected = null; draw(); },
        onKey(key) { if (key !== 'Escape') return false; if (ctx.summoned) ctx.close(); else if (m.state !== 'project-only') go('project-only'); else return false; return true; },
      };
    },
  });
})();
