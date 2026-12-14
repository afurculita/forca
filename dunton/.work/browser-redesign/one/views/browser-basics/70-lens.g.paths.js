// Reading view (UX build 8): colours sit in the Aa panel's Look; the offer has site › space › Profile levels.
(() => {
const undo = [{ click: 'role=button[name="Undo"]' }];
Dunton.paths('70-lens', 'g', {
  'reading.appearance': [{ id: 'bright-article', state: 'rendered', layout: 'any', primaryMoment: true,
    doing: 'Reading text is too bright', surface: 'page', entry: 'Aa (Reading view settings) at the right of the Reading view bar › Look',
    path: [{ click: 'role=button[name="Reading view settings"]' }, { click: 'role=radio[name="Sepia"]' }],
    keys: [{ tabTo: 'role=button[name="Reading view settings"]' }, 'Enter', { tabTo: 'role=radio[name="Light"]' }, 'ArrowRight'],
    expect: { value: 'sepia', scope: 'profile' }, undo,
  }],
  'reading.offer': [
    { id: 'offer', state: 'offer', layout: 'any', primaryMoment: true, doing: 'Reading view keeps offering itself on this site',
      surface: 'page', entry: 'the Reading view offer under the address: Not on this site',
      path: [{ click: 'role=button[name="Not on this site"]' }], keys: [{ tabTo: 'role=button[name="Not on this site"]' }, 'Enter'],
      expect: { value: 'never', scope: 'site', site: 'en.wikipedia.org' }, undo },
    { id: 'panel', state: 'settings', layout: 'any', doing: 'Always read this site in Reading view',
      surface: 'page', entry: 'Aa (Reading view settings) › This site',
      path: [{ click: 'role=radio[name="Always"]' }], keys: [{ tabTo: 'role=radio[name="Follow this space"]' }, 'ArrowRight', 'ArrowRight'],
      expect: { value: 'always', scope: 'site', site: 'en.wikipedia.org' }, undo },
    { id: 'site-menu', state: 'rendered', layout: 'sidebar', doing: 'Stop offering Reading view on this site',
      surface: 'frame', entry: 'site settings button › Helpers on this site',
      path: [{ click: 'role=button[name="Site settings for en.wikipedia.org"]' }, { click: 'role=menuitemcheckbox[name="Reading view"]' }],
      keys: ['Control+L', { tabTo: 'role=button[name="Site settings for en.wikipedia.org"]' }, 'Enter', 'End', 'Enter'],
      expect: { value: 'never', scope: 'site', site: 'en.wikipedia.org' }, undo },
  ],
});
})();
