// Reach paths for Threads & Knowledge · a (Fable). The one row this cluster owns: ai.feature.threads (06).
// Off in place from the open Thread's sheet (the row's "Where this came from"); on only in Settings (inPlaceForbidden).
Dunton.paths('06-threads', 'a', {
  'ai.feature.threads': [
    { id: 'no-chat-here', state: 'open', layout: 'any', primaryMoment: true, config: 'heaviest', doing: 'I don’t want AI in here',
      surface: 'side-panel', entry: 'the open Thread’s row in the Project panel: Where this came from',
      path: [{ click: 'role=button[name="Where this came from: KYC vendor comparison"]' }, { click: 'role=button[name="Turn off Threads in this Project"]' }],
      keys: ['Control+I', { tabTo: 'role=button[name="Turn off Threads in this Project"]' }, 'Enter'],
      expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] },
    { id: 'no-threads-in-studio', state: 'open', layout: 'any', config: 'heaviest', doing: 'No Threads anywhere on Studio',
      surface: 'side-panel', entry: 'the same sheet, second button',
      path: [{ click: 'role=button[name="Where this came from: KYC vendor comparison"]' }, { click: 'role=button[name="Turn off Threads in Studio"]' }],
      keys: ['Control+I', { tabTo: 'role=button[name="Turn off Threads in Studio"]' }, 'Enter'],
      expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
});
