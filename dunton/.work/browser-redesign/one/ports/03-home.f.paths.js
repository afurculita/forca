// Reach paths for 03-home/f (format: core/API.md § 13). The runner replays each in all four frames at 1440 and 960.
Dunton.paths('03-home', 'f', {
  newView: [{ id: 'first-tab', state: 'first-tab', layout: 'any', primaryMoment: true, doing: 'I pressed ⌘T to type an address and got a page',
    surface: 'page', entry: 'Quiet line at the top of Home (first three new tabs)', path: [{ click: 'role=button[name="Use the palette over my page instead"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Use the palette over my page instead"]' }, 'Enter'],
    expect: { value: 'palette', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.project': [{ id: 'sensitive', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'page', entry: 'Project menu beside the Project name on the pinned Home', path: [{ click: 'role=button[name="Project menu"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Project menu"]' }, 'Enter', 'Enter'], expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
