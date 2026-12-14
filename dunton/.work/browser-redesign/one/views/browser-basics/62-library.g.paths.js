// 62/g · Contextual address-suggestion control; content indexing is a separate requested setting.
Dunton.paths('62-library', 'g', {
  'bookmarks.search': [{
    id: 'address-suggestions', state: 'browse', layout: 'any', primaryMoment: true,
    doing: 'Stop suggesting bookmarks when I type an address',
    surface: 'side-panel', entry: 'Search options beside Search your bookmarks',
    path: [{ click: 'role=button[name="Search options"]' }, { click: 'role=switch[name="Bookmarks in the address field"]' }],
    keys: [{ tabTo: 'role=button[name="Search options"]' }, 'Enter', { tabTo: 'role=switch[name="Bookmarks in the address field"]' }, 'Enter'],
    expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
