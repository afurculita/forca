# Workshop first build slice

## Outcome

A person can add a safe, Project-local tracker through Dunton's side panel:

```text
request → review → add to this Project → add task → mark done → disable / enable
```

No IDE, extension packaging, command line, model invocation, cloud egress, or
new browser permission is involved.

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

## Handoff to the first Author Run

Once Phase 3 provides a structured agent adapter and consent broker, replace
the local recipe behind the `WorkshopAuthor` contract. The Author Run should
receive the user's request, Project name/objective, and the typed block
catalog; return a draft; and stop. The Runtime remains responsible for schema
validation, preview, user approval, installation, and audit.
