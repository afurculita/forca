// 07 Command box · B Two pane (Fable), ported to the one prototype.
// Round 1: 07-command/b-two-pane.html. The result list on the left, the exact effect of Enter on the right: a
// finding shows its quote and citation, a proposal its before/after with Accept / Reject / Defer, a View which space
// and Profile it switches to, a Change the full record, an Ask the source set and the Grant. Port changes: the frame
// owns the chrome; no scrim; Tab is never swallowed (⌥1–5 pick a lane, ⌥↓/⌥↑ cycle it, ⌥1–9 toggle a source in Ask);
// keys on the focused row only; Ask exists only with Answers on.
(() => {
  const { esc, icon, kbd, fav, mark, short } = DuntonKit;
  const STATES = [
    { id: 'rest', label: 'At rest · closed' }, { id: 'empty', label: 'Open · nothing typed' }, { id: 'go', label: 'Typing a URL' },
    { id: 'views', label: 'Switch View · hal' }, { id: 'find', label: 'Find · onfido' }, { id: 'change', label: 'Change · preview' },
    { id: 'receipt', label: 'Saved · receipt' }, { id: 'ask', label: 'Ask · handoff', needsAI: 'answers' }, { id: 'none', label: 'Nothing matches' },
    { id: 'down', label: 'Runtime unavailable' }, { id: 'noproject', label: 'No Project · General space' },
  ];
  const PRESET = { empty: ['', null], go: ['onfido.com/pricing', null], views: ['hal', 'views'], find: ['onfido', null], change: ['decide: go with Persona', null],
    receipt: ['decide: go with Persona', null], ask: ['ask which vendor fits the EU residency rule?', null], none: ['zebra crossing', null], down: ['onfido', null], noproject: ['onfido', null] };
  const LANES = ['go', 'views', 'find', 'change', 'ask'];
  const LANE_WORD = { go: 'Go', views: 'Views', find: 'Find', change: 'Change', ask: 'Ask' };
  const KINDS = [{ kind: 'decision', label: 'Decision', how: 'Saves, then prints a receipt' }, { kind: 'note', label: 'Note', how: 'Saves, then prints a receipt' }, { kind: 'memory', label: 'Memory', how: 'Goes to Review: a memory needs a source' }];
  const CHANGE_RE = /^(decide|note|remember)\s*:\s*(.*)$/i;
  const isUrl = q => /^(https?:\/\/|!)/.test(q) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q);
  const STOP = new Set(['the', 'and', 'for', 'with', 'which', 'what', 'fits', 'rule', 'rule?', 'does', 'did', 'about', 'this', 'that', 'from', 'into', 'our']);
  const words = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const hit = (text, q) => { const t = text.toLowerCase(); return words(q).some(w => t.includes(w)); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  Dunton.view({
    id: '07-command', variant: 'b', name: 'Two pane', familiar: 'new',
    slot: 'overlay', states: STATES, quietState: 'rest', taskState: 'find',
    settings: ['search.engine'], keys: ['Escape'],
    mount(ctx) {
      const m = { open: false, q: '', forced: null, lane: 'find', sel: 0, down: false, phase: 'list', scope: {}, kindIdx: 0, kindTouched: false, receipt: null, saving: false };
      const project = () => (ctx.state === 'noproject' ? null : ctx.project);
      const threadsOn = () => ctx.ai.on('threads');
      const engine = () => ctx.settings.labelOf('search.engine', ctx.settings.get('search.engine'));
      const activeTab = () => ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId());
      const spaceOf = id => ctx.data.spaces.find(s => s.id === id);
      const profileOf = sp => ctx.data.profiles.find(p => p.id === sp.profile);
      const lanes = () => { const p = project(); return LANES.filter(l => (l === 'change' ? !!p : l === 'ask' ? !!p && threadsOn() : true)); };

      function detectLane(q) {
        if (!q) return 'find';
        if (project() && CHANGE_RE.test(q)) return 'change';
        if (project() && threadsOn() && /^ask\b/i.test(q)) return 'ask';
        if (isUrl(q)) return 'go';
        return 'find';
      }
      function viewRows(q) {
        const out = [], here = ctx.shell.spaces.current(), cur = activeTab();
        for (const t of ctx.shell.tabs.list()) { if (t.view || t === cur) continue; if (q && !hit(`${t.title} ${t.url}`, q)) continue; out.push({ kind: 'tab', tabId: t.id, title: t.title, site: t.site, url: t.url, meta: t.url, sp: ctx.space, pr: ctx.profile, verb: 'Switch' }); }
        for (const [sid, list] of Object.entries(ctx.data.views)) {
          if (sid === here) continue;
          const sp = spaceOf(sid), pr = sp && profileOf(sp); if (!sp || !pr) continue;
          for (const v of list) { if (q && !hit(`${v.title} ${v.url}`, q)) continue; out.push({ kind: 'tab', sid, title: v.title, site: v.site, url: v.url, meta: `${sp.name} · ${short(pr)}`, sp, pr, verb: pr.id !== ctx.profile.id ? `Switch · ${short(pr)}` : `Switch to ${sp.name}` }); }
        }
        return out;
      }
      function knowledgeRows(q) {
        const p = project(); if (!p) return [];
        const out = ctx.data.knowledge.filter(k => (k.kind !== 'proposal' || ctx.ai.on('runs')) && hit(`${k.title} ${k.meta}`, q)).map(k => ({ kind: 'know', ai: k.kind === 'proposal' ? 'runs' : undefined, k, title: k.title, meta: k.meta, tag: k.kind, verb: k.kind === 'proposal' ? 'Review' : 'Open' }));
        for (const d of ctx.data.downloads) if (d.project === p.id && hit(d.name, q)) out.push({ kind: 'source', d, title: d.name, meta: `PDF · ${d.size} · ${d.when}`, tag: 'source', verb: 'Open' });
        if (threadsOn()) for (const t of ctx.data.threads) if (t.project === p.id && hit(t.title, q)) out.push({ kind: 'thread', t, title: t.title, meta: `Thread · ${t.last}`, tag: 'thread', verb: 'Open', ai: 'threads' });
        return out;
      }
      function webRows(q) {
        if (!q) return [];
        if (q.startsWith('!')) { const [bang, ...rest] = q.slice(1).split(' '); return [{ kind: 'url', title: `${rest.join(' ') || '…'} · !${bang}`, meta: 'A bang is navigation, not a mode', verb: 'Go', url: q }]; }
        if (isUrl(q)) return [{ kind: 'url', title: q.replace(/^https?:\/\//, ''), meta: '', verb: 'Go', url: q }];
        return [{ kind: 'search', title: `Search ${engine()} for “${q}”`, meta: '', verb: 'Search' }];
      }
      const changeOf = q => { const mm = q.match(CHANGE_RE); if (!mm) return null; const typed = { decide: 0, note: 1, remember: 2 }[mm[1].toLowerCase()]; const text = mm[2].trim(); const cur = activeTab();
        return { typed, text, srcs: [...(cur ? [{ label: cur.title, site: cur.site }] : []), ...ctx.data.knowledge.filter(k => k.kind === 'finding' && hit(k.title, text)).map(k => ({ label: k.title }))] }; };
      const askOf = q => { const text = q.replace(/^ask\b[:\s]*/i, '').trim(); const cur = activeTab();
        return { text, srcs: [...(cur ? [{ label: cur.title, site: cur.site, meta: 'this View' }] : []), ...ctx.data.knowledge.filter(k => ['finding', 'note', 'question', 'decision'].includes(k.kind) && hit(k.title, `${text} persona onfido vendor`)).slice(0, 3).map(k => ({ label: k.title, meta: k.meta }))], thread: ctx.data.threads.find(t => t.project === project()?.id) }; };

      // ── draw ──
      let flat = [];
      const row = (r, i, extra = '') => `<div role="option" id="cbb-o${i}" class="cb-row" aria-selected="${i === m.sel}" data-i="${i}" ${r.ai ? `data-ai-feature="${r.ai}"` : ''}>
        <span class="cb-ic">${r.site ? fav(r.site) : icon({ url: 'forward', search: 'search', know: 'book', source: 'book', thread: 'thread', noproject: 'archive', kind: 'check', cand: 'book' }[r.kind] ?? 'right', 15)}</span>
        <span class="cb-text"><span data-heft="content">${esc(r.title)}</span>${r.meta || r.tag ? `<span class="cb-meta" data-text="meta">${r.tag ? `<em class="cb-tag cb-tag-${esc(r.tag)}">${esc(r.tag)}</em>` : ''}<span data-heft="content">${esc(r.meta)}</span></span>` : ''}</span>${extra}</div>`;
      const heading = (name, cnt) => `<div class="cb-head" role="presentation" data-text="meta"><span data-heft="content">${esc(name)}</span>${cnt ? `<span>${esc(cnt)}</span>` : ''}</div>`;
      const foot = () => `<p class="cb-foot" data-text="meta"><span>Search with ${esc(engine())}</span><button type="button" class="dk-link" data-act="engine" aria-label="Change search engine">Change</button></p>`;
      const kv = (k, v) => `<p class="cb-kv"><span>${esc(k)}</span><span>${v}</span></p>`;
      const acts = (...b) => `<p class="cb-acts">${b.join('')}</p>`;
      const btn = (act, label, key, primary) => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}">${esc(label)}${key ? ` ${kbd(key)}` : ''}</button>`;
      const status = (title, text, b = '') => `<div class="cb-status" role="status"><b>${esc(title)}</b><span>${esc(text)}</span>${b}</div>`;

      function listSide(q) {
        const p = project(); const groups = [];
        if (!q && m.lane !== 'views') {
          groups.push(['Back to', viewRows('').filter(r => r.tabId).slice(0, 3)]);
          if (p && threadsOn()) groups.push(['Continue', ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).map(t => ({ kind: 'thread', t, title: t.title, meta: `Thread · ${t.last}`, verb: 'Open', ai: 'threads' }))]);
        } else if (m.lane === 'go') { groups.push(['Go', webRows(q)]); groups.push(['Open Views', viewRows(q).slice(0, 4)]); }
        else if (m.lane === 'views') groups.push(['Open Views', viewRows(q).slice(0, 6)]);
        else {
          if (p) groups.push([p.name, m.down ? [] : knowledgeRows(q).slice(0, 4)]);
          else groups.push(['Project', [{ kind: 'noproject', title: 'No Project in this space', meta: 'Views and the web still work', verb: 'Choose Project' }]]);
          groups.push(['Open Views', viewRows(q).slice(0, 2)]); groups.push(['Web', webRows(q)]);
        }
        flat = []; let html = '';
        if (m.lane === 'find' && p && m.down) html += `<p class="cb-none" role="status">Find is paused: the Runtime is not answering. Views and the web still work.</p>`;
        if (m.lane === 'find' && p && !m.down && q && !knowledgeRows(q).length && !viewRows(q).length) html += `<p class="cb-none" role="status">Nothing in <span data-heft="content">${esc(p.name)}</span> or your open Views matches “${esc(q)}”.</p>`;
        for (const [name, items, cnt] of groups) { if (!items.length) continue; html += heading(name, cnt) + items.map((r, i) => row(r, flat.length + i)).join(''); flat = flat.concat(items); }
        return html;
      }
      function detail(r) {
        const p = project();
        if (!r) return m.down ? status('Runtime unavailable', 'Find and Change are paused. Views, URLs and search still work. Nothing was lost.', acts(btn('retry', 'Retry'))) : `<p class="cb-empty" data-text="meta">Pick a result to see what Enter does.</p>`;
        if (r.kind === 'tab') {
          const cross = r.pr.id !== ctx.profile.id, away = !r.tabId;
          return `<p class="cb-kind" data-text="meta">Open View · <span data-heft="content">${esc(r.sp.name)}</span> · <span data-heft="content">${esc(short(r.pr))}</span></p><h3 class="cb-title">${fav(r.site)} <span data-heft="content">${esc(r.title)}</span></h3><p class="cb-url" data-text="meta" data-heft="content">${esc(r.url)}</p>
            ${kv('Enter', away ? (cross ? `Switches to <span data-heft="content">${esc(r.sp.name)}</span> on the <span data-heft="content">${esc(short(r.pr))}</span> Profile: other sign-ins.` : `Switches this Window to <span data-heft="content">${esc(r.sp.name)}</span>.`) : 'Switches to this View in this Window.')}
            ${acts(btn('close-tab', 'Close View'), btn('act', r.verb, '↵', true))}`;
        }
        if (r.kind === 'url' || r.kind === 'search') return `<p class="cb-kind" data-text="meta">${r.kind === 'url' ? 'Go' : 'Web search'} · <span data-heft="content">${esc(ctx.space.name)}</span> · <span data-heft="content">${esc(short(ctx.profile))}</span></p><h3 class="cb-title">${esc(r.title)}</h3>${kv('Enter', `Opens as a new View here.`)}${acts(btn('act', r.verb, '↵', true))}`;
        if (r.kind === 'noproject') return status('No Project in this space', 'Find reads one Project. This is a General space, so there is nothing to search. Views and the web still work.', acts(btn('act', 'Choose Project', '↵', true)));
        if (r.kind === 'source') return `<p class="cb-kind" data-text="meta">Source · PDF</p><h3 class="cb-title" data-heft="content">${esc(r.title)}</h3><p class="cb-url" data-text="meta" data-heft="content">${esc(r.meta)}</p>${kv('Enter', 'Opens the PDF as a View. No write.')}${acts(btn('act', 'Open', '↵', true))}`;
        if (r.kind === 'thread') return `<p class="cb-kind" data-text="meta">Thread</p><h3 class="cb-title" data-heft="content">${esc(r.title)}</h3>${kv('Enter', 'Opens the Thread tab. Nothing is sent.')}${acts(btn('act', 'Open Thread', '↵', true))}`;
        const k = r.k;
        if (k.kind === 'proposal') return `<div data-ai-feature="runs"><p class="cb-kind cb-review" data-text="meta">Proposal · needs your review</p><h3 class="cb-title">Mark a finding as out of date</h3>
          <div class="cb-diff"><p class="cb-minus"><span>−</span><span data-heft="content">Onfido requires a 12-month minimum contract</span></p><p class="cb-plus"><span>+</span><span>Onfido now lists monthly plans</span></p></div>
          ${acts(btn('reject', 'Reject', '⌥R'), btn('defer', 'Defer', '⌥D'), btn('accept', 'Accept', '⌥A', true))}</div>`;
        return `<p class="cb-kind" data-text="meta">${esc(cap(k.kind))} · <span data-heft="content">${esc(k.meta)}</span></p><h3 class="cb-title" data-heft="content">${esc(k.title)}</h3>
          ${k.kind === 'finding' ? `<blockquote class="cb-quote"><span data-heft="content">${esc(k.title)}</span>.<cite data-text="meta">[S${k.title.startsWith('Persona') ? 1 : 2}] <span data-heft="content">${esc(k.meta.split(' · ')[0])}</span></cite></blockquote>` : ''}
          ${kv('Enter', 'Opens it in Knowledge. No write.')}${acts(btn('act', 'Open', '↵', true))}`;
      }
      function changeSides(q) {
        const p = project(), c = changeOf(q);
        if (!c.text) return ['', `<p class="cb-empty" data-text="meta">Type the change after the colon. The record shows here before anything is written.</p>`];
        if (!m.kindTouched) m.kindIdx = c.typed;
        flat = KINDS.map((k, i) => ({ kind: 'kind', title: k.label, meta: k.how, i }));
        m.sel = m.kindIdx;
        const left = heading('Becomes', '↑↓ to change') + flat.map((r, i) => row(r, i)).join('');
        const K = KINDS[m.kindIdx], direct = K.kind !== 'memory', resolves = K.kind === 'decision' && /persona|onfido/i.test(c.text) ? p.why : null;
        if (m.down) return [left, status('Runtime unavailable', `Your ${K.kind} draft is kept here. Nothing was written. Views, URLs and search still work.`, acts(btn('retry', 'Retry', '↵')))];
        const right = `<p class="cb-kind" data-text="meta">Preview · ${esc(K.label.toLowerCase())} · ${esc(K.how)} · base r41</p>
          <div class="cb-rec"><h3 class="cb-title">${esc(cap(c.text))}</h3><p data-text="meta"><span data-heft="content">${esc(p.name)}</span> · by <span data-heft="content">${esc(ctx.data.person.name)}</span> · <span data-heft="content">${esc(ctx.data.now)}</span></p></div>
          ${kv('Sources', c.srcs.map((s, i) => `<span class="cb-src">${s.site ? fav(s.site) : ''}<span data-heft="content">${esc(s.label)}</span></span>`).join(''))}
          ${resolves ? kv('Resolves', `<s data-heft="content">${esc(resolves)}</s>`) : ''}
          ${acts(btn('edit', 'Keep editing', 'Esc'), btn('save', m.saving ? 'Saving…' : direct ? `Save to ${p.name}` : 'Send to Review', '↵', true))}`;
        return [left, right];
      }
      function askSides(q) {
        const p = project(), a = askOf(q);
        if (!a.text) return ['', `<p class="cb-empty" data-text="meta">Type the question. You choose what leaves this Mac before anything is sent.</p>`];
        if (m.down) return ['', status('Runtime unavailable', 'Ask needs the Runtime to open a Thread. Your question is kept. Nothing was sent.', acts(btn('retry', 'Retry', '↵')))];
        flat = a.srcs.map((s, i) => ({ kind: 'cand', title: s.label, meta: s.meta ?? '', site: s.site, i }));
        const on = a.srcs.filter((_, i) => m.scope[i] !== false).length;
        const left = heading('Leaves this Mac', `${on} of ${a.srcs.length} · ⌥1–${a.srcs.length}`) + flat.map((r, i) => row(r, i, `<span class="cb-tick" data-on="${m.scope[i] !== false}" aria-hidden="true"></span>`)).join('');
        const right = `<p class="cb-kind" data-text="meta">Ask · to a Thread in <span data-heft="content">${esc(p.name)}</span></p>
          <div class="cb-rec"><h3 class="cb-title">${esc(cap(a.text))}</h3></div>
          ${kv('Thread', `${fav(a.thread.provider)} <span data-heft="content">${esc(a.thread.title)}</span> <span data-text="meta">· ${a.thread.messages} messages · ${esc(a.thread.last)}</span>`)}
          ${kv('Grant', `<b>${on} source${on === 1 ? '' : 's'}</b> leave this Mac, once.`)}
          ${acts(btn('ask-new', 'New Thread', '⇧↵'), btn('ask', 'Continue in Thread', '↵', true))}`;
        return [left, right];
      }
      function receiptBody() {
        const r = m.receipt;
        return `<div class="cb-tape" role="status"><span class="cb-saved">saved</span>
          <p class="cb-rline"><b>${esc(r.kind)}</b> · <span data-heft="content">${esc(r.text)}</span> · <span data-heft="content">${esc(r.project)}</span> · r41 → r42</p>
          ${r.resolved ? `<p class="cb-rline">resolved · <span data-heft="content">${esc(r.resolved)}</span></p>` : ''}
          ${acts(btn('undo-save', 'Undo'), btn('knowledge', 'Open in Knowledge', '↵', true))}</div>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        const p = project(), L = lanes();
        if (m.forced && !L.includes(m.forced)) m.forced = null;
        const q = m.q.trim(); m.lane = m.forced ?? detectLane(q);
        const scope = { go: 'opens here', views: 'open Views', find: p ? 'this Project only' : 'Views and the web', change: 'preview, then write', ask: 'nothing sent yet' }[m.lane];
        let left = '', right = '', receipt = '';
        if (m.phase === 'receipt') receipt = receiptBody();
        else if (m.lane === 'change') [left, right] = changeSides(q);
        else if (m.lane === 'ask') [left, right] = askSides(q);
        else { left = listSide(q); right = detail(flat[m.sel]); }
        const had = ctx.root.querySelector('.cb-q'), hadFocus = had && document.activeElement === had, selStart = had?.selectionStart, selEnd = had?.selectionEnd;
        ctx.root.innerHTML = `<div class="cb dk-on-page" role="region" aria-label="Command box" data-lane="${m.lane}">
          <div class="cb-top"><div class="cb-line"><input class="cb-q" type="text" autocomplete="off" spellcheck="false" aria-label="Type a URL, a search, a word from this Project, or decide: / note: / ask" placeholder="${p ? 'URL, search, a word, decide: … or ask …' : 'URL or search'}" value="${esc(m.q)}"></div>
          <p class="cb-bound" data-text="meta"><b class="cb-lane">${LANE_WORD[m.lane]}</b>${L.length > 1 ? kbd('⌥↓') : ''} · ${mark(ctx.profile, 14)}${p ? `<span data-heft="content">${esc(p.name)}</span>` : `<span data-heft="content">${esc(ctx.space.name)}</span> · <span data-heft="content">${esc(short(ctx.profile))}</span>`} · ${esc(scope)}</p></div>
          ${receipt ? `<div class="cb-body cb-body-one">${receipt}</div>` : `<div class="cb-body"><div class="cb-list" role="listbox" aria-label="Results" data-choice-set>${left}</div><div class="cb-detail" aria-live="polite">${right}</div></div>`}
          ${foot()}</div>`;
        const inp = ctx.root.querySelector('.cb-q');
        if (hadFocus || m.wantFocus) { inp.focus({ preventScroll: true }); if (m.wantFocus === 'select') inp.select(); else if (selStart != null) inp.setSelectionRange(selStart, selEnd); m.wantFocus = false; }
      }

      // ── actions ──
      const open = (q, forced, focus) => { m.q = q; m.forced = forced; m.sel = 0; m.phase = 'list'; m.scope = {}; m.kindTouched = false; m.kindIdx = 0; m.open = true; m.saving = false; m.wantFocus = focus; draw(); };
      const close = () => { m.open = false; draw(); if (ctx.summoned) ctx.close(); };
      function act(r) {
        if (!r) return;
        if (r.kind === 'kind') { m.kindTouched = true; m.kindIdx = r.i; return draw(); }
        if (r.kind === 'cand') { m.scope[r.i] = m.scope[r.i] === false; return draw(); }
        if (r.kind === 'tab') { close(); if (r.tabId) return void ctx.shell.tabs.activate(r.tabId); ctx.shell.spaces.activate(r.sid); const t = ctx.shell.tabs.list().find(x => x.title === r.title); if (t) ctx.shell.tabs.activate(t.id); return; }
        if (r.kind === 'url') { close(); return void ctx.shell.tabs.open({ title: r.title, url: r.url, site: null }); }
        if (r.kind === 'search') { close(); return void ctx.shell.tabs.open({ title: `${engine()} · ${m.q.trim()}`, url: `${engine().toLowerCase()}.com/search?q=${encodeURIComponent(m.q.trim())}`, site: null }); }
        if (r.kind === 'noproject') { close(); if (!ctx.summon('10-switcher')) ctx.toast('Choose a Project from the Project switcher'); return; }
        if (r.kind === 'thread') { close(); return ctx.go('06-threads', {}); }
        close(); ctx.go('16-knowledge', {});
      }
      function save() {
        const c = changeOf(m.q.trim()), p = project(); if (!c || !c.text || !p || m.saving) return;
        const K = KINDS[m.kindIdx]; m.saving = true; draw();
        setTimeout(() => { if (!m.open) return; m.saving = false; m.receipt = { kind: K.kind === 'memory' ? 'sent to review' : K.kind, text: cap(c.text), project: p.name, resolved: K.kind === 'decision' && /persona|onfido/i.test(c.text) ? p.why : null }; m.phase = 'receipt'; draw(); }, 420);
      }
      function handoff(how) { const a = askOf(m.q.trim()); if (!a.text || !project()) return; close(); ctx.go(how === 'run' ? '17d-run-review' : '06-threads', {}); }
      function setLane(l) { m.forced = l; m.sel = 0; draw(); }
      function cycle(dir) { const L = lanes(), i = L.indexOf(m.lane); setLane(L[(i + dir + L.length) % L.length]); }
      function dispose(verb) { const r = flat[m.sel]; close(); ctx.toast(`Proposal ${verb}: ${r?.title ?? 'the finding'}`.slice(0, 80), { undo: () => ctx.toast('Proposal is back in Review') }); }

      ctx.root.addEventListener('input', e => { if (!e.target.matches('.cb-q')) return; m.q = e.target.value; m.sel = 0; m.scope = {}; m.forced = null; m.kindTouched = false; if (m.phase === 'receipt') m.phase = 'list'; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!e.target.matches('.cb-q')) return;
        const alt = e.altKey && !e.metaKey && !e.ctrlKey, n = flat.length;
        if (alt && e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); return cycle(1); }
        if (alt && e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); return cycle(-1); }
        if (alt && /^Digit[1-9]$/.test(e.code)) {
          e.preventDefault(); e.stopPropagation(); const d = +e.code.slice(5) - 1;
          if (m.lane === 'ask') { if (d < n) { m.scope[d] = m.scope[d] === false; draw(); } return; }
          return;
        }
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); if (m.lane === 'change') { m.kindTouched = true; m.kindIdx = Math.min(2, m.kindIdx + 1); } else m.sel = (m.sel + 1) % n; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); if (m.lane === 'change') { m.kindTouched = true; m.kindIdx = Math.max(0, m.kindIdx - 1); } else m.sel = (m.sel - 1 + n) % n; draw(); }
        else if (e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation();
          if (m.phase === 'receipt') { close(); return ctx.go('16-knowledge', {}); }
          if (m.down && (m.lane === 'change' || m.lane === 'ask')) { m.down = false; return draw(); }
          if (m.lane === 'change') return save();
          if (m.lane === 'ask') return handoff(e.shiftKey ? 'new' : e.metaKey ? 'run' : 'thread');
          act(flat[m.sel]);
        }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (m.phase === 'receipt') { m.phase = 'list'; m.q = ''; return draw(); } close(); }
        else if (alt && /^Key[ARD]$/.test(e.code) && flat[m.sel]?.k?.kind === 'proposal') { e.preventDefault(); e.stopPropagation(); dispose({ A: 'accepted', R: 'rejected', D: 'deferred' }[e.code[3]]); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const opt = e.target.closest('[role=option]'); if (opt) { const i = +opt.dataset.i; if (m.lane === 'change' || m.lane === 'ask' || m.sel === i) return act(flat[i]); m.sel = i; return draw(); }
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'act') return act(flat[m.sel]);
        if (a === 'close-tab') { const r = flat[m.sel]; if (r?.tabId && ctx.shell.tabs.close(r.tabId)) { m.sel = 0; draw(); } return; }
        if (a === 'save') return save();
        if (a === 'edit') return ctx.root.querySelector('.cb-q')?.focus();
        if (a === 'retry') { m.down = false; return draw(); }
        if (a === 'undo-save') { m.phase = 'list'; m.receipt = null; ctx.toast('Not saved. Your draft is kept.'); return draw(); }
        if (a === 'knowledge') { close(); return ctx.go('16-knowledge', {}); }
        if (a === 'copy') return ctx.toast('Copied with its citation');
        if (a === 'accept') return dispose('accepted');
        if (a === 'reject') return dispose('rejected');
        if (a === 'defer') return dispose('deferred');
        if (a === 'ask') return handoff('thread');
        if (a === 'ask-new') return handoff('new');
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
          const [q, forced] = PRESET[s] ?? ['', null];
          const fromAddress = s === 'empty' && ctx.summoned && document.activeElement === ctx.shell.address.input();
          const tab = activeTab();
          open(fromAddress && tab?.url ? tab.url : q, forced, ctx.summoned ? (fromAddress ? 'select' : true) : false);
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
