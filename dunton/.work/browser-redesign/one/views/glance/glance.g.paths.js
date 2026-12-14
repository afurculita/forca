// Machine paths await the separate checker; human Cold is pending.
(() => {
  const button = 'role=button[name="Glance limit"]';
  const ten = 'role=menuitemradio[name="Glance limit: 10"]';
  const moment = (id, state, doing, surface, primaryMoment = false) => ({
    id, state, layout: 'any', primaryMoment, doing, surface, entry: 'Glance limit in the current outcome',
    path: [{ click: button }, { click: ten }],
    keys: [{ tabTo: button }, 'Enter', 'Home', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: '10', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }],
  });
  Dunton.paths('35-glance-overflow', 'g', {
    'glance.limit': [
      moment('repeated-cap', 'cap-reached-repeatedly', 'Glances keep closing while I compare pages', 'overlay', true),
      moment('first-eviction', 'overflow-safe-eviction', 'A Glance closed to make room; I need more Glances', 'overlay'),
      moment('all-in-use', 'overflow-nothing-safe-to-evict', 'All Glances are in use; increase the Glance limit', 'dialog'),
      { id: 'no-limit', state: 'cap-reached-repeatedly', layout: 'any', doing: 'Stop the limit on how many Glances I can keep',
        surface: 'overlay', entry: 'Glance limit in the current outcome', path: [{ click: button }, { click: 'role=menuitemradio[name="Glance limit: No limit"]' }],
        keys: [{ tabTo: button }, 'Enter', 'End', 'Enter'], expect: { value: 'off', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] },
    ],
  });
})();
