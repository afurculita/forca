// Presets can change several rows; these moments start where only the named row changes.
Dunton.paths('00-first-run', 'g', {
  'ai.answers': [{
    id: 'first-answers', state: 'shape', layout: 'any', primaryMoment: true,
    doing: 'Turn on answers on my first run', surface: 'page', entry: 'Answers in the first question',
    path: [{ click: 'role=radio[name="Answers"]' }, { click: 'role=button[name="Choose layout — turn on answers"]' }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: 'role=radio[name="Off"]' }, 'ArrowDown', 'Tab', 'Enter'],
    expect: { value: true, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }],
  }],
  layout: [
    ['strip', 'Tab strip', 'vtabs', 'Vertical tabs', 'ArrowLeft'],
    ['vtabs', 'Vertical tabs', 'strip', 'Tab strip', 'ArrowRight'],
    ['sidebar', 'Sidebar only', 'vtabs', 'Vertical tabs', 'ArrowRight'],
    ['onerow', 'One row', 'strip', 'Tab strip', 'ArrowLeft'],
  ].map(([layout, from, value, to, arrow]) => ({
    id: `first-frame-${layout}`, state: 'layout', layout, primaryMoment: layout === 'strip',
    doing: 'Choose a layout', surface: 'page', entry: 'The frame question',
    path: [{ click: `role=radio[name="Layout: ${to}"]` }],
    keys: ['Control+L', 'F6', 'F6', { tabTo: `role=radio[name="Layout: ${from}"]` }, arrow],
    expect: { value, scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }],
  })),
});
