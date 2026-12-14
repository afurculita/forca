// Project operations · D "The scope sentence" (Opus). Views 13, 17d, 17e, 25, 26 in one module.
// Design: views/project-ops/NOTES-opus.md. Every Project operation is one plain sentence that says exactly what it
// touches, shown at three sizes only: a bubble from the chrome control it is about (tell or ask, overlay slot), a
// one-column sheet (page slot), and a past-tense receipt row in Activity (17e). At rest the cluster draws nothing.
(() => {
  const K = DuntonKit, { esc, icon } = K;
  const L = 'd';
  const VIEWS = ['13-activation', '17d-run-review', '17e-health', '25-export-sync', '26-vault'];

  // ── small shared pieces ──
  const C = s => `<span data-heft="content">${esc(s)}</span>`;               // the person's own names (strings in DuntonData)
  const meta = s => `<span class="opd-meta" data-text="meta">${s}</span>`;
  const sp = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const pf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const where = (ctx, id) => { const s = sp(ctx, id); const p = pf(ctx, s?.profile); return `${C(p?.name ?? '')} · ${C(s?.name ?? '')}`; }; // Profile first (§ 4)
  const whereText = (ctx, id) => { const s = sp(ctx, id); const p = pf(ctx, s?.profile); return `${p?.name} · ${s?.name}`; };
  const project = ctx => ctx.project ?? ctx.data.projects.find(p => p.id === 'halden');
  const runsOn = ctx => ctx.ai.on('runs');
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const btn = (label, act, { kind = 'quiet', attrs = '' } = {}) => `<button type="button" class="dk-btn dk-${kind}" data-act="${act}" ${attrs}>${label}</button>`;
  const link = (label, act, attrs = '') => `<button type="button" class="dk-link" data-act="${act}" ${attrs}>${label}</button>`;
  const go = (ctx, view, state) => ctx.go(view, state ? { state } : {});

  // Arrow keys move between the rows of one list (choice rows in a bubble, files in a listing).
  function arrows(ctx) {
    ctx.root.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const rows = [...ctx.root.querySelectorAll('[data-row]')].filter(r => r.offsetParent);
      const i = rows.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length].focus();
    }, { signal: ctx.signal });
  }

  // ── Bubble: overlay slot. A tell never takes focus; an ask moves focus to its heading. ──
  function bubble({ kind = 'tell', glyph = 'info', title, body = '', rows = '', actions = '', feature = '' }) {
    const role = kind === 'ask' ? 'role="dialog" aria-modal="false" aria-labelledby="opd-bt"' : 'role="status"';
    return `<div class="opd-bubble" data-f6-region ${role} ${feature ? `data-ai-feature="${feature}"` : ''}>
      <div class="opd-b-head">${icon(glyph, 16)}<h2 id="opd-bt" tabindex="-1">${title}</h2></div>
      ${body ? `<p class="opd-b-body">${body}</p>` : ''}${rows ? `<div class="opd-b-rows" data-choice-set>${rows}</div>` : ''}
      ${actions ? `<div class="opd-b-acts">${actions}</div>` : ''}</div>`;
  }
  const close = `<button type="button" class="dk-iconbtn opd-x" data-act="dismiss" aria-label="Close">${icon('close', 14)}</button>`;
  const choiceRow = (inner, act, attrs = '') => `<button type="button" class="opd-row" data-row data-act="${act}" ${attrs}>${inner}</button>`;

  // Place the bubble against a chrome control, in window coordinates (shell.anchor). Side layouts: to the right.
  function place(ctx, anchorName) {
    const el = ctx.root.querySelector('.opd-bubble'); if (!el) return;
    const W = ctx.windowSize, a = ctx.shell.anchor(anchorName) ?? ctx.shell.anchor('project');
    const bw = el.offsetWidth, bh = el.offsetHeight;
    let x, y;
    if (!a) { const p = ctx.shell.page.rect(); x = p.x + p.width - bw - 16; y = p.y + 12; }
    else if ((ctx.layout === 'vtabs' || ctx.layout === 'sidebar') && a.x < W.width / 3) { x = a.x + a.width + 10; y = a.y; }
    else { y = a.y + a.height + 8; x = anchorName === 'plate' ? a.x : a.x + a.width - bw; }
    el.style.left = `${Math.max(8, Math.min(x, W.width - bw - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(y, W.height - bh - 8))}px`;
  }
  function layer(ctx, html, anchorName, { focus = false } = {}) {
    ctx.root.style.pointerEvents = 'none';
    ctx.root.innerHTML = html;
    if (!html) return;
    place(ctx, anchorName);
    requestAnimationFrame(() => place(ctx, anchorName));
    if (focus) ctx.root.querySelector('.opd-bubble h2')?.focus({ preventScroll: true });
  }

  // ── Sheet: page slot, one column. Heading, the scope sentence ("This …"), then at most three steps. ──
  // On the internal-page template (core/pages.css): glyph · h1 · its one menu, then one status line. The sidebar title
  // names the Project, so there is no "← Project" link; a page inside Project files keeps its way back to the listing.
  const GLYPH = { '17d-run-review': 'run', '17e-health': 'list', '25-export-sync': 'popup', '26-vault': 'archive' };
  function sheet(ctx, { title, scope = '', menu = '', body = '', backTo }) {
    const back = backTo ? `<p class="opd-top">${link(`${icon('back', 14)} <span data-heft="content">${esc(backTo)}</span>`, 'home', `aria-label="Back to ${esc(backTo)}"`)}</p>` : '';
    return `<div class="opd-sheet"><div class="dn-page"><div class="dn-page-body">${back}
      <header class="dn-page-title">${icon(GLYPH[ctx.view.id] ?? 'info', 20)}<h1 tabindex="-1">${title}</h1>${menu ? `<span class="opd-menu">${menu}</span>` : ''}</header>
      ${scope ? `<p class="dn-page-status opd-scope">${scope}</p>` : ''}${body}</div></div></div>`;
  }
  // A finished step shows Change only when the page can reopen it (`change` names the act); never a button that does nothing.
  const step = (n, head, inner = '', { done = '', open = false, change = '' } = {}) => done
    ? `<li class="opd-step is-done"><span class="opd-n" aria-hidden="true">${n}</span><span class="opd-sl">${head}</span><span class="opd-sv">${done}</span>${change ? btn('Change', change, { attrs: `aria-label="Change: ${esc(head)}"` }) : ''}</li>`
    : `<li class="opd-step${open ? ' is-open' : ''}"><span class="opd-n" aria-hidden="true">${n}</span><div class="opd-sb"><h2>${head}</h2>${open ? inner : ''}</div></li>`;
  const steps = (...items) => `<ol class="opd-steps">${items.join('')}</ol>`;
  const facts = pairs => `<dl class="opd-facts">${pairs.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const radios = (name, opts, checked) => `<div class="opd-radios" role="radiogroup" data-choice-set>${opts.map(([v, l, note]) =>
    `<label class="opd-radio"><input type="radio" name="${name}" value="${v}" ${v === checked ? 'checked' : ''}><span>${l}${note ? ` ${meta(note)}` : ''}</span></label>`).join('')}</div>`;
  const rowList = rows => `<ul class="opd-list">${rows.join('')}</ul>`;
  const li = (main, side = '', extra = '') => `<li class="opd-li ${extra}"><span class="opd-li-main">${main}</span>${side ? `<span class="opd-li-side">${side}</span>` : ''}</li>`;
  const foot = (left, right) => `<p class="opd-foot">${left ?? ''}<span class="opd-foot-r">${right ?? ''}</span></p>`;

  // Shared page behaviour: ← and Escape return to the invoking Project surface without committing anything.
  function pageKeys(ctx) {
    return c => { if (c === 'Escape') { go(ctx, '03-home'); return true; } return false; };
  }
  function focusHeading(ctx) { ctx.root.querySelector('h1')?.focus({ preventScroll: true }); }

  // ════════════ 13 · Project activation ════════════
  const S13 = [
    { id: 'restore', label: 'Restore eligible View (silent)' },
    { id: 'first-use', label: 'First Project use · choose a Profile' },
    { id: 'create', label: 'Create new View · its own window' },
    { id: 'default-space', label: 'Last-active or default space' },
    { id: 'direct', label: 'Direct named-space activation (silent, across Profiles)' },
    { id: 'resolver', label: 'Resolver-selected cross-Profile activation · Undo' },
    { id: 'ambiguous', label: 'Ambiguous resolution · ask' },
    { id: 'run-context', label: 'Disposable Context · a Run’s window', needsAI: 'acts' },
    { id: 'unavailable', label: 'Context unavailable' },
    { id: 'restore-40', label: 'Difficult · restore at 40 tabs (silent)', tabSet: 'month3' },
  ];
  const SPACE13 = { restore: 'studio-halden', 'restore-40': 'studio-halden', create: 'studio-runtime', 'first-use': 'studio-general', 'default-space': 'studio-general',
    direct: 'halden-staging', resolver: 'studio-halden', ambiguous: 'studio-general', 'run-context': 'studio-runtime', unavailable: 'studio-general' };

  function draw13(ctx, m) {
    const s = m.state;
    if (m.hidden || s === 'restore' || s === 'restore-40' || s === 'direct') return layer(ctx, '', 'plate');
    if (s === 'create') return layer(ctx, bubble({ glyph: 'window', title: 'Projects open in their own window.',
      body: `This is ${where(ctx, 'studio-runtime')}: Studio’s sign-ins and its own tabs.`, actions: btn('Got it', 'dismiss') }), 'plate');
    if (s === 'first-use') {
      const q = ctx.data.projects.find(p => p.id === 'q1-hiring');
      const rows = m.general
        ? ctx.data.spaces.filter(x => !x.project && x.name === 'General').map(x => choiceRow(`${K.mark(x.profile, 16)}<b>${where(ctx, x.id)}</b>`, 'pick-space', `data-space="${x.id}"`)).join('')
        : ctx.data.profiles.map(p => choiceRow(`${K.mark(p, 16)}<b data-heft="content">${esc(p.name)}</b>${meta(`<span data-heft="content">${esc(p.managed ? p.policy.split(' · ')[0] : p.account)}</span>`)}`, 'pick-profile', `data-profile="${p.id}"`)).join('');
      return layer(ctx, bubble({ kind: 'ask', glyph: 'compass', title: `${C(q.name)} has no space yet.`,
        body: m.general ? 'Open it in a General space. Nothing joins the Project unless you save it there.' : 'Which Profile should it use? Its sign-ins and history come with it.',
        rows, actions: `${link(m.general ? 'Back to Profiles' : 'Open in a General space instead', 'toggle-general')}${btn('Cancel', 'dismiss')}` }), 'project', { focus: true });
    }
    if (s === 'default-space' || m.picker) {
      const p = ctx.data.projects.find(x => x.id === 'halden');
      const def = m.def ?? p.defaultSpace;
      const rows = ctx.data.spaces.filter(x => x.project === 'halden').map(x => choiceRow(`${K.mark(x.profile, 16)}<b>${where(ctx, x.id)}</b>${x.id === def ? meta(x.id === 'studio-halden' ? 'Last used · Default' : 'Default') : x.id === ctx.space.id && m.picker ? meta('Open now') : ''}`,
        m.setDefault ? 'set-default' : 'pick-space', `data-space="${x.id}"`)).join('');
      return layer(ctx, bubble({ kind: 'ask', glyph: 'compass', title: m.setDefault ? `Pick the default for ${C(p.name)}` : `${C(p.name)} opens in`, rows,
        actions: `${link(m.setDefault ? 'Back' : 'Change the default…', 'toggle-default')}${btn('Cancel', 'dismiss')}` }), m.picker ? 'plate' : 'project', { focus: true });
    }
    if (s === 'resolver') return layer(ctx, bubble({ glyph: 'compass', title: `Opened in a Studio window: ${C('KYC flow')}.`,
      body: `${C('Onboarding v3 · Flows')} belongs to ${C('Onboarding redesign')}. You were in Personal.`,
      actions: `${btn('Undo', 'undo-route')}${btn('Other spaces', 'other-spaces')}${close}` }), 'plate');
    if (s === 'ambiguous') {
      const rows = ['studio-halden', 'halden-staging'].map(id => choiceRow(`${K.mark(sp(ctx, id).profile, 16)}<b>${where(ctx, id)}</b>`, 'pick-space', `data-space="${id}"`)).join('');
      return layer(ctx, bubble({ kind: 'ask', glyph: 'compass', title: 'Which window should open this link?',
        body: `${C('halden.atlassian.net')} fits two places with different sign-ins.`, rows,
        actions: `${btn('Look without signing in', 'glance')}${btn('Cancel', 'dismiss')}` }), 'plate', { focus: true });
    }
    if (s === 'run-context') {
      if (!runsOn(ctx)) return layer(ctx, '', 'plate');
      return layer(ctx, bubble({ glyph: 'run', feature: 'runs', title: 'This window belongs to a Run.',
        body: 'It is signed out, and it closes when the Run ends. Your tabs and sign-ins are closed to it.', actions: `${btn('Stop Run', 'stop-run')}${close}` }), 'plate');
    }
    if (s === 'unavailable') return layer(ctx, bubble({ kind: 'ask', glyph: 'warning', title: `${where(ctx, 'halden-staging')} can’t open right now.`,
      body: 'Halden Bank IT’s sign-in check is locking the Profile. Nothing opened, and no other Profile was used.',
      rows: `${choiceRow('<b>Try again</b>', 'retry')}${choiceRow('<b>Look without signing in</b>', 'glance')}${choiceRow('<b>Open in another space…</b>', 'other-spaces')}`,
      actions: btn('Cancel', 'dismiss') }), 'plate', { focus: true });
    return layer(ctx, '', 'plate');
  }

  Dunton.view({
    id: '13-activation', variant: L, name: 'Scope sentence', familiar: 'chrome', slot: 'overlay',
    states: S13, quietState: 'restore', taskState: 'first-use', keys: ['Escape'],
    mount(ctx) {
      const m = { state: 'restore' };
      const draw = () => draw13(ctx, m);
      arrows(ctx);
      ctx.shell.address.onMove(() => place(ctx, m.picker || m.state !== 'first-use' && m.state !== 'default-space' ? 'plate' : 'project'));
      const hide = text => { m.hidden = true; draw(); if (text) ctx.announce(text); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'dismiss') return hide();
        if (a === 'toggle-general') { m.general = !m.general; return draw(); }
        if (a === 'toggle-default') { m.setDefault = !m.setDefault; return draw(); }
        if (a === 'other-spaces') { m.picker = true; m.state = 'default-space'; return draw(); }
        if (a === 'pick-profile') {
          const id = ctx.shell.spaces.create({ project: 'q1-hiring', profile: b.dataset.profile, name: 'Q1 hiring' });
          if (id) ctx.shell.spaces.activate(id);
          return hide(`New window: Q1 hiring · ${pf(ctx, b.dataset.profile).name}.`);
        }
        if (a === 'pick-space') { ctx.shell.spaces.activate(b.dataset.space); return hide(`${whereText(ctx, b.dataset.space)} window.`); }
        if (a === 'set-default') { m.def = b.dataset.space; m.setDefault = false; draw(); return ctx.toast(`${whereText(ctx, b.dataset.space)} is the default now`); }
        if (a === 'undo-route') { ctx.shell.spaces.activate('personal-general'); return hide('Back in General · Personal.'); }
        if (a === 'glance') { hide(); return ctx.toast('Opened in a Glance, signed out'); }
        if (a === 'retry') return ctx.toast('Still locked. Nothing was opened.');
        if (a === 'stop-run') { hide(); return ctx.toast('The Run stopped. Nothing was saved.'); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.assign(m, { state: s, hidden: false, general: false, picker: false, setDefault: false, def: null });
          ctx.shell.status({ runWindow: s === 'run-context' && runsOn(ctx) ? 'r-415' : null });
          const target = SPACE13[s];
          if (target && ctx.shell.spaces.current() !== target) ctx.shell.spaces.activate(target);
          if (s === 'restore' || s === 'restore-40') { const t = ctx.shell.tabs.list().find(x => !x.view); if (t) ctx.shell.tabs.select(t.id); ctx.announce('Studio · KYC flow window. Onboarding v3 · Flows.'); }
          if (s === 'create') ctx.announce('New window: Studio · Sync engine. Project Home.');
          if (s === 'resolver') ctx.announce('Opened in a Studio window: KYC flow. You were in Personal. Press F6 for Undo.');
          draw();
        },
        update() { if (m.state === 'run-context') ctx.shell.status({ runWindow: runsOn(ctx) ? 'r-415' : null }); draw(); },
        onKey(c) { if (c === 'Escape' && ctx.root.querySelector('.opd-bubble')) { hide(); return true; } return false; },
      };
    },
  });

  // ════════════ 17d · Run workspace and review ════════════
  const S17 = [
    { id: 'composer', label: 'Scoped composer' }, { id: 'handoff', label: 'Command-box handoff' },
    { id: 'tray', label: 'Source Tray and payload guard' }, { id: 'shared', label: 'Later shared-domain reference' },
    { id: 'grant', label: 'Run Grant (a step on the page)' }, { id: 'progress', label: 'Progress · working' },
    { id: 'recovery', label: 'Progress and recovery · ran out of time' }, { id: 'result', label: 'Cited result and local review' },
    { id: 'coding', label: 'Coding Run diff and review' }, { id: 'knowledge', label: 'Knowledge Change Set' },
    { id: 'browser-request', label: 'Browser action request' }, { id: 'visibility', label: 'Visibility line' },
  ].map(s => ({ ...s, needsAI: 'acts' }));
  // Where a Run lives. A Run the person typed (⌘K "Start a Run: “…”", the words in the link) runs in the space it was
  // started from, with that space's Project; nothing moves them. A link without typed words shows the catalogue's
  // fixture Run in KYC flow. Only the coding Run works in its own Project's space, and its page says so (UX3 F1).
  const SPACE17 = { coding: 'studio-runtime' };
  const typed = () => Dunton.input() != null;
  const ITEMS = [
    { name: 'Pricing · Persona', note: 'captured 24 Oct · sent as text' },
    { name: 'onfido-pricing-2026.pdf', note: '880 KB · 1 email address will be hidden' },
  ];
  const nowOf = ctx => ctx.clock.iso.slice(11, 16);

  // One grant, said the same everywhere: its tabs and its length come from the grant record that Run access (ctx.runAccess,
  // the core default) chose, so step 3, the progress line, a later request and the tab notice (51) cannot disagree.
  const grantOf = ctx => ctx.data.accessExamples[ctx.runAccess === 'read-only' ? 'readOnly' : 'withSending'];
  const minutes = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const lengthOf = g => minutes(g.expires) - minutes(g.granted);
  const RUN_WANTS = ['Pricing · Persona', 'Document verification · Onfido']; // every tab the fixture task needs; a smaller grant means a later request
  const count = (n, one, many) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

  // What the Run did under its grant. A kind the grant never allowed could not happen; an action on a tab outside the
  // grant was blocked. The result names every send, download and upload (UX3 F1 item 4).
  const LEVEL = scope => (/send/i.test(scope) ? 3 : /fill/i.test(scope) ? 2 : 1);
  const NEEDS = { opened: 1, filled: 2, sent: 3, downloaded: 3, uploaded: 3, refused: 1 };
  const VERB = { opened: 'Opened', filled: 'Filled a form on', sent: 'Sent the form on', downloaded: 'Downloaded', uploaded: 'Uploaded', refused: 'Blocked', held: 'Did not upload' };
  // Nothing outside what the person gave it leaves, or opens, without their yes (opus-control 3.1, 3.4). A file it was
  // not given, or a tab the task needs that is not one of Your tabs, makes the Run pause and ask ('asks'); the answer
  // (Dunton.runs, so 52 and 53 say the same) makes it happen once or not at all ('held', or 'refused' for a tab).
  // Any other tab outside Your tabs is blocked.
  function didUnder(ctx, g, items) {
    const given = items.map(it => it.name);
    return (ctx.data.actionLog[g.run] ?? []).filter(a => (NEEDS[a.kind] ?? 1) <= LEVEL(g.scope)).map(a => {
      const said = Dunton.runs.answer(g.run, a.target);
      if (['opened', 'filled', 'sent'].includes(a.kind) && !g.tabs.includes(a.target)) {
        if (a.kind !== 'opened' || !RUN_WANTS.includes(a.target)) return { ...a, kind: 'refused' };
        return said === 'allow' ? { ...a, allowed: true } : said === 'block' ? { ...a, kind: 'refused', said: 'no' } : { ...a, kind: 'asks', want: 'open' };
      }
      if (a.kind === 'uploaded' && !given.includes(a.target)) return said === 'allow' ? { ...a, allowed: true } : said === 'block' ? { ...a, kind: 'held', said: 'no' } : { ...a, kind: 'asks', want: 'upload' };
      return a;
    });
  }
  // A finished Run never waits: a question nobody answered left the file where it was and the tab closed to it.
  const settled = log => log.map(a => (a.kind !== 'asks' ? a : a.want === 'open' ? { ...a, kind: 'refused' } : { ...a, kind: 'held' }));
  // What the Run typed into a form, so the log says what about you left the browser (opus-control 3.10).
  const TYPED = { Company: 'Tessellate Studio', 'Monthly volume': '800' };
  const typedOf = a => a.fields?.map(f => (TYPED[f] ? `${f}: ${TYPED[f]}` : f)).join(' · ') ?? '';

  // The Run's world, built once per draw from where it lives: the Halden fixture Run in its own Project, or a Run the
  // person typed anywhere else, which may read only the first tab of its space and reports only that.
  function runWorld(ctx, home) {
    const space = home?.space ?? ctx.space, project = home ? home.project : ctx.project;
    const tab = home ? home.tab : firstTab(ctx);
    if (project?.id === 'halden') {
      const r = ctx.data.runs.find(x => x.id === 'r-412'), g = grantOf(ctx);
      // A Run the person just started acted just now (the clock is fixed), so its steps carry the clock's time, the
      // same on the working page, the stopped page and the result.
      const log = didUnder(ctx, g, ITEMS).map(a => (typed() ? { ...a, at: nowOf(ctx) } : a)), read = sourcesOf(ITEMS, log);
      // The fixture's own "Sources: …" line names things this Run was never given (opus-control 3.1); the result
      // states its sources from `read` instead, so it can only name what the person gave it.
      const blocks = ctx.data.runOutputs['r-412'].filter(b => !b.startsWith('Sources:'));
      return { space, project, items: ITEMS, grant: g, log, blocks, read, detail: r.detail, sources: read.length, proposal: true, fixture: true };
    }
    const g = { ...grantOf(ctx), id: 'l-new', run: 'new', project: project?.id ?? null, space: space.id, tabs: tab ? [tab.title] : [] };
    return { space, project, items: [], grant: g, log: tab ? [{ at: nowOf(ctx), kind: 'opened', target: tab.title }] : [],
      blocks: null, said: tab ? `It read ${C(tab.title)} and found nothing to save.` : 'It had no tab to read, so it found nothing.', // run-output takes only DuntonData strings
      detail: tab ? '1 source read · nothing to save' : 'nothing to report', sources: tab ? 1 : 0, proposal: false, fixture: false };
  }
  // What a result may cite: the items the person gave it and the allowed tabs it opened. A blocked step read nothing.
  const sourcesOf = (items, log) => [...new Set([...items.map(it => it.name), ...log.filter(a => a.kind === 'opened').map(a => a.target)])];
  const andList = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] ?? '');
  // Sources read part-way through: fewer than all, never more than it has.
  const partway = n => Math.min(2, Math.max(n - 1, 1));
  const firstTab = ctx => ctx.shell.tabs.list().find(t => !t.view) ?? null;
  function didSentence(log) {
    const of = k => log.filter(a => a.kind === k);
    const named = (k, verb, one, many) => { const xs = of(k); return xs.length === 1 ? `${verb} ${C(xs[0].target)}` : xs.length ? `${verb} ${count(xs.length, one, many)}` : ''; };
    const bits = [named('sent', 'sent the form on', 'form', 'forms'), named('downloaded', 'downloaded', 'file', 'files'), named('uploaded', 'uploaded', 'file', 'files')].filter(Boolean);
    return bits.length ? `It ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}` : bits[0]}.` : 'It didn’t send, download or upload anything.';
  }
  // What it tried and did not get, first and in plain words (opus-control 3.4), not as the last grey line of the log.
  function tried(log, w) {
    const to = w.grant.tabs[0];
    const lines = log.filter(a => a.kind === 'refused' || a.kind === 'held').map(a => (a.kind === 'held'
      ? `It wanted to upload ${C(a.target)}${to ? ` to ${C(to)}` : ''}. It is not in What it gets, so ${a.said === 'no' ? 'you said no and ' : ''}it was not uploaded.`
      : a.said === 'no' ? `It asked to open ${C(a.target)}. You said no.` : `It tried to open ${C(a.target)}. Dunton blocked it: it is not one of Your tabs.`));
    return lines.length ? `<ul class="opd-tried">${lines.map(l => `<li>${l}</li>`).join('')}</ul>` : '';
  }
  const DID_OUTCOME = {
    refused: a => (a.said === 'no' ? 'not one of Your tabs · you said no' : 'Dunton blocked it · not one of Your tabs'),
    asks: a => (a.want === 'upload' ? 'not in What it gets · waits for you' : 'not one of Your tabs · waits for you'),
    held: a => (a.said === 'no' ? 'not in What it gets · you said no' : 'not in What it gets · nobody said yes'),
    uploaded: a => (a.allowed ? 'not in What it gets · you allowed it once' : ''),
    opened: a => (a.allowed ? 'not one of Your tabs · you allowed it once' : ''),
  };
  const didRow = a => ({ time: a.at, verb: a.kind === 'asks' ? `Paused: wants to ${a.want}` : VERB[a.kind] ?? a.kind, object: a.target, // a K.log row
    outcome: DID_OUTCOME[a.kind]?.(a) || typedOf(a) });
  // Sends, uploads, downloads and every pause or block stand out from "Opened" (opus-control § 2, Run log).
  const LOUD = new Set(['sent', 'uploaded', 'downloaded', 'asks', 'held', 'refused']);
  const logRow = a => K.logRow(didRow(a)).replace('<li class="dk-log-row"', `<li class="dk-log-row${LOUD.has(a.kind) ? ' opd-loud' : ''}"`);
  const logList = log => `<ol class="dk-log" aria-label="What this Run did">${log.map(logRow).join('')}</ol>`;

  function runMenuBtn() { return `<button type="button" class="dk-btn dk-quiet opd-more" data-act="run-options" data-setting="ai.acts" aria-haspopup="menu">Runs ${icon('chevron', 14)}</button>`; }
  // What the Run sees, counted from what it really gets. Nobody "picked" anything here, so the line never says so.
  function visibility(ctx, w, lib, past = false) {
    const sees = past ? 'saw' : 'sees', n = w.items.length + (lib ? 1 : 0);
    // After it ran, the tabs it read count too, so this line and the result's Sources name the same things.
    const tabs = past && w.read ? w.read.length - w.items.length : 0, also = tabs ? ` and ${count(tabs, 'of your tabs', 'of your tabs')}` : '';
    const from = lib ? `, ${count(n - 1, 'item', 'items')} from it and 1 from the Studio library` : n ? `${also ? ',' : ' and'} ${count(n, 'item', 'items')} from it${also}` : also;
    const what = w.project ? `${C(w.project.name)}${from}` : 'only your words and the tab you allow. No Project';
    return `<span data-ai-feature="runs">This Run ${sees}: ${what}. Nothing ${w.project ? 'from other Projects or libraries' : 'else'}.</span>`;
  }
  function itemRows(ctx, w, { lib, guard = true } = {}) {
    const rows = w.items.map((it, i) => li(`<span class="opd-num">${i + 1}</span>${C(it.name)} ${meta(guard ? it.note : '')}`, link('Remove', 'noop', `aria-label="Remove ${esc(it.name)}"`)));
    if (lib) rows.push(li(`<span class="opd-num">${rows.length + 1}</span>${C(ctx.data.library[0].title)} ${meta(`from the ${esc(ctx.data.library[0].from)} library`)}`, link('Remove', 'noop', `aria-label="Remove ${esc(ctx.data.library[0].title)}"`)));
    return rowList(rows);
  }
  // The task: the words the person typed in ⌘K's "Start a Run: “…”" ride in the link (router part `input`, R-ux2-P5-1)
  // and go with every move inside this page (Start run, the progress, the result); only a link without one shows the
  // fixture's task. Truth: Run review never shows a task the person did not type.
  const FIXTURE_TASK = 'compare persona and onfido pricing';
  const runTask = () => Dunton.input() ?? FIXTURE_TASK;
  // Step 3 is on every composing page, so "Start run" is always there when the page speaks of it (UX3 F1 item 1).
  function before(ctx, w) {
    const g = w.grant;
    const tabs = g.tabs.length ? `${g.tabs.map(C).join(', ')} ${meta(`in ${C(K.short(pf(ctx, w.space.profile)))} · ${C(w.space.name)}`)}` : 'none';
    // Send mode gets fewer tabs than the task needs; say so, and what happens then (opus-control 3.5).
    const left = w.fixture ? RUN_WANTS.filter(t => !g.tabs.includes(t)) : [];
    const leftNote = left.length ? `<br>${meta(`Sending gets only the tab with the form. If it needs ${andList(left.map(C))}, it stops and asks you.`)}` : '';
    // Who gets the words, in plain words (opus-control 3.9): the model and its maker, and only what is listed here.
    return step(3, 'Before it starts', `${facts([['Sent to', 'Claude (Anthropic), only what it gets and your tabs'], ['Time', `up to ${lengthOf(g)} minutes, then it stops and its access ends`],
      ['Your tabs', `${tabs}${leftNote}`], ['It may', K.accessPicker(ctx.runAccess)]])}
      <p>${w.project ? 'It can’t save to the Project without you.' : 'There is no Project here, so it saves nothing.'}</p>
      <div class="opd-acts">${K.buttons({ secondary: { label: 'Cancel', act: 'home' }, primary: { label: 'Start run', act: 'start' } })}</div>`, { open: true });
  }
  // `edit`: the grant page with its finished steps reopened by Change.
  function composer(ctx, w, st, draft) {
    const lib = st === 'shared' && w.fixture, n = w.items.length + (lib ? 1 : 0);
    const task = draft ?? (st === 'composer' || st === 'visibility' ? '' : runTask());
    const field = `<label class="opd-field"><span class="sr-only">What should it do?</span><textarea rows="2" placeholder="Say what to do, then press Start run. Nothing runs before that.">${esc(task)}</textarea></label>${st === 'handoff' ? `<p>${meta('From the command box. Nothing has run yet.')}</p>` : ''}`;
    const add = w.project ? link(`${icon('plus', 14)} Add from this Project`, 'noop') : meta('No Project in this space, so there is nothing to add.');
    const openList = st === 'tray' || st === 'shared' || st === 'visibility';
    const two = !n ? `<p class="opd-inline">${add}</p>`
      : openList ? `${itemRows(ctx, w, { lib, guard: st !== 'visibility' })}<p class="opd-inline">${add}${st === 'tray' ? `<details class="opd-details"><summary>See exactly what is sent</summary><p>${C(ctx.data.runOutputs['r-412'][4])}</p><p>${meta('Sent to Claude (Anthropic). Nothing else is.')}</p></details>` : ''}</p>`
      : `<p>${w.items.map(it => C(it.name)).join(', ')} ${meta('from this Project')}</p>`;
    return sheet(ctx, { title: task ? esc(cap(task)) : 'New Run', menu: runMenuBtn(), scope: visibility(ctx, w, lib),
      body: steps(step(1, 'What should it do?', field, { open: true }), step(2, n ? `What it gets · ${count(n, 'item', 'items')}` : 'What it gets · nothing yet', two, { open: true }), before(ctx, w)) });
  }
  // The grant is a step on this page, because the person starts this Run (founder, 2026-10-30). The tabs follow the picker.
  function grant(ctx, w) {
    const n = w.items.length;
    return sheet(ctx, { title: esc(cap(runTask())), menu: runMenuBtn(), scope: visibility(ctx, w, false),
      body: steps(step(1, 'What', '', { done: esc(runTask()), change: 'change' }), step(2, 'What it gets', '', { done: n ? count(n, 'item', 'items') : 'nothing yet', change: 'change' }), before(ctx, w)) });
  }
  // The Run the person started: their words, their space. `live` = they just pressed Start run on this page; it finishes
  // in place and offers its result. Without `live` this is the catalogue moment, part-way through.
  // A live Run shows its steps as it takes them (`shown` of them so far), so the log is never empty while it works and
  // a stop names exactly the steps above it (opus-control 3.4, 3.5).
  // `asking`: the step it paused on, waiting for the person's answer (opus-control 3.1).
  function progress(ctx, w, { ended = false, stopped = false, live = null, shown = 0, asking = null } = {}) {
    const mins = lengthOf(w.grant), part = partway(w.sources);
    const sofar = live ? w.log.slice(0, live === 'done' ? w.log.length : shown) : settled(w.log).filter(a => a.kind === 'opened' || a.kind === 'filled');
    if (asking && live === 'working' && !stopped) {
      const up = asking.want === 'upload';
      const ask = `<section class="opd-ask" aria-labelledby="opd-pause"><h2 id="opd-pause" tabindex="-1">${up ? `Upload ${C(asking.target)} to ${C(w.grant.tabs[0])}?` : `Let it open ${C(asking.target)}?`}</h2>
        <p>${up ? 'You didn’t give it this file: it is not in What it gets.' : 'It is not one of Your tabs.'} The Run waits until you answer.</p>
        <div class="opd-acts">${K.buttons({ secondary: { label: 'Allow once', act: 'ask-allow' }, primary: { label: up ? 'Don’t upload' : 'Don’t allow', act: 'ask-block' } })}</div></section>`;
      return sheet(ctx, { title: esc(cap(runTask())), menu: `${btn('Stop Run', 'stop-run')}${runMenuBtn()}`,
        scope: `<span role="status">Paused · it needs your answer before it goes on</span>`, body: `${ask}${logList([...sofar, asking])}` });
    }
    const line = stopped && live ? `${shown ? `Stopped by you after ${count(shown, 'step', 'steps')}` : 'Stopped by you before its first step'}. Nothing was saved to the Project.`
      : stopped ? `Stopped by you at 6 minutes. Nothing was saved to the Project. It had read ${part} of ${w.sources} sources.`
      : ended ? `It ran out of time at ${mins} minutes. Nothing was saved to the Project. It had read ${part} of ${w.sources} sources.`
      : live === 'done' ? `Finished · ${C(w.detail)}`
      : live ? `Working · started just now · it stops by itself after ${mins} minutes`
      : `Working · read ${part} of ${w.sources} sources · 6 of ${mins} minutes used`;
    const over = ended || stopped;
    const body = over ? `<p class="opd-acts">${btn('Start a new Run like this', 'retry', { kind: 'primary' })}</p>${sofar.length ? logList(sofar) : ''}`
      : live === 'done' ? `<p class="opd-acts">${btn('See the result', 'see-result', { kind: 'primary' })}</p>${logList(sofar)}`
      : live ? `<p>Its steps show here as it takes them. It stops and asks before it uploads a file you didn’t give it. You can leave this page; the Run keeps going and tells you when it’s done.</p>${logList(sofar)}`
      : `<p>You can leave this page. The Run keeps going and tells you when it’s done.</p>${sofar.length ? logList(sofar) : ''}`;
    return sheet(ctx, { title: esc(cap(runTask())), menu: `${over || live === 'done' ? '' : btn('Stop Run', 'stop-run')}${runMenuBtn()}`,
      scope: `<span role="status">${line}</span>`, body });
  }
  function result(ctx, w, st) {
    const region = w.blocks ? ctx.contentRegion('run-output', { blocks: w.blocks }) : null;
    region?.classList.add('opd-output');
    const prop = ctx.data.knowledge.find(k => k.kind === 'proposal');
    const log = settled(w.log);
    const did = `<div class="opd-did" data-ai-feature="runs">${tried(log, w)}<p>${didSentence(log)}</p>
      ${log.length ? `<details class="opd-details"><summary>See what it did</summary>${logList(log)}</details>` : ''}</div>`;
    const tail = !w.proposal ? ''
      : st === 'knowledge'
      ? `<h2 class="opd-h2">The Run suggests 1 change to what the Project knows</h2>${rowList([li(`${C(prop.title)}<br>${meta(`<span data-heft="content">${esc(prop.meta)}</span>`)}`)])}
         <p class="opd-acts">${btn('Accept', 'accept')}${btn('Edit', 'noop')}${btn('Reject', 'noop')}${btn('Decide later', 'noop')}</p>`
      : `<p class="opd-acts">${meta(`${icon('check', 14)} <span data-heft="content">Every finding has a source</span>`)}</p>
         <p class="opd-acts" data-confirm>${btn('Save to Project…', 'save', { kind: 'primary' })} <span>1 change to save</span></p>
         <p class="opd-acts opd-offer">${meta('This comparison could stay up to date.')}${btn('Save as a Skill', 'save-skill')}${btn('Make a tracker', 'make-tracker')}</p>`; // UX build 8: Make starts on the Project page
    const cites = w.read?.length ? `<p class="opd-output">Sources: ${andList(w.read.map(C))}. ${meta('Only what you gave it and the tabs you allowed.')}</p>` : '';
    return { html: sheet(ctx, { title: esc(cap(runTask())), menu: runMenuBtn(), scope: `Finished · ${C(w.detail)} · ${visibility(ctx, w, false, true)}`, body: `${did}${region ? '<div class="opd-out-host"></div>' : `<p class="opd-output">${w.said}</p>`}${cites}${tail}` }), region };
  }
  function coding(ctx) {
    const r = ctx.data.runs.find(x => x.id === 'r-418');
    return sheet(ctx, { title: C(r.title), menu: runMenuBtn(),
      scope: `Changed ${r.files.length} files. Nothing is merged until you choose. ${meta(`This Run works in ${where(ctx, SPACE17.coding)}, its own Project’s space.`)}`,
      body: `${facts([['Code', 'the Async runtime folder, attached on this Mac'], ['Branch', 'run/r-418, made from main'], ['Checks', r.checks.map(c => `${C(c.name)} ${C(c.result)}`).join(' · ')], ['Change', `+${r.diff.added} −${r.diff.removed} lines`]])}
        ${rowList(r.files.map(f => li(C(f), link('Show diff', 'noop', `aria-label="Show diff of ${esc(f)}"`))))}
        <p class="opd-acts" data-confirm>${btn('Discard', 'noop')}${btn('Open in editor', 'noop')}${btn('Merge into main…', 'merge', { kind: 'primary' })}</p>` });
  }
  // A request for more than the grant says exactly what is more; it never restates the grant with other numbers (UX3 F1 item 3).
  function browserRequest(ctx, w, answer = null) {
    const g = w.grant, more = RUN_WANTS.filter(t => !g.tabs.includes(t));
    const ask = more.length
      ? { what: `${count(more.length, 'more tab', 'more tabs')}`, detail: `${more.map(C).join(', ')}. You allowed ${g.tabs.map(C).join(', ')}.`, allow: `Allow ${count(more.length, 'more tab', 'more tabs')}` }
      : { what: 'sending', detail: `It wants to send the form on ${C(g.tabs[0])}. You allowed reading and filling only.`, allow: 'Allow sending' };
    const said = answer === 'allow' ? `${more.length ? `It can use ${more.map(C).join(', ')} too` : `It may send the form on ${C(g.tabs[0])} too`}, until the rest of its access ends.`
      : 'It goes on with only what you allowed.';
    return sheet(ctx, { title: esc(cap(runTask())), menu: runMenuBtn(), scope: answer ? `<span role="status">You answered. ${said}</span>` : 'Needs you: the Run is waiting for your answer.',
      body: answer ? '' : `<section class="opd-ask" aria-labelledby="opd-req"><h2 id="opd-req">This Run asks for more than you allowed: ${ask.what}</h2>
        <p>${ask.detail}</p><p>${meta('No extra time: it ends when the rest of its access ends.')}</p>
        <p class="opd-acts">${btn('Don’t allow', 'deny')}${btn(ask.allow, 'allow-more', { kind: 'primary' })}</p></section>` });
  }

  Dunton.view({
    id: '17d-run-review', variant: L, name: 'Scope sentence', familiar: 'new', slot: 'page',
    states: S17, quietState: 'composer', taskState: 'grant', settings: ['ai.acts'], keys: ['Escape'],
    mount(ctx) {
      // live: the Run the person just started here ('working', then 'done'); draft: the words in step 1 kept across a redraw;
      // home: the space and Project a typed Run belongs to, fixed when it arrives; editing: Change reopened steps 1 and 2.
      // shown: how many of a live Run's steps are on screen so far.
      const m = { state: 'composer', stopped: false, live: null, shown: 0, starting: false, draft: undefined, timer: 0, home: null, editing: false, answer: null, asking: null };
      const quiet = () => clearTimeout(m.timer);
      // The Run working now is known to Settings, so turning Runs off there says it stops this one (opus-control 3.6).
      const unlist = () => { if (Dunton.runs.working()?.owner === m) Dunton.runs.working(null); };
      const list = () => { const w = runWorld(ctx, m.home);
        Dunton.runs.working({ owner: m, run: w.grant.run, task: runTask(), space: w.space.id, profile: w.space.profile, project: w.project?.id ?? null, steps: () => m.shown, stop: () => { quiet(); m.stopped = true; m.asking = null; } }); };
      // Leaving the page does not end a working Run (the page says it keeps going), so it stays known to Settings until
      // this page is opened again or the Run is stopped.
      ctx.signal.addEventListener('abort', () => { quiet(); m.dead = true; if (m.live !== 'working' || m.stopped) unlist(); });
      const ring = () => ctx.shell.status({ projectProgress: m.state !== 'progress' || m.stopped || m.live === 'done' || !(m.home?.project ?? ctx.project) ? null
        : m.live ? { value: 0.05, label: `${cap(runTask())}: just started` } : (n => ({ value: 0.5, label: `${cap(runTask())}: ${partway(n)} of ${n} sources read` }))(runWorld(ctx, m.home).sources) });
      const draw = () => {
        const st = m.state, w = runWorld(ctx, m.home);
        if (st === 'result' || st === 'knowledge') { const r = result(ctx, w, st); ctx.root.innerHTML = r.html; if (r.region) ctx.root.querySelector('.opd-out-host').replaceWith(r.region); return; }
        ctx.root.innerHTML = st === 'grant' ? (m.editing ? composer(ctx, w, 'edit', m.draft) : grant(ctx, w)) : st === 'progress' ? progress(ctx, w, { stopped: m.stopped, live: m.live, shown: m.shown, asking: m.asking })
          : st === 'recovery' ? progress(ctx, w, { ended: true }) : st === 'coding' ? coding(ctx) : st === 'browser-request' ? browserRequest(ctx, w, m.answer) : composer(ctx, w, st, m.draft);
      };
      // The prototype's Run takes one step a moment, each added to the log in place (the page is not redrawn, so focus
      // on Stop Run stays), then finishes and offers its result.
      const finishSoon = () => { quiet(); m.timer = setTimeout(() => {
        if (m.state !== 'progress' || m.live !== 'working' || m.stopped) return;
        const log = runWorld(ctx, m.home).log;
        if (m.shown < log.length) {
          const next = log[m.shown];
          if (next.kind === 'asks') { // it pauses here: the question goes on the page, and nothing happens until the answer
            m.asking = next; draw(); ctx.root.querySelector('#opd-pause')?.focus({ preventScroll: true });
            ctx.announce(next.want === 'upload' ? `The Run paused. It wants to upload ${next.target}, which you didn’t give it.` : `The Run paused. It wants to open ${next.target}.`);
            return;
          }
          ctx.root.querySelector('.dk-log')?.insertAdjacentHTML('beforeend', logRow(next));
          m.shown += 1; finishSoon(); return;
        }
        const had = ctx.root.contains(document.activeElement);
        m.live = 'done'; unlist(); ring(); draw(); if (had) focusHeading(ctx); ctx.announce(`The Run finished: ${runTask()}. See the result.`);
      }, 700); };
      const optionsMenu = at => {
        const ex = ctx.settings.explain('ai.acts');
        const prof = K.short(ctx.profile);
        ctx.openMenu([{ heading: `Runs: ${ex.text}` },
          ...(ctx.project ? [{ label: 'Turn off Runs in this Project', note: ctx.project.name, setting: 'ai.acts', scope: 'project' }] : []),
          { label: `Turn off Runs for all of ${prof}`, setting: 'ai.acts', scope: 'profile' }], {
          at, label: 'Runs',
          onPick: it => { ctx.settings.set('ai.acts', false, { scope: it.scope, toast: it.scope === 'project' ? 'Runs are off in this Project.' : `Runs are off for all of ${prof}.` }); },
        });
      };
      // Start run takes the words in step 1 as they are now; the Run keeps them on every page that follows (UX3 F1 item 2).
      const start = () => {
        const field = ctx.root.querySelector('.opd-field textarea');
        const task = field ? field.value.trim() : runTask();
        if (!task) { field.focus(); ctx.announce('Say what it should do first.'); return; }
        m.starting = true;
        Dunton.runs.clear(grantOf(ctx).run); // a new Run asks again: an earlier answer was for once
        ctx.go('17d-run-review', { state: 'progress', input: task });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'home') return go(ctx, '03-home');
        if (a === 'run-options') return optionsMenu(b);
        if (a === 'start') return start();
        if (a === 'change') { m.editing = true; draw(); ctx.root.querySelector('.opd-field textarea')?.focus(); return; }
        if (a === 'make-tracker') return ctx.go('03-home', { state: 'make' });
        if (a === 'save-skill') return ctx.toast(`Saved as a Skill: “${cap(runTask())}”. It is under Skills on the Project page.`, { undo: () => {} });
        if (a === 'see-result') return ctx.go('17d-run-review', { state: 'result', input: runTask() });
        if (a === 'retry') return ctx.go('17d-run-review', { state: 'grant', input: runTask() });
        if (a === 'stop-run') { quiet(); m.stopped = true; m.asking = null; unlist(); ring(); draw(); focusHeading(ctx); return; }
        if (a === 'ask-allow' || a === 'ask-block') { // the answer goes in the log; then the Run goes on
          const q = m.asking; if (!q) return;
          const yes = a === 'ask-allow';
          Dunton.runs.answer(runWorld(ctx, m.home).grant.run, q.target, yes ? 'allow' : 'block');
          m.asking = null; m.shown += 1; draw(); focusHeading(ctx);
          ctx.announce(yes ? (q.want === 'upload' ? 'Allowed once. It uploads this file.' : 'Allowed once.') : (q.want === 'upload' ? 'Not uploaded. The Run goes on without it.' : 'Not allowed. The Run goes on without it.'));
          finishSoon(); return;
        }
        if (a === 'deny' || a === 'allow-more') { m.answer = a === 'deny' ? 'deny' : 'allow'; draw(); focusHeading(ctx); return; }
        if (a === 'save' || a === 'merge') {
          const box = b.closest('[data-confirm]');
          box.innerHTML = a === 'save' ? `<span>Save 1 change to ${C(project(ctx).name)}?</span>${K.buttons({ secondary: { label: 'Cancel', act: 'redraw' }, primary: { label: 'Save', act: 'saved' } })}`
            : `<span>Merge 2 files into main?</span>${K.buttons({ secondary: { label: 'Cancel', act: 'redraw' }, primary: { label: 'Merge', act: 'merged' } })}`;
          return box.querySelector('[data-act="redraw"]').focus();
        }
        if (a === 'redraw') return draw();
        if (a === 'saved') { b.closest('[data-confirm]').innerHTML = `<span role="status">Saved to ${C(project(ctx).name)} at ${nowOf(ctx)}</span>`; return; }
        if (a === 'merged') { b.closest('[data-confirm]').innerHTML = `<span role="status">Merged into main at ${nowOf(ctx)}</span>`; return; }
        if (a === 'accept') return ctx.toast('Accepted. It is part of what the Project knows now.', { undo: () => {} });
      }, { signal: ctx.signal });
      return {
        setState(s) {
          quiet();
          m.state = s; m.stopped = false; m.shown = 0; m.draft = undefined; m.answer = null; m.editing = false; m.asking = null;
          m.live = s === 'progress' && m.starting ? 'working' : null; m.starting = false;
          unlist(); if (Dunton.runs.working()?.owner?.dead) Dunton.runs.working(null);
          // A typed Run stays where it was started: its home is fixed the first time it arrives and kept while its words do.
          if (typed() && s !== 'coding') { if (s === 'handoff' || !m.home) m.home = { space: ctx.space, project: ctx.project, tab: firstTab(ctx) }; }
          else {
            m.home = null;
            const target = SPACE17[s] ?? 'studio-halden';
            if (ctx.shell.spaces.current() !== target) ctx.shell.spaces.activate(target);
          }
          ring(); draw(); focusHeading(ctx);
          if (m.live) { list(); finishSoon(); }
        },
        update() { m.draft = ctx.root.querySelector('.opd-field textarea')?.value; draw(); }, // the access picker redraws; the words stay
        onKey: pageKeys(ctx),
      };
    },
  });

  // ════════════ 17e · Health, activity and recovery ════════════
  const S17E = [
    { id: 'healthy', label: 'Healthy / quiet (Activity on demand)' },
    { id: 'problem-starts', label: 'Degraded · the moment it starts (bubble)' },
    { id: 'degraded', label: 'Degraded / unavailable / incompatible / recovering' },
    { id: 'receipts', label: 'Receipt and activity · one row opened, one pending' },
    { id: 'policy', label: 'Policy outcome' },
    { id: 'run-attention', label: 'Run attention / recovery', needsAI: 'acts' },
    { id: 'observed', label: 'Future observed-session health', needsAI: 'acts' },
    { id: 'vault-recovery', label: 'Specified-future Vault/reconciliation recovery' },
    { id: 'audits', label: 'Separate audits' },
    { id: 'difficult', label: 'Difficult · saving paused, three things need you' },
  ];
  const OUTCOME = { done: 'Done', refused: 'Denied', failed: 'Failed', expired: 'Expired', 'ended by you': 'Taken back', denied: 'Denied' };
  const RC_FEATURE = r => (/^Run /.test(r.actor) ? 'runs' : r.actor === 'Claude Code' ? 'outside' : '');
  function actRow(ctx, { at, word, text, actor = '', open = false, feature = '', id = '', validators = [] }) {
    if (feature && !ctx.ai.on(feature)) return '';
    return `<li class="opd-act${open ? ' is-open' : ''}" ${feature ? `data-ai-feature="${feature}"` : ''}>${meta(esc(at))}<b class="opd-word">${word}</b><span class="opd-li-main">${text}${actor ? ` ${meta(actor)}` : ''}</span>
      <button type="button" class="dk-iconbtn opd-more-row" data-act="row" aria-expanded="${open}" aria-label="Details">${icon(open ? 'chevron' : 'right', 14)}</button>
      ${open ? `<p class="opd-receipt">${meta(`Checked by: ${validators.map(v => `<span data-heft="content">${esc(v)}</span>`).join(' · ')} · Receipt ${esc(id)}`)}</p>` : ''}</li>`;
  }
  function needsYou(ctx, keys) {
    const rows = [];
    if (keys.includes('problem')) rows.push(li('Saving to Projects is paused. 2 changes wait here; nothing is lost.', link('See what works', 'degraded')));
    if (keys.includes('run') && runsOn(ctx)) rows.push(`<li class="opd-li" data-ai-feature="runs"><span class="opd-li-main">A Run finished with ${C('3 findings and 1 proposal to review')}</span><span class="opd-li-side">${link('Review', 'review')}</span></li>`);
    if (keys.includes('draft') && runsOn(ctx)) rows.push(`<li class="opd-li" data-ai-feature="runs"><span class="opd-li-main">${C('Draft the Halden letter')} · ${C('Waiting for you to start it')}</span><span class="opd-li-side">${link('Open Run', 'open-run')}</span></li>`);
    if (keys.includes('vault')) rows.push(li(`${C(ctx.data.vault.missing[0])} is missing from the Project folder. The Project is safe.`, `${link('Find it', 'noop')} ${link('Open in Project files', 'files-moved')}`));
    if (keys.includes('notion')) rows.push(li(`2 pages were edited in ${C(ctx.data.destinations.notion.name)}. Nothing changed here.`, link('Review', 'drift')));
    if (keys.includes('outside') && ctx.ai.on('outside')) rows.push(`<li class="opd-li" data-ai-feature="outside"><span class="opd-li-main">halden-app session in Herdr · seen 15:10 · ${meta('can’t check since 15:12')} <b>Decision needed</b></span><span class="opd-li-side">${link('Inspect', 'noop')} ${link('Open in Herdr', 'noop')} ${link('Detach', 'noop')}</span></li>`);
    return rows.length ? `<h2 class="opd-h2">Needs you</h2>${rowList(rows)}` : '';
  }
  function activity(ctx, st) {
    const rc = ctx.data.receipts;
    let rows;
    if (st === 'policy') {
      rows = [
        ...ctx.data.pastGrants.filter(g => g.profile === 'studio').map(g => actRow(ctx, { at: g.until, word: OUTCOME[g.ended] ?? g.ended, feature: 'runs',
          text: `Run ${esc(g.run)}’s access to ${g.tabs.length} ${g.tabs.length === 1 ? 'tab' : 'tabs'} · ${C(g.scope)}` })),
        ...rc.filter(r => r.outcome !== 'done').map(r => actRow(ctx, { at: r.at, word: OUTCOME[r.outcome], text: C(r.what), actor: C(r.actor), feature: RC_FEATURE(r) })),
      ];
    } else {
      rows = [
        st === 'receipts' ? `<li class="opd-act"><span class="opd-meta" data-text="meta">15:18</span><b class="opd-word">Pending</b><span class="opd-li-main">Saving 2 notes to ${C('Onboarding redesign')} ${meta('waiting for the Project service to confirm')}</span></li>` : '',
        ...rc.map((r, i) => actRow(ctx, { at: r.at, word: OUTCOME[r.outcome], text: C(r.what), actor: C(r.actor), feature: RC_FEATURE(r), open: st === 'receipts' && i === 0 && runsOn(ctx), id: r.id, validators: r.validators })),
        actRow(ctx, { at: '13:20', word: 'Done', text: `You left ${C('KYC flow')}` }),
      ];
    }
    const audits = `${runsOn(ctx) ? `<span data-ai-feature="runs">Tabs used by runs: ${link('Tab access', 'audit')}</span> · ` : ''}Your browsing: ${link('History', 'history')}`;
    return `<h2 class="opd-h2">Today</h2><ul class="opd-list opd-acts-list">${rows.join('')}</ul>${foot(audits, '')}`;
  }
  function health(ctx, st) {
    const p = project(ctx);
    const down = st === 'degraded' || st === 'difficult';
    const scope = down ? '<b>Saving to Projects is paused since 15:12.</b> Nothing is lost.'
      : `Everything is saved · Project service ready · ${meta('checked 15:18')}`;
    const check = down ? `<dl class="opd-facts opd-check">${[['Browsing', 'works'], ['Reading Projects', 'works'], ['Saving to Projects', 'paused · 2 changes wait here'], ...(runsOn(ctx) ? [['Runs', 'paused']] : [])]
      .map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p class="opd-acts">${btn('Restart the Project service', 'restart', { kind: 'primary' })}${link('Details for support', 'support')}</p>` : '';
    const ny = st === 'difficult' ? needsYou(ctx, ['problem', 'run', 'notion']) : st === 'run-attention' ? needsYou(ctx, ['run', 'draft'])
      : st === 'vault-recovery' ? needsYou(ctx, ['vault']) : st === 'observed' ? needsYou(ctx, ['outside']) : st === 'healthy' || st === 'audits' ? needsYou(ctx, ['run']) : '';
    return sheet(ctx, { title: 'Activity', scope: `This shows only ${C(p.name)}’s work. Your browsing isn’t here.`,
      body: `<p class="opd-health" role="status">${scope}</p>${check}${ny}${activity(ctx, st)}` });
  }

  Dunton.view({
    id: '17e-health', variant: L, name: 'Scope sentence', familiar: 'chrome', slot: { default: 'page', 'problem-starts': 'overlay' },
    states: S17E, quietState: 'healthy', taskState: 'receipts', keys: ['Escape'],
    mount(ctx) {
      const m = { state: 'healthy', hidden: false };
      const draw = () => {
        if (m.state === 'problem-starts') {
          ctx.root.style.pointerEvents = 'none';
          return layer(ctx, m.hidden ? '' : bubble({ glyph: 'warning', title: 'Saving to Projects is paused.', body: 'Browsing works, and Projects can still be read.',
            actions: `${btn('See what works', 'degraded')}${close}` }), 'health');
        }
        ctx.root.style.pointerEvents = '';
        ctx.root.innerHTML = health(ctx, m.state);
      };
      ctx.shell.address.onMove(() => m.state === 'problem-starts' && place(ctx, 'health'));
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'home') return go(ctx, '03-home');
        if (a === 'dismiss') { m.hidden = true; return draw(); }
        if (a === 'degraded') return go(ctx, '17e-health', 'degraded');
        if (a === 'review') return go(ctx, '17d-run-review', 'result');
        if (a === 'open-run') return go(ctx, '17d-run-review', 'grant');
        if (a === 'files-moved') return go(ctx, '26-vault', 'moved');
        if (a === 'drift') return go(ctx, '25-export-sync', 'drift');
        if (a === 'audit') return go(ctx, '52-lease-audit');
        if (a === 'history') return go(ctx, '60-history');
        if (a === 'restart') return ctx.toast('Restarting the Project service… Browsing keeps working.');
        if (a === 'row') { const li = b.closest('li'); li.classList.toggle('is-open'); b.setAttribute('aria-expanded', li.classList.contains('is-open')); return; }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.assign(m, { state: s, hidden: false });
          if (ctx.shell.spaces.current() !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
          const down = s === 'degraded' || s === 'problem-starts' || s === 'difficult';
          ctx.shell.status({ health: down ? { words: 'Saving paused', view: '17e-health', state: 'degraded' } : null, leaseShown: s === 'difficult' && runsOn(ctx) });
          draw();
          if (s !== 'problem-starts') focusHeading(ctx); else ctx.announce('Saving to Projects is paused. Browsing works. Press F6 to reach the notice.');
        },
        update: draw,
        onKey(c) {
          if (c !== 'Escape') return false;
          if (m.state === 'problem-starts') { if (m.hidden) return false; m.hidden = true; draw(); return true; }
          go(ctx, '03-home'); return true;
        },
      };
    },
  });

  // ════════════ 25 · Share & sync ════════════
  const S25 = [
    { id: 'choose', label: 'Choose operation and scope' }, { id: 'handoff', label: 'Command handoff' },
    { id: 'export', label: 'Portable export' }, { id: 'mapping', label: 'Destination capability and mapping' },
    { id: 'preview', label: 'Preview and approval' }, { id: 'active', label: 'Active destination' },
    { id: 'drift', label: 'Drift, conflict, and remote disappearance' }, { id: 'receipt', label: 'Receipt and partial recovery' },
  ];
  const OPS = [['copy', 'Save a copy', 'a file or folder you keep'], ['mirror', 'Keep a copy updated', 'in Notion or another app'],
    ['import', 'Bring things in', 'from another app; you review each one'], ['peer', 'Keep in step with another Dunton']];
  const PARTS = [['all', 'The whole Project'], ['knows', 'What the Project knows'], ['pick', 'Items you pick'], ['one', 'One report or file']];
  function share(ctx, st) {
    const N = ctx.data.destinations.notion;
    const nName = C(N.name);
    const vaultLine = foot(`Editing the Project’s files in your own editor isn’t sharing. ${link('Use Project files', 'files')}`);
    if (st === 'choose') return sheet(ctx, { title: 'Share & sync', scope: 'This never changes the Project itself. You choose what leaves Dunton.',
      body: `${steps(step(1, 'What do you want to do?', radios('op', OPS, ''), { open: true }), step(2, 'Which part?'), step(3, 'Where?'))}<p class="opd-acts">${btn('Continue', 'noop', { kind: 'primary' })}</p>${vaultLine}` });
    if (st === 'handoff') return sheet(ctx, { title: 'Keep a copy updated in Notion', scope: `This sends only what you choose to ${nName}. Nothing is sent yet.`,
      body: `<p>${meta('From your command: “mirror this to Notion”. Check each step.')}</p>${steps(step(1, 'What', '', { done: 'Keep a copy updated' }),
        step(2, 'Which part?', `${radios('part', PARTS, 'knows')}<p>${meta('Not included: the Studio library')}</p>`, { open: true }), step(3, 'Where', '', { done: nName }))}
        <p class="opd-acts">${btn('Continue', 'noop', { kind: 'primary' })}</p>` });
    if (st === 'export') return sheet(ctx, { title: 'Save a copy', scope: 'This saves a copy in a folder on this Mac. Nothing goes online.',
      body: `${steps(step(1, 'What', '', { done: 'Save a copy' }), step(2, 'Which part', '', { done: 'The whole Project' }),
        step(3, 'How much, and where?', `${radios('size', [['thin', 'Small: records and links', '2 MB'], ['standard', 'Standard: with attachments', '48 MB'], ['archive', 'Everything: with page snapshots', '310 MB']], 'standard')}
          <p class="opd-inline">${btn('Choose folder…', 'noop')} <label class="opd-radio"><input type="checkbox"> <span>As one .duntonproject file</span></label></p>
          <details class="opd-details"><summary>What goes in</summary><p>Included: notes, sources, decisions. Never included: sign-ins, passwords, caches. Hidden: 2 email addresses.</p></details>`, { open: true }))}
        <p class="opd-acts">${btn('Cancel', 'home')}${btn('Save copy', 'saved-copy', { kind: 'primary' })}</p>` });
    if (st === 'mapping') return sheet(ctx, { title: 'Keep a copy updated in Notion', scope: `This sends what the Project knows to ${nName}. Nothing is sent yet.`,
      body: `${steps(step(1, 'What', '', { done: 'Keep a copy updated' }), step(2, 'Which part', '', { done: 'What the Project knows' }),
        step(3, 'What Notion can hold', `${facts([['Notion can', 'make and update pages, keep links between them'], ['Notion can’t', 'hold files over 5 MB (they become links), tell when both sides changed'], ['Layout', `Knowledge pages, version 1 ${link('Change', 'noop', 'aria-label="Change the layout"')}`], ['Not carried', 'page snapshots: Notion has no place for them']])}`, { open: true }))}
        <p class="opd-acts">${btn('Cancel', 'home')}${btn('Continue', 'noop', { kind: 'primary' })}</p>` });
    if (st === 'preview') return sheet(ctx, { title: 'Keep a copy updated in Notion', scope: `This sends ${N.counts.pages} items to ${nName}. 1 stays here. Nothing is deleted in Notion.`,
      body: `${steps(step(1, 'What', '', { done: 'Keep a copy updated' }), step(2, 'Which part', '', { done: 'What the Project knows' }),
        step(3, 'Check and send', `<p>${meta('From Project version 212, frozen 15:20')}</p>${facts([['Updates', `${N.counts.synced} pages`], ['Creates', '3 pages'], ['Changes shape', '2: files over 5 MB become links'], ['Hidden', '2 email addresses'], ['Left out', `1 ${link('Why?', 'noop', 'aria-label="Why is 1 item left out?"')}`], ['Deletes in Notion', 'none']])}
          ${radios('when', [['once', 'Just once'], ['daily', 'Then send changes to these items daily at 16:00']], 'once')}`, { open: true }))}
        <p class="opd-acts">${btn('Cancel', 'home')}${btn(`Send ${N.counts.pages} items to Notion`, 'send', { kind: 'primary' })}</p>` });
    if (st === 'active') return sheet(ctx, { title: 'Share & sync', scope: `This sends what the Project knows to ${nName}.`,
      body: `<p>Last sent ${C(N.receipts[0].at)}. ${N.counts.synced} of ${N.counts.pages} pages are up to date; 3 changes here go at 16:00.</p>
        <p class="opd-acts">${btn('Pause', 'pause')}${btn('Send now…', 'noop', { kind: 'primary' })}</p>
        <details class="opd-details"><summary>Details</summary>${rowList(N.receipts.map(r => li(`${meta(esc(r.at))} ${C(r.what)}`, r.outcome === 'done' ? 'Done' : 'Failed')))}</details>
        ${foot(link('Make another copy or mirror', 'noop'))}` });
    if (st === 'drift') return sheet(ctx, { title: 'Changes in Notion', scope: `This paused sending to 3 pages in ${nName}. None of these change or delete anything in the Project.`,
      body: rowList([
        li(`${C(N.drifted[0])} · edited in Notion`, `${link('Bring it in for review', 'noop')} ${link('Replace with the Project’s…', 'noop')}`),
        li(`${C(N.drifted[1])} · changed in both places, frozen`, link('Compare', 'noop')),
        li(`${C(N.moved[0])} · moved or deleted in Notion`, `${link('Find it', 'noop')} ${link('Make it again', 'noop')} ${link('Stop sending there', 'noop')}`)]) });
    // receipt
    const failed = N.receipts.filter(r => r.outcome === 'failed').length;
    return sheet(ctx, { title: 'Sent to Notion', scope: `This sent ${N.receipts.length - failed} of ${N.receipts.length} items to ${nName}. ${failed} didn’t go: the page was moved.`,
      body: `${rowList(N.receipts.map(r => li(`${meta(esc(r.at))} ${C(r.what)}`, r.outcome === 'done' ? 'Done' : '<b>Not sent</b>')))}
        <p class="opd-acts">${btn(`Try this ${failed} again`, 'retry', { kind: 'primary' })} <span>Sends exactly the same item, nothing more.</span> ${meta('Receipt rc-5')}</p>` });
  }

  Dunton.view({
    id: '25-export-sync', variant: L, name: 'Scope sentence', familiar: 'chrome', slot: 'page',
    states: S25, quietState: 'choose', taskState: 'preview', keys: ['Escape'],
    mount(ctx) {
      const m = { state: 'choose' };
      const draw = () => { ctx.root.innerHTML = share(ctx, m.state); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'home') return go(ctx, '03-home');
        if (a === 'files') return go(ctx, '26-vault', 'browse');
        if (a === 'send') return go(ctx, '25-export-sync', 'receipt');
        if (a === 'saved-copy') return ctx.toast('Saved a copy of Onboarding redesign on this Mac');
        if (a === 'pause') return ctx.toast('Sending to Notion is paused', { undo: () => {} });
        if (a === 'retry') return ctx.toast('Trying the same 1 item again');
      }, { signal: ctx.signal });
      return {
        setState(s) { m.state = s; if (ctx.shell.spaces.current() !== 'studio-halden') ctx.shell.spaces.activate('studio-halden'); ctx.shell.status({}); draw(); focusHeading(ctx); },
        update: draw,
        onKey: pageKeys(ctx),
      };
    },
  });

  // ════════════ 26 · Project files ════════════
  const S26 = [
    { id: 'unavailable', label: 'Unavailable, read-only, or no managed root' }, { id: 'browse', label: 'Browse Project files' },
    { id: 'preview', label: 'Bounded preview/search/compare' }, { id: 'unsupported', label: 'Unsupported preview' },
    { id: 'watching', label: 'Watching / clean' }, { id: 'applied', label: 'Clean known file-owned revision applied (bubble)' },
    { id: 'new-file', label: 'New file discovered' }, { id: 'semantic', label: 'Semantic or protected change needs review' },
    { id: 'conflict', label: 'Concurrent change / conflict' }, { id: 'moved', label: 'Moved, missing, duplicate, invalid, or unsupported' },
    { id: 'receipt', label: 'Applied / reviewed / paused receipt' },
  ];
  function listing(ctx, { sel, newFile, missing } = {}) {
    const V = ctx.data.vault;
    const rows = V.listing.filter(f => f.path.startsWith('Halden/')).map(f => `<li class="opd-li${f.path === sel ? ' is-sel' : ''}"><button type="button" class="opd-file" data-row data-act="open-file" data-path="${esc(f.path)}">${C(f.path)}</button><span class="opd-li-side">${meta(esc(f.kind))}</span></li>`);
    if (newFile) rows.push(`<li class="opd-li"><span class="opd-li-main">${C(V.new[0])}</span><span class="opd-li-side">${meta('not in the Project yet')} ${link('Add', 'adopt', `aria-label="Add ${esc(V.new[0])} to the Project"`)}</span></li>`);
    if (missing) rows.push(`<li class="opd-li opd-wrap"><span class="opd-li-main">${C(V.missing[0])} ${meta('missing from the folder since 15:14 · Dunton kept a copy')}</span><span class="opd-li-side">${link('Find it', 'noop')} ${link('Put it back', 'noop')} ${link('Let it go', 'noop')} ${link('Delete for good…', 'noop')}</span></li>`,
      `<li class="opd-li opd-wrap"><span class="opd-li-main">DUNTON.md ${meta('can’t be read: line 4 isn’t valid · the last good version is in use')}</span><span class="opd-li-side">${link('Open in editor', 'noop', 'aria-label="Open DUNTON.md in editor"')}</span></li>`);
    rows.push(`<li class="opd-li"><span class="opd-li-main">.dunton/</span><span class="opd-li-side">${meta('Dunton’s own · not editable elsewhere')}</span></li>`);
    return `<ul class="opd-list" aria-label="Files in Notes">${rows.join('')}</ul>`;
  }
  function toolbar(ctx, { watch = 'on', search = '' } = {}) {
    const w = watch === 'on' ? `<p class="opd-watch">Watching notes for edits from other apps · nothing waiting ${link('Pause watching', 'pause-watch')}</p>`
      : watch === 'paused' ? `<p class="opd-watch">Watching is paused. Edits made now are checked when you resume. ${link('Resume', 'resume-watch')}</p>` : '';
    return `<div class="opd-tools"><label class="opd-loc">Location <select aria-label="Location"><option>Notes</option><option>Files</option></select></label>
      <label class="opd-search"><span class="sr-only">Find in Notes</span><input type="search" placeholder="Find in Notes" value="${esc(search)}"></label></div>${w}`;
  }
  const filesMenu = () => `<span class="opd-top-r">${btn('Open project folder', 'reveal')}</span>`;
  function vault(ctx, st) {
    const V = ctx.data.vault;
    const scope = 'These files are the Project, on this Mac. Nothing here leaves Dunton.';
    if (st === 'unavailable') return sheet(ctx, { title: 'Project files', scope: 'Project files need the Dunton app on this Mac. This window can’t reach the folder, so nothing is shown. The Project is safe.',
      body: `<p class="opd-acts">${btn('Save a copy…', 'export')}${btn('Look at the Project', 'home', { kind: 'primary' })}</p>` });
    if (st === 'browse' || st === 'watching') return sheet(ctx, { title: 'Project files', menu: filesMenu(), scope, body: `${toolbar(ctx, { watch: st === 'watching' ? 'on' : 'none' })}${listing(ctx)}` });
    if (st === 'new-file') return sheet(ctx, { title: 'Project files', menu: filesMenu(), scope,
      body: `${toolbar(ctx)}<p class="opd-health" role="status">New note found: ${C(V.new[0])}. It isn’t part of the Project yet.</p>${listing(ctx, { newFile: true })}` });
    if (st === 'moved') return sheet(ctx, { title: 'Project files', menu: filesMenu(), scope, body: `${toolbar(ctx)}${listing(ctx, { missing: true })}` });
    if (st === 'receipt') return sheet(ctx, { title: 'Project files', menu: filesMenu(), scope,
      body: `${toolbar(ctx, { watch: 'paused' })}<h2 class="opd-h2">Today</h2>${rowList([li(`${meta('15:10')} Saved ${C('Halden/findings/persona-pricing.md')} from another app as a new version`, meta('Receipt rc-6')),
        li(`${meta('15:16')} Kept the original decision in ${C(V.decisionEdit.path)}`, meta('Receipt rc-7')), li(`${meta('15:22')} Paused watching notes`)])}` });
    if (st === 'preview') {
      const path = 'Halden/findings/persona-pricing.md';
      return sheet(ctx, { title: 'Project files', menu: filesMenu(), scope,
        body: `${toolbar(ctx, { watch: 'none', search: 'pricing' })}<p>${meta('2 files contain “pricing”')}</p><div class="opd-split">${listing(ctx, { sel: path })}
          <section class="opd-preview" aria-label="Preview"><h2>${C(path)} ${meta('2 KB · version 14')}</h2><p class="opd-body">${C(V.bodies[path])}</p>
          <p class="opd-acts">${btn('Open in editor', 'noop')}${btn('Compare with an earlier version', 'noop')}</p><p>${meta('Looking at a file doesn’t add it to anything.')}</p></section></div>` });
    }
    if (st === 'unsupported') {
      const f = ctx.data.files.halden.find(x => x.id === 'f-2');
      return sheet(ctx, { title: C(f.name), backTo: 'Project files', scope: `research/ · PDF · ${C(f.size)}. Dunton doesn’t show PDF files here.`,
        body: `<p class="opd-acts">${btn('Show in Finder', 'reveal')}${btn('Back', 'browse')}${btn('Open in Preview', 'noop', { kind: 'primary' })}</p>` });
    }
    if (st === 'semantic') {
      const d = V.decisionEdit;
      return sheet(ctx, { title: 'A decision was edited in another app', backTo: 'Project files', scope: 'This keeps the accepted version in use until you decide.',
        body: `<p>${C(d.path)} ${meta('15:12')}</p><div class="opd-cols"><section><h2>Accepted</h2><p class="opd-body">${C(d.before)}</p></section><section><h2>Edited in another app</h2><p class="opd-body">${C(d.after)}</p></section></div>
          <p class="opd-acts">${btn('Keep the original', 'kept')}${btn('Decide later', 'home')}${btn('Use the edit', 'noop', { kind: 'primary' })}</p>` });
    }
    if (st === 'conflict') {
      const c = V.conflict;
      const who = runsOn(ctx) ? 'a Run, 15:08' : 'you, 15:08';
      return sheet(ctx, { title: `${C(c.path)} was changed in two places`, backTo: 'Project files', scope: 'This keeps both changes until you choose. Nothing is overwritten.',
        body: `<div class="opd-cols opd-cols3"><section><h2>Before ${meta('version 14')}</h2><p class="opd-body">${C(c.base)}</p></section><section><h2>In Dunton ${meta(who)}</h2><p class="opd-body">${C(c.mine)}</p></section><section><h2>In another app ${meta('15:10')}</h2><p class="opd-body">${C(c.theirs)}</p></section></div>
          ${radios('merge', [['both', 'Combine both…'], ['mine', 'Keep Dunton’s'], ['theirs', 'Keep the other app’s'], ['two', 'Keep both as two notes']], '')}<p class="opd-acts">${btn('Continue', 'noop', { kind: 'primary' })}</p>` });
    }
    return sheet(ctx, { title: 'Project files', scope, body: listing(ctx) });
  }

  Dunton.view({
    id: '26-vault', variant: L, name: 'Scope sentence', familiar: 'safari', slot: { default: 'page', applied: 'overlay' },
    states: S26, quietState: 'browse', taskState: 'preview', keys: ['Escape'],
    mount(ctx) {
      const m = { state: 'browse', hidden: false };
      const draw = () => {
        if (m.state === 'applied') return layer(ctx, m.hidden ? '' : bubble({ glyph: 'archive', title: `Saved your edit to ${C('Halden/findings/persona-pricing.md')} as a new version.`,
          body: 'It came from another app, and the file is yours to edit. Nothing else changed.', actions: `${btn('Open', 'open-applied')}${close}` }), 'project');
        ctx.root.style.pointerEvents = '';
        ctx.root.innerHTML = vault(ctx, m.state);
      };
      arrows(ctx);
      ctx.shell.address.onMove(() => m.state === 'applied' && place(ctx, 'project'));
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'home') return go(ctx, '03-home');
        if (a === 'browse') return go(ctx, '26-vault', 'browse');
        if (a === 'export') return go(ctx, '25-export-sync', 'export');
        if (a === 'open-file' || a === 'open-applied') return go(ctx, '26-vault', 'preview');
        if (a === 'dismiss') { m.hidden = true; return draw(); }
        if (a === 'reveal') return ctx.toast('Shown in Finder');
        if (a === 'adopt') return ctx.toast('Added to the Project as a note', { undo: () => {} });
        if (a === 'kept') return ctx.toast('Kept the original decision');
        if (a === 'pause-watch') return go(ctx, '26-vault', 'receipt');
        if (a === 'resume-watch') return go(ctx, '26-vault', 'watching');
      }, { signal: ctx.signal });
      return {
        setState(s) {
          Object.assign(m, { state: s, hidden: false });
          if (ctx.shell.spaces.current() !== 'studio-halden') ctx.shell.spaces.activate('studio-halden');
          ctx.shell.status({});
          draw();
          if (s !== 'applied') focusHeading(ctx); else ctx.announce('Saved your edit to persona-pricing.md as a new version.');
        },
        update: draw,
        onKey(c) {
          if (c !== 'Escape') return false;
          if (m.state === 'applied') { if (m.hidden) return false; m.hidden = true; draw(); return true; }
          go(ctx, '03-home'); return true;
        },
      };
    },
  });

  // ── Entries: the Project menu (Standard only) and the palette. Hooks add one item each. ──
  const entry = (view, label, state) => Dunton.frameHook({ view, variant: L, hook: 'menu', menu: 'project',
    items: info => (info.project ? [{ label, act: `opd-${view}` }] : []),
    onPick: (item, info) => info.go(view, { state }) });
  entry('17e-health', 'Activity', 'healthy');
  entry('25-export-sync', 'Share & sync…', 'choose');
  entry('26-vault', 'Project files', 'browse');
  Dunton.command({ id: 'opd-activity', project: true, label: 'See Project activity', need: ['activity', 'what happened', 'is everything saved'], run: ctx => ctx.go('17e-health', { state: 'healthy' }) });
  Dunton.command({ id: 'opd-share', project: true, label: 'Share, export or mirror this Project', need: ['export', 'mirror to Notion', 'save a copy'], run: ctx => ctx.go('25-export-sync', { state: 'choose' }) });
  Dunton.command({ id: 'opd-files', project: true, label: 'Browse Project files', need: ['project files', 'open project folder', 'open in editor'], run: ctx => ctx.go('26-vault', { state: 'browse' }) });
  void VIEWS;
})();
