// R-3: one ordinary page, no imported data or extensions, pointer away from chrome.
// Source-assisted reconstruction, NOT verified against native screenshots.
// Versions, per-control confidence and memory-based dimensions: CALIBRATION.md.
// Safari's Compact layout returned in 26.4; it does not exist in Safari 26.0.
// Edge's default URL and ?mode=vtabs both represent the requested fresh setup.
(() => {
  const P = {
    back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', reload: 'M19 12a7 7 0 1 1-2-5M19 4v4h-4',
    plus: 'M12 5v14M5 12h14', x: 'M7 7l10 10M17 7L7 17',
    dots: 'M12 5h.01M12 12h.01M12 19h.01', more: 'M5 12h.01M12 12h.01M19 12h.01',
    star: 'M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16l-5 3 1.2-5.6L4 9.6 9.6 9z',
    tune: 'M4 7h16M4 17h16M8 4v6M16 14v6', side: 'M4 5h16v14H4zM10 5v14',
    collapse: 'M4 5h16v14H4zM10 5v14M16 9l-3 3 3 3',
    share: 'M12 4v12M7 9l5-5 5 5M5 14v6h14v-6',
    overview: 'M8 4h12v12H8zM4 8v12h12', down: 'M7 10l5 5 5-5',
    lib: 'M5 4v16M10 4v16M15 4l4 16',
    fav: 'M9 3l2 4 4.5.5-3.3 3 .8 4.5-4-2.3-4 2.3.8-4.5-3.3-3L7 7zM17 7h4M16 12h5M15 17h6',
    profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 21v-2a7 7 0 0 1 14 0v2',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5z',
    page: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
    space: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16',
    globe: 'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M4 12h16M12 4c-5 4-5 12 0 16M12 4c5 4 5 12 0 16',
  };
  const svg = n => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${P[n]}"/></svg>`;
  const ic = (n, label, attrs = '') => `<button class="ib" aria-label="${label}" ${attrs}>${svg(n)}</button>`;
  const traffic = '<span class="dn-traffic" aria-label="Window controls"><button aria-label="Close window"></button><button aria-label="Minimize window"></button><button aria-label="Enter full screen"></button></span>';
  const title = '<span class="t" data-heft="content">Example Domain</span>';
  const favicon = `<span class="dn-fav">${svg('globe')}</span>`;
  const tab = close => `<div class="tab" role="tab" aria-selected="true">${favicon}${title}${close ? ic('x', 'Close tab') : ''}</div>`;
  const address = label => `<input aria-label="${label}" value="example.com" readonly>`;
  const nav = `<div class="bar navigation">${ic('back', 'Back', 'disabled')}${ic('fwd', 'Forward', 'disabled')}${ic('reload', 'Reload')}</div>`;
  const page = '<main data-surface="page"><div data-site><h1>Example Domain</h1><p>This domain is for use in illustrative examples in documents.</p></div></main>';
  // The ordinary page title is content, not browser-authored copy. Heft v1
  // validates content annotations against DN; no Dunton workspace is imported.
  window.DN = { calibrationPage: { title: 'Example Domain', host: 'example.com' } };
  const kind = document.body.dataset.replica;
  let html;
  if (kind === 'chrome') {
    html = `<div class="win chrome" data-surface="frame" data-layout="strip">
      <div class="bar chrome-tabs">${traffic}<div role="tablist">${tab(true)}</div>${ic('plus', 'New tab')}<span class="spacer"></span>${ic('down', 'Search tabs')}</div>
      <div class="bar toolbar">${nav}<div class="addr">${ic('tune', 'View site information')}${address('Address and search bar')}${ic('star', 'Bookmark this tab')}</div>
        <div class="bar tools">${ic('profile', 'Profile')}${ic('dots', 'Customize and control Google Chrome')}</div></div>${page}</div>`;
  } else if (kind === 'safari') {
    html = `<div class="win safari" data-surface="frame" data-layout="onerow">
      <div class="bar toolbar">${traffic}<div class="bar sidebar-controls">${ic('side', 'Show sidebar')}${ic('down', 'Show Tab Groups')}</div>
        <div class="bar navigation">${ic('back', 'Back', 'disabled')}${ic('fwd', 'Forward', 'disabled')}</div>
        <div class="safari-search"><div class="addr">${ic('page', 'Page menu')}${address('Smart Search field')}${ic('reload', 'Reload this page')}</div></div>
        <div class="bar tools">${ic('share', 'Share')}${ic('plus', 'New tab')}${ic('overview', 'Show tab overview')}</div></div>${page}</div>`;
  } else if (kind === 'arc') {
    html = `<div class="win arc" data-surface="frame" data-layout="sidebar">
      <aside class="arc-sidebar"><div class="bar arc-top">${traffic}<span class="spacer"></span>${nav}</div>
        <div class="addr">${address('Address')}${ic('tune', 'Site Control Center')}</div>
        <div class="bar arc-space">${ic('down', 'Collapse Space')}<span data-heft="content">Space 1</span></div>
        <button class="new-tab">${svg('plus')}<span>New Tab</span></button><div role="tablist">${tab(false)}</div><span class="spacer"></span>
        <div class="bar arc-footer">${ic('lib', 'Library')}${ic('space', 'Space 1')}${ic('plus', 'Create new')}</div></aside>${page}</div>`;
    window.DN.calibrationPage.space = 'Space 1';
  } else if (kind === 'edge') {
    html = `<div class="win edge" data-surface="frame" data-layout="vtabs">
      <div class="bar edge-titlebar">${traffic}${ic('profile', 'Profile')}<span class="window-title" data-heft="content">Example Domain</span></div>
      <div class="bar toolbar">${nav}<div class="addr">${ic('lock', 'View site information')}${address('Address bar')}${ic('star', 'Add this page to favorites')}</div>
        <div class="bar tools">${ic('fav', 'Favorites')}${ic('more', 'Settings and more')}<button class="ib copilot" aria-label="Copilot"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8Q4 3 9 5l4 2-4 12H5Q1 18 3 13z" fill="#30a5d9" stroke="none"/><path d="M10 5h7q6 0 4 6l-2 7q-1 3-5 1l-5-2 4-10z" fill="#8970ce" stroke="none"/><path d="M9 5h5l-4 14H5z" fill="#58cbb6" stroke="none"/></svg></button></div></div>
      <aside class="edge-sidebar"><div class="bar edge-pane-header">${ic('down', 'Tab actions menu')}<span class="spacer"></span>${ic('collapse', 'Collapse pane')}</div>
        <div role="tablist">${tab(true)}</div><button class="new-tab">${svg('plus')}<span>New tab</span></button></aside>${page}</div>`;
  } else {
    throw new Error(`Unknown calibration replica: ${kind}`);
  }
  document.body.innerHTML = html;
})();
