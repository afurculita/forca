---
surface: platform
---

# Smart Routing

## Route plan

Before Dunton Browser navigates, it resolves a local RoutePlan:

```text
Project + Profile Binding + Browser Context + placement + rationale
```

The plan is browser-host state, not portable Project state. A Project provides
work intent; a Profile provides identity and storage. A route must not create
a new Profile merely because it targets a different Project.

## Routing hierarchy

1. Explicit user selection or Run target.
2. Saved Identity/Profile rule.
3. Saved domain and path rule.
4. Link-origin inheritance.
5. Active View fallback with its current Profile unchanged.
6. Semantic Project classifier as a proposed route only.
7. Ask or open in Scratch/Glance when confidence is low or a Profile conflict exists.

## Rule examples

```text
github.com/acme/dunton/**          → Dunton Project
notion.so/**/Dunton-*              → Dunton Project
links opened from Dunton resources → inherit Dunton
calendar links for Client A        → Client A Project + Profile
unknown shopping comparison        → Scratch
```

## Profile-safe defaults

- A link opened from an existing tab inherits that tab’s Project and Profile
  unless an explicit higher-priority rule applies.
- An unbound Project may use the active Profile for the current View, but that
  does not silently create a persistent Profile Binding.
- A saved user binding can route to another Profile and must be visibly
  announced with an undo. A classifier never changes Profile.
- When a route would choose between two Profiles, Dunton asks once and offers
  **Open once**, **Always open this site in…**, **Open in Glance**, and
  **Cancel**. The resulting rule is inspectable, editable, and removable.

## User corrections

A correction should produce an inspectable rule:

> Always send pages like this to Casa Rediu.

Dunton shows the proposed rule before saving:

```yaml
match:
  origin: dedeman.ro
  path: /ro/**
action:
  project: casa-rediu
  state: reference
```

## Glance

**Glance** replaces the earlier browser-routing term **Peek**. It is a
temporary, browser-host-local View for a live provisional link—not a preview,
Scratch Project, Resource, or durable Project write.

- An **Inline Glance** lets a person open a live link destination without
  replacing the current View. It inherits the source Project and Profile unless a higher
  priority explicit route applies.
- A **Window Glance** handles an external app, OS/protocol, or quick-lookup
  link in a compact temporary window, preserving the source application as the
  user's main context.
- A person can close, promote, or split a Glance. Promotion should preserve
  the live browser page where possible; durable capture and Resource state
  changes remain explicit separate actions.
- Window Glances may be recoverable through a local browser archive. That
  archive is not portable Project state.

Glance never bypasses Profile safety. A route that would switch identity still
asks or uses the current Profile under a temporary context. See the
[Glance charter](../features/glance/README.md) and
[browser contexts](09-browser-contexts-and-routing.md).

## Safety

Routing must not silently switch identity or expose data across Projects.
Identity changes are visible and obey explicit Profile Bindings. Project
selection alone never grants a different browser identity, copies a session,
or exposes cookies, credentials, or storage to another Project.

Dunton for Chrome can suggest or remember a route where Chrome permits; native
pre-navigation routing, Profile isolation, and default-browser handoff are
Dunton Browser-only capabilities.
