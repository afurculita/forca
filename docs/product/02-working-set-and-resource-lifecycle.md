---
surface: platform
---

# Working Set and resource lifecycle

## Principle

A Project may retain thousands of Resources while keeping only a small Working Set open.

## Resource states

| State | Meaning |
|---|---|
| App | Durable application surface |
| Working | Needed for the current task |
| Reference | Useful but not currently open |
| Waiting | Monitored for an external change |
| Evidence | Supports or contradicts a claim/decision |
| Output | Project artifact or result |
| Transient | Disposable exploration |
| Archived | Historical Project material |

## Closing behavior

Closing a tab removes the View, not necessarily the Resource.

Dunton can ask or infer:

- discard transient page;
- keep as Reference;
- capture a snapshot;
- keep the source, selection, or note in Project Knowledge;
- attach as Evidence;
- convert to Waiting/monitor;
- archive the exploration branch.

## Working Set selection

The Steward considers:

- current task and open decisions;
- last meaningful user actions;
- pinned Apps;
- Run results awaiting review;
- deadlines and blockers;
- source recency and changes;
- user corrections.

It should explain unexpected inclusions or removals.

## Causal trails

Navigation creates `opened_from` relationships. Research branches can be collapsed, summarized, archived, or promoted without losing lineage.

## External file lifecycle

A file-backed note or declared low-risk Markdown Artifact body can remain
useful outside Dunton in the Open Project Vault. A clean edit from another
local program updates the same Resource revision after Runtime reconciliation;
it does not create a duplicate import. Curated Artifact roles, provenance,
status, and semantic rewrites remain reviewed. A new file is an adoption
candidate, while a semantic/protected edit, concurrent change, missing file, or
invalid document goes to review/recovery. Closing a tab or an editor does not
alter this lifecycle.

## Auto-cleanup

Cleanup is intent-aware rather than purely time-based:

- archive duplicates after capturing the relevant evidence;
- retain an old page if it supports an unresolved decision;
- discard an abandoned search branch;
- remove implementation references when the associated task is complete;
- preserve generated artifacts and their source graph.
