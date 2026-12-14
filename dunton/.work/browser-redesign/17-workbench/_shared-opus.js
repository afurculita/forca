// 17 · Project workbench · Opus variants (D, E, F) · shared data, components and behaviour.
// Every name and number comes from ../kit/data.js. The Run r-412 findings, sources and failure match Fable's set,
// so the founder compares all six variants on the same content.
(() => {
  const DN = window.DN;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const P = DN.projects.find(p => p.id === 'halden');
  const spaceOf = id => DN.spaces.find(s => s.id === id);
  const profileOf = id => DN.profiles.find(p => p.id === id);
  const threads = DN.threads.filter(t => t.project === 'halden');
  const run = DN.runs.find(r => r.id === 'r-412');

  const ICON = {
    chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>',
    reload: '<path d="M20 12a8 8 0 1 1-2.4-5.7L20 8.5"/><path d="M20 3.5v5h-5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
    more: '<circle cx="5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="19" cy="12" r="1.1"/>',
    keep: '<path d="M12 3.5v10.5"/><path d="m7.5 9.5 4.5 4.5 4.5-4.5"/><path d="M4 15v3a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-3"/>',
    download: '<path d="M12 4v11"/><path d="m7.5 10.5 4.5 4.5 4.5-4.5"/><path d="M5 20h14"/>',
    thread: '<path d="M20 14.5a2 2 0 0 1-2 2H8.5L4 20.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>',
    run: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
    decision: '<path d="M12 3v18"/><path d="M5 6h11l3 3-3 3H5z"/>',
    finding: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.4-4.4"/>',
    note: '<path d="M4.5 4.5h15v10l-5 5h-10z"/><path d="M14.5 19.5v-5h5"/>',
    question: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><path d="M12 17h.01"/>',
    memory: '<path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8z"/>',
    proposal: '<circle cx="6.5" cy="6" r="2.4"/><circle cx="17.5" cy="18" r="2.4"/><path d="M6.5 8.4V21"/><path d="M12.5 6h3a2 2 0 0 1 2 2v7.6"/>',
    source: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', minus: '<path d="M6 12h12"/>',
    alert: '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4.2M12 17h.01"/>',
    pulse: '<path d="M3 12h4l3-7.5 4 15 3-7.5h4"/>',
    sidebar: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M9 4.5v15"/>',
    arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>', arrowU: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', home: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    box: '<rect x="4" y="4" width="16" height="16" rx="3.5"/>', boxCheck: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8 12.2 3 3 5-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    expand: '<path d="M8 3.5H3.5V8M16 3.5h4.5V8M8 20.5H3.5V16M16 20.5h4.5V16"/>',
  };
  const icon = (n, s = 16, cls = '') => `<svg class="o-i ${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
  // Project mark: a survey benchmark in a rounded square. Shape, not a letter, so it never reads as a Profile mark
  // (the Halden (client) Profile already owns the letter H).
  const pmark = (s = 16) => `<svg class="o-pm" width="${s}" height="${s}" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.25" y="1.25" width="13.5" height="13.5" rx="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.1 11.3 9.9H4.7z" fill="currentColor"/><path d="M4.6 12.2h6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
  const profMark = (pid, s = 18) => { const p = profileOf(pid); return `<span class="o-prof" style="--t:var(--${p.tint});width:${s}px;height:${s}px;font-size:${Math.round(s * 0.52)}px" aria-hidden="true">${esc(p.mark)}</span>`; };
  const idChip = (spaceId, cls = '') => {
    const sp = spaceOf(spaceId), pr = profileOf(sp.profile);
    return `<span class="o-id ${cls}" role="img" aria-label="Space ${esc(sp.name)} on Profile ${esc(pr.name)}" title="Space ${esc(sp.name)} on Profile ${esc(pr.name)} · ${esc(pr.account)}">${profMark(pr.id)}<b>${esc(pr.name)}</b><span class="sep" aria-hidden="true">›</span><span class="sp">${esc(sp.name)}</span></span>`;
  };
  const fav = k => window.Proto.fav(k);

  const KINDS = [
    { id: 'decision', one: 'Decision', many: 'Decisions' },
    { id: 'finding', one: 'Finding', many: 'Findings' },
    { id: 'note', one: 'Note', many: 'Notes' },
    { id: 'question', one: 'Open question', many: 'Questions' },
    { id: 'memory', one: 'Memory', many: 'Memory' },
    { id: 'proposal', one: 'Proposal', many: 'Proposals' },
  ];
  const kindOf = id => KINDS.find(k => k.id === id);

  // Run r-412's output: what it read, what it found, what it proposes.
  const SOURCES = [
    { id: 'S1', site: 'persona', title: 'Pricing · Persona', url: 'withpersona.com/pricing', read: '15:07' },
    { id: 'S2', site: 'onfido', title: 'Pricing · Onfido (new page)', url: 'onfido.com/pricing', read: '15:09' },
    { id: 'S3', site: 'drive', title: 'onfido-pricing-2026.pdf', url: 'Project source · captured 22 Oct', read: '15:10' },
    { id: 'S4', site: 'drive', title: 'Halden KYC requirements v2.pdf', url: 'drive.google.com/file/d/1hK…/view', read: '15:11' },
  ];
  const REVIEW = [
    { id: 'f1', type: 'finding', t: 'Persona charges $1.50 per verification above 500 a month', st: 'ok', q: 'Volume pricing: $1.50 per verification after the first 500 each month.', c: 'S1', known: 'Already in Project Knowledge since 24 Oct. Nothing new to keep.' },
    { id: 'f2', type: 'finding', t: 'Onfido now lists a monthly plan with no minimum term', st: 'ok', q: 'Monthly plans. Cancel any time. Annual plans save 15%.', c: 'S2' },
    { id: 'f3', type: 'finding', t: 'Both vendors offer EU data residency: Onfido in Frankfurt, Persona in Dublin', st: 'unv', q: 'Data is stored in our Frankfurt region for EU customers.', c: 'S2', why: 'Only the Onfido half has a source. Nothing the Run read mentions Dublin.' },
    { id: 'p1', type: 'proposal', t: 'Mark “Onfido requires a 12-month minimum contract” as out of date', target: 'Onfido requires a 12-month minimum contract', targetMeta: 'Finding · captured 22 Oct from onfido-pricing-2026.pdf', targetCite: 'S3', after: 'Out of date since 27 Oct · linked to “Onfido now lists a monthly plan with no minimum term”', reason: 'onfido.com/pricing now lists monthly plans with no minimum term.', c: 'S2', effect: 'The old finding stays in the record, marked out of date. Nothing is deleted.' },
  ];
  const freshReview = () => ({ f1: 'known', f2: null, f3: null, p1: null });
  const STATE_WORD = { keep: 'Kept', skip: 'Skipped', known: 'Already known', accept: 'Accepted', edit: 'Accepted with your edit', reject: 'Rejected' };
  const STATE_ICON = { keep: 'check', skip: 'minus', known: 'check', accept: 'check', edit: 'edit', reject: 'x' };
  function reviewSummary(rv) {
    const c = { keep: 0, skip: 0, known: 0, accept: 0, edit: 0, reject: 0, open: 0 };
    for (const it of REVIEW) { const v = rv[it.id]; if (v) c[v]++; else c.open++; }
    const parts = [];
    if (c.keep) parts.push(`keep ${c.keep} finding${c.keep > 1 ? 's' : ''}`);
    if (c.accept || c.edit) parts.push('mark 1 finding out of date');
    if (c.skip) parts.push(`skip ${c.skip}`);
    if (c.reject) parts.push('reject the change');
    return { ...c, parts, writes: c.keep + c.accept + c.edit, total: REVIEW.length };
  }
  function reviewReceipt(rv) {
    const s = reviewSummary(rv), lines = [];
    if (s.keep) lines.push(`${s.keep} finding${s.keep > 1 ? 's' : ''} kept · from Run r-412`);
    if (s.accept || s.edit) lines.push(`1 finding marked out of date${s.edit ? ' · in your words' : ''} · nothing deleted`);
    if (s.skip || s.reject) lines.push(`${s.skip + s.reject} not kept · stays in the Run's receipts`);
    lines.push(`to ${P.name} · 15:21`);
    return { word: 'saved', lines, tail: 'r-412 · rcpt-9a57 · Runtime ✓ verified the write' };
  }

  const DECIDE = {
    q: 'Pick a document-check vendor: Persona or Onfido',
    opened: '21 Oct', from: 'Thread “KYC vendor comparison”',
    options: [
      { id: 'Persona', key: '1', site: 'persona', facts: [['$1.50 per verification above 500 a month', 'S1', 'ok', 'supported'], ['EU data residency in Dublin', '', 'unv', 'no source yet']] },
      { id: 'Onfido', key: '2', site: 'onfido', facts: [['Monthly plans with no minimum term', 'S2', 'ok', 'new · in review'], ['EU data residency in Frankfurt', 'S2', 'ok', 'supported'], ['The 12-month minimum we noted on 22 Oct', 'S3', 'unv', 'proposed out of date']] },
    ],
    open: "Does Halden's KYC policy allow a vendor outside the EU?",
  };
  const decideReceipt = choice => ({ word: 'decided', lines: [`${choice} · document-check vendor`, `to ${P.name} · 15:21`, 'Decisions: 8 · the open question stays open'], tail: 'rcpt-9a56 · Runtime ✓ verified the write' });

  const HEALTH = {
    runtime: { icon: 'pulse', title: 'The Runtime is not answering', since: 'since 15:16', lines: ['Browsing, tabs and downloads still work. What you see here was confirmed at 15:14.', 'Keeping pages, reviews and decisions wait until it is back. Nothing is lost.'], acts: [['Try again', 'h-retry'], ['Open Project health', 'h-health']] },
    runfail: { icon: 'alert', title: 'Run r-412 stopped at source 3 of 4', since: '15:12', lines: ['onfido-pricing-2026.pdf was moved after the grant, so the Run could not open it.', 'Sources 1 and 2 were read. Nothing was written to Project Knowledge.'], acts: [['See what it read', 'h-runlog'], ['Set up again', 'h-rerun']] },
    provider: { icon: 'thread', title: 'Claude is not answering', since: 'since 15:02 · 503 from claude.ai', lines: ['Thread “KYC vendor comparison” is kept in this Project: 18 messages, readable any time.', 'Sending to it waits until Claude is back. ChatGPT Threads still work.'], acts: [['Read the Thread', 'h-readthread'], ['Check again', 'h-recheck']] },
  };
  const HEALTH_SAY = {
    'h-retry': 'Checked again at 15:21. The Runtime is still not answering. Browsing keeps working.',
    'h-health': 'Opens Project health (17e): what failed, since when, and what is safe.',
    'h-runlog': 'Opens Run r-412 in the Run workspace (17d): the 2 sources it read and its receipts.',
    'h-rerun': 'Opens the Run workspace with the same question and sources. Nothing runs until you give a grant.',
    'h-readthread': 'Opened Thread “KYC vendor comparison” as a View: 18 messages, read-only while Claude is down.',
    'h-recheck': 'Checked Claude again at 15:21: still 503. Your Thread is safe.',
  };
  const statusCard = (key, extra = '') => {
    const h = HEALTH[key];
    return `<div class="o-status" role="status">${icon(h.icon, 20)}<h3>${esc(h.title)}<small>${esc(h.since)}</small></h3>${h.lines.map(l => `<p>${esc(l)}</p>`).join('')}${extra}<div class="acts">${h.acts.map(([l, a], i) => `<button class="o-btn ${i === 0 ? 'primary' : ''} sm" data-act="${a}">${esc(l)}</button>`).join('')}</div></div>`;
  };

  const VERDICTS = {
    ok: [['ok', 'Browser core', 'ready'], ['ok', 'Runtime', 'connected · checked 15:19']],
    runtime: [['ok', 'Browser core', 'ready'], ['bad', 'Runtime', 'not answering since 15:16']],
    capture: [['ok', 'Browser core', 'can read this View: not a sign-in, payment or private page'], ['ok', 'Runtime', 'this Project accepts web sources']],
    captureMany: [['ok', 'Browser core', 'can read every selected View'], ['ok', 'Runtime', 'this Project accepts web sources']],
  };
  const verdicts = mode => `<ul class="o-verdicts" aria-label="Checks">${VERDICTS[mode].map(([s, who, what]) => `<li class="o-v ${s}">${icon(s === 'ok' ? 'check' : 'x', 15)}<span><b>${who}</b> · ${esc(what)}</span></li>`).join('')}</ul>`;

  // Confetti: one burst, only at the save peak. Deterministic spread; reduced motion hides it.
  const confetti = () => Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2, d = 46 + (i % 4) * 18;
    return `<i style="--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d * 0.8)}px;--r:${(i * 47) % 360}deg;background:var(--chart-${(i % 5) + 1})"></i>`;
  }).join('');
  const receipt = ({ word = 'saved', lines = [], tail = '', acts = '' }) => `<div class="o-receipt" role="status" aria-live="polite"><div class="o-stamp" aria-hidden="true"><b>d</b></div><div class="o-confetti" aria-hidden="true">${confetti()}</div><div class="o-receipt-word">${esc(word)}</div>${lines.map(l => `<div class="o-receipt-line">${esc(l)}</div>`).join('')}<div class="o-receipt-tail">${esc(tail)}</div>${acts ? `<div class="o-receipt-acts">${acts}</div>` : ''}</div>`;

  // Web pages inside the content area.
  const SITE_KIND = { figma: 'figma-flows', persona: 'persona-pricing', gmail: 'gmail-inbox', idealista: 'idealista-listing' };
  function page(v) {
    if (!v) return '';
    if (SITE_KIND[v.site]) return window.Sites.render(SITE_KIND[v.site]);
    if (v.site === 'onfido') return `<div class="site o-site"><nav class="site-nav"><b>onfido</b><span>Platform</span><span>Solutions</span><span>Pricing</span><span>Developers</span></nav><div class="site-wrap"><h1 class="o-site-h">Document verification for 2,500 document types</h1><p class="o-site-p">Check ID documents in seconds, with motion liveness and fraud signals built in.</p><div class="o-site-plans"><div><h3>Plans</h3><p>Monthly plans. Cancel any time. Annual plans save 15%.</p></div><div><h3>Data residency</h3><p>Data is stored in our Frankfurt region for EU customers.</p></div></div></div></div>`;
    if (v.site === 'drive') return `<div class="o-pdf"><div class="sheet"><h1>Halden KYC requirements v2</h1><p><b>1. Identity check.</b> Every new account passes a document check and a liveness check before the first transfer.</p><i></i><i style="width:92%"></i><i style="width:74%"></i><p><b>2. Data location.</b> Personal data is processed in the EU unless Compliance approves an exception.</p><i></i><i style="width:88%"></i><i style="width:60%"></i><i></i><i style="width:80%"></i></div></div>`;
    if (v.site === 'linear') return `<div class="o-lin"><div class="bar">Tessellate › Halden › HAL-212</div><div class="body"><h1>Step-up auth with passkeys</h1><p><span class="st">In review</span></p><p>Ask for a passkey before a new payee or a limit change. Fall back to SMS only for devices without a platform authenticator.</p></div></div>`;
    if (v.site === 'claude' || v.site === 'chatgpt') return `<div class="o-chat"><div class="body"><h1>${esc(v.title)}</h1><div class="u">Compare Persona and Onfido for Halden: price at about 4,000 checks a month, and where the data is stored.</div><div class="a">Persona bills per verification after the first 500 each month. Onfido's public pricing was annual-only in the PDF you shared. Neither page states the EU region for every plan, so I would treat residency as open until Halden's compliance team confirms.</div></div></div>`;
    return `<div class="site o-site"><div class="site-wrap"><h1 class="o-site-h">${esc(v.title)}</h1><p class="o-site-p">${esc(v.url)}</p></div></div>`;
  }

  // Toast + live region.
  let toastEl, liveEl, toastT;
  function say(msg) {
    if (!liveEl) {
      liveEl = document.createElement('div'); liveEl.className = 'sr-only'; liveEl.setAttribute('aria-live', 'polite'); document.body.append(liveEl);
      toastEl = document.createElement('div'); toastEl.className = 'o-toast'; toastEl.hidden = true; document.body.append(toastEl);
    }
    liveEl.textContent = msg; toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, 3600);
  }

  function keys(fn) {
    document.addEventListener('keydown', e => {
      const t = e.target;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      fn(e, typing);
    });
  }

  // Scoped composer. Typing finds locally (no model). Asking hands off, visibly, to a Thread or to the Run workspace.
  const comp = { target: null, opt: {} };
  function composerInner(opt) {
    const off = opt.health === 'runtime';
    const t = comp.target;
    const menu = threads.map(th => {
      const down = opt.health === 'provider' && th.provider === 'claude';
      return `<button role="menuitem" data-comp-thread="${esc(th.title)}" ${down ? 'disabled' : ''}>${fav(th.provider)}<span>${esc(th.title)}</span><small>${esc(DN.sites[th.provider].name)} · ${th.messages} messages · ${esc(th.last)}${down ? ' · not answering, can\'t send' : ''}</small></button>`;
    }).join('') + `<hr><button role="menuitem" data-comp-thread="new">${icon('plus', 16)}<span>New Thread in this Project</span><small>You pick the provider next</small></button>`;
    return `<div class="o-comp-scope">${pmark(13)}<span>Ask or find in <b>${esc(P.name)}</b></span><span class="o-subtle">· nothing leaves this Project until you pick a Thread or a Run</span></div>
      <div class="o-comp-box">
        <input class="o-comp-in" data-comp-in placeholder="${off ? 'Find still works on the copy from 15:14' : 'Find in this Project, or write a question'}" aria-label="Find in ${esc(P.name)}, or write a question" autocomplete="off">
        <button type="button" class="o-btn" data-comp-act="menu" ${off ? 'disabled' : ''} aria-haspopup="menu">${icon('thread', 15)}<span>${t ? esc(t.title) : 'Continue in a Thread'}</span>${icon('chevD', 14)}</button>
        <button type="button" class="o-btn quiet" data-comp-act="run" ${off ? 'disabled' : ''}>${icon('run', 15)}<span>Set up a Run</span></button>
      </div>
      ${t ? `<div class="o-comp-gets">${icon('arrowR', 14)}<span>Goes to Thread <b>“${esc(t.title)}”</b> · ${esc(t.providerName)}. It gets:</span><span class="o-chip-gets">your question</span><button type="button" class="o-chip-gets" data-comp-act="add">+ add sources</button><button type="button" class="o-btn primary sm" data-comp-act="send">Send to the Thread <kbd>⌘↵</kbd></button></div>` : ''}
      <div class="o-comp-find" data-comp-find hidden></div>
      <div class="o-menu" data-comp-menu role="menu" hidden>${menu}</div>`;
  }
  const composer = (opt = {}) => { comp.opt = opt; return `<div class="o-comp" data-comp>${composerInner(opt)}</div>`; };
  function refreshComposer(root) {
    const val = root.querySelector('[data-comp-in]')?.value ?? '';
    root.innerHTML = composerInner(comp.opt);
    const inp = root.querySelector('[data-comp-in]'); inp.value = val; inp.focus();
  }
  function findLocal(q) {
    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (!words.length) return [];
    return DN.knowledge.filter(k => words.some(w => k.title.toLowerCase().includes(w))).slice(0, 3);
  }
  document.addEventListener('input', e => {
    const inp = e.target.closest?.('[data-comp-in]'); if (!inp) return;
    const root = inp.closest('[data-comp]'), box = root.querySelector('[data-comp-find]');
    const q = inp.value.trim(), hits = findLocal(q);
    if (!q) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `<div class="hd">Found in this Project · found here, no model was asked</div>${hits.length ? hits.map(k => `<button type="button" data-comp-hit="${esc(k.kind)}">${icon(k.kind, 15)}<span class="o-ell">${esc(k.title)}</span><span class="o-subtle" style="margin-left:auto;font-size:12px">${esc(kindOf(k.kind).one)}</span></button>`).join('') : '<div class="hd" style="color:var(--foreground)">Nothing here matches yet. Ask it in a Thread, or set up a Run.</div>'}`;
  });
  document.addEventListener('click', e => {
    const root = e.target.closest?.('[data-comp]');
    document.querySelectorAll('[data-comp-menu]').forEach(m => { if (!root || !m.contains(e.target) && !e.target.closest('[data-comp-act="menu"]')) m.hidden = true; });
    if (!root) return;
    const act = e.target.closest('[data-comp-act]')?.dataset.compAct;
    const th = e.target.closest('[data-comp-thread]');
    const hit = e.target.closest('[data-comp-hit]');
    if (act === 'menu') { const m = root.querySelector('[data-comp-menu]'); m.hidden = !m.hidden; if (!m.hidden) m.querySelector('button:not([disabled])')?.focus(); }
    else if (act === 'run') say('Opens the Run workspace with your question and this Project. Nothing runs until you choose sources and give a grant.');
    else if (act === 'add') say('Opens the source picker for this Thread. Nothing is added until you choose.');
    else if (act === 'send') send(root);
    else if (th && !th.disabled) {
      if (th.dataset.compThread === 'new') { comp.target = { title: 'New Thread', providerName: 'provider you pick next' }; }
      else { const t = threads.find(x => x.title === th.dataset.compThread); comp.target = { title: t.title, providerName: DN.sites[t.provider].name }; }
      refreshComposer(root);
    } else if (hit) document.dispatchEvent(new CustomEvent('o:knowledge', { detail: hit.dataset.compHit }));
  });
  function send(root) {
    const inp = root.querySelector('[data-comp-in]'), q = inp.value.trim();
    if (!comp.target) { say('Pick a Thread first, or set up a Run. Nothing was sent.'); return; }
    say(`Opened Thread “${comp.target.title}” as a View with your question${q ? '' : ' (empty)'}. ${comp.target.providerName} gets only your question.`);
    comp.target = null; inp.value = ''; refreshComposer(root); root.querySelector('[data-comp-find]').hidden = true;
  }
  document.addEventListener('keydown', e => {
    const inp = e.target.closest?.('[data-comp-in]'); if (!inp) return;
    const root = inp.closest('[data-comp]');
    if (e.key === 'Enter' && e.metaKey) { e.preventDefault(); send(root); }
    else if (e.key === 'Escape') { root.querySelector('[data-comp-menu]').hidden = true; root.querySelector('[data-comp-find]').hidden = true; inp.blur(); e.stopPropagation(); }
  }, true);
  document.addEventListener('click', e => { const a = e.target.closest?.('[data-act^="h-"]'); if (a) say(HEALTH_SAY[a.dataset.act]); });

  // Make sure the kit's site styles are injected before any stand-in page renders.
  window.Sites.render('persona-pricing');

  window.O = { DN, P, esc, spaceOf, profileOf, threads, run, icon, pmark, profMark, idChip, fav, KINDS, kindOf, SOURCES, REVIEW, freshReview, STATE_WORD, STATE_ICON, reviewSummary, reviewReceipt, DECIDE, decideReceipt, HEALTH, statusCard, verdicts, receipt, page, say, keys, composer, comp };
})();
