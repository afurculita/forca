---
page: 21-payload-inspector-guards
section: source-tray
traces-to: F-10 (Sensitive-Page Guard + Payload Bounds), F-03; spec §5.3 S-18, S-19, S-20
covers: S-18, S-19, S-20
status: draft
---

# 21 — Payload Inspector & Sensitive Guards

## Purpose

Prove P1 at the byte level: any tray row opens an inspector showing exactly
what would be sent (origin, canonical URL, excerpt, size, redactions).
Sensitive pages (login, payment, local, admin, form-heavy) are held by
default and require explicit review; oversized payloads block dispatch with
guidance.

## Wireframe — inspector (S-18) with sensitive review (S-19)

```text
┌──────────────────────────────────────────┐
│ ← back to tray                           │
│ ⚑ bank.com — held: login page            │
│ ────────────────────────────────────     │
│ Origin      https://bank.com             │
│ Canonical   /accounts/overview           │
│ Size        8.2 KB (bounded)             │
│ Redacted    3 form fields · 1 token      │
│ ┌──────────────────────────────────────┐ │
│ │ EXCERPT (what would be sent)         │ │
│ │ "Compare fixed vs variable mortgage  │ │
│ │  rates… [REDACTED-FORM] …"           │ │
│ └──────────────────────────────────────┘ │
│ Held because: login page detected.       │
│ [ Include this source ]  [ Keep held ]   │
└──────────────────────────────────────────┘
   S-20 variant: banner replaces actions —
   "Payload over budget (142/128 KB).
    Remove tabs or trim excerpts to send."
```

## Content (in vertical order)

- Back-to-tray affordance; source identity line (glyph + domain + held
  reason when applicable)
- Fact table: origin, canonical URL, bounded size, redaction count
- Excerpt block — the literal outbound text, redactions inline-marked
- For held sources (S-19): reason sentence + explicit
  Include / Keep held pair (include is the marked, non-default action)
- For over-budget (S-20): blocking banner + per-tab size list sorted
  largest-first so trimming is one glance

## States

- **S-18 inspector** — any source; scrollable excerpt for long pages.
- **S-19 sensitive review** — held reasons: login / payment / local /
  admin / form-heavy, each with distinct one-line explanation; including a
  held source is logged to activity history.
- **S-20 oversized block** — dispatch disabled tray-wide; banner names the
  overage and the fastest path back under budget.
- **Extraction failed for this source** — inspector shows captured URL +
  timestamp + failure reason (pairs with S-35, page 40).

## UX laws

- **Aesthetic-Usability via honesty** — a fact-table register (tabular,
  monospace excerpt) signals "this is the actual payload", building the
  trust that later permits auto-appends.
- **Von Restorff** — redaction marks stand out inside the excerpt.
- **Hick's Law** — held sources offer exactly two actions.
- **Fitts's Law** — "Keep held" is the default-easy target; "Include" is
  deliberate.

## Do not

- Never show a prettified summary instead of the literal excerpt — the
  inspector's entire value is literalness.
- Never make "Include" the primary-styled button (safe action leads).
- No dismissing S-20 without resolving it — bound is enforced, not advisory.

## Open challenges

- C4: tray representation determines how the inspector is entered.

## Claude Design prompt

> **Read `./_design-context.md` first** for Dunton background (voice, design
> register, five principles, accessibility floor, persona). If the app's
> Claude Design organization is already Published, that context is
> auto-inherited — this prompt is a delta on top of it.
>
> **Goal.** Let a skeptical user verify the exact bytes leaving their
> machine for any source, consciously include a held sensitive page, and
> resolve an over-budget payload in one glance.
>
> **Layout.** Full-body panel replacing the tray list in the sidebar (back
> affordance), sheet in drawer mode. Fact table + excerpt block + action
> pair, per wireframe.
>
> **Content.** bank.com held-login example with redaction marks
> `[REDACTED-FORM]`; fact table origin/canonical/size/redactions; held
> reasons for all five classes; S-20 banner `142/128 KB` with
> largest-first tab size list.
>
> **Audience.** Security-literate founder. Excerpt is selectable text;
> VoiceOver reads redaction marks explicitly; include-action requires no
> hover-only affordances.
>
> **States to design.** S-18 plain, S-18 long-excerpt, S-19 × five held
> reasons, S-20 block, extraction-failed variant, both themes.
>
> **Variations to explore.** 3–5+ distinct takes: (A) fact-table +
> monospace excerpt as drawn, (B) diff-style view marking redactions as
> struck-through, (C) envelope metaphor — collapsed "what's inside"
> sections. For S-20: banner-block vs inline meter-expansion vs dedicated
> trim screen.
>
> **UX-law anchors.** Von Restorff (redactions); Hick (two-action held
> state).
>
> **Do not.** No summarized/prettified payload; no primary-styled Include;
> no dismissible over-budget state.
>
> **Iteration affordances.** Chat for structure; inline comments for
> components.
>
> **References to attach.** Wireframe above; `../product-spec.md` §4 F-10;
> `../architecture.md` §7.

## Cross-references

- Spec §4 F-10, §5.3; architecture §7 (safety)
- Related pages: 20-source-tray, 40-errors-resilience, 50-activity-history
