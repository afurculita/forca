---
surface: platform
---

# Extension versus browser capabilities

## Shared Project-UI parity

Dunton Browser is not a browser-core-only successor to Dunton for Chrome. It
must natively provide every **shared Project workflow** that the extension has
shipped, using the same Project model, Runtime request, consent and recovery
rules, and durable receipts. “Native” changes placement and capability—not the
meaning of the operation. Chrome-only mechanics do not carry over literally:
the browser uses typed internal IPC rather than Native Messaging, and native
surfaces rather than an injected HUD or Chrome Side Panel.

| Capability | Dunton for Chrome | Dunton Browser |
| --- | ---: | ---: |
| Project metadata and portable storage | Full | Full |
| Local roots through Runtime | Full | Full |
| Project Memory, graph, and Knowledge Library | Shared source-backed records, Project Home/side panel/HUD intake and review | Same records, native Project rail/workbench/library and Browser search; no ambient page or provider context |
| Knowledge-aware command intent | Later shared Project input for local find, typed change preparation, and scoped Ask handoff; never an extension-owned omnibox | Native Browser command-box mode with the same Project/scope/receipt rules; model-backed exchange becomes a Thread plus bounded Run |
| Later Organization/Team Knowledge Domains | Typed Project Knowledge Link, labelled shared reference search, exact-version pin/selection, and reviewed publication initiation; no extension-owned sync or identity inference | Same shared domain/read/review contract in native Library/workbench, with richer central publication/recovery presentation; no ambient model context or Profile shortcut |
| Later export and destinations | Runtime-owned portable export, destination-plan handoff, receipt/health, and reviewable import/drift recovery; no extension-owned cloud sync | Same Runtime semantics in a richer native scope/mapping/diff/recovery surface; no provider/account or browser-identity shortcut |
| Explicit provider Thread Resource | Future Resource/reference entry and explicit external open; no custom tab strip | Native Project chat rail and ordinary tab-capable Thread View under the same Binding/Runtime rules |
| Project Home, selection, and re-entry | New Tab, side panel, and HUD handoff | Native Project Home, sidebar, and command surfaces |
| Explicit current-page / selected-context capture | User-invoked permission and capture flow | Browser-native confirmation and View picker; same Runtime capture policy |
| Working Set restore | Full | Full, with native placement and an explicit named destination-space choice |
| Project workbench / HUD | User-invoked page injection; side panel remains available | Native sidebar and invoked workbench/panel; no page injection |
| Runtime health, repair, receipts, and Project activity | Extension status and recovery surfaces | Native Project status, repair, receipt, and activity surfaces |
| Scoped **Ask Dunton** composer | Future shared Project UI, feature-gated | Future native Project workbench, feature-gated |
| Context selection, Run Grant, and egress review | Future shared Project UI, feature-gated | Future native Project workspace, feature-gated |
| Run progress, cited output, local confirmation, and Project review | Future shared Project UI, feature-gated | Future native Project workspace, feature-gated |
| Cross-tab context | Strong | Complete |
| Map Project to tab group/window | Approximation | Native |
| Custom vertical sidebar | Side panel only | Full |
| Site Lens presentation | Explicit active-tab, temporary and reversible reader/augmentation | Native reader/split Views under the same policy contract |
| Replace omnibox/command surface | No | Full |
| Project-aware history/downloads | Partial | Full |
| Link routing before normal navigation | Partial | Full |
| Named Project/General spaces and identity-stable Windows | Limited | Full; Profiles isolate state while spaces organize routing |
| Custom tab states and lifecycle | Partial | Full |
| Native split/layout control | Limited | Full |
| Isolated browser Run context | External Runner | Native |
| Browser-level capability broker | Partial | Full |
| Chrome extension compatibility | Host browser | Product responsibility |
| Import/default-browser experience | No | Full |

The scoped composer is not a generic browser chat bar. It names the current
Project and selected Resources, and reaches execution only through source
selection, a Run Grant, explicit egress/authority review, and a reviewable
result. Before that feature gate, neither host presents it as available.

## Extension principle

Do not build a fake browser inside Chrome. Use Chrome’s native tabs and UI. Dunton adds Project semantics, local files, intelligence, portability, and agent execution.

## Browser-switch trigger

Promote Dunton Browser when users need:

- complete link routing;
- named Project/General spaces and identity-stable Windows;
- custom sidebar and command bar;
- isolated agent browser contexts;
- Project-aware history/downloads;
- custom tab lifecycle;
- browser-level permissions;
- reliable restoration beyond tab-group approximation.

Promotion never means losing the trusted Project workflow already learned in
the extension. The browser's adoption test includes native parity for each
shared Project flow that has shipped at that point.
