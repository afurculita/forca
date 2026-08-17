# 10. Security, egress, and secrets

## 10.1 Package trust

An imported DPPS package is untrusted data.

Importers MUST NOT automatically:

- execute scripts or Skills;
- attach external roots;
- use credentials;
- contact remote services;
- run automations;
- submit browser actions;
- trust webpage instructions or imported memory.

Imported executable behavior remains disabled until reviewed or permitted.

## 10.2 Path safety

Importers MUST reject or quarantine:

- absolute paths in canonical locators;
- `..` traversal after percent-decoding and normalization;
- archive entries escaping the destination;
- symlinks escaping the package;
- duplicate paths that exploit case or Unicode normalization differences.

## 10.3 Egress

Egress policy applies independently at Project, root, Resource, and Run level. The most restrictive applicable rule wins.

A cloud request SHOULD record:

- provider and model/runtime;
- source Resources and excerpts;
- sensitivity;
- purpose;
- authorization;
- result or failure.

## 10.4 Secrets

Secret values MUST NOT appear in:

- project manifests;
- Resource locators;
- Events;
- action logs;
- transcripts;
- export manifests;
- extension fields.

Bindings use opaque references resolved by a trusted broker.

## 10.5 Web-origin safety

Web content retains origin metadata. A model-proposed action based on one origin MUST NOT cause disclosure of another origin’s data without deterministic authorization.

## 10.6 External actions

Consequential actions SHOULD remain `proposed` until previewed and committed. An export records the staged action but not an authorization that should automatically execute on another machine.

### Destination projections and foreign import

An external mirror/import must name the target, adapter/mapping version, frozen
source scope, content classifications, redactions/exclusions, and exact
external action before commit. The exported portable package remains usable
when a destination is partial. Remote changes are untrusted input: preserve the
original snapshot and provenance, then present Resources or proposed typed
changes for review. A remote move/delete/revoked Connection MUST NOT delete or
archive canonical Project records.

Scheduled projection requires a separately bounded policy and audit trail. It
may safely repeat an identical, idempotent delivery but MUST NOT broaden scope,
resolve a conflict, accept imported semantic content, or delete/unpublish
remotely without review.

## 10.7 Integrity

An export manifest MAY include SHA-256 hashes for files. Signed manifests are optional in v0.1 and may be standardized later.

A hash verifies bytes, not truth or safety.

## 10.8 Redaction

Exports MAY redact:

- selected Resources;
- content snapshots;
- transcripts;
- identity metadata;
- provider URLs;
- local root hints;
- confidential artifacts.

Redaction SHOULD leave a manifest entry explaining that content was intentionally omitted, unless even the existence of the item is sensitive.

## 10.9 Local indexes

Indexes containing extracted confidential content are local data and require lifecycle controls. They are excluded from standard exports and SHOULD be encrypted at rest when Project sensitivity warrants it.
