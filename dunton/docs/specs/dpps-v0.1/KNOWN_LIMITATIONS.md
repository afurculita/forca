# DPPS v0.1 known limitations

- The schema is a prototype and has not been implemented by independent readers/writers.
- The ordinary Project folder is inspectable, but v0.1 has no normative Open
  Vault profile: no portable per-document/frontmatter mapping, file/record
  registry, field ownership, external-change receipts, watcher/reconciliation,
  rename/delete recovery, or Obsidian-compatible round-trip conformance.
- Collaboration and encrypted synchronization protocols are intentionally unspecified; this includes Organization/Team Knowledge Domains, membership/ACLs, Knowledge Links, publication versions, revocation, and cross-domain context references.
- Conflict representation is described but no dedicated conflict schema is included yet.
- Skill packaging is conventional rather than normatively specified.
- Transcript records are example JSONL but do not yet have a schema.
- Browser-local named spaces, origin-to-space rules, Window bindings, and
  Profile/identity handling are deliberately outside DPPS v0.1. They need a
  richer BrowserHost capability model but must not become portable Project
  fields.
- Web snapshot selectors, redistribution rights, and authenticated-content sensitivity need more precise conventions.
- Event compaction and Project revision hashing are not fully specified.
- Binary artifact versioning and visual diff conventions are not standardized.
- External-action schemas are embedded in `changes.json` and may deserve first-class records.
- Secret-reference URI schemes are illustrative and not an interoperability standard.
- Namespaced extension preservation has not been tested through migrations.
- The validator checks useful invariants but is not a secure importer.
- Provider bindings do not imply that an official API supports the requested direction.
- Destination Projection records, mapping profiles, per-item fidelity reports,
  remote cursors/revisions, delivery receipts, adapter capability contracts,
  and drift/conflict rules are intentionally unspecified. Generic document
  providers such as Notion are not v0.1 bidirectional sync peers.
- The `export-manifest` covers one Project package only; it does not define a
  workspace/domain Interchange Bundle or export semantics for Organization/Team
  Knowledge Domain publications.
- UUIDv7 is recommended but not enforced beyond valid UUID format.
- The `.duntonproject` packaging script is reference tooling, not production-grade encryption or signing.
