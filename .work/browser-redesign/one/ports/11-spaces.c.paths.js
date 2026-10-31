// Reach paths for 11-spaces/c Floor plan (core/API.md § 13). F6 ×3 lands on the page's first control: Studio's ⋯.
Dunton.paths('11-spaces', 'c', {
  'frame.profile': [{ id: 'plaque-actions', state: 'plan', frame: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'page', entry: "the room plaque's ⋯ → Browser frame", path: [{ click: 'role=button[name="Studio actions"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
    keys: ['F6', 'F6', 'F6', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'frame.space': [{ id: 'desk-menu', state: 'plan', frame: 'any', primaryMoment: true, doing: 'Plain tabs in KYC flow for screen-sharing',
    surface: 'page', entry: "the desk's ⋯ → Browser frame", path: [{ hover: 'role=button[name="KYC flow"]' }, { click: 'role=button[name="Actions for KYC flow"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Actions for KYC flow"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], // Open · Rename · Change Project… · Move a tab out · Tab strip (UX build 4: the Project row always shows),
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
