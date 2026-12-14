// Reach paths for 03-home/b (core/API.md § 13). The three rows live in the Home menu (⋯) at the board's top-right corner.
// Keys: ⇧⌘H focuses the board's heading (it also brings the board back over any page); one Tab reaches the menu.
// Menu order: New tabs show (Home, The palette over my page) · Pictures on Home (Kept on this Mac, Off) · AI in this Project.
Dunton.paths('03-home', 'b', {
  newView: [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'I pressed ⌘T to type an address and got a page',
    surface: 'overlay', entry: 'Home menu (⋯) on the board', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitemradio[name="The palette over my page"]' }],
    keys: ['Shift+Meta+H', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'palette', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'home.pictures': [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'I don’t want screenshots of my pages kept',
    surface: 'overlay', entry: 'Home menu (⋯), Pictures on Home', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitemradio[name="Off"]' }],
    keys: ['Shift+Meta+H', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'off', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.project': [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'overlay', entry: 'Home menu (⋯), AI in this Project', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['Shift+Meta+H', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
