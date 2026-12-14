---
page: 32-confirm-save
section: sweep
traces-to: specs/2026-08-13-sweep-wedge-v2-design.md §User flow 6; architecture/05-permissions-security-and-egress.md
covers: explicit local Project write and receipt
status: phase-3
---

# 32 — Confirm and save

## Purpose

Saving is a separate local-write decision after draft review. Confirmation
creates a Project synthesis artifact with Run and Resource provenance. The
executor/provider never writes the Project, and this flow makes no external
write.

This save is the "one action" in [36](36-project-review-page.md)'s
review-packet anatomy — evidence review happens upstream, in 31/36, never
here.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Awaiting confirmation | Person chose Save from a valid draft. | Draft, Run id, citations, proposed artifact metadata. | Confirm local save, return to review, or discard. | Runtime Project store | State exact Project and artifact effect in confirmation. |
| Saving | Runtime validates and writes artifact. | Idempotency key, draft, provenance, pending receipt. | Wait; on interruption, resolve status from receipt—not by blind retry. | Runtime Project store | Progress announcement; avoid duplicate activations. |
| Saved | Write committed. | Artifact id, Project revision, Run/provider chain, Resource links, receipt. | Open artifact/Project history; close review. | Runtime Project store | Success and artifact identity announced. |
| Write failed | Runtime/store unavailable or validation failed. | Draft remains locally recoverable; failure receipt. | Retry explicit save, return to review, or discard; no background replay. | Runtime Project store | First line states draft preservation and no duplicate write. |
| Already resolved | Retry/reopen finds same idempotency key committed. | Existing artifact/receipt. | Open existing artifact; do not create another. | Runtime audit | Explain save was already completed. |
| Discarded | Person declines/removes pending draft. | Source Resources and Run receipt remain; no artifact. | Start another Run later. | Runtime Run manager | Confirm discard scope and return focus predictably. |

## Artifact contract

The saved record includes Project id, artifact id, Run id, requested and actual
provider/model chain, question, timestamps, answer, claims, uncited flags,
open questions, and links to each captured Resource. It is a local portable
Project artifact. Any future external publication uses a separate Draft →
Preview → Commit flow and separate approval.

The Artifact is searchable in Project Knowledge after the Runtime receipt.
This automatic indexing does not promote its claims into accepted Memory; any
such finding enters the separate source-linked proposal/review path.

## Cross-references

- [Draft review](31-draft-review.md)
- [Project review page](36-project-review-page.md)
- [Permissions and egress](../../architecture/05-permissions-security-and-egress.md)
