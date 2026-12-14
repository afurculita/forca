import React from 'react';
import {Icon} from '../core/Icon.jsx';
import {Button} from '../core/Button.jsx';
const css=`.hud-confirm{background:var(--surface-raised);border:1px solid var(--hair-strong);border-radius:var(--r-card);padding:12px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow-raise)}
.hud-confirm-title{font:var(--text-title);color:var(--text-1);letter-spacing:var(--track-display)}
.hud-confirm-writes{display:flex;flex-direction:column;gap:5px;margin:0;padding:0;list-style:none}
.hud-confirm-writes li{display:flex;align-items:center;gap:8px;font:var(--text-receipt);color:var(--text-2)}
.hud-confirm-writes svg{color:var(--accent-text)}
.hud-confirm-note{font:400 var(--fs-caption)/var(--lh-snug) var(--font-body);color:var(--text-2)}
.hud-confirm-acts{display:flex;gap:8px;align-items:center}`;
if(typeof document!=='undefined'){const prev=document.getElementById('hud-css-confirm');if(prev)prev.remove();const s=document.createElement('style');s.id='hud-css-confirm';s.textContent=css;document.head.appendChild(s);}
export function ConfirmCard({title,writes=[],note='Adds are receipted. Nothing else in the Brief changes.',confirmLabel='Confirm save',kbd='↩',onConfirm,onCancel,busy=false}){
  return <div className="hud-confirm" role="group" aria-label={title}>
    <div className="hud-confirm-title">{title}</div>
    {writes.length?<ul className="hud-confirm-writes">{writes.map((w,i)=><li key={i}><Icon name={w.icon||'plus'} size={12}/>{w.text||w}</li>)}</ul>:null}
    <div className="hud-confirm-note">{note}</div>
    <div className="hud-confirm-acts">
      <Button variant="primary" kbd={kbd} loading={busy} onClick={onConfirm}>{confirmLabel}</Button>
      <Button variant="ghost" onClick={onCancel}>Keep editing</Button>
    </div>
  </div>;
}
