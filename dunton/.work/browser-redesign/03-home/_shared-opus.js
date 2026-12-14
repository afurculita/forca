// Opus wave · 03 New Tab Project Home · shared helpers for d-, e-, f- variants.
// Loaded after the kit (data.js, sites.js, proto.js). Exposes window.O.
(() => {
  const D = window.DN;
  const ATT = {
    decision: { glyph: '!', word: 'Decision waiting' },
    result: { glyph: '✓', word: 'Result ready' },
    working: { glyph: '●', word: 'Working' },
    monitoring: { glyph: '◔', word: 'Monitoring' },
    quiet: { glyph: '○', word: 'Quiet' },
  };
  const RANK = Object.keys(ATT);
  // Kit gap: data.js has no objective sentence per Project. Same sentences as Fable's set, so all six variants
  // compare on equal content.
  const OBJ = {
    halden: 'Redesign Halden Bank’s mobile onboarding so a new customer can open an account in under ten minutes and pass the document check first time.',
    runtime: 'Choose an async runtime for the SDK rewrite and write down why.',
    lisbon: 'Find a T2 in Lisbon by January and sort the paperwork before the move.',
    talk: 'Give a 30-minute talk on local-first browsers that a product designer can follow.',
    pricing: 'Ship the Q4 pricing page with three tiers and plain usage limits.',
    taxes: 'File 2026 taxes in two countries without paying twice.',
  };
  // Which kit stand-in page renders a site (Sites.render kinds). Others get a neutral stub.
  const KIND = { figma: 'figma-flows', persona: 'persona-pricing', github: 'github-issue', idealista: 'idealista-listing', gmail: 'gmail-inbox' };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sp = id => D.spaces.find(s => s.id === id);
  const pf = id => D.profiles.find(p => p.id === id);
  const pj = id => D.projects.find(p => p.id === id);
  const projectOf = spaceId => pj(sp(spaceId)?.project);
  const ranked = () => [...D.projects].sort((a, b) => RANK.indexOf(a.attention) - RANK.indexOf(b.attention));
  const rankOf = id => ranked().findIndex(p => p.id === id);
  // Where a Project opens. `own` is false when its default space is a General space (it has no space of its own).
  const dest = p => {
    const space = sp(p.defaultSpace);
    return { space, profile: pf(space.profile), own: space.project === p.id, views: D.views[space.id] ?? [] };
  };
  const kindOf = v => (v ? KIND[v.site] ?? null : null);

  const ICON = {
    back: '<path d="m15 18-6-6 6-6"/>',
    fwd: '<path d="m9 18 6-6-6-6"/>',
    reload: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    sidebar: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    thread: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    enter: '<polyline points="9 10 4 15 9 20"/><path d="M20 4v7a4 4 0 0 1-4 4H4"/>',
    arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    archive: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    missing: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="m13.5 8.5-5 5"/><path d="m8.5 8.5 5 5"/>',
    plug: '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>',
    question: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    note: '<path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/>',
    check: '<path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z"/><path d="m9 12 2 2 4-4"/>',
    quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>',
    bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  };
  const icon = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] ?? ''}</svg>`;

  const pmark = (id, cls = '') => {
    const p = pf(id);
    return `<span class="o-pmark ${cls}" style="--t:var(--${p.tint})" aria-hidden="true">${esc(p.mark)}</span>`;
  };
  const g = (a, cls = '') => `<span class="o-g ${cls}" data-a="${a}" aria-hidden="true">${ATT[a]?.glyph ?? (a === 'question' ? '?' : '·')}</span>`;
  const att = (a, word) => `<span class="o-att" data-a="${a}">${g(a)}<span class="w">${esc(word ?? ATT[a].word)}</span></span>`;
  // A space label always carries its backing Profile in text (name + mark), never colour alone.
  const where = (spaceId, { word = true } = {}) => {
    const s = sp(spaceId), p = pf(s.profile);
    return `<span class="o-where"><span class="s">${esc(s.name)}</span><span class="o-dot">·</span>${pmark(p.id)}<span>${esc(p.name)}${word ? ' Profile' : ''}</span></span>`;
  };
  const idchip = spaceId => {
    const s = sp(spaceId), p = pf(s.profile);
    return `<span class="o-id" id="o-id" role="status" aria-label="Space ${esc(s.name)} on the ${esc(p.name)} Profile"><span class="sp">${esc(s.name)}</span>${pmark(p.id)}<span class="pf">${esc(p.name)}${p.managed ? ' · managed' : ''}</span></span>`;
  };
  const kbd = k => `<kbd class="o-kbd">${k}</kbd>`;

  // ---------- frame ----------
  function tabsHTML(tabs, active) {
    return tabs.map((t, i) => {
      const sel = i === active;
      if (t.home) {
        return `<button class="o-tab o-tab-home" role="tab" data-tab="${i}" aria-selected="${sel}" title="${esc(t.title)}">${icon('home', 'home')}<span class="t">${esc(t.title)}</span>${t.fixed ? '' : icon('x', 'x')}</button>`;
      }
      const v = t.view, thread = v.kind === 'thread';
      return `<button class="o-tab${v.pinned ? ' pin' : ''}" role="tab" data-tab="${i}" aria-selected="${sel}" title="${esc(v.title)}${thread ? ' · Thread' : ''}">${v.site ? Proto.fav(v.site) : icon('search', 'home')}<span class="t">${thread ? '<span class="o-th" aria-label="Thread">“</span> ' : ''}${esc(v.title)}</span>${icon('x', 'x')}</button>`;
    }).join('');
  }
  function addrHTML(addr = {}) {
    return `<label class="o-addr">${icon('search')}<input id="o-addr" type="text" value="${esc(addr.value ?? '')}" placeholder="${esc(addr.placeholder ?? 'Search or type a URL')}" aria-label="Address and search" autocomplete="off" spellcheck="false">${addr.hint ? `<span class="o-addr-hint" id="o-addr-hint">${addr.hint}</span>` : ''}</label>`;
  }
  const traffic = '<span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span>';
  const navBtns = () => `<button class="o-ib" aria-label="Back">${icon('back')}</button><button class="o-ib" aria-label="Forward" disabled>${icon('fwd')}</button><button class="o-ib" aria-label="Reload">${icon('reload')}</button>`;
  const rightBtns = () => `<button class="o-ib" aria-label="Downloads, 3 files">${icon('download')}</button><span class="o-avatar" title="${esc(D.person.name)}">${esc(D.person.initials)}</span>`;
  function frame({ layout = 'chrome', spaceId, tabs, active, addr }) {
    const tabsBar = `<div class="o-tabs" role="tablist" aria-label="Views in this space">${tabsHTML(tabs, active)}</div><button class="o-new" data-newtab aria-label="New tab (⌘T)" title="New tab ⌘T">${icon('plus')}</button>`;
    if (layout === 'chrome') {
      return `<header class="o-chrome o-chrome--chrome"><div class="o-strip">${traffic}${tabsBar}</div><div class="o-toolbar">${navBtns()}${idchip(spaceId)}${addrHTML(addr)}${rightBtns()}</div></header>`;
    }
    if (layout === 'safari') {
      return `<header class="o-chrome o-chrome--safari"><div class="o-toolbar o-toolbar--top">${traffic}<button class="o-ib" aria-label="Show sidebar">${icon('sidebar')}</button>${navBtns()}<span class="o-flex"></span>${idchip(spaceId)}${addrHTML(addr)}<span class="o-flex"></span>${rightBtns()}</div><div class="o-strip o-strip--safari">${tabsBar}</div></header>`;
    }
    // compact: one row, Safari-style. The address lives in the palette (variant F).
    return `<header class="o-chrome o-chrome--compact"><div class="o-row">${traffic}${idchip(spaceId)}${tabsBar}${rightBtns()}</div></header>`;
  }

  // ---------- pages + thumbnails ----------
  function page(v) {
    const k = kindOf(v);
    if (k) return `<div class="o-site">${Sites.render(k)}</div>`;
    const s = v.site ? D.sites[v.site] : null;
    return `<div class="o-stub"><div class="o-stub-nav">${v.site ? Proto.fav(v.site) : ''}<b>${esc(s?.name ?? 'Search')}</b></div><div class="o-stub-wrap"><h2>${esc(v.title)}</h2><p class="u">${esc(v.url)}</p><i style="width:94%"></i><i style="width:88%"></i><i style="width:72%"></i><i style="width:90%;margin-top:28px"></i><i style="width:84%"></i><i style="width:60%"></i></div></div>`;
  }
  const thumb = kind => `<div class="o-thumb" data-kind="${kind}"><div class="o-thumb-in">${Sites.render(kind)}</div></div>`;
  function fit(root = document) {
    root.querySelectorAll('.o-thumb').forEach(el => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const s = w / 1280, inner = el.firstElementChild;
      inner.style.transform = `scale(${s})`;
      inner.style.height = `${Math.max(h / s, 300)}px`;
    });
  }
  addEventListener('resize', () => fit());

  // ---------- status, receipts, create ----------
  function verdicts({ views = 0, profile = 'Studio' } = {}) {
    return `<div class="o-verdicts" role="group" aria-label="Two independent checks">
      <div class="o-verdict ok"><span class="vg" aria-hidden="true">✓</span><b>Browser core · working</b><p>${views ? `Your ${views} Views here, ` : ''}sign-ins on ${esc(profile)}, search and downloads all work.</p></div>
      <div class="o-verdict down"><span class="vg" aria-hidden="true">✕</span><b>Runtime · not reachable since 15:18</b><p>Projects can’t be listed or saved right now. Nothing already saved is lost.</p></div></div>`;
  }
  function receipt({ name, obj, id }) {
    return `<div class="o-tape" role="status" aria-label="Project created">
      <span class="o-stamp" aria-hidden="true">d</span>
      <div class="word">created</div>
      <div class="ln"><span>project</span><b>${esc(name)}</b></div>
      <div class="ln"><span>id&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><b>${esc(id)}</b></div>
      <div class="ln"><span>kept&nbsp;&nbsp;&nbsp;</span><b>on this Mac · a folder you own</b></div>
      <div class="ln"><span>at&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span><b>Tue 27 Oct · 15:21</b></div>
      <div class="ln"><span>space&nbsp;&nbsp;</span><b>none yet</b></div>
    </div>`;
  }
  function createForm({ name = '', obj = '' } = {}) {
    return `<form class="o-form" id="o-cf" novalidate>
      <div class="o-field" id="o-cf-n"><label for="o-cf-name">Project name</label><input id="o-cf-name" value="${esc(name)}" placeholder="Halden onboarding redesign" autocomplete="off"><span class="help">What you would call it out loud.</span></div>
      <div class="o-field" id="o-cf-o"><label for="o-cf-obj">Objective, in one sentence</label><input id="o-cf-obj" value="${esc(obj)}" placeholder="What does done look like?" autocomplete="off"><span class="help">Shown at the top of its Home. You can change it later.</span></div>
      <div class="row" id="o-cf-row"><button class="o-btn primary" type="submit">Create Project ${kbd('↵')}</button><button class="o-btn quiet" type="button" data-cf-cancel>Cancel ${kbd('Esc')}</button><span class="o-muted" style="font-size:12px">Stored on this Mac. Nothing opens yet.</span></div>
    </form>`;
  }
  function bindCreate(root, { onCreated, onCancel }) {
    const f = root.querySelector('#o-cf');
    if (!f) return;
    f.querySelector('[data-cf-cancel]')?.addEventListener('click', () => onCancel?.());
    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = f.querySelector('#o-cf-name').value.trim(), obj = f.querySelector('#o-cf-obj').value.trim();
      const nOk = name.length >= 3, oOk = obj.length >= 12;
      const nf = f.querySelector('#o-cf-n'), of = f.querySelector('#o-cf-o');
      nf.toggleAttribute('data-invalid', !nOk);
      of.toggleAttribute('data-invalid', !oOk);
      if (!nOk) nf.querySelector('.help').textContent = 'Give it a name of 3 letters or more.';
      if (!oOk) of.querySelector('.help').textContent = 'Say what done looks like, in 12 characters or more.';
      if (!nOk || !oOk) { (nOk ? of : nf).querySelector('input').focus(); announce('Check the highlighted field.'); return; }
      f.querySelectorAll('input').forEach(i => (i.disabled = true));
      f.querySelector('#o-cf-row').innerHTML = '<span class="o-creating" role="status"><i></i>Creating… a failure creates nothing</span>';
      announce('Creating Project');
      setTimeout(() => onCreated?.({ name, obj, id: 'prj_7hq2k' }), 900);
    });
    f.querySelector('#o-cf-name').focus();
  }

  let live;
  function announce(msg) {
    if (!live) { live = document.createElement('div'); live.className = 'sr-only'; live.setAttribute('aria-live', 'polite'); document.body.append(live); }
    live.textContent = '';
    setTimeout(() => (live.textContent = msg), 40);
  }
  let toastTimer;
  function toast(root, html, ms = 2800) {
    let t = root.querySelector('.o-toast');
    if (!t) { t = document.createElement('div'); t.className = 'o-toast'; t.setAttribute('role', 'status'); root.append(t); }
    t.innerHTML = html;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), ms);
  }
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  // FLIP-style zoom of an element to fill a target rect, then run `done` (the signature needle ease).
  function zoom(el, target, done) {
    if (!el || !target || reduced()) return done();
    const c = target.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!r.width || !r.height) return done();
    Object.assign(el.style, { transformOrigin: '0 0', zIndex: 25, position: el.style.position || 'relative', transition: 'transform 440ms var(--ease-needle)' });
    el.style.transform = `translate(${c.left - r.left}px, ${c.top - r.top}px) scale(${c.width / r.width}, ${c.height / r.height})`;
    setTimeout(done, 360);
  }
  const typingIn = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

  // Monoline survey illustration (theodolite on a tripod over a contour ground), 1.75 stroke like the icon set.
  const theodolite = `<svg class="o-ill" viewBox="0 0 240 240" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M8 214c40-12 72 6 112-2s76-10 112-1" opacity=".55"/><path d="M28 230c34-7 64 4 96-1s58-6 92 0" opacity=".35"/><path d="M52 198c24-6 44 2 68-1s44-4 64 0" opacity=".3"/>
    <path d="M118 124 70 214M118 124l48 90M118 124v94"/><path d="M90 176h56"/>
    <rect x="94" y="112" width="48" height="12" rx="3"/><path d="M102 112V84M134 112V84"/><rect x="106" y="88" width="24" height="20" rx="4"/>
    <g transform="rotate(-8 118 74)"><rect x="86" y="66" width="66" height="16" rx="8"/><path d="M152 70v8"/><path d="M78 72l8 2"/></g>
    <circle cx="118" cy="74" r="4"/>
    <path d="M160 64l66-10" stroke="var(--dn-accent)" stroke-dasharray="3 5"/><circle cx="226" cy="54" r="5" stroke="var(--dn-accent)"/><path d="M226 40v28" stroke="var(--dn-accent)"/>
  </svg>`;

  window.O = { D, ATT, RANK, OBJ, KIND, esc, sp, pf, pj, projectOf, ranked, rankOf, dest, kindOf, icon, pmark, g, att, where, idchip, kbd, frame, tabsHTML, addrHTML, page, thumb, fit, verdicts, receipt, createForm, bindCreate, announce, toast, zoom, reduced, typingIn, theodolite };
})();
