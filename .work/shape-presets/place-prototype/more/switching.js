'use strict';
/* ------------------------------------------------------------------ *
 * Moving between spaces (founder, LOG 2026-11-05).                     *
 * The line: a Profile's spaces in the order you set. Banking is never  *
 * on it. A two-finger swipe (or a mouse drag) walks it: over the tab   *
 * column in Vertical tabs and Sidebar only, over the space label in    *
 * Tab strip and One row. ⌃⌘[ and ⌃⌘] do the same. All spaces (⌘⇧\,    *
 * the space menu, ⌘K) lays every line out as cards with pictures.      *
 * Three browser-wide settings (Settings › Moving between spaces):      *
 * sub-spaces, the end of a Profile, and windows (asked in onboarding). *
 * Swipe and All spaces are reused from .work/space-switching/compare.  *
 * ------------------------------------------------------------------ */

/* Browser-wide, not per Profile, so they live outside S: a guide step's fresh S keeps them. */
const MOVE = { sub: 'stop', edge: 'free', win: 'all' };
const MOVE_CHOICES = {
  sub: [['stop', 'A stop on the line', 'Thesis › Sources is its own stop, right after Thesis.'],
    ['parent', 'Only from their parent', 'Swiping skips sub-spaces. Open one from its parent or from All spaces.']],
  edge: [['free', 'Cross freely', 'Swiping goes on into Work. Its colour covers the window for a second, with its sign-in.'],
    ['cross', 'Cross on a second swipe', 'The first swipe stops on “Continue to Work ›”. A second swipe crosses.'],
    ['stop', 'Stop', 'Swiping stays inside one Profile. Its last space says so, with All spaces.']],
  win: [['all', 'One window for everything', 'Personal, Work and every space share one window.'],
    ['profile', 'One window per Profile', 'Personal and Work each keep a window. Crossing brings the other forward.'],
    ['space', 'One window per space', 'Each space has its own window. Going to a space brings it forward.']],
};
/* How a Profile shows itself at the moment you cross into it: its colour and whose sign-in it is. */
const MV_PF = { personal: { tint: '#E4599B', mark: 'P', who: 'alex@mail.example' }, work: { tint: '#2F7FA8', mark: 'W', who: 'alex@harbourstudio.example' },
  banking: { tint: '#123C69', mark: 'B', who: 'Northwind Bank' } };
const mvPf = pid => MV_PF[pid] || { tint: '#6B5B49', mark: S.profiles[pid].name[0], who: `${S.profiles[pid].name} sign-ins` };
const pfName = pid => S.profiles[pid].name;
/* What changed since you were there, for the sample spaces (All spaces cards). */
const MV_SINCE = { lenses: 'Since Tuesday: 2 pages kept', drawings: 'Since yesterday: 1 drawing changed', 'w-general': 'Since this morning: 3 new messages' };
const mvReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- The line ---------------- */
/* Banking is never on the line: a space of the Banking Profile, a Banking kit, or the sample “Bank” (it holds a bank before it has its own Profile). */
const mvBank = id => { const sp = S.spaces[id]; return !!sp && (sp.kit === 'banking' || !!(S.profiles[sp.profile] || {}).banking || id === 'bank'); };
const mvLined = () => Object.keys(S.profiles).filter(pid => !S.profiles[pid].banking);
/* A Profile's spaces in the order you set (drag in All spaces); a sub-space sits right after its parent. */
function mvOrder(pid) {
  S.spOrder = S.spOrder || {};
  const ids = spacesOf(pid).filter(id => !mvBank(id));
  const kept = (S.spOrder[pid] || []).filter(id => ids.includes(id) && !S.spaces[id].parent);
  const tops = [...kept, ...ids.filter(id => !S.spaces[id].parent && !kept.includes(id))];
  const out = []; tops.forEach(id => { out.push(id); ids.filter(x => S.spaces[x].parent === id).forEach(x => out.push(x)); });
  return out.concat(ids.filter(id => !out.includes(id)));
}
const mvOwnLine = pid => mvOrder(pid).filter(id => MOVE.sub === 'stop' || !S.spaces[id].parent);
/* With “Cross freely” Personal's line runs on into Work's. */
function mvLine(pid) {
  if ((S.profiles[pid] || {}).banking) return [];
  return MOVE.edge === 'free' ? mvLined().flatMap(mvOwnLine) : mvOwnLine(pid);
}
function mvPosOf(id) {
  const sp = S.spaces[id]; const line = mvLine(sp.profile);
  let i = line.indexOf(id); if (i < 0 && sp.parent) i = line.indexOf(sp.parent);
  return { i, n: line.length, line };
}
const mvNext = (id, dir) => { if (mvBank(id)) return null; const { i, line } = mvPosOf(id); return i < 0 ? null : line[i + dir] || null; };
/* Only with “Cross on a second swipe”: the space across the Profile edge (never Banking). */
function mvAcross(id, dir) {
  if (MOVE.edge !== 'cross' || mvBank(id)) return null;
  const L = mvLined(); const other = L[L.indexOf(S.spaces[id].profile) + dir]; if (!other) return null;
  const line = mvOwnLine(other); return (dir > 0 ? line[0] : line[line.length - 1]) || null;
}
const mvPosText = id => { const p = mvPosOf(id); return p.i < 0 ? '' : `${p.i + 1} of ${p.n}`; };

/* ---------------- Windows ---------------- */
/* The windows open now: spaces (one window per space) or Profiles (one window per Profile). Seeded so the list is not trivial. */
function mvWins() {
  if (!S.wins) S.wins = [S.space, 'thesis', 'harbor'].filter((id, i, a) => S.spaces[id] && a.indexOf(id) === i);
  S.wins = [S.space, ...S.wins.filter(id => id !== S.space && S.spaces[id])];
  return S.wins;
}
const mvWinTitle = () => MOVE.win === 'profile' ? pfName(S.profile) : spaceLabel();
function mvWinState(id) {
  if (MOVE.win === 'all') return '';
  if (id === S.space) return 'This window';
  if (MOVE.win === 'space') return mvWins().includes(id) ? 'In another window' : 'No window';
  const pid = S.spaces[id].profile; return pid === S.profile ? '' : `In the ${pfName(pid)} window`;
}
hook('browserMenu', () => {
  if (MOVE.win === 'all') return '';
  const tick = on => `<span style="width:15px;text-align:center;color:var(--primary)">${on ? '✓' : ''}</span>`;
  const rows = MOVE.win === 'space'
    ? mvWins().map(id => `<button class="mi" data-act="as-go" data-s="${id}">${tick(id === S.space)}<span>${esc(spaceName(id))} · ${esc(pfName(S.spaces[id].profile))}</span></button>`)
    : mvLined().map(pid => `<button class="mi" data-act="go-profile" data-p="${pid}">${tick(pid === S.profile)}<span>${esc(pfName(pid))}</span></button>`);
  return `<div class="hr"></div><h3>Windows</h3>${rows.join('')}`;
});

/* ---------------- Going to a space: the effects that follow ---------------- */
let MVFX = {}; let mvAt = null;
hook('space', id => {
  const from = mvAt; mvAt = id;
  if (!from || from === id || !S.spaces[from]) return;
  const v = $('#view'); if (v && !mvReduced()) MVFX.fade = v.innerHTML;
  const fp = S.spaces[from].profile, tp = S.spaces[id].profile;
  if (MOVE.win === 'space') { const had = mvWins().includes(id); S.wins = [id, ...S.wins.filter(x => x !== id)]; MVFX.win = had ? `${spaceLabel()} · its window comes forward` : `${spaceLabel()} · opens in its own window`; }
  else if (MOVE.win === 'profile') { if (fp !== tp) MVFX.win = `The ${pfName(tp)} window comes forward`; }
  else if (fp !== tp) MVFX.cross = tp;
});
/* Go to a space on purpose (All spaces, the Windows list): a Banking space asks for Touch ID. */
function mvGo(id) {
  closeFloating(); S.allsp = null; S.edge = null; S.pal = null;
  if (id !== S.space) switchSpace(id);
  if (mvBank(id)) S.locked = id;
  mark('mv-go');
}
ACT['as-go'] = el => mvGo(el.dataset.s);
function mvCap(text) {
  const c = document.createElement('div'); c.className = 'mvcap'; c.textContent = text;
  $('#win').appendChild(c); setTimeout(() => c.remove(), 2300);
}
function mvCrossShow(pid) {
  const p = mvPf(pid); const d = document.createElement('div'); d.className = 'mvcross'; d.style.setProperty('--pt', p.tint);
  d.innerHTML = `<div><span class="pmark">${p.mark}</span><b>${esc(pfName(pid))}</b><small>Signed in as ${esc(p.who)}</small></div>`;
  $('#win').appendChild(d); setTimeout(() => d.remove(), mvReduced() ? 900 : 1300);
}
hook('after', () => {
  mvAt = S.space;
  // The window title: the Profile (one window per Profile) or the space (one window per space).
  if (MOVE.win !== 'all') { const l = $('#frame .lights'); if (l) l.insertAdjacentHTML('afterend', `<span class="wtitle">${esc(mvWinTitle())}</span>`); }
  if (MVFX.fade) { const c = $('#frame .content'); if (c) { const d = document.createElement('div'); d.className = 'mvfade'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = `<div class="view">${MVFX.fade}</div>`; c.appendChild(d); setTimeout(() => d.remove(), 300); } }
  if (MVFX.slide) { const ln = mvLaneEl(); if (ln) { ln.style.setProperty('--mvfrom', `${MVFX.slide * 36}px`); ln.classList.add('mvin'); } }
  if (MVFX.win) { const w = $('#win'); w.classList.remove('mvswap'); void w.offsetWidth; w.classList.add('mvswap'); setTimeout(() => w.classList.remove('mvswap'), 600); mvCap(MVFX.win); }
  if (MVFX.cross) mvCrossShow(MVFX.cross);
  MVFX = {};
  if (G_MV.on) mvBind();
  // All spaces: pictures fit their card, the field takes focus; the end-of-line card sits by the column or the label.
  document.querySelectorAll('#frame .aspic').forEach(p => { const inn = p.firstElementChild; if (inn) inn.style.setProperty('--ts', p.clientWidth / 1200); });
  if (S.allsp) { const f = $('#asFind'); const box = $('#frame .allsp'); if (f && box && !box.contains(document.activeElement)) { f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); } }
  const ed = $('#frame .mvedge');
  if (ed) {
    const win = $('#win').getBoundingClientRect(); const col = $('#frame .col'); const lb = mvLabelEl();
    if (col) { const r = col.getBoundingClientRect(); ed.style.left = `${Math.min(r.right - win.left + 12, win.width - ed.offsetWidth - 8)}px`; ed.style.top = `${r.top - win.top + 8}px`; }
    else if (lb) { const r = lb.getBoundingClientRect(); ed.style.left = `${Math.max(8, Math.min(r.left - win.left, win.width - ed.offsetWidth - 8))}px`; ed.style.top = `${r.bottom - win.top + 10}px`; }
  }
});

/* ---------------- The swipe ---------------- */
/* Where it works: the tab column (Vertical tabs, Sidebar only); the space label (Tab strip, One row). Never over the page. */
function mvZone(el) {
  if (!el || !el.closest || !el.closest('#frame') || window.Onboarding.isOpen() || S.renaming) return false;
  if (el.closest('.menu,.sheet,.scrim,.pal,.allsp,.asscrim,.mvedge,.sugg,.addr,input,.toast')) return false;
  if (S.layout === 'vtabs' || S.layout === 'sidebar') return !!el.closest('.col') && !el.closest('.head');
  return !!el.closest('.space,.plate');
}
const mvLabelEl = () => { const b = $('#spacebtn'); return b ? b.parentElement : null; };
function mvLaneEl() {
  if (S.layout === 'vtabs' || S.layout === 'sidebar') return $('#frame .col .tlist');
  return S.layout === 'strip' ? $('#frame .strip') : $('#frame .otabs');
}
const G_MV = { on: false };
let mvSuppress = false;
function mvStart(src) {
  if (G_MV.on || G_MV.busy) return false;
  const armed = S.edge && S.edge.across && Date.now() - S.edge.t < 6000 ? S.edge : null;
  if (S.menu || S.edge || S.pal || S.allsp || S.sheet) { closeFloating(); S.edge = null; S.pal = null; S.allsp = null; S.sheet = null; render(); }
  Object.assign(G_MV, { on: true, src, raw: 0, p: 0, dir: 0, target: null, cross: false, sid: S.space, armed, edgeHit: false });
  mvBind(); return true;
}
/* Find the moving parts again (a render may have replaced them). */
function mvBind() {
  G_MV.lane = mvLaneEl(); G_MV.lab = mvLabelEl(); G_MV.ghost = null; G_MV.ghostFor = null;
  G_MV.W = G_MV.lane ? G_MV.lane.clientWidth : 240; G_MV.gw = Math.min(G_MV.W, 240);
  if (G_MV.lane) G_MV.lane.classList.add('mvsw');
  if (G_MV.lane && G_MV.lane.classList.contains('tlist')) G_MV.lane.parentElement.classList.add('mvcol');
  $('#win').classList.add('mvswiping');
}
function mvPreview(id, short, edge) {
  const lb = G_MV.lab; if (!lb) return;
  const sp = S.spaces[id]; const pos = mvPosText(id);
  lb.classList.add('mvprev'); lb.classList.toggle('short', !!short); lb.classList.toggle('edge', !!edge);
  lb.innerHTML = `<span class="mvlab">${sp.project ? '<span class="dot"></span>' : ''}<b>${esc(spaceName(id))}</b><span class="mvsep">·</span><span class="mvpf">${esc(pfName(sp.profile))}</span>${pos ? `<span class="mvpos">— ${pos}</span>` : ''}</span>`;
}
function mvGhost() {
  const ln = G_MV.lane; if (!ln || !ln.classList.contains('tlist') || !G_MV.target || G_MV.ghostFor === G_MV.target) return;
  if (G_MV.ghost) G_MV.ghost.remove();
  const sp = S.spaces[G_MV.target]; const g = document.createElement('div');
  g.className = 'tlist mvghost'; g.setAttribute('aria-hidden', 'true');
  g.innerHTML = sp.tabs.map(tabOf).filter(Boolean).map(x => `<span class="vtab${x.id === sp.tab ? ' on' : ''}">${favHTML(x)}<span>${esc(x.title)}</span></span>`).join('');
  Object.assign(g.style, { left: `${ln.offsetLeft}px`, top: `${ln.offsetTop}px`, width: `${ln.offsetWidth}px`, height: `${ln.offsetHeight}px` });
  ln.parentElement.appendChild(g); G_MV.ghost = g; G_MV.ghostFor = G_MV.target;
}
function mvVisual(dx, anim) {
  const ln = G_MV.lane; if (!ln) return;
  ln.classList.toggle('mvanim', !!anim);
  const fade = (1 - Math.min(1, Math.abs(dx) / Math.max(1, G_MV.W)) * .85).toFixed(2);
  if (ln.classList.contains('tlist')) {
    ln.style.transform = `translateX(${dx}px)`;
    if (G_MV.ghost) { G_MV.ghost.classList.toggle('mvanim', !!anim); G_MV.ghost.style.transform = `translateX(${G_MV.dir * G_MV.W + dx}px)`; }
  } else { ln.style.setProperty('--mvdx', `${dx}px`); ln.style.setProperty('--mvop', fade); }
}
function mvMove(raw) {
  if (!G_MV.on) return;
  G_MV.raw = raw;
  const dir = raw < 0 ? 1 : raw > 0 ? -1 : 0;
  const near = dir ? mvNext(G_MV.sid, dir) : null;
  const cross = !near && dir && G_MV.armed && G_MV.armed.dir === dir ? G_MV.armed.across : null;   // the second, deliberate swipe
  const target = near || cross; let dx;
  if (dir && !target) {   // the end of the line resists
    const r = Math.abs(raw); dx = firstHook('edge', 'pull', dir, r) ? 0 : Math.sign(raw) * Math.min(64, r * .3);   // more/moments.js: the page gives instead
    G_MV.edgeHit = r > 36; G_MV.target = null; G_MV.dir = dir; G_MV.p = 0;
    mvPreview(G_MV.sid, false, true);
  } else {
    drawHooks('edge', 'off');
    G_MV.p = Math.max(-1, Math.min(1, raw / G_MV.gw)); dx = G_MV.p * G_MV.W; G_MV.dir = dir; G_MV.target = target; G_MV.cross = !!cross;
    if (target) { mvPreview(target, Math.abs(G_MV.p) < .5); mvGhost(); } else if (G_MV.lab) mvPreview(G_MV.sid, false);
  }
  const crossing = G_MV.target && S.spaces[G_MV.target].profile !== S.spaces[G_MV.sid].profile;
  let tint = $('#win > .mvtint');
  if (crossing) {
    if (!tint) { tint = document.createElement('div'); tint.className = 'mvtint'; $('#win').appendChild(tint); }
    tint.style.setProperty('--pt', mvPf(S.spaces[G_MV.target].profile).tint); tint.style.opacity = (Math.min(1, Math.abs(G_MV.p) * 1.4) * .22).toFixed(2);
  } else if (tint) tint.remove();
  if (!mvReduced()) mvVisual(dx, false);
}
function mvEnd() {
  if (!G_MV.on) return;
  clearTimeout(G_MV.timer);
  G_MV.on = false; G_MV.busy = true; G_MV.released = performance.now(); G_MV.cool = G_MV.released + 250;
  if (G_MV.target && Math.abs(G_MV.p) >= .5) mvCommit(); else mvSpring();
}
function mvClean() {
  G_MV.on = false; G_MV.busy = false;
  if (G_MV.ghost) G_MV.ghost.remove(); G_MV.ghost = null;
  const t = $('#win > .mvtint'); if (t) t.remove();
  $('#win').classList.remove('mvswiping');
}
function mvSpring() {
  const hit = G_MV.edgeHit, dir = G_MV.dir;
  drawHooks('edge', 'release', dir, hit);
  const done = () => { mvClean(); if (hit) mvShowEdge(dir); else render(); };
  if (mvReduced()) { done(); return; }
  mvVisual(0, true); setTimeout(done, 250);
}
function mvCommit() {
  const target = G_MV.target, dir = G_MV.dir;
  const done = () => { mvClean(); S.edge = null; MVFX.slide = G_MV.lane && G_MV.lane.classList.contains('tlist') ? 0 : dir; switchSpace(target); mark('mv-swipe'); if (S.spaces[target].profile !== S.spaces[G_MV.sid].profile) mark('mv-cross'); render(); };
  if (mvReduced()) { done(); return; }
  mvVisual(-dir * G_MV.W, true); setTimeout(done, 250);
}
/* The end of the line: a card, never a wrap. */
function mvShowEdge(dir) {
  S.edge = { dir, pid: S.profile, across: mvAcross(S.space, dir), bank: mvBank(S.space), t: Date.now() };
  mark('mv-edge'); render();
}
/* ⌃⌘[ and ⌃⌘] (and the guide): one space, the same slide as a swipe. A second press at a “Continue” card crosses. */
function mvStep(dir) {
  if (G_MV.on || G_MV.busy) return;
  const armed = S.edge && S.edge.across && S.edge.dir === dir && Date.now() - S.edge.t < 6000 ? S.edge.across : null;
  const t = mvNext(S.space, dir) || armed;
  if (!t) { mvShowEdge(dir); return; }
  if (mvReduced()) { S.edge = null; closeFloating(); switchSpace(t); render(); return; }
  if (!mvStart('key')) return;
  G_MV.target = t; G_MV.dir = dir; G_MV.p = -dir; G_MV.cross = !!armed;
  mvPreview(t, false); mvGhost(); mvCommit();
}
/* The guide's demo: a slow swipe that stops past half for a moment, so the label can be read, then lands. */
function mvDemo(dir, hold = 800) {
  setTimeout(() => {
    if (mvReduced()) { mvStep(dir); return; }
    if (!mvStart('demo')) return;
    const goal = -dir * G_MV.gw * .66; const t0 = performance.now();
    const tick = now => { if (!G_MV.on) return; const k = Math.min(1, (now - t0) / 700); mvMove(goal * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); else setTimeout(mvEnd, hold); };
    requestAnimationFrame(tick);
  }, 450);
}
/* Wheel: two fingers sideways. One gesture, momentum included, moves one space at most. */
document.addEventListener('wheel', e => {
  if (e.ctrlKey) return;
  const zone = mvZone(e.target);
  if (!G_MV.on && !zone && !G_MV.busy) return;
  const k = e.deltaMode === 1 ? 16 : 1; const dx = e.deltaX * k, dy = e.deltaY * k;
  if (!G_MV.on && Math.abs(dx) <= Math.abs(dy)) return;   // up and down: the tab column scrolls
  e.preventDefault();
  const now = performance.now();
  if (G_MV.busy) return;
  if (!G_MV.on && G_MV.cool && now < G_MV.cool) { G_MV.cool = Math.min(now + 200, G_MV.released + 800); return; }
  if (!G_MV.on && !mvStart('wheel')) return;
  mvMove(G_MV.raw - dx);
  clearTimeout(G_MV.timer); G_MV.timer = setTimeout(mvEnd, 140);
}, { passive: false });
/* A mouse or touch drag on the same places. */
let mvPD = null;
document.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !mvZone(e.target)) return;
  mvPD = { x: e.clientX, y: e.clientY, active: false, id: e.pointerId };
});
document.addEventListener('pointermove', e => {
  if (!mvPD || e.pointerId !== mvPD.id) return;
  const dx = e.clientX - mvPD.x, dy = e.clientY - mvPD.y;
  if (!mvPD.active) {
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) { if (!mvStart('drag')) { mvPD = null; return; } mvPD.active = true; mvPD.x = e.clientX; }
    else if (Math.abs(dy) > 8) mvPD = null;
    return;
  }
  mvMove(e.clientX - mvPD.x);
});
const mvPointerEnd = e => { if (!mvPD || e.pointerId !== mvPD.id) return; if (mvPD.active) { mvSuppress = true; mvEnd(); setTimeout(() => { mvSuppress = false; }, 60); } mvPD = null; };
document.addEventListener('pointerup', mvPointerEnd);
document.addEventListener('pointercancel', mvPointerEnd);
/* A drag is not a click; a click outside the end-of-line card puts it away. */
document.addEventListener('click', e => {
  if (e.target.closest('[data-step]')) document.querySelectorAll('#win > .mvcross,#win > .mvcap').forEach(x => x.remove());   // a guide step starts clean
  if (mvSuppress) { e.stopPropagation(); e.preventDefault(); mvSuppress = false; return; }
  if (S.edge && !e.target.closest('.mvedge') && !e.target.closest('[data-act],[data-step],[data-tab]')) { S.edge = null; render(); }
  else if (S.edge && !e.target.closest('.mvedge')) S.edge = null;
}, true);

/* ---------------- The end-of-line card ---------------- */
hook('overlay', () => {
  const e = S.edge; if (!e) return '';
  const first = e.dir < 0; const pn = esc(pfName(e.pid));
  const all = '<button class="btn small" data-act="all-spaces">All spaces</button>';
  if (e.bank) return `<div class="mvedge" role="status"><b>Banking is not on a line</b><p>You open it on purpose: All spaces, the space menu or ⌘K.</p>${all}</div>`;
  if (e.across) {
    const tp = S.spaces[e.across].profile; const tn = esc(pfName(tp));
    return `<div class="mvedge" role="status" style="--pt:${mvPf(tp).tint}"><b>${first ? '‹ ' : ''}Continue to ${tn}${first ? '' : ' ›'}</b><p>${esc(spaceName(e.across))} · ${tn}. Swipe again to cross. ${tn} has its own sign-ins.</p>
      <span class="acts"><button class="btn small primary" data-act="mv-cross">Go to ${tn}</button>${all}</span></div>`;
  }
  const others = mvLined().filter(p => p !== e.pid).map(pfName);
  const line = MOVE.edge === 'free' ? 'The line ends here. Banking is in All spaces, never on the line.'
    : `Swiping stays inside ${pn}.${others.length ? ` ${esc(others.join(' and '))} ${others.length === 1 ? 'is' : 'are'} in All spaces.` : ''}`;
  return `<div class="mvedge" role="status"><b>${first ? 'First' : 'Last'} space in ${pn}</b><p>${line}</p>${all}</div>`;
});
ACT['mv-cross'] = () => { const t = S.edge && S.edge.across; S.edge = null; if (t) { switchSpace(t); mark('mv-cross'); } };

/* ---------------- All spaces ---------------- */
/* Each space's picture is its current tab, drawn once when All spaces opens (never for Banking). */
function mvPics() {
  const keep = { space: S.space, tab: S.tab, kit: S.kit, profile: S.profile, answers: S.answers, done: { ...S.done }, locked: S.locked };
  const pics = {};
  Object.keys(S.spaces).forEach(id => {
    if (mvBank(id)) return; const sp = S.spaces[id];
    const tab = id === keep.space ? keep.tab : (sp.tabs.includes(sp.tab) ? sp.tab : sp.tabs[0]); if (!tab || !tabOf(tab)) return;
    Object.assign(S, { space: id, tab, kit: id === keep.space ? keep.kit : sp.kit, profile: sp.profile, answers: sp.profile === keep.profile ? keep.answers : S.profiles[sp.profile].answers, locked: null });
    try { pics[id] = renderView(); } catch (x) { pics[id] = ''; }
  });
  Object.assign(S, keep);
  return pics;
}
function mvOpenAll() { closeFloating(); S.pal = null; S.edge = null; S.allsp = { view: 'spaces', q: '', pics: mvPics() }; mark('mv-all'); }
ACT['all-spaces'] = () => mvOpenAll();
ACT['as-close'] = () => { S.allsp = null; };
ACT['as-view'] = el => { S.allsp.view = el.dataset.v; };
ACT['as-new'] = el => {
  const pid = el.dataset.p; S.allsp = null;
  if (pid !== S.profile) { const to = mvOrder(pid)[0]; if (to) switchSpace(to); }
  ACT['new-space']();
};
LIVE.asFind = v => { S.allsp.q = v; };
function mvCard(id, withPf) {
  const sp = S.spaces[id]; const here = id === S.space; const ws = mvWinState(id);
  if (mvBank(id)) return `<div class="ascard locked" role="button" tabindex="0" data-act="as-go" data-s="${id}" aria-label="${esc(sp.name)}, locked"><span class="aslock">${IC.lock}</span><span class="asn">${esc(sp.name)}</span><span class="asm">Locked · Touch ID to open</span></div>`;
  const drag = S.allsp.view === 'spaces' && !sp.parent && !S.allsp.q.trim() ? ' draggable="true"' : '';
  return `<div class="ascard${sp.parent ? ' sub' : ''}${here ? ' here' : ''}" role="button" tabindex="0" data-act="as-go" data-s="${id}"${drag} aria-label="${esc(spaceName(id))} · ${esc(pfName(sp.profile))}${here ? ', the space you are in' : ''}">
    <span class="aspic" aria-hidden="true"><span class="aspin" inert>${S.allsp.pics[id] || ''}</span>${sp.project ? '<i class="asedge"></i>' : ''}</span>
    <span class="asn">${sp.parent ? `<span class="aspar">${esc(S.spaces[sp.parent].name)} ›</span> ` : ''}${esc(sp.name)}</span>
    <span class="asm">${sp.project ? '<span class="aspj"><i class="pdot"></i>Project</span>' : '<span>Plain space</span>'}<span>${plural(sp.tabs.length, 'tab')}</span>${withPf ? `<span>${esc(pfName(sp.profile))}</span>` : ''}</span>
    ${MV_SINCE[id] ? `<span class="assince">${esc(MV_SINCE[id])}</span>` : ''}${ws ? `<span class="asws${here ? ' here' : ''}">${esc(ws)}</span>` : ''}</div>`;
}
/* Neighbouring spaces of one Project share a bracket: “Lighthouse lenses · 2 spaces”. */
function mvItems(ids, withPf, newIn) {
  const runs = []; ids.forEach(id => { const pj = S.spaces[id].project; const last = runs[runs.length - 1]; if (pj && last && last.pj === pj) last.ids.push(id); else runs.push({ pj, ids: [id] }); });
  const body = runs.map(r => r.pj && r.ids.length > 1 && S.allsp.view === 'spaces'
    ? `<div class="asgroup"><div class="asin">${r.ids.map(id => mvCard(id, withPf)).join('')}</div><div class="asbrk"></div><div class="asbrl"><i class="pdot"></i>${esc(S.projects[r.pj].name)} · ${r.ids.length} spaces</div></div>`
    : r.ids.map(id => mvCard(id, withPf)).join('')).join('');
  const add = newIn ? `<div class="ascard new" role="button" tabindex="0" data-act="as-new" data-p="${newIn}">${IC.plus}<span>New space</span></div>` : '';
  return `<div class="ascards">${body}${add}</div>`;
}
function mvAllBody() {
  const o = S.allsp; const q = o.q.trim().toLowerCase();
  const hit = id => !q || [spaceName(id), pfName(S.spaces[id].profile), (S.projects[S.spaces[id].project] || {}).name || ''].some(s => s.toLowerCase().includes(q));
  const L = mvLined(); let h = '';
  if (o.view === 'spaces') {
    L.forEach((pid, k) => {
      const all = mvOrder(pid); const ids = all.filter(hit); if (!ids.length && q) return;
      let hint = 'in swipe order';
      if (MOVE.edge === 'free' && k > 0) hint += `, after ${pfName(L[k - 1])}`;
      if (MOVE.edge === 'free' && k < L.length - 1) hint += ` · the line goes on into ${pfName(L[k + 1])}`;
      if (MOVE.sub === 'parent') hint += ' · sub-spaces open from their parent';
      h += `<section class="asrow"><h3><b>${esc(pfName(pid))}</b><span>${plural(all.length, 'space')} · ${esc(hint)}</span></h3>${mvItems(ids, false, q ? null : pid)}</section>`;
    });
    const banks = Object.keys(S.spaces).filter(mvBank).filter(hit);
    if (banks.length) h += `<section class="asrow"><h3><b>Banking</b><span>never on the line · opens with Touch ID</span></h3><div class="ascards">${banks.map(id => mvCard(id)).join('')}</div></section>`;
  } else {
    const every = L.flatMap(mvOrder);
    Object.keys(S.projects).forEach(pj => {
      const all = every.filter(id => S.spaces[id].project === pj); const ids = all.filter(hit); if (!ids.length) return;
      h += `<section class="asrow"><h3><b><i class="pdot"></i> ${esc(S.projects[pj].name)}</b><span>Project · ${esc(pfName(S.spaces[all[0]].profile))} · ${plural(all.length, 'space')}</span></h3>${mvItems(ids, false, null)}</section>`;
    });
    const plain = every.filter(id => !S.spaces[id].project).filter(hit).concat(Object.keys(S.spaces).filter(mvBank).filter(hit));
    if (plain.length) h += `<section class="asrow"><h3><b>Plain spaces</b><span>not in a Project</span></h3>${mvItems(plain, true, null)}</section>`;
    h += '<p class="asnote">Reorder spaces in the Spaces view. The swipe follows that order.</p>';
  }
  return h || `<p class="asempty">No space called “${esc(o.q)}”.</p>`;
}
hook('overlay', () => {
  if (!S.allsp) return '';
  const o = S.allsp;
  return `<div class="asscrim" data-act="as-close"></div><div class="allsp" role="dialog" aria-label="All spaces">
    <div class="ashead"><h2>All spaces</h2><label class="asfind">${IC.search}<input id="asFind" placeholder="Find a space" value="${esc(o.q)}" autocomplete="off" aria-label="Find a space"></label>
      <div class="asseg" role="radiogroup" aria-label="Show">${[['spaces', 'Spaces'], ['projects', 'Projects']].map(([v, n]) => `<button role="radio" aria-checked="${o.view === v}" class="${o.view === v ? 'on' : ''}" data-act="as-view" data-v="${v}">${n}</button>`).join('')}</div>
      <span class="asgrow"></span><span class="ask">⌘⇧\\ · esc</span><button class="ib" data-act="as-close" aria-label="Close All spaces">${IC.close}</button></div>
    <div class="asbody">${mvAllBody()}</div></div>`;
});
/* Drag a card along its row to reorder the line (a parent carries its sub-spaces). */
let mvDrag = null;
document.addEventListener('dragstart', e => {
  const c = e.target.closest && e.target.closest('.ascard[draggable="true"]'); if (!c) return;
  mvDrag = { id: c.dataset.s, pid: S.spaces[c.dataset.s].profile }; c.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', mvDrag.id);
});
const mvDropAt = e => { const c = e.target.closest && e.target.closest('.ascard[data-s]'); if (!c || !mvDrag) return null; const sp = S.spaces[c.dataset.s]; if (!sp || sp.profile !== mvDrag.pid || mvBank(c.dataset.s)) return null; return c; };
document.addEventListener('dragover', e => {
  const c = mvDropAt(e); document.querySelectorAll('.ascard.dropL,.ascard.dropR').forEach(x => x.classList.remove('dropL', 'dropR')); if (!c) return;
  e.preventDefault(); const r = c.getBoundingClientRect(); c.classList.add(e.clientX < r.left + r.width / 2 ? 'dropL' : 'dropR');
});
document.addEventListener('drop', e => {
  const c = mvDropAt(e); if (!c) return; e.preventDefault();
  const r = c.getBoundingClientRect(); const after = e.clientX >= r.left + r.width / 2;
  let to = c.dataset.s; const sp = S.spaces[to]; if (sp.parent) to = sp.parent;
  const tops = mvOrder(mvDrag.pid).filter(id => !S.spaces[id].parent).filter(id => id !== mvDrag.id);
  if (to !== mvDrag.id) { tops.splice(tops.indexOf(to) + (after ? 1 : 0), 0, mvDrag.id); S.spOrder[mvDrag.pid] = tops; mark('mv-order'); toast('Moved. The swipe follows this order.'); }
  mvDrag = null; render();
});
document.addEventListener('dragend', () => { mvDrag = null; document.querySelectorAll('.ascard.dragging,.ascard.dropL,.ascard.dropR').forEach(x => x.classList.remove('dragging', 'dropL', 'dropR')); });

/* ---------------- Keys ---------------- */
hook('key', e => {
  if (S.allsp) {
    if (e.key === 'Escape' || (e.metaKey && e.shiftKey && e.code === 'Backslash')) { e.preventDefault(); S.allsp = null; render(); return true; }
    const a = e.target.closest && e.target.closest('.ascard[data-act]');
    if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ACT[a.dataset.act](a); render(); return true; }
    return false;
  }
  if (S.edge && e.key === 'Escape') { S.edge = null; render(); return true; }
  if (e.ctrlKey && e.metaKey && (e.code === 'BracketLeft' || e.code === 'BracketRight')) { e.preventDefault(); mvStep(e.code === 'BracketRight' ? 1 : -1); return true; }
  if (e.metaKey && e.shiftKey && e.code === 'Backslash') { e.preventDefault(); mvOpenAll(); render(); return true; }
  return false;
});

/* ---------------- Settings › Moving between spaces (browser-wide) ---------------- */
SET_SECS.push(['moving', 'Moving between spaces']);
SET_SUB.moving = 'Swiping between spaces, the end of a Profile, and windows. The same for every Profile on this Mac.';
const mvChoice = (k, title, sub) => grp(title, sub, `<div class="mvopts" role="radiogroup" aria-label="${esc(title)}">${MOVE_CHOICES[k].map(([v, n, line]) =>
  `<button class="mvopt${MOVE[k] === v ? ' on' : ''}" role="radio" aria-checked="${MOVE[k] === v}" data-act="mv-set" data-k="${k}" data-v="${v}"><i class="rd" aria-hidden="true"></i><span class="two"><b>${n}</b><small>${line}</small></span></button>`).join('')}</div>`);
SEC_DRAW.moving = () => `<p class="mvall">For every Profile</p>`
  + mvChoice('sub', 'Sub-spaces', 'like Thesis › Sources')
  + mvChoice('edge', 'At the end of a Profile', 'when you swipe past its last space')
  + mvChoice('win', 'Windows', 'you chose this when you started')
  + '<p class="small">Try it: swipe sideways over the tabs, or press ⌃⌘[ and ⌃⌘]. All spaces: ⌘⇧\\. Banking is never on the line.</p>';
ACT['mv-set'] = el => { MOVE[el.dataset.k] = el.dataset.v; if (el.dataset.k === 'win') S.wins = null; mark('mv-settings'); };
ACT['open-settings-moving'] = () => openSettings('moving');
/* The onboarding hands its windows choice here. */
window.Place.setWindows = v => { if (MOVE_CHOICES.win.some(c => c[0] === v)) { MOVE.win = v; S.wins = null; } };
window.Place.windows = () => MOVE.win;

/* ---------------- Guide ---------------- */
const G_SW = 'Moving between spaces';
const mvLineDefaults = () => { MOVE.sub = 'stop'; MOVE.win = 'all'; };
STEPS.push(
  { id: 'mv-swipe', g: G_SW, t: 'Swipe to the next space', s: 'Two fingers sideways over the tab column (Vertical tabs, Sidebar only) or the space label (Tab strip, One row), or drag with the mouse. ⌃⌘[ and ⌃⌘] too. The label shows where you land.', go: () => { prep('article'); S.seen.readOffer = true; mvLineDefaults(); MOVE.edge = 'free'; mvDemo(1, 1100); } },
  { id: 'mv-free', g: G_SW, t: 'Cross into Work', s: 'Sources is the last space in Personal. One more swipe goes into Work: its colour covers the window for a second, with its sign-in.', go: () => { prep('s-optics'); mvLineDefaults(); MOVE.edge = 'free'; mvDemo(1, 600); } },
  { id: 'mv-second', g: G_SW, t: 'Cross on a second swipe', s: 'With this setting the first swipe stops on “Continue to Work ›”. Swipe again, or press Go to Work.', go: () => { prep('s-optics'); mvLineDefaults(); MOVE.edge = 'cross'; S.edge = { dir: 1, pid: 'personal', across: mvAcross('sources', 1), t: Date.now() }; } },
  { id: 'mv-stop', g: G_SW, t: 'Stop at the end of a Profile', s: 'With “Stop”, swiping stays in Personal. The last space says so, with All spaces.', go: () => { prep('s-optics'); mvLineDefaults(); MOVE.edge = 'stop'; S.edge = { dir: 1, pid: 'personal', across: null, t: Date.now() }; } },
  { id: 'mv-all', g: G_SW, t: 'All spaces', s: 'Every Profile’s line as cards with pictures. Drag a card to reorder, find a space, or switch to Projects. Banking stays locked, with no picture. Opens with ⌘⇧\\, the space menu or ⌘K.', go: () => { prep('article'); S.seen.readOffer = true; mvOpenAll(); } },
  { id: 'mv-winpf', g: G_SW, t: 'One window per Profile', s: 'Swipe past Sources: the Work window comes forward. The window title names the Profile.', go: () => { prep('s-optics'); MOVE.sub = 'stop'; MOVE.edge = 'free'; MOVE.win = 'profile'; S.wins = null; mvDemo(1, 600); } },
  { id: 'mv-winsp', g: G_SW, t: 'One window per space', s: 'Each space comes forward in its own window. The ··· menu lists the windows.', go: () => { prep('article'); S.seen.readOffer = true; MOVE.sub = 'stop'; MOVE.edge = 'free'; MOVE.win = 'space'; S.wins = null; mvDemo(1, 600); } },
  { id: 'mv-onboard', g: G_SW, t: 'Windows, chosen when you start', s: 'The onboarding step after the layout: three painted pictures, one for each way. Point at one to see it move.', go: () => { prep('article'); window.Onboarding.openAt(2); } },
  { id: 'mv-settings', g: G_SW, t: 'Settings › Moving between spaces', s: 'Sub-spaces, the end of a Profile, and windows: the same for every Profile. The swipe follows them at once.', go: () => { prep('article'); S.seen.readOffer = true; openSettings('moving'); } },
);
