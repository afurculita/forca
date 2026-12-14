---
title: Dunton — Project Threads — decisions
type: decisions
app: dunton
feature: project-threads
---

# Decisions — Project Threads

Append-only.

## 2026-08-20 — Complete the charter's missing acceptance criteria

**Decision**: Add Acceptance criteria, Verification and handoff, and Contract
links to the charter.

**Reason**: The audit found the queue's #3 item — the launch centrepiece — had
none of the three. A charter without acceptance criteria cannot gate anything.

**Evidence basis**: the feature contract check, which failed this charter on all
three required sections.

## 2026-08-20 — Own ADR-0024-note as stage 2

**Decision**: Provisional page Threads are staged after the base Thread model,
owned by this charter.

**Reason**: A provisional Thread is a *state* of the Thread object. It cannot be
built before the object exists, and giving it a separate charter would recreate
the two-conversation-objects problem ADR-0024 exists to prevent.

**Evidence basis**: ADR-0024-note clause 1 ("one object") and its acceptance
note.

## 2026-08-20 — Excerpt on first send, not on open

**Decision**: A provisional Thread reads no document body until the person sends
their first message.

**Reason**: Preserves ADR-0024's "opening a Thread reads no page body", which
this charter and [extension-hud](../extension-hud/README.md) both cite as an
acceptance criterion — and keeps provenance stable, since excerpt and message
are captured in one moment.

**Evidence basis**: founder decision 2026-08-20; ADR-0024-note clause 3 as
amended. The sitemap page
[06b](../../sitemap/extension/06b-page-chat-and-promotion.md) was corrected to
match, having previously held the excerpt on open.

## 2026-08-20 — Name the Grant family members precisely

**Decision**: Tier 1 takes a scoped consent; Tier 2 takes a Run Grant, plus a
Binding Use Grant for a connector.

**Reason**: The charter previously said "inline Run Grant" for both, which
conflated egress permission with capability authority. ADR-0031 P5 gave these
distinct names precisely so this tier table could be unambiguous.

**Evidence basis**: ADR-0031 P5; the amended [glossary](../../GLOSSARY.md).

## 2026-08-20 — The remembered-consent chip is a tested UI state

**Decision**: A remembered Tier-1 consent must never render the composer
identically to Tier 0, and this has its own test.

**Reason**: The failure is silent and consequential — a person believing they
are answering locally while context egresses to a provider.

**Evidence basis**: the charter's in-scope "remembered-consent indicator" and
ADR-0024's tiered-authority model.

## 2026-09-23 — Base-slice implementation choices

**Decision**: The base Thread slice resolves open questions Q1–Q5 as follows.

- **Q1 — consent lifetime**: time only. "Send once" covers exactly one message;
  "remember" lasts 7 days per Project + provider, revocable from the composer
  chip. No count-based expiry.
- **Q2 — re-entry summary**: computed locally from the record (message count,
  last question, last time). It never calls a model, so it is never an unpriced
  Tier-1 action.
- **Q3 — default retrieval**: none. A message carries only the Resources and
  accepted memories the person ticked; an empty selection is shown as empty.
- **Q4 — no local model**: Tier 0 is unavailable and says so. It is never
  upgraded to a provider. Locality is decided by the Runtime from the
  connection: only an Ollama daemon on loopback serving a non-`:cloud` model is
  local. Ollama `:cloud` models are egress even on localhost.
- **Q5 — MCP connectors**: not in this slice (see below).

**Also decided**:

- Tier 2 in this slice is the ADR-0018 memory path: "Save as memory" creates a
  Runtime-held Draft Change Set; only `knowledge.commit` with the exact
  `memory.propose` Grant writes Project Knowledge and appends a Thread receipt.
- A Tier-1 send also carries up to 20 earlier Thread turns; the confirmation
  names that count alongside the exact sources.
- The egress audit event is written before the provider call, so a crash
  mid-call still leaves evidence that data left the device.
- Cloud providers are declared by the person in `<data dir>/providers.json`
  (`openai_compatible` or `ollama`); API keys come from a named environment
  variable and are never stored in a Project.

**Reason**: Each choice is the conservative reading of the charter's acceptance
criteria and the notes in open-questions.md.

**Deferred, not dropped**: MCP connectors as Tier-2 capabilities (Binding Use
Grant), the HUD surface (extension-hud charter), and stage 2 provisional page
Threads. The charter's launch-bundle statement still requires connectors before
Threads can be called launch-complete.

**Evidence basis**: packages/runtime-core/test/thread-service.test.mjs (16
Runtime-boundary tests, no UI), apps/extension/test/sidepanel-threads.test.mjs
(5 rendered scenarios over a real Runtime), apps/runtime/scripts/selftest.mjs
(tier checks over real Native Messaging framing), and a real gemma4 run.

## 2026-09-24 — Open items after the base slice

**Decision**:

- **Concurrent Runtime processes**: Project writes take a per-Project lock file
  around short read-modify-write sections and apply a mutation to the current
  file. A lock is stale after 10 s or when its owner process is gone.
- **MCP connectors (Q5)**: Connections are declared per device in
  `connections.json`, never in a portable Project, so an imported Project can't
  name a command to run. A Project turns one on through a receipted Binding;
  before that, only the name shows. Tools reach the model only when the person
  ticks the offer for that message. A model's tool call is a proposal; running
  it needs the exact `connector.tool.call` Run Grant plus the Binding Use Grant,
  runs at most once, and leaves a receipt with the result as untrusted data.
  The MCP server receives only PATH, HOME, and its declared env.
- **Stage 2, provisional page Threads**: `threads.ask_provisional` answers and
  writes nothing — no consent record, receipt, or audit event, per
  ADR-0024-note. `threads.promote` checks everything first, then captures,
  creates, and files under an idempotency key; a bound first send promotes and
  answers in one command.
- **Q6 — held page chat**: held in the HUD frame's `sessionStorage`: per tab
  and per top-level site, gone when the tab closes, offered (never silently
  restored) on return. This needs no new `storage` permission.

**Known tension, surfaced**: ADR-0024-note says a provisional Thread leaves no
audit record, so a Tier-1 page-chat send egresses with no durable trace. The
send is still confirmed per message. If policy later requires an egress record
for every send, it needs a device-level audit log outside any Project.

**Evidence basis**: thread-service (18), thread-connectors (5),
thread-provisional (6) Runtime tests; sidepanel-threads (6) and hud (15)
rendered suites; real-extension.e2e.mjs (real Chromium, unpacked extension,
real native host); real gemma4 tool-call run.
