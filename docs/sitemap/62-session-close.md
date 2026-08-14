---
page: 62-session-close
section: decision-memory
traces-to: F-19 (Session Close); spec §5.7 S-42, S-43
covers: S-42, S-43
status: deferred
lifecycle: deferred
successor: ../product/08-dunton-for-chrome-mvp.md
phase: post-3 (Project re-entry enhancement)
---

> **Deferred historical concept — not an implementation contract.** Phase 1
> already owns trustworthy Project re-entry and Working Set restoration;
> any later summary must be a local Project artifact, not a Brief workflow.

# 62 — Session Close & Resume Banner

## Purpose

End-of-session capture: sources, conclusion so far, open questions, and a
concise "resume here" handoff — so re-entering the Brief days later costs
seconds, not a re-read. The other half is the payoff: the next HUD open on
that Brief leads with the handoff.

## Wireframe — close draft (S-42) → resume banner (S-43)

```text
┌──────────────────────────────────────────┐
│ Close session · Kitchen Flooring         │
├──────────────────────────────────────────┤
│ SESSION SUMMARY               ⟨generated⟩│
│ Sources this session      12             │
│ Conclusion so far                        │
│ ┌ Engineered oak ≤15mm viable; lean    ┐ │
│ │ herringbone if UFH compat confirms   │ │
│ └──────────────────────────────────────┘ │
│ Open questions            2              │
│ RESUME HERE                              │
│ ┌ Next: call fitter re: UFH compat;    ┐ │
│ │ then price 14mm herringbone range    │ │
│ └──────────────────────────────────────┘ │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Confirm & close session ]  [ ✕ ]   ║ │
│ ╚══════════════════════════════════════╝ │
├──────────────────────────────────────────┤
│ ── days later, HUD opens on this Brief ──│
│ ╭──────────────────────────────────────╮ │
│ │ ⟲ Resume · Kitchen Flooring · 3d ago │ │
│ │ "Call fitter re: UFH compat; then    │ │
│ │  price 14mm herringbone range"       │ │
│ │ [ Open Brief peek ]      [ Dismiss ] │ │
│ ╰──────────────────────────────────────╯ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- **S-42 draft:** session facts (source count), conclusion-so-far
  (editable generated text), open questions, "resume here" handoff
  (editable — it's the artifact the user meets next time); confirm goes
  through the §3.3 material-change rule
- **S-43 banner:** compact resume card on next HUD open for that Brief —
  age, handoff text, Open-Brief-peek / Dismiss

## States

- **S-42** — post-sweep invocation (prefilled from the draft) and
  standalone invocation (built from Brief + session).
- **Edit-before-confirm** — both conclusion and handoff inline-editable.
- **S-43 fresh** (< a week) vs **stale** (older: shows date prominently).
- **Dismissed banner** — dismiss is per-session; the handoff stays in the
  Brief (and in Brief Peek, page 65).
- **Banner + other signals** — coexistence with revisit chips/related-
  Brief banner is governed by the C8 signal-strip resolution (page 66).

## UX laws

- **Zeigarnik closed properly** — session close is the deliberate closing
  of the open loop; the design should feel like putting tools away.
- **Serial position** — the handoff is written last, met first.
- **Peak-End** — for a whole research session, this confirm is the end;
  pair its receipt with page 32's grammar.

## Do not

- Never auto-generate-and-save the close without the confirm — it writes
  generated content to the Brief (§3.3).
- The banner never blocks the ready state — it sits above it, dismissible,
  one per Brief.
- Don't let the handoff balloon — it is deliberately concise (spec:
  "concise 'resume here' handoff").

## Open challenges

- C8: ambient-signal placement (banner vs strip vs digest).

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Close a research session into a confirmable handoff
> (conclusion so far + "resume here"), and pay it off with a resume banner
> the next time the HUD opens on that Brief.
>
> **Layout.** S-42 as a draft-flow panel (page 31/32 grammar); S-43 as a
> compact banner card in page 10's signal strip. Both per wireframe;
> sidebar-first with drawer adaptations.
>
> **Content.** Kitchen-flooring close: 12 sources, conclusion-so-far,
> 2 open questions, handoff "Call fitter re: UFH compat; then price 14mm
> herringbone range"; banner `Resume · Kitchen Flooring · 3d ago` +
> handoff + Open-Brief-peek/Dismiss.
>
> **Audience.** Tired end-of-session user (make confirm effortless) and
> future returning user (make the banner instantly orienting). Editable
> fields keyboard-reachable; banner announced first by VoiceOver on open.
>
> **States to design.** S-42 (post-sweep + standalone), edit-in-place,
> S-43 fresh/stale/dismissed, coexistence with revisit chips, both
> themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) form-like close as
> drawn, (B) "closing ritual" single-card summary with one edit affordance,
> (C) checklist-close (confirm each element separately). For S-43: card
> banner vs single-line strip vs Brief-peek auto-lead. Materialize C8
> options where signals coexist.
>
> **UX-law anchors.** Zeigarnik (deliberate loop-closing); Peak-End
> (session's final act).
>
> **Do not.** No confirm-free saves; no blocking banners; no essay-length
> handoffs.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-19;
> `./_challenges.md` C8.

## Cross-references

- Spec §4 F-19, §5.7; §2.3
- Related pages: 31-draft-review, 32-confirm-save, 65-brief-peek, 66-resurfacing-revisit
