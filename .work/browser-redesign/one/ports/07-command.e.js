// 07 Command box · E Four lanes (Opus), ported to the one prototype.
// Round 1: 07-command/e-four-lanes.html. Shared matcher and cards: views/_shared/opus.command.js.
// The idea kept: on the Project route, Go, Find, Change and Ask sit side by side under the address, each saying what
// your one line of text would do there; the focused lane is wide and acts on ↵. You choose by looking, not by learning
// a grammar (a typed verb only moves the focus). While you type an address the Project lanes stay closed: nothing in
// the Project is read until ⌃2–⌃4, a click, ⌘K or a typed verb opens them.
// Port changes: the frame's address is the input (round 1 had its own field in the sheet); lanes are columns under text
// headings, not boxes, and an unfocused lane is one line (synthesis §4 for 07, applied to E too); lane keys are ⌃1–⌃4
// (⌘1–⌘4 switch tabs, REVIEW.md); Tab is never swallowed; with Answers off the Ask lane does not exist.
// Heft: Find is amber only at 960 px wide, where the 780 px sheet that four lanes need covers a third of the window.
(() => {
  const { esc, kbd } = DuntonKit;
  const O = OpusCommand;
  const NAMES = { go: 'Go', find: 'Find', change: 'Change', ask: 'Ask' };
  const DOES = { go: 'opens a page, a search or a tab', find: 'reads this Project, on this Mac', change: 'writes one record after you check it', ask: 'hands chosen sources to a Thread' };
  const STARTS = [['decide: ', 'decision', 'record a decision'], ['note: ', 'note', 'keep a note'], ['remember: ', 'memory', 'propose a Memory']]
    .map(([template, kind, label]) => ({ kind, label: `${template.trim()} ${label}`, action: 'Start', template }));

  Dunton.view({
    id: '07-command', variant: 'e', name: 'Four lanes', familiar: 'new',
    slot: 'overlay', states: O.STATES, quietState: 'rest', taskState: 'find',
    settings: ['search.engine'],
    keys: ['Escape', 'Control+1', 'Control+2', 'Control+3', 'Control+4'],
    mount(ctx) {
      const lanes = () => ['go', 'find', 'change', ...(ctx.ai.on('threads') ? ['ask'] : [])];
      const askStarts = () => O.emptyRows(ctx).filter(r => r.kind === 'thread');
      function focusLane(id) {
        if (!c.m.open || !lanes().includes(id)) return;
        c.m.saved = null;
        if (id === 'go') { c.m.lane = 'go'; c.m.sel = 0; return c.draw(); }
        c.toProject(id);
      }
      // One line per unfocused lane: what your text would do there.
      function summary(id, x) {
        if (id === 'go') { const r = x.web.rows[0]; return r ? `${esc(r.action)} · <span${r.content ? ' data-heft="content"' : ''}>${esc(r.label)}</span>` : 'Type an address or a search'; }
        if (id === 'find') return x.found ? (x.found.length ? `${x.found.length} in this Project` : 'Nothing in this Project') : `${x.findRows.length} waiting or recent`;
        if (id === 'change') return x.change ? `Would save “${esc(x.change.title)}” as a ${O.KINDS.find(k => k.id === x.change.kind).label.toLowerCase()}` : 'Start with decide:, note: or remember:';
        return x.ask ? `Would send your question and ${x.ask.sources.length - c.m.off.size} sources to a Thread` : 'Start with ask';
      }
      function body(id, x) {
        const m = c.m;
        if (id === 'go') return `${x.web.rows.length ? O.groupHTML('', x.web.rows, 0, m.sel) : '<p class="oe-sum">Type an address or a search</p>'}${O.engineFoot(ctx)}`;
        if (id === 'find') return x.found && !x.found.length ? O.noneHTML(ctx, x.body) : O.groupHTML(x.found ? '' : 'Waiting for you, and recent', x.findRows, 0, m.sel);
        if (id === 'change') return x.lane === 'receipt' ? O.receiptHTML(ctx, m.saved) : x.change ? O.changeHTML(ctx, x.change, { off: m.off, short: true }) : O.groupHTML('', STARTS, 0, m.sel);
        return x.ask ? O.askHTML(ctx, x.ask, { dest: m.dest, off: m.off }) : O.groupHTML('', askStarts(), 0, m.sel);
      }
      const col = (id, focus, x, grow) => `<div class="oe-col" data-lane="${id}" style="flex-grow:${grow}">${id === focus ? `<p class="oe-does" data-text="meta">${NAMES[id]} ${DOES[id]}</p>${body(id, x)}` : `<p class="oe-sum">${summary(id, x)}</p>`}</div>`;

      const c = O.controller(ctx, {
        draw(x) {
          const m = c.m, p = ctx.project;
          if (!m.open) { ctx.root.innerHTML = ''; return; }
          const focus = x.problem ? 'go' : x.lane === 'receipt' ? 'change' : x.lane;
          let html = `<p class="oc-head" data-text="meta">${p ? `<span data-heft="content">${esc(p.name)}</span> · ${m.route === 'project' ? 'nothing leaves this Mac while you type · ⌃1–⌃4 switch lanes' : 'the Project lanes are closed'}` : `<span data-heft="content">${esc(ctx.space?.name ?? '')}</span> · no Project`}</p>`;
          if (m.route === 'web' && !x.problem && !m.saved) {
            html += body('go', x);
            if (p) html += `<p class="oe-door"><span>Find, Change${ctx.ai.on('threads') ? ' and Ask' : ''} stay closed while you type an address.</span><button type="button" class="dk-btn dk-quiet" data-act="project">Open them ${kbd('⌃2')}</button></p>`;
          } else if (x.problem) { // Go still works; the Project lanes share one message
            html += `<div class="oe-cols">${col('go', 'go', x, 1)}<div class="oe-col" style="flex-grow:1.4">${x.problem === 'down' ? O.downHTML(ctx, x.body) : O.noProjectHTML(ctx)}</div></div>`;
          } else {
            const ids = lanes(), grow = id => (id === focus ? 3 : 1);
            html += `<div class="oe-heads" role="tablist" aria-label="Lanes">${ids.map((id, i) => `<button type="button" role="tab" aria-selected="${id === focus}" data-lane="${id}" style="flex-grow:${grow(id)}" aria-keyshortcuts="Control+${i + 1}" title="${NAMES[id]} ${DOES[id]} (⌃${i + 1})">${NAMES[id]}</button>`).join('')}</div>`;
            html += `<div class="oe-cols">${ids.map(id => col(id, focus, x, grow(id))).join('')}</div>`;
          }
          ctx.root.innerHTML = `<div class="oe-sheet" role="region" aria-label="Command lanes">${html}</div>`;
          place();
        },
        key(e) {
          const n = /^Digit([1-4])$/.exec(e.code);
          if (e.ctrlKey && !e.metaKey && !e.altKey && n) { e.preventDefault(); focusLane(lanes()[+n[1] - 1]); return true; }
          return false;
        },
      });
      // ↑↓ and ↵ belong to the focused lane: its starters while nothing is typed, its card once there is a draft.
      const model = c.model;
      c.model = () => {
        const x = model();
        if (x.problem) x.rows = x.web.rows;
        else if (x.lane === 'change' && !x.change) x.rows = STARTS;
        else if (x.lane === 'ask' && !x.ask) x.rows = askStarts();
        return x;
      };
      ctx.root.addEventListener('click', e => {
        const lane = e.target.closest('[data-lane]');
        if (!lane || e.target.closest('[role=option], input, button:not([role=tab])')) return;
        e.stopPropagation(); focusLane(lane.dataset.lane);
      }, { signal: ctx.signal, capture: true });
      ctx.root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); c.close(); } }, { signal: ctx.signal });
      function place() {
        const box = ctx.root.querySelector('.oe-sheet'), r = ctx.shell.address.rect(), pg = ctx.shell.page.rect();
        if (!box || !r) return;
        const width = Math.min(Math.max(r.width + 2, c.m.route === 'web' ? 560 : 780), ctx.windowSize.width - 24);
        const left = Math.max(12, Math.min(r.left - 1, ctx.windowSize.width - width - 12));
        Object.assign(box.style, { left: `${left}px`, top: `${r.bottom + 4}px`, width: `${width}px`, maxHeight: `${Math.min(pg.y + pg.height, ctx.windowSize.height) - r.bottom - 16}px` });
      }
      ctx.shell.address.on('focusin', () => { if (!c.m.open) c.openWith('', 'web'); });

      return {
        setState(s) { O.setState(ctx, c, s); },
        update: () => c.draw(),
        onKey(k) {
          if (k === 'Escape' && c.m.open) { c.close(); return true; }
          const n = /^Control\+([1-4])$/.exec(k);
          if (n && c.m.open) { focusLane(lanes()[+n[1] - 1]); return true; }
          return false;
        },
        unmount() { c.setDown(false); ctx.shell.address.restoreText(); },
      };
    },
  });
})();
