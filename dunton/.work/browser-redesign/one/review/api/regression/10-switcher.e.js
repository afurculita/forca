// REGRESSION PORT (API 1 freeze check). 10 Project switcher · E One line, rebuilt from Fable's dry run
// (review/api/fable-dryrun/) against core/API.md only. Not in the catalog: harness.cjs loads it with page.addScriptTag.
// Public surface only: Dunton.view, DuntonKit, ctx. No Frame.*, no Dunton.settings, no DuntonData writes.
// Behaviour under test: Option+Space summons it from anywhere; while Option is held, Space moves down; releasing
// Option switches (like ⌘Tab). Typing turns it into a plain finder (Enter switches). The space switch keeps each
// space's own tabs and selected tab, and a switch to another Profile brings that Profile's Window forward.
(() => {
  const { esc, icon, kbd, mark } = DuntonKit;
  const ATT = { decision: 'Needs a decision', monitoring: 'Watching', working: 'Run working', result: 'Result ready', quiet: '' };
  // Spaces in the order the person last used them, so the previous space is first and a quick Option+Space flips back.
  const recent = [];
  const touch = id => { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); };
  const byRecent = list => list.map((s, i) => ({ s, i, r: recent.indexOf(s.id) })).sort((a, b) => (a.r < 0 ? 1e3 + a.i : a.r) - (b.r < 0 ? 1e3 + b.i : b.r)).map(x => x.s);

  Dunton.view({
    id: '10-switcher', variant: 'e', name: 'One line', familiar: 'arc', slot: 'overlay',
    states: [
      { id: 'quiet', label: 'Quiet · closed' }, { id: 'open', label: 'Open · previous first' }, { id: 'filter-cross', label: 'Typing “lis” · door to Personal' },
      { id: 'after-same', label: 'After Halden → Async runtime' }, { id: 'after-cross', label: 'After Halden → Lisbon' },
      { id: 'first-space', label: 'First space · choose a Profile' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    ],
    quietState: 'quiet', taskState: 'open',
    summonKeys: ['Alt+Space'], summonState: 'open',
    keys: ['Alt+Space', 'Escape', 'Meta+1', 'Meta+2', 'Meta+3', 'Meta+4', 'Meta+5'],
    keyUps: ['Alt'],
    mount(ctx) {
      const { data } = ctx;
      touch(ctx.space.id);
      // held: opened with Option held down, so releasing it switches. Typing or a click ends that.
      const m = { open: false, q: '', sel: 0, pick: null, down: false, held: false };
      const spaceOf = pid => ctx.shell.spaces.list().find(s => s.project === pid);
      const profile = id => data.profiles.find(p => p.id === id);
      const project = id => data.projects.find(p => p.id === id);

      function answers() {
        const q = m.q.trim().toLowerCase();
        const here = ctx.shell.spaces.current();
        const all = [
          ...byRecent(ctx.shell.spaces.list().filter(s => s.id !== here)).map(s => ({ kind: 'space', id: s.id, p: project(s.project), name: project(s.project)?.name ?? s.name, space: s })),
          ...data.projects.filter(p => !p.archived && !spaceOf(p.id)).map(p => ({ kind: 'ghost', id: p.id, p, name: p.name })),
        ];
        const list = q ? all.filter(a => `${a.name} ${a.space ? `${a.space.name} ${profile(a.space.profile).name}` : ''}`.toLowerCase().includes(q)) : all.filter(a => a.p);
        return list.slice(0, 5);
      }
      const row = (a, i) => {
        const att = a.p && !m.down ? (ctx.ai.acts || !/working|result/.test(a.p.attention) ? ATT[a.p.attention] : '') : '';
        const where = a.space ? `<span>${esc(a.space.name)}</span>${mark(a.space.profile, 20)}<b>${esc(profile(a.space.profile).name)}</b>` : `<span>${m.down ? 'Needs the Runtime' : 'No space yet'}</span>`;
        return `<div class="sw-row" role="option" id="sw-o${i}" data-i="${i}" aria-selected="${i === m.sel}">
          <div class="sw-main"><div class="sw-nm" data-heft="content">${esc(a.name)}</div>${att ? `<div class="sw-sub" data-text="meta">${esc(att)}</div>` : ''}</div>
          <div class="sw-where" data-text="meta">${where}${kbd('⌘' + (i + 1))}</div></div>`;
      };
      function below(a) {
        if (!a) return `<p class="sw-same">No Project or space matches “${esc(m.q)}”. Esc clears.</p>`;
        if (a.kind === 'ghost') return `<p class="sw-same"><b>No space yet.</b> Enter asks which Profile it should live on.</p>`;
        const pr = profile(a.space.profile);
        if (pr.id === ctx.profile.id) return `<p class="sw-same">${kbd(m.held ? 'Release ⌥' : '↵')} <b>Its own Window comes forward</b> on ${esc(pr.name)}.</p>`;
        return `<div class="sw-door" style="--tint:var(--${pr.tint})">${mark(ctx.profile.id, 28)}${icon('forward', 14)}${mark(pr.id, 28)}
          <div class="sw-tx"><span class="sw-big">A different Window comes forward, on ${esc(pr.name)}</span>${esc(pr.account)} · its sign-ins and extensions.</div></div>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        let body;
        if (m.pick) {
          const p = project(m.pick);
          body = `<div class="sw-line">${icon('search')}<input value="${esc(p.name)}" disabled aria-label="Project"></div>
            <div class="sw-head"><h2>${esc(p.name)} has no space yet</h2><p>Choose the Profile it should live on.</p></div>
            <div class="sw-list" role="listbox" aria-label="Profiles">${data.profiles.map(pr => `<div class="sw-row" role="option" data-prof="${pr.id}" aria-selected="false">${mark(pr.id, 28)}<div class="sw-main"><div class="sw-nm">${esc(pr.name)}</div><div class="sw-sub" data-text="meta">${esc(pr.account)}</div></div></div>`).join('')}</div>`;
        } else {
          const list = answers(); if (m.sel >= list.length) m.sel = 0;
          const down = m.down ? `<p class="sw-msg" role="status"><b>Project details can’t be checked right now.</b> Switching between spaces still works. <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : '';
          body = `<div class="sw-line">${icon('search')}<input class="sw-q" autocomplete="off" spellcheck="false" placeholder="Go to a Project…" value="${esc(m.q)}" aria-label="Go to a Project or space" role="combobox" aria-expanded="true" aria-controls="sw-lb" aria-activedescendant="sw-o${m.sel}"></div>
            ${down}<div class="sw-list" id="sw-lb" role="listbox" aria-label="Projects and spaces">${list.map(row).join('')}</div>${below(list[m.sel])}`;
        }
        ctx.root.innerHTML = `<div class="sw-panel dk-on-page" role="dialog" aria-label="Switch Project">${body}</div>`;
        const q = ctx.root.querySelector('.sw-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      }
      const open = () => { m.open = true; m.q = ''; m.sel = 0; m.pick = null; m.held = ctx.summonedBy === 'Alt+Space'; draw(); };
      const close = () => { m.open = false; m.pick = null; m.held = false; draw(); ctx.close(); };
      const go = sid => {
        const { windowChanged } = ctx.shell.spaces.activate(sid);
        touch(sid);
        const s = ctx.shell.spaces.list().find(x => x.id === sid);
        close();
        if (!windowChanged) ctx.announce(`Now in ${s.name}`); // the frame announces a Window change itself
      };
      function commit() {
        const a = answers()[m.sel]; if (!a) return;
        if (a.kind === 'ghost') { if (m.down) return; m.pick = a.id; m.held = false; return draw(); }
        go(a.id);
      }
      ctx.root.addEventListener('input', e => { if (e.target.matches('.sw-q')) { m.q = e.target.value; m.sel = 0; m.held = false; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { // local to the panel; the frame's key routing stays out of it
        if (!m.open) return;
        const n = answers().length;
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; draw(); }
        else if (e.key === 'Enter' && !m.pick) { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        if (e.target.closest('[data-act="retry"]')) { m.down = false; return draw(); }
        const pr = e.target.closest('[data-prof]');
        if (pr) { const id = ctx.shell.spaces.create({ project: m.pick, profile: pr.dataset.prof }); if (id) go(id); return; }
        const r = e.target.closest('.sw-row[data-i]'); if (r) { m.sel = +r.dataset.i; m.held = false; commit(); }
      }, { signal: ctx.signal });

      return {
        setState(s) {
          m.down = s === 'runtime-down';
          if (s === 'quiet') { m.open = false; return draw(); }
          if (s === 'after-same') { ctx.shell.spaces.activate('studio-runtime'); m.open = false; return draw(); }
          if (s === 'after-cross') { ctx.shell.spaces.activate('personal-lisbon'); m.open = false; return draw(); }
          open();
          if (s === 'filter-cross') { m.q = 'lis'; m.held = false; draw(); }
          if (s === 'first-space') { m.pick = 'talk'; m.held = false; draw(); }
        },
        update() { touch(ctx.space.id); if (m.open) draw(); }, // ctx.space, ctx.profile and ctx.ai are already current here
        onKey(c) {
          if (c === 'Alt+Space') { if (!m.open) open(); else if (m.held) { const n = answers().length; if (n) { m.sel = (m.sel + 1) % n; draw(); } } else close(); return true; }
          if (c === 'Escape' && m.open) { if (m.pick) { m.pick = null; draw(); } else if (m.q) { m.q = ''; m.sel = 0; draw(); } else close(); return true; }
          const d = /^Meta\+([1-5])$/.exec(c); if (d && m.open) { m.sel = +d[1] - 1; commit(); return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt' && m.open && m.held) { commit(); return true; } return false; },
        onCancel() { if (m.open && m.held) close(); }, // the Window lost focus mid-hold: nothing switches
        unmount() {},
      };
    },
  });
})();
