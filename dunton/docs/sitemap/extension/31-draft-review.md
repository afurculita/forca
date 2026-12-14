---
page: 31-draft-review
section: sweep
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 5; §Data model
covers: cited draft review and re-run boundary
status: phase-3
---

# 31 — Cited draft review

## Purpose

The side panel is Sweep’s review surface. It renders a Runtime-validated draft:
answer, claims, citations to captured Resources, open questions, and full
provenance. A model’s output is never a Project write. The person can audit it,
open it as a Project page, discard it, or explicitly begin a new Run.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Ready draft | Valid Run output arrives. | Run id, answer, claims, Resource citations, question, provider chain, receipt. | Expand citation, open full page, keep a source-linked finding as a proposal, confirm save, discard, or propose a new bounded Run. This is not Project-attention `result ready` until the product evidence floor is met. | Runtime Run manager + side panel | Structure uses answer/claims/sources landmarks. |
| Cited claim | Claim resolves to Resource id, excerpt, URL, and capture timestamp. | Citation mapping and source provenance. | Open source Resource/preview; return without losing reading position. | Runtime Project store | Citation is a labelled button/link, not hover-only. |
| Uncited claim | Output schema accepts a claim without citations. | Claim and uncited flag. | Inspect, discard, or save flagged; never silently invent/drop evidence. | Runtime validation | Visible text badge and announced count. |
| Local-quality notice | Local-model run finished. | Actual local executor/model and receipt. | A stronger-provider retry is a new bounded Run proposal with the same safe Resources/question and a fresh base revision where applicable; it starts new grant review and may send data externally. | Runtime gateway | Explain that rerun may send data externally. |
| Invalid result | Output fails schema validation. | Raw result handling only under Runtime policy, request/receipt, failure code. | Propose a new bounded Run after grant review or switch executor; no save control. | Runtime validation | Assertive error; recovery focus; no disabled fake save. |
| Discarded | Person discards draft. | Audit receipt and source Resources remain; no artifact is written. | Start a new Run later. | Runtime Run manager | Confirmation names what remains and what is removed. |
| Saved | Confirm flow wrote an artifact. | Artifact id plus full provenance/receipt. | Open Project artifact/history; draft controls resolve everywhere. | Runtime Project store | Success announcement includes artifact title/id. |

## Review rules

- Citations point to captured Resources and their timestamps, never an assumed
  live webpage. A claim without support is honest about that fact.
- “Re-run with stronger provider” is a new Run and always returns to page 22;
  it cannot inherit external egress approval, resume the prior Run, or retain a
  stale base revision.
- The panel may link to the full Project review page for space, but has no
  different authority or save semantics.
- A selected finding can enter Project Knowledge only as a source-linked
  proposal for review. Saving an Artifact does not silently accept all of its
  claims as Memory.
- No cloud destination, automatic merge, or provider-project synchronization.

- This review surface accepts only output from its named Runtime-owned Run. A
  future observed Herdr session cannot supply raw output, a transcript, a
  reviewable draft, or a result-ready claim; a person must use a separately
  specified explicit capture path before selected material can enter a Project.
- The Ready draft above is a review packet in [36](36-project-review-page.md)'s
  anatomy: its citations are the evidence, and confirm-save/discard is its
  one action, rendered before any transcript.

## Cross-references

- [Run progress](30-sweep-flow.md)
- [Confirm and save](32-confirm-save.md)
- [Project review page](36-project-review-page.md)
