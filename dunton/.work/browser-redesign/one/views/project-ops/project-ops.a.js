// Project operations · a (Fable): views 13, 17d, 17e, 25, 26. Design: NOTES-fable.md ("line, menu, page").
// Every operation is one plain sentence. At rest it is nowhere. It is a line in the band when the result is somewhere
// else than where you pressed; a menu (the frame's) when the person must choose; the heading of a page in the Project's
// own tab when it is bigger than a sentence. The Record (17e) is the list of sentences already seen. No cards, no panels.
(() => {
  const { esc, icon } = DuntonKit;
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spaceOf = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const profOf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const shortName = p => p.name.replace(/ \(.*\)$/, '');
  const where = (ctx, sid) => { const s = spaceOf(ctx, sid); return `${shortName(profOf(ctx, s.profile))} · ${s.name}`; }; // plain text, Profile first (§ 4); escape where it lands in HTML
  const c = s => `<span data-heft="content">${esc(s)}</span>`;
  const btn = (label, act, cls = 'dk-quiet', extra = '') => `<button type="button" class="dk-btn ${cls}" data-act="${esc(act)}" ${extra}>${esc(label)}</button>`;
  const link = (label, act, extra = '') => `<button type="button" class="dk-link" data-act="${esc(act)}" ${extra}>${esc(label)}</button>`;
  const meta = s => `<span class="po-meta" data-text="meta">${esc(s)}</span>`;
  const facts = rows => `<dl class="po-facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  // A decision's buttons in macOS order (kit): Cancel as text, the one primary rightmost.
  const decide = (label, act, cancel = 'cancel') => `<div class="po-verbs">${DuntonKit.buttons({ secondary: { label: 'Cancel', act: cancel }, primary: { label, act } })}</div>`;
  const verbs = list => `<p class="po-verbs">${list.map(([l, a, cls]) => btn(l, a, cls ?? 'dk-quiet')).join('')}</p>`;
  // Pages sit on the internal-page template (core/pages.css, API.md "Internal pages"): glyph · h1 · one quiet control, one
  // status line, sections split by space. The sidebar title already names the Project, so the h1 names the page.
  const head = (glyph, title, right = '') => `<header class="dn-page-title">${icon(glyph, 20)}<h1 tabindex="-1">${title}</h1>${right}</header>`;
  const pageHTML = inner => `<div class="dn-page po"><div class="dn-page-body">${inner}</div></div>`;
  const status = html => `<p class="dn-page-status">${html}</p>`;
  const moreBtn = `<button type="button" class="dk-iconbtn po-more" data-act="more" aria-label="More" aria-haspopup="menu">${icon('more', 16)}</button>`;
  const onClick = (ctx, fn) => ctx.root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && ctx.root.contains(b)) fn(b.dataset.act, b); }, { signal: ctx.signal });
  const focusH1 = ctx => ctx.root.querySelector('h1')?.focus();

  // ───────────────────────── 13 · Project activation (band) ─────────────────────────
  // A notice is the kit's one band, inside the card's top edge (OP3). The "no space yet" question is the kit's one picker,
  // the same chooser 40/a uses, placed under the sidebar's Project title (OP4, placement rule D4).
  const notice = (text, b) => DuntonKit.band({ text, buttons: b });
  Dunton.view({
    id: '13-activation', variant: 'a', name: 'Line, menu, page', familiar: 'chrome', slot: { default: 'band', 'first-use': 'overlay' },
    states: [
      { id: 'restore', label: 'Restore eligible View · silent' }, { id: 'create', label: 'Create new View · silent' },
      { id: 'first-use', label: 'First Project use · no space yet' }, { id: 'default-space', label: 'Last-active or default space' },
      { id: 'direct', label: 'Direct named-space activation · silent' }, { id: 'cross-profile', label: 'Resolver-selected cross-Profile · Undo' },
      { id: 'ambiguous', label: 'Ambiguous resolution' }, { id: 'run-window', label: 'Disposable / restricted Context', needsAI: 'acts' },
      { id: 'unavailable', label: 'Context unavailable' },
    ],
    quietState: 'restore', taskState: 'first-use', keys: ['Escape'],
    mount(ctx) {
      const m = { line: null, from: null, pick: false, stopPick: null };
      const go = sid => { if (ctx.shell.spaces.current() !== sid) ctx.shell.spaces.activate(sid); };
      const firstPage = () => ctx.shell.tabs.list().find(t => !t.view);
      const halden = proj(ctx, 'halden');
      const talk = proj(ctx, 'talk'); // a Project with no space of its own (the same one 40/a asks about)
      const rows = () => [...ctx.data.profiles.map(pr => ({ profile: pr.id })), { space: 'studio-general', note: 'Just browse here for now', general: true }];
      const draw = () => {
        m.stopPick?.(); m.stopPick = null;
        ctx.root.style.pointerEvents = m.pick ? 'none' : ''; // the overlay root spans the window; only the picker takes clicks
        if (m.pick) {
          ctx.root.innerHTML = DuntonKit.picker({ id: 'po-nospace', title: `${talk.name} has no space yet. Which Profile should it browse with?`, rows: rows() });
          const el = ctx.root.querySelector('.dk-picker');
          ctx.shell.place(el, { sheet: true, from: 'caption' }); // a picker is a sheet (D4), the same box as 40/a's; in a top bar it hangs from the plate (ux7)
          m.stopPick = DuntonKit.pickerBehave(el, rows(), { onPick: pickRow, onClose: cancelPick });
          return;
        }
        ctx.root.innerHTML = m.line ? notice(m.line.text, m.line.buttons) : '';
      };
      const say = (text, buttons) => { m.line = { text, buttons }; draw(); ctx.announce(text); };
      const clear = () => { m.line = null; draw(); };
      function pickRow(r) {
        m.pick = false;
        ctx.shell.status({}); // a space is picked: the title line goes back to the space's own Project
        if (r.general) { go('studio-general'); draw(); ctx.toast(`${talk.name} opens in Studio · General for now. Nothing joins it unless you save it there.`); return; }
        const id = ctx.shell.spaces.create({ project: talk.id, profile: r.profile, name: talk.name });
        if (id) go(id);
        draw();
        const pr = profOf(ctx, r.profile);
        ctx.toast(`${talk.name} now browses in ${shortName(pr)}`, { undo: id ? () => { ctx.shell.spaces.retire(id); } : undefined });
      }
      function cancelPick() { m.pick = false; ctx.shell.status({}); draw(); ctx.announce('Nothing changed.'); }
      function defaultMenu(at) {
        const spaces = ctx.data.spaces.filter(s => s.project === 'halden');
        ctx.openMenu([{ heading: `${halden.name} opens in` }, ...spaces.map((s, i) => ({ label: `${where(ctx, s.id)}${i === 0 ? ' (last used)' : ''}`, sid: s.id }))],
          { at, label: 'Open in', onPick: it => { go(it.sid); clear(); } });
      }
      function ambiguousMenu(at) {
        ctx.openMenu([{ heading: 'Where should this open?' },
          { label: where(ctx, 'studio-halden'), note: `${halden.name}: the Project this link matches`, sid: 'studio-halden' },
          { label: where(ctx, 'studio-runtime'), note: 'also matches', sid: 'studio-runtime' }, 'separator',
          { label: 'Here, in a Glance', note: 'nothing changes', glance: true }],
        { at, label: 'Where this opens', onPick: it => { if (it.glance) ctx.go('31-inline-glance', {}); else { go(it.sid); clear(); } } });
      }
      onClick(ctx, (act, b) => {
        if (act === 'open-elsewhere') return defaultMenu(b);
        if (act === 'choose-where') return ambiguousMenu(b);
        if (act === 'undo-switch') { go(m.from ?? 'personal-general'); clear(); ctx.toast('Back where you were'); return; }
        if (act === 'why') return ctx.go('40-space-binding', {});
        if (act === 'retry') { clear(); ctx.toast('Studio still can’t open. Nothing changed.'); return; }
        if (act === 'glance-here') return ctx.go('31-inline-glance', {});
        if (act === 'dismiss') clear();
      });
      return {
        setState(s) {
          ctx.shell.status({ runWindow: null, leaseShown: false });
          m.line = null; m.pick = false;
          if (s === 'restore') {
            go('studio-halden'); const t = firstPage(); if (t) ctx.shell.tabs.select(t.id); draw();
            // Silent at rest (the rest rule): the sidebar title line now names the Project, which is the visible change (OP12).
            ctx.announce(`Back in ${halden.name}, ${where(ctx, 'studio-halden')}`); return;
          }
          if (s === 'create') { go('studio-runtime'); draw(); return; }
          if (s === 'direct') { go('personal-lisbon'); draw(); return; }
          // Before a space is picked, the Sidebar title line names the Project being opened (status pendingProject, R-ux2-P4-20).
          if (s === 'first-use') { go('studio-general'); m.pick = true; ctx.shell.status({ pendingProject: talk.id }); draw(); ctx.announce(`${talk.name} has no space yet. Which Profile should it browse with? Nothing opens until you choose.`); return; }
          if (s === 'default-space') { go('studio-general'); say(`${halden.name} opens in ${where(ctx, 'studio-halden')}, where you used it last.`, { secondary: { label: 'Open somewhere else…', act: 'open-elsewhere', attr: 'aria-haspopup="menu"' } }); return; }
          if (s === 'cross-profile') { m.from = 'personal-general'; go('personal-general'); go('studio-halden'); say(`Switched to Studio to open ${halden.name}: the link belongs to that Project.`, { secondary: { label: 'Why Studio?', act: 'why' }, primary: { label: 'Undo', act: 'undo-switch' } }); return; }
          if (s === 'ambiguous') { go('studio-general'); say('This link fits two Projects.', { primary: { label: 'Choose where it opens', act: 'choose-where', attr: 'aria-haspopup="menu"' } }); return; }
          if (s === 'run-window') { if (!ctx.ai.on('runs')) { draw(); return; } go('studio-halden'); ctx.shell.status({ runWindow: 'r-415', leaseShown: true }); draw(); return; }
          if (s === 'unavailable') { go('personal-general'); say(`Studio can’t open right now: another Dunton has its files. ${halden.name} is safe.`, { secondary: { label: 'Open in a Glance here', act: 'glance-here' }, primary: { label: 'Try again', act: 'retry' } }); }
        },
        update: draw,
        onKey(k) {
          if (k !== 'Escape') return false;
          if (m.pick) { cancelPick(); return true; }
          if (m.line) { clear(); return true; }
          return false;
        },
        unmount() { m.stopPick?.(); ctx.shell.status({ runWindow: null, leaseShown: false }); },
      };
    },
  });
  // The Project button menu names where a Project with several spaces opens (frame hook, API 1.1 § 7b).
  Dunton.frameHook({ view: '13-activation', variant: 'a', hook: 'menu', menu: 'project',
    items: info => { const sp = info.project ? info.data.spaces.filter(s => s.project === info.project.id) : []; return sp.length > 1 ? sp.map(s => ({ label: `Open in ${s.name}`, sid: s.id })) : []; },
    onPick: (item, info) => { info.go('13-activation', { state: 'default-space' }); } });

  // ───────────────────────── 17d · Run page ─────────────────────────
  const RUN_STATES = [
    { id: 'composer', label: 'Scoped composer' }, { id: 'handoff', label: 'Command-box handoff' }, { id: 'team', label: 'Later shared-domain reference' },
    { id: 'allow', label: 'Run Grant · Allow this run' }, { id: 'denied', label: 'Source Tray and payload guard · denied egress' },
    { id: 'running', label: 'Progress · running' }, { id: 'attention', label: 'Progress · needs you' }, { id: 'ended', label: 'Progress · stopped' }, { id: 'failed', label: 'Progress · failed' },
    { id: 'result', label: 'Cited result, Knowledge Change Set, Visibility line' }, { id: 'code', label: 'Coding Run diff and review' }, { id: 'browser', label: 'Browser action request' },
  ].map(s => ({ ...s, needsAI: 'acts' }));
  Dunton.view({
    id: '17d-run-review', variant: 'a', name: 'Line, menu, page', familiar: 'new', slot: 'page', tabTitle: 'Ask about this Project',
    states: RUN_STATES, quietState: 'composer', taskState: 'result', settings: ['ai.acts'], keys: ['Escape', 'Meta+Enter'],
    mount(ctx) {
      const m = { chips: ['Halden KYC requirements v2.pdf', 'onfido-pricing-2026.pdf'], team: false, draft: '', accepted: false, handoff: false };
      const p = () => ctx.project ?? proj(ctx, 'halden');
      const r412 = ctx.data.runs.find(r => r.id === 'r-412'), r415 = ctx.data.runs.find(r => r.id === 'r-415'), r418 = ctx.data.runs.find(r => r.id === 'r-418');
      const seesNow = (n, past) => `<p class="po-sees">This Run ${past ? 'saw' : 'sees'}: this Project + ${n} item${n === 1 ? '' : 's'} you picked. Nothing from other Projects or libraries.</p>`;
      const chips = () => {
        const all = m.team ? [...m.chips, 'Studio KYC checklist v4 · Team library'] : m.chips;
        return `<div class="po-gets"><span class="po-label">Gets</span><ul class="po-chips" aria-label="What the run gets">${all.map(n => `<li>${c(n)}<button type="button" class="dk-iconbtn po-x" data-act="remove" data-chip="${esc(n)}" aria-label="Remove ${esc(n)}">×</button></li>`).join('')}</ul>${btn('Add from Project', 'add', 'dk-quiet', 'aria-haspopup="menu"')}</div>`;
      };
      const count = () => m.chips.length + (m.team ? 1 : 0);
      function composer(prefix = '') {
        return pageHTML(`${prefix}${head('run', 'New Run', moreBtn)}<p class="po-ask">Ask about ${c(p().name)}</p>${chips()}${seesNow(count())}
          <textarea class="po-draft" aria-label="What should it do?" placeholder="What should it do?" rows="3">${esc(m.draft)}</textarea>${verbs([['Continue', 'continue', 'dk-primary']])}`);
      }
      function allow(denied) {
        const sends = denied ? `blocked · Halden Bank IT does not allow sending ${c('Halden KYC requirements v2.pdf')} out of this Mac` : `the ${count()} items, to Claude`;
        return pageHTML(`${head('run', 'New Run')}<h2 tabindex="-1">Allow this Run</h2>${facts([
          ['Gets', `${count()} items you picked`], ['Runs on', 'Claude · Studio account'], ['Spends up to', '€0.40 · 10 minutes'], ['Sends out', sends],
          ['Writes', 'nothing on its own; it proposes changes you review'], ['Browser', 'no'], ['Checked', 'no card numbers or passwords in the items'],
        ])}${verbs(denied ? [['Cancel', 'cancel'], ['Change what it gets', 'back', 'dk-primary']] : [['Cancel', 'cancel'], ['Allow until 14:40', 'allow', 'dk-primary']])}`);
      }
      function running(kind) {
        const status = {
          running: `Running · 3 of 5 sources read · about 4 minutes left`,
          attention: `Needs you: Claude asks for a Figma page it can’t read.`,
          ended: `Stopped by you at 14:21. 2 of 5 sources were read; nothing was written.`,
          failed: `Failed at 14:22: the reply was not in the agreed form. Nothing was kept or written.`,
        }[kind];
        const vs = { running: [['Stop', 'stop']], attention: [['Stop', 'stop'], ['Allow 1 more item', 'allow-more', 'dk-primary']], ended: [['Try again as a new run', 'retry']], failed: [['Try again as a new run', 'retry']] }[kind];
        return pageHTML(`${head('run', c(r415.title), moreBtn)}<p class="po-status">${esc(status)}</p>${verbs(vs)}
          <p class="po-sub">${kind === 'running' || kind === 'attention' ? 'Allowed until 14:40 · Claude · Studio account · can’t use your browser' : 'Was allowed until 14:40 · Claude · Studio account'}</p>`);
      }
      function result(extra = '') {
        const proposal = ctx.data.knowledge.find(k => k.kind === 'proposal');
        const prop = m.accepted ? `<p class="po-row-done">Saved to ${c(p().name)} · receipt dn-rc-8812</p>`
          : `<p class="po-prop">${c(proposal.title)}</p>${verbs([['Edit', 'edit'], ['Not now', 'later'], ['Reject', 'reject'], ['Accept', 'accept', 'dk-primary']])}`;
        return pageHTML(`${head('run', c(r412.title), moreBtn)}<p class="po-status">Result ready · checked against this Project at 14:31 · took ${esc(r412.took)}</p>${extra}${seesNow(2, true)}
          <div class="po-output" data-output></div>
          <p class="po-check">Checked: 4 of 5 lines are backed by your sources. Not from your sources: ${c('Finding: Onfido keeps a 12-month minimum only on its enterprise tier.')}</p>
          <h2>1 proposal for this Project</h2>${prop}`);
      }
      function code() {
        return pageHTML(`${head('run', c(r418.title), moreBtn)}<p class="po-status">Result ready · checked at 14:31</p><h2>Changes from this Run</h2>${facts([
          ['Where', `sync-engine (Code Environment) · branch run/r-418`], ['Based on', '3f9c2e1, frozen when the run started'],
          ['Changed', `${r418.files.length} files · +${r418.diff.added} −${r418.diff.removed}: ${r418.files.map(c).join(', ')}`],
          ['Checks', r418.checks.map(k => `${esc(k.name)}: ${esc(k.result)}`).join(' · ')],
        ])}${verbs([['Merge', 'merge'], ['Discard', 'discard'], ['Open in VS Code', 'editor'], ['Look at the changes', 'diff', 'dk-primary']])}`);
      }
      function draw() {
        const s = ctx.state;
        if (!ctx.ai.on('runs')) { ctx.root.innerHTML = ''; return; }
        let html;
        if (s === 'composer' || s === 'team') html = composer();
        else if (s === 'handoff') { m.draft = Dunton.input() ?? m.draft; html = composer(`<p class="po-from">From the command box: your question and ${count()} items. Nothing has run.</p>`); } // the typed task rides in the link (R-ux2-P5-1)
        else if (s === 'allow') html = allow(false);
        else if (s === 'denied') html = allow(true);
        else if (s === 'result') html = result();
        else if (s === 'browser') html = result(`<p class="po-status">Claude asks to use your browser: open 2 Persona pages in Studio for 10 minutes. ${link('Look', 'lease')}</p>`);
        else if (s === 'code') html = code();
        else html = running(s);
        ctx.root.innerHTML = html;
        const out = ctx.root.querySelector('[data-output]');
        if (out) out.replaceWith(ctx.contentRegion('run-output', { blocks: ctx.data.runOutputs['r-412'] }));
      }
      function more(at) {
        const ex = ctx.settings.explain('ai.acts');
        ctx.openMenu([{ heading: ex.text }, { label: 'Turn off Runs for this Project', scope: 'project', setting: 'ai.acts' }, { label: `Turn off Runs for ${shortName(ctx.profile)}`, scope: 'profile', setting: 'ai.acts' }, 'separator', { label: 'Open the Record', rec: true }],
          { at, label: 'More', onPick(it) {
            if (it.rec) return ctx.go('17e-health', {});
            ctx.settings.set('ai.acts', false, { scope: it.scope, toast: it.scope === 'project' ? `Runs are off for ${p().name}` : `Runs are off for ${shortName(ctx.profile)}` });
          } });
      }
      function addMenu(at) {
        const items = [{ heading: 'Sources' }, ...ctx.data.downloads.slice(0, 3).map(d => ({ label: d.name, chip: d.name })), { heading: 'Project Knowledge' },
          ...ctx.data.knowledge.slice(0, 3).map(k => ({ label: k.title, chip: k.title })), { heading: 'Team library (exact version)' }, ...ctx.data.library.map(l => ({ label: `${l.title} · ${l.from}`, team: true }))];
        ctx.openMenu(items, { at, label: 'Add from Project', onPick(it) { if (it.team) m.team = true; else if (it.chip && !m.chips.includes(it.chip)) m.chips.push(it.chip); draw(); } });
      }
      onClick(ctx, (act, b) => {
        if (act === 'more') return more(b);
        if (act === 'add') return addMenu(b);
        if (act === 'remove') { if (b.dataset.chip.endsWith('Team library')) m.team = false; else m.chips = m.chips.filter(x => x !== b.dataset.chip); return draw(); }
        if (act === 'continue') { m.draft = ctx.root.querySelector('.po-draft')?.value ?? m.draft; return ctx.go('17d-run-review', { state: 'allow' }); }
        if (act === 'back' || act === 'cancel' || act === 'retry') return ctx.go('17d-run-review', { state: 'composer' });
        if (act === 'allow') { ctx.toast('Run started · ends by 14:40'); return ctx.go('17d-run-review', { state: 'running' }); }
        if (act === 'stop') { ctx.toast('Stopped. Nothing was written.'); return ctx.go('17d-run-review', { state: 'ended' }); }
        if (act === 'allow-more') { ctx.toast('1 more item allowed for this run'); return ctx.go('17d-run-review', { state: 'running' }); }
        if (act === 'accept') { m.accepted = true; draw(); ctx.toast(`Saved to ${p().name}`, { undo: () => { m.accepted = false; draw(); } }); return; }
        if (act === 'later' || act === 'reject' || act === 'edit') { ctx.toast({ later: 'Kept for later in Project Knowledge', reject: 'Rejected. Nothing was saved.', edit: 'Opens in Project Knowledge' }[act]); return; }
        if (act === 'lease') return ctx.go('51-lease-grant', {});
        if (act === 'diff' || act === 'editor') return ctx.toast(act === 'diff' ? 'The changes open beside the run' : 'Opens in VS Code');
        if (act === 'merge' || act === 'discard') return ctx.toast(act === 'merge' ? 'Merged into main · receipt dn-rc-8820' : 'Discarded. The branch is kept for 30 days.');
      });
      ctx.root.addEventListener('input', e => { if (e.target.matches('.po-draft')) m.draft = e.target.value; }, { signal: ctx.signal });
      return {
        setState(s) {
          m.team = s === 'team'; m.handoff = s === 'handoff';
          if (s === 'handoff') m.draft = 'Compare Persona and Onfido pricing for 5,000 checks a month';
          ctx.shell.status({ projectProgress: s === 'running' || s === 'attention' ? { value: r415.progress ?? 0.6, label: r415.detail } : null });
          // The tab is named for what it is only while Runs is on; off means the name says nothing about them.
          const own = ctx.shell.tabs.list().find(t => t.view === '17d-run-review');
          if (own) ctx.shell.tabs.update(own.id, { title: ctx.ai.on('runs') ? `Run: ${p().name}` : 'Ask about this Project' });
          draw(); focusH1(ctx);
          if (s === 'allow' || s === 'denied') ctx.root.querySelector('h2')?.focus();
        },
        update: draw,
        onKey(k) {
          if (k === 'Escape' && (ctx.state === 'allow' || ctx.state === 'denied')) { ctx.go('17d-run-review', { state: 'composer' }); return true; }
          if (k === 'Meta+Enter' && ctx.root.querySelector('.po-draft')) { ctx.go('17d-run-review', { state: 'allow' }); return true; }
          return false;
        },
        unmount() { ctx.shell.status({ projectProgress: null }); },
      };
    },
  });
  Dunton.command({ id: 'run:ask', project: true, label: 'Ask about this Project', need: ['ask about this Project', 'start a run', 'run'], run: ctx => ctx.go('17d-run-review', { state: 'composer' }) });

  // ───────────────────────── 17e · Record ─────────────────────────
  Dunton.view({
    id: '17e-health', variant: 'a', name: 'Line, menu, page', familiar: 'new', slot: 'page', tabTitle: 'Record',
    states: [
      { id: 'quiet', label: 'Healthy / quiet' }, { id: 'degraded', label: 'Degraded · saving and Runs paused' }, { id: 'activity', label: 'Receipt and activity · a row expanded' },
      { id: 'policy', label: 'Policy outcome · six words' }, { id: 'attention', label: 'Run attention / recovery', needsAI: 'acts' }, { id: 'observed', label: 'Future observed-session health · nothing today' },
      { id: 'vault', label: 'Vault/reconciliation recovery' }, { id: 'audits', label: 'Separate audits · browser access' },
    ],
    quietState: 'quiet', taskState: 'activity', keys: ['Escape'],
    mount(ctx) {
      const m = { open: null, filter: 'everything' };
      const p = () => ctx.project ?? proj(ctx, 'halden');
      const runs = () => ctx.ai.on('runs');
      // Rows: a sentence, a time, one quiet verb, and facts when opened. Run rows exist only with Runs on.
      function rows(s) {
        const R = [];
        if (s === 'attention' && runs()) R.push({ id: 'att', day: 'Today', text: `The Run ${c('Summarize Tokio issue #6431')} needs you: it asks for a page it can’t read`, time: '15:19', verb: ['Open the run', 'run'], run: true, outcome: 'Asked you' });
        if (s === 'vault') R.push({ id: 'vlt', day: 'Today', text: `${c('decisions/passkeys.md')} was changed in VS Code and ${runs() ? 'by a Run' : 'in Dunton'} at the same time`, time: '15:18', verb: ['Resolve', 'vault'], outcome: 'Waiting for you' });
        if (s === 'audits') R.push({ id: 'aud', day: 'Today', text: 'You ended a Run’s access to 2 of your tabs', time: '15:17', verb: ['Details in Runs', 'audit'], run: true, outcome: 'Ended by you' });
        R.push({ id: 'pend', day: 'Today', text: `Saving decision ${c('Use passkeys for step-up authentication')} · still saving to the Project`, time: '15:17', outcome: 'Waiting' });
        if (runs()) R.push({ id: 'acc', day: 'Today', text: `You accepted 1 proposal from the Run ${c('Compare Persona and Onfido pricing')}`, time: '15:16', verb: ['Open', 'run'], run: true, outcome: 'Saved · receipt dn-rc-8812' });
        if (runs()) R.push({ id: 'blk', day: 'Today', text: `Blocked: the Run tried to open ${c('Inbox (12) · ilinca@tessellate.studio')}, a tab you didn’t allow`, time: '15:12', verb: ['Details', 'open'], run: true, outcome: 'Blocked' });
        if (runs()) R.push({ id: 'grant', day: 'Today', text: `You allowed the Run ${c('Compare Persona and Onfido pricing')} until 15:35`, time: '15:05', verb: ['Details', 'open'], run: true, outcome: 'Allowed' });
        if (s === 'policy') {
          R.push({ id: 'ask', day: 'Today', text: 'Asked you: Notion wanted to archive 2 pages; you said no', time: '13:50', outcome: 'Turned down' });
          R.push({ id: 'exp', day: 'Today', text: `Ran out: the time you gave the Run ${c('Draft the Halden letter')} ended before it started`, time: '13:40', run: true, outcome: 'Ran out' });
        }
        R.push({ id: 'reopen', day: 'Yesterday', text: `Dunton reopened 6 tabs in ${esc(where(ctx, 'studio-halden'))}`, time: '09:12', outcome: 'Done' });
        R.push({ id: 'file', day: 'Yesterday', text: `${c('copy/consent-screen-copy.md')} changed in VS Code · saved to the Project`, time: '18:40', verb: ['Open', 'vault'], outcome: 'Saved · receipt dn-rc-8790' });
        R.push({ id: 'sent', day: 'Earlier', text: `Sent 2 of 3 changes to ${c('Notion · Halden wiki')} · not sent: ${c(failedSend().what.replace(/^Sent /, ''))}`, time: '23 Oct', verb: ['Open', 'send'], outcome: 'Partly done · Halden Bank IT does not allow that one to leave this Mac', where: 'Notion · Halden wiki' });
        return R.filter(r => !r.run || runs()).filter(r => m.filter === 'everything' || (m.filter === 'runs' && r.run) || (m.filter === 'files' && r.id.match(/vlt|file/)) || (m.filter === 'sent' && r.id === 'sent') || (m.filter === 'blocked' && /Blocked|Turned|Ran out/.test(r.outcome)));
      }
      const failedSend = () => ctx.data.destinations.notion.receipts.find(r => r.outcome !== 'done');
      // The status line counts what the rows below say; it never calls a page with a failure "working".
      const health = (s, R) => {
        if (s === 'degraded') return status(`Saving to this Project ${runs() ? 'and Runs are' : 'is'} paused: Dunton’s helper (1.4) is older than this window needs (1.6). Browsing and reading this Project work.`);
        const n = test => R.filter(r => test(r.outcome)).length;
        const parts = [[n(o => o.startsWith('Partly done')), 'send failed in part', 'sends failed in part'], [n(o => o === 'Blocked'), 'blocked', 'blocked'],
          [n(o => o === 'Waiting for you' || o === 'Asked you'), 'needs you', 'need you'], [n(o => o === 'Waiting'), 'still saving', 'still saving']]
          .filter(([k]) => k).map(([k, one, many]) => `${k} ${k === 1 ? one : many}`);
        return status(`${parts.length ? parts.join(' · ') : 'Nothing needs you'} · last change ${esc(p().last)}`);
      };
      function draw() {
        const s = ctx.state; const R = rows(s); const days = [...new Set(R.map(r => r.day))];
        const row = r => `<li ${r.run ? 'data-ai-feature="runs"' : ''}><div class="po-row"><button type="button" class="po-row-text" data-act="toggle" data-row="${r.id}" aria-expanded="${m.open === r.id}">${r.text}</button>${meta(r.time)}${r.verb ? link(r.verb[0], r.verb[1]) : ''}</div>
          ${m.open === r.id ? `<div class="po-row-facts">${facts([['Who', 'you'], ['Outcome', esc(r.outcome)], ['Where', r.where ? c(r.where) : 'this Project']])}</div>` : ''}</li>`;
        const filt = `<button type="button" class="dk-btn dk-quiet dn-page-scope" data-act="filter" aria-haspopup="menu">Show: ${esc({ everything: 'everything', runs: 'Runs', files: 'Files', sent: 'Sent elsewhere', blocked: 'Blocked or failed' }[m.filter])} ${icon('chevron', 14)}</button>`;
        const update = s === 'degraded' ? `<p class="dn-page-actions">${btn('Update Dunton', 'update', 'dk-primary')}</p>` : '';
        ctx.root.innerHTML = pageHTML(`${head('list', 'Record', filt)}${health(s, R)}${update}${days.map(d => `<section class="dn-page-section"><h2>${esc(d)}</h2><ul class="po-rows">${R.filter(r => r.day === d).map(row).join('')}</ul></section>`).join('')}`);
      }
      onClick(ctx, (act, b) => {
        if (act === 'toggle') { m.open = m.open === b.dataset.row ? null : b.dataset.row; draw(); ctx.root.querySelector(`[data-row="${b.dataset.row}"]`)?.focus(); return; }
        if (act === 'filter') {
          const opts = [['everything', 'everything'], ...(runs() ? [['runs', 'Runs']] : []), ['files', 'Files'], ['sent', 'Sent elsewhere'], ['blocked', 'Blocked or failed']];
          return ctx.openMenu(opts.map(([v, l]) => ({ label: l, role: 'menuitemradio', checked: m.filter === v, v })), { at: b, label: 'Show', onPick: it => { m.filter = it.v; draw(); } });
        }
        if (act === 'run') return ctx.go('17d-run-review', { state: 'result' });
        if (act === 'back') return ctx.go('03-home', {});
        if (act === 'vault') return ctx.go('26-vault', { state: 'conflict' });
        if (act === 'send') return ctx.go('25-export-sync', { state: 'receipt' });
        if (act === 'audit') return ctx.go('52-lease-audit', {});
        if (act === 'update') return ctx.toast(`Dunton 1.6 is downloading. Saving${runs() ? ' and Runs come' : ' comes'} back when it restarts.`);
        if (act === 'open') { ctx.toast('Receipt dn-rc-8812 · kept with the Project'); }
      });
      return {
        setState(s) {
          m.open = s === 'activity' ? 'sent' : null; m.filter = 'everything';
          ctx.shell.status({ health: s === 'degraded' ? { words: 'Saving paused', view: '17e-health', state: 'degraded' } : null });
          draw(); focusH1(ctx);
        },
        update: draw,
        onKey(k) { if (k === 'Escape' && m.open) { m.open = null; draw(); return true; } return false; },
        unmount() { ctx.shell.status({ health: null }); },
      };
    },
  });
  Dunton.command({ id: 'record:open', project: true, label: 'What happened in this Project', need: ['what happened', 'activity', 'receipts', 'is everything working'], run: ctx => ctx.go('17e-health', { state: 'quiet' }) });

  // ───────────────────────── 25 · Send page ─────────────────────────
  // [id, label, word before the part, word before the place]: each operation reads as one sentence.
  const OPS = [['once', 'make one copy', 'of', 'in'], ['mirror', 'keep an up-to-date copy', 'of', 'in'], ['pull', 'bring in changes', 'to', 'from'], ['peer', 'sync', '', 'both ways with']];
  const SCOPES = [['all', 'the whole Project'], ['knowledge', 'Project Knowledge'], ['selected', '3 selected items'], ['report', 'the report “Vendor comparison”']];
  const DESTS = [['folder', 'a folder on this Mac'], ['file', 'a .duntonproject file'], ['notion', 'Notion · Halden wiki'], ['drive', 'Google Drive']];
  const SIZES = [['records', 'only the records'], ['files', 'records and files'], ['history', 'records, files and history']];
  Dunton.view({
    id: '25-export-sync', variant: 'a', name: 'Line, menu, page', familiar: 'new', slot: 'page', tabTitle: 'Send',
    states: [
      { id: 'choose', label: 'Choose operation and scope' }, { id: 'handoff', label: 'Command handoff · “mirror this to Notion”' }, { id: 'export', label: 'Portable export · plan' },
      { id: 'connect', label: 'Needs connection' }, { id: 'capability', label: 'Destination capability and mapping' }, { id: 'preview', label: 'Preview and approval · mirror' },
      { id: 'active', label: 'Active destination · up to date elsewhere' }, { id: 'drift', label: 'Drift, conflict, remote disappearance' }, { id: 'receipt', label: 'Receipt and partial recovery' },
    ],
    quietState: 'choose', taskState: 'export', keys: ['Escape'],
    mount(ctx) {
      const m = { op: null, scope: null, dest: null, size: 'files', signed: true, showSent: false };
      const p = () => ctx.project ?? proj(ctx, 'halden');
      const lab = (list, v, empty) => list.find(x => x[0] === v)?.[1] ?? empty;
      const pick = (name, list, v, empty, act, first = false) => { const t = lab(list, v, empty); return `<button type="button" class="dk-btn dk-quiet po-pick${v ? '' : ' is-empty'}" data-act="${act}" aria-label="${esc(name)}" aria-haspopup="menu">${esc(first ? t[0].toUpperCase() + t.slice(1) : t)} ${icon('chevron', 14)}</button>`; };
      // The sentence opens filled (FS15): the person changes one word instead of composing three. Each word is a menu.
      const sentence = () => { const op = OPS.find(o => o[0] === m.op); const w = i => (op ? op[i] : '') && `<span>${op[i]}</span>`;
        return `<p class="po-sentence">${pick('What to do', OPS, m.op, 'do what', 'op', true)} ${w(2)} ${pick('Which part', SCOPES, m.scope, 'which part', 'scope')} ${w(3)} ${pick('Where', DESTS, m.dest, 'where', 'dest')}</p>`; };
      const complete = () => m.op && m.scope && m.dest;
      function plan(s) {
        if (!complete()) return '';
        if (m.dest === 'notion' && !m.signed) return `${facts([['Sign in', 'Sign in to Notion to see what it can hold · uses the Studio browser for the sign-in page']])}${decide('Sign in to Notion', 'signin')}`;
        if (m.dest === 'folder' || m.dest === 'file') return `${facts([
          ['What it copies', ctx.ai.on('threads') ? '23 sources, 7 decisions, 3 Threads as text, 6 views' : '23 sources, 7 decisions, 6 views'], ['Includes', pick('What to include', SIZES, m.size, 'records and files', 'size')], ['Changed on the way', '2 PDFs over 50 MB become links'],
          ['Left out', '1 note: Halden Bank IT does not allow it to leave this Mac'], ['Where', `~/Documents/${c(p().name)}${m.dest === 'file' ? '.duntonproject' : ''}`], ['When', 'once, now · based on this Project at 14:31'],
        ])}${decide('Make the copy', 'copy')}`;
        const cap = [['Notion can', 'make and update pages, attach files, archive pages'], ['Notion can’t', 'keep links between items (they become text), notice edits made there'], ['Mapping', 'Notion 2 · Dunton’s']];
        if (s === 'capability') return `${facts(cap)}${decide('Preview changes', 'preview')}`;
        return `${facts([['Based on', 'this Project at 14:31'], ['Makes', '12 pages'], ['Updates', '3 pages'], ['Leaves unchanged', '8 pages'], ['Changes on the way', '2 PDFs become links'], ['Leaves out', '1 note: Halden Bank IT does not allow it to leave this Mac'], ['Would archive there', 'nothing']])}
          ${decide('Send 15 changes · allowed for 10 minutes', 'send')}`;
      }
      function active(s) {
        const d = ctx.data.destinations.notion;
        let text, vs;
        if (s === 'drift') { text = `${c(d.name)} changed ${d.drifted.length} items since you last sent: ${d.drifted.map(c).join(', ')}. The page ${c(d.moved[0])} is gone or moved.`; vs = [['Bring them in', 'pull'], ['Overwrite after a look', 'preview'], ['Find the page', 'find'], ['Stop keeping it up to date', 'stop']]; }
        else { text = `${c(d.name)} · Project Knowledge · ${d.counts.synced} of ${d.counts.pages} pages up to date · last sent 2 h ago from 14:31 · 3 changes waiting`; vs = [['Send', 'send'], ['Pause', 'pause']]; }
        return `<h2>Up to date elsewhere</h2><div class="po-row"><p class="po-row-p">${text}</p></div>${verbs(vs)}<p class="po-sub">Dunton’s copy is never changed by this. Nothing here can delete Project work.</p>`;
      }
      function receipt() {
        const d = ctx.data.destinations.notion;
        const rows = d.receipts.map(r => `<li><div class="po-row"><span class="po-row-p">${c(r.what)} · ${r.outcome === 'done' ? 'sent' : 'left out: Halden Bank IT does not allow it'}</span>${meta(r.at)}</div></li>`).join('');
        return `<h2>Sent to ${c(d.name)}</h2><p class="po-status">Sent 2 of 3 changes · 1 left out</p><ul class="po-rows">${rows}</ul>${verbs([['Try the 1 again (same thing, nothing more)', 'retry']])}`;
      }
      function draw() {
        const s = ctx.state;
        const from = s === 'handoff' ? '<p class="po-from">From the command box: “mirror this to Notion”. Nothing has been sent.</p>' : '';
        const body = s === 'active' || s === 'drift' ? active(s) : s === 'receipt' ? receipt() : plan(s);
        const line = s === 'receipt' ? '' : status('Nothing leaves this Mac until you press the button at the end.');
        ctx.root.innerHTML = pageHTML(`${head('popup', 'Send')}${line}${from}${s === 'receipt' ? '' : sentence()}${body}`);
      }
      const menu = (at, list, key, label) => ctx.openMenu(list.map(([v, l]) => ({ label: l, role: 'menuitemradio', checked: m[key] === v, v })), { at, label, onPick: it => { m[key] = it.v; draw(); } });
      onClick(ctx, (act, b) => {
        if (act === 'op') return menu(b, OPS, 'op', 'What to do');
        if (act === 'scope') return menu(b, SCOPES, 'scope', 'Which part');
        if (act === 'dest') return menu(b, DESTS, 'dest', 'Where to');
        if (act === 'size') return menu(b, SIZES, 'size', 'What to include');
        if (act === 'cancel' || act === 'back') return ctx.go('03-home', {});
        if (act === 'signin') { m.signed = true; return draw(); }
        if (act === 'copy') return ctx.toast(`Copy made in ~/Documents · based on this Project at 14:31`);
        if (act === 'preview') return ctx.go('25-export-sync', { state: 'preview' });
        if (act === 'send') { ctx.toast('Sent 15 changes to Notion · receipt dn-rc-8830'); return ctx.go('25-export-sync', { state: 'active' }); }
        if (act === 'pause') return ctx.toast('Paused. Nothing more is sent until you resume.', { undo: () => {} });
        if (act === 'pull') return ctx.toast('2 changes from Notion wait for your review in Project Knowledge');
        if (act === 'find' || act === 'stop') return ctx.toast(act === 'find' ? 'Choose the page in Notion' : 'Stopped. Dunton’s copy is untouched.', { undo: () => {} });
        if (act === 'retry') return ctx.toast('Tried again: still not allowed to leave this Mac');
      });
      return {
        setState(s) {
          Object.assign(m, { op: 'once', scope: 'all', dest: 'folder', size: 'files', signed: true });
          if (s === 'handoff' || s === 'connect' || s === 'capability' || s === 'preview' || s === 'active' || s === 'drift') Object.assign(m, { op: 'mirror', scope: 'knowledge', dest: 'notion' });
          if (s === 'export') Object.assign(m, { op: 'once', scope: 'all', dest: 'file' });
          if (s === 'connect') m.signed = false;
          draw(); focusH1(ctx);
        },
        update: draw,
        onKey(k) { if (k === 'Escape') { ctx.go('03-home', {}); return true; } return false; },
        unmount() {},
      };
    },
  });
  Dunton.command({ id: 'send:notion', project: true, label: 'Mirror this Project to Notion', need: ['mirror this to Notion', 'send this somewhere', 'export the Project'], run: ctx => ctx.go('25-export-sync', { state: 'handoff' }) });

  // ───────────────────────── 26 · Files page ─────────────────────────
  Dunton.view({
    id: '26-vault', variant: 'a', name: 'Line, menu, page', familiar: 'new', slot: 'page', tabTitle: 'Files',
    states: [
      { id: 'watching', label: 'Watching / clean' }, { id: 'browse', label: 'Browse Project files · a note open' }, { id: 'find', label: 'Bounded search' },
      { id: 'unsupported', label: 'Unsupported preview · PDF' }, { id: 'applied', label: 'Clean change applied' }, { id: 'new-file', label: 'New file discovered' },
      { id: 'review', label: 'Semantic or protected change needs review' }, { id: 'conflict', label: 'Concurrent change / conflict' }, { id: 'missing', label: 'Moved or missing' },
      { id: 'paused', label: 'Paused · not watching' }, { id: 'unavailable', label: 'Unavailable · disk not connected' },
    ],
    quietState: 'watching', taskState: 'review', keys: ['Escape'],
    mount(ctx) {
      const m = { open: new Set(), sel: null, q: '', view: null };
      const p = () => ctx.project ?? proj(ctx, 'halden');
      const F = () => ctx.data.files.halden;
      const byId = id => F().find(f => f.id === id);
      const pathOf = f => (f.parent ? `${byId(f.parent).name}${f.name}` : f.name);
      const bodyOf = f => { const k = Object.keys(ctx.data.vault.bodies).find(x => x.endsWith('/' + f.name)); return k ? ctx.data.vault.bodies[k] : null; };
      function tree() {
        const q = m.q.trim().toLowerCase();
        if (q) {
          const hits = F().filter(f => f.kind === 'file' && (f.name.toLowerCase().includes(q) || (bodyOf(f) ?? '').toLowerCase().includes(q)));
          return `<p class="po-sub">${hits.length} match${hits.length === 1 ? '' : 'es'} in this folder for “${esc(m.q)}”</p><ul class="po-tree" role="tree" aria-label="Matches">${hits.map(f => item(f, 1)).join('')}</ul>`;
        }
        return `<ul class="po-tree" role="tree" aria-label="Project files">${F().filter(f => !f.parent).map(f => item(f, 1)).join('')}</ul>`;
      }
      const item = (f, level) => {
        const folder = f.kind === 'folder', open = m.open.has(f.id);
        const kids = folder && open ? `<ul role="group">${F().filter(x => x.parent === f.id).map(x => item(x, level + 1)).join('')}</ul>` : '';
        return `<li role="treeitem" aria-level="${level}" ${folder ? `aria-expanded="${open}"` : ''} aria-selected="${m.sel === f.id}" tabindex="${m.sel === f.id || (!m.sel && f.id === 'f-1') ? 0 : -1}" data-id="${f.id}"><span class="po-ti">${folder ? icon('right', 12) : ''}${c(f.name)}${f.size ? meta(f.size) : ''}</span>${kids}</li>`;
      };
      function preview(s) {
        const f = m.sel && byId(m.sel);
        if (!f || f.kind === 'folder') return `<p class="po-sub">${m.sel ? 'A folder. Open it to see its files.' : 'Pick a file to read it here.'}</p>`;
        if (!/\.md$/.test(f.name)) return `<h2>${c(f.name)}</h2><p>${esc(f.name.split('.').pop().toUpperCase())} · ${esc(f.size)}. Dunton doesn’t show ${esc(f.name.split('.').pop().toUpperCase())}s here.</p>${verbs([['Show in Finder', 'finder'], ['Open with Preview', 'open-with']])}`;
        if (s === 'conflict' && f.id === 'f-13') return conflict(f);
        const body = bodyOf(f);
        const waits = s === 'review' && f.id === 'f-13';
        return `<h2>${c(pathOf(f))}</h2>${waits ? `<p class="po-status">Changed in VS Code and ${writer().who} at the same time. It is an accepted decision, so Dunton kept the old one until you choose.</p><div class="po-verbs">${DuntonKit.buttons({ extra: [{ label: 'Keep the old one', act: 'keep' }], secondary: { label: 'Not now', act: 'later' }, primary: { label: 'Compare both', act: 'compare' } })}</div><p class="po-sub">Below: the old one, as Dunton kept it. Not now leaves it like this.</p>` : ''}
          <div class="po-body">${body ? c(body) : '<span class="po-sub">Showing the first 200 KB · Open in VS Code for the rest</span>'}</div>`;
      }
      // The other side of a conflict is a run only while Runs is on; otherwise it is an edit made in Dunton itself.
      const writer = () => (ctx.ai.on('runs') ? { who: `by run ${c('Compare Persona and Onfido pricing')}`, head: 'Run', keep: 'Accept the run’s' } : { who: 'in Dunton', head: 'Dunton', keep: 'Accept Dunton’s' });
      const conflict = f => { const other = writer();
        return `<h2>${c(pathOf(f))}</h2><p class="po-status">Changed in VS Code and ${other.who} at the same time. Nothing is chosen for you.</p>
        <div class="po-three"><div><h3>Before</h3><p>${c(bodyOf(f))}</p></div><div><h3>VS Code</h3><p>${c(bodyOf(f))} Review every 90 days.</p></div><div><h3>${other.head}</h3><p>${c(bodyOf(f))} Passkeys are required on new devices.</p></div></div>
        ${verbs([['Accept VS Code’s', 'take'], [other.keep, 'take-run'], ['Edit in VS Code', 'editor'], ['Keep the old one', 'keep']])}`; };
      function state(s) {
        if (s === 'unavailable') return `${status('Dunton can’t reach the Project folder right now: it is on a disk that is not connected (Ilinca’s SSD). The Project itself is safe in Dunton.')}${verbs([['Try again', 'retry'], ['Make a copy instead', 'export']])}`;
        if (s === 'paused') return `${status('Not watching. Changes in VS Code wait until you watch again.')}${verbs([['Watch again', 'watch']])}`;
        let extra = '';
        if (s === 'applied') extra = `<p class="po-row-p">${c('copy/consent-screen-copy.md')} changed in VS Code · saved to the Project · 14:12 ${link('Undo', 'undo-apply')}</p>`;
        if (s === 'new-file') extra = `<p class="po-row-p">New file ${c('copy/scratch.md')} is not part of the Project yet. ${link('Add as a note', 'adopt')} ${link('Leave it', 'leave')}</p>`;
        if (s === 'missing') extra = `<p class="po-row-p">${c('research/persona-quote.pdf')} is not on disk any more. Dunton kept its copy of what it knew. ${link('Find it', 'find-file')} ${link('Put it back from Dunton', 'restore')} ${link('Forget the file', 'forget')}</p>`;
        const line = s === 'review' || s === 'conflict' ? `Watching · 1 file waits for you: ${c('decisions/passkeys.md')}`
          : s === 'new-file' ? 'Watching · 1 new file is not in the Project yet'
          : s === 'missing' ? 'Watching · 1 file is missing'
          : `Watching · everything matches what Dunton knows · last change ${esc(p().last)}`;
        return `${status(line)}${extra}`;
      }
      function draw() {
        const s = ctx.state;
        const top = state(s);
        const tools = s === 'unavailable' ? '' : `<div class="po-tools">${btn('Show in Finder', 'finder')}${btn('Open in VS Code', 'editor')}${btn('New note', 'note')}${moreBtn}<input class="po-find" type="search" aria-label="Find in this folder" placeholder="Find in this folder" value="${esc(m.q)}"></div>`;
        const cols = s === 'unavailable' ? '' : `<div class="po-cols"><nav class="po-treebox" aria-label="Files">${tree()}</nav><section class="po-preview" aria-label="Preview">${preview(s)}</section></div>`;
        ctx.root.innerHTML = pageHTML(`${head('archive', 'Files')}${top}${tools}${cols}`);
      }
      const select = id => { const f = byId(id); if (!f) return; if (f.kind === 'folder') { m.open.has(id) ? m.open.delete(id) : m.open.add(id); } m.sel = id; draw(); ctx.root.querySelector(`[data-id="${id}"]`)?.focus(); };
      ctx.root.addEventListener('click', e => { const li = e.target.closest('[role=treeitem]'); if (li && !e.target.closest('[data-act]')) { e.stopPropagation(); select(li.dataset.id); } }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { if (e.target.matches('.po-find')) { m.q = e.target.value; draw(); ctx.root.querySelector('.po-find')?.focus(); const i = ctx.root.querySelector('.po-find'); i?.setSelectionRange(i.value.length, i.value.length); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const li = e.target.closest('[role=treeitem]'); if (!li) return;
        const all = [...ctx.root.querySelectorAll('[role=treeitem]')], i = all.indexOf(li);
        if (e.key === 'ArrowDown' && all[i + 1]) { e.preventDefault(); all[i + 1].focus(); }
        else if (e.key === 'ArrowUp' && all[i - 1]) { e.preventDefault(); all[i - 1].focus(); }
        else if (e.key === 'ArrowRight' && li.getAttribute('aria-expanded') === 'false') { e.preventDefault(); select(li.dataset.id); }
        else if (e.key === 'ArrowLeft' && li.getAttribute('aria-expanded') === 'true') { e.preventDefault(); select(li.dataset.id); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(li.dataset.id); }
      }, { signal: ctx.signal });
      onClick(ctx, act => {
        if (act === 'more') return ctx.openMenu([{ label: ctx.state === 'paused' ? 'Watch again' : 'Stop watching', act: 'watch' }], { at: ctx.root.querySelector('.po-more'), label: 'More', onPick: () => ctx.go('26-vault', { state: ctx.state === 'paused' ? 'watching' : 'paused' }) });
        if (act === 'watch') return ctx.go('26-vault', { state: 'watching' });
        if (act === 'back') return ctx.go('03-home', {});
        if (act === 'later') return ctx.toast('It waits here. The old one stays until you choose.');
        if (act === 'export') return ctx.go('25-export-sync', { state: 'export' });
        if (act === 'retry') return ctx.toast('Still not connected. The Project is safe in Dunton.');
        if (act === 'undo-apply') return ctx.toast('Put back. The old text is saved; the file on disk is unchanged.');
        if (act === 'adopt') { ctx.toast(`Added as a note to ${p().name}`, { undo: () => {} }); return ctx.go('26-vault', { state: 'watching' }); }
        if (act === 'leave' || act === 'forget') return ctx.go('26-vault', { state: 'watching' });
        if (act === 'take' || act === 'take-run' || act === 'keep') { ctx.toast({ take: 'Saved the VS Code version · receipt dn-rc-8841', 'take-run': 'Saved the other version · receipt dn-rc-8841', keep: 'Kept the old one. The file on disk was put back.' }[act], { undo: () => {} }); return ctx.go('26-vault', { state: 'browse' }); }
        if (act === 'compare') return ctx.go('26-vault', { state: 'conflict' });
        ctx.toast({ finder: 'Shown in Finder', editor: 'Opens in VS Code', note: 'New note: untitled.md in copy/', 'open-with': 'Opens with Preview', 'find-file': 'Choose the file in Finder', restore: 'Put back from Dunton’s copy' }[act] ?? 'Done');
      });
      return {
        setState(s) {
          m.open = new Set(); m.sel = null; m.q = '';
          if (s === 'browse') { m.open.add('f-12'); m.sel = 'f-13'; }
          if (s === 'review' || s === 'conflict') { m.open.add('f-12'); m.sel = 'f-13'; }
          if (s === 'unsupported') { m.open.add('f-1'); m.sel = 'f-3'; }
          if (s === 'find') m.q = 'passkeys';
          if (s === 'applied') { m.open.add('f-9'); m.sel = 'f-10'; }
          draw(); focusH1(ctx);
        },
        update: draw,
        onKey(k) { if (k === 'Escape' && m.q) { m.q = ''; draw(); ctx.root.querySelector('.po-find')?.focus(); return true; } return false; },
        unmount() {},
      };
    },
  });
  Dunton.command({ id: 'files:open', project: true, label: 'Browse this Project’s files', need: ['project files', 'open the folder', 'files on disk'], run: ctx => ctx.go('26-vault', { state: 'watching' }) });
})();
