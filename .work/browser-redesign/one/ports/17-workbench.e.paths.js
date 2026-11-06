// Reach paths for 17-workbench/e (format: core/API.md § 13). The runner replays each in all four frames at 1440 and 960.
(() => { // block scope: every .paths.js shares one global scope
// The frame's Project menu: Open the Project page · (Switch Project…, not in the Sidebar: the title line is that door) ·
// Turn off AI in this Project · Turn off AI in <space> only. So the arrow count differs by frame.
// In Tab strip and Vertical tabs the Project button sits before the address (build 7): back past Site settings and the
// decision count. UX build 8: no drawer, so the moment is on the decision this view still shows; "AI in this space"
// (no owner) keeps its moment in 03-home/d's Bank review state.
const toProject = { strip: ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'], vtabs: ['Shift+Tab', 'Shift+Tab', 'Shift+Tab'] };
const projectMenuMoments = (base, downs) => ['sidebar', 'strip', 'vtabs', 'onerow'].map(layout => ({ ...base, id: layout === 'sidebar' ? base.id : `${base.id}-${layout}`, layout, primaryMoment: layout === 'sidebar',
  keys: ['F6', ...(toProject[layout] ?? [{ tabTo: 'role=button[name="Project: Onboarding redesign"]' }]), 'Enter', ...Array(downs + (layout === 'sidebar' ? 0 : 1)).fill('ArrowDown'), 'Enter'] }));
Dunton.paths('17-workbench', 'e', {
  'ai.project': projectMenuMoments({ id: 'sensitive', state: 'decide', doing: 'Keep AI out of the whole Onboarding redesign Project', config: 'heaviest',
    surface: 'frame', entry: 'the frame Project menu', path: [{ click: 'role=button[name="Project: Onboarding redesign"]' }, { click: 'role=menuitem[name="Turn off AI in this Project"]' }],
    expect: { value: 'off', scope: 'project' }, undo: [{ click: 'role=button[name="Undo"]' }] }, 1),
});
})();
