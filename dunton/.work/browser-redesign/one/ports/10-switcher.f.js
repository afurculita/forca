// 10 Project switcher · F Desk rail (Opus), ported to the one prototype. Round 1: 10-switcher/f-desk-rail.html.
// Every space is a desk with a fixed slot in a thin rail, grouped by Profile; Projects with no space wait in a dashed
// group. ⌥1–⌥9 jump straight there; ⌥⌘↓/↑ walk desk by desk and stop once at a Profile seam; holding ⌥Tab peeks
// the names in register with the tiles. Ported changes: the rail sits in the overlay at the page's left edge (the
// frame owns the chrome); a Project's tile shows its glyph from data.js instead of two letters (kit fix: a Project
// mark is never a letter); marks are the kit's ≤ 40 px Profile mark, with the Profile name at hero size beside it.
(() => {
  const { esc, icon, kbd, mark, short } = DuntonKit;
  const O = OpusSwitch;
  const STATES = [
    { id: 'quiet', label: 'Quiet · the rail at rest' }, { id: 'open', label: 'Hold ⌥Tab · peek, previous preselected' },
    { id: 'filter-cross', label: 'Typing “lis” · crosses to Personal' }, { id: 'seam', label: '⌥⌘↓ stops at the Profile seam' },
    { id: 'after-same', label: 'After KYC flow → Sync engine' }, { id: 'after-cross', label: 'After KYC flow → House hunt (direct, silent)' },
    { id: 'resolver', label: 'Resolver route · announced + undo' }, { id: 'first-space', label: 'First space · choose a Profile' },
    { id: 'missing', label: 'Archived Project' }, { id: 'runtime-down', label: 'Runtime unavailable' },
  ];
  const SLOTS = ['Alt+1', 'Alt+2', 'Alt+3', 'Alt+4', 'Alt+5', 'Alt+6', 'Alt+7', 'Alt+8', 'Alt+9'];
  const WALK = ['Alt+Meta+ArrowDown', 'Alt+Meta+ArrowUp'];

  Dunton.view({
    id: '10-switcher', variant: 'f', name: 'Desk rail', familiar: 'arc',
    states: STATES, quietState: 'quiet', taskState: 'open',
    slot: { default: 'overlay', resolver: 'band' },
    summonKeys: ['Alt+Tab', ...SLOTS, ...WALK], summonState: 'open',
    keys: ['Alt+Tab', 'Alt+Shift+Tab', 'Escape', ...SLOTS, ...WALK],
    keyUps: ['Alt'],
    mount(ctx) {
      O.touch(ctx.space.id);
      ctx.root.innerHTML = '<div class="f-host"></div><div class="f-band-host"></div>';
      const host = ctx.root.querySelector('.f-host'), band = ctx.root.querySelector('.f-band-host');
      const F = { rail: true, peek: null, sel: null, q: '', pick: null, pickSel: null, down: false, missing: false, seam: null };
      const proj = id => O.project(ctx, id);
      const here = () => ctx.shell.spaces.current();
      const pOf = id => (id.startsWith('g:') ? proj(id.slice(2)) : proj(O.spaceOf(ctx, id)?.project));
      const nameOf = id => pOf(id)?.name ?? O.spaceOf(ctx, id).name;
      const H = O.hold({ show: () => open('hold'), step: d => step(d), commit: () => commit(), previous: () => go(O.previous(ctx)) });
      let summonUsed = false;

      // Rail entries in a fixed order: per Profile its general space (the Profile mark), then its Project spaces;
      // then Projects with no space. ⌥1–⌥9 number Projects only and never reorder.
      function rail() {
        let n = 0;
        const groups = ctx.data.profiles.map(p => {
          const ss = ctx.shell.spaces.list().filter(s => s.profile === p.id);
          const home = ss.find(s => !s.project) ?? ss[0];
          const items = [...(home ? [{ id: home.id, prof: true }] : []), ...ss.filter(s => s.project).map(s => ({ id: s.id, n: ++n }))];
          if (F.missing && p.id === 'studio') items.push({ id: 'g:brand', arch: true });
          return { p, items };
        });
        const ghosts = ctx.data.projects.filter(p => !p.archived && !O.projectSpace(ctx, p.id)).map(p => ({ id: 'g:' + p.id, ghost: true, n: ++n }));
        return { groups, ghosts, all: [...groups.flatMap(g => g.items), ...ghosts] };
      }
      const matches = id => {
        const q = F.q.trim().toLowerCase(); if (!q) return true;
        if (q === '!') { const p = pOf(id); return !!p && /decision|result/.test(O.attOf(ctx, p)); }
        const s = id.startsWith('g:') ? null : O.spaceOf(ctx, id);
        return `${nameOf(id)} ${s ? `${s.name} ${O.profile(ctx, s.profile).name}` : ''}`.toLowerCase().includes(q);
      };

      function tile(e) {
        const id = e.id, p = pOf(id), sel = F.peek && id === F.sel;
        const s = id.startsWith('g:') ? null : O.spaceOf(ctx, id);
        const lbl = e.prof ? `${s.name} on ${O.profile(ctx, s.profile).name}` : `${nameOf(id)}${e.ghost ? ', no space yet' : e.arch ? ', archived' : `, ${s.name} on ${O.profile(ctx, s.profile).name}`}`;
        // At rest only "needs a decision" and "result ready" wear a badge (Von Restorff; badges never become a notification rail).
        const a = p && !e.arch && !F.down ? O.attOf(ctx, p) : null;
        const badge = a === 'decision' || a === 'result' ? O.glyph(ctx, p) : '';
        const face = e.prof ? mark(O.profile(ctx, s.profile), 24) : icon(e.arch ? 'archive' : p.glyph, 20);
        const cls = ['f-t', e.prof ? 'prof' : '', e.ghost ? 'ghost' : '', e.arch ? 'arch' : ''].join(' ');
        return `<button class="${cls}" type="button" data-id="${id}" ${id === here() ? 'aria-current="true"' : ''} ${sel ? 'data-sel' : ''} ${F.peek && !matches(id) ? 'data-dim' : ''}
          aria-label="${esc(lbl)}${e.n ? `, ⌥${e.n}` : ''}">${face}${badge}${e.n && F.peek ? `<span class="f-n" data-text="meta" aria-hidden="true">${e.n}</span>` : ''}</button>`;
      }
      function railHTML(R) {
        return `<nav class="f-rail" aria-label="Spaces and Projects by Profile">
          ${R.groups.map(g => `<div class="f-grp" role="group" aria-label="${esc(g.p.name)} Profile">${g.items.map(tile).join('')}</div>`).join('')}
          <div class="f-grp none" role="group" aria-label="Projects with no space yet">${R.ghosts.map(tile).join('')}</div>
          ${F.peek === 'hold' ? '' : `<button class="dk-iconbtn f-pin" type="button" data-act="pin" aria-label="${F.peek ? 'Hide Projects' : 'Show Projects'}">${icon('picture', 18)}</button>`}</nav>`; // while ⌥ is held the peek is already open
      }

      // ── Peek: names level with their tiles, and the destination beside them ──
      // Peek labels sit level with their tiles. The tiles stay the controls; a label is only a name (merged for weight).
      function rowHTML(e) {
        const id = e.id, p = pOf(id);
        const n1 = e.prof ? `<b>${esc(O.profile(ctx, O.spaceOf(ctx, id).profile).name)}</b>` : `<span data-heft="content">${O.hit(p.name, F.q)}</span>`;
        // The slot number already shows on the tile while peeking, so the label carries only the name.
        return `<div class="f-row${e.prof ? ' prof' : ''}${id === F.sel ? ' on' : ''}" data-row="${id}" ${matches(id) ? '' : 'data-dim'}><div class="f-rt n1">${n1}</div></div>`;
      }
      function destHTML() {
        const keys = F.peek === 'hold' ? `${kbd('Tab')} next · let go of ${kbd('⌥')} to switch`
          : `${kbd('↑↓')} move · ${kbd('↵')} switch · ${kbd('⌥1')}–${kbd('⌥9')} go · ${kbd('Esc')} close`;
        const foot = `<p class="f-keys" data-text="meta">${keys}</p>`;
        if (F.down) return `<div class="f-msg" role="status"><h3>Project details can’t be checked</h3>
          <p class="f-verd"><span>${icon('check', 14)} Browser core · ${ctx.shell.spaces.list().length} spaces ready</span><span class="bad">${icon('close', 14)} Runtime · not answering since 15:18</span></p>
          <p>Your Windows and their Views are safe, and every desk still opens. A new space has to wait.</p><button type="button" class="dk-btn" data-act="retry">Try again</button></div>${foot}`;
        if (F.missing && F.sel === 'g:brand') { const p = proj('brand'); return `<div class="f-msg" role="alert"><h3><span data-heft="content">${esc(p.name)}</span> is archived</h3>
          <p>${esc(p.why)}. Its slot stays here, so nothing else moves. Nothing opened: you are still in <b data-heft="content">${esc(O.placeName(ctx, here()))}</b>.</p>
          <div class="f-acts"><button type="button" class="dk-btn" data-act="unslot">Remove the slot</button><button type="button" class="dk-btn dk-primary" data-act="restore">Restore and open</button></div></div>${foot}`; }
        if (F.pick) { const p = proj(F.pick); return `<div class="f-msg"><h3>Where should <span data-heft="content">${esc(p.name)}</span> live?</h3><p>Choose a Profile: its first space is created there, empty, and its tile moves into that group. Nothing is created until you choose.</p></div>
          <div class="f-profs" role="listbox" tabindex="0" aria-label="Profiles" data-choice-set>${ctx.data.profiles.map(pr => `<div class="f-prof" role="option" data-prof="${pr.id}" aria-selected="${F.pickSel === pr.id}">${mark(pr, 32)}<div class="f-rt"><b>${esc(pr.name)}</b><span data-text="meta">${esc(pr.account)}</span></div>${kbd(pr.mark)}</div>`).join('')}</div>
          <p class="f-keys" data-text="meta">${kbd('S')} ${kbd('P')} ${kbd('H')} choose · ${kbd('Esc')} back</p>`; }
        const id = F.sel;
        if (!id || !matches(id)) return `<div class="f-msg"><h3>Nothing matches “${esc(F.q)}”</h3><p>Check the spelling, or press Esc to clear.</p></div>${foot}`;
        const p = pOf(id);
        const why = p ? `<p class="f-why" data-text="meta"${O.runsTag(ctx, p)}>${esc(O.whyOf(ctx, p))}</p>` : ''; // the tile's badge is the Project's one signal; the reason here is words only
        if (id.startsWith('g:')) return `${why}<h2 data-heft="content">${esc(p.name)}</h2><div class="f-who"><div><span class="big">No space yet</span>Press Enter, then choose the Profile it should live on.</div></div>${foot}`;
        const s = O.spaceOf(ctx, id), pr = O.profile(ctx, s.profile), vs = O.viewsOf(ctx, id);
        let who;
        if (id === here()) who = `<div class="f-who">${mark(pr, 36)}<div><span class="big">You are here</span>${esc(s.name)} on <b>${esc(short(pr))}</b>.</div></div>`;
        else if (pr.id === ctx.profile.id) who = `<div class="f-who">${mark(pr, 36)}<div><span class="big">Its own Window comes forward</span><b>${esc(short(pr))}</b>, same Profile.</div></div>`;
        else who = `<div class="f-who x" style="--tint:var(--${pr.tint})">${mark(ctx.profile, 36)}${icon('right', 14)}${mark(pr, 36)}<div><span class="big">A different Window, on ${esc(short(pr))}</span>${esc(pr.account)}</div></div>`;
        const back = `<div class="f-back"><h3>Comes back · ${vs.length} Views</h3><ul>${vs.slice(0, 4).map(v => `<li>${DuntonKit.fav(v.site)}<span data-heft="content">${esc(v.title)}</span></li>`).join('')}</ul></div>`;
        return `${why}<h2 data-heft="content">${esc(p ? p.name : `${s.name} on ${short(pr)}`)}</h2>${who}${back}${foot}`; // what stays behind is said once, by the who line
      }
      function peekHTML(R) {
        const top = F.peek === 'hold' ? '' // the keys line under the destination says how the hold works
          : `<label class="f-find">${icon('search', 15)}<input class="f-q" autocomplete="off" spellcheck="false" placeholder="Type to filter" value="${esc(F.q)}" ${F.pick || F.missing ? 'disabled' : ''} aria-label="Filter Projects"></label>`;
        return `<div class="f-peek" role="dialog" aria-label="Projects"><div class="f-rows">${top}${R.all.map(rowHTML).join('')}</div><div class="f-dest" aria-live="polite">${destHTML()}</div></div>`;
      }
      // Seam: the next desk is on another Profile. Only relative moves stop here; a slot key or a click goes straight.
      function seamHTML(from, to) {
        const pr = O.profile(ctx, O.spaceOf(ctx, to).profile), v1 = O.viewsOf(ctx, from)[0], v2 = O.viewsOf(ctx, to)[0];
        return `<div class="f-desks"><div class="f-desk" data-heft="picture" aria-hidden="true">${v1 ? `<div class="f-page">${Sites.forView(v1)}</div>` : ''}</div>
          <div class="f-seam" style="--tint:var(--${pr.tint})">${mark(pr, 40)}<div><h2>${esc(pr.name)}</h2><p class="acct" data-text="meta">${esc(pr.account)}</p>
            <p>The next desk, <b data-heft="content">${esc(O.placeName(ctx, to))}</b>, is a different Window on another Profile. ${esc(short(ctx.profile))}’s Windows stay where they are.</p>
            <p class="f-keys" data-text="meta">${kbd('⌥⌘↓')} again to cross · ${kbd('⌥⌘↑')} stay on ${esc(short(ctx.profile))} · a slot key or a click goes straight</p></div></div>
          <div class="f-desk" data-heft="picture" aria-hidden="true">${v2 ? `<div class="f-page">${Sites.forView(v2)}</div>` : ''}</div></div>`;
      }

      function draw() {
        const R = rail();
        host.innerHTML = F.rail ? `${F.seam ? seamHTML(here(), F.seam) : ''}${railHTML(R)}${F.peek ? peekHTML(R) : ''}` : '';
        fit();
        if (F.peek) align();
        const q = host.querySelector('.f-q');
        if (q && !q.disabled) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
        else if (F.pick) host.querySelector('.f-profs')?.focus();
      }
      // Every slot stays on screen: tiles shrink (42 → 26 px) until the rail fits the page height; rows follow.
      function fit() {
        const r = host.querySelector('.f-rail'); if (!r) return;
        let t = 42;
        for (; t > 26; t -= 2) { r.style.setProperty('--t', `${t}px`); if (r.scrollHeight <= r.clientHeight) break; }
        r.style.setProperty('--t', `${t}px`);
        const pk = host.querySelector('.f-peek');
        if (pk) { pk.style.setProperty('--t', `${t}px`); pk.toggleAttribute('data-tight', t < 38); }
      }
      // Put each peek row level with its tile.
      function align() {
        const o = host.querySelector('.f-rows')?.getBoundingClientRect(); if (!o) return;
        host.querySelectorAll('[data-row]').forEach(r => {
          const t = host.querySelector(`.f-rail [data-id="${r.dataset.row}"]`);
          if (t) { const b = t.getBoundingClientRect(); r.style.top = `${b.top - o.top + b.height / 2 - r.offsetHeight / 2}px`; }
        });
      }

      const desks = () => rail().all.filter(e => !e.ghost && !e.arch).map(e => e.id);
      function go(id) {
        const r = ctx.shell.spaces.activate(id);
        O.touch(id);
        if (r && !r.windowChanged) ctx.announce(`Now in ${O.placeName(ctx, id)}`);
        Object.assign(F, { peek: null, q: '', pick: null, pickSel: null, missing: false, seam: null });
        if (ctx.summoned) return ctx.close();
        draw();
      }
      function open(mode) { Object.assign(F, { peek: mode, sel: O.previous(ctx), q: '' }); draw(); }
      function close() { Object.assign(F, { peek: null, q: '', pick: null, pickSel: null, missing: false, seam: null }); if (ctx.summoned) return ctx.close(); draw(); }
      const nav = () => rail().all.map(e => e.id).filter(matches);
      function step(d) { const f = nav(); if (!f.length) return; const i = f.indexOf(F.sel); F.sel = f[(i + d + f.length) % f.length]; draw(); }
      function commit() {
        if (F.pick) { if (F.pickSel) choose(F.pickSel); return; }
        const id = F.sel; if (!id) return;
        if (id === 'g:brand') { F.missing = true; F.peek = 'pin'; return draw(); }
        if (id.startsWith('g:')) { if (F.down) return; F.pick = id.slice(2); F.pickSel = null; F.peek = 'pin'; return draw(); }
        go(id);
      }
      function choose(profileId) { const id = ctx.shell.spaces.create({ project: F.pick, profile: profileId, name: proj(F.pick).name }); F.pick = null; if (id) go(id); else draw(); }
      function slotKey(n) {
        const t = rail().all.find(x => x.n === n); if (!t) return;
        H.cancel(); F.sel = t.id;
        if (t.ghost) { F.peek = 'pin'; return commit(); }
        go(t.id);
      }
      function walk(d) {
        const ds = desks(), i = ds.indexOf(here()), next = ds[(i + d + ds.length) % ds.length];
        if (F.seam) { if (F.seam === next) return go(next); F.seam = null; return ctx.summoned ? ctx.close() : draw(); }
        if (O.spaceOf(ctx, next).profile !== ctx.profile.id) { F.seam = next; return draw(); }
        go(next);
      }

      host.addEventListener('input', e => {
        if (!e.target.matches('.f-q')) return;
        F.q = e.target.value.trim() === '!' ? '!' : e.target.value;
        const f = nav(); if (!f.includes(F.sel)) F.sel = f[0] ?? null; draw();
      }, { signal: ctx.signal });
      host.addEventListener('keydown', e => {
        if (!F.peek) return;
        if (F.pick) {
          const pr = ctx.data.profiles.find(p => p.mark === e.key.toUpperCase());
          if (pr && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); return choose(pr.id); }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); const ids = ctx.data.profiles.map(p => p.id), i = ids.indexOf(F.pickSel);
            F.pickSel = ids[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + ids.length) % ids.length]; return draw();
          }
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          return;
        }
        if (e.key === 'ArrowDown') { e.preventDefault(); step(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
        else if (e.key === 'Enter') { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      // Hover peek: the tile's own label beside it, so a click is never blind.
      let tip = null;
      host.addEventListener('pointerover', e => {
        const t = e.target.closest('.f-rail [data-id]');
        tip?.remove(); tip = null;
        if (!t || F.peek) return;
        const id = t.dataset.id, s = id.startsWith('g:') ? null : O.spaceOf(ctx, id);
        tip = document.createElement('div'); tip.className = 'f-tip'; tip.setAttribute('role', 'tooltip');
        tip.innerHTML = s ? `${mark(O.profile(ctx, s.profile), 18)}<b data-heft="content">${esc(nameOf(id))}</b><span data-text="meta">${esc(s.name)} · ${esc(short(O.profile(ctx, s.profile)))}</span>` : `<b data-heft="content">${esc(nameOf(id))}</b><span data-text="meta">No space yet</span>`;
        const o = ctx.root.getBoundingClientRect(), b = t.getBoundingClientRect();
        tip.style.cssText = `left:${b.right - o.left + 10}px;top:${b.top - o.top + b.height / 2 - 16}px`;
        host.append(tip);
      }, { signal: ctx.signal });
      host.addEventListener('pointerleave', () => { tip?.remove(); tip = null; }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (b) {
          const act = b.dataset.act;
          if (O.routeBandAct(ctx, act)) return;
          tip?.remove(); tip = null;
          if (act === 'pin') return F.peek ? close() : open('pin');
          if (act === 'retry') { F.down = false; O.runtime(ctx, false); return draw(); }
          if (act === 'restore') { F.missing = false; F.pick = 'brand'; ctx.toast('Tessellate brand refresh is restored. Choose where it lives.'); return draw(); }
          if (act === 'unslot') { F.missing = false; F.sel = O.previous(ctx); ctx.toast('Slot removed. The other slots keep their keys.'); return draw(); }
          return;
        }
        const pr = e.target.closest('[data-prof]'); if (pr) return choose(pr.dataset.prof);
        if (F.seam && e.target.closest('.f-seam')) return go(F.seam);
        const r = e.target.closest('.f-rail [data-id]');
        if (r) { tip?.remove(); tip = null; F.sel = r.dataset.id; if (F.sel.startsWith('g:')) F.peek = 'pin'; commit(); }
      }, { signal: ctx.signal });

      return {
        setState(s) {
          H.cancel();
          O.runtime(ctx, s === 'runtime-down');
          band.innerHTML = '';
          Object.assign(F, { rail: s !== 'resolver', peek: null, q: '', pick: null, pickSel: null, down: s === 'runtime-down', missing: false, seam: null });
          const by = ctx.summonedBy;
          if (s === 'open' && by && !summonUsed) {
            summonUsed = true;
            if (by === 'Alt+Tab') { draw(); return H.start(); }
            const n = SLOTS.indexOf(by); if (n >= 0) return slotKey(n + 1);
            const w = WALK.indexOf(by); if (w >= 0) return walk(w === 0 ? 1 : -1);
          }
          if (s === 'after-same' || s === 'after-cross') { const id = s === 'after-same' ? 'studio-runtime' : 'personal-lisbon'; ctx.shell.spaces.activate(id); O.touch(id); }
          if (s === 'resolver') { ctx.shell.spaces.activate('personal-lisbon'); band.innerHTML = O.routeBand(ctx); return draw(); }
          if (s === 'seam') { ctx.shell.spaces.activate('studio-runtime'); O.touch('studio-runtime'); F.seam = 'personal-general'; }
          if (s === 'open') { F.peek = 'hold'; F.sel = O.previous(ctx); }
          if (s === 'filter-cross') Object.assign(F, { peek: 'pin', q: 'lis', sel: 'personal-lisbon' });
          if (s === 'first-space') Object.assign(F, { peek: 'pin', sel: 'g:talk', pick: 'talk' });
          if (s === 'missing') Object.assign(F, { peek: 'pin', sel: 'g:brand', missing: true });
          if (s === 'runtime-down') Object.assign(F, { peek: 'pin', sel: 'studio-runtime' });
          draw();
        },
        update() { O.touch(ctx.space.id); draw(); },
        onKey(c) {
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') {
            const d = c === 'Alt+Tab' ? 1 : -1;
            if (H.tab(d)) return true;
            if (!F.peek) { H.start(); return true; }
            step(d); return true;
          }
          const n = SLOTS.indexOf(c); if (n >= 0) { slotKey(n + 1); return true; }
          const w = WALK.indexOf(c); if (w >= 0) { walk(w === 0 ? 1 : -1); return true; }
          if (c === 'Escape') {
            if (F.seam) { F.seam = null; if (ctx.summoned) ctx.close(); else draw(); return true; }
            if (!F.peek) return false;
            if (F.pick) { F.pick = null; return draw(), true; }
            if (F.missing) { F.missing = false; F.sel = O.previous(ctx); return draw(), true; }
            if (F.q) { F.q = ''; return draw(), true; }
            close(); return true;
          }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt') return H.release(); return false; },
        onCancel() { const held = H.active || F.peek === 'hold'; H.cancel(); if (held) close(); },
        unmount() { H.cancel(); tip?.remove(); },
      };
    },
  });
})();
