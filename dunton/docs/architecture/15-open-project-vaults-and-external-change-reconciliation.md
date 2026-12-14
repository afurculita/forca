---
surface: platform
contract_status: accepted
delivery_status: proposed
---

# Open Project Vaults and external-change reconciliation

## Purpose

An **Open Project Vault** lets a person use the canonical local Dunton Project
folder with ordinary programs while Dunton preserves identity, provenance,
review, and conflict safety. It is the local counterpart to an Obsidian-style
vault: files are understandable and useful without Dunton, but Dunton can
re-enter them without pretending every byte change is an approved semantic or
authority change.

This is neither a Destination Binding nor a cloud synchronization protocol.
The Project directory is canonical; a remote document service is normally a
projection, and a DPPS-aware peer requires its own version-aware sync contract.

## Storage tiers and field ownership

The Vault has three deliberately separate tiers:

| Tier | Purpose | External-edit behavior |
| --- | --- | --- |
| **Human files** | Ordinary Markdown notes, declared low-risk file-owned Artifact bodies, sources, attachments, and `DUNTON.md`. | A selected managed content root can be watched and reconciled. |
| **Portable records** | `.dunton/` manifest, typed records, an identity/path ledger, Events, receipts, and conflicts. | A standards-aware future Core Writer may write valid records; generic editors must not be treated as authority writers. |
| **Local derived state** | Watcher cursors, OS file IDs, locks, caches, FTS/vector/graph indexes, and own-write fingerprints. | Device-local, rebuildable, and excluded from normal portable export. |

There must be one canonical representation for each field. Do not maintain a
Markdown mirror of an unrelated database or a second copy of document bodies in
a ledger. The future Open Vault profile may make a typed record file-backed,
but it declares the file's field ownership and the Runtime-managed fields
explicitly.

The future profile should use standard Markdown and portable relative links.
It preserves ordinary body text, unknown top-level frontmatter, and recognized
Obsidian conveniences such as `[[wikilinks]]`, tags, and aliases. Its own
stable identity belongs under a small nested `dunton:` frontmatter key, for
example:

```md
---
title: Rollback guardrails
tags: [release, reliability]
aliases: [rollback plan]
dunton:
  schema: vault/1
  id: 019...
  kind: memory
  status: accepted
  sources: [dunton-resource://...]
---
# Rollback guardrails

Validate rollback for 48 hours before full rollout.
```

Base hash, base revision, actor, receipt, capability, and policy remain in the
Runtime ledger/events rather than self-referential document frontmatter.

The portable ledger may carry only stable entity identity, relative Project
path, and portable content/base hashes. Resolved device paths, OS file IDs,
watcher cursors, locks, editor choice, and own-write fingerprints remain only
in `.dunton/local/` or the OS application store. They never enter a portable
record, an export manifest, a model payload, or a destination projection.

### Future profile shape (illustrative, not DPPS v0.1 layout)

```text
Project/
├── DUNTON.md                 Human-readable Project guidance
├── notes/                    File-owned ordinary Markdown
├── artifacts/                File-owned outputs and attachments
├── sources/                  Included documents and snapshots
├── skills/                   Portable Skills
└── .dunton/
    ├── project.json          Manifest
    ├── ledger/               Identity/path/base-revision facts; not duplicate bodies
    ├── events.ndjson         Receipts/history
    ├── conflicts.ndjson      Unresolved reconciliation state
    ├── cache/                Rebuildable derived state
    └── local/                Device-only watcher mappings/fingerprints
```

The profile may let `.obsidian/`, `.vscode/`, `.git/`, and ordinary
operating-system/editor files coexist without treating them as Project
authority. They are ignored by default and excluded from normal package export
unless a person selects them and they pass the existing path, secret, redaction,
and portability policy. The person chooses which content roots are watched;
Dunton does not acquire a broad home-directory watch merely because one Vault
is open.

## Local watcher boundary

Watching is a narrowly scoped local-file capability. An editor's OS-level write
ability is outside Dunton's authority; a root must be explicitly attached and
allowed `read`/`watch` before the Runtime reads or indexes a changed path. The
Runtime checks containment, symlink policy, file-size/parser limits, and the
root's sensitivity policy. Opening/revealing the folder does not itself grant
Runtime write; Runtime `write` applies only to its own declared-file, accepted
revision, merge, or revert operation.

```text
Project + managed root + relative path + watch/read capability
  → local change observation
  → Runtime validation/reconciliation
  → local record/index update, review item, or recovery state
```

Observation is not model context, a Run Grant, network permission, source
capture consent, or an external-write authorization. The Runtime never follows
file links, executes embedded code, enables an imported automation, chooses a
Connection, or sends changed content to a provider merely because a watcher saw
it.

The watcher is robust to atomic-save patterns: it debounces events, reads only
after a stable period, records the accepted hash, and reschedules a contained
rescan when a file changes during parsing. Runtime writes are atomic where the
filesystem permits it and recorded with a narrow generation/hash fingerprint.
The watcher suppresses only that exact expected write, then verifies the final
contents; time-based broad suppression is forbidden.

## Native inspection is not an observed external write

Native Project-file inspection is an explicit, person-facing local read of one
attached file or directory. The Runtime resolves every request and returned
item as `Project + Root + normalized relative path + approved read capability`
and returns typed metadata/status plus only a bounded preview, listing, search,
or comparison result. The renderer receives neither an absolute device path nor
a raw filesystem handle, and a read result cannot be reused as a broad
directory, agent, model, or egress grant.

Inspection can show that a file is currently unavailable, detached, or has an
observed external change, but reading those bytes does not reconcile them. It
does not accept a new revision, attribute a change to a person or agent, emit a
receipt, create a Change Set, or start a watcher. Conversely, a watcher event
is evidence of an external filesystem write, not a general rendering or source
selection grant. The Runtime must keep these two paths visibly distinct:

```text
person inspects attached file → typed bounded local read → no state transition
external write/manual scan    → validation/reconciliation → receipt, review, or recovery
```

The v1 inspection surface is intentionally limited to capped UTF-8 text,
bounded raster images, and an explicit Unsupported preview result. Its direct
one-Root search permits literal text and relative-path globs only; it promises
no index, semantic search, regular expressions, rich-document renderer, or
cross-Root result set. Unsupported content remains unparsed and untransmitted;
the existing safe handoff, reveal, or recovery path may be offered instead.

Inspection is not a native editor. In particular, inspecting source beneath a
Code Root does not make it writable: direct human source editing remains gated
by ADR-0023's separate Code Root write/reconciliation contract.

Likewise, an editor handoff or the presence of `.vscode/` files does not attach
VS Code, an Agent Host, a terminal, or an agent session to the Project. Those
local editor artifacts remain untrusted external files under the normal
containment and reconciliation policy. The distinct VS Code/AHP integration is
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md) and
cannot turn inspection or watch state into Run, model, credential, browser, or
egress authority.

## Reconciliation lifecycle

```text
external event / manual scan
  ↓
normalize path, contain, debounce, hash, parse, locate last accepted mapping
  ↓
classify
  ├── clean file-owned revision ──→ Runtime applies content revision → receipt/index refresh
  ├── new unmanaged file ────────→ discovery/adopt candidate
  ├── semantic/protected change ─→ external-file Change Set → review
  ├── concurrent change ─────────→ 3-way conflict/rebase
  └── invalid/missing/unavailable → recovery state
```

### Clean revisions

For a known file-owned note or **declared low-risk Markdown Artifact body** with
a matching accepted base, the Runtime may accept the new content revision
directly. It records an honest `external_file` / `local_watch` attribution,
updates the Resource's locator and hash, rebuilds derived search/index data,
emits an Event/receipt, and leaves the raw file readable by the other program.
Curated Artifact roles (including Project Brief, Report, and Deck), provenance,
status, and semantic rewrites are not part of this direct path.

A narrow Project policy may permit the same path for an unbound local Task.
It does not permit direct acceptance of an inferred claim or a consequential
semantic state transition.

### Discovery and adoption

A new Markdown file remains a normal external file until the person chooses
**Adopt into Project** or an explicit managed intake rule registers it as a
generic note/local-file Resource. Discovery can be automatic and local, but it
never auto-creates accepted Memory, Decisions, Tasks, instructions, Skills,
automations, Bindings, or domain publications from a filename, heading, tag,
checkbox, or model-like text.

An ordinary Markdown/Obsidian folder can be imported as foreign material with
paths and attachments preserved. The person may then adopt it as a Project
Vault. Imported automation, executable behavior, provider instructions, and
authority-bearing configuration remain disabled until individually reviewed.

### Review-required changes

The Runtime leaves the accepted version active and creates a source-backed
external-file Change Set when an edit would alter:

- accepted Memory or a Decision;
- a curated Artifact role, provenance/status, or semantic Artifact rewrite;
- Project constitution, protected guidance, status, policy, or classification;
- shared-domain publication content or a release candidate;
- a Binding, Connection reference, automation, grant, destination, or secret
  reference; or
- a field that a current profile marks Runtime- or curator-owned.

The change set contains the expected base, raw external revision, parsed
candidate, field-level diff where safe, source path, attribution, and recovery
choices. It is reviewed under the same policy as an equivalent in-product
change. A file edit cannot use the textual form of a policy to approve itself.

While a protected candidate is pending, the Runtime continues to use the last
accepted typed version for Project constitution, policy, selected model context,
and ordinary export. The raw external bytes remain untouched at their source
path and are retained/referenced as an unaccepted candidate for review/recovery;
they never silently replace the accepted version after restart. An archive or
diagnostic export may include the candidate only with a visible unaccepted/
reference-only disposition and the applicable rights/redaction policy.

## Moves, deletion, and conflicts

The Runtime keeps an accepted mapping of entity ID where available, relative
path, file identity where the OS exposes one, content hash, and base revision.
It uses that evidence to distinguish a move from a new file. An uncertain move
asks the person to relink or adopt; copied files with the same durable ID freeze
both mappings until the person rekeys one copy or chooses **copy as new**.

Deletion is first a `missing_on_disk` state. Dunton preserves the last accepted
Project record and offers restore, relink, detach, archive, or explicit delete.
It does not emit a tombstone just because a sync client, an editor, or Finder
temporarily removed a file.

When the external file and a Dunton/Run change share the same base, the Runtime
keeps base/ours/theirs and presents a three-way comparison. It may automatically
merge non-overlapping file-owned changes only when the file profile says that is
safe; otherwise it asks for an explicit merge/rebase/adopt/restore decision.
Last-write-wins is prohibited.

Malformed frontmatter, unsupported profile versions, path escapes, symlink
escapes, invalid encoding, unavailable roots, and parser limits lead to a
visible repair/recovery state. The Runtime preserves the source bytes and the
last accepted Project record; it does not silently normalize or discard either.

## State and receipts

The shared Project surface represents the Vault separately from an export or a
Destination Binding. Typical state is:

```text
unavailable | read_only | watching | scanning | change_detected
validating | applied | review_required | conflict | missing_on_disk
invalid_document | paused | recovery_required
```

A direct applied revision receives a local receipt with Project, Resource,
relative path, prior/current hashes, observed/accepted timestamps, actor
category, and resulting revision. Review and conflict states retain their
candidate bytes or safe diff reference, base revision, affected entity,
disposition, and resulting Event/Change Set/merge receipt. These receipts make
an external edit explainable without falsely identifying the external editor as
a specific person.

## Version and implementation boundary

DPPS v0.1 defines a human-inspectable folder but no normative Open Vault
profile. Until a versioned profile exists, generic programs can safely work on
declared Markdown/managed-file Resources only; they cannot claim reliable
round-trip editing of typed Memory, Decisions, Tasks, or `.dunton/` state.

The formal profile requires package-layout and frontmatter schemas, a portable
file/record registry, field ownership, watcher/reconciliation receipt and
conflict rules, migration from v0.1 records, examples, validator/conformance
coverage, and import/export guidance. Current Runtime/Project-store code does
not implement this watcher or reconciliation flow.

## Related

- [ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
- [Local Runtime](03-local-runtime.md)
- [Permissions, security, and egress](05-permissions-security-and-egress.md)
- [Events, sync, and branching](06-events-sync-and-branching.md)
- [Portable interchange and destination projections](13-portable-interchange-and-destination-projections.md)
- [Project Knowledge](../product/12-project-knowledge.md)
