// Reach paths for 07-command/e (format: core/API.md § Paths).
Dunton.paths('07-command', 'e', {
  'search.engine': [{ id: 'typing', state: 'go', layout: 'any', primaryMoment: true, doing: 'I want DuckDuckGo for my searches',
    surface: 'overlay', entry: 'last line of the suggestions: Search with Google · Change',
    path: [{ click: 'role=button[name="Change search engine"]' }, { click: 'role=menuitemradio[name="DuckDuckGo"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Change search engine"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'duckduckgo', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
