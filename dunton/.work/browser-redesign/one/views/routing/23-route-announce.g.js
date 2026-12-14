// One receipt per opening. Why and Change rule share one entry to keep the band within budget.
(() => {
  const R=AstraRouting,{button:b,actions:a,heading:h,E}=R;
  let transfer=null; // Presentation only, carried across this view's band/overlay slot change.
  const states=[['rest','Quiet'],['cross-profile','Cross-Profile receipt'],['same-profile','Same-Profile receipt'],['general','General fallback'],['undo-available','Undo this opening'],['undo-used','Returned; rule unchanged'],['rule-change','Change the site rule'],['repeated','Repeated matching openings'],['expired','Receipt expired'],['why','Why this link opened here'],['recall','Recall after expiry'],['activity','Page has activity'],['difficult','Changed destination and an active page']].map(([id,label])=>({id,label}));
  Dunton.view({id:'23-route-announce',variant:'g',name:'Destination receipt',states,quietState:'rest',taskState:'cross-profile',slot:{default:'band',why:'overlay',recall:'overlay','rule-change':'overlay',difficult:'overlay'},settings:['routes'],keys:['Escape'],shared:['astra.routing.js','astra.routing.css'],
    mount(ctx){
      const m={kind:'cross-profile',expired:false,remaining:20,back:'cross-profile',kept:false,general:R.general(ctx),...transfer,timer:null,paused:false};transfer=null;
      const item=R.ext(ctx),site=R.safeURL(item.url).hostname;
      const target=()=>m.kind==='general'?m.general:'studio-halden';
      const source=()=>m.kind==='same-profile'?'studio-general':'personal-general';
      const show=s=>{transfer={kind:m.kind,expired:m.expired,remaining:m.remaining,back:m.back,kept:m.kept,restore:m.restore,general:m.general};R.jump(ctx,s);};
      function render(){
        const s=ctx.state;
        if(['rest','expired','undo-used'].includes(s)){ctx.root.innerHTML='';return;}
        if(['why','recall','rule-change','difficult'].includes(s)){
          const fallback=m.kind==='general';
          ctx.root.innerHTML=R.sheet(`${h(`Opened in ${R.destination(ctx,target())}`)}
            <p>${fallback?'From '+R.content(item.app):'From '+R.destination(ctx,source())} · ${fallback?'Window Glance':'New tab'}</p>
            <p>${R.content(item.url)}</p>
            <p class="rg-note">${fallback?'No saved rule. General is outside Projects.':`Site rule: https://${E(site)} · Created by you.`}</p>
            ${m.kind==='same-profile'?'<p class="rg-note">Both spaces share sign-ins, extensions and stored site data.</p>':''}
            ${m.expired?'<p class="rg-note">Undo is no longer available.</p>':''}
            ${!fallback?R.policyHTML(ctx,site):''}
            ${a(fallback?b('external','Links from other apps'):b('edit','Edit rule'),b('elsewhere','Open once elsewhere'),b('close','Close'))}`);
          return;
        }
        const same=m.kind==='same-profile',fallback=m.kind==='general';
        // Names are fixture content; the words explaining the route remain measured UI.
        const line=fallback?`From ${R.content(item.app)} → ${R.destination(ctx,target())} · No saved rule`
          : same?`${R.content(R.space(ctx,source()).name)} → ${R.destination(ctx,target())} · Saved rule`
          :`${R.destination(ctx,source())} → ${R.destination(ctx,target())} · Saved rule`;
        ctx.root.innerHTML=`<div class="rg-band"><p>${line}${s==='repeated'?' · 3 links':''}</p>${a(b('undo',s==='repeated'?'Undo this link':'Undo'),b('why','Why here?', 'data-setting-entry="routes" aria-label="Why here? Change rule"'))}</div>`;
      }
      function undo(){
        // The host lacks a per-navigation View receipt. Return focus, preserving destination pages.
        if(m.kind==='general')return R.go(ctx,'22-external-link','closed');
        ctx.shell.spaces.activate(source());m.kept=true;
        ctx.toast('Returned to the source. Page kept open; rule unchanged.');
        show('undo-used');ctx.shell.address.focus();
      }
      ctx.root.addEventListener('pointerenter',()=>m.paused=true,{signal:ctx.signal});
      ctx.root.addEventListener('pointerleave',()=>m.paused=false,{signal:ctx.signal});
      ctx.root.addEventListener('click',e=>{
        const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act;
        if(act==='undo')return undo();
        if(act==='why'){m.back=ctx.state;show('why');R.focusHeading(ctx);return;}
        if(act==='close'){m.restore=true;show(m.expired?'expired':m.back);return;}
        if(act==='elsewhere')return R.go(ctx,'21-route-conflict','conflict');
        if(act==='edit')return R.go(ctx,'24-route-rules','detail');
        if(act==='external')return R.go(ctx,'22-external-link','preferences');
        if(act.startsWith('policy:')){R.sitePolicy(ctx,site,act.slice(7));const ex=ctx.settings.explain('routes',{scope:'site',site});const p=ctx.root.querySelector('.rg-policy p');if(p)p.textContent=ex.text;}
      },{signal:ctx.signal});
      ctx.settings.on('routes',()=>{const p=ctx.root.querySelector('.rg-policy p');if(p)p.textContent=ctx.settings.explain('routes',{scope:'site',site}).text;});
      m.timer=setInterval(()=>{
        if(!['cross-profile','same-profile','general','undo-available','repeated','activity'].includes(ctx.state)||m.paused||ctx.root.contains(document.activeElement)||document.visibilityState!=='visible'||!document.hasFocus())return;
        if(--m.remaining<=0){m.expired=true;show('expired');}
      },1000);
      return {setState(s){transfer=null;
        if(['cross-profile','same-profile','general','undo-available','repeated','activity'].includes(s)){m.kind=['same-profile','general'].includes(s)?s:'cross-profile';m.remaining=20;m.expired=false;}
        if(s==='expired'||s==='recall')m.expired=true;
        render();
        if(['why','recall','rule-change','difficult'].includes(s))R.focusHeading(ctx);
        else if(m.restore){ctx.root.querySelector('[data-act="why"]')?.focus();m.restore=false;}
        if(s==='undo-used')ctx.announce('Returned to the source. Page kept open; rule unchanged.');
        else if(['cross-profile','same-profile','general','undo-available','repeated','activity'].includes(s))ctx.announce(`Opened in ${R.name(ctx,target())}. ${m.kind==='general'?'No saved rule.':'Saved rule.'}`);
      },update:render,onKey(k){if(k==='Escape'&&['why','recall','rule-change','difficult'].includes(ctx.state)){m.restore=true;show(m.expired?'expired':m.back);return true;}return false;},unmount(){clearInterval(m.timer);}};
    }
  });
  Dunton.frameHook({view:'23-route-announce',variant:'g',hook:'menu',menu:'site',items:()=>[{label:'Where this link opened',act:'route-recall'}],onPick:(item,info)=>{if(item.act==='route-recall')info.go('23-route-announce',{variant:'g',state:'recall'});}});
  Dunton.command({id:'routing-g-where',label:'Where this link opened',need:['why did this open here','change rule','where links open','open in another space','stop opening here'],run:ctx=>R.go(ctx,'23-route-announce','recall')});
})();
