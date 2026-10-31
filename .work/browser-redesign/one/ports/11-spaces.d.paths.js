// Reach paths for 11-spaces/d (core/API.md § 13). The Spaces menu opens at the page's top-left; the Profile card from
// its Profile header. The runner replays each in all four frames at 1440 and 960.
Dunton.paths('11-spaces', 'd', {
  'frame.profile': [{ id: 'studio-vtabs', state: 'menu', frame: 'any', primaryMoment: true, doing: 'Studio should use vertical tabs',
    surface: 'overlay', entry: 'Studio in the Spaces menu, then Browser frame on its card',
    path: [{ click: 'role=button[name="Studio Profile"]' }, { click: 'role=radio[name="Vertical tabs"]' }],
    keys: [{ tabTo: 'role=button[name="Studio Profile"]' }, 'Enter', { tabTo: 'role=radio[name="Vertical tabs"]' }, 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'frame.space': [{ id: 'space-strip', state: 'menu', frame: 'any', primaryMoment: true, doing: 'Plain tabs in this space for screen-sharing',
    surface: 'overlay', entry: 'the current space’s ⋯ menu in the Spaces menu',
    path: [{ click: 'role=button[name="More for Halden onboarding"]' }, { click: 'role=menuitemradio[name="Tab strip"]' }],
    keys: [{ tabTo: 'role=button[name="More for Halden onboarding"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'strip', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
