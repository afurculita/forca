// Presets can change several rows; these moments start where only the named row changes.
Dunton.paths('00-first-run', 'g', {
  'shape.level': [{
    id: 'first-shape', state: 'shape', frame: 'any', primaryMoment: true,
    doing: 'Show Projects in this Profile', surface: 'page', entry: 'The first Shape question',
    path: [{ click: 'role=radio[name="Browser and Projects"]' }, { click: 'role=button[name="Choose frame — show Projects"]' }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: 'role=radio[name="Just a browser"]' }, 'ArrowDown', 'Tab', 'Enter'],
    expect: { value: 'standard', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
  'ai.answers': [{
    id: 'first-answers', state: 'shape-projects', frame: 'any', primaryMoment: true,
    doing: 'Turn on answers while choosing my first Shape', surface: 'page', entry: 'Projects and AI in the first Shape question',
    path: [{ click: 'role=radio[name="Projects and AI"]' }, { click: 'role=button[name="Choose frame — turn on answers"]' }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: 'role=radio[name="Browser and Projects"]' }, 'ArrowDown', 'Tab', 'Enter'],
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
