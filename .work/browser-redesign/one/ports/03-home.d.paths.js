// Reach paths for 03-home/d (format: core/API.md § Paths). The runner replays each in all four frames at 1440 and 960.
Dunton.paths('03-home', 'd', {
  newView: [{ id: 'first-tab', state: 'first-tab', frame: 'any', primaryMoment: true, doing: 'I pressed ⌘T to type an address and got a page',
    surface: 'page', entry: 'Home footer line (first three new tabs)', path: [{ click: 'role=button[name="Use the palette over my page instead"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Use the palette over my page instead"]' }, 'Enter'],
    expect: { value: 'palette', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'home.pictures': [{ id: 'first-snapshot', state: 'reentry', frame: 'any', primaryMoment: true, doing: 'I don’t want screenshots of my pages kept',
    surface: 'page', entry: 'Pictures ▾ beside the preview', path: [{ click: 'role=button[name="Pictures"]' }, { click: 'role=menuitemradio[name="Off"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Pictures"]' }, 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.project': [{ id: 'sensitive', state: 'reentry', frame: 'any', primaryMoment: true, doing: 'Keep AI out of the whole Halden Project', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu', path: [{ click: 'role=button[name="Project: Halden onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Project: Halden onboarding redesign"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.space': [{ id: 'bank-work', state: 'bank', frame: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu, in the Bank review space', path: [{ click: 'role=button[name="Project: Halden onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in Bank review only"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Project: Halden onboarding redesign"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
