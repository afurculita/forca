// Astra identity · both input methods change only this Project's opening preference.
Dunton.paths('41-profile-groups', 'g', {
  'project.defaultSpace': [{
    id: 'resume-here', state: 'project-resume', layout: 'any', primaryMoment: true,
    doing: 'It opened the wrong space; resume here by default', surface: 'page',
    entry: 'Which space this Project opens in beside its named resume action',
    path: [{ click: 'role=button[name="Which space this Project opens in"]' },
      { click: 'role=menuitemradio[name="Resume here by default: Bank review — Studio Profile"]' }],
    keys: [{ tabTo: 'role=button[name="Which space this Project opens in"]' }, 'Enter', 'Home', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'studio-halden-review', scope: 'project' },
    undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
