// Threads & Knowledge · D "Quiet rows, one About" (Opus). Views 06-threads, 16-knowledge, 18-domains, 19-provider-binding.
// Design: NOTES-opus.md. One mechanism for all four views: a quiet row (title + at most one plain line, only when something
// is not normal), one About sheet with the same four labels (From · Belongs to · Now · Used in), and an effect line above
// every write button that the toast repeats with Undo. No chips, badges, dots or counts in pills anywhere.
(() => {
  const { esc, icon, fav, buttons } = DuntonKit;
  let DATA = null; // ctx.data, set by every mount (views read fixtures only through ctx)
  const D = () => DATA;
  const C = s => `<span data-heft="content">${esc(s)}</span>`;
  const PROV = { claude: { name: 'Claude', host: 'claude.ai' }, chatgpt: { name: 'ChatGPT', host: 'chatgpt.com' } };
  const KIND = { decision: ['Decision', 'Decisions', 'check'], finding: ['Fact', 'Facts', 'book'], note: ['Note', 'Notes', 'ledger'],
    question: ['Question', 'Questions', 'info'], memory: ['Remembered', 'Remembered', 'pin'], proposal: ['Suggested change', 'Suggestions', 'tag'] };
  const pn = ctx => ctx.project?.name ?? 'this Project';
  const short = ctx => DuntonKit.short(ctx.profile);
  const ensureSpace = (ctx, id) => { if (ctx.shell.spaces.current() !== id) ctx.shell.spaces.activate(id); };

  // ── Items: every row in the cluster is one of these ──
  const threadLine = (t, m) => {
    const p = PROV[t.provider];
    if (t.state === 'sign-in') return `${p.name} asks you to sign in`;
    if (t.state === 'gone') return `Gone from ${p.host} · kept here`;
    if (t.state === 'streaming' && m.streaming) return 'Answering…';
    if (t.state === 'other-window') return 'Open in another window';
    if (t.unsent && m.restored) return 'Unsent text kept, not sent';
    return '';
  };
  // Threads that wait on a sign-in fold into one row per provider (OA13): "Sign in to Claude · 2 Threads waiting".
  const signInRows = items => { const by = new Map(); for (const i of items) { const p = i.t.provider; if (!by.has(p)) by.set(p, []); by.get(p).push(i); }
    return [...by].map(([p, its]) => ({ key: `signin-${p}`, type: 'signin', provider: p, title: `Sign in to ${PROV[p].name}`, mark: fav(p), markLabel: PROV[p].name, noAbout: true,
      line: `${its.length} Thread${its.length === 1 ? '' : 's'} waiting` })); };
  const threads = (ctx, m) => {
    const added = m.added ? D().bindings[0].conversations.filter(c => c.chosen).map(c => ({ key: c.id, type: 'thread', title: c.title, mark: fav('chatgpt'), markLabel: 'ChatGPT',
      line: '', t: { id: c.id, title: c.title, provider: 'chatgpt', last: '28 Oct', state: m.bindState === 'reference' ? 'reference' : 'live', fromBinding: true } })) : [];
    return [...added, ...D().threadsMany.map(t => ({ key: t.id, type: 'thread', t, title: t.title, mark: fav(t.provider), markLabel: PROV[t.provider].name, line: threadLine(t, m) }))];
  };
  function knowledge(ctx) {
    const st = new Map(D().knowledgeStates.map(k => [k.title, k]));
    const base = D().knowledge.map((k, i) => { const s = st.get(k.title); return { ...k, key: s?.id ?? `k-${i}`, state: s?.state ?? (k.kind === 'proposal' ? 'waiting' : 'accepted'), smeta: s?.meta, replacedBy: s?.replacedBy }; });
    const extra = D().knowledgeStates.filter(k => !base.some(b => b.title === k.title)).map(k => ({ ...k, key: k.id, smeta: k.meta }));
    return [...base, ...extra];
  }
  const kLine = k => ({ replaced: 'Replaced 27 Oct', expired: 'Expired 30 Sep', duplicate: 'Maybe a duplicate', stale: 'Changed since you kept it', conflict: 'Conflicts with MOB-91' })[k.state]
    ?? (k.state === 'waiting' ? 'Waiting for your review' : '');
  const kItem = k => ({ key: k.key, type: 'k', k, kind: k.kind, title: k.title, mark: icon(KIND[k.kind]?.[2] ?? 'info', 16), markLabel: KIND[k.kind]?.[0] ?? 'Item', line: kLine(k) });
  const dom = () => D().domains[0];
  const latest = r => r.versions[r.versions.length - 1];
  function sharedLine(r, m) {
    if (m.accessLost) return `No access since ${dom().accessLostAt}`;
    if (r.state === 'withdrawn') return 'Withdrawn by Design team';
    if (r.state === 'conflict' && m.showConflict) return 'Conflicts with this Project’s notes';
    const pin = m.pins[r.id];
    if (pin && latest(r).v > pin) return `Version ${latest(r).v} is out`;
    if (pin) return `Pinned at version ${pin}`;
    return `Design team · version ${latest(r).v}`;
  }
  const shared = m => dom().rules.map(r => ({ key: r.id, type: 'shared', r, kind: 'shared', title: r.title, mark: icon('book', 16), markLabel: 'Design team guide', line: sharedLine(r, m) }));
  const vaultItem = () => ({ key: 'vault', type: 'vault', kind: 'note', title: D().vaultEdit.file, mark: icon('ledger', 16), markLabel: 'File', line: 'Changed in your files' });
  const binding = () => D().bindings[0];
  const bindingItem = m => ({ key: 'binding', type: 'binding', title: `ChatGPT Project: ${binding().name}`, mark: fav('chatgpt'), markLabel: 'ChatGPT',
    line: { disconnected: 'Can’t reach ChatGPT since 15:40', gone: 'Gone from ChatGPT', reference: 'Link only, not a copy' }[m.bindState] ?? '' });
  const waitingKnowledge = (ctx, m) => {
    const ks = knowledge(ctx);
    const run = ctx.ai.on('runs') ? ks.filter(k => k.state === 'waiting').map(kItem) : [];
    const noticed = [...ks.filter(k => ['duplicate', 'stale', 'conflict'].includes(k.state)).map(kItem), vaultItem()];
    return { run, noticed, reviewed: ks.filter(k => k.state === 'rejected').map(kItem) };
  };

  // ── Building blocks ──
  const row = (it, m) => {
    const ch = m.chosen.has(it.key);
    return `<li class="tk-li${ch ? ' is-chosen' : ''}"><button type="button" class="tk-row" data-open="${esc(it.key)}" tabindex="-1"${m.choosing ? ` aria-pressed="${ch}"` : ''}>
      ${m.choosing ? `<span class="tk-check" aria-hidden="true">${ch ? icon('check', 14) : ''}</span>` : ''}<span class="tk-mark"${it.markLabel ? ` title="${esc(it.markLabel)}"` : ''}>${it.mark}</span>
      <span class="tk-txt"><span class="tk-title" data-heft="content">${esc(it.title)}</span>${it.line ? `<span class="tk-line" data-about="${esc(it.key)}">${esc(it.line)}</span>` : ''}</span></button>
      ${it.noAbout ? '' : `<button type="button" class="tk-about" data-about="${esc(it.key)}" tabindex="-1" aria-label="About ${esc(it.title)}">About</button>`}</li>`;
  };
  const list = (items, m, label) => `<ul class="tk-list" aria-label="${esc(label)}">${items.map(it => row(it, m)).join('')}</ul>`;
  // Several groups in ONE list (headings are presentation rows): one control set, not one per group.
  const glist = (gs, m, label) => `<ul class="tk-list" aria-label="${esc(label)}">${gs.map(([h, items, tail]) => `<li class="tk-gl" role="presentation"><h3 class="tk-g">${esc(h)}</h3></li>${items.map(it => row(it, m)).join("")}${tail ? `<li class="tk-gl" role="presentation">${tail}</li>` : ""}`).join("")}</ul>`;
  const more = (label, act, extra = '') => `<button type="button" class="tk-more" data-act="${act}"${extra}>${esc(label)} ${icon('right', 14)}</button>`;
  const spec = b => (b ? { label: b.label, act: b.act, attr: b.p ? `data-p="${esc(b.p)}"` : '' } : undefined);
  // The first button is the main action unless it says primary: false; the second is the text secondary.
  const pairOf = (list = [], more = false) => {
    const main = list.find(b => b.primary !== false) ?? null, rest = list.filter(b => b !== main);
    return buttons({ primary: spec(main), secondary: spec(rest[0]), extra: [...rest.slice(1).map(spec), ...(more ? [{ label: 'More…', act: 'about-more', attr: 'aria-haspopup="menu"' }] : [])] });
  };
  // The About sheet: the same four labels everywhere; state labels (Change, What's kept, How sure, This / Other) only in their state.
  function sheet(a, { page = false } = {}) {
    const facts = a.facts.filter(f => f && f[1]).map(([k, v]) => `<div class="tk-fact"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('');
    const btns = a.buttons?.length || a.more?.length ? pairOf(a.buttons, !!a.more?.length) : '';
    return `<section class="tk-sheet${page ? ' tk-sheet-page' : ''}" aria-labelledby="tk-h-${esc(a.id)}">
      ${page ? '' : `<button type="button" class="dk-btn dk-quiet tk-back" data-act="back">${icon('back', 14)} Back</button>`}
      ${a.step ? `<p class="tk-step" data-text="meta">${esc(a.step)}</p>` : ''}
      <h2 id="tk-h-${esc(a.id)}" tabindex="-1" class="tk-ah">${a.titleHTML ?? C(a.title)}</h2>${a.kind ? `<p class="tk-kind">${a.kind}</p>` : ''}
      ${a.body ?? ''}${facts ? `<dl class="tk-facts">${facts}</dl>` : ''}${a.after ?? ''}
      ${a.effect ? `<p class="tk-effect">${a.effect}</p>` : ''}${btns}</section>`;
  }

  // ── About specs per item type ──
  function threadAbout(ctx, t, m) {
    const p = PROV[t.provider];
    const now = { live: 'You can continue it here.', streaming: 'Claude is answering. It shows in the tab when done.', reference: 'Dunton can’t continue this one. It opens as a normal page.',
      'sign-in': `${p.host} asked you to sign in. Dunton doesn’t look at your accounts.`, gone: `Gone from ${p.host}. Dunton kept its title, address and dates; the messages were never copied here.`,
      'other-window': 'Open in another window of this space.' }[t.state] ?? '';
    const unsent = t.unsent && m.restored;
    return { id: t.id, title: t.title, kind: `A Thread in ${C(pn(ctx))}${t.state === 'reference' ? ' that Dunton can only link to' : ''}.`,
      facts: [['From', `${esc(p.host)} · ${t.fromBinding ? `from ${C(binding().name)}` : esc(t.last)}`], ['Belongs to', C(pn(ctx))],
        ['Now', unsent ? 'Reopened. Your unsent text was kept and not sent.' : now], ['Used in', `${C(ctx.space.name)} space · ${esc(short(ctx))} Profile`]],
      effect: t.state === 'gone' ? 'Archiving hides it from Threads. It stays under Archived.' : '',
      buttons: unsent ? [{ label: 'Copy text', act: 'copy-text' }, { label: 'Open', act: 'open-thread', p: t.id, primary: false }]
        : t.state === 'reference' ? [{ label: `Open on ${p.host}`, act: 'open-ref', p: t.id }]
        : t.state === 'sign-in' ? [{ label: `Sign in on ${p.host}`, act: 'sign-in', p: t.id }, { label: 'Try again', act: 'retry', primary: false }]
        : t.state === 'gone' ? [{ label: 'Archive this Thread', act: 'archive', p: t.id }]
        : t.state === 'other-window' ? [{ label: 'Show that window', act: 'other-window', p: t.id }] : [{ label: 'Open', act: 'open-thread', p: t.id }],
      more: [{ label: 'Copy link', act: 'copy' }, { label: 'Open in another space…', act: 'other-space' }, ...threadsOff(ctx)] };
  }
  const threadsHead = ctx => ({ heading: `Threads: ${ctx.settings.explain('ai.feature.threads').text}` });
  const threadsOff = ctx => [{ ...threadsHead(ctx) }, { label: 'Turn off Threads in this Project', act: 'off-project', setting: 'ai.feature.threads' },
    { label: `Turn off Threads for all of ${short(ctx)}`, act: 'off-profile', setting: 'ai.feature.threads' }];
  function kAbout(ctx, k, m) {
    const kind = KIND[k.kind]?.[0] ?? 'Item';
    const runs = ctx.ai.on('runs'), thr = ctx.ai.on('threads');
    const from = String(k.meta ?? '').replace(/ · from Thread .*/, thr ? '$&' : '');
    const base = { id: k.key, title: k.title, kind: `${/^[AEIOU]/.test(kind) ? 'An' : 'A'} ${esc(kind.toLowerCase())} in ${C(pn(ctx))}.`, facts: [['From', C(from)], ['Belongs to', C(pn(ctx))]] };
    if (k.state === 'waiting') return { ...base, kind: 'A suggested change, waiting for you.', facts: [['From', `Run ${C(D().runs[0].title)} · read onfido.com/pricing at 15:08`], ['Now', 'Waiting. Not part of the Project until you accept.'],
      ['How sure', 'The Run rated it 7 of 10. That is the Run’s guess, not a check.']],
      effect: 'Accepting marks “Onfido requires a 12-month minimum contract” out of date and links it to the new pricing page. It stays readable.',
      buttons: [{ label: 'Accept', act: 'accept', p: k.key }, { label: 'Reject', act: 'reject', p: k.key, primary: false }], more: [{ label: "Edit, then accept", act: "edit" }, { label: "Decide later", act: "later" }, { label: "Open the Run’s receipt", act: "receipt" }] };
    if (k.state === 'duplicate') { const other = D().knowledge.find(x => x.title === k.title && x.kind === 'finding');
      return { ...base, facts: [['This', `${C(k.title)} · note`], ['Looks the same as', C(other?.meta ?? k.smeta)], ['Now', 'Not merged. Both stay until you choose.']],
        effect: 'Keeping one moves its links to the other. Neither is deleted.', buttons: [{ label: 'Keep both', act: 'keep-both' }, { label: 'Keep the newer one', act: 'keep-newer', primary: false }], more: [{ label: 'Mark as related', act: 'related' }] }; }
    if (k.state === 'stale') return { ...base, facts: [...base.facts, ['Now', C(k.smeta)]], effect: 'Keeping the new version updates this fact. The old wording stays in its history.',
      buttons: [{ label: 'Keep the new version', act: 'keep-new' }, { label: 'Keep as it was', act: 'keep-old', primary: false }] };
    if (k.state === 'conflict') return { ...base, facts: [['This', `${C(k.title)} · decision`], ['Other', 'MOB-91 says seven years'], ['Now', 'Both stand until you choose. Nothing was changed.']],
      buttons: [{ label: 'Open both', act: 'open-both' }], more: [{ label: 'Mark as resolved', act: 'resolved' }] };
    const now = { accepted: k.meta?.startsWith('Accepted') ? C(k.meta.replace(/ · from Thread .*/, '')) : 'Kept in this Project', replaced: `${C(k.smeta)}`, expired: C(k.smeta), rejected: C(k.smeta) }[k.state];
    const repl = k.replacedBy ? knowledge(ctx).find(x => x.key === k.replacedBy) : null;
    return { ...base, facts: [...base.facts, ['Now', now], ['Used in', runs && k.kind === 'decision' ? '2 Run receipts' : '']],
      after: repl ? `<p class="tk-p">Replaced by <button type="button" class="dk-link" data-about="${esc(repl.key)}">${C(repl.title)}</button></p>` : '',
      buttons: k.state === 'rejected' ? [{ label: 'Restore', act: 'restore' }] : [], more: [] };
  }
  function sharedAbout(ctx, r, m) {
    const v = latest(r), pin = m.pins[r.id];
    if (m.accessLost) return { id: r.id, title: r.title, kind: 'A guide shared by Design team. Not part of this Project.',
      facts: [['From', `Version ${pin ?? v.v}`], ['Belongs to', 'Design team (Tessellate)'], ['Now', `You no longer have access to Design team (since ${esc(dom().accessLostAt)}), so Dunton doesn’t show its contents. Your pin and past receipts keep the reference.`]],
      buttons: [{ label: 'Ask for access', act: 'ask-access' }] };
    if (m.correcting) return { id: r.id, title: `Suggest a correction to ${r.title}`, titleHTML: `Suggest a correction to ${C(r.title)}`,
      facts: [['From', `Version ${v.v} · Design team`], ['Change', '“Say check your ID, not verify your identity”']],
      effect: 'You can’t change Design team’s guide from here. This saves a suggestion in this Project. Design team sees it only when you send it.',
      buttons: [{ label: 'Save suggestion', act: 'save-suggestion' }, { label: 'Cancel', act: 'back', primary: false }] };
    const now = r.state === 'withdrawn' ? 'Design team withdrew this. New work can’t use it. Your pin keeps the reference for past receipts. Your own copy stays.'
      : r.state === 'conflict' && m.showConflict ? `Version ${v.v} (${esc(v.by)}, ${esc(v.at)}) disagrees with what this Project kept in ${C('Error copy for slow networks')}. Your Project’s notes stand; shared guides never override them.`
      : pin && v.v > pin ? `Pinned at version ${pin}. Version ${v.v} came out ${esc(v.at)}.` : pin ? `Pinned at version ${pin} in this Project.`
      : 'Available. Internal: may be kept in Tessellate Projects, not exported.';
    const update = pin && v.v > pin && r.state === 'current';
    return { id: r.id, title: r.title, kind: 'A guide shared by Design team. Not part of this Project.',
      facts: [['From', `Published by ${C(v.by)}, ${esc(v.at)} · version ${v.v}`], ['Belongs to', 'Design team (Tessellate)'], ['Now', now], ['Used in', pin ? `Pinned at version ${pin}` : 'Not pinned here']],
      effect: update ? `New work sees the version you pick. Past receipts keep version ${pin}.` : r.state === 'withdrawn' ? '' : `Pinning keeps version ${v.v} for this Project. Newer versions wait for you.`,
      buttons: r.state === 'withdrawn' ? [{ label: 'Remove pin', act: 'unpin', p: r.id }] : update ? [{ label: `Update to version ${v.v}`, act: 'pin', p: r.id }, { label: `Stay on version ${pin}`, act: 'back', primary: false }]
        : pin ? [{ label: 'Keep a copy here', act: 'keep-copy', p: r.id }] : [{ label: `Pin version ${v.v}`, act: 'pin', p: r.id }, { label: 'Keep a copy here', act: 'keep-copy', p: r.id, primary: false }],
      more: [...(ctx.ai.on('runs') ? [{ label: 'Use in a Run…', act: 'choose-one', p: r.id }] : []), { label: 'Suggest a correction…', act: 'correct', p: r.id }, { label: 'Where it came from', act: 'lineage' }] };
  }
  function vaultAbout(ctx) {
    const v = D().vaultEdit;
    return { id: 'vault', title: v.file, kind: 'A change you made in your files, waiting for you.', facts: [['From', `${C(v.file)} · edited ${esc(v.at)}`], ['Belongs to', C(pn(ctx))], ['Change', `${C(v.before)} → ${C(v.after)}`]],
      effect: 'Accepting updates the decision here. The old wording stays in its history.', buttons: [{ label: 'Accept change', act: 'accept-vault' }, { label: 'Keep the Dunton version', act: 'back', primary: false }] };
  }
  function bindingAbout(ctx, m) {
    const b = binding(), s = m.bindState;
    const now = { bound: 'Last brought in 28 Oct 15:20. Updates only when you press Refresh.', reference: 'Link only. Dunton can’t read this ChatGPT Project, so it keeps links to it and to the 3 conversations you pasted.',
      disconnected: 'ChatGPT said the connection expired at 15:40. Last brought in 28 Oct 15:20. Your 3 Threads and what you added stay here.',
      gone: 'ChatGPT says this Project no longer exists (28 Oct). Everything you added stays here.' }[s] ?? '';
    return { id: 'binding', title: `ChatGPT Project: ${b.name}`, titleHTML: `ChatGPT Project: ${C(b.name)}`, kind: 'A connection to a ChatGPT Project. Dunton keeps links and what you added.',
      facts: [['From', 'chatgpt.com/g/g-p-68…/project · connected 28 Oct'], ['Belongs to', C(pn(ctx))], ['Now', now], ['Used in', `3 Threads; instructions and ${b.files.length} files linked`]],
      effect: s === 'bound' ? `Refresh reads the list in ${C(b.name)} once. Nothing is added until you choose.` : s === 'gone' ? 'Archiving stops Refresh. Your Threads stay.' : s === 'disconnected' ? 'Your Threads stay whatever you choose.' : '',
      buttons: s === 'bound' ? [{ label: 'Refresh', act: 'refresh' }] : s === 'disconnected' ? [{ label: 'Reconnect ChatGPT', act: 'reconnect' }, { label: 'Try again', act: 'retry', primary: false }]
        : s === 'gone' ? [{ label: 'Archive the connection', act: 'archive-binding' }] : [{ label: 'Open on chatgpt.com', act: 'open-binding' }],
      more: [{ label: 'Pause', act: 'pause' }, { label: 'Change its address…', act: 'change-address' }, { label: 'Unlink…', act: 'unlink' }] };
  }

  // ── Panel bodies ──
  function header(ctx, tab) {
    // One header in every view that shows the panel (06, 16, 18, 19): the same tab row; with Threads off it holds Knowledge alone.
    const ids = ctx.ai.on('threads') ? [['threads', 'Threads'], ['knowledge', 'Knowledge']] : [['knowledge', 'Knowledge']];
    const tabs = `<div class="tk-tabs" role="tablist" aria-label="Project panel">${ids.map(([id, l]) =>
      `<button type="button" role="tab" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" data-tab="${id}"${id === 'threads' ? ' data-ai-feature="threads"' : ''}>${l}</button>`).join('')}</div>`;
    // ··· holds this list's own verbs; ✕ closes the panel (FD9; Escape closes it too, through the frame).
    return `<header class="tk-head">${tabs}<button type="button" class="dk-iconbtn" data-act="menu" aria-label="More for ${tab === 'threads' ? 'Threads' : 'Knowledge'}" aria-haspopup="menu">${icon('more')}</button>${DuntonKit.closeButton('Project panel')}</header>`;
  }
  // "Ask about this page" from ⌘K lands here, beside the page: the person's question first, then the answer as it comes.
  // The question rides in the link (router part `input`); with Answers off the Threads tab, and this with it, is gone.
  // Truth (opus-control 3.3): the prototype has no model. It answers only on a page whose words DuntonData holds (keyed
  // by the tab's site), and says so; on any other page it says plainly that the real browser answers here. While it
  // answers there is a Stop; after it answers there is a reply box.
  const PAGE_SAYS = { persona: d => d.vault.bodies['Halden/findings/persona-pricing.md'], linear: d => d.vault.bodies['Halden/decisions/passkeys.md'] };
  const pageSays = site => PAGE_SAYS[site]?.(D()) ?? null;
  const replyBox = () => `<form class="tk-reply"><label class="tk-search"><span class="sr-only">Reply to Claude</span><input type="text" class="tk-q tk-reply-in" placeholder="Reply to Claude"></label>
      <button type="submit" class="dk-btn">Send</button></form>`;
  function askedState(ctx, a) {
    if (a.phase === 'answering') return `<p class="tk-p" role="status">Claude is answering from this page’s text.</p><p class="tk-keep"><button type="button" class="dk-btn" data-act="ask-stop">Stop</button></p>`;
    if (a.phase === 'stopped') return `<p class="tk-p" role="status">You stopped it. No answer was kept.</p><p class="tk-keep"><button type="button" class="dk-btn" data-act="ask-again">Ask again</button></p>`;
    if (!a.answer) return `<p class="tk-p" role="status">This prototype can’t answer about this page, so nothing was sent. In the real browser, Claude answers here from the page’s text and keeps it as a Thread in ${C(pn(ctx))}.</p>`;
    const replies = a.replies.map(r => `<p class="tk-g">You</p><p class="tk-p">${esc(r)}</p><p class="tk-p tk-muted">This prototype answers only the first question. In the real browser, Claude answers here.</p>`).join('');
    return `<p class="tk-g">Claude</p><p class="tk-p">${C(a.answer)}</p>
      <p class="tk-p tk-muted">A sample answer: this prototype shows what this page says. Kept as a Thread in ${C(pn(ctx))}.</p>${replies}${replyBox()}`;
  }
  const askedBlock = (ctx, a) => `<section class="tk-asked" aria-labelledby="tk-asked-h" data-ai-feature="threads"><p class="tk-g">You asked about ${C(a.page)}</p>
      <h2 class="tk-ah" id="tk-asked-h" tabindex="-1">${C(a.question)}</h2><div class="tk-asked-now">${askedState(ctx, a)}</div></section>`;
  function threadsBody(ctx, m) {
    const all = threads(ctx, m);
    if (m.asked && m.mode === 'list' && !m.query) return `${askedBlock(ctx, m.asked)}<h3 class="tk-g">Recent</h3>${list(all.filter(i => i.t.state !== 'sign-in').slice(0, 3), m, 'Threads')}${more(`All ${all.length} Threads`, 'all')}`;
    if (m.mode === 'waiting') return `${backBtn()}<h2 class="tk-ah" tabindex="-1">Waiting for you</h2>${list(signInRows(all.filter(i => i.t.state === 'sign-in')), m, 'Waiting for you')}`;
    const q = m.query.trim().toLowerCase();
    const wait = all.filter(i => i.t.state === 'sign-in'), rest = all.filter(i => i.t.state !== 'sign-in');
    const grouped = !q && m.mode !== 'all' && wait.length; // "Waiting for you · N" heads exactly its N rows; the rest are Recent
    const shown = q ? all.filter(i => i.title.toLowerCase().includes(q)) : m.mode === 'all' ? all : all.slice(0, 5);
    const conn = ctx.ai.on('provider') && m.mode !== 'all' && !q ? `<h3 class="tk-g">Connected</h3>${list([bindingItem(m)], m, 'Connected')}` : '';
    return `${search(`Search ${D().threadsMany.length + (m.added ? 3 : 0)} Threads`, m)}
      ${m.mode === 'all' ? `${backBtn()}<h2 class="tk-ah" tabindex="-1">All ${all.length} Threads</h2>` : ''}
      <div class="tk-results">${grouped ? glist([['Waiting for you', signInRows(wait)], ['Recent', rest.slice(0, Math.max(3, 5 - signInRows(wait).length))]], m, 'Threads') : shown.length ? list(shown, m, 'Threads') : `<p class="tk-p">No Thread matches “${esc(m.query)}”.</p>`}</div>
      ${!q && m.mode !== 'all' ? more(`All ${all.length} Threads`, 'all') : ''}${conn}`;
  }
  const search = (ph, m) => `<div class="tk-search"><input type="search" class="tk-q" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(m.query)}" aria-description="Searches on this Mac only"></div>`;
  const backBtn = () => `<button type="button" class="dk-btn dk-quiet tk-back" data-act="back">${icon('back', 14)} Back</button>`;
  function scopeLine(ctx, m) {
    if (m.noDomains) return '';
    const label = { project: 'This Project', team: 'Design team', org: 'Tessellate', all: 'All available' }[m.scope];
    return `<p class="tk-scope">In: <button type="button" class="dk-btn dk-quiet" data-act="scope" aria-haspopup="menu" aria-label="Search in: ${label}. Change">${label} ${icon('chevron', 14)}</button></p>`;
  }
  function keepButton(ctx, m) {
    const tab = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId());
    if (!tab || !ctx.project || tab.view || /claude|chatgpt/.test(tab.site ?? '')) return '';
    const kept = m.kept.has(tab.title) ? 'Kept just now' : tab.title === 'Pricing · Persona' ? 'Kept 24 Oct' : '';
    return `<p class="tk-keep"><button type="button" class="dk-btn" data-act="${kept ? 'kept' : 'keep'}">${kept ? `${icon('check', 14)} ${kept}` : 'Keep this page'}</button></p>`;
  }
  function knowledgeBody(ctx, m) {
    if (!ctx.project) return `<div class="tk-empty"><p class="tk-p">Knowledge belongs to a Project. The ${C(ctx.space.name)} space has none.</p><button type="button" class="dk-btn dk-primary" data-act="choose-project">Choose a Project</button></div>`;
    const w = waitingKnowledge(ctx, m);
    const ks = knowledge(ctx).filter(k => k.state !== 'rejected' && k.state !== 'waiting');
    if (m.mode === 'waiting') return `${backBtn()}<h2 class="tk-ah" tabindex="-1">Waiting for you</h2>
      ${w.run.length ? `<p class="tk-p tk-muted" data-ai-feature="runs">Nothing here joins the Project until you accept it.</p>` : ""}
      ${list([...w.run, ...w.noticed], m, "Waiting for you")}${more(`Reviewed · ${w.reviewed.length}`, "reviewed")}`;
    if (m.mode === 'reviewed') return `${backBtn()}<h2 class="tk-ah" tabindex="-1">Reviewed</h2>${list(w.reviewed, m, 'Reviewed')}`;
    if (m.mode === 'all') return `${backBtn()}<h2 class="tk-ah" tabindex="-1">Everything kept</h2>${groups(ks.map(kItem), m, 2)}`;
    const q = m.query.trim().toLowerCase();
    let body;
    if (q) {
      const own = ks.map(kItem).filter(i => i.title.toLowerCase().includes(q));
      const sh = m.noDomains ? [] : shared(m).filter(i => i.title.toLowerCase().includes(q));
      const inScope = m.scope === 'project' ? own : m.scope === 'team' || m.scope === 'all' ? [...(m.scope === 'all' ? own : []), ...sh] : [];
      const outside = m.scope === 'project' ? sh.length : 0;
      body = inScope.length ? groups(inScope, m, 3) : `<p class="tk-p">Nothing in ${C(m.scope === 'project' ? pn(ctx) : m.scope === 'org' ? 'Tessellate' : 'Design team')} matches “${esc(m.query)}”.${m.noDomains ? ' Team and company libraries aren’t set up for this Project.' : ''}</p>`;
      if (outside) body += more(`${outside} more in Design team`, 'scope-team');
    } else {
      const waitRows = m.choosing ? [] : [...w.run, ...w.noticed], waitKeys = new Set(waitRows.map(i => i.key));
      const recent = ks.filter(k => !['replaced', 'expired'].includes(k.state) && !waitKeys.has(k.key)).sort((a, b) => (a.key === 'ks-3' ? -1 : b.key === 'ks-3' ? 1 : 0)).map(kItem);
      const blended = m.scope !== 'project' && !m.noDomains;
      // "Waiting for you · N" heads exactly its N rows and stands alone: "Everything kept · N" below is the way to the rest.
      // At most three waiting rows here; the rest are one click away (the panel is the page's short form).
      const head = waitRows.length ? [['Waiting for you', waitRows.slice(0, 3), waitRows.length > 3 ? more(`${waitRows.length - 3} more waiting`, 'waiting') : '']] : [];
      body = blended ? glist([...head, ['Kept', recent.slice(0, 2)], ['From Design team', shared(m)]], m, 'Knowledge')
        : head.length ? glist(head, m, 'Knowledge')
        : list(recent.slice(0, 5), m, 'Recent');
      if (!blended && !m.choosing) body += more(`Everything kept · ${ks.length}`, "all");
    }
    return `${m.choosing ? "" : search("Search Knowledge", m) + scopeLine(ctx, m)}${!q && !m.choosing ? keepButton(ctx, m) : ""}<div class="tk-results">${body}</div>`;
  }
  function groups(items, m, cap) {
    const by = new Map();
    for (const it of items) { const g = it.type === 'shared' ? 'Design team' : KIND[it.kind]?.[1] ?? 'Other'; if (!by.has(g)) by.set(g, []); by.get(g).push(it); }
    return glist([...by].map(([g, its]) => { const open = m.expand.has(g) ? its : its.slice(0, cap); return [g, open, its.length > open.length ? more(`${its.length - open.length} more ${g.toLowerCase()}`, 'expand', ` data-p="${esc(g)}"`) : ""]; }), m, "Results");
  }
  function bar(ctx, m) {
    if (!m.chosen.size) return '';
    const sharedChosen = [...m.chosen].some(k => k.startsWith('dr-'));
    const runs = ctx.ai.on('runs') && !m.exportFirst;
    const effect = runs ? (sharedChosen ? `The Run sees version ${latest(dom().rules[0]).v} only.` : "You see what the Run gets first.")
      : sharedChosen ? 'Design team items go out as a link only, not a copy.' : 'You see what is sent first.';
    return `<div class="tk-bar" role="region" aria-label="Chosen items"><p class="tk-effect">${effect}</p><div class="tk-bar-row"><span>${m.chosen.size} chosen</span>
      <button type="button" class="dk-btn dk-quiet" data-act="bar-more" aria-haspopup="menu">More ${icon('chevron', 14)}</button><button type="button" class="dk-btn dk-quiet" data-act="clear">Clear</button>
      <button type="button" class="dk-btn dk-primary" data-act="${runs ? 'use-in-run' : 'export'}"${runs ? ' data-ai-feature="runs"' : ''}>${runs ? 'Use in a Run' : 'Export…'}</button></div></div>`; // the primary last (founder, 21:45)
  }

  // ── 19 sheets ──
  function bindSheet(ctx, m) {
    const b = binding();
    const n = b.conversations.filter(c => m.conv.has(c.id)).length;
    if (m.sheet === 'start') return sheet({ id: 'start', title: 'Connect a ChatGPT or Claude Project',
      body: `<p class="tk-p">Their Project stays on chatgpt.com. Connecting adds the conversations you choose to a Dunton Project as Threads. Nothing is copied until you choose.</p>
        <fieldset class="tk-radios"><legend class="tk-g">How?</legend>${[['link', 'Paste its link'], ['account', 'Choose from ChatGPT'], ['file', 'Use an export file']].map(([v, l]) =>
          `<label><input type="radio" name="tk-how" value="${v}"${m.how === v ? ' checked' : ''}> ${l}${v === 'account' ? ' <span class="tk-muted">· uses the ChatGPT sign-in in ' + esc(short(ctx)) + '</span>' : ''}</label>`).join('')}</fieldset>
        ${m.how === 'link' ? '<p class="tk-search"><input type="url" class="tk-q" aria-label="Link to the ChatGPT Project" placeholder="https://chatgpt.com/g/…"></p>' : ''}`,
      facts: [], buttons: [{ label: 'Next', act: 'to-dest' }] });
    if (m.sheet === 'dest') return sheet({ id: 'dest', step: '1 of 3', title: `ChatGPT Project: ${b.name}`, titleHTML: `ChatGPT Project: ${C(b.name)}`,
      body: `<p class="tk-p">${b.conversations.length} conversations · instructions · ${b.files.length} files</p><h3 class="tk-g">Where should it go?</h3>
        <div class="tk-choice" data-choice-set><button type="button" class="dk-btn" data-act="to-choose">Add to ${C(pn(ctx))}</button><button type="button" class="dk-btn" data-act="to-choose">Make a new Project from it</button></div>
        <p class="tk-p tk-muted">Choosing doesn’t save anything yet.</p>`, facts: [] });
    if (m.sheet === 'choose') {
      const all = b.conversations.map(c => ({ c, line: c.unavailable ? 'ChatGPT didn’t return this one' : c.alreadyIn ? `Already in ${D().projects.find(p => p.id === c.alreadyIn)?.name}` : '' }));
      const shown = m.showAll ? all : all.slice(0, 5);
      const box = ({ c, line }) => `<li><label class="tk-box${c.unavailable ? ' is-off' : ''}"><input type="checkbox" data-conv="${esc(c.id)}"${m.conv.has(c.id) ? ' checked' : ''}${c.unavailable ? ' disabled' : ''}>
        <span class="tk-txt"><span class="tk-title" data-heft="content">${esc(c.title)}</span>${line ? `<span class="tk-line">${esc(line)}</span>` : ''}</span></label></li>`;
      return sheet({ id: 'choose', step: '2 of 3', title: 'Which conversations?',
        body: `<ul class="tk-list tk-boxes" aria-label="Conversations">${shown.map(box).join('')}</ul>${m.showAll ? '' : more(`Show all ${all.length}`, 'show-all')}
          ${[...m.conv].some(id => b.conversations.find(c => c.id === id)?.alreadyIn) ? '<p class="tk-p tk-muted">It stays in Q4 pricing page too.</p>' : ''}<p class="tk-p tk-muted">Only the ones you choose are read.</p>`,
        facts: [], buttons: [{ label: `Next: ${n} chosen`, act: 'to-preview' }] });
    }
    if (m.sheet === 'preview') {
      const pick = (k, v) => `<button type="button" class="dk-btn dk-quiet" data-act="scope-item" data-p="${k}" aria-haspopup="menu" aria-label="${k === 'instructions' ? 'Instructions' : 'Files'}: ${esc(v)}. Change">${esc(v)} ${icon('chevron', 14)}</button>`;
      return sheet({ id: 'preview', step: '3 of 3', title: `What comes into ${pn(ctx)}`, titleHTML: `What comes into ${C(pn(ctx))}`,
        facts: [['Conversations', `${n} chosen · <button type="button" class="dk-link" data-act="to-choose">Change</button><br>${b.conversations.filter(c => m.conv.has(c.id)).map(c => C(c.title)).join(' · ')}`],
          ['Instructions', pick('instructions', m.items.instructions)], [`Files (${b.files.length})`, pick('files', m.items.files)], ['How it updates', 'Only when you press Refresh. One way: ChatGPT to Dunton.']],
        effect: `Dunton reads these ${n} conversations from your ChatGPT connection once, now. Nothing opens, nothing changes on ChatGPT, and the other ${b.conversations.length - n} aren’t read.`,
        buttons: [{ label: `Connect and add ${n} Threads`, act: 'connect' }, { label: 'Cancel', act: 'cancel-bind', primary: false }] });
    }
    if (m.sheet === 'existing') return sheet({ id: 'existing', title: `ChatGPT Project: ${b.name}`, titleHTML: `ChatGPT Project: ${C(b.name)}`,
      body: `<p class="tk-p">This ChatGPT Project is already connected to ${C(pn(ctx))}.</p>`, facts: [],
      effect: 'A separate copy makes a second set of Threads. The first stays as it is.', buttons: [{ label: 'Show it', act: 'show-binding' }, { label: 'Connect a separate copy…', act: 'to-choose', primary: false }] });
    if (m.sheet === 'refresh') {
      const rows = [['New: Selfie retry wording', 'r1'], ['New: Vendor call notes', 'r2'], ['Use the new name “EU data residency options”', 'r3']];
      return sheet({ id: 'refresh', title: 'Since 28 Oct 15:20 on ChatGPT',
        body: `<ul class="tk-list tk-boxes" aria-label="Changes on ChatGPT">${rows.map(([l, id]) => `<li><label class="tk-box"><input type="checkbox" data-refresh="${id}"${m.refresh.has(id) ? ' checked' : ''}><span class="tk-title">${esc(l)}</span></label></li>`).join('')}</ul>`,
        facts: [], effect: 'Dunton adds only what you check. Nothing here is removed unless you check it.', buttons: [{ label: 'Add what’s checked', act: 'add-checked' }] });
    }
    return '';
  }

  // ── The panel view: one mount for every view of the cluster ──
  const SPECS = {
    '06-threads': { tab: 'threads', feature: 'threads' },
    '16-knowledge': { tab: 'knowledge' },
    '18-domains': { tab: 'knowledge' },
    '19-provider-binding': { tab: 'threads', feature: 'provider' },
  };
  function init(view, s) {
    const m = { mode: 'list', about: null, sheet: null, query: '', scope: 'project', chosen: new Set(), choosing: false, expand: new Set(), kept: new Set(),
      pins: { 'dr-1': 3 }, noDomains: view === '16-knowledge', accessLost: false, showConflict: false, streaming: false, restored: false, added: false, bindState: 'bound',
      conv: new Set(binding().conversations.filter(c => c.chosen).map(c => c.id)), items: { instructions: 'Link only', files: 'Link only' }, how: 'link', showAll: false, refresh: new Set(), page: null, exportFirst: false, automation: false };
    const A = (about, x = {}) => Object.assign(m, { mode: 'about', about }, x);
    ({
      'already-open': () => {}, 'streaming-or-attention': () => { m.streaming = true; }, 'reference-only': () => A('tm-3'), restored: () => { m.restored = true; A('tm-4'); },
      'provider-unavailable-sign-in-needed': () => { m.page = 'tm-8'; }, 'externally-missing-or-deleted': () => { m.page = 'tm-13'; },
      'command-handoff': () => A('k-4', { draft: true }), 'keep-source-selection-note': () => Object.assign(m, { mode: 'keep' }), 'knowledge-inbox': () => { m.mode = 'waiting'; },
      "accepted-superseded-expired-rejected": () => A("ks-2"), 'duplicate-related-stale-or-conflicting': () => A('ks-6'),
      'agent-or-automation-result': () => { m.mode = 'waiting'; m.automation = true; }, 'use-in-a-run': () => Object.assign(m, { choosing: true, chosen: new Set(['ks-1', 'ks-3']) }),
      'later-shared-domain-handoff': () => Object.assign(m, { noDomains: false, query: 'copy rules' }), 'export-mirror-selection': () => Object.assign(m, { noDomains: false, choosing: true, exportFirst: true, chosen: new Set(['ks-1', 'dr-1']) }),
      'specified-future-vault-handoff': () => A('vault'),
      'project-only-library': () => Object.assign(m, { noDomains: true, query: 'brand guide' }), 'available-organization-team-domains': () => { m.scope = 'all'; },
      'shared-result': () => A('dr-1', { pins: {} }), 'command-correction': () => A('dr-1', { correcting: true }),
      'pin-or-use-in-a-run': () => Object.assign(m, { scope: 'all', choosing: true, chosen: new Set(['dr-1', 'ks-1']) }), 'project-release-to-team': () => Object.assign(m, { mode: 'release' }),
      'published-superseded-or-withdrawn': () => Object.assign(m, { scope: 'all', showConflict: true, published: true }), 'conflict-or-access-change': () => Object.assign(m, { scope: 'all', accessLost: true }),
      'no-binding': () => Object.assign(m, { mode: 'sheet', sheet: 'start' }), 'source-selected-destination-undecided': () => Object.assign(m, { mode: 'sheet', sheet: 'dest' }),
      'preview-and-consent': () => Object.assign(m, { mode: 'sheet', sheet: 'preview' }), 'bound-imported': () => { m.added = true; },
      'existing-binding': () => Object.assign(m, { mode: 'sheet', sheet: 'existing' }), 'explicit-refresh': () => Object.assign(m, { mode: 'sheet', sheet: 'refresh', added: true }),
      'reference-only-manual': () => A('binding', { bindState: 'reference', added: true }), 'disconnected-error': () => A('binding', { bindState: 'disconnected', added: true }),
      'externally-deleted-inaccessible': () => A('binding', { bindState: 'gone', added: true }),
    }[s] ?? (() => {}))();
    m.home = { mode: m.mode, about: m.about, sheet: m.sheet };
    return m;
  }
  function findItem(ctx, m, key) {
    if (key === 'binding') return { type: 'binding' };
    if (key === 'vault') return { type: 'vault' };
    return [...threads(ctx, m), ...knowledge(ctx).map(kItem), ...shared(m)].find(i => i.key === key);
  }
  function aboutFor(ctx, m, key) {
    const it = findItem(ctx, m, key); if (!it) return null;
    if (it.type === 'thread') return threadAbout(ctx, it.t, m);
    if (it.type === 'shared') return sharedAbout(ctx, it.r, m);
    if (it.type === 'binding') return bindingAbout(ctx, m);
    if (it.type === 'vault') return vaultAbout(ctx);
    if (m.draft && key === 'k-4') {
      const thr = ctx.ai.on('threads');
      return { id: 'draft', title: it.title, kind: `A question in ${C(pn(ctx))}, with a change from the command box.`,
        facts: [['From', C(it.k.meta)], ['Change', thr ? `Mark as answered, linked to the Thread ${C('Data residency questions for Halden compliance')}` : 'Mark as answered']],
        effect: 'Marks it answered. The question stays readable in its history.', buttons: [{ label: 'Save change', act: 'save-change' }, { label: 'Cancel', act: 'back', primary: false }] };
    }
    return kAbout(ctx, it.k, m);
  }
  function keepSheet(ctx, m) {
    const tab = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId()) ?? { title: 'this page', url: '' };
    return sheet({ id: 'keep', title: `Keep in ${pn(ctx)}`, titleHTML: `Keep in ${C(pn(ctx))}`,
      body: `<p class="tk-search"><input type="text" class="tk-q tk-title-in" aria-label="Title" value="${esc(tab.title)}"></p>`,
      facts: [['From', `${C(tab.url)} · now`], ['What’s kept', 'A copy of the page text and its address']],
      effect: 'Saves on this Mac, in this Project only. Nothing is sent.', buttons: [{ label: 'Keep page', act: 'keep-now' }, { label: 'Cancel', act: 'back', primary: false }] });
  }
  function releaseSheet(ctx) {
    const items = ['ks-1', 'ks-3'].map(k => knowledge(ctx).find(x => x.key === k).title).concat(D().knowledge.find(k => k.kind === 'memory').title);
    return sheet({ id: 'release', title: 'Share with Design team',
      facts: [['Goes in', `3 items: ${items.map(C).join(' · ')}`], ['Left out', `${C(D().knowledge.find(k => k.kind === 'note').title)}: it names the client`],
        ['Hidden', '“Halden” becomes “the client” in 2 items'], ['Who sees', '<button type="button" class="dk-btn dk-quiet" data-act="audience" aria-haspopup="menu">Design team · 12 people ' + icon('chevron', 14) + '</button>'],
        ['Until', '<button type="button" class="dk-btn dk-quiet" data-act="until" aria-haspopup="menu">No end ' + icon('chevron', 14) + '</button>']],
      effect: 'A Design team curator reviews it. Nothing is published until they accept. Your Project’s copies don’t change.',
      buttons: [{ label: 'Send for review', act: 'send-review' }, { label: 'Cancel', act: 'back', primary: false }] });
  }

  function mountPanel(ctx) {
    DATA = ctx.data;
    const view = ctx.view.id, spec = SPECS[view];
    let m = init(view, ctx.state);
    const gone = () => (spec.feature && !ctx.ai.on(spec.feature)) || (view === '19-provider-binding' && !ctx.ai.on('threads'));
    const tabOf = () => (view === '06-threads' || view === '19-provider-binding') && !gone() ? 'threads' : 'knowledge';
    function body() {
      if (view === '19-provider-binding' && m.mode === 'sheet' && !gone()) return bindSheet(ctx, m);
      if (m.mode === 'about') { const a = aboutFor(ctx, m, m.about); if (a) return sheet(a); m.mode = 'list'; }
      if (m.mode === 'keep') return keepSheet(ctx, m);
      if (m.mode === 'release') return releaseSheet(ctx);
      return tabOf() === 'threads' ? threadsBody(ctx, m) : knowledgeBody(ctx, m);
    }
    function draw(focus) {
      // Turned off here: the panel keeps showing Knowledge (never a blank panel); Undo in the toast brings Threads back.
      if (gone() && !['list', 'waiting', 'reviewed', 'all'].includes(m.mode)) Object.assign(m, { mode: 'list', about: null });
      const feat = spec.feature && !gone() ? ` data-ai-feature="${spec.feature}"` : '';
      ctx.root.innerHTML = `<div class="tk"${feat}>${header(ctx, tabOf())}<div class="tk-body">${body()}</div>${bar(ctx, m)}</div>`;
      const rows = ctx.root.querySelectorAll('.tk-row'); if (rows[0]) rows[0].tabIndex = 0;
      if (focus) {
        const el = focus === 'h2' ? ctx.root.querySelector('.tk-ah') : ctx.root.querySelector(`.tk-row[data-open="${CSS.escape(focus)}"]`);
        if (el) { rows.forEach(r => { r.tabIndex = -1; }); if (el.classList.contains('tk-row')) el.tabIndex = 0; el.focus(); }
      }
    }
    const drawResults = () => { const box = ctx.root.querySelector('.tk-body'); if (!box) return; const q = m.query; const pos = ctx.root.querySelector('.tk-q')?.selectionStart;
      box.innerHTML = body(); const inp = box.querySelector('.tk-q'); if (inp) { inp.focus(); inp.value = q; inp.setSelectionRange(pos, pos); }
      const rows = box.querySelectorAll('.tk-row'); if (rows[0]) rows[0].tabIndex = 0;
      const n = rows.length; if (q) ctx.announce(`${n} result${n === 1 ? '' : 's'} for ${q}`); };
    const openAbout = key => { m.last = key; m.mode = 'about'; m.about = key; draw('h2'); };
    const back = () => { const last = m.last; Object.assign(m, { mode: m.mode === 'about' && m.home.mode !== 'about' ? m.home.mode : 'list', about: null, correcting: false, draft: false });
      if (m.mode === 'about' || m.mode === 'keep' || m.mode === 'release' || m.mode === 'sheet') m.mode = 'list'; draw(last ?? 'h2'); };
    const tabFor = title => ctx.shell.tabs.list().find(t => t.title === title)?.id;
    const openThread = (t, { reference = false } = {}) => {
      const p = PROV[t.provider];
      let id = tabFor(t.title);
      if (id) { ctx.shell.tabs.select(id); ctx.announce(`Switched to ${t.title}`); return; }
      id = ctx.shell.tabs.open(reference ? { title: t.title, url: `${p.host}/c/${t.id}`, site: t.provider } : { title: t.title, url: `${p.host}/chat/${t.id}`, site: t.provider, kind: 'thread' });
      ctx.announce(`${t.title} opened in a new tab${reference ? ' as a normal page' : ''}`);
      return id;
    };
    const say = (text, undo) => ctx.toast(text, undo ? { undo: () => { undo(); draw(); } } : {});
    const setThreads = scope => ctx.settings.set('ai.feature.threads', false, { scope, toast: scope === 'project' ? 'Threads are off in this Project' : `Threads are off in ${short(ctx)}` });
    // The page answer arrives a moment after the question, in place: only its own block is redrawn, so focus stays put
    // unless it was on the Stop button that goes away (then it moves to the reply box).
    let askTimer = 0;
    ctx.signal.addEventListener('abort', () => clearTimeout(askTimer));
    const redrawAsked = () => {
      const box = ctx.root.querySelector('.tk-asked-now'); if (!box || !m.asked) return;
      const had = box.contains(document.activeElement);
      box.innerHTML = askedState(ctx, m.asked);
      if (had) (box.querySelector('.tk-reply-in, [data-act]') ?? ctx.root.querySelector('.tk-ah'))?.focus();
    };
    const answerSoon = () => { clearTimeout(askTimer); askTimer = setTimeout(() => {
      if (m.asked?.phase !== 'answering') return;
      m.asked.phase = 'done'; redrawAsked(); ctx.announce('Claude answered. You can reply below.');
    }, 1200); };
    const ACT = {
      'ask-stop': () => { clearTimeout(askTimer); m.asked.phase = 'stopped'; redrawAsked(); },
      'ask-again': () => { m.asked.phase = 'answering'; redrawAsked(); answerSoon(); },
      back, all: () => { m.mode = 'all'; draw('h2'); }, waiting: () => { m.mode = 'waiting'; draw('h2'); }, reviewed: () => { m.mode = 'reviewed'; draw('h2'); },
      expand: b => { m.expand.add(b.dataset.p); draw(); },
      'scope-team': () => { m.scope = 'team'; draw(); },
      scope: b => ctx.openMenu(() => [{ heading: 'Search in' }, ...[['project', 'This Project', pn(ctx)], ['team', 'Design team', 'shared with you by Tessellate'], ['org', 'Tessellate', 'everyone at the company'], ['all', 'All available', '']]
        .map(([v, l, note]) => ({ label: l, note: v === 'team' && m.accessLost ? `no access since ${dom().accessLostAt}` : note, role: 'menuitemradio', checked: m.scope === v, v }))], { at: b, label: 'Search in', onPick: it => { m.scope = it.v; draw(); } }),
      menu: b => ctx.openMenu(tabOf() === 'threads' ? [...threadsOff(ctx), ...(ctx.ai.on('provider') ? ['separator', { label: 'Connect a ChatGPT or Claude Project…', act: 'start-bind' }] : [])]
        : [{ label: 'Choose items', act: 'choose' }, { label: 'Open as files on this Mac', act: 'vault' }, { label: 'Show what you reviewed', act: 'reviewed' }], { at: b, label: tabOf() === 'threads' ? 'More for Threads' : 'More for Knowledge', onPick: pickMenu }),
      'about-more': b => { const a = aboutFor(ctx, m, m.about); ctx.openMenu(a?.more ?? [], { at: b, label: 'More', onPick: pickMenu }); },
      'bar-more': b => ctx.openMenu([...(ctx.ai.on('threads') ? [{ label: 'Ask Claude', act: 'ask' }] : []), { label: 'Export…', act: 'export' }, ...(m.noDomains ? [] : [{ label: 'Share with Design team…', act: 'release' }])], { at: b, label: 'More', onPick: pickMenu }),
      clear: () => { m.chosen.clear(); m.choosing = false; draw(); },
      keep: () => { m.mode = 'keep'; draw('h2'); }, kept: () => { m.mode = 'about'; m.about = 'ks-6'; draw('h2'); },
      'keep-now': () => { const t = ctx.root.querySelector('.tk-title-in')?.value || 'this page'; const tab = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId()); m.kept.add(tab?.title ?? t); m.mode = 'list';
        draw(); say(`Kept in ${pn(ctx)}`, () => m.kept.delete(tab?.title ?? t)); },
      close: () => ctx.close(),
      'choose-project': () => ctx.summon('10-switcher', 'open') || ctx.go('03-home', {}),
      'open-thread': b => { const it = findItem(ctx, m, b.dataset.p); if (it?.t) openThread(it.t); },
      'open-ref': b => { const it = findItem(ctx, m, b.dataset.p); if (it?.t) openThread(it.t, { reference: true }); },
      'sign-in': b => { const it = findItem(ctx, m, b.dataset.p); if (it?.t) openThread(it.t, { reference: true }); },
      retry: () => say('Still not answering. Your Thread is kept here.'),
      archive: b => { say('Archived. It stays under Archived.', () => {}); },
      'other-window': () => ctx.announce('That window is in front now'),
      'copy-text': () => say('Unsent text copied'), copy: () => say('Link copied'), 'other-space': () => say('Opens a new page in another space. Scroll and unsent text stay in this one.'),
      accept: () => { say('Accepted', () => {}); back(); }, reject: () => { say('Rejected', () => {}); back(); },
      'keep-both': () => { say('Kept both', () => {}); back(); }, 'keep-newer': () => { say('Kept the newer one. Its links moved to it.', () => {}); back(); },
      'keep-new': () => { say('Kept the new version', () => {}); back(); }, 'keep-old': () => back(), 'open-both': () => say('Opened both in tabs'), restore: () => { say('Restored', () => {}); back(); },
      'accept-vault': () => { say('Accepted the change from your files', () => {}); back(); }, 'save-change': () => { say('Saved. Marked as answered.', () => {}); back(); },
      pin: b => { const r = dom().rules.find(x => x.id === b.dataset.p); const before = m.pins[r.id]; m.pins[r.id] = latest(r).v; draw('h2');
        say(`Pinned version ${latest(r).v}`, () => { if (before) m.pins[r.id] = before; else delete m.pins[r.id]; }); },
      unpin: b => { const before = m.pins[b.dataset.p]; delete m.pins[b.dataset.p]; draw('h2'); say('Pin removed', () => { m.pins[b.dataset.p] = before; }); },
      'keep-copy': () => say(`Kept a copy in ${pn(ctx)}, linked to the Design team original`, () => {}),
      correct: () => { m.correcting = true; draw('h2'); }, 'save-suggestion': () => { m.correcting = false; say('Suggestion saved. Not sent.', () => {}); back(); },
      'ask-access': () => say('Opened Tessellate’s access request page'), lineage: () => say('Version 4 · from Onboarding copy rules v3 · published by Mara Ionescu'),
      'choose-one': b => { m.choosing = true; m.chosen.add(b.dataset.p); back(); },
      'use-in-run': () => ctx.go('51-lease-grant', {}), export: () => ctx.go('25-export-sync', {}),
      'send-review': () => { say('Sent to Design team for review. Nothing is published yet.', () => {}); back(); },
      audience: b => ctx.openMenu([{ label: 'Design team · 12 people', role: 'menuitemradio', checked: true }, { label: 'Tessellate · everyone', role: 'menuitemradio', checked: false }], { at: b, label: 'Who sees' }),
      until: b => ctx.openMenu([{ label: 'No end', role: 'menuitemradio', checked: true }, { label: 'Until 31 Dec', role: 'menuitemradio', checked: false }], { at: b, label: 'Until' }),
      receipt: () => ctx.go('17d-run-review', {}), pause: () => say('Paused “Vendor prices”', () => {}),
      // 19
      'to-dest': () => { m.sheet = 'dest'; draw('h2'); }, 'to-choose': () => { m.mode = 'sheet'; m.sheet = 'choose'; draw('h2'); }, 'to-preview': () => { m.sheet = 'preview'; draw('h2'); },
      'show-all': () => { m.showAll = true; draw(); }, 'cancel-bind': () => { m.mode = 'list'; draw(); },
      connect: () => { const n = m.conv.size; Object.assign(m, { mode: 'list', added: true }); draw(binding().conversations.find(c => m.conv.has(c.id))?.id);
        say(`Added ${n} Threads. None opened`, () => { m.added = false; }); ctx.announce(`Added ${n} Threads. None opened.`); },
      'scope-item': b => ctx.openMenu(['Link only', 'Copy here as a page', 'Suggest changes to this Project’s guide'].map(l => ({ label: l, role: 'menuitemradio', checked: m.items[b.dataset.p] === l })),
        { at: b, label: b.dataset.p === 'files' ? 'Files' : 'Instructions', onPick: it => { m.items[b.dataset.p] = it.label; draw(); } }),
      'show-binding': () => openAbout('binding'), refresh: () => { m.mode = 'sheet'; m.sheet = 'refresh'; draw('h2'); },
      'add-checked': () => { const n = m.refresh.size; m.mode = 'list'; draw(); say(n ? `Added ${n} change${n > 1 ? 's' : ''}` : 'Nothing added', n ? () => {} : null); },
      reconnect: () => ctx.openSettings({ search: 'ChatGPT' }), 'archive-binding': () => say('Connection archived. Your Threads stay.', () => {}), 'open-binding': () => say('Opened on chatgpt.com'),
    };
    function pickMenu(it) {
      if (it.act === 'off-project') return setThreads('project');
      if (it.act === 'off-profile') return setThreads('profile');
      if (it.act === 'start-bind') return ctx.go('19-provider-binding', { state: 'no-binding' });
      if (it.act === 'choose') { m.choosing = true; return draw(); }
      if (it.act === 'vault') return say('Opened this Project’s notes as files in a folder. Edits you make there come back here for you to review first.');
      if (it.act === 'ask') return say('Started a Thread with Claude and sent the chosen items. Nothing else from the Project was sent.', () => {});
      if (it.act === 'release') { m.mode = 'release'; return draw('h2'); }
      if (it.act === 'unlink') return say(`Unlinked. ${pn(ctx)} and everything you added stay.`, () => {});
      if (ACT[it.act]) return ACT[it.act](ctx.root);
      say({ edit: 'Edit the wording, then accept', later: 'Kept for later', related: 'Marked as related', resolved: 'Marked as resolved', pause: 'Paused', 'change-address': 'Paste its new address' }[it.act] ?? 'Done');
    }
    ctx.root.addEventListener('click', e => {
      const t = e.target;
      const tabB = t.closest('[data-tab]'); if (tabB) { if (tabB.dataset.tab !== tabOf()) ctx.go(tabB.dataset.tab === 'threads' ? '06-threads' : '16-knowledge', { state: tabB.dataset.tab === 'threads' ? 'thread-in-the-project-rail' : 'browse-and-search' }); return; }
      const ab = t.closest('[data-about]'); if (ab) { e.preventDefault(); return openAbout(ab.dataset.about); }
      const open = t.closest('[data-open]');
      if (open) {
        const key = open.dataset.open;
        if (m.choosing) { if (m.chosen.has(key)) m.chosen.delete(key); else m.chosen.add(key); draw(key); return; }
        if (key.startsWith('signin-')) { const p = PROV[key.slice(7)]; ctx.shell.tabs.open({ title: `Sign in · ${p.name}`, url: `${p.host}/login`, site: key.slice(7) });
          return say(`Opened ${p.host} to sign in. Your Threads wait here.`); }
        const it = findItem(ctx, m, key);
        if (it?.type === 'thread') return it.t.state === 'reference' ? openThread(it.t, { reference: true }) : it.t.state === 'sign-in' || it.t.state === 'gone' ? openAbout(key) : openThread(it.t);
        return openAbout(key);
      }
      const a = t.closest('[data-act]'); if (a && ACT[a.dataset.act]) ACT[a.dataset.act](a);
    }, { signal: ctx.signal });
    ctx.root.addEventListener('submit', e => {
      if (!e.target.classList.contains('tk-reply')) return;
      e.preventDefault();
      const inp = e.target.querySelector('.tk-reply-in'), text = inp.value.trim();
      if (!text || !m.asked) return inp.focus();
      m.asked.replies.push(text); redrawAsked(); ctx.root.querySelector('.tk-reply-in')?.focus();
    }, { signal: ctx.signal });
    ctx.root.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'tk-how') { m.how = t.value; draw(); ctx.root.querySelector(`input[value="${t.value}"]`)?.focus(); }
      if (t.dataset.conv) { if (t.checked) m.conv.add(t.dataset.conv); else m.conv.delete(t.dataset.conv); const n = ctx.root.querySelector('[data-act="to-preview"]'); if (n) n.textContent = `Next: ${m.conv.size} chosen`; }
      if (t.dataset.refresh) { if (t.checked) m.refresh.add(t.dataset.refresh); else m.refresh.delete(t.dataset.refresh); }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('input', e => { if (e.target.classList.contains('tk-q') && !e.target.classList.contains('tk-title-in') && e.target.type === 'search') { m.query = e.target.value; drawResults(); } }, { signal: ctx.signal });
    // Keys inside our own list (API § 6: listen on ctx.root). Escape comes through onKey.
    ctx.root.addEventListener('keydown', e => {
      const t = e.target, rows = [...ctx.root.querySelectorAll('.tk-row')], i = rows.indexOf(t);
      if (t.getAttribute?.('role') === 'tab' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const tabs = [...ctx.root.querySelectorAll('[role=tab]')]; const n = tabs[(tabs.indexOf(t) + 1) % tabs.length]; n.focus(); n.click(); e.preventDefault(); return; }
      if (t.classList?.contains('tk-q') && t.type === 'search' && e.key === 'ArrowDown' && rows[0]) { rows[0].focus(); e.preventDefault(); return; }
      if (i < 0) { if (e.key === 'ArrowLeft' && m.mode === 'about' && !/INPUT|TEXTAREA/.test(t.tagName)) { back(); e.preventDefault(); } return; }
      const go = j => { const r = rows[Math.max(0, Math.min(rows.length - 1, j))]; rows.forEach(x => { x.tabIndex = -1; }); r.tabIndex = 0; r.focus(); };
      if (e.key === 'ArrowDown') go(i + 1); else if (e.key === 'ArrowUp') { if (i === 0 && ctx.root.querySelector('.tk-q')) ctx.root.querySelector('.tk-q').focus(); else go(i - 1); }
      else if (e.key === 'Home') go(0); else if (e.key === 'End') go(rows.length - 1);
      else if (e.key === 'ArrowRight') openAbout(t.dataset.open);
      else if (e.key === ' ' && tabOf() === 'knowledge') { m.choosing = true; const k = t.dataset.open; if (m.chosen.has(k)) m.chosen.delete(k); else m.chosen.add(k); draw(k); ctx.announce(`${m.chosen.size} chosen`); }
      else if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { const q = ctx.root.querySelector('.tk-q[type=search]'); if (!q) return; m.query += e.key; drawResults(); }
      else return;
      e.preventDefault();
    }, { signal: ctx.signal });

    function setupTabs(s) {
      // Tabs this state needs; found by title so a re-render never opens a second copy.
      const thread = title => { const t = D().threadsMany.find(x => x.title === title), p = PROV[t.provider];
        return tabFor(title) ?? ctx.shell.tabs.open({ title, url: `${p.host}/chat/${t.id}`, site: t.provider, kind: 'thread' }, { background: true }); };
      const live = 'Liveness check wording';
      const sid = tabFor(live);
      if (s === 'streaming-or-attention') { const id = thread(live); ctx.shell.tabs.update(id, { streaming: true }); }
      else if (sid) ctx.shell.tabs.update(sid, { streaming: false });
      if (s === 'keep-source-selection-note') { const id = tabFor('Document verification · Onfido'); if (id) ctx.shell.tabs.select(id); }
      if (s === 'already-open') { const id = tabFor('KYC vendor comparison'); if (id) { ctx.shell.tabs.select(id); ctx.announce('Switched to KYC vendor comparison'); } }
    }
    return {
      setState(s) {
        const typed = view === '06-threads' ? Dunton.input() : null; // a question asked from ⌘K (I2)
        if (!(typed && ctx.project)) ensureSpace(ctx, s === 'no-project-empty-knowledge' ? 'studio-general' : 'studio-halden');
        m = init(view, s);
        const page = ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId() && !t.view);
        const answer = typed && page ? pageSays(page.site) : null;
        m.asked = typed && page ? { question: typed, page: page.title, answer, replies: [], phase: answer ? 'answering' : 'done' } : null;
        setupTabs(s);
        draw(m.mode === 'list' && !m.asked ? null : 'h2');
        if (m.asked?.phase === 'answering') answerSoon();
        if (s === 'bound-imported' && !gone()) ctx.announce('Added 3 Threads. None opened.');
      },
      update() { draw(); },
      onKey(c) {
        if (c === 'Escape' && (m.mode !== 'list' || m.query)) { if (m.query && m.mode === 'list') { m.query = ''; draw(); ctx.root.querySelector('.tk-q')?.focus(); } else back(); return true; }
        return false;
      },
      unmount() { const sid = tabFor('Liveness check wording'); if (sid) ctx.shell.tabs.update(sid, { streaming: false }); },
    };
  }

  // ── 06 page and overlay states: the same About sheet, centred; or the Thread's own page ──
  function mountThreadPage(ctx) {
    DATA = ctx.data;
    const kyc = () => ctx.shell.tabs.list().find(x => x.title === "KYC vendor comparison")?.id; // the quiet state never opens a second tab (rest rule)
    const pageAbout = s => {
      const t = D().threadsMany.find(x => x.id === (s === 'provider-unavailable-sign-in-needed' ? 'tm-8' : 'tm-13')), p = PROV[t.provider];
      const signIn = t.state === 'sign-in';
      return sheet({ id: 'pg', title: signIn ? `${p.name} asks you to sign in` : `This conversation is gone from ${p.host}`,
        titleHTML: esc(signIn ? `${p.name} asks you to sign in` : `This conversation is gone from ${p.host}`),
        body: `<p class="tk-p">${signIn ? `${esc(p.host)} didn’t open “${C(t.title)}” because you are signed out there. Dunton doesn’t look at your accounts.` : `Dunton kept “${C(t.title)}”: its title, address and dates. The messages were never copied here.`}</p>`,
        facts: [['From', `${esc(p.host)} · ${esc(short(ctx))} Profile`], ['Belongs to', C(pn(ctx))], ['Now', signIn ? 'Kept here. Nothing is lost.' : `Gone from ${esc(p.host)} since 27 Oct`]],
        effect: signIn ? '' : 'Archiving hides it from Threads. It stays under Archived.',
        buttons: signIn ? [{ label: `Sign in on ${p.host}`, act: 'sign-in' }, { label: 'Try again', act: 'retry', primary: false }] : [{ label: 'Archive this Thread', act: 'archive' }] }, { page: true });
    };
    const threadTab = s => {
      const t = D().threadsMany.find(x => x.id === ({ 'provider-unavailable-sign-in-needed': 'tm-8', 'externally-missing-or-deleted': 'tm-13' }[s] ?? 'tm-1')), p = PROV[t.provider];
      return ctx.shell.tabs.list().find(x => x.title === t.title)?.id ?? ctx.shell.tabs.open({ title: t.title, url: `${p.host}/chat/${t.id}`, site: t.provider, kind: 'thread' });
    };
    function draw() {
      const s = ctx.state;
      if (s === 'open-active' || !ctx.ai.on('threads')) { // with Threads off the tab is a plain web page, never a blank one
        ctx.root.innerHTML = '<div class="tk-pagefill"></div>';
        const at = s === 'open-active' ? kyc() : ctx.shell.tabs.activeId();
        ctx.root.firstChild.append(ctx.contentRegion("web-page", at ? { tabId: at } : { site: "claude", title: "KYC vendor comparison", url: "claude.ai/chat/7f3e…" }));
        return;
      }
      ctx.root.innerHTML = `<div class="tk-page" data-ai-feature="threads">${pageAbout(s)}</div>`;
    }
    ctx.root.addEventListener('click', e => {
      const a = e.target.closest('[data-act]'); if (!a) return;
      const msg = { 'sign-in': 'Opened claude.ai to sign in. Come back here when you are done.', retry: 'Still signed out on claude.ai. Your Thread is kept here.', archive: 'Archived. It stays under Archived.' }[a.dataset.act];
      ctx.toast(msg, a.dataset.act === 'archive' ? { undo: () => {} } : {});
    }, { signal: ctx.signal });
    return {
      setState(s) { ensureSpace(ctx, "studio-halden"); const id = s === "open-active" ? kyc() : threadTab(s); if (id) ctx.shell.tabs.select(id); draw(); ctx.root.querySelector('.tk-ah')?.focus(); },
      update: draw,
    };
  }
  function mountCommand(ctx) {
    DATA = ctx.data;
    const place = () => {
      const box = ctx.root.querySelector('.tk-cmd'); if (!box) return;
      const r = ctx.shell.address.rect();
      if (ctx.layout === 'sidebar' || !r) { box.classList.add('dk-on-page'); box.style.left = box.style.top = ''; return; }
      box.classList.remove('dk-on-page'); box.style.left = `${Math.max(16, r.x)}px`; box.style.top = `${r.y + r.height + 6}px`; box.style.width = `${Math.min(560, Math.max(360, r.width))}px`;
    };
    const t = D().threadsMany.find(x => x.id === 'tm-8');
    const open = () => { const id = ctx.shell.tabs.list().find(x => x.title === t.title)?.id ?? ctx.shell.tabs.open({ title: t.title, url: `claude.ai/chat/${t.id}`, site: 'claude', kind: 'thread' });
      ctx.shell.tabs.select(id); ctx.announce(`${t.title} is open in a tab`); ctx.close(); };
    function draw() {
      if (!ctx.ai.on('threads')) { queueMicrotask(() => ctx.close()); return; } // the answer was a Thread: with Threads off it closes
      ctx.root.innerHTML = `<section class="tk-cmd" role="region" aria-label="Answer from Claude" data-ai-feature="threads">
        <h2 class="tk-ah" tabindex="-1">Which vendors keep data in the EU?</h2>
        <p class="tk-p">Claude: Onfido and Persona both list EU data residency on their pricing pages. The details depend on the plan.</p>
        <p class="tk-effect">Saved as a Thread in ${C(pn(ctx))}: ${C(t.title)}.</p>
        ${buttons({ primary: { label: 'Open the Thread', act: 'open' }, secondary: { label: 'Close', act: 'close' } })}</section>`;
      place();
    }
    ctx.root.addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (a?.dataset.act === 'open') open(); if (a?.dataset.act === 'close') ctx.close(); }, { signal: ctx.signal });
    ctx.shell.address.onMove(place);
    return {
      setState() { ensureSpace(ctx, 'studio-halden'); draw(); ctx.root.querySelector('[data-act=open]')?.focus(); },
      update: draw,
      onKey(c) { if (c === 'Enter' && ctx.root.contains(document.activeElement) && !document.activeElement.matches('[data-act=close]')) { open(); return true; } if (c === 'Escape') { ctx.close(); return true; } return false; },
    };
  }

  // ── Registration ──
  const S = (id, label, x = {}) => ({ id, label, ...x });
  const ans = { needsAI: 'answers' }, acts = { needsAI: 'acts' };
  Dunton.view({
    id: '06-threads', variant: 'd', name: 'Quiet rows, one About', familiar: 'chrome',
    states: [S('thread-in-the-project-rail', 'Thread in the Project rail · 40 Threads', ans), S('command-originated-thread', 'Command-originated Thread', ans), S('open-active', 'Open / active', ans),
      S('already-open', 'Already open', ans), S('streaming-or-attention', 'Streaming or attention', ans), S('reference-only', 'Reference-only', ans),
      S('provider-unavailable-sign-in-needed', 'Provider unavailable / sign-in needed', ans), S('externally-missing-or-deleted', 'Externally missing or deleted', ans), S('restored', 'Restored · unsent text kept', ans)],
    quietState: 'open-active', taskState: 'thread-in-the-project-rail',
    slot: { default: 'side-panel', 'command-originated-thread': 'overlay', 'open-active': 'page', 'provider-unavailable-sign-in-needed': 'page', 'externally-missing-or-deleted': 'page' },
    settings: ['ai.feature.threads'], keys: ['Escape', 'Enter'],
    mount(ctx) {
      // One view, three surfaces: the panel, the Thread's page and the command answer. Pick the mount from the slot.
      let inner = null, kind = null;
      const kindOf = s => (s === 'command-originated-thread' ? 'cmd' : ['open-active', 'provider-unavailable-sign-in-needed', 'externally-missing-or-deleted'].includes(s) ? 'page' : 'panel');
      const ensure = s => { const k = kindOf(s); if (k !== kind) { inner?.unmount?.(); ctx.root.innerHTML = ''; kind = k; inner = (k === 'cmd' ? mountCommand : k === 'page' ? mountThreadPage : mountPanel)(ctx); } };
      return {
        setState(s) { ensure(s); inner.setState(s); },
        update() { inner?.update?.(); },
        onKey(c, e) { return inner?.onKey ? inner.onKey(c, e) : false; },
        unmount() { inner?.unmount?.(); },
      };
    },
  });
  Dunton.view({
    id: '16-knowledge', variant: 'd', name: 'Quiet rows, one About', familiar: 'chrome', slot: 'side-panel', keys: ['Escape'],
    states: [S('no-project-empty-knowledge', 'No Project / empty Knowledge'), S('browse-and-search', 'Browse and search'), S('command-handoff', 'Command handoff · change draft'),
      S('keep-source-selection-note', 'Keep source / selection / note'), S('knowledge-inbox', 'Knowledge Inbox'), S('accepted-superseded-expired-rejected', 'Accepted / superseded / expired / rejected'),
      S('duplicate-related-stale-or-conflicting', 'Duplicate, related, stale, or conflicting'), S('agent-or-automation-result', 'Agent or automation result', acts), S('use-in-a-run', 'Use in a Run', acts),
      S('later-shared-domain-handoff', 'Later shared-domain handoff'), S('export-mirror-selection', 'Export/mirror selection'), S('specified-future-vault-handoff', 'Specified-future Vault handoff')],
    quietState: 'browse-and-search', taskState: 'keep-source-selection-note', mount: mountPanel,
  });
  Dunton.view({
    id: '18-domains', variant: 'd', name: 'Quiet rows, one About', familiar: 'chrome', slot: 'side-panel', keys: ['Escape'],
    states: [S('project-only-library', 'Project-only Library'), S('available-organization-team-domains', 'Available Organization/Team domains'), S('shared-result', 'Shared result'),
      S('command-correction', 'Command correction'), S('pin-or-use-in-a-run', 'Pin or use in a Run'), S('project-release-to-team', 'Project release to Team'),
      S('published-superseded-or-withdrawn', 'Published, superseded, or withdrawn'), S('conflict-or-access-change', 'Conflict or access change · access lost')],
    quietState: 'available-organization-team-domains', taskState: 'shared-result', mount: mountPanel,
  });
  Dunton.view({
    id: '19-provider-binding', variant: 'd', name: 'Quiet rows, one About', familiar: 'chrome', slot: 'side-panel', keys: ['Escape'],
    states: [S('no-binding', 'No Binding', ans), S('source-selected-destination-undecided', 'Source selected, destination undecided', ans), S('preview-and-consent', 'Preview and consent', ans),
      S('bound-imported', 'Bound / imported', ans), S('existing-binding', 'Existing Binding', ans), S('explicit-refresh', 'Explicit refresh', ans), S('reference-only-manual', 'Reference-only / manual', ans),
      S('disconnected-error', 'Disconnected / error', ans), S('externally-deleted-inaccessible', 'Externally deleted / inaccessible', ans)],
    quietState: 'bound-imported', taskState: 'preview-and-consent', mount: mountPanel,
  });

  // ── Frame hooks (API § 7b): entries beside Home in the side list, the Project menu, and Keep on the page menu ──
  Dunton.frameHook({ view: '16-knowledge', variant: 'd', hook: 'menu', menu: 'project', items: info => (info.project ? [{ label: 'Knowledge', act: 'tk-knowledge' }] : []), onPick: (it, info) => info.go('16-knowledge', { state: 'browse-and-search' }) });
  Dunton.frameHook({ view: '06-threads', variant: 'd', hook: 'menu', menu: 'project', items: info => (info.project && info.ai.on('threads') ? [{ label: 'Threads', act: 'tk-threads' }] : []), onPick: (it, info) => info.go('06-threads', { state: 'thread-in-the-project-rail' }) });
  Dunton.frameHook({ view: '16-knowledge', variant: 'd', hook: 'menu', menu: 'page',
    items: info => { const p = info.project && info.data.projects.find(x => x.id === info.project); return p ? [{ label: `Keep in ${p.name}`, act: 'tk-keep' }] : []; },
    onPick: (it, info) => info.go('16-knowledge', { state: 'keep-source-selection-note' }) });
  // Opened by name from ⌘K (OA1): "Knowledge" and "Threads" (gone while Threads is off).
  Dunton.command({ id: 'opus-tk-knowledge', project: true, label: 'Knowledge', need: ['Project Knowledge', 'what I kept', 'kept pages', 'notes and decisions', 'find a decision'], run: ctx => ctx.go('16-knowledge', { state: 'browse-and-search' }) });
  Dunton.command({ id: 'opus-tk-threads', project: true, label: 'Threads', aiFeature: 'threads', need: ['my Threads', 'conversations with Claude', 'chats in this Project'], run: ctx => ctx.go('06-threads', { state: 'thread-in-the-project-rail' }) });
  Dunton.command({ id: 'opus-tk-keep', project: true, label: 'Keep in Project', need: ['keep this page', 'save to the Project', 'keep in Project'], run: ctx => ctx.go('16-knowledge', { state: 'keep-source-selection-note' }) });
})();
// The Thread tab's own right-click menu: turn Threads off for this Project where the person is looking (NOTES § 3, tab-menu-off).
Dunton.frameHook({ view: '06-threads', variant: 'd', hook: 'menu', menu: 'tab',
  items: info => {
    const isThread = info.tab && (info.data.threadsMany ?? []).some(t => t.title === info.tab.title);
    return isThread && info.project && info.ai.on('threads')
      ? [{ heading: `Threads: ${info.settings.explain('ai.feature.threads').text}` }, { label: 'Turn off Threads in this Project', act: 'tk-threads-off', setting: 'ai.feature.threads' }] : [];
  },
  onPick: (it, info) => { if (it.act === 'tk-threads-off') info.settings.set('ai.feature.threads', false, { scope: 'project', toast: 'Threads are off in this Project' }); } });
