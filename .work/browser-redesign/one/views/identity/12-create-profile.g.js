// Astra g · Identity: one explicit choice at the sign-in moment. API 1.1.
// Profile/Sign-in creation is a view-owned prototype model. The absent host adapter
// is R-identity-g-1; no new identity is smuggled into the read-only fixtures.
(() => {
  const E = value => DuntonKit.esc(String(value ?? ''));
  const button = (action, label, cls = 'ag-choice', extra = '') =>
    `<button type="button" class="${cls}" data-ag12="${action}" ${extra}>${label}</button>`;
  const states = [
    ['quiet', 'Quiet · continue browsing'], ['offered', 'Offered at sign-in'],
    ['current', 'Continue in the current space'], ['existing', 'Choose an existing Profile'],
    ['create-choice', 'Profile or Sign-in?'], ['create', 'Create a Profile'],
    ['created', 'Profile created'], ['cancelled', 'Cancelled · nothing changed'],
    ['create-error', 'Difficult · creation failed with a long name'],
    ['navigation-error', 'Created · its new Window could not open'],
    ['create-signin', 'Create a Sign-in'], ['signin-created', 'Sign-in created'],
    ['signin-error', 'Sign-in could not open'],
  ].map(([id, label]) => ({ id, label }));

  Dunton.view({
    id: '12-create-profile', variant: 'g', name: 'Name the place', familiar: 'new',
    states, quietState: 'quiet', taskState: 'offered', slot: 'overlay',
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'], keys: ['Escape'], settings: ['signin.offer'],
    shared: ['astra.identity.js', 'astra.identity.css'],
    mount(ctx) {
      const source = ctx.shell.tabs.list().find(tab => tab.id === ctx.shell.tabs.activeId());
      const invoker = document.activeElement;
      const model = {
        state: 'quiet', routeState: null, name: ctx.data.profileDraft.name, group: '',
        signinName: '', error: '', created: null, signin: null, query: '',
      };
      // One wording (SYNTHESIS § 4): Profile first, then space, and no word "Profile" after a name.
      const profileName = profile => profile.name;
      const spaceName = space => `${profileName(ctx.data.profiles.find(p => p.id === space.profile) ?? ctx.profile)} · ${space.name}`;
      const site = source?.url ? source.url.split('/')[0] : 'this site';
      // signin.offer is this view's row: the switch sits under the three choices, where the asking happens.
      const offerRow = () => {
        const on = !!ctx.settings.get('signin.offer');
        const ex = ctx.settings.explain('signin.offer', { scope: 'profile' });
        return `<label class="ag-offer" data-setting-row="signin.offer"><span>Ask which Profile to use when I sign in${ex.source ? ` <span class="ag-muted">${E(ex.source)}</span>` : ''}</span><button type="button" role="switch" class="dk-switch" name="signin-offer" aria-label="Ask which Profile to use when I sign in" aria-checked="${on}" data-ag12="offer" data-setting="signin.offer"></button></label>`;
      };
      const groups = () => [...new Set((ctx.data.manyProfiles ?? []).map(p => p.group).filter(Boolean))];
      const cancel = () => button('cancel', 'Cancel', 'dk-btn dk-quiet');
      const back = (action = 'offered', label = 'Back to choice') => button(action, label, 'dk-link');
      const heading = title => `<h1 id="ag12-title" tabindex="-1">${title}</h1>`;
      const createdName = () => model.created?.name ?? model.name.trim() ?? ctx.data.profileDraft.name;
      const show = (state, focus = true) => {
        model.state = state;
        model.error = '';
        draw();
        if (focus) {
          const target = state === 'offered' ? ctx.root.querySelector('button')
            : ['create', 'create-error'].includes(state) ? ctx.root.querySelector('[name="profile-name"]')
              : state === 'create-signin' ? ctx.root.querySelector('[name="signin-name"]')
                : ctx.root.querySelector('h1');
          target?.focus();
        }
      };
      const dismiss = (message = 'Nothing changed.') => {
        model.state = 'quiet';
        ctx.root.replaceChildren();
        ctx.announce(message);
        ctx.close();
        if (!ctx.summoned && invoker?.isConnected) invoker.focus();
      };
      const position = () => {
        const sheet = ctx.root.querySelector('.ag-create-sheet');
        if (!sheet) return;
        const page = ctx.shell.page.rect();
        const anchor = ctx.shell.address.rect();
        const width = Math.min(448, Math.max(240, page.width - 32));
        const x = Math.max(page.x + 16, Math.min(anchor?.x ?? page.x + 16, page.x + page.width - width - 16));
        const y = Math.max(page.y + 16, (anchor?.y ?? page.y) + (anchor?.height ?? 0) + 12);
        Object.assign(sheet.style, {
          left: `${x}px`, top: `${y}px`, width: `${width}px`,
          maxHeight: `${Math.max(160, page.y + page.height - y - 16)}px`,
        });
      };
      const shell = body => {
        ctx.root.innerHTML = `<section class="ag-sheet ag-create-sheet" aria-labelledby="ag12-title">${body}</section>`;
        position();
      };
      function draw() {
        const state = model.state;
        if (['quiet', 'current', 'cancelled'].includes(state)) {
          ctx.root.replaceChildren();
          return;
        }
        if (state === 'offered') {
          shell(`${heading(`Sign in to ${E(site)} with which Profile?`)}
            <div class="ag-list" data-choice-set>
              ${button('current', `Continue in ${E(spaceName(ctx.space))}`)}
              ${button('existing', 'Choose an existing Profile')}
              ${button('create-choice', 'New Profile or Sign-in…')}
            </div>${offerRow()}<div class="ag-actions">${cancel()}</div>`);
          return;
        }
        if (state === 'create-choice') {
          shell(`${heading('What would you like to keep separate?')}${back()}
            <div class="ag-list" data-choice-set>${ctx.data.createChoice.map(choice =>
              button(choice.id === 'profile' ? 'create' : 'create-signin', `${E(choice.label)}<br><span class="ag-muted">${E(choice.makes)}</span>`, 'ag-choice', `aria-label="${E(choice.label)}"`)).join('')}</div>
            <div class="ag-actions">${cancel()}</div>`);
          return;
        }
        if (state === 'existing') {
          const profiles = ctx.data.profiles.filter(p => p.id !== ctx.profile.id && !window.AstraIdentity.deletedProfiles.has(p.id) && !window.AstraIdentity.disconnectedProfiles.has(p.id));
          const filtered = profiles.filter(p => `${p.name} ${p.group ?? ''}`.toLowerCase().includes(model.query.toLowerCase()));
          shell(`${heading('Choose a Profile')}${back()}
            <p>Opens a fresh tab in that space’s Window.</p>
            ${profiles.length > 6 ? `<label class="ag-field">Find a Profile<input type="search" name="profile-search" value="${E(model.query)}"></label>` : ''}
            <div class="ag-list" data-choice-set>${filtered.map(p => {
              const general = ctx.shell.spaces.list().find(s => s.profile === p.id && !s.project);
              if (!general) return '';
              return `${p.group ? `<p class="ag-muted">${E(p.group)}</p>` : ''}${button('open-existing', `Open ${E(spaceName(general))}`, 'ag-choice', `data-space="${E(general.id)}"`)}`;
            }).join('') || '<p>No Profiles match.</p>'}</div><div class="ag-actions">${cancel()}</div>`);
          return;
        }
        if (state === 'create' || state === 'create-error') {
          const failed = state === 'create-error';
          shell(`<div class="ag-create-head">${heading('Create a Profile')}${back('create-choice')}</div>
            <label class="ag-field">Profile name<input name="profile-name" autocomplete="off" maxlength="120" value="${E(model.name)}" ${model.error ? 'aria-invalid="true" aria-describedby="ag12-error"' : ''}></label>
            ${failed ? '' : `<label class="ag-field">Group (optional)<select name="profile-group"><option value="">No group</option>${groups().map(group => `<option value="${E(group)}" ${model.group === group ? 'selected' : ''}>${E(group)}</option>`).join('')}</select></label>`}
            ${model.error ? `<p class="ag-error" id="ag12-error" role="alert">${E(model.error)}</p>` : failed
              ? '<p>Could not create the Profile. Nothing was added.</p>'
              : '<p>Starts empty. No cookies, passwords, extensions, permissions, history or network settings are copied. Opens General in a new Window. No Project is added.</p>'}
            <div class="ag-actions">${button('commit-profile', failed ? 'Try again' : 'Create Profile and open General', 'dk-btn dk-primary', `aria-label="Create ${E(model.name.trim() || 'a new')} Profile and open General"`)}${failed ? back('create', 'Back to form') : ''}${cancel()}</div>`);
          return;
        }
        if (state === 'created' || state === 'navigation-error') {
          const name = createdName();
          shell(`${heading(E(name))}
            <p>${state === 'created' ? 'Profile created. Its empty General space is ready.' : 'Profile created. Its new Window could not open.'}</p>
            <div class="ag-actions">${button('open-created', `Open ${E(name)} · General`, 'dk-btn dk-primary')}${button('done', 'Done', 'dk-btn dk-quiet')}</div>`);
          return;
        }
        if (state === 'create-signin') {
          shell(`<div class="ag-create-head">${heading(`New Sign-in · ${E(profileName(ctx.profile))}`)}${back('create-choice')}</div>
            <label class="ag-field">Sign-in name<input name="signin-name" autocomplete="off" maxlength="80" placeholder="Admin, Client A, Viewer" value="${E(model.signinName)}" ${model.error ? 'aria-invalid="true" aria-describedby="ag12-error"' : ''}></label>
            ${model.error ? `<p class="ag-error" id="ag12-error" role="alert">${E(model.error)}</p>` : `<p>Separate cookies and website data. Passwords, history and bookmarks stay shared with ${E(profileName(ctx.profile))}.</p>`}
            <div class="ag-actions">${button('commit-signin', 'Create Sign-in', 'dk-btn dk-primary')}${cancel()}</div>`);
          return;
        }
        const signin = model.signin?.name ?? (model.signinName.trim() || ctx.data.signInsByProfile[ctx.profile.id]?.find(s => !s.default)?.name || 'Client A');
        shell(`${heading(`${E(signin)} · Sign-in`)}<p>${E(profileName(ctx.profile))}</p>
          <p>${state === 'signin-error' ? 'Sign-in created. Its page could not open.' : 'Sign-in created. Sign in to the website when it opens.'}</p>
          <div class="ag-actions">${button('open-signin', `Open as ${E(signin)}`, 'dk-btn dk-primary')}${button('done', 'Done', 'dk-btn dk-quiet')}</div>`);
      }
      function validationError(message, field) {
        model.error = message;
        draw();
        const input = ctx.root.querySelector(`[name="${field}"]`);
        input?.focus();
        ctx.announce(message);
      }
      function createProfile() {
        const name = model.name.trim();
        if (!name) return validationError('Enter a Profile name.', 'profile-name');
        const allProfiles = [...ctx.data.profiles, ...(ctx.data.manyProfiles ?? [])];
        if (allProfiles.some(p => p.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
          return validationError('A Profile already uses this name. Choose a different name.', 'profile-name');
        }
        // This result is local to the prototype. R-identity-g-1 owns the real
        // create-and-open bridge; never create a space under another Profile.
        model.created = { name, group: model.group, general: 'General', source };
        show('created');
        ctx.announce(`${name} Profile created. Its General space is ready.`);
      }
      function createSignin() {
        const name = model.signinName.trim();
        if (!name) return validationError('Enter a Sign-in name.', 'signin-name');
        if (/^(work|personal)$/i.test(name)) return validationError('Use a job name, such as Admin or Client A.', 'signin-name');
        if ((ctx.data.signInsByProfile[ctx.profile.id] ?? []).some(s => s.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
          return validationError('This Profile already has a Sign-in with that name.', 'signin-name');
        }
        model.signin = { name, profile: ctx.profile.id, source };
        show('signin-created');
        ctx.announce(`${name} Sign-in created in ${profileName(ctx.profile)}.`);
      }
      ctx.root.addEventListener('click', event => {
        const target = event.target.closest('[data-ag12]');
        if (!target) return;
        const action = target.dataset.ag12;
        if (action === 'cancel') return dismiss();
        if (action === 'done') return dismiss('Done.');
        if (action === 'current') return dismiss(`Continuing in ${spaceName(ctx.space)}.`);
        if (action === 'offer') {
          const on = !!ctx.settings.get('signin.offer');
          ctx.settings.set('signin.offer', !on, { scope: 'profile', toast: on ? `${profileName(ctx.profile)} won’t ask which Profile to use when you sign in` : `${profileName(ctx.profile)} asks which Profile to use when you sign in` });
          return;
        }
        if (action === 'commit-profile') return createProfile();
        if (action === 'commit-signin') return createSignin();
        if (action === 'open-created') return show('navigation-error');
        if (action === 'open-signin') return show('signin-error');
        if (action === 'open-existing') {
          const moved = ctx.shell.spaces.activate(target.dataset.space);
          if (!moved) { ctx.announce('This Profile is unavailable. Nothing opened.'); return; }
          if (source?.url) ctx.shell.tabs.open({ title: source.title, site: source.site, url: source.url });
          model.state = 'quiet';
          ctx.close();
          return;
        }
        show(action);
      }, { signal: ctx.signal });
      ctx.root.addEventListener('input', event => {
        if (event.target.name === 'profile-name') {
          model.name = event.target.value;
          ctx.root.querySelector('[data-ag12="commit-profile"]')?.setAttribute('aria-label', `Create ${model.name.trim() || 'a new'} Profile and open General`);
        }
        if (event.target.name === 'signin-name') model.signinName = event.target.value;
        if (event.target.name === 'profile-search') {
          model.query = event.target.value;
          const caret = event.target.selectionStart;
          draw();
          const input = ctx.root.querySelector('[name="profile-search"]');
          input?.focus();
          input?.setSelectionRange(caret, caret);
          ctx.announce(`${ctx.root.querySelectorAll('[data-space]').length} Profiles found.`);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        if (event.target.name === 'profile-group') model.group = event.target.value;
      }, { signal: ctx.signal });
      ctx.shell.address.onMove(position);
      ctx.settings.on('signin.offer', () => {
        if (model.state !== 'offered') return;
        const had = document.activeElement?.dataset?.ag12 === 'offer';
        draw();
        if (had) ctx.root.querySelector('[data-ag12="offer"]')?.focus();
      });
      return {
        setState(state) {
          if (state === model.routeState) { position(); return; }
          model.routeState = state;
          if (state === 'create-error') {
            model.name = ctx.data.manyProfiles.find(p => p.id === 'c-fabrica')?.name ?? ctx.data.profileDraft.name;
          }
          if (['created', 'navigation-error'].includes(state) && !model.created) {
            model.created = { name: ctx.data.profileDraft.name, group: '', general: 'General' };
          }
          show(state, !['quiet', 'current', 'cancelled'].includes(state));
          if (state === 'current') ctx.announce(`Continuing in ${spaceName(ctx.space)}.`);
          if (state === 'cancelled') ctx.announce('Nothing changed.');
        },
        update() {
          const active = document.activeElement;
          const name = ctx.root.contains(active) ? active.name : null;
          const selection = name && typeof active.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd] : null;
          draw();
          if (name) {
            const next = ctx.root.querySelector(`[name="${name}"]`);
            next?.focus();
            if (selection) next?.setSelectionRange(...selection);
          }
        },
        onKey(combo) {
          if (combo !== 'Escape' || model.state === 'quiet') return false;
          if (['create', 'create-signin'].includes(model.state)) { show('create-choice'); return true; }
          if (model.state === 'create-error') { show('create'); return true; }
          if (['existing', 'create-choice'].includes(model.state)) { show('offered'); return true; }
          dismiss(['created', 'navigation-error', 'signin-created', 'signin-error'].includes(model.state) ? 'Done.' : 'Nothing changed.');
          return true;
        },
      };
    },
  });
})();
