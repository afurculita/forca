// 14 Working Set restore · B Return ticket (Fable), ported to the one prototype.
// Round 1: 14-restore/b-return-ticket.html. A glass palette in the switcher's list grammar, drawn on the page at launch
// (the frame owns the real palette, tabs and chrome). Kept: grouped checklist, type-to-filter, per-row status, verdict
// line, ↩ for everything. Cut for Heft: windows start collapsed (one row each, with a count and what needs you); the
// Views of a window show when you open it, pick, or filter. Undo goes through the frame toast.
(() => {
  const { esc, icon, kbd, plate, space, profileOf } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch after a quit' }, { id: 'partial', label: 'Partial: pick some Views' },
    { id: 'restoring', label: 'Restoring (7 of 13)' }, { id: 'done', label: 'Done + Undo' },
    { id: 'profile-locked', label: 'Profile unavailable' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'project-set', label: 'Project’s Working Set' }, { id: 'empty', label: 'No Working Set' },
  ];
  const NOTE = { 'linear.app/tessellate/issue/HAL-212': 'sign-in needed', 'withpersona.com/pricing': 'form text not kept' };
  const LAUNCH_LIKE = new Set(['launch', 'partial', 'profile-locked', 'runtime-down']);

  function windowsOf(ctx) {
    const threads = ctx.ai.on('threads');
    return ctx.data.lastSession.windows.map((w, i) => ({
      i, id: w.space, space: space(w.space), profile: profileOf(w.space),
      views: (ctx.data.views[w.space] ?? []).filter(v => threads || v.kind !== 'thread').map(v => ({ ...v, note: NOTE[v.url] ?? null })),
    }));
  }
  const workingSetOf = ctx => {
    const threads = ctx.ai.on('threads');
    return [...ctx.data.views['studio-halden'].map(v => ({ ...v, under: 'studio' })), ...ctx.data.views['halden-sso'].map(v => ({ ...v, under: 'halden' }))].filter(v => threads || v.kind !== 'thread');
  };

  Dunton.view({
    id: '14-restore', variant: 'b', name: 'Return ticket', familiar: 'arc', slot: 'page',
    states: STATES, quietState: 'launch', taskState: 'partial',
    settings: ['launch'],
    keys: ['Enter', 'Meta+Enter', 'Escape', '1', '2', '3'],
    mount(ctx) {
      const m = { sel: new Set(), open: new Set(), filter: '', locked: null, tick: [0, 0, 0], ticked: 0, opened: [], closed: [], animating: false, timer: null, notice: '', place: 'this', captureSpace: false, done: null, state: 'launch' };
      const key = (w, i) => `${w}:${i}`;
      const W = () => windowsOf(ctx);
      const selectAll = () => { m.sel.clear(); W().forEach(w => w.views.forEach((_, i) => m.sel.add(key(w.i, i)))); };
      const isLocked = w => m.locked && w.profile.id === m.locked;
      const winOn = w => w.views.filter((_, i) => m.sel.has(key(w.i, i))).length;
      const chosen = () => W().filter(w => !isLocked(w)).flatMap(w => w.views.map((v, i) => ({ w, v, i })).filter(x => m.sel.has(key(w.i, x.i))));
      const total = () => W().reduce((n, w) => n + w.views.length, 0);
      const matches = v => !m.filter || `${v.title} ${v.url} ${ctx.data.sites[v.site]?.name ?? ''}`.toLowerCase().includes(m.filter.toLowerCase());
      const launchLine = () => { const ex = ctx.settings.explain('launch'); return `<button type="button" class="dk-btn dk-quiet rt-launch" aria-label="When Dunton opens" aria-haspopup="menu" data-act="launch-menu">When Dunton opens: ${esc(ex.label)} · ${esc(ex.source)} ${icon('chevron', 14)}</button>`; };

      function group(w, restoring) {
        const locked = isLocked(w), on = winOn(w), n = w.views.length, open = m.open.has(w.i) || !!m.filter;
        const needs = w.views.filter((v, i) => v.note && m.sel.has(key(w.i, i))).length;
        let k = 0;
        const rows = !open ? '' : w.views.map((v, i) => {
          if (!matches(v)) return '';
          const isOn = m.sel.has(key(w.i, i)); let chk = isOn ? 'on' : '';
          if (restoring && isOn && !locked) { k++; if (k <= m.tick[w.i]) chk = 'tick'; }
          const st = v.note ? v.note : v.kind === 'thread' ? (m.state === 'runtime-down' ? 'page only until the Runtime is back' : 'Thread tab') : '';
          return `<button type="button" class="rt-row${isOn ? '' : ' rt-off'}" role="checkbox" aria-checked="${isOn}" data-w="${w.i}" data-i="${i}" ${locked || restoring ? 'disabled' : ''} ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="rt-chk ${chk}" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="rt-t" data-heft="content">${esc(v.title)}</span>${st ? `<span class="rt-st" data-text="meta">${esc(st)}</span>` : ''}</button>`;
        }).join('');
        if (m.filter && !rows) return '';
        const lock = locked ? `<p class="rt-lock"><b>${esc(DuntonKit.short(w.profile))} is locked.</b> Its ${n} Views wait and open on no other Profile. <button type="button" class="dk-link" data-act="unlock">Unlock ${esc(DuntonKit.short(w.profile))}</button> <button type="button" class="dk-link" data-act="elsewhere">Open them in Studio, signed out</button></p>` : '';
        const count = restoring ? `${Math.min(m.tick[w.i], on)} of ${on}` : on === n ? `${n} Views` : `${on} of ${n}`;
        return `<div class="rt-grp" data-grp="${w.i}">
          <div class="rt-grp-line"><button type="button" class="rt-grp-h" role="checkbox" aria-checked="${locked ? 'false' : on === n ? 'true' : on ? 'mixed' : 'false'}" data-win="${w.i}" ${locked || restoring ? 'disabled' : ''}><span class="rt-chk ${locked ? '' : on === n ? 'on' : on ? 'part' : ''}" aria-hidden="true"></span>${plate(w.id)}<span class="rt-cnt" data-text="meta">${count}${needs && !restoring ? ` · ${needs} need you` : ''}</span>${kbd(String(w.i + 1))}</button>
            ${locked ? '' : `<button type="button" class="dk-iconbtn rt-exp" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} the Views in ${esc(w.space.name)}" data-exp="${w.i}">${icon(open ? 'chevron' : 'right', 16)}</button>`}</div>
          ${rows ? `<div class="rt-rows" data-choice-set>${rows}</div>` : ''}${lock}</div>`;
      }
      function palLaunch(restoring) {
        const c = chosen(), n = c.length, wins = new Set(c.map(x => x.w.i)).size, all = total();
        const done = W().reduce((s, w) => s + Math.min(m.tick[w.i], winOn(w)), 0);
        const lost = ctx.data.lastSession.lost[0];
        const cta = n === all ? 'Bring it all back' : n ? `Bring back ${n}` : 'Nothing picked';
        const groups = W().map(w => group(w, restoring)).join('') || '<p class="rt-none">No View matches.</p>';
        return `<div class="rt-wrap"><div class="rt-pal" role="region" aria-label="Last session">
          <div class="rt-top"><span class="rt-ttl">${restoring ? 'coming back' : 'last session'}</span><span class="rt-when" data-text="meta">${esc(ctx.data.lastSession.quit)}</span><span class="rt-sum" data-text="meta"><b>${restoring ? done : n}</b> of ${all} Views · <b>${wins}</b> windows</span></div>
          ${restoring ? `<div class="rt-rail" aria-hidden="true"><div class="rt-ahead"></div><div class="rt-span" style="width:${(done / Math.max(1, n)) * 100}%"></div></div>` : `<label class="rt-filter">${icon('search', 15)}<input type="text" id="rt-filter" placeholder="Type to filter the ${all} Views" value="${esc(m.filter)}" autocomplete="off" aria-label="Filter Views"></label>`}
          ${m.notice ? `<p class="rt-notice" role="status">${esc(m.notice)}</p>` : ''}
          <div class="rt-list">${groups}</div>
          ${restoring ? '' : `<div class="rt-fine" data-text="meta"><p>Not kept: the text typed in <span data-heft="content">${esc(lost.title)}</span>. Linear asks you to sign in again.</p><p>${kbd('↑↓')} move · ${kbd('space')} toggle · ${kbd('→')} open a window · ${kbd('⌘↩')} only this window · ${kbd('esc')} later, kept 30 days</p></div>`}
          <p class="rt-fine rt-verd" data-text="meta">Browser core ready · ${m.state === 'runtime-down' ? 'Runtime not answering: Working Sets wait' : 'Runtime ok'}</p>
          <div class="rt-foot">${launchLine()}
            ${restoring ? `<button type="button" class="dk-btn" data-act="stop">Stop and keep what opened ${kbd('esc')}</button>` : `<button type="button" class="dk-btn dk-quiet" data-act="later">Later</button><button type="button" class="dk-btn dk-primary rt-pri" data-act="all" ${n ? '' : 'disabled'}>${cta} ${kbd('↩')}</button>`}</div></div></div>`;
      }
      function palProject() {
        const set = workingSetOf(ctx), here = set.filter(v => v.under === 'studio'), cross = set.filter(v => v.under !== 'studio');
        const pj = ctx.data.projects.find(p => p.id === 'halden');
        const row = v => `<div class="rt-row rt-static" ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="rt-chk on" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="rt-t" data-heft="content">${esc(v.title)}</span>${v.kind === 'thread' ? '<span class="rt-st" data-text="meta">new Thread tab · nothing replayed</span>' : ''}</div>`;
        return `<div class="rt-wrap"><div class="rt-pal" role="region" aria-label="Working Set">
          <div class="rt-top"><span class="rt-ttl">working set</span><span class="rt-when" data-text="meta"><span data-heft="content">${esc(pj.name)}</span> · last capture 24 Oct</span><span class="rt-sum" data-text="meta"><b>${set.length}</b> Resources · writes nothing</span></div>
          <div class="rt-dest"><span data-text="meta">into</span>${plate('studio-halden')}<div role="radiogroup" class="dk-seg" aria-label="Placement">${[['this', 'This window'], ['new', 'New window'], ['split', 'Split']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${m.place === k}" data-place="${k}">${l}</button>`).join('')}</div></div>
          <div class="rt-list"><div class="rt-grp"><div class="rt-grp-line rt-h2">Captured here <span data-text="meta">${here.length}</span></div><div class="rt-rows">${here.map(row).join('')}</div></div>
            <div class="rt-grp"><div class="rt-grp-line rt-h2">Captured under ${plate('halden-sso', { compact: true })} <span data-text="meta">${cross.length}</span></div><div class="rt-rows">${cross.map(row).join('')}</div>
              <p class="rt-lock">${m.captureSpace ? `These ${cross.length} open in <b>Halden SSO on Halden</b>, a new window. Your choice, so nothing is announced.` : `These ${cross.length} open here on <b>Studio</b>, signed out. Dunton never switches Profile for you.`} <button type="button" class="dk-link" data-act="capture-space">${m.captureSpace ? 'Open them here instead' : 'Open them in Halden SSO instead'}</button></p></div></div>
          <p class="rt-fine rt-verd" data-text="meta">Browser core ready · Runtime ok</p>
          <div class="rt-foot">${launchLine()}<button type="button" class="dk-btn dk-quiet" data-act="later">Not now ${kbd('esc')}</button><button type="button" class="dk-btn dk-primary rt-pri" data-act="project-go">${m.captureSpace ? `Restore ${here.length} here and ${cross.length} in Halden SSO` : `Restore ${set.length} into Halden onboarding`} ${kbd('↩')}</button></div></div></div>`;
      }
      function palEmpty() {
        const pj = ctx.data.projects.find(p => p.id === 'halden');
        return `<div class="rt-wrap"><div class="rt-pal rt-small" role="region" aria-label="No Working Set">
          <div class="rt-top"><span class="rt-ttl">working set</span><span class="rt-when" data-text="meta" data-heft="content">${esc(pj.name)}</span></div>
          <p class="rt-empty"><b>Nothing captured yet.</b> Views join a Project’s Working Set only when you capture them, one at a time <span class="rt-nowrap">(${kbd('⌘⇧S')})</span>. There is nothing to bring back.</p>
          <div class="rt-foot">${launchLine()}<button type="button" class="dk-btn" data-act="reopen">Last session · ${esc(ctx.data.lastSession.quit)}</button><button type="button" class="dk-btn dk-primary rt-pri" data-act="home">Open Project Home ${kbd('↩')}</button></div></div></div>`;
      }
      function drawDone() {
        const first = chosen()[0]?.v ?? ctx.data.views['studio-halden'][0];
        ctx.root.innerHTML = '<div class="rt-done"></div>';
        ctx.root.firstElementChild.append(ctx.contentRegion('web-page', { site: first.site, title: first.title, url: first.url }));
      }
      function draw() {
        const s = m.state, hadFocus = document.activeElement?.id === 'rt-filter';
        if (s === 'done') return drawDone();
        if (s === 'project-set' && ctx.interfaceLevel === 'standard') { ctx.root.innerHTML = palProject(); return; }
        if (s === 'empty' && ctx.interfaceLevel === 'standard') { ctx.root.innerHTML = palEmpty(); return; }
        ctx.root.innerHTML = palLaunch(s === 'restoring');
        if (hadFocus) { const f = ctx.root.querySelector('#rt-filter'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
      }

      function startRestore(onlyThis) {
        if (onlyThis) W().slice(1).forEach(w => w.views.forEach((_, i) => m.sel.delete(key(w.i, i))));
        if (!chosen().length) return;
        m.animating = true; m.tick = [0, 0, 0]; m.ticked = 0; m.opened = []; m.notice = ''; m.filter = '';
        ctx.go('14-restore', { state: 'restoring' });
      }
      function runAnimation() {
        clearTimeout(m.timer);
        const step = () => {
          const w = W().find(x => !isLocked(x) && m.tick[x.i] < winOn(x));
          if (!w) { m.timer = setTimeout(() => finish(false), 380); return; }
          const v = w.views.filter((_, i) => m.sel.has(key(w.i, i)))[m.tick[w.i]];
          m.tick[w.i]++; m.ticked++;
          if (w.id === ctx.shell.spaces.current() && v && !ctx.shell.tabs.list().some(t => t.url === v.url)) m.opened.push(ctx.shell.tabs.open({ title: v.title, url: v.url, site: v.site }));
          draw(); m.timer = setTimeout(step, 90);
        };
        m.timer = setTimeout(step, 220);
      }
      function finish(stopped) {
        clearTimeout(m.timer); m.animating = false;
        // Tabs here are parked until looked at (the frame shows them as they were); a restore closes the Views you left unchecked.
        const cur = ctx.shell.spaces.current(), w0 = W().find(w => w.id === cur);
        if (w0 && !isLocked(w0)) for (const [i, v] of w0.views.entries()) if (!m.sel.has(key(w0.i, i))) { const t = ctx.shell.tabs.list().find(x => x.url === v.url); if (t && ctx.shell.tabs.close(t.id)) m.closed.push(v); }
        const c = chosen(), n = stopped ? m.ticked : c.length, wins = new Set(c.slice(0, n).map(x => x.w.i)).size;
        m.done = { n, wins };
        ctx.go('14-restore', { state: 'done' });
      }
      function undo() {
        for (const id of m.opened) ctx.shell.tabs.close(id);
        for (const v of m.closed) ctx.shell.tabs.open({ title: v.title, url: v.url, site: v.site });
        m.closed = [];
        const n = m.done?.n ?? 0; m.opened = []; m.done = null; selectAll(); m.tick = [0, 0, 0];
        m.notice = `Undone. ${n} Views closed. The session is still here.`;
        ctx.go('14-restore', { state: 'launch' });
      }
      function toggleWin(i) { const w = W()[i]; if (!w || isLocked(w)) return; const all = winOn(w) === w.views.length; w.views.forEach((_, j) => all ? m.sel.delete(key(i, j)) : m.sel.add(key(i, j))); m.notice = ''; draw(); }
      const toggleOpen = i => { m.open.has(i) ? m.open.delete(i) : m.open.add(i); draw(); ctx.root.querySelector(`[data-exp="${i}"]`)?.focus(); };

      ctx.root.addEventListener('input', e => { if (e.target.id === 'rt-filter') { m.filter = e.target.value; draw(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        const act = b.dataset.act;
        if (b.dataset.place) { m.place = b.dataset.place; return draw(); }
        if (b.dataset.exp !== undefined) return toggleOpen(+b.dataset.exp);
        if (b.dataset.i !== undefined) { const k = key(+b.dataset.w, +b.dataset.i); m.sel.has(k) ? m.sel.delete(k) : m.sel.add(k); m.notice = ''; return draw(); }
        if (b.dataset.win !== undefined) return toggleWin(+b.dataset.win);
        if (act === 'all') return startRestore(false);
        if (act === 'later') return ctx.go('02-frame', { state: 'rest' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'reopen') { selectAll(); m.notice = ''; return ctx.go('14-restore', { state: 'launch' }); }
        if (act === 'stop') return finish(true);
        if (act === 'unlock') { m.locked = null; m.notice = 'Personal unlocked. Lisbon move is back in the list.'; return draw(); }
        if (act === 'elsewhere') { m.notice = 'Your choice: 3 Views would open as new Views on Studio, signed out. Nothing is announced.'; return draw(); }
        if (act === 'capture-space') { m.captureSpace = !m.captureSpace; return draw(); }
        if (act === 'project-go') { m.done = { n: workingSetOf(ctx).length, wins: m.captureSpace ? 2 : 1 }; return ctx.go('14-restore', { state: 'done' }); }
        if (act === 'launch-menu') {
          const v = ctx.settings.get('launch');
          return ctx.openMenu([{ heading: ctx.settings.explain('launch').text }, ...ctx.settings.values('launch').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'launch' }))],
            { at: b, label: 'When Dunton opens', onPick: it => ctx.settings.set('launch', it.value, { toast: it.value === 'fresh' ? 'Dunton starts fresh next time' : 'Dunton reopens your windows next time' }) });
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.target.id === 'rt-filter' && e.key !== 'ArrowDown') return;
        const rows = [...ctx.root.querySelectorAll('.rt-grp-h:not([disabled]), .rt-row:not([disabled])')];
        const at = rows.indexOf(document.activeElement);
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) { e.preventDefault(); rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus(); }
        else if (e.key === ' ' && at >= 0) { e.preventDefault(); rows[at].click(); }
        else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && at >= 0) { const g = +rows[at].closest('.rt-grp').dataset.grp; const want = e.key === 'ArrowRight'; if (m.open.has(g) !== want) { e.preventDefault(); want ? m.open.add(g) : m.open.delete(g); draw(); ctx.root.querySelector(`.rt-grp-h[data-win="${g}"]`)?.focus(); } }
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);

      return {
        setState(id) {
          clearTimeout(m.timer);
          const fresh = m.state !== id;
          m.state = id;
          ctx.shell.status({ runtimeProblem: id === 'runtime-down' ? 'Runtime unavailable' : null });
          if (LAUNCH_LIKE.has(id)) {
            if (fresh || !m.sel.size) { selectAll(); m.tick = [0, 0, 0]; m.open = new Set(); m.filter = ''; }
            m.locked = id === 'profile-locked' ? 'personal' : null;
            if (id === 'partial' && fresh) { m.sel.delete(key(0, 1)); m.sel.delete(key(0, 2)); W()[2].views.forEach((_, i) => m.sel.delete(key(2, i))); m.open = new Set([0]); }
          } else if (id === 'restoring') {
            if (!m.sel.size) selectAll();
            m.open = new Set([0]);
            if (m.animating) runAnimation();
            else { let left = 7; m.tick = W().map(w => { const t = Math.min(winOn(w), left); left -= t; return t; }); m.ticked = 7; }
          } else if (id === 'done') {
            if (!m.done) m.done = { n: chosen().length || total(), wins: 3 };
            const { n, wins } = m.done, needs = chosen().filter(x => x.v.note).length;
            ctx.announce(`${n} Views back in ${wins} windows.`);
            ctx.toast(`${n} Views back in ${wins} window${wins === 1 ? '' : 's'}${needs ? ` · ${needs} need you` : ''}`, { undo });
          } else if (id === 'project-set' || id === 'empty') { m.place = 'this'; m.captureSpace = false; if (ctx.interfaceLevel !== 'standard' && (fresh || !m.sel.size)) { selectAll(); m.locked = null; m.tick = [0, 0, 0]; } }
          draw();
        },
        update: draw,
        onKey(c) {
          const typing = document.activeElement?.id === 'rt-filter';
          const onControl = !typing && !!document.activeElement?.closest('button, [role="radio"], [role^="menuitem"]');
          const launch = LAUNCH_LIKE.has(m.state);
          if (c === 'Enter' && onControl) return false; // Enter on a focused control is that control's own
          if (c === 'Enter' && launch) { startRestore(false); return true; }
          if (c === 'Meta+Enter' && launch) { startRestore(true); return true; }
          if (c === 'Enter' && m.state === 'project-set') { ctx.root.querySelector('[data-act="project-go"]')?.click(); return true; }
          if (c === 'Enter' && m.state === 'empty') { ctx.go('03-home', {}); return true; }
          if (c === 'Escape') { if (m.state === 'restoring') finish(true); else if (launch && m.filter) { m.filter = ''; draw(); } else if (m.state !== 'done') ctx.go('02-frame', { state: 'rest' }); else return false; return true; }
          if (/^[1-3]$/.test(c) && launch && !typing) { toggleWin(+c - 1); return true; }
          return false;
        },
        unmount() { clearTimeout(m.timer); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
