---
page: 33-ask-this-page
section: action-flow
traces-to: F-14 (Ask This Page, T2); spec §5.4 S-27, S-28, S-29
covers: S-27, S-28, S-29
status: superseded
lifecycle: superseded
successor: 06b-page-chat-and-promotion.md
---

> **Superseded historical concept — not an implementation contract.**
> Asking about a page before it is filed anywhere now lives in
> [06b — Page chat and promotion](06b-page-chat-and-promotion.md), a
> provisional Thread per
> [ADR-0024's note](../../decisions/ADR-0024-note-provisional-page-threads.md).
> Asking about an already-captured page lives in the tiered Thread composer
> ([06 — Project Threads](06-project-threads.md),
> [ADR-0024](../../decisions/ADR-0024-central-project-threads.md)): capture
> the page, select it as a chip, ask at Tier 0/1. Cited multi-source
> synthesis remains sweep-wedge v2
> ([specs/2026-08-13-sweep-wedge-v2-design.md](../../specs/2026-08-13-sweep-wedge-v2-design.md)),
> where tray-narrowing + a comparative question covers this case with the
> same synthesis output shape.

# 33 — Ask This Page

## Purpose

Mid-session comprehension: ask a question about the current page (plus
explicitly added tabs) and get a per-claim-cited answer — without pasting
into a chat tab. Answers can join the Brief through the same confirm rails.
Interviews scenario: `ask_page` on the CTO's post — "what does this imply
about their infra stack?"

## Wireframe — question input (S-28) → cited answer (S-29)

```text
┌──────────────────────────────────────────┐
│ ← Ask this page                          │
│ ▤ 1 source: acme.eng/cto-post   [+ add] │
├──────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ │
│ │ What does this imply about their     │ │
│ │ infra stack?                      ⏎ │ │
│ └──────────────────────────────────────┘ │
│  Recent: "salary bands?" · "tech debt?"  │
├──────────────────────────────────────────┤
│ ANSWER                        ⟨generated⟩│
│ Likely self-hosted k8s: the post cites   │
│ node-pool autoscaling tuning and…        │
│ CLAIMS                             3     │
│ │ “we tuned our node pools by hand”     │
│ │ ▸ acme.eng · 15:04 · excerpt          │
│ OPEN QUESTIONS                     1     │
│ • Cloud provider not stated              │
│ ╔══════════════════════════════════════╗ │
│ ║ [ Add answer to Brief… ]  [ Done ]   ║ │
│ ╚══════════════════════════════════════╝ │
└──────────────────────────────────────────┘
   S-27 (pre-T2): verb visible but returns
   "Ask this page arrives with the rails
    update — not available yet."
```

## Content (in vertical order)

- Action header + single-source tray (current page) with explicit add
- Question input — single field, submit on ⏎; recent questions as chips
  (session-local, not a chat history)
- Answer view: inherits page 31's two-register grammar (generated answer,
  quoted claims with provenance, open questions)
- Optional rail: "Add answer to Brief…" → page 32 confirm flow; Done exits
  without writing

## States

- **S-27 reserved (pre-T2)** — verb present in the HUD verb list but
  invoking returns a designed structured `not_implemented` state (calm,
  dated, no error styling); shared with compare_tabs.
- **S-28 question input** — empty, typing, submitted-disabled.
- **S-29 cited answer** — sparse (1 claim) and normal variants.
- **Answer without Brief-worthy content** — rail collapses to Done only.
- **In-flight** — reuses page 30's job grammar with 1-source scale.

## UX laws

- **Jakob's Law** — input feels like a search field, not a chat composer;
  one question, one answer, no transcript.
- **Doherty Threshold** — single-page ask should feel near-instant;
  skeleton answer regions during the run.
- **Gestalt (inherited)** — register split identical to page 31; users
  must not relearn it.

## Do not

- No conversation thread — Dunton is not a chat tab (spec §1). Each ask is
  a discrete act; "recent" chips are shortcuts, not history UI.
- Never auto-add the answer to the Brief — the rail goes through page 32.
- S-27 must not look broken — it is a promise, not an error.

## Open challenges

- C1: flow model (input↔answer transition); C2: answer IA inherits the
  draft-review resolution.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Answer one question about the current page with citations, in a
> shape that is deliberately NOT a chat — and offer the answer to the Brief
> through the standard confirm rails.
>
> **Layout.** Sidebar per wireframe: header + 1-source tray, question
> field, answer inheriting page 31's register grammar, action rail. Drawer
> variant: input docks above the drawer's verb row.
>
> **Content.** Interviews scenario: source `acme.eng/cto-post`, question
> "What does this imply about their infra stack?", generated answer with 3
> quoted claims + provenance, open question "cloud provider not stated",
> `Add answer to Brief… / Done`. S-27 copy: calm not-yet message.
>
> **Audience.** Mid-reading researcher; question typed in <5s. Input
> autofocuses on invoke; ⏎ submits; VoiceOver announces answer arrival.
>
> **States to design.** S-27, S-28 (empty/typing), S-29 (sparse/normal),
> in-flight, no-Brief-worthy-content, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) input-morphs-into-
> answer as drawn, (B) question pinned as title with answer below, (C)
> verb-first — question typed directly into the compact chrome line.
> Explore S-27 treatments: dimmed verb + tooltip vs invoked-then-explained
> vs roadmap chip.
>
> **UX-law anchors.** Jakob (search-not-chat mental model); Doherty
> (skeleton answer regions).
>
> **Do not.** No transcript UI; no auto-save of answers; no error styling
> on S-27.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-14;
> page 31 register grammar.

## Cross-references

- Spec §4 F-14, §5.4; architecture §4.2 (reserved contract IDs)
- Related pages: 31-draft-review, 32-confirm-save, 34-compare-tabs
- Successor: [06b — Page chat and promotion](06b-page-chat-and-promotion.md)
