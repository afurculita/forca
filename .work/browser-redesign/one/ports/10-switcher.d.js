// 10 Project switcher · D Window stage (Opus), ported to the one prototype. Round 1: 10-switcher/d-window-stage.html.
// Synthesis § 4 (10-D "Swap") applied: a ⌥Tab tap shows E's one line (views/_shared/opus.switcher.js); holding ⌥
// past 400 ms, or "All windows", grows the stage: every space as its Window picture on its Profile's shelf, and
// the chosen one flies forward. Also from § 4: pictures are data-heft="picture" with no text inside (title and
// space sit under them); at most 5 destinations at first, Projects with no space only on demand; stable slots with
// ⌥1–⌥9 that work only while the switcher is open (F's slot keys); "Change the rule" opens the routes setting.
(() => {
  const { esc, icon, kbd, mark, short } = DuntonKit;
  const O = OpusSwitch;
  const STATES = [
    { id: 'quiet', label: 'Quiet · closed' }, { id: 'open', label: 'Tap ⌥Tab · one line, previous first' },
    { id: 'stage', label: 'Hold ⌥Tab · every Window on its Profile' }, { id: 'filter-cross', label: 'Typing “lis” · crosses to Personal' },
    { id: 'mid', label: 'Mid-switch · House hunt comes forward' }, { id: 'after-same', label: 'After KYC flow → Sync engine' },
    { id: 'after-cross', label: 'After KYC flow → House hunt (direct, silent)' }, { id: 'resolver', label: 'Resolver route · announced + undo' },
    { id: 'first-space', label: 'First space · choose a Profile' }, { id: 'missing', label: 'Archived Project' },
    { id: 'runtime-down', label: 'Runtime unavailable' },
  ];
  const ROWS = ['Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5'];
  const SLOTS = ['Alt+1', 'Alt+2', 'Alt+3', 'Alt+4', 'Alt+5', 'Alt+6', 'Alt+7', 'Alt+8', 'Alt+9'];

  Dunton.view({
    id: '10-switcher', variant: 'd', name: 'Window stage', familiar: 'new',
    states: STATES, quietState: 'quiet', taskState: 'open',
    slot: { default: 'overlay', resolver: 'band' },
    summonKeys: ['Alt+Tab'], summonState: 'open',
    keys: ['Alt+Tab', 'Alt+Shift+Tab', 'Escape', ...ROWS, ...SLOTS],
    keyUps: ['Alt'],
    mount(ctx) {
      O.touch(ctx.space.id);
      ctx.root.innerHTML = '<div class="d-line-host"></div><div class="d-stage-host"></div><div class="d-band-host"></div>';
      const host = ctx.root.querySelector('.d-stage-host'), band = ctx.root.querySelector('.d-band-host');
      const S = { on: false, sel: null, q: '', pick: null, pickSel: null, ghosts: false, missing: false, mid: null, held: false, down: false };
      const close = () => { S.on = false; draw(); L.close(); ctx.close(); };
      const L = O.line(ctx, ctx.root.querySelector('.d-line-host'), { done: () => ctx.close(), allWindows: () => grow(false) });
      const H = O.hold({ show: () => L.open({ held: true }), grow: () => grow(true), step: d => (S.on ? step(d) : L.step(d)), commit: () => (S.on ? commit() : L.commit()), previous: () => L.go(O.previous(ctx)) });
      let holdUsed = false;

      // ── The map: shelves by Profile in data order; slots never reorder ──
      const proj = id => O.project(ctx, id);
      const here = () => ctx.shell.spaces.current();
      const shelves = () => ctx.data.profiles.map(p => ({ p, wins: ctx.shell.spaces.list().filter(s => s.profile === p.id).map(s => s.id) }));
      const slotIds = () => shelves().flatMap(x => x.wins);
      const query = () => S.q.trim().toLowerCase();
      const ghostIds = () => {
        const g = ctx.data.projects.filter(p => !p.archived && !O.projectSpace(ctx, p.id)).map(p => 'g:' + p.id);
        if (query().length > 1) ctx.data.projects.filter(p => p.archived && p.name.toLowerCase().includes(query())).forEach(p => g.push('g:' + p.id));
        return g;
      };
      const label = id => {
        if (id.startsWith('g:')) return proj(id.slice(2)).name;
        const s = O.spaceOf(ctx, id);
        return [proj(s.project)?.name, s.name, O.profile(ctx, s.profile).name].filter(Boolean).join(' ');
      };
      const projectOfId = id => (id.startsWith('g:') ? proj(id.slice(2)) : proj(O.spaceOf(ctx, id)?.project));
      const matches = id => {
        const q = query(); if (!q) return true;
        if (q === '!') { const p = projectOfId(id); return !!p && /decision|result/.test(O.attOf(ctx, p)); }
        return label(id).toLowerCase().includes(q);
      };
      // Projects with no space are on demand (§ 4): shown when asked for, when typing finds one, or when giving one a space.
      const ghostsShown = () => S.ghosts || !!S.pick || S.missing || (query().length > 1 && ghostIds().some(matches));
      const rows = () => [...shelves().map(x => x.wins), ...(ghostsShown() ? [ghostIds()] : [])];
      const flat = () => rows().flat().filter(matches);

      // ── What Enter does, named before it happens ──
      function dest() {
        if (S.down) return `<div class="tx"><div class="l1"><span class="nm">Project details can’t be checked</span></div>
          <p class="verd"><span>${icon('check', 14)} Browser core · ${ctx.shell.spaces.list().length} spaces ready</span><span class="bad">${icon('close', 14)} Runtime · not answering since 15:18</span></p>
          <div class="l2">Your Windows and their Views are safe, and you can still switch between them.</div></div>
          <button type="button" class="dk-btn" data-act="retry">Try again</button>`;
        if (S.missing) { const p = projectOfId(S.sel); return `<div class="tx"><div class="l1"><span class="nm"><span data-heft="content">${esc(p.name)}</span> is archived</span></div>
          <div class="l2">${esc(p.why)}, so it has no Window here. Nothing opened: you are still in <b data-heft="content">${esc(O.placeName(ctx, here()))}</b>.</div></div>
          <span class="acts"><button type="button" class="dk-btn" data-act="another">Choose another</button><button type="button" class="dk-btn dk-primary" data-act="restore">Restore and open</button></span>`; }
        if (S.pick) { const p = proj(S.pick); return `<div class="tx"><div class="l1"><span class="nm">Where should <span data-heft="content">${esc(p.name)}</span> live?</span></div>
          <div class="l2">It has no space yet. Choose a Profile: its first space is created on that shelf. Nothing is created until you choose.</div></div>`; }
        const id = S.sel;
        if (!id || !matches(id)) return `<div class="tx"><div class="l1"><span class="nm">Nothing matches “${esc(S.q)}”</span></div><div class="l2">Check the spelling, or press Esc to clear.</div></div>`;
        const p = projectOfId(id);
        const why = p ? `<span class="why" data-text="meta"${O.runsTag(ctx, p)}>${O.glyph(ctx, p, S.down)}${esc(O.whyOf(ctx, p))}</span>` : '';
        if (id.startsWith('g:')) return `<div class="tx"><div class="l1"><span class="nm" data-heft="content">${esc(p.name)}</span>${why}</div><div class="l2"><b>No space yet.</b> Press Enter, then choose the Profile it should live on.</div></div>`;
        const s = O.spaceOf(ctx, id), pr = O.profile(ctx, s.profile);
        const name = `<span class="nm" data-heft="content">${esc(p ? p.name : s.name)}</span>`;
        if (id === here()) return `${mark(pr, 36)}<div class="tx"><div class="l1">${name}${why}</div><div class="l2">You are here: <b>${esc(s.name)}</b> on <b>${esc(short(pr))}</b>. Esc goes back to it.</div></div>`;
        if (pr.id === ctx.profile.id) return `${mark(pr, 36)}<div class="tx"><div class="l1">${name}${why}</div><div class="l2">Its own Window comes forward: <b>${esc(s.name)}</b> on <b>${esc(short(pr))}</b>, same Profile.</div></div>`;
        return `<span class="cross">${mark(ctx.profile, 36)}${icon('right', 16)}${mark(pr, 36)}</span><div class="tx"><div class="l1">${name}${why}</div>
          <div class="l2"><b>A different Window comes forward, on ${esc(short(pr))}</b> · ${esc(pr.account)}. Its sign-ins and extensions are ${esc(short(pr))}’s.</div></div>`;
      }

      // ── Cards: the picture holds nothing but the page; title and space sit under it (§ 4) ──
      function card(id) {
        const s = O.spaceOf(ctx, id), p = proj(s.project), v = O.viewsOf(ctx, id)[0];
        const isHere = id === here(), isPrev = id === O.previous(ctx), n = slotIds().indexOf(id) + 1;
        const meta = isHere ? `You are here · ${esc(s.name)}` : isPrev ? `Previous · ${esc(s.name)}` : p ? esc(s.name) : 'No Project';
        return `<div class="st-card" role="option" id="st-o-${id}" data-id="${id}" aria-selected="${S.sel === id}" ${matches(id) && !S.pick ? '' : 'data-dim'} ${isHere ? 'data-here' : ''}
            aria-label="${esc(p ? p.name : s.name)}, ${esc(s.name)} on ${esc(O.profile(ctx, s.profile).name)}${isHere ? ', you are here' : ''}, ⌥${n}">
          <div class="st-pic" data-heft="picture" aria-hidden="true">${v ? `<div class="st-page">${Sites.forView(v)}</div>` : ''}</div>
          <div class="st-lab"><div class="st-nm">${p ? O.glyph(ctx, p, S.down) : ''}<span class="t" data-heft="content">${O.hit(p ? p.name : s.name, S.q.trim())}</span></div>
            <div class="st-meta" data-text="meta"><span class="t">${meta}</span>${kbd(isPrev ? '⌥Tab' : `⌥${n}`)}</div></div></div>`;
      }
      function slot(pr) {
        return `<div class="st-card" role="option" id="st-o-slot-${pr.id}" data-slot="${pr.id}" aria-selected="${S.pickSel === pr.id}" aria-label="Create the first space on ${esc(pr.name)}">
          <div class="st-slot">${mark(pr, 28)}<b>New space on ${esc(short(pr))}</b>${kbd(pr.mark)}</div>
          <div class="st-lab"><div class="st-meta" data-text="meta"><span class="t">${esc(pr.managed ? pr.policy : pr.account)}</span></div></div></div>`;
      }
      function ghost(id) {
        const p = proj(id.slice(2)), off = S.down && !p.archived;
        return `<div class="st-ghost" role="option" id="st-o-${id}" data-id="${id}" aria-selected="${S.sel === id}" ${matches(id) && !(S.pick && S.pick !== p.id) ? '' : 'data-dim'} ${off ? 'data-off aria-disabled="true"' : ''}>
          <div class="st-nm">${p.archived ? `<span class="op-att">${icon('archive', 16)}</span>` : O.glyph(ctx, p, S.down)}<span class="t" data-heft="content">${O.hit(p.name, S.q.trim())}</span></div>
          <div class="st-meta" data-text="meta">${p.archived ? esc(p.why) : off ? 'Needs the Runtime to get a space' : 'No space yet'}</div></div>`;
      }

      function stageHTML() {
        const sel = S.sel && !S.sel.startsWith('g:') ? O.spaceOf(ctx, S.sel) : null;
        const target = sel && sel.profile !== ctx.profile.id ? sel.profile : null;
        const sh = shelves().map(({ p, wins }) => `<section class="st-shelf" style="--tint:var(--${p.tint})" ${target === p.id || S.pickSel === p.id ? 'data-target' : ''} aria-label="${esc(p.name)} Profile">
          <header class="st-id">${mark(p, 28)}<span class="nm"><b>${esc(p.name)}</b><span class="acct" data-text="meta">${esc(p.account)}</span></span>${p.id === ctx.profile.id && !S.pick ? '<span class="youon" data-text="meta">You are on this Profile</span>' : ''}</header>
          <div class="st-row">${wins.map(card).join('')}${S.pick ? slot(p) : ''}</div></section>`).join('');
        const g = ghostIds().filter(id => !proj(id.slice(2)).archived).length;
        const keys = S.pick ? `${kbd('S')} ${kbd('P')} ${kbd('H')} choose a Profile · ${kbd('Esc')} back`
          : `${kbd(S.held ? 'Let go of ⌥' : '↵')} switch · ${kbd('⌥1')}–${kbd(`⌥${Math.min(9, slotIds().length)}`)} go · ${kbd('!')} needs you · ${kbd('Esc')} stay`;
        return `<div class="st" role="dialog" aria-label="All Windows">
          <div class="st-top"><label class="st-find">${icon('search', 16)}<input class="st-q" autocomplete="off" spellcheck="false" placeholder="Type a Project or space" value="${esc(S.q)}" ${S.pick || S.missing ? 'disabled' : ''} aria-label="Find a Window" aria-controls="st-lb" aria-activedescendant="${S.sel ? 'st-o-' + S.sel : ''}"></label>
            <div class="st-dest" aria-live="polite">${dest()}</div></div>
          <div class="st-body${ghostsShown() ? ' with-ghosts' : ''}"><div class="st-shelves" id="st-lb" role="listbox" aria-label="Windows by Profile">${sh}</div>
            ${ghostsShown() ? `<aside class="st-ghosts" role="listbox" aria-label="Projects with no space"><h3>No space yet</h3>${ghostIds().map(ghost).join('')}</aside>` : ''}</div>
          <div class="st-foot" data-text="meta"><p>${S.pick ? 'The new space starts empty. Sign-ins and cookies belong to the Profile you choose; nothing is copied.' : O.leaveLine(ctx)}</p>
            <span class="keys">${keys}</span>${!ghostsShown() && g ? `<button type="button" class="dk-btn dk-quiet" data-act="ghosts">${g} Projects have no space</button>` : ''}</div></div>`;
      }

      // Picture size follows the window: two rows of shelves always fit; nothing scrolls.
      function layout() {
        const st = host.querySelector('.st-shelves'); if (!st) return;
        const narrow = ctx.bounds().width < 1100;
        const W = st.clientWidth, Ht = st.clientHeight;
        const gap = narrow ? 12 : 16, pad = narrow ? 12 : 16, between = 14, lab = 48;
        const counts = shelves().map(x => x.wins.length + (S.pick ? 1 : 0));
        const [c1, ...rest] = counts;
        const w1 = (W - 2 * pad - gap * (c1 - 1)) / c1;
        const w2 = (W - rest.length * 2 * pad - (rest.length - 1) * between - rest.reduce((a, c) => a + gap * (c - 1), 0)) / rest.reduce((a, c) => a + c, 0);
        const th = (Ht - between) / 2 - 12 - 32 - 10 - lab - 14;
        const tw = Math.max(96, Math.floor(Math.min(w1, w2, th * 1.6, 380)));
        st.style.setProperty('--tw', tw + 'px');
        st.style.setProperty('--k', String((tw / 1280).toFixed(4)));
      }

      // ── The chosen Window comes forward: its picture grows from the card to the page ──
      function flyer(id) {
        const pic = host.querySelector(`[data-id="${id}"] .st-pic`), v = O.viewsOf(ctx, id)[0];
        if (!pic || !v) return null;
        const o = ctx.root.getBoundingClientRect(), r = pic.getBoundingClientRect(), pg = ctx.shell.page.rect();
        const f = document.createElement('div');
        f.className = 'st-fly'; f.setAttribute('data-heft', 'picture'); f.setAttribute('aria-hidden', 'true');
        const k = pg.width / 1280;
        f.style.cssText = `width:${pg.width}px;height:${pg.height}px`;
        f.innerHTML = `<div class="st-page" style="--k:${k.toFixed(4)};height:${Math.ceil(pg.height / k)}px">${Sites.forView(v)}</div>`;
        host.querySelector('.st').append(f);
        return { f, from: { x: r.left - o.left, y: r.top - o.top, s: r.width / pg.width }, to: { x: pg.x, y: pg.y, s: 1 } };
      }
      const at = (x, t) => `translate(${x.from.x + (x.to.x - x.from.x) * t}px, ${x.from.y + (x.to.y - x.from.y) * t}px) scale(${x.from.s + (x.to.s - x.from.s) * t})`;
      function fly(id, then) {
        const x = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : flyer(id);
        if (!x) return then();
        host.querySelector('.st').setAttribute('data-leaving', '');
        x.f.animate([{ transform: at(x, 0) }, { transform: at(x, 1) }], { duration: 440, easing: 'cubic-bezier(0.3, 1.42, 0.36, 1)', fill: 'forwards' }).finished.then(then);
      }

      function draw() {
        if (!S.on) { host.innerHTML = ''; return; }
        const q = host.querySelector('.st-q'), pos = q && document.activeElement === q ? q.selectionStart : null;
        host.innerHTML = stageHTML();
        layout();
        const q2 = host.querySelector('.st-q');
        if (q2 && !q2.disabled && !S.held && !S.mid) { q2.focus(); const p = pos ?? q2.value.length; q2.setSelectionRange(p, p); }
        else if (S.pick || S.missing) host.querySelector('.st')?.setAttribute('tabindex', '-1'), host.querySelector('.st')?.focus();
        if (S.mid) { const x = flyer(S.mid); if (x) { x.f.style.transform = at(x, 0.55); host.querySelector('.st').setAttribute('data-leaving', ''); } }
      }
      function grow(held) {
        const a = L.m.open ? L.answers()[L.m.sel] : null;
        Object.assign(S, { on: true, held, q: '', pick: null, pickSel: null, missing: false, mid: null, ghosts: false, sel: a?.kind === 'space' ? a.id : O.previous(ctx) });
        L.close();
        draw();
      }
      function step(d) { const f = flat(); if (!f.length) return; const i = f.indexOf(S.sel); S.sel = f[(i + d + f.length) % f.length]; draw(); }
      function stepRow(d) {
        const rs = rows().map(r => r.filter(matches)).filter(r => r.length);
        const ri = rs.findIndex(r => r.includes(S.sel)); if (ri < 0) return step(1);
        const r = rs[(ri + d + rs.length) % rs.length];
        S.sel = r[Math.min(rs[ri].indexOf(S.sel), r.length - 1)]; draw();
      }
      function commit() {
        if (S.pick) { if (S.pickSel) choose(S.pickSel); return; }
        if (S.missing) return;
        const id = S.sel; if (!id || !matches(id)) return;
        if (id === here()) return close();
        if (id.startsWith('g:')) {
          const p = proj(id.slice(2));
          if (p.archived) { S.missing = true; S.held = false; return draw(); }
          if (S.down) return;
          S.pick = p.id; S.pickSel = null; S.held = false; return draw();
        }
        fly(id, () => { S.on = false; draw(); L.go(id); });
      }
      function choose(profileId) {
        const id = ctx.shell.spaces.create({ project: S.pick, profile: profileId, name: proj(S.pick).name });
        S.pick = null; S.on = false; draw();
        if (id) L.go(id);
      }
      function restore() { const p = projectOfId(S.sel); S.missing = false; S.pick = p.id; ctx.toast(`${p.name} is restored. Choose where it lives.`); draw(); }

      host.addEventListener('input', e => {
        if (!e.target.matches('.st-q')) return;
        S.q = e.target.value; S.held = false;
        const f = flat(); S.sel = S.q.trim() === '' ? O.previous(ctx) : f[0] ?? null; draw();
      }, { signal: ctx.signal });
      host.addEventListener('keydown', e => {
        if (!S.on) return;
        if (S.pick) {
          const pr = ctx.data.profiles.find(p => p.mark === e.key.toUpperCase());
          if (pr && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); return choose(pr.id); }
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault(); const ids = ctx.data.profiles.map(p => p.id), i = ids.indexOf(S.pickSel);
            S.pickSel = ids[(i + (e.key === 'ArrowDown' ? 1 : i < 0 ? 0 : -1) + ids.length) % ids.length]; return draw();
          }
          if (e.key === 'Enter') { e.preventDefault(); commit(); }
          return;
        }
        if (S.missing && e.key === 'Enter') { e.preventDefault(); return restore(); }
        if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); stepRow(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); stepRow(-1); }
        else if (e.key === 'Enter') { e.preventDefault(); commit(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]');
        if (b) {
          const act = b.dataset.act;
          if (O.routeBandAct(ctx, act)) return;
          if (!host.contains(b)) return; // the one line handles its own buttons
          if (act === 'ghosts') { S.ghosts = true; return draw(); }
          if (act === 'retry') { S.down = L.m.down = false; O.runtime(ctx, false); return draw(); }
          if (act === 'restore') return restore();
          if (act === 'another') { S.missing = false; S.q = ''; S.sel = O.previous(ctx); return draw(); }
          return;
        }
        const c = e.target.closest('.st [data-slot], .st [data-id]'); if (!c) return;
        if (c.dataset.slot) return choose(c.dataset.slot);
        if (c.hasAttribute('data-off')) return;
        S.sel = c.dataset.id; S.held = false; commit();
      }, { signal: ctx.signal });

      return {
        setState(s) {
          H.cancel();
          O.runtime(ctx, s === 'runtime-down');
          S.down = L.m.down = s === 'runtime-down';
          band.innerHTML = '';
          Object.assign(S, { on: false, q: '', pick: null, pickSel: null, ghosts: false, missing: false, mid: null, held: false });
          draw();
          if (s === 'quiet') return L.close();
          if (s === 'after-same' || s === 'after-cross') { const id = s === 'after-same' ? 'studio-runtime' : 'personal-lisbon'; ctx.shell.spaces.activate(id); O.touch(id); return L.close(); }
          if (s === 'resolver') { ctx.shell.spaces.activate('personal-lisbon'); L.close(); band.innerHTML = O.routeBand(ctx); return; }
          if (s === 'open') { if (ctx.summonedBy === 'Alt+Tab' && !holdUsed) { holdUsed = true; return H.start(); } return L.open(); }
          grow(false);
          if (s === 'filter-cross') { S.q = 'lis'; S.sel = 'personal-lisbon'; }
          if (s === 'mid') { S.sel = 'personal-lisbon'; S.mid = 'personal-lisbon'; }
          if (s === 'first-space') { S.sel = 'g:talk'; S.pick = 'talk'; }
          if (s === 'missing') { S.q = 'brand'; S.sel = 'g:brand'; S.missing = true; }
          draw();
        },
        update() { O.touch(ctx.space.id); if (S.on) draw(); else if (L.m.open) L.draw(); },
        onKey(c) {
          if (c === 'Alt+Tab' || c === 'Alt+Shift+Tab') {
            const d = c === 'Alt+Tab' ? 1 : -1;
            if (H.tab(d)) return true;
            if (!L.m.open && !S.on) { H.start(); return true; }
            if (S.on) step(d); else L.step(d);
            return true;
          }
          if (c === 'Escape') {
            if (S.on) {
              if (S.pick) { S.pick = null; S.pickSel = null; return draw(), true; }
              if (S.missing) { S.missing = false; S.q = ''; S.sel = O.previous(ctx); return draw(), true; }
              if (S.q) { S.q = ''; S.sel = O.previous(ctx); return draw(), true; }
              close(); return true;
            }
            if (L.m.open) { if (!L.back()) close(); return true; }
            return false;
          }
          const r = ROWS.indexOf(c); if (r >= 0 && L.m.open) { L.row(r + 1); return true; }
          // Slot keys only while the switcher is open (synthesis § 4), so ⌥-digits keep typing characters elsewhere.
          const n = SLOTS.indexOf(c);
          if (n >= 0 && (L.m.open || S.on)) { const id = slotIds()[n]; if (id) { H.cancel(); if (S.on) { S.sel = id; S.held = false; commit(); } else L.go(id); } return true; }
          return false;
        },
        onKeyUp(c) { if (c === 'Alt') return H.release(); return false; },
        onCancel() { const held = H.active || L.m.held || S.held; H.cancel(); if (held) close(); },
        unmount() { H.cancel(); },
      };
    },
  });
})();
