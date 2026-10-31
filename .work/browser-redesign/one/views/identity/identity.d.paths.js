// Reach paths for identity · d. Each moment sits in the view where the person feels the need (NOTES-opus.md § 3).
Dunton.paths('43-isolation', 'd', {
  'site.permissions': [{ id: 'mic-in-studio', state: 'permissions', frame: 'any', primaryMoment: true,
    doing: 'figma.com can’t use my microphone in Studio', surface: 'page', entry: 'the figma.com line in Studio › Site permissions',
    path: [{ click: 'role=radio[name="Allow microphone for figma.com"]' }],
    keys: [{ tabTo: 'role=radio[name="Allow microphone for figma.com"]' }, 'Enter'],
    expect: { value: 'allow', scope: 'site', site: 'figma.com' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'protect.relockOnSwitch': [{ id: 'relock-switch', state: 'protected-profile-later-gated', frame: 'any', primaryMoment: true,
    doing: 'Ask for Touch ID again whenever I switch spaces', surface: 'page', entry: 'Studio › Protection',
    path: [{ click: 'role=switch[name="Ask for Touch ID again when I switch spaces"]' }],
    keys: [{ tabTo: 'role=switch[name="Ask for Touch ID again when I switch spaces"]' }, 'Enter'],
    expect: { value: true, scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
Dunton.paths('41-profile-groups', 'd', {
  'project.defaultSpace': [{ id: 'resume-default', state: 'project-resume-needs-a-default', frame: 'any', primaryMoment: true, config: 'heaviest',
    doing: 'Monday it opened the wrong space; I want this Project to resume here', surface: 'page', entry: 'the Project head, beside each usable space',
    path: [{ click: 'role=button[name="Resume here by default: Halden onboarding · Studio"]' }],
    keys: [{ tabTo: 'role=button[name="Resume here by default: Halden onboarding · Studio"]' }, 'Enter'],
    expect: { value: 'studio-halden', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
