---
title: Dunton — Provider conversations
type: charter
app: dunton
feature: provider-conversations
delivery_status: gated
date: 2026-08-20
surface: browser
depends_on: [project-threads, helium-browser-foundation]
owns_adr: [ADR-0017]
requires_adr: [ADR-0003, ADR-0012, ADR-0024]
tags: [charter, provider, conversations, bindings, tabs, projections]
---

# Provider conversations

## Outcome

A person's ChatGPT or Claude conversations live in their Project as ordinary
Resources they can open as native tabs beside web pages — with the Dunton
Project remaining canonical and the provider remaining a projection.

## Why and constraints

A provider conversation is genuinely durable work, and today it is stranded in
the provider's own hierarchy. Making it a Project Resource is the right move —
but only if the direction of authority is unambiguous.

A provider Project maps to a Dunton Project **only through an explicit
`provider_project` Binding**. The provider Project is a projection or reference,
never Dunton's canonical record. Provider metadata, instructions, and files are
distinct scope from conversations, stay link-only unless explicitly imported,
and never overwrite Dunton's objective, constitution, or ambient Project
context.

The tab model is constrained by Window containment: a Window never mixes
contexts, so opening a Thread in another named space creates a **fresh
instance** in a destination Window rather than moving a live provider page.

## In scope

- `Resource(kind: "conversation")` as a durable Project record with title,
  Project membership, provenance, selected imported material, and lifecycle.
- Tab-capable Views: one or more native tab instances per Thread, each in the
  exact Browser Context of its containing Window, with same-space focus,
  reorder, pin, split, close, reopen, and session restore.
- The explicit `provider_project` Binding, its preview, and its scope
  separation.
- One canonical Dunton target per active source identity, with an explicit
  clone or independent-import path for a second.
- Import that creates conversation Resources without opening every historic
  conversation as a tab.

## Explicit non-goals

- Provider-side storage as a source of truth.
- Creating a duplicate Dunton target as a refresh side effect.
- Provider metadata, instructions, or files overwriting the Project objective,
  constitution, or ambient context.
- Moving a live provider page between Browser Contexts.
- Ambient provider context in a Dunton Thread — that stays
  [ADR-0024](../../decisions/ADR-0024-central-project-threads.md)'s tiered model.

## Acceptance criteria

- **Closing a tab instance never deletes, archives, or changes the Thread.** It
  removes it from that View only.
- **A Window never mixes contexts.** Opening a Thread in another named space
  creates a fresh instance in a destination Window.
- **A provider Project becomes a Dunton Project only through an explicit
  Binding**, with the destination and scope shown before it is created.
- **One active source identity has one canonical Dunton target by default.** A
  second requires an explicit clone or independent import; a refresh never
  creates one.
- **Provider metadata, instructions, and files stay link-only** until explicitly
  imported as provenance-bearing Resources or proposed as a reviewed change to
  `DUNTON.md`.
- **Import never opens every historic conversation as a tab.**
- **The provider is never canonical** for a Dunton Project record.

## Verification and handoff

Run `npm run check`, `npm test`, and `npm run validate:dpps` with conversation
Resource examples. Add Window-containment tests for cross-space opening,
duplicate-target tests on refresh, and scope-separation tests asserting provider
instructions cannot reach `DUNTON.md` without review.

Depends on [project-threads](../project-threads/README.md) for the Thread model
and on [helium-browser-foundation](../helium-browser-foundation/README.md) for
native tab instances.

## Contract links

- [ADR-0017 — provider conversation Resources and tab Views](../../decisions/ADR-0017-provider-conversation-resources-and-tab-views.md) — decision authority
- [ADR-0003 — Dunton owns the canonical Project](../../decisions/ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0012 — Browser Contexts and Window containment](../../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
- [ADR-0024 — central Project Threads](../../decisions/ADR-0024-central-project-threads.md)
- [Working Set and resource lifecycle](../../product/02-working-set-and-resource-lifecycle.md)
