# 5. Resources, Relationships, and provenance

## 5.1 Resource

A Resource is a durable item belonging to or relevant to the Project.

Core kinds:

```text
web_page
local_file
directory
repository
app
external_object
conversation
note
artifact
dataset
image
pdf
media
other
```

## 5.2 Resource state

Kind describes what the Resource is. State describes its Project role:

```text
app
working
reference
waiting
evidence
output
transient
archived
```

Closing a tab does not change or delete the Resource unless the user or Steward explicitly changes its state.

## 5.3 Locators

DPPS defines core locator types:

- `web`
- `file`
- `artifact`
- `external`
- `virtual`

A Resource MAY have an included snapshot while retaining its live locator.

## 5.4 Relationships

A Relationship is a typed directed edge between entities.

Recommended core types:

```text
opened_from
supports
contradicts
implements
depends_on
generated_from
supersedes
blocked_by
mentioned_in
assigned_to
validates
references
related_to
```

Unknown namespaced types MUST be preserved.

## 5.5 Provenance

Durable claims and outputs SHOULD reference their sources.

A provenance record may include:

- actor;
- capture time;
- method;
- source entity references;
- source fragment or selector;
- originating Run;
- provider/model metadata where available;
- confidence;
- notes.

## 5.6 Web capture

A web Resource can preserve:

- original URL;
- canonical URL;
- title and captured timestamp;
- content hash;
- snapshot path;
- selected text and document selectors;
- origin and authentication sensitivity;
- terms or redistribution constraints in extensions.

Snapshots SHOULD be treated as evidence captured at a time, not as guaranteed current truth.

## 5.7 Tombstones

Deleting a Resource from canonical state SHOULD produce a tombstone or Event retaining its ID, deletion time, actor, and reason. Implementations SHOULD avoid ID reuse.
