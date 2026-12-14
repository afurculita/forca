// 10 Project switcher · B Flip deck (Fable), ported to the one prototype from 10-switcher/b-flip-deck.html.
// A ⌘Tab for Projects: hold ⌥Tab and a glass deck rises over the page, one lane per Profile, card positions fixed.
// The previous Project is preselected: a tap flips back, a hold walks the deck, release switches. A destination line
// above the cards names the space and its Profile before you let go. Below: what you leave keeps its tabs.
// Quantity cut for Heft: cards carry name + attention word only; no verdict footer; one verb.
(() => {
  const { esc, kbd, mark, short, fav } = DuntonKit;
  const ATT = { decision: 'Needs a decision', monitoring: 'Watching', working: 'Run working', result: 'Result ready', quiet: '' };
  const RUNS = new Set(['working', 'result']);
  const recent = [];
  const touch = id => { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); };

  Dunton.view({
    id: '10-switcher', variant: 'b', name: 'Flip deck', familiar: 'new', slot: 'overlay',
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
      const m = { open: false, q: '', sel: 0, pick: null, prof: null, panel: null, down: false, held: false, forgot: false, more: false };
      const spaces = () => ctx.shell.spaces.list();
      const spaceOf = pid => spaces().find(s => s.project === pid);
      const profile = id => data.profiles.find(p => p.id === id);
      const project = id => data.projects.find(p => p.id === id);
      const here = () => ctx.shell.spaces.current();
      const att = p => (RUNS.has(p.attention) && !ctx.ai.on('runs') ? '' : ATT[p.attention]);
      const prevSpace = () => spaces().find(s => s.id === recent.find(id => id !== here()));
      const q = () => m.q.trim().toLowerCase();
      const hit = (p, s) => !q() || (q() === '!' ? !!att(p) : `${p.name} ${s?.name ?? ''} ${s ? profile(s.profile).name : ''}`.toLowerCase().includes(q()));

      // Lanes never reorder; a filter dims cards in place. Projects with no space form their own lane.
      function lanes() {
        const out = data.profiles.map(pf => ({ pf, cards: data.projects.filter(p => !p.archived && spaceOf(p.id)?.profile === pf.id).map(p => ({ kind: 'space', id: p.id, p, s: spaceOf(p.id) })) })).filter(l => l.cards.length);
        if (m.more || q()) out.push({ label: 'No space yet', cards: ghosts().map(p => ({ kind: 'ghost', id: p.id, p })) });
        const arch = data.projects.find(p => p.archived);
        if (arch && !m.forgot && (m.panel === 'archived' || (q() && q() !== '!' && arch.name.toLowerCase().includes(q())))) out.push({ label: 'Archived', cards: [{ kind: 'archived', id: arch.id, p: arch }] });
        return out;
      }
      const ghosts = () => data.projects.filter(p => !p.archived && !spaceOf(p.id));
      const all = () => lanes().flatMap(l => l.cards);
      const live = () => all().filter(c => c.kind === 'archived' || hit(c.p, c.s));

      function dest(c) {
        if (!c) return `<p class="fd-dest"><b>No Project matches “${esc(m.q)}”.</b> Esc clears.</p>`;
        if (c.kind === 'ghost') return `<p class="fd-dest"><b data-heft="content">${esc(c.p.name)}</b> · no space yet. ${m.down ? 'Needs the Runtime for its first space.' : `${kbd('↵')} asks which Profile it lives on.`}</p>`;
        if (c.kind === 'archived') return `<p class="fd-dest"><b data-heft="content">${esc(c.p.name)}</b> · archived 30 Sep. ${kbd('↵')} shows what is kept.</p>`;
        const pr = profile(c.s.profile); const cross = pr.id !== ctx.profile.id;
        return `<div class="fd-dest fd-big" ${cross ? 'data-cross' : ''}>${mark(pr, 30)}<div><h2><span data-heft="content">${esc(c.s.name)}</span> <small>on <b data-heft="content">${esc(short(pr))}</b>${cross ? ` · <span data-heft="content">${esc(pr.account)}</span>` : ''}</small></h2>
          <p>${c.s.id === here() ? 'You are here.' : cross ? `<b>A different window comes forward.</b> You are on ${esc(short(ctx.profile))} now.` : `${kbd(m.held ? 'Release ⌥' : '↵')} Its own window comes forward.`}</p></div></div>`;
      }
      const card = (c, i, selId) => {
        const on = c.kind === 'archived' || hit(c.p, c.s);
        const key = c.kind === 'space' ? (c.s.id === here() ? '<em>here</em>' : c.s.id === prevSpace()?.id ? kbd('⌥Tab') : i < 6 ? kbd('⌃' + (i + 1)) : '') : '';
        const sub = c.kind === 'space' ? (att(c.p) ? `<span ${RUNS.has(c.p.attention) ? 'data-ai-feature="runs"' : ''}>${esc(att(c.p))}</span>` : '') : c.kind === 'ghost' ? '' : '30 Sep';
        return `<div class="fd-card" role="option" id="fd-o${i}" data-i="${i}" aria-selected="${selId === i}" ${on ? '' : 'data-dim'} ${c.kind !== 'space' ? 'data-off' : ''}><span class="fd-nm" data-heft="content">${esc(c.p.name)}</span><span class="fd-sub" data-text="meta">${sub}</span><span class="fd-key" data-text="meta">${key}</span></div>`;
      };
      function panelHTML() {
        if (m.panel === 'first') {
          const p = project(m.pick);
          return `<h2 class="fd-h2"><span data-heft="content">${esc(p.name)}</span> has no space yet</h2><p class="fd-p">Choose the Profile it lives on. Its space uses that Profile's sign-ins and extensions as they are.</p>
            <div class="fd-opts" role="radiogroup" aria-label="Profile for the first space" data-choice-set>${data.profiles.map(pf => `<button type="button" class="fd-opt" role="radio" data-prof="${pf.id}" aria-checked="${m.prof === pf.id}">${mark(pf, 22)}<span><b data-heft="content">${esc(short(pf))}</b><span data-text="meta" data-heft="content">${esc(pf.account)}</span></span></button>`).join('')}</div>
            <p class="fd-acts"><button type="button" class="dk-btn dk-quiet" data-act="back">Back</button><button type="button" class="dk-btn dk-primary" data-act="create" ${m.prof ? '' : 'disabled'}>${m.prof ? `Create space on ${esc(short(profile(m.prof)))}` : 'Choose a Profile'}</button></p>`;
        }
        const p = data.projects.find(x => x.archived);
        return `<h2 class="fd-h2"><span data-heft="content">${esc(p.name)}</span> is archived</h2><p class="fd-p">Archived on 30 Sep. Its notes and decisions are kept and can be read. Its space was closed with it; your other Projects did not change.</p>
          <p class="fd-acts"><button type="button" class="dk-btn dk-quiet" data-act="forget">Remove from the deck</button><button type="button" class="dk-btn dk-quiet" data-act="back">Back</button><button type="button" class="dk-btn dk-primary" data-act="home-arch">Open its Home</button></p>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        const head = `<div class="fd-head">${mark(ctx.profile, 18)}<span class="fd-here">You are on <b data-heft="content">${esc(short(ctx.profile))}</b> · <span data-heft="content">${esc(ctx.space.name)}</span></span>
          ${m.panel ? '' : `<input class="fd-q" type="text" autocomplete="off" spellcheck="false" placeholder="Type to filter" value="${esc(m.q)}" aria-label="Filter Projects" role="combobox" aria-expanded="true" aria-controls="fd-lb" aria-activedescendant="fd-o${m.sel}">`}</div>`;
        const down = m.down ? `<p class="fd-msg" role="status"><b>Runtime not answering</b> · attention as of 15:18 · <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : '';
        let body;
        if (m.panel) body = panelHTML();
        else {
          const list = live(); if (m.sel >= list.length) m.sel = 0; const cur = list[m.sel]; let i = 0;
          const laneHTML = lanes().map(l => `<div class="fd-lane"><div class="fd-lane-h" data-text="meta">${l.pf ? `${mark(l.pf, 18)}<b data-heft="content">${esc(short(l.pf))}</b>` : esc(l.label)}</div><div class="fd-cards">${l.cards.map(c => card(c, all().indexOf(c), cur ? all().indexOf(cur) : -1)).join('')}</div></div>`).join('');
          const n = ctx.shell.tabs.list().length; const run = ctx.ai.on('runs') ? data.runs.find(r => r.state === 'working') : null; const runSp = run && spaceOf(run.project);
          const prev = prevSpace(); const pp = prev?.project ? project(prev.project) : null;
          body = `${dest(cur)}<div class="fd-lanes" id="fd-lb" role="listbox" aria-label="Projects" data-choice-set>${laneHTML}${!m.more && !q() && ghosts().length ? `<div class="fd-lane fd-lane-more"><button type="button" class="dk-btn dk-quiet" data-act="more">${ghosts().length} without a space ›</button></div>` : ''}</div>
            <p class="fd-stay" data-text="meta"><span><b data-heft="content">${esc(ctx.space.name)}</b> keeps its ${n} tabs</span><span class="fd-favs">${ctx.shell.tabs.list().slice(0, 8).map(t => fav(t.site)).join('')}</span>${runSp && runSp.id !== here() ? `<span data-ai-feature="runs">· Run continues</span>` : ''}</p>
            ${prev ? `<p class="fd-verbs"><button type="button" class="dk-btn dk-quiet" data-act="prev">Previous · <span data-heft="content">${esc(pp ? pp.name : prev.name)}</span> ${kbd('⌥Tab')}</button></p>` : ''}`;
        }
        ctx.root.innerHTML = `<div class="fd-deck dk-on-page" role="dialog" aria-label="Switch Project">${head}${down}${body}</div>`;
        const qi = ctx.root.querySelector('.fd-q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
      }
      const open = () => { m.open = true; m.q = ''; m.pick = null; m.prof = null; m.panel = null; m.more = false; m.held = ctx.summonedBy === 'Alt+Tab'; const prev = prevSpace(); const list = live(); m.sel = Math.max(0, list.findIndex(c => c.kind === 'space' && c.s.id === prev?.id)); draw(); };
      const close = () => { m.open = false; m.panel = null; m.held = false; draw(); ctx.close(); };
      function go(sid) {
        const from = ctx.space; const n = ctx.shell.tabs.list().length;
        const r = ctx.shell.spaces.activate(sid); if (!r) return;
        touch(sid); const s = spaces().find(x => x.id === sid); close();
        if (!r.windowChanged) ctx.announce(`Now in ${s.name}`);
        if (from.id !== sid) ctx.toast(`${from.name} keeps its ${n} tabs`, { undo: () => { ctx.shell.spaces.activate(from.id); touch(from.id); } });
      }
      function commit() {
        const c = live()[m.sel]; if (!c) return;
        if (c.kind === 'ghost') { if (m.down) return; m.pick = c.id; m.panel = 'first'; m.held = false; return draw(); }
        if (c.kind === 'archived') { m.panel = 'archived'; m.held = false; return draw(); }
        go(c.s.id);
      }
      function createFirst() { const sid = ctx.shell.spaces.create({ project: m.pick, profile: m.prof }); if (sid) go(sid); }
      ctx.root.addEventListener('input', e => { if (e.target.matches('.fd-q')) { m.q = e.target.value; m.sel = 0; m.held = false; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!m.open) return;
        if (m.panel === 'first') {
          const ids = data.profiles.map(p => p.id); const fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown';
          if (fwd || e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); const i = ids.indexOf(m.prof); m.prof = ids[((i < 0 ? (fwd ? -1 : 0) : i) + (fwd ? 1 : ids.length - 1)) % ids.length]; return draw(); }
          if (e.key === 'Enter' && m.prof && !e.target.matches('button')) { e.preventDefault(); return createFirst(); }
          return;
        }
        if (m.panel) return;
        const n = live().length; const fwd = e.key === 'ArrowRight' || e.key === 'ArrowDown';
        if ((fwd || e.key === 'ArrowLeft' || e.key === 'ArrowUp') && n) { e.preventDefault(); m.sel = (m.sel + (fwd ? 1 : n - 1)) % n; m.held = false; draw(); }
        else if (e.key === 'Enter' && e.target.matches('.fd-q')) { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-prof], .fd-card'); if (!b) return;
        m.held = false;
        if (b.dataset.prof) { m.prof = b.dataset.prof; return draw(); }
        const act = b.dataset.act;
        if (act === 'back') { m.panel = null; m.pick = null; return draw(); }
        if (act === 'more') { m.more = true; return draw(); }
        if (act === 'create') return createFirst();
        if (act === 'retry') { m.down = false; ctx.shell.status({ runtimeProblem: null }); return draw(); }
        if (act === 'prev') { const p = prevSpace(); if (p) go(p.id); return; }
        if (act === 'home-arch') { close(); return ctx.go('03-home', { state: 'archived' }); }
        if (act === 'forget') { m.forgot = true; m.panel = null; m.sel = 0; return draw(); }
        if (b.classList.contains('fd-card')) { const c = all()[+b.dataset.i]; const i = live().indexOf(c); if (i >= 0) { m.sel = i; commit(); } }
      }, { signal: ctx.signal });

      return {
        setState(s) {
          m.down = s === 'runtime-down'; m.forgot = false;
          ctx.shell.status({ runtimeProblem: m.down ? 'Runtime not answering' : null });
          if (s === 'quiet') { m.open = false; return draw(); }
          if (ctx.shell.spaces.current() !== 'studio-halden') { ctx.shell.spaces.activate('studio-halden'); touch('studio-halden'); }
          if (s === 'after-same') { ctx.shell.spaces.activate('studio-runtime'); touch('studio-runtime'); m.open = false; return draw(); }
          if (s === 'after-cross') { ctx.shell.spaces.activate('personal-lisbon'); touch('personal-lisbon'); m.open = false; return draw(); }
          open(); m.held = false;
          if (s === 'filter') { m.q = 'lis'; m.sel = 0; }
          if (s === 'cross') m.sel = Math.max(0, live().findIndex(c => c.id === 'lisbon'));
          if (s === 'first-space') { m.pick = 'talk'; m.panel = 'first'; }
          if (s === 'archived') m.panel = 'archived';
          draw();
        },
        update() { touch(ctx.space.id); if (m.open) draw(); },
        onKey(c) {
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') { if (!m.open) open(); else if (!m.panel && (m.held || c === 'Alt+Shift+Tab')) { const n = live().length; if (n) { m.sel = (m.sel + (c === 'Alt+Tab' ? 1 : n - 1)) % n; draw(); } } else if (!m.held) close(); return true; }
          if (c === 'Escape' && m.open) { if (m.panel) { m.panel = null; m.pick = null; draw(); } else if (m.q) { m.q = ''; m.sel = 0; draw(); } else close(); return true; }
          const d = /^Control\+([1-6])$/.exec(c); if (d && m.open && !m.panel) { const i = +d[1] - 1; if (live()[i]) { m.sel = i; commit(); } return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt' && m.open && m.held) { const cur = live()[m.sel]; if (cur?.kind === 'space') commit(); else m.held = false; return true; } return false; },
        onCancel() { if (m.open && m.held) close(); },
        unmount() {},
      };
    },
  });
})();
