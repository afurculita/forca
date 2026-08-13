import React from 'react';
const css=`.hud-diff{border:1px solid var(--hair);border-radius:var(--r-card);overflow:hidden;background:var(--surface-panel)}
.hud-diff-head{padding:7px 12px;background:var(--surface-sunken);font:var(--text-receipt);color:var(--text-2);display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--hair)}
.hud-diff-head b{font-weight:500;color:var(--text-1)}
.hud-diff-body{padding:8px 12px;display:flex;flex-direction:column}
.hud-diff-line{display:flex;gap:10px;padding:2px 0;font:400 var(--fs-caption)/var(--lh-snug) var(--font-body)}
.hud-diff-g{font:500 var(--fs-caption)/var(--lh-snug) var(--font-mono);width:10px;flex:none;text-align:center}
.hud-diff-line[data-k="add"]{color:var(--text-1)}
.hud-diff-line[data-k="add"] .hud-diff-g{color:var(--accent-text)}
.hud-diff-line[data-k="del"]{color:var(--text-3);text-decoration:line-through;text-decoration-color:var(--hair-strong)}
.hud-diff-line[data-k="del"] .hud-diff-g{color:var(--text-3);text-decoration:none}
.hud-diff-line[data-k="ctx"]{color:var(--text-2)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-diff');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-diff';s.textContent=css;document.head.appendChild(s);}
export function DiffBlock({target,summary,lines=[]}){
  return <div className="hud-diff">
    <div className="hud-diff-head"><b>{target}</b>{summary?<span>{summary}</span>:null}</div>
    <div className="hud-diff-body">
      {lines.map((l,i)=><div key={i} className="hud-diff-line" data-k={l.kind}>
        <span className="hud-diff-g" aria-hidden="true">{l.kind==='add'?'+':l.kind==='del'?'−':''}</span>
        <span>{l.kind==='add'?<span className="sr-only-none"></span>:null}{l.text}</span>
      </div>)}
    </div>
  </div>;
}
