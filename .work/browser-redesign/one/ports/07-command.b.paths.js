// Reach paths for 07-command/b (format: core/API.md § 13).
Dunton.paths('07-command', 'b', {
  'search.engine': [{ id: 'typing', state: 'go', layout: 'any', primaryMoment: true, doing: 'I want DuckDuckGo for my searches',
    surface: 'overlay', entry: 'last line of the palette: Search with Google · Change',
    path: [{ click: 'role=button[name="Change search engine"]' }, { click: 'role=menuitemradio[name="DuckDuckGo"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Change search engine"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'duckduckgo', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
