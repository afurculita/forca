---
title: Dunton — Provider conversations — architecture
type: architecture
app: dunton
feature: provider-conversations
status: draft
date: 2026-08-20
surface: browser
---

# Architecture — Provider conversations

Specifies the seams accepted in
[ADR-0017](../../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md).

## 1. Record versus View

```text
Resource(kind: "conversation")            View
─────────────────────────────             ────────────────────────
title                                     tab instance placement
Project membership                        pinning
provenance                                active state
selected imported material                focus / reorder / split
lifecycle                                 session restore
        │                                         │
    durable Project state                 device-local, non-authoritative
```

Closing a tab instance removes it from that View. It never deletes, archives, or
changes the Thread.

## 2. Window containment

A Window is bound to one Browser Context for its lifetime, so a Thread tab
instance belongs to the exact context of its containing Window. A request to
open a Thread in another named space **creates a fresh instance in a destination
Window** — it never moves a live provider page across contexts.

## 3. Binding and scope separation

```text
provider Project ──[explicit provider_project Binding]──► Dunton Project
```

The binding preview separates two scopes:

| Scope | Default | To bring it in |
| --- | --- | --- |
| Conversations | Importable as conversation Resources | Explicit selection |
| Provider metadata, instructions, files | **Link-only** | Explicit import as provenance-bearing Resources, or a reviewed change to `DUNTON.md` |

Provider instructions never overwrite Dunton's objective, constitution, or
ambient Project context. The provider Project is a projection or reference —
never canonical.

## 4. One target per source identity

One active source identity — provider, resolved Profile-local Connection, and
external Project ID — has **one** canonical Dunton target by default. Linking it
to a second Project requires an explicit clone or independent-import path.

Dunton never creates a duplicate target as a refresh side effect. This is the
rule that prevents a sync from quietly forking a person's work.

## 5. Import volume

Every imported Thread is tab-capable; import **never opens every historic
conversation as a tab**. The Project rail and the Library panel are the browsing surface;
tabs are the working surface.
