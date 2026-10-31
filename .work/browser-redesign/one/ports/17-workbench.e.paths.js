// Reach paths for 17-workbench/e (format: core/API.md § 13). The runner replays each in all four frames at 1440 and 960.
Dunton.paths('17-workbench', 'e', {
  'ai.project': [{ id: 'sensitive', state: 'open', frame: 'any', primaryMoment: true, doing: 'Keep AI out of the whole Halden Project', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu', path: [{ click: 'role=button[name="Project: Halden onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Project: Halden onboarding redesign"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.space': [{ id: 'bank-work', state: 'bank', frame: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu, in the Bank review space', path: [{ click: 'role=button[name="Project: Halden onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in Bank review only"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Project: Halden onboarding redesign"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
