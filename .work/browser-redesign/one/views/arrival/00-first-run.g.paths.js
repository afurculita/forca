// Presets can change several rows; these moments start where only the named row changes.
Dunton.paths('00-first-run', 'g', {
  'ai.answers': [{
    id: 'first-answers', state: 'shape', frame: 'any', primaryMoment: true,
    doing: 'Turn on answers on my first run', surface: 'page', entry: 'Answers in the first question',
    path: [{ click: 'role=radio[name="Answers"]' }, { click: 'role=button[name="Choose frame — turn on answers"]' }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: 'role=radio[name="Off"]' }, 'ArrowDown', 'Tab', 'Enter'],
    expect: { value: true, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
  frame: [
    ['strip', 'Tab strip', 'vtabs', 'Vertical tabs', 'ArrowLeft'],
    ['vtabs', 'Vertical tabs', 'strip', 'Tab strip', 'ArrowRight'],
    ['sidebar', 'Sidebar only', 'vtabs', 'Vertical tabs', 'ArrowRight'],
    ['onerow', 'One row', 'strip', 'Tab strip', 'ArrowLeft'],
  ].map(([frame, from, value, to, arrow]) => ({
    id: `first-frame-${frame}`, state: 'frame', frame, primaryMoment: frame === 'strip',
    doing: 'Choose a browser frame', surface: 'page', entry: 'The frame question',
    path: [{ click: `role=radio[name="Browser frame: ${to}"]` }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: `role=radio[name="Browser frame: ${from}"]` }, arrow],
    expect: { value, scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }],
  })),
});
