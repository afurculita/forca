// Browser basics · D "Scope line" (Opus). Views 04, 05, 60, 61, 62, 63, 70 in one module. Design: views/browser-basics/NOTES-opus.md.
// One mechanism: every surface that shows, stores or grants Profile data opens with one sentence that says whose data it is
// and who shares it ("Studio's history · All spaces ▾ — Shared by its 4 spaces. Personal and Halden keep their own.").
// The words in it are the controls (Profile, space filter, folder). Rows carry no Profile or Project badge; where they came
// from shows as a group heading. Moving anything into a Project is one verb, "Keep in ‹Project›", always in the row menu,
// always confirmed by the toast. Build departures from the notes: the reading view is Reading view (founder, 2026-11-04; "Reader mode" until then); history groups
// by space inside each day (notes risk 2: single-row runs made a heading per row); 05's install/reject and 61's deletion are
// dialogs (modal), 63's first-use line and the two-line explanation are card lines; "!as" names a Sign-in (founder).
(() => {
  const K = DuntonKit;
  const { esc, icon, mark, kbd } = K;
  const V = { browse: '04-browsing', ext: '05-extensions', hist: '60-history', dl: '61-downloads', lib: '62-library', bang: '63-bangs', lens: '70-lens' };
  const C = s => `<span data-heft="content">${esc(s)}</span>`;
  const meta = (html, cls = '') => `<span class="bb-meta ${cls}" data-text="meta">${html}</span>`;
  const withSource = (text, source) => (source ? `${text} · ${source}` : text); // a value at its default has no caption
  const later = fn => requestAnimationFrame(() => requestAnimationFrame(fn));
  const short = p => K.short(p);
  const sp = (ctx, id) => ctx.data.spaces.find(s => s.id === id);
  const pr = (ctx, id) => ctx.data.profiles.find(p => p.id === id);
  const pj = (ctx, id) => ctx.data.projects.find(p => p.id === id);
  const spacesOf = (ctx, pid) => ctx.data.spaces.filter(s => s.profile === pid);
  const inProject = ctx => !!ctx.project; // Project actions show only in a space that has a Project (UX build 4)
  const hostOf = url => (url ?? '').replace(/^[a-z]+:\/\//, '').split('/')[0];
  const fav = site => (site ? K.fav(site) : '<span class="bb-fav-none" aria-hidden="true"></span>');
  const listAnd = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const projectSpace = (ctx, projectId, profileId) => {
    const own = ctx.data.spaces.find(s => s.profile === profileId && s.project === projectId);
    if (own) return own;
    const d = sp(ctx, pj(ctx, projectId)?.defaultSpace);
    return d?.profile === profileId ? d : null;
  };

  // The scene of a state: its space and (outside the page slot) the tab the frame shows. Measure keeps the last state's
  // space, so every state sets its own. A page state that moved space routes again so its tab lives in that space.
  function scene(ctx, spaceId, site) {
    let moved = false;
    if (ctx.shell.spaces.current() !== spaceId) { ctx.shell.spaces.activate(spaceId); moved = true; }
    if (site) { const t = ctx.shell.tabs.list().find(x => x.site === site); if (t && ctx.shell.tabs.activeId() !== t.id) ctx.shell.tabs.select(t.id); }
    return moved;
  }
  const siteTab = (ctx, site) => ctx.shell.tabs.list().find(x => x.site === site);
  // A box in the overlay slot, placed against a chrome element, in window coordinates.
  function place(ctx, box, el, { align = 'left', width } = {}) {
    if (!box) return;
    const w = ctx.windowSize, root = ctx.root.getBoundingClientRect(), scale = root.width ? root.width / w.width : 1;
    // el: a chrome element (our hook button), or a rect already in window coordinates (shell.anchor returns one)
    const r = el?.getBoundingClientRect?.();
    const wr = !r && el && 'width' in el ? { left: el.left ?? el.x, top: el.top ?? el.y, right: (el.left ?? el.x) + el.width, bottom: (el.top ?? el.y) + el.height } : null;
    const a = r ? { left: (r.left - root.left) / scale, top: (r.top - root.top) / scale, right: (r.right - root.left) / scale, bottom: (r.bottom - root.top) / scale } : wr ?? { left: 16, top: 80, right: 16, bottom: 80 };
    const bw = Math.min(width ?? box.offsetWidth ?? 360, w.width - 24);
    const side = ctx.layout === 'sidebar' && a.right < w.width * 0.35; // the address lives in the sidebar: open to its right
    let left = side ? a.right + 8 : align === 'right' ? a.right - bw : a.left;
    let top = side ? a.top : a.bottom + 6;
    left = Math.max(12, Math.min(left, w.width - bw - 12));
    Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${bw}px`, maxHeight: `${Math.max(160, w.height - top - 16)}px` });
  }

  // ── the scope line ──
  // whose ("Studio's history"), a filter word, then who shares it. The Profile word switches Profile, always in that
  // Profile's own window: another Profile's data never shows under this frame.
  function scopeLine(ctx, what, { word = '', rest, h = 'h1', region = true } = {}) {
    const p = ctx.profile, n = spacesOf(ctx, p.id).length;
    const others = ctx.data.profiles.filter(x => x.id !== p.id).map(x => C(short(x)));
    const sentence = rest ?? `${n > 1 ? `Shared by its ${n} spaces. ` : ''}${listAnd(others)} keep their own.`;
    return `<div class="bb-scope"${region ? ' data-f6-region' : ''}><${h} class="bb-lead" tabindex="-1">${mark(p, 18)}<button type="button" class="bb-word" data-act="profile" aria-haspopup="menu" aria-label="${esc(short(p))}: show another Profile's ${esc(what)}">${C(short(p))}’s</button> ${esc(what)}${word ? ` <span class="bb-dot" aria-hidden="true">·</span> ${word}` : ''}</${h}>
      <p class="bb-rest">${sentence}</p></div>`;
  }
  function profileMenu(ctx, at, what, { unavailable = null, after } = {}) {
    const items = [{ heading: `Each Profile keeps its own ${what}. There is no combined list.` },
      ...ctx.data.profiles.filter(x => x.id !== ctx.profile.id).map(x => ({ label: `${short(x)}’s ${what}`, note: x.id === unavailable ? 'Not available right now' : `Opens a ${short(x)} window`, act: 'p', id: x.id }))];
    ctx.openMenu(items, { at, label: 'Profiles', onPick(it) {
      if (it.id === unavailable) return ctx.toast(`${short(pr(ctx, it.id))} isn’t available right now, so its ${what} can’t be shown.`);
      const s = spacesOf(ctx, it.id).find(x => !x.project) ?? spacesOf(ctx, it.id)[0];
      ctx.shell.spaces.activate(s.id); after?.();
    } });
  }
  const keepReceipt = (ctx, project, tail) => `Kept in ${project.name}. ${ctx.ai.on('threads') ? 'This Project and its Threads can use it now. ' : 'This Project can see it now. '}${tail}`;
  function keepMenu(ctx, at, { title, onKeep }) {
    const ps = ctx.data.projects.filter(p => !p.archived);
    ctx.openMenu([{ heading: 'Nothing goes into a Project unless you keep it.' }, ...ps.map(p => ({ label: `Keep in ${p.name}`, id: p.id }))],
      { at, label: `Keep ${title} in a Project`, onPick: it => onKeep(pj(ctx, it.id)) });
  }

  // ══ 60 History (and 04's History state) ══
  // Rows with no space carry no Profile in the fixtures yet (REQUESTS R-basics-d-1); until then they are placed here.
  const histProfile = (ctx, r) => r.profile; // every history row names its Profile (kit fixture, R-browser-basics-d-1)
  const H = { kept: new Set(), removed: new Set() };
  function histRows(ctx, m) {
    const q = (m.q ?? '').trim().toLowerCase();
    return ctx.data.history.filter(r => histProfile(ctx, r) === ctx.profile.id && !H.removed.has(r.id)).filter(r => {
      if (m.filter === 'none') { if (r.space && sp(ctx, r.space)?.project) return false; }
      else if (m.filter?.startsWith('project:')) { if (sp(ctx, r.space)?.project !== m.filter.slice(8)) return false; }
      else if (m.filter && m.filter !== 'all' && r.space !== m.filter) return false;
      return !q || r.title.toLowerCase().includes(q) || r.url.toLowerCase().includes(q) || (q === 'glance' && r.kind === 'glance');
    });
  }
  const whereKey = r => r.space ?? (r.kind === 'glance' ? 'glance' : 'none');
  function whereLabel(ctx, key) {
    if (key === 'glance') return 'Glance';
    if (key === 'none') return 'No space recorded';
    const s = sp(ctx, key);
    return `${C(s.name)}${!s.project && inProject(ctx) ? ' · no Project' : ''}`;
  }
  function histFilterWord(ctx, m) {
    const f = m.filter ?? 'all';
    const label = f === 'all' ? 'All spaces' : f === 'none' ? 'Not in a Project' : f.startsWith('project:') ? `For ${esc(pj(ctx, f.slice(8)).name)}` : `Opened in ${C(sp(ctx, f).name)}`;
    return `<button type="button" class="bb-word" data-act="filter" aria-haspopup="menu" aria-label="Show history from: ${esc(f === 'all' ? 'all spaces' : f === 'none' ? 'not in a Project' : f.startsWith('project:') ? pj(ctx, f.slice(8)).name : sp(ctx, f).name)}">${label}${icon('chevron', 14)}</button>`;
  }
  function histRest(ctx, m) {
    const f = m.filter ?? 'all', p = ctx.profile;
    if (f.startsWith('project:')) {
      const proj = pj(ctx, f.slice(8));
      const away = ctx.data.spaces.filter(s => s.project === proj.id && s.profile !== p.id);
      return `Only ${C(short(p))}’s spaces for this Project.${away.map(s => ` It also has a space in ${C(short(pr(ctx, s.profile)))} (${C(s.name)}); that history stays in that Profile. <button type="button" class="dk-link" data-act="open-profile" data-profile="${esc(s.profile)}">Open a ${esc(short(pr(ctx, s.profile)))} window</button>`).join('')}`;
    }
    if (f !== 'all') return `This shows where you opened each page. ${C(short(p))}’s other spaces share this one history.`;
    return null;
  }
  function histList(ctx, m) {
    const rows = histRows(ctx, m);
    if (!rows.length) return `<p class="bb-empty">${m.q ? `Nothing in ${esc(short(ctx.profile))}’s history matches “${esc(m.q)}”.` : 'No history here yet.'}</p>`;
    const days = [];
    for (const r of rows) { let d = days.find(x => x.day === r.day); if (!d) days.push(d = { day: r.day, groups: [] }); let g = d.groups.find(x => x.key === whereKey(r)); if (!g) d.groups.push(g = { key: whereKey(r), rows: [] }); g.rows.push(r); }
    const one = m.filter && m.filter !== 'all' && !m.filter.startsWith('project:') && m.filter !== 'none';
    return days.map(d => `<section class="bb-day"><h2>${C(d.day)}</h2>${d.groups.map(g => `${one ? '' : `<h3>${whereLabel(ctx, g.key)}</h3>`}<ul class="bb-rows">${g.rows.map(r => histRow(ctx, r)).join('')}</ul>`).join('')}</section>`).join('');
  }
  function histRow(ctx, r) {
    const kept = r.kind === 'kept' || H.kept.has(r.id);
    const proj = pj(ctx, sp(ctx, r.space)?.project);
    return `<li class="bb-li"><button type="button" class="bb-row" data-open="${esc(r.id)}"><span class="bb-time" data-text="meta" data-heft="content">${esc(r.at)}</span>${fav(r.site)}<span class="bb-title" data-heft="content">${esc(r.title)}</span><span class="bb-host" data-text="meta">${r.kind === 'glance' ? 'Glance · ' : ''}${C(hostOf(r.url))}</span></button>${kept && proj ? meta(`Kept in ${C(proj.name)}`, 'bb-kept') : ''}<button type="button" class="dk-iconbtn bb-more" data-more="${esc(r.id)}" aria-label="More for ${esc(r.title)}" aria-haspopup="menu">${icon('more')}</button></li>`;
  }
  // Keep history for (a lasting setting) sits under the heading's note, before the one-time range and away from Cancel (fix round 2).
  function clearSection(ctx, m) {
    const ex = ctx.settings.explain('history.keep');
    const others = ctx.data.profiles.filter(x => x.id !== ctx.profile.id).map(x => C(short(x)));
    return `<section class="bb-clear" aria-label="Clear history" data-f6-region><h2 tabindex="-1">Clear ${C(short(ctx.profile))}’s history</h2>
      <p>${listAnd(others)} aren’t touched. Pages you kept in a Project stay there.</p>
      <p class="bb-keepfor"><button type="button" class="dk-btn" data-act="keep-for" data-setting="history.keep" aria-haspopup="menu" aria-label="Keep history for">Keep history for: ${esc(ex.label)} ${icon('chevron', 14)}</button>${meta(esc(ex.source))}</p>
      <div class="bb-seg" role="radiogroup" aria-label="Clear" data-choice-set>${[['hour', 'Last hour'], ['today', 'Today'], ['all', 'Everything']].map(([v, l]) => `<label><input type="radio" name="bb-clear-range" value="${v}"${(m.range ?? 'hour') === v ? ' checked' : ''}> ${l}</label>`).join('')}</div>
      <p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="clear-cancel">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="clear-go">Clear history</button></p></section>`;
  }
  function historyPage(ctx, m) {
    if (m.unavailable) {
      return `<div class="bb-page"><div class="bb-col">${scopeLine(ctx, 'history', { rest: '' })}<p class="bb-problem" role="status">${C(short(ctx.profile))} isn’t available right now, so its history can’t be shown. It comes back when the Profile does. No other Profile fills in.</p></div></div>`;
    }
    return `<div class="bb-page"><div class="bb-col">
      <div class="bb-headrow">${m.plain ? '<h1 class="bb-title-word" tabindex="-1">History</h1>' : '<span class="bb-title-word">History</span>'}<input type="search" class="bb-search" aria-label="Search history" placeholder="Search history" value="${esc(m.q ?? '')}"></div>
      ${scopeLine(ctx, 'history', { word: histFilterWord(ctx, m), rest: histRest(ctx, m) ?? undefined, region: !m.clearing, h: m.plain ? 'h2' : 'h1' })}
      ${m.clearing ? clearSection(ctx, m) : ''}
      <div class="bb-list" data-list>${histList(ctx, m)}</div>
      ${m.clearing ? '' : '<p class="bb-foot"><button type="button" class="dk-btn dk-quiet" data-act="clear">Clear history…</button></p>'}</div></div>`;
  }
  function historyFilterMenu(ctx, m, at, draw) {
    const p = ctx.profile, sps = spacesOf(ctx, p.id);
    const projects = [...new Set(sps.map(s => s.project).filter(Boolean))].map(id => pj(ctx, id));
    const f = m.filter ?? 'all';
    const items = [{ heading: `${short(p)}’s spaces share one history. Show where pages were opened:` },
      { label: 'All spaces', role: 'menuitemradio', checked: f === 'all', v: 'all' },
      ...sps.map(s => ({ label: s.name, role: 'menuitemradio', checked: f === s.id, v: s.id, note: inProject(ctx) && s.project ? `For ${pj(ctx, s.project).name}` : undefined })),
      { label: 'Not in a Project', role: 'menuitemradio', checked: f === 'none', v: 'none' },
      ...(inProject(ctx) && projects.length ? ['separator', { heading: 'By Project, in this Profile only' }, ...projects.map(x => ({ label: x.name, role: 'menuitemradio', checked: f === `project:${x.id}`, v: `project:${x.id}` }))] : [])];
    ctx.openMenu(items, { at, label: 'Show history from', onPick(it) { m.filter = it.v; draw(); ctx.announce(it.v === 'all' ? `Showing all of ${short(p)}’s history.` : `Showing pages opened in ${it.label}. ${short(p)}’s other spaces share this history.`); } });
  }
  function historyRowMenu(ctx, m, at, id, draw) {
    const r = ctx.data.history.find(x => x.id === id);
    const proj = pj(ctx, sp(ctx, r.space)?.project);
    const kept = r.kind === 'kept' || H.kept.has(r.id);
    const items = [{ label: 'Open in new tab', act: 'newtab' },
      ...(inProject(ctx) ? (kept && proj ? [{ heading: `Kept in ${proj.name}` }] : [...(proj ? [{ label: `Keep in ${proj.name}`, act: 'keep' }] : []), { label: proj ? 'Keep in another Project…' : 'Keep in a Project…', act: 'keep-other' }]) : []),
      'separator', { label: 'Remove from history', act: 'remove' }, { label: `More from ${hostOf(r.url)}`, act: 'more' }];
    const keep = project => { H.kept.add(r.id); draw(); ctx.toast(keepReceipt(ctx, project, 'Your history is unchanged.'), { undo: () => { H.kept.delete(r.id); draw(); } }); };
    ctx.openMenu(items, { at, label: `More for ${r.title}`, onPick(it) {
      if (it.act === 'newtab') { ctx.shell.tabs.open({ title: r.title, url: r.url, site: r.site }, { background: true }); return ctx.toast(`Opened in a new tab in ${ctx.space.name}`); }
      if (it.act === 'keep') return keep(proj);
      if (it.act === 'keep-other') return later(() => keepMenu(ctx, at, { title: r.title, onKeep: keep }));
      if (it.act === 'remove') { H.removed.add(r.id); draw(); return ctx.toast(`Removed from ${short(ctx.profile)}’s history`, { undo: () => { H.removed.delete(r.id); draw(); } }); }
      if (it.act === 'more') { m.q = hostOf(r.url); draw(); }
    } });
  }
  // One controller for the history page, used by 60 and by 04's History state.
  function historyController(ctx, m) {
    const draw = () => {
      ctx.root.innerHTML = historyPage(ctx, m);
    };
    const drawList = () => { const l = ctx.root.querySelector('[data-list]'); if (l) l.innerHTML = histList(ctx, m); else draw(); };
    ctx.root.addEventListener('input', e => { if (e.target.matches('.bb-search')) { m.q = e.target.value; drawList(); } if (e.target.name === 'bb-clear-range') m.range = e.target.value; }, { signal: ctx.signal });
    ctx.root.addEventListener('contextmenu', e => { const li = e.target.closest('.bb-li'); if (!li) return; e.preventDefault(); const b = li.querySelector('[data-more]'); historyRowMenu(ctx, m, b, b.dataset.more, draw); }, { signal: ctx.signal });
    ctx.root.addEventListener('click', e => {
      const b = e.target.closest('[data-act], [data-open], [data-more]'); if (!b) return;
      if (b.dataset.open) { const r = ctx.data.history.find(x => x.id === b.dataset.open); ctx.shell.tabs.open({ title: r.title, url: r.url, site: r.site }); return; }
      if (b.dataset.more) return historyRowMenu(ctx, m, b, b.dataset.more, draw);
      const act = b.dataset.act;
      if (act === 'profile') return profileMenu(ctx, b, 'history', { unavailable: m.unavailableProfile, after: draw });
      if (act === 'filter') return historyFilterMenu(ctx, m, b, draw);
      if (act === 'open-profile') { const s = spacesOf(ctx, b.dataset.profile)[0]; ctx.shell.spaces.activate(s.id); return; }
      if (act === 'clear') { m.clearing = true; draw(); later(() => ctx.root.querySelector('.bb-clear h2')?.focus?.()); return; }
      if (act === 'clear-cancel') { m.clearing = false; return draw(); }
      if (act === 'clear-go') {
        const all = histRows(ctx, { filter: 'all' }); const day = all[0]?.day;
        const gone = m.range === 'all' ? all : m.range === 'today' ? all.filter(r => r.day === day) : all.slice(0, 2);
        gone.forEach(r => H.removed.add(r.id)); m.clearing = false; draw();
        return ctx.toast(`Cleared ${gone.length} pages from ${short(ctx.profile)}’s history`, { undo: () => { gone.forEach(r => H.removed.delete(r.id)); draw(); } });
      }
      if (act === 'keep-for') {
        const v = ctx.settings.get('history.keep');
        return ctx.openMenu([{ heading: `Keep history for · ${ctx.settings.explain('history.keep').source}` }, ...ctx.settings.values('history.keep').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'history.keep' }))],
          { at: b, label: 'Keep history for', onPick: it => ctx.settings.set('history.keep', it.value, { toast: `${short(ctx.profile)} keeps history for ${it.label.toLowerCase()}` }) });
      }
    }, { signal: ctx.signal });
    ctx.settings.on('history.keep', () => { if (m.clearing) draw(); });
    return { draw };
  }

  // ══ 61 Downloads ══
  const DL = { kept: new Map(), removed: new Set() };
  const PROGRESS = 'onfido-pricing-2026.pdf';
  function dlRows(ctx, state) {
    const rows = ctx.data.downloads.filter(d => !d.run && d.status !== 'dangerous').map(d => ({ ...d, space: projectSpace(ctx, d.project, ctx.profile.id) })).filter(d => d.space && !DL.removed.has(d.name));
    return rows.filter(d => !d.failed || state === 'failed' || state === 'busy');
  }
  const dayOf = when => (/^\d/.test(when) ? 'Today' : when);
  const dayRank = day => (day === 'Today' ? 99 : +(day.match(/\d+/)?.[0] ?? 0)); // newest day first (one month of fixtures)
  // The page's one settings line: where downloads are saved.
  function folderLine(ctx) {
    const ex = ctx.settings.explain('downloads.folder');
    return `<p class="bb-setline">Save downloads to <button type="button" class="bb-word" data-act="folder" data-setting="downloads.folder" aria-haspopup="menu" aria-label="Save downloads to">${esc(ex.label)}${icon('chevron', 14)}</button>${ex.source ? meta(esc(ex.source)) : ''}</p>`;
  }
  function dlState(ctx, d, state) {
    if (state === 'progress' && d.name === PROGRESS) return { line: '380 KB of 880 KB · 12 s left', progress: 0.43, acts: [['cancel', 'Cancel']] };
    if (d.failed) return { line: `Failed: ${esc(d.reason)}. The partial file was removed.`, acts: [['retry', 'Try again']] };
    return { line: `${C(d.size)}${d.origin ? ` · ${C(d.origin)}` : ''}`, acts: [] };
  }
  function dlRow(ctx, d, state) {
    const s = dlState(ctx, d, state);
    const kept = DL.kept.get(d.name);
    return `<li class="bb-li"><span class="bb-row bb-row-file">${icon('download', 16)}<span class="bb-title" data-heft="content">${esc(d.name)}</span><span class="bb-host" data-text="meta">${s.line}</span>${s.progress ? `<span class="bb-bar" role="progressbar" aria-label="${esc(d.name)}" aria-valuenow="${Math.round(s.progress * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${s.progress * 100}%"></i></span>` : ''}</span>
      ${kept ? meta(`Kept in ${C(pj(ctx, kept).name)}`, 'bb-kept') : ''}${s.acts.map(([a, l]) => `<button type="button" class="dk-btn" data-dl="${a}" data-name="${esc(d.name)}">${l}</button>`).join('')}
      ${!s.acts.length ? `<button type="button" class="dk-iconbtn bb-more" data-dlmore="${esc(d.name)}" aria-label="More for ${esc(d.name)}" aria-haspopup="menu">${icon('more')}</button>` : ''}</li>`;
  }
  function downloadsPage(ctx, m, state) {
    const rows = dlRows(ctx, state);
    const groups = [];
    for (const d of rows) { const key = `${dayOf(d.when)}|${d.space.id}`; let g = groups.find(x => x.key === key); if (!g) groups.push(g = { key, day: dayOf(d.when), space: d.space, rows: [] }); g.rows.push(d); }
    groups.sort((a, b) => dayRank(b.day) - dayRank(a.day));
    const run = state === 'run' && ctx.ai.on('runs') ? ctx.data.runs.find(r => r.id === 'r-412') : null;
    const runFile = run && ctx.data.downloads.find(d => d.run === run.id);
    const runGroup = runFile ? `<section class="bb-day" data-ai-feature="runs"><h2>${esc(dayOf(runFile.when))} <span class="bb-dot">·</span> Run: ${C(run.title)}</h2><ul class="bb-rows"><li class="bb-li"><span class="bb-row bb-row-file">${icon('download', 16)}<span class="bb-title" data-heft="content">${esc(runFile.name)}</span><span class="bb-host" data-text="meta">Downloaded by the Run from ${C(runFile.origin)}. Never kept on its own.</span></span><button type="button" class="dk-btn" data-act="review-run">Review what it did</button></li></ul></section>` : '';
    const bad = (state === 'dangerous' || state === 'busy') && ctx.data.downloads.find(d => d.status === 'dangerous');
    const danger = bad ? `<section class="bb-day"><h2>${esc(dayOf(bad.when))} <span class="bb-dot">·</span> ${C(ctx.space.name)}</h2><ul class="bb-rows"><li class="bb-li"><span class="bb-row bb-row-file">${icon('warning', 16)}<span class="bb-title" data-heft="content">${esc(bad.name)}</span><span class="bb-host" data-text="meta">${esc(bad.reason)}, so Dunton blocked it.</span></span><button type="button" class="dk-btn dk-quiet" data-dl="anyway">Download anyway…</button><button type="button" class="dk-btn dk-primary" data-dl="delete-danger">Delete</button></li></ul></section>` : '';
    const q = (m.q ?? '').trim().toLowerCase(); // the Library's "Search Downloads for “…”" arrives as ctx.input
    const list = groups.filter(g => !m.filter || m.filter === 'all' || g.space.id === m.filter).map(g => ({ ...g, rows: g.rows.filter(x => !q || x.name.toLowerCase().includes(q)) })).filter(g => g.rows.length);
    const one = m.filter && m.filter !== 'all';
    const p = ctx.profile, n = spacesOf(ctx, p.id).length, others = ctx.data.profiles.filter(x => x.id !== p.id).map(x => C(short(x)));
    return `<div class="dn-page bb-dl"><div class="dn-page-body">
      <header class="dn-page-title">${icon('download', 20)}<h1 tabindex="-1">Downloads</h1><button type="button" class="dk-btn dk-quiet dn-page-scope" data-act="dlfilter" aria-haspopup="menu" aria-label="Show downloads from: ${one ? esc(sp(ctx, m.filter).name) : 'all spaces'}">${one ? `From ${C(sp(ctx, m.filter).name)}` : 'All spaces'}${icon('chevron', 14)}</button><label class="dn-page-search"><input type="search" class="bb-search" aria-label="Search downloads" placeholder="Search downloads"></label></header>
      <p class="dn-page-status" data-f6-region><button type="button" class="bb-word" data-act="profile" aria-haspopup="menu" aria-label="${esc(short(p))}: show another Profile's downloads">${C(short(p))}’s</button> downloads${n > 1 ? ` · shared by its ${n} spaces` : ''}. ${listAnd(others)} keep their own.</p>
      ${folderLine(ctx)}
      <p class="bb-dl-find"><input type="search" class="bb-search" aria-label="Search downloads" placeholder="Search downloads" value="${esc(m.q ?? '')}"></p>
      ${runGroup}${danger}
      ${list.length ? list.map(g => `<section class="bb-day"><h2>${esc(g.day)} <span class="bb-dot">·</span> ${C(g.space.name)}</h2><ul class="bb-rows">${g.rows.map(d => dlRow(ctx, d, state)).join('')}</ul></section>`).join('') : `<p class="bb-empty">${q ? `No downloads match “${esc(m.q)}”.` : `No downloads in ${C(short(ctx.profile))} yet.`}</p>`}
    </div></div>`;
  }
  function dlRowMenu(ctx, at, name, draw, { hintGone = false } = {}) {
    const d = ctx.data.downloads.find(x => x.name === name);
    const space = projectSpace(ctx, d.project, ctx.profile.id), proj = pj(ctx, space?.project ?? d.project);
    const kept = DL.kept.get(name);
    const keep = p => { DL.kept.set(name, p.id); draw(); ctx.toast(keepReceipt(ctx, p, 'The file stays in Downloads.'), { undo: () => { DL.kept.delete(name); draw(); } }); };
    const keptSpace = kept && projectSpace(ctx, kept, ctx.profile.id);
    const items = [{ label: 'Open', act: 'open' }, { label: 'Show in Finder', act: 'finder' },
      ...(inProject(ctx) ? (kept ? [hintGone ? { heading: `${keptSpace?.name ?? 'That space'} isn’t available right now, so “Open it there” is off until it returns.` } : keptSpace ? { label: `Open it in ${keptSpace.name} (where you kept it)`, act: 'hint' } : { label: 'Open it in… (choose a space)', act: 'choose' }]
        : [...(proj && space?.project ? [{ label: `Keep in ${proj.name}`, act: 'keep' }] : []), { label: 'Keep in a Project…', act: 'keep-other' }]) : []),
      'separator', { label: 'Copy download link', act: 'copy' }, { label: 'Remove from list', act: 'remove' }, { label: 'Delete file', act: 'delete' }];
    ctx.openMenu(items, { at, label: `More for ${name}`, onPick(it) {
      if (it.act === 'keep') return keep(proj);
      if (it.act === 'keep-other') return later(() => keepMenu(ctx, at, { title: name, onKeep: keep }));
      if (it.act === 'hint') { ctx.shell.spaces.activate(keptSpace.id); return ctx.toast(`Opened ${name} in ${keptSpace.name}`); }
      if (it.act === 'choose') return later(() => ctx.openMenu(spacesOf(ctx, ctx.profile.id).map(s => ({ label: s.name, id: s.id })), { at, label: 'Open it in', onPick: x => { ctx.shell.spaces.activate(x.id); ctx.toast(`Opened ${name} in ${x.label}`); } }));
      if (it.act === 'remove') { DL.removed.add(name); draw(); return ctx.toast('Removed from the list. The file stays in Downloads.', { undo: () => { DL.removed.delete(name); draw(); } }); }
      if (it.act === 'delete') { DL.removed.add(name); draw(); return ctx.toast(`${name} moved to the Bin`, { undo: () => { DL.removed.delete(name); draw(); } }); }
      ctx.toast({ open: `Opened ${name}`, finder: `Shown in Finder`, copy: 'Link copied' }[it.act]);
    } });
  }
  // The bubble: one notice under the floor's Library button (D4), the file in progress, Cancel and the way to the list.
  function bubble(ctx) {
    const ex = ctx.settings.explain('downloads.folder');
    const d = ctx.data.downloads.find(x => x.name === PROGRESS), s = dlState(ctx, d, 'progress');
    return `<div class="bb-bubble" data-f6-region>${K.popover({ label: 'Downloads',
      body: `<p class="bb-pop-lead">${icon('download', 15)} <span class="bb-title" data-heft="content">${esc(d.name)}</span></p><p class="bb-pop-sub">${s.line} · to ${esc(ex.label)}, in ${C(short(ctx.profile))}</p><span class="bb-bar" role="progressbar" aria-label="${esc(d.name)}" aria-valuenow="43" aria-valuemin="0" aria-valuemax="100"><i style="width:43%"></i></span>`,
      buttons: { extra: [{ label: 'Show all downloads', act: 'all-downloads' }], secondary: { label: 'Cancel', act: 'cancel', attr: `data-name="${esc(d.name)}"` } } })}</div>`;
  }
  // From the Downloads button that opened it (ux7, Chrome's bubble from its icon); in the Sidebar, where Downloads lives
  // in the Library, beside the column at the Library button (the frame's `downloads` anchor falls back to it).
  function placeBubble(ctx) { const el = ctx.root.querySelector('.bb-bubble'); if (el) ctx.shell.place(el, { from: 'downloads', beside: true, width: 320 }); }

  // ══ 05 Extensions ══
  const EX = { added: false, off: new Set() };
  const COMPONENT_NAME = { 'dc-reader': 'Reading view' }; // the fixture still says "Reader view" (founder: Reading view; R-browser-basics-g-2)
  const COMPONENT_SUMMARY = { 'dc-reader': 'Shows a page as plain text with no clutter. Part of Dunton.' };
  const accessText = (ctx, x) => (x.siteAccess === 'some-sites' ? `Only on ${listAnd(x.sites.map(C))}` : x.siteAccess === 'always' ? 'On every site' : 'Only when you click it');
  function extRow(ctx, x, m) {
    const managed = ctx.profile.managed;
    const off = x.off ? null : EX.off.has(x.id);
    const control = x.off ? '' : managed ? meta('Locked') : `<button type="button" class="dk-switch" role="switch" aria-checked="${!off}" aria-label="${esc(x.name)}" data-sw="${esc(x.id)}"></button>`;
    const open = m.open === x.id;
    return `<li class="bb-li bb-ext"><span class="bb-ext-tile" aria-hidden="true">${esc(x.name.slice(0, 1))}</span><span class="bb-ext-main"><span class="bb-title" data-heft="content">${esc(x.name)}</span>
      <span class="bb-host" data-text="meta">${x.off ? `<b>${C(x.off)}:</b> it was built for an older Chrome and can’t run safely here.` : `${C(x.summary)} ${accessText(ctx, x)}.`}${x.imported ? ` Brought ${C(x.imported)}.` : ''}</span>
      ${x.off ? `<span class="bb-acts"><button type="button" class="dk-btn" data-act="update" data-x="${esc(x.id)}">Look for an update</button></span>` : ''}
      ${open ? `<span class="bb-detail">Site access: ${accessText(ctx, x)}. Change it for one site from that site’s Site settings.${x.siteAccess === 'some-sites' ? '' : ''}</span>` : ''}</span>
      ${control}${managed ? '' : `<button type="button" class="dk-iconbtn bb-more bb-more-on" data-xmore="${esc(x.id)}" aria-label="More for ${esc(x.name)}" aria-haspopup="menu">${icon('more')}</button>`}</li>`;
  }
  function extensionsPage(ctx, m, state) {
    const p = ctx.profile, n = spacesOf(ctx, p.id).length;
    let list = m.empty ? [] : ctx.data.extensions.filter(x => x.profile === p.id);
    if (EX.added && p.id === 'personal') list = [...list, { ...ctx.data.extensions.find(x => x.id === 'x-grammarly'), id: 'x-grammarly-p', profile: 'personal', off: null, siteAccess: 'click', sites: [] }];
    const others = ctx.data.profiles.filter(x => x.id !== p.id).map(x => C(short(x)));
    const word = `<button type="button" class="bb-word" data-act="spaces" aria-expanded="${!!m.spaces}">On in ${n > 1 ? `all ${n}` : 'every'} ${C(short(p))} space${n > 1 ? 's' : ''}${icon('chevron', 14)}</button>`;
    const rest = p.managed ? `${C(p.policy)}. You can’t add or remove extensions here.` : `A space can’t have its own. ${listAnd(others)} have theirs.`;
    const spacesNote = m.spaces ? `<p class="bb-note" role="note">${listAnd(spacesOf(ctx, p.id).map(s => C(s.name)))} all use these extensions. Turning one off turns it off in all ${n}.</p>` : '';
    const imported = list.filter(x => x.imported);
    const migrated = state === 'migrated' && imported.length ? `<section class="bb-day"><h2>${C('Mon 26 Oct')} <span class="bb-dot">·</span> Brought from Chrome</h2><ul class="bb-rows">${imported.map(x => `<li class="bb-li"><span class="bb-row">${C(x.name)}${meta('Added')}</span></li>`).join('')}</ul></section>` : '';
    const comps = ctx.data.duntonComponents ?? [];
    return `<div class="bb-page"><div class="bb-col">
      <div class="bb-headrow"><span class="bb-title-word">Extensions</span>${p.managed ? '' : '<button type="button" class="dk-btn" data-act="get">Get extensions</button>'}</div>
      ${scopeLine(ctx, 'extensions', { word, rest })}${spacesNote}${migrated}
      ${list.length ? `<section class="bb-day"><h2>From the Chrome Web Store</h2><ul class="bb-rows">${list.map(x => extRow(ctx, x, m)).join('')}</ul></section>`
        : `<p class="bb-empty">${C(short(p))} has no extensions. They’re optional; everything works without them.</p>`}
      <section class="bb-day bb-own" data-own><h2>Built into Dunton</h2><ul class="bb-rows">${comps.map(c => `<li class="bb-li"><span class="bb-ext-tile bb-ext-own" aria-hidden="true">${icon('check', 14)}</span><span class="bb-ext-main"><span class="bb-title">${esc(COMPONENT_NAME[c.id] ?? c.name)}</span><span class="bb-host" data-text="meta">${COMPONENT_NAME[c.id] ? esc(COMPONENT_SUMMARY[c.id]) : C(c.summary)} Can’t be removed.</span></span></li>`).join('')}</ul></section>
    </div></div>`;
  }
  function installDialog(ctx, state) {
    const g = ctx.data.extensions.find(x => x.id === 'x-grammarly'), p = ctx.profile;
    const sps = spacesOf(ctx, p.id).map(s => C(s.name)), others = ctx.data.profiles.filter(x => x.id !== p.id).map(x => C(short(x)));
    if (state === 'rejected') return `<div class="bb-dlg"><h2 tabindex="-1">${C(g.name)} wasn’t added to ${C(short(p))}</h2><p>The Chrome Web Store didn’t answer. Nothing was installed.</p><p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="dlg-close">Close</button><button type="button" class="dk-btn dk-primary" data-act="install">Try again</button></p></div>`;
    return `<div class="bb-dlg"><h2 tabindex="-1">Add ${C(g.name)} to ${C(short(p))}?</h2><p>It will be on in ${listAnd(sps)}. ${listAnd(others)} won’t get it.</p>
      <p class="bb-can">It can:</p><ul class="bb-bullets"><li>${C(g.summary)}</li><li>Read the text you type, only when you click it</li></ul>
      <p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="dlg-close">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="install">Add to ${esc(short(p))}</button></p></div>`;
  }

  // ══ 62 Your bookmarks ══
  const BK = { kept: new Map(), trashed: new Set(), saved: false };
  const bookmarksOf = ctx => (ctx.data.bookmarks?.[ctx.profile.id] ?? []).filter(b => b.type !== 'kept' && !BK.trashed.has(b.id));
  const keptOf = (ctx, b) => { if (BK.kept.has(b.id)) return pj(ctx, BK.kept.get(b.id)); const k = (ctx.data.bookmarks?.[ctx.profile.id] ?? []).find(x => x.type === 'kept' && x.url === b.url); return k ? pj(ctx, sp(ctx, ctx.data.spaces.find(s => s.project && s.profile === ctx.profile.id && s.name.startsWith(k.folder))?.id)?.project) ?? pj(ctx, 'halden') : null; };
  function whyMatched(b, q) {
    if (b.title.toLowerCase().includes(q)) return 'Matched the title';
    if ((b.url ?? '').toLowerCase().includes(q)) return 'Matched the address';
    if (b.folder.toLowerCase().includes(q)) return `Matched folder ${b.folder.split(' › ').pop()}`;
    if ((b.note ?? '').toLowerCase().includes(q)) return 'Matched your note';
    if ((b.items ?? []).some(i => i.toLowerCase().includes(q))) return 'Matched a page in this Collection';
    return '';
  }
  function bkRow(ctx, b, m) {
    if (b.type === 'note') return `<li class="bb-li"><span class="bb-row">${icon('book', 15)}<span class="bb-title">Note: <span data-heft="content">${esc(b.title)}</span></span></span></li>`;
    if (b.type === 'collection') return `<li class="bb-li"><button type="button" class="bb-row" data-coll="${esc(b.id)}">${icon('tag', 15)}<span class="bb-title">Collection: <span data-heft="content">${esc(b.title)}</span></span></button></li>`;
    const kept = keptOf(ctx, b);
    const why = m.q ? whyMatched(b, m.q.toLowerCase()) : '';
    const repair = m.repair === b.id ? `<span class="bb-repair" data-text="meta">Your note couldn’t be saved. The bookmark works. <button type="button" class="dk-link" data-act="repair">Try again</button></span>` : '';
    return `<li class="bb-li"><button type="button" class="bb-row" data-bk="${esc(b.id)}">${fav(b.site)}<span class="bb-title" data-heft="content">${esc(b.title)}</span></button>${why ? meta(esc(why)) : ''}${kept && inProject(ctx) ? meta(`Also kept in ${C(kept.name)}`, 'bb-kept') : ''}${repair}<button type="button" class="dk-iconbtn bb-more" data-bkmore="${esc(b.id)}" aria-label="More for ${esc(b.title)}" aria-haspopup="menu">${icon('more')}</button></li>`;
  }
  // ── the Library (UX build 8 · B8-4, surface 7): everything this Profile kept, made or added, grouped by where it lives ──
  // One Profile, every space. A kind carries its filter chip and icon. Chats and Made exist only while their feature is on
  // (off means gone). Your bookmarks are the group in no space. B8-3 lands `DuntonData.crafts` (Library › Made): read only.
  const LB_KIND = { page: ['Page', 'pages', 'book'], file: ['File', 'files', 'download'], note: ['Note', 'notes', 'ledger'], decision: ['Decision', 'notes', 'check'], chat: ['Chat', 'chats', 'thread'], made: ['Made', 'made', 'run'], bookmark: ['Bookmark', 'pages', 'star'] };
  const LB_FILTERS = [['all', 'All kinds'], ['pages', 'Pages'], ['files', 'Files'], ['notes', 'Notes & decisions'], ['chats', 'Chats', 'threads'], ['made', 'Made', 'runs']];
  const lbFilters = ctx => LB_FILTERS.filter(([, , feature]) => !feature || ctx.ai.on(feature)); // one menu button, not a chip row: the quiet panel keeps one control for this
  const LB_AT_REST = [3, 2, 2]; // rows per group before "Show all N": this space, other spaces, your bookmarks
  const PROVIDER = { claude: 'Claude', chatgpt: 'ChatGPT' };
  function keptThings(ctx) {
    const d = ctx.data, p = ctx.profile, out = [], spaces = spacesOf(ctx, p.id);
    const home = pid => spaces.find(s => s.project === pid) ?? null; // this Profile's space in that Project
    const add = (kind, name, space, from, when, open, extra = {}) => out.push({ id: `lb-${out.length + 1}`, kind, name, space, from, when, open, ...extra });
    const openTab = v => c => c.shell.tabs.open({ title: v.title, url: v.url, site: v.site });
    const halden = home('halden');
    if (halden) {
      for (const v of d.workingSet?.halden ?? []) add('page', v.title, halden, hostOf(v.url), 'kept 24 Oct', openTab(v));
      const chatsOn = ctx.ai.on('threads'); // with Chats off a record's "from chat …" tail is gone too (off means gone)
      for (const k of d.knowledge.filter(k => k.kind !== 'proposal')) add(k.kind === 'decision' ? 'decision' : 'note', k.title, halden, chatsOn ? k.meta : k.meta.replace(/ · from (Thread|[Cc]hat) .*/, ''), '', c => c.go('16-knowledge', { state: 'browse-and-search' }));
    }
    for (const x of d.downloads) { const sx = home(x.project); if (sx) add('file', x.name, sx, 'Download you kept', x.when, c => c.go(V.dl, { state: 'attached' })); }
    if (ctx.ai.on('threads')) for (const t of d.threads) { const sx = home(t.project); if (sx) add('chat', t.title, sx, PROVIDER[t.provider] ?? t.provider, `${t.messages} messages · ${t.last}`, c => c.go('06-threads', { state: 'thread-in-the-project-rail' })); }
    if (ctx.ai.on('runs')) {
      for (const r of d.runs.filter(r => r.state === 'result')) { const sx = home(r.project); if (sx) add('made', r.title, sx, 'Run result · you kept it', `took ${r.took}`, c => c.go('17d-run-review', {})); }
      for (const cr of d.crafts ?? []) { const sx = home(cr.project); if (sx) add('made', cr.name, sx, `${cr.kind ? cr.kind[0].toUpperCase() + cr.kind.slice(1) : 'Craft'} · from ${cr.from}`, cr.made ?? '', c => c.go('03-home', {})); } // kit/data.js crafts (B8-3): { id, project, space, kind, name, from, rows, refresh, made }
    }
    for (const b of bookmarksOf(ctx)) {
      const kept = b.type === 'bookmark' ? keptOf(ctx, b) : null;
      add('bookmark', b.title, null, `${b.type === 'collection' ? 'Collection' : b.type === 'note' ? 'Your note' : `Folder: ${b.folder}`}${kept && inProject(ctx) ? ` · also kept in ${kept.name}` : ''}`, '', b.url ? openTab(b) : null, { bk: b, kept: kept && inProject(ctx) ? kept.name : '' });
    }
    return out;
  }
  function libraryPanel(ctx, m, state) {
    const p = ctx.profile, things = keptThings(ctx), q = (m.q ?? '').trim().toLowerCase(), here = ctx.space;
    const filters = lbFilters(ctx);
    const filter = filters.some(([id]) => id === m.filter) ? m.filter : 'all';
    const hit = t => !q || [t.name, t.from, LB_KIND[t.kind][0], t.space?.name ?? ''].some(x => String(x).toLowerCase().includes(q));
    const shown = things.filter(t => hit(t) && (filter === 'all' || LB_KIND[t.kind][1] === filter));
    const narrowed = !!q || filter !== 'all'; // a search or a kind filter shows every match; at rest each group shows a few
    const openAll = narrowed || m.all || m.wide;
    const groups = [
      { title: here ? `This space · ${C(here.name)}` : '', at: LB_AT_REST[0], rows: shown.filter(t => t.space && t.space.id === here?.id) },
      { title: `Other spaces in ${C(short(p))}`, at: LB_AT_REST[1], rows: shown.filter(t => t.space && t.space.id !== here?.id) },
      { title: 'Your bookmarks', at: LB_AT_REST[2], rows: shown.filter(t => !t.space) },
    ].filter(g => g.rows.length);
    const sel = shown.find(t => t.id === m.sel) ?? null;
    const panel = body => K.panel({ id: 'bb-lib', title: 'Library', more: 'Library menu', body });
    const top = `<p class="bb-rest lb-top">${mark(p, 16)}<span>${C(short(p))} only</span><button type="button" class="dk-btn dk-quiet lb-expand" data-act="expand" aria-pressed="${!!m.wide}">${m.wide ? 'Narrow' : 'Expand'}</button></p>`;
    const foot = `<p class="lb-foot" data-text="meta">Only this Profile. Nothing here goes to a model unless you add it to a space.</p>`;
    const mine = bookmarksOf(ctx), dead = mine.filter(b => b.dead), dup = mine.filter(b => b.duplicateOf);
    const tidy = `<section class="bb-tidy" aria-label="Tidy up"><h3>Tidy up</h3><ul class="bb-rows">${dead.map(b => `<li class="bb-li"><span class="bb-row"><span class="bb-title" data-heft="content">${esc(b.title)}</span>${meta('This link doesn’t open any more.')}</span><button type="button" class="dk-btn" data-act="tidy-remove" data-b="${esc(b.id)}">Remove</button></li>`).join('')}${dup.map(b => `<li class="bb-li"><span class="bb-row"><span class="bb-title" data-heft="content">${esc(b.title)}</span>${meta(`Saved twice · also in ${esc(mine.find(x => x.id === b.duplicateOf)?.folder ?? '')}`)}</span><button type="button" class="dk-btn" data-act="tidy-remove" data-b="${esc(b.id)}">Remove this copy</button></li>`).join('')}</ul></section>`;
    const trash = m.trash ? `<section class="bb-tidy" aria-label="Trash"><h3>Trash · kept for 30 days</h3><ul class="bb-rows">${(ctx.data.bookmarks?.[p.id] ?? []).filter(b => BK.trashed.has(b.id)).map(b => `<li class="bb-li"><span class="bb-row"><span class="bb-title" data-heft="content">${esc(b.title)}</span></span><button type="button" class="dk-btn" data-act="untrash" data-b="${esc(b.id)}">Put back</button></li>`).join('') || '<li class="bb-li bb-empty">Trash is empty.</li>'}</ul><p class="bb-foot"><button type="button" class="dk-btn dk-quiet" data-act="delete-all">Delete everything in Trash now</button></p></section>` : '';
    // Tidy up and Trash replace the list while they are open (one list at a time), with one way back.
    if (m.tidy || m.trash) return panel(`${top}${m.tidy ? tidy : trash}<p class="bb-foot"><button type="button" class="dk-btn dk-quiet" data-act="back-tree">Back to the Library</button></p>`);
    if (!things.length) return panel(`${top}<p class="bb-empty">Nothing kept in ${C(short(p))} yet. Press ${kbd('⌘D')} on any page, or keep a page in a Project.</p>${foot}`);
    const search = `<input type="search" class="bb-search" aria-label="Search the Library" placeholder="Search what you kept" value="${esc(m.q ?? '')}">`;
    const filterLabel = filters.find(([id]) => id === filter)[1];
    const filterWord = `<p class="lb-filter"><button type="button" class="bb-word" data-act="lb-filter" aria-haspopup="menu" aria-label="Show: ${esc(filterLabel)}">${filterLabel}${icon('chevron', 14)}</button></p>`;
    const count = narrowed ? `<p class="lb-count" data-text="meta">${shown.length} of ${things.length}${q ? ` match “${esc(m.q)}”` : ''}</p>` : '';
    // A narrow row is the icon and the name; where it lives shows only when that is not this space. Kind, origin and date
    // wait in the bar under the list once a row is picked, and in the columns when the panel is wide.
    const row = t => {
      const [kind, , ic] = LB_KIND[t.kind], other = t.space && t.space.id !== here?.id, pic = `<span class="lb-ic">${t.bk?.site ? fav(t.bk.site) : icon(ic, 15)}</span>`;
      const repair = t.bk && m.repair === t.bk.id ? `<span class="bb-repair lb-repair" data-text="meta">Your note couldn’t be saved. The bookmark works. <button type="button" class="dk-link" data-act="repair">Try again</button></span>` : '';
      const where = [other ? C(t.space.name) : '', t.kept ? `also kept in ${C(t.kept)}` : ''].filter(Boolean).join(' · ');
      const cells = m.wide ? `<span class="lb-c" data-heft="content">${esc(t.name)}</span><span class="lb-c">${kind}</span><span class="lb-c">${t.space ? C(t.space.name) : '—'}</span><span class="lb-c" data-text="meta">${esc(t.from)}</span><span class="lb-c" data-text="meta">${esc(t.when)}</span>`
        : `<span class="lb-name" data-heft="content">${esc(t.name)}</span>${where ? `<span class="lb-where">${where}</span>` : ''}`;
      return `<li class="lb-li"><button type="button" class="lb-row${m.wide ? ' lb-wide' : ''}" data-lb="${t.id}" aria-pressed="${t.id === m.sel}">${pic}${cells}</button>${repair}</li>`;
    };
    const cols = m.wide ? `<p class="lb-cols" aria-hidden="true"><span>Name</span><span>Kind</span><span>Space</span><span>From</span><span>Kept</span></p>` : '';
    let hidden = 0;
    const group = g => { const rows = openAll ? g.rows : g.rows.slice(0, g.at); hidden += g.rows.length - rows.length; return `<section class="lb-group" aria-label="${esc(g.title.replace(/<[^>]+>/g, ''))}"><h3><span>${g.title}</span><span class="lb-n" data-text="meta">${g.rows.length}</span></h3><ul class="bb-rows lb-rows">${rows.map(row).join('')}</ul></section>`; };
    const list = groups.length ? groups.map(group).join('') : `<p class="bb-empty">Nothing kept matches “${esc(m.q)}”.</p>`;
    const all = hidden ? `<p class="lb-more"><button type="button" class="dk-link" data-act="all">Show all ${shown.length}</button></p>` : m.all && !narrowed && !m.wide ? `<p class="lb-more"><button type="button" class="dk-link" data-act="all">Show fewer</button></p>` : '';
    const dl = q ? `<p class="lb-dl"><button type="button" class="dk-btn dk-quiet" data-act="dl-search">Search Downloads for “${esc(m.q)}”</button></p>` : '';
    const selFrom = sel ? [LB_KIND[sel.kind][0], sel.space ? C(sel.space.name) : 'your bookmarks', esc(sel.from), esc(sel.when)].filter(Boolean).join(' · ') : '';
    const selBar = sel ? `<div class="lb-sel" role="group" aria-label="Selected"><b data-heft="content">${esc(sel.name)}</b><span class="lb-sel-from">${selFrom}</span><span class="lb-sel-acts">${sel.open ? `<button type="button" class="dk-btn dk-quiet" data-act="open">${sel.space && sel.space.id !== here?.id ? `Open in ${C(sel.space.name)}` : 'Open here'}</button>` : ''}${sel.bk?.url || sel.kind === 'page' ? '<button type="button" class="dk-btn dk-quiet" data-act="glance">Open in a Glance</button>' : ''}${sel.bk?.type === 'bookmark' ? `<button type="button" class="dk-btn dk-quiet" data-bkmore="${esc(sel.bk.id)}" aria-haspopup="menu">More</button>` : ''}</span><span data-text="meta">Or drag it into the page.</span></div>` : '';
    return panel(`${top}${search}${filterWord}${count}${cols}<div class="bb-list lb-list" data-list>${list}${all}${dl}</div>${selBar}${foot}`);
  }
  const starFolders = (ctx, first) => (first ? ['Bookmarks bar', 'Other bookmarks', 'Dunton inbox'] : [...new Set(bookmarksOf(ctx).map(b => b.folder))]);
  function starBubble(ctx, m, state) {
    const p = ctx.profile, t = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId());
    const had = bookmarksOf(ctx).find(b => b.url === t?.url);
    const wrap = (body, buttons) => `<div class="bb-star" data-f6-region>${K.popover({ label: 'Bookmark', body, buttons })}</div>`;
    const pair = { extra: [{ label: 'Remove', act: 'bk-remove' }], primary: { label: 'Done', act: 'done' } };
    if (state === 'already' && had) return wrap(`<p class="bb-pop-lead">${icon('star', 15)} Already bookmarked in ${C(had.folder)}</p><p class="bb-pop-sub">Saved in ${C(short(p))}.</p>`, pair);
    const first = state === 'first';
    const folder = m.folder ?? (first ? 'Bookmarks bar' : 'Halden');
    return wrap(`<p class="bb-pop-lead">${icon('star', 15)} Bookmarked</p>
      <p class="bb-pop-sub">${first ? `Bookmarks stay in ${C(short(p))}. They aren’t part of any Project.` : `Saved in ${C(short(p))}.`}</p>
      <label class="bb-field bb-field-stack"><span>Name</span><input type="text" value="${esc(t?.title ?? '')}"></label>
      <span class="bb-field"><span id="bb-folder-l">Folder</span><button type="button" class="dk-btn bb-folder-btn" data-act="folder" aria-haspopup="menu" aria-labelledby="bb-folder-l bb-folder-v"><span id="bb-folder-v">${esc(folder)}</span>${icon('chevron', 14)}</button></span>
      ${first && !BK.indexAsked ? `<p class="bb-optin">Also search inside the pages you bookmark? It stays on this Mac and is never shared with Projects. <button type="button" class="dk-link" data-act="index-on">Turn on</button> <button type="button" class="dk-link" data-act="index-no">Not now</button></p>` : ''}`, pair);
  }

  // ══ 63 Bangs ══
  const BG = { pinned: null, off: new Set(), seen: new Set() };
  const routesOf = ctx => [...(ctx.data.bangs?.builtIn ?? []).map(r => ({ ...r, src: 'built-in' })), ...(ctx.data.bangs?.custom ?? []).map(r => ({ ...r, src: 'custom' }))];
  const isUrl = q => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(q);
  function parseBang(ctx, raw) {
    const q = (raw ?? '').trim();
    if (!q) return { kind: 'empty' };
    if (isUrl(q)) return { kind: 'url', q };
    if (q === '!') return { kind: 'shelf' };
    if (q.startsWith('!!')) return { kind: 'literal', text: q.slice(1) };
    const as = q.match(/^!as\s+(.+?)\s+(![a-z0-9]+)\s*(.*)$/i);
    let signIn = null, rest = q;
    if (as) { signIn = (ctx.data.signInsByProfile?.[ctx.profile.id] ?? []).find(s => s.name.toLowerCase() === as[1].toLowerCase()) ?? { unknown: as[1] }; rest = `${as[2]} ${as[3]}`.trim(); }
    const m = rest.match(/^(![a-z0-9]+)(?:\s+(.*))?$/i);
    if (!m) return { kind: 'search', text: q };
    const bang = m[1].toLowerCase(), text = (m[2] ?? '').trim();
    if (bang === ctx.data.bangs?.broken) return { kind: 'broken', bang, text, q };
    const route = routesOf(ctx).find(r => r.bang === bang);
    if (!route || BG.off.has(bang)) return { kind: 'unknown', bang, text, q, off: !!route };
    return { kind: 'bang', route, text, signIn };
  }
  const engine = ctx => ctx.settings.labelOf('search.engine', ctx.settings.get('search.engine'));
  const engineBtn = ctx => `<button type="button" class="dk-btn dk-quiet bb-engine" data-act="engine" data-setting="search.engine" aria-haspopup="menu" aria-label="Change search engine">Search with: ${esc(engine(ctx))} ${icon('chevron', 14)}</button>${meta(esc(ctx.settings.explain('search.engine').source))}`;
  function bangDrop(ctx, m) {
    const x = parseBang(ctx, m.q), e = esc(engine(ctx)), space = C(ctx.space.name);
    const searchRow = text => `<li><button type="button" class="bb-drow${m.sel === 1 ? ' is-sel' : ''}" data-act="search" data-text="${esc(text)}">${icon('search', 15)}<span>Search ${e} for “${esc(text)}”</span></button></li>`;
    let body = '';
    if (x.kind === 'bang') {
      const r = x.route, host = hostOf(r.url), first = r.src === 'custom' && !BG.seen.has(r.bang) && m.firstUse;
      const src = r.src === 'custom' ? `your bang in ${C(short(ctx.profile))}` : (BG.pinned ?? ctx.data.bangs.pinned) === r.bang ? 'pinned by you' : 'built-in';
      const who = x.signIn?.unknown ? null : x.signIn;
      body = `<li class="bb-card${m.sel === 0 ? ' is-sel' : ''}" aria-label="${esc(r.name)}, ${esc(host)}, “${esc(x.text)}”, ${r.src === 'custom' ? 'your bang' : 'built-in'}">
          <button type="button" class="bb-drow" data-act="go-bang"><span class="bb-bang">${esc(r.bang)}</span><span>Search ${C(r.name)} for “${esc(x.text)}”</span>${kbd('↵')}</button>
          <p class="bb-card-line" data-text="meta">${first ? `First time: this sends your words to ${C(host)}. ` : ''}Sends “${esc(x.text)}” to ${C(host)} · ${src} · opens here, in ${space}${who ? ` · as ${C(who.name)} (${C(who.account)})` : ''}</p>
          ${x.signIn?.unknown ? `<p class="bb-card-line">No Sign-in called “${esc(x.signIn.unknown)}” in ${C(short(ctx.profile))}. <button type="button" class="dk-link" data-act="signins">Choose a Sign-in</button></p>` : ''}
          <p class="bb-card-acts"><button type="button" class="dk-btn dk-quiet" data-act="pin">Pin ${esc(r.bang)}</button><button type="button" class="dk-btn dk-quiet" data-act="off">Turn off ${esc(r.bang)}</button><button type="button" class="dk-btn dk-quiet" data-act="search" data-text="${esc(`${r.bang} ${x.text}`)}">Search ${e} instead</button></p></li>${searchRow(`${r.bang} ${x.text}`)}`;
    } else if (x.kind === 'unknown') {
      body = `<li class="bb-card is-sel"><p class="bb-card-line bb-strong">${x.off ? `You turned off ${esc(x.bang)}.` : `No bang called ${esc(x.bang)}.`} Searching ${e} for “${esc(x.q)}” instead.</p><p class="bb-card-acts">${engineBtn(ctx)}</p></li>`;
    } else if (x.kind === 'broken') {
      body = `<li class="bb-card is-sel"><p class="bb-card-line bb-strong">${esc(x.bang)} doesn’t work any more: its address no longer answers. Searching ${e} for “${esc(x.text)}” meanwhile.</p><p class="bb-card-acts"><button type="button" class="dk-btn" data-act="fix">Fix ${esc(x.bang)}</button></p></li>`;
    } else if (x.kind === 'literal') {
      body = `<li><button type="button" class="bb-drow is-sel" data-act="search" data-text="${esc(x.text)}">${icon('search', 15)}<span>Search ${e} for “${esc(x.text)}” · bang not used</span></button></li>`;
    } else if (x.kind === 'url') {
      body = `<li><button type="button" class="bb-drow is-sel" data-act="go-url">${icon('forward', 15)}<span>Go to ${C(x.q)}</span></button></li>`;
    } else if (x.kind === 'shelf') {
      const pin = BG.pinned ?? ctx.data.bangs.pinned;
      const rows = [...routesOf(ctx).filter(r => r.bang === pin), ...routesOf(ctx).filter(r => r.src === 'custom'), ...routesOf(ctx).filter(r => BG.off.has(r.bang))];
      body = `<li class="bb-shelf"><p class="bb-card-line">Your bangs in ${C(short(ctx.profile))} · pinned first, then most recent. They’re part of your profile, not any Project.</p>
        <ul class="bb-rows">${rows.map(r => `<li><button type="button" class="bb-drow" data-act="use" data-bang="${esc(r.bang)}"><span class="bb-bang">${esc(r.bang)}</span><span>${C(r.name)}</span>${meta(`${C(hostOf(r.url))} · ${r.bang === pin ? 'pinned' : BG.off.has(r.bang) ? 'off' : 'yours'}`)}</button></li>`).join('')}</ul>
        <p class="bb-card-acts"><button type="button" class="dk-btn dk-quiet" data-act="new-bang">New bang…</button>${engineBtn(ctx)}</p></li>`;
    } else if (x.kind === 'search') body = searchRow(x.text);
    return body ? `<div class="bb-pop bb-drop" data-f6-region role="region" aria-label="Suggestions"><ul class="bb-drows">${body}</ul></div>` : '';
  }
  function bangDialog(ctx, m) {
    const v = m.form ?? { bang: '!conf', url: 'https://halden.atlassian.net/wiki/search?text=%s' };
    const why = !/^![a-z0-9]{1,12}$/i.test(v.bang) ? 'A shortcut is ! and up to 12 letters or numbers' : !/^https:\/\//.test(v.url) ? 'The address must start with https://' : (v.url.match(/%s/g) ?? []).length !== 1 ? 'Put %s exactly once, where your words go' : /\/\/[^/]*@/.test(v.url) ? 'Remove the name and password from the address' : '';
    return `<div class="bb-dlg"><h2 tabindex="-1">New bang in ${C(short(ctx.profile))}</h2>
      <label class="bb-field"><span>Shortcut</span><input type="text" data-f="bang" value="${esc(v.bang)}"></label>
      <label class="bb-field"><span>Address</span><input type="text" data-f="url" value="${esc(v.url)}"></label>
      <p class="bb-check" role="status">${why ? `Can’t save: ${esc(why)}.` : `Sends your words to ${C(hostOf(v.url))}. Only you see this bang, in ${C(short(ctx.profile))}.`}</p>
      <p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="dlg-close">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="save-bang"${why ? ' disabled' : ''}>Save</button></p></div>`;
  }

  // ══ 70 Reading view ══
  const ARTICLE = { wikipedia: { site: 'wikipedia', title: 'Octopus - Wikipedia', url: 'en.wikipedia.org/wiki/Octopus' }, hn: { site: 'hn', title: 'Local-first software: you own your data, in spite of the cloud', url: 'news.ycombinator.com/item?id=41022817' } };
  const READER_SITES = ['wikipedia', 'hn', 'blog', 'nature'];
  const LN = { kept: false };
  function lensHead(ctx, spec, state) {
    const host = hostOf(spec.url);
    return `<header class="bb-lens-head" data-f6-region><button type="button" class="dk-btn" data-act="return">${icon('back', 15)}Return to original</button>
      <p class="bb-lens-scope"><b>Reading view</b> · ${C(host)} · in ${C(ctx.space.name)} · ${C(short(ctx.profile))}</p>
      <span class="bb-lens-tools"><button type="button" class="dk-iconbtn" data-act="tone" data-setting="reading.appearance" aria-label="Reading view colours" aria-haspopup="menu"><span aria-hidden="true">Aa</span></button><button type="button" class="dk-btn dk-quiet" data-act="split" aria-pressed="${state === 'split'}">${state === 'split' ? 'Close split' : 'Split'}</button><button type="button" class="dk-iconbtn" data-act="lens-menu" aria-label="Reading view menu" aria-haspopup="menu">${icon('more')}</button></span></header>
      <p class="bb-lens-rest" role="status">${state === 'rendering' ? 'Reading this page once, for this tab only · 15:12.' : LN.kept && ctx.project ? `Kept in ${C(ctx.project.name)}: the article and its link. Reading view still closes when you leave.` : 'Closes when you leave the page. Nothing is kept unless you keep it.'}</p>`;
  }
  function lensPage(ctx, state) {
    const spec = state === 'hn' ? ARTICLE.hn : ARTICLE.wikipedia;
    const tone = ctx.settings.get('reading.appearance');
    ctx.root.innerHTML = `<div class="bb-lens bb-tone-${esc(tone)}${state === 'split' ? ' is-split' : ''}${state === 'rendering' ? ' is-rendering' : ''}">${lensHead(ctx, spec, state)}
      <div class="bb-lens-body">${state === 'split' ? `<section class="bb-half" aria-label="Original"><p class="bb-half-label" data-text="meta">Original · ${C(ctx.space.name)} · ${C(short(ctx.profile))}</p><div class="bb-region" data-r="page"></div></section>` : `<nav class="bb-toc" aria-label="Contents"><p class="bb-toc-label" data-text="meta">Rearranged by Dunton</p><ul data-toc></ul></nav>`}
        <section class="bb-half bb-read" aria-label="Reading view">${state === 'split' ? `<p class="bb-half-label" data-text="meta">Reading view · ${C(ctx.space.name)} · ${C(short(ctx.profile))}</p>` : ''}<div class="bb-region" data-r="article"></div></section></div></div>`;
    const art = ctx.contentRegion('article', spec);
    ctx.root.querySelector('[data-r="article"]').append(art);
    if (state === 'split') ctx.root.querySelector('[data-r="page"]').append(ctx.contentRegion('web-page', spec));
    later(() => { // the contents list is ours: built from the article's own headings, each with a way back to the original
      const ul = ctx.root.querySelector('[data-toc]'); if (!ul) return;
      const hs = [...art.querySelectorAll('h2, h3')].slice(0, 8);
      ul.innerHTML = hs.map((h, i) => `<li><button type="button" class="bb-toc-item" data-h="${i}">${esc(h.textContent.trim())}</button><button type="button" class="dk-link bb-anchor" data-orig="${i}" aria-label="Opens ${esc(h.textContent.trim())} in the original">↗</button></li>`).join('') || '<li data-text="meta">This page has no sections.</li>';
      if (state === 'anchored') ul.querySelector('.bb-anchor')?.focus();
    });
    return art;
  }

  // ══ Frame hooks (only while this letter is the chosen one; hooks have no ctx, so they use info, API § 7b) ══
  const pOf = info => info.data.profiles.find(p => p.id === info.profile) ?? info.data.profiles[0];
  // The downloads button shows only around a download (Chrome habit): read from the link, the one public route fact.
  const downloadRoute = () => { const h = location.hash; return /^#\/61-downloads\b/.test(h) || (/^#\/04-browsing\b/.test(h) && /[?&]state=download\b/.test(h)); };
  Dunton.frameHook({ view: V.dl, variant: 'd', hook: 'toolbar',
    render: () => (downloadRoute() ? `<button type="button" class="dk-iconbtn" data-bb-dl data-anchor="downloads" aria-label="Downloads">${icon('download')}</button>` : ''),
    onClick: (el, info) => info.go(V.dl, { state: 'progress' }) });
  Dunton.frameHook({ view: V.lib, variant: 'd', hook: 'address-end',
    render: info => { if (!info.tab?.url) return ''; const had = (info.data.bookmarks?.[info.profile] ?? []).some(b => b.url === info.tab.url); return `<button type="button" class="dk-iconbtn" data-bb-star data-anchor="bookmark" aria-label="Bookmark this page" aria-pressed="${had}">${icon('star', 15)}</button>`; },
    onClick: (el, info) => info.go(V.lib, { state: el.getAttribute('aria-pressed') === 'true' ? 'already' : 'save' }) });
  Dunton.frameHook({ view: V.lens, variant: 'd', hook: 'address-end',
    render: info => (READER_SITES.includes(info.tab?.site) ? `<button type="button" class="dk-iconbtn" data-bb-reader aria-label="Reading view">${icon('reader', 15)}</button>` : ''),
    onClick: (el, info) => info.go(V.lens, { state: 'rendered' }) });
  // The site menu (05 first, then 04): Extensions on this site; Pop-ups on this site.
  Dunton.frameHook({ view: V.ext, variant: 'd', hook: 'menu', menu: 'site',
    items: info => { const site = info.site, S = info.settings; if (!site) return []; const v = S.get('ext.siteAccess', { site });
      return [{ heading: `Extensions on ${site} · ${S.explain('ext.siteAccess', { site }).source}` }, ...S.values('ext.siteAccess').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'ext.siteAccess' }))]; },
    onPick: (it, info) => info.settings.set('ext.siteAccess', it.value, { site: info.site, toast: `Extensions on ${info.site}: ${it.label.toLowerCase()}, in ${short(pOf(info))}` }) });
  Dunton.frameHook({ view: V.browse, variant: 'd', hook: 'menu', menu: 'site',
    items: info => { const site = info.site, S = info.settings; if (!site) return []; const v = S.get('site.popups', { site });
      return [{ heading: withSource('Pop-ups', S.explain('site.popups', { site }).source) }, ...S.values('site.popups').map(o => ({ label: `${o.label} pop-ups`, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'site.popups' }))]; },
    onPick: (it, info) => info.settings.set('site.popups', it.value, { site: info.site, toast: `Pop-ups ${it.value === 'allow' ? 'allowed' : 'blocked'} on ${info.site}, in ${short(pOf(info))} only` }) });

  // ══ Registrations ══
  const common = { familiar: 'chrome', layouts: ['strip', 'vtabs', 'onerow', 'sidebar'] };
  const HALDEN = 'studio-halden';

  // ── 04 Ordinary browsing ──
  Dunton.view({ ...common, id: V.browse, variant: 'd', name: 'Scope line', tabTitle: 'figma.cm',
    states: [{ id: 'navigation', label: 'Navigation · nothing new' }, { id: 'popup', label: 'Pop-up blocked' }, { id: 'download', label: 'Download in progress' },
      { id: 'permission', label: 'Permission prompt · microphone' }, { id: 'history', label: 'History (⌘Y)' }, { id: 'error-pages', label: 'Error page · address not found' },
      { id: 'offline', label: 'Error page · offline' }, { id: 'certificate', label: 'Error page · certificate' }, { id: 'restore', label: 'Session restore after a crash' },
      { id: 'runtime', label: 'Runtime unavailable · browsing unchanged' }],
    quietState: 'navigation', taskState: 'permission',
    slot: { default: 'overlay', popup: 'band', restore: 'band', history: 'page', 'error-pages': 'page', offline: 'page', certificate: 'page' },
    settings: ['site.blocking', 'site.permissions', 'site.popups'], keys: ['Escape'],
    mount(ctx) {
      const m = { more: false, hist: { filter: 'all', plain: true } }; // plain: the tab takes its title from a plain <h1> (History)
      const hc = historyController(ctx, m.hist);
      const site = () => hostOf(ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId())?.url) || 'figma.com';
      const draw = () => {
        const s = ctx.state, r = ctx.root;
        if (s === 'history') return hc.draw();
        if (s === 'navigation' || s === 'runtime') { r.innerHTML = ''; return; }
        if (s === 'popup') {
          const h = site(), ex = ctx.settings.explain('site.popups', { site: h });
          r.innerHTML = `<div class="bb-band" data-f6-region><p>${C(h)} tried to open a pop-up window. ${meta(`Pop-ups here: ${esc(ex.text)}`)}</p><button type="button" class="dk-btn" data-act="open-popup">Open it</button><button type="button" class="dk-btn" data-act="allow-popups" data-setting="site.popups">Always allow pop-ups on ${C(h)}</button><button type="button" class="dk-iconbtn" data-act="band-close" aria-label="Close">${icon('close')}</button></div>`;
          return;
        }
        if (s === 'restore') {
          const lost = ctx.data.lastSession.lost[0], n = ctx.shell.tabs.list().filter(t => !t.view).length;
          r.innerHTML = `<div class="bb-band" data-f6-region><p>Dunton quit unexpectedly. Your ${n} tabs in ${C(ctx.space.name)} (${C(short(ctx.profile))}) are back.${m.more ? ` <span class="bb-lost">${C(lost.title)}: ${C(lost.why)}.</span>` : ''}</p>${m.more ? '' : '<button type="button" class="dk-btn dk-quiet" data-act="lost" aria-expanded="false">1 couldn’t return</button>'}<button type="button" class="dk-btn" data-act="band-close">OK</button></div>`;
          return;
        }
        if (s === 'download') { r.innerHTML = bubble(ctx); placeBubble(ctx); return; }
        if (s === 'permission') {
          const h = site();
          r.innerHTML = `<div class="bb-prompt" data-f6-region>${K.popover({ label: `Permission request from ${h}`,
            body: `<p class="bb-pop-lead">${icon('mic', 16)} ${C(h)} wants to use your microphone</p><p class="bb-pop-sub">Only in ${C(short(ctx.profile))}.</p>`,
            buttons: { secondary: { label: 'Don’t allow', act: 'mic-no' }, primary: { label: 'Allow', act: 'mic-yes', setting: 'site.permissions', attr: 'aria-label="Allow microphone"' } } })}</div>`;
          ctx.shell.place(r.firstElementChild, { under: 'site' }); // the notice sits under the address row (D4)
          // The prompt itself takes focus (no ring on an answer nobody chose); Tab reaches Don’t allow first, then Allow.
          later(() => r.querySelector('.dk-popover')?.focus());
          return;
        }
        const E = {
          'error-pages': ['Can’t find figma.cm', 'Check the address for a typo. No site answers at figma.cm.', '<button type="button" class="dk-btn dk-quiet" data-act="go-figma">Go to figma.com</button><button type="button" class="dk-btn dk-primary" data-act="retry">Try again</button>'],
          offline: ['You’re offline', 'figma.com will load when you’re back online. Check your Wi-Fi.', '<button type="button" class="dk-btn dk-primary" data-act="retry">Try again</button>'],
          certificate: ['This connection isn’t private', 'Someone may be pretending to be halden-bank.eu. Nothing you typed has been sent.', `<button type="button" class="dk-btn dk-quiet" data-act="details" aria-expanded="${!!m.details}">Details</button><button type="button" class="dk-btn dk-primary" data-act="go-back">Go back</button>${m.details ? '<p class="bb-detail">The certificate expired on 20 Oct. <button type="button" class="dk-link" data-act="unsafe">Continue to halden-bank.eu (not safe)</button></p>' : ''}`],
        }[s];
        r.innerHTML = `<div class="bb-page"><div class="bb-error"><h1 tabindex="-1">${E[0]}</h1><p>${E[1]}</p><p class="bb-acts">${E[2]}</p></div></div>`;
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-dl]'); if (!b) return;
        const h = site(), a = b.dataset.act ?? b.dataset.dl;
        if (a === 'allow-popups') return ctx.settings.set('site.popups', 'allow', { site: h, toast: `Pop-ups allowed on ${h}, in ${short(ctx.profile)} only` });
        if (a === 'open-popup') { ctx.shell.tabs.open({ title: 'Share Onboarding v3', url: 'figma.com/design/k2Pq/Onboarding-v3?share=1', site: 'figma' }); return; }
        if (a === 'band-close') { ctx.root.innerHTML = ''; return; }
        if (a === 'lost') { m.more = true; return draw(); }
        if (a === 'mic-yes') { ctx.settings.set('site.permissions', 'allow', { site: h, toast: `${h} can use the microphone, in ${short(ctx.profile)}` }); ctx.root.innerHTML = ''; return; }
        if (a === 'mic-no') { ctx.settings.set('site.permissions', 'block', { site: h, toast: `Microphone blocked on ${h}. Change it in Site settings.` }); ctx.root.innerHTML = ''; return; }
        if (a === 'all-downloads') return ctx.go(V.dl, { state: 'complete' });
        if (a === 'details') { m.details = !m.details; return draw(); }
        if (a === 'go-figma') { const t = siteTab(ctx, 'figma'); if (t) ctx.shell.tabs.activate(t.id); return; }
        if (a === 'go-back') return ctx.back();
        if (a === 'cancel') { ctx.toast('Download cancelled. Nothing was left on disk.'); return; }
        if (a === 'retry') return ctx.toast('Still no answer. Try again in a moment.');
        if (a === 'finder') return ctx.toast('Shown in Finder');
        if (a === 'unsafe') return ctx.toast('Dunton kept you on the safe page in this prototype.');
      }, { signal: ctx.signal });
      for (const id of ['site.popups', 'site.permissions']) ctx.settings.on(id, () => { if (ctx.state === 'popup') draw(); });
      return {
        setState(s) {
          m.more = false; m.details = false; m.hist.filter = 'all'; m.hist.q = ''; m.hist.clearing = false;
          const page = ['history', 'error-pages', 'offline', 'certificate'].includes(s);
          scene(ctx, HALDEN, page ? null : 'figma');
          ctx.shell.status({ runtimeProblem: s === 'runtime' ? 'Projects not answering' : null });
          const vt = ctx.shell.tabs.list().find(t => t.view === V.browse);
          if (vt) ctx.shell.tabs.update(vt.id, { title: s === 'history' ? 'History' : s === 'certificate' ? 'Privacy error' : s === 'offline' ? 'figma.com' : 'figma.cm' });
          draw();
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && ['popup', 'restore', 'permission', 'download'].includes(ctx.state) && ctx.root.innerHTML) { ctx.root.innerHTML = ''; return true; } return false; },
        unmount() { ctx.shell.status({ runtimeProblem: null }); },
      };
    },
  });

  // ── 05 Extensions ──
  Dunton.view({ ...common, id: V.ext, variant: 'd', name: 'Scope line', tabTitle: 'Extensions',
    states: [{ id: 'none', label: 'None installed' }, { id: 'list', label: 'Installed list' }, { id: 'spaces', label: 'Several spaces, one Profile' },
      { id: 'other', label: 'Space under another Profile (Personal window)' }, { id: 'install', label: 'Install pending · Grammarly into Personal' },
      { id: 'installed', label: 'Installed' }, { id: 'rejected', label: 'Install rejected' }, { id: 'restricted', label: 'Per-site access restricted' },
      { id: 'this-site', label: 'On a site · Extensions on this site' }, { id: 'compat', label: 'Turned off by Dunton (compatibility)' },
      { id: 'migrated', label: 'Brought from Chrome' }, { id: 'components', label: 'Dunton’s own parts' }, { id: 'managed', label: 'Managed Profile · Halden' }],
    quietState: 'list', taskState: 'install',
    slot: { default: 'page', install: 'dialog', rejected: 'dialog', 'this-site': 'overlay' },
    settings: ['ext.siteAccess'], keys: ['Escape'],
    mount(ctx) {
      const m = {};
      const draw = () => {
        const s = ctx.state;
        if (s === 'this-site') { ctx.root.innerHTML = ''; return; }
        if (s === 'install' || s === 'rejected') { ctx.root.innerHTML = installDialog(ctx, s); later(() => ctx.root.querySelector('[data-act="dlg-close"]')?.focus()); return; }
        ctx.root.innerHTML = extensionsPage(ctx, m, s);
        if (s === 'components') later(() => ctx.root.querySelector('[data-own]')?.scrollIntoView({ block: 'nearest' }));
      };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-sw], [data-xmore]'); if (!b) return;
        if (b.dataset.sw) {
          const id = b.dataset.sw, x = ctx.data.extensions.find(y => y.id === id) ?? { name: 'Grammarly' }, n = spacesOf(ctx, ctx.profile.id).length;
          const flip = () => { EX.off.has(id) ? EX.off.delete(id) : EX.off.add(id); draw(); };
          flip(); ctx.announce(`${x.name} ${EX.off.has(id) ? 'off' : 'on'} in all ${n} ${short(ctx.profile)} spaces`);
          return ctx.toast(`${x.name} is ${EX.off.has(id) ? 'off' : 'on'} in all ${n} ${short(ctx.profile)} spaces`, { undo: flip });
        }
        if (b.dataset.xmore) {
          const id = b.dataset.xmore, x = ctx.data.extensions.find(y => y.id === id) ?? { name: 'Grammarly' };
          return ctx.openMenu([{ label: m.open === id ? 'Hide details' : 'Details and site access', act: 'details' }, { label: 'Remove…', act: 'remove' }], { at: b, label: `More for ${x.name}`, onPick(it) {
            if (it.act === 'details') { m.open = m.open === id ? null : id; return draw(); }
            ctx.toast(`${x.name} removed from ${short(ctx.profile)}. Add it again from the Chrome Web Store.`);
          } });
        }
        const a = b.dataset.act;
        if (a === 'profile') return profileMenu(ctx, b, 'extensions', { after: draw });
        if (a === 'spaces') { m.spaces = !m.spaces; return draw(); }
        if (a === 'get') return ctx.go(V.ext, { state: 'install' });
        if (a === 'update') return ctx.toast('No update yet. Dunton checks again tomorrow.');
        if (a === 'dlg-close') return ctx.go(V.ext, { state: 'list' });
        if (a === 'install') return ctx.go(V.ext, { state: 'installed' });
      }, { signal: ctx.signal });
      return {
        setState(s) {
          m.open = s === 'restricted' || s === 'compat' ? 'x-grammarly' : null; m.spaces = s === 'spaces'; m.empty = s === 'none';
          EX.added = s === 'installed';
          const where = ['other', 'install', 'installed', 'rejected'].includes(s) ? 'personal-general' : s === 'managed' ? 'halden-sso' : HALDEN;
          scene(ctx, where, s === 'this-site' ? 'figma' : null);
          draw();
          if (s === 'installed') ctx.toast('Grammarly is on in Personal', { undo: () => { EX.added = false; draw(); } });
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && (ctx.state === 'install' || ctx.state === 'rejected')) { ctx.go(V.ext, { state: 'list' }); return true; } return false; },
      };
    },
  });

  // ── 60 History ──
  Dunton.view({ ...common, id: V.hist, variant: 'd', name: 'Scope line', tabTitle: 'History',
    states: [{ id: 'attributed', label: 'All spaces · attributed rows' }, { id: 'unattributed', label: 'Not in a Project (unattributed)' },
      { id: 'space-filter', label: 'Same-Profile space filter · KYC flow' }, { id: 'project', label: 'Filtered by Project · Onboarding redesign (spans two Profiles)' },
      { id: 'kept', label: 'Kept from history' }, { id: 'glance', label: 'Glance history (search “glance”)' }, { id: 'search', label: 'Search · “octopus”' },
      { id: 'personal', label: 'Personal window · long title' }, { id: 'unavailable', label: 'Temporary Profile unavailability' },
      { id: 'retention', label: 'Retention and deletion' }, { id: 'capture-default', label: 'Scope of capture-by-default · Keep chooser' }],
    quietState: 'attributed', taskState: 'space-filter', slot: 'page',
    settings: ['history.keep'], summonKeys: { 'Meta+Y': 'attributed' }, keys: ['Escape'],
    mount(ctx) {
      const m = { filter: 'all' };
      const hc = historyController(ctx, m);
      return {
        setState(s) {
          Object.assign(m, { filter: { unattributed: 'none', 'space-filter': HALDEN, project: 'project:halden' }[s] ?? 'all', q: { glance: 'glance', search: 'octopus' }[s] ?? '', clearing: s === 'retention', unavailable: s === 'unavailable', unavailableProfile: s === 'unavailable' ? 'halden' : null });
          H.kept.clear(); H.removed.clear();
          scene(ctx, s === 'personal' ? 'personal-general' : s === 'unavailable' ? 'halden-sso' : HALDEN);
          hc.draw();
          if (s === 'retention') later(() => ctx.root.querySelector('.bb-clear h2')?.focus?.()); // an open panel holds focus, as when the person opens it (fix round 2)
          if (s === 'kept') { H.kept.add('h03'); hc.draw(); ctx.toast(keepReceipt(ctx, pj(ctx, 'halden'), 'Your history is unchanged.'), { undo: () => { H.kept.delete('h03'); hc.draw(); } }); }
          if (s === 'capture-default') later(() => { const b = ctx.root.querySelector('[data-more="h07"]'); if (b) keepMenu(ctx, b, { title: 'Week of 26 October', onKeep: p => { H.kept.add('h07'); hc.draw(); ctx.toast(keepReceipt(ctx, p, 'Your history is unchanged.')); } }); });
        },
        update: () => hc.draw(),
        onKey(c) { if (c === 'Escape' && m.q) { m.q = ''; hc.draw(); return true; } return false; },
      };
    },
  });

  // ── 61 Downloads ──
  Dunton.view({ ...common, id: V.dl, variant: 'd', name: 'Scope line', tabTitle: 'Downloads',
    states: [{ id: 'progress', label: 'In progress · the bubble' }, { id: 'complete', label: 'Complete, unattached' }, { id: 'list', label: 'Profile-scoped list · Personal window' },
      { id: 'attached', label: 'Kept in a Project (attached)' }, { id: 'hint', label: 'Open it where you kept it (local hint)' }, { id: 'reopening', label: 'Reopening with no hint' },
      { id: 'unavailable', label: 'Capture space unavailable' }, { id: 'deletion', label: 'Profile deletion · downloads part' }, { id: 'run', label: 'Downloaded by a Run', needsAI: 'acts' },
      { id: 'failed', label: 'Failed' }, { id: 'dangerous', label: 'Dangerous file' }, { id: 'busy', label: 'Busy list (difficult)' }],
    quietState: 'complete', taskState: 'progress', slot: { default: 'page', progress: 'overlay', deletion: 'dialog' },
    settings: ['downloads.folder'], summonKeys: { 'Shift+Meta+J': 'complete' }, keys: ['Escape'],
    mount(ctx) {
      const m = { filter: 'all', q: '' };
      const draw = () => {
        const s = ctx.state;
        if (s === 'progress') { ctx.root.innerHTML = bubble(ctx); placeBubble(ctx); return; }
        if (s === 'deletion') {
          const n = dlRows(ctx, 'complete').length;
          ctx.root.innerHTML = `<div class="bb-dlg"><h2 tabindex="-1">Delete the Profile ${C(short(ctx.profile))}?</h2><p>This also deletes ${C(short(ctx.profile))}’s downloads list (${n} items) and 1 note on where a file was kept.</p><p>Files you kept in Projects stay there. The files themselves stay in your Downloads folder.</p><p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="dlg-delete">Delete ${esc(short(ctx.profile))}…</button><button type="button" class="dk-btn dk-primary" data-act="dlg-close">Keep ${esc(short(ctx.profile))}</button></p></div>`;
          later(() => ctx.root.querySelector('[data-act="dlg-close"]')?.focus());
          return;
        }
        ctx.root.innerHTML = downloadsPage(ctx, m, s);
      };
      // A folder of your own goes through the macOS folder dialog first: only Choose writes (the row's `confirm`).
      const ask = ctx.settings.confirmOf('downloads.folder');
      const folderBtn = () => ctx.root.querySelector('[data-act="folder"]');
      const askFolder = () => {
        ctx.root.querySelector('.bb-setline + .dn-content-region')?.remove();
        const sheet = ctx.contentRegion('system-sheet', { sheet: ask.sheet });
        ctx.root.querySelector('.bb-setline')?.after(sheet);
        later(() => sheet.querySelector(`[data-system-choice]:not([data-system-choice="${ask.yes}"])`)?.focus()); // the safe answer, as Settings does
      };
      ctx.root.addEventListener('input', e => { if (e.target.matches('.bb-search')) { const keep = document.activeElement === e.target; m.q = e.target.value; draw(); if (keep) { const f = ctx.root.querySelector('.bb-search'); f?.focus(); f?.setSelectionRange(f.value.length, f.value.length); } } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const choice = e.target.closest('[data-system-choice]');
        if (choice) {
          choice.closest('.dn-content-region').remove();
          if (choice.dataset.systemChoice === ask.yes) ctx.settings.set('downloads.folder', ask.value, { toast: `${short(ctx.profile)} saves downloads to: ${ctx.settings.labelOf('downloads.folder', ask.value)}` });
          folderBtn()?.focus(); later(() => folderBtn()?.focus());
          return;
        }
        const b = e.target.closest('[data-act], [data-dl], [data-dlmore]'); if (!b) return;
        if (b.dataset.dlmore) return dlRowMenu(ctx, b, b.dataset.dlmore, draw, { hintGone: ctx.state === 'unavailable' });
        const a = b.dataset.act ?? b.dataset.dl;
        if (a === 'profile') return profileMenu(ctx, b, 'downloads', { after: draw });
        if (a === 'dlfilter') return ctx.openMenu([{ heading: `${short(ctx.profile)}’s spaces share one downloads list.` }, { label: 'All spaces', role: 'menuitemradio', checked: m.filter === 'all', v: 'all' }, ...spacesOf(ctx, ctx.profile.id).map(s => ({ label: s.name, role: 'menuitemradio', checked: m.filter === s.id, v: s.id }))], { at: b, label: 'Show downloads from', onPick: it => { m.filter = it.v; draw(); } });
        if (a === 'folder') {
          const v = ctx.settings.get('downloads.folder');
          return ctx.openMenu([{ heading: withSource('Save downloads to', ctx.settings.explain('downloads.folder').source) }, ...ctx.settings.values('downloads.folder').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'downloads.folder' })), 'separator', { label: 'Choose a folder…', act: 'choose-folder' }],
            { at: b, label: 'Save downloads to', onPick: it => (it.act === 'choose-folder' || (it.value === ask.value && v !== ask.value)
              ? askFolder()
              : ctx.settings.set('downloads.folder', it.value, { toast: `${short(ctx.profile)} saves downloads to: ${it.label}` })) });
        }
        if (a === 'all-downloads') return ctx.go(V.dl, { state: 'complete' });
        if (a === 'review-run') return ctx.go('52-lease-audit', {});
        if (a === 'dlg-close') return ctx.go(V.dl, { state: 'complete' });
        if (a === 'dlg-delete') return ctx.toast('Profile deletion is confirmed in Per-Profile isolation. Nothing was deleted here.');
        ctx.toast({ cancel: 'Download cancelled. Nothing was left on disk.', retry: 'Downloading again…', finder: 'Shown in Finder', 'delete-danger': 'Deleted. Nothing was opened.', anyway: 'Dunton still blocks this file in the prototype.' }[a] ?? 'Done');
      }, { signal: ctx.signal });
      ctx.settings.on('downloads.folder', draw);
      return {
        setState(s) {
          m.filter = 'all'; m.q = ctx.input ?? ''; DL.kept.clear(); DL.removed.clear();
          if (['attached', 'hint', 'reopening', 'unavailable'].includes(s)) DL.kept.set(s === 'reopening' ? 'onfido-pricing-2026.pdf' : 'Halden KYC requirements v2.pdf', s === 'reopening' ? 'q1-hiring' : 'halden');
          scene(ctx, s === 'list' ? 'personal-general' : HALDEN, s === 'progress' ? 'figma' : null);
          draw();
          if (s === 'attached') ctx.toast(keepReceipt(ctx, pj(ctx, 'halden'), 'The file stays in Downloads.'), { undo: () => { DL.kept.clear(); draw(); } });
          if (['hint', 'reopening', 'unavailable'].includes(s)) later(() => { const b = ctx.root.querySelector(`[data-dlmore="${s === 'reopening' ? 'onfido-pricing-2026.pdf' : 'Halden KYC requirements v2.pdf'}"]`); if (b) dlRowMenu(ctx, b, b.dataset.dlmore, draw, { hintGone: s === 'unavailable' }); });
        },
        update: draw,
        onKey(c) { if (c === 'Escape' && (ctx.state === 'progress' || ctx.state === 'deletion')) { ctx.go(V.dl, { state: 'complete' }); return true; } return false; },
      };
    },
  });

  // ── 62 Library (UX build 8: the Library panel; the ⌘D bookmark states stay) ──
  Dunton.view({ ...common, id: V.lib, variant: 'd', name: 'Scope line',
    states: [{ id: 'placement', label: 'Library, beside the page' }, { id: 'expanded', label: 'Expanded in place · search, filter and selection kept' }, { id: 'first', label: 'First bookmark (Halden, none yet)' }, { id: 'save', label: 'Save confirmed (⌘D)' },
      { id: 'already', label: 'Already bookmarked' }, { id: 'empty', label: 'Empty (Halden, nothing kept)' }, { id: 'search', label: 'Search · “pricing” · Search Downloads line' },
      { id: 'capture', label: 'Keep in a Project (the crossing)' }, { id: 'badge', label: 'Also kept in a Project' }, { id: 'resurface', label: 'Brought back from your bookmarks (opt-in)' },
      { id: 'hygiene', label: 'Tidy up' }, { id: 'repair', label: 'A note couldn’t be saved' }, { id: 'trash', label: 'Trash and deletion' }, { id: 'export', label: 'Export' }],
    quietState: 'placement', taskState: 'save', summonState: 'placement', // the Library doors (Browser menu, space menus, ⌘K) summon with no state
    slot: { default: 'side-panel', first: 'overlay', save: 'overlay', already: 'overlay', resurface: 'band', export: 'dialog' },
    settings: ['bookmarks.search'], summonKeys: { 'Meta+D': 'save', 'Alt+Meta+B': 'placement' }, keys: ['Escape', 'Enter'],
    mount(ctx) {
      const m = {};
      const placeStar = () => { const el = ctx.root.querySelector('.bb-star'); if (el) ctx.shell.place(el, { from: 'bookmark', beside: true, width: 320 }); }; // from the star (ux7); beside the column in the Sidebar
      // Expand widens the panel in place (ctx.root is the side-panel slot; the frame reads --dn-panel-w from it, frame.css).
      // The page never drops under 520 px, so the width is capped by the window. The frame re-places when the page box resizes.
      const PANEL = ['placement', 'expanded', 'empty', 'search', 'capture', 'badge', 'hygiene', 'repair', 'trash'];
      const width = () => { if (m.wide && PANEL.includes(ctx.state)) ctx.root.style.setProperty('--dn-panel-w', `${Math.min(860, ctx.windowSize.width - 560)}px`); else ctx.root.style.removeProperty('--dn-panel-w'); };
      const draw = () => {
        const s = ctx.state;
        width();
        if (s === 'first' || s === 'save' || s === 'already') { ctx.root.innerHTML = starBubble(ctx, m, s); placeStar(); return; }
        if (s === 'resurface') {
          const b = bookmarksOf(ctx).find(x => x.id === 'bs-2');
          ctx.root.innerHTML = `<div class="bb-band bb-band-profile" data-f6-region><p>${mark(ctx.profile, 16)} From your bookmarks: “${C(b.title)}”, saved next to this page in ${C(b.folder)}.</p><button type="button" class="dk-btn" data-act="open-bk">Open</button>${inProject(ctx) ? `<button type="button" class="dk-btn dk-quiet" data-act="keep-bk">Keep in ${C(pj(ctx, 'halden').name)}</button>` : ''}<button type="button" class="dk-iconbtn" data-act="band-close" aria-label="Close">${icon('close')}</button></div>`;
          return;
        }
        if (s === 'export') {
          const rows = [['Folders, titles, links and their order', 'exact'], ['Notes and Collections', 'left out'], ['What you’ve read', 'left out'], ['What you kept in Projects', 'left out: it lives in the Project']];
          ctx.root.innerHTML = `<div class="bb-dlg"><h2 tabindex="-1">Export ${C(short(ctx.profile))}’s bookmarks</h2><p>One file, bookmarks.html, that any browser can open.</p><dl class="bb-fields">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl><p data-text="meta">A file that keeps notes and Collections too isn’t available in this version.</p><p class="bb-acts"><button type="button" class="dk-btn dk-quiet" data-act="dlg-close">Cancel</button><button type="button" class="dk-btn dk-primary" data-act="export">Export bookmarks.html</button></p></div>`;
          return;
        }
        const keepFocus = document.activeElement?.matches?.('.bb-search') && ctx.root.contains(document.activeElement);
        ctx.root.innerHTML = libraryPanel(ctx, m, s);
        if (keepFocus) { const i = ctx.root.querySelector('.bb-search'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
      };
      const keepBk = (b, p) => { BK.kept.set(b.id, p.id); draw(); ctx.toast(keepReceipt(ctx, p, 'Your bookmark stays here.'), { undo: () => { BK.kept.delete(b.id); draw(); } }); };
      ctx.root.addEventListener('input', e => { if (e.target.matches('.bb-search')) { m.q = e.target.value; m.sel = null; draw(); } }, { signal: ctx.signal });
      const refocus = sel => later(() => ctx.root.querySelector(sel)?.focus());
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-lb], [data-bkmore]'); if (!b) return;
        const all = ctx.data.bookmarks?.[ctx.profile.id] ?? [];
        if (b.dataset.lb) { m.sel = m.sel === b.dataset.lb ? null : b.dataset.lb; draw(); return refocus(`[data-lb="${b.dataset.lb}"]`); } // a tap selects; the bar under the list holds the verbs
        if (b.dataset.bkmore) {
          const x = all.find(y => y.id === b.dataset.bkmore), kept = keptOf(ctx, x), home = pj(ctx, ctx.project?.id ?? 'halden');
          return ctx.openMenu([{ label: 'Open in new tab', act: 'new' }, ...(inProject(ctx) ? (kept ? [{ heading: `Also kept in ${kept.name}` }] : [{ label: `Keep in ${home.name}`, act: 'keep' }, { label: 'Keep in another Project…', act: 'keep-other' }]) : []), 'separator', { label: 'Add note', act: 'note' }, { label: 'Move to folder…', act: 'move' }, { label: 'Delete', act: 'trash' }],
            { at: b, label: `More for ${x.title}`, onPick(it) {
              if (it.act === 'keep') return keepBk(x, home);
              if (it.act === 'keep-other') return later(() => keepMenu(ctx, b, { title: x.title, onKeep: p => keepBk(x, p) }));
              if (it.act === 'trash') { BK.trashed.add(x.id); draw(); return ctx.toast('Moved to Trash for 30 days', { undo: () => { BK.trashed.delete(x.id); draw(); } }); }
              if (it.act === 'new') { ctx.shell.tabs.open({ title: x.title, url: x.url, site: x.site }, { background: true }); return; }
              ctx.toast(it.act === 'note' ? `Type a note: it stays with the bookmark in ${short(ctx.profile)}` : 'Choose a folder');
            } });
        }
        const a = b.dataset.act, sel = keptThings(ctx).find(t => t.id === m.sel);
        if (a === 'close') return ctx.close();
        if (a === 'expand') { m.wide = !m.wide; draw(); return refocus('[data-act="expand"]'); }
        if (a === 'all') { m.all = !m.all; m.sel = null; draw(); return refocus('[data-act="all"]'); }
        if (a === 'lb-filter') {
          const cur = lbFilters(ctx).some(([id]) => id === m.filter) ? m.filter : 'all';
          return ctx.openMenu(lbFilters(ctx).map(([id, label]) => ({ label, role: 'menuitemradio', checked: id === cur, act: id })), { at: b, label: 'Show', onPick(it) { m.filter = it.act; m.sel = null; draw(); refocus('[data-act="lb-filter"]'); } });
        }
        if (a === 'open' && sel) { if (sel.space && sel.space.id !== ctx.space?.id) ctx.shell.spaces.activate(sel.space.id); return sel.open?.(ctx); }
        if (a === 'glance' && sel) return ctx.summon('31-inline-glance');
        if (a === 'dl-search') return ctx.go(V.dl, { state: 'complete', input: m.q });
        if (a === 'folder') { const first = ctx.state === 'first', cur = m.folder ?? (first ? 'Bookmarks bar' : 'Halden'); return ctx.openMenu(starFolders(ctx, first).map(f => ({ label: f, role: 'menuitemradio', checked: f === cur })), { at: b, label: 'Folder', onPick: it => { m.folder = it.label; draw(); ctx.root.querySelector('[data-act="folder"]')?.focus(); } }); }
        if (a === 'more') {
          const on = !!ctx.settings.get('bookmarks.search');
          const mine = bookmarksOf(ctx), dead = mine.filter(x => x.dead).length, dup = mine.filter(x => x.duplicateOf).length, src = ctx.settings.explain('bookmarks.search').source;
          return ctx.openMenu([...(src ? [{ heading: `Find bookmarks as I type an address · ${src}` }] : []), { label: 'Find bookmarks as I type an address', role: 'menuitemcheckbox', checked: on, setting: 'bookmarks.search', act: 'search' }, 'separator',
            ...(dead || dup ? [{ label: 'Tidy up bookmarks…', note: [dead ? `${dead} links don’t open` : '', dup ? `${dup} saved twice` : ''].filter(Boolean).join(' · '), act: 'tidy' }] : []), { label: 'Export bookmarks…', act: 'export' }, { label: 'Open Trash', act: 'trash' }],
            { at: b, label: 'Library menu', onPick(it) {
              if (it.act === 'search') return ctx.settings.set('bookmarks.search', !on, { toast: on ? 'Bookmarks won’t show as you type an address' : 'Bookmarks show as you type an address' });
              if (it.act === 'export') return ctx.go(V.lib, { state: 'export' });
              if (it.act === 'tidy') { m.tidy = true; m.trash = false; return draw(); }
              m.trash = true; m.tidy = false; draw();
            } });
        }
        if (a === 'back-tree') { m.tidy = false; m.trash = false; return draw(); }
        if (a === 'tidy-remove') { BK.trashed.add(b.dataset.b); draw(); return ctx.toast('Moved to Trash for 30 days', { undo: () => { BK.trashed.delete(b.dataset.b); draw(); } }); }
        if (a === 'untrash') { BK.trashed.delete(b.dataset.b); return draw(); }
        if (a === 'delete-all') { ctx.toast('Deleted: the bookmark and its note. This can’t be undone.'); return; }
        if (a === 'repair') { m.repair = null; draw(); return ctx.toast('Note saved'); }
        if (a === 'done') return ctx.go(V.lib, { state: 'placement' });
        if (a === 'bk-remove') { ctx.toast('Bookmark removed'); return ctx.go(V.lib, { state: 'placement' }); }
        if (a === 'index-on' || a === 'index-no') { BK.indexAsked = true; draw(); return ctx.toast(a === 'index-on' ? 'Pages you bookmark are searched on this Mac only' : 'Only titles and addresses are searched'); }
        if (a === 'open-bk') { const x = all.find(y => y.id === 'bs-2'); const t = siteTab(ctx, x.site); if (t) ctx.shell.tabs.activate(t.id); return; }
        if (a === 'keep-bk') return keepBk(all.find(y => y.id === 'bs-2'), pj(ctx, 'halden'));
        if (a === 'band-close') { ctx.root.innerHTML = ''; return; }
        if (a === 'dlg-close') return ctx.go(V.lib, { state: 'placement' });
        if (a === 'export') { ctx.toast('Saved bookmarks.html to Downloads'); return ctx.go(V.lib, { state: 'placement' }); }
      }, { signal: ctx.signal });
      ctx.settings.on('bookmarks.search', draw);
      return {
        setState(s) {
          Object.assign(m, { q: s === 'search' ? 'pricing' : '', filter: 'all', sel: null, all: false, wide: s === 'expanded', tidy: s === 'hygiene', trash: s === 'trash', repair: s === 'repair' ? 'bs-4' : null, folder: null });
          BK.kept.clear(); BK.trashed.clear(); if (s === 'trash') BK.trashed.add('bs-7'); BK.indexAsked = false;
          const halden = s === 'first' || s === 'empty';
          scene(ctx, halden ? 'halden-sso' : HALDEN, halden ? 'confluence' : s === 'already' || s === 'resurface' ? 'persona' : 'linear');
          if (s === 'expanded') m.sel = keptThings(ctx).find(t => t.kind === 'decision')?.id ?? null; // the wide frame shows a picked row
          draw();
          if (s === 'capture') keepBk(bookmarksOf(ctx).find(x => x.id === 'bs-2'), pj(ctx, 'halden'));
          if (s === 'trash') ctx.toast('Moved to Trash for 30 days', { undo: () => { BK.trashed.clear(); draw(); } });
          if (s === 'save') ctx.announce(`Bookmarked in Halden. Saved in ${short(ctx.profile)}.`);
        },
        update: draw,
        onKey(c) {
          if (c === 'Escape' || (c === 'Enter' && ['save', 'first', 'already'].includes(ctx.state) && ctx.root.contains(document.activeElement) && document.activeElement.matches('input'))) {
            if (['save', 'first', 'already', 'export', 'resurface'].includes(ctx.state)) { ctx.go(V.lib, { state: 'placement' }); return true; }
          }
          return false;
        },
        unmount() { ctx.root.style.removeProperty('--dn-panel-w'); }, // the slot is shared with every other side panel
      };
    },
  });
  // ⌘K "Library" (UX build 8: the Library has no resting icon; its doors are the space menus and this command).
  Dunton.command({ id: 'fable-bb:library', label: 'Library', need: ['everything I kept', 'my bookmarks', 'what I kept in this Profile', 'kept pages and files', 'open the Library'], run: ctx => ctx.go(V.lib, { state: 'placement' }) });

  // ── 63 Bangs ──
  const BANG_Q = { typed: '!w octopus', 'first-use': '!jira MOB-88', unknown: '!wz octopus', literal: '!!w octopus', url: 'en.wikipedia.org/wiki/Octopus', shelf: '!', broken: '!old octopus', as: '!as Client A !gh passkey step-up', explain: '' };
  Dunton.view({ ...common, id: V.bang, variant: 'd', name: 'Scope line',
    states: [{ id: 'typed', label: 'Typed bang · !w octopus' }, { id: 'first-use', label: 'First use of your own bang' }, { id: 'unknown', label: 'Unknown or ambiguous bang' },
      { id: 'literal', label: 'Literal escape · !!' }, { id: 'url', label: 'URL-shaped input' }, { id: 'shelf', label: 'My Bangs shelf' }, { id: 'create', label: 'New bang' },
      { id: 'broken', label: 'Broken bang' }, { id: 'as', label: '!as · open as a Sign-in' }, { id: 'explain', label: 'After navigation · how you got here' }],
    quietState: 'typed', taskState: 'typed', slot: { default: 'overlay', create: 'dialog' },
    settings: ['search.engine'], keys: ['Enter', 'Alt+Enter', 'Escape', 'ArrowDown', 'ArrowUp'],
    mount(ctx) {
      const m = { q: '', sel: 0 };
      const placeDrop = () => { const box = ctx.root.querySelector('.bb-drop'), r = ctx.shell.address.rect(); if (!box || !r) return; const left = r.left ?? r.x, top = (r.bottom ?? (r.y + r.height)) + 4; const w = Math.min(Math.max(r.width + 2, 520), ctx.windowSize.width - left - 12); Object.assign(box.style, { left: `${left - 1}px`, top: `${top}px`, width: `${w}px`, maxHeight: `${ctx.windowSize.height - top - 16}px` }); };
      const draw = () => {
        const s = ctx.state;
        if (s === 'create') { ctx.root.innerHTML = bangDialog(ctx, m); return; }
        if (s === 'explain') {
          const t = ctx.shell.tabs.list().find(x => x.id === ctx.shell.tabs.activeId());
          ctx.root.innerHTML = `<div class="bb-pop bb-explain" data-f6-region role="region" aria-label="How you got here"><p class="bb-pop-lead">How you got here</p><p>Address: built by <b>!w</b> from “octopus”.</p><p>Space: ${C(ctx.space.name)}, where you typed it. The bang chose the site, not the space.</p><p class="bb-acts bb-end"><button type="button" class="dk-btn" data-act="close">OK</button></p></div>`;
          later(() => place(ctx, ctx.root.querySelector('.bb-explain'), ctx.shell.anchor('site'), { width: 400 }));
          return t;
        }
        ctx.root.innerHTML = bangDrop(ctx, m); placeDrop();
      };
      const open = (url, title, site) => { ctx.shell.tabs.open({ title, url, site }); ctx.shell.address.restoreText(); };
      const accept = alt => {
        const x = parseBang(ctx, m.q);
        if (x.kind === 'bang' && !alt && m.sel === 0) { BG.seen.add(x.route.bang); const site = { '!w': 'wikipedia', '!wiki': 'wikipedia', '!yt': 'youtube', '!gh': 'github', '!jira': 'jira', '!hal': 'linear' }[x.route.bang]; return open(x.route.url.replace('%s', encodeURIComponent(x.text)), `${x.text} - ${x.route.name}`, site); }
        if (x.kind === 'url') return open(x.q, x.q, null);
        const text = x.kind === 'bang' ? `${x.route.bang} ${x.text}` : x.kind === 'literal' ? x.text : x.q ?? x.text ?? m.q;
        return open(`google.com/search?q=${encodeURIComponent(text)}`, `${text} - ${engine(ctx)} Search`, null);
      };
      ctx.root.addEventListener('input', e => { const f = e.target.dataset.f; if (f) { m.form = { ...(m.form ?? { bang: '!conf', url: 'https://halden.atlassian.net/wiki/search?text=%s' }), [f]: e.target.value }; const st = ctx.root.querySelector('.bb-check'); const keep = e.target; draw(); const again = ctx.root.querySelector(`[data-f="${f}"]`); again?.focus(); again?.setSelectionRange(keep.value.length, keep.value.length); return st; } }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act]'); if (!b) return;
        const a = b.dataset.act, x = parseBang(ctx, m.q);
        if (a === 'go-bang') { m.sel = 0; return accept(false); }
        if (a === 'search') return open(`google.com/search?q=${encodeURIComponent(b.dataset.text)}`, `${b.dataset.text} - ${engine(ctx)} Search`, null);
        if (a === 'go-url') return accept(false);
        if (a === 'pin') { BG.pinned = x.route.bang; draw(); return ctx.toast(`${x.route.bang} pinned in ${short(ctx.profile)}`, { undo: () => { BG.pinned = null; draw(); } }); }
        if (a === 'off') { const bang = x.route.bang; BG.off.add(bang); draw(); return ctx.toast(`${bang} is off in ${short(ctx.profile)}. Your words go to ${engine(ctx)} instead.`, { undo: () => { BG.off.delete(bang); draw(); } }); }
        if (a === 'engine') {
          const v = ctx.settings.get('search.engine');
          return ctx.openMenu([{ heading: `Search with · ${ctx.settings.explain('search.engine').source}` }, ...ctx.settings.values('search.engine').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'search.engine' }))],
            { at: b, label: 'Search with', onPick: it => ctx.settings.set('search.engine', it.value, { toast: `${short(ctx.profile)} searches with ${it.label} now` }) });
        }
        if (a === 'use') { m.q = `${b.dataset.bang} `; ctx.shell.address.setText(m.q); ctx.shell.address.focus(); return draw(); }
        if (a === 'new-bang' || a === 'fix') return ctx.go(V.bang, { state: 'create' });
        if (a === 'signins') return ctx.toast('Sign-ins in Studio: Admin, Client A, Viewer');
        if (a === 'dlg-close') return ctx.go(V.bang, { state: 'shelf' });
        if (a === 'save-bang') { ctx.toast(`${m.form?.bang ?? '!conf'} saved in ${short(ctx.profile)}`); return ctx.go(V.bang, { state: 'shelf' }); }
        if (a === 'close') { ctx.root.innerHTML = ''; return; }
      }, { signal: ctx.signal });
      ctx.shell.address.on('input', e => { if (ctx.state === 'create' || ctx.state === 'explain') return; m.q = e.target.value; m.sel = 0; draw(); });
      ctx.shell.address.onMove(() => { if (ctx.state !== 'create' && ctx.state !== 'explain') { if (m.q) ctx.shell.address.setText(m.q); placeDrop(); } });
      ctx.settings.on('search.engine', draw);
      return {
        setState(s) {
          m.q = BANG_Q[s] ?? ''; m.sel = 0; m.form = null; m.firstUse = s === 'first-use';
          BG.off.clear(); BG.pinned = null; BG.seen.clear();
          if (s === 'explain') {
            scene(ctx, HALDEN, null);
            const t = siteTab(ctx, 'wikipedia') ?? null;
            if (t) ctx.shell.tabs.select(t.id); else ctx.shell.tabs.open({ ...ARTICLE.wikipedia });
            ctx.shell.address.restoreText();
          } else {
            scene(ctx, HALDEN, 'figma');
            if (s !== 'create') ctx.shell.address.setText(m.q);
          }
          draw();
        },
        update: draw,
        onKey(c) {
          const s = ctx.state; if (s === 'create' || s === 'explain') { if (c === 'Escape') { ctx.root.innerHTML = ''; return s === 'explain'; } return false; }
          if (c === 'ArrowDown' || c === 'ArrowUp') { const x = parseBang(ctx, m.q); if (x.kind !== 'bang') return false; m.sel = c === 'ArrowDown' ? 1 : 0; draw(); return true; }
          if (c === 'Enter' || c === 'Alt+Enter') { if (!m.q || document.activeElement !== ctx.shell.address.input()) return false; accept(c === 'Alt+Enter'); return true; }
          if (c === 'Escape') { ctx.root.innerHTML = ''; ctx.shell.address.restoreText(); m.q = ''; return true; }
          return false;
        },
        unmount() { ctx.shell.address.restoreText(); },
      };
    },
  });

  // ── 70 Reading view ──
  Dunton.view({ ...common, id: V.lens, variant: 'd', name: 'Scope line', tabTitle: 'Reading view', tab: 'current',
    states: [{ id: 'unavailable', label: 'Not available · figma.com' }, { id: 'rendering', label: 'Reading the page once' }, { id: 'rendered', label: 'Rendered · Return to original' },
      { id: 'split', label: 'Split · original beside Reading view' }, { id: 'anchored', label: 'Anchored · back to the original' }, { id: 'hn', label: 'Rendered · Hacker News thread' },
      { id: 'navigated', label: 'Navigated away · nothing kept' }, { id: 'captured', label: 'Kept in a Project' }],
    quietState: 'rendered', taskState: 'rendered', slot: { default: 'page', unavailable: 'band', navigated: 'overlay' },
    settings: ['reading.appearance'], notOffered: { 'reading.offer': 'not the picked Reading view (70-lens.g offers it)' }, summonKeys: { 'Control+Meta+R': 'rendered' }, keys: ['Escape', 'Control+Meta+R'],
    mount(ctx) {
      let art = null;
      const draw = () => {
        const s = ctx.state;
        if (s === 'unavailable') { ctx.root.innerHTML = `<div class="bb-band" data-f6-region><p>Reading view isn’t available on ${C('figma.com')}: this kind of page has no article to read.</p></div>`; return; }
        if (s === 'navigated') { ctx.root.innerHTML = ''; return; }
        art = lensPage(ctx, s);
      };
      const back = () => { const t = siteTab(ctx, 'wikipedia'); if (t) ctx.shell.tabs.activate(t.id); else ctx.shell.tabs.open({ ...(ctx.state === 'hn' ? ARTICLE.hn : ARTICLE.wikipedia) }); };
      ctx.root.addEventListener('click', e => {
        const b = e.target.closest('[data-act], [data-h], [data-orig]'); if (!b) return;
        if (b.dataset.h) { art?.querySelectorAll('h2, h3')[+b.dataset.h]?.scrollIntoView({ block: 'start' }); return; }
        if (b.dataset.orig) { ctx.go(V.lens, { state: 'split' }); return; }
        const a = b.dataset.act;
        if (a === 'return') return back();
        if (a === 'split') return ctx.go(V.lens, { state: ctx.state === 'split' ? 'rendered' : 'split' });
        if (a === 'tone') {
          const v = ctx.settings.get('reading.appearance');
          return ctx.openMenu([{ heading: `Reading view colours · ${ctx.settings.explain('reading.appearance').source}` }, ...ctx.settings.values('reading.appearance').map(o => ({ label: o.label, role: 'menuitemradio', checked: v === o.value, value: o.value, setting: 'reading.appearance' }))],
            { at: b, label: 'Reading view colours', onPick: it => ctx.settings.set('reading.appearance', it.value, { toast: `Reading view colours: ${it.label}, in ${short(ctx.profile)}` }) });
        }
        if (a === 'lens-menu') {
          const p = ctx.project;
          return ctx.openMenu([{ heading: 'Read once, for this page only · recorded 15:12' }, ...(inProject(ctx) && p ? [{ label: `Keep in ${p.name}`, act: 'keep' }] : []), ...(ctx.ai.on('lens') ? [{ label: 'Ask about this page', act: 'ask' }] : [])],
            { at: b, label: 'Reading view menu', onPick(it) {
              if (it.act === 'keep') { LN.kept = true; draw(); return ctx.toast(keepReceipt(ctx, p, 'Reading view still closes when you leave.'), { undo: () => { LN.kept = false; draw(); } }); }
              ctx.toast('Your question opens beside the article');
            } });
        }
      }, { signal: ctx.signal });
      ctx.settings.on('reading.appearance', () => { const el = ctx.root.querySelector('.bb-lens'); if (el) el.className = el.className.replace(/bb-tone-\S+/, `bb-tone-${ctx.settings.get('reading.appearance')}`); });
      return {
        setState(s) {
          LN.kept = s === 'captured';
          const page = !['unavailable', 'navigated'].includes(s);
          scene(ctx, HALDEN, page ? null : 'figma');
          draw();
          if (s === 'captured' && ctx.project) ctx.toast(keepReceipt(ctx, ctx.project, 'Reading view still closes when you leave.'), { undo: () => { LN.kept = false; draw(); } });
          if (s === 'navigated') { ctx.announce('Reading view closed. Nothing was kept.'); ctx.toast('Reading view closed. Nothing was kept.'); }
          if (s === 'rendered' || s === 'hn') later(() => ctx.root.querySelector('.bb-lens-head .dk-btn')?.focus());
        },
        update: draw,
        onKey(c) { if ((c === 'Escape' || c === 'Control+Meta+R') && !['unavailable', 'navigated'].includes(ctx.state)) { back(); return true; } return false; },
      };
    },
  });
})();
