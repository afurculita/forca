---
page: 50-activity-history
section: panels
status: current-platform-contract
lifecycle: current
successor: ../architecture/03-local-runtime.md and ../architecture/05-permissions-security-and-egress.md
phase: 2 (durable local audit); Phase 3 for Run receipts
---

# 50 — Local Project Activity & Audit History

## Purpose

Activity is the inspectable, local record of consequential Dunton events. It
answers: **what happened, to which Project, under what authority, and what is
the durable result?** It is not browser history, analytics, a chat transcript,
or a provider log.

The Runtime appends authoritative receipts. Hosts may display pending UI state,
but they must not manufacture a success receipt. Entries are scoped to a local
Project unless the event is explicitly Runtime/pairing health.

## Entry anatomy

```text
14:35 · Sweep completed                       Run run_01H…
Project  Kitchen research · revision 42 → 43
Authority execution grant + local-model egress (expired)
Input     8 captured Resources · 1 excluded by capture guard
Result    cited draft produced · Change Set cs_01H… pending review
```

An entry contains: timestamp; event type; Project and stable ids; actor
(`person`, `Runtime`, or named executor); authority decision/grant reference;
safe input/result counts and identifiers; outcome; current/relevant revision;
and a diagnostic reference when a failure needs repair. It excludes credentials,
cookie/form data, hidden browser data, raw provider payloads, and model
chain-of-thought.

## Event coverage

| Event | Always record | Outcome states |
| --- | --- | --- |
| Project create/select/bind | Project id; window binding as device-local convenience. | `completed`, `replaced`, `cleared` |
| Capture request | Explicit initiator; selected count; safe URL/resource ids; guard decisions. | `completed`, `partial`, `rejected`, `failed` |
| Working Set restore | Requested Resource ids/count; browser-host result. | `completed`, `partial`, `cancelled`, `failed` |
| Runtime pairing/transport | Host identity/version and result, never secret material. | `paired`, `unpaired`, `incompatible`, `failed` |
| Policy decision | Capability, requested scope fingerprint, allow/deny reason code. | `allowed`, `denied` |
| Grant lifecycle | Grant type/scope summary, expiry, revocation cause. | `created`, `expired`, `revoked`, `consumed` |
| Egress attempt | Executor route, data-class/count summary, grant reference. | `allowed`, `blocked`, `failed` |
| Run lifecycle | Run id/type, executor chain, selected Resource ids/count, lifecycle transition. | `started`, `reconnected` (exact still-live Run only), `completed`, `cancelled`, `timed_out`, `invalid_result`, `failed` |
| Change Set review/write | Change Set id, base/target revision, user decision. | `proposed`, `confirmed`, `discarded`, `conflicted`, `committed`, `write_failed` |
| Later Open Project Vault/reconciliation | Project/base revision, bounded change count/classification, actor, and Change Set/receipt reference; never a raw local path, editor process, or file contents. | `opened`, `changes_detected`, `previewed`, `accepted`, `rejected`, `deferred`, `conflicted`, `protected`, `failed`, `closed` |
| Project Knowledge intake/review | Direct source/note/finding intent or Change Set id; safe source/count; actor/Run. | `captured`, `proposed`, `accepted`, `rejected`, `superseded`, `index_failed` |
| Later Knowledge Domain event | Domain/Link or publication id; source/target owner; safe count/version; curator/policy receipt reference. | `available`, `pinned`, `candidate`, `published`, `superseded`, `withdrawn`, `access_changed`, `blocked` |
| Later Destination Binding | Frozen Project/domain publication revision; target/adapter/mapping; safe item counts and disposition/redaction summary; external IDs/receipt reference, never credentials. | `previewed`, `approved`, `completed`, `partial`, `drift`, `conflict`, `paused`, `disconnected`, `retired` |
| Store repair/migration | Project id, from/to schema/revision, explicit decision. | `started`, `completed`, `rolled_back`, `failed` |
| Later observed-session attachment | Device-local adapter/source compatibility, opaque local association, safe source label, last-verified time, health/confidence, and local detach/repair fact; never output, command, path, credential, transcript, or Project/Run identifier derived from external text. | selected, paired, verified, stale, unavailable, detached, repaired |

## Views and states

- **Project timeline:** default list, newest first. Rows show time, operation,
  outcome, and the minimum authority/result fact needed to understand it.
- **Filtered view:** filter by Project, event family, outcome, date, Run, or
  receipt id. Filtering never changes or hides the canonical underlying log.
- **Entry detail:** expandable fact sheet with local links to the Resource,
  Run, Change Set, grant, or Project revision that still exists.
- **Empty Project:** “No consequential activity recorded yet.” Do not fake
  onboarding events.
- **Partial/failure:** shows completed subset, failure code, preserved state,
  and safe recovery route. Failure is an audit event, not discarded noise.
- **Unavailable/corrupt history:** show the exact readable boundary; do not
  claim a complete audit trail. Repair is a Runtime operation with its own
  receipt.
- **Retention/export:** future policy only. Before one exists, say that the
  history remains local with the Project; do not imply cloud sync.

## Invariants

- A future observed-session row is device-local attachment history, not a
  portable Binding, Run receipt, output import, or provider log. It must never
  show raw external text or make an external completion result ready. Session
  reuse, malformed data, endpoint loss, or failed verification stays visible as
  unverified source health and cannot silently retarget the association.
- Detach is a local Dunton event only: it never pauses, approves, sends to,
  kills, or deletes the external Herdr session.

- A grant/egress denial creates a receipt proving no privileged operation
  occurred; it never records the protected content that was withheld.
- `confirmed` means a person approved the exact Change Set; `committed` means
  the Runtime wrote it. These are distinct events.
- Provider output is attributable to a Run/executor chain, not to a person.
- A `completed` Run lifecycle event is not `result ready` by itself. That
  presentation requires Runtime-confirmed termination plus a validated,
  addressable Change Set or Artifact receipt for the expected revision and
  policy; an agent-reported completion remains an unverified claim.
- A later Vault `changes_detected` receipt is evidence of a bounded external
  edit, not evidence of a canonical Project write; accepted/rejected/conflict
  dispositions remain separate and attributable.
- A browser window binding is not durable identity and must never appear as a
  Project move or profile switch.
- Activity can link to data but must not duplicate sensitive contents merely to
  be “complete.”

## Relationship to other screens

[40](40-errors-resilience.md) owns active recovery, [41](41-global-status-family.md)
owns live ambient health, and [51](51-settings-health.md) owns tests and
repair. History is the receipt after an action or decision. The
specified-future Vault/reconciliation flow is [15](15-open-project-vault.md).
