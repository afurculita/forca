// 51 · Astra: editable access document → bounded target picker → compact modal signature.
// A frozen target group is reviewed on the document before its modal signature; no modal target checklist.
(() => {
  const A=AstraRuns, VIEW='51-lease-grant';
  const states=[['quiet','No request'],['requested','Requested · read-only'],['requested-sending','Requested · may send'],
    ['fresh-grant','Fresh approval required'],['narrowed','One tab · five minutes'],['choose-tabs','Choose fewer tabs'],
    ['forty-targets','Forty requested targets'],['long-targets','Long target names'],['review','Final read-only approval'],
    ['review-sending','Final may-send approval'],['review-group','Final frozen group approval'],['granted','Granted'],
    ['denied','Denied'],['expired','Expired'],['revoked','Stopped mid-Run'],['grant-unknown','Grant acknowledgement unavailable'],
    ['targets-changed','Targets changed before approval']].map(([id,label])=>({id,label}));
  const isReview=s=>['review','review-sending','review-group'].includes(s);
  const isPicker=s=>['choose-tabs','forty-targets'].includes(s);
  const terminal=s=>['granted','expired','revoked','denied'].includes(s);
  function fresh(ctx,s) {
    const sending=ctx.runAccess!=='read-only', g=A.grant(ctx,sending);
    let requested=A.targetRows(ctx,g);
    if(s==='forty-targets'||s==='review-group')requested=A.allTargets(ctx,g);
    if(s==='long-targets')requested=A.allTargets(ctx,g).slice(6,8);
    return {g:{...g},sending,requested,selected:(s==='narrowed'?requested.slice(0,1):requested).map(t=>t.id??t.title),
      minutes:s==='narrowed'?5:15,lifetime:false,revision:requested.map(t=>`${t.id}|${t.title}|${t.url}`).join('\n')};
  }
  function expiry(ctx,minutes) {
    const [h,m]=ctx.clock.iso.slice(11,16).split(':').map(Number), total=h*60+m+minutes;
    return `${String(Math.floor(total/60)%24).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;
  }
  const chosen=d=>d.requested.filter(t=>d.selected.includes(t.id??t.title));
  const snapshot=(ctx,d)=>({...d.g,targetRows:chosen(d).map(t=>({...t})),tabs:chosen(d).map(t=>t.title),granted:ctx.clock.iso.slice(11,16),expires:expiry(ctx,Number(d.minutes)),useLimit:d.lifetime?'Until Run end':d.sending?'One read, fill and send per tab':'Read each page once'});
  Dunton.view({id:VIEW,variant:'g',name:'Review then sign',states,quietState:'quiet',taskState:'requested',
    slot:{default:'page',quiet:'overlay',review:'dialog','review-sending':'dialog','review-group':'dialog','grant-unknown':'dialog'},
    settings:[],shared:['astra.runs-leases.js'],keys:['Escape','Alt+Meta+Period','Control+Alt+Period'],
    mount(ctx){
      let input=null,state='',draft=null,edit=[],page=0,error='',invoker=null;
      const route=(s,focus='heading')=>{ A.grantTransfer={state:s,draft,focus}; ctx.go(VIEW,{variant:'g',state:s}); };
      const stop=()=>{A.approved=null;route('revoked');ctx.announce('Browser access stopped. Run notified.');};
      const valid=()=>chosen(draft).length>0&&Number.isInteger(Number(draft.minutes))&&Number(draft.minutes)>0&&Number(draft.minutes)<=15;
      const deny=()=>{A.approved=null;route('denied');ctx.announce('Access denied. Run notified.');};
      const remember=()=>{A.draft=draft;};
      function draw(focus=false){
        if(!A.enabled(ctx)){ctx.root.replaceChildren();A.clearAccess(ctx);A.approved=null;A.draft=null;return;}
        if(state==='quiet'){ctx.root.replaceChildren();A.clearAccess(ctx);return;}
        const g=snapshot(ctx,draft), f=A.facts(ctx,g), rows=chosen(draft), modal=isReview(state), picker=isPicker(state);
        ctx.root.dataset.agGrant=modal||state==='grant-unknown'?'dialog':'page';
        let title='Review browser access',body='';
        if(terminal(state)){
          title={granted:'Browser access allowed',denied:'Access denied by you',expired:'Access ended automatically',revoked:'Access stopped by you'}[state];
          body=state==='denied'?'<p>Run notified. No browser access was granted.</p>':`${A.identity(ctx,g)}${A.targets(ctx,g)}<p>Can: ${A.esc(g.scope)} · Until ${A.esc(g.expires)}</p><p>${state==='granted'?'Stop access at any time.':'Browser actions stopped. Run notified.'}</p>`;
          body+=`<div class="ag-actions">${state==='granted'?A.button('stop','Stop access'):''}${A.button(state==='denied'?'run':'activity',state==='denied'?'Back to Run':'View activity')}</div>`;
        } else if(state==='grant-unknown'){
          title='Cannot confirm browser access status';
          body=`<p>Do not approve again while the result is unknown.</p><div class="ag-actions">${A.button('stop','Stop access')}${A.button('check','Check status')}</div>`;
        } else if(modal){
          title='Allow browser access?';
          // Every identity and scope fact remains here; the whole frozen group's members were reviewed on the page.
          body=`${A.identity(ctx,g,true)}<div class="ag-targets">On ${rows.length>2?`${rows.length} reviewed tabs · ${A.content(f.space.name)}`:A.targets(ctx,g)}</div>
            <p>Can: ${draft.sending?(draft.lifetime?'Read, fill and send forms':'Read, fill and send once per tab'):draft.lifetime?'Read pages':`Read ${rows.length===1?'this page':'each page'} once`}.</p>
            <p>Until ${A.esc(g.expires)} or Run end.</p>
            <p>${draft.sending?'Each send needs approval.':'Sending needs separate approval.'} Passwords stay private. Stop anytime.</p>
            <div class="ag-actions">${A.button('deny','Deny')}${A.button('allow',draft.sending?'Allow access':draft.lifetime?'Allow reading':`Allow ${rows.length} ${rows.length===1?'read':'reads'}`)}</div>`;
        } else if(picker){
          title=`Choose fewer tabs · ${draft.requested.length} requested`;
          const shown=draft.requested.slice(page*5,page*5+5);
          body=`${A.identity(ctx,g,true)}<p>Can: ${A.esc(g.scope)}. New tabs are excluded.</p>
            <fieldset class="ag-picks"><legend>Requested tabs · ${edit.length} selected</legend>${shown.map(t=>`<label><input type="checkbox" data-target="${A.esc(t.id??t.title)}" ${edit.includes(t.id??t.title)?'checked':''}><span>${A.content(t.title)}<br>${A.content(t.url)}</span></label>`).join('')}</fieldset>
            <nav class="ag-actions" aria-label="Requested target pages">${page>0?A.button('previous','Previous 5'):''}${(page+1)*5<draft.requested.length?A.button('next','Next 5'):''}${A.button('clear','Clear selection')}</nav>
            <p>${edit.length?'Only these selected tabs will be reviewed.':'Choose at least one tab, or deny access.'}</p>
            <div class="ag-actions">${A.button('cancel-edit','Back without changes')}${A.button('use',`Use ${edit.length} ${edit.length===1?'tab':'tabs'}`,edit.length?'':'disabled')}${A.button('deny','Deny')}</div>`;
        } else {
          title=state==='fresh-grant'?'New browser access needs approval':state==='targets-changed'?'Requested tabs changed':'Review browser access';
          body=`${state==='fresh-grant'?'<p>Previous access ended. Nothing carries over.</p>':state==='targets-changed'?'<p>Nothing granted. Review the new target list before continuing.</p>':''}${A.identity(ctx,g)}
            <section aria-label="Requested access"><h2>On ${rows.length} ${rows.length===1?'tab':'tabs'} in ${A.content(f.space.name)}</h2>${A.targets(ctx,g)}
            ${A.button('choose','Choose fewer tabs')}<p>Can: ${A.esc(g.scope)}.</p>
            ${draft.sending?'<p>Each form send is reviewed separately before dispatch.</p>':''}
            <p>Passwords and sign-in data stay in the browser. Sending data and changing files need separate approval.</p></section>
            <label class="ag-duration">Minutes <input type="number" min="1" max="15" step="1" value="${A.esc(draft.minutes)}" aria-describedby="ag-duration-result" data-minutes></label>
            <fieldset class="ag-lifetime"><legend>Access lasts</legend><label><input type="radio" name="astra-access-lifetime" value="once" ${!draft.lifetime?'checked':''}>${draft.sending?'One read, fill and send per tab':'Read each page once'}</label><label><input type="radio" name="astra-access-lifetime" value="run" ${draft.lifetime?'checked':''}>Until this Run ends</label></fieldset>
            <p id="ag-duration-result" aria-live="polite">${valid()?`Access stops by ${A.esc(g.expires)}, or earlier when ${draft.lifetime?'the Run ends':draft.sending?'the reviewed actions finish':'these reads finish'}.`:'Choose 1–15 minutes and at least one tab.'}</p>
            ${error?`<p role="alert">${error}</p>`:''}
            <div class="ag-actions">${A.button('deny','Deny')}${A.button('review','Review approval',valid()?'':'disabled')}</div>`;
        }
        ctx.root.innerHTML=`<article class="ag-grant" data-ai-feature="runs" data-text-size="${A.esc(ctx.settings.get('text.size'))}"><h1 tabindex="-1">${title}</h1>${body}</article>`;
        if(['granted','grant-unknown'].includes(state)) A.setAccess(ctx,{grant:g,state:state==='granted'?'active':'unknown',onStop:stop,onDetails:()=>{ A.approved=g; ctx.go('52-lease-audit',{variant:'g',state:'granted'}); }});
        else A.clearAccess(ctx);
        if(focus)ctx.root.querySelector('h1')?.focus();
      }
      ctx.root.addEventListener('click',e=>{
        const b=e.target.closest('[data-act]');if(!b)return;
        const act=b.dataset.act;
        if(act==='choose'){remember();route('choose-tabs');}
        if(act==='clear'){edit=[];draw();ctx.root.querySelector('[data-act="clear"]')?.focus();}
        if(act==='previous'||act==='next'){page+=act==='next'?1:-1;draw();ctx.root.querySelector('legend')?.scrollIntoView({block:'nearest'});ctx.root.querySelector('[data-target]')?.focus();}
        if(act==='cancel-edit'){route(draft.sending?'requested-sending':'requested','choose');}
        if(act==='use'&&edit.length){draft.selected=[...edit];remember();route(draft.sending?'requested-sending':'requested','choose');}
        if(act==='deny')deny();
        if(act==='review'&&valid()){remember();invoker=b;route(draft.sending?'review-sending':chosen(draft).length>2?'review-group':'review');}
        if(act==='allow'&&valid()){
          const current=A.allTargets(ctx,draft.g), changed=draft.requested.some(t=>{const now=current.find(v=>(v.id??v.title)===(t.id??t.title));return !now||now.title!==t.title||now.url!==t.url;});
          if(changed){route('targets-changed');return;}
          A.approved=snapshot(ctx,draft);route('granted');ctx.announce(`Browser access allowed until ${A.approved.expires}.`);
        }
        if(act==='stop')stop();
        if(act==='check'){ctx.announce('Still unable to confirm. Do not approve again.');}
        if(act==='activity'){ A.approved=snapshot(ctx,draft);ctx.go('52-lease-audit',{variant:'g',state:state==='granted'?'granted':state==='expired'?'received-expired':'received-stopped'}); }
        if(act==='run')ctx.go('17d-run-review');
      },{signal:ctx.signal});
      ctx.root.addEventListener('change',e=>{
        if(e.target.matches('[data-target]')){const id=e.target.dataset.target;edit=e.target.checked?[...new Set([...edit,id])]:edit.filter(v=>v!==id);const idFocus=id;draw();[...ctx.root.querySelectorAll('[data-target]')].find(el=>el.dataset.target===idFocus)?.focus();}
        if(e.target.name==='astra-access-lifetime'){draft.lifetime=e.target.value==='run';remember();draw();ctx.root.querySelector(`[value="${draft.lifetime?'run':'once'}"]`)?.focus();}
      },{signal:ctx.signal});
      ctx.root.addEventListener('input',e=>{
        if(!e.target.matches('[data-minutes]'))return;draft.minutes=e.target.value;remember();
        const p=ctx.root.querySelector('#ag-duration-result');p.textContent=valid()?`Access stops by ${expiry(ctx,Number(draft.minutes))}, or when ${draft.lifetime?'the Run ends':'the approved work finishes'}.`:'Choose a whole number from 1 to 15 minutes.';
        ctx.root.querySelector('[data-act="review"]').disabled=!valid();
      },{signal:ctx.signal});
      ctx.root.addEventListener('keydown',e=>{
        if(!(isReview(state)||state==='grant-unknown')||e.key!=='Tab')return;
        const buttons=[...ctx.root.querySelectorAll('button:not([disabled])')],i=buttons.indexOf(document.activeElement);
        if(i<0||(!e.shiftKey&&i===buttons.length-1)||(e.shiftKey&&i===0)){e.preventDefault();buttons[e.shiftKey?buttons.length-1:0]?.focus();}
      },{signal:ctx.signal});
      return{setState(s){
        if(input===s){draw();return;}input=s;state=s;
        const transfer=A.grantTransfer?.state===s?A.grantTransfer:null;
        draft=transfer?transfer.draft:fresh(ctx,s); A.grantTransfer=null;
        edit=[...draft.selected];page=0;remember();draw(!!transfer||isReview(s)||s==='grant-unknown');
        if(transfer?.focus==='choose')ctx.root.querySelector('[data-act="choose"]')?.focus();
      },update(){const active=document.activeElement,minutes=active?.matches?.('[data-minutes]');draw();if(minutes)ctx.root.querySelector('[data-minutes]')?.focus();},
      onKey(k){if(!A.enabled(ctx)||state==='quiet')return false;if(k==='Escape'&&state==='grant-unknown'){ctx.announce('Access status remains unknown. Stop access is available.');return true;}if(k==='Escape'&&!terminal(state)){deny();return true;}if(k.includes('Period')&&['granted','grant-unknown'].includes(state)){stop();return true;}return false;},
      unmount(){A.clearAccess(ctx);if(invoker?.isConnected)invoker.focus();}};
    }
  });
})();
