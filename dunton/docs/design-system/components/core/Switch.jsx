import React from 'react';
const css=`.hud-switch{display:inline-flex;align-items:center;gap:10px;min-height:28px;cursor:pointer;font:var(--text-label);color:var(--text-1);position:relative}
.hud-switch input{position:absolute;opacity:0;width:1px;height:1px}
.hud-switch-track{width:34px;height:18px;border-radius:99px;background:var(--surface-sunken);border:1px solid var(--hair-strong);position:relative;flex:none;transition:background var(--t-quick) var(--ease-needle),border-color var(--t-quick) linear}
.hud-switch-knob{position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:99px;background:var(--text-2);transition:transform var(--t-quick) var(--ease-needle),background var(--t-quick) linear}
.hud-switch input:checked~.hud-switch-track{background:var(--accent);border-color:transparent}
.hud-switch input:checked~.hud-switch-track .hud-switch-knob{transform:translateX(16px);background:var(--on-accent)}
.hud-switch input:focus-visible~.hud-switch-track{outline:2px solid var(--focus-ring);outline-offset:2px}
.hud-switch input:disabled~*{opacity:.45}
.hud-switch input:disabled~span{cursor:default}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-switch');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-switch';s.textContent=css;document.head.appendChild(s);}
export function Switch({checked,onChange,label,disabled=false,...rest}){
  return <label className="hud-switch" {...rest}>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e=>onChange&&onChange(e.target.checked)}/>
    <span className="hud-switch-track" aria-hidden="true"><span className="hud-switch-knob"></span></span>
    {label?<span>{label}</span>:null}
  </label>;
}
