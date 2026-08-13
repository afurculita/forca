import React from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 2px 2px 12px;min-height:28px;border-radius:var(--r-pill);background:var(--accent-dim);border:1px solid var(--accent-hair);color:var(--accent-text);font:500 var(--fs-caption)/1.3 var(--font-body);max-width:100%}
.hud-chip-label{padding:4px 0;display:inline-flex;align-items:center;gap:6px;min-width:0}
.hud-chip-label>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-chip-act{width:24px;height:24px;border-radius:99px;display:grid;place-items:center;border:0;background:transparent;color:inherit;cursor:pointer;flex:none;transition:background var(--t-tap) linear,color var(--t-tap) linear}
.hud-chip-yes:hover{background:var(--btn-accent-fill);color:var(--btn-accent-ink)}
.hud-chip-no:hover{background:var(--hair-strong);color:var(--text-1)}
.hud-chip-context{background:var(--surface-raised);border-color:var(--hair-strong);color:var(--text-2);padding-right:12px}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-chip');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-chip';s.textContent=css;document.head.appendChild(s);}
export function Chip({icon,children,onAccept,onDismiss,tone='suggest',...rest}){
  return <span className={`hud-chip${tone==='context'?' hud-chip-context':''}`} {...rest}>
    <span className="hud-chip-label">{icon?<Icon name={icon} size={13}/>:null}<span>{children}</span></span>
    {tone==='suggest'&&onAccept?<button type="button" className="hud-chip-act hud-chip-yes" aria-label="Accept suggestion" title="Accept" onClick={onAccept}><Icon name="check" size={13}/></button>:null}
    {tone==='suggest'&&onDismiss?<button type="button" className="hud-chip-act hud-chip-no" aria-label="Dismiss suggestion" title="Dismiss" onClick={onDismiss}><Icon name="x" size={13}/></button>:null}
  </span>;
}
