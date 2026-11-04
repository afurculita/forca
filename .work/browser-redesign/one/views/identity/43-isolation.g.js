/* 43 / g — One Profile's browser data. Lifecycle results are prototype state, never host security claims. */
(() => {
  const E = v => DuntonKit.esc(String(v ?? ''));
  const C = v => `<span data-heft="content">${E(v)}</span>`;
  const B = (act, label, primary = false) => `<button type="button" class="${primary ? 'dk-btn dk-primary' : 'dk-link'}" data-act="${act}">${E(label)}</button>`;
  const STATES = [
    ['scoped', 'One Profile · quiet'], ['same-profile', 'Spaces sharing this Profile'], ['storage', 'Storage usage'],
    ['cookies', 'Cookies and website data'], ['cache', 'Temporary page files'], ['background', 'Website background tasks'],
    ['clear-review', 'Clear one type · review'], ['cleared', 'One type cleared'], ['clear-failed', 'Clearing failed'],
    ['permissions', 'Site permissions'], ['permission-denied', 'Microphone blocked'], ['permission-managed', 'Managed microphone restriction'],
    ['extensions', 'Profile extensions'], ['extensions-empty', 'No extensions'], ['history', 'Profile history'],
    ['history-empty', 'No history'], ['downloads', 'Profile downloads'], ['downloads-empty', 'No downloads'],
    ['saved-windows', 'Session restore'], ['restore-empty', 'No saved windows'], ['restored', 'Windows reopened'],
    ['private', 'Private windows · future'], ['guest', 'Guest · future'], ['sign-ins', 'Sign-ins in this Profile'],
    ['sign-in', 'One Sign-in'], ['signout-review', 'Sign out one Sign-in'], ['signout-done', 'Sign-in signed out'],
    ['signin-delete-review', 'Delete one Sign-in'], ['signin-deleted', 'Sign-in deleted'],
    ['actions', 'Profile actions'], ['rename', 'Rename Profile'], ['protection', 'Protection · future'],
    ['protection-review', 'Review protection'], ['protected', 'Protection choices'], ['relock', 'Re-lock on space switch'],
    ['locked', 'Locked Profile'], ['unlock-failed', 'Authentication unavailable'], ['hidden', 'Hidden and locked · neutral entry'],
    ['hidden-auth', 'Hidden spaces · authenticate first'], ['disconnect-review', 'Disconnect temporarily'],
    ['unavailable', 'Exact Profile unavailable'], ['recovered', 'Exact Profile returned'],
    ['delete-preflight', 'Profile deletion preflight'], ['delete-expanded', 'Deletion · named inventory'],
    ['deleted', 'Profile deleted'], ['delete-failed', 'Deletion failed'],
  ].map(([id, label]) => ({ id, label }));

  Dunton.view({
    id: '43-isolation', variant: 'g', name: 'One Profile', familiar: 'chrome', slot: 'page',
    states: STATES, quietState: 'scoped', taskState: 'permissions', layouts: ['strip', 'vtabs', 'onerow', 'sidebar'],
    shared: ['astra.identity.js', 'astra.identity.css'], settings: ['site.permissions', 'protect.relockOnSwitch'], keys: ['Escape'],
    mount(ctx) {
      const A = window.AstraIdentity;
      const m = { state: 'scoped', history: [], expanded: false, clearType: 'cookies', cleared: new Set(),
        signinId: null, deletedSignIns: new Set(), signedOut: new Set(), protection: 'off', draftProtection: 'locked',
        name: '', names: new Map(), error: '', restored: new Set(), seededDenied: false };
      const profile = () => m.state === 'permission-managed' ? A.profile(ctx, 'halden') : A.scope(ctx);
      const pname = () => m.names.get(profile().id) || profile().name;
      const scope = () => `${pname()} Profile`;
      const sameScope = () => profile().id === ctx.profile.id;
      const spaces = () => A.spaces(ctx, profile().id);
      const general = () => spaces().find(s => !s.project);
      const signins = () => (ctx.data.signInsByProfile[profile().id] ?? []).filter(s => !m.deletedSignIns.has(s.id));
      const signin = () => signins().find(s => s.id === m.signinId) ?? signins().find(s => !s.default) ?? signins()[0];
      const typeLabel = () => ({ cookies: 'Cookies and website data', cache: 'Temporary page files', background: 'Website background tasks' }[m.clearType]);
      const scopedAction = (act, label) => sameScope() ? B(act, label) : general() ? B('open-scope', `Open ${A.spaceLabel(ctx, general())} to ${label.toLowerCase()}`) : '';
      const title = text => `<h1 tabindex="-1">${E(text)}</h1>`;
      const back = (label = 'Back to browser data') => B('back', label);
      const namedSpace = s => `${C(s.name)} — ${C(pname())} Profile`;
      const spaceList = () => `<ul class="ag-list" data-choice-set>${spaces().map(s => `<li><button type="button" class="ag-choice" data-space="${E(s.id)}">Open ${namedSpace(s)}</button></li>`).join('')}</ul>`;
      const scopedTitle = suffix => title(`${scope()} · ${suffix}`);
      function show(state, remember = true) {
        if (remember) m.history.push({ state: m.state, act: document.activeElement?.dataset?.act, scroll: ctx.root.querySelector('.ag-sheet')?.scrollTop ?? 0 });
        m.state = state; m.error = ''; draw(); ctx.root.querySelector('h1')?.focus();
      }
      function goBack() {
        const last = m.history.pop();
        if (!last) { if (m.state === 'scoped') return ctx.back(); return show('scoped', false); }
        m.state = last.state; draw();
        ([...ctx.root.querySelectorAll('[data-act]')].find(b => b.dataset.act === last.act) ?? ctx.root.querySelector('h1'))?.focus();
        ctx.root.querySelector('.ag-sheet').scrollTop = last.scroll;
      }
      const permission = () => {
        if (!sameScope()) return `<p>Site permissions belong to ${E(scope())}. Open its window to change them.</p>${general() ? B('open-scope', `Open ${A.spaceLabel(ctx, general())} to edit permissions`) : ''}`;
        const ex = ctx.settings.explain('site.permissions', { site: 'figma.com' });
        return `<fieldset role="radiogroup" aria-label="Microphone for this site" data-setting="site.permissions" aria-describedby="ag43-permission-source"><legend>Microphone for this site</legend>
          ${ctx.settings.values('site.permissions').map(o => `<div class="ag-radio"><input id="ag43-mic-${E(o.value)}" type="radio" name="ag43-microphone" value="${E(o.value)}" data-setting="site.permissions" ${o.value === ex.value ? 'checked' : ''} aria-label="${E(o.label)} — let it use the microphone"><label for="ag43-mic-${E(o.value)}">${E(o.label)}</label></div>`).join('')}
          <p id="ag43-permission-source" class="ag-muted">${E(ex.text)} · Saved for figma.com in ${E(scope())}.</p></fieldset>`;
      };
      const relock = () => {
        if (!sameScope()) return `<p>Open this Profile’s window to change when it locks.</p>${general() ? B('open-scope', `Open ${A.spaceLabel(ctx, general())} to edit protection`) : ''}`;
        const ex = ctx.settings.explain('protect.relockOnSwitch');
        return `<div data-setting="protect.relockOnSwitch"><button type="button" class="ag-choice" role="switch" aria-checked="${ex.value}" data-act="relock-switch" data-setting="protect.relockOnSwitch" aria-describedby="ag43-lock-source">Ask again when I switch spaces</button><p id="ag43-lock-source" class="ag-muted">${E(ex.text)} · ${E(scope())}</p></div>`;
      };
      function draw() {
        const state = m.state, p = profile();
        let html;
        if (state === 'delete-preflight' || state === 'delete-expanded') html = A.deletion(ctx, { profile: p, expanded: m.expanded || state === 'delete-expanded' });
        else if (state === 'deleted') html = `${title('Profile deleted')}<p>Projects, saved Resources and downloaded files kept.</p>${B('profiles', 'Back to Profiles')}`;
        else if (state === 'delete-failed') html = `${scopedTitle('Could not delete')}<p>Profile could not be deleted. Nothing was removed.</p><div class="ag-actions">${B('delete', 'Try again')}${back('Cancel')}</div>`;
        else if (state === 'hidden' || state === 'hidden-auth') html = `${title('Profiles')}${B('profiles', 'Back to Profiles')}<div class="ag-actions">${B('hidden-auth', 'Hidden spaces')}</div>${state === 'hidden-auth' ? '<p>Authentication is unavailable. Nothing was disclosed.</p>' : ''}`;
        else if (state === 'locked' || state === 'unlock-failed') html = `${scopedTitle('Locked')}${B('unlock', `Unlock ${scope()}`, true)}${state === 'unlock-failed' ? '<p>Authentication is unavailable. This Profile stays locked.</p>' : ''}`;
        else if (state === 'same-profile') html = `${title(`Spaces using ${scope()}`)}${back()}<p>These share logins, passwords, history, extensions, permissions, downloads and all other Profile data.</p>${spaceList()}`;
        else if (state === 'storage') html = `${scopedTitle(`Storage${ctx.data.profileStats[p.id] ? ` · ${ctx.data.profileStats[p.id].storage}` : ''}`)}${back()}<ul class="ag-list" data-choice-set><li>${B('cookies', 'Cookies and website data')}</li><li>${B('cache', 'Temporary page files')}</li><li>${B('background', 'Website background tasks')}</li></ul>`;
        else if (['cookies', 'cache', 'background'].includes(state)) html = `${scopedTitle(typeLabel())}${back('Back to storage')}<p>${m.cleared.has(`${p.id}|${m.clearType}`) ? 'Cleared. Sites may need to load this data again.' : ({ cookies: 'Keeps you signed in and remembers what websites store on this device.', cache: 'Temporary page files help pages load faster.', background: 'Lets websites work in the background and keep pages available offline.' }[m.clearType])}</p>${B('clear-review', `Clear ${typeLabel().toLowerCase()}`)}`;
        else if (state === 'clear-review') html = `${title(`Clear ${typeLabel().toLowerCase()} for ${scope()}?`)}${back('Cancel')}<p>${m.clearType === 'cookies' ? 'This signs you out across these spaces:' : 'This removes the selected data across these spaces:'}</p><p>${spaces().map(namedSpace).join('; ')}.</p><p>Saved passwords and Project Resources stay.</p><div class="ag-actions">${B('clear-commit', `Clear ${pname()}’s ${typeLabel().toLowerCase()}`)}</div>`;
        else if (state === 'cleared') html = `${scopedTitle(typeLabel())}<p>Cleared. ${m.clearType === 'cookies' ? 'Sites may ask you to sign in.' : 'Websites may need to load this data again.'}</p>${B('storage', 'Back to storage')}`;
        else if (state === 'clear-failed') html = `${scopedTitle(typeLabel())}<p>Could not finish clearing. Some data may remain.</p><div class="ag-actions">${B('storage', 'Check storage')}${B('clear-review', 'Try again')}</div>`;
        else if (state === 'permissions' || state === 'permission-denied') html = `${title(`figma.com · ${scope()}`)}${back()}${permission()}`;
        else if (state === 'permission-managed') html = `${title(`figma.com · ${scope()}`)}${back()}<p>Microphone for this site</p><p>Blocked by Halden Bank.</p>${B('policy', 'View organization policy')}`;
        else if (state === 'extensions' || state === 'extensions-empty') {
          const entries = state === 'extensions-empty' ? [] : ctx.data.extensions.filter(x => x.profile === p.id);
          html = `${scopedTitle('Extensions')}${back()}<p>Every space using ${E(scope())} uses these extensions.</p>${entries.length ? `<ul class="ag-list">${entries.map(x => `<li>${C(x.name)}${x.off ? ` · ${E(x.off)}` : ''}</li>`).join('')}</ul>` : `<p>No extensions installed in ${E(scope())}.</p>`}${scopedAction('extensions-manage', entries.length ? 'Manage extensions' : 'Find extensions')}`;
        } else if (state === 'history' || state === 'history-empty') {
          const ids = new Set(spaces().map(s => s.id));
          const rows = state === 'history-empty' ? [] : ctx.data.history.filter(h => ids.has(h.space)).slice(0, 6);
          html = `${scopedTitle('History')}${back()}${rows.length ? `<ul class="ag-list">${rows.map(h => `<li><button type="button" class="ag-choice" data-history="${E(h.id)}">${C(h.title)}</button><div class="ag-muted">${E(h.day)} ${E(h.at)} · ${E(A.spaceLabel(ctx, spaces().find(s => s.id === h.space)))}</div></li>`).join('')}</ul>${scopedAction('all-history', 'Open Profile history')}` : `<p>No history in ${E(scope())}.</p>`}`;
        } else if (state === 'downloads' || state === 'downloads-empty') {
          const rows = state === 'downloads-empty' ? [] : ctx.data.downloads.filter(d => d.profile === p.id);
          html = `${scopedTitle('Downloads')}${back()}${rows.length ? `<ul class="ag-list">${rows.map(d => `<li>${C(d.name)} · ${E(d.size)}</li>`).join('')}</ul>` : state === 'downloads-empty' ? `<p>No downloads recorded in ${E(scope())}.</p>` : `<p>Download records for ${E(scope())} are unavailable.</p>`}${sameScope() ? B('all-downloads', 'Open Profile downloads') : ''}`;
        } else if (['saved-windows', 'restore-empty', 'restored'].includes(state)) {
          const windows = state === 'restore-empty' ? [] : ctx.data.lastSession.windows.filter(w => spaces().some(s => s.id === w.space));
          html = `${scopedTitle('Saved windows')}${back()}${state === 'restored' ? '<p>Saved windows reopened in their original spaces. Sites may ask you to sign in.</p>' : windows.length ? `<ul class="ag-inventory">${windows.map(w => `<li>${namedSpace(spaces().find(s => s.id === w.space))} · 1 window, ${w.views} tabs</li>`).join('')}</ul><p>Only this Profile’s windows reopen. No sign-ins are replayed.</p>${B('restore', `Restore ${windows.length} ${scope()} windows`, true)}` : '<p>No saved windows to reopen.</p>'}`;
        } else if (state === 'private') html = `${scopedTitle('Private windows')}${back()}<p>All ${E(pname())} Private windows share one private session. Closing the last one removes that session.</p><p>Private windows never appear in history, suggestions, Library or resume. Leftover private data is removed at next start.</p><p>Downloads, clipboard copies, printouts and records held by sites can remain. Protected Profiles stop their Private windows on every re-lock.</p>`;
        else if (state === 'guest') html = `${title('Guest')}${back()}<p>No Profile. Session removed when this Guest session ends.</p><p>Guest browsing never appears in history, suggestions, Library or resume. Leftover guest data is removed at next start.</p><p>Downloads, clipboard copies, printouts and records held by sites can remain.</p>`;
        else if (state === 'sign-ins') html = `${scopedTitle('Sign-ins')}${back()}<p>Separate cookies and website data. Passwords, history and bookmarks stay shared with this Profile.</p><ul class="ag-list" data-choice-set>${signins().map(s => `<li><button type="button" class="ag-choice" data-signin="${E(s.id)}">${C(s.name)}${s.default ? ' · Default' : ''}</button></li>`).join('')}</ul>${scopedAction('create-signin', 'Create a Sign-in')}`;
        else if (['sign-in', 'signout-review', 'signin-delete-review', 'signout-done', 'signin-deleted'].includes(state)) {
          const si = signin(), n = si?.name ?? 'Sign-in';
          if (state === 'signin-deleted') html = `${scopedTitle('Sign-ins')}<p>Sign-in deleted. Default and other Sign-ins stay.</p>${B('sign-ins', 'Back to Sign-ins')}`;
          else if (state === 'signout-done') html = `${title(`${n} — ${scope()}`)}<p>Website sessions cleared. Default and other Sign-ins stay.</p>${B('sign-ins', 'Back to Sign-ins')}`;
          else if (state === 'signout-review' || state === 'signin-delete-review') html = `${title(`${state === 'signout-review' ? 'Sign out' : 'Delete'} ${n} — ${scope()}?`)}${back('Cancel')}<p>Clears this Sign-in’s website sessions. Default and other Sign-ins stay.</p><p>Sites: ${(si?.sites ?? []).map(site => C(ctx.data.sites[site]?.name ?? site)).join(', ')}.</p><p>Pages using this Sign-in will need to sign in again.</p><div class="ag-actions">${B(state === 'signout-review' ? 'signout-commit' : 'signin-delete-commit', `${state === 'signout-review' ? 'Sign out' : 'Delete'} ${n}`)}</div>`;
          else html = `${title(`${n} — ${scope()}`)}${back('Back to Sign-ins')}<p>Separate cookies and website data only.</p><p>History, bookmarks, passwords, extensions, permissions, downloads, network identity and fingerprint stay shared.</p>${si?.default ? '<p>This is the Profile’s default Sign-in. Clear its website data in Storage.</p>' : `<div class="ag-actions">${B('signout-review', 'Sign out everywhere (this Sign-in)')}${B('signin-delete-review', 'Review Sign-in deletion')}</div>`}`;
        } else if (state === 'actions') html = `${scopedTitle('Profile actions')}${back()}<ul class="ag-list"><li>${B('rename', 'Rename Profile')}</li><li>${B('disconnect', 'Temporarily disconnect')}</li><li>${B('delete', 'Review deletion')}</li></ul>`;
        else if (state === 'rename') html = `${title(`Rename ${scope()}`)}${back('Cancel')}<label class="ag-field">Profile name<input data-field="name" value="${E(m.name || pname())}" autocomplete="off"></label>${m.error ? `<p role="alert">${E(m.error)}</p>` : ''}${B('rename-save', 'Save name', true)}`;
        else if (state === 'protection') html = `${scopedTitle('Protection')}${back()}<fieldset><legend>Protect this Profile</legend>${[['off', 'Off'], ['locked', 'Locked'], ['hidden', 'Hidden and locked']].map(([v, text]) => `<label class="ag-radio"><input type="radio" name="ag43-protection" value="${v}" ${m.draftProtection === v ? 'checked' : ''}>${text}</label>`).join('')}</fieldset><p>Protects against casual use of an unlocked device. Anyone who can authenticate, the OS, malware, sites and networks are outside this protection. Downloaded files stay ordinary files.</p>${B('protection-review', 'Review protection', true)}`;
        else if (state === 'protection-review') html = `${scopedTitle('Review protection')}${back('Cancel')}<p>All ${E(pname())} spaces lock and unlock together:</p><p>${spaces().map(namedSpace).join('; ')}.</p><p>Re-locks on restart, device lock or sleep, and after 5 minutes of inactivity. ${m.draftProtection === 'hidden' ? 'Hidden spaces disappear from lists until authentication.' : ''}</p><p>Screen lock only. Files are not encrypted by this lock.</p>${B('protection-save', m.draftProtection === 'off' ? 'Turn off protection' : `Use ${m.draftProtection === 'hidden' ? 'Hidden and locked' : 'Locked'}`, true)}`;
        else if (state === 'protected' || state === 'relock') html = `${scopedTitle('Protection')}${back()}<p>All spaces lock together on restart, device lock or sleep, and after 5 minutes of inactivity.</p>${relock()}<p class="ag-muted">Space-switch grace period: 15 seconds. Downloaded files stay ordinary files.</p><div class="ag-actions">${B('lock-now', 'Lock protected spaces now')}${B('protection', 'Change protection')}</div>`;
        else if (state === 'disconnect-review') html = `${title(`Disconnect ${scope()} temporarily?`)}${back('Cancel')}<p>Stops its windows, pages and extensions. Data stays. Only this exact Profile can reconnect.</p>${B('disconnect-commit', `Disconnect ${scope()}`)}`;
        else if (state === 'unavailable') html = `${scopedTitle('Unavailable')}<p>Its pages and extensions have stopped. Saved links and opening locations are paused.</p><div class="ag-actions">${B('recover', 'Check again')}${B('profiles', 'Back to Profiles')}</div>`;
        else if (state === 'recovered') html = `${scopedTitle('Available again')}<p>The exact Profile returned. Open a space to resume.</p>${spaceList()}`;
        else html = `${scopedTitle('Browser data')}<p>Everything here belongs to ${E(scope())}.</p><ul class="ag-list" data-choice-set>${[['storage', 'Storage'], ['permissions', 'Site permissions'], ['extensions', 'Extensions'], ['history', 'History'], ['downloads', 'Downloads'], ['saved-windows', 'Saved windows'], ['sign-ins', 'Sign-ins'], ['same-profile', `Spaces using ${scope()}`], ['actions', 'Profile actions']].map(([act, text]) => `<li>${B(act, text)}</li>`).join('')}</ul>${B('profiles', 'Choose another Profile')}`;
        ctx.root.innerHTML = `<section class="ag-sheet">${html}</section>`;
      }
      const preserveDraw = () => {
        const el = document.activeElement, name = el?.getAttribute('name'), value = el?.value, act = el?.dataset?.act;
        const y = ctx.root.querySelector('.ag-sheet')?.scrollTop ?? 0;
        draw();
        const target = [...ctx.root.querySelectorAll('input,button')].find(e => name ? e.name === name && e.value === value : act && e.dataset.act === act);
        target?.focus(); ctx.root.querySelector('.ag-sheet').scrollTop = y;
      };
      ctx.settings.on('site.permissions', preserveDraw);
      ctx.settings.on('protect.relockOnSwitch', preserveDraw);
      ctx.root.addEventListener('change', e => {
        if (e.target.name === 'ag43-microphone' && sameScope()) ctx.settings.set('site.permissions', e.target.value, { site: 'figma.com', toast: `Microphone: ${ctx.settings.labelOf('site.permissions', e.target.value)} · ${scope()}` });
        if (e.target.name === 'ag43-protection') m.draftProtection = e.target.value;
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', e => { if (e.target.dataset.field === 'name') m.name = e.target.value; }, { signal: ctx.signal });
      ctx.root.addEventListener('click', e => {
        const el = e.target.closest('button'); if (!el) return;
        if (el.dataset.space) { ctx.shell.spaces.activate(el.dataset.space); return ctx.go('02-frame', { state: 'rest' }); }
        if (el.dataset.signin) { m.signinId = el.dataset.signin; return show('sign-in'); }
        if (el.dataset.history) {
          const h = ctx.data.history.find(h => h.id === el.dataset.history);
          if (!sameScope() && !ctx.shell.spaces.activate(h.space)) return ctx.announce('The original space is unavailable. Nothing opened.');
          ctx.shell.tabs.open({ title: h.title, url: h.url, site: h.site }); return ctx.go('02-frame', { state: 'rest' });
        }
        const act = el.dataset.act;
        if (act === 'back' || act === 'delete-cancel') return goBack();
        if (act === 'profiles') return ctx.go('41-profile-groups', { variant: 'g', state: 'few' });
        if (act === 'open-scope') { const s = general(); if (s) ctx.shell.spaces.activate(s.id); return draw(); }
        if (act === 'relock-switch' && sameScope()) return ctx.settings.set('protect.relockOnSwitch', !ctx.settings.get('protect.relockOnSwitch'), { toast: `Space-switch lock changed for ${scope()}` });
        if (act === 'delete-expand') { m.expanded = !m.expanded; if (m.state === 'delete-expanded') m.state = 'delete-preflight'; return preserveDraw(); }
        if (act === 'delete') return show('delete-preflight');
        if (act === 'delete-confirm') { A.deletedProfiles.add(profile().id); ctx.announce('Profile deleted. Projects and saved Resources kept.'); return show('deleted'); }
        if (act === 'clear-commit') { m.cleared.add(`${profile().id}|${m.clearType}`); ctx.announce(`${typeLabel()} cleared for ${scope()}.`); return show('cleared'); }
        if (act === 'signout-commit') { m.signedOut.add(signin().id); ctx.announce('Only this Sign-in’s website sessions cleared.'); return show('signout-done'); }
        if (act === 'signin-delete-commit') { m.deletedSignIns.add(signin().id); ctx.announce('Sign-in deleted. Other Sign-ins kept.'); return show('signin-deleted'); }
        if (act === 'create-signin') {
          if (!sameScope()) { ctx.announce(`Open ${scope()} before creating its Sign-in.`); return; }
          return ctx.summon('12-create-profile', 'create-choice');
        }
        if (act === 'extensions-manage') {
          if (!sameScope()) { m.error = `Open ${scope()} to manage its extensions.`; ctx.announce(m.error); return; }
          return ctx.go('05-extensions', {});
        }
        if (act === 'all-history') { if (sameScope()) return ctx.go('60-history', {}); return ctx.announce(`Open ${scope()} to inspect its history.`); }
        if (act === 'all-downloads') return ctx.go('61-downloads', {});
        if (act === 'restore') {
          ctx.data.lastSession.windows.filter(w => spaces().some(s => s.id === w.space)).forEach(w => m.restored.add(w.space));
          return show('restored');
        }
        if (act === 'rename-save') {
          if (!m.name.trim()) { m.error = 'Enter a Profile name.'; return draw(); }
          const id = profile().id, previous = m.names.get(id); m.names.set(id, m.name.trim()); show('scoped');
          return ctx.toast('Profile name changed', { undo: () => { previous ? m.names.set(id, previous) : m.names.delete(id); draw(); } });
        }
        if (act === 'protection-save') { m.protection = m.draftProtection; return show(m.protection === 'off' ? 'scoped' : 'protected'); }
        if (act === 'lock-now') return show('locked');
        if (act === 'unlock') return show('unlock-failed');
        if (act === 'disconnect') return show('disconnect-review');
        if (act === 'disconnect-commit') { A.disconnectedProfiles.add(profile().id); return show('unavailable'); }
        if (act === 'recover') { A.disconnectedProfiles.delete(profile().id); ctx.announce('The exact Profile is available again.'); return show('recovered'); }
        if (act === 'policy') return ctx.announce('Halden Bank IT manages this permission. Contact your organization to change it.');
        if (['cookies', 'cache', 'background'].includes(act)) m.clearType = act;
        if (act === 'rename') m.name = pname();
        if (STATES.some(s => s.id === act)) return show(act);
      }, { signal: ctx.signal });
      return {
        setState(id) {
          m.state = id; m.expanded = id === 'delete-expanded'; if (id === 'permissions') { const t = ctx.shell.tabs.list().find(x => x.site === 'figma'); if (t && ctx.shell.tabs.activeId() !== t.id) ctx.shell.tabs.select(t.id); }
          if (id === 'rename') m.name = pname();
          if (['cookies', 'cache', 'background'].includes(id)) m.clearType = id;
          if (id === 'permission-denied' && sameScope() && !m.seededDenied) { m.seededDenied = true; ctx.settings.set('site.permissions', 'block', { site: 'figma.com', silent: true }); }
          draw();
        },
        update: preserveDraw,
        onKey(combo) { if (combo !== 'Escape') return false; goBack(); return true; },
      };
    },
  });
})();
