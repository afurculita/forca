---
surface: platform
---

# Smart Routing

## Route plan

Before Dunton Browser navigates, Browser Core resolves a local `RoutePlan`:

```text
named browsing space / Browser Context + placement + rationale
```

The plan is browser-host state, not portable Project state. A Project supplies
work intent; a Profile supplies identity and storage; a named browsing space
organizes a stable Window under one backing Profile. The target Context is the
only executable destination. Profile and Project are derived from it, rather
than duplicated as route inputs.

> Profiles isolate; spaces organize.

Two spaces on one Profile share that Profile's cookies, sessions, history,
passwords, extensions, permissions, and other browser state. A route never
claims otherwise and never creates or copies a Profile merely because it
targets another Project.

## Routing hierarchy

1. Explicit user selection of a named space, or an explicit Run target.
2. Saved origin-to-space rule.
3. Link-origin inheritance from the source View's space.
4. Current View fallback, retaining its exact space.
5. Unruled external/OS/protocol handoff to the current or last-active
   Profile's named General space.
6. A semantic Project classifier as a proposed choice only.
7. Ask when no usable destination exists or policy conflicts.

An explicit Project action with no spaces first asks the person to choose a
Profile and create a named Project space. It never silently inherits the active
Profile. A no-Project action can explicitly use a Profile's General space.

## Rule examples

```text
github.com/acme/dunton/**          → Acme research · Work
notion.so/**/Dunton-*              → Dunton · Personal
links opened from Acme resources   → inherit Acme research · Work
calendar links for Client A        → Client A · Client profile
unknown shopping comparison        → General · Personal
```

Each browser-owned label includes its backing Profile. The labels describe
destination and organization, not separate isolation between spaces that share
a Profile.

## Profile-safe defaults

- A link from an existing human View inherits that View's exact space unless a
  higher-priority explicit rule applies. It therefore opens or focuses a Window
  bound to the same Context.
- A saved user rule may target another named space. It does not move the
  current Window, copy storage, or merge sessions; it opens/focuses a separate
  identity-stable Window.
- A person who clicked a control labelled with its exact named destination is
  not shown a second identity announcement. A resolver-selected inbound link,
  saved rule, or OS handoff is announced with rationale and undo when it makes
  an identity-relevant choice for them.
- An unruled external link deliberately opens in General, never an inferred
  Project. The external-handoff UI explains this first-week cost once and
  offers **Open once in…**, **Always open links from this origin in…**, and
  **Keep using General**. Page content, login state, history, Profile name,
  and classifier output cannot silently create the rule.
- If no usable General space exists, Dunton asks before navigation. It never
  selects an arbitrary Project space that happens to share a Profile.

## User corrections

A correction creates an inspectable local origin-to-space rule:

> Always send pages like this to Acme research · Work.

Dunton shows the proposed rule before saving:

```yaml
match:
  origin: github.com
  path: /acme/**
action:
  targetContext: local:browser-context:acme-research-work
```

The opaque local target is browser state, not a DPPS field or a transferable
Profile reference. The rule is editable, removable, and invalidated rather
than re-pointed if its space/Profile disappears.

## Windows, splits, and extensions

Every human Browser Window has one immutable Browser Context. Its tabs, panes,
splits, and Inline Glances have that same Context, so a horizontal tab strip
cannot mix named spaces. Cross-space comparison uses two Windows. A move into
another space is an explicit fresh open that makes no claim to preserve session,
form, scroll, or live renderer state.

An extension-created tab, popup, or Window inherits the initiating Window's
Context when the host supplies it. If an extension supplies only a Profile,
Browser Core resolves to that Profile's General space or asks; it must not pick
an arbitrary Project space under that Profile.

## Glance

**Glance** is a temporary, browser-host-local View for a live provisional link,
not a preview, Scratch Project, Resource, or durable Project write.

- An **Inline Glance** inherits the source View's exact space. A rule choosing
  another space creates a Window Glance or ordinary destination Window instead.
- A **Window Glance** has one resolved target space before navigation and is a
  compact Window bound to that Context.
- Promotion is live only within the same space. Opening another space is a
  fresh copy; it never reparents a live renderer.
- A Window Glance archive is local browser recovery state. It may retain an
  opaque Context reference but is neither portable Project state nor browser
  history.

See the [Glance charter](../features/glance/README.md) and
[browser contexts](09-browser-contexts-and-routing.md).

## Safety

Routing must not silently switch identity or expose data across Profiles.
Browser history remains Profile-scoped; a Project activity surface, if adopted,
would be a separate explicit capture policy rather than aggregated history.
Project selection alone never grants a different browser identity, copies a
session, exposes cookies/credentials/storage, or grants an agent access to
every space in a Project.

Dunton for Chrome can suggest or remember a route where Chrome permits. Native
pre-navigation routing, Profile isolation, identity-stable Window containment,
and default-browser handoff are Dunton Browser-only capabilities.
