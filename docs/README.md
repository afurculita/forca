# Dunton

> **The user is not browsing a collection of pages. The user is trying to accomplish something over days, weeks, or months. Dunton should remember and operate on that something.**

Dunton is a working concept for a **project-native Chromium browser and Chrome extension**. It treats tabs as temporary views into durable work rather than as the work itself. A Dunton Project can span web pages, local files, repositories, connected services, conversations, decisions, automations, and agent runs.

Its strategic bet is a browser-familiar place to move among long-lived
Projects—rather than a set of isolated AI chats or app workspaces—without
giving up local files or reviewable agent execution.

This folder captures the product brainstorming, architectural decisions, implementation plan, and the first draft of the **Dunton Portable Project Specification (DPPS) v0.1**.

## Start here

Choose the path matching the question:

- **What is Dunton?** Read [`DUNTON.md`](DUNTON.md),
  [`soul/README.md`](soul/README.md), [`BRAND.md`](BRAND.md), and
  [`GLOSSARY.md`](GLOSSARY.md).
- **What is accepted?** Read [`decisions/README.md`](decisions/README.md), then
  the relevant ADR. RFCs are review history, not parallel authority.
- **How should it behave?** Start at [`product/README.md`](product/README.md),
  then read the matching architecture document.
- **What ships next?** Read [`features/README.md`](features/README.md) and
  [`STATUS.md`](STATUS.md). The feature index owns order; the status ledger
  owns docs-versus-code truth.
- **What evidence exists?** Read [`research/README.md`](research/README.md).
  Research only becomes binding through an explicit downstream contract.
- **What is the portable format?** Read
  [`specs/dpps-v0.1/README.md`](specs/dpps-v0.1/README.md).
- **What should a host render?** Use the applicable
  [`sitemap/extension/`](sitemap/extension/) or
  [`sitemap/browser/`](sitemap/browser/) state catalog plus the current feature
  contract.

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

From the app root, run all documentation and contract checks with:

```bash
npm run check
```

Run `npm run validate:dpps` separately when changing the portable format; its
wrapper provisions the pinned Python validator dependencies in an isolated
temporary environment on first use.

The validator checks JSON schemas, NDJSON records, YAML automations, package invariants, and forbidden absolute paths in portable records.
