import React from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-iconbtn{display:grid;place-items:center;width:var(--control-h-sm);height:var(--control-h-sm);border-radius:var(--r-control);border:1px solid transparent;background:transparent;color:var(--text-2);cursor:pointer;transition:background var(--t-tap) linear,color var(--t-tap) linear,border-color var(--t-tap) linear}
.hud-iconbtn:hover{background:var(--hair);color:var(--text-1)}
.hud-iconbtn:active{transform:translateY(1px)}
.hud-iconbtn[disabled]{opacity:.45;pointer-events:none}
.hud-iconbtn-neutral{background:var(--surface-raised);border-color:var(--hair-strong)}
.hud-iconbtn-neutral:hover{background:color-mix(in oklab,var(--surface-raised),var(--text-1) 6%)}
.hud-iconbtn[aria-pressed="true"]{background:var(--accent-dim);color:var(--accent-text);border-color:var(--accent-hair)}
.hud-iconbtn-md{width:var(--control-h);height:var(--control-h)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-iconbtn');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-iconbtn';s.textContent=css;document.head.appendChild(s);}
export function IconButton({name,label,size='sm',variant='ghost',active,disabled=false,iconSize,...rest}){
  return <button type="button" disabled={disabled} aria-label={label} title={label} aria-pressed={active===undefined?undefined:active} className={`hud-iconbtn${variant==='neutral'?' hud-iconbtn-neutral':''}${size==='md'?' hud-iconbtn-md':''}`} {...rest}><Icon name={name} size={iconSize||15}/></button>;
}
