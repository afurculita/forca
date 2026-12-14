// 10 · Project switcher · Opus variants (D, E, F) — shared world model, window frame, identity helpers and the
// ⌘Tab-style hold-to-switch key grammar. Loaded after the kit. All names and numbers come from kit/data.js.
(() => {
  const D = window.DN;

  // The five attention states, drawn as SVG so every theme and font renders them the same.
  const ATT = {
    quiet: { label: 'Quiet', svg: '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
    monitoring: { label: 'Monitoring', svg: '<circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 3a5 5 0 0 1 5 5H8z" fill="currentColor"/>' },
    working: { label: 'Working', svg: '<circle cx="8" cy="8" r="5" fill="currentColor"/>' },
    decision: { label: 'Decision needed', svg: '<path d="M8 3.4v6.2" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><circle cx="8" cy="12.7" r="1.35" fill="currentColor"/>' },
    result: { label: 'Result ready', svg: '<path d="M3.6 8.4l2.8 2.8 6-6.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    unknown: { label: 'Not checked: Runtime unavailable', svg: '<path d="M4.5 8h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' },
  };
  const RANK = { decision: 0, result: 1, working: 2, monitoring: 3, quiet: 4 };

  // The one record not in data.js: a Project archived on another device, for the missing/archived state.
  const ARCHIVED = { id: 'website', name: 'Studio website refresh', attention: 'quiet', why: 'Archived 3 Oct on your other Mac', last: '3 Oct', archived: '3 Oct', defaultSpace: null, counts: { sources: 18, decisions: 5, threads: 1, views: 0 } };

  // Which kit page stands in for each space's active View.
  const KIND = { 'studio-halden': 'figma-flows', 'studio-runtime': 'github-issue', 'personal-lisbon': 'idealista-listing', 'studio-general': 'gmail-inbox' };

  const ICONS = {
    back: '<path d="M15 18l-6-6 6-6"/>',
    fwd: '<path d="M9 18l6-6-6-6"/>',
    reload: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    down: '<path d="M12 4v12M6 10l6 6 6-6M5 20h14"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    windows: '<rect x="3" y="7" width="13" height="11" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-3"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v3a6 6 0 0 1-12 0zM12 17v5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    thread: '<path d="M4 5h16v11H9l-5 4z"/>',
    home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
  };
  const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const profile = id => D.profiles.find(p => p.id === id);
  const space = id => D.spaces.find(s => s.id === id);
  const project = id => D.projects.find(p => p.id === id) ?? (id === ARCHIVED.id ? ARCHIVED : undefined);
  // A Project space is a space whose `project` is this Project. Projects without one have "no space yet".
  const spaceOf = pid => D.spaces.find(s => s.project === pid);
  const views = sid => D.views[sid] ?? [];
  const projectOf = sid => { const s = space(sid); return s?.project ? project(s.project) : undefined; };
  // A General space has no Project; its label is the space name on its Profile.
  const placeName = sid => projectOf(sid)?.name ?? `${space(sid).name}`;

  const mark = (pid, size = 22) => {
    const p = profile(pid);
    return `<span class="op-mark" style="--tint:var(--${p.tint});--s:${size}px" aria-hidden="true">${p.mark}</span>`;
  };
  const cross = (from, to, size = 22) => `<span class="op-cross" aria-hidden="true">${mark(from, size)}${icon('arrow')}${mark(to, size)}</span>`;
  const att = a => `<span class="op-att" data-att="${a}" title="${ATT[a].label}"><svg viewBox="0 0 16 16" aria-hidden="true">${ATT[a].svg}</svg><span class="sr-only">${ATT[a].label}</span></span>`;
  const kbd = (...keys) => `<span class="op-keys">${keys.map(k => `<kbd class="op-kbd">${k}</kbd>`).join('')}</span>`;

  // Wrap the first case-insensitive match of q in <mark>.
  const hit = (text, q) => {
    if (!q) return esc(text);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text);
    return `${esc(text.slice(0, i))}<mark class="op-hit">${esc(text.slice(i, i + q.length))}</mark>${esc(text.slice(i + q.length))}`;
  };

  function plainPage(v) {
    const s = D.sites[v.site];
    return `<div class="op-plain"><div class="op-plain-nav">${Proto.fav(v.site)}<b>${esc(s.name)}</b></div><div class="op-plain-body"><h1>${esc(v.title)}</h1><p class="u">${esc(v.url)}</p><div class="blk"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div><div class="ln"></div></div></div>`;
  }
  function homePage(pid, sid) {
    const p = project(pid), s = space(sid), pr = profile(s.profile);
    return `<div class="op-home"><div style="display:flex;align-items:center;gap:10px">${mark(pr.id, 28)}<span>New space <b>${esc(s.name)}</b> on <b>${esc(pr.name)}</b> · ${esc(pr.account)}</span></div>
      <h1>${esc(p.name)}</h1><p>${att(p.attention)} ${esc(p.why)}</p><p class="dn-num">${p.counts.sources} sources · ${p.counts.decisions} decision${p.counts.decisions === 1 ? '' : 's'} · ${p.counts.threads} Threads</p></div>`;
  }
  function pageHTML(sid) {
    if (extraSpaces[sid]) return homePage(space(sid).project, sid);
    const k = KIND[sid];
    return k ? Sites.render(k) : plainPage(views(sid)[0]);
  }

  // Spaces created during the session (first-space flow). Kept apart from data.js.
  const extraSpaces = {};
  function createSpace(pid, profileId) {
    const id = `${profileId}-${pid}`;
    if (!space(id)) {
      D.spaces.push({ id, name: project(pid).name, profile: profileId, project: pid });
      D.views[id] = [{ site: 'claude', title: 'Project Home', url: 'dunton://project/' + pid }];
      extraSpaces[id] = true;
    }
    return id;
  }

  function tabsHTML(sid) {
    const vs = views(sid);
    return vs.map((v, i) => {
      const cls = ['op-tab', v.pinned ? 'pinned' : '', i === 0 ? 'on' : ''].join(' ');
      const thr = v.kind === 'thread' ? '<span class="thr" title="Thread">Thread</span>' : '';
      return `<div class="${cls}" title="${esc(v.title)}">${Proto.fav(v.site)}${v.pinned ? '' : `<span class="t">${esc(v.title)}</span>${thr}`}</div>`;
    }).join('');
  }
  function urlHTML(sid) {
    const v = views(sid)[0];
    const [host, ...rest] = v.url.split('/');
    return `${icon('lock')}<span class="u"><b>${esc(host)}</b>${rest.length ? '/' + esc(rest.join('/')) : ''}</span>`;
  }
  // Background Runs keep going in every Window; this is the toolbar's quiet proof of that.
  function runHTML(sid) {
    const r = D.runs.find(x => x.state === 'working');
    if (!r || space(sid)?.project === r.project) return '';
    return `<span class="op-run" title="Run keeps going in ${esc(project(r.project).name)}">${att('working')}Run · ${esc(project(r.project).name.split(' ').slice(0, 2).join(' '))} · <span class="dn-num">3 of 5</span></span>`;
  }
  function plateHTML(sid, attrs = '') {
    const s = space(sid), pr = profile(s.profile);
    return `<button class="op-plate" type="button" ${attrs} aria-label="This Window: space ${esc(s.name)} on the ${esc(pr.name)} Profile">${mark(pr.id)}<b>${esc(pr.name)}</b><span class="sp">${esc(s.name)}</span></button>`;
  }

  // A whole browser Window for one space. `traffic` false when a rail outside the window holds the lights.
  function frame(sid, { traffic = true, plateAttrs = '', notice = '' } = {}) {
    return `<div class="op-win" data-space="${sid}">
      <div class="op-strip">${traffic ? '<span class="dn-traffic" aria-hidden="true"><i></i><i></i><i></i></span>' : ''}${plateHTML(sid, plateAttrs)}
        <div class="op-tabs" role="tablist" aria-label="Views in this space">${tabsHTML(sid)}</div>
        <button class="op-newtab" type="button" aria-label="New tab">${icon('plus')}</button></div>
      <div class="op-tool"><button class="op-ib" aria-label="Back">${icon('back')}</button><button class="op-ib" aria-label="Forward">${icon('fwd')}</button><button class="op-ib" aria-label="Reload">${icon('reload')}</button>
        <div class="op-url">${urlHTML(sid)}</div>${runHTML(sid)}<button class="op-ib" aria-label="Downloads">${icon('down')}</button><button class="op-ib" aria-label="Menu">${icon('more')}</button></div>
      ${notice}
      <div class="op-page">${pageHTML(sid)}</div></div>`;
  }

  // Resolver-picked cross-Profile route, announced with its reason and an undo (page 23). Shared by D, E, F.
  function routeNotice() {
    return `<div class="op-notice" role="status">${cross('studio', 'personal', 24)}
      <p><b>This link opened in Lisbon move on Personal, not on Studio.</b> Your rule sends idealista.pt links there. You clicked it in #halden-squad on Studio.</p>
      <button class="op-btn" type="button" data-undo>${icon('undo')}<span>Undo: open it on Studio</span>${kbd('⌘Z')}</button>
      <button class="op-btn" type="button">Change the rule</button></div>`;
  }

  // What the person leaves behind, in words: the Views stay in their space; Runs keep going.
  function leaveLine(fromSid) {
    const n = views(fromSid).length;
    const r = D.runs.find(x => x.state === 'working');
    const run = r ? ` The Run “${esc(r.title)}” keeps going.` : '';
    return `<b>${esc(placeName(fromSid))}</b> keeps its <span class="dn-num">${n}</span> Views on ${esc(profile(space(fromSid).profile).name)}, exactly as they are.${run}`;
  }

  // ⌘Tab grammar for Projects. Accepts ⌥Tab and ⌃Tab (real browsers swallow ⌃Tab).
  //  tap  → previous Project, silently, no UI;  hold → open with the previous preselected;
  //  Tab / ⇧Tab while held → walk;  let go → switch;  Esc → close without switching.
  function holdSwitch({ isOpen, open, step, commit, previous }) {
    let mod = null, timer = null, shown = false;
    document.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || !(e.altKey || e.ctrlKey)) return;
      e.preventDefault();
      if (isOpen()) { step(e.shiftKey ? -1 : 1); return; }
      if (mod && timer) { clearTimeout(timer); timer = null; shown = true; open('hold'); step(e.shiftKey ? -1 : 1); return; }
      mod = e.altKey ? 'Alt' : 'Control';
      shown = false;
      timer = setTimeout(() => { timer = null; shown = true; open('hold'); }, 220);
    });
    document.addEventListener('keyup', e => {
      if (!mod || e.key !== mod) return;
      mod = null;
      if (timer) { clearTimeout(timer); timer = null; previous(); }
      else if (shown && isOpen()) commit();
      shown = false;
    });
  }

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.OP = { D, ATT, RANK, ARCHIVED, icon, esc, profile, space, project, spaceOf, views, projectOf, placeName, mark, cross, att, kbd, hit, frame, plateHTML, pageHTML, routeNotice, leaveLine, holdSwitch, createSpace, reduced };
})();
