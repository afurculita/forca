// Each moment changes exactly one row at its named scope. Cold find is still pending.
(() => {
  const undo = [{ click: 'role=button[name="Undo"]' }];
  const pageKeys = ['Control+L', 'F6', 'F6'];
  const moment = (id, state, target, value, scope, extra = {}) => ({
    id, state, frame: 'any', primaryMoment: true, doing: id, surface: 'page', entry: 'Shape setting in its named Profile or Project',
    path: [{ click: target }], keys: [...pageKeys, { tabTo: target }, 'Space'], expect: { value, scope }, undo, ...extra,
  });
  const paths = {
    'shape.level': [moment('show-projects', 'profile-off', 'role=radio[name="Browser and Projects — show Projects"]', 'standard', 'profile', {
      doing: 'I want Dunton to show Projects', keys: [...pageKeys, { tabTo: 'role=radio[name="Just a browser"]' }, 'ArrowRight'],
    })],
    'ai.answers': [moment('no-chat-here', 'answers-on', 'role=switch[name="Answers — turn off Threads"]', false, 'profile', { doing: 'I want to turn off Threads here', config: 'heaviest' }),
      moment('turn-on-answers', 'profile-off', 'role=switch[name="Answers — turn on answers"]', true, 'profile', { primaryMoment: false, doing: 'I want to turn on answers' })],
    'ai.acts': [moment('nothing-runs-on-its-own', 'acts-on', 'role=switch[name="Acts — nothing runs on its own"]', false, 'profile', { doing: 'I want nothing to run on its own', config: 'heaviest' }),
      moment('turn-on-acts', 'profile-off', 'role=switch[name="Acts — turn on acts"]', true, 'profile', { primaryMoment: false, doing: 'I want to turn on acts' })],
    'ai.project': [moment('keep-ai-out', 'project-ready', 'role=radio[name="AI in this Project — Off"]', 'off', 'project', {
      doing: 'Keep AI out of this Project', config: 'heaviest',
      keys: [...pageKeys, { tabTo: 'role=radio[name="AI in this Project — Same as Studio"]' }, 'ArrowRight'],
    })],
  };
  for (const [feature, label, group] of [
    ['threads', 'Threads', 'Answers'], ['lens', 'Reading help', 'Answers'], ['sweep', 'Sweep', 'Answers'], ['provider', 'Provider conversations', 'Answers'],
    ['helper', 'Project helper', 'Acts'], ['runs', 'Browser runs', 'Acts'], ['scheduled', 'Scheduled runs', 'Acts'], ['outside', 'Outside agents', 'Acts'],
  ]) {
    const disclose = `role=button[name="Show ${group} features"]`;
    const target = `role=switch[name="${label} — turn off ${label}"]`;
    // Both lists begin collapsed in this state; selecting one list never changes either master's value.
    paths[`ai.feature.${feature}`] = [moment(`turn-off-${feature}`, 'answers-on', target, false, 'profile', {
      doing: `I want to turn off ${label}`, config: 'heaviest',
      path: [{ click: disclose }, { click: target }],
      keys: [...pageKeys, { tabTo: disclose }, 'Enter', { tabTo: target }, 'Space'],
    })];
  }
  // The Project limit is a second moment for the existing Threads row, not an invented setting.
  paths['ai.feature.threads'].push(moment('threads-off-in-this-project', 'project-ready', 'role=radio[name="Threads — Off for this Project"]', false, 'project', {
    doing: 'Turn off Threads only in this Project', primaryMoment: false, config: 'heaviest',
    keys: [...pageKeys, { tabTo: 'role=radio[name="Threads — Same as Studio"]' }, 'ArrowRight'],
  }));
  Dunton.paths('08-shape', 'g', paths);
})();
