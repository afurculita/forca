Dunton.paths('60-history', 'g', {
  'history.keep': [{
    id: 'history-retention', state: 'retention', layout: 'any', primaryMoment: true,
    doing: 'I want to delete old history on its own', surface: 'page', entry: 'History settings row',
    path: [{ click: 'role=button[name="Keep history for"]' }, { click: 'role=menuitemradio[name="30 days"]' }, { click: 'role=button[name="Keep history for 30 days"]' }],
    keys: [{ tabTo: 'role=button[name="Keep history for"]' }, 'Enter', 'Home', 'ArrowDown', 'ArrowDown', 'Enter', { tabTo: 'role=button[name="Keep history for 30 days"]' }, 'Enter'],
    expect: { value: '30d', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
