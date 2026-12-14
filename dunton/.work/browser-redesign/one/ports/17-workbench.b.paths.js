// Reach paths for 17-workbench/b (core/API.md § 13).
Dunton.paths('17-workbench', 'b', {
  'ai.project': [{ id: 'bank-work', state: 'rest', layout: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'page', entry: 'Project menu (⋯) in the desk head', path: [{ click: 'role=button[name="Project menu"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Project menu"]' }, 'Enter', 'Enter'], expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
