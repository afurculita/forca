// Identity · A "Profile lines" (Fable). Views 12, 40, 41, 43 share this module. Design: NOTES-fable.md.
// One mechanism: every identity surface is a list of Profile lines (mark · name · account, spaces indented under it,
// one plain sentence of consequence). A sheet hung from the address field when a decision is due now (12 sign-in,
// 40 no space, 41 resume with no destination); a one-column Profiles page for everything managed later.
// Consequential acts (clear, retire, replace, delete) expand in place as a list of what will happen plus two buttons
// that repeat the object. Lists longer than seven show the five most recent plus Find (the seven rule).
// Founder decision 2026-10-28: a Persona is a "Sign-in"; creating something new first asks Profile or Sign-in.
(() => {
  const { esc, icon, mark, short, kbd } = DuntonKit;
  const V = { create: '12-create-profile', binding: '40-space-binding', groups: '41-profile-groups', isolation: '43-isolation' };
  const NAME = 'Profile lines';
  const SEVEN = 7;
  const HOSTS = { figma: 'figma.com', linear: 'linear.app', github: 'github.com', drive: 'drive.google.com', slack: 'slack.com', confluence: 'halden.atlassian.net', calendar: 'calendar.google.com', gmail: 'mail.google.com', youtube: 'youtube.com' };
  const SITES_WITH_PERMISSIONS = { studio: ['figma', 'linear', 'github', 'drive', 'slack', 'confluence', 'calendar', 'gmail', 'youtube'], personal: ['youtube', 'gmail', 'calendar', 'drive'], halden: ['confluence', 'slack'] };
  const CAMERA = { figma: 'Block', slack: 'Allow', confluence: 'Ask', gmail: 'Block' };

  // ── data helpers ──
  const byId = (list, id) => list.find(x => x.id === id);
  const stats = (ctx, pid) => ctx.data.profileStats?.[pid] ?? { windows: 1, tabs: 1, glanceArchive: 0, linkRules: 0, storage: '0 MB', permissions: 0, lastSession: null, downloads: 0 };
  const allProfiles = (ctx, m) => (m.many ? [...ctx.data.profiles, ...(ctx.data.manyProfiles ?? [])] : ctx.data.profiles).filter(p => !m.hidden.has(p.id) && p.id !== m.deleted);
  const profile = (ctx, m, id) => byId(ctx.data.profiles, id) ?? byId(ctx.data.manyProfiles ?? [], id) ?? (id === ctx.data.profileDraft?.id ? ctx.data.profileDraft : null);
  const spacesOf = (ctx, pid) => ctx.data.spaces.filter(s => s.profile === pid);
  const spacesOfProject = (ctx, projectId) => ctx.data.spaces.filter(s => s.project === projectId);
  const projectOf = (ctx, id) => byId(ctx.data.projects, id);
  const windowsOf = (ctx, s) => (ctx.data.views?.[s.id]?.length ? 1 : 0);
  const tabsOf = (ctx, s) => ctx.data.views?.[s.id]?.length ?? 0;
  const last = (ctx, s) => ({ 'studio-halden': '2 h ago', 'studio-halden-review': 'Thu 22 Oct', 'halden-staging': 'yesterday', 'studio-runtime': '25 min ago', 'personal-lisbon': 'yesterday', 'studio-general': 'today', 'personal-general': 'today', 'halden-sso': 'Fri 23 Oct' })[s.id] ?? 'today';
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const account = p => `<span class="id-account" data-heft="content">${esc(p.account)}</span>`;
  const managed = p => (p.managed ? `<span class="id-managed">managed by Halden Bank IT</span>` : '');
  const nameOf = p => `<b data-heft="content">${esc(p.name)}</b>`;

  // ── the Profile line: mark · name · account, then whatever goes under it ──
  function profileLine(p, { sub = '', actions = '', state = '', tag = 'div' } = {}) {
    return `<${tag} class="id-line${state ? ` id-line-${state}` : ''}" data-profile="${esc(p.id)}">
      <div class="id-line-head">${mark(p, 20)}<span class="id-line-name">${nameOf(p)}${state === 'unavailable' ? '<span class="id-state">not available right now</span>' : state === 'locked' ? '<span class="id-state">locked</span>' : ` ${account(p)}${managed(p) ? ` · ${managed(p)}` : ''}`}</span>${actions}</div>
      ${sub ? `<div class="id-line-sub">${sub}</div>` : ''}</${tag}>`;
  }
  const spaceLine = (ctx, s, { actions = '', note = '', retired = false, paused = false, isNew = false } = {}) =>
    `<div class="id-space${retired ? ' id-space-retired' : ''}" data-space="${esc(s.id)}"><span class="id-space-name" data-heft="content">${esc(s.name)}</span>
      <span class="id-space-meta" data-text="meta">${paused ? 'paused' : retired ? 'retired' : isNew ? 'new and empty' : s.project ? `last used ${last(ctx, s)}${windowsOf(ctx, s) ? ` · ${plural(windowsOf(ctx, s), 'window')}` : ''}` : 'ordinary browsing, no Project'}</span>${actions}${note ? `<p class="id-sentence">${note}</p>` : ''}</div>`;
  const btn = (act, label, { primary = false, quiet = false, aria = '', data = '', danger = false, setting = '' } = {}) =>
    `<button type="button" class="dk-btn${primary ? ' dk-primary' : ''}${quiet ? ' dk-quiet' : ''}${danger ? ' id-danger' : ''}" data-act="${esc(act)}"${aria ? ` aria-label="${esc(aria)}"` : ''}${setting ? ` data-setting="${esc(setting)}"` : ''} ${data}>${label}</button>`;
  const more = (act, label, data = '') => `<button type="button" class="dk-iconbtn" data-act="${esc(act)}" aria-label="${esc(label)}" aria-haspopup="menu" ${data}>${icon('more')}</button>`;
  const linkBtn = (act, label, data = '') => `<button type="button" class="dk-link" data-act="${esc(act)}" ${data}>${esc(label)}</button>`;
  const field = (id, label, value, { placeholder = '', type = 'text' } = {}) => `<label class="id-field"><span>${esc(label)}</span><input type="${type}" id="${esc(id)}" data-field="${esc(id)}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`;

  // ── the sheet (overlay slot): hung from the address field, over the page, never modal ──
  // Placement rule (API.md § 5b, D4): a picker or sheet is centred over the page; the frame keeps it placed.
  function placeSheet(ctx) {
    const box = ctx.root.querySelector('.id-sheet');
    if (box) ctx.shell.place(box, { sheet: true });
  }
  function sheet({ label, title, sub = '', body = '', options = [], foot = '', back = false }) {
    return `<section class="id-sheet dk-sheet" role="dialog" aria-modal="false" aria-label="${esc(label)}">
      <header class="id-sheet-head"><h2>${title}</h2>${back ? `<button type="button" class="dk-btn dk-quiet" data-act="back">${icon('back', 14)} Back</button>` : ''}</header>
      ${sub ? `<p class="id-sub">${sub}</p>` : ''}
      ${options.length ? `<div class="id-options" role="group" data-choice-set aria-label="${esc(label)}">${options.map(o => `<button type="button" class="id-option" data-act="${esc(o.act)}" ${o.data ?? ''}>${o.mark ?? ''}<span class="id-option-label">${o.label}</span>${o.note ? `<span class="id-option-note">${o.note}</span>` : ''}${o.kbd ? kbd(o.kbd) : ''}</button>`).join('')}</div>` : ''}
      ${body}
      ${foot ? `<footer class="id-sheet-foot" data-text="meta">${foot}</footer>` : ''}
    </section>`;
  }
  // Fix round: "managed by …" goes on the note line, so it is never cut at the end of the name line.
  const profileOption = (p, act, { note = '', data = '' } = {}) => ({ act, data: `data-profile="${esc(p.id)}" ${data}`, mark: mark(p, 18), label: `${nameOf(p)} <span class="id-account" data-heft="content">${esc(p.account)}</span>`, note: [note, managed(p)].filter(Boolean).join(' · ') });
  function arrowNav(root, signal) {
    root.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const set = e.target.closest('.id-options'); if (!set) return;
      const items = [...set.querySelectorAll('.id-option')]; const i = items.indexOf(e.target); if (i < 0) return;
      e.preventDefault(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
    }, { signal });
  }
  const focusFirst = (ctx, sel = '.id-option, .id-field input, h1[tabindex], h2[tabindex]') => { const el = ctx.root.querySelector(sel); el?.focus(); };

  // Profile list for "Another Profile…" and the no-space sheet: the seven rule above seven.
  function profileChoice(ctx, m, act, { exclude = null, note = () => '' } = {}) {
    let list = allProfiles(ctx, m).filter(p => p.id !== exclude);
    const q = (m.find ?? '').trim().toLowerCase();
    const many = list.length > SEVEN;
    if (many && q) list = list.filter(p => `${p.name} ${p.account}`.toLowerCase().includes(q));
    const shown = many && !q && !m.showAll ? [...list.filter(p => p.pinned), ...list.filter(p => !p.pinned)].slice(0, 5) : list;
    const find = many ? `<div class="id-find"><label><span class="id-sr">Find a Profile</span><input type="search" data-field="find" value="${esc(m.find ?? '')}" placeholder="Find a Profile" aria-label="Find a Profile"></label></div>` : '';
    const groups = many && m.grouped;
    const options = shown.map(p => profileOption(p, act, { note: note(p) }));
    const body = groups
      ? [...new Set(shown.map(p => p.group ?? ''))].map(g => `${g ? `<h3 class="id-group">${esc(g)}</h3>` : ''}<div class="id-options" role="group" data-choice-set aria-label="${esc(g || 'Profiles')}">${shown.filter(p => (p.group ?? '') === g).map(p => option(profileOption(p, act, { note: note(p) }))).join('')}</div>`).join('')
      : '';
    const all = many && !q && !m.showAll && list.length > shown.length ? `<p class="id-all">${linkBtn('show-all', `All ${list.length} Profiles`)}</p>` : '';
    return { find, options: groups ? [] : options, body: body + all };
  }
  const option = o => `<button type="button" class="id-option" data-act="${esc(o.act)}" ${o.data ?? ''}>${o.mark ?? ''}<span class="id-option-label">${o.label}</span>${o.note ? `<span class="id-option-note">${o.note}</span>` : ''}</button>`;

  // ═══════════════════════════════════════ 12 · Create a Profile (the sign-in sheet) ═══════════════════════════════════════
  function mountCreate(ctx) {
    const m = { step: 'offer', many: false, grouped: false, find: '', showAll: false, name: '', group: '', hidden: new Set(), deleted: null, closed: false, receipt: '' };
    const me = () => ctx.profile;
    const here = () => (ctx.space?.project ? `${esc(ctx.space.name)} · ${esc(short(me()))} · the space of this window` : `${esc(short(me()))} · ${account(me())} · the Profile of this window`);
    const ensureSignInTab = () => {
      if (ctx.shell.tabs.list().some(t => t.url?.startsWith('accounts.google.com'))) return;
      ctx.shell.tabs.open({ site: 'gmail', title: 'Sign in · Google Accounts', url: 'accounts.google.com/signin/v2/identifier' });
    };
    function draw() {
      const r = ctx.root;
      if (m.closed) { r.innerHTML = m.receipt ? `<div class="id-sheet id-receipt dk-sheet" role="status">${m.receipt}</div>` : ''; placeSheet(ctx); return; }
      let html;
      if (m.step === 'offer') {
        html = sheet({ label: `Sign-in on ${short(me())}`, title: `Keep this sign-in in ${esc(short(me()))}?`, sub: here(),
          options: [
            { act: 'stay', label: `Yes, stay in ${esc(short(me()))}`, kbd: '↵' },
            { act: 'existing', label: 'Another Profile…', note: 'opens this page in its own window' },
            { act: 'new', label: 'Something new…', note: 'a new Profile, or another account on this website' },
          ], foot: `${kbd('esc')} nothing changes` });
      } else if (m.step === 'existing') {
        const c = profileChoice(ctx, m, 'open-in', { exclude: me().id });
        html = sheet({ label: 'Open this page in another Profile', title: 'Open this page in', back: true, body: c.find + c.body + `<p class="id-sentence">It opens in that Profile’s General window. This window stays in ${esc(short(me()))}. Nothing is copied.</p>`, options: c.options });
      } else if (m.step === 'new') {
        const choices = ctx.data.createChoice ?? [];
        html = sheet({ label: 'What do you need?', title: 'What do you need?', back: true,
          options: choices.map(c => ({ act: `make-${c.id}`, label: esc(c.label), note: c.id === 'profile' ? 'a separate Profile: its own logins, history and extensions' : esc(c.sharedNote.replace('the Studio Profile', `the ${short(me())} Profile`)) })) });
      } else if (m.step === 'create') {
        const groupsExist = m.many;
        const name = m.name.trim();
        html = sheet({ label: 'New Profile', title: 'New Profile', back: true,
          body: `${field('id-name', 'Name', m.name, { placeholder: 'Freelance' })}${groupsExist ? `<label class="id-field"><span>Group</span><select data-field="group"><option value="">None</option>${[...new Set((ctx.data.manyProfiles ?? []).map(p => p.group))].map(g => `<option ${m.group === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>` : ''}
            <p class="id-sentence">It starts empty: no logins, passwords, extensions, history or site permissions come from ${esc(short(me()))}.</p>
            <p class="id-actions">${btn('create', `Create ${name ? esc(name) : 'it'} and open this page there`, { primary: true, data: name ? '' : 'disabled' })}</p>` });
      } else if (m.step === 'create-signin') {
        const name = m.name.trim();
        html = sheet({ label: 'New Sign-in', title: `New Sign-in on ${esc(short(me()))}`, back: true,
          body: `${field('id-name', 'Name it by its job', m.name, { placeholder: 'Admin, Client A, Viewer' })}
            <p class="id-sentence">Only the account on this website changes. Passwords, history and bookmarks stay ${esc(short(me()))}’s.</p>
            <p class="id-actions">${btn('create-signin', `Create Sign-in ${name ? esc(name) : ''} and sign in here`, { primary: true, data: name ? '' : 'disabled' })}</p>` });
      }
      r.innerHTML = html;
      placeSheet(ctx);
    }
    const closeWith = (announce, receipt = '') => { m.closed = true; m.receipt = receipt; draw(); ctx.announce(announce); };
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      const act = b.dataset.act;
      if (act === 'back') { m.step = m.step === 'create' || m.step === 'create-signin' ? 'new' : 'offer'; draw(); return focusFirst(ctx); }
      if (act === 'stay') return closeWith(`Still in ${short(me())}. Nothing changed.`);
      if (act === 'existing' || act === 'new') { m.step = act; draw(); return focusFirst(ctx); }
      if (act === 'make-profile') { m.step = 'create'; draw(); return focusFirst(ctx, 'input'); }
      if (act === 'make-sign-in') { m.step = 'create-signin'; draw(); return focusFirst(ctx, 'input'); }
      if (act === 'show-all') { m.showAll = true; draw(); return focusFirst(ctx); }
      if (act === 'open-in') {
        const p = profile(ctx, m, b.dataset.profile), general = spacesOf(ctx, p.id).find(s => !s.project);
        if (general) ctx.shell.spaces.activate(general.id);
        return closeWith(`Opened this page in ${p.name}, its own window. This window stays in ${short(me())}.`);
      }
      if (act === 'create') return created();
      if (act === 'create-signin') { const n = m.name.trim(); ctx.toast(`Signed in here as ${n} · ${short(me())}`); return closeWith(`Sign-in ${n} created on ${short(me())}. Signing in here as ${n}.`); }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('input', e => { const f = e.target.dataset.field; if (!f) return; if (f === 'find') { m.find = e.target.value; m.showAll = false; const el = e.target; draw(); const n = ctx.root.querySelector('[data-field="find"]'); n?.focus(); n?.setSelectionRange(el.value.length, el.value.length); return; }
      if (f === 'id-name') { m.name = e.target.value; const b = ctx.root.querySelector('[data-act^="create"]'); if (b) { b.disabled = !m.name.trim(); b.textContent = m.step === 'create' ? `Create ${m.name.trim() || 'it'} and open this page there` : `Create Sign-in ${m.name.trim()} and sign in here`; } return; }
      if (f === 'group') m.group = e.target.value; }, { signal: ctx.signal });
    ctx.root.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-field="id-name"]') && m.name.trim()) { e.preventDefault(); ctx.root.querySelector('[data-act^="create"]')?.click(); } }, { signal: ctx.signal });
    arrowNav(ctx.root, ctx.signal);
    ctx.shell.address.onMove(() => placeSheet(ctx));
    function created() {
      const name = m.name.trim() || ctx.data.profileDraft?.name || 'New Profile';
      const receipt = `<p>This window is now <b data-heft="content">${esc(name)}</b> · a new, empty Profile. ${esc(short(me()))}’s window stays as it was.</p>`;
      ctx.toast(`This window is ${name} · new, empty Profile`, { undo: () => { m.closed = false; m.step = 'create'; draw(); ctx.announce(`${name} removed. Back in ${short(me())}.`); } });
      closeWith(`${name} created and opened in its own window with this page. ${short(me())} is unchanged.`, receipt);
    }
    return {
      setState(s) {
        // The sign-in moment happens in everyday browsing: the Gmail tab lives in Studio's General space, and the quiet
        // state is that window as it was, one ordinary tab (rest rule, API § 11). The offer never comes from a Project space.
        if (ctx.shell.spaces.current() !== 'studio-general') ctx.shell.spaces.activate('studio-general');
        if (s !== 'quiet') ensureSignInTab();
        Object.assign(m, { closed: false, receipt: '', find: '', showAll: false, many: false, grouped: false, group: '' });
        m.step = { offered: 'offer', stay: 'offer', existing: 'existing', 'existing-many': 'existing', new: 'new', create: 'create', 'create-signin': 'create-signin', created: 'create', cancelled: 'offer' }[s] ?? 'offer';
        if (s === 'existing-many') { m.many = true; m.grouped = true; }
        if (s === 'create' || s === 'created') m.name = m.name || ctx.data.profileDraft?.name || 'Freelance';
        if (s === 'create-signin') m.name = m.name || 'Client B';
        draw();
        if (s === 'quiet') { m.closed = true; return draw(); }
        if (s === 'stay') return closeWith(`Still in ${short(me())}. Nothing changed.`);
        if (s === 'cancelled') return closeWith('Nothing changed.');
        if (s === 'created') return created();
        focusFirst(ctx);
        if (s === 'offered') ctx.announce(`Sign-in on ${short(me())}. Three choices.`);
      },
      update: draw,
      onKey(c) {
        if (c !== 'Escape' || m.closed) return false;
        if (m.step !== 'offer') { m.step = m.step === 'create' || m.step === 'create-signin' ? 'new' : 'offer'; draw(); focusFirst(ctx); return true; }
        closeWith('Nothing changed.'); if (ctx.summoned) ctx.close(); return true;
      },
      unmount() {},
    };
  }

  // ═══════════════════════════════════ 40 · 41 · 43 · the Profiles page and its sheets ═══════════════════════════════════
  const RESET = () => ({ screen: 'profiles', profile: 'studio', project: 'halden', only: null, expand: null, many: false, grouped: false, single: false, find: '', showAll: false, hidden: new Set(), unavailable: new Set(), locked: new Set(), retired: new Set(), replaced: null, repairFor: null, deleted: null, notice: '', nothing: false, gated: false, resume: false, resumeReceipt: '', sheet: null, pick: null, clear: { data: true, cache: false, history: false }, alsoFiles: false, unlock: false });

  function pageWrap(ctx, m, inner, { back = null, title = '', titleHtml = '', glyph = 'person' } = {}) {
    const backNav = back ? `<nav class="id-back"><button type="button" class="dk-link" data-act="${esc(back.act)}">${icon('back', 14)} ${esc(back.label)}</button></nav>` : '';
    // 40/a sits on the internal-page template (core/API.md "Internal pages"): one 760 px column, one title row with the
    // page glyph. The runner-up pages (41/a, 43/a) keep their own column, as the build rules ask.
    if (ctx.view.id === V.binding) return `<div class="dn-page id-tpl"><div class="dn-page-body">${backNav}
      ${titleHtml || `<header class="dn-page-title">${icon(glyph, 20)}<h1 tabindex="-1">${esc(title)}</h1></header>`}${inner}</div></div>`;
    return `<div class="id-page"><div class="id-col">${backNav}
      ${titleHtml || `<h1 tabindex="-1">${esc(title)}</h1>`}${inner}</div></div>`;
  }
  const sentence = t => `<p class="id-sentence">${t}</p>`;
  const row = (key, value, actions = '', expand = '') => `<div class="id-row"><span class="id-k">${esc(key)}</span><span class="id-v">${value}</span><span class="id-a">${actions}</span>${expand ? `<div class="id-expand">${expand}</div>` : ''}</div>`;

  // 41 · the Profiles page
  function profilesPage(ctx, m) {
    let list = allProfiles(ctx, m);
    const many = list.length > SEVEN;
    const q = m.find.trim().toLowerCase();
    if (many && q) list = list.filter(p => `${p.name} ${p.account}`.toLowerCase().includes(q));
    const shown = many && !q && !m.showAll ? [...list.filter(p => p.pinned), ...list.filter(p => !p.pinned && !p.group), ...list.filter(p => !p.pinned && p.group)].slice(0, 5) : list;
    const line = p => {
      if (m.unavailable.has(p.id)) return profileLine(p, { state: 'unavailable', sub: `${spacesOf(ctx, p.id).map(s => `<span data-heft="content">${esc(s.name)}</span> paused`).join(' · ')}${sentence('Its windows are paused until it is back. Nothing is moved to another Profile.')}`, actions: more('profile-menu', `More for ${p.name}`, `data-profile="${esc(p.id)}"`), tag: 'li' });
      if (m.locked.has(p.id)) return profileLine(p, { state: 'locked', actions: btn('open-locked', `Open with password`, { quiet: true, data: `data-profile="${esc(p.id)}"` }), tag: 'li' });
      return profileLine(p, { tag: 'li', sub: `<button type="button" class="id-line-open" data-act="open-profile" data-profile="${esc(p.id)}" aria-label="${esc(p.name)}: its page">${spacesOf(ctx, p.id).map(s => `<span data-heft="content">${esc(s.name)}</span>`).join(' · ') || 'General'}</button>${p.id === ctx.profile.id ? '<span class="id-here" data-text="meta">this window</span>' : ''}`, actions: more('profile-menu', `More for ${p.name}`, `data-profile="${esc(p.id)}"`) });
    };
    const groups = many && m.grouped ? [...new Set(shown.map(p => p.group ?? ''))] : [''];
    const body = groups.map(g => `${g ? `<h2 class="id-group">${esc(g)}</h2>` : ''}<ul class="id-list" data-choice-set aria-label="${esc(g || 'Profiles')}">${shown.filter(p => !m.grouped || !many || (p.group ?? '') === g).map(line).join('')}</ul>`).join('');
    const find = many ? `<div class="id-find"><input type="search" data-field="find" value="${esc(m.find)}" placeholder="Find a Profile" aria-label="Find a Profile"></div>` : '';
    const all = many && !q && !m.showAll && list.length > shown.length ? `<p class="id-all">${linkBtn('show-all', `All ${list.length} Profiles`)}</p>` : '';
    const groupNote = many && m.grouped ? sentence('Groups only sort this list. Profiles in a group stay fully separate.') : '';
    const notice = m.deleted ? `<p class="id-notice" role="status">${esc(profile(ctx, { hidden: new Set(), deleted: null, many: true }, m.deleted)?.name ?? 'The Profile')} was deleted. Nothing points to it any more.</p>` : '';
    const hidden = m.unlock ? `<div class="id-hidden-ask">${field('id-pass', 'Password for a hidden Profile', '', { type: 'password' })}${btn('unlock-hidden', 'Show it', { primary: true })}</div>` : '';
    const foot = `<p class="id-foot">${linkBtn('new', 'New Profile or Sign-in…')}<span class="id-foot-gap"></span>${linkBtn('hidden', 'Hidden spaces…')}</p>${hidden}`;
    return pageWrap(ctx, m, `${notice}${groupNote}${find}${body}${all}${foot}`, { title: 'Profiles' });
  }

  // 43 · one Profile's page
  function profilePage(ctx, m) {
    const p = profile(ctx, m, m.profile); const st = stats(ctx, p.id); const sp = spacesOf(ctx, p.id);
    const back = m.single ? null : { act: 'profiles', label: 'Profiles' };
    const head = `<header class="id-head">${mark(p, 28)}<h1 tabindex="-1">${nameOf(p)}</h1><span class="id-head-account">${account(p)}${managed(p) ? ` · ${managed(p)}` : ''}</span></header>`;
    if (m.unavailable.has(p.id)) {
      return pageWrap(ctx, m, `${head}${sentence(`${esc(p.name)} is not available right now. ${plural(st.windows, 'window').replace(/^(\d+) (window|windows)$/, (_, n, w) => `Its ${n} ${w} ${n === '1' ? 'is' : 'are'}`)} paused: no browsing, downloads or extensions until it is back. Nothing is moved to another Profile.`)}`, { back, titleHtml: ' ' });
    }
    if (m.locked.has(p.id)) {
      return pageWrap(ctx, m, `<header class="id-head">${mark(p, 28)}<h1 tabindex="-1">${nameOf(p)}</h1><span class="id-state">locked</span></header>
        ${sentence(`Everything of ${esc(short(p))} is locked together: its windows, tabs, Glances and what it would reopen.`)}
        <div class="id-hidden-ask">${field('id-pass', `Password for ${short(p)}`, '', { type: 'password' })}${btn('unlock', `Open ${short(p)}`, { primary: true })}</div>`, { back, titleHtml: ' ' });
    }
    const others = allProfiles(ctx, m).filter(x => x.id !== p.id).map(x => esc(short(x)));
    const scope = m.single ? `Your only Profile. Everything here belongs to ${esc(short(p))}.` : `Everything here belongs to ${esc(short(p))} only. ${others.length ? `${others.length <= 3 ? others.join(', ') : `The other ${others.length} Profiles`} ${others.length === 1 ? 'has' : 'have'} ${others.length === 1 ? 'its' : 'their'} own page${others.length === 1 ? '' : 's'}.` : ''}`;
    const sharing = sp.length > 1 ? `${['One', 'Two', 'Three', 'Four', 'Five'][sp.length - 1] ?? sp.length} windows, one set of logins, history and extensions.` : 'One window, one set of logins.';
    const spacesV = `${sp.map(s => `<span data-heft="content">${esc(s.name)}</span>`).join(' · ')}<br>${sharing}`;
    const spacesX = m.expand === 'spaces' ? sp.map(s => spaceLine(ctx, s, { paused: false })).join('') + sentence(`All ${sp.length} share ${esc(short(p))}’s logins, history, passwords, extensions and site permissions. There is no per-space copy of any of them.`) : '';
    const storageV = `${esc(st.storage)} · logins and site data 310 MB · cache 840 MB`;
    const clearX = m.expand === 'clear' ? `<p class="id-sentence">Clear from ${esc(short(p))}:</p><div class="id-checks">
        <label><input type="checkbox" data-field="clear-data" ${m.clear.data ? 'checked' : ''}> Logins and site data 310 MB — signs you out of 23 sites in all ${sp.length} ${esc(short(p))} window${sp.length === 1 ? '' : 's'}</label>
        <label><input type="checkbox" data-field="clear-cache" ${m.clear.cache ? 'checked' : ''}> Cache 840 MB</label>
        <label><input type="checkbox" data-field="clear-history" ${m.clear.history ? 'checked' : ''}> History</label></div>
        ${sentence(`${others.length ? others.slice(0, 2).join(' and ') : 'Other Profiles'} ${others.length === 1 ? 'is' : 'are'} not affected.`)}
        <p class="id-actions">${btn('clear-go', 'Clear what is ticked', { primary: true })}${btn('collapse', 'Keep', { quiet: true })}</p>` : '';
    const storageX = m.expand === 'storage' ? sentence('Logins and site data: what websites keep to know you (310 MB). Cache: copies of pages for speed (840 MB). The downloads list: names and dates only, 2 MB; the files are in your Downloads folder.') : '';
    const sites = SITES_WITH_PERMISSIONS[p.id] ?? [];
    const exts = p.extensions ?? [];
    const reopenV = m.nothing || !st.lastSession ? `Nothing to reopen for ${esc(short(p))}.` : `Last time, ${esc(short(p))} had ${plural(st.windows, 'window')} (${plural(st.tabs, 'tab')}) open · ${esc(st.lastSession)}`;
    const reopenA = m.nothing || !st.lastSession ? btn('new-window', `New window in ${esc(short(p))}`) : btn('reopen', `Reopen ${esc(short(p))}’s windows`);
    const reopenX = m.expand === 'reopen' ? sentence(`Only ${esc(short(p))}’s own windows come back, in ${esc(short(p))}. Nothing signs in again and the window you are in is not touched.`) : '';
    const fr = ctx.settings.explain('frame.profile');
    const col = ctx.settings.explain('profile.colour');
    const colOn = col.value === true;
    const privateRow = m.gated ? row('Private windows', `One shared set for ${esc(short(p))}, cleared when the last one closes. Guest windows belong to no Profile.`) : '';
    const signins = ctx.data.signInsByProfile?.[p.id] ?? [];
    const deleteX = m.expand === 'delete' ? deletePreflight(ctx, m, p) : '';
    const inner = `${head}${sentence(scope)}
      ${row('Spaces', spacesV, `${ctx.project ? btn('project', 'Where Projects browse') : ''}${btn('toggle-spaces', m.expand === 'spaces' ? 'Less' : 'More', { quiet: true, aria: m.expand === 'spaces' ? 'Less about the spaces' : 'More about the spaces' })}`, spacesX)}
      ${row('Browser frame', `<span data-setting-entry="frame.profile">${esc(fr.text)}</span>`, btn('frame', 'Change', { aria: `Browser frame for ${short(p)}: change` }))}
      ${row('Colour', `${esc(short(p))}’s colour on the frame: ${esc(col.label)} · ${esc(col.source)}`, btn('colour', colOn ? 'Turn off' : 'Turn on', { aria: `Profile colour on the frame: turn ${colOn ? 'off' : 'on'}`, setting: 'profile.colour' }))}
      ${signins.length ? row('Sign-ins', `${signins.map(s => `<span data-heft="content">${esc(s.name)}</span>`).join(', ')} · each is another account on a website; passwords, history and bookmarks stay ${esc(short(p))}’s`, btn('signins', 'Sign-ins')) : ''}
      ${row('Storage', storageV, `${btn('clear', 'Clear…')}`, clearX || storageX)}
      ${row('Sites', `${plural(sites.length, 'site has permissions', 'sites have permissions')} in ${esc(short(p))}`, btn('sites', 'Sites'))}
      ${row('Extensions', exts.length ? `${exts.length}, the same in every ${esc(short(p))} window${p.managed ? ' · locked by Halden Bank IT' : ''}` : 'None', btn('extensions', 'Extensions'))}
      ${row('History and downloads', `kept for ${esc(short(p))} only · files are in your Downloads folder`, `${btn('history', 'History')}${btn('downloads', 'Downloads')}`)}
      ${row('Reopening', reopenV, `${reopenA}`, reopenX)}
      ${privateRow}
      ${row('Protect', m.protect === 'locked' ? 'Locked' : m.protect === 'hidden' ? 'Hidden and locked' : 'Not locked', btn('protect', 'Lock settings'))}
      <p class="id-delete-line">${m.expand === 'delete' ? '' : linkBtn('delete', `Delete ${short(p)}…`)}</p>${deleteX}`;
    return pageWrap(ctx, m, inner, { back, titleHtml: ' ' });
  }

  function deletePreflight(ctx, m, p) {
    const st = stats(ctx, p.id); const sp = spacesOf(ctx, p.id);
    const projects = ctx.data.projects.filter(pr => sp.some(s => s.project === pr.id) && !pr.archived);
    return `<section class="id-preflight" aria-labelledby="id-del-h">
      <h2 id="id-del-h" tabindex="-1">Delete ${esc(short(p))}?</h2>
      ${sentence(`This cannot be undone. It removes from this Mac:`)}
      <ul class="id-consequences">
        <li>${esc(short(p))}’s logins, passwords, history, cache and site permissions (${esc(st.storage)})</li>
        <li>${plural(sp.length, 'space')} — ${sp.map(s => `<span data-heft="content">${esc(s.name)}</span>`).join(', ')} — ${st.windows ? `${plural(st.windows, 'window')} and ${plural(st.tabs, 'tab')} close` : 'no windows open'}</li>
        <li>${plural(st.glanceArchive, 'Glance archive')} and ${plural(st.linkRules, 'saved link rule')} that point to ${esc(short(p))}</li>
        <li>The note of which space each saved page came from (the page’s Project copy stays)</li>
      </ul>
      ${projects.length && ctx.project ? sentence(`${projects.map(pr => `<span data-heft="content">${esc(pr.name)}</span>`).join(' and ')} stay${projects.length === 1 ? 's' : ''} and will ask for a Profile next time.`) : ''}
      ${sentence(`Downloaded files stay in your Downloads folder.`)}
      ${st.downloads ? `<label class="id-check"><input type="checkbox" data-field="also-files" ${m.alsoFiles ? 'checked' : ''}> Also delete ${esc(short(p))}’s ${plural(st.downloads, 'downloaded file')}</label>` : ''}
      <p class="id-actions">${btn('delete-go', `Delete ${esc(short(p))} and everything listed`, { danger: true })}${btn('collapse', `Keep ${esc(short(p))}`, { primary: true })}</p>
    </section>`;
  }

  // 43 · sub-pages: Sites, Extensions, Sign-ins, Protect, History
  function sitesPage(ctx, m) {
    const p = profile(ctx, m, m.profile);
    let sites = SITES_WITH_PERMISSIONS[p.id] ?? [];
    const q = m.find.trim().toLowerCase();
    const many = sites.length > SEVEN;
    if (many && q) sites = sites.filter(k => HOSTS[k].includes(q));
    const shown = many && !q && !m.showAll ? sites.slice(0, 5) : sites;
    const micOf = host => ctx.settings.explain('site.permissions', { site: host });
    const lines = shown.map(k => { const host = HOSTS[k]; const mic = micOf(host); return `<li class="id-site"><span class="id-site-host" data-heft="content">${esc(host)}</span>
        <button type="button" class="dk-btn" data-act="mic" data-host="${esc(host)}" aria-haspopup="menu" aria-label="Microphone for ${esc(host)}: ${esc(mic.label)}" data-setting="site.permissions">Microphone · ${esc(mic.label)}</button>
        <span class="id-site-cam" data-text="meta">Camera · ${esc(CAMERA[k] ?? 'Ask')}</span></li>`; }).join('');
    const inner = `${sentence(`The same site may have other permissions in another Profile. That is fine; they are separate.`)}
      ${many ? `<div class="id-find"><input type="search" data-field="find" value="${esc(m.find)}" placeholder="Find a site" aria-label="Find a site"></div>` : ''}
      <ul class="id-list id-sites" data-choice-set aria-label="Sites with permissions">${lines}</ul>
      ${many && !q && !m.showAll && sites.length > shown.length ? `<p class="id-all">${linkBtn('show-all', `All ${sites.length} sites`)}</p>` : ''}`;
    return pageWrap(ctx, m, inner, { back: { act: 'profile', label: short(p) }, title: `Sites with permissions in ${short(p)}` });
  }
  function extensionsPage(ctx, m) {
    const p = profile(ctx, m, m.profile); const exts = p.extensions ?? [];
    const inner = `${sentence(p.managed ? `Managed by Halden Bank IT: extensions cannot be changed here.` : `On in every ${esc(short(p))} window. Not in other Profiles unless installed there too.`)}
      <ul class="id-list" aria-label="Extensions">${exts.map(x => `<li class="id-ext"><span data-heft="content">${esc(x)}</span><span data-text="meta">on</span></li>`).join('')}</ul>`;
    return pageWrap(ctx, m, inner, { back: { act: 'profile', label: short(p) }, title: `Extensions in ${short(p)}` });
  }
  function signinsPage(ctx, m) {
    const p = profile(ctx, m, m.profile); const list = ctx.data.signInsByProfile?.[p.id] ?? [];
    const inner = `${sentence(`A Sign-in is another account on a website, inside ${esc(short(p))}. Passwords, history, bookmarks, extensions and site permissions stay ${esc(short(p))}’s.`)}
      <ul class="id-list" data-choice-set aria-label="Sign-ins">${list.map(s => `<li class="id-signin"><span class="id-signin-name"><b data-heft="content">${esc(s.name)}</b> <span class="id-account" data-heft="content">${esc(s.account)}</span>${s.default ? ' <span data-text="meta">the Profile’s own account</span>' : ''}</span>
        ${s.note ? `<span class="id-signin-note" data-text="meta">${esc(s.note)}</span>` : ''}
        <span class="id-a">${s.default ? '' : btn('open-as', `Open as ${esc(s.name)}`, { data: `data-signin="${esc(s.id)}"` })}${more('signin-menu', `More for ${s.name}`, `data-signin="${esc(s.id)}"`)}</span></li>`).join('')}</ul>
      <p class="id-foot">${linkBtn('new', 'New Profile or Sign-in…')}</p>`;
    return pageWrap(ctx, m, inner, { back: { act: 'profile', label: short(p) }, title: `Sign-ins on ${short(p)}` });
  }
  function protectPage(ctx, m) {
    const p = profile(ctx, m, m.profile); const relock = ctx.settings.explain('protect.relockOnSwitch'); const RELOCK = 'Ask for Touch ID again when I switch spaces';
    const opt = (v, label) => `<button type="button" role="radio" aria-checked="${(m.protect ?? 'none') === v}" data-act="protect-set" data-value="${v}">${label}</button>`;
    const inner = `<div role="radiogroup" class="dk-seg id-protect-seg" aria-label="Protection" data-choice-set>${opt('none', 'Not locked')}${opt('locked', 'Locked')}${opt('hidden', 'Hidden and locked')}</div>
      ${sentence(`A lock protects ${esc(short(p))} from casual use of your Mac while it is open. It does not protect against anyone with your password, other programs, websites or the network. Downloaded files stay ordinary files.`)}
      ${m.protect && m.protect !== 'none' ? `${sentence(`Locks again when Dunton reopens, when the Mac sleeps or locks, and after 15 minutes away. ${m.protect === 'hidden' ? `Hidden: ${esc(short(p))} is absent from every list until you open it from “Hidden spaces”.` : ''}`)}` : ''}
      <div class="id-row id-row-plain"><span class="id-v">${RELOCK}<br><span data-text="meta">${esc(relock.label)} · ${esc(relock.source)}</span></span><span class="id-a"><button type="button" role="switch" class="dk-switch" aria-checked="${relock.value === true}" aria-label="${RELOCK}" data-act="relock" data-setting="protect.relockOnSwitch"></button></span></div>
      <p class="id-actions">${btn('lock-now', `Lock ${esc(short(p))} now`, { data: m.protect && m.protect !== 'none' ? '' : 'disabled' })}</p>`;
    return pageWrap(ctx, m, inner, { back: { act: 'profile', label: short(p) }, title: `Protect ${short(p)}` });
  }
  function historyPage(ctx, m) {
    const p = profile(ctx, m, m.profile); const sp = spacesOf(ctx, p.id).map(s => s.id);
    const items = (ctx.data.history ?? []).filter(h => sp.includes(h.space) || (p.id === 'halden' && !h.space)).slice(0, 5);
    const inner = `${sentence(`History in ${esc(short(p))} — all ${sp.length} of its spaces share it. Nothing from another Profile is here.`)}
      <ul class="id-list" aria-label="History">${items.map(h => `<li class="id-hist"><span data-heft="content">${esc(h.title)}</span><span data-text="meta">${esc(h.day)} · ${esc(h.at)}${h.space ? ` · in ${esc(byId(ctx.data.spaces, h.space)?.name ?? '')}` : ''}</span></li>`).join('')}</ul>
      <p class="id-foot">${linkBtn('open-history', 'Open History')}</p>`;
    return pageWrap(ctx, m, inner, { back: { act: 'profile', label: short(p) }, title: `History in ${short(p)}` });
  }

  // 40 · where one Project browses
  function projectPage(ctx, m) {
    const pr = projectOf(ctx, m.project);
    let spaces = spacesOfProject(ctx, pr.id).filter(s => !m.only || m.only.includes(s.id));
    if (m.replaced) spaces = [...spaces, m.replaced];
    const general = !spaces.length ? byId(ctx.data.spaces, pr.defaultSpace) : null;
    const byProfile = new Map();
    for (const s of spaces.length ? spaces : [general]) { if (!s) continue; const k = s.profile; byProfile.set(k, [...(byProfile.get(k) ?? []), s]); }
    const current = ctx.settings.explain('project.defaultSpace');
    const resumeSpace = (current.value === 'last' ? spaces.find(s => !m.retired.has(s.id)) : byId(ctx.data.spaces, current.value)) ?? general ?? spaces[0];
    const resumeLine = resumeSpace ? `Resume opens ${esc(short(byId(ctx.data.profiles, resumeSpace.profile)))} · <span data-heft="content">${esc(resumeSpace.name)}</span>. ${spaces.length > 1 ? 'Other spaces are not touched.' : ''}` : 'Nothing to resume into yet.';
    const values = ctx.settings.values('project.defaultSpace').filter(o => o.value === 'last' || spaces.some(s => s.id === o.value));
    const picker = m.resume ? `<div class="id-row id-row-plain" data-setting-entry="project.defaultSpace"><span class="id-v">${esc(current.label)} · ${esc(current.source)}</span><span class="id-a"><div role="radiogroup" class="dk-seg" aria-label="${esc(current.label)}" data-setting="project.defaultSpace" data-choice-set>${values.map(o => `<button type="button" role="radio" aria-checked="${o.value === current.value}" data-act="resume-pick" data-value="${esc(o.value)}">${esc(o.label)}</button>`).join('')}</div></span></div>` : '';
    const receipt = m.resumeReceipt ? `<p class="id-notice" role="status">${m.resumeReceipt}</p>` : '';
    const blocks = [...byProfile.entries()].map(([pid, list]) => {
      const p = byId(ctx.data.profiles, pid); const unavailable = m.unavailable.has(pid);
      const lines = list.map(s => {
        if (m.retired.has(s.id)) return spaceLine(ctx, s, { retired: true, note: `${plural(windowsOf(ctx, s), 'window')} closed, ${plural(1, 'link rule')} paused. ${btn('unretire', 'Bring back', { quiet: true, data: `data-space="${esc(s.id)}"` })}` });
        if (unavailable) return spaceLine(ctx, s, { paused: true });
        const isNew = m.replaced?.id === s.id;
        const verb = tabsOf(ctx, s) ? 'Resume' : 'Open'; // § 4: Resume goes back to where you were; Open a space with nothing to resume
        const acts = isNew ? '' : `${btn('open-space', verb, { data: `data-space="${esc(s.id)}"`, aria: `${verb} ${short(p)} · ${s.name}` })}${more('space-menu', `More for ${s.name}`, `data-space="${esc(s.id)}"`)}`;
        let note = '';
        if (m.repairFor === s.id && !m.replaced) note = repairForm(ctx, m, s, p);
        if (isNew) note = `New and empty. Open fresh copies of pages from <span data-heft="content">${esc(m.repairSource.name)}</span> here: ${btn('choose-pages', 'Choose pages…', { data: `data-space="${esc(s.id)}"` })} then ${btn('retire', `Retire ${esc(m.repairSource.name)} (${esc(short(byId(ctx.data.profiles, m.repairSource.profile)))})`, { data: `data-space="${esc(m.repairSource.id)}"` })}<br>Saved logins and history never move between Profiles.`;
        if (m.retireFor === s.id) note = `Retire <span data-heft="content">${esc(s.name)}</span>? Its ${plural(windowsOf(ctx, s), 'window')} (${plural(tabsOf(ctx, s), 'tab')}) close${windowsOf(ctx, s) === 1 ? 's' : ''}. 1 saved link rule and 3 Glance archives stop pointing here. Nothing is deleted.<br>${btn('retire-go', `Retire ${esc(s.name)}`, { danger: true, data: `data-space="${esc(s.id)}"` })}${btn('collapse', 'Keep', { quiet: true })}`;
        return spaceLine(ctx, s, { actions: acts, note, isNew });
      }).join('');
      const same = list.filter(s => !m.retired.has(s.id)).length > 1 && !unavailable ? sentence(`${['Two', 'Three', 'Four'][list.length - 2] ?? list.length} windows, one set of saved logins: both use ${esc(short(p))}’s.`) : '';
      const sub = `${lines}${same}${unavailable ? sentence(`Its windows are paused: no browsing, downloads or extensions until ${esc(short(p))} is back. Nothing is moved to another Profile.`) : ''}`;
      return profileLine(p, { sub, state: unavailable ? 'unavailable' : '' });
    }).join('');
    const inner = `${receipt}<p class="id-resume">${resumeLine}</p>${picker}
      ${sentence(general ? `No space of its own yet. It browses in ${esc(short(byId(ctx.data.profiles, general.profile)))} · General: ordinary browsing, no Project.` : 'Each space is a window of its own. Spaces on the same Profile share that Profile’s saved logins, history and extensions.')}
      ${blocks}
      <p class="id-foot">${linkBtn('add-space', 'Add a space on another Profile…')}</p>`;
    return pageWrap(ctx, m, inner, { back: { act: 'profiles', label: 'Profiles' }, title: `Where ${pr.name} browses` }); // the person glyph, as its tab (views.js)
  }
  function repairForm(ctx, m, s, p) {
    const others = ctx.data.profiles.filter(x => x.id !== p.id);
    return `Replace <span data-heft="content">${esc(s.name)}</span> (${esc(short(p))}) with a new space on
      <div class="id-options id-options-inline" role="group" data-choice-set aria-label="Profile for the new space">${others.map(o => option({ act: 'repair-pick', data: `data-profile="${esc(o.id)}" data-space="${esc(s.id)}"`, mark: mark(o, 16), label: `${nameOf(o)} <span class="id-account" data-heft="content">${esc(o.account)}</span>` })).join('')}</div>
      The new space starts empty. Saved logins and history never move between Profiles. ${btn('collapse', 'Keep things as they are', { quiet: true })}`;
  }

  // 40 no space · 41 resume needs a default: the sheet
  // One Profile picker (kit, OP7): mark · name · email, this window's Profile selected, Esc cancels (no Cancel row).
  function noSpaceRows(ctx, m) {
    const pr = projectOf(ctx, m.project);
    const retired = m.sheet === 'resume-default' ? spacesOfProject(ctx, pr.id).filter(s => m.retired.has(s.id)) : [];
    const general = spacesOf(ctx, ctx.profile.id).find(s => !s.project);
    return [
      ...retired.map(s => ({ space: s.id, value: `unretire:${s.id}`, note: `Bring back · ${short(byId(ctx.data.profiles, s.profile))}` })),
      ...ctx.data.profiles.map(p => ({ profile: p.id, value: `profile:${p.id}`, selected: p.id === ctx.profile.id })),
      ...(general ? [{ space: general.id, value: 'no-space', note: `No space yet · ordinary browsing in ${short(ctx.profile)}` }] : []),
    ];
  }
  function noSpaceSheet(ctx, m) {
    const pr = projectOf(ctx, m.project);
    const resume = m.sheet === 'resume-default';
    const title = resume ? `Which Profile should ${pr.name} resume in?` : `Which Profile should ${pr.name} browse with?`;
    const sub = resume ? 'Its last space was retired. Nothing opens until you choose.' : `It has no space yet. The new space is called “<span data-heft="content">${esc(pr.name)}</span>”; rename it later.`;
    return `<section class="id-sheet dk-sheet id-pick-sheet" aria-label="${esc(`Project · ${pr.name}`)}">${DuntonKit.picker({ id: 'id-pick', title, rows: noSpaceRows(ctx, m) })}<p class="id-sub">${sub}</p></section>`;
  }

  function mountPage(ctx, viewId) {
    let m = RESET();
    const current = () => profile(ctx, m, m.profile);
    let unbehave = null, lastKey = '';
    ctx.root.addEventListener('keydown', e => { lastKey = e.key; }, { capture: true, signal: ctx.signal });
    function draw() {
      const r = ctx.root;
      unbehave?.(); unbehave = null;
      if (m.sheet) {
        r.innerHTML = noSpaceSheet(ctx, m); placeSheet(ctx);
        const rows = noSpaceRows(ctx, m);
        // pickerBehave closes on Tab too; the sheet only closes on Esc (Tab stays a plain focus move).
        unbehave = DuntonKit.pickerBehave(r.querySelector('.dk-picker'), rows, { onPick: row => pickRow(row.value), onClose: () => { if (lastKey === 'Escape') closeSheet(); } });
        return;
      }
      const screens = { profiles: profilesPage, profile: profilePage, project: projectPage, sites: sitesPage, extensions: extensionsPage, signins: signinsPage, protect: protectPage, history: historyPage };
      r.innerHTML = (screens[m.screen] ?? profilesPage)(ctx, m);
    }
    const redraw = (focusSel = 'h1[tabindex]') => { draw(); focusFirst(ctx, focusSel); };
    function closeSheet() { m.sheet = null; m.screen = m.screen === 'profiles' && viewId === V.binding ? 'project' : m.screen; redraw(); ctx.announce('Nothing changed.'); }
    function pickRow(value) {
      const pr = projectOf(ctx, m.project);
      if (value === 'no-space') { const g = spacesOf(ctx, ctx.profile.id).find(s => !s.project); m.sheet = null; m.screen = 'project'; redraw(); if (g) ctx.shell.spaces.activate(g.id); return ctx.announce(`Browsing in ${short(ctx.profile)} · General. Nothing was remembered.`); }
      if (value.startsWith('unretire:')) { const sid = value.slice(9); m.retired.delete(sid); m.sheet = null; m.screen = 'project'; redraw(); return ctx.toast(`${byId(ctx.data.spaces, sid).name} is back`); }
      const np = byId(ctx.data.profiles, value.slice(8));
      const id = ctx.shell.spaces.create({ project: pr.id, profile: np.id, name: pr.name }) ?? spacesOfProject(ctx, pr.id).find(s => s.profile === np.id)?.id;
      m.sheet = null; m.screen = 'project'; m.only = null; redraw();
      if (id) ctx.shell.spaces.activate(id);
      return ctx.toast(`${pr.name} now browses in ${short(np)}`, { undo: () => { m.sheet = 'no-space'; redraw(); } });
    }
    const toProfile = id => { m.profile = id; m.screen = 'profile'; m.expand = null; m.find = ''; redraw(); };
    const announceUnavailable = () => ctx.announce(`${current().name} is not available right now. Its windows are paused.`);

    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
      const act = b.dataset.act, p = current(), pid = b.dataset.profile, sid = b.dataset.space;
      switch (act) {
        case 'profiles': m.screen = 'profiles'; m.expand = null; m.find = ''; return redraw();
        case 'profile': m.screen = 'profile'; m.expand = null; m.find = ''; return redraw();
        case 'open-profile': return toProfile(pid);
        case 'open-locked': return toProfile(pid);
        case 'show-all': m.showAll = true; return redraw('.id-list button, .id-site button');
        case 'new': m.screen = 'profiles'; return ctx.summon(V.create, 'new') || ctx.go(V.create, { state: 'new' });
        case 'hidden': m.unlock = true; return redraw('[data-field="id-pass"]');
        case 'unlock-hidden': m.hidden.delete('halden'); m.unlock = false; redraw(); return ctx.announce('Halden (client) is shown.');
        case 'unlock': m.locked.delete(p.id); redraw(); return ctx.announce(`${p.name} is open.`);
        case 'profile-menu': return ctx.openMenu([{ label: 'Open a window', act: 'win' }, { label: 'Pin to top', act: 'pin' }, { label: 'Put in a group…', act: 'group' }, { label: 'Rename', act: 'rename' }, 'separator', { label: `Delete ${short(profile(ctx, m, pid))}…`, act: 'del' }], { at: b, label: profile(ctx, m, pid).name, onPick: it => {
          if (it.act === 'del') { m.profile = pid; m.screen = 'profile'; m.expand = 'delete'; return redraw('#id-del-h'); }
          if (it.act === 'win') { const g = spacesOf(ctx, pid).find(s => !s.project); if (g) ctx.shell.spaces.activate(g.id); return; }
          ctx.toast({ pin: `${profile(ctx, m, pid).name} pinned to the top`, group: 'Groups only sort the list', rename: 'Rename: type the new name' }[it.act] ?? 'Done');
        } });
        case 'toggle-spaces': m.expand = m.expand === 'spaces' ? null : 'spaces'; return redraw(`[data-act="toggle-spaces"]`);
        case 'clear': m.expand = 'clear'; return redraw('[data-field="clear-data"]');
        case 'clear-go': { const what = [m.clear.data && 'logins and site data', m.clear.cache && 'cache', m.clear.history && 'history'].filter(Boolean).join(', ');
          m.expand = null; redraw('[data-act="clear"]'); return ctx.toast(`Cleared ${what || 'nothing'} from ${short(p)}${m.clear.data ? ' · signed out of 23 sites' : ''}`); }
        case 'collapse': m.expand = null; m.repairFor = null; m.retireFor = null; return redraw(m.screen === 'profile' ? 'h1[tabindex]' : 'h1[tabindex]');
        case 'sites': m.screen = 'sites'; m.find = ''; m.showAll = false; return redraw();
        case 'extensions': m.screen = 'extensions'; return redraw();
        case 'signins': m.screen = 'signins'; return redraw();
        case 'protect': m.screen = 'protect'; return redraw();
        case 'history': m.screen = 'history'; return redraw();
        case 'open-history': return ctx.go('60-history', {});
        case 'downloads': return ctx.go('61-downloads', {});
        case 'project': m.screen = 'project'; m.project = ctx.project?.id ?? 'halden'; m.only = null; return redraw();
        case 'reopen': return ctx.toast(`${short(p)}’s ${plural(stats(ctx, p.id).windows, 'window')} are back. This window was not touched.`);
        case 'new-window': { const g = spacesOf(ctx, p.id).find(s => !s.project); if (g) ctx.shell.spaces.activate(g.id); return; }
        case 'frame': { const ex = ctx.settings.explain('frame.profile');
          return ctx.openMenu([{ heading: `Browser frame for ${short(p)}: ${ex.text}` }, ...ctx.settings.values('frame').map(o => ({ label: `${o.label} for ${short(p)}`, role: 'menuitemradio', checked: ex.value === o.value, value: o.value, setting: 'frame.profile' }))], { at: b, label: `Browser frame for ${short(p)}`, onPick: it => ctx.settings.set('frame.profile', it.value, { scope: 'profile', toast: `${it.label.replace(` for ${short(p)}`, '')} for ${short(p)}` }) }); }
        case 'colour': { const on = ctx.settings.get('profile.colour') === true; return ctx.settings.set('profile.colour', !on, { scope: 'profile', toast: on ? `${short(p)}’s colour on the frame is off` : `${short(p)}’s colour on the frame is on` }); }
        case 'mic': { const host = b.dataset.host; const ex = ctx.settings.explain('site.permissions', { site: host });
          const words = { allow: 'Allow the microphone', ask: 'Ask about the microphone', block: 'Block the microphone' };
          return ctx.openMenu([{ heading: `Microphone for ${host}: ${ex.text}` }, ...ctx.settings.values('site.permissions').map(o => ({ label: words[o.value] ?? o.label, role: 'menuitemradio', checked: ex.value === o.value, value: o.value, setting: 'site.permissions' }))], { at: b, label: `Microphone for ${host}`, onPick: it => ctx.settings.set('site.permissions', it.value, { site: host, toast: `Microphone for ${host}: ${ctx.settings.labelOf('site.permissions', it.value)}` }) }); }
        case 'protect-set': m.protect = b.dataset.value; redraw(`[data-act="protect-set"][data-value="${b.dataset.value}"]`); return ctx.announce(m.protect === 'none' ? `${short(p)} is not locked.` : m.protect === 'locked' ? `${short(p)} will lock.` : `${short(p)} will be hidden and locked.`);
        case 'relock': { const on = ctx.settings.get('protect.relockOnSwitch') === true; return ctx.settings.set('protect.relockOnSwitch', !on, { scope: 'profile', toast: on ? 'Touch ID is not asked again when you switch spaces' : 'Touch ID is asked again when you switch spaces' }); }
        case 'lock-now': m.locked.add(p.id); m.screen = 'profile'; redraw(); return ctx.announce(`${short(p)} is locked.`);
        case 'open-as': { const s = (ctx.data.signInsByProfile?.[p.id] ?? []).find(x => x.id === b.dataset.signin); return ctx.toast(`Opened as ${s.name} · ${short(p)}`); }
        case 'signin-menu': { const s = (ctx.data.signInsByProfile?.[p.id] ?? []).find(x => x.id === b.dataset.signin);
          return ctx.openMenu([{ label: `Open as ${s.name}`, act: 'open' }, { label: 'Sign out everywhere in this one', act: 'out', note: `Only ${s.name}’s accounts; the others stay signed in` }, 'separator', { label: `Delete Sign-in ${s.name}…`, act: 'del', note: 'Its accounts sign out; passwords and history stay' }], { at: b, label: s.name, onPick: it => ctx.toast(it.act === 'out' ? `Signed out everywhere as ${s.name}` : it.act === 'del' ? `Sign-in ${s.name} deleted` : `Opened as ${s.name} · ${short(p)}`) }); }
        case 'delete': m.expand = 'delete'; return redraw('#id-del-h');
        case 'delete-go': { m.deleted = p.id; m.expand = null; m.screen = 'profiles'; redraw(); return ctx.announce(`${p.name} was deleted. Nothing points to it any more.`); }
        // 40
        case 'open-space': { const sp = byId(ctx.data.spaces, sid); const res = ctx.shell.spaces.activate(sp.id); if (res && !res.windowChanged) ctx.announce(`${sp.name} is in front.`); return; }
        case 'space-menu': { const sp = byId(ctx.data.spaces, sid);
          return ctx.openMenu([{ label: tabsOf(ctx, sp) ? 'Resume' : 'Open', act: 'open' }, { label: 'Make this the resume space', act: 'resume', setting: 'project.defaultSpace' }, { label: 'Rename', act: 'rename' }, 'separator', { label: 'Replace with a space on another Profile…', act: 'repair' }, { label: 'Retire this space…', act: 'retire' }], { at: b, label: sp.name, onPick: it => {
            if (it.act === 'open') return ctx.shell.spaces.activate(sp.id);
            if (it.act === 'resume') return ctx.settings.set('project.defaultSpace', sp.id, { scope: 'project', toast: `${projectOf(ctx, m.project).name} resumes in ${sp.name}` });
            if (it.act === 'repair') { m.repairFor = sp.id; m.retireFor = null; return redraw('.id-options-inline .id-option'); }
            if (it.act === 'retire') { m.retireFor = sp.id; m.repairFor = null; return redraw('[data-act="retire-go"]'); }
            ctx.toast('Rename: type the new name');
          } }); }
        case 'repair-pick': { const src = byId(ctx.data.spaces, sid), np = byId(ctx.data.profiles, pid);
          m.repairSource = src; m.replaced = { id: `${src.id}-on-${np.id}`, name: `${src.name} (${short(np)})`, profile: np.id, project: src.project }; m.repairFor = null; redraw('[data-act="choose-pages"]');
          return ctx.toast(`${m.replaced.name} made on ${short(np)} · empty`, { undo: () => { m.replaced = null; m.repairSource = null; redraw(); } }); }
        case 'choose-pages': { const src = m.repairSource; const titles = (ctx.data.views?.[src.id] ?? []).slice(0, 5);
          return ctx.openMenu([{ heading: `Fresh copies in ${m.replaced.name}` }, ...titles.map(v => ({ label: v.title, role: 'menuitemcheckbox', checked: false, act: 'page' }))], { at: b, label: 'Choose pages', onPick: it => { ctx.toast(`Opened a fresh copy of ${it.label} in ${m.replaced.name}`); return true; } }); }
        case 'retire': m.retireFor = sid; return redraw('[data-act="retire-go"]');
        case 'retire-go': { const sp = byId(ctx.data.spaces, sid); m.retired.add(sid); m.retireFor = null; redraw();
          return ctx.toast(`${sp.name} retired · ${plural(windowsOf(ctx, sp), 'window')} closed`, { undo: () => { m.retired.delete(sid); redraw(); } }); }
        case 'unretire': { m.retired.delete(sid); redraw(); return ctx.toast(`${byId(ctx.data.spaces, sid).name} is back`); }
        case 'add-space': m.sheet = 'no-space'; return redraw();
        case 'resume-pick': return ctx.settings.set('project.defaultSpace', b.dataset.value, { scope: 'project', toast: `${projectOf(ctx, m.project).name} opens in ${ctx.settings.labelOf('project.defaultSpace', b.dataset.value)}` });
        case 'back': m.sheet = null; return redraw();
      }
    }, { signal: ctx.signal });
    ctx.root.addEventListener('input', e => {
      const f = e.target.dataset.field; if (!f) return;
      if (f === 'find') { const v = e.target.value; m.find = v; m.showAll = false; draw(); const n = ctx.root.querySelector('[data-field="find"]'); n?.focus(); n?.setSelectionRange(v.length, v.length); return; }
      if (f.startsWith('clear-')) m.clear[f.slice(6)] = e.target.checked;
      if (f === 'also-files') m.alsoFiles = e.target.checked;
    }, { signal: ctx.signal });
    arrowNav(ctx.root, ctx.signal);
    ctx.shell.address.onMove(() => placeSheet(ctx));
    for (const id of ['frame.profile', 'profile.colour', 'site.permissions', 'protect.relockOnSwitch', 'project.defaultSpace']) ctx.settings.on(id, () => draw());

    const STATE = {
      [V.binding]: {
        'no-space': () => { m.sheet = 'no-space'; m.project = 'talk'; },
        'one-space': () => { m.screen = 'project'; m.only = ['studio-halden']; },
        several: () => { m.screen = 'project'; },
        general: () => { m.screen = 'project'; m.project = 'talk'; },
        unavailable: () => { m.screen = 'project'; m.unavailable.add('halden'); },
        repair: () => { m.screen = 'project'; m.repairFor = 'studio-halden'; },
        retired: () => { m.screen = 'project'; m.retired.add('studio-halden'); },
        'delete-preflight': () => { m.screen = 'profile'; m.expand = 'delete'; },
        deleted: () => { m.deleted = 'studio'; },
      },
      [V.groups]: {
        single: () => { m.screen = 'profile'; m.single = true; },
        few: () => {},
        many: () => { m.many = true; },
        grouped: () => { m.many = true; m.grouped = true; },
        resume: () => { m.screen = 'project'; m.resume = true; },
        'resume-default': () => { m.sheet = 'resume-default'; m.project = 'talk'; },
        'other-spaces': () => { m.screen = 'project'; m.resumeReceipt = `Resumed Studio · <span data-heft="content">KYC flow</span>. <span data-heft="content">Bank review</span> and <span data-heft="content">Staging</span> were not touched.`; },
        'profile-resume': () => { m.screen = 'profile'; m.expand = 'reopen'; },
        nothing: () => { m.screen = 'profile'; m.profile = 'personal'; m.nothing = true; },
        unavailable: () => { m.unavailable.add('halden'); },
        deletion: () => { m.screen = 'profile'; m.expand = 'delete'; },
      },
      [V.isolation]: {
        scoped: () => { m.screen = 'profile'; },
        'shared-spaces': () => { m.screen = 'profile'; m.expand = 'spaces'; },
        storage: () => { m.screen = 'profile'; m.expand = 'storage'; },
        clear: () => { m.screen = 'profile'; m.expand = 'clear'; },
        permissions: () => { m.screen = 'sites'; },
        extensions: () => { m.screen = 'extensions'; },
        history: () => { m.screen = 'history'; },
        restore: () => { m.screen = 'profile'; m.expand = 'reopen'; },
        private: () => { m.screen = 'profile'; m.gated = true; },
        'sign-ins': () => { m.screen = 'signins'; },
        protect: () => { m.screen = 'protect'; m.protect = 'locked'; },
        locked: () => { m.screen = 'profile'; m.locked.add('studio'); m.protect = 'locked'; },
        hidden: () => { m.screen = 'profiles'; m.hidden.add('halden'); },
        unavailable: () => { m.screen = 'profile'; m.profile = 'halden'; m.unavailable.add('halden'); },
        'delete-preflight': () => { m.screen = 'profile'; m.expand = 'delete'; },
        deleted: () => { m.deleted = 'studio'; },
      },
    }[viewId];

    return {
      setState(s) {
        m = RESET();
        m.profile = ctx.profile?.id ?? 'studio';
        m.project = ctx.project?.id ?? 'halden';
        (STATE[s] ?? STATE[Object.keys(STATE)[0]])();
        if (m.screen === 'profile' && !profile(ctx, m, m.profile)) m.profile = 'studio';
        draw();
        if (m.sheet) { ctx.announce(`${projectOf(ctx, m.project).name}: which Profile should it browse with? Nothing opens until you choose.`); return; }
        if (m.expand === 'delete') { focusFirst(ctx, `[data-act="collapse"]`); return; }
        if (m.unavailable.has(m.profile) && m.screen === 'profile') announceUnavailable();
        focusFirst(ctx);
      },
      update: draw,
      onKey(c) {
        if (c !== 'Escape') return false;
        if (m.sheet) { closeSheet(); return true; }
        if (m.expand || m.repairFor || m.retireFor || m.unlock) { m.expand = null; m.repairFor = null; m.retireFor = null; m.unlock = false; redraw(); return true; }
        return false;
      },
      unmount() {},
    };
  }

  // ═══════════════════════════════════════════════ registration ═══════════════════════════════════════════════
  const FRAMES = ['strip', 'vtabs', 'onerow', 'sidebar'];
  Dunton.view({
    id: V.create, variant: 'a', name: NAME, familiar: 'chrome', slot: 'overlay', frames: FRAMES, keys: ['Escape'],
    states: [
      { id: 'quiet', label: 'Browsing · no sign-in in front' }, { id: 'offered', label: 'Offered at the sign-in moment' }, { id: 'stay', label: 'Continue in current named space' },
      { id: 'existing', label: 'Choose existing' }, { id: 'existing-many', label: 'Choose existing · 15 Profiles, grouped' },
      { id: 'new', label: 'Something new: Profile or Sign-in?' }, { id: 'create', label: 'Create a Profile' }, { id: 'create-signin', label: 'Create a Sign-in' },
      { id: 'created', label: 'Created' }, { id: 'cancelled', label: 'Cancelled' },
    ],
    quietState: 'quiet', taskState: 'offered',
    mount: mountCreate,
  });
  Dunton.view({
    id: V.binding, variant: 'a', name: NAME, familiar: 'chrome', frames: FRAMES, keys: ['Escape'],
    slot: { default: 'page', 'no-space': 'overlay' },
    states: [
      { id: 'one-space', label: 'One space' }, { id: 'no-space', label: 'No Project space (the sheet)' }, { id: 'several', label: 'Several spaces · two share Studio' },
      { id: 'general', label: 'General space' }, { id: 'unavailable', label: 'Temporarily unavailable' }, { id: 'repair', label: 'Wrong-Profile repair' },
      { id: 'retired', label: 'Retired' }, { id: 'delete-preflight', label: 'Profile deletion preflight' }, { id: 'deleted', label: 'Profile deleted' },
    ],
    quietState: 'one-space', taskState: 'no-space',
    mount: ctx => mountPage(ctx, V.binding),
  });
  Dunton.view({
    id: V.groups, variant: 'a', name: NAME, familiar: 'chrome', frames: FRAMES, keys: ['Escape'],
    slot: { default: 'page', 'resume-default': 'overlay' },
    settings: ['project.defaultSpace'],
    states: [
      { id: 'few', label: 'Few Profiles' }, { id: 'single', label: 'Single Profile' }, { id: 'many', label: 'Many Profiles (15)' }, { id: 'grouped', label: 'Grouped' },
      { id: 'resume', label: 'Project resume available' }, { id: 'resume-default', label: 'Project resume needs a default' }, { id: 'other-spaces', label: 'Other Project spaces' },
      { id: 'profile-resume', label: 'Profile resume available' }, { id: 'nothing', label: 'Nothing to resume' }, { id: 'unavailable', label: 'Temporary Profile unavailability' }, { id: 'deletion', label: 'Deletion' },
    ],
    quietState: 'few', taskState: 'resume',
    mount: ctx => mountPage(ctx, V.groups),
  });
  Dunton.view({
    id: V.isolation, variant: 'a', name: NAME, familiar: 'chrome', frames: FRAMES, keys: ['Escape'], slot: 'page',
    settings: ['site.permissions', 'protect.relockOnSwitch', 'profile.colour', 'frame.profile'],
    states: [
      { id: 'scoped', label: 'Scoped list' }, { id: 'shared-spaces', label: 'Same-Profile spaces' }, { id: 'storage', label: 'Storage usage' }, { id: 'clear', label: 'Clear data' },
      { id: 'permissions', label: 'Permissions' }, { id: 'extensions', label: 'Extensions' }, { id: 'history', label: 'History and downloads' }, { id: 'restore', label: 'Session restore' },
      { id: 'private', label: 'Ephemeral contexts (later, gated)' }, { id: 'sign-ins', label: 'Sign-ins' }, { id: 'protect', label: 'Protected Profile (later, gated)' },
      { id: 'locked', label: 'Locked Profile' }, { id: 'hidden', label: 'Hidden and locked Profile' }, { id: 'unavailable', label: 'Temporarily unavailable Profile' },
      { id: 'delete-preflight', label: 'Profile deletion preflight' }, { id: 'deleted', label: 'Profile deleted' },
    ],
    quietState: 'scoped', taskState: 'clear',
    mount: ctx => mountPage(ctx, V.isolation),
  });

  // The Project button menu: "Resume <Profile> · <space>" and the way to 40 (integrator answer R-a2: a menu hook from 41).
  Dunton.frameHook({ view: V.groups, variant: 'a', hook: 'menu', menu: 'project',
    items: info => {
      if (!info.project) return [];
      const sp = info.data.spaces.find(s => s.id === info.project.defaultSpace), p = sp && info.data.profiles.find(x => x.id === sp.profile);
      return [sp && sp.project ? { label: `Resume ${short(p)} · ${sp.name}`, act: 'resume' } : { label: 'Choose where this Project browses…', act: 'where' }, { label: 'Where this Project browses', act: 'where' }].filter(Boolean);
    },
    onPick: (it, info) => { if (it.act === 'resume') info.go(V.groups, { state: 'other-spaces' }); else info.go(V.binding, { state: it.act === 'where' && !info.project?.defaultSpace ? 'no-space' : 'several' }); } });
  Dunton.command({ id: 'fable-identity:profiles', label: 'Profiles', need: ['my Profiles', 'delete a Profile', 'clear data for a Profile', 'which Profile am I in'], run: ctx => ctx.go(V.groups, { state: 'few' }) });
  Dunton.command({ id: 'fable-identity:where-browses', project: true, label: 'Where this Project browses', need: ['which space this Project opens in', 'where this Project browses', 'wrong Profile for this Project'], run: ctx => ctx.go(V.binding, { state: 'several' }) });
})();
