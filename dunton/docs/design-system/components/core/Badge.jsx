import React from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-badge{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:var(--r-pill);font:500 var(--fs-micro)/1 var(--font-mono);font-variant-numeric:tabular-nums;letter-spacing:.02em;border:1px solid transparent;white-space:nowrap}
.hud-badge-neutral{background:var(--surface-sunken);color:var(--text-2);border-color:var(--hair)}
.hud-badge-accent{background:var(--accent-dim);color:var(--accent-text);border-color:var(--accent-hair)}
.hud-badge-ok{background:var(--signal-ok-dim);color:var(--signal-ok)}
.hud-badge-warn{background:var(--signal-warn-dim);color:var(--signal-warn)}
.hud-badge-error{background:var(--signal-error-dim);color:var(--signal-error)}
.hud-badge-delta{background:var(--signal-delta-dim);color:var(--signal-delta)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-badge');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-badge';s.textContent=css;document.head.appendChild(s);}
export function Badge({tone='neutral',icon,children,...rest}){
  return <span className={`hud-badge hud-badge-${tone}`} {...rest}>{icon?<Icon name={icon} size={11}/>:null}{children}</span>;
}
