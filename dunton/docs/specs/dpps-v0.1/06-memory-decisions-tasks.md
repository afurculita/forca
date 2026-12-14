# 6. Memory, Decisions, and Tasks

## 6.1 Memory

A Memory is a durable statement used to improve continuity and retrieval.

Core scopes:

- `project`
- `run`

User and Profile memories may exist in a broader Dunton store but are not automatically included in a Project export.

Core kinds:

```text
fact
constraint
preference
terminology
procedure
status
summary
```

Core statuses:

```text
proposed
accepted
superseded
expired
rejected
```

A Memory SHOULD include source references, confidence, creator, and optional
expiry. Web content or an agent MUST NOT silently create accepted durable
memory. A direct user-authored, source-linked instruction may accept its exact
statement with a receipt; automatic policy may maintain derived indexes and
metadata but does not accept an agent-generated semantic claim.

Project Knowledge is a derived, searchable library over existing Resources,
Memory, Decisions, Tasks, Artifacts, Runs, and Relationships. It adds no new
DPPS core record: full-text, vector, graph, duplicate, and freshness indexes
are rebuildable caches, while the records above remain canonical.

Organization and Team Knowledge Domains are intentionally outside DPPS v0.1.
They must not be encoded by adding `organization` or `team` to a Memory scope,
or by placing membership/ACL/publication behavior in an extension object. A
future collaboration profile needs distinct domain, Knowledge Link,
publication/version, entitlement, withdrawal, export, and audit semantics.

## 6.2 Decision

Decisions are separate from Memory because they require explicit rationale and alternatives.

A Decision contains:

- title;
- context;
- decision statement;
- rationale;
- alternatives;
- consequences;
- status;
- source references;
- supersession.

Statuses:

```text
proposed
accepted
deferred
superseded
rejected
```

## 6.3 Task

DPPS Tasks are intentionally lightweight. Dunton may bind to Linear, GitHub, Notion, or another canonical task system.

Statuses:

```text
inbox
todo
in_progress
blocked
review
done
cancelled
```

A Task may include:

- priority;
- due date;
- owner reference;
- blockers;
- related Resources and Decisions;
- originating Run;
- external binding.

## 6.4 Promotion

Run-local observations can be promoted:

```text
Run observation
    ↓ proposed Memory / Task / Decision
Project review or policy
    ↓ accepted canonical entity
```

The promotion retains source and Run provenance.

## 6.5 Supersession

Memories and Decisions SHOULD be superseded rather than overwritten when the historical transition matters. The old record remains inspectable and points to the replacement.
