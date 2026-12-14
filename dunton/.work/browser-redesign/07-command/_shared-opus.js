/* 07 · Knowledge-aware command box · Opus variants D, E, F — shared world, local matcher, cards, controller.
   Load after the kit, at the end of <body>. Typing only runs the matcher below over DN, on this Mac:
   it never calls a model, never reads a page, and reads Project Knowledge only on the Project route. */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const by = (list, id) => list.find(x => x.id === id);
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const strip = html => String(html).replace(/<[^>]+>/g, '');

  const ICON = {
    find: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
    finding: '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
    proposal: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    source: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    decision: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    note: '<path d="M6 3.5h12v17H6z"/><path d="M9 8.5h6M9 12h6M9 15.5h4"/>',
    question: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2-2.4 3.7"/><path d="M12 17h.01"/>',
    memory: '<path d="M7 3.5h10v17l-5-3.5-5 3.5z"/>',
    thread: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/>',
    run: '<circle cx="5" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 12h3M14 12h3"/><circle cx="12" cy="12" r="1"/>',
    project: '<path d="M12 4l8.5 15h-17z"/><circle cx="12" cy="14" r="1.6"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    fwd: '<path d="M9 5l7 7-7 7"/>',
    reload: '<path d="M19 12a7 7 0 1 1-2.1-5"/><path d="M19 4.5V9h-4.5"/>',
    vault: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    more: '<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    pause: '<circle cx="12" cy="12" r="8.5"/><path d="M10 9v6M14 9v6"/>',
    sidebar: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15"/>',
    tab: '<path d="M3 7h6l2 2h10M3 7v12h18V9"/>',
    ring: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
  };
  const icon = (name, cls = '') => `<svg class="op-ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] ?? ICON.note}</svg>`;
  const kbd = keys => `<span class="op-keys">${keys.split(' ').map(k => `<kbd class="op-kbd">${esc(k)}</kbd>`).join('')}</span>`;
  const mark = p => `<span class="op-mark" style="--tint:var(--${p.tint})" aria-hidden="true">${esc(p.mark)}</span>`;

  // The lanes and the zone hue each one borrows (orientation by colour family, always with the word).
  const LANES = {
    go: { name: 'Go', zone: 'chrome', does: 'A page, a search or an open View' },
    find: { name: 'Find', zone: 'tray', does: 'Reads this Project, on this Mac' },
    change: { name: 'Change', zone: 'review', does: 'Writes one record after you check it' },
    ask: { name: 'Ask', zone: 'status', does: 'Hands chosen sources to a Thread or Run' },
  };

  // Persona pricing is the active View in Halden (data.js lists the pinned Figma View first).
  const ACTIVE_URL = { 'studio-halden': 'withpersona.com/pricing' };
  const PAGE = { 'studio-halden': 'persona-pricing', 'studio-general': 'gmail-inbox' };
  function ctx(spaceId) {
    const space = by(DN.spaces, spaceId);
    const profile = by(DN.profiles, space.profile);
    const project = space.project ? by(DN.projects, space.project) : null;
    const views = DN.views[spaceId].map((v, i) => ({ ...v, active: ACTIVE_URL[spaceId] ? v.url === ACTIVE_URL[spaceId] : i === 0 }));
    const active = views.find(v => v.active);
    return { space, profile, project, views, active, page: PAGE[spaceId] ?? 'persona-pricing' };
  }

  // ---- local matcher ---------------------------------------------------------------------------------
  const STOP = new Set('a an the of to in on for and or is it we us our what did do does about which with from that this be are was go'.split(' '));
  const toks = q => [...new Set(String(q).toLowerCase().split(/[^a-z0-9$.]+/).filter(t => t.length > 1 && !STOP.has(t)))];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function hl(text, t) {
    let out = esc(text);
    t.forEach(k => { out = out.replace(new RegExp('(' + reEsc(esc(k)) + ')', 'ig'), '<b>$1</b>'); });
    return out;
  }

  function parse(raw) {
    const t = String(raw).replace(/^\s+/, '');
    let m;
    if ((m = t.match(/^(decide|decision):\s*/i))) return { lane: 'change', kind: 'decision', body: t.slice(m[0].length), prefix: m[0] };
    if ((m = t.match(/^note:\s*/i))) return { lane: 'change', kind: 'note', body: t.slice(m[0].length), prefix: m[0] };
    if ((m = t.match(/^(remember|memory):\s*/i))) return { lane: 'change', kind: 'memory', body: t.slice(m[0].length), prefix: m[0] };
    if ((m = t.match(/^ask\s+/i))) return { lane: 'ask', body: t.slice(m[0].length), prefix: m[0] };
    return { lane: 'find', body: t, prefix: '' };
  }

  const PROPOSAL = DN.knowledge.find(k => k.kind === 'proposal');
  const STALE = DN.knowledge.find(k => k.title.startsWith('Onfido requires'));
  const ORDER = ['finding', 'proposal', 'decision', 'question', 'note', 'memory', 'source', 'run', 'thread'];
  const when = w => (/^\d/.test(w) ? `today ${w}` : w);

  function find(q, projectId) {
    const t = toks(q);
    if (!t.length) return [];
    const score = (title, meta) => t.reduce((n, k) => n + (title.toLowerCase().includes(k) ? 2 : 0) + (meta.toLowerCase().includes(k) ? 1 : 0), 0);
    const out = [];
    if (projectId === 'halden') DN.knowledge.forEach(k => { const s = score(k.title, k.meta); if (s) out.push({ type: k.kind, title: k.title, meta: k.meta, s, rec: k }); });
    DN.downloads.filter(d => d.project === projectId).forEach(d => { const s = score(d.name, ''); if (s) out.push({ type: 'source', title: d.name, meta: `PDF · ${d.size} · saved ${when(d.when)}`, s, rec: d }); });
    DN.runs.filter(r => r.project === projectId).forEach(r => { const s = score(r.title, r.detail); if (s) out.push({ type: 'run', title: r.title, meta: `${r.detail} · took ${r.took}`, s, rec: r }); });
    DN.threads.filter(x => x.project === projectId).forEach(x => { const s = score(x.title, ''); if (s) out.push({ type: 'thread', title: x.title, meta: `${DN.sites[x.provider].name} · ${x.messages} messages · ${x.last}`, s, rec: x }); });
    out.sort((a, b) => b.s - a.s || ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    // A proposal sits under the finding it would change: one concept, one place.
    const fi = out.findIndex(r => r.rec === STALE);
    const pi = out.findIndex(r => r.rec === PROPOSAL);
    if (fi > -1) out[fi].flag = '1 proposal says this is out of date';
    if (fi > -1 && pi > -1) { const [p] = out.splice(pi, 1); p.nested = true; out.splice(out.findIndex(r => r.rec === STALE) + 1, 0, p); }
    return out;
  }

  const KIND_LABEL = { finding: 'finding', proposal: 'proposal', decision: 'Decision', question: 'open question', note: 'note', memory: 'Memory', source: 'source', run: 'Run result', thread: 'Thread' };
  const VERB = { proposal: 'Review', run: 'Open result', thread: 'Open Thread' };
  function diffHTML() {
    return `<div class="op-diff" role="group" aria-label="Proposed change">
      <div class="op-diff-l minus"><span class="op-diff-g" aria-label="before">−</span><span>Onfido requires a 12-month minimum contract</span><small>finding · captured 22 Oct · current</small></div>
      <div class="op-diff-l plus"><span class="op-diff-g" aria-label="after">+</span><span>Marked out of date: the new pricing page lists monthly plans</span><small>evidence <span class="op-cite">[S4]</span> onfido.com/pricing · read by the Run on 27 Oct</small></div>
      <div class="op-diff-foot"><p>Base rev 41. Accepting keeps the old text in history. Runtime checks Project policy.</p>
      <div class="op-actions"><button class="op-btn primary" data-act="accept">Accept ${kbd('⌥ A')}</button><button class="op-btn" data-act="reject">Reject ${kbd('⌥ R')}</button><button class="op-btn" data-act="defer">Defer ${kbd('⌥ D')}</button></div></div>
    </div>`;
  }
  function kRow(r, t) {
    return {
      type: r.type,
      icon: icon(r.type),
      title: hl(r.title, t),
      meta: `<span class="op-kind${r.type === 'proposal' ? ' review' : ''}">${KIND_LABEL[r.type]}</span><span>${esc(r.meta)}</span>`,
      verb: VERB[r.type] ?? 'Open',
      tone: r.type === 'proposal' ? 'review' : '',
      nested: r.nested,
      flag: r.flag,
      detail: r.type === 'proposal' ? diffHTML() : null,
      done: r.type === 'proposal' ? 'Opened the proposal in Review' : `Opened “${r.title}”`,
    };
  }
  const askRow = body => ({ type: 'toask', icon: icon('thread'), title: `Ask about “${esc(body)}”`, meta: '<span>Pick sources and a Thread or Run first · nothing is sent yet</span>', verb: 'Ask', key: '⌘ ↵' });

  function viewRow(v, s, hereId, t) {
    const p = by(DN.profiles, s.profile);
    const here = by(DN.spaces, hereId);
    const same = s.id === hereId;
    const you = same && v.url === ACTIVE_URL[hereId];
    const where = you ? '<span>This View · you are here</span>'
      : same ? '<span>Open View · this space</span>'
      : `${mark(p)}<span>${esc(s.name)} space · ${esc(p.name)} Profile · ${s.profile === here.profile ? 'switches to its Window' : 'another identity'}</span>`;
    return { type: 'view', icon: Proto.fav(v.site), title: hl(v.title, t), meta: where, verb: you ? 'Stay' : same ? 'Switch' : 'Switch Window', done: same ? `Switched to “${v.title}”` : `Switched to the ${s.name} Window (${p.name} Profile)` };
  }

  function web(q, spaceId) {
    const text = String(q).trim();
    if (!text) return { rows: [], completion: '', isUrl: false };
    const lower = text.toLowerCase().replace(/^https?:\/\//, '');
    const isUrl = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(text);
    const t = toks(text);
    const here = by(DN.spaces, spaceId);
    const prof = by(DN.profiles, here.profile);
    const matches = [];
    DN.spaces.forEach(s => (DN.views[s.id] ?? []).forEach(v => {
      const hay = `${v.title} ${v.url} ${DN.sites[v.site].name}`.toLowerCase();
      const ok = isUrl ? v.url.toLowerCase().startsWith(lower) : t.length && t.every(k => hay.includes(k));
      if (ok) matches.push({ v, s });
    }));
    matches.sort((a, b) => (b.s.id === spaceId) - (a.s.id === spaceId));
    const completion = isUrl && matches[0] ? matches[0].v.url : '';
    const rows = matches.slice(0, 3).map(({ v, s }) => viewRow(v, s, spaceId, isUrl ? [] : t));
    if (isUrl) rows.push({ type: 'go', icon: icon('globe'), title: esc(completion || text), meta: `<span>Opens here · ${esc(here.name)} · ${esc(prof.name)} Profile</span>`, verb: 'Go', done: `Opened ${completion || text}` });
    rows.push({ type: 'search', icon: icon('find'), title: `Search the web for “${esc(text)}”`, meta: '<span>DuckDuckGo · opens in this View</span>', verb: 'Search', done: `Searching the web for “${text}”` });
    return { rows, completion, isUrl };
  }

  // ---- Change, Ask ------------------------------------------------------------------------------------
  const KINDS = [
    { id: 'decision', label: 'Decision', path: 'Saves directly, then prints a receipt' },
    { id: 'note', label: 'Note', path: 'Saves directly, then prints a receipt' },
    { id: 'memory', label: 'Memory', path: 'Goes to Review first · needs a source' },
  ];
  const PREFIX = { decision: 'decide: ', note: 'note: ', memory: 'remember: ' };
  function change(p, project) {
    const kind = p.kind ?? 'note';
    const body = String(p.body).trim();
    const t = toks(body);
    const sources = DN.knowledge.filter(k => k.kind === 'finding' && t.some(x => k.title.toLowerCase().includes(x))).slice(0, 2).map((k, i) => ({ n: i + 1, k, on: true }));
    const settles = kind === 'decision' && /persona|onfido|vendor/i.test(body) ? project.why : null;
    const open = settles ? DN.knowledge.filter(k => k.kind === 'question' && /vendor/i.test(k.title)) : [];
    return { kind, body, title: cap(body) || '…', sources, settles, open, base: 41, project };
  }
  function changeCard(m, o = {}) {
    const k = KINDS.find(x => x.id === m.kind);
    const linked = m.sources.filter(s => s.on).length;
    return `<section class="op-card op-change" aria-label="Preview: nothing is saved yet">
      <div class="op-change-top">
        <div class="op-seg" role="radiogroup" aria-label="Save as">${KINDS.map(x => `<button type="button" role="radio" aria-checked="${x.id === m.kind}" data-kind="${x.id}">${icon(x.id)}${x.label}</button>`).join('')}</div>
        <span class="op-path"><b>Not saved yet.</b> ${k.path}</span>
      </div>
      <h3 class="op-change-title">${esc(m.title)}</h3>
      <p class="op-change-by">${k.label} in <b>${esc(m.project.name)}</b> · by ${esc(DN.person.name)} · <span class="dn-num">${DN.now}</span></p>
      <dl class="op-facts">
        ${m.settles ? `<dt>Settles</dt><dd>${esc(m.settles)} <span class="op-quiet">→ decided</span></dd>` : ''}
        <dt>Sources</dt><dd>${m.sources.length ? m.sources.map(s => `<label class="op-src"><input type="checkbox" data-src="${s.n}" ${s.on ? 'checked' : ''}><span><span class="op-quote">${esc(s.k.title)}</span> <span class="op-cite">[S${s.n}]</span><br><span class="op-quiet">${esc(s.k.meta)}</span></span>${kbd('⌥ ' + s.n)}</label>`).join('') : `<span class="op-quiet">None linked. ${m.kind === 'memory' ? 'A Memory needs one before it can be accepted.' : 'You can save without one.'}</span>`}</dd>
        ${m.open.length && !o.compact ? `<dt>Still open</dt><dd>${m.open.map(q => `${esc(q.title)} <span class="op-quiet">· this Decision does not answer it</span>`).join('')}</dd>` : ''}
        <dt>Writes</dt><dd class="dn-num">${m.kind === 'memory' ? '1 Memory proposal to Review · nothing accepted yet' : `1 ${k.label} · rev ${m.base} → ${m.base + 1}${linked ? ` · ${linked} source linked` : ''}`}<br><span class="op-quiet">Runtime checks Project policy · no browser action</span></dd>
      </dl>
      <div class="op-actions">
        <button class="op-btn primary" data-act="save">${m.kind === 'memory' ? 'Send to Review' : `Save to ${esc(o.short ? 'this Project' : m.project.name)}`} ${kbd('↵')}</button>
        <button class="op-btn" data-act="close">Keep editing ${kbd('Esc')}</button>
      </div>
    </section>`;
  }
  function receiptHTML(m) {
    const k = KINDS.find(x => x.id === m.kind);
    const bits = [['--chart-1', -120, -70], ['--chart-2', 110, -80], ['--chart-3', -60, -110], ['--chart-4', 70, -120], ['--chart-5', 150, -30], ['--chart-1', -160, -20], ['--chart-3', 30, -140], ['--chart-2', -20, -90], ['--chart-4', 180, -95], ['--chart-5', -90, -130]];
    return `<section class="op-tape" role="status" aria-live="polite" aria-label="Receipt">
      <div class="op-tape-head"><span class="op-saved">saved</span><span class="op-party" aria-hidden="true">🎉</span><span class="op-stamp" aria-hidden="true">d</span>
        <span class="op-confetti" aria-hidden="true">${bits.map(([c, x, y]) => `<i style="background:var(${c});--x:${x}px;--y:${y}px"></i>`).join('')}</span></div>
      <p class="op-tape-what">${icon(m.kind)}<span><b>${k.label}</b> · ${esc(m.title)}</span></p>
      <ul>
        <li><span>Project</span><span>${esc(m.project.name)}</span></li>
        <li><span>Revision</span><span>41 → 42</span></li>
        <li><span>By</span><span>${esc(DN.person.name)} · 15:20</span></li>
        <li><span>Sources</span><span>${m.sources.length} linked${m.sources.length ? ' [S1]' : ''}</span></li>
        ${m.settles ? '<li><span>Settles</span><span>Pick a document-check vendor</span></li>' : ''}
        <li><span>Checks</span><span>Runtime accepted · browser: none needed</span></li>
      </ul>
      <div class="op-actions"><button class="op-btn primary" data-act="open-record">Open ${k.label} ${kbd('↵')}</button><button class="op-btn" data-act="undo">Undo ${kbd('⌘ Z')}</button></div>
    </section>`;
  }

  function ask(p, project) {
    const body = String(p.body).trim();
    const pool = [...find(body, project.id).filter(r => r.rec && DN.knowledge.includes(r.rec) && r.type !== 'proposal').map(r => r.rec), ...DN.knowledge.filter(k => k.kind === 'finding')];
    const picked = [...new Set(pool)].slice(0, 3);
    const pdf = DN.downloads.find(d => d.project === project.id && d.name.startsWith('Halden KYC'));
    const sources = [...picked.map(k => ({ title: k.title, meta: `${KIND_LABEL[k.kind]} · ${k.meta}`, stale: k === STALE })), { title: pdf.name, meta: `source · PDF · ${pdf.size}` }].map((s, i) => ({ ...s, n: i + 1, on: true }));
    const thread = DN.threads.find(x => x.project === project.id);
    return { question: cap(body) || '…', project, sources, thread, dest: 0 };
  }
  const DESTS = m => [
    { icon: 'thread', title: `Continue Thread “${m.thread.title}”`, meta: `Claude · ${m.thread.messages} messages · ${m.thread.last} · its tab is open`, btn: 'Send to Thread', lands: `the “${m.thread.title}” tab` },
    { icon: 'thread', title: 'New Thread', meta: `Claude · kept in ${m.project.name}`, btn: 'Start Thread', lands: 'a new Thread tab' },
    { icon: 'run', title: 'New Run', meta: 'Works through the sources, then reports back for your review', btn: 'Propose Run', lands: 'Review, as a Run proposal' },
  ];
  function askCard(m, o = {}) {
    const ds = DESTS(m);
    const on = m.sources.filter(s => s.on).length;
    return `<section class="op-card op-ask${o.stack ? ' stack' : ''}" aria-label="Ask: hand off to a Thread or Run">
      <p class="op-ask-q">${esc(m.question)}</p>
      <p class="op-ask-sub">Nothing is sent until you press ↵. The answer lands in ${esc(ds[m.dest].lands)}, not here.</p>
      <div class="op-ask-grid">
        <div><h4 class="op-h4">Goes to <span class="op-quiet">↑↓</span></h4><div class="op-dests" role="radiogroup" aria-label="Where it goes">${ds.map((d, i) => `<button type="button" role="radio" aria-checked="${i === m.dest}" data-dest="${i}" class="op-dest">${icon(d.icon)}<span><b>${esc(d.title)}</b><small>${esc(d.meta)}</small></span></button>`).join('')}</div></div>
        <div><h4 class="op-h4">Leaves this Mac <span class="dn-num">· your question + ${on} of ${m.sources.length} sources</span></h4>
          <ul class="op-srcs">${m.sources.map(s => `<li><label><input type="checkbox" data-src="${s.n}" ${s.on ? 'checked' : ''}><span><b>${esc(s.title)}</b><small>${esc(s.meta)}${s.stale ? ' · <em class="op-warn">1 proposal says out of date</em>' : ''}</small></span>${kbd('⌥ ' + s.n)}</label></li>`).join('')}</ul>
          <p class="op-not">Not sent: this page, your other Views, history, cookies.</p></div>
      </div>
      <dl class="op-grant"><dt>Grant</dt><dd>Claude, through the account this Thread uses · 1 answer · up to 20k tokens · ends 15:50</dd><dt>Checks</dt><dd>Runtime: Project policy · browser core: no page access</dd></dl>
      <div class="op-actions"><button class="op-btn status" data-act="send">${ds[m.dest].btn} ${kbd('↵')}</button><button class="op-btn" data-act="close">Keep editing ${kbd('Esc')}</button></div>
    </section>`;
  }

  function downCard(q) {
    return `<section class="op-card op-status" role="alert">
      <div class="op-verdicts"><span>${icon('check')}Browser core · ready</span><span>${icon('pause')}Runtime · not answering since 15:18</span></div>
      <h3 class="op-status-t">Find, Change and Ask are paused.</h3>
      <p class="op-body">The Dunton Runtime is not answering, so this Project can’t be read or written right now.${q ? ` “${esc(q)}” stays in the box.` : ''} Web addresses, search and open Views still work.</p>
      <div class="op-actions"><button class="op-btn" data-act="retry">Try again ${kbd('⌘ R')}</button>${q ? `<button class="op-btn" data-act="web">Search the web instead ${kbd('⇧ ↵')}</button>` : ''}</div>
    </section>`;
  }
  function noneCard(q, project) {
    return `<section class="op-card op-none" role="status">
      <h3>Nothing in ${esc(project.name)} matches “${esc(q)}”.</h3>
      <p class="op-body dn-num">Looked through ${project.counts.sources} sources, ${project.counts.decisions} decisions and ${project.counts.threads} Threads, on this Mac. Nothing was sent anywhere.</p>
      <div class="op-actions"><button class="op-btn" data-act="web">Search the web ${kbd('⇧ ↵')}</button><button class="op-btn" data-act="toask">Ask in a Thread ${kbd('⌘ ↵')}</button></div>
    </section>`;
  }
  function noProjectCard(c) {
    const picks = ['halden', 'runtime', 'talk'].map(id => by(DN.projects, id));
    return `<section class="op-card op-noproj">
      <h3>${esc(c.space.name)} has no Project.</h3>
      <p class="op-body">Find, Change and Ask work inside one Project. Pick one to look in. This Window stays in ${esc(c.space.name)} on the ${esc(c.profile.name)} Profile.</p>
      <div class="op-picks">${picks.map((p, i) => `<button type="button" class="op-pick" data-pick="${p.id}">${icon('project')}<span><b>${esc(p.name)}</b><small>${esc(p.why)}</small></span>${kbd('⌥ ' + (i + 1))}</button>`).join('')}</div>
      <div class="op-actions"><button class="op-btn" data-act="create">Create Project ${kbd('⌘ N')}</button></div>
    </section>`;
  }
  const grammarHTML = () => `<p class="op-grammar">Type words to find. Start with <code>decide:</code> <code>note:</code> or <code>remember:</code> to change, or <code>ask</code> to hand off.</p>`;

  function emptyGroups(c) {
    const run = DN.runs.find(r => r.project === c.project.id);
    const thread = DN.threads.find(x => x.project === c.project.id);
    const dec = DN.knowledge.find(k => k.kind === 'decision');
    return [
      { label: 'Waiting for you', count: 1, rows: [{ ...kRow({ type: 'proposal', title: PROPOSAL.title, meta: PROPOSAL.meta, rec: PROPOSAL }, []), detail: null }] },
      { label: 'Recent in this Project', rows: [
        kRow({ type: 'run', title: run.title, meta: `${run.detail} · took ${run.took}`, rec: run }, []),
        kRow({ type: 'decision', title: dec.title, meta: dec.meta, rec: dec }, []),
        kRow({ type: 'thread', title: thread.title, meta: `Claude · ${thread.messages} messages · ${thread.last}`, rec: thread }, []),
      ] },
      { label: 'This Project', rows: [{ type: 'vault', icon: icon('vault'), title: 'Open in your Vault', meta: '<span>A local folder for your editor · base rev 41 · edits come back for review · not an export or sync</span>', verb: 'Open', done: 'Opened the Halden onboarding redesign Vault folder (local only)' }] },
    ];
  }

  // ---- list model used by D and F ---------------------------------------------------------------------
  function compute(st) {
    const c = ctx(st.space);
    const p = st.route === 'project' ? parse(st.text) : { lane: 'go', body: st.text, prefix: '' };
    if (p.lane === 'change' && st.kind) p.kind = st.kind;
    const m = { c, p, lane: p.lane, web: web(st.text, st.space), groups: [], problem: null };
    const t = toks(p.body);
    if (st.route === 'web') m.groups = [{ rows: m.web.rows }];
    else if (!c.project) { m.problem = 'noproject'; if (st.text.trim()) m.groups = [{ label: 'Still works', rows: m.web.rows }]; }
    else if (st.runtime === 'down') { m.problem = 'down'; m.groups = st.text.trim() ? [{ label: 'Still works', note: 'needs no Runtime', rows: m.web.rows }] : []; }
    else if (p.lane === 'find') {
      if (!p.body.trim()) { m.empty = true; m.groups = emptyGroups(c); }
      else {
        const found = find(p.body, c.project.id);
        const views = m.web.rows.filter(r => r.type === 'view');
        const search = m.web.rows.filter(r => r.type === 'search');
        if (!found.length) { m.problem = 'none'; m.groups = views.length ? [{ label: 'Open Views', rows: views }] : []; }
        else m.groups = [
          { label: `In ${c.project.name}`, count: found.length, rows: found.map(r => kRow(r, t)) },
          ...(views.length ? [{ label: 'Open Views', rows: views }] : []),
          { label: 'Elsewhere', rows: [...search, askRow(p.body)] },
        ];
      }
    } else if (p.lane === 'change') m.change = change(p, c.project);
    else if (p.lane === 'ask') { m.ask = ask(p, c.project); m.ask.dest = st.dest; }
    (m.change?.sources ?? m.ask?.sources ?? []).forEach(s => { s.on = !st.off.has(s.n); });
    m.rows = m.groups.flatMap(g => g.rows);
    return m;
  }

  function rowHTML(r, i, sel) {
    return `<div class="op-row${r.nested ? ' nested' : ''}${r.always ? ' always' : ''}${r.tone ? ' ' + r.tone : ''}" role="option" id="op-r${i}" data-i="${i}" aria-selected="${i === sel}">
      <span class="op-row-ic">${r.icon}</span>
      <span class="op-row-tx"><span class="op-row-t">${r.title}</span><span class="op-row-m">${r.meta}</span>${r.flag ? `<span class="op-flag">${icon('proposal')}${esc(r.flag)}</span>` : ''}</span>
      <span class="op-row-go">${esc(r.verb)} ${kbd(r.key ?? '↵')}</span>
    </div>${i === sel && r.detail ? `<div class="op-detail">${r.detail}</div>` : ''}`;
  }
  function groupsHTML(groups, sel, o = {}) {
    let i = o.start ?? 0;
    const gs = groups.map(g => {
      const rows = g.rows.map(r => rowHTML(r, i++, sel));
      const head = g.label ? `<div class="op-gh">${esc(g.label)}${g.count != null ? ` <span class="dn-num">${g.count}</span>` : ''}${g.note ? `<span class="op-gh-note">${esc(g.note)}</span>` : ''}</div>` : '';
      return `<div class="op-group" role="group"${g.label ? ` aria-label="${esc(g.label)}"` : ''}>${head}${(o.reverse ? rows.reverse() : rows).join('')}</div>`;
    });
    return (o.reverse ? gs.reverse() : gs).join('');
  }

  // ---- toast ------------------------------------------------------------------------------------------
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'op-toast'; toastEl.setAttribute('role', 'status'); document.body.append(toastEl); }
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.hidden = true; }, 3200);
  }

  // ---- states and controller --------------------------------------------------------------------------
  const STATES = [
    { id: 'find', label: 'Find “onfido” (↓ on the proposal)' },
    { id: 'empty', label: 'Opened with ⌘K, nothing typed' },
    { id: 'go', label: 'Typing a URL · open View in another space' },
    { id: 'change', label: 'Change “decide: go with Persona”' },
    { id: 'receipt', label: 'Receipt after the Change' },
    { id: 'ask', label: 'Ask handed to a Thread' },
    { id: 'down', label: 'Runtime unavailable' },
    { id: 'none', label: 'No results' },
    { id: 'noproject', label: 'No Project (General space)' },
    { id: 'rest', label: 'Closed, at rest' },
  ];
  const PRESETS = {
    find: { open: true, route: 'project', text: 'onfido', sel: 1 },
    empty: { open: true, route: 'project', text: '' },
    go: { open: true, route: 'web', text: 'github.com/tess' },
    change: { open: true, route: 'project', text: 'decide: go with Persona' },
    receipt: { open: false, receipt: 'decide: go with Persona' },
    ask: { open: true, route: 'project', text: 'ask which vendor fits the EU residency rule?' },
    down: { open: true, route: 'project', text: 'onfido', runtime: 'down' },
    none: { open: true, route: 'project', text: 'sla uptime' },
    noproject: { open: true, route: 'project', text: '', space: 'studio-general' },
    rest: { open: false },
  };

  function app(cfg) {
    const fresh = () => ({ open: false, route: 'web', text: '', sel: 0, kind: null, dest: 0, off: new Set(), runtime: 'ok', space: 'studio-halden', receipt: null, lane: null, selectAll: false });
    const api = { st: fresh(), m: null };
    api.render = () => { api.m = (cfg.compute ?? compute)(api.st); cfg.render(api.st, api.m, api); };
    api.set = patch => { Object.assign(api.st, patch); api.render(); };
    api.open = (route, text = '', extra = {}) => api.set({ open: true, route, text, sel: 0, kind: null, dest: 0, off: new Set(), receipt: null, lane: null, selectAll: false, ...extra });
    api.close = () => { api.set({ open: false }); cfg.blur?.(); };
    api.type = text => api.set({ text, sel: 0, kind: null, off: new Set(), dest: 0, selectAll: false });
    api.done = msg => { api.set({ open: false }); toast(msg); };
    api.receiptModel = () => { const c = ctx(api.st.space); return change(parse(api.st.receipt), c.project); };

    api.move = d => {
      const { st, m } = api;
      if (cfg.move && cfg.move(d, api)) return;
      if (m.change) { const i = KINDS.findIndex(k => k.id === m.change.kind); return api.set({ kind: KINDS[(i + d + 3) % 3].id }); }
      if (m.ask) return api.set({ dest: (st.dest + d + 3) % 3 });
      if (!m.rows.length) return;
      api.set({ sel: Math.max(0, Math.min(m.rows.length - 1, st.sel + d)) });
    };
    api.act = (how = 'enter') => {
      const { st, m } = api;
      if (cfg.act && cfg.act(how, api)) return;
      if (how === 'web') { if (st.text.trim()) api.done(`Searching the web for “${parse(st.text).body}”`); return; }
      if (how === 'toask' || how === 'ask') { const body = st.route === 'project' ? parse(st.text).body : st.text; return api.set({ open: true, route: 'project', text: 'ask ' + body, sel: 0, dest: 0, off: new Set() }); }
      if (how === 'retry') { toast('Still not answering · checked again at 15:20 · your text is kept'); return; }
      if (how === 'create') { api.done('New Project: name it in the Project switcher'); return; }
      if (m.change && (how === 'enter' || how === 'save')) {
        if (m.change.kind === 'memory') { api.done(`Sent to Review · 1 Memory proposal in ${m.change.project.name} · nothing accepted yet`); return; }
        api.set({ open: false, receipt: PREFIX[m.change.kind] + m.change.body, kind: null }); return;
      }
      if (m.ask && (how === 'enter' || how === 'send')) { const d = DESTS(m.ask)[m.ask.dest]; const n = m.ask.sources.filter(s => s.on).length; cfg.onHandoff?.(api, m.ask); api.done(`Handed to ${d.lands} · sending your question and ${n} sources · the answer appears there`); return; }
      if (['accept', 'reject', 'defer'].includes(how)) { api.done(how === 'accept' ? 'Accepted · the Onfido finding is marked out of date · rev 42 · Undo ⌘Z' : how === 'reject' ? 'Rejected · the finding stays as it was · the proposal is closed' : 'Deferred · the proposal waits in Review'); return; }
      if (how === 'close') { api.close(); return; }
      const r = m.rows?.[st.sel];
      if (!r) return;
      if (r.type === 'toask') return api.act('toask');
      if (r.type === 'route') { api.set({ route: 'project', sel: 0 }); return; }
      api.done(r.done ?? `Opened ${strip(r.title)}`);
    };

    document.addEventListener('keydown', e => {
      if (cfg.key && cfg.key(e, api)) return;
      const { st } = api;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'k') { e.preventDefault(); return st.open ? api.set({ route: 'project', sel: 0 }) : api.open('project'); }
      if (mod && k === 'l') { e.preventDefault(); return api.open('web', ctx(st.space).active.url, { selectAll: true }); }
      if (mod && k === 't') { e.preventDefault(); return api.open('web', ''); }
      if (mod && k === 'z' && st.receipt && !st.open) { e.preventDefault(); api.open('project', st.receipt); toast('Undone · the Decision was removed (rev 43) · your draft is back'); return; }
      if (!st.open) { if (e.key === 'Enter' && st.receipt) { e.preventDefault(); api.set({ receipt: null }); toast('Opened Decision “Go with Persona”'); } return; }
      if (e.key === 'Escape') { e.preventDefault(); return api.close(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); return api.move(e.key === 'ArrowDown' ? 1 : -1); }
      if (e.key === 'Enter') { e.preventDefault(); return api.act(e.shiftKey ? 'web' : mod ? 'toask' : 'enter'); }
      if (mod && k === 'r' && api.m.problem === 'down') { e.preventDefault(); return api.act('retry'); }
      if (e.altKey && /^Digit[1-4]$/.test(e.code)) {
        e.preventDefault();
        const n = Number(e.code.slice(5));
        if (api.m.problem === 'noproject') { const id = ['halden', 'runtime', 'talk'][n - 1]; if (id === 'halden') api.set({ space: 'studio-halden' }); else toast('Looking in that Project from here does not move this Window'); return; }
        const off = new Set(st.off); off.has(n) ? off.delete(n) : off.add(n); return api.set({ off });
      }
      if (e.altKey && ['KeyA', 'KeyR', 'KeyD'].includes(e.code) && api.m.rows?.[st.sel]?.type === 'proposal') { e.preventDefault(); return api.act({ KeyA: 'accept', KeyR: 'reject', KeyD: 'defer' }[e.code]); }
    });
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-i],[data-kind],[data-dest],[data-act],[data-pick]');
      if (!t || !api.st.open && !t.dataset.act) return;
      if (t.dataset.i != null && t.closest('.op-row')) { const i = Number(t.dataset.i); if (api.st.sel === i) api.act(); else api.set({ sel: i }); }
      else if (t.dataset.kind) api.set({ kind: t.dataset.kind });
      else if (t.dataset.dest) api.set({ dest: Number(t.dataset.dest) });
      else if (t.dataset.pick) { if (t.dataset.pick === 'halden') api.set({ space: 'studio-halden' }); else toast('Looking in that Project from here does not move this Window'); }
      else if (t.dataset.act === 'undo') { api.open('project', api.st.receipt); toast('Undone · the Decision was removed (rev 43) · your draft is back'); }
      else if (t.dataset.act === 'open-record') { api.set({ receipt: null }); toast('Opened Decision “Go with Persona”'); }
      else api.act(t.dataset.act);
      cfg.focus?.(api);
    });
    document.addEventListener('change', e => {
      const n = Number(e.target.dataset?.src);
      if (!n) return;
      const off = new Set(api.st.off); off.has(n) ? off.delete(n) : off.add(n); api.set({ off });
    });
    Proto.states(STATES, id => { api.st = Object.assign(fresh(), PRESETS[id]); api.render(); cfg.focus?.(api); });
    return api;
  }

  window.OP = { PREFIX, esc, icon, kbd, mark, ctx, toks, hl, parse, find, web, change, ask, kRow, askRow, viewRow, changeCard, receiptHTML, askCard, downCard, noneCard, noProjectCard, grammarHTML, emptyGroups, compute, rowHTML, groupsHTML, toast, app, LANES, KINDS, DESTS, STATES, PRESETS };
})();
