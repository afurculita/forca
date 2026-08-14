---
title: Dunton — Current AI Browser Landscape Findings
type: research-findings
app: dunton
round: "00"
status: active
mode: agent-executable
agent: codex-web-research
sources-consulted: 56 primary product, help, privacy, pricing, release-note, and repository pages
overall-verdict: Contextual chat and cross-tab synthesis are table stakes; durable, user-approved, source-linked research capture remains a distinct and defensible Dunton wedge.
critical-hits:
  - ChatGPT Atlas is scheduled to stop working on 2026-08-09.
  - Agentic browsing is broadly previewed, paid, regional, or explicitly experimental.
  - Several competitors can produce reports or connect to Notion, so Dunton must differentiate on deliberate source selection, provenance, review, and durable Brief structure.
completed: 2026-08-07
tags: [research, findings, market, ai-browsers]
---

## Executive Call

This targeted scan found **20 current or emerging desktop browsers with
first-party AI features**. The market has converged on page Q&A, summaries,
writing, and increasingly multi-tab context; some products now add browser
actions, persistent memory, or agent-to-browser bridges. See the complete
[feature matrix](feature-matrix.md).

The evidence does **not** support treating broad autonomous browsing as a
Dunton v1 requirement. It is commonly limited to previews, paid plans, specific
regions, isolated profiles, or sensitive-action confirmations. Dunton's
documented first wedge — user-selected tabs → cited draft → explicit confirmation
→ Notion Brief — stays differentiated if it is faster and more legible than
generic chat, reports, or opaque browsing memory.

No founder decision is recorded in this round. The implications below are
evidence-led observations, not a change to Dunton's approved product or
architecture.

## Scope and inclusion boundary

The report includes two groups:

1. **AI-first or agentic browsers:** Atlas, Comet, Dia, Opera Neon, Fellou,
   BrowserOS, and Genspark.
2. **Established or regional browsers with embedded AI:** Chrome, Edge, Brave,
   Opera AI, Firefox, DuckDuckGo, Samsung Internet, Yandex Browser, SigmaOS,
   Sigma Private AI Browser, Tabbit, NeoBrowser, and Arc Max.

The matrix separately labels limited-beta, regional, legacy, and low-confidence
products. It excludes browser-control services and extensions that do not ship
a standalone browser (for example Browser Use Desktop, ChatGPT Agent, and
Project Mariner), as well as discontinued Sidekick Browser.

## Evidence-Backed Findings

### B-00-01 — Page assistance and cross-tab synthesis are now commodity features

Chrome, Edge, Brave, Opera AI, Comet, Dia, Firefox, DuckDuckGo, Yandex, and
others document some combination of page Q&A, summarization, writing, content
extraction, or multi-tab context. Google permits sharing up to ten tabs with
Gemini in Chrome; Microsoft documents multi-tab reasoning and Journeys; Opera
AI can use a Tab Island; and Dia reports across tabs plus connected work tools.

**Confidence:** high. The supporting sources are current first-party product
or help documentation. **Dunton implication:** a sidebar that merely summarizes
a page is not a sufficient product position.

### B-00-02 — Browser actions are real but not yet a stable default

Comet, Chrome, Edge, Atlas, Opera Neon, Fellou, BrowserOS, Genspark, and some
emerging products advertise multi-step actions. Yet Chrome's Auto Browse is
paid, US/English, gradual, and experimental; Edge is previewed; Brave requires
an opt-in flag and isolated profile; Atlas is about to sunset; and Opera Neon
labels itself experimental. Their own materials emphasize confirmations,
supervision, access restrictions, or prompt-injection risk.

**Confidence:** high for availability constraints, medium for comparative
maturity. **Dunton implication:** preserve Dunton's bounded, review-first action
model rather than borrowing an autonomous-agent promise.

### B-00-03 — The competitive opening is deliberate provenance, not generic memory

Browser memory, history recall, and summaries are increasingly available:
Atlas had Browser Memories, Chrome can retrieve synced history through Gemini,
Edge has Journeys, Comet has Personal Search, and Fellou describes agentic
memory. Those are useful rediscovery mechanisms but do not equal a user-curated
research record. Dia can create reports and Fellou claims research-to-Notion,
so this is an opening to execute rather than an absence to assume.

**Confidence:** medium. **Dunton implication:** make every retained claim carry
its selected source URL, title, capture time, excerpt where available, and
confirmed Brief destination — not simply a remembered browsing fact.

### B-00-04 — Explicit context and data controls are part of the product surface

The leading products increasingly expose permissions: Atlas has page visibility
and browser-memory controls; Comet documents assistant scope and domain
restrictions; Brave runs its experimental agent in a separate profile; Edge has
allow/block lists and supervised high-risk actions; Firefox has a global AI
kill switch. These controls validate Dunton's visible source tray, user-selected
provider, and confirmation boundary.

**Confidence:** high. **Dunton implication:** show the source set, payload,
retention, provider, and destination before every analysis or write.

### B-00-05 — Open/local agent bridges are a meaningful adjacent pattern

Opera Neon now exposes an MCP Connector and CLI; BrowserOS supports MCP plus
bring-your-own models and local models; Brave offers bring-your-own model
options. This strengthens the case for Dunton's local Codex/Claude Code bridge,
but does not justify broad browser control. Dunton's fixed request schema and
native-messaging boundary remain a safer, purpose-specific shape.

**Confidence:** high for the cited product capabilities, medium for the
strategic extrapolation.

### B-00-06 — Profile isolation and link handoff are useful browser primitives, not identity-masking features

**Post-round addendum, reviewed 2026-08-14.**

Donut Browser is an adjacent profile-management product rather than an
AI-browser competitor. Its public documentation provides a useful interaction
reference: local persistent profiles, clear profile selection for incoming
links, grouped management, explicit migration, and low-friction local
integration. Dunton should adopt those friction-reduction patterns only within
its existing Profile → Project → View → Run model: Profile for identity,
Project for durable work, Browser Context for a local container, and Run for
bounded execution. Fingerprint spoofing, anti-detection, account-evasion, and
ambient Profile control remain out of scope.

**Confidence:** high for documented Donut features, medium for the product
extrapolation. **Dunton implication:** make a safe Project/Profile route the
default in Dunton Browser, but use an explicit, inspectable binding or a prompt
for any identity change.

## Critical status corrections

- **ChatGPT Atlas:** OpenAI says Atlas is scheduled to stop working on
  **2026-08-09** and directs users toward ChatGPT/Codex browser-based work.
  It remains useful category evidence in this snapshot, but is not a durable
  browser competitor. [OpenAI update](https://help.openai.com/en/articles/20001371-evolving-atlas-into-chatgpt-for-browser-based-agentic-work)
- **Arc Max:** Arc's current AI set is link previews, tidying, Instant Links,
  and a ChatGPT shortcut. Its former **Ask on Page** feature was removed on
  2025-08-28, so Arc is a legacy/narrow comparator rather than a current
  research-AI threat. [Arc release notes](https://resources.arc.net/hc/en-us/articles/20498293324823-Arc-for-macOS-2024-2026-Release-Notes)
- **Opera's mainstream product:** describe it as **Opera AI** (the Aria
  lineage), not as Opera Neon. Neon is the paid experimental agentic browser;
  Opera AI is the free embedded assistant in Opera One, GX, and Air.

## Dunton implications to test, not decide

| Area | Landscape evidence | Dunton hypothesis to validate |
| --- | --- | --- |
| Capture | Generic summaries and reports are commonplace. | A visible, editable source tray plus durable, structured Brief append is faster than copying a chat answer. |
| Provenance | Some products cite search outputs; no high-confidence common standard for a user-reviewed claim ledger emerged. | Source-linked claims, excerpts, timestamps, and a clear AI/user boundary create trust and reusability. |
| Destination | Dia connects work tools and Fellou claims research-to-Notion. | A focused Notion Brief workflow can beat broad integrations through low-friction, predictable structure. |
| Local control | BrowserOS, Opera Neon, and Brave validate choice of model/local execution. | Dunton's locally authenticated provider switch is useful if it remains bounded and understandable. |
| Automation | Agentic products advertise broad actions but disclose exceptional risk/control complexity. | Do not expand into autonomous browsing until the selective-capture wedge has demonstrated repeated use. |

## Disconfirming Evidence Audit

| Kill condition | Evidence found | Source quality | Status | Implication |
| --- | --- | --- | --- | --- |
| Dunton is only a page summarizer. | The market has many page and multi-tab summarizers. | Tier 1 | **Confirmed risk** | Dunton must center capture, provenance, review, and durable destination. |
| No competitor connects browser research to durable work products. | Dia creates reports across work tools; Fellou advertises research-to-Notion; BrowserOS includes Notion MCP. | Tier 1 / Tier 3 for Fellou's detailed claims | **Partly confirmed** | The position cannot rest on “send research to Notion” alone. |
| Autonomous browsing is essential to compete. | Broad actions are mostly gated/experimental, and vendors emphasize unsafe or high-risk cases. | Tier 1 | **Weakened** | A non-autonomous v1 is commercially and technically plausible. |
| Local/provider choice has no user value. | BrowserOS, Brave, and Opera Neon expose BYO/local model or MCP patterns. | Tier 1 | **Weakened** | Dunton's provider choice is credible, subject to usability testing. |
| Privacy controls are invisible to users. | Current products expose source/page, memory, profile, history, or AI kill-switch controls. | Tier 1 | **Rejected** | Privacy legibility is a competitive expectation. |

## Decision Coverage

**Original decision from prompt:** identify current capabilities that are table
stakes, strategically adjacent, and mismatched for Dunton's first wedge.

**Answer status:** partially answered.

**Resolved:** the market capability map, availability gates, direct-category
comparators, and high-level safety/privacy patterns.

**Still blocked:** comparative usability, output quality, privacy behavior under
authenticated tasks, and validation that Dunton's stated capture flow is
materially faster than the relevant alternatives.

**Required deliverables completed:**

- [x] Current product inclusion and exclusion boundary
- [x] Feature comparison matrix
- [x] Evidence-linked source index
- [x] Availability, privacy, and action-boundary caveats
- [x] Dunton implications without silently changing product decisions

## Key Gaps

The matrix gives feature-level landscape coverage, not hands-on benchmark data.
See [gaps.md](gaps.md) for specific verification work before choosing any
product pattern. The biggest gap is an end-to-end comparison of source
selection, citation fidelity, and durable output quality on the same research
window.

## Source Quality

Most major-product claims come from current first-party help, product, privacy,
or release-note pages. Early entrants — especially Fellou, Sigma Private AI
Browser, Tabbit, and NeoBrowser — have relatively marketing-heavy, undated, or
internally inconsistent documentation and are marked accordingly. See
[source-index.md](source-index.md).

## Codex Adversarial Review

**Review depth:** 2 passes — evidence status and category boundaries.

**Why:** this report informs product positioning but deliberately does not make
a founder decision. The review corrected Atlas' imminent sunset, treated Arc
as legacy after Ask on Page's removal, separated Opera AI from Opera Neon, and
kept unverified long-tail vendor claims out of high-confidence conclusions.

## What to Research Next

### [HIGH] Hands-on research-capture benchmark

- **Type:** desk-research / user test
- **Blocks:** confidence that Dunton's sweep is materially better than Dia,
  Comet, Brave Leo, BrowserOS, and Fellou for the founding use case.
- **Approach:** use the same 8–12 research tabs; measure time to select sources,
  preserve citations, review output, and retrieve it on phone/desktop.
- **Effort:** 1–2 days.
- **Destination:** future Dunton research round or a scoped browser-action-HUD
  feature experiment after founder confirmation.

### [MEDIUM] Authenticated-site and prompt-injection boundary study

- **Type:** desk-research
- **Blocks:** any future expansion beyond a user-invoked, bounded source sweep.
- **Approach:** compare native-messaging input isolation, untrusted-content
  delimiting, sensitive-source redaction, and confirmation UX with Brave,
  Chrome, Edge, and Atlas published safeguards.
- **Effort:** 1–2 days.
- **Destination:** future Dunton architecture research after founder confirmation.

### [MEDIUM] Notion Brief interoperability test

- **Type:** quick-experiment
- **Blocks:** proving that source cards, citations, excerpts, and review diffs
  remain useful in a real Notion Brief instead of producing chat-log noise.
- **Approach:** prototype the fixed record shape with one existing Brief and
  assess editing/retrieval after one week.
- **Effort:** under 4 hours.
- **Destination:** a future Dunton experiment after founder confirmation.

## Round Summary for Synthesis

- **Core beliefs:** B-00-01 (contextual AI is table stakes); B-00-02 (agentic
  browsing remains constrained); B-00-03 (provenance is the opening);
  B-00-04 (explicit controls are expected); B-00-05 (local/MCP bridges are an
  adjacent pattern).
- **Top contradictions:** no cross-engine contradiction matrix was needed for
  this single-run factual audit; vendor claims of privacy/locality are retained
  with their documented conditions rather than generalized.
- **Top gaps:** G-00-01 (hands-on benchmark), G-00-02 (safety boundary),
  G-00-03 (Notion output quality).
- **Watchlist changes:** Atlas sunset; action-feature availability; MCP/browser
  control; emerging-browser maturity.
- **Decision coverage:** partial — no founder product decision was requested or
  made.
- **Kill conditions:** generic summarization confirmed as inadequate;
  autonomous browsing as a v1 requirement weakened; broad Notion integration
  differentiation unresolved.
