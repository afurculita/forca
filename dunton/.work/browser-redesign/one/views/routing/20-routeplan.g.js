// Route resolution: inherited and deliberately named openings leave no routing surface.
(() => {
 const R=AstraRouting,{button:b,actions:a,heading:h,E}=R;
 const states=[['rest','Quiet inherited navigation'],['inherited','Inherited source space'],['deliberate','Deliberate named space'],['rule-selected','Rule-selected destination'],['general','General external fallback'],['hazard','Embedded credentials refused'],['unsafe-scheme','Unsafe scheme refused'],['guest','Advisory guest preview'],['session','Sign-in after space selection'],['session-unavailable','Sign-in unavailable'],['conflict','Explicit-source conflict'],['no-destination','No usable destination'],['deferred','Context selected; temporary placement'],['resolution-failure','Resolution failed'],['difficult','Destination unavailable'],['handoff-failure','Opening failed']].map(([id,label])=>({id,label}));
 states.push({id:'suggested',label:'Suggested space',needsAI:'answers'},{id:'run-target',label:'Restricted Run target',needsAI:'acts'},{id:'provider',label:'Provider Thread continuation',needsAI:'answers'},{id:'provider-reference',label:'Reference-only continuation',needsAI:'answers'});
 Dunton.view({id:'20-routeplan',variant:'g',name:'Resolve, then open',states,quietState:'rest',taskState:'hazard',slot:{default:'band',hazard:'dialog','unsafe-scheme':'dialog',session:'dialog','session-unavailable':'dialog',conflict:'dialog','no-destination':'dialog',deferred:'dialog','resolution-failure':'dialog',difficult:'dialog','handoff-failure':'dialog',suggested:'overlay','run-target':'overlay',provider:'overlay','provider-reference':'overlay',guest:'overlay'},keys:['Escape'],shared:['astra.routing.js','astra.routing.css'],
 mount(ctx){
  const item=ctx.data.views['studio-halden'].find(x=>x.site==='onfido');
  let signIn='si-admin';
  const show=s=>R.jump(ctx,s),close=()=>ctx.close();
  function render(){
   const s=ctx.state;let body='';
   if(['rest','inherited','deliberate'].includes(s)){ctx.root.innerHTML='';return;}
   if(s==='suggested'&&!ctx.ai.on('sweep')||s==='run-target'&&!ctx.ai.on('runs')||['provider','provider-reference'].includes(s)&&!ctx.ai.on('provider')){ctx.root.innerHTML='';return;}
   if(s==='rule-selected'||s==='general'){
    if(s==='general'&&!R.general(ctx)){ctx.root.innerHTML=`<div class="rg-band"><p>No General space is available.</p>${b('choose','Choose a space')}</div>`;return;}
    ctx.root.innerHTML=`<div class="rg-band"><p>${s==='general'?`From ${R.content(R.ext(ctx).app)} → ${R.destination(ctx,R.general(ctx))} · No saved rule`:`Opened in ${R.destination(ctx,'studio-halden')} · Saved rule`}</p>${a(b('receipt','Why here?'))}</div>`;return;
   }
   if(s==='hazard')body=`${h('This link includes a password')}<p>Nothing opened.</p><p>https://${R.content(item.url)}</p>${a(b('sanitized','Open without the embedded password'),b('cancel','Cancel'))}`;
   else if(s==='unsafe-scheme')body=`${h('This kind of link cannot open from another app')}${a(b('cancel','Cancel'))}`;
   else if(s==='session'){
    const options=ctx.data.signInsByProfile.studio;
    body=`${h(`Open in ${R.destination(ctx,'studio-halden')}`)}<p><label for="routing-g-sign-in">Use sign-in </label><select id="routing-g-sign-in">${options.map(o=>`<option value="${E(o.id)}" ${o.id===signIn?'selected':''}>${E(o.name)}</option>`).join('')}</select></p><p class="rg-note">Redirects and child tabs keep their source sign-in.</p>${a(b('sign-in-open','Open once'),b('cancel','Cancel'))}`;
   }else if(s==='session-unavailable')body=`${h('That sign-in is unavailable')}<p>${R.destination(ctx,'studio-halden')} · Nothing opened.</p>${a(b('sign-in-choose','Choose a sign-in'),b('cancel','Cancel'))}`;
   else if(s==='conflict')body=`${h('Two destinations disagree')}<p>${R.destination(ctx,'studio-halden')} · Site rule</p><p>${R.destination(ctx,'personal-general')} · Requested space</p>${a(b('choose','Choose a space'),b('cancel','Cancel'))}`;
   else if(s==='no-destination'||s==='difficult')body=`${h(s==='difficult'?'This destination became unavailable':'No space is available')}<p>${R.destination(ctx,'halden-sso')} · Profile unavailable.</p>${a(b('spaces','Manage spaces'),b('cancel','Cancel'))}`;
   else if(s==='deferred')body=`${h(R.destination(ctx,'personal-general'))}${a(b('glance','Open in Glance'),b('scratch','Open in Scratch'),b('cancel','Cancel'))}`;
   else if(s==='resolution-failure'||s==='handoff-failure')body=`${h(s==='resolution-failure'?'Could not check where this link should open':'Could not open in that session')}<p>Nothing opened.</p>${a(b('retry','Try again'),b('cancel','Cancel'))}`;
   else if(s==='guest')body=`${h('Guest preview')}<p>You preview links from chat apps as guest.</p>${a(b('guest-open',`Open in ${R.destination(ctx,'personal-general')} — reloads page`),b('guest-keep','Keep browsing as guest'))}`;
   else if(s==='suggested')body=`<div data-ai-feature="sweep">${h(`Still in ${R.destination(ctx,'studio-general')}`)}${a(b('suggestion',`Open once in ${R.destination(ctx,'studio-runtime')}`),b('cancel','Dismiss'))}</div>`;
   else if(s==='run-target')body=`<div data-ai-feature="runs">${h('Opens in a separate temporary session')}<p>From ${R.destination(ctx,'studio-halden')}</p>${a(b('access','View approved access'),b('cancel','Cancel opening'))}</div>`;
   else if(s==='provider'||s==='provider-reference'){
    const thread=ctx.data.views['studio-halden'].find(v=>v.kind==='thread');
    body=`<div data-ai-feature="provider">${h(R.content(thread.title))}${s==='provider-reference'?'<p>This conversation cannot continue here.</p>':''}${a(b('provider-open',`${s==='provider-reference'?'Open reference':'Continue'} in ${R.destination(ctx,'studio-halden')}`),b('cancel','Close'))}</div>`;
   }
   ctx.root.innerHTML=ctx.root.dataset.surface==='dialog'?R.dialog(body):R.sheet(body);
  }
  R.trap(ctx);
  ctx.root.addEventListener('change',e=>{if(e.target.id==='routing-g-sign-in')signIn=e.target.value;},{signal:ctx.signal});
  ctx.root.addEventListener('click',e=>{
   const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act;
   if(act==='cancel')return close();
   if(act==='sanitized')return R.openOnce(ctx,'studio-halden',item);
   if(act==='receipt')return R.go(ctx,'23-route-announce',ctx.state==='general'?'general':'why');
   if(act==='choose')return R.go(ctx,'21-route-conflict','conflict');
   if(act==='spaces')return ctx.go('40-space-binding');
   if(act==='sign-in-choose')return show('session');
   if(act==='sign-in-open'||act==='scratch'||act==='guest-keep'||act==='guest-open')return show('handoff-failure');
   if(act==='retry')return show('conflict');
   if(act==='glance'){R.pending={space:'personal-general',item,explicit:true};return R.go(ctx,'22-external-link','explicit-glance');}
   if(act==='suggestion'&&ctx.ai.on('sweep'))return R.openOnce(ctx,'studio-runtime',ctx.data.external[4]);
   if(act==='access'&&ctx.ai.on('runs'))return ctx.go('51-lease-grant');
   if(act==='provider-open'&&ctx.ai.on('provider')){
    const thread=ctx.data.views['studio-halden'].find(v=>v.kind==='thread');
    if(ctx.state==='provider')return show('provider-reference');
    return R.openOnce(ctx,'studio-halden',thread);
   }
  },{signal:ctx.signal});
  return{setState(s){render();if(ctx.root.dataset.surface==='dialog'&&ctx.root.childElementCount)R.focusHeading(ctx);},update:render,onKey(k){if(k==='Escape'){close();return true;}return false;}};
 }
 });
})();
