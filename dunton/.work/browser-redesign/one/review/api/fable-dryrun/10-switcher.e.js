// DRY RUN ONLY (API review). 10 Project switcher · E One line, ported against core/API.md to find contract gaps.
// Not registered in the catalog; loaded by dryrun.cjs through page.addScriptTag.
(() => {
  const { esc, icon, kbd, mark } = DK;
  const STATES = [
    { id: 'quiet', label: 'Quiet · closed' }, { id: 'open', label: 'Open · previous first' }, { id: 'filter-cross', label: 'Typing “lis” · door to Personal' },
    { id: 'after-same', label: 'After Halden → Async runtime' }, { id: 'after-cross', label: 'After Halden → Lisbon' },
    { id: 'first-space', label: 'First space · choose a Profile' }, { id: 'runtime-down', label: 'Runtime unavailable' },
  ];
  const ATT = { decision: 'Needs a decision', monitoring: 'Watching', working: 'Run working', result: 'Result ready', quiet: '' };
  const spaceOf = pid => DN.spaces.find(s => s.project === pid);
  const profile = id => DN.profiles.find(p => p.id === id);

  Dunton.view({
    id: '10-switcher', variant: 'e', name: 'One line', familiar: 'arc',
    states: STATES, rest: 'quiet', main: 'open', where: { default: 'overlay' },
    keys: ['Alt+Space', 'Escape', 'Meta+1', 'Meta+2', 'Meta+3', 'Meta+4', 'Meta+5'],
    mount(ctx) {
      const m = { open: false, q: '', sel: 0, pick: null, down: false, cur: () => Dunton.settings.where().space };

      function answers() {
        const q = m.q.trim().toLowerCase();
        const all = [
          ...DN.spaces.filter(s => s.id !== m.cur()).map(s => ({ kind: 'space', id: s.id, p: DN.projects.find(p => p.id === s.project), name: DN.projects.find(p => p.id === s.project)?.name ?? s.name, space: s })),
          ...DN.projects.filter(p => !p.archived && !spaceOf(p.id)).map(p => ({ kind: 'ghost', id: p.id, p, name: p.name })),
        ];
        const list = q ? all.filter(a => `${a.name} ${a.space ? a.space.name + ' ' + profile(a.space.profile).name : ''}`.toLowerCase().includes(q)) : all.filter(a => a.p);
        return list.slice(0, 5);
      }
      const row = (a, i) => {
        const att = a.p && !m.down ? (ctx.ai.acts || !/working|result/.test(a.p.attention) ? ATT[a.p.attention] : '') : '';
        const where = a.space ? `<span>${esc(a.space.name)}</span>${mark(a.space.profile, 20)}<b>${esc(profile(a.space.profile).name)}</b>` : `<span class="sw-none">${m.down ? 'Needs the Runtime' : 'No space yet'}</span>`;
        return `<div class="sw-row" role="option" id="sw-o${i}" data-i="${i}" aria-selected="${i === m.sel}">
          <div class="sw-main"><div class="sw-nm" data-heft="content">${esc(a.name)}</div>${att ? `<div class="sw-sub">${esc(att)}</div>` : ''}</div>
          <div class="sw-where">${where}${kbd('⌘' + (i + 1))}</div></div>`;
      };
      function below(a) {
        if (!a) return `<p class="sw-same">No Project or space matches “${esc(m.q)}”. Esc clears.</p>`;
        if (a.kind === 'ghost') return `<p class="sw-same"><b>No space yet.</b> Enter asks which Profile it should live on.</p>`;
        const here = ctx.shell.tabs.active() && DK.profileOf(m.cur());
        const pr = profile(a.space.profile);
        if (pr.id === here.id) return `<p class="sw-same">${kbd('↵')} <b>Its own Window comes forward</b> on ${esc(pr.name)}.</p>`;
        return `<div class="sw-door" style="--tint:var(--${pr.tint})" data-heft="identity">${mark(here.id, 28)}${icon('forward', 14)}${mark(pr.id, 28)}
          <div class="sw-tx"><span class="sw-big">A different Window comes forward, on ${esc(pr.name)}</span>${esc(pr.account)} · its sign-ins and extensions.</div></div>`;
      }
      function draw() {
        if (!m.open) { ctx.root.innerHTML = ''; return; }
        let body;
        if (m.pick) {
          const p = DN.projects.find(x => x.id === m.pick);
          body = `<div class="sw-line">${icon('search')}<input value="${esc(p.name)}" disabled aria-label="Project"></div>
            <div class="sw-head"><h2>${esc(p.name)} has no space yet</h2><p>Choose the Profile it should live on.</p></div>
            <div class="sw-list" role="listbox" aria-label="Profiles" data-choice-set>${DN.profiles.map(pr => `<div class="sw-row" role="option" data-prof="${pr.id}" aria-selected="false">${mark(pr.id, 28)}<div class="sw-main"><div class="sw-nm">${esc(pr.name)}</div><div class="sw-sub">${esc(pr.account)}</div></div>${kbd(pr.mark)}</div>`).join('')}</div>`;
        } else {
          const list = answers(); if (m.sel >= list.length) m.sel = 0;
          const down = m.down ? `<p class="sw-msg" role="status"><b>Project details can’t be checked right now.</b> Switching between spaces still works. <button type="button" class="dk-link" data-act="retry">Try again</button></p>` : '';
          body = `<div class="sw-line">${icon('search')}<input class="sw-q" autocomplete="off" spellcheck="false" placeholder="Go to a Project…" value="${esc(m.q)}" aria-label="Go to a Project or space" role="combobox" aria-expanded="true" aria-controls="sw-lb" aria-activedescendant="sw-o${m.sel}"></div>
            ${down}<div class="sw-list" id="sw-lb" role="listbox" aria-label="Projects and spaces" data-choice-set>${list.map(row).join('')}</div>${below(list[m.sel])}
            <div class="sw-foot"><span>${kbd('↑')}${kbd('↓')} move</span><span>${kbd('↵')} switch</span><span>${kbd('Esc')} close</span></div>`;
        }
        ctx.root.innerHTML = `<div class="sw-scrim" data-close></div><div class="sw-panel" role="dialog" aria-modal="true" aria-label="Switch Project">${body}</div>`;
        const q = ctx.root.querySelector('.sw-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      }
      const open = () => { m.open = true; m.q = ''; m.sel = 0; m.pick = null; draw(); };
      const close = () => { m.open = false; m.pick = null; draw(); if (ctx.secondary) ctx.close(); };
      const go = sid => { ctx.shell.setSpace(sid); close(); ctx.announce(`Now in ${DK.space(sid).name}`); };
      function commit() {
        const a = answers()[m.sel]; if (!a) return;
        if (a.kind === 'ghost') { if (m.down) return; m.pick = a.id; return draw(); }
        go(a.id);
      }
      ctx.root.addEventListener('input', e => { if (e.target.matches('.sw-q')) { m.q = e.target.value; m.sel = 0; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => { // local, not document-level; preventDefault keeps the frame out
        if (!m.open) return;
        const n = answers().length;
        if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; draw(); }
        else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; draw(); }
        else if (e.key === 'Enter') { e.preventDefault(); if (m.pick) return; commit(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        if (e.target.closest('[data-close]')) return close();
        if (e.target.closest('[data-act="retry"]')) { m.down = false; return draw(); }
        const pr = e.target.closest('[data-prof]'); if (pr) { ctx.toast(`${DN.projects.find(x => x.id === m.pick).name} gets its first space on ${profile(pr.dataset.prof).name}`); return close(); }
        const r = e.target.closest('.sw-row[data-i]'); if (r) { m.sel = +r.dataset.i; commit(); }
      }, { signal: ctx.signal });

      return {
        setState(s) {
          ctx.state = s; m.down = s === 'runtime-down';
          if (s === 'quiet') return close();
          if (s === 'after-same') { ctx.shell.setSpace('studio-runtime'); return close(); }
          if (s === 'after-cross') { ctx.shell.setSpace('personal-lisbon'); return close(); }
          open();
          if (s === 'filter-cross') { m.q = 'lis'; draw(); }
          if (s === 'first-space') { m.pick = 'talk'; draw(); }
        },
        update(next) { Object.assign(ctx, { ai: next.ai, profile: next.profile, space: next.space, project: next.project, frame: next.frame }); if (m.open) draw(); },
        onKey(c) {
          if (c === 'Alt+Space') { m.open ? close() : open(); return true; }
          if (c === 'Escape' && m.open) { if (m.pick) { m.pick = null; draw(); } else if (m.q) { m.q = ''; m.sel = 0; draw(); } else close(); return true; }
          const d = /^Meta\+([1-5])$/.exec(c); if (d && m.open) { m.sel = +d[1] - 1; commit(); return true; }
          return false;
        },
        unmount() {},
      };
    },
  });
})();
