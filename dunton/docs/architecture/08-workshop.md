---
surface: platform
---

# Forgehouse

## Delivery position

Forgehouse and cataloged Crafts are a **very late** platform capability. They
come only after Dunton has proven its Project model, isolated Runs, capability
broker, review/audit system, portable format evolution, and core
Project-composition flows. They are not an early product dependency and should
not displace the simpler Project, Artifact, Connection, and Skill work.

The current Project-local tracker with `workshop.*` internals is an internal
technical spike that tests a safe declarative boundary. It is not the
Forgehouse product, a commitment to expose authoring soon, or a substitute for
those prerequisites.

## Purpose

Forgehouse is the internal name for the path that lets a person make a useful Dunton capability without opening an
IDE, creating a browser extension, or managing a package install. A Craft is
Dunton's extension-like, reusable capability: it is made once and added to
selected Projects. If it genuinely needs a browser identity, connected account,
or Profile-local setting, that adapter is separately approved for the relevant
Profile. Forgehouse is a capability authoring and release path, not a
general-purpose code generator.

The experience is deliberately simple:

```text
Make → review a Craft → add it to Projects → use it → change or disable it
```

The browser-extension analogy applies to **reuse**, not authority. A Craft has
no access to a Project, Profile, or Connection merely because it exists or is
added. Project use and any Profile adapter grant are separately visible,
attributable, and revocable. Its preview belongs to a View. A future
model-assisted authoring session is a bounded Run. Those objects remain
separate.

### Product vocabulary

- **Forgehouse** is the internal name for making and distributing Crafts. It
  is not an on-screen word for now.
- A **Commission** is an optional plain-language request for a new or changed
  Craft; everyday UI says **Make**, for example "Make a tracker", inside the
  Project. It opens a focused making view on request, never on the resting
  screen, and is offered after a useful Run.
- A **Craft** is the versioned, declarative, reusable capability that results.
- A **Craft revision** is the immutable definition that a person reviews.
- A **Project use** adds a Craft revision to one Project and gives it only that
  Project's approved scope.
- A **Profile adapter grant** is required only when a Craft uses a browser
  identity, Connection, or Profile-local setting. It is not a generic
  distribution namespace.

A Craft holds and shows; Runs do the work. Page data reaches a Craft only
through a Run, with its Connections and the sensitive-site guards of
[ADR-0036](../decisions/ADR-0036-signed-in-site-connections-sensitive-guards-and-skill-making.md).
Make starts with Crafts; a design canvas, slides and documents may join it
later (founder, 2026-11-04). Claude's "Design in codebase" maps to Code
Environments, Coding Runs and Development Sessions. The noun **Craft** appears
only where a noun is needed (Library "Made" filter, review card).

The UI should primarily use the Craft's real name (for example, *Source
Library* or *Decision Ledger*), rather than force people to learn an abstract
technical noun.

## Architecture

```text
Commission or Make
        ↓
Forgehouse Author
  local recipe now · bounded Author Run later
        ↓
strict declarative Craft draft
        ↓
Runtime validation and capability summary
        ↓
reviewed Craft revision in the Forgehouse catalog
        ↓
explicit use in selected Projects
        ↓
conditional Profile adapter grant when identity or a Connection is needed
        ↓
native Dunton renderer + Project-local records + future agent projection
```

The Author produces data only. It does not write Profile or Project state
directly and it does not acquire authority. The local Runtime validates the
proposal and is the only component that may add a Craft to a Project or grant
an adapter after the person approves.

One Craft revision may be used in several Projects. When it needs a
Profile-bound adapter, each adapter grant has its own Profile, configuration,
version pin, and capability approvals. Its data remains local to the Project.
A Craft must never silently aggregate data, credentials, cookies, or
permissions across Profiles or Projects.

### Author contract

The initial Runtime injects a `WorkshopAuthor` with one operation. It is the
first implementation of the Forgehouse Author port; the internal name can
migrate when the Runtime protocol does:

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
receives only the Commission, relevant Profile/Project identity and objective,
and the allowed block catalog. Cloud egress remains separately approved.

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

## Craft scope, state, and portability

The target model separates a reusable Craft from each Project use and any
conditional Profile adapter:

| State | Scope | Rule |
| --- | --- | --- |
| Craft revision | Forgehouse catalog | Versioned, declarative distribution artifact; contains no secrets, cookies, or Project records. |
| Project use | One Project | Selects a Craft revision and records only that Project's approved configuration and local data. |
| Profile adapter grant | One Profile and one Project use | Holds Profile-local configuration and explicit grants only if the Craft needs an identity, Connection, or Profile-local setting. A second Profile receives a separate grant. |
| Project records | One Project | Remain canonical DPPS entities such as Tasks, Resources, Memories, and Artifacts. They never become shared Craft state. |

Adding a Craft to several Projects is intentionally like reusing the same
browser extension while keeping each installation's data and approvals
independent. A Profile adapter is only the place where an identity-bound
capability is mediated; it must never become a shortcut to every Project in
that Profile. A later portfolio-level capability that intentionally combines
Projects requires its own explicit scope, policy, and review model; it is not
implied by a Craft used in several places.

### Current first-slice storage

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
This is a direct, Project-local build and not yet the multi-Profile Craft
catalog described above. The `workshop` namespace is retained for compatibility
until a deliberate storage/protocol migration is designed.

## Lifecycle and review

```text
Commission
  → Craft draft
  → reviewed Craft revision
  → added to zero or more Projects
  → conditional Profile adapter grant where required
  → disabled, updated, or removed per Project use or adapter grant
```

Craft updates are released as new revisions. Dunton proposes an update for each
affected Project use and Profile adapter grant; it does not silently roll out
changed capabilities or broaden scope.

The first Project-local slice emits these Project events:

- `workshop.draft_proposed`
- `workshop.module_installed`
- `workshop.module_enabled`
- `workshop.module_disabled`
- `workshop.task_created`
- `workshop.task_status_changed`

There is no implicit publish path. In the current slice, installing is the
explicit Project write; disabling immediately hides the native tool and blocks
its mutations while retaining Tasks. Craft revision rollout, rollback,
Profile-adapter revocation, and data-disposal rules are later lifecycle steps,
after catalog and conflict infrastructure exist.

## Skills, Connections, and Project composition

A Craft may expose one or more declarative **Skills**, but the terms are not
interchangeable: a Skill is a bounded procedure; a Craft is the reusable
capability that may include a native surface or durable data model. A Craft can
request a Connection through the Profile → Project Binding → Run Grant chain;
it cannot own a Connection or grant itself access. See [context and capability
layers](10-context-and-capability-layers.md).

A Craft may consume a pre-approved Project Share as selected Project context,
just as a Run may. It can never create a Share, traverse to another Project,
or turn a relationship between Projects into its own authority. See [Project
composition](09-project-composition.md).

## Runtime protocol

The Chrome surface has no Forgehouse authority of its own. The current slice
uses the existing versioned Native Messaging bridge and these temporary
`workshop.*` Runtime requests:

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
before the Runtime sees them. Forgehouse adds no Chrome permission, host
permission, browser automation capability, network access, credential access,
or model call. Profile-adapter and Craft-catalog protocol operations are not
implemented yet.

## Current technical spike: local Project tracker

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

This tests a narrow declarative boundary—proposal, validation, preview,
explicit Project add, native surface, portable data, and lifecycle—while being
honest about the present platform: no Forgehouse catalog, Profile adapter
grants, agent gateway, capability broker, scheduler, or arbitrary-code sandbox
exists yet. It is not a sequencing commitment for the product.

## Long-horizon prerequisites and increments

Only after the prerequisite platform layers are mature:

1. Define the versioned Forgehouse catalog and direct Project-use record.
   Add Profile adapter grants only for Crafts that require identity,
   Connections, or Profile-local settings; preserve independent grants and
   state for every adapter.
2. Implement the first bounded Author Run on top of the Phase 3 Agent Gateway
   and consent broker. It returns the same schema-validated Craft draft and
   can never install or enable itself.
3. Add Project use, portable Skill projection, and per-use revision rollout so
   supported agent adapters receive approved action semantics.
4. Add versioned declarative forms/lists/summary blocks and a DPPS generic
   collection format with migrations.
5. Add preview fixtures, change sets, rollback, and explicit uninstall/data
   export choices.
6. Add connector actions and schedules only behind separate capability,
   egress, secret, and review policies.
