// 07 Command box · F Command line (Opus), ported to the one prototype.
// Round 1: 07-command/f-command-line.html. Shared matcher and cards: views/_shared/opus.command.js.
// Kept: a shell-style prompt word names the lane (web › · find › · decide › · ask ›) and one plain sentence says
// exactly what ↵ will do, both on the edge nearest the caret; results are ordered best-nearest-the-caret; a write prints
// a receipt out of the address like a till; Ask names the tab the answer lands in before anything is sent.
// Not yet: round 1 moved the address into a line along the bottom edge (with space, Profile, Project and Runtime state).
// The frame owns the address, so this waits on core/REQUESTS.md R-07d-1. The drop-down already follows the address: when
// it sits in the lower half of the window, results rise toward it and the prompt line sits at the bottom.
// Port changes: § 4 for 07 (flat rows, keys on the focused row only, Tab never swallowed: Tab reaches "Search <Project>",
// ⌘K goes straight there); Runtime state goes to the frame through ctx.shell.status.
(() => {
  const { esc, kbd } = DuntonKit;
  const O = OpusCommand;
  const ZONE = { go: 'chrome', find: 'tray', change: 'review', ask: 'status', receipt: 'receipt' };

  Dunton.view({
    id: '07-command', variant: 'f', name: 'Command line', familiar: 'new',
    slot: 'overlay', states: O.STATES, quietState: 'rest', taskState: 'find',
    settings: ['search.engine'],
    keys: ['Escape'],
    mount(ctx) {
      const rises = () => { const r = ctx.shell.address.rect(); return !!r && r.top > ctx.windowSize.height / 2; };
      // The prompt word and the one sentence that says what ↵ does.
      function prompt(x) {
        const m = c.m, r = x.rows[m.sel];
        const word = x.problem === 'noproject' ? 'find' : x.lane === 'go' ? 'web' : x.lane === 'change' ? ({ decision: 'decide', note: 'note', memory: 'remember' }[x.change?.kind] ?? 'note') : x.lane;
        let s;
        if (x.problem === 'noproject') s = `${kbd('↵')} nothing yet: this space has no Project.`;
        else if (x.problem === 'down') s = r ? `${kbd('↵')} still opens <b>${esc(r.label)}</b>. The Project waits for the Runtime.` : 'Pages and web searches still work.';
        else if (x.lane === 'change' && x.change) s = x.change.kind === 'memory' ? `${kbd('↵')} sends 1 Memory proposal to Review.` : `${kbd('↵')} saves 1 ${x.change.kind} to this Project, rev 41 → 42. Nothing leaves this Mac.`;
        else if (x.lane === 'ask' && x.ask) { const d = O.dests(ctx, x.ask)[Math.min(m.dest, O.dests(ctx, x.ask).length - 1)]; s = `${kbd('↵')} sends your question and ${x.ask.sources.length - m.off.size} sources. The answer lands in ${esc(d.lands)}.`; }
        else if (x.found && !x.found.length) s = `${kbd('⇧↵')} searches the web. Nothing was sent.`;
        else if (!r) s = x.lane === 'go' ? 'Type an address or a search.' : 'Type to find in this Project.';
        else if (r.kind === 'proposal') s = `${kbd('↵')} opens the proposal in Review. ${kbd('⌥A')} ${kbd('⌥R')} ${kbd('⌥D')} act on it here.`;
        else if (r.kind === 'tab') s = `${kbd('↵')} ${r.spaceId ? 'switches to that space’s Window. Its Profile does not change.' : 'switches to that tab.'}`;
        else if (r.kind === 'url') s = `${kbd('↵')} opens it here, as ${esc(DuntonKit.short(ctx.profile))}.`;
        else if (r.kind === 'search') s = `${kbd('↵')} searches the web in a new tab.`;
        else if (r.kind === 'setting') s = `${kbd('↵')} opens that setting.`;
        else s = `${kbd('↵')} opens it. Nothing is written.`;
        return `<p class="of-prompt" data-zone="${ZONE[x.problem ? 'go' : x.lane] ?? 'chrome'}"><span class="of-word">${esc(word)} ›</span><span class="of-says">${s}</span></p>`;
      }
      const c = O.controller(ctx, {
        reverse: rises,
        draw(x) {
          const m = c.m, p = ctx.project, up = rises();
          ctx.root.innerHTML = '';
          if (!m.open) return;
          if (x.lane === 'receipt') { ctx.root.innerHTML = `<div class="of-till${up ? ' of-up' : ''}">${O.receiptHTML(ctx, m.saved)}</div>`; return place(); }
          let parts = [];
          if (x.problem === 'noproject') parts = [O.noProjectHTML(ctx)];
          else if (x.problem === 'down') parts = [O.downHTML(ctx, x.body), x.web.rows.length ? O.groupHTML('Still works', x.web.rows, 0, m.sel) : ''];
          else if (x.lane === 'change' && x.change) parts = [O.changeHTML(ctx, x.change, { off: m.off })];
          else if (x.lane === 'ask' && x.ask) parts = [O.askHTML(ctx, x.ask, { dest: m.dest, off: m.off })];
          else if (x.lane === 'find' && x.found && !x.found.length) parts = [O.noneHTML(ctx, x.body)];
          else {
            parts = [x.rows.length ? O.groupHTML(x.lane === 'find' ? (x.found ? `In <span data-heft="content">${esc(p.name)}</span>, on this Mac` : 'Waiting for you, and recent') : '', x.rows, 0, m.sel) : ''];
            if (x.lane === 'go' && p && m.q.trim()) parts.push(`<p class="of-proj"><button type="button" class="dk-btn dk-quiet" data-act="project">Search <span data-heft="content">${esc(p.name)}</span></button><span class="oc-hint" data-text="meta">${kbd('Tab')}${kbd('↵')}</span></p>`);
          }
          if (x.lane === 'go') parts.push(O.engineFoot(ctx)); // Find reads only the Project, so it names no web engine
          const inner = [prompt(x), ...parts];
          ctx.root.innerHTML = `<div class="of-panel${up ? ' of-up' : ''}" role="region" aria-label="Command line">${(up ? inner.reverse() : inner).join('')}</div>`;
          place();
        },
        key(e) {
          if (e.key !== 'Tab' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return false;
          const b = ctx.root.querySelector('[data-act="project"]');
          if (!c.m.open || !b) return false;
          e.preventDefault(); b.focus(); return true;
        },
      });
      ctx.root.addEventListener('keydown', e => {
        if (e.key === 'Tab' && e.shiftKey && e.target.matches('[data-act="project"]')) { e.preventDefault(); ctx.shell.address.input()?.focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); c.close(); }
        else if (e.key === 'Enter' && e.target.matches('[data-act="project"]')) { e.preventDefault(); c.toProject('find'); const i = ctx.shell.address.input(); i?.focus(); i?.setSelectionRange(i.value.length, i.value.length); }
      }, { signal: ctx.signal });
      function place() {
        const box = ctx.root.querySelector('.of-panel, .of-till'), r = ctx.shell.address.rect();
        if (!box || !r) return;
        const till = box.classList.contains('of-till');
        const width = till ? 340 : Math.min(Math.max(r.width + 2, 600), ctx.windowSize.width - r.left - 12);
        const left = till ? Math.max(12, Math.min(r.left + r.width - width, ctx.windowSize.width - width - 12)) : r.left - 1;
        const s = { left: `${left}px`, width: `${width}px` };
        if (rises()) Object.assign(s, { top: 'auto', bottom: `${ctx.windowSize.height - r.top + 4}px`, maxHeight: `${r.top - 16}px` });
        else Object.assign(s, { bottom: 'auto', top: `${r.bottom + 4}px`, maxHeight: `${ctx.windowSize.height - r.bottom - 16}px` });
        Object.assign(box.style, s);
      }
      ctx.shell.address.on('focusin', () => { if (!c.m.open) c.openWith('', 'web'); });

      return {
        setState(s) { O.setState(ctx, c, s); },
        update: () => c.draw(),
        onKey(k) { if (k === 'Escape' && c.m.open) { c.close(); return true; } return false; },
        unmount() { c.setDown(false); ctx.shell.address.restoreText(); },
      };
    },
  });
})();
