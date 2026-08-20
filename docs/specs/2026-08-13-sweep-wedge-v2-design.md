---
title: Sweep-wedge v2 — cited synthesis on platform rails
type: design-spec
app: dunton
feature: sweep-wedge
surface: extension
status: approved-design
date: 2026-08-13
supersedes: archive/research-copilot/sweep-wedge-v1/PRD.md (wedge-era, 36 stories)
tags: [sweep, synthesis, RS-1, RS-2, hud, extension]
---

# Sweep-wedge v2 — Design

Re-derivation of the sweep-wedge work item onto the platform model, per the
founder direction in
[wedge-rederivation/decisions.md](../features/wedge-rederivation/decisions.md)
(2026-08-13). Brainstormed and approved section-by-section on 2026-08-13.

## Identity

Sweep-wedge v2 **is the cited-synthesis experience** — RS-1 + RS-2 from
[product/07-feature-backlog.md](../product/07-feature-backlog.md) — delivered
on Dunton for Chrome. It targets **roadmap Phase 3** (Runs + captured
Resources + review surface exist). It is NOT the capture/HUD groundwork —
that belongs to the extension MVP
([product/08](../product/08-dunton-for-chrome-mvp.md)), which owns scope
conflicts.

One verb: **Sweep**. No Compare mode, no Ask-this-page — narrowing the
source tray plus a comparative question covers comparison cases with the
same synthesis output shape. (Founder-picked Approach A over explicit
Compare/verb-family alternatives.)

## Decisions taken in this brainstorm

| # | Decision | Choice |
| --- | --- | --- |
| 1 | Identity vs MVP boundary | The synthesis experience (RS-1/RS-2), Phase 3 |
| 2 | Execution model | Gateway Run, **local model (Ollama) first**, agent harnesses (Claude Code, Codex) as explicit fallback / re-run |
| 3 | Mirroring | Out of scope — v2 ends at the Dunton Project; platform mirroring picks artifacts up later |
| 4 | Capture semantics | **Capture all swept pages** as Project Resources, then synthesize over the captures |
| 5 | Surfaces | HUD invokes → side panel reviews → long drafts escalate to a full Project review page |

## Scope

**In:** HUD-first invocation · source tray with capture guards · optional
question · capture-all-swept-pages · one synthesis Run type through the
Runtime agent gateway (local-first provider policy) · side-panel review with
per-claim citations · full-page escalation for long drafts ·
re-run-with-stronger-provider · explicit confirm-before-save ·
durable Run state (survives browser close) · Synthesis artifact with
provenance in the Project.

**Out (with homes):** mirroring (platform binding feature, amendment D) ·
RS-3…RS-6 (Phase 6) · Compare / Ask-this-page as distinct verbs (future
items if wanted) · graduated approval modes (v2 always confirms; loosening
is the platform successor of wedge FQ-4) · anything Notion-specific.

## User flow

1. **Summon** — hotkey or toolbar → HUD compact line over the page: bound
   Project (from the MVP's window↔Project binding), source count, provider
   chip. Zero pickers. The provider chip is remembered **per window**
   (successor of wedge US-12/US-13, a gap the rederivation audit flagged).
2. **Tray** — current window's tabs, preselected except sensitive pages
   (login/payment/admin/form-heavy — MVP capture guards decide; per-tab
   override visible). Per-tab payload preview: origin, canonical URL,
   bounded excerpt, size. Optional **question field**; empty = "synthesize
   what these pages say".
3. **Sweep** — selected tabs are captured as Project Resources (visible
   per-tab progress), then one synthesis Run dispatches through the Runtime
   gateway. Default provider: local model (Ollama); the window's provider
   chip can pre-select a stronger one.
4. **Progress** — compact HUD line shows Run state. The Run is
   Runtime-owned: closing the tab or browser does not kill it; the side
   panel surfaces it on reopen.
5. **Review (side panel)** — answer summary · cited claims (citation chip →
   source excerpt + URL + capture timestamp) · open questions. Local-model
   outputs carry a quality banner offering **"re-run with a stronger
   provider"** (same sources, same question, new Run). **"Open as page"**
   (→ full-width Project review view) is always available; the side panel
   promotes it visually when the draft overflows the panel — no hard
   threshold, no forced switch.
6. **Save** — explicit confirm, always (review-before-write). The artifact
   records provenance: Run id, provider chain, question, links to every
   source Resource.
7. **Failures are partial, never fatal** — see § Error handling.

## Architecture

Three trust zones; everything privileged is Runtime-side. The extension is a
thin client (no credentials, no model calls, no file access; page text
extracted only on explicit invoke, tagged untrusted).

```text
Dunton for Chrome (MV3)          Dunton Runtime (native service)      Providers
┌────────────────────────┐       ┌────────────────────────────────┐
│ HUD overlay        ①  │       │ Capture pipeline           ③  │   ┌─────────────┐
│  compact · tray ·      │  ②   │  guards · canonical URL ·      │   │ Ollama      │
│  question · progress   │ ⇄NM  │  excerpt · hash · provenance   │   │ (default ⑤a)│
│ Side panel  review ⑥  │       │ Run manager                ④  │   ├─────────────┤
│  save confirm      ⑦  │       │  durable · live-reconnectable  │   │ Harnesses   │
│ Review page       ⑥b  │       │ Agent gateway              ⑤  │ → │ Claude Code/ │
└────────────────────────┘       │  providers · credentials ·     │   │ Codex (⑤b)  │
                                 │  egress · prompt assembly      │   └─────────────┘
                                 │ Project store              ⑦  │
                                 └────────────────────────────────┘
```

① invoke + narrow tray → ② typed sweep request over Native Messaging →
③ capture selected tabs as Resources → ④ create durable Run → ⑤ gateway
executes (local first, stronger on request) → ⑥ review in side panel
(⑥b full page) → ⑦ explicit confirm writes the artifact.

**Inherited, not built** (the reason v2 is a feature, not a subsystem):

- Capture safety (sensitive-page guards, caps, `untrusted_web_content`
  tagging) — MVP pipeline as-is.
- Process safety — wedge US-24…US-28 (injection-safe spawn, closed contract,
  frame validation) are the gateway's contract now.
- Credentials + egress — Runtime brokerage; the extension never sees keys.
- Durability — Run manager owns job state; wedge US-29/30/31 resilience is
  standard Run behavior.

The extension⇄Runtime sweep request/response remains a **typed, versioned
contract** (the surviving essence of the wedge's closed action contract).

## Data model

Synthesis record in the Project (DPPS-portable, prefixed id `syn_…`):

- **Header**: project id, optional question, status, provider chain
  (requested → actually used), created/completed timestamps, Run id.
- **Body**: `answer` (summary) · `claims[]` — each `{text, citations[]}`,
  citation = `{resource_id, excerpt, capture_timestamp, url}` pointing at
  the captured Resource, never the live web · `open_questions[]`.
- **RS-2 invariant, enforced structurally**: model output is schema-validated
  (Zod) before rendering. A claim the model failed to cite renders with a
  visible "uncited" badge and saves flagged as such — honest, never silently
  passed or dropped. (DUNTON.md security principle: agent-produced research
  claims carry source citations.)
- **Relationships**: artifact ↔ source Resources are first-class links —
  deliberately the substrate RS-3 (delta) needs in Phase 6.

## Error handling

| Failure | Behavior |
| --- | --- |
| Tab extraction fails | Skip with URL-only stub citation; sweep proceeds; per-source retry in tray |
| Model output malformed | Structured `invalid_result`: error state, re-run/switch-provider offered, no save control rendered |
| Run fails / times out | Tray + question preserved verbatim; Retry or provider switch creates a new bounded Run proposal for the same safe scope, with policy rechecked and a fresh base revision where applicable; the terminal Run never resumes or retargets |
| Browser closes mid-Run | Run continues in Runtime; side panel surfaces it on reopen |
| Save fails / Runtime down | Draft retained locally with explicit Retry; never background replay; Runtime health indicator per MVP recovery flow |

## Testing

- **Unit**: output schema validation, claim→Resource citation mapping, tray
  guard logic (sensitive defaults), provider-chain fallback rules.
- **Contract**: typed sweep request/response over Native Messaging —
  versioned; malformed frames rejected.
- **e2e (headless Playwright)**: HUD invoke → narrow tray → mock-gateway Run
  → review render (citations expand) → confirm → artifact in Project.
- **qa-manual**: one real pass with Ollama and one with a harness fallback —
  cited-synthesis quality is a judgment call no assertion catches.

## Visual design

Per founder policy (2026-08-10), this spec pins **behavior only**. Layout,
grouping visuals, typography, and copy tone are decided in Claude Design.
Relevant salvage: sitemap briefs 10 (HUD layouts), 20 (source tray),
21 (payload inspector), 31 (draft review), 32 (confirm/receipts), 30
(progress/durable job) — all marked for re-derivation to Project semantics;
the surface-agnostic Claude Design canvas package (ADR-0010) carries over.

## Housekeeping this design implies

- `features/sweep-wedge/.work/STATE.md` is 6 days stale (still says
  L2.backlog, blocked on the design track, 16 parked wedge-era issues).
  On spec approval it should be re-pointed at this spec; the 16 issues are
  superseded (their salvageable content is cited above).
- FQ-numbering collision between `archive/research-copilot/sweep-wedge-v1/decisions.md` and
  the historical product spec revision note — renumber before reusing IDs.
- Wedge PRD remains on disk as historical record (`surface:
  historical-wedge` framing applies); it is superseded by this spec.
