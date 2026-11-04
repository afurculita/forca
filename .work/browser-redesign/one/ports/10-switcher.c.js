// 10 Project switcher · C Go palette (Fable), ported to the one prototype from 10-switcher/c-go-palette.html.
// The summoned palette in a "Go" mode: a most-recent-first list on the left, and on the right a preview of the
// destination that is itself the identity surface (Profile mark + name + account, the shift line when crossing
// Profiles, the tabs that come back, one confirm verb that names the space). First-space Profile choice and the
// archived explanation live in the same pane. ⌥Tab tap = previous; hold walks the list; release switches.
// Quantity cut for Heft: one list (Recent) plus one verb; preview facts down to one line; no verdict footer.
(() => {
  const { esc, kbd, mark, short, fav } = DuntonKit;
  const ATT = { decision: 'Needs a decision', monitoring: 'Watching', working: 'Run working', result: 'Result ready', quiet: '' };
  const RUNS = new Set(['working', 'result']);
  const recent = [];
  const touch = id => { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); };

  Dunton.view({
    id: '10-switcher', variant: 'c', name: 'Go palette', familiar: 'arc', slot: 'overlay',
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
      const m = { open: false, q: '', sel: 0, prof: null, down: false, held: false, forgot: false, more: false };
      const spaces = () => ctx.shell.spaces.list();
      const spaceOf = pid => spaces().find(s => s.project === pid);
      const profile = id => data.profiles.find(p => p.id === id);
      const project = id => data.projects.find(p => p.id === id);
      const here = () => ctx.shell.spaces.current();
      const att = p => (RUNS.has(p.attention) && !ctx.ai.on('runs') ? '' : ATT[p.attention]);
      const runsAttr = p => (RUNS.has(p.attention) ? 'data-ai-feature="runs"' : '');
      const prevSpace = () => spaces().find(s => s.id === recent.find(id => id !== here()));
      const q = () => m.q.trim().toLowerCase();

      // Recent: Projects most-recent-first (spaces by recency, then Projects with no space), the archived one only when typed for.
      function entries() {
        const withSpace = data.projects.filter(p => !p.archived && spaceOf(p.id)).map(p => ({ kind: 'space', id: p.id, p, s: spaceOf(p.id) }));
        const rank = e => { const i = recent.indexOf(e.s.id); return i < 0 ? 100 : i; };
        withSpace.sort((a, b) => rank(a) - rank(b));
        const ghosts = data.projects.filter(p => !p.archived && !spaceOf(p.id)).map(p => ({ kind: 'ghost', id: p.id, p }));
        const list = m.more || q() ? [...withSpace, ...ghosts] : [...withSpace, ...(ghosts.length ? [{ kind: 'more', id: 'more', n: ghosts.length }] : [])];
        const arch = data.projects.find(p => p.archived);
        if (arch && !m.forgot && (m.arch || (q() && q() !== '!' && arch.name.toLowerCase().includes(q())))) list.push({ kind: 'archived', id: arch.id, p: arch });
        const hit = e => e.kind === 'more' || !q() || (q() === '!' ? !!att(e.p) : `${e.p.name} ${e.s?.name ?? ''} ${e.s ? profile(e.s.profile).name : ''}`.toLowerCase().includes(q()) || e.kind === 'archived');
        const out = list.filter(hit);
        const prev = prevSpace(); if (prev) out.push({ kind: 'verb', id: 'prev', s: prev, p: prev.project ? project(prev.project) : null });
        return q() && q() !== '!' ? out.filter(e => e.kind !== 'verb') : out;
      }
      const row = (e, i, sel) => {
        if (e.kind === 'more') return `<div class="gp-row" role="option" id="gp-o${i}" data-i="${i}" aria-selected="${sel === i}"><span class="gp-nm">${e.n} without a space ›</span></div>`;
        if (e.kind === 'verb') return `<div class="gp-row" role="option" id="gp-o${i}" data-i="${i}" aria-selected="${sel === i}"><span class="gp-nm">Previous · <span data-heft="content">${esc(e.p ? e.p.name : e.s.name)}</span></span><span class="gp-key" data-text="meta">${kbd('⌥Tab')}</span></div>`;
        const where = e.kind === 'space' ? `${mark(e.s.profile, 14)}<span data-heft="content">${esc(short(profile(e.s.profile)))}</span> · <span data-heft="content">${esc(e.s.name)}</span>` : e.kind === 'ghost' ? 'No space yet' : 'Archived 30 Sep';
        const key = e.kind === 'space' ? (e.s.id === here() ? '<em>here</em>' : i < 6 ? kbd('⌃' + (i + 1)) : '') : '';
        return `<div class="gp-row" role="option" id="gp-o${i}" data-i="${i}" aria-selected="${sel === i}" ${e.kind === 'archived' ? 'data-off' : ''}><span class="gp-nm" data-heft="content">${esc(e.p.name)}</span><span class="gp-key" data-text="meta">${key}</span><span class="gp-sub" data-text="meta">${where}${att(e.p) ? ` · <span ${runsAttr(e.p)}>${esc(att(e.p))}</span>` : ''}</span></div>`;
      };
      function preview(e) {
        if (!e) return `<p class="gp-p">No Project matches “${esc(m.q)}”. Esc clears.</p>`;
        if (e.kind === 'more') return `<p class="gp-p">Projects that have no space yet. ${kbd('↵')} lists them; choose one to give it its first space.</p>`;
        if (e.kind === 'verb') { const pr = profile(e.s.profile); const cross = pr.id !== ctx.profile.id;
          return `<div class="gp-hero">${mark(pr, 40)}<div><div class="gp-pn" data-heft="content">${esc(short(pr))}</div><div class="gp-pa" data-heft="content">${esc(pr.account)}</div></div></div>
            <h3 class="gp-h3">Back to <span data-heft="content">${esc(e.s.name)}</span></h3><p class="gp-p">${cross ? `<b>A different window comes forward.</b> You are on ${esc(short(ctx.profile))} now.` : 'Its own window comes forward.'}</p>
            <p class="gp-acts"><button type="button" class="dk-btn dk-primary" data-act="go">Go back ${kbd('↵')}</button></p>`; }
        if (e.kind === 'archived') return `<div class="gp-hero">${mark('studio', 40)}<div><div class="gp-pn" data-heft="content">${esc(e.p.name)}</div><div class="gp-pa" data-text="meta">archived 30 Sep</div></div></div>
          <p class="gp-p">Its notes and decisions are kept and can be read. Its space was closed with it; your other Projects did not change.</p>
          <p class="gp-acts"><button type="button" class="dk-btn dk-quiet" data-act="forget">Remove from Recent</button><button type="button" class="dk-btn dk-primary" data-act="home-arch">Open its Home</button></p>`;
        if (e.kind === 'ghost') return `<div class="gp-hero"><span class="gp-ghost" aria-hidden="true">?</span><div><div class="gp-pn" data-heft="content">${esc(e.p.name)}</div><div class="gp-pa" data-text="meta">no space yet</div></div></div>
          <p class="gp-p">Choose the Profile it lives on. Its space uses that Profile's sign-ins and extensions as they are.</p>
          <div class="gp-opts" role="radiogroup" aria-label="Profile for the first space" data-choice-set>${data.profiles.map(pf => `<button type="button" class="gp-opt" role="radio" data-prof="${pf.id}" aria-checked="${m.prof === pf.id}">${mark(pf, 22)}<span><b data-heft="content">${esc(short(pf))}</b><span data-text="meta" data-heft="content">${esc(pf.account)}</span></span></button>`).join('')}</div>
          ${m.down ? '<p class="gp-p">Needs the Runtime for its first space.</p>' : ''}
          <p class="gp-acts"><button type="button" class="dk-btn dk-primary" data-act="create" ${m.prof && !m.down ? '' : 'disabled'}>${m.prof ? `Create space on ${esc(short(profile(m.prof)))}` : 'Choose a Profile'} ${kbd('↵')}</button></p>`;
        const pr = profile(e.s.profile); const cross = pr.id !== ctx.profile.id; const isHere = e.s.id === here();
        const tabs = isHere ? ctx.shell.tabs.list() : (data.views[e.s.id] ?? []);
        const run = ctx.ai.on('runs') ? data.runs.find(r => r.state === 'working') : null; const runSp = run && spaceOf(run.project);
        return `<div class="gp-hero">${mark(pr, 40)}<div><div class="gp-pn" data-heft="content">${esc(short(pr))}</div><div class="gp-pa" data-heft="content">${esc(pr.account)}</div></div></div>
          ${cross ? `<p class="gp-shift"><b>You are on ${esc(short(ctx.profile))} now.</b> A different window comes forward, on ${esc(short(pr))}.</p>` : ''}
          <h3 class="gp-h3">${isHere ? 'You are here · ' : 'Opens '}<span data-heft="content">${esc(e.s.name)}</span></h3>
          <p class="gp-p">${isHere || cross ? '' : 'Its own window comes forward. '}${att(e.p) ? `<span ${runsAttr(e.p)}>${esc(att(e.p))}.</span>` : ''}</p>
          <div class="gp-tabs" data-text="meta"><div class="gp-tabs-h">${tabs.length} tabs come back</div>${tabs.slice(0, 4).map(t => `<div class="gp-tab">${fav(t.site)}<span data-heft="content">${esc(t.title)}</span></div>`).join('')}</div>
          ${runSp && runSp.id !== e.s.id ? `<p class="gp-facts" data-text="meta" data-ai-feature="runs">The Run in <span data-heft="content">${esc(runSp.name)}</span> continues.</p>` : ''}
          <p class="gp-acts">${isHere ? `<button type="button" class="dk-btn" data-act="close">Stay ${kbd('Esc')}</button>` : `<button type="button" class="dk-btn dk-primary" data-act="go">Switch to <span data-heft="content">${esc(e.s.name)}</span> ${kbd(m.held ? 'Release ⌥' : '↵')}</button>`}</p>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        const list = entries(); if (m.sel >= list.length) m.sel = 0; const cur = list[m.sel];
        ctx.root.innerHTML = `<div class="gp-pal dk-on-page" role="dialog" aria-label="Switch Project">
          <div class="gp-in"><span class="gp-mode" data-text="meta">Go</span><input class="gp-q" type="text" autocomplete="off" spellcheck="false" placeholder="Project or space" value="${esc(m.q)}" aria-label="Go to a Project or space" role="combobox" aria-expanded="true" aria-controls="gp-lb" aria-activedescendant="gp-o${m.sel}"><span class="gp-here">${mark(ctx.profile, 16)}<b data-heft="content">${esc(short(ctx.profile))}</b></span></div>
          ${m.down ? `<p class="gp-msg" role="status"><b>Runtime not answering</b> · attention as of 15:18 · <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : ''}
          <div class="gp-body"><div class="gp-list" id="gp-lb" role="listbox" aria-label="Projects" data-choice-set><div class="gp-sec" data-text="meta">${q() ? 'Projects' : 'Recent'}</div>${list.map((e, i) => row(e, i, m.sel)).join('')}</div>
          <div class="gp-prev" aria-live="polite">${preview(cur)}</div></div></div>`;
        const qi = ctx.root.querySelector('.gp-q'); if (qi) { qi.focus(); qi.setSelectionRange(qi.value.length, qi.value.length); }
        ctx.root.querySelector('.gp-list [aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
      }
      const open = () => { m.open = true; m.q = ''; m.prof = null; m.arch = false; m.more = false; m.held = ctx.summonedBy === 'Alt+Tab'; const prev = prevSpace(); const list = entries(); m.sel = Math.max(0, list.findIndex(e => e.kind === 'space' && e.s.id === prev?.id)); draw(); };
      const close = () => { m.open = false; m.held = false; m.arch = false; draw(); ctx.close(); };
      function go(sid) {
        const from = ctx.space; const n = ctx.shell.tabs.list().length;
        const r = ctx.shell.spaces.activate(sid); if (!r) return;
        touch(sid); const s = spaces().find(x => x.id === sid); close();
        if (!r.windowChanged) ctx.announce(`Now in ${s.name}`);
        if (from.id !== sid) ctx.toast(`${from.name} keeps its ${n} tabs`, { undo: () => { ctx.shell.spaces.activate(from.id); touch(from.id); } });
      }
      function commit() {
        const e = entries()[m.sel]; if (!e) return;
        if (e.kind === 'ghost') { if (!m.prof || m.down) return; const sid = ctx.shell.spaces.create({ project: e.id, profile: m.prof }); if (sid) go(sid); return; }
        if (e.kind === 'archived') return;
        if (e.kind === 'more') { m.more = true; return draw(); }
        go(e.s.id);
      }
      ctx.root.addEventListener('input', e => { if (e.target.matches('.gp-q')) { m.q = e.target.value; m.sel = 0; m.prof = null; m.held = false; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (!m.open) return;
        const list = entries(); const n = list.length; const cur = list[m.sel];
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; m.prof = null; m.held = false; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; m.prof = null; m.held = false; draw(); }
        else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && cur?.kind === 'ghost') { e.preventDefault(); const ids = data.profiles.map(p => p.id); const fwd = e.key === 'ArrowRight'; const i = ids.indexOf(m.prof); m.prof = ids[((i < 0 ? (fwd ? -1 : 0) : i) + (fwd ? 1 : ids.length - 1)) % ids.length]; draw(); }
        else if (e.key === 'Enter' && e.target.matches('.gp-q')) { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-prof], .gp-row'); if (!b) return;
        m.held = false;
        if (b.dataset.prof) { m.prof = b.dataset.prof; return draw(); }
        const act = b.dataset.act;
        if (act === 'go' || act === 'create') return commit();
        if (act === 'close') return close();
        if (act === 'retry') { m.down = false; ctx.shell.status({ runtimeProblem: null }); return draw(); }
        if (act === 'home-arch') { close(); return ctx.go('03-home', { state: 'archived' }); }
        if (act === 'forget') { m.forgot = true; m.arch = false; m.sel = 0; return draw(); }
        if (b.classList.contains('gp-row')) { const i = +b.dataset.i; if (m.sel === i) commit(); else { m.sel = i; m.prof = null; draw(); } }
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
          if (s === 'cross') m.sel = Math.max(0, entries().findIndex(e => e.id === 'lisbon'));
          if (s === 'first-space') { m.more = true; m.sel = Math.max(0, entries().findIndex(e => e.id === 'talk')); }
          if (s === 'archived') { m.arch = true; m.sel = Math.max(0, entries().findIndex(e => e.kind === 'archived')); }
          draw();
        },
        update() { touch(ctx.space.id); if (m.open) draw(); },
        onKey(c) {
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') { if (!m.open) open(); else if (m.held || c === 'Alt+Shift+Tab') { const n = entries().length; if (n) { m.sel = (m.sel + (c === 'Alt+Tab' ? 1 : n - 1)) % n; draw(); } } else close(); return true; }
          if (c === 'Escape' && m.open) { if (m.q) { m.q = ''; m.sel = 0; draw(); } else close(); return true; }
          const d = /^Control\+([1-6])$/.exec(c); if (d && m.open) { const i = +d[1] - 1; const e = entries()[i]; if (e?.kind === 'space') { m.sel = i; commit(); } return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt' && m.open && m.held) { const e = entries()[m.sel]; if (e && (e.kind === 'space' || e.kind === 'verb')) commit(); else m.held = false; return true; } return false; },
        onCancel() { if (m.open && m.held) close(); },
        unmount() {},
      };
    },
  });
})();
