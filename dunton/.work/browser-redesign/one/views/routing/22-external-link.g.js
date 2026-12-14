// Window Glance: the source app is core-issued; the document region is retained while settings change.
(() => {
  const R=AstraRouting,{button:b,actions:a,heading:h,E}=R;
  const states=[['rest','Quiet Glance'],['default','General fallback'],['first-week','First-week explanation'],['saved-rule','Saved compatible rule'],['conflict','External-link conflict'],['not-default','First external link: default browser offer'],['unsafe','Unsafe scheme refused'],['guest','Flagged guest preview'],['sign-in','Site sign-in choice'],['duplicate','Existing Glance, same destination'],['main-closed','Main Window closed'],['preferences','Links from other apps'],['placement','External-link placement'],['destination','External-link destination'],['why','Why General'],['explicit-glance','Explicit named destination'],['closed','Back to source application'],['difficult','Main closed; long URL'],['guest-open','Guest preview handoff unavailable']].map(([id,label])=>({id,label}));
  Dunton.view({id:'22-external-link',variant:'g',name:'Source stays in view',states,quietState:'rest',taskState:'first-week',slot:{default:'overlay',conflict:'dialog',unsafe:'dialog'},
    settings:['links.external','links.externalSpace'],keys:['Escape'],windowKeys:['Meta+W','Control+W','Meta+L','Control+L','F6','Shift+F6'],shared:['astra.routing.js','astra.routing.css'],
    mount(ctx){
      const m={item:R.ext(ctx),space:'personal-general',page:null,back:'default',signIn:null,guest:false};
      const show=s=>R.jump(ctx,s);
      function preference(id){
        const ex=ctx.settings.explain(id,{scope:'browser'});
        const title=id==='links.external'?'Links from other apps open as':'Links from other apps open in';
        return `<section data-setting="${id}" data-setting-entry="${id}" class="rg-setting"><p>${title}: ${E(ex.text)}</p><div class="rg-options" data-choice-set>${ctx.settings.values(id).map(o=>{
          let label=o.label;
          if(id==='links.externalSpace'&&R.space(ctx,o.value))label=R.name(ctx,o.value);
          return b(`setting:${id}:${o.value}`,E(label),`data-setting="${id}" aria-label="${E(title)}: ${E(label)}" aria-pressed="${ex.value===o.value}"`);
        }).join('')}</div></section>`;
      }
      function render(){
        const s=ctx.state;
        if(s==='closed'){ctx.root.innerHTML='';return;}
        if(s==='unsafe') {ctx.root.innerHTML=R.dialog(`${h('This link cannot open from another app')}<p>Unsupported link type. Nothing opened.</p>${a(b('close','Cancel'))}`);return;}
        if(s==='conflict') {ctx.root.innerHTML=R.dialog(`${h('Choose where this link opens')}<p>From ${R.content(m.item.app)} · Nothing opened.</p>${a(b('choose','Choose a space'),b('close','Cancel'))}`);return;}
        if(s==='preferences'){
          ctx.root.innerHTML=R.sheet(`${h('Links from other apps')}<p>Open as: ${E(ctx.settings.explain('links.external').text)}</p>${b('placement','How links open','data-setting-entry="links.external"')}<p>Open in: ${E(ctx.settings.explain('links.externalSpace').text)}</p>${b('destination','Where links open','data-setting-entry="links.externalSpace"')}${a(b('back','Close'))}`);return;
        }
        if(['placement','destination'].includes(s)){
          ctx.root.innerHTML=R.sheet(`${preference(s==='placement'?'links.external':'links.externalSpace')}
            <p class="rg-note">All apps. Site rules still apply; this page stays here.</p>${a(b('preferences-back','Back'))}`);return;
        }
        let extra='';
        if(s==='first-week')extra=`<div class="rg-cue"><p>External links open in General until you choose a space for this site.</p>${a(b('once','Open once in…'),b('always','Always open this site in…'),b('quiet','Keep using General'))}</div>`;
        else if(s==='not-default')extra=`<div class="rg-cue"><p>Dunton isn’t your default browser.</p>${a(b('make-default','Make default'),b('quiet','Not now'))}</div>`;
        else if(s==='guest')extra=`<div class="rg-cue"><p>Guest preview · You preview links from chat apps as guest.</p>${a(b('guest-open',`Open in ${R.destination(ctx,'personal-general')} — reloads page`),b('guest-more','More'))}</div>`;
        else if(s==='guest-open')extra=`<div class="rg-cue"><p>This preview could not open a separate session. Nothing changed.</p>${a(b('guest-retry','Try again'),b('close','Close'))}</div>`;
        else if(s==='sign-in'){
          const options=ctx.data.signInsByProfile[R.space(ctx,m.space).profile]??[];
          extra=`<div class="rg-cue"><p>Sign-in: ${R.content(options[0]?.name??'Default')} · This site’s saved choice</p>${a(b('sign-in','Open as…'),b('quiet','Close'))}</div>`;
        }else if(s==='why')extra=`<div class="rg-cue"><p>No saved rule. General is outside Projects.</p><p class="rg-note">General uses this Profile’s sign-ins and stored site data. Nothing was added to a Project.</p>${a(b('preferences','Links from other apps'),b('once','Open once elsewhere'),b('quiet','Close'))}</div>`;
        else if(!['rest','explicit-glance'].includes(s))extra=`<div class="rg-cue"><p>${s==='duplicate'?'Already open in this space.':s==='saved-rule'?'Saved site rule · Opened here':'No saved rule · Opened in General'}</p>${a(b('undo','Undo'),b('why','Why here?'),b('preferences','Links from other apps','data-setting-entry="links.external" data-setting="links.externalSpace"'))}</div>`;
        ctx.root.innerHTML=`<section class="rg-window" data-f6-region tabindex="-1" aria-label="${s==='guest'?'Guest preview':'Window Glance'}">
          <header><p>${s==='guest'?`From ${R.content(m.item.app)} · Guest preview`:`From ${R.content(m.item.app)} · ${R.destination(ctx,m.space)}`}</p>${b('close','Close Glance')}</header>
          <p class="rg-url">${R.content(m.item.url)}</p>${extra}<div class="rg-web"></div></section>`;
        if(!m.page)m.page=ctx.contentRegion('web-page',{site:m.item.site,title:m.item.title,url:m.item.url});
        ctx.root.querySelector('.rg-web').append(m.page);
      }
      function close(){show('closed');ctx.announce(`Returned to ${m.item.app}.`);}
      R.trap(ctx);
      ctx.root.addEventListener('click',e=>{
        const el=e.target.closest('[data-act]');if(!el)return;const act=el.dataset.act;
        if(act==='close'||act==='undo')return close();
        if(act==='quiet')return show('rest');
        if(act==='why'){m.back=ctx.state;show('why');R.focusHeading(ctx);return;}
        if(act==='preferences'){m.back=ctx.state;show('preferences');R.focusHeading(ctx);return;}
        if(act==='placement'||act==='destination'){show(act);return;}
        if(act==='preferences-back'){m.restore=ctx.state==='placement'?'placement':'destination';show('preferences');return;}
        if(act==='back'){m.restore='preferences';show(m.back);return;}
        if(act==='choose'||act==='once'||act==='always') {R.pending={space:m.space,item:m.item,mode:act};return R.go(ctx,'21-route-conflict',act==='always'?'conflict':'low-confidence');}
        if(act==='make-default')return ctx.go('01-default-browser',{variant:'g',state:'offered'});
        if(act==='guest-open'||act==='guest-retry')return show('guest-open');
        if(act==='guest-more')return ctx.openMenu([{label:'Keep browsing as guest',act:'guest'},{label:'Choose another space',act:'choose'}],{at:el,label:'Guest preview',onPick:it=>it.act==='choose'?R.go(ctx,'21-route-conflict','low-confidence'):show('guest-open')});
        if(act==='sign-in')return ctx.openMenu((ctx.data.signInsByProfile[R.space(ctx,m.space).profile]??[]).map(o=>({label:`Open as ${o.name}`,value:o.id})),{at:el,label:'Sign-ins',onPick:()=>ctx.toast('Could not open with that sign-in. The current page is unchanged.')});
        if(act.startsWith('setting:')){
          const [,id,value]=act.split(':');
          ctx.settings.set(id,value,{scope:'browser',toast:'Changed for future links from all apps. This page stays here.'});
          const section=el.closest('.rg-setting');const ex=ctx.settings.explain(id,{scope:'browser'});
          section.querySelector('p').textContent=`${id==='links.external'?'Links from other apps open as':'Links from other apps open in'}: ${ex.text}`;
          section.querySelectorAll('[data-act]').forEach(x=>x.setAttribute('aria-pressed',String(x===el)));
        }
      },{signal:ctx.signal});
      for(const id of ['links.external','links.externalSpace'])ctx.settings.on(id,()=>{
        const section=ctx.root.querySelector(`.rg-setting[data-setting="${id}"]`);if(!section)return;
        const ex=ctx.settings.explain(id,{scope:'browser'});
        section.querySelector('p').textContent=`${id==='links.external'?'Links from other apps open as':'Links from other apps open in'}: ${ex.text}`;
        section.querySelectorAll('[data-act]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.act===`setting:${id}:${ex.value}`)));
      });
      return {setState(s){
        if(s==='explicit-glance'&&R.pending){m.space=R.pending.space;m.item=R.pending.item;R.pending=null;m.page=null;}
        else if(s==='saved-rule')m.space=ctx.data.rules[0].space;
        else if(s==='duplicate'){m.item=ctx.data.external[1];m.space=m.item.openedIn;m.page=null;}
        else if(s==='sign-in')m.space='studio-general';
        else if(['rest','default','first-week','main-closed','difficult'].includes(s)&&!m.page){m.space=R.general(ctx);if(!m.space){show('conflict');return;}}
        ctx.shell.desktop({site:'slack',title:m.item.app,url:''});render();
        if(['unsafe','conflict','preferences'].includes(s))R.focusHeading(ctx);
        if(['placement','destination'].includes(s))ctx.root.querySelector('button')?.focus();
        else if(m.restore){ctx.root.querySelector(`[data-act="${m.restore}"]`)?.focus();m.restore=null;}
      },update:render,onKey(k){
        if(['Meta+W','Control+W'].includes(k)){close();return true;}
        if(['Meta+L','Control+L'].includes(k)){const el=ctx.root.querySelector('.rg-url');if(el){const range=document.createRange();range.selectNodeContents(el);const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);}return true;}
        if(k==='Escape'){if(['placement','destination'].includes(ctx.state)){m.restore=ctx.state==='placement'?'placement':'destination';show('preferences');return true;}if(['preferences','why'].includes(ctx.state)){m.restore=ctx.state==='why'?'why':'preferences';show(m.back);return true;}close();return true;}
        if(k==='F6'||k==='Shift+F6'){ctx.root.querySelector('button')?.focus();return true;}return false;
      }};
    }
  });
})();
