---
page: 15-open-project-vault
section: local-project-vault
status: specified
lifecycle: future
phase: 2-local-runtime-and-desktop
traces-to: architecture/15; product/15; ADR-0008; ADR-0022; ADR-0023; architecture/13; ADR-0020
---

# 15 — Open Project Vault and native Project files

> **Specified future contract.** Dunton for Chrome does not yet launch or
> reconcile an external Project editor. This page defines the later shared
> workflow once the Runtime and Dunton Desktop can safely provide it.

## Purpose

Let a person browse the selected Project's attached files inside Dunton, then
open its **canonical local folder** as an Obsidian-like **Project Vault** in
Finder or a supported local editor when that is useful. The folder is the
Project's canonical local working folder—not an extension-owned copy or staged
workspace. Chrome is only a typed host: Runtime/Desktop enforces field
ownership and an explicit named Root/location, observes changes only within a
bounded root, and writes any accepted Project revision.

The local Vault remains distinct from connected delivery:

| Local Vault | Different workflow |
| --- | --- |
| Open/edit the canonical local Project folder or a declared file. | **Export Project** produces a package/copy. |
| Explicitly attach a Project-managed root for local watch/reconciliation. | **Mirror to…** creates an approved Projection Binding and external write. |
| Compare local file events with an accepted mapping/base revision. | **Import from…** stages a foreign system snapshot for review. |
| Reconcile bytes that arrive through a local folder, Git, or backup transport. | **Connect sync peer** requires a DPPS-aware peer with true reconciliation semantics. |

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person chooses **Browse Project files**, **Open project folder**, **Open in editor**, **New note**, **Review file changes**, or a Vault receipt/recovery item from Project Home, Project Knowledge, HUD/side panel, or a command handoff. |
| Visible content | Project/revision; named Root/location and selected relative path; typed tree/listing, search, preview, comparison, or explicit unsupported/unavailable result; managed-root watch/read status; local-only editor/reveal route; file-owned and protected scope; direct-revision versus review counts; and exact Runtime recovery. |
| Allowed actions | Browse one named location; search literal text or relative-path globs within one Root; preview/compare an eligible file; reveal/open the canonical Project folder or selected file; choose a supported editor; explicitly attach/pause a managed root; create/adopt a note; inspect direct file-revision receipts; rescan the bounded root; review/accept/reject/defer semantic changes; resolve conflict/move/delete recovery; inspect receipts. |
| Preserved data | Canonical Project files/records and receipts remain Runtime-owned. Editor selection, watcher cursor, OS file id, own-write fingerprint, watcher session, HUD placement, and unsent UI state are device-local/transient. |
| Durable owner | Runtime declares field ownership, contains/validates/hashes local changes, may apply safe known file-owned revisions directly, owns Change Sets/conflicts/receipts, and is the sole Project-record writer. The extension issues typed requests and never owns a second Project copy. |
| Recovery / next state | `unavailable/read_only → explain`; `watching → edit`; `clean file revision → applied receipt`; `new file → adopt`; `semantic/protected → review`; `concurrent → conflict`; `missing/moved/invalid → recover`; `paused → reopen root`. |
| Focus / accessibility | Re-entry focuses Vault status. Change rows expose relative path, base/current/external labels, direct-applied versus review-required result, explicit actions, keyboard focus order, and text outcomes rather than colour alone. |

## Required states

- **Unavailable, read-only, or no managed root** — the canonical Project
  folder, Runtime/Desktop support, or explicitly attached root cannot be used.
  Project Home remains usable and can offer a portable export; it never falls
  back to a cloud destination or asks Chrome for broad filesystem access.
- **Browse Project files** — the person sees only a typed tree/listing for one
  named Vault Root, Code Environment attachment, or explicitly attached
  read-only Root. The extension has no raw filesystem handle, arbitrary path
  traversal, or ambient machine-file view.
- **Bounded preview/search/compare** — literal text and relative-path glob
  search stay within the selected Root. V1 renders capped UTF-8 text, bounded
  raster images, and simple text comparison/diff only. Selecting, searching,
  previewing, comparing, or diffing a file neither makes it Project Knowledge
  nor selects it for a Run, model payload, egress, or agent grant.
- **Unsupported preview** — PDF, notebook, office, archive, binary,
  unsupported-encoding, and over-cap text files name the Root, relative path,
  type/size, and reason. The only next actions are safe existing reveal,
  supported-editor handoff, recovery, or return; the extension never embeds or
  parses the content.
- **Watching / clean** — the person sees the canonical folder and selected
  relative root. Ordinary Markdown notes, file-owned Artifacts, sources, and
  attachments follow their declared file ownership; `.dunton/` identity/ledger,
  caches, credentials, generated/protected files, and Runtime-owned fields are
  not generic external-editor inputs.
- **Clean known file-owned revision applied** — a known note or declared
  low-risk Markdown Artifact body with a matching accepted base may become a
  direct Runtime content revision with `external_file`/`local_watch`
  attribution, prior/current hash, revision, local index refresh, and receipt.
  Curated Artifact roles, provenance/status, semantic Knowledge, and authority
  changes remain review-required.
- **New file discovered** — a new Markdown file is an external candidate until
  a person adopts it as a Project note/Resource or an explicitly disclosed
  intake rule registers a generic file Resource. Text, tags, headings, or
  checkboxes cannot auto-create Memory, a Decision, Task, Skill, instruction,
  automation, Binding, or publication.
- **Semantic/protected change needs review** — changes to accepted Memory,
  Decisions, policy/status/guidance interpretation, publications, bindings,
  automations, grants, destinations, or Runtime-/curator-owned fields produce
  a source-backed external-file Change Set. The accepted Project state remains
  active until normal review.
- **Conflict, moved/missing, invalid, or unsupported** — a concurrent base
  shows base/ours/theirs; a disappearance is `missing_on_disk` before any
  delete; uncertain moves/copies, unsafe paths, invalid metadata, or parser
  limits become recovery. Offer merge/rebase/adopt/restore/relink/detach/
  archive/explicit delete/repair, never last-write-wins or a silent tombstone.
- **Applied / reviewed / paused receipt** — a direct revision and a reviewed
  disposition are separately attributable Runtime outcomes. Closing Chrome or
  an editor does not commit pending semantic/conflicted content.

## Boundaries

- Chrome does not receive raw filesystem handles or run an editor. It requests
  the typed Runtime/Desktop operation and renders bounded Project/root state,
  tree/listing, preview, search, comparison, receipt, and recovery only.
- The canonical Project folder is the Vault, not a staged copy or cloud
  feature. Device-local watcher cursor, OS file-id, own-write fingerprint,
  locks, and editor-session state are not portable Project data.
- Opening a Vault does not capture a tab, access an account, select a Profile,
  create a Connection/Binding/Grant, start a Run, send model context, or enable
  egress.
- The local Vault is not [14 — Project export and sync destinations](14-project-export-and-sync-destinations.md): it does not export, mirror, import,
  or connect a sync peer. A folder transporter does not become canonical
  authority or a DPPS peer merely by changing a file.
- Containment, debounce, own-write loop prevention, hashes, safe known
  file-owned direct revisions, index refresh, new-file discovery, and
  diagnostics may be automatic after explicit root attachment. Semantic or
  protected changes, conflict/move/delete decisions, policy changes, and every
  external write remain reviewed.
- This native read surface is not a VS Code/AHP bridge. It does not connect to
  an external agent host, display its live sessions or terminals, or treat its
  file/change events as trusted Project state. Such an adapter remains parked
  under [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md) and
  cannot bypass the Code Environment/Coding-Run boundary in ADR-0023.

## Build-free host constraint

The first rich Chrome host is the existing side panel. It retains the
deliberately build-free MV3 boundary: v1 must fit vanilla HTML, CSS, and
JavaScript, including a simple DOM-based text-diff renderer. It does not add a
frontend build system, UI framework, embedded document renderer, or heavy
file-format library. If the bounded surface cannot remain usable within that
constraint, revisiting the constraint is an explicit roadmap decision before
implementation, not an implementation convenience.

## Design direction

Materialize **C14 — Open Vault and reconciliation clarity** across Project
Home, Knowledge, a compact HUD handoff, and the file-change/review state.
Compare direct folder/editor launch, a quiet watching status, a clean external
note edit with a direct receipt, a semantic review, and a conflict. Every
option must keep canonical local editing visibly different from a portable
export, destination mirror, foreign import, or true sync peer.

## Contract links

- [Extension state contract](state-contract.md)
- [Project Home and window binding](03-project-home-and-window-binding.md)
- [Project Knowledge](12-project-knowledge.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Errors and recovery](40-errors-resilience.md)
- [Activity and audit history](50-activity-history.md)
- [Settings and local health](51-settings-health.md)
- [Open Project Vaults and external editing](../../product/15-open-project-vaults-and-external-editing.md)
- [Open Project Vaults and external-change reconciliation](../../architecture/15-open-project-vaults-and-external-change-reconciliation.md)
- [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
- [ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [Portable interchange and destination projections](../../architecture/13-portable-interchange-and-destination-projections.md)
