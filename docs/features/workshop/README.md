---
title: Dunton — Workshop tracker technical spike
type: charter
app: dunton
feature: workshop
delivery_status: completed
date: 2026-08-13
surface: platform
depends_on: []
owns_adr: [ADR-0013, ADR-0014]
requires_adr: []
tags: [charter, workshop, forgehouse, crafts, spike, declarative]
---

# Workshop tracker technical spike

Forgehouse is the long-horizon person-facing name for future Crafts. The
current source uses `Workshop` in its Runtime request names and DPPS extension
namespace. This is an internal technical spike—not an early product feature or
a commitment to expose Forgehouse authoring soon.

## Outcome

A person can add a safe, Project-local tracker through Dunton's side panel:

```text
request → review → add to this Project → add task → mark done → disable / enable
```

No IDE, extension packaging, command line, model invocation, cloud egress, or
new browser permission is involved.

## Long-horizon Forgehouse target model

A person makes one reusable **Craft** in Forgehouse, then adds it to one or
more Projects—like reusing the same browser extension while keeping the data
and approvals in each place independent. A Profile is requested only if the
Craft genuinely needs a browser identity, Connection, or Profile-local
setting. That adapter grant is separate for each relevant Profile and Project
use.

```text
Craft revision → explicit Project use → conditional Profile adapter grant → Project-local data
```

The Craft itself never receives all Profile or Project data merely because it
is reusable. Project records remain local, and cross-Profile/cross-Project data
access needs an explicit future portfolio-level design.

This target is documented in [the Forgehouse architecture](../../architecture/08-workshop.md)
and [ADR-0014](../../decisions/ADR-0014-forgehouse-crafts-and-profile-installs.md).

## Current technical boundary

The tracker below is the first direct Project-local build. It proves the
request → review → add to this Project → use lifecycle, but it does **not** yet
provide a Craft catalog, reusable Project use, Profile adapter grants, or
update rollout.

## In scope

- A local deterministic author that turns a request into one tracker draft.
- Strict declarative blueprint validation.
- Plain-language preview of native surface, data, access, and automation.
- Explicit installation into the bound Project.
- A native side-panel task tracker over portable DPPS Tasks.
- Enable/disable control that keeps created Tasks intact.
- Structured Runtime protocol validation and Project audit events.
- Unit coverage for compiler validation, persistence, protocol validation, and
  Runtime dispatch.

## Out of scope

- A provider/model call or an Author Run.
- Arbitrary code, generated UI bundles, packages, browser extensions, or
  plugins.
- Generic records/custom fields, external connectors, local roots, secrets,
  browser control, schedules, notifications, or marketplace sharing.
- Module edits, version history, rollback, uninstall, team policy, or import
  review UI.

## Acceptance criteria

- A fresh bound Project can draft and install one tracker.
- The preview names every capability and states that no egress or automation
  is enabled.
- The tracker can create and complete Task records stored in
  `.dunton/tasks.ndjson`.
- The Project manifest has only bounded metadata under
  `extensions["x-dunton.workshop"]`; it does not contain tracker records.
- Disabling blocks task writes and preserves existing records; enabling
  restores use.
- The extension requests no additional Chrome permissions.
- Malformed, executable, or egress-capable blueprints are rejected by the
  Runtime boundary.

## Long-horizon handoff to an Author Run

Only after the long-horizon Forgehouse prerequisites are mature, replace the
local recipe behind the `WorkshopAuthor` contract. The Author Run should
receive the user's request, Project name/objective, and the typed block
catalog; return a draft; and stop. The Runtime remains responsible for schema
validation, preview, user approval, Project use, and audit.
