---
title: Dunton — Project continuity loop
type: charter
app: dunton
feature: project-continuity-loop
delivery_status: planned
date: 2026-08-14
surface: extension
roadmap_phase: 1
depends_on: []
owns_adr: [ADR-0003, ADR-0005]
requires_adr: []
tags: [charter, chrome-extension, project, capture, re-entry]
---

# Project continuity loop

## Outcome

A person can create or select a Project, bind the current Chrome window,
explicitly capture the current page or selected tabs, close/restart, re-enter
the same Project, and restore a chosen Working Set. The current scaffold is a
starting point, not proof that this loop is complete.

## Why and constraints

The first product proof is durable re-entry, not a new browser surface. A
Resource is captured Project state; a tab is a temporary view. Project state is
local and portable; the window binding is device-local and non-authoritative.
Capture stays explicit and must not collect cookies, form values, history, or
ambient logged-in tab state.

## In scope

- Project creation/selection, window binding, capture, Resume, and selected
  Working Set restoration across extension and Runtime restart.
- Deterministic Resource provenance: canonical-safe URL, title, timestamp,
  bounded excerpt or content hash, and capture result.
- Clear Resource-versus-Tab behavior, capture caps, duplicate handling, and
  paired/unpaired Runtime recovery.
- Runtime-side validation of capture targets and durable writes; no partial
  Project write after a rejected or failed request.
- Unit, Runtime-boundary, and real Chromium extension verification including a
  restart/re-entry path.

## Explicit non-goals

- HUD, model or cloud calls, provider mirroring, automatic grouping/inference,
  background collection, browser automation, and a browser shell.

## Acceptance criteria

- Closing a tab never removes or changes its captured Resource.
- A fresh extension and Runtime session reopen the same Project and bounded
  Resume state.
- Restore opens only the Working Set the person selected.
- Internal, authentication, payment, administrative, form-heavy, and
  token-query capture targets are rejected — the Runtime independently
  enforces every URL-derivable rule; the extension's extractor enforces the
  DOM-derived form-heavy rule — and no cookies or form values are stored.
- A Runtime failure gives an actionable recovery path and leaves no partial
  Project write.

## Verification and handoff

Run `npm run check` and `npm test`; run `npm run selftest:runtime` when the
Native Messaging path changes. Record a real unpacked-Chrome restart/re-entry
result in `qa/`. Before implementation, resolve the canonical URL/deduplication
rule and the precise window-versus-tab-group binding behavior in this feature's
architecture or decisions artifact. Both are resolved in
[architecture.md](architecture.md) §2–§3.

## Contract links

- [Chrome MVP](../../product/08-dunton-for-chrome-mvp.md)
- [domain model](../../architecture/01-domain-model.md)
- [Runtime](../../architecture/03-local-runtime.md)
- [permissions and egress](../../architecture/05-permissions-security-and-egress.md)
