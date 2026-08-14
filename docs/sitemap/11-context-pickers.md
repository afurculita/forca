---
page: 11-context-pickers
section: hud-chrome
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 1 (provider chip remembered per window, successor of wedge US-12/US-13), §Decisions 2 (local-first); product/08 (window↔Project binding)
covers: bound-Project context · per-window provider chip
status: draft
---

# 11 — Window Context (Project Binding & Provider Chip)

## Purpose

The deviation surface for window context. v2 has **no pickers on the happy
path**: the Project comes from the MVP's window↔Project binding (not a
picker), and there are no Briefs, so the Brief picker is gone. What remains:
the bound-Project badge (a status + a route to the MVP's binding surface,
never a dropdown of destinations) and the **provider chip** — the one true
picker — remembered per window, local model (Ollama) preselected, agent
harnesses (Claude Code, Codex) as explicit stronger options.

## Wireframe — bound-Project badge popover

```text
┌──────────────────────────────────────────┐
│ ◪ House          ⚡ Ollama ▾    ⌗  ⚙  ✕  │
│ ┌──────────────────────────────────────┐ │
│ │ This window is bound to              │ │
│ │ ◪ House                              │ │
│ │ Sweeps capture into this Project.    │ │
│ │ ────────────────────────────────     │ │
│ │ ↗ Change binding… (Project Home)     │ │
│ └──────────────────────────────────────┘ │
└──────────────────────────────────────────┘
   Unbound window: badge shows "No Project
   bound" and the single affordance is the
   MVP binding flow — sweep stays disabled.
```

## Wireframe — provider chip (per-window)

```text
┌────────────────────────────────────┐
│ Provider — this window             │
│ ● ⚡ Ollama (local)      default   │
│ ○ Claude Code           connected  │
│ ○ Codex                 connected  │
│ ──────────────────────────────     │
│ Local model runs on your machine   │
│ via the Runtime. Harnesses run     │
│ through your own CLI sign-in.      │
│ Remembered for this window.        │
└────────────────────────────────────┘
```

## Content (in vertical order)

- Badge popover: bound Project as fact ("Sweeps capture into this
  Project"), plus a link out to the MVP binding surface — rebinding is not
  an in-HUD act
- Provider chip popover: radio semantics; local model listed first and
  default; per-window memory (changing it sets the window's new default,
  successor of wedge US-12/US-13)
- Provider rows carry connection status; a disconnected provider row links
  to settings/health (pages 00/51) instead of being selectable
- No Brief picker, no project-suggestion chip — both are wedge-era
  constructs with no v2 home

## States

- **Badge popover** — open/closed; pure status + one route out.
- **Unbound window** — badge is the binding affordance; sweep disabled
  until the MVP flow binds the window.
- **Provider chip** — open/closed; selection persists per window; the next
  sweep dispatches with the chosen provider.
- **Provider disconnected** — row disabled with a reason; links to health.
- **Re-run context** (from page 31's quality banner) — the chip pre-opens
  on the stronger options; choosing one re-runs the same sources + question
  as a new Run, and also becomes the window default.

## UX laws

- **Hick's Law** — one real picker (provider), three honest rows.
- **Jakob's Law** — standard macOS popover/menu physics.
- **Tesler's Law** — the binding complexity lives in the MVP flow; the HUD
  shows only its result.
- **Postel's Law** — a wrong binding is fixed by leaving to the binding
  surface, never by a silent in-HUD destination switch.

## Do not

- Never offer a Project dropdown in the HUD — binding changes go through
  the MVP's window↔Project binding surface only.
- No Brief picker, no inline-create form — Briefs do not exist in v2.
- Provider chip never exposes API-key fields — credentials are Runtime
  brokerage; the extension never sees keys.
- Never auto-switch provider (e.g. on slowness) — stronger providers are
  explicit user acts.

## Open challenges

- C3: picker mechanics — popover vs panel takeover vs command palette
  (now scoped to the provider chip alone).
- C5: ready-state grammar decides what badge and chip anchor to.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Make window context legible and correctable in ≤2 interactions:
> the bound Project reads as fact (with one route to change it), and the
> provider chip switches between a local model and stronger harnesses
> without ceremony.
>
> **Layout.** Popovers anchored to the chrome segments of page 10's sidebar;
> must also work in floating HUD and bottom drawer (drawer: popovers become
> bottom sheets).
>
> **Content.** Badge: `House`, "Sweeps capture into this Project", "Change
> binding… (Project Home)". Unbound: "No Project bound" + binding
> affordance. Provider rows: `⚡ Ollama (local) — default`, `Claude Code —
> connected`, `Codex — connected`, with "local model runs on your machine
> via the Runtime; harnesses run through your own CLI sign-in; remembered
> for this window".
>
> **Constraints.** Zero pickers by default — these surfaces exist only for
> deviation. HUD-primary: both anchor in HUD chrome. Permission-posture
> honesty: local-vs-harness difference is a real privacy/egress difference —
> the copy zone must let that read plainly, and credentials never appear in
> the extension.
>
> **Audience.** Keyboard-first; arrow-key navigation in the provider list;
> VoiceOver announces the binding as status ("bound to House"), never as an
> editable field.
>
> **States to design.** Badge popover, unbound window, provider chip
> (default local / harness selected / disconnected row), re-run-with-
> stronger-provider entry, both themes.
>
> **Variations to explore.** 3–5+ distinct takes. Materialize C3 for the
> provider chip: (A) anchored popover as drawn, (B) full-HUD panel
> takeover, (C) inline segmented control in the chrome row. Explore how
> hard the local-vs-harness distinction reads (glyph vs grouped sections vs
> explanatory footer).
>
> **UX-law anchors.** Hick (one real picker); Tesler (binding complexity
> absorbed by the MVP flow).
>
> **Do not.** No Project dropdown; no Brief UI of any kind; no API-key
> fields; no auto-applied provider switches.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframes above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 1,
> §Architecture (credentials + egress); `../product/08-dunton-for-chrome-mvp.md`
> (binding); `./_challenges.md` C3.

## Cross-references

- v2 spec §User flow 1, §Decisions 2, §Architecture ⑤; product/08
- Related pages: 10-hud-layouts, 31-draft-review (re-run entry),
  51-settings-health
