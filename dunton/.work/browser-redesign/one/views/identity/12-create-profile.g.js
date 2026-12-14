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
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], keys: ['Escape'], settings: ['signin.offer'],
    shared: ['astra.identity.js', 'astra.identity.css'],
    mount(ctx) {
      const source = ctx.shell.tabs.list().find(tab => tab.id === ctx.shell.tabs.activeId());
      const invoker = document.activeElement;
      const model = {
        state: 'quiet', routeState: null, name: ctx.data.profileDraft.name, group: '',
        signinName: '', error: '', created: null, signin: null, query: '', tint: null,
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
      // One button pair (kit, macOS order): secondary text button, primary pink on the right. Esc does the secondary.
      const pair = (primary, secondary) => DuntonKit.buttons({
        primary: primary && { label: primary.label, attr: `data-ag12="${primary.act}"${primary.aria ? ` aria-label="${E(primary.aria)}"` : ''}` },
        secondary: secondary && { label: secondary.label, attr: `data-ag12="${secondary.act}"` },
      });
      const heading = title => `<h1 id="ag12-title" tabindex="-1">${title}</h1>`;
      const createdName = () => model.created?.name ?? model.name.trim() ?? ctx.data.profileDraft.name;
      const show = (state, focus = true) => {
        model.state = state;
        model.error = '';
        draw();
        if (focus) {
          // offered / existing: the kit picker focuses its selected row.
          const target = ['offered', 'existing'].includes(state) ? null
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
      // Placement rule (API.md § 5b, D4): a picker is a sheet, centred over the page; the frame keeps it placed.
      let unbehave = null;
      const shell = (body, label = 'ag12-title') => {
        unbehave?.(); unbehave = null;
        ctx.root.innerHTML = `<section class="ag-sheet ag-create-sheet" aria-labelledby="${label}">${body}</section>`;
        ctx.shell.place(ctx.root.querySelector('.ag-create-sheet'), { sheet: true });
      };
      // One Profile picker (kit): mark · name · email; the current Profile is the selected row.
      // pickerBehave treats every Tab as "close"; here the sheet has more controls under the list, so only Esc closes.
      let lastKey = '';
      ctx.root.addEventListener('keydown', e => { lastKey = e.key; }, { capture: true, signal: ctx.signal });
      const pickRows = list => list.map(p => ({ profile: p, value: p.id, selected: p.id === ctx.profile.id }));
      const behave = rows => {
        const el = ctx.root.querySelector('.dk-picker'); if (!el) return;
        unbehave = DuntonKit.pickerBehave(el, rows, {
          onPick: row => pick(row.value),
          onClose: () => { if (lastKey === 'Escape') escape(); },
        });
      };
      // OP14: a new Profile takes the next colour no Profile uses; picking a taken one says who has it.
      const TINTS = ['chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5'];
      const TINT_NAMES = { 'chart-1': 'Pink', 'chart-2': 'Teal', 'chart-3': 'Amber', 'chart-4': 'Coral', 'chart-5': 'Violet' };
      const takenBy = tint => ctx.data.profiles.find(p => p.tint === tint);
      const freeTint = () => TINTS.find(t => !takenBy(t)) ?? TINTS[0];
      const colourRow = () => {
        const taken = takenBy(model.tint);
        return `<div class="ag-colour" role="radiogroup" aria-label="Colour" data-choice-set><span class="ag-colour-label">Colour</span>${TINTS.map(t => `<button type="button" role="radio" class="ag-swatch" style="--sw: var(--${t})" aria-checked="${model.tint === t}" aria-label="${TINT_NAMES[t]}${takenBy(t) ? `, used by ${E(takenBy(t).name)}` : ''}" data-ag12="tint" data-tint="${t}"></button>`).join('')}</div>
          ${taken ? `<p class="ag-muted" role="status">${E(taken.name)} uses ${TINT_NAMES[model.tint].toLowerCase()} too. Pick another so the two are easy to tell apart.</p>` : ''}`;
      };
      function draw() {
        const state = model.state;
        if (['quiet', 'current', 'cancelled'].includes(state)) {
          ctx.root.replaceChildren();
          return;
        }
        if (state === 'offered' || state === 'existing') {
          // A row opens that Profile's General space, so only Profiles that have one are offered.
          const usable = ctx.data.profiles.filter(p => !window.AstraIdentity.deletedProfiles.has(p.id) && !window.AstraIdentity.disconnectedProfiles.has(p.id)
            && (p.id === ctx.profile.id || ctx.shell.spaces.list().some(s => s.profile === p.id && !s.project)));
          const q = model.query.trim().toLowerCase();
          const list = q ? usable.filter(p => `${p.name} ${p.account} ${p.group ?? ''}`.toLowerCase().includes(q)) : usable;
          const rows = pickRows(list);
          const find = usable.length > 6 ? `<label class="ag-field ag-find"><span class="ag-sr">Find a Profile</span><input type="search" name="profile-search" placeholder="Find a Profile" value="${E(model.query)}"></label>` : '';
          shell(`${find}${DuntonKit.picker({ id: 'ag12-pick', title: `Sign in to ${site} with which Profile?`, rows })}${list.length ? '' : '<p class="ag-muted">No Profile has that name.</p>'}
            <div class="ag-under">${button('create-choice', `${DuntonKit.icon('plus', 16)} New Profile or Sign-in…`, 'dk-btn dk-quiet')}${state === 'offered' ? offerRow() : ''}</div>`, 'ag12-pick-h');
          behave(rows);
          return;
        }
        if (state === 'create-choice') {
          shell(`${heading('What would you like to keep separate?')}
            <div class="ag-list" data-choice-set>${ctx.data.createChoice.map(choice =>
              button(choice.id === 'profile' ? 'create' : 'create-signin', `${E(choice.label)}<br><span class="ag-muted">${E(choice.makes)}</span>`, 'ag-choice', `aria-label="${E(choice.label)}"`)).join('')}</div>
            ${pair(null, { act: 'offered', label: 'Back' })}`);
          return;
        }
        if (state === 'create' || state === 'create-error') {
          const failed = state === 'create-error';
          if (!model.tint) model.tint = freeTint();
          shell(`${heading('Create a Profile')}
            <label class="ag-field">Profile name<input name="profile-name" autocomplete="off" maxlength="120" value="${E(model.name)}" ${model.error ? 'aria-invalid="true" aria-describedby="ag12-error"' : ''}></label>
            ${failed ? '' : colourRow()}
            ${failed ? '' : `<label class="ag-field">Group (optional)<select name="profile-group"><option value="">No group</option>${groups().map(group => `<option value="${E(group)}" ${model.group === group ? 'selected' : ''}>${E(group)}</option>`).join('')}</select></label>`}
            ${model.error ? `<p class="ag-error" id="ag12-error" role="alert">${E(model.error)}</p>` : failed
              ? '<p>Could not create the Profile. Nothing was added.</p>'
              : '<p>Starts empty. No cookies, passwords, extensions, permissions, history or network settings are copied. Opens General in a new Window. No Project is added.</p>'}
            ${pair({ act: 'commit-profile', label: failed ? 'Try again' : 'Create Profile and open General', aria: `Create ${model.name.trim() || 'a new'} Profile and open General` }, failed ? { act: 'create', label: 'Back to form' } : { act: 'create-choice', label: 'Back' })}`);
          return;
        }
        if (state === 'created' || state === 'navigation-error') {
          const name = createdName();
          shell(`${heading(E(name))}
            <p>${state === 'created' ? 'Profile created. Its empty General space is ready.' : 'Profile created. Its new Window could not open.'}</p>
            ${pair({ act: 'open-created', label: `Open ${E(name)} · General` }, { act: 'done', label: 'Done' })}`);
          return;
        }
        if (state === 'create-signin') {
          shell(`${heading(`New Sign-in · ${E(profileName(ctx.profile))}`)}
            <label class="ag-field">Sign-in name<input name="signin-name" autocomplete="off" maxlength="80" placeholder="Admin, Client A, Viewer" value="${E(model.signinName)}" ${model.error ? 'aria-invalid="true" aria-describedby="ag12-error"' : ''}></label>
            ${model.error ? `<p class="ag-error" id="ag12-error" role="alert">${E(model.error)}</p>` : `<p>Separate cookies and website data. Passwords, history and bookmarks stay shared with ${E(profileName(ctx.profile))}.</p>`}
            ${pair({ act: 'commit-signin', label: 'Create Sign-in' }, { act: 'create-choice', label: 'Back' })}`);
          return;
        }
        const signin = model.signin?.name ?? (model.signinName.trim() || ctx.data.signInsByProfile[ctx.profile.id]?.find(s => !s.default)?.name || 'Client A');
        shell(`${heading(`${E(signin)} · Sign-in`)}<p>${E(profileName(ctx.profile))}</p>
          <p>${state === 'signin-error' ? 'Sign-in created. Its page could not open.' : 'Sign-in created. Sign in to the website when it opens.'}</p>
          ${pair({ act: 'open-signin', label: `Open as ${E(signin)}` }, { act: 'done', label: 'Done' })}`);
      }
      // A picked row: the current Profile signs in here; another opens this page in its General space.
      function pick(id) {
        if (id === ctx.profile.id) return dismiss(`Continuing in ${spaceName(ctx.space)}.`);
        const general = ctx.shell.spaces.list().find(s => s.profile === id && !s.project);
        const moved = general && ctx.shell.spaces.activate(general.id);
        if (!moved) { ctx.announce('This Profile is unavailable. Nothing opened.'); return; }
        if (source?.url) ctx.shell.tabs.open({ title: source.title, site: source.site, url: source.url });
        model.state = 'quiet';
        ctx.root.replaceChildren();
        ctx.close();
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
        if (action === 'tint') {
          model.tint = target.dataset.tint;
          draw();
          ctx.root.querySelector(`[data-tint="${model.tint}"]`)?.focus();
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
          // The picker focuses its selected row on the next frame; the search keeps the caret.
          requestAnimationFrame(() => { input?.focus(); input?.setSelectionRange(caret, caret); });
          ctx.announce(`${ctx.root.querySelectorAll('[data-space]').length} Profiles found.`);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        if (event.target.name === 'profile-group') model.group = event.target.value;
      }, { signal: ctx.signal });
      // The switch changes in place: redrawing the sheet would move focus to the picker's selected row.
      const refreshOffer = () => {
        const row = ctx.root.querySelector('.ag-offer'); if (!row) return;
        const had = row.contains(document.activeElement);
        row.outerHTML = offerRow();
        if (had) ctx.root.querySelector('[data-ag12="offer"]')?.focus();
      };
      ctx.settings.on('signin.offer', () => { if (model.state === 'offered') refreshOffer(); });
      return {
        setState(state) {
          if (state === model.routeState) return;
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
          if (['offered', 'existing'].includes(model.state)) { refreshOffer(); return; }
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
          return escape();
        },
      };
      function escape() {
        if (['create', 'create-signin'].includes(model.state)) { show('create-choice'); return true; }
        if (model.state === 'create-error') { show('create'); return true; }
        if (['existing', 'create-choice'].includes(model.state)) { show('offered'); return true; }
        dismiss(['created', 'navigation-error', 'signin-created', 'signin-error'].includes(model.state) ? 'Done.' : 'Nothing changed.');
        return true;
      }
    },
  });
})();
