# 2. Identifiers, timestamps, revisions, and URIs

## 2.1 Entity identifiers

Core entities use globally unique UUID strings. UUIDv7 is RECOMMENDED because it is time-sortable, but readers MUST accept any valid UUID.

Entity IDs are immutable. Renaming a Project or Resource does not change its ID.

## 2.2 Root aliases

Root aliases are stable human-readable slugs matching:

```text
^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$
```

Examples:

```text
project
product-repo
research-documents
brand-assets
```

A root alias remains stable across devices even when its local path changes.

## 2.3 Timestamps

Timestamps MUST be RFC 3339 strings with a timezone offset or `Z`. Writers SHOULD use UTC for machine records while preserving the user’s timezone separately when needed.

## 2.4 Revisions

A Project or file revision may be:

- an opaque monotonically changing identifier;
- `sha256:<hex>` for content-derived state;
- `git:<commit>` for Git state;
- an implementation namespaced form such as `x-sync:<value>`.

Readers MUST treat unknown revision schemes as opaque.

## 2.5 Content hashes

Content hashes SHOULD use:

```text
sha256:<64 lowercase hexadecimal characters>
```

A hash covers exact bytes unless a media-type-specific canonicalization is explicitly declared in an extension.

## 2.6 Dunton URIs

These URIs are stable references, not necessarily network-fetchable locations.

```text
dunton-project://<project-uuid>
dunton-resource://<resource-uuid>
dunton-run://<run-uuid>
dunton-file://<root-alias>/<percent-encoded-relative-path>
dunton-artifact://<artifact-uuid>
```

Example:

```text
dunton-file://product-repo/src/project/runtime.ts
```

The structured locator fields in JSON are canonical. URIs are convenient references and deep links.

## 2.7 Entity references

Relationships and events use a generic reference:

```json
{
  "entity_type": "resource",
  "entity_id": "018f2f6a-4a7a-7b2a-8c3d-4e5f6a7b8c9d"
}
```

Allowed core entity types include:

```text
project, resource, relationship, memory, decision, task,
run, action, artifact, binding, automation, view
```

Custom entity types use a namespaced string.
