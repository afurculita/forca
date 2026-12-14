// 02 Browser chrome · E Profile frame (Opus), ported as a frame look. Round 1: 02-frame/e-profile-frame.html.
// Synthesis §4 (02-E), the actions in this look: tint matte 4 px around the page; plate = mark + Profile + space
// (the account on hover, from the core plate); health as icons unless something is wrong (F's rule), in a space with a
// Project; a lease shown once: the matte turns to hatching and the frame's lease band keeps the one Revoke.
// The four layouts, the right-click frame menu and Profile colour off are core.
(() => {
  const svg = d => `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const GLOBE = svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/>');
  const RUNTIME = svg('<rect x="4" y="4.5" width="16" height="15" rx="3"/><path d="M7.5 12.5h2.2l1.6-3.5 2.3 7 1.6-3.5h1.3"/>');
  const OK = svg('<path d="m5.5 12.5 4 4 9-9.5"/>');
  // Two verdicts, checked separately: quiet icons while both are fine; the frame's own words appear when the Runtime is not.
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
    id: '02-e', variant: 'e', name: 'E · Profile frame (Opus)',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    decorate(win) { health(win); },
  });
})();
