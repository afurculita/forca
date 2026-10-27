// 02 · Browser frame · Opus variants D, E, F — shared state, actions, keyboard and content builders.
// Load after ../kit/data.js, sites.js, proto.js. A variant sets O.view = () => { #app.innerHTML = … } and calls
// O.boot({ … }). Clicks route through data-act attributes; every action re-renders through O.render().
(() => {
  const DN = window.DN;
  const O = (window.O = {});
  const esc = (O.esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]));
  const clone = v => JSON.parse(JSON.stringify(v));
  O.profile = id => DN.profiles.find(p => p.id === id);
  O.space = id => DN.spaces.find(s => s.id === id);
  O.project = id => DN.projects.find(p => p.id === id);
  O.host = url => String(url).split('/')[0];
  O.path = url => String(url).slice(O.host(url).length) || '/';
  O.ATT = { quiet: 'Quiet', monitoring: 'Monitoring', working: 'Working', decision: 'Decision', result: 'Result' };

  // ── Icons ────────────────────────────────────────────────────────────────
  const ICON = {
    back: '<path d="m15 18-6-6 6-6"/>',
    fwd: '<path d="m9 18 6-6-6-6"/>',
    reload: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    lock: '<rect x="5.5" y="11" width="13" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
    plus: '<path d="M12 5.5v13M5.5 12h13"/>',
    close: '<path d="m7.5 7.5 9 9m0-9-9 9"/>',
    chev: '<path d="m7.5 10 4.5 4.5 4.5-4.5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m19.5 19.5-4.2-4.2"/>',
    thread: '<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v6a2.5 2.5 0 0 1-2.5 2.5H11l-4 4v-4h.5A2.5 2.5 0 0 1 5 12.5z"/><path d="M9 8.5h6M9 11.5h3.5"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.4 8.6-2.1 4.7-4.7 2.1 2.1-4.7z"/>',
    project: '<path d="M4 6.8 9 4.8l6 2.2 5-2v12.2l-5 2-6-2.2-5 2z"/><path d="M9 4.8v12.2M15 7v12.2"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>',
    runtime: '<rect x="4" y="4.5" width="16" height="15" rx="3"/><path d="M7.5 12.5h2.2l1.6-3.5 2.3 7 1.6-3.5h1.3"/>',
    check: '<path d="m5.5 12.5 4 4 9-9.5"/>',
    x: '<path d="m7.5 7.5 9 9m0-9-9 9"/>',
    run: '<path d="M8.5 6v12l9.5-6z"/>',
    book: '<path d="M5.5 5.5A1.5 1.5 0 0 1 7 4h11.5v13.5H7a1.5 1.5 0 0 0-1.5 1.5z"/><path d="M5.5 19A1.5 1.5 0 0 0 7 20.5h11.5"/>',
    edit: '<path d="M5 19.5h3.5L19 9l-3.5-3.5L5 16z"/><path d="m13.5 7.5 3.5 3.5"/>',
    keep: '<path d="M6.5 4h11v16l-5.5-3.6L6.5 20z"/><path d="M12 7.5v5M9.5 10h5"/>',
    star: '<path d="m12 4.5 2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1-3.8-3.6 5.2-.8z"/>',
    download: '<path d="M12 4.5v10.5M7.5 11l4.5 4.5 4.5-4.5M5.5 19.5h13"/>',
    more: '<circle cx="6.5" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="17.5" cy="12" r="1.1"/>',
    grid: '<rect x="4.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.5"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.5"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.5"/>',
    alert: '<path d="M12 4.5 3.5 19h17z"/><path d="M12 10v4M12 16.6v.1"/>',
    route: '<path d="M6 19V10a3 3 0 0 1 3-3h9.5"/><path d="m15.5 4 3 3-3 3"/>',
    sidebar: '<rect x="4" y="5" width="16" height="14" rx="2.5"/><path d="M9.5 5v14"/>',
    history: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 5v3.5H8"/><path d="M12 8.5V12l2.5 1.6"/>',
    sliders: '<path d="M5 7.5h8.5M17.5 7.5H19M5 16.5h2.5M11.5 16.5H19"/><circle cx="15.5" cy="7.5" r="2"/><circle cx="9.5" cy="16.5" r="2"/>',
    library: '<path d="M5 4.5v15M9 4.5v15M13 5l4.5 14"/>',
    undo: '<path d="M9 7 4.5 11.5 9 16"/><path d="M4.5 11.5H14a5 5 0 0 1 0 10h-2"/>',
  };
  O.icon = (name, cls = '') => `<svg class="o-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON[name] ?? ''}</svg>`;

  // Profile marks: a shape per Profile (proposal; data.js only has a letter). Square = Studio, circle = Personal,
  // shield = Halden (client, managed). Shape + letter + name survive greyscale; the tint only reinforces.
  const SHAPE = {
    studio: '<rect x="1.5" y="1.5" width="21" height="21" rx="5.5"/>',
    personal: '<circle cx="12" cy="12" r="10.6"/>',
    halden: '<path d="M12 1.4 21.6 4.7v7.1c0 5.2-4 9.3-9.6 10.8C6.4 21.1 2.4 17 2.4 11.8V4.7z"/>',
  };
  O.mark = (pid, size = 20) => {
    const p = O.profile(pid);
    return `<span class="o-mark" data-shape="${p.id}" style="--tint:var(--${p.tint});--s:${size}px" aria-hidden="true"><svg viewBox="0 0 24 24">${SHAPE[p.id]}</svg><b>${esc(p.mark)}</b></span>`;
  };

  O.fav = v => {
    if (v.kind === 'thread') return `<span class="o-tfav" aria-hidden="true">${O.icon('thread', 'o-i--sm')}</span>`;
    if (!v.site) return `<span class="o-tfav" aria-hidden="true">${O.icon('search', 'o-i--sm')}</span>`;
    return Proto.fav(v.site);
  };
  O.provider = v => DN.sites[v.site]?.name ?? 'Provider';

  // ── State ────────────────────────────────────────────────────────────────
  const S = (O.S = {});
  const LEASE_TOTAL = 480; // 15:16 → 15:24
  const RUN_VIEWS = [
    { site: 'persona', title: 'Pricing FAQ · Persona', url: 'withpersona.com/pricing#faq', run: 'r-412' },
    { site: 'onfido', title: 'Plans · Onfido', url: 'onfido.com/pricing', run: 'r-412' },
  ];
  const EXTRA = [
    { site: 'persona', title: 'Document verification · Persona docs', url: 'docs.withpersona.com/docs/document-verification' },
    { site: 'onfido', title: 'Data residency · Onfido', url: 'onfido.com/trust/data-residency' },
    { site: 'linear', title: 'HAL-213 Liveness check on new devices', url: 'linear.app/tessellate/issue/HAL-213' },
    { site: 'figma', title: 'Consent screen · Copy review', url: 'figma.com/design/k2Pq/Onboarding-v3?node-id=48' },
    { site: 'sheets', title: 'Vendor scoring · Persona vs Onfido', url: 'docs.google.com/spreadsheets/d/1Vs…' },
    { site: 'github', title: 'Add passkey step-up flow #418', url: 'github.com/tessellate/halden-app/pull/418' },
    { site: 'slack', title: '#halden-squad · Tessellate', url: 'app.slack.com/client/T02/C05' },
    { site: 'persona', title: 'Security and compliance · Persona', url: 'withpersona.com/security' },
    { site: 'drive', title: 'Persona quote October.pdf', url: 'drive.google.com/file/d/1pQ…/view' },
    { site: 'calendar', title: 'Persona sales call · 16:00', url: 'calendar.google.com/calendar/u/0/r/day' },
  ];
  function reset() {
    Object.assign(S, {
      space: 'studio-halden', views: clone(DN.views['studio-halden']), active: 1, runtime: 'ok', lease: null,
      workbench: false, palette: null, popover: null, card: null, overview: false,
    });
  }
  function setSpace(id) {
    S.space = id;
    S.views = clone(DN.views[id]);
    S.active = 0;
    S.workbench = false;
    S.lease = null;
    S.popover = S.card = null;
    S.overview = false;
  }
  O.setSpace = setSpace;
  O.who = () => {
    const space = O.space(S.space);
    return { space, profile: O.profile(space.profile), project: space.project ? O.project(space.project) : null };
  };
  O.view_ = () => S.views[S.active] ?? S.views[0];
  O.tintVar = () => `var(--${O.who().profile.tint})`;

  // ── Receipts and announcements ───────────────────────────────────────────
  let receiptTimer;
  O.receipt = (word, line1, line2 = '') => {
    let host = document.querySelector('.o-receipts');
    if (!host) return;
    host.innerHTML = `<div class="o-receipt-wrap"><div class="o-receipt" role="status"><span class="o-receipt-stamp">${O.icon('check')}</span><span class="o-receipt-word">${esc(word)}</span><span class="o-receipt-lines"><b>${esc(line1)}</b>${line2 ? `<br>${esc(line2)}` : ''}</span></div></div>`;
    clearTimeout(receiptTimer);
    receiptTimer = setTimeout(() => (host.innerHTML = ''), 5200);
  };
  O.receiptsHTML = () => `<div class="o-receipts" aria-live="polite"></div>`;

  // ── Health (two verdicts) ────────────────────────────────────────────────
  O.healthHTML = ({ short = false } = {}) => {
    const rt = S.runtime;
    const rtOk = rt === 'ok' ? 'true' : rt === 'checking' ? 'wait' : 'false';
    const rtWord = rt === 'ok' ? '' : rt === 'checking' ? ' checking' : ' off';
    const label = `Browser core OK. Runtime ${rt === 'ok' ? 'OK' : rt === 'checking' ? 'checking' : 'unavailable'}.`;
    return `<button class="o-health" data-act="health" aria-label="${label} Show details" title="${label}">
      <span class="o-hc" data-ok="true">${O.icon('globe', 'o-i--sm')}${short ? '' : 'Browser'}<span class="o-v">${O.icon('check', 'o-i--sm')}</span></span>
      <span class="o-hc" data-ok="${rtOk}">${O.icon('runtime', 'o-i--sm')}${short && rt === 'ok' ? '' : 'Runtime' + rtWord}${rt === 'ok' ? `<span class="o-v">${O.icon('check', 'o-i--sm')}</span>` : rt === 'down' ? `<span class="o-v">${O.icon('x', 'o-i--sm')}</span>` : ''}</span>
    </button>`;
  };

  // ── Cards ────────────────────────────────────────────────────────────────
  O.cardHTML = kind => {
    const w = O.who();
    if (kind === 'runtime') return `<div class="o-card" role="alertdialog" aria-label="Runtime unavailable">
      <div class="o-card-prov">${O.icon('runtime', 'o-i--sm')} Dunton Runtime · last answer 15:18 · browser core OK</div>
      <h3>The Runtime is unavailable</h3>
      <p>Project features stopped answering at 15:18. <b>Browsing is untouched</b>: pages, sign-ins, passwords and downloads belong to the browser, not the Runtime.</p>
      <p><b>Nothing in ${esc(w.project?.name ?? w.space.name)} was lost.</b> Project Knowledge, Keep and Runs wait until it is back.</p>
      <div class="o-card-acts"><button class="o-btn o-btn--primary" data-act="retry">${O.icon('reload', 'o-i--sm')} Retry now</button><button class="o-btn" data-act="toast" data-msg="Runtime log: no answer on the local socket since 15:18 · 3 retries">What failed</button></div>
    </div>`;
    if (kind === 'checking') return `<div class="o-card" role="status"><div class="o-card-prov">${O.icon('runtime', 'o-i--sm')} Dunton Runtime · checking</div><h3>Checking the Runtime…</h3><p>Browsing keeps working while this runs.</p></div>`;
    if (kind === 'health') return `<div class="o-card" role="dialog" aria-label="Health">
      <div class="o-card-prov">Two checks, made separately · 15:20</div>
      <div class="o-verdicts">
        <div class="o-verdict"><span class="o-v">${O.icon('check')}</span><b>Browser core is OK</b><small>Pages, sign-ins, permissions, downloads and extensions for ${esc(w.profile.name)}.</small></div>
        <div class="o-verdict" data-ok="${S.runtime === 'ok'}"><span class="o-v">${O.icon(S.runtime === 'ok' ? 'check' : 'x')}</span><b>Runtime is ${S.runtime === 'ok' ? 'OK' : 'unavailable'}</b><small>Project Knowledge, Keep, Threads sync and Runs${w.project ? ` for ${esc(w.project.name)}` : ''}.</small></div>
      </div></div>`;
    if (kind === 'route') {
      const halden = O.profile('halden');
      return `<div class="o-card" role="alertdialog" aria-label="Route announced">
      <div class="o-card-prov">${O.icon('route', 'o-i--sm')} Route chosen for you · 15:19 · rule for halden.atlassian.net</div>
      <div class="o-hop">${O.mark(w.profile.id, 18)}<span class="o-from">${esc(w.profile.name)}</span>${O.icon('fwd', 'o-i--sm')}${O.mark('halden', 18)}<b>${esc(halden.name)}</b></div>
      <h3>MOB-88 opened in Halden SSO, not here</h3>
      <p>halden.atlassian.net opens with the <b>Halden (client)</b> Profile, so it went to the Halden SSO window, signed in as ${esc(halden.account)}.</p>
      <p>This window is still <b>${esc(w.profile.name)} · ${esc(w.space.name)}</b>.</p>
      <div class="o-card-acts"><button class="o-btn o-btn--primary" data-act="route-go">Go to that window</button><button class="o-btn" data-act="route-undo">${O.icon('undo', 'o-i--sm')} Undo: open here as ${esc(w.profile.name)}</button><button class="o-btn o-btn--ghost" data-act="dismiss">Dismiss <span class="o-kbd">esc</span></button></div>
    </div>`;
    }
    if (kind === 'lease') {
      const run = DN.runs.find(r => r.id === 'r-412');
      return `<div class="o-card" role="dialog" aria-label="Lease held by Run r-412">
      <div class="o-card-prov">${O.mark(w.profile.id, 16)} ${esc(w.profile.name)} Profile · lease granted by you at 15:16</div>
      <h3>Run r-412 is browsing as ${esc(w.profile.name)}</h3>
      <p>${esc(run.title)} · for ${esc(O.project(run.project).name)}</p>
      <dl><dt>Scope</dt><dd>withpersona.com and onfido.com only</dd>
      <dt>It can</dt><dd>Open and read pages with your ${esc(w.profile.name)} sign-ins</dd>
      <dt>It cannot</dt><dd>Use saved passwords, pay, or download</dd>
      <dt>Ends</dt><dd><span class="dn-num">15:24</span> · <span class="dn-num" data-countdown>4:12</span> left</dd>
      <dt>So far</dt><dd>Opened 2 Views, read 3 pages</dd></dl>
      <div class="o-card-acts"><button class="o-btn o-btn--status" data-act="revoke">Revoke now <span class="o-kbd">⌥⌘.</span></button><button class="o-btn" data-act="toast" data-msg="Lease audit: 3 page reads, 2 Views opened, 0 form fills">Open the audit</button></div>
    </div>`;
    }
    return '';
  };

  // ── Spaces popover ───────────────────────────────────────────────────────
  O.spacesHTML = () => `<div class="o-pop" role="dialog" aria-label="Switch this window's space">
    <div class="o-pop-head">Switch this window's space<span>Spaces on one Profile share its sign-ins and cookies. A window holds one space.</span></div>
    <div class="o-pop-body">${DN.profiles.map(p => `
      <div class="o-sp-prof">${O.mark(p.id, 22)}<b>${esc(p.name)}</b><span>${esc(p.account)}</span>${p.managed ? '<em class="o-managed">Managed</em>' : ''}</div>
      ${DN.spaces.filter(s => s.profile === p.id).map(s => `<button class="o-sp-row" data-act="space" data-id="${s.id}" aria-current="${s.id === S.space}">
        <span class="o-sp-name">${esc(s.name)}</span><span class="o-sp-proj">${s.project ? esc(O.project(s.project).name) : 'no Project'}</span>${s.id === S.space ? O.icon('check', 'o-i--sm') : ''}</button>`).join('')}`).join('')}
    </div>
    <div class="o-pop-foot"><button class="o-btn o-btn--ghost" data-act="toast" data-msg="Profiles open in Settings · Profiles">${O.icon('sliders', 'o-i--sm')} Manage Profiles</button><button class="o-btn o-btn--ghost" data-act="toast" data-msg="New space: pick its Profile first">${O.icon('plus', 'o-i--sm')} New space</button></div>
  </div>`;

  // ── All Views list (overflow) ────────────────────────────────────────────
  O.allViewsHTML = () => {
    const groups = [
      ['Pinned', (v) => v.pinned],
      ['Threads', (v) => v.kind === 'thread'],
      ['Run r-412 opened these', (v) => v.run],
      ['Open', (v) => !v.pinned && v.kind !== 'thread' && !v.run],
    ];
    const rows = groups.map(([name, test]) => {
      const list = S.views.map((v, i) => [v, i]).filter(([v]) => test(v));
      if (!list.length) return '';
      return `<div class="o-av-sec">${name} · ${list.length}</div>` + list.map(([v, i]) => `<button class="o-av-row${v.run ? ' o-av-row--run' : ''}" data-act="view" data-i="${i}" data-q="${esc((v.title + ' ' + v.url).toLowerCase())}" aria-current="${i === S.active && !S.workbench}">${O.fav(v)}<span class="t">${esc(v.title)}</span>${v.kind === 'thread' ? `<span class="o-prov">${esc(O.provider(v))}</span>` : `<span class="h">${esc(O.host(v.url))}</span>`}</button>`).join('');
    }).join('');
    return `<div class="o-pop" role="dialog" aria-label="All Views in this space">
      <div class="o-pop-head">${S.views.length} Views in ${esc(O.who().space.name)}<span>Only this space. Other spaces live in their own windows.</span></div>
      <label class="o-av-filter">${O.icon('search', 'o-i--sm')}<input id="o-av-in" placeholder="Filter ${S.views.length} Views" aria-label="Filter Views"></label>
      <div class="o-pop-body">${rows}</div></div>`;
  };

  // ── Pages ────────────────────────────────────────────────────────────────
  const KIND = { persona: 'persona-pricing', figma: 'figma-flows', github: 'github-issue', idealista: 'idealista-listing', gmail: 'gmail-inbox' };
  const BLURB = {
    onfido: 'Check identity documents and selfies in one flow. Plans and minimum terms are on the pricing page.',
    drive: 'PDF · 14 pages · shared with Tessellate Studio by Halden Bank compliance.',
    linear: 'When a returning customer changes payout details, ask for a passkey before saving. Assigned to Ilinca Radu.',
    calendar: 'Tuesday 27 October · Halden squad stand-up 10:00 · Persona sales call 16:00.',
    slack: 'Matei: Persona sent the updated quote, it is in the Drive folder.',
    tokio: 'Tasks are spawned onto the runtime with tokio::spawn and run concurrently.',
    blog: 'We pinned one runtime per core and measured tail latency under mixed IO.',
    youtube: 'A walk through Arroios, Graça, Alvalade and Campo de Ourique.',
    gov: 'Book an appointment to request a tax identification number (NIF).',
    sheets: 'Rows: vendor, price per check, minimum term, EU data residency, liveness check.',
    confluence: 'Every new device needs a liveness check before the first payout.',
    jira: 'Liveness check on new devices · In progress · Halden mobile team.',
  };
  const threadPage = v => `<div class="site o-chat"><div class="site-nav"><b>${esc(O.provider(v))}</b><span>${esc(v.title)}</span></div><div class="chat">
    <p class="msg me"><span class="who">You</span>Compare Persona and Onfido for Halden's document check. Keep it to pricing and contract terms.</p>
    <p class="msg"><span class="who">${esc(O.provider(v))}</span>Persona is free up to 500 verifications a month, then $1.50 per verification, billed monthly. Onfido's pricing PDF from 22 October asks for a 12-month minimum contract. Persona fits a pilot better; Onfido may cost less at volume, but only a sales call will confirm it.</p>
    <p class="msg me"><span class="who">You</span>Does either keep identity data inside the EU?</p>
    <p class="msg"><span class="who">${esc(O.provider(v))}</span>Persona lists EU data residency on its Enterprise plan. Onfido mentions EU data residency without naming a plan, so ask on the call.</p>
  </div></div>`;
  O.pageHTML = v => {
    if (!v) return '';
    if (v.kind === 'thread') return threadPage(v);
    if (KIND[v.site] && !v.run && !v.generic) return Sites.render(KIND[v.site]);
    const s = DN.sites[v.site] ?? { name: 'Search' };
    const blurb = v.site ? (BLURB[v.site] ?? '') : `Results for “${v.title.replace(/ · Search$/, '')}”.`;
    return `<div class="site"><div class="site-nav"><b>${esc(s.name)}</b><span>${esc(O.host(v.url))}</span></div><div class="site-wrap"><h1 style="font-size:30px;line-height:1.2;margin:10px 0 10px;letter-spacing:-.01em">${esc(v.title)}</h1><p style="color:#4b4f63;max-width:640px;margin:0">${esc(blurb)}</p></div></div>`;
  };

  // ── Project workbench ────────────────────────────────────────────────────
  O.workbenchHTML = ({ back = '' } = {}) => {
    const w = O.who();
    const p = w.project;
    const backBtn = back ? `<button class="o-btn" data-act="wb-close">${O.icon('back', 'o-i--sm')} ${esc(back)} <span class="o-kbd">esc</span></button>` : '';
    if (!p) return `<div class="o-wb"><div class="o-wb-head"><span class="o-wb-id"></span>${backBtn}</div><div class="o-wb-empty">
      <h2>no Project in this space</h2><p>${esc(w.space.name)} on the ${esc(w.profile.name)} Profile is for ordinary browsing. Nothing here is kept until you start a Project.</p>
      <button class="o-btn o-btn--primary" data-act="toast" data-msg="New Project: name it, then pick which Views to keep">${O.icon('plus', 'o-i--sm')} Start a Project from these ${S.views.length} Views</button></div></div>`;
    const run = DN.runs.find(r => r.project === p.id);
    const threads = DN.threads.filter(t => t.project === p.id);
    const kn = DN.knowledge;
    return `<div class="o-wb" role="region" aria-label="Project workbench: ${esc(p.name)}">
      <div class="o-wb-head"><div class="o-wb-id"><h2>${esc(p.name)}</h2>
        <p>${O.icon('project', 'o-i--sm')} Project · open in ${O.mark(w.profile.id, 16)} <b>${esc(w.profile.name)}</b> · ${esc(w.space.name)} space · last change ${esc(p.last)}</p></div>${backBtn}</div>
      ${S.runtime !== 'ok' ? `<div class="o-wb-paused">${O.icon('alert', 'o-i--sm')} The Runtime is unavailable. This is the copy from 15:18; changes wait until it is back.</div>` : ''}
      <div class="o-wb-grid"><div>
        <section class="o-wb-decision o-contour"><span class="o-att" data-a="${p.attention}">${O.ATT[p.attention]}</span>
          <h3>${esc(p.why)}</h3><p>2 findings, 1 proposal from Run r-412 and 1 open question point at this.</p>
          <div class="o-card-acts"><button class="o-btn o-btn--primary" data-act="toast" data-msg="Evidence: 4 items, newest first">Review the evidence</button><button class="o-btn" data-act="toast" data-msg="Pick the sources for a new Thread first. Nothing is sent until you grant them.">${O.icon('thread', 'o-i--sm')} Ask in a new Thread…</button></div></section>
        <h4 class="o-wb-h">Project Knowledge <span>${kn.length}</span></h4>
        <ul class="o-wb-list">${kn.map(k => `<li><span class="o-kind">${k.kind}</span><span class="t">${esc(k.title)}<small>${esc(k.meta)}</small></span>${k.kind === 'proposal' ? '<button class="o-btn" data-act="toast" data-msg="Proposal opened for review">Review</button>' : ''}</li>`).join('')}</ul>
      </div><aside class="o-wb-aside">
        <section><h4 class="o-wb-h">Run <span>${run.id}</span></h4><ul class="o-wb-list"><li>${O.icon('run', 'o-i--sm')}<span class="t">${esc(run.title)}<small>${esc(run.detail)} · ${run.sources} sources · took ${run.took}</small></span></li></ul></section>
        <section><h4 class="o-wb-h">Threads <span>${threads.length}</span></h4><ul class="o-wb-list">${threads.map(t => `<li><span class="o-tfav">${O.icon('thread', 'o-i--sm')}</span><span class="t">${esc(t.title)}<small>${esc(DN.sites[t.provider].name)} · ${t.messages} messages · ${esc(t.last)}</small></span></li>`).join('')}</ul></section>
        <p class="o-wb-counts">${p.counts.sources} sources · ${p.counts.decisions} decisions · ${p.counts.threads} Threads · ${S.views.length} Views</p>
        <p class="o-wb-note">Opening this read no page, called no model and changed nothing.</p>
      </aside></div></div>`;
  };

  // ── Palette ──────────────────────────────────────────────────────────────
  // Go = the address (switch to an open View, go, search, or hand a query to Knowledge).
  // Knowledge = this Project only; Find reads the local index; Change and Ask never act without review.
  function palRows() {
    const { mode, q } = S.palette;
    const ql = q.trim().toLowerCase();
    const w = O.who();
    const cur = O.view_();
    const rows = [];
    if (mode === 'go') {
      if (!ql || (cur && ql === cur.url.toLowerCase())) {
        rows.push({ sec: 'This View', icon: 'reload', t: `Reload ${cur.url}`, m: `${w.profile.name} · ${w.space.name}`, act: 'reload' });
        S.views.forEach((v, i) => { if (i !== S.active && rows.length < 7) rows.push({ sec: 'Switch to an open View', fav: v, t: v.title, m: O.host(v.url), act: 'view', i }); });
      } else {
        S.views.forEach((v, i) => { if ((v.title + ' ' + v.url).toLowerCase().includes(ql)) rows.push({ sec: 'Switch to an open View', fav: v, t: v.title, m: O.host(v.url), act: 'view', i }); });
        const urlish = /\.[a-z]{2,}/.test(ql) && !/\s/.test(ql);
        rows.push({ sec: `Go · opens in ${w.profile.name} · ${w.space.name}`, icon: urlish ? 'globe' : 'search', t: urlish ? q.trim() : `Search the web for “${q.trim()}”`, m: urlish ? 'Open in a new View' : 'duckduckgo.com · new View', act: 'go' });
        if (w.project) {
          const n = DN.knowledge.filter(k => (k.title + ' ' + k.meta).toLowerCase().includes(ql)).length;
          rows.push({ sec: 'Project Knowledge', icon: 'book', v: 'find', t: `Find “${q.trim()}” in ${w.project.name}`, m: `${n} local match${n === 1 ? '' : 'es'} · no model · Tab`, act: 'to-knowledge' });
        }
      }
      return rows;
    }
    if (!w.project) {
      rows.push({ sec: 'No Project in this space', icon: 'compass', t: 'Start a Project for this space', m: 'General spaces keep nothing until you start one', act: 'toast', msg: 'New Project: name it, then pick which Views to keep' });
      return rows;
    }
    if (S.runtime !== 'ok') {
      rows.push({ sec: 'Paused', icon: 'alert', t: 'Project Knowledge is paused: the Runtime is unavailable', m: 'Go still works · press Tab', act: 'retry' });
      return rows;
    }
    const finds = DN.knowledge.filter(k => k.kind !== 'proposal' && (!ql || (k.title + ' ' + k.meta).toLowerCase().includes(ql))).slice(0, 4);
    finds.forEach(k => rows.push({ sec: 'Find · reads this Project’s local index only', icon: 'book', v: 'find', t: k.title, m: `${k.kind} · ${k.meta}`, act: 'find' }));
    if (!finds.length) rows.push({ sec: 'Find · reads this Project’s local index only', icon: 'search', v: 'find', t: `No local match for “${q.trim()}”`, m: 'Try fewer words', act: null });
    rows.push({ sec: 'Change · a typed change you review before it is saved', icon: 'edit', v: 'change', t: 'Review: mark “Onfido 12-month minimum” as out of date', m: 'Proposal from Run r-412 · waiting for you', act: 'change' });
    rows.push({ sec: 'Ask · you pick sources and grant them, then a Thread starts', icon: 'thread', v: 'ask', t: ql ? `Ask “${q.trim()}” in a new Thread` : 'Ask in a new Thread…', m: 'Nothing is sent until you pick sources', act: 'ask' });
    return rows;
  }
  O.palRows = palRows;
  function palListHTML() {
    const rows = palRows();
    if (S.palette.sel >= rows.length) S.palette.sel = Math.max(0, rows.length - 1);
    let sec = '';
    return rows.map((r, i) => {
      const head = r.sec !== sec ? `<div class="o-pal-sec" role="presentation">${esc((sec = r.sec))}</div>` : '';
      const lead = r.fav ? `<span class="o-pal-lead" style="background:transparent">${O.fav(r.fav)}</span>` : `<span class="o-pal-lead" data-v="${r.v ?? ''}">${O.icon(r.icon, 'o-i--sm')}</span>`;
      const sel = i === S.palette.sel;
      return `${head}<div class="o-pal-row" role="option" id="o-pr-${i}" data-pi="${i}" aria-selected="${sel}"${r.act ? '' : ' aria-disabled="true"'}>${lead}<span class="o-pal-txt"><span class="t">${esc(r.t)}</span><span class="m">${esc(r.m)}</span></span>${sel && r.act ? '<span class="o-kbd">↵</span>' : ''}</div>`;
    }).join('');
  }
  O.palInputHTML = (cls = '') => `<input id="o-pal-in" class="o-pal-in ${cls}" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="o-pal-list" aria-label="${S.palette.mode === 'go' ? 'Address or search' : 'Search Project Knowledge'}" placeholder="${S.palette.mode === 'go' ? 'Type an address, search, or an open View' : 'Find in ' + esc(O.who().project?.name ?? 'this space')}" value="${esc(S.palette.q)}">`;
  O.palModesHTML = () => `<span class="o-pal-modes" role="group" aria-label="Palette mode">
    <button type="button" data-act="pal-mode" data-m="go" aria-pressed="${S.palette.mode === 'go'}">${O.icon('globe', 'o-i--sm')}Go <span class="o-kbd">⌘L</span></button>
    <button type="button" data-act="pal-mode" data-m="knowledge" aria-pressed="${S.palette.mode === 'knowledge'}">${O.icon('book', 'o-i--sm')}Knowledge <span class="o-kbd">⌘K</span></button></span>`;
  O.palScopeHTML = () => {
    const w = O.who();
    if (S.palette.mode === 'go') return `<span class="o-scope">Opens in ${O.mark(w.profile.id, 16)}<b>${esc(w.profile.name)}</b>·<b>${esc(w.space.name)}</b></span>`;
    if (!w.project) return `<span class="o-scope">${esc(w.space.name)} has no Project</span>`;
    return `<span class="o-scope">${O.icon('project', 'o-i--sm')}<b>${esc(w.project.name)}</b><span class="dn-num">${w.project.counts.sources} sources · ${w.project.counts.decisions} decisions</span></span>`;
  };
  O.palListWrapHTML = () => `<div class="o-pal-list" id="o-pal-list" role="listbox" aria-label="Results">${palListHTML()}</div>`;
  O.palFootHTML = () => S.palette.mode === 'go'
    ? `<div class="o-pal-foot"><span class="o-promise">Typing searches open Views and history on this device only.</span><span>↑↓ move</span><span>↵ open</span><span>Tab Knowledge</span><span>esc close</span></div>`
    : `<div class="o-pal-foot"><span class="o-promise">Typing never calls a model or reads this page.</span><span>↑↓ move</span><span>↵ choose</span><span>Tab Go</span><span>esc close</span></div>`;

  function palRefresh() {
    const list = document.getElementById('o-pal-list');
    if (list) list.innerHTML = palListHTML();
    const sel = document.getElementById('o-pr-' + S.palette.sel);
    sel?.scrollIntoView({ block: 'nearest' });
    document.getElementById('o-pal-in')?.setAttribute('aria-activedescendant', 'o-pr-' + S.palette.sel);
  }
  O.openPalette = (mode, q, selectAll = false) => {
    const cur = O.view_();
    S.palette = { mode, q: q ?? (mode === 'go' && cur ? cur.url : ''), sel: 0, selectAll: q == null && mode === 'go' ? true : selectAll };
    S.popover = null;
    S.card = S.card === 'route' ? null : S.card;
    O.render();
  };
  O.closePalette = () => { S.palette = null; O.render(); };
  function palMove(d) {
    const rows = palRows();
    let i = S.palette.sel;
    for (let n = 0; n < rows.length; n++) { i = (i + d + rows.length) % rows.length; if (rows[i].act) break; }
    S.palette.sel = i;
    palRefresh();
  }
  function palPick(i) {
    const r = palRows()[i];
    if (!r || !r.act) return;
    const q = S.palette.q.trim();
    S.palette = null;
    if (r.act === 'view') { S.active = r.i; S.workbench = false; }
    else if (r.act === 'reload') { O.render(); O.load(); return; }
    else if (r.act === 'go') {
      const urlish = /\.[a-z]{2,}/.test(q.toLowerCase()) && !/\s/.test(q);
      S.views.push(urlish ? { site: null, title: q, url: q, generic: true } : { site: null, title: `${q} · Search`, url: `duckduckgo.com/?q=${encodeURIComponent(q)}` });
      S.active = S.views.length - 1; S.workbench = false; O.render(); O.load(); return;
    }
    else if (r.act === 'to-knowledge') { S.palette = { mode: 'knowledge', q, sel: 0 }; }
    else if (r.act === 'find' || r.act === 'change') { S.workbench = true; }
    else if (r.act === 'ask') { O.render(); O.receipt('drafted', 'New Thread drafted in ' + (O.who().project?.name ?? ''), 'Pick its sources next · nothing was sent'); return; }
    else if (r.act === 'retry') { O.render(); retry(); return; }
    else if (r.act === 'toast') { O.render(); O.receipt('noted', r.msg); return; }
    O.render();
  }
  function bindPalette() {
    const input = document.getElementById('o-pal-in');
    if (!input || !S.palette) return;
    input.focus();
    if (S.palette.selectAll) { input.select(); S.palette.selectAll = false; }
    else input.setSelectionRange(input.value.length, input.value.length);
    input.setAttribute('aria-activedescendant', 'o-pr-' + S.palette.sel);
    input.addEventListener('input', () => { S.palette.q = input.value; S.palette.sel = 0; palRefresh(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); palMove(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); palMove(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); palPick(S.palette.sel); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); O.closePalette(); }
      else if (e.key === 'Tab') { e.preventDefault(); S.palette.mode = S.palette.mode === 'go' ? 'knowledge' : 'go'; S.palette.sel = 0; O.render(); }
      else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopPropagation(); S.palette.mode === 'knowledge' ? O.closePalette() : ((S.palette.mode = 'knowledge'), (S.palette.sel = 0), O.render()); }
    });
    const list = document.getElementById('o-pal-list');
    list?.addEventListener('mousemove', e => { const row = e.target.closest('[data-pi]'); if (row && +row.dataset.pi !== S.palette.sel) { S.palette.sel = +row.dataset.pi; palRefresh(); } });
    list?.addEventListener('mousedown', e => { const row = e.target.closest('[data-pi]'); if (row) { e.preventDefault(); palPick(+row.dataset.pi); } });
  }

  // ── Lease, runtime, load ─────────────────────────────────────────────────
  O.startLease = (openCard = false) => {
    S.lease = { id: 'r-412', ends: Date.now() + 252000 };
    S.views.push(...clone(RUN_VIEWS));
    if (openCard) S.popover = 'lease';
  };
  O.leftText = () => {
    if (!S.lease) return '0:00';
    const left = Math.max(0, Math.round((S.lease.ends - Date.now()) / 1000));
    return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  };
  O.leaseFrac = () => (S.lease ? Math.max(0, (S.lease.ends - Date.now()) / 1000) / LEASE_TOTAL : 0);
  function endLease(word, line) {
    S.lease = null;
    S.views.forEach(v => { if (v.run) { v.fromRun = v.run; v.run = null; } });
    if (S.popover === 'lease') S.popover = null;
    O.render();
    O.receipt(word, line, '2 Views it opened stay open for you to review');
  }
  O.revoke = () => S.lease && endLease('revoked', 'r-412 stopped at 15:20 · Studio is yours alone again');
  function retry() {
    S.runtime = 'checking'; S.card = 'checking'; O.render();
    setTimeout(() => { S.runtime = 'ok'; S.card = null; O.render(); O.receipt('back', 'Runtime answered at 15:20', 'Project features resumed · nothing was lost'); }, 900);
  }
  O.load = () => {
    document.querySelectorAll('.o-datum').forEach(d => {
      d.classList.remove('is-loading'); void d.offsetWidth; d.classList.add('is-loading');
      setTimeout(() => d.classList.remove('is-loading'), 900);
    });
  };
  setInterval(() => {
    if (!S.lease) return;
    const txt = O.leftText();
    document.querySelectorAll('[data-countdown]').forEach(n => (n.textContent = txt));
    document.querySelectorAll('[data-lease-frac]').forEach(n => n.style.setProperty('--frac', O.leaseFrac()));
    if (txt === '0:00') endLease('ended', 'Lease for r-412 expired at 15:24');
  }, 1000);

  // ── Actions ──────────────────────────────────────────────────────────────
  const ACTS = (O.acts = {
    view: el => { S.active = +el.dataset.i; S.workbench = false; S.overview = false; S.popover = null; },
    'close-view': el => {
      const i = +el.dataset.i; const v = S.views[i];
      if (S.views.length <= 1) return;
      S.views.splice(i, 1);
      if (S.active >= i && S.active > 0) S.active--;
      if (v.kind === 'thread') setTimeout(() => O.receipt('kept', `Thread “${v.title}” is still in the Project`, 'Only its View closed'), 0);
    },
    space: el => setSpace(el.dataset.id),
    spaces: () => { S.popover = S.popover === 'spaces' ? null : 'spaces'; S.card = null; },
    'lease-card': () => { S.popover = S.popover === 'lease' ? null : 'lease'; },
    revoke: () => { O.revoke(); return false; },
    health: () => { S.card = S.card ? null : S.runtime === 'ok' ? 'health' : 'runtime'; S.popover = null; },
    retry: () => { retry(); return false; },
    'route-undo': () => {
      S.card = null;
      S.views.push({ site: 'jira', title: 'MOB-88 Liveness check on new devices', url: 'halden.atlassian.net/browse/MOB-88' });
      S.active = S.views.length - 1;
      setTimeout(() => O.receipt('undone', `MOB-88 opened here as ${O.who().profile.name}`, 'The rule stays for next time · change it in Routes'), 0);
    },
    'route-go': () => { S.card = null; setTimeout(() => O.receipt('noted', 'The Halden SSO window would come forward here'), 0); },
    wb: () => { S.workbench = !S.workbench; S.popover = null; },
    'wb-close': () => { S.workbench = false; },
    pal: () => { O.openPalette('go'); return false; },
    'pal-k': () => { O.openPalette('knowledge'); return false; },
    'pal-mode': el => { S.palette.mode = el.dataset.m; S.palette.sel = 0; },
    overview: () => { S.overview = !S.overview; S.popover = null; },
    'new-view': () => { O.openPalette('go', ''); return false; },
    reload: () => { O.load(); return false; },
    back: () => { O.load(); return false; },
    fwd: () => false,
    dismiss: () => { S.card = null; S.popover = null; },
    keep: () => { const v = O.view_(); const p = O.who().project; setTimeout(() => p ? O.receipt('kept', `${v.title} · in ${p.name}`, `${p.counts.sources + 1} sources`) : O.receipt('noted', 'No Project here to keep into · start one first'), 0); return true; },
    bookmark: () => { setTimeout(() => O.receipt('bookmarked', `${O.view_().title} · ${O.who().profile.name} Library`, 'Not part of any Project'), 0); return true; },
    toast: el => { setTimeout(() => O.receipt('noted', el.dataset.msg), 0); },
  });
  function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (el) {
      const fn = ACTS[el.dataset.act];
      if (!fn) return;
      e.preventDefault();
      const out = fn(el);
      if (out !== false) O.render();
      return;
    }
    // A click outside any open layer closes it.
    if ((S.popover || S.card || S.overview) && !e.target.closest('.o-pop, .o-card, .o-layer')) {
      S.popover = null; S.overview = false;
      if (S.card !== 'runtime' && S.card !== 'route') S.card = null;
      O.render();
    }
    if (S.palette && !e.target.closest('.o-pal, #o-pal-in, .o-layer')) O.closePalette();
  }
  function onKey(e) {
    if (e.target.id === 'o-pal-in') return;
    const meta = e.metaKey || e.ctrlKey;
    const k = e.key.toLowerCase();
    if (meta && k === 'k') { e.preventDefault(); O.openPalette('knowledge'); return; }
    if (meta && k === 'l') { e.preventDefault(); O.openPalette('go'); return; }
    if (meta && k === 'j') { e.preventDefault(); S.workbench = !S.workbench; O.render(); return; }
    if (e.metaKey && e.altKey && e.code === 'Period') { e.preventDefault(); O.revoke(); return; }
    if (meta && /^[1-9]$/.test(e.key)) { const i = Math.min(+e.key, S.views.length) - 1; e.preventDefault(); S.active = e.key === '9' ? S.views.length - 1 : i; S.workbench = false; O.render(); return; }
    if (e.key === 'Escape') {
      if (S.popover || S.card || S.overview) { S.popover = null; S.card = null; S.overview = false; }
      else if (S.workbench) S.workbench = false;
      else return;
      O.render(); return;
    }
    // Type-to-navigate only while focus is on the chrome or nowhere; a focused page keeps its own keys.
    const t = e.target;
    const onChrome = t === document.body || t.closest?.('[data-chrome]');
    if (onChrome && !meta && !e.altKey && e.key.length === 1 && /\S/.test(e.key) && !t.matches('input, textarea')) {
      e.preventDefault(); O.openPalette('go', e.key);
    }
  }

  // ── Boot ─────────────────────────────────────────────────────────────────
  O.STATES = [
    { id: 'default', label: 'Default · Persona pricing' },
    { id: 'palette', label: 'Palette summoned' },
    { id: 'lease', label: 'Run r-412 holds a lease' },
    { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'overflow', label: 'Many Views (16)' },
    { id: 'general', label: 'General space, no Project' },
    { id: 'workbench', label: 'Project workbench open' },
    { id: 'thread', label: 'Thread View active' },
    { id: 'route', label: 'Route announced (other Profile)' },
  ];
  O.apply = id => {
    reset();
    const o = O.opts;
    if (id === 'palette') S.palette = { mode: o.palMode ?? 'go', q: o.palQ ?? 'onfido', sel: 0 };
    if (id === 'lease') O.startLease(o.leaseCard ?? false);
    if (id === 'runtime-down') { S.runtime = 'down'; S.card = 'runtime'; }
    if (id === 'overflow') { S.views.push(...clone(EXTRA)); S.overview = o.overflowOpen ?? true; }
    if (id === 'general') setSpace('studio-general');
    if (id === 'workbench') S.workbench = true;
    if (id === 'thread') S.active = S.views.findIndex(v => v.kind === 'thread');
    if (id === 'route') S.card = 'route';
    o.onApply?.(id);
  };
  O.render = () => {
    O.view();
    bindPalette();
    const av = document.getElementById('o-av-in');
    av?.addEventListener('input', () => {
      const q = av.value.trim().toLowerCase();
      document.querySelectorAll('.o-av-row').forEach(r => (r.hidden = !!q && !r.dataset.q.includes(q)));
    });
    if (S.lease) document.querySelectorAll('[data-lease-frac]').forEach(n => n.style.setProperty('--frac', O.leaseFrac()));
    O.after?.();
  };
  O.boot = (opts = {}) => {
    O.opts = opts;
    Sites.render('persona-pricing'); // injects the stand-in site styles once
    reset();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    Proto.states(O.STATES, id => { O.apply(id); O.render(); });
  };
})();
