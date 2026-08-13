The global status family (§11.8) — six designed first-class failure states with monoline illustration, calm copy, and a real CTA. No failure loses work (P5).

```jsx
<StatusCard kind="offline" onAction={retry}/>
<StatusCard kind="rate" detail="error 429 · retry in 18 s" onAction={retryNow} secondary={<Button variant="ghost" size="sm">View kept draft</Button>}/>
```

Copy rules: state the fact, name what's kept, name the next action. Never apologize twice, never blame.
