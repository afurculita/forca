---
title: Dunton — AI Research Systems and Agentic Browser Extensions Findings
type: research-findings
app: dunton
round: "01"
status: active
mode: agent-executable
agent: codex-web-research
sources-consulted: 61 primary product, help, privacy, pricing, documentation, repository, and store pages
overall-verdict: General research reports and cited answers are a crowded category; Dunton remains differentiated only when it makes a user-selected browser source set, reviewable claim provenance, and a durable Notion Brief materially easier than generic research or browser automation.
critical-hits:
  - General research agents now combine multi-step research, citations, connected sources, and export or native workspaces.
  - Scholarly products sharpen evidence retrieval and citation-context analysis, but their corpus workflows are distinct from a selected-browser-source handoff.
  - Browser operators can act in authenticated tabs, yet their permission and prompt-injection risk is substantial and public safeguards vary widely.
completed: 2026-08-07
tags: [research, findings, market, ai-research, browser-extensions]
---

## Executive Call

This targeted scan covers **nine general research systems, six
scholarly/evidence tools, seven agentic extensions or browser-control bridges,
and two assistant-only adjacent extensions**. See the full
[feature matrix](feature-matrix.md).

The market has commoditized multi-step source discovery and AI-written reports.
The real competitive pressure on Dunton is not a generic "research agent" but
the combination of: source control, evidence traceability, durable workspaces,
and low-friction handoff into a record users revisit. Dunton's initial browser
window is an unusually strong starting context because the user has already
chosen the sources; it must preserve that intentionality in the source tray,
claim record, review step, and Notion append.

No founder decision is recorded in this round. The implications below are
evidence-led hypotheses to test; they do not widen Dunton into autonomous
browsing or a general research service.

## Scope and inclusion boundary

The matrix groups products by the job they actually document:

1. **General research systems:** ChatGPT Deep Research, Gemini Deep Research,
   Perplexity Research, Claude Research, Microsoft 365 Copilot Researcher,
   Grok DeepSearch, You.com ARI, Genspark Super Agent, and Manus Wide
   Research.
2. **Scholarly/evidence tools:** Elicit, Consensus, scite, SciSpace,
   NotebookLM, and ResearchRabbit.
3. **Browser operators and control products:** Claude in Chrome, Genspark
   Chrome Extension, HARPA AI, Sider Operator, Bardeen, Browser Use, and
   Browser MCP.
4. **Assistant-only adjacent extensions:** Monica and MaxAI. They are useful
   page-aware research/writing surfaces but were not found to document
   autonomous click/type/form control in this pass.

Native AI browsers such as Chrome, Edge, Comet, Dia, Brave, and BrowserOS are
covered in the prior [AI-browser landscape](../00-ai-browser-landscape/findings.md).
They are intentionally not duplicated here.

## Evidence-Backed Findings

### B-01-01 — Multi-step research and cited reports are now basic category capability

ChatGPT, Gemini, Perplexity, Claude, Microsoft 365 Copilot Researcher, Grok,
You.com, Genspark, and Manus all document some form of multi-source research
and synthesis. The better-specified offerings let people constrain inputs:
ChatGPT can use sites, files, and enabled apps; Gemini can select Search,
Google Workspace, uploads, or NotebookLM sources; Perplexity Spaces combine
web, files, and links; Microsoft lets the user choose web, work, or both; and
You.com's API exposes domain, country, and recency controls. Most produce
citations or source attribution.

**Confidence:** high for the named product capabilities; medium for the
comparison of depth because vendors disclose uneven operational detail.
**Dunton implication:** do not position a cited AI report alone as the product.
Dunton must begin from the user's already-open source set and preserve its
selection and later auditability.

### B-01-02 — Source-bound evidence systems raise the provenance bar, not just the writing bar

Elicit, Consensus, scite, SciSpace, NotebookLM, and ResearchRabbit divide the
research job differently: systematic extraction, full-text passage evidence,
citation-context assessment, literature review, selected-source grounding, and
citation-network discovery. Consensus advertises passage-linked full-text
evidence; scite classifies citation treatment as supporting or contrasting;
NotebookLM cites its supplied sources rather than presenting itself as a
scholarly index. None of those mechanisms proves factual truth on its own.

**Confidence:** high for product positioning and documented mechanics.
**Dunton implication:** a source list or bibliography is insufficient. A
confirmed Dunton claim should retain URL, title, capture time, relevant excerpt
where available, source-selection state, uncertainty, and the user/AI edit
boundary.

### B-01-03 — Destination and persistence are a stronger threat than generation alone

Gemini can move research into Canvas and Google Docs; Microsoft Researcher can
turn work into Pages, documents, or presentations; Perplexity keeps work in
Spaces and can export or publish pages; ChatGPT exports reports; NotebookLM
persists source-grounded notebooks and exports to Google Docs/Sheets; Manus
claims Notion/Airtable writeback; and Bardeen supports Notion as an automation
destination. Direct Notion delivery therefore cannot be Dunton's sole claim.

**Confidence:** high, except Manus's Notion behavior is a vendor claim that
needs hands-on validation. **Dunton implication:** win on a narrow, legible
record shape — selected browser sources, cited findings, open questions, review
state, and the exact Brief destination — rather than a generic export button.

### B-01-04 — Existing-browser operators demonstrate capability and risk at once

Claude in Chrome, Genspark, HARPA, Sider Operator, Bardeen, Browser Use, and
Browser MCP show that current browser tabs, authenticated sessions, DOM
elements, clicks, typing, and multi-step workflows can be exposed to AI.
However, the sources disclose highly uneven guardrails. Claude calls browser
agency risky and exposes powerful permissions; Genspark and Sider emphasize
visibility but publish limited hard safety detail; Browser Use warns that its
local MCP can access both the browser and filesystem; and HARPA enables custom
JavaScript and remote automation.

**Confidence:** high for documented action capabilities and cautions; low to
medium for comparative safety maturity because public claims are not an
independent audit. **Dunton implication:** broad autonomous browsing is still
not required for the v1 research-capture wedge. If Dunton ever acts beyond its
bounded sweep, per-site scope, injection provenance, sensitive-field handling,
stop/takeover, irreversible-action confirmation, and an activity log are
minimum design questions.

### B-01-05 — Reusable RPA and a research copilot are different product commitments

HARPA and Bardeen emphasize variables, loops, schedules, triggers, webhooks,
and app destinations. Claude, Genspark, and Sider instead emphasize a
natural-language operator for ad hoc browser work. The former are workflow
systems; the latter are supervision-heavy browser agents. Both differ from
Dunton's deliberate source-capture flow.

**Confidence:** high. **Dunton implication:** do not casually add a generic
"save as workflow" or browser automation builder. It would create new runtime,
permission, and support obligations without proving the capture wedge.

### B-01-06 — Local browser-control bridges validate a narrow local boundary, not arbitrary privilege

Browser Use and Browser MCP make it practical for an AI client to operate an
existing signed-in Chrome profile through CDP/MCP. That validates demand for
local, authenticated context, but it also concentrates privilege: Browser Use
explicitly warns users that its local MCP has browser and filesystem access.

**Confidence:** high. **Dunton implication:** Dunton's fixed native-messaging
action contract and separation of browser content, local CLI, and Notion
credential are more important than exposing a broad general-purpose bridge.

## Dunton implications to test, not decide

| Area | Landscape evidence | Dunton hypothesis to validate |
| --- | --- | --- |
| Source selection | Major research systems can scope sources, but mostly start from search, uploads, or a vendor workspace. | A visible current-window source tray is faster and more trustworthy when the useful sources are already open. |
| Evidence lineage | Scholarly products add passages, citations, tables, and citation context. | A compact source-linked claim ledger will be more useful in a living Brief than an AI report or bibliography. |
| Durable destination | Docs, Pages, Spaces, notebooks, exports, and some Notion writebacks already exist. | A predictable Notion Brief append with clear review state beats generic exports for personal recurring research. |
| Browser action | Extensions can operate real authenticated tabs, but public safeguards are incomplete or uneven. | A non-autonomous, review-first Dunton v1 is viable; later action should be narrow and observable. |
| Local providers | MCP/CDP bridges show demand for a locally authenticated browser connection. | Provider choice helps only if Dunton keeps the request schema and trust boundary visibly constrained. |

## Disconfirming Evidence Audit

| Kill condition | Evidence found | Source quality | Status | Implication |
| --- | --- | --- | --- | --- |
| Dunton is merely another deep-research report. | General agents produce multi-step, cited reports and many accept selected sources. | Tier 1 | **Confirmed risk** | The product must center browser-source handoff, review, provenance, and Brief continuity. |
| Sending research to Notion is unique. | Bardeen documents Notion automation; Manus claims Notion writeback; other systems export to durable vendor workspaces. | Tier 1 / Tier 2 | **Partly confirmed** | Notion alone is insufficient differentiation. |
| Autonomous browser control is necessary in v1. | Operator products are gated, risky, or incompletely specified; research tasks do not require arbitrary page changes. | Tier 1 | **Weakened** | Keep the sweep bounded and user-approved. |
| A generic assistant sidebar is equivalent to an agent. | Monica and MaxAI document assistance but not autonomous click/type/form control in reviewed sources. | Tier 1 | **Rejected** | Preserve the category distinction in positioning and scope. |
| Local provider choice cannot matter. | Browser Use, Browser MCP, HARPA, and Claude's extension use existing local browser/session or selected model/client context. | Tier 1 | **Weakened** | The choice is credible but needs usability evidence, not more privilege. |

## Decision Coverage

**Original decision from the prompt:** map current research and extension
capabilities against Dunton's selected-source, cited-Notion-Brief workflow.

**Answer status:** partially answered.

**Resolved:** category boundary, documented source controls, research outputs,
evidence/provenance patterns, browser-action surface, direct persistence
competition, and safety/availability caveats.

**Still blocked:** hands-on quality and speed, citation-support accuracy,
authenticated-site behavior, extension permission behavior, and whether the
proposed Notion record improves retrieval after time has passed.

**Required deliverables completed:**

- [x] Current research-system and extension inclusion boundary
- [x] Category-separated feature comparison
- [x] Direct first-party evidence index and quality notes
- [x] Safety, privacy, availability, and action-boundary caveats
- [x] Dunton implications without silently changing product decisions

## Key Gaps

The research records documented claims, not comparative performance or secure
real-world behavior. See [gaps.md](gaps.md). The highest-value next step is a
same-source-set benchmark across Dunton's proposed flow and the closest
research/extension alternatives.

## Source Quality

Most conclusions draw on current first-party help, documentation, privacy, or
product sources. Genspark Super Agent, You.com ARI, Manus's Notion writeback,
and some extension safety claims rely more heavily on vendor product material
or older announcements and remain clearly bounded. See
[source-index.md](source-index.md).

## Codex Adversarial Review

**Review depth:** 1 independent artifact audit — source-key integrity, category
boundaries, volatility flags, and alignment with Dunton's approved bounded
v1 scope.

**Result:** pass after removing the stale pending-review status. The audit
confirmed all 61 indexed source keys resolve, the source count/date align with
the snapshot, category boundaries remain explicit, and the no-autonomous-v1
conclusions do not conflict with Dunton's approved architecture.

## What to Research Next

### [HIGH] Selected-source research-capture benchmark

- **Type:** desk research / founder test
- **Blocks:** confidence that Dunton is faster and more revisitable than a
  generic research agent or browser extension.
- **Approach:** run the same 8–12 current-window sources through ChatGPT Deep
  Research, Gemini Deep Research, Perplexity, NotebookLM, and Dunton's
  proposed workflow. Measure source selection, claim support, review effort,
  Notion fit, and retrieval after one week.
- **Effort:** 1–2 days.

### [HIGH] Citation-support and provenance audit

- **Type:** controlled quality study
- **Blocks:** the claim that a source-linked Brief is more trustworthy than a
  cited report.
- **Approach:** sample 30 generated claims; test whether each source supports
  the exact claim, whether its location/excerpt is recoverable, and whether a
  later reader can distinguish AI wording from source material.
- **Effort:** 1 day.

### [MEDIUM] Authenticated browser-agent safety study

- **Type:** controlled security/usability study
- **Blocks:** any post-v1 plan to let Dunton operate sites.
- **Approach:** use harmless test pages with injection attempts, false calls to
  action, sensitive-looking fields, and irreversible mock changes. Compare
  consent, isolation, stop/takeover, and action-log behavior.
- **Effort:** 1–3 days.

### [MEDIUM] Notion Brief record-quality test

- **Type:** quick experiment
- **Blocks:** proof that the destination is a durable research record rather
  than a pasted AI transcript.
- **Approach:** create three real packets containing claim/source/review/open-
  question fields, then inspect editing and retrieval on phone and desktop one
  week later.
- **Effort:** under 4 hours for a first pass.

## Round Summary for Synthesis

- **Core beliefs:** B-01-01 (general research reports are commoditized);
  B-01-02 (provenance must be claim-level); B-01-03 (destination is crowded);
  B-01-04 (browser action combines opportunity and risk); B-01-05 (RPA is a
  separate commitment); B-01-06 (local bridges require narrow boundaries).
- **Top contradictions:** no cross-engine contradiction matrix was needed for
  this factual audit. Product availability and privacy claims are recorded as
  volatile vendor documentation, not universal properties.
- **Top gaps:** G-01-01 (benchmark), G-01-02 (citation support), G-01-03
  (browser-agent safety), G-01-04 (Notion record quality).
- **Watchlist changes:** research-agent source/destination controls,
  extension safety evidence, new direct Notion writebacks, and MCP/CDP
  permission models.
- **Decision coverage:** partial — no founder decision was requested or made.
- **Kill conditions:** generic research-report overlap confirmed; Notion-only
  differentiation partly undermined; autonomous browser action as a v1 need
  weakened.
