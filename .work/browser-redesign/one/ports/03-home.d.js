// 03 Project Home · D Snapshot (Opus), ported to the one prototype. Reference port for wave 1.
// Round 1: 03-home/d-snapshot.html. Synthesis §4: keep the snapshot, cut the quantity (≤ 90 words, one hue,
// words instead of glyphs, ≤ 3 other Projects in one row), add the New View line (#4) and Pictures ▾ (#18).
// Opus fidelity pass (wave 1): picking another Project previews it (round 1: selecting is not activating) and names
// the space and Profile it opens in; Resume and Open are real tab and space switches; with the Runtime down the
// Project list is unknown, not shown.
(() => {
  const { esc, icon } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · Onboarding redesign, back after 2 h' }, { id: 'bank', label: 'Re-entry · in the Bank review space' }, { id: 'first-tab', label: 'First new tab (New View not chosen)' },
    { id: 'selected', label: 'Selected · House hunt (preview only)' }, { id: 'general', label: 'General space · no Project (the plain start page)' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  // Runs and their results are the Runs feature of Acts (ADR-0034): with Runs or Acts off they are not mentioned at all.
  const attention = (ctx, a) => ({ decision: 'Needs a decision', monitoring: '', result: ctx.ai.on('runs') ? 'Result ready' : '', working: ctx.ai.on('runs') ? 'Run working' : '', quiet: '' })[a];
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const dest = (ctx, p) => { const space = ctx.data.spaces.find(s => s.id === p.defaultSpace); return { space, profile: ctx.data.profiles.find(x => x.id === space?.profile) }; };

  // UX build 2 (P4): Home is a Dunton page on the shared template (core/pages.css): house glyph · its heading, one status
  // line, sections split by space. In a Project space the heading, and so the tab, is the Project's name (ux3 cleanup;
  // FF6 had said "Home"). In a space with no Project Home is a plain start page: the last page and Resume, nothing
  // about Projects (UX build 4: Projects are subtle, never a mode; the place decides, not a setting). Pictures moved off the Resume row into the picture's own "···" (OP15); "All Projects" is the last
  // chip. One verb to go back: Resume when there is a page to go back to, Open when there is none (OP6).
  const projectsOn = ctx => !!ctx.project;
  const lastPage = (ctx, p) => {
    const space = ctx.data.spaces.find(s => s.id === p.defaultSpace);
    return space?.project === p.id ? (ctx.data.views[space.id] ?? [])[0] ?? null : null;
  };
  const pictureMenu = `<button type="button" class="dk-iconbtn hm-pic-more" data-act="pictures" aria-label="Pictures of your pages" aria-haspopup="menu">${icon('more', 16)}</button>`;
  function snapshot(ctx, p, { resume = true } = {}) {
    const view = p ? lastPage(ctx, p) : (ctx.data.views[ctx.space?.id] ?? [])[0] ?? null;
    const pics = ctx.settings.get('home.pictures') === 'local';
    const pic = view && pics
      ? `<div class="hm-shot" data-heft="picture" aria-hidden="true"><div class="hm-shot-page">${Sites.forView(view)}</div></div>`
      : `<div class="hm-shot hm-shot-off" data-heft="picture"><span>${!pics ? 'Pictures are off. Your pages are still here.' : 'No pages yet. Open a page in this space and it shows here.'}</span></div>`;
    return `<figure class="hm-snap"><div class="hm-pic">${pic}${pictureMenu}</div>
      <figcaption>${view ? `<span>You left at 13:20 on <b data-heft="content">${esc(view.title)}</b>.</span>` : '<span>Nothing open yet.</span>'}
        ${view && resume ? `<span class="hm-actions"><button type="button" class="dk-btn dk-primary" data-act="resume">Resume</button>${DuntonKit.kbd('↵')}</span>` : ''}</figcaption></figure>`;
  }
  function since(ctx, p, state) {
    if (state === 'runtime-down') return `<p class="hm-since">The Runtime is not answering, so changes since 13:20 are not known yet. Resume and browsing still work. <button type="button" class="dk-link" data-act="retry">Try again</button></p>`;
    if (p.id !== 'halden') return '';
    if (!ctx.ai.on('runs')) return `<p class="hm-since"><span class="hm-when" data-text="meta">Since you left at 13:20</span> Andrei P. wrote in #halden-squad: vendor decision needed by Friday.</p>`;
    return `<p class="hm-since" data-ai-feature="runs"><span class="hm-when" data-text="meta">Since you left at 13:20</span> A Run finished with 3 findings and 1 proposal. <button type="button" class="dk-btn dk-quiet" data-act="review">Review</button></p>`;
  }
  function others(ctx, current, state) {
    if (state === 'runtime-down') return `<p class="hm-others hm-label">Other Projects show when the Runtime answers. Your spaces still open as usual.</p>`;
    const list = ctx.data.projects.filter(p => !p.archived && p.id !== current).slice(0, 3);
    const chip = (attrs, inner) => `<li><button type="button" ${attrs}>${inner}</button></li>`;
    return `<section class="dn-page-section hm-others" aria-labelledby="hm-others-h"><h2 id="hm-others-h">Other Projects</h2><ul data-choice-set>${list.map(p => chip(`data-open="${esc(p.id)}"`, `${icon(p.glyph, 15)}<span data-heft="content">${esc(p.name)}</span>${attention(ctx, p.attention) ? `<em>${esc(attention(ctx, p.attention))}</em>` : ''}`)).join('')}${chip('data-act="all"', 'All Projects')}</ul></section>`;
  }
  // What the Project holds (ux3 FA1): its spaces with their open tabs, and what it keeps. The switcher's first row
  // ("Open <Project>") lands here, so this section comes before the picture: a Project you open shows its contents.
  function holds(ctx, p) {
    const here = ctx.shell.spaces.current();
    const tabsOf = sid => (sid === here ? ctx.shell.tabs.list().filter(t => !t.view) : ctx.data.views[sid] ?? []);
    const rows = ctx.shell.spaces.list().filter(s => s.project === p.id).map(s => {
      const pr = ctx.data.profiles.find(x => x.id === s.profile), tabs = tabsOf(s.id), cur = s.id === here;
      const twin = ctx.data.spaces.some(x => x.id !== s.id && x.name === s.name && x.profile !== s.profile); // the Profile's name only when it tells spaces apart (R-ux6-S1-1)
      const names = tabs.slice(0, 3).map(t => `<span data-heft="content">${esc(t.title)}</span>`).join(', ') + (tabs.length > 3 ? ` and ${tabs.length - 3} more` : ''); // titles hold " · " themselves
      return `<li class="hm-space"><div class="hm-space-main"><p><b data-heft="content">${esc(s.name)}</b> <span class="hm-meta" data-text="meta">${twin ? `${esc(DuntonKit.short(pr))} · ` : ''}${tabs.length === 1 ? '1 tab' : `${tabs.length} tabs`}${cur ? ' · you are here' : ''}</span></p><p class="hm-tabs" data-text="meta">${names || 'No tabs open'}</p></div>${cur ? '' : `<button type="button" class="dk-btn" data-space="${esc(s.id)}" aria-label="Go to ${esc(s.name)}">Go there</button>`}</li>`;
    }).join('');
    const c = p.counts ?? {}, threads = ctx.ai.on('threads') && c.threads ? ` · <span data-ai-feature="threads">${c.threads === 1 ? '1 Thread' : `${c.threads} Threads`}</span>` : '';
    return `<section class="dn-page-section hm-holds" aria-labelledby="hm-holds-h"><h2 id="hm-holds-h"><span>What <span data-heft="content">${esc(p.name)}</span> holds</span></h2><ul>${rows}</ul>
      <p class="hm-kept"><span>Notes and sources: ${c.sources ?? 0} sources · ${c.decisions ?? 0} decisions${threads}</span><button type="button" class="dk-btn dk-quiet" data-act="knowledge">Open Knowledge</button></p></section>`;
  }
  // The template's title row: house glyph · the heading. A Project's page is titled with the Project's name, so its tab
  // says which Project it is (ux3 cleanup); with no Project it is "Home". The status line says the rest.
  const title = (status = '', p = null) => `<header class="dn-page-title">${icon('house', 20)}<h1 tabindex="-1">${p ? `<span data-heft="content">${esc(p.name)}</span>` : 'Home'}</h1></header>${status ? `<p class="dn-page-status">${status}</p>` : ''}`;
  const projectLine = p => `<span data-heft="content">${esc(p.objective)}</span>`;
  function footer(ctx, state) {
    const ex = ctx.settings.explain('newView');
    const show = state === 'first-tab' || (ex.from === 'default' && ctx.shell.newTabCount() >= 1 && ctx.shell.newTabCount() <= 3);
    if (!show || ctx.ask) return ''; // one ask per window: another view's question (an Arrival card) goes first
    // The button offers the other value, so it flips after a pick. No caption at the default value (§ 4).
    const other = ex.value === 'palette' ? { value: 'tab', label: 'Show Home instead' } : { value: 'palette', label: 'Show the palette instead' };
    return `<footer class="hm-foot" data-setting-entry="newView"><span>New tabs show ${esc(ex.label.replace(/^The /, 'the '))}${ex.source ? ` · ${esc(ex.source)}` : ''}.</span><button type="button" class="dk-btn dk-quiet" data-act="nv-palette" data-value="${other.value}">${other.label}</button></footer>`;
  }
  // A preview: another Project's picture, with where it opens named before anything opens.
  function preview(ctx, p, current) {
    const d = dest(ctx, p), own = d.space?.project === p.id, page = own ? lastPage(ctx, p) : null;
    const where = `${esc(d.profile?.name ?? '')} · ${esc(d.space?.name ?? 'General')}`;
    const note = `<p class="dn-page-section-note">Preview only. ${own ? `Opens in <b>${where}</b>` : `No space of its own. Opens in <b>${where}</b>`}. Nothing opens until you choose.</p>`;
    const go = { label: `${page ? 'Resume' : 'Open'} ${p.name}`, act: 'activate', attr: `data-p="${esc(p.id)}"` };
    return `<section class="dn-page-section" aria-labelledby="hm-prev-h"><h2 id="hm-prev-h">${icon(p.glyph, 16)}<span data-heft="content">${esc(p.name)}</span></h2>${note}
      ${snapshot(ctx, p, { resume: false })}<div class="dn-page-actions">${DuntonKit.buttons({ secondary: current ? { label: 'Cancel', act: 'back' } : null, primary: go })}</div></section>${others(ctx, p.id, '')}`;
  }

  function render(ctx, state, m) {
    const r = ctx.root;
    let body;
    if (!projectsOn(ctx)) {
      // A space with no Project: a plain start page. The last page and Resume; no Project, no Other Projects.
      body = `${title()}${snapshot(ctx, null)}`;
    } else if (state === 'first-run') {
      body = `${title()}<section class="dn-page-section hm-empty" aria-labelledby="hm-empty-h"><h2 id="hm-empty-h">Your Projects will live here</h2><p>A Project keeps the pages, notes and decisions of one piece of work together. You can keep browsing without one.</p><div class="dn-page-actions"><button type="button" class="dk-btn dk-primary" data-act="new">New Project</button>${DuntonKit.kbd('⌥⌘N')}</div></section>`;
    } else if (m.sel && state !== 'runtime-down' && state !== 'missing' && state !== 'archived') {
      const cur = ctx.project.id;
      body = `${title(projectLine(proj(ctx, cur)), proj(ctx, cur))}${preview(ctx, proj(ctx, m.sel), cur)}`;
    } else if (state === 'missing') {
      const p = proj(ctx, 'runtime');
      body = `${title(projectLine(p), p)}<section class="dn-page-section hm-problem" role="status"><p><b>This Project’s folder is missing.</b> It was in ~/Projects/async-runtime. Nothing was deleted from Dunton; its pages are still in the Sync engine space. Dunton did not pick another Project in its place.</p>${DuntonKit.buttons({ secondary: { label: 'Choose another Project', act: 'all' }, primary: { label: 'Find the folder', act: 'find' } })}</section>`;
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      body = `${title(projectLine(p), p)}<section class="dn-page-section hm-problem" role="status"><p><b>Archived on 30 Sep.</b> Its notes and decisions are kept and can be read. Restore it to open its pages again.</p>${DuntonKit.buttons({ secondary: { label: 'Choose another Project', act: 'all' }, primary: { label: 'Restore Project', act: 'restore' } })}</section>`;
    } else if (state === 'created') {
      const p = { ...proj(ctx, 'talk'), name: 'Talk: local-first browsers' };
      body = `${title('Pages you open in this space now belong to it.', p)}${snapshot(ctx, { ...p, defaultSpace: 'none' })}`;
    } else {
      const p = proj(ctx, ctx.project?.id ?? 'halden') ?? proj(ctx, 'halden');
      body = `${title(projectLine(p), p)}${since(ctx, p, state)}${holds(ctx, p)}${snapshot(ctx, p)}${others(ctx, p.id, state)}`;
    }
    r.innerHTML = `<div class="dn-page hm"><div class="dn-page-body">${body}${footer(ctx, state)}</div></div>`;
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
        const b = e.target.closest('[data-act], [data-open], [data-space]'); if (!b) return;
        const act = b.dataset.act;
        if (b.dataset.open) return select(b.dataset.open);
        if (b.dataset.space) return ctx.shell.spaces.activate(b.dataset.space);
        if (act === 'knowledge') return ctx.go('16-knowledge', {});
        if (act === 'resume') return resume();
        if (act === 'activate') return activate(b.dataset.p);
        if (act === 'back') { m.sel = null; return draw(); }
        if (act === 'review') return ctx.go('17-workbench', {});
        if (act === 'new') return ctx.go('03-home', { state: 'created' });
        if (act === 'nv-palette') return ctx.settings.set('newView', b.dataset.value, { toast: b.dataset.value === 'palette' ? 'New tabs open the palette over your page' : 'New tabs show Home' });
        if (act === 'all') return ctx.summon('10-switcher', 'open') || undefined;
        if (act === 'pictures') {
          const v = ctx.settings.get('home.pictures');
          return ctx.openMenu([{ heading: ctx.settings.explain('home.pictures').text }, ...ctx.settings.values('home.pictures').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'home.pictures' }))], {
            at: b, label: 'Pictures of your pages', onPick: it => ctx.settings.set('home.pictures', it.value, { toast: it.value === 'off' ? 'Pictures on Home are off' : 'Pictures are kept on this Mac' }) });
        }
        ctx.toast({ find: 'Choose the folder in Finder', restore: 'Restored', retry: 'Still not answering' }[act] ?? 'Done');
      }, { signal: ctx.signal });
      for (const id of ['home.pictures', 'newView', 'ai.project', 'ai.space']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          m.sel = s === 'selected' ? 'lisbon' : null;
          if (s === 'general' || s === 'first-tab') ctx.shell.spaces.activate('studio-general'); // a first new tab is in a plain space: Home is the plain start page (UX build 4)
          if (s === 'bank') ctx.shell.spaces.activate('studio-halden-review'); // the Onboarding redesign Project's other space, where the bank work is
          if (s === 'created' && projectsOn(ctx)) ctx.toast('Project created', { undo: () => ctx.go('03-home', { state: 'first-run' }) }); // a plain receipt is the toast (T3)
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
