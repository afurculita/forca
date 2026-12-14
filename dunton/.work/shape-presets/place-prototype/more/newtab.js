'use strict';
/* ------------------------------------------------------------------ *
 * New Tab and Chat (ADR-0037, 2026-11-06). One box, one line at rest.  *
 *   - in the address bar: ⌘L (this tab's address, selected) and ⌘K     *
 *     (the commands) open the same box; it grows down over the page;  *
 *   - ⌘T opens what the person chose, asked once: N1 a New Tab page   *
 *     whose page is the box, N2 the box over the page you are on, N4  *
 *     a draft tab ("New chat · Draft") you can leave and come back to; *
 *   - Chat about this page (⌃E, the tab card, the page lists): a side  *
 *     panel that lies over the page, a floating window, or its own tab;*
 *   - once you type: the sentence line (what to do · who answers ·    *
 *     about what), Skills on /, pages on @, the Enter line, More….     *
 * Ported from .work/ask-composer/compare/index.html (variant 9).       *
 * Loads last. Uses places.js (plParse, PL, scopeCard), palette.js      *
 * (paletteRows), pageactions.js (pageList, ansHTML, pageAskSubmit),   *
 * spaces.js (addNewTab), settings.js (grp, seg, runsAllowed).          *
 * Keys on this page: Chrome keeps ⌘T, ⌘L and ⌘K, so ⌃T, ⌃L, ⌃K and ⌃E *
 * do the same (the prototype already reads ⌃ as ⌘).                   *
 * ------------------------------------------------------------------ */

/* ---------------- Words and data (copied from the approved page) ---------------- */
const NT_STARTS = {
  n1: { name: 'Open a full page with a box to chat, search or go somewhere' },
  n2: { name: 'Show the box over the page I’m on, then open a tab when I pick somewhere' },
  n4: { name: 'Keep a draft I can leave and come back to' },
};
const NT_OPTS = ['n1', 'n2', 'n4'];
const NT_PLACES = [['side', 'Side panel'], ['float', 'Floating'], ['tab', 'Open in a new tab']];
const NT_SKILLS = [
  { id: 'week', sf: ['Summarise what Lighthouse lenses kept', { b: 'over which days, say this week' }, ', for', { b: 'who will read it' }, '.'], g: 'proj', name: 'Summarise the week', line: 'Sums up what this Project kept in the last seven days.', needs: 'Needs a week of kept pages', has: 'This week: 4 pages, 2 notes, 1 decision.' },
  { id: 'compare', sf: ['Compare', { b: 'these sources' }, ', paying particular attention to', { b: 'what matters to you' }, '.'], g: 'proj', name: 'Compare lens orders', line: 'Makes a table of the lens orders from the pages you kept.', needs: 'Needs the lens-order pages you kept', has: '6 found in Knowledge.' },
  { id: 'hours', sf: ['Check the opening hours of', { b: 'which museum' }, 'on', { b: 'which day' }, '.'], g: 'proj', name: 'Check a museum’s opening hours', line: 'Opens the museum’s site and reads the hours for a day you pick.', needs: 'Needs a day', has: 'Say which day in the box.', draft: true },
  { id: 'cite', sf: ['Cite', { b: 'these pages' }, 'in UK style, under', { b: 'the paragraphs that use them' }, '.'], g: 'pf', name: 'Cite sources in UK style', line: 'Writes each citation under the paragraph that uses it.', needs: 'Needs the pages you cite, open or kept', has: '' },
  { id: 'plain', sf: ['Rewrite', { b: 'this text' }, 'in plain English for', { b: 'who will read it' }, '.'], g: 'pf', name: 'Plain-English rewrite', line: 'Rewrites text in short, plain sentences.', needs: 'Needs some text', has: 'Paste it in the box, or attach a page with @.' },
  { id: 'trip', sf: ['Plan a day out to', { b: 'where' }, 'on', { b: 'which date' }, ', keeping in mind', { b: 'anything that matters' }, '.'], g: 'pf', name: 'Plan a day out', line: 'Turns a place and a date into a timed plan.', needs: 'Needs a place and a date', has: '' },
];
const NT_KEPT = [
  { id: 'k1', label: 'Optics of lighthouse lenses (PDF)', sub: 'Kept 2 days ago' },
  { id: 'k2', label: 'Cordouan lighthouse — Lumen', sub: 'Kept 3 days ago' },
  { id: 'k3', label: 'Note · Compare the sizes across the lens orders', sub: 'Kept 4 days ago' },
  { id: 'k4', label: 'Decision · The talk ends at Cordouan', sub: 'Kept 5 days ago' },
];
const NT_FILES = [
  { id: 'f1', label: 'lenses.pdf', sub: '2.1 MB · from optics-archive.example' },
  { id: 'f2', label: 'talk-outline.pages', sub: '340 KB · you made it' },
  { id: 'f3', label: 'cordouan-lens.jpg', sub: '1.6 MB · from archive.maritime-museum.example' },
];
const NT_MODELS = [
  { id: 'quick', name: 'On this Mac · quick', short: 'On this Mac, quick', line: 'Answers in a second or two. Nothing leaves this Mac.', icon: 'mac' },
  { id: 'careful', name: 'On this Mac · careful', short: 'On this Mac, careful', line: 'Slower, and reads more closely. Nothing leaves this Mac.', icon: 'mac' },
  { id: 'service', name: 'A service · for hard questions', short: 'A service, for hard questions', line: 'Sends the question and what it uses to the service you added. About 1p a question.', icon: 'globe', costs: true },
];
const NT_MODES = [
  { id: 'ask', name: 'Ask first', line: 'Stops and asks before it buys, sends, posts or deletes.' },
  { id: 'full', name: 'Full access', line: 'Acts without stopping to ask. Each step is in the receipt.' },
];
const NT_AS = [['plain', 'Plain', 'Just the answer, in a few sentences'], ['comparison', 'A comparison', 'Side by side, one line for each'], ['checklist', 'A checklist', 'Short points you can tick off'], ['explanation', 'An explanation', 'Step by step, with the why']];
const NT_LONG_Q = 'I’m writing the museum talk for March. Which lighthouses in the talk still use their first lens, and what happened to the others?';
const ntSv = (d, w = 15) => `<svg width="${w}" height="${w}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const NT_IC = {
  globe: ntSv('<circle cx="8" cy="8" r="5.5"/><path d="M2.5 8h11M8 2.5c1.6 1.6 2.3 3.5 2.3 5.5S9.6 11.9 8 13.5C6.4 11.9 5.7 10 5.7 8S6.4 4.1 8 2.5z"/>'),
  go: ntSv('<path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5"/>'),
  tab: ntSv('<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2 6h12"/>'),
  page: ntSv('<path d="M4 2.5h5.5L12 5v8.5H4z"/><path d="M9.5 2.5V5H12"/>'),
  x: ntSv('<path d="m4 4 8 8M12 4l-8 8"/>', 12),
  chevd: ntSv('<path d="m4.5 6.5 3.5 3.5 3.5-3.5"/>', 12),
  mic: ntSv('<rect x="6" y="2" width="4" height="8" rx="2"/><path d="M3.5 8a4.5 4.5 0 0 0 9 0M8 12.5V14"/>'),
  quote: ntSv('<path d="M3 6h4v4H4.5L3 12zM9 6h4v4h-2.5L9 12z"/>'),
  pen: ntSv('<path d="M3 13l1-3.5L11 2.5l2.5 2.5L6.5 12z"/>'),
  clip: ntSv('<path d="M10.5 5 6 9.5a1.4 1.4 0 0 0 2 2L13 6.5a2.8 2.8 0 0 0-4-4L4 7.5a4.2 4.2 0 0 0 6 6l3.5-3.5"/>'),
};
const ic = k => IC[k] || NT_IC[k] || '';
const NT_KEYS = { asked: 'dunton-place-newtab-asked', start: 'dunton-place-newtab', tip: 'dunton-place-newline-tip', noskill: 'dunton-place-chats-without-skill', slash: 'dunton-place-slash-tip' };
const NT_MEM = {};   // when file:// refuses localStorage, the choices live for this page load
const ntStored = k => { try { const v = localStorage.getItem(k); return v == null ? (NT_MEM[k] == null ? null : NT_MEM[k]) : v; } catch (e) { return NT_MEM[k] == null ? null : NT_MEM[k]; } };
const ntStore = (k, v) => { if (v == null) delete NT_MEM[k]; else NT_MEM[k] = v; try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* kept in NT_MEM */ } };
const ntAsked = () => !!ntStored(NT_KEYS.asked);
const ntTipCount = () => +(ntStored(NT_KEYS.tip) || 0);

/* ---------------- State: S.nt, made when first needed (prep() makes a fresh S) ----------------
 * N reads and writes S.nt through a proxy, so the code below reads like the approved page's. */
function NT() {
  if (!S.nt) S.nt = {
    start: NT_OPTS.includes(ntStored(NT_KEYS.start)) ? ntStored(NT_KEYS.start) : 'n1',
    text: '', skill: null, atts: [], blanks: [], free: false, scope: null, oneOff: false, tools: false,
    where: null,            // 'nt' (a New Tab or draft page) | 'pal' (N2, over the page) | 'pc' (the page chat) | null (the address bar when S.addr.focus)
    draftTab: null, drafts: {}, chats: {},   // drafts by tab (the address bar shares one, '_addr'); chats by tab, 'space:<id>' and 'pc:<tab>'
    menu: null, mq: '', mhi: 0, tok: null, menuAnchor: null, hi: -1, cmdFirst: false,
    nlShow: false, slashShow: false, speaking: false, model: 'quick', mode: 'ask', as: 'plain',
    pc: null, pcRoom: false, carry: null, ask: null, focusTo: null, selAll: false, scrollConv: false, reopened: false, qSeq: 0, lastSel: null, cmds: [],
  };
  return S.nt;
}
const N = new Proxy({}, { get: (_, k) => NT()[k], set: (_, k, v) => { NT()[k] = v; return true; } });

/* ---------------- Tabs, drafts, where the box lives ---------------- */
const ntPage = t => t ? pageOf(t) : '';
const ownsDraft = t => !!t && (ntPage(t) === 'newtab' || ntPage(t) === 'draft');
const isPchat = t => !!t && ntPage(t) === 'pchat';
const firstWords = s => { const w = s.trim().split(/\s+/); return w.slice(0, 6).join(' ') + (w.length > 6 ? '…' : ''); };
const shortT = s => s.length > 28 ? s.slice(0, 26) + '…' : s;
const chatsOfTab = id => N.chats[id] || [];
const pcMsgs = t => (N.chats['pc:' + t.id] = N.chats['pc:' + t.id] || []);
const live = () => S.addr.focus ? 'addr' : ['pc', 'pal', 'nt'].includes(N.where) ? N.where : null;
const draftKey = t => ownsDraft(t) ? t.id : '_addr';
function stash(t) { if (!t) return; if (ntPage(t) === 'draft' && !chatsOfTab(t.id).length) t.title = N.text.trim() ? firstWords(N.text) : 'New chat'; N.drafts[draftKey(t)] = { text: N.text, skill: N.skill, atts: [...N.atts], blanks: [...N.blanks], free: N.free, scope: N.scope, oneOff: N.oneOff }; }
function unstash(t) { const d = N.drafts[draftKey(t)] || {}; N.text = d.text || ''; N.skill = d.skill || null; N.atts = [...(d.atts || [])]; N.blanks = [...(d.blanks || [])]; N.free = !!d.free; N.scope = d.scope || null; N.oneOff = !!d.oneOff; }
/* The tab changed since the last draw (enterTab is the core's): keep the old tab's draft, take this one's. */
function syncTab() {
  if (N.draftTab === S.tab) return;
  stash(N.draftTab && tabOf(N.draftTab)); unstash(cur()); N.draftTab = S.tab;
  N.menu = null; N.tok = null; N.tools = false; N.cmdFirst = false; N.carry = null; N.nlShow = false; N.slashShow = false;
  const t = cur();
  if (ownsDraft(t)) { N.where = 'nt'; N.reopened = hasDraft(); N.focusTo = { id: 'cmpIn' }; }
  else if (isPchat(t)) { N.atts = [pageAtt(tabOf(t.src))]; N.where = 'pc'; N.reopened = false; N.focusTo = { id: 'cmpIn' }; }
  else { N.where = null; N.reopened = false; }
  N.hi = defaultHi();
}
hook('before', syncTab);
const skillOf = id => NT_SKILLS.find(s => s.id === id);
const ntWords = t => t.trim() ? t.trim().split(/\s+/).length : 0;
const isAddr = t => /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?(\/\S*)?$/i.test(t.trim());
const typed = () => !!(N.text.trim() || N.skill || N.atts.some(a => !a.thisPage) || N.blanks.some(b => b && b.trim()));   // at rest = nothing typed
const hasDraft = () => !!(N.text.trim() || N.skill || N.atts.length || N.blanks.some(b => b && b.trim()));
const pageChatOk = t => !!t && !!t.host && typeof answersHere === 'function' && answersHere(t);
const chatHere = () => asks() || pageChatOk(cur());   // the chat parts show only where Chat works (Chat off: a plain search box)
const sentenceOn = () => live() !== 'pc' && chatHere();
const sfOn = () => !!N.skill && !N.free && ['addr', 'nt', 'pal'].includes(live());
const schedOk = () => typeof runsAllowed === 'function' ? runsAllowed('sched') : !!S.agentRuns;
const prName = () => curProject() ? curProject().name : spaceName(S.space);
/* About what: this page (when Chat works on it), this space (a Project with Chat on), or the web. */
function scopeOpts() {
  const t = cur(); const o = [];
  if (pageChatOk(t)) o.push(['page', 'About this page', fullTitle(t)]);
  if (asks() && curProject()) o.push(['space', `About ${prName()}`, `What this Project kept: ${keptLine(curProject())}, its Files`]);
  o.push(['web', 'On the web', 'Searches the web instead of chatting']);
  return o;
}
const sc = () => { const o = scopeOpts().map(x => x[0]); return N.scope && o.includes(N.scope) ? N.scope : o[0]; };
const canPc = t => !!t && !ownsDraft(t) && !isPchat(t) && !!t.host;
const pcSrc = () => isPchat(cur()) ? tabOf(cur().src) : N.pc ? tabOf(N.pc.tab) : cur();
const pcShown = () => !!S.side && S.side.kind === 'pc' && !!N.pc && N.pc.tab === S.tab;
const pageAtt = t => ({ id: 'this:' + t.id, label: `This page · ${fullTitle(t)}`, chip: shortT(fullTitle(t)), icon: 'page', thisPage: true });
function assemble() { const sk = skillOf(N.skill); let bi = 0; return sk.sf.map(x => typeof x === 'string' ? x : (N.blanks[bi++] || '').trim() || `[${x.b}]`).join(' ').replace(/\s+([,.])/g, '$1'); }

/* ---------------- The rows: this page's actions and the commands (⌘K), an address, a Scheduled Run, a search ----------------
 * ⌘K shows "This page" then "Commands" (the palette's rows, more/palette.js). Typing up to three words that match a
 * command's name shows it as a row too. */
const titleMatch = (q, title) => q.toLowerCase().split(/\s+/).every(w => title.toLowerCase().includes(w));
function cmdList() {
  const t = cur(); const q = N.text.trim(); const k = N.cmdFirst;
  if (!k && (!q || ntWords(q) > 3 || isAddr(q))) return [];
  const page = (t.host && typeof pageList === 'function' ? pageList(t) : []).filter(a => !q || titleMatch(q, a.label(t)))
    .map(a => ({ id: 'pa:' + a.id, t: a.label(t), s: a.line(t), k: a.key, icon: a.icon(t), act: a.act, page: true }));
  const pal = (k ? paletteRows(q) : paletteRows('', true).filter(r => titleMatch(q, r.t))).map(r => ({ ...r, id: 'cmd:' + r.id, pid: r.id }));
  return [...page, ...pal];
}
function rowsList() {
  if (live() === 'pc' || sfOn()) return [];
  const t = N.text.trim(); N.cmds = cmdList(); const out = [];
  const cm = N.cmds.map((c, i) => 'c' + i);
  if (N.cmdFirst) out.push(...cm);
  if (!t) return out;
  const p = plParse(t); const sched = !p ? null : !curProject() ? 'schedproj' : schedOk() ? 'sched' : 'schedoff';
  if (isAddr(t)) out.push('go');
  if (/^dunton/i.test(t) && drawHooks('suggTop', t, cur())) out.push('place');
  if (sentenceOn()) { if (sched && sched !== 'sched' && !N.oneOff) out.push(sched); return out.concat(N.cmdFirst ? [] : cm); }
  if (sched) out.push(sched);
  if (!N.text.includes('\n') && ntWords(t) <= 12 && !N.skill) out.push('web');
  return out.concat(N.cmdFirst ? [] : cm);
}
function defaultHi() {
  const r = rowsList(); const t = N.text.trim().toLowerCase();
  const i = r.findIndex(x => x === 'go' || x === 'sched' || x === 'place' || (x.startsWith('c') && (N.cmdFirst || (t && N.cmds[+x.slice(1)].t.toLowerCase().startsWith(t)))));
  if (i >= 0) return i;
  if (sentenceOn() || !N.text.trim()) return -1;
  return r.findIndex(x => x !== 'schedoff' && x !== 'schedproj');
}
/* What Enter does when no row is picked. With the sentence line, the sentence decides. */
function primary() {
  const t = N.text.trim(); const p = plParse(t);
  if (p && !N.oneOff && curProject() && schedOk()) return 'sched';
  if (!chatHere() || sc() === 'web') return t && !N.skill ? 'web' : 'ask';
  return 'ask';
}
function rowHTML(id, i) {
  const t = N.text.trim(); const hi = i === N.hi ? ' hi' : '';
  const q = `“${esc(t.replace(/\n+/g, ' '))}”`;
  const b = (cls, icon, main, subs, right = '<span class="ret">↵</span>') => `<button class="mi${cls}${hi}" data-act="nt-row" data-i="${i}" role="option" aria-selected="${i === N.hi}" tabindex="-1">${icon}<span class="two"><span>${main}</span>${subs.map(s => `<small>${s}</small>`).join('')}</span>${right}</button>`;
  if (id.startsWith('c')) {
    const c = N.cmds[+id.slice(1)];
    if (c.off) return `<div class="mi off" role="option" aria-selected="false" aria-disabled="true"><span class="two"><span>${esc(c.t)}</span><small>${esc(c.s)}</small></span>${c.way ? `<button class="btn small" data-act="nt-way" data-id="${esc(c.pid)}">${esc(c.way.label)}</button>` : ''}</div>`;
    return b('', c.icon || '', esc(c.t), [esc(c.s)], c.k ? `<span class="k">${c.k}</span><span class="ret">↵</span>` : undefined);
  }
  if (id === 'place') return drawHooks('suggTop', t, cur()).replace('class="mi pltop"', `class="mi pltop${hi}"`);
  if (id === 'go') return b('', ic('go'), `Go to ${esc(t.replace(/^https?:\/\//, ''))}`, [live() === 'pal' ? 'Opens in a new tab' : 'Opens in this tab']);
  if (id === 'sched') { const p = plParse(t); return b(' sched', ic('clock'), 'Make this a Scheduled Run', [`Every ${plDayWord(p.day)} at ${plHHMM(p)} · first on ${plNext(p)} · “${esc(p.task)}”`, `In ${esc(prName())}, on this Mac. ${N.mode === 'full' ? 'Full access: it acts without asking.' : 'It asks before it acts.'}`]); }
  if (id === 'schedoff') return b(' dis', ic('clock'), 'Scheduled Runs are off.', ['Turn them on in Settings › Agent Runs.']);
  if (id === 'schedproj') return b(' dis', ic('clock'), 'Scheduled Runs live in a Project.', ['They answer from what a Project kept. Make this a Project…']);
  return b('', ic('search'), 'Search the web', [q]);
}
/* One quiet line, always: what Enter will do, in words. */
function enterHTML(send) {
  if (N.menu && !['scope', 'more'].includes(N.menu)) return `<div class="eline"><p class="enterl"><b>Enter</b> picks · <b>Esc</b> closes the list</p></div>`;
  const r = rowsList(); const id = N.hi >= 0 && r[N.hi] ? r[N.hi] : primary(); const t = N.text.trim();
  const dest = live() === 'pal' ? 'in a new tab' : 'in this tab'; const K = '<b>Enter</b>';
  const md = NT_MODELS.find(m => m.id === N.model); const sk = N.skill && skillOf(N.skill);
  const as = N.as === 'plain' ? '' : ` · as ${NT_AS.find(a => a[0] === N.as)[1].toLowerCase()}`;
  const W = (wid, m, label, extra = '') => `<button class="ew" id="${wid}" data-act="nt-menu" data-m="${m}" aria-haspopup="listbox" aria-expanded="${N.menu === m}">${esc(label)}${extra}</button>`;
  const more = `${N.speaking ? ` · <button class="ew on" id="spkBtn" data-act="nt-speak" aria-pressed="true">Listening · Pause</button>` : ''} · ${W('moreBtn', 'more', 'More…')}`;
  const model = W('mdlBtn', 'model', md.short, md.costs ? ' <span class="cost">costs</span>' : '');
  let s;
  if (id.startsWith('c')) s = `${K}: ${esc(N.cmds[+id.slice(1)].t)}`;
  else if (id === 'place') s = `${K} goes there`;
  else if (id === 'go') s = `${K} opens ${esc(t.replace(/^https?:\/\//, ''))} ${dest}`;
  else if (id === 'sched') { const p = plParse(t); s = `${K} makes a Scheduled Run · every ${plDayWord(p.day)} at ${plHHMM(p)}, first on ${plNext(p)}${more}`; }
  else if (id === 'schedoff') s = `${K} opens Settings › Agent Runs`;
  else if (id === 'schedproj') s = `${K} opens Make this a Project…`;
  else if (id === 'web') s = `${K} searches the web ${dest}`;
  else if (live() === 'pc') s = `${K} ${W('skBtn', 'do', sk ? `runs “${sk.name}”` : 'sends')} · answered from ${W('pcAbout', 'pcabout', pcFrom())} · ${model}${as}${more}`;
  else { const verb = sk ? `runs “${sk.name}”` : 'starts a chat'; s = `${K} ${esc(verb)}${as}${more}`; }   // the sentence above already holds the words
  return `<div class="eline"><p class="enterl" aria-live="polite">${s}</p>${send ? `<button class="btn primary small send" id="sendBtn" data-act="nt-send">Send <span class="kk">↵</span></button>` : ''}</div>`;
}
/* At rest the box is one line. Rows come with typing, the Enter line with something to send. */
function rowsPart() {
  const r = rowsList(); if (!r.length) return '';
  const heads = N.cmdFirst && !N.text.trim();
  let html = '', lastPage = null;
  for (const id of r) {
    const i = +id.slice(1); const c = id.startsWith('c') ? N.cmds[i] : null;
    if (heads && c) { const pg = !!c.page; if (pg !== lastPage) { html += `<p class="rh">${pg ? 'This page' : 'Commands'}</p>`; lastPage = pg; } }
    html += rowHTML(id, r.indexOf(id));
  }
  return `<div class="rows" role="listbox" aria-label="Suggestions">${html}</div>`;
}
const elinePart = send => typed() || (N.hi >= 0 && rowsList().length) ? enterHTML(send) : '';
const rowsBlock = oneLine => rowsPart() + elinePart(!oneLine);

/* ---------------- The field, its chips, the sentence line, a Skill as a sentence ---------------- */
const KW = { tab: 'Tab', page: 'Page', file: 'File', quote: 'Quote' };
const attWord = a => a.thisPage ? `${isPchat(cur()) ? 'Page' : 'This page'} · ${a.chip}` : a.chip === 'This tab' ? 'This tab' : `${KW[a.icon] || 'Page'} · ${a.chip}`;
const chipsHTML = () => N.atts.map((a, i) => a.thisPage ? '' : `<span class="tchip at" title="${esc(a.label)}">${ic(a.icon) || ic('clip')}<span>${esc(attWord(a))}</span><button class="x" title="Remove" data-act="nt-rm-att" data-i="${i}" aria-label="Remove ${esc(a.label)}">${ic('x')}</button></span>`).join('');
function needsHTML() { const sk = N.skill && skillOf(N.skill); if (!sk) return ''; return `<p class="needs"><b>${esc(sk.name)}</b> · ${esc(sk.needs)}${sk.has ? `<span>${esc(sk.has)}</span>` : ''}</p>`; }
const KIND_W = { inplace: 'addr', pal: 'pal', nt: 'nt', dr: 'nt', pc: 'pc' };
function sentenceHTML() {
  const t = N.text.trim(); const p = !N.oneOff && curProject() && schedOk() && plParse(t); const sk = N.skill && skillOf(N.skill); const md = NT_MODELS.find(m => m.id === N.model);
  const s1 = p ? `Every ${plDayWord(p.day)} at ${plHHMM(p)}` : sk ? sk.name : isAddr(t) ? 'Open' : 'Chat';
  const s3 = { page: 'about this page', space: `about ${prName()}`, web: 'on the web' }[sc()];
  const ex = m => `aria-haspopup="listbox" aria-expanded="${N.menu === m}"`;
  return `<div class="sent" role="group" aria-label="What Enter will do, as a sentence"><button class="slot${p ? ' sched' : ''}" id="slot1" data-act="nt-menu" data-m="do" ${ex('do')} title="What to do">${esc(s1)}${ic('chevd')}</button><span>·</span><button class="slot" id="slot2" data-act="nt-menu" data-m="model" ${ex('model')} title="Who answers">${esc(md.short)}${md.costs ? '<span class="cost">costs</span>' : ''}${ic('chevd')}</button><span>·</span><button class="slot" id="slot3" data-act="nt-menu" data-m="scope3" ${ex('scope3')} title="About what">${esc(s3)}${ic('chevd')}</button><span>:</span></div>`;
}
function sfHTML(kind) {
  const sk = skillOf(N.skill); let bi = 0;
  const parts = sk.sf.map(x => { if (typeof x === 'string') return `<span class="sfw">${esc(x)}</span>`; const i = bi++; return `<textarea class="cmp blank" data-w="${KIND_W[kind]}" id="blank${i}" rows="1" aria-label="${esc(x.b)}" placeholder="${esc(x.b)}">${esc(N.blanks[i] || '')}</textarea>`; }).join('');
  return `<div class="sfbox frow k-${kind}" id="fld"><div style="flex:1;min-width:0"><div class="sftop">${chipsHTML()}<button class="link" data-act="nt-free">Write freely instead</button></div><div class="sf">${parts}</div></div></div>`;
}
function fieldHTML(kind, own = true) {
  const w = KIND_W[kind]; const lv = live() === w; const sfx = lv ? '' : '-' + kind;
  const note = lv && N.reopened && hasDraft() ? `<p class="yourdraft"><b>Your draft</b>, kept from before · <button class="link" data-act="nt-clear-draft">Clear it</button></p>` : '';
  if (lv && sfOn()) return note + (sentenceOn() ? sentenceHTML() : '') + sfHTML(kind) + needsHTML();
  const ph = !own ? 'Reply' : kind === 'pc' ? 'Chat about this page' : N.skill ? 'Add anything it should know, or press ↵' : addrPlaceholder();
  const tip = !lv ? '' : N.nlShow && !N.text.includes('\n') ? '<p class="nltip" id="nltip">⇧Enter for a new line</p>' : N.slashShow ? '<p class="nltip" id="slashtip">/ for Skills</p>' : '';
  return `${note}${lv && sentenceOn() && typed() ? sentenceHTML() : ''}<div class="frow k-${kind}${own ? '' : ' idle'}" id="fld${sfx}"><span class="ficon">${kind === 'inplace' ? ic('search') : ic('ask')}</span><div class="fwrap">${own ? chipsHTML() : ''}<textarea class="cmp" data-w="${w}" id="cmpIn${sfx}" rows="1" aria-label="${esc(ph)}" placeholder="${esc(ph)}" spellcheck="false" autocomplete="off">${own ? esc(N.text) : ''}</textarea></div></div>${tip}${own ? needsHTML() : ''}`;
}
const pcFrom = () => { const here = N.atts.some(a => a.thisPage), more = N.atts.filter(a => !a.thisPage).length; return here ? `this page${more ? ` and ${plural(more, 'more page')}` : ''}` : more ? plural(more, 'page') : 'this space'; };
const useLine = () => `What it can use: ${N.atts.length ? `${N.atts.length} added, ` : ''}${sc() === 'web' ? 'the web' : `what ${prName()} kept`} · ${N.model === 'service' ? 'may go to the service you added' : 'nothing leaves this Mac'}`;

/* ---------------- Menus: Skills, pages, who answers, about what, More…, where the page chat shows ---------------- */
let MENU = [];
function attachList() {
  const c = cur();
  const tabItem = (t, here) => ({ id: 'tab:' + t.id, label: here ? `This tab · ${fullTitle(t)}` : fullTitle(t), chip: here ? 'This tab' : shortT(fullTitle(t)), sub: t.host || 'A page in Dunton', icon: 'tab' });
  const kept = [...S.kept.filter(x => x.kind === 'Page' && x.project === curSpace().project).map(x => ({ id: 'kept:' + x.t, label: x.t, sub: `Kept ${x.when}` })), ...NT_KEPT];
  return [
    { h: 'This tab', items: [tabItem(c, true)] },
    { h: 'Other tabs in this space', items: spaceTabs().filter(t => t && t.id !== c.id && !ownsDraft(t)).map(t => tabItem(t, false)) },
    { h: 'Kept pages', items: kept.map(k => ({ ...k, chip: shortT(k.label), icon: 'page' })) },
    { h: 'Files', items: [...NT_FILES.map(f => ({ ...f, chip: f.label, icon: 'file' })), { id: 'fmac', label: 'Choose a file on this Mac…', chip: 'notes-from-the-archive.pdf', sub: 'It is copied into this Project’s folder', icon: 'file' }] },
  ];
}
function menuGroups() {
  const q = (N.mq || '').toLowerCase();
  const hit = (...xs) => !q || xs.some(x => x.toLowerCase().includes(q));
  const tick = on => on ? '<span class="tick">✓</span>' : '';
  const skItem = s => ({ act: () => { N.oneOff = false; pickSkill(s.id); }, html: `${ic('skill')}<span class="two"><span>${esc(s.name)}${s.draft ? '<span class="state">Draft</span>' : ''}</span><small>${esc(s.line)}</small></span>${tick(N.skill === s.id)}` });
  const pf = S.profiles[S.profile].name;
  const skillGroups = (filter = () => true) => [...(curProject() ? [{ h: `${prName()} · Project Skills`, items: NT_SKILLS.filter(s => s.g === 'proj' && filter(s)).map(skItem) }] : []), { h: `In ${pf}, for every space`, items: NT_SKILLS.filter(s => s.g === 'pf' && filter(s)).map(skItem) }];
  if (N.menu === 'skills') { const gs = skillGroups(s => hit(s.name, s.line)); if (!gs.some(g => g.items.length)) gs.push({ h: '', items: [], empty: `No Skill matches “${esc(N.mq)}”.` }); return gs; }
  if (N.menu === 'do') {
    const p = curProject() && schedOk() && plParse(N.text.trim());
    const items = [{ act: () => { N.skill = null; if (p) N.oneOff = true; closeMenu(); }, html: `${ic('ask')}<span class="two"><span>Chat</span><small>${p ? 'Chat once, now, instead of every week' : 'Answers from what it can use'}</small></span>${tick(!N.skill && (!p || N.oneOff))}` }];
    if (p) items.push({ act: () => { N.skill = null; N.oneOff = false; closeMenu(); }, html: `${ic('clock')}<span class="two"><span>A Scheduled Run</span><small>Every ${plDayWord(p.day)} at ${plHHMM(p)}, first on ${esc(plNext(p))}</small></span>${tick(!N.skill && !N.oneOff)}` });
    return [{ h: 'What to do', items }, ...skillGroups()];
  }
  if (N.menu === 'more') {
    const as = NT_AS.find(a => a[0] === N.as), mo = NT_MODES.find(m => m.id === N.mode);
    const go = (m, hi) => () => { N.menu = m; N.mq = ''; N.mhi = hi; N.menuAnchor = 'moreBtn'; N.focusTo = { id: 'moreBtn' }; };
    return [{ h: 'More', items: [
      { act: go('attach', 0), html: `${ic('clip')}<span class="two"><span>Add a page</span><small>Or type @ in the box</small></span>` },
      { act: go('as', NT_AS.indexOf(as)), html: `${ic('sum')}<span class="two"><span>Answer as · ${esc(as[1])}</span><small>Plain, a comparison, a checklist or an explanation</small></span>` },
      { act: go('mode', NT_MODES.indexOf(mo)), html: `${ic('shield')}<span class="two"><span>Mode · ${esc(mo.name)}</span><small>${esc(mo.line)}</small></span>` },
      { act: () => { N.speaking = !N.speaking; if (N.speaking) toast('Speak: what you say appears in the box as text you can edit. Dictation stays on this Mac. (This preview does not record.)'); closeMenu(); N.focusTo = { id: 'cmpIn' }; }, html: `${ic('mic')}<span class="two"><span>${N.speaking ? 'Stop listening' : 'Speak'}</span><small>Say it instead of typing</small></span>` },
      { act: go('scope', 0), html: `${ic('knowledge')}<span class="two"><span>What it can use</span><small>${esc(useLine())}</small></span>` },
    ] }];
  }
  if (N.menu === 'pcabout') {
    const t = pcSrc(); const here = N.atts.some(a => a.thisPage);
    return [{ h: 'Answered from', items: [
      { act: () => { if (here) N.atts = N.atts.filter(a => !a.thisPage); else N.atts = [pageAtt(t), ...N.atts]; closeMenu(); }, html: `${ic('page')}<span class="two"><span>This page</span><small>${esc(fullTitle(t))}</small></span>${tick(here)}` },
      { act: () => { N.menu = 'attach'; N.mq = ''; N.mhi = 0; N.menuAnchor = 'pcAbout'; N.focusTo = { id: 'pcAbout' }; }, html: `${ic('plus')}<span class="two"><span>Add a page</span><small>Or type @ in the box</small></span>` },
    ] }];
  }
  if (N.menu === 'pcplace') {
    const c = isPchat(cur()) ? 'tab' : N.pc.place; const ph = innerWidth <= 720;
    const lines = { side: ph ? 'At the bottom of the screen' : 'Beside the page, on the right', float: 'A small window over the page. Drag it by its top.', tab: 'The chat becomes a tab. It still answers from this page.' };
    return [{ h: 'Show this chat', items: NT_PLACES.filter(p => !(ph && p[0] === 'float')).map(([k, n]) => ({ act: () => pcPlace(k), html: `${ic(k === 'tab' ? 'tab' : k === 'float' ? 'expand' : 'page')}<span class="two"><span>${ph && k === 'side' ? 'At the bottom' : n}</span><small>${lines[k]}</small></span>${tick(c === k)}` })) },
      { h: '', items: [], empty: '<kbd>⌃E</kbd> opens and closes it' }];
  }
  if (N.menu === 'scope3') return [{ h: 'About what', items: scopeOpts().map(([k, n, l]) => ({ act: () => { N.scope = k; closeMenu(); }, html: `${ic(k === 'web' ? 'globe' : k === 'page' ? 'page' : 'knowledge')}<span class="two"><span>${esc(n)}</span><small>${esc(l)}</small></span>${tick(sc() === k)}` })) }];
  if (N.menu === 'attach') {
    const gs = attachList().map(g => ({ h: g.h, items: g.items.filter(it => hit(it.label, it.sub)).map(it => ({ act: () => toggleAtt(it), html: `${ic(it.icon)}<span class="two"><span>${esc(it.label)}</span><small>${esc(it.sub)}</small></span>${tick(N.atts.some(a => a.id === it.id))}` })) })).filter(g => g.items.length);
    return gs.length ? gs : [{ h: '', items: [], empty: `Nothing here matches “${esc(N.mq)}”.` }];
  }
  if (N.menu === 'model') return [{ h: 'Who answers', items: NT_MODELS.map(m => ({ act: () => { N.model = m.id; closeMenu(); }, html: `${ic(m.icon)}<span class="two"><span>${esc(m.name)}${m.costs ? ' <span class="cost">costs</span>' : ''}</span><small>${esc(m.line)}</small></span>${tick(N.model === m.id)}` })) }];
  if (N.menu === 'as') return [{ h: 'Answer as', items: NT_AS.map(([k, n, l]) => ({ act: () => { N.as = k; closeMenu(); }, html: `${ic('sum')}<span class="two"><span>${n}</span><small>${l}</small></span>${tick(N.as === k)}` })) }];
  if (N.menu === 'mode') return [{ h: 'Mode', items: NT_MODES.map(m => { const off = m.id === 'full' && !S.agentRuns;
    return { disabled: off, act: () => { if (off) return; N.mode = m.id; closeMenu(); }, html: `${ic('shield')}<span class="two"><span>${m.name}</span><small>${off ? 'Only when Agent Runs is on. Turn it on in Settings › Agent Runs.' : esc(m.line)}</small></span>${tick(N.mode === m.id)}` }; }) }];
  return [];
}
function scopeCardHTML() {
  const svc = N.model === 'service'; const pr = curProject();
  const from = [...N.atts.map(a => [ic(a.icon) || ic('clip'), a.label, 'Added to this question']), ...(pr ? [[ic('knowledge'), `What ${pr.name} kept`, `${keptLine(pr)} · Knowledge`], [ic('file'), 'Files', 'In this Project’s folder, on this Mac']] : [[ic('knowledge'), 'Nothing kept', `${esc(spaceName(S.space))} is a plain space`]])];
  const row = ([i, n, s]) => `<div class="sr">${i}<span class="two"><span>${esc(n)}</span><small>${esc(s)}</small></span></div>`;
  return `<div class="cmenu ntscope" id="cmenu" role="dialog" aria-label="What it can use"><p class="sch">What it can use</p><p class="sline">Everything it could see and touch. Nothing else.</p>
    <div class="sg"><h4>Answers from</h4>${from.map(row).join('')}</div>
    <div class="sg"><h4>Could reach</h4>${svc ? row([ic('globe'), 'The service you added', 'Only for this question · about 1p']) : '<div class="sr"><span class="two"><span>Nothing outside this Mac</span></span></div>'}</div>
    <div class="sg"><h4>Runs on</h4>${row([ic('mac'), svc ? 'This Mac, and the service you added' : 'This Mac', NT_MODELS.find(m => m.id === N.model).name])}</div>
    <div class="sg"><h4>Mode</h4><div class="plseg" role="radiogroup" aria-label="Mode">${NT_MODES.map(m => `<button role="radio" aria-checked="${N.mode === m.id}" class="${N.mode === m.id ? 'on' : ''}" data-act="nt-setmode" data-m="${m.id}"${m.id === 'full' && !S.agentRuns ? ' disabled' : ''}>${m.name}</button>`).join('')}</div>
      <p class="mline">${!S.agentRuns ? 'Full access only when Agent Runs is on (Settings › Agent Runs). ' : ''}${esc(NT_MODES.find(m => m.id === N.mode).line)}</p></div></div>`;
}
function menuHTML() {
  MENU = []; if (!N.menu) return '';
  if (N.menu === 'scope') return scopeCardHTML();
  const top = { skills: `<span>Skills</span><span>· type to filter</span>`, attach: `<span>Add a page, a tab or a file</span><span>· type to filter</span>` }[N.menu];
  let html = '', i = 0;
  for (const g of menuGroups()) {
    if (g.h && g.items.length) html += `<h3>${esc(g.h)}</h3>`;
    for (const it of g.items) { MENU.push(it); html += `<button class="mi${i === N.mhi ? ' hi' : ''}${it.disabled ? ' dis' : ''}" role="option" aria-selected="${i === N.mhi}" ${it.disabled ? 'aria-disabled="true"' : ''} data-act="nt-mpick" data-i="${i}" tabindex="-1">${it.html}</button>`; i++; }
    if (g.empty) html += `<p class="mempty">${g.empty}</p>`;
  }
  return `<div class="cmenu" id="cmenu" role="listbox" aria-label="${N.menu}">${top ? `<div class="mtop">${top}</div>` : ''}${html}</div>`;
}

/* ---------------- The conversation (a chat from the box; the page chat draws with pageactions' ansHTML) ---------------- */
function answerFor(m) {
  const c = n => `<button class="cite" tabindex="-1">${n}</button>`; const pr = prName();
  let a;
  if (m.skill === 'week' || /\bweek\b|kept/i.test(m.text)) a = { ps: [`This week ${esc(pr)} kept four pages, two notes and one decision ${c(1)}.`, 'The pages cover the Cordouan lens, the six lens orders and the Eddystone light.', `The decision: the talk ends at Cordouan ${c(2)}.`], src: [`What ${pr} kept this week · 7 things`, 'Decision · The talk ends at Cordouan'] };
  else if (m.skill === 'compare' || /compare|order/i.test(m.text)) a = { ps: [`A table of 6 rows: the focal length and size of each order ${c(1)}.`, 'Each row names the page it came from.', 'It is kept in Knowledge as “Lens orders 1–6”.'], src: ['6 lens-order pages · kept in Knowledge'] };
  else if (m.skill === 'plain') a = { ps: [`Here it is in short sentences ${c(1)}.`, 'Each line keeps its source.'], src: [m.atts[0] ? m.atts[0].label : 'The text you gave'] };
  else a = { ps: [`Cordouan still shines through the first-order lens it was given in 1854 ${c(1)}.`, `Most other towers swapped theirs for smaller lenses and electric lamps after 1950 ${c(2)}.`], src: ['Cordouan lighthouse — Lumen · kept page', 'Optics of lighthouse lenses (PDF) · kept file'] };
  const as = m.as || 'plain';
  const body = as === 'checklist' ? `<ul class="chk">${a.ps.map(p => `<li>${p}</li>`).join('')}</ul>` : a.ps.map(p => `<p>${p}</p>`).join('');
  return { html: (as === 'plain' ? '' : `<p class="aas">As ${NT_AS.find(x => x[0] === as)[1].toLowerCase()}</p>`) + body, src: a.src };
}
function convHTML(msgs) {
  return `<div class="conv">${msgs.map(m => {
    const a = answerFor(m); const md = NT_MODELS.find(x => x.id === m.model) || NT_MODELS[0]; const mo = NT_MODES.find(x => x.id === m.mode) || NT_MODES[0];
    return `<div class="msg"><div class="q">${m.skill ? `<span class="mchip">Skill · ${esc(skillOf(m.skill).name)}</span>` : ''}${(m.atts || []).map(x => `<span class="mchip">${esc(attWord(x))}</span>`).join('')}${m.text ? `<span class="qt">${esc(m.text)}</span>` : ''}</div>
      <div class="ans">${a.html}<div class="srcs">${a.src.map((s, i) => `<div class="src"><span class="cite">${i + 1}</span>${esc(s)}</div>`).join('')}</div>
      <p class="ameta">${esc(md.name)} · ${mo.name} · answered in ${m.model === 'careful' ? '9' : m.model === 'service' ? '4' : '2'} s${m.model === 'service' ? ' · about 1p' : ''}</p></div></div>`;
  }).join('')}</div>`;
}
/* A chat from the box is filed with the Project's Chats (more/parts.js keeps the list for Lighthouse lenses). */
function fileSpaceChat(item) {
  if (curSpace().project !== 'lenses' || typeof partsOf !== 'function') return;
  const P = partsOf(); const q = item.text || (item.skill ? skillOf(item.skill).name : ''); if (!q || P.qs.some(x => x.q === q)) return;
  const a = answerFor(item); const lines = a.html.replace(/<[^>]+>/g, '').replace(/\s\d+(?=\.)/g, '').split(/(?<=\.)\s+/).filter(Boolean);   // the answer's sentences, without the cite numbers
  P.qs.unshift({ q, when: 'Just now', a: lines.slice(0, 3), src: a.src });
}

/* ---------------- The surfaces: the address bar, the New Tab page, a draft tab, N2, the page chat ---------------- */
hook('addrBox', () => {
  if (!S.addr.focus) return '';
  if (S.addr.text && !N.text) { N.text = S.addr.text; S.addr.text = ''; N.hi = defaultHi(); }   // an older step typed into S.addr
  return `<div class="gbox" id="gbox">${fieldHTML('inplace')}${rowsBlock(false)}</div>`;
});
const otherDraft = () => spaceTabs().find(t => t && ntPage(t) === 'draft' && t.id !== S.tab && !chatsOfTab(t.id).length && (N.drafts[t.id] || {}).text);
function ntPageHTML(t) {
  const msgs = chatsOfTab(t.id); const lv = live() === 'nt'; const dr = ntPage(t) === 'draft';
  const comp = `<div class="ntcomp">${fieldHTML(dr ? 'dr' : 'nt')}${lv ? rowsBlock(false) : ''}</div>`;
  if (dr) {
    const od = !msgs.length && !hasDraft() && otherDraft();
    const cont = od ? `<button class="contq" data-act="nt-continue" data-t="${od.id}">${ic('pen')}<span class="two"><span>Continue your chat</span><small>“${esc(od.title)}” · ${plural((N.drafts[od.id].atts || []).length, 'source')}</small></span></button>` : '';
    return `<div class="drpg"><div class="drbox"><p class="nteb${msgs.length || typed() ? '' : ' gone'}"><span class="dot"></span>${msgs.length ? `Your chat · ${esc(spaceName(S.space))}` : 'Your draft stays in this tab.'}</p>${cont}${msgs.length ? `<div class="ntconv">${convHTML(msgs)}</div>` : ''}${comp}</div></div>`;
  }
  const under = msgs.length ? '' : t.reentry && typeof reentryCard === 'function' ? reentryCard() : typeof homeLine === 'function' ? homeLine(t) : '';
  return `<div class="ntpg${msgs.length ? '' : ' rest'}"><div class="ntbox">${msgs.length ? `<div class="ntconv">${convHTML(msgs)}</div>` : ''}${comp}${under}</div></div>`;
}
function pcBody(src, kind) {
  const msgs = pcMsgs(src); const lv = live() === 'pc'; const ph = innerWidth <= 720;
  const place = kind === 'tab' ? 'Open in a new tab' : ph ? 'At the bottom' : NT_PLACES.find(p => p[0] === N.pc.place)[1];
  const head = `<header class="pchead"><span class="two"><b>Chat</b><small>About ${esc(shortT(fullTitle(src)))}</small></span><button class="tb" id="pcPlaceBtn" data-act="nt-menu" data-m="pcplace" aria-haspopup="menu" aria-expanded="${N.menu === 'pcplace'}" aria-label="Where this chat shows: ${place}">${esc(place)}${ic('chevd')}</button>${kind === 'tab' ? '' : `<button class="btn small ghost closeb" data-act="nt-pc-close">Close <kbd>Esc</kbd></button>`}</header>`;
  const conv = `<div class="pconv" id="pcConv"><div class="scopeln">${esc(scopeLine(src))}</div>${msgs.map((m, i) => `<div class="q">${esc(m.q)}</div>${ansHTML(src, m, i)}`).join('')}${msgs.length ? '<p class="small">Answered from this page only.</p>' : '<p class="meta">Chat about this page. It can also do what the page list does, like open Reading view.</p>'}</div>`;
  return head + conv + `<div class="pfoot">${fieldHTML('pc', lv)}${lv ? rowsBlock(false) : ''}</div>`;
}
function pcPanelHTML() {
  const p = N.pc; const room = N.pcRoom && p.place === 'side' && innerWidth > 720;   // "makes room": the one layout shift, chosen in Settings
  const st = p.place === 'float' && p.x != null ? ` style="left:${p.x}px;top:${p.y}px"` : '';
  return `<aside class="pchat ${p.place}${room ? ' room side' : ''}" id="pcBox" aria-label="Chat about this page"${st}>${pcBody(cur(), p.place)}</aside>`;
}
hook('view', t => {
  const pg = pageOf(t);
  if (pg === 'draft' && !chatsOfTab(t.id).length) t.title = N.text.trim() ? firstWords(N.text) : 'New chat';   // the tab is named after the draft, live
  if (pg === 'newtab' || pg === 'draft') { t.ph = t.title; return ntPageHTML(t); }   // the resting address shows the tab's name, as on the approved page
  if (pg === 'pchat') return `<div class="drpg"><div class="drbox pcpage" id="pcBox">${pcBody(tabOf(t.src), 'tab')}</div></div>`;
  if (pg === 'search') return `<div class="pg"><div class="nav"><b>Search</b><span>search.example</span></div><p class="kick">Results for “${esc(t.q)}”</p>${[['A short history of the Fresnel lens', 'lumenhistory.example', 'From Cordouan in 1823 to the six lens orders.'], ['Fresnel lens · Lens Forum', 'lensforum.example', 'Why the outer rings are prisms.'], ['Lighthouse lenses you can visit', 'coastwalks.example', 'Towers that still show their first lens.']].map(([a, h, p]) => `<p class="res" style="margin-bottom:14px"><a class="lk" style="font-size:17px">${a}</a><br><small style="color:#7A6A55">${h}</small><br><span style="font-size:14px;color:#444">${p}</span></p>`).join('')}</div>`;
  if (pg === 'site') return `<div class="pg"><div class="nav"><b>${esc(t.host)}</b><span>Home</span><span>About</span></div><h1>${esc(t.host)}</h1><p>A made-up site, opened from the address bar.</p></div>`;
  return '';
});
hook('side', () => {
  const sd = S.side; if (!sd) return '';
  if (sd.kind === 'pc') return pcShown() ? pcPanelHTML() : '';
  if (sd.kind !== 'ask') return '';
  const key = 'space:' + S.space; const ms = N.chats[key] = N.chats[key] || [];
  if (sd.q && !ms.some(m => m.text === sd.q)) ms.push({ kind: 'ask', text: sd.q, skill: null, atts: [], model: N.model, mode: N.mode, as: 'plain' });
  return `<aside class="side ntside" aria-label="Chat · ${esc(prName())}"><header>${ic('ask')}<b>Chat · ${esc(prName())}</b><span class="grow"></span><button class="ib" data-act="side-close" aria-label="Close">${ic('close')}</button></header>
    <div class="scroll" id="convScroll">${convHTML(ms)}<p class="small" style="margin-top:12px">Answered only from what this space kept.</p></div>
    <div class="foot">To continue this chat, type in the address bar.</div></aside>`;
});
hook('tabTag', x => x.draft && !chatsOfTab(x.id).length ? '<span class="dtag">Draft</span>' : '');
/* The first-time question: a card with three small pictures. One click chooses and opens. */
const NT_MINI = {
  n1: `<div class="ntmini" aria-hidden="true"><div class="ntm-tabs"><i>Lighthouse…</i><i class="on">New Tab</i></div><div class="ntm-page c"><b class="ntm-h"></b><span class="ntm-box"></span><span class="ntm-line"></span><span class="ntm-line s"></span></div></div>`,
  n2: `<div class="ntmini" aria-hidden="true"><div class="ntm-tabs"><i class="on">Lighthouse lenses</i><i>Fresnel…</i></div><div class="ntm-page dim"><span class="ntm-line"></span><span class="ntm-line"></span><span class="ntm-line s"></span><span class="ntm-pal"><span class="ntm-box"></span><span class="ntm-line s"></span></span></div></div>`,
  n4: `<div class="ntmini" aria-hidden="true"><div class="ntm-tabs"><i>Lighthouse…</i><i class="on">New chat <em>Draft</em></i></div><div class="ntm-page col"><span class="ntm-slots"><i></i><i></i><i></i></span><span class="ntm-line"></span><span class="ntm-line"></span><span class="ntm-line s"></span></div></div>`,
};
function askHTML() {
  const c = N.ask.choice;
  return `<div class="askw" id="askw"><div class="askcard" role="dialog" aria-modal="true" aria-labelledby="askT"><h2 id="askT">When I open a new tab:</h2>
    <div class="askopts" role="radiogroup" aria-label="When I open a new tab">${NT_OPTS.map(k => `<button role="radio" id="ask-${k}" aria-checked="${c === k}" class="askopt${c === k ? ' on' : ''}" data-act="nt-ask-pick" data-k="${k}" tabindex="${c === k ? 0 : -1}">${NT_MINI[k]}<span class="two"><b>${esc(NT_STARTS[k].name)}</b></span></button>`).join('')}</div>
</div></div>`;
}
hook('overlay', () => (live() === 'pal' ? `<div class="palscrim" data-act="nt-pal-close"></div><div class="pal ntpal" id="palBox" role="dialog" aria-modal="true" aria-label="Chat, search or open">${fieldHTML('pal')}${rowsBlock(false)}</div>` : '') + (N.ask ? askHTML() : '') + menuHTML());
hook('selbar', () => N.start === 'n4' && S.selbar ? `<button data-act="nt-carry">${ic('pen')}${lastDraft() ? 'Add to your chat' : 'Start a chat with this'}</button>` : '');

/* ---------------- Settings: When I open a new tab; the side panel lies over or makes room ---------------- */
function ntStartGroup() {
  return grp('When I open a new tab:', '', `<div class="radios">${NT_OPTS.map(k => `<button class="radio${N.start === k ? ' on' : ''}" data-act="nt-start" data-k="${k}" role="radio" aria-checked="${N.start === k}"><i></i>${esc(NT_STARTS[k].name)}</button>`).join('')}</div><p class="small">⌘T opens a new tab. This is what it shows first. ⌘L and ⌘K open the same box in the address bar.</p>`);
}
hook('settings', sec => sec !== 'answers' ? '' : grp('Chat about this page', 'the side panel', srow('Side panel', 'Where the chat about a page shows. Floating and a tab are chosen from the chat itself.', seg('nt-pcroom', N.pcRoom ? 'room' : 'over', [['over', 'Lies over the page'], ['room', 'Makes room']], 'k'), ' wrap') + '<p class="small">⌃E opens and closes it. “Makes room” narrows the page; everything else floats.</p>'));

/* ---------------- Behaviour ---------------- */
function clearDraft() { N.cmdFirst = false; N.nlShow = false; N.slashShow = false; N.text = ''; N.skill = null; N.atts = []; N.blanks = []; N.free = false; N.scope = null; N.oneOff = false; N.tools = false; N.tok = null; N.reopened = false; N.hi = 0; }
function closeMenu() { if (!N.menu) return; N.focusTo = { id: !N.menuAnchor || N.menuAnchor === 'fld' ? 'cmpIn' : N.menuAnchor }; N.menu = null; N.tok = null; }
/* The box in the address bar, on this tab. */
function focusAddr() {
  syncTab(); if (live() === 'pc') leavePc();
  N.where = null; N.menu = null; N.cmdFirst = false; N.reopened = hasDraft() && !ownsDraft(cur());
  closeFloating(); S.addr = { focus: true, text: '' }; N.focusTo = { id: 'cmpIn' }; N.hi = defaultHi(); mark('nt-rest');
}
/* Esc, or a click outside: the box closes; the draft stays. */
function closeBox() {
  S.addr = { focus: false, text: '' }; if (N.where === 'pal') N.where = null;
  N.cmdFirst = false; N.tok = null; N.menu = null; N.nlShow = false; N.slashShow = false;
}
function stripTok() { if (!N.tok) return null; const c = N.tok.start; N.text = N.text.slice(0, N.tok.start) + N.text.slice(N.tok.end); N.tok = null; return c; }
function pickSkill(id) {
  const c = stripTok(); N.skill = N.skill === id ? null : id; N.blanks = []; N.free = false;
  if (N.skill && N.text.trim()) { N.blanks[0] = N.text.trim(); N.text = ''; }   // your words become the first blank; nothing is lost
  N.menu = null; N.tools = true; N.hi = defaultHi(); N.focusTo = { id: 'cmpIn', caret: c }; mark('nt-slash');
}
function toggleAtt(it) { const c = stripTok(); const i = N.atts.findIndex(a => a.id === it.id); if (i >= 0) N.atts.splice(i, 1); else N.atts.push({ id: it.id, label: it.label, chip: it.chip, icon: it.icon }); N.menu = null; N.tools = true; N.hi = defaultHi(); N.focusTo = { id: 'cmpIn', caret: c }; mark('nt-at'); }
/* Chat about this page: a chat whose context is one page. Side panel (lies over), floating, or its own tab. */
function openPageChat(t, first) {
  syncTab(); t = t || cur();
  if (isPchat(t)) { if (t.id !== S.tab) enterTab(t.id); N.where = 'pc'; N.focusTo = { id: 'cmpIn' }; return; }
  if (!canPc(t)) { toast('Open a page first, then chat about it.'); return; }
  if (!pageChatOk(t)) { toast(S.answers === 'off' ? 'Chat is off for this Profile. Turn it on in Settings › Chat.' : 'Chat is off here.', S.answers === 'off' ? { act: 'open-settings-answers', label: 'Open Settings' } : undefined); return; }
  if (t.id !== S.tab) { enterTab(t.id); syncTab(); }
  if (!N.pc || N.pc.tab !== t.id) N.pc = { place: N.pc ? N.pc.place : 'side', tab: t.id, x: null, y: null };
  closeFloating(); N.menu = null; N.cmdFirst = false; S.side = { kind: 'pc' };
  if (!N.atts.some(a => a.thisPage)) N.atts = [pageAtt(t), ...N.atts];
  N.where = 'pc'; N.hi = -1; N.focusTo = { id: 'cmpIn' }; mark('pa-ask'); mark('nt-pc-' + N.pc.place);
  if (first) { pageAskSubmit(t, first.q, first.kind); N.scrollConv = true; }
}
/* Leaving the page chat with nothing typed: its page chip does not follow you into the address bar. */
function leavePc() { if (!N.text.trim() && !N.skill) N.atts = N.atts.filter(a => !a.thisPage); }
function pcPlace(k) {
  N.menu = null;
  if (isPchat(cur())) {   // from the chat's own tab back to its page
    if (k === 'tab') return;
    const me = S.tab, src = cur().src; curSpace().tabs = curSpace().tabs.filter(x => x !== me); delete N.chats[me];
    enterTab(src); syncTab(); N.pc = { place: k, tab: src, x: null, y: null }; openPageChat(tabOf(src)); return;
  }
  if (k === 'tab') {
    const src = cur(); S.side = null; N.where = null;
    const id = addNewTab(S.space, { page: 'pchat', src: src.id, title: 'Chat · ' + shortT(fullTitle(src)), fav: src.fav || '?', favBg: src.favBg || 'var(--accent)' });
    enterTab(id); syncTab(); mark('nt-pc-tab'); return;
  }
  N.pc.place = k; N.where = 'pc'; N.focusTo = { id: 'pcPlaceBtn' }; mark('nt-pc-' + k);
}
/* A page or a search, in this tab (or a new one from N2). The tab becomes that site. */
function addTabHere(p) {
  const id = nextId('x'); TABS.push({ id, fav: (p.title || p.host || '?')[0].toUpperCase(), favBg: '#5B7DB1', path: '/', ...p });
  const sp = curSpace(); sp.tabs.splice(sp.tabs.indexOf(S.tab) + 1, 0, id); enterTab(id); return id;
}
function nav(p) {
  const nw = live() === 'pal'; clearDraft(); closeBox();
  if (nw) { N.where = null; addTabHere(p); return; }
  const t = cur(); Object.assign(t, { page: p.page, host: p.host, path: '/', title: p.title, q: p.q, fav: (p.title || '?')[0].toUpperCase(), favBg: t.favBg === '#9A8B78' ? '#5B7DB1' : t.favBg, draft: false, line: null, reentry: false });
  delete N.chats[t.id]; N.where = null;
}
function deliver(item) {
  N.speaking = false; const w = live();
  if (w === 'pc') {   // the page chat: context chips stay for the next question
    const src = pcSrc(); const keep = [...N.atts]; pageAskSubmit(src, item.text || skillOf(item.skill).name, null, { skill: item.skill, atts: item.atts, model: item.model, mode: item.mode, as: item.as });
    clearDraft(); N.atts = keep; N.menu = null; N.scrollConv = true; N.hi = -1; N.focusTo = { id: 'cmpIn' }; return;
  }
  const title = () => firstWords(item.text || skillOf(item.skill).name);
  if (w === 'nt') { (N.chats[S.tab] = N.chats[S.tab] || []).push(item); cur().title = title(); clearDraft(); fileSpaceChat(item); N.menu = null; N.scrollConv = true; N.focusTo = { id: 'cmpIn' }; mark('nt-' + N.start); return; }
  if (w === 'pal') {   // N2: the answer opens in a new tab
    clearDraft(); N.where = null; const id = addNewTab(S.space, { title: title() }); N.chats[id] = [item]; enterTab(id); syncTab(); fileSpaceChat(item); N.scrollConv = true; mark('nt-n2'); return;
  }
  if (sc() === 'page' && canPc(cur())) {   // the sentence's "about this page" slot sends to the page chat
    const atts = item.atts.filter(a => !a.thisPage); clearDraft(); closeBox(); openPageChat(cur()); N.atts = [pageAtt(cur()), ...atts]; return deliver({ ...item, atts: [...N.atts] });
  }
  const key = 'space:' + S.space; (N.chats[key] = N.chats[key] || []).push(item); clearDraft(); closeBox(); fileSpaceChat(item);
  S.side = { kind: 'ask' }; N.scrollConv = true; mark('nt-typing');
}
function send() {
  let t = N.text.trim();
  if (sfOn()) {
    const bl = skillOf(N.skill).sf.filter(x => typeof x !== 'string'); const miss = bl.findIndex((x, i) => !(N.blanks[i] || '').trim());
    if (miss >= 0) { toast(`Fill “${bl[miss].b}”, or choose “Write freely instead”.`); N.focusTo = { id: 'blank' + miss }; return; }
    t = assemble();
  }
  if (!t && !N.skill) { toast('Write something, or pick a Skill with /.'); return; }
  if (!N.skill) ntStore(NT_KEYS.noskill, String(+(ntStored(NT_KEYS.noskill) || 0) + 1));
  deliver({ kind: 'ask', text: t, skill: N.skill, atts: [...N.atts], model: N.model, mode: N.mode, as: N.as });
}
function doRow(id) {
  const t = N.text.trim();
  if (id.startsWith('c')) {
    const c = N.cmds[+id.slice(1)]; if (!c) return; closeBox(); N.where = N.where === 'pal' ? null : N.where; clearDraft(); mark('nt-cmdk');
    if (c.page) ACT[c.act]({ dataset: { t: cur().id, from: 'row' } }); else ACT['pal-run']({ dataset: { id: c.pid } }); return;
  }
  if (id === 'place') { const m = t.toLowerCase().match(/^dunton(?::\/?\/?)?([a-z]*)/); const pid = PLACE_IDS.find(x => x.startsWith(m[1] || '')); clearDraft(); closeBox(); N.where = null; if (pid) openPlace(pid); return; }
  if (id === 'go') return nav({ host: t.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), title: t.replace(/^https?:\/\//, ''), page: 'site' });
  if (id === 'web') return nav({ host: 'search.example', title: `${t} — Search`, page: 'search', q: t });
  if (id === 'sched') { const q = t; clearDraft(); closeBox(); N.where = null; ACT['sched-make']({ dataset: { q } }); return; }
  if (id === 'schedoff') { closeBox(); ACT['open-settings-runs']({ dataset: {} }); return; }
  if (id === 'schedproj') { closeBox(); ACT['make-project']({ dataset: {} }); return; }
  send();
}
/* ⌘T, ⌘L and ⌘K. ⌘L and ⌘K open the box on this tab in every New Tab mode. */
function newTab(from) {
  syncTab(); if (live() === 'pc') { leavePc(); N.where = null; }
  N.menu = null; N.carry = null; S.menu = null;
  if (from === 't' && !ntAsked() && !N.ask) { N.ask = { choice: N.start }; closeFloating(); N.focusTo = { id: 'ask-' + N.start }; return true; }
  if (from === 'l') { focusAddr(); if (!hasDraft()) { N.text = cur().host || ''; N.selAll = !!N.text; } N.hi = defaultHi(); mark('nt-cmdl'); return true; }
  if (from === 'k') { focusAddr(); N.cmdFirst = true; N.hi = defaultHi(); mark('nt-cmdk'); return true; }
  if (N.start === 'n2') { closeFloating(); N.where = 'pal'; N.reopened = hasDraft(); N.focusTo = { id: 'cmpIn' }; N.hi = defaultHi(); drawHooks('ntOpen', 'n2'); return true; }
  closeFloating(); const line = typeof lineForNewTab === 'function' ? lineForNewTab() : null; const dr = N.start === 'n4';
  const id = addNewTab(S.space, dr ? { page: 'draft', title: 'New chat', draft: true, line } : { title: 'New Tab', line });
  enterTab(id); syncTab(); mark('newtab'); drawHooks('ntOpen', N.start); return true;
}
function setStart(k) { N.start = k; ntStore(NT_KEYS.start, k); ntStore(NT_KEYS.asked, '1'); }
function escape() {
  if (N.menu) { closeMenu(); return true; }
  if (N.ask) { N.ask = null; return true; }
  if (N.carry) { N.carry = null; return true; }
  const w = live();
  if (w === 'pc') { if (!isPchat(cur())) { S.side = null; leavePc(); } N.where = null; return true; }
  N.cmdFirst = false; N.nlShow = false; N.slashShow = false;
  if (w === 'pal') { N.where = null; return true; }
  if (w === 'nt') { N.where = null; N.tok = null; return true; }
  if (w === 'addr') { closeBox(); return true; }
  if (pcShown()) { S.side = null; return true; }
  return false;
}
const lastDraft = () => [...spaceTabs()].reverse().find(t => t && ntPage(t) === 'draft' && !chatsOfTab(t.id).length);
const quoteAtt = (text, host) => ({ id: 'q' + (++N.qSeq), label: `“${text}” · ${host || 'a page'}`, chip: `“${text.slice(0, 22)}…”`, icon: 'quote' });

/* ---------------- Acts ---------------- */
Object.assign(ACT, {
  'new-tab': () => { newTab('t'); },
  'pal-open': () => { newTab('k'); },
  'pal-ask': () => { focusAddr(); },
  'addr-focus': () => { focusAddr(); },
  'pa-ask': el => { const t = (el && el.dataset && el.dataset.t && tabOf(el.dataset.t)) || cur(); S.card = null; S.sheet = null; openPageChat(t); },
  'nt-row': el => doRow(rowsList()[+el.dataset.i]),
  'nt-way': el => { closeBox(); clearDraft(); ACT['pal-run']({ dataset: { id: el.dataset.id } }); },
  'nt-menu': el => { const m = el.dataset.m; if (N.menu === m) return closeMenu(); N.menu = m; N.mq = ''; N.tok = null; N.menuAnchor = el.id; N.mhi = m === 'model' ? NT_MODELS.findIndex(x => x.id === N.model) : m === 'mode' ? NT_MODES.findIndex(x => x.id === N.mode) : m === 'as' ? NT_AS.findIndex(x => x[0] === N.as) : 0; N.focusTo = { id: el.id }; if (m === 'more') mark('nt-more'); },
  'nt-mpick': el => { const it = MENU[+el.dataset.i]; if (it && !it.disabled) it.act(); },
  'nt-setmode': el => { N.mode = el.dataset.m; N.focusTo = { id: 'moreBtn' }; },
  'nt-rm-att': el => { N.atts.splice(+el.dataset.i, 1); N.hi = defaultHi(); N.focusTo = { id: 'cmpIn' }; },
  'nt-clear-draft': () => { clearDraft(); N.hi = defaultHi(); N.focusTo = { id: 'cmpIn' }; },
  'nt-free': () => { if (N.skill && !N.free) { N.text = assemble(); N.free = true; } N.focusTo = { id: 'cmpIn' }; },
  'nt-speak': () => { N.speaking = !N.speaking; if (N.speaking) toast('Speak: what you say appears in the box as text you can edit. Dictation stays on this Mac. (This preview does not record.)'); N.focusTo = { id: 'spkBtn' }; },
  'nt-send': () => { const r = rowsList(); if (N.hi >= 0 && r[N.hi]) doRow(r[N.hi]); else doRow(primary()); },
  'nt-pal-close': () => { N.where = null; N.menu = null; },
  'nt-continue': el => { const empty = S.tab; const to = el.dataset.t; curSpace().tabs = curSpace().tabs.filter(x => x !== empty); enterTab(to); },
  'nt-carry': () => {
    const sb = S.selbar; if (!sb) return; S.selbar = null; const text = sb.text; const host = cur().host; const d = lastDraft();
    if (d) { const dd = N.drafts[d.id] = N.drafts[d.id] || { text: '', atts: [] }; dd.atts = [...(dd.atts || []), quoteAtt(text, host)]; toast(`Added to “${d.title}” · ${plural(dd.atts.length, 'source')}. Press ⌘T to continue it.`); }
    else { closeFloating(); const id = addNewTab(S.space, { page: 'draft', title: 'New chat', draft: true }); N.drafts[id] = { text: '', atts: [quoteAtt(text, host)] }; enterTab(id); }
    mark('nt-n4');
  },
  'nt-ask-pick': el => { setStart(el.dataset.k); N.ask = null; mark('nt-ask'); newTab('t'); },   // one click chooses and opens
  'nt-pc-close': () => { N.menu = null; if (live() === 'pc') escape(); else S.side = null; },
  'nt-pc-toggle': () => { if (pcShown() && live() === 'pc') escape(); else openPageChat(cur()); },
  'nt-start': el => { setStart(el.dataset.k); },
  'nt-pcroom': el => { N.pcRoom = el.dataset.k === 'room'; },
});
/* The page chat's answers (more/pageactions.js) read the messages of the page they belong to. */
const pcMsgsCur = () => pcMsgs(pcSrc());

/* ---------------- Keys, typing, clicks, pointer ---------------- */
hook('key', e => {
  const id = e.target.id || ''; const blank = id.startsWith('blank'); const inField = id === 'cmpIn' || blank;
  const mod = e.metaKey || e.ctrlKey; const k = (e.key || '').toLowerCase();
  if (N.ask) {   // the first-time question: arrows choose, Enter opens, Esc closes
    const i = NT_OPTS.indexOf(N.ask.choice);
    if (['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) { e.preventDefault(); N.ask.choice = NT_OPTS[(i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + 3) % 3]; N.focusTo = { id: 'ask-' + N.ask.choice }; render(); return true; }
    if (e.key === 'Enter') { e.preventDefault(); ACT['nt-ask-pick']({ dataset: { k: N.ask.choice } }); render(); return true; }
    if (e.key === 'Escape') { e.preventDefault(); N.ask = null; render(); return true; }
    return true;
  }
  if (e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && k === 'e') { e.preventDefault(); ACT['nt-pc-toggle'](); render(); return true; }   // ⌃E: Chat about this page
  if (mod && !e.shiftKey && !e.altKey && k === 'l') { e.preventDefault(); newTab('l'); render(); return true; }
  if (N.menu) {
    const n = MENU.length;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) { e.preventDefault(); N.mhi = (N.mhi + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; if (inField) N.focusTo = { id, caret: e.target.selectionStart }; render(); return true; }
    if (e.key === 'Enter' && n && !e.shiftKey) { e.preventDefault(); const it = MENU[N.mhi]; if (it && !it.disabled) it.act(); render(); return true; }
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); render(); return true; }
    if (e.key === 'Tab') { N.menu = null; N.tok = null; render(); return false; }
  }
  if (!inField) { if (e.key === 'Escape' && escape()) { e.preventDefault(); render(); return true; } return false; }
  const r = blank ? [] : rowsList(); const rid = N.hi >= 0 ? r[N.hi] : null;
  if (e.key === 'Enter') {
    if (e.shiftKey) { N.tools = true; return false; }   // a new line
    e.preventDefault(); doRow(rid || primary()); render(); return true;
  }
  if (!blank && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && r.length && !N.text.includes('\n')) {
    e.preventDefault(); const lo = (sentenceOn() || !N.text.trim()) ? -1 : 0; let h = N.hi + (e.key === 'ArrowDown' ? 1 : -1);
    if (h > r.length - 1) h = lo; if (h < lo) h = r.length - 1; N.hi = h; N.focusTo = { id, caret: e.target.selectionStart }; render(); return true;
  }
  if (e.key === 'Escape') { e.preventDefault(); escape(); render(); return true; }
  if (!blank && e.key === 'Backspace' && e.target.selectionStart === 0 && e.target.selectionEnd === 0 && (N.atts.length || N.skill)) { e.preventDefault(); if (N.atts.length) N.atts.pop(); else N.skill = null; N.focusTo = { id, caret: 0 }; render(); return true; }
  return false;
});
document.addEventListener('focusin', e => {
  const el = e.target; if (!el.classList || !el.classList.contains('cmp')) return;
  const w = el.dataset.w; if (live() === w) return;
  if (live() === 'pc') leavePc();
  if (w === 'pc') { openPageChat(pcSrc()); render(); return; }
  if (w === 'nt') { S.addr = { focus: false, text: '' }; N.where = 'nt'; N.hi = defaultHi(); N.focusTo = { id: el.classList.contains('blank') ? el.id : 'cmpIn' }; render(); }
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.classList && el.classList.contains('blank')) { N.blanks[+el.id.slice(5)] = el.value; N.reopened = false; N.focusTo = { id: el.id, caret: el.selectionStart }; render(); return; }
  if (el.id !== 'cmpIn') return;
  N.text = el.value; N.reopened = false; const caret = el.selectionStart;
  if (!N.slashShow && !N.nlShow && N.text.trim() && !N.skill && !N.text.includes('/') && +(ntStored(NT_KEYS.noskill) || 0) >= 3 && !ntStored(NT_KEYS.slash)) { N.slashShow = true; ntStore(NT_KEYS.slash, '1'); }
  const m = chatHere() ? N.text.slice(0, caret).match(/(?:^|\s)([/@])([^\s/@]*)$/) : null;
  if (m) {
    const menu = m[1] === '/' ? 'skills' : 'attach';
    if (N.menu !== menu || N.mq !== m[2]) N.mhi = 0;
    N.menu = menu; N.mq = m[2]; N.tok = { start: caret - m[2].length - 1, end: caret }; N.menuAnchor = 'fld'; N.tools = true; mark(menu === 'skills' ? 'nt-slash' : 'nt-at');
  } else if (N.tok) { N.tok = null; if (N.menu === 'skills' || N.menu === 'attach') N.menu = null; }
  N.hi = defaultHi(); N.focusTo = { id: 'cmpIn', caret };
  render();
});
['keyup', 'click', 'select'].forEach(ev => document.addEventListener(ev, e => { const el = e.target; if (el && el.classList && el.classList.contains('cmp') && el.id) N.lastSel = { id: el.id, s: el.selectionStart, e: el.selectionEnd }; }));
document.addEventListener('click', e => {   // a click anywhere else closes an open menu (the guide and the onboarding are not "elsewhere")
  if (!e.target.closest || e.target.closest('#ob,#guide,[data-step]')) return;   // (the guide is redrawn before this runs, so the step button is already detached)
  const el = e.target.closest('[data-act]'); const a = el ? el.dataset.act : '';
  if (N.menu && !['nt-mpick', 'nt-menu', 'nt-setmode'].includes(a) && !e.target.closest('#cmenu')) { N.menu = null; N.tok = null; render(); }
});
/* Floating: drag the chat by its top. Nothing behind it moves. */
let ntDrag = null;
document.addEventListener('pointerdown', e => {
  const h = e.target.closest && e.target.closest('.pchat.float .pchead'); if (!h || e.target.closest('button')) return;
  const box = $('#pcBox'); const ct = $('.content').getBoundingClientRect(); const b = box.getBoundingClientRect();
  ntDrag = { dx: e.clientX - b.left, dy: e.clientY - b.top, ct, w: b.width, h: b.height }; e.preventDefault();
});
document.addEventListener('pointermove', e => {
  if (!ntDrag) return; const { ct, w, h } = ntDrag;
  const x = Math.min(Math.max(0, e.clientX - ntDrag.dx - ct.left), ct.width - w), y = Math.min(Math.max(0, e.clientY - ntDrag.dy - ct.top), Math.max(0, ct.height - h));
  const box = $('#pcBox'); if (!box) return; box.style.left = x + 'px'; box.style.top = y + 'px'; N.pc.x = Math.round(x); N.pc.y = Math.round(y);
});
document.addEventListener('pointerup', () => { ntDrag = null; });
addEventListener('scroll', e => { if (!(e.target.closest && e.target.closest('#cmenu'))) ntPlace(); }, true);

/* ---------------- After drawing: sizes, places, the ⇧Enter tip, focus ---------------- */
const FIELD_MAX = { inplace: 240, pal: 220, nt: 260, dr: 520, pc: 200, blank: 220 };
function autosize() {
  document.querySelectorAll('textarea.cmp').forEach(el => {
    const fr = el.closest('.frow'); const kind = el.classList.contains('blank') ? 'blank' : ((fr && fr.className.match(/k-(\w+)/)) || [0, 'inplace'])[1];
    el.style.height = 'auto'; const max = FIELD_MAX[kind] || 240;
    el.style.height = Math.min(el.scrollHeight, max) + 'px'; el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  });
}
/* Teach ⇧Enter once the text first wraps to a second line; three times only, then never. */
function newlineTip() {
  const el = $('#cmpIn');
  if (!el || !N.text.trim() || N.nlShow || N.slashShow || N.text.includes('\n') || ntTipCount() >= 3) return;
  const ph = el.placeholder; el.placeholder = '';
  const lines = (el.scrollHeight - 6) / parseFloat(getComputedStyle(el).lineHeight); el.placeholder = ph;
  if (lines <= 1.5) return;
  N.nlShow = true; ntStore(NT_KEYS.tip, String(ntTipCount() + 1)); mark('nt-shift');
  const f = $('#fld'); if (f) { f.insertAdjacentHTML('afterend', '<p class="nltip" id="nltip">⇧Enter for a new line</p>'); ntPlace(); }
}
function ntPlace() {
  const winEl = $('#win'); if (!winEl) return; const win = winEl.getBoundingClientRect(); const phone = innerWidth <= 720;
  const addr = $('#addr'); const a = addr && addr.getBoundingClientRect(); const g = $('#gbox');
  if (g && a) {   // grow down over what is below, and wider over the page edge when needed; the address itself keeps its one line
    const wide = typed() || !!N.menu || N.cmdFirst; const room = win.right - a.left - 12;
    let w = a.width + 2;
    if (S.layout === 'sidebar') w = Math.max(w, Math.min(wide || phone ? 640 : 300, room)); else w = Math.max(w, Math.min(560, room));
    if (phone) { g.style.left = (win.left + 8 - a.left) + 'px'; w = win.width - 16; }
    g.style.width = w + 'px'; g.style.maxHeight = (Math.min(innerHeight, win.bottom) - a.top - 12) + 'px';
  }
  const pcb = $('#pcBox.side:not(.room)');
  if (pcb && !phone) {   // "lies over": keep off the page's text column when the margin is wide enough; else cover, quietly
    const ct = $('.content').getBoundingClientRect();
    const col = [...document.querySelectorAll('#view .pg > p, #view .pg > h1, #view .pg > .kick, #view .pg > .ad, #view .proj > *, #view .ntbox, #view .drbox, #view .wk p, #view .rbody')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().right), ct.left);
    const room = ct.right - col - 16; pcb.style.width = (room >= 320 ? Math.min(420, room) : 360) + 'px';
  }
  const m = $('#cmenu');
  if (m) {   // menus: below the anchor if there is room, else above
    const an = (N.menuAnchor && document.getElementById(N.menuAnchor)) || $('#fld') || $('#addr'); if (!an) return;
    let r = an.getBoundingClientRect();
    if (r.bottom > innerHeight || r.top < 0) { an.scrollIntoView({ block: 'nearest' }); r = an.getBoundingClientRect(); }
    const W = Math.min(N.menu === 'scope' ? 340 : 380, innerWidth - 16);
    const below = innerHeight - r.bottom - 10, above = r.top - 10;
    m.style.width = W + 'px'; m.style.left = Math.min(Math.max(8, r.left), innerWidth - W - 8) + 'px';
    if (below >= 300 || below >= above) { m.style.top = (r.bottom + 4) + 'px'; m.style.bottom = 'auto'; m.style.maxHeight = Math.max(160, below - 4) + 'px'; }
    else { m.style.bottom = (innerHeight - r.top + 4) + 'px'; m.style.top = 'auto'; m.style.maxHeight = Math.max(160, above - 4) + 'px'; }
  }
}
function focusOn(id, a, b) {
  let el = document.getElementById(id); if (!el && id === 'cmpIn') el = document.getElementById('blank0'); if (!el) return;
  el.focus({ preventScroll: true }); if (el.setSelectionRange) { const s = a == null ? el.value.length : a; try { el.setSelectionRange(s, b == null ? s : b); } catch (e) { /* not a text field */ } }
}
hook('after', () => {
  autosize(); ntPlace(); autosize(); newlineTip();
  if (N.scrollConv) { const c = live() === 'pc' && $('#pcConv') ? $('#pcConv') : $('#convScroll') && live() !== 'nt' ? $('#convScroll') : $('#view'); if (c) c.scrollTop = c.scrollHeight; N.scrollConv = false; }
  if (N.focusTo) { const f = N.focusTo; N.focusTo = null; if (N.selAll) { N.selAll = false; focusOn(f.id, 0, 1e6); } else focusOn(f.id, f.caret); }
  else if (N.lastSel && document.activeElement && document.activeElement.id === N.lastSel.id) { try { document.activeElement.setSelectionRange(N.lastSel.s, N.lastSel.e); } catch (e) { /* not a text field */ } }
  const h = $('#cmenu .mi.hi'); if (h) h.scrollIntoView({ block: 'nearest' });
  ntPlace();
});

/* ---------------- Guide ---------------- */
const G_NT = 'New Tab and Chat';
const ntPrep = () => { prep('article'); S.seen.readOffer = true; if (S.answers === 'off') { S.answers = 'mac'; S.profiles[S.profile].answers = 'mac'; } syncTab(); };   // these steps show Chat on; another step may have turned it off
const ntType = (text, extra) => { focusAddr(); N.text = text; N.hi = defaultHi(); N.focusTo = { id: 'cmpIn', caret: text.length }; if (extra) extra(); };
STEPS.push(
  { id: 'nt-ask', g: G_NT, t: 'The first ⌘T asks once', s: 'Press ⌘T (⌃T here). “When I open a new tab:” shows three choices with a small picture each. One click chooses and opens it; Settings keeps the answer.', go: () => { ntPrep(); ntStore(NT_KEYS.asked, null); newTab('t'); } },
  { id: 'nt-n1', g: G_NT, t: 'N1 · A full page with the box', s: 'The default. ⌘T lands on a calm page that is just the box: chat, search or go somewhere.', go: () => { ntPrep(); setStart('n1'); newTab('t'); } },
  { id: 'nt-n2', g: G_NT, t: 'N2 · The box over the page', s: 'The page you were on stays in view, dimmed. A chat or an address opens in a new tab. Esc keeps your draft.', go: () => { ntPrep(); setStart('n2'); newTab('t'); } },
  { id: 'nt-n4', g: G_NT, t: 'N4 · A draft you can leave', s: 'A tab “New chat · Draft”, serif and quiet. Leave it and come back; the draft stays. Select text on a site: “Add to your chat”.', go: () => { ntPrep(); setStart('n4'); newTab('t'); N.text = NT_LONG_Q; N.hi = defaultHi(); N.focusTo = { id: 'cmpIn', caret: NT_LONG_Q.length }; } },
  { id: 'nt-rest', g: G_NT, t: 'The box at rest: one line', s: 'Click the address bar. The empty box is its field and “Chat, search or type an address”. Nothing else, until you type.', go: () => { ntPrep(); focusAddr(); } },
  { id: 'nt-typing', g: G_NT, t: 'Typing: the sentence and the Enter line', s: 'On top, a sentence you can change word by word: Chat · On this Mac, quick · about this page. Under it, what Enter will do. Try “every friday at 4 summarise what this space kept”.', go: () => { ntPrep(); ntType('which lighthouses still use their first lens'); } },
  { id: 'nt-slash', g: G_NT, t: '/ for Skills', s: 'Type / and pick a Skill. Your words become that Skill’s sentence with blanks. “Write freely instead” undoes it.', go: () => { ntPrep(); ntType('/', () => { N.menu = 'skills'; N.mq = ''; N.mhi = 0; N.tok = { start: 0, end: 1 }; N.menuAnchor = 'fld'; N.tools = true; }); } },
  { id: 'nt-at', g: G_NT, t: '@ for pages', s: 'Type @ to add this tab, another tab, a kept page or a file. Each becomes a chip in the box.', go: () => { ntPrep(); ntType('@', () => { N.menu = 'attach'; N.mq = ''; N.mhi = 0; N.tok = { start: 0, end: 1 }; N.menuAnchor = 'fld'; N.tools = true; }); } },
  { id: 'nt-more', g: G_NT, t: 'More…', s: 'At the end of the Enter line: Add a page, Answer as, Mode (Ask first / Full access), Speak, What it can use.', go: () => { ntPrep(); ntType('which lighthouses still use their first lens', () => { N.menu = 'more'; N.mq = ''; N.mhi = 0; N.menuAnchor = 'moreBtn'; N.focusTo = { id: 'moreBtn' }; }); } },
  { id: 'nt-cmdl', g: G_NT, t: '⌘L · the same box, with the address', s: 'Press ⌘L (⌃L here). The box opens on this tab with the page’s address filled in and selected. Type to replace it.', go: () => { ntPrep(); newTab('l'); } },
  { id: 'nt-cmdk', g: G_NT, t: '⌘K · the same box, with the commands', s: 'Press ⌘K (⌃K here). “This page” first, then “Commands”. Typing up to three words that match a command shows it as a row too.', go: () => { ntPrep(); newTab('k'); } },
  { id: 'nt-shift', g: G_NT, t: 'Enter sends; the ⇧Enter tip', s: 'Enter always sends. The first three times your text wraps to a second line, the box says “⇧Enter for a new line”, then never again.', go: () => { ntPrep(); ntStore(NT_KEYS.tip, '0'); ntType(NT_LONG_Q); } },
  { id: 'nt-pc-side', g: G_NT, t: 'Chat about this page · Side panel', s: 'Press ⌃E, or the tab card › Chat. The panel lies over the page’s right side; nothing moves. Settings › Chat can make it make room instead.', go: () => { ntPrep(); N.pc = { place: 'side', tab: 'article', x: null, y: null }; openPageChat(tabOf('article')); } },
  { id: 'nt-pc-float', g: G_NT, t: 'Chat about this page · Floating', s: 'From the panel’s own button: a small window over the page. Drag it by its top.', go: () => { ntPrep(); N.pc = { place: 'float', tab: 'article', x: null, y: null }; openPageChat(tabOf('article')); } },
  { id: 'nt-pc-tab', g: G_NT, t: 'Chat about this page · Open in a new tab', s: 'The chat becomes a tab beside its page. It still answers from that page; its button takes it back to the side.', go: () => { ntPrep(); N.pc = { place: 'side', tab: 'article', x: null, y: null }; openPageChat(tabOf('article')); pcPlace('tab'); } },
);
