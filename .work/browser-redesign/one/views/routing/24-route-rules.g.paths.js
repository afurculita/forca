// Site policy is the supported browser-local setting. The fixture rule stays inspectable.
Dunton.paths('24-route-rules', 'g', {
  routes: [{
    id: 'saved-rule-correction', state: 'detail', layout: 'any', primaryMoment: false,
    doing: 'Change where links open after inspecting this saved site rule',
    surface: 'page', entry: 'Change rule beside the saved destination',
    path: [{ click: 'role=button[name="Change rule"]' }, { click: 'role=menuitemradio[name="Ask each time"]' }],
    keys: ['Control+L', 'Shift+F6', { tabTo: 'role=button[name="Change rule"]' }, 'Enter', 'Home', 'Enter'],
    expect: { value: 'ask', scope: 'site', site: 'figma.com' },
    undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
