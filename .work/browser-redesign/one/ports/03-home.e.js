// 03 Project Home · E Day page (Opus), ported to the one prototype.
// Round 1: 03-home/e-day-page.html. Home is the Project's day in time order: "Now" on top, what changed since you
// left printed in the accent (the survey sheet's overprint), a row "You left here · 13:20" that carries Resume,
// then earlier today and this week. In the General space it becomes "Today across your Projects".
// Port changes (contract and page budget; removed or merged, never hidden): the frame owns the address, so "type to go"
// is gone (⌘L); the separate "Pick up" card merged into the "You left here" row; the facts row, the Vault line and the Working
// Set favicons are removed; other Projects are capped at 3 plus "All Projects"; glyph tiles became words.
(() => {
  const { esc, icon, kbd } = DuntonKit;
  const STATES = [
    { id: 'reentry', label: 'Re-entry · Halden, back after 2 h' }, { id: 'first-tab', label: 'First new tab (New View not chosen)' },
    { id: 'soon', label: 'Back after 3 min · nothing new' }, { id: 'selected', label: 'Selected · Lisbon (preview of its day)' },
    { id: 'general', label: 'General space · today across Projects' }, { id: 'first-run', label: 'First run · no Projects' },
    { id: 'created', label: 'Project created' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'missing', label: 'Project missing' }, { id: 'archived', label: 'Project archived' },
  ];
  const ORDER = ['decision', 'result', 'working', 'monitoring', 'quiet'];
  // A Run's result or progress is the Runs feature (Acts): with it off, those Projects simply have nothing to say.
  const eff = (ctx, a) => ((a === 'result' || a === 'working') && !ctx.ai.on('runs') ? 'quiet' : a);
  const word = (ctx, a) => ({ decision: 'Needs a decision', result: 'Result ready', working: 'Run working', monitoring: 'Watching', quiet: '' })[eff(ctx, a)];
  const proj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const ranked = ctx => ctx.data.projects.filter(p => !p.archived).sort((a, b) => ORDER.indexOf(eff(ctx, a.attention)) - ORDER.indexOf(eff(ctx, b.attention)));
  const dest = (ctx, p) => { const space = ctx.data.spaces.find(s => s.id === p.defaultSpace); return { space, profile: ctx.data.profiles.find(x => x.id === space?.profile), own: space?.project === p.id }; };
  const whereText = d => `${d.space?.name ?? 'General'} · ${d.profile?.name ?? ''} Profile`;
  const c = s => `<span data-heft="content">${esc(s)}</span>`; // the person's own names and words

  // ---------- one Project's day (times come from DuntonData.events, downloads and Knowledge) ----------
  function dayOf(ctx, p, { soon } = {}) {
    const runs = ctx.ai.on('runs'), threads = ctx.ai.on('threads');
    if (p.id === 'halden') {
      const ev = Object.fromEntries(ctx.data.events.filter(e => e.project === 'halden').map(e => [e.at, e.what]));
      const msg = { t: '14:58', html: c(ev['14:58']) };
      const run = runs ? { t: '13:47', html: `${esc(ev['13:47'])}. <button type="button" class="dk-link" data-act="review">Review</button>`, ai: 'runs' } : null;
      const kn = k => ctx.data.knowledge.find(x => x.kind === k[0] && x.title.startsWith(k[1]));
      const today = [threads ? { t: '13:20', html: `Thread · ${c(ctx.data.threads[0].title)}`, ai: 'threads' } : null,
        { t: '10:42', html: `Downloaded ${c(ctx.data.downloads[0].name)}` }].filter(Boolean);
      const week = [{ t: 'Sat 24', html: `Finding: <i>${c(kn(['finding', 'Persona']).title)}</i>` }, { t: 'Thu 22', html: `Finding: <i>${c(kn(['finding', 'Onfido']).title)}</i>` }];
      const older = [{ t: 'Wed 21', html: `Question: ${c(kn(['question', 'Does']).title)}` }, { t: 'Tue 20', html: `Note: ${c(kn(['note', 'Halden']).title)}` }];
      if (soon) return { datum: { t: '15:17', label: 'You were here 3 min ago', sub: 'Nothing new since.', resume: true }, groups: [{ label: 'Earlier today', rows: [msg, run, ...today].filter(Boolean), seen: true }, { label: 'This week', rows: week, more: older }] };
      return { since: [msg, run].filter(Boolean), datum: { t: '13:20', label: 'You left here · 2 h ago', sub: 'front', resume: true }, groups: [{ label: 'Earlier today', rows: today }, { label: 'This week', rows: week, more: older }] };
    }
    if (p.id === 'lisbon') {
      return { datum: { t: 'Mon 26', label: 'You were last here · yesterday', sub: 'front' }, groups: [{ label: 'Earlier', rows: [
        { t: 'Mon 26', html: `Downloaded ${c(ctx.data.downloads[2].name)}` }, { t: 'Fri 23', html: esc(p.why) },
        threads ? { t: 'Fri 23', html: `Thread · ${c(ctx.data.threads[2].title)}`, ai: 'threads' } : null].filter(Boolean) }] };
    }
    if (p.id === 'runtime') return { now: runs ? { html: 'Run r-415 is reading · 3 of 5 sources', ai: 'runs' } : null, datum: { t: '14:55', label: 'You left here · 25 min ago', sub: 'front' }, groups: [] };
    if (p.id === 'talk') return { datum: { t: 'Sat 24', label: 'You were last here · 3 days ago', sub: 'No space of its own · used in General on Studio' }, groups: runs ? [{ label: 'This week', rows: [{ t: 'Sat 24', html: `${esc(p.why)}. <button type="button" class="dk-link" data-act="review">Review</button>`, ai: 'runs' }] }] : [] };
    return { datum: { t: p.last, label: `Nothing new since ${p.last}`, sub: '' }, groups: [] };
  }

  // ---------- drawing ----------
  const row = r => `<li class="dy-ev${r.seen ? ' seen' : ''}"${r.ai ? ` data-ai-feature="${r.ai}"` : ''}><span class="dy-t" data-text="meta">${esc(r.t)}</span><span class="dy-ax"><i></i></span><span class="dy-b">${r.html}</span></li>`;
  function line(ctx, p, day, m, { preview, tail = '' } = {}) {
    const front = (ctx.data.views[dest(ctx, p).space?.id] ?? [])[0];
    let h = `<li class="dy-now"><span class="dy-t" data-text="meta">15:20</span><span class="dy-ax"><i></i></span><span class="dy-b"><b>Now</b>${day.now ? ` <span${day.now.ai ? ` data-ai-feature="${day.now.ai}"` : ''}>· ${day.now.html}</span>` : ''}</span></li>`;
    if (day.since?.length) h += `<li class="dy-since"><p class="dy-gh">Since you left · 13:20 → now</p><ol>${day.since.map(row).join('')}</ol><p class="dy-close">That’s everything since you left.</p></li>`;
    const d = day.datum, sub = !d ? '' : d.sub === 'front' ? (front ? `${c(front.title)} was in front` : '') : esc(d.sub);
    if (d) h += `<li class="dy-datum"><span class="dy-t" data-text="meta">${esc(d.t)}</span><span class="dy-ax"><i></i></span><span class="dy-b">
      <span class="dy-left"><span><b>${esc(d.label)}</b>${sub ? ` <span class="dy-sub">${sub}</span>` : ''}</span>${d.resume && !preview ? `<button type="button" class="dk-btn dk-primary" data-act="resume">Resume ${kbd('↵')}</button>` : ''}</span></span></li>`;
    for (const g of day.groups) {
      if (!g.rows.length) continue;
      const rows = [...g.rows, ...(m.more && g.more ? g.more : [])];
      h += `<li class="dy-grp"><p class="dy-gh">${esc(g.label)}</p><ol>${rows.map(r => row({ ...r, seen: g.seen })).join('')}</ol>${g.more && !m.more ? `<button type="button" class="dk-link dy-more" data-act="more">Show ${g.more.length} earlier entries</button>` : ''}</li>`;
    }
    return `<ol class="dy-line" aria-label="${esc(p.name)}, newest first">${h}${tail}</ol>`;
  }
  function others(ctx, current, sel) {
    const list = ranked(ctx).filter(p => p.id !== current).slice(0, 3);
    return `<nav class="dy-others" aria-label="Other Projects"><h2>Other Projects</h2><ul data-choice-set>${list.map(p => `<li><button type="button" data-open="${esc(p.id)}" aria-pressed="${sel === p.id}">${icon(p.glyph, 15)}${c(p.name)}${word(ctx, p.attention) ? `<em>${esc(word(ctx, p.attention))}</em>` : ''}</button></li>`).join('')}</ul>
      <button type="button" class="dk-link" data-act="all">All Projects</button></nav>`;
  }
  function waiting(ctx, list) {
    if (!list.length) return '';
    return `<section class="dy-wait" aria-label="Waiting on you"><h2>Waiting on you</h2>${list.map(w => `<div class="dy-w"${w.ai ? ` data-ai-feature="${w.ai}"` : ''}><span class="dy-wt">${w.title}${w.sub ? `<span class="dy-sub" data-text="meta">${esc(w.sub)}</span>` : ''}</span><button type="button" class="dk-btn" data-act="${w.act}">${esc(w.verb)}</button></div>`).join('')}</section>`;
  }
  function newViewLine(ctx, state) {
    const ex = ctx.settings.explain('newView');
    const show = state === 'first-tab' || (ex.from === 'default' && ctx.shell.newTabCount() >= 1 && ctx.shell.newTabCount() <= 3);
    return show ? `<p class="dy-nv" data-setting-entry="newView">New tabs show ${esc(ex.label)} · ${esc(ex.source)}. <button type="button" class="dk-link" data-act="nv-palette">Use the palette over my page instead</button></p>` : '';
  }
  function head(ctx, p, { flag = '', title, sub } = {}) {
    const aiShown = p && (ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off');
    return `<header class="dy-head"><p class="dy-date" data-text="meta">${esc(ctx.clock.label)}${flag ? ` · ${flag}` : ''}</p>
      <div class="dy-title"><h1 tabindex="-1">${p && !title ? `${icon(p.glyph, 22)}${c(p.name)}` : esc(title)}</h1>${aiShown && !title ? `<button type="button" class="dk-iconbtn" data-act="project-menu" aria-label="Project menu" aria-haspopup="menu">${icon('more')}</button>` : ''}</div>
      ${sub ?? (p ? `<p class="dy-obj" data-heft="content">${esc(p.objective)}</p>` : '')}</header>`;
  }

  function render(ctx, state, m) {
    const here = proj(ctx, ctx.project?.id ?? 'halden') ?? proj(ctx, 'halden');
    const runs = ctx.ai.on('runs');
    let main, side;
    if (state === 'first-run') {
      main = `${head(ctx, null, { title: 'No Projects yet', sub: '<p class="dy-obj">A Project keeps the pages, notes and decisions of one piece of work together. You can keep browsing without one.</p>' })}
        <ol class="dy-line"><li class="dy-now"><span class="dy-t" data-text="meta">15:20</span><span class="dy-ax"><i></i></span><span class="dy-b"><b>Now</b></span></li></ol>
        <div class="dy-empty"><p>This page will show your Project’s day: what changed since you left, what waits on you, and where you left off.</p><button type="button" class="dk-btn dk-primary" data-act="new">New Project ${kbd('⌥⌘N')}</button></div>`;
      side = '';
    } else if (state === 'created') {
      const p = { ...proj(ctx, 'talk'), name: 'Talk: local-first browsers' };
      main = `${head(ctx, p)}<ol class="dy-line"><li class="dy-now"><span class="dy-t" data-text="meta">15:20</span><span class="dy-ax"><i></i></span><span class="dy-b"><b>Now</b></span></li>
        <li class="dy-since"><ol><li class="dy-ev" role="status"><span class="dy-t" data-text="meta">15:21</span><span class="dy-ax"><i></i></span><span class="dy-b"><b>Project created.</b> Pages you open in this space now belong to it. <button type="button" class="dk-link" data-act="undo-create">Undo</button></span></li></ol></li></ol>`;
      side = '';
    } else if (m.sel && !['runtime-down', 'missing', 'archived'].includes(state)) {
      const p = proj(ctx, m.sel), d = dest(ctx, p);
      const destLine = `<p class="dy-dest">${d.own ? 'Opens its own window' : 'No space of its own. Opens in'}: <b>${esc(whereText(d))}</b>. <button type="button" class="dk-btn dk-primary" data-act="activate" data-p="${esc(p.id)}">Open ${esc(p.name)}</button>${state !== 'general' ? `<button type="button" class="dk-btn dk-quiet" data-act="back">Back ${kbd('esc')}</button>` : ''}</p>`;
      main = `${head(ctx, p, { flag: 'Preview of its day · nothing opens until you choose', sub: `<p class="dy-obj" data-heft="content">${esc(p.objective)}</p>${destLine}` })}${line(ctx, p, dayOf(ctx, p), m, { preview: true })}`;
      side = others(ctx, state === 'general' ? null : here.id, m.sel);
    } else if (state === 'general') {
      const P = id => c(proj(ctx, id).name);
      const day = { now: runs ? { html: `${P('runtime')} · Run r-415 is reading · 3 of 5 sources`, ai: 'runs' } : null, datum: null, groups: [
        { label: 'Today', rows: [{ t: '14:58', html: `${P('halden')} · ${c(ctx.data.events.find(e => e.at === '14:58').what)}` }, runs ? { t: '13:47', html: `${P('halden')} · Run r-412 finished with 3 findings and 1 proposal. <button type="button" class="dk-link" data-act="review">Review</button>`, ai: 'runs' } : null, { t: '10:42', html: `${P('halden')} · Downloaded ${c(ctx.data.downloads[0].name)}` }].filter(Boolean) },
        { label: 'Yesterday', rows: [{ t: 'Mon 26', html: `${P('lisbon')} · Downloaded ${c(ctx.data.downloads[2].name)}` }] },
        { label: 'This week', rows: [runs ? { t: 'Sat 24', html: `${P('talk')} · Outline draft is ready to review`, ai: 'runs' } : null, { t: 'Fri 23', html: `${P('lisbon')} · 1 price drop on 4 watched listings` }].filter(Boolean) },
      ] };
      const quiet = `<li class="dy-grp"><p class="dy-gh">Quiet for weeks</p><p class="dy-quiet">${P('pricing')} since 6 Oct · ${P('taxes')} since 14 Sep</p></li>`;
      main = `${head(ctx, null, { title: 'Today across your Projects', sub: `<p class="dy-obj">General · ${esc(DuntonKit.short(ctx.profile))} has no Project. Everyday browsing here stays browsing; nothing joins a Project unless you save it to one.</p>` })}
        ${line(ctx, { name: 'Today across your Projects' }, day, m, { tail: quiet })}`;
      side = `${waiting(ctx, [{ title: `${c(proj(ctx, 'halden').why)}<span class="dy-sub" data-text="meta">${esc(whereText(dest(ctx, proj(ctx, 'halden'))))}</span>`, act: 'decide', verb: 'Decide' },
        runs ? { title: 'Review Run r-412', sub: 'Halden onboarding redesign', act: 'review', verb: 'Review', ai: 'runs' } : null].filter(Boolean))}${others(ctx, null, null)}`;
    } else if (state === 'runtime-down') {
      main = `${head(ctx, null, { title: ctx.space?.name ?? 'Halden onboarding', sub: '<p class="dy-obj">Today’s Project activity can’t be read right now. This page is not empty: it is unknown.</p>' })}
        <div class="dy-verdicts" role="status"><p><b>Browsing works.</b> Your tabs, sign-ins, search and downloads are fine.</p><p><b>The Runtime is not answering</b> since 15:18. Nothing saved is lost. <button type="button" class="dk-link" data-act="retry">Try again</button></p></div>
        ${line(ctx, here, { datum: { t: '13:20', label: 'You left here · 2 h ago', sub: 'front', resume: true }, groups: [] }, m)}`;
      side = '<p class="dy-sub dy-others">Other Projects show when the Runtime answers.</p>';
    } else if (state === 'missing') {
      main = m.detached
        ? `${head(ctx, null, { title: `${ctx.space?.name ?? 'Halden onboarding'} · no Project`, sub: '<p class="dy-obj">This space keeps its tabs and its Profile, with no Project.</p>' })}`
        : `${head(ctx, null, { title: 'This space’s Project can’t be found', sub: `<p class="dy-obj">${esc(ctx.space?.name ?? 'Halden onboarding')} was linked to a Project the Runtime no longer has. Dunton did not pick a replacement. Your tabs here are untouched.</p>` })}
        <p class="dy-acts"><button type="button" class="dk-btn dk-primary" data-act="all">Choose another Project</button><button type="button" class="dk-btn dk-quiet" data-act="detach">Keep this space without a Project</button></p>
        ${line(ctx, here, { datum: { t: '13:20', label: 'You left here · 2 h ago', sub: 'front', resume: true }, groups: [] }, m)}`;
      side = '';
    } else if (state === 'archived') {
      const p = proj(ctx, 'brand');
      main = m.restored
        ? `${head(ctx, p)}${line(ctx, p, { datum: { t: 'now', label: 'Restored · its pages open again', sub: '' }, groups: [] }, m)}`
        : `${head(ctx, p, { flag: 'Archived 30 Sep · read-only' })}<div class="dy-verdicts" role="status"><p><b>Archived on 30 Sep.</b> Its notes and decisions are kept and can be read. Restore it to open its pages again.</p>
          <p class="dy-acts"><button type="button" class="dk-btn dk-primary" data-act="restore">Restore Project</button><button type="button" class="dk-btn dk-quiet" data-act="all">Choose another Project</button></p></div>
          <div class="dy-dim">${line(ctx, p, { datum: { t: '30 Sep', label: 'Archived · nothing new since', sub: '' }, groups: [] }, m)}</div>`;
      side = '';
    } else {
      const day = dayOf(ctx, here, { soon: state === 'soon' });
      main = `${head(ctx, here)}${line(ctx, here, day, m)}`;
      side = `${waiting(ctx, here.id === 'halden' ? [{ title: c(here.why), sub: 'Open since 21 Oct', act: 'decide', verb: 'Decide' }, runs ? { title: 'Review Run r-412', sub: '3 findings and 1 proposal', act: 'review', verb: 'Review', ai: 'runs' } : null].filter(Boolean) : [])}${others(ctx, here.id, null)}`;
    }
    ctx.root.innerHTML = `<div class="dy"><div class="dy-in">${newViewLine(ctx, state)}<div class="dy-main">${main}</div>${side ? `<aside class="dy-side">${side}</aside>` : ''}</div></div>`;
  }

  Dunton.view({
    id: '03-home', variant: 'e', name: 'Day page', familiar: 'new', slot: 'page',
    states: STATES, quietState: 'reentry', taskState: 'reentry',
    settings: ['newView', 'ai.project'], notOffered: { 'home.pictures': 'keeps no pictures' },
    keys: ['Enter', 'Escape', 'Control+1', 'Control+2', 'Control+3', 'Control+4', 'Control+5', 'Control+6', 'Alt+Meta+N'],
    mount(ctx) {
      const m = { sel: null, more: false, detached: false, restored: false };
      const draw = () => render(ctx, ctx.state, m);
      const firstPage = () => ctx.shell.tabs.list().find(t => !t.view);
      const resume = () => { const t = firstPage(); if (t) ctx.shell.tabs.activate(t.id); else ctx.go('02-frame', { state: 'rest' }); };
      const select = id => {
        m.sel = id === ctx.project?.id ? null : id; draw(); ctx.root.querySelector('h1')?.focus();
        if (m.sel) { const p = proj(ctx, id), d = dest(ctx, p); ctx.announce(`${p.name}, preview of its day. Opens in ${d.space?.name} on the ${d.profile?.name} Profile. Nothing opened.`); }
      };
      const activate = id => {
        const p = proj(ctx, id), d = dest(ctx, p);
        m.sel = null;
        if (d.space && d.space.id !== ctx.shell.spaces.current()) ctx.shell.spaces.activate(d.space.id);
        const t = d.own ? firstPage() : null;
        if (t) ctx.shell.tabs.activate(t.id); else ctx.go('03-home', { state: d.own ? 'reentry' : 'general' });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-open]'); if (!b) return;
        if (b.dataset.open) return select(b.dataset.open);
        const act = b.dataset.act;
        if (act === 'resume') return resume();
        if (act === 'activate') return activate(b.dataset.p);
        if (act === 'back') { m.sel = null; return draw(); }
        if (act === 'more') { m.more = true; return draw(); }
        if (act === 'review' || act === 'decide') return ctx.go('17-workbench', {});
        if (act === 'all') return ctx.summon('10-switcher', 'open') || undefined;
        if (act === 'new') return ctx.go('03-home', { state: 'created' });
        if (act === 'undo-create') return ctx.go('03-home', { state: 'first-run' });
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
      // ↑ ↓ move between the other Projects (keys inside my own list).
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
          Object.assign(m, { sel: s === 'selected' ? 'lisbon' : null, more: false, detached: false, restored: false });
          if (s === 'general') ctx.shell.spaces.activate('studio-general');
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(combo) {
          if (combo === 'Escape') { if (m.sel && ctx.state !== 'selected') { m.sel = null; draw(); return true; } return false; }
          if (combo === 'Alt+Meta+N') { ctx.go('03-home', { state: 'created' }); return true; }
          if (combo.startsWith('Control+')) {
            if (['first-run', 'created', 'runtime-down'].includes(ctx.state)) return false;
            const p = ranked(ctx)[+combo.slice(8) - 1];
            if (p) select(p.id);
            return !!p;
          }
          if (combo === 'Enter' && (document.activeElement === document.body || document.activeElement === ctx.root.querySelector('h1'))) {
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
