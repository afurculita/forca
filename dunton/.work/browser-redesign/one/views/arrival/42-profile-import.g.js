(() => {
  Dunton.view({
    id: '42-profile-import', variant: 'g', name: 'One destination', familiar: 'chrome',
    slot: 'page', states: AstraArrival.IMPORT_STATES,
    quietState: 'source', taskState: 'selection', settings: [], keys: ['Escape'],
    shared: ['astra.arrival.js', 'astra.arrival.css'],
    mount(ctx) {
      const flow = AstraArrival.importFlow(ctx, { doneLabel: ctx.summoned ? 'Back' : 'Back to Settings', done() {
        if (ctx.summoned) ctx.close(); else ctx.openSettings({ search: 'import' });
      } });
      return { setState(state) { flow.setState(state); ctx.root.querySelector('h1')?.focus(); }, update: flow.update, onKey: flow.onKey };
    },
  });
})();
