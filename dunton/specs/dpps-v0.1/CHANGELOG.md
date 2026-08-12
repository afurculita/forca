# DPPS changelog

## 0.1.0-draft — 2026-08-13 — breaking Dunton migration

- Renamed the draft specification to the Dunton Portable Project Specification
  (DPPS).
- Renamed the draft package surface to `DUNTON.md`, `.dunton/`, and
  `.duntonproject`.
- Renamed URI schemes, schema identifiers, extension namespaces, examples, and
  reference tooling to the Dunton/DPPS namespace.
- This is a clean pre-release break: predecessor draft packages are not
  conforming DPPS v0.1 packages without migration.

## 0.1.0-draft — 2026-08-12

- Defined the Project package layout.
- Added Project, Root, Resource, Relationship, Memory, Decision, Task, Event, View, Run, Action, Changes, Binding, Automation, and Export Manifest schemas.
- Added a hybrid current-state plus append-only Event model.
- Added root aliases, relative file locators, capabilities, and cloud-egress policy.
- Added provider projections and agent-runtime bindings.
- Added minimal and software-product examples.
- Added validation and packaging reference tools.
