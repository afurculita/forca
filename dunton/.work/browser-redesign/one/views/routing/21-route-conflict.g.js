// Destination first; red-budget cut: destination + Change are one control; duplicate placement sentence removed.
(() => {
  const R = AstraRouting, { button: b, actions: a, heading: h, dialog: box, E } = R;
  const states = [
    ['rest','Quiet'],['conflict','Conflicting explicit sources'],['same-profile','Two spaces, one Profile'],['cross-profile','Cross-Profile candidates'],
    ['unavailable','Unavailable candidate'],['low-confidence','Choose before Glance'],['chosen','Destination chosen'],['remember','Exact scope preview'],
    ['once','Opened once'],['cancelled','Cancelled'],['difficult','Destination became unavailable'],['save-failure','Rule not saved'],['saved','Rule saved; ready to open'],
  ].map(([id,label]) => ({id,label}));
  Dunton.view({ id:'21-route-conflict', variant:'g', name:'Destination sentence', states, quietState:'rest', taskState:'conflict',
    slot:{default:'dialog',rest:'band',once:'band',cancelled:'band'}, settings:['routes'], keys:['Escape'], shared:['astra.routing.js','astra.routing.css'],
    mount(ctx) {
      const pending=R.pending; R.pending=null;
      const m = { selected:pending?.space??'personal-general', item:pending?.item??R.ext(ctx), intent:pending?.mode, low:false, from:'conflict', site:R.safeURL(pending?.item?.url??R.ext(ctx).url).hostname, saved:false };
      let invoker = document.activeElement;
      const show = state => R.jump(ctx,state);
      const cancel = () => { if(ctx.summoned) ctx.close(); else { show('cancelled'); if(invoker?.isConnected) invoker.focus(); } };
      function render() {
        const s = ctx.state;
        if(['rest','once','cancelled'].includes(s)) {ctx.root.innerHTML=''; return;}
        let body;
        if(s === 'chosen') {
          body = `${h(b('change',`${R.destination(ctx,m.selected)} <small>Change space</small>`,`data-change-space aria-label="Change space: ${E(R.name(ctx,m.selected))}"`))}
            ${a(b('once','Open once',m.low?'':'data-preferred'), b('remember','Always this site…'), b('glance','Open in Glance',m.low?'data-preferred':''), b('cancel','Cancel'))}`;
        } else if(['remember','save-failure','saved'].includes(s)) {
          body = `${h(`https://${R.content(m.site)}`)}<p>Always open in ${R.destination(ctx,m.selected)} · New tab</p>
            <p class="rg-note">All paths. Other subdomains excluded.</p>
            <p class="rg-note" data-policy-source>${E(ctx.settings.explain('routes',{scope:'site',site:m.site}).text)}</p>
            ${s === 'save-failure' ? '<p role="status">Rule not saved. Nothing opened.</p>' : ''}
            ${a(b('back','Back'),b(m.saved?'once':'save',m.saved?'Open once':s === 'save-failure' ? 'Try again' : 'Save rule', `data-setting="routes" data-save-control aria-label="${m.saved?'Open once in '+E(R.name(ctx,m.selected)):'Where links open: Save rule'}"`),b('cancel','Cancel'))}`;
        } else if(s === 'difficult') {
          body = `${h('This space became unavailable')}<p>${R.destination(ctx,'halden-sso')}</p><p>Nothing opened. Choose another space or cancel.</p>${a(b('change','Change space'),b('cancel','Cancel'))}`;
        } else {
          const same = s === 'same-profile', low = s === 'low-confidence';
          const choices = low ? [m.selected] : same ? ['studio-halden','studio-runtime'] : s === 'unavailable' ? ['personal-general'] : ['studio-halden','personal-general'];
          const rule = ctx.data.rules.find(r=>r.site === m.site);
          body = `${h(low ? 'Choose a space for this link' : 'Choose a space. Nothing opens yet.')}<p>${R.content(m.item.url)}</p>
            ${s === 'unavailable' ? `<p>${R.destination(ctx,'halden-sso')} — Profile unavailable</p>` : ''}
            <div class="rg-options" data-choice-set>${choices.map((id,i)=>b(`choose:${id}`,`Choose ${R.destination(ctx,id)}${low ? '' : `<span class="rg-note"> · ${i ? 'Requested space' : `Site rule: ${E(rule?.site??m.site)}`}</span>`}`, `aria-label="Choose ${E(R.name(ctx,id))}"`)).join('')}</div>
            ${same ? '<p class="rg-note">Both share sign-ins, extensions and stored site data.</p>' : ''}${a(b('cancel','Cancel'))}`;
        }
        ctx.root.innerHTML = box(body);
      }
      R.trap(ctx);
      ctx.root.addEventListener('click',event=>{
        const el=event.target.closest('[data-act]'); if(!el)return;
        const act=el.dataset.act;
        if(act==='cancel')return cancel();
        if(act.startsWith('choose:')) {m.selected=act.slice(7);ctx.announce(`Selected ${R.name(ctx,m.selected)}. Nothing opened.`);return show(m.intent==='always'?'remember':'chosen');}
        if(act==='change')return show(m.from);
        if(act==='back')return show('chosen');
        if(act==='remember')return show('remember');
        if(act==='once')return R.openOnce(ctx,m.selected,m.item);
        if(act==='glance') { R.pending={space:m.selected,item:m.item,explicit:true};return R.go(ctx,'22-external-link','explicit-glance'); }
        if(act==='save') {
          if(!R.space(ctx,m.selected))return show('difficult');
          try {R.sitePolicy(ctx,m.site,m.selected);m.saved=true;el.dataset.act='once';el.textContent='Open once';el.setAttribute('aria-label',`Open once in ${R.name(ctx,m.selected)}`);ctx.announce('Rule saved. Open once when ready.');}catch {show('save-failure');}
        }
      },{signal:ctx.signal});
      ctx.settings.on('routes',()=>{const line=ctx.root.querySelector('[data-policy-source]');if(line)line.textContent=ctx.settings.explain('routes',{scope:'site',site:m.site}).text;const control=ctx.root.querySelector('[data-save-control]');if(control&&m.saved){m.saved=false;control.dataset.act='save';control.textContent='Save rule';control.setAttribute('aria-label','Where links open: Save rule');}});
      return { setState(s) { if(['conflict','same-profile','cross-profile','unavailable','low-confidence'].includes(s)) {m.from=s;m.low=s==='low-confidence';}
          m.saved=s==='saved';
          if(s==='remember' && !R.space(ctx,m.selected))m.selected='studio-halden';
          render(); if(!['rest','once','cancelled'].includes(s))R.focusHeading(ctx); }, update:render,
        onKey(key) {if(key==='Escape'){cancel();return true;}return false;}, unmount(){ invoker=null; } };
    }
  });
})();
