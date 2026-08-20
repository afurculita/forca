---
surface: platform
contract_status: accepted
delivery_status: proposed
---

# Project export and sync destinations

## The promise

Every Project should be easy to take somewhere else. A person can export its
portable record, send selected knowledge to another tool, or maintain a
carefully scoped external mirror. Dunton is still the durable home of the
Project; a destination such as Notion is an optional representation with a
clear receipt and a clear way back out.

The canonical local Project folder is the **Open Project Vault**. A person can
work in that folder with a local editor; its externally observed file changes
are reconciled by the Runtime. It is not a detached folder export or a
Destination Binding. This page covers leaving the Vault for another target.

The everyday entry is **Share & sync**:

```text
Export this Project     Connect a destination     Manage active destinations
```

It answers four different needs plainly, rather than using one vague “sync”
button:

| Need | Person-facing action | Result |
| --- | --- | --- |
| Keep a complete copy or move platforms | **Export Project** | A portable folder or `.duntonproject` package. |
| Put a readable copy elsewhere | **Mirror to…** | A reviewed external representation of selected Dunton work. |
| Bring material in from another system | **Import from…** | A preview of provenance-bearing Resources and proposed changes. |
| Keep two compatible Project hosts aligned | **Connect sync peer** | Later, only for a destination that proves complete reconciliation semantics. |

Opening the current Project folder is a fifth, local action outside this table:
**Open Project Vault** keeps the same canonical Project on disk and handles
external file revisions through local review/receipt/recovery. It does not
create a copy, authorize cloud access, or claim bidirectional sync.

## Choose what leaves the Project

The first step is scope, not an account picker. Choices include:

- **Full portable Project** — constitution, Project records, provenance,
  permitted history, bindings, and optional Views under a `thin`, `standard`,
  or `archive` DPPS export.
- **Project Knowledge** — a selected Library view, such as accepted Memories,
  Sources, Decisions, and Outputs.
- **Selected items** — a few sources, a note, a decision, a task, a report, or
  an Artifact.
- **Report, release, or Artifact** — a deliberate human-readable delivery.

The scope review shows every record as **exact**, **transformed**,
**reference-only**, **redacted**, or **not included**, with a reason. The user
can never be surprised by secrets, cookies, browser sessions, hidden reasoning,
rebuildable caches, restricted third-party content, or unentitled shared
knowledge appearing in an export. Those are excluded by design and accounted
for visibly.

## Choose a destination and inspect its limits

The person can choose a portable package, an **external folder projection**,
Markdown/JSON delivery, a connected destination such as Notion, or a future
installed adapter. Dunton then describes what that destination can really do:

```text
Can create/update pages?      Can import selected changes?
Can retain attachments?       Can preserve relations and provenance?
Can detect drift/conflict?    Can archive or delete remotely?
```

Before any external write, the plan names the target location, mapping profile
and version, source revision, classification/retention result, creates,
updates, unchanged items, transformations, redactions, omissions, and proposed
remote deletes separately. Unsupported information is linked/attached as a
portable package where possible or shown as omitted; it is never silently
lost.

A request such as “mirror this to Notion” from the command box is only a
handoff into this scope-first plan. It cannot select an account, send content,
or commit a destination change inline.

## Notion example

**Mirror Project Knowledge to Notion** selects a Notion page or database and a
mapping profile such as `notion.knowledge-v1`. It can render Resources,
Memories, Decisions, Tasks, Artifacts, Runs, and later eligible publication
versions as readable pages/database entries. Each one carries Dunton identity,
source revision/hash, provenance link, mapping version, classification, status,
and expiry where relevant.

Notion is not a substitute canonical Project database. The normal initial
relationship is **outbound mirror**. If a Notion page is edited later, Dunton
shows a drift notice with three clear choices:

- **Import selected changes** — retain the original Notion snapshot and propose
  local Resources or typed changes for review;
- **Update Notion from this Project** — preview a deliberate overwrite of the
  external projection; or
- **Stop mirroring** — detach the destination without touching Project work.

The person can always export the same Project as a portable DPPS package. When
Notion cannot faithfully carry a record, the mirror can link or attach that
package/sidecar so the readable page is never the sole portable copy.

## Ongoing mirrors and recovery

Saving an ongoing mirror requires a narrow delivery policy: named Project
scope, destination, mapping version, allowed content categories,
classification/retention rules, cadence or trigger, external-write behavior,
expiry, and pause control. A new category, target, recipient, mapping/adapter
version, attachment, or broader policy reopens review.

After approval, Dunton can automate deterministic work: calculate deltas,
preflight the mapping, hash data, refresh status, perform safely idempotent
retries, and deliver already-approved outbound updates. It will not silently
resolve a conflict, accept imported claims as Project Memory, rewrite a
decision, delete remotely, or broaden what leaves the Project.

Every delivery leaves a receipt with the Project revision, destination and
external links, mapping profile, counts by disposition, redactions, failures,
time, and retry/repair path. If a connection is revoked, the target disappears,
the remote object moves, a batch only partly succeeds, or policy changes,
Dunton pauses the destination and keeps local work intact. It offers a precise
next action: reconnect, locate/rebind, recreate, inspect a per-item diff,
retry the same safe operation, or retire the destination.

## Knowledge Domains stay governed

Project-owned knowledge can be exported or mirrored under Project policy.
Being able to read Team Y or Organization X knowledge does not give a person
permission to republish that domain to a private Notion workspace. A Project
export includes only allowed pins/captures and opaque Links, not whole linked
libraries.

Later, a Team or Organization curator can project eligible immutable
publication versions using a domain-level destination policy. That second flow
retains audience, rights, classification, retention, publication version, and
lineage; it is never an ordinary Project export.

## Delivery boundary

DPPS export/import already defines the portable baseline. Configurable
destination adapters, Notion mirroring, recurring projections, domain exports,
and true sync peers are later interoperability work. They require the
versioned Projection/interchange format and Runtime capability/review work in
[ADR-0020](../decisions/ADR-0020-portable-interchange-and-destination-projections.md).
The current extension and Project store do not perform cloud writes or provider
sync.

The current Runtime also does not implement the Open Vault watcher or
reconciliation flow. That later local capability is deliberately separate from
the Projection/interchange model: an editor's clean note revision can receive a
local receipt, whereas a remote Notion/folder Projection edit is drift until a
person explicitly imports or overwrites it.

## Related

- [Portable interchange and destination projections](../architecture/13-portable-interchange-and-destination-projections.md)
- [Project Knowledge](12-project-knowledge.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
- [DPPS export/import](../specs/dpps-v0.1/11-export-import-and-conformance.md)
- [Open Project Vaults and external editing](15-open-project-vaults-and-external-editing.md)
