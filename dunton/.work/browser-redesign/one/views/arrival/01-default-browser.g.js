// Arrival · Astra g. One addressed offer; the core owns the operating-system sheet.
(() => {
  const { esc } = DuntonKit;
  const ID = '01-default-browser';
  const ASK = 'arrival-g-default-browser';
  // One offer per prototype session; deliberate Settings remains available after dismissal.
  let consumed = false;
  const STATES = [
    { id: 'not-yet-offered', label: 'Quiet · not yet offered' },
    { id: 'offered', label: 'First link from another app · offered' },
    { id: 'pending', label: 'Setting · OS confirmation pending' },
    { id: 'set', label: 'Set · confirmed by the system' },
    { id: 'declined', label: 'Declined · no recurring offer' },
    { id: 'settings', label: 'Default browser · deliberately opened' },
    { id: 'reverted', label: 'Reverted · confirmed by the system' },
    { id: 'unavailable', label: 'Unavailable · organization policy' },
    { id: 'unsupported', label: 'Unavailable · system unsupported' },
    { id: 'refused', label: 'System refused the change' },
    { id: 'dismissed', label: 'System dialog dismissed · nothing changed' },
    { id: 'restore', label: 'Change back · choose in System Settings' },
    { id: 'stale-default', label: 'Difficult · previous browser unavailable' },
  ];
  const PAGE = new Set(['settings', 'reverted', 'unavailable', 'unsupported', 'refused', 'dismissed', 'restore', 'stale-default']);
  const button = (act, label, primary = false, extra = '') => `<button type="button" class="dk-btn ${primary ? 'dk-primary' : 'dk-quiet'}" data-act="${act}" ${extra}>${label}</button>`;

  Dunton.view({
    id: ID, variant: 'g', name: 'One addressed change', familiar: 'safari',
    states: STATES, quietState: 'not-yet-offered', taskState: 'offered',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    slot: { default: 'band', pending: 'dialog', ...Object.fromEntries([...PAGE].map(s => [s, 'page'])) },
    settings: ['browser.default'], keys: ['Escape'],
    mount(ctx) {
      let initialized = null;
      const previous = () => ctx.data.defaultBrowser.current;
      const go = state => ctx.go(ID, { variant: 'g', state });
      const done = () => {
        ctx.shell.asks.release(ASK);
        if (ctx.summoned) ctx.close();
        else { go('not-yet-offered'); ctx.shell.address.focus(); }
      };
      const source = () => ctx.settings.explain('browser.default', { scope: 'browser' }).source;
      const actions = body => `<div class="adg-actions">${body}</div>`;
      const currentName = () => ctx.settings.labelOf('browser.default', ctx.settings.get('browser.default'));
      // The words Settings › Where links open uses, so a Glance has one name ("a preview window" here was a second one).
      const linksAs = () => ctx.settings.labelOf('links.external', ctx.settings.get('links.external')).replace(/^A /, 'a ');
      const linksIn = () => ctx.settings.labelOf('links.externalSpace', ctx.settings.get('links.externalSpace'));
      function draw() {
        const state = ctx.state;
        if (state === 'not-yet-offered' || state === 'declined' || (state === 'offered' && (consumed || ctx.settings.get('browser.default') === 'dunton' || (ctx.ask && ctx.ask !== ASK)))) {
          ctx.root.replaceChildren();
          return;
        }
        let heading = '', copy = '', controls = '';
        if (state === 'offered') {
          heading = 'Dunton isn’t your default browser.';
          controls = actions(button('decline', 'Not now') + button('make', 'Make Dunton the default', true, 'data-setting="browser.default" aria-label="Make Dunton my default browser"'));
        } else if (state === 'pending') {
          heading = 'Default browser';
          copy = 'Choose in the system dialog.';
        } else if (state === 'settings') {
          heading = 'Default browser';
          copy = `${esc(currentName())} is your default browser. Links use saved choices; otherwise they open as ${esc(linksAs())} in <span data-heft="content">${esc(linksIn())}</span>.`;
          controls = actions(ctx.settings.get('browser.default') === 'dunton'
            ? button('restore', `Change back to ${esc(previous())}`) + button('done', 'Done')
            : button('make', 'Make Dunton the default', true, 'data-setting="browser.default" aria-label="Make Dunton my default browser"') + button('routes', 'Where links open') + button('done', 'Done'));
        } else if (state === 'set' && ctx.settings.get('browser.default') === 'dunton') {
          heading = 'Dunton is your default browser.';
          controls = actions(button('restore', `Change back to ${esc(previous())}`) + button('done', 'Done'));
        } else if (state === 'set' || state === 'reverted') {
          heading = `${esc(previous())} is your default browser again.`;
          copy = state === 'reverted' ? 'Your saved link choices are kept for when Dunton is the default.' : '';
          controls = actions(button('done', 'Done'));
        } else if (state === 'unavailable') {
          heading = 'Your organization controls the default browser.';
          copy = `${esc(previous())} remains your default browser.`;
          controls = actions(button('done', 'Done'));
        } else if (state === 'unsupported') {
          heading = 'Changing the default browser is unavailable on this system.';
          controls = actions(button('done', 'Done'));
        } else if (state === 'refused') {
          heading = 'The system did not change your default browser.';
          copy = `${esc(previous())} is still the default.`;
          controls = actions(button('done', 'Done'));
        } else if (state === 'dismissed') {
          heading = `${esc(previous())} is still your default browser. Nothing changed.`;
          controls = actions(button('done', 'Done'));
        } else if (state === 'restore') {
          heading = `Change back to ${esc(previous())}`;
          copy = `Choose ${esc(previous())} as your default browser in System Settings. Dunton remains the default until the system confirms a change.`;
          controls = actions(button('done', 'Done'));
        } else if (state === 'stale-default') {
          heading = `${esc(previous())} is no longer available.`;
          copy = 'Choose a browser in System Settings. Your saved link choices stay in Dunton.';
          controls = actions(button('done', 'Done'));
        }
        const size = PAGE.has(state) ? 'adg-page' : state === 'pending' ? 'adg-dialog' : 'adg-band';
        ctx.root.innerHTML = `<section class="adg ${size}" aria-label="Default browser" data-f6-region data-setting-row="browser.default">
          <h1 tabindex="-1">${heading}</h1>${copy ? `<p>${copy}</p>` : ''}
          ${['settings', 'pending'].includes(state) && source() ? `<p class="adg-source">${esc(source())}</p>` : ''}${controls}</section>`;
        if (state === 'pending') ctx.root.querySelector('.adg').append(ctx.contentRegion('system-sheet', { sheet: 'default-browser' }));
      }
      ctx.root.addEventListener('click', event => {
        const system = event.target.closest('[data-system-choice]');
        if (system && ctx.state === 'pending') {
          if (system.dataset.systemChoice === 'dunton') {
            // The fixture's system response is the receipt; invoking the sheet alone never writes the setting.
            ctx.settings.set('browser.default', 'dunton', { scope: 'browser', toast: 'Dunton is your default browser' });
            ctx.announce('Dunton is your default browser. Your saved link choices are unchanged.');
            go('set');
          } else { ctx.announce(`${previous()} is still your default browser. Nothing changed.`); go('dismissed'); }
          ctx.root.querySelector('h1')?.focus();
          return;
        }
        const act = event.target.closest('[data-act]')?.dataset.act;
        if (act === 'make') { ctx.shell.asks.release(ASK); go(ctx.data.defaultBrowser.managed ? 'unavailable' : 'pending'); ctx.root.querySelector('[data-system-choice="keep"]')?.focus(); }
        else if (act === 'decline') { consumed = true; ctx.shell.asks.release(ASK); go('declined'); ctx.shell.address.focus(); ctx.announce('Default browser offer dismissed.'); }
        else if (act === 'routes') { ctx.shell.asks.release(ASK); ctx.go('24-route-rules', {}); }
        else if (act === 'restore') go('restore');
        else if (act === 'done') done();
      }, { signal: ctx.signal });
      ctx.settings.on('browser.default', draw);
      return {
        setState(state) {
          if (initialized !== state) {
            initialized = state;
            if (state === 'declined') consumed = true;
            if (state === 'offered' && !consumed) ctx.shell.asks.claim(ASK);
            else ctx.shell.asks.release(ASK);
            // Review checkpoints represent receipts already returned by the OS fixture.
            if (state === 'set') ctx.settings.set('browser.default', 'dunton', { scope: 'browser', silent: true });
            if (state === 'reverted') ctx.settings.set('browser.default', 'current', { scope: 'browser', silent: true });
          }
          draw();
          if (PAGE.has(state) || state === 'pending' || state === 'set') requestAnimationFrame(() => {
            if (ctx.signal.aborted || ctx.state !== state) return;
            (state === 'pending' ? ctx.root.querySelector('[data-system-choice="keep"]') : ctx.root.querySelector('h1'))?.focus();
          });
        },
        update: draw,
        onKey(combo) {
          if (combo !== 'Escape' || !ctx.root.contains(document.activeElement)) return false;
          if (ctx.state === 'offered') { consumed = true; ctx.shell.asks.release(ASK); go('declined'); ctx.shell.address.focus(); ctx.announce('Default browser offer dismissed.'); return true; }
          if (ctx.state === 'pending') { go('dismissed'); ctx.announce(`${previous()} is still your default browser. Nothing changed.`); return true; }
          return false;
        },
        unmount() { ctx.shell.asks.release(ASK); },
      };
    },
  });
})();
