---
page: 21-payload-inspector-guards
section: source-tray
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 2 (per-tab payload preview), §Architecture ③ (capture pipeline: guards · canonical URL · excerpt · hash · provenance); product/08 (MVP capture guards + caps)
covers: capture preview per tab · sensitive-guard review · over-cap block
status: draft
---

# 21 — Capture Preview & Sensitive Guards

## Purpose

Prove "nothing silent" at the byte level: any tray row opens a preview
showing exactly what a sweep will **capture and store as a Project
Resource** — origin, canonical URL, bounded excerpt, size. This is a
preview of durable capture, not of an ephemeral payload: what you see here
is what the Resource will contain and what citations will later point at.
Sensitive pages (login, payment, admin, form-heavy — MVP capture guards)
are held by default and require explicit per-tab override; over-cap
payloads block dispatch with guidance.

## Wireframe — capture preview with sensitive review

```text
┌──────────────────────────────────────────┐
│ ← back to tray                           │
│ ⚑ bank.com — held: login page            │
│ ────────────────────────────────────     │
│ Origin      https://bank.com             │
│ Canonical   /accounts/overview           │
│ Size        8.2 KB (bounded)             │
│ Stores as   Resource in House (on sweep) │
│ ┌──────────────────────────────────────┐ │
│ │ EXCERPT (what capture will store)    │ │
│ │ "Compare fixed vs variable mortgage  │ │
│ │  rates…"                             │ │
│ └──────────────────────────────────────┘ │
│ Held because: login page detected.       │
│ [ Include this tab ]   [ Keep held ]     │
└──────────────────────────────────────────┘
   Over-cap variant: banner replaces actions —
   "Capture over cap (142/128 KB).
    Remove tabs or trim the selection."
```

## Content (in vertical order)

- Back-to-tray affordance; source identity line (glyph + domain + held
  reason when applicable)
- Fact table: origin, canonical URL, bounded size, and the storage line —
  "Stores as Resource in {Project} (on sweep)"
- Excerpt block — the literal bounded text the capture pipeline will store
  (and citations will excerpt from); tagged untrusted web content on the
  Runtime side, never executed as instructions
- For held tabs: guard-reason sentence + explicit Include / Keep held pair
  (Include is the marked, non-default action; the override is per-tab)
- For over-cap: blocking banner + per-tab size list sorted largest-first so
  trimming is one glance

## States

- **Capture preview** — any tray row; scrollable excerpt for long pages.
- **Sensitive review** — held reasons: login / payment / admin /
  form-heavy, each with a distinct one-line explanation; including a held
  tab is an explicit per-tab act and is logged to activity history.
- **Over-cap block** — dispatch disabled tray-wide; banner names the
  overage and the fastest path back under the cap.
- **Extraction failed for this tab** — preview shows URL + timestamp +
  failure reason; the sweep proceeds with a URL-only stub citation for this
  source, and per-source retry is offered from the tray (v2 §Error
  handling).

## UX laws

- **Aesthetic-Usability via honesty** — a fact-table register (tabular,
  monospace excerpt) signals "this is the actual capture", building the
  trust the confirm-before-save flow banks on.
- **Hick's Law** — held tabs offer exactly two actions.
- **Fitts's Law** — "Keep held" is the default-easy target; "Include" is
  deliberate.
- **Gestalt common region** — the excerpt block is one bounded container:
  in-or-out is unambiguous.

## Do not

- Never show a prettified summary instead of the literal bounded excerpt —
  the preview's entire value is literalness.
- Never make "Include" the primary-styled button (safe action leads).
- No dismissing the over-cap state without resolving it — the cap is
  enforced, not advisory.
- Never frame this as a transient payload — it previews durable storage in
  the user's Project; the storage line stays visible.

## Open challenges

- C4: tray representation determines how the preview is entered.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let a skeptical user verify exactly what a sweep will capture
> into their Project for any tab, consciously include a guard-held
> sensitive page, and resolve an over-cap selection in one glance.
>
> **Layout.** Full-body panel replacing the tray list in the sidebar (back
> affordance), sheet in drawer mode. Fact table + excerpt block + action
> pair, per wireframe.
>
> **Content.** bank.com held-login example; fact table
> origin / canonical / bounded size / "Stores as Resource in House (on
> sweep)"; held reasons for all four guard classes (login, payment, admin,
> form-heavy); over-cap banner `142/128 KB` with largest-first tab size
> list; extraction-failed variant with URL-only-stub-citation explanation.
>
> **Constraints.** HUD-primary: entered from the HUD tray, pre-dispatch.
> Permission-posture honesty: this previews durable capture — the storage
> line is load-bearing, guard-held reads as protection not error, and the
> excerpt is the literal stored text, no summarization.
>
> **Audience.** Security-literate founder. Excerpt is selectable text;
> include-action requires no hover-only affordances; VoiceOver reads the
> held reason and the storage line.
>
> **States to design.** Plain preview, long-excerpt, sensitive review ×
> four held reasons, over-cap block, extraction-failed variant, both
> themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) fact-table +
> monospace excerpt as drawn, (B) "what your Project will keep" framing —
> Resource-card preview with excerpt inside, (C) envelope metaphor —
> collapsed "what's inside" sections. For over-cap: banner-block vs inline
> meter-expansion vs dedicated trim screen.
>
> **UX-law anchors.** Hick (two-action held state); common region (bounded
> excerpt container).
>
> **Do not.** No summarized/prettified excerpt; no primary-styled Include;
> no dismissible over-cap state; no hiding the durable-storage framing.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above;
> `../specs/2026-08-13-sweep-wedge-v2-design.md` §User flow 2,
> §Architecture ③, §Error handling;
> `../product/08-dunton-for-chrome-mvp.md` (guards + caps).

## Cross-references

- v2 spec §User flow 2, §Architecture ③, §Error handling
- Related pages: 20-source-tray, 40-errors-resilience, 50-activity-history
