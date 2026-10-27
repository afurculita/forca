// Dunton Browser prototypes — one sample world, used by every view and variant.
// Use these names, numbers and titles verbatim so the founder can compare variants on the same content.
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
    { id: 'studio-halden', name: 'Halden onboarding', profile: 'studio', project: 'halden' },
    { id: 'studio-runtime', name: 'Async runtime', profile: 'studio', project: 'runtime' },
    { id: 'personal-general', name: 'General', profile: 'personal', project: null },
    { id: 'personal-lisbon', name: 'Lisbon move', profile: 'personal', project: 'lisbon' },
    { id: 'halden-sso', name: 'Halden SSO', profile: 'halden', project: null },
  ],

  // Projects = portable work records. Never an identity. A Profile serves many Projects.
  // attention: quiet · monitoring · working · decision · result  (the five derived attention states)
  projects: [
    { id: 'halden', name: 'Halden onboarding redesign', attention: 'decision', why: 'Pick a document-check vendor: Persona or Onfido', last: '2 h ago', defaultSpace: 'studio-halden', counts: { sources: 23, decisions: 7, threads: 3, views: 6 } },
    { id: 'runtime', name: 'Async runtime evaluation', attention: 'working', why: 'Run summarizing Tokio issue #6431 · 3 of 5 sources read', last: '25 min ago', defaultSpace: 'studio-runtime', counts: { sources: 14, decisions: 2, threads: 1, views: 4 } },
    { id: 'lisbon', name: 'Moving to Lisbon', attention: 'monitoring', why: 'Watching 4 listings · 1 price drop since Friday', last: 'yesterday', defaultSpace: 'personal-lisbon', counts: { sources: 31, decisions: 4, threads: 1, views: 3 } },
    { id: 'talk', name: 'Talk: local-first browsers', attention: 'result', why: 'Outline draft is ready to review', last: '3 days ago', defaultSpace: 'studio-general', counts: { sources: 9, decisions: 1, threads: 2, views: 2 } },
    { id: 'pricing', name: 'Q4 pricing page', attention: 'quiet', why: 'Nothing new since 6 Oct', last: '3 weeks ago', defaultSpace: 'studio-general', counts: { sources: 6, decisions: 3, threads: 0, views: 2 } },
    { id: 'taxes', name: '2026 taxes', attention: 'quiet', why: 'Nothing new since 14 Sep', last: '14 Sep', defaultSpace: 'personal-general', counts: { sources: 12, decisions: 0, threads: 0, views: 1 } },
  ],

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
      { site: 'blog', title: 'Thread-per-core, measured', url: 'brr.engineering/posts/thread-per-core-measured' },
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
    { kind: 'decision', title: 'Use passkeys for step-up authentication', meta: 'Accepted 12 Oct · from Thread "Auth options"' },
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
      { space: 'studio-halden', views: 6, note: 'Figma, Persona, Onfido, KYC PDF, HAL-212, Claude Thread' },
      { space: 'studio-general', views: 4, note: 'Gmail, Calendar, Slack, PR #418' },
      { space: 'personal-lisbon', views: 3, note: 'Idealista listing, NIF booking, Schools shortlist' },
    ],
    lost: [{ title: 'Persona sales call notes (unsaved form)', why: 'Form text is not restored after a quit' }],
  },
};
