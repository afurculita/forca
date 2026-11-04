// Reach paths for the routing module (Opus, d). Format: core/API.md § 13. Every moment replays in all four frames at 1440 and 960.
(() => {
const ROUTE_LINE = 'role=button[name*="Change where links open"]';
Dunton.paths('23-route-announce', 'd', {
  routes: [
    { id: 'why-here', state: 'cross', layout: 'any', primaryMoment: true, doing: 'Why did this Jira link open in the Halden Profile? I wanted it in my studio window',
      surface: 'overlay', entry: 'the note under the site button', path: [{ click: 'role=button[name="Change rule"]' }, { click: 'role=menuitem[name="Stop opening here"]' }],
      keys: ['F6', { tabTo: 'role=button[name="Change rule"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
      expect: { value: 'none', scope: 'site', site: 'halden.atlassian.net' }, undo: [{ click: 'role=button[name="Undo"]' }] },
    { id: 'later', state: 'expired', layout: 'sidebar', doing: 'Jira links keep jumping to the Halden Profile; ask me instead',
      surface: 'frame', entry: 'the site button’s menu', path: [{ click: 'role=button[name="Site settings for halden.atlassian.net"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }],
      keys: ['Control+L', { tabTo: 'role=button[name="Site settings for halden.atlassian.net"]' }, 'Enter', 'End', 'ArrowUp', 'ArrowUp', 'Enter'], // the routing rows end the site menu
      expect: { value: 'ask', scope: 'site', site: 'halden.atlassian.net' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
});
Dunton.paths('22-external-link', 'd', {
  'links.externalSpace': [{ id: 'calendar-link', state: 'default', layout: 'any', primaryMoment: true, doing: 'Links from my other apps should open in Studio',
    surface: 'overlay', entry: 'the Glance origin line: Change › Open links from other apps in another space…',
    path: [{ click: ROUTE_LINE }, { click: 'role=menuitem[name="Open links from other apps in another space…"]' }, { click: 'role=menuitemradio[name="Studio · General"]' }],
    keys: [{ tabTo: ROUTE_LINE }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Home', 'ArrowDown', 'Enter'], // the picker opens a frame after the menu closes, so Home may land before it: either way focus is on its first row, one above Studio · General
    expect: { value: 'studio-general', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'links.external': [{ id: 'as-tab', state: 'default', layout: 'any', primaryMoment: true, doing: 'I want links from Slack as normal tabs, not a small window',
    surface: 'overlay', entry: 'the Glance origin line: Change › Open links from other apps as tabs',
    path: [{ click: ROUTE_LINE }, { click: 'role=menuitemcheckbox[name="Open links from other apps as tabs"]' }],
    keys: [{ tabTo: ROUTE_LINE }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'tab', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
Dunton.paths('24-route-rules', 'd', {
  'links.external': [{ id: 'settings-as-tab', state: 'list', layout: 'any', doing: 'Open links from other apps as tabs',
    surface: 'page', entry: 'Where links open, top row', path: [{ click: 'role=radio[name="A tab"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=radio[name="A tab"]' }, 'Enter'], expect: { value: 'tab', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'links.externalSpace': [{ id: 'settings-space', state: 'list', layout: 'any', doing: 'Links from other apps should open in Studio',
    surface: 'page', entry: 'Where links open, top row: the "Links from other apps open in" menu', path: [{ click: 'role=button[name="Links from other apps open in"]' }, { click: 'role=menuitemradio[name="Studio · General"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Links from other apps open in"]' }, 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'studio-general', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
})();
