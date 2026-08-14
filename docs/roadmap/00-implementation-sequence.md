---
surface: platform
---

# Implementation sequence

## Phase 0 — Product and format foundation

- finalize Project terminology;
- test the Profile/Project/View/Run model with clickable prototypes;
- implement DPPS v0.1 schemas and migration framework;
- create a local CLI that initializes, validates, imports, and exports Projects;
- decide brand only after clearance.

## Phase 1 — Dunton for Chrome: Project semantics

- **MVP scaffold (2026-08-13):** loadable MV3 side panel and New Tab Project
  Home; explicit current-page and selected-tab capture; local portable Project
  store; window-to-Project binding; Working Set restore; Native Messaging
  protocol. Automated Runtime and protocol validation pass. The companion
  installer now derives a stable unpacked extension ID and can dry-run or write
  narrow registrations for recognized installed Chromium browsers; per-browser
  side-panel compatibility remains a manual gate.
- **Scope addition (2026-08-13):** the HUD overlay is in MVP scope as the
  primary presentation surface (wedge-rederivation decisions.md); not yet in
  the scaffold.
- extension shell with the HUD overlay as the primary surface, plus the
  persistent side panel;
- Project switcher and new-tab Project Home;
- map Projects to tab groups/windows;
- Resource-versus-Tab separation;
- web capture with provenance;
- deterministic routing rules;
- re-entry brief;
- Attention Inbox;
- local portable Project store without broad agent automation.

## Phase 2 — Native Dunton Runtime

- **MVP scaffold (2026-08-13):** Native Messaging host and an installer that
  allows one or more exact extension origins, including a stable unpacked
  development identity. It discovers recognized browser applications without
  reading profiles and supports a dry-run before per-user registration. The
  Runtime writes local DPPS-compatible folders and device-only view bindings
  without opening a listening port.
- Package this installer as first-run Dunton Desktop onboarding; retain
  browser-approved extension installation and a visible Runtime pairing state.
- Native Messaging installer and handshake;
- root attachment and capability policies;
- local file search and previews;
- file watching, hashing, and revisions;
- Project-aware downloads;
- keychain references;
- import/export and schema validation;
- optional encrypted sync foundation.

## Phase 3 — First isolated Run

- Codex structured adapter;
- Git worktree creation;
- Run event stream and status;
- permission broker;
- file diff and artifact review;
- partial Project merge;
- durable Run resumption.
- cited research-synthesis Run over captured web Resources (sweep/compare) with per-claim citations;
- establish the Project-context picker and review contract that later supports
  Project Briefs, declarative Skills, and Connections → Bindings → Run Grants.

## Phase 4 — Multi-runtime gateway

- Claude structured adapter;
- OpenCode V2 pinned adapter;
- common Run protocol;
- MCP client/server;
- provider instruction projections;
- explicit import of provider outputs;
- ACP experimental adapter.

## Phase 5 — Private Dunton Browser

- prove the `BrowserHost` contract with a browser-first shell before any large
  Chromium fork;
- Chromium build and update pipeline;
- custom vertical Project sidebar;
- command bar;
- profile/project binding;
- native splits and Working Sets;
- smart link routing;
- project-aware history and downloads;
- component Dunton application;
- Chrome extension migration/import.

## Phase 6 — Browser Runs and automation

- isolated browser contexts;
- event-driven automations;
- Live Resources;
- Project monitors;
- multiple Worker Runs;
- Skills and hooks;
- external action staging;
- browser diff/replay.
- synthesis delta, countercase, source-health classification, and decision revisit surfacing;
- typed Project Brief, Report, and Deck Artifact flows;
- snapshot Project Shares and derived Outposts only after a versioned DPPS
  Change Set and receipt model exists.

## Phase 7 — Collaboration and remote execution

- encrypted multi-device sync;
- shared Project entities;
- team policy and provider gateway;
- Herdr connector;
- Conductor or other remote executor;
- mobile/remote Run review;
- enterprise audit and retention.

## Long-horizon — Forgehouse and Crafts

Only after the previous phases have established stable Project ownership,
capability grants, audit/review, portable-format migrations, and
Project-composition semantics:

- Forgehouse catalog and declarative Craft authoring;
- direct Project Craft use and conditional Profile adapter grants;
- Craft revision rollout, rollback, import review, and data disposal;
- bounded Author Runs that can propose, but never self-install, Crafts.

## Gates

Do not make the independent browser the primary business until the extension demonstrates:

- repeated Project creation and resumption;
- meaningful reduction in manual organization;
- demand for native routing, identity, and tab lifecycle;
- trust in local-file connectivity;
- useful reviewed agent Runs;
- users willing to set a browser beta as default.
