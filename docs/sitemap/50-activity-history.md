---
page: 50-activity-history
section: panels
traces-to: F-11 (Activity History); spec §5.6 S-37, S-38
covers: S-37, S-38
status: draft
---

# 50 — Activity History

## Purpose

Local auditability: "what did Dunton write, where, and under which
approval?" Every companion op appends an entry — source origin, project,
action, provider, approval level, resulting Notion record — never
credentials. This panel is where P1's receipts accumulate into a record.

## Wireframe — list (S-37) → entry detail (S-38)

```text
┌──────────────────────────────────────────┐
│ ← Activity                               │
│ ⌕ filter: project ▾  action ▾  today ▾  │
├──────────────────────────────────────────┤
│ TODAY                                    │
│ ● 15:41 add_to_brief · House             │
│   buildhub → Kitchen Flooring   auto ↗  │
│ ● 14:35 sweep_window · House             │
│   12 src → Kitchen Flooring  confirm ↗  │
│ ● 11:02 ask_page · Interviews            │
│   acme.eng → Acme prep       confirm ↗  │
│ YESTERDAY                                │
│ ● 18:20 sweep_window · Product work …    │
├──────────────────────────────────────────┤
│ ▼ 14:35 sweep_window                     │
│   Project   House                        │
│   Sources   12 origins (list ▸)          │
│   Provider  Codex                        │
│   Approval  confirmed (diff shown)       │
│   Wrote     Brief update + 12 source rows│
│   Records   ↗ Kitchen Flooring · ↗ rows │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Panel header + filters (project / action / time)
- Day-grouped entry list: time, action id, project, source→destination
  summary, approval level glyph, Notion link
- Expanded entry detail: full fact sheet — project, source origins,
  provider, approval level (with whether a diff was shown), what was
  written, resulting record links
- Auto-appends explicitly record their exact destination (spec F-11)

## States

- **S-37 list** — populated, day-grouped; filter-active variant.
- **S-38 entry detail** — inline expansion (not a new panel).
- **Empty** — first-run: one quiet line ("actions will be recorded here —
  locally"), no illustration spectacle.
- **Entry for failed op** — failures logged too; entry links to the draft
  if still pending (F-12).
- **T3:** approval column becomes meaningful per-mode (manual / confirm /
  auto — S-54/S-55, page 67).

## UX laws

- **Recognition over recall** — the history answers audit questions
  without the user remembering anything.
- **Miller's Law** — entry rows compress to 4 scannable atoms (time,
  action, route, approval).
- **Jakob's Law** — reads like a system log / Console.app, deliberately.

## Do not

- Never display credentials, tokens, or payload bodies here — facts about
  operations, not contents (F-11).
- No cloud sync framing — this log is local, and saying so is a feature.
- Don't paginate by "load more" theatrics; it's a local list — scroll.

## Open challenges

- C9: approval-mode visibility (the approval column's prominence).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let the user audit every Dunton operation — what ran, on what,
> to where, under which approval — in a local, log-like panel that links
> straight to the resulting Notion records.
>
> **Layout.** Full-body sidebar panel per wireframe: filter row,
> day-grouped list, inline expanding detail. Drawer variant: table-like
> wide rows.
>
> **Content.** Entries across all three projects (House sweep, Interviews
> ask, Product-work sweep) with action ids (`sweep_window`,
> `add_to_brief`, `ask_page`), approval glyphs auto/confirmed, record
> links; expanded fact sheet per wireframe; empty-state line.
>
> **Audience.** Trust-verifying founder, occasionally in audit mood.
> Rows keyboard-expandable; VoiceOver reads row atoms in order;
> links open Notion without losing panel state.
>
> **States to design.** S-37 (populated/filtered/empty), S-38, failed-op
> entry, T3 per-mode approval column, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) log list as drawn,
> (B) route-visual rows (source → destination as a literal mini-path),
> (C) table register (drawer-first, columnar). Explore approval-glyph
> systems per C9.
>
> **UX-law anchors.** Recognition over recall; Jakob (system-log mental
> model).
>
> **Do not.** No payload contents; no cloud framing; no celebration of
> volume ("128 actions this week!").
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-11;
> `./_challenges.md` C9.

## Cross-references

- Spec §4 F-11, §5.6; §7 signal 2 (audit cross-check)
- Related pages: 32-confirm-save, 67-approval-modes, 51-settings-health
