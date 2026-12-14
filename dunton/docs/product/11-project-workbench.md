---
surface: platform
contract_status: accepted
delivery_status: specified
---

# Project workbench copilot

## The visible center of a Project

Dunton has one **Project workbench copilot**: the visible place where a person
can understand a Project, return to it, choose bounded context, and move work
forward. It should feel powerful on first open because it puts the objective,
durable evidence, re-entry state, receipts, and safe next actions together —
not because it acts like an unrestricted chatbot.

The workbench is a presentation and coordination surface. It is **not** a new
Project store, browser authority, provider account, or an always-running model.
The Runtime remains the canonical Project authority. Browser core remains the
authority for navigation, Profiles, permissions, credentials, downloads, and
browser effects.

```text
Project workbench
  = objective + durable Project context + re-entry + typed next actions
  + explicit intent / selected Resources + reviewable receipts

not = ambient page access + ambient model context + a second Project database
```

## One contract, two host expressions

The contract is shared; the presentation deliberately is not.

| Host | Presence | What it makes central | Host boundary |
| --- | --- | --- | --- |
| **Dunton for Chrome** | Temporary, user-summoned HUD; side panel and New Tab remain durable companions. | The Project bound to the current window, explicit capture, Working Set restore, and re-entry. | Chrome owns browser chrome and page permissions. The HUD is injected only after invocation and tears down on close or navigation. |
| **Dunton Browser** | A persistent, always-reachable Project entry point that expands into a native central workbench. | The active Project's objective, Resume, durable Resources, Working Set, receipts, bounded intent, reviewed results, and selected named browsing space. | Browser core owns the tab strip, omnibox, Profile, Browser Context/named space, identity-stable Window, routing, permissions, and effects. The workbench receives typed read models and emits typed requests. |
| **Project Home** | The durable Project overview and recovery destination. | Project selection, larger history, repair, and later scoped outcome composition. | It never infers broad context merely because it is a home screen. |

The Browser should use a **three-layer presence**:

```text
quiet Project rail  →  focused Project workbench  →  scoped review / grant
always reachable       rich Project continuity       consequential action only
```

This makes the copilot central to Browser work without covering ordinary pages
with a permanent chat panel. A person can browse normally with a quiet, legible
Project and Profile; they open the workbench when they want to re-enter,
organize, prepare a bounded action, or review a result.

## What the workbench shows

The common read model is intentionally useful before any model capability is
enabled:

- Project identity, objective, and current re-entry fact;
- durable Resource and Working Set summaries, never a claim that a live tab is
  already Project context;
- a compact Project Knowledge entry: accepted-memory/source/output counts and
  any review-needed proposals, without silently reading the current page;
- later, concise availability of linked Organization/Team knowledge domains,
  always separate from the Project-owned counts and never treated as selected
  model context;
- latest Runtime-confirmed capture, restore, policy, or Run receipt;
- when attention is shown, its named source fact, last verified time,
  provenance/evidence, and any discrepancy; an external-session observation or
  agent claim cannot outrank a Runtime-confirmed record;
- later, a compact Destination Binding/transfer attention fact—portable export,
  active mirror, drift, partial delivery, or recovery—whose detail opens a
  separate scope/mapping/receipt flow;
- a compact Open Project Vault fact—watching, new file, review needed,
  conflict, missing file, or unavailable root—whose detail opens a local
  file/reconciliation flow rather than an external destination;
- where a named local location is available, a typed **Project files** fact:
  Root/attachment label, relative-path tree/listing, bounded preview/search or
  compare result, and exact unavailable/unsupported state. It is a local
  Project read model, not a machine-wide file manager or selected Run context;
- a small next-step deck whose actions name their effect; and
- where applicable, the exact selected Resource count and the state of a
  reviewable Run.

In Dunton Browser, Project, named browsing space, Profile, Browser Context,
RoutePlan, and lease are separate facts. The workbench may explain or link to
each one; it may not collapse them into a single "workspace" identity. A space
organizes an identity-stable Window but inherits its Profile's storage, so it
must never be described as a separate sign-in or extension environment when
two spaces use the same Profile.

## Project navigation vocabulary

A host may make the following Project destinations easy to find wherever that
is appropriate. This is a vocabulary contract, not a rail specification: it
does not decide geometry, ordering, icons, or delivery sequence.

### Knowledge remains one destination

**Knowledge** is the Project-scoped place for searching and reviewing sources, accepted Memory,
Decisions, durable guidance, Tasks, cited outputs, and items awaiting review.
**Remembered** is a view within Knowledge for accepted Memories, Decisions,
and durable Project guidance. A Memory is a concise, source-backed statement;
it is not a competing Memory destination or a global store.

**Guidance** is a focused way to inspect the current Project Constitution and
working rules—its objective, definition of done, constraints, terminology, and
instructions. It is not a second knowledge store: its durable, accepted
guidance remains discoverable through Knowledge and Remembered.

### Connections are ordinary language for services

**Connections** is the person-facing name for accounts, apps, and services the
Project may use. Technical implementation names such as MCP server, plugin,
hook, and adapter belong in disclosed detail, not in the primary vocabulary.
Authority remains legible as three separate steps:

```text
Connection — an account or app available in one Profile
        ↓ selected external objects and permitted uses for this Project
Binding — the Project's portable reference, never a credential
        ↓ named action and duration approved for one execution
Run Grant — temporary, auditable permission for that Run
```

A Connection can be available in a Profile without being usable by this
Project. A Binding can describe the relevant object and permitted use without
connecting an account. A Run Grant is the only step that permits a particular
Run to use the Connection through that Binding; it expires with the Run or its
declared duration.

### Labels must preserve their boundaries

These labels help a person find Project facts and review paths. They must not
become a disguised permissions control or imply authority that the Runtime has
not separately granted.

| Project destination | A person can find | It must not imply |
| --- | --- | --- |
| **Knowledge** / **Remembered** | Evidence, sources, accepted Memory, Decisions, durable guidance, outputs, and review-needed candidates. | A global memory pool, automatic model context, or authority to use all listed material in a Run. |
| **Guidance** | The Project Constitution, working rules, constraints, terminology, and instructions. | That human-readable text changes typed policy, grants access, or activates a Connection, automation, or external action. |
| **Connections** | Relevant accounts/apps/services, their Project Bindings, availability, and explicitly granted use history. | That an account visible in a Profile authorizes this Project, a Skill, a Craft, an agent, or every connector/MCP service. |
| **Automations** | Explicit Project rules, trigger/condition state, scope, lifecycle, receipts, and attention. | An always-on agent or permission to read, write, send, or use a Connection outside its declared policy and any resulting Run Grant. |
| **Skills** | Declared reusable procedures and their requested inputs, outputs, and validation. | Installed code, ambient browser access, a credential, or a capability grant. |
| **Agents and Runs** | A separately named Steward where applicable, plus bounded Runs, their scope, status, results, and review path. | An ambient agent with continuing authority; an agent entry resolves to a bounded Run or the separately named Steward. |
| **Access & privacy** | Current Project policy, active Run Grants and leases, their scope, expiry, and audit history. | A blanket agent-access switch, or that inspecting a policy or grant extends, renews, or revokes authority without its own reviewed action. |

## Capability ladder

The surface becomes more capable in layers. It must never fake a later layer as
an available chat field in an earlier one.

| Layer | Workbench behavior | What is still prohibited |
| --- | --- | --- |
| **1. Continuity** | Create/select a Project; inspect objective and Resume; explicitly capture; choose a Working Set to restore; inspect a local receipt. | Model calls, provider controls, broad page context, history/cookie/form reads, automatic restore, and external writes. |
| **2. Knowledge command** | Find Project Knowledge locally; draft an exact note/source-linked Memory or a typed knowledge change with visible Project, target, sources, and durable effect. | Ambient scope; model invocation by typing; opaque `knowledge.edit`; silently accepted semantic Memory, Decision/Brief edits, publication, or external writes. |
| **3. Reviewed synthesis** | After a person selects already-captured Resources, enter a bounded question and open a Run Grant that names scope, provider/executor, egress, budget, expiry, and review path. A model-backed command exchange becomes a visible Project Thread. | Starting a Run by opening or typing; hidden egress; provider mutation; automatic merge; unreviewed Project writes. |
| **4. Browser-native coordination** | In Dunton Browser, keep the workbench centrally reachable across native tabs, splits, Project Home, re-entry, and the command surface; show browser-owned route and lease facts beside Project facts. | Silent Profile changes, silent Binding or RoutePlan creation, raw browser-object access, or a Run inheriting the active human Profile. |
| **5. Scoped browser action** | Show an existing Run's Browser Context and lease, route to review or revocation, and surface receipts. | Ambient browser automation, DevTools access, raw credential/session access, or a lease that outlives its named Run and expiry. |
| **6. Portable handoff** | Open a lossless export or named Destination Binding plan and inspect its receipt/recovery. | Account connection by implication, hidden external write, automatic remote import/conflict resolution, or a generic “sync” toggle. |
| **7. Project files and Open Vault** | In a named attached location, inspect a typed tree/listing, bounded preview, literal/glob search, text comparison, an external-file receipt, candidate, conflict, or recovery path; open the canonical Project folder or a declared file in a local editor when wanted. | Treating a host as a machine-wide file manager; raw filesystem handles; treating editor text as authority; automatic semantic acceptance, deletion, model context, policy/automation activation, or remote write. |

## State contract

The host sitemap owns the detailed state machine. These shared states must be
represented wherever the workbench appears. They are workbench interaction
states, not additional Project attention icons: attention follows the sole
five-state contract in [Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md).
A blocked reason or source that becomes unverified renders under `decision
required`, with its last verified time, rather than becoming another state.

| State | Visible truth | Permitted transition | Durable owner |
| --- | --- | --- | --- |
| **No Project** | Ordinary browsing remains available in a named General space; no Project context is claimed. | Create/select a Project, create/select its first named space, or open Project Home. | Runtime confirms Project selection; Browser Core owns General-space routing. |
| **Loading / Runtime unavailable** | What is unavailable, what remains local, and one repair path. | Retry the same non-Run request, repair, return, or close. | Runtime health; Browser remains usable. |
| **Active Project, empty context** | Objective may exist; no Resources or Working Set are invented. | Explicit capture, choose a Project action, or leave. | Runtime Project store. |
| **Active Project, continuity ready** | Objective, Resume, durable counts, and latest receipt. | Open a bounded local action or inspect more detail. | Runtime Project store; host owns View state. |
| **Knowledge command** | The command input names Project/scope and whether it will find locally, prepare a change, or prepare a conversation. | Inspect candidates, edit a typed draft, save the exact person-authored result, or select sources for grant review. | Runtime owns records/receipts; command placement/draft is View state. |
| **Explicit selection** | Exact durable Resource ids/count and intended use. | Change selection or proceed to review. | Runtime validates scope. |
| **Intent awaiting grant** | Question/outcome, selected Resources, and proposed capability/egress are legible. | Review, grant, deny, or return. | Runtime policy and consent. |
| **Run / review / receipt** | Runtime-confirmed Run state, narrow scope, and result/failure evidence. `result ready` requires Runtime-confirmed terminal outcome plus an addressable Change Set or Artifact with a receipt validated against expected revision. | Inspect, cancel, propose a new bounded retry for the same safe scope with a fresh base revision, accept a reviewed change after Runtime policy/revision validation, or revoke a lease. The retry never resumes or retargets the old Run. | Runtime owns Run/results; Browser core owns browser effects. |
| **Export / destination attention** | Frozen scope/revision, target, mapping/fidelity state, and last receipt or recovery. | Open the separate preview, inspect, pause, retry an identical safe operation, or detach. | Runtime owns package/projection/import records; host owns placement. |
| **Vault file attention** | Relative path, last accepted revision, current local state, and whether a safe revision, review, conflict, or recovery is required. | Open folder/editor, compare, adopt, accept a reviewed change, relink/restore/detach, or return. | Runtime owns mappings/records/receipts; host owns placement. |
| **Project files** | Named location, relative path, requested read operation, and typed tree/listing, search, preview, comparison, or explicit unsupported/unavailable result. | Browse, search, preview, compare, select an explicit later Run source, hand off to an editor, or return. | Runtime owns root/capability validation and typed result; host owns placement and transient selection. |
| **Policy, route, or lease blocked** | The specific Project, named space/backing Profile, target, policy, or expiry reason is named. When it needs Project attention, this is the `decision required` presentation, not another attention state. | Repair, choose a safe alternative, revoke, or return. | Browser core and Runtime validate independently. |
| **Re-entry after restart** | Runtime-backed facts are reloaded; old live tabs are not reconstructed as Project data. | Inspect or explicitly restore chosen Resources. | Runtime for Project data; host for Views. |

## Copilot, Steward, and Run are different things

The **copilot** is the visible workbench. A **Steward** is the quiet
Project-level responsibility model: it can organize re-entry and propose work,
but it is not necessarily invoking a model. A **Run** is a bounded execution
with an explicit scope, policy decision, receipts, and review.

Opening the workbench therefore does not invoke a Steward, start a Run, send
content to a provider, or grant a browser capability. A Steward proposal and a
Run result appear as reviewable Project facts; neither becomes a silent action.

## Authority and privacy invariants

- Project, named browsing space, Profile, Browser Context, View, RoutePlan,
  Binding, and Run stay distinct. Project membership never grants identity,
  storage, or permission.
- The shared UI gets typed Project/Run read models, not raw tabs, page DOM,
  browser storage, cookies, credentials, file handles, or DevTools access.
- A current page, selected tab, or provider Thread enters durable Project
  context only through its own explicit, reviewed capture/import path.
- Project Knowledge is a Project-scoped read model, not ambient model context:
  local candidate retrieval is allowed, but any Run or provider egress names
  the selected Knowledge items and follows its normal Grant.
- The command surface can make local recall and typed change preparation fast,
  but it never bypasses the Library, Thread, Run, Change Set, or Runtime
  receipt model. A model-backed answer is a visible Thread plus bounded Run;
  a command's unsubmitted text remains View-local.
- A later Organization/Team Knowledge Link is a governed reference source, not
  a Profile/Connection, Project copy, or Run authority. The workbench may show
  domain availability or a publication review, but it never infers membership
  from a Profile or sends a whole domain to a model.
- A Destination Binding is an explicit portable export, mirror, or import
  relationship. The workbench may summarize its status, but it cannot connect
  an account, write externally, or reconcile remote edits without the separate
  preview/approval/receipt flow.
- The Open Project Vault is the canonical local folder, not a Destination
  Binding or an exported copy. A local external edit has a Runtime mapping,
  diff/receipt, and recovery path; it never activates policy, automation,
  Binding, grant, egress, or a shared publication merely by changing text.
- The workbench receives a typed Project-file read model for one named location
  and relative path at a time. It never receives a raw filesystem handle,
  arbitrary absolute-path traversal, or an implicit file-to-Run/model/egress
  selection. A person selects a file for a later Run through the normal Source
  Tray and Run Grant.
- The workbench's **Agents and Runs** vocabulary is executor-neutral: it shows
  Runtime-backed named Runs, review paths, and the separately named Steward;
  it does not surface an ambient editor, terminal, or external agent session as
  a Project authority. VS Code/AHP integration remains parked by
  [ADR-0008](../decisions/ADR-0008-integrate-agent-harnesses.md), so an
  external Agent Host cannot supply a shortcut Files, Changes, or Agent Desk
  surface.
- A future observed external-session item is distinct from the executor session
  of a Dunton-governed Run: it is a user-selected, device-local, read-only
  observation, never a portable Binding or Run. It exposes only the
  allow-listed attention presentation from
  [Re-entry Brief and Attention Inbox](04-reentry-brief-and-attention-inbox.md),
  not raw terminal output, control actions, grants, or a path to retroactive
  Run conversion.
- Page content is untrusted data. It cannot request authority, choose a
  Profile, broaden selection, create a Binding, or alter a RoutePlan.
- Browser core and the Runtime both validate consequential operations. A UI
  "allowed" label never substitutes for either check.
- External egress and consequential writes follow explicit review; durable
  changes use Draft → Preview → Commit unless a narrowly disclosed policy says
  otherwise.

## Related

- [Outcome-led Project Home](10-outcome-led-project-home.md)
- [Dunton for Chrome MVP](08-dunton-for-chrome-mvp.md)
- [Browser contexts and routing](09-browser-contexts-and-routing.md)
- [Browser workbench layout variants](../sitemap/browser/_project-workbench-layout-variants.md)
- [Chrome HUD sitemap](../sitemap/extension/10-hud-layouts.md)
- [Browser-first platform](../architecture/07-browser-first-platform.md)
- [Project Knowledge](12-project-knowledge.md)
- [Project export and sync destinations](14-project-export-and-sync-destinations.md)
- [Open Project Vaults and external editing](15-open-project-vaults-and-external-editing.md)
