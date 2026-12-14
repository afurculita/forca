// Routing cluster · A "The route sentence" (Fable). Views 20–24 in one module. Design: NOTES-fable.md.
// One sentence in three tenses: "Opened in <space> · <Profile> — <why>" (23, 20), "Open in …" (21), "Opens in …" (24).
// Deliberate and inherited routes show nothing. A route the browser chose shows the sentence in the band for 8 s.
// ⌥⌘O calls the last sentence back. The words come from one place here, so 21, 23 and 24 never disagree.
(() => {
  const { esc, icon, mark, short } = DuntonKit;
  const SHOW_MS = 8000;
  const M = { last: null, pending: null }; // shared between the five views: the last route said, a scenario handed to 21

  // ── words ──
  const spaceOf = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const profileOf = (ctx, sp) => ctx.data.profiles.find(p => p.id === sp?.profile);
  const day = s => String(s ?? '').replace(/ \d{4}$/, '');
  const rule = (ctx, id) => ctx.data.rules.find(r => r.id === id);
  const ext = (ctx, id) => ctx.data.external.find(e => e.id === id);
  const host = url => String(url).split('/')[0];
  const where = (ctx, spaceId, { signIn = null } = {}) => {
    const s = spaceOf(ctx, spaceId), p = profileOf(ctx, s);
    if (!s || !p) return '<span class="rt-where">a space that was removed</span>';
    return `<span class="rt-where">${mark(p, 14)}<b data-heft="content">${esc(s.name)}</b> · <span data-heft="content">${esc(short(p))}</span>${signIn ? ` <span data-text="meta">as ${esc(signIn)}</span>` : ''}</span>`;
  };
  const whereText = (ctx, spaceId) => { const s = spaceOf(ctx, spaceId), p = profileOf(ctx, s); return s && p ? `${s.name} · ${short(p)}` : 'a space that was removed'; };
  const whyRule = (r, { site = true } = {}) => (r.correction ? `a correction you accepted${site ? ` for ${r.site}${r.path ?? ''}` : ''}, ${day(r.created)}` : `your rule${site ? ` for ${r.site}${r.path ?? ''}` : ''} from ${day(r.created)}`);
  const sentence = (ctx, { verb = 'Opened in', space, from = null, why = null, signIn = null }) =>
    `${esc(verb)} ${where(ctx, space, { signIn })}${from ? ` — from ${where(ctx, from)}` : ''}${why ? `${from ? ';' : ' —'} ${esc(why)}` : ''}`;

  // Scenarios from the fixtures (kit/data-clusters.js § Routing).
  const SC = {
    figma: ctx => { const e = ext(ctx, 'ext-1'), r = rule(ctx, 'rule-figma'); return { ...e, site: host(e.url), siteKey: e.site, from: 'personal-general', to: r.space, rule: r }; },
    tokio: ctx => { const e = ext(ctx, 'ext-5'), r = rule(ctx, 'rule-tokio'); return { ...e, site: host(e.url), siteKey: e.site, from: 'studio-halden', to: r.space, rule: r }; },
    general: ctx => { const e = ext(ctx, 'ext-3'); return { ...e, site: host(e.url), siteKey: e.site, from: null, to: 'studio-general', rule: null }; },
    mail: ctx => { const e = ext(ctx, 'ext-2'), r = rule(ctx, 'rule-idealista'); return { ...e, site: host(e.url), siteKey: e.site, from: null, to: r.space, rule: r }; },
    calendar: ctx => { const e = ext(ctx, 'ext-4'); return { ...e, site: host(e.url), siteKey: e.site, from: null, to: 'studio-general', rule: null }; },
  };

  // ── the band line (20 and 23) ──
  function lineHTML(ctx, L) {
    const acts = (L.actions ?? []).map(a => `<button type="button" class="dk-btn dk-quiet" data-act="${esc(a.act)}"${a.menu ? ' aria-haspopup="menu"' : ''}${a.label ? ` aria-label="${esc(a.label)}"` : ''}${a.entry ? ` data-setting-entry="${esc(a.entry)}"` : ''}>${esc(a.text)}</button>`).join('');
    return `<div class="rt-line" role="status"${L.ai ? ` data-ai-feature="${esc(L.ai)}"` : ''}><span class="rt-text">${L.html ?? sentence(ctx, L)}</span>${acts}</div>`;
  }
  // Shows a line for 8 s; it stays while hovered or focused; Escape dismisses it. Keeps the words for ⌥⌘O.
  function makeBand(ctx) {
    let timer = null;
    const clear = () => { if (timer) clearTimeout(timer); timer = null; };
    const hide = () => { clear(); ctx.root.innerHTML = ''; };
    const arm = () => { clear(); timer = setTimeout(hide, SHOW_MS); };
    ctx.root.addEventListener('mouseenter', clear, { signal: ctx.signal });
    ctx.root.addEventListener('focusin', clear, { signal: ctx.signal });
    ctx.root.addEventListener('mouseleave', () => { if (!ctx.root.contains(document.activeElement)) arm(); }, { signal: ctx.signal });
    ctx.root.addEventListener('focusout', e => { if (!ctx.root.contains(e.relatedTarget)) arm(); }, { signal: ctx.signal });
    return {
      show(L, { sticky = false, remember = true } = {}) {
        ctx.root.innerHTML = lineHTML(ctx, L);
        if (remember) M.last = { ...L, at: ctx.clock?.now?.() ?? null };
        ctx.announce(ctx.root.querySelector('.rt-text')?.textContent ?? '');
        if (sticky) clear(); else arm();
      },
      hide, clear,
      focus() { (ctx.root.querySelector('button') ?? ctx.root.querySelector('.rt-line'))?.focus(); },
    };
  }
  function routeTo(ctx, link) { if (link.to && ctx.shell.spaces.current() !== link.to) ctx.shell.spaces.activate(link.to); }
  // The Change… menu: the rule that fired, in the words of the setting row, and the two ways to stop it.
  function changeMenu(ctx, at, link, { after = null } = {}) {
    const site = link.site; const ex = ctx.settings.explain('routes', { site }); const v = ctx.settings.get('routes', { site });
    const heading = v !== 'none' ? ex.text : link.rule ? `Always open in ${whereText(ctx, link.rule.space)} · ${site} only` : ex.text;
    ctx.openMenu([
      { heading: `Links from ${site}: ${heading}` },
      { label: 'Stop opening here · ask each time', role: 'menuitemradio', checked: v === 'ask', value: 'ask', setting: 'routes' },
      { label: 'Stop opening here · no rule', role: 'menuitemradio', checked: v === 'none' && !link.rule, value: 'none', setting: 'routes' },
      { label: 'Open in another space…', act: 'another' },
      'separator',
      { label: 'All rules', act: 'rules' },
    ], { at, label: 'Change rule', onPick: it => {
      if (it.act === 'rules') return ctx.go('24-route-rules', { state: 'list' });
      if (it.act === 'another') { M.pending = { ...link, mode: 'remember' }; return ctx.summon('21-route-conflict', 'remember') || undefined; }
      ctx.settings.set('routes', it.value, { site, toast: it.value === 'ask' ? `Links from ${site} will ask each time` : `No rule for ${site} any more` });
      after?.(); // the line's job is done; the toast carries the one Undo
    } });
  }
  function undoRoute(ctx, link) {
    if (link.from) ctx.shell.spaces.activate(link.from);
    ctx.toast(`Back in ${link.from ? whereText(ctx, link.from) : 'the app you came from'}. The rule for ${link.site} is kept.`, {
      action: { label: 'Forget it', run: () => ctx.settings.set('routes', 'none', { site: link.site, toast: `No rule for ${link.site}` }) } });
  }
  const announced = (ctx, link, { undo = true } = {}) => ({ verb: 'Opened in', space: link.to, from: link.from, why: link.rule ? whyRule(link.rule) : `no rule for ${link.site} yet`, link,
    actions: [...(undo ? [{ act: 'undo', text: 'Undo' }] : []), { act: 'change', text: 'Change…', label: `Change rule for ${link.site}`, menu: true, entry: 'routes' }] });
  function bandClicks(ctx, band) {
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const link = M.last?.link;
      if (b.dataset.act === 'undo' && link) { band.hide(); return undoRoute(ctx, link); }
      if (b.dataset.act === 'change' && link) return changeMenu(ctx, b, link, { after: band.hide });
      if (b.dataset.act === 'dismiss') return band.hide();
      if (b.dataset.act === 'settings-undo') { band.hide(); return ctx.settings.undo(); }
      if (b.dataset.act === 'open-general') { band.hide(); ctx.shell.spaces.activate('personal-general'); return ctx.toast(`Opened in ${whereText(ctx, 'personal-general')}`); }
      if (b.dataset.act === 'guest') { band.hide(); return ctx.toast('Browsing as a guest: no sign-ins, nothing kept'); }
      if (b.dataset.act === 'no-password') { band.hide(); return ctx.toast('Opened without the password'); }
      if (b.dataset.act === 'suggest-open') { band.hide(); ctx.shell.spaces.activate('studio-halden'); return ctx.toast(`Opened in ${whereText(ctx, 'studio-halden')}`); }
      if (b.dataset.act === 'suggest-no') return band.hide();
    }, { signal: ctx.signal });
  }

  // ── 20 RoutePlan: nothing for a deliberate or inherited route; the sentence for the rest ──
  Dunton.view({
    id: '20-routeplan', variant: 'a', name: 'The route sentence', familiar: 'chrome', slot: 'band',
    states: [
      { id: 'inherited', label: 'Inherited · nothing shows' }, { id: 'deliberate', label: 'Deliberate · nothing shows (⌥-click a link: the menu names the space)' },
      { id: 'rule', label: 'Rule-selected · announced' }, { id: 'general', label: 'General fallback · from another app' },
      { id: 'hazard', label: 'Hazard refused (later)' }, { id: 'guest', label: 'Guest preview (later)' }, { id: 'signin', label: 'Sign-in choice (later)' },
      { id: 'suggested', label: 'Suggested · offer only', needsAI: 'answers' }, { id: 'conflict', label: 'Conflict → asks (21)' },
      { id: 'deferred', label: 'Deferred to a Glance' }, { id: 'run', label: 'Run target', needsAI: 'acts' }, { id: 'thread', label: 'Thread continuation', needsAI: 'answers' },
    ],
    quietState: 'inherited', taskState: 'rule', keys: ['Escape'],
    mount(ctx) {
      const band = makeBand(ctx); bandClicks(ctx, band);
      const openLinkMenu = () => {
        const cur = ctx.shell.spaces.current();
        const r = ctx.shell.page.rect();
        ctx.openMenu([{ label: `Open in ${whereText(ctx, cur)}`, space: cur }, { label: 'Open in another space…', other: true }, { label: 'Open in a Glance', glance: true }], { at: { x: r.x + 160, y: r.y + 120 }, label: 'Open link',
          onPick: it => { if (it.space) ctx.shell.spaces.activate(it.space); else if (it.other) { M.pending = { ...SC.figma(ctx), mode: 'once', requested: cur }; ctx.summon('21-route-conflict', 'cross'); } else ctx.toast('Opened in a Glance'); } });
      };
      ctx.shell.page.onLink(l => { if (l.how === 'alt-click' || l.how === 'alt-enter') { openLinkMenu(); return true; } return false; });
      return {
        setState(s) {
          band.hide();
          if (s === 'inherited') return routeTo(ctx, { to: 'studio-general' }); // the scene: an ordinary click in General · Studio (R-23a-1: a Project space's frame alone is red at the heaviest config)
          if (s === 'deliberate') return routeTo(ctx, { to: 'studio-general' }); // silent by design; the ⌥-click menu is the control that names the space
          if (s === 'rule') { const L = SC.figma(ctx); routeTo(ctx, L); return band.show(announced(ctx, L)); }
          if (s === 'general') { const L = SC.general(ctx); routeTo(ctx, L); return band.show(announced(ctx, L, { undo: false })); }
          if (s === 'hazard') return band.show({ html: 'Not opened — the link has a password in it.', actions: [{ act: 'no-password', text: 'Open without the password' }, { act: 'dismiss', text: 'Dismiss' }] }, { sticky: true, remember: false });
          if (s === 'guest') return band.show({ html: 'Opened as a guest — the link came through a shortener you never used.', actions: [{ act: 'open-general', text: `Open in ${whereText(ctx, 'personal-general')}` }, { act: 'guest', text: 'Keep browsing as guest' }] }, { sticky: true, remember: false });
          if (s === 'signin') { M.pending = { ...SC.figma(ctx), mode: 'signin' }; return ctx.summon('21-route-conflict', 'signin') || undefined; }
          if (s === 'suggested') { if (!ctx.ai.on('sweep')) return; return band.show({ ai: 'sweep', html: `Looks like ${where(ctx, 'studio-halden')}.`, actions: [{ act: 'suggest-open', text: 'Open there' }, { act: 'suggest-no', text: 'Not this time' }] }, { remember: false }); }
          if (s === 'conflict') { M.pending = { ...SC.figma(ctx), mode: 'once', requested: 'personal-lisbon' }; return ctx.summon('21-route-conflict', 'cross') || undefined; }
          if (s === 'deferred') { const L = { ...SC.general(ctx), to: 'personal-general' }; routeTo(ctx, L); return band.show({ verb: 'Opened as a Glance in', space: 'personal-general', why: 'nothing matched this link', link: L, actions: [{ act: 'undo', text: 'Undo' }, { act: 'change', text: 'Change…', label: `Change rule for ${L.site}`, menu: true, entry: 'routes' }] }); }
          if (s === 'run') { if (!ctx.ai.on('runs')) return; return band.show({ ai: 'runs', html: `Opened in a throwaway space for the Run <b data-heft="content">Vendor check</b> — from ${where(ctx, 'studio-halden')}.` }, { sticky: true, remember: false }); }
          if (s === 'thread') { if (!ctx.ai.on('threads') || !ctx.ai.on('provider')) return; routeTo(ctx, { to: 'studio-halden' }); return band.show({ ai: 'threads', html: `${sentence(ctx, { space: 'studio-halden' })} — continuing the Thread <b data-heft="content">Vendor check</b>.`, actions: [{ act: 'dismiss', text: 'Dismiss' }] }); }
        },
        update() {},
        onKey(c) { if (c === 'Escape' && ctx.root.childElementCount) { band.hide(); return true; } return false; },
        unmount() { band.clear(); },
      };
    },
  });

  // ── 23 Announcement: the past-tense sentence, Undo and Change… ──
  Dunton.view({
    id: '23-route-announce', variant: 'a', name: 'The route sentence', familiar: 'chrome', slot: 'band',
    states: [
      { id: 'cross', label: 'Announced · cross-Profile, Undo available' }, { id: 'same', label: 'Announced · same Profile' },
      { id: 'general', label: 'Announced · General fallback' }, { id: 'undone', label: 'Undo used' }, { id: 'changed', label: 'Rule changed from here' },
      { id: 'repeated', label: 'Repeated · 3 links' }, { id: 'expired', label: 'Expired · nothing shows' }, { id: 'recall', label: 'Recalled with ⌥⌘O' },
    ],
    quietState: 'expired', taskState: 'cross', settings: ['routes'],
    keys: ['Escape'], summonKeys: { 'Alt+Meta+O': 'recall' },
    mount(ctx) {
      const band = makeBand(ctx); bandClicks(ctx, band);
      return {
        setState(s) {
          band.hide();
          if (s === 'expired') return routeTo(ctx, SC.general(ctx)); // the General line timed out; the person is in General · Studio
          if (s === 'cross') { const L = SC.figma(ctx); routeTo(ctx, L); return band.show(announced(ctx, L)); }
          if (s === 'same') { const L = SC.tokio(ctx); routeTo(ctx, L); const A = announced(ctx, L); A.html = `Opened in ${where(ctx, L.to)} — from <b data-heft="content">${esc(spaceOf(ctx, L.from).name)}</b>, same Studio sign-ins; ${esc(A.why)}`; return band.show(A); }
          if (s === 'general') { const L = SC.general(ctx); routeTo(ctx, L); return band.show(announced(ctx, L, { undo: false })); }
          if (s === 'undone') { const L = SC.figma(ctx); M.last = { ...announced(ctx, L) }; return undoRoute(ctx, L); }
          if (s === 'changed') { const L = SC.figma(ctx); M.last = { ...announced(ctx, L) }; routeTo(ctx, L); ctx.settings.set('routes', 'ask', { site: L.site, toast: false }); return band.show({ html: `Links from <span data-heft="content">${esc(L.site)}</span> will ask each time from now on.`, actions: [{ act: 'settings-undo', text: 'Undo' }] }, { sticky: true, remember: false }); }
          if (s === 'repeated') { const L = SC.figma(ctx); routeTo(ctx, L); const A = announced(ctx, L); A.html = `Opened 3 links in ${where(ctx, L.to)} — ${esc(whyRule(L.rule))}`; return band.show(A); }
          if (s === 'recall') {
            if (M.last) return band.show({ ...M.last, html: M.last.html ? M.last.html : `${sentence(ctx, M.last)}${M.last.at ? ` <span data-text="meta">· a moment ago</span>` : ''}` }, { remember: false }), band.focus();
            band.show({ html: `This opened here because you clicked it here · ${where(ctx, ctx.shell.spaces.current())}`, actions: [{ act: 'dismiss', text: 'Dismiss' }] }, { remember: false }); band.focus();
          }
        },
        update() {},
        onKey(c) { if (c === 'Escape' && ctx.root.childElementCount) { band.hide(); if (ctx.summoned) ctx.close(); return true; } return false; },
        unmount() { band.clear(); },
      };
    },
  });
  Dunton.command({ id: 'routing-a:where-opened', label: 'Where did this open?', need: ['why did this open here', 'where did this open', 'which space is this'], run: ctx => ctx.summon('23-route-announce', 'recall') });

  // ── 21 The question: candidates are the sentence in "now" tense; Always and Glance change the verb, never the list ──
  Dunton.view({
    id: '21-route-conflict', variant: 'a', name: 'The route sentence', familiar: 'chrome', slot: 'dialog',
    states: [
      { id: 'closed', label: 'Closed · nothing asked' }, { id: 'cross', label: 'Rule vs requested space · two Profiles' }, { id: 'same', label: 'Two Studio spaces' },
      { id: 'unavailable', label: 'A candidate is not available' }, { id: 'low', label: 'Nothing matched · Glance first' }, { id: 'remember', label: 'Always… · the rule before it saves' },
      { id: 'signin', label: 'Sign-in choice (later)' }, { id: 'once', label: 'Chosen once · nothing remembered' }, { id: 'cancelled', label: 'Cancelled · nothing changed' },
    ],
    quietState: 'closed', taskState: 'cross', keys: ['Escape', 'Tab', 'Shift+Tab'],
    mount(ctx) {
      const m = { link: null, mode: 'once', cands: [], help: '', heading: '', glanceDefault: false, signIn: false };
      const cand = (space, why, extra = {}) => ({ space, why, ...extra });
      const verb = () => ({ once: 'Open in', remember: 'Opens in', glance: 'Glance in', signin: 'Open in' })[m.mode];
      const draw = () => {
        if (!m.link) { ctx.root.innerHTML = ''; return; }
        const site = m.link.site;
        const head = m.mode === 'remember' ? esc(`Always open ${site} links in…?`) : m.mode === 'signin' ? `Open in ${where(ctx, m.link.to)} as…` : esc(m.heading || 'Where should this open?');
        const sub = m.mode === 'remember' ? `Links from ${site} and everything under it will open where you pick. You can change this later under Where links open.` : '';
        const rows = m.cands.map((c, i) => `<li><button type="button" class="rt-cand" data-i="${i}"${c.unavailable ? ' aria-disabled="true"' : ''}><span class="rt-verb">${esc(m.mode === 'signin' ? 'Open as' : verb())}</span> ${m.mode === 'signin' ? `<b data-heft="content">${esc(c.signIn)}</b>` : where(ctx, c.space)}${c.unavailable ? `<small data-text="meta">not now: ${esc(c.unavailable)}</small>` : c.why && m.mode !== 'remember' ? `<small data-text="meta">${esc(c.why)}</small>` : ''}</button></li>`).join('');
        const foot = m.mode === 'remember' ? `<button type="button" class="dk-btn dk-quiet" data-act="back">Back</button>`
          : m.mode === 'glance' ? `<button type="button" class="dk-btn dk-quiet" data-act="full">Open fully instead</button>`
          : m.mode === 'signin' ? '' : `<button type="button" class="dk-btn dk-quiet" data-act="always">Always for ${esc(site)}…</button>`; // Glance is the first choice only when nothing matched (state low): design note § 6, cut 2
        ctx.root.innerHTML = `<div class="rt-ask" data-mode="${esc(m.mode)}" aria-labelledby="rt-ask-h">
          <h2 id="rt-ask-h" tabindex="-1">${head}</h2>
          ${sub ? `<p class="rt-sub">${esc(sub)}</p>` : `<p class="rt-sub"><span data-heft="content">${esc(m.link.url)}</span> · from <span data-heft="content">${esc(m.link.app)}</span></p>`}
          <ul class="rt-cands" data-choice-set>${rows}</ul>
          ${m.help && m.mode !== 'remember' ? `<p class="rt-help" data-text="meta">${esc(m.help)}</p>` : ''}
          <div class="rt-foot">${foot}<span class="rt-grow"></span><button type="button" class="dk-btn dk-quiet" data-act="cancel">Cancel</button></div></div>`;
        ctx.root.querySelector('h2')?.focus();
      };
      const finish = text => { ctx.announce(text); m.link = null; ctx.root.innerHTML = ''; ctx.close(); };
      const pick = i => {
        const c = m.cands[i]; if (!c || c.unavailable) return;
        const site = m.link.site, name = whereText(ctx, c.space);
        if (m.mode === 'remember') { ctx.settings.set('routes', c.space, { site, toast: `Links from ${site} open in ${name} from now on` }); }
        if (c.space && ctx.shell.spaces.current() !== c.space) ctx.shell.spaces.activate(c.space);
        if (m.mode === 'glance') ctx.toast(`Opened as a Glance in ${name}`);
        finish(m.mode === 'remember' ? `Opened in ${name}; links from ${site} will open there from now on` : `Opened in ${name}${m.mode === 'once' ? ', this time only' : ''}`);
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], .rt-cand'); if (!b) return;
        if (b.dataset.i !== undefined) return pick(+b.dataset.i);
        const a = b.dataset.act;
        if (a === 'cancel') return finish('Nothing opened');
        if (a === 'always') { m.mode = 'remember'; return draw(); }
        if (a === 'back' || a === 'full') { m.mode = 'once'; return draw(); }
        if (a === 'glance') { m.mode = 'glance'; return draw(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const rows = [...ctx.root.querySelectorAll('.rt-cand')]; if (!rows.length) return;
        const i = rows.indexOf(document.activeElement); e.preventDefault();
        rows[i < 0 ? 0 : (i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
      }, { signal: ctx.signal });
      const scenario = s => {
        const P = M.pending; M.pending = null;
        m.mode = 'once'; m.help = ''; m.heading = ''; m.signIn = false;
        if (P && P.mode) { m.link = P; m.mode = P.mode === 'signin' ? 'signin' : P.mode; }
        else m.link = s === 'same' ? SC.tokio(ctx) : s === 'unavailable' ? SC.mail(ctx) : s === 'low' ? SC.calendar(ctx) : SC.figma(ctx);
        const L = m.link;
        if (s === 'same' || (P && P.mode === 'once' && !P.requested && s === 'same')) {
          m.cands = [cand('studio-halden', 'where you are'), cand(L.to, whyRule(L.rule, { site: false }))];
          m.help = 'Both are Studio spaces: same sign-ins, different windows.';
        } else if (s === 'unavailable') {
          m.cands = [cand(L.to, whyRule(L.rule, { site: false })), cand('halden-sso', null, { unavailable: `${ctx.data.profiles.find(p => p.id === 'halden')?.name ?? 'Halden'} is signed out` })];
        } else if (s === 'low') {
          m.mode = 'glance'; m.heading = 'Nothing matched this link.';
          m.cands = [cand('studio-general', null), cand('personal-general', null)];
        } else if (s === 'signin' || m.mode === 'signin') {
          m.mode = 'signin';
          const list = ctx.data.signInsByProfile?.[spaceOf(ctx, L.to)?.profile] ?? [];
          m.cands = list.slice(0, 3).map(si => cand(L.to, null, { signIn: si.name }));
        } else {
          m.cands = L.rule ? [cand(L.to, whyRule(L.rule, { site: false })), cand(P?.requested ?? 'personal-lisbon', 'the link asked for it')] : [cand('studio-general', null), cand('personal-general', null)];
          if (s === 'remember' || m.mode === 'remember') m.mode = 'remember';
        }
        draw();
      };
      return {
        setState(s) {
          if (s === 'closed') { m.link = null; ctx.root.innerHTML = ''; return routeTo(ctx, { to: 'studio-general' }); } // scene: General · Studio (R-23a-1)
          if (s === 'once') { m.link = null; ctx.root.innerHTML = ''; routeTo(ctx, { to: 'personal-general' }); ctx.announce(`Glance in ${whereText(ctx, 'personal-general')}, this time only. Nothing remembered.`); return; } // after the low-confidence question
          if (s === 'cancelled') { m.link = null; ctx.root.innerHTML = ''; routeTo(ctx, { to: 'studio-general' }); ctx.announce('Nothing opened. Nothing changed.'); return; } // the question came from a General-space link
          scenario(s);
        },
        update() { if (m.link) draw(); },
        onKey(c) {
          if (!m.link) return false;
          if (c === 'Escape') { if (m.mode === 'remember' || m.mode === 'glance') { m.mode = 'once'; draw(); } else finish('Nothing opened'); return true; }
          if (c === 'Tab' || c === 'Shift+Tab') { // the one surface that keeps focus: it is a decision about identity
            const f = [...ctx.root.querySelectorAll('h2, button')].filter(el => !el.hidden);
            const i = f.indexOf(document.activeElement);
            if (c === 'Tab' && (i === f.length - 1 || i < 0)) { f[1 % f.length]?.focus(); return true; }
            if (c === 'Shift+Tab' && i <= 1) { f[f.length - 1]?.focus(); return true; }
            return false;
          }
          return false;
        },
        unmount() {},
      };
    },
  });

  // ── 22 A link from another app: the Glance wears the sentence as its header ──
  Dunton.view({
    id: '22-external-link', variant: 'a', name: 'The route sentence', familiar: 'chrome', slot: 'overlay',
    states: [
      { id: 'general', label: 'Default · a Glance in General' }, { id: 'cue', label: 'First week · the one-time cue' }, { id: 'rule', label: 'A saved rule · announced' },
      { id: 'conflict', label: 'Conflict → asks (21)' }, { id: 'not-default', label: 'Dunton is not the default browser' }, { id: 'unsafe', label: 'Unsafe link · not opened' },
      { id: 'guest', label: 'Flagged link · guest preview (later)' }, { id: 'signin', label: 'Site sign-in preference (later)' }, { id: 'duplicate', label: 'Already open · brought forward' }, { id: 'no-main', label: 'Main window closed' },
    ],
    quietState: 'general', taskState: 'cue', settings: ['links.external', 'links.externalSpace'],
    keys: ['Escape'], windowKeys: ['Meta+W', 'Control+W'],
    mount(ctx) {
      const m = { link: null, cue: null, unsafe: false, guest: false, signIn: null, sheet: false };
      const asLabel = () => ctx.settings.labelOf('links.external', ctx.settings.get('links.external')).toLowerCase();
      const inSpace = () => { const v = ctx.settings.get('links.externalSpace'); return v === 'last-general' ? (m.link.to ?? 'studio-general') : v; };
      const draw = () => {
        const L = m.link; if (!L) { ctx.root.innerHTML = ''; return; }
        let head, actions = '';
        if (m.unsafe) { head = `From <span data-heft="content">${esc(L.app)}</span> · Not opened — the link has a password in it.`; actions = `<button type="button" class="dk-btn dk-quiet" data-act="no-password">Open without the password</button>`; }
        else if (m.guest) { head = `From <span data-heft="content">${esc(L.app)}</span> · Opened as a guest — the link came through a shortener you never used.`; actions = `<button type="button" class="dk-btn dk-quiet" data-act="open-general">Open in ${esc(whereText(ctx, 'personal-general'))}</button><button type="button" class="dk-btn dk-quiet" data-act="guest">Keep browsing as guest</button>`; }
        else if (L.rule) { head = `From <span data-heft="content">${esc(L.app)}</span> · ${sentence(ctx, { space: L.to, why: whyRule(L.rule), signIn: m.signIn })}`; actions = `${m.ruleChanged ? '' : '<button type="button" class="dk-btn dk-quiet" data-act="undo">Undo</button>'}<button type="button" class="dk-btn dk-quiet" data-act="change" aria-haspopup="menu" aria-label="Change rule for ${esc(L.site)}" data-setting-entry="routes">Change…</button>`; }
        else {
          const exAs = ctx.settings.explain('links.external'), exIn = ctx.settings.explain('links.externalSpace');
          head = `From <span data-heft="content">${esc(L.app)}</span> · Opened as <button type="button" class="rt-word" data-act="as" aria-haspopup="menu" aria-label="Links from other apps open as" title="${esc(exAs.text)}" data-setting="links.external">${esc(asLabel())}${icon('chevron', 12)}</button> in <button type="button" class="rt-word" data-act="in" aria-haspopup="menu" aria-label="Links from other apps open in" title="${esc(exIn.text)}" data-setting="links.externalSpace">${where(ctx, inSpace(), { signIn: m.signIn })}${icon('chevron', 12)}</button> — no rule for <span data-heft="content">${esc(L.site)}</span> yet`;
        }
        const cue = m.cue === 'first' ? `<p class="rt-cue" data-setting-entry="routes">Links from other apps open in General until you pick a space for a site. <button type="button" class="dk-link" data-act="once">Open once in…</button> <button type="button" class="dk-link" data-act="always">Always for ${esc(L.site)}…</button> <button type="button" class="dk-link" data-act="keep">Keep General</button></p>`
          : m.cue === 'default' ? `<p class="rt-cue">Dunton is not your default browser; links sent to it still open here. <button type="button" class="dk-link" data-act="make-default">Make it default</button> <button type="button" class="dk-link" data-act="keep">Not now</button></p>` : '';
        ctx.root.innerHTML = `<section class="rt-glance dk-sheet" data-f6-region aria-label="Glance from ${esc(L.app)}"><header class="rt-ghead"><span class="rt-text">${head}</span>${actions}<button type="button" class="dk-iconbtn" data-act="close" aria-label="Close">${icon('close', 16)}</button></header>${cue}<div class="rt-gpage"></div></section>`;
        const page = ctx.root.querySelector('.rt-gpage');
        if (m.sheet) page.append(ctx.contentRegion('system-sheet', { sheet: 'default-browser' }));
        else if (!m.unsafe) page.append(ctx.contentRegion('web-page', { site: L.siteKey, title: L.title, url: L.url }));
        else page.innerHTML = '<p class="rt-empty">Nothing was loaded.</p>';
        M.last = { ...announced(ctx, L, { undo: !!L.rule }), space: L.rule ? L.to : inSpace() };
      };
      const closeGlance = () => { ctx.shell.desktop(null); m.link = null; ctx.root.innerHTML = ''; ctx.announce('Glance closed'); if (ctx.summoned) ctx.close(); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act, L = m.link;
        if (a === 'close') return closeGlance();
        if (a === 'as') { const v = ctx.settings.get('links.external'); return ctx.openMenu([{ heading: `Links from other apps open as: ${ctx.settings.explain('links.external').text}` }, ...ctx.settings.values('links.external').map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === v, value: o.value, setting: 'links.external' }))], { at: b, label: 'Links from other apps open as', onPick: it => ctx.settings.set('links.external', it.value, { toast: `Links from other apps open as ${it.label.toLowerCase()}` }) }); }
        if (a === 'in') { const v = ctx.settings.get('links.externalSpace'); return ctx.openMenu([{ heading: `Links from other apps open in: ${ctx.settings.explain('links.externalSpace').text}` }, ...ctx.settings.values('links.externalSpace').map(o => ({ label: o.label, role: 'menuitemradio', checked: o.value === v, value: o.value, setting: 'links.externalSpace' }))], { at: b, label: 'Links from other apps open in', onPick: it => ctx.settings.set('links.externalSpace', it.value, { toast: `Links from other apps open in ${it.label}` }) }); }
        if (a === 'undo') { closeGlance(); return undoRoute(ctx, L); }
        if (a === 'change') return changeMenu(ctx, b, L, { after: () => { m.ruleChanged = true; draw(); } });
        if (a === 'once') { M.pending = { ...L, mode: 'once' }; return ctx.summon('21-route-conflict', 'cross') || undefined; }
        if (a === 'always') { M.pending = { ...L, mode: 'remember' }; return ctx.summon('21-route-conflict', 'remember') || undefined; }
        if (a === 'keep') { m.cue = null; return draw(); }
        if (a === 'make-default') { m.sheet = true; m.cue = null; return draw(); }
        if (a === 'no-password') { m.unsafe = false; return draw(); }
        if (a === 'open-general') { m.guest = false; m.link.to = 'personal-general'; return draw(); }
        if (a === 'guest') { m.guest = false; return ctx.toast('Browsing as a guest: no sign-ins, nothing kept'); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => { if (e.target.closest('[data-system-choice]')) { m.sheet = false; ctx.toast(e.target.closest('[data-system-choice]').dataset.systemChoice === 'dunton' ? 'Dunton is your default browser now' : 'Kept your current browser'); draw(); } }, { signal: ctx.signal });
      for (const id of ['links.external', 'links.externalSpace']) ctx.settings.on(id, () => m.link && draw());
      const stage = L => ctx.shell.desktop({ site: { Slack: 'slack', Mail: 'gmail', Linear: 'linear', Calendar: 'calendar' }[L.app] ?? 'slack', title: L.app, url: '' });
      return {
        setState(s) {
          m.cue = null; m.unsafe = false; m.guest = false; m.signIn = null; m.sheet = false; m.ruleChanged = false;
          const L = s === 'rule' ? SC.figma(ctx) : s === 'duplicate' ? SC.mail(ctx) : s === 'conflict' ? SC.figma(ctx) : s === 'unsafe' ? { ...SC.general(ctx), app: 'Mail' } : SC.general(ctx);
          if (s !== 'rule' && s !== 'duplicate') L.rule = null;
          m.link = L; stage(L);
          if (s === 'cue') m.cue = 'first';
          if (s === 'not-default') m.cue = 'default';
          if (s === 'unsafe') m.unsafe = true;
          if (s === 'guest') m.guest = true;
          if (s === 'signin') m.signIn = ctx.data.signInsByProfile?.studio?.find(x => x.default)?.name ?? null;
          if (s === 'rule' || s === 'duplicate') routeTo(ctx, L);
          draw();
          if (s === 'duplicate') ctx.toast('Already open here');
          if (s === 'conflict') { M.pending = { ...L, mode: 'once', requested: 'personal-lisbon' }; ctx.summon('21-route-conflict', 'cross'); }
          ctx.root.querySelector('.rt-ghead button')?.focus();
        },
        update() { if (m.link) draw(); },
        onKey(c) { if (!m.link) return false; if (c === 'Escape' || c === 'Meta+W' || c === 'Control+W') { closeGlance(); return true; } return false; },
        unmount() {},
      };
    },
  });

  // ── 24 Saved rules: every rule is the sentence in future tense; a settings list, grouped by destination ──
  Dunton.view({
    id: '24-route-rules', variant: 'a', name: 'The route sentence', familiar: 'chrome', slot: { default: 'page', 'deleted-profile': 'dialog' },
    states: [
      { id: 'empty', label: 'No rules' }, { id: 'list', label: 'Rule list · 6 rules' }, { id: 'detail', label: 'Rule detail' }, { id: 'edit', label: 'Editing · scope preview' },
      { id: 'paused', label: 'Paused rule' }, { id: 'unavailable', label: 'Target not available' }, { id: 'retired', label: 'Space removed · repair' },
      { id: 'deleted-profile', label: 'Profile deletion names its rules' }, { id: 'conflict', label: 'Two rules disagree' }, { id: 'last-fired', label: 'Last used · why did that open there' },
    ],
    quietState: 'empty', taskState: 'list', settings: ['routes'], keys: ['Escape'],
    mount(ctx) {
      const m = { rules: [], open: null, edit: null, test: '', retired: null, conflict: false, draft: null };
      const stateWord = r => (r.paused ? 'paused — would open here' : m.retired === r.space ? 'needs a new space' : r.unavailable ? `waits — ${r.unavailable}` : 'opens here');
      const scope = r => `${r.site}${r.path ?? ''}${r.path ? ' (and everything under it)' : ' (and everything under it)'}`;
      const lastUsed = r => (r.lastFired ? `last used ${r.lastFired.replace(/^Today/, 'today').replace(/^Yesterday/, 'yesterday')}` : 'never used yet');
      const groups = () => { const g = new Map(); for (const r of m.rules) { if (!g.has(r.space)) g.set(r.space, []); g.get(r.space).push(r); } return g; };
      const testResult = () => {
        if (!m.test) return '';
        const h = m.test.replace(/^https?:\/\//, '');
        const r = m.rules.find(x => !x.paused && h.startsWith(x.site + (x.path ?? ''))) ?? m.rules.find(x => !x.paused && h.startsWith(x.site));
        return r ? `Would open in ${whereText(ctx, r.space)} — rule for ${r.site}${r.path ?? ''}` : `Would open where you click it — no rule matches`;
      };
      const detail = r => `<div class="rt-detail">
        <p>${esc(scope(r))}<br>${sentence(ctx, { verb: 'Opens in', space: r.space })} · <span data-text="meta">saved by you ${esc(r.created)} · ${esc(lastUsed(r))}${r.lastFired ? ` from ${esc(ext(ctx, 'ext-1')?.app ?? 'Slack')}` : ''}</span></p>
        ${r.correction ? `<p data-text="meta">${esc(r.correction)}</p>` : ''}
        <p class="rt-acts"><button type="button" class="dk-btn" data-act="toggle" data-id="${esc(r.id)}">${r.paused ? 'Resume' : 'Pause'}</button><button type="button" class="dk-btn" data-act="edit" data-id="${esc(r.id)}">Change…</button><button type="button" class="dk-btn" data-act="delete" data-id="${esc(r.id)}">Delete</button></p></div>`;
      const editor = r => {
        const d = m.draft;
        return `<div class="rt-edit"><label>Site <input type="text" value="${esc(d.site)}" data-field="site" aria-label="Site"></label>
          <label>Opens in <select data-field="space" aria-label="Opens in">${ctx.shell.spaces.list().filter(s => s.id !== m.retired).map(s => `<option value="${esc(s.id)}"${s.id === d.space ? ' selected' : ''}>${esc(whereText(ctx, s.id))}</option>`).join('')}</select></label>
          <p class="rt-preview">Links from <b data-heft="content">${esc(d.site)}</b> and everything under it will open in ${where(ctx, d.space)}.</p>
          <p class="rt-acts"><button type="button" class="dk-btn dk-quiet" data-act="cancel-edit">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="save" data-id="${esc(r.id)}">Save</button></p></div>`;
      };
      const row = r => `<li class="rt-row${m.open === r.id ? ' is-open' : ''}">
        <button type="button" class="rt-rule" data-id="${esc(r.id)}" aria-expanded="${m.open === r.id}" aria-label="${esc(`${r.site}${r.path ?? ''}: ${stateWord(r)}${m.retired === r.space ? '' : ` · ${lastUsed(r)}`}`)}"><span data-heft="content">${esc(r.site)}${esc(r.path ?? '')}</span><span class="rt-rstate">${esc(stateWord(r))}${m.retired === r.space ? '' : ` <span data-text="meta">· ${esc(lastUsed(r))}</span>`}</span></button>
        ${m.retired === r.space ? `<button type="button" class="dk-btn dk-quiet" data-act="edit" data-id="${esc(r.id)}">Pick a space</button><button type="button" class="dk-btn dk-quiet" data-act="delete" data-id="${esc(r.id)}">Delete</button>` : `<button type="button" class="dk-iconbtn rt-more" data-act="more" data-id="${esc(r.id)}" aria-label="More for ${esc(r.site)}" aria-haspopup="menu">${icon('more', 16)}</button>`}
        ${m.open === r.id ? (m.edit === r.id ? editor(r) : detail(r)) : ''}</li>`;
      const conflictBlock = () => {
        if (!m.conflict) return '';
        const a = rule(ctx, 'rule-tokio'); const b = { id: 'rule-github-site', site: 'github.com', path: null, space: 'studio-halden', created: '19 Oct 2026' };
        return `<section class="rt-conflict" aria-labelledby="rt-c-h"><h2 id="rt-c-h">Two rules disagree</h2><p data-text="meta">A link to github.com/tokio-rs matches both. Keep one.</p>
          <ul class="rt-cands" data-choice-set>${[a, b].map(r => `<li><button type="button" class="rt-cand" data-act="keep" data-id="${esc(r.id)}"><span class="rt-verb">Keep:</span> <span data-heft="content">${esc(r.site)}${esc(r.path ?? '')}</span> ${sentence(ctx, { verb: 'opens in', space: r.space })}</button></li>`).join('')}</ul></section>`;
      };
      const draw = () => {
        const g = groups();
        const intro = `<p class="rt-intro">Links you click stay in the space you are in. Links from other apps open in General until you save a rule. Every rule is a sentence you can pause or delete.</p>`;
        const exAs = ctx.settings.explain('links.external'), exIn = ctx.settings.explain('links.externalSpace');
        const other = `<p class="rt-other">Links from other apps open as <b>${esc(exAs.label.toLowerCase())}</b> in <b>${esc(exIn.label)}</b> <span data-text="meta">· ${esc(exIn.source)}</span> <button type="button" class="dk-link" data-act="settings-other">Change</button></p>`;
        const test = `<p class="rt-test"><label>Test a link <input type="text" value="${esc(m.test)}" data-field="test" placeholder="https://" aria-label="Test a link"></label><span class="rt-testout" role="status">${esc(testResult())}</span></p>`;
        const list = m.rules.length ? [...g.entries()].map(([space, rs]) => `<section class="rt-group${m.retired === space ? ' is-retired' : ''}"><h2>${where(ctx, space)}${m.retired === space ? ' <span data-text="meta">— space removed</span>' : ` <span data-text="meta">${rs.length} ${rs.length === 1 ? 'site' : 'sites'}</span>`}</h2><ul>${rs.map(row).join('')}</ul></section>`).join('') : '';
        ctx.root.innerHTML = `<div class="rt-rules"><header><h1 tabindex="-1">Where links open</h1>${test}</header>${intro}${other}${conflictBlock()}${list}</div>`;
      };
      const toggleOpen = id => { m.open = m.open === id ? null : id; m.edit = null; draw(); ctx.root.querySelector(`.rt-rule[data-id="${id}"]`)?.focus(); };
      const moreMenu = (at, r) => ctx.openMenu([
        { heading: `${r.site}${r.path ?? ''}: ${r.paused ? 'paused' : 'opens in ' + whereText(ctx, r.space)} · ${r.site} only` },
        { label: r.paused ? 'Resume' : 'Pause', act: 'toggle' },
        { label: 'Stop opening here · ask each time', role: 'menuitemradio', checked: ctx.settings.get('routes', { site: r.site }) === 'ask', act: 'ask', setting: 'routes' },
        { label: 'Change…', act: 'edit' }, { label: 'Delete', act: 'delete' },
      ], { at, label: `More for ${r.site}`, onPick: it => act(it.act, r.id) });
      const act = (a, id) => {
        const r = m.rules.find(x => x.id === id);
        if (a === 'toggle' && r) { r.paused = !r.paused; ctx.toast(r.paused ? `Rule for ${r.site} paused. It is kept.` : `Rule for ${r.site} is on again`); return draw(); }
        if (a === 'ask' && r) return ctx.settings.set('routes', 'ask', { site: r.site, toast: `Links from ${r.site} will ask each time` });
        if (a === 'edit' && r) { m.open = id; m.edit = id; m.draft = { site: r.site + (r.path ?? ''), space: m.retired === r.space ? 'studio-general' : r.space }; draw(); return ctx.root.querySelector('[data-field="site"]')?.focus(); }
        if (a === 'delete' && r) { const i = m.rules.indexOf(r); m.rules.splice(i, 1); m.open = null; draw(); return ctx.toast(`Rule for ${r.site} deleted. Links from it open where you click them.`, { undo: () => { m.rules.splice(i, 0, r); draw(); } }); }
        if (a === 'save' && r) { const [site, ...rest] = m.draft.site.split('/'); r.site = site; r.path = rest.length ? '/' + rest.join('/') : null; r.space = m.draft.space; if (m.retired === r.space) m.retired = null; m.edit = null; draw(); return ctx.toast(`Links from ${r.site}${r.path ?? ''} open in ${whereText(ctx, r.space)} from now on`); }
        if (a === 'cancel-edit') { m.edit = null; return draw(); }
        if (a === 'keep') { m.conflict = false; draw(); return ctx.toast(id === 'rule-tokio' ? 'Kept the rule for github.com/tokio-rs. The other one is deleted.' : 'Kept the rule for github.com. The other one is deleted.'); }
        if (a === 'settings-other') return ctx.openSettings({ setting: 'links.externalSpace' });
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], .rt-rule'); if (!b) return;
        if (b.classList.contains('rt-rule')) return toggleOpen(b.dataset.id);
        if (b.dataset.act === 'more') return moreMenu(b, m.rules.find(x => x.id === b.dataset.id));
        act(b.dataset.act, b.dataset.id);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('contextmenu', e => { const b = e.target.closest('.rt-rule'); if (!b) return; e.preventDefault(); moreMenu(b, m.rules.find(x => x.id === b.dataset.id)); }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => {
        const f = e.target.dataset.field; if (!f) return;
        if (f === 'test') { m.test = e.target.value; ctx.root.querySelector('.rt-testout').textContent = testResult(); return; }
        if (f === 'site' || f === 'space') { m.draft[f] = e.target.value; const p = ctx.root.querySelector('.rt-preview'); if (p) p.innerHTML = `Links from <b data-heft="content">${esc(m.draft.site)}</b> and everything under it will open in ${where(ctx, m.draft.space)}.`; }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const rows = [...ctx.root.querySelectorAll('.rt-rule')]; const i = rows.indexOf(document.activeElement); if (i < 0) return;
        e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
      }, { signal: ctx.signal });
      for (const id of ['links.external', 'links.externalSpace', 'routes']) ctx.settings.on(id, () => ctx.state !== 'deleted-profile' && draw());
      return {
        setState(s) {
          m.rules = s === 'empty' ? [] : ctx.data.rules.map(r => ({ ...r }));
          m.open = null; m.edit = null; m.test = ''; m.retired = null; m.conflict = false;
          if (s === 'unavailable') { const r = m.rules.find(x => x.id === 'rule-confluence'); if (r) r.unavailable = `${ctx.data.profiles.find(p => p.id === 'halden')?.name ?? 'Halden'} is signed out`; }
          if (s === 'retired') m.retired = 'studio-runtime';
          if (s === 'conflict') m.conflict = true;
          if (s === 'detail') m.open = 'rule-tokio';
          if (s === 'last-fired') { m.open = 'rule-figma'; m.test = 'https://figma.com/design/k2Pq/Onboarding-v3'; }
          if (s === 'edit') { m.open = 'rule-figma'; m.edit = 'rule-figma'; m.draft = { site: 'figma.com', space: 'studio-halden' }; }
          if (s === 'deleted-profile') {
            const rs = m.rules.filter(r => spaceOf(ctx, r.space)?.profile === 'personal');
            ctx.root.innerHTML = `<div class="rt-ask rt-delete" aria-labelledby="rt-d-h"><h2 id="rt-d-h" tabindex="-1">Delete the Personal Profile?</h2>
              <p>Deleting Personal also deletes ${rs.length} rules: ${rs.map(r => `<b data-heft="content">${esc(r.site)}${esc(r.path ?? '')}</b>`).join(', ')}. Links from those sites will open where you click them.</p>
              <div class="rt-foot"><span class="rt-grow"></span><button type="button" class="dk-btn dk-quiet" data-act="cancel-delete">Cancel</button><button type="button" class="dk-btn" data-act="confirm-delete">Delete Personal and ${rs.length} rules</button></div></div>`;
            ctx.root.querySelector('h2')?.focus();
            ctx.root.querySelector('[data-act="cancel-delete"]').addEventListener('click', () => ctx.go('24-route-rules', { state: 'list' }), { signal: ctx.signal });
            ctx.root.querySelector('[data-act="confirm-delete"]').addEventListener('click', () => { ctx.toast(`Personal and ${rs.length} rules deleted`); ctx.go('24-route-rules', { state: 'list' }); }, { signal: ctx.signal });
            return;
          }
          draw();
        },
        update() { if (ctx.state !== 'deleted-profile') draw(); },
        onKey(c) {
          if (c === 'Escape') { if (ctx.state === 'deleted-profile') { ctx.go('24-route-rules', { state: 'list' }); return true; } if (m.edit) { m.edit = null; draw(); return true; } if (m.open) { const id = m.open; m.open = null; draw(); ctx.root.querySelector(`.rt-rule[data-id="${id}"]`)?.focus(); return true; } }
          return false;
        },
        unmount() {},
      };
    },
  });
})();
