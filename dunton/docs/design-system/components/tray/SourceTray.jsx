import React,{useState} from 'react';
import {Icon} from '../core/Icon.jsx';
import {SourceRow} from './SourceRow.jsx';
const css=`.hud-tray-list{display:flex;flex-direction:column;gap:1px}
.hud-tray-grid{position:relative;display:flex;flex-wrap:wrap;gap:6px;overflow:hidden;border-radius:var(--r-card);padding:2px}
.hud-tray-sweepline{position:absolute;left:0;right:0;height:26px;top:-26px;pointer-events:none;background:linear-gradient(180deg,transparent,color-mix(in oklab,var(--zone-tray),transparent 82%) 62%,var(--zone-tray-hair));animation:hud-level 2.6s cubic-bezier(.5,0,.5,1) infinite}
@keyframes hud-level{0%{top:-26px}55%,100%{top:100%}}
@media (prefers-reduced-motion:reduce){.hud-tray-sweepline{display:none}}
.hud-tray-cell{width:32px;height:32px;border-radius:var(--r-inner);background:var(--zone-tray-ground);border:1px solid var(--zone-tray-hair);display:grid;place-items:center;color:var(--zone-tray-ink);position:relative;cursor:default}
.hud-tray-cell img{width:15px;height:15px}
.hud-tray-cell[data-state="excluded"]{opacity:.45;border-style:dashed}
.hud-tray-cell-flag{position:absolute;top:-5px;right:-5px;width:14px;height:14px;border-radius:99px;background:var(--signal-warn);color:var(--surface-panel);display:grid;place-items:center}
.hud-tray-group{border-top:1px solid var(--hair)}
.hud-tray-group:first-child{border-top:0}
.hud-tray-ghead{display:flex;align-items:center;gap:8px;width:100%;padding:8px 8px;background:none;border:0;font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2);cursor:pointer;border-radius:var(--r-inner)}
.hud-tray-ghead:hover{background:var(--zone-tray-ground);color:var(--zone-tray-ink)}
.hud-tray-ghead .n{margin-left:auto;font:400 var(--fs-micro)/1 var(--font-mono);color:var(--text-3)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-tray');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-tray';s.textContent=css;document.head.appendChild(s);}
export function SourceTray({variant='list',sources=[],onToggle,onRemove,onRedact,sweeping=false}){
  const [open,setOpen]=useState({});
  if(variant==='grid')return <div className="hud-tray-grid" role="list" aria-label="Sources" aria-busy={sweeping||undefined}>
    {sweeping?<span className="hud-tray-sweepline" aria-hidden="true"></span>:null}
    {sources.map(s=><span key={s.id} role="listitem" className="hud-tray-cell" data-state={s.state||'included'} title={`${s.title} — ${s.origin}${s.state==='excluded'?' (excluded)':''}`}>
      {s.favicon?<img src={s.favicon} alt=""/>:<Icon name={s.icon||'globe'} size={14}/>}
      {s.sensitivity?<span className="hud-tray-cell-flag" title={s.sensitivity}><Icon name="lock" size={8}/></span>:null}
    </span>)}
  </div>;
  if(variant==='accordion'){
    const groups={};sources.forEach(s=>{(groups[s.origin]=groups[s.origin]||[]).push(s)});
    return <div aria-label="Sources by origin">
      {Object.entries(groups).map(([origin,list])=>{
        const isOpen=open[origin]!==false;
        return <div key={origin} className="hud-tray-group">
          <button type="button" className="hud-tray-ghead" aria-expanded={isOpen} onClick={()=>setOpen(o=>({...o,[origin]:!isOpen}))}>
            <Icon name={isOpen?'chevron-down':'chevron-right'} size={13}/>{origin}<span className="n">{list.length}</span>
          </button>
          {isOpen?<div className="hud-tray-list">{list.map(s=><SourceRow key={s.id} source={s} onToggle={onToggle} onRemove={onRemove} onRedact={onRedact}/>)}</div>:null}
        </div>;
      })}
    </div>;
  }
  return <div className="hud-tray-list" aria-label="Sources">{sources.map(s=><SourceRow key={s.id} source={s} onToggle={onToggle} onRemove={onRemove} onRedact={onRedact}/>)}</div>;
}
