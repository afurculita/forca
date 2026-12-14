---
surface: historical-wedge
title: Historical — Dunton Research Copilot Wedge Architecture
type: architecture
app: dunton
ecosystem: standalone
status: superseded
archived: 2026-08-14
tags: [architecture, standalone, personal-research]
---

**Original decision date:** 2026-08-07

**Original solution category:** clean & elegant

> **Historical document — superseded.** This records the original
> research-capture wedge for provenance and feature re-derivation. It is not
> normative architecture or an implementation plan.
>
> **Use instead:** [Dunton Project Constitution](../../DUNTON.md),
> [browser-first platform architecture](../../architecture/07-browser-first-platform.md),
> and [wedge re-derivation](../../features/wedge-rederivation/README.md).
>
> **Translation:** Notion Brief → canonical local Dunton Project with optional
> mirror; native companion → Dunton Runtime and Dunton Desktop pairing; typed
> wedge actions → bounded Runs with explicit capability grants; HUD → a shared
> Dunton presentation surface.

## 1. Outcome

Dunton turns active web research into durable, source-linked project knowledge
without leaving the browser.

The first user is a person who keeps separate Arc contexts such as House and
Interviews, uses Notion today, and wants clean research packets that can be
shared with ChatGPT or Claude from a phone or desktop.

Dunton is a personal, desktop-first research copilot. Its first daily-use
wedge is an end-of-session sweep of the current browser window into a selected
Notion Brief:

1. Sweep the current window into an existing Brief.
2. Ask about the current page.
3. Compare a deliberately selected set of tabs.

It is not a general browser agent, web crawler, or autonomous automation tool.

## 2. Product decisions

| Decision | Chosen design |
| --- | --- |
| Browser surface | Docked sidebar by default; user can switch to a floating HUD; use a bottom drawer on narrow pages. |
| Research scope | A user-invoked sweep begins with current-window tabs preselected in a visible source tray; the user can remove any. Other actions begin with the current page and explicit tab additions. |
| Project context | Remember the last project selected for the current browser window; AI may suggest a change, but never changes it silently. |
| AI providers | Dunton remembers the last installed, locally authenticated Codex CLI or Claude Code provider per browser window; the user can change it per request. |
| Companion transport | Native messaging is the first transport. A localhost daemon is considered only after a separate loopback-security spike if native messaging cannot support Arc reliably. |
| Canonical record | Notion. |
| Portable copy | One-way, on-demand Markdown AI brief generated from confirmed Notion content. |
| Core actions | Primary: Sweep this window into an existing Brief. Follow-on: Ask this page; Compare selected tabs; Add to an existing Brief. |
| Write policy | Exact, low-risk source appends may auto-save to the already selected brief. Generated synthesis and any material change require review. |
| Devices | Arc on one Mac is the first target. If Arc cannot support native messaging, Chrome becomes the first supported browser. Phone access is through Notion and exported Markdown briefs. |

### Arc workspace constraint

Standard Chromium extension APIs expose tabs, windows, and tab groups—not the
active Arc Space. Therefore the product must not claim direct Arc Space
detection. It uses a window-bound, last-selected project as its reliable
default and a visible project badge for correction. An early compatibility
spike must verify Arc native messaging and extension behavior on macOS.

Reading Arc's UI through macOS accessibility APIs is intentionally rejected:
it would be a brittle, permission-heavy workaround rather than a supported
integration.

## 3. User experience

### 3.1 Activation and layout

A keyboard shortcut opens the HUD. On a comfortable desktop viewport it opens
as a docked right sidebar, preserving a persistent research thread. The user
can turn it into a compact floating HUD when page width matters. On constrained
pages it becomes a bottom drawer.

The HUD always displays:

- the current project badge, for example **House**;
- the selected or remembered engine, **Codex** or **Claude Code**;
- a source tray showing the current page and explicitly added tabs;
- the current action and any pending save destination.

The project badge defaults to the last project used in this browser window.
The assistant may show a suggested project based on the selected sources, but
the user must explicitly accept it.

For a routine sweep, Dunton also remembers the last Brief and provider used in
that window. The compact starting state can therefore read **12 sources · House
· Kitchen Flooring · Codex** rather than forcing a sequence of pickers. The
source tray remains expandable and editable; an inline **Create Brief** option
appears when no existing Brief fits.

### 3.2 Request flow

1. The user invokes **Sweep this window into Brief** from the HUD or hotkey.
2. Dunton starts with current-window tabs preselected and the remembered Brief
   and provider visible. The user changes them only when needed, or creates a
   Brief inline.
3. The compact state shows source count, origins, and payload/redaction status.
   The user can expand the tray to remove tabs or inspect the bounded payload;
   sensitive content requires explicit review before analysis.
4. The extension sends the bounded, redacted request to the local companion.
5. The companion returns a structured draft: answer, comparison, cited claims,
   open questions, and an optional proposed brief addition.
6. The user confirms generated findings before Dunton appends them to the
   selected Brief.

The sweep returns a cited draft. Generated findings require confirmation before
they are appended to the Brief. **Ask this page** and **Compare selected tabs**
reuse the same source tray, provider choice, and review rules after the sweep
wedge is validated.

Answers distinguish source material from AI-generated text. Each claim links
to its source URL, capture timestamp, and selected excerpt when available.

### 3.3 Write policy

| Action | Behavior |
| --- | --- |
| Append an exact source URL, capture date, selected quote, and user note to the already selected brief | May auto-save. |
| Create or change AI-written summary, recommendation, decision, tags, or open questions | Show a diff and require a specific confirmation. |
| Change project, merge records, update a decision, or overwrite existing content | Show a diff and require a specific confirmation. |
| Delete, move, share, publish, browse further, or run arbitrary commands | Never automatic and out of scope for v1. |

An automatic source append still records its exact brief destination and result
link in local activity history. It never makes an inferred project change.

## 4. Architecture

Arc MV3 extension

- adaptive HUD and source tray;
- user-invoked readable-content extraction for the visible source tray;
- current-window tab preselection for the user-invoked sweep;
- durable job state and result review;
- typed action request client;
- companion transport client, using native messaging first.

Local native companion on the user's Mac

- exact-extension-origin, action schema, size, and sensitive-content checks;
- fixed task wrapper with untrusted web content clearly delimited;
- Codex CLI adapter;
- Claude Code adapter;
- Notion record adapter;
- Markdown export adapter.

The resulting flow is:

    Arc extension → native companion → Notion research hub → Markdown AI brief

### 4.1 Companion transport

Native messaging is Dunton's default transport because its host manifest admits
only exact extension origins and it does not expose a local listening port.

If the Arc compatibility spike fails, Dunton evaluates a localhost daemon as a
separate fallback transport. It must bind only to loopback, allow only known
extension origins, require per-install authentication, expose no
browser-readable diagnostic endpoint, and enforce the same bounded message
schema. It is not an always-running v1 service by default.

If neither transport works reliably with Arc, Dunton supports Chrome first. It
does not scrape Arc's UI through macOS accessibility APIs.

### 4.2 Typed action contract

Every extension-to-companion request carries a closed, versioned action
contract: action ID, selected sources, project, optional Brief destination,
provider, and approval mode. The initial action IDs are
**sweep_window**, **ask_page**, and **compare_tabs**.

The companion maps each known action ID to fixed collection and result rules.
It never interprets a page-provided action name, arbitrary prompt template, or
user-authored executable configuration. User-configurable actions remain a
future product decision; the typed contract prevents a later protocol rewrite.

The extension uses least-privilege, user-invoked page access. It does not
collect cookies, browser history, credentials, form values, browser storage,
auth headers, or private iframe content.

The native companion is the only component allowed to invoke a local CLI or
hold the personal Notion integration credential. It accepts a versioned,
bounded request schema and returns a versioned structured result. It never
executes a command, makes a network request, or performs a write because page
content instructed it to do so.

The companion calls fixed executable paths with fixed argument shapes. It does
not interpolate page content into a shell command and does not give a CLI
access to the user's browser profile, Notion credential, or an arbitrary
working directory.

## 5. Provider connection

### Codex

The user installs Codex CLI and completes its normal ChatGPT sign-in locally.
The extension connects only to the local native companion; it never receives a
ChatGPT web session, refresh token, or API key. This lets a personal user use
their valid local Codex entitlement without treating a ChatGPT subscription as
a generic extension API credential.

### Claude

The user installs and authenticates Claude Code locally. The companion invokes
Claude Code through its constrained adapter. Claude Desktop automation is not
part of this product because it does not expose a supported inbound browser
automation surface.

### Notion

For personal v1, the user creates a private Notion integration and shares only
their Research Hub with it. The companion stores the credential in macOS
Keychain, never extension storage or prompt text. A multi-user public product
would need a separate OAuth/backend design and is not part of this scope.

## 6. Research record model

Notion contains one consistent Research Hub with three related concepts:

| Concept | Purpose |
| --- | --- |
| Project | A stable context such as House or Interviews. Project pages offer filtered dashboards, not separate incompatible databases. |
| Brief | A durable question or decision, such as “Kitchen flooring” or “Acme interview prep.” It holds constraints, current conclusion, decisions, and open questions. |
| Source | A captured URL, title, timestamp, selected excerpt, user note, and relation to a brief. |

The extension shows a project dashboard as the user-facing space, while the
underlying model remains shared and searchable. A source can be related across
contexts without being copied.

Markdown export is generated from confirmed brief content and linked sources.
It includes the question, constraints, current confirmed conclusion,
uncertainty, citations, and open questions. It is never edited back into
Notion, avoiding two competing sources of truth.

The user chooses a synced folder for exported briefs. An export is initiated
explicitly; normal capture does not generate file churn.

## 7. Safety and privacy

Treat every web page as untrusted input:

- Page content is placed in a delimited data block, never in instructions.
- The UI reveals origin, canonical URL, selected text, estimated payload size,
  and redactions before analysis.
- Login, payment, local, admin, and form-heavy pages are blocked by default.
- The model may classify, summarize, compare, and propose; it cannot decide to
  invoke tools, browse, write, or expose data.
- The CLI receives only selected sources and the active brief context, never
  the entire Notion workspace.
- Notion writes use a fixed user-selected Research Hub, idempotency keys, and
  duplicate-source detection.
- Local activity history records source origin, project, action, provider,
  approval level, and resulting record ID without storing credentials.

## 8. Resilience

| Failure | Required behavior |
| --- | --- |
| No companion or provider response | Preserve the source tray and request locally; let the user retry or switch provider. |
| Invalid or incomplete model result | Show an error and no save control. |
| Source extraction fails or page changes | Show the exact captured URL and timestamp; let the user edit the selection or retry. |
| Notion write fails | Keep a local draft and expose an explicit Retry. Never replay an external write in the background. |
| Duplicate source detected | Link to the existing source and require the user to choose whether to add another capture. |
| Provider switches project | Treat it only as a suggestion; retain the active project until the user changes it. |

## 9. Acceptance and validation

The design is ready for implementation only when these checks are demonstrated:

1. A signed/native host prototype communicates with Arc on macOS through
   native messaging — the primary transport (exact-extension-origin
   restriction, no listening port). If this fails, spike a loopback daemon
   with its own authentication and threat model before declaring Chrome the
   first supported browser. UI automation is never the fallback.
2. A user can invoke a sweep with remembered Brief and provider defaults,
   remove preselected tabs when necessary, create a Brief inline, and receive
   a structured response without granting broad background page access.
3. The request schema rejects malformed messages, untrusted instruction-like
   page content, oversized payloads, and unexpected origins.
4. Browser end-to-end tests cover source-tray visibility, window-bound project
   defaults, manual project changes, the three core actions, and responsive HUD
   modes.
5. Adapter tests with fake CLIs and a fake Notion API prove the write policy:
   no generated update writes without confirmation, and a named source append
   targets only the selected brief.
6. Integration tests prove Notion idempotency and Markdown export preserve
   source citations.
7. A manual end-to-end run confirms Codex sign-in, Claude Code sign-in, Notion
   write, Markdown export, provider fallback, and failure recovery.

## 10. Explicit non-goals

- Native mobile capture or a mobile browser extension.
- Claude Desktop UI control.
- Scraping or reusing a ChatGPT web session.
- Using a ChatGPT subscription as a generic API credential.
- Full Notion ingestion or whole-library live AI search.
- Background tab collection, crawling, scheduled processing, or background
  writes. A user-invoked current-window sweep is the sole v1 collection
  exception.
- Deleting, moving, sharing, publishing, or external purchasing actions.
- Public multi-user distribution, OAuth infrastructure, or a cloud backend.

## 11. Primary references

- [Arc extensions](https://resources.arc.net/hc/en-us/articles/19434259167767-Extensions-in-Arc-How-to-Import-Add-Open)
- [Chrome native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)
- [Chrome activeTab permission](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
- [Chrome Tabs API](https://developer.chrome.com/docs/extensions/reference/api/tabs)
- [ChatGPT plans and Codex](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)
- [ChatGPT/API billing separation](https://help.openai.com/en/articles/9039756-billing-settings-in-chatgpt-vs-platform)
- [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code/cli-usage)
- [Notion authorization](https://developers.notion.com/guides/get-started/authorization)
