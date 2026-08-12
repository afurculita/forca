---
page: 40-errors-resilience
section: errors
traces-to: F-12 (Resilience & Draft Recovery); spec §5.5 S-33, S-34, S-35, S-36
covers: S-33, S-34, S-35, S-36
status: draft
---

# 40 — Errors & Resilience (In-Flow)

## Purpose

The four in-flow failure states of the action pipeline. Design contract:
every failure preserves user work — the tray survives, drafts persist,
retries are explicit, nothing replays in the background. Calm failure (P5)
is a feature, not a fallback. (Ambient/system-level status lives on page
41.)

## Wireframe — companion unreachable (S-33) · write failed (S-36)

```text
┌──────────────────────────────────────────┐
│ ⚠ Companion unreachable                 │
│ Your 12 sources are safe in the tray.    │
│ The request was not sent.                │
│ [ Retry ]  [ Switch engine ▾ ]           │
│ ▸ Troubleshoot in Settings               │
├──────────────────────────────────────────┤
│ ⚠ Notion write failed                   │
│ Draft kept locally — nothing was lost.   │
│ ┌ draft: 12 sources + conclusion ──────┐ │
│ │ (read-only preview, expandable)      │ │
│ └──────────────────────────────────────┘ │
│ [ Retry write ]      last try 15:44      │
│ Dunton never retries in the background.  │
└──────────────────────────────────────────┘
```

## Content (in vertical order — shared error anatomy)

- Fact headline (what failed, no blame, no apology theater)
- Preservation line — the first sentence after any failure states what is
  safe (tray / draft / request)
- Explicit recovery actions (Retry / Switch engine / Edit selection);
  never more than two primary paths
- Context link (settings for connection issues; history for write issues)
- The no-background-replay guarantee, stated where relevant

## States

- **S-33 companion/provider unreachable** — tray preserved; Retry / switch
  provider; distinguishes companion-down vs provider-down in the detail
  line.
- **S-34 invalid or incomplete model result** — draft area shows the
  failure; **no save control rendered at all** (not disabled — absent);
  Retry re-runs, "view raw result" for the curious.
- **S-35 per-source extraction failure** — inside the job/draft flow: the
  exact captured URL + timestamp, edit-selection / retry-source actions;
  non-blocking for the other sources.
- **S-36 Notion write failed** — local draft kept + explicit Retry; retry
  success → normal S-26 receipt.

## UX laws

- **P5 / error-recovery psychology** — preservation-first copy converts
  failure into demonstrated trustworthiness; this is where daily-tool
  loyalty is won.
- **Hick's Law** — max two recovery actions per state.
- **Zeigarnik** — kept drafts stay visibly pending (badge on chrome) until
  saved or discarded.
- **Von Restorff** — warning register distinct from both content registers
  (source/generated) — a third, unmistakable voice.

## Do not

- Never render a disabled save on S-34 — absence, not disablement (spec:
  "error, no save control").
- Never auto-retry anything (F-12: no background replay).
- No stacking multiple error banners; failures queue into one surface.
- No "Something went wrong" — every state names its exact failure.

## Open challenges

- C1 (where errors render in the flow model).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Design the four in-flow failure states so that each one's first
> impression is "my work is safe", and each recovery is one explicit
> action.
>
> **Layout.** In-place within the sidebar action flow (replacing the job
> card or draft area); shared error anatomy per wireframe: headline →
> preservation line → actions → context link. Floating-HUD and drawer
> compressions.
>
> **Content.** S-33 `Companion unreachable / Your 12 sources are safe in
> the tray`; S-34 invalid-result with absent save; S-35 per-source row
> `forum.diy · captured 14:31 · extraction failed` with edit/retry; S-36
> `Draft kept locally — nothing was lost` + `Dunton never retries in the
> background`.
>
> **Audience.** User mid-flow whose evening's research is at stake. Errors
> announced assertively to VoiceOver; recovery actions keyboard-first; no
> color-only severity signaling.
>
> **States to design.** S-33 (companion vs provider variants), S-34, S-35
> (single + multiple failed sources), S-36 (first failure + after-retry-
> success transition to receipt), pending-draft chrome badge, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) in-place replacement
> as drawn, (B) error as a pinned strip above preserved content (draft
> stays visible), (C) error-as-state-of-the-job-card (page 30 grammar
> extended). Explore preservation-line treatments: sentence vs inventory
> chips ("tray ✓ · draft ✓ · request ✗").
>
> **UX-law anchors.** Hick (two actions max); Zeigarnik (pending drafts
> visible until resolved).
>
> **Do not.** No disabled-save on S-34; no auto-retry; no generic error
> copy; no stacked banners.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-12;
> `../architecture.md` §8 resilience table.

## Cross-references

- Spec §4 F-12, §5.5; architecture §8
- Related pages: 30-sweep-flow, 41-global-status-family, 51-settings-health
