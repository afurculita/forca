// 03 Project Home · C Just type (Fable), ported to the one prototype. Round 1: 03-home/c-just-type.html.
// A fresh tab is almost blank: the frame's address field takes focus, and one desk line says what waits in the Project
// (Resume ↵, Details ↓). The six Projects are small tiles under it, ranked by need, with a peek on hover or focus and
// ⌃1–6 to open. The round-1 "Where to?" field and the Project strip were chrome; the frame owns both now.
(() => {
  const { esc, icon, kbd, fav, short } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · one line' }, { id: 'first-tab', label: 'First new tab' }, { id: 'details', label: 'Re-entry · details open (↓)' },
    { id: 'selected', label: 'Selected · Lisbon (nothing opened)' }, { id: 'general', label: 'General space · no Project' },
    { id: 'first-run', label: 'First run · no Projects' }, { id: 'created', label: 'Project created' },
    { id: 'runtime-down', label: 'Runtime unavailable' }, { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  const RANK = ['decision', 'result', 'working', 'monitoring', 'quiet'];
  const att = (ctx, p) => ((p.attention === 'result' || p.attention === 'working') && !ctx.ai.on('runs') ? 'quiet' : p.attention);
  const WORD = { decision: 'Needs a decision', result: 'Result ready', working: 'Run working', monitoring: 'Watching', quiet: '' };
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spaceOf = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const profileOf = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const firstView = (ctx, p) => (ctx.data.views[p.defaultSpace] ?? [])[0];
  const ranked = ctx => ctx.data.projects.filter(p => !p.archived).sort((a, b) => RANK.indexOf(att(ctx, a)) - RANK.indexOf(att(ctx, b)));
  const where = (ctx, p) => { const s = spaceOf(ctx, p.defaultSpace); return `${s.name} · ${short(profileOf(ctx, s.profile))}`; };

  function changes(ctx, p) {
    const out = []; const run = ctx.data.runs.find(r => r.project === p.id);
    if (p.attention === 'decision') out.push({ t: 'Needs a decision', d: p.why, act: 'Decide', go: 'decide' });
    if (ctx.ai.on('runs') && run?.state === 'result') out.push({ t: `Run ${run.id} finished`, d: `${run.title} · ${run.detail} · ${run.took}`, act: 'Review', go: 'review', ai: 'runs' });
    if (ctx.ai.on('runs') && run?.state === 'working') out.push({ t: `Run ${run.id} is working`, d: `${run.title} · ${run.detail}`, act: 'Watch', go: 'review', ai: 'runs' });
    if (p.attention === 'monitoring') out.push({ t: 'Watching', d: p.why, act: 'See listings', go: 'resume' });
    ctx.data.events.filter(e => e.project === p.id && !/^Run |^You left/.test(e.what)).forEach(e => out.push({ t: e.what, d: `at ${e.at}` }));
    if (ctx.ai.on('threads')) ctx.data.threads.filter(t => t.project === p.id).slice(0, 1).forEach(t => out.push({ t: t.title, d: `Thread · ${t.messages} messages · ${t.last}`, act: 'Open Thread', go: 'thread', ai: 'threads' }));
    if (!out.length) out.push({ t: 'Nothing new', d: p.why });
    return out;
  }
  // The desk line: at most three short facts after the Project name.
  function phrases(ctx, p) {
    const run = ctx.ai.on('runs') ? ctx.data.runs.find(r => r.project === p.id) : null; const out = [];
    if (p.attention === 'decision') out.push('needs a decision');
    if (run?.state === 'result') out.push(`Run ${run.id} ready`); else if (run?.state === 'working') out.push(`Run ${run.id} working`);
    if (p.attention === 'monitoring' || att(ctx, p) === 'quiet') out.push(p.why.toLowerCase());
    out.push(`${p.counts.views} Views kept`);
    return out.slice(0, 3);
  }

  let shownId = 'halden'; let selected = null; let open = false; let createOpen = false;

  const menuBtn = ctx => { const aiShown = ctx.project && (ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off'); return `<button type="button" class="dk-iconbtn" data-act="home-menu" aria-label="Home menu" aria-haspopup="menu" data-ai-shown="${aiShown ? 1 : 0}">${icon('more')}</button>`; };
  const line = (ctx, lead, text, acts, details) => `<section class="hm-desk" data-open="${open}"><div class="hm-line" id="hm-line" tabindex="-1"><span class="hm-lead">${lead}</span><div class="hm-txt">${text}</div><div class="hm-acts">${acts}${details ? `<button type="button" class="dk-btn dk-quiet" data-act="toggle" aria-expanded="${open}">${open ? 'Less' : 'Details'} ${kbd(open ? '↑' : '↓')}</button>` : ''}${menuBtn(ctx)}</div></div>${details && open ? `<div class="hm-details" id="hm-details">${details}</div>` : ''}</section>`;

  function reentry(ctx, p, state) {
    const v = firstView(ctx, p); const s = spaceOf(ctx, p.defaultSpace); const run = ctx.ai.on('runs') ? ctx.data.runs.find(r => r.project === p.id && r.state === 'result') : null;
    const text = `<b data-heft="content">${esc(p.name)}</b><span class="hm-sep">—</span>${phrases(ctx, p).map(esc).join('<span class="hm-sep">·</span>')}`;
    const details = `<div class="hm-crumb" data-text="meta">${icon(p.glyph, 14)}<span>${esc(where(ctx, p))}</span><span>·</span><span>last here ${esc(p.last)}</span></div>
      <h1 class="hm-obj" data-heft="content">${esc(p.objective)}</h1>
      ${v ? `<div class="hm-resume"><div class="hm-what"><div class="hm-t">${fav(v.site)}<span data-heft="content">${esc(v.title)}</span></div><div data-text="meta">Where you left off · ${p.counts.views} Views kept in <span data-heft="content">${esc(s.name)}</span></div></div></div>` : ''}
      ${state === 'runtime-down' ? '' : `<ul class="hm-since" aria-label="Since you left">${changes(ctx, p).slice(0, 3).map(c => `<li ${c.ai ? `data-ai-feature="${c.ai}"` : ''}><div><div class="hm-t">${esc(c.t)}</div><div data-text="meta">${esc(c.d)}</div></div>${c.act ? `<button type="button" class="dk-btn" data-act="${c.go}">${esc(c.act)}</button>` : ''}</li>`).join('')}</ul>`}
      ${ctx.interfaceLevel === 'minimal' ? '' : `<p class="hm-facts" data-text="meta">${run ? `<span data-ai-feature="runs">Run ${esc(run.id)} · ${esc(run.took)} · ${run.sources} sources</span> · ` : ''}<button type="button" class="dk-link" data-act="files">Project files</button></p>`}`;
    return line(ctx, icon(p.glyph, 16), text, `<button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${kbd('↵')}</button>`, details);
  }
  function tiles(ctx, current) {
    if (ctx.state === 'runtime-down') return `<div class="hm-tiles" aria-label="Projects, not loaded"><span class="hm-tile hm-ghost" aria-hidden="true"></span><span class="hm-tile hm-ghost" aria-hidden="true"></span><span class="hm-tile hm-ghost" aria-hidden="true"></span><span data-text="meta">Projects are not empty, they are unknown until the Runtime answers.</span></div>`;
    const list = ranked(ctx);
    return `<nav class="hm-tiles" aria-label="Projects"><ul role="listbox" aria-label="Projects, by need" data-choice-set>${list.map((p, i) => `<li role="option" tabindex="${selected === p.id || (!selected && i === 0) ? 0 : -1}" data-id="${esc(p.id)}" data-n="${i + 1}" aria-selected="${selected === p.id}" aria-current="${p.id === current}" aria-label="${esc(p.name)}${WORD[att(ctx, p)] ? ` · ${WORD[att(ctx, p)]}` : ''}">${icon(p.glyph, 16)}${['decision', 'result'].includes(att(ctx, p)) ? `<i class="hm-dot" data-indicator="persistent" aria-hidden="true"></i>` : ''}</li>`).join('')}
      <li class="hm-tile-more"><button type="button" class="dk-btn dk-quiet" data-act="all">All Projects</button><button type="button" class="dk-btn dk-quiet" data-act="new">New Project ${kbd('⌥⌘N')}</button></li></ul>
      <div class="hm-peek dk-sheet" id="hm-peek" role="tooltip" hidden></div>${selected ? selNote(ctx) : ''}</nav>`;
  }
  // Pictures on Home: the peek carries a small picture of where the Project resumes (none when the setting is off).
  function peekHtml(ctx, p, n) {
    const s = spaceOf(ctx, p.defaultSpace); const w = WORD[att(ctx, p)]; const v = firstView(ctx, p);
    const pic = v && ctx.settings.get('home.pictures') === 'local' ? `<div class="hm-shot" data-heft="picture" aria-hidden="true"><div class="hm-shot-page">${Sites.forView(v)}</div></div>` : '';
    return `${pic}<div class="hm-pn" data-heft="content">${esc(p.name)}</div>${w ? `<div>${esc(w)}${p.attention === 'decision' || p.attention === 'monitoring' ? ` · <span data-heft="content">${esc(p.why)}</span>` : ''}</div>` : ''}<div data-text="meta">opens in <span data-heft="content">${esc(s.name)}</span> · ${esc(short(profileOf(ctx, s.profile)))} Profile · ${kbd('⌃' + n)}</div>`;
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
      body = line(ctx, icon('plus', 16), `<b>No Projects yet.</b><span class="hm-sep">—</span>Browsing works as it always has.`, `<button type="button" class="dk-btn dk-primary" data-act="new">Create a Project ${kbd('⌥⌘N')}</button>`,
        `<p>A Project holds the pages, notes and decisions for one goal. It lives on this Mac as plain files, and it is never a sign-in: your Profiles stay as they are.</p>${createOpen ? createForm() : ''}`);
    } else if (state === 'general') {
      const views = ctx.shell.tabs.list().filter(t => t.url);
      body = line(ctx, icon('home', 16), `<b data-heft="content">General</b> · ${esc(short(ctx.profile))}<span class="hm-sep">—</span>no Project<span class="hm-sep">·</span>${views.length} tabs open`, '',
        `<p>Nothing here is captured unless you say so.</p><ul class="hm-since" aria-label="Open here">${views.slice(0, 4).map(t => `<li><div class="hm-t">${fav(t.site)}<span data-heft="content">${esc(t.title)}</span></div><button type="button" class="dk-btn" data-act="tab" data-id="${esc(t.id)}">Open</button></li>`).join('')}</ul>`) + tiles(ctx, null);
    } else if (state === 'runtime-down') {
      body = line(ctx, icon('warning', 16), `<b>Projects can’t load right now.</b><span class="hm-sep">—</span>Runtime unreachable since 15:18<span class="hm-sep">·</span>browsing works as usual`,
        `<button type="button" class="dk-btn" data-act="retry">Try again ${kbd('R')}</button>`, `<p>Nothing was lost: Project records are on disk and your tabs are untouched.</p><dl class="hm-verdicts"><div><dt data-text="meta">Browser</dt><dd>OK · pages, Profiles, downloads</dd></div><div><dt data-text="meta">Runtime</dt><dd>Unreachable since 15:18</dd></div></dl>`) + tiles(ctx, null);
    } else if (state === 'missing') {
      const p = proj(ctx, 'halden');
      body = line(ctx, icon(p.glyph, 16), `<b data-heft="content">${esc(p.name)}</b><span class="hm-sep">—</span>isn’t where it was<span class="hm-sep">·</span>your ${p.counts.views} tabs are untouched`,
        `<button type="button" class="dk-btn" data-act="find">Locate the folder</button>`, `<p>Its folder was moved or removed outside Dunton (~/Projects/halden-onboarding). Nothing is substituted: this space keeps its tabs and its Studio Profile as they are. Pick another Project below, or keep browsing.</p>`) + tiles(ctx, p.id);
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      body = line(ctx, icon(p.glyph, 16), `<b data-heft="content">${esc(p.name)}</b><span class="hm-sep">—</span>archived on 30 Sep<span class="hm-sep">·</span>read-only until you choose`,
        `<button type="button" class="dk-btn" data-act="restore">Restore Project</button>`, `<p>Its ${p.counts.sources} sources and decisions are kept read-only. Nothing happens until you choose: restore it, or pick another Project below.</p>`) + tiles(ctx, p.id);
    } else if (state === 'created') {
      const p = proj(ctx, 'talk');
      body = line(ctx, icon(p.glyph, 16), `<b data-heft="content">${esc(p.name)}</b><span class="hm-sep">—</span>created · prj_7k2m9q<span class="hm-sep">·</span>no space yet`,
        `<button type="button" class="dk-btn dk-primary" data-act="resume">Start in this space ${kbd('↵')}</button><button type="button" class="dk-btn dk-quiet" data-act="undo-create">Undo</button>`, '');
    } else {
      if (state === 'selected') selected = 'lisbon';
      const p = proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      body = reentry(ctx, p, state) + tiles(ctx, p.id) + (createOpen ? createForm() : '');
    }
    ctx.root.innerHTML = `<div class="hm"><p class="hm-hint" data-text="meta">Just type to go somewhere.</p>${body}</div>`;
  }

  function go(ctx, act, p) {
    const tabs = ctx.shell.tabs; const v = firstView(ctx, p);
    const openTab = pick => { const t = tabs.list().find(pick); if (t) tabs.activate(t.id); ctx.go('02-frame', { state: 'rest' }); };
    if (act === 'resume') return openTab(t => v && t.url === v.url);
    if (act === 'decide') return openTab(t => t.site === 'persona');
    if (act === 'thread') return openTab(t => t.site === 'claude' || t.site === 'chatgpt');
    if (act === 'review') return ctx.go('17d-run-review', {});
  }
  function activate(ctx, p) { selected = null; shownId = p.id; open = false; ctx.shell.spaces.activate(p.defaultSpace); ctx.go('03-home', { state: 'reentry' }); }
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
    id: '03-home', variant: 'c', name: 'Just type', familiar: 'arc', slot: 'page',
    states: STATES, quietState: 'reentry', taskState: 'reentry', // the one line is the job; details are on demand
    settings: ['newView', 'home.pictures', 'ai.project'],
    keys: ['Enter', 'Escape', 'ArrowDown', 'ArrowUp', 'R', 'D', 'Alt+Meta+N', 'Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5', 'Control+6'],
    mount(ctx) {
      const draw = () => render(ctx, ctx.state);
      const current = () => proj(ctx, ctx.project?.id ?? shownId) ?? proj(ctx, 'halden');
      const toggle = () => { open = !open; draw(); (open ? ctx.root.querySelector('#hm-details button, #hm-details') : ctx.root.querySelector('#hm-line'))?.focus(); };
      const peek = t => { const p = proj(ctx, t.dataset.id); const el = ctx.root.querySelector('#hm-peek'); if (!p || !el) return; el.innerHTML = peekHtml(ctx, p, t.dataset.n); el.hidden = false; const r = t.getBoundingClientRect(), b = ctx.root.getBoundingClientRect(); el.style.left = `${Math.min(r.left - b.left, b.width - 300)}px`; };
      const hidePeek = () => { const el = ctx.root.querySelector('#hm-peek'); if (el) el.hidden = true; };
      ctx.root.addEventListener('mouseover', e => { const t = e.target.closest('[role=option]'); if (t) peek(t); }, { signal: ctx.signal });
      ctx.root.addEventListener('mouseout', e => { if (e.target.closest('[role=option]') && !e.relatedTarget?.closest?.('[role=option], #hm-peek')) hidePeek(); }, { signal: ctx.signal });
      ctx.root.addEventListener('focusin', e => { const t = e.target.closest('[role=option]'); if (t) peek(t); else hidePeek(); }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [role=option]'); if (!b) return;
        if (b.matches('[role=option]')) { selected = b.dataset.id; draw(); ctx.root.querySelector(`[role=option][data-id="${selected}"]`)?.focus(); return; }
        const act = b.dataset.act;
        if (['resume', 'decide', 'thread', 'review'].includes(act)) return go(ctx, act, current());
        if (act === 'tab') { ctx.shell.tabs.activate(b.dataset.id); return ctx.go('02-frame', { state: 'rest' }); }
        if (act === 'toggle') return toggle();
        if (act === 'activate') return activate(ctx, proj(ctx, b.dataset.id));
        if (act === 'deselect') { selected = null; return draw(); }
        if (act === 'all') return void ctx.summon('10-switcher');
        if (act === 'home-menu') return homeMenu(ctx, b);
        if (act === 'new') { createOpen = true; draw(); return ctx.root.querySelector('input[name=name]')?.focus(); }
        if (act === 'cancel-create') { createOpen = false; draw(); return ctx.root.querySelector('#hm-line')?.focus(); }
        if (act === 'undo-create') { ctx.toast('Project removed'); return ctx.go('03-home', { state: 'reentry' }); }
        if (act === 'files') return ctx.go('26-vault', {});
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
        if (e.key === 'ArrowRight') { opts[Math.min(i + 1, opts.length - 1)]?.focus(); e.preventDefault(); }
        else if (e.key === 'ArrowLeft') { opts[Math.max(i - 1, 0)]?.focus(); e.preventDefault(); }
        else if (e.key === ' ') { selected = opt.dataset.id; draw(); ctx.root.querySelector(`[role=option][data-id="${selected}"]`)?.focus(); e.preventDefault(); }
        else if (e.key === 'Enter') { activate(ctx, proj(ctx, opt.dataset.id)); e.preventDefault(); }
      }, { signal: ctx.signal });
      for (const id of ['home.pictures', 'newView', 'ai.project']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          open = s === 'details'; if (s !== 'selected') selected = null; if (s !== 'first-run' && s !== 'reentry') createOpen = false;
          if (s === 'general') ctx.shell.spaces.activate('studio-general');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' });
          draw();
          // Just type: the frame's address field is the way to go somewhere; the page does not steal focus from it and
          // does not open its suggestions on arrival (that would cover the desk line). The hint says so in one line.
        },
        update: draw,
        onKey(c) {
          const ae = document.activeElement; const typing = /INPUT|TEXTAREA/.test(ae?.tagName ?? '') || ae?.closest?.('[role=menu]');
          if (c === 'Alt+Meta+N') { createOpen = true; draw(); ctx.root.querySelector('input[name=name]')?.focus(); return true; }
          const m = /^Control\+([1-6])$/.exec(c); if (m) { const p = ranked(ctx)[+m[1] - 1]; if (p && ctx.state !== 'runtime-down') { activate(ctx, p); return true; } return false; }
          if (c === 'Escape') { if (createOpen || selected || open) { createOpen = false; selected = null; open = false; draw(); ctx.root.querySelector('#hm-line')?.focus(); return true; } return false; }
          if (typing) return false;
          const st = ctx.state; const onPage = ae === document.body || ae?.closest?.('[data-surface="page"]');
          if (!onPage || ae?.closest?.('[role=option], button, a')) return false;
          const isHome = ['reentry', 'first-tab', 'details', 'selected'].includes(st);
          if (c === 'ArrowDown' && !open && st !== 'created') { toggle(); return true; }
          if (c === 'ArrowUp' && open) { toggle(); return true; }
          if (c === 'Enter' && (isHome || st === 'created')) { go(ctx, 'resume', current()); return true; }
          if (c === 'R' && st === 'runtime-down') { ctx.toast('Still not answering. Browsing works as usual.'); return true; }
          if (c === 'R' && ctx.ai.on('runs') && isHome) { go(ctx, 'review', current()); return true; }
          if (c === 'D' && isHome && current().attention === 'decision') { go(ctx, 'decide', current()); return true; }
          return false;
        },
        unmount() { ctx.shell.status({ runtimeProblem: false }); },
      };
    },
  });
})();
