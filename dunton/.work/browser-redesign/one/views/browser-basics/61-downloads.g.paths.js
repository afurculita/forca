Dunton.paths('61-downloads', 'g', {
  'downloads.folder': [{
    id: 'download-destination', state: 'settings', layout: 'any', primaryMoment: true,
    doing: 'Downloads go to the wrong folder; ask where to save', surface: 'page', entry: 'Download settings row',
    path: [{ click: 'role=button[name="Where downloads are saved"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }],
    keys: [{ tabTo: 'role=button[name="Where downloads are saved"]' }, 'Enter', 'End', 'Enter'],
    expect: { value: 'ask', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
