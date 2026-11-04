// Reach paths for 14-restore/d (API.md § 13). Round 1 measured Reach 0 for the launch setting: it lived only in
// Settings. Now it sits on the restore line, asked once at the first restore.
Dunton.paths('14-restore', 'd', {
  launch: [{ id: 'reopened', state: 'launch', layout: 'any', primaryMoment: true,
    doing: 'Dunton just reopened my windows; tomorrow I want a clean start',
    surface: 'band', entry: 'the restore line under the address',
    path: [{ click: 'role=button[name="When Dunton opens next time"]' }, { click: 'role=menuitemradio[name="Start fresh"]' }],
    keys: { sidebar: ['F6', 'F6', { tabTo: 'role=button[name="When Dunton opens next time"]' }, 'Enter', 'ArrowDown', 'Enter'], default: ['F6', { tabTo: 'role=button[name="When Dunton opens next time"]' }, 'Enter', 'ArrowDown', 'Enter'] },
    expect: { value: 'fresh', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
