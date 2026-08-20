---
surface: platform
---

# Knowledge-aware command surface

## Purpose

The command box is how a person moves quickly between navigation, Project
actions, knowledge recall, and a bounded conversation. It should feel as easy
as asking a short question, while preserving Dunton's separation of
**Profile**, **Project**, **named browsing space**, **View**, and **Run**.

It is a user interface and intent router, not a new authority, a provider
connection, an ambient agent, a global knowledge store, or a replacement for
the Project Knowledge Library. The authoritative decision is
[ADR-0021](../decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md).

## One box, explicit modes

Ordinary browser URL/search behavior stays familiar. When a person enters the
knowledge-aware route, the box names its current mode, Project, and scope:

```text
navigation / command
        │
        └── Project Knowledge
              ├── Find locally
              ├── Change Project knowledge
              └── Ask Dunton
```

The modes may be activated by clear language, a shortcut, or visible controls;
the product does not need to make syntax itself a safety boundary. The result
must always make the selected mode legible before it reads, writes, or runs.

| Route | Reads | May write | May execute or egress |
| --- | --- | --- | --- |
| Navigation / deterministic Project command | Browser/navigation state or explicit Runtime read model as applicable | Only its separately confirmed typed operation | No, unless it opens a separate reviewed flow. |
| **Find locally** | Active Project's local Knowledge index; later entitlement-checked linked-domain records | No | No. |
| **Change** | Explicit target record(s), sources, base revision, and Project policy | Exact person-authored local result after preview/confirmation, or a proposal | No. |
| **Ask Dunton** | Only visible selected Project/domain references | Thread/Run results only through their normal review path | Yes, only after a bounded Run Grant and egress review. |

Direct-search **bangs** sit in the navigation route, not in this ladder. A
bang produces a validated URL for ordinary routing and has no knowledge, write,
or execution capability; it never activates a mode here, and no `!d:*` or
comparable Dunton command namespace is reserved, because Project intent must be
expressed where the surface names its mode, Project, and scope first
([ADR-0026](../decisions/ADR-0026-browser-local-direct-search-bangs.md)).

No active Project means no knowledge route. The safe recovery is to choose or
create a Project rather than infer one from the current page, browsing history,
open tabs, a provider account, or an Organization membership.

## Context flow

The command box uses the same selection chain as the workbench and Knowledge
Library. Discovery and conversation are deliberately distinct:

```text
person's command
  → local intent parsing + candidate retrieval
  → person sees Project/scope/source/version candidates
  ├─ Find: local cited result
  ├─ Change: typed preview → Runtime receipt or Review
  └─ Ask: selected references → Run Grant + egress review
                                   → Thread + bounded Run
                                   → cited answer + Change Set / receipt
```

Local ranking and result cards may show Project-owned Knowledge first, then
Team, then Organization sources when the person has explicit Links and
entitlement. That ordering is convenience, not truth precedence: conflicting
sources remain visible as conflicts. A result does not enter model context
until the person selects its exact revision for the Run review.

## Conversation lifecycle

A knowledge lookup does not need a conversation record. It can remain local
View state and disappear when the command box closes.

If the person requests a model-backed answer, Dunton creates or resumes a
Project Thread under the existing conversation Resource model. The command box
is a compact launcher/viewport for its first turn; the same Thread can be
opened, focused, pinned, closed, and restored as a native Browser tab. Closing
the command box or a tab instance changes only local View state, never the
Thread or Project.

A Thread has no authority by itself. Each model-backed send or continuation
prepares a bounded Run that displays:

- Project and Thread identity;
- exact selected source IDs/revisions and any allowed shared-domain reference;
- executor/model, task, budget, and expiry;
- Connection/Binding where one is genuinely required;
- egress classification/payload summary; and
- citations, proposed changes, failure, and receipt after execution.

A direct message typed into an ordinary provider webpage remains normal
browser behavior and sends no Dunton context. An adapter-managed continuation
follows `Connection → Binding → Run Grant`, never a hidden command-box path.

## Change lifecycle

Natural language is only an input to a typed change preparation step. The
Runtime must resolve the Project, entity kind, target/version, intended
operation, and policy before it writes anything.

| Request shape | Resulting lifecycle |
| --- | --- |
| Exact user-authored note or explicitly selected source | Show the target and durable result → Runtime commit → receipt + undo where supported. |
| Exact source-linked Memory statement authored by the person | Show statement, sources, and scope → Runtime commit → receipt + undo. |
| Ambiguous finding, rewrite, summary, contradiction resolution, or semantic change | Create a source-backed Knowledge Change Draft/Change Set → Review → accept, edit, reject, defer, or supersede → receipt. |
| Existing Decision, Brief, Artifact, or accepted Memory edit | Resolve exact target/base revision and show a before/after diff; use supersession/conflict rules rather than hidden overwrite. |
| Archive/delete/withdraw or policy/Binding/automation change | Route to the existing dedicated confirmation/review surface; command text alone cannot commit. |

Every proposal records actor/Run, selected sources, target IDs, expected base
revision, classification, confidence/expiry when meaningful, change diff, and
disposition. A future Runtime API should therefore use typed actions such as
`knowledge.query`, `knowledge.draft_change`, `change_set.review`,
`change_set.commit`, and `run.prepare_interactive`, rather than a generic
`knowledge.edit` endpoint.

## Shared-domain and destination boundaries

The command surface may discover, cite, pin, or select an entitled Team or
Organization publication version. It may not mutate that read-only domain.
Corrections become Project-local proposals or publication candidates owned by
the relevant curator/policy flow. “Keep this” creates an attributable
Project-owned capture or pin; it does not copy an entire shared library.

An export, Notion, mirror, or sync request is similarly an intent handoff to a
Destination Binding plan. It still shows the selected scope, fidelity,
redactions, target, Connection/Grant, approval, and receipt before any external
write. `knowledge.read` never implies redistribution.

## Authority, privacy, and automation

- Command input is untrusted intent, not authority. Retrieved text cannot
  change the Project, source scope, named browsing space/backing Profile,
  RoutePlan, capability, or grant.
- Typing does not read the active page, browser history, another Project,
  cookies, credentials, provider session, or a whole Team/Organization domain.
- The Runtime alone writes canonical records, validates preconditions, and
  produces receipts. Browser core independently validates browser effects.
- It is safe to automate local ranking, source/link resolution, duplicate and
  freshness candidates, base-version checks, citations, draft construction,
  and receipts after an explicit action.
- Semantic acceptance, Decision/Brief mutation, deletion, policy changes,
  shared publication, external egress, and destination writes remain visible
  review decisions. A scheduled command-like automation is still a bounded
  Run with named policy, budget, and receipts.

## Delivery boundary

The current extension/Runtime implementation has no Project Knowledge, Change
Set, conversational Run, or command-surface IPC. This document is a later
shared-platform contract. It requires typed Runtime operations, policy
enforcement, Thread/Run persistence, reviewed UI states, and tests before it
can be implemented. It makes no DPPS schema change: transient command state is
View-local, while durable results use existing Project records and future
versioned format evolution where necessary.

## Related

- [Context and capability layers](10-context-and-capability-layers.md)
- [Permissions, security, and egress](05-permissions-security-and-egress.md)
- [Project Knowledge](../product/12-project-knowledge.md)
- [Project workbench copilot](../product/11-project-workbench.md)
- [LLM conversation tabs](../sitemap/browser/06-llm-conversation-tabs.md)
- [Knowledge-aware command box](../sitemap/browser/07-knowledge-aware-command-box.md)
- [ADR-0026: Browser-local Dunton Bangs](../decisions/ADR-0026-browser-local-direct-search-bangs.md)
