// Reach paths for 14-restore/e (API.md § 13). The launch setting sits on the line that says what came back.
Dunton.paths('14-restore', 'e', {
  launch: [{ id: 'reopened', state: 'launch', layout: 'any', primaryMoment: true,
    doing: 'Dunton just reopened my window; tomorrow I want a clean start',
    surface: 'band', entry: 'the restore line under the address',
    path: [{ click: 'role=button[name="When Dunton opens next time"]' }, { click: 'role=menuitemradio[name="Start fresh"]' }],
    keys: ['F6', { tabTo: 'role=button[name="When Dunton opens next time"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'fresh', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
