// Reach paths for the routing cluster, variant a (core/API.md § 13). Replayed in all four frames at 1440 and 960.
const rtUndo = [{ click: 'role=button[name="Undo"]' }];
Dunton.paths('23-route-announce', 'a', {
  routes: [{ id: 'announced', state: 'cross', frame: 'any', primaryMoment: true, doing: 'Why did this open in Halden onboarding? Stop that.',
    surface: 'band', entry: 'Change… on the route sentence under the address',
    path: [{ click: 'role=button[name="Change rule for figma.com"]' }, { click: 'role=menuitemradio[name="Stop opening here · ask each time"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Change rule for figma.com"]' }, 'Enter', 'Enter'],
    expect: { value: 'ask', scope: 'site', site: 'figma.com' }, undo: rtUndo }],
});
Dunton.paths('24-route-rules', 'a', {
  routes: [{ id: 'rule-row', state: 'list', frame: 'any', doing: 'That rule for Figma is wrong; make it ask me',
    surface: 'page', entry: 'More… on the rule’s row',
    path: [{ hover: 'role=button[name="figma.com: opens here · last used today 13:04"]' }, { click: 'role=button[name="More for figma.com"]' }, { click: 'role=menuitemradio[name="Stop opening here · ask each time"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="More for figma.com"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'ask', scope: 'site', site: 'figma.com' }, undo: rtUndo }],
});
Dunton.paths('22-external-link', 'a', {
  'links.external': [{ id: 'glance-header', state: 'general', frame: 'any', primaryMoment: true, doing: 'Slack links open in a small window; I want tabs',
    surface: 'overlay', entry: '“a Glance” in the Glance header sentence',
    path: [{ click: 'role=button[name="Links from other apps open as"]' }, { click: 'role=menuitemradio[name="A tab"]' }],
    keys: [{ tabTo: 'role=button[name="Links from other apps open as"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'tab', scope: 'browser' }, undo: rtUndo }],
  'links.externalSpace': [{ id: 'glance-header-space', state: 'general', frame: 'any', primaryMoment: true, doing: 'Slack links should open in Studio',
    surface: 'overlay', entry: '“General · Studio” in the Glance header sentence',
    path: [{ click: 'role=button[name="Links from other apps open in"]' }, { click: 'role=menuitemradio[name="General · Studio"]' }],
    keys: [{ tabTo: 'role=button[name="Links from other apps open in"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'studio-general', scope: 'browser' }, undo: rtUndo }],
});
