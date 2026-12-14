import React from 'react';
import {Icon} from '../core/Icon.jsx';
import {IconButton} from '../core/IconButton.jsx';
import {Badge} from '../core/Badge.jsx';
const css=`.hud-src{display:flex;align-items:center;gap:10px;padding:var(--row-pad-y) 8px;border-radius:var(--r-card);position:relative;transition:background var(--t-tap) linear}
.hud-src:hover,.hud-src:focus-within{background:var(--hair)}
.hud-src-fav{width:26px;height:26px;border-radius:var(--r-inner);background:var(--surface-sunken);border:1px solid var(--hair);display:grid;place-items:center;color:var(--text-3);flex:none;overflow:hidden}
.hud-src-fav img{width:14px;height:14px;display:block}
.hud-src-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.hud-src-title{font:var(--text-label);color:var(--text-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-src-meta{display:flex;align-items:center;gap:6px;font:400 var(--fs-caption)/1.25 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--text-2);white-space:nowrap;overflow:hidden}
.hud-src-meta i{font-style:normal}
.hud-src-acts{display:flex;gap:2px;flex:none;opacity:0;transition:opacity var(--t-tap) linear}
.hud-src:hover .hud-src-acts,.hud-src:focus-within .hud-src-acts{opacity:1}
.hud-src[data-state="excluded"] .hud-src-title{color:var(--text-3);text-decoration:line-through;text-decoration-color:var(--hair-strong)}
.hud-src[data-state="excluded"] .hud-src-fav{opacity:.5}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-src');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-src';s.textContent=css;document.head.appendChild(s);}
export function SourceRow({source,onToggle,onRemove,onRedact}){
  const s=source;
  const excluded=s.state==='excluded';
  return <div className="hud-src" data-state={s.state||'included'}>
    <span className="hud-src-fav" aria-hidden="true">{s.favicon?<img src={s.favicon} alt=""/>:<Icon name={s.icon||'globe'} size={14}/>}</span>
    <span className="hud-src-main">
      <span className="hud-src-title">{s.title}</span>
      <span className="hud-src-meta">
        <span>{s.origin}</span>{s.size?<><i>·</i><span>{s.size}</span></>:null}
        {excluded&&s.reason?<><i>·</i><span>excluded — {s.reason}</span></>:null}
        {s.sensitivity?<Badge tone="warn" icon="lock">{s.sensitivity}</Badge>:null}
        {s.redacted?<Badge tone="accent" icon="eye-off">redacted</Badge>:null}
        {s.duplicate?<Badge tone="neutral" icon="copy">duplicate</Badge>:null}
      </span>
    </span>
    <span className="hud-src-acts">
      {onRedact?<IconButton name={s.redacted?'eye':'eye-off'} label={s.redacted?'Send unredacted':'Redact before sending'} onClick={()=>onRedact(s)}/>:null}
      {onToggle?<IconButton name={excluded?'plus':'minus'} label={excluded?'Include in sweep':'Exclude from sweep'} onClick={()=>onToggle(s)}/>:null}
      {onRemove?<IconButton name="x" label="Remove from tray" onClick={()=>onRemove(s)}/>:null}
    </span>
  </div>;
}
