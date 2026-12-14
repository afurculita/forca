// Reach paths for 03-home/c (core/API.md § 13). The three rows live in the Home menu (⋯) at the right end of the desk line.
// Menu order: New tabs show (Home, The palette over my page) · Pictures on Home (Kept on this Mac, Off) · AI in this Project.
Dunton.paths('03-home', 'c', {
  newView: [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'I pressed ⌘T to type an address and got a page',
    surface: 'page', entry: 'Home menu (⋯) on the desk line', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitemradio[name="The palette over my page"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'palette', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'home.pictures': [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'I don’t want screenshots of my pages kept',
    surface: 'page', entry: 'Home menu (⋯), Pictures on Home', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitemradio[name="Off"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'off', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.project': [{ id: 'home-menu', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'page', entry: 'Home menu (⋯), AI in this Project', path: [{ click: 'role=button[name="Home menu"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Home menu"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
