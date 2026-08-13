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

A Memory SHOULD include source references, confidence, creator, and optional expiry. Web content or an agent MUST NOT silently create accepted durable memory unless policy explicitly authorizes that narrow operation.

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
