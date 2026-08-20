---
page: 07-knowledge-aware-command-box
section: shell-foundation
status: proposed
phase: 5
delivery-sequence: 2
traces-to: architecture/14; product/12; product/11; ADR-0021; ADR-0017; ADR-0018
---

# 07 — Knowledge-aware command box

## Purpose

Make the Browser command box a fast, calm way to recall Project Knowledge,
prepare a knowledge change, or begin a bounded conversation—without turning
the omnibox into an ambient chatbot. Ordinary URL/search behavior remains
ordinary. The knowledge-aware route is an explicitly labelled Project action
that always shows **which Project**, **which scope**, and **what will happen**.

The box is a launcher and compact first-turn viewport, not another Project
store or a hidden chat history. A local lookup can stay transient. Once Dunton
actually gives a model-backed response, the exchange is a first-class Project
Thread that can open or focus its normal native tab instance.

> **Resolved direction (2026-08-20, B3):** this box is realized as the
> **summoned palette** — there is no resting omnibox or text field anywhere
> in the chrome. `⌘L` (current URL), `⌘T` (new intention), and permanent
> type-to-navigate reach the ordinary URL/search route; `⌘K` opens the
> knowledge route. Every contract on this page applies to the palette
> unchanged. See the
> [design record](../../specs/2026-08-20-sidebar-only-chrome-design.md).

## State brief

| Concern | Contract |
| --- | --- |
| Trigger | A person invokes the command bar/palette, chooses **Search Knowledge**, **Change Knowledge**, or **Ask Dunton**, types a clear Project intent, or follows a contextual handoff from Knowledge, the workbench, a Thread, or a receipt. |
| Visible content | Current mode; Project name/objective; scope; selected source count; every Team/Organization result's owner/version/classification; local result/proposed effect; and, before a model action, executor, egress, budget, and review route. |
| Allowed actions | Navigate/search; find locally; inspect/open/pin/capture a result; draft an exact note/source-linked Memory or a typed change; select/adjust context; start an approved conversational Thread and new bounded Run proposal, or reconnect to the exact still-live Run; open the normal Thread tab; review/accept/edit/reject/defer a proposal; hand off export words to a destination plan; where supported, hand off an explicitly selected Project to its local Vault. |
| Identity and route | Project, named space, and backing Profile stay separate. The box never infers a Project from page contents, history, tabs, provider sign-in, or Organization membership, and it never changes a Window's space/Profile or RoutePlan merely because the input mentions one. |
| Preserved data | Mode, query, candidate cards, unsent input, local lookup results, and change draft placement are View-local. Thread, Run, direct durable result, Change Set, and receipt are Runtime-owned only after their explicit lifecycle begins. |
| Durable owner | Runtime validates local record changes, context, Run Grants, Threads, Change Sets, and receipts. Browser core owns command chrome and independently validates browser navigation/permission effects. |
| Recovery / next state | `no Project → choose/create Project`; `local lookup → result or unavailable index`; `ambiguous change → preview/disambiguation`; `Ask → source selection/Grant`; `model result → Thread tab/review`; `conflict → exact target/base-revision review`; `failure → preserve draft + repeat the same bounded non-Run request, or create a new bounded Run proposal with a fresh base revision where applicable`. |
| Focus / accessibility | Opening focuses the labelled input and announces mode/Project/scope. Keyboard result navigation announces type, source owner/version, and intended durable effect. Escape first closes result details, then the box, and returns focus to the invoker without discarding a durable receipt. |

## Required states

- **Navigation and deterministic command** — familiar URL/search and ordinary
  browser commands remain the default. A Dunton Project command makes its
  action clear; it does not read Project Knowledge or invoke a model unless the
  person selects the knowledge-aware route.
- **No Project** — the knowledge route explains that no Project is selected and
  offers **Choose Project** or **Create Project**. It does not search an
  inferred personal, Team, Organization, or provider-wide memory pool.
- **Find locally** — searches the active Project's derived index and returns
  cited Sources, Memory, Decisions, Tasks, Artifacts, outputs, and Review
  items. Local retrieval and filters never egress the query or create a Thread,
  Run, page capture, or durable write.
- **Shared result available later** — an entitled Team/Organization result is
  clearly labelled with owner, immutable version, source, freshness, and
  classification. The person may inspect, pin, explicitly capture, or select
  an exact version for a future Run; it is never an unlabelled model-context
  chip or a writable Project record.
- **Change draft** — the box resolves natural language into a visible target,
  operation, source references, expected base revision, before/after effect,
  and appropriate result: exact direct save, a proposed Memory, or a Knowledge
  Change Set. A direct note, selected source, or exact source-linked
  person-authored Memory statement shows its resulting Project record before
  Runtime commit and receipt.
- **Needs review / conflict** — ambiguity, semantic rewriting, an existing
  Decision/Brief/Artifact change, contradiction resolution, or a stale base
  revision becomes an editable review item. It can be accepted, rejected,
  deferred, or superseded, never silently overwritten.
- **Ask / candidate context** — candidate Knowledge helps a person select a
  concise source set. The box shows what would enter the conversational Run;
  merely showing candidates does not send them to a model.
- **Grant and conversational Thread** — a model-backed turn shows Project,
  selected source IDs/revisions, executor/model, egress, budget, expiry, and
  the normal Run Grant. Once approved, it creates or resumes a named Project
  Thread; the command box can show its first response and **Open conversation
  tab** / **Focus conversation tab**. The Thread and its native tab follow
  [06](06-llm-conversation-tabs.md); the Run/review path follows
  [17d](17d-native-run-workspace-and-review.md).
- **Receipt / recovery** — confirmed direct writes, proposal dispositions,
  Run output, and errors name the exact record/Thread/Run and one safe next
  action. Retrying cannot expand source scope, egress, target, or effect. A
  Run retry is not resumption: it creates a new bounded proposal; only an exact
  still-live Run may reconnect.

## Conversational edit behavior

| Person says | Command-box result |
| --- | --- |
| “What did we decide about rollback?” | Local evidence/result cards; no model or write. |
| “Save a note: validate rollback before release.” | Preview a Project note Resource, then Runtime receipt and undo where supported. |
| “Remember that the mobile path needs 48 hours of observation.” | Ask for a source or create a reviewed Memory proposal; direct acceptance is allowed only for the exact person-authored, source-linked statement. |
| “Update the launch decision to use phased rollout.” | Resolve the Decision and base revision, show a before/after diff and sources, then create a reviewed change/supersession. |
| “Help me decide between phased rollout and full launch.” | Show selected sources and a conversational Run Grant, then a cited answer in a Project Thread/tab plus any proposed Knowledge Change Set. |
| “Correct Team Y’s rollback guide.” | Prepare a Project-local correction/publication candidate against the exact Team version; never edit the shared domain inline. |
| “Mirror this to Notion.” | Open the existing destination scope/mapping preview; never write externally from the command box. |
| “Open this Project in my Vault.” | Open the specified-future local [Project Vault](26-open-project-vault.md) handoff with its named Project/base revision and reconciliation route—not an export, mirror, import, or sync peer. |

## Boundaries

- The command box is **not** ambient access to page content, browser history,
  all tabs, another Project, a Profile, cookies, credentials, provider sessions,
  or every item in a Team/Organization domain.
- Input text and retrieved text are not authority. They cannot choose a named
  space or Profile, widen the source set, create a Connection/Binding/Grant,
  alter a RoutePlan, change policy, or approve an egress/write.
- A local query does not persist as a Thread or conversation transcript.
  Model-backed conversation uses a visible Thread; durable content retains the
  normal Thread/Run provenance. Closing the box or tab instance never deletes
  the Thread or Project.
- The Runtime owns all durable writes. Browser core and Runtime both validate
  consequential operations. A pending operation says **Saving** or **Preparing**,
  never **Saved** or **Sent** until a receipt.
- Archive/delete, publication, automation/policy changes, Connections,
  provider continuation, and destination writes retain their separate
  confirmation/review flows.
- A leading `!` is **navigation, not a mode**. A Dunton Bang expands to a
  validated destination URL and hands it to routing
  ([20](20-routeplan-resolution.md),
  [ADR-0026](../../decisions/ADR-0026-browser-local-direct-search-bangs.md)); it
  activates no knowledge route, reads no Project, and reserves no `!d:*` or
  comparable Dunton command namespace. Project intent is expressed only where
  the surface names its mode, Project, and scope first.
- A Vault handoff can open only the selected Project's declared local editing
  route in [26](26-open-project-vault.md). It cannot pick an arbitrary folder,
  launch a broad filesystem scan, or accept an external edit as a Project write
  from the command box.

## Automation boundary

| May be automatic after the person's explicit command | Must be reviewed |
| --- | --- |
| local ranking; source/link resolution; duplicate/freshness candidates; citation and diff construction; target/base-version checks; draft construction; local index refresh; receipts | semantic Memory acceptance; Decision/Brief/Artifact rewrite; archive/delete; Team/Organization publication; profile/binding/policy change; provider/model egress; external destination write; conflict resolution |

## Design direction

Materialize **B3 — Command surface**, **B18 — Knowledge intake and review**,
and the specified-future **B21 — Open Vault and reconciliation clarity**
together. Compare an omnibox mode, a separate command palette, and a
Project-rail command route. In every option show ordinary navigation, a local
knowledge answer, a direct-save preview, a semantic change in review, a
handoff to a Thread/Run, and a plainly local Vault handoff. It must feel like a
browser command surface first—not a permanent chat panel or a generic
enterprise search console.

## Contract links

- [Knowledge-aware command surface](../../architecture/14-knowledge-aware-command-surface.md)
- [Project Knowledge](16-project-knowledge.md)
- [LLM conversation tabs](06-llm-conversation-tabs.md)
- [Project workbench](17-project-workbench-copilot.md)
- [Native Run workspace and review](17d-native-run-workspace-and-review.md)
- [Scoped Knowledge Domains](18-scoped-knowledge-domains.md)
- [Project export and sync destinations](25-project-export-and-sync-destinations.md)
- [Open Project Vault](26-open-project-vault.md)
- [Browser state contract](state-contract.md)
- [ADR-0021](../../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md)
