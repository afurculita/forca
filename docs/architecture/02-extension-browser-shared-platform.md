---
surface: platform
---

# Shared platform: extension and browser

## Goal

Implement Dunton’s product model once while allowing each host to expose its natural capability ceiling.

## Native parity floor

The two hosts have different navigation authority, but they do **not** have
different Project products. Dunton Browser must natively express every shared
Project workflow that Dunton for Chrome has earned: the same user-visible
outcome, typed Runtime operation, durable owner, consent boundary, receipt,
and recovery state. It must not require the extension, wrap its MV3 pages, or
silently substitute a browser-core feature for a Project workflow.

The host may change the presentation and add capability:

| Shared Project workflow | Dunton for Chrome presentation | Dunton Browser native presentation |
| --- | --- | --- |
| Project Home, selection, re-entry, and Working Set restore | New Tab, side panel, and HUD handoff | native Project Home, sidebar, workbench, and placement-aware restore |
| Explicit Resource capture and context selection | user-invoked capture confirmation and Chrome permission picker | browser-owned capture confirmation and View picker, with the same Runtime policy and no ambient page read |
| Project Knowledge Library | Project Home, side panel, and invoked HUD; explicit keep/note/finding intake, review inbox, and local derived indexes | native Project rail/workbench/library with the same Project records, receipt, review, and no-ambient-context rules |
| Knowledge-aware command intent | later Project Home/side panel/HUD input for local find, typed change draft, and scoped Ask handoff; no fake Chrome omnibox | native command-box mode for the same Project-scoped find/change/Ask contract; local lookup is transient, model conversation is a visible Thread plus bounded Run |
| Later Organization/Team Knowledge Domains | explicit entitlement-checked Knowledge Link, labelled shared references, exact-version selection, and Project-release publication request | native Library/workbench domain scopes, publication review, recovery, and the same typed Project/Runtime/collaboration contract |
| Project workbench | user-summoned injected HUD plus side panel | native sidebar, invoked workbench, or browser-owned panel—never a page injection |
| Scoped Ask Dunton / Run workflow | later Source Tray, Run Grant, review, and receipt surfaces | native composer, source selection, Run Grant, review, and activity surfaces under the same Run contract |
| Health, recovery, and activity | side panel/New Tab status and local receipts | native Project status, repair, receipt, and activity surfaces |

The future scoped **Ask Dunton** composer is part of this floor when its
feature gate is reached. It is not ambient chat: selected Project context,
Run Grant, egress policy, review, and receipt remain mandatory in both hosts.
Browser-only features such as pre-navigation routing, named browsing spaces,
identity-stable Windows/splits, origin-to-space rules, and browser leases
enrich a shared flow; they never create a second Project store or bypass the
Runtime.

## Capability contract

Shared Project UI depends on one product-oriented port, not a broad browser
facade. Its host adapter exposes `ProjectSurfaceHost`, which returns safe
Project read models and accepts semantic requests such as explicit capture,
Working Set restoration, or a Project binding. It never hands UI code a tab,
profile, page, history entry, credential, or browser-storage object.

The Browser adapter may use the separately typed `BrowserHost` behind that
port for browser-only effects. Its navigation seam is intentionally
RoutePlan-first:

```ts
const resolution = await browserHost.execute({
  type: "navigation.resolve",
  url,
  requestedTarget: { projectId, targetContextId, placement: "split" },
});

if (resolution.accepted && resolution.routePlan) {
  await browserHost.execute({
    type: "navigation.open",
    routePlanId: resolution.routePlan.id,
  });
}
```

The shared workbench does not issue this low-level command directly. Its
Browser adapter maps a typed Project-surface request to BrowserHost and Runtime
operations, and reports only the confirmed Project result, receipt, or exact
recovery state back to the UI.

`targetContextId` is a named-space selection when the person has made one; it
is not a raw Profile input. If an action names only a Project with no usable
space, Browser Core returns a non-executable route and asks the person to
create/select a space rather than inheriting an active Profile.

### Chrome adapter

Maps Project concepts onto:

- tabs;
- tab groups;
- windows;
- side panel and user-invoked HUD overlay (via scripting);
- sessions;
- scripting;
- optional host permissions;
- new-tab override;
- Native Messaging.

Some operations degrade:

- `split-right` may request user action or open a separate window;
- Project identity maps to metadata rather than browser-native state;
- routing can act after navigation or through explicit rules;
- isolated Runs use a separate Runner process.

### Dunton Browser adapter

Maps the same operations onto privileged services:

- native Project sidebar;
- native Project Home and an invoked Project workbench, including the later
  scoped Run composer and review surfaces;
- command bar;
- first-class Project state;
- named browsing spaces backed by Profiles, with immutable Window containment;
- split controller;
- link routing;
- history and download attribution;
- custom tab roles;
- browser Run contexts;
- browser-level capability broker.

## Shared versus specific code

Share aggressively:

- domain entities;
- persistence and sync client;
- commands;
- search and resource graph;
- memory and derived attention read models;
- Project Home, re-entry, capture/context-selection, workbench, agent/Run
  review, health, activity, and recovery UI primitives;
- design system;
- billing and account;
- telemetry schemas.

Keep host-specific:

- manifests and permission requests;
- browser lifecycle;
- native chrome and omnibox;
- tab/split implementation;
- Profile storage partitions and named-space Window routing;
- updater, signing, crash reporting;
- browser importer and enterprise policy.

## Built-in application strategy

Dunton Browser can bundle the shared application as a component extension or equivalent privileged web application, backed by custom browser services. This preserves React/TypeScript velocity without exposing all Chromium internals to product code.

The bundled application is the native continuation of the extension's shared
Project UI, not an optional browser add-on. Its host adapter exposes the
host-neutral `ProjectSurfaceHost` contract and uses typed BrowserHost and
Runtime contracts behind it; it never imports Chrome extension APIs or receives
raw Profile, tab, credential, or page objects.

## Degradation principle

The extension should not visually fake browser chrome. Chrome owns its tabs, address bar, vertical-tab strip, split UI, and profiles. Dunton for Chrome owns Projects, resources, intelligence, local files, and agent workflows around those primitives.
