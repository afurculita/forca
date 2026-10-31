// Reach paths for 11-spaces/f (core/API.md § 13). The list rises from the page's bottom-left with the current space
// picked; → opens the actions of the picked row. A Profile's actions and a space's actions are different lists.
Dunton.paths('11-spaces', 'f', {
  'frame.profile': [{ id: 'studio-vtabs', state: 'list', frame: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'overlay', entry: 'the Studio row in the Spaces list, then its actions',
    path: [{ click: 'role=button[name="Studio Profile"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
    keys: ['ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'frame.space': [{ id: 'space-strip', state: 'list', frame: 'any', primaryMoment: true, doing: 'Plain tabs in this space for screen-sharing',
    surface: 'overlay', entry: 'actions of the current space in the Spaces list',
    path: [{ click: 'role=button[name="Actions for Halden onboarding"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: ['ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
