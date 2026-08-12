---
page: 51-settings-health
section: panels
traces-to: F-13 (Settings & Connection Health, T1 — FQ-3 accepted); spec §5.6 S-39
covers: S-39
status: draft
---

# 51 — Settings & Connection Health

## Purpose

The single home for every system state the architecture implies: companion
version + transport, per-provider auth, Notion connection + schema
validity, hotkey, export folder — with re-run-validation and
re-test-connection actions. Without this panel each state becomes an
orphan error dialog (the reason F-13 exists).

## Wireframe — sidebar (S-39)

```text
┌──────────────────────────────────────────┐
│ ← Settings                               │
├──────────────────────────────────────────┤
│ CONNECTION HEALTH                        │
│ ● Companion   v1.4.2 · native msg   ✓   │
│               [ re-test ]                │
│ ● Notion      connected · schema ✓      │
│               [ re-validate ]            │
│ ● Codex       signed in             ✓   │
│ ○ Claude Code not signed in         —   │
│               how to connect ▸           │
├──────────────────────────────────────────┤
│ CONTROLS                                 │
│ Hotkey        ⌥Space   change in Arc ▸  │
│ Export folder ~/Sync/dunton    [ pick ]  │
│ Layout        remember per window  ☑    │
├──────────────────────────────────────────┤
│ (T3) APPROVAL MODES → own section, S-54  │
│      see page 67-approval-modes          │
├──────────────────────────────────────────┤
│ ABOUT · activity ▸ · local data ▸        │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- **Connection health block** — one row per dependency (companion, Notion,
  Codex, Claude Code): status glyph, fact detail (version/transport/schema
  validity), inline action (re-test / re-validate / connect pointer)
- **Controls block** — hotkey (pointer to the browser-native shortcut
  setting — extensions can't set it), export folder (T2, F-26), layout
  memory preference
- **T3 slot** — approval-modes section (S-54; designed on page 67)
- Footer: version/about, links to activity history and local-data info

## States

- **S-39 all-healthy** — as drawn; calm, glanceable.
- **Degraded rows** — any row in error links to its recovery surface (page
  00 for auth, 01 for schema, 41 for system states); the row itself shows
  the fact ("schema drifted: Sources missing 'Health'").
- **Re-test / re-validate in flight** — inline spinner on the row only.
- **Export folder unset** (pre-T2 or never used) — quiet unset state; F-26
  flows prompt when first needed.
- **Hotkey conflict** — informational note if Arc reports the shortcut
  unassigned.

## UX laws

- **Recognition over recall** — the four-row health block answers "why
  isn't it working?" in one glance, replacing diagnostic memory.
- **Miller's Law** — three sections max on screen (health / controls /
  about); T3 adds one.
- **Jakob's Law** — macOS System Settings register: rows, trailing
  controls, no cards-in-cards.

## Do not

- No settings for the write policy in v1 — the two-tier policy is not
  user-configurable until F-29 (and then only via page 67's modes).
- Never bury a failing dependency below the fold — degraded rows float to
  top.
- No hotkey capture field (browser owns it) — pointer only.

## Open challenges

- C9: approval-mode section prominence (T3).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** One glanceable panel that answers "is everything connected and
> valid?" with per-dependency facts and inline re-test/re-validate — plus
> the few real controls (hotkey pointer, export folder, layout memory).
>
> **Layout.** Full-body sidebar panel per wireframe; sections health →
> controls → (T3 approval) → about. Drawer variant: two-column settings
> table.
>
> **Content.** Health rows: Companion v1.4.2 native-messaging ✓, Notion
> connected + schema ✓, Codex signed in, Claude Code not signed in (with
> connect pointer). Controls: hotkey ⌥Space pointer, export folder
> `~/Sync/dunton`, layout memory toggle. Degraded example: "schema
> drifted: Sources missing 'Health'".
>
> **Audience.** Founder mid-diagnosis ("why isn't it working?"). Rows and
> actions keyboard-operable; status never color-only (glyph + word);
> VoiceOver reads row = dependency + status + detail.
>
> **States to design.** S-39 healthy, degraded (each row's error variant),
> re-test in flight, export-folder unset, hotkey-conflict note, with T3
> approval section present, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) settings-rows
> register as drawn, (B) status-dashboard-first (health as instrument
> cluster, controls below), (C) diagnostic-timeline (last check, next
> check, per-row history). Materialize C9's options in the T3 section
> placement.
>
> **UX-law anchors.** Recognition over recall (health at a glance); Jakob
> (System Settings register).
>
> **Do not.** No write-policy toggles; no hotkey capture field; no buried
> failures.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-13;
> page 67 for the S-54 section.

## Cross-references

- Spec §4 F-13, §5.6; architecture §9 (checks)
- Related pages: 00-first-run-connection, 01-guided-hub-setup, 41-global-status-family, 67-approval-modes
