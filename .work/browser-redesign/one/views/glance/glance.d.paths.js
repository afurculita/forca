// Reach paths for the Glance cluster, Opus (d). Format: core/API.md § 13. Every control sits on the Glance itself
// (the bar, its note line) or in the Closed Glances panel; nothing is in the frame's chrome.
(() => {
const GLANCE_D_UNDO = [{ click: 'role=button[name="Undo"]' }];
Dunton.paths('35-glance-overflow', 'd', {
  'glance.limit': [
    { id: 'repeated', state: 'cap-reached-repeatedly', frame: 'any', primaryMoment: true, doing: 'It keeps closing my Glances',
      surface: 'overlay', entry: 'the note line under the Glance bar', path: [{ click: 'role=radio[name="Glance limit: 10"]' }],
      keys: [{ tabTo: 'role=radio[name="Glance limit: 5"]' }, 'ArrowRight'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
    { id: 'evicted', state: 'overflow-safe-eviction', frame: 'any', doing: 'I want more Glances open at once',
      surface: 'overlay', entry: 'Change limit in the eviction note', path: [{ click: 'role=button[name="Change limit"]' }, { click: 'role=radio[name="Glance limit: 10"]' }],
      keys: [{ tabTo: 'role=button[name="Change limit"]' }, 'Enter', 'ArrowRight'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
  ],
});
Dunton.paths('34-glance-archive', 'd', {
  'glance.keep': [
    { id: 'how-long', state: 'populated', frame: 'any', primaryMoment: true, doing: 'How long are these kept? I want a month',
      surface: 'side-panel', entry: 'Kept for 7 days · Change, at the top of Closed Glances',
      path: [{ click: 'role=button[name="Change how long closed Glances are kept"]' }, { click: 'role=radio[name="How long closed Glances are kept: 30 days"]' }],
      keys: [{ tabTo: 'role=button[name="Change how long closed Glances are kept"]' }, 'Enter', 'ArrowRight'], expect: { value: '30d', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
  'glance.limit': [
    { id: 'panel', state: 'retention-configured', frame: 'any', doing: 'Let me keep more Glances open',
      surface: 'side-panel', entry: 'Glance settings in Closed Glances', path: [{ click: 'role=radio[name="Glance limit: 10"]' }],
      keys: [{ tabTo: 'role=radio[name="Glance limit: 5"]' }, 'ArrowRight'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
  ],
});
Dunton.paths('30-window-glance', 'd', {
  'links.externalSpace': [
    { id: 'why-here', state: 'route-explained-when-needed', frame: 'any', primaryMoment: true, doing: 'Slack links should open in Studio, not Personal',
      surface: 'overlay', entry: 'the Profile and space on the Glance bar',
      path: [{ click: 'role=button[name="Opened in Personal · General. How links open: change where and how links from other apps open"]' }, { click: 'role=menuitemradio[name="Open links in General · Studio"]' }],
      keys: [{ tabTo: 'role=button[name="Opened in Personal · General. How links open: change where and how links from other apps open"]' }, 'Enter', 'ArrowDown', 'Enter'],
      expect: { value: 'studio-general', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
  'links.external': [
    { id: 'as-tabs', state: 'opened', frame: 'any', doing: 'I want links from other apps as normal tabs',
      surface: 'overlay', entry: 'the Profile and space on the Glance bar',
      path: [{ click: 'role=button[name="Opened in Personal · General. How links open: change where and how links from other apps open"]' }, { click: 'role=menuitemradio[name="Open links from other apps as tabs"]' }],
      keys: [{ tabTo: 'role=button[name="Opened in Personal · General. How links open: change where and how links from other apps open"]' }, 'Enter', 'End', 'Enter'],
      expect: { value: 'tab', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
});
})();
