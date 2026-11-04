// 07 Command box · A One field (Fable), ported to the one prototype.
// Round 1: 07-command/a-one-field.html. One input, no mode picker: the first word decides the lane and a lane word
// (Go · Views · Find · Change · Ask) sits beside the input, so Enter is never a surprise. Port changes: the frame owns
// the chrome; no scrim; Tab is never swallowed (⌥↓ / ⌥↑ cycle the lane, ⌥1–9 toggle a source); keys only on the
// focused row; the scope said once; Ask exists only with Answers on.
(() => {
  const { esc, icon, kbd, fav, mark, short } = DuntonKit;
  const STATES = [
    { id: 'rest', label: 'At rest · closed' }, { id: 'empty', label: 'Open · nothing typed' }, { id: 'go', label: 'Typing a URL' },
    { id: 'views', label: 'Switch View · hal' }, { id: 'find', label: 'Find · onfido' }, { id: 'change', label: 'Change · preview' },
    { id: 'receipt', label: 'Saved · receipt' }, { id: 'ask', label: 'Ask · handoff', needsAI: 'answers' }, { id: 'none', label: 'Nothing matches' },
    { id: 'down', label: 'Runtime unavailable' }, { id: 'noproject', label: 'No Project · General space' },
  ];
  const PRESET = { empty: ['', null], go: ['onfido.com/pricing', null], views: ['hal', 'views'], find: ['onfido', null], change: ['decide: go with Persona', null],
    receipt: ['decide: go with Persona', null], ask: ['ask which vendor fits the EU residency rule?', null], none: ['zebra crossing', null], down: ['decide: go with Persona', null], noproject: ['onfido', null] };
  const LANES = ['go', 'views', 'find', 'change', 'ask'];
  const LANE_WORD = { go: 'Go', views: 'Views', find: 'Find', change: 'Change', ask: 'Ask' };
  const CHANGE_RE = /^(decide|note|remember)\s*:\s*(.*)$/i;
  const isUrl = q => /^(https?:\/\/|!)/.test(q) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(q);
  const STOP = new Set(['the', 'and', 'for', 'with', 'which', 'what', 'fits', 'rule', 'rule?', 'does', 'did', 'about', 'this', 'that', 'from', 'into', 'our']);
  const words = q => q.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !STOP.has(w));
  const hit = (text, q) => { const t = text.toLowerCase(); return words(q).some(w => t.includes(w)); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  Dunton.view({
    id: '07-command', variant: 'a', name: 'One field', familiar: 'chrome',
    slot: 'overlay', states: STATES, quietState: 'rest', taskState: 'find',
    settings: ['search.engine'], keys: ['Escape'],
    mount(ctx) {
      const m = { open: false, q: '', forced: null, lane: 'find', sel: 0, down: false, phase: 'list', scope: {}, receipt: null, saving: false };
      const project = () => (ctx.state === 'noproject' ? null : ctx.project);
      const threadsOn = () => ctx.ai.on('threads');
      const engine = () => ctx.settings.labelOf('search.engine', ctx.settings.get('search.engine'));
      const activeTab = () => ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId());
      const spaceOf = id => ctx.data.spaces.find(s => s.id === id);
      const profileOf = sp => ctx.data.profiles.find(p => p.id === sp.profile);

      // ── interpretation: local and deterministic. Typing never reads the Project or calls a model. ──
      function detectLane(q) {
        if (!q) return 'find';
        if (project() && CHANGE_RE.test(q)) return 'change';
        if (project() && threadsOn() && /^ask\b/i.test(q)) return 'ask';
        if (isUrl(q)) return 'go';
        return 'find';
      }
      function viewRows(q) {
        const out = [], here = ctx.shell.spaces.current(), cur = activeTab();
        for (const t of ctx.shell.tabs.list()) { if (t.view || t === cur) continue; if (q && !hit(`${t.title} ${t.url}`, q)) continue; out.push({ kind: 'tab', tabId: t.id, title: t.title, site: t.site, meta: t.url, verb: 'Switch' }); }
        for (const [sid, list] of Object.entries(ctx.data.views)) {
          if (sid === here) continue;
          const sp = spaceOf(sid), pr = sp && profileOf(sp); if (!sp || !pr) continue;
          for (const v of list) { if (q && !hit(`${v.title} ${v.url}`, q)) continue; out.push({ kind: 'tab', sid, title: v.title, site: v.site, meta: `${sp.name} · ${short(pr)}`, verb: pr.id !== ctx.profile.id ? `Switch · ${short(pr)}` : `Switch to ${sp.name}` }); }
        }
        return out;
      }
      function knowledgeRows(q) {
        const p = project(); if (!p) return [];
        const out = ctx.data.knowledge.filter(k => (k.kind !== 'proposal' || ctx.ai.on('runs')) && hit(`${k.title} ${k.meta}`, q)).map(k => ({ kind: 'know', ai: k.kind === 'proposal' ? 'runs' : undefined, k, title: k.title, meta: k.meta, tag: k.kind, verb: k.kind === 'proposal' ? 'Review' : 'Open' }));
        for (const d of ctx.data.downloads) if (d.project === p.id && hit(d.name, q)) out.push({ kind: 'source', title: d.name, meta: `PDF · ${d.size} · ${d.when}`, tag: 'source', verb: 'Open' });
        if (threadsOn()) for (const t of ctx.data.threads) if (t.project === p.id && hit(t.title, q)) out.push({ kind: 'thread', title: t.title, meta: `Thread · ${t.last}`, tag: 'thread', verb: 'Open', ai: 'threads' });
        return out;
      }
      function webRows(q) {
        if (!q) return [];
        if (q.startsWith('!')) { const [bang, ...rest] = q.slice(1).split(' '); return [{ kind: 'url', title: `${rest.join(' ') || '…'} · !${bang}`, meta: 'A bang is navigation, not a mode', verb: 'Go', url: q }]; }
        if (isUrl(q)) return [{ kind: 'url', title: q.replace(/^https?:\/\//, ''), meta: `Opens here, in ${ctx.space.name}`, verb: 'Go', url: q }];
        return [{ kind: 'search', title: `Search ${engine()} for “${q}”`, meta: '', verb: 'Search' }];
      }
      const changeOf = q => { const mm = q.match(CHANGE_RE); if (!mm) return null; const kind = { decide: 'decision', note: 'note', remember: 'memory' }[mm[1].toLowerCase()]; const text = mm[2].trim(); const cur = activeTab();
        const srcs = [...(cur ? [{ label: cur.title, site: cur.site }] : []), ...ctx.data.knowledge.filter(k => k.kind === 'finding' && hit(k.title, text)).map(k => ({ label: k.title }))];
        return { kind, text, srcs, resolves: kind === 'decision' && /persona|onfido/i.test(text) ? project()?.why : null }; };
      const askOf = q => { const text = q.replace(/^ask\b[:\s]*/i, '').trim(); const cur = activeTab();
        const srcs = [...(cur ? [{ label: cur.title, site: cur.site }] : []), ...ctx.data.knowledge.filter(k => ['finding', 'note', 'question', 'decision'].includes(k.kind) && hit(k.title, `${text} persona onfido vendor`)).slice(0, 3).map(k => ({ label: k.title }))];
        return { text, srcs, thread: ctx.data.threads.find(t => t.project === project()?.id) }; };

      // ── draw ──
      let flat = [];
      const row = (r, i) => `<div role="option" id="cba-o${i}" class="cb-row" aria-selected="${i === m.sel}" data-i="${i}" ${r.ai ? `data-ai-feature="${r.ai}"` : ''}>
        <span class="cb-ic">${r.site ? fav(r.site) : icon({ url: 'forward', search: 'search', know: 'book', source: 'book', thread: 'thread', noproject: 'archive' }[r.kind] ?? 'right', 15)}</span>
        <span class="cb-text"><span data-heft="content">${esc(r.title)}</span>${r.meta || r.tag ? `<span class="cb-meta" data-text="meta">${r.tag ? `<em class="cb-tag cb-tag-${esc(r.tag)}">${esc(r.tag)}</em>` : ''}<span data-heft="content">${esc(r.meta)}</span></span>` : ''}</span>
        ${i === m.sel ? `<span class="cb-act" data-text="meta">${esc(r.verb)} ${kbd('↵')}</span>` : ''}</div>`;
      const heading = (name, cnt) => `<div class="cb-head" role="presentation" data-text="meta"><span data-heft="content">${esc(name)}</span>${cnt ? `<span>${esc(cnt)}</span>` : ''}</div>`;
      const foot = () => `<p class="cb-foot" data-text="meta"><span>Search with ${esc(engine())}</span><button type="button" class="dk-link" data-act="engine" aria-label="Change search engine">Change</button></p>`;
      const status = (title, text, acts) => `<div class="cb-status" role="status"><b>${esc(title)}</b><span>${esc(text)}</span>${acts}</div>`;

      function listBody(q) {
        const p = project(); const groups = [];
        if (!q && m.lane !== 'views') {
          groups.push(['Back to', viewRows('').filter(r => r.tabId).slice(0, 3)]);
          if (p && threadsOn()) groups.push(['Continue', ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).map(t => ({ kind: 'thread', title: t.title, meta: `Thread · ${t.last}`, verb: 'Open', ai: 'threads' }))]);
        } else if (m.lane === 'go') { groups.push(['Go', webRows(q)]); groups.push(['Open Views', viewRows(q).slice(0, 4)]); }
        else if (m.lane === 'views') groups.push(['Open Views', viewRows(q).slice(0, 6)]);
        else {
          const views = viewRows(q).slice(0, 3);
          if (p) groups.push([p.name, m.down ? [] : knowledgeRows(q).slice(0, 4)]);
          else groups.push(['Project', [{ kind: 'noproject', title: 'No Project in this space', meta: 'Find reads one Project. Views and the web still work', verb: 'Choose Project' }]]);
          groups.push(['Open Views', views]); groups.push(['Web', webRows(q)]);
        }
        flat = []; let html = '';
        if (m.lane === 'find' && p && m.down) html += status('Runtime unavailable', 'Find and Change are paused. Views, URLs and search still work.', `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry</button>`);
        if (m.lane === 'find' && p && !m.down && q && !knowledgeRows(q).length && !viewRows(q).length) html += `<p class="cb-none" role="status">Nothing in <span data-heft="content">${esc(p.name)}</span> or your open Views matches “${esc(q)}”.</p>`;
        for (const [name, items, cnt] of groups) { if (!items.length) continue; html += heading(name, cnt) + items.map((r, i) => row(r, flat.length + i)).join(''); flat = flat.concat(items); }
        return `<div class="cb-list" role="listbox" aria-label="Results" data-choice-set>${html}</div>${foot()}`;
      }
      function changeBody(q) {
        const p = project(), c = changeOf(q);
        if (!c.text) return `<p class="cb-none" data-text="meta">Type the ${esc(c.kind)} after the colon. You will see the record before anything is written.</p>`;
        if (m.down) return status('Runtime unavailable', `Your ${c.kind} draft is kept here. Nothing was written. Views, URLs and search still work.`, `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry ${kbd('↵')}</button>`);
        const direct = c.kind !== 'memory';
        return `<div class="cb-prev">
          <p class="cb-head" data-text="meta"><span>${esc(cap(c.kind))} · ${direct ? 'saves, then prints a receipt' : 'goes to Review: a memory needs a source'}</span><span>base r41</span></p>
          <p class="cb-title">${esc(cap(c.text))}</p>
          <p class="cb-meta" data-text="meta"><span data-heft="content">${esc(p.name)}</span> · by <span data-heft="content">${esc(ctx.data.person.name)}</span> · <span data-heft="content">${esc(ctx.data.now)}</span></p>
          <p class="cb-kv"><span>Sources</span><span class="cb-chips">${c.srcs.map((s, i) => `<button type="button" class="cb-chip" data-src="${i}" aria-pressed="${m.scope[i] !== false}" aria-label="${esc(s.label)}">${s.site ? fav(s.site) : ''}<span data-heft="content">${esc(s.label)}</span></button>`).join('')}</span></p>
          ${c.resolves ? `<p class="cb-kv"><span>Resolves</span><s data-heft="content">${esc(c.resolves)}</s></p>` : ''}
          <p class="cb-acts"><button type="button" class="dk-btn dk-quiet" data-act="edit">Keep editing ${kbd('Esc')}</button><button type="button" class="dk-btn dk-primary" data-act="save" ${m.saving ? 'disabled' : ''}>${m.saving ? 'Saving…' : direct ? `Save to ${esc(p.name)}` : 'Send to Review'} ${kbd('↵')}</button></p>
        </div>`;
      }
      function askBody(q) {
        const p = project(), a = askOf(q);
        if (!a.text) return `<p class="cb-none" data-text="meta">Type the question. You choose what leaves this Mac before anything is sent.</p>`;
        if (m.down) return status('Runtime unavailable', 'Ask needs the Runtime to open a Thread. Your question is kept. Nothing was sent.', `<button type="button" class="dk-btn dk-quiet" data-act="retry">Retry ${kbd('↵')}</button>`);
        const on = a.srcs.filter((_, i) => m.scope[i] !== false).length;
        return `<div class="cb-prev" data-ai-feature="threads">
          <p class="cb-head" data-text="meta"><span>Ask · hands off to a Thread in <span data-heft="content">${esc(p.name)}</span></span><span>${on} of ${a.srcs.length} sources</span></p>
          <p class="cb-title">${esc(cap(a.text))}</p>
          <p class="cb-kv"><span>Leaves</span><span class="cb-chips">${a.srcs.map((s, i) => `<button type="button" class="cb-chip" data-src="${i}" aria-pressed="${m.scope[i] !== false}" aria-label="${esc(s.label)}">${s.site ? fav(s.site) : ''}<span data-heft="content">${esc(s.label)}</span></button>`).join('')}</span></p>
          <p class="cb-kv"><span>Thread</span><span>${fav(a.thread.provider)} <span data-heft="content">${esc(a.thread.title)}</span> <span data-text="meta">· ${a.thread.messages} messages · ${esc(a.thread.last)}</span></span></p>
          <p class="cb-kv"><span>Grant</span><span>${on} source${on === 1 ? '' : 's'} leave this Mac, once. The answer lands in the Thread tab.</span></p>
          <p class="cb-acts"><button type="button" class="dk-btn dk-quiet" data-act="ask-new">New Thread ${kbd('⇧↵')}</button>${ctx.ai.on('runs') ? `<button type="button" class="dk-btn dk-quiet" data-act="ask-run" data-ai-feature="runs">Start a Run</button>` : ''}<button type="button" class="dk-btn dk-primary" data-act="ask">Continue in Thread ${kbd('↵')}</button></p>
        </div>`;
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
        const p = project(), lanes = LANES.filter(l => (l === 'change' ? !!p : l === 'ask' ? !!p && threadsOn() : true));
        if (m.forced && !lanes.includes(m.forced)) m.forced = null;
        const q = m.q.trim(); m.lane = m.forced ?? detectLane(q);
        const scope = { go: 'opens here', views: 'open Views', find: p ? 'this Project only' : 'Views and the web', change: 'preview, then write', ask: 'nothing sent yet' }[m.lane];
        let body;
        if (m.phase === 'receipt') body = receiptBody();
        else if (m.lane === 'change') body = changeBody(q);
        else if (m.lane === 'ask') body = askBody(q);
        else body = listBody(q);
        const had = ctx.root.querySelector('.cb-q'), hadFocus = had && document.activeElement === had, selStart = had?.selectionStart, selEnd = had?.selectionEnd;
        ctx.root.innerHTML = `<div class="cb dk-on-page" role="region" aria-label="Command box" data-lane="${m.lane}">
          <div class="cb-line"><span class="cb-lane" title="Lane · ⌥↓ next, ⌥↑ previous">${LANE_WORD[m.lane]}</span>${lanes.length > 1 ? `<span class="cb-lanekey" data-text="meta">${kbd('⌥↓')}</span>` : ''}
            <input class="cb-q" type="text" autocomplete="off" spellcheck="false" aria-label="Type a URL, a search, a word from this Project, or decide: / note: / ask" placeholder="${p ? 'URL, search, a word from this Project, decide: … or ask …' : 'URL or search'}" value="${esc(m.q)}"></div>
          <p class="cb-bound" data-text="meta">${p ? `${mark(ctx.profile, 14)}<span data-heft="content">${esc(p.name)}</span> · ${esc(scope)}` : `${mark(ctx.profile, 14)}<span data-heft="content">${esc(ctx.space.name)}</span> · <span data-heft="content">${esc(short(ctx.profile))}</span> · ${esc(scope)}`}</p>
          ${body}</div>`;
        const inp = ctx.root.querySelector('.cb-q');
        if (hadFocus || m.wantFocus) { inp.focus({ preventScroll: true }); if (m.wantFocus === 'select') inp.select(); else if (selStart != null) inp.setSelectionRange(selStart, selEnd); m.wantFocus = false; }
      }

      // ── actions ──
      const open = (q, forced, focus) => { m.q = q; m.forced = forced; m.sel = 0; m.phase = 'list'; m.scope = {}; m.open = true; m.saving = false; m.wantFocus = focus; draw(); };
      const close = () => { m.open = false; draw(); if (ctx.summoned) ctx.close(); };
      function act(r) {
        if (!r) return;
        if (r.kind === 'tab') { close(); if (r.tabId) return void ctx.shell.tabs.activate(r.tabId); ctx.shell.spaces.activate(r.sid); const t = ctx.shell.tabs.list().find(x => x.title === r.title); if (t) ctx.shell.tabs.activate(t.id); return; }
        if (r.kind === 'url') { close(); return void ctx.shell.tabs.open({ title: r.title, url: r.url, site: null }); }
        if (r.kind === 'search') { close(); return void ctx.shell.tabs.open({ title: `${engine()} · ${m.q.trim()}`, url: `${engine().toLowerCase()}.com/search?q=${encodeURIComponent(m.q.trim())}`, site: null }); }
        if (r.kind === 'noproject') { close(); if (!ctx.summon('10-switcher')) ctx.toast('Choose a Project from the Project switcher'); return; }
        if (r.kind === 'know' && r.k.kind === 'proposal') { close(); return ctx.go('16-knowledge', {}); }
        if (r.kind === 'thread') { close(); return ctx.go('06-threads', {}); }
        close(); ctx.go('16-knowledge', {});
      }
      function save() {
        const c = changeOf(m.q.trim()), p = project(); if (!c || !c.text || !p || m.saving) return;
        m.saving = true; draw();
        setTimeout(() => { if (!m.open) return; m.saving = false; m.receipt = { kind: c.kind === 'memory' ? 'sent to review' : c.kind, text: cap(c.text), project: p.name, resolved: c.resolves }; m.phase = 'receipt'; draw(); }, 420);
      }
      function handoff(how) {
        const a = askOf(m.q.trim()); if (!a.text || !project()) return;
        close(); ctx.go(how === 'run' ? '17d-run-review' : '06-threads', {});
      }
      function cycle(dir) { const p = project(), lanes = LANES.filter(l => (l === 'change' ? !!p : l === 'ask' ? !!p && threadsOn() : true)); const i = lanes.indexOf(m.lane); m.forced = lanes[(i + dir + lanes.length) % lanes.length]; m.sel = 0; draw(); }

      ctx.root.addEventListener('input', e => { if (!e.target.matches('.cb-q')) return; m.q = e.target.value; m.sel = 0; m.scope = {}; m.forced = null; if (m.phase === 'receipt') m.phase = 'list'; draw(); }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!e.target.matches('.cb-q')) return;
        const alt = e.altKey && !e.metaKey && !e.ctrlKey, n = flat.length;
        if (alt && e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); return cycle(1); }
        if (alt && e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); return cycle(-1); }
        if (alt && /^Digit[1-9]$/.test(e.code)) { const b = ctx.root.querySelectorAll('.cb-chip')[+e.code.slice(5) - 1]; if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } return; }
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; draw(); }
        else if (e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation();
          if (m.phase === 'receipt') { close(); return ctx.go('16-knowledge', {}); }
          if (m.down && (m.lane === 'change' || m.lane === 'ask')) { m.down = false; return draw(); }
          if (m.lane === 'change') return save();
          if (m.lane === 'ask') return handoff(e.shiftKey ? 'new' : e.metaKey ? 'run' : 'thread');
          act(flat[m.sel]);
        }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (m.phase === 'receipt') { m.phase = 'list'; m.q = ''; return draw(); } close(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const opt = e.target.closest('[role=option]'); if (opt) return act(flat[+opt.dataset.i]);
        const chip = e.target.closest('.cb-chip'); if (chip) { const i = +chip.dataset.src; m.scope[i] = m.scope[i] === false; return draw(); }
        if (e.target.closest('.cb-lane')) return cycle(1);
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act;
        if (a === 'save') return save();
        if (a === 'edit') return ctx.root.querySelector('.cb-q')?.focus();
        if (a === 'retry') { m.down = false; return draw(); }
        if (a === 'undo-save') { m.phase = 'list'; m.receipt = null; ctx.toast('Not saved. Your draft is kept.'); return draw(); }
        if (a === 'knowledge') { close(); return ctx.go('16-knowledge', {}); }
        if (a === 'ask') return handoff('thread');
        if (a === 'ask-new') return handoff('new');
        if (a === 'ask-run') return handoff('run');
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
