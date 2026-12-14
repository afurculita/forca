// Threads & Knowledge · a (Fable) · views 06, 16, 18, 19. Design: NOTES-fable.md "one line, one sheet".
// Every item is one line: its title and at most one dimmed trailing phrase, in words. Every fact about an item
// unfolds under its line in one sheet of the same shape (what it is · from · now · used by · ≤ 3 actions).
// Status is a phrase, never a mark. Undo bands, not confirm dialogs. 16, 18 and 19 are one Library page.
(() => {
  const { esc, icon, buttons } = DuntonKit;
  const A = 'a';
  const pending = { thread: null }; // set by the tab-menu hook; read by 06 at mount (hooks have no ctx)

  const provName = (ctx, id) => ctx.data.sites[id]?.name ?? id;
  const projName = ctx => ctx.project?.name ?? 'this Project';
  const profShort = ctx => DuntonKit.short(ctx.profile);
  const haldenThreads = ctx => ctx.data.threadsMany ?? [];
  const bindingOf = ctx => (ctx.data.bindings ?? [])[0];
  const undoBtn = [{ click: 'role=button[name="Undo"]' }];
  void undoBtn;

  // ── shared pieces ──────────────────────────────────────────────────────────────────────────────────────────────
  const line = ({ id, title, phrase, current = false, open = false, selected = null, ai = '' }) => `<li class="tk-item${open ? ' tk-open' : ''}"${ai ? ` data-ai-feature="${ai}"` : ''}>
      <div class="tk-line">${selected === null ? '' : `<input type="checkbox" class="tk-pick" data-pick="${esc(id)}" aria-label="Select ${esc(title)}"${selected ? ' checked' : ''}>`}<button type="button" class="tk-row" data-row="${esc(id)}"${current ? ' aria-current="true"' : ''}><span class="tk-title" data-heft="content">${esc(title)}</span>${phrase ? `<span class="tk-phrase" data-text="meta">${esc(phrase)}</span>` : ''}</button>
      <button type="button" class="tk-more" data-sheet="${esc(id)}" aria-expanded="${open}" aria-label="Where this came from: ${esc(title)}">${icon('more', 14)}</button></div>`;
  // A sheet: up to four plain sentences, then at most three actions. No border, no fill: a rule would be a box.
  // `menu` (optional): the other choices in a "···" menu, each { act, label, note } (OA11: one primary, the rest in ···).
  const sheet = (lines, actions = [], extra = '', menu = null) => `<div class="tk-sheet" role="group" aria-label="Where this came from">${lines.filter(Boolean).map(l => `<p>${l}</p>`).join('')}${actions.length || menu ? `<p class="tk-acts">${menu ? `<button type="button" class="dk-iconbtn" data-act="item-menu" data-id="${esc(menu.id)}" aria-haspopup="menu" aria-label="More for this guide">${icon('more', 16)}</button>` : ''}${sheetActions(actions)}</p>` : ''}${extra}</div>`;
  // A main action makes the kit pair (secondary as text, main last); without one the actions stay hairline buttons.
  const sheetActions = actions => {
    const main = actions.find(a => a.primary), rest = actions.filter(a => a !== main);
    const spec = a => (a ? { label: a.label, act: a.act, attr: `data-id="${esc(a.id ?? '')}"` } : undefined);
    if (main) return buttons({ primary: spec(main), secondary: spec(rest[0]), extra: rest.slice(1).map(spec) });
    return actions.map(a => `<button type="button" class="dk-btn" data-act="${esc(a.act)}" data-id="${esc(a.id ?? '')}">${esc(a.label)}</button>`).join('');
  };
  const group = (title, count, items, { more = null, ai = '' } = {}) => (items ? `<section class="tk-group dn-page-section"${ai ? ` data-ai-feature="${ai}"` : ''}><h2>${esc(title)}${count != null ? ` <span data-text="meta">${count}</span>` : ''}</h2><ul class="tk-list">${items}</ul>${more ? `<button type="button" class="dk-btn dk-quiet tk-moreln" data-act="${esc(more.act)}">${esc(more.label)}</button>` : ''}</section>` : '');
  // A space with no Project keeps no Knowledge and binds no provider (UX build 4: the place decides, not a setting). The
  // page says so plainly and offers the one quiet way to start a Project here (the frame's step), or the switcher.
  const noProjectPage = (ctx, heading) => `<div class="tk tk-lib tk-empty"><h1 tabindex="-1">${esc(heading)}</h1><p><span data-heft="content">${esc(ctx.space.name)}</span> is not a Project.</p>${buttons({ secondary: { label: 'Go to a Project…', act: 'choose-project' }, primary: { label: 'Make this a Project…', act: 'make-project' } })}</div>`;
  const toggleSheet = (m, id) => { m.open = m.open === id ? null : id; };
  const focusIn = (root, sel) => { const el = root.querySelector(sel); if (el) el.focus(); return !!el; };
  // Rows move with ↑↓; Enter is the row's own click; Control+I unfolds the focused or current row.
  function listKeys(ctx, m, draw, { onEnter } = {}) {
    ctx.root.addEventListener('keydown', e => {
      const rows = [...ctx.root.querySelectorAll('.tk-row')]; const i = rows.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && rows.length) { e.preventDefault(); rows[Math.min(rows.length - 1, Math.max(0, i + 1))].focus(); }
      else if (e.key === 'ArrowUp' && rows.length) { e.preventDefault(); rows[Math.max(0, i - 1)].focus(); }
      else if (e.key === ' ' && i >= 0) { e.preventDefault(); toggleSheet(m, rows[i].dataset.row); draw(); focusIn(ctx.root, `.tk-more[data-sheet="${CSS.escape(rows[i].dataset.row)}"]`); }
      else if (e.key === 'Escape' && m.open) { const id = m.open; m.open = null; draw(); focusIn(ctx.root, `.tk-row[data-row="${CSS.escape(id)}"]`); e.stopPropagation(); }
      else if (e.key === 'Enter' && i >= 0 && onEnter) { e.preventDefault(); onEnter(rows[i].dataset.row); }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('contextmenu', e => { const r = e.target.closest('.tk-row'); if (!r) return; e.preventDefault(); m.open = r.dataset.row; draw(); focusIn(ctx.root, '.tk-sheet .dk-btn, .tk-sheet button'); }, { signal: ctx.signal });
  }
  const ctrlI = (ctx, m, draw, current) => { const id = ctx.root.querySelector('.tk-row:focus')?.dataset.row ?? current(); if (!id) return false; m.open = id; draw(); focusIn(ctx.root, '.tk-sheet button'); return true; };

  // ── 06 · Threads: the Project panel (slot side-panel). The Thread tab itself is the frame's (tabs.update, tabs.note). ──
  const PHRASE = { live: () => '', streaming: () => 'replying…', attention: () => 'waiting for you', reference: () => 'links only', 'sign-in': () => 'needs sign-in', gone: p => `gone from ${p}`, 'other-window': () => 'in another window', unreachable: p => `can’t reach ${p}` };
  const phraseOf = (ctx, t, m) => (m.down && t.provider === 'claude' && !['gone', 'other-window'].includes(t.state) ? PHRASE.unreachable(provName(ctx, t.provider)) : (PHRASE[m.override?.[t.id] ?? t.state] ?? PHRASE.live)(provName(ctx, t.provider)));
  const NOTE = {
    reference: (p, t) => ({ text: `This conversation stays in ${p}. Dunton keeps the link and lets you keep passages here.`, actions: [`Open in ${p}`, 'Keep a passage'] }),
    'sign-in': p => ({ text: `${p} needs you to sign in before this conversation can open here.`, actions: [`Sign in at ${p}`, 'Try again'] }),
    unreachable: p => ({ text: `Can’t reach ${p} right now.`, actions: ['Try again', `Open in ${p}`] }),
    gone: (p, t) => ({ text: `${p} no longer returns this conversation. Dunton still has the record from ${t.last}.`, actions: ['Leave it in the Project', 'Archive'] }),
    restored: () => ({ text: 'Reopened from yesterday. Your unsent draft is still in the box; nothing was sent.', actions: [] }),
  };
  const tabFor = (ctx, t) => ctx.shell.tabs.list().find(x => x.title === t.title);

  function threadSheet(ctx, t, m) {
    const p = provName(ctx, t.provider), ex = ctx.settings.explain('ai.feature.threads');
    const now = { 'sign-in': `Now: needs sign-in to ${p}`, reference: `Now: links only, ${p} cannot continue it here`, gone: `Now: ${p} no longer returns it`, streaming: 'Now: replying', attention: 'Now: waiting for you', 'other-window': 'Now: open in another window' }[m.override?.[t.id] ?? t.state];
    const acts = t.state === 'gone' ? [{ act: 'leave', label: 'Leave it in the Project', id: t.id }, { act: 'archive', label: 'Archive', id: t.id }] : [{ act: 'open-ext', label: `Open in ${p}`, id: t.id }, { act: 'keep-passage', label: 'Keep a passage', id: t.id }, { act: 'archive', label: 'Archive', id: t.id }];
    const foot = `<p class="tk-foot">Threads: ${esc(ex.text)}</p><p class="tk-acts"><button type="button" class="dk-btn dk-quiet" data-setting="ai.feature.threads" data-act="threads-off" data-scope="project">Turn off Threads in this Project</button><button type="button" class="dk-btn dk-quiet" data-setting="ai.feature.threads" data-act="threads-off" data-scope="profile">Turn off Threads in ${esc(profShort(ctx))}</button></p>`;
    return sheet([`Thread, kept with <b data-heft="content">${esc(projName(ctx))}</b>`, `From ${esc(p)}, last message ${esc(t.last)}`, now, t.id === 'tm-1' ? 'Used by: the decision “Use passkeys for step-up authentication”' : ''], acts, foot);
  }
  function renderRail(ctx, m) {
    if (!ctx.project || !ctx.ai.on('threads')) { ctx.root.innerHTML = ''; return; }
    const all = haldenThreads(ctx).filter(t => !m.archived.has(t.id));
    const q = m.q.trim().toLowerCase();
    const openTitles = new Set(ctx.shell.tabs.list().map(t => t.title));
    const activeTitle = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId())?.title;
    const row = t => line({ id: t.id, title: t.title, phrase: phraseOf(ctx, t, m), current: activeTitle === t.title && openTitles.has(t.title), open: m.open === t.id }) + (m.open === t.id ? threadSheet(ctx, t, m) : '') + '</li>';
    let body;
    if (q) { const hits = all.filter(t => t.title.toLowerCase().includes(q)); body = hits.length ? `<ul class="tk-list">${hits.slice(0, 9).map(row).join('')}</ul>${hits.length > 9 ? `<p class="tk-note" data-text="meta">${hits.length - 9} more match; keep typing.</p>` : ''}` : `<p class="tk-note">No Thread matches “${esc(m.q)}”.</p>`; }
    else if (m.more) {
      const byDay = [['Today', t => /ago/.test(t.last)], ['Yesterday', t => t.last === 'yesterday'], ['This month', t => /Oct/.test(t.last)], ['Older', () => true]];
      const used = new Set(); body = byDay.map(([label, f]) => { const g = all.filter(t => !used.has(t.id) && f(t)); g.forEach(t => used.add(t.id)); return g.length ? `<h3>${label}</h3><ul class="tk-list">${g.slice(0, 6).map(row).join('')}</ul>${g.length > 6 ? `<p class="tk-note" data-text="meta">${g.length - 6} more in ${label.toLowerCase()}: search finds them.</p>` : ''}` : ''; }).join('') + `<button type="button" class="dk-link tk-moreln" data-act="less">Fewer</button>`;
    } else body = `<ul class="tk-list">${all.slice(0, 5).map(row).join('')}</ul>${all.length > 5 ? `<button type="button" class="dk-link tk-moreln" data-act="more">Earlier…</button>` : ''}`;
    const down = m.down ? `<p class="tk-note" role="status">Claude can’t be reached. <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : '';
    ctx.root.innerHTML = `<div class="tk tk-rail" data-f6-region data-ai-feature="threads">
      <header class="tk-head"><span class="tk-proj" data-heft="content">${esc(projName(ctx))}</span><button type="button" class="dk-iconbtn" data-act="close" aria-label="Close the panel">${icon('close', 14)}</button></header>
      <nav class="tk-chrome" aria-label="Project"><button type="button" class="dk-link" data-act="home">Home</button><button type="button" class="dk-link" data-act="knowledge">Knowledge</button></nav>
      <h2>Threads <span data-text="meta">${all.length}</span></h2>
      <input class="tk-q" type="search" placeholder="Search threads" aria-label="Search threads" value="${esc(m.q)}">
      ${down}${body}
      <button type="button" class="dk-link tk-ask" data-act="ask">Ask about ${esc(projName(ctx))}…</button></div>`;
  }
  function openThread(ctx, t, m) {
    const p = provName(ctx, t.provider);
    if (t.state === 'other-window') { ctx.announce(`${t.title} is open in another window. That window comes forward.`); ctx.toast(`${t.title} is open in another window`); return; }
    const have = tabFor(ctx, t);
    if (have) { ctx.shell.tabs.select(have.id); ctx.announce(`${t.title}, already open`); return have.id; }
    const id = ctx.shell.tabs.open({ title: t.title, site: t.provider, kind: 'thread', tooltip: `${t.title} — ${p}, ${projName(ctx)}`, phrase: phraseOf(ctx, t, m) || undefined }, { background: true });
    ctx.shell.tabs.select(id); noteFor(ctx, id, t, m); return id;
  }
  function noteFor(ctx, tabId, t, m, kind = t.state) {
    const p = provName(ctx, t.provider), spec = NOTE[kind]?.(p, t);
    if (!spec) { ctx.shell.tabs.note(tabId, null); return; }
    const run = label => () => {
      if (label === 'Archive') { m.archived.add(t.id); ctx.shell.tabs.close(tabId, { silent: true }); ctx.toast(`Archived “${t.title}” · still in the Project’s archive`, { undo: () => { m.archived.delete(t.id); openThread(ctx, t, m); } }); }
      else if (label === 'Keep a passage') ctx.toast(`Select text in the conversation, then Keep in ${projName(ctx)}`);
      else if (label === 'Try again') ctx.toast(`Still can’t reach ${p}`);
      else if (label.startsWith('Open in') || label.startsWith('Sign in')) ctx.toast(`Opens ${p} in a web tab`);
      else ctx.toast('Kept in the Project');
    };
    ctx.shell.tabs.note(tabId, { icon: 'info', text: spec.text, actions: spec.actions.map(label => ({ label, run: run(label) })) });
  }
  const current06 = ctx => { const a = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); return haldenThreads(ctx).find(t => t.title === a?.title)?.id ?? null; };

  Dunton.view({
    id: '06-threads', variant: A, name: 'One line, one sheet', familiar: 'arc', slot: 'side-panel',
    states: [
      { id: 'rail', label: 'Thread in the Project rail', needsAI: 'answers' }, { id: 'ask', label: 'Command-originated Thread', needsAI: 'answers' },
      { id: 'open', label: 'Open / active', needsAI: 'answers' }, { id: 'already-open', label: 'Already open', needsAI: 'answers' },
      { id: 'streaming', label: 'Streaming or attention', needsAI: 'answers' }, { id: 'reference', label: 'Reference-only', needsAI: 'answers' },
      { id: 'unavailable', label: 'Provider unavailable / sign-in needed', needsAI: 'answers' }, { id: 'missing', label: 'Externally missing or deleted', needsAI: 'answers' },
      { id: 'restored', label: 'Restored', needsAI: 'answers' }, { id: 'busy', label: '40 Threads · Claude unreachable', needsAI: 'answers', tabSet: 'month3' },
    ],
    quietState: 'rail', taskState: 'open', settings: ['ai.feature.threads'], keys: ['Control+I', 'Escape'],
    mount(ctx) {
      const m = { q: '', more: false, open: null, down: false, override: {}, archived: new Set(), noted: [] };
      const draw = () => renderRail(ctx, m);
      const T = i => haldenThreads(ctx)[i];
      const show = (t, kind) => { m.override[t.id] = kind; const id = openThread(ctx, t, m); if (id) { ctx.shell.tabs.update(id, { phrase: phraseOf(ctx, t, m) || undefined, streaming: kind === 'streaming' }); noteFor(ctx, id, t, m, kind); m.noted.push(id); } return id; };
      const clear = () => { for (const id of m.noted) { ctx.shell.tabs.note(id, null); ctx.shell.tabs.update(id, { phrase: undefined, streaming: false }); } m.noted = []; m.override = {}; m.down = false; };
      listKeys(ctx, m, draw, { onEnter: id => { const t = haldenThreads(ctx).find(x => x.id === id); if (t) openThread(ctx, t, m); } });
      ctx.root.addEventListener('input', e => { if (e.target.matches('.tk-q')) { m.q = e.target.value; const el = e.target; draw(); const q = ctx.root.querySelector('.tk-q'); q.focus(); q.setSelectionRange(el.value.length, el.value.length); } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-row], [data-sheet], [data-act]'); if (!b) return;
        const t = haldenThreads(ctx).find(x => x.id === (b.dataset.row ?? b.dataset.sheet ?? b.dataset.id));
        if (b.dataset.row) return openThread(ctx, t, m);
        if (b.dataset.sheet) { toggleSheet(m, b.dataset.sheet); draw(); return focusIn(ctx.root, m.open ? '.tk-sheet button' : `.tk-more[data-sheet="${CSS.escape(b.dataset.sheet)}"]`); }
        const act = b.dataset.act;
        if (act === 'close') return ctx.close();
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'knowledge') return ctx.go('16-knowledge', { state: 'browse' });
        if (act === 'ask') return ctx.summon('07-command') || ctx.toast('The palette is not here yet');
        if (act === 'more' || act === 'less') { m.more = act === 'more'; return draw(); }
        if (act === 'retry') { m.down = false; return draw(); }
        if (act === 'threads-off') { const scope = b.dataset.scope; return ctx.settings.set('ai.feature.threads', false, { scope, toast: scope === 'project' ? `Threads are off in ${projName(ctx)}` : `Threads are off in ${profShort(ctx)}` }); }
        if (act === 'open-ext') return ctx.toast(`Opens ${provName(ctx, t.provider)} in a web tab`);
        if (act === 'keep-passage') return ctx.toast(`Select text in the conversation, then Keep in ${projName(ctx)}`);
        if (act === 'leave') { m.open = null; return draw(); }
        if (act === 'archive') { m.archived.add(t.id); m.open = null; const tab = tabFor(ctx, t); if (tab) ctx.shell.tabs.close(tab.id, { silent: true }); draw(); return ctx.toast(`Archived “${t.title}”`, { undo: () => { m.archived.delete(t.id); draw(); } }); }
      }, { signal: ctx.signal });
      ctx.settings.on('ai.feature.threads', draw);
      return {
        setState(s) {
          clear(); m.q = ''; m.more = false; m.open = null;
          if (!ctx.ai.on('threads') || !ctx.project) return draw(); // gone: no tab, no note, no announcement
          const first = ctx.shell.tabs.list()[0];
          if (s === 'rail') { if (first) ctx.shell.tabs.select(first.id); if (pending.thread) { const t = haldenThreads(ctx).find(x => x.title === pending.thread); pending.thread = null; if (t) { m.open = t.id; const tab = tabFor(ctx, t); if (tab) ctx.shell.tabs.select(tab.id); } } }
          if (s === 'open' || s === 'already-open') { openThread(ctx, T(0), m); if (s === 'already-open') ctx.announce(`${T(0).title} is already open; showing its tab`); }
          if (s === 'ask') { const t = T(11); m.override[t.id] = 'streaming'; show(t, 'streaming'); ctx.announce(`Thread ${t.title} opened from your question`); }
          if (s === 'streaming') { show(T(0), 'attention'); ctx.announce(`${T(0).title}: waiting for you`); }
          if (s === 'reference') show(T(2), 'reference');
          if (s === 'unavailable') show(T(7), 'sign-in');
          if (s === 'missing') show(T(12), 'gone');
          if (s === 'restored') { const t = ctx.data.threads.find(x => x.title === 'Consent screen copy'); const id = openThread(ctx, { ...t, id: 'restored', state: 'live' }, m); ctx.shell.tabs.note(id, { icon: 'info', text: NOTE.restored().text, actions: [] }); m.noted.push(id); }
          if (s === 'busy') m.down = true; // 40 Threads stay behind Earlier… and search (Miller); the line under the heading says why rows read "can’t reach"
          draw();
          if (m.open) focusIn(ctx.root, '.tk-sheet button');
        },
        update: draw,
        onKey(c) {
          if (c === 'Control+I') return ctrlI(ctx, m, draw, () => current06(ctx) ?? haldenThreads(ctx)[0]?.id);
          if (c === 'Escape' && m.open) { m.open = null; draw(); return true; }
          return false;
        },
        unmount() { for (const id of m.noted) { ctx.shell.tabs.note(id, null); ctx.shell.tabs.update(id, { phrase: undefined, streaming: false }); } },
      };
    },
  });

  // Frame hooks for 06: the Thread tab's own menu, the top of the side list, the Project menu. Only with Threads on.
  const threadsOn = info => !!info.project && info.ai.on('threads');
  Dunton.frameHook({ view: '06-threads', variant: A, hook: 'menu', menu: 'tab', items: info => (threadsOn(info) && info.tab && ['claude', 'chatgpt'].includes(info.tab.site) && !info.tab.view ? [{ label: 'Where this came from', act: 'sheet' }] : []),
    onPick: (item, info) => { pending.thread = info.tab.title; info.go('06-threads', { state: 'rail' }); } });
  Dunton.frameHook({ view: '06-threads', variant: A, hook: 'menu', menu: 'project', items: info => (threadsOn(info) ? [{ label: 'Threads', act: 'threads' }] : []), onPick: (item, info) => info.go('06-threads', { state: 'rail' }) });
  // No side-entry row (OA13): the Threads list has one home, the panel, opened by name from ⌘K or the Project menu.

  // ── 16 + 18 · the Library (slot page). One page: Project groups, a scope row when a Team is connected, Sources. ──
  const KS = (ctx, id) => (ctx.data.knowledgeStates ?? []).find(k => k.id === id);
  const KN = (ctx, i) => ctx.data.knowledge[i];
  // Every Library item in one shape: { id, title, phrase, grp, sheet: lines, acts }. Fixture text only.
  function libItems(ctx, m) {
    const P = projName(ctx), runs = ctx.ai.on('runs'), threads = ctx.ai.on('threads'), prov = ctx.ai.on('provider');
    const it = [];
    // For your review
    if (runs && !m.decided.has('proposal')) it.push({ id: 'proposal', grp: 'review', ai: 'runs', title: KN(ctx, 6).title, phrase: 'proposed by Run “Compare Persona and Onfido pricing”', lines: ['Proposed change to a kept finding', 'From Run “Compare Persona and Onfido pricing”, 15:13, 2 sources, confidence medium', 'Now: waiting for your review; nothing changed yet'], acts: [{ act: 'accept', label: 'Accept', primary: true }, { act: 'edit', label: 'Edit' }, { act: 'later', label: 'Not now' }, { act: 'reject', label: 'Reject' }] });
    if (m.vault) it.push({ id: 'vault', grp: 'review', title: 'decisions/passkeys.md', phrase: 'edited outside Dunton', lines: ['A file in the Project folder changed', `Edited at ${esc(ctx.data.vaultEdit.at)} in another app`, `Before: “${esc(ctx.data.vaultEdit.before)}”`, `After: “${esc(ctx.data.vaultEdit.after)}”`], acts: [{ act: 'accept', label: 'Accept the change', primary: true }, { act: 'open-file', label: 'Open the file' }, { act: 'later', label: 'Not now' }] });
    if (!m.decided.has('ks-7')) it.push({ id: 'ks-7', grp: 'review', title: KS(ctx, 'ks-7').title, phrase: 'changed since kept', lines: ['Finding, kept 20 Oct by you', 'From KYC requirements v2.pdf', 'Now: the source changed on 27 Oct; the finding may be out of date'], acts: [{ act: 'open', label: 'Open the source' }, { act: 'still', label: 'Still true' }, { act: 'archive', label: 'Archive' }] });
    if (!m.decided.has('ks-8')) it.push({ id: 'ks-8', grp: 'review', title: KS(ctx, 'ks-8').title, phrase: 'disagrees with a note', lines: ['Decision, accepted 15 Oct', 'From you, after the Thursday call', 'Now: disagrees with the note “Halden compliance wants a liveness check on every new device” (MOB-91 says seven years)'], acts: [{ act: 'keep-both', label: 'Keep both' }, { act: 'keep-this', label: 'Keep this one' }, { act: 'open-both', label: 'Open both' }] });
    if (!m.decided.has('ks-6')) it.push({ id: 'ks-6', grp: 'review', title: KS(ctx, 'ks-6').title, phrase: 'same as a finding from 24 Oct', lines: ['Note, saved 25 Oct by you', 'From withpersona.com/pricing', 'Now: says the same as the finding kept on 24 Oct'], acts: [{ act: 'merge', label: 'Keep one' }, { act: 'keep-both', label: 'Keep both' }] });
    // Kept pages and passages
    if (m.kept) it.push({ id: 'kept-now', grp: 'kept', title: 'Pricing · Persona', phrase: 'just now', lines: [`Page, kept just now by you in <b data-heft="content">${esc(P)}</b>`, 'From withpersona.com/pricing', 'Used by: nothing yet'], acts: [{ act: 'open', label: 'Open' }, { act: 'note', label: 'Add a note' }, { act: 'archive', label: 'Archive' }] });
    it.push({ id: 'k-1', grp: 'kept', title: KN(ctx, 1).title, phrase: 'withpersona.com, 24 Oct', lines: ['Passage, kept 24 Oct by you', 'From withpersona.com/pricing', 'Used by: the decision “Use passkeys for step-up authentication”'], acts: [{ act: 'open', label: 'Open the page' }, { act: 'note', label: 'Add a note' }, { act: 'archive', label: 'Archive' }] });
    it.push({ id: 'ks-2', grp: 'kept', title: KS(ctx, 'ks-2').title, phrase: m.history ? 'replaced 27 Oct' : 'onfido-pricing-2026.pdf, 22 Oct', lines: ['Finding, kept 22 Oct by you', 'From onfido-pricing-2026.pdf', m.history ? 'Now: replaced on 27 Oct by “Onfido lists monthly plans; the 12-month minimum applies to enterprise only”' : ''], acts: [{ act: 'open', label: 'Open the file' }, ...(m.history ? [{ act: 'open-rep', label: 'Open the replacement' }] : [{ act: 'note', label: 'Add a note' }])] });
    if (m.history) it.push({ id: 'ks-4', grp: 'kept', title: KS(ctx, 'ks-4').title, phrase: 'expired 30 Sep', lines: ['Finding, kept 2 Sep by you', 'From the Persona sales email', 'Now: expired on 30 Sep; the quote no longer holds'], acts: [{ act: 'open', label: 'Open the email' }, { act: 'archive', label: 'Archive' }] });
    // Notes
    it.push({ id: 'k-3', grp: 'notes', title: KN(ctx, 3).title, phrase: 'MOB-88, 20 Oct', lines: ['Note, saved 20 Oct by you', 'From MOB-88 in the Halden (client) Profile'], acts: [{ act: 'open', label: 'Open MOB-88' }, { act: 'edit', label: 'Edit' }, { act: 'archive', label: 'Archive' }] });
    it.push({ id: 'k-4', grp: 'notes', title: KN(ctx, 4).title, phrase: 'open since 21 Oct', lines: ['Question, asked 21 Oct by you', 'Now: no answer kept yet'], acts: [{ act: 'edit', label: 'Edit' }, { act: 'answered', label: 'Mark answered' }] });
    it.push({ id: 'k-5', grp: 'notes', title: KN(ctx, 5).title, phrase: 'remembered 2 Oct', lines: ['Remembered for this Project since 2 Oct', 'Used by: every Thread in this Project'], acts: [{ act: 'edit', label: 'Edit' }, { act: 'forget', label: 'Forget' }] });
    // Decisions
    it.push({ id: 'ks-1', grp: 'decisions', title: KS(ctx, 'ks-1').title, phrase: 'accepted 12 Oct', lines: ['Decision, accepted 12 Oct', threads ? '<span data-ai-feature="threads">From the Thread “Auth options”</span>' : 'From you, 12 Oct', 'Used by: 2 notes'], acts: [{ act: 'open', label: 'Open' }, { act: 'supersede', label: 'Replace with a new decision' }] });
    if (m.history) it.push({ id: 'ks-5', grp: 'decisions', title: KS(ctx, 'ks-5').title, phrase: 'rejected 20 Oct', lines: ['Proposal, rejected 20 Oct by you', 'Why: Halden compliance already requires it'], acts: [{ act: 'open', label: 'Open' }] });
    // Sources (19)
    if (prov) { const b = bindingOf(ctx); it.push({ id: 'binding', grp: 'sources', ai: 'provider', title: `ChatGPT Project “${b.name}”`, phrase: `${b.conversations.length} conversations, checked today`, lines: ['Connected ChatGPT Project', 'From ChatGPT, connected 3 Oct by you', `Now: checked today, ${b.conversations.length} conversations`, `Used by: ${b.conversations.filter(c => c.chosen).length} Threads, ${b.files.length} files for review`], acts: [{ act: 'binding', label: 'Open' }, { act: 'refresh', label: 'Check ChatGPT for changes' }, { act: 'unlink', label: 'Unlink' }] }); }
    // Team (18)
    const dom = (ctx.data.domains ?? [])[0];
    if (m.scope !== 'project' && dom && !m.accessLost) for (const r of dom.rules) {
      const v = r.versions[r.versions.length - 1], pinned = m.pinned[r.id];
      const phrase = r.state === 'withdrawn' ? `withdrawn by ${dom.name}` : r.state === 'conflict' ? 'disagrees with your decision' : pinned ? `pinned v${pinned}` : r.versions.length > 1 ? `v${v.v}, ${v.at}, new version` : `v${v.v}, ${v.at}`;
      const using = pinned ?? (r.versions.length > 1 ? r.versions[0].v : null);
      const now = r.state === 'withdrawn' ? `Now: withdrawn by ${dom.name}; your pin at v1 still works, no new readers` : r.state === 'conflict' ? 'Now: disagrees with your decision “Keep consent receipts for five years”'
        : using && using < v.v ? `You use version ${using}. Version ${v.v} is out.` : using ? `You use version ${using}, the newest.` : '';
      const upToDate = pinned === v.v;
      it.push({ id: r.id, grp: 'team', title: r.title, phrase, lines: [`Team guide, ${esc(dom.name)}, version ${v.v}`, `From ${esc(v.by)}, published ${esc(v.at)}`, now],
        acts: r.state === 'conflict' ? [{ act: 'open', label: 'Open both' }, { act: 'correct', label: 'Suggest a correction' }] : r.state === 'withdrawn' ? [{ act: 'open', label: 'Open the last version' }]
          : upToDate ? [{ act: 'open', label: 'Open' }] : [{ act: 'pin', label: `Use version ${v.v}`, id: r.id, primary: true }],
        menu: r.state === 'conflict' || r.state === 'withdrawn' ? null : [{ act: 'open', label: 'Open' },
          { act: 'copy', label: 'Keep my own copy', note: `This Project’s copy; it stops following ${dom.name}` },
          { act: 'correct', label: 'Suggest a correction', note: `${dom.name} reviews it; nothing changes until then` }] });
    }
    return it;
  }
  // One Knowledge page (OA4): Waiting for you · Kept · Sources · From <team>. The 16/d panel is its short form.
  const GRP = { review: 'Waiting for you', kept: 'Kept', sources: 'Sources', team: 'From Design team' };
  const GRP_OF = { review: 'review', kept: 'kept', notes: 'kept', decisions: 'kept', sources: 'sources', team: 'team' };
  function renderLibrary(ctx, m, view) {
    if (!ctx.project) { ctx.root.innerHTML = noProjectPage(ctx, 'Knowledge belongs to a Project'); return; }
    const P = projName(ctx);
    if (m.page === 'correction') return renderCorrection(ctx, m);
    if (m.page === 'release') return renderRelease(ctx, m);
    const items = libItems(ctx, m), q = m.q.trim().toLowerCase();
    const hits = q ? items.filter(i => `${i.title} ${i.phrase}`.toLowerCase().includes(q)) : items;
    const row = i => line({ id: i.id, title: i.title, phrase: i.phrase, open: m.open === i.id, selected: m.selecting ? m.sel.has(i.id) : null, ai: i.ai ?? '' }) + (m.open === i.id ? sheet(i.lines, i.acts.map(a => ({ ...a, id: a.id ?? i.id })), '', i.menu ? { id: i.id } : null) : '') + '</li>';
    const grp = (key, { ai = '' } = {}) => { const g = hits.filter(i => GRP_OF[i.grp] === key); if (!g.length) return ''; const full = m.expanded.has(key) || q; return group(key === 'team' ? `From ${ctx.data.domains[0]?.name ?? 'your team'}` : GRP[key], g.length, (full ? g : g.slice(0, 6)).map(row).join(''), { more: g.length > 6 && !full ? { act: `expand:${key}`, label: 'More…' } : null, ai }); };
    const dom = (ctx.data.domains ?? [])[0], teamOn = m.teamConnected && dom;
    const searchIn = !teamOn || m.scope === 'project' ? 'Search what this Project kept' : m.scope === 'team' ? `Search ${dom.name}` : m.scope === 'org' ? `Search ${dom.org}` : `Search this Project and ${dom.name}`;
    // The scope is the title row's one menu (page template), not a row of chips under the search (OA4, FS3).
    const scopeLabel = { project: 'This Project', team: dom?.name, org: dom?.org, all: 'All' }[m.scope];
    const scope = teamOn ? `<button type="button" class="dk-btn dn-page-scope" data-act="scope-menu" aria-haspopup="menu" aria-label="Search in: ${esc(scopeLabel)}">${esc(scopeLabel)} ${icon('chevron', 14)}</button>` : '';
    const lost = m.accessLost && teamOn ? `<p class="tk-note" role="status">${esc(dom.name)} knowledge is no longer available to you since ${esc(dom.accessLostAt)}. Your pins keep their last version. <button type="button" class="dk-link" data-act="ask-access">Ask ${esc(dom.name)} for access</button></p>` : '';
    const projectGroups = m.scope === 'team' || m.scope === 'org' ? '' : grp('review') + grp('kept') + grp('sources', { ai: 'provider' });
    const teamGroups = m.scope === 'project' ? '' : m.scope === 'org' ? `<p class="tk-note">Nothing shared by ${esc(dom.org)} yet.</p>` : grp('team');
    const empty = items.length === 0 || (hits.length === 0 && q) ? `<p class="tk-note">${q ? `Nothing in ${esc(!teamOn || m.scope === 'project' ? P : m.scope === 'all' ? `${P} or ${dom.name}` : dom.name)} matches “${esc(m.q)}”.${teamOn && m.scope !== 'project' ? '' : ' Only this Project is searched.'}${teamOn ? '' : ' Team knowledge joins when your Team connects it.'}` : ''}</p>` : '';
    const selbar = m.selecting ? `<p class="tk-selbar" role="status">${m.sel.size} selected${ctx.ai.on('runs') ? ` · <button type="button" class="dk-link" data-act="run" data-ai-feature="runs">Use in a Run</button>` : ''} · <button type="button" class="dk-link" data-act="export">Export…</button>${teamOn ? ` · <button type="button" class="dk-link" data-act="share">Share with ${esc(dom.name)}…</button>` : ''} · <button type="button" class="dk-link" data-act="clear">Clear</button>${m.selNote ? ` <span data-text="meta">${esc(m.selNote)}</span>` : ''}</p>` : '';
    const emptyLib = m.emptyLib ? `<section class="tk-empty"><h1 tabindex="-1">Nothing kept yet</h1><p>Knowledge is what you choose to keep here: pages, passages, notes, decisions, answers. Press Keep on any page to keep it.</p>${(() => { const t = ctx.shell.tabs.list().find(x => !x.view); return t ? `<p><button type="button" class="dk-btn dk-primary" data-act="keep-active">Keep “<span data-heft="content">${esc(t.title)}</span>”</button></p>` : ''; })()}</section>` : '';
    const waiting = items.filter(i => i.grp === 'review').length, kept = items.filter(i => GRP_OF[i.grp] === 'kept').length;
    const status = `${waiting ? `${waiting} waiting for you · ` : ''}${kept} kept in ${esc(P)}, on this Mac`;
    // The page template (core/pages.css): book glyph · Knowledge · scope menu · search; one status line; sections.
    ctx.root.innerHTML = `<div class="tk dn-page" data-f6-region><div class="dn-page-body">
      <header class="dn-page-title">${icon('book', 20)}<h1 tabindex="-1">Knowledge</h1>${emptyLib ? '' : `${scope}<input class="tk-q dn-page-search" type="search" placeholder="${esc(searchIn)}" aria-label="${esc(searchIn)}" value="${esc(m.q)}">`}</header>
      ${emptyLib ? emptyLib : `<p class="dn-page-status">${status}</p>${lost}${projectGroups}${teamGroups}${empty}${selbar}
      <p class="dn-page-actions"><button type="button" class="dk-btn dk-quiet" data-act="select-items">Select items</button><button type="button" class="dk-btn dk-quiet" data-act="vault">Open the Project folder</button>${m.teamConnected && dom ? `<button type="button" class="dk-btn dk-quiet" data-act="share">Share with ${esc(dom.name)}…</button>` : ''}</p>`}</div></div>`;
  }
  function renderCorrection(ctx, m) {
    const dom = ctx.data.domains[0], r = dom.rules.find(x => x.id === m.page_id) ?? dom.rules[0], v = r.versions[r.versions.length - 1];
    ctx.root.innerHTML = `<div class="tk tk-lib tk-form" data-f6-region><header class="tk-head"><h1 tabindex="-1">Correction to “<span data-heft="content">${esc(r.title)}</span>”, version ${v.v}</h1></header>
      <p>${esc(dom.name)} keeps its copy. Your correction goes to ${esc(v.by)} for review; this Project keeps a note of it meanwhile.</p>
      <label>What should change<textarea class="tk-ta" rows="4"></textarea></label>
      ${buttons({ primary: { label: `Send to ${dom.name}`, act: 'send-correction' }, secondary: { label: 'Cancel', act: 'back' } })}</div>`;
  }
  function renderRelease(ctx, m) {
    const dom = ctx.data.domains[0], inc = [KS(ctx, 'ks-1'), KS(ctx, 'ks-3'), ctx.data.knowledge[3]], out = [KS(ctx, 'ks-4')];
    const li = (k, why) => `<li class="tk-item"><div class="tk-line"><span class="tk-row tk-static"><span class="tk-title" data-heft="content">${esc(k.title)}</span>${why ? `<span class="tk-phrase" data-text="meta">${esc(why)}</span>` : ''}</span></div></li>`;
    ctx.root.innerHTML = `<div class="tk tk-lib tk-form" data-f6-region><header class="tk-head"><h1 tabindex="-1">Share with ${esc(dom.name)}</h1></header>
      <p>Mara Ionescu reviews it before anyone else sees it. Nothing leaves this Project until then.</p>
      ${group('Included', inc.length, inc.map(k => li(k)).join(''))}
      ${group('Left out', out.length, out.map(k => li(k, 'expired')).join(''))}
      <p>Hidden words <span data-text="meta">2</span>: prices and the client’s name are replaced with “[hidden]”.</p>
      <p>Who sees it: ${esc(dom.name)} · Until: no end date <button type="button" class="dk-link" data-act="until">Change</button></p>
      ${buttons({ primary: { label: 'Send for review', act: 'send-release' }, secondary: { label: 'Cancel', act: 'back' } })}</div>`;
  }
  function libraryMount(ctx, view) {
    const m = { q: '', open: null, sel: new Set(), selecting: false, selNote: '', expanded: new Set(), decided: new Set(), kept: false, history: false, vault: false, emptyLib: false, teamConnected: false, scope: 'project', pinned: {}, accessLost: false, page: null, page_id: null };
    const draw = () => renderLibrary(ctx, m, view);
    const dom = () => (ctx.data.domains ?? [])[0];
    listKeys(ctx, m, draw, { onEnter: id => { toggleSheet(m, id); draw(); focusIn(ctx.root, m.open ? '.tk-sheet button' : `.tk-row[data-row="${CSS.escape(id)}"]`); } });
    ctx.root.addEventListener('input', e => { if (e.target.matches('.tk-q')) { const v = e.target.value; m.q = v; draw(); const q = ctx.root.querySelector('.tk-q'); q.focus(); q.setSelectionRange(v.length, v.length); } }, { signal: ctx.signal });
    ctx.root.addEventListener('change', e => { if (e.target.matches('.tk-pick')) { e.target.checked ? m.sel.add(e.target.dataset.pick) : m.sel.delete(e.target.dataset.pick); draw(); } }, { signal: ctx.signal });
    const decide = (id, text) => { m.decided.add(id); m.open = null; draw(); ctx.toast(text, { undo: () => { m.decided.delete(id); draw(); } }); };
    const openSource = id => { const t = ctx.shell.tabs.list().find(x => /Persona|Onfido|KYC/.test(x.title) && !x.view); if (t) ctx.shell.tabs.activate(t.id); else ctx.toast('Opens the source in a tab'); void id; };
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-row], [data-sheet], [data-act], [data-scope]'); if (!b) return;
      if (b.dataset.row) { toggleSheet(m, b.dataset.row); draw(); return focusIn(ctx.root, m.open ? '.tk-sheet button' : `.tk-row[data-row="${CSS.escape(b.dataset.row)}"]`); }
      if (b.dataset.sheet) { toggleSheet(m, b.dataset.sheet); draw(); return focusIn(ctx.root, m.open ? '.tk-sheet button' : `.tk-more[data-sheet="${CSS.escape(b.dataset.sheet)}"]`); }
      if (b.dataset.scope) { m.scope = b.dataset.scope; m.open = null; draw(); return focusIn(ctx.root, `[data-scope="${b.dataset.scope}"]`); }
      run(b.dataset.act, b.dataset.id, b);
    }, { signal: ctx.signal });
    // One place for every action, from a button or from an item's "···" menu (anchored at its button `b`).
    function run(act, id, b) {
      const P = projName(ctx), D = dom();
      if (act.startsWith('expand:')) { m.expanded.add(act.slice(7)); return draw(); }
      if (act === 'home') return ctx.go('03-home', {});
      if (act === 'choose-project') return ctx.summon('10-switcher', 'open') || undefined;
      if (act === 'make-project') return ctx.shell.spaces.makeProject() || undefined;
      if (act === 'back') { m.page = null; draw(); return focusIn(ctx.root, 'h1'); }
      if (act === 'scope-menu') return ctx.openMenu([{ heading: 'Search in' }, ...[['project', 'This Project'], ['team', D.name], ['org', `${D.org} (company)`], ['all', 'All']].map(([v, l]) => ({ label: l, role: 'menuitemradio', checked: m.scope === v, v }))],
        { at: b, label: 'Search in', onPick: it => { m.scope = it.v; m.open = null; draw(); focusIn(ctx.root, '[data-act="scope-menu"]'); } });
      if (act === 'item-menu') { const item = libItems(ctx, m).find(x => x.id === id); return ctx.openMenu(item?.menu ?? [], { at: b, label: 'More for this guide', onPick: it => run(it.act, id, b) }); }
      if (act === 'select-items') { m.selecting = true; return draw(); }
      if (act === 'vault') return ctx.go('26-vault', {});
      if (act === 'page-menu') return ctx.openMenu([{ label: 'Select items', act: 'select' }, { label: 'Open the Project folder on this Mac', act: 'vault' }, ...(m.teamConnected && D ? [{ label: `Share with ${D.name}…`, act: 'share' }] : [])], { at: b, label: 'Knowledge', onPick: it => { if (it.act === 'select') { m.selecting = true; draw(); } else if (it.act === 'vault') ctx.go('26-vault', {}); else if (it.act === 'share') { m.page = 'release'; draw(); focusIn(ctx.root, 'h1'); } } });
      if (act === 'keep-active') { m.emptyLib = false; m.kept = true; draw(); return ctx.toast(`Kept the page Pricing · Persona in ${P}`, { undo: () => { m.kept = false; draw(); }, action: { label: 'Add a note', run: () => ctx.toast('Type your note under the kept page') } }); }
      if (act === 'open' || act === 'open-both' || act === 'open-file' || act === 'open-rep' || act === 'binding') { if (act === 'binding') return ctx.go('19-provider-binding', { state: 'bound' }); return openSource(id); }
      if (act === 'accept') return decide(id, id === 'vault' ? 'Accepted the change from the file' : 'Accepted · the finding is marked out of date');
      if (act === 'reject') return decide(id, 'Rejected · nothing changed');
      if (act === 'later') { m.open = null; return draw(); }
      if (act === 'still') return decide(id, 'Marked still true');
      if (act === 'keep-both' || act === 'keep-this' || act === 'merge') return decide(id, act === 'keep-both' ? 'Kept both · the disagreement is noted' : act === 'merge' ? 'Kept one · the other is in the archive' : 'Kept this one · the other is in the archive');
      if (act === 'archive' || act === 'forget') return decide(id, act === 'forget' ? 'Forgotten for this Project' : 'Archived · still in the Project’s archive');
      if (act === 'edit' || act === 'note' || act === 'supersede' || act === 'answered' || act === 'until') return ctx.toast({ edit: 'Edit it in place', note: 'Type your note under the item', supersede: 'Write the new decision; this one stays as history', answered: 'Marked answered', until: 'Pick an end date' }[act]);
      if (act === 'refresh') return ctx.go('19-provider-binding', { state: 'refresh' });
      if (act === 'unlink') return ctx.go('19-provider-binding', { state: 'error' });
      if (act === 'pin') { const r = D.rules.find(x => x.id === id), v = r.versions[r.versions.length - 1].v; m.pinned[id] = v; m.open = null; draw(); return ctx.toast(`Pinned ${r.title} v${v} in ${P}`, { undo: () => { delete m.pinned[id]; draw(); } }); }
      if (act === 'copy') return ctx.toast(`Kept a copy in ${P}, with where it came from`, { undo: () => {} });
      if (act === 'correct') { m.page = 'correction'; m.page_id = id; draw(); return focusIn(ctx.root, 'h1'); }
      if (act === 'send-correction') { m.page = null; draw(); return ctx.toast(`Sent to ${D.name} for review · a note is kept here`, { undo: () => {} }); }
      if (act === 'send-release') { m.page = null; m.selecting = false; m.sel.clear(); draw(); return ctx.toast(`Sent to ${D.name} for review`, { undo: () => {} }); }
      if (act === 'share') { m.page = 'release'; draw(); return focusIn(ctx.root, 'h1'); }
      if (act === 'ask-access') return ctx.toast(`Asked ${D.name} for access`);
      if (act === 'run') return ctx.go('17d-run-review', {});
      if (act === 'export') return ctx.go('25-export-sync', {});
      if (act === 'clear') { m.sel.clear(); m.selecting = false; m.selNote = ''; return draw(); }
    }
    const select = ids => { m.selecting = true; m.sel = new Set(ids); };
    return {
      m, draw,
      setState(s) {
        Object.assign(m, { q: '', open: null, selecting: false, sel: new Set(), selNote: '', decided: new Set(), kept: false, history: false, vault: false, emptyLib: false, page: null, accessLost: false, scope: 'project' });
        if (view === '16-knowledge') {
          if (s === 'empty') m.emptyLib = true;
          if (s === 'handoff') m.q = 'pricing';
          if (s === 'keep') { m.kept = true; ctx.toast(`Kept the page Pricing · Persona in ${projName(ctx)}`, { undo: () => { m.kept = false; draw(); }, action: { label: 'Add a note', run: () => ctx.toast('Type your note under the kept page') } }); }
          if (s === 'inbox') m.open = ctx.ai.on('runs') ? 'proposal' : 'ks-7';
          if (s === 'history') { m.history = true; m.open = 'ks-2'; }
          if (s === 'relations') m.open = 'ks-8';
          if (s === 'automation') m.open = 'proposal';
          if (s === 'select') select(['ks-1', 'k-1', 'k-3']);
          if (s === 'shared') { m.teamConnected = true; m.scope = 'all'; }
          if (s === 'export') select(['ks-1', 'k-1']); // 25's plan names anything reference-only or hidden before an external write
          if (s === 'vault') { m.vault = true; m.open = 'vault'; }
        } else {
          m.teamConnected = s !== 'project-only';
          if (s === 'project-only') m.q = 'refund';
          if (s === 'available') m.scope = 'team';
          if (s === 'result') { m.scope = 'team'; m.open = 'dr-1'; }
          if (s === 'correction') { m.scope = 'team'; m.page = 'correction'; m.page_id = 'dr-1'; }
          if (s === 'pin') { m.scope = 'team'; m.pinned = { 'dr-1': 4 }; ctx.toast(`Pinned Onboarding copy rules v4 in ${projName(ctx)}`, { undo: () => { m.pinned = {}; draw(); } }); }
          if (s === 'release') m.page = 'release';
          if (s === 'published') { m.scope = 'team'; m.pinned = { 'dr-2': 1 }; m.open = 'dr-2'; }
          if (s === 'access') { m.scope = 'team'; m.pinned = { 'dr-1': 3 }; m.open = 'dr-3'; m.accessLost = false; }
          if (s === 'access-lost') { m.scope = 'team'; m.accessLost = true; }
        }
        draw();
        focusIn(ctx.root, m.q ? '.tk-q' : 'h1');
      },
      update: draw,
      onKey(c) {
        if (c === 'Control+I') return ctrlI(ctx, m, draw, () => libItems(ctx, m)[0]?.id);
        if (c === 'Escape') { if (m.page) { m.page = null; draw(); return true; } if (m.open) { m.open = null; draw(); return true; } }
        return false;
      },
      unmount() {},
    };
  }
  Dunton.view({
    id: '16-knowledge', variant: A, name: 'One line, one sheet', familiar: 'chrome', slot: 'page',
    states: [
      { id: 'empty', label: 'No Project / empty Knowledge' }, { id: 'browse', label: 'Browse and search' }, { id: 'handoff', label: 'Command handoff' },
      { id: 'keep', label: 'Keep source / selection / note' }, { id: 'inbox', label: 'Knowledge Inbox' }, { id: 'history', label: 'Accepted / superseded / expired / rejected' },
      { id: 'relations', label: 'Duplicate, related, stale, or conflicting' }, { id: 'automation', label: 'Agent or automation result', needsAI: 'acts' },
      { id: 'select', label: 'Use in a Run' }, { id: 'shared', label: 'Later shared-domain handoff' }, { id: 'export', label: 'Export/mirror selection' }, { id: 'vault', label: 'Specified-future Vault handoff' },
    ],
    quietState: 'browse', taskState: 'browse', keys: ['Control+I', 'Escape'],
    mount: ctx => libraryMount(ctx, '16-knowledge'),
  });
  Dunton.view({
    id: '18-domains', variant: A, name: 'One line, one sheet', familiar: 'chrome', slot: 'page',
    states: [
      { id: 'project-only', label: 'Project-only Library' }, { id: 'available', label: 'Available Organization/Team domains' }, { id: 'result', label: 'Shared result' },
      { id: 'correction', label: 'Command correction' }, { id: 'pin', label: 'Pin or use in a Run' }, { id: 'release', label: 'Project release to Team' },
      { id: 'published', label: 'Published, superseded, or withdrawn' }, { id: 'access', label: 'Conflict or access change' }, { id: 'access-lost', label: 'Access lost' },
    ],
    quietState: 'available', taskState: 'result', keys: ['Control+I', 'Escape'],
    mount: ctx => libraryMount(ctx, '18-domains'),
  });
  const knowledgeOn = info => !!info.project;
  Dunton.frameHook({ view: '16-knowledge', variant: A, hook: 'menu', menu: 'project', items: info => (knowledgeOn(info) ? [{ label: 'Knowledge', act: 'knowledge' }] : []), onPick: (item, info) => info.go('16-knowledge', { state: 'browse' }) });
  // No side-entry row: Knowledge opens by name from ⌘K or the Project menu, so the sidebar does not list it twice.
  // Knowledge presence (B25): one control in the address box. "Keep" on a page not yet kept; "Kept" opens its record.
  const KEPT_URLS = ['withpersona.com/pricing', 'onfido.com/document-verification', 'drive.google.com/file/d/1hK…/view'];
  Dunton.frameHook({ view: '16-knowledge', variant: A, hook: 'address-end',
    render: info => (knowledgeOn(info) && info.tab && !info.tab.view ? (KEPT_URLS.includes(info.tab.url) ? `<button type="button" class="dk-btn dk-quiet tk-kept" aria-label="Kept in ${esc(info.data.projects.find(p => p.id === info.project)?.name ?? 'the Project')}; open its record">${icon('check', 14)} Kept</button>` : `<button type="button" class="dk-iconbtn" aria-label="Keep this page in the Project">${icon('book', 16)}</button>`) : ''),
    onClick: (el, info) => info.go('16-knowledge', { state: KEPT_URLS.includes(info.tab?.url) ? 'browse' : 'keep' }) });
  // The palette command "Knowledge" lives in threads-knowledge.d.js: one name, one row (OA1).

  // ── 19 · Connect a ChatGPT or Claude Project (slot page; the Library's Sources). Feature "provider". ──
  // This page's own tab shows the glyph of the page on screen: the Sources part of Knowledge (book) or the connect page (thread).
  const tabGlyph = (ctx, glyph) => { const own = ctx.shell.tabs.list().find(t => t.view === ctx.view.id); if (own && own.glyph !== glyph) ctx.shell.tabs.update(own.id, { glyph }); };
  function render19(ctx, m) {
    if (!ctx.ai.on('provider')) { ctx.root.innerHTML = ''; return; }
    if (!ctx.project) { ctx.root.innerHTML = noProjectPage(ctx, 'Connecting a ChatGPT or Claude Project belongs to a Project'); return; }
    const b = bindingOf(ctx), P = projName(ctx), n = b.conversations.length, chosen = b.conversations.filter(c => c.chosen).length;
    // The page template (core/pages.css): one glyph · one h1 · one status line, sections split by space (OA10: no rules).
    const head = (title, glyph = 'thread') => `<header class="dn-page-title">${icon(glyph, 20)}<h1 tabindex="-1">${title}</h1></header>`;
    const page = (inner, cls = '') => `<div class="tk dn-page${cls}" data-f6-region data-ai-feature="provider"><div class="dn-page-body">${inner}</div></div>`;
    let body;
    if (m.step === 'bound' || m.step === 'reference' || m.step === 'error' || m.step === 'deleted' || m.step === 'refresh') {
      const phrase = { bound: `${n} conversations, checked today`, reference: 'link only, not a copy', error: m.signIn ? 'needs sign-in' : 'can’t reach ChatGPT', deleted: 'gone from ChatGPT', refresh: `${n} conversations, checked today` }[m.step];
      const now = { bound: `Now: ${b.files.length} files waiting for your review`, reference: 'Now: link only, not a copy. ChatGPT can’t continue these here; each opens in ChatGPT', error: m.signIn ? 'Now: ChatGPT needs you to sign in. Last checked 12 Oct.' : 'Now: can’t reach ChatGPT. Last checked 12 Oct.', deleted: 'Now: ChatGPT no longer returns this Project. Everything kept here stays.', refresh: `Now: ${b.refreshDiff.added} new conversations and ${b.refreshDiff.changed} renamed since 12 Oct; ${b.refreshDiff.removed} removed` }[m.step];
      const acts = { bound: [{ act: 'refresh', label: 'Check ChatGPT for changes' }, { act: 'unlink', label: 'Unlink' }], reference: [{ act: 'open-ext', label: 'Open in ChatGPT' }, { act: 'unlink', label: 'Unlink' }], error: [{ act: 'retry', label: 'Try again' }, { act: 'open-ext', label: m.signIn ? 'Sign in at ChatGPT' : 'Open in ChatGPT' }, { act: 'unlink', label: 'Unlink' }], deleted: [{ act: 'leave', label: 'Leave as is' }, { act: 'repoint', label: 'Point to another ChatGPT Project…' }, { act: 'archive-link', label: 'Archive the link' }], refresh: [{ act: 'add-new', label: `Add the ${b.refreshDiff.added} new`, primary: true }, { act: 'later', label: 'Not now' }] }[m.step];
      const bindingRow = line({ id: 'binding', title: `ChatGPT Project “${b.name}”`, phrase, open: true }) + sheet(['From ChatGPT, connected 3 Oct by you', now, `Used by: ${chosen} Threads in this Project`, acts.some(a => a.act === 'unlink') ? 'Unlink stops checking ChatGPT. The Threads and files kept here stay.' : ''], acts) + '</li>';
      const convs = m.step === 'refresh' ? b.conversations.slice(-b.refreshDiff.added).map(c => line({ id: c.id, title: c.title, phrase: 'new in ChatGPT' }) + '</li>').join('') : (m.expanded ? b.conversations : b.conversations.slice(0, 6)).map(c => line({ id: c.id, title: c.title, phrase: c.unavailable ? 'can’t reach ChatGPT' : c.alreadyIn ? 'also in Q4 pricing page' : c.chosen ? 'a Thread here' : '' }) + '</li>').join('');
      body = `${group('Sources', 1, bindingRow)}
        ${group(m.step === 'refresh' ? 'New in ChatGPT since 12 Oct' : 'Conversations', m.step === 'refresh' ? b.refreshDiff.added : n, convs, { more: m.step !== 'refresh' && !m.expanded && n > 6 ? { act: 'expand', label: 'More…' } : null })}
        ${m.step === 'refresh' ? `<p class="tk-note">1 renamed in ChatGPT: the name changes here too. 0 removed. Nothing here is removed when ChatGPT removes it.</p>` : ''}`;
      // The Sources section of the one Knowledge page (OA4): same title, same sections, the way back to the rest.
      tabGlyph(ctx, 'book'); // the tab says what the page says: Knowledge, with Knowledge's book (I2)
      ctx.root.innerHTML = page(`${head('Knowledge', 'book')}<p class="dn-page-status">${esc(phrase.charAt(0).toUpperCase() + phrase.slice(1))} · kept in <span data-heft="content">${esc(P)}</span></p>${body}
        <p class="dn-page-actions"><button type="button" class="dk-btn dk-quiet" data-act="all-knowledge">All of Knowledge</button></p>`);
      return;
    }
    // The connect page: three parts on one page, revealed in order.
    const part1 = `<p>A Dunton Project is yours. A ChatGPT Project stays in ChatGPT; connecting keeps links to its conversations here. Nothing is copied yet.</p>
      <label class="tk-field">Paste the Project’s web address, or drop its export file<input class="tk-url" type="url" value="${esc(m.url)}" placeholder="chatgpt.com/g/…"></label>`;
    const part2 = m.step === 'source' || m.step === 'consent' || m.step === 'existing' ? (m.step === 'existing'
      ? `<p role="status">Already connected to <b data-heft="content">${esc(P)}</b>.</p>${buttons({ primary: { label: 'Show it', act: 'show' }, secondary: { label: 'Connect a separate copy to another Project…', act: 'separate' } })}`
      : `<p>ChatGPT Project “<b data-heft="content">${esc(b.name)}</b>” <span data-text="meta">${n} conversations, ${b.files.length} files</span></p>
      <p>Put “<span data-heft="content">${esc(b.name)}</span>”</p>${DuntonKit.radioRows([{ value: 'existing', label: `in ${P}` }, { value: 'new', label: `in a new Project “${b.name}”` }], m.dest, { label: `Put “${b.name}”`, attr: 'data-tk-dest data-choice-set' })}`) : '';
    const part3 = m.step === 'consent' ? `<p>Dunton will keep links to its ${n} conversations, and show you its instructions and ${b.files.length} files before keeping any of them.</p><p>Dunton will not read ChatGPT’s cookies or send anything to ChatGPT.</p>
      ${buttons({ primary: { label: 'Connect', act: 'connect' }, secondary: { label: 'Cancel', act: 'cancel' } })}` : m.step === 'source' ? buttons({ primary: { label: 'Next', act: 'preview' }, secondary: { label: 'Cancel', act: 'cancel' } }) : '';
    tabGlyph(ctx, 'thread');
    ctx.root.innerHTML = page(`${head('Connect a ChatGPT or Claude Project')}${part1}${part2 ? `<section class="dn-page-section">${part2}</section>` : ''}${part3 ? `<section class="dn-page-section">${part3}</section>` : ''}`, ' tk-form');
  }
  Dunton.view({
    id: '19-provider-binding', variant: A, name: 'One line, one sheet', familiar: 'new', slot: 'page',
    states: [
      { id: 'none', label: 'No Binding', needsAI: 'answers' }, { id: 'source', label: 'Source selected, destination undecided', needsAI: 'answers' },
      { id: 'consent', label: 'Preview and consent', needsAI: 'answers' }, { id: 'bound', label: 'Bound / imported', needsAI: 'answers' },
      { id: 'existing', label: 'Existing Binding', needsAI: 'answers' }, { id: 'refresh', label: 'Explicit refresh', needsAI: 'answers' },
      { id: 'reference', label: 'Reference-only / manual', needsAI: 'answers' }, { id: 'error', label: 'Disconnected / error', needsAI: 'answers' },
      { id: 'deleted', label: 'Externally deleted / inaccessible', needsAI: 'answers' },
    ],
    quietState: 'bound', taskState: 'consent', keys: ['Escape'],
    mount(ctx) {
      const m = { step: 'none', url: '', dest: 'existing', signIn: false, expanded: false };
      const draw = () => render19(ctx, m);
      const URL = 'chatgpt.com/g/g-p-halden-kyc-research';
      ctx.root.addEventListener('input', e => { if (e.target.matches('.tk-url')) { m.url = e.target.value; if (m.url.length > 8 && m.step === 'none') { m.step = 'source'; draw(); const u = ctx.root.querySelector('.tk-url'); u.focus(); u.setSelectionRange(m.url.length, m.url.length); } } }, { signal: ctx.signal });
      // The kit's radio rows (one tab stop): the arrow keys move and choose, as every radio group here does.
      ctx.root.addEventListener('keydown', e => {
        const r = e.target.closest?.('[data-tk-dest] [role=radio]'), step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!r || !step) return;
        e.preventDefault(); const all = [...r.parentElement.querySelectorAll('[role=radio]')]; all[(all.indexOf(r) + step + all.length) % all.length].click();
      });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-tk-dest] [role=radio], [data-row], [data-sheet]'); if (!b) return;
        if (b.closest('[data-tk-dest]')) { m.dest = b.dataset.value; draw(); return ctx.root.querySelector('[data-tk-dest] [aria-checked="true"]')?.focus(); }
        if (b.dataset.row || b.dataset.sheet) { const c = bindingOf(ctx).conversations.find(x => x.id === (b.dataset.row ?? b.dataset.sheet)); return ctx.toast(c ? `Opens “${c.title}” as a Thread` : 'Where this came from is open above'); }
        const act = b.dataset.act, P = projName(ctx);
        if (act === 'preview') { m.step = 'consent'; draw(); return focusIn(ctx.root, '[data-act="connect"]'); }
        if (act === 'cancel') { m.step = 'none'; m.url = ''; draw(); return focusIn(ctx.root, '.tk-url'); }
        if (act === 'connect') { m.step = 'bound'; draw(); focusIn(ctx.root, 'h1'); return ctx.toast(`Connected ChatGPT Project “${bindingOf(ctx).name}” to ${P} · ${bindingOf(ctx).conversations.length} conversations linked`, { undo: () => { m.step = 'none'; m.url = ''; draw(); } }); }
        if (act === 'choose-project') return ctx.summon('10-switcher', 'open') || undefined;
      if (act === 'make-project') return ctx.shell.spaces.makeProject() || undefined;
        if (act === 'show') { m.step = 'bound'; return draw(); }
        if (act === 'all-knowledge') return ctx.go('16-knowledge', {});
        if (act === 'separate') return ctx.toast('Choose the other Project; it gets its own preview');
        if (act === 'expand') { m.expanded = true; return draw(); }
        if (act === 'refresh') { m.step = 'refresh'; return draw(); }
        if (act === 'add-new') { m.step = 'bound'; draw(); return ctx.toast(`Added ${bindingOf(ctx).refreshDiff.added} conversations to ${P}`, { undo: () => { m.step = 'refresh'; draw(); } }); }
        if (act === 'later') { m.step = 'bound'; return draw(); }
        if (act === 'unlink') { m.step = 'none'; m.url = ''; draw(); return ctx.toast(`Unlinked “${bindingOf(ctx).name}” · your ${bindingOf(ctx).conversations.filter(c => c.chosen).length} Threads stay`, { undo: () => { m.step = 'bound'; draw(); } }); }
        if (act === 'retry') return ctx.toast(m.signIn ? 'ChatGPT still asks you to sign in' : 'Still can’t reach ChatGPT');
        if (act === 'open-ext') return ctx.toast('Opens ChatGPT in a web tab');
        if (act === 'leave') return ctx.toast('Left as is');
        if (act === 'repoint') { m.step = 'none'; m.url = ''; draw(); return focusIn(ctx.root, '.tk-url'); }
        if (act === 'archive-link') { m.step = 'none'; m.url = ''; draw(); return ctx.toast('Archived the link · everything kept here stays', { undo: () => { m.step = 'deleted'; draw(); } }); }
      }, { signal: ctx.signal });
      return {
        setState(s) {
          m.signIn = false; m.expanded = false; m.dest = 'existing';
          m.step = s; m.url = s === 'none' ? '' : URL;
          draw(); focusIn(ctx.root, s === 'none' ? '.tk-url' : 'h1');
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && (m.step === 'source' || m.step === 'consent')) { m.step = 'none'; m.url = ''; draw(); return true; } return false; },
        unmount() {},
      };
    },
  });
})();
