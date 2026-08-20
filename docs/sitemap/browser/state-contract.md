---
surface: browser
status: proposed-contract
---

# Browser sitemap state contract

Every Dunton Browser window, chrome element, panel, prompt, Glance, and
recoverable error state uses this contract. It exists so the UI is an honest
view of browser-core and Runtime state rather than a set of independent
screens, and so the revised `BrowserHost` contract has a concrete list of
states it must be able to express.

This contract is **not a mechanical or visual superset** of the
[extension contract](../extension/state-contract.md): it adds identity and
routing concerns the extension cannot own, and it moves the decision point to
before navigation. It does carry every shipped **shared Project UI** workflow
forward with the same Runtime/Run semantics. Browser-native placement changes
how a flow is presented, never who owns its durable result or what consent it
requires.

## Required state fields

| Field | Semantics |
| --- | --- |
| observed session | No Browser field or page exists today. Only after RFC-0002 D5-B and a later charter may it describe one user-selected local Herdr source/session attached read-only to one Project. It remains a device-local observation, distinct from the Project-attention roll-up, a portable Binding, and a Dunton Run. |
| `availability` | Whether the privileged Project UI can reach a compatible Runtime. In this host the Runtime is embedded rather than paired, so `unpaired` is not a valid value; `unavailable`, `incompatible`, and `recovering` are. |
| `profile` | The backing Profile derived from the active Window's Context, shown in browser chrome by name **and** icon — never color alone. It is long-lived storage and identity, never a Project or independent `activeProfile` truth source. |
| `project` | `none`, `selected`, `missing`, or `archived`. For an active browser View, its Project association is derived from the Window Context; a Project surface cannot retarget that Window. The portable Project record is canonical and never holds browser credentials or storage. |
| `attention` | Derived Project-local attention for Project Home, the switcher, and workbench entry: exactly `quiet`, `monitoring`, `working`, `decision required`, or `result ready`. Its source fact, reason, last verified time, and evidence/receipt are explicit. The canonical meaning, provenance precedence, staleness rule, and evidence floor are owned by [product/04](../../product/04-reentry-brief-and-attention-inbox.md); `blocked` renders as a reason under `decision required`, never as a sixth state. |
| `project_surface` | `home`, `rail`, `workbench`, `command`, `knowledge`, `knowledge-domains`, `publication-review`, `export-destinations`, `vault`, `capture-confirmation`, `source-tray`, `run-review`, `activity`, or `settings`. Placement is View state; every Project operation still uses the Runtime and has no direct Profile/page handle. |
| `knowledge` | Project Knowledge Library state: query/filter, selected existing records, index availability, and counts for source/accepted/proposed/review items. It is a read model over Project records, never a global memory pool or hidden model context. |
| `knowledge_command` | `idle`, `local-search`, `needs-disambiguation`, `change-preview`, `review-required`, `awaiting-grant`, `thread-running`, `confirmed`, `conflict`, `failed`, or `unavailable`, with explicit Project, scope, candidate source IDs/revisions, intended durable effect, and recovery. Input and unsubmitted drafts are View-local; this field is never a generic knowledge-write authority. |
| `knowledge_domains` | Later shared-domain availability: primary Team if any, explicit read-only Knowledge Links, entitlement/recovery state, result owner/version/classification, pins, publication candidate/review state, and withdrawal/update notices. It is distinct from a Profile, browser route rule, and `provider_binding`. |
| `provider_binding` | `none`, `reference`, `projection`, `disconnected`, `error`, or `archived`, with provider, external Project reference, direction, capability summary, and last confirmed result. This is an explicit Project Binding; it is never a browser route rule, Profile identity, or credential. |
| `destination_binding` | `unconfigured`, `needs_connection`, `target_selected`, `preview_ready`, `approval_required`, `active`, `syncing`, `up_to_date`, `needs_review`, `conflict`, `partial`, `paused`, `disconnected`, `capability_changed`, `failed`, or `retired`, with adapter, target, source selector, mapping version, direction, scope, and last receipt. It is distinct from `provider_binding` and a DPPS `sync_peer`. |
| `projection` | Frozen source revision, destination plan, per-item `exact`/`transformed`/`reference_only`/`redacted`/`omitted` disposition, remote revision/baseline, and delivery/import receipt. It never contains raw credentials or silently changes Project records. |
| `project_vault` | Specified-future canonical Project-folder state: `unavailable`, `read_only`, `watching`, `scanning`, `change_detected`, `validating`, `applied`, `review_required`, `conflict`, `missing_on_disk`, `invalid_document`, `paused`, or `recovery_required`, with Project/base revision, explicit managed relative root, field ownership, safe counts, and receipt. Device-local watcher state is not Project content. This is not a `destination_binding`, `projection`, import, or DPPS `sync_peer`. |
| `project_files` | Shared Project-scoped file read model: one Project, named Vault Root/Code Environment attachment/read-only Root, relative path where selected, requested read capability, and typed tree/listing, literal/glob search, preview, comparison, or explicit unavailable/unsupported result. It carries no raw filesystem handle, absolute path, arbitrary traversal, implicit Run/model/egress selection, or VS Code/AHP host connection. |
| `conversation` | The selected Thread's `conversation` Resource identity, title, provenance, provider/adapter presentation mode, and continuation state (`unopened`, `open`, `reference-only`, `unavailable`, or `missing`). Messages, drafts, and model reasoning are omitted unless separately and explicitly imported. |
| `browser_context` | The concrete container a View runs in: `profile-backed`, `disposable`, or `restricted`. It includes `persistent`; only a persistent, Profile-backed Context can be a named human space. `projectId` remains a nullable association, never storage or identity. |
| `browsing_space` | Browser-chrome projection of one persistent, Profile-backed Context: named Project space or named General space, opaque local Context handle, backing-Profile label, and lifecycle (`usable`, `unavailable`, `retired`, or deleted). It is browser-local, not DPPS or implicit model context. Spaces organize Windows and inherit their Profile's state; they do not isolate it. |
| `window` | A Browser Window has one immutable `contextId` for its lifetime. `activeWindowId` is the sole active browser-location source; Context, backing Profile, and Project are derived from it. |
| `view` | A device-local tab, split/pane, or Glance presented by a Window. It has its parent Window's exact Context; a Window cannot mix spaces. Never canonical work state and never portable. |
| `persona` | Profile-owned Persona registry entries (name, icon, color, `persistent: true`) plus each web tab's `personaId \| null` session selector; `null` is the Default session, presented as **Default — {Profile name}**. A tab's Persona must belong to the Window's backing Profile; a Persona is a subordinate session selector isolating website sessions only, never a Context, space, or identity boundary. Gated on RFC-0009's host proofs. |
| `bangs` | Profile-local direct-search routes plus their transient resolution: the pinned core catalogue artefact version, the person's favourites, custom routes, and disabled routes, and — while resolving — the matched route, its source (core, favourite, or custom), the unaltered query for display, and the validated HTTPS destination URL, or `fallback-search` for unknown, malformed, or ambiguous input. Resolution happens **before** `route_plan` computation and its only output is that URL: never a Context, space, Profile, Project, View, Run, or capture, and never a reserved `!d:*` command namespace. The `!as` modifier contributes only to `BrowserSessionSelection`, after the destination space resolves. Routes are Browser-Core-local browser data — never DPPS fields, Runtime inputs, model context, or Steward/Worker context — and the query is not retained or sent anywhere before direct navigation. Gated on RFC-0006 (ADR-0026). |
| `route_plan` | Destination `contextId` + placement + rationale + tier (1–7). Every executable human plan has a non-null `contextId` that is a persistent named space or a declared ephemeral Context (Private/Guest, including a guest preview per RFC-0008); a Run plan has a non-null restricted/disposable Context and names its originating human space. Project/Profile are derived from the Context. A Stage 0 hazard refusal produces no executable plan; a Stage 1 advisory verdict and its signal evidence ride the plan. Resolver-selected, unchosen destinations explain themselves; deliberate exactly labelled targets are silent. A resolved human plan may also carry a subordinate `BrowserSessionSelection` — `personaId` plus its source — resolved after the destination space within its backing Profile (RFC-0009, gated). |
| `placement` | `normal`, `split`, `inline-glance`, `window-glance`, or `scratch`. |
| `route_rule` | `none`, `active`, `paused`, `unavailable`, or `retired`, with origin/path scope, opaque target `contextId`, placement, and provenance: `user-created` or `accepted-correction`. A Steward may propose a named-space choice; it can never create a rule. |
| `resource_or_set` | The selected Resource(s) or Working Set, count and safe summary only. A live tab is not durable data. |
| `resource_space_origin` | `none`, `available`, `suspended`, or `deleted`: Browser-Core-only opaque local `originSpaceId` retained only after a successful Resource receipt to offer an explicit **Open in capture space** action. It is never DPPS provenance, Runtime/model input, sync/export data, a rule, or an automatic route. |
| `operation` | `idle`, `resolving_route`, `requesting_permission`, `validating`, `pending_runtime`, `succeeded`, `rejected`, `failed`, or `canceled`. |
| `policy` | `allowed`, `ask`, `denied`, or `not-applicable`, with the specific capability, origin, and reason. |
| `authority` | Which validator cleared this step: `browser-core`, `runtime`, or `both`. ADR-0010 requires the two to validate independently, so a bare "allowed" is an incomplete state. |
| `lease` | `none`, `requested`, `active` with expiry, `revoked`, or `expired`, naming Project, originating named space, Run, capability scope, and restricted/disposable target. Profile is derived from the originating space, never a broad grant. |
| `durability` | `not-written`, `pending`, `confirmed`, or `recovery-required`. Only a Runtime receipt produces `confirmed`. |
| `recovery` | The precise next action: undo this route, open once elsewhere, edit or remove a saved rule, revoke a lease, repair the Runtime, or return to the source context. |
| `a11y` | Initial-focus target, keyboard sequence, shortcut/Escape semantics, live announcement, and focus-restoration target. |

## Browser Context, space, and Window invariants

- A **Project browsing space** is a persistent, Profile-backed Browser Context
  with a non-null `projectId`. A **General space** is the same kind of Context
  with `projectId: null`. Disposable, restricted, and off-the-record Contexts
  are never named human spaces, defaults, re-entry targets, or archive-restore
  targets. A human Window may instead be bound to a declared ephemeral
  Context — **Private** (`profile-backed`, `persistent: false`; one per
  backing Profile) or **Guest** (`disposable`; fresh per action,
  preview-session coalescing excepted) — which may carry `projectId` as an
  organizational association only and is destroyed, never restored
  (RFC-0007/RFC-0008).
- A space is 1:1 with Context and 1:N with Windows and Views. A Browser Window
  has exactly one `contextId` for its lifetime; each of its tabs, panes, splits,
  and Inline Glances has that same Context. Cross-space comparison therefore
  uses separate Windows. A cross-space action opens a fresh destination View;
  it never reparents a live renderer or changes a Window's identity beneath its
  tabs.
- A Profile is the isolation boundary. Spaces on one Profile share cookies,
  sessions, passwords/passkeys, history, extensions, permissions, downloads,
  cache, service workers, session restore, and policy. Browser chrome renders
  the backing Profile alongside every named-space label; no UI implies that
  spaces partition Profile state.
- A web tab may carry `personaId` for a Persona owned by the Window's
  backing Profile (RFC-0009, gated): an isolated site-session store inside
  the Profile, with everything else Profile-shared. Mixed-Persona tabs and
  splits are legal inside one Window; the Window's Context never changes,
  and a Persona change is always a fresh open — never a silent rebind of a
  live renderer. The Persona registry and stores are Browser-Core-local
  and are destroyed with their Profile.
- `activeWindowId` is authoritative. Browser Core derives active Context,
  Profile, and Project from it rather than storing independently mutable
  `activeProfile`, `activeProjectId`, or `activeContextId` state.
- On temporary Profile unavailability, Browser Core quiesces affected Windows,
  tabs, panes, and Glances before they can use cached authority, then preserves
  only recovery metadata for that exact Profile. On permanent deletion it
  destroys all Profile-derived local records named in the deletion preflight;
  it never re-points a Context, Window, route rule, archive, or local
  capture-space hint.

## Storage tiers

Four tiers, and a page must never move data up a tier as a side effect.

| Tier | Contents | Rule |
| --- | --- | --- |
| Portable Project (DPPS) | Objectives, Resources, Memory, artifacts, decisions, provenance, and later permitted opaque Knowledge Link references/pins | Written only through the Runtime after an explicit user action or a previously approved narrow policy. Contains no Profile directory/identity, Browser Context or space ID, Window ID, session, cookie, passkey, credential, fingerprint, proxy setting, live membership, or collaboration credential. |
| Future Runtime-local observed-session attachment | Only if RFC-0002's D5-B spike and a later charter authorize it: opaque local source/session reference, selected adapter compatibility, allow-listed status metadata, local association, and recovery data | Never DPPS, export, model context, Run Grant, browser route, or control state. A session can attach to one Project initially and requires explicit reattachment after relocation or import. |
| Runtime-local Project-file access and Vault reconciliation | Explicit attached-root/watch session, local editor reference, watcher cursor, OS file identity, lock/own-write fingerprint, bounded tree/search/preview/compare cache, and cached base/diff/reconciliation progress | The canonical Project folder and its file-owned content stay in the portable Project; this device-local derived state stays outside it. It carries no raw secrets or hidden model context. A clean known file-owned edit may become a Runtime content revision plus local receipt; semantic/protected/concurrent/move/delete cases retain their review or recovery route. |
| Browser-local policy and identity topology | Named-space/Context lifecycle, origin-to-space route rules, Glance Archive, `ResourceSpaceOrigin` sidecars, local route-decision records, reader preferences | Device-local Browser-Core state. It is never DPPS, Runtime/model context, export, sync, or browser storage. Temporary loss suspends exact local references; permanent Profile deletion destroys all related records. |
| View state | Tab/split/window geometry, open popovers, in-flight progress, command input/mode/local result cards/change draft, Thread scroll and unsent draft state | Presentation only; discarded freely, subject to the immutable Window-to-Context containment invariant. An unsent draft never becomes a portable conversation message by restoration alone. |

## Transition rule

```text
explicit user action OR incoming link / OS / protocol event
  → RoutePlan resolution (pre-navigation)
  → browser-core validation (identity, permissions, navigation security)
  → Runtime validation (Project policy)          ← independent, not delegated
  → navigation or operation
  → receipt or exact failure
  → stable next state
```

- Route resolution happens **before** navigation whenever Dunton Browser
  controls the navigation. Pop-ups, protocol links, and OS-open events use the
  same policy as a click.
- Every executable human RoutePlan names one persistent destination space by
  non-null `contextId`; Profile and Project are derived from it. A Run plan
  names its non-human Context and its originating named human space. Placement
  never substitutes for a destination Context.
- A local optimistic row may say **Saving**, never **Saved**.
- A future RFC-0002 observed-session attachment is not a RoutePlan, Browser
  Context, provider Binding, Run, or agent-control surface. It requires a
  person to select and explicitly pair/authenticate the local source and
  session; no ambient terminal discovery, automatic pairing, session launch,
  remote/SSH/tunnel observation, raw-output capture, or external control occurs.
  An unavailable, malformed, stale, or identifier-reused observation fails
  closed to decision required with an unverified-since time, never a confident
  monitoring, working, or result-ready presentation.
- An inferred route may never select another backing Profile. Only an explicit
  named-space selection, a bounded Run target, or a saved user-created
  origin-to-space rule may do so. A deliberately labelled exact target is
  silent; a resolver-selected, unchosen destination is announced with undo.
- An external navigation with no source Window resolves to the current or
  last-active Profile's named General space, never an inferred Project. If no
  usable General space exists, Browser Core asks. This deliberately less-
  magical first-week behavior is explained by the handoff surface, not hidden.
- A routing conflict is a conflict, not a tie-breaker: it prompts rather than
  silently picking a winner.
- Selecting a Project never creates a Profile, inherits an active Profile into
  an unbound Project, copies a session, or exposes cookies, credentials, or
  storage to another Project. Its first browser action asks for explicit space
  creation or explicit General-space browsing.
- A Window never changes Context after creation. Tabs, panes, splits, Inline
  Glances, extension-created surfaces, pop-ups, restore, and drag/drop either
  remain in the parent Window's Context or create a fresh Window/View in a
  separately resolved Context; they never create a mixed-space Window.
- Temporary Profile loss quiesces affected renderers and suspends exact local
  references. Permanent Profile deletion destroys affected Contexts/spaces,
  Windows/renderers, route rules, Glance archives, route-decision records, and
  `ResourceSpaceOrigin` sidecars; it never preserves a Profile-linked orphan or
  silently retargets one.
- Opening a Thread never imports its transcript, reads a provider session, or
  creates a provider Project Binding. A continuation that needs a provider
  page follows the same target-space RoutePlan as any other navigation.
- Opening or searching Project Knowledge never captures a page, accepts a
  generated Memory, sends data to a model, or changes a Profile/automation
  policy. Direct saves, selected Run context, and proposal acceptance retain
  their own Runtime receipts and review paths.
- Opening the command box or typing there never invokes a model, reads the
  active page/history/Profile, searches another Project, selects Knowledge for
  a Run, or creates a Thread. A local result is read-only; a direct exact save
  names its durable record and waits for a Runtime receipt; a semantic change
  enters Review; and an **Ask** handoff shows selected context and a Run Grant
  before a visible Thread/Run begins.
- Opening an Organization/Team Knowledge Domain never infers membership from a
  Profile, imports a shared library, changes a Project decision, or adds model
  context. A Knowledge Link permits only policy-checked discovery/read; exact
  version selection still goes through the Run Grant and egress path, while a
  Project-to-Team publication remains a separate review.
- Opening export/destination management never connects an account, transmits a
  Project, starts a recurring projection, imports a remote edit, or changes a
  shared-domain audience. Those operations require a specific scope/plan and
  Runtime approval/receipt; retry repeats the exact operation only.
- Opening a Project Vault is an explicit local Runtime/Desktop operation for
  one named canonical Project folder and explicitly attached managed root. It
  neither creates an export/destination/import/sync-peer relationship nor
  changes a Profile, Connection, Run, or RoutePlan. The Runtime contains,
  hashes, and classifies file events: a clean known file-owned edit may become
  a direct Runtime content revision and local receipt; semantic/protected,
  concurrent, move, or deletion cases retain Change Set, conflict, or recovery
  review.
- Native Project-file inspection and Run-created diff review do not connect an
  external editor or agent host. Under
  [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md), a VS
  Code/AHP adapter remains unavailable until its separate reopening gate is
  met; it cannot supply an alternate file, Changes, terminal, Agent Desk, Run,
  or browser-authority path.
- A non-Run retry repeats only the same bounded request. It never widens the
  target, the payload, the permission, or the egress. A Run retry is instead a
  new bounded proposal for the same safe scope, with policy rechecked and a
  fresh base revision where applicable; it never resumes or retargets the
  historic Run. Reconnecting the exact still-live Run is distinct and visibly
  labelled as such.
- A Resource's portable provenance never contains a Profile, Browser Context,
  space, or Window identifier. After a successful Runtime receipt, Browser
  Core may retain an opaque local `ResourceSpaceOrigin` only to offer an
  explicit **Open in capture space** action; it is not a route tier and is
  deleted with its origin Profile.
- Restart reloads Runtime-backed Project state and browser-local policy
  separately; neither reconstructs authority from cached UI.

## Shared state families

| Family | States and required behavior |
| --- | --- |
| Identity | Browser chrome renders the active Window's named space and backing Profile before any sign-in, permission prompt, credential use, or Run lease. Profiles isolate; spaces organize. An explicit, labelled named-space action is silent. A resolver-selected, unchosen destination names its space/Profile, rationale, and undo; it is not an ambient Profile switch. |
| Shared Project UI | Project Home, re-entry, explicit capture, Working Set restore, workbench, health/activity, and each later scoped Run/review flow have a native browser presentation once their shared feature gate is met. Equivalent extension and browser actions produce the same bounded Runtime request, receipt, and recovery state. |
| Capture | Opening a workbench reads no page body. Capture begins only from an explicit confirmation for the exact current View or selected Views, then passes browser-core target/permission checks and Runtime policy. A rejected request makes no Project write. A durable Resource never receives Profile/Context/space/Window provenance; Browser Core may retain a permitted opaque local reopening hint only after a receipt. |
| Project Knowledge | The Library is Project-scoped and derived from Resources, Memory, Decisions, Tasks, Artifacts, cited Run output, and Relationships. Direct keeps make their durable result explicit; local index/metadata/duplicate work may be automatic after a receipt, while generated semantic claims remain source-backed review proposals. Selected Knowledge enters a Run only through the visible context/Grant path. |
| Knowledge command | The Browser command route names Project and scope and separates **Find** (local cited retrieval), **Change** (typed preview/receipt or Change Set), and **Ask** (explicit selection → Grant/egress → visible Thread plus Run). It never becomes ambient context, a hidden transcript, a shared-domain write path, or a generic `knowledge.edit` capability. |
| Knowledge Domains | Later Organization/Team domains are governed reference sources, not ambient hierarchical memory. A Project can use a primary Team/default and explicit Knowledge Links only after entitlement validation; results always label owner, source, version, classification, and freshness. Publication creates a separate immutable Team/Organization version with review and receipt; withdrawal/revocation prevents future delivery without rewriting an already attributable Project pin or Run receipt. |
| Export and destinations | A portable package is the lossless exit path. A destination Binding uses a visible source selector, adapter/mapping, fidelity plan, egress review, baseline, and receipt. Notion and other ordinary service objects are projections; remote edits are drift or explicit import proposals, and remote deletion/move never changes canonical Project work. Only a declared DPPS-aware sync peer may offer bidirectional reconciliation. |
| Open Project Vault | A specified-future Vault is the explicitly opened canonical local Project folder, with a person-attached managed content root and device-local watcher state. Runtime may contain/hash/diff/classify events in that root: a clean known file-owned note or declared low-risk Markdown Artifact body can apply as a content revision plus local receipt; a new file becomes an adopt candidate; curated Artifact roles/provenance/status and semantic/protected, concurrent, move, or deletion cases use review/conflict/recovery. It is neither Export, Mirror, Import, nor a sync peer, and it never widens local-file, Profile, Run, model, or egress authority. |
| External agent hosts and observed sessions | VS Code/AHP is not a Browser state family or presentation surface. Its parked exploration may not add a client, connection, Agent Desk, live terminal/session, or alternate file/change/review path. RFC-0002 adds no Herdr page or adapter now: only a later charter after the capped D5-B spike may add a separate local read-only observation. Its first allow-list is status metadata only; external labels/reasons are source-attributed literal plain text, capped at 160/512 Unicode characters, and local typed actions are only Inspect or Open in Herdr when available. A reason names its concrete source condition and cannot repeat or near-mirror a Project roll-up. Neither path can bypass Project-file, Code Environment, Coding Run, grant, or review boundaries. |
| Run review | A future **Ask Dunton** composer names Project and selected Resources, then routes through source selection and a Run Grant before execution or egress. It is unavailable before the platform gate. A browser lease is a separate, revocable approval and is not implied by the Run Grant. |
| Health and activity | Runtime availability, policy/grant outcomes, receipts, Run recovery, and Project-scoped activity are native surfaces. They do not become browser history, third-party extension data, Profile storage, or a generic browser audit log. |
| Route | `resolving`, `resolved`, `conflict`, `asked`, `remembered`, `unavailable`, `retired`, and `undone`. A resolved human route names a target space and backing Profile. The prompt shows candidate spaces, backing Profiles, availability, rationale, and exactly what local origin-to-space rule would be remembered. It never reads or surfaces account/session state as routing evidence. Every rule is inspectable, pausable, editable, and removable. |
| Provider conversations | A provider Project is explicitly linked, imported as a new Dunton Project, or left unbound; a Thread is listed, opened, focused, closed, reopened, or shown as reference-only/unavailable. Closing a tab never changes the Thread. No state claims bidirectional sync unless a supported adapter has made its capabilities and conflict semantics explicit. |
| Provisional | A Glance resolves one Context before navigation. Inline Glance inherits its source View's exact Context; a Window Glance is a Window bound to the target Context. Promotion is same-space only; cross-space work opens a fresh View. Archive restoration uses its exact Context or asks, never silently re-homes. Nothing becomes a Resource because a Glance opened. |
| Lease | `requested` names Project, originating named space, Run, capability scope, restricted/disposable target, and duration. `active` is visible and revocable at any moment. Expiry and revocation are indistinguishable in their safety result. Cookies, Profile storage, raw credentials, and a DevTools endpoint are never in scope. |
| Isolation | Storage, permissions, extensions, downloads, history, cache, service workers, and session-restore state stay separated by Profile in every surface that displays them. Spaces on the same Profile share them; no surface aggregates them across Profiles. Within one Profile, a Persona separates website sessions and origin-bound site storage only (RFC-0009, gated); every surface showing Persona state names what stays Profile-shared. Profile-local bang routes are likewise visible only within their backing Profile; no surface aggregates or infers them across Profiles (ADR-0026, gated). |
| Accessibility | Semantic controls and visible labels; never status by color alone. Move focus into a newly opened surface, trap focus only for a modal identity or recovery decision, announce meaningful completion or failure once, support Escape and cancel consistently, and return focus to the invoking control. Respect zoom, narrow displays, and reduced motion. |

## Explicitly out of contract

No page may specify fingerprint spoofing, identity masking, CAPTCHA or
anti-bot bypass, account-ban avoidance, proxy rotation, automatic credential or
session migration between Profiles, hidden telemetry, or cloud synchronization
of browsing data ([product/09](../../product/09-browser-contexts-and-routing.md)).
