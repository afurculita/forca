---
title: Dunton — Portable interchange — architecture
type: architecture
app: dunton
feature: portable-interchange
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Portable interchange

Specifies the seams accepted in
[ADR-0020](../../decisions/ADR-0020-portable-interchange-and-destination-projections.md).

## 1. Four operations

| Action | Meaning | Canonical afterwards |
| --- | --- | --- |
| **Export** | Immutable portable package or human-readable output | The source Project |
| **Mirror** | Materialise selected state outward | The source Project; the destination is a projection |
| **Import / Pull** | Bring external material in through explicit preview | Dunton, after review — imports are proposals |
| **Sync peer** | Incremental reconciliation between compatible version-aware peers | Both, by agreement |

**Share & sync** may be the entry point; it must name which of these is being
approved.

## 2. Fidelity accounting

Every selected item resolves to exactly one:

| Category | Meaning |
| --- | --- |
| `exact` | Byte- or value-identical |
| `transformed` | Represented differently, with the transform stated |
| `linked` | Reference only, content not included |
| `redacted` | Present but with content removed by policy |
| `omitted` | Excluded, **with a reason** |

An unaccounted item is an export failure. This is the rule that makes an export
trustworthy: silence is never an answer.

## 3. What "everything" excludes

Secrets, credentials, cookies, browser sessions and storage, membership tokens,
rebuildable caches, hidden model reasoning, and material the person is not
entitled to redistribute. These are excluded by construction, and the exclusion
is stated rather than implied.

Profile-local browser data — bookmarks, the Library, bangs, adapter settings,
attention rules — is outside Project interchange entirely under ADR-0025.

## 4. Sync-peer eligibility

A peer qualifies only if it preserves **IDs, revisions, tombstones, conflicts,
and deletion semantics**. An ordinary service page or database is not a
bidirectional peer merely because both systems can be edited — that arrangement
loses deletions, which is the failure people notice last and trust least.

## 5. Core Reader/Writer

DPPS is the lossless baseline. An independent implementation must be able to
read and write a package without knowing any provider, which is the practical
test of whether Dunton owns the canonical Project or merely claims to.
