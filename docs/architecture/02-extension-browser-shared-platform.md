---
surface: platform
---

# Shared platform: extension and browser

## Goal

Implement Dunton’s product model once while allowing each host to expose its natural capability ceiling.

## Capability contract

The shared application should depend on product-oriented interfaces rather than Chrome or Chromium internal objects.

```ts
interface BrowserCapabilities {
  projects: ProjectBrowserAPI;
  tabs: TabAPI;
  views: ViewAPI;
  routing: RoutingAPI;
  profiles: ProfileAPI;
  downloads: DownloadAPI;
  history: HistoryAPI;
  permissions: BrowserPermissionAPI;
  runners: BrowserRunAPI;
}
```

Example operation:

```ts
await browser.tabs.open({
  projectId,
  resourceId,
  disposition: "split-right",
});
```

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
- command bar;
- first-class Project state;
- profile/container binding;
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
- memory and attention;
- agent UI primitives;
- design system;
- billing and account;
- telemetry schemas.

Keep host-specific:

- manifests and permission requests;
- browser lifecycle;
- native chrome and omnibox;
- tab/split implementation;
- profile and storage partitions;
- updater, signing, crash reporting;
- browser importer and enterprise policy.

## Built-in application strategy

Dunton Browser can bundle the shared application as a component extension or equivalent privileged web application, backed by custom browser services. This preserves React/TypeScript velocity without exposing all Chromium internals to product code.

## Degradation principle

The extension should not visually fake browser chrome. Chrome owns its tabs, address bar, vertical-tab strip, split UI, and profiles. Dunton for Chrome owns Projects, resources, intelligence, local files, and agent workflows around those primitives.
