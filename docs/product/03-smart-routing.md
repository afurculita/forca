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
7. Ask or open in Scratch/Peek when confidence is low or a Profile conflict exists.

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
  **Open once**, **Always open this site in…**, **Open in Peek**, and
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

## Peek

Ambiguous or likely transient links can open in a temporary Peek without polluting the current Project. The user or Steward can promote it to Working, Reference, Evidence, or another Project.

## Safety

Routing must not silently switch identity or expose data across Projects.
Identity changes are visible and obey explicit Profile Bindings. Project
selection alone never grants a different browser identity, copies a session,
or exposes cookies, credentials, or storage to another Project.

Dunton for Chrome can suggest or remember a route where Chrome permits; native
pre-navigation routing, Profile isolation, and default-browser handoff are
Dunton Browser-only capabilities.
