// 03 Project Home · A Memo (Fable), ported to the one prototype. Round 1: 03-home/a-memo.html.
// One column, memo order (B23-A): objective, where you left off, since you left, then the facts. Other Projects by
// need, three at a time. The frame owns the address field and the tabs; what was the right-hand rail is now three rows.
(() => {
  const { esc, icon, kbd, fav, short } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · Halden, back after 2 h' }, { id: 'first-tab', label: 'First new tab' },
    { id: 'selected', label: 'Selected · Lisbon (nothing opened)' }, { id: 'general', label: 'General space · no Project' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  const RANK = ['decision', 'result', 'working', 'monitoring', 'quiet'];
  // Runs are an Acts feature, Threads an Answers feature (ADR-0034): off means gone, so Run-derived attention falls back to quiet.
  const att = (ctx, p) => ((p.attention === 'result' || p.attention === 'working') && !ctx.ai.on('runs') ? 'quiet' : p.attention);
  const WORD = { decision: 'Needs a decision', result: 'Result ready', working: 'Run working', monitoring: 'Watching', quiet: '' };
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spaceOf = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const profileOf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const firstView = (ctx, p) => (ctx.data.views[p.defaultSpace] ?? [])[0];
  const ranked = ctx => ctx.data.projects.filter(p => !p.archived).sort((a, b) => RANK.indexOf(att(ctx, a)) - RANK.indexOf(att(ctx, b)));
  const where = (ctx, p) => { const s = spaceOf(ctx, p.defaultSpace); const pr = profileOf(ctx, s.profile); return `${s.name} · ${short(pr)}`; };

  function changes(ctx, p) {
    const out = []; const run = ctx.data.runs.find(r => r.project === p.id);
    if (p.attention === 'decision') out.push({ t: 'Needs a decision', d: p.why, act: 'Decide', go: 'decide', key: 'D' });
    if (ctx.ai.on('runs') && run?.state === 'result') out.push({ t: `Run ${run.id} finished`, d: `${run.title} · ${run.detail} · ${run.took}`, act: 'Review', go: 'review', key: 'R', ai: 'runs' });
    if (ctx.ai.on('runs') && run?.state === 'working') out.push({ t: `Run ${run.id} is working`, d: `${run.title} · ${run.detail}`, act: 'Watch', go: 'review', ai: 'runs' });
    if (p.attention === 'monitoring') out.push({ t: 'Watching', d: p.why, act: 'See listings', go: 'resume' });
    ctx.data.events.filter(e => e.project === p.id && !/^Run |^You left/.test(e.what)).forEach(e => out.push({ t: e.what, d: `at ${e.at}` }));
    if (ctx.ai.on('threads')) ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).forEach(t => out.push({ t: t.title, d: `Thread · ${t.messages} messages · ${t.last}`, act: 'Open Thread', go: 'thread', ai: 'threads' }));
    if (!out.length) out.push({ t: 'Nothing new', d: p.why });
    return out;
  }

  let shownId = 'halden'; let selected = null; let createOpen = false; // my own model: which Project the memo shows, which row is selected, the create form

  function header(ctx, p) {
    const aiShown = ctx.project && (ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off');
    return `<header class="hm-head"><div class="hm-crumb" data-text="meta">${icon(p.glyph, 15)}<span data-heft="content">${esc(p.name)}</span><span>·</span><span>${esc(where(ctx, p))}</span><span>·</span><span>last here ${esc(p.last)}</span></div>
      <button type="button" class="dk-iconbtn" data-act="home-menu" aria-label="Home menu" aria-haspopup="menu" data-ai-shown="${aiShown ? 1 : 0}">${icon('more')}</button></header>
      <h1 class="hm-obj" tabindex="-1" data-heft="content">${esc(p.objective)}</h1>`;
  }
  function resume(ctx, p) {
    const v = firstView(ctx, p); const s = spaceOf(ctx, p.defaultSpace);
    if (!v) return `<p class="hm-resume hm-none">No pages open in ${esc(s.name)} yet.</p>`;
    const pic = ctx.settings.get('home.pictures') === 'local' ? `<div class="hm-shot" data-heft="picture" aria-hidden="true"><div class="hm-shot-page">${Sites.forView(v)}</div></div>` : '';
    return `<div class="hm-resume">${pic}<div class="hm-what"><div class="hm-t">${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></div><div data-text="meta">Where you left off · ${p.counts.views} Views kept in <span data-heft="content">${esc(s.name)}</span></div></div>
      <button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${kbd('↵')}</button></div>`;
  }
  function since(ctx, p, state) {
    if (state === 'runtime-down') return '';
    const rows = changes(ctx, p);
    return `<section class="hm-since" aria-labelledby="hm-since-h"><h2 id="hm-since-h" data-text="meta">Since you left · ${esc(p.last)}</h2><ul>${rows.map(c => `<li ${c.ai ? `data-ai-feature="${c.ai}"` : ''}><div><div class="hm-t">${esc(c.t)}</div><div data-text="meta">${esc(c.d)}</div></div>${c.act ? `<button type="button" class="dk-btn" data-act="${c.go}">${esc(c.act)}</button>` : ''}</li>`).join('')}</ul></section>`;
  }
  function facts(ctx, p) {
    if (ctx.interfaceLevel === 'minimal') return '';
    const run = ctx.ai.on('runs') ? ctx.data.runs.find(r => r.project === p.id && r.state === 'result') : null;
    return `<p class="hm-facts" data-text="meta">${run ? `<span data-ai-feature="runs">Last receipt · Run ${esc(run.id)} · ${esc(run.took)} · ${run.sources} sources</span> · ` : ''}${p.counts.sources} sources · ${p.counts.decisions} decisions · <button type="button" class="dk-link" data-act="files">Project files</button></p>`;
  }
  function others(ctx, current) {
    const list = ranked(ctx).filter(p => p.id !== current).slice(0, 3);
    return `<nav class="hm-others" aria-labelledby="hm-oth-h"><h2 id="hm-oth-h" data-text="meta">Other Projects, by need</h2>
      <ul role="listbox" aria-label="Other Projects" data-choice-set>${list.map(p => `<li role="option" tabindex="${selected === p.id || (!selected && p === list[0]) ? 0 : -1}" data-id="${esc(p.id)}" aria-selected="${selected === p.id}">${icon(p.glyph, 15)}<span class="hm-n" data-heft="content">${esc(p.name)}</span>${WORD[att(ctx, p)] ? `<em>${esc(WORD[att(ctx, p)])}</em>` : ''}<span class="hm-w" data-text="meta">${esc(where(ctx, p))}</span></li>`).join('')}</ul>
      ${selected ? selNote(ctx) : ''}<p class="hm-othfoot"><button type="button" class="dk-link" data-act="all">All Projects</button> · <button type="button" class="dk-link" data-act="new">New Project</button> ${kbd('⌥⌘N')}</p></nav>`;
  }
  function selNote(ctx) {
    const p = proj(ctx, selected); if (!p) return '';
    const s = spaceOf(ctx, p.defaultSpace); const same = s.id === ctx.space?.id;
    return `<p class="hm-sel" role="status"><b data-heft="content">${esc(p.name)}</b> is selected. Nothing opened yet. It opens ${same ? 'here' : `in a Window for <span data-heft="content">${esc(s.name)}</span> on the ${esc(short(profileOf(ctx, s.profile)))} Profile`}.
      <button type="button" class="dk-btn dk-primary" data-act="activate" data-id="${esc(p.id)}">Open ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="deselect">Keep looking</button></p>`;
  }
  const createForm = () => `<form class="hm-create" novalidate><label>Name<input name="name" required maxlength="80"></label><label>Objective · one sentence, what done looks like<textarea name="objective" rows="2" required></textarea></label><p class="hm-err" role="alert" hidden></p>
    <p class="hm-cact"><button type="submit" class="dk-btn dk-primary">Create Project ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="cancel-create">Not now</button><span data-text="meta" class="hm-cst"></span></p></form>`;

  function render(ctx, state) {
    let body;
    if (state === 'first-run') {
      body = `<section class="hm-note"><h1 tabindex="-1">Keep a piece of work in a Project</h1><p>A Project holds the pages, notes and decisions for one goal. It lives on this Mac as plain files, and it is never a sign-in: your Profiles stay as they are. You can keep browsing without one.</p>
        <p><button type="button" class="dk-btn dk-primary" data-act="new">Create a Project ${kbd('⌥⌘N')}</button></p>${createOpen ? createForm() : ''}</section>`;
    } else if (state === 'general') {
      const views = ctx.shell.tabs.list().filter(t => t.url);
      body = `<section class="hm-note"><h1 tabindex="-1"><span data-heft="content">General</span> · ${esc(short(ctx.profile))}</h1><p>This space has no Project. Nothing here is captured unless you say so.</p></section>
        ${views.length ? `<section class="hm-since"><h2 data-text="meta">Open here · ${views.length} tabs</h2><ul>${views.slice(0, 4).map(t => `<li><div><div class="hm-t">${fav(t.site)}<span data-heft="content">${esc(t.title)}</span></div></div><button type="button" class="dk-btn" data-act="tab" data-id="${esc(t.id)}">Open</button></li>`).join('')}</ul></section>` : ''}${others(ctx, null)}`;
    } else if (state === 'runtime-down') {
      body = `<section class="hm-note"><h1 tabindex="-1">Projects can’t load right now</h1><p>The Runtime stopped answering at 15:18. Nothing was lost: Project records are on disk and your tabs are untouched. Browsing works as usual.</p>
        <dl class="hm-verdicts"><div><dt data-text="meta">Browser</dt><dd>OK · pages, Profiles, downloads</dd></div><div><dt data-text="meta">Runtime</dt><dd>Unreachable since 15:18</dd></div></dl>
        <p><button type="button" class="dk-btn dk-primary" data-act="retry">Try again ${kbd('R')}</button><button type="button" class="dk-btn dk-quiet" data-act="log">Open the Runtime log</button></p><p data-text="meta">The Project list is not empty, it is unknown. It fills when the Runtime answers.</p></section>`;
    } else if (state === 'missing') {
      const p = proj(ctx, 'halden');
      body = `${header(ctx, p)}<section class="hm-problem" role="status"><p><b>This Project isn’t where it was.</b> Its folder was moved or removed outside Dunton (~/Projects/halden-onboarding). Nothing is substituted: this space keeps its ${p.counts.views} tabs and its Studio Profile as they are.</p>
        <p><button type="button" class="dk-btn dk-primary" data-act="find">Locate the folder</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button><button type="button" class="dk-btn dk-quiet" data-act="resume">Keep browsing</button></p></section>${others(ctx, p.id)}`;
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      body = `${header(ctx, p)}<section class="hm-problem" role="status"><p><b>Archived on 30 Sep.</b> Its ${p.counts.sources} sources and decisions are kept read-only. Nothing happens until you choose.</p>
        <p><button type="button" class="dk-btn dk-primary" data-act="restore">Restore Project</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button></p></section>${others(ctx, p.id)}`;
    } else if (state === 'created') {
      const p = proj(ctx, 'talk');
      body = `${header(ctx, p)}<div class="hm-tape" role="status"><div class="hm-lc">created</div><div><span data-heft="content">${esc(p.name)}</span> · prj_7k2m9q</div><div>space · none yet · opens in <span data-heft="content">${esc(spaceOf(ctx, ctx.space?.id ?? 'studio-general')?.name ?? 'General')}</span> on the ${esc(short(ctx.profile))} Profile when you open it</div></div>
        <p><button type="button" class="dk-btn dk-primary" data-act="resume">Start in this space ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="undo-create">Undo</button></p>`;
    } else {
      if (state === 'selected') selected = 'lisbon';
      const p = proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      body = `${header(ctx, p)}${resume(ctx, p)}${since(ctx, p, state)}${facts(ctx, p)}${others(ctx, p.id)}${createOpen ? createForm() : ''}`;
    }
    ctx.root.innerHTML = `<div class="hm">${body}</div>`;
  }

  function go(ctx, act, p) {
    const tabs = ctx.shell.tabs; const v = firstView(ctx, p);
    const openTab = pick => { const t = tabs.list().find(pick); if (t) tabs.activate(t.id); ctx.go('02-frame', { state: 'rest' }); };
    if (act === 'resume') return openTab(t => v && t.url === v.url);
    if (act === 'decide') return openTab(t => t.site === 'persona');
    if (act === 'thread') return openTab(t => t.site === 'claude' || t.site === 'chatgpt');
    if (act === 'review') return ctx.go('17d-run-review', {});
  }
  function activate(ctx, p) {
    selected = null; shownId = p.id;
    ctx.shell.spaces.activate(p.defaultSpace);
    ctx.go('03-home', { state: 'reentry' });
  }
  function homeMenu(ctx, at) {
    const S = ctx.settings; const items = [];
    items.push({ heading: `New tabs show · ${S.explain('newView').text}` }, ...S.values('newView').map(o => ({ label: o.label, role: 'menuitemradio', checked: S.get('newView') === o.value, row: 'newView', value: o.value, setting: 'newView' })));
    items.push('separator', { heading: `Pictures on Home · ${S.explain('home.pictures').text}` }, ...S.values('home.pictures').map(o => ({ label: o.label, role: 'menuitemradio', checked: S.get('home.pictures') === o.value, row: 'home.pictures', value: o.value, setting: 'home.pictures' })));
    if (at.dataset.aiShown === '1') {
      const off = S.get('ai.project') === 'off';
      items.push('separator', { heading: `AI in this Project: ${S.explain('ai.project').text.replace('Same as Profile', `Same as ${short(ctx.profile)}`)}` },
        off ? { label: 'Change in Settings', act: 'settings' } : { label: 'Turn off AI in this Project', act: 'ai-off', setting: 'ai.project' });
    }
    ctx.openMenu(items, { at, label: 'Home', onPick: it => {
      if (it.act === 'settings') return ctx.openSettings({ setting: 'ai.project' });
      if (it.act === 'ai-off') return S.set('ai.project', 'off', { toast: 'AI is off in this Project' });
      if (it.row === 'newView') return S.set('newView', it.value, { toast: `New tabs show ${S.labelOf('newView', it.value).toLowerCase()}` });
      if (it.row === 'home.pictures') return S.set('home.pictures', it.value, { toast: it.value === 'off' ? 'Pictures on Home are off' : 'Pictures are kept on this Mac' });
    } });
  }

  Dunton.view({
    id: '03-home', variant: 'a', name: 'Memo', familiar: 'new', slot: 'page',
    states: STATES, quietState: 'reentry', taskState: 'reentry',
    settings: ['newView', 'home.pictures', 'ai.project'],
    keys: ['Enter', 'R', 'D', 'Escape', 'Alt+Meta+N'],
    mount(ctx) {
      const draw = () => render(ctx, ctx.state);
      const current = () => proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [role=option]'); if (!b) return;
        if (b.matches('[role=option]')) { selected = b.dataset.id; draw(); ctx.root.querySelector(`[role=option][data-id="${selected}"]`)?.focus(); return; }
        const act = b.dataset.act;
        if (['resume', 'decide', 'thread', 'review'].includes(act)) return go(ctx, act, current());
        if (act === 'tab') { ctx.shell.tabs.activate(b.dataset.id); return ctx.go('02-frame', { state: 'rest' }); }
        if (act === 'activate') return activate(ctx, proj(ctx, b.dataset.id));
        if (act === 'deselect') { selected = null; return draw(); }
        if (act === 'all') return void ctx.summon('10-switcher');
        if (act === 'home-menu') return homeMenu(ctx, b);
        if (act === 'new') { createOpen = true; draw(); return ctx.root.querySelector('input[name=name]')?.focus(); }
        if (act === 'cancel-create') { createOpen = false; draw(); return ctx.root.querySelector('h1')?.focus(); }
        if (act === 'undo-create') { ctx.toast('Project removed'); return ctx.go('03-home', { state: 'reentry' }); }
        if (act === 'files') return ctx.go('26-vault', {});
        if (act === 'retry') return ctx.toast('Still not answering. Browsing works as usual.');
        if (act === 'log') return ctx.openSettings({ search: 'Runtime' });
        if (act === 'restore') { ctx.toast('Tessellate brand refresh restored', { undo: () => ctx.go('03-home', { state: 'archived' }) }); return ctx.go('03-home', { state: 'reentry' }); }
        if (act === 'find') return ctx.toast('Choose the folder in Finder');
      }, { signal: ctx.signal });
      ctx.root.addEventListener('submit', e => {
        e.preventDefault(); const f = e.target; const name = f.name.value.trim(), obj = f.objective.value.trim(); const err = f.querySelector('.hm-err');
        if (name.length < 3 || obj.length < 12) { err.hidden = false; err.textContent = name.length < 3 ? 'Give the Project a name of at least 3 characters.' : 'Write the objective as one sentence.'; return; }
        err.hidden = true; f.querySelector('.hm-cst').textContent = 'Creating…'; f.querySelectorAll('button,input,textarea').forEach(x => { x.disabled = true; });
        setTimeout(() => { createOpen = false; ctx.announce(`Project ${name} created`); ctx.go('03-home', { state: 'created' }); }, 600);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        const opt = e.target.closest?.('[role=option]'); if (!opt) return;
        const opts = [...ctx.root.querySelectorAll('[role=option]')]; const i = opts.indexOf(opt);
        if (e.key === 'ArrowDown') { opts[Math.min(i + 1, opts.length - 1)]?.focus(); e.preventDefault(); }
        else if (e.key === 'ArrowUp') { opts[Math.max(i - 1, 0)]?.focus(); e.preventDefault(); }
        else if (e.key === ' ') { selected = opt.dataset.id; draw(); ctx.root.querySelector(`[role=option][data-id="${selected}"]`)?.focus(); e.preventDefault(); }
        else if (e.key === 'Enter') { activate(ctx, proj(ctx, opt.dataset.id)); e.preventDefault(); }
      }, { signal: ctx.signal });
      for (const id of ['home.pictures', 'newView', 'ai.project']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          if (s !== 'selected') selected = null; if (s !== 'first-run' && s !== 'reentry') createOpen = false;
          if (s === 'general') ctx.shell.spaces.activate('studio-general');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' });
          draw();
        },
        update: draw,
        onKey(c) {
          const ae = document.activeElement; const typing = /INPUT|TEXTAREA/.test(ae?.tagName ?? '') || ae?.closest?.('[role=menu]');
          if (c === 'Alt+Meta+N') { createOpen = true; draw(); ctx.root.querySelector('input[name=name]')?.focus(); return true; }
          if (typing) return false;
          const st = ctx.state; const onPage = ae === document.body || ae?.closest?.('[data-surface="page"]');
          if (c === 'Escape') { if (selected || createOpen) { selected = null; createOpen = false; draw(); return true; } return false; }
          if (!onPage || ae?.closest?.('[role=option], button, a')) return false;
          if (c === 'Enter' && ['reentry', 'first-tab', 'selected', 'created'].includes(st)) { go(ctx, 'resume', current()); return true; }
          if (c === 'R' && st === 'runtime-down') { ctx.toast('Still not answering. Browsing works as usual.'); return true; }
          if (c === 'R' && ctx.ai.on('runs') && ['reentry', 'first-tab'].includes(st)) { go(ctx, 'review', current()); return true; }
          if (c === 'D' && ['reentry', 'first-tab'].includes(st) && current().attention === 'decision') { go(ctx, 'decide', current()); return true; }
          return false;
        },
        unmount() { ctx.shell.status({ runtimeProblem: false }); },
      };
    },
  });
})();
