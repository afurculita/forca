// 14 · Working Set restore · Opus variants (D, E, F): sample model + helpers. Loaded after the kit scripts.
// Everything here is frame-agnostic; each variant draws its own frame and mechanism.
(() => {
  const D = window.DN;
  const I = {
    back: '<path d="m15 18-6-6 6-6"/>',
    fwd: '<path d="m9 18 6-6-6-6"/>',
    reload: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    lock: '<rect width="16" height="10" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    unlock: '<rect width="16" height="10" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.75-1.4"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
    formOff: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h3"/><path d="m3 3 18 18"/>',
    linkOff: '<path d="M9 17H7A5 5 0 0 1 7 7"/><path d="M15 7h2a5 5 0 0 1 4 8"/><path d="M8 12h4"/><path d="m2 2 20 20"/>',
    thread: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    threadOff: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="m3 3 18 18"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9.5 9.5 5 5"/><path d="m14.5 9.5-5 5"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    window: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 9h20"/>',
    split: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/>',
    off: '<circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    sidebar: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/>',
    dots: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    shieldOk: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
    pad: '<rect x="4" y="4" width="16" height="16" rx="3" stroke-dasharray="3 3"/>',
  };
  const ic = (n, c = '') => `<svg class="o-ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[n] ?? ''}</svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  const prof = id => D.profiles.find(p => p.id === id);
  const space = id => D.spaces.find(s => s.id === id);
  const project = id => D.projects.find(p => p.id === id);
  const spaceProf = sid => prof(space(sid).profile);
  const mark = (pid, size = '') => {
    const p = prof(pid);
    return `<span class="o-mark ${size}" style="--tint:var(--${p.tint})" aria-hidden="true">${p.mark}</span>`;
  };
  // "Halden onboarding · Studio": every space label carries its Profile in text.
  const spaceTag = (sid, size = '') => `${mark(space(sid).profile, size)}<span class="o-st"><b>${esc(space(sid).name)}</b><span> · ${esc(spaceProf(sid).name)}</span></span>`;
  const kbd = s => `<span class="o-keys">${s.split(' ').map(k => `<kbd class="o-kbd">${k}</kbd>`).join('')}</span>`;
  const fav = key => window.Proto.fav(key);
  const host = url => url.split('/')[0];

  // What sits in each View when it is opened. Kit pages where they exist; a neutral stand-in otherwise.
  const KIT = { figma: 'figma-flows', persona: 'persona-pricing', gmail: 'gmail-inbox', idealista: 'idealista-listing' };
  window.Sites.render('persona-pricing'); // injects the kit's site styles once
  const linear = () => `<div class="site o-lin"><div class="bx"><div class="lg"></div><h1>Log in to Linear</h1><button type="button" tabindex="-1">Continue with Google</button><button type="button" tabindex="-1">Continue with email</button><button type="button" tabindex="-1">Continue with SAML SSO</button><p>Your session ended. Log in to see HAL-212.</p></div></div>`;
  const generic = v => {
    const s = D.sites[v.site];
    return `<div class="site o-gen"><nav class="site-nav"><b>${esc(s.name)}</b><span>${esc(host(v.url))}</span></nav><div class="site-wrap"><h1>${esc(v.title)}</h1><div class="ln" style="width:72%"></div><div class="ln" style="width:88%"></div><div class="ln" style="width:64%"></div><div class="ln" style="width:80%;margin-top:28px"></div><div class="ln" style="width:58%"></div></div></div>`;
  };
  const page = v => {
    if (v.site === 'linear') return linear();
    if (v.site === 'github' && v.url.includes('6431')) return window.Sites.render('github-issue');
    const k = KIT[v.site];
    return k ? window.Sites.render(k) : generic(v);
  };

  // Last night, as browser core recorded it: three windows, three spaces, two Profiles.
  const lastWindows = D.lastSession.windows.map(w => ({ space: w.space, views: D.views[w.space] }));
  const lastTotal = lastWindows.reduce((n, w) => n + w.views.length, 0); // 13
  const lost = D.lastSession.lost[0];

  // Halden's Working Set: durable Resource records owned by the Runtime. Six captured in Halden onboarding
  // (Studio), two captured under Halden (client) in Halden SSO. `result` is what the partial restore reports.
  const workingSet = [
    ...D.views['studio-halden'].map(v => ({ ...v, captured: 'studio-halden' })),
    ...D.views['halden-sso'].map(v => ({ ...v, captured: 'halden-sso' })),
  ].map(r => ({
    ...r,
    result: r.site === 'onfido' ? '404' : r.kind === 'thread' ? 'thread' : r.site === 'jira' ? 'policy' : r.site === 'linear' || r.site === 'confluence' ? 'signedOut' : 'ok',
    blocked: r.site === 'jira',
  }));

  // One wording per outcome, used by every variant so the founder compares mechanisms, not copy.
  const WHY = {
    form: { icon: 'formOff', short: 'form text not kept', line: `The text you typed in “Persona sales call notes” was not kept. Form text never comes back after a quit. The page itself is back.` },
    signin: { icon: 'key', short: 'sign in again', line: 'Linear signed you out while Dunton was closed. Dunton never signs in for you.' },
    signedOut: { icon: 'key', short: 'opened signed out' },
    404: { icon: 'linkOff', short: 'page moved', line: 'onfido.com answered 404: the page has moved. The saved record is kept.', acts: ['Retry', 'Open onfido.com'] },
    thread: { icon: 'threadOff', short: 'live Thread did not open', line: 'claude.ai did not answer, so the live Thread could not open. The Thread and its 18 messages are safe in the Project. Nothing was replayed.', acts: ['Retry', 'Open reference'] },
    policy: { icon: 'shield', short: 'blocked by Halden Bank IT', line: 'Halden Bank IT allows Jira at halden.atlassian.net only on the Halden (client) Profile, so it cannot open in Studio.', acts: ['Open in Halden SSO'] },
  };

  const verdicts = (core, rt) => `<dl class="o-verdicts">
    <div class="${core.ok ? 'ok' : 'no'}"><dt>${ic(core.ok ? 'check' : 'x', 'sm')}browser core</dt><dd>${core.text}</dd></div>
    <div class="${rt.ok ? 'ok' : 'no'}"><dt>${ic(rt.ok ? 'check' : 'x', 'sm')}Runtime</dt><dd>${rt.text}</dd></div></dl>`;

  // Empty card drawer: "nothing captured yet".
  const artDrawer = `<svg class="o-art" viewBox="0 0 120 96" aria-hidden="true"><path d="M14 30h92v52H14z"/><path d="M14 30 24 14h72l10 16"/><path d="M50 50h20"/><path d="M48 46v8M72 46v8"/><path class="acc" d="M60 6v20" stroke-dasharray="2 4"/><path d="M26 82v6M94 82v6"/></svg>`;

  let live;
  const say = msg => {
    if (!live) {
      live = document.createElement('div');
      live.className = 'sr-only';
      live.setAttribute('aria-live', 'polite');
      document.body.append(live);
    }
    live.textContent = '';
    requestAnimationFrame(() => { live.textContent = msg; });
  };
  const inField = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);

  window.O = { D, ic, esc, prof, space, project, spaceProf, mark, spaceTag, kbd, fav, host, page, lastWindows, lastTotal, lost, workingSet, WHY, verdicts, artDrawer, say, inField };
})();
