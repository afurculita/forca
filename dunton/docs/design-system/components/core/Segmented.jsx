import React,{useRef} from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-seg{display:inline-flex;background:var(--surface-sunken);border:1px solid var(--hair);border-radius:var(--r-control);padding:2px;gap:2px}
.hud-seg-opt{height:calc(var(--control-h) - 6px);min-height:24px;padding:0 10px;border-radius:calc(var(--r-control) - 3px);font:500 var(--fs-caption)/1 var(--font-body);color:var(--text-2);display:inline-flex;align-items:center;gap:6px;border:1px solid transparent;background:transparent;cursor:pointer;white-space:nowrap;transition:background var(--t-tap) linear,color var(--t-tap) linear}
.hud-seg-opt:hover{color:var(--text-1)}
.hud-seg-opt[aria-checked="true"]{background:var(--surface-raised);color:var(--text-1);border-color:var(--hair-strong);box-shadow:var(--shadow-raise)}
.hud-seg-full{display:flex;width:100%}
.hud-seg-full .hud-seg-opt{flex:1;justify-content:center}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-seg');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-seg';s.textContent=css;document.head.appendChild(s);}
export function Segmented({options,value,onChange,ariaLabel,full=false,...rest}){
  const ref=useRef(null);
  const idx=options.findIndex(o=>o.value===value);
  const onKey=e=>{
    if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;
    e.preventDefault();
    const next=options[(idx+(e.key==='ArrowRight'?1:options.length-1))%options.length];
    onChange&&onChange(next.value);
    const btns=ref.current.querySelectorAll('button');const i=options.indexOf(next);if(btns[i])btns[i].focus();
  };
  return <div ref={ref} role="radiogroup" aria-label={ariaLabel} className={`hud-seg${full?' hud-seg-full':''}`} onKeyDown={onKey} {...rest}>
    {options.map(o=><button key={o.value} type="button" role="radio" aria-checked={o.value===value} tabIndex={o.value===value?0:-1} className="hud-seg-opt" title={o.title||undefined} onClick={()=>onChange&&onChange(o.value)}>{o.icon?<Icon name={o.icon} size={13}/>:null}{o.label}</button>)}
  </div>;
}
