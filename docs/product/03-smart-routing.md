---
surface: platform
---

# Smart Routing

## Routing hierarchy

1. Explicit user rule.
2. Identity/Profile rule.
3. Domain and path rule.
4. Link-origin inheritance.
5. Semantic Project classifier.
6. Ask or open in Scratch/Peek when confidence is low.

## Rule examples

```text
github.com/acme/dunton/**          → Dunton Project
notion.so/**/Dunton-*              → Dunton Project
links opened from Dunton resources → inherit Dunton
calendar links for Client A        → Client A Project + Profile
unknown shopping comparison        → Scratch
```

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

Routing must not silently switch identity or expose data across Projects. Identity changes are visible and obey Profile bindings.
