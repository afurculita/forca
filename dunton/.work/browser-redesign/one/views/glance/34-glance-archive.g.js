// Astra · Glance archive. URL-only recovery, with exact-context fresh loads.
(() => {
  const ID = '34-glance-archive';
  const { esc } = DuntonKit;
  const memory = { selected: null, pendingValue: null, pendingRemove: null, returnState: 'populated', focus: null };
  const STATES = [
    ['empty', 'Empty · quiet'], ['populated', 'Populated'], ['restored', 'Restored · fresh page'],
    ['promoted-from-archive', 'Promoted from archive · fresh page'], ['retention-configured', 'Retention configured'],
    ['expired-cleared', 'Expired / cleared'], ['space-temporarily-unavailable', 'Space temporarily unavailable'],
    ['profile-deleted', 'Profile deleted · remaining records'], ['difficult', 'Long archive · selected entry'],
    ['clear-confirm', 'Clear archive · confirm'], ['remove-confirm', 'Remove entry · confirm'],
    ['retention-shorter', 'Shorter retention · remove affected links'], ['restore-failed', 'Opening failed · entry kept'],
  ].map(([id, label]) => ({ id, label }));
  const DIALOGS = new Set(['clear-confirm', 'remove-confirm', 'retention-shorter']);
  const origin = r => r.url.replace(/^https?:\/\//, '').split('/')[0];
  const identity = (ctx, r) => {
    const sp = ctx.data.spaces.find(s => s.id === r.space);
    const pr = ctx.data.profiles.find(p => p.id === sp?.profile);
    return `<span data-heft="content">${esc(sp?.name ?? '')}</span> — <span data-heft="content">${esc(pr?.name ?? '')}</span> Profile`;
  };
  // The supplied archive timestamps use the fixture clock's month and year.
  function ageDays(ctx, row) {
    const now = ctx.clock.now();
    const date = /(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d+) ([A-Za-z]{3}) · (\d{2}):(\d{2})/.exec(row.closedAt);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (!date) return 0;
    const closed = new Date(now.getFullYear(), months.indexOf(date[2]), +date[1], +date[3], +date[4]);
    return Math.max(0, (now - closed) / 86400000);
  }
  Dunton.view({
    id: ID, variant: 'g', name: 'Recently closed · one return edge', familiar: 'chrome',
    states: STATES, quietState: 'empty', taskState: 'populated',
    slot: { default: 'page', 'retention-configured': 'overlay', 'clear-confirm': 'dialog', 'remove-confirm': 'dialog', 'retention-shorter': 'dialog' },
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['glance.keep'], keys: ['Escape'],
    shared: ['astra.glance.js'],
    mount(ctx) {
      const G = window.AstraGlance;
      let state = ctx.state;
      const rows = () => {
        if (state === 'empty' || state === 'expired-cleared') return [];
        const all = G.archive(ctx);
        return state === 'profile-deleted' ? all.filter(r => r.profile !== 'studio') : all;
      };
      const selected = () => rows().find(r => r.id === memory.selected) ?? null;
      const affected = value => G.archive(ctx).filter(r => r.space === ctx.space.id && (value === 'never' || ageDays(ctx, r) >= parseInt(value, 10)));
      const go = (next, focus) => { memory.focus = focus ?? null; G.show(ctx, ID, next); };
      const focusSoon = target => queueMicrotask(() => { if (!ctx.signal.aborted) (ctx.root.querySelector(target) ?? ctx.root.querySelector('h1'))?.focus(); });
      const close = () => { if (ctx.summoned) ctx.close(); else ctx.back(); };
      const setRetention = value => {
        const doomed = new Set(affected(value).map(r => r.id));
        if (doomed.size) G.setArchive(G.archive(ctx).filter(r => !doomed.has(r.id)));
        ctx.settings.set('glance.keep', value, { scope: 'space', toast: `Keep closed Glances for ${ctx.settings.labelOf('glance.keep', value)} in ${G.where(ctx, ctx.space.id)}${doomed.size ? '. Undo changes duration only.' : ''}` });
        memory.pendingValue = null;
        draw();
      };
      const chooseRetention = value => {
        if (value === ctx.settings.get('glance.keep')) return;
        if (affected(value).length) { memory.pendingValue = value; go('retention-shorter'); }
        else setRetention(value);
      };
      const openRecord = (row, asTab) => {
        if (!row || row.suspended || !ctx.data.spaces.some(s => s.id === row.space)) return;
        memory.selected = row.id;
        G.restore(ctx, row, { asTab });
      };
      function retention() {
        const ex = ctx.settings.explain('glance.keep', { scope: 'space' });
        return `<div class="ag-archive-retention" data-setting-entry="glance.keep"><button type="button" class="dk-btn dk-quiet" data-act="retention" aria-label="How long closed Glances are kept">Keep ${esc(ex.label)} · Change</button><span>${esc(ex.source)} · ${identity(ctx, { space: ctx.space.id })}</span></div>`;
      }
      function rowActions(row) {
        if (!row) return '';
        const suspended = row.suspended || !ctx.data.spaces.some(s => s.id === row.space);
        return `<div class="ag-archive-detail" data-f6-region tabindex="-1"><p>${suspended ? 'Profile unavailable. Reopening is paused.' : `Opens a fresh page in ${identity(ctx, row)}.`}</p><div class="ag-archive-actions">${suspended ? '' : '<button type="button" class="dk-btn dk-quiet" data-act="promote">Open as tab · fresh page</button><button type="button" class="dk-btn dk-primary" data-act="restore">Reopen Glance</button>'}<button type="button" class="dk-btn dk-quiet" data-act="remove">Remove entry</button></div></div>`;
      }
      function archivePage() {
        const entries = rows();
        let lastGroup = '';
        const list = entries.map((row, index) => {
          const group = /^\d\d:/.test(row.closedAt) ? 'Today' : row.closedAt.split(' · ')[0];
          const head = group !== lastGroup ? `<p class="ag-archive-day">${esc(group)}</p>` : '';
          lastGroup = group;
          return `${head}<button type="button" role="option" aria-selected="${row.id === memory.selected}" aria-label="${esc(row.title)}" tabindex="${row.id === memory.selected || (!memory.selected && index === 0) ? 0 : -1}" class="ag-archive-row" data-row="${esc(row.id)}"><span data-heft="content">${esc(row.title)}</span><span class="ag-archive-url">${esc(origin(row))}</span><span class="ag-archive-meta">${identity(ctx, row)} · <span data-heft="content">${esc(row.closedAt)}</span>${row.suspended ? ' · Reopening paused' : ''}</span></button>`;
        }).join('');
        ctx.root.innerHTML = `<section class="ag-archive" data-f6-region><header class="ag-archive-head"><h1 tabindex="-1">Recently closed Glances</h1></header>${retention()}${state === 'restore-failed' ? '<p class="ag-archive-message" role="status">The page could not open. Its link is still here.</p>' : ''}${entries.length ? `<div class="ag-archive-list" role="listbox" aria-label="Recently closed Glances">${list}</div>${rowActions(selected())}` : '<div class="ag-archive-empty"><h2>No closed Glances.</h2><p>Closed Window Glances appear here.<br>Links only, on this device.</p></div>'}<div class="ag-archive-actions ag-archive-toolbar">${entries.length ? '<button type="button" class="dk-btn dk-quiet" data-act="clear">Clear archive</button>' : ''}<button type="button" class="dk-btn dk-quiet" data-act="close">Close</button></div></section>`;
      }
      function retentionPage() {
        const ex = ctx.settings.explain('glance.keep', { scope: 'space' });
        const choices = ctx.settings.values('glance.keep');
        ctx.root.innerHTML = `<section class="ag-archive-pick dk-on-page" data-f6-region><h1 tabindex="-1">Keep closed Glances</h1><p>${identity(ctx, { space: ctx.space.id })}</p><div data-setting="glance.keep"><div class="ag-archive-radios" role="radiogroup" aria-label="How long closed Glances are kept"><p class="ag-archive-source">${esc(ex.label)} · ${esc(ex.source)}</p>${choices.map(o => `<button type="button" role="radio" aria-checked="${o.value === ex.value}" tabindex="${o.value === ex.value ? 0 : -1}" aria-label="How long closed Glances are kept: ${esc(o.label)}" data-value="${esc(o.value)}">${esc(o.label)}</button>`).join('')}</div></div><button type="button" class="dk-btn dk-quiet" data-act="done">Done</button></section>`;
      }
      function dialog() {
        let title, body, action;
        if (state === 'clear-confirm') {
          title = `Clear ${G.archive(ctx).length} closed Glances?`;
          const profiles = [...new Set(G.archive(ctx).map(r => r.profile))].map(id => ctx.data.profiles.find(p => p.id === id)?.name).filter(Boolean);
          body = `<p>From ${profiles.map(p => `<span data-heft="content">${esc(p)}</span>`).join(', ')} on this device. These links cannot be recovered.</p>`;
          action = '<button type="button" class="dk-btn dk-destructive" data-act="confirm-clear">Clear archive</button>';
        } else if (state === 'remove-confirm') {
          const row = G.archive(ctx).find(r => r.id === memory.pendingRemove) ?? G.archive(ctx)[0];
          title = 'Remove this closed Glance?';
          body = row ? `<p data-heft="content">${esc(row.title)}</p><p>This link cannot be recovered from the archive.</p>` : '<p>This entry has already been removed.</p>';
          action = row ? '<button type="button" class="dk-btn dk-destructive" data-act="confirm-remove">Remove entry</button>' : '';
        } else {
          const value = memory.pendingValue ?? 'never';
          title = `Remove ${affected(value).length} older links now?`;
          body = `<p>Keep ${esc(ctx.settings.labelOf('glance.keep', value))} in ${identity(ctx, { space: ctx.space.id })}. Removed links cannot be recovered. Undo changes duration only.</p>`;
          action = '<button type="button" class="dk-btn dk-destructive" data-act="confirm-retention">Change and remove</button>';
        }
        ctx.root.innerHTML = `<section class="ag-archive-confirm"><h1 tabindex="-1">${title}</h1>${body}<div class="ag-archive-actions"><button type="button" class="dk-btn" data-act="cancel">Cancel</button>${action}</div></section>`;
      }
      function freshPage() {
        const row = G.archive(ctx).find(r => r.id === memory.selected && !r.suspended) ?? G.archive(ctx).find(r => !r.suspended) ?? ctx.data.glances.closed.find(r => !r.suspended);
        ctx.root.innerHTML = '<section class="ag-archive-fresh"><div class="ag-archive-fresh-note"><p>Reopened from Glance archive. Fresh page; previous form and position were not saved.</p><button type="button" class="dk-btn dk-quiet" data-act="done">Back to archive</button></div></section>';
        if (row) ctx.root.firstElementChild.append(ctx.contentRegion('web-page', { site: row.site, title: row.title, url: row.url }));
      }
      function draw() {
        if (DIALOGS.has(state)) dialog();
        else if (state === 'retention-configured') retentionPage();
        else if (state === 'restored' || state === 'promoted-from-archive') freshPage();
        else archivePage();
      }
      ctx.settings.on('glance.keep', () => {
        const key = document.activeElement?.dataset?.value;
        draw();
        if (key) focusSoon(`[data-value="${key}"]`);
      });
      ctx.root.addEventListener('click', e => {
        const rowButton = e.target.closest('[data-row]');
        if (rowButton) { memory.selected = rowButton.dataset.row; draw(); focusSoon(`[data-row="${memory.selected}"]`); return; }
        const choice = e.target.closest('[data-value]');
        if (choice) { chooseRetention(choice.dataset.value); focusSoon(`[data-value="${choice.dataset.value}"]`); return; }
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (!act) return;
        if (act === 'close') close();
        if (act === 'retention') { memory.returnState = state; go('retention-configured', '[role="radio"][aria-checked="true"]'); }
        if (act === 'done') go(memory.returnState === 'empty' ? 'empty' : 'populated', '[data-act="retention"]');
        if (act === 'restore') openRecord(selected(), false);
        if (act === 'promote') openRecord(selected(), true);
        if (act === 'clear') { memory.returnState = state; go('clear-confirm'); }
        if (act === 'remove') { memory.pendingRemove = selected()?.id; memory.returnState = state; go('remove-confirm'); }
        if (act === 'cancel') go(state === 'retention-shorter' ? 'retention-configured' : memory.returnState, state === 'retention-shorter' ? '[role="radio"][aria-checked="true"]' : 'h1');
        if (act === 'confirm-clear') { G.setArchive([]); memory.selected = null; ctx.announce('Archive cleared.'); go('expired-cleared', 'h1'); }
        if (act === 'confirm-remove') {
          const doomed = memory.pendingRemove ?? G.archive(ctx)[0]?.id;
          G.setArchive(G.archive(ctx).filter(r => r.id !== doomed)); memory.selected = null;
          ctx.announce('Entry removed.'); go('populated', '[data-row]');
        }
        if (act === 'confirm-retention') { setRetention(memory.pendingValue ?? 'never'); go('retention-configured', '[role="radio"][aria-checked="true"]'); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('keydown', e => {
        if (DIALOGS.has(state) && e.key === 'Tab') {
          const buttons = [...ctx.root.querySelectorAll('button')];
          const first = buttons[0], last = buttons.at(-1);
          if ((e.shiftKey && (document.activeElement === first || document.activeElement.tagName === 'H1')) || (!e.shiftKey && document.activeElement === last)) {
            e.preventDefault(); (e.shiftKey ? last : first)?.focus();
          }
          return;
        }
        const options = [...ctx.root.querySelectorAll('[role="option"]')];
        const current = e.target.closest('[role="option"]');
        if (current) {
          let index = options.indexOf(current);
          if (e.key === 'ArrowDown') index = Math.min(options.length - 1, index + 1);
          else if (e.key === 'ArrowUp') index = Math.max(0, index - 1);
          else if (e.key === 'Home') index = 0;
          else if (e.key === 'End') index = options.length - 1;
          else if (e.key === 'Enter') { e.preventDefault(); memory.selected = current.dataset.row; draw(); focusSoon('.ag-archive-detail button'); return; }
          else return;
          e.preventDefault(); memory.selected = options[index].dataset.row; draw(); focusSoon(`[data-row="${memory.selected}"]`);
        }
        const radio = e.target.closest('[role="radio"]');
        if (radio && ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
          const values = ctx.settings.values('glance.keep');
          const old = values.findIndex(o => o.value === radio.dataset.value);
          const step = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : -1;
          const next = e.key === 'Home' ? 0 : e.key === 'End' ? values.length - 1 : (old + step + values.length) % values.length;
          e.preventDefault(); chooseRetention(values[next].value); focusSoon(`[data-value="${values[next].value}"]`);
        }
      }, { signal: ctx.signal });
      return {
        setState(next) {
          state = next;
          if (next === 'space-temporarily-unavailable') memory.selected = G.archive(ctx).find(r => r.suspended)?.id ?? null;
          if (next === 'difficult' && !memory.selected) memory.selected = G.archive(ctx).find(r => !r.suspended)?.id ?? null;
          if (next === 'profile-deleted') {
            // The identity owner's deletion preflight has already confirmed this checkpoint.
            G.setArchive(G.archive(ctx).filter(r => r.profile !== 'studio'));
            memory.selected = null;
          }
          draw();
          const target = memory.focus; memory.focus = null;
          if (target) focusSoon(target);
          else focusSoon(next === 'retention-configured' ? '[role="radio"][aria-checked="true"]' : 'h1');
        },
        update() { const key = document.activeElement?.dataset?.value; draw(); if (key) focusSoon(`[data-value="${key}"]`); },
        onKey(combo) {
          if (combo !== 'Escape') return false;
          if (DIALOGS.has(state)) go(state === 'retention-shorter' ? 'retention-configured' : memory.returnState, 'h1');
          else if (state === 'retention-configured') go(memory.returnState, '[data-act="retention"]');
          else if (memory.selected) { const prior = memory.selected; memory.selected = null; draw(); focusSoon(`[data-row="${prior}"]`); }
          else close();
          return true;
        },
      };
    },
  });
})();
