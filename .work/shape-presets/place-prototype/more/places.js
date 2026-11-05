'use strict';
/* ------------------------------------------------------------------ *
 * Places, as the founder picked them on the Dunton Places page          *
 * (.work/strawberry-study/compare, 2026-11-05): A “Earned rows” with    *
 * B’s pins. Ported from that page; adapted only to this prototype’s     *
 * own data (Lighthouse lenses, its Runs, Skills and files).             *
 * - Chats, Runs, Skills, Files: pages with an address (dunton://chats), *
 *   open as tabs, “This Project” or all of the Profile.                  *
 * - At rest (A): a quiet block above the tabs in Vertical tabs and      *
 *   Sidebar only; a section of the space-label menu in Tab strip and    *
 *   One row. A place shows only once it holds something, with a count.  *
 * - Pins (B): two slots by the address, shared with the learned Reading *
 *   view pin. Right-click a place (Project page, ⌘K, the block or menu, *
 *   a place tab) → “Pin by the address”; right-click a pin → Unpin.     *
 *   Nothing is pinned at the start.                                     *
 * - The scope card beside every chat and Run, Waiting for you, Run      *
 *   results as chats, a Scheduled Run as one sentence with its week,    *
 *   History with receipts, the Made shelf.                              *
 * Needs runs.js, parts.js, library.js, settings.js (loaded before).    *
 * ------------------------------------------------------------------ */

/* ---------------- The four places (the page's words) ---------------- */
const PLACES = {
  chats: { name: 'Chats', icon: 'ask', line: 'Chats are questions you asked, and what your Runs brought back.' },
  runs: { name: 'Runs', icon: 'run', line: 'Runs are jobs Dunton does for you, now or on a schedule. Each one leaves a receipt.' },
  skills: { name: 'Skills', icon: 'skill', line: 'Skills are steps Dunton learned from you and can repeat.' },
  files: { name: 'Files', icon: 'file', line: 'Files are what this Project keeps on this Mac, and what Dunton made for you.' },
};
const PLACE_IDS = Object.keys(PLACES);
PLACE_IDS.forEach(id => { BROWSER_PAGES[id] = [PLACES[id].name, PLACES[id].name[0]]; });
IC.clock = IC.clock || '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="5.5"></circle><path d="M8 5v3.2l2 1.3"></path></svg>';
IC.mac = IC.mac || '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="2" y="3" width="12" height="8" rx="1.2"></rect><path d="M6 13.5h4M8 11v2.5"></path></svg>';
IC.pin = IC.pin || '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M6 2.5h4l-.5 4 2 2v1h-7v-1l2-2z"></path><path d="M8 9.5v4"></path></svg>';
IC.back2 = IC.back2 || '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"></path></svg>';

/* ---------------- Reading a sentence as a schedule (as on the page) ----------------
 * Deterministic: a day word and a time. “at 4” with no am/pm reads as 16:00 (1–6 o'clock is afternoon
 * unless the sentence says morning). The prototype's evening is Wed 4 Nov 2026, 23:40. */
const PL_NOW = new Date(2026, 10, 4, 23, 40);
const PL_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const plCap = s => s.charAt(0).toUpperCase() + s.slice(1);
function plParse(raw) {
  const t = raw.trim().toLowerCase();
  if (!/^(every|each)\b/.test(t)) return null;
  let day = null;
  for (const d of PL_DAYS) if (new RegExp('\\b' + d + 's?\\b').test(t)) day = d;
  if (/\bweekdays?\b/.test(t)) day = 'weekday';
  if (!day && /\b(every|each) (day|morning|evening|night|afternoon)\b|\bdaily\b/.test(t)) day = 'day';
  if (!day) return null;
  const m = t.match(/\bat\s+(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\b/);
  let h, min = 0;
  if (m) {
    h = +m[1]; min = m[2] ? +m[2] : 0;
    if (h > 23 || min > 59) return null;
    if (m[3] === 'pm' && h < 12) h += 12;
    else if (m[3] === 'am' && h === 12) h = 0;
    else if (!m[3]) { if (/evening|night|afternoon/.test(t) && h < 12) h += 12; else if (!/morning/.test(t) && h >= 1 && h <= 6) h += 12; }
  } else if (/morning/.test(t)) h = 9; else if (/evening/.test(t)) h = 18; else if (/night/.test(t)) h = 21; else return null;
  let task = raw.trim().replace(/^\s*(every|each)\b.*?\bat\s+\d{1,2}(?:[:.]\d{2})?\s*(?:am|pm)?\s*,?\s*/i, '');
  if (task === raw.trim()) task = raw.trim().replace(/^\s*(every|each)\s+\w+\s*,?\s*/i, '');
  task = task.replace(/[.\s]+$/, '');
  return { day, h, min, task };
}
const plHHMM = p => `${String(p.h).padStart(2, '0')}:${String(p.min).padStart(2, '0')}`;
const plDayWord = d => d === 'weekday' ? 'weekday' : d === 'day' ? 'day' : plCap(d);
const plOnDay = (p, date) => { const w = date.getDay(); return p.day === 'day' || (p.day === 'weekday' && w > 0 && w < 6) || PL_DAYS[w] === p.day; };
const plFmtDate = d => `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()} Nov`;
function plNext(p) {
  for (let i = 0; i < 8; i++) {
    const d = new Date(PL_NOW); d.setDate(d.getDate() + i); d.setHours(p.h, p.min, 0, 0);
    if (d > PL_NOW && plOnDay(p, d)) return `${plFmtDate(d)}, ${plHHMM(p)}`;
  }
  return '';
}
const plTidy = s => {
  s = plCap(s.trim()).replace(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)(s?)\b/gi, (m, d, pl) => plCap(d.toLowerCase()) + pl);
  s = s.replace(/^((?:every|each)\b.*?\bat\s+\d{1,2}(?:[:.]\d{2})?(?:\s*(?:am|pm))?)\s+(?!,)/i, '$1, ');
  return /[.!?]$/.test(s) ? s : s + '.';
};
const plParseLine = p => p ? `Dunton reads this as: every ${plDayWord(p.day)} at ${plHHMM(p)}, next on ${plNext(p)} · “${esc(p.task)}”` : 'Start with a day and a time, like “Every Monday at 9, …”.';
const OVERNIGHT_S = 'Every night at 3 am, review today’s notes and propose Instructions.';

/* ---------------- What the places hold beyond what parts.js and runs.js keep ---------------- */
function freshPlaces() {
  return {
    chats: [   // chats outside Lighthouse lenses (its own two come from partsOf().qs)
      { id: 'thesis-weigh', q: 'Why stepped lenses weigh less', project: 'thesis', profile: 'personal', when: '21 Oct',
        a: ['A stepped lens keeps only the curved surface of each ring', 'The same bending of light needs far less glass'], src: ['Fresnel’s 1822 memoir (scan) · a kept file'] },
      { id: 'gen-keeper', q: 'What did a lighthouse keeper do all night?', project: null, profile: 'personal', space: 'General', when: 'Tue 3 Nov',
        a: ['Wound the clockwork that turned the lens every few hours', 'Trimmed the wick and wrote the weather in the log'], src: ['Cordouan lighthouse — Lumen · the page you asked about'] },
      { id: 'harbor-kick', q: 'What did Harbor Co. ask for at the kickoff?', project: 'harbor', profile: 'work', when: '5 Oct',
        a: ['A quote for six harbour-light lenses', 'Delivery before the spring season'], src: ['Brief · a note'] },
    ],
    runChats: [   // Runs that came back (Places 8), newest first; new ones land here unread
      { id: 'rc-compare', q: 'Compare lens orders 1–6', project: 'lenses', profile: 'personal', when: 'Tue 15:20', at: 'Tue 3 Nov 15:20', runChat: true, made: 'Lens orders 1–6',
        snippet: 'A table of 6 rows: the focal length and size of each order.', result: 'A table of 6 rows: the focal length and size of each order, each row with the page it came from. It is kept in Knowledge.',
        steps: ['Opened the 6 lens-order pages you kept', 'Read the focal length and size of each', 'Made a table, citing each page'],
        rows: [['Ran on', 'This Mac'], ['Mode', 'Ask'], ['Read', '6 pages you kept in this Project'], ['Used', 'Skill “Compare lens orders” (version of 28 Oct)'], ['Reached', 'Nothing outside this Mac'], ['Wrote', 'Lens orders 1–6, a table in Knowledge'], ['Took', '1 min']],
        from: [['knowledge', '6 lens-order pages', 'Kept in Knowledge']], reach: [], ranSub: 'Nothing left this Mac.' },
      { id: 'rc-papers', q: 'New Fresnel lens papers, 31 Oct', project: 'lenses', profile: 'personal', when: 'Sat 08:02', at: 'Sat 31 Oct 08:00', runChat: true, sched: 'papers',
        snippet: 'One new paper: a 1911 survey of first-order lenses on the French coast.', result: 'One new paper in the Museum archive: a 1911 survey of first-order lenses on the French coast. A copy is in Files.',
        steps: ['Searched the Museum archive for papers since the day before', 'Found one new paper', 'Saved a copy to Files'],
        rows: [['Ran on', 'This Mac'], ['Mode', 'Ask'], ['Read', '4 pages in the Museum archive'], ['Reached', 'Museum archive, lent for this Run'], ['Wrote', 'French coast lenses, 1911.pdf (in Files)'], ['Took', '2 min']],
        from: [['knowledge', 'Your note “Compare the sizes across the lens orders”', 'A note in Knowledge']], reach: [['Museum archive', 'archive.maritime-museum.example · lent to this Run']], ranSub: 'Nothing left this Mac except the archive pages it read.' },
      { id: 'rc-weekly', q: 'What Lighthouse lenses kept, week 44', project: 'lenses', profile: 'personal', when: 'Fri 17:01', at: 'Fri 30 Oct 17:00', runChat: true, sched: 'friday', unread: true,
        snippet: 'Four pages, two notes and one decision kept this week.', result: 'This week Lighthouse lenses kept four pages, two notes and one decision. The pages cover the Cordouan lens, the six lens orders and the Eddystone light. The decision: the talk ends at Cordouan.',
        rows: [['Ran on', 'This Mac'], ['Mode', 'Ask'], ['Read', '7 things kept in Knowledge this week'], ['Reached', 'Nothing outside this Mac'], ['Wrote', 'Nothing'], ['Took', '40 s']],
        from: [['knowledge', '4 pages, 2 notes, 1 decision', 'Kept in Knowledge this week']], reach: [], ranSub: 'Nothing left this Mac.' },
      { id: 'rc-thesis', q: 'Compare lens orders 1–6', project: 'thesis', profile: 'personal', when: '21 Oct', at: 'Wed 21 Oct 11:05', runChat: true, made: 'Lens orders 1–6, compared',
        snippet: 'A table of 6 rows, kept in Thesis.', result: 'A table of 6 rows, kept in Thesis as “Lens orders 1–6, compared”.',
        rows: [['Ran on', 'This Mac'], ['Mode', 'Ask'], ['Read', '5 pages kept in Thesis'], ['Reached', 'Nothing outside this Mac'], ['Wrote', 'The table, in Thesis'], ['Took', '1 min']],
        from: [['knowledge', '5 pages', 'Kept in Thesis']], reach: [], ranSub: 'Nothing left this Mac.' },
    ],
    sched: [   // Places 9: the sentence is the card
      { id: 'watch', s: 'Every Monday at 9, look for new lens parts on Auction listings.', short: 'Lens parts', project: 'lenses', profile: 'personal', reach: ['Auction listings'], task: 'watch' },
      { id: 'friday', s: 'Every Friday at 5, summarise what Lighthouse lenses kept this week.', short: 'Weekly summary', project: 'lenses', profile: 'personal', reach: [] },
      { id: 'papers', s: 'Every morning at 8, look for new Fresnel lens papers in the Museum archive.', short: 'New papers', project: 'lenses', profile: 'personal', reach: ['Museum archive'], paused: 'Paused by you on 1 Nov' },
      { id: 'deqo', s: 'Every weekday at 9, summarise what Deqo logged overnight.', short: 'Deqo’s log', project: 'harbor', profile: 'work', reach: [] },
    ],
    profSkills: [   // Places 4: Skills kept for the whole Profile, usable in a plain space
      { id: 'ps-reading', name: 'Add a page to my reading list', state: 'tried', uses: 3, from: 'Taught by you in General, 30 Oct', project: null, profile: 'personal', v: 1,
        steps: ['Copy the page’s title and address', 'Open your list on reading-list.example', 'Add it with today’s date'], reads: 'Reads the page you are on · needs no Connection' },
    ],
    pins: [], view: {}, edit: null, rcpt: null, fresh: null, taken: {}, mode: {}, msgs: {}, stepsOpen: {},
  };
}
const PL = () => S.pl || (S.pl = freshPlaces());
const nameOf = pid => pid && S.projects[pid] ? S.projects[pid].name : S.profiles[S.profile].name;
const runSpace = r => S.spaces[r.space] ? r.space : spaceOfTab(r.tab);
const projOfRun = r => (S.spaces[runSpace(r)] || {}).project || null;
const profOfRun = r => (S.spaces[runSpace(r)] || {}).profile || 'personal';
const overnightOn = () => { const o = S.overnight; return o && typeof o === 'object' ? !!o[S.profile] : !!o; };
const waitingRuns = () => activeRuns().filter(r => waitKind(r) && profOfRun(r) === S.profile);
const schedById = id => PL().sched.find(x => x.id === id);
/* What a waiting Run waits for, in one line (the same words as its card in runs.js). */
const plWaitLine = r => { const d = defOf(r); return r.state === 'question' ? QUESTION.text : r.state === 'needs' ? `Sign in to ${d.conn}.` : r.state === 'lend' ? `It asks to borrow your ${d.conn} tab, read only.` : r.state === 'askpage' ? 'It asks before it reads the next page.' : 'It waits for you to choose the rows.'; };

/* ---------------- What each place holds, in this Profile ---------------- */
const LENS_WHEN = { '2 days ago': 'Mon 2 Nov', '5 days ago': '30 Oct', 'yesterday': 'Tue 3 Nov' };
function allChats() {
  const lens = S.profile === 'personal' ? partsOf().qs.map((x, i) => { const w = x.when.replace(/^Asked /, ''); return { id: `lens-${i}`, q: x.q, project: 'lenses', profile: 'personal', when: LENS_WHEN[w] || w, a: x.a, src: x.src }; }) : [];
  const waiting = waitingRuns().map(r => ({ id: `wait-${r.id}`, q: defOf(r).task, project: projOfRun(r), profile: S.profile, when: 'Now', run: r.id, waiting: waitKind(r), snippet: plWaitLine(r) }));
  return [...waiting, ...PL().runChats, ...lens, ...PL().chats].filter(c => c.profile === S.profile);
}
const chatsOf = pid => allChats().filter(c => c.project === pid && !c.waiting);
function allSkills() {
  const lens = S.profile === 'personal' ? partsOf().skills.map(s => ({ ...s, project: 'lenses', profile: 'personal' })) : [];
  return [...lens, ...PL().profSkills.filter(s => s.profile === S.profile)];
}
function allFiles() {
  return Object.keys(S.projects).filter(pid => projProfile(pid) === S.profile && !S.projects[pid].archived)
    .flatMap(pid => filesOf(pid).map(f => ({ ...f, project: pid })));
}
/* What Dunton made (Places 10): each links back to the chat or Run that made it, and its sources. Library's
 * “Made by Runs” card reads `by`, `when`, `from` and `chat` from here. */
function madeItems() {
  if (S.profile !== 'personal') return [];
  return [...(S.madeAdded ? [{ t: 'Lens orders', kind: 'Tracker · 6 rows, kept up to date', thumb: 'tbl', project: 'lenses', chat: 'rc-compare', run: 'Compare lens orders 1–6', by: 'the Run “Compare lens orders 1–6”', when: 'just now', from: '6 pages you kept in Lighthouse lenses' }] : []),
    { t: 'Lens orders 1–6', kind: 'Table · 6 rows · in Knowledge', thumb: 'tbl', project: 'lenses', chat: 'rc-compare', run: 'Compare lens orders 1–6', by: 'the Run “Compare lens orders 1–6”', when: '3 Nov', from: '6 pages you kept in Lighthouse lenses' },
    { t: 'French coast lenses, 1911.pdf', kind: 'File · PDF · 1.2 MB', thumb: 'pgx', project: 'lenses', chat: 'rc-papers', run: 'Every morning at 8, look for new Fresnel lens papers…', by: 'the Run “Every morning at 8, look for new Fresnel lens papers…”', when: '31 Oct', from: 'the Museum archive' },
    { t: 'First lenses still in use.md', kind: 'File · Markdown · 2 KB', thumb: 'pgx', project: 'lenses', chat: 'lens-0', byChat: true, by: 'the chat “Which lighthouses still use their first lens?”', when: '2 Nov', from: '2 things you kept' },
    { t: 'Lens orders 1–6, compared', kind: 'Table · 6 rows', thumb: 'tbl', project: 'thesis', chat: 'rc-thesis', run: 'Compare lens orders 1–6', by: 'the Run “Compare lens orders 1–6”', when: '21 Oct', from: '5 pages kept in Thesis' }];
}
/* History: Runs that finished here (runs.js records them), then the earlier ones; a waiting Run shows on top. */
function runHistory() {
  const waits = waitingRuns().map(r => ({ id: `w-${r.id}`, waitRun: r.id, title: defOf(r).task, when: 'Now', state: 'wait', result: plWaitLine(r), project: projOfRun(r), profile: S.profile }));
  const live = RN().recorded.map(x => {
    const r = RN().runs[x.id] || { tab: 'project' }; const c = PL().runChats.find(y => y.run === x.id);
    return { id: x.id, title: `${x.task} (started by you)`, when: 'Just now', state: x.state === 'Done' ? 'done' : 'stopped', result: x.result, project: projOfRun(r) || 'lenses', profile: profOfRun(r), chat: c && c.id,
      rows: [['Ran on', 'This Mac'], ['Mode', x.access === 'full' ? 'Full access' : 'Ask'], ...x.rows] };
  });
  const seed = PL().runChats.filter(c => !c.live).map(c => ({ id: c.id, title: c.sched ? schedById(c.sched).s : `${c.q} (started by you)`, when: c.at, state: 'done', result: c.snippet, rows: c.rows, project: c.project, profile: c.profile, chat: c.id }));
  return [...waits, ...live, ...seed].filter(x => x.profile === S.profile);
}
const schedOf = pid => PL().sched.filter(x => x.profile === S.profile && (!pid || x.project === pid));
/* A place's count: what its page shows first. In a Project, that Project's things; in a plain space, the Profile's. */
const plHere = () => curProject() ? curSpace().project : null;
function placeCount(id, pid = plHere()) {
  const inS = x => !pid || x.project === pid;
  if (id === 'chats') return allChats().filter(inS).length;
  if (id === 'runs') return activeRuns().filter(r => profOfRun(r) === S.profile && inS({ project: projOfRun(r) })).length + schedOf().filter(x => !x.paused && inS(x)).length + (overnightOn() ? 1 : 0);
  if (id === 'skills') return allSkills().filter(inS).length;
  return madeItems().filter(inS).length + allFiles().filter(inS).length;
}
const plWaitHere = (pid = plHere()) => waitingRuns().filter(r => !pid || projOfRun(r) === pid).length;
const plWaitDot = (id, pid) => id === 'chats' && plWaitHere(pid) ? '<i class="wd8" title="Waiting for you"></i>' : '';
/* Earned (A): a place shows only once it holds something, so an empty Profile looks as it did. */
const earnedPlaces = () => PLACE_IDS.map(id => [id, placeCount(id)]).filter(([, n]) => n > 0);

/* ---------------- Opening a place, or a chat, as a tab ---------------- */
function openPlace(id, f) {
  PL().view[id] = { scope: curProject() ? 'project' : 'profile', f: f || 'all' };
  openBrowserPage(id); const t = tabOf(id); if (t) { t.fav = IC[PLACES[id].icon]; t.favBg = 'var(--accent)'; }
  mark(`pl-${id}`); mark('pl-pages');
}
ACT['place-go'] = el => { closeFloating(); S.pal = null; openPlace(el.dataset.p, el.dataset.f); };
ACT['open-runs-place'] = () => openPlace('runs');
ACT['place-scope'] = el => { PL().view[el.dataset.p].scope = el.dataset.s; };
ACT['place-filter'] = el => { PL().view[el.dataset.p].f = el.dataset.f; };
function openChat(id) {
  const c = allChats().find(x => x.id === id) || PL().runChats.find(x => x.id === id); if (!c) return;
  if (c.waiting) { const r = RN().runs[c.run]; if (r) goToRun(r); return; }
  const tabId = `chat-${id}`;
  if (!tabOf(tabId)) TABS.push({ id: tabId, page: 'chat', chat: id, title: c.q, host: null, path: null, fav: c.runChat ? IC.run : IC.ask, favBg: 'var(--accent)', ph: `dunton://chats/${id}` });
  const sp = curSpace(); if (!sp.tabs.includes(tabId)) sp.tabs.push(tabId);
  c.unread = false; S.side = null; closeFloating(); enterTab(tabId); mark('pl-scope');
}
ACT['chat-open'] = el => openChat(el.dataset.c);
ACT['chat-open-last'] = () => { S.toast = null; openChat(S.lastChat); };
/* Waiting for you: the dot, the menu row and ⌘K go to the one waiting Run; with more than one, to Chats › Waiting for you. */
ACT['pl-wait-go'] = () => { const w = waitingRuns(); closeFloating(); S.pal = null; if (w.length === 1) goToRun(w[0]); else if (w.length) openPlace('chats', 'wait'); };

/* Places 8: a finished Run lands as an unread chat in its Project's Chats (runs.js finish() calls this). */
function landRunChat(r) {
  const d = defOf(r); const sid = runSpace(r); const sp = S.spaces[sid] || curSpace();
  const id = `rc-${r.id}-${++RN().seq}`;
  PL().runChats.unshift({ id, q: d.task, project: sp.project, profile: sp.profile, when: 'Just now', at: 'Just now', runChat: true, live: true, run: r.id, unread: true,
    snippet: resultOf(r), result: resultOf(r), steps: d.steps, rows: [['Ran on', 'This Mac'], ['Mode', r.access === 'full' ? 'Full access' : 'Ask'], ...receiptOf(r).rows] });
  S.lastChat = id; mark('pl-back');
  toast(`${r.lent === 'back' ? `Done. Your ${d.conn} tab was taken back. ` : 'Done. '}The result is in Chats${sp.project ? ` for ${S.projects[sp.project].name}` : ''}, unread.`, [{ act: 'chat-open-last', label: 'Open the chat' }]);
}

/* ---------------- The scope card (Places 6), as the page draws it ---------------- */
/* Beside every chat and every Run: what it answered from, what it could reach (each with Take back), its folder,
 * where it ran, its mode, and a cost only when a paid service was used. No upsell. */
function scopeCard(o) {
  const r = o.run && o.run.task !== undefined ? o.run : null; const d = r && (r.def || RUN_TASKS[r.task]); const c = o.chat;
  const pid = c && 'project' in c ? c.project : r ? projOfRun(r) : curSpace().project; const pr = S.projects[pid];
  const key = o.key || (c && c.id ? `chat:${c.id}` : r ? `run:${r.id}` : `space:${S.space}`);
  const svc = S.answers === 'mac-cloud' && typeof prefsOf === 'function' && prefsOf().keyAdded && !(d && d.bank);
  const live = r && ACTIVE.includes(r.state);
  const from = c && c.from ? c.from
    : c && c.src ? c.src.map(s => { const [n, k] = s.split(' · '); return [/file|pdf|scan/i.test(s) ? 'file' : 'knowledge', n, k ? plCap(k) : 'Kept in Knowledge']; })
    : d ? [[d.bank ? 'file' : 'knowledge', d.reads, d.bank ? 'One page at a time, after you say yes' : `In ${pr ? pr.name : 'this space'}`]]
    : pr ? [['knowledge', keptLine(pr), 'Kept in Knowledge'], ['file', plural(filesOf(pid).length, 'File'), 'In this Project’s folder']]
    : [['knowledge', o.page ? 'This page only' : 'The page you asked about', 'Nothing is kept in a plain space']];
  const reach = c && c.reach ? c.reach : d && d.conn ? [[d.conn, `${CONN_HOST[d.conn]} · lent to this Run`]] : d && d.bank ? [['online.northwindbank.example', 'One page at a time, read only']] : [];
  const runConn = n => r && d && d.conn === n;
  const gone = n => runConn(n) ? !!r.takenBack : !!PL().taken[`${key}|${n}`];
  const canTake = n => !(d && d.bank) && (!runConn(n) || live);
  const reachHTML = reach.map(([n, sub]) => `<div class="sr${gone(n) ? ' gone' : ''}">${IC.conn}<span class="two"><span>${esc(n)}</span><small>${gone(n) ? 'Taken back' : runConn(n) && !live ? 'Given back when the Run ended' : esc(sub)}</small></span>${!canTake(n) ? ''
    : gone(n) ? `<button class="link" data-act="pl-giveback" data-k="${esc(key)}" data-n="${esc(n)}" data-r="${r ? r.id : ''}">Undo</button>` : `<button class="link" data-act="pl-takeback" data-k="${esc(key)}" data-n="${esc(n)}" data-r="${r ? r.id : ''}">Take back</button>`}</div>`).join('');
  const ran = d && d.bank ? 'This Mac only' : svc ? 'This Mac, and the service you added' : 'This Mac';
  const ranSub = c && c.ranSub ? c.ranSub : d && d.bank ? 'Only the model on this Mac. Nothing left it.' : r ? 'If this Mac is asleep at the time, the Run waits until it wakes and tells you.' : svc ? 'Hard questions go to the service you added.' : 'Nothing left this Mac.';
  const mode = r ? (r.access === 'full' ? 'full' : 'ask') : (PL().mode[key] || 'ask');
  const title = o.title || (r || (c && (c.runChat || c.sched)) ? 'What this Run used' : 'What this chat used');
  return `<aside class="scopec${o.compact ? ' compact' : ''}" aria-label="${esc(title)}"><p class="sch">${esc(title)}</p><p class="sline">Everything it could see and touch. Nothing else.</p>
    <div class="sg"><h4>Answered from</h4>${from.map(([i, n, sub]) => `<div class="sr">${IC[i] || IC.knowledge}<span class="two"><span>${esc(n)}</span><small>${esc(sub)}</small></span></div>`).join('')}</div>
    <div class="sg"><h4>Could reach</h4>${reachHTML || '<div class="sr"><span class="two"><span>Nothing outside this Mac</span></span></div>'}</div>
    <div class="sg"><h4>Folder</h4><div class="sr">${IC.file}<span class="two"><span>${pr ? esc(pr.name) : 'No folder'}</span>${pr ? '<small>On this Mac</small>' : ''}</span></div></div>
    <div class="sg"><h4>Ran on</h4><div class="sr">${IC.mac}<span class="two"><span>${esc(ran)}</span><small>${esc(ranSub)}</small></span></div></div>
    <div class="sg"><h4>Mode</h4><div class="plseg" role="radiogroup" aria-label="Mode">${[['ask', 'Ask'], ['full', 'Full access']].map(([k, n]) => `<button role="radio" aria-checked="${mode === k}" class="${mode === k ? 'on' : ''}" data-act="pl-mode" data-k="${esc(key)}" data-m="${k}" data-r="${r && live ? r.id : ''}"${r && !live ? ' disabled' : ''}>${n}</button>`).join('')}</div>
      <p class="mline">${mode === 'ask' ? 'Stops and asks before it buys, sends, posts or deletes.' : 'Acts without stopping to ask. Each step is in the receipt.'}</p></div>
    ${svc ? `<div class="sg"><h4>Cost</h4><div class="sr"><span class="two"><span>${r ? 'About 4p for this Run' : 'About 1p for this chat'}</span><small>Paid to the service you added</small></span></div></div>` : ''}</aside>`;
}
ACT['pl-takeback'] = el => {
  const { k, n, r } = el.dataset; const run = r && RN().runs[r];
  if (run && defOf(run).conn === n) {
    run.takenBack = true; if (run.lent === 'lent') run.lent = 'back';
    if (run.state === 'lend' || run.state === 'needs') { run.lent = 'none'; run.state = 'running'; run.needsTab = null; }
  } else PL().taken[`${k}|${n}`] = true;
  S.plTaken = { k, n, r }; mark('pl-scope');
  toast(`${n} taken back. It can no longer be reached from here.`, [{ act: 'pl-giveback-last', label: 'Undo' }]);
};
const plGiveBack = ({ k, n, r }) => { const run = r && RN().runs[r]; if (run && defOf(run).conn === n) run.takenBack = false; else delete PL().taken[`${k}|${n}`]; };
ACT['pl-giveback'] = el => plGiveBack(el.dataset);
ACT['pl-giveback-last'] = () => { if (S.plTaken) plGiveBack(S.plTaken); S.toast = null; };
ACT['pl-mode'] = el => {
  const { k, m, r } = el.dataset; const run = r && RN().runs[r];
  const now = run ? (run.access === 'full' ? 'full' : 'ask') : (PL().mode[k] || 'ask'); if (now === m) return;
  if (run) run.access = m; else PL().mode[k] = m;
  toast(m === 'full' ? 'Full access, for this one only. Written in its receipt.' : 'Back to Ask. It stops before it acts.');
};
/* The chat side panels (Ask this space, Summary, Ask about this page) get the card at their foot. A page you
 * asked about in any space becomes a chat of that space's Project, or of the Profile (Places 4). */
hook('after', () => {
  const sd = S.side; if (!sd || !['ask', 'sum', 'page-ask', 'page-sum'].includes(sd.kind)) return;
  const sc = $('aside.side .scroll'); if (sc && !sc.querySelector('.scopec')) sc.insertAdjacentHTML('beforeend', scopeCard({ page: sd.kind.startsWith('page'), compact: true, key: `side:${S.space}` }));
  if (sd.kind === 'page-ask' && sd.msgs && sd.msgs.length) {
    const id = `pa-${sd.tab}`; const t = tabOf(sd.tab);
    if (!PL().chats.some(c => c.id === id)) PL().chats.unshift({ id, q: sd.msgs[0].q, project: curSpace().project, profile: S.profile, space: spaceName(S.space), when: 'Just now', a: ['Answered from this page, as shown beside it when you asked'], src: [`${t.title} · the page you asked about`] });
  }
});

/* ---------------- The place pages ---------------- */
function plView(id) {
  const v = PL().view[id] || (PL().view[id] = { scope: curProject() ? 'project' : 'profile', f: 'all' });
  if (!curProject()) v.scope = 'profile';
  return v;
}
const plAll = id => plView(id).scope === 'profile';
const inScope = (id, pid) => plAll(id) || pid === curSpace().project;
const plWhere = x => x.space && !x.project ? x.space : nameOf(x.project);
function placeHead(id) {
  const v = plView(id); const pf = S.profiles[S.profile].name;
  const seg = curProject() ? `<div class="plseg" role="radiogroup" aria-label="Show">${[['project', 'This Project'], ['profile', `All of ${pf}`]].map(([k, n]) => `<button role="radio" aria-checked="${v.scope === k}" class="${v.scope === k ? 'on' : ''}" data-act="place-scope" data-p="${id}" data-s="${k}">${esc(n)}</button>`).join('')}</div>`
    : `<span class="meta">All of ${esc(pf)}</span>`;
  return `<div class="phd"><div class="grow"><h1>${PLACES[id].name}</h1><p class="plline">${PLACES[id].line}</p></div>${seg}</div>`;
}
const plSec = t => `<h3 class="plsec">${t}</h3>`;

function chatsPage() {
  const v = plView('chats'); const all = allChats().filter(c => inScope('chats', c.project));
  const F = { wait: c => !!c.waiting, unread: c => !!c.unread, sched: c => !!c.sched, all: () => true };
  const list = all.filter(F[v.f] || F.all);
  const fl = [['wait', 'Waiting for you'], ['unread', 'Unread'], ['sched', 'Scheduled'], ['all', 'All']];
  const row = c => {
    const run = c.runChat || c.waiting; const sc = c.sched && schedById(c.sched);
    const src = c.waiting ? '<span class="r">A Run in Ask mode, stopped for you</span>' : sc ? `<span class="r">From the Run “${esc(sc.s)}”</span>` : c.runChat ? '<span class="r">From a Run you started</span>' : 'You asked';
    return `<button class="crow${c.unread ? ' unread' : ''}" data-act="chat-open" data-c="${esc(c.id)}"><span class="ci${run ? ' runi' : ''}">${run ? IC.run : IC.ask}</span>
      <span class="ct"><b>${esc(c.q)}</b><span class="sn">${esc(c.snippet || (c.a ? c.a[0] + '.' : ''))}</span><span class="csrc">${src}${plAll('chats') || !c.project ? ` · ${esc(plWhere(c))}` : ''}</span></span>
      <span class="rt">${esc(c.when)}${c.waiting ? `<span class="state wait">${WAIT_NAME[c.waiting]}</span>` : c.unread ? '<span class="udot" title="Unread"></span>' : ''}</span></button>`;
  };
  return `<div class="pp placepg">${placeHead('chats')}
    ${asks() ? '' : '<div class="banner calm"><p>Answers are off, so nothing new is asked here. Past chats stay to read, and Runs still bring their results back.</p></div>'}
    <div class="filters" role="group" aria-label="Show only">${fl.map(([k, n]) => `<button class="fchip${v.f === k ? ' on' : ''}" aria-pressed="${v.f === k}" data-act="place-filter" data-p="chats" data-f="${k}">${k === 'wait' && all.some(F.wait) ? '<i class="wd8"></i>' : ''}${n}<em>${all.filter(F[k]).length}</em></button>`).join('')}</div>
    <div class="list">${list.map(row).join('') || `<p class="plempty">${v.f === 'wait' ? 'Nothing is waiting for you.' : v.f === 'unread' ? 'Nothing unread.' : v.f === 'sched' ? 'No Scheduled Run has brought anything back yet.' : 'No chats here yet. Ask from the address bar.'}</p>`}</div></div>`;
}

/* Runs: Upcoming (a week, then one card per sentence), History (each with its receipt), Paused. */
function weekHTML(list) {
  const days = []; for (let i = 0; i < 7; i++) { const d = new Date(PL_NOW); d.setDate(d.getDate() + i); days.push(d); }
  const ev = list.filter(x => !x.paused).map(x => ({ x, p: plParse(x.s) })).filter(e => e.p);
  if (overnightOn()) ev.push({ x: { s: OVERNIGHT_S, short: 'Notes review' }, p: plParse(OVERNIGHT_S) });
  const past = (e, i) => i === 0 && e.p.h * 60 + e.p.min <= PL_NOW.getHours() * 60 + PL_NOW.getMinutes();
  return `<div class="week${runsAllowed('sched') ? '' : ' off'}" aria-label="The next seven days">${days.map((d, i) => `<div class="wdy${i === 0 ? ' today' : ''}"><div class="wdl">${i === 0 ? 'Today' : plFmtDate(d).replace(' Nov', '')}</div>${ev.filter(e => plOnDay(e.p, d) && !past(e, i)).sort((a, b) => a.p.h * 60 + a.p.min - b.p.h * 60 - b.p.min).map(e => `<span class="wev" title="${esc(e.x.s)}">${plHHMM(e.p)} ${esc(e.x.short)}</span>`).join('')}</div>`).join('')}</div>`;
}
const runsOffWords = () => !S.agentRuns ? 'Not running while Agent Runs is off' : 'Not running while Scheduled Runs are off';
/* One Scheduled Run: the sentence is the card. Click the sentence to change it. runs.js's Runs part uses it too. */
function schedCard(x) {
  if (PL().edit && PL().edit.id === x.id) return schedEdit(x);
  const p = plParse(x.s); const on = runsAllowed('sched');
  const needSign = x.task === 'watch' && on && !x.paused && !RN().signed['Auction listings'];
  const meta = [x.paused ? x.paused : on && p ? `Next: ${plNext(p)}` : runsOffWords(), 'On this Mac', 'Asks before it acts', x.reach.length ? `May reach ${x.reach.join(', ')}` : '', plAll('runs') ? nameOf(x.project) : ''].filter(Boolean);
  return `<div class="rcard${PL().fresh === x.id ? ' fresh' : ''}${x.paused ? ' paused' : ''}${on ? '' : ' dim'}"><button class="sent" data-act="pl-run-edit" data-i="${x.id}" title="Click to change the sentence">“${esc(x.s)}”</button>
    <div class="rmeta">${meta.map(s => `<span>${esc(s)}</span>`).join('')}${x.paused ? `<button class="link" data-act="sched-pause" data-i="${x.id}">Resume</button>` : ''}</div>
    ${needSign ? '<p class="rneeds">It needs you once: sign in to Auction listings. <button class="link" data-act="sched-signin">Open the tab</button></p>' : ''}</div>`;
}
function schedEdit(x) {
  const e = PL().edit; const pe = plParse(e.text);
  return `<div class="rcard"><div class="redit"><div>
      <p class="plflab">The sentence is the Run. Change it and the Run changes.</p>
      <textarea id="plRunIn" class="sentin" aria-label="The Run, in one sentence">${esc(e.text)}</textarea>
      <p class="parse${pe ? '' : ' bad'}" id="plParse">${plParseLine(pe)}</p>
      <div class="acts"><button class="btn small primary" data-act="pl-run-save">Save</button><button class="btn small" data-act="pl-run-cancel">Cancel</button><span class="grow" style="flex:1"></span>${x.paused ? '' : `<button class="btn small ghost" data-act="pl-run-pause" data-i="${x.id}">Pause this Run</button>`}</div>
    </div>${scopeCard({ chat: { project: x.project, from: [['knowledge', `What ${nameOf(x.project)} kept`, 'Knowledge in this Project']], reach: x.reach.map(n => [n, 'Lent to this Run only']), ranSub: 'If this Mac is asleep at the time, the Run waits until it wakes and tells you.' }, key: `sched:${x.id}`, title: 'What this Run may use' })}</div></div>`;
}
function overnightCard() {
  const p = plParse(OVERNIGHT_S);
  return `<div class="rcard${runsAllowed('tab') || S.agentRuns ? '' : ' dim'}"><p class="sent">“${esc(OVERNIGHT_S)}”</p>
    <div class="rmeta"><span>${S.agentRuns ? `Next: ${plNext(p)}` : runsOffWords()}</span><span>On this Mac</span><span>Every Project in ${esc(S.profiles[S.profile].name)}</span><span>It only proposes; nothing changes until you Adopt</span><button class="link" data-act="open-settings-runs">Settings › Agent Runs</button></div></div>`;
}
ACT['pl-run-edit'] = el => { const x = schedById(el.dataset.i); if (!x) return; PL().edit = { id: x.id, text: x.s, focus: true }; PL().fresh = null; mark('pl-edit'); };
ACT['pl-run-cancel'] = () => { PL().edit = null; };
ACT['pl-run-save'] = () => {
  const e = PL().edit; if (!e) return; const p = plParse(e.text);
  if (!p) { toast('Start with a day and a time, like “Every Monday at 9, …”.'); return; }
  const x = schedById(e.id); const was = x.s; x.s = plTidy(e.text); PL().edit = null; PL().fresh = x.id;
  S.plSaved = { id: x.id, s: was }; toast(`Saved. Next on ${plNext(p)}.`, [{ act: 'pl-run-unsave', label: 'Undo' }]);
};
ACT['pl-run-unsave'] = () => { const u = S.plSaved; const x = u && schedById(u.id); if (x) x.s = u.s; S.toast = null; };
ACT['pl-run-pause'] = el => { const x = schedById(el.dataset.i); if (!x) return; x.paused = 'Paused by you just now'; PL().edit = null; S.schedUndo = x.id; toast('Paused. It stays under Paused until you resume it.', [{ act: 'sched-pause-undo', label: 'Undo' }]); };
ACT['sched-pause'] = el => { const x = schedById(el.dataset.i); if (!x) return; x.paused = x.paused ? false : 'Paused by you just now'; PL().fresh = x.paused ? null : x.id; S.schedUndo = x.id; toast(x.paused ? 'Paused. It stays under Paused until you resume it.' : 'Resumed.', [{ act: 'sched-pause-undo', label: 'Undo' }]); };
ACT['sched-pause-undo'] = () => { const x = schedById(S.schedUndo); if (x) x.paused = x.paused ? false : 'Paused by you just now'; S.toast = null; };
ACT['pl-rcpt'] = el => { PL().rcpt = PL().rcpt === el.dataset.h ? null : el.dataset.h; mark('pl-receipt'); };
function runsPage() {
  const mine = activeRuns().filter(r => profOfRun(r) === S.profile && inScope('runs', projOfRun(r)));
  const wait = mine.filter(r => waitKind(r)); const now = mine.filter(r => !waitKind(r));
  const sched = schedOf().filter(x => inScope('runs', x.project)); const up = sched.filter(x => !x.paused); const paused = sched.filter(x => x.paused);
  const hist = runHistory().filter(x => inScope('runs', x.project));
  const off = !S.agentRuns ? '<div class="banner off"><p><b>Runs are off.</b> Turn on Agent Runs in <button class="link" data-act="open-settings-runs">Settings › Agent Runs</button>.</p></div>'
    : !runsAllowed('sched') ? '<div class="banner off"><p><b>Scheduled Runs are off.</b> Turn them on in <button class="link" data-act="open-settings-runs">Settings › Agent Runs</button>.</p></div>' : '';
  const hrow = h => {
    const open = PL().rcpt === h.id;
    const st = h.state === 'wait' ? '<span class="state wait">Waiting for you</span>' : h.state === 'stopped' ? '<span class="state plain">Not done</span>' : '<span class="state">Finished</span>';
    return `<button class="plhrow" data-act="${h.waitRun ? 'run-view' : 'pl-rcpt'}" data-h="${esc(h.id)}" data-r="${h.waitRun || ''}" aria-expanded="${open}"><span class="hw">${esc(h.when)}</span><span class="ht"><span>${esc(h.title)}</span><small>${esc(h.result)}</small></span>${st}</button>
      ${open ? `<div class="rcptbox"><div class="plrcpt">${h.rows.map(([k, val]) => `<span>${esc(k)}</span><div>${esc(val)}</div>`).join('')}${h.chat ? `<span>Result</span><div><button class="link" data-act="chat-open" data-c="${esc(h.chat)}">Open the chat</button></div>` : ''}</div></div>` : ''}`;
  };
  return `<div class="pp placepg">${placeHead('runs')}${off}
    ${wait.map(r => `<div class="banner wait"><i class="wd8"></i><p><b>Waiting for you.</b> ${esc(defOf(r).task)}: ${esc(plWaitLine(r))}</p><button class="btn small" data-act="run-view" data-r="${r.id}">Open the Run</button></div>`).join('')}
    ${now.length ? `${plSec('Now')}${now.map(runCard).join('')}` : ''}
    ${plSec('Upcoming')}${weekHTML(up)}
    ${up.map(schedCard).join('')}${overnightOn() ? overnightCard() : ''}${up.length || overnightOn() ? '' : '<p class="plempty">No Scheduled Runs. Type one in the address bar: “Every Monday at 9, …”.</p>'}
    ${plSec('History')}<div class="list">${hist.map(hrow).join('') || '<p class="plempty">No Run has finished yet.</p>'}</div>
    ${paused.length ? `${plSec('Paused')}${paused.map(schedCard).join('')}` : ''}</div>`;
}

/* Skills: this Project's first; with “All of Personal”, every Project's, then the Profile's (any space). */
const SK_PURPOSE = {
  compare: 'Puts the lens orders side by side: the focal length and size of each, each row with its page.',
  hours: 'Opens a museum’s site and reads its opening hours for the day you pick.',
  watch: 'Looks through Auction listings for lens parts and lists what is new since last time. Never bids.',
  'ps-reading': 'Adds the page you are on to your reading list, with today’s date.',
};
const skNeeds = s => { const m = (s.reads || '').match(/Connection “([^”]+)”/); return m ? m[1] : 'No Connections'; };
function skillsPage() {
  const all = allSkills(); const here = curSpace().project; const every = plAll('skills');
  const pids = [...new Set(all.filter(s => s.project && (every || s.project === here)).map(s => s.project))];
  const prof = every ? all.filter(s => !s.project) : [];
  const card = s => {
    const open = PL().stepsOpen[s.id];
    const tl = s.trying ? '<p class="tryline">Trying it on this tab, in Ask mode…</p>'
      : s.tryNeeds ? '<p class="tryline off">Trying starts a Run. Turn on Agent Runs in <button class="link" data-act="open-settings-runs">Settings › Agent Runs</button>.</p>'
      : s.tried ? '<p class="tryline">Tried on this tab, in Ask mode. It stopped before saving anything.</p>' : '';
    return `<div class="skc${s.fresh ? ' fresh' : ''}"><div class="top"><h4>${esc(s.name)}</h4>${s.state === 'tried' ? `<span class="state">Tried · used ${plural(s.uses, 'time')}</span>` : '<span class="state draft">Untested</span>'}</div>
      <p class="purpose">${esc(SK_PURPOSE[s.id] || s.steps.join('; ') + '.')}</p>
      <dl><dt>Source</dt><dd>${esc(s.from)}</dd><dt>Version</dt><dd>${s.v}</dd><dt>Needs</dt><dd>${esc(skNeeds(s))}</dd>${every ? `<dt>Belongs to</dt><dd>${s.project ? esc(nameOf(s.project)) : `${esc(S.profiles[S.profile].name)} (every space)`}</dd>` : ''}</dl>
      ${open ? `<ol class="plsteps">${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>${s.project ? '<button class="link" data-act="pl-sk-edit" data-i="' + s.id + '">Edit the steps on the Project page</button>' : ''}` : ''}
      ${tl}<div class="acts" style="margin-top:2px"><button class="btn small primary" data-act="${s.project ? 'skill-try' : 'sk-try-here'}" data-i="${s.id}">Try</button><button class="btn small" data-act="pl-sk-steps" data-i="${s.id}" aria-expanded="${!!open}">${open ? 'Hide the steps' : 'See the steps'}</button></div></div>`;
  };
  return `<div class="pp placepg">${placeHead('skills')}
    ${pids.map(pid => `${every ? plSec(`In ${esc(nameOf(pid))}`) : ''}<div class="sgrid">${all.filter(s => s.project === pid).map(card).join('')}</div>`).join('')}
    ${every ? `${plSec(`In ${esc(S.profiles[S.profile].name)}, for every space`)}${prof.length ? `<div class="sgrid">${prof.map(card).join('')}</div>` : '<p class="plempty">None yet. A Skill you teach in a plain space is kept here, for every space.</p>'}` : ''}
    ${!pids.length && !every ? '<p class="plempty">No Skills in this Project yet.</p>' : ''}
    <p class="meta plfoot">A Skill has no access of its own. When it runs, it uses only the Connections that Run is lent. <button class="link" data-act="teach-open">Teach a Skill</button></p></div>`;
}
ACT['pl-sk-steps'] = el => { const o = PL().stepsOpen; o[el.dataset.i] = !o[el.dataset.i]; };
ACT['pl-sk-edit'] = el => { const s = partsOf().skills.find(x => x.id === el.dataset.i); toLensesPart('skills'); if (s) partsOf().editSkill = { id: s.id, text: s.steps.join('\n') }; };
ACT['sk-try-here'] = el => {
  const s = PL().profSkills.find(x => x.id === el.dataset.i); if (!s) return;
  if (!S.agentRuns) { s.tryNeeds = true; return; }
  const tab = cur().host ? S.tab : 'run-try';
  openStart('try', { space: S.space, def: { task: `${s.state === 'tried' ? 'Use' : 'Try'} “${s.name}”`, reads: s.reads.replace(/ · needs no Connection$/, ''), skill: s.name, skillV: s.state === 'tried' ? `version ${s.v}` : 'untested', conn: null, steps: s.steps, pages: 1, tab } });
};

/* Files: the Made shelf (each links back to what made it), then the folder on this Mac. */
function filesPage() {
  const every = plAll('files'); const made = madeItems().filter(m => inScope('files', m.project));
  const pids = [...new Set(allFiles().filter(f => inScope('files', f.project)).map(f => f.project))];
  return `<div class="pp placepg">${placeHead('files')}
    ${plSec('Made')}<p class="meta plsub">What Dunton made for you. Each one links back to what made it.</p>
    ${made.length ? `<div class="made">${made.map(m => `<div class="mcard"><div class="mthumb"><div class="${m.thumb}"></div></div><div class="mbody"><b>${esc(m.t)}</b><span class="meta">${esc(m.kind)}${every ? ` · ${esc(nameOf(m.project))}` : ''}</span>
      <button class="mby" data-act="chat-open" data-c="${esc(m.chat)}">${m.byChat ? IC.ask : IC.run}<span>Made by <u>${esc(m.by)}</u> · ${esc(m.when)}</span></button></div></div>`).join('')}</div>` : '<p class="plempty">Nothing made yet. What a Run or a chat makes shows here.</p>'}
    ${pids.map(pid => `${plSec(pids.length > 1 ? `In the folder · ${esc(nameOf(pid))}` : 'In the folder')}<p class="meta plsub">${esc(nameOf(pid))} · a folder on this Mac</p>
      <div class="list">${filesOf(pid).map(f => `<button class="frow" data-act="file-open" data-f="${esc(f.f)}">${IC.file}<span>${esc(f.f)}</span><span class="meta">${esc(f.size || '')}</span><span class="meta">${esc(f.when || '')}</span></button>`).join('')}</div>`).join('')}</div>`;
}

/* A chat as a tab, with its scope card beside it. */
function chatPage(t) {
  const c = allChats().find(x => x.id === t.chat) || PL().runChats.find(x => x.id === t.chat);
  if (!c) return '<div class="pp placepg"><p class="plempty">This chat is gone.</p></div>';
  const sc = c.sched && schedById(c.sched); const run = c.run && RN().runs[c.run];
  const body = c.runChat
    ? `<div class="runv"><p class="who">${IC.run} The Run · ${esc(c.at || c.when)}</p><div class="a"><p>${esc(c.result)}</p></div>${(c.steps || []).length ? `<div class="steps">${c.steps.map(s => `<div>${esc(s)}</div>`).join('')}</div>` : ''}</div>`
    : `<p class="q">${esc(c.q)}</p><div class="a">${(c.a || []).map((s, i) => `<p>${esc(s)}${/[.?!]$/.test(s) ? '' : '.'} <span class="cite">${i + 1}</span></p>`).join('')}</div>`;
  const more = (PL().msgs[c.id] || []).map(m => `<p class="q">${esc(m.q)}</p><div class="a"><p>${esc(m.a)} <span class="cite">1</span></p></div>`).join('');
  const meta = sc ? `<span class="r">From the Scheduled Run “${esc(sc.s)}”</span>` : c.runChat ? `<span class="r">From a Run you started · ${esc(c.at || c.when)}</span>` : `You asked · ${esc(c.when)}`;
  return `<div class="pp chatpg"><div class="chatmain">
      <p class="crumb"><button class="link" data-act="place-go" data-p="chats">${IC.back2} Chats</button><span>·</span><span>${esc(plWhere(c))}</span></p>
      <h1>${esc(c.q)}</h1><p class="cmeta">${meta}</p>
      <div class="msgs">${body}${more}${c.made ? `<p class="meta">Made: ${esc(c.made)}. It is on the Made shelf in Files, and in Library › Made by Runs.</p>` : ''}</div>
      ${asks() ? '<div class="followup"><input id="plFu" placeholder="Ask a follow-up in this chat" autocomplete="off" aria-label="Ask a follow-up in this chat"><button class="btn small primary" data-act="pl-followup">Ask</button></div>' : '<div class="followup off">Answers are off. This chat stays to read.</div>'}
    </div>${scopeCard(run ? { run, chat: { ...c, from: c.from || null } } : { chat: c })}</div>`;
}
ACT['pl-followup'] = () => {
  const i = $('#plFu'); const v = i && i.value.trim(); if (!v) return; const id = cur().chat;
  (PL().msgs[id] = PL().msgs[id] || []).push({ q: v, a: `From this chat and what ${nameOf(curSpace().project)} kept: the page you kept on lens orders answers this, in its section on sizes` });
};
hook('view', t => ({ chats: chatsPage, runs: runsPage, skills: skillsPage, files: filesPage, chat: chatPage }[pageOf(t)] || (() => ''))(t));

/* ---------------- At rest (A): the quiet block above the tabs, and the space-label menu ---------------- */
hook('column', () => {
  const ps = earnedPlaces(); if (!ps.length) return ''; const on = pageOf(cur());
  return `<div class="earned" role="group" aria-label="Places">${ps.map(([id, n]) => `<button class="${on === id ? 'on' : ''}" data-act="place-go" data-p="${id}" data-place="${id}" title="${PLACES[id].name} · right-click to pin">${IC[PLACES[id].icon]}<span>${PLACES[id].name}</span>${plWaitDot(id)}<em>${n}</em></button>`).join('')}</div>`;
});
hook('spaceMenu', () => {
  if (S.layout === 'vtabs' || S.layout === 'sidebar') return '';
  const ps = earnedPlaces(); if (!ps.length) return '';
  return `<div class="hr"></div><h3>Places in ${curProject() ? 'this Project' : esc(S.profiles[S.profile].name)}</h3>${ps.map(([id, n]) => `<button class="mi" role="menuitem" data-act="place-go" data-p="${id}" data-place="${id}">${IC[PLACES[id].icon]}<span>${PLACES[id].name}</span>${plWaitDot(id)}<span class="k">${n}</span></button>`).join('')}`;
});
/* Places 7: a dot on the space label while a Run waits for you, and a row at the top of the space menu. */
hook('after', () => {
  const w = waitingRuns(); if (!w.length) return;
  const b = $('#spacebtn'); const box = b && (b.closest('.space,.plate,.ident') || b.parentElement);
  if (box && !box.querySelector(':scope > .wdot')) { box.classList.add('haswdot'); box.insertAdjacentHTML('beforeend', `<button class="wdot" data-act="pl-wait-go" aria-label="${plural(w.length, 'Run')} waiting for you" title="${plural(w.length, 'Run')} waiting for you"></button>`); }
  const m = $('#spacemenu');
  if (m && !m.querySelector('.plwait')) { const h = m.querySelector('h3'); const html = `<button class="mi plwait" role="menuitem" data-act="pl-wait-go"><i class="wd8"></i><span class="two"><span>Waiting for you</span><small>${esc(defOf(w[0]).task)} · ${WAIT_NAME[waitKind(w[0])].toLowerCase()}${w.length > 1 ? ` · and ${w.length - 1} more` : ''}</small></span></button>`; if (h) h.insertAdjacentHTML('afterend', html); else m.insertAdjacentHTML('afterbegin', html); }
});

/* ---------------- Pins (B): two slots by the address, shared with the learned Reading view pin ---------------- */
const slotsUsed = () => (typeof pinShown === 'function' && pinShown() ? 1 : 0) + PL().pins.length;
hook('toolbar', () => {
  const ps = PL().pins; if (!ps.length) return ''; const on = pageOf(cur());
  return `<span class="pins">${ps.map(id => `<button class="pinb${on === id ? ' on' : ''}" data-act="place-go" data-p="${id}" data-place="${id}" title="${PLACES[id].name} · right-click to unpin" aria-label="${PLACES[id].name}, pinned">${IC[PLACES[id].icon]}<span>${PLACES[id].name}</span>${plWaitDot(id)}<em>${placeCount(id)}</em></button>`).join('')}</span>`;
});
ACT['place-pin'] = el => {
  const id = el.dataset.p; S.menu = null; if (slotsUsed() >= 2 || PL().pins.includes(id)) return;
  PL().pins.push(id); S.pinUndo = id; mark('pl-pin');
  toast(`${PLACES[id].name} is pinned by the address.`, [{ act: 'place-pin-undo', label: 'Undo' }]);
};
ACT['place-pin-undo'] = () => { PL().pins = PL().pins.filter(p => p !== S.pinUndo); S.toast = null; };
ACT['place-unpin'] = el => { const id = el.dataset.p; PL().pins = PL().pins.filter(p => p !== id); S.menu = null; S.pinUndo = id; toast(`Unpinned ${PLACES[id].name}. Its page stays at dunton://${id}.`, [{ act: 'place-repin', label: 'Undo' }]); };
ACT['place-repin'] = () => { if (!PL().pins.includes(S.pinUndo) && slotsUsed() < 2) PL().pins.push(S.pinUndo); S.toast = null; };
ACT['pl-noop'] = () => {};
/* Right-click a place (a row on the Project page, in ⌘K, in the block or the menu, a pin, or a place tab). */
function plPlaceAt(target) {
  const el = target.closest('[data-place]'); if (el && PLACES[el.dataset.place]) return el.dataset.place;
  const pr = target.closest('.pal [data-id^="pl-"]'); if (pr && PLACES[pr.dataset.id.slice(3)]) return pr.dataset.id.slice(3);
  const tb = target.closest(TAB_SEL); const t = tb && tabOf(tb.dataset.tab); return t && PLACES[pageOf(t)] ? pageOf(t) : null;
}
document.addEventListener('contextmenu', e => {
  if (window.Onboarding && window.Onboarding.isOpen()) return;
  const p = plPlaceAt(e.target); if (!p) return;
  e.preventDefault(); e.stopPropagation();   // capture phase: the page and tab menus never open for a place
  const win = $('#win').getBoundingClientRect();
  closeFloating(); S.pal = null; S.card = null;
  S.plctx = { p, x: Math.max(8, Math.min(e.clientX - win.left, win.width - 258)), y: Math.min(e.clientY - win.top + 4, win.height - 120) }; S.menu = 'plctx'; render();
}, true);
hook('menu', () => {
  if (S.menu !== 'plctx' || !S.plctx || S.plctx.x == null) return '';
  const { p, x, y } = S.plctx; const pinned = PL().pins.includes(p); const full = !pinned && slotsUsed() >= 2;
  return `<div class="ctx plctx" id="plctx" style="left:${x}px;top:${y}px" role="menu" aria-label="${PLACES[p].name}">
    <button class="mi" role="menuitem" data-act="place-go" data-p="${p}">${IC[PLACES[p].icon]}<span>Open ${PLACES[p].name}</span></button>
    ${pinned ? `<button class="mi" role="menuitem" data-act="place-unpin" data-p="${p}">${IC.pin}<span>Unpin from the address</span></button>`
      : `<button class="mi" role="menuitem" data-act="${full ? 'pl-noop' : 'place-pin'}" data-p="${p}"${full ? ' aria-disabled="true"' : ''}>${IC.pin}<span class="two"><span>Pin by the address</span><small>${full ? 'Both slots are full. Unpin one first.' : `${2 - slotsUsed()} of 2 slots free`}</small></span></button>`}</div>`;
});
/* The guide opens the menu on a row (S.plctx.anchor); place it once the row is drawn. */
hook('after', () => {
  const c = S.plctx; if (S.menu !== 'plctx' || !c || !c.anchor) return;
  const el = document.querySelector(`#view [data-place="${c.p}"]`) || document.querySelector(`[data-place="${c.p}"]`); if (!el) return;
  const win = $('#win').getBoundingClientRect(); const r = el.getBoundingClientRect();
  S.plctx = { p: c.p, x: Math.max(8, Math.min(r.left - win.left + r.width * 0.55, win.width - 258)), y: Math.min(r.top - win.top + r.height * 0.6, win.height - 120) }; render();
});
hook('settings', sec => sec !== 'shape' ? '' : grp('Places you pinned', 'by the address · two slots, shared with Reading view',
  PL().pins.length ? PL().pins.map(id => srow(PLACES[id].name, `dunton://${id} · pinned by you`, `<button class="btn small" data-act="place-unpin" data-p="${id}">Unpin</button>`)).join('')
    : '<p class="meta">None. Right-click a place (on the Project page, in ⌘K, or a place tab) and choose “Pin by the address”.</p>'));

/* ---------------- The address bar: dunton:// addresses, and a sentence that can be a Scheduled Run ---------------- */
hook('suggTop', q => {
  if (!q) return ''; const lq = q.toLowerCase();
  if (lq.startsWith('dunton')) {
    const rest = lq.replace(/^dunton(:\/?\/?)?/, '').replace(/\/.*$/, '');
    return PLACE_IDS.filter(id => id.startsWith(rest)).map(id => `<button class="mi pltop" data-act="place-go" data-p="${id}">${IC[PLACES[id].icon]}<span class="two"><span>Go to ${PLACES[id].name}</span><small>dunton://${id}</small></span><span class="ret">↵</span></button>`).join('');
  }
  const p = plParse(q); if (!p) return '';
  mark('pl-sched');
  if (!curProject()) return `<button class="mi offcard pltop" data-act="make-project">${IC.clock}<span class="two"><span>Scheduled Runs live in a Project.</span><small>They answer from what a Project kept. Make this a Project…</small></span><span class="ret">↵</span></button>`;
  if (!runsAllowed('sched')) return `<button class="mi offcard pltop" data-act="open-settings-runs">${IC.clock}<span class="two"><span>Scheduled Runs are off.</span><small>Turn them on in Settings › Agent Runs.</small></span><span class="ret">↵</span></button>`;
  return `<button class="mi schedmi pltop" data-act="sched-make">${IC.clock}<span class="two"><span>Make this a Scheduled Run</span><small>Every ${plDayWord(p.day)} at ${plHHMM(p)} · first on ${plNext(p)} · “${esc(p.task)}”</small><small>In ${esc(curProject().name)}, on this Mac. It asks before it acts.</small></span><span class="ret">↵</span></button>`;
});
/* The row on top is what Enter does (item 7), so the rows under it lose their highlight. */
hook('after', () => {
  const top = $('#sugg .pltop'); if (!top) return; top.classList.add('hi');
  document.querySelectorAll('#sugg .mi.hi').forEach(x => { if (x !== top) x.classList.remove('hi'); });
  const ask = $('#sugg [data-act="do-ask"] .ret'); if (ask && plParse(S.addr.text)) ask.textContent = '⌥↵';
});
hook('key', e => {
  if (e.key !== 'Enter' || e.target.id !== 'addrIn' || e.altKey || e.metaKey) return false;
  const text = S.addr.text.trim(); const m = text.toLowerCase().match(/^dunton:\/\/([a-z]+)\/?$/);
  if (m && PLACES[m[1]]) { e.preventDefault(); S.addr = { focus: false, text: '' }; openPlace(m[1]); render(); return true; }
  if (m && m[1] === 'library' && ACT['lib-expand']) { e.preventDefault(); S.addr = { focus: false, text: '' }; ACT['lib-expand'](); render(); return true; }
  if (!plParse(text)) return false;
  e.preventDefault();
  if (!curProject()) { S.addr = { focus: false, text: '' }; ACT['make-project']({ dataset: {} }); }
  else if (!runsAllowed('sched')) { S.addr = { focus: false, text: '' }; ACT['open-settings-runs']({ dataset: {} }); }
  else ACT['sched-make']();
  render(); return true;
});
ACT['sched-make'] = () => {
  const q = S.addr.text.trim(); const p = plParse(q); if (!p || !curProject()) return;
  const id = nextId('sch'); PL().sched.unshift({ id, s: plTidy(q), short: plCap(p.task).split(' ').slice(0, 3).join(' '), project: curSpace().project, profile: S.profile, reach: [] });
  S.addr = { focus: false, text: '' }; openPlace('runs'); PL().fresh = id; S.schedUndo = id; mark('pl-sched');
  toast(`Scheduled. It runs first on ${plNext(p)}, in Ask mode, on this Mac.`, [{ act: 'sched-undo', label: 'Undo' }]);
};
ACT['sched-undo'] = () => { PL().sched = PL().sched.filter(x => x.id !== S.schedUndo); S.toast = null; };
/* Typing in the sentence: the line under it says how Dunton reads it, without a redraw. */
document.addEventListener('input', e => {
  if (e.target.id !== 'plRunIn' || !PL().edit) return;
  PL().edit.text = e.target.value; const pe = plParse(e.target.value); const el = $('#plParse');
  if (el) { el.className = 'parse' + (pe ? '' : ' bad'); el.innerHTML = plParseLine(pe); }
});
hook('key', e => {
  if (e.target.id === 'plRunIn' && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ACT['pl-run-save'](); render(); return true; }
  if (e.target.id === 'plRunIn' && e.key === 'Escape') { PL().edit = null; render(); return true; }
  if (e.target.id === 'plFu' && e.key === 'Enter') { e.preventDefault(); ACT['pl-followup'](); render(); return true; }
  return false;
});
hook('after', () => { const e = S.pl && S.pl.edit; if (!e || !e.focus) return; const el = $('#plRunIn'); if (el) { e.focus = false; el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });

/* ---------------- ⌘K (runs.js morePaletteRows adds these): the places, and Waiting for you ---------------- */
function placePaletteRows() {
  const w = waitingRuns();
  return [...(w.length ? [{ id: 'pl-wait', t: 'Waiting for you', s: `${defOf(w[0]).task} · ${WAIT_NAME[waitKind(w[0])].toLowerCase()}`, w: 'waiting wait needs answer approval runs', act: 'pl-wait-go', rest: true }] : []),
    ...PLACE_IDS.map(id => ({ id: `pl-${id}`, t: PLACES[id].name, s: `dunton://${id} · right-click to pin`, k: String(placeCount(id)), w: `${id} dunton places place ${PLACES[id].line}`, act: 'place-go', data: { p: id }, rest: true }))];
}

/* ---------------- Guide ---------------- */
/* A Run in Ask mode stopped at a question, and one that waits for approval (the Cordouan Run asks to borrow a tab). */
function seedWaiting() {
  runsOn(); const R = RN(); R.runs.cordouan.step = 2; R.runs.cordouan.state = 'lend';
  R.runs.photo = { id: 'photo', task: 'photo', state: 'question', step: 1, page: 1, access: 'ask', tab: 'run-photo', space: 'lenses', started: 'Started 4 minutes ago' };
  addTabToSpace('lenses', 'run-cordouan'); addTabToSpace('lenses', 'run-photo');
}
const G_PL = 'Places';
const plOnMenuLayouts = () => S.layout === 'strip' || S.layout === 'onerow';
STEPS.push(
  { id: 'pl-rows', g: G_PL, t: 'A place earns its row', s: 'Vertical tabs and Sidebar only: a quiet block above the tabs, with counts. Tab strip and One row: a section in the space-label menu. A place shows only once it holds something.', go: () => { prep('project'); if (plOnMenuLayouts()) S.menu = 'space'; } },
  { id: 'pl-pages', g: G_PL, t: 'Chats, Runs, Skills and Files', s: 'Each is a page with an address, like dunton://chats, open as a tab. “This Project” or all of Personal.', go: () => { prep('project'); openPlace('chats'); } },
  { id: 'pl-pin', g: G_PL, t: 'Pin a place', s: 'Right-click a place (on the Project page, in ⌘K, in the places block or a place tab) and choose “Pin by the address”. Two slots. Right-click a pin to unpin it.', go: () => { prep('project'); S.menu = 'plctx'; S.plctx = { p: 'runs', anchor: true }; } },
  { id: 'pl-wait', g: G_PL, t: 'Waiting for you', s: 'An amber dot on the space label. One Run needs an answer; another needs your approval. Chats › Waiting for you lists both.', go: () => { prep('project'); seedWaiting(); openPlace('chats', 'wait'); } },
  { id: 'pl-scope', g: G_PL, t: 'What a chat could use', s: 'Beside every chat and Run: what it answered from, what it could reach (each with Take back), its folder, where it ran, its mode.', go: () => { prep('project'); openChat('rc-papers'); } },
  { id: 'pl-lines', g: G_PL, t: 'Three lines in your words', s: 'At the top of the Project page: an Ask or a Run, from what it kept. “Not these” hides them until next week.', go: () => { prep('project'); runsOn(false); } },
  { id: 'pl-back', g: G_PL, t: 'A Run comes back as a chat', s: 'The Run finishes in a moment and lands, unread, in the Project’s Chats. Open the chat from the toast.', go: () => { prep('article'); runsOn(false); RN().runs.compare = { id: 'compare', task: 'compare', state: 'running', step: 2, page: 6, access: 'ask', tab: 'run-compare', space: 'lenses', started: 'Started 2 minutes ago' }; addTabToSpace('lenses', 'run-compare'); S.tab = 'run-compare'; } },
  { id: 'pl-sched', g: G_PL, t: 'A Scheduled Run is one sentence', s: 'Type “every Friday at 4, …” in the address bar: “Make this a Scheduled Run”. Enter makes it. With Agent Runs off, the row says how to turn them on.', go: () => { prep('project'); runsOn(false); S.addr = { focus: true, text: 'every friday at 4 summarise what this space kept' }; } },
  { id: 'pl-edit', g: G_PL, t: 'Change a Run by its sentence', s: 'Runs › click a sentence. Dunton says how it reads it; Save, or Pause this Run. Beside it: what this Run may use.', go: () => { prep('project'); runsOn(false); openPlace('runs'); PL().edit = { id: 'watch', text: schedById('watch').s, focus: true }; } },
  { id: 'pl-receipt', g: G_PL, t: 'Each Run leaves a receipt', s: 'Runs › History: click a Run for its receipt. What it read, reached and wrote, and the chat it came back as.', go: () => { prep('project'); runsOn(false); openPlace('runs'); PL().rcpt = 'rc-papers'; } },
  { id: 'pl-files', g: G_PL, t: 'Made, and what made it', s: 'Files › Made: each thing links back to the chat or Run that made it. Then the folder on this Mac.', go: () => { prep('project'); openPlace('files'); } },
  { id: 'pl-plain', g: G_PL, t: 'Skills and chats in a plain space', s: 'General keeps nothing, yet its Skills and chats belong to Personal. Teach a Skill here; it is kept for every space.', go: () => { prep('g-fresnel'); openPlace('skills'); } },
  { id: 'pl-off', g: G_PL, t: 'With Runs off', s: 'The Runs page says so and links to Settings › Agent Runs; the week is struck through. Trying a Skill says the same.', go: () => { prep('project'); openPlace('runs'); } },
  { id: 'pl-overnight', g: G_PL, t: 'Review today’s notes overnight', s: 'When the switch in Settings › Agent Runs is on, it shows in Runs › Upcoming. It only proposes.', go: () => { prep('project'); runsOn(false); S.overnight = S.overnight && typeof S.overnight === 'object' ? { ...S.overnight, personal: true } : true; openPlace('runs'); } },
);
