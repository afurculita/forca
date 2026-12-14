// Astra · open the row where the question arose. Browser-owned interaction model.
(() => {
  const { esc } = DuntonKit;
  const states = [
    ['rest', 'Ordinary page'], ['navigation', 'Navigation'], ['loading', 'Loading'],
    ['redirect', 'Redirect completed'], ['back-forward', 'History traversal'],
    ['pop-up', 'Blocked pop-up'], ['pop-up-route', 'Pop-up destination review'],
    ['popup-settings', 'Pop-up settings'], ['download', 'Download started'],
    ['download-complete', 'Download complete'], ['permission', 'Microphone request'],
    ['site-controls', 'Site controls'], ['history', 'History entry'],
    ['network-error', 'Offline'], ['dns-error', 'Address not found'],
    ['certificate-error', 'Certificate error'], ['crashed', 'Crashed tab'],
    ['session-restore', 'Session restored'], ['restore-missing', 'Profile unavailable'],
    ['runtime-down', 'Runtime unavailable'], ['difficult', 'Many tabs and active access'],
  ].map(([id, label]) => ({ id, label, ...(id === 'difficult' ? { tabSet: 'month3' } : {}) }));
  const button = (act, label, extra = '') => `<button type="button" class="dk-btn dk-quiet" data-act="${act}" ${extra}>${label}</button>`;
  const quiet = new Set(['rest', 'navigation', 'loading', 'redirect', 'back-forward', 'runtime-down', 'difficult']);
  Dunton.view({
    id: '04-browsing', variant: 'g', name: 'The affected row', familiar: 'chrome',
    states, quietState: 'rest', taskState: 'site-controls',
    slot: { default: 'overlay', 'pop-up-route': 'dialog', 'network-error': 'page',
      'dns-error': 'page', 'certificate-error': 'page', crashed: 'page', 'restore-missing': 'page', 'session-restore': 'band' },
    settings: ['site.blocking', 'site.permissions', 'site.popups'], keys: ['Escape'],
    mount(ctx) {
      const m = { state: null, open: null, certificate: false, permission: null };
      const current = () => ctx.shell.tabs.list().find(t => t.id === ctx.shell.tabs.activeId() && t.url) ?? ctx.shell.tabs.list().find(t => !t.view && t.url);
      const host = () => (current()?.url || '').replace(/^https?:\/\//, '').split('/')[0];
      const scope = () => `<span data-heft="content">${esc(host())}</span> · <span data-heft="content">${esc(ctx.profile.name)}</span> Profile`;
      const close = () => ctx.close();
      const goto = state => ctx.go('04-browsing', { variant: 'g', state });
      const explanation = id => ctx.settings.explain(id, { site: host() });
      function setting(id, label) {
        const ex = explanation(id);
        return `<section class="bg-setting" data-setting-entry="${id}">
          ${button(`edit:${id}`, `${label}: ${esc(ex.label)}`, `aria-expanded="${m.open === id}"`)}
          <span class="bg-source">${esc(ex.source)}</span>
          ${m.open === id ? `<div class="bg-options" role="group" aria-label="${label}" data-choice-set>
            ${ctx.settings.values(id).map((v, i) => `<button type="button" class="dk-btn dk-quiet" data-option="${i}" data-setting="${id}" aria-label="${esc(label)}: ${esc(v.label)}" aria-pressed="${ex.value === v.value}">${esc(label)}: ${esc(v.label)}</button>`).join('')}
          </div>` : ''}</section>`;
      }
      function place() {
        const box = ctx.root.querySelector('.bg-popup'); if (!box) return;
        const a = ctx.shell.address.rect(), p = ctx.shell.page.rect();
        const width = Math.min(360, p.width - 24);
        box.style.width = `${width}px`;
        box.style.left = `${Math.max(p.x + 12, Math.min(a?.x ?? p.x + 12, p.x + p.width - width - 12))}px`;
        box.style.top = `${p.y + 8}px`;
        box.style.maxHeight = `${Math.max(100, p.height - 24)}px`;
      }
      function draw() {
        const active = ctx.root.contains(document.activeElement) ? document.activeElement : null;
        const focus = active?.getAttribute('data-act'), option = active?.dataset.option, settingId = active?.dataset.setting;
        const s = m.state;
        if (quiet.has(s)) { ctx.root.replaceChildren(); return; }
        let html = '', kind = 'popup';
        if (s === 'site-controls' || s === 'popup-settings') {
          html = `<header><h1 tabindex="-1">${scope()}</h1>${button('close', 'Close')}</header>`;
          html += s === 'popup-settings' ? setting('site.popups', 'Pop-ups on this site') :
            setting('site.blocking', 'Blocking on this site') + setting('site.permissions', 'Microphone for this site');
        } else if (s === 'permission') {
          html = `<h1 tabindex="-1">${scope()}</h1><p>This site wants to use your microphone.</p>
            <div class="bg-actions">${button('block', 'Block')}${button('allow', 'Allow')}</div>`;
        } else if (s === 'pop-up') {
          html = `<header><h1 tabindex="-1">Pop-up blocked</h1>${button('close', 'Keep blocked')}</header>
            <p>${scope()}</p><div class="bg-actions">${button('review-popup', 'Review pop-up')}${button('popup-options', 'Pop-ups on this site')}</div>`;
        } else if (s === 'pop-up-route') {
          kind = 'dialog';
          const general = ctx.data.spaces.find(sp => sp.profile === ctx.profile.id && !sp.project);
          html = `<h1 tabindex="-1">Review pop-up</h1><p>${scope()}</p>
            <p>Destination address is unavailable. The pop-up stays blocked.</p>
            ${general ? `<p>Profile-only pop-ups open in <span data-heft="content">${esc(general.name)}</span> · <span data-heft="content">${esc(ctx.profile.name)}</span> Profile after their address is known.</p>` : ''}
            ${button('close', 'Cancel')}`;
        } else if (s === 'download' || s === 'download-complete') {
          const file = ctx.data.downloads.find(d => ctx.data.history?.some(h => h.title === d.name)) ?? ctx.data.downloads[0];
          html = `<header><h1 tabindex="-1">Downloads · <span data-heft="content">${esc(ctx.profile.name)}</span> Profile</h1>${button('close', 'Close')}</header>
            <p>Destination: ${esc(ctx.settings.explain('downloads.folder').label)}</p>
            ${file ? `<p data-heft="content">${esc(file.name)}</p><p>${s === 'download' ? 'Downloading' : 'Complete'} · <span data-heft="content">${esc(file.size)}</span></p>` : ''}
            <div class="bg-actions">${s === 'download' ? button('cancel-download', 'Cancel download') : button('open-file', 'Open file') + button('show-file', 'Show in folder')}${button('downloads', 'Open downloads')}</div>`;
        } else if (s === 'history') {
          html = `<h1 tabindex="-1">History · <span data-heft="content">${esc(ctx.profile.name)}</span> Profile</h1><p>Only this Profile’s history.</p>${button('history', 'Search history')}${button('close', 'Close')}`;
        } else if (s === 'session-restore') {
          kind = 'band';
          html = `<span>Tabs return to their original spaces and Profiles.</span>${button('restore', 'Review restore')}${button('close', 'Dismiss')}`;
        } else {
          kind = 'page';
          const copy = {
            'network-error': ['You’re offline', 'Check your connection, then try again.', 'Try again'],
            'dns-error': ['We couldn’t find this site', 'Check the address, then try again.', 'Try again'],
            'certificate-error': ['Your connection isn’t private', 'The site’s certificate has expired.', 'Go back'],
            crashed: ['This tab stopped working', 'Reload it in the same space and Profile.', 'Reload tab'],
            'restore-missing': ['This Profile is unavailable', 'Its tabs haven’t moved to another Profile.', 'Try again'],
          }[s];
          html = `<h1 tabindex="-1">${copy[0]}</h1><p>${copy[1]}</p><p>${scope()}</p>
            <div class="bg-actions">${button(s === 'certificate-error' ? 'back' : 'retry', copy[2])}
            ${s === 'certificate-error' ? button('details', 'Certificate details', `aria-expanded="${m.certificate}"`) : ''}</div>
            ${m.certificate && s === 'certificate-error' ? '<p>The connection could not be verified. Check the date on your device or contact the site owner.</p>' : ''}`;
        }
        ctx.root.innerHTML = `<section class="bg-${kind}">${html}</section>`;
        place();
        if (focus) [...ctx.root.querySelectorAll('[data-act]')].find(el => el.dataset.act === focus)?.focus({ preventScroll: true });
        else if (option !== undefined) ctx.root.querySelector(`[data-setting="${settingId}"][data-option="${option}"]`)?.focus({ preventScroll: true });
      }
      ctx.shell.address.onMove(place);
      ctx.root.addEventListener('click', event => {
        const option = event.target.closest('[data-option]');
        if (option) {
          const id = option.dataset.setting, choice = ctx.settings.values(id)[Number(option.dataset.option)];
          ctx.settings.set(id, choice.value, { site: host(), scope: 'site', toast: `${choice.label} · ${host()} · ${ctx.profile.name} Profile` });
          return;
        }
        const el = event.target.closest('[data-act]'); if (!el) return;
        const act = el.dataset.act;
        if (act.startsWith('edit:')) { const id = act.slice(5); m.open = m.open === id ? null : id; draw(); return; }
        if (act === 'close') return close();
        if (act === 'details') { m.certificate = !m.certificate; draw(); return; }
        if (act === 'block' || act === 'allow') {
          m.permission = act; // one prompt, one origin and Profile; no persistent preference invented.
          ctx.toast(`Microphone ${act === 'allow' ? 'allowed for this visit' : 'blocked'} · ${host()} · ${ctx.profile.name} Profile`);
          return close();
        }
        if (act === 'review-popup') return goto('pop-up-route');
        if (act === 'popup-options') return goto('popup-settings');
        if (act === 'cancel-download') { ctx.toast('Download cancelled.'); close(); return; }
        if (act === 'open-file' || act === 'show-file') { ctx.toast(act === 'open-file' ? 'File selected for opening.' : 'File selected in Downloads.'); return; }
        if (act === 'downloads') return ctx.go('61-downloads', { variant: 'g', state: 'complete' });
        if (act === 'history') return ctx.go('60-history', { variant: 'g' });
        if (act === 'restore') return ctx.go('14-restore', {});
        if (act === 'back') return ctx.back();
        if (act === 'retry') {
          if (m.state === 'restore-missing') return ctx.toast('This Profile is still unavailable. Its tabs stay where they were.');
          return goto('rest');
        }
      }, { signal: ctx.signal });
      for (const id of ['site.blocking', 'site.permissions', 'site.popups']) ctx.settings.on(id, draw);
      return {
        setState(id) {
          if (m.state === id) return;
          m.state = id; m.open = id === 'popup-settings' ? 'site.popups' : null; m.certificate = false;
          ctx.shell.status({ leaseShown: id === 'difficult' && ctx.ai.on('runs'), runtimeProblem: null });
          draw();
          if (id === 'permission') ctx.root.querySelector('[data-act="block"]')?.focus();
          else if (id === 'pop-up-route') ctx.root.querySelector('[data-act="close"]')?.focus();
          else ctx.root.querySelector('h1')?.focus({ preventScroll: true });
        },
        update() { draw(); },
        onKey(key) {
          if (key !== 'Escape') return false;
          if (m.open && m.state !== 'popup-settings') { const old = m.open; m.open = null; draw(); ctx.root.querySelector(`[data-act="edit:${old}"]`)?.focus(); return true; }
          if (m.state === 'loading') { goto('rest'); return true; }
          if (!quiet.has(m.state)) { close(); return true; }
          return false;
        },
      };
    },
  });
  Dunton.frameHook({ view: '04-browsing', variant: 'g', hook: 'menu', menu: 'site',
    items: () => [{ label: 'Pop-ups on this site', act: 'popups' }],
    onPick: (_item, info) => info.go('04-browsing', { variant: 'g', state: 'popup-settings' }) });
})();
