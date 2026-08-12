---
page: 11-context-pickers
section: hud-chrome
traces-to: F-04 (badge + context memory), F-05 (provider picker), F-07 (inline create); spec §5.2 S-11…S-15
covers: S-11, S-12, S-13, S-14, S-15
status: draft
---

# 11 — Context Pickers (Project · Brief · Provider)

## Purpose

The three pickers that change the remembered window context — project,
Brief, provider — plus the AI project-suggestion chip and the inline Create
Brief form. All share one picker grammar; all exist only for the deviation
case (P3: the happy path never opens them).

## Wireframe — project picker (S-11) + suggestion chip (S-12)

```text
┌──────────────────────────────────────────┐
│ ◪ House ▾          Codex ▾    ⌗  ⚙  ✕  │
│ ┌──────────────────────────────────────┐ │
│ │ Switch project                       │ │
│ │ ● House                              │ │
│ │ ○ Interviews                         │ │
│ │ ○ Product work                       │ │
│ │ ──────────────────────────────       │ │
│ │ + New project (opens Notion)         │ │
│ └──────────────────────────────────────┘ │
│ ╭──────────────────────────────────────╮ │
│ │ ⌁ These sources look like           │ │
│ │   Interviews / Acme prep             │ │
│ │        [ Accept ]      [ Dismiss ]   │ │
│ ╰──────────────────────────────────────╯ │
└──────────────────────────────────────────┘
```

## Wireframe — Brief picker + inline create (S-13, S-14) · provider (S-15)

```text
┌──────────────────────────────────────┐  ┌────────────────────────────┐
│ Brief in House                       │  │ Engine                     │
│ ⌕ filter briefs…                     │  │ ● Codex        connected   │
│ ● Kitchen Flooring      (remembered) │  │ ○ Claude Code  connected   │
│ ○ Garden fence                       │  │ Runs locally via your CLI  │
│ ○ Heat-pump quotes                   │  │ sign-in. Per-request.      │
│ ─────────────────────────────        │  └────────────────────────────┘
│ + Create Brief                       │
│ ┌──────────────────────────────────┐ │
│ │ Name: <new brief name>           │ │
│ │ in House    [ Create ] [ Cancel ]│ │
│ └──────────────────────────────────┘ │
└──────────────────────────────────────┘
```

## Content (in vertical order)

- Picker popover anchored to its chrome segment (badge / Brief / engine)
- Remembered value marked and preselected; radio semantics
- Brief picker: type-to-filter, then **+ Create Brief** expanding to an
  inline one-field form (name; project fixed to active project)
- Suggestion chip: source-derived project suggestion, Accept / Dismiss only
- Provider rows carry connection status; disconnected provider row links to
  page 00/51 instead of being selectable

## States

- **S-11 project picker** — open/closed; selection persists per window.
- **S-12 suggestion chip** — appears when sources mismatch the badge
  (Interviews scenario); explicit accept required, never auto-applied;
  dismiss remembers the dismissal for this session.
- **S-13 Brief picker** — remembered default first; filter for long lists.
- **S-14 inline create** — expanding form; creating shows in-flight row,
  then resumes the interrupted flow with the new Brief selected (F-07).
- **S-15 provider picker** — per-request switch; becomes the window's new
  default; disconnected state disables selection with a reason.
- **Empty project list / empty Brief list** — first-use: create affordance
  leads (Brief) or points to Notion (project).

## UX laws

- **Hick's Law** — pickers list real options only (3 projects, a handful of
  Briefs); filter appears only past ~7 items.
- **Jakob's Law** — standard macOS popover/menu physics.
- **Von Restorff** — the suggestion chip is the one visually distinct
  element: it is AI opinion, not state.
- **Postel's Law** — accept a messy tab set; the chip proposes, the user
  disposes.

## Do not

- Never auto-switch project on suggestion — explicit accept is a spec
  invariant (F-04).
- No nested modals: inline create expands within the picker, never stacks.
- Provider picker never exposes API-key fields (F-05: local CLIs only).

## Open challenges

- C3: picker mechanics — popover vs panel takeover vs command palette.
- C5: ready-state grammar decides what these pickers anchor to.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let the user change project, Brief, or engine in ≤2
> interactions when the remembered context is wrong — and accept or dismiss
> an AI project suggestion without it ever self-applying.
>
> **Layout.** Popovers anchored to the chrome segments of page 10's sidebar;
> must also work in floating HUD and bottom drawer (drawer: pickers become
> bottom sheets). Suggestion chip sits between chrome and context line.
>
> **Content.** Projects: House, Interviews, Product work. Briefs in House:
> Kitchen Flooring (remembered), Garden fence, Heat-pump quotes. Engines:
> Codex (connected), Claude Code (connected) with "runs locally via your CLI
> sign-in" reassurance. Chip copy: "These sources look like Interviews /
> Acme prep" + Accept/Dismiss. Inline create: name field, fixed project,
> Create/Cancel.
>
> **Audience.** Keyboard-first; arrow-key navigation in pickers; chip
> reachable and dismissible by keyboard; VoiceOver announces suggestion as
> "suggestion", never as applied state.
>
> **States to design.** S-11…S-15, inline-create in flight, disconnected
> provider row, empty Brief list, long Brief list with filter.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C3 options:
> (A) anchored popovers as drawn, (B) full-HUD panel takeover per picker,
> (C) one command-palette that fuzzy-matches across project/Brief/engine in
> a single field. Explore chip placements (inline strip vs toast-like vs
> attached to badge).
>
> **UX-law anchors.** Von Restorff (chip distinctness = trust boundary);
> Hick (short honest lists).
>
> **Do not.** No auto-applied suggestions; no stacked modals; no API-key UI.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframes above; `../product-spec.md` §4
> F-04/F-05/F-07; `./_challenges.md` C3.

## Cross-references

- Spec §4 F-04, F-05, F-07; §5.2
- Related pages: 10-hud-layouts, 01-guided-hub-setup, 65-brief-peek
