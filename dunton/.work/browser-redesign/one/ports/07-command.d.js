// 07 Command box · D Address bar, grown in place (Opus), ported to the one prototype. Reference port for wave 1.
// Round 1: 07-command/d-address-bar.html. Shared matcher and cards: views/_shared/opus.command.js.
// Synthesis §4 applied: group names as text headings (no boxed lanes, nothing boxed inside the drop-down); ≤ 5 rows
// per group; keys on the focused row only; the scope said once; Tab is never swallowed: "Search <Project>" is a
// focusable action that Tab reaches, with a "Tab ↵" hint the first three times (⌘K still goes straight there);
// with Answers off the Ask lane does not exist. Typing an address never reads the Project.
// Opus fidelity pass (wave 1): restored from round 1 the open View in another space named with its space and Profile,
// the proposal's before/after reviewed in place, the Change preview (what it writes, the revision, what it settles,
// its source, what stays open), the receipt, the Ask handoff (destination, what leaves the Mac, the budget), both
// verdicts with the Runtime down (web rows still work) and the No Project state.
// UX build 6 (S1.3): the box hangs under the address field (ctx.shell.place from 'address'); with the field empty it lists
// a few browser places, never the open tabs the tab list already shows. UX build 2 (P5, founder D2): the same box for a
// typed address, ⌘K and a bang (the bang is its first row: OpusCommand.firstRow). With AI on it ends with two fixed
// rows, "Ask about this page" and "Start a Run: “…”"; Dunton pages open by name ("Chats", "Knowledge"). At "Just a
// browser" it is the plain address box: no Project route.
// UX build 8 (B8-4, surface 3): as you type, "Ask this space: “…”" is the first row, the web rows follow, then a "For this
// space" group (Summarise what this space kept · your earlier question · Start a Run). The first time the Ask row shows, one
// line explains it ("New: you can ask a question here…" · Got it); after Got it, never again.
(() => {
  const { esc, kbd } = DuntonKit;
  const O = OpusCommand;
  let hintsShown = 0; // the "Tab ↵" hint shows in the first three drop-downs that offer the Project
  let askIntroSeen = false; // the one-line "New: you can ask a question here" shows until Got it (state first-ask shows it)
  const INTRO = `<p class="od-new" data-ai-feature="threads" role="note"><span><b>New:</b> you can ask a question here. The answer uses only what this space kept, with its sources.</span><button type="button" class="dk-btn dk-quiet" data-act="got-it">Got it</button></p>`;

  Dunton.view({
    id: '07-command', variant: 'd', name: 'Address bar, grown in place', familiar: 'chrome',
    slot: 'overlay', states: [...O.STATES, { id: 'first-ask', label: 'Typing a question · the first time', needsAI: 'answers' }], quietState: 'rest', taskState: 'find',
    settings: ['search.engine'],
    keys: ['Escape'],
    mount(ctx) {
      let hintOpen = false; // counted once per open drop-down
      const c = O.controller(ctx, {
        front: true,
        draw(x) {
          const m = c.m, p = ctx.project;
          if (!m.open) { ctx.root.innerHTML = ''; hintOpen = false; return; }
          let body = '';
          const scope = what => `<p class="oc-head" data-text="meta">${what} · only in <span data-heft="content">${esc(p?.name ?? '')}</span></p>`;
          if (x.lane === 'receipt') body = O.receiptHTML(ctx, m.saved);
          else if (x.problem === 'noproject') body = O.noProjectHTML(ctx);
          else if (x.problem === 'down') body = `${O.downHTML(ctx, x.body)}${x.web.rows.length ? O.groupHTML('Still works', x.web.rows, 0, m.sel) : ''}`;
          else if (x.lane === 'change' && x.change) body = `${scope('Change')}${O.changeHTML(ctx, x.change, { off: m.off })}`;
          else if (x.lane === 'ask' && x.ask) body = O.askHTML(ctx, x.ask, { dest: m.dest, off: m.off });
          else if (x.lane === 'find') {
            body = scope('Find');
            if (x.found && !x.found.length) body += O.noneHTML(ctx, x.body);
            else body += O.groupHTML(x.found ? '' : 'Waiting for you, and recent', x.found ? x.findRows.map(r => ({ ...r, tag: '' })) : x.findRows, 0, m.sel); // the scope line names the Project; found rows carry no kind words (fix round)
            if (x.extra.length) body += O.groupHTML('', x.extra, x.findRows.length, m.sel);
          } else {
            // The "For this space" rows (row.group) sit under their own heading, after the Ask row and the web rows.
            const first = x.rows.filter(r => !r.group), space = x.rows.filter(r => r.group);
            if (first.some(r => r.kind === 'ai-ask') && !askIntroSeen) body += INTRO;
            body += first.length ? O.groupHTML('', first, 0, m.sel) : '';
            if (space.length) body += O.groupHTML('For this space', space, first.length, m.sel);
            if (p && m.q.trim()) {
              const hint = hintsShown < 3 || hintOpen;
              if (hint && !hintOpen) { hintOpen = true; hintsShown++; }
              body += `<p class="od-proj"><button type="button" class="dk-btn dk-quiet" data-act="project">Search <span data-heft="content">${esc(p.name)}</span></button>${hint ? `<span class="oc-hint" data-text="meta">${kbd('Tab')}${kbd('↵')}</span>` : ''}</p>`;
            }
          }
          if (x.lane === 'go') body += O.engineFoot(ctx); // Find reads only the Project, so it names no web engine
          ctx.root.innerHTML = `<div class="od-drop" role="region" aria-label="Address suggestions">${body}</div>`;
          place();
          ctx.root.querySelector('.oc-row[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
        },
        // Tab moves on to "Search <Project>" (the next control); Shift+Tab from it comes back. Nothing is trapped.
        key(e) {
          if (e.key !== 'Tab' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return false;
          const b = ctx.root.querySelector('[data-act="project"]');
          if (!c.m.open || !b) return false;
          e.preventDefault(); b.focus(); return true;
        },
      });
      ctx.root.addEventListener('click', e => { if (e.target.closest('[data-act="got-it"]')) { askIntroSeen = true; c.draw(); ctx.shell.address.focus(); } }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (e.key === 'Tab' && e.shiftKey && e.target.matches('[data-act="project"]')) { e.preventDefault(); ctx.shell.address.input()?.focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); c.close(); }
        else if (e.key === 'Enter' && e.target.matches('[data-act="project"]')) { e.preventDefault(); c.toProject('find'); const i = ctx.shell.address.input(); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
      }, { signal: ctx.signal });
      // ux6 S1.3 (fable-afternoon 3): the list sits under the field you type in, never mid-page. In the Sidebar it hangs
      // from the sidebar's address field and reaches over the page; elsewhere it is the address bar's own width. The frame
      // keeps it placed (core/API.md § 5b); only its height is ours.
      function place() {
        const box = ctx.root.querySelector('.od-drop'); if (!box) return;
        ctx.shell.place(box, { from: 'address', width: 560 });
        const a = ctx.shell.address.rect();
        box.style.maxHeight = `${Math.max(240, ctx.windowSize.height - (a ? a.y + a.height : 48) - 24)}px`;
      }
      ctx.shell.address.on('focusin', () => { if (!c.m.open) c.openWith('', 'web'); });

      return {
        // ⌘K over an open address drop-down (the person was typing an address) keeps the address route and puts focus
        // back in the address, so the next keys type there (fix round 2: focus was left on the page, typing was lost).
        setState(s) {
          if (s === 'first-ask') { askIntroSeen = false; if (!ctx.project) ctx.shell.spaces.activate('studio-halden'); c.openWith('why do stepped lenses weigh less', 'web'); ctx.shell.address.setText(c.m.q); return; }
          if (s !== 'rest') askIntroSeen = true; // the named states show the box as it is after the first time; from rest, typing shows the line once
          const typing = s === 'empty' && !ctx.summoned && c.m.open && c.m.route === 'web';
          O.setState(ctx, c, s);
          if (typing) { c.m.route = 'web'; c.draw(); ctx.shell.address.focus(); }
        },
        update: () => c.draw(),
        onKey(k) { if (k === 'Escape' && c.m.open) { c.close(); return true; } return false; },
        unmount() { c.setDown(false); ctx.shell.address.restoreText(); },
      };
    },
  });
})();
