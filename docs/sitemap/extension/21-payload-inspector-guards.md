---
page: 21-payload-inspector-guards
section: sweep
traces-to: product/08 capture safety; features/runtime-policy-and-consent
covers: capture preview, classification, guard, and recovery
status: phase-3
---

# 21 — Capture preview and safety guards

## Purpose

This inspector makes capture legible before a Resource becomes durable or is
eligible for a Run. The Runtime performs the final classification and bounds;
the extension only presents the result. Web content is marked untrusted data
and can never grant itself broader access.

## State contract

| State | Trigger and visible state | Preserved data | Actions and recovery | Owner | Accessibility |
| --- | --- | --- | --- | --- | --- |
| Inspectable | A selectable tray row is opened. | Title, origin, safe canonical URL, bounded preview, estimated size. | Return to tray; include/exclude source. | Runtime capture pipeline | Semantically label URL, excerpt, size, and capture effect. |
| Limited | Preview is capped or only metadata is safe. | URL/title and truncation reason. | Capture the stated limited Resource, exclude it, or return. | Runtime policy | Explain what is omitted and why. |
| Blocked | Sensitive URL/content rule rejects capture. | Rejection reason and non-sensitive metadata only. | Exclude; open policy/help; no bypass through altered client request. | Runtime policy | Announce rejection and recovery without exposing sensitive content. |
| Override requested | A policy permits an explicit exception class. | Exact target, reason, classification, request id. | Review one-shot consent; deny returns to held state. | Runtime consent | Confirmation names the exact page and effect. |
| Capture failure | Extraction/canonicalization fails. | Selected state, safe metadata, failure code. | Retry that source, continue with others, or remove it. | Runtime capture pipeline | Failure is attached to source row and announced. |
| Captured | Runtime committed Resource. | Resource id, provenance, timestamp, hash, and bounds. | Inspect Resource; continue to grant review; later re-capture is a new event. | Runtime Project store | Confirm durable result and source identity. |

## Guardrails

- Reject browser-internal pages plus token-bearing, authentication, payment,
  administration, and form-heavy contexts according to Runtime policy.
- Never store cookies, credentials, raw form values, browser history, or a
  hidden full-page payload outside the approved capture bounds.
- Canonicalization must not turn an unsafe URL into a silent safe-looking
  substitute. Display original and canonical identity when both are retained.
- Previewing is local. Egress is a later, separate Run Grant decision.

## Cross-references

- [Source tray](20-source-tray.md)
- [Run Grant](22-run-grant-and-egress-review.md)
- [Chrome MVP capture safety](../../product/08-dunton-for-chrome-mvp.md)
