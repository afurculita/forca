// Reach paths for Browser basics · a (Fable). One moment per owned row, in place, by pointer and by keys (API § 13).
(() => {
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const page = ['F6', 'F6', 'F6'];

  Dunton.paths('04-browsing', 'a', {
    'site.permissions': [{ id: 'prompt', state: 'permission', layout: 'any', primaryMoment: true, doing: 'Let figma.com use the microphone',
      surface: 'overlay', entry: 'the prompt itself: Allow and Block are the setting', path: [{ click: 'role=button[name="Allow"]' }],
      keys: [{ tabTo: 'role=button[name="Allow"]' }, 'Enter'], expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo }],
    'site.popups': [{ id: 'blocked', state: 'popup', layout: 'any', primaryMoment: true, doing: 'A pop-up was blocked and I wanted it',
      surface: 'band', entry: 'the blocked pop-up line', path: [{ click: 'role=button[name="Allow pop-ups on figma.com"]' }],
      keys: { strip: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Allow pop-ups on figma.com"]' }, 'Enter'], onerow: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Allow pop-ups on figma.com"]' }, 'Enter'], default: ['F6', 'F6', { tabTo: 'role=button[name="Allow pop-ups on figma.com"]' }, 'Enter'] },
      expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo }],
    'site.blocking': [{ id: 'site-button', state: 'popup', layout: 'sidebar', primaryMoment: true, doing: 'This site does not work',
      surface: 'frame', entry: 'the site button at the start of the address', path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemcheckbox[name="Blocking on this site"]' }],
      keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'Enter'], expect: { value: false, scope: 'site', site: 'figma.com' }, undo }],
  });

  Dunton.paths('05-extensions', 'a', {
    'ext.siteAccess': [{ id: 'site-line', state: 'list', layout: 'any', primaryMoment: true, doing: 'Stop extensions reading figma.com',
      surface: 'page', entry: 'the "On figma.com, extensions run …" sentence under the title', path: [{ click: 'role=button[name*="Extensions on figma.com run"]' }, { click: 'role=menuitemradio[name="Never on this site"]' }],
      keys: [...page, { tabTo: 'role=button[name*="Extensions on figma.com run"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'never', scope: 'site', site: 'figma.com' }, undo }],
  });

  Dunton.paths('60-history', 'a', {
    'history.keep': [{ id: 'options', state: 'rest', layout: 'any', primaryMoment: true, doing: 'Delete old history on its own',
      surface: 'page', entry: 'the title’s options menu', path: [{ click: 'role=button[name="History options"]' }, { click: 'role=menuitemradio[name="30 days"]' }],
      keys: [...page, { tabTo: 'role=button[name="History options"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: '30d', scope: 'profile' }, undo }],
  });

  Dunton.paths('61-downloads', 'a', {
    'downloads.folder': [{ id: 'folder-line', state: 'rest', layout: 'any', primaryMoment: true, doing: 'Downloads go to the wrong folder',
      surface: 'page', entry: 'the "Where downloads are saved" line under the title', path: [{ click: 'role=button[name="Where downloads are saved"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }],
      keys: [...page, { tabTo: 'role=button[name="Where downloads are saved"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'ask', scope: 'profile' }, undo }],
  });

  Dunton.paths('62-library', 'a', {
    'bookmarks.search': [{ id: 'options', state: 'browse', layout: 'any', primaryMoment: true, doing: 'Stop suggesting bookmarks in the address field',
      surface: 'page', entry: 'the title’s options menu', path: [{ click: 'role=button[name="Bookmark options"]' }, { click: 'role=menuitemcheckbox[name="Find bookmarks as I type an address"]' }],
      keys: [...page, { tabTo: 'role=button[name="Bookmark options"]' }, 'Enter', 'Enter'], expect: { value: false, scope: 'profile' }, undo }],
  });

  Dunton.paths('63-bangs', 'a', {
    'search.engine': [{ id: 'card-foot', state: 'typed', layout: 'any', primaryMoment: true, doing: 'I want DuckDuckGo',
      surface: 'overlay', entry: 'the last line of the ⌘K box: "Search with Google · Change"', path: [{ click: 'role=button[name="Change search engine"]' }, { click: 'role=menuitemradio[name="DuckDuckGo"]' }],
      keys: ['Control+L', { tabTo: 'role=button[name="Change search engine"]' }, 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'duckduckgo', scope: 'profile' }, undo }],
  });

  Dunton.paths('70-lens', 'a', {
    'reading.appearance': [{ id: 'bar', state: 'reading', layout: 'any', primaryMoment: true, doing: 'The reading text is too bright',
      surface: 'page', entry: 'the Reader mode bar: "Reader mode colours"', path: [{ click: 'role=button[name="Reader mode colours"]' }, { click: 'role=menuitemradio[name="Sepia"]' }],
      keys: [...page, { tabTo: 'role=button[name="Reader mode colours"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'sepia', scope: 'profile' }, undo }],
  });
})();
