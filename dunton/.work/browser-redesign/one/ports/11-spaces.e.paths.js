// Reach paths for 11-spaces/e (core/API.md § 13). The Spaces page: a lane's Profile button and a space's ⋯ menu.
Dunton.paths('11-spaces', 'e', {
  'layout.profile': [{ id: 'studio-vtabs', state: 'overview', layout: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'page', entry: 'the Studio lane’s Profile button on the Spaces page',
    path: [{ click: 'role=button[name="Studio Profile"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Studio Profile"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'layout.space': [{ id: 'space-strip', state: 'overview', layout: 'any', primaryMoment: true, doing: 'Plain tabs in this space for screen-sharing',
    surface: 'page', entry: 'the current space’s ⋯ menu on the Spaces page',
    path: [{ click: 'role=button[name="More for KYC flow"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="More for KYC flow"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
