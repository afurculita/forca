// Opus shared module for the 10 Project switcher ports (D, E, F). Public API only: ctx, DuntonKit, Sites.
// OpusSwitch.line(ctx, host, opts): the one-line switcher (E, and D on a ⌥Tab tap; synthesis § 4).
// OpusSwitch.hold(...): the ⌘Tab grammar for ⌥Tab: tap = previous, hold = walk, let go = switch.
(() => {
  const { esc, icon, kbd, mark, short } = DuntonKit;

  // The five attention states, drawn the same in every theme. Run states exist only with Runs on (off means gone).
  const GLYPH = {
    quiet: '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    monitoring: '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 3a5 5 0 0 1 5 5H8z" fill="currentColor"/>',
    working: '<circle cx="8" cy="8" r="5" fill="currentColor"/>',
    decision: '<path d="M8 3.4v6.2" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="8" cy="12.7" r="1.35" fill="currentColor"/>',
    result: '<path d="M3.6 8.4l2.8 2.8 6-6.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    unknown: '<path d="M4.5 8h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  };
  const LABEL = { quiet: 'Quiet', monitoring: 'Watching', working: 'Run working', decision: 'Needs a decision', result: 'Result ready', unknown: 'Not checked: the Runtime is not answering' };
  const RANK = { decision: 0, result: 1, working: 2, monitoring: 3, quiet: 4 };
  const RUNS = new Set(['working', 'result']);

  const attOf = (ctx, p) => (RUNS.has(p.attention) && !ctx.ai.on('runs') ? 'quiet' : p.attention);
  const whyOf = (ctx, p) => (RUNS.has(p.attention) && !ctx.ai.on('runs') ? `Last opened ${p.last}` : p.why);
  const runsTag = (ctx, p) => (RUNS.has(p.attention) && ctx.ai.on('runs') ? ' data-ai-feature="runs"' : '');
  function glyph(ctx, p, down = false) {
    const a = down ? 'unknown' : attOf(ctx, p);
    return `<span class="op-att" data-att="${a}" data-indicator="persistent"${down ? '' : runsTag(ctx, p)} role="img" aria-label="${LABEL[a]}" title="${LABEL[a]}"><svg viewBox="0 0 16 16" aria-hidden="true">${GLYPH[a]}</svg></span>`;
  }
  const hit = (text, q) => {
    if (!q || q === '!') return esc(text);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? esc(text) : `${esc(text.slice(0, i))}<mark class="op-hit">${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
  };

  // Browser-local memory of the spaces last used, so ⌥Tab knows the previous one (sitemap: previous-space memory).
  const recent = ['studio-halden', 'studio-runtime'];
  const touch = id => { const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.unshift(id); };
  const previous = ctx => {
    const here = ctx.shell.spaces.current(), ids = ctx.shell.spaces.list().map(s => s.id);
    return recent.find(id => id !== here && ids.includes(id)) ?? ids.find(id => id !== here);
  };

  const profile = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const project = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spaceOf = (ctx, sid) => ctx.shell.spaces.list().find(s => s.id === sid);
  const projectSpace = (ctx, pid) => ctx.shell.spaces.list().find(s => s.project === pid);
  const placeName = (ctx, sid) => { const s = spaceOf(ctx, sid); return project(ctx, s?.project)?.name ?? s?.name ?? ''; };
  const viewsOf = (ctx, sid) => (sid === ctx.shell.spaces.current() ? ctx.shell.tabs.list() : ctx.data.views[sid] ?? []);

  // What the person leaves behind, in words: the Views stay in their space; a Run keeps going (Runs on only).
  function leaveLine(ctx) {
    const sid = ctx.shell.spaces.current(), n = viewsOf(ctx, sid).length;
    const run = ctx.ai.on('runs') ? ctx.data.runs.find(r => r.state === 'working') : null;
    return `<b data-heft="content">${esc(placeName(ctx, sid))}</b> keeps its ${n} Views on ${esc(short(ctx.profile))}, exactly as they are.${run ? ` <span data-ai-feature="runs">The Run “<span data-heft="content">${esc(run.title)}</span>” keeps going.</span>` : ''}`;
  }

  // Resolver-picked cross-Profile route, announced with its reason and an undo. Never shown for a direct choice.
  function routeBand(ctx) {
    return `<div class="op-band" role="status">${mark('studio', 18)}${icon('right', 14)}${mark('personal', 18)}
      <p>Opened in <b data-heft="content">House hunt</b> on Personal: your rule for idealista.pt links.</p>
      <button type="button" class="dk-btn" data-act="route-undo">Undo</button><button type="button" class="dk-btn dk-quiet" data-act="route-rule">Change the rule</button></div>`;
  }
  function routeBandAct(ctx, act) {
    if (act === 'route-undo') { ctx.shell.spaces.activate('studio-general'); ctx.announce('Opened on Studio instead'); ctx.close(); return true; }
    if (act === 'route-rule') { ctx.openSettings({ setting: 'routes' }); return true; }
    return false;
  }

  // ⌥Tab hold grammar. start() on press; tab() while held; release() on letting go of ⌥; cancel() on blur.
  function hold({ show, grow, step, commit, previous: back }) {
    let t1 = null, t2 = null, active = false, shown = false;
    const clear = () => { clearTimeout(t1); clearTimeout(t2); t1 = t2 = null; };
    return {
      get active() { return active; },
      start() { active = true; shown = false; clear(); t1 = setTimeout(() => { t1 = null; shown = true; show(); }, 160); if (grow) t2 = setTimeout(() => { t2 = null; if (active) grow(); }, 420); },
      tab(dir) { if (!active) return false; if (t1) { clearTimeout(t1); t1 = null; shown = true; show(); } step(dir); return true; },
      release() { if (!active) return false; active = false; const tapped = !!t1; clear(); if (tapped) back(); else if (shown) commit(); return true; },
      cancel() { active = false; clear(); },
    };
  }

  // ── The one line: at most five answers, big type; a door appears only when the answer crosses Profiles ──
  // plainRows (10/e fix round): a Project with several spaces leads its row with the space name, the attention mark
  // has its words beside it, and a same-Profile move needs no sentence under the list.
  // openProject (10/e, ux3 FA1): with nothing typed, the first row is the current Project ("Open Onboarding redesign"); Enter
  // on it calls openProject, which shows the Project's own page. Enter on the current Project never moves to another one.
  function line(ctx, host, { done, allWindows, plainRows, openProject } = {}) {
    const m = { open: false, q: '', sel: 0, pick: null, down: false, missing: false, held: false };
    const hereRow = () => { const s = spaceOf(ctx, ctx.shell.spaces.current()), p = s && project(ctx, s.project); return openProject && p ? { kind: 'here', id: s.id, s, p, name: p.name } : null; };
    const offset = list => (list[0]?.kind === 'here' ? 1 : 0); // the here row carries no ⌃ number: ⌃1 stays the first other place

    function answers() {
      const q = m.q.trim().toLowerCase(), here = ctx.shell.spaces.current(), prev = previous(ctx);
      const all = [
        ...ctx.shell.spaces.list().filter(s => s.id !== here).map(s => ({ kind: 'space', id: s.id, s, p: project(ctx, s.project), name: project(ctx, s.project)?.name ?? s.name })),
        ...ctx.data.projects.filter(p => !p.archived && !projectSpace(ctx, p.id)).map(p => ({ kind: 'ghost', id: p.id, p, name: p.name })),
      ];
      if (q.length > 1) ctx.data.projects.filter(p => p.archived && p.name.toLowerCase().includes(q)).forEach(p => all.push({ kind: 'archived', id: p.id, p, name: p.name }));
      const rank = a => (a.kind === 'space' && a.id === prev ? -1 : a.p ? RANK[attOf(ctx, a.p)] : 9);
      let list;
      if (!q) list = all.filter(a => a.p && a.kind !== 'archived');
      else if (q === '!') list = all.filter(a => a.p && /decision|result/.test(attOf(ctx, a.p)));
      else {
        const hay = a => `${a.name} ${a.s ? `${a.s.name} ${profile(ctx, a.s.profile).name}` : ''}`.toLowerCase();
        const word = a => (a.name.toLowerCase().split(/[\s:]+/).some(w => w.startsWith(q)) ? 0 : 1);
        return grouped(all.filter(a => hay(a).includes(q)).sort((a, b) => word(a) - word(b) || rank(a) - rank(b)).slice(0, 5));
      }
      list.sort((a, b) => rank(a) - rank(b));
      const h = q ? null : hereRow();
      return grouped(h ? [h, ...list.slice(0, 4)] : list.slice(0, 5));
    }
    // 10/e (ux3 cleanup): a Project shows once. Its other spaces follow it as quiet lines (`follower`), never as more
    // bold rows that repeat its name.
    function grouped(rows) {
      if (!plainRows) return rows;
      const out = [];
      for (const a of rows) {
        if (out.includes(a)) continue;
        out.push(a);
        if (a.p) out.push(...rows.filter(b => b !== a && b.kind === 'space' && b.p?.id === a.p.id && !out.includes(b)));
      }
      return out;
    }
    // One key column with no gaps (ux6 S1.5, fable-afternoon 7): ⌃1–⌃5 down the rows in order; ⌥Tab is the switcher's
    // own key for the previous place and is never drawn on a row in place of its number.
    const key = n => (n >= 1 && n <= 5 ? kbd(`⌃${n}`) : '');
    const follower = (a, i, list) => plainRows && a.kind === 'space' && !!a.p && list.slice(0, i).some(b => b.p?.id === a.p.id);

    // Merged for weight (port, synthesis § 2a): a glyph only when the Project needs you (decision, result; Von Restorff),
    // the reason only on the selected row, the space name only when its Project has more than one space.
    function row(a, i, list) {
      if (a.kind === 'here') {
        const pr = profile(ctx, a.s.profile);
        return `<div class="ol-row ol-row-here" role="option" id="ol-o${i}" data-i="${i}" aria-selected="${i === m.sel}"><span class="op-att">${icon('check', 16)}</span>
        <div class="ol-main"><div class="ol-nm"><span data-heft="content">${esc(a.name)}</span></div><div class="ol-sub" data-text="meta"><span data-heft="content">${esc(a.s.name)}</span> · you are here</div></div>
        <div class="ol-where" data-text="meta">${plainRows && !m.down && /decision|result/.test(attOf(ctx, a.p)) ? `<em${runsTag(ctx, a.p)}>${LABEL[attOf(ctx, a.p)]}</em>` : ''}${mark(pr, 18)}</div></div>`;
      }
      const n = i - offset(list) + 1;
      if (follower(a, i, list)) {
        const pr = profile(ctx, a.s.profile), sel = i === m.sel;
        return `<div class="ol-row ol-row-sub" role="option" id="ol-o${i}" data-i="${i}" aria-selected="${sel}"><span class="op-att" aria-hidden="true"></span>
        <div class="ol-main"><div class="ol-nm"><span data-heft="content">${hit(a.s.name, m.q.trim())}</span>${pr.id === ctx.profile.id ? '' : ` <span class="ol-of">· ${esc(short(pr))}</span>`}</div></div>
        <div class="ol-where" data-text="meta">${mark(pr, 18)}${key(n)}</div></div>`;
      }
      const sel = i === m.sel;
      const needs = a.p && !m.down && /decision|result/.test(attOf(ctx, a.p));
      let g = needs ? glyph(ctx, a.p) : `<span class="op-att" aria-hidden="true"></span>`;
      if (!a.p) g = `<span class="op-att">${icon('window', 16)}</span>`;
      if (a.kind === 'archived') g = `<span class="op-att">${icon('archive', 16)}</span>`;
      let sub = a.p ? (m.down ? `Last known: ${whyOf(ctx, a.p)}` : whyOf(ctx, a.p)) : `General space · ${viewsOf(ctx, a.id).length} Views`;
      if (a.kind === 'archived') sub = a.p.why;
      let where, name = '';
      if (a.kind === 'space') {
        const pr = profile(ctx, a.s.profile), several = a.p && ctx.shell.spaces.list().filter(s => s.project === a.p.id).length > 1;
        where = `${several && !plainRows ? `<span data-heft="content">${esc(a.s.name)}</span>` : ''}${plainRows && needs ? `<em${runsTag(ctx, a.p)}>${LABEL[attOf(ctx, a.p)]}</em>` : ''}${mark(pr, 18)}${plainRows ? '' : `<b>${esc(short(pr))}</b>`}`;
        // 10/e (ux3 FA3): the Project is the bold name; its space is one quiet caption under it. The Profile is the mark,
        // named only when it is not yours now (ux6 S1.2: no row carries three nouns).
        const other = pr.id === ctx.profile.id ? null : short(pr);
        if (plainRows) sub = (a.p ? [a.s.name, other, sel ? sub : null] : [other, `${viewsOf(ctx, a.id).length} tabs`]).filter(Boolean).join(' · ');
      } else where = `<span>${a.kind === 'archived' ? 'No space' : m.down ? 'Needs the Runtime' : 'No space yet'}</span>`;
      if (plainRows && a.kind === 'ghost' && needs) where = `<em${runsTag(ctx, a.p)}>${LABEL[attOf(ctx, a.p)]}</em>${where}`;
      const off = m.down && a.kind === 'ghost';
      return `<div class="ol-row" role="option" id="ol-o${i}" data-i="${i}" aria-selected="${sel}"${off ? ' aria-disabled="true" data-off' : ''}>${g}
        <div class="ol-main"><div class="ol-nm"${name ? '' : ' data-heft="content"'}>${name || hit(a.name, m.q.trim())}</div>${sel || a.kind === 'archived' || (plainRows && a.kind === 'space') ? `<div class="ol-sub" data-text="meta"${a.p && !m.down ? runsTag(ctx, a.p) : ''}>${esc(sub)}</div>` : ''}</div>
        <div class="ol-where" data-text="meta">${where}${key(n)}</div></div>`;
    }

    function below(a) {
      if (a?.kind === 'here') return `<p class="ol-same">${kbd('↵')} Shows what <b data-heft="content">${esc(a.name)}</b> holds: its spaces, tabs and notes.</p>`;
      if (!a) return `<p class="ol-same">No Project or space matches “${esc(m.q)}”. Esc clears.</p>`;
      if (a.kind === 'archived') return m.missing
        ? `<div class="ol-msg" role="alert"><h3><span data-heft="content">${esc(a.name)}</span> is archived</h3><p>${esc(a.p.why)}, so it has no space here. Nothing opened: you are still in <b data-heft="content">${esc(placeName(ctx, ctx.shell.spaces.current()))}</b>.</p>
           <div class="ol-acts"><button type="button" class="dk-btn dk-quiet" data-act="another">Choose another</button><button type="button" class="dk-btn dk-primary" data-act="restore">Restore and open</button></div></div>`
        : `<p class="ol-same">Archived. Enter shows what you can do.</p>`;
      if (a.kind === 'ghost') return `<p class="ol-same"><b>No space yet.</b> Enter asks which Profile it should live on. Nothing is created until you choose.</p>`;
      const pr = profile(ctx, a.s.profile);
      if (pr.id === ctx.profile.id && plainRows) return m.held ? `<p class="ol-same">${kbd('Let go of ⌥')} to switch</p>` : '';
      if (pr.id === ctx.profile.id) return `<p class="ol-same">${kbd(m.held ? 'Let go of ⌥' : '↵')} <b>Its own Window comes forward</b> on ${esc(short(pr))}. ${leaveLine(ctx)}</p>`;
      return `<div class="ol-door" style="--tint:var(--${pr.tint})" aria-live="polite">${mark(ctx.profile, 28)}${icon('right', 14)}${mark(pr, 28)}
        <div class="ol-tx"><span class="ol-big">A different Window comes forward, on ${esc(short(pr))}</span>${esc(pr.account)} · its sign-ins and extensions. <b data-heft="content">${esc(placeName(ctx, ctx.shell.spaces.current()))}</b> stays open on ${esc(short(ctx.profile))}.</div></div>`;
    }

    function draw() {
      if (!m.open) { host.innerHTML = ''; return; }
      let body;
      if (m.pick) {
        const p = project(ctx, m.pick);
        body = `<div class="ol-line">${icon('search', 22)}<input value="${esc(p.name)}" disabled aria-label="Project"></div>
          <div class="ol-head"><h2><span data-heft="content">${esc(p.name)}</span> has no space yet</h2><p>Choose the Profile it should live on. Its first space is created there, empty.</p></div>
          <div class="ol-list" role="listbox" tabindex="0" aria-label="Profiles" data-choice-set>${ctx.data.profiles.map(pr => `<div class="ol-row ol-prof" role="option" data-prof="${pr.id}" aria-selected="false">${mark(pr, 32)}
            <div class="ol-main"><div class="ol-nm">${esc(pr.name)}</div><div class="ol-sub" data-text="meta">${esc(pr.account)}${pr.policy ? ` · ${esc(pr.policy)}` : ''}</div></div>${kbd(pr.mark)}</div>`).join('')}</div>
          <div class="ol-foot" data-text="meta">${kbd('S')} ${kbd('P')} ${kbd('H')} choose · ${kbd('Esc')} back</div>`;
      } else {
        const list = answers(); if (m.sel >= list.length) m.sel = 0;
        const down = m.down ? `<div class="ol-msg" role="status"><p class="ol-verd"><span>${icon('check', 14)} Browser core · ${ctx.shell.spaces.list().length} spaces ready</span><span class="bad">${icon('close', 14)} Runtime · not answering since 15:18</span></p>
          <p><b>Project details can’t be checked right now.</b> Your Windows and their Views are safe, and switching still works.</p><div class="ol-acts"><button type="button" class="dk-btn" data-act="retry">Try again</button></div></div>` : '';
        // Where you are now comes first, checked (OP1): the switcher answers "where am I" before "where to".
        const hereS = spaceOf(ctx, ctx.shell.spaces.current()), hereP = project(ctx, hereS?.project);
        const here = hereS ? `<p class="ol-here" data-text="meta">${icon('check', 14)}<span>Now in <b data-heft="content">${esc(hereP?.name ?? hereS.name)}</b>${hereP ? ` · <span data-heft="content">${esc(hereS.name)}</span>` : ''}</span></p>` : '';
        body = `<div class="ol-line">${icon('search', 20)}<input class="ol-q" autocomplete="off" spellcheck="false" placeholder="Go to a Project or space…" value="${esc(m.q)}" aria-label="Go to a Project or space" role="combobox" aria-expanded="true" aria-controls="ol-lb" aria-activedescendant="ol-o${m.sel}"></div>
          ${m.q || list[0]?.kind === 'here' ? '' : here}${down}<div class="ol-list" id="ol-lb" role="listbox" aria-label="Projects and spaces">${list.map(row).join('')}</div>${below(list[m.sel])}
          ${allWindows ? `<div class="ol-foot"><button type="button" class="dk-btn dk-quiet" data-act="all-windows">${icon('window', 14)}All windows</button></div>` : ''}`;
      }
      host.innerHTML = `<div class="ol-panel${plainRows ? ' ol-plain' : ''}" role="dialog" aria-label="Switch Project">${body}</div>`;
      ctx.shell.place(host.firstElementChild, { sheet: true, from: 'title' }); // a sheet: centred over the page, one width (API.md § 5b); in a top bar it hangs from the Project control (ux7)
      const q = host.querySelector('.ol-q');
      if (q && !m.held) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      else if (m.pick) host.querySelector('.ol-list')?.focus();
      else if (m.held) host.querySelector('.ol-panel')?.setAttribute('tabindex', '-1');
    }

    function go(sid) {
      const r = ctx.shell.spaces.activate(sid);
      touch(sid);
      if (r && !r.windowChanged) ctx.announce(`Now in ${placeName(ctx, sid)}`); // the frame announces a Window change itself
      m.open = false; m.held = false; m.pick = null; m.missing = false; draw();
      done?.();
    }
    function commit() {
      if (m.pick) return;
      const a = answers()[m.sel]; if (!a) return;
      if (a.kind === 'archived') { m.missing = true; m.held = false; return draw(); }
      if (a.kind === 'ghost') { if (m.down) return; m.pick = a.id; m.held = false; return draw(); }
      if (a.kind === 'here') { m.open = false; m.held = false; draw(); done?.(); return openProject(); }
      go(a.id);
    }
    function create(profileId) { const id = ctx.shell.spaces.create({ project: m.pick, profile: profileId, name: project(ctx, m.pick).name }); if (id) go(id); }

    host.addEventListener('input', e => { if (e.target.matches('.ol-q')) { m.q = e.target.value; m.sel = 0; m.held = false; m.missing = false; draw(); } }, { signal: ctx.signal });
    host.addEventListener('keydown', e => {
      if (!m.open) return;
      if (m.pick) {
        const pr = ctx.data.profiles.find(p => p.mark === e.key.toUpperCase());
        if (pr && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); create(pr.id); }
        return;
      }
      const n = answers().length;
      if (e.key === 'ArrowDown' && n) { e.preventDefault(); m.sel = (m.sel + 1) % n; m.missing = false; draw(); }
      else if (e.key === 'ArrowUp' && n) { e.preventDefault(); m.sel = (m.sel - 1 + n) % n; m.missing = false; draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); if (m.missing) restore(); else commit(); }
    }, { signal: ctx.signal });
    function restore() { const a = answers()[m.sel]; m.missing = false; m.pick = a.id; ctx.toast(`${a.name} is restored. Choose where it lives.`); draw(); }
    host.addEventListener('click', e => {
      const b = e.target.closest('[data-act]');
      if (b) {
        const act = b.dataset.act;
        if (act === 'retry') { m.down = false; ctx.shell.status({ runtimeProblem: null }); return draw(); }
        if (act === 'another') { m.missing = false; m.q = ''; m.sel = 0; return draw(); }
        if (act === 'restore') return restore();
        if (act === 'all-windows') return allWindows?.();
        return;
      }
      const pr = e.target.closest('[data-prof]'); if (pr) return create(pr.dataset.prof);
      const r = e.target.closest('.ol-row[data-i]'); if (r && !r.hasAttribute('data-off')) { m.sel = +r.dataset.i; m.held = false; commit(); }
    }, { signal: ctx.signal });

    return {
      m, answers, draw, commit, go,
      // Held ⌥Tab starts on the previous place, as ⌘Tab does; the here row stays first above it.
      open({ held = false } = {}) { Object.assign(m, { open: true, q: '', sel: 0, pick: null, missing: false, held }); if (held && answers()[0]?.kind === 'here') m.sel = 1; draw(); },
      close() { Object.assign(m, { open: false, pick: null, held: false, missing: false }); draw(); },
      step(d) { const n = answers().length; if (n) { m.sel = (m.sel + d + n) % n; draw(); } },
      back() { if (m.pick) { m.pick = null; return draw(), true; } if (m.missing) { m.missing = false; return draw(), true; } if (m.q) { m.q = ''; m.sel = 0; return draw(), true; } return false; },
      row(n) { const list = answers(), i = n - 1 + offset(list); if (m.open && !m.pick && i < list.length) { m.sel = i; commit(); } },
    };
  }

  // The frame's Runtime health line (a label, or null for healthy).
  const runtime = (ctx, down) => ctx.shell.status({ runtimeProblem: down ? 'Runtime unavailable' : null });

  window.OpusSwitch = { runtime, GLYPH, LABEL, RANK, attOf, whyOf, runsTag, glyph, hit, touch, previous, profile, project, spaceOf, projectSpace, placeName, viewsOf, leaveLine, routeBand, routeBandAct, hold, line };
})();
