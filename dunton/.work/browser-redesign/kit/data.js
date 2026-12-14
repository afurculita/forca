// Dunton Browser prototypes — one sample world, used by every view and variant.
// Use these names, numbers and titles verbatim so the founder can compare variants on the same content.
//
// FIXTURE NAMES, UX build 2 (review/ux2/SYNTHESIS.md T8, FF6): a space and a Project never share a name stem, so a
// person can tell "where I am" (the space) from "what I am working on" (the Project). Old → new, by id:
//   space   'studio-halden'    'Halden onboarding'          → 'Halden'
//   Project 'halden'           'Halden onboarding redesign' → 'Onboarding redesign'
//   space   'studio-runtime'   'Async runtime'              → 'Sync engine'   (Project 'Async runtime evaluation' stays)
//   space   'personal-lisbon'  'Lisbon move'                → 'Lisbon'        (Project 'Moving to Lisbon' stays)
//   space   'halden-sso'       'Halden SSO'                 → 'Compliance'    (the Sign-in 'Halden SSO' stays: a space is not a login)
// UX build 3 (review/ux3/fable-afternoon.md FA2): no two of Profile, space and Project share a word. The Profile
// 'Halden (client)' keeps the client's name, so the spaces drop it, and the Lisbon space drops the Project's word:
//   space   'studio-halden'    'Halden'                     → 'KYC flow'
//   space   'halden-staging'   'Halden staging'             → 'Staging'       (kit/data-clusters.js)
//   space   'personal-lisbon'  'Lisbon'                     → 'House hunt'    (Project 'Moving to Lisbon' stays)
// In your own files, replace the old string with the new one in selectors, copy and .paths.js; captions follow § 4,
// Profile first: "Studio · Halden". Web content that names the client's project ("Halden onboarding phase 2.pdf") is
// a page title, not a fixture name, and stays.
// The person is Ilinca Radu, a product designer at Tessellate Studio (a small consultancy). Today is
// Tuesday 27 October 2026, 15:20, on a MacBook (⌘ shortcuts).
window.DN = {
  now: 'Tue 27 Oct · 15:20',
  person: { name: 'Ilinca Radu', initials: 'IR' },

  // Profiles = browser identities (cookies, sessions, passkeys, extensions, policy). Rare and long-lived.
  // `tint` names a chart token (var(--chart-N)) for the Profile's colour. Identity is never colour alone:
  // always show `name` and `mark` too.
  profiles: [
    { id: 'studio', name: 'Studio', account: 'ilinca@tessellate.studio', mark: 'S', tint: 'chart-1', managed: false },
    { id: 'personal', name: 'Personal', account: 'ilinca.radu@gmail.com', mark: 'P', tint: 'chart-2', managed: false },
    { id: 'halden', name: 'Halden (client)', account: 'i.radu@halden-bank.eu', mark: 'H', tint: 'chart-5', managed: true, policy: 'Managed by Halden Bank IT · extensions locked' },
  ],

  // Browsing spaces = named, persistent places that organize Windows. Each sits on exactly one Profile and
  // shares all of its browser state. A Project space has a Project; a General space does not.
  spaces: [
    { id: 'studio-general', name: 'General', profile: 'studio', project: null },
    { id: 'studio-halden', name: 'KYC flow', profile: 'studio', project: 'halden' },
    { id: 'studio-runtime', name: 'Sync engine', profile: 'studio', project: 'runtime' },
    { id: 'personal-general', name: 'General', profile: 'personal', project: null },
    { id: 'personal-lisbon', name: 'House hunt', profile: 'personal', project: 'lisbon' },
    { id: 'halden-sso', name: 'Compliance', profile: 'halden', project: null },
  ],

  // Projects = portable work records. Never an identity. A Profile serves many Projects.
  // attention: quiet · monitoring · working · decision · result  (the five derived attention states)
  projects: [
    { id: 'halden', name: 'Onboarding redesign', attention: 'decision', why: 'Pick a document-check vendor: Persona or Onfido', last: '2 h ago', defaultSpace: 'studio-halden', counts: { sources: 23, decisions: 7, threads: 3, views: 6 } },
    { id: 'runtime', name: 'Async runtime evaluation', attention: 'working', why: 'Run summarizing Tokio issue #6431 · 3 of 5 sources read', last: '25 min ago', defaultSpace: 'studio-runtime', counts: { sources: 14, decisions: 2, threads: 1, views: 4 } },
    { id: 'lisbon', name: 'Moving to Lisbon', attention: 'monitoring', why: 'Watching 4 listings · 1 price drop since Friday', last: 'yesterday', defaultSpace: 'personal-lisbon', counts: { sources: 31, decisions: 4, threads: 1, views: 3 } },
    { id: 'talk', name: 'Talk: local-first browsers', attention: 'result', why: 'Outline draft is ready to review', last: '3 days ago', defaultSpace: 'studio-general', counts: { sources: 9, decisions: 1, threads: 2, views: 2 } },
    { id: 'pricing', name: 'Q4 pricing page', attention: 'quiet', why: 'Nothing new since 6 Oct', last: '3 weeks ago', defaultSpace: 'studio-general', counts: { sources: 6, decisions: 3, threads: 0, views: 2 } },
    { id: 'taxes', name: '2026 taxes', attention: 'quiet', why: 'Nothing new since 14 Sep', last: '14 Sep', defaultSpace: 'personal-general', counts: { sources: 12, decisions: 0, threads: 0, views: 1 } },
  ],
  // "Make this a Project…" (ux4): the name the prototype gives the Project made from a space with none (by space id).
  madeProjects: { 'studio-general': 'Passkey rollout', 'personal-general': 'Neighbourhood guide', 'halden-sso': 'Liveness checks' },

  sites: {
    figma: { name: 'Figma', color: '#1e1e1e', letter: 'F' },
    persona: { name: 'Persona', color: '#3d4bdb', letter: 'P' },
    onfido: { name: 'Onfido', color: '#353ff4', letter: 'O' },
    drive: { name: 'Google Drive', color: '#1fa463', letter: 'D' },
    linear: { name: 'Linear', color: '#5e6ad2', letter: 'L' },
    claude: { name: 'Claude', color: '#d97757', letter: 'C' },
    chatgpt: { name: 'ChatGPT', color: '#10a37f', letter: 'G' },
    gmail: { name: 'Gmail', color: '#d93025', letter: 'M' },
    calendar: { name: 'Google Calendar', color: '#1a73e8', letter: '27' },
    slack: { name: 'Slack', color: '#4a154b', letter: 'S' },
    github: { name: 'GitHub', color: '#24292f', letter: 'G' },
    tokio: { name: 'Tokio', color: '#2b2b2b', letter: 'T' },
    blog: { name: 'brr.engineering', color: '#7a4b2a', letter: 'b' },
    youtube: { name: 'YouTube', color: '#e62117', letter: '▶' },
    idealista: { name: 'Idealista', color: '#c3d600', letter: 'i' },
    gov: { name: 'Portal das Finanças', color: '#00663f', letter: 'PT' },
    sheets: { name: 'Google Sheets', color: '#188038', letter: 'S' },
    confluence: { name: 'Confluence', color: '#1868db', letter: 'C' },
    jira: { name: 'Jira', color: '#1868db', letter: 'J' },
  },

  // Open Views per space. kind 'thread' = a Thread (a durable conversation Resource) open in a tab.
  // The first entry of each list is the active View. `pinned` Views stay at the top.
  views: {
    'studio-halden': [
      { site: 'figma', title: 'Onboarding v3 · Flows', url: 'figma.com/design/k2Pq/Onboarding-v3', pinned: true },
      { site: 'persona', title: 'Pricing · Persona', url: 'withpersona.com/pricing' },
      { site: 'onfido', title: 'Document verification · Onfido', url: 'onfido.com/document-verification' },
      { site: 'drive', title: 'Halden KYC requirements v2.pdf', url: 'drive.google.com/file/d/1hK…/view' },
      { site: 'linear', title: 'HAL-212 Step-up auth with passkeys', url: 'linear.app/tessellate/issue/HAL-212' },
      { site: 'claude', title: 'KYC vendor comparison', url: 'claude.ai/chat/7f3e…', kind: 'thread' },
    ],
    'studio-general': [
      { site: 'gmail', title: 'Inbox (12) · ilinca@tessellate.studio', url: 'mail.google.com/mail/u/0/#inbox', pinned: true },
      { site: 'calendar', title: 'Week of 26 October', url: 'calendar.google.com/calendar/u/0/r/week', pinned: true },
      { site: 'slack', title: '#halden-squad · Tessellate', url: 'app.slack.com/client/T02/C05' },
      { site: 'github', title: 'Add passkey step-up flow #418', url: 'github.com/tessellate/halden-app/pull/418' },
    ],
    'studio-runtime': [
      { site: 'github', title: 'Task starvation under heavy IO · Issue #6431', url: 'github.com/tokio-rs/tokio/issues/6431' },
      { site: 'tokio', title: 'Spawning · Tokio tutorial', url: 'tokio.rs/tokio/tutorial/spawning' },
      { site: 'github', title: 'smol-rs/smol: A small and fast async runtime', url: 'github.com/smol-rs/smol' },
      { site: 'blog', title: 'Per-core scheduling, measured', url: 'brr.engineering/posts/thread-per-core-measured' },
    ],
    'personal-general': [
      { site: 'youtube', title: 'Lisbon neighbourhoods, an honest guide', url: 'youtube.com/watch?v=q8Lm…' },
      { site: 'gmail', title: 'Inbox (3) · ilinca.radu@gmail.com', url: 'mail.google.com/mail/u/1/#inbox', pinned: true },
    ],
    'personal-lisbon': [
      { site: 'idealista', title: 'T2 apartment in Arroios · €1,450/month', url: 'idealista.pt/imovel/33829104' },
      { site: 'gov', title: 'Book a NIF appointment · e-balcão', url: 'portaldasfinancas.gov.pt/at/html/index.html' },
      { site: 'sheets', title: 'Schools shortlist', url: 'docs.google.com/spreadsheets/d/1Qx…' },
    ],
    'halden-sso': [
      { site: 'confluence', title: 'Mobile onboarding · compliance notes', url: 'halden.atlassian.net/wiki/spaces/MOB/pages/88' },
      { site: 'jira', title: 'MOB-88 Liveness check on new devices', url: 'halden.atlassian.net/browse/MOB-88' },
    ],
  },

  // Project Knowledge for Halden (the Project most views show).
  knowledge: [
    { kind: 'decision', title: 'Use passkeys for step-up authentication', meta: 'Accepted 12 Oct · from the chat "Auth options"' },
    { kind: 'finding', title: 'Persona charges $1.50 per verification above 500 a month', meta: 'Pricing · Persona · captured 24 Oct' },
    { kind: 'finding', title: 'Onfido requires a 12-month minimum contract', meta: 'onfido-pricing-2026.pdf · captured 22 Oct' },
    { kind: 'note', title: 'Halden compliance wants a liveness check on every new device', meta: 'MOB-88 · Halden (client) Profile · 20 Oct' },
    { kind: 'question', title: "Does Halden's KYC policy allow a vendor outside the EU?", meta: 'Open since 21 Oct' },
    { kind: 'memory', title: 'Halden brand voice: plain words, no exclamation marks', meta: 'Project memory · set 2 Oct' },
    { kind: 'proposal', title: 'Mark "Onfido 12-month minimum" as out of date: the new pricing page lists monthly plans', meta: 'From Run "Compare Persona and Onfido pricing" · waiting for your review' },
  ],

  // Threads = durable conversations with a provider, bound to a Project. Provider account ≠ Profile ≠ Project.
  threads: [
    { project: 'halden', provider: 'claude', title: 'KYC vendor comparison', last: '2 h ago', messages: 18 },
    { project: 'halden', provider: 'chatgpt', title: 'Consent screen copy', last: 'yesterday', messages: 9 },
    { project: 'lisbon', provider: 'claude', title: 'Rent negotiation phrases in Portuguese', last: '4 days ago', messages: 12 },
  ],

  // Runs = bounded work with a grant, receipts and reviewable output.
  runs: [
    { id: 'r-412', project: 'halden', title: 'Compare Persona and Onfido pricing', state: 'result', detail: '3 findings and 1 proposal to review', sources: 4, took: '6 min' },
    { id: 'r-415', project: 'runtime', title: 'Summarize Tokio issue #6431', state: 'working', detail: '3 of 5 sources read', sources: 5, progress: 0.6 },
  ],

  downloads: [
    { name: 'Halden KYC requirements v2.pdf', size: '2.4 MB', when: '10:42', project: 'halden' },
    { name: 'onfido-pricing-2026.pdf', size: '880 KB', when: 'Thu 22 Oct', project: 'halden' },
    { name: 'arroios-floorplan.jpg', size: '1.1 MB', when: 'Mon 26 Oct', project: 'lisbon' },
  ],

  // Last session, for restore views: what was open when the browser quit last night.
  lastSession: {
    quit: 'Mon 26 Oct · 23:48',
    windows: [
      { space: 'studio-halden', views: 6, note: 'Figma, Persona, Onfido, KYC PDF, HAL-212, Claude chat' },
      { space: 'studio-general', views: 4, note: 'Gmail, Calendar, Slack, PR #418' },
      { space: 'personal-lisbon', views: 3, note: 'Idealista listing, NIF booking, Schools shortlist' },
    ],
    lost: [{ title: 'Persona sales call notes (unsaved form)', why: 'Form text is not restored after a quit' }],
  },
};

// ── Additions for the unified prototype (one/, 2026-10-28). Additive only: round-1 files keep working. ──
(() => {
  const P = Object.fromEntries(DN.profiles.map(p => [p.id, p]));
  // Shape + texture make each Profile mark readable in greyscale (REVIEW.md kit fixes).
  Object.assign(P.studio, { shape: 'square', texture: 'lines',
    signIns: ['Google Workspace · tessellate.studio', 'Figma', 'Linear', 'Slack', 'GitHub', 'Claude'],
    extensions: ['1Password', 'uBlock Origin Lite', 'Grammarly', 'React Developer Tools'] });
  Object.assign(P.personal, { shape: 'circle', texture: 'dots',
    signIns: ['Google · gmail.com', 'YouTube', 'Idealista'], extensions: ['1Password', 'uBlock Origin Lite'] });
  Object.assign(P.halden, { shape: 'shield', texture: 'ring', // not hatching: a hatch means "a Run can reach this" (Runs clusters)
    signIns: ['Halden SSO', 'Confluence', 'Jira'], extensions: ['Halden Secure Access'] });

  // A Project mark is a glyph name from DK.icon, never a letter (Profiles already use letters).
  const more = {
    halden: { glyph: 'compass', objective: 'Redesign Halden Bank’s mobile onboarding so a new customer can open an account in under ten minutes and pass the document check first time.' },
    runtime: { glyph: 'gear', objective: 'Choose an async runtime for the sync engine that keeps p99 latency under 50 ms with 10k sockets.' },
    lisbon: { glyph: 'house', objective: 'Find a two-bedroom flat in Arroios or Penha de França under €1,500 a month by 1 December.' },
    talk: { glyph: 'mic', objective: 'Give a 25-minute talk on local-first browsers at Lisbon Design Week.' },
    pricing: { glyph: 'tag', objective: 'Ship a pricing page that explains the Q4 plans in under a minute of reading.' },
    taxes: { glyph: 'ledger', objective: 'File the 2026 Portuguese and Romanian tax returns on time.' },
  };
  DN.projects.forEach(p => Object.assign(p, more[p.id]));
  DN.projects.push({ id: 'brand', name: 'Tessellate brand refresh', attention: 'quiet', why: 'Archived on 30 Sep', last: '30 Sep', archived: true,
    glyph: 'archive', objective: 'Refresh the studio’s logo, type and website.', defaultSpace: 'studio-general', counts: { sources: 18, decisions: 9, threads: 1, views: 0 } });

  // The fixture clock: every view reads time from here, never from Date.now().
  DN.clock = { iso: '2026-10-27T15:20:00', label: DN.now, zone: 'Europe/Lisbon' };
  DN.events = [
    // Run r-412's times agree with its action log, 15:05–15:12, grant until 15:35 (R-ux3-F1-1). In time order.
    { at: '13:20', project: 'halden', what: 'You left KYC flow' },
    { at: '14:58', project: 'halden', what: 'Andrei P. wrote in #halden-squad: vendor decision needed by Friday' },
    { at: '15:02', project: 'runtime', what: 'Run r-415 read 3 of 5 sources' },
    { at: '15:04', project: 'halden', what: 'Run r-412 started: Compare Persona and Onfido pricing' },
    { at: '15:13', project: 'halden', what: 'Run r-412 finished with 3 findings and 1 proposal' },
  ];
  // An active lease: Run r-412 may read and fill two tabs in the KYC flow space.
  DN.lease = { id: 'l-77', run: 'r-412', project: 'halden', space: 'studio-halden', scope: 'Read pages and fill forms',
    tabs: ['Pricing · Persona', 'Document verification · Onfido'], granted: '15:05', expires: '15:35', left: '15 min' };

  // Tab loads. "Day 1" is DN.views as it is. "Month 3" adds 34 long-lived tabs to the Halden space (40 in all).
  const m3 = [
    ['persona', 'Persona Docs · Inquiry templates and the hosted flow configuration reference', 'docs.withpersona.com/docs/inquiry-templates'],
    ['onfido', 'Onfido Studio · Building workflows with document and biometric checks', 'documentation.onfido.com/studio'],
    ['linear', 'HAL-198 Consent screen copy for the data-sharing step', 'linear.app/tessellate/issue/HAL-198'],
    ['linear', 'HAL-205 Error states when the camera permission is denied', 'linear.app/tessellate/issue/HAL-205'],
    ['linear', 'HAL-207 Resume an abandoned application from the email link', 'linear.app/tessellate/issue/HAL-207'],
    ['linear', 'HAL-214 Accessibility review of the document capture screens', 'linear.app/tessellate/issue/HAL-214'],
    ['figma', 'Onboarding v3 · Document capture · Edge cases', 'figma.com/design/k2Pq/Onboarding-v3?node-id=88'],
    ['figma', 'Halden design system · Components · Forms and inputs', 'figma.com/design/Hd5s/Halden-DS'],
    ['drive', 'Halden onboarding research synthesis · September interviews.pdf', 'drive.google.com/file/d/1Rs…/view'],
    ['drive', 'KYC vendor scoring sheet · draft 3', 'docs.google.com/spreadsheets/d/1Vs…'],
    ['confluence', 'Mobile onboarding · regulatory requirements for remote identity checks', 'halden.atlassian.net/wiki/spaces/MOB/pages/91'],
    ['jira', 'MOB-91 Store consent receipts for seven years', 'halden.atlassian.net/browse/MOB-91'],
    ['github', 'tessellate/halden-app · Pull request #422 · Camera capture fallback for older Android devices', 'github.com/tessellate/halden-app/pull/422'],
    ['github', 'tessellate/halden-app · Issue #409 · Liveness check times out on slow networks', 'github.com/tessellate/halden-app/issues/409'],
    ['blog', 'What we learned from 40 identity verification flows', 'brr.engineering/posts/identity-flows'],
    ['gmail', 'Re: Onfido pricing for 2027 · contract minimums and monthly plans', 'mail.google.com/mail/u/0/#inbox/18f2'],
    ['gmail', 'Halden weekly · agenda and notes from Thursday', 'mail.google.com/mail/u/0/#inbox/18e9'],
    ['calendar', 'Halden vendor decision call · Fri 30 Oct 11:00', 'calendar.google.com/calendar/u/0/r/eventedit/7c'],
    ['slack', '#halden-squad · Tessellate · thread on the document check vendor', 'app.slack.com/client/T02/C05/thread'],
    ['persona', 'Persona · Government ID verification coverage by country', 'withpersona.com/product/verifications/government-id'],
    ['onfido', 'Onfido · Supported documents and countries', 'onfido.com/supported-documents'],
    ['sheets', 'Onboarding funnel · weekly drop-off by step', 'docs.google.com/spreadsheets/d/1Fn…'],
    ['figma', 'Onboarding v3 · Prototype · Happy path for a new customer', 'figma.com/proto/k2Pq/Onboarding-v3'],
    ['linear', 'HAL-216 Copy review with Halden brand team', 'linear.app/tessellate/issue/HAL-216'],
    ['drive', 'Halden brand voice guide 2026.pdf', 'drive.google.com/file/d/1Bv…/view'],
    ['github', 'tessellate/halden-app · Actions · nightly end-to-end run on device farm', 'github.com/tessellate/halden-app/actions'],
    ['blog', 'Designing camera permission prompts people actually accept', 'brr.engineering/posts/camera-permission'],
    ['confluence', 'Mobile onboarding · decision log', 'halden.atlassian.net/wiki/spaces/MOB/pages/97'],
    ['persona', 'Persona · Pricing calculator for monthly volumes', 'withpersona.com/pricing/calculator'],
    ['onfido', 'Onfido · Pricing · Monthly plans for growing companies', 'onfido.com/pricing'],
    ['linear', 'HAL-219 Decide the vendor and sign the order form', 'linear.app/tessellate/issue/HAL-219'],
    ['gmail', 'Fwd: Security questionnaire from Halden procurement', 'mail.google.com/mail/u/0/#inbox/18d4'],
    ['sheets', 'Vendor security questionnaire · answers in progress', 'docs.google.com/spreadsheets/d/1Sq…'],
    ['drive', 'Statement of work · Halden onboarding phase 2.pdf', 'drive.google.com/file/d/1Sw…/view'],
  ].map(([site, title, url]) => ({ site, title, url }));
  DN.loads = { day1: DN.views, month3: { ...DN.views, 'studio-halden': [...DN.views['studio-halden'], ...m3] } };
  // "One tab": the first tab of each space. The frame-at-rest rule compares Dunton with the one-tab browser replicas.
  DN.loads.one = Object.fromEntries(Object.entries(DN.views).map(([k, v]) => [k, v.slice(0, 1)]));

  // Which stand-in web page (kit/sites.js) renders each site.
  DN.siteKinds = { figma: 'figma-flows', persona: 'persona-pricing', onfido: 'onfido-docs', drive: 'drive-pdf', linear: 'linear-issue',
    claude: 'provider-thread', chatgpt: 'provider-thread', gmail: 'gmail-inbox', github: 'github-issue', youtube: 'youtube-watch',
    idealista: 'idealista-listing', confluence: 'confluence-page', jira: 'linear-issue' };
})();

// ── UX build 8 · B8-3 (2026-11-04): the Project page's parts (canvas b8 ProjectPage, ProjectParts, Parts*, Make*). ──
// Words follow LOG 11-04: Skill, Connection, Run, Craft (a made thing: a tracker). One list per part, `project` = Project id.
// Instructions: the rules every answer and Run in the Project follows; `proposed` is one rule waiting for Adopt or Dismiss.
window.DN.instructions = {
  halden: { rules: ['Name the source page for every price and claim.', 'Plain words, no exclamation marks: Halden’s brand voice.', 'Prices in euros, per check.'],
    proposed: { text: 'Say when a vendor keeps data outside the EU.', from: 'a note from Halden compliance' } },
};
// Skills: ways of doing a job that you can reuse. `state`: tried · draft. `offer`: the Browsing journal noticed a repeat (teach one?).
window.DN.skills = [
  { id: 'sk-compare', project: 'halden', name: 'Compare vendor pricing', state: 'tried', uses: 4, from: 'Saved from a Run’s receipt, 22 Oct',
    steps: ['Open each vendor pricing page you kept', 'Read the price per check and the minimum term', 'Make a table, citing each page'], reach: 'Reads kept pages only · needs no Connection' },
  { id: 'sk-region', project: 'halden', name: 'Check where a vendor keeps data', state: 'draft', from: 'You taught it yesterday · 4 steps',
    steps: ['Open the vendor’s security page', 'Find the data region for EU customers', 'Check it against Halden’s KYC policy', 'Note the page and the date'], reach: 'Reads kept pages only · needs no Connection' },
];
window.DN.skillOffers = [{ project: 'halden', text: 'This week you copied a price and its page from 4 vendor sites the same way.', pages: 4 }];
// Connections: where a job can reach, if you allow it. `how`: sign-in (lent to one Run at a time) · key.
window.DN.connections = [
  { id: 'cn-persona', project: 'halden', name: 'Persona dashboard', how: 'sign-in', state: 'You’re signed in', where: 'dashboard.withpersona.com · read only',
    rules: ['Lent to one Run at a time, then taken back', 'Shows you the exact rows on this Mac before anything is kept', 'Never fills in or sends a form'] },
  { id: 'cn-linear', project: 'halden', name: 'Linear', how: 'sign-in', state: 'You’re signed in', where: 'linear.app/halden · read only · used by 1 scheduled Run' },
  { id: 'cn-drive', project: 'halden', name: 'Google Drive', how: 'key', state: 'Key added 12 Oct', where: 'Reads the Halden folder and adds files · asks each time' },
];
// The Runs part: jobs happening now, scheduled ones, and the record after. `recorded[].run` is the DN.runs id; its
// `tracker` is what "Make a tracker" starts from (columns: `fixed` ones are always kept; rows cite their page).
window.DN.projectRuns = {
  halden: {
    now: [{ title: 'Check where Onfido keeps data', step: 'Step 2 of 3', detail: 'Reading kept page 3 of 4 · no Connection' }],
    scheduled: [{ title: 'Watch the Persona and Onfido pricing pages', when: 'Mondays 9:00', detail: 'Skill “Compare vendor pricing” · Connection “Persona dashboard” · asks before it keeps' }],
    recorded: [{ run: 'r-412', title: 'Compare Persona and Onfido pricing', when: 'Done · today 15:13', detail: 'Read 4 kept pages · changed nothing · made a table of 2 vendors',
      receipt: [['Read', '4 pages you kept in this Project'], ['Used', 'Skill “Compare vendor pricing” · no Connection'], ['Changed', 'Nothing outside this Project'], ['Kept', 'A table of 2 vendors, in Knowledge']],
      tracker: { name: 'Vendor pricing', skill: 'Compare vendor pricing', checked: '27 Oct',
        columns: [{ id: 'vendor', label: 'Vendor', fixed: true }, { id: 'price', label: 'Price per check' }, { id: 'term', label: 'Minimum term' }, { id: 'region', label: 'Data kept in' }, { id: 'note', label: 'Your note' }, { id: 'source', label: 'Source', fixed: true }, { id: 'checked', label: 'Checked', fixed: true }],
        rows: [{ vendor: 'Persona', price: '$1.50 above 500 a month', term: 'Monthly', region: 'Not stated', note: 'Cheapest at our volume', source: 'withpersona.com/pricing' },
          { vendor: 'Onfido', price: 'Not listed', term: 'Monthly, was 12 months', region: 'Frankfurt, for EU customers', note: '', source: 'onfido.com/pricing' }] } }],
  },
};
// Crafts: things made from a Run (Make). Library › Made lists them for the Profile (B8-4 reads, never writes). The
// Project page's "Add to this Project" adds one here and Undo takes it out again; nothing else writes this list.
window.DN.crafts = [
  { id: 'cr-listings', project: 'lisbon', space: 'personal-lisbon', kind: 'tracker', name: 'Listings under €1,800', from: 'Run “Watch 4 listings”', rows: 4, refresh: 'Every Monday morning', made: 'Fri 23 Oct' },
];
// The unified prototype (one/) reads the sample world as DuntonData. DN stays for the round-1 originals.
window.DuntonData = window.DN;
