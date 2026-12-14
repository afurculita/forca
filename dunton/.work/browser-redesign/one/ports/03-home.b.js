// 03 Project Home · B Switchboard (Fable), ported to the one prototype. Round 1: 03-home/b-switchboard.html.
// Home is a board laid over the page you would land on: the Project's resume point, what needs you, and the other
// Projects, each a row. Esc lifts the board and the page is simply there; ⇧⌘H brings it back over any page (a summon).
// Cut to the overlay budget: no objective paragraph on the board (it is on the Project's page), at most two
// "since you left" rows, three other Projects, and fewer still when the window is narrower than 1000 px.
(() => {
  const { esc, icon, kbd, fav, short } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · KYC flow, back after 2 h' }, { id: 'first-tab', label: 'First new tab' },
    { id: 'selected', label: 'Selected · House hunt (nothing opened)' }, { id: 'general', label: 'General space · no Project' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
    { id: 'lifted', label: 'Board lifted (Esc) · the page beneath' },
  ];
  const RANK = ['decision', 'result', 'working', 'monitoring', 'quiet'];
  const att = (ctx, p) => ((p.attention === 'result' || p.attention === 'working') && !ctx.ai.on('runs') ? 'quiet' : p.attention);
  const NEEDS_YOU = { decision: 'Needs a decision', result: 'Result ready' }; // a word only when a Project needs you
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spaceOf = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const profileOf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const firstView = (ctx, p) => (ctx.data.views[p.defaultSpace] ?? [])[0];
  const ranked = ctx => ctx.data.projects.filter(p => !p.archived).sort((a, b) => RANK.indexOf(att(ctx, a)) - RANK.indexOf(att(ctx, b)));
  const narrow = ctx => ctx.shell.page.rect().width < 1000;
  const where = (ctx, p) => { const s = spaceOf(ctx, p.defaultSpace); return `<span data-heft="content">${esc(s.name)}</span> · <span data-heft="content">${esc(short(profileOf(ctx, s.profile)))}</span>`; };

  function changes(ctx, p) {
    const out = []; const run = ctx.data.runs.find(r => r.project === p.id);
    if (p.attention === 'decision') out.push({ t: 'Needs a decision', d: p.why, act: 'Decide', go: 'decide' });
    if (ctx.ai.on('runs') && run?.state === 'result') out.push({ t: `Run ${run.id} finished`, d: `${run.detail} · ${run.took}`, act: 'Review', go: 'review', ai: 'runs' });
    if (ctx.ai.on('runs') && run?.state === 'working') out.push({ t: `Run ${run.id} is working`, d: run.detail, act: 'Watch', go: 'review', ai: 'runs' });
    if (p.attention === 'monitoring') out.push({ t: 'Watching', d: p.why, act: 'See listings', go: 'resume' });
    ctx.data.events.filter(e => e.project === p.id && !/^Run |^You left/.test(e.what)).forEach(e => out.push({ t: e.what, d: `at ${e.at}` }));
    if (ctx.ai.on('threads')) ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).forEach(t => out.push({ t: t.title, d: `Thread · ${t.messages} messages · ${t.last}`, act: 'Open Thread', go: 'thread', ai: 'threads' }));
    if (!out.length) out.push({ t: 'Nothing new', d: p.why });
    return out.slice(0, narrow(ctx) ? 1 : 2);
  }

  let shownId = 'halden'; let selected = null; let createOpen = false;

  const menuBtn = ctx => { const aiShown = ctx.project && (ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off'); return `<button type="button" class="dk-iconbtn hm-menu" data-act="home-menu" aria-label="Home menu" aria-haspopup="menu" data-ai-shown="${aiShown ? 1 : 0}">${icon('more')}</button>`; };
  const h1 = (ctx, p) => `<h1 class="hm-h" tabindex="-1">${icon(p.glyph, 16)}<span data-heft="content">${esc(p.name)}</span></h1>${menuBtn(ctx)}`;
  function brief(ctx, p, state) {
    const v = firstView(ctx, p);
    return `<section class="hm-brief">${h1(ctx, p)}
      ${v ? `<div class="hm-resume"><div class="hm-t">${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></div><button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${kbd('↵')}</button></div>` : ''}
      ${state === 'runtime-down' ? '' : `<ul class="hm-since" aria-label="Since you left">${changes(ctx, p).map(c => `<li ${c.ai ? `data-ai-feature="${c.ai}"` : ''}><div><div class="hm-t">${esc(c.t)}</div><div data-text="meta">${esc(c.d)}</div></div>${c.act ? `<button type="button" class="dk-btn" data-act="${c.go}">${esc(c.act)}</button>` : ''}</li>`).join('')}</ul>`}
    </section>`;
  }
  function others(ctx, current) {
    const list = narrow(ctx) ? [] : ranked(ctx).filter(p => p.id !== current).slice(0, 3);
    return `<nav class="hm-others" aria-label="Other Projects"><ul role="listbox" aria-label="Other Projects, by need" data-choice-set>${list.map(p => `<li role="option" tabindex="${selected === p.id || (!selected && p === list[0]) ? 0 : -1}" data-id="${esc(p.id)}" aria-selected="${selected === p.id}">${icon(p.glyph, 15)}<span class="hm-n" data-heft="content">${esc(p.name)}</span>${NEEDS_YOU[att(ctx, p)] ? `<em>${esc(NEEDS_YOU[att(ctx, p)])}</em>` : ''}<span class="hm-w" data-text="meta">${where(ctx, p)}</span></li>`).join('')}</ul>
      ${selected ? selNote(ctx) : ''}<p class="hm-more"><button type="button" class="dk-btn dk-quiet" data-act="all">All Projects</button><button type="button" class="dk-btn dk-quiet" data-act="new">New Project ${kbd('⌥⌘N')}</button></p></nav>`;
  }
  function selNote(ctx) {
    const p = proj(ctx, selected); if (!p) return '';
    const s = spaceOf(ctx, p.defaultSpace); const same = s.id === ctx.space?.id;
    return `<p class="hm-sel" role="status"><b data-heft="content">${esc(p.name)}</b> is selected. Nothing opened yet. It opens ${same ? 'here' : `in a Window for <span data-heft="content">${esc(s.name)}</span> on the ${esc(short(profileOf(ctx, s.profile)))} Profile`}.
      <button type="button" class="dk-btn dk-quiet" data-act="deselect">Keep looking</button><button type="button" class="dk-btn dk-primary" data-act="activate" data-id="${esc(p.id)}">Open ${kbd('↵')}</button></p>`;
  }
  const createForm = () => `<form class="hm-create" novalidate><label>Name<input name="name" required maxlength="80"></label><label>Objective · one sentence, what done looks like<textarea name="objective" rows="2" required></textarea></label><p class="hm-err" role="alert" hidden></p>
    <p class="hm-cact"><button type="button" class="dk-btn dk-quiet" data-act="cancel-create">Not now</button><button type="submit" class="dk-btn dk-primary">Create Project ${kbd('↵')}</button><span data-text="meta" class="hm-cst"></span></p></form>`;
  const note = (ctx, h, p, acts) => `<section class="hm-note"><h1 class="hm-h" tabindex="-1">${h}</h1>${menuBtn(ctx)}<p>${p}</p><p class="hm-acts">${acts}</p></section>`;

  function render(ctx, state) {
    if (state === 'lifted') { ctx.root.innerHTML = `<div class="hm-strip" role="status"><span data-text="meta">Home is one key away</span><button type="button" class="dk-btn dk-quiet" data-act="show">Show Home ${kbd('⇧⌘H')}</button></div>`; return; }
    let body;
    if (state === 'first-run') body = note(ctx, 'Keep a piece of work in a Project', 'A Project holds the pages, notes and decisions for one goal. It lives on this Mac as plain files, and it is never a sign-in: your Profiles stay as they are. You can keep browsing without one.', `<button type="button" class="dk-btn dk-primary" data-act="new">Create a Project ${kbd('⌥⌘N')}</button>`) + (createOpen ? createForm() : '');
    else if (state === 'general') body = note(ctx, `<span data-heft="content">General</span> · ${esc(short(ctx.profile))}`, 'This space has no Project. Nothing here is captured unless you say so. Esc lifts this board.', '') + others(ctx, null);
    else if (state === 'runtime-down') body = note(ctx, 'Projects can’t load right now', 'The Runtime stopped answering at 15:18. Nothing was lost: Project records are on disk and your tabs are untouched. Browser: OK. Runtime: unreachable since 15:18. The Project list is not empty, it is unknown.', `<button type="button" class="dk-btn dk-quiet" data-act="lift">Keep browsing</button><button type="button" class="dk-btn dk-primary" data-act="retry">Try again ${kbd('R')}</button>`);
    else if (state === 'missing') { const p = proj(ctx, 'halden'); body = note(ctx, `<span data-heft="content">${esc(p.name)}</span> isn’t where it was`, `Its folder was moved or removed outside Dunton (~/Projects/halden-onboarding). Nothing is substituted: this space keeps its ${p.counts.views} tabs and its Studio Profile as they are.`, `<button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button><button type="button" class="dk-btn dk-quiet" data-act="lift">Keep browsing</button><button type="button" class="dk-btn dk-primary" data-act="find">Locate the folder</button>`) + others(ctx, p.id); }
    else if (state === 'archived') { const p = proj(ctx, 'brand'); body = note(ctx, `<span data-heft="content">${esc(p.name)}</span> · archived on 30 Sep`, `Its ${p.counts.sources} sources and decisions are kept read-only. Nothing happens until you choose.`, `<button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button><button type="button" class="dk-btn dk-primary" data-act="restore">Restore Project</button>`) + others(ctx, p.id); }
    else if (state === 'created') { const p = proj(ctx, 'talk'); body = `${h1(ctx, p)}<div class="hm-tape" role="status"><div class="hm-lc">created</div><div>prj_7k2m9q · space · none yet · opens in <span data-heft="content">${esc(ctx.space?.name ?? 'General')}</span> on the ${esc(short(ctx.profile))} Profile when you open it</div></div><p class="hm-acts"><button type="button" class="dk-btn dk-quiet" data-act="undo-create">Undo</button><button type="button" class="dk-btn dk-primary" data-act="lift">Start in this space ${kbd('↵')}</button></p>`; }
    else {
      if (state === 'selected') selected = 'lisbon';
      const p = proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      body = brief(ctx, p, state) + others(ctx, p.id) + (createOpen ? createForm() : '');
    }
    ctx.root.innerHTML = `<div class="hm-board dk-sheet ${ctx.settings.get('home.pictures') === 'off' ? 'hm-opaque' : ''}" role="group" aria-label="Home">${body}</div>${ctx.settings.get('home.pictures') === 'off' ? '<div class="hm-paper" aria-hidden="true"></div>' : ''}`;
  }

  function go(ctx, act, p) {
    const tabs = ctx.shell.tabs; const v = firstView(ctx, p);
    const openTab = pick => { const t = tabs.list().find(pick); if (t) tabs.activate(t.id); ctx.go('02-frame', { state: 'rest' }); };
    if (act === 'resume') return openTab(t => v && t.url === v.url);
    if (act === 'decide') return openTab(t => t.site === 'persona');
    if (act === 'thread') return openTab(t => t.site === 'claude' || t.site === 'chatgpt');
    if (act === 'review') return ctx.go('17d-run-review', {});
  }
  function lift(ctx) { if (ctx.summoned) return ctx.close(); ctx.go('03-home', { state: 'lifted' }); }
  function activate(ctx, p) { selected = null; shownId = p.id; ctx.shell.spaces.activate(p.defaultSpace); ctx.go('03-home', { state: 'reentry' }); }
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
      if (it.row === 'home.pictures') return S.set('home.pictures', it.value, { toast: it.value === 'off' ? 'Pictures on Home are off: the page beneath is covered' : 'The page beneath shows through again' });
    } });
  }

  Dunton.view({
    id: '03-home', variant: 'b', name: 'Switchboard', familiar: 'arc', slot: 'overlay',
    states: STATES, quietState: 'reentry', taskState: 'reentry',
    settings: ['newView', 'home.pictures', 'ai.project'],
    keys: ['Enter', 'Escape', 'R', 'D', 'Alt+Meta+N', 'Shift+Meta+H'],
    summonKeys: ['Shift+Meta+H'], summonState: 'reentry',
    mount(ctx) {
      const draw = () => render(ctx, ctx.state);
      const current = () => proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [role=option]'); if (!b) return;
        if (b.matches('[role=option]')) { selected = b.dataset.id; draw(); ctx.root.querySelector(`[role=option][data-id="${selected}"]`)?.focus(); return; }
        const act = b.dataset.act;
        if (['resume', 'decide', 'thread', 'review'].includes(act)) return go(ctx, act, current());
        if (act === 'activate') return activate(ctx, proj(ctx, b.dataset.id));
        if (act === 'deselect') { selected = null; return draw(); }
        if (act === 'all') return void ctx.summon('10-switcher');
        if (act === 'home-menu') return homeMenu(ctx, b);
        if (act === 'lift') return lift(ctx);
        if (act === 'show') return ctx.go('03-home', { state: 'reentry' });
        if (act === 'new') { createOpen = true; draw(); return ctx.root.querySelector('input[name=name]')?.focus(); }
        if (act === 'cancel-create') { createOpen = false; draw(); return ctx.root.querySelector('h1')?.focus(); }
        if (act === 'undo-create') { ctx.toast('Project removed'); return ctx.go('03-home', { state: 'reentry' }); }
        if (act === 'retry') return ctx.toast('Still not answering. Browsing works as usual.');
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
          if (c === 'Shift+Meta+H') { if (ctx.state === 'lifted') { ctx.go('03-home', { state: 'reentry' }); return true; } (ctx.root.querySelector('h1') ?? ctx.root.querySelector('.hm-board'))?.focus(); return true; }
          if (c === 'Escape') { if (createOpen || selected) { createOpen = false; selected = null; draw(); return true; } if (ctx.state === 'lifted') return false; lift(ctx); return true; }
          if (typing) return false;
          const st = ctx.state; const onBoard = ae === document.body || ctx.root.contains(ae);
          if (!onBoard || ae?.closest?.('[role=option], button, a')) return false;
          if (c === 'Enter' && ['reentry', 'first-tab', 'selected'].includes(st)) { go(ctx, 'resume', current()); return true; }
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
