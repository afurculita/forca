Dunton.paths('63-bangs', 'g', {
  'search.engine': [{ id: 'fallback-engine', state: 'unknown', layout: 'any', primaryMoment: true,
    doing: 'I want DuckDuckGo when my shortcut has no exact match', surface: 'overlay', entry: 'Search with Google beneath the unmatched input',
    path: [{ click: 'role=button[name="Search with Google"]' }, { click: 'role=menuitemradio[name="Search with DuckDuckGo"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Search with Google"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'duckduckgo', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
