---
title: Provider workspace APIs and anchor viability
type: strategic-research-note
app: dunton
status: awaiting-rfc-decision
completed: 2026-08-20
tags: [research, integrations, bindings, anchors, notion, slack, linear, chatgpt, claude]
---

# Provider workspace APIs and anchor viability

Verification pass for the capability claims asserted in
[brainstorm 15 — external workspace anchors under Projects](../brainstorming/15-external-workspace-anchors-under-projects.md).
All facts checked 2026-08-20 against official vendor documentation unless
marked otherwise. Verification levels: **VERIFIED** (official docs/schema),
**OBSERVED** (community/press/product inspection), **UNVERIFIED** (could not
be confirmed this pass).

> **Disposition:** awaiting a provider-anchor RFC. The findings below do not
> create accepted product scope or a delivery charter. The
> [research ledger](README.md#open-research-to-contract-work) owns the handoff.

## Executive call

The anchor model survives verification, with corrections:

1. **The provisioning matrix holds, upgraded for Slack.** Notion, Linear, and
   Slack all offer full official create/list/rename/archive APIs for their
   natural anchor units. Slack is a full ✓, not "partial" as brainstorm 15
   guessed. ChatGPT and consumer Claude remain ✗ — manual bind only.
2. **Drop "teamspace" from Notion's anchor kinds.** Teamspaces are not
   API-addressable objects. Notion anchors are **page subtree** and
   **database**; a workspace-level bind is display-only, not API-verifiable.
3. **Claude is the best consumer-AI recognition target; ChatGPT the worst.**
   `claude.ai/project/{uuid}` is officially documented as a stable deep-link
   shape. ChatGPT's project URL shape is entirely undocumented (OBSERVED
   `g-p-` prefix only) and must be treated as adapter-updatable data, never a
   hard-coded pattern.
4. **URL-based recognition cannot associate a conversation with its
   project** on either AI provider: Claude chats live at
   `claude.ai/chat/{uuid}` with no project nesting; ChatGPT chats at
   `chatgpt.com/c/{id}`. Anchor recognition covers the container's home
   surface; conversation membership needs explicit capture (which ADR-0017's
   conversation Resources already model with their own locators).
5. **Both AI vendors' terms bar automated extraction.** The recognition
   contract must stay strictly on the safe side: local URL matching on the
   person's own navigation, no DOM scraping, no automated navigation, no
   server-side fetching of consumer surfaces. This hardens brainstorm 15's
   "awareness, not action" stance into a compliance requirement, not just a
   UX preference.
6. **The pairing state machine gains one event from reality:** Slack channel
   IDs — otherwise stable — change permanently when a private channel
   converts to Slack Connect (`channel_id_changed`). "Locator changed" is a
   real drift cause; repair must support locator migration, not just rename
   acceptance.

## Per-provider findings

### Notion

- Hierarchy: workspace → teamspace → page → database (data source) → blocks.
  **Teamspaces are UI-only; no API parent type exists for them** (VERIFIED by
  omission in `POST /v1/pages` parent shapes).
- List: no dedicated endpoint; `POST /v1/search` (empty query) returns
  everything shared with the integration — listing is scoped by what the
  person shared, not the workspace. VERIFIED.
- Create: `POST /v1/pages` (parent: page, database, data source, or
  `workspace: true`), `POST /v1/databases`. Rename/archive:
  `PATCH /v1/pages/{id}` (`properties` title, `is_archived`, `in_trash`).
  VERIFIED.
- Locator: UUID (32 hex, hyphenated 8-4-4-4-12). Stability across
  rename/move: UNVERIFIED in docs, though the URL slug absorbs renames.
- URL: `https://www.notion.so/{slug}/{32-hex-id}` — trailing 32-hex ID is
  mechanically extractable. VERIFIED. Good recognition target.
- Auth: capability-based (read/update/insert content), not OAuth scopes.
- Change events: webhooks in public beta since API v2026-03-01 (May 2026):
  `page.created`, `page.content_updated`, `page.locked`,
  `database.schema_updated`. Archive/delete/move event coverage: UNVERIFIED.

### Slack

- Hierarchy: Enterprise Grid org → workspace (team) → conversation; one
  Conversations API for public/private channels, DMs, MPDMs. VERIFIED.
- Full lifecycle: `conversations.list` / `.info` / `.create` / `.rename` /
  `.archive`. VERIFIED.
- Locator: channel `C…`/`G…` + team `T…` IDs. Stable across rename
  (VERIFIED via `channel_rename` payload) **except** private→Slack Connect
  conversion, which permanently changes the ID (`channel_id_changed`,
  VERIFIED). Pairing repair must handle locator migration.
- URL: `app.slack.com/client/{TEAM_ID}/{CHANNEL_ID}` — both IDs are literal
  path segments. VERIFIED. Excellent recognition target.
- Auth: read `channels:read`/`groups:read`; manage `channels:manage` +
  `groups:write` (bot) or `channels:write` + `groups:write` (user).
- Change events: first-class Events API coverage — `channel_rename`,
  `channel_archive`, `channel_deleted`, `channel_created`,
  `channel_id_changed`. VERIFIED. Best drift-detection story of the five.

### Linear

- Hierarchy: workspace → team (`key`, e.g. ENG) → project / initiative →
  issue. Verified against Linear's own open-source GraphQL schema
  (`github.com/linear/linear`, the production SDL) — more authoritative than
  prose docs.
- Full lifecycle: `Query.projects/teams/initiatives`, `projectCreate`,
  `projectUpdate` (rename), `projectDelete` (trashes, restorable;
  `projectArchive` is deprecated), `projectUnarchive`. VERIFIED.
- Locator: permanent `id` (UUID) plus `slugId` — the short URL identifier,
  also accepted anywhere an `id` argument is expected. VERIFIED.
- URL: the API returns a ready `url: String!` field per project/initiative —
  adapters should store the API-returned URL rather than derive one. The
  literal concatenation pattern is UNVERIFIED, but unnecessary given the
  field. VERIFIED (field), UNVERIFIED (string shape).
- Auth: OAuth scopes `read` (default), `write`, `admin` (webhook
  management); no project-granular scope.
- Change events: webhooks support Projects and Initiatives as resource
  types (admin-scoped). Rename-vs-archive payload distinction: UNVERIFIED.

### ChatGPT Projects (chatgpt.com)

- **No official API over consumer/Team Projects.** VERIFIED by absence
  across help.openai.com and platform announcements. The Enterprise
  **Compliance API** exports conversations/files/metadata read-only for
  eDiscovery; whether Projects appear as a distinct object in its schema is
  UNVERIFIED.
- URL shape: chats `chatgpt.com/c/{id}`; projects appear to use
  `chatgpt.com/g/g-p-{id}-{slug}` distinguishing them from custom GPTs
  (`g-{id}`) — **OBSERVED only; no official documentation found.** Rename
  stability of the ID: UNVERIFIED.
- Export: settings export (ZIP, `conversations.json`) does **not** preserve
  project hierarchy per community consensus — OBSERVED, no official
  statement.
- MCP connectors are live for ChatGPT (since ~April 2026) but nothing found
  exposes Project containers to third parties — absence of evidence.
- ToS: OpenAI Terms of Use bar automated/programmatic extraction outside the
  API ("scraping, web harvesting, or web data extraction") — VERIFIED via
  snippet (live page fetch was bot-blocked this pass).

### Claude Projects (claude.ai)

- **No official API over consumer/Team/Enterprise Projects.** The Admin API
  manages org members/workspaces (Console-side, not claude.ai Projects); the
  Enterprise Analytics API is usage metrics only. VERIFIED that both exist
  and that neither covers Project objects.
- URL shape: `claude.ai/project/{uuid}` and `claude.ai/chat/{uuid}` are
  **officially documented deep-link shapes** (support.claude.com). VERIFIED.
  UUID stability across rename: OBSERVED/inferred, not explicitly stated.
- **Chat URLs do not nest the project ID** — the two forms are structurally
  independent, so project membership of a conversation is not derivable from
  its URL. VERIFIED gap (by the documented shapes themselves).
- Export: official account export includes `conversations.json` (VERIFIED);
  whether project→conversation linkage survives is contested in secondary
  sources — UNVERIFIED either way.
- Projects reached the free tier Feb 2026 (OBSERVED). Connector/MCP
  expansion through 2026 does not expose Project containers — absence of
  evidence.
- ToS: Anthropic Consumer Terms §3 bar crawling/scraping and "access…
  through automated or non-human means" outside an API key or explicit
  permission — VERIFIED, fetched directly.

## Consequences for the anchor design

| Provider | Anchor kind(s) | Bind | List | Provision | Rename-propagate | URL recognition | Drift detection |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Notion | page subtree, database | API picker or URL paste | shared-scope search | ✓ | ✓ | ✓ (trailing 32-hex) | webhooks (beta) + on-visit |
| Slack | channel | API picker | ✓ | ✓ | ✓ | ✓ (T/C path IDs) | Events API (best-in-class) |
| Linear | project, initiative, team | API picker | ✓ | ✓ | ✓ | ✓ (API-returned URL) | webhooks + on-visit |
| ChatGPT | project | **manual URL paste only** | ✗ | ✗ (guided manual) | ✗ | weak (OBSERVED pattern, adapter-updatable) | on-visit only |
| Claude | project | **manual URL paste only** | ✗ | ✗ (guided manual) | ✗ | ✓ (documented `/project/{uuid}`) | on-visit only |

Design consequences to carry into the RFC:

1. **Recognition patterns are adapter data, not code.** ChatGPT's shape is
   undocumented and may change; patterns must be updatable (and visible to
   the person) without a product release.
2. **The recognition contract gains a compliance clause.** Local URL matching
   on human navigation only; no DOM reading, no automated visits, no
   server-side fetching of consumer AI surfaces. This is now grounded in
   both vendors' terms, not only in Dunton's own taste.
3. **Conversation membership stays a capture concern.** No provider's URL
   scheme lets recognition attribute a conversation to its container; the
   existing ADR-0017 conversation-Resource path is the right and only
   mechanism.
4. **Pairing repair needs locator migration** (Slack `channel_id_changed`),
   not just rename acceptance.
5. **Event-driven drift detection is available for the three SaaS
   providers** — v1's on-visit + periodic stance can stay, but the RFC
   should leave room for webhook-fed verification later (Slack first).
6. **Notion listing is share-scoped.** "Browse your workspace" pickers will
   only see what the person shared with the integration — the connect flow
   must communicate this or fall back to URL paste.

## Revalidation triggers

Per [REVALIDATION.md](REVALIDATION.md), recheck before implementation:

- ChatGPT project URL shape (UNVERIFIED; a logged-in manual check settles it
  in seconds).
- Notion webhook event coverage for archive/delete/move (beta surface,
  changing).
- Claude export project-linkage (contested; test with a real export).
- Notion/Claude locator stability across rename (both inferred, not
  documented).

## Sources

Accessed 2026-08-20. Registered in [SOURCES.md](SOURCES.md) § Provider
workspace APIs.

- Notion: developers.notion.com — post-page, create-a-database, patch-page,
  post-search, capabilities, webhooks references.
- Slack: docs.slack.dev — conversations.create/.list/.info/.rename/.archive,
  events channel_rename, channel_id_changed.
- Linear: linear.app/developers (webhooks, oauth-2-0-authentication,
  graphql); github.com/linear/linear `schema.graphql` (official production
  SDL, MIT).
- OpenAI: help.openai.com articles 9261474 (Compliance API), 10169521
  (Projects); openai.com/index/new-tools-for-chatgpt-enterprise;
  openai.com/policies/row-terms-of-use (snippet-verified).
- Anthropic: support.claude.com articles 14729294 (deep links), 9450526
  (data export); platform.claude.com/docs admin-api, workspaces;
  anthropic.com/legal/consumer-terms.
