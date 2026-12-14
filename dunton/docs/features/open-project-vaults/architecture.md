---
title: Dunton — Open Project Vaults — architecture
type: architecture
app: dunton
feature: open-project-vaults
status: draft
date: 2026-08-20
surface: platform
---

# Architecture — Open Project Vaults

Specifies the seams accepted in
[ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

## 1. Five operations, five meanings

| Operation | Meaning |
| --- | --- |
| **Open Project Vault** | Work in the canonical local folder; changes reconciled by the Runtime |
| **Export** | Make a copy or archive for transport or backup |
| **Mirror / Projection** | Materialise selected state in another system |
| **Import** | Bring foreign material into review |
| **Sync peer** | Reconcile two compatible, version-aware Project hosts |

A folder transport (Git, Dropbox, iCloud) carries bytes. It is **not** a sync
peer, and its arriving changes use the ordinary Vault reconciliation flow.

## 2. One authority per field

The Vault must not generate a Markdown mirror of a separate hidden database.
Each field declares exactly one authority:

| Authority | Written by | Dunton's role |
| --- | --- | --- |
| Human/file-owned | The person, in any editor | Observe, reconcile, never overwrite without review |
| Dunton-owned | Runtime | Rendered into the Vault; external edits become proposals |

A field writable from both sides without a declared reconciliation rule is a
build failure, not a runtime negotiation.

## 3. Resolution path

```text
Project + named Root + relative path + requested capability
        │
        ▼  Runtime resolves and authorises
typed tree / preview / search / status / diff result
```

The renderer receives typed results only — never a raw filesystem handle,
arbitrary absolute-path traversal, or a machine-wide grant.

## 4. Viewing is not context

Opening, previewing, searching, comparing, or diffing a file is local Project
interaction. It adds nothing to a model prompt, Run context, cloud payload,
Project Knowledge, Memory, or agent filesystem grant. **Use in this Run** stays a
separate explicit selection through the Source Tray, Run Grant, and egress
review.

## 5. Attribution

A changed file is never silently attributed to an agent. A person or unknown
local program is shown as an **observed external source** unless a separate
reviewable attribution record proves otherwise. An external agent-harness
changeset is *evidence* until the Runtime validates revision and policy and
emits the corresponding Change Set.

## 6. Named failure states

Unavailable, detached, read-only, moved, conflicted, and unsupported locations
are each named precisely. The surface preserves safely labelled prior evidence
and offers repair, recovery, or external-editor handoff. It never silently moves
a file, Root, or Run to another checkout or host.
