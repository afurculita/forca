---
surface: platform
---

# Extension versus browser capabilities

| Capability | Dunton for Chrome | Dunton Browser |
|---|---:|---:|
| Project metadata and portable storage | Full | Full |
| Local roots through Runtime | Full | Full |
| Project memory and graph | Full | Full |
| Cross-tab context | Strong | Complete |
| Map Project to tab group/window | Approximation | Native |
| Custom vertical sidebar | Side panel only | Full |
| HUD overlay (primary surface) | User-invoked page injection | Native overlay |
| Site Lens presentation | Explicit active-tab, temporary and reversible reader/augmentation | Native reader/split Views under the same policy contract |
| Replace omnibox/command surface | No | Full |
| Project-aware history/downloads | Partial | Full |
| Link routing before normal navigation | Partial | Full |
| Per-Project identity/container | Limited | Full |
| Custom tab states and lifecycle | Partial | Full |
| Native split/layout control | Limited | Full |
| Isolated browser Run context | External Runner | Native |
| Browser-level capability broker | Partial | Full |
| Chrome extension compatibility | Host browser | Product responsibility |
| Import/default-browser experience | No | Full |

## Extension principle

Do not build a fake browser inside Chrome. Use Chrome’s native tabs and UI. Dunton adds Project semantics, local files, intelligence, portability, and agent execution.

## Browser-switch trigger

Promote Dunton Browser when users need:

- complete link routing;
- separate Project identities;
- custom sidebar and command bar;
- isolated agent browser contexts;
- Project-aware history/downloads;
- custom tab lifecycle;
- browser-level permissions;
- reliable restoration beyond tab-group approximation.
