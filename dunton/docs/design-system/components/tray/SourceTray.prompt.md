The consent tray (C4): every source the AI will read, visible and editable before dispatch — nothing silent.

```jsx
<SourceTray variant="list" sources={sources} onToggle={t} onRemove={r} onRedact={d}/>
```

`grid` compresses 12+ sources into favicon chips (sensitive ones keep a lock flag) and takes `sweeping` — the level line that scans down the grid while a job reads the tray; `accordion` groups by origin. Use `list` when consent detail matters, `grid` for the compact ready state.
