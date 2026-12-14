// Builds one calibration replica from <body data-replica="…"> using the sample world's six Halden tabs, so Dunton and
// the replicas are measured on the same titles. Versions and pixel measures (default layouts at 1440 × 900, from the
// synthesis §2a spec and the versions' known defaults; not yet checked against fresh screenshots, see core/REQUESTS.md R-3):
//  chrome  · Chrome 141, macOS: tab strip 41 px + toolbar 46 px; close on every tab; star, extensions, avatar, menu.
//  safari  · Safari 26 compact tabs: one 52 px row; the active tab is the address field.
//  arc     · Arc 1.70: 260 px sidebar (19 % of the window with its 8 px page inset), six favourites, space name.
//  edge    · Edge 141 vertical tabs only (?mode=vtabs): toolbar 46 px + 240 px tab pane.
//  edge    · Edge 141 everything on (default): + favourites bar 30 px, sidebar app strip 48 px, Copilot, workspaces.
(() => {
  const P = { back: 'M15 5l-7 7 7 7', fwd: 'M9 5l7 7-7 7', reload: 'M19 12a7 7 0 1 1-2-5M19 4v4h-4', plus: 'M12 5v14M5 12h14', x: 'M7 7l10 10M17 7L7 17', dots: 'M12 5h.01M12 12h.01M12 19h.01',
    star: 'M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16l-5 3 1.2-5.6L4 9.6 9.6 9z', puzzle: 'M8 4h4v3a2 2 0 1 0 4 0V4h4v4h-3a2 2 0 1 0 0 4h3v8H4V8h4z', tune: 'M4 7h16M4 17h16M8 4v6M16 14v6',
    side: 'M4 5h16v14H4zM10 5v14', share: 'M12 4v12M7 9l5-5 5 5M5 14v6h14v-6', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', down: 'M7 10l5 5 5-5', lib: 'M5 4v16M10 4v16M15 4l4 16',
    coll: 'M5 5h14v14H5zM9 9h6', fav: 'M12 4l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 16l-5 3 1.2-5.6L4 9.6 9.6 9zM18 3v4M16 5h4', split: 'M4 5h16v14H4zM12 5v14', space: 'M4 8h16M4 16h16' };
  const ic = (n, label) => `<button class="ib" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="${P[n]}"/></svg></button>`;
  const tabs = window.DN.views['studio-halden'];
  const fav = v => `<span class="dn-fav" style="background:${DN.sites[v.site].color}">${DN.sites[v.site].letter}</span>`;
  const title = v => `<span class="t" data-heft="content">${v.title}</span>`;
  const page = '<main data-surface="page"><div data-site><h1>Spawning · Tokio tutorial</h1><p>Each task is a light-weight unit of work scheduled by the runtime.</p></div></main>';
  const url = 'figma.com/design/k2Pq/Onboarding-v3';
  const kind = document.body.dataset.replica, mode = new URLSearchParams(location.search).get('mode');
  let html = '';
  if (kind === 'chrome') {
    html = `<div class="win" data-surface="frame" data-layout="strip" style="grid-template-rows:41px 46px 1fr">
      <div class="bar" style="background:#dfe3e7;padding:6px 8px 0 4px;align-items:end"><span class="dn-traffic" aria-hidden="true" style="align-self:center"><i></i><i></i><i></i></span>
        <div class="bar" role="tablist" style="flex:1;align-items:end">${tabs.map((v, i) => `<div role="tab" class="tab" style="flex:1;max-width:240px;height:34px;border-radius:8px 8px 0 0;${i ? '' : 'background:#fff'}">${fav(v)}${title(v)}${ic('x', 'Close')}</div>`).join('')}</div>
        ${ic('plus', 'New tab')}${ic('down', 'Search tabs')}</div>
      <div class="bar" style="background:#fff;padding:0 8px;border-bottom:1px solid #e3e3e3">${ic('back', 'Back')}${ic('fwd', 'Forward')}${ic('reload', 'Reload')}
        <div class="addr" style="flex:1;background:#eef1f4;margin:0 6px">${ic('tune', 'View site information')}<input aria-label="Address and search bar" value="${url}">${ic('star', 'Bookmark this tab')}</div>
        <span class="bar">${ic('puzzle', 'Extensions')}<button class="ib" aria-label="Profile" style="background:#c2e7ff;border-radius:50%;width:24px;height:24px;font-size:11px">IR</button>${ic('dots', 'Customize and control')}</span></div>
      ${page}</div>`;
  } else if (kind === 'safari') {
    html = `<div class="win" data-surface="frame" data-layout="onerow" style="grid-template-rows:52px 1fr">
      <div class="bar" style="background:#f6f6f6;padding:0 10px;border-bottom:1px solid #ddd"><span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span>${ic('side', 'Show sidebar')}${ic('back', 'Back')}${ic('fwd', 'Forward')}
        <div class="bar" role="tablist" style="flex:1;gap:6px;margin:0 8px">${tabs.map((v, i) => (i === 0 ? `<div role="tab" class="addr" style="flex:3;background:#fff;border:1px solid #d6d6d6;border-radius:8px">${fav(v)}<input aria-label="Smart Search field" value="${url}"></div>` : `<div role="tab" class="tab" style="flex:1;height:32px;border-radius:8px;background:#ececec">${fav(v)}${title(v)}</div>`)).join('')}</div>
        ${ic('share', 'Share')}${ic('plus', 'New tab')}${ic('grid', 'Show tab overview')}</div>
      ${page}</div>`;
  } else if (kind === 'arc') {
    html = `<div class="win" data-surface="frame" data-layout="sidebar" style="grid-template-columns:260px 1fr;background:#e9e3f1">
      <div class="bar" style="flex-direction:column;align-items:stretch;gap:8px;padding:12px 10px">
        <div class="bar"><span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span><span style="flex:1"></span>${ic('side', 'Toggle sidebar')}${ic('back', 'Back')}${ic('fwd', 'Forward')}${ic('reload', 'Reload')}</div>
        <div class="addr" style="background:rgb(255 255 255 / .55);border-radius:10px"><input aria-label="Address" value="${url}"></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">${tabs.slice(0, 6).map(v => `<button aria-label="${DN.sites[v.site].name}" style="height:44px;border-radius:10px;background:rgb(255 255 255 / .45);display:grid;place-items:center">${fav(v)}</button>`).join('')}</div>
        <div style="padding:6px 8px 0;font-weight:600">Studio</div>
        <div role="tablist" class="bar" style="flex-direction:column;align-items:stretch;gap:2px">${tabs.map((v, i) => `<div role="tab" class="tab" style="height:34px;border-radius:8px;${i ? '' : 'background:rgb(255 255 255 / .7)'}">${fav(v)}${title(v)}</div>`).join('')}</div>
        <button class="tab" style="height:34px;color:#555">+ New Tab</button><span style="flex:1"></span>
        <div class="bar" style="justify-content:space-between">${ic('lib', 'Library')}<span class="bar">${ic('space', 'Studio')}${ic('space', 'Personal')}${ic('space', 'Halden')}</span>${ic('plus', 'New space')}</div></div>
      <main data-surface="page" style="margin:8px 8px 8px 0;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgb(0 0 0 / .12)"><div data-site><h1>Spawning · Tokio tutorial</h1><p>Each task is a light-weight unit of work scheduled by the runtime.</p></div></main></div>`;
  } else {
    const all = mode !== 'vtabs';
    html = `<div class="win" data-surface="frame" data-layout="vtabs" style="grid-template-rows:46px ${all ? '30px ' : ''}1fr;grid-template-columns:240px 1fr ${all ? '48px' : ''}">
      <div class="bar" style="grid-column:1/-1;background:#f7f7f7;padding:0 8px;border-bottom:1px solid #e5e5e5"><span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span>${ic('side', 'Tab actions menu')}${all ? ic('space', 'Workspaces') : ''}${ic('back', 'Back')}${ic('fwd', 'Forward')}${ic('reload', 'Refresh')}
        <div class="addr" style="flex:1;background:#fff;border:1px solid #e1e1e1;margin:0 6px">${ic('tune', 'View site information')}<input aria-label="Address bar" value="${url}">${all ? ic('star', 'Add this page to favourites') : ''}</div>
        ${all ? `${ic('split', 'Split screen')}${ic('fav', 'Favourites')}${ic('coll', 'Collections')}` : ''}${ic('puzzle', 'Extensions')}<button class="ib" aria-label="Profile" style="background:#d8e6fb;border-radius:50%;width:24px;height:24px;font-size:11px">IR</button>${ic('dots', 'Settings and more')}
        ${all ? '<button class="ib" aria-label="Copilot"><svg viewBox="0 0 24 24"><circle cx="9" cy="9" r="5" fill="#2a8af6" stroke="none"/><circle cx="15" cy="15" r="5" fill="#e83e8c" stroke="none"/><circle cx="15" cy="9" r="3" fill="#2fbf71" stroke="none"/></svg></button>' : ''}</div>
      ${all ? `<div class="bar" style="grid-column:1/-1;background:#fbfbfb;padding:0 10px;border-bottom:1px solid #eee;gap:14px">${['Figma', 'Linear', 'Persona', 'Onfido', 'Drive', 'Gmail', 'Calendar', 'Slack'].map((n, i) => `<a href="#" class="tab" style="height:24px;color:#333;text-decoration:none"><span class="dn-fav" style="background:${Object.values(DN.sites)[i].color}">${n[0]}</span>${n}</a>`).join('')}</div>` : ''}
      <div class="bar" style="flex-direction:column;align-items:stretch;gap:2px;padding:8px;background:#f3f3f3;border-right:1px solid #e5e5e5">
        <div role="tablist" class="bar" style="flex-direction:column;align-items:stretch;gap:2px">${tabs.map((v, i) => `<div role="tab" class="tab" style="height:34px;border-radius:6px;${i ? '' : 'background:#fff'}">${fav(v)}${title(v)}${i ? '' : ic('x', 'Close tab')}</div>`).join('')}</div>
        <button class="tab" style="height:34px;color:#555">+ New tab</button></div>
      ${page}
      ${all ? `<div class="bar" style="flex-direction:column;gap:8px;padding:10px 0;background:#f7f7f7;border-left:1px solid #e5e5e5">${['search', 'tools', 'games', 'office', 'outlook', 'drop'].map((n, i) => `<button class="ib" aria-label="${n}" style="background:${['#2a8af6', '#7b61ff', '#2fbf71', '#e8590c', '#0a66c2', '#5c6bc0'][i]};border-radius:8px;width:30px;height:30px"></button>`).join('')}${ic('plus', 'Customize')}</div>` : ''}</div>`;
  }
  document.body.innerHTML = html;
})();
