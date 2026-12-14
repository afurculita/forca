// Archive retention is edited only for the currently named space.
Dunton.paths('34-glance-archive', 'g', {
  'glance.keep': [{
    id: 'recover-an-older-link', state: 'populated', layout: 'any', primaryMoment: true,
    doing: 'I want to get back a Glance I closed last week', surface: 'page', entry: 'Keep duration · Change in the archive header',
    path: [{ click: 'role=button[name="How long closed Glances are kept"]' }, { click: 'role=radio[name="How long closed Glances are kept: 30 days"]' }],
    keys: [{ tabTo: 'role=button[name="How long closed Glances are kept"]' }, 'Enter', 'ArrowRight'],
    expect: { value: '30d', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }, {
    id: 'retention-at-the-control', state: 'retention-configured', layout: 'any', primaryMoment: false,
    doing: 'Change how long closed Glances are kept', surface: 'overlay', entry: 'The duration radios',
    path: [{ click: 'role=radio[name="How long closed Glances are kept: 30 days"]' }],
    keys: ['ArrowRight'], expect: { value: '30d', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
