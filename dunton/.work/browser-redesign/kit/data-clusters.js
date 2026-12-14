// Fixtures the eight cluster builds asked for (wave 1.5, core/REQUESTS.md R-notes-<cluster>-<author>). Loaded after kit/data.js by
// one/core/manifest.js only; round-1 originals never load it. Additive only: new top-level keys, and new records
// appended to existing lists. Existing records are never changed, so API 1 views keep rendering the same.
(() => {
  const D = window.DuntonData;
  if (!D) throw new Error('kit/data-clusters.js needs kit/data.js first');

  // ── New sites and page kinds ──
  D.sites.wikipedia = { name: 'Wikipedia', color: '#202122', letter: 'W' };
  D.sites.hn = { name: 'Hacker News', color: '#ff6600', letter: 'Y' };
  D.sites.slackapp = { name: 'Slack (app)', color: '#4a154b', letter: 'S' };
  D.sites.formsgov = { name: 'Formulare Guvern', color: '#002b7f', letter: 'G' };
  D.sites.nature = { name: 'Nature', color: '#0a6a6a', letter: 'N' };
  Object.assign(D.siteKinds, { wikipedia: 'wikipedia-article', hn: 'hn-thread', slackapp: 'slack-app', formsgov: 'forms-gov-ro', nature: 'nature-paper' });

  // ── 4. Identity: new Projects, spaces and their tabs (first, so later sections can point at them) ──
  D.projects.push({ id: 'q1-hiring', name: 'Q1 hiring', attention: 'quiet', why: 'No space yet', last: 'yesterday', glyph: 'person',
    objective: 'Hire two product designers by March.', counts: { sources: 3, decisions: 0, threads: 0, views: 0 } });
  D.spaces.push({ id: 'studio-halden-review', name: 'Bank review', profile: 'studio', project: 'halden' });
  D.spaces.push({ id: 'halden-staging', name: 'Staging', profile: 'halden', project: 'halden' });
  D.views['studio-halden-review'] = [
    { site: 'figma', title: 'Onboarding v3 · Review notes', url: 'figma.com/design/k2Pq/Onboarding-v3?node-id=140' },
    { site: 'drive', title: 'Halden bank review checklist.pdf', url: 'drive.google.com/file/d/1Bk…/view' },
    { site: 'linear', title: 'HAL-221 Bank review feedback round', url: 'linear.app/tessellate/issue/HAL-221' },
  ];
  D.views['halden-staging'] = [
    { site: 'confluence', title: 'Staging environment · access and test accounts', url: 'halden.atlassian.net/wiki/spaces/MOB/pages/102' },
    { site: 'jira', title: 'MOB-96 Staging build fails liveness check', url: 'halden.atlassian.net/browse/MOB-96' },
  ];
  D.loads.month3['studio-halden-review'] = D.views['studio-halden-review'];
  D.loads.month3['halden-staging'] = D.views['halden-staging'];
  D.loads.one['studio-halden-review'] = D.views['studio-halden-review'].slice(0, 1);
  D.loads.one['halden-staging'] = D.views['halden-staging'].slice(0, 1);

  // No two Profiles share a tile (colour · shape · texture, OP14): Northwind Freight is chart-4, not Studio's chart-1 square
  // with lines (R-ux2-P4-10). Five chart colours serve 15 Profiles, so a colour repeats only with another shape and texture.
  D.manyProfiles = [
    { id: 'c-northwind', name: 'Northwind Freight', account: 'ilinca@northwind.example', mark: 'N', tint: 'chart-4', shape: 'square', texture: 'lines', group: 'Clients', pinned: true },
    { id: 'c-arcadia', name: 'Arcadia Health', account: 'i.radu@arcadia.example', mark: 'A', tint: 'chart-3', shape: 'shield', texture: 'ring', group: 'Clients' },
    { id: 'c-fabrica', name: 'Fabrica Textile Cooperative of Northern Portugal (design contract)', account: 'ilinca@fabrica.example', mark: 'F', tint: 'chart-4', shape: 'hexagon', texture: 'dots', group: 'Clients' },
    { id: 'c-kestrel', name: 'Kestrel Energy', account: 'ilinca@kestrel.example', mark: 'K', tint: 'chart-2', shape: 'circle', texture: 'lines', group: 'Clients' },
    { id: 's-design', name: 'Design crit', account: 'crit@tessellate.studio', mark: 'D', tint: 'chart-5', shape: 'hexagon', texture: 'ring', group: 'Tessellate team' },
    { id: 's-admin', name: 'Studio admin', account: 'admin@tessellate.studio', mark: 'A', tint: 'chart-2', shape: 'square', texture: 'dots', group: 'Tessellate team' },
    { id: 's-hiring', name: 'Hiring', account: 'hiring@tessellate.studio', mark: 'H', tint: 'chart-3', shape: 'circle', texture: 'ring', group: 'Tessellate team', pinned: true },
    { id: 's-finance', name: 'Finance', account: 'finance@tessellate.studio', mark: 'F', tint: 'chart-4', shape: 'shield', texture: 'lines', group: 'Tessellate team' },
    { id: 'p-family', name: 'Family', account: 'ilinca.family@gmail.com', mark: 'Y', tint: 'chart-1', shape: 'circle', texture: 'dots', group: 'Personal-ish' },
    { id: 'p-side', name: 'Side projects', account: 'ilinca.makes@gmail.com', mark: 'S', tint: 'chart-5', shape: 'square', texture: 'ring', group: 'Personal-ish' },
    { id: 'p-travel', name: 'Travel', account: 'ilinca.travel@gmail.com', mark: 'T', tint: 'chart-3', shape: 'hexagon', texture: 'lines', group: 'Personal-ish' },
    { id: 'p-shop', name: 'Shopping', account: 'ilinca.shop@gmail.com', mark: 'O', tint: 'chart-2', shape: 'shield', texture: 'dots', group: 'Personal-ish' },
  ];
  D.profileStats = {
    studio: { windows: 3, tabs: 14, glanceArchive: 38, linkRules: 4, storage: '1.2 GB', permissions: 9, lastSession: 'Mon 26 Oct · 23:48', downloads: 3 },
    personal: { windows: 2, tabs: 5, glanceArchive: 21, linkRules: 2, storage: '640 MB', permissions: 4, lastSession: 'Mon 26 Oct · 22:10', downloads: 1 },
    halden: { windows: 1, tabs: 2, glanceArchive: 6, linkRules: 0, storage: '210 MB', permissions: 2, lastSession: 'Fri 23 Oct · 17:30', downloads: 0 },
  };
  D.profileDraft = { id: 'freelance', name: 'Freelance', account: 'ilinca@freelance.example', mark: 'F', tint: 'chart-3', shape: 'hexagon', texture: 'ring' };

  // ── 1. Routing ──
  D.rules = [
    { id: 'rule-figma', site: 'figma.com', path: null, scope: 'site', space: 'studio-halden', policy: 'always', created: '3 Oct 2026', lastFired: 'Today 13:04', fired: 31 },
    { id: 'rule-tokio', site: 'github.com', path: '/tokio-rs', scope: 'path', space: 'studio-runtime', policy: 'always', created: '9 Oct 2026', lastFired: 'Today 15:02', fired: 12 },
    { id: 'rule-idealista', site: 'idealista.pt', path: null, scope: 'site', space: 'personal-lisbon', policy: 'always', created: '14 Oct 2026', lastFired: 'Yesterday 21:40', fired: 18 },
    { id: 'rule-linear', site: 'linear.app', path: null, scope: 'site', space: 'studio-halden', policy: 'ask', created: '5 Oct 2026', lastFired: '20 Oct 2026', fired: 7, paused: true },
    { id: 'rule-confluence', site: 'halden.atlassian.net', path: null, scope: 'site', space: 'halden-sso', policy: 'always', created: '22 Oct 2026', lastFired: null, fired: 0 },
    { id: 'rule-sheets', site: 'docs.google.com', path: '/spreadsheets', scope: 'path', space: 'personal-lisbon', policy: 'ask', created: '21 Oct 2026', lastFired: '26 Oct 2026', fired: 3, correction: 'Correction you accepted · 21 Oct 2026' },
  ];
  D.external = [
    { id: 'ext-1', app: 'Slack', url: 'figma.com/design/k2Pq/Onboarding-v3?node-id=92', title: 'Onboarding v3 · Document capture', site: 'figma', at: '14:12', openedIn: 'studio-halden' },
    { id: 'ext-2', app: 'Mail', url: 'idealista.pt/imovel/33829104', title: 'T2 apartment in Arroios · €1,450/month', site: 'idealista', at: '13:55', openedIn: 'personal-lisbon', duplicateOfTitle: 'T2 apartment in Arroios · €1,450/month' },
    { id: 'ext-3', app: 'Linear', url: 'github.com/tessellate/halden-app/pull/418', title: 'Add passkey step-up flow #418', site: 'github', at: '11:30', openedIn: null },
    { id: 'ext-4', app: 'Calendar', url: 'calendar.google.com/calendar/u/0/r/eventedit/7c', title: 'Halden vendor decision call · Fri 30 Oct 11:00', site: 'calendar', at: '09:30', openedIn: 'studio-general' },
    { id: 'ext-5', app: 'Slack', url: 'github.com/tokio-rs/tokio/issues/6431', title: 'Task starvation under heavy IO · Issue #6431', site: 'github', at: 'Mon 26 Oct · 17:48', openedIn: 'studio-runtime' },
  ];

  // ── 2. Browser basics ──
  const hist = [
    ['h01', 'Tue 27 Oct', '15:02', 'Task starvation under heavy IO · Issue #6431', 'github.com/tokio-rs/tokio/issues/6431', 'github', 'studio-runtime', 'page'],
    ['h02', 'Tue 27 Oct', '14:31', 'brr-talk-slides.key · Google Drive', 'drive.google.com/file/d/1Tk…/view', 'drive', null, 'page'],
    ['h03', 'Tue 27 Oct', '13:41', 'Pricing · Persona', 'withpersona.com/pricing', 'persona', 'studio-halden', 'page'],
    ['h04', 'Tue 27 Oct', '13:20', 'Document verification · Onfido', 'onfido.com/document-verification', 'onfido', 'studio-halden', 'page'],
    ['h05', 'Tue 27 Oct', '11:04', 'HAL-212 Step-up auth with passkeys', 'linear.app/tessellate/issue/HAL-212', 'linear', 'studio-halden', 'page'],
    ['h06', 'Tue 27 Oct', '10:12', 'Octopus - Wikipedia', 'en.wikipedia.org/wiki/Octopus', 'wikipedia', null, 'glance'],
    ['h07', 'Tue 27 Oct', '09:30', 'Week of 26 October', 'calendar.google.com/calendar/u/0/r/week', 'calendar', 'studio-general', 'page'],
    ['h08', 'Mon 26 Oct', '21:40', 'T2 apartment in Arroios · €1,450/month', 'idealista.pt/imovel/33829104', 'idealista', 'personal-lisbon', 'page'],
    ['h09', 'Mon 26 Oct', '19:15', 'Lisbon neighbourhoods, an honest guide', 'youtube.com/watch?v=q8Lm…', 'youtube', null, 'page'],
    ['h10', 'Mon 26 Oct', '17:48', 'Per-core scheduling, measured', 'brr.engineering/posts/per-core-scheduling-measured', 'blog', 'studio-runtime', 'page'],
    ['h11', 'Mon 26 Oct', '16:20', 'Local-first software: you own your data, in spite of the cloud', 'news.ycombinator.com/item?id=41022817', 'hn', null, 'glance'],
    ['h12', 'Mon 26 Oct', '11:02', 'Inbox (12) · ilinca@tessellate.studio', 'mail.google.com/mail/u/0/#inbox', 'gmail', 'studio-general', 'page'],
    ['h13', 'Sun 25 Oct', '20:05', 'Schools shortlist', 'docs.google.com/spreadsheets/d/1Qx…', 'sheets', 'personal-lisbon', 'page'],
    ['h14', 'Sun 25 Oct', '18:30', 'Book a NIF appointment · e-balcão', 'portaldasfinancas.gov.pt/at/html/index.html', 'gov', 'personal-lisbon', 'page'],
    ['h15', 'Sat 24 Oct', '12:44', 'Pricing · Persona (captured as a finding)', 'withpersona.com/pricing', 'persona', 'studio-halden', 'kept'],
    ['h16', 'Sat 24 Oct', '10:10', 'smol-rs/smol: A small and fast async runtime', 'github.com/smol-rs/smol', 'github', 'studio-runtime', 'page'],
    ['h17', 'Fri 23 Oct', '17:30', 'Mobile onboarding · compliance notes', 'halden.atlassian.net/wiki/spaces/MOB/pages/88', 'confluence', null, 'page'],
    ['h18', 'Fri 23 Oct', '15:42', 'MOB-88 Liveness check on new devices', 'halden.atlassian.net/browse/MOB-88', 'jira', null, 'page'],
    ['h19', 'Fri 23 Oct', '09:15', 'Spawning · Tokio tutorial', 'tokio.rs/tokio/tutorial/spawning', 'tokio', 'studio-runtime', 'page'],
    ['h20', 'Thu 22 Oct', '16:48', 'Onboarding v3 · Flows', 'figma.com/design/k2Pq/Onboarding-v3', 'figma', 'studio-halden', 'page'],
    ['h21', 'Thu 22 Oct', '11:30', 'Halden KYC requirements v2.pdf', 'drive.google.com/file/d/1hK…/view', 'drive', 'studio-halden', 'page'],
    ['h22', 'Thu 22 Oct', '09:55', 'Distributed arm control shapes decision-making in octopus foraging', 'nature.com/articles/s41586-026-08812-4', 'nature', null, 'page'],
    ['h23', 'Wed 21 Oct', '18:20', 'Moving to Lisbon: a checklist for the first month, covering the tax number, the bank account, the health centre, the transport pass, the rental paperwork, the electricity contract, the internet installer, the neighbourhood groups, the recycling rules, the bureaucracy appointments', 'blog.lisbonmove.example/first-month-checklist', 'blog', 'personal-lisbon', 'page'],
    ['h24', 'Wed 21 Oct', '15:10', 'HAL-219 Decide the vendor and sign the order form', 'linear.app/tessellate/issue/HAL-219', 'linear', 'studio-halden', 'page'],
    ['h25', 'Wed 21 Oct', '12:25', '#halden-squad · Tessellate', 'app.slack.com/client/T02/C05', 'slack', 'studio-general', 'page'],
    ['h26', 'Wed 21 Oct', '10:02', 'Add passkey step-up flow #418', 'github.com/tessellate/halden-app/pull/418', 'github', 'studio-general', 'page'],
    ['h27', 'Tue 20 Oct', '17:40', 'Pricing · Onfido', 'onfido.com/pricing', 'onfido', 'studio-halden', 'page'],
    ['h28', 'Tue 20 Oct', '14:05', 'Cerere pentru certificat fiscal', 'forms.gov.ro/certificat-fiscal', 'formsgov', null, 'glance'],
    ['h29', 'Tue 20 Oct', '11:18', 'Inbox (3) · ilinca.radu@gmail.com', 'mail.google.com/mail/u/1/#inbox', 'gmail', null, 'page'],
    ['h30', 'Tue 20 Oct', '09:00', 'Statement of work · Halden onboarding phase 2.pdf', 'drive.google.com/file/d/1Sw…/view', 'drive', 'studio-halden', 'page'],
  ];
  // Every row belongs to exactly one Profile's history; a row with no space names its Profile (REQUESTS R-browser-basics-d-1).
  const NO_SPACE_PROFILE = { h02: 'studio', h06: 'studio', h11: 'studio', h22: 'studio', h09: 'personal', h28: 'personal', h29: 'personal', h17: 'halden', h18: 'halden' };
  D.history = hist.map(([id, day, at, title, url, site, space, kind]) => ({ id, day, at, title, url, site, space, kind,
    profile: space ? D.spaces.find(x => x.id === space)?.profile ?? null : NO_SPACE_PROFILE[id] ?? null }));
  // The long title is row h23; the glance rows are h06 and h11 (and h28); the kept row is h15.

  D.bookmarks = {
    personal: [
      { id: 'bp-1', type: 'bookmark', title: 'T2 apartment in Arroios · €1,450/month', url: 'idealista.pt/imovel/33829104', site: 'idealista', folder: 'Lisbon' },
      { id: 'bp-2', type: 'bookmark', title: 'Book a NIF appointment · e-balcão', url: 'portaldasfinancas.gov.pt/at/html/index.html', site: 'gov', folder: 'Lisbon' },
      { id: 'bp-3', type: 'bookmark', title: 'Lisbon neighbourhoods, an honest guide', url: 'youtube.com/watch?v=q8Lm…', site: 'youtube', folder: 'Lisbon' },
      { id: 'bp-4', type: 'bookmark', title: 'Old flat listing, Penha de França', url: 'idealista.pt/imovel/32100771', site: 'idealista', folder: 'Lisbon', dead: true },
      { id: 'bp-5', type: 'bookmark', title: 'Schools shortlist', url: 'docs.google.com/spreadsheets/d/1Qx…', site: 'sheets', folder: 'Lisbon' },
      { id: 'bp-6', type: 'bookmark', title: 'Schools shortlist', url: 'docs.google.com/spreadsheets/d/1Qx…', site: 'sheets', folder: 'Reading', duplicateOf: 'bp-5' },
      { id: 'bp-7', type: 'note', title: 'Ask the landlord about the gas contract', folder: 'Lisbon', note: 'Ask the landlord about the gas contract before signing on 1 December.' },
      { id: 'bp-8', type: 'bookmark', title: 'Octopus - Wikipedia', url: 'en.wikipedia.org/wiki/Octopus', site: 'wikipedia', folder: 'Reading' },
    ],
    studio: [
      { id: 'bs-1', type: 'bookmark', title: 'Pricing · Persona', url: 'withpersona.com/pricing', site: 'persona', folder: 'Research › Competitors' },
      { id: 'bs-2', type: 'bookmark', title: 'Document verification · Onfido', url: 'onfido.com/document-verification', site: 'onfido', folder: 'Research › Competitors' },
      { id: 'bs-3', type: 'bookmark', title: 'Pricing · Onfido (old plans page)', url: 'onfido.com/pricing/plans-2025', site: 'onfido', folder: 'Research › Competitors', dead: true },
      { id: 'bs-4', type: 'bookmark', title: 'Per-core scheduling, measured', url: 'brr.engineering/posts/per-core-scheduling-measured', site: 'blog', folder: 'Research' },
      { id: 'bs-5', type: 'bookmark', title: 'Halden brand voice guide 2026.pdf', url: 'drive.google.com/file/d/1Bv…/view', site: 'drive', folder: 'Halden' },
      { id: 'bs-6', type: 'bookmark', title: 'Halden brand voice guide 2026.pdf', url: 'drive.google.com/file/d/1Bv…/view', site: 'drive', folder: 'Reading', duplicateOf: 'bs-5' },
      { id: 'bs-7', type: 'bookmark', title: 'Old Figma file, Tessellate brand v1', url: 'figma.com/design/Zz1/Brand-v1', site: 'figma', folder: 'Halden', dead: true },
      { id: 'bs-8', type: 'note', title: 'Check the liveness wording with compliance', folder: 'Halden', note: 'Check the liveness wording with Halden compliance before the Friday call.' },
      { id: 'bs-9', type: 'collection', title: 'Vendor pricing pages', folder: 'Research', items: ['Pricing · Persona', 'Pricing · Onfido'] },
      { id: 'bs-10', type: 'kept', title: 'Persona charges $1.50 per verification above 500 a month', url: 'withpersona.com/pricing', site: 'persona', folder: 'Halden', meta: 'Kept from Pricing · Persona · 24 Oct' },
    ],
  };
  D.bangs = {
    builtIn: [
      { id: 'g', bang: '!g', name: 'Google', url: 'google.com/search?q=%s' },
      { id: 'w', bang: '!w', name: 'Wikipedia', url: 'en.wikipedia.org/wiki/Special:Search?search=%s' },
      { id: 'yt', bang: '!yt', name: 'YouTube', url: 'youtube.com/results?search_query=%s' },
      { id: 'gh', bang: '!gh', name: 'GitHub', url: 'github.com/search?q=%s' },
      { id: 'mdn', bang: '!mdn', name: 'MDN Web Docs', url: 'developer.mozilla.org/search?q=%s' },
      { id: 'maps', bang: '!maps', name: 'Google Maps', url: 'google.com/maps/search/%s' },
      { id: 'wiki', bang: '!wiki', name: 'Wikipedia (English)', url: 'en.wikipedia.org/w/index.php?search=%s' },
      { id: 'imdb', bang: '!imdb', name: 'IMDb', url: 'imdb.com/find?q=%s' },
    ],
    custom: [
      { id: 'jira', bang: '!jira', name: 'Halden Jira', url: 'halden.atlassian.net/browse/%s' },
      { id: 'hal', bang: '!hal', name: 'Halden Linear', url: 'linear.app/tessellate/issue/HAL-%s' },
    ],
    pinned: '!w',
    broken: '!old',
  };
  // A file a Run downloaded, and a dangerous file Dunton blocked (REQUESTS R-browser-basics-d-1).
  D.downloads.push({ name: 'persona-onfido-price-table.csv', size: '14 KB', when: '15:13', project: 'halden', run: 'r-412', origin: 'withpersona.com', status: 'complete' },
    { name: 'invoice-viewer.dmg', size: '31 MB', when: '11:20', project: null, origin: 'invoices-secure-view.net', status: 'dangerous', reason: 'This file can harm your Mac' });
  D.downloads.push({ name: 'brr-talk-slides.key', size: '48 MB', when: '14:31', project: 'talk', failed: true, reason: 'Network error at 61 %', origin: 'drive.google.com', status: 'failed' });
  D.extensions = [
    { id: 'x-1password', name: '1Password', profile: 'studio', summary: 'Fills passwords and passkeys on pages you sign in to.', siteAccess: 'click', sites: [], imported: 'from Chrome' },
    { id: 'x-ublock', name: 'uBlock Origin Lite', profile: 'studio', summary: 'Blocks ads and trackers.', siteAccess: 'always', sites: [] },
    { id: 'x-grammarly', name: 'Grammarly', profile: 'studio', summary: 'Checks spelling in text boxes.', siteAccess: 'some-sites', sites: ['mail.google.com', 'linear.app'], off: 'Turned off by Dunton' },
    { id: 'x-react', name: 'React Developer Tools', profile: 'studio', summary: 'Shows the component tree of React pages.', siteAccess: 'click', sites: [] },
    { id: 'x-1password-p', name: '1Password', profile: 'personal', summary: 'Fills passwords and passkeys on pages you sign in to.', siteAccess: 'click', sites: [] },
    { id: 'x-ublock-p', name: 'uBlock Origin Lite', profile: 'personal', summary: 'Blocks ads and trackers.', siteAccess: 'always', sites: [], imported: 'from Chrome' },
    { id: 'x-secure', name: 'Halden Secure Access', profile: 'halden', summary: 'Signs you in to Halden systems. Locked by Halden Bank IT.', siteAccess: 'some-sites', sites: ['halden.atlassian.net'] },
  ];
  D.duntonComponents = [
    { id: 'dc-shield', name: 'Tracker shield', summary: 'Blocks known trackers on every page. Part of Dunton, not an extension.' },
    { id: 'dc-reader', name: 'Reading view', summary: 'Shows a page as plain text with no clutter. Part of Dunton.' },
    { id: 'dc-pdf', name: 'PDF viewer', summary: 'Opens PDF files inside a tab. Part of Dunton.' },
  ];

  // ── 3. Arrival ──
  D.firstRun = {
    profiles: ['personal'],
    sources: [
      { browser: 'Chrome', profile: 'Person 1', counts: { bookmarks: 214, passwords: 86, history: 9400, tabs: 12, extensions: 5 } },
      { browser: 'Chrome', profile: 'Work', counts: { bookmarks: 96, passwords: 41, history: 5200, tabs: 8, extensions: 4 } },
      { browser: 'Safari', profile: 'Default', counts: { bookmarks: 58, passwords: 0, history: 3100, tabs: 4, extensions: 0 } },
      { browser: 'Arc', profile: 'Default', counts: { bookmarks: 40, passwords: 0, history: 0, tabs: 18, extensions: 2 } },
    ],
    results: [
      { type: 'bookmarks', outcome: 'done', text: '214 bookmarks imported' },
      { type: 'passwords', outcome: 'partial', text: '84 of 86 passwords imported. 2 could not be read.' },
      { type: 'history', outcome: 'done', text: '9,400 history items imported' },
      { type: 'extensions', outcome: 'done', text: '3 of 5 extensions have a Dunton match. 2 are not available.' },
    ],
    cancelled: { browser: 'Arc', at: '10:12', imported: 'bookmarks only' },
  };
  D.defaultBrowser = { current: 'Safari', managed: false };
  D.downloadsFolder = 'Desktop'; // the folder a person picks in the macOS folder dialog (downloads.folder 'chosen')
  D.refusals = [
    { from: 'Claude Code', what: 'asked to use your Studio tabs', at: '14:02', count: 3 },
    { from: 'an outside agent', what: 'asked to read the page in your active tab', at: '11:47', count: 1 },
  ];
  D.aiFeatureWhere = {
    threads: 'Chats appear in your tab list next to your pages, and in each Project under Chats.',
    lens: 'The page lens opens from the address bar and reads only the page you are on.',
    sweep: 'Summarise appears in the address box as you type, and sums up what this space kept with a source for each point.',
    provider: 'The provider is chosen once in Settings under Providers, and you can change it for each Project.',
    runs: 'Runs appear in the Home view and in each Project under Runs, with their output to review.',
    scheduled: 'Scheduled runs appear in the Project they belong to, with the next start time.',
    outside: 'Outside agents appear in Settings under Access, where you decide what each one may use.',
    helper: 'The helper opens from the command bar and answers about the page, the Project or the browser.',
  };
  D.runs.push({ id: 'r-420', project: 'halden', title: 'Draft the Halden letter', state: 'draft', detail: 'Waiting for you to start it', sources: 2 });

  // ── 5. Glance ──
  D.glances = {
    open: [
      { id: 'gl-1', url: 'forms.gov.ro/certificat-fiscal', title: 'Cerere pentru certificat fiscal', site: 'formsgov', space: 'personal-general', from: 'Slack', openedAt: '15:08', busy: 'typing' },
      { id: 'gl-2', url: 'en.wikipedia.org/wiki/Octopus', title: 'Octopus - Wikipedia', site: 'wikipedia', space: 'personal-general', from: 'Slack', openedAt: '15:12', busy: null },
      { id: 'gl-3', url: 'nature.com/articles/s41586-026-08812-4', title: 'Distributed arm control shapes decision-making in octopus foraging', site: 'nature', space: 'personal-general', from: 'Mail', openedAt: '14:50', busy: 'download', progress: 0.45 },
      { id: 'gl-4', url: 'news.ycombinator.com/item?id=41022817', title: 'Local-first software: you own your data, in spite of the cloud', site: 'hn', space: 'personal-general', from: 'Mail', openedAt: '14:20', busy: 'media' },
      { id: 'gl-5', url: 'idealista.pt/imovel/33829104', title: 'T2 apartment in Arroios · €1,450/month', site: 'idealista', space: 'personal-general', from: 'Calendar', openedAt: '13:55', busy: 'permission' },
    ],
    closed: [
      { id: 'gc-1', title: 'Onboarding v3 · Flows', url: 'figma.com/design/k2Pq/Onboarding-v3', site: 'figma', space: 'studio-halden', closedAt: '14:40', profile: 'studio' },
      { id: 'gc-2', title: 'Pricing · Persona', url: 'withpersona.com/pricing', site: 'persona', space: 'studio-halden', closedAt: '13:44', profile: 'studio', suspended: true },
      { id: 'gc-3', title: 'Task starvation under heavy IO · Issue #6431', url: 'github.com/tokio-rs/tokio/issues/6431', site: 'github', space: 'studio-runtime', closedAt: '12:15', profile: 'studio' },
      { id: 'gc-4', title: 'Per-core scheduling, measured', url: 'brr.engineering/posts/per-core-scheduling-measured', site: 'blog', space: 'studio-runtime', closedAt: '11:02', profile: 'studio' },
      { id: 'gc-5', title: 'Lisbon neighbourhoods, an honest guide', url: 'youtube.com/watch?v=q8Lm…', site: 'youtube', space: 'personal-general', closedAt: '10:30', profile: 'personal', suspended: true },
      { id: 'gc-6', title: 'Schools shortlist', url: 'docs.google.com/spreadsheets/d/1Qx…', site: 'sheets', space: 'personal-lisbon', closedAt: 'Mon 26 Oct · 20:10', profile: 'personal' },
      { id: 'gc-7', title: 'Book a NIF appointment · e-balcão', url: 'portaldasfinancas.gov.pt/at/html/index.html', site: 'gov', space: 'personal-lisbon', closedAt: 'Mon 26 Oct · 18:45', profile: 'personal' },
      { id: 'gc-8', title: 'Mobile onboarding · compliance notes', url: 'halden.atlassian.net/wiki/spaces/MOB/pages/88', site: 'confluence', space: 'halden-sso', closedAt: 'Fri 23 Oct · 17:30', profile: 'halden' },
      { id: 'gc-9', title: 'MOB-88 Liveness check on new devices', url: 'halden.atlassian.net/browse/MOB-88', site: 'jira', space: 'halden-sso', closedAt: 'Fri 23 Oct · 15:50', profile: 'halden' },
    ],
  };

  // ── 6. Chats and Knowledge ──
  const tm = [
    ['KYC vendor comparison', 'claude', '2 h ago', 'live'],
    ['Consent screen copy', 'chatgpt', 'yesterday', 'live'],
    ['Auth options', 'claude', '12 Oct', 'reference'],
    ['Liveness check wording', 'claude', '3 h ago', 'streaming'],
    ['Error states for camera denied', 'chatgpt', 'yesterday', 'reference'],
    ['Document capture copy, first pass', 'claude', '2 days ago', 'reference'],
    ['Persona versus Onfido: price per check', 'chatgpt', '24 Oct', 'reference'],
    ['Data residency questions for Halden compliance', 'claude', '23 Oct', 'sign-in'],
    ['Passkey fallback rules', 'claude', '22 Oct', 'reference'],
    ['Resume an abandoned application', 'chatgpt', '22 Oct', 'other-window'],
    ['Selfie step: accessibility notes', 'claude', '21 Oct', 'reference'],
    ['Welcome screen headline options', 'chatgpt', '20 Oct', 'reference'],
    ['Interview questions for Halden compliance', 'claude', '20 Oct', 'gone'],
    ['Edge cases: expired passports', 'claude', '19 Oct', 'reference'],
    ['Plain-words rewrite of the privacy notice', 'chatgpt', '19 Oct', 'reference'],
    ['Retention rules for document images', 'claude', '18 Oct', 'reference'],
    ['Seven-year consent receipts', 'claude', '17 Oct', 'sign-in'],
    ['Onboarding funnel: where people drop', 'chatgpt', '16 Oct', 'reference'],
    ['Vendor security questionnaire answers', 'claude', '16 Oct', 'other'],
    ['Brand voice check on the success screen', 'chatgpt', '15 Oct', 'reference'],
    ['Whether to ask for the address before the ID', 'claude', '14 Oct', 'reference'],
    ['Older Android camera fallback', 'claude', '14 Oct', 'reference'],
    ['Statement of work wording, phase 2', 'chatgpt', '13 Oct', 'reference'],
    ['Weekly update draft for Andrei', 'claude', '13 Oct', 'gone'],
    ['Error copy for slow networks', 'chatgpt', '12 Oct', 'reference'],
    ['Pricing sensitivity at 5,000 checks a month', 'claude', '12 Oct', 'reference'],
    ['Notes from the Thursday call', 'claude', '9 Oct', 'reference'],
    ['Step-up auth for adding a payee', 'claude', '8 Oct', 'reference'],
    ['Right to erasure and document images', 'chatgpt', '8 Oct', 'sign-in'],
    ['Translations: Portuguese onboarding strings', 'claude', '7 Oct', 'reference'],
    ['Halden tone of voice examples', 'chatgpt', '6 Oct', 'reference'],
    ['Research plan for customer interviews', 'claude', '5 Oct', 'reference'],
    ['Persona sales call preparation', 'chatgpt', '5 Oct', 'reference'],
    ['Open question: which clauses apply to a vendor outside the EU when the bank checks documents for several member states', 'claude', '4 Oct', 'reference'],
    ['Onboarding v3 review notes', 'claude', '3 Oct', 'reference'],
    ['Naming the document check step', 'chatgpt', '2 Oct', 'reference'],
    ['Accessibility audit of capture screens', 'claude', '1 Oct', 'other-window'],
    ['Kickoff meeting summary', 'claude', '30 Sep', 'reference'],
    ['First look at Halden competitors', 'chatgpt', '29 Sep', 'gone'],
    ['Halden intake questions', 'claude', '28 Sep', 'reference'],
  ];
  D.threadsMany = tm.map(([title, provider, last, state], i) => {
    const t = { id: 'tm-' + (i + 1), title, provider, last, state: state === 'other' ? 'other-window' : state };
    if (i === 3 || i === 9) t.unsent = true;
    return t;
  });
  D.knowledgeStates = [
    { id: 'ks-1', kind: 'decision', title: 'Use passkeys for step-up authentication', state: 'accepted', meta: 'Accepted 12 Oct · from chat "Auth options"' },
    { id: 'ks-2', kind: 'finding', title: 'Onfido requires a 12-month minimum contract', state: 'replaced', meta: 'Replaced 27 Oct · the new pricing page lists monthly plans', replacedBy: 'ks-3' },
    { id: 'ks-3', kind: 'finding', title: 'Onfido lists monthly plans; the 12-month minimum applies to enterprise only', state: 'accepted', meta: 'Pricing · Onfido · captured 27 Oct' },
    { id: 'ks-4', kind: 'finding', title: 'Persona quote is valid until 30 September', state: 'expired', meta: 'Expired 30 Sep · from the Persona sales email' },
    { id: 'ks-5', kind: 'proposal', title: 'Add a liveness check on every new device', state: 'rejected', meta: 'Rejected 20 Oct · Halden compliance already requires it' },
    { id: 'ks-6', kind: 'note', title: 'Persona charges $1.50 per verification above 500 a month', state: 'duplicate', meta: 'Same as a finding captured 24 Oct' },
    { id: 'ks-7', kind: 'finding', title: 'Document images are deleted after 90 days', state: 'stale', meta: 'Source KYC requirements v2.pdf changed on 27 Oct' },
    { id: 'ks-8', kind: 'decision', title: 'Keep consent receipts for five years', state: 'conflict', meta: 'Conflicts with MOB-91, which says seven years' },
  ];
  D.vaultEdit = { file: 'decisions/passkeys.md', before: 'Use passkeys for step-up authentication on payee changes.', after: 'Use passkeys for step-up authentication on payee changes and limit raises.', at: '27 Oct · 14:05' };
  D.domains = [
    { id: 'dom-design', name: 'Design team', org: 'Tessellate', rules: [
      { id: 'dr-1', title: 'Onboarding copy rules', versions: [{ v: 3, by: 'Mara Ionescu', at: '2 Oct' }, { v: 4, by: 'Mara Ionescu', at: '20 Oct' }], state: 'current' },
      { id: 'dr-2', title: 'Button labels use verbs', versions: [{ v: 1, by: 'Mara Ionescu', at: '5 Sep' }], state: 'withdrawn' },
      { id: 'dr-3', title: 'Error messages name the next step', versions: [{ v: 2, by: 'Mara Ionescu', at: '14 Oct' }, { v: 3, by: 'Andrei P.', at: '22 Oct' }], state: 'conflict' },
    ], accessLostAt: '27 Oct' },
  ];
  const conv = [
    'Which countries need a second document?', 'Liveness on low-light phones', 'Passport chip reading, NFC or not',
    'Cost per check at 5,000 a month', 'EU data residency options', 'Retention of images after a failed check',
    'Selfie spoofing: what vendors test', 'Fallback when the camera is denied', 'Recheck on a new device',
    'Contract terms: exit and notice', 'Sandbox access for the design team', 'Accessibility of the capture screen',
    'Support hours and escalation', 'Webhook events we need', 'Vendor financial stability',
    'Older Android devices', 'Manual review queue size', 'Pricing for the Q4 page',
  ];
  D.bindings = [{ id: 'kyc-research', provider: 'chatgpt', name: 'Halden KYC research', project: 'halden',
    conversations: conv.map((title, i) => {
      const c = { id: 'bc-' + (i + 1), title, chosen: i === 0 || i === 3 || i === 4 };
      if (i === 7) c.unavailable = true;
      if (i === 17) c.alreadyIn = 'pricing';
      return c;
    }),
    instructions: 'Answer in plain words. Name the vendor and the source for every price. Say when you are unsure.',
    files: ['KYC requirements v2.pdf', 'onfido-pricing-2026.pdf', 'persona-quote.pdf', 'halden-brand-voice.pdf'],
    refreshDiff: { added: 2, changed: 1, removed: 0 } }];

  // ── 7. Project ops ──
  D.files = { halden: [
    { id: 'f-1', name: 'research/', kind: 'folder', parent: null },
    { id: 'f-2', name: 'KYC requirements v2.pdf', kind: 'file', parent: 'f-1', size: '2.4 MB' },
    { id: 'f-3', name: 'onfido-pricing-2026.pdf', kind: 'file', parent: 'f-1', size: '880 KB' },
    { id: 'f-4', name: 'persona-quote.pdf', kind: 'file', parent: 'f-1', size: '312 KB' },
    { id: 'f-5', name: 'flows/', kind: 'folder', parent: null },
    { id: 'f-6', name: 'onboarding-v3.fig', kind: 'file', parent: 'f-5', size: '18 MB' },
    { id: 'f-7', name: 'welcome-screen.png', kind: 'file', parent: 'f-5', size: '1.2 MB' },
    { id: 'f-8', name: 'document-capture-edge-cases.png', kind: 'file', parent: 'f-5', size: '2.1 MB' },
    { id: 'f-9', name: 'copy/', kind: 'folder', parent: null },
    { id: 'f-10', name: 'consent-screen-copy.md', kind: 'file', parent: 'f-9', size: '4 KB' },
    { id: 'f-11', name: 'brand-voice-2026.pdf', kind: 'file', parent: 'f-9', size: '1.6 MB' },
    { id: 'f-12', name: 'decisions/', kind: 'folder', parent: null },
    { id: 'f-13', name: 'passkeys.md', kind: 'file', parent: 'f-12', size: '2 KB' },
    { id: 'f-14', name: 'statement-of-work-phase-2.pdf', kind: 'file', parent: null, size: '640 KB' },
  ] };
  D.runOutputs = { 'r-412': [
    'Finding: Persona charges $1.50 per verification above 500 a month and bills monthly.',
    'Finding: Onfido now lists monthly plans on its pricing page.',
    'Finding: Onfido keeps a 12-month minimum only on its enterprise tier.',
    'Proposal: Mark "Onfido requires a 12-month minimum contract" as out of date.',
    'Sources: Pricing · Persona, Pricing · Onfido, onfido-pricing-2026.pdf and the Persona quote email.',
  ] };
  D.runs.push({ id: 'r-418', project: 'runtime', title: 'Port the socket benchmark to Tokio', state: 'review', kind: 'coding', files: ['bench/socket.rs', 'Cargo.toml'], diff: { added: 142, removed: 37 },
    checks: [{ name: 'cargo test', result: 'pass' }, { name: 'clippy', result: '2 warnings' }] });
  D.library = [
    { id: 'lib-1', title: 'Studio KYC checklist v4', kind: 'checklist', from: 'Studio' },
    { id: 'lib-2', title: 'Vendor comparison table', kind: 'table', from: 'Studio' },
    { id: 'lib-3', title: 'Plain-words consent copy', kind: 'snippet', from: 'Studio' },
  ];
  D.destinations = { notion: { name: 'Notion · Halden wiki', counts: { pages: 42, synced: 39 },
    receipts: [
      { at: '27 Oct · 13:50', what: 'Sent "Persona charges $1.50 per verification above 500 a month"', outcome: 'done' },
      { at: '26 Oct · 17:12', what: 'Sent "Use passkeys for step-up authentication"', outcome: 'done' },
      { at: '23 Oct · 09:40', what: 'Sent "Halden brand voice: plain words, no exclamation marks"', outcome: 'failed' },
    ],
    drifted: ['Vendor comparison', 'Liveness requirements'], moved: ['Consent receipts'] } };
  D.vault = {
    roots: ['~/Notes/Halden', '~/Notes/Talk'],
    listing: [
      { path: 'Halden/decisions/passkeys.md', kind: 'decision' },
      { path: 'Halden/findings/persona-pricing.md', kind: 'finding' },
      { path: 'Halden/findings/onfido-pricing.md', kind: 'finding' },
      { path: 'Halden/notes/liveness.md', kind: 'note' },
      { path: 'Talk/outline.md', kind: 'note' },
      { path: 'Halden/questions/eu-vendors.md', kind: 'question' },
    ],
    bodies: {
      'Halden/decisions/passkeys.md': 'Use passkeys for step-up authentication on payee changes. Fall back to the SMS code only on devices without passkeys.',
      'Halden/findings/persona-pricing.md': 'Persona charges $1.50 per verification above 500 a month.',
      'Halden/findings/onfido-pricing.md': 'Onfido requires a 12-month minimum contract.',
      'Halden/notes/liveness.md': 'Halden compliance wants a liveness check on every new device.',
      'Talk/outline.md': 'Open with the tab problem. Then show spaces. Close with a live demo.',
      'Halden/questions/eu-vendors.md': 'Does Halden\'s KYC policy allow a vendor outside the EU?',
    },
    conflict: { path: 'Halden/findings/onfido-pricing.md', mine: 'Onfido lists monthly plans; the 12-month minimum applies to enterprise only.', theirs: 'Onfido requires a 12-month minimum contract, no monthly plans.', base: 'Onfido requires a 12-month minimum contract.' },
    missing: ['Halden/notes/old-vendor-list.md'],
    new: ['Halden/notes/camera-permission.md'],
    decisionEdit: { path: 'Halden/decisions/passkeys.md', before: 'Use passkeys for step-up authentication on payee changes.', after: 'Use passkeys for step-up authentication on payee changes and limit raises.' },
  };
  D.runtimeStatus = {
    states: ['ok', 'slow', 'unavailable'],
    words: { ok: 'Ready. Runs start right away.', slow: 'Slow. Runs may start a few minutes late.', unavailable: 'Not available. Runs wait until it is back.' },
  };
  D.receipts = [
    { id: 'rc-1', at: '15:05', actor: 'Run r-412', outcome: 'done', what: 'Filled the quote form on Pricing · Persona', validators: ['Form had no password field', 'Access was still active'] },
    { id: 'rc-2', at: '14:02', actor: 'Claude Code', outcome: 'refused', what: 'Asked to use your Studio tabs', validators: ['No access had been given'] },
    { id: 'rc-3', at: '15:16', actor: 'Run r-412', outcome: 'done', what: 'Saved 3 findings and 1 proposal to Onboarding redesign', validators: ['Every finding has a source'] },
    { id: 'rc-4', at: '15:18', actor: 'Notion · Halden wiki', outcome: 'done', what: 'Sent one finding to the wiki', validators: ['Page exists', 'Content matches'] },
    { id: 'rc-5', at: '23 Oct · 09:40', actor: 'Notion · Halden wiki', outcome: 'failed', what: 'Could not send Halden brand voice', validators: ['Page was moved'] },
  ];

  // ── 8. Runs and access ──
  D.executor = { id: 'local-worker', name: 'Local worker', mode: 'Ask' };
  // A Project's Working Set (14): pages saved to it, beyond the tabs open now. These three are saved to Onboarding
  // redesign but closed in the day-one sidebar, so the Working Set page has something to open (the month-three load has
  // them open, and the page then lists only what is still closed).
  D.workingSet = { halden: [
    { site: 'drive', title: 'Halden onboarding research synthesis · September interviews.pdf', url: 'drive.google.com/file/d/1Rs…/view' },
    { site: 'figma', title: 'Onboarding v3 · Prototype · Happy path for a new customer', url: 'figma.com/proto/k2Pq/Onboarding-v3' },
    { site: 'persona', title: 'Persona · Pricing calculator for monthly volumes', url: 'withpersona.com/pricing/calculator' },
  ] };
  // Each past grant carries its Run's task, so 52/a titles the row by what the Run did; the code shows only in the meta (R-ux2-P5-3).
  D.pastGrants = [
    { id: 'pg-1', run: 'r-409', task: 'Check Persona’s pricing page', profile: 'studio', space: 'studio-halden', scope: 'Read pages', tabs: ['Pricing · Persona'], from: 'Mon 26 Oct · 10:05', until: 'Mon 26 Oct · 10:35', ended: 'expired' },
    { id: 'pg-2', run: 'r-407', task: 'Compare Tokio’s spawning with thread-per-core', profile: 'studio', space: 'studio-runtime', scope: 'Read pages', tabs: ['Spawning · Tokio tutorial', 'Per-core scheduling, measured'], from: 'Sun 25 Oct · 16:00', until: 'Sun 25 Oct · 16:30', ended: 'ended by you' },
    { id: 'pg-3', run: 'r-403', task: 'Check the Arroios apartment listing', profile: 'personal', space: 'personal-lisbon', scope: 'Read pages', tabs: ['T2 apartment in Arroios · €1,450/month'], from: 'Sat 24 Oct · 09:10', until: 'Sat 24 Oct · 09:40', ended: 'expired' },
    { id: 'pg-4', run: 'r-401', task: 'Send Onfido’s demo request form', profile: 'studio', space: 'studio-halden', scope: 'Read pages, fill forms and send them', tabs: ['Document verification · Onfido'], from: 'Fri 23 Oct · 14:20', until: 'Fri 23 Oct · 14:50', ended: 'denied' },
    { id: 'pg-5', run: 'r-398', task: 'Fill in the NIF appointment form', profile: 'personal', space: 'personal-lisbon', scope: 'Read pages and fill forms', tabs: ['Book a NIF appointment · e-balcão'], from: 'Thu 22 Oct · 18:00', until: 'Thu 22 Oct · 18:30', ended: 'ended by you' },
    { id: 'pg-6', run: 'r-395', task: 'Read the Onboarding v3 flows', profile: 'studio', space: 'studio-halden', scope: 'Read pages', tabs: ['Onboarding v3 · Flows'], from: 'Wed 21 Oct · 11:00', until: 'Wed 21 Oct · 11:30', ended: 'expired' },
  ];
  // Times start at the grant (accessExamples, 15:05): a Run never acts before it is allowed (R-fix-runs-leases-1, S5).
  D.actionLog = { 'r-412': [
    { at: '15:05', kind: 'opened', target: 'Pricing · Persona' },
    { at: '15:06', kind: 'opened', target: 'Document verification · Onfido' },
    { at: '15:08', kind: 'filled', target: 'Pricing · Persona', fields: ['Company', 'Monthly volume'] },
    { at: '15:09', kind: 'sent', target: 'Pricing · Persona', fields: ['Company', 'Monthly volume'] },
    { at: '15:10', kind: 'downloaded', target: 'onfido-pricing-2026.pdf' },
    { at: '15:11', kind: 'uploaded', target: 'Statement of work · Halden onboarding phase 2.pdf', fields: ['Attachment'] },
    { at: '15:12', kind: 'refused', target: 'Inbox (12) · ilinca@tessellate.studio' },
  ] };
  D.accessExamples = {
    readOnly: { id: 'l-77', run: 'r-412', project: 'halden', space: 'studio-halden', scope: 'Read pages and fill forms',
      tabs: ['Pricing · Persona', 'Document verification · Onfido'], granted: '15:05', expires: '15:35', left: '15 min' },
    withSending: { id: 'l-78', run: 'r-412', project: 'halden', space: 'studio-halden', scope: 'Read pages, fill forms and send them',
      tabs: ['Pricing · Persona'], granted: '15:05', expires: '15:35', left: '15 min' },
    lisbon: { id: 'l-79', run: 'r-421', project: 'lisbon', space: 'personal-lisbon', scope: 'Read pages',
      tabs: ['T2 apartment in Arroios · €1,450/month', 'Schools shortlist'], granted: '15:10', expires: '15:40', left: '20 min' },
  };
  D.runBrowsers = { 'r-415': { title: 'Run r-415 window', site: 'github', snapshotTitle: 'tokio-rs/tokio · Issue #6431' } };

  // ── Routing fixtures (REQUESTS R-24a-1, R-20d-1) ──
  D.rules.push({ id: 'rule-github', site: 'github.com', path: null, scope: 'site', space: 'studio-halden', policy: 'always', created: '19 Oct 2026', lastFired: null, fired: 0, conflictsWith: 'rule-tokio' });
  D.rulesConflict = [{ id: 'rule-sheets-general', site: 'docs.google.com', path: '/spreadsheets', scope: 'path', space: 'studio-general', policy: 'always', created: '12 Oct 2026', lastFired: '27 Oct 2026', fired: 4 }];
  D.profileLocked = 'halden'; // the Halden Profile is locked: its spaces are temporarily unavailable as a rule's target
  D.spacesRetired = ['studio-runtime']; // a rule may still point at a space retired since
  D.rulesMany = (() => { // 30 rules over hosts already in DuntonData, for the long-list state
    const hosts = ['figma.com', 'linear.app', 'github.com', 'docs.google.com', 'mail.google.com', 'youtube.com', 'idealista.pt', 'onfido.com', 'withpersona.com', 'notion.so', 'slack.com', 'jira.atlassian.com', 'confluence.atlassian.com', 'wikipedia.org', 'news.ycombinator.com'];
    const spaces = D.spaces.map(x => x.id);
    return Array.from({ length: 30 }, (_, i) => ({ id: `rule-many-${i + 1}`, site: hosts[i % hosts.length], path: i < 15 ? null : `/team-${i - 14}`, scope: i < 15 ? 'site' : 'path',
      space: spaces[i % spaces.length], policy: i % 7 === 6 ? 'ask' : 'always', created: `${1 + (i % 27)} Oct 2026`, lastFired: i % 5 === 4 ? null : `${1 + ((i * 3) % 27)} Oct 2026`, fired: (i * 7) % 40 }));
  })();

  // A space with no tabs yet (tabSet=empty, or a state's own tabSet): a launch or restore that opens Views itself.
  D.loads.empty = Object.fromEntries(Object.keys(D.views).map(k => [k, []]));

  // ── Sign-ins (internal name Persona; founder, 2026-10-28): other accounts on a website inside one Profile. ──
  // Named by job, never Work or Personal (those are Profiles). Passwords, history and bookmarks stay the Profile's.
  // "Open as Client A" opens the site signed in as that account; the default Sign-in is the Profile's own account.
  D.signInsByProfile = {
    studio: [
      { id: 'si-admin', name: 'Admin', account: 'ilinca@tessellate.studio', sites: ['figma', 'linear', 'github'], default: true },
      { id: 'si-client-a', name: 'Client A', account: 'ilinca+halden@tessellate.studio', sites: ['figma', 'linear'], note: 'Halden’s Figma team and Linear workspace' },
      { id: 'si-viewer', name: 'Viewer', account: 'review@tessellate.studio', sites: ['figma'], note: 'Read-only seat for checking what clients see' },
    ],
    personal: [{ id: 'si-me', name: 'Me', account: 'ilinca.radu@gmail.com', sites: ['youtube'], default: true }],
    halden: [{ id: 'si-halden', name: 'Halden SSO', account: 'i.radu@halden-bank.eu', sites: ['confluence', 'jira'], default: true }],
  };
  // The one question that comes first when someone creates a Profile or a Sign-in (founder, 2026-10-28).
  D.createChoice = [
    { id: 'profile', label: 'Keep work and personal separate', makes: 'Profile' },
    { id: 'sign-in', label: 'Use another account on a website', makes: 'Sign-in', sharedNote: 'Passwords, history and bookmarks stay shared with the Studio Profile.' },
  ];
})();
