// Reach paths for the browser-basics D module (format: core/API.md § 13). One call per view.
const BB_UNDO = [{ click: 'role=button[name="Undo"]' }];
Dunton.paths('04-browsing', 'd', {
  'site.blocking': [{ id: 'broken-site', state: 'navigation', layout: 'sidebar', primaryMoment: true, doing: 'This site doesn’t work',
    surface: 'frame', entry: 'site settings button at the start of the address',
    path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemcheckbox[name="Blocking on this site"]' }],
    keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'Enter'], expect: { value: false, scope: 'site', site: 'figma.com' }, undo: BB_UNDO }],
  'site.permissions': [{ id: 'prompt', state: 'permission', layout: 'any', primaryMoment: true, doing: 'Let this site use the microphone',
    surface: 'overlay', entry: 'the permission prompt under the site button',
    path: [{ click: 'role=button[name="Allow microphone"]' }],
    keys: ['Shift+F6', { tabTo: 'role=button[name="Allow microphone"]' }, 'Enter'], expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: BB_UNDO }],
  'site.popups': [{ id: 'blocked', state: 'popup', layout: 'any', primaryMoment: true, doing: 'A pop-up was blocked and I wanted it',
    surface: 'band', entry: 'the pop-up line under the chrome',
    path: [{ click: 'role=button[name="Always allow pop-ups on figma.com"]' }],
    keys: ['Shift+F6', { tabTo: 'role=button[name="Always allow pop-ups on figma.com"]' }, 'Enter'], expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: BB_UNDO }],
});
Dunton.paths('05-extensions', 'd', {
  'ext.siteAccess': [{ id: 'on-site', state: 'this-site', layout: 'sidebar', primaryMoment: true, doing: 'An extension can read this site and I don’t want it to',
    surface: 'frame', entry: 'site settings button › Extensions on this site',
    path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemradio[name="Never on this site"]' }],
    keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'never', scope: 'site', site: 'figma.com' }, undo: BB_UNDO }],
});
Dunton.paths('60-history', 'd', {
  'history.keep': [{ id: 'clear', state: 'retention', layout: 'any', primaryMoment: true, doing: 'I want old history deleted on its own',
    surface: 'page', entry: 'Clear history › Keep history for',
    path: [{ click: 'role=button[name="Keep history for"]' }, { click: 'role=menuitemradio[name="30 days"]' }],
    keys: ['Shift+F6', { tabTo: 'role=button[name="Keep history for"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: '30d', scope: 'profile' }, undo: BB_UNDO }],
});
Dunton.paths('61-downloads', 'd', {
  'downloads.folder': [{ id: 'list', state: 'complete', layout: 'any', primaryMoment: true, doing: 'Ask me where to save each download',
    surface: 'page', entry: 'the settings line under the heading: Save downloads to Downloads',
    path: [{ click: 'role=button[name="Save downloads to"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Save downloads to"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'ask', scope: 'profile' }, undo: BB_UNDO }],
});
Dunton.paths('62-library', 'd', {
  'bookmarks.search': [{ id: 'panel', state: 'placement', layout: 'any', primaryMoment: true, doing: 'Stop suggesting bookmarks when I type an address',
    surface: 'side-panel', entry: 'Your bookmarks menu',
    path: [{ click: 'role=button[name="Your bookmarks menu"]' }, { click: 'role=menuitemcheckbox[name="Find bookmarks as I type an address"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Your bookmarks menu"]' }, 'Enter', 'Enter'], expect: { value: false, scope: 'profile' }, undo: BB_UNDO }],
});
Dunton.paths('63-bangs', 'd', {
  'search.engine': [{ id: 'unknown-bang', state: 'unknown', layout: 'any', primaryMoment: true, doing: 'I want DuckDuckGo for my searches',
    surface: 'overlay', entry: 'Search with: Google, under the unknown bang',
    path: [{ click: 'role=button[name="Change search engine"]' }, { click: 'role=menuitemradio[name="DuckDuckGo"]' }],
    keys: ['Shift+F6', { tabTo: 'role=button[name="Change search engine"]' }, 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'duckduckgo', scope: 'profile' }, undo: BB_UNDO }],
});
Dunton.paths('70-lens', 'd', {
  'reading.appearance': [{ id: 'too-bright', state: 'rendered', layout: 'any', primaryMoment: true, doing: 'The reading text is too bright',
    surface: 'page', entry: 'Aa in the Reader mode header',
    path: [{ click: 'role=button[name="Reader mode colours"]' }, { click: 'role=menuitemradio[name="Sepia"]' }],
    keys: [{ tabTo: 'role=button[name="Reader mode colours"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'sepia', scope: 'profile' }, undo: BB_UNDO }],
});
