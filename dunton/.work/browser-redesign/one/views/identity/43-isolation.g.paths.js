// Pointer and native keyboard paths, all frames. Human Cold results remain pending.
Dunton.paths('43-isolation', 'g', {
  'site.permissions': [{
    id: 'microphone-in-place', state: 'permissions', layout: 'any', primaryMoment: true,
    doing: 'Let it use the microphone', surface: 'page', entry: 'Microphone choices under the named Profile and site',
    path: [{ click: 'role=radio[name="Allow — let it use the microphone"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=radio[name="Ask — let it use the microphone"]' }, 'ArrowDown'],
    expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }, {
    id: 'call-page-site-menu', state: 'permissions', layout: 'sidebar',
    doing: 'The call page cannot use my microphone', surface: 'frame', entry: 'Site settings for figma.com',
    path: [{ click: 'role=button[name="Site settings for figma.com"]' }, { click: 'role=menuitemradio[name="Allow"]' }],
    keys: ['Control+L', { tabTo: 'role=button[name="Site settings for figma.com"]' }, 'Enter', 'ArrowDown', 'ArrowDown', 'Enter'],
    expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
  'protect.relockOnSwitch': [{
    id: 'switch-lock', state: 'relock', layout: 'any', primaryMoment: true,
    doing: 'Ask again when I switch spaces', surface: 'page', entry: 'Switch beside effective value and Profile source',
    path: [{ click: 'role=switch[name="Ask again when I switch spaces"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=switch[name="Ask again when I switch spaces"]' }, 'Space'],
    expect: { value: true, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
