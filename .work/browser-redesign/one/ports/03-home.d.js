// 03 Project Home · D Snapshot (Opus), ported to the one prototype. Reference port for wave 1.
// Round 1: 03-home/d-snapshot.html. Synthesis §4: keep the snapshot, cut the quantity (≤ 90 words, one hue,
// words instead of glyphs, ≤ 3 other Projects in one row), add the New View line (#4) and Pictures ▾ (#18).
// Opus fidelity pass (wave 1): picking another Project previews it (round 1: selecting is not activating) and names
// the space and Profile it opens in; Resume and Open are real tab and space switches; with the Runtime down the
// Project list is unknown, not shown.
(() => {
  const { esc, icon } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · Halden, back after 2 h' }, { id: 'bank', label: 'Re-entry · in the Bank review space' }, { id: 'first-tab', label: 'First new tab (New View not chosen)' },
    { id: 'selected', label: 'Selected · Lisbon (preview only)' }, { id: 'general', label: 'General space · no Project' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  // Runs and their results are the Runs feature of Acts (ADR-0034): with Runs or Acts off they are not mentioned at all.
  const attention = (ctx, a) => ({ decision: 'Needs a decision', monitoring: '', result: ctx.ai.on('runs') ? 'Result ready' : '', working: ctx.ai.on('runs') ? 'Run working' : '', quiet: '' })[a];
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const dest = (ctx, p) => { const space = ctx.data.spaces.find(s => s.id === p.defaultSpace); return { space, profile: ctx.data.profiles.find(x => x.id === space?.profile) }; };

  function snapshot(ctx, p) {
    const space = ctx.data.spaces.find(s => s.id === p.defaultSpace);
    const view = space?.project === p.id ? (ctx.data.views[space.id] ?? [])[0] : null;
    const pics = ctx.settings.get('home.pictures') === 'local';
    const pic = view && pics
      ? `<div class="hm-shot" data-heft="picture" aria-hidden="true"><div class="hm-shot-page">${Sites.forView(view)}</div></div>`
      : `<div class="hm-shot hm-shot-off" data-heft="picture"><span>${!pics ? 'Pictures are off. Your pages are still here.' : space?.project === p.id || !space ? 'No pages yet. Open a page in this space and it shows here.' : 'No picture: this Project has no space of its own.'}</span></div>`;
    return `<figure class="hm-snap">${pic}
      <figcaption>${view ? `<span>You left at 13:20 on <b data-heft="content">${esc(view.title)}</b>.</span>` : '<span>Nothing open yet.</span>'}
        <span class="hm-actions">${view && p.id === (ctx.project?.id ?? 'halden') ? `<button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${DuntonKit.kbd('↵')}</button>` : ''}
        <button type="button" class="dk-btn dk-quiet" data-act="pictures" aria-label="Pictures" aria-haspopup="menu">Pictures ${icon('chevron', 14)}</button></span></figcaption></figure>`;
  }
  function since(ctx, p, state) {
    if (state === 'runtime-down') return `<p class="hm-since">The Runtime is not answering, so changes since 13:20 are not known yet. Resume and browsing still work. <button type="button" class="dk-link" data-act="retry">Try again</button></p>`;
    if (p.id !== 'halden') return '';
    if (!ctx.ai.on('runs')) return `<p class="hm-since"><span class="hm-when">Since you left · 13:20 → 15:20</span> Andrei P. wrote in #halden-squad: vendor decision needed by Friday.</p>`;
    return `<p class="hm-since" data-ai-feature="runs"><span class="hm-when">Since you left · 13:20 → 15:20</span> Run r-412 finished with 3 findings and 1 proposal. <button type="button" class="dk-link" data-act="review">Review</button></p>`;
  }
  function others(ctx, current, state) {
    if (state === 'runtime-down') return `<p class="hm-others hm-label">Other Projects show when the Runtime answers. Your spaces still open as usual.</p>`;
    const list = ctx.data.projects.filter(p => !p.archived && p.id !== current).slice(0, 3);
    return `<nav class="hm-others" aria-label="Other Projects"><span class="hm-label">Other Projects</span><ul data-choice-set>${list.map(p => `<li><button type="button" data-open="${esc(p.id)}">${icon(p.glyph, 15)}<span data-heft="content">${esc(p.name)}</span>${attention(ctx, p.attention) ? `<em>${esc(attention(ctx, p.attention))}</em>` : ''}</button></li>`).join('')}</ul><button type="button" class="dk-link" data-act="all">All Projects</button></nav>`;
  }
  function head(ctx, p, extra = '') {
    // "AI in this Project" lives in the frame's one Project menu (API § 7), so Home draws no second menu.
    return `<header class="hm-head"><h1 tabindex="-1">${icon(p.glyph, 22)}<span data-heft="content">${esc(p.name)}</span></h1></header>
      <p class="hm-objective" data-heft="content">${esc(p.objective)}</p>${extra}`;
  }
  function footer(ctx, state) {
    const ex = ctx.settings.explain('newView');
    const show = state === 'first-tab' || (ex.from === 'default' && ctx.shell.newTabCount() >= 1 && ctx.shell.newTabCount() <= 3);
    if (!show || ctx.ask) return ''; // one ask per window: another view's question (an Arrival card) goes first
    // The button offers the other value, so it flips after a pick. No caption at the default value (§ 4).
    const other = ex.value === 'palette' ? { value: 'tab', label: 'Show Home instead' } : { value: 'palette', label: 'Use the palette over my page instead' };
    return `<footer class="hm-foot" data-setting-entry="newView">New tabs show ${esc(ex.label.replace(/^The /, 'the '))}${ex.source ? ` · ${esc(ex.source)}` : ''}. <button type="button" class="dk-link" data-act="nv-palette" data-value="${other.value}">${other.label}</button></footer>`;
  }
  // A preview: the picture of another Project, its destination named before anything opens.
  function preview(ctx, p, current) {
    const d = dest(ctx, p), own = d.space?.project === p.id;
    const where = `${esc(d.space?.name ?? 'General')} · ${esc(d.profile?.name ?? '')} Profile`;
    const note = `<p class="hm-note">Preview only. ${own ? `Opens its own window: <b>${where}</b>` : `No space of its own. Opens in <b>${where}</b>`}. Nothing opens until you choose.</p>`;
    return `${head(ctx, p, note)}${snapshot(ctx, p)}<p class="hm-pick"><button type="button" class="dk-btn dk-primary" data-act="activate" data-p="${esc(p.id)}">Open ${esc(p.name)}</button>
      ${current ? `<button type="button" class="dk-btn dk-quiet" data-act="back">Back to ${esc(proj(ctx, current).name)} ${DuntonKit.kbd('esc')}</button>` : ''}</p>${others(ctx, p.id, '')}`;
  }

  function render(ctx, state, m) {
    const r = ctx.root;
    let body;
    if (state === 'first-run') {
      body = `<section class="hm-empty"><h1 tabindex="-1">Your Projects will live here</h1><p>A Project keeps the pages, notes and decisions of one piece of work together. You can keep browsing without one.</p><button type="button" class="dk-btn dk-primary" data-act="new">New Project ${DuntonKit.kbd('⌥⌘N')}</button></section>`;
    } else if (m.sel && state !== 'runtime-down' && state !== 'missing' && state !== 'archived') {
      body = preview(ctx, proj(ctx, m.sel), state === 'general' ? null : (ctx.project?.id ?? 'halden'));
    } else if (state === 'general') {
      body = `<section class="hm-general"><h1 tabindex="-1">General · ${esc(DuntonKit.short(ctx.profile))}</h1><p>Everyday browsing on ${esc(DuntonKit.short(ctx.profile))}. Nothing here joins a Project unless you save it to one.</p>${others(ctx, null, state)}</section>`;
    } else if (state === 'missing') {
      const p = proj(ctx, 'runtime');
      body = `${head(ctx, p)}<section class="hm-problem" role="status"><p><b>This Project’s folder is missing.</b> It was in ~/Projects/async-runtime. Nothing was deleted from Dunton; its pages are still in the Async runtime space. Dunton did not pick another Project in its place.</p><button type="button" class="dk-btn dk-primary" data-act="find">Find the folder</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button></section>`;
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      body = `${head(ctx, p)}<section class="hm-problem" role="status"><p><b>Archived on 30 Sep.</b> Its notes and decisions are kept and can be read. Restore it to open its pages again.</p><button type="button" class="dk-btn dk-primary" data-act="restore">Restore Project</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button></section>`;
    } else if (state === 'created') {
      const p = { ...proj(ctx, 'talk'), name: 'Talk: local-first browsers' };
      body = `${head(ctx, p)}<p class="hm-receipt" role="status">Project created. Pages you open in this space now belong to it. <button type="button" class="dk-link" data-act="undo-create">Undo</button></p>${snapshot(ctx, { ...p, defaultSpace: 'none' })}`;
    } else {
      const p = proj(ctx, ctx.project?.id ?? 'halden') ?? proj(ctx, 'halden');
      body = `${head(ctx, p)}${snapshot(ctx, p)}${since(ctx, p, state)}${others(ctx, p.id, state)}`;
    }
    r.innerHTML = `<div class="hm">${body}${footer(ctx, state)}</div>`;
  }

  Dunton.view({
    id: '03-home', variant: 'd', name: 'Snapshot', familiar: 'safari', slot: 'page',
    states: STATES, quietState: 'reentry', taskState: 'reentry',
    settings: ['newView', 'home.pictures', 'ai.project', 'ai.space'],
    keys: ['Enter', 'Escape'],
    mount(ctx) {
      const m = { sel: null };
      const draw = () => render(ctx, ctx.state, m);
      const firstPage = () => ctx.shell.tabs.list().find(t => !t.view);
      const resume = () => { const t = firstPage(); if (t) ctx.shell.tabs.activate(t.id); else ctx.go('02-frame', { state: 'rest' }); };
      const select = id => { m.sel = id === (ctx.project?.id ?? null) ? null : id; draw(); ctx.root.querySelector('h1')?.focus();
        if (m.sel) { const p = proj(ctx, id), d = dest(ctx, p); ctx.announce(`${p.name}, preview. Opens in ${d.space?.name} on the ${d.profile?.name} Profile. Nothing opened.`); } };
      const activate = id => {
        const p = proj(ctx, id), d = dest(ctx, p);
        m.sel = null;
        if (d.space && d.space.id !== ctx.shell.spaces.current()) ctx.shell.spaces.activate(d.space.id);
        const t = d.space?.project === p.id ? firstPage() : null;
        if (t) ctx.shell.tabs.activate(t.id); else ctx.go('03-home', { state: d.space?.project ? 'reentry' : 'general' });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-open]'); if (!b) return;
        const act = b.dataset.act;
        if (b.dataset.open) return select(b.dataset.open);
        if (act === 'resume') return resume();
        if (act === 'activate') return activate(b.dataset.p);
        if (act === 'back') { m.sel = null; return draw(); }
        if (act === 'review') return ctx.go('17-workbench', {});
        if (act === 'new') return ctx.go('03-home', { state: 'created' });
        if (act === 'undo-create') return ctx.go('03-home', { state: 'first-run' });
        if (act === 'nv-palette') return ctx.settings.set('newView', b.dataset.value, { toast: b.dataset.value === 'palette' ? 'New tabs open the palette over your page' : 'New tabs show Home' });
        if (act === 'all') return ctx.summon('10-switcher', 'open') || undefined;
        if (act === 'pictures') {
          const v = ctx.settings.get('home.pictures');
          return ctx.openMenu([{ heading: ctx.settings.explain('home.pictures').text }, ...ctx.settings.values('home.pictures').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'home.pictures' }))], {
            at: b, label: 'Pictures', onPick: it => ctx.settings.set('home.pictures', it.value, { toast: it.value === 'off' ? 'Pictures on Home are off' : 'Pictures are kept on this Mac' }) });
        }
        ctx.toast({ find: 'Choose the folder in Finder', restore: 'Restored', retry: 'Still not answering' }[act] ?? 'Done');
      }, { signal: ctx.signal });
      for (const id of ['home.pictures', 'newView', 'ai.project', 'ai.space']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          m.sel = s === 'selected' ? 'lisbon' : null;
          if (s === 'general') ctx.shell.spaces.activate('studio-general');
          if (s === 'bank') ctx.shell.spaces.activate('studio-halden-review'); // the Halden Project's other space, where the bank work is
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape' && m.sel && ctx.state !== 'selected') { m.sel = null; draw(); return true; }
          if (c === 'Enter' && (document.activeElement === document.body || document.activeElement === ctx.root.querySelector('h1'))) {
            if (m.sel) activate(m.sel); else resume();
            return true;
          }
          return false;
        },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });
})();
