---
surface: extension
status: current-contract
---

# Extension sitemap state contract

Every Dunton for Chrome screen, panel, popover, overlay, and recoverable
error state uses this contract. It makes the UI an honest view of Project and
Runtime state rather than a collection of independent screens.

## Required state fields

| Field | Semantics |
| --- | --- |
| observed session | No extension value or screen exists today. Only after the RFC-0002 D5-B spike and a later charter may this be a device-local, read-only attachment of one user-selected local Herdr source/session to one Project. It is distinct from the Project-attention roll-up and a Run, never portable Project state or a Binding. |
| `availability` | Whether the extension can reach a compatible, paired Runtime; never inferred from a stale UI cache. |
| `project` | `none`, `selected`, `missing`, or `archived`; the portable Project record is canonical. |
| `attention` | Derived Project-local attention for Home, re-entry, and later Run review: exactly `quiet`, `monitoring`, `working`, `decision required`, or `result ready`. It names source fact, reason, last verified time, and evidence/receipt. The canonical vocabulary, staleness rule, provenance precedence, and evidence floor are owned by [product/04](../../product/04-reentry-brief-and-attention-inbox.md); `blocked` is a reason under `decision required`, not a sixth attention state. |
| `window_binding` | `unbound`, `bound`, or `stale`; it maps this device/window to a Project and is never portable Project identity. |
| `resource_or_set` | The selected Resource(s) or Working Set, with count and safe summary only; a browser tab is not durable data. |
| `knowledge` | Project Knowledge Library state: query/filter, selected existing records, index availability, and source/proposed/accepted/review counts. It is a Project read model, not live page context or a global memory pool. |
| `knowledge_intent` | Later shared command-style Project intent: `idle`, `local-search`, `change-preview`, `review-required`, `awaiting-grant`, `confirmed`, `conflict`, `failed`, or `unavailable`, with explicit Project, scope, candidate sources, intended durable effect, and recovery. It is not a Chrome omnibox, hidden chat transcript, or generic knowledge-write permission. |
| `knowledge_domains` | Later Organization/Team domain availability: explicit Knowledge Links, entitlement/recovery result, result owner/version/classification, pinned/captured state, and publication/withdrawal notices. It is never inferred from a Chrome Profile or account session. |
| `destination_binding` | Later external delivery state: `unconfigured`, `needs_connection`, `target_selected`, `preview_ready`, `approval_required`, `active`, `syncing`, `up_to_date`, `needs_review`, `conflict`, `partial`, `paused`, `disconnected`, `capability_changed`, `failed`, or `retired`, with target, adapter/mapping, allowed scope, and last Runtime receipt. It is not a Chrome account, provider Project Binding, or background extension sync. |
| `projection` | Frozen source revision, exact/transformed/reference-only/redacted/omitted plan, external target/revision, and receipt/recovery summary. It never contains credentials or directly mutates Project records from a remote edit. |
| `project_vault` | Specified-future canonical Project-folder state: `unavailable`, `read_only`, `watching`, `scanning`, `change_detected`, `validating`, `applied`, `review_required`, `conflict`, `missing_on_disk`, `invalid_document`, `paused`, or `recovery_required`, with Project/base revision, explicit managed relative root, declared field ownership, safe counts, and receipt. Device-local watcher state is not Project content. It is not a Chrome filesystem permission, destination, import, or DPPS sync peer. |
| `project_files` | Shared Project-scoped file read model: one Project, named Vault Root/Code Environment attachment/read-only Root, relative path where selected, requested read capability, and typed tree/listing, literal/glob search, preview, comparison, or explicit unavailable/unsupported result. It carries no raw filesystem handle, absolute path, arbitrary traversal, implicit Run/model/egress selection, or VS Code/AHP host connection. |
| `operation` | `idle`, `requesting_permission`, `validating`, `pending_runtime`, `succeeded`, `rejected`, `failed`, or `canceled`. |
| `policy` | `allowed`, `ask`, `denied`, or `not-applicable`, with the specific capability/origin/reason. Browser permission and Runtime policy are distinct checks. |
| `durability` | `not-written`, `pending`, `confirmed`, or `recovery-required`. Only a Runtime receipt produces `confirmed`. |
| `recovery` | The precise next action: retry safe request, reconnect/repair, choose another target, return to Project Home, or inspect local details. |
| `a11y` | Initial-focus target, keyboard sequence, shortcut/Escape semantics, live announcement, and focus-restoration target. |

Persist only durable Project records in the Runtime. Temporary overlay layout,
open popovers, and in-flight visual progress are presentation state; a
window binding is device-local. Never persist raw page text beyond the bounded
captured excerpt/content hash, credentials, cookies, form values, browser
history, or unreviewed external data.

A future Vault is the canonical local Project folder, with an explicitly
attached Project-managed root for watching. Editor selection, watcher cursor/
session, OS file identity, own-write fingerprint, and cached diff state are
Runtime-local and device-specific. Chrome receives only typed Project-file
results, status, direct file-revision receipts, and review/conflict previews;
it never gains a raw filesystem handle or a second Project store.

## Future observed external-session boundary

The D5-B spike is capped at five working days (40 person-hours) and creates no
product code, persistent adapter state, user-facing surface, or queue entry.
Until a later charter follows the spike and the existing policy, Run, receipt,
and recovery gates, an observed session is not a valid extension state or
screen.

That later attachment may receive only an opaque local source/session reference,
a user-visible label, adapter/source compatibility version, adapter-reported
status, a bounded attention reason, last-verified time, freshness/health,
confidence, and a safe external route. Labels are capped at 160 Unicode
characters and reasons at 512; both render as literal plain text without links
or Markdown and visibly name their adapter/source. The local typed item kind,
not external text, determines the only actions: Inspect, or Open in Herdr when
the selected attachment supplies that route. An attention reason names the
concrete source condition and cannot repeat or near-mirror a Project roll-up.

It may not automatically discover or pair with a source, start a session, or
observe a remote, SSH, or tunnel source; show raw output, commands, paths,
credentials, or arbitrary artifacts; control the external session; create a
Project working/result-ready claim; or become, resume, or be promoted into a
Dunton Run. After the gate, pairing/authentication is allowed only through an
explicit person-selected local source and session. Missing, malformed,
incompatible, unauthenticated, stale, or identifier-reused observations fail
closed to a source-labelled decision required item with an unverified-since
time; they never silently retarget. Detaching changes only Dunton's local
association.

## Shared state families

| Family | States and required behavior |
| --- | --- |
| Availability | `unpaired` routes to Desktop-guided repair; `pairing` shows a real local check; `healthy` names Runtime version; `unavailable` preserves existing Project data and offers retry/repair; `incompatible` explains required update. No page suggests installing a native host from the extension. |
| Data | `pending_runtime` is reversible and visibly pending; `confirmed` shows a receipt/result; `rejected` means no write; `failed` names whether recovery is safe; `recovery-required` exposes the durable item and next action. Closing a tab or UI never deletes a Resource. |
| Process | Begin only from an explicit user action. Disable duplicate submission while a request is pending, allow cancel only when the Runtime supports it, and restore a stable, truthful state after restart. Never background-retry, auto-capture, or silently promote a provisional result. Local indexing/metadata/duplicate candidates may follow a confirmed direct save; semantic Memory remains a visible proposal unless directly authored and accepted by the person. |
| Project Knowledge | Search/browse uses existing Project Resources, Memory, Decisions, Tasks, Artifacts, and cited outputs. Opening it reads no live page/history/Thread. A direct keep states whether it captures a Resource, saves a note, or creates a proposal; selected Knowledge enters a Run only via the Source Tray and Run Grant. |
| Knowledge intent | A later Project Home/side panel/HUD input uses the shared **Find / Change / Ask** contract: local cited lookup; typed preview with Runtime receipt or Change Set; or selected-context Run Grant. It cannot look like or control Chrome's omnibox/tab strip. A model-backed exchange uses the shared Thread/Run records; Chrome does not fake a native conversation tab. |
| Knowledge Domains | Later Organization/Team domains are controlled reference sources, not inherited model memory. A Project uses an explicit entitlement-checked Knowledge Link; shared results show owner/source/version/classification and may be pinned, explicitly captured, or selected as exact Run input. Team publication is a separate reviewed, receipt-bearing action, never background sharing. |
| Export and destinations | A portable DPPS package is the lossless exit path. The extension can start and display a Runtime-owned destination plan/receipt, but does not become a Notion client or cloud sync store. Scope, target, adapter/mapping, transformations/redactions/omissions, and egress are visible; remote edits enter a reviewed import/drift path and remote loss never changes local Project work. |
| Project files | Browse one named attached location at a time through typed Runtime tree/listing, literal/glob search, capped UTF-8 text or bounded raster preview, and simple text comparison. Unsupported files name the location/path/reason and offer only safe handoff/recovery. Viewing/searching/previewing/comparing creates no Project Knowledge, Run, model context, egress, agent grant, or default durable Event. |
| Open Project Vault | A specified-future Vault is the person-opened canonical local Project folder, with explicit Project-managed root scope and device-local Runtime watcher state. Automatic containment/hash/diff/classification is limited to that root: a clean known file-owned note or declared low-risk Markdown Artifact body may apply as a direct Runtime content revision plus local receipt; a new file is an adopt candidate; curated Artifact roles/provenance/status and semantic/protected, concurrent, move, or deletion cases retain Change Set/conflict/recovery review. It is not Export, Mirror, Import, a destination Binding, or a sync peer. |
| External agent hosts and observed sessions | VS Code/AHP is not an extension state family or presentation surface. Its parked exploration may not add a client, connection, Agent Desk, live terminal/session, or alternate file/change/review path. RFC-0002 also supplies no Herdr page or connection today: only a later charter after its bounded D5-B spike can add the separate read-only observed-session state above. Neither path can bypass Project-file, Code Environment, Coding Run, grant, or review boundaries. |
| Policy | Explain the minimum request and its purpose before asking. Browser `activeTab`/selected-tab permission is separate from Runtime target validation. Local read, Project write, execution, credentials, and cloud egress never inherit from one another. The Phase-1 loop has no Run, provider, credential, or egress grant. |
| Accessibility | Use semantic controls and visible labels; do not communicate status by color alone. Move focus into a newly opened surface, trap focus only for a modal permission/recovery decision, announce meaningful completion/failure once, support Escape/Close/cancel consistently, and return focus to the invoking control. Respect browser zoom, narrow viewports, reduced motion, and hostile-page CSS/CSP. |

## Transition rules

```text
explicit user action → browser permission (if needed) → Runtime validation
→ Runtime write/operation → receipt or exact failure → stable next state
```

- A local optimistic row may say **Saving**, never **Saved**.
- A future observed-session attachment remains outside the Run contract. It
  never inherits a Run Grant, starts a Run, accepts output, or treats an
  external label/reason as instruction or a generated action.
- A Runtime denial/rejection leaves the Project unchanged and names why.
- A non-Run retry repeats only the same bounded request after the person asks
  again; it never adds tabs, permissions, payload, or egress. A Run retry is a
  new bounded Run proposal for the same safe scope, with policy rechecked and a
  fresh base revision where one applies; it never resumes or retargets the
  historic Run. Reconnecting the exact still-live Run is distinct and visibly
  labelled as such.
- UI restart reloads the Runtime-backed Project and operation state; it does
  not reconstruct authority from a cached panel.
- Any state involving a future Run must add Run ID, selected Resources,
  time-bounded grant, executor, egress scope, audit receipt, and review state.
- Opening or typing in a later command-style input does not read the current
  page/history/account, create a Thread, invoke a model, or make a Project
  write. Local lookup is read-only; exact direct saves await a Runtime receipt;
  semantic changes enter review; an **Ask** handoff proceeds through Source
  Tray and Run Grant.
- An Organization/Team Knowledge Link does not create a Run, provider,
  credential, Profile switch, egress decision, or extension background sync.
  A withdrawal/access change stops future availability and names a recovery
  path; it does not silently rewrite an attributable local pin or Run receipt.
- Opening export/destination state does not connect an account, transmit data,
  start a schedule, import external content, resolve drift, or delete remotely.
  Each uses a named Runtime request with the exact existing plan/scope and a
  receipt or precise recovery state.
- Opening a Project Vault does not request broad Chrome filesystem access,
  capture page content, select a Profile, create a Connection/Binding/Grant,
  start a Run, or transmit data. The Runtime observes only an explicitly
  attached Project-managed root: clean known file-owned changes may apply as
  direct content revisions with receipts, while semantic/protected/concurrent/
  move/delete changes remain review, conflict, or recovery states.
- Browsing Project files uses the same typed Runtime boundary. It never grants
  access beyond the named location, stores a raw handle in extension state, or
  makes a file implicit Run/model/egress context.
- Native Project-file inspection does not connect an external editor or agent
  host. Under [ADR-0008](../../decisions/ADR-0008-integrate-agent-harnesses.md),
  a VS Code/AHP adapter remains unavailable until its separate reopening gate
  is met; it cannot supply an alternate file, Changes, terminal, Agent Desk,
  Run, or authority path.
