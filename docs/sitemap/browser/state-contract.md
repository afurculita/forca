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
| `availability` | Whether the privileged Project UI can reach a compatible Runtime. In this host the Runtime is embedded rather than paired, so `unpaired` is not a valid value; `unavailable`, `incompatible`, and `recovering` are. |
| `profile` | The active browser identity, always shown by name **and** icon — never by color alone. A Profile is long-lived storage and identity; it is never a Project. |
| `project` | `none`, `selected`, `missing`, or `archived`. The portable Project record is canonical and never holds browser credentials or storage. |
| `project_surface` | `home`, `rail`, `workbench`, `command`, `knowledge`, `knowledge-domains`, `publication-review`, `export-destinations`, `vault`, `capture-confirmation`, `source-tray`, `run-review`, `activity`, or `settings`. Placement is View state; every Project operation still uses the Runtime and has no direct Profile/page handle. |
| `knowledge` | Project Knowledge Library state: query/filter, selected existing records, index availability, and counts for source/accepted/proposed/review items. It is a read model over Project records, never a global memory pool or hidden model context. |
| `knowledge_command` | `idle`, `local-search`, `needs-disambiguation`, `change-preview`, `review-required`, `awaiting-grant`, `thread-running`, `confirmed`, `conflict`, `failed`, or `unavailable`, with explicit Project, scope, candidate source IDs/revisions, intended durable effect, and recovery. Input and unsubmitted drafts are View-local; this field is never a generic knowledge-write authority. |
| `knowledge_domains` | Later shared-domain availability: primary Team if any, explicit read-only Knowledge Links, entitlement/recovery state, result owner/version/classification, pins, publication candidate/review state, and withdrawal/update notices. It is distinct from `profile`, `binding`, and `provider_binding`. |
| `provider_binding` | `none`, `reference`, `projection`, `disconnected`, `error`, or `archived`, with provider, external Project reference, direction, capability summary, and last confirmed result. This is an explicit Project Binding; it is never a Profile Binding or credential. |
| `destination_binding` | `unconfigured`, `needs_connection`, `target_selected`, `preview_ready`, `approval_required`, `active`, `syncing`, `up_to_date`, `needs_review`, `conflict`, `partial`, `paused`, `disconnected`, `capability_changed`, `failed`, or `retired`, with adapter, target, source selector, mapping version, direction, scope, and last receipt. It is distinct from `provider_binding` and a DPPS `sync_peer`. |
| `projection` | Frozen source revision, destination plan, per-item `exact`/`transformed`/`reference_only`/`redacted`/`omitted` disposition, remote revision/baseline, and delivery/import receipt. It never contains raw credentials or silently changes Project records. |
| `project_vault` | Specified-future canonical Project-folder state: `unavailable`, `read_only`, `watching`, `scanning`, `change_detected`, `validating`, `applied`, `review_required`, `conflict`, `missing_on_disk`, `invalid_document`, `paused`, or `recovery_required`, with Project/base revision, explicit managed relative root, field ownership, safe counts, and receipt. Device-local watcher state is not Project content. This is not a `destination_binding`, `projection`, import, or DPPS `sync_peer`. |
| `conversation` | The selected Thread's `conversation` Resource identity, title, provenance, provider/adapter presentation mode, and continuation state (`unopened`, `open`, `reference-only`, `unavailable`, or `missing`). Messages, drafts, and model reasoning are omitted unless separately and explicitly imported. |
| `browser_context` | The concrete container this View runs in: `profile-backed` (a person), `disposable`, or `restricted` (a Run). `BrowserContextKind` uses this shape; `projectId` is a separate nullable association, never storage or identity. |
| `view` | The device-local window, split, tab-instance collection, or Glance presenting the context. Never canonical work state and never portable. |
| `route_plan` | Project + Profile Binding + Browser Context + placement + rationale, plus the resolution tier (1–7) that produced it. Every non-default route shows its rationale. |
| `placement` | `normal`, `split`, `inline-glance`, `window-glance`, or `scratch`. |
| `binding` | `none`, `default`, or `origin-specific`, with provenance: `user-created` or `accepted-correction`. A Steward may propose a binding; it can never create one. |
| `resource_or_set` | The selected Resource(s) or Working Set, count and safe summary only. A live tab is not durable data. |
| `operation` | `idle`, `resolving_route`, `requesting_permission`, `validating`, `pending_runtime`, `succeeded`, `rejected`, `failed`, or `canceled`. |
| `policy` | `allowed`, `ask`, `denied`, or `not-applicable`, with the specific capability, origin, and reason. |
| `authority` | Which validator cleared this step: `browser-core`, `runtime`, or `both`. ADR-0010 requires the two to validate independently, so a bare "allowed" is an incomplete state. |
| `lease` | `none`, `requested`, `active` with expiry, `revoked`, or `expired`, naming Project, Profile, Run, capability scope, and target. |
| `durability` | `not-written`, `pending`, `confirmed`, or `recovery-required`. Only a Runtime receipt produces `confirmed`. |
| `recovery` | The precise next action: undo this route, open once elsewhere, edit or remove a saved rule, revoke a lease, repair the Runtime, or return to the source context. |
| `a11y` | Initial-focus target, keyboard sequence, shortcut/Escape semantics, live announcement, and focus-restoration target. |

## Storage tiers

Four tiers, and a page must never move data up a tier as a side effect.

| Tier | Contents | Rule |
| --- | --- | --- |
| Portable Project (DPPS) | Objectives, Resources, Memory, artifacts, decisions, provenance, and later permitted opaque Knowledge Link references/pins | Written only through the Runtime after an explicit user action or a previously approved narrow policy. Contains no profile directory, session, cookie, passkey, credential, fingerprint, proxy setting, live membership, or collaboration credential. |
| Runtime-local Vault watch/reconciliation | Explicit attached-root/watch session, local editor reference, watcher cursor, OS file identity, lock/own-write fingerprint, and cached base/diff/reconciliation progress | The canonical Project folder and its file-owned content stay in the portable Project; this device-local derived state stays outside it. It carries no raw secrets or hidden model context. A clean known file-owned edit may become a Runtime content revision plus local receipt; semantic/protected/concurrent/move/delete cases retain their review or recovery route. |
| Browser-local policy | Profile Bindings, saved route rules, Glance Archive, reader preferences | Device-local. Portable later only as relinkable opaque references, never as browser storage. |
| View state | Tab/split/window geometry, open popovers, in-flight progress, command input/mode/local result cards/change draft, Thread scroll and unsent draft state | Presentation only; discarded freely. An unsent draft never becomes a portable conversation message by restoration alone. |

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
- A local optimistic row may say **Saving**, never **Saved**.
- An inferred route may never change Profile. Only an explicit user selection,
  a Run target, or a saved user-created binding may cross Profiles, and the
  crossing is announced with an immediate undo.
- A routing conflict is a conflict, not a tie-breaker: it prompts rather than
  silently picking a winner.
- Selecting a Project never creates a Profile, copies a session, or exposes
  cookies, credentials, or storage to another Project.
- Opening a Thread never imports its transcript, reads a provider session, or
  creates a provider Project Binding. A continuation that needs a provider
  page follows the same Profile-aware RoutePlan as any other navigation.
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
- A retry repeats only the same bounded request. It never widens the target,
  the payload, the permission, or the egress.
- Restart reloads Runtime-backed Project state and browser-local policy
  separately; neither reconstructs authority from cached UI.

## Shared state families

| Family | States and required behavior |
| --- | --- |
| Identity | Active Project and Profile are legible in browser chrome before any sign-in, permission prompt, credential use, or Run lease. A Profile change is named with old and new destination, has an activity entry, and has an undo for the current navigation. |
| Shared Project UI | Project Home, re-entry, explicit capture, Working Set restore, workbench, health/activity, and each later scoped Run/review flow have a native browser presentation once their shared feature gate is met. Equivalent extension and browser actions produce the same bounded Runtime request, receipt, and recovery state. |
| Capture | Opening a workbench reads no page body. Capture begins only from an explicit confirmation for the exact current View or selected Views, then passes browser-core target/permission checks and Runtime policy. A rejected request makes no Project write. |
| Project Knowledge | The Library is Project-scoped and derived from Resources, Memory, Decisions, Tasks, Artifacts, cited Run output, and Relationships. Direct keeps make their durable result explicit; local index/metadata/duplicate work may be automatic after a receipt, while generated semantic claims remain source-backed review proposals. Selected Knowledge enters a Run only through the visible context/Grant path. |
| Knowledge command | The Browser command route names Project and scope and separates **Find** (local cited retrieval), **Change** (typed preview/receipt or Change Set), and **Ask** (explicit selection → Grant/egress → visible Thread plus Run). It never becomes ambient context, a hidden transcript, a shared-domain write path, or a generic `knowledge.edit` capability. |
| Knowledge Domains | Later Organization/Team domains are governed reference sources, not ambient hierarchical memory. A Project can use a primary Team/default and explicit Knowledge Links only after entitlement validation; results always label owner, source, version, classification, and freshness. Publication creates a separate immutable Team/Organization version with review and receipt; withdrawal/revocation prevents future delivery without rewriting an already attributable Project pin or Run receipt. |
| Export and destinations | A portable package is the lossless exit path. A destination Binding uses a visible source selector, adapter/mapping, fidelity plan, egress review, baseline, and receipt. Notion and other ordinary service objects are projections; remote edits are drift or explicit import proposals, and remote deletion/move never changes canonical Project work. Only a declared DPPS-aware sync peer may offer bidirectional reconciliation. |
| Open Project Vault | A specified-future Vault is the explicitly opened canonical local Project folder, with a person-attached managed content root and device-local watcher state. Runtime may contain/hash/diff/classify events in that root: a clean known file-owned note or declared low-risk Markdown Artifact body can apply as a content revision plus local receipt; a new file becomes an adopt candidate; curated Artifact roles/provenance/status and semantic/protected, concurrent, move, or deletion cases use review/conflict/recovery. It is neither Export, Mirror, Import, nor a sync peer, and it never widens local-file, Profile, Run, model, or egress authority. |
| Run review | A future **Ask Dunton** composer names Project and selected Resources, then routes through source selection and a Run Grant before execution or egress. It is unavailable before the platform gate. A browser lease is a separate, revocable approval and is not implied by the Run Grant. |
| Health and activity | Runtime availability, policy/grant outcomes, receipts, Run recovery, and Project-scoped activity are native surfaces. They do not become browser history, third-party extension data, Profile storage, or a generic browser audit log. |
| Route | `resolving`, `resolved` with a visible rationale, `conflict`, `asked`, `remembered`, and `undone`. The prompt shows the target Project and Profile, whether that Profile already has a session for the origin, and exactly what would be remembered. Every saved rule is inspectable, pausable, editable, and removable. |
| Provider conversations | A provider Project is explicitly linked, imported as a new Dunton Project, or left unbound; a Thread is listed, opened, focused, closed, reopened, or shown as reference-only/unavailable. Closing a tab never changes the Thread. No state claims bidirectional sync unless a supported adapter has made its capabilities and conflict semantics explicit. |
| Provisional | A Glance is created, foregrounded, promoted, closed, or — for Window Glance only — archived and restored. Closing an untouched Glance returns to the source immediately; closing an interactive one preserves state or asks first. Nothing becomes a Resource because a Glance opened. |
| Lease | `requested` names Project, Profile, Run, capability scope, target, and duration. `active` is visible and revocable at any moment. Expiry and revocation are indistinguishable in their safety result. Cookies, profile storage, raw credentials, and a DevTools endpoint are never in scope. |
| Isolation | Storage, permissions, extensions, downloads, history, cache, service workers, and session-restore state stay separated by Profile in every surface that displays them. |
| Accessibility | Semantic controls and visible labels; never status by color alone. Move focus into a newly opened surface, trap focus only for a modal identity or recovery decision, announce meaningful completion or failure once, support Escape and cancel consistently, and return focus to the invoking control. Respect zoom, narrow displays, and reduced motion. |

## Explicitly out of contract

No page may specify fingerprint spoofing, identity masking, CAPTCHA or
anti-bot bypass, account-ban avoidance, proxy rotation, automatic credential or
session migration between Profiles, hidden telemetry, or cloud synchronization
of browsing data ([product/09](../../product/09-browser-contexts-and-routing.md)).
