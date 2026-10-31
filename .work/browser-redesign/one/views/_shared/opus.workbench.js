// Opus shared pieces for the 17-workbench ports (D Letter, E One at a time, F Record): Run r-412's output, the review
// model, routes, menus, verdicts, status, receipts, capture and the scoped composer. Round 1: 17-workbench/_shared-opus.js.
// Off means gone: every Run, Thread and provider piece checks its own feature (ctx.ai.on) and the interface level.
// Nesting: kbd hints sit beside buttons, never inside (a kbd is a box; a box in a box in a box blocks).
(() => {
  const { esc, icon, kbd, fav } = DuntonKit;

  // A feature is on only at Standard level and with its own switch and master on. Minimal level shows no AI at all.
  const on = (ctx, f) => ctx.interfaceLevel === 'standard' && ctx.ai.on(f);
  const proj = ctx => ctx.data.projects.find(p => p.id === 'halden');
  const run = ctx => ctx.data.runs.find(r => r.id === 'r-412');

  // Run r-412: what it read, found and proposes. Not in DuntonData yet (requested in core/REQUESTS.md), so it is
  // measured as Dunton UI. `dd` marks the strings that are DuntonData (tagged as content).
  const SOURCES = [
    { id: 'S1', site: 'persona', title: 'Pricing · Persona', url: 'withpersona.com/pricing', read: '13:43' },
    { id: 'S2', site: 'onfido', title: 'Pricing · Onfido', url: 'onfido.com/pricing', read: '13:44' },
    { id: 'S3', site: 'drive', title: 'onfido-pricing-2026.pdf', url: 'onfido-pricing-2026.pdf', read: '13:45' },
    { id: 'S4', site: 'drive', title: 'Halden KYC requirements v2.pdf', url: 'drive.google.com/file/d/1hK…/view', read: '13:46' },
  ];
  const REVIEW = [
    { id: 'f1', type: 'finding', dd: true, t: 'Persona charges $1.50 per verification above 500 a month', ok: true, q: 'Volume pricing: $1.50 per verification after the first 500 each month.', c: 'S1', known: 'Already in Project Knowledge since 24 Oct. Nothing new to keep.' },
    { id: 'f2', type: 'finding', t: 'Onfido now lists a monthly plan with no minimum term', ok: true, q: 'Monthly plans. Cancel any time. Annual plans save 15%.', c: 'S2' },
    { id: 'f3', type: 'finding', t: 'Onfido stores EU customers’ data in Frankfurt', ok: false, q: 'Data is stored in our Frankfurt region for EU customers.', c: 'S2', why: 'Only one source says so, and it is the vendor’s own page.' },
    { id: 'p1', type: 'proposal', t: 'Mark a finding out of date', target: 'Onfido requires a 12-month minimum contract', targetCite: 'S3', after: 'Out of date since 27 Oct: Onfido now lists a monthly plan with no minimum term.', reason: 'onfido.com/pricing now lists monthly plans with no minimum term.', c: 'S2', effect: 'The old finding stays in the record, marked out of date. Nothing is deleted.' },
  ];
  const WORD = { keep: 'Kept', skip: 'Skipped', known: 'Already known', accept: 'Accepted', edit: 'Accepted with your words', reject: 'Rejected' };
  const GLYPH = { keep: 'check', skip: 'right', known: 'check', accept: 'check', edit: 'check', reject: 'close' };
  const fresh = () => ({ rv: { f1: 'known', f2: null, f3: null, p1: null }, ri: 1, editing: false, editText: null, reviewed: false, decided: null, receipt: null, saving: false, sel: null, kind: null, seg: 'needs', ci: 0 });
  const srcOf = id => SOURCES.find(s => s.id === id);
  const cite = id => (id ? `<span class="ow-cite" data-text="meta">[${id}]</span>` : '');
  function nextOpen(M, from) { for (let k = 1; k <= REVIEW.length; k++) { const j = (from + k) % REVIEW.length; if (!M.rv[REVIEW[j].id]) return j; } return -1; }
  function summary(M) {
    const c = { keep: 0, skip: 0, known: 0, accept: 0, edit: 0, reject: 0, open: 0 };
    for (const it of REVIEW) { const v = M.rv[it.id]; if (v) c[v]++; else c.open++; }
    const parts = [];
    if (c.keep) parts.push(`keep ${c.keep} finding${c.keep > 1 ? 's' : ''}`);
    if (c.accept || c.edit) parts.push('mark 1 finding out of date');
    if (c.skip) parts.push(`skip ${c.skip}`);
    if (c.reject) parts.push('reject the change');
    return { ...c, parts, total: REVIEW.length, done: REVIEW.length - c.open };
  }
  // Applies one review choice. Returns false when the item cannot take that verb.
  function choose(M, i, verb) {
    const it = REVIEW[i]; if (!it || it.known || M.reviewed) return false;
    if (it.type === 'finding' ? !['keep', 'skip'].includes(verb) : !['accept', 'edit', 'reject'].includes(verb)) return false;
    M.rv[it.id] = verb; M.editing = false;
    const n = nextOpen(M, i); if (n >= 0) M.ri = n;
    return true;
  }
  function reviewReceipt(ctx, M) {
    const s = summary(M), lines = [];
    if (s.keep) lines.push(`${s.keep} finding${s.keep > 1 ? 's' : ''} kept`);
    if (s.accept || s.edit) lines.push('1 finding marked out of date · nothing deleted');
    if (s.skip || s.reject) lines.push(`${s.skip + s.reject} not kept`);
    lines.push(`to ${proj(ctx).name} · 15:21`);
    return { word: 'saved', lines, tail: 'r-412 · rcpt-9a57 · checked by the Runtime' };
  }
  const decideReceipt = (ctx, choice) => ({ word: 'decided', lines: [`${choice} · document-check vendor`, `to ${proj(ctx).name} · 15:21`, 'The open question stays open'], tail: 'rcpt-9a56 · checked by the Runtime' });

  // Facts per vendor. Run facts exist only with Runs on. One accent: a fact's status is a word, never a colour.
  function vendorFacts(ctx, M) {
    const runs = on(ctx, 'runs'), outdated = M.reviewed && ['accept', 'edit'].includes(M.rv.p1);
    return [
      { id: 'Persona', key: '1', site: 'persona', facts: [['$1.50 per verification above 500 a month', 'supported', 'S1']] },
      { id: 'Onfido', key: '2', site: 'onfido', facts: [
        ...(runs ? [['Monthly plans with no minimum term', M.reviewed && M.rv.f2 === 'keep' ? 'supported' : 'new, not reviewed', 'S2']] : []),
        ['A 12-month minimum contract', outdated ? 'out of date' : runs ? 'may be out of date' : 'noted 22 Oct', 'S3'],
      ] },
    ];
  }
  const openQuestion = ctx => ctx.data.knowledge.find(k => k.kind === 'question');

  // Project Knowledge, newest first. A Run's proposal exists only with Runs on.
  function knowledge(ctx, M) {
    let list = ctx.data.knowledge.filter(k => k.kind !== 'proposal' || on(ctx, 'runs')).map(k => ({ ...k }));
    if (M.reviewed) {
      list = list.filter(k => k.kind !== 'proposal');
      if (['accept', 'edit'].includes(M.rv.p1)) list.forEach(k => { if (k.title.startsWith('Onfido requires')) k.old = true; });
      REVIEW.filter(r => r.type === 'finding' && M.rv[r.id] === 'keep').forEach(r => list.unshift({ kind: 'finding', title: r.t, meta: `From your review at 15:21 · [${r.c}]`, fresh: true }));
    }
    if (M.decided) list.unshift({ kind: 'decision', title: `Use ${M.decided} for document checks`, meta: 'Recorded 15:21 · rcpt-9a56', fresh: true });
    return list;
  }
  const KINDS = [['decision', 'Decisions'], ['finding', 'Findings'], ['note', 'Notes'], ['question', 'Open questions'], ['memory', 'Memory'], ['proposal', 'Proposals']];
  const KIND_GLYPH = { decision: 'check', finding: 'search', note: 'book', question: 'info', memory: 'pin', proposal: 'tag' };

  // Two independent checks, each with its own verdict.
  const VERDICTS = {
    capture: [[1, 'Browser core', 'can read this View: not a sign-in, payment or private page'], [1, 'Runtime', 'this Project accepts web sources']],
    captureMany: [[1, 'Browser core', 'can read every chosen View'], [1, 'Runtime', 'this Project accepts web sources']],
  };
  const verdicts = mode => `<ul class="ow-verdicts" aria-label="Two separate checks">${VERDICTS[mode].map(([okay, who, what]) => `<li>${icon(okay ? 'check' : 'close', 14)}<span><b>${who}</b> · ${esc(what)}</span></li>`).join('')}</ul>`;

  // Status: what failed → what is still safe → one or two safe next actions. Unboxed: a rule on the left only.
  const STATUS = {
    runtime: { title: 'The Runtime is not answering', since: 'since 15:16', lines: ['Browsing, tabs and downloads still work. What you see here was confirmed at 15:14.', 'Keeping pages, reviews and decisions wait until it is back. Nothing is lost.'], acts: [['Try again', 'h-retry'], ['Open Project health', 'h-health']] },
    runfail: { feature: 'runs', title: 'Run r-412 stopped at source 3 of 4', since: '13:45', lines: ['onfido-pricing-2026.pdf was moved after the grant, so the Run could not open it.', 'Sources 1 and 2 were read. Nothing was written to Project Knowledge.'], acts: [['See what it read', 'h-runlog'], ['Set up again', 'h-rerun']] },
    provider: { feature: 'threads', title: 'Claude is not answering', since: 'since 15:02', lines: ['Your Thread “KYC vendor comparison” is kept in this Project: 18 messages, readable any time.', 'Sending waits until Claude is back. ChatGPT still works.'], acts: [['Read it', 'h-readthread'], ['Check again', 'h-recheck']] },
  };
  const status = kind => { const s = STATUS[kind]; return `<section class="ow-status" role="status"${s.feature ? ` data-ai-feature="${s.feature}"` : ''}><h3>${icon('warning', 16)}<span>${esc(s.title)}</span><small data-text="meta">${esc(s.since)}</small></h3>${s.lines.map(l => `<p>${esc(l)}</p>`).join('')}<p class="ow-acts">${s.acts.map(([l, a], i) => `<button type="button" class="dk-btn ${i ? 'dk-quiet' : ''}" data-act="${a}">${esc(l)}</button>`).join('')}</p></section>`; };

  // The receipt: printed matter, a lowercase word at hero scale, one stamp. No confetti (small marks count as signals).
  const receipt = ({ word, lines, tail }, acts = '') => `<div class="ow-receipt" role="status"><span class="ow-stamp" aria-hidden="true">d</span><div class="ow-word">${esc(word)}</div>${lines.map(l => `<div class="ow-line">${esc(l)}</div>`).join('')}<div class="ow-tail" data-text="meta">${esc(tail)}</div>${acts ? `<p class="ow-acts">${acts}</p>` : ''}</div>`;
  const doneActs = '<button type="button" class="dk-btn dk-primary" data-act="home">Done</button><button type="button" class="dk-btn dk-quiet" data-act="receipt">Open the receipt</button>';

  // The page the person came from: the active web tab, else the first one.
  function pageTab(ctx) {
    const list = ctx.shell.tabs.list(), act = list.find(t => t.id === ctx.shell.tabs.activeId());
    return act && !act.view ? act : list.find(t => !t.view) ?? null;
  }
  function backToPage(ctx) {
    const t = pageTab(ctx);
    if (t) ctx.shell.tabs.activate(t.id); else ctx.go('02-frame', { state: 'rest' });
    if (ctx.summoned && !ctx.signal.aborted) ctx.close();
  }
  function openTab(ctx, { title, url, site }) {
    const t = ctx.shell.tabs.list().find(x => x.title === title || (url && x.url === url));
    if (t) ctx.shell.tabs.activate(t.id); else ctx.shell.tabs.open({ title, url, site });
    if (ctx.summoned && !ctx.signal.aborted) ctx.close();
  }
  const openThread = (ctx, title) => { const t = ctx.data.threads.find(x => x.title === title), v = (ctx.data.views['studio-halden'] ?? []).find(x => x.title === title); openTab(ctx, { title, url: v?.url ?? '', site: t?.provider ?? 'claude' }); };
  const isThreadTab = (ctx, t) => ctx.data.threads.some(x => x.title === t.title);

  // Routes every port shares. Returns true when it handled the action.
  function route(ctx, act, el) {
    const R = {
      'h-retry': () => ctx.toast('Checked again at 15:21. The Runtime is still not answering. Browsing keeps working.'),
      'h-health': () => ctx.go('17e-health', { state: 'degraded-unavailable-incompatible-recovering' }),
      'h-runlog': () => ctx.go('17d-run-review', { state: 'progress-and-recovery' }),
      'h-rerun': () => ctx.go('17d-run-review', { state: 'scoped-composer' }),
      'h-readthread': () => openThread(ctx, 'KYC vendor comparison'),
      'h-recheck': () => ctx.toast('Checked Claude again at 15:21: still not answering. Your Thread is safe.'),
      receipt: () => ctx.go('17e-health', { state: 'receipt-and-activity' }),
      'open-src': () => { const s = srcOf(el.dataset.src); openTab(ctx, { title: s.title, url: s.url, site: s.site }); },
      'open-thread': () => openThread(ctx, el.dataset.thread),
      'open-squad': () => openTab(ctx, { title: '#halden-squad · Tessellate', url: 'app.slack.com/client/T02/C05', site: 'slack' }),
      'run-setup': () => ctx.go('17d-run-review', { state: 'scoped-composer' }),
      'add-sources': () => ctx.go('17d-run-review', { state: 'source-tray-and-payload-guard' }),
      page: () => backToPage(ctx),
      all: () => ctx.summon('10-switcher', 'open'),
    };
    if (!R[act]) return false;
    R[act](); return true;
  }

  // Project ⋯ → "AI in this Project" (synthesis #8). Shown only where AI is in play, like Home's.
  function projectMenuButton(ctx) {
    const shown = ctx.ai.answers || ctx.ai.acts || ctx.settings.get('ai.project') === 'off';
    return shown ? `<button type="button" class="dk-iconbtn" data-act="project-menu" aria-label="Project menu" aria-haspopup="menu">${icon('more')}</button>` : '';
  }
  function projectMenu(ctx, at) {
    const off = ctx.settings.get('ai.project') === 'off';
    const head = ctx.settings.explain('ai.project').text.replace('Same as Profile', `Same as ${DuntonKit.short(ctx.profile)}`);
    ctx.openMenu([{ heading: `AI in this Project: ${head}` }, off ? { label: 'Change in Settings', act: 'settings' } : { label: 'Turn off AI in this Project', act: 'ai-off', setting: 'ai.project' }], {
      at, label: 'Project', onPick: it => (it.act === 'settings' ? ctx.openSettings({ setting: 'ai.project' }) : ctx.settings.set('ai.project', 'off', { toast: 'AI is off in this Project' })) });
  }

  // Evidence: labelled, one step away, beside the claim it supports. Never printed on every row.
  const evButton = (which, label = 'Evidence') => `<button type="button" class="dk-link ow-ev" data-act="ev" data-ev="${which}" aria-haspopup="menu">${label}</button>`;
  function evidence(ctx, at, which, onFacts) {
    const lines = {
      run: ['Run r-412 finished at 13:47 · 4 sources · took 6 min', 'Receipt rcpt-9a41, checked by the Runtime at 15:19'],
      runfail: ['Run r-412 stopped at 13:45 · 2 of 4 sources read', 'Receipt rcpt-9a41, checked by the Runtime at 15:19'],
      squad: ['Andrei P. wrote in #halden-squad at 14:58', 'Shown because #halden-squad is kept in this Project'],
      decision: ['Decision opened on 21 Oct', on(ctx, 'runs') ? 'Uses 2 findings and 1 open question; Run r-412 changes one of them' : 'Uses 2 findings and 1 open question', 'Checked by the Runtime at 15:19'],
    }[which];
    const items = [{ heading: 'Evidence' }, ...lines.map(l => ({ heading: l })), 'separator', which === 'decision' ? { label: 'See the facts', act: 'facts' } : which === 'squad' ? { label: 'Open #halden-squad', act: 'squad' } : { label: 'Open the receipt', act: 'receipt' }];
    ctx.openMenu(items, { at, label: 'Evidence', onPick: it => (it.act === 'facts' ? onFacts() : route(ctx, it.act === 'squad' ? 'open-squad' : 'receipt')) });
  }

  // Scoped composer. Typing finds in this Project (no model is asked). Asking hands off, visibly, to a Thread or a Run.
  function composer(ctx, state) {
    const threads = on(ctx, 'threads'), runs = on(ctx, 'runs'), down = state === 'runtime-down' ? 'disabled' : '';
    const scope = threads || runs ? `Ask or find in ${proj(ctx).name}` : `Find in ${proj(ctx).name}`;
    return `<div class="ow-comp" data-ow-comp><div class="ow-comp-row"><input type="text" data-ow-in aria-label="${esc(scope)}" placeholder="${esc(scope)}" autocomplete="off">
      ${threads ? `<button type="button" class="dk-btn" data-act="comp-thread" aria-haspopup="menu" data-ai-feature="threads" ${down}>${icon('thread', 15)}Continue in a Thread</button>` : ''}
      ${runs ? `<button type="button" class="dk-btn dk-quiet" data-act="run-setup" data-ai-feature="runs" ${down}>${icon('run', 15)}Set up a Run</button>` : ''}</div>
      <div class="ow-find" data-ow-find hidden></div></div>`;
  }
  function bindComposer(ctx, S, { health }) {
    ctx.root.addEventListener('input', e => {
      const inp = e.target.closest('[data-ow-in]'); if (!inp) return;
      const box = inp.closest('[data-ow-comp]').querySelector('[data-ow-find]');
      const words = inp.value.toLowerCase().split(/\s+/).filter(w => w.length > 2);
      if (!words.length) { box.hidden = true; return; }
      const hits = ctx.data.knowledge.filter(k => (k.kind !== 'proposal' || on(ctx, 'runs')) && words.some(w => k.title.toLowerCase().includes(w))).slice(0, 3);
      box.hidden = false;
      box.innerHTML = `<p data-text="meta">Found in this Project. Nothing was sent anywhere.</p>${hits.length ? hits.map(k => `<button type="button" class="ow-hit" data-ow-hit="${esc(k.kind)}">${icon(KIND_GLYPH[k.kind], 14)}<span data-heft="content">${esc(k.title)}</span></button>`).join('') : '<p>Nothing in this Project matches yet.</p>'}`;
    }, { signal: ctx.signal });
    ctx.root.addEventListener('click', e => {
      const hit = e.target.closest('[data-ow-hit]');
      if (hit) { S.M.kind = hit.dataset.owHit; return S.go(ctx, 'knowledge'); }
      const b = e.target.closest('[data-act="comp-thread"]'); if (!b) return;
      const down = health() === 'provider';
      ctx.openMenu([{ heading: 'Continue in a Thread · nothing is sent yet' }, ...ctx.data.threads.filter(t => t.project === 'halden').map(t => ({ label: t.title, note: `${ctx.data.sites[t.provider].name} · ${t.messages} messages${down && t.provider === 'claude' ? ' · not answering' : ''}`, thread: t.title, down: down && t.provider === 'claude' }))], {
        at: b, label: 'Continue in a Thread', onPick: it => {
          if (it.down) return ctx.toast('Claude is not answering. Your question is still here.');
          ctx.toast(`Opened “${it.thread}” with your question in its box. Nothing was sent.`);
          openThread(ctx, it.thread);
        } });
    }, { signal: ctx.signal });
  }

  // One at a time (from E): one card, its verbs, a pager, and Save. Nothing is written until Save.
  function reviewCard(ctx, M, i) {
    const it = REVIEW[i], v = M.rv[it.id], s = srcOf(it.c);
    const label = it.type === 'proposal' ? 'Proposed change' : it.known ? 'Finding · already known' : it.ok ? 'Finding · its source says so' : 'Finding · not confirmed';
    const title = it.type === 'proposal'
      ? `<h3>Mark this finding out of date</h3><p class="ow-target"><s data-heft="content">${esc(it.target)}</s> ${cite(it.targetCite)}</p><p>${esc(it.reason)}</p>`
      : `<h3><span${it.dd ? ' data-heft="content"' : ''}>${esc(it.t)}</span></h3>`;
    const quote = `<blockquote class="ow-quote"><p>“${esc(it.q)}”</p><p class="ow-from">${cite(it.c)}<button type="button" class="dk-link" data-act="open-src" data-src="${it.c}">${esc(s.url)}</button><span data-text="meta">read ${esc(s.read)}</span></p></blockquote>`;
    const note = it.why ?? it.known ?? it.effect;
    let verbs;
    if (it.known) verbs = `<p class="ow-done">${icon('check', 14)}Already known</p>`;
    else if (v) verbs = `<p class="ow-done">${icon(GLYPH[v], 14)}${WORD[v]}<button type="button" class="dk-link" data-act="undo-v" data-i="${i}">Change</button></p>`;
    else if (M.editing && it.type === 'proposal') verbs = `<label class="ow-edit"><span>Your words</span><textarea data-ow-edit rows="2">${esc(M.editText ?? it.after)}</textarea></label><p class="ow-verbs"><button type="button" class="dk-btn dk-primary" data-act="v" data-v="edit" data-i="${i}">Accept with my words</button><button type="button" class="dk-btn dk-quiet" data-act="edit-cancel">Cancel</button></p>`;
    else if (it.type === 'finding') verbs = `<p class="ow-verbs" data-choice-set><button type="button" class="dk-btn" data-act="v" data-v="keep" data-i="${i}">Keep</button>${kbd('K')}<button type="button" class="dk-btn" data-act="v" data-v="skip" data-i="${i}">Skip</button>${kbd('S')}</p>`;
    else verbs = `<p class="ow-verbs" data-choice-set><button type="button" class="dk-btn" data-act="v" data-v="accept" data-i="${i}">Accept</button>${kbd('A')}<button type="button" class="dk-btn" data-act="edit-start">Edit</button>${kbd('E')}<button type="button" class="dk-btn" data-act="v" data-v="reject" data-i="${i}">Reject</button>${kbd('R')}</p>`;
    return `<article class="ow-card" aria-label="${esc(label)}"><p class="ow-kind" data-text="meta">${esc(label)}</p>${title}${quote}${note ? `<p class="ow-note">${esc(note)}</p>` : ''}${verbs}</article>`;
  }
  const saveBar = M => { const s = summary(M); return `<p class="ow-savebar"><span>${s.open ? `${s.open} left. Nothing is written until you save.` : `Ready: ${esc(s.parts.join(', ') || 'nothing to keep')}.`}</span><button type="button" class="dk-btn dk-primary" data-act="save-review" ${s.open ? 'disabled' : ''}>Save to Project</button></p>`; };
  const runHead = (ctx, title) => { const r = run(ctx); return `<header class="ow-rhead"><h2 tabindex="-1">${title}</h2><p data-text="meta"><span data-heft="content">${esc(r.title)}</span> · ${r.sources} sources · finished 13:47</p></header>`; };
  function reviewHTML(ctx, M) {
    if (M.reviewed) return receipt(reviewReceipt(ctx, M), doneActs);
    const s = summary(M);
    const pager = `<p class="ow-pager"><button type="button" class="dk-iconbtn" data-act="ri" data-d="-1" aria-label="Previous">${icon('back', 15)}</button><span data-text="meta">${M.ri + 1} of ${s.total} · ${s.done} done</span><button type="button" class="dk-iconbtn" data-act="ri" data-d="1" aria-label="Next">${icon('forward', 15)}</button></p>`;
    return `${runHead(ctx, 'Review Run r-412')}${pager}${reviewCard(ctx, M, M.ri)}${saveBar(M)}`;
  }
  // F's pull-request shape: every change listed by its claim and state; the open one shows its source and verbs.
  function changesHTML(ctx, M) {
    if (M.reviewed) return receipt(reviewReceipt(ctx, M), doneActs);
    const rows = REVIEW.map((it, i) => {
      const v = M.rv[it.id], name = it.type === 'proposal' ? `Out of date: ${it.target}` : it.t;
      if (i === M.ri) return `<li class="ow-open">${reviewCard(ctx, M, i)}</li>`;
      return `<li><button type="button" class="ow-row" data-act="row" data-i="${i}" aria-label="${esc(name)}"><span>${esc(name)}</span><em data-text="meta">${v ? WORD[v] : 'not reviewed'}</em></button></li>`;
    });
    return `${runHead(ctx, 'Changes from Run r-412')}<ol class="ow-changes">${rows.join('')}</ol>${saveBar(M)}`;
  }

  function decideHTML(ctx, M) {
    if (M.decided) return receipt(decideReceipt(ctx, M.decided), doneActs);
    const p = proj(ctx), q = openQuestion(ctx);
    return `<header class="ow-rhead"><h2 tabindex="-1"><span data-heft="content">${esc(p.why)}</span></h2><p data-text="meta">Needed by Friday · open since 21 Oct</p></header>
      <div class="ow-vendors" data-choice-set>${vendorFacts(ctx, M).map(v => `<section class="ow-vendor" aria-label="${v.id}"><h3>${fav(v.site)}<span>${v.id}</span></h3><ul>${v.facts.map(([t, st, c]) => `<li><span>${esc(t)} ${cite(c)}</span><em data-text="meta">${esc(st)}</em></li>`).join('')}</ul><p class="ow-acts"><button type="button" class="dk-btn" data-act="pick" data-v="${v.id}">Use ${v.id}</button>${kbd(v.key)}</p></section>`).join('')}</div>
      <p class="ow-q">${icon('info', 15)}<span>Still open: <span data-heft="content">${esc(q.title)}</span></span></p>
      <p class="ow-acts"><button type="button" class="dk-btn dk-quiet" data-act="home">Not yet</button>${evButton('decision')}</p>`;
  }

  function knowledgeHTML(ctx, M) {
    const list = knowledge(ctx, M), p = proj(ctx);
    const groups = KINDS.map(([k, plural]) => [k, plural, list.filter(x => x.kind === k)]).filter(g => g[2].length);
    return `<header class="ow-rhead"><h2 tabindex="-1">What this Project knows</h2><p data-text="meta">${list.length} items from ${p.counts.sources} sources, by kind</p></header>
      <div class="ow-kinds">${groups.map(([k, plural, items]) => `<section aria-label="${plural}"><h3 tabindex="-1" data-kind="${k}">${icon(KIND_GLYPH[k], 15)}<span>${plural}</span><small data-text="meta">${items.length}</small></h3><ul>${items.map(it => `<li${it.old ? ' class="ow-old"' : ''}><span${it.fresh ? '' : ' data-heft="content"'}>${esc(it.title)}</span>${it.old ? '<em data-text="meta">out of date</em>' : ''}<small data-text="meta"${it.fresh ? '' : ' data-heft="content"'}>${esc(it.meta)}</small></li>`).join('')}</ul></section>`).join('')}</div>`;
  }
  const focusKind = (ctx, M) => { if (!M.kind) return; ctx.root.querySelector(`[data-kind="${M.kind}"]`)?.focus(); M.kind = null; };

  const noProjectHTML = ctx => `<section class="ow-none"><h1 tabindex="-1">No Project in this space</h1><p>General · ${esc(DuntonKit.short(ctx.profile))}. Pages here are not part of a Project, so nothing waits for you here.</p><p class="ow-acts"><button type="button" class="dk-btn dk-primary" data-act="to-halden">Open <span data-heft="content">${esc(proj(ctx).name)}</span></button><button type="button" class="dk-btn dk-quiet" data-act="all">All Projects</button></p></section>`;

  // Keep (capture): the exact target and effect, both verdicts, then a receipt. Undo takes it out again.
  function keepable(ctx) { return ctx.shell.tabs.list().filter(t => !t.view && !isThreadTab(ctx, t)); }
  function chosen(ctx, M, mode) {
    const act = pageTab(ctx), list = keepable(ctx);
    if (mode === 'one') return act && !isThreadTab(ctx, act) ? [act] : list.slice(0, 1);
    if (!M.sel) M.sel = new Set((act && !isThreadTab(ctx, act) ? [act] : list.slice(0, 1)).map(t => t.id));
    return list.filter(t => M.sel.has(t.id));
  }
  function captureHTML(ctx, M, mode) {
    const p = proj(ctx), list = keepable(ctx), picked = chosen(ctx, M, mode);
    const head = `<h2 tabindex="-1">Keep in <span data-heft="content">${esc(p.name)}</span></h2>`;
    if (!list.length) return `${head}<p>This space has no open page to keep.</p><p class="ow-acts"><button type="button" class="dk-btn" data-act="cancel">Close</button></p>`;
    const keepBtn = n => `<button type="button" class="dk-btn dk-primary" data-act="keep" ${M.saving || !n ? 'disabled' : ''}>${M.saving ? 'Keeping…' : n === 1 && mode === 'one' ? 'Keep' : `Keep ${n} View${n === 1 ? '' : 's'}`}</button>`;
    if (mode === 'one') {
      const t = picked[0];
      return `${head}<p class="ow-target">${fav(t.site)}<span><b data-heft="content">${esc(t.title)}</b><small data-text="meta" data-heft="content">${esc(t.url)}</small></span></p>
        <p>Adds this View to Project Knowledge as a source. Nothing else is read.</p>${verdicts('capture')}
        <p class="ow-acts">${keepBtn(1)}${kbd('↵')}<button type="button" class="dk-btn" data-act="choose-views">Choose Views…</button><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button></p>`;
    }
    const n = picked.length, sel = M.sel;
    const pick = mode === 'stage'
      ? `<div class="ow-stage" role="group" aria-label="Views in this space" data-choice-set>${list.map(t => `<button type="button" class="ow-shot" data-tab="${esc(t.id)}" aria-pressed="${sel.has(t.id)}"><div class="ow-thumb" data-ow-thumb="${esc(t.id)}" aria-hidden="true"></div><span class="ow-shot-name">${sel.has(t.id) ? icon('check', 14) : ''}<span data-heft="content">${esc(t.title)}</span></span></button>`).join('')}</div>`
      : `<fieldset class="ow-pick" data-choice-set><legend>Views in this space</legend>${list.map(t => `<label><input type="checkbox" data-tab="${esc(t.id)}" ${sel.has(t.id) ? 'checked' : ''}>${fav(t.site)}<span data-heft="content">${esc(t.title)}</span></label>`).join('')}</fieldset>`;
    return `${head}${pick}<p>${n ? `Adds ${n} View${n === 1 ? '' : 's'} to Project Knowledge as sources. Nothing else is read.` : 'Choose at least one View.'}</p>${verdicts('captureMany')}
      <p class="ow-acts">${keepBtn(n)}<button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button></p>`;
  }
  // Page pictures come from the core (contentRegion 'page-picture'); the Stage only places them.
  const fillThumbs = ctx => ctx.root.querySelectorAll('[data-ow-thumb]').forEach(el => el.append(ctx.contentRegion('page-picture', { tabId: el.dataset.owThumb })));
  function keep(ctx, S, mode, draw, after) {
    const M = S.M, picked = chosen(ctx, M, mode);
    if (!picked.length || M.saving) return;
    M.saving = true; draw();
    setTimeout(() => {
      if (ctx.signal.aborted) return;
      M.saving = false;
      M.receipt = { word: 'saved', lines: [`${picked.length} source${picked.length > 1 ? 's' : ''} · ${picked.map(t => t.title).join(' · ')}`, `to ${proj(ctx).name} · 15:21`], tail: 'rcpt-9a52 · Browser core ✓ · Runtime ✓' };
      ctx.toast(`Kept ${picked.length === 1 ? picked[0].title : `${picked.length} Views`} in ${proj(ctx).name}`, { undo: () => { M.receipt = null; ctx.toast('Taken out of the Project again. Nothing else changed.'); } });
      S.go(ctx, after);
    }, 500);
  }
  function savedReceipt(ctx, M) {
    if (M.receipt) return M.receipt;
    const t = pageTab(ctx);
    return { word: 'saved', lines: [`1 source · ${t ? t.title : 'this View'}`, `to ${proj(ctx).name} · 15:21`], tail: 'rcpt-9a52 · Browser core ✓ · Runtime ✓' };
  }
  // An overlay box hangs under the address field; it moves when the chrome moves.
  function place(ctx, width = 460) {
    const box = ctx.root.querySelector('.ow-pop'); if (!box) return;
    const a = ctx.shell.address.rect(), b = ctx.bounds(), w = Math.min(width, b.width - 32);
    const x = a ? Math.max(16, Math.min(a.x, b.width - w - 16)) : (b.width - w) / 2, y = (a ? a.y + a.height : 56) + 8;
    box.style.cssText = `left:${x}px;top:${y}px;width:${w}px;max-height:${b.height - y - 16}px`;
  }

  // One model per port file, kept across slot changes (page → overlay may remount). A route from outside starts fresh.
  function session() {
    const S = { M: fresh(), own: false };
    S.go = (ctx, state) => { S.own = true; ctx.go('17-workbench', { state, variant: ctx.view.variant }); };
    S.enter = () => { if (!S.own) Object.assign(S.M, fresh()); S.own = false; return S.M; };
    return S;
  }

  // Shared click actions. `states` names this port's home, review and picker states; `extra` handles its own first.
  function bind(ctx, S, { draw, states, mode, extra }) {
    const M = S.M, go = st => S.go(ctx, st), redraw = () => { if (!ctx.signal.aborted) draw(); };
    const verb = (i, v) => {
      if (v === 'edit') M.editText = ctx.root.querySelector('[data-ow-edit]')?.value ?? null;
      if (!choose(M, i, v)) return;
      draw();
      (summary(M).open ? ctx.root.querySelector('.ow-card .ow-verbs .dk-btn') : ctx.root.querySelector('[data-act="save-review"]'))?.focus();
    };
    const acts = {
      'project-menu': el => projectMenu(ctx, el),
      ev: el => evidence(ctx, el, el.dataset.ev, () => go('decide')),
      home: () => go(states.home), review: () => go(states.review), decide: () => go('decide'), kinds: () => go('knowledge'),
      v: el => verb(+el.dataset.i, el.dataset.v),
      'undo-v': el => { const i = +el.dataset.i; M.rv[REVIEW[i].id] = null; M.ri = i; draw(); },
      'edit-start': () => { M.editing = true; draw(); ctx.root.querySelector('[data-ow-edit]')?.focus(); },
      'edit-cancel': () => { M.editing = false; M.editText = null; draw(); },
      ri: el => { M.ri = (M.ri + +el.dataset.d + REVIEW.length) % REVIEW.length; M.editing = false; draw(); },
      row: el => { M.ri = +el.dataset.i; M.editing = false; draw(); ctx.root.querySelector('.ow-open .ow-card')?.focus?.(); },
      'save-review': () => {
        const parts = summary(M).parts.join(', ');
        M.reviewed = true; draw();
        ctx.toast(`Saved to ${proj(ctx).name}: ${parts || 'nothing kept'}`, { undo: () => { M.reviewed = false; redraw(); } });
      },
      pick: el => { M.decided = el.dataset.v; draw(); ctx.toast(`Decided: ${M.decided} for document checks`, { undo: () => { M.decided = null; redraw(); } }); },
      'keep-open': () => go('capture'),
      'choose-views': () => go(states.picker),
      keep: () => keep(ctx, S, mode(), draw, 'saved'),
      cancel: () => go(states.home),
      'to-halden': () => { ctx.shell.spaces.activate('studio-halden'); go(states.home); },
    };
    ctx.root.addEventListener('click', e => {
      const shot = e.target.closest('button[data-tab]');
      if (shot && M.sel) { M.sel.has(shot.dataset.tab) ? M.sel.delete(shot.dataset.tab) : M.sel.add(shot.dataset.tab); draw(); ctx.root.querySelector(`button[data-tab="${shot.dataset.tab}"]`)?.focus(); return; }
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
      const act = b.dataset.act;
      if (extra?.(act, b)) return;
      if (acts[act]) return acts[act](b);
      route(ctx, act, b);
    }, { signal: ctx.signal });
    ctx.root.addEventListener('change', e => {
      const box = e.target.closest('input[data-tab]'); if (!box || !M.sel) return;
      if (box.checked) M.sel.add(box.dataset.tab); else M.sel.delete(box.dataset.tab);
      draw(); ctx.root.querySelector(`input[data-tab="${box.dataset.tab}"]`)?.focus();
    }, { signal: ctx.signal });
    return { verb, acts };
  }
  // Shared keys. Typing in a field is never a shortcut.
  function keys(ctx, S, combo, e, { states, reviewState, overlay, verb, acts }) {
    const M = S.M, st = ctx.state, typing = /^(INPUT|TEXTAREA)$/.test(e?.target?.tagName ?? '');
    if (typing && combo !== 'Escape') return false;
    if (combo === 'Shift+Meta+S' && !overlay.includes(st)) { acts['keep-open'](); return true; }
    if (overlay.includes(st)) {
      if (combo === 'Escape') { acts.cancel(); return true; }
      if (combo === 'Enter' && st !== 'saved' && !e?.target?.closest?.('button')) { acts.keep(); return true; }
      return false;
    }
    if (st === reviewState && on(ctx, 'runs') && !M.reviewed) {
      const map = { K: 'keep', S: 'skip', A: 'accept', R: 'reject' };
      if (map[combo]) { verb(M.ri, map[combo]); return true; }
      if (combo === 'E' && REVIEW[M.ri].type === 'proposal' && !M.rv.p1) { acts['edit-start'](); return true; }
    }
    if (st === 'decide' && !M.decided && (combo === '1' || combo === '2')) { acts.pick({ dataset: { v: combo === '1' ? 'Persona' : 'Onfido' } }); return true; }
    if (combo === 'Escape' && st !== states.home && !typing) { acts.home(); return true; }
    return false;
  }
  const KEYS = ['Escape', 'Enter', 'Shift+Meta+S', 'K', 'S', 'A', 'E', 'R', '1', '2'];

  window.OpusWB = { on, proj, run, REVIEW, summary, knowledge, status, receipt, doneActs, pageTab, backToPage, route, projectMenuButton, evButton,
    composer, bindComposer, reviewHTML, changesHTML, decideHTML, knowledgeHTML, focusKind, noProjectHTML, captureHTML, fillThumbs, savedReceipt, place, session, bind, keys, KEYS };
})();
