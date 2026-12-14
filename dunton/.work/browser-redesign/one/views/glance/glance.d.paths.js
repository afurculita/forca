// Reach paths for the Glance cluster, Opus (d). Format: core/API.md § 13. Every control sits on the Glance itself
// (the bar's chevron, the route bubble, the receipt) or in the Closed Glances panel; nothing is in the frame's chrome.
(() => {
const GLANCE_D_UNDO = [{ click: 'role=button[name="Undo"]' }];
Dunton.paths('35-glance-overflow', 'd', {
  'glance.limit': [
    { id: 'repeated', state: 'cap-reached-repeatedly', layout: 'any', primaryMoment: true, doing: 'It keeps closing my Glances',
      surface: 'overlay', entry: 'Change limit on the receipt (the bottom pill)', path: [{ click: 'role=button[name="Change limit"]' }, { click: 'role=menuitemradio[name="10"]' }],
      keys: [{ tabTo: 'role=button[name="Change limit"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
    { id: 'evicted', state: 'overflow-safe-eviction', layout: 'any', doing: 'I want more Glances open at once',
      surface: 'overlay', entry: 'Change limit on the receipt (the bottom pill)', path: [{ click: 'role=button[name="Change limit"]' }, { click: 'role=menuitemradio[name="10"]' }],
      keys: [{ tabTo: 'role=button[name="Change limit"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
  ],
});
Dunton.paths('34-glance-archive', 'd', {
  'glance.keep': [
    { id: 'how-long', state: 'populated', layout: 'any', primaryMoment: true, doing: 'How long are these kept? I want a month',
      surface: 'side-panel', entry: 'Kept for 7 days · Change, at the top of Closed Glances',
      path: [{ click: 'role=button[name="Change how long closed Glances are kept"]' }, { click: 'role=radio[name="How long closed Glances are kept: 30 days"]' }],
      keys: [{ tabTo: 'role=button[name="Change how long closed Glances are kept"]' }, 'Enter', 'ArrowRight'], expect: { value: '30d', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
  'glance.limit': [
    { id: 'panel', state: 'retention-configured', layout: 'any', doing: 'Let me keep more Glances open',
      surface: 'side-panel', entry: 'Glance settings in Closed Glances', path: [{ click: 'role=radio[name="Glance limit: 10"]' }],
      keys: [{ tabTo: 'role=radio[name="Glance limit: 5"]' }, 'ArrowRight'], expect: { value: '10', scope: 'space' }, undo: GLANCE_D_UNDO },
  ],
});
// UX build 8: hold a link opens it on top; the first Glance says so and offers to stop; the site menu switches it per site.
Dunton.paths('31-inline-glance', 'd', {
  'glance.hold': [
    { id: 'first', state: 'first-glance', layout: 'any', primaryMoment: true, doing: 'I held a link and it opened on top; I don’t want that',
      surface: 'overlay', entry: 'the first Glance’s note: Don’t open links this way', path: [{ click: 'role=button[name="Don’t open links this way"]' }],
      keys: [{ tabTo: 'role=button[name="Don’t open links this way"]' }, 'Enter'], expect: { value: false, scope: 'profile' }, undo: GLANCE_D_UNDO },
    { id: 'site-menu', state: 'dismissed', layout: 'sidebar', doing: 'Holding a link on this blog should just open it',
      surface: 'frame', entry: 'site settings button › Helpers on this site', path: [{ click: 'role=button[name="Site settings for brr.engineering"]' }, { click: 'role=menuitemcheckbox[name="Hold a link to open it on top"]' }],
      keys: ['Control+L', { tabTo: 'role=button[name="Site settings for brr.engineering"]' }, 'Enter', 'End', 'Enter'], expect: { value: false, scope: 'site', site: 'brr.engineering' }, undo: GLANCE_D_UNDO },
  ],
});
Dunton.paths('30-window-glance', 'd', {
  'links.externalSpace': [
    { id: 'why-here', state: 'route-explained-when-needed', layout: 'any', primaryMoment: true, doing: 'Slack links should open in Studio, not Personal',
      surface: 'overlay', entry: 'Change, in the route bubble under the Profile · space chip',
      path: [{ click: 'role=button[name="Change where links from other apps open"]' }, { click: 'role=menuitemradio[name="Open links in Studio · General"]' }],
      keys: [{ tabTo: 'role=button[name="Change where links from other apps open"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
      expect: { value: 'studio-general', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
  'links.external': [
    { id: 'as-tabs', state: 'opened', layout: 'any', doing: 'I want links from other apps as normal tabs',
      surface: 'overlay', entry: 'the chevron after Open as tab on the Glance bar',
      path: [{ click: 'role=button[name="More ways to open"]' }, { click: 'role=menuitemradio[name="Open links from other apps as tabs"]' }],
      keys: [{ tabTo: 'role=button[name="More ways to open"]' }, 'Enter', 'End', 'Enter'],
      expect: { value: 'tab', scope: 'browser' }, undo: GLANCE_D_UNDO },
  ],
});
})();
