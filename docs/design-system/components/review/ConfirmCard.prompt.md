Specific confirmation (C6-A inline): lists every write before it happens; generated content never auto-saves (§9.2).

```jsx
<ConfirmCard title="Save to Kitchen Flooring" writes={[
  {icon:'plus',text:'12 sources with quotes'},
  {icon:'pencil',text:'Summary — 4 paragraphs'},
  {icon:'plus',text:'2 open questions'}]} onConfirm={save} onCancel={back}/>
```

The cancel verb is "Keep editing" — never a bare destructive-feeling "Cancel".
