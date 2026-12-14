---
title: Dunton — AI Research Systems and Agentic Browser Extensions Gaps
type: research-gaps
app: dunton
round: "01"
status: active
completed: 2026-08-07
tags: [research, gaps, ai-research, browser-extensions]
---

# Gap Summary

This desk-research round records current vendor capabilities. It does not show
which system produces the most accurate synthesis, whether a citation supports
the exact surrounding claim, whether browser actions behave safely in an
authenticated session, or whether a Notion Brief helps the user a week later.

## Important Gaps

### G-01-01: Selected-browser-source capture versus generic research

- **What we do not know:** whether Dunton's proposed current-window sweep is
  faster and more useful than ChatGPT Deep Research, Gemini Deep Research,
  Perplexity, Claude Research, NotebookLM, or a browser-extension workflow.
- **Why it matters:** generic research and report creation are crowded; Dunton
  wins only if it reduces the real end-of-session capture burden.
- **Suggested approach:** use the same 8–12 open sources and a real existing
  Brief. Measure time to scope sources, captured source metadata, cited-claim
  support, review edits, Notion fit, and retrieval after one week.
- **Effort estimate:** 1–2 days of desk research and founder testing.

### G-01-02: Citation support and provenance fidelity

- **What we do not know:** how often cited reports from each product attach a
  source that actually supports the exact AI claim, and whether a reader can
  recover its relevant passage later.
- **Why it matters:** citations can create false confidence. Dunton's proposed
  record relies on trustworthy, inspectable source links rather than a generic
  bibliography.
- **Suggested approach:** sample 30 claims across general and scholarly tools;
  rate source relevance, passage/quote recovery, source-quality labelling,
  uncertainty, and ability to distinguish user text, source text, and AI text.
- **Effort estimate:** 1 day.

### G-01-03: Authenticated browser-agent safety and supervision

- **What we do not know:** how Claude in Chrome, Genspark, HARPA, Sider,
  Bardeen, Browser Use, and Browser MCP handle hostile page text, misleading
  instructions, credentials, privileged data, irreversible changes, and
  takeovers in practice.
- **Why it matters:** public material confirms high privilege but rarely offers
  comparable independent security evidence. A browser agent can do more than
  a web-research report, so the cost of an error is higher.
- **Suggested approach:** build a harmless controlled test suite with prompt
  injections, sensitive-looking fields, conflicting instructions, and mock
  destructive controls. Evaluate source boundary, consent, site policy,
  stop/takeover, action log, data sent, and error recovery.
- **Effort estimate:** 1–3 days; an engineering-spike shape if tooling is built.

### G-01-04: Durable Notion Brief quality

- **What we do not know:** the smallest Brief schema that preserves source,
  excerpt, capture time, claim, uncertainty, user review, open question, and
  later edit without turning into a pasted chat transcript.
- **Why it matters:** Gemini, Microsoft, Perplexity, NotebookLM, Manus, and
  Bardeen already offer durable workspaces or destinations. Dunton's record
  quality is the remaining product proof.
- **Suggested approach:** make three real research packets in a fixed Notion
  prototype and inspect them on desktop and phone after one week. Compare a
  source-card/claim-ledger shape with a conventional AI report append.
- **Effort estimate:** under 4 hours for a first pass.

### G-01-05: Data terms and commercial fit

- **What we do not know:** exact current data-use, retention, DPA, regional,
  licensing, quota, and model-routing terms for every plan, especially Genspark,
  You.com ARI, Manus, Sider, and extension products.
- **Why it matters:** a product page's "private," "local," or "no training"
  statement may omit plan-specific exceptions or contractual definitions.
- **Suggested approach:** run a procurement/trust-center pass only if Dunton
  needs to adopt, partner with, or copy a specific vendor pattern.
- **Effort estimate:** targeted desk research; 2–4 hours per vendor.

## Stale or volatile evidence

| Claim area | Why it is volatile | What would refresh it |
| --- | --- | --- |
| Research-agent availability, limits, and model choice | Plans, quotas, regions, connected-app support, and product names change frequently. | Recheck official help/pricing immediately before a product or procurement decision. |
| Browser extension capabilities and permissions | Chrome Web Store releases, extension permissions, and preview eligibility change quickly. | Recheck documentation, Store listing, and permission prompt in a hands-on pass. |
| Safety posture | Vendor announcements rarely reflect current prompt-injection testing or implementation changes. | Controlled testing plus current security/trust documentation. |
| Notion and other writeback destinations | Integrations can change or be account/plan scoped. | Verify a real write with test data and inspect resulting record structure. |
| Scholarly corpus counts and full-text access | Index providers, licences, and full-text partnerships evolve. | Recheck database documentation at time of academic workflow choice. |

## Blind spots

- **Non-English and regional products:** this scan is a targeted product set,
  not a worldwide extension or research-tool census.
- **Accessibility:** it records documented AI capability, not keyboard,
  screen-reader, cognitive-accessibility, or human-oversight usability.
- **Independent evaluation:** output truthfulness, citation fidelity, privacy,
  and security claims need third-party or hands-on evidence.
- **Economics:** listed plans/credits indicate a gate, not value; no
  cost-per-good-research-packet benchmark was run.
