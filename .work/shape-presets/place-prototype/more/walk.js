'use strict';
/* ------------------------------------------------------------------ *
 * The founder's walk (O1): “Browser with AI → months later, Projects  *
 * too”, seven steps, on the Answers-on path or the Answers-off path.   *
 * And the learning frames (E1, E2) as a guide toggle: how the Make     *
 * Project sheet could teach. Needs more/pageactions.js and helpers.js. *
 * ------------------------------------------------------------------ */

/* The walk's choices live outside S, so a guide step's fresh state keeps them. */
const WALK = { answersOn: true };
const LEARN = { mode: 'built' };   // built (S4, as decided) · show (E1) · word (E2)
const LEARN_NAMES = { built: 'as built (“Make this a Project…”)', show: 'E1 · show what it gains', word: 'E2 · “Remember this work”' };

/* Months later: the same General space, with more tabs. */
TABS.push(
  { id: 'g-bell', page: 'news', title: 'Bell Rock lighthouse lens returns — News', host: 'news.example', path: '/bell-rock-lens', fav: 'N', favBg: '#8C2F39' },
  { id: 'g-cal', page: 'calendar', title: 'Calendar — November', host: 'calendar.example', path: '/2026/11', fav: 'C', favBg: '#3E6B48' },
  { id: 'g-maps', page: 'maps', title: 'Cordouan, France — Maps', host: 'maps.example', path: '/cordouan', fav: 'M', favBg: '#2F6B8A' },
);
const WALK_PROJECT = 'Lighthouse talk';
function walkPrep(more) {
  prep('g-fresnel'); S.seen.readOffer = true;
  if (!WALK.answersOn) S.answers = 'off'; else if (S.answers === 'off') S.answers = 'mac';
  if (more) S.spaces.general.tabs.push('g-bell', 'g-cal', 'g-maps');
}
const SEL = '“a lens cut into rings could bend light as well as a solid glass one”';
const G_WALK = 'The founder’s walk';
const walkStep = (id, t, sOn, sOff, go) => ({ id, g: G_WALK, t, get s() { return WALK.answersOn ? sOn : sOff; }, go });
STEPS.push(
  { id: 'walk-path', g: G_WALK, get t() { return `Path: Answers ${WALK.answersOn ? 'on' : 'off'}`; }, get s() { return `Click to walk it with Answers ${WALK.answersOn ? 'off' : 'on'}. The seven steps below follow this path.`; },
    go: () => { WALK.answersOn = !WALK.answersOn; walkPrep(false); } },
  walkStep('walk-1', '1 · First run', 'The onboarding. At the Answers step, choose “On this Mac”.', 'The onboarding. At the Answers step, choose “Not now”: Dunton works as a browser.',
    () => { walkPrep(false); window.Onboarding.open(); }),
  walkStep('walk-2', '2 · Reading', 'In General, a plain space: select a sentence. The bar offers Copy · Ask about this · Search for this.', 'Answers is off, so the selection offers no Ask. Select a sentence: Copy · Search for this.',
    () => walkPrep(false)),
  walkStep('walk-3', '3 · Ask', 'Ask about this: the answer opens beside the page, “About this page · not kept”.', 'With Answers off, the address bar searches the web. No Ask appears anywhere.',
    () => { walkPrep(false); if (WALK.answersOn) openPageAsk(cur(), { q: SEL, kind: 'sel' }); else S.addr = { focus: true, text: 'why rings of prisms' }; S.paAskFocus = false; }),
  walkStep('walk-4', '4 · Months later', 'Same browser, more tabs. Click the space label.', 'Same browser, more tabs. Click the space label.',
    () => walkPrep(true)),
  walkStep('walk-5', '5 · The space label', 'The space menu. “Make this a Project…” is its first row.', 'The space menu. “Make this a Project…” is its first row, Answers or not.',
    () => { walkPrep(true); S.menu = 'space'; }),
  walkStep('walk-6', '6 · Make Project', `Name it (“${WALK_PROJECT}”), then Make it a Project. Its 7 tabs stay; nothing is kept until you keep it.`, `Name it, then Make it a Project. It works without Answers: it keeps, searches and files.`,
    () => { walkPrep(true); ACT['make-project'](); S.mk.name = WALK_PROJECT; }),
  walkStep('walk-7', '7 · A Project', `Select a sentence, Ask about this: “Filed in ${WALK_PROJECT}, with this page as its source.”`, 'Answers is off, so the selection offers no Ask. The Project still keeps: press ⌘D, then open the Project page (⌘J).',
    () => { walkPrep(true); S.mk = { name: WALK_PROJECT }; ACT['mk-go'](); S.toast = null; if (WALK.answersOn) { openPageAsk(cur(), { q: SEL, kind: 'sel' }); S.paAskFocus = false; } }),
);

/* ---------------- E1, E2: the Make Project sheet, taught another way ---------------- */
function makeRowWords() {
  return LEARN.mode === 'word' ? '<span>Remember this work…</span><small>Keep what you find, note and decide</small>'
    : '<span>Make this a Project…</span><small>Give this work its own memory</small>';
}
const makeProjectSheet = ACT['make-project'];   // spaces.js: the sheet as decided (S4)
ACT['make-project'] = el => {
  if (LEARN.mode === 'built') return makeProjectSheet(el);
  closeFloating(); S.side = null; S.mk = { name: LEARN.mode === 'show' ? WALK_PROJECT : '' }; S.sheet = LEARN.mode === 'show' ? 'learn-show' : 'learn-word'; mark('learn');
};
function learnShow() {
  const tabs = spaceTabs().filter(t => pageOf(t) !== 'newtab'); const name = S.mk.name.trim(); const taken = name && projectNameTaken(name);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:640px" role="dialog" aria-label="Make this space a Project">
    <h2>Make this space a Project</h2><p class="lead">Here is what this space gains.</p>
    <div class="cols2">
      <div class="col2"><p class="flab">Now: a plain space · ${plural(tabs.length, 'open tab')}</p><p class="lf">Here, everything works on one page at a time. Close the tabs and nothing is remembered.</p></div>
      <div class="col2 after"><p class="flab">As a Project · ${esc(name || 'its name')}</p><ul class="gains">
        <li><b>Knowledge</b>, this Project’s memory · Every page, note and decision you keep, searchable</li>
        <li><b>Files</b> · a folder on this Mac, open in any app</li>
        <li><b>Skills, Connections, Runs</b> · when you add them</li>
        <li><b>Ask this space</b> · with Answers on</li></ul></div>
    </div>
    <label class="fld"><span>Project name</span><input id="mkName" value="${esc(S.mk.name)}" placeholder="Name it after the goal" autocomplete="off"></label>
    ${taken ? `<p class="ferr">You already have a Project called “${esc(name)}”. Pick another name.</p>` : ''}
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="mk-go" ${!name || taken ? 'disabled' : ''}>Make Project</button></div></div></div>`;
}
function learnWord() {
  const name = S.mk.name.trim(); const taken = name && projectNameTaken(name);
  return `<div class="scrim" data-act="sheet-close"><div class="sheet" data-stop="1" style="width:540px" role="dialog" aria-label="Remember this work">
    <h2>Remember this work</h2>
    <p class="lead">Dunton keeps what you find, note and decide here, and lets you search it any time. Everything in it, Answers too if you turn them on, works from this memory and nothing else.</p>
    <label class="fld"><span>Call it</span><input id="mkName" value="${esc(S.mk.name)}" placeholder="What is this work for?" autocomplete="off"></label>
    ${taken ? `<p class="ferr">You already have a Project called “${esc(name)}”. Pick another name.</p>` : `<p class="small" style="margin-top:6px">Dunton calls remembered work a Project. It is a folder on this Mac.</p>`}
    <div class="acts" style="justify-content:flex-end"><button class="btn" data-act="sheet-close">Cancel</button><button class="btn primary" data-act="mk-go" ${!name || taken ? 'disabled' : ''}>Remember it</button></div></div></div>`;
}
hook('sheet', () => ({ 'learn-show': learnShow, 'learn-word': learnWord }[S.sheet] || (() => ''))());
const G_LEARN = 'Learning frames';
STEPS.push(
  { id: 'learn-mode', g: G_LEARN, get t() { return `Make Project, drawn ${LEARN_NAMES[LEARN.mode]}`; }, s: 'Click to switch between the decided sheet and the two drawn alternatives (row 5).',
    go: () => { LEARN.mode = { built: 'show', show: 'word', word: 'built' }[LEARN.mode]; prep('g-fresnel'); S.seen.readOffer = true; S.menu = 'space'; } },
  { id: 'learn', g: G_LEARN, t: 'Try the chosen sheet', s: 'In General, open the space menu and pick its first row. The toggle above picks which sheet opens.', go: () => { prep('g-fresnel'); S.seen.readOffer = true; ACT['make-project'](); } },
);
