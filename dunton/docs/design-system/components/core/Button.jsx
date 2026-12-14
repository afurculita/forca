import React from 'react';
import {Icon} from './Icon.jsx';
const css=`.hud-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:var(--control-h);padding:0 14px;border-radius:var(--r-control);border:1px solid transparent;font:var(--text-label);color:var(--text-1);background:transparent;cursor:pointer;white-space:nowrap;font-variant-numeric:tabular-nums;transition:background var(--t-tap) linear,border-color var(--t-tap) linear,color var(--t-tap) linear,transform var(--t-tap) linear}
.hud-btn:active{transform:translateY(1px)}
.hud-btn[disabled]{opacity:.45;pointer-events:none}
.hud-btn-primary{background:var(--btn-fill,var(--btn-accent-fill));color:var(--btn-ink,var(--btn-accent-ink));font-weight:600;box-shadow:0 2px 0 var(--btn-edge,color-mix(in oklab,var(--btn-accent-fill),#000 28%))}
.hud-btn-primary:hover{background:color-mix(in oklab,var(--btn-fill,var(--btn-accent-fill)),#fff 10%)}
.hud-btn-primary:active{box-shadow:0 1px 0 var(--btn-edge,color-mix(in oklab,var(--btn-accent-fill),#000 28%))}
.hud-btn-tone-tray{--btn-fill:var(--zone-tray);--btn-ink:var(--on-tray);--btn-edge:color-mix(in oklab,var(--zone-tray),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-review{--btn-fill:var(--zone-review);--btn-ink:var(--on-review);--btn-edge:color-mix(in oklab,var(--zone-review),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-receipt{--btn-fill:var(--zone-receipt);--btn-ink:var(--on-receipt);--btn-edge:color-mix(in oklab,var(--zone-receipt),#000 30%);--btn-kbd-plate:rgba(255,255,255,.45)}
.hud-btn-tone-status{--btn-fill:var(--btn-status-fill);--btn-ink:var(--btn-status-ink);--btn-edge:color-mix(in oklab,var(--btn-status-fill),#000 30%)}
.hud-btn-neutral{background:var(--surface-raised);border-color:var(--accent-hair);color:var(--accent-text);box-shadow:var(--shadow-raise)}
.hud-btn-neutral:hover{background:var(--accent-dim)}
.hud-btn-ghost{color:var(--text-2)}
.hud-btn-ghost:hover{background:var(--accent-dim);color:var(--accent-text)}
.hud-btn-danger{color:var(--signal-error)}
.hud-btn-danger:hover{background:var(--signal-error-dim)}
.hud-btn-sm{height:var(--control-h-sm);padding:0 10px;font:500 var(--fs-caption)/1.2 var(--font-body)}
.hud-btn-full{width:100%}
.hud-btn kbd{border:0;background:var(--btn-kbd-plate,rgba(0,0,0,.28));color:inherit;margin-left:2px}
.hud-btn-ghost kbd,.hud-btn-neutral kbd,.hud-btn-danger kbd{background:var(--surface-sunken);border:1px solid var(--hair)}
@keyframes hud-spin{to{transform:rotate(360deg)}}
.hud-spin{animation:hud-spin .9s linear infinite}
@media (prefers-reduced-motion:reduce){.hud-spin{animation-duration:2.5s}}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-btn');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-btn';s.textContent=css;document.head.appendChild(s);}
export function Button({variant='neutral',tone,size='md',icon,kbd,loading=false,full=false,disabled=false,type='button',children,...rest}){
  const isz=size==='sm'?13:15;
  const v=tone?'primary':variant;
  return <button type={type} disabled={disabled} className={`hud-btn hud-btn-${v}${tone?` hud-btn-tone-${tone}`:''}${size==='sm'?' hud-btn-sm':''}${full?' hud-btn-full':''}`} {...rest}>
    {loading?<Icon name="loader-circle" size={isz} className="hud-spin"/>:(icon?<Icon name={icon} size={isz}/>:null)}
    {children}
    {kbd?<kbd>{kbd}</kbd>:null}
  </button>;
}
