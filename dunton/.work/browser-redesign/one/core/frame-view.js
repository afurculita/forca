// 02-frame/core: the browser at rest and its frame-level states. It has no surface of its own (slot 'none', core only):
// the page shows the frame's own web page for the active tab.
// Round-1 identity looks (02-A/B/C sidebar rungs, 02-D livery, 02-E plate) arrive in wave 1 as Dunton.frameLook({...})
// from their authors; until then the frame shows the core plate and Profile colour. Core view: it may use Frame.*.
Dunton.view({
  id: '02-frame', variant: 'core', name: 'The frame', familiar: 'chrome', slot: 'none',
  states: [
    { id: 'rest', label: 'At rest' }, { id: 'overflow', label: 'Month 3: 40 tabs' }, { id: 'thread', label: 'Thread tab open' },
    { id: 'general', label: 'General space' }, { id: 'lease', label: 'Lease active', needsAI: 'acts' }, { id: 'runtime-down', label: 'Runtime unavailable' },
    { id: 'palette', label: 'Palette summoned' },
  ],
  quietState: 'rest', taskState: 'rest',
  settings: ['layout', 'layout.space', 'profile.colour', 'run.colour', 'text.size', 'site.blocking', 'site.permissions'],
  mount(ctx) {
    const apply = state => {
      const p = Dunton.router.params();
      if (state === 'general') Frame.setSpace('studio-general');
      Frame.setTabSet(state === 'overflow' ? 'month3' : ['month3', 'one'].includes(p.tabSet) ? p.tabSet : 'day1');
      if (state === 'thread') Frame.setActiveTab(t => t.kind === 'thread');
      Frame.setStatus({ leaseShown: state === 'lease', runtimeProblem: state === 'runtime-down' ? 'Runtime unavailable' : null });
      Frame.webPage();
      if (state === 'palette') Frame.summon('07-command', 'empty');
    };
    return { setState: apply, update() { apply(ctx.state); }, unmount() { Frame.setStatus({}); } };
  },
});
