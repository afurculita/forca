const {HUDShell,ReadyState,JobProgress,SourceTray,QuoteBlock,ClaimCard,DiffBlock,ConfirmCard,ReceiptCard,Button,IconButton,Chip,Badge,StatusCard,EmptyState,Illustration,Input,Kbd,Switch}=window.HudsonDesignSystem_109aa6;
const D=window.HUD_DATA;
const {Zone,Frame,Head,HudFrame,TrayZone,DraftZone}=window;
const varCss=`
.cat-pick{background:var(--surface-overlay);border:1px solid var(--hair-strong);border-radius:var(--r-control);box-shadow:var(--shadow-overlay);padding:8px;display:flex;flex-direction:column;gap:6px}
.cat-pick-row{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:var(--r-inner);font:var(--text-label);color:var(--text-1);cursor:pointer;border:0;background:none;text-align:left;width:100%}
.cat-pick-row:hover,.cat-pick-row[data-sel]{background:var(--accent-dim);color:var(--accent-text)}
.cat-pick-row .p{font:400 11px/1 var(--font-mono);color:var(--text-2);margin-left:auto}
.cat-thread{display:flex;flex-direction:column;gap:10px}
.cat-thread .ev{display:flex;flex-direction:column;gap:6px;border-top:1px solid var(--hair);padding-top:8px}
.cat-thread .ts{font:400 11px/1 var(--font-mono);color:var(--text-2)}
.cat-digest{display:flex;align-items:center;gap:8px;background:var(--surface-raised);border:1px solid var(--hair-strong);border-radius:var(--r-pill);padding:6px 12px;font:500 11px/1.3 var(--font-mono);color:var(--text-2)}
.cat-digest b{color:var(--accent-text);font-weight:500}
.cat-check{display:flex;flex-direction:column;gap:2px}
.cat-check .st{display:flex;align-items:center;gap:10px;padding:9px 8px;border-radius:var(--r-inner);font:var(--text-label);color:var(--text-1)}
.cat-check .st[data-done] {color:var(--text-3)}
.cat-check .st .k{margin-left:auto;font:400 11px/1 var(--font-mono);color:var(--text-2)}
.cat-term{background:var(--surface-sunken);border:1px solid var(--hair);border-radius:var(--r-card);padding:12px;font:400 11.5px/1.7 var(--font-mono);color:var(--text-2);white-space:pre-wrap}
.cat-term b{color:var(--signal-ok);font-weight:500}
.cat-term i{color:var(--accent-text);font-style:normal}`;
{const prev=document.getElementById('cat-var-css');if(prev)prev.remove();const s=document.createElement('style');s.id='cat-var-css';s.textContent=varCss;document.head.appendChild(s);}
function Picker({title='Save to…'}){
  return <div className="cat-pick" role="listbox" aria-label={title}>
    <Input icon="search" placeholder="Filter Briefs" ariaLabel="Filter Briefs" trailing={<Kbd>↩</Kbd>}/>
    <button type="button" className="cat-pick-row" data-sel="true"><span>Kitchen Flooring</span><span className="p">House</span></button>
    <button type="button" className="cat-pick-row"><span>Bathroom reno — tile shortlist</span><span className="p">House</span></button>
    <button type="button" className="cat-pick-row"><span>Acme interview prep — infra questions round 2</span><span className="p">Interviews</span></button>
    <button type="button" className="cat-pick-row"><span>SDK evaluation</span><span className="p">Product work</span></button>
  </div>;
}
function SectionPickers({t}){
  return <section className="cat-sec"><h2>5 · Picker mechanics (C3)</h2><p>Pickers appear only on deviation. Three mechanics — anchored popover, full-panel takeover, command palette.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="C3-A · Anchored popover" note="Opens from the Brief segment of the ready state; the panel stays." header={<Head action={<span>choosing Brief · nothing dispatched</span>}/>} footer={<Button variant="primary" full disabled>Sweep 8 sources</Button>}>
      <Zone title="Save to"><Picker/></Zone>
      <TrayZone variant="grid" inter={false}/>
    </HudFrame>
    <HudFrame t={t} title="C3-B · Full-panel takeover" note="The whole body becomes the picker; back is explicit." header={<div style={{display:'flex',alignItems:'center',gap:8}}><IconButton name="chevron-left" label="Back"/><span style={{font:'var(--text-title)',color:'var(--text-1)'}}>Choose Brief</span><span style={{marginLeft:'auto',font:'400 11px/1 var(--font-mono)',color:'var(--text-3)'}}>esc</span></div>}>
      <Picker/>
      <Zone title="Recent"><Chip tone="context" icon="clock">Kitchen Flooring · yesterday</Chip></Zone>
    </HudFrame>
    <HudFrame t={t} title="C3-C · Command palette" note="One palette for project, Brief, engine — verbs stay typed and closed." header={<Head action={<span>palette open · ⌘K</span>}/>}>
      <div style={{position:'absolute',left:'50%',top:84,transform:'translateX(-50%)',width:'86%',zIndex:3}}><Picker title="Palette"/></div>
      <TrayZone variant="grid" inter={false}/>
    </HudFrame>
  </div></section>;
}
function SectionConfirm({t}){
  return <section className="cat-sec"><h2>6 · Confirmation ergonomics (C6)</h2><p>Every AI-generated write gets diff + specific confirmation. Three ergonomics; side-by-side needs the drawer or floating width.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="C6-A · Inline stacked card" note="Confirmation lives at the end of the review flow — no context switch." header={<Head action={<span>review · <b>3 writes</b> pending</span>}/>} footer={<ConfirmCard title="Save to Kitchen Flooring" writes={D.writes} onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <DraftZone quotes={null} oq={null}/>
    </HudFrame>
    <HudFrame t={t} title="C6-B · Modal takeover" note="Focus-trapped; the draft dims behind. For destructive-adjacent writes (project change, overwrite)." header={<Head action={<span>confirm · focus trapped</span>}/>}>
      <div style={{position:'absolute',inset:0,background:'color-mix(in oklab,var(--surface-page),transparent 35%)',zIndex:2,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
        <div style={{width:'100%'}}><ConfirmCard title="Change project: House → Interviews" writes={[{icon:'pencil',text:'Window context re-pinned to Interviews'},{icon:'plus',text:'8 sources move with the draft'}]} note="Nothing in Notion changes until the next save." confirmLabel="Change project" onConfirm={()=>{}} onCancel={()=>{}}/></div>
      </div>
      <DraftZone quotes={null} oq={null} claims={null}/>
    </HudFrame>
    <HudFrame t={t} force="drawer" title="C6-C · Side-by-side before/after" note="Drawer/floating only — the wide layouts earn true panes." header={<Head action={<span>review · before / after</span>}/>} footer={<ConfirmCard title="Save to Kitchen Flooring" writes={D.writes} onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <Zone title="Current — Notion"><DiffBlock target="Brief · Kitchen Flooring" summary="now" lines={[{kind:'ctx',text:'Comparing LVP and engineered oak for the kitchen.'},{kind:'ctx',text:'No pricing gathered yet.'}]}/></Zone>
      <Zone title="After save — generated"><DiffBlock target="Brief · Kitchen Flooring" summary="+8 sources" lines={[{kind:'add',text:'LVP lands at $3.10–4.12/sq ft across three retailers.'},{kind:'add',text:'Open: underfloor heating compatibility (2 questions).'}]}/></Zone>
    </HudFrame>
  </div></section>;
}
function SectionAmbient({t}){
  return <section className="cat-sec"><h2>7 · Ambient signals (C8)</h2><p>Resume banner, related-Brief suggestion, and revisit chips can coincide — three placements. All explicit-accept, none auto-apply.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="C8-A · Stacked cards" note="Each signal is its own dismissible chip — clear, but tall." header={<Head project="Interviews" brief="Acme interview prep — infra questions round 2" action={<span>ready · 3 signals</span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 6 sources</Button>}>
      <Zone title="Signals" n={3}>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          <Chip icon="clock" onAccept={()=>{}} onDismiss={()=>{}}>{D.productWork.resume}</Chip>
          <Chip icon="radar" onAccept={()=>{}} onDismiss={()=>{}}>{D.interviews.chip}</Chip>
          <Chip icon="rotate-ccw" onAccept={()=>{}} onDismiss={()=>{}}>2 tabs revisit sources already in this Brief</Chip>
        </div>
      </Zone>
      <TrayZone n={6} sources={D.sources.slice(0,6)}/>
    </HudFrame>
    <HudFrame t={t} title="C8-B · Single digest strip" note="One quiet line; expand on demand. Least surface area." header={<Head project="Interviews" brief="Acme interview prep — infra questions round 2" action={<span>ready · saves to <b>Acme prep</b></span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 6 sources</Button>}>
      <Zone title="Signals"><button type="button" className="cat-digest" style={{border:'1px solid var(--hair-strong)',cursor:'pointer'}}><b>3 signals</b> · resume · related Brief · 2 revisits <span style={{marginLeft:'auto'}}>▾</span></button></Zone>
      <TrayZone n={6} sources={D.sources.slice(0,6)}/>
    </HudFrame>
    <HudFrame t={t} title="C8-C · Badge-count popover" note="A counted dot in the chrome; signals live behind it." header={<Head project="Interviews" brief="Acme interview prep — infra questions round 2" action={<span>ready · saves to <b>Acme prep</b></span>} extra={<div style={{marginTop:8,display:'flex',gap:6,alignItems:'center'}}><Badge tone="accent" icon="radar">3</Badge><span style={{font:'400 11px/1 var(--font-mono)',color:'var(--text-3)'}}>signals</span></div>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 6 sources</Button>}>
      <Zone title="Signals — popover open">
        <div className="cat-pick">
          <button type="button" className="cat-pick-row"><span>{D.productWork.resume}</span></button>
          <button type="button" className="cat-pick-row"><span>{D.interviews.chip}</span></button>
          <button type="button" className="cat-pick-row"><span>2 tabs revisit saved sources</span></button>
        </div>
      </Zone>
      <TrayZone n={6} sources={D.sources.slice(0,6)}/>
    </HudFrame>
  </div></section>;
}
function SectionApproval({t}){
  return <section className="cat-sec"><h2>8 · Approval-mode visibility (C9)</h2><p>Graduated, receipted autonomy: how visible is the current write policy?</p>
  <div className="cat-grid">
    <HudFrame t={t} h={470} title="C9-A · Always-visible tag" note="The mode sits in the chrome, permanently." header={<Head action={<span>ready · saves to <b>Kitchen Flooring</b></span>} extra={<div style={{marginTop:8}}><Badge tone="neutral" icon="check">mode: confirm generated writes</Badge></div>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <TrayZone/>
    </HudFrame>
    <HudFrame t={t} h={470} title="C9-B · On-deviation only" note="Silent while routine; the tag appears when the policy engages." header={<Head action={<span>destination changed · confirmation will be asked</span>} extra={<div style={{marginTop:8}}><Badge tone="warn" icon="circle-alert">deviation: new Brief — confirm on save</Badge></div>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <TrayZone/>
    </HudFrame>
    <HudFrame t={t} h={470} title="C9-C · Receipt-line only" note="Mode appears only in the receipt — quietest, auditable after the fact." header={<Head action={<span>saved <b>21:42</b> · receipted</span>}/>}>
      <Zone title="Receipt"><ReceiptCard counts={D.receipt.counts} brief={D.receipt.brief} time="21:42 · mode: confirm generated writes" animate={false}/></Zone>
    </HudFrame>
  </div></section>;
}
function SectionOnboarding({t}){
  return <section className="cat-sec"><h2>9 · Onboarding &amp; setup (C7)</h2><p>Identity surfaces get hero treatment (§9.5) — the one place chrome is not timid.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="First-run hero" note="≥80px identity moment inside the 360px sidebar." header={null}>
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',textAlign:'center',gap:12,paddingTop:22}}>
        <Illustration name="theodolite" width={190} label="Theodolite"/>
        <span style={{display:'flex',alignItems:'center',gap:12}}><svg viewBox="0 0 32 32" width="44" height="44" fill="none" aria-hidden="true"><path d="M22 4v23" stroke="var(--text-1)" strokeWidth="2" strokeLinecap="round"/><path d="M22 12.5A7.5 7.5 0 0 0 14.1 11.8" stroke="#3ECFB2" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 11.8A7.5 7.5 0 0 0 10 18.5" stroke="#FFC945" strokeWidth="2" strokeLinecap="round"/><path d="M10 18.5A7.5 7.5 0 0 0 14.1 25.2" stroke="#FF6B4A" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 25.2A7.5 7.5 0 0 0 22 24.5" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round"/></svg><span style={{font:'300 44px/1 var(--font-display)',letterSpacing:'-.02em',color:'var(--text-1)'}}>dunton</span></span>
        <p style={{margin:0,font:'var(--text-body)',color:'var(--text-2)',maxWidth:250}}>Research, kept! One hotkey sweeps this window into your Notion — citations and all.</p>
        <Button variant="primary" icon="arrow-right">Start setup — 3 steps</Button>
        <span style={{font:'400 11px/1 var(--font-mono)',color:'var(--text-3)'}}>nothing is read until you say so</span>
      </div>
    </HudFrame>
    <HudFrame t={t} title="C7-A · Guided checklist" note="All steps visible; each names its state." header={<div style={{font:'var(--text-title)',color:'var(--text-1)'}}>Set up Dunton</div>} footer={<Button variant="primary" full>Continue — set hotkey</Button>}>
      <div className="cat-check">
        <div className="st" data-done="true"><Badge tone="ok" icon="check">done</Badge>Connect Notion — Research Hub found<span className="k">2 pages</span></div>
        <div className="st" data-done="true"><Badge tone="ok" icon="check">done</Badge>Choose engine — Codex CLI<span className="k">local</span></div>
        <div className="st"><Badge tone="accent" icon="keyboard">next</Badge>Set the summon hotkey<span className="k">⌘⇧S</span></div>
        <div className="st"><Badge tone="neutral">later</Badge>Test sweep on this window<span className="k">~30 s</span></div>
      </div>
      <Zone title="Why these"><p style={{margin:0,font:'var(--text-caption)',color:'var(--text-2)'}}>Dunton writes only to the Hub you pick, through the engine you already authenticate locally.</p></Zone>
    </HudFrame>
    <HudFrame t={t} title="C7-B · Progressive blocking" note="One step at a time; the rest stays ghosted until unblocked." header={<div style={{font:'var(--text-title)',color:'var(--text-1)'}}>Step 1 of 3</div>} footer={<Button variant="primary" full icon="database">Connect Notion</Button>}>
      <Zone title="Connect Notion">
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Illustration name="card-catalog" width={140}/>
          <p style={{margin:0,font:'var(--text-caption)',color:'var(--text-2)'}}>Dunton needs one integration token, scoped to your Research Hub. It can append and update there — never delete, move, share, or publish.</p>
        </div>
      </Zone>
      <Zone title="Then"><p style={{margin:0,font:'400 11px/1.5 var(--font-body)',color:'var(--text-3)'}}>engine · hotkey · test sweep</p></Zone>
    </HudFrame>
    <HudFrame t={t} title="C7-C · Terminal-first" note="For the founding user: paste two commands, done." header={<div style={{font:'var(--text-title)',color:'var(--text-1)'}}>Set up from the terminal</div>} footer={<Button variant="ghost" full>Prefer guided setup?</Button>}>
      <div className="cat-term">{'$ '}<i>dunton init</i>{'\n'}<b>✓</b>{' codex cli found (authenticated)\n'}<b>✓</b>{' arc companion linked\n'}{'→ paste your notion token:\n'}</div>
      <Input icon="key-round" placeholder="secret_…" ariaLabel="Notion token"/>
      <div className="cat-term">{'scope: Research Hub only\nverbs: append · update (receipted)\nnever: delete · move · share · publish'}</div>
    </HudFrame>
    <HudFrame t={t} title="Setup complete — identity peak" note="The wordmark moment; the first receipt teaches the loop." header={null}>
      <div style={{display:'flex',flexDirection:'column',alignItems:'center',textAlign:'center',gap:12,paddingTop:14}}>
        <Illustration name="contour-station" width={150} label="Contour station"/>
        <span style={{font:'600 24px/1.15 var(--font-display)',color:'var(--text-1)',maxWidth:240}}>Ready. This window now remembers House.</span>
        <div style={{width:'100%',textAlign:'left'}}><ReceiptCard counts="test sweep · 2 sources" brief="Scratch" time="now · notion.so/scratch" animate={false}/></div>
      </div>
    </HudFrame>
  </div></section>;
}
function SectionFlow({t}){
  const sweepStages=D.stages.map((s,i)=>({...s,state:i===0?'done':i===1?'active':'pending'}));
  return <section className="cat-sec"><h2>10 · Flow model × ready-state grammar (C1×C5)</h2><p>The coupled axes (Q5): each flow model paired with its natural grammar. Fixed zones + two-row block is the lead (frames 1–6 above); here are the alternates.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="C1-A scrolling thread + C5-A dotline" note="One feed, newest at the bottom — familiar, but the record risks reading as chat." header={<div><ReadyState variant="dotline" sources={8} project="House" brief="Kitchen Flooring" engine="Codex" onPick={()=>{}}/><div className="kit-action">ready · saves to <b>Kitchen Flooring</b></div></div>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <div className="cat-thread">
        <div className="ev"><span className="ts">21:38</span><Badge tone="neutral" icon="radar">window swept into tray — 10 sources</Badge></div>
        <div className="ev"><span className="ts">21:39</span><Chip icon="copy" onAccept={()=>{}} onDismiss={()=>{}}>2 retailer duplicates — remove?</Chip></div>
        <div className="ev"><span className="ts">21:40</span><JobProgress stages={sweepStages} note="reading 3 of 8"/></div>
      </div>
    </HudFrame>
    <HudFrame t={t} title="C1-B staged swap + C5-B chips" note="One stage owns the panel at a time; the chips row is the breadcrumb." header={<div><ReadyState variant="chips" sources={8} project="House" brief="Kitchen Flooring" engine="Codex" onPick={()=>{}}/><div className="kit-action">stage 2 of 4 · tray</div></div>} footer={<div style={{display:'flex',gap:8}}><Button variant="ghost" icon="chevron-left">Context</Button><Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button></div>}>
      <TrayZone/>
    </HudFrame>
    <HudFrame t={t} title="C1-C fixed zones + C5-C block (lead)" note="Context · tray · work · action — every state has a home; nothing jumps." header={<Head action={<span>ready · saves to <b>Kitchen Flooring</b></span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <Zone title="Next"><Chip icon="copy" onAccept={()=>{}} onDismiss={()=>{}}>{D.suggestion}</Chip></Zone>
      <TrayZone/>
    </HudFrame>
  </div></section>;
}
Object.assign(window,{SectionPickers,SectionConfirm,SectionAmbient,SectionApproval,SectionOnboarding,SectionFlow});
