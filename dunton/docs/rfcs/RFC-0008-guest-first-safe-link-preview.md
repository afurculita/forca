---
title: Guest-First Safe Link Preview
type: rfc
surface: browser
status: accepted-through-amendments
date: 2026-08-20
review: accepted 2026-08-20 — external review and UX pass applied; disposition through amendments
series: RFC-0008
---

# RFC-0008: Guest-First Safe Link Preview

## Disposition

**Accepted through the 2026-08-20 amendments** to
[Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md#guest-first-link-preview)
(new § Guest-first link preview) and
[ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
(Amendment 2026-08-20: ephemeral human windows and guest-first link
preview), with matching state additions to the
[browser state contract](../sitemap/browser/state-contract.md),
[RoutePlan resolution](../sitemap/browser/20-routeplan-resolution.md), and
[External link handoff](../sitemap/browser/22-external-link-handoff.md)
sitemap pages, a [glossary](../GLOSSARY.md) entry, a non-queue note in the
[features index](../features/README.md), and a gated row in
[STATUS](../STATUS.md). This RFC is retained as review history; the product
contract and ADR control if they differ. The feature is chartered as
future browser work in
[features/guest-first-link-preview](../features/guest-first-link-preview/README.md)
— outside the delivery queue, with the host spike and typed RoutePlan
verdict extension in § Delivery gates as its first work; no implementation
is scheduled until those proofs pass. It builds on the Guest window defined
in [RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md).

**Revision 2026-08-20:** restructured after external review into a two-stage
policy — non-bypassable navigation hazards enforced before routing, and
escapable advisory diversion at the unruled tail — so that routing
preferences can never function as a security allowlist. Findings applied:
rule-bypass of hard signals (1), source-class reachability (2), escape
semantics (3), scheme policy (4), first-seen Profile contract (5), retention
consistency (6), host feasibility gating (7).

**UX pass 2026-08-20:** zero-decision preview bar with a single escape verb
and at most two visible actions, restriction-lift semantics for *Keep
browsing as guest*, preview-session coalescing, credential-stripping
recovery for Stage 0 refusals, reload disclosure on promotion, and
per-family iconography added from the cognitive-UX review.

## Executive proposal

Link safety splits into two stages with different authority:

1. **Stage 0 — navigation hazard policy (non-bypassable).** Unsafe schemes,
   engine safety verdicts, and credential-bearing URLs are enforced **before**
   routing resolution. No saved origin-to-space rule, direct selection, or
   inheritance suppresses them. A hazard is refused or challenged; it is
   never "previewed".
2. **Stage 1 — advisory diversion (escapable).** When a navigation reaches
   the **unruled tail** of the routing ladder and a deterministic, local
   **advisory signal** fires, Dunton opens the link in a **guest preview** —
   a restricted Guest window — instead of the General-space-or-ask tail. The
   unknown page sees a stranger: no cookies, no sessions, no autofill, no
   Profile identity. One click promotes a legitimate page into a real named
   space as a fresh load, or records a lasting origin-to-space rule.

Advisory signals answer "should this open somewhere identity-free first?";
hazards answer "is this navigation acceptable at all?". Conflating the two is
the failure mode this revision removes: a routing preference must never clear
a credential-bearing URL or an engine verdict.

Unruled links without an advisory verdict behave exactly as today. Direct
person selection, saved origin-to-space rules, and link-origin inheritance
(priorities 1–3) are untouched except for the single scoped source-class
exception defined below.

## The escape contract

Stage 1 is a convenience, never a cage. The governing invariant:

> **Every advisory diversion is escapable in one action, explains itself,
> and can be turned off at the level that fired it — this origin, this
> signal family, or the whole feature. Escaping a single navigation is
> stateless: one click, nothing recorded.**

Concretely, every guest preview bar must offer, without menu digging:

- **Open in [destination]** — one click, opens this navigation through the
  ordinary tail with the resolved destination named inline ("Open in
  Personal — General"). Stateless by decision: it applies to that
  navigation only, and no per-URL suppression record is kept — durable URL
  suppression would require retaining sensitive URLs, which § Retention
  forbids.
- **Always open [origin] in [space]** — records an ordinary origin-to-space
  rule, after which priority 2 wins and advisory previews never fire for
  that origin. This clears **advisory** behavior only; Stage 0 hazards are
  not origin-clearable.
- The **reason it fired** in plain words ("first time you visit this site",
  "link text does not match its destination"), linked to that signal
  family's setting so the family can be disabled in two clicks.
- A master switch in settings that turns off Stage 1 entirely, leaving the
  manual *Open in Guest* affordances from RFC-0007. Stage 0 has no master
  switch; its overrides are explicit and per-navigation.

A person who wants no advisory friction can get out of all of it, quickly,
and the product copy never scolds them for doing so.

## Context

Today's contract says an unruled external link resolves to a General space
or an ask. A General space is safe *organizationally* — it keeps a link out
of Project spaces — but not *identity-wise*: it still carries a real
Profile's cookies, sessions, and autofill to an unknown destination. A Guest
landing zone is strictly stronger for a link the person does not yet trust.

The promote path costs nothing new. Dunton already forbids adopting a live
renderer across contexts, so "open for real in the Work space" is naturally
a fresh load in the destination context — the mechanism this RFC needs is
the mechanism the model already mandates.

## Stage 0: navigation hazard policy

Enforced before priorities 1–3, for every navigation source (omnibox paste,
OS handoff, in-page link, extension, Runtime). Never suppressed by any
routing rule or preference. Failure to evaluate a hazard check falls back to
refusing the specific hazardous form, never to silently proceeding.

- **Scheme policy.** An externally delivered `javascript:` URL is refused
  outright: it is script, not a destination, and must never execute in any
  document or be "previewed" in a Guest context. Top-level `data:` and
  similar non-authority navigations from external sources are refused,
  matching engine behavior. Refusal is a plain explanation, not an
  interstitial with a proceed.
- **Embedded credentials.** A `user:pass@host` URL is refused by default.
  The primary recovery is **Open without the embedded password** — the
  credentials are stripped and the navigation continues as an ordinary
  link. An explicit per-navigation proceed with credentials remains for
  the legitimate uses that need it. Neither choice is remembered
  per-origin.
- **Engine safety verdicts.** The engine's Safe Browsing interstitial
  remains authoritative and independent. Browser Core never routes around
  it, and a saved origin-to-space rule never suppresses it. Where the host
  exposes a pre-navigation verdict, Browser Core may refuse earlier with the
  same explanation; where it does not, the interstitial stands alone (see
  § Delivery gates).

There is no hazard allowlist, origin-level or otherwise. This keeps
origin-to-space rules what they are — routing preferences — and never a
security surface.

## Stage 1: advisory signals

All advisory signals are deterministic and evaluated browser-locally. No
model or AI classification sits in the routing path, and no URL leaves the
device beyond what the engine's Safe Browsing integration already does.
Signal-evaluation failure produces **no verdict** — the navigation follows
the ordinary tail; Stage 1 never fails closed.

| Family | Definition | Default |
| --- | --- | --- |
| URL-shape heuristics | Punycode/homoglyph lookalike origins; link-text mismatch (defined below); known tracker-redirect wrapper patterns from a reviewed local list. | On |
| Source-class rules | Cross-origin navigations leaving a configured source-class origin (webmail, chat) or arriving by OS/external handoff from configured application classes. Ships with a small starter set the person confirms or edits. | On, user-edited set |
| First-seen origin | The destination origin appears nowhere in the query Profile's history, rules, or Bookmarks (query contract below). Effectively "stranger-first for new sites". | **Off — explicit user opt-in** |

Definitional bounds, so signals never over-claim:

- **Link-text mismatch** is defined only for DOM-originated links whose
  visible text itself parses as a URL or hostname differing from the actual
  destination host. Absent text, non-URL text, and images produce no signal.
  Redirect unwrapping applies only against the reviewed tracker-wrapper
  list, never speculative resolution.
- **Lookalike detection** compares the destination origin against the query
  Profile's ruled and frequently visited origins only; it manufactures no
  global reputation claim.

### Source-class evaluation order (scoped priority-3 exception)

In-page links inherit their source context at priority 3 and would never
reach the tail, so a tail-only source-class signal would rarely execute.
This RFC therefore defines one explicit, scoped exception to link-origin
inheritance:

> A **cross-origin** navigation leaving a configured source-class origin
> skips priority-3 inheritance and proceeds to tail evaluation. Priorities 1
> and 2 still win: a directly selected target or a saved rule for the
> destination origin routes normally, so ruled destinations never preview.
> Same-origin navigation inside the source is unaffected.

This composes into the desired behavior without fatigue: a webmail link to a
site the person already trusts (has a rule for) opens normally; a webmail
link to an unruled origin gets the stranger-view first. If review judges the
inheritance exception too invasive, the documented fallback is limiting
source-class v1 to OS/external handoffs, which reach the tail naturally —
at the cost of missing in-browser webmail, where most phishing arrives.

### First-seen origin query contract

"First seen" must name whose history answers the question:

- The signal queries **exactly one Profile**: the Profile whose named space
  the ordinary tail would select for this navigation without asking (the
  source space's Profile for the source-class path; the resolved General
  space's Profile for external handoffs with a determinate resolution).
- If the tail cannot resolve a unique Profile and must ask, the signal does
  not fire — the ask dialog already interrupts, and it carries the manual
  *Open in Guest* option from RFC-0007.
- A locked or unavailable Profile is never queried and never unlocked to
  evaluate a signal ([RFC-0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md));
  the signal is skipped.
- Browser Core never searches across Profiles to manufacture a verdict.

## The guest preview

A guest preview is a Guest window (RFC-0007: `disposable`,
`profileId: null`) reached **only through advisory signals** — hazards are
refused, never previewed. Because a flagged page is where drive-by risk
lives, the preview has a restricted capability posture:

- **Blocked while in preview state:** downloads, permission prompts
  (camera, microphone, location, notifications), and external-application
  protocol launches. The override path is conversion: *Keep browsing as
  guest* lifts the preview state (see the preview bar below), so
  restriction behavior never differs between two windows both labeled
  Guest.
- **Normal:** navigation, reading, scrolling, in-page search,
  capture-to-Thread per RFC-0007.

The preview window is labeled **Guest preview** and carries the source
Project's `projectId` when the link was launched from a Project Window, per
RFC-0007's association rule. Promotion to a named space is a fresh load in
the destination context and restores full capability; nothing transfers from
the preview — no cookies, session, form, or renderer state.

**Preview coalescing.** Consecutive previews originating from the same
source context, or the same external source class, open as tabs in one
live **preview-session window** sharing one disposable context, instead of
spawning a window per link. The bar discloses that previewed sites share
this session's temporary state; the context is destroyed when the window
closes. This is a deliberate, scoped amendment to RFC-0007's
fresh-context-per-action Guest rule, trading a disclosed sliver of
cross-preview state for far less window churn.

### Preview bar affordances

Behavior contract only; layout and copy tone are decided in Claude Design
at disposition time. Two rules govern the moment: **reading requires no
decision** — the page is already loaded and readable, and the bar never
blocks it — and the bar shows **at most two visible actions**; everything
else lives in an overflow. "Open normally" and "open for real" are one
verb, not two.

- Reason fired, in plain words, with a consistent per-family icon so a
  repeat encounter is recognized rather than re-read; the reason links to
  that signal family's setting.
- **Open in [destination]** — the primary action: a single click, fresh
  load in the destination the ordinary tail resolves, destination and
  backing Profile named inline. The copy states that the page reloads.
- Overflow: **Always open [origin] in [space]** (creates an ordinary
  origin-to-space rule — trust escalation reuses the existing primitive),
  **choose a different space** (the existing routing ask), and the signal
  family's setting. The rule sets the destination space only; it never
  creates or edits a site-to-persona preference
  ([RFC-0009](RFC-0009-profile-local-personas.md)).
- **Keep browsing as guest** — dismisses the bar and converts the window
  to an ordinary Guest window: preview restrictions lift. A blocked
  download's override routes through this conversion ("Keep as guest, then
  download").
- Close — destroys the context; nothing is retained.

### Protected Profiles

A saved origin-to-space rule that targets a locked or hidden space requires
authentication before navigation (RFC-0004). The guest preview is offered as
the **neutral fallback** in that flow: it reveals nothing about the
destination and risks nothing from the link, which makes it strictly better
than a bare General-space redirect when the person declines or cannot
authenticate.

## Retention

Consistent with RFC-0007's destruction guarantee — nothing of a Guest
context survives close, and ephemeral activity never enters history — the
only durable residue of Stage 1 is:

- **rules the person explicitly created** from the preview bar (ordinary
  origin-to-space rules, owned by the existing rules surface); and
- **URL-free aggregate counters** for the settings surface ("first-seen
  diverted 12 links this month"): counts per signal family and outcome,
  containing no URL, origin, title, or timestamp-correlatable entry.

There is no preview history, no per-URL suppression store, and no retained
verdict log. Verdict decisions may surface in redacted diagnostics only
under RFC-0004's diagnostics posture. Signal configuration (family toggles,
source-class set) is ordinary browser-local settings.

## Scope and invariants

- Stage 0 binds every navigation source and is never routable around.
  Stage 1 evaluates only at the unruled tail, plus the single scoped
  source-class exception to priority 3 defined above.
- A verdict is advice about routing, not an accusation: no permanent
  "dangerous" mark attaches to an origin, and creating a trust rule fully
  clears **advisory** behavior for that origin. Hazards are not
  origin-clearable.
- Verdicts, signal configuration, and the counters above are browser-local.
  They are never Project metadata, DPPS fields, Runtime inputs, model
  context, exports, or sync state.
- Stewards, Workers, extensions, and integrations gain no authority from
  preview state; existing lease rules apply unchanged.

## Delivery gates

Before any feature charter:

1. **Host spike.** Prove on the chosen Chromium host: availability and
   timing of a pre-navigation safety verdict independent of the engine
   interstitial; behavior when verdicts arrive late or not at all (Stage 1
   must fail open to the ordinary tail; Stage 0 scheme/credential checks are
   local and synchronous by construction); and interaction between an early
   refusal and the engine's own interstitial, so the person never sees two
   competing warnings.
2. **Typed contract extension.** The `BrowserRoutePlan` seam in the
   browser-contracts package carries no verdict today. Disposition requires
   a typed verdict-and-evidence extension (signal family, matched rule or
   heuristic, stage) so previews are explainable from the plan itself, not
   reconstructed in UI.
3. **Fatigue research.** Measure diversion rates and escape usage per signal
   family before deciding any default stricter than this RFC's (notably
   first-seen origin).
4. **Comprehension research.** Verify people read the guest preview as
   identity hygiene, not malware protection, and understand promotion moves
   them to a real Profile.

## Options considered

| Option | Assessment |
| --- | --- |
| Guest-first default — every unruled link lands in a guest preview | Strongest posture, but constant promotion friction; rejected by product decision in favor of verdict-gated diversion. |
| **Two-stage: non-bypassable hazards + advisory tail diversion** | **Chosen (revised).** Routing preferences stay routing; security checks stay non-bypassable; the escapable layer is exactly the advisory layer. |
| Single-stage verdicts at the tail, cleared by origin rules | The original draft. Rejected: saved rules at priority 2 would suppress credential-bearing URLs and engine verdicts, turning a routing preference into a security allowlist. |
| Separate preview allowlist distinct from origin-to-space rules | Rejected for v1: a second trust surface to configure and audit. Ordinary rules already clear advisory previews; hazards must not be allowlistable at all. |
| Manual only — *Open in Guest* affordance, no automation | Cheapest, weakest; retained as the RFC-0007 affordance and as the master-switch-off state. |

## Non-goals

- AI or model-based link classification in the routing path. An
  advisory-only layer would be a separate proposal.
- Malware protection claims. Stage 0 defers to the engine's Safe Browsing;
  Stage 1 is identity-and-interaction hygiene; copy must say so.
- Network anonymity, fingerprint resistance, or anti-detection.
- Durable per-URL suppression or any store of escaped URLs.
- Any change to Dunton for Chrome's permission posture. Browser-only work.

## Review questions

1. Should URL-shape signals also evaluate at priority 3 for in-page clicks
   that inherit a trusted context (beyond the source-class exception), or is
   the current scope right?
2. Should first-seen origin ever default to on, and for which audiences?
   (Gated on fatigue research.)
3. Is the restricted capability posture right for previews reached through
   soft signals (source-class, first-seen), or should restrictions scale
   with signal family?
4. Do source-class rules need per-Profile configuration, or is one
   browser-level set sufficient?
5. Is the source-class inheritance exception acceptable as contract, or
   should v1 take the documented OS/external-handoff-only fallback?
6. Should an opt-in, origin-only, time-capped (for example seven-day)
   memory of promoted origins exist to power "make this a rule?"
   suggestions, or does § Retention stay absolute? Default-off if ever
   adopted.

## Related contracts and evidence

- [Browser contexts, browsing spaces, and routing](../product/09-browser-contexts-and-routing.md)
  — RoutePlan ladder, priority table, and the unruled tail this RFC
  extends.
- [ADR-0012](../decisions/ADR-0012-profile-bound-browser-contexts-and-routing.md)
  — context contract; no-adoption invariant that makes promotion a fresh
  load.
- [RFC-0007](RFC-0007-project-scoped-ephemeral-browsing.md) — Guest window
  definition, association rule, capture policy, destruction guarantee.
- [RFC-0004](RFC-0004-protected-profiles-and-hidden-browsing-spaces.md) —
  locked-space rule fallback; never-query-locked-Profiles; diagnostics
  redaction posture.
- [ADR-0025](../decisions/ADR-0025-profile-bookmarks-and-library.md) — no
  persistent Bookmarks/sidecars from ephemeral activity; Bookmark/history
  signals feeding the first-seen-origin check.
- Browser-contracts package (`apps/dunton/packages/browser-contracts`) —
  `BrowserRoutePlan` seam requiring the typed verdict extension at
  disposition.
- [RFC-0009](RFC-0009-profile-local-personas.md) — Persona
  session selection composes after this RFC's two stages;
  promotion applies its session rules afresh.
