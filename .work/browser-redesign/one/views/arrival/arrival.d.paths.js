// Reach paths for the Arrival cluster, letter d (format: core/API.md § 13). Each moment changes one row at one scope;
// Undo is the frame toast's.
(() => {
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const toCard = sel => ['F6', 'F6', 'F6', { tabTo: sel }];
  Dunton.paths('00-first-run', 'd', {
    'shape.level': [{ id: 'first-paint', state: 'shape', frame: 'any', doing: 'Dunton just opened and I want my Projects to show',
      surface: 'overlay', entry: 'first-run card, How much should Dunton show?',
      path: [{ click: 'role=radio[name="Browser and Projects"]' }],
      keys: [...toCard('role=radio[name="Just a browser"]'), 'ArrowDown'], expect: { value: 'standard', scope: 'profile' }, undo }],
    'ai.answers': [{ id: 'first-paint-ai', state: 'shape-projects', frame: 'any', doing: 'I picked Projects; I also want a model to answer when I ask',
      surface: 'overlay', entry: 'first-run card, Projects and AI',
      path: [{ click: 'role=radio[name="Projects and AI"]' }],
      keys: [...toCard('role=radio[name="Browser and Projects"]'), 'ArrowDown'], expect: { value: true, scope: 'profile' }, undo }],
    frame: [{ id: 'first-run-frame', state: 'frame', frame: 'strip', doing: 'I want my tabs down the side, like in Arc',
      surface: 'overlay', entry: 'first-run card, Where should your tabs go?',
      path: [{ click: 'role=radio[name="Vertical tabs"]' }],
      keys: [...toCard('role=radio[name="Tab strip"]'), 'ArrowRight'], expect: { value: 'vtabs', scope: 'browser' }, undo }],
  });
  Dunton.paths('01-default-browser', 'd', {
    'browser.default': [{ id: 'first-outside-link', state: 'offered', frame: 'any', primaryMoment: true, doing: 'Links from Slack keep opening in Safari',
      surface: 'overlay', entry: 'the one-time card at the first link from another app',
      path: [{ click: 'role=button[name="Make it the default browser"]' }, { click: 'role=button[name="Use “Dunton”"]' }],
      keys: [...toCard('role=button[name="Make it the default browser"]'), 'Enter', 'Enter'], expect: { value: 'dunton', scope: 'browser' }, undo }],
  });
  Dunton.paths('08-shape', 'd', {
    'shape.level': [{ id: 'shape-page', state: 'settings-off', frame: 'any', doing: 'I want to see my Projects in the toolbar',
      surface: 'page', entry: 'Settings › Shape, How much Dunton shows',
      path: [{ click: 'role=radio[name="Browser and Projects"]' }],
      keys: ['F6', 'F6', 'F6', { tabTo: 'role=radio[name="Just a browser"]' }, 'ArrowDown'], expect: { value: 'standard', scope: 'profile' }, undo }],
    'ai.answers': [{ id: 'shape-answers', state: 'settings-projects', frame: 'any', doing: 'I want a model to answer when I ask',
      surface: 'page', entry: 'Settings › Shape, the third shape "Projects and AI" (the same choice as first run)',
      path: [{ click: 'role=radio[name="Projects and AI"]' }],
      keys: ['F6', 'F6', 'F6', { tabTo: 'role=radio[name="Browser and Projects"]' }, 'ArrowDown'], expect: { value: true, scope: 'profile' }, undo }],
    'ai.acts': [{ id: 'nothing-on-its-own', state: 'acts-on', frame: 'any', config: 'heaviest', doing: 'Nothing should run on its own any more',
      surface: 'page', entry: 'Settings › Shape, Agent Runs switch',
      path: [{ click: 'role=switch[name="Agent Runs"]' }],
      keys: ['F6', 'F6', 'F6', { tabTo: 'role=switch[name="Agent Runs"]' }, 'Space'], expect: { value: false, scope: 'profile' }, undo }],
  });
})();
