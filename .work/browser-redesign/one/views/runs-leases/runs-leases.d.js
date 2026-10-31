// Runs & leases · D "Hatch and sentence" (Opus). Views 50, 51, 52 and 53 in one module. Design: NOTES-opus.md.
// One sentence says every fact of a grant; one hatch marks what a Run can reach. Three surfaces only: the grant
// dialog (51), the Run access bar (the frame's lease-bar hook) and the Run panel (side panel: 50, 52, 53).
// The bar and the panel draw the same sentence from the same grant record, so they cannot disagree.
// Keys: ⌥⌘. (⌥⌃. in the prototype) ends every live grant. In the dialog, Esc = Don't allow and focus starts on the
// heading, never on Allow. Stage-1 scope is a founder question, so the fixtures' read-only and with-sending grants
// both have states.
(() => {
  const K = DuntonKit;
  const esc = K.esc;
  const VIEWS = ['50-run-context', '51-lease-grant', '52-lease-audit', '53-brokered-actions'];
  const END_KEYS = ['Control+Alt+Period', 'Alt+Meta+Period'];
  const PANEL = 'What Runs can use';

  // What the bar shows. The mounted view sets it; the lease-bar hook reads it (hooks have no ctx).
  const bar = { owner: null, spec: null, act: null, pending: null };

  // ── data helpers (D = ctx.data or a hook's info.data) ──
  const runOf = (D, id) => D.runs.find(r => r.id === id) ?? null;
  const projectOf = (D, id) => D.projects.find(p => p.id === id) ?? null;
  const profileOfSpace = (D, id) => D.profiles.find(p => p.id === D.spaces.find(s => s.id === id)?.profile) ?? null;
  const c = s => `<span data-heft="content">${esc(s)}</span>`; // the person's own words (counted only when in the data)
  const runName = (D, id) => { const r = runOf(D, id); return r ? c(r.title) : `Run ${c(id)}`; };
  const tabsWord = n => (n === 1 ? '1 tab' : `${n} tabs`);
  const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
  const at = (t, add = 0) => { const [h, m] = t.split(':').map(Number); const x = h * 60 + m + add; return `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const nowOf = ctx => ctx.clock.iso.slice(11, 16);
  // `read` and `send` follow Run access: may send (default) or read-only. The log of past sends always shows the sending grant.
  const G = ctx => { const D = ctx.data, mine = ctx.runAccess === 'read-only' ? D.accessExamples.readOnly : D.accessExamples.withSending; return { read: mine, fill: D.lease, send: mine, lisbon: D.accessExamples.lisbon }; };
  const glyph = (ended = false) => `<span class="rld-glyph${ended ? ' is-ended' : ''}" aria-hidden="true"></span>`;
  const chev = K.icon('chevron', 14);
  const SVG = {
    sent: '<path d="M3 13 13 3M6 3h7v7"/>', uploaded: '<path d="M8 13V3M4 7l4-4 4 4M3 14h10"/>', downloaded: '<path d="M8 3v10M4 9l4 4 4-4M3 14h10"/>',
    refused: '<circle cx="8" cy="8" r="5.5"/><path d="M4.2 11.8l7.6-7.6"/>', warn: '<path d="M8 2.5 14 13H2zM8 6.5v3M8 11.2v.3"/>',
  };
  const mark = k => (SVG[k] ? `<svg class="rld-ic" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[k]}</svg>` : '<span class="rld-ic" aria-hidden="true"></span>');

  // The kinds of action a scope allows (Read pages < fill forms < send them). Navigations and fills only count on the
  // granted tabs; a log is read as "what happened under this grant".
  const level = scope => (/send/i.test(scope) ? 3 : /fill/i.test(scope) ? 2 : 1);
  const NEEDS = { opened: 1, filled: 2, sent: 3, downloaded: 3, uploaded: 3, refused: 1 };
  function logOf(D, g, { before, through } = {}) {
    let log = (D.actionLog[g.run] ?? []).filter(a => NEEDS[a.kind] <= level(g.scope) && (!['opened', 'filled', 'sent'].includes(a.kind) || g.tabs.includes(a.target)));
    if (before) { const i = log.findIndex(a => a.kind === before); if (i >= 0) log = log.slice(0, i); }
    if (through) { const i = log.findIndex(a => a.kind === through); if (i >= 0) log = log.slice(0, i + 1); }
    return log;
  }

  // ── the sentence, in each tense ──
  // Where a grant reaches: the tab's own name when it is one (never "here"), else the count and the space.
  const where = g => (g.tabs.length === 1 ? `in ${c(g.tabs[0])}` : `in ${tabsWord(g.tabs.length)} in ${K.plate(g.space)}`);
  const sayNow = (D, g) => `Can ${esc(lower(g.scope))} ${where(g)}, until ${c(g.expires)}`;
  const sayPast = (D, g, until) => `Could ${esc(lower(g.scope))} in ${tabsWord(g.tabs.length)} in ${K.plate(g.space)}, ${c(g.granted)}–${esc(until)}`;

  // ── the bar (frame chrome through the lease-bar hook) ──
  function barHTML(info) {
    const D = info.data;
    const s = bar.spec ?? (bar.owner ? null : { mode: 'now', grant: D.lease });
    if (!s) return '';
    const btn = (act, label, extra = '') => `<button type="button" class="dk-btn rld-bar-btn" data-rld="${act}"${extra}>${esc(label)}</button>`;
    if (s.mode === 'two') {
      const say = `2 Runs can use your tabs: ${K.plate(s.grants[0].space)} and ${K.plate(s.grants[1].space)}`;
      return `<div class="rld-bar" role="region" aria-label="Run access" data-ai-feature="runs">${glyph()}<button type="button" class="rld-bar-say" data-rld="open">${say}</button>${btn('end', 'End all access', ' data-end')}</div>`;
    }
    const g = s.grant;
    const who = `<b>Run</b> ${runName(D, g.run)}`;
    let say, acts = '';
    if (s.mode === 'about') { // the countdown bar names the tab first and offers one thing: Don't send
      return `<div class="rld-bar" role="region" aria-label="Run access" data-ai-feature="runs">${glyph()}<span class="rld-bar-say" role="status">${c(s.target)}: ${who} will send the form in 10 seconds</span>${btn('dont-send', 'Don’t send')}</div>`;
    }
    else if (s.mode === 'just') { say = `${who} downloaded ${c(s.file)} to ${esc(profileOfSpace(D, g.space)?.name ?? '')}’s downloads`; acts = btn('show-file', 'Show file'); }
    else if (s.mode === 'upload') { say = `${who} wants to upload ${c(s.file)} to ${c(s.target)}`; acts = btn('upload-yes', 'Upload this file') + btn('upload-no', 'Don’t upload'); }
    else say = `${who} can ${esc(lower(g.scope))} ${where(g)}, until ${c(g.expires)}`;
    const sayEl = s.mode === 'now' ? `<button type="button" class="rld-bar-say" data-rld="open">${say}</button>` : `<span class="rld-bar-say" role="status">${say}</span>`;
    return `<div class="rld-bar" role="region" aria-label="Run access" data-ai-feature="runs">${glyph()}${sayEl}${acts}${btn('end', 'End access', ' data-end')}</div>`;
  }
  function barClick(el, info) {
    const act = el.dataset.rld;
    if (act === 'open') return info.go('52-lease-audit', { state: bar.spec?.mode === 'two' ? 'two' : 'active', variant: 'd' });
    if (act === 'show-file') return info.go('61-downloads', {});
    return bar.act?.(act);
  }
  for (const v of VIEWS) {
    Dunton.frameHook({ view: v, variant: 'd', hook: 'lease-bar',
      render: info => (bar.owner === v || (!bar.owner && v === '52-lease-audit') ? barHTML(info) : ''), onClick: barClick });
  }

  // ── the Run panel parts ──
  function row(D, a, extra = {}) {
    const verb = { opened: 'Opened', filled: 'Filled', sent: 'Sent', downloaded: 'Downloaded', uploaded: 'Uploaded', refused: 'Refused', 'not-sent': 'Not sent', 'about': 'About to send', 'asks': 'Wants to upload' }[a.kind];
    const fields = a.fields?.length ? `<span class="rld-why">${a.fields.map(c).join(', ')}</span>` : '';
    const tab = `<button type="button" class="rld-jump" data-act="jump" data-tab="${esc(a.target ?? '')}">${c(a.target)}</button>`; // a jump to the tab it acted in
    const obj = {
      opened: () => tab + (a.times?.length > 1 ? `, ${a.times.length} times` : ''),
      filled: () => `${a.fields.length} fields on ${tab}${fields}`,
      sent: () => `the form on ${tab}${fields}`,
      downloaded: () => `${c(a.target)} <button type="button" class="dk-btn dk-quiet rld-mini" data-act="show-file">Show file</button>`,
      uploaded: () => `${c(a.target)}<span class="rld-why">you said yes</span>`,
      refused: () => `${a.what ?? `opening ${c(a.target)}`}<span class="rld-why">${a.why ?? 'Not one of the tabs you allowed. The Run was told.'}</span>`,
      'not-sent': () => `the form on ${tab}<span class="rld-why">You stopped it at ${esc(a.at)}. The ${a.fields.length} fields it filled are still filled.</span>`,
      about: () => `the form on ${tab}<span class="rld-why">in 10 seconds</span>`, // Don't send is the bar's, above the page it sends (fix round 3: one, not two)
      asks: () => `${c(a.target)}<span class="rld-why">It waits for your yes in the bar above the page.</span>`,
    }[a.kind]();
    const strong = ['sent', 'downloaded', 'uploaded', 'about', 'asks', 'not-sent'].includes(a.kind);
    const ic = { sent: 'sent', about: 'sent', 'not-sent': 'refused', downloaded: 'downloaded', uploaded: 'uploaded', asks: 'uploaded', refused: 'refused' }[a.kind];
    return `<li class="rld-row${strong ? ' is-strong' : ''}${a.kind === 'refused' ? ' is-refused' : ''}"><span class="rld-verb">${mark(ic)}${verb}</span> <span class="rld-obj">${obj}</span><span class="rld-at" data-text="meta">${esc(a.times ? a.times[0] : a.at ?? '')}</span></li>`;
  }
  function didList(D, log, { top = [], tail = [], sum: withSum = true } = {}) {
    // Newest first. Navigations to one tab fold into one line; consequential actions always stand alone.
    const rows = [], opened = new Map();
    for (const a of [...log].reverse()) {
      if (a.kind === 'opened') { const o = opened.get(a.target); if (o) { o.times.push(a.at); continue; } const r = { ...a, times: [a.at] }; opened.set(a.target, r); rows.push(r); continue; }
      rows.push(a);
    }
    const all = [...top, ...rows, ...tail];
    const n = k => all.filter(a => a.kind === k).length;
    const bits = [n('sent') && `sent ${n('sent') === 1 ? '1 form' : `${n('sent')} forms`}`, n('downloaded') && `downloaded ${n('downloaded') === 1 ? '1 file' : `${n('downloaded')} files`}`,
      n('uploaded') && `uploaded ${n('uploaded') === 1 ? '1 file' : `${n('uploaded')} files`}`].filter(Boolean);
    const sum = bits.length ? `It ${bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits.at(-1)}` : bits[0]}.` : 'It hasn’t sent, downloaded or uploaded anything.';
    return `<h4 class="rld-h4">What it did</h4>${withSum ? `<p class="rld-sum">${sum}</p>` : ''}<ul class="rld-log">${all.map(a => row(D, a)).join('')}</ul>`;
  }
  const runHead = (D, runId) => `<h3 class="rld-h3"><button type="button" class="rld-run" data-act="open-run">${runName(D, runId)}</button></h3>`;
  // `brief` (53): the bar already says what the Run may do, and the frame names the Project, so the panel keeps only what it did.
  function activeSec(ctx, g, { log = null, top = [], tail = [], note = '', end = true, sum = true, brief = false } = {}) {
    const D = ctx.data, p = projectOf(D, g.project);
    const label = runOf(D, g.run)?.title ?? `Run ${g.run}`;
    return `<section class="rld-sec">${runHead(D, g.run)}
      ${brief ? '' : `<p class="rld-say">${glyph()}${sayNow(D, g)}</p>`}
      ${g.tabs.length > 1 ? `<ul class="rld-targets">${g.tabs.map(t => `<li>${c(t)}</li>`).join('')}</ul>` : ''}
      ${brief ? '' : `<p class="rld-meta" data-text="meta">${p && ctx.interfaceLevel !== 'minimal' ? `${c(p.name)} · ` : ''}you allowed it at ${c(g.granted)}</p>`}
      ${end ? `<button type="button" class="dk-btn rld-end" data-act="end" data-grant="${esc(g.id)}" aria-label="End access for ${esc(label)}">End access</button>` : ''}
      ${note}${log ? didList(D, log, { top, tail, sum }) : ''}</section>`;
  }
  function endedSec(ctx, g, { until, words, more = '', log = null }) {
    const D = ctx.data;
    return `<section class="rld-sec">${runHead(D, g.run)}
      <p class="rld-say">${glyph(true)}${sayPast(D, g, until)}</p>
      <p class="rld-note" role="status">${words}</p>${more}
      ${log ? didList(D, log) : ''}</section>`;
  }
  const PAST_END = { expired: 'ended on time', 'ended by you': 'you ended it', denied: 'you said no' };
  function earlier(ctx, m, n) {
    const D = ctx.data, list = D.pastGrants, shown = m.older ? list : list.slice(0, n);
    const item = g => {
      const open = m.open === g.id, verb = g.ended === 'denied' ? 'Asked to' : 'Could';
      const time = `${c(g.from)}–${esc(g.until.split(' · ')[1] ?? '')}`;
      return `<li class="rld-past"><button type="button" class="rld-pastbtn" data-past="${esc(g.id)}" aria-expanded="${open}">${glyph(true)}<span>${runName(D, g.run)} · ${verb} ${esc(lower(g.scope))} in ${tabsWord(g.tabs.length)}</span></button>
        <p class="rld-meta" data-text="meta">${K.plate(g.space)} · ${time} · ${PAST_END[g.ended] ?? esc(g.ended)}</p>
        ${open ? `<ul class="rld-targets">${g.tabs.map(t => `<li>${c(t)}</li>`).join('')}</ul><p class="rld-note">${g.ended === 'denied' ? 'It never had access.' : 'Your tabs are closed to it.'}</p>` : ''}</li>`;
    };
    const rest = list.length - shown.length;
    return `<h3 class="rld-h3 rld-earlier">Earlier</h3><ul class="rld-pasts">${shown.map(item).join('')}</ul>
      <p class="rld-meta" data-text="meta">Kept on this Mac only.${rest > 0 ? ` <button type="button" class="dk-btn dk-quiet rld-mini" data-act="older">Show older (${rest})</button>` : ''}</p>`;
  }
  function foot(ctx) {
    const ex = ctx.settings.explain('ai.acts');
    return `<hr class="rld-hr"><p class="rld-foot" data-setting-entry="ai.acts"><span>Runs: ${esc(ex.text)}</span><button type="button" class="dk-btn dk-quiet" data-act="acts-off" data-setting="ai.acts" aria-haspopup="menu">Turn off Runs ${chev}</button></p>`;
  }
  const panel = (ctx, body, withFoot = true) => `<div class="rld rld-panel" data-ai-feature="runs"><h2 class="rld-h2" tabindex="-1">${PANEL}</h2>${body}${withFoot ? foot(ctx) : ''}</div>`;
  const NONE = '<p class="rld-quiet">No Run can use your tabs right now.</p>';

  // 50: a Run's own browser (no Profile, keeps nothing).
  function browserSec(ctx, m, { runId = 'r-415', big = false, closed = false, outlived = false, refused = null, picture = true } = {}) {
    const D = ctx.data, rb = D.runBrowsers[runId];
    let body;
    if (closed) body = `<p class="rld-note" role="status">You closed its browser at ${esc(m.closedAt ?? '15:06')}. The Run was told. It won’t browse again in this Run.</p>`;
    else {
      body = `<p class="rld-say">${glyph()}Uses its own signed-out browser. It can’t reach your tabs. It keeps nothing.</p>
        ${picture ? `<div class="rld-pic${big ? ' is-big' : ''}" data-pic></div><p class="rld-meta" data-text="meta">${c(rb.snapshotTitle)}</p>` : ''}
        ${big ? '<p class="rld-note">You are only looking. Looking gives it nothing.</p>' : ''}
        ${outlived ? `<p class="rld-warn" role="status">${mark('warn')}Still open, but the Run ended at 15:09.</p>` : `<p class="rld-meta" data-text="meta">Opened 15:02 · browsing now · closes when the Run ends</p>`}
        <p class="rld-acts">${outlived ? '' : `<button type="button" class="dk-btn" data-act="${big ? 'look-back' : 'look'}">${big ? 'Back' : 'Look closer'}</button>`}<button type="button" class="dk-btn" data-act="close-browser">${outlived ? 'Close it now' : 'Close its browser'}</button></p>`;
    }
    return `<section class="rld-sec">${runHead(D, runId)}${body}${refused ? `<ul class="rld-log">${row(D, refused)}</ul>` : ''}</section>`;
  }

  // ── 51: the grant dialog ──
  const MINS = [{ v: 'once', label: 'Once: ends when it’s done, at most 30 minutes' }, { v: 15, label: '15 minutes' }, { v: 30, label: '30 minutes' }];
  function dialogHTML(ctx, d) {
    const D = ctx.data, g = d.grant;
    return `<div class="rld rld-dlg" data-ai-feature="runs">
      <h2 class="rld-dlg-h" id="rld-dlg-h" tabindex="-1">${glyph()}A Run asks${d.fresh ? ' again' : ''} for ${g.tabs.length} of your tabs</h2>
      <p class="rld-dlg-run">${runName(D, g.run)}</p>
      <div class="rld-terms" id="rld-dlg-d">
        <span class="rld-t"></span><span class="rld-scope">${K.accessPicker(ctx.runAccess)}</span>
        <span class="rld-t">on</span><span><button type="button" class="dk-btn rld-pick" data-act="pick-tabs" aria-haspopup="menu"><span data-fill="tabs"></span>${chev}</button><ul class="rld-targets" data-fill="list"></ul></span>
        <span class="rld-t">for</span><span><button type="button" class="dk-btn rld-pick" data-act="pick-time" aria-haspopup="menu"><span data-fill="time"></span>${chev}</button></span>
      </div>
      <div class="rld-dlg-acts" data-choice-set><button type="button" class="dk-btn" data-act="deny">Don’t allow</button><button type="button" class="dk-btn rld-allow" data-act="allow" data-fill="allow"></button></div>
    </div>`;
  }
  function paintDialog(ctx, d) {
    const q = k => ctx.root.querySelector(`[data-fill="${k}"]`);
    if (!q('tabs')) return;
    q('tabs').textContent = tabsWord(d.tabs.length);
    q('list').innerHTML = d.tabs.map(t => `<li>${c(t)}</li>`).join('');
    q('time').textContent = d.mins === 'once' ? 'Once' : `${d.mins} minutes`;
    q('allow').textContent = `Allow ${d.tabs.length < d.grant.tabs.length ? `${tabsWord(d.tabs.length)}, ` : ''}${d.mins === 'once' ? 'once' : `${d.mins} minutes`}`;
    markAsked(ctx, d.tabs);
  }
  function markAsked(ctx, titles) {
    for (const t of ctx.shell.tabs.list()) {
      const want = titles.includes(t.title) ? 'Run asks' : null;
      if ((t.phrase ?? null) !== want) ctx.shell.tabs.update(t.id, { phrase: want });
    }
  }

  // ── states: view → state → spec(ctx, m) = { html, bar, status, toast } ──
  const SPEC = {
    '50-run-context': {
      disposable: (ctx, m) => ({ html: panel(ctx, browserSec(ctx, m, { big: m.big, closed: m.closed })) }),
      restricted: (ctx, m) => { const g = G(ctx).read; return { bar: { mode: 'now', grant: g }, html: panel(ctx, activeSec(ctx, g, { note: '<p class="rld-note">Signed in as Studio only in these 2 tabs. Never your passwords, cookies or saved data.</p>' })) }; },
      'created-active-destroyed': (ctx, m) => ({ html: panel(ctx, browserSec(ctx, m, { outlived: !m.closed, closed: m.closed, picture: !m.closed })),
        status: m.closed ? {} : { health: { words: 'A Run’s browser is still open', view: '50-run-context', state: 'created-active-destroyed' } } }),
      inspected: (ctx, m) => ({ html: panel(ctx, browserSec(ctx, m, { big: !m.small, closed: m.closed })) }),
      'terminated-by-the-person': (ctx, m) => ({ html: panel(ctx, browserSec(ctx, m, { closed: true })) }),
      denied: ctx => ({ html: panel(ctx, `<section class="rld-sec">${runHead(ctx.data, 'r-412')}<ul class="rld-log">${row(ctx.data, { kind: 'refused', at: '15:03',
        what: `a signed-in browser in ${K.plate('halden-sso')}`, why: 'Halden Bank IT doesn’t allow Runs in this Profile. The Run was told and won’t ask for more.' })}</ul></section>`) }),
      'never-ambient': (ctx, m) => ({ html: panel(ctx, browserSec(ctx, m, { picture: false, refused: { kind: 'refused', at: '15:04', what: 'the tab you have open',
        why: 'A Run must name the tabs it wants, and you must allow them.' } })) }),
    },
    '51-lease-grant': {
      requested: () => ({ dialog: { key: 'read', from: '15:05', tabs: null, mins: 30 } }),
      'requested-sending': () => ({ dialog: { key: 'send', from: '15:05', tabs: null, mins: 30 } }),
      'fresh-grant-required': () => ({ dialog: { key: 'read', from: '15:36', tabs: null, mins: 30, fresh: true } }),
      narrowed: ctx => ({ dialog: { key: 'read', from: '15:05', tabs: [G(ctx).read.tabs[0]], mins: 15 } }),
      granted: ctx => ({ bar: { mode: 'now', grant: bar.pending ?? G(ctx).read }, html: '' }),
      'granted-40-tabs': ctx => ({ bar: { mode: 'now', grant: G(ctx).read }, html: '' }),
      denied: () => ({ html: '' }),
      expired: () => ({ html: '' }),
      'revoked-mid-run': () => ({ html: '' }),
    },
    '52-lease-audit': {
      'no-leases': (ctx, m) => ({ html: panel(ctx, NONE + earlier(ctx, m, 2)) }),
      'active-lease': (ctx, m) => { const g = G(ctx).read; return live(ctx, m, g, () => panel(ctx, activeSec(ctx, g, { log: logOf(ctx.data, g) }) + earlier(ctx, m, 2))); },
      'action-log': (ctx, m) => { const g = ctx.data.accessExamples.withSending; return live(ctx, m, g, () => panel(ctx, activeSec(ctx, g, { log: logOf(ctx.data, g) }) + earlier(ctx, m, 2))); },
      revoked: (ctx, m) => { const g = G(ctx).read; return { html: panel(ctx, endedSec(ctx, g, { until: m.endedAt ?? '15:21', words: `You ended it at ${esc(m.endedAt ?? '15:21')}. Your tabs are closed to it. The Run was told.`, log: logOf(ctx.data, g) }) + earlier(ctx, m, 2)) }; },
      expired: (ctx, m) => { const g = G(ctx).read; return { html: panel(ctx, endedSec(ctx, g, { until: g.expires, words: `Ended on time at ${c(g.expires)}. Your tabs are closed to it. The Run was told.`,
        more: '<p class="rld-note">It asked for more time at 15:36. <button type="button" class="dk-btn rld-mini" data-act="review">Review</button></p>', log: logOf(ctx.data, g) }) + earlier(ctx, m, 2)) }; },
      'multi-fault': (ctx, m) => { const g = G(ctx).read; return { status: { runtimeProblem: 'Runtime unavailable' }, html: panel(ctx, endedSec(ctx, g, { until: '15:21',
        words: 'You ended it at 15:21. Your tabs are closed to it. The Runtime isn’t answering, so the Run hasn’t been told yet. It will be when the Runtime is back.' }) + earlier(ctx, m, 2)) }; },
      historical: (ctx, m) => { if (m.open === undefined) m.open = ctx.data.pastGrants[0].id; return { html: panel(ctx, earlier(ctx, m, 4)) }; },
      two: (ctx, m) => { const D = ctx.data, a = G(ctx).read, b = G(ctx).lisbon; if (m.endedAt) return { html: panel(ctx, NONE + earlier(ctx, m, 3)) };
        return { bar: { mode: 'two', grants: [a, b] }, html: panel(ctx, activeSec(ctx, a) + activeSec(ctx, b) + earlier(ctx, m, 2)) }; },
    },
    '53-brokered-actions': {
      navigate: (ctx, m) => act(ctx, m, 'read', { foot: false }), // no Turn off Runs line while End access sits in the bar (fix round 3)
      'form-fill': (ctx, m) => act(ctx, m, 'fill', { tail: [], top: [{ kind: 'refused', at: '15:08', what: `the password field on ${c('Pricing · Persona')}`, why: 'Runs never fill passwords.' }] }),
      submit: (ctx, m) => act(ctx, m, 'send', { before: 'sent', top: [{ kind: 'about', at: '15:09', target: 'Pricing · Persona' }], bar: { mode: 'about', target: 'Pricing · Persona' }, foot: false }),
      download: (ctx, m) => act(ctx, m, 'send', { through: 'downloaded', bar: { mode: 'just', file: 'onfido-pricing-2026.pdf' } }),
      upload: (ctx, m) => act(ctx, m, 'send', { before: 'uploaded', top: [{ kind: 'asks', at: '15:11', target: 'Statement of work · Halden onboarding phase 2.pdf' }],
        bar: { mode: 'upload', file: 'Statement of work · Halden onboarding phase 2.pdf', target: 'Pricing · Persona' } }),
      refused: (ctx, m) => act(ctx, m, 'read', { top: [{ kind: 'refused', at: '15:08', what: `filling the form on ${c('Pricing · Persona')}`, why: 'You allowed reading pages only. The Run was told.' },
        { kind: 'refused', at: '15:12', target: 'Inbox (12) · ilinca@tessellate.studio' }] }),
      interrupted: (ctx, m) => act(ctx, m, 'send', { before: 'sent', top: [{ kind: 'not-sent', at: '15:09', target: 'Pricing · Persona', fields: ['Company', 'Monthly volume'] }] }),
    },
  };
  // A live grant: the bar and the panel say the same thing until the person ends it.
  function live(ctx, m, g, html) {
    if (m.endedAt) return { html: panel(ctx, endedSec(ctx, g, { until: m.endedAt, words: `You ended it at ${esc(m.endedAt)}. Your tabs are closed to it. The Run was told.`, log: logOf(ctx.data, g) }) + earlier(ctx, m, 2)) };
    return { bar: { mode: 'now', grant: g }, html: html() };
  }
  function act(ctx, m, key, o) {
    const g = G(ctx)[key];
    if (m.stopped && o.bar?.mode === 'about') o = { ...o, bar: null, top: [{ kind: 'not-sent', at: '15:09', target: 'Pricing · Persona', fields: ['Company', 'Monthly volume'] }] };
    if (m.uploadDone !== undefined && o.bar?.mode === 'upload') o = { ...o, bar: null, top: m.uploadDone ? [{ kind: 'uploaded', at: '15:11', target: o.bar.file }] : [{ kind: 'refused', at: '15:11', what: `uploading ${c(o.bar.file)}`, why: 'You said no. The Run was told.' }] };
    if (m.endedAt) return live(ctx, m, g, null);
    const log = logOf(ctx.data, g, { before: o.before, through: o.through }).filter(a => !(a.kind === 'refused' && o.top?.some(t => t.target === a.target)));
    // The bar holds End access, except in the countdown, where it holds only Don't send: then End access stays here.
    return { bar: { ...(o.bar ?? {}), mode: o.bar?.mode ?? 'now', grant: g }, html: panel(ctx, activeSec(ctx, g, { log, top: o.top ?? [], end: o.bar?.mode === 'about', sum: false, brief: true }), o.foot !== false) };
  }

  // ── one definition per view ──
  const LABELS = {
    '50-run-context': [['disposable', 'Disposable'], ['restricted', 'Restricted'], ['created-active-destroyed', 'Created / active / destroyed'], ['inspected', 'Inspected'],
      ['terminated-by-the-person', 'Terminated by the person'], ['denied', 'Denied'], ['never-ambient', 'Never ambient']],
    '51-lease-grant': [['requested', 'Requested'], ['narrowed', 'Narrowed'], ['granted', 'Granted'], ['expired', 'Expired'], ['requested-sending', 'Requested · may send forms'], ['fresh-grant-required', 'Fresh grant required'],
      ['denied', 'Denied'], ['revoked-mid-run', 'Revoked mid-Run'], ['granted-40-tabs', 'Granted · 40 tabs', 'month3']],
    '52-lease-audit': [['no-leases', 'No leases'], ['action-log', 'Action log'], ['active-lease', 'Active lease'], ['revoked', 'Revoked'], ['expired', 'Expired'], ['multi-fault', 'Multi-fault'],
      ['historical', 'Historical'], ['two', 'Two Runs, two Profiles']],
    '53-brokered-actions': [['navigate', 'Navigate'], ['submit', 'Submit'], ['form-fill', 'Form fill'], ['download', 'Download'], ['upload', 'Upload'], ['refused', 'Refused'], ['interrupted', 'Interrupted']],
  };
  const DIALOG_STATES = ['requested', 'requested-sending', 'fresh-grant-required', 'narrowed'];
  // 51 after the decision: the dialog is gone; the bar (or its absence) and one toast say what happened.
  const TOASTS = { denied: 'You said no. It won’t ask for more than this.', 'revoked-mid-run': 'Access to your tabs ended. It was told.' };

  function define(id, { slot, settings = [] }) {
    const states = LABELS[id].map(([sid, label, tabSet]) => ({ id: sid, label, needsAI: 'acts', ...(tabSet ? { tabSet } : {}) }));
    Dunton.view({
      id, variant: 'd', name: 'Hatch and sentence', familiar: 'chrome',
      states, quietState: states[0].id, taskState: states[1].id, slot, settings,
      keys: id === '51-lease-grant' ? ['Escape', ...END_KEYS] : END_KEYS,
      mount(ctx) {
        let m = {};
        const isDialog = () => id === '51-lease-grant' && DIALOG_STATES.includes(ctx.state);
        bar.owner = id;
        bar.act = a => handle(a);

        function draw() {
          const spec = SPEC[id][ctx.state](ctx, m);
          if (spec.dialog) {
            const d = m.dialog ?? (m.dialog = { ...spec.dialog, grant: G(ctx)[spec.dialog.key] });
            d.tabs ??= [...d.grant.tabs];
            d.grant = { ...d.grant, scope: G(ctx)[spec.dialog.key].scope }; // the picker changes what it may do, never which tabs it asked for
            bar.spec = null; setStatus({});
            ctx.root.innerHTML = dialogHTML(ctx, d);
            ctx.root.setAttribute('aria-labelledby', 'rld-dlg-h'); ctx.root.setAttribute('aria-describedby', 'rld-dlg-d');
            paintDialog(ctx, d);
            return;
          }
          if (id === '51-lease-grant') markAsked(ctx, []);
          bar.spec = spec.bar ?? null;
          setStatus({ leaseShown: !!spec.bar, leaseTabs: spec.bar?.grant?.tabs, ...(spec.status ?? {}) });
          ctx.root.innerHTML = spec.html;
          const pic = ctx.root.querySelector('[data-pic]');
          if (pic) { const rb = ctx.data.runBrowsers['r-415']; pic.append(ctx.contentRegion('page-picture', { site: rb.site, title: rb.snapshotTitle, url: 'github.com/tokio-rs/tokio/issues/6431' })); }
        }
        // status() merges, so every field this module uses is written each time.
        const setStatus = st => ctx.shell.status({ leaseShown: false, runtimeProblem: null, health: null, ...st });
        const focusIn = sel => ctx.root.querySelector(sel)?.focus();
        function endAll() {
          if (!bar.spec) return false;
          m.endedAt = nowOf(ctx);
          bar.spec = null;
          ctx.toast('Access to your tabs ended. It was told.');
          ctx.announce('Access to your tabs ended. The Run was told.');
          if (id === '51-lease-grant') { ctx.go('51-lease-grant', { state: 'revoked-mid-run', variant: 'd' }); return true; }
          draw(); focusIn('.rld-note') || focusIn('.rld-h2');
          return true;
        }
        function handle(a) {
          if (a === 'end') return endAll();
          if (a === 'dont-send') { m.stopped = true; draw(); ctx.announce('Not sent. The Run still has access until 15:35.'); return true; }
          if (a === 'upload-yes' || a === 'upload-no') { m.uploadDone = a === 'upload-yes'; draw(); ctx.announce(a === 'upload-yes' ? 'Uploaded.' : 'Not uploaded. The Run was told.'); return true; }
          return false;
        }
        function turnOff(scope) {
          const wasLive = !!bar.spec;
          if (wasLive) m.endedAt = nowOf(ctx);
          bar.spec = null;
          const where = scope === 'project' ? `in ${ctx.project.name}` : `for all of ${ctx.profile.name}`;
          ctx.settings.set('ai.acts', false, { scope, toast: `Runs are off ${where}.${wasLive ? ' Access to your tabs ended.' : ''}` });
        }
        function actsMenu(btn) {
          const ex = ctx.settings.explain('ai.acts');
          const items = [{ heading: `Runs: ${ex.text}` },
            ...(ctx.project ? [{ label: 'Turn off Runs in this Project', note: ctx.project.name, setting: 'ai.acts', scope: 'project' }] : []),
            { label: `Turn off Runs for all of ${ctx.profile.name}`, note: 'Ends all access and closes Run browsers', setting: 'ai.acts', scope: 'profile' }];
          ctx.openMenu(items, { at: btn, label: 'Turn off Runs', onPick: it => turnOff(it.scope) });
        }
        function pickTabs(btn) {
          const d = m.dialog;
          ctx.openMenu(() => d.grant.tabs.map(t => ({ label: t, role: 'menuitemcheckbox', checked: d.tabs.includes(t), tab: t })), {
            at: btn, label: 'Tabs it can use',
            onPick: it => { if (d.tabs.includes(it.tab)) { if (d.tabs.length > 1) d.tabs = d.tabs.filter(t => t !== it.tab); } else d.tabs = d.grant.tabs.filter(t => t === it.tab || d.tabs.includes(t)); paintDialog(ctx, d); return true; },
          });
        }
        function pickTime(btn) {
          const d = m.dialog;
          ctx.openMenu(MINS.map(o => ({ label: o.label, role: 'menuitemradio', checked: d.mins === o.v, v: o.v })), { at: btn, label: 'How long', onPick: it => { d.mins = it.v; paintDialog(ctx, d); } });
        }
        function allow() {
          const d = m.dialog, ends = at(d.from, d.mins === 'once' ? 30 : d.mins);
          bar.pending = { ...d.grant, tabs: [...d.tabs], granted: d.from, expires: ends };
          markAsked(ctx, []);
          ctx.announce(`The Run can now ${lower(d.grant.scope)} in ${tabsWord(d.tabs.length)}, until ${ends}.`);
          ctx.close();
        }
        function deny() { markAsked(ctx, []); ctx.go('51-lease-grant', { state: 'denied', variant: 'd' }); }

        ctx.root.addEventListener('click', e => {
          const b = e.target.closest('[data-act], [data-past]'); if (!b || !ctx.root.contains(b)) return;
          if (b.dataset.past) { m.open = m.open === b.dataset.past ? null : b.dataset.past; draw(); focusIn(`[data-past="${b.dataset.past}"]`); return; }
          switch (b.dataset.act) {
            case 'end': return endAll();
            case 'dont-send': return handle('dont-send');
            case 'jump': { const t = ctx.shell.tabs.list().find(x => x.title === b.dataset.tab); if (t) ctx.shell.tabs.activate(t.id); return; }
            case 'acts-off': return actsMenu(b);
            case 'older': m.older = true; draw(); return focusIn('.rld-pasts li:nth-child(4) .rld-pastbtn');
            case 'look': m.big = true; m.small = false; draw(); return focusIn('[data-act="look-back"]');
            case 'look-back': m.big = false; m.small = true; draw(); return focusIn('[data-act="look"]');
            case 'close-browser': m.closed = true; m.closedAt = nowOf(ctx); draw(); ctx.toast('Closed its browser. It was told.'); ctx.announce('Closed the Run’s browser. The Run was told.'); return focusIn('.rld-run');
            case 'open-run': return ctx.go('17d-run-review', {});
            case 'show-file': return ctx.go('61-downloads', {});
            case 'review': return ctx.go('51-lease-grant', { state: 'fresh-grant-required', variant: 'd' });
            case 'pick-tabs': return pickTabs(b);
            case 'pick-time': return pickTime(b);
            case 'allow': return allow();
            case 'deny': return deny();
          }
        }, { signal: ctx.signal });
        // The dialog keeps focus inside it while it is open (51 is modal).
        ctx.root.addEventListener('keydown', e => {
          if (e.key !== 'Tab' || !isDialog()) return;
          const f = [...ctx.root.querySelectorAll('button:not([disabled]):not([tabindex="-1"])')]; // the picker's unchecked radio is not a Tab stop
          if (!f.length) return;
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && (i <= 0)) { e.preventDefault(); f.at(-1).focus(); }
          else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
        }, { signal: ctx.signal });

        return {
          setState(s) {
            m = {};
            draw();
            const toast = id === '51-lease-grant' && TOASTS[s];
            if (toast) { ctx.toast(toast); ctx.announce(toast); }
            // Expired is the quiet end of most grants: the bar and the hatch simply go; the line is spoken, not shown.
            if (id === '51-lease-grant' && s === 'expired') ctx.announce('Access to your tabs ended at 15:35, on time. The Run was told.');
            if (isDialog()) { // the ask sits over the tab it wants, and focus starts in the dialog
              const want = ctx.shell.tabs.list().find(t => m.dialog?.tabs.includes(t.title)); if (want) ctx.shell.tabs.select(want.id);
              const focusHead = () => ctx.root.querySelector('#rld-dlg-h')?.focus();
              focusHead(); requestAnimationFrame(() => { if (isDialog() && !ctx.root.contains(document.activeElement)) focusHead(); }); // the slot may still be hidden on the first pass
            }
          },
          update() { // the grant picker changed what the grant holds: keep focus on it through the redraw
            const onPicker = !!document.activeElement?.closest?.('[data-run-access]') && ctx.root.contains(document.activeElement);
            draw();
            if (onPicker) ctx.root.querySelector('[data-run-access] [aria-checked="true"]')?.focus();
          },
          onKey(combo) {
            if (END_KEYS.includes(combo)) return endAll();
            if (combo === 'Escape' && isDialog()) { deny(); return true; }
            return false;
          },
          unmount() {
            markAsked(ctx, []);
            ctx.root.removeAttribute('aria-labelledby'); ctx.root.removeAttribute('aria-describedby');
            if (bar.owner === id) { bar.owner = null; bar.spec = null; bar.act = null; }
          },
        };
      },
    });
  }
  define('50-run-context', { slot: 'side-panel', settings: ['ai.acts'] });
  define('51-lease-grant', { slot: { default: 'overlay', requested: 'dialog', 'requested-sending': 'dialog', 'fresh-grant-required': 'dialog', narrowed: 'dialog' } });
  define('52-lease-audit', { slot: 'side-panel', settings: ['ai.acts'] });
  define('53-brokered-actions', { slot: 'side-panel', settings: ['ai.acts'] });

  Dunton.command({ id: 'runs-see-access', label: 'See what Runs can use', aiFeature: 'runs',
    need: ['what can Runs use', 'end Run access', 'what did the Run do', 'which tabs can a Run use'],
    run: ctx => ctx.go('52-lease-audit', { state: 'no-leases', variant: 'd' }) });
})();
