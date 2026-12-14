import React from 'react';
import {Illustration} from '../core/Illustration.jsx';
const css=`.hud-empty{--ill-accent:var(--zone-tray);display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:22px 14px}
.hud-empty-title{font:600 var(--fs-body-lg)/1.3 var(--font-display);color:var(--text-1)}
.hud-empty-body{font:var(--text-caption);color:var(--text-2);max-width:260px;margin:0;text-wrap:pretty}
.hud-empty-act{margin-top:4px}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-empty');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-empty';s.textContent=css;document.head.appendChild(s);}
export function EmptyState({illustration='card-catalog',title,body,action,width=140}){
  return <div className="hud-empty">
    <Illustration name={illustration} width={width}/>
    <div className="hud-empty-title">{title}</div>
    {body?<p className="hud-empty-body">{body}</p>:null}
    {action?<div className="hud-empty-act">{action}</div>:null}
  </div>;
}
