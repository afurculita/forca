---
title: Dunton
product: Dunton
ecosystem: standalone
vertical: browser-platform
folder: apps/dunton
status: scaffolded
stack: [mv3-extension, native-runtime, chromium, dpps]
tags: [app, standalone, browser-platform, scaffolded]
---

Dunton is a project-native browser platform: a Chromium browser and browser
extension in which every ongoing effort has its own context, memory, resources,
identities, automations, local files, and resident agent. A tab is not the
work — a tab is one temporary view into the work.

## Overview

- **Goal:** make re-entry into dormant work fast; the Project, not the tab, is
  the durable unit.
- **Surfaces:** one platform, two surfaces — **Dunton for Chrome** (MV3
  extension, low-friction wedge) and **Dunton Browser** (first-party Chromium,
  later).
- **Format:** Projects live in the portable, local-first **DPPS** folder/package
  format ([docs/specs/dpps-v0.1/](docs/specs/dpps-v0.1/)). The Project folder is
  designed to become an open, editable Vault for ordinary local tools; no
  provider owns canonical state.
- **Current state:** Dunton for Chrome MVP scaffold plus Native Messaging
  Runtime host are implemented; see the docs-vs-code ledger in
  [docs/STATUS.md](docs/STATUS.md).

## Key Files & Directories

| Path | Purpose |
| --- | --- |
| [docs/DUNTON.md](docs/DUNTON.md) | Product constitution — thesis, object model, principles, definition of done |
| [docs/STATUS.md](docs/STATUS.md) | Current stage, docs-vs-code ledger, open decisions |
| [docs/architecture/](docs/architecture/) | System overview, local Runtime, agent gateway, security, browser-first platform |
| [docs/decisions/](docs/decisions/) | Accepted and proposed architecture decisions |
| [docs/roadmap/](docs/roadmap/) | Implementation sequence, success metrics, risks |
| [docs/specs/dpps-v0.1/](docs/specs/dpps-v0.1/) | Dunton Portable Project Specification (draft) |
| [docs/sitemap/](docs/sitemap/) | Per-surface state catalogs and page briefs — [extension/](docs/sitemap/extension/) and [browser/](docs/sitemap/browser/), each with its own state contract |
| [docs/features/README.md](docs/features/README.md) | Dependency-ordered delivery charters, discovery, PRDs, and issue breakdowns |
| [docs/research/](docs/research/) | Competitive research rounds, sources, product matrix |
| [docs/archive/research-copilot/](docs/archive/research-copilot/) | Superseded research-copilot wedge documents and provenance |
| [apps/](apps/) | Implementation surfaces: extension, runtime, browser boundary |
| [packages/](packages/) | protocol, project-store, runtime-core, installer, browser-contracts, ui/domain stubs |
| [WORKLOG.md](WORKLOG.md) | Session-by-session product record |

## Wedge-era documents

The earlier research-copilot wedge (Sweep, Notion Briefs, HUD) is preserved in
[docs/archive/research-copilot/](docs/archive/research-copilot/) for provenance
and feature re-derivation. It is not current architecture or an implementation
plan; [docs/DUNTON.md](docs/DUNTON.md) and the ADRs are authoritative.

## Strategic Context

→ [projects/standalone/README.md](../../projects/standalone/README.md) — Standalone
apps ecosystem
