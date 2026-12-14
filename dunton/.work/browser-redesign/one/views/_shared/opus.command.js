// 07 Command box · shared by Opus's three ports (ports/07-command.{d,e,f}.js): the local matcher over ctx.data,
// the record cards, and one controller that listens on the frame's address field.
// Typing runs only this matcher, on this Mac. It never calls a model, never reads a page, and reads the Project only
// on the Project route (⌘K, a typed verb like "decide:", or the "Search this Project" action).
(() => {
  const { esc, icon, kbd } = DuntonKit;
  const STOP = new Set('a an the of to in on for and or is it we us our what did do does about which with from that this be are was go'.split(' '));
  const toks = q => [...new Set(String(q).toLowerCase().split(/[^a-z0-9$.]+/).filter(t => t.length > 1 && !STOP.has(t)))];
  const isUrl = q => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(String(q).trim());
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const hl = (text, t) => { let out = esc(text); for (const k of t) out = out.replace(new RegExp(`(${esc(k).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'), '<b>$1</b>'); return out; };
  const KINDS = [{ id: 'decision', label: 'Decision' }, { id: 'note', label: 'Note' }, { id: 'memory', label: 'Memory' }];
  const PREFIX = { decision: 'decide: ', note: 'note: ', memory: 'remember: ' };
  const KL = { finding: 'finding', proposal: 'proposal', decision: 'Decision', question: 'open question', note: 'note', memory: 'Memory', source: 'source', run: 'Run result', thread: 'Chat' };
  const ICON = { finding: 'search', proposal: 'tag', decision: 'check', question: 'info', note: 'ledger', memory: 'pin', source: 'book', run: 'run', thread: 'thread', url: 'forward', search: 'search', setting: 'gear', 'setting-apply': 'right', vault: 'archive',
    command: 'right', hook: 'forward', 'ai-ask': 'thread', 'ai-sum': 'ledger', 'ai-run': 'run' };
  const ENGINE = { google: 'google.com/search?q=', duckduckgo: 'duckduckgo.com/?q=', kagi: 'kagi.com/search?q=', ecosia: 'ecosia.org/search?q=' };

  // The first-row hook (UX build 2, FD11): another view puts one row at the top of this box instead of drawing its own
  // box under the address (the bang row: "!wiki octopus" → "Wikipedia · octopus"). Register at load, beside Dunton.view:
  //   OpusCommand.firstRow.add(id, (ctx, text) => null | { label, meta?, site?, action?, run(ctx, text) })
  // The row draws like every other row (icon or favicon · label · meta · "<action> ↵" when focused); Enter or a click
  // closes the box and calls run. Return null when the text is not yours. Only the first provider that answers is shown.
  const firstRows = new Map();
  const firstRow = { add(id, fn) { firstRows.set(id, fn); }, remove(id) { firstRows.delete(id); } };
  function hookRow(ctx, text) {
    for (const fn of firstRows.values()) { const r = fn(ctx, text); if (r) return { kind: 'hook', content: true, action: 'Go', ...r }; }
    return null;
  }
  // Dunton pages by name ("Chats", "Knowledge", "Library", "Access you gave Runs"): Dunton.command, minus the
  // Settings Backstop rows (the Settings rows already list those). A command whose AI feature is off is not listed.
  const commandRows = text => (window.Dunton?.searchCommands?.(text) ?? []).filter(cm => !String(cm.id).startsWith('setting:')).slice(0, 2)
    .map(cm => ({ kind: 'command', command: cm, label: cm.label, action: 'Open', feature: cm.aiFeature }));
  // The AI front door (founder D2, reworded 2026-11-04 · UX build 8 surface 3): with AI on, the typed words offer "Ask this
  // space: “…”" (Chats; answered from what the space kept, with sources, in the Chats panel) first, then the web rows, then a
  // "For this space" group: "Summarise what this space kept" (the Summarise switch), your earlier question (a chat) and
  // "Start a Run: “…”" (Runs). The Run row only opens Run review with the task filled in: nothing runs until the person
  // presses Start run there. With a feature off its row does not exist. A typed address is an address: no rows.
  function aiRows(ctx, text) {
    const t = String(text).trim(), out = [], p = ctx.project, d = ctx.data;
    if (!t || !p || isUrl(t) || hookRow(ctx, t)) return out; // a first-row answer (a bang) is a place to go, not a question
    const c = p.counts ?? {}, notes = d.knowledge.filter(k => k.kind === 'note' || k.kind === 'finding').length;
    // The Ask, Summarise and Run lines explain the action, so they fold to the focused row (rowHTML); the earlier question keeps its date.
    if (ctx.ai.on('threads')) out.push({ kind: 'ai-ask', label: `Ask this space: “${t}”`, input: t, meta: `Answers from your ${c.sources ?? 0} pages and ${notes} notes, with sources`, fold: true, action: 'Ask', feature: 'threads' });
    if (ctx.ai.on('sweep')) out.push({ kind: 'ai-sum', group: 'space', label: 'Summarise what this space kept', meta: `${c.sources ?? 0} pages, ${notes} notes and ${c.decisions ?? 0} decisions, with a source for each point`, fold: true, action: 'Summarise', feature: 'sweep' });
    const earlier = ctx.ai.on('threads') ? d.threads.find(x => x.project === p.id) : null;
    if (earlier) out.push({ kind: 'thread', group: 'space', label: `Your earlier question: “${earlier.title}”`, meta: `Asked ${earlier.last}`, action: 'Open', feature: 'threads', route: '06-threads' });
    if (ctx.ai.on('runs')) out.push({ kind: 'ai-run', group: 'space', label: `Start a Run: “${t}”`, input: t, meta: 'Opens Run review. Nothing runs until you press Start run.', fold: true, action: 'Review', feature: 'runs' });
    return out;
  }

  // A verb at the start picks the lane. "ask" exists only while Chats is on; otherwise the words are a Find.
  function parse(raw, ctx) {
    const t = String(raw ?? '').replace(/^\s+/, ''); let m;
    if ((m = t.match(/^(decide|decision):\s*/i))) return { lane: 'change', kind: 'decision', body: t.slice(m[0].length) };
    if ((m = t.match(/^note:\s*/i))) return { lane: 'change', kind: 'note', body: t.slice(m[0].length) };
    if ((m = t.match(/^(remember|memory):\s*/i))) return { lane: 'change', kind: 'memory', body: t.slice(m[0].length) };
    if ((m = t.match(/^ask\s+/i)) && ctx.ai.on('threads')) return { lane: 'ask', body: t.slice(m[0].length) };
    return { lane: 'find', body: t };
  }

  const stale = ctx => ctx.data.knowledge.find(k => k.title.startsWith('Onfido requires'));
  const proposal = ctx => ctx.data.knowledge.find(k => k.kind === 'proposal');
  // Project records that match, best first. A proposal sits under the finding it would change. Chats and Run
  // results only while their feature is on.
  function find(ctx, q) {
    const p = ctx.project, t = toks(q), d = ctx.data;
    if (!p || !t.length) return [];
    const score = (a, b = '') => t.reduce((n, k) => n + (a.toLowerCase().includes(k) ? 2 : 0) + (b.toLowerCase().includes(k) ? 1 : 0), 0);
    const out = [];
    const add = (kind, title, meta, rec) => { const s = score(title, meta); if (s) out.push({ kind, title, meta, rec, s }); };
    if (p.id === 'halden') d.knowledge.forEach(k => add(k.kind, k.title, k.meta, k)); // Knowledge in the fixtures is Halden's
    d.downloads.filter(x => x.project === p.id).forEach(x => add('source', x.name, x.size, x));
    if (ctx.ai.on('runs')) d.runs.filter(r => r.project === p.id).forEach(r => add('run', r.title, r.detail, r));
    if (ctx.ai.on('threads')) d.threads.filter(x => x.project === p.id).forEach(x => add('thread', x.title, x.last, x));
    const ORDER = Object.keys(KL);
    out.sort((a, b) => b.s - a.s || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
    const fi = out.findIndex(r => r.rec === stale(ctx)), pi = out.findIndex(r => r.rec === proposal(ctx));
    // The proposal sits right under the finding it would change and says so itself; the flag only speaks when it is not listed.
    if (fi > -1 && pi > -1) { const [x] = out.splice(pi, 1); x.nested = true; out.splice(out.findIndex(r => r.rec === stale(ctx)) + 1, 0, x); }
    else if (fi > -1) out[fi].flag = '1 proposal says this is out of date';
    return out.slice(0, 5);
  }
  const findRows = (list, q) => list.map(r => ({ kind: r.kind, label: r.title, html: hl(r.title, toks(q)), content: true, tag: KL[r.kind], meta: r.meta, metaContent: true,
    nested: r.nested, flag: r.flag, action: r.kind === 'proposal' ? 'Review' : 'Open', detail: r.kind === 'proposal', route: r.kind === 'thread' ? '06-threads' : r.kind === 'run' ? '17d-run-review' : '16-knowledge' }));

  // A setting as an action (UX build 5 · Q3). The typed words name one of the row's options that is not in use ("vertical
  // tabs" → Vertical tabs), or say off / turn on for an On/Off row. AI is turned on only in Settings (API.md § 8), and a
  // value the operating system must allow first goes through Settings, so neither gets a row here.
  const LINKED = /\s(with|for|to|as|in|show)$/i; // "Search with" + "DuckDuckGo" reads as one instruction
  const lc = s => (/^[A-Z][a-z]+ [a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s); // "Vertical tabs" → "vertical tabs"; names stay ("DuckDuckGo", "Studio · General")
  const settingsLabel = name => (LINKED.test(name) || /\bI\b/.test(name) ? `Settings: ${name}${LINKED.test(name) ? ' …' : ''}` : `${name} settings`);
  function applyRow(ctx, r, { name, text, scope, site }) {
    if (r.onInSettingsOnly) return null;
    const ex = ctx.settings.explain(r.id, site ? { site } : {}), values = ctx.settings.values(r.id), t = toks(text), low = ` ${text.toLowerCase()} `;
    let pick;
    if (values.length && values.every(o => typeof o.value === 'boolean')) {
      const want = /\b(off|disable)\b/.test(low) ? false : /\b(turn on|enable)\b/.test(low) ? true : null;
      if (want !== null && want !== ex.value) pick = values.find(o => o.value === want);
    } else {
      const own = new Set(toks(r.label));
      pick = values.find(o => { const k = toks(o.label); return o.value !== ex.value && k.length && k.every(w => t.includes(w)) && k.some(w => !own.has(w)); });
    }
    if (!pick || ctx.settings.confirmOf(r.id)?.value === pick.value) return null;
    // Where it applies: the site; a scoped copy's own scope; a scope the words name; else the scope the value comes from now,
    // so the change always shows (a Profile's own frame is not hidden under an All Profiles change).
    const sc = site ? 'site' : r.of ? r.scope : scope && r.scopes.includes(scope) ? scope : r.scopes.includes(ex.from) ? ex.from : r.scope;
    const where = { site: `Only on ${site}`, browser: Dunton.SCOPE_LABEL.browser, profile: `Only in ${DuntonKit.short(ctx.profile)}`, space: 'Only in this space', project: 'Only in this Project' }[sc];
    const on = typeof pick.value === 'boolean';
    const label = on ? `Turn ${pick.value ? 'on' : 'off'} ${/\bI\b/.test(name) ? `“${name}”` : lc(name)}` : LINKED.test(name) ? `${name} ${lc(pick.label)}` : `Use ${lc(pick.label)}`;
    return { kind: 'setting-apply', setting: r.id, value: pick.value, applyScope: r.of ? undefined : sc, siteHost: site, label, meta: on || LINKED.test(name) ? where : `${name} · ${where}`,
      toast: `${name}: ${pick.label}`, action: 'Apply' };
  }

  // 07/d with the field empty (ux6 S1.3, fable-afternoon 3): a few places of the browser itself, never the open tabs the
  // tab list already shows. "Make this a Project…" only in a space with no Project (core/API.md § 5c). Each opens after
  // the box has closed and given focus back.
  function startRows(ctx) {
    const later = fn => ({ run: () => setTimeout(fn) });
    const rows = [
      { kind: 'command', label: 'Spaces and Profiles', action: 'Open', command: later(() => ctx.summon('11-spaces', 'sheet')) },
      { kind: 'command', label: 'History', action: 'Open', command: later(() => ctx.go('60-history', {})) },
      { kind: 'command', label: 'Settings', action: 'Open', command: later(() => ctx.openSettings({})) },
    ];
    if (!ctx.project) rows.splice(1, 0, { kind: 'command', label: 'Make this a Project…', meta: 'keeps these tabs together', action: 'Start', command: later(() => ctx.shell.spaces.makeProject()) });
    return rows;
  }
  // Ordinary navigation: open tabs here and in other spaces (named with their space and Profile), an address, settings, a search.
  function web(ctx, q, { front = false } = {}) {
    const text = String(q).trim(), out = [];
    const tabs = ctx.shell.tabs.list(), active = ctx.shell.tabs.activeId();
    if (!text && front) return { rows: startRows(ctx), completion: '' };
    if (!text) { for (const t of tabs) if (!t.view && t.id !== active && out.length < 5) out.push({ kind: 'tab', tabId: t.id, label: t.title, content: true, site: t.site, meta: 'Open tab', action: 'Switch' }); return { rows: out, completion: '' }; }
    const url = isUrl(text), lower = text.toLowerCase().replace(/^https?:\/\//, ''), t = toks(text);
    const hit = (title, u, site) => (url ? (u ?? '').toLowerCase().startsWith(lower) : t.length && t.every(k => `${title} ${u} ${ctx.data.sites[site]?.name ?? ''}`.toLowerCase().includes(k)));
    const views = [];
    for (const tab of tabs) if (!tab.view && hit(tab.title, tab.url, tab.site)) views.push({ kind: 'tab', tabId: tab.id, url: tab.url, label: tab.title, content: true, site: tab.site, meta: tab.id === active ? 'This tab' : 'Already open here · switch to it', action: 'Switch' });
    for (const s of ctx.shell.spaces.list()) {
      if (s.id === ctx.space?.id) continue;
      const prof = ctx.data.profiles.find(p => p.id === (s.profile?.id ?? s.profile));
      for (const v of ctx.data.views[s.id] ?? []) if (hit(v.title, v.url, v.site)) views.push({ kind: 'tab', spaceId: s.id, url: v.url, label: v.title, content: true, site: v.site, mark: prof,
        meta: `${s.name} space · ${DuntonKit.short(prof)} · ${prof?.id === ctx.profile?.id ? 'switches to its Window' : 'another Profile'}`, action: 'Switch Window' });
    }
    const completion = url ? (views.find(v => v.url?.toLowerCase().startsWith(lower))?.url ?? '') : '';
    // Settings rows say what they do, never the current value (UX build 5 · Q3, fable-afternoon ux4 item 2): "vertical tabs"
    // offers "Use vertical tabs" (applies here, Undo in the toast) and "Layout settings" (opens Settings at the row).
    // A row with a whole word of its name typed comes before tabs that only share letters. Words naming a scope carry it.
    // One row per setting: a scoped copy ("Layout for this Profile") shows only when it ranks above its row.
    const wordHit = r => toks(r.label).some(w => t.includes(w));
    // A per-site row names the tab's own site; on a tab with no site (a Dunton page) it never claims "this site"
    // (fix round 2: "Links from this site: No rule" sat over a page showing a rule).
    const tab = tabs.find(x => x.id === active), host = tab && !tab.view ? (tab.url ?? '').split('/')[0] : '';
    const scope = /\bthis profile\b/i.test(text) ? 'profile' : /\bthis space\b/i.test(text) ? 'space' : /\bthis project\b/i.test(text) ? 'project' : undefined;
    const seen = new Set(), found = [];
    for (const r of ctx.settings.search(text)) { const base = r.of ?? r.id; if (!seen.has(base)) { seen.add(base); found.push(r); } }
    // Settings search's own order (label words first). Two rows, plus every row these exact words were written for, so
    // "AI off" shows each AI switch it names (the palette backstop: every need phrase finds its own row).
    const sets = found.filter((r, i) => i < 2 || (r.exact && i < 4)).map(r => {
      const perSite = /\bthis site\b/.test(r.label);
      if (perSite && !host) return { kind: 'setting', setting: r.id, scope, word: wordHit(r), label: `${r.label.replace(/\bthis site\b/, 'a site')} · set for each site in Settings`, action: 'Settings' };
      const name = perSite ? r.label.replace(/\bthis site\b/, host) : r.label;
      return { kind: 'setting', setting: r.id, scope, word: wordHit(r), label: settingsLabel(name), action: 'Settings', apply: applyRow(ctx, r, { name, text, scope, site: perSite ? host : null }) };
    });
    // A typed address goes there, here, by default: it never starts on a row that switches Window.
    if (url) out.push({ kind: 'url', label: completion || text, meta: `Opens here · ${ctx.space?.name ?? ''} · ${DuntonKit.short(ctx.profile)}`, action: 'Go' });
    if (front) { const h = hookRow(ctx, text); if (h) out.unshift(h); out.push(...commandRows(text)); }
    out.push(...sets.map(r => r.apply).filter(Boolean), ...sets.filter(r => r.word), ...views.slice(0, 3));
    out.push(...sets.filter(r => !r.word));
    out.push({ kind: 'search', label: `Search ${engine(ctx)} for “${text}”`, action: 'Search' });
    return { rows: out, completion };
  }
  const engine = ctx => ctx.settings.explain('search.engine').label;
  const searchUrl = (ctx, q) => `${ENGINE[ctx.settings.get('search.engine')] ?? ENGINE.google}${encodeURIComponent(q)}`; // the engine the Profile picked

  function change(ctx, p, kind) {
    const k = kind ?? p.kind ?? 'note', body = String(p.body).trim(), t = toks(body);
    const sources = ctx.data.knowledge.filter(x => x.kind === 'finding' && t.some(w => x.title.toLowerCase().includes(w))).slice(0, 1);
    const settles = k === 'decision' && /persona|onfido|vendor/i.test(body) ? ctx.project?.why ?? null : null;
    const open = settles ? ctx.data.knowledge.filter(x => x.kind === 'question' && /vendor/i.test(x.title)) : [];
    return { kind: k, body, title: cap(body) || '…', sources, settles, open };
  }
  function ask(ctx, p) {
    const body = String(p.body).trim(), d = ctx.data, pr = ctx.project;
    const pool = [...find(ctx, body).filter(r => d.knowledge.includes(r.rec) && r.kind !== 'proposal').map(r => r.rec), ...d.knowledge.filter(k => k.kind === 'finding')];
    const pdf = d.downloads.find(x => x.project === pr.id);
    const sources = [...[...new Set(pool)].slice(0, 3).map(k => ({ title: k.title, stale: k === stale(ctx) })), ...(pdf ? [{ title: pdf.name }] : [])].map((s, i) => ({ ...s, n: i + 1 }));
    return { question: cap(body) || '…', sources, thread: d.threads.find(x => x.project === pr.id) };
  }
  // "Ask this space" lands by default in a new chat, answered in the Chats panel beside the page (06/d); or it continues
  // the Project's open chat, or becomes a Run proposal.
  const dests = (ctx, a) => [
    { title: 'New chat', meta: `kept in ${ctx.project.name}`, btn: 'Ask', lands: 'the Chats panel, beside this page' },
    ...(a.thread ? [{ title: 'Continue', name: a.thread.title, meta: `${a.thread.messages} messages · ${a.thread.last}`, btn: 'Send to that chat', lands: `the “${a.thread.title}” chat` }] : []),
    ...(ctx.ai.on('runs') ? [{ title: 'New Run', meta: 'works through the sources, then asks you to review', btn: 'Propose Run', lands: 'Review, as a Run proposal' }] : []),
  ];

  // ---- cards (flat: text lines and buttons, never a box inside the drop-down) ----
  // A row with fold: its meta is a hint about what the action does, not data, so it shows on the focused row only (as the
  // "Ask ↵" key does). Rows with real data (a date, a size, a source) keep their meta line.
  function rowHTML(row, i, sel) {
    const on = i === sel, r = row.fold && !on ? { ...row, meta: '' } : row;
    const ic = r.site ? DuntonKit.fav(r.site) : icon(ICON[r.kind] ?? 'right', 15);
    return `<div role="option" id="oc-o${i}" class="oc-row${r.nested ? ' oc-nested' : ''}" aria-selected="${on}" data-i="${i}"${r.setting ? ` data-setting="${esc(r.setting)}"` : ''}${r.feature ? ` data-ai-feature="${esc(r.feature)}"` : ''}>
      <span class="oc-ic">${ic}</span>
      <span class="oc-text"><span${r.content ? ' data-heft="content"' : ''}>${r.html ?? esc(r.label)}</span>${r.tag || r.meta ? `<span class="oc-meta" data-text="meta">${r.mark ? DuntonKit.mark(r.mark, 12) : ''}${r.tag ? `<span>${esc(r.tag)}</span>` : ''}${r.meta ? `<span${r.metaContent ? ' data-heft="content"' : ''}>${esc(r.meta)}</span>` : ''}</span>` : ''}${r.flag ? `<span class="oc-flag" data-text="meta">${esc(r.flag)}</span>` : ''}</span>
      ${on ? `<span class="oc-act" data-text="meta">${esc(r.action)} ${kbd('↵')}</span>` : ''}</div>${on && r.detail ? diffHTML() : ''}`;
  }
  const groupHTML = (label, rows, start, sel, note = '') => `${label ? `<p class="oc-head" data-text="meta">${label}${note}</p>` : ''}<div role="listbox" aria-label="${esc(label ? label.replace(/<[^>]+>/g, '') : 'Suggestions')}" data-choice-set>${rows.map((r, i) => rowHTML(r, start + i, sel)).join('')}</div>`;
  // The "before" is the finding row right above, struck through while its proposal is focused (opus.command.css).
  const diffHTML = () => `<div class="oc-diff" role="group" aria-label="The proposed change">
      <p class="oc-plus"><span aria-hidden="true">+</span><span>Marked out of date: the new pricing page lists monthly plans</span></p>
      <p class="oc-why" data-text="meta">Base rev 41 · the old text stays in history</p>
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="reject">Reject ${kbd('⌥R')}</button><button type="button" class="dk-btn dk-quiet" data-act="defer">Not now ${kbd('⌥N')}</button><button type="button" class="dk-btn dk-quiet" data-act="edit">Edit ${kbd('⌥E')}</button><button type="button" class="dk-btn dk-primary" data-act="accept">Accept ${kbd('⌥A')}</button></p></div>`;

  function changeHTML(ctx, c, { off = new Set(), short = false } = {}) {
    const k = KINDS.find(x => x.id === c.kind);
    const pn = `<span data-heft="content">${esc(ctx.project.name)}</span>`;
    return `<section class="oc-change" aria-label="Not saved yet">
      <p class="oc-kinds" role="radiogroup" aria-label="Save as">${KINDS.map(x => `<button type="button" role="radio" aria-checked="${x.id === c.kind}" data-kind="${x.id}">${x.label}</button>`).join('')}<span data-text="meta">↑↓</span></p>
      <p class="oc-title">${esc(c.title)}</p>
      <p class="oc-line" data-text="meta">${c.kind === 'memory' ? `Goes to Review in ${pn} first · nothing is accepted yet` : `Writes 1 ${k.label.toLowerCase()} to ${pn} · rev 41 → 42`}</p>
      ${c.settles ? `<p class="oc-line">Settles <span data-heft="content">${esc(c.settles)}</span></p>` : ''}
      ${c.sources.map((s, i) => `<label class="oc-line oc-src"><input type="checkbox" data-src="${i + 1}" ${off.has(i + 1) ? '' : 'checked'}> <span>Source <q data-heft="content">${esc(s.title)}</q></span></label>`).join('')}
      ${c.open.map(q => `<p class="oc-line oc-quiet">Still open: <span data-heft="content">${esc(q.title)}</span></p>`).join('')}
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="cancel">Keep editing</button><button type="button" class="dk-btn dk-primary" data-act="save">${c.kind === 'memory' ? 'Send to Review' : short ? 'Save' : `Save to ${esc(ctx.project.name)}`} ${kbd('↵')}</button></p>
    </section>`;
  }
  function receiptHTML(ctx, saved) {
    const k = KINDS.find(x => x.id === saved.kind);
    return `<section class="oc-tape" role="status" aria-label="Receipt">
      <p class="oc-saved">saved</p>
      <p class="oc-line"><b>${k.label}</b> · ${esc(saved.title)}</p>
      <p class="oc-line" data-text="meta"><span data-heft="content">${esc(ctx.project?.name ?? '')}</span> · rev 41 → 42 · 15:20${saved.settles ? ' · settles the vendor question' : ''}</p>
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="open-record">Open in Knowledge</button><button type="button" class="dk-btn dk-quiet" data-act="undo-save">Undo ${kbd('⌘Z')}</button></p>
    </section>`;
  }
  function askHTML(ctx, a, { dest = 0, off = new Set() } = {}) {
    const ds = dests(ctx, a), d = ds[Math.min(dest, ds.length - 1)];
    const on = a.sources.filter(s => !off.has(s.n)).length;
    return `<section class="oc-ask" data-ai-feature="threads" aria-label="Ask this space">
      <p class="oc-title">${esc(a.question)}</p>
      <p class="oc-line" data-text="meta">Nothing is sent until you press ↵. The answer lands in ${esc(d.lands)}.</p>
      <p class="oc-dests" role="radiogroup" aria-label="Goes to">${ds.map((x, i) => `<button type="button" role="radio" aria-checked="${x === d}" data-dest="${i}">${esc(x.title)}${x.name ? ` <span data-heft="content">${esc(x.name)}</span>` : ''}</button>`).join('')}</p>
      <p class="oc-line" data-text="meta">Sent to Claude (Anthropic): your question and ${on} of ${a.sources.length} sources this space kept. Nothing else.</p>
      <ul class="oc-srcs">${a.sources.map(s => `<li><label><input type="checkbox" data-src="${s.n}" ${off.has(s.n) ? '' : 'checked'}><span data-heft="content">${esc(s.title)}</span></label>${s.stale ? '<span class="oc-flag" data-text="meta">may be out of date</span>' : ''}</li>`).join('')}</ul>
      <p class="oc-btns"><button type="button" class="dk-btn dk-primary" data-act="send">${esc(d.btn)} ${kbd('↵')}</button></p>
    </section>`;
  }
  const lanesWord = ctx => (ctx.ai.on('threads') ? 'Find, Change and Ask' : 'Find and Change');
  const downHTML = (ctx, q) => `<div class="oc-msg" role="status"><p class="oc-line" data-text="meta">Browser · ready · Runtime · not answering since 15:18</p>
      <p>${lanesWord(ctx)} wait for the Runtime.${q ? ` “${esc(q)}” stays here.` : ''} Pages and web searches still work.</p>
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="retry">Try again</button></p></div>`;
  const noneHTML = (ctx, q) => `<div class="oc-msg" role="status"><p>Nothing in <span data-heft="content">${esc(ctx.project.name)}</span> matches “${esc(q)}”.</p>
      <p class="oc-line" data-text="meta">Looked through ${ctx.project.counts?.sources ?? 0} sources and ${ctx.project.counts?.decisions ?? 0} decisions, on this Mac. Nothing was sent.</p>
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="web">Search the web</button>${ctx.ai.on('threads') ? `<button type="button" class="dk-btn dk-quiet" data-act="toask" data-ai-feature="threads">Ask this space ${kbd('⌘↵')}</button>` : ''}</p></div>`;
  const noProjectHTML = ctx => `<div class="oc-msg" role="status"><p><span data-heft="content">${esc(ctx.space?.name ?? '')}</span> has no Project.</p>
      <p class="oc-line" data-text="meta">${lanesWord(ctx)} work inside one Project. This Window stays in ${esc(ctx.space?.name ?? '')} · ${esc(DuntonKit.short(ctx.profile))}.</p>
      <p class="oc-btns"><button type="button" class="dk-btn dk-quiet" data-act="choose">Choose a Project</button></p></div>`;
  const engineFoot = ctx => `<p class="oc-foot" data-text="meta"><span>Search with ${esc(ctx.settings.explain('search.engine').text)}</span><button type="button" class="dk-link" data-act="engine" aria-label="Change search engine">Change</button></p>`;
  function emptyRows(ctx) {
    const d = ctx.data, p = ctx.project, out = [];
    if (!p) return out;
    if (p.id === 'halden') { const x = proposal(ctx); out.push({ kind: 'proposal', label: x.title, content: true, tag: 'waiting for you', action: 'Review', route: '16-knowledge' }); }
    const run = ctx.ai.on('runs') && d.runs.find(r => r.project === p.id);
    if (run) out.push({ kind: 'run', label: run.title, content: true, tag: 'Run result', meta: run.detail, metaContent: true, action: 'Open result', route: '17d-run-review' });
    const th = ctx.ai.on('threads') && d.threads.find(x => x.project === p.id);
    if (th) out.push({ kind: 'thread', label: th.title, content: true, tag: 'Chat', meta: th.last, metaContent: true, action: 'Open chat', route: '06-threads' });
    out.push({ kind: 'vault', label: 'Open the Project folder', meta: 'on this Mac', action: 'Open', route: '26-vault' });
    return out;
  }

  // ---- the controller: the address is the input; each variant draws ----
  // v: { draw(model), lanes?: true (E: a lane can be focused by hand), reverse?: () => bool (F: rows rise), key?(event) }
  function controller(ctx, v) {
    const m = { open: false, route: 'web', q: '', sel: 0, kind: null, dest: 0, off: new Set(), saved: null, down: false, lane: null, statusSet: false };
    // `v.front` (07/d): the AI front door, Dunton pages by name and the first-row hook. A space with no Project has no Project
    // route: ⌘K is the plain address box there.
    const plain = () => !!v.front && !ctx.project;
    const c = {
      m,
      model() {
        if (plain()) m.route = 'web';
        const p = m.route === 'project' ? parse(m.q, ctx) : { lane: 'go', body: m.q };
        const body = p.body.trim();
        const x = { p, body, web: web(ctx, m.q, { front: !!v.front }), project: ctx.project, problem: null };
        x.lane = m.saved ? 'receipt' : m.lane ?? (m.route === 'web' ? 'go' : p.lane);
        if (m.route === 'project' || m.saved) x.problem = !ctx.project ? 'noproject' : m.down ? 'down' : null;
        if (ctx.project && !x.problem && m.route === 'project') {
          x.found = body ? find(ctx, body) : null;
          x.change = body ? change(ctx, p, m.kind) : null;
          x.ask = body && ctx.ai.on('threads') ? ask(ctx, p) : null;
        }
        x.findRows = m.route !== 'project' || x.problem ? [] : x.found ? findRows(x.found, body) : emptyRows(ctx); // the web route never reads the Project
        // 07/d: Dunton pages by name after the Project's own rows, then the AI rows (founder D2). As you type, "Ask this
        // space" comes first, the web rows next, and the "For this space" rows (row.group) last (UX build 8 surface 3).
        x.extra = v.front && !x.problem ? [...(x.lane === 'find' ? commandRows(body) : []), ...aiRows(ctx, x.lane === 'go' ? m.q : body)] : [];
        const askRow = x.extra.find(r => r.kind === 'ai-ask'), rest = x.extra.filter(r => r !== askRow);
        x.rows = x.lane === 'go' ? [...(askRow ? [askRow] : []), ...x.web.rows, ...rest] : x.lane === 'find' ? [...x.findRows, ...x.extra] : [];
        return x;
      },
      draw() { v.draw(c.model()); },
      openWith(q, route, extra = {}) { Object.assign(m, { open: true, q, route, sel: 0, kind: null, dest: 0, off: new Set(), saved: null, lane: null }, extra); c.draw(); },
      close() { m.open = false; m.saved = null; c.draw(); ctx.shell.address.restoreText(); if (ctx.summoned) ctx.close(); },
      toProject(lane = null) { if (!ctx.project || plain()) return; m.route = 'project'; m.lane = lane; m.sel = 0; c.draw(); },
      setDown(on) { m.down = on; if (on || m.statusSet) ctx.shell.status({ runtimeProblem: on ? 'Runtime not answering' : null }); m.statusSet = on; },
      move(d) {
        const x = c.model();
        if (x.lane === 'change' && x.change) { const i = KINDS.findIndex(k => k.id === x.change.kind); m.kind = KINDS[(i + d + 3) % 3].id; return c.draw(); }
        if (x.lane === 'ask' && x.ask) { const n = dests(ctx, x.ask).length; m.dest = (m.dest + d + n) % n; return c.draw(); }
        const n = x.rows.length; if (!n) return;
        m.sel = (m.sel + (v.reverse?.() ? -d : d) + n) % n; c.draw();
      },
      save() {
        const x = c.model(); if (!x.change) return;
        if (x.change.kind === 'memory') { ctx.toast(`Sent to Review in ${ctx.project.name} · nothing accepted yet`, { undo: () => ctx.announce('The Memory proposal was withdrawn') }); return c.close(); }
        m.saved = { ...x.change }; m.q = ''; m.lane = null; ctx.shell.address.setText(''); c.draw(); ctx.announce(`Saved: ${x.change.title}`);
      },
      send() {
        const x = c.model(); if (!x.ask) return;
        const d = dests(ctx, x.ask)[Math.min(m.dest, dests(ctx, x.ask).length - 1)];
        const n = x.ask.sources.filter(s => !m.off.has(s.n)).length;
        c.close();
        if (d.title === 'New chat') return ctx.go('06-threads', { state: 'thread-in-the-project-rail', input: x.ask.question }); // the panel shows the question and its answer (I2)
        if (d.title === 'Continue') { const t = ctx.shell.tabs.list().find(tb => tb.title === x.ask.thread.title); if (t) ctx.shell.tabs.activate(t.id); }
        ctx.toast(`Sending your question and ${n} sources to ${d.lands}`, { undo: () => ctx.announce('Not sent') });
      },
      activate(i) {
        const x = c.model(), r = x.rows[i]; if (!r) return;
        if (r.kind === 'tab') {
          c.close();
          if (r.spaceId) { ctx.shell.spaces.activate(r.spaceId); const t = ctx.shell.tabs.list().find(tb => tb.url === r.url); if (t) ctx.shell.tabs.activate(t.id); }
          else ctx.shell.tabs.activate(r.tabId);
        } else if (r.kind === 'setting') { c.close(); ctx.openSettings({ setting: r.setting, scope: r.scope }); }
        else if (r.kind === 'setting-apply') { c.close(); ctx.settings.set(r.setting, r.value, { scope: r.applyScope, site: r.siteHost ?? undefined, toast: r.toast }); }
        else if (r.kind === 'url') { c.close(); ctx.shell.tabs.open({ title: r.label, url: r.label, site: null }); }
        else if (r.kind === 'search') c.webSearch();
        else if (r.kind === 'hook') { const q = m.q; c.close(); r.run?.(ctx, q); }
        else if (r.kind === 'command') { c.close(); r.command.run(ctx); }
        else if (r.kind === 'ai-ask') { m.q = r.input; m.dest = 0; m.off = new Set(); c.act('toask'); } // shows what would be sent; ↵ asks
        else if (r.kind === 'ai-sum') { c.close(); ctx.go('06-threads', { state: 'thread-in-the-project-rail', input: r.label }); } // the summary lands in the Chats panel
        else if (r.kind === 'ai-run') { c.close(); ctx.go('17d-run-review', { state: 'handoff', input: r.input }); } // the typed words go with it (R-ux2-P5-1)
        else if (r.template) { m.q = r.template; m.lane = null; m.route = 'project'; ctx.shell.address.setText(r.template); ctx.shell.address.input()?.focus(); c.draw(); }
        else { c.close(); ctx.go(r.route ?? '16-knowledge'); }
      },
      webSearch() {
        const q = (m.route === 'project' ? parse(m.q, ctx).body : m.q).trim(); if (!q) return;
        c.close(); ctx.shell.tabs.open({ title: `${q} · ${engine(ctx)}`, url: searchUrl(ctx, q), site: null });
      },
      review(how) {
        const undo = () => ctx.announce('Undone · the proposal waits in Review again');
        ctx.toast(how === 'accept' ? 'Accepted · the Onfido finding is marked out of date · rev 42' : how === 'reject' ? 'Rejected · the finding stays as it was' : 'Not now · the proposal waits in Review', { undo });
        c.close();
      },
      engineMenu(at) {
        const val = ctx.settings.get('search.engine');
        // The heading names where a pick lands before the pick (fix round 2): picks are stored for this Profile.
        const ex = ctx.settings.explain('search.engine'), here = DuntonKit.short(ctx.profile), mine = `${here} only`;
        const head = `Search engine · only in ${here}${ex.source && ex.text !== ex.label && ex.source !== mine ? ` · now ${ex.source}` : ''}`;
        const items = [{ heading: head }, ...ctx.settings.values('search.engine').map(o => ({ label: o.label, role: 'menuitemradio', checked: val === o.value, value: o.value, setting: 'search.engine' }))];
        ctx.openMenu(items, { at, label: 'Search engine', onPick: it => ctx.settings.set('search.engine', it.value, { toast: `Searches use ${ctx.settings.labelOf('search.engine', it.value)} in ${DuntonKit.short(ctx.profile)}` }) });
      },
      act(act, el) {
        const x = c.model();
        if (act === 'save') return c.save();
        if (act === 'send') return c.send();
        if (act === 'cancel') { m.lane = null; return c.draw(); }
        if (act === 'edit') { c.close(); return ctx.go('16-knowledge'); }
        if (act === 'web') return c.webSearch();
        if (act === 'toask') { m.route = 'project'; m.q = `ask ${x.body || m.q}`; m.lane = null; ctx.shell.address.setText(m.q); return c.draw(); }
        if (act === 'project') return c.toProject('find');
        if (['accept', 'reject', 'defer'].includes(act)) return c.review(act);
        if (act === 'retry') return ctx.toast('The Runtime is still not answering · checked at 15:20');
        if (act === 'choose') { c.close(); return ctx.summon('10-switcher'); }
        if (act === 'engine') return c.engineMenu(el);
        if (act === 'open-record') { c.close(); return ctx.go('16-knowledge'); }
        if (act === 'undo-save') { const s = m.saved; m.saved = null; m.q = PREFIX[s.kind] + s.body; m.route = 'project'; ctx.shell.address.setText(m.q); c.draw(); return ctx.announce('Undone · the record was removed · your draft is back'); }
      },
    };

    ctx.shell.address.on('input', e => {
      m.q = e.target.value; m.sel = 0; m.open = true; m.kind = null; m.saved = null; m.dest = 0; m.off = new Set();
      const lane = parse(m.q, ctx).lane;
      if ((lane === 'change' || lane === 'ask') && ctx.project) { m.route = 'project'; m.lane = null; } // a typed verb is an explicit choice
      c.draw();
    });
    ctx.shell.address.on('keydown', e => {
      if (v.key?.(e)) return;
      const x = c.model(), cmd = e.metaKey || e.ctrlKey;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); return c.move(e.key === 'ArrowDown' ? 1 : -1); }
      if (cmd && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!m.open) c.openWith(m.q, plain() ? 'web' : 'project'); else c.toProject(); return; }
      if (cmd && e.key.toLowerCase() === 'z' && m.saved) { e.preventDefault(); return c.act('undo-save'); }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) return c.webSearch();
        if (cmd && ctx.ai.on('threads')) return c.act('toask');
        if (x.lane === 'change' && x.change) return c.save();
        if (x.lane === 'ask' && x.ask) return c.send();
        if (x.lane === 'receipt') return c.act('open-record');
        return c.activate(m.sel);
      }
      if (e.key === 'Escape') { e.preventDefault(); c.close(); e.target.blur(); return; }
      if (e.altKey && e.code === 'KeyE' && x.rows[m.sel]?.kind === 'proposal' && x.lane === 'find') { e.preventDefault(); return c.act('edit'); }
      if (e.altKey && ['KeyA', 'KeyR', 'KeyD', 'KeyN'].includes(e.code) && x.rows[m.sel]?.kind === 'proposal' && x.lane === 'find') { e.preventDefault(); return c.review({ KeyA: 'accept', KeyR: 'reject', KeyD: 'defer', KeyN: 'defer' }[e.code]); }
      if (e.altKey && /^Digit[1-4]$/.test(e.code) && (x.change || x.ask)) { e.preventDefault(); const n = +e.code.slice(5); m.off.has(n) ? m.off.delete(n) : m.off.add(n); return c.draw(); }
    });
    ctx.root.addEventListener('click', e => {
      const opt = e.target.closest('[role=option]'); if (opt) { m.sel = +opt.dataset.i; return c.activate(m.sel); } // one click opens the row
      const k = e.target.closest('[data-kind]'); if (k) { m.kind = k.dataset.kind; return c.draw(); }
      const d = e.target.closest('[data-dest]'); if (d) { m.dest = +d.dataset.dest; return c.draw(); }
      const b = e.target.closest('[data-act]'); if (b) c.act(b.dataset.act, b);
    }, { signal: ctx.signal });
    ctx.root.addEventListener('mousedown', e => { if (e.target.closest('[role=option]')) e.preventDefault(); }, { signal: ctx.signal }); // focus stays in the address
    ctx.root.addEventListener('change', e => { const n = +e.target.dataset?.src; if (!n) return; m.off.has(n) ? m.off.delete(n) : m.off.add(n); c.draw(); }, { signal: ctx.signal });
    ctx.root.addEventListener('focusout', e => {
      if (!m.open || ctx.root.contains(e.relatedTarget) || e.relatedTarget === ctx.shell.address.input() || e.relatedTarget?.closest?.('[role=menu]')) return;
      if (e.relatedTarget) c.close();
    }, { signal: ctx.signal });
    ctx.shell.address.onMove(() => { if (m.open && m.q) ctx.shell.address.setText(m.q); c.draw(); });
    ctx.settings.on('search.engine', () => c.draw());
    return c;
  }

  // The states every Opus 07 port registers, with round-1 content (07-command/{d,e,f}-*.html).
  const STATES = [
    { id: 'rest', label: 'At rest · the address' }, { id: 'empty', label: 'Opened with ⌘K, nothing typed' }, { id: 'go', label: 'Typing an address · open in another space' },
    { id: 'find', label: 'Find · onfido' }, { id: 'proposal', label: 'Find · the proposal, reviewed in place' }, { id: 'change', label: 'Change · decide: go with Persona' }, { id: 'receipt', label: 'Saved · receipt' },
    { id: 'ask', label: 'Ask this space · what is sent', needsAI: 'answers' }, { id: 'none', label: 'Nothing found in the Project' }, { id: 'down', label: 'Runtime unavailable' },
    { id: 'noproject', label: 'No Project · General space' },
  ];
  const PRESET = { empty: ['', 'project'], go: ['github.com/tess', 'web'], find: ['onfido', 'project'], proposal: ['onfido', 'project', 1], change: ['decide: go with Persona', 'project'],
    ask: ['ask which vendor fits the EU residency rule?', 'project'], none: ['sla uptime', 'project'], down: ['onfido', 'project'], noproject: ['', 'project'] };
  // One setState for all three: presets from round 1; a summon from a focused address starts on the web route.
  function setState(ctx, c, s) {
    if (s === 'noproject') ctx.shell.spaces.activate('studio-general');
    else if (!ctx.summoned && s !== 'rest' && s !== 'go' && !ctx.project) ctx.shell.spaces.activate('studio-halden');
    c.setDown(s === 'down');
    if (s === 'rest') { c.m.open = false; c.m.saved = null; c.draw(); ctx.shell.address.restoreText(); return; }
    let [q, route, sel = 0] = PRESET[s] ?? ['', 'web'];
    const fromAddress = ctx.summoned && document.activeElement === ctx.shell.address.input();
    if (s === 'empty' && fromAddress) route = 'web';
    if (s === 'receipt') { c.openWith('', 'project'); c.m.saved = change(ctx, { kind: 'decision', body: 'go with Persona' }); c.draw(); ctx.shell.address.setText(''); return; }
    c.openWith(q, route, { sel }); // a space switch above reaches ctx after setState; update() redraws
    ctx.shell.address.setText(q);
    if (ctx.summoned && !fromAddress) ctx.shell.address.focus();
  }

  window.OpusCommand = { firstRow, searchUrl, commandRows, aiRows, toks, parse, find, findRows, web, change, ask, dests, rowHTML, groupHTML, diffHTML, changeHTML, receiptHTML, askHTML, downHTML, noneHTML, noProjectHTML, engineFoot, emptyRows, lanesWord, controller, setState, STATES, KINDS, PREFIX };
})();
