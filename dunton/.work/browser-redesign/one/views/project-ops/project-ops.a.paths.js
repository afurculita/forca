// Reach paths for project-ops/a (API § 13). The one row this cluster owns is ai.acts (owner 17d-run-review).
// Turning Runs off is allowed in place (the Run page's More menu); turning on is Settings only (inPlaceForbidden).
Dunton.paths('17d-run-review', 'a', {
  'ai.acts': [{
    id: 'before-run', state: 'composer', layout: 'any', primaryMoment: true, config: 'heaviest',
    doing: 'I don’t want anything to run on its own in here',
    surface: 'page', entry: 'More menu on the Run page',
    path: [{ click: 'role=button[name="More"]' }, { click: 'role=menuitem[name="Turn off Runs for this Project"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="More"]' }, 'Enter', 'Enter'],
    expect: { value: false, scope: 'project' },
    undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
