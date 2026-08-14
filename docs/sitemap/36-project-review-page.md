---
page: 36-project-review-page
section: action-flow
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 5 ("Open as page" → full-width Project review view), §Decisions 5 (long drafts escalate to a full Project review page), §Data model
covers: full-width draft review · saved-artifact reading · full-width confirm
status: planned
---

# 36 — Full-Width Project Review View ("Open as page")

## Purpose

The escalation target of the side panel's **"Open as page"**: a full
browser-tab view inside the Project for reading and judging a synthesis at
comfortable width. Same draft, same data, more room — nothing exists here
that the panel lacks except space. It renders two things with one grammar:
an unsaved **draft** (arriving from page 31, save controls present) and a
saved **artifact** (`syn_…`, read-only with provenance). Entering the page
never abandons the draft or the panel — it is a bigger window onto the
same Run.

## Wireframe — full-width draft review

```text
┌────────────────────────────────────────────────────────────────────────┐
│ ◪ House › Draft synthesis · 12 sources · Run rn_7c21 · Ollama         │
│ ╭ ◇ Drafted with Ollama (local) · [ Re-run with stronger provider ▾ ]╮ │
├──────────────────────────────────────────────┬─────────────────────────┤
│ ANSWER                          ⟨generated⟩  │ SOURCES            12   │
│ Engineered oak over underfloor heating is    │ ⌂ floorco.com  14:31   │
│ viable if board ≤15mm and…                   │ ⌂ floorco.com  14:31   │
│                                              │ ◫ forum.diy    14:31   │
│ CLAIMS                                  8    │ ◫ buildhub     14:32   │
│ “Max 15mm board over UFH”                    │ … 8 more               │
│   ▸ floorco.com · captured 14:31 · excerpt   │ (each row → captured   │
│ “Forum reports cupping at 22mm”              │  Resource in House)    │
│   ▸ forum.diy · captured 14:31 · excerpt     │                        │
│ “Herringbone rated for UFH”                  │ PROVENANCE             │
│   ⚠ UNCITED — no source found                │ Run rn_7c21            │
│                                              │ Ollama (as requested)  │
│ OPEN QUESTIONS                          2    │ Question: "oak over    │
│ • UFH compatibility unverified for          │  UFH?"                 │
│   herringbone range                          │ Started 14:32          │
├──────────────────────────────────────────────┴─────────────────────────┤
│ ╔══════════════════════════════════════════════════════════════════╗  │
│ ║ [ Confirm & save to House ]        [ Edit ]        [ Discard ]   ║  │
│ ╚══════════════════════════════════════════════════════════════════╝  │
│   (saved-artifact mode: this bar becomes the saved receipt —          │
│    syn_9f4a · saved 14:41 · ▸ history)                                │
└────────────────────────────────────────────────────────────────────────┘
```

## Content (in vertical order)

- Header: Project › draft/artifact identity, source count, Run id,
  provider; quality banner for local-model drafts (same affordance as
  page 31)
- **Main column:** answer, claims with expandable citations (excerpt +
  URL + capture timestamp, from the captured Resource), uncited badges,
  open questions — page 31's register grammar at full width
- **Side rail:** source Resource list (each row links to the captured
  Resource in the Project) + provenance panel (Run id, provider chain,
  question, timestamps)
- **Draft mode:** page 32's confirm block rendered full-width (Confirm &
  save / Edit / Discard — explicit confirm always)
- **Artifact mode:** the confirm bar becomes the saved receipt; content
  read-only; provenance permanent

## States

- **Draft, arriving from the panel** — same draft instance; the side
  panel and page stay consistent (saving or discarding in either place
  resolves both).
- **Draft with uncited claims** — badges inline; count in the header
  region; saving flags them (never blocks).
- **Saved artifact** — read-only; entered from save success ("Open in
  Project"), from history, or from the Project itself later.
- **Re-run from this page** — quality banner's stronger-provider re-run
  creates a new Run; the page shows the new draft arriving alongside the
  provenance of what produced it.
- **Malformed output** — structured `invalid_result` framing, re-run /
  switch-provider offered, no save controls (same contract as page 31).
- **Narrow window** — columns stack (side rail below main); never a
  reason to lose the provenance panel.

## UX laws

- **Gestalt common region** — the register grammar (source / generated /
  uncited) is identical to page 31; users must not relearn it at width.
- **Serial position** — answer first, save decision last, pinned at the
  bottom in draft mode.
- **Miller's Law** — the side rail carries sources + provenance so the
  main column stays three sections.
- **Fitts's Law** — full width buys larger citation targets, not more
  chrome.

## Do not

- No content or controls that the side panel lacks (other than room) —
  escalation is spatial, never functional; the confirm contract is
  identical.
- Never render this view outside the Project frame — it is a Project
  page, not a floating viewer.
- No editing a saved artifact — artifact mode is read-only with
  provenance; a new synthesis is a new Run.
- No losing the draft on navigation — the Run owns the draft; the page is
  a window onto it.
- No approval-mode UI; explicit confirm always.

## Open challenges

- Column grammar — side rail vs inline provenance footer at full width.
- Draft↔page continuity cues — how the user understands panel and page
  are the same draft, not a copy.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Give a long cited draft the room it deserves: a full-width
> Project page where a researcher reads an answer, audits its claims
> against captured sources, and confirms the save — or reads a saved
> synthesis with its full provenance later.
>
> **Layout.** Full browser tab inside the Project frame; main column
> (answer / claims / open questions) + side rail (source Resources +
> provenance); confirm bar pinned in draft mode. Inherits page 31's
> register grammar and page 32's confirm block — design both as the same
> components at a wider size, not as new inventions.
>
> **Content.** Kitchen-flooring draft at full width: 8 claims (1 uncited),
> 12 source Resource rows with capture timestamps, provenance `Run rn_7c21
> · Ollama (as requested) · question`, confirm bar `Confirm & save to
> House / Edit / Discard`; artifact mode with receipt `syn_9f4a · saved
> 14:41`.
>
> **Constraints.** Escalation is spatial only — feature parity with the
> side panel, identical confirm contract (explicit, always). Permission-
> posture honesty: citations point at captured Resources with visible
> capture timestamps, never the live web; uncited badges persist at full
> width; saved artifacts are read-only. HUD-primary and panel-first: this
> page is reached by choice from the panel's "Open as page", not by
> default.
>
> **Audience.** Researcher settling in to audit a long draft. Full
> keyboard navigation across claims and citations; VoiceOver landmarks for
> main column / sources / provenance; comfortable reading measure, not
> edge-to-edge text.
>
> **States to design.** Draft (clean / with-uncited / overlong), saved
> artifact, re-run-in-progress, malformed `invalid_result`, narrow-window
> stacking, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) two-column
> main + rail as drawn, (B) single readable column with provenance as a
> sticky footer band, (C) evidence-forward — claims table as the spine
> with the answer as its synthesis header. Explore citation-expansion
> grammars at width (inline unfold vs anchored side card) and
> draft-vs-artifact mode differentiation (chrome tint vs badge vs bar
> morph).
>
> **UX-law anchors.** Common region (register grammar continuity); serial
> position (confirm pinned last); Fitts (bigger targets, same chrome).
>
> **Do not.** No functional superset of the panel; no editable artifacts;
> no approval-mode UI; no provenance-free views; no losing the draft on
> navigation.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 5–6, §Data
> model; pages 31 and 32 for the inherited grammars.

## Cross-references

- v2 spec §User flow 5 (⑥b), §Decisions 5, §Data model
- Related pages: 31-draft-review, 32-confirm-save, 50-activity-history
