// Reach paths for 11-spaces/b Passport (core/API.md § 13). ⌘⇧M opens the sheet and focuses the Profile's ⋯.
Dunton.paths('11-spaces', 'b', {
  'frame.profile': [{ id: 'profile-actions', state: 'sheet', frame: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'overlay', entry: 'the Profile ⋯ on the passport sheet → Browser frame', path: [{ click: 'role=button[name="Studio actions"]' }, { click: 'role=menuitemradio[name="Vertical tabs"]' }],
    keys: ['Shift+Meta+M', 'Shift+Tab', 'Shift+Tab', 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], // the sheet opens on the current space (KYC flow); two back is "Studio actions"
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'frame.space': [{ id: 'space-menu', state: 'sheet', frame: 'any', primaryMoment: true, doing: 'Plain tabs in the KYC flow space for screen-sharing',
    surface: 'overlay', entry: 'the space ⋯ → Browser frame', path: [{ hover: 'role=button[name="KYC flow"]' }, { click: 'role=button[name="Actions for KYC flow"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: ['Shift+Meta+M', { tabTo: 'role=button[name="Actions for KYC flow"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], // Open · Rename · Change Project… · Move a tab out · Tab strip (UX build 4: the Project row always shows),
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
