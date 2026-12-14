// Reach paths for the Glance cluster, letter a (core/API.md § 13). Every control sits in the strap's sentence line, so
// Shift+F6 (the last F6 region) lands on the strap and Tab walks to the control in at most six stops.
(() => {
const glanceA = {
  'glance.limit': [
    { id: 'cap-repeat', state: 'cap-repeat', layout: 'any', primaryMoment: true, doing: 'It keeps closing my Glances',
      surface: 'overlay', entry: 'the eviction sentence on the new Glance; focus is already on the control the third time',
      path: [{ click: 'role=button[name="Keep more Glances · now 5 in General"]' }, { click: 'role=menuitemradio[name="10"]' }],
      keys: ['Shift+F6', { tabTo: 'role=button[name="Keep more Glances · now 5 in General"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
      expect: { value: '10', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] },
    { id: 'evicted', state: 'evicted', layout: 'any', doing: 'My oldest Glance just closed on its own',
      surface: 'overlay', entry: 'the eviction sentence on the new Glance',
      path: [{ click: 'role=button[name="Keep more Glances · now 5 in General"]' }, { click: 'role=menuitemradio[name="10"]' }],
      keys: ['Shift+F6', { tabTo: 'role=button[name="Keep more Glances · now 5 in General"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
      expect: { value: '10', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
  'glance.keep': [
    { id: 'kept-for', state: 'populated', layout: 'any', primaryMoment: true, doing: 'I closed it last week and it is gone',
      surface: 'overlay', entry: 'the Closed Glances header: Kept for 7 days',
      path: [{ click: 'role=button[name="How long closed Glances are kept: 7 days"]' }, { click: 'role=menuitemradio[name="30 days"]' }],
      keys: ['Shift+F6', { tabTo: 'role=button[name="How long closed Glances are kept: 7 days"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
      expect: { value: '30d', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
  'links.externalSpace': [
    { id: 'route-sentence', state: 'route', layout: 'any', doing: 'Slack links should open in Studio',
      surface: 'overlay', entry: 'the route sentence on the Glance strap',
      path: [{ click: 'role=button[name="Where links from other apps open in: General of the Profile I used last"]' }, { click: 'role=menuitemradio[name="General · Studio"]' }],
      keys: ['Shift+F6', { tabTo: 'role=button[name="Where links from other apps open in: General of the Profile I used last"]' }, 'Enter', 'ArrowDown', 'Enter'],
      expect: { value: 'studio-general', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
};
Dunton.paths('35-glance-overflow', 'a', { 'glance.limit': glanceA['glance.limit'] });
Dunton.paths('34-glance-archive', 'a', { 'glance.keep': glanceA['glance.keep'] });
Dunton.paths('30-window-glance', 'a', { 'links.externalSpace': glanceA['links.externalSpace'] });
})();
