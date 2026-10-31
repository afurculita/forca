// Reach paths for Project operations, letter d (API.md § 13). Row ai.acts: off in place on the Run sheet's
// Agent Runs menu button (next to the heading; the menu heading shows "Agent Runs: <value> · <source>"); on in Settings only.
(() => {
  const MORE = 'role=button[name="Agent Runs"]';
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const moment = (o, item, scope) => ({ frame: 'any', config: 'heaviest', surface: 'page', entry: 'Agent Runs menu button beside the Run sheet’s heading',
    path: [{ click: MORE }, { click: `role=menuitem[name="${item}"]` }],
    keys: ['F6', 'F6', 'F6', { tabTo: MORE }, 'Enter', ...(scope === 'profile' ? ['ArrowDown'] : []), 'Enter'],
    expect: { value: false, scope }, undo, ...o });
  Dunton.paths('17d-run-review', 'd', {
    'ai.acts': [
      moment({ id: 'before-run', state: 'composer', primaryMoment: true, doing: 'I want nothing to run on its own in this Project' }, 'Turn off Agent Runs in this Project', 'project'),
      moment({ id: 'before-run-profile', state: 'grant', doing: 'No Runs anywhere in Studio' }, 'Turn off Agent Runs for all of Studio', 'profile'),
      moment({ id: 'while-running', state: 'progress', doing: 'It is doing things by itself. Stop that' }, 'Turn off Agent Runs in this Project', 'project'),
    ],
  });
})();
