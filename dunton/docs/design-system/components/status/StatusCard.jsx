import React from 'react';
import {Illustration} from '../core/Illustration.jsx';
import {Button} from '../core/Button.jsx';
const css=`.hud-status{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:20px 16px;background:var(--zone-status-ground);border:1px solid var(--zone-status-hair);border-radius:var(--r-card);--ill-accent:var(--zone-status)}
.hud-status-title{font:600 var(--fs-title)/1.2 var(--font-display);letter-spacing:var(--track-display);color:var(--text-1)}
.hud-status-body{font:var(--text-caption);color:var(--text-2);max-width:280px;margin:0;text-wrap:pretty}
.hud-status-detail{font:400 var(--fs-caption)/1.35 var(--font-mono);font-variant-numeric:tabular-nums;color:var(--zone-status-ink)}
.hud-status-acts{display:flex;gap:8px;align-items:center;margin-top:2px}
.hud-status .hud-btn-neutral{background:var(--surface-overlay);border-color:var(--zone-status-hair);color:var(--zone-status-ink)}
.hud-status .hud-btn-neutral:hover{background:color-mix(in oklab,var(--zone-status),transparent 86%)}
.hud-status .hud-btn-ghost{color:var(--zone-status-ink)}
.hud-status .hud-btn-ghost:hover{background:color-mix(in oklab,var(--zone-status),transparent 86%);color:var(--zone-status-ink)}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-status');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-status';s.textContent=css;document.head.appendChild(s);}
export const STATUS_KINDS={
offline:{ill:'patch-cable',title:'The companion went quiet',body:'The local bridge isn\u2019t answering \u2014 your tray and draft are safe right here on this window.',cta:'Retry connection',icon:'unplug',detail:'retrying every 20 s'},
provider:{ill:'meter-pegged',title:'Codex hiccuped',body:'The request is saved exactly as sent. Nothing touched Notion.',cta:'Retry sweep',icon:'refresh-cw',detail:'error 500 \u00b7 request kept'},
revoked:{ill:'key-tag',title:'Notion said no',body:'The saved token stopped working. Your draft is kept locally \u2014 relink and it sails through.',cta:'Relink Notion',icon:'key-round',detail:'error 403 \u00b7 relink required'},
missing:{ill:'catalog-gap',title:'That Brief wandered off',body:'It\u2019s not at its saved spot in Notion anymore. Pick it a new home to continue.',cta:'Choose destination',icon:'folder-open',detail:'error 404 \u00b7 record moved'},
rate:{ill:'hourglass',title:'Notion needs a breather',body:'Saving resumes on its own. The draft is queued \u2014 nothing is lost.',cta:'Retry now',icon:'clock',detail:'error 429 \u00b7 retry in 42 s'},
outage:{ill:'semaphore',title:'Notion is having a moment',body:'Their service is down, not your work. The draft is kept and will retry.',cta:'Retry now',icon:'refresh-cw',detail:'error 503 \u00b7 dependency outage'}};
export function StatusCard({kind,title,body,detail,cta,onAction,secondary,compact=false}){
  const k=STATUS_KINDS[kind]||{};
  return <div className="hud-status" role="status">
    <Illustration name={k.ill||'signal-meter'} width={compact?120:160}/>
    <div className="hud-status-title">{title||k.title}</div>
    <p className="hud-status-body">{body||k.body}</p>
    <div className="hud-status-detail">{detail||k.detail}</div>
    <div className="hud-status-acts">
      {onAction?<Button tone="status" icon={k.icon} onClick={onAction}>{cta||k.cta}</Button>:null}
      {secondary||null}
    </div>
  </div>;
}
