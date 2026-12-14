import React from 'react';
import {Badge} from '../core/Badge.jsx';
const css=`.hud-claim{display:flex;flex-direction:column;gap:6px;padding:10px 0;border-top:1px solid var(--hair)}
.hud-claim:first-child{border-top:0;padding-top:0}
.hud-claim-head{display:flex;align-items:center;gap:8px}
.hud-claim-text{font:400 var(--fs-body)/var(--lh-read) var(--font-body);color:var(--text-1);margin:0}
.hud-claim-cites{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.hud-claim-cite{background:none;border:0;padding:2px 5px;border-radius:var(--r-inner);color:var(--zone-review-ink);font:500 var(--fs-caption)/1.25 var(--font-mono);cursor:pointer}
.hud-claim-cite:hover{background:var(--zone-review-ground)}
.hud-claim-cite[disabled]{cursor:default;pointer-events:none}
.hud-claim-detail{font:var(--text-caption);color:var(--text-2);margin:0}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-claim');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-claim';s.textContent=css;document.head.appendChild(s);}
const STATUS={supported:{tone:'ok',icon:'check',label:'supported'},unverified:{tone:'warn',icon:'circle-alert',label:'unverified'},contradicted:{tone:'delta',icon:'git-compare',label:'contradicted'}};
export function ClaimCard({claim,citations=[],status,detail,onOpenCitation}){
  const st=STATUS[status];
  return <div className="hud-claim">
    {st?<div className="hud-claim-head"><Badge tone={st.tone} icon={st.icon}>{st.label}</Badge></div>:null}
    <p className="hud-claim-text">{claim}</p>
    {detail?<p className="hud-claim-detail">{detail}</p>:null}
    {citations.length?<div className="hud-claim-cites" aria-label="Citations">
      {citations.map(c=><button key={c} type="button" className="hud-claim-cite" disabled={!onOpenCitation} onClick={()=>onOpenCitation&&onOpenCitation(c)}>[S{c}]</button>)}
    </div>:null}
  </div>;
}
