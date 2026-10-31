// Arrival · Astra g. Shape is a deliberate settings page, never a browsing offer.
(() => {
  const esc = DuntonKit.esc;
  const FEATURE_GROUPS = { answers: ['threads', 'lens', 'sweep', 'provider'], acts: ['helper', 'runs', 'scheduled', 'outside'] };
  const LABELS = { threads: 'Threads', lens: 'Reading help', sweep: 'Sweep', provider: 'Provider conversations', helper: 'Project helper', runs: 'Browser runs', scheduled: 'Scheduled runs', outside: 'Outside agents' };
  const DESCRIPTIONS = {
    threads: 'Conversations kept with this Project.', lens: 'Answers about the page you choose.', sweep: 'Suggests what to keep from chosen pages.', provider: 'Connects chats from your chosen provider.',
    helper: 'Keeps a Project organized.', runs: 'Works in the browser.', scheduled: 'Starts work at a time you set.', outside: 'External agents request work through Dunton.',
  };
  const STATES = [
    { id: 'minimal', label: 'Minimal browser', tabSet: 'one' }, { id: 'standard', label: 'Standard browser', tabSet: 'one' },
    { id: 'profile-off', label: 'Profile Shape · all off' }, { id: 'answers-on', label: 'Profile Shape · Answers on', needsAI: 'answers' },
    { id: 'mixed', label: 'Profile Shape · mixed Answers', needsAI: 'answers' }, { id: 'acts-features', label: 'Acts features' },
    { id: 'answers-features', label: 'Answers features', needsAI: 'answers' }, { id: 'acts-on', label: 'Acts on · features', needsAI: 'acts' },
    { id: 'project', label: 'Project Shape · Threads off', needsAI: 'answers' }, { id: 'project-ready', label: 'Project Shape · inherit', needsAI: 'answers' },
    { id: 'profile-limit', label: 'Project row limited by Profile' }, { id: 'refused', label: 'Refused request receipt' },
    { id: 'unavailable', label: 'Difficult · saved choices unavailable' },
  ];
  const SETTINGS = ['shape.level', 'ai.answers', 'ai.acts', 'ai.project', ...Object.values(FEATURE_GROUPS).flat().map(f => `ai.feature.${f}`)];
  const isProject = s => ['project', 'project-ready', 'profile-limit'].includes(s);

  function level(ctx, scope) {
    const ex = ctx.settings.explain('shape.level', { scope });
    const options = ctx.settings.values('shape.level');
    return `<fieldset class="as-g-level" data-setting-row="shape.level"><legend>How much Dunton shows</legend><div class="as-g-radios" data-choice-set>${scope === 'project' ? `<span class="as-g-option"><input type="radio" name="shape-level" data-setting="shape.level" data-value="inherit" data-focus="level-inherit" ${ex.stored === undefined ? 'checked' : ''} aria-label="Same as ${esc(ctx.profile.name)}"> <span>Same as ${esc(ctx.profile.name)}</span></span>` : ''}${options.map(o => `<span class="as-g-option"><input type="radio" name="shape-level" data-setting="shape.level" data-value="${esc(o.value)}" data-focus="level-${esc(o.value)}" ${ex.value === o.value && !(scope === 'project' && ex.stored === undefined) ? 'checked' : ''} aria-label="${esc(o.value === 'standard' ? 'Browser and Projects — show Projects' : o.label)}"><span>${esc(o.label)}</span></span>`).join('')}</div><p class="as-g-source">${esc(ex.text)}</p></fieldset>`;
  }
  function location(ctx, feature) {
    // aiFeatureWhere describes UI placement, not processing location. Do not turn it into a locality claim.
    const value = ctx.data.aiFeatureExecution?.[feature];
    return typeof value === 'string' ? value : 'Model location not recorded.';
  }
  function profileSwitch(ctx, id, label, description, extra = '') {
    const ex = ctx.settings.explain(id, { scope: 'profile' });
    const on = ex.value === true;
    const name = id === 'ai.answers' ? (on ? 'Answers — turn off Threads' : 'Answers — turn on answers') : id === 'ai.acts' ? (on ? 'Acts — nothing runs on its own' : 'Acts — turn on acts') : `${label} — ${on ? 'turn off' : 'turn on'} ${label}`;
    const group = Object.keys(FEATURE_GROUPS).find(g => FEATURE_GROUPS[g].includes(id.replace('ai.feature.', '')));
    const masterOff = group && !ctx.settings.explain(`ai.${group}`, { scope: 'profile' }).value;
    return `<section class="as-g-row" data-setting-row="${id}"><div class="as-g-rowhead"><strong>${label}</strong><button type="button" class="as-g-toggle" role="switch" aria-checked="${on}" aria-label="${esc(name)}" data-setting="${id}" data-toggle="${id}" data-focus="${id}">${on ? 'On' : 'Off'}</button>${extra}</div><p>${description}</p><p class="as-g-source">${esc(ex.source)}${masterOff ? ` · Saved: ${on ? 'on' : 'off'}; off because ${group === 'answers' ? 'Answers' : 'Acts'} is off` : ''}</p></section>`;
  }
  function projectRow(ctx, id, label, description = '') {
    const ex = ctx.settings.explain(id, { scope: 'project' });
    const profile = ctx.settings.explain(id, { scope: 'profile' }).value === true;
    const savedOff = ex.stored === false;
    const feature = id.startsWith('ai.feature.') ? id.slice(11) : null;
    const master = feature && Object.keys(FEATURE_GROUPS).find(g => FEATURE_GROUPS[g].includes(feature));
    const effectiveOn = profile && !savedOff && ctx.settings.get('ai.project') !== 'off' && (!master || ctx.settings.get(`ai.${master}`) === true);
    const locked = !profile;
    return `<fieldset class="as-g-projectrow" data-setting-row="${id}"><legend>${esc(label)}</legend><p>Profile: ${profile ? 'on' : 'off'} · This Project: ${effectiveOn ? 'on' : 'off'}</p>${description ? `<p>${description}</p>` : ''}${locked ? `<p>${esc(ctx.profile.name)} has ${esc(label)} off. This Project cannot turn it on.</p><button type="button" class="dk-link" data-act="profile" data-focus="${id}-profile">Open ${esc(ctx.profile.name)} Shape</button>` : `<div class="as-g-radios" data-choice-set><span class="as-g-option"><input type="radio" name="${id}" data-setting="${id}" data-value="inherit" data-focus="${id}-inherit" ${!savedOff ? 'checked' : ''} aria-label="${esc(label)} — Same as ${esc(ctx.profile.name)}"><span>Same as ${esc(ctx.profile.name)}</span></span><span class="as-g-option"><input type="radio" name="${id}" data-setting="${id}" data-value="off" data-focus="${id}-off" aria-label="${esc(label)} — Off for this Project" ${savedOff ? 'checked' : ''}><span>Off</span></span></div>`}<p class="as-g-source">${esc(ex.source)}</p></fieldset>`;
  }
  function group(ctx, m, id) {
    const label = id === 'answers' ? 'Answers' : 'Acts';
    const open = m.expanded === id;
    const scope = isProject(m.state) ? 'project' : 'profile';
    const features = FEATURE_GROUPS[id];
    const count = features.filter(f => ctx.settings.explain(`ai.feature.${f}`, { scope }).value === true).length;
    const mixed = count > 0 && count < features.length;
    const description = id === 'answers' ? 'A model replies when you ask.' : 'A model works on its own.';
    const detail = `<button type="button" class="dk-link" data-disclose="${id}" data-focus="${id}-features" aria-expanded="${open}" aria-controls="as-g-${id}-features" aria-label="${open ? 'Hide' : 'Show'} ${label} features">${open ? 'Hide' : 'Show'} features</button>`;
    const master = scope === 'profile' ? profileSwitch(ctx, `ai.${id}`, label, `${description}${mixed ? ` Mixed: ${count} of ${features.length} features on.` : ''}`, detail) : `<div class="as-g-projectgroup">${projectRow(ctx, `ai.${id}`, label)}${detail}</div>`;
    return master + (open ? `<div id="as-g-${id}-features" class="as-g-features">${features.map(f => scope === 'profile' ? profileSwitch(ctx, `ai.feature.${f}`, LABELS[f], `${DESCRIPTIONS[f]} ${esc(location(ctx, f))}`) : projectRow(ctx, `ai.feature.${f}`, LABELS[f])).join('')}</div>` : '');
  }
  function projectMaster(ctx) {
    const ex = ctx.settings.explain('ai.project', { scope: 'project' });
    return `<fieldset class="as-g-projectrow" data-setting-row="ai.project"><legend>AI in this Project</legend><div class="as-g-radios" data-choice-set>${ctx.settings.values('ai.project').map(o => `<span class="as-g-option"><input type="radio" name="ai-project" data-setting="ai.project" data-value="${esc(o.value)}" data-focus="project-${esc(o.value)}" aria-label="AI in this Project — ${o.value === 'off' ? 'Off' : `Same as ${esc(ctx.profile.name)}`}" ${ex.value === o.value ? 'checked' : ''}><span>${o.value === 'inherit' ? `Same as ${esc(ctx.profile.name)}` : esc(o.label)}</span></span>`).join('')}</div><p class="as-g-source">${esc(ex.text)}</p></fieldset>`;
  }

  Dunton.view({
    id: '08-shape', variant: 'g', name: 'One choice, one scope', familiar: 'chrome', states: STATES,
    quietState: 'minimal', taskState: 'profile-off', slot: 'page', frames: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: SETTINGS,
    mount(ctx) {
      const m = { state: null, expanded: null, seeded: new Set() };
      const draw = () => {
        const old = ctx.root.contains(document.activeElement) ? document.activeElement?.dataset.focus : null;
        const scroll = ctx.root.scrollTop;
        if (m.state === 'minimal' || m.state === 'standard') { ctx.root.replaceChildren(); return; }
        const scope = isProject(m.state) ? 'project' : 'profile';
        const owner = scope === 'project' ? ctx.project?.name : ctx.profile.name;
        const outer = document.createElement('section'); outer.className = 'as-g-shape'; outer.setAttribute('data-f6-region', 'Shape'); outer.setAttribute('aria-label', 'Shape'); outer.tabIndex = -1;
        // The core issues this exact container; it is never imitated with a data attribute.
        const place = ctx.aiTurnOnPlace('shape-question'); outer.append(place);
        let body = `<header><h1 tabindex="-1">Shape · <span data-heft="content">${esc(owner ?? ctx.profile.name)}</span>${scope === 'profile' ? ' Profile' : ''}</h1>${scope === 'project' ? `<p>Profile: <span data-heft="content">${esc(ctx.profile.name)}</span> · Changes apply only to this Project.</p>` : ''}</header>`;
        if (m.state === 'unavailable') {
          body += '<p role="status">Your saved choices are unavailable. Model features are off until they can be read.</p><button type="button" class="dk-btn" data-act="retry" data-focus="retry">Try reading again</button>';
        } else if (m.state === 'refused') {
          const receipt = ctx.data.refusals?.[0];
          body = `<h1 tabindex="-1">Request refused</h1>${receipt ? `<p data-heft="content">${esc(receipt.what)}</p><dl class="as-g-receipt"><div><dt>Caller</dt><dd data-heft="content">${esc(receipt.from)}</dd></div><div><dt>Feature</dt><dd>${esc(receipt.feature ?? 'Not recorded')}</dd></div><div><dt>Time</dt><dd data-heft="content">${esc(receipt.at)}</dd></div></dl>${receipt.reason ? `<p>${esc(receipt.reason)}</p>` : ''}` : '<p>No refused requests.</p>'}<button type="button" class="dk-link" data-act="profile" data-focus="back">Back to Shape</button>`;
        } else {
          body += level(ctx, scope);
          if (scope === 'project') body += projectMaster(ctx);
          body += group(ctx, m, 'answers') + group(ctx, m, 'acts');
          if (scope === 'project' && m.expanded !== 'answers') body += projectRow(ctx, 'ai.feature.threads', 'Threads');
          if (ctx.data.refusals?.length) body += '<footer><button type="button" class="dk-link" data-act="refused" data-focus="refused">View refused requests</button></footer>';
        }
        place.innerHTML = body; ctx.root.replaceChildren(outer); ctx.root.scrollTop = scroll;
        if (old) [...ctx.root.querySelectorAll('[data-focus]')].find(el => el.dataset.focus === old)?.focus({ preventScroll: true });
      };
      const set = (id, value, scope) => {
        const label = id === 'shape.level' ? 'How much Dunton shows' : id === 'ai.project' ? 'AI in this Project' : id.startsWith('ai.feature.') ? LABELS[id.slice(11)] : id === 'ai.answers' ? 'Answers' : 'Acts';
        const where = scope === 'project' ? ctx.project?.name ?? 'this Project' : ctx.profile.name;
        const words = value === undefined ? `Same as ${ctx.profile.name}` : ctx.settings.labelOf(id, value);
        try {
          ctx.settings.set(id, value, { scope, toast: `${label}: ${words} · ${where}` });
          ctx.announce(`${label}: ${words} for ${where}.`);
          draw();
        } catch (_) { ctx.announce(`Could not change ${label}. Your last saved choice is still in use.`); draw(); }
      };
      ctx.root.addEventListener('click', event => {
        const option = event.target.closest('.as-g-option');
        if (option && !event.target.matches('input')) { const input = option.querySelector('input'); input?.focus(); input?.click(); return; }
        const b = event.target.closest('button'); if (!b) return;
        if (b.dataset.toggle) { const id = b.dataset.toggle; return set(id, !ctx.settings.explain(id, { scope: 'profile' }).value, 'profile'); }
        if (b.dataset.disclose) { m.expanded = m.expanded === b.dataset.disclose ? null : b.dataset.disclose; draw(); return; }
        if (b.dataset.act === 'refused') { m.state = 'refused'; draw(); ctx.root.querySelector('h1')?.focus(); return; }
        if (b.dataset.act === 'profile' || b.dataset.act === 'retry') { m.state = 'profile-off'; m.expanded = null; draw(); ctx.root.querySelector('h1')?.focus(); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', event => {
        const input = event.target.closest('input[data-setting]'); if (!input) return;
        const id = input.dataset.setting, scope = isProject(m.state) ? 'project' : 'profile';
        const raw = input.dataset.value;
        const value = id === 'shape.level' ? (raw === 'inherit' ? undefined : raw) : id === 'ai.project' ? raw : raw === 'off' ? false : undefined;
        set(id, value, scope);
      }, { signal: ctx.signal });
      for (const id of SETTINGS) ctx.settings.on(id, draw);
      return {
        setState(state) {
          if (m.state === state) { draw(); return; }
          m.state = state; ctx.root.scrollTop = 0; m.expanded = ['mixed', 'answers-features'].includes(state) ? 'answers' : ['acts-features', 'acts-on'].includes(state) ? 'acts' : null;
          // Review checkpoints seed only once per mount. Subsequent setting changes and off-feature checks survive redraws.
          if (!m.seeded.has(state)) {
            m.seeded.add(state);
            const seed = (id, value, scope = 'profile') => ctx.settings.set(id, value, { scope, silent: true });
            if (['minimal', 'standard', 'profile-off', 'acts-features', 'unavailable'].includes(state)) { seed('ai.answers', false); seed('ai.acts', false); }
            if (['minimal', 'standard', 'profile-off'].includes(state)) seed('shape.level', state === 'standard' ? 'standard' : 'minimal');
            if (state === 'answers-on' || state === 'mixed') { seed('ai.acts', false); seed('shape.level', 'standard'); }
            if (state === 'mixed') { seed('ai.feature.lens', false); seed('ai.feature.sweep', false); }
            if (state === 'acts-features') for (const f of FEATURE_GROUPS.acts) seed(`ai.feature.${f}`, false);
            if (state === 'project') seed('ai.feature.threads', false, 'project');
            if (state === 'profile-limit') seed('ai.feature.threads', false);
          }
          draw();
          if (!['minimal', 'standard'].includes(state)) ctx.root.querySelector('h1')?.focus({ preventScroll: true });
        },
        update: draw,
      };
    },
  });
})();
