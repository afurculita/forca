---
title: Dunton — Bookmarks and the Profile Library — architecture
type: architecture
app: dunton
feature: profile-bookmark-library
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Bookmarks and the Profile Library

This charter delivers ADR-0025's Profile-local bookmark model. It runs entirely inside the browser primitives
owned by
[helium-browser-foundation](../helium-browser-foundation/architecture.md) and
adds no new authority boundary.

## 1. Governing rule

Bookmarks are Profile-local browser data. A saved link becomes Project knowledge only through explicit capture, and Library assist is suggest-only.

## 2. Position in the navigation pipeline

```text
Stage 0 hazards
  -> URL resolution (bang -> platform adapter)
  -> RoutePlan + Stage 1 advisory diversion
  -> Attention Gate
  -> navigation
```

This feature never becomes a second router. RoutePlan resolves exactly one
destination contextId, and Window containment is immutable for a Window's
lifetime — so a request to place something in another named space creates a
fresh Window rather than moving a live page.

## 3. Profile boundary

**Profiles isolate; spaces organize.** Anything durable this feature stores is
Profile-local browser data on
[ADR-0025](../../decisions/ADR-0025-profile-bookmarks-and-library.md)'s terms:
never Project state, never DPPS fields, never Runtime inputs, model context, or
sync state, and never readable by the Steward, a Worker Run, or an extension.
Cross-Profile isolation is a tested property, not an assumption.

## 4. Capture stays separate

Using this feature captures nothing. Existing Bookmark and **Capture to
Project** actions remain the only bridge to durable knowledge, with their
existing safety, provenance, permission, and receipt contracts intact.

## 5. Dunton for Chrome implements none of this

The extension gains no permission, no omnibox claim, and no routing authority
from this charter.

## 6. Gates

The gates in the [charter](README.md) are preconditions for queue entry, not a
plan. None may be waived by this document.
