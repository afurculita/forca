---
surface: historical-wedge
title: Historical — Dunton Research Copilot Wedge Strategy
type: product-doc
app: dunton
ecosystem: standalone
status: superseded
archived: 2026-08-14
tags: [product-doc, standalone, personal-research]
---

## Identity & Role

> **Historical document — superseded.** This records the original
> research-capture wedge for provenance and feature re-derivation. It is not
> a current product plan.
>
> **Use instead:** [Dunton Project Constitution](../../DUNTON.md),
> [browser-first platform architecture](../../architecture/07-browser-first-platform.md),
> and [wedge re-derivation](../../features/wedge-rederivation/README.md).
>
> **Translation:** Notion Brief → canonical local Dunton Project with optional
> mirror; native companion → Dunton Runtime and Dunton Desktop pairing; typed
> wedge actions → bounded Runs with explicit capability grants; HUD → a shared
> Dunton presentation surface.

Dunton is a personal research-capture copilot for the end of a browsing
session. It turns a full research window into a cited addition to a chosen
Notion Brief while keeping the user in control of sources, project, provider,
and writes.

## Target Audience

The founding user researches across recurring contexts such as House,
Interviews, and product work. Their useful context lives in open tabs, while
their durable record lives in Notion. Dunton closes that gap on a Mac; Notion
and optional Markdown exports remain readable on phone or desktop.

## Core Features

1. **Sweep this window into Brief** — current-window tabs appear preselected in
   a source tray; the user removes any unwanted tabs, selects a Brief, selects
   Codex or Claude Code, and reviews a cited draft.
2. **Bounded local reasoning** — a native companion invokes a locally
   authenticated provider through a fixed, safe request contract.
3. **Source-linked Notion record** — confirmed findings join the selected Brief
   with URLs, timestamps, excerpts, and open questions.
4. **Follow-on research actions** — Ask this page and Compare selected tabs
   reuse the same source and approval rails after the sweep flow validates.

## Differentiation

Dunton is not a chat tab, tab manager, crawler, or general browser agent. It
starts from a concrete high-frequency moment—tabs full, findings unsaved—and
turns it into a durable research record without sending the whole browser or
Notion workspace to an AI.

## Evidence

[Claude's validated discovery](../../features/wedge-rederivation/research/2026-08-07-browser-action-hud-discovery.md)
records the observed daily or near-daily end-of-session capture gap and the
importance of per-context awareness. The approved
[architecture](architecture.md) narrows that vision to supported browser and
local-agent boundaries.

## Field Learnings (2026-08 competitive research)

Research round 00 ([landscape](../../research/00-ai-browser-landscape/landscape.md),
[findings](../../research/00-ai-browser-landscape/findings.md)) and round 01
([landscape](../../research/01-ai-research-and-agentic-extensions/landscape.md),
[findings](../../research/01-ai-research-and-agentic-extensions/findings.md))
confirmed the wedge and yielded proven patterns worth adopting:

1. **Graduated approval modes** (Claude for Chrome: Manual / Auto / Skip +
   revocable per-site permissions) — a user-tested shape for the HUD's approval
   mode in the Phase 1 action contract, beyond a single confirm toggle.
2. **Claim-level citations, not page-level bookmarks** (Elicit's per-claim
   source quotes; Notion AI's "always cites") — the quality bar for the Phase 2
   cited draft and the Phase 4 claim ledger. Already on the research watchlist
   for record-schema design.
3. **Conflict surfacing during synthesis** (Otio's conflicting-findings
   detection) — external validation for Phase 4 Countercase and Brief Delta;
   treat those as differentiators, not polish.
4. **Resurface the Brief while browsing** (Recall's "augmented browsing" shows
   previously saved content on related pages) — a candidate retention loop for
   Phase 4 Brief-Aware Additions: the Brief comes back to the user, not only
   the user to the Brief.
5. **Per-step model assignment** (Nanobrowser assigns a cheap model to
   extraction and a strong one to planning) — applies to the native companion's
   provider adapters: extraction/cleanup legs need not use the same model as
   Brief synthesis. Reflected in the Phase 1 action contract
   ([roadmap](roadmap.md)).

## Long-Horizon Intent

Dunton starts as a personal end-of-session capture tool, but the founder's
stated destination (2026-08) is larger: Dunton should become the founder's
**primary extension for all AI-assisted internet consumption**, and eventually
a **productionized public product**. Two standing consequences:

- **Watch the field.** Competing extensions and browser-native AI are tracked
  in the research watchlists with defined check cadences
  ([round 00](../../research/00-ai-browser-landscape/watchlist-additions.md),
  [round 01](../../research/01-ai-research-and-agentic-extensions/watchlist-additions.md));
  refresh them before each scope-planning session.
- **Build personal, design productionizable.** The wedge stays
  founder-personal through the daily-sweep phases, but decisions that would
  block public distribution (single-user shortcuts in auth, hard-coded
  credentials paths, Arc-only assumptions) should be surfaced as explicit
  trade-offs when made, per roadmap Phase 6.

## Status

Dunton is a concept-stage app with an approved architecture. Its first
implementation gate is a macOS Arc native-messaging compatibility spike; no
browser UI automation is permitted as a fallback.
