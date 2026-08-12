# DPPS v0.1 known limitations

- The schema is a prototype and has not been implemented by independent readers/writers.
- Collaboration and encrypted synchronization protocols are intentionally unspecified.
- Conflict representation is described but no dedicated conflict schema is included yet.
- Skill packaging is conventional rather than normatively specified.
- Transcript records are example JSONL but do not yet have a schema.
- Browser profile and identity bindings are generic and need a richer capability model.
- Web snapshot selectors, redistribution rights, and authenticated-content sensitivity need more precise conventions.
- Event compaction and Project revision hashing are not fully specified.
- Binary artifact versioning and visual diff conventions are not standardized.
- External-action schemas are embedded in `changes.json` and may deserve first-class records.
- Secret-reference URI schemes are illustrative and not an interoperability standard.
- Namespaced extension preservation has not been tested through migrations.
- The validator checks useful invariants but is not a secure importer.
- Provider bindings do not imply that an official API supports the requested direction.
- UUIDv7 is recommended but not enforced beyond valid UUID format.
- The `.duntonproject` packaging script is reference tooling, not production-grade encryption or signing.
