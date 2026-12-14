// Arrival · Astra g: a working first tab, then one pre-answered frame question.
// UX build 4 (founder, 2026-10-31: "Projects are subtle, never a mode"): the first question asks only whether a model
// answers. It never asks about Projects: a space with no Project is a plain browser, and "Make this a Project…" starts one.
(() => {
  const A = AstraArrival, esc = DuntonKit.esc;
  const ID = '00-first-run', ASK = 'arrival-g-first-run';
  const STATES = [
    { id: 'first-paint', label: 'First paint · Answers offered', tabSet: 'one' },
    { id: 'quiet', label: 'Quiet · offers consumed', tabSet: 'one' },
    { id: 'shape', label: 'Answers offered' },
    { id: 'import-offered', label: 'Import offered beside Answers' },
    { id: 'import-declined', label: 'Import declined permanently' },
    { id: 'layout', label: 'Layout offered' },
    { id: 'difficult', label: 'Difficult · layout with forty tabs', tabSet: 'month3' },
    ...A.IMPORT_STATES,
  ];
  const drawings = {
    sidebar: '<path d="M21 6v43M5 17h12M5 23h12M5 29h12"/>',
    vtabs: '<path d="M0 13h92M25 13v42M5 21h15M5 29h15M5 37h15"/>',
    strip: '<path d="M0 13h92M0 23h92M24 0v13M47 0v13M70 0v13"/>',
    onerow: '<path d="M0 14h92M23 0v14M66 0v14"/>',
  };
  Dunton.view({
    id: ID, variant: 'g', name: 'One question, then browse', familiar: 'chrome',
    states: STATES, slot: 'page', quietState: 'first-paint', taskState: 'layout',
    layouts: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['ai.answers', 'layout'],
    keys: ['Escape'], shared: ['astra.arrival.js', 'astra.arrival.css'],
    mount(ctx) {
      let initialized = false, page = null, draft = 'off', preview = null;
      const initialProfile = ctx.data.firstRun.profiles[0];
      const flag = A.offers.get(initialProfile) || { consumed: false, importDeclined: false };
      A.offers.set(initialProfile, flag);
      const focusHeading = () => ctx.root.querySelector('h1')?.focus();
      const profileName = () => DuntonKit.short(ctx.profile);
      const defaultDraft = () => (ctx.settings.get('ai.answers') ? 'answers' : 'off');
      const go = state => ctx.go(ID, { variant: 'g', state });
      const leave = () => {
        flag.consumed = true; flow.leave(); ctx.shell.asks.release(ASK); ctx.shell.previewLayout(null);
        go('quiet'); ctx.shell.address.focus();
      };
      const flow = A.importFlow(ctx, { done: leave, profileId: initialProfile });
      function shape() {
        const answers = ctx.settings.explain('ai.answers', { scope: 'profile' });
        const intro = `<p class="ag-address"><span data-heft="content">${esc(profileName())}</span> Profile</p>${A.heading('Make Dunton yours')}`;
        ctx.root.innerHTML = A.wrap(intro + '<div class="ag-shape-place"></div>', 'Make Dunton yours');
        const place = ctx.aiTurnOnPlace('shape-question');
        place.setAttribute('data-setting-row', 'ai.answers');
        place.innerHTML = `<p class="ag-meta">${esc(answers.text)}</p><fieldset class="ag-shape-choices" data-setting-row="ai.answers" data-choice-set>
          <legend class="sr-only">Should a model answer when you ask?</legend>
          <label><input type="radio" name="arrival-shape" value="off" data-focus="shape-off" data-setting="ai.answers" aria-label="Off" ${draft === 'off' ? 'checked' : ''}><span>Off<small>Nothing reads your pages and nothing replies.</small></span></label>
          <label><input type="radio" name="arrival-shape" value="answers" data-focus="shape-answers" data-setting="ai.answers" aria-label="Answers" ${draft === 'answers' ? 'checked' : ''}><span>Answers<small>Replies when asked. Nothing works on its own.</small></span></label>
          </fieldset><div class="ag-actions">${A.button('keep-browsing', 'Keep browsing')}<button type="button" class="dk-btn dk-primary" data-arrival="choose-layout" data-setting="ai.answers" aria-label="Choose layout — ${draft === 'answers' ? 'turn on answers' : 'answers off'}">Choose layout</button></div>
          ${flag.importDeclined ? '' : `<div class="ag-actions ag-import-offer">${A.button('import', 'Import from another browser')}${A.button('decline-import', 'No thanks')}</div>`}`;
        ctx.root.querySelector('.ag-shape-place').append(place);
      }
      function layoutQuestion() {
        const ex = ctx.settings.explain('layout', { scope: 'browser' });
        const options = ctx.settings.values('layout');
        const order = ['sidebar', 'vtabs', 'strip', 'onerow'];
        ctx.root.innerHTML = A.wrap(`<p class="ag-address">Browser default</p>${A.heading('Where should your tabs go?')}
          <fieldset class="ag-layouts" data-choice-set data-setting-row="layout"><legend class="sr-only">Layout</legend>
          ${order.map(value => {
            const o = options.find(x => x.value === value);
            return `<label data-layout-choice="${value}"><span class="ag-layout-picture" data-heft="picture" aria-hidden="true"><svg viewBox="0 0 92 55"><rect x="1" y="1" width="90" height="53" rx="3"/>${drawings[value]}</svg></span>
              <span><input type="radio" name="arrival-layout" value="${value}" data-focus="layout-${value}" data-setting="layout" aria-label="Layout: ${esc(o.label)}" ${ex.value === value ? 'checked' : ''}>${esc(o.label)}</span></label>`;
          }).join('')}<p class="ag-meta">${esc(ex.text)}</p></fieldset>
          <div class="ag-actions">${A.button('keep-browsing', ex.stored === undefined ? 'Decide later' : 'Keep this layout')}${A.button('keep-browsing', 'Start browsing', true)}</div>`, 'Layout');
      }
      function draw() {
        if (flow.active()) return flow.update();
        if (page === 'quiet' || flag.consumed || (ctx.ask && ctx.ask !== ASK)) { ctx.root.replaceChildren(); return; }
        A.preserve(ctx, () => page === 'layout' || page === 'difficult' ? layoutQuestion() : shape());
      }
      function commitShape() {
        const values = { 'ai.answers': draft === 'answers' };
        const changed = Object.entries(values).filter(([id, value]) => ctx.settings.explain(id, { scope: 'profile' }).value !== value);
        const before = changed.map(([id]) => [id, ctx.settings.explain(id, { scope: 'profile' }).stored]);
        for (const [id, value] of changed) ctx.settings.set(id, value, { scope: 'profile', silent: true });
        go('layout'); focusHeading();
        if (changed.length) ctx.toast(`Answers ${draft === 'answers' ? 'on' : 'off'} for ${profileName()}`, { undo() {
          for (const [id, value] of before) value === undefined ? ctx.settings.reset(id, { scope: 'profile', silent: true }) : ctx.settings.set(id, value, { scope: 'profile', silent: true });
          draft = defaultDraft(); go('shape'); focusHeading(); setTimeout(focusHeading, 0);
          ctx.announce(`Answers restored for ${profileName()}.`);
        } });
        ctx.announce(`Answers ${draft === 'answers' ? 'on' : 'off'} for ${profileName()}. Choose a layout, or start browsing.`);
      }
      ctx.root.addEventListener('click', e => {
        const act = e.target.closest('[data-arrival]')?.dataset.arrival;
        if (act === 'choose-layout') commitShape();
        else if (act === 'keep-browsing') leave();
        else if (act === 'decline-import') {
          flag.importDeclined = true; draw();
          ctx.root.querySelector('[data-arrival="keep-browsing"]')?.focus(); ctx.announce('Import offer dismissed.');
        } else if (act === 'import') {
          flag.consumed = true; ctx.shell.asks.release(ASK); go('source'); focusHeading();
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('change', e => {
        if (e.target.name === 'arrival-shape') { draft = e.target.value; draw(); }
        if (e.target.name === 'arrival-layout') {
          preview = null; ctx.shell.previewLayout(null);
          ctx.settings.set('layout', e.target.value, { scope: 'browser', toast: `Layout: ${ctx.settings.labelOf('layout', e.target.value)} · Browser default` });
          ctx.announce(`Layout: ${ctx.settings.labelOf('layout', e.target.value)}. Browser default.`);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerover', e => {
        const label = e.target.closest('[data-layout-choice]');
        if (label && !label.contains(e.relatedTarget)) { preview = label.dataset.layoutChoice; ctx.shell.previewLayout(preview); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerout', e => {
        const label = e.target.closest('[data-layout-choice]');
        if (label && !label.contains(e.relatedTarget)) { preview = null; ctx.shell.previewLayout(null); }
      }, { signal: ctx.signal });
      for (const id of ['ai.answers', 'layout']) ctx.settings.on(id, () => { if (!preview) draw(); });
      return {
        setState(state) {
          if (!initialized) {
            initialized = true;
            const general = ctx.data.spaces.find(s => s.profile === initialProfile && !s.project);
            if (general && ctx.space.id !== general.id) ctx.shell.spaces.activate(general.id);
            draft = defaultDraft();
          }
          page = state;
          if (state === 'import-declined') flag.importDeclined = true;
          if (A.IMPORT_STATES.some(s => s.id === state)) { ctx.shell.asks.release(ASK); flow.setState(state); return; }
          flow.leave();
          if (state !== 'quiet' && !flag.consumed) ctx.shell.asks.claim(ASK); else ctx.shell.asks.release(ASK);
          draw();
          if (state === 'first-paint') ctx.shell.address.focus();
        },
        update() { if (!preview) draw(); },
        onKey(combo) {
          if (flow.onKey(combo)) return true;
          if (combo === 'Escape' && preview) { preview = null; ctx.shell.previewLayout(null); return true; }
          if (combo === 'Escape' && !flow.active() && ctx.root.contains(document.activeElement)) { leave(); return true; }
          return false;
        },
        unmount() { flag.consumed = true; ctx.shell.asks.release(ASK); ctx.shell.previewLayout(null); },
      };
    },
  });
})();
