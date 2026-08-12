---
page: 30-sweep-flow
section: action-flow
traces-to: F-01 (Sweep Window), F-12 (durable job state); spec §5.4 S-21
covers: S-21
status: draft
---

# 30 — Sweep In Progress (Durable Job State)

## Purpose

The spine of the wedge: after dispatch, the HUD shows a durable, honest
in-progress state — which sources are being processed, by which engine,
toward which Brief — that survives HUD close/reopen and never blocks the
user's browsing.

## Wireframe — sidebar, job running

```text
┌──────────────────────────────────────────┐
│ ◪ House ▾          Codex ▾    ⌗  ⚙  ✕  │
├──────────────────────────────────────────┤
│ ╔══════════════════════════════════════╗ │
│ ║ ◐ Sweeping 12 sources                ║ │
│ ║   → Kitchen Flooring · via Codex     ║ │
│ ║   ⟦●●●●●●○○○○○○⟧  extracting 7/12   ║ │
│ ║   started 14:32 · running 40s        ║ │
│ ║                        [ Cancel ]    ║ │
│ ╚══════════════════════════════════════╝ │
│  Phase: extract → redact → synthesize    │
│         ────────   ······    ······      │
│  You can close this panel — the sweep    │
│  continues and the draft will wait.      │
│  ⚠ 1 source failed to extract (view)    │
├──────────────────────────────────────────┤
│  ▤ tray (locked during run)   [view]     │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Job card: action name + source count, destination Brief + engine
  (pending-destination chrome requirement, F-02), determinate per-source
  progress where possible, elapsed time, Cancel
- Phase indicator: extract → redact → synthesize (honest about which leg is
  running; synthesis leg may be indeterminate)
- Reassurance line: closing the HUD does not kill the job (Zeigarnik made
  explicit)
- Per-source failure ticker → links into S-35 (page 40)
- Tray locked-view access (sources are frozen at dispatch)

## States

- **S-21 running** — as drawn; approval-mode indicator attaches when F-29 ships
  (S-55, page 67).
- **Reopened mid-job** — HUD reopens on the job card, not the ready state;
  same card, "reattached" without ceremony.
- **Cancelling** — confirm-free but explicit; tray restored intact to the
  armed state (nothing lost, F-12).
- **Long-running / slow provider** — elapsed time keeps counting; after a
  threshold, a quiet "Codex is taking longer than usual · switch engine
  next time?" note (never auto-switch).
- **Completed while closed** — next HUD open leads with the finished draft
  (page 31); completion also announced via a subtle badge on the extension
  icon.

## UX laws

- **Doherty Threshold** — dispatch acknowledges <400ms with the job card;
  perceived progress via per-source counts.
- **Zeigarnik** — open job visibly persists; reassurance copy converts
  anxiety into trust.
- **Peak-End setup** — the run's honesty (phases, failures shown live) is
  what makes the save receipt believable later.

## Do not

- No indeterminate global spinner when per-source progress exists.
- Never hide per-source failures until the end — the ticker shows them live.
- Cancel must never discard the tray or the partial state silently (F-12).

## Open challenges

- C1: within-HUD flow model — does the job card replace, stack, or scroll?

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Show a running 12-source sweep so honestly that the user is
> comfortable closing the panel and browsing on — and can reattach later
> without confusion.
>
> **Layout.** Job card region within the sidebar per wireframe; compact
> equivalent for floating HUD (job pill) and drawer (job bar). Extension-
> icon badge treatment for completed-while-closed.
>
> **Content.** `Sweeping 12 sources → Kitchen Flooring · via Codex`,
> per-source progress 7/12, phase strip extract/redact/synthesize, elapsed
> time, Cancel, failure ticker `1 source failed to extract`, reassurance
> line about closing.
>
> **Audience.** Impatient researcher mid-flow. Progress announced to
> VoiceOver at phase changes only (not per source); reduced-motion variant
> replaces animation with counters; Cancel keyboard-reachable.
>
> **States to design.** S-21 running, reopened-mid-job, cancelling,
> slow-provider note, completed-while-closed re-entry, with approval-mode
> indicator (T3), both themes.
>
> **Variations to explore.** 3–5+ distinct takes tied to C1: (A) job card
> replaces the verb area in place, (B) job appends to a scrolling thread
> above the verbs, (C) job collapses into the chrome context line with the
> body free. Also explore progress grammars: segmented per-source bar vs
> phase checklist vs source-list-with-checkmarks.
>
> **UX-law anchors.** Doherty (immediate acknowledgment); Zeigarnik
> (persistent open loop, explicitly reassured).
>
> **Do not.** No fake determinate progress on the synthesis leg; no hidden
> failures; no destructive cancel.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4
> F-01/F-12; `./_challenges.md` C1.

## Cross-references

- Spec §4 F-01, F-12; §5.4
- Related pages: 31-draft-review, 40-errors-resilience, 67-approval-modes
