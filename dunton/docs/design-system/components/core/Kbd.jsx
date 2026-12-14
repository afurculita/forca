import React from 'react';
export function Kbd({keys,children}){
  return <kbd className="hud-kbd">{keys?keys.join(' '):children}</kbd>;
}
