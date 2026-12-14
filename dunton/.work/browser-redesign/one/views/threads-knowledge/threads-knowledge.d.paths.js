// Reach paths for the Chats & Knowledge cluster, variant d. 06 owns ai.feature.threads (turning it off is in place;
// turning it on stays in Settings). The menu heading shows the row's source (API § 8).
Dunton.paths('06-threads', 'd', {
  'ai.feature.threads': [
    { id: 'rail-off', state: 'thread-in-the-project-rail', layout: 'any', primaryMoment: true, config: 'heaviest',
      doing: 'I don’t want Chats in this Project', surface: 'side-panel', entry: 'the Chats panel menu',
      path: [{ click: 'role=button[name="More for Chats"]' }, { click: 'role=menuitem[name="Turn off Chats in this Project"]' }],
      keys: ['F6', 'F6', 'F6', 'F6', { tabTo: 'role=button[name="More for Chats"]' }, 'Enter', 'Enter'],
      expect: { value: false, scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] },
    { id: 'rail-off-profile', state: 'thread-in-the-project-rail', layout: 'any', config: 'heaviest',
      doing: 'No Chats anywhere in Studio', surface: 'side-panel', entry: 'the Chats panel menu, second item',
      path: [{ click: 'role=button[name="More for Chats"]' }, { click: 'role=menuitem[name="Turn off Chats for all of Studio"]' }],
      keys: ['F6', 'F6', 'F6', 'F6', { tabTo: 'role=button[name="More for Chats"]' }, 'Enter', 'ArrowDown', 'Enter'],
      expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] },
  ],
});
