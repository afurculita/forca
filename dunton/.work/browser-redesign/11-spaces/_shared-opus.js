// 11 · Spaces · Opus variants D, E, F — shared data helpers, icons, pages and the undo toast.
// Loaded after ../kit/proto.js. Everything here is sample-world plumbing; each variant file holds its own UI.
(() => {
  const D = window.DN;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const P = id => D.profiles.find(p => p.id === id);
  const J = id => D.projects.find(p => p.id === id);

  // Working copy of the spaces so create / rename / reorder / retire / move can change them. Reset per state.
  let spaces = [];
  let views = {};
  function reset() {
    spaces = D.spaces.map(s => ({ ...s }));
    views = Object.fromEntries(Object.entries(D.views).map(([k, v]) => [k, v.map(x => ({ ...x }))]));
  }
  reset();
  const S = id => spaces.find(s => s.id === id);
  const spacesOf = pid => spaces.filter(s => s.profile === pid);
  const viewsOf = sid => views[sid] ?? [];

  // KIT GAP: data.js does not say what each Profile holds. Counts match Fable's set so both sets compare
  // on the same facts. Sign-ins are keys into DN.sites (for favicons).
  const HOLDS = {
    studio: { signins: ['gmail', 'figma', 'slack', 'linear', 'github', 'persona'], extensions: ['1Password', 'uBlock Origin', 'Grammarly', 'React DevTools'] },
    personal: { signins: ['gmail', 'idealista', 'youtube'], extensions: ['1Password', 'uBlock Origin'] },
    halden: { signins: ['confluence', 'jira'], extensions: ['Halden Secure Access'], locked: true },
  };
  const siteName = k => (k === 'gmail' ? 'Google' : D.sites[k]?.name ?? k);
  const hostOf = url => url.split('/')[0];
  const signedIn = (pid, siteKey) => HOLDS[pid].signins.includes(siteKey);

  const ICONS = {
    down: '<path d="m6 9 6 6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    ext: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><path d="M15 3h4a2 2 0 0 1 2 2v4M3 15v4a2 2 0 0 0 2 2h4"/>',
    grip: '<circle cx="9" cy="6" r="1.2" fill="currentColor"/><circle cx="15" cy="6" r="1.2" fill="currentColor"/><circle cx="9" cy="12" r="1.2" fill="currentColor"/><circle cx="15" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="18" r="1.2" fill="currentColor"/><circle cx="15" cy="18" r="1.2" fill="currentColor"/>',
    more: '<circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    reload: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    retire: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/>',
    pencil: '<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    move: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    project: '<path d="M12 3 21 12 12 21 3 12Z"/>',
    window: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    updown: '<path d="m21 16-4 4-4-4M17 20V4M3 8l4-4 4 4M7 4v16"/>',
    tabs: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M7 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  };
  const icon = (name, size = 16) =>
    `<svg class="ob-i" viewBox="0 0 24 24" width="${size}" height="${size}" style="width:${size}px;height:${size}px" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] ?? ''}</svg>`;
  const kbd = k => `<kbd class="ob-kbd">${k}</kbd>`;
  const mark = (pid, size = 20) => `<span class="ob-mk" data-pf="${pid}" style="--s:${size}px" aria-hidden="true">${P(pid).mark}</span>`;
  const favs = keys => `<span class="ob-favs">${keys.map(k => window.Proto.fav(k)).join('')}</span>`;
  const extTiles = names => names.map(n => `<span class="ob-ext" title="${esc(n)}">${esc(n[0])}</span>`).join('');

  // One-line summaries in plain words, used by all three variants.
  const holdsLine = pid => {
    const h = HOLDS[pid];
    const ext = h.locked ? `${h.extensions.length} extension, locked` : `${h.extensions.length} extensions`;
    return `${h.signins.length} sign-ins · ${ext}`;
  };
  const inheritLine = pid => {
    const p = P(pid), h = HOLDS[pid];
    return h.locked
      ? `Opens with ${p.name}'s ${h.signins.length} sign-ins. Its extension is set by Halden Bank IT. Nothing is copied.`
      : `Opens with ${p.name}'s ${h.signins.length} sign-ins and ${h.extensions.length} extensions, ready to use. Nothing is copied.`;
  };

  // Stand-in page for a space's active View.
  const KIND = { 'studio-halden': 'figma-flows', 'studio-general': 'gmail-inbox', 'studio-runtime': 'github-issue', 'personal-lisbon': 'idealista-listing' };
  function page(sid) {
    if (KIND[sid]) return window.Sites.render(KIND[sid]);
    if (sid === 'personal-general') return `<div class="ob-site yt"><nav><b>▶ YouTube</b><span>Home</span><span>Subscriptions</span></nav><div class="wrap"><div class="video">▶</div><h1>Lisbon neighbourhoods, an honest guide</h1><p style="color:#aaa;margin:0">Lisbon Lowdown · 214K views · 3 weeks ago</p></div></div>`;
    if (sid === 'halden-sso') return `<div class="ob-site"><nav><b>Confluence</b><span>Halden Bank</span><span>Spaces</span><span>People</span></nav><div class="wrap"><div class="crumb">Mobile · Onboarding</div><h1>Mobile onboarding · compliance notes</h1><p>Every new device must pass a liveness check before step-up authentication. This applies to existing customers who reinstall the app.</p><p>Vendors must keep document images inside the EU. Ask compliance before signing any contract with a vendor that processes data elsewhere.</p><p class="crumb">Last edited by M. Lindqvist · 20 Oct</p></div></div>`;
    return `<div class="ob-site"><div class="blank">No Views yet. Open a page or press ⌘T.</div></div>`;
  }

  let toastTimer;
  function toast(html, onUndo) {
    let t = $('.ob-toast');
    if (!t) { t = document.createElement('div'); t.className = 'ob-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.innerHTML = `<span>${html}</span>${onUndo ? `<button type="button">${icon('undo', 14)} Undo</button>` : ''}`;
    t.hidden = false;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    if (onUndo) t.querySelector('button').onclick = () => { t.hidden = true; onUndo(); };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 6000);
  }
  const hideToast = () => { const t = $('.ob-toast'); if (t) t.hidden = true; };

  // Greyscale is a review state: switch the kit's filter on for it and off for every other state.
  const grey = on => window.Proto.setGrey(on);

  window.Sites.render('persona-pricing'); // inject the stand-in page styles once
  window.Opus = {
    D, $, $$, esc, P, S, J, spacesOf, viewsOf, reset, HOLDS, siteName, hostOf, signedIn,
    icon, kbd, mark, favs, extTiles, holdsLine, inheritLine, page, toast, hideToast, grey,
    get spaces() { return spaces; }, set spaces(v) { spaces = v; },
    get views() { return views; },
  };
})();
