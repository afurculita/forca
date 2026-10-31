// Reach paths for 11-spaces/a Shelf (core/API.md § 13). ⌘⇧M focuses the shelf's first control (Manage); Tab walks it.
Dunton.paths('11-spaces', 'a', {
  'frame.profile': [{ id: 'profile-button', state: 'spaces', frame: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'side-panel', entry: 'the Profile button on the shelf → Browser frame', path: [{ click: 'role=button[name="Studio"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
    keys: ['Shift+Meta+M', { tabTo: 'role=button[name="Studio"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'frame.space': [{ id: 'space-menu', state: 'spaces', frame: 'any', primaryMoment: true, doing: 'Plain tabs in KYC flow for screen-sharing',
    surface: 'side-panel', entry: 'the space ⋯ → Browser frame', path: [{ hover: 'role=button[name="KYC flow"]' }, { click: 'role=button[name="Actions for KYC flow"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: ['Shift+Meta+M', { tabTo: 'role=button[name="Actions for KYC flow"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], // Open · Rename · Change Project… · Move a tab out · Tab strip (UX build 4: the Project row always shows),
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
