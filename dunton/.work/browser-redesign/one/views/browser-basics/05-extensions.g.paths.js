Dunton.paths('05-extensions', 'g', {
  'ext.siteAccess': [{ id: 'extension-reading-site', state: 'installed-list', layout: 'any', primaryMoment: true,
    doing: 'Stop an extension here', surface: 'page', entry: 'Extensions on this site below the Profile heading',
    path: [{ click: 'role=button[name="Extensions on this site"]' }, { click: 'role=button[name="Never on this site"]' }],
    keys: [{ tabTo: 'role=button[name="Extensions on this site"]' }, 'Enter', { tabTo: 'role=button[name="Never on this site"]' }, 'Enter'],
    expect: { value: 'never', scope: 'site', site: 'figma.com' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
});
