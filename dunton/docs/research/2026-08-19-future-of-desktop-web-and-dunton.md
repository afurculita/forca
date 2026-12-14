---
title: The future of the desktop web and Dunton — pressure test
type: strategic-research-note
app: dunton
status: partially-graduated-awaiting-decision
completed: 2026-08-19
tags: [research, strategy, browser, agents, projects, soul]
---

# The future of the desktop web and Dunton — pressure test

Record of a founder thinking session (2026-08-19) on how desktop web time will
be spent and what that does to Dunton's thesis. The durable output — eight
worldview theses (W-01…W-08) and two strategic forks (F-01, F-02) — was
graduated to [`soul/`](../soul/README.md). This note keeps the session's
evidence, the argument as run, and the proposed document changes.

## Executive call

The thesis survives. Both stress points survive, but one had the wrong
mechanism and the other an unstated win condition:

- **Project formation** — the fix is not inference but **deferred
  classification**: explicit one-gesture capture, Steward filing proposals
  from captured resources at re-entry, mode inferred by lifecycle
  ([F-02](../soul/02-strategic-forks.md)).
- **Host ordering** — the browser hosts; the position is *strengthened* by the
  Atlas sunset; the docs must name the win condition (multi-identity,
  multi-provider, outlives the provider) and the real threat — the incumbent
  browser hosting the incumbent assistant with good-enough Projects
  ([F-01](../soul/02-strategic-forks.md)).

## Evidence used

- [`DUNTON.md`](../DUNTON.md): product thesis, object model, Steward
  boundaries (never sees URLs/history across spaces; may propose routes).
- [`product/00`](../product/00-project-experience.md): Area / Project /
  Scratch modes; "infer sensible defaults and avoid forcing taxonomy during
  capture."
- [`product/03`](../product/03-smart-routing.md): unruled links open in the
  Profile's General space, never an inferred Project.
- [`product/08`](../product/08-dunton-for-chrome-mvp.md) out of scope: "no
  automatic tab grouping, history import, project inference."
- [`brainstorming/08`](../brainstorming/08-product-risks-and-open-questions.md)
  open question: explicit mode choice vs lifecycle inference — unresolved.
- [`research/00`](../research/00-ai-browser-landscape/findings.md): ChatGPT
  Atlas scheduled to stop 2026-08-09, users redirected to ChatGPT/Codex
  browser-based work; B-00-03 "the competitive opening is deliberate
  provenance, not generic memory."
- Market memory, **not re-verified this session** (revalidate per
  [`REVALIDATION.md`](REVALIDATION.md) before it enters an ADR): Arc → Dia
  pivot and Atlassian's acquisition of The Browser Company (2025); Gemini in
  Chrome; assistant Projects used by a minority of users.

## The argument as run

### A — Can project formation be zero-cost?

*Against explicit:* every organize-your-browser product became a power-user
niche (Arc Spaces, tab groups, assistant Projects); capture is the worst
moment to ask "which Project?"; cold start is a trap because empty Projects
have no payoff.

*Against inference:* inference is surveillance-shaped and Dunton's target
users reject it; wrong containers are a security event when grants are
per-Project; people organize when the container pays (repositories); flat
memory was tried at scale and withdrawn.

*Landing:* the variable is the **timing** of classification, not the
container. Capture is one gesture into a known place (Project window →
that Project; otherwise the General inbox). Filing is proposed later, in
batch, at re-entry, from captured resources only. Scratch is the default
container; mode is lifecycle-inferred. In Dunton Browser the Window→space→
Project binding already makes in-Project capture zero-decision; the
extension needs "last-used Project + General inbox" as its default.

### B — Browser hosts assistant, or assistant hosts browser?

*For assistant-as-host:* people have a relationship with the assistant, not
the browser; distribution follows the assistant; neutral hosts get squeezed;
consumers don't choose providers.

*For browser-as-host:* OpenAI withdrew Atlas eleven days ago and moved
ChatGPT/Codex *inside* existing browsers; TBC's Arc → Dia → Atlassian reads
the same way; identity and sessions live in the browser and agents need them;
Run Grants only make sense with a neutral host; Atlas users' memories died
with Atlas.

*Landing:* browser hosts — for the target (multi-identity, multi-provider,
outlives-the-provider). The real threat is Chrome + Gemini with good-enough
Projects, not an Atlas-shaped product. Dunton for Chrome is the correct hedge
(ride incumbent distribution); Dunton Browser is the moat (own Profiles).
Don't compete on assistant quality; compete on where the record lives and
how many assistants' work converges there.

*Reframe:* the question under both forks is **where does the durable record
live**.

## Disposition backlog

These changes are not accepted product truth. They remain an explicit decision
queue owned by the [research disposition ledger](README.md#open-research-to-contract-work);
apply them together only after a founder decision, because they introduce the
new General inbox concept and settle Project-classification behavior.

- [ ] `brainstorming/08` — resolve the Area/Project/Scratch open question per
  F-02 (explicit capture; Steward filing proposals from captures; lifecycle
  infers mode).
- [ ] `product/00` — add the **General inbox** and re-entry filing proposals;
  state that mode is lifecycle-inferred; keep "avoid forcing taxonomy during
  capture" and make it concrete: capture never prompts for a Project.
- [ ] `product/08` § out of scope — sharpen "no project inference" to "no
  inference *from browsing*; Steward filing proposals from captured resources
  are a later, in-scope feature."
- [ ] `product/04` — name the Attention Inbox as the filing surface for
  deferred classification.
- [ ] `DUNTON.md` § Strategic opportunity — add F-01's win condition and the
  named threat; add a one-line pointer to `soul/`.
- [ ] `research/00` watchlist — add "incumbent browser + incumbent assistant
  project memory" as the primary host-ordering threat to track.

## Gaps

- The General inbox is proposed here; no product doc defines it yet.
- The verify surface (W-01/W-03) and attention/quality (W-03) thin spots have
  no owning doc.
- Arc/Dia/Atlassian and Gemini-in-Chrome claims need dated sources before
  they enter an ADR.
