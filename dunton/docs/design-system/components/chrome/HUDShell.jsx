import React from 'react';
const CONTOUR=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='132' height='92' viewBox='0 0 132 92'%3E%3Cg fill='none' stroke='%23000' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M-8 24C12 6 30 14 52 24s44 16 66 2 22-8 30-12'/%3E%3Cpath d='M-8 52C14 34 34 44 56 52s42 14 62 0 20-6 30-10'/%3E%3Cpath d='M-8 80C12 62 32 72 54 80s44 12 64-2 22-4 30-8'/%3E%3Cpath d='M8 0v92M72 0v92' stroke-opacity='.5' stroke-dasharray='1 7'/%3E%3C/g%3E%3C/svg%3E")`;
const css=`.hud-shell{position:absolute;display:flex;flex-direction:column;background-color:var(--surface-panel);border:1px solid var(--glass-edge);border-radius:var(--r-shell);overflow:hidden;box-shadow:var(--shadow-panel);transition:width var(--t-morph) var(--ease-needle),height var(--t-morph) var(--ease-needle),top var(--t-morph) var(--ease-needle),right var(--t-morph) var(--ease-needle),bottom var(--t-morph) var(--ease-needle),left var(--t-morph) var(--ease-needle)}
.hud-shell-glass{background-color:var(--glass-panel);backdrop-filter:blur(var(--glass-blur)) saturate(1.15);-webkit-backdrop-filter:blur(var(--glass-blur)) saturate(1.15)}
.hud-shell-sidebar{top:10px;right:10px;bottom:10px;width:var(--hud-sidebar-w)}
.hud-shell-floating{top:24px;right:24px;width:var(--hud-float-w);height:var(--hud-float-h)}
.hud-shell-drawer{left:10px;right:10px;bottom:10px;height:var(--hud-drawer-h);width:auto}
.hud-shell-contour::before{content:"";position:absolute;inset:0;pointer-events:none;background-color:var(--contour-ink);-webkit-mask:${CONTOUR} repeat;mask:${CONTOUR} repeat;-webkit-mask-size:132px 92px;mask-size:132px 92px}
.hud-shell-datum{flex:none;position:relative;z-index:1;padding:12px var(--panel-pad) 14px}
.hud-shell-datum::after{content:"";position:absolute;left:var(--panel-pad);right:var(--panel-pad);bottom:4px;height:8px;background-image:radial-gradient(circle at 1.5px 1.5px,var(--hair-strong) 1.4px,transparent 1.5px),repeating-linear-gradient(90deg,var(--hair-strong) 0 1px,transparent 1px 14px);background-position:0 0,0 3px;background-repeat:repeat-x;background-size:7px 3px,14px 5px}
.hud-shell-datum::before{content:"";position:absolute;left:var(--panel-pad);bottom:2px;width:2px;height:13px;border-radius:2px;background:var(--accent)}
.hud-shell-body{position:relative;z-index:1;flex:1;overflow:auto;padding:var(--panel-pad);display:flex;flex-direction:column;gap:var(--zone-gap);min-height:0}
.hud-shell-foot{position:relative;z-index:1;flex:none;padding:10px var(--panel-pad);border-top:1px solid var(--hair)}
.hud-shell-grain::after{content:"";position:absolute;inset:0;pointer-events:none;opacity:var(--grain-alpha);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E")}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-shell');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-shell';s.textContent=css;document.head.appendChild(s);}
export function HUDShell({layout='sidebar',glass=true,grain=true,contour=true,header,footer,children,style,className,...rest}){
  return <section className={`hud-shell hud-shell-${layout}${glass?' hud-shell-glass':''}${grain?' hud-shell-grain':''}${contour?' hud-shell-contour':''}${className?' '+className:''}`} style={style} aria-label="Dunton" {...rest}>
    {header?<div className="hud-shell-datum">{header}</div>:null}
    <div className="hud-shell-body">{children}</div>
    {footer?<div className="hud-shell-foot">{footer}</div>:null}
  </section>;
}
