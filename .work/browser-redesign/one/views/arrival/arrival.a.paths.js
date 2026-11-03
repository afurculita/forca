// Reach paths for Arrival · Fable (a). Format: core/API.md § 13. The card's radios rove: the checked one is the Tab
// stop and an arrow key moves and applies. On 00 focus starts on the chosen tile, so one ArrowRight is the whole path.
const undo = [{ click: 'role=button[name="Undo"]' }];
const page = sel => ['F6', 'F6', 'F6', { tabTo: sel }];

Dunton.paths('00-first-run', 'a', {
  'ai.answers': [{ id: 'first-run-answers', state: 'answers', frame: 'any', doing: 'I want a model to answer when I ask',
    surface: 'page', entry: 'the second first-run card, Answers (ADR-0034 §12)', path: [{ click: 'role=radio[name="Answers, a model replies when you ask"]' }],
    keys: ['ArrowRight'], expect: { value: true, scope: 'profile' }, undo }],
  layout: [{ id: 'first-run', state: 'frame', frame: 'strip', doing: 'I want my tabs down the side',
    surface: 'page', entry: 'the three frame pictures', path: [{ click: 'role=radio[name="Sidebar only"]' }],
    keys: ['ArrowLeft'], expect: { value: 'sidebar', scope: 'browser' }, undo }],
});

Dunton.paths('08-shape', 'a', {
  'ai.answers': [{ id: 'settings-answers-off', state: 'profile-answers', frame: 'any', primaryMoment: true, config: 'heaviest', doing: 'Nothing should answer me in Studio',
    surface: 'page', entry: 'the Answers switch', path: [{ click: 'role=switch[name="Answers"]' }],
    keys: [...page('role=switch[name="Answers"]'), 'Enter'], expect: { value: false, scope: 'profile' }, undo }],
  'ai.acts': [{ id: 'settings-acts-off', state: 'profile-mixed', frame: 'any', primaryMoment: true, config: 'heaviest', doing: 'Nothing runs on its own in Studio',
    surface: 'page', entry: 'the Acts switch', path: [{ click: 'role=switch[name="Acts"]' }],
    keys: [...page('role=switch[name="Acts"]'), 'Enter'], expect: { value: false, scope: 'profile' }, undo }],
  'ai.project': [{ id: 'project-shape', state: 'project', frame: 'any', config: 'heaviest', doing: 'Keep AI out of the bank work',
    surface: 'page', entry: 'AI in this Project', path: [{ click: 'role=radio[name="Off"]' }],
    keys: [...page('role=radio[name="Off"]'), 'Enter'], expect: { value: 'off', scope: 'project' }, undo }],
});

Dunton.paths('01-default-browser', 'a', {
  'browser.default': [
    { id: 'first-outside-link', state: 'offered', frame: 'any', primaryMoment: true, doing: 'Links from other apps keep opening in Safari',
      surface: 'band', entry: 'the line under the chrome', path: [{ click: 'role=button[name="Make it"]' }, { click: 'role=button[name="Use “Dunton”"]' }],
      keys: { strip: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Make it"]' }, 'Enter', { tabTo: 'role=button[name="Use “Dunton”"]' }, 'Enter'], default: ['F6', 'F6', { tabTo: 'role=button[name="Make it"]' }, 'Enter', { tabTo: 'role=button[name="Use “Dunton”"]' }, 'Enter'] },
      expect: { value: 'dunton', scope: 'browser' }, undo },
    { id: 'settings-row', state: 'settings', frame: 'any', doing: 'Make Dunton my default browser',
      surface: 'page', entry: 'the Default browser row', path: [{ click: 'role=button[name="Make Dunton the default"]' }, { click: 'role=button[name="Use “Dunton”"]' }],
      keys: [...page('role=button[name="Make Dunton the default"]'), 'Enter', { tabTo: 'role=button[name="Use “Dunton”"]' }, 'Enter'],
      expect: { value: 'dunton', scope: 'browser' }, undo },
  ],
});
