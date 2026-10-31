// 14 Working Set restore · C Three doors (Fable), ported to the one prototype.
// Round 1: 14-restore/c-three-doors.html. The page steps back and shows last night's windows as small true previews
// (pictures: nothing inside them is a control), each with its space and Profile plate under it. ↩ brings all back;
// ← → pick a door, space keeps or skips it, ↓ opens its View list. The frame owns tabs, chrome and the toast.
(() => {
  const { esc, icon, kbd, plate, mark, space, profileOf } = DuntonKit;
  const STATES = [
    { id: 'launch', label: 'Launch after a quit' }, { id: 'partial', label: 'Partial: pick some Views' },
    { id: 'restoring', label: 'Restoring (7 of 13)' }, { id: 'done', label: 'Done + Undo' },
    { id: 'profile-locked', label: 'Profile unavailable' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'project-set', label: 'Project’s Working Set' }, { id: 'empty', label: 'No Working Set' },
  ];
  const NOTE = { 'linear.app/tessellate/issue/HAL-212': 'Linear: sign-in needed', 'withpersona.com/pricing': 'form text not kept' };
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
    id: '14-restore', variant: 'c', name: 'Three doors', familiar: 'new', slot: 'page',
    states: STATES, quietState: 'launch', taskState: 'partial',
    settings: ['launch'],
    keys: ['Enter', 'Meta+Enter', 'Escape', '1', '2', '3', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'],
    mount(ctx) {
      const m = { sel: new Set(), focus: 0, open: null, locked: null, tick: [0, 0, 0], ticked: 0, opened: [], closed: [], animating: false, timer: null, notice: '', place: 'this', captureSpace: false, done: null, state: 'launch' };
      const key = (w, i) => `${w}:${i}`;
      const W = () => windowsOf(ctx);
      const selectAll = () => { m.sel.clear(); W().forEach(w => w.views.forEach((_, i) => m.sel.add(key(w.i, i)))); };
      const isLocked = w => m.locked && w.profile.id === m.locked;
      const winOn = w => w.views.filter((_, i) => m.sel.has(key(w.i, i))).length;
      const chosen = () => W().filter(w => !isLocked(w)).flatMap(w => w.views.map((v, i) => ({ w, v, i })).filter(x => m.sel.has(key(w.i, x.i))));
      const total = () => W().reduce((n, w) => n + w.views.length, 0);
      const launchLine = () => { const ex = ctx.settings.explain('launch'); return `<button type="button" class="dk-btn dk-quiet td-launch" aria-label="When Dunton opens" aria-haspopup="menu" data-act="launch-menu">When Dunton opens: ${esc(ex.label)} · ${esc(ex.source)} ${icon('chevron', 14)}</button>`; };

      // A door: a picture of the window (mini sidebar + the active page) and a plate under it. No control inside the picture.
      function mini(w, views, dim) {
        const active = views[0];
        const bar = v => `<i style="width:${38 + (v.title.length % 6) * 9}%"></i>`;
        return `<div class="td-mini${dim ? ' td-dim' : ''}" data-heft="picture" aria-hidden="true"><div class="td-mside"><div class="td-mspace">${mark(w.profile, 10)}<i style="width:62%"></i></div>${views.map((v, i) => `<div class="td-mrow${i === 0 ? ' td-mact' : ''}">${DuntonKit.fav(v.site)}${bar(v)}</div>`).join('')}</div><div class="td-mpage">${active ? `<div class="td-zoom" data-page-site="${esc(active.site)}" data-page-title="${esc(active.title)}" data-page-url="${esc(active.url)}"></div>` : ''}</div></div>`;
      }
      function door(w, restoring) {
        const locked = isLocked(w), on = winOn(w), n = w.views.length, open = m.open === w.i && !locked && !restoring;
        const notes = w.views.filter((v, i) => m.sel.has(key(w.i, i)) && (v.note || (m.state === 'runtime-down' && v.kind === 'thread'))).map(v => v.note ?? 'Thread: page only until the Runtime is back');
        const chk = locked ? '' : restoring ? (m.tick[w.i] >= on ? 'tick' : 'part') : on === n ? 'on' : on ? 'part' : '';
        const count = restoring ? `${Math.min(m.tick[w.i], on)} of ${on}` : on === n ? `${n} Views` : `${on} of ${n}`;
        const list = open ? `<div class="td-vlist" role="group" aria-label="Views in ${esc(w.space.name)}" data-choice-set>${w.views.map((v, i) => { const isOn = m.sel.has(key(w.i, i)); return `<button type="button" class="td-vrow${isOn ? '' : ' td-off'}" role="checkbox" aria-checked="${isOn}" data-w="${w.i}" data-i="${i}" ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="td-chk td-sm${isOn ? ' on' : ''}" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="td-t" data-heft="content">${esc(v.title)}</span>${v.note ? `<span class="td-m" data-text="meta">${esc(v.note.replace('Linear: ', ''))}</span>` : v.kind === 'thread' ? '<span class="td-m" data-text="meta">Thread tab</span>' : ''}</button>`; }).join('')}</div>` : '';
        const lock = locked ? `<p class="td-lock"><b>${esc(DuntonKit.short(w.profile))} is locked.</b> Its ${n} Views wait here and open on no other Profile. <button type="button" class="dk-link" data-act="unlock">Unlock ${esc(DuntonKit.short(w.profile))}</button> <button type="button" class="dk-link" data-act="elsewhere">Open them in Studio, signed out</button></p>` : '';
        return `<section class="td-door${m.focus === w.i ? ' td-focus' : ''}${on === 0 && !locked ? ' td-skip' : ''}" data-door="${w.i}" aria-label="Window ${w.i + 1}: ${esc(w.space.name)} on ${esc(DuntonKit.short(w.profile))}">
          ${mini(w, w.views, locked || (on === 0))}
          <button type="button" class="td-plate" role="checkbox" aria-checked="${locked ? 'false' : on === n ? 'true' : on ? 'mixed' : 'false'}" data-win="${w.i}" ${locked || restoring ? 'disabled' : ''}><span class="td-chk ${chk}" aria-hidden="true"></span>${plate(w.id)}<span class="td-cnt" data-text="meta">${count}</span>${kbd(String(w.i + 1))}</button>
          ${notes.length && !locked ? `<p class="td-notes" data-text="meta">${notes.map(esc).join(' · ')}</p>` : ''}
          ${locked || restoring ? '' : `<button type="button" class="dk-link td-pick" data-pick="${w.i}" aria-expanded="${open}">${open ? 'Hide Views' : 'Pick Views'} ${kbd('↓')}</button>`}
          ${list}${lock}</section>`;
      }
      function stageLaunch(restoring) {
        const c = chosen(), n = c.length, wins = new Set(c.map(x => x.w.i)).size, all = total();
        const done = W().reduce((s, w) => s + Math.min(m.tick[w.i], winOn(w)), 0);
        const lost = ctx.data.lastSession.lost[0];
        const cta = n === all ? 'Bring it all back' : n ? `Bring back ${n} Views` : 'Nothing picked';
        const verdicts = m.state === 'runtime-down' ? `<p class="td-verdicts" data-text="meta"><span><b>Browser core: ready.</b> These Views are browser records.</span><span><b>Runtime: not answering.</b> Working Sets wait. Nothing is lost.</span></p>` : '';
        return `<div class="td">
          <div class="td-head"><h1>${restoring ? 'coming back' : 'as you left it'}</h1><span class="td-sum" data-text="meta">${esc(ctx.data.lastSession.quit)} · <b>${restoring ? done : n}</b> of ${all} Views · <b>${wins}</b> windows · each to its own space and Profile</span>${launchLine()}</div>
          ${m.notice ? `<p class="td-notice" role="status">${esc(m.notice)}</p>` : ''}
          <div class="td-doors">${W().map(w => door(w, restoring)).join('')}</div>
          <div class="td-foot">${restoring ? `<div class="td-acts"><button type="button" class="dk-btn" data-act="stop">Stop and keep what opened ${kbd('esc')}</button><span data-text="meta">Pages load when you look at them.</span></div>` : `<div class="td-acts"><button type="button" class="dk-btn dk-primary td-pri" data-act="all" ${n ? '' : 'disabled'}>${cta} ${kbd('↩')}</button><button type="button" class="dk-btn" data-act="this">Only this window ${kbd('⌘↩')}</button><button type="button" class="dk-btn dk-quiet" data-act="later">Later ${kbd('esc')}</button></div>
            <div class="td-fine" data-text="meta"><span>Not kept: the text typed in <span data-heft="content">${esc(lost.title)}</span>. Linear asks you to sign in again.</span><span>${kbd('←')}${kbd('→')} choose a window · ${kbd('space')} keep or skip it · ${kbd('↓')} pick its Views · Later keeps the session 30 days</span></div>${verdicts}`}</div></div>`;
      }
      function stageProject() {
        const set = workingSetOf(ctx), here = set.filter(v => v.under === 'studio'), cross = set.filter(v => v.under !== 'studio');
        const pj = ctx.data.projects.find(p => p.id === 'halden'), w0 = W()[0];
        const row = v => `<div class="td-vrow td-static" ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="td-chk td-sm on" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="td-t" data-heft="content">${esc(v.title)}</span>${v.kind === 'thread' ? '<span class="td-m" data-text="meta">new Thread tab · nothing replayed</span>' : ''}</div>`;
        const placeWord = { this: 'this window', new: 'a new window', split: 'a split beside Figma' }[m.place];
        return `<div class="td">
          <div class="td-head"><h1>your reading, back</h1><span class="td-sum" data-text="meta"><span data-heft="content">${esc(pj.name)}</span> · Working Set · <b>${set.length}</b> captured Resources open as new Views in ${placeWord} · nothing written to the Project</span>${launchLine()}</div>
          <div class="td-one"><section class="td-door td-focus" aria-label="Destination">${mini(w0, w0.views.slice(0, 1), false)}
              <div class="td-dest"><span data-text="meta">into</span>${plate('studio-halden')}<div role="radiogroup" class="dk-seg" aria-label="Placement">${[['this', 'This window'], ['new', 'New window'], ['split', 'Split']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${m.place === k}" data-place="${k}">${l}</button>`).join('')}</div></div></section>
            <div class="td-shelf"><section><h2 class="td-h2">Captured here <span data-text="meta">${here.length}</span></h2>${here.map(row).join('')}</section>
              <section><h2 class="td-h2">Captured under ${plate('halden-sso', { compact: true })} <span data-text="meta">${cross.length}</span></h2>${cross.map(row).join('')}
                <p class="td-lock">${m.captureSpace ? `These ${cross.length} open in <b>Halden SSO on Halden</b>, a new window. Your choice, so nothing is announced.` : `These ${cross.length} open here on <b>Studio</b>, signed out. Dunton never switches Profile for you.`} <button type="button" class="dk-link" data-act="capture-space">${m.captureSpace ? 'Open them here instead' : 'Open them in Halden SSO instead'}</button></p></section></div></div>
          <div class="td-foot"><div class="td-acts"><button type="button" class="dk-btn dk-primary td-pri" data-act="project-go">${m.captureSpace ? `Restore ${here.length} here and ${cross.length} in Halden SSO` : `Restore ${set.length} into Halden onboarding`} ${kbd('↩')}</button><button type="button" class="dk-btn dk-quiet" data-act="later">Not now ${kbd('esc')}</button><span data-text="meta">Both checks passed: browser core and Runtime.</span></div></div></div>`;
      }
      function stageEmpty() {
        const pj = ctx.data.projects.find(p => p.id === 'halden'), w0 = W()[0];
        return `<div class="td">
          <div class="td-head"><h1>nothing captured yet</h1><span class="td-sum" data-text="meta"><span data-heft="content">${esc(pj.name)}</span> · Working Set · 0 Resources</span>${launchLine()}</div>
          <div class="td-one"><section class="td-door td-empty" aria-label="Space">${mini(w0, [], false)}<div class="td-dest"><span data-text="meta">space</span>${plate('studio-halden')}</div></section>
            <div class="td-shelf"><p class="td-body">Views join a Project’s Working Set only when you capture them, one at a time <span class="td-nowrap">(${kbd('⌘⇧S')})</span>. Nothing here was captured, so there is nothing to bring back.</p></div></div>
          <div class="td-foot"><div class="td-acts"><button type="button" class="dk-btn dk-primary td-pri" data-act="home">Open Project Home ${kbd('↩')}</button><button type="button" class="dk-btn" data-act="reopen">Last session · ${esc(ctx.data.lastSession.quit)}</button></div></div></div>`;
      }
      function drawDone() {
        const first = chosen()[0]?.v ?? ctx.data.views['studio-halden'][0];
        ctx.root.innerHTML = '<div class="td-done"></div>';
        ctx.root.firstElementChild.append(ctx.contentRegion('web-page', { site: first.site, title: first.title, url: first.url }));
      }
      // The page inside each door is the person's content: the core fills it, the measures treat it as a hole.
      function fillPages() { for (const z of ctx.root.querySelectorAll('.td-zoom[data-page-site]')) z.append(ctx.contentRegion('web-page', { site: z.dataset.pageSite, title: z.dataset.pageTitle, url: z.dataset.pageUrl })); }
      function draw() {
        const s = m.state;
        if (s === 'done') return drawDone();
        if (s === 'project-set' && ctx.interfaceLevel === 'standard') ctx.root.innerHTML = stageProject();
        else if (s === 'empty' && ctx.interfaceLevel === 'standard') ctx.root.innerHTML = stageEmpty();
        else ctx.root.innerHTML = stageLaunch(s === 'restoring');
        fillPages();
      }

      function startRestore(onlyThis) {
        if (onlyThis) W().forEach(w => { if (w.i !== m.focus) w.views.forEach((_, i) => m.sel.delete(key(w.i, i))); });
        if (!chosen().length) return;
        m.animating = true; m.tick = [0, 0, 0]; m.ticked = 0; m.opened = []; m.notice = ''; m.open = null;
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
      function toggleWin(i) { const w = W()[i]; if (!w || isLocked(w)) return; const all = winOn(w) === w.views.length; w.views.forEach((_, j) => all ? m.sel.delete(key(i, j)) : m.sel.add(key(i, j))); m.focus = i; m.notice = ''; draw(); }
      const nextFocus = d => { let f = m.focus; for (let k = 0; k < 3; k++) { f = (f + d + 3) % 3; if (!isLocked(W()[f])) break; } m.focus = f; if (m.open !== null) m.open = f; draw(); ctx.root.querySelector(`.td-plate[data-win="${f}"]`)?.focus(); };
      const mine = () => document.activeElement === document.body || ctx.root.contains(document.activeElement);

      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        const act = b.dataset.act;
        if (b.dataset.place) { m.place = b.dataset.place; return draw(); }
        if (b.dataset.pick !== undefined) { const d = +b.dataset.pick; m.focus = d; m.open = m.open === d ? null : d; draw(); return ctx.root.querySelector(`[data-pick="${d}"]`)?.focus(); }
        if (b.dataset.i !== undefined) { const k = key(+b.dataset.w, +b.dataset.i); m.sel.has(k) ? m.sel.delete(k) : m.sel.add(k); m.focus = +b.dataset.w; m.notice = ''; return draw(); }
        if (b.dataset.win !== undefined) return toggleWin(+b.dataset.win);
        if (act === 'all') return startRestore(false);
        if (act === 'this') return startRestore(true);
        if (act === 'later') return ctx.go('02-frame', { state: 'rest' });
        if (act === 'home') return ctx.go('03-home', {});
        if (act === 'reopen') { selectAll(); m.notice = ''; return ctx.go('14-restore', { state: 'launch' }); }
        if (act === 'stop') return finish(true);
        if (act === 'unlock') { m.locked = null; m.notice = 'Personal unlocked. Lisbon move is back.'; return draw(); }
        if (act === 'elsewhere') { m.notice = 'Your choice: 3 Views would open as new Views on Studio, signed out. Nothing is announced.'; return draw(); }
        if (act === 'capture-space') { m.captureSpace = !m.captureSpace; return draw(); }
        if (act === 'project-go') { m.done = { n: workingSetOf(ctx).length, wins: m.captureSpace ? 2 : 1 }; return ctx.go('14-restore', { state: 'done' }); }
        if (act === 'launch-menu') {
          const v = ctx.settings.get('launch');
          return ctx.openMenu([{ heading: ctx.settings.explain('launch').text }, ...ctx.settings.values('launch').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'launch' }))],
            { at: b, label: 'When Dunton opens', onPick: it => ctx.settings.set('launch', it.value, { toast: it.value === 'fresh' ? 'Dunton starts fresh next time' : 'Dunton reopens your windows next time' }) });
        }
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);

      return {
        setState(id) {
          clearTimeout(m.timer);
          const fresh = m.state !== id;
          m.state = id;
          ctx.shell.status({ runtimeProblem: id === 'runtime-down' ? 'Runtime unavailable' : null });
          if (LAUNCH_LIKE.has(id)) {
            if (fresh || !m.sel.size) { selectAll(); m.tick = [0, 0, 0]; m.open = null; m.focus = 0; }
            m.locked = id === 'profile-locked' ? 'personal' : null;
            if (id === 'partial' && fresh) { m.sel.delete(key(0, 1)); m.sel.delete(key(0, 2)); W()[2].views.forEach((_, i) => m.sel.delete(key(2, i))); m.open = 0; }
          } else if (id === 'restoring') {
            if (!m.sel.size) selectAll();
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
          const launch = LAUNCH_LIKE.has(m.state);
          const onControl = !!document.activeElement?.closest('button, input, [role="radio"], [role^="menuitem"]');
          if ((c === 'Enter' || c === 'Space') && onControl && !document.activeElement.matches('.td-vrow, .td-plate')) return false; // the control's own key
          if (c === 'Enter' && launch) { startRestore(false); return true; }
          if (c === 'Meta+Enter' && launch) { startRestore(true); return true; }
          if (c === 'Enter' && m.state === 'project-set') { ctx.root.querySelector('[data-act="project-go"]')?.click(); return true; }
          if (c === 'Enter' && m.state === 'empty') { ctx.go('03-home', {}); return true; }
          if (c === 'Escape') { if (m.state === 'restoring') finish(true); else if (launch && m.open !== null) { m.open = null; draw(); } else if (m.state !== 'done') ctx.go('02-frame', { state: 'rest' }); else return false; return true; }
          if (!launch || !mine()) return false;
          if (/^[1-3]$/.test(c)) { toggleWin(+c - 1); return true; }
          if (c === 'ArrowRight') { nextFocus(1); return true; }
          if (c === 'ArrowLeft') { nextFocus(-1); return true; }
          if (c === 'ArrowDown') {
            const rows = [...ctx.root.querySelectorAll('.td-vlist .td-vrow')], at = rows.indexOf(document.activeElement);
            if (m.open === m.focus && rows.length) (rows[at + 1] ?? rows[0]).focus(); else { m.open = m.focus; draw(); ctx.root.querySelector('.td-vlist .td-vrow')?.focus(); }
            return true;
          }
          if (c === 'ArrowUp') {
            const rows = [...ctx.root.querySelectorAll('.td-vlist .td-vrow')], at = rows.indexOf(document.activeElement);
            if (at > 0) rows[at - 1].focus(); else if (m.open !== null) { m.open = null; draw(); ctx.root.querySelector(`.td-plate[data-win="${m.focus}"]`)?.focus(); }
            return true;
          }
          if (c === 'Space') { if (document.activeElement?.matches('.td-vrow, .td-plate')) document.activeElement.click(); else toggleWin(m.focus); return true; }
          return false;
        },
        unmount() { clearTimeout(m.timer); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
