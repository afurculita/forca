// Reach paths for 12-create-profile · g. The row lives where the asking happens: under the three choices.
Dunton.paths('12-create-profile', 'g', {
  'signin.offer': [{
    id: 'stop-asking', state: 'offered', layout: 'any', primaryMoment: true,
    doing: 'Stop asking me which Profile to use every time I sign in',
    surface: 'overlay', entry: 'the switch under the three choices',
    path: [{ click: 'role=switch[name="Ask which Profile to use when I sign in"]' }],
    keys: [{ tabTo: 'role=switch[name="Ask which Profile to use when I sign in"]' }, 'Enter'],
    expect: { value: false, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
});
