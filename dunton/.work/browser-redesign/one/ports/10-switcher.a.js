// 10 Project switcher · A Map rail (Fable), ported to the one prototype from 10-switcher/a-map-rail.html.
// The rail drops over the page's left edge (the frame owns the sidebar now): every Project under its Profile, in a
// fixed order that never reorders. ⌥Tab tap = previous Project; hold = walk the map; release = switch. Typing filters.
// Quantity cut for Heft: attention is a word only when a Project needs you; one destination line; one verb.
(() => {
  const { esc, kbd, mark, short } = DuntonKit;
  const ATT = { decision: 'Needs a decision', monitoring: 'Watching', working: 'Run working', result: 'Result ready', quiet: '' };
  const RUNS = new Set(['working', 'result']);
  const recent = [];
  const touch = id => { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); };

  Dunton.view({
    id: '10-switcher', variant: 'a', name: 'Map rail', familiar: 'new', slot: 'overlay',
    states: [
      { id: 'quiet', label: 'Quiet · closed' }, { id: 'open', label: 'Open · previous preselected, same Profile' },
      { id: 'filter', label: 'Typing “lis”' }, { id: 'cross', label: 'Selection crosses to Personal' },
      { id: 'after-same', label: 'After KYC flow → Sync engine' }, { id: 'after-cross', label: 'After KYC flow → House hunt' },
      { id: 'first-space', label: 'First space · choose a Profile' }, { id: 'archived', label: 'Archived Project' },
      { id: 'runtime-down', label: 'Runtime unavailable' },
    ],
    quietState: 'quiet', taskState: 'open',
    summonKeys: ['Alt+Tab'], summonState: 'open',
    keys: ['Alt+Tab', 'Alt+Shift+Tab', 'Escape', 'Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5', 'Control+6'],
    keyUps: ['Alt'],
    mount(ctx) {
      const { data } = ctx;
      if (!recent.length) touch('studio-runtime');
      touch(ctx.space.id);
      const m = { open: false, q: '', sel: 0, pick: null, prof: null, arch: false, down: false, held: false, forgot: false, more: false };
      const spaces = () => ctx.shell.spaces.list();
      const spaceOf = pid => spaces().find(s => s.project === pid);
      const profile = id => data.profiles.find(p => p.id === id);
      const project = id => data.projects.find(p => p.id === id);
      const att = p => (RUNS.has(p.attention) && !ctx.ai.on('runs') ? '' : ATT[p.attention]);
      const attHTML = p => (att(p) ? `<span class="mr-att" data-text="meta" ${RUNS.has(p.attention) ? 'data-ai-feature="runs"' : ''}>${esc(att(p))}</span>` : '');
      const prevSpace = () => spaces().find(s => s.id === recent.find(id => id !== ctx.shell.spaces.current()));

      // The map: one lane per Profile with its Project spaces, then Projects with no space yet, then (when typed for) the archived one.
      function lanes() {
        const q = m.q.trim().toLowerCase();
        const hit = (p, s) => !q || (q === '!' ? !!att(p) : `${p.name} ${s?.name ?? ''} ${s ? profile(s.profile).name : ''}`.toLowerCase().includes(q));
        const out = data.profiles.map(pf => ({ pf, items: data.projects.filter(p => !p.archived && spaceOf(p.id)?.profile === pf.id).map(p => ({ kind: 'space', id: p.id, p, s: spaceOf(p.id) })).filter(i => hit(i.p, i.s)) }));
        if (m.more || q) out.push({ label: 'No space yet', items: ghosts().map(p => ({ kind: 'ghost', id: p.id, p })).filter(i => hit(i.p)) });
        const arch = data.projects.find(p => p.archived);
        if (arch && !m.forgot && (m.arch || (q && q !== '!' && arch.name.toLowerCase().includes(q)))) out.push({ label: 'Archived', items: [{ kind: 'archived', id: arch.id, p: arch }] });
        return out.filter(l => l.items.length);
      }
      const ghosts = () => data.projects.filter(p => !p.archived && !spaceOf(p.id));
      const flat = () => lanes().flatMap(l => l.items);
      const here = () => ctx.shell.spaces.current();

      function destLine(it) {
        if (!it) return `No Project matches “${esc(m.q)}”. Esc clears.`;
        if (it.kind === 'ghost') return m.down ? 'Needs the Runtime to get its first space.' : `<b>No space yet.</b> ${kbd('↵')} asks which Profile it lives on.`;
        if (it.kind === 'archived') return `Archived on 30 Sep. ${kbd('↵')} shows what is kept.`;
        const pr = profile(it.s.profile);
        if (it.s.id === here()) return 'You are here.';
        if (pr.id === ctx.profile.id) return `${kbd(m.held ? 'Release ⌥' : '↵')} Its own window comes forward, on <b>${esc(short(pr))}</b>.`;
        return `<span class="mr-door">${mark(ctx.profile, 18)}→${mark(pr, 18)}</span> A different window comes forward, on <b>${esc(short(pr))}</b> · <span data-heft="content">${esc(pr.account)}</span>. You are on ${esc(short(ctx.profile))} now.`;
      }
      const row = (it, i, selId) => {
        const where = it.kind === 'space' ? `<span data-heft="content">${esc(it.s.name)}</span>` : it.kind === 'ghost' ? '' : '<span data-text="meta">30 Sep</span>';
        const key = it.kind === 'space' ? (it.s.id === here() ? '<em>here</em>' : it.s.id === prevSpace()?.id ? kbd('⌥Tab') : i < 6 ? kbd('⌃' + (i + 1)) : '') : '';
        return `<div class="mr-row" role="option" id="mr-o${i}" data-i="${i}" aria-selected="${selId === i}" ${it.kind === 'archived' ? 'data-off' : ''}>
          <span class="mr-nm" data-heft="content">${esc(it.p.name)}</span><span class="mr-key" data-text="meta">${key}</span>
          <span class="mr-sub" data-text="meta">${where}${where && att(it.p) ? ' · ' : ''}${attHTML(it.p)}</span></div>`;
      };
      function body() {
        if (m.pick) {
          const p = project(m.pick);
          return `<div class="mr-head"><button type="button" class="dk-btn dk-quiet" data-act="back">‹ Back</button></div>
            <h2 class="mr-h2"><span data-heft="content">${esc(p.name)}</span> has no space yet</h2>
            <p class="mr-p">Choose the Profile it lives on. Its space uses that Profile's sign-ins and extensions as they are.</p>
            <div class="mr-opts" role="radiogroup" aria-label="Profile for the first space" data-choice-set>${data.profiles.map(pf => `<button type="button" class="mr-opt" role="radio" data-prof="${pf.id}" aria-checked="${m.prof === pf.id}">${mark(pf, 22)}<span><b data-heft="content">${esc(short(pf))}</b><span data-text="meta" data-heft="content">${esc(pf.account)}</span></span></button>`).join('')}</div>
            <p class="mr-acts"><button type="button" class="dk-btn dk-primary" data-act="create" ${m.prof ? '' : 'disabled'}>${m.prof ? `Create space on ${esc(short(profile(m.prof)))}` : 'Choose a Profile'}</button></p>`;
        }
        if (m.arch && m.archOpen) {
          const p = data.projects.find(x => x.archived);
          return `<div class="mr-head"><button type="button" class="dk-btn dk-quiet" data-act="back">‹ Back</button></div>
            <h2 class="mr-h2"><span data-heft="content">${esc(p.name)}</span> is archived</h2>
            <p class="mr-p">Archived on 30 Sep. Its notes and decisions are kept and can be read. Its space was closed with it; your other Projects did not change.</p>
            <p class="mr-acts"><button type="button" class="dk-btn dk-quiet" data-act="forget">Remove from the map</button><button type="button" class="dk-btn dk-primary" data-act="home-arch">Open its Home</button></p>`;
        }
        const list = flat(); if (m.sel >= list.length) m.sel = 0;
        let i = 0;
        const laneHTML = lanes().map(l => `<div class="mr-lane" data-text="meta">${l.pf ? `${mark(l.pf, 18)}<b data-heft="content">${esc(short(l.pf))}</b>` : esc(l.label)}</div>${l.items.map(it => row(it, i++, m.sel)).join('')}`).join('');
        const prev = prevSpace(); const pp = prev?.project ? project(prev.project) : null;
        return `<div class="mr-head">${mark(ctx.profile, 18)}<span class="mr-here">You are on <b data-heft="content">${esc(short(ctx.profile))}</b> · <span data-heft="content">${esc(ctx.space.name)}</span></span></div>
          <input class="mr-q" type="text" autocomplete="off" spellcheck="false" placeholder="Type to filter" value="${esc(m.q)}" aria-label="Filter Projects" role="combobox" aria-expanded="true" aria-controls="mr-lb" aria-activedescendant="mr-o${m.sel}">
          ${m.down ? `<p class="mr-msg" role="status"><b>Runtime not answering</b> · attention as of 15:18 · <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : ''}
          <div class="mr-list" id="mr-lb" role="listbox" aria-label="Projects" data-choice-set>${laneHTML}</div>
          ${!m.more && !m.q.trim() && ghosts().length ? `<button type="button" class="dk-btn dk-quiet mr-more" data-act="more">${ghosts().length} without a space ›</button>` : ''}
          <p class="mr-dest">${destLine(list[m.sel])}</p>
          ${prev ? `<button type="button" class="dk-btn dk-quiet mr-prev" data-act="prev">Previous · <span data-heft="content">${esc(pp ? pp.name : prev.name)}</span> ${kbd('⌥Tab')}</button>` : ''}`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        ctx.root.innerHTML = `<div class="mr-rail" role="dialog" aria-label="Switch Project">${body()}</div>`;
        const q = ctx.root.querySelector('.mr-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
        ctx.root.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      }
      const open = () => { m.open = true; m.q = ''; m.pick = null; m.prof = null; m.archOpen = false; m.more = false; m.held = ctx.summonedBy === 'Alt+Tab'; const list = flat(); const prev = prevSpace(); m.sel = Math.max(0, list.findIndex(it => it.kind === 'space' && it.s.id === prev?.id)); draw(); };
      const close = () => { m.open = false; m.pick = null; m.archOpen = false; m.held = false; draw(); ctx.close(); };
      function go(sid) {
        const from = ctx.space; const n = ctx.shell.tabs.list().length;
        const r = ctx.shell.spaces.activate(sid); if (!r) return;
        touch(sid); const s = spaces().find(x => x.id === sid); close();
        if (!r.windowChanged) ctx.announce(`Now in ${s.name}`);
        if (from.id !== sid) ctx.toast(`${from.name} keeps its ${n} tabs`, { undo: () => { ctx.shell.spaces.activate(from.id); touch(from.id); } });
      }
      function commit() {
        const it = flat()[m.sel]; if (!it) return;
        if (it.kind === 'ghost') { if (m.down) return; m.pick = it.id; m.held = false; return draw(); }
        if (it.kind === 'archived') { m.arch = true; m.archOpen = true; m.held = false; return draw(); }
        go(it.s.id);
      }
      ctx.root.addEventListener('input', e => { if (e.target.matches('.mr-q')) { m.q = e.target.value; m.sel = 0; m.held = false; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!m.open) return;
        if (m.pick) {
          const ids = data.profiles.map(p => p.id);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const i = ids.indexOf(m.prof); m.prof = ids[((i < 0 ? (e.key === 'ArrowDown' ? -1 : 0) : i) + (e.key === 'ArrowDown' ? 1 : ids.length - 1)) % ids.length]; return draw(); }
          if (e.key === 'Enter' && m.prof && !e.target.matches('button')) { e.preventDefault(); return createFirst(); }
          return;
        }
        const n = flat().length;
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; m.held = false; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; m.held = false; draw(); }
        else if (e.key === 'Enter' && e.target.matches('.mr-q')) { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      function createFirst() { const sid = ctx.shell.spaces.create({ project: m.pick, profile: m.prof }); if (sid) go(sid); }
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-prof], .mr-row'); if (!b) return;
        m.held = false;
        if (b.dataset.prof) { m.prof = b.dataset.prof; return draw(); }
        const act = b.dataset.act;
        if (act === 'back') { m.pick = null; m.archOpen = false; return draw(); }
        if (act === 'more') { m.more = true; return draw(); }
        if (act === 'create') return createFirst();
        if (act === 'retry') { m.down = false; ctx.shell.status({ runtimeProblem: null }); return draw(); }
        if (act === 'prev') { const p = prevSpace(); if (p) go(p.id); return; }
        if (act === 'home-arch') { close(); return ctx.go('03-home', { state: 'archived' }); }
        if (act === 'forget') { m.forgot = true; m.arch = false; m.archOpen = false; m.sel = 0; return draw(); }
        if (b.classList.contains('mr-row')) { m.sel = +b.dataset.i; commit(); }
      }, { signal: ctx.signal });

      return {
        setState(s) {
          m.down = s === 'runtime-down'; m.forgot = false; m.arch = false;
          ctx.shell.status({ runtimeProblem: m.down ? 'Runtime not answering' : null });
          if (s === 'quiet') { m.open = false; return draw(); }
          if (ctx.shell.spaces.current() !== 'studio-halden') { ctx.shell.spaces.activate('studio-halden'); touch('studio-halden'); }
          if (s === 'after-same') { ctx.shell.spaces.activate('studio-runtime'); touch('studio-runtime'); m.open = false; return draw(); }
          if (s === 'after-cross') { ctx.shell.spaces.activate('personal-lisbon'); touch('personal-lisbon'); m.open = false; return draw(); }
          open(); m.held = false;
          if (s === 'filter') { m.q = 'lis'; m.sel = 0; }
          if (s === 'cross') m.sel = Math.max(0, flat().findIndex(it => it.id === 'lisbon'));
          if (s === 'first-space') { m.pick = 'talk'; }
          if (s === 'archived') { m.arch = true; m.archOpen = true; }
          draw();
        },
        update() { touch(ctx.space.id); if (m.open) draw(); },
        onKey(c) {
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') { if (!m.open) open(); else if (m.held || c === 'Alt+Shift+Tab') { const n = flat().length; if (n) { m.sel = (m.sel + (c === 'Alt+Tab' ? 1 : n - 1)) % n; draw(); } } else close(); return true; }
          if (c === 'Escape' && m.open) { if (m.pick || m.archOpen) { m.pick = null; m.archOpen = false; draw(); } else if (m.q) { m.q = ''; m.sel = 0; draw(); } else close(); return true; }
          const d = /^Control\+([1-6])$/.exec(c); if (d && m.open && !m.pick) { const it = flat()[+d[1] - 1]; if (it) { m.sel = +d[1] - 1; commit(); } return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt' && m.open && m.held) { const it = flat()[m.sel]; if (it?.kind === 'space') commit(); else m.held = false; return true; } return false; },
        onCancel() { if (m.open && m.held) close(); },
        unmount() {},
      };
    },
  });
})();
