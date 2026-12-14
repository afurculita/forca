// 02 Browser chrome · F One row (Opus), ported as a frame look. Round 1: 02-frame/f-one-row.html.
// The identity look only: a two-line plate ("Studio Profile" over the space) in a tinted pill, health as icons unless
// something is wrong (in a space with a Project). Tabs, address, the chrome's lower edge and the lease band stay core.
(() => {
  const svg = d => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const GLOBE = svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>');
  const RUNTIME = svg('<rect x="4" y="4.5" width="16" height="15" rx="3"/><path d="M7.5 12.5h2.2l1.6-3.5 2.3 7 1.6-3.5h1.3"/>');
  const OK = svg('<path d="m5.5 12.5 4 4 9-9.5"/>');
  function health(win) {
    if (!win.dataset.project) return; // the Runtime holds Projects: its health shows only in a space with a Project (UX build 4)
    // One row below 1180 px has no room: the icons would push the tabs out, so the frame's words (when wrong) stay alone.
    if (win.dataset.layout === 'onerow' && win.getBoundingClientRect().width < 1180) return;
    const problem = win.querySelector('.fr-health');
    const el = document.createElement('span');
    el.className = 'op-health';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', problem ? 'Browser core OK' : 'Browser core OK. Runtime OK.');
    el.title = problem ? 'Browser core OK' : 'Browser core OK · Runtime OK';
    el.innerHTML = `<span>${GLOBE}${OK}</span>${problem ? '' : `<span>${RUNTIME}${OK}</span>`}`;
    (problem ?? win.querySelector('.fr-side-head .fr-nav') ?? win.querySelector('.fr-project'))?.before(el);
  }
  Dunton.frameLook({
    id: '02-f', variant: 'f', name: 'F · Two-line plate (Opus)',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    decorate(win) {
      health(win);
    },
  });
})();
