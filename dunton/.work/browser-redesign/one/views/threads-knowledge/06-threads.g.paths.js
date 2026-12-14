// Settings-only changes preserve the notes' enablement boundary. Reach remains pending R-g-2.
Dunton.paths('06-threads', 'g', {
  'ai.feature.threads': [{
    id: 'threads-unwanted', state: 'details', layout: 'any', primaryMoment: true, config: 'heaviest',
    doing: 'Turn off Threads', surface: 'side-panel', entry: 'Threads settings in the saved record',
    path: [{ click: 'role=button[name="Threads settings"]' }, { click: 'role=button[name="4 features"]' }, { click: 'role=switch[name="Threads"]' }],
    keys: [{ tabTo: 'role=button[name="Threads settings"]' }, 'Enter', { tabTo: 'role=button[name="4 features"]' }, 'Enter', { tabTo: 'role=switch[name="Threads"]' }, 'Space'],
    expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
  'ai.answers': [{
    id: 'answers-unwanted', state: 'details', layout: 'any', primaryMoment: false, config: 'heaviest',
    doing: 'No chat here', surface: 'side-panel', entry: 'Answers settings in the saved record',
    path: [{ click: 'role=button[name="Answers settings"]' }, { click: 'role=switch[name="Answers"]' }],
    keys: [{ tabTo: 'role=button[name="Answers settings"]' }, 'Enter', { tabTo: 'role=switch[name="Answers"]' }, 'Space'],
    expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
