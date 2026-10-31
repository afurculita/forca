// Reach paths for Identity · a (Fable). Format: core/API.md § 13. Every moment is on the Profiles page (slot page),
// so F6 × 3 lands in the page in every frame and the control is within eight Tab stops.
const idUndo = [{ click: 'role=button[name="Undo"]' }];
const idPage = ['F6', 'F6', 'F6'];

Dunton.paths('41-profile-groups', 'a', {
  'project.defaultSpace': [{
    id: 'resume-space', state: 'resume', frame: 'any', primaryMoment: true,
    doing: 'It opened the wrong space; this Project should resume in Bank review',
    surface: 'page', entry: 'the "This Project opens in" radios under the resume line',
    path: [{ click: 'role=radio[name="Bank review · Studio"]' }],
    keys: [...idPage, { tabTo: 'role=radio[name="Bank review · Studio"]' }, 'Enter'],
    expect: { value: 'studio-halden-review', scope: 'project' }, undo: idUndo,
  }],
});

Dunton.paths('43-isolation', 'a', {
  'site.permissions': [{
    id: 'sites-list', state: 'permissions', frame: 'any', primaryMoment: true,
    doing: 'Let figma.com use the microphone in Studio',
    surface: 'page', entry: 'the Microphone control on the site’s line in Sites',
    path: [{ click: 'role=button[name="Microphone for figma.com: Ask"]' }, { click: 'role=menuitemradio[name="Allow the microphone"]' }],
    keys: [...idPage, { tabTo: 'role=button[name="Microphone for figma.com: Ask"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: idUndo,
  }],
  'protect.relockOnSwitch': [{
    id: 'lock-settings', state: 'protect', frame: 'any', primaryMoment: true,
    doing: 'It keeps asking for Touch ID; ask again when I switch spaces',
    surface: 'page', entry: 'the switch on the Protect page',
    path: [{ click: 'role=switch[name="Ask for Touch ID again when I switch spaces"]' }],
    keys: [...idPage, { tabTo: 'role=switch[name="Ask for Touch ID again when I switch spaces"]' }, 'Enter'],
    expect: { value: true, scope: 'profile' }, undo: idUndo,
  }],
  'profile.colour': [{
    id: 'colour-row', state: 'scoped', frame: 'any', primaryMoment: true,
    doing: 'Why is my browser green? Turn the Profile colour off',
    surface: 'page', entry: 'the Colour row of the Profile’s page',
    path: [{ click: 'role=button[name="Profile colour on the frame: turn off"]' }],
    keys: [...idPage, { tabTo: 'role=button[name="Profile colour on the frame: turn off"]' }, 'Enter'],
    expect: { value: false, scope: 'profile' }, undo: idUndo,
  }],
  'frame.profile': [{
    id: 'frame-row', state: 'scoped', frame: 'strip', primaryMoment: true,
    doing: 'Studio should use vertical tabs',
    surface: 'page', entry: 'the Browser frame row of the Profile’s page',
    path: [{ click: 'role=button[name="Browser frame for Studio: change"]' }, { click: 'role=menuitemradio[name="Vertical tabs for Studio"]' }],
    keys: [...idPage, { tabTo: 'role=button[name="Browser frame for Studio: change"]' }, 'Enter', 'ArrowDown', 'Enter'],
    expect: { value: 'vtabs', scope: 'profile' }, undo: idUndo,
  }],
});
