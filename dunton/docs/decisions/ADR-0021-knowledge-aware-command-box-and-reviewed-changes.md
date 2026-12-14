# ADR-0021: Make the command box a knowledge-aware, reviewed intent surface

- **Status:** Accepted, later-stage
- **Date:** 2026-08-16

## Context

People naturally ask for help, recall a decision, save a useful note, and
correct a conclusion in the same short interaction. If Dunton makes its
command box only a navigation palette, those moments are split across several
surfaces. If it makes the box an ambient chatbot, it risks silently reading
every Project, Team, Organization, tab, account, or page and turning casual
language into unreviewed durable changes.

Dunton already has the right durable units: Project records, the derived
Project Knowledge Library, tab-capable conversation Resources (**Threads**),
bounded Runs, source-backed Memory, Change Sets, and Runtime receipts. The
missing contract is how one concise command/chat interaction uses those units
without creating a second memory store, a hidden command transcript, or a
generic `knowledge.write` bypass.

## Decision

### The command box is Project-bound and intent-aware

The Browser command box may offer a named **Project Knowledge** mode alongside
ordinary URL/search/navigation behavior. Its resting state always names the
active Project and current scope. Its default scope is **This Project**. If no
Project is active, it offers only navigation, Project selection, or Project
creation; it does not search an implied global knowledge base.

An entitled Team or Organization domain may be searched only through its
explicit Knowledge Link. Every shared result keeps its owner, publication
version, classification, freshness, and provenance visible. Availability is
never automatic model context.

### One input resolves into three explicit paths

| Intent | Result | Authority and durability |
| --- | --- | --- |
| **Find** — for example, “What did we decide about rollback?” | Local ranked Knowledge results and evidence cards. | Local read only; no model, egress, Thread, Run, or Project write. |
| **Change** — for example, “Save this note,” “remember this constraint,” or “correct this decision” | An exact direct-save preview or a typed Knowledge Change Draft. | The Runtime validates and receipts direct, unambiguous user-authored low-risk writes. Semantic, ambiguous, or transformed changes become source-backed proposals/Change Sets for review. |
| **Ask** — for example, “Help me compare these approaches” | A visible selected-context review, then a cited conversational response. | The response uses a bounded conversational Run and its ordinary Grant/egress path. The exchange creates or resumes a visible Project Thread; it is never a hidden command-palette transcript. |

The interface may infer a likely path to reduce friction, but it must display
the path and intended effect before a consequence occurs. Typing alone never
invokes a model, captures a page, selects Knowledge for a Run, expands scope,
or makes a durable change.

### Chat is a Thread; execution is a Run

A local lookup or an unsubmitted Change Draft is transient View state. Once a
person asks Dunton for a model-backed response, the interaction is a
first-class Project **Thread** under the conversation-resource rules of
ADR-0017. The command box may compactly show the first turn, then open or focus
its normal Browser tab instance. The Thread holds the conversational work;
each model-backed continuation is a bounded Run with selected context,
executor, budget, egress, citations, and reviewable output.

Opening or typing in the command box does not create a Thread or Run. A Thread
is not a credential, Connection, Binding, Grant, or blanket permission. This
decision does not define a portable transcript format; a future canonical
transcript representation requires its own DPPS format change.

### Natural-language edits compile to typed, reviewable changes

The command box may make knowledge maintenance feel conversational, but it
does not apply a generic mutable “knowledge” operation. It resolves an edit to
a typed durable target and shows the exact result:

- **Save note** and an explicitly selected source can save the exact
  person-authored content after a clear Runtime confirmation, receipt, and
  undo where applicable.
- A direct accepted Memory statement must be exact, user-authored, and
  source-linked. Otherwise Dunton offers a note or a proposed Memory entry.
- A change to a Memory, Decision, Brief, Artifact, relationship, or task names
  its target ID, expected base revision, source references, classification,
  before/after effect, and supersession/conflict behavior. Ambiguous or
  semantic transformations are Knowledge Change Sets in Review.
- Archive, delete, withdrawal, policy, Binding, automation, publication, and
  external-destination requests retain their dedicated confirmation/review
  flows. A sentence in the command box never grants those effects.

Organization and Team Knowledge Domains are read-only through the command box.
“Correct Team Y’s procedure” creates a Project-local correction or publication
candidate against an exact shared version; it never edits the domain in place.
“Mirror this to Notion” opens a destination-plan preview and cannot write
externally inline.

### Automate preparation, not meaning or authority

After an explicit command, Dunton may locally rank results, resolve source
links, construct a diff, verify base revisions, find duplicates, prepare
citations, and create receipts. It may not silently accept semantic Memory,
rewrite a Decision/Brief, expand a Knowledge scope, publish shared knowledge,
send content to a provider, or write to a destination. Model-backed or
scheduled work follows the normal Run and Change Set rules.

### No DPPS core-format change in this decision

The command box is an interaction and authority contract. Transient lookup
results, unsubmitted drafts, placement, and input history are View-local. Its
durable outcomes reuse existing Project records, Threads, Runs, Change Sets,
Events, and receipts. Any future portable command-session format, canonical
conversation transcript format, or new automation configuration must change
DPPS schemas, examples, validator, changelog, and compatibility path together.

## Consequences

- The command box becomes an efficient front door to Project, Team, and
  Organization knowledge without becoming an invisible global memory switch.
- A person can converse from the command box and still find the conversation
  as an ordinary first-class Thread/tab in the Project.
- Simple, exact human input remains fast, while semantic edits, shared-domain
  changes, and model work preserve provenance, review, and undo/recovery.
- Browser and Chrome hosts share the same knowledge/Run/receipt semantics;
  Chrome presents them in Project Home, side panel, or invoked HUD rather than
  pretending to own browser chrome.

## Related

- [ADR-0017](ADR-0017-provider-conversation-resources-and-tab-views.md)
- [ADR-0018](ADR-0018-project-knowledge-and-reviewable-automation.md)
- [ADR-0019](ADR-0019-scoped-knowledge-domains-and-publication.md)
- [Project Knowledge](../product/12-project-knowledge.md)
- [Knowledge-aware command surface](../architecture/14-knowledge-aware-command-surface.md)
- [Browser command box sitemap](../sitemap/browser/07-knowledge-aware-command-box.md)
