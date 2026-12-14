const {HUDShell,ReadyState,JobProgress,SourceTray,QuoteBlock,ClaimCard,DiffBlock,ConfirmCard,ReceiptCard,Button,IconButton,Chip,Badge}=window.HudsonDesignSystem_109aa6;
const D=window.HUD_DATA;
const protoCss=`
.kit-zone{display:flex;flex-direction:column;gap:8px;flex:none}
.kit-zone>h3{margin:0;font:600 12px/1 var(--font-body);letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);display:flex;align-items:center;gap:8px}
.kit-zone>h3 .n{font:500 12px/1 var(--font-mono);color:var(--text-2)}
.kit-zone>h3 .sp{flex:1;height:1px;background:var(--hair)}
.kit-action{font:400 12px/1.35 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--text-3);margin-top:8px}
.kit-action b{font-weight:500;color:var(--text-2)}
.kit-zones{display:flex;flex-direction:column;gap:var(--zone-gap);flex:1;min-height:0}
.kit-zones[data-layout="drawer"]{display:grid;grid-template-columns:minmax(230px,320px) 1fr;align-items:start}
.kit-summon{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);background:var(--surface-overlay);border:1px solid var(--hair-strong);border-radius:var(--r-card);box-shadow:var(--shadow-overlay);padding:22px 26px;display:flex;flex-direction:column;gap:12px;align-items:center;text-align:center;color:var(--text-1)}
.kit-summon .t{font:600 18px/1.2 var(--font-display)}
.kit-summon .s{font:var(--text-caption);color:var(--text-2);max-width:250px}
.kit-rail{position:fixed;left:14px;top:14px;z-index:60;display:flex;flex-direction:column;gap:8px;max-width:340px}
.kit-steps{display:flex;flex-wrap:wrap;align-items:center;gap:2px;background:var(--surface-overlay);border:1px solid var(--hair-strong);border-radius:var(--r-card);box-shadow:var(--shadow-overlay);padding:6px}
.kit-step{display:flex;align-items:center;gap:6px;border:0;background:none;color:var(--text-2);font:500 11px/1 var(--font-mono);padding:6px 7px;border-radius:var(--r-inner);cursor:pointer}
.kit-step:hover{background:var(--hair);color:var(--text-1)}
.kit-step[aria-current="step"]{background:var(--accent-dim);color:var(--accent-text)}
.kit-step .d{width:5px;height:5px;border-radius:99px;background:currentColor}
.kit-in{animation:kit-in var(--t-move) var(--ease-needle) both}
@keyframes kit-in{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.kit-in{animation:none}}
.kit-oq{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.kit-oq li{display:flex;gap:8px;font:var(--text-caption);color:var(--text-2)}
.kit-oq li::before{content:"?";font:600 11px/1.4 var(--font-mono);color:var(--accent-text)}
.kit-sum{margin:0;font:400 13px/1.62 var(--font-body);color:var(--text-1);text-wrap:pretty}`;
{const prev=document.getElementById('kit-proto-css');if(prev)prev.remove();const s=document.createElement('style');s.id='kit-proto-css';s.textContent=protoCss;document.head.appendChild(s);}
const STEPS=['summon','ready','trim','sweep','review','saved'];
function Zone({title,n,children,right}){
  return <section className="kit-zone"><h3>{title}{n!=null?<span className="n">{n}</span>:null}<span className="sp"></span>{right}</h3>{children}</section>;
}
function PrototypeApp(){
  const [t,setT]=useTweaks('hud_tweaks');
  const restoredStep=React.useRef((()=>{try{return +(localStorage.getItem('hud_proto_step')||0)}catch(e){return 0}})()).current;
  const [step,setStepRaw]=React.useState(restoredStep);
  const [removed,setRemoved]=React.useState(()=>restoredStep>=2?['s5','s6']:[]);
  const [chipGone,setChipGone]=React.useState(restoredStep>=2);
  const [runI,setRunI]=React.useState(()=>restoredStep>3?99:0);
  const setStep=n=>{setStepRaw(n);try{localStorage.setItem('hud_proto_step',String(n))}catch(e){}};
  const replay=()=>{setRemoved([]);setChipGone(false);setRunI(0);setStep(0)};
  const go=n=>{if(n<=2){setRunI(0);if(n<2){setRemoved([]);setChipGone(false)}else{setRemoved(['s5','s6']);setChipGone(true)}}if(n>=3&&step<3)setRemoved(r=>r.length?r:['s5','s6']);setStep(n)};
  React.useEffect(()=>{
    if(step!==3)return;
    if(runI>=D.runNotes.length){const t2=setTimeout(()=>setStep(4),500);return()=>clearTimeout(t2)}
    const t1=setTimeout(()=>setRunI(i=>i+1),750);return()=>clearTimeout(t1);
  },[step,runI]);
  React.useEffect(()=>{
    const h=e=>{
      if(e.key==='r'&&(e.metaKey||e.ctrlKey))return;
      if(e.key==='r')replay();
      if(e.key==='Enter'){if(step===0)go(1);else if(step===1||step===2)startRun();else if(step===4)setStep(5)}
      if(e.key==='s'&&step===0)go(1);
    };
    window.addEventListener('keydown',h);return()=>window.removeEventListener('keydown',h);
  });
  const sources=D.sources.filter(s=>!removed.includes(s.id));
  const startRun=()=>{setRunI(0);setStep(3)};
  const removeRow=s=>{const r=[...removed,s.id];setRemoved(r);if(r.includes('s5')&&r.includes('s6')&&step===1)setStep(2)};
  const acceptChip=()=>{setRemoved(['s5','s6']);setChipGone(true);setStep(2)};
  const stages=D.stages.map((s,i)=>({...s,state:step>3?'done':runI>i?'done':runI===i?'active':'pending'}));
  const actionLine=step<3?<span>ready · saves to <b>{D.brief}</b></span>:step===3?<span>sweeping · nothing written yet</span>:step===4?<span>review · <b>3 writes</b> pending confirmation</span>:<span>saved <b>21:42</b> · receipted 🎉</span>;
  const header=<div>
    <ReadyState variant="block" sources={sources.length} project={D.project} brief={D.brief} engine={D.engine} onPick={()=>{}}/>
    <div className="kit-action" role="status" aria-live="polite">{actionLine}</div>
  </div>;
  let work=null,footer=null;
  if(step<=2){
    work=<>
      {!chipGone&&step===1?<div className="kit-in"><Chip icon="copy" onAccept={acceptChip} onDismiss={()=>setChipGone(true)}>{D.suggestion}</Chip></div>:null}
      {step===2?<div className="kit-in"><Badge tone="neutral" icon="check">2 gone — kept in your window, never sent</Badge></div>:null}
    </>;
    footer=<Button variant="primary" full kbd="⌘↩" onClick={startRun}>Sweep {sources.length} sources</Button>;
  }else if(step===3){
    work=<div className="kit-in"><JobProgress stages={stages} note={D.runNotes[Math.min(runI,D.runNotes.length-1)]}/></div>;
    footer=<Button variant="ghost" full onClick={()=>go(2)}>Cancel — keeps the tray</Button>;
  }else if(step===4){
    work=<div className="kit-in" style={{display:'flex',flexDirection:'column',gap:14}}>
      <p className="kit-sum">{D.summary}</p>
      <div>{D.claims.map(c=><ClaimCard key={c.id} status={c.status} claim={c.claim} citations={c.citations} onOpenCitation={()=>{}}/>)}</div>
      <Zone title="From your sources">{D.quotes.map(q=><QuoteBlock key={q.id} quote={q.quote} cite={q.cite} onOpen={()=>{}}/>)}</Zone>
      <Zone title="Open questions"><ul className="kit-oq">{D.openQuestions.map((q,i)=><li key={i}>{q}</li>)}</ul></Zone>
      <Zone title="Write preview"><DiffBlock target={D.diff.target} summary={D.diff.summary} lines={D.diff.lines}/></Zone>
    </div>;
    footer=<ConfirmCard title="Save to Kitchen Flooring" writes={D.writes} onConfirm={()=>setStep(5)} onCancel={()=>{}}/>;
  }else if(step===5){
    work=<div className="kit-in" style={{display:'flex',flexDirection:'column',gap:12}}>
      <ReceiptCard counts={D.receipt.counts} brief={D.receipt.brief} time={D.receipt.time}/>
      <Chip tone="context" icon="clock">{D.productWork.resume}</Chip>
    </div>;
    footer=<Button variant="ghost" full icon="rotate-ccw" onClick={replay}>New sweep — replay</Button>;
  }
  const trayVariant=step>=3?'grid':'list';
  return <div style={{position:'fixed',inset:0}} data-layout={t.layout}>
    <HostPage dim={step>0}/>
    <div className="kit-rail">
      <div className="kit-steps" role="group" aria-label="Prototype steps">
        {STEPS.map((s,i)=><button key={s} type="button" className="kit-step" aria-current={i===step?'step':undefined} onClick={()=>go(i)}><span className="d"></span>{i}·{s}</button>)}
        <IconButton name="rotate-ccw" label="Replay from the top" onClick={replay}/>
      </div>
      <TweaksBar t={t} set={setT}/>
    </div>
    {step===0?<div className="kit-summon kit-in">
      <span style={{display:'flex',alignItems:'center',gap:10}}><svg viewBox="0 0 32 32" width="34" height="34" fill="none" aria-hidden="true"><path d="M22 4v23" stroke="var(--text-1)" strokeWidth="2" strokeLinecap="round"/><path d="M22 12.5A7.5 7.5 0 0 0 14.1 11.8" stroke="#3ECFB2" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 11.8A7.5 7.5 0 0 0 10 18.5" stroke="#FFC945" strokeWidth="2" strokeLinecap="round"/><path d="M10 18.5A7.5 7.5 0 0 0 14.1 25.2" stroke="#FF6B4A" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 25.2A7.5 7.5 0 0 0 22 24.5" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round"/></svg><span style={{font:'300 34px/1 var(--font-display)',letterSpacing:'-.02em'}}>dunton</span></span>
      <span className="t">Session over — 10 tabs!</span>
      <span className="s">All that kitchen-flooring digging, about to vanish. One hotkey keeps every bit.</span>
      <Button variant="primary" kbd={D.hotkey} onClick={()=>go(1)}>Summon Dunton</Button>
    </div>:
    <HUDShell layout={t.layout} glass={t.glass} header={header} footer={footer}>
      <div className="kit-zones" data-layout={t.layout}>
        <Zone title="Tray" n={`${sources.length}${removed.length?' · '+removed.length+' removed':''}`} right={step<=2?<IconButton name="pencil" label="Edit tray"/>:null}>
          <SourceTray variant={trayVariant} sources={sources} sweeping={step===3} onToggle={step<=2?removeRow:undefined} onRemove={step<=2?removeRow:undefined} onRedact={step<=2?()=>{}:undefined}/>
        </Zone>
        <Zone title={step<=2?'Next':step===3?'Sweep':step===4?'Draft — generated':'Receipt'}>{work}</Zone>
      </div>
    </HUDShell>}
  </div>;
}
window.PrototypeApp=PrototypeApp;
