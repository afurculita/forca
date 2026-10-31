// Reach paths for Runs & leases / a (API.md § 13). The one row this cluster touches is ai.acts: off in place, on in Settings only.
// Duration and "remember" are not settings (ADR-0033): the Run asks, the person narrows, every time.
Dunton.paths('52-lease-audit', 'a', {
  'ai.acts': [{ id: 'audit-menu', state: 'none', frame: 'any', primaryMoment: true, config: 'heaviest', doing: 'I want nothing to run on its own',
    surface: 'page', entry: 'the Runs section at the end of the access page: Turn off Runs',
    path: [{ click: 'role=button[name="Turn off Runs"]' }, { click: 'role=menuitem[name="Turn off Runs for Onboarding redesign"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Turn off Runs"]' }, 'Enter', 'Enter'],
    expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
Dunton.paths('50-run-context', 'a', {
  'ai.acts': [{ id: 'run-window-menu', state: 'disposable', frame: 'any', config: 'heaviest', doing: 'I am watching a Run browse and I do not want this at all',
    surface: 'page', entry: 'Run menu in the Run window header',
    path: [{ click: 'role=button[name="Run menu"]' }, { click: 'role=menuitem[name="Turn off Runs for Async runtime evaluation"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Run menu"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
