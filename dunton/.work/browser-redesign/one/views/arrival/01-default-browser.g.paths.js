// The final gesture is in the core-issued system sheet. No setting changes when the offer merely opens it.
Dunton.paths('01-default-browser', 'g', {
  'browser.default': [{
    id: 'default-browser-settings', state: 'settings', layout: 'any', primaryMoment: true,
    doing: 'Make Dunton my default browser from Settings',
    surface: 'page', entry: 'Default browser settings with the current browser and link destination',
    path: [{ click: 'role=button[name="Make Dunton my default browser"]' }, { click: 'role=button[name="Use “Dunton”"]' }],
    keys: [{ tabTo: 'role=button[name="Make Dunton my default browser"]' }, 'Enter', 'Shift+Tab', 'Enter'],
    expect: { value: 'dunton', scope: 'browser' },
    undo: [{ click: 'role=button[name="Undo"]' }],
  }, {
    id: 'first-outside-link', state: 'offered', layout: 'any', primaryMoment: false,
    doing: 'Make Dunton my default browser after opening a link from another app',
    surface: 'band', entry: 'Make it in the one-time offer',
    path: [{ click: 'role=button[name="Make Dunton my default browser"]' }, { click: 'role=button[name="Use “Dunton”"]' }],
    keys: ['F6', { tabTo: 'role=button[name="Make Dunton my default browser"]' }, 'Enter', 'Shift+Tab', 'Enter'], // one F6 reaches the band (core fix 6)
    expect: { value: 'dunton', scope: 'browser' },
    undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
