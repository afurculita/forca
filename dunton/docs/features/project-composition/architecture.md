---
title: Dunton — Project composition — architecture
type: architecture
app: dunton
feature: project-composition
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Project composition

Specifies the seams accepted in
[ADR-0015](../../decisions/ADR-0015-explicit-project-composition.md), against
[architecture/09](../../architecture/09-project-composition.md).

## 1. The Change Set is the shared spine

```text
incoming Share ─┐
Outpost return ─┤
Run output     ─┼──► one Change Set ──► review ──► idempotent merge receipt
Craft update   ─┘
```

A Change Set records base state, selected proposed changes, per-change
disposition, conflicts, and the merge receipt. **The contract is frozen once**
and shared by all four producers. Each producer may contribute different change
*kinds*; none may contribute a different review *shape*.

This is the single highest-leverage item in the charter, because six accepted
ADRs already depend on it existing and being uniform.

## 2. Four operations, four meanings

| Operation | Direction | Creates | Live link back? |
| --- | --- | --- | --- |
| Project Share | One-way, out | A reviewed attributed snapshot at the target | No |
| Project Link | One-way, follow | Target explicitly accepts published versions | No — two Links for two directions |
| Outpost | Derive | New Project ID, frozen parent base revision, lineage | No |
| Outpost return | One-way, back | A Change Set at the parent | No |

Nothing here creates live access. A two-way relationship is two independently
reviewed one-way Links.

## 3. What never crosses

Credentials, cookies, Browser Contexts, named-space identifiers,
origin-to-space rules, Connection authority, Roots, active automations, enabled
Craft authority, and Run Grants. An agent receives an accepted Share only as
explicitly selected target-Project context and cannot traverse to the source.

Selected local files and live external objects cross as **metadata or an
immutable snapshot/Artifact only** — never as a live Root, host-local path, or
continuing source authority.

## 4. Outpost lineage

An Outpost is a derived `Scratch` Project. It carries a **new** Project ID plus
a lineage record naming the parent and the exact base revision it forked from.
It is not a fifth object and not a live fork: the parent moves on independently,
and return is a fresh comparison against the parent's current state.

Because it is `Scratch`, a person does not decide at creation time whether the
experiment is temporary. It may later be kept, promoted, merged selectively, or
archived.

## 5. Return scope is additive at v1

| Selectable | Proposed-record only | Refused |
| --- | --- | --- |
| New Resources, Tasks, Artifacts, relationships | Memories, Decisions | Existing-record edits and deletions, policies, permissions, automations, Crafts, provider bindings, external actions, file merges |

Refused means refused with a reason — never silently skipped, which would make
a partial return look complete.

## 6. Portable representation

The DPPS revision must land **as one change**: entity schemas, payload layout,
lineage, receipts, import/export/redaction behaviour, migration, validation,
and conflict rules. A partial portable representation of lineage is worse than
none, because it produces packages that other readers will interpret
inconsistently.
