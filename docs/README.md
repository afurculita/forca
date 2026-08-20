# Dunton

> **The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.**

Dunton is a working concept for a **project-native Chromium browser and Chrome extension**. It treats tabs as temporary views into durable work rather than as the work itself. A Dunton Project can span web pages, local files, repositories, connected services, conversations, decisions, automations, and agent runs.

Its strategic bet is a browser-familiar place to move among long-lived
Projects—rather than a set of isolated AI chats or app workspaces—without
giving up local files or reviewable agent execution.

This folder captures the product brainstorming, architectural decisions, implementation plan, and the first draft of the **Dunton Portable Project Specification (DPPS) v0.1**.

## Start here

1. [`DUNTON.md`](DUNTON.md) — project constitution and current product thesis.
2. [`soul/README.md`](soul/README.md) — the soul: what Dunton believes about the future of the desktop web (W-01…W-08), and the forks where it could be wrong (F-01, F-02).
3. [`BRAND.md`](BRAND.md) — platform-wide creative-direction north star.
4. [`brainstorming/00-executive-synthesis.md`](brainstorming/00-executive-synthesis.md) — concise synthesis of the entire discussion.
5. [`architecture/00-system-overview.md`](architecture/00-system-overview.md) — proposed technical architecture.
6. [`architecture/07-browser-first-platform.md`](architecture/07-browser-first-platform.md) — browser-first host, UI, and Runtime boundary.
7. [`decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md`](decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md) — Desktop companion, browser install, and Runtime pairing.
8. [`product/08-dunton-for-chrome-mvp.md`](product/08-dunton-for-chrome-mvp.md) — explicit extension MVP boundary.
9. [`decisions/README.md`](decisions/README.md) — accepted decisions and open consequences.
10. [`specs/dpps-v0.1/README.md`](specs/dpps-v0.1/README.md) — portable project specification.
11. [`roadmap/00-implementation-sequence.md`](roadmap/00-implementation-sequence.md) — recommended build order.
12. [`features/README.md`](features/README.md) — dependency-ordered implementation work.
13. [`GLOSSARY.md`](GLOSSARY.md) — canonical terminology.
14. [`product/07-feature-backlog.md`](product/07-feature-backlog.md) — consolidated product inventory.
15. [`product/09-browser-contexts-and-routing.md`](product/09-browser-contexts-and-routing.md) — proposed browser-only named browsing spaces, Profile isolation, identity-stable Windows, and safe link-routing experience.
16. [`features/glance/README.md`](features/glance/README.md) — proposed browser-only temporary live-link handoff, promotion, and archive behavior.
17. [`product/10-outcome-led-project-home.md`](product/10-outcome-led-project-home.md) — outcome-led work products, Forgehouse, and the simple vocabulary for sharing and experiments.
18. [`architecture/09-project-composition.md`](architecture/09-project-composition.md) — explicit Project Shares, Outposts, and Change Sets.
19. [`architecture/10-context-and-capability-layers.md`](architecture/10-context-and-capability-layers.md) — Connections, memory, Quick actions, Skills, Crafts, and Run Grants.
20. [`architecture/11-site-lenses.md`](architecture/11-site-lenses.md) — later, explicit source-anchored reading and navigation adapters for supported sites.
21. [`product/11-project-workbench.md`](product/11-project-workbench.md) — shared Project workbench copilot across the Browser and Chrome extension.
22. [`product/12-project-knowledge.md`](product/12-project-knowledge.md) — Project-scoped knowledge library, low-friction intake, and reviewable automation.
23. [`decisions/ADR-0019-scoped-knowledge-domains-and-publication.md`](decisions/ADR-0019-scoped-knowledge-domains-and-publication.md) — Organization, Team, and Project knowledge ownership, explicit Links, and reviewable release publication.
24. [`architecture/12-knowledge-domains-and-publication.md`](architecture/12-knowledge-domains-and-publication.md) — control-plane, ownership, Link, publication, and context-flow architecture.
25. [`product/13-scoped-knowledge-domains.md`](product/13-scoped-knowledge-domains.md) — later shared Knowledge Library model for Organization, Team, and Project work.
26. [`decisions/ADR-0020-portable-interchange-and-destination-projections.md`](decisions/ADR-0020-portable-interchange-and-destination-projections.md) — package-first portability and explicit external destinations.
27. [`architecture/13-portable-interchange-and-destination-projections.md`](architecture/13-portable-interchange-and-destination-projections.md) — adapter, mapping, receipt, drift, conflict, and DPPS evolution model.
28. [`product/14-project-export-and-sync-destinations.md`](product/14-project-export-and-sync-destinations.md) — export, mirror, import, and Notion/destination experience.
29. [`decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md`](decisions/ADR-0021-knowledge-aware-command-box-and-reviewed-changes.md) — a Project-bound command box for local recall, reviewed knowledge changes, and Thread/Run handoff.
30. [`architecture/14-knowledge-aware-command-surface.md`](architecture/14-knowledge-aware-command-surface.md) — command modes, context selection, conversational Thread lifecycle, and typed change preparation.

## Folder map

```text
docs/
├── DUNTON.md                  Canonical product constitution
├── BRAND.md                   Platform-wide creative-direction north star
├── STATUS.md                  Current stage, docs-vs-code ledger, open decisions
├── GLOSSARY.md                Canonical terminology
├── soul/                     Worldview: the future of the desktop web, theses (W-xx), strategic forks (F-xx)
├── brainstorming/             Structured synthesis of the conversation
├── architecture/              Technical architecture and domain model
├── decisions/                 Architecture decision records
├── product/                   Product and interaction specifications
├── roadmap/                   Delivery sequence, metrics, and risks
├── research/                  Bibliography, revalidation notes, research rounds
├── sitemap/                   Per-surface state catalogs, recovery matrices, and page briefs
│   ├── extension/             Dunton for Chrome
│   └── browser/               Dunton Browser
├── features/                  Delivery charters, discovery, PRDs, and issue breakdowns
├── plans/                     Dated execution plans
├── design-system/             Design-system context and canvas guides
├── archive/                   Superseded material retained for provenance
└── specs/dpps-v0.1/           Portable Project Specification, schemas, examples
```

The earlier research-copilot wedge (Sweep, Notion Briefs, HUD) is preserved in
[archive/research-copilot/](archive/research-copilot/) as historical source
material. It is not current architecture or an implementation plan; the
platform corpus wins where it differs.

## Status

- **Product status:** exploration and architecture definition.
- **Specification status:** DPPS v0.1 is a draft suitable for prototyping, not yet a compatibility promise.
- **Brand status:** “Dunton” is a working name until trademark, domain, and store-name clearance is completed.
- **Engine direction:** Chromium.
- **Delivery surfaces:** one shared platform exposed through Dunton Browser and Dunton for Chrome.

## Non-negotiable principles

- The **Project**, not the provider conversation, is the durable unit of work.
- The user owns portable, inspectable project state.
- Web pages and local files are first-class resources in the same project graph.
- Profiles, Projects, Views, and Runs are separate concepts.
- Context crosses Project boundaries only through an explicit Share or selected
  Run Grant; connected accounts are never ambient agent context.
- The resident agent is a **Steward**; consequential execution happens in reviewable, isolated Runs.
- Local read permission and cloud-egress permission are separate capabilities.
- ChatGPT, Claude, Codex, OpenCode, and other providers are replaceable projections or executors—not canonical stores.
- A lossless portable Project package is always the exit path; Notion and other
  external destinations are explicit mappings with visible scope, fidelity,
  review, receipts, and recovery—not hidden second sources of truth.
- The canonical Project folder is an Open Project Vault: ordinary local tools
  can work on declared human files, while Dunton reconciles changes without
  turning file text into policy, agent authority, or hidden cloud sync.
- Ordinary browsing must remain simpler and calmer than the underlying system.

## Validation

Validate the included DPPS examples with:

```bash
python3 specs/dpps-v0.1/tools/validate_dpps.py specs/dpps-v0.1/examples/minimal
```

(or `bun run validate:dpps` from the app root, which validates both bundled
examples).

The validator checks JSON schemas, NDJSON records, YAML automations, package invariants, and forbidden absolute paths in portable records.
