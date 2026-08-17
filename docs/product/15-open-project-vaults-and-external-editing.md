---
surface: platform
status: proposed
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

## One plain entry point, five distinct actions

Project Home and the workbench put these actions together without blurring
their meaning:

| Person action | What happens |
| --- | --- |
| **Open project folder** | Opens the canonical local Vault in the system file manager. |
| **Open in editor** | Hands a chosen file or the Vault to an installed local editor; it grants no cloud/model access. |
| **New note** | Creates a normal Project note that remains useful as Markdown outside Dunton. |
| **Review file changes** | Shows detected external edits, candidates, conflicts, and recovery choices. |
| **Export / share elsewhere** | Creates a package/copy or opens the separate Destination Binding plan. |

The command box can recognize `open vault`, `new note`, `show file changes`,
and `adopt this note` as typed local intents. It still does not let natural
language bypass Project policy or a semantic-change review.

## What works well in another editor

The everyday file experience favors ordinary Markdown, attachments, relative
links, and conventional folders. A note can be opened in Obsidian, VS Code,
or a plain editor; files remain visible in Finder and work naturally with Git.
Unknown editor settings and common Markdown metadata are preserved wherever
possible instead of being erased to make Dunton look tidy.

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

Editing `DUNTON.md` changes human-readable guidance only until the person
reviews a separately typed Project change. A pasted instruction, an Obsidian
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
