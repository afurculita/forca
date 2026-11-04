// Reach paths for Runs & leases / a (API.md § 13). The one row this cluster touches is ai.acts: off in place, on in Settings only.
// Duration and "remember" are not settings (ADR-0033): the Run asks, the person narrows, every time.
Dunton.paths('52-lease-audit', 'a', {
  'ai.acts': [{ id: 'audit-menu', state: 'none', layout: 'any', primaryMoment: true, config: 'heaviest', doing: 'I want nothing to run on its own',
    surface: 'page', entry: 'the Runs section at the end of the access page: Turn off Runs',
    path: [{ click: 'role=button[name="Turn off Runs"]' }, { click: 'role=menuitem[name="Turn off Runs for Onboarding redesign"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Turn off Runs"]' }, 'Enter', 'Enter'],
    expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
Dunton.paths('50-run-context', 'a', {
  'ai.acts': [{ id: 'run-window-menu', state: 'disposable', layout: 'any', config: 'heaviest', doing: 'I am watching a Run browse and I do not want this at all',
    surface: 'page', entry: 'Run menu in the Run window header',
    path: [{ click: 'role=button[name="Run menu"]' }, { click: 'role=menuitem[name="Turn off Runs for Async runtime evaluation"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Run menu"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
(() => {
  // Run colour: right-click the Run bar › Run colour… › a colour (the frame's menu, frame.js runMenu).
  const BAR = 'role=button[name="End access"]';
  const runColour = (o) => ({ layout: 'any', config: 'heaviest', surface: 'band', entry: 'right-click the Run bar › Run colour…', doing: 'The Run bar is hard to tell from my Profile colour',
    path: [{ click: BAR, button: 'right' }, { click: 'role=menuitem[name="Run colour…"]' }, { click: 'role=menuitemradio[name="Sage"]' }],
    keys: ['F6', 'F6', { tabTo: BAR }, 'Shift+F10', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], expect: { value: 'sage', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }], ...o });
  Dunton.paths('50-run-context', 'a', { 'run.colour': [runColour({ id: 'run-bar', state: 'restricted' })] });
  Dunton.paths('52-lease-audit', 'a', { 'run.colour': [runColour({ id: 'run-bar', state: 'active' })] });
})();
