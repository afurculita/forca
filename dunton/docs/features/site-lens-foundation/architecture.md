---
title: Dunton — Site Lens foundation — architecture
type: architecture
app: dunton
feature: site-lens-foundation
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Site Lens foundation

Specifies the seams accepted in
[ADR-0016](../../decisions/ADR-0016-site-lenses.md), against
[architecture/11](../../architecture/11-site-lenses.md).

## 1. The read is audited and exact

```text
explicit invocation on ONE active document
   → browser.read_visible request
       origin · route sensitivity · duration · actor
   → Runtime authorizes (or denies) and receipts BOTH outcomes
   → ephemeral LensPageProjection
```

The Runtime — not the host, not the descriptor — authorizes the read. A rejected
or blocked route yields no extraction, persistence, or egress.

## 2. Descriptors are first-party and versioned

A Lens descriptor carries public route policy, extractor version, supported
native renderer modules, and fixture references. The host never treats a
descriptor or page content as an authority source.

No arbitrary remote adapters, downloaded code or CSS, community plugins, or
network access for descriptors. The renderer-module set is an allow-list.

## 3. The projection is untrusted, temporary View state

A `LensPageProjection` is ephemeral. Navigation, close, Escape, and
**Return to original** tear it down and invalidate it, as does a document-epoch
change. It never persists and never becomes DPPS.

## 4. Source anchors

Every visual derivative resolves to a local source anchor where the Lens claims
one exists. Anchor resolution is local — the point of a Lens is that a person
can always get back to what the page actually said.

## 5. Four separable actions

| Action | Authority |
| --- | --- |
| Open a Lens | Audited one-document read |
| Explicitly capture a Resource | Ordinary capture, with normal provenance |
| Change a Profile preference | Profile-local browser data |
| Start a selected-source Run | Run Grant |

Opening a Lens changes no Project state. Conflating any two of these is how an
explicit reader becomes ambient collection.

## 6. Verification without user data

Fixture and visual-regression tests catch route, extraction, and renderer
regressions using sanitized fixtures — never user browsing data.
