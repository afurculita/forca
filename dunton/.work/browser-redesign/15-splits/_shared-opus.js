// 15 · Splits and layout — Opus shared helpers for variants D, E and F. Loaded after the kit.
// Exposes window.Opus: the sample Views, pane history, stand-in pages, identity chips, the "open beside"
// picker (this space first, other spaces as "opens its own Window"), toasts, keys, and the tiled-Window desk.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const HOME = 'studio-halden';
  const space = id => DN.spaces.find(s => s.id === id);
  const profileOf = id => DN.profiles.find(p => p.id === space(id).profile);

  // Every View in the sample world, keyed. Halden onboarding keys are short: figma persona onfido drive linear thread.
  const V = {};
  for (const [sp, list] of Object.entries(DN.views)) list.forEach((v, i) => {
    const key = sp === HOME ? (v.kind === 'thread' ? 'thread' : v.site) : `${sp}:${i}`;
    V[key] = { ...v, key, space: sp };
  });
  // The View that lost its form text at the last quit (DN.lastSession.lost) — used by the restore states.
  V.notes = { key: 'notes', site: 'persona', title: DN.lastSession.lost[0].title.replace(/ \(.*\)$/, ''), url: 'withpersona.com/contact-sales', space: HOME };
  const HOME_KEYS = DN.views[HOME].map(v => (v.kind === 'thread' ? 'thread' : v.site));
  const OTHER_KEYS = ['personal-lisbon:0', 'studio-general:2', 'halden-sso:1'];

  // One earlier page per View, so Back works in every pane from the start.
  const PREV = {
    figma: ['figma.com/files/recents', 'Recents · Figma'],
    persona: ['withpersona.com', 'Persona · Identity verification'],
    onfido: ['onfido.com', 'Onfido · Identity verification'],
    drive: ['drive.google.com/drive/folders/halden', 'Halden · Google Drive'],
    linear: ['linear.app/tessellate/team/HAL', 'Halden issues · Linear'],
    thread: ['claude.ai/recents', 'Recents · Claude'],
    'personal-lisbon:0': ['idealista.pt/arrendar-casas/lisboa/arroios', 'Rentals in Arroios · idealista'],
  };
  const entry = key => ({ key, site: V[key].site, url: V[key].url, title: V[key].title, thread: V[key].kind === 'thread' });
  let uid = 0;
  const id = () => ++uid;
  // A pane = one View's live page with its own history. `el` (the page element) is created once and moved.
  const mk = key => {
    const cur = entry(key), p = PREV[key];
    return { id: id(), hist: p ? [{ site: cur.site, url: p[0], title: p[1] }, cur] : [cur], i: p ? 1 : 0, zoom: null };
  };
  const cur = p => p.hist[p.i];
  const go = (p, d) => { const n = p.i + d; if (n < 0 || n >= p.hist.length) return false; p.i = n; return true; };
  const push = (p, e) => { p.hist = p.hist.slice(0, p.i + 1).concat(e); p.i = p.hist.length - 1; };
  const short = t => (t.length > 28 ? t.slice(0, 26).trimEnd() + '…' : t);

  // ── Stand-in pages ────────────────────────────────────────────────
  const PAGES = {
    figma: () => Sites.render('figma-flows'),
    persona: () => Sites.render('persona-pricing'),
    'personal-lisbon:0': () => Sites.render('idealista-listing'),
    onfido: () => `<div class="site op-of"><nav class="site-nav"><b>onfido</b><span>Products</span><span>Industries</span><span>Pricing</span><span>Developers</span></nav>
      <div class="site-wrap"><p style="color:#353ff4;font-weight:600;margin:0">Document verification</p>
      <h1>Check identity documents from 195 countries</h1>
      <p class="op-lede">Fraud signals, data extraction and template matching in one API call. Add a liveness check on any new device.</p>
      <div class="op-cards">
        <div><h3>Document check</h3><p>Security features, fonts and data consistency, checked in under ten seconds.</p></div>
        <div><h3>Liveness</h3><p>A short selfie video, certified against presentation attacks.</p></div>
        <div class="hl"><h3>Pricing</h3><p>Monthly plans from $0.80 a check. No minimum term since 1 October 2026.</p></div>
        <div><h3>EU data residency</h3><p>Processing and storage in Frankfurt and Dublin on every plan.</p></div>
      </div></div></div>`,
    thread: () => `<div class="site op-th"><nav class="op-th-top">KYC vendor comparison<span>18 messages</span></nav>
      <div class="op-th-body"><p class="op-earlier">14 earlier messages</p>
        <div class="op-msg me">Compare Persona and Onfido for Halden at about 2,000 checks a month: price, contract terms, and where the data is kept.</div>
        <div class="op-msg"><p><b>Price.</b> Persona's Growth plan is free up to 500 checks, then $1.50 each: about <b>$2,250 a month</b> at 2,000. Onfido starts at $0.80 a check, about <b>$1,600</b>.</p>
          <p><b>Contract.</b> The Onfido PDF you saved on 22 Oct asks for a 12-month minimum. Their page now says monthly plans have no minimum term.</p>
          <p class="op-cite">Sources: <a data-open="persona">withpersona.com/pricing</a> · <a data-open="onfido">onfido.com/document-verification</a></p></div>
        <div class="op-msg me">Which one keeps the data in the EU?</div>
        <div class="op-msg"><p>Onfido processes in Frankfurt and Dublin on every plan. Persona offers EU data residency on Enterprise only, so Halden would need a custom quote.</p></div>
      </div><div class="op-th-compose">Reply…</div></div>`,
    drive: () => `<div class="site op-pdf"><div class="op-pdf-bar"><span>Halden KYC requirements v2.pdf</span><span>Page 3 of 14</span></div>
      <div class="op-pdf-page"><h2>3. Identity checks</h2><p>3.1 Every new customer passes a document check before the account opens.</p><p>3.2 A liveness check runs on every new device (see MOB-88).</p><p>3.3 Personal data is processed in the EU, or in a country with an adequacy decision.</p><p>3.4 Vendor contracts can be reviewed every 12 months.</p><h2>4. Step-up authentication</h2><p>4.1 Payments above €1,000 ask for a passkey or a one-time code.</p></div></div>`,
    linear: () => `<div class="site op-li"><nav class="site-nav"><b>Tessellate</b><span>Halden</span><span>Issues</span></nav>
      <div class="site-wrap"><p class="op-li-id">HAL-212</p><h1>Step-up auth with passkeys</h1>
      <p class="op-li-meta"><span>In review</span><span>Ilinca Radu</span><span>Halden onboarding</span></p>
      <p>Ask for a passkey when a payment is above €1,000 or the device is new. Fall back to a one-time code.</p>
      <p>Design: <a data-open="figma">Onboarding v3 · Flows</a></p></div></div>`,
    notes: () => `<div class="site persona"><nav class="site-nav"><b>Persona</b><span>Products</span><span>Pricing</span><span>Contact sales</span></nav>
      <div class="site-wrap"><h1 style="font-size:28px">Sales call notes</h1><p style="color:#4b4f63">Tell us what you need and we will prepare a quote.</p>
      <div class="op-form"><label>Company<span></span></label><label>Checks a month<span></span></label><label>Notes for the call<span class="tall"></span></label></div></div></div>`,
  };
  const generic = e => `<div class="site op-gen"><nav class="site-nav"><b>${esc(DN.sites[e.site]?.name ?? '')}</b></nav><div class="site-wrap"><h1>${esc(e.title)}</h1><p class="op-gen-u">${esc(e.url)}</p><div class="op-gen-grid"><i></i><i></i><i></i><i></i><i></i><i></i></div></div></div>`;
  const page = e => (e.key && PAGES[e.key] ? PAGES[e.key]() : generic(e));

  function pageEl(p) {
    if (!p.el) { p.el = document.createElement('div'); p.el.className = 'o-page'; p.el.innerHTML = '<div class="o-zoom"></div>'; }
    const e = cur(p);
    if (p.shown !== e) { p.el.firstChild.innerHTML = page(e); p.shown = e; p.scroll = 0; }
    p.el.firstChild.style.setProperty('--z', p.z ?? 1);
    return p.el;
  }
  // Save each page's scroll before a re-render; mount() puts the same page element back and restores it.
  const remember = panes => panes.forEach(p => { const s = p.el?.querySelector('.site'); if (s && p.el.isConnected) p.scroll = s.scrollTop; });
  function mount(root, panes) {
    for (const p of panes) {
      const slot = root.querySelector(`[data-slot="${p.id}"]`);
      if (!slot) continue;
      slot.replaceWith(pageEl(p));
      const s = p.el.querySelector('.site');
      if (s) s.scrollTop = p.scroll || 0;
    }
  }

  // ── Small markup helpers ─────────────────────────────────────────
  const P = {
    back: '<path d="m15 18-6-6 6-6"/>', fwd: '<path d="m9 18 6-6-6-6"/>',
    reload: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    split: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/>',
    margin: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/>',
    rows: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 12h18"/>',
    more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
    ext: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    promote: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    side: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
  };
  const icon = n => `<svg class="o-i" viewBox="0 0 24 24" aria-hidden="true">${P[n] ?? ''}</svg>`;
  const kbd = k => `<span class="o-kbd">${esc(k)}</span>`;
  const fav = site => Proto.fav(site);
  const host = url => url.split('/')[0];
  const urlHTML = url => { const [h, ...r] = url.split('/'); return `<b>${esc(h)}</b>${r.length ? `<span>/${esc(r.join('/'))}</span>` : ''}`; };
  const mark = (sp, cls = '') => { const p = profileOf(sp); return `<span class="o-mark ${cls}" style="--tint:var(--${p.tint})" aria-hidden="true">${esc(p.mark)}</span>`; };
  const idText = sp => `${space(sp).name} · ${profileOf(sp).name}`;
  const idChip = sp => `<span class="o-id" role="img" aria-label="Space ${esc(space(sp).name)}, on the ${esc(profileOf(sp).name)} Profile">${mark(sp)}<span class="o-id-name">${esc(space(sp).name)}</span><span class="o-id-prof">${esc(profileOf(sp).name)}</span></span>`;
  const miniId = sp => `${mark(sp, 'sm')}<span>${esc(idText(sp))}</span>`;
  const snap = (v, points, tol) => { for (const s of points) if (Math.abs(v - s) <= tol) return s; return v; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Screen-reader announcements for focus moves, splits and closes.
  let live;
  const say = text => {
    if (!live) { live = document.createElement('div'); live.className = 'sr-only'; live.setAttribute('aria-live', 'polite'); document.body.append(live); }
    live.textContent = ''; requestAnimationFrame(() => (live.textContent = text));
  };

  // ── Keys: combos read as "ctrl+alt+shift+meta+Code" ─────────────────
  const combo = e => [e.ctrlKey && 'ctrl', e.altKey && 'alt', e.shiftKey && 'shift', e.metaKey && 'meta', e.code].filter(Boolean).join('+');
  function keys(map) {
    addEventListener('keydown', e => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"]') && e.code !== 'Escape') return;
      const f = map[combo(e)];
      if (f) { e.preventDefault(); f(e); }
    });
  }

  // ── The picker: this space's Views first; other spaces listed with their space and Profile, and an honest
  //    "New Window" outcome instead of a refusal. ─────────────────────────────────────────────
  function picker(hostEl, o) {
    hostEl.querySelector('.o-pick')?.remove();
    const el = document.createElement('div');
    el.className = 'o-pick' + (o.inline ? ' is-inline' : ' o-glass');
    if (o.place) el.style.cssText = o.place;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', o.title);
    el.innerHTML = `<div class="o-pick-h"><div class="o-pick-t">${esc(o.title)}</div>
      <label class="o-pick-in">${icon('search')}<input type="text" placeholder="Find a View, or type an address" aria-label="Find a View, or type an address" autocomplete="off" spellcheck="false" value="${esc(o.query ?? '')}"></label></div>
      <div class="o-pick-l" role="listbox" aria-label="Views"></div>
      <div class="o-pick-f">${kbd('↑↓')}<span>choose</span>${kbd('↵')}<span>${esc(o.verb)}</span>${o.altVerb ? `${kbd('⌥↵')}<span>${esc(o.altVerb)}</span>` : ''}<span class="sp">${kbd('esc')}</span></div>`;
    hostEl.append(el);
    const input = el.querySelector('input'), list = el.querySelector('.o-pick-l');
    let rows = [], act = 0;
    const draw = () => {
      const q = input.value.trim().toLowerCase();
      const hit = v => !q || `${v.title} ${v.url} ${idText(v.space)}`.toLowerCase().includes(q);
      const here = HOME_KEYS.filter(k => !o.exclude.includes(k)).map(k => V[k]).filter(hit);
      const other = OTHER_KEYS.map(k => V[k]).filter(hit);
      rows = [...here.map(v => ({ v })), ...other.map(v => ({ v, other: true }))];
      if (q && !rows.length) rows.push({ addr: input.value.trim() });
      act = clamp(act, 0, rows.length - 1);
      let html = here.length ? `<div class="o-pick-sec">${miniId(HOME)}<span>· this Window</span></div>` : '';
      rows.forEach((r, i) => {
        const a = i === act ? ' is-act' : '';
        if (r.addr) { html += `<div class="o-row${a}" role="option" aria-selected="${!!a}" data-r="${i}">${icon('search')}<span class="o-row-t">${esc(o.verb[0].toUpperCase() + o.verb.slice(1))}: “${esc(r.addr)}”</span></div>`; return; }
        const v = r.v;
        if (r.other && i === here.length) html += `<div class="o-pick-sec">${icon('ext')}<span>Other spaces open their own Window beside this one</span></div>`;
        if (!r.other) html += `<div class="o-row${a}" role="option" aria-selected="${!!a}" data-r="${i}">${fav(v.site)}<span class="o-row-t">${esc(v.title)}</span>${v.kind === 'thread' ? '<span class="o-tag">Thread</span>' : ''}<span class="o-row-u">${esc(host(v.url))}</span></div>`;
        else {
          const same = profileOf(v.space).id === profileOf(HOME).id;
          html += `<div class="o-row${a}" role="option" aria-selected="${!!a}" data-r="${i}" aria-label="${esc(v.title)}, in ${esc(idText(v.space))}. Opens its own Window.">${fav(v.site)}<span class="o-row-b"><span class="o-row-t">${esc(v.title)}</span><span class="o-row-s">${miniId(v.space)}${same ? '<span>· same Profile, separate space</span>' : ''}</span></span><span class="o-row-x">New Window ${icon('ext')}</span></div>`;
        }
      });
      list.innerHTML = html;
      list.querySelector('.is-act')?.scrollIntoView({ block: 'nearest' });
    };
    const close = () => { el.remove(); o.onClose?.(); };
    const choose = (r, alt) => {
      if (!r) return;
      el.remove();
      if (r.other) o.onOther(r.v.key);
      else if (r.addr) o.onPick({ addr: r.addr }, alt);
      else o.onPick(r.v.key, alt);
    };
    input.addEventListener('input', () => { act = 0; draw(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { act = Math.min(act + 1, rows.length - 1); draw(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { act = Math.max(act - 1, 0); draw(); e.preventDefault(); }
      else if (e.key === 'Enter') { choose(rows[act], e.altKey); e.preventDefault(); }
      else if (e.key === 'Escape') { close(); e.preventDefault(); e.stopPropagation(); }
    });
    list.addEventListener('pointermove', e => { const r = e.target.closest('[data-r]'); if (r && +r.dataset.r !== act) { act = +r.dataset.r; draw(); } });
    list.addEventListener('click', e => { const r = e.target.closest('[data-r]'); if (r) choose(rows[+r.dataset.r], e.altKey); });
    draw();
    if (!document.documentElement.hasAttribute('data-shot')) requestAnimationFrame(() => input.focus());
    return { el, close };
  }

  function toast(hostEl, html, actions = []) {
    hostEl.querySelector(':scope > .o-toast')?.remove();
    const t = document.createElement('div');
    t.className = 'o-toast o-glass';
    t.setAttribute('role', 'status');
    t.innerHTML = `<span class="o-toast-t">${html}</span>${actions.map((a, i) => `<button class="o-btn${i === 0 ? '' : ' is-quiet'}" data-ti="${i}">${esc(a.label)}${a.kbd ? ' ' + kbd(a.kbd) : ''}</button>`).join('')}<button class="o-ib" aria-label="Dismiss">${icon('x')}</button>`;
    t.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; t.remove(); if (b.dataset.ti) actions[+b.dataset.ti].fn(); });
    hostEl.append(t);
    return t;
  }

  // Pointer drag on window listeners (the handle may be re-rendered mid-drag).
  function drag(e, move, end) {
    e.preventDefault();
    const mv = ev => move(ev);
    const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); end?.(ev); };
    addEventListener('pointermove', mv);
    addEventListener('pointerup', up);
  }

  // Two real Windows, tiled. Each gets its own frame, space and Profile. Returns [left, right] hosts.
  function desk(root) {
    root.innerHTML = `<div class="o-desk"><section class="o-dwin" aria-label="Window: ${esc(idText(HOME))}"></section><section class="o-dwin is-new" aria-label="New Window"></section></div>`;
    return [...root.querySelectorAll('.o-dwin')];
  }
  // The one-line announcement in the new Window: why it is a separate Window, and how to undo.
  function crossNote(sp, copyOf) {
    const s = space(sp), p = profileOf(sp), same = p.id === profileOf(HOME).id;
    const why = same
      ? `${esc(s.name)} is its own space, so it gets its own Window. It shares the ${esc(p.name)} Profile's sign-ins with ${esc(space(HOME).name)}.`
      : `${esc(s.name)} is on your ${esc(p.name)} Profile, so it can't share a Window with ${esc(space(HOME).name)}.`;
    const lead = copyOf ? `<b>A fresh copy of ${esc(copyOf)}.</b> It loaded again on the ${esc(p.name)} Profile; the original stays where it was.` : `<b>Opened in its own Window.</b> ${why}`;
    return `<div class="o-cross" role="status">${mark(sp, 'sm')}<span>${lead}</span><button class="o-btn" data-act="putback">${copyOf ? 'Close copy' : 'Put back'}</button></div>`;
  }
  // Other spaces for "Open a copy in another space", each named with its Profile.
  const copyTargets = () => DN.spaces.filter(s => s.id !== HOME).map(s => ({ id: s.id, html: `${mark(s.id, 'sm')}<span>${esc(idText(s.id))}</span>${profileOf(s.id).managed ? icon('lock') : ''}` }));

  // Make sure the kit's site CSS is injected even if the first page drawn is one of ours.
  Sites.render('persona-pricing');

  window.Opus = {
    esc, HOME, V, HOME_KEYS, space, profileOf, idText, idChip, miniId, mark, mk, cur, go, push, entry, short,
    page, pageEl, remember, mount, icon, kbd, fav, host, urlHTML, snap, clamp, say, keys, picker, toast, drag,
    desk, crossNote, copyTargets, id,
  };
})();
