---
page: 36-project-review-page
section: sweep
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 5-6; §Data model
covers: full-width Project draft and saved artifact review
status: phase-3
---

# 36 — Project review page

## Purpose

“Open as page” gives a long Sweep draft or saved synthesis artifact readable
space inside the local Project. It is a spatial escalation of the side-panel
review, not a separate document type, provider destination, or more privileged
surface. Draft and artifact retain the same Run and Resource provenance.

## Layout contract

Use a Project header, readable main column (answer, claims, open questions),
and a source/provenance rail. On narrow windows the rail follows the main
column. Draft mode retains the exact confirm/save contract from page 32;
artifact mode replaces it with the immutable local receipt.

## Attention item and review packet anatomy (boards 31a/31b)

Per the accepted [RFC-0002](../../rfcs/RFC-0002-project-attention-and-external-agent-sessions.md)
and [RFC-0003](../../rfcs/RFC-0003-project-attention-and-run-review.md):
every attention item names five things — its source, the reason it
surfaced, when it was last verified, its evidence, and exactly one action.
The review packet (the attention item plus its evidence) renders **before**
the transcript/history on this page, never after it. An observed-session
card is reserved in this anatomy for a future Herdr attention item but is
not built; no such state exists today (see [40](40-errors-resilience.md)).

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Draft opened | Person escalates an active review. | Same Run/draft identity as side panel. | Read, inspect citations, return to panel, confirm save, discard. | Runtime Run manager | Main, sources, provenance, and action landmarks; reading order stays logical. |
| Long/narrow | Viewport cannot sustain two columns. | All draft/provenance data. | Stack source rail; no controls/data are removed. | Project page UI | Responsive reflow preserves focus and heading hierarchy. |
| Citation inspection | Person opens a claim citation. | Resource id, excerpt, canonical/original URL, capture timestamp. | Open captured Resource detail then return to claim. | Runtime Project store | Keyboard-operable disclosure; citation context is spoken. |
| Uncited draft | One or more claims lack Resource citations. | Draft and explicit uncited flags. | Save flagged, discard, or re-run through new grant review. | Runtime validation | Text warning and count, not color/position alone. |
| Re-run requested | Person asks for a new execution. | Current artifact/draft stays immutable; selected Resource ids/question may seed request. | Go to source/grant review; create a new bounded Run proposal with policy rechecked and a fresh base revision where applicable, never resume or retarget the prior Run. | Runtime Run manager | State that external rerun requires new egress approval. |
| Invalid result | Draft cannot pass output validation. | Failure receipt; no valid artifact proposal. | Return to review/re-run; no save control. | Runtime validation | Announce error and recovery action. |
| Saved artifact | Local save completed or Project history opened. | Artifact id, Project revision, full provenance/receipt. | Read, inspect sources, open history; create a new Run for changes. | Runtime Project store | Read-only state is explicit; provenance rail remains accessible. |
| Missing/migrated artifact | Link resolves to moved/incompatible data. | Reference id and recovery diagnostics. | Locate/import/migrate via Project recovery; never fabricate content. | Runtime recovery | Explain unavailable content and recovery path. |

## Rules

- A saved artifact is read-only evidence with provenance; editing or regenerating
  creates a new Run/draft, never a silent mutation.
- A cited finding may be sent to Project Knowledge as a source-linked proposal;
  opening the review page or saving an Artifact never accepts its claims as
  Memory automatically.
- The page never exposes a different provider, egress, or save policy than the
  side panel. It does not write to external services.
- Source links resolve to captured Project Resources, not raw live tabs.

## Cross-references

- [Draft review](31-draft-review.md)
- [Confirm and save](32-confirm-save.md)
- [Project Knowledge](12-project-knowledge.md)
- [Run Grant](22-run-grant-and-egress-review.md)
