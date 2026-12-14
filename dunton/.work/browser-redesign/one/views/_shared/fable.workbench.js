// Fable · shared workbench module for the three 17-workbench ports (a sidecar, b desk View, c summons).
// Round 1: 17-workbench/{a-sidecar,b-desk-view,c-summons}.html. The ports differ only in the slot and the layout
// function they pass in; every section, state and action lives here. Synthesis §4 (17 row) applied to all three:
// the quiet state is one sentence and two steps, Knowledge-by-kind is its own state, one accent, the Project ⋯ menu
// carries "AI in this Project", the source picker and the Run review are real states, every toast is a route.
(() => {
  const { esc, icon, kbd, fav } = DuntonKit;

  const STATES = [
    { id: 'rest', label: 'Bound Project · since you left' },
    { id: 'keep', label: 'Keep this page (explicit capture)' },
    { id: 'saved', label: 'Saved · receipt' },
    { id: 'decide', label: 'Decide · Persona or Onfido' },
    { id: 'knowledge', label: 'Project Knowledge by kind' },
    { id: 'review', label: 'Review Run r-412', needsAI: 'acts' },
    { id: 'run-failed', label: 'Run r-412 failed', needsAI: 'acts' },
    { id: 'ask', label: 'Ask · scoped composer', needsAI: 'answers' },
    { id: 'provider-down', label: 'Claude unavailable', needsAI: 'answers' },
    { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'no-project', label: 'No Project in this space' },
  ];
  const FINDINGS = [
    { t: 'Persona charges $1.50 per verification above 500 a month', st: 'supported', q: 'Volume pricing: $1.50 per verification after the first 500 each month.', c: 'S1', dup: 'already in Knowledge · 24 Oct' },
    { t: 'Onfido now lists a monthly plan with no minimum term', st: 'supported', q: 'Monthly plans. Cancel any time.', c: 'S2' },
    { t: 'Both vendors keep EU data in the EU: Onfido in Frankfurt, Persona in Dublin', st: 'one source', q: 'Data is stored in our Frankfurt region for EU customers.', c: 'S2' },
  ];
  const SOURCES = [['S1', 'Pricing · Persona'], ['S2', 'Onfido · Pricing · Monthly plans for growing companies'], ['S3', 'onfido-pricing-2026.pdf'], ['S4', 'Halden KYC requirements v2.pdf']];
  const PANEL_OF = { keep: 'keep', saved: 'saved', decide: 'decide', knowledge: 'knowledge', review: 'review', 'run-failed': 'home', ask: 'home', 'provider-down': 'home', 'runtime-down': 'home', 'no-project': 'home', rest: 'home' };

  function create(ctx, { layout, onEscape }) {
    const m = {};
    const reset = state => Object.assign(m, { state, panel: PANEL_OF[state] ?? 'home', kind: 'all', sel: new Set(), scope: new Set(), text: '', proposal: 'open', kept: new Set(), decision: null, pick: null, saving: false, edit: false, receipt: null, focus: 0, pickMode: 'keep' });
    reset('rest');

    // Feature gates. Threads and the composer are the Threads feature of Answers; Runs and their results are the Runs
    // feature of Acts. A space with no Project shows just the browser, so the Project’s helpers are gone there too (ADR-0034).
    const inProject = () => !!ctx.project;
    const threadsOn = () => inProject() && ctx.ai.on('threads');
    const runsOn = () => inProject() && ctx.ai.on('runs');
    const down = () => m.state === 'runtime-down';
    const project = () => ctx.project;
    const tabs = () => ctx.shell.tabs.list().filter(t => !t.view);
    // The active tab, unless it is this view's own tab (the desk View in the page slot): then the first page tab.
    const activeTab = () => { const a = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()); return a && !a.view ? a : tabs()[0]; };
    const halden = () => ctx.data.projects.find(p => p.id === 'halden');
    const need = () => (down() ? 'disabled' : '');
    const threadTab = t => ctx.shell.tabs.list().find(x => x.title === t.title);

    /* ── sections ── */
    const head = () => {
      const p = project();
      const aiShown = ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off';
      return `<header class="fw-head"><h1 id="fw-h" tabindex="-1">${icon(p.glyph, 20)}<span data-heft="content">${esc(p.name)}</span></h1>
        ${aiShown ? `<button type="button" class="dk-iconbtn" data-act="project-menu" aria-label="Project menu" aria-haspopup="menu">${icon('more')}</button>` : ''}
        <p class="fw-where" data-text="meta">${DuntonKit.plate(ctx.space.id)} · ${down() ? 'Runtime not answering since 15:04' : 'Runtime checked 15:19'}</p></header>`;
    };
    const since = () => {
      if (down()) return `<p class="fw-since"><span class="fw-when">Since you left · 13:20</span> Not known yet: the Runtime is not answering. Browsing works. <button type="button" class="dk-link" data-act="repair">Open repair</button></p>`;
      if (runsOn()) {
        if (m.state === 'run-failed') return `<p class="fw-since" data-ai-feature="runs"><span class="fw-when">Since you left · 13:20</span> Run r-412 stopped at source 3 of 4; 2 findings are kept as unverified. <button type="button" class="dk-link" data-act="retry">Retry from source 3</button> <button type="button" class="dk-link" data-act="review">Review the 2 findings</button></p>`;
        if (m.proposal !== 'open') return `<p class="fw-since" data-ai-feature="runs"><span class="fw-when">Since you left · 13:20</span> Run r-412 reviewed: ${m.proposal === 'rejected' ? 'proposal rejected, finding kept' : '1 finding marked out of date'}.</p>`;
        return `<p class="fw-since" data-ai-feature="runs"><span class="fw-when">Since you left · 13:20</span> <span data-heft="content">Run r-412 finished with 3 findings and 1 proposal</span>. <button type="button" class="dk-link" data-act="review">Review</button></p>`;
      }
      return `<p class="fw-since"><span class="fw-when">Since you left · 13:20</span> <span data-heft="content">Andrei P. wrote in #halden-squad: vendor decision needed by Friday</span>.</p>`;
    };
    const needs = () => {
      const p = halden();
      if (m.decision) return `<p class="fw-need">Decided: <b>${esc(m.decision)}</b> for the document check · 15:21.</p>`;
      return `<p class="fw-need"><b data-heft="content">${esc(p.why)}</b> ${threadsOn() ? `<button type="button" class="dk-btn dk-quiet" data-act="open-thread" data-i="0" data-ai-feature="threads">Open the Thread</button>` : ''}<button type="button" class="dk-btn dk-primary" data-act="decide" ${need()}>Decide</button></p>`; // text first, the primary last (founder, UX build 6)
    };
    const keep = () => {
      const t = activeTab();
      return `<p class="fw-keep"><button type="button" class="dk-btn" data-act="keep" ${need()}>Keep this page ${kbd('⌘⇧S')}</button><button type="button" class="dk-link" data-act="picker" ${need()}>Choose Views</button>
        <span class="fw-this" data-text="meta">${t ? fav(t.site) : ''}<span data-heft="content">${esc(t?.title ?? '')}</span></span></p>`;
    };
    const know = () => {
      const p = halden();
      return `<p class="fw-know"><button type="button" class="dk-link" data-act="knowledge">Project Knowledge</button> <span data-text="meta">${p.counts.sources} sources · ${p.counts.decisions} decisions${runsOn() && m.proposal === 'open' ? ' · 1 proposal to review' : ''}</span> · <button type="button" class="dk-link" data-act="restore">Restore a Working Set</button></p>`;
    };
    const threads = () => {
      if (!threadsOn()) return '';
      const ts = ctx.data.threads.filter(t => t.project === 'halden');
      const pd = m.state === 'provider-down';
      return `<section class="fw-threads" data-ai-feature="threads" aria-labelledby="fw-th"><h2 id="fw-th">Threads <span data-text="meta">${ts.length}</span></h2>
        ${pd ? `<p class="fw-problem" role="status">Claude is not answering (503 at 15:18). “KYC vendor comparison” is read-only; your 18 messages are kept. ChatGPT works. <button type="button" class="dk-link" data-act="retry-provider">Check again</button></p>` : ''}
        <ul class="fw-list">${ts.map((t, i) => `<li>${fav(t.provider)}<span class="fw-t" data-heft="content">${esc(t.title)}</span><span data-text="meta">${t.messages} messages · ${esc(t.last)}${pd && t.provider === 'claude' ? ' · read-only' : ''}</span><button type="button" class="dk-btn dk-quiet" data-act="open-thread" data-i="${i}">Open</button></li>`).join('')}</ul></section>`;
    };
    const composer = () => {
      if (!threadsOn()) return '';
      const p = project();
      const q = m.text.trim().toLowerCase();
      const hits = q.length >= 3 ? ctx.data.knowledge.filter(k => k.title.toLowerCase().includes(q)) : [];
      const chips = [...m.scope].map(id => { const t = ctx.shell.tabs.list().find(x => x.id === id); return t ? `<span class="fw-chip">${fav(t.site)}<span data-heft="content">${esc(t.title)}</span><button type="button" data-unscope="${esc(id)}" aria-label="Remove ${esc(t.title)}">${icon('close', 12)}</button></span>` : ''; }).join('');
      const open = m.state === 'ask' || m.text;
      return `<section class="fw-composer" data-ai-feature="threads" aria-label="Ask about this Project">
        <textarea id="fw-ask" rows="1" placeholder="Ask about ${esc(p.name)}…" aria-label="Ask about this Project" ${need()}>${esc(m.text)}</textarea>
        ${open ? `<p class="fw-scope" data-text="meta">The Thread gets: ${chips || 'your words only'} <button type="button" class="dk-link" data-act="scope">Add sources</button></p>
        ${q.length >= 3 ? `<p class="fw-found" data-text="meta">${hits.length ? `In this Project: ${hits.length} match · ${esc(hits[0].title)}` : 'In this Project: no match'} · found on this Mac, no model</p>` : ''}
        <p class="fw-handoff">${runsOn() ? `<button type="button" class="dk-btn" data-act="run" data-ai-feature="runs" ${need()}>Set up a Run</button>` : ''}<button type="button" class="dk-btn dk-primary" data-act="thread-menu" aria-haspopup="menu" ${need()}>Continue in a Thread</button><span data-text="meta">Nothing is sent until you choose.</span></p>` : ''}</section>`;
    };
    const health = () => (down() ? `<p class="fw-problem" role="status">The Runtime stopped answering at 15:04. Browsing works; these facts are from 15:04. Keep and decide${threadsOn() ? ', and Threads,' : ''} wait until it is back. <button type="button" class="dk-link" data-act="retry-runtime">Check again</button></p>` : '');

    /* ── sub-panels ── */
    const tape = (word, lines, tail, acts) => `<div class="fw-tape" role="status" tabindex="-1" id="fw-tape"><span class="fw-stamp" aria-hidden="true">d</span><div class="fw-saved">${esc(word)}</div>${lines.map(l => `<div>${l}</div>`).join('')}<div data-text="meta">${esc(tail)}</div><p class="fw-acts">${acts}</p></div>`;
    const keepPanel = () => {
      const t = activeTab();
      if (m.receipt) return tape('saved', m.receipt, `rcpt-9a52 · Browser core ✓ · Runtime ✓`, `<button type="button" class="dk-btn" data-act="open-knowledge">Open in Knowledge</button><button type="button" class="dk-btn dk-quiet" data-act="home">Done</button>`);
      return `<div class="fw-panel"><h2>Keep this page as a source</h2>
        <p class="fw-target">${fav(t.site)}<b data-heft="content">${esc(t.title)}</b><span data-text="meta" data-heft="content">${esc(t.url)}</span></p>
        <p class="fw-facts">Reads the title, the address and the visible text. Not other Views, cookies or form values.</p>
        <p data-text="meta">Browser core ✓ may be kept · Runtime ✓ sources allowed here</p>
        <p class="fw-acts"><button type="button" class="dk-btn dk-quiet" data-act="home">Not now</button><button type="button" class="dk-btn dk-primary" data-act="do-keep" ${m.saving ? 'disabled' : ''}>${m.saving ? 'Saving…' : 'Keep as source'}</button></p></div>`;
    };
    const pickerPanel = () => {
      const list = tabs(), n = m.sel.size, cap = m.pickMode === 'keep';
      return `<div class="fw-panel"><h2>${cap ? 'Choose the Views to keep' : 'Choose sources for the Thread'}</h2><p data-text="meta">${cap ? 'Choosing is not keeping. Nothing is read until you confirm.' : 'Only what you choose here is sent.'}</p>
        <div class="fw-picks" role="group" aria-label="Views" data-choice-set>${list.map(t => `<button type="button" role="checkbox" aria-checked="${m.sel.has(t.id)}" data-sel="${esc(t.id)}"><span class="fw-box" aria-hidden="true">${m.sel.has(t.id) ? icon('check', 12) : ''}</span>${fav(t.site)}<span data-heft="content">${esc(t.title)}</span></button>`).join('')}</div>
        <p class="fw-acts"><button type="button" class="dk-btn dk-quiet" data-act="home">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="${cap ? 'do-keep-many' : 'use-scope'}" ${n ? '' : 'disabled'}>${cap ? `Keep ${n} of ${list.length} Views` : `Use ${n} as sources`}</button></p></div>`;
    };
    const decidePanel = () => {
      if (m.receipt) return tape('decided', m.receipt, 'rcpt-9a56 · Decisions: 8', `<button type="button" class="dk-btn dk-quiet" data-act="home">Done</button>`);
      const ev = ctx.data.knowledge.filter(k => k.kind === 'finding' || k.kind === 'question');
      const opts = [['Persona', 'per-verification pricing · data in Dublin'], ['Onfido', 'monthly plan now listed · data in Frankfurt']];
      return `<div class="fw-panel"><h2 data-heft="content">${esc(halden().why)}</h2><p data-text="meta">Open since 21 Oct${threadsOn() ? ' · from Thread “KYC vendor comparison”' : ''}</p>
        <ul class="fw-list fw-evidence" aria-label="Evidence">${ev.map(k => `<li><span data-text="meta">${k.kind}</span><span data-heft="content">${esc(k.title)}</span></li>`).join('')}</ul>
        <div role="radiogroup" aria-label="Vendor" class="fw-opts" data-choice-set>${opts.map(([o, d]) => `<button type="button" role="radio" aria-checked="${m.pick === o}" data-pick="${o}"><span class="fw-rad" aria-hidden="true"></span><b>${o}</b><span data-text="meta">${d}</span></button>`).join('')}</div>
        <p class="fw-acts"><button type="button" class="dk-btn dk-quiet" data-act="home">Keep it open</button><button type="button" class="dk-btn dk-primary" data-act="record" ${m.pick ? '' : 'disabled'}>Record decision${m.pick ? `: ${m.pick}` : ''}</button></p></div>`;
    };
    const knowledgePanel = () => {
      const kinds = ['decision', 'finding', 'note', 'question', 'memory'].concat(runsOn() && m.proposal === 'open' ? ['proposal'] : []);
      const label = k => ({ decision: 'Decisions', finding: 'Findings', note: 'Notes', question: 'Questions', memory: 'Memory', proposal: 'Proposals' })[k];
      const all = ctx.data.knowledge.filter(k => k.kind !== 'proposal' || (runsOn() && m.proposal === 'open'));
      const list = m.kind === 'all' ? all : all.filter(k => k.kind === m.kind);
      const dense = list.length > 5; // All: titles only; one kind: title and where it came from
      return `<div class="fw-panel"><h2>Project Knowledge <span data-text="meta">${halden().counts.sources} sources · ${halden().counts.decisions} decisions</span></h2>
        <div class="fw-kinds" role="tablist" aria-label="Kind" data-choice-set>${['all', ...kinds].map(k => `<button type="button" role="tab" aria-selected="${m.kind === k}" data-kind="${k}">${k === 'all' ? `All <span data-text="meta">${all.length}</span>` : label(k)}</button>`).join('')}</div>
        <ul class="fw-list fw-klist">${list.map(k => `<li ${k.kind === 'proposal' ? 'data-ai-feature="runs"' : ''}><span data-text="meta">${k.kind}</span><span><span data-heft="content">${esc(k.title)}</span>${k.kind === 'finding' && k.title.startsWith('Onfido') && m.proposal === 'accepted' ? ' <span data-text="meta">· out of date, 27 Oct</span>' : ''}${dense ? '' : `<br><span data-text="meta" data-heft="content">${esc(k.meta)}</span>`}${k.kind === 'proposal' ? ` <button type="button" class="dk-link" data-act="review">Review</button>` : ''}</span></li>`).join('')}</ul>
        <p class="fw-acts"><button type="button" class="dk-btn" data-act="open-knowledge">Open the library</button><button type="button" class="dk-link" data-act="export">Export</button><button type="button" class="dk-link" data-act="vault">Project files</button></p></div>`;
    };
    const reviewPanel = () => {
      const failed = m.state === 'run-failed';
      const fs = failed ? FINDINGS.slice(0, 2) : FINDINGS;
      const findings = fs.map((f, i) => `<article class="fw-finding" tabindex="0" data-fi="${i}" aria-label="Finding ${i + 1}"><p><span data-text="meta">${i + 1} of ${fs.length}</span> <b ${f.dup ? 'data-heft="content"' : ''}>${esc(f.t)}</b> <span data-text="meta">· ${failed ? 'unverified, Run stopped' : f.st}</span></p>
          <blockquote class="fw-quote">${esc(f.q)} <span data-text="meta">[${f.c}]</span></blockquote>
          <p class="fw-acts">${f.dup ? `<span data-text="meta">${f.dup}</span>` : m.kept.has(i) ? `<span data-text="meta">kept · 1 finding saved · 15:21</span>` : `<button type="button" class="dk-btn" data-keep="${i}" ${need()}>Keep as finding</button>`}</p></article>`).join('');
      let proposal = '';
      if (!failed && m.proposal === 'open') proposal = `<section class="fw-proposal" tabindex="0" aria-label="Proposal"><p><span data-text="meta">Proposal · needs your review</span><br><b data-heft="content">${esc(ctx.data.knowledge[6].title)}</b></p>
          <p data-text="meta">Base: finding of 22 Oct from onfido-pricing-2026.pdf [S3]. New: [S2]. Effect: the finding stays, marked out of date, linked to [S2]. Nothing is deleted.</p>
          ${m.edit ? `<textarea id="fw-edit" aria-label="Edit the proposal" rows="2">Mark “Onfido requires a 12-month minimum contract” as out of date: onfido.com/pricing lists monthly plans (checked 27 Oct).</textarea>` : ''}
          <p class="fw-acts">${m.edit ? `<button type="button" class="dk-btn dk-quiet" data-act="edit-cancel">Keep the original</button><button type="button" class="dk-btn dk-primary" data-act="accept-edit">Save edited</button>` : `<button type="button" class="dk-btn" data-act="edit">Edit ${kbd('E')}</button><button type="button" class="dk-btn dk-quiet" data-act="reject">Reject ${kbd('R')}</button><button type="button" class="dk-btn dk-primary" data-act="accept" ${need()}>Accept ${kbd('A')}</button>`}</p></section>`;
      else if (!failed) proposal = m.receipt ? tape('marked', m.receipt, 'r-412 · rcpt-9a54 · nothing deleted', `<button type="button" class="dk-btn dk-quiet" data-act="home">Done</button>`) : `<p class="fw-need">Proposal rejected · finding kept as it was · 15:21.</p>`;
      return `<div class="fw-panel" data-ai-feature="runs"><h2><span data-heft="content">${esc(ctx.data.runs[0].title)}</span> <span data-text="meta">Run r-412 · ${failed ? 'stopped at source 3 of 4' : 'finished 15:13 · 4 sources · 9 min'}</span></h2>
        ${failed ? `<p class="fw-problem" role="status">onfido-pricing-2026.pdf could not be opened (moved after the grant). Sources 1 and 2 were read. No Knowledge was written. <button type="button" class="dk-link" data-act="retry">Retry from source 3</button></p>` : ''}
        <p class="fw-sources" data-text="meta">${SOURCES.map(([s, t], i) => `[${s}] <span data-heft="content">${esc(t)}</span>${failed && i >= 2 ? ' (not read)' : ''}`).join(' · ')}</p>
        ${findings}${proposal}<p class="fw-acts"><button type="button" class="dk-link" data-act="run-workspace">Open the Run workspace</button></p></div>`;
    };
    const noProject = () => `<div class="fw-panel fw-none"><h1 id="fw-h" tabindex="-1">No Project in this space</h1><p>Space <b data-heft="content">${esc(ctx.space.name)}</b> on ${DuntonKit.plate(ctx.space.id, { compact: true })} has no Project. Browsing works as usual; Dunton does not guess a Project from your tabs.</p>
      <p class="fw-acts"><button type="button" class="dk-btn dk-quiet" data-act="choose">Choose a Project</button><button type="button" class="dk-btn dk-primary" data-act="home-page">Open Project Home</button></p></div>`;

    const parts = () => ({
      head, since, needs, keep, know, threads, composer, health,
      panel: { keep: keepPanel, saved: keepPanel, picker: pickerPanel, decide: decidePanel, knowledge: knowledgePanel, review: reviewPanel }[m.panel] ?? null,
      title: { keep: 'Keep', saved: 'Keep', picker: 'Choose Views', decide: 'Decide', knowledge: 'Project Knowledge', review: 'Review' }[m.panel] ?? '',
    });

    function draw() {
      if (m.panel === 'review' && !runsOn()) m.panel = 'home'; // Runs off: the Run and its review do not exist
      const focused = document.activeElement?.closest?.('[data-act]')?.dataset.act;
      if (!project()) ctx.root.innerHTML = layout({ none: noProject(), m, ctx });
      else ctx.root.innerHTML = layout({ ...parts(), m, ctx });
      if (focused) ctx.root.querySelector(`[data-act="${focused}"]`)?.focus();
    }
    const refocus = sel => requestAnimationFrame(() => ctx.root.querySelector(sel)?.focus());

    /* ── actions ── */
    function openThread(i) {
      const t = ctx.data.threads.filter(x => x.project === 'halden')[i];
      const tab = threadTab(t);
      if (tab) ctx.shell.tabs.activate(tab.id); else ctx.shell.tabs.open({ title: t.title, url: t.provider === 'claude' ? 'claude.ai/chat/7f3e…' : 'chatgpt.com/c/…', site: t.provider });
      if (ctx.summoned) ctx.close();
    }
    function act(name, b) {
      const needsRt = ['keep', 'picker', 'decide', 'do-keep', 'accept', 'record', 'retry', 'thread-menu', 'run'];
      if (needsRt.includes(name) && down()) return ctx.toast('Needs the Runtime. Browsing still works.');
      switch (name) {
        case 'home': m.panel = 'home'; m.receipt = null; m.edit = false; draw(); return;
        case 'keep': m.panel = 'keep'; m.receipt = null; m.saving = false; draw(); return refocus('[data-act="do-keep"]');
        case 'picker': m.panel = 'picker'; m.pickMode = 'keep'; m.sel = new Set(); draw(); return;
        case 'scope': m.panel = 'picker'; m.pickMode = 'scope'; m.sel = new Set(m.scope); draw(); return;
        case 'use-scope': m.scope = new Set(m.sel); m.panel = 'home'; draw(); return refocus('#fw-ask');
        case 'decide': m.panel = 'decide'; m.receipt = null; m.pick = null; draw(); return refocus('[role="radio"]');
        case 'knowledge': m.panel = 'knowledge'; draw(); return refocus('[role="tab"][aria-selected="true"]');
        case 'review': m.panel = 'review'; m.focus = 0; draw(); return refocus('.fw-finding');
        case 'do-keep': {
          m.saving = true; draw();
          const t = activeTab();
          setTimeout(() => { if (ctx.signal.aborted) return; m.saving = false; m.panel = 'saved'; m.receipt = [`1 source · <span data-heft="content">${esc(t.title)}</span>`, `to <span data-heft="content">${esc(halden().name)}</span> · 15:21`]; draw(); ctx.announce('Saved. 1 source.'); ctx.toast(`Kept ${t.title} in ${halden().name}`, { undo: () => { m.panel = 'home'; m.receipt = null; draw(); } }); refocus('#fw-tape'); }, 400);
          return;
        }
        case 'do-keep-many': { const n = m.sel.size; m.panel = 'saved'; m.receipt = [`${n} source${n > 1 ? 's' : ''} · ${[...m.sel].map(id => `<span data-heft="content">${esc(ctx.shell.tabs.list().find(t => t.id === id)?.title ?? '')}</span>`).join(' · ')}`, `to <span data-heft="content">${esc(halden().name)}</span> · 15:21 · the other Views were not read`]; draw(); ctx.toast(`Kept ${n} Views in ${halden().name}`, { undo: () => { m.panel = 'home'; m.receipt = null; draw(); } }); return refocus('#fw-tape'); }
        case 'record': m.decision = m.pick; m.receipt = [`<b>${esc(m.pick)}</b> · document-check vendor`, `to <span data-heft="content">${esc(halden().name)}</span> · 15:21${threadsOn() ? ' · from Thread “KYC vendor comparison”' : ''}`]; draw(); ctx.toast(`Decision recorded: ${m.pick}`, { undo: () => { m.decision = null; m.receipt = null; m.panel = 'home'; draw(); } }); return refocus('#fw-tape');
        case 'accept': m.proposal = 'accepted'; m.receipt = ['1 finding · out of date · 27 Oct', '<span data-heft="content">Onfido requires a 12-month minimum contract</span> → linked to [S2]']; draw(); ctx.toast('1 finding marked out of date', { undo: () => { m.proposal = 'open'; m.receipt = null; draw(); } }); return refocus('#fw-tape');
        case 'edit': m.edit = true; draw(); return refocus('#fw-edit');
        case 'edit-cancel': m.edit = false; draw(); return;
        case 'accept-edit': m.proposal = 'accepted'; m.edit = false; m.receipt = ['1 finding · out of date · 27 Oct · with your edit']; draw(); ctx.toast('Saved with your edit', { undo: () => { m.proposal = 'open'; m.receipt = null; draw(); } }); return refocus('#fw-tape');
        case 'reject': m.proposal = 'rejected'; m.receipt = null; draw(); ctx.toast('Proposal rejected. Finding kept.', { undo: () => { m.proposal = 'open'; draw(); } }); return;
        case 'retry': ctx.toast('Run r-412 restarted from source 3'); return ctx.go('17d-run-review', {});
        case 'run': case 'run-workspace': return ctx.go('17d-run-review', {});
        case 'restore': return ctx.go('14-restore', {});
        case 'open-knowledge': return ctx.go('16-knowledge', {});
        case 'export': return ctx.go('25-export-sync', {});
        case 'vault': return ctx.go('26-vault', {});
        case 'repair': return ctx.go('17e-health', {});
        case 'home-page': return ctx.go('03-home', {});
        case 'choose': return ctx.summon('10-switcher', 'open') || ctx.go('10-switcher', {});
        case 'retry-runtime': return ctx.toast('Checked 15:21 · still not answering. Browsing works.');
        case 'retry-provider': return ctx.toast('Claude is still not answering (503). ChatGPT works.');
        case 'open-thread': return openThread(+b.dataset.i);
        case 'thread-menu': {
          const ts = ctx.data.threads.filter(t => t.project === 'halden'), pd = m.state === 'provider-down';
          const items = ts.map((t, i) => ({ label: t.title, note: `${ctx.data.sites[t.provider].name} · ${t.messages} messages${pd && t.provider === 'claude' ? ' · not answering (503)' : ''}`, i, off: pd && t.provider === 'claude' }));
          items.push({ label: 'New Thread in this Project', note: 'provider chosen next', i: 'new' });
          return ctx.openMenu(items, { at: b, label: 'Continue in a Thread', onPick: it => {
            if (it.off) return ctx.toast('Claude is not answering. Pick the ChatGPT Thread or wait.');
            const n = m.scope.size;
            if (it.i === 'new') { ctx.shell.tabs.open({ title: 'New Thread', url: 'claude.ai/new', site: 'claude' }); }
            else openThread(it.i);
            ctx.toast(`Handed to a Thread: your words and ${n} source${n === 1 ? '' : 's'}`);
          } });
        }
        case 'project-menu': {
          const off = ctx.settings.get('ai.project') === 'off';
          const headTxt = ctx.settings.explain('ai.project').text.replace('Same as Profile', `Same as ${DuntonKit.short(ctx.profile)}`);
          return ctx.openMenu([{ heading: `AI in this Project: ${headTxt}` }, off ? { label: 'Change in Settings', act: 'settings' } : { label: 'Turn off AI in this Project', act: 'ai-off', setting: 'ai.project' }], {
            at: b, label: 'Project', onPick: it => (it.act === 'settings' ? ctx.openSettings({ settingId: 'ai.project' }) : ctx.settings.set('ai.project', 'off', { toast: 'AI is off in this Project' })) });
        }
      }
    }

    ctx.root.addEventListener('click', e => {
      const t = e.target.closest('[data-act],[data-kind],[data-pick],[data-sel],[data-keep],[data-unscope]');
      if (!t) return;
      if (t.dataset.act) return act(t.dataset.act, t);
      if (t.dataset.kind) { m.kind = t.dataset.kind; draw(); return refocus(`[data-kind="${m.kind}"]`); }
      if (t.dataset.pick) { m.pick = t.dataset.pick; draw(); return refocus(`[data-pick="${m.pick}"]`); }
      if (t.dataset.sel) { m.sel.has(t.dataset.sel) ? m.sel.delete(t.dataset.sel) : m.sel.add(t.dataset.sel); draw(); return refocus(`[data-sel="${t.dataset.sel}"]`); }
      if (t.dataset.keep != null) { m.kept.add(+t.dataset.keep); ctx.toast('1 finding kept', { undo: () => { m.kept.delete(+t.dataset.keep); draw(); } }); return draw(); }
      if (t.dataset.unscope) { m.scope.delete(t.dataset.unscope); return draw(); }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('input', e => {
      if (e.target.id !== 'fw-ask') return;
      const was = m.text; m.text = e.target.value;
      if (!!was !== !!m.text || m.text.trim().length >= 3 || was.trim().length >= 3) { const pos = e.target.selectionStart; draw(); const n = ctx.root.querySelector('#fw-ask'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('keydown', e => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (m.panel !== 'review') return;
      const items = [...ctx.root.querySelectorAll('.fw-finding, .fw-proposal')], i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] ?? items[0])?.focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); (items[i - 1] ?? items[items.length - 1])?.focus(); }
      else if (m.proposal === 'open' && !m.edit && document.activeElement?.closest('.fw-proposal')) { const k = e.key.toLowerCase(); if (k === 'a') act('accept'); else if (k === 'e') act('edit'); else if (k === 'r') act('reject'); }
    }, { signal: ctx.signal });
    ctx.settings.on('ai.project', draw);

    return {
      m, draw,
      setState(s) {
        reset(s);
        if (s === 'no-project') { if (ctx.space.id !== 'studio-general') ctx.shell.spaces.activate('studio-general'); }
        else if (!ctx.project || ctx.project.id !== 'halden') ctx.shell.spaces.activate('studio-halden');
        if (s === 'saved') m.receipt = [`1 source · <span data-heft="content">${esc(activeTab()?.title ?? '')}</span>`, `to <span data-heft="content">${esc(halden().name)}</span> · 15:21`];
        if (s === 'decide') m.pick = 'Persona';
        if (s === 'ask') { m.text = 'Which vendor fits the liveness rule?'; m.scope = new Set(tabs().slice(1, 3).map(t => t.id)); }
        draw();
        if (ctx.summoned) refocus('#fw-h');
      },
      update: draw,
      onKey(c) {
        if (c === 'Shift+Meta+S') { act('keep'); return true; }
        if (c === 'Escape') {
          if (m.panel !== 'home' && m.panel !== PANEL_OF[m.state]) { act('home'); return true; }
          if (m.panel !== 'home') { m.panel = 'home'; m.receipt = null; draw(); return true; }
          onEscape(); return true;
        }
        return false;
      },
      unmount() {},
    };
  }

  window.FableWorkbench = { STATES, create, SETTINGS: ['ai.project'], KEYS: ['Escape', 'Shift+Meta+S'] };
})();
