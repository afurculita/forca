// Reach paths for the Runs & leases cluster, letter d (format: core/API.md § 13). Row: ai.acts (R-6 gives it to this
// cluster). Turning Runs off is in place, in the Run panel's last line; turning them on stays in Settings.
(() => {
  const OFF = 'role=button[name="Turn off Runs"]';
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const moment = (o, item, scope) => ({ frame: 'any', config: 'heaviest', surface: 'side-panel', entry: 'the Run panel’s last line: Runs: On · Turn off Runs',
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
})();
