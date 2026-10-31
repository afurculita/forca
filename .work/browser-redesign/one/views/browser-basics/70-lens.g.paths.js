Dunton.paths('70-lens', 'g', {
  'reading.appearance': [{ id: 'bright-article', state: 'rendered', frame: 'any', primaryMoment: true,
    doing: 'Reading text is too bright', surface: 'page', entry: 'Reader mode colours beside Return to original',
    path: [{ click: 'role=button[name="Reader mode colours"]' }, { click: 'role=button[name="Reading colours: Sepia"]' }],
    keys: [{ tabTo: 'role=button[name="Reader mode colours"]' }, 'Enter', { tabTo: 'role=button[name="Reading colours: Sepia"]' }, 'Enter'],
    expect: { value: 'sepia', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
