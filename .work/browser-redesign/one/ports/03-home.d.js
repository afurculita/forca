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
    { id: 'project', label: 'Project page · Knowledge and parts (⌘J)' }, { id: 'part-skills', label: 'Project page · Skills', needsAI: 'acts' },
    { id: 'part-connections', label: 'Project page · Connections', needsAI: 'acts' }, { id: 'part-runs', label: 'Project page · Runs, and what needs you', needsAI: 'acts' },
    { id: 'make', label: 'Make a tracker from a Run’s receipt', needsAI: 'acts' }, { id: 'made', label: 'Tracker added', needsAI: 'acts' },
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
    return `<p class="hm-since" data-ai-feature="runs"><span class="hm-when" data-text="meta">Since you left at 13:20</span> A Run finished with 3 findings and 1 proposal. <button type="button" class="dk-btn dk-quiet" data-act="runs-part">Review</button></p>`;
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
    const c = p.counts ?? {}, threads = ctx.ai.on('threads') && c.threads ? ` · <span data-ai-feature="threads">${c.threads === 1 ? '1 chat' : `${c.threads} chats`}</span>` : '';
    return `<section class="dn-page-section hm-holds" aria-labelledby="hm-holds-h"><h2 id="hm-holds-h"><span>What <span data-heft="content">${esc(p.name)}</span> holds</span></h2><ul>${rows}</ul>
      <p class="hm-kept"><span>Notes and sources: ${c.sources ?? 0} sources · ${c.decisions ?? 0} decisions${threads}</span><button type="button" class="dk-btn dk-quiet" data-act="project">Open the Project page</button></p></section>`;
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

  // ── The Project page (UX build 8 · B8-3; canvas b8 ProjectPage, ProjectParts, PartsSkills, PartsConnections, PartsRuns,
  // MakeTracker, MakeAdded). Founder 11-04 answer 6: one page, on ⌘J and from the Project button; Home links to it; the
  // 17-workbench drawer is gone and its Needs you / Changed rows live in the Runs part. Knowledge is the big part: the
  // Instructions on top, then Kept. Beside it the parts; a part opens in place and "All parts" goes back. Off means gone
  // (R-founder-2026-10-30, conflict 13): Skills, Connections, Runs and Make need Runs; Chats need Chats; Instructions need AI.
  const PROJECT_STATES = ['project', 'part-skills', 'part-connections', 'part-runs', 'make', 'made'];
  const PART_OF = { 'part-skills': 'skills', 'part-connections': 'connections', 'part-runs': 'runs' };
  const CRAFT_ID = 'cr-vendors'; // the tracker "Add to this Project" makes from Run r-412 (kit/data.js projectRuns)
  const mine = (list, p) => (list ?? []).filter(x => x.project === p.id);
  const C = s => `<span data-heft="content">${esc(s)}</span>`;
  const meta = s => `<span class="pp-meta" data-text="meta">${s}</span>`;
  const KIND_WORD = { decision: 'Decision', finding: 'Finding', note: 'Note', memory: 'Memory' };
  const aiHere = ctx => ctx.ai.answers || ctx.ai.on('runs');
  const followedBy = ctx => [ctx.ai.answers && 'answer', ctx.ai.on('runs') && 'Run'].filter(Boolean).join(' and '); // off means gone: no "Run" with Runs off
  const ppTitle = (p, status = true) => `<header class="dn-page-title">${icon(p.glyph ?? 'compass', 20)}<h1 tabindex="-1">${C(p.name)}</h1></header>${status ? `<p class="dn-page-status">${projectLine(p)}</p>` : ''}`;
  const card = (head, tag, body = '', acts = '', h = 'h3') => `<article class="pp-card"><${h}><span>${head}</span>${tag ? `<span class="pp-tag" data-text="meta">${esc(tag)}</span>` : ''}</${h}>${body}${acts}</article>`;
  const recordOf = (ctx, p) => (ctx.data.projectRuns?.[p.id]?.recorded ?? []).find(r => r.tracker) ?? null;

  function instructions(ctx, p, m) {
    const ins = ctx.data.instructions?.[p.id]; if (!ins || !aiHere(ctx)) return '';
    const rules = [...ins.rules, ...(m.prop === 'adopted' ? [ins.proposed.text] : [])];
    const prop = ins.proposed && !m.prop ? `<div class="pp-prop"><p>Proposed from ${esc(ins.proposed.from)}: ${C(ins.proposed.text)}</p><p class="pp-acts"><button type="button" class="dk-btn dk-quiet" data-act="ins-dismiss">Dismiss</button><button type="button" class="dk-btn dk-quiet" data-act="ins-adopt">Adopt</button></p></div>` : '';
    return `<section class="pp-ins" aria-labelledby="pp-ins-h"><div class="pp-ins-head"><h3 id="pp-ins-h">Instructions · followed in every ${followedBy(ctx)}</h3><button type="button" class="dk-btn dk-quiet" data-act="ins-edit">Edit</button></div>
      <ul>${rules.map(r => `<li>${C(r)}</li>`).join('')}</ul>${prop}</section>`;
  }
  function knowledgePart(ctx, p, m) {
    const know = p.id === 'halden' ? ctx.data.knowledge : []; // DN.knowledge is the Halden Project's
    const items = [...know.filter(k => KIND_WORD[k.kind]).slice(0, 4).map(k => `<li><span class="pp-kind">${KIND_WORD[k.kind]}</span> · ${C(k.title)}</li>`),
      ...mine(ctx.data.crafts, p).map(c => `<li><span class="pp-kind">Tracker</span> · ${C(c.name)}, from a Run · ${esc(c.made)}</li>`)];
    const c = p.counts ?? {};
    return `<section class="dn-page-section pp-know" aria-labelledby="pp-know-h"><h2 id="pp-know-h">Knowledge · what this Project remembers</h2>${instructions(ctx, p, m)}
      <h3 class="pp-sub-h">Kept</h3>${items.length ? `<ul class="pp-kept">${items.join('')}</ul>` : '<p class="pp-empty">Nothing kept yet. Pages, notes and decisions you keep show here.</p>'}
      <p class="pp-all"><button type="button" class="dk-link dk-jump" data-act="knowledge">Search all ${c.sources ?? 0} sources, ${c.decisions ?? 0} decisions</button></p></section>`;
  }
  // The side at rest: one row per part. Rows open their part in place; Files and Chats go to their own places.
  function partRows(ctx, p) {
    const runs = ctx.ai.on('runs'), sk = mine(ctx.data.skills, p), cn = mine(ctx.data.connections, p), pr = ctx.data.projectRuns?.[p.id] ?? {};
    const drafts = sk.filter(s => s.state === 'draft').length, signIn = cn.filter(x => x.how === 'sign-in').length;
    const now = (pr.now ?? []).length, sched = ctx.ai.on('scheduled') ? (pr.scheduled ?? []).length : 0;
    const files = ctx.data.downloads.filter(d => d.project === p.id).length, chats = mine(ctx.data.threads, p).length;
    const rows = [
      runs && ['part-skills', 'list', 'Skills', sk.length ? `${sk.length}${drafts ? ` · ${drafts === 1 ? 'one is a draft' : `${drafts} are drafts`}` : ''}` : 'None yet', 'runs'],
      runs && ['part-connections', 'branch', 'Connections', cn.length ? `${cn.length}${signIn ? ` · ${signIn} through your sign-in` : ''}` : 'None yet', 'runs'],
      runs && ['part-runs', 'run', 'Runs', [now && `${now} running now`, sched && `${sched} scheduled`].filter(Boolean).join(' · ') || 'None running', 'runs'],
      ['files', 'folder', 'Files', `${files} in the folder`, null, true],
      ctx.ai.on('threads') && ['chats', 'thread', 'Chats', `${chats} · answers from this memory`, 'threads', true],
    ].filter(Boolean);
    return `<aside class="pp-side" aria-label="Parts of ${esc(p.name)}"><ul class="pp-rows">${rows.map(([id, ic, name, small, f, minor]) => `<li${f ? ` data-ai-feature="${f}"` : ''}><button type="button" class="pp-row${minor ? ' pp-minor' : ''}" ${minor ? `data-act="${id}"` : `data-part="${id}"`}>${icon(ic, 16)}<span class="pp-row-t"><b>${name}</b>${meta(esc(small))}</span>${minor ? '' : icon('right', 14)}</button></li>`).join('')}</ul>
      <p class="pp-foot">${meta('Private · a folder on this Mac · “Set up this space” chooses what shows here')}</p></aside>`;
  }
  function skillsPanel(ctx, p, m) {
    const offer = !m.offerGone && mine(ctx.data.skillOffers, p)[0];
    const cards = mine(ctx.data.skills, p).map(s => (s.state === 'draft' ? card(C(s.name), 'Draft · not tried yet', `<p>${meta(esc(s.from))}</p>`)
      : card(C(s.name), `Tried · used ${s.uses} times`, `<p>${meta(esc(s.from))}</p><ol class="pp-steps">${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p>${meta(esc(s.reach))}</p>`,
        `<p class="pp-acts"><button type="button" class="dk-btn dk-quiet" data-act="skill-edit">Edit the steps</button><button type="button" class="dk-btn dk-primary" data-act="skill-run" data-task="${esc(s.name)}">Run it</button></p>`))).join('');
    const teach = offer ? `<section class="pp-offer" aria-labelledby="pp-teach-h"><h3 id="pp-teach-h" tabindex="-1">Teach a Skill?</h3><p>${esc(offer.text)} <button type="button" class="dk-link" data-act="teach-pages">See the ${offer.pages} pages</button></p>
      <p class="pp-acts"><button type="button" class="dk-btn dk-quiet" data-act="offer-no">Not now</button><button type="button" class="dk-btn dk-quiet" data-act="teach">Teach it</button></p><p>${meta('From your Browsing journal. Nothing is recorded until you start teaching.')}</p></section>` : '';
    return `${cards || '<p class="pp-empty">No Skills yet.</p>'}${teach}<p class="pp-foot"><button type="button" class="dk-btn" data-act="teach">Teach a Skill</button>${meta('Or choose “Save as a Skill” on any Run’s receipt.')}</p>`;
  }
  function connectionsPanel(ctx, p) {
    const list = mine(ctx.data.connections, p);
    const group = (how, h) => { const l = list.filter(x => x.how === how); return l.length ? `<h3 class="pp-group">${h}</h3>${l.map(x => card(C(x.name), x.state, `<p>${meta(esc(x.where))}</p>${x.rules ? `<ul class="pp-rules">${x.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}`, '', 'h4')).join('')}` : ''; };
    return `${group('sign-in', 'Through your sign-in')}${group('key', 'Through a key')}${list.length ? '' : '<p class="pp-empty">No Connections yet.</p>'}
      <p class="pp-foot"><button type="button" class="dk-btn" data-act="add-conn">Add a Connection</button>${meta('A Connection does nothing on its own. Only a Run you start uses it.')}</p>`;
  }
  // Runs: what needs you (from the old drawer), what runs now, what is scheduled, the record, and what changed since you left.
  function runsPanel(ctx, p) {
    const pr = ctx.data.projectRuns?.[p.id] ?? {}, done = ctx.data.runs.find(r => r.project === p.id && r.state === 'result');
    const needs = [done && card(`Review: ${C(done.title)}`, 'Finished 15:13', `<p>${meta(esc(done.detail))}</p>`, `<p class="pp-acts"><button type="button" class="dk-btn dk-primary" data-act="review">Review</button></p>`, 'h4'),
      p.attention === 'decision' && card(C(p.why), 'Needs a decision', `<p>${meta('Needed by Friday · Andrei P. asked at 14:58')}</p>`, `<p class="pp-acts"><button type="button" class="dk-btn" data-act="decide">Decide</button></p>`, 'h4')].filter(Boolean);
    const sec = (h, list, feature) => (list.length ? `<section class="pp-runs"${feature ? ` data-ai-feature="${feature}"` : ''}><h3 class="pp-group">${h}</h3>${list.join('')}</section>` : '');
    const rec = r => card(C(r.title), r.when, `<p>${meta(esc(r.detail))}</p><dl class="pp-receipt">${r.receipt.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`,
      `<p class="pp-acts"><button type="button" class="dk-btn dk-quiet" data-act="run-again" data-task="${esc(r.title)}">Run again</button><button type="button" class="dk-btn dk-quiet" data-act="save-skill" data-task="${esc(r.title)}">Save as a Skill</button></p>${r.tracker ? `<p class="pp-make"><span>This table could stay up to date.</span><button type="button" class="dk-btn" data-act="make">Make a tracker</button></p>` : ''}`, 'h4');
    const changed = ctx.data.events.filter(e => e.project === p.id && e.at > '13:20').reverse().map(e => `<li><span class="pp-when" data-text="meta">${esc(e.at)}</span> ${C(e.what)}</li>`);
    return `${sec('Needs you', needs)}${sec('Now', (pr.now ?? []).map(r => card(C(r.title), r.step, `<p>${meta(esc(r.detail))}</p>`, '', 'h4')))}
      ${ctx.ai.on('scheduled') ? sec('Scheduled', (pr.scheduled ?? []).map(r => card(C(r.title), r.when, `<p>${meta(esc(r.detail))}</p>`, '', 'h4')), 'scheduled') : ''}
      ${sec('Recorded', (pr.recorded ?? []).map(rec))}${changed.length ? `<section class="pp-runs"><h3 class="pp-group">Changed since you left at 13:20</h3><ul class="pp-changed">${changed.join('')}</ul></section>` : ''}`;
  }
  const PANELS = { skills: ['Skills', 'Ways of doing a job that you can reuse.', skillsPanel], connections: ['Connections', 'Where a job can reach, if you allow it.', connectionsPanel], runs: ['Runs', 'Jobs happening now, and the record after.', runsPanel] };
  function partPanel(ctx, p, m, part) {
    const [name, sub, body] = PANELS[part];
    return `<aside class="pp-side pp-panel" aria-labelledby="pp-part-h" data-ai-feature="runs"><button type="button" class="dk-btn dk-quiet pp-back" data-act="parts">${icon('back', 14)}All parts</button>
      <h2 id="pp-part-h" tabindex="-1">${name}</h2><p class="pp-lead">${meta(sub)}</p>${body(ctx, p, m)}</aside>`;
  }
  // Make (surface 6): a Project-page state, never on the resting screen. Columns (Source and Checked always kept), how it
  // keeps up to date, a preview of the real rows, "Before you add it", then Added: on this page and in Library › Made.
  function makePart(ctx, p, m, added) {
    const r = recordOf(ctx, p), t = r?.tracker; if (!t) return '';
    const cols = t.columns.filter(c => c.fixed || !m.colsOff.has(c.id)), weekly = m.refresh === 'weekly';
    const chips = t.columns.map(c => `<li><label class="pp-chip${c.fixed ? ' pp-fixed' : ''}"><input type="checkbox" ${c.fixed ? 'checked disabled' : `data-col="${c.id}"${m.colsOff.has(c.id) ? '' : ' checked'}`}>${esc(c.label)}</label></li>`).join('');
    const opts = [['press', 'Only when I press Refresh'], ['weekly', 'Every Monday morning']].map(([v, l]) => `<label class="pp-opt"><input type="radio" name="pp-refresh" value="${v}"${m.refresh === v ? ' checked' : ''}>${l}</label>`).join('');
    const cell = (row, c) => (c.id === 'checked' ? esc(t.checked) : c.id === 'source' ? esc(row.source) : row[c.id] ? C(row[c.id]) : '—');
    const table = `<div class="pp-table-wrap"><table class="pp-table"><thead><tr>${cols.map(c => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(row => `<tr>${cols.map(c => `<td${c.id === 'source' ? ' class="pp-src" data-text="meta"' : c.id === 'checked' || c.id === 'note' ? ' class="pp-dim"' : ''}>${cell(row, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const rule = weekly ? 'Every Monday a Run refreshes it, and asks before it keeps anything new.' : 'Refresh starts a Run, which asks you first.';
    const end = added
      ? `<div class="pp-added" role="status"><p>Added. “${C(t.name)}” is on the Project page, and in Library under Made.</p>${DuntonKit.buttons({ secondary: { label: 'Undo', act: 'make-undo' }, primary: { label: 'Open it', act: 'make-open' } })}</div>`
      : `<section class="pp-before" aria-labelledby="pp-before-h"><h3 id="pp-before-h">Before you add it</h3><ul><li>It shows ${t.rows.length} rows, stored in this Project’s folder on this Mac.</li><li>It can’t read pages or sites by itself.</li><li>${rule}</li></ul></section>
        ${DuntonKit.buttons({ secondary: { label: 'Cancel', act: 'project' }, primary: { label: 'Add to this Project', act: 'make-add' } })}`;
    return `<section class="dn-page-section pp-mk" aria-labelledby="pp-mk-h" data-ai-feature="runs"><p class="pp-crumb">${meta(`${esc(p.name)} › ${added ? esc(t.name) : 'Make'}`)}</p><h2 id="pp-mk-h" tabindex="-1">Make a tracker</h2>
      <p>From the Run “${C(r.title)}”, today. Every value keeps the page it came from.</p>
      <fieldset class="pp-set"><legend>Columns</legend><ul class="pp-chips">${chips}</ul><p>${meta('Source and Checked are always kept.')}</p></fieldset>
      <fieldset class="pp-set"><legend>Keeping it up to date</legend><div class="pp-opts">${opts}</div><p>${meta(`Refresh starts a Run with the Skill “${esc(t.skill)}”. It asks you first, like any Run.`)}</p></fieldset>
      <section class="pp-preview" aria-labelledby="pp-prev-h"><div class="pp-prev-head"><h3 id="pp-prev-h">${C(t.name)} ${meta(added ? (weekly ? 'In this Project · refreshes Mondays' : 'In this Project') : `Preview · your ${t.rows.length} rows`)}</h3><button type="button" class="dk-btn dk-quiet" data-act="refresh">Refresh</button></div>${table}</section>
      ${end}</section>`;
  }
  const craftOf = (ctx, p, m) => { const r = recordOf(ctx, p); return r && { id: CRAFT_ID, project: p.id, space: p.defaultSpace, kind: 'tracker', name: r.tracker.name, from: `Run “${r.title}”`, rows: r.tracker.rows.length, refresh: m.refresh === 'weekly' ? 'Every Monday morning' : 'When you press Refresh', made: 'Today 15:21' }; };
  // data.crafts is the one list this view writes (Library › Made reads it): Added puts the tracker in, Undo takes it out.
  const setCraft = (ctx, craft) => { const l = ctx.data.crafts, i = l.findIndex(c => c.id === CRAFT_ID); if (i >= 0) l.splice(i, 1); if (craft) l.push(craft); };
  function projectPage(ctx, p, m, state) {
    const runs = ctx.ai.on('runs');
    if ((state === 'make' || state === 'made') && runs) { const mk = makePart(ctx, p, m, state === 'made'); if (mk) return `${ppTitle(p, false)}${mk}`; }
    const part = runs ? PART_OF[state] ?? null : null;
    return `${ppTitle(p)}<div class="pp-cols" data-part="${part ?? 'none'}"><div class="pp-main">${knowledgePart(ctx, p, m)}</div>${part ? partPanel(ctx, p, m, part) : partRows(ctx, p)}</div>`;
  }

  function render(ctx, state, m) {
    const r = ctx.root;
    let body;
    if (!projectsOn(ctx)) {
      // A space with no Project: a plain start page. The last page and Resume; no Project, no Other Projects.
      body = `${title()}${snapshot(ctx, null)}`;
    } else if (PROJECT_STATES.includes(state)) {
      body = projectPage(ctx, ctx.project, m, state);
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
    const pp = projectsOn(ctx) && PROJECT_STATES.includes(state);
    r.innerHTML = `<div class="dn-page hm${pp ? ' pp' : ''}"><div class="dn-page-body">${body}${pp ? '' : footer(ctx, state)}</div></div>`;
    if (m.focus) { r.querySelector(m.focus)?.focus(); m.focus = null; }
  }

  Dunton.view({
    id: '03-home', variant: 'd', name: 'Snapshot', familiar: 'safari', slot: 'page',
    states: STATES, quietState: 'reentry', taskState: 'reentry',
    settings: ['newView', 'home.pictures', 'ai.project', 'ai.space'],
    keys: ['Enter', 'Escape'],
    mount(ctx) {
      // Project page model: prop (the proposed rule: adopted · dismissed), offerGone (Teach a Skill? Not now), Make's columns
      // left out and refresh, focus (a selector to focus after the next draw), inside (the next state change is the person's
      // own move on this page, so the tracker they added stays; a route from outside starts fresh).
      const m = { sel: null, prop: null, offerGone: false, colsOff: new Set(), refresh: 'press', focus: null, inside: false };
      const draw = () => render(ctx, ctx.state, m);
      const move = (state, focus = 'h1') => { m.inside = true; m.focus = focus; ctx.go('03-home', { state }); };
      const undoable = (text, undo) => ctx.toast(text, { undo: () => { undo(); if (!ctx.signal.aborted) draw(); } });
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
        const b = e.target.closest('[data-act], [data-open], [data-space], [data-part]'); if (!b) return;
        const act = b.dataset.act;
        if (b.dataset.part) return move(b.dataset.part, '#pp-part-h');
        const task = b.dataset.task;
        const pp = {
          project: () => move('project'), 'runs-part': () => move('part-runs', '#pp-part-h'),
          parts: () => { const from = Object.keys(PART_OF).find(k => k === ctx.state); move('project', from ? `[data-part="${from}"]` : 'h1'); },
          'ins-adopt': () => { m.prop = 'adopted'; m.focus = '#pp-ins-h'; draw(); undoable(`Adopted. Every ${followedBy(ctx)} in this Project follows it now.`, () => { m.prop = null; }); },
          'ins-dismiss': () => { m.prop = 'dismissed'; m.focus = '#pp-ins-h'; draw(); undoable('Dismissed. The note stays as it was.', () => { m.prop = null; }); },
          'offer-no': () => { m.offerGone = true; m.focus = '#pp-part-h'; draw(); undoable('Not now. It won’t ask about this again this week.', () => { m.offerGone = false; }); },
          review: () => ctx.go('17-workbench', { state: 'review' }), decide: () => ctx.go('17-workbench', { state: 'decide' }),
          chats: () => ctx.go('06-threads', {}),
          'skill-run': () => ctx.go('17d-run-review', { state: 'grant', input: task }), 'run-again': () => ctx.go('17d-run-review', { state: 'grant', input: task }),
          'save-skill': () => undoable(`Saved as a Skill: “${task}”. It is under Skills.`, () => {}),
          make: () => move('make'), 'make-add': () => move('made', '.pp-added .dk-primary'),
          'make-undo': () => { setCraft(ctx, null); move('make'); ctx.announce('Taken out again. Nothing was added.'); },
          'make-open': () => move('project'),
          refresh: () => ctx.toast('Refresh starts a Run, which asks you first.', { action: { label: 'Set it up', run: () => ctx.go('17d-run-review', { state: 'grant', input: 'Refresh the vendor pricing tracker' }) } }),
        };
        if (pp[act]) return pp[act]();
        if (b.dataset.open) return select(b.dataset.open);
        if (b.dataset.space) return ctx.shell.spaces.activate(b.dataset.space);
        if (act === 'knowledge') return ctx.go('16-knowledge', {});
        if (act === 'resume') return resume();
        if (act === 'activate') return activate(b.dataset.p);
        if (act === 'back') { m.sel = null; return draw(); }
        if (act === 'new') return ctx.go('03-home', { state: 'created' });
        if (act === 'nv-palette') return ctx.settings.set('newView', b.dataset.value, { toast: b.dataset.value === 'palette' ? 'New tabs open the palette over your page' : 'New tabs show Home' });
        if (act === 'all') return ctx.summon('10-switcher', 'open') || undefined;
        if (act === 'pictures') {
          const v = ctx.settings.get('home.pictures');
          return ctx.openMenu([{ heading: ctx.settings.explain('home.pictures').text }, ...ctx.settings.values('home.pictures').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'home.pictures' }))], {
            at: b, label: 'Pictures of your pages', onPick: it => ctx.settings.set('home.pictures', it.value, { toast: it.value === 'off' ? 'Pictures on Home are off' : 'Pictures are kept on this Mac' }) });
        }
        ctx.toast({ find: 'Choose the folder in Finder', restore: 'Restored', retry: 'Still not answering', files: 'The Project’s folder opens in Finder',
          'ins-edit': 'The rules open as text you can change', 'skill-edit': 'The steps open as a list you can change', teach: 'Do the job once. Each step shows here before it is kept.',
          'teach-pages': 'The 4 pages are in your Browsing journal', 'add-conn': 'Sign in on the site, or paste a key. Nothing is lent until a Run asks.' }[act] ?? 'Done');
      }, { signal: ctx.signal });
      // Make's columns and refresh are native checkboxes and radios: the preview follows each change.
      ctx.root.addEventListener('change', e => {
        const t = e.target;
        if (t.dataset.col) { if (t.checked) m.colsOff.delete(t.dataset.col); else m.colsOff.add(t.dataset.col); m.focus = `[data-col="${t.dataset.col}"]`; return draw(); }
        if (t.name === 'pp-refresh') { m.refresh = t.value; m.focus = `input[name="pp-refresh"][value="${t.value}"]`; draw(); }
      }, { signal: ctx.signal });
      for (const id of ['home.pictures', 'newView', 'ai.project', 'ai.space']) ctx.settings.on(id, draw);
      return {
        setState(s) {
          m.sel = s === 'selected' ? 'lisbon' : null;
          if (!m.inside) { m.prop = null; m.offerGone = false; m.colsOff = new Set(); m.refresh = s === 'made' ? 'weekly' : 'press'; m.focus = null; }
          if ((s === 'make' || s === 'made') && ctx.project?.id !== 'halden') ctx.shell.spaces.activate('studio-halden'); // the Run and its table are the Halden Project's
          if (s === 'made' && ctx.ai.on('runs')) setCraft(ctx, craftOf(ctx, proj(ctx, 'halden'), m)); else if (!m.inside) setCraft(ctx, null);
          m.inside = false;
          if (s === 'general' || s === 'first-tab') ctx.shell.spaces.activate('studio-general'); // a first new tab is in a plain space: Home is the plain start page (UX build 4)
          if (s === 'bank') ctx.shell.spaces.activate('studio-halden-review'); // the Onboarding redesign Project's other space, where the bank work is
          if (s === 'created' && projectsOn(ctx)) ctx.toast('Project created', { undo: () => ctx.go('03-home', { state: 'first-run' }) }); // a plain receipt is the toast (T3)
          ctx.shell.status({ runtimeProblem: s === 'runtime-down' ? 'Runtime not answering' : null });
          draw();
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape' && m.sel && ctx.state !== 'selected') { m.sel = null; draw(); return true; }
          if (c === 'Escape' && PROJECT_STATES.includes(ctx.state) && ctx.state !== 'project') { const from = PART_OF[ctx.state] ? `[data-part="${ctx.state}"]` : 'h1'; move('project', from); return true; }
          if (PROJECT_STATES.includes(ctx.state)) return false;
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
