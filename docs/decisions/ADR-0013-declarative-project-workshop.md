# ADR-0013: Workshop capabilities are declarative and Project-local

- **Status:** Accepted
- **Date:** 2026-08-14

## Context

Dunton should let people add useful functionality without an IDE, package
manager, or manual installation ceremony. The motivating reference is the
agentic-IDE pattern where a request becomes a UI surface, a tool, and
agent-facing knowledge.

Dunton is not an agentic IDE, however. It treats the Project as portable
canonical state, separates Profile/Project/View/Run, keeps authority in the
Runtime, and requires Draft → Preview → Commit for consequential actions.
The current Chrome MVP also has no Agent Gateway, consent broker, scheduler,
or safe dynamic-code runtime.

## Decision

The Workshop technical spike creates **declarative Project-local capabilities**, not arbitrary
JavaScript plugins, Chrome extensions, shell scripts, or packages.

- A user request becomes a non-executable Workshop draft.
- A bounded Author Run may propose a draft in the future, but it can never
  install or execute it itself.
- The Runtime validates an allow-listed capability catalog and shows its
  permissions before explicit installation.
- Dunton-owned native surfaces render the accepted definition. No generated
  HTML, CSS, JavaScript, or browser/native authority is executed.
- Installed definitions and their records are portable Project state. Imported
  definitions remain disabled until reviewed.
- Workshop is Project-scoped in v0. ADR-0014 defines the later Forgehouse
  distribution layer: reusable Crafts with direct Project use and conditional
  Profile adapter grants. The v0 implementation remains Project-local until
  that layer exists.

This ADR defines a safe technical boundary, not an early-product schedule.
Forgehouse and Crafts are intentionally deferred to a very late version, after
the Project model, capability broker, review/audit systems, and portable-format
evolution have matured.

The first recipe is a local Project tracker built on existing DPPS Tasks. It
can read, create, and update only its own Project Tasks; it has no egress,
automation, connection, credential, browser, or file capability.

## Consequences

### Positive

- The user receives a no-code install experience without accepting arbitrary
  executable content.
- The Project remains inspectable and portable.
- The same blueprint contract can later be produced by Codex, Claude, or any
  other supported Author Run.
- Disabling a module immediately stops its native mutation path without
  deleting the user's canonical data.

### Trade-offs

- The first slice supports a narrow catalog rather than arbitrary requests.
- The deterministic local recipe must never be marketed as agent-built.
- Custom collections, connectors, schedules, sharing, code escape hatches,
  rollback, and marketplace distribution remain future work.
- A normative generic Workshop package format requires a future DPPS version,
  schemas, migrations, and importer rules.

## Related

- [ADR-0003](ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004](ADR-0004-profile-project-view-run.md)
- [ADR-0006](ADR-0006-steward-and-isolated-workers.md)
- [ADR-0007](ADR-0007-native-runtime-and-capability-broker.md)
- [ADR-0008](ADR-0008-integrate-agent-harnesses.md)
- [ADR-0014](ADR-0014-forgehouse-crafts-and-profile-installs.md)
- [Forgehouse architecture](../architecture/08-workshop.md)
