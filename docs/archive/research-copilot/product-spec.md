---
surface: historical-wedge
title: Historical — Dunton Research Copilot Wedge Product Specification
type: product-spec
app: dunton
ecosystem: standalone
status: superseded
archived: 2026-08-14
version: 1.0
created: 2026-08-07
last-updated: 2026-08-07
revision-note: v1.0 — all four founder questions resolved 2026-08-07 (features/sweep-wedge/decisions.md). FQ-1 Markdown export (F-26) promoted to T2; FQ-2 add_to_brief (F-16) confirmed T2 as fourth typed contract action ID; FQ-3 all four proposed-new accepted (F-13 T1; F-23 conservative URL-match-on-HUD-open variant, F-24, F-25 T3); FQ-4 graduated approval modes (F-29, Manual/Confirm/Auto) pulled from T5 to T3. Zero PENDING-FOUNDER sections remain.
research-basis: validated discovery (browser-action-hud), approved architecture, roadmap phases 0–6, competitive research rounds 00–01, sweep-wedge PRD + FQ-1 decision
tags: [product-spec, dunton, personal-research]
---

# Dunton Product Specification

> **Historical document — superseded.** This records the original
> research-capture wedge for provenance and feature re-derivation. It is not
> a current product specification or implementation plan.
>
> **Use instead:** [Dunton Project Constitution](../../DUNTON.md),
> [browser-first platform architecture](../../architecture/07-browser-first-platform.md),
> and [wedge re-derivation](../../features/wedge-rederivation/README.md).
>
> **Translation:** Notion Brief → canonical local Dunton Project with optional
> mirror; native companion → Dunton Runtime and Dunton Desktop pairing; typed
> wedge actions → bounded Runs with explicit capability grants; HUD → a shared
> Dunton presentation surface.

This is the full-product specification: every feature across all roadmap
phases, plus the complete surface inventory that feeds sitemap and design
work. The sweep-wedge PRD remains the binding T1 contract (§8).

## 1. Product Identity

**What it is.** Dunton is a personal, desktop-first research copilot that
turns active web research into durable, source-linked project knowledge
without leaving the browser. Its home is an adaptive HUD inside Arc on macOS;
its brain is the founder's locally authenticated Codex CLI or Claude Code;
its canonical record is a Notion Research Hub (Project → Brief → Source).

**The moment it owns.** End of a research session: tabs full, findings
unsaved, the browser window about to be archived. One hotkey sweeps the
window into the right Brief with citations — daily-usable from day one.

**What it is not.** Not a chat tab, tab manager, crawler, or general browser
agent. Not an autonomous automation tool. It never browses on its own, never
writes without policy, never sends the whole browser or Notion workspace to
an AI (architecture §10, carried forward in §6 below).

**Trajectory.** Founder-personal through the daily-sweep phases; designed
productionizable. Founder intent (2026-08): Dunton grows into the primary
extension for AI-assisted internet consumption and eventually a public
product — a "when", not an "if" (roadmap Phase 6).

## 2. Founding User & Research Contexts

The founding user keeps separate Arc contexts, lives in Notion, and reads
research output from ChatGPT/Claude on phone and desktop. Three concrete
recurring contexts (discovery, confirmed 2026-08-07; pain is uniform across
all three — per-context awareness itself is the killer feature):

### 2.1 House

Ten tabs comparing kitchen flooring: two manufacturer pages, a forum thread,
three retailer listings, an installation guide. Session over. Hotkey → HUD
opens reading **10 sources · House · Kitchen Flooring · Codex**. Two retailer
tabs get removed from the tray, sweep runs, and a cited draft comes back:
per-claim quotes, a price comparison, two open questions ("underfloor heating
compatibility unverified"). Confirm → the Kitchen Flooring Brief in Notion
gains the sources and synthesis. That evening, in a showroom, the Brief is
readable from the Notion app on the phone.

### 2.2 Interviews

Prep for an Acme interview: company site, funding news, two engineering blog
posts, a Glassdoor thread. The window was last used for House research, so
the badge still says **House**; Dunton shows a suggestion chip — "These
sources look like *Interviews / Acme prep*" — which the user explicitly
accepts (never auto-switched). Sweep lands in the "Acme interview prep"
Brief. Later, `ask_page` on the CTO's latest post answers "what does this
imply about their infra stack?" against the page content, cited, and offers
the answer as a Brief addition.

### 2.3 Product work

Evaluating three competing SDKs across docs, pricing pages, and GitHub
issues. `compare_tabs` on five deliberately selected tabs returns a
comparison matrix with per-claim citations and a Countercase (T3): "the
benchmark favoring SDK A comes from SDK A's own blog." At session end,
Session Close (T3) captures the conclusion, confidence, and a "resume here"
handoff; a Proof Pack (T4) exports a Markdown packet the founder pastes into
a Claude conversation from the phone.

## 3. Feature Inventory

Tiers: **T1** wedge (ships first) · **T2** rails reuse · **T3** decision
memory · **T4** sharing/packs · **T5** deliberate expansion. HUD-platform
features are cataloged as features, not plumbing. All formerly `proposed-new`
features were accepted by the founder on 2026-08-07 (§9, decisions.md).

| Tier | Features |
| --- | --- |
| T1 | F-01 Sweep Window, F-02 Adaptive HUD, F-03 Source Tray, F-04 Project Badge + Window Context Memory, F-05 Provider Picker, F-06 Cited Draft Review + Write Policy, F-07 Inline Create Brief, F-08 Guided Notion Hub Setup, F-09 Companion Install & Provider Connection, F-10 Sensitive-Page Guard + Payload Bounds, F-11 Activity History, F-12 Resilience & Draft Recovery, F-13 Settings & Connection Health |
| T2 | F-14 Ask This Page, F-15 Compare Selected Tabs, F-16 Add to Brief, F-26 Markdown AI-Brief Export |
| T3 | F-17 Brief Delta, F-18 Countercase, F-19 Session Close, F-20 Source Health, F-21 Decision Ledger, F-22 Brief-Aware Additions, F-23 Brief Resurfacing, F-24 Brief Peek, F-25 Revisit Reminders, F-29 Graduated Approval Modes |
| T4 | F-27 Project Packs, F-28 Shareable Proof Pack |
| T5 | F-30 Per-Leg Model Assignment, F-31 User-Configurable Actions, F-32 Cross-Browser Support, F-33 Public Distribution |

## 4. Feature Specifications

### T1 — Daily Wedge (roadmap Phase 2; binding contract = sweep-wedge PRD)

#### F-01: Sweep Window into Brief
- **Definition:** One action (`sweep_window`) that collects the current
  window's tabs and turns them into a cited addition to a selected Notion
  Brief.
- **Value:** Kills the daily "tabs full, findings unsaved" loss; the open-tab
  database finally survives into Notion.
- **Flow:** (1) Hotkey opens HUD with current-window tabs preselected and
  remembered Brief/provider shown. (2) User trims tray / changes defaults if
  needed. (3) Bounded, redacted request goes to the companion. (4) Structured
  cited draft returns: answer, cited claims, open questions, proposed Brief
  addition. (5) User confirms; exact source appends may auto-save (F-06).
- **Surface:** HUD action flow (compact ready state → progress → draft
  review → save receipt); companion op `sweep_window`; Notion Source rows +
  Brief update.
- **Depends on:** F-02–F-10.
- **Tier:** T1.

#### F-02: Adaptive HUD
- **Definition:** Hotkey-activated HUD with three layouts — docked right
  sidebar (default), compact floating panel, bottom drawer on narrow pages —
  sharing identical controls.
- **Value:** A persistent research thread that never fights the page for
  width.
- **Flow:** (1) Hotkey opens docked sidebar. (2) User toggles floating mode
  when page width matters. (3) Narrow-viewport breakpoint switches to bottom
  drawer automatically. (4) Always visible: project badge, engine, source
  tray, current action + pending destination.
- **Surface:** Three HUD layout states + the persistent chrome (badge,
  engine, tray summary, action state).
- **Depends on:** —. **Tier:** T1.

#### F-03: Source Tray
- **Definition:** Visible, editable list of the sources feeding the current
  action — current-window tabs preselected for a sweep; current page plus
  explicit additions for other actions.
- **Value:** The user always sees and controls exactly what the AI reads;
  nothing is collected silently.
- **Flow:** (1) Compact state shows source count + origins + payload/
  redaction status. (2) Expand to per-source rows. (3) Remove any tab;
  inspect the bounded payload (origin, canonical URL, excerpt, size,
  redactions). (4) Sensitive sources require explicit review before
  inclusion.
- **Surface:** Tray compact summary, expanded tray, per-source payload
  inspector.
- **Depends on:** F-02, F-10. **Tier:** T1.

#### F-04: Project Badge + Window-Bound Context Memory
- **Definition:** Each browser window remembers its last-used project, Brief,
  and provider; the badge displays the active project; AI may suggest a
  project change but never applies it.
- **Value:** The "you're in House mode" awareness — the killer feature per
  discovery — without claiming unsupported Arc Space detection.
- **Flow:** (1) HUD opens with remembered project/Brief/provider (e.g. **12
  sources · House · Kitchen Flooring · Codex**). (2) User taps badge to
  change project via picker. (3) AI suggestion appears as a chip; explicit
  accept required. (4) Choice persists per window in extension storage.
- **Surface:** Project badge, project picker, suggestion chip
  (accept/dismiss), Brief picker.
- **Depends on:** F-02. **Tier:** T1.

#### F-05: Provider Picker
- **Definition:** Per-request choice between locally authenticated Codex CLI
  and Claude Code, defaulting to the window's remembered provider.
- **Value:** Uses existing local entitlements — no API keys, no web-session
  reuse — switchable when one provider fits a task better.
- **Flow:** (1) Remembered engine shown in HUD chrome. (2) User switches per
  request. (3) Companion invokes the matching CLI adapter with fixed paths/
  args. (4) Choice becomes the window's new default.
- **Surface:** Engine indicator + picker; companion Codex/Claude adapters.
- **Depends on:** F-02, F-09. **Tier:** T1.

#### F-06: Cited Draft Review + Write Policy
- **Definition:** Structured results distinguish source material from
  AI-generated text; the two-tier write policy (architecture §3.3) governs
  every Notion write, enforced by the companion independently of the UI.
- **Value:** Trustworthy record — every claim traceable to URL + timestamp +
  excerpt; nothing generated lands in Notion unreviewed.
- **Flow:** (1) Draft renders answer, cited claims, open questions, proposed
  Brief addition. (2) Exact source appends (URL, date, quote, user note) to
  the already-selected Brief may auto-save, with a receipt. (3) Generated
  synthesis / material change shows a diff and requires specific
  confirmation. (4) Delete/move/share/publish never offered.
- **Surface:** Draft review panel, diff + confirm dialog, auto-append
  receipt, save-success state with Notion links.
- **Depends on:** F-01, F-09. **Tier:** T1.

#### F-07: Inline Create Brief
- **Definition:** Create a new Brief from inside the HUD when no existing
  Brief fits, without leaving the flow.
- **Value:** New research threads start without a Notion detour.
- **Flow:** (1) Brief picker offers **Create Brief**. (2) User names it under
  the active project. (3) Companion creates the Brief row. (4) Flow resumes
  with the new Brief selected.
- **Surface:** Inline create form inside Brief picker.
- **Depends on:** F-04, F-08. **Tier:** T1.

#### F-08: Guided Notion Research Hub Setup
- **Definition:** Companion schema validation detects a missing or drifted
  Project/Brief/Source database and offers guided, step-by-step creation —
  each step explicitly confirmed in the HUD (FQ-1 Option C, decisions.md).
- **Value:** First-run works from an empty Notion; schema drift blocks writes
  instead of corrupting the Hub.
- **Flow:** (1) Validation on connect. (2) Missing/drifted schema → all write
  paths blocked + guided-creation offer. (3) Each database creation
  individually confirmed. (4) Re-validation passes; writes unblock. Declining
  leaves writes blocked with a clear error.
- **Surface:** Schema-invalid error state, guided-creation stepper (3
  confirmations), validation-passed state.
- **Depends on:** F-09. **Tier:** T1.

#### F-09: Companion Install & Provider Connection
- **Definition:** One-command install of the native-messaging companion
  (exact-extension-origin manifest, no listening port) plus one-time Notion
  credential entry into macOS Keychain; extension never holds credentials.
- **Value:** The security boundary that makes local-CLI + Notion access safe
  on a personal machine.
- **Flow:** (1) Install command registers the host manifest. (2) Setup
  command stores the Notion token in Keychain. (3) User signs into Codex CLI
  / Claude Code via each tool's own flow. (4) HUD reflects connection status.
- **Surface:** First-run "companion not installed" state; per-connection
  status states (companion / Notion / each provider).
- **Depends on:** —. **Tier:** T1.

#### F-10: Sensitive-Page Guard + Payload Bounds
- **Definition:** Login, payment, local, admin, and form-heavy pages are
  deselected/blocked by default; payload size is bounded and shown; page
  content travels only in a delimited untrusted data block.
- **Value:** Treats every page as untrusted input; prevents credential and
  prompt-injection leakage by construction.
- **Flow:** (1) Extraction classifies each tab at sweep time. (2) Sensitive
  sources appear deselected with a reason. (3) Explicit review required to
  include. (4) Oversized payloads block dispatch with guidance to trim.
- **Surface:** Sensitive-source markers + review state, payload-size
  indicator, oversized-payload block state.
- **Depends on:** F-03. **Tier:** T1.

#### F-11: Activity History
- **Definition:** Local log of every action: source origin, project, action,
  provider, approval level, resulting Notion record ID — never credentials.
- **Value:** Auditability — "what did Dunton write, where, and under which
  approval" answered locally.
- **Flow:** (1) Every companion op appends an entry. (2) User opens the
  history panel from HUD chrome. (3) Entries link to resulting Notion
  records. (4) Auto-appends record their exact destination.
- **Surface:** Activity history panel (list + entry detail).
- **Depends on:** F-01, F-06. **Tier:** T1.

#### F-12: Resilience & Draft Recovery
- **Definition:** Every failure preserves user work: tray and request survive
  companion/provider failure; failed Notion writes keep a local draft with
  explicit Retry; duplicates prompt a choice; job state survives HUD
  close/reopen.
- **Value:** A daily tool must never lose a session's findings to a flaky
  dependency.
- **Flow (write failure):** (1) Notion write fails. (2) Draft kept locally,
  Retry exposed. (3) Never replayed in background. (4) Retry succeeds →
  normal receipt. Analogous flows per architecture §8 table.
- **Surface:** Companion-unreachable error (retry / switch provider), invalid
  model result error (no save control), per-source extraction-failure state,
  failed-write draft + Retry, duplicate-source resolution prompt.
- **Depends on:** F-01, F-06. **Tier:** T1.

#### F-13: Settings & Connection Health
- **Definition:** A single HUD panel showing companion version, transport
  status, provider auth status, Notion connection + schema validity, hotkey,
  and export folder — with re-run-validation and re-test-connection actions.
- **Why proposed:** Architecture implies all these states (US-01–US-03,
  provider connection, §9 checks) but defines no home for them; without a
  named surface each state becomes an orphan error dialog. Sitemap needs it.
- **Flow:** (1) Open from HUD chrome. (2) See per-connection health. (3)
  Trigger re-validation / relink. (4) Adjust hotkey pointer (browser-native)
  and export folder (T4).
- **Surface:** Settings panel. **Depends on:** F-08, F-09.
- **Tier:** T1. Accepted — FQ-3, decisions.md 2026-08-07.

### T2 — Reuse the Rails (roadmap Phase 3)

#### F-14: Ask This Page
- **Definition:** `ask_page` — ask a question about the current page (plus
  explicitly added tabs), answered with per-claim citations.
- **Value:** Mid-session comprehension without pasting into a chat tab;
  answers can join the Brief through the same rails.
- **Flow:** (1) Invoke on current page; tray starts with that page. (2) Type
  the question. (3) Cited answer returns. (4) Optionally confirm the proposed
  Brief addition.
- **Surface:** Question input state, cited answer view; companion op
  `ask_page` (contract ID already reserved).
- **Depends on:** F-03, F-05, F-06. **Tier:** T2.

#### F-15: Compare Selected Tabs
- **Definition:** `compare_tabs` — structured comparison across a
  deliberately selected set of tabs.
- **Value:** The decision moment of research (X vs Y vs Z) becomes a cited
  matrix instead of mental juggling.
- **Flow:** (1) Invoke; tray starts with current page. (2) Explicitly add
  tabs to compare. (3) Cited comparison + open questions return. (4)
  Optionally confirm as Brief addition.
- **Surface:** Tab-add flow in tray, comparison result view; companion op
  `compare_tabs` (reserved).
- **Depends on:** F-03, F-05, F-06. **Tier:** T2.

#### F-16: Add to Brief
- **Definition:** Capture the current page into an existing Brief as an exact
  source append (URL, date, excerpt, user note) — the lightest verb
  (architecture §2 core actions: "Add to an existing Brief").
- **Value:** One good source shouldn't require a full sweep.
- **Flow:** (1) Invoke on current page. (2) Optionally select excerpt + note.
  (3) Auto-saves to the remembered Brief under the §3.3 exact-append rule.
  (4) Receipt with Notion link.
- **Surface:** Quick-capture state + receipt; companion op `add_to_brief` —
  confirmed as the fourth typed contract action ID (FQ-2, decisions.md
  2026-08-07).
- **Depends on:** F-04, F-06. **Tier:** T2.

#### F-26: Markdown AI-Brief Export
- **Definition:** One-way, on-demand Markdown brief generated from confirmed
  Notion content — question, constraints, confirmed conclusion, uncertainty,
  citations, open questions — written to a user-chosen synced folder. Never
  edited back into Notion.
- **Value:** The phone leg of the discovery pain: research readable by
  ChatGPT/Claude and the founder anywhere, without live Notion ingestion.
- **Flow:** (1) Invoke export on a Brief. (2) Companion generates from
  confirmed content only. (3) File written to the synced folder. (4) Receipt
  with path; no file churn on normal capture.
- **Surface:** Export confirm + destination state (S-50), receipt (S-51);
  companion export adapter; folder setting in F-13.
- **Depends on:** F-06, F-08, F-13. **Tier:** T2 — promoted from T4 per FQ-1
  (decisions.md 2026-08-07); ships alongside ask/compare.

### T3 — Decision Memory (roadmap Phase 4)

#### F-17: Brief Delta
- **Definition:** Each new sweep reports what it adds, confirms, or
  contradicts in the active Brief.
- **Value:** Research sessions compound instead of piling up; contradictions
  surface instead of hiding (validated externally by Otio's
  conflict-surfacing — treat as differentiator, not polish).
- **Flow:** (1) Sweep against a non-empty Brief. (2) Draft includes a delta
  section: new / confirming / contradicting claims. (3) Contradictions
  highlighted with both sources. (4) Confirm to record.
- **Surface:** Delta section of draft review.
- **Depends on:** F-01, F-06. **Tier:** T3.

#### F-18: Countercase
- **Definition:** On demand, deliberately surface evidence and assumptions
  arguing against the Brief's current conclusion.
- **Value:** Counteracts confirmation bias at the moment a decision is
  forming.
- **Flow:** (1) Invoke on a Brief with a current conclusion. (2) Companion
  builds the countercase from Brief sources (+ tray if provided). (3) Cited
  countercase + weak-assumption list renders. (4) Optionally record to the
  Brief.
- **Surface:** Countercase result view.
- **Depends on:** F-06, F-17. **Tier:** T3.

#### F-19: Session Close
- **Definition:** End-of-session capture: sources, conclusion so far, open
  questions, and a concise "resume here" handoff.
- **Value:** Re-entering a Brief days later costs seconds, not a re-read.
- **Flow:** (1) Invoke at session end (often after a sweep). (2) Draft
  handoff generated. (3) Confirm. (4) Next HUD open on that Brief leads with
  "resume here".
- **Surface:** Session-close draft + confirm; resume banner on next open.
- **Depends on:** F-01, F-06. **Tier:** T3.

#### F-20: Source Health
- **Definition:** Classify sources — manufacturer claim, independent review,
  forum anecdote, retailer copy, stale fact — and show it wherever sources
  appear.
- **Value:** A conclusion resting on three manufacturer pages *looks*
  different from one resting on independent reviews.
- **Flow:** (1) Classification at capture. (2) Badges in tray, drafts, and
  Notion Source rows. (3) Draft synthesis weighs and states the mix. (4)
  Stale sources flagged on later deltas.
- **Surface:** Health badges (tray + draft + Notion property).
- **Depends on:** F-03, F-06. **Tier:** T3.

#### F-21: Decision Ledger
- **Definition:** Record confirmed decisions with confidence, constraints,
  and a deliberate revisit date on the Brief.
- **Value:** "What did we decide and why" survives; decisions get expiry
  dates instead of silently going stale.
- **Flow:** (1) From a draft or Brief, invoke "record decision". (2) Fill
  decision, confidence, constraints, revisit date. (3) Diff + confirm (a
  material change per §3.3). (4) Ledger entry lands on the Brief.
- **Surface:** Decision entry form + confirm; ledger section in Brief Peek
  (F-24).
- **Depends on:** F-06. **Tier:** T3.

#### F-22: Brief-Aware Additions
- **Definition:** When a new source is added, explain how it relates to the
  Brief and which open question it does or does not answer.
- **Value:** Turns raw capture into progress against named questions.
- **Flow:** (1) Source enters via sweep/ask/add. (2) Companion maps it to
  open questions. (3) Draft annotates: answers Q2, irrelevant to Q1, raises
  new Q. (4) Confirmed annotation updates open-question status.
- **Surface:** Relation annotation in draft review.
- **Depends on:** F-06, F-16. **Tier:** T3.

#### F-23: Brief Resurfacing
- **Definition:** When browsing a page related to an existing Brief, the HUD
  (when opened) shows "you have prior findings on this" — the Brief comes
  back to the user.
- **Why proposed:** Named in product.md field learning 4 (Recall's augmented
  browsing) as a "candidate retention loop" but never promoted to a roadmap
  feature. **Scope tension (HIGH):** matching pages while browsing pushes
  against user-invoked-only page access and the no-background-collection
  non-goal; a conservative variant matches on HUD-open only (URL/domain
  against captured sources — no page reads). Resolved: founder accepted the
  conservative variant ONLY (FQ-3, decisions.md 2026-08-07).
- **Flow (conservative variant):** (1) User opens HUD on a page. (2)
  Extension matches URL/domain against locally cached source index. (3)
  Related-Brief banner shows. (4) Tap → Brief Peek.
- **Surface:** Related-brief banner. **Depends on:** F-04, F-24.
- **Tier:** T3. Accepted — FQ-3, decisions.md 2026-08-07; conservative
  URL-match-on-HUD-open variant only (no page reads, no background
  collection).

#### F-24: Brief Peek
- **Definition:** Read-only Brief summary inside the HUD: current conclusion,
  constraints, open questions, recent sources, ledger — without switching to
  Notion.
- **Why proposed:** T3 features (delta, countercase, session close) all
  reason *against the Brief*, yet no surface shows the Brief in-browser; the
  user researches blind to their own record. Read-only, so no write-policy
  impact.
- **Flow:** (1) Tap Brief name in HUD. (2) Companion fetches the Brief (only
  the active Brief — §7 scope rule holds). (3) Summary renders. (4) "Open in
  Notion" for editing.
- **Surface:** Brief Peek panel. **Depends on:** F-04, F-09.
- **Tier:** T3. Accepted — FQ-3, decisions.md 2026-08-07.

#### F-25: Revisit Reminders
- **Definition:** When a Decision Ledger revisit date passes, surface a
  non-intrusive "decision due for revisit" indicator on next HUD open — no
  background notifications.
- **Why proposed:** F-21 records revisit dates; nothing ever reads them. A
  date nobody sees is decoration. HUD-open-triggered check keeps the
  no-background-processing non-goal intact.
- **Flow:** (1) HUD opens. (2) Companion checks active project's ledger
  dates. (3) Due decisions listed as chips. (4) Tap → Countercase or Brief
  Peek to re-evaluate.
- **Surface:** Revisit chips on HUD open. **Depends on:** F-21.
- **Tier:** T3. Accepted — FQ-3, decisions.md 2026-08-07.

#### F-29: Graduated Approval Modes
- **Definition:** Manual / Confirm / Auto approval levels with revocable
  per-site permissions (field learning 1, Claude for Chrome), extending the
  fixed two-tier v1 policy. The contract's `approval_mode` enum already
  reserves the shape.
- **Value:** Trusted routine actions get faster; risky ones stay gated.
- **Flow:** (1) User sets a default mode per action type. (2) Per-site
  overrides. (3) Companion enforces the mode server-side, exactly as it
  enforces the v1 policy. (4) Activity history records the mode used.
- **Surface:** Approval-mode settings section in F-13's panel (S-54); mode
  indicator on action states (S-55).
- **Depends on:** F-06, F-13. **Tier:** T3 — pulled from T5 per FQ-4
  (decisions.md 2026-08-07).

### T4 — Sharing & Packs (roadmap Phase 5)

#### F-27: Project Packs
- **Definition:** Per-project tailored action sets (House, Interviews,
  Travel, Product Research) on the same source/provider/approval rails.
- **Value:** "House mode" starts acting like house research (comparison-
  heavy) and "Interviews" like prep (question-generation) — context awareness
  graduates from labels to behavior.
- **Flow:** (1) Project badge determines the offered action set. (2) User
  picks a pack action. (3) It runs as a fixed, typed action variant — never a
  page-provided or free-form prompt. (4) Same review rules.
- **Surface:** Pack-aware action list per project.
- **Depends on:** F-04, F-14, F-15. **Tier:** T4.

#### F-28: Shareable Proof Pack
- **Definition:** Compact Markdown packet — conclusion, uncertainty, source
  links — exportable for ChatGPT, Claude, a partner, or a contractor.
- **Value:** Research becomes a handoff artifact: "here's what I found and
  how sure I am", pasteable anywhere.
- **Flow:** (1) Invoke on a Brief. (2) Select scope (whole Brief / one
  decision). (3) Packet generated from confirmed content. (4) Copy or save to
  the export folder.
- **Surface:** Pack composer (scope select) + output state.
- **Depends on:** F-26. **Tier:** T4.

### T5 — Deliberate Expansion (roadmap Phase 6; evaluated only after the sweep is reliably daily-useful)

#### F-30: Per-Leg Model Assignment
- **Definition:** Cheap model for extraction/cleanup, strong model for Brief
  synthesis, within one request (field learning 5; provider field already
  reserves the shape).
- **Value:** Faster, cheaper sweeps without losing synthesis quality.
- **Flow:** (1) Defaults per leg in settings. (2) Companion splits legs
  across adapters. (3) Result indistinguishable in review. (4) History
  records both.
- **Surface:** Settings entry (F-13); otherwise invisible.
- **Depends on:** F-05, F-13. **Tier:** T5.

#### F-31: User-Configurable Actions
- **Definition:** Actions-as-data (name, context collector, prompt,
  destination) authored by the user — the discovery's action-platform vision
  — added only via a design that preserves the closed typed contract's
  safety properties.
- **Value:** Dunton becomes the personal platform for AI-assisted browsing,
  not a fixed verb set.
- **Flow:** (1) User defines an action from typed building blocks. (2)
  Companion validates it against the contract (never free-form templates from
  pages). (3) Action appears in the HUD/pack list. (4) Same rails.
- **Surface:** Action editor + library.
- **Depends on:** F-27, F-29. **Tier:** T5.

#### F-32: Cross-Browser Support
- **Definition:** Chromium-family support beyond Arc (Chrome first), per
  discovery's "all browsers" direction.
- **Depends on:** F-09 (per-browser host manifests). **Tier:** T5.

#### F-33: Public Distribution
- **Definition:** Multi-user OAuth for Notion, signed/notarized companion,
  store packaging — the productionization Phase 6 contemplates. Until then:
  build personal, design productionizable; surface any decision that would
  block this as an explicit trade-off.
- **Depends on:** F-29, F-32. **Tier:** T5.

## 5. Surface Inventory

Complete list of screens/states/panels the extension presents. This section
feeds `/work:sitemap` — a state omitted here never gets designed. Grouped;
IDs `S-NN` are stable.

### 5.1 Onboarding & connection (T1)

- **S-01** First-run: companion not installed (install command + explanation)
- **S-02** Companion installed, Notion credential missing (setup pointer)
- **S-03** Provider unauthenticated (per provider: Codex / Claude Code)
- **S-04** Notion schema invalid/drifted — all writes blocked (error + offer)
- **S-05** Guided Hub creation stepper (3 per-database confirmations:
  Project, Brief, Source)
- **S-06** Validation passed / all-connected ready state

### 5.2 HUD chrome & layouts (T1)

- **S-07** Docked right sidebar layout
- **S-08** Floating compact HUD layout
- **S-09** Bottom drawer layout (narrow-viewport)
- **S-10** Compact ready state ("12 sources · House · Kitchen Flooring ·
  Codex")
- **S-11** Project badge + project picker
- **S-12** AI project-suggestion chip (accept / dismiss)
- **S-13** Brief picker (with remembered default)
- **S-14** Inline Create Brief form
- **S-15** Provider (engine) picker

### 5.3 Source tray (T1)

- **S-16** Tray compact summary (count, origins, payload/redaction status)
- **S-17** Expanded tray (per-source rows, remove controls)
- **S-18** Per-source payload inspector (origin, canonical URL, excerpt,
  size, redactions)
- **S-19** Sensitive-source review state (deselected by default + reason)
- **S-20** Oversized-payload block state

### 5.4 Action flow (T1 core; T2 variants)

- **S-21** Sweep in progress (durable job state; survives HUD close/reopen)
- **S-22** Structured draft review (answer, cited claims, open questions,
  proposed Brief addition; source vs generated visually distinct)
- **S-23** Diff + specific-confirmation dialog (generated writes)
- **S-24** Auto-append receipt (destination + result link)
- **S-25** Duplicate-source resolution prompt (link existing vs add capture)
- **S-26** Save success state (Notion links)
- **S-27** Reserved-action state (`ask_page` / `compare_tabs` return
  structured `not_implemented` pre-T2)
- **S-28** Ask This Page: question input (T2)
- **S-29** Ask This Page: cited answer view (T2)
- **S-30** Compare Tabs: explicit tab-add flow (T2)
- **S-31** Compare Tabs: comparison result view (T2)
- **S-32** Add to Brief: quick-capture state + receipt (T2)

### 5.5 Errors & resilience (T1)

- **S-33** Companion/provider unreachable (tray preserved; retry / switch
  provider)
- **S-34** Invalid or incomplete model result (error, no save control)
- **S-35** Per-source extraction failure (exact captured URL + timestamp;
  edit selection / retry)
- **S-36** Notion write failed (local draft kept + explicit Retry; never
  background replay)

### 5.6 Panels (T1)

- **S-37** Activity history list
- **S-38** Activity history entry detail (origin, project, action, provider,
  approval level, record link)
- **S-39** Settings & connection health panel (F-13)

### 5.7 Decision memory (T3)

- **S-40** Brief Delta section in draft review (adds / confirms /
  contradicts)
- **S-41** Countercase result view
- **S-42** Session Close draft + confirm
- **S-43** "Resume here" banner on HUD open
- **S-44** Source Health badges (tray + draft rendering)
- **S-45** Decision Ledger entry form + confirm
- **S-46** Brief-aware relation annotation in draft review
- **S-47** Related-Brief banner (F-23; conservative URL-match-on-HUD-open
  variant)
- **S-48** Brief Peek panel (F-24)
- **S-49** Revisit-due chips on HUD open (F-25)

### 5.8 Sharing & export (T2/T4)

- **S-50** Markdown export confirm + destination state (T2 — FQ-1 promotion)
- **S-51** Export receipt (file path) (T2 — FQ-1 promotion)
- **S-52** Project Pack action list (per-project action set) (T4)
- **S-53** Proof Pack composer (scope select) + output state (T4)

### 5.9 Approval modes (T3)

- **S-54** Approval-mode settings section within S-39 (default mode per
  action type, per-site overrides, revoke controls)
- **S-55** Active approval-mode indicator on action and confirmation states

55 states. T5 surfaces (action editor/library) are deliberately not
enumerated — they depend on Phase 6 evaluations that have not happened;
enumerate at T5 planning.

### 5.10 Surface Map

**Status:** generated 2026-08-07 from product-spec.md (v1.0, 2026-08-07).

Page-level specs: [`sitemap/extension/`](../../sitemap/extension/README.md) — 25 page files grouping
the 55 states above across the extension HUD (docked sidebar / floating /
bottom drawer) plus the mandated global status family. Navigation:
sidebar-primary adaptive chrome per architecture §3.1; within-HUD forks
(flow model, ready-state grammar, signal placement) held open as prototype
variations in [`sitemap/extension/_challenges.md`](../../sitemap/extension/_challenges.md). Design
handoff: top-10 in
[`sitemap/extension/_claude-design-priority.md`](../../sitemap/extension/_claude-design-priority.md).

Coverage: 53/55 states in page files + S-52/S-53 as deferred T4 stubs =
55/55 accounted; every T1–T3 feature (F-01…F-26, F-29) maps to ≥1 page —
see the features × pages matrix in [`sitemap/extension/README.md`](../../sitemap/extension/README.md).

## 6. Non-Goals (architecture §10, carried forward)

- Native mobile capture or a mobile browser extension. Phone access is
  Notion + exported Markdown only.
- Claude Desktop UI control; scraping or reusing a ChatGPT web session;
  treating a ChatGPT subscription as a generic API credential.
- Full Notion ingestion or whole-library live AI search.
- Background tab collection, crawling, scheduled processing, or background
  writes. The user-invoked current-window sweep is the sole collection
  exception. (F-23 was accepted in its conservative HUD-open-only variant,
  which respects this boundary; FQ-3.)
- Deleting, moving, sharing, publishing, or external purchasing actions.
- Public multi-user distribution, OAuth infrastructure, or a cloud backend
  (until an explicit Phase 6 / T5 decision).
- Arc UI scraping via macOS accessibility APIs — rejected in all outcomes.

## 7. Success Signals

Grounded in discovery's revealed frequency (the capture moment occurs 5+
times/week):

1. **Daily-use reality:** ≥5 confirmed sweeps per week across ≥2 projects,
   sustained over 4 consecutive weeks, measured from activity history.
2. **Capture survives:** swept findings appear in the correct Brief with
   claim-level citations; zero generated content in Notion without a recorded
   confirmation (activity history + Notion cross-check).
3. **Context memory works:** the remembered project/Brief/provider is
   correct often enough that a routine sweep needs zero picker interactions
   in the common case.
4. **Trust holds:** zero write-policy violations, zero credential exposure to
   the extension or prompts, zero background writes — by construction and by
   audit (architecture §9 checks 3, 5).
5. **Phone leg used:** the founder actually reads a Brief or export from
   the phone during a real errand/decision at least weekly (T2 signal —
   export ships with the rails per FQ-1).
6. **T3 differentiators earn keep:** deltas/countercases change at least one
   real conclusion or revisit a decision within a month of shipping —
   otherwise reconsider T3 scope.

## 8. Wedge PRD Relationship

`docs/features/sweep-wedge/PRD.md` is the **binding T1 contract**: its US-01
… US-36 registry, implementation decisions (layers `@dunton/extension` +
`@dunton/companion`, native-messaging-only transport, Zod-at-every-boundary,
contract v1 with reserved `ask_page`/`compare_tabs`), testing decisions, and
FQ-1 Option C resolution all stand unchanged.

This spec **supersets** the PRD without contradicting it:

- T1 features F-01–F-12 map onto PRD user stories (F-01↔US-07/17, F-02↔
  US-04–06, F-03↔US-07–09, F-04↔US-12/13/16, F-05↔US-15, F-06↔US-18–23,
  F-07↔US-14, F-08↔US-03/35/36, F-09↔US-01/02, F-10↔US-10/11, F-11↔US-33,
  F-12↔US-29–32).
- Everything the PRD lists as out of scope appears here as a T2–T5 feature —
  same boundaries, now specified.
- F-13 (Settings panel) is the only T1 addition beyond the PRD; accepted
  (FQ-3, decisions.md 2026-08-07), it extends the PRD via new US entries,
  never renumbering (PRD "Further Notes" rule).
- Where this spec and the PRD ever disagree on T1 behavior, **the PRD wins**
  and this spec must be corrected.

## 9. Founder Decisions (2026-08-07) & Roadmap Sync

All four founder questions raised by the v0.1 draft were answered on
2026-08-07 and recorded in
[features/sweep-wedge/decisions.md](../../features/sweep-wedge/decisions.md).
**Zero `PENDING-FOUNDER` sections remain.**

- **FQ-1 — resolved:** Markdown AI-Brief Export (F-26) promoted to T2; ships
  alongside ask/compare.
- **FQ-2 — resolved:** Add to Brief (F-16) confirmed T2, with `add_to_brief`
  as the fourth typed contract action ID.
- **FQ-3 — resolved:** all four proposed-new features accepted — F-13 (T1),
  F-23 (T3, conservative URL-match-on-HUD-open variant only: no page reads,
  no background collection), F-24 (T3), F-25 (T3).
- **FQ-4 — resolved:** graduated approval modes (F-29, Manual/Confirm/Auto)
  pulled from T5 to T3.

### Roadmap sync required (roadmap.md deliberately NOT edited by this spec)

- Phase 1 contract note: the typed action contract now enumerates four IDs —
  `sweep_window`, `ask_page`, `compare_tabs`, `add_to_brief`.
- Phase 3 gains: Add to Brief (F-16) and Markdown AI-Brief Export (F-26).
- Phase 4 gains: Graduated Approval Modes (F-29), Brief Resurfacing (F-23),
  Brief Peek (F-24), Revisit Reminders (F-25).
- Phase 6 loses graduated approval modes; retains per-leg model assignment,
  user-configurable actions, cross-browser, public distribution.
