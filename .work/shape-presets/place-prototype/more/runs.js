'use strict';
/* ------------------------------------------------------------------ *
 * Runs (R1–R13): the start card (what it reads, Ask or Full access),   *
 * the Run's working tab under the coloured Run bar (Stop, Take over /  *
 * Continue, right-click › Run colour…), a Run that needs you,        *
 * lending a signed-in tab, the Banking guards (exact rows, page by     *
 * page, only the model on this Mac), Scheduled Runs that need Agent    *
 * Runs, receipts, and an outside agent's refused request.              *
 * Replaces the stand-ins Run it / Run again / Try it / Refresh.         *
 * Needs more/pageactions.js first (pageTop, tabCard, tabMore hooks).   *
 * ------------------------------------------------------------------ */

/* ---------------- What each Run does ---------------- */
const CONN_HOST = { 'Museum archive': 'archive.maritime-museum.example', 'Auction listings': 'lots.auction-house.example' };
const RUN_TASKS = {
  cordouan: { task: 'Find who made the Cordouan lens', reads: '6 pages you kept in this Project, then the Museum archive', skill: null, conn: 'Museum archive', connStep: 2,
    steps: ['Open your kept pages', 'Read them', 'Check the Museum archive'], pages: 6, tab: 'run-cordouan' },
  compare: { task: 'Compare lens orders 1–6', reads: '6 pages you kept in this Project', skill: 'Compare lens orders', skillV: 'version of 28 Oct', conn: null,
    steps: ['Open each lens-order page you kept', 'Read the focal length and size', 'Make a table, citing each page'], pages: 6, tab: 'run-compare' },
  watch: { task: 'Watch auctions for lens parts', reads: 'Auction listings, through your sign-in', skill: 'Watch listings', skillV: 'version 1', conn: 'Auction listings', connStep: 0,
    steps: ['Open Auction listings', 'Search for lens parts', 'List what is new since last time'], pages: 1, tab: 'run-watch' },
  photo: { task: 'Find the museum’s photo of the 3½-order lens', reads: 'Your note “Compare the sizes across the lens orders”, then the Museum archive’s public pages', skill: null, conn: null,
    steps: ['Read your note', 'Search the Museum archive', 'Bring back the photo and where it came from'], pages: 1, tab: 'run-photo' },
  bank: { task: 'Find what I spent on lens parts this year', reads: 'Pages on online.northwindbank.example, one at a time', skill: null, conn: null, bank: true,
    steps: ['Read the Accounts page', 'Read the October statement', 'Add up what you spent'], pages: 2, tab: 'b-accounts' },
};
TABS.push(
  { id: 'run-cordouan', page: 'wiki', title: 'Cordouan lighthouse — Lumen', host: 'lumen-encyclopedia.example', path: '/p/Cordouan_Lighthouse', fav: 'W', favBg: '#6B6F5E' },
  { id: 'run-compare', page: 'pdf', pdfPage: 12, title: 'Optics of lighthouse lenses (PDF)', host: 'optics-archive.example', path: '/lenses.pdf', fav: 'O', favBg: '#7A4E2D' },
  { id: 'run-try', page: 'museum', title: 'Visit — Maritime Museum', host: 'maritime-museum.example', path: '/visit', fav: 'M', favBg: '#2B5876' },
  { id: 'run-photo', page: 'archive', title: 'Search: 3½-order lens — Museum archive', host: 'archive.maritime-museum.example', path: '/search?q=3.5+order+lens', fav: 'M', favBg: '#2B5876' },
  { id: 'run-watch', page: 'auction', title: 'Lens parts — Auction listings', host: 'lots.auction-house.example', path: '/search?q=lens+parts', fav: 'A', favBg: '#7B3F00' },
  { id: 'si-museum', page: 'runsignin', conn: 'Museum archive', title: 'Sign in — Museum archive', host: 'archive.maritime-museum.example', path: '/signin', fav: 'M', favBg: '#2B5876' },
  { id: 'si-auction', page: 'runsignin', conn: 'Auction listings', title: 'Sign in — Auction listings', host: 'lots.auction-house.example', path: '/signin', fav: 'A', favBg: '#7B3F00' },
);
const BANK_ROWS = [['3 Nov', 'Harbour Lighting', -84], ['28 Oct', 'lots.auction-house.example', -120], ['21 Oct', 'Maritime Museum membership', -45], ['1 Nov', 'Salary', 2140]];
const money = n => `${n < 0 ? '−' : '+'}£${Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`;

const RN = () => S.rn || (S.rn = { runs: {}, recorded: [], start: null, macModel: true, signed: {}, seq: 0 });
const ACTIVE = ['running', 'paused', 'checking', 'lend', 'needs', 'askpage', 'rows', 'question'];
/* Waiting for you (Places 7): a Run in Ask mode stopped at a question needs an answer; one that wants to borrow,
 * read a bank page or send rows needs your approval. The two are never mixed. */
const waitKind = r => r.state === 'question' ? 'answer' : ['lend', 'needs', 'askpage', 'rows'].includes(r.state) ? 'approval' : null;
const WAIT_NAME = { answer: 'Needs an answer', approval: 'Needs your approval' };
const activeRuns = () => Object.values(RN().runs).filter(r => ACTIVE.includes(r.state));
const runOnTab = id => activeRuns().find(r => r.tab === id || r.needsTab === id) || Object.values(RN().runs).find(r => r.tab === id && (r.state === 'done' || r.state === 'ended' || r.state === 'stopped') && !r.barGone);
const defOf = r => r.def || RUN_TASKS[r.task];
/* The guide's Runs steps start with Agent Runs on, as if turned on earlier, and the Cordouan Run at step 2 of 3. */
function runsOn(withNow = true) {
  S.agentRuns = true; const rr = runRows(); rr.tab = true; rr.sched = true;
  if (withNow) RN().runs.cordouan = { id: 'cordouan', task: 'cordouan', state: 'running', step: 1, page: 4, access: 'ask', tab: 'run-cordouan', started: 'Started 10 minutes ago' };
}
function addTabToSpace(sid, id) { const sp = S.spaces[sid]; if (sp.tabs.includes(id)) return; const at = sp.tabs.indexOf(S.projects[sp.project] && S.projects[sp.project].tab); if (at >= 0) sp.tabs.splice(at, 0, id); else sp.tabs.push(id); }
function goToRun(r) {
  const tab = r.needsTab && r.state === 'needs' ? r.needsTab : r.tab;
  let sid = spaceOfTab(tab); if (!S.spaces[sid].tabs.includes(tab)) { sid = r.space || S.space; addTabToSpace(sid, tab); }
  closeFloating(); S.card = null; S.sheet = null;
  if (sid !== S.space) switchSpace(sid, tab); else enterTab(tab);
  mark('run-tab');
}
/* What the Run bar says it is doing now. */
function stepLine(r) {
  const d = defOf(r);
  if (r.task === 'cordouan') return r.step === 0 ? 'Opening your kept pages' : r.step === 1 ? `Reading kept page ${r.page} of 6` : 'Reading the Museum archive';
  if (r.task === 'compare') return r.step === 1 ? `Reading kept page ${r.page} of 6` : d.steps[r.step];
  if (r.task === 'bank') return d.steps[r.step];
  return d.steps[r.step] || '';
}
const stepOf = r => `Step ${Math.min(r.step + 1, defOf(r).steps.length)} of ${defOf(r).steps.length}`;

/* ---------------- R1: the start card ---------------- */
function openStart(task, extra = {}) { closeFloating(); S.pal = null; RN().start = { task, access: 'ask', ...extra }; S.sheet = 'run-start'; S.runStartFocus = true; mark('run-start'); }
/* Focus (item 9). The core gives a sheet focus, keeps Tab inside and returns focus on close. The start card
 * starts on its chosen radio, and the arrows move between Ask and Full access. Runs redraw every 1.5 s; the
 * control that had focus gets it back (focusKey), so a ticking Run never steals it. */
const focusKey = el => el && el.dataset ? ['act', 'r', 'i', 'a', 'p', 'c'].map(k => el.dataset[k] ? `[data-${k}="${CSS.escape(el.dataset[k])}"]` : '').join('') : null;
function refocus(key) { if (!key) return; const el = document.querySelector(key); if (el && document.activeElement !== el) el.focus({ preventScroll: true }); }
hook('after', () => { if (S.runStartFocus && S.sheet === 'run-start') { S.runStartFocus = false; refocus('.runstart .radio.on'); } });
hook('key', e => {
  if (S.sheet !== 'run-start' || !(e.key === 'ArrowDown' || e.key === 'ArrowUp') || !e.target.classList.contains('radio')) return false;
  e.preventDefault(); RN().start.access = RN().start.access === 'ask' ? 'full' : 'ask'; render(); refocus('.runstart .radio.on'); return true;
});
ACT['run-open-start'] = el => openStart(el.dataset.r);
ACT['toast-run'] = el => openStart(el && el.dataset && el.dataset.i === 'watch' ? 'watch' : 'compare');
ACT['toast-refresh'] = () => openStart('compare', { refresh: true });
const skillTryInPlace = ACT['skill-try'];   // Builder 2's in-place line (needs Agent Runs) and the Save-as-a-Skill test
ACT['skill-try'] = el => {
  if (el.dataset.ss || !runsAllowed('tab')) return skillTryInPlace(el);
  const s = partsOf().skills.find(x => x.id === el.dataset.i); if (!s) return;
  openStart('try', { def: { task: `Try “${s.name}”`, reads: s.reads.replace(/ · needs no Connection$/, ''), skill: s.name, skillV: s.v > 1 ? `version ${s.v}` : 'a draft, not tried yet', conn: null, steps: s.steps, pages: 1, tab: 'run-try' }, skillId: s.id });
};
ACT['run-access'] = el => { RN().start.access = el.dataset.a; };
ACT['run-cancel'] = () => { const st = RN().start; RN().start = null; S.sheet = null; toast(`Cancelled. “${(st.def || RUN_TASKS[st.task]).task}” did not start, and nothing was read.`); };
ACT['run-reads'] = () => { RN().start.readsOpen = !RN().start.readsOpen; };
ACT['run-go'] = () => {
  const st = RN().start; const d = st.def || RUN_TASKS[st.task]; if (!runsAllowed('tab')) return;
  if (d.bank && !RN().macModel) return;
  const id = st.task === 'try' ? `try-${++RN().seq}` : st.task;
  const r = { id, task: st.task, def: st.def, skillId: st.skillId, state: d.bank ? 'askpage' : 'running', step: 0, page: 1, access: st.access, tab: d.tab, space: d.bank ? spaceOfTab('b-accounts') : spaceOfTab('project'), started: 'Started just now', refresh: st.refresh };
  if (st.space) r.space = st.space;
  if (d.conn && d.connStep === 0) r.state = 'lend';
  RN().runs[id] = r; RN().start = null; S.sheet = null; S.make = null; goToRun(r);
};
/* The pages a Run that reads kept pages will open, listed before Start (item 13). */
const KEPT_PAGES = ['Fresnel lens — how lighthouses reach the horizon', 'Cordouan lighthouse — Lumen', 'Optics of lighthouse lenses (PDF)', 'How the Fresnel lens… | Forum', 'First-order lenses — lighthouse-heritage.example', 'Lens orders, a table — optics-archive.example'];
function startCard() {
  const st = RN().start; const d = st.def || RUN_TASKS[st.task]; const allowed = runsAllowed('tab');
  const noModel = d.bank && !RN().macModel;
  const radio = (a, name, line) => `<button class="radio${st.access === a ? ' on' : ''}" role="radio" aria-checked="${st.access === a}" tabindex="${st.access === a ? 0 : -1}" data-act="run-access" data-a="${a}"><i></i>${name}<small>${line}</small></button>`;
  const listable = /^6 pages you kept/.test(d.reads);
  const reads = listable ? `<button class="link rdlink" data-act="run-reads" aria-expanded="${!!st.readsOpen}">${esc(d.reads)} ${st.readsOpen ? '⌃' : '›'}</button>${st.readsOpen ? `<ol class="rdlist">${KEPT_PAGES.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}` : esc(d.reads);
  // What Full access still asks about: it never lends, reads a bank page or keeps anything on its own.
  const still = [d.conn ? `lending your signed-in tab on ${CONN_HOST[d.conn]}` : '', d.bank ? 'reading each page of this bank site' : '', d.bank ? '' : 'keeping anything'].filter(Boolean);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet runstart" data-stop="1" style="width:560px" role="dialog" aria-modal="true" aria-label="Start a Run: ${esc(d.task)}">
    <h2>${esc(d.task)}</h2>
    <p class="lead">${st.refresh ? 'Refreshing “Lens orders” starts this Run. ' : ''}Before it starts, here is what it will read and use.</p>
    <div class="rcpt big"><span>Reads</span><b>${reads}</b>
      <span>Uses</span><b>${d.skill ? `Skill “${esc(d.skill)}” (${esc(d.skillV)})` : 'No Skill'} · ${d.conn ? `Connection “${esc(d.conn)}”, through your sign-in, read only` : 'no Connection'}</b>
      <span>Model</span><b>${d.bank ? 'In Banking only the model on this Mac is used.' : 'The model on this Mac'}</b>
      <span>Keeps</span><b>${d.bank ? 'Nothing. Banking keeps nothing.' : 'Nothing until you say so'}</b></div>
    ${d.conn ? `<p class="fline">It will ask to borrow your signed-in tab on ${esc(CONN_HOST[d.conn])}, read only, and give it back after.</p>` : ''}
    <p class="flab" id="rsaccess">How much it may do</p>
    <div class="radios" role="radiogroup" aria-labelledby="rsaccess">${radio('ask', 'Ask', 'It asks before it opens a new site, sends anything, or keeps anything.')}${radio('full', 'Full access', 'Continues within the access shown here. A coloured edge shows round the window while it works.')}</div>
    ${st.access === 'full' ? `<p class="small stillasks">Even with Full access it still asks before ${still.join(' and ')}.</p>` : ''}
    ${!allowed ? `<div class="palcard runoff"><p>Runs are off. Turn on Agent Runs in Settings.</p><button class="btn small primary" data-act="run-settings">Open Settings</button></div>`
      : noModel ? `<div class="palcard runoff"><p>This Run can’t read the page: no model on this Mac is set up.</p><button class="btn small" data-act="open-settings-answers">Settings › Answers</button></div>` : ''}
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="run-cancel">Cancel</button><button class="btn primary" data-act="run-go" ${allowed && !noModel ? '' : 'disabled'}>Start</button></div>
  </div></div>`;
}
ACT['run-settings'] = () => { RN().start = null; S.sheet = null; openSettings('runs'); };
ACT['pal-open-runs'] = () => { S.pal = null; openSettings('runs'); };

/* ---------------- The Run moves on (one timer for all Runs) ---------------- */
let runTimer = null;
function tickRuns() {
  const list = Object.values(RN().runs).filter(r => r.state === 'running' || r.state === 'checking');
  if (!list.length) { clearInterval(runTimer); runTimer = null; return; }
  const key = document.activeElement && document.activeElement !== document.body ? focusKey(document.activeElement.closest('[data-act]')) : null;
  list.forEach(advance); render(); refocus(key);
}
function ensureTimer() { if (!runTimer && Object.values((S.rn || {}).runs || {}).some(r => r.state === 'running' || r.state === 'checking')) runTimer = setInterval(tickRuns, 1500); }
hook('after', ensureTimer);
function advance(r) {
  const d = defOf(r);
  if (r.state === 'checking') { if (Date.now() - r.checkAt > 1200) r.state = 'running'; return; }   // it looks for at least a moment
  if (r.task === 'cordouan' || r.task === 'compare') {
    if (r.step === 0) { r.step = 1; r.page = r.task === 'compare' ? 3 : r.page; return; }
    if (r.step === 1 && r.page < 6) { r.page += r.task === 'compare' ? 3 : 1; return; }
    if (r.step === 1) { r.step = 2; if (d.conn && !r.takenBack) r.state = 'lend'; else if (d.conn) r.lent = 'none'; return; }
    return finish(r);
  }
  if (r.task === 'bank') {
    if (r.step === 0) { r.step = 1; r.state = 'askpage'; return; }
    if (r.step === 1) { r.step = 2; r.state = 'rows'; r.rows = BANK_ROWS.map(x => x.slice()); S.sheet = 'run-rows'; S.rowsFor = r.id; return; }
    return finish(r);
  }
  if (r.task === 'photo' && r.step === 1 && !r.answer) {
    if (r.access === 'ask') { r.state = 'question'; return; }
    r.answer = 'The Cordouan spare'; r.guessed = true;   // Full access goes on with its best guess and says so
  }
  if (r.step < d.steps.length - 1) { r.step++; return; }
  finish(r);
}
function finish(r) {
  const d = defOf(r); r.state = 'done'; r.when = 'just now';
  if (r.lent === 'lent') { r.lent = 'back'; toast(`Done. Your ${d.conn} tab was taken back.`, { act: 'run-view-tab', label: 'See the Run' }); S.toastRun = r.id; }
  if (r.skillId) { const s = partsOf().skills.find(x => x.id === r.skillId); if (s) { s.state = 'tried'; s.uses = (s.uses || 0) + 1; s.fresh = false; s.tryNeeds = false; } }
  if (r.task === 'compare') { const s = partsOf().skills.find(x => x.id === 'compare'); if (s) s.uses++; }
  RN().recorded.unshift(receiptOf(r)); mark('run-tab');
  if (typeof landRunChat === 'function') landRunChat(r);   // Places 8: the result comes back as an unread chat
}
ACT['run-view-tab'] = () => { const r = RN().runs[S.toastRun]; S.toast = null; if (r) goToRun(r); };
/* What the receipt says: what it read, used, changed and kept (R11: the Skill's version). */
function resultOf(r) {
  if (r.task === 'cordouan') return r.lent === 'none' ? 'Your kept pages say Fresnel designed it but do not name the maker. The Museum archive was not checked.' : 'François Soleil, a Paris optician, built the lens to Fresnel’s design in 1823.';
  if (r.task === 'compare') return 'The same 6 rows as yesterday. Nothing changed.';
  if (r.task === 'watch') return r.lent === 'none' ? 'Not run: you did not lend the Auction listings tab.' : '2 new lots since last Monday: a third-order prism ring (£260) and a brass lamp holder (£45).';
  if (r.task === 'bank') { const lens = (r.sent || []).filter(x => x[1] === 'lots.auction-house.example'); const sum = -lens.reduce((a, x) => a + x[2], 0);
    return r.sent && r.sent.length ? (lens.length ? `You spent £${sum.toFixed(2)} on lens parts this year: one auction lot on 28 Oct. The £84.00 Harbour Lighting lamp is a lamp, so it is left out.` : 'In the rows you sent, nothing was spent on lens parts.') : 'Nothing was sent, so nothing was added up.'; }
  if (r.task === 'photo') return `${r.answer || 'The Cordouan spare'}: a photo from 1912, lens in its brass frame, on the archive’s page 14.${r.guessed ? ' It picked this one itself (Full access).' : ''}`;
  return `Done. “${defOf(r).skill}” worked on this tab: the museum opens 10:00–17:00, Tuesday to Sunday.`;
}
function receiptOf(r) {
  const d = defOf(r);
  const rows = [['Read', r.task === 'bank' ? `${plural(r.readPages || 0, 'page')} on online.northwindbank.example, each after you said yes` : d.reads + (r.lent === 'none' ? ' (not the Museum archive)' : '')],
    ['Used', `${d.skill ? `Skill “${d.skill}” (${d.skillV})` : 'No Skill'} · ${d.conn ? `Connection “${d.conn}”` : 'no Connection'}${d.bank ? ' · only the model on this Mac' : ''}`]];
  if (d.conn && r.lent && r.lent !== 'none') rows.push(['Lent', `Your signed-in tab on ${CONN_HOST[d.conn]}, read only · Taken back`]);
  if (d.bank) rows.push(['Used on this Mac', r.sent ? `${r.sent.length} of 4 rows${r.sent.length < 4 ? `; you removed ${BANK_ROWS.filter(b => !r.sent.some(x => x[1] === b[1])).map(b => b[1]).join(', ')}` : ''}` : 'Nothing']);
  rows.push(['Changed', 'Nothing outside this Project'.replace('this Project', d.bank ? 'the bank' : 'this Project')], ['Kept', d.bank ? 'Nothing. Banking keeps nothing.' : r.keptAnswer ? 'The answer, as a note in Knowledge' : 'Nothing yet']);
  return { id: r.id, task: d.task, state: r.state === 'done' ? 'Done' : r.state === 'ended' ? 'Stopped by you' : 'Stopped', when: 'just now', rows, result: resultOf(r), access: r.access };
}

/* ---------------- R2, R3, R4, R6, R8: the Run bar on its working tab ---------------- */
function runBar(t) {
  const r = runOnTab(t.id); if (!r) return '';
  const d = defOf(r); const full = r.access === 'full' && ACTIVE.includes(r.state) ? '<span class="fachip">Full access</span>' : '';
  const btn = (act, label, cls = '', extra = '') => `<button class="btn small ${cls}" data-act="${act}" data-r="${r.id}"${extra}>${label}</button>`;
  const end = btn('run-end', 'Stop', 'ghost');   // K2: one word, everywhere
  const scope = ACTIVE.includes(r.state) ? btn('run-scope', 'What it can use', 'ghost', ` aria-expanded="${!!(S.scopeOpen || {})[r.id]}"`) : '';
  const lead = `<span class="rico">${IC.run}</span><b>${esc(d.task)}</b>`;
  const say = txt => `<span role="status">${txt}</span>`;
  let body;
  if (r.needsTab === t.id && r.state === 'needs') body = `${lead}${say('· Needs your approval: sign in below. The Run never sees what you type.')}${full}<span class="grow"></span>${end}`;
  else if (r.state === 'running') body = `${lead}${say(`· ${stepOf(r)} · ${esc(stepLine(r))}`)}${full}<span class="grow"></span>${scope}${btn('run-take', 'Take over')}${end}`;
  else if (r.state === 'paused') body = `${lead}${say('· Paused · you have the page. Continue checks what changed, then goes on.')}<span class="grow"></span>${btn('run-continue', 'Continue', 'primary')}${end}`;
  else if (r.state === 'checking') body = `${lead}${say('· Checking what changed…')}${full}<span class="grow"></span>${end}`;
  else if (r.state === 'question') body = `${lead}${say(`· Needs an answer: ${esc(QUESTION.text)}`)}<span class="grow"></span>${QUESTION.options.map((o, i) => btn('run-answer', esc(o), i ? '' : 'primary', ` data-i="${i}"`)).join('')}${end}`;
  else if (r.state === 'lend') body = `${lead}${say(`· Needs your approval: lend your signed-in tab on ${esc(CONN_HOST[d.conn])} to this Run? Read only.`)}<span class="grow"></span>${btn('run-lend', 'Lend for this Run', 'primary')}${btn('run-nolend', 'Don’t lend')}`;
  else if (r.state === 'needs') body = `${lead}${say(`· Needs your approval: sign in to ${esc(d.conn)}.`)}<span class="grow"></span>${btn('run-needs-open', 'Open the tab', 'primary')}${end}`;
  else if (r.state === 'askpage') body = `${lead}${say(`· Needs your approval: read this page? ${esc(t.host)}${r.step === 0 ? '/accounts' : '/statements/october'} · It asks on every page of this site, even with Full access.`)}<span class="grow"></span>${btn('run-readpage', 'Read this page', 'primary')}${btn('run-skippage', 'Skip')}${end}`;
  else if (r.state === 'rows') body = `${lead}${say('· Needs your approval: choose the rows it may use. Built on this Mac.')}<span class="grow"></span>${btn('run-rows-open', 'Choose rows', 'primary')}${end}`;
  else if (r.state === 'done') body = `${lead}${say(`· Done · ${esc(resultOf(r))}`)}<span class="grow"></span>${btn('run-receipt', 'See the receipt')}<button class="ib" data-act="run-bar-x" data-r="${r.id}" aria-label="Close">${IC.close}</button>`;
  else body = `${lead}${say(`· ${r.state === 'ended' ? 'Stopped. Its access ended; nothing it found was kept.' : 'Stopped. Nothing was sent.'}`)}<span class="grow"></span><button class="ib" data-act="run-bar-x" data-r="${r.id}" aria-label="Close">${IC.close}</button>`;
  const card = (S.scopeOpen || {})[r.id] && ACTIVE.includes(r.state) && typeof scopeCard === 'function' ? `<div class="runscope">${scopeCard({ run: r })}</div>` : '';
  return `<div class="runbar ${r.state}" id="runbar" data-r="${r.id}" title="Right-click for Run colour">${body}</div>${card}`;
}
/* The question a Run in Ask mode can stop at (Places 7: Needs an answer). */
const QUESTION = { text: 'The archive has two 3½-order lenses. Which one?', options: ['The Cordouan spare', 'The Hourtin lens'] };
ACT['run-answer'] = el => { const r = runOf(el); if (!r) return; r.answer = QUESTION.options[+el.dataset.i]; r.state = 'running'; r.step = 2; toast(`Answered: ${r.answer}. The Run goes on.`); };
ACT['run-scope'] = el => { S.scopeOpen = S.scopeOpen || {}; S.scopeOpen[el.dataset.r] = !S.scopeOpen[el.dataset.r]; };
hook('pageTop', runBar);
const runOf = el => RN().runs[el.dataset.r] || runOnTab(S.tab);
ACT['run-take'] = el => { const r = runOf(el); r.state = 'paused'; mark('run-tab'); };
ACT['run-continue'] = el => { const r = runOf(el); r.state = 'checking'; r.checkAt = Date.now(); };
ACT['run-end'] = el => { const r = runOf(el); if (!r) return; S.card = null; S.sheet = null; r.state = 'ended'; if (r.lent === 'lent') r.lent = 'back'; RN().recorded.unshift(receiptOf(r)); mark('run-tab'); toast('Stopped. Its access ended.'); };
ACT['run-lend'] = el => { const r = runOf(el); const d = defOf(r); r.lent = 'lent'; mark('run-needs');
  if (!RN().signed[d.conn]) { r.state = 'needs'; r.needsTab = d.conn === 'Museum archive' ? 'si-museum' : 'si-auction'; } else r.state = 'running'; };
ACT['run-nolend'] = el => { const r = runOf(el); r.lent = 'none'; if (r.task === 'watch') { r.state = 'stopped'; RN().recorded.unshift(receiptOf(r)); return; } r.state = 'running'; };
ACT['run-needs-open'] = el => { const r = runOf(el); addTabToSpace(spaceOfTab(r.tab), r.needsTab); enterTab(r.needsTab); };
ACT['run-readpage'] = el => { const r = runOf(el); r.readPages = (r.readPages || 0) + 1; r.state = 'running'; mark('run-bank'); };
ACT['run-skippage'] = el => { const r = runOf(el); r.state = 'running'; toast('Skipped. The Run did not read this page.'); };
ACT['run-rows-open'] = el => { const r = runOf(el); S.sheet = 'run-rows'; S.rowsFor = r.id; };
ACT['run-receipt'] = el => { const r = runOf(el); S.sheet = 'run-receipt'; S.receiptFor = r.id; };
ACT['run-bar-x'] = el => { const r = runOf(el); r.barGone = true; };
ACT['run-view'] = el => { const r = RN().runs[el.dataset.r]; if (r) goToRun(r); };
/* R3: clicking in the working tab takes over. */
document.addEventListener('pointerdown', e => {
  const v = e.target.closest('#view'); if (!v || e.target.closest('.runbar,.runscope,.panehd,.selbar')) return;
  const pane = e.target.closest('.pane'); const id = pane ? pane.dataset.t : S.tab;
  const r = activeRuns().find(x => x.tab === id && x.state === 'running'); if (!r) return;
  r.state = 'paused'; mark('run-tab'); render();
});
/* R4: the sign-in tab. The Run waits; it never sees what is typed here. */
hook('view', t => {
  if (pageOf(t) !== 'runsignin') return '';
  const done = RN().signed[t.conn];
  return `<div class="signin runsi"><div class="sicard"><b>${esc(t.conn)}</b><p class="meta">${esc(t.host)}</p>
    ${done ? `<p>You are signed in.</p>` : `<label class="fld"><span>Email</span><input id="siEmail" value="" placeholder="you@example.com" autocomplete="off"></label>
    <label class="fld"><span>Password</span><input id="siPass" type="password" value="" autocomplete="off"></label>
    <div class="acts"><button class="btn primary" data-act="run-signin" data-c="${esc(t.conn)}">Sign in</button></div>`}</div></div>`;
});
ACT['run-signin'] = el => {
  const c = el.dataset.c; RN().signed[c] = true; mark('run-needs');
  const r = activeRuns().find(x => x.state === 'needs' && defOf(x).conn === c);
  if (r) { r.state = 'running'; r.needsTab = null; toast(`Signed in. The Run goes on with ${c}; it never saw what you typed.`, { act: 'run-view-tab', label: 'Back to the Run' }); S.toastRun = r.id; }
  else toast(`Signed in to ${c}. On Monday the Run asks you to lend this tab, then gives it back.`);
};
/* Pages the Runs work on. */
hook('view', t => pageOf(t) === 'museum' ? `<div class="wk"><div class="wk-top"><b>Maritime Museum</b><span>Visit</span></div><h1>Plan your visit</h1><p>Open Tuesday to Sunday, 10:00–17:00. Closed on Mondays.</p><p>The Lens Gallery is on the first floor. Entry is free for members.</p></div>`
  : pageOf(t) === 'archive' ? `<div class="wk"><div class="wk-top"><b>Museum archive</b><span>Search: 3½-order lens</span></div><h1>2 results</h1><p>3½-order lens, Cordouan spare · photographed 1912 · page 14</p><p>3½-order lens, Hourtin lighthouse · photographed 1931 · page 22</p></div>`
  : pageOf(t) === 'auction' ? `<div class="wk"><div class="wk-top"><b>Auction listings</b><span>Search: lens parts</span></div><h1>Lens parts · 14 lots</h1><p>Third-order prism ring, brass mount · £260 · new</p><p>Brass lamp holder, 1890s · £45 · new</p><p>Fresnel lens fragment, sixth order · £120 · sold 28 Oct</p></div>` : '');

/* ---------------- R7: the exact rows, on this Mac ---------------- */
function rowsSheet() {
  const r = RN().runs[S.rowsFor]; if (!r) return '';
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:560px" role="dialog" aria-label="Choose rows for this Run">
    <h2>Choose rows for this Run</h2><p class="lead">Built on this Mac from the bank page, for the Run “${esc(defOf(r).task)}”. Remove any row you do not want it to use.</p>
    <p class="meta rowscount">${r.rows.length} of 4 rows chosen</p>
    <table class="rowsx"><thead><tr><th>Date</th><th>Payee</th><th>Amount</th><th></th></tr></thead><tbody>
    ${r.rows.map((x, i) => `<tr><td>${x[0]}</td><td>${esc(x[1])}</td><td class="amt">${money(x[2])}</td><td><button class="ib" data-act="row-x" data-i="${i}" aria-label="Remove ${esc(x[1])}">${IC.close}</button></td></tr>`).join('')}</tbody></table>
    ${r.rows.length < 4 ? `<p class="small">${plural(4 - r.rows.length, 'row')} removed. They stay on this Mac.</p>` : ''}
    <p class="small">Only the model on this Mac reads them. Nothing leaves this Mac.</p>
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="rows-no">Don’t use any</button><button class="btn primary" data-act="rows-send" ${r.rows.length ? '' : 'disabled'}>Use these rows on this Mac</button></div></div></div>`;
}
ACT['row-x'] = el => { const r = RN().runs[S.rowsFor]; r.rows.splice(+el.dataset.i, 1); mark('run-bank'); };
ACT['rows-send'] = () => { const r = RN().runs[S.rowsFor]; r.sent = r.rows.slice(); r.state = 'running'; S.sheet = null; };
ACT['rows-no'] = () => { const r = RN().runs[S.rowsFor]; r.sent = null; r.state = 'stopped'; S.sheet = null; RN().recorded.unshift(receiptOf(r)); };
function receiptSheet() {
  const x = RN().recorded.find(y => y.id === S.receiptFor) || receiptOf(RN().runs[S.receiptFor]);
  const r = RN().runs[S.receiptFor];
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:560px" role="dialog" aria-label="Receipt">
    <h2>${esc(x.task)}</h2><p class="lead">${x.state} · ${x.when}${x.access === 'full' ? ' · Full access' : ' · Ask'}</p>
    <div class="ans"><p>${esc(x.result)}</p></div>
    <div class="rcpt">${x.rows.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>
    ${typeof scopeCard === 'function' ? scopeCard({ run: r || { task: x.id, access: x.access, def: null, state: 'done' }, receipt: true }) : ''}
    <div class="acts" style="justify-content:flex-end">${r && r.task === 'cordouan' && !r.keptAnswer && r.lent !== 'none' ? '<button class="btn primary" data-act="run-keep-answer">Keep the answer</button>' : ''}<button class="btn" data-act="sheet-close">Close</button></div></div></div>`;
}
ACT['run-keep-answer'] = () => {
  const r = RN().runs[S.receiptFor]; r.keptAnswer = true; const pr = S.projects.lenses; pr.notes++;
  S.kept.unshift({ t: 'François Soleil built the Cordouan lens, 1823', kind: 'Note', chip: 'Notes & decisions', space: 'Lighthouse lenses', from: 'A Run you kept', when: 'just now', profile: 'personal', project: 'lenses' });
  const rec = RN().recorded.find(y => y.id === r.id); if (rec) rec.rows = receiptOf(r).rows;
  S.sheet = null; toast('Kept in Lighthouse lenses, as a note with its two sources.');
};
hook('sheet', () => ({ 'run-start': startCard, 'run-rows': rowsSheet, 'run-receipt': receiptSheet }[S.sheet] || (() => ''))());

/* ---------------- R5: Run colour, from the Run bar's right-click ---------------- */
document.addEventListener('contextmenu', e => {
  const bar = e.target.closest('.runbar'); if (!bar) return;
  e.preventDefault(); const win = $('#win').getBoundingClientRect(); closeFloating();
  S.ctx = { kind: 'runbar', r: bar.dataset.r, open: false, x: e.clientX - win.left, y: e.clientY - win.top }; render();
});
hook('menu', () => {
  if (!S.ctx || S.ctx.kind !== 'runbar') return '';
  const win = $('#win').getBoundingClientRect(); const left = Math.max(8, Math.min(S.ctx.x, win.width - 238));
  const rc = S.runColour || 'lavender';
  return `<div class="ctx" id="runctx" style="left:${left}px;top:${S.ctx.y}px">${S.ctx.open
    ? `<h3>Run colour</h3>${Object.entries(RUN_COLOURS).map(([id, c]) => `<button class="mi" data-act="rc-pick" data-c="${id}" aria-pressed="${rc === id}"><i class="rcdot" style="background:${c.ground};border-color:${c.ink}"></i><span>${c.name}</span>${rc === id ? '<span class="k">✓</span>' : ''}</button>`).join('')}
       <div class="hr"></div><p class="meta" style="padding:4px 10px 6px">Also in Settings › Appearance. Only you see it.</p>`
    : `<button class="mi" data-act="rc-open">Run colour…</button><button class="mi" data-act="run-end" data-r="${esc(S.ctx.r)}">Stop</button>`}</div>`;
});
ACT['rc-open'] = () => { S.ctx.open = true; };
ACT['rc-pick'] = el => { S.runColour = el.dataset.c; S.ctx = null; mark('run-colour'); };

/* ---------------- The frame: Run colour, the Full access edge, the tabs a Run uses ---------------- */
hook('after', () => {
  const c = runColour(); const win = $('#win');
  // Item 15: in dark mode the default lavender is the status tokens; another colour is mixed onto the dark ground.
  const dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  const lav = !S.runColour || S.runColour === 'lavender';
  win.style.setProperty('--run-ink', dark ? (lav ? 'var(--status-ink)' : `color-mix(in srgb, ${c.ink} 45%, #fff)`) : lav ? 'var(--status-ink)' : c.ink);
  win.style.setProperty('--run-ground', dark ? (lav ? 'var(--status-ground)' : `color-mix(in srgb, ${c.ink} 32%, var(--bg))`) : lav ? 'var(--status-ground)' : c.ground);
  win.classList.toggle('fullaccess', activeRuns().some(r => r.access === 'full'));
  activeRuns().forEach(r => [r.tab, r.needsTab].filter(Boolean).forEach(id => document.querySelectorAll(`#frame [data-tab="${id}"]`).forEach(el => {
    el.classList.add('runtab'); if (!el.querySelector('.runmark')) el.insertAdjacentHTML('beforeend', `<span class="runmark" title="A Run is working here">${IC.run}</span>`);
  })));
});
hook('tabCard', t => {
  const r = activeRuns().find(x => x.tab === t.id || x.needsTab === t.id); if (!r) return '';
  const wk = waitKind(r);
  return `<div class="hc-run">${IC.run}<span><b>${wk ? WAIT_NAME[wk] : r.state === 'paused' ? 'A Run is paused here' : 'A Run is working here'}</b>${esc(defOf(r).task)}</span></div>
    <div class="hc-runacts"><button class="btn small run" data-act="run-view" data-r="${r.id}">View Run</button><button class="btn small" data-act="run-end" data-r="${r.id}">Stop</button></div>`;
});
hook('tabMore', t => {
  const r = activeRuns().find(x => x.tab === t.id); if (!r) return '';
  return `<div class="hr"></div><button class="mi" data-act="run-view" data-r="${r.id}">${IC.run}<span>View Run</span></button><button class="mi" data-act="run-end" data-r="${r.id}">${IC.stop}<span>Stop</span></button>`;
});

/* ---------------- The Runs part of a Project page (R2, R4, R10, R11) ---------------- */
function runsSummary() {
  const n = activeRuns().filter(r => !defOf(r).bank).length; const w = activeRuns().filter(r => waitKind(r)).length;
  if (!S.agentRuns) return 'Runs are off';
  const sched = runsAllowed('sched') ? `${schedOf('lenses').filter(x => !x.paused).length} scheduled` : 'Scheduled Runs are off';
  return `${w ? `${w} waiting for you · ` : ''}${n ? `${n} running now` : 'Nothing running'} · ${sched}`;
}
function runCard(r) {
  const d = defOf(r); const wk = waitKind(r);
  const needs = r.state === 'needs' ? `Sign in to ${d.conn}.` : r.state === 'lend' ? `It asks to borrow your ${d.conn} tab, read only.` : r.state === 'askpage' ? 'It asks before it reads the next page.' : r.state === 'rows' ? 'It waits for you to choose the rows.' : r.state === 'question' ? QUESTION.text : '';
  const chip = r.state === 'paused' ? '<span class="state run">Paused · you took over</span>' : wk ? `<span class="state draft">${WAIT_NAME[wk]}</span>` : `<span class="state run">${stepOf(r)}</span>`;
  const pct = Math.round(((r.step + (r.step === 1 ? r.page / 6 : 0)) / d.steps.length) * 100);
  const open = (S.scopeOpen || {})[r.id];
  return `<div class="card runcard"><b>${esc(d.task)}</b>${chip}${r.access === 'full' ? ' <span class="state fa">Full access</span>' : ''}<div class="prog" role="progressbar" aria-label="${esc(d.task)}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>
    <p class="meta">${esc(stepLine(r))} · ${d.conn ? `Connection “${esc(d.conn)}”` : 'no Connection'} · ${esc(r.started)}</p>
    ${needs ? `<p class="needs">${esc(needs)}</p>` : ''}
    <div class="acts">${r.state === 'question' ? QUESTION.options.map((o, i) => `<button class="btn small${i ? '' : ' primary'}" data-act="run-answer" data-r="${r.id}" data-i="${i}">${esc(o)}</button>`).join('')
      : `<button class="btn small primary" data-act="run-view" data-r="${r.id}">${r.state === 'needs' ? 'Open the tab' : 'View Run'}</button>`}<button class="btn small" data-act="run-end" data-r="${r.id}">Stop</button><button class="btn small ghost" data-act="run-scope" data-r="${r.id}" aria-expanded="${!!open}">What it can use</button></div>
    ${open && typeof scopeCard === 'function' ? scopeCard({ run: r }) : ''}</div>`;
}
function runsPanel() {
  const R = RN(); const now = activeRuns().filter(r => !defOf(r).bank); const sched = runsAllowed('sched'); const signed = R.signed['Auction listings'];
  const recNew = R.recorded.filter(x => !RUN_TASKS[x.id] || !RUN_TASKS[x.id].bank);
  const wait = now.filter(r => waitKind(r)); const rest = now.filter(r => !waitKind(r));
  return `<div class="box">
    <p class="ptitle">Runs</p><p class="psub">Jobs happening now, and the record after. Results come back as chats. <button class="link" data-act="place-go" data-p="runs">All Runs</button></p>
    ${wait.length ? `<div class="lab">Waiting for you</div>${wait.map(runCard).join('')}` : ''}
    <div class="lab">Now</div>
    ${rest.length ? rest.map(runCard).join('') : `<div class="card"><p class="meta">${S.agentRuns ? 'Nothing is running. Start one from a Skill, or Run again below.' : 'Runs are off. Turn on Agent Runs in Settings.'}</p>${S.agentRuns ? '' : '<div class="acts"><button class="btn small" data-act="open-settings-runs">Open Settings</button></div>'}</div>`}
    <div class="lab">Scheduled</div>
    ${schedOf('lenses').map(x => schedCard(x, signed)).join('')}
    <div class="lab">Recorded</div>
    ${recNew.map(x => `<div class="card"><b>${esc(x.task)}</b><span class="state">${x.state} · ${x.when}</span><p style="font-size:13px;margin-top:6px">${esc(x.result)}</p>
      <div class="rcpt">${x.rows.map(([k, v]) => `<span>${k}</span><span class="v">${esc(v)}</span>`).join('')}</div>
      <div class="acts"><button class="btn small" data-act="run-receipt" data-r="${esc(x.id)}">Open the receipt</button></div></div>`).join('')}
    <div class="card"><b>Compare lens orders 1–6</b><span class="state">Done · yesterday</span>
      <div class="rcpt"><span>Read</span><span class="v">6 pages you kept in this Project</span><span>Used</span><span class="v">Skill “Compare lens orders” (version of 28 Oct) · no Connection</span><span>Changed</span><span class="v">Nothing outside this Project</span><span>Kept</span><span class="v">A table of 6 rows, in Knowledge</span></div>
      <div class="acts"><button class="btn small" data-act="toast-run">Run again</button><button class="btn small" data-act="skill-save-open">Save as a Skill</button></div>
      ${S.madeAdded ? `<p class="small">Made into the tracker “Lens orders”.</p>` : `<div class="offerline"><p>This table could stay up to date.</p><button class="btn small primary" data-act="make-open">Make a tracker</button></div>`}
    </div></div>`;
}
ACT['sched-signin'] = () => { addTabToSpace(spaceOfTab('project'), 'si-auction'); enterTab('si-auction'); mark('run-needs'); };
/* R10: Make's weekly refresh waits for Agent Runs too. */
const makeRefreshCore = ACT['make-refresh'];
ACT['make-refresh'] = el => { if (el.dataset.v === 'weekly' && !runsAllowed('sched')) { toast('Runs are off. Turn on Agent Runs in Settings.', { act: 'open-settings-runs', label: 'Open Settings' }); return; } makeRefreshCore(el); };

/* ---------------- ⌘K: start a Run in Bank (R1 in a Banking space) ---------------- */
function morePaletteRows() {
  const places = typeof placePaletteRows === 'function' ? placePaletteRows() : [];
  if (spaceOfTab('b-accounts') !== S.space) return places;
  return [...places, { id: 'run-bank', t: 'Start a Run here…', s: 'Find what I spent on lens parts this year · only the model on this Mac', w: 'run start find spent lens parts year agent', act: 'run-open-start', data: { r: 'bank' }, rest: true }];
}

/* ---------------- R13: Settings › Answers › history ---------------- */
hook('settings', sec => sec !== 'answers' ? '' : grp('Answers history', 'what asked for a model, and when',
  srow('An outside agent asked for a model while Answers was off', 'Notes Helper, an app on this Mac · today 10:42 · refused, nothing was read', '')
  + srow('Ask this space', 'Lighthouse lenses · “Which lighthouses still use their first lens?” · 2 days ago', '')));

/* ---------------- Guide ---------------- */
const G_RUN = 'Runs';
STEPS.push(
  { id: 'run-start', g: G_RUN, t: 'Start a Run', s: 'Runs › Run again. The card says what it reads and uses. Pick Ask or Full access, then Start.', go: () => { prep('project'); runsOn(false); S.proj.panel = 'runs'; } },
  { id: 'run-tab', g: G_RUN, t: 'A Run in its own tab', s: 'The Run bar says what it does. Click the page (or Take over) to pause it; Continue. Right-click the bar for Run colour…. Stop ends it.', go: () => { prep('article'); runsOn(); addTabToSpace('lenses', 'run-cordouan'); S.tab = 'run-cordouan'; } },
  { id: 'run-needs', g: G_RUN, t: 'A Run that needs you', s: 'The Run asks to borrow your Museum archive tab. Lend it, sign in on the tab it opens, and the Run goes on.', go: () => { prep('article'); runsOn(); const r = RN().runs.cordouan; r.step = 1; r.page = 6; addTabToSpace('lenses', 'run-cordouan'); S.tab = 'run-cordouan'; } },
  { id: 'run-off', g: G_RUN, t: 'Runs while Agent Runs is off', s: 'The Scheduled Runs and Make’s “Every Monday morning” say Runs are off, and how to turn them on. Type “schedule” in ⌘K.', go: () => { prep('project'); S.proj.panel = 'runs'; } },
  { id: 'run-bank', g: G_RUN, t: 'A Run on a bank page', s: 'It asks before each page, even with Full access, and shows the exact rows first. Remove the Salary row, then "Use these rows on this Mac".', go: () => { prep('b-accounts'); runsOn(false); openStart('bank'); } },
  { id: 'run-nomodel', g: G_RUN, t: 'Banking with no model on this Mac', s: 'In Banking only the model on this Mac is used. Without one, the Run can’t read the page.', go: () => { prep('b-accounts'); runsOn(false); RN().macModel = false; openStart('bank'); } },
  { id: 'run-colour', g: G_RUN, t: 'Run colour, and a refused request', s: 'Right-click a Run bar › Run colour…. Settings › Answers lists an outside agent that asked while Answers was off.', go: () => { prep('article'); runsOn(); addTabToSpace('lenses', 'run-cordouan'); S.tab = 'run-cordouan'; RN().runs.cordouan.access = 'full'; } },
);
