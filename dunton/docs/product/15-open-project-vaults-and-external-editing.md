---
surface: platform
contract_status: accepted
delivery_status: proposed
---

# Open Project Vaults and external editing

## The promise

A Dunton Project should feel as open as an Obsidian vault: a person can open
its folder, read it, edit an appropriate Markdown file in another program, use
Git or normal backup tools, and come back to Dunton without being trapped in a
proprietary store. Dunton remains useful because it preserves the Project's
identity, provenance, selected context, review history, and recovery—not
because it keeps the files exclusive.

The Project folder is the **Open Project Vault**. It is not an export button
that produces a disconnected copy, nor a generic cloud-sync destination.
`.duntonproject` remains the convenient archive/transport form of the same
portable Project.

## One plain entry point, six distinct actions

Project Home and the workbench put these actions together without blurring
their meaning:

| Person action | What happens |
| --- | --- |
| **Browse Project files** | Opens Dunton's typed, Project-scoped tree/listing, search, preview, comparison, and precise unsupported/recovery state for one named location. |
| **Open project folder** | Opens the canonical local Vault in the system file manager. |
| **Open in editor** | Hands a chosen file or the Vault to an installed local editor; it grants no cloud/model access. |
| **New note** | Creates a normal Project note that remains useful as Markdown outside Dunton. |
| **Review file changes** | Shows detected external edits, candidates, conflicts, and recovery choices. |
| **Export / share elsewhere** | Creates a package/copy or opens the separate Destination Binding plan. |

The command box can recognize `open vault`, `new note`, `show file changes`,
and `adopt this note` as typed local intents. It still does not let natural
language bypass Project policy or a semantic-change review.

## Work with Project files without leaving Dunton

**Browse Project files** is the ordinary in-Dunton answer to “what is in this
Project, and what changed?” It is not a general file manager. Every operation
is resolved as:

```text
Project + named Root/location + relative path + requested read capability
```

The Runtime returns typed tree/listing, search, preview, comparison, status,
or recovery results. The host never receives a raw filesystem handle, arbitrary
absolute-path traversal, or a broad machine-file grant. A visible location is
the canonical Project Vault, a named Code Environment attachment, or an
explicitly attached read-only Root; its label remains visible while browsing.

Listing, searching, previewing, comparing, or diffing a file is local Project
interaction. It does not add the file to Project Knowledge or Memory, a model
prompt or cloud payload, a Run, or an agent filesystem grant. **Use in this
Run** remains an explicit later selection through the Source Tray, Run Grant,
and egress review.

### Initial content and search boundary

The first native surface supports typed tree/listing, literal text and glob
matching within one named Root, UTF-8 text preview within a visible byte cap,
bounded raster-image preview, and a simple text comparison/diff. PDF,
notebook, office, archive, binary, unsupported-encoding, and over-cap text
files show a named **Unsupported preview** card with their location, relative
path, type/size, and reason. It offers only safe existing handoff, reveal, or
recovery actions; it does not parse, embed, or send the content to a model.

The first slice promises no full-text index, semantic or regular-expression
search, cross-Root/cross-Project result set, ranking, or persisted search
corpus. Each later parser or rich renderer needs its own containment and
threat-model review.

### Keep three kinds of change distinct

| Change source | What stays visible | Action grammar |
| --- | --- | --- |
| Code working-tree or bounded Run | Environment, attachment, Root, base revision, worktree/branch, and originating Run or observed external source. | Inspect diff, validate, review Change Set, merge, discard, or open in a supported editor. |
| External Vault file change | Vault Root, relative path, last accepted base, observed local state, and reconciliation classification. | Compare, adopt, keep external, resolve conflict, restore, relink, or explicitly delete. |
| Project semantic Change Set | Project record, expected revision, sources, actor/Run, and policy outcome. | Accept, edit, reject, defer, supersede, or resolve conflict. |

These do not share a generic **Accept** action. A changed file is never
silently attributed to an agent: a person or unknown local program remains an
observed external source unless a separate reviewable attribution record proves
otherwise.

## What works well in another editor

The everyday file experience favors ordinary Markdown, attachments, relative
links, and conventional folders. A note can be opened in Obsidian, VS Code,
or a plain editor; files remain visible in Finder and work naturally with Git.
Unknown editor settings and common Markdown metadata are preserved wherever
possible instead of being erased to make Dunton look tidy.

That is deliberately an editor-generic handoff, not a VS Code or Agent Host
Protocol integration: it does not pair with an editor Window, import a terminal
or session, select Project context for an agent, or grant filesystem, model,
credential, browser, or egress authority. The distinct VS Code/AHP proposal is
parked by [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md).

For a clean edit to a known note or declared low-risk Markdown Artifact body,
Dunton quickly updates the file's Project Resource, search index, and activity
receipt. The person does not need to re-import their own sentence after every
save. A Project Brief, Report, Deck, provenance/status field, or semantic
Artifact rewrite stays in review. A newly found Markdown file appears as a
clear **New file found** candidate: keep it as a Project note/resource, leave
it external, or assign it later. It is never silently promoted to a fact,
decision, task, automation, or instruction.

## The files remain open; authority remains explicit

The workbench makes the boundary legible:

```text
Normal note body / attachment     → can reconcile as a file revision
Memory, Decision, or Project rule → compare and review before semantic change
Connection, Binding, automation   → cannot be activated by editing a file
Shared Team/Org publication        → creates a governed publication/correction review
```

`DUNTON.md` is rendered from the Project's accepted Instruction Memories
([ADR-0035](../decisions/ADR-0035-instructions-are-memory-and-project-parts.md)).
It is not the store. Editing it outside Dunton changes nothing on its own. The
edit arrives as proposed Instruction changes, each with its source, and each
does nothing until the person picks Adopt. A pasted instruction, an Obsidian
plugin setting, a Git hook, or a modified YAML block cannot grant a Run access,
turn on an automation, send content to a model, change a Profile, or mirror
work to a connected service.

While such a protected external candidate awaits review, Dunton continues using
the last accepted constitution/policy for its own Project behavior, selected
context, and ordinary export. It preserves the raw external file for comparison
and recovery rather than overwriting it; an archive/diagnostic export labels it
as an unaccepted reference if policy permits including it.

The same safety applies to Team and Organization knowledge. A person can open
or pin an allowed published copy, but editing it locally creates a Project
note/correction or a governed publication proposal; it does not mutate the
shared source.

## Clear file-change states

The small Vault health indicator is calm but specific:

| State | Meaning | Useful next action |
| --- | --- | --- |
| **Watching** | Chosen Project content is available for local change detection. | Open folder or continue working. |
| **Changes ready** | A safe file revision was detected or a new file awaits a choice. | Review or keep as a note. |
| **Needs review** | A semantic/protected field changed outside Dunton. | Compare and accept, edit, or reject. |
| **Conflict** | Dunton and another program changed the same base. | Compare, merge, keep both, or restore. |
| **Missing file** | A known file moved or disappeared. | Relink, restore, detach, archive, or explicitly delete. |
| **Can’t read this file** | Its format/path/version is unsafe or unsupported. | Repair, re-adopt, or leave it external. |
| **Unsupported preview** | The selected file is outside the bounded native renderer contract. | Reveal/open in a supported editor, recover, or return. |
| **Vault unavailable / paused** | The root is detached, read-only, or temporarily not watched. | Reconnect or choose a safe root. |

Every transition names the affected relative path, the last accepted revision,
what Dunton can and cannot safely do, and whether an action will create a
receipt or Change Set. A file conflict does not masquerade as a vague “sync
error.”

## Reconciliation, not surprise overwrite

When another program changes a managed file, Dunton compares the last accepted
version with the external file and any concurrent Project/Run change. Clean
file-owned text revisions can apply directly; simultaneous changes use a
three-way comparison. Renames are matched carefully; duplicated identities,
invalid metadata, and uncertain moves stop for a decision. A deletion first
means **missing on disk**, not “delete the Project record.”

The person can always see and choose among the original, current Project
version, external version, and a merged candidate. Dunton does not use
last-write-wins, auto-delete a Project because a backup tool removed a file,
or silently rewrite an editor's source bytes.

## Keep export and connected destinations honest

The Vault is the editable local source of truth. An **Export Project** action
creates a portable copy or archive. **Mirror to Notion** or another service is
a separately approved external projection, and an external edit there is
remote drift/import review—not a Vault file revision. Git, iCloud, Dropbox,
or another folder transporter may deliver local file changes, but that still
does not make them a DPPS sync peer or grant them semantic authority.

## Delivery boundary

DPPS v0.1 already offers inspectable folders and ordinary managed files, but
it does not define an Open Vault profile or an external-edit reconciliation
protocol. Current Dunton code has no Vault watcher, file-change inbox, or
Obsidian round-trip support. The first safe slice is declared managed Markdown
Resources with local detection, direct low-risk content receipts, and explicit
review/recovery. Full typed document editing requires the later versioned DPPS
profile, migration, validator, examples, and Runtime capabilities described in
[ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md).

## Related

- [Project experience](00-project-experience.md)
- [Project Knowledge](12-project-knowledge.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Open Vault architecture](../architecture/15-open-project-vaults-and-external-change-reconciliation.md)
- [ADR-0022](../decisions/ADR-0022-open-project-vaults-and-external-edit-reconciliation.md)
