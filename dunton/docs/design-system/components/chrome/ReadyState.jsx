import React from 'react';
import {Icon} from '../core/Icon.jsx';
const css=`.hud-ready-seg{background:none;border:0;padding:2px 4px;margin:-2px -4px;border-radius:var(--r-inner);color:inherit;font:inherit;cursor:pointer}
.hud-ready-seg:hover{background:var(--hair);color:var(--text-1)}
.hud-ready-dot{display:flex;align-items:center;gap:8px;font:var(--text-count);font-variant-numeric:tabular-nums;color:var(--text-1);flex-wrap:wrap}
.hud-ready-dot .hud-ready-n{color:var(--accent-text)}
.hud-ready-dot i{font-style:normal;color:var(--text-3)}
.hud-ready-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.hud-ready-chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:var(--r-pill);background:var(--surface-raised);border:1px solid var(--hair);font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2)}
.hud-ready-chip b{font-weight:500;color:var(--text-1)}
.hud-ready-chip-n{background:var(--accent-dim);border-color:var(--accent-hair);color:var(--accent-text)}
.hud-block{display:flex;flex-direction:column;gap:7px}
.hud-block-r1{display:flex;align-items:baseline;gap:8px}
.hud-block-n{font:300 34px/.95 var(--font-display);font-variant-numeric:tabular-nums;letter-spacing:-.01em;color:var(--text-1)}
.hud-block-cap{font:var(--text-caption);color:var(--text-2)}
.hud-block-eng{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font:var(--text-receipt);color:var(--text-3)}
.hud-block-eng::before{content:"";width:5px;height:5px;border-radius:99px;background:var(--signal-ok)}
.hud-block-path{display:flex;align-items:center;gap:5px;font:var(--text-label);color:var(--text-2);min-width:0}
.hud-block-path .hud-ready-brief{color:var(--text-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-block-path svg{color:var(--text-3)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-ready');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-ready';s.textContent=css;document.head.appendChild(s);}
function Seg({onPick,part,children,pickable}){
  if(!pickable)return <span>{children}</span>;
  return <button type="button" className="hud-ready-seg" onClick={()=>onPick&&onPick(part)} title={`Change ${part}`}>{children}</button>;
}
export function ReadyState({variant='block',sources=0,project,brief,engine,onPick}){
  const pick=!!onPick;
  if(variant==='dotline')return <div className="hud-ready-dot" role="group" aria-label="Ready state">
    <span className="hud-ready-n">{sources} sources</span><i>·</i>
    <Seg onPick={onPick} part="project" pickable={pick}>{project}</Seg><i>·</i>
    <Seg onPick={onPick} part="brief" pickable={pick}>{brief}</Seg><i>·</i>
    <Seg onPick={onPick} part="engine" pickable={pick}>{engine}</Seg>
  </div>;
  if(variant==='chips')return <div className="hud-ready-chips" role="group" aria-label="Ready state">
    <span className="hud-ready-chip hud-ready-chip-n">{sources} sources</span>
    <Seg onPick={onPick} part="project" pickable={pick}><span className="hud-ready-chip"><Icon name="folder-open" size={12}/><b>{project}</b></span></Seg>
    <Seg onPick={onPick} part="brief" pickable={pick}><span className="hud-ready-chip"><Icon name="file-text" size={12}/><b>{brief}</b></span></Seg>
    <Seg onPick={onPick} part="engine" pickable={pick}><span className="hud-ready-chip"><Icon name="terminal" size={12}/><b>{engine}</b></span></Seg>
  </div>;
  return <div className="hud-block" role="group" aria-label="Ready state">
    <div className="hud-block-r1">
      <span className="hud-block-n">{sources}</span><span className="hud-block-cap">sources in this window</span>
      <span className="hud-block-eng"><Icon name="terminal" size={12}/><Seg onPick={onPick} part="engine" pickable={pick}>{engine}</Seg></span>
    </div>
    <div className="hud-block-path">
      <Seg onPick={onPick} part="project" pickable={pick}>{project}</Seg>
      <Icon name="chevron-right" size={12}/>
      <Seg onPick={onPick} part="brief" pickable={pick}><span className="hud-ready-brief">{brief}</span></Seg>
    </div>
  </div>;
}
