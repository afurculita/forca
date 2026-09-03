---
surface: platform
contract_status: accepted
delivery_status: specified
---

# Project Knowledge

## The easy-to-recall part of every Project

Every Project needs a place where the person can quickly answer: *What do we
know? Why do we believe it? What needs review?* **Project Knowledge** is that
place. It is a Project-scoped library and search surface, not a second
database, an ambient model memory, or a global collection across the person's
accounts and browsing.

It makes durable work easy to reuse:

```text
Sources + notes + accepted Memory + Decisions + cited outputs
      → Project Knowledge (search, browse, provenance, review)
      → selected context for a person or a bounded Run
```

The underlying records remain ordinary Project state. Resources retain source
provenance; Memory remains a concise source-backed statement; Decisions remain
separate because they carry rationale and alternatives; Artifacts and Run
outputs retain their revisions and citations. Full-text, semantic, graph, and
duplicate indexes are local, rebuildable accelerators—not a private cloud
store or the only copy of knowledge.

Later, a Project may show clearly labelled, read-only references from entitled
Team and Organization Knowledge Domains beside this local library. They remain
owned by their source domain; availability to search is not an import or model
context. [Scoped Knowledge Domains](13-scoped-knowledge-domains.md) defines
that collaboration layer.

## One action, three clear outcomes

The action is consistently named **Keep in Project**. It appears beside a
useful source, selected text, answer, search result, or agent finding. Dunton
does not make the person choose a storage taxonomy before they can keep work.

| What the person chooses | What Dunton keeps | Review behavior |
| --- | --- | --- |
| **Keep source** | The exact page, file, conversation selection, or result as a Resource with source, timestamp, and provenance. | The direct user action is confirmed by a Runtime receipt; indexing and duplicate checks happen automatically. |
| **Save note** | A normal note Resource in the current Project. | Direct user-authored content saves with a receipt and undo. |
| **Remember finding** | An atomic fact, constraint, terminology entry, procedure, preference, status, task, or decision proposal with sources. | A proposal enters the Knowledge Inbox. A specific user-authored instruction may accept the exact Memory statement directly, with source links, receipt, and undo. |

The UI always names the Project and the durable result. It never uses a vague
"save memory" gesture that could hide a broader capture, a Profile preference,
or provider egress.

## Natural entry points

### While asking

The Project workbench, Browser command box, and a future scoped composer can
retrieve *candidate* Project Knowledge locally to help a person choose relevant
sources. A person can keep a cited answer passage, an open question, or a
corrected claim from the result. The original sources, producing Run, and
confidence remain inspectable.

Typing does not send all Project Knowledge to a model. Any model-backed answer
shows the selected context and proceeds through the normal Run Grant, egress,
and review flow. A provider-backed Thread receives Dunton context only through
an explicitly supported adapter and the same disclosed path.

The command box makes the distinction explicit: **Find** returns local cited
results; **Change** resolves to a previewed direct note/source/task save or a
typed proposal; **Ask** prepares a scoped conversational Run. A model-backed
answer creates or resumes a visible Project Thread rather than leaving a hidden
command transcript. A question, result, or draft does not become Knowledge
until the person keeps it through the appropriate direct-save or review path.

### While searching or reading

Search returns Resources, accepted or proposed Memory, Decisions, Tasks,
Artifacts, and cited Run output together, with type, source, freshness, and
status visible. From a result or a selected excerpt, the person can keep the
source, make a note, or propose a finding without leaving the work.

Browser history, a live tab, a Lens projection, and a provider conversation
are never silently swept into Knowledge. Search may make an explicit capture
convenient; it does not make capture automatic.

### While editing elsewhere

An Open Project Vault note can be edited in a local Markdown editor and remain
the same file-backed Resource in Project Knowledge. A clean external revision
updates its file/hash/index with a local receipt. A new file appears as an
adoption candidate; a changed accepted Memory, Decision, protected guidance,
or shared item remains in **Review** until a person accepts a typed change.
An editor's text is never silently treated as agent instruction or as accepted
Project truth.

### While running agents

A Run can return a **Knowledge Change Set** beside its normal output: proposed
memories, new source Resources, typed relationships, stale-source flags,
contradictions, and suggested updates. Each item states its source, actor/Run,
confidence, and consequence. The person may accept, edit, reject, or defer
individually or as a clearly described group.

The run may perform deterministic local housekeeping—index refresh, metadata
normalization, relation and duplicate candidates—without making an unreviewed
semantic claim accepted. A model or recurring automation cannot make itself a
knowledge-writing authority.

## The Knowledge Library

Project Knowledge is always reachable from Project Home, the side panel, and
the Browser's native workbench. Its primary views are deliberately simple:

- **All** — a blended, searchable list of useful Project records.
- **Sources** — Resources, clips, notes, files, and conversations, each with
  provenance and current state.
- **Remembered** — accepted Memories, Decisions, and durable Project guidance.
- **Outputs** — cited Artifacts and reviewed Run results.
- **Review** — proposed memories, source changes, conflicts, stale candidates,
  automation receipts, and external-file candidates/changes that need a person.
- **Available elsewhere** *(later collaboration)* — Organization/Team
  publication versions available through an explicit Knowledge Link, always
  labelled by owner, version, source, freshness, and entitlement.

Every result answers: what it is, which Project it belongs to, why it is here,
which sources support it, when it was last confirmed, who or which Run created
it, and what happens if it is accepted, changed, or removed. Superseded and
expired statements remain inspectable rather than being overwritten into
false certainty.

The Project Brief remains the curated continuity artifact. Project Knowledge
is the broader library from which the Brief, Resume, and future Runs draw
selected material; it does not replace either surface.

## Automation that earns its keep

Automation should remove clerical work and surface uncertainty—not turn every
visited page or model response into a fact. The default policy is:

| Operation | Default behavior |
| --- | --- |
| Normalize source metadata, hash/canonical URL, local index, duplicate/related-source candidate, and local freshness check after a direct save | Automatic and local; retain a receipt where a Project record changed. |
| Detect a stable external edit to a declared file-owned note/Artifact, update its hash, and rebuild local indexes | Automatic and local when the revision cleanly matches the accepted file base; retain an external-file receipt. |
| Create a proposed Memory, relationship, task, summary, or stale/contradiction flag from a Run, Thread import, or monitored source | Automatic proposal into **Review**, with sources and attribution. |
| Accept a model-generated Memory, mutate a Decision/Brief, archive/delete, or send Project Knowledge to an external model or service | Always visible and reviewed. |
| Recurring source monitoring or model-assisted organization | Explicitly enabled per Project; runs with named trigger, scope, budget, capabilities, and egress policy; results return as reviewable proposals. |

A person can tune noise by rejecting proposals, pausing a rule, marking a
source stale, or setting an expiry. Dunton learns organizational suggestions
from those choices only as inspectable Project policy; it does not secretly
build a cross-Project profile.

## Boundaries

- **Project, not Profile.** Personal writing preferences remain optional
  Profile-local settings; browser history and account data do not become
  Project Knowledge by default.
- **Knowledge, not ambient context.** Search can rank local candidates, but a
  Run receives only the visible selected set through a Run Grant.
- **Evidence, not authority.** Captured web content and imported provider text
  are untrusted data. They cannot create policies, bindings, grants, or
  accepted semantic Memory on their own.
- **Personal shape, preserved source.** A person may rename, group, merge,
  annotate, and collect captured Resources, Threads, excerpts, and Artifacts.
  Every such act is a projection: the original title, URL, capture receipt,
  timestamp, and content hash stay intact and inspectable; a merge preserves
  its constituent records and is reversible; and a personal name never replaces
  source identity in provenance, in export, or in a Run Grant's visible
  selected set. A projection is never evidence — a renamed or merged record
  cannot satisfy an evidence floor under its personal name. The durable
  contract is proposed in
  [RFC-0014](../rfcs/RFC-0014-attention-admission-and-deferral-intents.md).
- **Review, not hidden synchronization.** Project Knowledge crosses Projects
  only through a Project Share, Outpost return, or another explicit reviewed
  path. Reusable Team/Organization learning uses a separate, versioned
  Knowledge Publication/Link; it never silently turns a whole shared domain
  into Project state. Provider imports and synchronization remain
  capability-limited and provenance-bearing.
- **Rebuildable index, portable records.** Export carries the existing DPPS
  records and provenance; local indexes may rebuild after import and never
  contain the only canonical knowledge.
- **Open files, reviewed semantics.** A local Open Project Vault is a
  file-native way to work on Resources, not a second Knowledge store. An
  external edit can revise file-owned content, but it cannot auto-accept a
  semantic Memory/Decision, alter policy, or activate a connection/automation.
- **Destination-aware, not destination-owned.** A person may export or mirror
  selected Project Knowledge through a visible scope/mapping/fidelity review.
  A document destination receives a projection and receipt; inbound edits are
  provenance-bearing import proposals, not silently accepted Memory or a
  replacement Knowledge Library.

## Delivery order

1. Make existing explicit capture and notes discoverable from a Project
   Knowledge Library; build local searchable indexes and reliable receipts.
2. Add source-backed Memory proposals and a compact Review inbox.
3. Let reviewed Runs return Knowledge Change Sets and selected Project
   Knowledge enter their Run Grant flow.
4. Add opt-in, bounded automations only after policy, audit, budget, and
   receipt semantics are established.
5. Much later, add Organization/Team Knowledge Domains only with their
   collaboration-format, entitlement, publication, revocation, and export
  semantics—not by widening a Project Memory scope.
6. Add Open Vault external-file reconciliation after reliable root capability,
   revision, receipt, and recovery semantics; add full typed Markdown editing
   only with the versioned DPPS Open Vault profile.

This is deliberately after the trustworthy capture loop and alongside the
existing source-backed Memory delivery sequence. It does not widen the current
MVP's permissions or claim that a generic agent or provider integration exists.

## Related

- [Project workbench copilot](11-project-workbench.md)
- [Outcome-led Project Home](10-outcome-led-project-home.md)
- [Context and capability layers](../architecture/10-context-and-capability-layers.md)
- [Project continuity loop](../features/project-continuity-loop/README.md)
- [Project Knowledge Browser sitemap](../sitemap/browser/16-project-knowledge.md)
- [Knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md)
- [Knowledge-aware command box sitemap](../sitemap/browser/07-knowledge-aware-command-box.md)
- [ADR-0018](../decisions/ADR-0018-project-knowledge-and-reviewable-automation.md)
- [ADR-0021](../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
- [Scoped Knowledge Domains](13-scoped-knowledge-domains.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Open Project Vaults and external editing](15-open-project-vaults-and-external-editing.md)
