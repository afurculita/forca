// Reach paths for the Runs & leases cluster, letter d (format: core/API.md § 13). Row: ai.acts (R-6 gives it to this
// cluster). Turning Runs off is in place, in the Run panel's last line; turning them on stays in Settings.
(() => {
  const OFF = 'role=button[name="Turn off Runs"]';
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const moment = (o, item, scope) => ({ layout: 'any', config: 'heaviest', surface: 'side-panel', entry: 'the Run panel’s last line: Runs: On · Turn off Runs',
    path: [{ click: OFF }, { click: `role=menuitem[name="${item}"]` }],
    keys: ['F6', 'F6', 'F6', 'F6', { tabTo: OFF }, 'Enter', ...(scope === 'profile' ? ['ArrowDown'] : []), 'Enter'],
    expect: { value: false, scope }, undo, ...o });
  Dunton.paths('52-lease-audit', 'd', {
    'ai.acts': [moment({ id: 'ended-it', state: 'revoked', primaryMoment: true, doing: 'I just ended its access. I don’t want Runs using my browser at all' }, 'Turn off Runs for all of Studio', 'profile')],
  });
  Dunton.paths('50-run-context', 'd', {
    'ai.acts': [moment({ id: 'browsing-alone', state: 'disposable', doing: 'A Run is browsing on its own. Nothing should run on its own in this Project' }, 'Turn off Runs in this Project', 'project')],
  });
  Dunton.paths('53-brokered-actions', 'd', {
    'ai.acts': [moment({ id: 'almost-sent', state: 'interrupted', doing: 'It nearly sent a form. Turn off Runs in this Project',
      keys: ['F6', { tabTo: OFF }, 'Enter', 'Enter'] }, 'Turn off Runs in this Project', 'project')],
  });
  // Run colour: right-click the Run bar › Run colour… › a colour (the frame's menu, frame.js runMenu).
  const BAR = 'role=button[name="End access"]';
  const KEYS = ['F6', 'F6', { tabTo: BAR }, 'Shift+F10', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'];
  const BAR_KEYS = { sidebar: ['F6', 'F6', 'F6', { tabTo: BAR }, 'Shift+F10', 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'], default: KEYS }; // the side panel adds a stop in the sidebar layout
  const runColour = (o) => ({ layout: 'any', config: 'heaviest', surface: 'band', entry: 'right-click the Run bar › Run colour…', doing: 'The Run bar is hard to tell from my Profile colour',
    path: [{ click: BAR, button: 'right' }, { click: 'role=menuitem[name="Run colour…"]' }, { click: 'role=menuitemradio[name="Sage"]' }],
    keys: KEYS, expect: { value: 'sage', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }], ...o });
  Dunton.paths('50-run-context', 'd', { 'run.colour': [runColour({ id: 'run-bar', state: 'restricted', keys: BAR_KEYS })] });
  Dunton.paths('53-brokered-actions', 'd', { 'run.colour': [runColour({ id: 'run-bar', state: 'navigate', keys: BAR_KEYS })] });
})();
