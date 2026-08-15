# Dunton

> **The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.**

Dunton is a working concept for a **project-native Chromium browser and Chrome extension**. It treats tabs as temporary views into durable work rather than as the work itself. A Dunton Project can span web pages, local files, repositories, connected services, conversations, decisions, automations, and agent runs.

Its strategic bet is a browser-familiar place to move among long-lived
Projects—rather than a set of isolated AI chats or app workspaces—without
giving up local files or reviewable agent execution.

This folder captures the product brainstorming, architectural decisions, implementation plan, and the first draft of the **Dunton Portable Project Specification (DPPS) v0.1**.

## Start here

1. [`DUNTON.md`](DUNTON.md) — project constitution and current product thesis.
2. [`BRAND.md`](BRAND.md) — platform-wide creative-direction north star.
3. [`brainstorming/00-executive-synthesis.md`](brainstorming/00-executive-synthesis.md) — concise synthesis of the entire discussion.
4. [`architecture/00-system-overview.md`](architecture/00-system-overview.md) — proposed technical architecture.
5. [`architecture/07-browser-first-platform.md`](architecture/07-browser-first-platform.md) — browser-first host, UI, and Runtime boundary.
6. [`decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md`](decisions/ADR-0011-desktop-companion-installation-and-extension-pairing.md) — Desktop companion, browser install, and Runtime pairing.
7. [`product/08-dunton-for-chrome-mvp.md`](product/08-dunton-for-chrome-mvp.md) — explicit extension MVP boundary.
8. [`decisions/README.md`](decisions/README.md) — accepted decisions and open consequences.
9. [`specs/dpps-v0.1/README.md`](specs/dpps-v0.1/README.md) — portable project specification.
10. [`roadmap/00-implementation-sequence.md`](roadmap/00-implementation-sequence.md) — recommended build order.
11. [`features/README.md`](features/README.md) — dependency-ordered implementation work.
12. [`GLOSSARY.md`](GLOSSARY.md) — canonical terminology.
13. [`product/07-feature-backlog.md`](product/07-feature-backlog.md) — consolidated product inventory.
14. [`product/09-browser-contexts-and-routing.md`](product/09-browser-contexts-and-routing.md) — proposed browser-only Profile Binding, context, and safe link-routing experience.
15. [`features/glance/README.md`](features/glance/README.md) — proposed browser-only temporary link handoff, preview, promotion, and archive behavior.
16. [`product/10-outcome-led-project-home.md`](product/10-outcome-led-project-home.md) — outcome-led work products, Forgehouse, and the simple vocabulary for sharing and experiments.
17. [`architecture/09-project-composition.md`](architecture/09-project-composition.md) — explicit Project Shares, Outposts, and Change Sets.
18. [`architecture/10-context-and-capability-layers.md`](architecture/10-context-and-capability-layers.md) — Connections, memory, Quick actions, Skills, Crafts, and Run Grants.
19. [`architecture/11-site-lenses.md`](architecture/11-site-lenses.md) — later, explicit source-anchored reading and navigation adapters for supported sites.

## Folder map

```text
docs/
├── DUNTON.md                  Canonical product constitution
├── BRAND.md                   Platform-wide creative-direction north star
├── STATUS.md                  Current stage, docs-vs-code ledger, open decisions
├── GLOSSARY.md                Canonical terminology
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
- Ordinary browsing must remain simpler and calmer than the underlying system.

## Validation

Validate the included DPPS examples with:

```bash
python3 specs/dpps-v0.1/tools/validate_dpps.py specs/dpps-v0.1/examples/minimal
```

(or `bun run validate:dpps` from the app root, which validates both bundled
examples).

The validator checks JSON schemas, NDJSON records, YAML automations, package invariants, and forbidden absolute paths in portable records.
