const {HUDShell,ReadyState,JobProgress,SourceTray,SourceRow,QuoteBlock,ClaimCard,DiffBlock,ConfirmCard,ReceiptCard,Button,IconButton,Chip,Badge,StatusCard,EmptyState,Illustration,Input,Kbd}=window.HudsonDesignSystem_109aa6;
const D=window.HUD_DATA;
const catCss=`
body{background:var(--surface-page)}
.cat-wrap{max-width:1480px;margin:0 auto;padding:22px 26px 60px}
.cat-head{display:flex;align-items:flex-end;gap:16px;flex-wrap:wrap;margin-bottom:8px}
.cat-head h1{margin:0;font:650 30px/1 var(--font-display);letter-spacing:-.015em;color:var(--text-1)}
.cat-head h1 i{font-style:normal;color:var(--accent-text)}
.cat-head .m{font:400 12px/1.4 var(--font-mono);color:var(--text-3)}
.cat-sec{margin-top:34px}
.cat-sec>h2{margin:0 0 4px;font:600 18px/1.2 var(--font-display);color:var(--text-1)}
.cat-sec>p{margin:0 0 14px;font:var(--text-caption);color:var(--text-2);max-width:640px}
.cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:16px}
.cat-cell{display:flex;flex-direction:column;gap:8px;min-width:0}
.cat-frame{position:relative;border-radius:var(--r-card);overflow:hidden;border:1px solid var(--hair-strong);background:#EFECE4}
.cat-cap{display:flex;flex-direction:column;gap:2px}
.cat-cap b{font:600 12px/1.3 var(--font-body);color:var(--text-1)}
.cat-cap span{font:400 12px/1.45 var(--font-body);color:var(--text-2)}
.cat-host{position:absolute;inset:0;padding:18px 16px;display:flex;flex-direction:column;gap:9px}
.cat-host .b{height:9px;border-radius:4px;background:#E0DBCE}
.cat-host .t{height:20px;width:55%;border-radius:5px;background:#D8D2C2}
.kit-zone{display:flex;flex-direction:column;gap:8px;flex:none}
.kit-zone>h3{margin:0;font:600 12px/1 var(--font-body);letter-spacing:.08em;text-transform:uppercase;color:var(--text-3);display:flex;align-items:center;gap:8px}
.kit-zone>h3 .n{font:500 12px/1 var(--font-mono);color:var(--text-2)}
.kit-zone>h3 .sp{flex:1;height:1px;background:var(--hair)}
.kit-action{font:400 12px/1.35 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--text-3);margin-top:8px}
.kit-action b{font-weight:500;color:var(--text-2)}
.kit-zones{display:flex;flex-direction:column;gap:var(--zone-gap);flex:1;min-height:0}
.kit-zones[data-layout="drawer"]{display:grid;grid-template-columns:minmax(220px,300px) 1fr;align-items:start}
.kit-sum{margin:0;font:400 13px/1.62 var(--font-body);color:var(--text-1);text-wrap:pretty}
.kit-oq{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.kit-oq li{display:flex;gap:8px;font:var(--text-caption);color:var(--text-2)}
.kit-oq li::before{content:"?";font:600 11px/1.4 var(--font-mono);color:var(--accent-text)}`;
{const prev=document.getElementById('cat-css');if(prev)prev.remove();const s=document.createElement('style');s.id='cat-css';s.textContent=catCss;document.head.appendChild(s);}
function MiniHost(){return <div className="cat-host" aria-hidden="true"><div className="t"></div><div className="b" style={{width:'90%'}}></div><div className="b" style={{width:'84%'}}></div><div className="b" style={{width:'88%'}}></div><div className="b" style={{width:'40%'}}></div><div className="b" style={{width:'86%',marginTop:10}}></div><div className="b" style={{width:'78%'}}></div></div>;}
function Zone({title,n,children,right}){return <section className="kit-zone"><h3>{title}{n!=null?<span className="n">{n}</span>:null}<span className="sp"></span>{right}</h3>{children}</section>;}
function Frame({title,note,h=560,children}){
  return <div className="cat-cell"><div className="cat-frame" style={{height:h}}><MiniHost/>{children}</div><div className="cat-cap"><b>{title}</b>{note?<span>{note}</span>:null}</div></div>;
}
function Head({sources=8,action,project=D.project,brief=D.brief,engine=D.engine,extra}){
  return <div><ReadyState variant="block" sources={sources} project={project} brief={brief} engine={engine} onPick={()=>{}}/>{extra||null}<div className="kit-action">{action}</div></div>;
}
function HudFrame({t,force,title,note,h,header,footer,children}){
  const layout=force||t.layout;
  return <Frame title={title} note={note} h={h}>
    <HUDShell layout={layout} glass={t.glass} header={header} footer={footer}>
      <div className="kit-zones" data-layout={layout}>{children}</div>
    </HUDShell>
  </Frame>;
}
const trimmed=D.sources.filter(s=>s.id!=='s5'&&s.id!=='s6');
function TrayZone({sources=trimmed,variant='list',n,right,inter=true,sweeping=false}){
  const noop=()=>{};
  return <Zone title="Tray" n={n!=null?n:sources.length} right={right}><SourceTray variant={variant} sources={sources} sweeping={sweeping} onToggle={inter?noop:undefined} onRemove={inter?noop:undefined} onRedact={inter?noop:undefined}/></Zone>;
}
function DraftZone({claims=D.claims,summary=D.summary,quotes=D.quotes,oq=D.openQuestions,diff=D.diff}){
  return <Zone title="Draft — generated">
    <div style={{display:'flex',flexDirection:'column',gap:14}}>
      {summary?<p className="kit-sum">{summary}</p>:null}
      {claims?<div>{claims.map(c=><ClaimCard key={c.id} status={c.status} claim={c.claim} detail={c.detail} citations={c.citations} onOpenCitation={()=>{}}/>)}</div>:null}
      {quotes?<Zone title="From your sources">{quotes.map(q=><QuoteBlock key={q.id} quote={q.quote} cite={q.cite} onOpen={()=>{}}/>)}</Zone>:null}
      {oq?<Zone title="Open questions"><ul className="kit-oq">{oq.map((q,i)=><li key={i}>{q}</li>)}</ul></Zone>:null}
      {diff?<Zone title="Write preview"><DiffBlock target={diff.target} summary={diff.summary} lines={diff.lines}/></Zone>:null}
    </div>
  </Zone>;
}
function SectionHappy({t}){
  const sweepStages=D.stages.map((s,i)=>({...s,state:i===0?'done':i===1?'active':'pending'}));
  return <section className="cat-sec"><h2>1 · The happy path</h2><p>Hotkey → remembered context → trim → sweep → cited draft → confirm → receipt. Two keystrokes when nothing deviates (P3). Frames honor the global Tweaks.</p>
  <div className="cat-grid">
    <Frame title="Summon" note="Session over; the hotkey is the product's front door." h={430}>
      <div style={{position:'absolute',left:'50%',top:'46%',transform:'translate(-50%,-50%)',background:'var(--surface-overlay)',border:'1px solid var(--hair-strong)',borderRadius:'var(--r-card)',boxShadow:'var(--shadow-overlay)',padding:'20px 24px',display:'flex',flexDirection:'column',gap:10,alignItems:'center',textAlign:'center'}}>
        <span style={{display:'flex',alignItems:'center',gap:9}}><svg viewBox="0 0 32 32" width="30" height="30" fill="none" aria-hidden="true"><path d="M22 4v23" stroke="var(--text-1)" strokeWidth="2" strokeLinecap="round"/><path d="M22 12.5A7.5 7.5 0 0 0 14.1 11.8" stroke="#3ECFB2" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 11.8A7.5 7.5 0 0 0 10 18.5" stroke="#FFC945" strokeWidth="2" strokeLinecap="round"/><path d="M10 18.5A7.5 7.5 0 0 0 14.1 25.2" stroke="#FF6B4A" strokeWidth="2" strokeLinecap="round"/><path d="M14.1 25.2A7.5 7.5 0 0 0 22 24.5" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round"/></svg><span style={{font:'300 30px/1 var(--font-display)',letterSpacing:'-.02em',color:'var(--text-1)'}}>dunton</span></span>
        <span style={{font:'var(--text-caption)',color:'var(--text-2)'}}>10 tabs · about to be archived</span>
        <Button variant="primary" kbd="⌘⇧S">Summon Dunton</Button>
      </div>
    </Frame>
    <HudFrame t={t} title="Ready — remembered context" note="C5-C two-row block + C1-C fixed zones (the lead pairing). No pickers on the routine path." header={<Head sources={10} action={<span>ready · saves to <b>Kitchen Flooring</b></span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 10 sources</Button>}>
      <Zone title="Next"><Chip icon="copy" onAccept={()=>{}} onDismiss={()=>{}}>{D.suggestion}</Chip></Zone>
      <TrayZone sources={D.sources} n={10}/>
    </HudFrame>
    <HudFrame t={t} title="Tray trimmed" note="Two retailer duplicates removed — kept in the window, just not sent." header={<Head action={<span>ready · saves to <b>Kitchen Flooring</b></span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <Zone title="Next"><Badge tone="neutral" icon="check">2 removed — kept in window, not sent</Badge></Zone>
      <TrayZone/>
    </HudFrame>
    <HudFrame t={t} title="Sweep in progress" note="The radar sweep crosses the tray; the meridian rail settles wave→line as stages complete." header={<Head action={<span>sweeping · nothing written yet</span>}/>} footer={<Button variant="ghost" full>Cancel — keeps the tray</Button>}>
      <Zone title="Sweep"><JobProgress stages={sweepStages} note="reading 3 of 8 · flooringforum.com"/></Zone>
      <TrayZone variant="grid" inter={false} sweeping={true}/>
    </HudFrame>
    <HudFrame t={t} title="Draft review — rich draft" note="C2-A answer-first: summary → claims → quotes → open questions → write preview." header={<Head action={<span>review · <b>3 writes</b> pending confirmation</span>}/>} footer={<ConfirmCard title="Save to Kitchen Flooring" writes={D.writes} onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <TrayZone variant="grid" inter={false}/>
      <DraftZone/>
    </HudFrame>
    <HudFrame t={t} title="Receipt" note="The peak-end: counts, destination, Notion link. Readable on the phone that evening." header={<Head action={<span>saved <b>21:42</b> · receipted</span>}/>} footer={<Button variant="ghost" full icon="rotate-ccw">New sweep</Button>}>
      <Zone title="Receipt"><ReceiptCard counts={D.receipt.counts} brief={D.receipt.brief} time={D.receipt.time} animate={false}/></Zone>
      <Zone title="Later"><Chip tone="context" icon="clock">{D.productWork.resume}</Chip></Zone>
    </HudFrame>
  </div></section>;
}
function SectionBranches({t}){
  const contra=[D.claims[0],{id:'x',status:'contradicted',claim:'SDK A benchmarks fastest for cold starts.',detail:'The benchmark favoring SDK A comes from SDK A\u2019s own blog.',citations:[2,5]},D.claims[2]];
  return <section className="cat-sec"><h2>2 · Draft review — every data branch</h2><p>The branches are the point: rich, contradiction present, open-questions-only, invalid model result.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="Contradiction present" note="Delta is a first-class signal — surfaced, never smoothed over." header={<Head project="Product work" brief="SDK evaluation" action={<span>review · 1 contradiction flagged</span>} extra={<div style={{marginTop:8}}><Badge tone="delta" icon="git-compare">1 contradiction in draft</Badge></div>}/>} footer={<ConfirmCard title="Save to SDK evaluation" writes={[{icon:'plus',text:'5 sources with quotes'},{icon:'pencil',text:'Comparison matrix'},{icon:'plus',text:'1 countercase note'}]} onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <DraftZone summary={'SDK B leads on cold starts once third-party benchmarks are included; SDK A leads only in its own published tests.'} claims={contra} quotes={null} oq={null} diff={null}/>
    </HudFrame>
    <HudFrame t={t} title="Open-questions-only" note="The model found no synthesizable answer — says so plainly, saves the questions." header={<Head sources={3} action={<span>review · <b>1 write</b> pending</span>}/>} footer={<ConfirmCard title="Save to Kitchen Flooring" writes={[{icon:'plus',text:'3 sources'},{icon:'plus',text:'3 open questions'}]} note="No summary was generated — sources disagree. Nothing is invented." onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <DraftZone summary={null} claims={null} quotes={null} diff={null} oq={['Manufacturer spec sheets disagree on radiant-heat limits (27 °C vs 29 °C).','The 2025 revision is paywalled — no accessible source.','Forum consensus predates the revision.']}/>
      <Zone title="Why no summary"><p className="kit-sum" style={{font:'var(--text-caption)',color:'var(--text-2)'}}>Sources conflict on the deciding spec. Dunton saves the questions rather than guessing (P2: nothing generated is passed off as sourced).</p></Zone>
    </HudFrame>
    <HudFrame t={t} title="Invalid model result" note="Unparseable output — kept verbatim, retry named. No work lost." header={<Head action={<span>review failed · request kept</span>}/>} footer={<Button variant="primary" full icon="refresh-cw">Retry synthesis</Button>}>
      <Zone title="Result">
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Badge tone="error" icon="triangle-alert">invalid model result</Badge>
          <p className="kit-sum" style={{font:'var(--text-caption)',color:'var(--text-2)'}}>Codex returned output that doesn't match the draft contract. The raw result and your tray are kept; retrying re-dispatches the same 8 sources.</p>
          <div style={{background:'var(--surface-sunken)',border:'1px solid var(--hair)',borderRadius:'var(--r-inner)',padding:'8px 10px',font:'400 11px/1.5 var(--font-mono)',color:'var(--text-3)',whiteSpace:'pre-wrap'}}>{'{"claims": [{"text": "LVP lands at $3.10–4.12'}…</div>
          <Button variant="ghost" size="sm" icon="copy">Copy raw output</Button>
        </div>
      </Zone>
      <TrayZone variant="grid" inter={false}/>
    </HudFrame>
    <HudFrame t={t} title="Write-preview-first (C2-C)" note="Alternative review IA: the diff leads, prose supports." header={<Head action={<span>review · <b>3 writes</b> pending</span>}/>} footer={<ConfirmCard title="Save to Kitchen Flooring" writes={D.writes} onConfirm={()=>{}} onCancel={()=>{}}/>}>
      <Zone title="Write preview — leads"><DiffBlock target={D.diff.target} summary={D.diff.summary} lines={D.diff.lines}/></Zone>
      <Zone title="Supporting draft"><p className="kit-sum">{D.summary}</p></Zone>
    </HudFrame>
  </div></section>;
}
function SectionStates({t}){
  const sens=[{...D.sources[3]},{id:'x1',title:'Account — My orders',origin:'bigboxretail.com',size:'9 KB',state:'excluded',reason:'login page',sensitivity:'login',icon:'lock'},{id:'x2',title:'Order confirmation #48-2211',origin:'bigboxretail.com',size:'12 KB',state:'excluded',reason:'login page',sensitivity:'login',icon:'lock'}];
  const over=[{...D.sources[7],size:'2.1 MB'}];
  return <section className="cat-sec"><h2>3 · States &amp; branches</h2><p>Sensitive sources, oversized payloads, duplicates, lost companion, failed writes, empty tray — each state has a home, every CTA is real.</p>
  <div className="cat-grid">
    <HudFrame t={t} title="Sensitive-source review" note="Login pages are excluded by default and say so — never 'Dunton protected you'." header={<Head sources={8} action={<span>2 sources excluded: login pages</span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <Zone title="Excluded — needs your call" n={2}>
        <SourceTray variant="list" sources={sens} onToggle={()=>{}} onRemove={()=>{}} onRedact={()=>{}}/>
        <p style={{margin:0,font:'400 11px/1.5 var(--font-body)',color:'var(--text-3)'}}>Include a login page and it is sent redacted by default (eye-off to change).</p>
      </Zone>
    </HudFrame>
    <HudFrame t={t} title="Oversized payload" note="Big PDFs offer an excerpt — the choice is explicit, never silent truncation." header={<Head action={<span>1 source over the 1 MB payload guide</span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 8 sources</Button>}>
      <Zone title="Oversized" n={1}>
        <SourceTray variant="list" sources={over} onToggle={()=>{}} onRemove={()=>{}}/>
        <Chip icon="file-text" onAccept={()=>{}} onDismiss={()=>{}}>Send the 6-page install section only (180 KB)?</Chip>
      </Zone>
      <TrayZone n={7} sources={trimmed.slice(0,5)}/>
    </HudFrame>
    <HudFrame t={t} title="Companion unreachable" note="The tray and draft survive; retry is named and periodic." header={<Head action={<span>offline · tray kept locally</span>}/>} footer={<Button variant="ghost" full disabled>Sweep unavailable offline</Button>}>
      <Zone title="Status"><StatusCard kind="offline" compact onAction={()=>{}}/></Zone>
      <TrayZone variant="grid" inter={false}/>
    </HudFrame>
    <HudFrame t={t} title="Write failed — draft kept" note="Fact + next action; apologize never. The draft is untouched." header={<Head action={<span>write failed · draft kept</span>}/>} footer={<Button variant="primary" full icon="refresh-cw" kbd="↩">Retry write</Button>}>
      <Zone title="Write">
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Badge tone="error" icon="triangle-alert">Notion write failed</Badge>
          <p className="kit-sum" style={{font:'var(--text-caption)',color:'var(--text-2)'}}>Notion write failed. Draft kept. Retry — or copy the draft as Markdown.</p>
          <Button variant="ghost" size="sm" icon="copy">Copy draft as Markdown</Button>
        </div>
      </Zone>
      <DraftZone quotes={null} oq={null} claims={null}/>
    </HudFrame>
    <HudFrame t={t} title="Empty tray" note="Zero-source state: the drawer is open, nothing filed yet." header={<Head sources={0} action={<span>ready · nothing to sweep</span>}/>} footer={<Button variant="primary" full disabled>Sweep window</Button>}>
      <Zone title="Tray" n={0}><EmptyState title="No sources in this window" body="Open tabs appear here when you summon Dunton." action={<Button size="sm" icon="rotate-ccw">Rescan window</Button>}/></Zone>
    </HudFrame>
    <HudFrame t={t} title="Duplicate source" note="Same URL twice — second copy excluded with the reason named." header={<Head sources={9} action={<span>1 duplicate excluded</span>}/>} footer={<Button variant="primary" full kbd="⌘↩">Sweep 9 sources</Button>}>
      <TrayZone sources={[D.sources[3],{...D.sources[3],id:'dup',state:'excluded',reason:'duplicate',duplicate:true},...trimmed.slice(0,3)]} n={9}/>
    </HudFrame>
  </div></section>;
}
function SectionStatus({t}){
  return <section className="cat-sec"><h2>4 · Global status family</h2><p>Extension-native equivalents of a web app's 4xx/5xx pages — designed surfaces with real CTAs, in every theme and layout.</p>
  <div className="cat-grid">
    {['offline','provider','revoked','missing','rate','outage'].map(k=>
      <HudFrame key={k} t={t} h={470} title={{offline:'Companion lost',provider:'Provider 500',revoked:'Notion 403 — token revoked',missing:'Notion 404 — record missing',rate:'429 — rate limited',outage:'503 — dependency outage'}[k]} header={<Head action={<span>{k==='offline'?'offline · tray kept':'error state · work kept'}</span>}/>} footer={k==='rate'?<Button variant="ghost" full>View kept draft</Button>:null}>
        <Zone title="Status"><StatusCard kind={k} onAction={()=>{}}/></Zone>
      </HudFrame>)}
  </div></section>;
}
Object.assign(window,{MiniHost,Zone,Frame,Head,HudFrame,TrayZone,DraftZone,SectionHappy,SectionBranches,SectionStates,SectionStatus});
