Dunton.paths('70-lens', 'g', {
  'reading.appearance': [{ id: 'bright-article', state: 'rendered', layout: 'any', primaryMoment: true,
    doing: 'Reading text is too bright', surface: 'page', entry: 'Reading options, the one menu at the right of the Reader mode bar',
    path: [{ click: 'role=button[name="Reading options"]' }, { click: 'role=menuitemradio[name="Sepia"]' }],
    keys: [{ tabTo: 'role=button[name="Reading options"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'sepia', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
