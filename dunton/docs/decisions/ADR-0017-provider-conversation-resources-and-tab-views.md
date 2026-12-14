# ADR-0017: Make provider conversations first-class Project Resources and tab-capable Views

- **Status:** Accepted, later-stage
- **Date:** 2026-08-16

## Context

An LLM conversation is commonly treated as a foreign, disposable screen: it
lives behind a provider's sidebar while the browser's tab strip and a person's
Project carry the rest of their work. That splits one effort across unrelated
navigation systems and makes re-entry depend on remembering which chat,
provider, or window held the useful context.

The desired interaction is browser-native: a person should be able to open,
switch, pin, move, close, and restore an LLM conversation with the same
confidence as a web query. ChatGPT Projects are an especially important
example: their Project context and conversations should become legible inside
Dunton rather than remain an opaque silo.

That interaction must not overturn Dunton's core model. A tab instance is
temporary local View state, not canonical work; Dunton owns the durable
Project; a Profile owns browser identity and provider sessions; and no consumer
provider becomes a silent synchronization authority.

## Decision

Dunton will make each LLM conversation a **tab-capable Project Resource**.

- A **Thread** is the product name for a `Resource(kind: "conversation")`.
  It may reference a provider conversation or be managed by an approved Dunton
  agent runtime. Its title, Project membership, provenance, selected imported
  material, and lifecycle remain durable Project state.
- When opened in Dunton Browser, a Thread appears as one or more ordinary
  native **tab instances** beside web tabs. Each instance belongs to the exact
  Browser Context of its containing Window. A local View records its placement,
  pinning, and active state; focus, reorder, pin, split, close, reopen, and
  session restore are same-space actions. A Window never mixes contexts, so a
  request to open a Thread in another named space creates a fresh instance in a
  destination Window rather than moving a live provider page. Closing one tab
  instance removes it from that View; it never deletes, archives, or changes
  the Thread.
- A provider Project, including a ChatGPT Project, maps to a Dunton Project
  only through an **explicit `provider_project` Binding**. A person may create
  a new Dunton Project from a selected provider Project or bind it to an
  existing Dunton Project after seeing the destination and scope. The provider
  Project is a projection/reference, never Dunton's canonical Project record.
- One active source identity — provider, resolved Profile-local Connection, and
  external Project ID — has one canonical Dunton target by default. Linking it
  to a second Project requires an explicit clone or independent-import path;
  Dunton never creates a duplicate target as a refresh side effect.
- The binding preview treats provider-Project metadata, instructions, and files
  as distinct scope from its conversations. They remain link-only unless the
  person explicitly imports them as provenance-bearing Resources or proposes a
  reviewed change to `DUNTON.md`; they never overwrite Dunton's objective,
  constitution, or ambient Project context.
- Imported or linked provider conversations become conversation Resources in
  the bound Dunton Project. Every imported Thread is tab-capable, but import
  never opens every historic conversation as a tab. The Project rail/library
  lists them; opening one focuses an existing View in the selected named space
  or creates a destination Window there.
- Refresh is an explicit preview/pull, never an ambient mirror. It may propose
  additions or changes for review; upstream removal, movement, or deletion can
  never silently remove, archive, or reassign a Dunton Thread.
- A provider Profile/session remains Profile-local. A named space inherits its
  backing Profile's provider session; it does not make a separate identity or
  session container. Opening a provider-backed Thread follows the normal
  Browser Context and RoutePlan rules to one target context; a provider Binding
  cannot read cookies, inspect a session, select an identity, choose an
  arbitrary same-Profile space, or bypass an origin-to-space rule.
- A provider adapter may surface only capabilities it can prove. In the absence
  of an official stable interface, the binding is manual, inbound, outbound,
  or reference-only. The fallback is a linked external conversation in an
  ordinary web tab; it is never represented as seamless bidirectional sync.
- Opening a Thread is read/navigation only. A person may type directly into a
  provider's own page as an ordinary browser action, but that sends no Dunton
  context. Any Dunton-managed send/continue, transcript access, or provider
  context projection uses a disclosed adapter capability through the
  Connection → Binding → time-bounded Run Grant path, with applicable egress
  policy and review. A Thread itself is never a Run, credential, or authority
  grant; automated/outbound writes follow Draft → Preview → Commit.
- Importing messages, files, or other provider content is explicit, scoped,
  provenance-preserving, and reviewable. Merely opening a Thread imports
  nothing into the portable Project and grants no model, connection, or egress
  authority.

Browser chrome may show the selected space and its backing Profile to the
person. That Profile label, Browser Context identifier, Window identifier, and
provider session data never enter the Thread Resource, DPPS provenance, shared
Project UI, Runtime/model context, or a Steward's cross-space view. A Steward
may propose a named-space route; a Worker still requires the normal one-target
lease for provider interaction.

The current DPPS v0.1 model already has the needed initial seams: a
`conversation` Resource with an external locator, a `provider_project` Binding,
and device-local `View.open_resources`. This decision makes no schema change.
Any later need for a new provider-conversation Binding type or canonical
transcript format must update DPPS schemas, examples, validator, changelog,
and compatibility path together.

## Consequences

### Positive

- A Project can include web pages, local files, and LLM conversations without
  forcing a person to leave normal browser navigation to resume work.
- ChatGPT Projects and similar provider workspaces have a clear, user-visible
  mapping into Dunton while Dunton retains provider independence and portable
  ownership.
- The Browser can offer a coherent tab strip and project chat rail without
  turning every historical conversation into an open tab or a hidden global
  memory pool.
- Broken provider access, unsupported continuation, or deleted external
  conversations remain recoverable reference states rather than silent data
  loss.

### Trade-offs

- This is a later provider/browser slice, not an expansion of the current
  Chrome extension continuity MVP. Dunton for Chrome may show a conversation
  Resource and offer an explicit external open action, but it must not fake a
  native tab strip or control provider chats directly.
- Provider-specific continuation and live state may be unavailable. The UI
  must distinguish a native tab instance in a View, a reference-only Thread, a
  provider-backed continuation, and a manually imported snapshot.
- A full implementation needs Runtime and browser-contract work: generic
  conversation resource and Binding operations, typed resource tabs in
  BrowserHost, adapter capability discovery, secure Connection handling, and
  idempotent import/recovery tests.

## Related

- [ADR-0003](ADR-0003-dunton-owns-canonical-project.md)
- [ADR-0004](ADR-0004-profile-project-view-run.md)
- [ADR-0008](ADR-0008-integrate-agent-harnesses.md)
- [ADR-0010](ADR-0010-browser-core-and-shared-ui.md)
- [Domain model](../architecture/01-domain-model.md)
- [Browser-first platform](../architecture/07-browser-first-platform.md)
- [DPPS bindings and provider projections](../specs/dpps-v0.1/09-bindings-and-provider-projections.md)
- [LLM conversation tabs](../sitemap/browser/06-llm-conversation-tabs.md)
- [Provider Project binding](../sitemap/browser/19-provider-project-binding.md)
