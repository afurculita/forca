# Dunton shared Project UI

This package will contain host-neutral Project surfaces and visual primitives:
Project Home, Project switcher, central workbench/HUD, Project Knowledge
Library/review inbox, a later command-style Find/Change/Ask intent surface,
explicit capture/context selection, Resource cards,
Working Set, re-entry brief, scoped Run review, health/activity, capability
prompts, and later Organization/Team Knowledge Domain search/publication
review and portable export/Destination Binding plan/receipt surfaces. It must not
implement a browser tab strip, omnibox, profile picker, or any direct Chromium
integration.

Both hosts consume the same Project-surface contract. Dunton for Chrome mounts
it through side-panel, New Tab, and user-invoked HUD adapters; Dunton Browser
mounts it through native chrome and direct Runtime IPC. A host adapter may add
browser-native placement and capability but may not create a second Project
store, expose raw tab/Profile/page objects, or weaken consent, receipt, and
recovery semantics.

The Browser may mount that command surface in native chrome; Chrome mounts the
same semantic request through Project Home, side panel, or an invoked HUD. It
does not make the shared package an omnibox, tab strip, or hidden chat store.

The initial contract lives in
[`src/project-surface-contracts.ts`](src/project-surface-contracts.ts). It is a
draft seam, not a replacement for the existing Runtime protocol or a browser
implementation.

The MVP side panel is deliberately standalone HTML/CSS/JS so it can be loaded
without a build tool. Its interaction model is the seed for this package, not a
permanent implementation constraint.
