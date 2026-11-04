// 07 Command box · C Typed line (Fable), ported to the one prototype.
// Round 1: 07-command/c-typed-line.html. The prefix you type lifts into a token inside the field (decide: → Decision,
// ask → Ask) and a sentence of slot chips under the field shows what was parsed: verb, text, Project, sources, what it
// resolves, where it goes. Port changes: the frame owns the chrome; no scrim; Tab is never swallowed (⌥↓ / ⌥↑ cycle
// the token kind, the destination, or the result kind; ⌫ at the start removes the token; ⌥1–9 toggle a source);
// keys on the focused row only; Ask exists only with Answers on.
(() => {
  const { esc, icon, kbd, fav, mark, short } = DuntonKit;
  const STATES = [
    { id: 'rest', label: 'At rest · closed' }, { id: 'empty', label: 'Open · nothing typed' }, { id: 'go', label: 'Typing a URL' },
    { id: 'views', label: 'Switch View · halden' }, { id: 'find', label: 'Find · onfido' }, { id: 'change', label: 'Change · preview' },
    { id: 'receipt', label: 'Saved · receipt' }, { id: 'ask', label: 'Ask · handoff', needsAI: 'answers' }, { id: 'none', label: 'Nothing matches' },
    { id: 'down', label: 'Runtime unavailable' }, { id: 'noproject', label: 'No Project · General space' },
  ];
  const PRESET = { empty: '', go: 'onfido.com/pricing', views: 'halden', find: 'onfido', change: 'decide: go with Persona', receipt: 'decide: go with Persona',
    ask: 'ask which vendor fits the EU residency rule?', none: 'zebra crossing', down: 'decide: go with Persona', noproject: 'onfido' };
  const PREFIX = /^(decide|note|remember|ask)\s*:?\s+/i;
  const TOKEN_OF = { decide: 'decision', note: 'note', remember: 'memory', ask: 'ask' };
  const CHANGE_KINDS = ['decision', 'note', 'memory'];
  const KIND_LABEL = { decision: 'Decision', note: 'Note', memory: 'Memory', ask: 'Ask' };
  const DESTS = ['Continue Thread', 'New Thread', 'Start a Run'];
  const isUrl = q => /^(https?:\/\/|!)/.test(q) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q);
  const STOP = new Set(['the', 'and', 'for', 'with', 'which', 'what', 'fits', 'rule', 'rule?', 'does', 'did', 'about', 'this', 'that', 'from', 'into', 'our']);
  const words = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const hit = (text, q) => { const t = text.toLowerCase(); return words(q).some(w => t.includes(w)); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  Dunton.view({
    id: '07-command', variant: 'c', name: 'Typed line', familiar: 'new',
    slot: 'overlay', states: STATES, quietState: 'rest', taskState: 'find',
    settings: ['search.engine'], keys: ['Escape'],
    mount(ctx) {
      const m = { open: false, q: '', token: null, dest: 0, kindFilter: 0, sel: 0, down: false, phase: 'list', scope: {}, receipt: null, saving: false };
      const project = () => (ctx.state === 'noproject' ? null : ctx.project);
      const threadsOn = () => ctx.ai.on('threads');
      const engine = () => ctx.settings.labelOf('search.engine', ctx.settings.get('search.engine'));
      const activeTab = () => ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId());
      const spaceOf = id => ctx.data.spaces.find(s => s.id === id);
      const profileOf = sp => ctx.data.profiles.find(p => p.id === sp.profile);
      const lane = () => (m.token === 'ask' ? 'ask' : m.token ? 'change' : !m.q.trim() ? 'empty' : isUrl(m.q.trim()) ? 'go' : 'find');
      // Lift a typed prefix out of the text into the token. Only where the lane exists: a Project for a change, Answers for Ask.
      function lift() {
        if (m.token) return; const mm = m.q.match(PREFIX); if (!mm) return;
        const tok = TOKEN_OF[mm[1].toLowerCase()];
        if (!project() || (tok === 'ask' && !threadsOn())) return;
        m.token = tok; m.q = m.q.slice(mm[0].length); m.dest = 0; m.scope = {};
      }

      function viewRows(q) {
        const out = [], here = ctx.shell.spaces.current(), cur = activeTab();
        for (const t of ctx.shell.tabs.list()) { if (t.view || t === cur) continue; if (q && !hit(`${t.title} ${t.url}`, q)) continue; out.push({ kind: 'tab', fk: 'View', tabId: t.id, title: t.title, site: t.site, meta: t.url, verb: 'Switch' }); }
        for (const [sid, list] of Object.entries(ctx.data.views)) {
          if (sid === here) continue;
          const sp = spaceOf(sid), pr = sp && profileOf(sp); if (!sp || !pr) continue;
          for (const v of list) { if (q && !hit(`${v.title} ${v.url}`, q)) continue; out.push({ kind: 'tab', fk: 'View', sid, title: v.title, site: v.site, meta: `${sp.name} · ${short(pr)}`, verb: pr.id !== ctx.profile.id ? `Switch · ${short(pr)}` : `Switch to ${sp.name}` }); }
        }
        return out;
      }
      function knowledgeRows(q) {
        const p = project(); if (!p || m.down) return [];
        const out = ctx.data.knowledge.filter(k => (k.kind !== 'proposal' || ctx.ai.on('runs')) && hit(`${k.title} ${k.meta}`, q)).map(k => ({ kind: 'know', ai: k.kind === 'proposal' ? 'runs' : undefined, fk: k.kind, k, title: k.title, meta: k.meta, tag: k.kind, verb: k.kind === 'proposal' ? 'Review' : 'Open' }));
        for (const d of ctx.data.downloads) if (d.project === p.id && hit(d.name, q)) out.push({ kind: 'source', fk: 'source', title: d.name, meta: `PDF · ${d.size} · ${d.when}`, tag: 'source', verb: 'Open' });
        if (threadsOn()) for (const t of ctx.data.threads) if (t.project === p.id && hit(t.title, q)) out.push({ kind: 'thread', fk: 'thread', title: t.title, meta: `Thread · ${t.last}`, tag: 'thread', verb: 'Open', ai: 'threads' });
        return out;
      }
      function webRows(q) {
        if (!q) return [];
        if (q.startsWith('!')) { const [bang, ...rest] = q.slice(1).split(' '); return [{ kind: 'url', fk: 'web', title: `${rest.join(' ') || '…'} · !${bang}`, meta: 'A bang is navigation, not a mode', verb: 'Go', url: q }]; }
        if (isUrl(q)) return [{ kind: 'url', fk: 'web', title: q.replace(/^https?:\/\//, ''), meta: '', verb: 'Go', url: q }];
        return [{ kind: 'search', fk: 'web', title: `Search ${engine()} for “${q}”`, meta: '', verb: 'Search' }];
      }
      const changeSrcs = text => { const cur = activeTab(); return [...(cur ? [{ label: cur.title, site: cur.site }] : []), ...ctx.data.knowledge.filter(k => k.kind === 'finding' && hit(k.title, text)).map(k => ({ label: k.title }))]; };
      const askSrcs = text => { const cur = activeTab(); return [...(cur ? [{ label: cur.title, site: cur.site }] : []), ...ctx.data.knowledge.filter(k => ['finding', 'note', 'question', 'decision'].includes(k.kind) && hit(k.title, `${text} persona onfido vendor`)).slice(0, 3).map(k => ({ label: k.title }))]; };

      // ── draw ──
      let flat = [], kinds = ['all'];
      const row = (r, i) => `<div role="option" id="cbc-o${i}" class="cb-row" aria-selected="${i === m.sel}" data-i="${i}" ${r.ai ? `data-ai-feature="${r.ai}"` : ''}>
        <span class="cb-ic">${r.site ? fav(r.site) : icon({ url: 'forward', search: 'search', know: 'book', source: 'book', thread: 'thread', noproject: 'archive' }[r.kind] ?? 'right', 15)}</span>
        <span class="cb-text"><span data-heft="content">${esc(r.title)}</span>${r.meta || r.tag ? `<span class="cb-meta" data-text="meta">${r.tag ? `<em class="cb-tag cb-tag-${esc(r.tag)}">${esc(r.tag)}</em>` : ''}<span data-heft="content">${esc(r.meta)}</span></span>` : ''}</span>
        ${i === m.sel ? `<span class="cb-act" data-text="meta">${esc(r.verb)} ${kbd('↵')}</span>` : ''}</div>`;
      const heading = (name, cnt) => `<div class="cb-head" role="presentation" data-text="meta"><span data-heft="content">${esc(name)}</span>${cnt ? `<span>${esc(cnt)}</span>` : ''}</div>`;
      const slot = (text, cls = '', key = '') => `<span class="cb-slot ${cls}"><span>${text}</span>${key ? kbd(key) : ''}</span>`;
      const foot = () => `<p class="cb-foot" data-text="meta"><span>Search with ${esc(engine())}</span><button type="button" class="dk-link" data-act="engine" aria-label="Change search engine">Change</button></p>`;
      const chips = srcs => srcs.map((s, i) => `<button type="button" class="cb-chip" data-src="${i}" aria-pressed="${m.scope[i] !== false}" aria-label="${esc(s.label)}">${s.site ? fav(s.site) : ''}<span data-heft="content">${esc(s.label)}</span></button>`).join('');
      const status = (title, text, b = '') => `<div class="cb-status" role="status"><b>${esc(title)}</b><span>${esc(text)}</span>${b}</div>`;
      const idChip = () => slot(`${mark(ctx.profile, 12)}<span data-heft="content">${esc(ctx.space.name)}</span> · <span data-heft="content">${esc(short(ctx.profile))}</span>`);
      const projChip = () => { const p = project(); return p ? slot(`in <span data-heft="content">${esc(p.name)}</span>`, 'cb-live') : slot('no Project in this space', 'cb-quiet'); };

      function sentence(q, L) {
        const p = project();
        if (L === 'empty') return `${slot('Type', 'cb-verb')}<span class="cb-arrow">→</span>${projChip()}${idChip()}`;
        if (L === 'go') return `${slot('Go', 'cb-verb')}${slot(`<span class="dn-num">${esc(q.replace(/^https?:\/\//, ''))}</span>`)}<span class="cb-arrow">→</span>${slot('new View')}${idChip()}`;
        if (L === 'find') { const k = kinds[m.kindFilter]; return `${slot('Find', 'cb-verb')}${slot(`“${esc(q)}”`)}${projChip()}${kinds.length > 1 ? `<button type="button" class="cb-slot cb-kind" data-act="kind" aria-label="Result kind: ${esc(k)}"><span>${esc(k === 'all' ? 'all kinds' : k)}</span>${kbd('⌥↓')}</button>` : ''}${idChip()}`; }
        if (L === 'change') { const srcs = changeSrcs(q); const resolves = m.token === 'decision' && /persona|onfido/i.test(q) ? p?.why : null;
          return `<button type="button" class="cb-slot cb-verb cb-z-receipt" data-act="kind" aria-label="Kind: ${esc(KIND_LABEL[m.token])}"><span>${esc(KIND_LABEL[m.token])}</span>${kbd('⌥↓')}</button>${slot(q ? `“${esc(q)}”` : '…')}${projChip()}${q ? slot(`${srcs.length} source${srcs.length === 1 ? '' : 's'}`, '', `⌥1–${srcs.length}`) : ''}${resolves ? slot(`resolves <s data-heft="content">${esc(resolves)}</s>`) : ''}<span class="cb-arrow">→</span>${slot(m.token === 'memory' ? 'Review first' : 'saves, prints a receipt', m.token === 'memory' ? 'cb-z-review' : 'cb-z-receipt')}`; }
        const srcs = askSrcs(q), on = srcs.filter((_, i) => m.scope[i] !== false).length, th = ctx.data.threads.find(t => t.project === p?.id);
        return `${slot('Ask', 'cb-verb cb-z-status')}${slot(q ? `“${esc(q)}”` : '…')}${projChip()}${q ? slot(`${on} of ${srcs.length} sources`, '', `⌥1–${srcs.length}`) : ''}<span class="cb-arrow">→</span><button type="button" class="cb-slot cb-z-status" data-act="dest" aria-label="Where: ${esc(DESTS[m.dest])}"><span>${esc(DESTS[m.dest])}${m.dest === 0 && th ? ` <span data-heft="content">“${esc(th.title)}”</span>` : ''}</span>${kbd('⌥↓')}</button>`;
      }
      function listBody(q, L) {
        const p = project(); let html = ''; flat = [];
        if (L === 'empty') {
          const back = viewRows('').filter(r => r.tabId).slice(0, 3), th = p && threadsOn() ? ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).map(t => ({ kind: 'thread', title: t.title, meta: `Thread · ${t.last}`, verb: 'Open', ai: 'threads' })) : [];
          flat = [...back, ...th]; html = (back.length ? heading('Back to') + back.map((r, i) => row(r, i)).join('') : '') + (th.length ? heading('Continue') + th.map((r, i) => row(r, back.length + i)).join('') : '');
        } else if (L === 'go') {
          const go = webRows(q), views = viewRows(q).slice(0, 4); flat = [...go, ...views];
          html = heading('Go') + go.map((r, i) => row(r, i)).join('') + (views.length ? heading('Open Views') + views.map((r, i) => row(r, go.length + i)).join('') : '');
        } else {
          const know = knowledgeRows(q), views = viewRows(q), go = webRows(q), all = [...know, ...views, ...go];
          kinds = ['all', ...new Set(all.map(r => r.fk))]; m.kindFilter = Math.min(m.kindFilter, kinds.length - 1);
          const sel = kinds[m.kindFilter], f = r => sel === 'all' || r.fk === sel;
          if (p && m.down) html += status('Runtime unavailable', 'Find and Change are paused. Views, URLs and search still work. Nothing was lost.', `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry</button>`);
          if (!p) { const np = [{ kind: 'noproject', fk: 'Project', title: 'No Project in this space', meta: 'Find reads one Project. Views and the web still work', verb: 'Choose Project' }]; html += heading('Project') + np.map((r, i) => row(r, i)).join(''); flat = np; }
          if (p && !m.down && !know.length && !views.length) html += `<p class="cb-none" role="status">Nothing in <span data-heft="content">${esc(p.name)}</span> or your open Views matches “${esc(q)}”.</p>`;
          const kk = know.filter(f).slice(0, 4), vv = views.filter(f).slice(0, 3), gg = go.filter(f);
          if (kk.length) { html += heading(p.name) + kk.map((r, i) => row(r, flat.length + i)).join(''); flat = flat.concat(kk); }
          if (vv.length) { html += heading('Open Views') + vv.map((r, i) => row(r, flat.length + i)).join(''); flat = flat.concat(vv); }
          if (gg.length) { html += heading('Web') + gg.map((r, i) => row(r, flat.length + i)).join(''); flat = flat.concat(gg); }
        }
        return `<div class="cb-list" role="listbox" aria-label="Results" data-choice-set>${html}</div>`;
      }
      function changeBody(q) {
        const p = project(); flat = [];
        if (!q) return `<p class="cb-none" data-text="meta">Type what to ${m.token === 'decision' ? 'decide' : m.token === 'note' ? 'note' : 'remember'}. ⌥↓ changes the kind; ⌫ at the start removes it.</p>`;
        if (m.down) return status('Runtime unavailable', `Your ${m.token} draft is kept here. Nothing was written. Views, URLs and search still work.`, `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry ${kbd('↵')}</button>`);
        const srcs = changeSrcs(q), direct = m.token !== 'memory';
        return `<div class="cb-prev">
          <div class="cb-rec"><p class="cb-title">${esc(cap(q))}</p><p data-text="meta">${esc(KIND_LABEL[m.token])} · <span data-heft="content">${esc(p.name)}</span> · by <span data-heft="content">${esc(ctx.data.person.name)}</span> · <span data-heft="content">${esc(ctx.data.now)}</span> · base r41</p></div>
          <p class="cb-kv"><span>Sources</span><span class="cb-chips">${chips(srcs)}</span></p>
          <p class="cb-kv"><span>Then</span><span>${direct ? 'The Runtime checks Project policy, writes it, and prints a receipt here. Undo stays.' : 'The Runtime checks Project policy and puts it in Review: a memory needs a source you confirm.'}</span></p>
          <p class="cb-acts"><button type="button" class="dk-btn dk-primary" data-act="save" ${m.saving ? 'disabled' : ''}>${m.saving ? 'Saving…' : direct ? `Save to ${esc(p.name)}` : 'Send to Review'} ${kbd('↵')}</button></p></div>`;
      }
      function askBody(q) {
        const p = project(); flat = [];
        if (!q) return `<p class="cb-none" data-text="meta">Type the question. ⌥↓ changes where it goes: Continue Thread, New Thread, Run.</p>`;
        if (m.down) return status('Runtime unavailable', 'Ask needs the Runtime to open a Thread. Your question is kept. Nothing was sent.', `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry ${kbd('↵')}</button>`);
        const srcs = askSrcs(q), on = srcs.filter((_, i) => m.scope[i] !== false).length, th = ctx.data.threads.find(t => t.project === p.id);
        const where = [`${fav(th.provider)} <span data-heft="content">${esc(th.title)}</span> <span data-text="meta">· ${th.messages} messages · ${esc(th.last)}</span>`, `a new Thread in <span data-heft="content">${esc(p.name)}</span>`, 'a bounded Run; the result comes back for review'][m.dest];
        return `<div class="cb-prev" data-ai-feature="threads">
          <div class="cb-rec"><p class="cb-title">${esc(cap(q))}</p></div>
          <p class="cb-kv"><span>Leaves</span><span class="cb-chips">${chips(srcs)}</span></p>
          <p class="cb-kv"><span>Where</span><span>${where}</span></p>
          <p class="cb-kv"><span>Grant</span><span>${on} source${on === 1 ? '' : 's'} leave this Mac, once.</span></p>
          <p class="cb-acts"><button type="button" class="dk-btn dk-primary" data-act="go" ${m.dest === 2 ? 'data-ai-feature="runs"' : ''}>${esc(DESTS[m.dest])} ${kbd('↵')}</button></p></div>`;
      }
      function receiptBody() {
        const r = m.receipt;
        return `<div class="cb-tape" role="status"><span class="cb-saved">saved</span>
          <p class="cb-rline"><b>${esc(r.kind)}</b> · <span data-heft="content">${esc(r.text)}</span> · <span data-heft="content">${esc(r.project)}</span> · r41 → r42</p>
          ${r.resolved ? `<p class="cb-rline">resolved · <span data-heft="content">${esc(r.resolved)}</span></p>` : ''}
          <p class="cb-acts"><button type="button" class="dk-btn dk-quiet" data-act="undo-save">Undo</button><button type="button" class="dk-btn dk-primary" data-act="knowledge">Open in Knowledge ${kbd('↵')}</button></p></div>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        if (m.token && (!project() || (m.token === 'ask' && !threadsOn()))) m.token = null; // the lane left with the Project or with Answers
        const q = m.q.trim(), L = lane(), p = project();
        let body;
        if (m.phase === 'receipt') body = receiptBody();
        else if (L === 'change') body = changeBody(q);
        else if (L === 'ask') body = askBody(q);
        else body = listBody(q, L);
        const had = ctx.root.querySelector('.cb-q'), hadFocus = had && document.activeElement === had, selStart = had?.selectionStart, selEnd = had?.selectionEnd;
        const ph = m.token === 'ask' ? 'Your question' : m.token ? `What to ${m.token === 'decision' ? 'decide' : m.token === 'note' ? 'note' : 'remember'}` : p ? 'URL, search, a word, decide: … or ask …' : 'URL or search';
        ctx.root.innerHTML = `<div class="cb dk-on-page" role="region" aria-label="Command box" data-lane="${L}">
          <div class="cb-line">${m.token ? `<span class="cb-tok" data-kind="${m.token === 'ask' ? 'ask' : 'change'}">${esc(KIND_LABEL[m.token])}</span>` : ''}
            <input class="cb-q" type="text" autocomplete="off" spellcheck="false" aria-label="Type a URL, a search, a word from this Project, or decide: / note: / ask" placeholder="${esc(ph)}" value="${esc(m.q)}"></div>
          <p class="cb-sent" aria-live="polite">${sentence(q, L)}</p>
          ${body}${m.phase === 'receipt' || L === 'change' || L === 'ask' ? '' : foot()}</div>`;
        const inp = ctx.root.querySelector('.cb-q');
        if (hadFocus || m.wantFocus) { inp.focus({ preventScroll: true }); if (m.wantFocus === 'select') inp.select(); else if (selStart != null) inp.setSelectionRange(Math.min(selStart, inp.value.length), Math.min(selEnd, inp.value.length)); m.wantFocus = false; }
      }

      // ── actions ──
      const open = (q, focus) => { m.q = q; m.token = null; m.dest = 0; m.kindFilter = 0; m.sel = 0; m.phase = 'list'; m.scope = {}; m.open = true; m.saving = false; m.wantFocus = focus; lift(); draw(); };
      const close = () => { m.open = false; draw(); if (ctx.summoned) ctx.close(); };
      function act(r) {
        if (!r) return;
        if (r.kind === 'tab') { close(); if (r.tabId) return void ctx.shell.tabs.activate(r.tabId); ctx.shell.spaces.activate(r.sid); const t = ctx.shell.tabs.list().find(x => x.title === r.title); if (t) ctx.shell.tabs.activate(t.id); return; }
        if (r.kind === 'url') { close(); return void ctx.shell.tabs.open({ title: r.title, url: r.url, site: null }); }
        if (r.kind === 'search') { close(); return void ctx.shell.tabs.open({ title: `${engine()} · ${m.q.trim()}`, url: `${engine().toLowerCase()}.com/search?q=${encodeURIComponent(m.q.trim())}`, site: null }); }
        if (r.kind === 'noproject') { close(); if (!ctx.summon('10-switcher')) ctx.toast('Choose a Project from the Project switcher'); return; }
        if (r.kind === 'thread') { close(); return ctx.go('06-threads', {}); }
        close(); ctx.go('16-knowledge', {});
      }
      function save() {
        const q = m.q.trim(), p = project(); if (!q || !p || !m.token || m.token === 'ask' || m.saving) return;
        m.saving = true; draw();
        setTimeout(() => { if (!m.open) return; m.saving = false; m.receipt = { kind: m.token === 'memory' ? 'sent to review' : m.token, text: cap(q), project: p.name, resolved: m.token === 'decision' && /persona|onfido/i.test(q) ? p.why : null }; m.phase = 'receipt'; draw(); }, 420);
      }
      function handoff() { if (!m.q.trim() || !project()) return; close(); ctx.go(m.dest === 2 ? '17d-run-review' : '06-threads', {}); }
      function cycle(dir) {
        const L = lane();
        if (L === 'change') m.token = CHANGE_KINDS[(CHANGE_KINDS.indexOf(m.token) + dir + 3) % 3];
        else if (L === 'ask') { const n = ctx.ai.on('runs') ? 3 : 2; m.dest = (m.dest + dir + n) % n; }
        else if (L === 'find') { m.kindFilter = (m.kindFilter + dir + kinds.length) % kinds.length; m.sel = 0; }
        draw();
      }

      ctx.root.addEventListener('input', e => { if (!e.target.matches('.cb-q')) return; m.q = e.target.value; m.sel = 0; m.scope = {}; if (m.phase === 'receipt') m.phase = 'list'; lift(); draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!e.target.matches('.cb-q')) return;
        const alt = e.altKey && !e.metaKey && !e.ctrlKey, n = flat.length;
        if (alt && e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); return cycle(1); }
        if (alt && e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); return cycle(-1); }
        if (alt && /^Digit[1-9]$/.test(e.code)) { const b = ctx.root.querySelectorAll('.cb-chip')[+e.code.slice(5) - 1]; if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } return; }
        if (e.key === 'Backspace' && m.token && e.target.selectionStart === 0 && e.target.selectionEnd === 0) { e.preventDefault(); m.token = null; return draw(); }
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; draw(); }
        else if (e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation(); const L = lane();
          if (m.phase === 'receipt') { close(); return ctx.go('16-knowledge', {}); }
          if (m.down && (L === 'change' || L === 'ask')) { m.down = false; return draw(); }
          if (L === 'change') return save();
          if (L === 'ask') return handoff();
          act(flat[m.sel]);
        }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (m.phase === 'receipt') { m.phase = 'list'; m.q = ''; m.token = null; return draw(); } close(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const opt = e.target.closest('[role=option]'); if (opt) return act(flat[+opt.dataset.i]);
        const chip = e.target.closest('.cb-chip'); if (chip) { const i = +chip.dataset.src; m.scope[i] = m.scope[i] === false; return draw(); }
        if (e.target.closest('.cb-tok')) { cycle(1); return ctx.root.querySelector('.cb-q')?.focus(); }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'kind' || a === 'dest') { cycle(1); return ctx.root.querySelector('.cb-q')?.focus(); }
        if (a === 'save') return save();
        if (a === 'go') return handoff();
        if (a === 'edit') return ctx.root.querySelector('.cb-q')?.focus();
        if (a === 'retry') { m.down = false; return draw(); }
        if (a === 'undo-save') { m.phase = 'list'; m.receipt = null; ctx.toast('Not saved. Your draft is kept.'); return draw(); }
        if (a === 'knowledge') { close(); return ctx.go('16-knowledge', {}); }
        if (a === 'engine') {
          const v = ctx.settings.get('search.engine');
          ctx.openMenu([{ heading: ctx.settings.explain('search.engine').text }, ...ctx.settings.values('search.engine').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'search.engine' }))],
            { at: b, label: 'Search engine', onPick: it => ctx.settings.set('search.engine', it.value, { toast: `Searches use ${ctx.settings.labelOf('search.engine', it.value)} in ${short(ctx.profile)}` }) });
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('focusout', e => { if (!m.open || !e.relatedTarget || ctx.root.contains(e.relatedTarget) || e.relatedTarget.closest?.('.dk-menu')) return; close(); }, { signal: ctx.signal });
      ctx.settings.on('search.engine', draw);

      return {
        setState(s) {
          if (s === 'noproject') ctx.shell.spaces.activate('studio-general');
          m.down = s === 'down';
          ctx.shell.status({ runtimeProblem: s === 'down' ? 'Runtime not answering' : null });
          if (s === 'rest') { m.open = false; draw(); return; }
          const fromAddress = s === 'empty' && ctx.summoned && document.activeElement === ctx.shell.address.input();
          const tab = activeTab();
          open(fromAddress && tab?.url ? tab.url : (PRESET[s] ?? ''), ctx.summoned ? (fromAddress ? 'select' : true) : false);
          if (s === 'views') { m.kindFilter = Math.max(0, kinds.indexOf('View')); draw(); }
          if (s === 'receipt') { m.receipt = { kind: 'decision', text: 'Go with Persona', project: project()?.name ?? '', resolved: project()?.why ?? null }; m.phase = 'receipt'; draw(); }
          if (s === 'find') { m.sel = 1; draw(); }
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && m.open) { close(); return true; } return false; },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
