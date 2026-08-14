---
page: 30-sweep-flow
section: action-flow
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 3 (Sweep) + 4 (Progress), §Architecture ④ (Run manager: durable · resumable), §Error handling
covers: capture progress · durable Run state · reattach on reopen
status: draft
---

# 30 — Sweep In Progress (Durable Run)

## Purpose

After dispatch, the HUD shows an honest in-progress state: selected tabs
are captured into the Project as Resources (visible per-tab progress), then
one synthesis Run executes through the Runtime agent gateway. The Run is
**Runtime-owned and durable** — closing the tab or the whole browser does
not kill it; on reopen the **side panel** surfaces the Run and its draft
(review never renders in the HUD). Progress chrome lives in the HUD's
compact line and never blocks browsing.

## Wireframe — sidebar, Run running

```text
┌──────────────────────────────────────────┐
│ ◪ House          ⚡ Ollama      ⌗  ⚙  ✕  │
├──────────────────────────────────────────┤
│ ╔══════════════════════════════════════╗ │
│ ║ ◐ Sweeping 12 sources → House        ║ │
│ ║   via Ollama (local)                 ║ │
│ ║   ⟦●●●●●●●○○○○○⟧  capturing 7/12    ║ │
│ ║   started 14:32 · running 40s        ║ │
│ ║                        [ Cancel ]    ║ │
│ ╚══════════════════════════════════════╝ │
│  Phase: capture → synthesize             │
│         ────────    ······               │
│  This Run continues even if you close    │
│  the panel or the browser — the side     │
│  panel will have the draft.              │
│  ⚠ 1 tab failed to extract — swept with │
│    a URL-only stub citation (view)       │
├──────────────────────────────────────────┤
│  ▤ tray (frozen for this Run)  [view]    │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Run card: source count + destination Project + provider, determinate
  per-tab capture progress, elapsed time, Cancel
- Phase indicator: capture → synthesize (honest about which leg is
  running; the synthesis leg may be indeterminate)
- Durability line: closing the panel or browser does not kill the Run —
  it is Runtime-owned; the side panel surfaces it on reopen (Zeigarnik
  made explicit)
- Per-tab failure ticker: failed extraction = skip with URL-only stub
  citation, sweep proceeds; per-source retry from the tray (v2 §Error
  handling)
- Tray frozen-view access (sources are captured at dispatch)

## States

- **Running** — as drawn; capture leg shows per-tab progress, synthesis
  leg shows provider + elapsed time.
- **Reattached** — HUD reopened mid-Run: same card, no ceremony; after a
  full browser restart the **side panel** leads with the Run state.
- **Cancelling** — confirm-free but explicit; tray + question restored
  verbatim to the armed state (v2 §Error handling: nothing lost).
- **Run failed / timed out** — tray + question preserved; Retry and
  switch-provider offered; the Run manager owns resumption.
- **Slow local model** — elapsed time keeps counting; after a threshold, a
  quiet "Ollama is taking a while — re-run with a stronger provider?" note
  (never auto-switch; same affordance as page 31's quality banner).
- **Completed while closed** — the Run finished in the Runtime: side panel
  leads with the draft (page 31) on reopen; subtle badge on the extension
  icon.

## UX laws

- **Doherty Threshold** — dispatch acknowledges <400ms with the Run card;
  perceived progress via per-tab capture counts.
- **Zeigarnik** — the open Run visibly persists; the durability line
  converts anxiety into trust.
- **Peak-End setup** — the Run's honesty (phases, stub-citation failures
  shown live) is what makes the saved artifact's provenance believable.

## Do not

- No indeterminate global spinner while per-tab capture progress exists.
- Never hide per-tab failures until the end — the ticker shows them live,
  including the URL-only-stub consequence.
- Cancel must never discard the tray or question silently.
- Never imply the browser keeps the Run alive — durability is the
  Runtime's, and the copy zone must say so.

## Open challenges

- C1: within-HUD flow model — does the Run card replace, stack, or scroll?

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Show a running 12-source sweep so honestly that the user is
> comfortable closing the panel — or the whole browser — and can reattach
> later without confusion, knowing the side panel will hold the draft.
>
> **Layout.** Run card region within the sidebar per wireframe; compact
> equivalent for floating HUD (Run pill) and drawer (Run bar). Extension-
> icon badge treatment for completed-while-closed. Side-panel reattach
> entry is page 31's concern — here, design the handoff cue.
>
> **Content.** `Sweeping 12 sources → House · via Ollama (local)`, per-tab
> capture progress 7/12, phase strip capture/synthesize, elapsed time,
> Cancel, failure ticker `1 tab failed to extract — swept with a URL-only
> stub citation`, durability line about closing panel/browser.
>
> **Constraints.** HUD-primary: progress lives in HUD chrome; review never
> does. Permission-posture honesty: the capture leg is writing Resources
> into the user's Project — progress copy says "capturing", not a vague
> "processing"; failures and their stub-citation consequence are visible
> live.
>
> **Audience.** Impatient researcher mid-flow. Progress announced to
> VoiceOver at phase changes only (not per tab); reduced-motion variant
> replaces animation with counters; Cancel keyboard-reachable.
>
> **States to design.** Running (capture leg / synthesis leg), reattached,
> cancelling, Run-failed with Retry + provider switch, slow-local-model
> note, completed-while-closed handoff, both themes.
>
> **Variations to explore.** 3–5+ distinct takes tied to C1: (A) Run card
> replaces the verb area in place, (B) Run appends to a scrolling thread,
> (C) Run collapses into the chrome context line with the body free. Also
> explore progress grammars: segmented per-tab bar vs phase checklist vs
> source-list-with-checkmarks.
>
> **UX-law anchors.** Doherty (immediate acknowledgment); Zeigarnik
> (persistent open loop, explicitly reassured by Runtime durability).
>
> **Do not.** No fake determinate progress on the synthesis leg; no hidden
> failures; no destructive cancel; no implying browser-owned execution.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 3–4,
> §Architecture ④, §Error handling; `./_challenges.md` C1.

## Cross-references

- v2 spec §User flow 3–4, §Architecture ④, §Error handling
- Related pages: 31-draft-review, 40-errors-resilience, 20-source-tray
