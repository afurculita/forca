import React from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-input{display:flex;align-items:center;gap:8px;height:var(--control-h);padding:0 10px;background:var(--surface-sunken);border:1px solid var(--hair-strong);border-radius:var(--r-control);color:var(--text-1);transition:border-color var(--t-tap) linear}
.hud-input:focus-within{outline:2px solid var(--focus-ring);outline-offset:1px}
.hud-input input{border:0;background:transparent;color:inherit;font:var(--text-body);outline:0;width:100%;min-width:0;font-variant-numeric:tabular-nums}
.hud-input input::placeholder{color:var(--text-3)}
.hud-input .hud-input-icon{color:var(--text-3);flex:none}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-input');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-input';s.textContent=css;document.head.appendChild(s);}
export function Input({icon,ariaLabel,style,trailing,...rest}){
  return <div className="hud-input" style={style}>
    {icon?<span className="hud-input-icon"><Icon name={icon} size={14}/></span>:null}
    <input aria-label={ariaLabel} {...rest}/>
    {trailing||null}
  </div>;
}
