// Reach paths for 17-workbench/e (format: core/API.md § 13). The runner replays each in all four frames at 1440 and 960.
(() => { // block scope: every .paths.js shares one global scope
// The frame's Project menu: Open Project Home · (Switch Project…, not in the Sidebar: the title line is that door) ·
// Turn off AI in this Project · Turn off AI in <space> only. So the arrow count differs by frame.
// In Tab strip and Vertical tabs the Project button sits before the address (build 7): back past Site settings and the
// decision count.
const toProject = { strip: ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'], vtabs: ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'] };
const projectMenuMoments = (base, downs) => ['sidebar', 'strip', 'vtabs', 'onerow'].map(layout => ({ ...base, id: layout === 'sidebar' ? base.id : `${base.id}-${layout}`, layout, primaryMoment: layout === 'sidebar',
  keys: ['F6', ...(toProject[layout] ?? [{ tabTo: 'role=button[name="Project: Onboarding redesign"]' }]), 'Enter', ...Array(downs + (layout === 'sidebar' ? 0 : 1)).fill('ArrowDown'), 'Enter'] }));
Dunton.paths('17-workbench', 'e', {
  'ai.project': projectMenuMoments({ id: 'sensitive', state: 'open', doing: 'Keep AI out of the whole Onboarding redesign Project', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu', path: [{ click: 'role=button[name="Project: Onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }, 1),
  'ai.space': projectMenuMoments({ id: 'bank-work', state: 'bank', doing: 'Keep AI out of the bank work', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu, in the Bank review space', path: [{ click: 'role=button[name="Project: Onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in Bank review only"]' }],
    expect: { value: 'off', scope: 'space' }, undo: [{ click: 'role=button[name="Undo"]' }] }, 2),
});
})();
