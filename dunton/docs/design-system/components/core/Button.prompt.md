Action button for HUD zones — quiet by default, one primary per zone, shortcut-forward (Dunton is hotkey-born).

```jsx
<Button variant="primary" kbd="⌘⇧S">Sweep window</Button>
<Button icon="pencil">Edit tray</Button>
<Button variant="ghost" size="sm">Cancel</Button>
```

Variants: `primary` (accent fill), `neutral` (raised), `ghost`, `danger` (tray removal only — Dunton never deletes remote data). `loading` keeps the label and swaps the icon for a spinner. Never use exclamation marks in labels; verbs state facts ("Retry", "Save to Brief").
- `tone="tray"|"review"|"receipt"|"status"` renders a zone-hued filled button (primary weight, candy edge). Use only inside that zone, and never alongside the zone’s magenta primary.
