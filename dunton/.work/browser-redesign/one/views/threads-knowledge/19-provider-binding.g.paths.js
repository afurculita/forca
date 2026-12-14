Dunton.paths('19-provider-binding', 'g', {
  'ai.feature.provider': [{
    id: 'provider-conversations-unwanted', state: 'manual', layout: 'any', primaryMoment: true, config: 'heaviest',
    doing: 'Provider conversations', surface: 'page', entry: 'Provider conversations settings in the connection record',
    path: [{ click: 'role=button[name="Provider conversations settings"]' }, { click: 'role=button[name="4 features"]' }, { click: 'role=switch[name="Provider conversations"]' }],
    keys: [{ tabTo: 'role=button[name="Provider conversations settings"]' }, 'Enter', { tabTo: 'role=button[name="4 features"]' }, 'Enter', { tabTo: 'role=switch[name="Provider conversations"]' }, 'Space'],
    expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
