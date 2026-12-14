const {Segmented,Switch,IconButton}=window.HudsonDesignSystem_109aa6;
const sharedCss=`
.kit-host{position:absolute;inset:0;overflow:hidden;background:#F2EFE8;color:#2B2822;font-family:Georgia,serif}
.kit-host-bar{display:flex;align-items:center;gap:14px;padding:12px 22px;background:#FBF9F4;border-bottom:1px solid #E3DED2;font-family:var(--font-body)}
.kit-host-bar .dot{width:9px;height:9px;border-radius:99px;background:#D9D3C4}
.kit-host-bar .url{font:400 11px/1 var(--font-mono);color:#8A8372;background:#F0EDE3;border-radius:99px;padding:6px 12px}
.kit-host-body{padding:26px 22px;max-width:640px}
.kit-host-body h1{font:700 26px/1.2 Georgia,serif;margin:0 0 6px}
.kit-host-body .price{font:600 18px/1 var(--font-body);color:#4A6B3E;margin:10px 0}
.kit-host-body p{font:400 13.5px/1.65 Georgia,serif;color:#4C463A;margin:8px 0}
.kit-host-body .spec{display:grid;grid-template-columns:140px 1fr;gap:4px 14px;font:400 12px/1.5 var(--font-body);color:#4C463A;border-top:1px solid #E3DED2;border-bottom:1px solid #E3DED2;padding:10px 0;margin:14px 0}
.kit-host-body .spec b{font-weight:600;color:#2B2822}
.kit-tweaks{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--surface-overlay);border:1px solid var(--hair-strong);border-radius:var(--r-card);box-shadow:var(--shadow-overlay);padding:8px 10px}
.kit-tweaks .lab{font:600 11px/1 var(--font-body);letter-spacing:.08em;text-transform:uppercase;color:var(--text-3)}
.kit-tweaks .grp{display:flex;align-items:center;gap:6px}
.kit-tweaks .div{width:1px;height:20px;background:var(--hair-strong)}`;
{const prev=document.getElementById('kit-shared-css');if(prev)prev.remove();const s=document.createElement('style');s.id='kit-shared-css';s.textContent=sharedCss;document.head.appendChild(s);}
function HostPage({dim}){
  return <div className="kit-host" aria-hidden="true" style={dim?{filter:'brightness(.92)'}:null}>
    <div className="kit-host-bar"><span className="dot"></span><span className="dot"></span><span className="dot"></span><span className="url">floorsdirect.com/lvp/oak-mist-7mm</span></div>
    <div className="kit-host-body">
      <h1>Rigid Core LVP — Oak Mist 7&thinsp;mm</h1>
      <div className="price">$3.84 / sq ft · in stock</div>
      <p>A 7&thinsp;mm rigid-core luxury vinyl plank with an oak-look wear surface, click-lock floating installation, and a lifetime residential warranty.</p>
      <div className="spec"><b>Wear layer</b><span>20 mil</span><b>Core</b><span>SPC rigid</span><b>Water rating</b><span>Waterproof — full submersion 72 h</span><b>Radiant heat</b><span>See installation guide</span></div>
      <p>Oak Mist pairs a low-gloss finish with a 4-sided micro bevel. For kitchens, the SPC core resists cupping around dishwashers and sinks where engineered hardwood requires site acclimation.</p>
      <p>Compare with the Coastal collection engineered oak if underfoot feel is the priority; expect a $1.90–2.60 per square foot premium at current listings.</p>
    </div>
  </div>;
}
function TweaksBar({t,set,showLayout=true}){
  return <div className="kit-tweaks" role="group" aria-label="Tweaks">
    <span className="grp"><span className="lab">Theme</span>
      <Segmented ariaLabel="Theme" value={t.theme} onChange={v=>set({theme:v})} options={[{value:'dark',icon:'moon',title:'Dark'},{value:'light',icon:'sun',title:'Light'},{value:'paper',icon:'book-open',title:'Paper'}]}/>
    </span><span className="div"></span>
    <span className="grp"><span className="lab">Density</span>
      <Segmented ariaLabel="Density" value={t.density} onChange={v=>set({density:v})} options={[{value:'comfortable',label:'Comfortable'},{value:'compact',label:'Compact'}]}/>
    </span>
    {showLayout?<><span className="div"></span><span className="grp"><span className="lab">HUD layout</span>
      <Segmented ariaLabel="HUD layout" value={t.layout} onChange={v=>set({layout:v})} options={[{value:'sidebar',icon:'panel-right',title:'Docked sidebar'},{value:'floating',icon:'picture-in-picture-2',title:'Floating'},{value:'drawer',icon:'panel-bottom',title:'Bottom drawer'}]}/>
    </span></>:null}
    <span className="div"></span>
    <span className="grp"><Switch checked={t.glass} onChange={v=>set({glass:v})} label="Vibrancy"/></span>
  </div>;
}
function useTweaks(key){
  const [t,setT]=React.useState(()=>{try{return {theme:'light',density:'comfortable',layout:'sidebar',glass:true,...JSON.parse(localStorage.getItem(key)||'{}')}}catch(e){return {theme:'light',density:'comfortable',layout:'sidebar',glass:true}}});
  React.useEffect(()=>{
    document.documentElement.dataset.theme=t.theme;
    document.documentElement.dataset.density=t.density;
    try{localStorage.setItem(key,JSON.stringify(t))}catch(e){}
  },[t]);
  const set=patch=>setT(prev=>({...prev,...patch}));
  return [t,set];
}
Object.assign(window,{HostPage,TweaksBar,useTweaks});
