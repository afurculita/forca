// Reach paths for 17-workbench/d (format: core/API.md § 13). The runner replays each in all four frames at 1440 and 960.
Dunton.paths('17-workbench', 'd', {
  'ai.project': [{ id: 'sensitive', state: 'letter', layout: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'page', entry: 'Project menu at the top of the letter', path: [{ click: 'role=button[name="Project menu"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Project menu"]' }, 'Enter', 'Enter'], expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
