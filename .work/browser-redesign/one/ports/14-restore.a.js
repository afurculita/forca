// 14 Working Set restore · A Desk as it was (Fable), ported to the one prototype.
// Round 1: 14-restore/a-desk-as-it-was.html. The frame owns tabs and chrome; the sheet draws on the page ground.
// Kept: everything selected, ↩ brings it all back, opt-out pruning, nothing loads until looked at, honest lines,
// Undo through the frame toast. Cut for Heft: the card, the colour notes, the long "safe" sentence, 11 px text.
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
      project: ctx.interfaceLevel === 'standard' ? ctx.data.projects.find(p => p.id === space(w.space).project) ?? null : null,
      views: (ctx.data.views[w.space] ?? []).filter(v => threads || v.kind !== 'thread').map(v => ({ ...v, note: NOTE[v.url] ?? null })),
    }));
  }
  const workingSetOf = ctx => {
    const threads = ctx.ai.on('threads');
    return [...ctx.data.views['studio-halden'].map(v => ({ ...v, under: 'studio' })), ...ctx.data.views['halden-sso'].map(v => ({ ...v, under: 'halden' }))].filter(v => threads || v.kind !== 'thread');
  };

  Dunton.view({
    id: '14-restore', variant: 'a', name: 'Desk as it was', familiar: 'chrome', slot: 'page',
    states: STATES, quietState: 'launch', taskState: 'partial',
    settings: ['launch'],
    keys: ['Enter', 'Meta+Enter', 'Escape', '1', '2', '3'],
    mount(ctx) {
      const m = { sel: new Set(), locked: null, tick: [0, 0, 0], ticked: 0, opened: [], closed: [], animating: false, timer: null, notice: '', place: 'this', captureSpace: false, done: null, state: 'launch' };
      const key = (w, i) => `${w}:${i}`;
      const W = () => windowsOf(ctx);
      const selectAll = () => { m.sel.clear(); W().forEach(w => w.views.forEach((_, i) => m.sel.add(key(w.i, i)))); };
      const isLocked = w => m.locked && w.profile.id === m.locked;
      const winOn = w => w.views.filter((_, i) => m.sel.has(key(w.i, i))).length;
      const chosen = () => W().filter(w => !isLocked(w)).flatMap(w => w.views.map((v, i) => ({ w, v, i })).filter(x => m.sel.has(key(w.i, x.i))));
      const total = () => W().reduce((n, w) => n + w.views.length, 0);
      const launchLine = () => { const ex = ctx.settings.explain('launch'); return `<button type="button" class="dk-btn dk-quiet rs-launch" aria-label="When Dunton opens" aria-haspopup="menu" data-act="launch-menu">When Dunton opens: ${esc(ex.label)} · ${esc(ex.source)} ${icon('chevron', 14)}</button>`; };

      // Launch sheet: three stacks, one per window, each on its own space and Profile.
      function stack(w, restoring) {
        const locked = isLocked(w), on = winOn(w), n = w.views.length;
        let k = 0;
        const rows = w.views.map((v, i) => {
          const isOn = m.sel.has(key(w.i, i)); let chk = isOn ? 'on' : '';
          if (restoring && isOn && !locked) { k++; if (k <= m.tick[w.i]) chk = 'tick'; }
          const note = v.note ? `<span class="rs-note" data-text="meta">${esc(v.note)}</span>` : m.state === 'runtime-down' && v.kind === 'thread' ? `<span class="rs-note" data-text="meta">page only until the Runtime is back</span>` : '';
          return `<button type="button" class="rs-row${isOn ? '' : ' rs-off'}" role="checkbox" aria-checked="${isOn}" data-w="${w.i}" data-i="${i}" ${locked || restoring ? 'disabled' : ''} ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="rs-chk ${chk}" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="rs-t" data-heft="content">${esc(v.title)}</span>${note}</button>`;
        }).join('');
        const lock = locked ? `<p class="rs-lock"><b>${esc(DuntonKit.short(w.profile))} is locked.</b> Its ${n} Views wait here and open on no other Profile. <button type="button" class="dk-link" data-act="unlock">Unlock ${esc(DuntonKit.short(w.profile))}</button> <button type="button" class="dk-link" data-act="elsewhere">Open them in Studio, signed out</button></p>` : '';
        const count = restoring ? `${Math.min(m.tick[w.i], on)} of ${on}` : on === n ? `${n} Views` : `${on} of ${n}`;
        return `<section class="rs-stack${locked ? ' rs-locked' : ''}" aria-label="Window ${w.i + 1}">
          <button type="button" class="rs-stack-h" role="checkbox" aria-checked="${locked ? 'false' : on === n ? 'true' : on ? 'mixed' : 'false'}" data-win="${w.i}" ${locked || restoring ? 'disabled' : ''}><span class="rs-chk ${locked ? '' : on === n ? 'on' : on ? 'part' : ''}" aria-hidden="true"></span>${plate(w.id)}<span class="rs-cnt" data-text="meta">${count}</span>${kbd(String(w.i + 1))}</button>
          ${w.project ? `<p class="rs-proj" data-text="meta" data-heft="content">${esc(w.project.name)}</p>` : ''}
          <div class="rs-rows" data-choice-set>${rows}</div>${lock}</section>`;
      }
      function sheetLaunch(restoring) {
        const c = chosen(), n = c.length, wins = new Set(c.map(x => x.w.i)).size, all = total();
        const lost = ctx.data.lastSession.lost[0];
        const done = W().reduce((s, w) => s + Math.min(m.tick[w.i], winOn(w)), 0);
        const cta = n === all ? 'Bring it all back' : n ? `Bring back ${n} Views` : 'Nothing picked';
        let foot;
        if (restoring) {
          foot = `<div class="rs-rail" aria-hidden="true"><div class="rs-ahead"></div><div class="rs-span" style="width:${(done / Math.max(1, n)) * 100}%"></div></div>
            <p class="rs-prog" data-text="meta"><span>${done} of ${n} Views back</span><span>Pages load when you look at them</span></p>
            <div class="rs-acts"><button type="button" class="dk-btn" data-act="stop">Stop and keep what opened ${kbd('esc')}</button></div>`;
        } else {
          const verdicts = m.state === 'runtime-down' ? `<p class="rs-verdicts"><span><b>Browser core: ready.</b> These Views are browser records.</span><span><b>Runtime: not answering.</b> Working Sets wait${ctx.ai.on('threads') ? '; the Thread opens as a page' : ''}. Nothing is lost.</span></p>` : '';
          foot = `${verdicts}<div class="rs-acts"><button type="button" class="dk-btn dk-primary rs-pri" data-act="all" ${n ? '' : 'disabled'}>${cta} ${kbd('↩')}</button><button type="button" class="dk-btn" data-act="this">Only this window ${kbd('⌘↩')}</button><button type="button" class="dk-btn dk-quiet" data-act="later">Later ${kbd('esc')}</button></div>
            <p class="rs-fine" data-text="meta">Not kept: the text typed in <span data-heft="content">${esc(lost.title)}</span>. Linear asks you to sign in again.</p>`;
        }
        return `<div class="rs">
          <p class="rs-when" data-text="meta"><span>${esc(ctx.data.lastSession.quit)} · ${W().length} windows</span>${launchLine()}</p>
          <h1 class="rs-title">${restoring ? 'coming back' : 'as you left it'}</h1>
          <p class="rs-sum"><b class="dn-num">${n}</b> of ${all} Views · <b class="dn-num">${wins}</b> windows · each to its own space and Profile.</p>
          ${m.notice ? `<p class="rs-notice" role="status">${esc(m.notice)}</p>` : ''}
          <div class="rs-stacks">${W().map(w => stack(w, restoring)).join('')}</div>${foot}</div>`;
      }
      function sheetProject() {
        const set = workingSetOf(ctx), here = set.filter(v => v.under === 'studio'), cross = set.filter(v => v.under !== 'studio');
        const pj = ctx.data.projects.find(p => p.id === 'halden');
        const row = v => `<div class="rs-row rs-static" ${v.kind === 'thread' ? 'data-ai-feature="threads"' : ''}><span class="rs-chk on" aria-hidden="true"></span>${DuntonKit.fav(v.site)}<span class="rs-t" data-heft="content">${esc(v.title)}</span>${v.kind === 'thread' ? '<span class="rs-note" data-text="meta">new Thread tab · nothing replayed</span>' : ''}</div>`;
        const placeWord = { this: 'this window', new: 'a new window', split: 'a split beside Figma' }[m.place];
        return `<div class="rs">
          <p class="rs-when" data-text="meta"><span><span data-heft="content">${esc(pj.name)}</span> · Working Set · last capture 24 Oct</span>${launchLine()}</p>
          <h1 class="rs-title">your reading, back</h1>
          <p class="rs-sum"><b class="dn-num">${set.length}</b> captured Resources open as new Views in ${placeWord}. Nothing is written to the Project.</p>
          <div class="rs-dest"><span data-text="meta">into</span>${plate('studio-halden')}<div role="radiogroup" class="dk-seg" aria-label="Placement">${[['this', 'This window'], ['new', 'New window'], ['split', 'Split']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${m.place === k}" data-place="${k}">${l}</button>`).join('')}</div></div>
          <div class="rs-groups"><section><h2 class="rs-h2">Captured here <span data-text="meta">${here.length}</span></h2><div class="rs-rows">${here.map(row).join('')}</div></section>
            <section><h2 class="rs-h2">Captured under ${plate('halden-sso', { compact: true })} <span data-text="meta">${cross.length}</span></h2><div class="rs-rows">${cross.map(row).join('')}</div>
              <p class="rs-lock">${m.captureSpace ? `These ${cross.length} open in <b>Halden SSO on Halden</b>, a new window. Your choice, so nothing is announced.` : `These ${cross.length} open here on <b>Studio</b>, signed out. Dunton never switches Profile for you.`} <button type="button" class="dk-link" data-act="capture-space">${m.captureSpace ? 'Open them here instead' : 'Open them in Halden SSO instead'}</button></p></section></div>
          <div class="rs-acts"><button type="button" class="dk-btn dk-primary rs-pri" data-act="project-go">${m.captureSpace ? `Restore ${here.length} here and ${cross.length} in Halden SSO` : `Restore ${set.length} into Halden onboarding`} ${kbd('↩')}</button><button type="button" class="dk-btn dk-quiet" data-act="later">Not now ${kbd('esc')}</button><span class="rs-help" data-text="meta">Both checks passed: browser core and Runtime.</span></div></div>`;
      }
      function sheetEmpty() {
        const pj = ctx.data.projects.find(p => p.id === 'halden');
        return `<div class="rs rs-narrow">
          <p class="rs-when" data-text="meta"><span><span data-heft="content">${esc(pj.name)}</span> · Working Set</span>${launchLine()}</p>
          <h1 class="rs-title">nothing captured yet</h1>
          <p class="rs-sum">Views join a Project’s Working Set only when you capture them, one at a time <span class="rs-nowrap">(${kbd('⌘⇧S')})</span>. Nothing here was captured, so there is nothing to bring back.</p>
          <div class="rs-acts"><button type="button" class="dk-btn dk-primary rs-pri" data-act="home">Open Project Home ${kbd('↩')}</button><button type="button" class="dk-btn" data-act="reopen">Last session · ${esc(ctx.data.lastSession.quit)}</button></div></div>`;
      }
      function drawDone() {
        const first = chosen()[0]?.v ?? ctx.data.views['studio-halden'][0];
        ctx.root.innerHTML = '<div class="rs-done"></div>';
        ctx.root.firstElementChild.append(ctx.contentRegion('web-page', { site: first.site, title: first.title, url: first.url }));
      }
      function draw() {
        const s = m.state;
        if (s === 'done') return drawDone();
        if (s === 'project-set' && ctx.interfaceLevel === 'standard') { ctx.root.innerHTML = sheetProject(); return; }
        if (s === 'empty' && ctx.interfaceLevel === 'standard') { ctx.root.innerHTML = sheetEmpty(); return; }
        ctx.root.innerHTML = sheetLaunch(s === 'restoring');
      }

      // Flows. Restoring opens real tabs in this window's space; Undo closes exactly those.
      function startRestore(onlyThis) {
        if (onlyThis) W().slice(1).forEach(w => w.views.forEach((_, i) => m.sel.delete(key(w.i, i))));
        if (!chosen().length) return;
        m.animating = true; m.tick = [0, 0, 0]; m.ticked = 0; m.opened = []; m.notice = '';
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
        m.notice = `Undone. ${n} Views closed. Your last session is still here.`;
        ctx.go('14-restore', { state: 'launch' });
      }
      function toggleWin(i) { const w = W()[i]; if (!w || isLocked(w)) return; const all = winOn(w) === w.views.length; w.views.forEach((_, j) => all ? m.sel.delete(key(i, j)) : m.sel.add(key(i, j))); m.notice = ''; draw(); }

      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        const act = b.dataset.act;
        if (b.dataset.place) { m.place = b.dataset.place; return draw(); }
        if (b.dataset.i !== undefined) { const k = key(+b.dataset.w, +b.dataset.i); m.sel.has(k) ? m.sel.delete(k) : m.sel.add(k); m.notice = ''; return draw(); }
        if (b.dataset.win !== undefined) return toggleWin(+b.dataset.win);
        if (act === 'all') return startRestore(false);
        if (act === 'this') return startRestore(true);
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
        const rows = [...ctx.root.querySelectorAll('.rs-row:not([disabled]), .rs-stack-h:not([disabled])')];
        const at = rows.indexOf(document.activeElement);
        if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && rows.length) { e.preventDefault(); rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus(); }
        else if (e.key === ' ' && at >= 0) { e.preventDefault(); rows[at].click(); }
      }, { signal: ctx.signal });
      ctx.settings.on('launch', draw);

      return {
        setState(id) {
          clearTimeout(m.timer);
          const fresh = m.state !== id;
          m.state = id;
          ctx.shell.status({ runtimeProblem: id === 'runtime-down' ? 'Runtime unavailable' : null });
          if (LAUNCH_LIKE.has(id)) {
            if (fresh || !m.sel.size) { selectAll(); m.tick = [0, 0, 0]; }
            m.locked = id === 'profile-locked' ? 'personal' : null;
            if (id === 'partial' && fresh) { m.sel.delete(key(0, 1)); m.sel.delete(key(0, 2)); W()[2].views.forEach((_, i) => m.sel.delete(key(2, i))); }
          } else if (id === 'restoring') {
            if (!m.sel.size) selectAll();
            if (m.animating) runAnimation();
            else { let left = 7; m.tick = W().map(w => { const t = Math.min(winOn(w), left); left -= t; return t; }); m.ticked = 7; }
          } else if (id === 'done') {
            if (!m.done) m.done = { n: chosen().length || total(), wins: 3 };
            const { n, wins } = m.done;
            const needs = chosen().filter(x => x.v.note).length;
            ctx.announce(`${n} Views back in ${wins} windows.`);
            ctx.toast(`${n} Views back in ${wins} window${wins === 1 ? '' : 's'}${needs ? ` · ${needs} need you` : ''}`, { undo });
          } else if (id === 'project-set' || id === 'empty') { m.place = 'this'; m.captureSpace = false; if (ctx.interfaceLevel !== 'standard' && (fresh || !m.sel.size)) { selectAll(); m.locked = null; m.tick = [0, 0, 0]; } }
          draw();
        },
        update: draw,
        onKey(c) {
          const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '');
          const onControl = !!document.activeElement?.closest('button, input, [role="radio"], [role^="menuitem"]');
          const launch = LAUNCH_LIKE.has(m.state);
          if (c === 'Enter' && onControl) return false; // Enter on a focused control is that control's own
          if (c === 'Enter' && launch) { startRestore(false); return true; }
          if (c === 'Meta+Enter' && launch) { startRestore(true); return true; }
          if (c === 'Enter' && m.state === 'project-set') { ctx.root.querySelector('[data-act="project-go"]')?.click(); return true; }
          if (c === 'Enter' && m.state === 'empty') { ctx.go('03-home', {}); return true; }
          if (c === 'Escape') { if (m.state === 'restoring') finish(true); else if (m.state !== 'done') ctx.go('02-frame', { state: 'rest' }); else return false; return true; }
          if (/^[1-3]$/.test(c) && launch && !typing) { toggleWin(+c - 1); return true; }
          return false;
        },
        unmount() { clearTimeout(m.timer); ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
