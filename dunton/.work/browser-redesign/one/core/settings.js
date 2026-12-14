// Settings inventory (synthesis §2b, 18 rows) plus the AI feature switches. Integrator-owned.
// section: one of the 8 page sections in core/settings-page.js ORDER (UX build 2, FS6).
// A row: { id, owners, label, values, scope, scopes, target, default, resolve, unanswered, need, palette, section, moments, fallback, confirm }.
// - owners: the views where the moment of need lives (synthesis §2b). Every variant of an owner view must offer the row
//   in place (its settings list and a moment in its .paths.js); scripts/ux/reach.cjs fails when one does not.
// - target 'site': the value is kept per Profile and per site (host); get/set/explain take { site }.
// - scope: where a change lands by default; scopes: where it may be set (browser › profile › space; project).
// - resolve 'override': the nearest scope wins (space, then Profile, then browser). 'stricter' (AI): on only when the
//   Profile allows it and the Project did not turn it off (ADR-0034 §3).
// - of: an inventory row that is another row at a fixed scope (layout for this Profile / this space).
// - moments: the moments of need this core owns (the frame). Variants add theirs in <file>.paths.js.
// Values are strings or booleans. Labels are the person's words. Banned words: kit/vocabulary.json.
(() => {
  const LAYOUTS = [{ value: 'strip', label: 'Tab strip' }, { value: 'vtabs', label: 'Vertical tabs' }, { value: 'onerow', label: 'One row' }, { value: 'sidebar', label: 'Sidebar only' }];
  const ONOFF = [{ value: true, label: 'On' }, { value: false, label: 'Off' }];
  const openSettings = q => [{ key: 'Control+Comma' }, { type: q }];
  const undo = [{ click: 'role=button[name="Undo"]' }];
  // UX build 2 (P1, API.md § 5b): the frame block (layout, Only in this space, Profile colour) lives in Browser menu › Layout….
  // In the Sidebar the Browser menu sits in the head, one Shift+Tab before the address (the site icon follows the field); in the strip layouts it is after it.
  const LAYOUT_MENU = [{ click: 'role=button[name="Browser menu"]' }, { click: 'role=menuitem[name="Layout…"]' }];
  const SIDEBAR_MENU = ['F6', 'Shift+Tab', 'Enter'];

  Dunton.settings.define([
    { id: 'layout', owners: ['02-frame'], label: 'Layout', values: LAYOUTS, scope: 'browser', scopes: ['browser', 'profile', 'space'], default: 'sidebar', unanswered: true, section: 'Appearance',
      need: ['tabs too small', 'tabs on the side', 'vertical tabs', 'more room for the page', 'layout', 'browser frame'], palette: 'Layout: Vertical tabs',
      moments: [
        { id: 'overflow', view: '02-frame', variant: 'core', state: 'overflow', layout: 'strip', primaryMoment: true, doing: 'My tabs shrank to icons; I cannot read them',
          surface: 'frame', entry: 'Browser menu › Layout…', path: [...LAYOUT_MENU, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
          keys: ['F6', { tabTo: 'role=button[name="Browser menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'vtabs', scope: 'browser' }, undo },
        { id: 'too-small', view: '02-frame', variant: 'core', state: 'overflow', layout: 'strip', doing: 'Tabs are too small to read',
          surface: 'frame', entry: 'one-time line at the end of the strip: Tabs too small? Vertical tabs: In KYC flow · Everywhere', path: [{ click: 'role=button[name="Vertical tabs everywhere"]' }],
          keys: ['F6', 'F6', { tabTo: 'role=button[name="Vertical tabs everywhere"]' }, 'Enter'], expect: { value: 'vtabs', scope: 'browser' }, undo },
      ],
      // Rows whose four labels pass 40 characters draw a menu button (kit settingRow, FS1): the Settings path is button, then item.
      fallback: { path: [...openSettings('vertical tabs'), { click: 'role=button[name="Layout"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }] } },
    // `of` rows do not draw on the Settings page (FS2): a link to them lands on "Layout" with their scope chosen.
    { id: 'layout.profile', owners: ['11-spaces'], of: 'layout', label: 'Layout for this Profile', scope: 'profile', section: 'Appearance',
      need: ['Studio should use vertical tabs', 'layout for this Profile', 'tabs for Studio'], palette: 'Layout for this Profile',
      fallback: { path: [...openSettings('layout for this Profile'), { click: 'role=button[name="Layout"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }] } },
    { id: 'layout.space', owners: ['11-spaces'], of: 'layout', label: 'Layout for this space', scope: 'space', section: 'Appearance',
      need: ['plain tabs in this space', 'layout for this space', 'only in this space'], palette: 'Layout for this space',
      moments: [
        { id: 'menu-space', view: '02-frame', variant: 'core', state: 'rest', layout: 'sidebar', doing: 'Plain tabs in KYC flow for screen-sharing',
          surface: 'frame', entry: 'Browser menu › Layout…', path: [...LAYOUT_MENU, { click: 'role=menuitemcheckbox[name="Only in this space"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
          keys: [...SIDEBAR_MENU, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter'], expect: { value: 'strip', scope: 'space' }, undo },
      ],
      fallback: { path: [...openSettings('layout for this space'), { click: 'role=button[name="Layout"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }] } },
    { id: 'newView', owners: ['03-home'], label: 'New tabs show', values: [{ value: 'tab', label: 'Home' }, { value: 'palette', label: 'The palette over my page' }], scope: 'browser', default: 'tab', unanswered: true, section: 'General',
      need: ['new tab', 'just type an address', 'palette over my page', 'new tabs show'], palette: 'New tabs show: the palette',
      fallback: { path: [...openSettings('new tab'), { click: 'role=radio[name="The palette over my page"]' }] } },
    // One plain way to turn every AI part off (opus-control 3.3): above the finer rows, found by Settings search and ⌘K.
    // It writes Off for All Profiles on both masters and keeps what they held, so On puts that back (dunton.js `all`).
    // Its On turns AI on, so it lives in Settings only, like the masters.
    { id: 'ai.all', owners: [], all: ['ai.answers', 'ai.acts'], label: 'AI in Dunton', values: [{ value: true, label: 'On' }, { value: false, label: 'Off everywhere' }], scope: 'browser', default: false, section: 'Answers and Runs', onInSettingsOnly: true, inPlaceForbidden: true,
      note: 'Off turns off Answers and Agent Runs in every Profile, space and Project. Nothing is sent to a model.',
      need: ['turn off AI everywhere', 'turn off AI', 'turn AI off', 'AI off', 'no AI', 'all AI'], palette: 'Turn off AI everywhere',
      fallback: { path: [...openSettings('AI in Dunton'), { click: 'role=switch[name="AI in Dunton"]' }] } },
    // 06 owns ai.feature.threads, not this master (REQUESTS R-notes-threads-knowledge-*).
    { id: 'ai.answers', owners: ['08-shape', '00-first-run'], label: 'Answers', values: ONOFF, scope: 'profile', scopes: ['browser', 'profile', 'project'], resolve: 'stricter', default: false, section: 'Answers and Runs', onInSettingsOnly: true, inPlaceForbidden: true,
      note: 'A model replies when you ask: chats, reading help, summaries, provider conversations.',
      need: ['turn off AI', 'turn AI off', 'turn off Chats', 'no chat here', 'turn on answers', 'Answers', 'Projects and AI'], palette: null,
      fallback: { path: [...openSettings('answers'), { click: 'role=switch[name="Answers"]' }] } },
    { id: 'ai.acts', owners: ['17d-run-review', '08-shape'], label: 'Agent Runs', values: ONOFF, scope: 'profile', scopes: ['browser', 'profile', 'project'], resolve: 'stricter', default: false, section: 'Answers and Runs', onInSettingsOnly: true, inPlaceForbidden: true,
      note: 'A model starts or continues work on its own: Runs, scheduled Runs, outside agents. Turning this off stops all three.',
      need: ['turn off AI', 'turn AI off', 'nothing runs on its own', 'turn off Runs', 'turn on Agent Runs', 'stop scheduled Runs', 'stop outside agents'], palette: null,
      fallback: { path: [...openSettings('runs'), { click: 'role=switch[name="Agent Runs"]' }] } },
    { id: 'ai.project', owners: ['17-workbench', '03-home'], label: 'AI in this Project', values: [{ value: 'inherit', label: 'Allowed' }, { value: 'off', label: 'Off' }], scope: 'project', default: 'inherit', section: 'Answers and Runs',
      // "AI" is allowed in this row by a scoped exception in kit/vocabulary.json (founder, R-1); nowhere else.
      need: ['keep AI out', 'no AI in this Project', 'AI in this Project', 'turn off AI', 'turn AI off', 'AI off'], palette: 'AI in this Project: Off',
      fallback: { path: [...openSettings('AI in this Project'), { click: 'role=radio[name="Off"]' }] } },
    // A space keeps AI out of itself only, e.g. the bank work inside a Project (founder, 2026-10-30). Same AI exception as ai.project.
    { id: 'ai.space', owners: [], label: 'AI in this space', values: [{ value: 'inherit', label: 'Allowed' }, { value: 'off', label: 'Off' }], scope: 'space', default: 'inherit', section: 'Answers and Runs',
      need: ['keep AI out of this space', 'no AI in this space', 'AI in this space', 'keep AI out of the bank work'], palette: 'AI in this space: Off',
      fallback: { path: [...openSettings('AI in this space'), { click: 'role=radio[name="Off"]' }] } },
    { id: 'site.blocking', owners: ['04-browsing'], label: 'Blocking on this site', values: ONOFF, target: 'site', default: true, section: 'Sites',
      need: ['this site does not work', 'site is broken', 'turn off blocking'], palette: 'Turn off blocking on this site',
      moments: [
        { id: 'site-menu', view: '02-frame', variant: 'core', state: 'rest', layout: 'sidebar', doing: 'This site does not work',
          surface: 'frame', entry: 'site settings button at the end of the address', path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemcheckbox[name="Blocking on this site"]' }],
          keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'Enter'], expect: { value: false, scope: 'site', site: 'figma.com' }, undo },
        // In the strip layouts the site icon comes before the field, so the keys go back to it.
        { id: 'site-menu-strip', view: '02-frame', variant: 'core', state: 'rest', layout: 'strip', doing: 'This site does not work',
          surface: 'frame', entry: 'site settings button at the start of the address', path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemcheckbox[name="Blocking on this site"]' }],
          keys: ['Control+L', 'Shift+Tab', 'Enter', 'Enter'], expect: { value: false, scope: 'site', site: 'figma.com' }, undo },
      ],
      fallback: { path: [...openSettings('blocking'), { click: 'role=switch[name="Blocking on this site"]' }] } },
    { id: 'site.permissions', owners: ['04-browsing', '43-isolation'], label: 'Microphone for this site', values: [{ value: 'ask', label: 'Ask' }, { value: 'allow', label: 'Allow' }, { value: 'block', label: 'Block' }], target: 'site', default: 'ask', section: 'Sites',
      need: ['let it use the microphone', 'microphone', 'site permissions'], palette: 'Site permissions',
      moments: [
        { id: 'site-menu', view: '02-frame', variant: 'core', state: 'rest', layout: 'sidebar', doing: 'Let this site use the microphone',
          surface: 'frame', entry: 'site settings button at the end of the address', path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemradio[name="Allow"]' }],
          keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo },
        { id: 'site-menu-strip', view: '02-frame', variant: 'core', state: 'rest', layout: 'strip', doing: 'Let this site use the microphone',
          surface: 'frame', entry: 'site settings button at the start of the address', path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemradio[name="Allow"]' }],
          keys: ['Control+L', 'Shift+Tab', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo },
      ],
      fallback: { path: [...openSettings('microphone'), { click: 'role=radio[name="Allow"]' }] } },
    { id: 'launch', owners: ['14-restore'], label: 'When Dunton opens', values: [{ value: 'reopen', label: 'Reopen my windows' }, { value: 'fresh', label: 'Start fresh' }], scope: 'browser', default: 'reopen', unanswered: true, section: 'General',
      need: ['start fresh', 'don’t reopen', 'open my tabs again', 'clean start'], palette: 'Start fresh next time',
      fallback: { path: [...openSettings('start fresh'), { click: 'role=radio[name="Start fresh"]' }] } },
    // A saved rule names its destination space (never a relative "here"), so it can say "open in another space" (R-notes-routing-*).
    { id: 'routes', owners: ['23-route-announce'], label: 'Links from this site', values: [{ value: 'ask', label: 'Ask each time' }, { value: 'none', label: 'No rule' }, ...DuntonData.spaces.map(sp => ({ value: sp.id, label: `Always open in ${DuntonKit.short(DuntonKit.profileOf(sp.id))} · ${sp.name}` }))], target: 'site', default: 'none', section: 'Sites',
      need: ['why did this open here', 'change rule', 'where links open', 'open in another space', 'stop opening here'], palette: 'Where links open',
      fallback: { path: [...openSettings('where links open'), { click: 'role=button[name="Links from this site"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }] } },
    // Placement and destination are two rows (R-notes-routing-*): how a link from another app opens, and in which space.
    { id: 'links.external', owners: ['22-external-link'], label: 'Links from other apps open as', values: [{ value: 'glance', label: 'A Glance' }, { value: 'tab', label: 'A tab' }], scope: 'browser', default: 'glance', section: 'Links and search',
      need: ['Slack links open in a small window', 'open links from other apps as tabs', 'links from other apps'], palette: 'Links from other apps',
      fallback: { path: [...openSettings('links from other apps'), { click: 'role=radio[name="A tab"]' }] } },
    { id: 'links.externalSpace', owners: ['22-external-link'], label: 'Links from other apps open in', values: [{ value: 'last-general', label: 'The General space of your last Profile' }, ...DuntonData.spaces.filter(sp => !sp.project).map(sp => ({ value: sp.id, label: `${DuntonKit.short(DuntonKit.profileOf(sp.id))} · General` }))], scope: 'browser', default: 'last-general', section: 'Links and search',
      need: ['Slack links should open in Studio', 'links from other apps open in', 'open links in'], palette: 'Where links from other apps open',
      fallback: { path: [...openSettings('links from other apps open in'), { click: 'role=button[name="Links from other apps open in"]' }, { click: 'role=menuitemradio[name="Studio · General"]' }] } },
    { id: 'glance.limit', owners: ['35-glance-overflow'], label: 'Glances kept at once', values: [{ value: '3', label: '3' }, { value: '5', label: '5' }, { value: '10', label: '10' }, { value: 'off', label: 'No limit' }], scope: 'space', scopes: ['space'], default: '5', section: 'Glance',
      need: ['keeps closing my Glances', 'more Glances', 'Glance limit'], palette: 'Glances kept at once',
      fallback: { path: [...openSettings('Glance'), { click: 'role=radio[name="10"]' }] } },
    { id: 'search.engine', owners: ['07-command', '63-bangs'], label: 'Search with', values: [{ value: 'google', label: 'Google' }, { value: 'duckduckgo', label: 'DuckDuckGo' }, { value: 'kagi', label: 'Kagi' }, { value: 'ecosia', label: 'Ecosia' }], scope: 'profile', default: 'google', section: 'Links and search',
      need: ['I want DuckDuckGo', 'search engine', 'search with'], palette: 'Search with DuckDuckGo',
      fallback: { path: [...openSettings('search engine'), { click: 'role=radio[name="DuckDuckGo"]' }] } },
    { id: 'text.size', owners: ['02-frame'], label: 'Browser text size', values: [{ value: 'standard', label: 'Standard' }, { value: 'larger', label: 'Larger' }, { value: 'largest', label: 'Largest' }], scope: 'browser', default: 'standard', section: 'Appearance',
      need: ['the browser text is too small', 'bigger browser text', 'text size'], palette: 'Bigger browser text',
      moments: [
        { id: 'menu', view: '02-frame', variant: 'core', state: 'rest', layout: 'sidebar', primaryMoment: true, doing: 'The browser’s own text is too small',
          surface: 'frame', entry: 'browser menu', path: [{ click: 'role=button[name="Browser menu"]' }, { click: 'role=menuitem[name="Bigger browser text"]' }],
          keys: [...SIDEBAR_MENU, 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'larger', scope: 'browser' }, undo },
        { id: 'menu-strip', view: '02-frame', variant: 'core', state: 'rest', layout: 'strip', doing: 'The browser’s own text is too small',
          surface: 'frame', entry: 'browser menu', path: [{ click: 'role=button[name="Browser menu"]' }, { click: 'role=menuitem[name="Bigger browser text"]' }],
          keys: ['F6', { tabTo: 'role=button[name="Browser menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'larger', scope: 'browser' }, undo },
      ],
      fallback: { path: [...openSettings('text size'), { click: 'role=radio[name="Larger"]' }] } },
    { id: 'profile.colour', owners: ['02-frame'], label: 'Profile colour on the frame', values: ONOFF, scope: 'browser', scopes: ['browser', 'profile'], default: true, section: 'Appearance',
      need: ['why is my browser green', 'Profile colour', 'colour on the frame'], palette: 'Profile colour on the frame',
      moments: [
        { id: 'menu', view: '02-frame', variant: 'core', state: 'rest', layout: 'sidebar', primaryMoment: true, doing: 'Why is my browser tinted?',
          surface: 'frame', entry: 'Browser menu › Layout…', path: [...LAYOUT_MENU, { click: 'role=menuitemcheckbox[name="Profile colour on the frame"]' }],
          keys: [...SIDEBAR_MENU, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: false, scope: 'browser' }, undo },
        { id: 'menu-strip', view: '02-frame', variant: 'core', state: 'rest', layout: 'strip', doing: 'Why is my browser tinted?',
          surface: 'frame', entry: 'Browser menu › Layout…', path: [...LAYOUT_MENU, { click: 'role=menuitemcheckbox[name="Profile colour on the frame"]' }],
          keys: ['F6', { tabTo: 'role=button[name="Browser menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: false, scope: 'browser' }, undo },
      ],
      fallback: { path: [...openSettings('Profile colour'), { click: 'role=switch[name="Profile colour on the frame"]' }] } },
    { id: 'run.colour', owners: ['02-frame'], label: 'Run colour', values: [{ value: 'lavender', label: 'Lavender' }, { value: 'sand', label: 'Sand' }, { value: 'sage', label: 'Sage' }, { value: 'slate', label: 'Slate' }], scope: 'browser', scopes: ['browser', 'profile'], default: 'lavender', section: 'Appearance',
      need: ['Run colour', 'change the colour of the Run bar', 'the Run bar is hard to see', 'Runs look like my Profile colour'], palette: 'Run colour',
      // The Run bar's own menu (frame.js runMenu): right-click the bar, Run colour…, a colour. The Run views repeat it in their paths files.
      moments: [
        { id: 'run-bar', view: '02-frame', variant: 'core', state: 'lease', layout: 'any', config: 'heaviest', primaryMoment: true, doing: 'The Run bar blends in with my Profile colour',
          surface: 'band', entry: 'right-click the Run bar › Run colour…', path: [{ click: 'role=button[name="End access"]', button: 'right' }, { click: 'role=menuitem[name="Run colour…"]' }, { click: 'role=menuitemradio[name="Sage"]' }],
          keys: ['F6', 'F6', { tabTo: 'role=button[name="End access"]' }, 'Shift+F10', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'sage', scope: 'browser' }, undo },
      ],
      fallback: { path: [...openSettings('run colour'), { click: 'role=radio[name="Sage"]' }] } },
    { id: 'home.pictures', owners: ['03-home'], label: 'Pictures on Home', values: [{ value: 'local', label: 'Kept on this Mac' }, { value: 'off', label: 'Off' }], scope: 'profile', default: 'local', section: 'Appearance',
      need: ['I don’t want screenshots kept', 'pictures on Home', 'stop keeping pictures'], palette: 'Pictures on Home',
      fallback: { path: [...openSettings('pictures'), { click: 'role=radio[name="Off"]' }] } },
  ]);

  // AI feature switches (ADR-0034 §2): one per feature, inside a group. On only when the group, the feature and the
  // Project all allow it. They are listed in Settings › Shape only (off means gone everywhere else).
  const FEATURES = [
    ['threads', 'answers', 'Chats', 'What you ask this space and its answers, kept with the Project'], // id kept: ledgers and paths name it (founder 2026-11-04: Chats replaces Thread)
    ['lens', 'answers', 'Reading help', 'Summaries and answers about the page you are reading'],
    ['sweep', 'answers', 'Summarise what this space kept', 'A row in the address field that sums up what this space kept'], // id kept (founder 2026-11-04: same switch, new words)
    ['provider', 'answers', 'Provider conversations', 'Open your Claude or ChatGPT conversations as chats'],
    ['runs', 'acts', 'Runs', 'Bounded work you start, with a grant and a receipt'],
    ['scheduled', 'acts', 'Scheduled Runs', 'Runs that start at a time you set'],
    ['outside', 'acts', 'Outside agents', 'Agents outside Dunton that ask to use it'],
    ['helper', 'acts', 'Project helper', 'Looks after a Project between your visits and asks before it changes anything'], // the charter's fourth Acts feature (R-notes-project-ops-*)
  ];
  const FEATURE_OWNERS = { threads: ['06-threads'] }; // the view where turning that one feature off is the moment of need
  Dunton.settings.define(FEATURES.map(([id, group, label, note]) => ({ id: `ai.feature.${id}`, owners: FEATURE_OWNERS[id] ?? [], group, label, note, values: ONOFF, scope: 'profile', scopes: ['profile', 'project'], resolve: 'stricter', default: true, section: 'Answers and Runs', hidden: true, onInSettingsOnly: true, inPlaceForbidden: true, need: [label],
    palette: label, // a Backstop command; hidden while the feature is off (aiFeature on the command)
    fallback: { path: [...openSettings(label), { click: `role=switch[name="${label}"]` }] } }))); // the Settings › Shape switch (REQUESTS R-06a-1)
  Dunton.aiFeatures = Object.fromEntries(FEATURES.map(([id, group, label]) => [id, { id, group, label }]));

  // ── Rows the cluster builds asked for (wave 1.5, core/REQUESTS.md R-notes-<cluster>-<author>). Additive; each needs its owner's moment. ──
  const pick = (q, label) => ({ path: [...openSettings(q), { click: `role=radio[name="${label}"]` }] });
  const flip = (q, label) => ({ path: [...openSettings(q), { click: `role=switch[name="${label}"]` }] });
  const menuPick = (q, row, label) => ({ path: [...openSettings(q), { click: `role=button[name="${row}"]` }, { click: `role=menuitemradio[name="${label}"]` }] }); // a row the kit draws as a menu (FS1)
  const short = id => DuntonKit.short(DuntonKit.profileOf(id));
  Dunton.settings.define([
    { id: 'browser.default', owners: ['01-default-browser'], label: 'Default browser', values: [{ value: 'dunton', label: 'Dunton' }, { value: 'current', label: DuntonData.defaultBrowser?.current ?? 'Safari' }], scope: 'browser', default: 'current', section: 'General',
      confirm: { value: 'dunton', sheet: 'default-browser', yes: 'dunton' }, // macOS asks first; only its yes writes (R-fix-arrival-2)
      need: ['make Dunton my default browser', 'links open in Safari', 'default browser'], palette: 'Make Dunton the default browser',
      fallback: { path: [...pick('default browser', 'Dunton').path, { click: 'role=button[name="Use “Dunton”"]' }] } },
    { id: 'site.popups', owners: ['04-browsing'], label: 'Pop-ups on this site', values: [{ value: 'block', label: 'Block' }, { value: 'allow', label: 'Allow' }], target: 'site', default: 'block', section: 'Sites',
      need: ['pop-up was blocked', 'allow pop-ups', 'pop-ups on this site'], palette: 'Allow pop-ups on this site', fallback: pick('pop-ups', 'Allow') },
    { id: 'ext.siteAccess', owners: ['05-extensions'], label: 'Extensions on this site', values: [{ value: 'click', label: 'When I click the extension' }, { value: 'always', label: 'Always on this site' }, { value: 'never', label: 'Never on this site' }], target: 'site', default: 'click', section: 'Sites',
      need: ['an extension can read this site', 'extensions on this site', 'stop an extension here'], palette: 'Extensions on this site', fallback: menuPick('extensions on this site', 'Extensions on this site', 'Never on this site') },
    // The reading view is Reading view (founder, 2026-11-04; kit/vocabulary.json terms). Look stays per Profile (conflict 11).
    { id: 'reading.appearance', owners: ['70-lens'], label: 'Reading view colours', values: [{ value: 'page', label: 'Like the page' }, { value: 'light', label: 'Light' }, { value: 'sepia', label: 'Sepia' }, { value: 'dark', label: 'Dark' }], scope: 'profile', default: 'light', section: 'Browsing',
      need: ['reading text is too bright', 'reading colours', 'dark background for reading'], palette: 'Reading colours', fallback: pick('reading colours', 'Sepia') },
    // Helpers that offer themselves on the page (UX build 8): siteLevel rows keep a value per site too; site › space ›
    // Profile, the most specific wins (dunton.js resolve). The Settings page sets the Profile or the space.
    { id: 'reading.offer', owners: ['70-lens'], label: 'Reading view', values: [{ value: 'offer', label: 'Offer it' }, { value: 'always', label: 'Always' }, { value: 'never', label: 'Never' }], scope: 'profile', scopes: ['profile', 'space'], siteLevel: true, default: 'offer', section: 'Browsing',
      need: ['stop offering Reading view', 'always open in Reading view', 'never offer Reading view', 'Reading view on this site', 'pages without ads and menus'], palette: 'Reading view: offer it, always or never', fallback: pick('Reading view', 'Never') },
    { id: 'glance.hold', owners: ['31-inline-glance'], label: 'Hold a link to open it on top', values: ONOFF, scope: 'profile', scopes: ['profile'], siteLevel: true, default: true, section: 'Glance',
      need: ['links open on top when I hold them', 'don’t open links this way', 'hold a link', 'force click opens a Glance', 'stop opening links on top'], palette: 'Hold a link to open it on top', fallback: flip('hold a link', 'Hold a link to open it on top') },
    { id: 'history.keep', owners: ['60-history'], label: 'Keep history for', values: [{ value: 'forever', label: 'Until I clear it' }, { value: '90d', label: '90 days' }, { value: '30d', label: '30 days' }, { value: '7d', label: '7 days' }], scope: 'profile', default: 'forever', section: 'Browsing',
      need: ['delete old history on its own', 'keep history for', 'how long history is kept'], palette: 'Keep history for', fallback: pick('keep history', '30 days') },
    { id: 'downloads.folder', owners: ['61-downloads'], label: 'Save downloads to', values: [{ value: 'downloads', label: 'Downloads' }, { value: 'project', label: 'The Project’s folder' }, { value: 'ask', label: 'Ask each time' }, { value: 'chosen', label: DuntonData.downloadsFolder ?? 'Desktop' }], scope: 'profile', scopes: ['profile', 'project'], default: 'downloads', section: 'Browsing',
      confirm: { value: 'chosen', sheet: 'folder', yes: 'choose' }, // a folder of your own goes through the macOS folder dialog (founder, 2026-10-30)
      need: ['downloads go to the wrong folder', 'where downloads are saved', 'ask where to save'], palette: 'Where downloads are saved', fallback: menuPick('downloads', 'Save downloads to', 'Ask each time') },
    { id: 'bookmarks.search', owners: ['62-library'], label: 'Find bookmarks as I type an address', values: ONOFF, scope: 'profile', default: true, section: 'Browsing',
      need: ['stop suggesting bookmarks', 'bookmarks in the address field', 'search my bookmarks'], palette: 'Find bookmarks as I type', fallback: flip('bookmarks', 'Find bookmarks as I type an address') },
    // Scope is a reviewers' decision (browser-wide archive vs per space, synthesis row 14): both scopes are open (R-notes-glance-*).
    { id: 'glance.keep', owners: ['34-glance-archive'], label: 'Keep closed Glances for', values: [{ value: '1d', label: '1 day' }, { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: 'never', label: 'Don’t keep' }], scope: 'browser', scopes: ['browser', 'space'], default: '7d', section: 'Glance',
      need: ['get back a Glance I closed', 'how long closed Glances are kept', 'don’t keep closed Glances'], palette: 'Keep closed Glances for', fallback: pick('closed Glances', '30 days') },
    { id: 'project.defaultSpace', owners: ['41-profile-groups'], label: 'This Project opens in', values: [{ value: 'last', label: 'The space I used last' }, ...DuntonData.spaces.filter(sp => sp.project).map(sp => ({ value: sp.id, label: `${short(sp.id)} · ${sp.name}` }))], scope: 'project', scopes: ['project'], default: 'last', section: 'Profiles and spaces',
      need: ['it opened the wrong space', 'resume here by default', 'which space this Project opens in'], palette: 'Which space this Project opens in', fallback: menuPick('opens in', 'This Project opens in', 'The space I used last') },
    { id: 'protect.relockOnSwitch', owners: ['43-isolation'], label: 'Ask for Touch ID again when I switch spaces', values: ONOFF, scope: 'profile', default: false, section: 'Profiles and spaces',
      need: ['it keeps asking for Touch ID', 'ask again when I switch', 'lock this Profile'], palette: 'Ask for Touch ID when I switch spaces', fallback: flip('Touch ID', 'Ask for Touch ID again when I switch spaces') },
    { id: 'signin.offer', owners: ['12-create-profile'], label: 'Ask which Profile to use when I sign in', values: ONOFF, scope: 'profile', default: true, section: 'Profiles and spaces',
      need: ['stop asking me to sign in', 'which Profile to sign in with', 'ask when I sign in'], palette: 'Ask which Profile to use when I sign in', fallback: flip('sign in', 'Ask which Profile to use when I sign in') },
  ]);

  // Palette commands for every row with a palette label: the Backstop part of Reach. A Project-scope row is a Project row in ⌘K (ux4, API.md § 5c).
  for (const r of Dunton.settings.rows()) if (r.palette) Dunton.command({ id: `setting:${r.id}`, label: r.palette, need: r.need, setting: r.of ?? r.id, aiFeature: r.id.startsWith('ai.feature.') ? r.id.slice(11) : undefined, project: r.scope === 'project' ? true : undefined, run: ctx => ctx.openSettings({ settingId: r.id }) });
  // Actions that are not settings (R-notes-identity-*): importing is a task with its own view.
  // Dunton's own places by name (ux3 FA3): "settings" opens Settings before any web search. History, Downloads and
  // Bookmarks already have commands from their views.
  Dunton.command({ id: 'open-settings', label: 'Settings', need: ['preferences', 'options', 'open settings'], run: ctx => ctx.openSettings({}) });
  Dunton.command({ id: 'open-extensions', label: 'Extensions', need: ['add-ons', 'plugins', 'manage extensions'], run: ctx => ctx.go('05-extensions', {}) });
  Dunton.command({ id: 'import-browser', label: 'Import from another browser', need: ['bring my bookmarks over', 'import from Chrome', 'import passwords'], run: ctx => ctx.go('42-profile-import', {}) });
})();
