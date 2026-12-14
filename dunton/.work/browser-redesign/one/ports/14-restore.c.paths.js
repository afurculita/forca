// Reach paths for 14-restore/c (core/API.md § 13). The launch setting sits in the head line, at the moment of launch.
Dunton.paths('14-restore', 'c', {
  launch: [{ id: 'reopened', state: 'launch', layout: 'any', primaryMoment: true, doing: 'Dunton just reopened my windows; tomorrow I want a clean start',
    surface: 'page', entry: '"When Dunton opens" in the head line above the doors',
    path: [{ click: 'role=button[name="When Dunton opens"]' }, { click: 'role=menuitemradio[name="Start fresh"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="When Dunton opens"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'fresh', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
