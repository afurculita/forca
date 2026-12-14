The HUD chassis — positions itself absolutely inside a `position:relative` host-page stage; layout morphs animate. Every surface carries the survey ground (contours crossed by meridians); the header zone closes with the chain-tick datum rule opening on an origin meridian, never a plain border. Glass by default (opaque fallback via glass={false}; contour={false} for a flat surface).

```jsx
<div style={{position:'relative',height:600}}>
  {/* host page behind */}
  <HUDShell layout="sidebar" header={<ReadyState …/>} footer={<Button variant="primary" full kbd="⌘↩">Survey window</Button>}>
    …zones…
  </HUDShell>
</div>
```

Never propose a different navigation shell — the three layouts are architecture-bound.
