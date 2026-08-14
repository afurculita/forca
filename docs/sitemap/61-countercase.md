---
page: 61-countercase
section: decision-memory
traces-to: F-18 (Countercase); spec §5.7 S-41
covers: S-41
status: deferred
lifecycle: deferred
successor: ../roadmap/00-implementation-sequence.md#phase-6--browser-runs-and-bounded-automation
phase: 6 (optional Project Run)
---

> **Deferred historical concept — not an implementation contract.** Re-derive
> only after Phase 3 reviewed Runs and Phase 6 Project synthesis work exist.

# 61 — Countercase

## Purpose

On demand, argue against the Brief's current conclusion: cited evidence
and weak assumptions built from the Brief's own sources (+ tray if
provided). Counteracts confirmation bias at the moment a decision forms.
Product-work scenario: "the benchmark favoring SDK A comes from SDK A's
own blog."

## Wireframe — countercase result (S-41)

```text
┌──────────────────────────────────────────┐
│ ← Countercase · SDK choice Brief         │
│ Current conclusion: "Adopt SDK A"        │
├──────────────────────────────────────────┤
│ THE CASE AGAINST             ⟨generated⟩ │
│ ┌ 1. Benchmark bias ───────────────────┐ │
│ │ The perf claim favoring SDK A comes  │ │
│ │ from SDK A's own blog.               │ │
│ │ ▸ sdk-a.dev/blog · manufacturer ⚑   │ │
│ ├ 2. Maturity risk ────────────────────┤ │
│ │ 40% of cited issues <6 months old    │ │
│ │ ▸ github.com · today                 │ │
│ └──────────────────────────────────────┘ │
│ WEAK ASSUMPTIONS                    2    │
│ • "Pricing stays flat" — no source       │
│ • "Self-hosting unneeded" — untested     │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Record to Brief… ]   [ Dismiss ]   ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
```

## Content (in vertical order)

- Header: the Brief + its current conclusion verbatim (the thing under
  attack — always visible while reading the case)
- Numbered countercase points — generated register, each with cited
  provenance; source-health badges (page 63) do heavy lifting here
  (manufacturer ⚑)
- Weak-assumptions list — assumptions with no source or untested status
- Rail: Record to Brief… (a material change → page 32 diff+confirm) /
  Dismiss

## States

- **S-41 result** — as drawn.
- **No conclusion yet** — invoking on a conclusion-less Brief returns a
  designed "nothing to argue against — record a conclusion first" state
  (pointer to page 64).
- **Thin countercase** — honest "the case against is weak: 1 minor point"
  — a *finding*, rendered confidently, not padded.
- **With tray sources** — header notes "including 3 tray sources".
- **In-flight** — page 30 job grammar.

## UX laws

- **Confirmation-bias countering (Von Restorff applied)** — the
  countercase must look structurally different from a draft answer; it is
  an adversarial voice, not more synthesis.
- **Serial position** — conclusion shown first (anchor), strongest
  counterpoint immediately after.
- **Peak-End** — a recorded countercase that changes a decision is T3's
  keep-signal (spec §7.6); the record action deserves weight.

## Do not

- Never soften the countercase with reassurance ("but overall you're
  right!") — it argues one side; the user synthesizes.
- No padding thin cases into fake rigor.
- Recording always goes through diff+confirm — a countercase is a
  material Brief change (§3.3).

## Open challenges

- C2 (inherits draft IA); adversarial-register visual language is new —
  explore in variations.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Present a deliberate, cited argument against the Brief's
> current conclusion — visually distinct from normal synthesis — plus the
> conclusion's weak assumptions.
>
> **Layout.** Full-body result panel per wireframe: pinned conclusion
> header, numbered case points, weak assumptions, record/dismiss rail.
> Sidebar-first; drawer variant.
>
> **Content.** SDK scenario: conclusion "Adopt SDK A"; points benchmark-
> bias (manufacturer-source badge) and maturity-risk with provenances;
> weak assumptions "pricing stays flat — no source", "self-hosting
> unneeded — untested"; `Record to Brief… / Dismiss`.
>
> **Audience.** A decider about to commit. The adversarial register must
> read instantly ("this is the case against"); VoiceOver announces
> "countercase, 2 points, 2 weak assumptions"; keyboard rail.
>
> **States to design.** S-41 full, no-conclusion state, thin-case state,
> with-tray-sources note, in-flight, both themes.
>
> **Variations to explore.** 3–5+ distinct takes on the adversarial
> register: (A) numbered brief-of-opposition as drawn, (B) two-column
> conclusion-vs-counter layout, (C) annotation mode — the conclusion text
> itself marked up with objections. Explore weak-assumption treatments:
> list vs per-point footnotes vs confidence meters.
>
> **UX-law anchors.** Von Restorff (adversarial voice distinct from
> synthesis); serial position (anchor conclusion first).
>
> **Do not.** No both-sides softening; no padded rigor; no direct-save
> bypass of diff+confirm.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-18;
> pages 31/63.

## Cross-references

- Spec §4 F-18, §5.7; §2.3
- Related pages: 60-brief-delta, 63-source-health, 64-decision-ledger, 66 (revisit entry point)
