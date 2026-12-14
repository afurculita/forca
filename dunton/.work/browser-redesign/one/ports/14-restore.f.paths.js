// Reach paths for 14-restore/f (API.md § 13). The launch setting sits at the top of the "last night" list.
Dunton.paths('14-restore', 'f', {
  launch: [{ id: 'reopened', state: 'launch', layout: 'any', primaryMoment: true,
    doing: 'Last night is waiting in the list; tomorrow I want a clean start',
    surface: 'side-panel', entry: 'the "last night" list, under its heading',
    path: [{ click: 'role=button[name="When Dunton opens next time"]' }, { click: 'role=menuitemradio[name="Start fresh"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="When Dunton opens next time"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'fresh', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
