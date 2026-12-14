// 50 · Astra: one access record, followed by the temporary browser lifecycle.
(() => {
  const A = AstraRuns;
  const states = [
    ['quiet','No session'], ['requested','Requested'], ['created','Created'], ['disposable','Disposable · active'],
    ['restricted','Restricted · read-only'], ['restricted-sending','Restricted · may send'], ['inspected','Inspect disposable browser'],
    ['inspected-restricted','Inspect approved tabs'], ['inspected-sending','Inspect may-send access'], ['terminated','Terminated by you'], ['destroyed','Destroyed after Run'],
    ['denied','Denied · never ambient'], ['cleanup-failed','Run ended · cleanup failed'], ['stop-unknown','Stop unconfirmed'],
  ].map(([id,label]) => ({id,label}));
  Dunton.view({ id:'50-run-context', variant:'g', name:'Access record', slot:'page', states,
    quietState:'quiet', taskState:'disposable', settings:[], shared:['astra.runs-leases.js'],
    keys:['Escape','Alt+Meta+Period','Control+Alt+Period'],
    mount(ctx) {
      let state = '', previous = '';
      const sending = () => ctx.runAccess !== 'read-only'; // follows Run access: read-only (the default, Dunton.RUN_ACCESS_DEFAULT) or may send
      const go = s => { state = s; draw(); ctx.root.querySelector('h1')?.focus(); };
      const leave = () => ctx.go('17d-run-review');
      const stop = () => { A.approved = null; go('terminated'); ctx.announce('Browser session ended. Temporary data deleted. Run notified.'); };
      function draw() {
        if (!A.enabled(ctx)) { ctx.root.replaceChildren(ctx.contentRegion('web-page',{tabId:ctx.shell.tabs.activeId()})); A.clearAccess(ctx); A.approved=null; return; }
        const g = A.approved ?? A.grant(ctx,sending()), restricted = ['restricted','restricted-sending','inspected-restricted','inspected-sending','stop-unknown'].includes(state);
        const inspect = state.startsWith('inspected');
        const live = ['requested','created','disposable','restricted','restricted-sending','inspected','inspected-restricted','inspected-sending','stop-unknown'].includes(state);
        const f = A.facts(ctx,g);
        if (restricted) A.setAccess(ctx,{grant:g,state:state === 'stop-unknown' ? 'unknown' : 'active',onStop:stop,onDetails:() => { A.approved=g; ctx.go('52-lease-audit',{variant:'g',state:'granted'}); },runWindow:g.run});
        else ctx.shell.status({leaseShown:false,runWindow:live?g.run:null});
        let title='Browser activity', body='';
        if (state === 'quiet') body=`<p>No browser session is open.</p>${A.button('run','Back to Run')}`;
        else if (['terminated','destroyed'].includes(state)) {
          title=state === 'terminated'?'Browser session ended by you':'Browser session ended';
          body=`${A.identity(ctx,g)}<p>Temporary browser data deleted. Run notified.</p><p>Your tabs and sign-ins are unchanged. Run outputs remain available.</p>${A.button('run','Back to Run')}`;
        } else if (state === 'denied') {
          title='Browser access refused';
          const other=ctx.data.spaces.find(s=>s.id==='studio-runtime');
          body=`${A.identity(ctx,g)}<p>This Run cannot open tabs in ${A.content(other.name)}.</p><p>Only the approved tabs are available.</p>${A.button('run','Back to Run')}`;
        } else if (state === 'cleanup-failed') {
          title='Run ended. Browser cleanup failed.';
          body=`${A.identity(ctx,g)}<p>Browser actions blocked. Temporary data may remain.</p><div class="ag-actions">${A.button('cleanup','Try deleting temporary data')}${A.button('run','Back to Run')}</div>`;
        } else if (state === 'stop-unknown') {
          title='Cannot confirm browser access has stopped';
          body=`${A.identity(ctx,g)}${A.targets(ctx,g)}<p>Can: ${A.esc(g.scope)} · Until ${A.esc(g.expires)}</p>${A.button('stop','Stop access')}`;
        } else {
          title=inspect?'Run browser · Viewing only':restricted?'Run browser · Approved tabs only':'Run browser · No Profile';
          body=A.identity(ctx,g);
          if (restricted) body+=`<p>On ${A.content(f.space.name)} · Profile ${A.content(f.profile.name)}</p>${A.targets(ctx,g)}<p>Can: ${A.esc(g.scope)} · Until ${A.esc(g.expires)}</p>`;
          else body+=`<p>Can: Read and open public pages · Until this Run ends.</p><p>${state==='requested'?'Preparing a temporary browser. No access to your tabs.':state==='created'?'Temporary browser ready. Nothing opened yet.':'Browser data is deleted when this session ends.'}</p>`;
          body+=`<div class="ag-actions">${inspect?A.button('back','Back to activity'):!['requested','created'].includes(state)?A.button('inspect','Inspect browser'):''}${A.button('stop',restricted?'Stop access':'End browser session')}</div>`;
          if (inspect) body+='<div class="ag-inspection" tabindex="0" aria-label="Page inspection · viewing only"></div>';
          else if(state==='disposable') body+=`${A.targets(ctx,{...g,tabs:[g.tabs[0]]})}<p>${A.button('review','Review browser access')}</p>`;
        }
        ctx.root.innerHTML=`<article class="ag-context" data-ai-feature="runs" data-text-size="${A.esc(ctx.settings.get('text.size'))}"><h1 tabindex="-1">${title}</h1>${body}</article>`;
        if (inspect) {
          const target=A.targetRows(ctx,g)[0];
          const region=ctx.contentRegion('article',{site:target.site,title:target.title,url:target.url});
          ctx.root.querySelector('.ag-inspection').append(region);
        }
      }
      ctx.root.addEventListener('click',e=>{
        const act=e.target.closest('[data-act]')?.dataset.act;
        if(act==='run')leave();
        if(act==='stop')stop();
        if(act==='cleanup'){ go('destroyed'); ctx.announce('Temporary data deleted.'); }
        if(act==='inspect'){previous=state; go(state.startsWith('restricted')?(sending()?'inspected-sending':'inspected-restricted'):'inspected');}
        if(act==='back')go(previous||(state==='inspected-sending'?'restricted-sending':state==='inspected-restricted'?'restricted':'disposable'));
        if(act==='review')ctx.go('51-lease-grant',{variant:'g',state:'requested'});
      },{signal:ctx.signal});
      return {setState(s){if(state===s)return; state=s; draw();},update:draw,
        onKey(k){if(!A.enabled(ctx))return false;if(k==='Escape' && state.startsWith('inspected')){go(previous||(state==='inspected-sending'?'restricted-sending':state==='inspected-restricted'?'restricted':'disposable'));ctx.root.querySelector('[data-act="inspect"]')?.focus();return true;}
          if(k.includes('Period') && ['requested','created','disposable','restricted','restricted-sending','inspected','inspected-restricted','inspected-sending','stop-unknown'].includes(state)){stop();return true;}return false;},
        unmount(){A.clearAccess(ctx);}};
    }
  });
})();
