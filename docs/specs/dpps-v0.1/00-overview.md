# 0. Overview

## 0.1 Scope

DPPS represents the durable state of one Project. It is designed for browser-native work but is usable by editors, local agents, provider applications, CLIs, and collaboration services.

The specification covers:

- Project identity, purpose, and lifecycle;
- attached local roots and portable file references;
- Resources and typed Relationships;
- Memories, Decisions, and Tasks;
- Events and device Views;
- agent Runs, actions, and proposed changes;
- provider and service Bindings;
- Skills and Automations by file convention;
- export, import, integrity, redaction, and conformance.

It does not standardize:

- rendering engine internals;
- cloud synchronization protocol;
- model prompts or hidden model reasoning;
- browser cookies, passkeys, or raw credentials;
- provider billing and authentication;
- a universal task-management ontology;
- binary diff algorithms;
- a remote agent-control protocol. ACP and provider-native protocols may be used alongside DPPS.

## 0.2 Normative language

The terms **MUST**, **MUST NOT**, **SHOULD**, **SHOULD NOT**, and **MAY** are normative.

## 0.3 Canonicality

A DPPS Project is canonical for portable Project state. An external provider Project or session MUST be represented as a Binding unless the user explicitly imports content into DPPS records.

An implementation MAY maintain richer internal state, but exporting MUST preserve all DPPS core fields and unknown extension fields it previously imported.

## 0.4 Storage model

DPPS uses a hybrid model:

- current entity records are portable canonical state;
- an append-only Event log captures history and attribution;
- implementation databases and indexes are materialized or derived state;
- a Run records proposed changes relative to a base Project revision.

This supports inspection and import without requiring a full replay of every historical event.

## 0.5 Privacy model

The package contains data, not authority.

- Root records describe capabilities but do not contain device paths.
- Binding records may contain opaque secret references but not secret values.
- Cookies, login sessions, passwords, API keys, OAuth tokens, and passkeys MUST NOT be exported as ordinary DPPS records.
- Hidden model chain-of-thought MUST NOT be required for portability. Visible messages, plans, tool activity, diffs, outputs, and summaries are sufficient.

## 0.6 Compatibility

The `schema_version` field uses `major.minor` form.

- A reader MUST reject a greater unsupported major version.
- A reader SHOULD accept a greater minor version when required core fields remain valid and unknown extension fields can be preserved.
- Writers MUST NOT silently downgrade records if doing so loses semantics.

## 0.7 Extensibility

Core schemas allow an `extensions` object. Keys SHOULD use reverse-domain or `x-` namespacing, for example:

```json
{
  "extensions": {
    "com.example.research.score": 0.91,
    "x-dunton-ui.color": "indigo"
  }
}
```

Extensions MUST NOT redefine the meaning of core fields.
