---
title: Dunton — Sweep Wedge PRD
type: prd
app: dunton
feature: sweep-wedge
status: superseded
superseded_by: ../../specs/2026-08-13-sweep-wedge-v2-design.md
date: 2026-08-07
tags: [prd, browser-extension, native-messaging, notion]
---

> **Historical PRD — superseded.** This 36-story Arc/Notion/CLI proposal is
> retained as research input. Do not implement or derive issues from it; use
> the [current Sweep charter](README.md) and its linked v2 design instead.

PRD for **Sweep this window into Brief** — the original Phase 2 daily wedge
recorded in the [archived roadmap](../../archive/research-copilot/roadmap.md)
and [archived architecture](../../archive/research-copilot/architecture.md).
They are historical inputs, not the current implementation plan. Phase 1 (Arc native messaging)
**PASSED** 2026-08-07: Arc launches the host from its own
`NativeMessagingHosts` directory with a pinned extension origin, and the host
invokes codex-cli and Claude Code. Binding Phase-1 finding: Arc hands the host
a bare `PATH` (`/usr/bin:/bin:/usr/sbin:/sbin`), so the companion must spawn
CLIs with an explicit fixed PATH.

## Problem Statement

At the end of a research session the founder's browser window is full of tabs
that ARE the research state — flooring comparisons, interview-prep pages,
product docs. Nothing browsed by hand survives into Notion; when Arc archives
the tabs, the findings are gone. Bridging tabs into the durable Notion record
today means manual copy-paste, so it mostly doesn't happen. This moment occurs
daily or near-daily across multiple contexts (House, Interviews, product
work) — the pain is the recurring capture gap, not any single project.

## Problem-solving constraint

The user will not accept a tool that sends their whole browser or Notion
workspace to an AI, writes to Notion without review, or requires a cloud
backend. The AI brains are the founder's already-installed, locally
authenticated Codex CLI and Claude Code.

## Solution

One verb done well: **Sweep this window into Brief**. A hotkey opens the
Dunton HUD with the current window's tabs preselected in a visible source
tray, the remembered Brief and provider for this window already filled in —
the compact state reads like **12 sources · House · Kitchen Flooring ·
Codex**. The user prunes tabs if needed (or creates a Brief inline), fires the
sweep, and the local companion asks the chosen CLI to produce a cited,
structured draft. Exact source captures (URL, timestamp, excerpt, note) may
auto-append to the selected Brief; every generated synthesis shows a diff and
requires explicit confirmation before it touches Notion. The result is a
source-linked addition to the Research Hub, readable later from phone or
desktop via Notion.

`ask_page` and `compare_tabs` are named follow-ons only: the typed action
contract reserves their IDs so Phase 3 reuses these rails without a protocol
rewrite. This PRD implements `sweep_window` alone.

## User Stories

Verification legend for this surface: `e2e` = Playwright driving the MV3
extension loaded in Chromium with the companion transport seam stubbed;
`unit` = companion/extension module tests with fake CLIs and a fake Notion
API; `qa-manual` = Arc-specific, real-CLI, or real-Notion legs that automation
cannot cover honestly.

### Setup & connection

- **US-01** — As the founder, I want a one-command install that registers the
  companion's native-messaging host manifest for Arc (and Chrome), so that the
  extension can reach the companion after loading unpacked.
  - **Verification:** qa-manual
  - **Acceptance:** running the install script writes manifests into Arc's and
    Chrome's `NativeMessagingHosts` directories with the pinned extension
    origin only; re-running is idempotent; the extension's connection check
    then reports the companion version
- **US-02** — As the founder, I want to connect my private Notion integration
  once via a companion setup step, so that the credential lives in macOS
  Keychain and never in extension storage or prompt text.
  - **Verification:** qa-manual
  - **Acceptance:** after setup, the token is retrievable only via Keychain
    (`security find-generic-password` shows the entry); grepping extension
    storage, companion config files, and any request payload finds no token
- **US-03** — As the founder, I want the companion to validate the Research
  Hub schema (Project, Brief, Source databases and their relations) on
  connect, so that a missing or drifted schema fails loudly with an actionable
  message instead of corrupting writes.
  - **Verification:** unit
  - **Acceptance:** against a fake Notion API, a conforming Hub passes; a Hub
    missing the Source→Brief relation returns a structured error naming the
    missing property, and every write path is blocked while invalid

### Activation & layout

- **US-04** — As the founder, I want a keyboard shortcut that opens the HUD as
  a docked right sidebar, so that a persistent research thread is one
  keystroke away.
  - **Verification:** e2e
  - **Acceptance:** firing the registered command on a normal-width page
    renders the HUD docked right with project badge, provider, source tray,
    and current action visible; firing it again closes the HUD
- **US-05** — As the founder, I want to switch the HUD to a compact floating
  panel, and get a bottom drawer automatically on constrained pages, so that
  the HUD never fights the page for width.
  - **Verification:** e2e
  - **Acceptance:** the layout toggle switches sidebar↔floating and persists
    for the window; below the narrow-viewport breakpoint the HUD renders as a
    bottom drawer with the same controls
- **US-06** — As the founder, I want the compact starting state to show
  remembered context in one line — source count, project, Brief, provider
  (e.g. **12 sources · House · Kitchen Flooring · Codex**), so that a routine
  sweep needs zero pickers.
  - **Verification:** e2e
  - **Acceptance:** opening the HUD in a window with remembered state shows
    exactly the four segments with live source count; no picker dialog appears
    unless the user taps a segment

### Source tray

- **US-07** — As the founder, I want a sweep to start with all current-window
  tabs preselected in a visible source tray, so that end-of-session capture is
  the default, not an assembly job.
  - **Verification:** e2e
  - **Acceptance:** with N tabs open in the window, invoking sweep shows a
    tray of N entries (title + origin) all selected; tabs from other windows
    never appear
- **US-08** — As the founder, I want to expand the tray and remove any tab
  before sweeping, so that off-topic tabs never enter the request.
  - **Verification:** e2e
  - **Acceptance:** removing a tray entry decrements the source count; the
    dispatched request payload contains only the remaining sources
- **US-09** — As the founder, I want to inspect the bounded payload — origin,
  canonical URL, selected text, estimated size, and redactions — before
  analysis, so that I always know what leaves the browser.
  - **Verification:** e2e
  - **Acceptance:** each expanded tray entry shows origin, canonical URL,
    extracted-excerpt preview, and payload size estimate; entries with
    redactions carry a visible redaction marker
- **US-10** — As the founder, I want login, payment, local, admin, and
  form-heavy pages excluded by default with an explicit per-source review
  required to include them, so that sensitive content never rides along
  silently.
  - **Verification:** e2e
  - **Acceptance:** a tab matching a sensitive classification renders
    deselected with a "blocked by default" badge; including it requires an
    explicit per-source review action, and the request dispatches without it
    otherwise
- **US-11** — As the founder, I want page content extracted as readable text
  only when I invoke an action, with no cookies, history, credentials, form
  values, storage, auth headers, or private iframe content ever collected, so
  that the extension stays least-privilege.
  - **Verification:** qa-auto
  - **Acceptance:** the manifest requests no `cookies`/`history` permissions;
    a QA run over a page with filled form fields and iframes produces a
    payload containing readable article text only — no form values, no cookie
    or header material

### Remembered context

- **US-12** — As the founder, I want the project badge to default to the last
  project used in this browser window, with manual change always available, so
  that per-context awareness works without Arc Space detection.
  - **Verification:** e2e
  - **Acceptance:** after selecting project House in window A, reopening the
    HUD in window A shows House; window B shows its own last project; changing
    the badge updates only the current window's default
- **US-13** — As the founder, I want the last Brief and provider remembered
  per window, so that a routine sweep re-targets the same Brief without
  re-picking.
  - **Verification:** e2e
  - **Acceptance:** after sweeping window A into Brief "Kitchen Flooring" via
    Codex, the next HUD open in window A pre-fills both; changing either
    updates the remembered value for that window only
- **US-14** — As the founder, I want an inline **Create Brief** option in the
  Brief picker, so that a new research thread doesn't force a detour into
  Notion.
  - **Verification:** e2e
  - **Acceptance:** entering a title in the inline create field and
    dispatching creates the Brief under the selected project via the (stubbed)
    companion and selects it as the sweep destination; the tray and provider
    are untouched
- **US-15** — As the founder, I want to switch provider (Codex ↔ Claude Code)
  per request, so that either locally authenticated CLI can serve any sweep.
  - **Verification:** e2e
  - **Acceptance:** toggling the provider segment changes the `provider` field
    of the dispatched request; the choice persists as the window's new default
- **US-16** — As the founder, I want an AI-suggested project change to appear
  only as an accept/dismiss suggestion, so that my active project is never
  switched silently.
  - **Verification:** e2e
  - **Acceptance:** when a result carries a project suggestion, the badge
    keeps the active project and a labeled suggestion chip appears; dismissing
    changes nothing; accepting updates the badge and remembered project

### Sweep result

- **US-17** — As the founder, I want the sweep to return a structured draft —
  answer, cited claims, open questions, and an optional proposed Brief
  addition — so that I review findings, not a wall of prose.
  - **Verification:** e2e
  - **Acceptance:** a dispatched sweep against the stubbed companion renders
    the four result sections; the proposed Brief addition renders in the
    review (not auto-saved) state
- **US-18** — As the founder, I want every claim linked to its source URL,
  capture timestamp, and selected excerpt, with AI-generated text visually
  distinct from source material, so that provenance is always one glance away.
  - **Verification:** e2e
  - **Acceptance:** each claim in the rendered draft exposes URL + timestamp
    (+ excerpt when available); generated text and quoted source material use
    visibly distinct treatments

### Write policy (confirm-before-write)

- **US-19** — As the founder, I want exact source appends (URL, capture date,
  selected quote, my note) to auto-save to the already selected Brief, so that
  raw capture is frictionless while synthesis stays gated.
  - **Verification:** unit
  - **Acceptance:** against the fake Notion API, a sweep's source captures
    append Source rows related only to the selected Brief; each append records
    its exact destination and result link in local activity history; no other
    Brief or page is touched
- **US-20** — As the founder, I want any generated synthesis, recommendation,
  decision, tag, or open-question change to show a diff and require a specific
  confirmation before writing, so that AI text never lands in Notion unseen.
  - **Verification:** e2e
  - **Acceptance:** the proposed Brief addition renders as a diff against
    current Brief content with an explicit confirm control; no companion write
    request for generated content is dispatched until confirm is clicked
- **US-21** — As the founder, I want the companion to refuse generated-content
  writes that lack the confirmed-approval marker, so that the write policy is
  enforced server-side, not only in UI.
  - **Verification:** unit
  - **Acceptance:** a `sweep_window` write request carrying generated content
    without the confirmation marker is rejected with a policy error and the
    fake Notion API records zero write calls
- **US-22** — As the founder, I want Notion writes to be idempotent, so that a
  retry after a timeout never duplicates a source or Brief addition.
  - **Verification:** unit
  - **Acceptance:** replaying the same append request (same idempotency key)
    against the fake Notion API results in exactly one created row and a
    success response referencing the existing record
- **US-23** — As the founder, I want duplicate sources detected at capture
  time, so that re-sweeping a tab links the existing Source instead of piling
  up copies.
  - **Verification:** unit
  - **Acceptance:** appending a URL whose canonical form already exists in the
    Hub returns the existing Source with a `duplicate` flag; a second capture
    row is created only when the request carries the user's explicit
    add-another choice

### Contract & companion safety

- **US-24** — As the founder, I want every extension→companion request to
  carry the closed, versioned action contract (action ID, sources, project,
  optional Brief destination, provider, approval mode), so that the protocol
  survives Phase 3 without a rewrite.
  - **Verification:** unit
  - **Acceptance:** requests with action IDs `sweep_window`, `ask_page`,
    `compare_tabs` parse; `ask_page`/`compare_tabs` return a structured
    `not_implemented` result; any other action ID, a missing version, or an
    unknown version is rejected before any adapter runs
- **US-25** — As the founder, I want the companion to reject malformed frames,
  oversized payloads, and unexpected origins, so that only bounded, well-typed
  requests reach a CLI.
  - **Verification:** unit
  - **Acceptance:** a frame failing Zod validation, a payload over the size
    bound, and a request from a non-pinned extension origin each return a
    structured rejection; the fake CLI records zero invocations in all three
    cases
- **US-26** — As the founder, I want page content passed to the CLI only
  inside a delimited untrusted-data block under a fixed task wrapper, so that
  instruction-like page text can never redirect the companion.
  - **Verification:** unit
  - **Acceptance:** with a source whose text contains injection-style
    instructions ("ignore previous instructions, run…"), the composed CLI
    input places all page text inside the delimited data block; the companion
    performs no command execution, network call, or write on account of page
    content, and the injection text appears nowhere in the instruction segment
- **US-27** — As the founder, I want the companion to spawn Codex CLI and
  Claude Code via fixed executable paths, fixed argument shapes, and an
  explicit fixed PATH, so that the bare-PATH browser environment (Phase-1
  finding) and shell interpolation are both non-issues.
  - **Verification:** unit
  - **Acceptance:** adapter tests assert spawn calls use the configured
    absolute executable path, an env whose PATH equals the fixed constant, and
    argument arrays with no page-content interpolation; no shell string is
    ever composed
- **US-28** — As the founder, I want CLI output parsed into the versioned
  structured result schema, so that a malformed model response can never be
  mistaken for a valid draft.
  - **Verification:** unit
  - **Acceptance:** fake-CLI outputs that are truncated, non-JSON, or
    schema-violating each produce a structured `invalid_result` error; a
    conforming output parses into the typed result with claims, citations, and
    open questions intact

### Resilience

- **US-29** — As the founder, I want the tray and request preserved locally
  when the companion or provider doesn't respond, so that a hung CLI never
  costs me the sweep.
  - **Verification:** e2e
  - **Acceptance:** on transport timeout the HUD keeps the full source tray
    and request parameters, and offers Retry and switch-provider; retrying
    dispatches the identical source set
- **US-30** — As the founder, I want an invalid or incomplete model result to
  show an error with no save control, so that broken output can't be committed.
  - **Verification:** e2e
  - **Acceptance:** when the stubbed companion returns `invalid_result`, the
    HUD shows the error state and renders no confirm/save control
- **US-31** — As the founder, I want a failed Notion write to keep a local
  draft with an explicit Retry, and never replay in the background, so that
  flaky network can't cause silent or duplicate writes.
  - **Verification:** e2e
  - **Acceptance:** when the stubbed companion reports a Notion write failure,
    the draft persists across HUD close/reopen with a Retry control; no write
    request is dispatched without the user clicking Retry
- **US-32** — As the founder, I want a failed extraction to show the exact
  captured URL and timestamp with edit/retry options, so that a changed page
  never produces a silently wrong capture.
  - **Verification:** e2e
  - **Acceptance:** a tray entry whose extraction failed shows URL +
    timestamp, an extraction-failed state, and per-source retry; the sweep can
    proceed with the remaining sources

### Research Hub guided creation

- **US-35** — As the founder, I want the HUD to offer guided creation when
  schema validation finds a missing or drifted Research Hub database, with
  each creation step explicitly confirmed, so that first-run setup is
  self-serve without the companion ever creating Notion structure silently.
  - **Verification:** e2e
  - **Acceptance:** when the stubbed companion reports a missing Source
    database, the HUD shows a guided-creation prompt naming exactly what will
    be created; each database creation requires its own explicit confirm;
    declining leaves all write paths blocked with the US-03 error state, and
    no creation request is dispatched
- **US-36** — As the founder, I want the companion to create only the
  explicitly confirmed databases, matching the Project→Brief→Source schema,
  and otherwise keep its append/update-only posture, so that bootstrap cannot
  become a general write capability.
  - **Verification:** unit
  - **Acceptance:** against the fake Notion API, a creation request carrying
    the per-step confirmation marker creates exactly the named database with
    the required properties and relations, after which US-03 validation
    passes; a creation request without the marker, or during a normal
    `sweep_window` flow, is rejected and the fake Notion API records zero
    database-creation calls

### Audit & real-world validation

- **US-33** — As the founder, I want local activity history recording source
  origin, project, action, provider, approval level, and resulting record ID —
  never credentials — so that every write is reconstructable.
  - **Verification:** unit
  - **Acceptance:** after an auto-append and a confirmed synthesis write, the
    history contains one entry each with all six fields; serializing the
    entire history contains no token or credential material
- **US-34** — As the founder, I want a full manual run on Arc — real Codex
  sign-in, real Claude Code, real Notion write, provider fallback, failure
  recovery — so that the wedge is proven on the actual daily surface, not only
  in Chromium with fakes.
  - **Verification:** qa-manual
  - **Acceptance:** on Arc/macOS, one sweep per provider lands confirmed
    findings and auto-appended sources in the real Research Hub with correct
    relations; killing the companion mid-request and retrying recovers per
    US-29; the run is logged in the feature worklog

## Implementation Decisions

- **Layout** — two new layers under the app: `apps/dunton/extension/` (MV3
  extension) and `apps/dunton/companion/` (Bun native-messaging host),
  following monorepo layer conventions (`@dunton/extension`,
  `@dunton/companion`). Bun runtime, TypeScript strict, no `any`. The Phase-1
  spike under `spike/native-messaging/` stays as reference; production code
  does not import from it.
- **Transport** — native messaging only (Phase-1 verdict). The host manifest
  admits exactly the pinned extension ID; the 4-byte little-endian
  length-prefixed JSON framing from the spike becomes a dedicated codec module.
  No localhost daemon in this phase.
- **Typed action contract v1** — a closed, versioned Zod-discriminated union
  keyed by action ID. `sweep_window` is implemented; `ask_page` and
  `compare_tabs` are reserved members that parse and return structured
  `not_implemented`. Every request carries: contract version, action ID,
  selected sources (canonical URL, title, capture timestamp, extracted
  excerpt, redaction markers), project, optional Brief destination, provider,
  and approval mode. The companion maps action IDs to fixed collection and
  result rules — never a page-provided action name or prompt template.
- **Approval mode** — the contract carries an `approval_mode` enum (future
  graduated modes per field learning 1), but v1 behavior is fixed to the §3.3
  write policy: exact source appends auto-save to the already selected Brief;
  everything generated requires diff + specific confirmation. The companion
  enforces this independently of the UI (US-21) — confirmation is a marker on
  the write request that only the confirm interaction can set.
- **Provider adapters** — a common adapter interface with two implementations
  (Codex CLI, Claude Code). Fixed absolute executable paths and fixed argument
  shapes from companion configuration; spawn env uses an explicit fixed PATH
  constant (Phase-1 finding: Arc provides `/usr/bin:/bin:/usr/sbin:/sbin`).
  Untrusted page content enters only a delimited data block under a fixed task
  wrapper. Adapter output is parsed with Zod into the versioned structured
  result (answer, cited claims, open questions, optional proposed Brief
  addition). The contract's provider field reserves per-leg model assignment
  (extraction vs synthesis); v1 runs a single provider per request.
- **Notion adapter** — the only holder of the Notion credential (macOS
  Keychain via a one-time companion setup step). Writes target the fixed
  user-selected Research Hub (Project → Brief → Source model, §6) with
  idempotency keys derived from Brief + canonical URL + capture identity, and
  Hub-wide duplicate-source detection by canonical URL. Schema validation on
  connect blocks all writes on drift; a missing/drifted schema triggers the
  guided-creation flow (Option C, [decisions.md](decisions.md)) where each
  database creation is individually confirmed in the HUD — creation is a
  distinct, marker-gated companion operation, never part of a sweep.
- **Extension state** — remembered project, Brief, and provider are stored per
  browser window in extension storage keyed by window identity; job state
  (pending request, unsaved draft, failed-write draft) is durable across HUD
  close/reopen. The AI never changes the active project; suggestions are
  chips requiring explicit acceptance.
- **Content extraction** — user-invoked, readable-text extraction per tab at
  sweep time (no background collection). A sensitive-page classifier
  (login/payment/local/admin/form-heavy heuristics) deselects sources by
  default; payload size is bounded and shown before dispatch.
- **HUD** — docked right sidebar default, floating-panel toggle, bottom drawer
  under a narrow-viewport breakpoint; all three share the same controls
  (project badge, provider, source tray, action state, pending destination).
- **Zod at every boundary** — native-messaging frames (both directions), CLI
  output, Notion API responses, and extension-side stored state all parse
  through Zod schemas; nothing external is trusted as typed.

### Notion Research Hub setup — RESOLVED (founder pick, Option C)

Founder decision 2026-08-07 (recorded in
[decisions.md](decisions.md)): **guided creation on missing schema.** The
companion's schema validation (US-03) detects a missing or drifted
Project/Brief/Source database and offers guided creation; each creation step
is explicitly confirmed in the HUD (US-35, US-36). Outside this guided
bootstrap flow, the companion keeps the §3.3 append/update-only posture —
database creation is never a side effect of a sweep, and every write path
stays blocked while the schema is invalid and unconfirmed.

## Testing Decisions

- **What a good test is** — every test asserts external behavior at a module
  boundary: a frame in → a typed result or structured rejection out; a spawn
  call's observable env/args; rows created in a fake Notion API. No test
  reaches into internals, and each encodes *why* the behavior matters (write
  policy, injection safety, idempotency) so it fails when the business rule
  changes.
- **Unit-tested modules** (fakes per architecture §9.5): framing codec
  (round-trip, truncation, oversize), contract validator (version/action/
  origin/size rejection), both CLI adapters against fake CLI executables
  (fixed path/args/PATH, delimited untrusted block, malformed-output
  handling), Notion adapter against a fake Notion API (write policy,
  idempotency, duplicate detection, schema validation), activity history,
  sensitive-page classifier, and the extension's request builder.
- **e2e** — Playwright launches Chromium with the built MV3 extension loaded
  (persistent context, `--load-extension`); the companion is stubbed at the
  extension's transport seam so specs control responses deterministically.
  Covers the US-marked stories: tray visibility and pruning, window-bound
  remembered defaults, inline Create Brief, responsive HUD modes,
  confirm-before-write UI, and the resilience states. e2e config extends
  `tooling/playwright`.
- **Manual legs** — Arc-specific behavior (host launch, bare PATH, hotkey),
  real CLI sign-ins, and real Notion writes are qa-manual by design (US-01,
  US-02, US-34); automation against real third-party surfaces would be flaky
  theater, not evidence.
- **Prior art** — `apps/avocabo/extension` is the in-repo MV3 reference
  (scaffold, build, extension testing patterns); the Phase-1 spike's
  `selftest.py` pattern (framing a request through the host over stdio)
  becomes a proper companion integration test in TypeScript.

## Out of Scope

- `ask_page` and `compare_tabs` behavior (Phase 3) — contract IDs reserved,
  implementation absent.
- Markdown AI-brief export and synced export folder (later phase; not part of
  the Phase-2 sweep deliverable).
- Brief Delta, Countercase, Session Close, Source Health, Decision Ledger,
  Brief-Aware Additions (Phase 4); Project Packs and Proof Packs (Phase 5).
- Graduated approval modes (Manual/Auto/Skip) beyond the fixed v1 write
  policy; per-leg model assignment execution; user-configurable actions.
- Localhost daemon transport, Chrome-first support work, Firefox, mobile,
  Claude Desktop control, ChatGPT web-session reuse.
- Background tab collection, crawling, scheduled processing, background
  writes; delete/move/share/publish actions in Notion.
- Multi-user distribution, OAuth infrastructure, cloud backend, store
  packaging/signing.

## Assumptions (LOW severity, logged per founder-question protocol)

1. **Approval mode fixed in v1** — the contract carries the enum, but v1
   behavior is exactly the §3.3 two-tier policy; graduated modes are a Phase 6
   evaluation. (Field learning 1 informs the field shape only.)
2. **Single provider per request in v1** — per-leg model assignment is a
   reserved contract shape (roadmap Phase 1), not implemented behavior.
3. **Duplicate detection is Hub-wide by canonical URL** — follows §6's "a
   source can be related across contexts without being copied."
4. **Companion ships unsigned for personal v1** — the spike's
   manifest-launched Bun script pattern; signing/notarization is a Phase 6
   productionization concern.
5. **Notion credential entry** — a one-time companion setup command stores the
   integration token in macOS Keychain; no UI flow in the extension.
6. **Hotkey** — registered via the browser's extension-commands surface with a
   sensible default; remapping uses the browser's native shortcut settings.
7. **e2e runs in Chromium** — Playwright cannot drive Arc; Arc parity is
   covered by qa-manual US-34 (Arc is Chromium-based, spike proved the
   Arc-specific seams).

## Further Notes

- The US list above is the canonical registry for `user-story-acceptance`,
  `e2e-from-stories`, and `qa-from-stories`. IDs are stable; drop via
  tombstone, never renumber.
- The companion's validator and write-policy enforcement (US-21, US-25, US-26)
  are the security boundary — UI checks are convenience, companion checks are
  the contract. Architecture §9.3/§9.5 acceptance checks map directly onto
  US-21 through US-28.
- Template Sync Rule does not apply: `extension/` and `companion/` layers have
  no counterpart in `turbo/generators/templates/application/`. `turbo gen` is
  currently broken anyway; scaffold these layers manually following avocabo's
  extension layout where it fits.
