// Arrival · Astra g: a working first tab, then one pre-answered frame question.
(() => {
  const A = AstraArrival, esc = DuntonKit.esc;
  const ID = '00-first-run', ASK = 'arrival-g-first-run';
  const STATES = [
    { id: 'first-paint', label: 'First paint · Shape offered', tabSet: 'one' },
    { id: 'quiet', label: 'Quiet · offers consumed', tabSet: 'one' },
    { id: 'shape', label: 'Shape offered' },
    { id: 'shape-projects', label: 'Projects chosen · considering Answers' },
    { id: 'import-offered', label: 'Import offered beside Shape' },
    { id: 'import-declined', label: 'Import declined permanently' },
    { id: 'frame', label: 'Frame offered' },
    { id: 'difficult', label: 'Difficult · frame with forty tabs', tabSet: 'month3' },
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
    states: STATES, slot: 'page', quietState: 'first-paint', taskState: 'frame',
    frames: ['strip', 'vtabs', 'onerow', 'sidebar'], settings: ['shape.level', 'ai.answers', 'frame'],
    keys: ['Escape'], shared: ['astra.arrival.js', 'astra.arrival.css'],
    mount(ctx) {
      let initialized = false, page = null, draft = 'minimal', preview = null;
      let priorState = null;
      const initialProfile = ctx.data.firstRun.profiles[0];
      const flag = A.offers.get(initialProfile) || { consumed: false, importDeclined: false };
      A.offers.set(initialProfile, flag);
      const focusHeading = () => ctx.root.querySelector('h1')?.focus();
      const profileName = () => DuntonKit.short(ctx.profile);
      const defaultDraft = () => ctx.settings.get('ai.answers') ? 'projects-and-ai' : ctx.settings.get('shape.level');
      const go = state => ctx.go(ID, { variant: 'g', state });
      const leave = () => {
        flag.consumed = true; flow.leave(); ctx.shell.asks.release(ASK); ctx.shell.previewFrame(null);
        go('quiet'); ctx.shell.address.focus();
      };
      const flow = A.importFlow(ctx, { done: leave, profileId: initialProfile });
      function shape() {
        const levels = ctx.settings.values('shape.level');
        const source = ctx.settings.explain('shape.level', { scope: 'profile' });
        const answers = ctx.settings.explain('ai.answers', { scope: 'profile' });
        const intro = `<p class="ag-address"><span data-heft="content">${esc(profileName())}</span> Profile</p>${A.heading('Make Dunton yours')}`;
        ctx.root.innerHTML = A.wrap(intro + '<div class="ag-shape-place"></div>', 'Make Dunton yours');
        const place = ctx.aiTurnOnPlace('shape-question');
        place.setAttribute('data-setting-row', draft === 'projects-and-ai' ? 'ai.answers' : 'shape.level');
        place.innerHTML = `<p class="ag-meta">${esc(draft === 'projects-and-ai' ? answers.text : source.text)}</p><fieldset class="ag-shape-choices" data-setting-row="shape.level" data-choice-set>
          <legend class="sr-only">How much Dunton shows</legend>
          ${levels.map(o => `<label><input type="radio" name="arrival-shape" value="${o.value}" data-focus="shape-${o.value}" data-setting="shape.level" aria-label="${esc(o.label)}" ${draft === o.value ? 'checked' : ''}><span>${esc(o.label)}${o.value === 'standard' ? '<small>Projects keep work together.</small>' : ''}</span></label>`).join('')}
          <label data-shape="projects-and-ai" data-setting-row="ai.answers"><input type="radio" name="arrival-shape" value="projects-and-ai" data-focus="shape-ai" data-setting="ai.answers" aria-label="Projects and AI" ${draft === 'projects-and-ai' ? 'checked' : ''}><span>Projects and AI<small>Replies when asked. Nothing works on its own.</small></span></label>
          </fieldset><div class="ag-actions"><button type="button" class="dk-btn dk-primary" data-arrival="choose-frame" data-setting="${draft === 'projects-and-ai' ? 'ai.answers' : 'shape.level'}" aria-label="Choose frame — ${draft === 'projects-and-ai' ? 'turn on answers' : draft === 'standard' ? 'show Projects' : 'just a browser'}">Choose frame</button>${A.button('keep-browsing', 'Keep browsing')}</div>
          ${flag.importDeclined ? '' : `<div class="ag-actions ag-import-offer">${A.button('import', 'Import from another browser')}${A.button('decline-import', 'No thanks')}</div>`}`;
        ctx.root.querySelector('.ag-shape-place').append(place);
      }
      function frame() {
        const ex = ctx.settings.explain('frame', { scope: 'browser' });
        const options = ctx.settings.values('frame');
        const order = ['sidebar', 'vtabs', 'strip', 'onerow'];
        ctx.root.innerHTML = A.wrap(`<p class="ag-address">Browser default</p>${A.heading('Where should your tabs go?')}
          <fieldset class="ag-frames" data-choice-set data-setting-row="frame"><legend class="sr-only">Browser frame</legend>
          ${order.map(value => {
            const o = options.find(x => x.value === value);
            return `<label data-frame-choice="${value}"><span class="ag-frame-picture" data-heft="picture" aria-hidden="true"><svg viewBox="0 0 92 55"><rect x="1" y="1" width="90" height="53" rx="3"/>${drawings[value]}</svg></span>
              <span><input type="radio" name="arrival-frame" value="${value}" data-focus="frame-${value}" data-setting="frame" aria-label="Browser frame: ${esc(o.label)}" ${ex.value === value ? 'checked' : ''}>${esc(o.label)}</span></label>`;
          }).join('')}<p class="ag-meta">${esc(ex.text)}</p></fieldset>
          <div class="ag-actions">${A.button('keep-browsing', 'Start browsing', true)}${A.button('keep-browsing', ex.stored === undefined ? 'Decide later' : 'Keep this frame')}</div>`, 'Browser frame');
      }
      function draw() {
        if (flow.active()) return flow.update();
        if (page === 'quiet' || flag.consumed || (ctx.ask && ctx.ask !== ASK)) { ctx.root.replaceChildren(); return; }
        A.preserve(ctx, () => page === 'frame' || page === 'difficult' ? frame() : shape());
      }
      function commitShape() {
        const values = { 'shape.level': draft === 'minimal' ? 'minimal' : 'standard', 'ai.answers': draft === 'projects-and-ai', 'ai.acts': false };
        const changed = Object.entries(values).filter(([id, value]) => ctx.settings.explain(id, { scope: 'profile' }).value !== value);
        const before = changed.map(([id]) => [id, ctx.settings.explain(id, { scope: 'profile' }).stored]);
        for (const [id, value] of changed) ctx.settings.set(id, value, { scope: 'profile', silent: true });
        go('frame'); focusHeading();
        if (changed.length) ctx.toast(`Shape for ${profileName()} updated`, { undo() {
          for (const [id, value] of before) value === undefined ? ctx.settings.reset(id, { scope: 'profile', silent: true }) : ctx.settings.set(id, value, { scope: 'profile', silent: true });
          draft = defaultDraft(); go('shape'); focusHeading(); setTimeout(focusHeading, 0);
          ctx.announce(`Previous shape restored for ${profileName()}.`);
        } });
        ctx.announce(`Shape chosen for ${profileName()}. Choose a browser frame, or start browsing.`);
      }
      ctx.root.addEventListener('click', e => {
        const act = e.target.closest('[data-arrival]')?.dataset.arrival;
        if (act === 'choose-frame') commitShape();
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
        if (e.target.name === 'arrival-frame') {
          preview = null; ctx.shell.previewFrame(null);
          ctx.settings.set('frame', e.target.value, { scope: 'browser', toast: `Browser frame: ${ctx.settings.labelOf('frame', e.target.value)} · Browser default` });
          ctx.announce(`Browser frame: ${ctx.settings.labelOf('frame', e.target.value)}. Browser default.`);
        }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerover', e => {
        const label = e.target.closest('[data-frame-choice]');
        if (label && !label.contains(e.relatedTarget)) { preview = label.dataset.frameChoice; ctx.shell.previewFrame(preview); }
      }, { signal: ctx.signal });
      ctx.root.addEventListener('pointerout', e => {
        const label = e.target.closest('[data-frame-choice]');
        if (label && !label.contains(e.relatedTarget)) { preview = null; ctx.shell.previewFrame(null); }
      }, { signal: ctx.signal });
      for (const id of ['shape.level', 'ai.answers', 'frame']) ctx.settings.on(id, () => { if (!preview) draw(); });
      return {
        setState(state) {
          if (!initialized) {
            initialized = true;
            const general = ctx.data.spaces.find(s => s.profile === initialProfile && !s.project);
            if (general && ctx.space.id !== general.id) ctx.shell.spaces.activate(general.id);
            draft = defaultDraft();
          }
          page = state;
          if (state === 'shape-projects' && priorState !== state) {
            ctx.settings.set('shape.level', 'standard', { scope: 'profile', silent: true });
            draft = defaultDraft();
          }
          priorState = state;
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
          if (combo === 'Escape' && preview) { preview = null; ctx.shell.previewFrame(null); return true; }
          if (combo === 'Escape' && !flow.active() && ctx.root.contains(document.activeElement)) { leave(); return true; }
          return false;
        },
        unmount() { flag.consumed = true; ctx.shell.asks.release(ASK); ctx.shell.previewFrame(null); },
      };
    },
  });
})();
