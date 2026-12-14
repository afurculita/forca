---
page: 26-open-project-vault
section: local-project-vault
status: specified
lifecycle: future
phase: 2-local-runtime-and-desktop; rendered-in-browser-after-host-proof
traces-to: architecture/15; product/15; ADR-0008; ADR-0022; ADR-0023; architecture/13; ADR-0020
---

# 26 — Open Project Vault and native Project files

> **Specified future contract.** This page describes a later local Runtime and
> Desktop capability. It does not authorize broad filesystem observation, an
> external-editor integration, or a new portable format today.

## Purpose

Let a person browse the selected Project's attached files inside Dunton, then
open its **canonical local folder** as an Obsidian-like **Project Vault** in a
normal local editor when useful. The folder itself remains the portable
Project—not a staged copy or a second Project store—so a person can read and
edit declared human-owned Markdown, file-owned Artifacts, sources, and
attachments while Dunton retains identity, provenance, field ownership, and
recovery.

The person can browse one named location in the Project and may open the
Project folder or a chosen file in an installed editor. A visible location is
the canonical Vault, a named Code Environment attachment, or an explicitly
attached read-only Root. They may explicitly attach a declared Project-managed
content root for narrow local watching. The Runtime contains every read to that
root and keeps watcher cursors, OS file identities, locks, own-write
fingerprints, and cache state device-local. A file event is untrusted content,
never model context or authority.

The Vault is deliberately different from every interchange operation:

| This is | This is not |
| --- | --- |
| The canonical local Project folder, opened for ordinary local programs. | **Export Project** — no disconnected package or copy is produced. |
| A bounded Project-managed root with Runtime file-change reconciliation. | **Mirror to…** — no external destination or Projection Binding is created. |
| Local file change classification against a known Project revision. | **Import from…** — no foreign service snapshot is accepted. |
| A local folder that may receive bytes from Git/backup tools through the same reconciliation path. | **Connect sync peer** — no peer protocol, remote cursor, or bidirectional synchronization claim exists. |

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person chooses **Browse Project files**, **Open project folder**, **Open in editor**, **New note**, **Review file changes**, or a Vault receipt/recovery item from Project Home, Knowledge, the workbench, or a command handoff. |
| Visible content | Project and current revision; named Root/location and selected relative path; typed tree/listing, search, preview, comparison, or explicit unsupported/unavailable result; managed-root watch/read status; editor/reveal route; file-owned versus Runtime/protected scope; safe change/review counts; and an exact recovery state. |
| Allowed actions | Browse one named location; search literal text or relative-path globs within one Root; preview/compare an eligible file; reveal the canonical Project folder; open a selected file/root in a supported editor; explicitly attach/pause a managed root; create/adopt a note; rescan the bounded root; inspect direct file-revision receipts; review/accept/reject/defer semantic changes; resolve conflict, move, or deletion recovery; inspect receipts. |
| Identity and route | Opening the Vault never selects a Profile, reads a provider session, changes a Browser Context or RoutePlan, creates a Connection/Binding/Grant, or starts a Run. A local editor is not a browser identity. |
| Preserved data | Project files and Runtime records remain canonical in the local Project folder. Watcher cursor/file-id/own-write/session/editor selection state is device-local; a View may remember an entry point but never owns the Vault or a Project change. |
| Durable owner | Runtime declares field ownership, validates containment/base/hash, updates known file-owned Resources, owns Change Sets/conflicts/receipts, and is the only Project-record writer. Browser core owns native presentation only. |
| Recovery / next state | `unavailable/read-only → explain`; `watching → edit`; `clean known file change → applied receipt`; `new file → adopt candidate`; `semantic/protected → review`; `concurrent → three-way conflict`; `missing/moved/invalid → recover`; `paused → reopen root`. |
| Focus / accessibility | Browser re-entry focuses the named Vault status. File changes name relative path, base/current/external labels, direct-applied versus review-required outcome, and keyboard-operable per-item actions with text status rather than colour alone. |

## Required states

- **Unavailable, read-only, or no managed root** — the Runtime/Desktop
  capability, canonical Project folder, or explicitly attached content root is
  unavailable. Dunton explains the exact boundary, preserves the Project, and
  offers Project inspection or a portable export; it never substitutes a cloud
  destination or requests arbitrary filesystem access.
- **Browse Project files** — the person sees only a typed tree/listing for one
  named Vault Root, Code Environment attachment, or explicitly attached
  read-only Root. The Browser has no raw filesystem handle, arbitrary path
  traversal, or ambient machine-file view.
- **Bounded preview/search/compare** — literal text and relative-path glob
  search stay within the selected Root. V1 renders capped UTF-8 text, bounded
  raster images, and simple text comparison/diff only. Selecting, searching,
  previewing, comparing, or diffing a file neither makes it Project Knowledge
  nor selects it for a Run, model payload, egress, or agent grant.
- **Unsupported preview** — PDF, notebook, office, archive, binary,
  unsupported-encoding, and over-cap text files name the Root, relative path,
  type/size, and reason. The only next actions are safe existing reveal,
  supported-editor handoff, recovery, or return; the Browser never embeds or
  parses the content.
- **Watching / clean** — the person sees the canonical Project folder and the
  explicit managed relative root(s). Ordinary Markdown notes, file-owned
  Artifacts, sources, and attachments may be readable/editable through their
  declared ownership; `.dunton/` identity/ledger state, caches, credentials,
  generated/protected files, and Runtime-owned fields are not generic editor
  input paths.
- **Clean known file-owned revision applied** — a known note or declared
  low-risk Markdown Artifact body with a matching accepted base may become a
  direct Runtime content revision. The Runtime records `external_file`/
  `local_watch` attribution, prior/current hash and revision, refreshes local
  indexes, and emits a local receipt. Curated Artifact roles, provenance,
  status, and semantic rewrites remain review-required.
- **New file discovered** — an unmanaged Markdown file remains external until
  the person adopts it as a Project note/Resource or an explicitly disclosed
  managed intake rule registers a generic file Resource. Its filename, tags,
  checkboxes, or prose never auto-create accepted Memory, a Decision, Task,
  Skill, instruction, automation, Binding, or publication.
- **Semantic or protected change needs review** — a change to accepted Memory,
  a Decision, `DUNTON.md` authority-bearing interpretation, policy/status,
  shared publication material, Binding/Connection/automation/grant/destination
  data, or any Runtime-/curator-owned field becomes a source-backed external-
  file Change Set. The accepted version stays active until normal review.
- **Concurrent change / conflict** — if Dunton or a Run and an external editor
  changed the same base, show base/ours/theirs and a focused merge/rebase/adopt/
  restore decision. No last-write-wins behavior is allowed; only a profile-
  declared safe non-overlap merge can be automatic.
- **Moved, missing, duplicate, invalid, or unsupported** — retain the last
  accepted mapping and source bytes where safe. A deletion first means
  `missing_on_disk`; a move uses relative path, stable identity, local file id,
  and hash evidence. Offer relink, restore, detach, archive, explicit delete,
  rekey/copy-as-new, repair, or leave external—never a silent tombstone.
- **Applied / reviewed / paused receipt** — a direct clean revision names its
  Runtime content receipt; a reviewed disposition names its Change Set/merge
  receipt. Pausing/closing an editor changes only device-local watch/session
  state and never commits a pending semantic or conflicted change by itself.

## Reconciliation and automation boundary

```text
explicit open/reveal canonical Project folder
  → person explicitly attaches a managed content root (if watching is wanted)
  → local file event or bounded manual scan
  → contain, debounce, hash, parse, and compare with accepted mapping/base
  → clean file-owned revision → Runtime applies content revision + local receipt
    new unmanaged file      → discovery/adopt candidate
    semantic/protected edit → external-file Change Set + review
    concurrent/moved/delete → conflict or recovery state
```

| May be automatic after explicit root attachment | Must remain visible and reviewed |
| --- | --- |
| contained debounce/rescan; path/symlink/size/parser checks; hashes; accepted-mapping/base lookup; safe file-owned direct content revision and receipt; index refresh; new-file discovery; safe rename candidates; diagnostics | attaching/widening a root or changing watch policy; adopting a new file where no disclosed intake rule applies; accepting semantic Memory; Decision/Brief/Artifact semantic rewrite; Project rule/policy/connection/binding/grant/automation/destination change; archive/delete; uncertain move/copy; conflict resolution; provider/model egress; external delivery |

## Boundaries

- The canonical Project folder is the Vault. The Runtime does not create a
  second staged Project store or maintain a Markdown mirror of unrelated
  database bodies; each field has one declared authority.
- It is distinct from [25 — Project export and sync destinations](25-project-export-and-sync-destinations.md): opening a Vault neither exports nor mirrors,
  imports, creates a Destination Binding, or establishes a DPPS sync peer.
- An external editor's file changes are data, not instructions or authority.
  They cannot choose a Profile, expand root access, activate a Connection,
  authorize a Run, change policy, alter a route, or cause egress.
- Absolute local paths, editor processes, watcher cursors, OS file IDs, locks,
  and own-write fingerprints are device-local. Relative Project paths and
  ordinary file content follow their declared portable field ownership.
- The Browser can render this shared Project workflow natively but may not
  expose raw filesystem handles to web content, arbitrary absolute-path
  traversal, or bypass Runtime validation. Browsing, searching, previewing,
  comparing, or diffing a file does not make it implicit Run, model, or egress
  context.
- This native read surface is not a VS Code/AHP bridge. It does not connect to
  an external agent host, display its live sessions or terminals, or treat its
  file/change events as trusted Project state. Such an adapter remains parked
  under [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md) and
  cannot bypass the Code Environment/Coding-Run boundary in ADR-0023.

## Design direction

Materialize **B21 — Open Vault and reconciliation clarity**. Show the same
Project as a clean watching folder, a clean external note edit that becomes a
direct local receipt, a semantic change that requires review, and a three-way
conflict beside [25](25-project-export-and-sync-destinations.md). The person
must be able to answer at a glance: *Is this canonical local editing, a
portable export, an external mirror, an import proposal, or a sync peer?* The
answer must never rely on an app icon, colour, or a hidden settings panel.

## Contract links

- [Browser state contract](state-contract.md)
- [New Tab Project Home](03-new-tab-project-home.md)
- [Knowledge-aware command box](07-knowledge-aware-command-box.md)
- [Project Knowledge](16-project-knowledge.md)
- [Central Project workbench](17-project-workbench-copilot.md)
- [Project health, activity, and recovery](17e-project-health-activity-and-recovery.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vaults and external editing](../../product/15-open-project-vaults-and-external-editing.md)
- [Open Project Vaults and external-change reconciliation](../../architecture/15-open-project-vaults-and-external-change-reconciliation.md)
- [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md)
- [ADR-0022](../../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
- [ADR-0023](../../decisions/ADR-0023-code-environments-and-bounded-coding-runs.md)
- [Portable interchange and destination projections](../../architecture/13-portable-interchange-and-destination-projections.md)
