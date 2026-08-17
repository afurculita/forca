---
title: Native Project Files and Change Review
type: rfc
surface: product
status: draft
date: 2026-08-17
review: claude-revised-scope
series: RFC-0001
---

# RFC-0001b: Native Project Files and Change Review

> **Status:** Draft — review requested. This RFC is a product-surface proposal,
> not an accepted layout, feature-queue entry, ADR, or implementation contract.
> It depends on the model direction in [RFC-0001a](RFC-0001a-code-environment-and-coding-run-model.md).

## Scope

Dunton should be the normal place to find, read, search, preview, compare,
review, and deliberately select an attached local Project file. A person should
not need to leave Dunton merely to understand what changed or to use an already
authorised local file as deliberate Project evidence.

This RFC defines that capability and its host/delivery placement. It does not
define a new **Code & Agents** product, a left rail, a right rail, a screen
geometry, a generic file manager, a native source-code editor, a VS Code
integration, or an AHP client.

## Problem

The Project Vault and Runtime already establish bounded local-file authority,
but the current product emphasis is external-editor access and reconciliation.
That is insufficient for the ordinary question, "What is in this Project, and
what changed?" A Project-native answer must be useful without turning Dunton
into a Finder replacement, exposing raw filesystem handles to web UI, or
making any viewed file ambient model context.

## Proposal

### 1. Native file access is Project-scoped, not machine-wide

Every visible file belongs to one of these named locations:

- the canonical Project Vault;
- a named Code Environment attachment; or
- an explicitly attached read-only Root.

Before displaying or operating on a file, the Runtime resolves:

```text
Project + named Root + relative path + requested capability
```

The renderer receives typed tree, preview, search, status, and diff results.
It does not receive a raw filesystem handle, arbitrary absolute-path traversal,
or a machine-wide file grant. A person may attach another folder or file only
through the existing Runtime/Desktop flow; until then, Dunton does not imply it
can browse it.

Opening, previewing, searching, comparing, or diffing a file is local Project
interaction. It does not add the file to a model prompt, Run context, cloud
payload, Project Knowledge, Project Memory, or agent filesystem grant. **Use in
this Run** remains a separate explicit selection through the normal Source Tray,
Run Grant, and egress review.

### 2. The native surface makes three kinds of change legible

A code diff, an externally observed Vault change, and a Project semantic Change
Set are related but not interchangeable. They must not share an ambiguous
"Accept" action.

| Change kind | Required visible provenance | Appropriate action grammar |
| --- | --- | --- |
| Code working-tree or Run change | Environment, attachment, Root, base revision, branch/worktree, and originating Run or external observation | Inspect diff, validate, review Change Set, merge, discard, or open in a supported editor. |
| External Vault file change | Vault Root, relative path, last accepted base, observed local state, and reconciliation classification | Compare, adopt, keep external, resolve conflict, restore, relink, or explicitly delete. |
| Project semantic Change Set | Project record, expected revision, sources, actor or Run, and policy outcome | Accept, edit, reject, defer, supersede, or resolve conflict. |

A changed file is never silently attributed to an agent. A person or unknown
local program is shown as an observed external source unless a separate,
reviewable attribution record proves otherwise. Any external agent-harness
changeset is evidence until the Runtime validates revision and policy and emits
the corresponding Dunton Change Set.

### 3. First-slice boundaries

The first native file slice supports typed tree/listing, local search,
supported-format preview, compare/diff, change/recovery status, and explicit
selection for a Run. It follows [RFC-0001a](RFC-0001a-code-environment-and-coding-run-model.md):

- it does not introduce a general source-code editor;
- it preserves existing field-ownership-governed direct edits only for declared
  human- or file-owned Project content;
- a later direct human code edit follows RFC-0001a only after a Code Root
  write/reconciliation contract has been separately reviewed;
- it does not make a Code Root writable in native UI by implication;
- it does not make an attachment a broad filesystem, command, credential,
  browser, or egress grant; and
- it does not turn the file surface into an all-Projects file index or a global
  agent desk.

An unavailable, detached, read-only, moved, conflicted, or unsupported location
is named precisely. The surface preserves safely labelled prior evidence and
offers the existing repair, recovery, or external-editor handoff. It never
silently moves a file, Root, or Run to another checkout or host.

## Host and delivery placement

This RFC does not introduce a new Code & Agents host. Native file access is a
scoped capability of the existing **shared Project Workbench**:

- **Dunton for Chrome:** Project Home and the side panel are the first rich
  host for the Open Project Vault flow. The temporary HUD may enter that flow
  or show compact status; it is not a file-explorer host.
- **Dunton Browser:** [17 — Central Project workbench](../sitemap/browser/17-project-workbench-copilot.md)
  is the host expression. [26 — Open Project Vault](../sitemap/browser/26-open-project-vault.md)
  owns Root-scoped file state, reconciliation, and recovery; [17d — Native Run
  workspace and review](../sitemap/browser/17d-native-run-workspace-and-review.md)
  owns diffs and review for a bounded Run.

The visual design deliberately stays with its owning workbench documents:

- [Project workbench](../product/11-project-workbench.md) owns shared
  information architecture;
- Browser workbench [17](../sitemap/browser/17-project-workbench-copilot.md)
  and its [layout variants](../sitemap/browser/_project-workbench-layout-variants.md)
  own Browser geometry;
- [Open Project Vault](../sitemap/browser/26-open-project-vault.md) owns
  Files and local-change states; and
- [17d](../sitemap/browser/17d-native-run-workspace-and-review.md) owns
  Run-created diffs.

The useful `Changes | Files` grouping is a candidate content organisation, not
an accepted rail layout in this RFC. Any left/right-rail redesign, Agent Desk
placement, navigation labels, or responsive geometry belongs in those workbench
documents after this capability is accepted.

### Proposed delivery placement — not current queue membership

[The feature index](../features/README.md) is the authoritative machine-read
delivery queue. This RFC does not add or reorder an item there. If accepted,
the candidate placement is:

| Delivery stage | Native file capability |
| --- | --- |
| **Phase 2 — Open Project Vault foundation** | Root attachment and containment; revisions/hashes; typed file read, search, and preview; direct low-risk file receipts; reconciliation and local recovery. |
| **Phase 3 — reviewed Run changes** | Current-Run diffs, validation evidence, and Change Set review after the shared Run/review/receipt gate. |
| **Phase 5 — Browser-native parity** | Render the same shared Project Workbench, Vault, and Run-review contracts after BrowserHost proof; Browser work must not block Phase-2 local-file value. |

After ADR acceptance, the first queued charter should be a small **Open Project
Vault foundation** slice. Native Files/Changes presentation is a deliberately
phased part of that existing capability—not a premature new Code & Agents
charter that conflates simple local-file value with Git worktrees, coding
harnesses, or AHP.

## Consequences and proof debt

### Benefits

- Dunton becomes the Project-aware home for attached local-file inspection and
  review, rather than treating external applications as the only way to answer
  basic file questions.
- The Project's local-file, Run, and semantic-change boundaries remain visible
  instead of becoming one undifferentiated changes inbox.
- A person can keep an external editor of choice without being forced outside
  Dunton for routine Project orientation or review.

### Proof debt

- The Runtime and host must prove Root containment, correct attachment
  selection, capability checks, typed file results, protected-field handling,
  reconciliation, and no accidental model-context or egress capture.
- The shared workbench needs host-neutral file/change read models; it must not
  expose raw paths, file handles, browser objects, or credentials.
- Accessibility, large trees, binary/unsupported formats, stale revisions,
  worktree disappearance, and concurrent external edits require explicit
  performance and recovery tests before a normal file browser is promised.

## Questions for review

1. Is the proposed host split right: Project Home/side panel first, shared
   Project Workbench as the common host, Open Project Vault for local files,
   and Run workspace for Run-created diffs?
2. Does the Phase 2 → Phase 3 → Phase 5 delivery placement preserve the
   priority of local-file value without adding an unready item to the feature
   queue?
3. Which supported file types, size limits, preview fallbacks, and local-search
   guarantees are credible for the first Open Project Vault foundation slice?

## Related

- [RFC-0001a: Code Environment and Coding Run Model](RFC-0001a-code-environment-and-coding-run-model.md)
- [Project workbench](../product/11-project-workbench.md)
- [Open Project Vaults and external editing](../product/15-open-project-vaults-and-external-editing.md)
- [Central Project workbench](../sitemap/browser/17-project-workbench-copilot.md)
- [Native Run workspace and review](../sitemap/browser/17d-native-run-workspace-and-review.md)
- [Open Project Vault](../sitemap/browser/26-open-project-vault.md)
- [Local Runtime](../architecture/03-local-runtime.md)
- [Feature delivery queue](../features/README.md)
