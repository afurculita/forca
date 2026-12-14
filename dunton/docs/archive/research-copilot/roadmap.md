---
surface: historical-wedge
title: Historical — Dunton Research Copilot Wedge Roadmap
type: roadmap
app: dunton
ecosystem: standalone
status: superseded
archived: 2026-08-14
tags: [roadmap, standalone, personal-research]
---

Synced to product-spec.md §9 (2026-08-07).

> **Historical document — superseded.** This records the original
> research-capture wedge for provenance and feature re-derivation. It is not
> the current implementation sequence.
>
> **Use instead:** [Dunton Project Constitution](../../DUNTON.md),
> [browser-first platform architecture](../../architecture/07-browser-first-platform.md),
> [current implementation sequence](../../roadmap/00-implementation-sequence.md),
> and [wedge re-derivation](../../features/wedge-rederivation/README.md).
>
> **Translation:** Notion Brief → canonical local Dunton Project with optional
> mirror; native companion → Dunton Runtime and Dunton Desktop pairing; typed
> wedge actions → bounded Runs with explicit capability grants; HUD → a shared
> Dunton presentation surface.

## Phase 0 — Foundation

Complete. Dunton has a validated discovery, approved architecture, app-level
documentation, and a registered workspace identity.

## Phase 1 — Compatibility Gate

**Verdict (2026-08-07): PASSED.** The spike in `spike/native-messaging/` proved
Arc on macOS launches the host from its own `NativeMessagingHosts` directory
(parent `/Applications/Arc.app/Contents/MacOS/Arc`, pinned extension origin),
and the host invokes both local CLIs — codex-cli 0.145.0 and Claude Code
2.1.220. One finding: Arc hands the host a bare `PATH`
(`/usr/bin:/bin:/usr/sbin:/sbin`), so the companion must spawn CLIs with an
explicit fixed PATH; `#!/usr/bin/env`-style shebangs inside CLI wrappers fail
otherwise. The daemon fallback was not needed.

Build and test the smallest signed native-messaging host with Arc on macOS. It
must prove extension-to-companion communication and safe local Codex/Claude
adapter invocation. Native messaging is the primary transport: it restricts the
host to exact extension origins and opens no listening port.

If Arc native messaging fails, spike a loopback daemon next — with its own
authentication and threat model, since localhost is reachable by any local
process and browser page — before declaring Chrome-first. Scraping Arc's UI
remains rejected in all outcomes.

Define the closed, versioned action request contract in this phase:
**sweep_window**, **ask_page**, **compare_tabs**, and **add_to_brief** each carry
selected sources, project, optional Brief destination, provider, and approval
mode. The provider
field supports per-leg model assignment — a cheap model may handle
extraction/cleanup while a stronger one writes the Brief synthesis (field
learning 5 in [product.md](product.md)).

## Phase 2 — Daily Wedge

Deliver **Sweep this window into Brief**:

1. Open the adaptive HUD from a hotkey.
2. Show remembered Brief and provider for the current window alongside the
   preselected source count.
3. Let the user expand the source tray to remove tabs, change defaults, or
   create a Brief inline.
4. Generate a cited draft.
5. Require confirmation before generated findings update Notion.

## Phase 3 — Reuse the Rails

Add **Ask this page** and **Compare selected tabs** using the same source tray,
provider adapters, citation model, and write policy. Also ships **Add to
Brief** (F-16), the fourth typed action ID, and **Markdown AI-Brief Export**
(F-26).

## Phase 4 — Decision Memory

Make a Brief useful not only as a source archive, but as a record of what
changed and why:

1. **Brief Delta** — show what a new sweep adds, confirms, or contradicts in
   the active Brief.
2. **Countercase** — deliberately surface evidence and assumptions that argue
   against the current conclusion.
3. **Session Close** — capture sources, conclusion, open questions, and a
   concise “resume here” handoff at the end of a research session.
4. **Source Health** — distinguish manufacturer claims, independent reviews,
   forum anecdotes, retailer copy, and stale facts.
5. **Decision Ledger** — record confirmed decisions, confidence, constraints,
   and a deliberate revisit date.
6. **Brief-Aware Additions** — explain how a new source relates to the current
   Brief and which open question it does or does not answer.
7. **Graduated Approval Modes** (F-29) — Manual, Confirm, and Auto write
   policies, pulled forward from Phase 6.
8. **Brief Resurfacing** (F-23) — conservative URL-match-on-HUD-open variant
   only: no page reads, no background collection.
9. **Brief Peek** (F-24).
10. **Revisit Reminders** (F-25).

## Phase 5 — Context Packs and Sharing

1. **Project Packs** — give House, Interviews, Travel, and Product Research a
   small tailored action set while retaining the same source, provider, and
   approval rails.
2. **Shareable Proof Pack** — export a compact Markdown packet with the
   conclusion, uncertainty, and source links for ChatGPT, Claude, a partner, or
   a contractor.

## Phase 6 — Deliberate Expansion

Evaluate user-configurable action definitions, cross-browser support, public
distribution, and multi-user OAuth only after the daily sweep is reliably
useful. None is a prerequisite for Dunton's first personal release. Graduated
approval modes moved to Phase 4; per-leg model assignment, user-configurable
actions, cross-browser, and public distribution remain here.

Founder intent (2026-08): this phase is a "when", not an "if" — Dunton is
meant to grow into the founder's primary extension for AI-assisted internet
consumption and, eventually, a productionized public product. The research
watchlists ([round 00](../../research/00-ai-browser-landscape/watchlist-additions.md),
[round 01](../../research/01-ai-research-and-agentic-extensions/watchlist-additions.md))
carry the check cadence for competing extensions.

## Known Risks

- Arc may not support the required native-messaging path.
- Chromium extensions cannot read the current Arc Space directly; Dunton uses a
  visible, window-bound project default instead.
- Local CLI entitlements and Notion credentials must remain outside extension
  storage and raw page prompts.
