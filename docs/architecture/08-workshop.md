---
surface: platform
---

# Workshop

## Purpose

Workshop lets a person add a small, Project-specific Dunton capability without
opening an IDE, creating a browser extension, or managing a package install.
It is a capability authoring and release path, not a general-purpose code
generator.

The experience is deliberately simple:

```text
Describe a need → review a proposed tool → add it to this Project → use it → change or disable it
```

A Workshop capability belongs to a **Project**, never to a browser Profile.
Its preview belongs to a View. A future model-assisted authoring session is a
bounded Run. Those objects remain separate.

## Architecture

```text
Workshop request
        ↓
Workshop Author
  local recipe now · bounded Author Run later
        ↓
strict declarative blueprint
        ↓
Runtime validation and capability summary
        ↓
draft in the portable Project
        ↓
explicit install
        ↓
native Dunton renderer + Project records + future agent projection
```

The Author produces data only. It does not write Project state directly and it
does not acquire authority. The local Runtime validates the proposal and is
the only component that may install it after the user approves.

### Author contract

The initial Runtime injects a `WorkshopAuthor` with one operation:

```ts
interface WorkshopAuthor {
  createDraft(input: {
    project: { projectId: string; name: string; objective: string };
    request: string;
  }): Promise<WorkshopDraft> | WorkshopDraft;
}
```

The current author is a deterministic, local tracker recipe. It must be
labelled as such in the UI; it is not presented as an agent. When the Agent
Gateway exists, an isolated Author Run may implement this contract. That Run
receives only the request, Project identity/objective, and the allowed block
catalog. Cloud egress remains separately approved.

### Blueprint boundary

The first accepted blueprint has a closed catalog:

- one native `task_tracker` surface in the Project side panel;
- canonical DPPS Task records with `title` and `status`;
- local task read/create/update capabilities;
- future-facing agent instructions;
- `deny` egress policy;
- no configured automation.

Blueprints may not include JavaScript, HTML, CSS, shell commands, arbitrary
URLs, credentials, database handles, browser permissions, or native-process
authority. The native renderer interprets typed blocks; it never executes a
user- or model-provided bundle.

## Portable state

The first slice uses established DPPS surfaces without changing the DPPS core
schema:

| State | Location | Reason |
| --- | --- | --- |
| Drafts and installed module metadata | `.dunton/project.json` → `extensions["x-dunton.workshop"]` | Compact Project-level declaration, versioned with the Project manifest. |
| Tracker instances | `.dunton/tasks.ndjson` | Canonical portable Tasks, not a private data silo. |
| Audit history | `.dunton/events.ndjson` | Makes proposal, install, enable/disable, and task changes attributable. |

The manifest contains only small module metadata. Growing records remain in
their canonical entity file. Future arbitrary collections require a dedicated
DPPS schema, migration, and validator support; they must not be smuggled into
the manifest extension object.

An installed module stores its immutable source draft, a module ID, an enabled
or disabled state, a version, its validated blueprint, and timestamps. Task
records identify their owning module under `task.extensions["x-dunton.workshop"]`.

## Lifecycle and review

```text
ready draft
  → installed / enabled
  → disabled
  → enabled again
```

The first slice emits these Project events:

- `workshop.draft_proposed`
- `workshop.module_installed`
- `workshop.module_enabled`
- `workshop.module_disabled`
- `workshop.task_created`
- `workshop.task_status_changed`

There is no implicit publish path. Installing is the explicit Project write;
disabling immediately hides the native tool and blocks its mutations while
retaining Tasks. Version rollback and uninstall/data disposal are later
lifecycle steps, after revision and conflict infrastructure exist.

## Runtime protocol

The Chrome surface has no Workshop authority of its own. It uses the existing
versioned Native Messaging bridge and the following narrow Runtime requests:

```text
workshop.drafts.create
workshop.list
workshop.modules.install
workshop.modules.set_state
workshop.tasks.list
workshop.tasks.create
workshop.tasks.set_status
```

All IDs, lengths, states, and task statuses are checked in the shared protocol
before the Runtime sees them. Workshop adds no Chrome permission, host
permission, browser automation capability, network access, credential access,
or model call.

## First build slice: local Project tracker

The first vertical slice is a safe native Project tracker:

1. In a bound Project, the user describes the tracker they need.
2. The local recipe creates a transparent tracker draft.
3. The user sees its side-panel surface, data shape, exact allowed access,
   and the absence of automation/egress.
4. The user selects **Add to this Project**.
5. The tracker appears in the same Project side panel.
6. The user adds tasks and marks them complete. Data survives a panel reload
   and Runtime restart because it is normal DPPS Task data.
7. The user can disable and later re-enable the tracker without destroying
   the Project records it created.

This establishes the durable product path—request, proposal, validation,
preview, explicit install, native surface, portable data, and lifecycle—while
being honest about the present platform: no agent gateway, capability broker,
scheduler, or arbitrary-code sandbox exists yet.

## Next increments

1. Implement the first bounded Author Run on top of the Phase 3 Agent Gateway
   and consent broker. It returns the same schema-validated blueprint and can
   never install itself.
2. Add a portable Skill projection for installed modules, so supported agent
   adapters receive their action semantics automatically.
3. Add versioned declarative forms/lists/summary blocks and a DPPS generic
   collection format with migrations.
4. Add preview fixtures, change sets, rollback, and explicit uninstall/data
   export choices.
5. Add connector actions and schedules only behind separate capability,
   egress, secret, and review policies.
