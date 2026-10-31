// 03 Project Home · F Pinned Home (Opus), ported to the one prototype.
// Round 1: 03-home/f-pinned-home.html. Home is the fixed, pinned View of a Project space, read decision-first: the open
// decision with what you have for it (source quotes in italic on the source ground), then since you left, Resume and
// the other Projects. In the General space, Home lists your Projects by need and names where each one opens.
// Port changes (contract and page budget; removed or merged, never hidden): round 1's own palette is now the frame's
// (New tabs show "The palette over my page" summons 07-command and pins this Home), so its "where it opens" list moved
// to the General Home and to the other-Projects rows; the Working Set chips (they repeat the tabs), the facts row and
// the Vault line are removed; other Projects are capped at 3 plus "All Projects"; attention glyphs became words.
(() => {
  const { esc, icon, kbd } = DuntonKit;
  const STATES = [
    { id: 'home', label: 'Home · Halden, back after 2 h' }, { id: 'first-tab', label: 'First new tab (New View not chosen)' },
    { id: 'selected', label: 'Selected · Lisbon (nothing opened)' }, { id: 'general', label: 'General space · Projects by need' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  const ORDER = ['decision', 'result', 'working', 'monitoring', 'quiet'];
  const eff = (ctx, a) => ((a === 'result' || a === 'working') && !ctx.ai.on('runs') ? 'quiet' : a);
  const word = (ctx, a) => ({ decision: 'Needs a decision', result: 'Result ready', working: 'Run working', monitoring: 'Watching', quiet: '' })[eff(ctx, a)];
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const ranked = ctx => ctx.data.projects.filter(p => !p.archived).sort((a, b) => ORDER.indexOf(eff(ctx, a.attention)) - ORDER.indexOf(eff(ctx, b.attention)));
  const dest = (ctx, p) => { const space = ctx.data.spaces.find(s => s.id === p.defaultSpace); return { space, profile: ctx.data.profiles.find(x => x.id === space?.profile), own: space?.project === p.id }; };
  const c = s => `<span data-heft="content">${esc(s)}</span>`;

  function newViewLine(ctx, state) {
    const ex = ctx.settings.explain('newView');
    const show = state === 'first-tab' || (ex.from === 'default' && ctx.shell.newTabCount() >= 1 && ctx.shell.newTabCount() <= 3);
    return show ? `<p class="ph-nv" data-setting-entry="newView">New tabs show ${esc(ex.label)} · ${esc(ex.source)}. <button type="button" class="dk-link" data-act="nv-palette">Use the palette over my page instead</button> and keep this Home as a pinned tab.</p>` : '';
  }
  function head(ctx, p, { kick, title, sub, flag } = {}) {
    const aiShown = p && !title && (ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off');
    return `<header class="ph-head"><p class="ph-kick" data-text="meta">${kick ?? `${esc(ctx.space?.name ?? '')} · ${esc(DuntonKit.short(ctx.profile))} Profile · Home · last here 2 h ago`}${flag ? ` · <b>${esc(flag)}</b>` : ''}</p>
      <div class="ph-title"><h1 tabindex="-1">${p && !title ? `${icon(p.glyph, 24)}${c(p.name)}` : esc(title)}</h1>${aiShown ? `<button type="button" class="dk-iconbtn" data-act="project-menu" aria-label="Project menu" aria-haspopup="menu">${icon('more')}</button>` : ''}</div>
      ${sub ?? (p ? `<p class="ph-obj" data-heft="content">${esc(p.objective)}</p>` : '')}</header>`;
  }
  // The decision, with what you have for it. Quotes are source material (italic, source ground, [S#]); the Run's
  // proposal is generated text (roman, a "not reviewed" tag) and exists only with Runs on.
  function lead(ctx, p) {
    const kn = (k, w) => ctx.data.knowledge.find(x => x.kind === k && x.title.startsWith(w));
    const s1 = kn('finding', 'Persona'), s2 = kn('finding', 'Onfido'), q = kn('question', 'Does');
    return `<section class="ph-lead" aria-label="Waiting on you"><p class="ph-lbl">Waiting on you · open since 21 Oct</p><h2>${c(p.why)}</h2>
      <p class="ph-have">What you have so far</p>
      <blockquote class="ph-src">${c(s1.title)}<cite data-text="meta"><b>[S1]</b> ${esc(s1.meta)}</cite></blockquote>
      <blockquote class="ph-src">${c(s2.title)}<cite data-text="meta"><b>[S2]</b> ${esc(s2.meta)}</cite></blockquote>
      ${ctx.ai.on('runs') ? '<p class="ph-gen" data-ai-feature="runs"><span class="ph-tag">Proposal · not reviewed</span> Run r-412 says [S2] is out of date: the new Onfido pricing page lists monthly plans.</p>' : ''}
      <p class="ph-open">Still open: ${c(q.title)} <span class="ph-dim">· since 21 Oct</span></p>
      <p class="ph-acts">${ctx.ai.on('runs') ? '<button type="button" class="dk-btn" data-act="review" data-ai-feature="runs">Review r-412 first</button>' : ''}<button type="button" class="dk-btn dk-primary" data-act="decide">Decide</button></p></section>`;
  }
  function since(ctx) {
    const ev = Object.fromEntries(ctx.data.events.filter(e => e.project === 'halden').map(e => [e.at, e.what]));
    const rows = [`<li><span class="ph-t" data-text="meta">14:58</span>${c(ev['14:58'])}</li>`,
      ctx.ai.on('runs') ? `<li data-ai-feature="runs"><span class="ph-t" data-text="meta">13:47</span>${esc(ev['13:47'])}. <button type="button" class="dk-link" data-act="review">Review</button></li>` : ''].join('');
    return `<section><h2>Since you left · 13:20 → 15:20</h2><ul class="ph-rows">${rows}</ul><p class="ph-dim">That’s everything since you left.</p></section>`;
  }
  function pickUp(ctx) {
    const t = ctx.shell.tabs.list().find(x => !x.view);
    if (!t) return '';
    return `<section><h2>Pick up</h2><div class="ph-res">${t.site ? DuntonKit.fav(t.site) : ''}<span class="ph-res-t"><b data-heft="content">${esc(t.title)}</b><span class="ph-dim" data-text="meta" data-heft="content">${esc(t.url)}</span></span><button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${kbd('↵')}</button></div></section>`;
  }
  // A Project row names where it opens. The first click selects it and says so; a second click, or ↵, opens it.
  function projRow(ctx, p, m, full) {
    const d = dest(ctx, p), sel = m.sel === p.id;
    const where = `${esc(d.space?.name ?? 'General')} · ${esc(d.profile?.name ?? '')}`;
    return `<li><button type="button" data-open="${esc(p.id)}" aria-pressed="${sel}">${icon(p.glyph, 15)}<span class="ph-pn">${c(p.name)}${full ? `<span class="ph-dim" data-text="meta">Opens in ${where}</span>` : ''}</span>${word(ctx, p.attention) ? `<em>${esc(word(ctx, p.attention))}</em>` : ''}</button>
      ${sel ? `<p class="ph-dest" aria-live="polite">${d.own ? 'Opens its own window' : 'No space of its own. Opens in'}: <b>${where} Profile</b> <span class="ph-dim">· ${esc(d.profile?.account ?? '')}</span> <button type="button" class="dk-btn dk-primary" data-act="activate" data-p="${esc(p.id)}">Open ${kbd('↵')}</button></p>` : ''}</li>`;
  }
  function others(ctx, current, m) {
    const list = ranked(ctx).filter(p => p.id !== current).slice(0, 3);
    return `<nav class="ph-others" aria-label="Other Projects"><h2>Other Projects</h2><ul data-choice-set>${list.map(p => projRow(ctx, p, m, false)).join('')}</ul><button type="button" class="dk-link" data-act="all">All Projects</button></nav>`;
  }

  function render(ctx, state, m) {
    const here = proj(ctx, ctx.project?.id ?? 'halden') ?? proj(ctx, 'halden');
    let main = '', side = '';
    if (state === 'first-run') {
      main = `<div class="ph-first"><p class="ph-word" aria-hidden="true">dunton</p><h1 tabindex="-1">No Projects yet</h1><p class="ph-obj">A Project keeps the pages, notes and decisions of one piece of work together. You don’t need one to browse.</p><button type="button" class="dk-btn dk-primary" data-act="new">New Project ${kbd('⌥⌘N')}</button></div>`;
    } else if (state === 'created') {
      main = `${head(ctx, null, { kick: `General · ${esc(DuntonKit.short(ctx.profile))} Profile`, title: 'Your first Project', sub: '' })}
        <div class="ph-receipt" role="status"><p class="ph-made">created</p><p data-text="meta">Project · <b data-heft="content">Talk: local-first browsers</b></p><p data-text="meta">Kept on this Mac · space: none yet</p></div>
        <p class="ph-obj"><b>Selected, not opened.</b> It has no space yet, so it opens in General · ${esc(DuntonKit.short(ctx.profile))}.</p>
        <p class="ph-acts"><button type="button" class="dk-btn dk-primary" data-act="open-general">Open in General</button><button type="button" class="dk-btn dk-quiet" data-act="undo-create">Undo</button></p>`;
    } else if (state === 'general') {
      main = `${head(ctx, null, { kick: `General · ${esc(DuntonKit.short(ctx.profile))} Profile · no Project`, title: `General · ${DuntonKit.short(ctx.profile)}`, sub: '<p class="ph-obj">Everyday browsing here stays browsing. Your Projects, by what needs you, and where each one opens:</p>' })}
        <ul class="ph-all" data-choice-set aria-label="Projects, by what needs you">${ranked(ctx).map(p => projRow(ctx, p, m, true)).join('')}</ul>`;
    } else if (state === 'runtime-down') {
      main = `${head(ctx, null, { title: ctx.space?.name ?? 'Halden onboarding', sub: '<p class="ph-obj">Project details wait for the Runtime. Browsing does not.</p>' })}
        <div class="ph-verdicts" role="status"><p><b>Browsing works.</b> Your tabs, sign-ins, search and downloads are fine.</p><p><b>The Runtime is not answering</b> since 15:18. Nothing saved is lost. <button type="button" class="dk-link" data-act="retry">Try again</button></p></div>`;
      side = `${pickUp(ctx)}<p class="ph-dim">Other Projects show when the Runtime answers.</p>`;
    } else if (state === 'missing') {
      main = m.detached
        ? head(ctx, null, { title: `${ctx.space?.name ?? 'Halden onboarding'} · no Project`, sub: '<p class="ph-obj">This space keeps its tabs and its Profile, with no Project.</p>' })
        : `${head(ctx, null, { kick: `${esc(ctx.space?.name ?? '')} · Home`, title: 'This space’s Project can’t be found', sub: '<p class="ph-obj">Dunton did not pick a replacement.</p>' })}
          <div class="ph-verdicts" role="status"><p><b>What happened.</b> ${esc(ctx.space?.name ?? 'This space')} was linked to a Project the Runtime no longer has. It may have been deleted on another device, or its folder moved.</p><p><b>What is safe.</b> Your tabs here and everything on the ${esc(DuntonKit.short(ctx.profile))} Profile are untouched.</p>
          <p class="ph-acts"><button type="button" class="dk-btn dk-primary" data-act="all">Choose another Project</button><button type="button" class="dk-btn dk-quiet" data-act="detach">Keep this space without a Project</button></p></div>`;
      side = m.detached ? '' : pickUp(ctx);
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      main = m.restored
        ? head(ctx, p, { kick: 'General · Studio Profile · Home' })
        : `${head(ctx, p, { kick: 'General · Studio Profile · Home', flag: 'Archived 30 Sep · read-only' })}<div class="ph-verdicts" role="status"><p><b>Archived on 30 Sep.</b> Its notes and decisions are kept and can be read. Nothing new is saved into it.</p>
          <p class="ph-acts"><button type="button" class="dk-btn dk-primary" data-act="restore">Restore Project</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button></p></div>`;
    } else {
      main = `${head(ctx, here)}${here.id === 'halden' ? lead(ctx, here) : `<section class="ph-lead"><p class="ph-lbl">${esc(word(ctx, here.attention) || 'Nothing waiting')}</p><h2>${c(here.why)}</h2></section>`}`;
      side = `${here.id === 'halden' ? since(ctx) : ''}${pickUp(ctx)}${others(ctx, here.id, m)}`;
    }
    ctx.root.innerHTML = `<div class="ph"><div class="ph-in${side ? '' : ' ph-one'}">${newViewLine(ctx, state)}<div class="ph-main">${main}</div>${side ? `<aside class="ph-side">${side}</aside>` : ''}</div></div>`;
  }

  Dunton.view({
    id: '03-home', variant: 'f', name: 'Pinned Home', familiar: 'arc', slot: 'page',
    states: STATES, quietState: 'home', taskState: 'home',
    settings: ['newView', 'ai.project'], notOffered: { 'home.pictures': 'keeps no pictures' },
    keys: ['Enter', 'Escape', 'Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5', 'Control+6', 'Alt+Meta+N'],
    mount(ctx) {
      const m = { sel: null, detached: false, restored: false };
      const draw = () => render(ctx, ctx.state, m);
      const firstPage = () => ctx.shell.tabs.list().find(t => !t.view);
      const resume = () => { const t = firstPage(); if (t) ctx.shell.tabs.activate(t.id); else ctx.go('02-frame', { state: 'rest' }); };
      const activate = id => {
        const p = proj(ctx, id), d = dest(ctx, p);
        m.sel = null;
        if (d.space && d.space.id !== ctx.shell.spaces.current()) ctx.shell.spaces.activate(d.space.id);
        const t = d.own ? firstPage() : null;
        if (t) ctx.shell.tabs.activate(t.id); else ctx.go('03-home', { state: d.own ? 'home' : 'general' });
      };
      const select = id => {
        if (m.sel === id) return activate(id);
        m.sel = id; draw();
        ctx.root.querySelector(`[data-open="${id}"]`)?.focus();
        const p = proj(ctx, id), d = dest(ctx, p);
        ctx.announce(`${p.name} selected. Opens in ${d.space?.name} on the ${d.profile?.name} Profile. Press Enter to open.`);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-open]'); if (!b) return;
        if (b.dataset.open) return select(b.dataset.open);
        const act = b.dataset.act;
        if (act === 'resume') return resume();
        if (act === 'activate') return activate(b.dataset.p);
        if (act === 'review' || act === 'decide') return ctx.go('17-workbench', {});
        if (act === 'all') return ctx.summon('10-switcher', 'open') || undefined;
        if (act === 'new') return ctx.go('03-home', { state: 'created' });
        if (act === 'undo-create') return ctx.go('03-home', { state: 'first-run' });
        if (act === 'open-general') return ctx.go('03-home', { state: 'general' });
        if (act === 'nv-palette') return ctx.settings.set('newView', 'palette', { toast: 'New tabs open the palette over your page' });
        if (act === 'detach') { m.detached = true; draw(); return ctx.toast('This space keeps its tabs, with no Project', { undo: () => { m.detached = false; draw(); } }); }
        if (act === 'restore') { m.restored = true; draw(); return ctx.toast('Tessellate brand refresh is open again', { undo: () => { m.restored = false; draw(); } }); }
        if (act === 'retry') return ctx.toast('The Runtime is still not answering');
        if (act === 'project-menu') {
          const off = ctx.settings.get('ai.project') === 'off';
          const text = ctx.settings.explain('ai.project').text.replace('Same as Profile', `Same as ${DuntonKit.short(ctx.profile)}`);
          return ctx.openMenu([{ heading: `AI in this Project: ${text}` }, off ? { label: 'Change in Settings', act: 'settings' } : { label: 'Turn off AI in this Project', act: 'ai-off', setting: 'ai.project' }], {
            at: b, label: 'Project', onPick: it => (it.act === 'settings' ? ctx.openSettings({ setting: 'ai.project' }) : ctx.settings.set('ai.project', 'off', { toast: 'AI is off in this Project' })) });
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const all = [...ctx.root.querySelectorAll('[data-open]')], i = all.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length].focus();
      }, { signal: ctx.signal });
      for (const id of ['newView', 'ai.project']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          Object.assign(m, { sel: s === 'selected' ? 'lisbon' : null, detached: false, restored: false });
          if (s === 'general') ctx.shell.spaces.activate('studio-general');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(combo) {
          if (combo === 'Escape') { if (m.sel) { m.sel = null; draw(); return true; } return false; }
          if (combo === 'Alt+Meta+N') { ctx.go('03-home', { state: 'created' }); return true; }
          if (combo.startsWith('Control+')) {
            const list = ctx.state === 'general' ? ranked(ctx) : ranked(ctx).filter(p => p.id !== ctx.project?.id).slice(0, 3);
            const p = list[+combo.slice(8) - 1];
            if (!p || ['first-run', 'created', 'runtime-down', 'missing', 'archived'].includes(ctx.state)) return false;
            m.sel = p.id; draw(); ctx.root.querySelector(`[data-open="${p.id}"]`)?.focus();
            return true;
          }
          if (combo === 'Enter') {
            const a = document.activeElement;
            if (a === document.body || a === ctx.root.querySelector('h1')) { if (m.sel) activate(m.sel); else resume(); return true; }
          }
          return false;
        },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
