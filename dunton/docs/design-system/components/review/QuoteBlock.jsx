import React from 'react';
const css=`.hud-quote{position:relative;background:var(--zone-review-ground);border:1px solid var(--zone-review-hair);border-radius:var(--r-card);padding:10px 14px 9px 34px;font:400 var(--fs-body)/var(--lh-read) var(--font-body);font-style:italic;color:var(--text-1)}
.hud-quote::before{content:"\\201C";position:absolute;left:11px;top:4px;font:600 26px/1 var(--font-display);font-style:normal;color:var(--zone-review-ink)}
.hud-quote-cite{display:flex;align-items:center;gap:6px;margin-top:6px;font:var(--text-receipt);font-style:normal;color:var(--zone-review-ink);min-width:0}
.hud-quote-cite em{font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hud-quote-idx{background:none;border:0;padding:1px 4px;margin:-1px -4px;border-radius:var(--r-inner);color:var(--zone-review-ink);font:500 var(--fs-caption)/1.25 var(--font-mono);cursor:pointer}
.hud-quote-idx:hover{background:var(--zone-review-hair)}
.hud-quote-idx[disabled]{cursor:default;pointer-events:none}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-quote');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-quote';s.textContent=css;document.head.appendChild(s);}
export function QuoteBlock({quote,cite,onOpen}){
  return <figure className="hud-quote" style={{margin:0}}>
    {quote}
    {cite?<figcaption className="hud-quote-cite">
      <button type="button" className="hud-quote-idx" disabled={!onOpen} onClick={()=>onOpen&&onOpen(cite)}>[S{cite.index}]</button>
      <em>{cite.title}</em><span>—</span><span>{cite.origin}</span>
    </figcaption>:null}
  </figure>;
}
