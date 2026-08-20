# ADR-0024: Central Project Threads and tiered conversation authority

- **Status:** Accepted
- **Date:** 2026-08-17

## Context

Chat-first browsers make conversation the central surface: Dia's Chat, Comet's
Assistant, Brave's Leo. Their chats are summoned, not always-on — but they
bundle three distinct things into the summoned surface: a conversational UI,
default context (opening the chat implicitly entitles it to the current page;
content crosses to the model with no visible selection moment and no record
after), and standing authority (the model can act from the same box). Dunton's documents to date reacted
to that bundle by deferring conversation itself: the Phase-1 workbench forbade
a composer, and a model-backed **Ask** existed only as a late Run entry behind
the Sweep wedge.

That deferral conflated two different constraints. The trust invariants —
untrusted page text, explicitly selected context, grants, receipts — are
load-bearing. The *timeline* that pushed conversation behind them was a
capacity-rationing artifact, and it no longer reflects how Dunton is built:
delivery is feature-driven, and a well-specified feature cluster can be built
end to end.

Founder direction (2026-08-17): conversation is central to Dunton and must be
powerful from the first release — model access, skills, memory, and
connectors — without giving up the boundedness that differentiates Dunton
from ambient assistants.

## Decision

### The Project Thread is the central surface

Dunton's central surface is the active **Project Thread**: a durable,
Runtime-owned conversation record inside a Project. The workbench and HUD
center on the Thread; the Project read model surrounds the conversation as
legible context rather than replacing it, grouped as exactly two clusters so
the periphery stays scannable: **Context** (durable Resources, Working Set,
selected Knowledge — what the model may see) and **Continuity** (objective,
re-entry facts, receipts — what has happened). A surface may not render these
as six independent peripheral panels.

This inverts presentation, not authority. The workbench remains a presentation
and coordination surface per [product/11](../product/11-project-workbench.md).
Threads, Runs, grants, and receipts remain Runtime-owned records. A Thread is
Project-scoped: it never carries context or memory across Projects.

### Conversation authority is tiered; friction scales with consequence

A Thread message is not one kind of act. Three tiers replace the former
blanket gate:

| Tier | Act | Required ceremony |
| --- | --- | --- |
| **0 — local answer** | A local model answers over explicitly selected context; nothing leaves the device and nothing durable changes. | None per message. The visible selection (source chips) is the consent surface; typing is enough. |
| **1 — provider egress** | Selected context is sent to a cloud provider. | A visible confirmation naming the provider and exact payload scope. It may be remembered as a scoped, expiring per-Project, per-provider consent through [runtime-policy-and-consent](../features/runtime-policy-and-consent/README.md). While a remembered consent is active, the composer renders a persistent labelled indicator naming the provider and expiry, with inline revoke; a remembered grant never makes a Tier-1 message look like Tier 0. |
| **2 — action** | Tool use, connector calls, durable writes, or browser effects. | An inline Run Grant naming capability, target, and egress; a receipt lands in the Thread. Durable changes keep Draft → Preview → Commit. |

Every invariant survives the inversion:

- Page text stays `untrusted_web_content`: data for a model, never authority.
  It enters a Thread only through an explicit capture or selection path.
- No ambient context. Every model call names its exact selected Resources and
  Knowledge items; opening a Thread reads no page body and grants nothing.
- Consequential operations produce Runtime receipts; the Runtime validates
  every tier independently of the UI's labels.
- The extension's permission posture is unchanged. The composer itself needs
  no page access; capture remains the only page-content path.

### Powerful from the first release

The first Thread delivery is a single feature cluster
([project-threads](../features/project-threads/README.md)) that includes:

- the Thread surface: composer, history, and re-entry, in the side panel and
  HUD, and later the native Browser workbench;
- provider connections, local models first; no provider becomes a canonical
  Project store;
- an inline source tray: context chips showing exactly what the model sees;
- memory: Project Knowledge retrieval into Threads, with accepted-memory
  review per [ADR-0018](ADR-0018-project-knowledge-and-reviewable-automation.md);
- connectors: MCP servers as governed connections whose tools surface as
  Tier-2 capabilities under the normal Grant model.

### The launch bundle is the selling point

Dunton's first outward launch leads with the **floating Thread**: the HUD's
floating-workbench presentation of the composer, with skills, memory, and
connectors live on day one. "Skills" are named, structured Run kinds invocable
from a Thread — Sweep is the first; memory is Project Knowledge; connectors
are governed MCP connections. The launch bundle is therefore the first five
queue items — continuity loop, policy and consent, Project Threads, the HUD,
and Sweep — and no outward launch happens on a subset. The pitch is the
combination, not either half alone: the power of an ambient assistant with
none of its ambient authority.

### Dependency gates replace phase vocabulary

Documents stop using "Phase 1/2/3" as scope authority. Ordering lives in each
feature charter's `depends_on` plus the exit gates in
[the feature index](../features/README.md); the roadmap document is narrative.
The delivery queue is re-derived with the Threads cluster at the root,
immediately after its two substrate features — the Project continuity loop and
Runtime policy and consent — which are unchanged.

## Consequences

- **Supersession while documents catch up.** Statements that scope a surface
  by phase — in particular "not a free-form AI composer in Phase 1" and the
  reservation of the composition zone — are superseded by the tier table
  above. Where a document conflicts with this ADR before its rewrite, this
  ADR governs. Affected at minimum: product/00, 08, 10, 11, 12; the
  extension and browser sitemap pages carrying Phase-gate language; STATUS.md.
- **Extension HUD charter.** The HUD gains the Thread composer at Tiers 0–1.
  Its page-access non-goals are unchanged; its "free-form assistant answers"
  non-goal is narrowed to "answers over unselected or ambient context".
- **Sweep.** Sweep remains the first *structured* Run kind, now invoked from a
  Thread, keeping the approved v2 selected-context, citation, Grant, and
  Change Set lifecycle. It is no longer the sole first user-facing model
  surface, and "typing alone never starts a Run" narrows to Tier 2: typing
  alone may start a Tier-0 local answer, and never an action.
- **Naming.** The central surface needs a product name; that is a brand
  decision recorded separately.

## What this does not change

Runtime ownership of durable Project state; explicit capture; the
Profile / Project / View / Run model; the extension's permission posture;
receipt and review obligations; the rejection of ambient page, account,
history, or provider context. Dunton's bet is unchanged — the difference from
chat-first browsers is not less conversation but visible context and priced
consequence.
