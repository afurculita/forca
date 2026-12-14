# Browser base and two-surface strategy

## Chosen engine direction

Dunton should use Chromium to preserve Chrome-class web compatibility, Chrome extensions, DevTools, browser automation, and familiar development workflows.

The product is not “based on Google Chrome” in the distributable sense. It is a Chromium derivative with its own brand, services, sync, updater, permissions, and product layer.

## Why not Firefox for Dunton

Firefox is attractive for small teams because its UI is deeply customizable and gives a clear non-Chromium identity. Zen demonstrates high product innovation per engineer.

Dunton’s intended users, however, include developers and technical builders who depend on:

- Chromium DevTools behavior;
- Chrome-only or Chrome-first extensions;
- Chromium-compatible web applications;
- existing Chrome development habits;
- enterprise and authentication extensions;
- minimal relearning when switching browsers.

For this product, compatibility and migration leverage outweigh the ideological differentiation of Gecko.

## One platform, two surfaces

### Dunton for Chrome

Purpose:

- acquire users with little switching cost;
- validate Projects, memory, local files, and agent workflows;
- remain a useful product for users who must stay in Chrome, Edge, or Brave;
- reveal which browser-exclusive limitations matter enough to justify Dunton Browser.

Likely capabilities:

- persistent side panel;
- new-tab Project home;
- project resource capture;
- mapping Projects to tab groups and/or windows;
- cross-tab search and context;
- project-scoped memory;
- smart routing suggestions and explicit rules;
- Native Messaging to Dunton Runtime;
- local files, Git, agent Runs, and portable export;
- re-entry briefs and attention inbox.

Constraints:

- cannot replace browser chrome or the omnibox;
- cannot own native tab layout;
- cannot create first-class per-Project cookie stores;
- cannot fully intercept link routing and session lifecycle;
- cannot implement complete browser-level permissions;
- cannot safely mix broad agent execution with the user’s primary session without a separate Runner.

### Dunton Browser

Purpose:

- make Projects browser primitives;
- deliver Arc-quality switching and visual continuity;
- own profiles, routing, splits, sidebar, command bar, tab lifecycle, downloads, history, agent isolation, and browser permissions;
- provide the long-term product moat.

## Shared platform

Both surfaces should share:

- project domain models;
- portable storage;
- local Runtime;
- sync and account;
- memory and source graph;
- commands and skills;
- agent gateway;
- billing and policy;
- most UI components;
- telemetry and audit schemas.

They should have separate host adapters. The extension uses standard Chrome APIs. Dunton Browser exposes privileged Project APIs through a built-in component application or equivalent browser service boundary.

## Brand strategy

Use one brand initially:

- Dunton Browser
- Dunton for Chrome
- Dunton Pro
- Dunton Teams

Separate names would fragment trust and acquisition unless the products later develop materially different audiences or promises.

“Dunton” remains a working name pending legal and market clearance.
