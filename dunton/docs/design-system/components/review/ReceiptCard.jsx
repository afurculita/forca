import React,{useEffect,useState} from 'react';
import {Icon} from '../core/Icon.jsx';
import {Button} from '../core/Button.jsx';
import {IconButton} from '../core/IconButton.jsx';
const css=`.hud-receipt{position:relative;background:var(--zone-receipt-ground);border:1px solid var(--zone-receipt-hair);border-top-style:dashed;border-bottom-style:dashed;border-radius:3px;padding:12px 14px;display:flex;flex-direction:column;gap:9px;overflow:hidden}
.hud-receipt-top{display:flex;justify-content:space-between;gap:10px;font:400 var(--fs-micro)/1.2 var(--font-mono);letter-spacing:.05em;color:var(--zone-receipt-ink)}
.hud-receipt-mark{display:flex;align-items:center;gap:10px;color:var(--zone-receipt-ink)}
.hud-receipt-title{font:300 27px/1 var(--font-display);letter-spacing:-.01em;color:var(--text-1)}
.hud-receipt-lines{display:flex;flex-direction:column;gap:3px;font:var(--text-receipt);font-variant-numeric:tabular-nums;color:var(--text-2)}
.hud-receipt-lines b{font-weight:500;color:var(--text-1)}
.hud-receipt-acts{display:flex;gap:8px;align-items:center;position:relative}
.hud-receipt-wm{position:absolute;right:-12px;bottom:-14px;color:var(--zone-receipt);opacity:.16;pointer-events:none}
.hud-receipt-in{animation:hud-receipt-in var(--t-peak) var(--ease-pop) both}
@keyframes hud-receipt-in{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
.hud-cf{position:absolute;top:-8px;width:6px;height:9px;border-radius:1.5px;opacity:0;pointer-events:none;animation:hud-cf-fall var(--t-celebrate) linear both}
@keyframes hud-cf-fall{0%{opacity:0;transform:translateY(-6px) rotate(0deg)}10%{opacity:1}100%{opacity:0;transform:translateY(130px) rotate(300deg)}}
@media (prefers-reduced-motion:reduce){.hud-receipt-in{animation:none}.hud-cf{display:none}}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-receipt');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-receipt';s.textContent=css;document.head.appendChild(s);}
export function ReceiptCard({counts,brief,time,url='#',onCopy,animate=true}){
  const [copied,setCopied]=useState(false);
  useEffect(()=>{if(!copied)return;const t=setTimeout(()=>setCopied(false),2000);return()=>clearTimeout(t)},[copied]);
  return <div className={`hud-receipt${animate?' hud-receipt-in':''}`} role="status" aria-live="polite">
    {animate?['#E4599B','#FF6B4A','#FFC945','#3ECFB2','#8B5CF6','#FF6B4A','#FFC945','#E4599B','#3ECFB2','#8B5CF6'].map((c,i)=><i key={i} className="hud-cf" aria-hidden="true" style={{left:`${6+i*9.5}%`,background:c,animationDelay:`${(i*53)%340}ms`}}></i>):null}
    <div className="hud-receipt-top"><span>dunton — receipt</span>{time?<span>{time.split(' · ')[0]}</span>:null}</div>
    <div className="hud-receipt-mark"><Icon name="check-check" size={24} label="Saved"/><span className="hud-receipt-title">saved!</span></div>
    <div className="hud-receipt-lines">
      <span>{counts}</span>
      <span>→ <b>{brief}</b></span>
      {time?<span>{time}</span>:null}
    </div>
    <div className="hud-receipt-acts">
      <Button size="sm" icon="arrow-up-right" onClick={()=>{if(url&&url!=='#')window.open(url,'_blank')}}>Open in Notion</Button>
      <IconButton name={copied?'check':'copy'} label={copied?'Link copied':'Copy Notion link'} onClick={()=>{setCopied(true);onCopy&&onCopy()}}/>
    </div>
    <svg className="hud-receipt-wm" width="96" height="96" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M22 4v23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M22 12.5a7.5 7.5 0 1 0 0 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
  </div>;
}
