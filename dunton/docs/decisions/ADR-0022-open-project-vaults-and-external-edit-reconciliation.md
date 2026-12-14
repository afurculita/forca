# ADR-0022: Make the Project folder an open vault with reconciled external edits

- **Date:** 2026-08-16
- **Status:** Accepted, later-stage
- **Superseded in part:** 2026-11-04 by
  [ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md) — `DUNTON.md`
  is no longer hand-edited guidance. See the note under "Preserve one authority
  per field, not two competing stores".

## Context

People should be able to use their Dunton work with ordinary tools: a Markdown
editor such as Obsidian, a code editor, Finder, Git, an archival service, or a
small script. A portable export alone is not enough for that experience. A
person also needs to open the canonical Project folder, edit an appropriate
file, and return to Dunton without losing provenance, overwriting a concurrent
change, or accidentally turning text into agent authority.

DPPS v0.1 deliberately uses an inspectable folder, but its current entity
records are mostly category-wide JSON/NDJSON files. It does not yet define a
human-facing per-document layout, frontmatter mapping, file-authority rule,
watcher receipts, or external-change reconciliation. Treating any folder or
document service as a generic bidirectional sync peer would hide those missing
semantics and make conflicts and deletion unsafe.

## Decision

### The canonical Project folder is an open Project Vault

An ordinary DPPS Project directory is the user-facing **Open Project Vault**.
It is the local, canonical working folder; a `.duntonproject` is an immutable
archive/transport package. A person may open the Vault with Obsidian, VS Code,
Git, a file manager, or another local editor without connecting an account or
granting a Run authority.

Open Vault is distinct from all other transfer operations:

| Operation | Meaning |
| --- | --- |
| **Open Project Vault** | Work in the canonical local Project folder; local file changes are reconciled by the Runtime. |
| **Export** | Make a copy or archive for transport/backup. |
| **Mirror / Projection** | Materialize selected state in another system. |
| **Import** | Bring foreign material into review. |
| **Sync peer** | Reconcile two compatible, version-aware Project hosts. |

A local folder transport such as Git, Dropbox, or iCloud may carry bytes, but
it is not by itself a Dunton sync peer. Arriving file changes use the same
Vault reconciliation flow.

An editor's operating-system permission to write a folder is not granted or
revoked by Dunton. Dunton controls only its own root read/watch/reconciliation
operations and the Project changes it accepts. Opening or revealing the Vault
does not require a Run Grant or give the Runtime a blanket file-write power.

### Preserve one authority per field, not two competing stores

The Vault must not generate a Markdown mirror of a separate hidden database.
Each field has one declared authority:

- file-owned notes, declared low-risk Markdown Artifact bodies, attachments,
  and safe user metadata are ordinary files and may be edited by ordinary
  programs;
- the Runtime owns durable identity, provenance, base revisions, receipts,
  Events, Binding/Connection state, capability policy, grants, automations,
  destination state, Views, caches, and local watcher state;
- a future typed document form for Memory, Decisions, and Tasks may expose
  selected user-facing fields in Markdown, but semantic acceptance, protected
  status, publication, and policy changes remain Runtime-reviewed.

The future versioned DPPS **Open Vault profile** will define the exact
human-facing layout, file/record mapping, field ownership, frontmatter schema,
and migration rules. It should use portable relative Markdown links by
default, preserve ordinary body text and unknown editor metadata, and reserve a
small nested `dunton:` frontmatter namespace for stable identity and declared
typed fields. It should preserve common Obsidian conventions such as
`[[wikilinks]]`, `title`, `tags`, and `aliases` when encountered, without
requiring Obsidian or making its configuration canonical.

`DUNTON.md` remains editable human guidance. Its prose or YAML must never
silently grant capabilities, widen egress, activate an automation, select a
Connection, or alter a Binding; those facts remain separately typed and
reviewed Runtime state.

> **Superseded in part by ADR-0035 (2026-11-04).** `DUNTON.md` is now
> rendered from the Project's accepted Instruction Memories. It is not the
> store and not hand-edited guidance. An edit to it made outside Dunton
> arrives as proposed Instruction changes. Each one does nothing until the
> person picks Adopt. The rule above still holds: the file can never grant
> capabilities, widen egress, activate an automation, select a Connection,
> or alter a Binding
> ([ADR-0035](ADR-0035-instructions-are-memory-and-project-parts.md) items 8
> and 10).

### Reconcile external filesystem changes rather than silently trusting them

Watching a chosen Project-managed content root is a local `watch` capability,
not a cloud or model permission. The Runtime treats an external write as
untrusted local content and follows this lifecycle:

```text
filesystem event or explicit rescan
  → debounce, containment/hash/format validation, and base lookup
  → classify: known file-owned item | new candidate | protected change
              | concurrent change | missing/invalid file
  → direct low-risk file revision + receipt
    OR source-backed external-file Change Set for review
    OR explicit conflict/recovery state
```

A clean edit to a known file-owned note or **declared low-risk Markdown Artifact
body** may become a Runtime-attributed content revision automatically, update
its Resource/hash and local index, and receive a receipt. Curated/typed
Artifacts such as a Project Brief, Report, Deck, their provenance/status, and
semantic rewrites remain review-required. A newly discovered Markdown file becomes a
generic note/Resource candidate (or, under a narrowly disclosed intake rule, a
registered data Resource); it never becomes accepted Memory, a Decision, a
Task, instruction, or automation merely because of its text.

Edits to accepted semantic Knowledge, Decisions, curated Artifact roles,
project instructions/policy, shared publication material, Bindings,
automations, grants, credentials, or destination configuration require typed
validation and a reviewable Change Set or dedicated Runtime flow. An external
file edit never sends data to a model,
changes selected Run context, starts execution, publishes to a domain, follows
links, or writes remotely.

### Make concurrent edits, moves, and deletion recoverable

The Runtime retains a last accepted file mapping, content hash, and base
revision. If Dunton/Run state and an external editor both changed the same
base, it presents a three-way comparison; there is no last-write-wins rule.
It preserves original bytes and offers compare, merge/rebase, adopt as a new
Resource, restore, or discard choices.

Rename/move reconciliation uses a stable document identity where available,
plus local file identity and content hashes. Duplicate identities, invalid
frontmatter, unsafe path/symlink conditions, and unsupported versions enter a
visible repair state without overwriting source bytes. A disappeared file is
first `missing_on_disk`, with restore, relink, detach, archive, or explicit
delete choices; it is not silently tombstoned.

Runtime self-writes use atomic replacement and a narrowly scoped known-write
fingerprint so the watcher does not create a loop. It must rescan after writing
and must not suppress unrelated edits that happen nearby in time.

### Keep the current boundary honest

DPPS v0.1 remains an inspectable, portable folder/package, but it does not yet
standardize the Open Vault profile or make every structured entity pleasant or
safe to edit in another program. The current Project store does not implement a
file watcher/reconciliation protocol. Early delivery may safely watch declared
managed Markdown as Resources; it must be labelled as limited external-file
intake, not as full Obsidian-compatible two-way editing.

When the formal profile begins, it requires a versioned DPPS evolution with
layout/frontmatter and field-ownership rules, schemas, examples, validator and
conformance checks, import/export behavior, migration, conflict/receipt
records, and documented recovery semantics. It must not be smuggled into
v0.1 `metadata` or an extension field.

### Amendment (2026-08-17): Native Project-file inspection and change review

The Vault is also a native, Project-scoped file surface. The same typed
inspection contract may cover the canonical Vault, a named Code Environment
attachment, or an explicitly attached read-only Root without turning any of
them into a machine-wide browser. A host may request typed tree/listing,
preview, search, compare, and status results only for:

```text
Project + named Root + relative path + requested capability
```

It receives no raw filesystem handle or arbitrary absolute-path traversal.
Opening, previewing, searching, comparing, or diffing a file does not select it
for a Run, model prompt, cloud payload, Knowledge or Memory, or an agent
filesystem grant. Ordinary inspection does not create durable Project activity
by default.

Three kinds of change remain visibly and operationally distinct; there is no
generic ambiguous **Accept** action:

| Source | Action grammar |
| --- | --- |
| Coding Run / working-tree evidence | Inspect diff, validate, review Change Set, merge, discard, or open in a supported editor. |
| Observed external Vault change | Compare, adopt, keep external, resolve conflict, restore, relink, or explicitly delete. |
| Semantic Project Change Set | Accept, edit, reject, defer, supersede, or resolve conflict. |

V1 rendering and search are a security boundary: capped UTF-8 text, bounded
raster images, a simple text diff, and literal-text plus relative-path-glob
search within one named Root. PDF, notebook, office, archive, binary, rich
document, unsupported-encoding, and over-cap text content receives a named
**Unsupported preview** result rather than a renderer. V1 promises no
full-text index, semantic or regular-expression search, ranking, cross-Root or
cross-Project result set, or persisted search corpus. Each added parser or rich
renderer requires its own threat-model, containment, and proof-debt review.

Native inspection does not authorize native code editing. ADR-0023's Code Root
write/reconciliation contract remains the required gate for that capability.
This amendment adds a first-party inspection path; it does not weaken or alter
the external-editor reconciliation, field-ownership, watcher, receipt, or
recovery rules above.

## Consequences

- Dunton becomes easy to leave, inspect, back up, version-control, and work on
  with local tools without surrendering the Project's canonical semantics.
- A fast external Markdown edit can feel as direct as editing an Obsidian note,
  while knowledge claims, authority, and consequential state retain their
  provenance and review boundaries.
- The product gains a clear distinction between a local editable Vault and a
  lossy remote projection such as a Notion page.
- The Runtime needs durable file mapping, watch, debounce, hash, diff,
  own-write suppression, conflict, recovery, and receipt capabilities before
  the full promise can ship.

## Related

- [ADR-0005](ADR-0005-local-first-portable-folder.md)
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)
- [ADR-0020](ADR-0020-portable-interchange-and-destination-projections.md)
- [ADR-0023](ADR-0023-code-environments-and-bounded-coding-runs.md)
- [RFC-0001b: Native Project Files and Change Review](../rfcs/RFC-0001b-native-project-files-and-change-review.md) (review provenance)
- [Open Project Vaults and external-change reconciliation](../architecture/15-open-project-vaults-and-external-change-reconciliation.md)
- [Open Project Vaults and external editing](../product/15-open-project-vaults-and-external-editing.md)
- [DPPS package layout](../specs/dpps-v0.1/01-package-layout.md)
