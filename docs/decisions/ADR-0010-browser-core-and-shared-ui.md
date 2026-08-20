# ADR-0010: Separate the browser core from the shared Project UI

- **Status:** Accepted
- **Date:** 2026-08-13

## Context

Dunton must feel like a familiar browser while adding durable Projects and
careful agent capabilities. An extension can validate Project semantics but
cannot own Chrome's browser chrome or security boundaries. A full browser must
not entangle product UI with Chromium internals or give a web UI ambient
authority over profiles, downloads, credentials, and browser control.

## Decision

Use one integrated Dunton platform with a strict code and authority boundary:

- a shared Project UI renders state and issues typed commands;
- a browser core owns profiles, tabs, navigation, downloads, extension
  lifecycle, browser contexts, and browser-level permissions;
- the local Runtime owns portable Project state, native capabilities, policy,
  and agent execution;
- browser commands and Runtime messages use versioned contracts rather than
  direct object access.

Dunton for Chrome mounts the shared UI in Chrome's side panel and New Tab
surface. Dunton Browser embeds it as a privileged internal component. Neither
surface may fake browser chrome that its host does not own.

**Amendment (2026-08-13):** Dunton for Chrome additionally mounts the shared
UI in a user-invoked HUD overlay injected into the visited page — the primary
presentation surface (wedge-rederivation decisions.md). Side-panel and New
Tab mounting remain; neither surface may fake browser chrome its host does
not own.

**Amendment (2026-08-16): Native Project-UI parity.** The shared Project UI is
not an optional subset in Dunton Browser. For every shipped shared Project
workflow, the Browser exposes the same user outcome, Runtime request,
authority/recovery state, and durable meaning without requiring the Chrome
extension. It renders that workflow through browser-native presentation
surfaces instead of embedding or imitating the MV3 shell: for example, native
Project Home and sidebar, an invoked Project workbench, browser-native capture
confirmation and View picker, and native review/activity surfaces.

This parity floor includes Project selection and re-entry, explicit capture,
Working Set restore, Runtime health and recovery, and—when their platform
feature gates have been met—context selection, the scoped **Ask Dunton**
composer, Run Grant, review, receipts, and activity. A conversational Run is
not an ambient browser chatbot: it still begins with bounded Project context
and passes through the same consent, egress, and review path.

Chrome-specific mechanics are translated rather than carried over literally:
Native Messaging becomes typed internal IPC; the Chrome Side Panel and
injected HUD become native browser surfaces; and a Chrome window binding
becomes Browser Core's local Browser Context and named-space activation.
Browser-only capabilities may enrich a shared flow, but may not replace it with
a separate store or a weaker authority boundary.

**Amendment (2026-08-17): Named spaces and immutable Windows.** A persistent,
Profile-backed Browser Context may be rendered to the person as a named
browsing space. This is a local Browser-Core presentation, not a fifth durable
Project object or a storage partition: **Profiles isolate; spaces organize.** A
space inherits all backing-Profile state, including sessions, history,
extensions, permissions, and policy.

Browser Core alone owns the Window-to-Context relation. A Browser Window has
one immutable Context for its lifetime, and every tab, pane, split, Inline
Glance, pop-up, restore, and extension-created View in it must have that exact
Context. Cross-space operations open a separate destination Window rather than
reparenting a live page. The shared Project UI cannot mutate a Window's
identity, select a raw Profile, or treat a Project association as a cookie
container.

Shared Project UI receives only browser-local sanitized space metadata, such as
an opaque handle and availability state. Browser-owned chrome may render a
backing-Profile label to the person, but raw Profile identifiers, sessions,
credentials, history, extension inventory/data, and Browser Context handles do
not become portable Project, Runtime, or model context. A route command names
an explicit target space or an intentional last-active-space resume; Browser
Core derives Profile and Project and resolves one destination Context before
opening a View.

**Amendment (2026-08-17): Native Project-file host parity.** Native Project
file inspection is a shared Project workflow, not a Finder replacement or a
browser-core file API. In Dunton for Chrome, the existing Side Panel is the
first rich host; Project Home is an entry/re-entry point and the temporary HUD
may hand off or show compact status, but is not a file explorer. In Dunton
Browser, the central Project workbench hosts the same typed Project-file flow;
the Open Project Vault owns local-file/reconciliation states and the bounded
Run workspace owns Run-created diffs and review.

Both hosts receive only typed Runtime list, search, preview, compare, and
status results scoped to a Project and named Root. They do not receive raw file
handles, arbitrary absolute-path traversal, or a new authority path. The
extension remains deliberately build-free: the first shared surface must fit
vanilla HTML, CSS, and JavaScript rather than silently introducing a framework,
build system, embedded document renderer, or heavy parser. Reconsidering that
constraint is a roadmap decision, not an implementation convenience.

## Consequences

### Positive

- Product logic and UI can evolve quickly without a permanent Chromium patch
  burden.
- The extension and browser share Project semantics while honestly exposing
  different capability ceilings.
- Profile, Project, View, and Run remain separate security and lifecycle
  concepts.
- A future Electron browser-host prototype can be discarded without replacing
  the UI or Project Runtime.

### Negative

- Contracts, state synchronization, and testing add up-front design work.
- A future Chromium browser requires an internal embedding API and release
  engineering, not merely a React shell.
- The extension cannot promise native browser features before Dunton Browser
  ships.

## Revisit when

The browser engine changes, a platform-native UI becomes essential for
accessibility or performance, or the shared component boundary proves less
maintainable than a narrow native presentation layer.
