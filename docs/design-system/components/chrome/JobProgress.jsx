import React from 'react';
import {Icon} from '../core/Icon.jsx';
const css=`.hud-job{display:flex;flex-direction:column;gap:8px}
.hud-job-stages{display:flex;gap:6px}
.hud-job-stage{flex:1;display:flex;align-items:center;gap:5px;font:500 var(--fs-caption)/1.25 var(--font-mono);letter-spacing:.02em;color:var(--text-3);min-width:0}
.hud-job-stage span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-job-stage[data-state="done"]{color:var(--text-2)}
.hud-job-stage[data-state="active"]{color:var(--accent-text)}
.hud-job-stage[data-state="error"]{color:var(--signal-error)}
.hud-job-dot{width:6px;height:6px;border-radius:99px;background:currentColor;flex:none}
.hud-job-stage[data-state="active"] .hud-job-dot{animation:hud-pulse 1.2s ease-in-out infinite}
@keyframes hud-pulse{0%,100%{opacity:1}50%{opacity:.3}}
@media (prefers-reduced-motion:reduce){.hud-job-stage[data-state="active"] .hud-job-dot{animation:none}}
.hud-job-rail{position:relative;height:10px}
.hud-job-base{position:absolute;left:0;right:0;top:4px;height:2px;background-image:repeating-linear-gradient(90deg,var(--hair-strong) 0 2px,transparent 2px 6px)}
.hud-job-run{position:absolute;left:0;top:4px;height:2px;background:var(--accent);transition:width var(--t-move) var(--ease-needle)}
.hud-job-station{position:absolute;top:1px;width:8px;height:8px;transform:translateX(-50%);border-radius:99px;border:1.5px solid var(--hair-strong);background:var(--surface-panel)}
.hud-job-station[data-on="true"]{border-color:var(--accent);background:var(--accent)}
.hud-job-needle{position:absolute;top:-2px;width:10px;height:14px;transform:translateX(-50%);transition:left var(--t-move) var(--ease-needle)}
.hud-job-needle::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:var(--accent);transform:translateX(-50%)}
.hud-job-needle[data-live="true"]{animation:hud-pulse 1.2s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.hud-job-needle[data-live="true"]{animation:none}}
.hud-job-note{font:var(--text-receipt);color:var(--text-3);font-variant-numeric:tabular-nums}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-job');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-job';s.textContent=css;document.head.appendChild(s);}
export function JobProgress({stages=[],note}){
  const done=stages.filter(s=>s.state==='done').length;
  const active=stages.some(s=>s.state==='active')?0.5:0;
  const pct=stages.length?Math.round(((done+active)/stages.length)*100):0;
  return <div className="hud-job">
    <div className="hud-job-stages">
      {stages.map(s=><div key={s.id} className="hud-job-stage" data-state={s.state}>
        {s.state==='done'?<Icon name="check" size={11}/>:s.state==='error'?<Icon name="triangle-alert" size={11}/>:<span className="hud-job-dot" aria-hidden="true"></span>}
        <span>{s.label}</span>
      </div>)}
    </div>
    <div className="hud-job-rail" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Job progress" title="Survey traverse — stations set as stages complete, meridian at the current position">
      <div className="hud-job-base"></div>
      <div className="hud-job-run" style={{width:pct+'%'}}></div>
      {stages.map((s,i)=><span key={s.id} className="hud-job-station" data-on={s.state==='done'?'true':'false'} style={{left:`calc(${((i+1)/stages.length)*100}% - ${((i+1)/stages.length)*8}px)`}}></span>)}
      <div className="hud-job-needle" data-live={stages.some(s=>s.state==='active')?'true':'false'} style={{left:pct+'%'}}></div>
    </div>
    {note?<div className="hud-job-note" role="status" aria-live="polite">{note}</div>:null}
  </div>;
}
