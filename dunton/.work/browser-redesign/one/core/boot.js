// Boot: mount the frame and the review panel, then render the route. Runs after every script in core/manifest.js.
document.addEventListener('DOMContentLoaded', () => {
  Frame.mount(document.getElementById('dn-app'));
  ReviewPanel.mount();
  Dunton.bus.on('notice', n => console.warn(`[Dunton] ${n}`));
  for (const n of Dunton.notices) console.warn(`[Dunton] ${n}`);
  if (!location.hash) history.replaceState(null, '', '#/02-frame/core');
  Dunton.router.render();
});
