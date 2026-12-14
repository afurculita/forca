// Reach paths for 03-home/d (format: core/API.md § Paths). The runner replays each in all four frames at 1440 and 960.
(() => { // block scope: every .paths.js shares one global scope
// The frame's Project menu: Open Project Home · (Switch Project…, not in the Sidebar: the title line is that door) ·
// Turn off AI in this Project · Turn off AI in <space> only. So the arrow count differs by frame. (UX build 4: the
// menu's "Show less: just a browser" is gone with the level.)
// In Tab strip and Vertical tabs the Project button sits before the address (build 7): back past Site settings.
const toProject = { strip: ['Shift+Tab', 'Shift+Tab'], vtabs: ['Shift+Tab', 'Shift+Tab'] };
const projectMenuMoments = (base, downs) => ['sidebar', 'strip', 'vtabs', 'onerow'].map(layout => ({ ...base, id: layout === 'sidebar' ? base.id : `${base.id}-${layout}`, layout, primaryMoment: layout === 'sidebar',
  keys: ['F6', ...(toProject[layout] ?? [{ tabTo: 'role=button[name="Project: Onboarding redesign"]' }]), 'Enter', ...Array(downs + (layout === 'sidebar' ? 0 : 1)).fill('ArrowDown'), 'Enter'] }));
Dunton.paths('03-home', 'd', {
  newView: [{ id: 'first-tab', state: 'first-tab', layout: 'any', primaryMoment: true, doing: 'I pressed ⌘T to type an address and got a page',
    surface: 'page', entry: 'Home footer line (first three new tabs)', path: [{ click: 'role=button[name="Show the palette instead"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Show the palette instead"]' }, 'Enter'],
    expect: { value: 'palette', scope: 'browser' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'home.pictures': [{ id: 'first-snapshot', state: 'reentry', layout: 'any', primaryMoment: true, doing: 'I don’t want screenshots of my pages kept',
    surface: 'page', entry: 'the picture’s ··· menu', path: [{ click: 'role=button[name="Pictures of your pages"]' }, { click: 'role=menuitemradio[name="Off"]' }],
    keys: ['F6', 'F6', 'F6', { tabTo: 'role=button[name="Pictures of your pages"]' }, 'Enter', 'ArrowDown', 'Enter'], expect: { value: 'off', scope: 'profile' }, undo: [{ click: 'role=button[name="Undo"]' }] }],
  'ai.project': projectMenuMoments({ id: 'sensitive', state: 'reentry', doing: 'Keep AI out of the whole Onboarding redesign Project', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu', path: [{ click: 'role=button[name="Project: Onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }, 1),
  'ai.space': projectMenuMoments({ id: 'bank-work', state: 'bank', doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu, in the Bank review space', path: [{ click: 'role=button[name="Project: Onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in Bank review only"]' }],
    expect: { value: 'off', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }, 2),
});
})();
