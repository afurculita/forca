// Reach paths for 14-restore/a (core/API.md § 13). The launch setting sits in the sheet's first line, at the moment of launch.
Dunton.paths('14-restore', 'a', {
  launch: [{ id: 'reopened', state: 'launch', layout: 'any', primaryMoment: true, doing: 'Dunton just reopened my windows; tomorrow I want a clean start',
    surface: 'page', entry: '"When Dunton opens" on the first line of the sheet',
    path: [{ click: 'role=button[name="When Dunton opens"]' }, { click: 'role=menuitemradio[name="Start fresh"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="When Dunton opens"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'fresh', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
